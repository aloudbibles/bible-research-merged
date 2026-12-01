import type { BibleWork } from "../scripture/BibleWork.js";
import { absoluteChapterToBookChapter } from "../scripture/chapterCoordinates.js";
import {
  CANONICAL_BOOKS,
  TOTAL_CHAPTERS,
  type CanonicalBook,
} from "../scripture/standardBookStructure.js";
import type { LegacyContentIdentity } from "./LegacyContentIdentity.js";
import type { LegacyContentVerification } from "./LegacyContentVerification.js";
import type { LegacyContentVerifier } from "./LegacyContentVerifier.js";
import type {
  LegacyBookRecord,
  LegacyChapterRecord,
  LegacySectionRecord,
  LegacyVerseRecord,
  LegacyWorkRecord,
} from "./LegacyRecords.js";
import type { LegacyTextDecoder } from "./LegacyTextDecoder.js";
import type { ScriptureSearchSnapshot } from "../search/ScriptureSearchSnapshot.js";
export type {
  ScriptureSearchSnapshot,
  ScriptureSearchVerseSpan,
  ScriptureSearchSnapshotValidationResult,
} from "../search/ScriptureSearchSnapshot.js";

export interface AloudBiblesReadInput {
  readonly work: LegacyWorkRecord;
  readonly identity: LegacyContentIdentity;
  readonly contentBytes: Uint8Array;
  readonly books: readonly LegacyBookRecord[];
  readonly chapters: readonly LegacyChapterRecord[];
  readonly sections: readonly LegacySectionRecord[];
  readonly verses: readonly LegacyVerseRecord[];
}

export interface LocatedLegacyBook {
  readonly record: LegacyBookRecord;
  readonly canonical: CanonicalBook;
}

export interface LocatedLegacyChapter {
  readonly record: LegacyChapterRecord;
  readonly bookNumber: number;
  readonly absoluteChapterNumber: number;
  readonly osisId: string;
}

export interface LocatedLegacyVerse {
  readonly record: LegacyVerseRecord;
  readonly text: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
  readonly osisId: string;
}

export type AloudBiblesReadResult =
  | {
      readonly status: "read";
      readonly verification: Extract<
        LegacyContentVerification,
        { status: "verified" }
      >;
      readonly work: BibleWork;
      readonly books: readonly LocatedLegacyBook[];
      readonly chapters: readonly LocatedLegacyChapter[];
      readonly sections: readonly LegacySectionRecord[];
      readonly verses: readonly LocatedLegacyVerse[];
    }
  | AloudBiblesReaderFailure;

export type AloudBiblesReaderFailure =
  | {
      readonly status: "content-verification-failed";
      readonly verification: Exclude<
        LegacyContentVerification,
        { status: "verified" }
      >;
    }
  | {
      readonly status: "unsupported-structure";
      readonly reason: string;
    }
  | {
      readonly status: "invalid-records";
      readonly reason: string;
    }
  | {
      readonly status: "decode-error";
      readonly stage: "whole-content" | "verse-bytes";
      readonly charset: string;
      readonly reason: string;
      readonly verseStorageId?: string;
    }
  | {
      readonly status: "invalid-offset";
      readonly recordType: "book" | "chapter" | "verse";
      readonly storageId?: string;
      readonly coordinate: "byte" | "character";
      readonly start: number;
      readonly length: number;
      readonly sourceLength: number;
    }
  | {
      readonly status: "offset-mismatch";
      readonly verseStorageId: string;
      readonly byteDerivedText: string;
      readonly characterDerivedText: string;
    };

export type AloudBiblesOpenResult =
  | {
      readonly status: "opened";
      readonly verification: Extract<
        LegacyContentVerification,
        { status: "verified" }
      >;
      readonly work: BibleWork;
      readonly books: readonly LocatedLegacyBook[];
      readonly chapters: readonly LocatedLegacyChapter[];
      readonly sections: readonly LegacySectionRecord[];
      readonly verseRecords: readonly LegacyVerseRecord[];
      readonly session: AloudBiblesReaderSession;
    }
  | AloudBiblesReaderFailure;

