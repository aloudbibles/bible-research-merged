import type { LegacyContentIdentity } from "../../core/legacy/LegacyContentIdentity.js";
import type { AloudBiblesReadInput } from "../../core/legacy/AloudBiblesReader.js";
import type {
  LegacyBookRecord,
  LegacyChapterRecord,
  LegacySectionRecord,
  LegacyVerseRecord,
  LegacyWorkRecord,
} from "../../core/legacy/LegacyRecords.js";
import type { Database as SqlJsDatabase, SqlValue } from "sql.js";
import type { RawByteFileReader } from "../files/RawByteFileReader.js";
import { initializeSqlJs } from "../sqlite/initializeSqlJs.js";
import { parseLegacyContentManifest } from "./LegacyContentManifestParser.js";
import {
  installedLibraryEntries, libraryManifest, libraryRows, type InstalledLibraryWork,
} from "./mergedLibraryRead.js";
import type { AloudBiblesRepositorySource } from "./AloudBiblesRepositorySource.js";

export class BibleLibraryReadError extends Error {
  constructor(readonly code: string, message: string, options?: ErrorOptions) {
    super(message, options);
  }
}

const WORK_CODES_SQL = "SELECT code FROM works ORDER BY code";
const WORK_SQL = `SELECT
  code, work, version, charset, locale, content, description, metaData,
  booksOffset, chaptersOffset, sectionsOffset, versesOffset,
  bookCount, chapterCount, sectionCount, verseCount, bLength, length
FROM works
WHERE code = ?`;
const BOOKS_SQL = `SELECT
  _id, workCode, book, title, abbreviation, metaData, chaptersOffset,
  chapterCount, sectionCount, verseCount, bStart, bLength, cStart, length
FROM books
WHERE workCode = ?
ORDER BY book`;
const CHAPTERS_SQL = `SELECT
  c._id, c.bookId, c.chapter, c.sectionsOffset, c.versesOffset,
  c.sectionCount, c.verseCount, c.bStart, c.bLength, c.cStart, c.length
FROM chapters AS c
JOIN books AS b ON b._id = c.bookId
WHERE b.workCode = ?
ORDER BY b.book, c.chapter`;
const SECTIONS_SQL = `SELECT
  s._id, s.chapterId, s.section, s.title, s.versesOffset, s.verseCount
FROM sections AS s
JOIN chapters AS c ON c._id = s.chapterId
JOIN books AS b ON b._id = c.bookId
WHERE b.workCode = ?
ORDER BY b.book, c.chapter, s.section`;
const VERSES_SQL = `SELECT
  v._id, v.chapterId, v.verse, v.bStart, v.bLength, v.cStart, v.length
FROM verses AS v
JOIN chapters AS c ON c._id = v.chapterId
JOIN books AS b ON b._id = c.bookId
WHERE b.workCode = ?
ORDER BY b.book, c.chapter, v.verse`;

export interface SqliteAloudBiblesRepositorySourceOptions {
  readonly databaseFileName: string;
  readonly manifestFileName: string;
  readonly library?: boolean;
}

