/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { AloudBiblesReader } from "../../src/core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../src/core/legacy/LegacyContentVerifier.js";
import type {
  LegacyBookRecord, LegacyChapterRecord, LegacyVerseRecord, LegacyWorkRecord,
} from "../../src/core/legacy/LegacyRecords.js";
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import {
  canonicalCatalogIdentity, chapterKey, failPreparation, preparationRecord, snapshotPreparation,
} from "../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import type {
  ScriptureChapterIdentity, ScriptureEvidence, ScriptureEvidenceChapter, ScriptureEvidenceIdentity,
  ScriptureVerseIdentity, ScriptureVerseText, ScriptureWorkIdentity,
} from "../../src/core/fingerprint/preparation/scriptureEvidence.js";
import { TextDecoderLegacyTextDecoder } from "../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";

const HASHES = Object.freeze({
  "CUVS.txt": "55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3",
  "CUVS.db": "d7f2605809d06717035258e606cb4743f9952fb5327c80538624ffeece514dc3",
  "CUVS.manifest.json": "148bc7eb64eca753984d93ca110d35b46ae34ad57f4059d08e72a3167b960d2e",
  "bibles.json": "0f6b1779a0fd4ef9583370aba35971643a78f6258ff3925ab3ce31eecfefc331",
});
const LENGTHS = Object.freeze({ "CUVS.txt": 3159350, "CUVS.db": 844800, "CUVS.manifest.json": 278, "bibles.json": 8923 });
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

function mismatch(message: string): never {
  return failPreparation("SCRIPTURE_EVIDENCE_IDENTITY_MISMATCH", message, {
    stage: "evidence-startup", workCode: "CUVS",
  });
}
function numberField(row: Record<string, unknown>, key: string): number {
  const value = row[key];
  if (typeof value !== "number" || !Number.isSafeInteger(value) || value < 0) {
    mismatch(`Invalid legacy numeric field ${key}.`);
  }
  return value;
}
function textField(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value !== "string") mismatch(`Invalid legacy text field ${key}.`);
  return value;
}
function offsets(row: Record<string, unknown>) {
  return {
    byteStart: numberField(row, "bStart"), byteLength: numberField(row, "bLength"),
    characterStart: numberField(row, "cStart"), characterLength: numberField(row, "length"),
  };
}
function partition(
  children: readonly { readonly byteStart: number; readonly byteLength: number;
    readonly characterStart: number; readonly characterLength: number }[],
  parent: { readonly byteStart: number; readonly byteLength: number;
    readonly characterStart: number; readonly characterLength: number },
): void {
  let byte = parent.byteStart;
  let character = parent.characterStart;
  for (const child of children) {
    if (child.byteStart !== byte || child.characterStart !== character) {
      mismatch("Legacy ranges must form contiguous, non-overlapping owned partitions.");
    }
    byte += child.byteLength;
    character += child.characterLength;
  }
  if (byte !== parent.byteStart + parent.byteLength || character !== parent.characterStart + parent.characterLength) {
    mismatch("Legacy child partition does not reconstruct its complete parent.");
  }
}

export class CuvsLegacySqliteEvidence implements ScriptureEvidence {
  readonly #chapters: ReadonlyMap<string, ScriptureEvidenceChapter>;
  private constructor(
    readonly identity: ScriptureEvidenceIdentity,
    readonly work: ScriptureWorkIdentity,
    chapters: readonly ScriptureEvidenceChapter[],
  ) {
    this.#chapters = new Map(chapters.map((chapter) => [chapterKey(chapter.identity), chapter]));
    Object.freeze(this);
  }