export type AloudBiblesVerseReadResult =
  | {
      readonly status: "verse-read";
      readonly verse: LocatedLegacyVerse;
    }
  | Extract<AloudBiblesReaderFailure, { status: "decode-error" | "offset-mismatch" }>
  | {
      readonly status: "verse-not-found";
      readonly verseStorageId: string;
    };

const READER_SESSION_TOKEN = Symbol("AloudBiblesReaderSession");

export class AloudBiblesReader {
  constructor(
    private readonly verifier: LegacyContentVerifier,
    private readonly textDecoder: LegacyTextDecoder,
  ) {}

  async read(input: AloudBiblesReadInput): Promise<AloudBiblesReadResult> {
    const opened = await this.open(input);
    if (opened.status !== "opened") {
      return opened;
    }

    const verses: LocatedLegacyVerse[] = [];
    for (const record of opened.verseRecords) {
      const verse = opened.session.readVerse(record.storageId);
      if (verse.status !== "verse-read") {
        if (verse.status === "verse-not-found") {
          return {
            status: "invalid-records",
            reason: `Opened Reader session lost Verse ${record.storageId}.`,
          };
        }
        return verse;
      }
      verses.push(verse.verse);
    }

    return {
      status: "read",
      verification: opened.verification,
      work: opened.work,
      books: opened.books,
      chapters: opened.chapters,
      sections: opened.sections,
      verses: Object.freeze(verses),
    };
  }

  async open(input: AloudBiblesReadInput): Promise<AloudBiblesOpenResult> {
    const snapshot = snapshotInput(input);
    const verification = await this.verifier.verify(
      snapshot.identity,
      new Uint8Array(snapshot.contentBytes),
    );
    if (verification.status !== "verified") {
      return { status: "content-verification-failed", verification };
    }

    if (
      !isNonNegativeInteger(snapshot.work.byteLength) ||
      snapshot.work.byteLength !== snapshot.contentBytes.byteLength
    ) {
      return {
        status: "invalid-records",
        reason: "Work byteLength must match the verified content byte length.",
      };
    }

    const wholeContentResult = decodeText(
      this.textDecoder,
      new Uint8Array(snapshot.contentBytes),
      snapshot.work.charset,
    );
    if (!wholeContentResult.valid) {
      return {
        status: "decode-error",
        stage: "whole-content",
        charset: snapshot.work.charset,
        reason: wholeContentResult.reason,
      };
    }
    const wholeContent = wholeContentResult.text;
    if (
      !isNonNegativeInteger(snapshot.work.characterLength) ||
      snapshot.work.characterLength !== wholeContent.length
    ) {
      return {
        status: "invalid-records",
        reason: "Work characterLength must match the decoded content length.",
      };
    }

    const structuralResult = validateStructure(snapshot);
    if (structuralResult) {
      return structuralResult;
    }

    const offsetFailure = validateAllOffsets(snapshot, wholeContent.length);
    if (offsetFailure) {
      return offsetFailure;
    }
    const verseTextValidation = validateVerseTextEquality(
      snapshot,
      wholeContent,
      this.textDecoder,
    );
    if (verseTextValidation.status === "failure") {
      return verseTextValidation.failure;
    }

    const canonicalByNumber = new Map(
      CANONICAL_BOOKS.map((book) => [book.bookNumber, book]),
    );
    const bookByStorageId = new Map(
      snapshot.books.map((book) => [book.storageId, book]),
    );
    const chapterByStorageId = new Map(
      snapshot.chapters.map((chapter) => [chapter.storageId, chapter]),
    );
    const books: LocatedLegacyBook[] = snapshot.books.map((record) =>
      Object.freeze({
        record,
        canonical: Object.freeze({
          ...canonicalByNumber.get(record.bookNumber)!,
        }),
      }),
    );
    const chapters: LocatedLegacyChapter[] = snapshot.chapters.map((record) => {
      const book = bookByStorageId.get(record.bookId)!;
      const canonical = canonicalByNumber.get(book.bookNumber)!;
      const absoluteChapterNumber =
        book.chaptersOffset + record.chapterNumber;
      return Object.freeze({
        record,
        bookNumber: book.bookNumber,
        absoluteChapterNumber,
        osisId: canonical.osisId,
      });
    });

    const work: BibleWork = Object.freeze({
      code: snapshot.work.code,
      name: snapshot.work.work,
      version: snapshot.work.version,
      locale: snapshot.work.locale,
      charset: snapshot.work.charset,
      bookCount: snapshot.work.bookCount,
      chapterCount: snapshot.work.chapterCount,
      sectionCount: snapshot.work.sectionCount,
      verseCount: snapshot.work.verseCount,
      compatibility: "66/1189",
    });
    const frozenBooks = Object.freeze(books);
    const frozenChapters = Object.freeze(chapters);
    const session = new AloudBiblesReaderSession(
      READER_SESSION_TOKEN,
      snapshot,
      wholeContent,
      this.textDecoder,
      chapterByStorageId,
      new Map(
        frozenChapters.map((chapter) => [
          chapter.record.storageId,
          chapter,
        ]),
      ),
      verseTextValidation.texts,
    );

    return {
      status: "opened",
      verification,
      work,
      books: frozenBooks,
      chapters: frozenChapters,
      sections: snapshot.sections,
      verseRecords: snapshot.verses,
      session,
    };
  }
}

