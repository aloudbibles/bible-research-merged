import { randomUUID } from "node:crypto";
import { open, mkdir, readFile, readdir, rename, rm, lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve, sep } from "node:path";
import type { Database } from "sql.js";
import { parseLegacyContentManifest } from "../../src/platform/aloudbibles/LegacyContentManifestParser.js";
import { initializeSqlJs } from "../../src/platform/sqlite/initializeSqlJs.js";
import {
  createLibrary, installWork, installedEntries, manifest, removeWork,
  resolveScripturePath, sha256, validateOwnership,
  type InstalledWork, type SourcePackage,
} from "./mergedLibrary.js";

type Phase = "STAGED" | "SOURCE_PUBLISHED" | "DATABASE_COMMITTED";
type Kind = "bootstrap" | "install" | "remove";
interface Journal {
  format: "BRMBibleLibraryOperation";
  version: 1;
  operationId: string;
  kind: Kind;
  workCode: string;
  sourceIdentity: { source: InstalledWork["source"]; database: InstalledWork["database"] };
  scripturePath: string;
  phase: Phase;
}

export class LibraryError extends Error {
  constructor(readonly code: string) { super(code); }
}

export class SimulatedInterruption extends Error {}

const DATABASE = "bibles.sqlite";
const MANIFEST = "bibles.manifest.json";
const LOCK = ".brm-bible-library.lock";
const PERMANENT = resolve("local-input", "bible");

function libraryRoot(root: string): string {
  const path = resolve(root);
  const temp = resolve(tmpdir());
  if (path !== PERMANENT && !path.startsWith(temp + sep)) {
    throw new LibraryError("LIBRARY_ROOT_REJECTED");
  }
  return path;
}

async function safeDirectory(path: string): Promise<void> {
  try {
    if (!(await lstat(path)).isDirectory()) throw new LibraryError("LIBRARY_PATH_REJECTED");
  } catch (error) {
    if (!isMissing(error)) throw error;
    await mkdir(path);
  }
}

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}

async function optionalBytes(path: string): Promise<Buffer | null> {
  try { return await readFile(path); }
  catch (error) { if (isMissing(error)) return null; throw error; }
}