export class SqliteAloudBiblesRepositorySource
  implements AloudBiblesRepositorySource
{
  #databasePromise?: Promise<SqlJsDatabase>;
  #manifestPromise?: ReturnType<typeof loadManifest>;
  #libraryEntries?: ReadonlyMap<string, InstalledLibraryWork>;
  #libraryManifestPromise?: Promise<void>;
  #disposed = false;

  constructor(
    private readonly files: RawByteFileReader,
    private readonly options: SqliteAloudBiblesRepositorySourceOptions,
  ) {}

  async listWorkCodes(): Promise<readonly string[]> {
    const database = await this.getDatabase();
    this.assertOpen();
    if (this.options.library) {
      return Object.freeze([...this.#libraryEntries!.keys()]);
    }
    return Object.freeze(
      queryRows(database, WORK_CODES_SQL).map((row, index) =>
        requiredString(row, 0, `works[${index}].code`),
      ),
    );
  }

  async loadWork(workCode: string): Promise<AloudBiblesReadInput> {
    const database = await this.getDatabase();
    this.assertOpen();
    const workRows = queryRows(database, WORK_SQL, [workCode]);
    if (workRows.length !== 1) {
      throw new Error(
        `Expected exactly one SQLite Work row for ${JSON.stringify(workCode)}; found ${workRows.length}.`,
      );
    }

    const work = mapWork(workRows[0]);
    if (work.code !== workCode) {
      throw new Error("SQLite Work code does not match the requested Work code.");
    }

    const books = queryRows(database, BOOKS_SQL, [workCode]).map(mapBook);
    const chapters = queryRows(database, CHAPTERS_SQL, [workCode]).map(
      mapChapter,
    );
    const sections = queryRows(database, SECTIONS_SQL, [workCode]).map(
      mapSection,
    );
    const verses = queryRows(database, VERSES_SQL, [workCode]).map(mapVerse);

    if (this.options.library) await this.getLibraryManifest();
    this.assertOpen();
    const entry = this.options.library ? this.#libraryEntries?.get(workCode) : undefined;
    const manifest = this.options.library ? undefined : await this.getManifest();
    this.assertOpen();
    const identity = entry ? {
      fileName: work.content,
      byteLength: entry.source.byteLength,
      hashAlgorithm: "SHA-256" as const,
      sha256: entry.source.sha256,
    } : manifest?.get(work.content);
    if (!identity) {
      throw new Error(
        `Manifest has no identity entry for Work content ${JSON.stringify(work.content)}.`,
      );
    }
    if (identity.fileName !== work.content) {
      throw new Error(
        "Manifest works key, entry fileName, and SQLite Work content must match exactly.",
      );
    }
    if (work.byteLength !== identity.byteLength) {
      throw new Error(
        `SQLite Work bLength (${work.byteLength}) does not match manifest byteLength (${identity.byteLength}).`,
      );
    }

    let contentBytes: Uint8Array;
    try {
      contentBytes = await this.files.readBytes(entry ? entry.scripturePath : identity.fileName);
    } catch (error) {
      if (!this.options.library) throw error;
      throw new BibleLibraryReadError(
        isNotFound(error) ? "INSTALLED_SOURCE_MISSING" : "DIRECTORY_READ_FAILURE",
        isNotFound(error) ? "An installed Bible source is missing." : "Could not read the installed Bible source.",
        { cause: error },
      );
    }
    this.assertOpen();
    if (identity.byteLength !== contentBytes.byteLength) {
      throw new Error(
        this.options.library
          ? "Installed Bible source byte length does not match its stored identity."
          : `Manifest byteLength (${identity.byteLength}) does not match actual content byte length (${contentBytes.byteLength}).`,
      );
    }

    return {
      work,
      identity,
      contentBytes: new Uint8Array(contentBytes),
      books,
      chapters,
      sections,
      verses,
    };
  }

  async dispose(): Promise<void> {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    const databasePromise = this.#databasePromise;
    this.#databasePromise = undefined;
    this.#manifestPromise = undefined;
    this.#libraryManifestPromise = undefined;
    if (databasePromise) {
      const database = await databasePromise.catch(() => undefined);
      database?.close();
    }
  }

  private getDatabase(): Promise<SqlJsDatabase> {
    this.assertOpen();
    if (!this.#databasePromise) {
      this.#databasePromise = this.openDatabase();
    }
    return this.#databasePromise;
  }

  private async openDatabase(): Promise<SqlJsDatabase> {
    let databaseBytes: Uint8Array;
    try {
      databaseBytes = await this.files.readBytes(this.options.databaseFileName);
    } catch (error) {
      if (!this.options.library) throw error;
      throw new BibleLibraryReadError(
        isNotFound(error) ? "DATABASE_MISSING" : "DIRECTORY_READ_FAILURE",
        isNotFound(error) ? "The selected directory has no bibles.sqlite." : "Could not read the Bible library directory.",
        { cause: error },
      );
    }
    const sql = await initializeSqlJs();
    this.assertOpen();
    try {
      if (this.options.library) {
        const header = new TextEncoder().encode("SQLite format 3\0");
        if (databaseBytes.length < 100 || header.some((byte, index) => databaseBytes[index] !== byte)) {
          throw new BibleLibraryReadError("DATABASE_MALFORMED", "The Bible library SQLite database is malformed.");
        }
      }
      let database: SqlJsDatabase;
      try {
        database = new sql.Database(new Uint8Array(databaseBytes));
      } catch (error) {
        if (!this.options.library) throw error;
        throw new BibleLibraryReadError(
          "DATABASE_MALFORMED", "The Bible library SQLite database is malformed.", { cause: error },
        );
      }
      try {
        if (this.options.library) {
          const entries = installedLibraryEntries(database);
          if (libraryRows(database, "SELECT COUNT(*) FROM library_source_identity")[0]?.[0] !== entries.length) {
            throw new Error("Bible library source identity ownership mismatch.");
          }
          if (entries.length === 0) throw new BibleLibraryReadError(
            "NO_INSTALLED_WORKS", "The Bible library has no installed Works.",
          );
          for (const entry of entries) {
            validateLibraryPath(entry);
          }
          this.#libraryEntries = new Map(entries.map((entry) => [entry.code, entry]));
        }
        this.assertOpen();
        return database;
      } catch (error) {
        database.close();
        throw error;
      }
    } catch (error) {
      if (error instanceof BibleLibraryReadError) throw error;
      throw new BibleLibraryReadError(this.options.library ? "DATABASE_INTEGRITY_FAILURE" : "LEGACY_DATABASE_FAILURE",
        this.options.library
          ? "Could not open or validate the Bible library SQLite database."
          : "Could not open the legacy SQLite database.", {
        cause: error,
      });
    }
  }

  private getLibraryManifest(): Promise<void> {
    this.assertOpen();
    if (!this.#libraryManifestPromise) {
      this.#libraryManifestPromise = (async () => {
        let bytes: Uint8Array;
        try {
          bytes = await this.files.readBytes(this.options.manifestFileName);
        } catch (error) {
          throw new BibleLibraryReadError(
            isNotFound(error) ? "MANIFEST_MISSING" : "DIRECTORY_READ_FAILURE",
            isNotFound(error)
              ? "The Bible library manifest is missing; read-only reconciliation is required."
              : "Could not read the Bible library manifest.",
            { cause: error },
          );
        }
        this.assertOpen();
        const expected = libraryManifest([...this.#libraryEntries!.values()]);
        if (bytes.length !== expected.length ||
            bytes.some((byte, index) => byte !== expected[index])) {
          let mismatch = -1;
          for (let index = 0; index < Math.min(bytes.length, expected.length); index += 1) {
            if (bytes[index] !== expected[index]) {
              mismatch = index;
              break;
            }
          }
          throw new BibleLibraryReadError(
            "MANIFEST_STALE",
            `Bible library manifest is stale or malformed; read-only reconciliation is required (saved=${bytes.length}, expected=${expected.length}, mismatch=${mismatch}).`,
          );
        }
      })();
    }
    return this.#libraryManifestPromise;
  }

  private getManifest(): ReturnType<typeof loadManifest> {
    this.assertOpen();
    if (!this.#manifestPromise) {
      this.#manifestPromise = loadManifest(
        this.files,
        this.options.manifestFileName,
      );
    }

    return this.#manifestPromise;
  }

  private assertOpen(): void {
    if (this.#disposed) {
      throw new Error("SQLite AloudBibles source has been disposed.");
    }
  }
}

function validateLibraryPath(entry: InstalledLibraryWork): void {
  if (typeof entry.code !== "string" || !/^[A-Z][A-Z0-9_]*$/.test(entry.code) ||
      entry.content !== `${entry.code}.txt` ||
      typeof entry.scripturePath !== "string" ||
      entry.scripturePath !== `sources/${entry.code}/${entry.content}` ||
      !Number.isSafeInteger(entry.source.byteLength) || entry.source.byteLength < 0 ||
      typeof entry.source.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(entry.source.sha256)) {
    throw new BibleLibraryReadError(
      "UNSAFE_SCRIPTURE_PATH", "Unsafe or misbound Bible library Scripture path or source identity.",
    );
  }
}

function isNotFound(error: unknown): boolean {
  return error instanceof DOMException && error.name === "NotFoundError";
}

async function loadManifest(
  files: RawByteFileReader,
  fileName: string,
): Promise<ReadonlyMap<string, LegacyContentIdentity>> {
  const result = parseLegacyContentManifest(await files.readBytes(fileName));
  if (!result.valid) {
    throw new Error(`Invalid AloudBibles content manifest: ${result.reason}`);
  }
  return result.works;
}

function queryRows(
  database: SqlJsDatabase,
  sql: string,
  parameters?: readonly SqlValue[],
): readonly SqlValue[][] {
  const results = database.exec(sql, parameters ? [...parameters] : undefined);
  if (results.length === 0) {
    return [];
  }
  if (results.length !== 1) {
    throw new Error("Fixed SQLite query did not return exactly one result set.");
  }
  return results[0].values;
}

function mapWork(row: readonly SqlValue[]): LegacyWorkRecord {
  return {
    code: requiredString(row, 0, "works.code"),
    work: requiredString(row, 1, "works.work"),
    version: requiredString(row, 2, "works.version"),
    charset: requiredString(row, 3, "works.charset"),
    locale: requiredString(row, 4, "works.locale"),
    content: requiredString(row, 5, "works.content"),
    description: requiredString(row, 6, "works.description"),
    metaData: requiredString(row, 7, "works.metaData"),
    booksOffset: requiredInteger(row, 8, "works.booksOffset"),
    chaptersOffset: requiredInteger(row, 9, "works.chaptersOffset"),
    sectionsOffset: requiredInteger(row, 10, "works.sectionsOffset"),
    versesOffset: requiredInteger(row, 11, "works.versesOffset"),
    bookCount: requiredInteger(row, 12, "works.bookCount"),
    chapterCount: requiredInteger(row, 13, "works.chapterCount"),
    sectionCount: requiredInteger(row, 14, "works.sectionCount"),
    verseCount: requiredInteger(row, 15, "works.verseCount"),
    byteLength: requiredInteger(row, 16, "works.bLength"),
    characterLength: requiredInteger(row, 17, "works.length"),
  };
}

function mapBook(row: readonly SqlValue[]): LegacyBookRecord {
  return {
    storageId: storageIdentity(row, 0, "books._id"),
    workCode: requiredString(row, 1, "books.workCode"),
    bookNumber: requiredInteger(row, 2, "books.book"),
    title: requiredString(row, 3, "books.title"),
    abbreviation: requiredString(row, 4, "books.abbreviation"),
    metaData: requiredString(row, 5, "books.metaData"),
    chaptersOffset: requiredInteger(row, 6, "books.chaptersOffset"),
    chapterCount: requiredInteger(row, 7, "books.chapterCount"),
    sectionCount: requiredInteger(row, 8, "books.sectionCount"),
    verseCount: requiredInteger(row, 9, "books.verseCount"),
    byteStart: requiredInteger(row, 10, "books.bStart"),
    byteLength: requiredInteger(row, 11, "books.bLength"),
    characterStart: requiredInteger(row, 12, "books.cStart"),
    characterLength: requiredInteger(row, 13, "books.length"),
  };
}

function mapChapter(row: readonly SqlValue[]): LegacyChapterRecord {
  return {
    storageId: storageIdentity(row, 0, "chapters._id"),
    bookId: storageIdentity(row, 1, "chapters.bookId"),
    chapterNumber: requiredInteger(row, 2, "chapters.chapter"),
    sectionsOffset: requiredInteger(row, 3, "chapters.sectionsOffset"),
    versesOffset: requiredInteger(row, 4, "chapters.versesOffset"),
    sectionCount: requiredInteger(row, 5, "chapters.sectionCount"),
    verseCount: requiredInteger(row, 6, "chapters.verseCount"),
    byteStart: requiredInteger(row, 7, "chapters.bStart"),
    byteLength: requiredInteger(row, 8, "chapters.bLength"),
    characterStart: requiredInteger(row, 9, "chapters.cStart"),
    characterLength: requiredInteger(row, 10, "chapters.length"),
  };
}

function mapSection(row: readonly SqlValue[]): LegacySectionRecord {
  return {
    storageId: storageIdentity(row, 0, "sections._id"),
    chapterId: storageIdentity(row, 1, "sections.chapterId"),
    sectionNumber: requiredInteger(row, 2, "sections.section"),
    title: requiredString(row, 3, "sections.title"),
    versesOffset: requiredInteger(row, 4, "sections.versesOffset"),
    verseCount: requiredInteger(row, 5, "sections.verseCount"),
  };
}

function mapVerse(row: readonly SqlValue[]): LegacyVerseRecord {
  return {
    storageId: storageIdentity(row, 0, "verses._id"),
    chapterId: storageIdentity(row, 1, "verses.chapterId"),
    verseNumber: requiredInteger(row, 2, "verses.verse"),
    byteStart: requiredInteger(row, 3, "verses.bStart"),
    byteLength: requiredInteger(row, 4, "verses.bLength"),
    characterStart: requiredInteger(row, 5, "verses.cStart"),
    characterLength: requiredInteger(row, 6, "verses.length"),
  };
}

function requiredString(
  row: readonly SqlValue[],
  index: number,
  field: string,
): string {
  const value = row[index];
  if (typeof value !== "string") {
    throw new Error(`SQLite ${field} must be a non-NULL string.`);
  }
  return value;
}

function requiredInteger(
  row: readonly SqlValue[],
  index: number,
  field: string,
): number {
  const value = row[index];
  if (value === null || value === undefined) {
    throw new Error(`SQLite ${field} must not be NULL.`);
  }
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new Error(`SQLite ${field} must be a safe integer.`);
  }
  return value;
}

function storageIdentity(
  row: readonly SqlValue[],
  index: number,
  field: string,
): string {
  const value = row[index];
  if (
    (typeof value !== "string" && typeof value !== "number") ||
    (typeof value === "number" && !Number.isSafeInteger(value)) ||
    value === ""
  ) {
    throw new Error(`SQLite ${field} must be a non-empty storage identity.`);
  }
  return String(value);
}
