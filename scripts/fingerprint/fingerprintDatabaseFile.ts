/// <reference types="node" />
import { constants, type BigIntStats } from "node:fs";
import { randomUUID } from "node:crypto";
import { link, lstat, mkdir, open, readFile, rename, unlink } from "node:fs/promises";
import { basename, dirname, isAbsolute, join, parse, relative, resolve, sep } from "node:path";
import { failFingerprintImport } from "../../src/core/fingerprint/import/projectPreparedFingerprintImport.js";
import { fingerprintInputHash } from "./preparedPackageInputs.js";

export interface FingerprintTargetSnapshot {
  readonly bytes: Uint8Array;
  readonly sha256: string;
  readonly fileIdentity: string;
}
export interface FingerprintFilePolicy {
  readonly root: string;
  readonly evidenceDirectory: string;
}
const hasCode = (error: unknown, code: string) =>
  error instanceof Error && "code" in error && error.code === code;
const pathKey = (path: string) => process.platform === "win32" ? resolve(path).toLowerCase() : resolve(path);
function within(path: string, directory: string): boolean {
  const child = relative(pathKey(directory), pathKey(path));
  return child === "" || (!isAbsolute(child) && child !== ".." && !child.startsWith(`..${sep}`));
}
function identity(info: BigIntStats): string {
  // Windows lstat reports dev=0 while fstat reports the volume serial number.
  return [process.platform === "win32" ? 0n : info.dev, info.ino, info.size, info.mtimeNs, info.ctimeNs].join(":");
}
async function stat(path: string): Promise<BigIntStats | null> {
  try { return await lstat(path, { bigint: true }); }
  catch (error) { if (hasCode(error, "ENOENT")) return null; throw error; }
}

export async function validateFingerprintDatabasePath(
  policy: FingerprintFilePolicy, requested: string,
): Promise<string> {
  if (!requested.trim() || requested.includes("\0") ||
      (/^[a-z][a-z0-9+.-]*:/iu.test(requested) && !/^[a-z]:[\\/]/iu.test(requested)) ||
      (process.platform === "win32" && requested.replace(/^[a-z]:/iu, "").includes(":"))) {
    failFingerprintImport("DATABASE_PATH_REJECTED", "An explicit filesystem path, not a URL, is required.");
  }
  if (!policy.evidenceDirectory.trim()) {
    failFingerprintImport("EVIDENCE_DIRECTORY_REQUIRED", "Configure the protected read-only CUVS evidence directory.");
  }
  const path = resolve(requested);
  const parts = relative(parse(path).root, path).split(sep);
  if (process.platform === "win32" && parts.some((part) => /[. ]$/u.test(part))) {
    failFingerprintImport("DATABASE_PATH_REJECTED", "Ambiguous Windows path components are not supported.");
  }
  const provisioning = join(policy.root, "local-output", "fingerprint-provisioning");
  const protectedDirectories = [
    policy.evidenceDirectory, join(policy.root, "local-input", "fingerprint-provisioning"),
    join(provisioning, "whole-bible-inventory"),
    ...["01", "02", "03", "04", "05", "06"].map((project) =>
      join(provisioning, `fp-provisioning-${project}`, "prepared")),
  ];
  if (protectedDirectories.some((directory) => within(path, directory)) ||
      /^(?:CUVS\.db|FP-PROVISIONING-0[12]-BRM-IMPORT-TEST\.sqlite)$/iu.test(basename(path))) {
    failFingerprintImport("DATABASE_PATH_REJECTED", "Evidence, source, authority and disposable acceptance targets are protected.");
  }
  let current = parse(path).root;
  for (const part of parts) {
    current = join(current, part);
    const info = await stat(current);
    if (!info) continue;
    if (info.isSymbolicLink() || (current !== path && !info.isDirectory()) ||
        (current === path && (!info.isFile() || info.nlink !== 1n))) {
      failFingerprintImport("DATABASE_PATH_REJECTED", "Target and ancestors must not be links; target must be a regular, unshared file.");
    }
  }
  for (const suffix of ["-journal", "-wal", "-shm"]) {
    if (await stat(`${path}${suffix}`)) {
      failFingerprintImport("DATABASE_IN_USE", "SQLite sidecars exist; close the database and checkpoint it before importing.");
    }
  }
  return path;
}

export async function readFingerprintTarget(
  policy: FingerprintFilePolicy, path: string,
): Promise<FingerprintTargetSnapshot | null> {
  await validateFingerprintDatabasePath(policy, path);
  const before = await stat(path);
  if (!before) return null;
  const handle = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0));
  try {
    const opened = await handle.stat({ bigint: true });
    const bytes = await handle.readFile();
    const after = await handle.stat({ bigint: true });
    const named = await stat(path);
    if (!named || !opened.isFile() || opened.nlink !== 1n || named.isSymbolicLink() ||
        identity(before) !== identity(opened) || identity(opened) !== identity(after) ||
        identity(after) !== identity(named)) {
      failFingerprintImport("TARGET_CHANGED_CONCURRENTLY", "Target changed while being read.");
    }
    return { bytes, sha256: fingerprintInputHash(bytes), fileIdentity: identity(named) };
  } finally { await handle.close(); }
}

