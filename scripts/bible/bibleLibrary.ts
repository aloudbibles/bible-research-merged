import type { Database } from "sql.js";
import { parseLegacyContentManifest } from "../../src/platform/aloudbibles/LegacyContentManifestParser.js";
import { bytesEqual, LibraryError, type BibleLibraryPort } from "./bibleLibraryPort.js";
import { nodeBibleLibraryPort } from "./nodeBibleLibraryPort.js";
import {
  createLibrary, installWork, installedEntries, manifest, removeWork,
  validateOwnership,
  type InstalledWork, type SourcePackage,
} from "./mergedLibrary.js";

export { LibraryError } from "./bibleLibraryPort.js";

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

export class SimulatedInterruption extends Error {}

const DATABASE = "bibles.sqlite";
const MANIFEST = "bibles.manifest.json";
const LOCK = ".brm-bible-library.lock";
async function openDatabase(root: string, port: BibleLibraryPort): Promise<Database | null> {
  const bytes = await port.optionalBytes(port.join(root, DATABASE));
  if (!bytes) return null;
  try {
    const sql = await port.initializeSqlJs();
    const db = new sql.Database(bytes);
    try { validateOwnership(db); return db; }
    catch (error) { db.close(); throw error; }
  } catch {
    throw new LibraryError("DATABASE_INTEGRITY_FAILURE");
  }
}

async function checkedEntries(root: string, db: Database | null, port: BibleLibraryPort): Promise<InstalledWork[]> {
  const entries = db ? installedEntries(db) : [];
  for (const entry of entries) {
    let path: string;
    try { path = port.scripturePath(root, entry.code, entry.scripturePath); }
    catch { throw new LibraryError("DATABASE_INTEGRITY_FAILURE"); }
    try {
      if (await port.kind(port.join(root, "sources", entry.code)) !== "directory" ||
          await port.kind(path) !== "file") throw new LibraryError("INSTALLED_SOURCE_IDENTITY_MISMATCH");
    } catch (error) {
      if (port.isMissing(error)) throw new LibraryError("INSTALLED_SOURCE_MISSING");
      throw error;
    }
    const bytes = await port.optionalBytes(path);
    if (!bytes) throw new LibraryError("INSTALLED_SOURCE_MISSING");
    if (bytes.length !== entry.source.byteLength || port.hash(bytes) !== entry.source.sha256) {
      throw new LibraryError("INSTALLED_SOURCE_IDENTITY_MISMATCH");
    }
  }
  return entries;
}

async function journalWrite(root: string, journal: Journal, port: BibleLibraryPort): Promise<void> {
  const file = port.join(root, "staging", journal.operationId, "operation.json");
  await port.atomicBytes(file, port.encode(JSON.stringify(journal) + "\n"), await port.optionalBytes(file));
}

