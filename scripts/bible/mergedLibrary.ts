import { createHash } from "node:crypto";
import { readFile, rename, writeFile } from "node:fs/promises";
import { basename, isAbsolute, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Database, SqlValue } from "sql.js";
import { initializeSqlJs } from "../../src/platform/sqlite/initializeSqlJs.js";

export const TABLES = ["books", "chapters", "sections", "verses"] as const;
export type Table = (typeof TABLES)[number];
export type Offsets = Record<Table, number>;

const COLUMNS = {
  works: ["code", "work", "version", "charset", "locale", "content", "description", "metaData", "booksOffset", "chaptersOffset", "sectionsOffset", "versesOffset", "bookCount", "chapterCount", "sectionCount", "verseCount", "bLength", "length"],
  books: ["_id", "workCode", "book", "title", "abbreviation", "metaData", "chaptersOffset", "chapterCount", "sectionCount", "verseCount", "bStart", "bLength", "cStart", "length"],
  chapters: ["_id", "bookId", "chapter", "sectionsOffset", "versesOffset", "sectionCount", "verseCount", "bStart", "bLength", "cStart", "length"],
  sections: ["_id", "chapterId", "section", "title", "versesOffset", "verseCount"],
  verses: ["_id", "chapterId", "verse", "bStart", "bLength", "cStart", "length"],
} as const;

export interface SourcePackage {
  readonly code: string;
  readonly databaseBytes: Uint8Array;
  readonly contentBytes: Uint8Array;
  readonly databaseSha256: string;
  readonly contentSha256: string;
}

export interface InstalledWork {
  readonly code: string;
  readonly name: string;
  readonly locale: string;
  readonly charset: string;
  readonly content: string;
  readonly scripturePath: string;
  readonly source: { readonly byteLength: number; readonly sha256: string };
  readonly database: { readonly byteLength: number; readonly sha256: string };
  readonly counts: Offsets;
  readonly offsets: Offsets;
}

export function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function scripturePath(code: string, fileName: string): string {
  if (!/^[A-Z][A-Z0-9_]*$/.test(code) || !/^[A-Za-z0-9][A-Za-z0-9._-]*\.txt$/.test(fileName)) {
    throw new Error("Invalid Work code or Scripture filename.");
  }
  return `sources/${code}/${fileName}`;
}

export function resolveScripturePath(root: string, code: string, path: string): string {
  if (typeof path !== "string" || path.includes("\\") || isAbsolute(path) || path !== scripturePath(code, basename(path))) {
    throw new Error("Unsafe or misbound scripturePath.");
  }
  const resolved = resolve(root, ...path.split("/"));
  if (!resolved.startsWith(resolve(root) + sep)) {
    throw new Error("scripturePath escapes library root.");
  }
  return resolved;
}

export function rows(db: Database, sql: string, values: SqlValue[] = []): SqlValue[][] {
  const results = db.exec(sql, values);
  if (results.length > 1) throw new Error("Unexpected multiple SQLite results.");
  return results[0]?.values ?? [];
}

function one(db: Database, sql: string, values: SqlValue[] = []): SqlValue[] {
  const result = rows(db, sql, values);
  if (result.length !== 1) throw new Error(`Expected one row: ${sql}`);
  return result[0];
}

export function offsets(db: Database): Offsets {
  return Object.fromEntries(TABLES.map((table) => [
    table, one(db, `SELECT COALESCE(MAX(_id), 0) FROM ${table}`)[0] as number,
  ])) as Offsets;
}

function checkedId(value: SqlValue, base: number): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 1 ||
      !Number.isSafeInteger(value + base)) throw new Error("Invalid physical ID.");
  return value + base;
}

function tableSchema(db: Database, table: string): string {
  const sql = one(db, "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", [table])[0];
  if (typeof sql !== "string") throw new Error(`Missing ${table} schema.`);
  return sql;
}