async function atomicBytes(path: string, bytes: Uint8Array, previous: Buffer | null): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`;
  const file = await open(temporary, "wx");
  try {
    await file.writeFile(bytes);
    await file.sync();
  } finally { await file.close(); }
  try {
    const actual = await readFile(temporary);
    if (!actual.equals(Buffer.from(bytes))) throw new LibraryError("PUBLICATION_VERIFICATION_FAILED");
    const current = await optionalBytes(path);
    if ((current === null) !== (previous === null) ||
        (current !== null && previous !== null && !current.equals(previous))) {
      throw new LibraryError("LIBRARY_CONCURRENT_CHANGE");
    }
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

async function openDatabase(root: string): Promise<Database | null> {
  const bytes = await optionalBytes(join(root, DATABASE));
  if (!bytes) return null;
  try {
    const sql = await initializeSqlJs();
    const db = new sql.Database(bytes);
    try { validateOwnership(db); return db; }
    catch (error) { db.close(); throw error; }
  } catch {
    throw new LibraryError("DATABASE_INTEGRITY_FAILURE");
  }
}

async function checkedEntries(root: string, db: Database | null): Promise<InstalledWork[]> {
  const entries = db ? installedEntries(db) : [];
  for (const entry of entries) {
    let path: string;
    try { path = resolveScripturePath(root, entry.code, entry.scripturePath); }
    catch { throw new LibraryError("DATABASE_INTEGRITY_FAILURE"); }
    try {
      if (!(await lstat(join(root, "sources", entry.code))).isDirectory() ||
          !(await lstat(path)).isFile()) throw new LibraryError("INSTALLED_SOURCE_IDENTITY_MISMATCH");
    } catch (error) {
      if (isMissing(error)) throw new LibraryError("INSTALLED_SOURCE_MISSING");
      throw error;
    }
    const bytes = await optionalBytes(path);
    if (!bytes) throw new LibraryError("INSTALLED_SOURCE_MISSING");
    if (bytes.length !== entry.source.byteLength || sha256(bytes) !== entry.source.sha256) {
      throw new LibraryError("INSTALLED_SOURCE_IDENTITY_MISMATCH");
    }
  }
  return entries;
}

async function children(path: string): Promise<string[]> {
  try { return await readdir(path); }
  catch (error) { if (isMissing(error)) return []; throw error; }
}

async function journalWrite(root: string, journal: Journal): Promise<void> {
  const file = join(root, "staging", journal.operationId, "operation.json");
  await atomicBytes(file, Buffer.from(JSON.stringify(journal) + "\n"), await optionalBytes(file));
}

async function journals(root: string): Promise<Journal[]> {
  const result: Journal[] = [];
  for (const name of await children(join(root, "staging"))) {
    const bytes = await optionalBytes(join(root, "staging", name, "operation.json"));
    if (!bytes) throw new LibraryError("OPERATION_JOURNAL_INVALID");
    let value: Journal;
    try { value = JSON.parse(bytes.toString()) as Journal; }
    catch { throw new LibraryError("OPERATION_JOURNAL_INVALID"); }
    if (value.format !== "BRMBibleLibraryOperation" || value.version !== 1 ||
        value.operationId !== name || !["bootstrap", "install", "remove"].includes(value.kind) ||
        !["STAGED", "SOURCE_PUBLISHED", "DATABASE_COMMITTED"].includes(value.phase) ||
        value.scripturePath !== `sources/${value.workCode}/${value.workCode}.txt` ||
        !/^[A-Z][A-Z0-9_]*$/.test(value.workCode) ||
        !Number.isSafeInteger(value.sourceIdentity?.source?.byteLength) ||
        !/^[0-9a-f]{64}$/.test(value.sourceIdentity?.source?.sha256) ||
        !Number.isSafeInteger(value.sourceIdentity?.database?.byteLength) ||
        !/^[0-9a-f]{64}$/.test(value.sourceIdentity?.database?.sha256)) {
      throw new LibraryError("OPERATION_JOURNAL_INVALID");
    }
    result.push(value);
  }
  return result;
}

export interface LibraryInspection {
  readonly status: "HEALTHY" | "LOCKED" | "RECONCILIATION_REQUIRED";
  readonly works: readonly InstalledWork[];
}

export class BibleLibrary {
  readonly root: string;
  constructor(root: string, private readonly checkpoint?: (phase: Phase, kind: Kind) => void) {
    this.root = libraryRoot(root);
  }
  close(): void {}

  async inspectLibrary(): Promise<LibraryInspection> {
    try { if (!(await lstat(this.root)).isDirectory()) throw new LibraryError("LIBRARY_PATH_REJECTED"); }
    catch (error) { if (!isMissing(error)) throw error; }
    const lock = await optionalBytes(join(this.root, LOCK));
    if (lock) return { status: "LOCKED", works: [] };
    const db = await openDatabase(this.root);
    try {
      const works = await checkedEntries(this.root, db);
      if (!db && (await children(join(this.root, "sources"))).length) {
        throw new LibraryError("DATABASE_INTEGRITY_FAILURE");
      }
      const expected = manifest(works);
      const saved = await optionalBytes(join(this.root, MANIFEST));
      const orphan = (await children(join(this.root, "sources"))).some((code) =>
        !works.some((work) => work.code === code));
      const pending = (await children(join(this.root, "staging"))).length > 0;
      return { status: !orphan && !pending && (saved?.equals(Buffer.from(expected)) ?? false)
        ? "HEALTHY" : "RECONCILIATION_REQUIRED", works };
    } finally { db?.close(); }
  }
  verifyLibrary(): Promise<LibraryInspection> { return this.inspectLibrary(); }

  private async prepare(): Promise<void> {
    await safeDirectory(this.root);
    for (const name of ["sources", "staging", "trash"]) await safeDirectory(join(this.root, name));
  }

  private async lock(recover = false): Promise<{ release: () => Promise<void>; operationId: string }> {
    await this.prepare();
    const path = join(this.root, LOCK);
    if (recover && await optionalBytes(path)) {
      const value = await optionalBytes(path);
      let parsed: { format?: string; operationId?: string };
      try { parsed = JSON.parse(value!.toString()) as typeof parsed; }
      catch { throw new LibraryError("LIBRARY_MUTATION_LOCKED"); }
      if (parsed.format !== "BRMBibleLibraryLock" || !parsed.operationId ||
          !(await journals(this.root)).some((entry) => entry.operationId === parsed.operationId)) {
        throw new LibraryError("LIBRARY_MUTATION_LOCKED");
      }
      await rename(path, join(this.root, "staging", parsed.operationId, "recovered.lock"));
    }
    let handle;
    try { handle = await open(path, "wx"); }
    catch (error) { if ((error as NodeJS.ErrnoException).code === "EEXIST") throw new LibraryError("LIBRARY_MUTATION_LOCKED"); throw error; }
    const operationId = randomUUID();
    try {
      await handle.writeFile(JSON.stringify({ format: "BRMBibleLibraryLock", version: 1, operationId }) + "\n");
      await handle.sync();
    } finally { await handle.close(); }
    return { operationId, release: async () => { await rm(path); } };
  }

  private async reconcileLocked(): Promise<"NO_CHANGES" | "RECONCILED"> {
    const db = await openDatabase(this.root);
    try {
      const works = await checkedEntries(this.root, db);
      const active = await children(join(this.root, "sources"));
      const pending = await journals(this.root);
      if (!db && active.some((code) =>
        !pending.some((entry) => entry.workCode === code && entry.kind !== "remove"))) {
        throw new LibraryError("DATABASE_INTEGRITY_FAILURE");
      }
      let changed = false;
      for (const code of active) {
        if (works.some((work) => work.code === code)) continue;
        if (!/^[A-Z][A-Z0-9_]*$/.test(code) ||
            !(await lstat(join(this.root, "sources", code))).isDirectory()) {
          throw new LibraryError("ORPHAN_SOURCE_INVALID");
        }
        await rename(join(this.root, "sources", code),
          join(this.root, "trash", `${code}-${randomUUID()}`));
        changed = true;
      }
      const expected = manifest(works);
      const file = join(this.root, MANIFEST);
      const saved = await optionalBytes(file);
      if (!saved?.equals(Buffer.from(expected))) {
        try { await atomicBytes(file, expected, saved); }
        catch (error) {
          if (error instanceof LibraryError) throw error;
          throw new LibraryError("MANIFEST_RECONCILIATION_REQUIRED");
        }
        changed = true;
      }
      for (const entry of pending) {
        await rm(join(this.root, "staging", entry.operationId), { recursive: true });
        changed = true;
      }
      return changed ? "RECONCILED" : "NO_CHANGES";
    } finally { db?.close(); }
  }

  async reconcileLibrary(recoverLock = false): Promise<"NO_CHANGES" | "RECONCILED"> {
    const { release } = await this.lock(recoverLock);
    try { return await this.reconcileLocked(); }
    finally { await release(); }
  }

  private async loadPackage(sourceRoot: string): Promise<SourcePackage> {
    const path = resolve(sourceRoot);
    if (path === this.root || path.startsWith(this.root + sep)) throw new LibraryError("SOURCE_ROOT_REJECTED");
    const code = basename(path).split(" ")[0].toUpperCase();
    if (!/^[A-Z][A-Z0-9_]*$/.test(code)) throw new LibraryError("SOURCE_ROOT_REJECTED");
    const databaseBytes = await readFile(join(path, `${code}.db`));
    const contentBytes = await readFile(join(path, `${code}.txt`));
    const parsed = parseLegacyContentManifest(await readFile(join(path, `${code}.manifest.json`)));
    const identity = parsed.valid ? parsed.works.get(`${code}.txt`) : undefined;
    if (!identity || identity.byteLength !== contentBytes.length || identity.sha256 !== sha256(contentBytes)) {
      throw new LibraryError("SOURCE_IDENTITY_MISMATCH");
    }
    return { code, databaseBytes, contentBytes,
      databaseSha256: sha256(databaseBytes), contentSha256: identity.sha256 };
  }

  async bootstrapFromLocalPackage(sourceRoot: string): Promise<string> {
    return this.installFromLocalPackage(sourceRoot, true);
  }
  async installFromLocalPackage(sourceRoot: string, bootstrap = false): Promise<string> {
    const { release, operationId } = await this.lock();
    let journal: Journal | undefined;
    let interrupted = false;
    try {
      await this.reconcileLocked();
      const source = await this.loadPackage(sourceRoot);
      if (bootstrap && source.code !== "CUVS") throw new LibraryError("BOOTSTRAP_REQUIRES_CUVS");
      const previous = await optionalBytes(join(this.root, DATABASE));
      const db = previous ? await openDatabase(this.root) : await createLibrary(source);
      if (!db) throw new LibraryError("DATABASE_INTEGRITY_FAILURE");
      let candidate: Uint8Array;
      try {
        const installed = installedEntries(db).find((entry) => entry.code === source.code);
        if (installed) {
          if (installed.source.byteLength !== source.contentBytes.length ||
              installed.source.sha256 !== source.contentSha256 ||
              installed.database.byteLength !== source.databaseBytes.length ||
              installed.database.sha256 !== source.databaseSha256) throw new LibraryError("INSTALLED_WORK_CONFLICT");
          return "ALREADY_INSTALLED";
        }
        installWork(db, source);
        candidate = db.export();
      } finally { db.close(); }
      await this.validateCandidate(candidate);
      const id = operationId;
      const staging = join(this.root, "staging", id);
      await mkdir(staging);
      const stagedSource = join(staging, source.code);
      await mkdir(stagedSource);
      const text = join(stagedSource, `${source.code}.txt`);
      const file = await open(text, "wx");
      try { await file.writeFile(source.contentBytes); await file.sync(); }
      finally { await file.close(); }
      const copied = await readFile(text);
      if (copied.length !== source.contentBytes.length || sha256(copied) !== source.contentSha256) {
        throw new LibraryError("SOURCE_IDENTITY_MISMATCH");
      }
      journal = { format: "BRMBibleLibraryOperation", version: 1, operationId: id,
        kind: bootstrap ? "bootstrap" : "install", workCode: source.code,
        sourceIdentity: {
          source: { byteLength: source.contentBytes.length, sha256: source.contentSha256 },
          database: { byteLength: source.databaseBytes.length, sha256: source.databaseSha256 },
        },
        scripturePath: `sources/${source.code}/${source.code}.txt`, phase: "STAGED" };
      await journalWrite(this.root, journal);
      this.checkpoint?.(journal.phase, journal.kind);
      await rename(stagedSource, join(this.root, "sources", source.code));
      journal.phase = "SOURCE_PUBLISHED";
      await journalWrite(this.root, journal);
      this.checkpoint?.(journal.phase, journal.kind);
      await atomicBytes(join(this.root, DATABASE), candidate, previous);
      journal.phase = "DATABASE_COMMITTED";
      await journalWrite(this.root, journal);
      this.checkpoint?.(journal.phase, journal.kind);
      const reopened = await openDatabase(this.root);
      try { await checkedEntries(this.root, reopened); }
      finally { reopened?.close(); }
      await this.reconcileLocked();
      return "INSTALLED";
    } catch (error) {
      interrupted = error instanceof SimulatedInterruption;
      throw error;
    } finally {
      if (!interrupted) await release();
    }
  }

  async removeWork(code: string): Promise<string> {
    const { release, operationId } = await this.lock();
    let journal: Journal | undefined;
    let interrupted = false;
    try {
      await this.reconcileLocked();
      const previous = await optionalBytes(join(this.root, DATABASE));
      const db = await openDatabase(this.root);
      if (!db || !previous) throw new LibraryError("WORK_NOT_INSTALLED");
      let candidate: Uint8Array;
      let entry: InstalledWork;
      try {
        const found = installedEntries(db).find((work) => work.code === code);
        if (!found) throw new LibraryError("WORK_NOT_INSTALLED");
        entry = found;
        removeWork(db, code);
        candidate = db.export();
      } finally { db.close(); }
      await this.validateCandidate(candidate);
      const id = operationId;
      await mkdir(join(this.root, "staging", id));
      journal = { format: "BRMBibleLibraryOperation", version: 1, operationId: id,
        kind: "remove", workCode: code,
        sourceIdentity: { source: entry.source, database: entry.database },
        scripturePath: entry.scripturePath, phase: "STAGED" };
      await journalWrite(this.root, journal);
      this.checkpoint?.(journal.phase, journal.kind);
      await atomicBytes(join(this.root, DATABASE), candidate, previous);
      journal.phase = "DATABASE_COMMITTED";
      await journalWrite(this.root, journal);
      this.checkpoint?.(journal.phase, journal.kind);
      const reopened = await openDatabase(this.root);
      try { await checkedEntries(this.root, reopened); }
      finally { reopened?.close(); }
      try {
        await rename(join(this.root, "sources", code), join(this.root, "trash", `${code}-${id}`));
      } catch {
        throw new LibraryError("SOURCE_CLEANUP_PENDING");
      }
      await this.reconcileLocked();
      await rm(join(this.root, "trash", `${code}-${id}`), { recursive: true });
      return "REMOVED";
    } catch (error) {
      interrupted = error instanceof SimulatedInterruption;
      throw error;
    } finally {
      if (!interrupted) await release();
    }
  }

  private async validateCandidate(bytes: Uint8Array): Promise<void> {
    const sql = await initializeSqlJs();
    const db = new sql.Database(bytes);
    try { validateOwnership(db); }
    finally { db.close(); }
  }
}

export function openBibleLibrary(root: string): BibleLibrary { return new BibleLibrary(root); }