  static async open(directory: string): Promise<CuvsLegacySqliteEvidence> {
    const names = Object.keys(HASHES) as (keyof typeof HASHES)[];
    const files = await Promise.all(names.map(async (name) => {
      const bytes = await readFile(join(directory, name));
      if (bytes.length !== LENGTHS[name] || sha256(bytes) !== HASHES[name]) mismatch(`Raw evidence identity differs: ${name}.`);
      return { name, bytes };
    }));
    const get = (name: keyof typeof HASHES) => files.find((file) => file.name === name)!.bytes;
    const decoder = new TextDecoderLegacyTextDecoder();
    const manifest = preparationRecord(JSON.parse(decoder.decode(get("CUVS.manifest.json"), "utf-8")));
    const entries = preparationRecord(manifest.works);
    const content = preparationRecord(entries["CUVS.txt"]);
    if (manifest.format !== "AloudBiblesContentIdentity" || manifest.version !== 1 ||
        content.fileName !== "CUVS.txt" || content.byteLength !== LENGTHS["CUVS.txt"] ||
        content.hashAlgorithm !== "SHA-256" || content.sha256 !== HASHES["CUVS.txt"]) {
      mismatch("Manifest content identity/length agreement failed.");
    }
    const catalog: unknown = JSON.parse(decoder.decode(get("bibles.json"), "utf-8").replace(/^\uFEFF/u, ""));
    if (!Array.isArray(catalog)) mismatch("Catalog must be an array.");
    const catalogWorks = catalog.filter((value: unknown) => preparationRecord(value).Code === "CUVS");
    if (catalogWorks.length !== 1 || catalogWorks[0].BookCount !== 66 ||
        catalogWorks[0].ChapterCount !== 1189 || catalogWorks[0].VerseCount !== 31100) {
      mismatch("Catalog Work/count agreement failed.");
    }

    const database = new DatabaseSync(join(directory, "CUVS.db"), { readOnly: true });
    let work: LegacyWorkRecord;
    let books: LegacyBookRecord[];
    let chapters: LegacyChapterRecord[];
    let verses: LegacyVerseRecord[];
    try {
      const rows = database.prepare("SELECT * FROM works").all();
      if (rows.length !== 1) mismatch("Exactly one legacy Work is required.");
      const r = rows[0]!;
      work = {
        code: textField(r, "code"), work: textField(r, "work"), version: textField(r, "version"),
        charset: textField(r, "charset"), locale: textField(r, "locale"), content: textField(r, "content"),
        description: textField(r, "description"), metaData: textField(r, "metaData"),
        booksOffset: numberField(r, "booksOffset"), chaptersOffset: numberField(r, "chaptersOffset"),
        sectionsOffset: numberField(r, "sectionsOffset"), versesOffset: numberField(r, "versesOffset"),
        bookCount: numberField(r, "bookCount"), chapterCount: numberField(r, "chapterCount"),
        sectionCount: numberField(r, "sectionCount"), verseCount: numberField(r, "verseCount"),
        byteLength: numberField(r, "bLength"), characterLength: numberField(r, "length"),
      };
      books = database.prepare("SELECT * FROM books ORDER BY book").all().map((r) => ({
        storageId: String(numberField(r, "_id")), workCode: textField(r, "workCode"),
        bookNumber: numberField(r, "book"), title: textField(r, "title"),
        abbreviation: textField(r, "abbreviation"), metaData: textField(r, "metaData"),
        chaptersOffset: numberField(r, "chaptersOffset"), chapterCount: numberField(r, "chapterCount"),
        sectionCount: numberField(r, "sectionCount"), verseCount: numberField(r, "verseCount"), ...offsets(r),
      }));
      chapters = database.prepare(
        "SELECT c.* FROM chapters c JOIN books b ON b._id = c.bookId ORDER BY b.book, c.chapter",
      ).all().map((r) => ({
        storageId: String(numberField(r, "_id")), bookId: String(numberField(r, "bookId")),
        chapterNumber: numberField(r, "chapter"), sectionsOffset: numberField(r, "sectionsOffset"),
        versesOffset: numberField(r, "versesOffset"), sectionCount: numberField(r, "sectionCount"),
        verseCount: numberField(r, "verseCount"), ...offsets(r),
      }));
      verses = database.prepare(
        "SELECT v.* FROM verses v JOIN chapters c ON c._id = v.chapterId JOIN books b ON b._id = c.bookId ORDER BY b.book, c.chapter, v.verse",
      ).all().map((r) => ({
        storageId: String(numberField(r, "_id")), chapterId: String(numberField(r, "chapterId")),
        verseNumber: numberField(r, "verse"), ...offsets(r),
      }));
      if (database.prepare("SELECT COUNT(*) AS count FROM sections").get()!.count !== 0 ||
          database.prepare("SELECT COUNT(*) AS count FROM chapters").get()!.count !== chapters.length ||
          database.prepare("SELECT COUNT(*) AS count FROM verses").get()!.count !== verses.length) {
        mismatch("Unexpected sections or orphan index records.");
      }
    } finally {
      database.close();
    }
    if (sha256(await readFile(join(directory, "CUVS.db"))) !== HASHES["CUVS.db"]) {
      mismatch("Database changed during read-only access.");
    }
    if (work.code !== "CUVS" || work.charset !== "utf-8" || work.content !== "CUVS.txt" ||
        work.bookCount !== 66 || work.chapterCount !== 1189 || work.verseCount !== 31100) {
      mismatch("Work identity or declared structure differs.");
    }
    const read = await new AloudBiblesReader(
      new DefaultLegacyContentVerifier({ digest: async (bytes) => sha256(bytes) }), decoder,
    ).read({
      work, books, chapters, verses, sections: [], contentBytes: get("CUVS.txt"),
      identity: { fileName: "CUVS.txt", byteLength: LENGTHS["CUVS.txt"], hashAlgorithm: "SHA-256", sha256: HASHES["CUVS.txt"] },
    });
    if (read.status !== "read") mismatch(`Legacy Reader rejected evidence: ${JSON.stringify(read)}.`);
    partition(books, { byteStart: 0, byteLength: work.byteLength, characterStart: 0, characterLength: work.characterLength });
    const evidenceChapters: ScriptureEvidenceChapter[] = [];
    for (const [bookIndex, book] of books.entries()) {
      if (book.bookNumber !== CANONICAL_BOOKS[bookIndex]!.bookNumber) mismatch("Book order differs.");
      const ownedChapters = read.chapters.filter((chapter) => chapter.record.bookId === book.storageId);
      partition(ownedChapters.map((chapter) => chapter.record), book);
      let verseCount = 0;
      for (const [chapterIndex, chapter] of ownedChapters.entries()) {
        if (chapter.record.chapterNumber !== chapterIndex + 1) mismatch("Chapter sequence differs.");
        const ownedVerses = read.verses.filter((verse) => verse.record.chapterId === chapter.record.storageId);
        partition(ownedVerses.map((verse) => verse.record), chapter.record);
        const identity: ScriptureChapterIdentity = {
          workCode: work.code, bookCode: chapter.osisId, chapter: chapter.record.chapterNumber,
          verseCount: ownedVerses.length,
        };
        const texts = ownedVerses.map((verse, index): ScriptureVerseText => {
          if (verse.record.verseNumber !== index + 1) mismatch("Verse identity sequence differs.");
          const verseIdentity = {
            workCode: work.code, bookCode: chapter.osisId, chapter: chapter.record.chapterNumber, verse: index + 1,
          };
          return verse.text === ""
            ? { identity: verseIdentity, state: "PRESENT_EMPTY", text: "" }
            : { identity: verseIdentity, state: "PRESENT_TEXT", text: verse.text };
        });
        const rawSlice = get("CUVS.txt").subarray(
          chapter.record.byteStart, chapter.record.byteStart + chapter.record.byteLength,
        );
        if (texts.map((verse) => verse.text).join("") !== decoder.decode(rawSlice, "utf-8")) {
          mismatch("Complete chapter reconstruction differs from its raw slice.");
        }
        evidenceChapters.push({ identity, verses: texts, rawChapterContentHash: sha256(rawSlice) });
        verseCount += ownedVerses.length;
      }
      if (verseCount !== book.verseCount) mismatch("Book verse total differs.");
    }
    if (evidenceChapters.flatMap((chapter) => chapter.verses).filter((verse) => verse.state === "PRESENT_EMPTY").length !== 69) {
      mismatch("Expected exactly 69 present-empty verse identities.");
    }
    const raw = (name: keyof typeof HASHES) => ({ sha256: HASHES[name], byteLength: LENGTHS[name] });
    return new CuvsLegacySqliteEvidence(snapshotPreparation({
      profile: { id: "CUVS_LEGACY_BASELINE_V1", version: 1 }, workCode: "CUVS",
      content: raw("CUVS.txt"), index: raw("CUVS.db"), manifest: raw("CUVS.manifest.json"), catalog: raw("bibles.json"),
      canonicalMappingIdentity: await canonicalCatalogIdentity(sha256),
    }), snapshotPreparation({
      workCode: "CUVS", chapterCount: 1189, verseCount: 31100,
      books: CANONICAL_BOOKS.map((book) => ({ bookCode: book.osisId, chapterCount: book.chapterCount })),
    }), snapshotPreparation(evidenceChapters));
  }