async function journals(root: string, port: BibleLibraryPort): Promise<Journal[]> {
  const result: Journal[] = [];
  for (const name of await port.children(port.join(root, "staging"))) {
    const bytes = await port.optionalBytes(port.join(root, "staging", name, "operation.json"));
    if (!bytes) throw new LibraryError("OPERATION_JOURNAL_INVALID");
    let value: Journal;
    try { value = JSON.parse(port.decode(bytes)) as Journal; }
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
  constructor(
    root: string,
    private readonly checkpoint?: (phase: Phase, kind: Kind) => void,
    private readonly port: BibleLibraryPort = nodeBibleLibraryPort,
  ) {
    this.root = port.libraryRoot(root);
  }
  close(): void {}

  async inspectLibrary(): Promise<LibraryInspection> {
    try { if (await this.port.kind(this.root) !== "directory") throw new LibraryError("LIBRARY_PATH_REJECTED"); }
    catch (error) { if (!this.port.isMissing(error)) throw error; }
    const lock = await this.port.optionalBytes(this.port.join(this.root, LOCK));
    if (lock) return { status: "LOCKED", works: [] };
    const db = await openDatabase(this.root, this.port);
    try {
      const works = await checkedEntries(this.root, db, this.port);
      if (!db && (await this.port.children(this.port.join(this.root, "sources"))).length) {
        throw new LibraryError("DATABASE_INTEGRITY_FAILURE");
      }
      const expected = manifest(works);
      const saved = await this.port.optionalBytes(this.port.join(this.root, MANIFEST));
      const orphan = (await this.port.children(this.port.join(this.root, "sources"))).some((code) =>
        !works.some((work) => work.code === code));
      const pending = (await this.port.children(this.port.join(this.root, "staging"))).length > 0;
      return { status: !orphan && !pending && (saved !== null && bytesEqual(saved, expected))
        ? "HEALTHY" : "RECONCILIATION_REQUIRED", works };
    } finally { db?.close(); }
  }
  verifyLibrary(): Promise<LibraryInspection> { return this.inspectLibrary(); }

  private async prepare(): Promise<void> {
    await this.port.safeDirectory(this.root);
    for (const name of ["sources", "staging", "trash"]) await this.port.safeDirectory(this.port.join(this.root, name));
  }

  private async lock(recover = false): Promise<{ release: () => Promise<void>; operationId: string }> {
    await this.prepare();
    const path = this.port.join(this.root, LOCK);
    if (recover && await this.port.optionalBytes(path)) {
      const value = await this.port.optionalBytes(path);
      let parsed: { format?: string; operationId?: string };
      try { parsed = JSON.parse(this.port.decode(value!)) as typeof parsed; }
      catch { throw new LibraryError("LIBRARY_MUTATION_LOCKED"); }
      if (parsed.format !== "BRMBibleLibraryLock" || !parsed.operationId ||
          !(await journals(this.root, this.port)).some((entry) => entry.operationId === parsed.operationId)) {
        throw new LibraryError("LIBRARY_MUTATION_LOCKED");
      }
      await this.port.move(path, this.port.join(this.root, "staging", parsed.operationId, "recovered.lock"));
    }
    const operationId = this.port.newOperationId();
    try {
      await this.port.writeExclusiveSynced(path,
        this.port.encode(JSON.stringify({ format: "BRMBibleLibraryLock", version: 1, operationId }) + "\n"));
    } catch (error) {
      if (this.port.isExists(error)) throw new LibraryError("LIBRARY_MUTATION_LOCKED");
      throw error;
    }
    return { operationId, release: async () => { await this.port.remove(path); } };
  }

  private async reconcileLocked(): Promise<"NO_CHANGES" | "RECONCILED"> {
    const db = await openDatabase(this.root, this.port);
    try {
      const works = await checkedEntries(this.root, db, this.port);
      const active = await this.port.children(this.port.join(this.root, "sources"));
      const pending = await journals(this.root, this.port);
      if (!db && active.some((code) =>
        !pending.some((entry) => entry.workCode === code && entry.kind !== "remove"))) {
        throw new LibraryError("DATABASE_INTEGRITY_FAILURE");
      }
      let changed = false;
      for (const code of active) {
        if (works.some((work) => work.code === code)) continue;
        if (!/^[A-Z][A-Z0-9_]*$/.test(code) ||
            await this.port.kind(this.port.join(this.root, "sources", code)) !== "directory") {
          throw new LibraryError("ORPHAN_SOURCE_INVALID");
        }
        await this.port.move(this.port.join(this.root, "sources", code),
          this.port.join(this.root, "trash", `${code}-${this.port.newOperationId()}`));
        changed = true;
      }
      const expected = manifest(works);
      const file = this.port.join(this.root, MANIFEST);
      const saved = await this.port.optionalBytes(file);
      if (saved === null || !bytesEqual(saved, expected)) {
        try { await this.port.atomicBytes(file, expected, saved); }
        catch (error) {
          if (error instanceof LibraryError) throw error;
          throw new LibraryError("MANIFEST_RECONCILIATION_REQUIRED");
        }
        changed = true;
      }
      for (const entry of pending) {
        await this.port.remove(this.port.join(this.root, "staging", entry.operationId), true);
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
    const { path, code } = this.port.sourceRoot(sourceRoot, this.root);
    const databaseBytes = await this.port.read(this.port.join(path, `${code}.db`));
    const contentBytes = await this.port.read(this.port.join(path, `${code}.txt`));
    const parsed = parseLegacyContentManifest(await this.port.read(this.port.join(path, `${code}.manifest.json`)));
    const identity = parsed.valid ? parsed.works.get(`${code}.txt`) : undefined;
    if (!identity || identity.byteLength !== contentBytes.length || identity.sha256 !== this.port.hash(contentBytes)) {
      throw new LibraryError("SOURCE_IDENTITY_MISMATCH");
    }
    return { code, databaseBytes, contentBytes,
      databaseSha256: this.port.hash(databaseBytes), contentSha256: identity.sha256 };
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
      const previous = await this.port.optionalBytes(this.port.join(this.root, DATABASE));
      const db = previous ? await openDatabase(this.root, this.port) : await createLibrary(source, () => this.port.initializeSqlJs());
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
        installWork(db, source, undefined, (bytes) => this.port.hash(bytes));
        candidate = db.export();
      } finally { db.close(); }
      await this.validateCandidate(candidate);
      const id = operationId;
      const staging = this.port.join(this.root, "staging", id);
      await this.port.mkdir(staging);
      const stagedSource = this.port.join(staging, source.code);
      await this.port.mkdir(stagedSource);
      const text = this.port.join(stagedSource, `${source.code}.txt`);
      await this.port.writeExclusiveSynced(text, source.contentBytes);
      const copied = await this.port.read(text);
      if (copied.length !== source.contentBytes.length || this.port.hash(copied) !== source.contentSha256) {
        throw new LibraryError("SOURCE_IDENTITY_MISMATCH");
      }
      journal = { format: "BRMBibleLibraryOperation", version: 1, operationId: id,
        kind: bootstrap ? "bootstrap" : "install", workCode: source.code,
        sourceIdentity: {
          source: { byteLength: source.contentBytes.length, sha256: source.contentSha256 },
          database: { byteLength: source.databaseBytes.length, sha256: source.databaseSha256 },
        },
        scripturePath: `sources/${source.code}/${source.code}.txt`, phase: "STAGED" };
      await journalWrite(this.root, journal, this.port);
      this.checkpoint?.(journal.phase, journal.kind);
      await this.port.move(stagedSource, this.port.join(this.root, "sources", source.code));
      journal.phase = "SOURCE_PUBLISHED";
      await journalWrite(this.root, journal, this.port);
      this.checkpoint?.(journal.phase, journal.kind);
      await this.port.atomicBytes(this.port.join(this.root, DATABASE), candidate, previous);
      journal.phase = "DATABASE_COMMITTED";
      await journalWrite(this.root, journal, this.port);
      this.checkpoint?.(journal.phase, journal.kind);
      const reopened = await openDatabase(this.root, this.port);
      try { await checkedEntries(this.root, reopened, this.port); }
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
      const previous = await this.port.optionalBytes(this.port.join(this.root, DATABASE));
      const db = await openDatabase(this.root, this.port);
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
      await this.port.mkdir(this.port.join(this.root, "staging", id));
      journal = { format: "BRMBibleLibraryOperation", version: 1, operationId: id,
        kind: "remove", workCode: code,
        sourceIdentity: { source: entry.source, database: entry.database },
        scripturePath: entry.scripturePath, phase: "STAGED" };
      await journalWrite(this.root, journal, this.port);
      this.checkpoint?.(journal.phase, journal.kind);
      await this.port.atomicBytes(this.port.join(this.root, DATABASE), candidate, previous);
      journal.phase = "DATABASE_COMMITTED";
      await journalWrite(this.root, journal, this.port);
      this.checkpoint?.(journal.phase, journal.kind);
      const reopened = await openDatabase(this.root, this.port);
      try { await checkedEntries(this.root, reopened, this.port); }
      finally { reopened?.close(); }
      try {
        await this.port.move(this.port.join(this.root, "sources", code), this.port.join(this.root, "trash", `${code}-${id}`));
      } catch {
        throw new LibraryError("SOURCE_CLEANUP_PENDING");
      }
      await this.reconcileLocked();
      await this.port.remove(this.port.join(this.root, "trash", `${code}-${id}`), true);
      return "REMOVED";
    } catch (error) {
      interrupted = error instanceof SimulatedInterruption;
      throw error;
    } finally {
      if (!interrupted) await release();
    }
  }

  private async validateCandidate(bytes: Uint8Array): Promise<void> {
    const sql = await this.port.initializeSqlJs();
    const db = new sql.Database(bytes);
    try { validateOwnership(db); }
    finally { db.close(); }
  }
}

export function openBibleLibrary(root: string): BibleLibrary { return new BibleLibrary(root); }
