import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import { NodeRawByteFileReader } from "./NodeRawByteFileReader.js";

export const FIXTURE_CONTENT = "AéZB";
const DATABASE_FILE = "legacy.sqlite";
const MANIFEST_FILE = "content-identity.json";
const CONTENT_FILE = "synthetic.txt";

export interface PhysicalFixture {
  readonly root: string;
  readonly files: NodeRawByteFileReader;
  readonly databaseFileName: string;
  readonly manifestFileName: string;
  readonly contentFileName: string;
  readonly contentBytes: Uint8Array;
  mutateContentByte(index: number, value: number): Promise<void>;
  dispose(): Promise<void>;
}

export async function createPhysicalFixture(options?: {
  readonly workContentName?: string;
  readonly nullWorkSectionCount?: boolean;
  readonly nullBookSectionCount?: boolean;
  readonly nullChapterSectionCount?: boolean;
  readonly workByteLengthAdjustment?: number;
  readonly manifestByteLengthAdjustment?: number;
  readonly appendContentByte?: boolean;
}): Promise<PhysicalFixture> {
  const root = await mkdtemp(join(tmpdir(), "bible-research-v04e-"));
  const files = new NodeRawByteFileReader(root);
  const contentBytes = new TextEncoder().encode(FIXTURE_CONTENT);
  const sql = await initializeSqlJs(
    new Uint8Array(
      await readFile(
        resolve(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm"),
      ),
    ),
  );
  const database = new sql.Database();
  try {
    database.run(`
      CREATE TABLE works (
        code TEXT PRIMARY KEY, work TEXT NOT NULL, version TEXT NOT NULL,
        charset TEXT NOT NULL, locale TEXT NOT NULL, content TEXT NOT NULL,
        description TEXT NOT NULL, metaData TEXT NOT NULL,
        booksOffset INTEGER NOT NULL, chaptersOffset INTEGER NOT NULL,
        sectionsOffset INTEGER NOT NULL, versesOffset INTEGER NOT NULL,
        bookCount INTEGER NOT NULL, chapterCount INTEGER NOT NULL,
        sectionCount INTEGER, verseCount INTEGER NOT NULL,
        bLength INTEGER NOT NULL, length INTEGER NOT NULL
      );
      CREATE TABLE books (
        _id INTEGER PRIMARY KEY, workCode TEXT NOT NULL, book INTEGER NOT NULL,
        title TEXT NOT NULL, abbreviation TEXT NOT NULL, metaData TEXT NOT NULL,
        chaptersOffset INTEGER NOT NULL, chapterCount INTEGER NOT NULL,
        sectionCount INTEGER, verseCount INTEGER NOT NULL,
        bStart INTEGER NOT NULL, bLength INTEGER NOT NULL,
        cStart INTEGER NOT NULL, length INTEGER NOT NULL
      );
      CREATE TABLE chapters (
        _id INTEGER PRIMARY KEY, bookId INTEGER NOT NULL,
        chapter INTEGER NOT NULL, sectionsOffset INTEGER NOT NULL,
        versesOffset INTEGER NOT NULL, sectionCount INTEGER,
        verseCount INTEGER NOT NULL, bStart INTEGER NOT NULL,
        bLength INTEGER NOT NULL, cStart INTEGER NOT NULL,
        length INTEGER NOT NULL
      );
      CREATE TABLE sections (
        _id INTEGER PRIMARY KEY, chapterId INTEGER NOT NULL,
        section INTEGER NOT NULL, title TEXT NOT NULL,
        versesOffset INTEGER NOT NULL, verseCount INTEGER NOT NULL
      );
      CREATE TABLE verses (
        _id INTEGER PRIMARY KEY, chapterId INTEGER NOT NULL,
        verse INTEGER NOT NULL, bStart INTEGER NOT NULL,
        bLength INTEGER NOT NULL, cStart INTEGER NOT NULL,
        length INTEGER NOT NULL
      );
    `);

    database.run(
      `INSERT INTO works (
        code, work, version, charset, locale, content, description, metaData,
        booksOffset, chaptersOffset, sectionsOffset, versesOffset,
        bookCount, chapterCount, sectionCount, verseCount, bLength, length
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        "synthetic",
        "Synthetic physical fixture",
        "test",
        "utf-8",
        "en",
        options?.workContentName ?? CONTENT_FILE,
        "",
        "",
        0,
        0,
        0,
        0,
        CANONICAL_BOOKS.length,
        1189,
        options?.nullWorkSectionCount ? null : 1,
        2,
        contentBytes.byteLength + (options?.workByteLengthAdjustment ?? 0),
        FIXTURE_CONTENT.length,
      ],
    );

    const bookInsert = database.prepare(
      `INSERT INTO books (
        _id, workCode, book, title, abbreviation, metaData, chaptersOffset,
        chapterCount, sectionCount, verseCount, bStart, bLength, cStart, length
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const book of [...CANONICAL_BOOKS].reverse()) {
      bookInsert.run([
        1000 + book.bookNumber,
        "synthetic",
        book.bookNumber,
        book.title,
        book.abbreviation,
        "",
        book.chaptersOffset,
        book.chapterCount,
        options?.nullBookSectionCount && book.bookNumber === 43
          ? null
          : book.bookNumber === 43
            ? 1
            : 0,
        book.bookNumber === 43 ? 2 : 0,
        0,
        contentBytes.byteLength,
        0,
        FIXTURE_CONTENT.length,
      ]);
    }
    bookInsert.free();

    const chapterInsert = database.prepare(
      `INSERT INTO chapters (
        _id, bookId, chapter, sectionsOffset, versesOffset, sectionCount,
        verseCount, bStart, bLength, cStart, length
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const book of [...CANONICAL_BOOKS].reverse()) {
      for (let chapterNumber = book.chapterCount; chapterNumber >= 1; chapterNumber -= 1) {
        const absoluteChapterNumber = book.chaptersOffset + chapterNumber;
        chapterInsert.run([
          10000 + absoluteChapterNumber,
          1000 + book.bookNumber,
          chapterNumber,
          0,
          0,
          options?.nullChapterSectionCount && absoluteChapterNumber === 998
            ? null
            : absoluteChapterNumber === 998
              ? 1
              : 0,
          absoluteChapterNumber === 998 ? 2 : 0,
          0,
          contentBytes.byteLength,
          0,
          FIXTURE_CONTENT.length,
        ]);
      }
    }
    chapterInsert.free();

    database.run(
      `INSERT INTO sections (
        _id, chapterId, section, title, versesOffset, verseCount
      ) VALUES (?, ?, ?, ?, ?, ?)`,
      [70001, 10998, 1, "Synthetic section", 0, 2],
    );

    const verseInsert = database.prepare(
      `INSERT INTO verses (
        _id, chapterId, verse, bStart, bLength, cStart, length
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    verseInsert.run([90002, 10998, 2, 1, 2, 1, 1]);
    verseInsert.run([90001, 10998, 1, 0, 1, 0, 1]);
    verseInsert.free();

    await writeFile(join(root, DATABASE_FILE), database.export());
  } finally {
    database.close();
  }
  const physicalContentBytes = options?.appendContentByte
    ? new Uint8Array([...contentBytes, 0x21])
    : contentBytes;
  await writeFile(join(root, CONTENT_FILE), physicalContentBytes);

  const digest = await new WebCryptoSha256Provider().digest(contentBytes);
  const manifest = {
    format: "AloudBiblesContentIdentity",
    version: 1,
    works: {
      [CONTENT_FILE]: {
        fileName: CONTENT_FILE,
        byteLength:
          contentBytes.byteLength + (options?.manifestByteLengthAdjustment ?? 0),
        hashAlgorithm: "SHA-256",
        sha256: digest,
      },
    },
  };
  await writeFile(join(root, MANIFEST_FILE), JSON.stringify(manifest), "utf8");

  return {
    root,
    files,
    databaseFileName: DATABASE_FILE,
    manifestFileName: MANIFEST_FILE,
    contentFileName: CONTENT_FILE,
    contentBytes,
    async mutateContentByte(index: number, value: number): Promise<void> {
      const mutated = new Uint8Array(contentBytes);
      mutated[index] = value;
      await writeFile(join(root, CONTENT_FILE), mutated);
    },
    async dispose(): Promise<void> {
      await rm(root, { recursive: true, force: true });
    },
  };
}