  resolveWork(): ScriptureWorkIdentity { return this.work; }
  readChapter(bookCode: string, chapter: number): ScriptureEvidenceChapter {
    const result = this.#chapters.get(chapterKey({ bookCode, chapter }));
    if (!result) failPreparation("SCRIPTURE_CHAPTER_MISSING", "Chapter identity does not exist.", {
      workCode: this.identity.workCode, passage: chapterKey({ bookCode, chapter }), stage: "scripture-lookup",
    });
    return result;
  }
  resolveChapter(bookCode: string, chapter: number): ScriptureChapterIdentity {
    return this.readChapter(bookCode, chapter).identity;
  }
  listVerseIdentities(bookCode: string, chapter: number): readonly ScriptureVerseIdentity[] {
    return Object.freeze(this.readChapter(bookCode, chapter).verses.map((verse) => verse.identity));
  }
  readVerseText(bookCode: string, chapter: number, verse: number): ScriptureVerseText {
    const result = this.readChapter(bookCode, chapter).verses.find((entry) => entry.identity.verse === verse);
    if (!result) failPreparation("SCRIPTURE_VERSE_MISSING", "Verse identity does not exist.", {
      workCode: this.identity.workCode, passage: `${bookCode}.${chapter}.${verse}`, stage: "scripture-lookup",
    });
    return result;
  }
  chapterContentHash(bookCode: string, chapter: number): string {
    return this.readChapter(bookCode, chapter).rawChapterContentHash;
  }
}