export async function createLibrary(source: SourcePackage): Promise<Database> {
  const sql = await initializeSqlJs(new Uint8Array(await readFile(
    fileURLToPath(new URL("../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url)),
  )));
  const legacy = new sql.Database(source.databaseBytes);
  const target = new sql.Database();
  try {
    for (const table of ["works", ...TABLES, "android_metadata"]) {
      const schema = tableSchema(legacy, table);
      target.run(table === "works" ? schema.replace(/\)\s*$/, ", scripturePath TEXT NOT NULL)") : schema);
    }
    target.run(`CREATE TABLE library_source_identity (
      code TEXT PRIMARY KEY, sourceByteLength INTEGER NOT NULL, sourceSha256 TEXT NOT NULL,
      databaseByteLength INTEGER NOT NULL, databaseSha256 TEXT NOT NULL
    )`);
    target.run("PRAGMA foreign_keys = ON");
    const metadata = rows(legacy, "SELECT locale FROM android_metadata");
    for (const [locale] of metadata) target.run("INSERT INTO android_metadata (locale) VALUES (?)", [locale]);
    return target;
  } catch (error) {
    target.close();
    throw error;
  } finally {
    legacy.close();
  }
}

function counts(db: Database): Offsets {
  return Object.fromEntries(TABLES.map((table) => [table, one(db, `SELECT COUNT(*) FROM ${table}`)[0] as number])) as Offsets;
}

function insert(db: Database, table: keyof typeof COLUMNS, values: SqlValue[]): void {
  const columns: readonly string[] = table === "works" ? [...COLUMNS.works, "scripturePath"] : COLUMNS[table];
  db.run(`INSERT INTO ${table} (${columns.join(", ")}) VALUES (${columns.map(() => "?").join(", ")})`, values);
}

function validateSource(db: Database, source: SourcePackage): { work: SqlValue[]; counts: Offsets } {
  if (source.databaseSha256 !== sha256(source.databaseBytes) || source.contentSha256 !== sha256(source.contentBytes)) {
    throw new Error("SOURCE_IDENTITY_MISMATCH");
  }
  for (const table of Object.keys(COLUMNS)) {
    const actual = rows(db, `PRAGMA table_info(${table})`).map((row) => row[1]);
    if (JSON.stringify(actual) !== JSON.stringify(COLUMNS[table as keyof typeof COLUMNS])) {
      throw new Error(`Unexpected source ${table} schema.`);
    }
  }
  const work = one(db, `SELECT ${COLUMNS.works.join(", ")} FROM works`);
  if (work[0] !== source.code || work[5] !== `${source.code}.txt` ||
      work[16] !== source.contentBytes.byteLength || work[3] !== "utf-8") {
    throw new Error("Invalid source Work identity.");
  }
  const inventory = counts(db);
  for (const [index, table] of TABLES.entries()) {
    if (work[12 + index] !== inventory[table]) throw new Error(`Source ${table} count mismatch.`);
  }
  if (rows(db, "PRAGMA integrity_check")[0]?.[0] !== "ok" || rows(db, "PRAGMA foreign_key_check").length) {
    throw new Error("Source SQLite integrity failure.");
  }
  if (rows(db, "SELECT _id FROM chapters WHERE bookId NOT IN (SELECT _id FROM books) LIMIT 1").length ||
      rows(db, "SELECT _id FROM sections WHERE chapterId NOT IN (SELECT _id FROM chapters) LIMIT 1").length ||
      rows(db, "SELECT _id FROM verses WHERE chapterId NOT IN (SELECT _id FROM chapters) LIMIT 1").length) {
    throw new Error("Orphaned source parent.");
  }
  for (const table of ["books", "chapters", "verses"] as const) {
    if (rows(db, `SELECT _id FROM ${table} WHERE bStart < 0 OR bLength < 0 OR bStart + bLength > ? OR cStart < 0 OR length < 0 OR cStart + length > ? LIMIT 1`,
      [source.contentBytes.byteLength, new TextDecoder("utf-8", { fatal: true }).decode(source.contentBytes).length]).length) {
      throw new Error(`Invalid source ${table} range.`);
    }
  }
  return { work, counts: inventory };
}

export function validateOwnership(db: Database): void {
  if (rows(db, "PRAGMA integrity_check")[0]?.[0] !== "ok" || rows(db, "PRAGMA foreign_key_check").length) {
    throw new Error("Merged SQLite integrity failure.");
  }
  if (rows(db, "SELECT _id FROM books WHERE workCode NOT IN (SELECT code FROM works) LIMIT 1").length ||
      rows(db, "SELECT _id FROM chapters WHERE bookId NOT IN (SELECT _id FROM books) LIMIT 1").length ||
      rows(db, "SELECT _id FROM sections WHERE chapterId NOT IN (SELECT _id FROM chapters) LIMIT 1").length ||
      rows(db, "SELECT _id FROM verses WHERE chapterId NOT IN (SELECT _id FROM chapters) LIMIT 1").length) {
    throw new Error("Merged parent ownership failure.");
  }
  for (const [code, ...values] of rows(db, `SELECT code, booksOffset, chaptersOffset, sectionsOffset, versesOffset,
      bookCount, chapterCount, sectionCount, verseCount FROM works`)) {
    const bases = values.slice(0, 4) as number[];
    const expected = values.slice(4) as number[];
    for (const [index, table] of TABLES.entries()) {
      const parent = table === "books" ? "books" : table === "chapters" ? "books" : "chapters";
      const ownership = table === "books"
        ? "workCode = ?"
        : table === "chapters"
          ? "bookId IN (SELECT _id FROM books WHERE workCode = ?)"
          : `chapterId IN (SELECT c._id FROM chapters c JOIN books b ON b._id = c.bookId WHERE b.workCode = ?)`;
      const inRange = one(db, `SELECT COUNT(*) FROM ${table} WHERE _id > ? AND _id <= ?`,
        [bases[index], bases[index] + expected[index]])[0];
      const owned = one(db, `SELECT COUNT(*) FROM ${table} WHERE ${ownership}`, [code])[0];
      const ownedInRange = one(db, `SELECT COUNT(*) FROM ${table} WHERE ${ownership} AND _id > ? AND _id <= ?`,
        [code, bases[index], bases[index] + expected[index]])[0];
      if (inRange !== expected[index] || owned !== expected[index] || ownedInRange !== expected[index]) {
        throw new Error(`Work ${code} ${table} range/ownership mismatch (${parent}).`);
      }
    }
    if (rows(db, "SELECT code FROM works WHERE code NOT IN (SELECT code FROM library_source_identity) LIMIT 1").length ||
        rows(db, "SELECT code FROM library_source_identity WHERE code NOT IN (SELECT code FROM works) LIMIT 1").length) {
      throw new Error("Merged source identity ownership failure.");
    }
  }
}

export function installWork(target: Database, source: SourcePackage, prior?: InstalledWork): { status: "installed" | "already-installed"; entry: InstalledWork } {
  const legacy = new (target.constructor as { new (bytes?: Uint8Array): Database })(source.databaseBytes);
  try {
    const { work, counts: inventory } = validateSource(legacy, source);
    const path = scripturePath(source.code, work[5] as string);
    const existing = rows(target, "SELECT code FROM works WHERE code = ?", [source.code]);
    if (existing.length) {
      validateOwnership(target);
      const entry = installedEntry(target, source);
      const current = one(target, `SELECT ${COLUMNS.works.join(", ")} FROM works WHERE code = ?`, [source.code]);
      if (!prior || JSON.stringify(prior) !== JSON.stringify(entry) ||
          JSON.stringify(current.slice(0, 8)) !== JSON.stringify(work.slice(0, 8)) ||
          JSON.stringify(current.slice(12, 18)) !== JSON.stringify(work.slice(12, 18)) ||
          entry.scripturePath !== path || JSON.stringify(entry.counts) !== JSON.stringify(inventory)) {
        throw new Error("INSTALLED_WORK_CONFLICT");
      }
      return { status: "already-installed", entry };
    }
    target.run("BEGIN IMMEDIATE");
    try {
      const bases = offsets(target);
      insert(target, "works", [
        ...work.slice(0, 8), ...TABLES.map((table) => bases[table]), ...work.slice(12), path,
      ]);
      for (const table of TABLES) {
        const query = `SELECT ${COLUMNS[table].join(", ")} FROM ${table} ORDER BY _id`;
        for (const sourceRow of rows(legacy, query)) {
          const shifted = [...sourceRow];
          shifted[0] = checkedId(shifted[0], bases[table]);
          if (table === "chapters") shifted[1] = checkedId(shifted[1], bases.books);
          if (table === "sections" || table === "verses") shifted[1] = checkedId(shifted[1], bases.chapters);
          insert(target, table, shifted);
        }
      }
      target.run("INSERT INTO library_source_identity VALUES (?, ?, ?, ?, ?)", [
        source.code, source.contentBytes.length, source.contentSha256,
        source.databaseBytes.length, source.databaseSha256,
      ]);
      validateOwnership(target);
      target.run("COMMIT");
      return { status: "installed", entry: installedEntry(target, source) };
    } catch (error) {
      target.run("ROLLBACK");
      throw error;
    }
  } finally {
    legacy.close();
  }
}

function installedEntry(db: Database, source: SourcePackage): InstalledWork {
  const row = one(db, `SELECT code, work, locale, charset, content, scripturePath,
      booksOffset, chaptersOffset, sectionsOffset, versesOffset,
      bookCount, chapterCount, sectionCount, verseCount FROM works WHERE code = ?`, [source.code]);
  return {
    code: row[0] as string, name: row[1] as string, locale: row[2] as string,
    charset: row[3] as string, content: row[4] as string, scripturePath: row[5] as string,
    source: { byteLength: source.contentBytes.length, sha256: source.contentSha256 },
    database: { byteLength: source.databaseBytes.length, sha256: source.databaseSha256 },
    offsets: Object.fromEntries(TABLES.map((table, i) => [table, row[6 + i]])) as Offsets,
    counts: Object.fromEntries(TABLES.map((table, i) => [table, row[10 + i]])) as Offsets,
  };
}

export function installedEntries(db: Database): InstalledWork[] {
  validateOwnership(db);
  return rows(db, `SELECT w.code, w.work, w.locale, w.charset, w.content, w.scripturePath,
      w.booksOffset, w.chaptersOffset, w.sectionsOffset, w.versesOffset,
      w.bookCount, w.chapterCount, w.sectionCount, w.verseCount,
      i.sourceByteLength, i.sourceSha256, i.databaseByteLength, i.databaseSha256
      FROM works w JOIN library_source_identity i ON i.code = w.code ORDER BY w.code`).map((row) => ({
    code: row[0] as string, name: row[1] as string, locale: row[2] as string,
    charset: row[3] as string, content: row[4] as string, scripturePath: row[5] as string,
    offsets: Object.fromEntries(TABLES.map((table, i) => [table, row[6 + i]])) as Offsets,
    counts: Object.fromEntries(TABLES.map((table, i) => [table, row[10 + i]])) as Offsets,
    source: { byteLength: row[14] as number, sha256: row[15] as string },
    database: { byteLength: row[16] as number, sha256: row[17] as string },
  }));
}

export function removeWork(db: Database, code: string): void {
  db.run("BEGIN IMMEDIATE");
  try {
    validateOwnership(db);
    if (rows(db, "SELECT code FROM works WHERE code = ?", [code]).length !== 1) {
      throw new Error("Work is not installed.");
    }
    const ownership = {
      verses: "chapterId IN (SELECT c._id FROM chapters c JOIN books b ON b._id = c.bookId WHERE b.workCode = ?)",
      sections: "chapterId IN (SELECT c._id FROM chapters c JOIN books b ON b._id = c.bookId WHERE b.workCode = ?)",
      chapters: "bookId IN (SELECT _id FROM books WHERE workCode = ?)",
      books: "workCode = ?",
    };
    for (const table of [...TABLES].reverse()) {
      db.run(`DELETE FROM ${table} WHERE ${ownership[table]}`, [code]);
    }
    db.run("DELETE FROM works WHERE code = ?", [code]);
    db.run("DELETE FROM library_source_identity WHERE code = ?", [code]);
    validateOwnership(db);
    db.run("COMMIT");
  } catch (error) {
    db.run("ROLLBACK");
    throw error;
  }
}

export function manifest(entries: readonly InstalledWork[]): Uint8Array {
  const works = Object.fromEntries([...entries].sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0).map(({ code, ...entry }) => [code, { code, ...entry }]));
  return new TextEncoder().encode(JSON.stringify({ format: "BRMMultiWorkBibleLibrary", version: 1, works }, null, 2) + "\n");
}

export async function publishFile(file: string, bytes: Uint8Array): Promise<void> {
  const temporary = `${file}.${process.pid}.tmp`;
  await writeFile(temporary, bytes, { flag: "wx" });
  try {
    await rename(temporary, file);
  } catch (error) {
    const { unlink } = await import("node:fs/promises");
    await unlink(temporary);
    throw error;
  }
}