export class AloudBiblesReaderSession {
  readonly #contentBytes: Uint8Array;
  readonly #work: LegacyWorkRecord;
  readonly #wholeContent: string;
  readonly #textDecoder: LegacyTextDecoder;
  readonly #chapterByStorageId: ReadonlyMap<string, LegacyChapterRecord>;
  readonly #locatedChapterById: ReadonlyMap<string, LocatedLegacyChapter>;
  readonly #verseByStorageId: ReadonlyMap<string, LegacyVerseRecord>;
  readonly #searchSnapshot: ScriptureSearchSnapshot;
  readonly #verifiedVerseTextByStorageId: ReadonlyMap<string, string>;

  constructor(
    token: typeof READER_SESSION_TOKEN,
    input: AloudBiblesReadInput,
    wholeContent: string,
    textDecoder: LegacyTextDecoder,
    chapterByStorageId: ReadonlyMap<string, LegacyChapterRecord>,
    locatedChapterById: ReadonlyMap<string, LocatedLegacyChapter>,
    verifiedVerseTextByStorageId: ReadonlyMap<string, string>,
  ) {
    if (token !== READER_SESSION_TOKEN) {
      throw new Error("Reader sessions can only be created by AloudBiblesReader.open.");
    }
    this.#contentBytes = input.contentBytes;
    this.#work = input.work;
    this.#wholeContent = wholeContent;
    this.#textDecoder = textDecoder;
    this.#chapterByStorageId = chapterByStorageId;
    this.#locatedChapterById = locatedChapterById;
    this.#verifiedVerseTextByStorageId = verifiedVerseTextByStorageId;
    this.#verseByStorageId = new Map(
      input.verses.map((verse) => [verse.storageId, verse]),
    );
    const verseSpans = [...this.#verseByStorageId.values()]
      .map((record) => {
        const chapter = this.#chapterByStorageId.get(record.chapterId);
        const locatedChapter = chapter
          ? this.#locatedChapterById.get(chapter.storageId)
          : undefined;
        if (!chapter || !locatedChapter) {
          throw new Error(`Search snapshot Verse ${record.storageId} has no located Chapter.`);
        }
        return Object.freeze({
          workCode: this.#work.code,
          storageId: record.storageId,
          bookNumber: locatedChapter.bookNumber,
          chapterNumber: chapter.chapterNumber,
          absoluteChapterNumber: locatedChapter.absoluteChapterNumber,
          verseNumber: record.verseNumber,
          osisId: locatedChapter.osisId,
          characterStart: record.characterStart,
          characterLength: record.characterLength,
        });
      })
      .sort((left, right) =>
        left.absoluteChapterNumber - right.absoluteChapterNumber ||
        left.verseNumber - right.verseNumber ||
        left.characterStart - right.characterStart
      );
    this.#searchSnapshot = Object.freeze({
      workCode: this.#work.code,
      wholeText: this.#wholeContent,
      verseSpans: Object.freeze(verseSpans),
    });
    Object.freeze(this);
  }

  readVerse(verseStorageId: string): AloudBiblesVerseReadResult {
    const record = this.#verseByStorageId.get(verseStorageId);
    if (!record) {
      return { status: "verse-not-found", verseStorageId };
    }

    const chapter = this.#chapterByStorageId.get(record.chapterId)!;
    const locatedChapter = this.#locatedChapterById.get(chapter.storageId)!;
    const verifiedText = this.#verifiedVerseTextByStorageId.get(record.storageId);
    if (verifiedText === undefined) {
      return {
        status: "verse-not-found",
        verseStorageId: record.storageId,
      };
    }

    return {
      status: "verse-read",
      verse: Object.freeze({
        record,
        text: verifiedText,
        bookNumber: locatedChapter.bookNumber,
        chapterNumber: chapter.chapterNumber,
        absoluteChapterNumber: locatedChapter.absoluteChapterNumber,
        osisId: locatedChapter.osisId,
      }),
    };
  }

  getSearchSnapshot(): ScriptureSearchSnapshot {
    return this.#searchSnapshot;
  }
}

