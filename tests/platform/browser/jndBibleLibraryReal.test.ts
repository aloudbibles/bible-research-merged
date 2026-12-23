import { deepStrictEqual, strictEqual } from "node:assert";
import { lstat, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { describe, it } from "vitest";
import { BibleLibrary } from "../../../scripts/bible/bibleLibrary.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";
import { rows, sha256 } from "../../../scripts/bible/mergedLibrary.js";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import { createBrowserBibleRepositoryRuntime } from "../../../src/platform/browser/createBrowserBibleRepositoryRuntime.js";
import type { BrowserDirectoryHandle } from "../../../src/platform/browser/BrowserDirectoryRawByteFileReader.js";

const JND_SOURCE_LENGTH = 4_423_136;
const JND_SOURCE_SHA256 = "894153e600bce887767e92b9886221bcb9e666ed66093ad5ee144cd71b3b0e52";
const BASELINE_IDENTITIES = {
  CUVS: {
    source: "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3",
    database: "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3",
  },
  KJV: {
    source: "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715",
    database: "2b94be4ffe7a22b147c494da6eabbd7fbd05493d8d3e29d29b2a49aa2d44d873",
  },
} as const;

function directory(root: string): BrowserDirectoryHandle {
  return {
    kind: "directory",
    async getFileHandle(name) {
      if (name.includes("/") || name.includes("\\") || name === "." || name === "..") {
        throw new Error("Non-local file component.");
      }
      let info;
      try { info = await lstat(join(root, name)); }
      catch (error) {
        if ((error as NodeJS.ErrnoException).code === "ENOENT") {
          throw new DOMException("Bible file unavailable.", "NotFoundError");
        }
        throw error;
      }
      if (!info.isFile() || info.isSymbolicLink()) throw new Error("Not a regular Bible file.");
      return {
        kind: "file",
        async getFile() { return new Blob([Uint8Array.from(await readFile(join(root, name)))]); },
      };
    },
    async getDirectoryHandle(name) {
      if (name.includes("/") || name.includes("\\") || name === "." || name === "..") {
        throw new Error("Non-local directory component.");
      }
      const info = await lstat(join(root, name));
      if (!info.isDirectory() || info.isSymbolicLink()) throw new Error("Not a regular Bible directory.");
      return directory(join(root, name));
    },
    async queryPermission() { return "granted"; },
    async requestPermission() { return "granted"; },
  };
}

describe("reviewed JND development library", () => {
  const libraryRoot = process.env.BRM_JND_LIBRARY_ROOT;
  const acceptance = libraryRoot ? it : it.skip;

  acceptance("verifies source-derived Books and real JND navigation in a candidate library", async () => {
    const reviewRoot = resolve("local-input", "bible-jnd-review");
    const reviewedSource = await readFile(join(reviewRoot, "sources", "JND", "JND.txt"));
    strictEqual(reviewedSource.byteLength, JND_SOURCE_LENGTH);
    strictEqual(sha256(reviewedSource), JND_SOURCE_SHA256);
    const qualityBytes = await readFile(join(reviewRoot, "source-quality.json"));
    const quality = JSON.parse(qualityBytes.toString("utf8")) as {
      status: string;
      productEligible: boolean;
      developmentDisplayEligible: boolean;
      issues: readonly {
        kind: string;
        bookNumber?: unknown;
        chapterNumber?: unknown;
        verseNumber?: unknown;
      }[];
    };
    strictEqual(quality.status, "QUARANTINED_FOR_REVIEW");
    strictEqual(quality.productEligible, false);
    strictEqual(quality.developmentDisplayEligible, true);
    strictEqual(quality.issues.length, 9);
    strictEqual(quality.issues.every((issue) => issue.kind === "EMPTY_VERSE"), true);

    const root = libraryRoot!;
    const installedSource = await readFile(join(root, "sources", "JND", "JND.txt"));
    strictEqual(installedSource.byteLength, JND_SOURCE_LENGTH);
    strictEqual(sha256(installedSource), JND_SOURCE_SHA256);
    deepStrictEqual(installedSource, reviewedSource);
    deepStrictEqual(await readFile(join(root, "source-quality.json")), qualityBytes);

    const library = new BibleLibrary(root);
    const inspection = await library.verifyLibrary();
    strictEqual(inspection.status, "HEALTHY");
    deepStrictEqual(inspection.works.map((work) => work.code), ["CUVS", "JND", "KJV"]);
    for (const [code, identities] of Object.entries(BASELINE_IDENTITIES)) {
      const work = inspection.works.find((entry) => entry.code === code);
      if (!work) throw new Error(`Missing unchanged ${code} Work.`);
      strictEqual(work.source.sha256, identities.source);
      strictEqual(work.database.sha256, identities.database);
    }

    const sql = await initializeNodeSqlJs();
    const sourceDb = new sql.Database(await readFile(join(reviewRoot, "bibles.sqlite")));
    const sourceBooks = rows(sourceDb,
      `SELECT book, title, abbreviation, chaptersOffset, chapterCount, sectionCount, verseCount
       FROM books WHERE workCode = ? ORDER BY book`, ["JND"]);
    sourceDb.close();

    const runtime = createBrowserBibleRepositoryRuntime({
      directoryHandle: directory(root),
      kind: "library",
    });
    try {
      await runtime.verify();
      deepStrictEqual(
        (await runtime.repository.getWorks()).map((work) => work.code),
        ["CUVS", "JND", "KJV"],
      );
      const jndWork = await runtime.repository.getWork("JND");
      strictEqual(jndWork?.name, "French Darby 2006");
      strictEqual(jndWork?.locale, "fr");

      const books = await runtime.repository.getBooks("JND");
      strictEqual(books.length, 66);
      deepStrictEqual(books.map((book) => book.bookNumber),
        CANONICAL_BOOKS.map((book) => book.bookNumber));
      deepStrictEqual(books.map((book) => [
        book.bookNumber, book.title, book.abbreviation, book.chaptersOffset,
        book.chapterCount, book.sectionCount, book.verseCount,
      ]), sourceBooks);

      for (const [number, title, abbreviation] of [
        [1, "Genèse", "Gn"],
        [9, "1 Samuel", "1S"],
        [23, "ésa?e", "Es"],
        [40, "Matthieu", "Mt"],
        [43, "Jean", "Jn"],
        [66, "Apocalypse", "Ap"],
      ] as const) {
        const book = books[number - 1];
        strictEqual(book?.title, title);
        strictEqual(book?.abbreviation, abbreviation);
      }

      const chapter = await runtime.repository.getChapter("JND", 9, 1);
      strictEqual(chapter?.absoluteChapterNumber, 237);
      const verses = await runtime.repository.getVerses("JND", 9, 1);
      strictEqual(verses.length > 0, true);
      strictEqual(verses[0]?.workCode, "JND");
      strictEqual(verses[0]?.text.length > 0, true);

      for (const issue of quality.issues) {
        const [bookNumber, chapterNumber, verseNumber] = [
          issue.bookNumber,
          issue.chapterNumber,
          issue.verseNumber,
        ];
        if (
          typeof bookNumber !== "number" ||
          typeof chapterNumber !== "number" ||
          typeof verseNumber !== "number"
        ) {
          throw new Error("Invalid reviewed EMPTY_VERSE coordinate.");
        }
        const emptyJndVerse = await runtime.repository.getVerse(
          "JND",
          bookNumber,
          chapterNumber,
          verseNumber,
        );
        const correspondingCuvsVerse = await runtime.repository.getVerse(
          "CUVS",
          bookNumber,
          chapterNumber,
          verseNumber,
        );
        strictEqual(emptyJndVerse?.workCode, "JND");
        strictEqual(emptyJndVerse?.text, "");
        strictEqual(correspondingCuvsVerse?.workCode, "CUVS");
        strictEqual((correspondingCuvsVerse?.text.length ?? 0) > 0, true);
      }
    } finally {
      await runtime.dispose();
      library.close();
    }
  }, 120_000);
});
