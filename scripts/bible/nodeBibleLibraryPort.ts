import { randomUUID } from "node:crypto";
import { open, mkdir, readFile, readdir, rename, rm, lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join, resolve, sep } from "node:path";
import { bytesEqual, LibraryError, type BibleLibraryPort } from "./bibleLibraryPort.js";
import { initializeNodeSqlJs } from "./initializeNodeSqlJs.js";
import { resolveScripturePath, sha256 } from "./mergedLibrary.js";

const PERMANENT = resolve("local-input", "bible");

function isMissing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}

async function optionalBytes(path: string): Promise<Buffer | null> {
  try { return await readFile(path); }
  catch (error) { if (isMissing(error)) return null; throw error; }
}

async function writeExclusiveSynced(path: string, bytes: Uint8Array): Promise<void> {
  const file = await open(path, "wx");
  try {
    await file.writeFile(bytes);
    await file.sync();
  } finally { await file.close(); }
}

async function atomicBytes(path: string, bytes: Uint8Array, previous: Uint8Array | null): Promise<void> {
  const temporary = `${path}.${randomUUID()}.tmp`;
  await writeExclusiveSynced(temporary, bytes);
  try {
    const actual = await readFile(temporary);
    if (!bytesEqual(actual, bytes)) throw new LibraryError("PUBLICATION_VERIFICATION_FAILED");
    const current = await optionalBytes(path);
    if ((current === null) !== (previous === null) ||
        (current !== null && previous !== null && !bytesEqual(current, previous))) {
      throw new LibraryError("LIBRARY_CONCURRENT_CHANGE");
    }
    await rename(temporary, path);
  } catch (error) {
    await rm(temporary, { force: true });
    throw error;
  }
}

export const nodeBibleLibraryPort: BibleLibraryPort = {
  libraryRoot(root) {
    const path = resolve(root);
    const temp = resolve(tmpdir());
    if (path !== PERMANENT && !path.startsWith(temp + sep)) {
      throw new LibraryError("LIBRARY_ROOT_REJECTED");
    }
    return path;
  },
  join,
  sourceRoot(root, libraryRoot) {
    const path = resolve(root);
    if (path === libraryRoot || path.startsWith(libraryRoot + sep)) {
      throw new LibraryError("SOURCE_ROOT_REJECTED");
    }
    const code = basename(path).split(" ")[0].toUpperCase();
    if (!/^[A-Z][A-Z0-9_]*$/.test(code)) throw new LibraryError("SOURCE_ROOT_REJECTED");
    return { path, code };
  },
  scripturePath: resolveScripturePath,
  async kind(path) {
    const stat = await lstat(path);
    if (stat.isDirectory()) return "directory";
    if (stat.isFile()) return "file";
    return "other";
  },
  async safeDirectory(path) {
    try {
      if (!(await lstat(path)).isDirectory()) throw new LibraryError("LIBRARY_PATH_REJECTED");
    } catch (error) {
      if (!isMissing(error)) throw error;
      await mkdir(path);
    }
  },
  mkdir: async (path) => { await mkdir(path); },
  read: readFile,
  optionalBytes,
  async children(path) {
    try { return await readdir(path); }
    catch (error) { if (isMissing(error)) return []; throw error; }
  },
  writeExclusiveSynced,
  atomicBytes,
  move: rename,
  remove: async (path, recursive = false) => { await rm(path, recursive ? { recursive: true } : undefined); },
  newOperationId: randomUUID,
  hash: sha256,
  initializeSqlJs: initializeNodeSqlJs,
  encode: (text) => Buffer.from(text),
  decode: (bytes) => Buffer.from(bytes).toString(),
  isMissing,
  isExists: (error) => (error as NodeJS.ErrnoException)?.code === "EEXIST",
};
