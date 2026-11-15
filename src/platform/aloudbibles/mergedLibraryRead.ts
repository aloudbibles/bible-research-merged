import type { Database, SqlValue } from "sql.js";

export const LIBRARY_TABLES = ["books", "chapters", "sections", "verses"] as const;
export type LibraryTable = (typeof LIBRARY_TABLES)[number];
export type LibraryOffsets = Record<LibraryTable, number>;

export interface InstalledLibraryWork {
  readonly code: string;
  readonly name: string;
  readonly locale: string;
  readonly charset: string;
  readonly content: string;
  readonly scripturePath: string;
  readonly source: { readonly byteLength: number; readonly sha256: string };
  readonly database: { readonly byteLength: number; readonly sha256: string };
  readonly counts: LibraryOffsets;
  readonly offsets: LibraryOffsets;
}

export function libraryRows(db: Database, sql: string, values: SqlValue[] = []): SqlValue[][] {
  const results = db.exec(sql, values);
  if (results.length > 1) throw new Error("Unexpected multiple SQLite results.");
  return results[0]?.values ?? [];
}

function one(db: Database, sql: string, values: SqlValue[] = []): SqlValue[] {
  const result = libraryRows(db, sql, values);
  if (result.length !== 1) throw new Error(`Expected one row: ${sql}`);
  return result[0];
}

export function validateLibraryOwnership(db: Database): void {
  if (libraryRows(db, "PRAGMA integrity_check")[0]?.[0] !== "ok" ||
      libraryRows(db, "PRAGMA foreign_key_check").length) {
    throw new Error("Merged SQLite integrity failure.");
  }
  if (libraryRows(db, "SELECT _id FROM books WHERE workCode NOT IN (SELECT code FROM works) LIMIT 1").length ||
      libraryRows(db, "SELECT _id FROM chapters WHERE bookId NOT IN (SELECT _id FROM books) LIMIT 1").length ||
      libraryRows(db, "SELECT _id FROM sections WHERE chapterId NOT IN (SELECT _id FROM chapters) LIMIT 1").length ||
      libraryRows(db, "SELECT _id FROM verses WHERE chapterId NOT IN (SELECT _id FROM chapters) LIMIT 1").length) {
    throw new Error("Merged parent ownership failure.");
  }
  for (const [code, ...values] of libraryRows(db, `SELECT code, booksOffset, chaptersOffset, sectionsOffset, versesOffset,
      bookCount, chapterCount, sectionCount, verseCount FROM works`)) {
    const bases = values.slice(0, 4) as number[];
    const expected = values.slice(4) as number[];
    for (const [index, table] of LIBRARY_TABLES.entries()) {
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
  }
  if (libraryRows(db, "SELECT code FROM works WHERE code NOT IN (SELECT code FROM library_source_identity) LIMIT 1").length ||
      libraryRows(db, "SELECT code FROM library_source_identity WHERE code NOT IN (SELECT code FROM works) LIMIT 1").length) {
    throw new Error("Merged source identity ownership failure.");
  }
}

export function installedLibraryEntries(db: Database): InstalledLibraryWork[] {
  validateLibraryOwnership(db);
  return libraryRows(db, `SELECT w.code, w.work, w.locale, w.charset, w.content, w.scripturePath,
      w.booksOffset, w.chaptersOffset, w.sectionsOffset, w.versesOffset,
      w.bookCount, w.chapterCount, w.sectionCount, w.verseCount,
      i.sourceByteLength, i.sourceSha256, i.databaseByteLength, i.databaseSha256
      FROM works w JOIN library_source_identity i ON i.code = w.code ORDER BY w.code`).map((row) => ({
    code: row[0] as string, name: row[1] as string, locale: row[2] as string,
    charset: row[3] as string, content: row[4] as string, scripturePath: row[5] as string,
    offsets: Object.fromEntries(LIBRARY_TABLES.map((table, i) => [table, row[6 + i]])) as LibraryOffsets,
    counts: Object.fromEntries(LIBRARY_TABLES.map((table, i) => [table, row[10 + i]])) as LibraryOffsets,
    source: { byteLength: row[14] as number, sha256: row[15] as string },
    database: { byteLength: row[16] as number, sha256: row[17] as string },
  }));
}

export function libraryManifest(entries: readonly InstalledLibraryWork[]): Uint8Array {
  const works = Object.fromEntries([...entries].sort((a, b) => a.code < b.code ? -1 : a.code > b.code ? 1 : 0)
    .map(({ code, ...entry }) => [code, { code, ...entry }]));
  return new TextEncoder().encode(JSON.stringify({ format: "BRMMultiWorkBibleLibrary", version: 1, works }, null, 2) + "\n");
}
