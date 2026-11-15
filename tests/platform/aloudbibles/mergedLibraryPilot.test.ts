import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import {
  createLibrary, installWork, manifest, offsets, removeWork, resolveScripturePath,
  rows, scripturePath, sha256, validateOwnership, type SourcePackage,
} from "../../../scripts/bible/mergedLibrary.js";
import { createPhysicalFixture } from "./physicalFixture.js";

export async function packages(): Promise<{ sources: SourcePackage[]; dispose(): Promise<void> }> {
  const fixture = await createPhysicalFixture();
  const sql = await initializeSqlJs();
  const original = await readFile(resolve(fixture.root, fixture.databaseFileName));
  const sources: SourcePackage[] = [];
  for (const code of ["A", "B", "C", "D"]) {
    const template = new sql.Database(original);
    const db = new sql.Database();
    try {
      for (const table of ["works", "books", "chapters", "sections", "verses"]) {
        const definition = rows(template, "SELECT sql FROM sqlite_master WHERE name = ?", [table])[0][0];
        db.run(String(definition));
      }
      db.run("CREATE TABLE android_metadata (locale TEXT DEFAULT 'en_US')");
      db.run(`INSERT INTO works (code, work, version, charset, locale, content,
        description, metaData, booksOffset, chaptersOffset, sectionsOffset, versesOffset,
        bookCount, chapterCount, sectionCount, verseCount, bLength, length)
        VALUES (?, ?, 'test', 'utf-8', 'en', ?, '', '', 0, 0, 0, 0, 1, 1, 1, 1, 5, 4)`,
        [code, code, `${code}.txt`]);
      db.run(`INSERT INTO books (_id, workCode, book, title, abbreviation, metaData,
        chaptersOffset, chapterCount, sectionCount, verseCount, bStart, bLength, cStart, length)
        VALUES (1, ?, 1, 'Genesis', 'Gen', '', 0, 1, 1, 1, 0, 5, 0, 4)`, [code]);
      db.run(`INSERT INTO chapters (_id, bookId, chapter, sectionsOffset, versesOffset,
        sectionCount, verseCount, bStart, bLength, cStart, length)
        VALUES (1, 1, 1, 0, 0, 1, 1, 0, 5, 0, 4)`);
      db.run(`INSERT INTO sections (_id, chapterId, section, title, versesOffset, verseCount)
        VALUES (1, 1, 1, 'Start', 0, 1)`);
      db.run(`INSERT INTO verses (_id, chapterId, verse, bStart, bLength, cStart, length)
        VALUES (1, 1, 1, 0, 1, 0, 1)`);
      const databaseBytes = db.export();
      sources.push({
        code, databaseBytes, databaseSha256: sha256(databaseBytes),
        contentBytes: fixture.contentBytes, contentSha256: sha256(fixture.contentBytes),
      });
    } finally {
      db.close();
      template.close();
    }
  }
  return { sources, dispose: () => fixture.dispose() };
}