function snapshotInput(input: AloudBiblesReadInput): AloudBiblesReadInput {
  return {
    work: Object.freeze({ ...input.work }),
    identity: Object.freeze({ ...input.identity }),
    contentBytes: new Uint8Array(input.contentBytes),
    books: Object.freeze(input.books.map((record) => Object.freeze({ ...record }))),
    chapters: Object.freeze(
      input.chapters.map((record) => Object.freeze({ ...record })),
    ),
    sections: Object.freeze(
      input.sections.map((record) => Object.freeze({ ...record })),
    ),
    verses: Object.freeze(input.verses.map((record) => Object.freeze({ ...record }))),
  };
}

function validateStructure(
  input: AloudBiblesReadInput,
): Exclude<AloudBiblesReadResult, { status: "read" }> | undefined {
  const { work, books, chapters, sections, verses } = input;
  if (
    books.length !== CANONICAL_BOOKS.length ||
    work.bookCount !== CANONICAL_BOOKS.length ||
    chapters.length !== TOTAL_CHAPTERS ||
    work.chapterCount !== TOTAL_CHAPTERS
  ) {
    return {
      status: "unsupported-structure",
      reason: "Work must match the canonical 66-book / 1189-chapter structure.",
    };
  }

  if (
    work.sectionCount !== sections.length ||
    work.verseCount !== verses.length
  ) {
    return {
      status: "invalid-records",
      reason: "Work sectionCount and verseCount must match the supplied records.",
    };
  }

  if (
    ![work.booksOffset, work.chaptersOffset, work.sectionsOffset, work.versesOffset]
      .every(isNonNegativeInteger)
  ) {
    return {
      status: "invalid-records",
      reason: "Work record offsets must be non-negative integers.",
    };
  }

  if (
    hasDuplicate(books.map((book) => book.storageId)) ||
    hasDuplicate(chapters.map((chapter) => chapter.storageId)) ||
    hasDuplicate(sections.map((section) => section.storageId)) ||
    hasDuplicate(verses.map((verse) => verse.storageId))
  ) {
    return { status: "invalid-records", reason: "Storage identities must be unique." };
  }

  const bookById = new Map(books.map((book) => [book.storageId, book]));
  const chapterById = new Map(chapters.map((chapter) => [chapter.storageId, chapter]));
  const bookCounts = new Map<
    number,
    { chapters: number; sections: number; verses: number }
  >();
  const chapterCounts = new Map<string, { sections: number; verses: number }>();
  for (const book of books) {
    const canonical = CANONICAL_BOOKS[book.bookNumber - 1];
    if (
      !canonical ||
      book.workCode !== work.code ||
      canonical.bookNumber !== book.bookNumber ||
      book.chaptersOffset !== canonical.chaptersOffset ||
      book.chapterCount !== canonical.chapterCount
    ) {
      return {
        status: "unsupported-structure",
        reason: `Book ${book.bookNumber} does not match standardBookStructure.`,
      };
    }
    bookCounts.set(book.bookNumber, { chapters: 0, sections: 0, verses: 0 });
  }

  for (const chapter of chapters) {
    const book = bookById.get(chapter.bookId);
    if (!book) {
      return {
        status: "invalid-records",
        reason: `Chapter ${chapter.storageId} refers to an unknown book storageId.`,
      };
    }
    const canonical = CANONICAL_BOOKS[book.bookNumber - 1];
    const absoluteChapterNumber =
      book.chaptersOffset + chapter.chapterNumber;
    const located = absoluteChapterToBookChapter(absoluteChapterNumber);
    if (
      !isPositiveInteger(chapter.chapterNumber) ||
      chapter.chapterNumber > canonical.chapterCount ||
      !located.valid ||
      located.value.bookNumber !== book.bookNumber ||
      located.value.chapterNumber !== chapter.chapterNumber
    ) {
      return {
        status: "unsupported-structure",
        reason: `Chapter ${chapter.storageId} is outside its canonical book structure.`,
      };
    }
    const counts = bookCounts.get(book.bookNumber)!;
    counts.chapters += 1;
    chapterCounts.set(chapter.storageId, { sections: 0, verses: 0 });
  }

  for (const section of sections) {
    const chapter = chapterById.get(section.chapterId);
    if (!chapter) {
      return {
        status: "invalid-records",
        reason: `Section ${section.storageId} refers to an unknown chapter storageId.`,
      };
    }
    if (
      !isPositiveInteger(section.sectionNumber) ||
      !isNonNegativeInteger(section.versesOffset) ||
      !isNonNegativeInteger(section.verseCount)
    ) {
      return {
        status: "invalid-records",
        reason: `Section ${section.storageId} contains invalid counts or offsets.`,
      };
    }
    chapterCounts.get(chapter.storageId)!.sections += 1;
    const book = bookById.get(chapter.bookId)!;
    bookCounts.get(book.bookNumber)!.sections += 1;
  }

  for (const verse of verses) {
    const chapter = chapterById.get(verse.chapterId);
    if (!chapter) {
      return {
        status: "invalid-records",
        reason: `Verse ${verse.storageId} refers to an unknown chapter storageId.`,
      };
    }
    if (!isPositiveInteger(verse.verseNumber)) {
      return {
        status: "invalid-records",
        reason: `Verse ${verse.storageId} has an invalid verseNumber.`,
      };
    }
    chapterCounts.get(chapter.storageId)!.verses += 1;
    const book = bookById.get(chapter.bookId)!;
    bookCounts.get(book.bookNumber)!.verses += 1;
  }

  for (const chapter of chapters) {
    const counts = chapterCounts.get(chapter.storageId)!;
    if (
      chapter.sectionCount !== counts.sections ||
      chapter.verseCount !== counts.verses ||
      !isNonNegativeInteger(chapter.sectionsOffset) ||
      !isNonNegativeInteger(chapter.versesOffset)
    ) {
      return {
        status: "invalid-records",
        reason: `Chapter ${chapter.storageId} counts or offsets are inconsistent.`,
      };
    }
  }

  for (const book of books) {
    const counts = bookCounts.get(book.bookNumber)!;
    const bookChapters = chapters.filter((chapter) => chapter.bookId === book.storageId);
    const chapterNumbers = bookChapters.map((chapter) => chapter.chapterNumber);
    if (
      counts.chapters !== book.chapterCount ||
      new Set(chapterNumbers).size !== book.chapterCount ||
      book.sectionCount !== counts.sections ||
      book.verseCount !== counts.verses
    ) {
      return {
        status: "unsupported-structure",
        reason: `Book ${book.bookNumber} chapter sequence or counts are inconsistent.`,
      };
    }
  }

  return undefined;
}