export async function requireUnchangedFingerprintTarget(
  policy: FingerprintFilePolicy, path: string, original: FingerprintTargetSnapshot | null,
): Promise<void> {
  const current = await readFingerprintTarget(policy, path);
  if (original === null ? current !== null :
    current === null || current.sha256 !== original.sha256 || current.fileIdentity !== original.fileIdentity) {
    failFingerprintImport("TARGET_CHANGED_CONCURRENTLY", "Target changed since the initial read; external changes are preserved.");
  }
}

export async function installFingerprintDatabase(
  policy: FingerprintFilePolicy, path: string, original: FingerprintTargetSnapshot | null,
  bytes: Uint8Array, verifyInstalled: (bytes: Uint8Array) => Promise<void>,
): Promise<{ readonly backupPath: string | null }> {
  const candidate = new Uint8Array(bytes);
  const candidateHash = fingerprintInputHash(candidate);
  await requireUnchangedFingerprintTarget(policy, path, original);
  await mkdir(dirname(path), { recursive: true });
  await validateFingerprintDatabasePath(policy, path);
  const lockPath = `${path}.brm-import.lock`;
  const lock = await open(lockPath, "wx");
  let lockOwned = true;
  const temporary = new Set<string>();
  let backupPath: string | null = null;
  let installed = false;
  async function writeVerified(file: string, content: Uint8Array, track: boolean): Promise<void> {
    const handle = await open(file, "wx");
    if (track) temporary.add(file);
    try { await handle.writeFile(content); await handle.sync(); }
    finally { await handle.close(); }
    if (!Buffer.from(await readFile(file)).equals(Buffer.from(content))) {
      failFingerprintImport("OUTPUT_BYTES_MISMATCH", "Fsynced sibling bytes differ from the verified candidate.");
    }
  }
  async function removeTemporary(file: string): Promise<void> {
    await unlink(file);
    temporary.delete(file);
  }
  try {
    await lock.close();
    const staged = `${path}.${randomUUID()}.tmp`;
    await writeVerified(staged, candidate, true);
    await verifyInstalled(new Uint8Array(await readFile(staged)));
    if (original) {
      backupPath = `${path}.backup.${original.sha256.slice(0, 16)}.${randomUUID()}.sqlite`;
      await writeVerified(backupPath, original.bytes, false);
    }
    await requireUnchangedFingerprintTarget(policy, path, original);
    if (original) {
      // Same-directory rename replaces atomically; failure has no unlink/copy fallback.
      await rename(staged, path);
      temporary.delete(staged);
    } else {
      await link(staged, path);
    }
    installed = true;
    if (temporary.has(staged)) await removeTemporary(staged);
    const saved = await readFingerprintTarget(policy, path);
    if (!saved || saved.sha256 !== candidateHash) {
      failFingerprintImport("INSTALLED_DATABASE_MISMATCH", "Installed bytes differ from the verified candidate.");
    }
    await verifyInstalled(saved.bytes);
    await unlink(lockPath);
    lockOwned = false;
    return { backupPath };
  } catch (error) {
    const failures: unknown[] = [error];
    if (installed) {
      try {
        const current = await readFingerprintTarget(policy, path);
        if (!current || current.sha256 !== candidateHash) {
          failFingerprintImport("ROLLBACK_BLOCKED_TARGET_CHANGED", "External post-install changes are preserved; retain the backup for recovery.");
        }
        if (original && backupPath) {
          const backup = new Uint8Array(await readFile(backupPath));
          if (fingerprintInputHash(backup) !== original.sha256) {
            failFingerprintImport("BACKUP_IDENTITY_MISMATCH", "Refusing to restore changed backup bytes.");
          }
          const restore = `${path}.${randomUUID()}.restore.tmp`;
          await writeVerified(restore, backup, true);
          await requireUnchangedFingerprintTarget(policy, path, current);
          await rename(restore, path);
          temporary.delete(restore);
          const restored = await readFingerprintTarget(policy, path);
          if (!restored || restored.sha256 !== original.sha256) {
            failFingerprintImport("ROLLBACK_VERIFICATION_FAILED", "Original target restoration did not verify.");
          }
        } else {
          await requireUnchangedFingerprintTarget(policy, path, current);
          await unlink(path);
        }
      } catch (rollbackError) { failures.push(rollbackError); }
    }
    for (const file of temporary) {
      try { await unlink(file); } catch (cleanupError) { failures.push(cleanupError); }
    }
    if (lockOwned) {
      try { await unlink(lockPath); } catch (cleanupError) { failures.push(cleanupError); }
    }
    throw new AggregateError(failures, `DATABASE_PUBLICATION_FAILED; backup: ${backupPath ?? "none"}`);
  }
}
