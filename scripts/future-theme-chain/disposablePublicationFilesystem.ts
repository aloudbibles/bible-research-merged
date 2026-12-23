/// <reference types="node" />
import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, open, readFile, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";

export class DisposablePublicationError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly details?: unknown,
  ) {
    super(message);
    this.name = "DisposablePublicationError";
  }
}

export function disposableSha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}

export function isExists(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "EEXIST";
}

export async function optionalBytes(path: string): Promise<Uint8Array | null> {
  try { return await readFile(path); }
  catch (error) { if (isMissing(error)) return null; throw error; }
}

export async function durableWriteExclusive(path: string, bytes: Uint8Array): Promise<void> {
  const handle = await open(path, "wx");
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
}

export async function durableSyncDirectory(path: string): Promise<void> {
  if (process.platform === "win32") return;
  try {
    const handle = await open(path, "r");
    try { await handle.sync(); } finally { await handle.close(); }
  } catch {
    // The platform may not support directory fsync; callers retain an explicit
    // limitation rather than treating this as publication proof.
  }
}

export async function assertDisposableRoot(disposableRoot: string, repositoryRoot: string): Promise<string> {
  const root = resolve(disposableRoot);
  const repository = resolve(repositoryRoot);
  await mkdir(root, { recursive: true });
  const rootStat = await lstat(root);
  if (rootStat.isSymbolicLink() || !rootStat.isDirectory()) {
    throw new DisposablePublicationError("INVALID_DISPOSABLE_ROOT", "Disposable root must be a real directory.", root);
  }
  const realRoot = await realpath(root);
  const realRepository = await realpath(repository);
  if (realRoot === realRepository || realRoot.startsWith(realRepository + sep)) {
    throw new DisposablePublicationError("INVALID_DISPOSABLE_ROOT", "Disposable root must be outside the repository.", root);
  }
  for (const protectedName of ["assets", "local-input", "local-output", "docs"]) {
    const protectedPath = resolve(repository, protectedName);
    if (realRoot === protectedPath || realRoot.startsWith(protectedPath + sep)) {
      throw new DisposablePublicationError("INVALID_DISPOSABLE_ROOT", "Formal repository output paths are forbidden.", root);
    }
  }
  return realRoot;
}

export async function ensureRealDirectory(path: string): Promise<void> {
  await mkdir(path, { recursive: true });
  const value = await lstat(path);
  if (value.isSymbolicLink() || !value.isDirectory()) {
    throw new DisposablePublicationError("DISPOSABLE_PATH_REJECTED", "Directory is Symlink/Junction or not a directory.", path);
  }
}

export async function assertNoSymlinksBelow(root: string, target: string): Promise<void> {
  const relative = resolve(target);
  const realRoot = await realpath(root);
  let current = relative;
  while (true) {
    try {
      const value = await lstat(current);
      if (value.isSymbolicLink()) {
        throw new DisposablePublicationError("DISPOSABLE_PATH_REJECTED", "Symlink/Junction is forbidden.", current);
      }
    } catch (error) {
      if (!isMissing(error)) throw error;
    }
    if (current === dirname(current)) break;
    if (current === root) break;
    current = dirname(current);
  }
  const realTarget = await realpath(dirname(relative)).catch(() => null);
  if (realTarget && !realTarget.startsWith(realRoot + sep) && realTarget !== realRoot) {
    throw new DisposablePublicationError("DISPOSABLE_PATH_REJECTED", "Target escapes Disposable root.", target);
  }
}

export async function atomicReplaceBytes(path: string, bytes: Uint8Array): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`;
  await durableWriteExclusive(temporary, bytes);
  try {
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
  await durableSyncDirectory(dirname(path));
}