function validateAllOffsets(
  input: AloudBiblesReadInput,
  characterSourceLength: number,
): Exclude<AloudBiblesReadResult, { status: "read" }> | undefined {
  for (const [recordType, records] of [
    ["book", input.books],
    ["chapter", input.chapters],
    ["verse", input.verses],
  ] as const) {
    for (const record of records) {
      const byteFailure = validateRange(
        record.byteStart,
        record.byteLength,
        input.contentBytes.byteLength,
      );
      if (byteFailure) {
        return {
          status: "invalid-offset",
          recordType,
          storageId: record.storageId,
          coordinate: "byte",
          ...byteFailure,
        };
      }
      const characterFailure = validateRange(
        record.characterStart,
        record.characterLength,
        characterSourceLength,
      );
      if (characterFailure) {
        return {
          status: "invalid-offset",
          recordType,
          storageId: record.storageId,
          coordinate: "character",
          ...characterFailure,
        };
      }
    }
  }
  return undefined;
}

function validateVerseTextEquality(
  input: AloudBiblesReadInput,
  wholeContent: string,
  textDecoder: LegacyTextDecoder,
):
  | { readonly status: "valid"; readonly texts: ReadonlyMap<string, string> }
  | { readonly status: "failure"; readonly failure: AloudBiblesReaderFailure } {
  const texts = new Map<string, string>();
  for (const record of input.verses) {
    const byteDerivedTextResult = decodeText(
      textDecoder,
      input.contentBytes.slice(
        record.byteStart,
        record.byteStart + record.byteLength,
      ),
      input.work.charset,
    );
    if (!byteDerivedTextResult.valid) {
      return {
        status: "failure",
        failure: {
          status: "decode-error",
          stage: "verse-bytes",
          charset: input.work.charset,
          reason: byteDerivedTextResult.reason,
          verseStorageId: record.storageId,
        },
      };
    }
    const characterDerivedText = wholeContent.slice(
      record.characterStart,
      record.characterStart + record.characterLength,
    );
    if (byteDerivedTextResult.text !== characterDerivedText) {
      return {
        status: "failure",
        failure: {
          status: "offset-mismatch",
          verseStorageId: record.storageId,
          byteDerivedText: byteDerivedTextResult.text,
          characterDerivedText,
        },
      };
    }
    texts.set(record.storageId, byteDerivedTextResult.text);
  }
  return { status: "valid", texts };
}