describe("disposable merged Bible library", () => {
  it("accepts only portable Work-owned Scripture paths", () => {
    expect(scripturePath("CUVS", "CUVS.txt")).toBe("sources/CUVS/CUVS.txt");
    const root = resolve("library-root");
    expect(resolveScripturePath(root, "CUVS", "sources/CUVS/CUVS.txt"))
      .toBe(resolve(root, "sources", "CUVS", "CUVS.txt"));
    for (const path of [
      "sources/KJV/CUVS.txt", "sources/CUVS/../KJV.txt",
      "sources//CUVS.txt", "C:\\data\\CUVS.txt", "\\\\server\\share\\CUVS.txt",
      "https://example.org/CUVS.txt", "/sources/CUVS/CUVS.txt",
      "sources\\CUVS\\CUVS.txt",
    ]) {
      expect(() => resolveScripturePath(root, "CUVS", path)).toThrow();
    }
  });

  it("materializes all four physical and parent IDs, rejects conflicts, and rolls back failures", async () => {
    const fixture = await packages();
    const db = await createLibrary(fixture.sources[0]);
    try {
      expect(rows(db, "PRAGMA table_info(works)").map((row) => row[1])).toContain("scripturePath");
      expect(offsets(db)).toEqual({ books: 0, chapters: 0, sections: 0, verses: 0 });
      const a = installWork(db, fixture.sources[0]);
      const b = installWork(db, fixture.sources[1]);
      expect(a.entry.offsets).toEqual({ books: 0, chapters: 0, sections: 0, verses: 0 });
      expect(b.entry.offsets).toEqual({ books: 1, chapters: 1, sections: 1, verses: 1 });
      for (const table of ["books", "chapters", "sections", "verses"]) {
        expect(rows(db, `SELECT _id FROM ${table} ORDER BY _id`)).toEqual([[1], [2]]);
      }
      expect(rows(db, "SELECT c._id, b.workCode FROM chapters c JOIN books b ON b._id = c.bookId ORDER BY c._id"))
        .toEqual([[1, "A"], [2, "B"]]);
      expect(rows(db, "SELECT s._id, s.chapterId, v._id, v.chapterId FROM sections s JOIN verses v ON v.chapterId = s.chapterId ORDER BY s._id"))
        .toEqual([[1, 1, 1, 1], [2, 2, 2, 2]]);
      validateOwnership(db);
      expect(installWork(db, fixture.sources[1], b.entry).status).toBe("already-installed");
      expect(() => installWork(db, fixture.sources[1])).toThrow("INSTALLED_WORK_CONFLICT");
      const modified = { ...fixture.sources[1], contentSha256: "0".repeat(64) };
      expect(() => installWork(db, modified, b.entry)).toThrow("SOURCE_IDENTITY_MISMATCH");
      const copy = db.export();
      const sql = await initializeSqlJs();
      const reopened = new sql.Database(copy);
      try {
        validateOwnership(reopened);
        expect(rows(reopened, "SELECT code FROM works ORDER BY code")).toEqual([["A"], ["B"]]);
      } finally {
        reopened.close();
      }
      db.run("CREATE TRIGGER stop_c BEFORE INSERT ON chapters WHEN NEW._id = 3 BEGIN SELECT RAISE(ABORT, 'stopped'); END");
      expect(() => installWork(db, fixture.sources[2])).toThrow("stopped");
      expect(rows(db, "SELECT code FROM works ORDER BY code")).toEqual([["A"], ["B"]]);
      db.run("DROP TRIGGER stop_c");
      expect(manifest([b.entry, a.entry])).toEqual(manifest([a.entry, b.entry]));
    } finally {
      db.close();
      await fixture.dispose();
    }
  });

  it("allocates D beyond C after deleting B rather than filling the middle hole", async () => {
    const fixture = await packages();
    const db = await createLibrary(fixture.sources[0]);
    try {
      const [a, b, c] = fixture.sources.slice(0, 3).map((source) => installWork(db, source).entry);
      expect(c.offsets).toEqual({ books: 2, chapters: 2, sections: 2, verses: 2 });
      removeWork(db, "B");
      expect(rows(db, "SELECT _id FROM books ORDER BY _id")).toEqual([[1], [3]]);
      expect(offsets(db)).toEqual({ books: 3, chapters: 3, sections: 3, verses: 3 });
      const d = installWork(db, fixture.sources[3]).entry;
      expect(d.offsets).toEqual({ books: 3, chapters: 3, sections: 3, verses: 3 });
      expect(rows(db, "SELECT _id, workCode FROM books ORDER BY _id"))
        .toEqual([[1, "A"], [3, "C"], [4, "D"]]);
      expect(rows(db, "SELECT _id, bookId FROM chapters ORDER BY _id"))
        .toEqual([[1, 1], [3, 3], [4, 4]]);
      validateOwnership(db);
      expect(a.offsets.books).toBe(0);
      expect(b.offsets.books).toBe(1);
      db.run("UPDATE verses SET chapterId = 1 WHERE _id = 4");
      expect(() => removeWork(db, "D")).toThrow("range/ownership mismatch");
      expect(rows(db, "SELECT code FROM works ORDER BY code")).toEqual([["A"], ["C"], ["D"]]);
    } finally {
      db.close();
      await fixture.dispose();
    }
  });
});