function validateRange(
  start: number,
  length: number,
  sourceLength: number,
):
  | { readonly start: number; readonly length: number; readonly sourceLength: number }
  | undefined {
  if (
    !isNonNegativeInteger(start) ||
    !isNonNegativeInteger(length) ||
    start > sourceLength ||
    length > sourceLength - start
  ) {
    return { start, length, sourceLength };
  }
  return undefined;
}

function hasDuplicate(values: readonly string[]): boolean {
  return new Set(values).size !== values.length;
}

function isNonNegativeInteger(value: number): boolean {
  return Number.isInteger(value) && value >= 0;
}

function isPositiveInteger(value: number): boolean {
  return Number.isInteger(value) && value > 0;
}

type DecodeTextResult =
  | { readonly valid: true; readonly text: string }
  | { readonly valid: false; readonly reason: string };

function decodeText(
  decoder: LegacyTextDecoder,
  bytes: Uint8Array,
  charset: string,
): DecodeTextResult {
  let text: string;
  try {
    text = decoder.decode(bytes, charset);
  } catch (error) {
    return {
      valid: false,
      reason: error instanceof Error ? error.message : String(error),
    };
  }

  if (text.includes("\uFFFD")) {
    return {
      valid: false,
      reason: "Decoded text contains the Unicode replacement character.",
    };
  }
  return { valid: true, text };
}
