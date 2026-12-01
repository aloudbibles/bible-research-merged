import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { VerseRequest } from "../../core/repository/VerseRequest.js";
import type { VerseResolution } from "../../core/repository/VerseResolution.js";
import type { BibleWork } from "../../core/scripture/BibleWork.js";
import type { Book } from "../../core/scripture/Book.js";
import type { Chapter } from "../../core/scripture/Chapter.js";
import { absoluteChapterToBookChapter, bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";
import type { ScriptureReference } from "../../core/scripture/ScriptureReference.js";
import type { Verse } from "../../core/scripture/Verse.js";
import { TOTAL_CHAPTERS } from "../../core/scripture/standardBookStructure.js";
import type {
  AloudBiblesReaderFailure,
  AloudBiblesReaderSession,
  AloudBiblesVerseReadResult,
  LocatedLegacyChapter,
} from "../../core/legacy/AloudBiblesReader.js";
import type { LegacyVerseRecord } from "../../core/legacy/LegacyRecords.js";
import type { ScriptureSearchSnapshot } from "../../core/search/ScriptureSearchSnapshot.js";
import { AloudBiblesReader } from "../../core/legacy/AloudBiblesReader.js";
import type { AloudBiblesRepositorySource } from "./AloudBiblesRepositorySource.js";

export interface AloudBiblesRepositoryWorkFailure {
  readonly workCode: string;
  readonly reason: string;
  readonly readerFailure?: AloudBiblesReaderFailure;
}

export interface AloudBiblesSearchSnapshotCapability {
  getSearchSnapshot(workCode: string): Promise<ScriptureSearchSnapshot | null>;
}

export class AloudBiblesRepositoryInitializationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "AloudBiblesRepositoryInitializationError";
  }
}

export class AloudBiblesRepositoryReadError extends Error {
  readonly workCode: string;
  readonly verseStorageId: string;
  readonly readerFailure: Exclude<
    AloudBiblesVerseReadResult,
    { status: "verse-read" }
  >;

  constructor(
    workCode: string,
    verseStorageId: string,
    readerFailure: Exclude<
      AloudBiblesVerseReadResult,
      { status: "verse-read" }
    >,
  ) {
    super(
      `Could not read Verse ${verseStorageId} for Work ${workCode}: ${readerFailure.status}.`,
    );
    this.name = "AloudBiblesRepositoryReadError";
    this.workCode = workCode;
    this.verseStorageId = verseStorageId;
    this.readerFailure = readerFailure;
  }
}

interface WorkState {
  readonly work: BibleWork;
  readonly books: readonly Book[];
  readonly booksByNumber: ReadonlyMap<number, Book>;
  readonly chaptersByKey: ReadonlyMap<string, Chapter>;
  readonly verseRecordsByChapter: ReadonlyMap<string, readonly LegacyVerseRecord[]>;
  readonly readerSession: AloudBiblesReaderSession;
  readonly searchSnapshot: ScriptureSearchSnapshot;
  readonly versesByStorageId: Map<string, Promise<Verse>>;
}

const EMPTY_BOOKS: readonly Book[] = Object.freeze([]);
const EMPTY_VERSES: readonly Verse[] = Object.freeze([]);
const EMPTY_LEGACY_VERSE_RECORDS: readonly LegacyVerseRecord[] = Object.freeze([]);

export class AloudBiblesRepository
  implements BibleRepository, AloudBiblesSearchSnapshotCapability {
  readonly #states = new Map<string, WorkState>();
  readonly #failures = new Map<string, AloudBiblesRepositoryWorkFailure>();
  #initialization?: Promise<void>;

  constructor(
    private readonly source: AloudBiblesRepositorySource,
    private readonly reader: AloudBiblesReader,
  ) {}

  initialize(): Promise<void> {
    if (!this.#initialization) {
      this.#initialization = this.initializeSource();
    }
    return this.#initialization;
  }

  async getWorkFailures(): Promise<readonly AloudBiblesRepositoryWorkFailure[]> {
    await this.initialize();
    return Object.freeze([...this.#failures.values()]);
  }

  async getWorks(): Promise<readonly BibleWork[]> {
    await this.initialize();
    return Object.freeze(
      [...this.#states.values()]
        .map((state) => state.work)
        .sort((left, right) => left.code.localeCompare(right.code)),
    );
  }

  async getWork(workCode: string): Promise<BibleWork | null> {
    await this.initialize();
    return this.#states.get(workCode)?.work ?? null;
  }

  async getSearchSnapshot(workCode: string): Promise<ScriptureSearchSnapshot | null> {
    await this.initialize();
    return this.#states.get(workCode)?.searchSnapshot ?? null;
  }

  async getBooks(workCode: string): Promise<readonly Book[]> {
    await this.initialize();
    return this.#states.get(workCode)?.books ?? EMPTY_BOOKS;
  }

  async getBook(workCode: string, bookNumber: number): Promise<Book | null> {
    await this.initialize();
    if (!Number.isInteger(bookNumber)) {
      return null;
    }
    return this.#states.get(workCode)?.booksByNumber.get(bookNumber) ?? null;
  }

  async getChapter(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<Chapter | null> {
    await this.initialize();
    const coordinate = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
    if (!coordinate.valid) {
      return null;
    }
    return (
      this.#states
        .get(workCode)
        ?.chaptersByKey.get(chapterKey(bookNumber, chapterNumber)) ?? null
    );
  }

  async getChapterByAbsoluteNumber(
    workCode: string,
    absoluteChapterNumber: number,
  ): Promise<Chapter | null> {
    const location = absoluteChapterToBookChapter(absoluteChapterNumber);
    if (!location.valid) {
      await this.initialize();
      return null;
    }
    return this.getChapter(
      workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
    );
  }

  async getVerses(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<readonly Verse[]> {
    const state = await this.getState(workCode);
    if (!state) {
      this.throwOpenReaderFailure(workCode);
      return EMPTY_VERSES;
    }
    if (!state?.chaptersByKey.has(chapterKey(bookNumber, chapterNumber))) {
      return EMPTY_VERSES;
    }
    const records =
      state.verseRecordsByChapter.get(chapterKey(bookNumber, chapterNumber)) ??
      EMPTY_LEGACY_VERSE_RECORDS;
    const verses = await Promise.all(
      records.map((record) => this.readVerse(state, record)),
    );
    return Object.freeze(verses);
  }

  async getVerse(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
    verseNumber: number,
  ): Promise<Verse | null> {
    const state = await this.getState(workCode);
    if (!state) {
      this.throwOpenReaderFailure(workCode);
      return null;
    }
    if (
      !Number.isInteger(verseNumber) ||
      verseNumber < 1 ||
      !state.chaptersByKey.has(chapterKey(bookNumber, chapterNumber))
    ) {
      return null;
    }
    const record = state.verseRecordsByChapter
      .get(chapterKey(bookNumber, chapterNumber))
      ?.find((verse) => verse.verseNumber === verseNumber);
    return record ? this.readVerse(state, record) : null;
  }

  async resolveVerse(request: VerseRequest): Promise<VerseResolution> {
    const requestSnapshot = Object.freeze({ ...request });
    const invalidReason = validateVerseRequest(requestSnapshot);
    if (invalidReason) {
      return {
        status: "invalid-request",
        request: requestSnapshot,
        reason: invalidReason,
      };
    }

    const state = await this.getState(requestSnapshot.workCode);
    if (!state) {
      return { status: "work-unavailable", request: requestSnapshot };
    }

    const location = absoluteChapterToBookChapter(
      requestSnapshot.absoluteChapterNumber,
    );
    if (!location.valid) {
      return {
        status: "invalid-request",
        request: requestSnapshot,
        reason: location.error,
      };
    }

    const chapter =
      state.chaptersByKey.get(
        chapterKey(location.value.bookNumber, location.value.chapterNumber),
      ) ?? null;
    if (!chapter) {
      return {
        status: "chapter-unavailable",
        request: requestSnapshot,
        requestedVerseNumber: requestSnapshot.requestedVerseNumber,
      };
    }

    const verse = await this.getVerse(
      requestSnapshot.workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
      requestSnapshot.requestedVerseNumber,
    );
    if (!verse) {
      return {
        status: "verse-unavailable",
        request: requestSnapshot,
        chapter,
        requestedVerseNumber: requestSnapshot.requestedVerseNumber,
      };
    }
    return {
      status: "available",
      request: requestSnapshot,
      chapter,
      verse,
    };
  }

  private async getState(workCode: string): Promise<WorkState | undefined> {
    await this.initialize();
    return this.#states.get(workCode);
  }

  private throwOpenReaderFailure(workCode: string): void {
    const failure = this.#failures.get(workCode)?.readerFailure;
    if (
      failure &&
      (failure.status === "offset-mismatch" ||
        failure.status === "decode-error")
    ) {
      throw new AloudBiblesRepositoryReadError(
        workCode,
        failure.status === "decode-error"
          ? failure.verseStorageId ?? "unknown-verse"
          : failure.verseStorageId,
        failure,
      );
    }
  }

  private async readVerse(
    state: WorkState,
    record: LegacyVerseRecord,
  ): Promise<Verse> {
    const cached = state.versesByStorageId.get(record.storageId);
    if (cached) {
      return cached;
    }

    const versePromise = Promise.resolve().then(() => {
      const readResult = state.readerSession.readVerse(record.storageId);
      if (readResult.status !== "verse-read") {
        throw new AloudBiblesRepositoryReadError(
          state.work.code,
          record.storageId,
          readResult,
        );
      }
      const located = readResult.verse;
      const reference: ScriptureReference = Object.freeze({
        workCode: state.work.code,
        bookNumber: located.bookNumber,
        osisId: located.osisId,
        chapterNumber: located.chapterNumber,
        verseNumber: located.record.verseNumber,
      });
      return Object.freeze({
        storageId: located.record.storageId,
        workCode: state.work.code,
        bookNumber: located.bookNumber,
        chapterNumber: located.chapterNumber,
        verseNumber: located.record.verseNumber,
        reference,
        text: located.text,
      });
    });
    state.versesByStorageId.set(record.storageId, versePromise);
    try {
      return await versePromise;
    } catch (error) {
      state.versesByStorageId.delete(record.storageId);
      throw error;
    }
  }

  private async initializeSource(): Promise<void> {
    let workCodes: readonly string[];
    try {
      workCodes = [...(await this.source.listWorkCodes())];
    } catch (error) {
      throw new AloudBiblesRepositoryInitializationError(
        "Could not enumerate AloudBibles Works.",
        { cause: error },
      );
    }

    if (
      workCodes.some((code) => typeof code !== "string" || code.trim() === "") ||
      new Set(workCodes).size !== workCodes.length
    ) {
      throw new AloudBiblesRepositoryInitializationError(
        "The source returned invalid or duplicate Work codes.",
      );
    }

    for (const workCode of workCodes) {
      try {
        const input = await this.source.loadWork(workCode);
        if (input.work.code !== workCode) {
          this.#failures.set(
            workCode,
            Object.freeze({
              workCode,
              reason: "Loaded Work code does not match the requested source code.",
            }),
          );
          continue;
        }
        if (input.identity.fileName !== input.work.content) {
          this.#failures.set(
            workCode,
            Object.freeze({
              workCode,
              reason: "Content identity fileName does not match the Work content field.",
            }),
          );
          continue;
        }

        const opened = await this.reader.open(input);
        if (opened.status !== "opened") {
          this.#failures.set(
            workCode,
            Object.freeze({
              workCode,
              reason: `Work failed Reader validation: ${opened.status}.`,
              readerFailure: opened,
            }),
          );
          continue;
        }
        this.#states.set(workCode, createWorkState(opened));
      } catch (error) {
        this.#failures.set(
          workCode,
          Object.freeze({
            workCode,
            reason: error instanceof Error ? error.message : String(error),
          }),
        );
      }
    }
  }
}

function createWorkState(opened: Extract<
  Awaited<ReturnType<AloudBiblesReader["open"]>>,
  { status: "opened" }
>): WorkState {
  const books: Book[] = opened.books
    .map(({ record, canonical }): Book =>
      Object.freeze({
        storageId: record.storageId,
        workCode: opened.work.code,
        bookNumber: record.bookNumber,
        osisId: canonical.osisId,
        title: record.title,
        abbreviation: record.abbreviation,
        chaptersOffset: record.chaptersOffset,
        chapterCount: record.chapterCount,
        sectionCount: record.sectionCount,
        verseCount: record.verseCount,
      }),
    )
    .sort((left, right) => left.bookNumber - right.bookNumber);
  const booksByNumber = new Map(books.map((book) => [book.bookNumber, book]));
  const chaptersByKey = new Map<string, Chapter>();
  const locatedChaptersByStorageId = new Map<string, LocatedLegacyChapter>();
  for (const chapter of opened.chapters) {
    locatedChaptersByStorageId.set(chapter.record.storageId, chapter);
    const book = booksByNumber.get(chapter.bookNumber);
    if (!book) {
      throw new Error(
        `Validated Chapter ${chapter.record.storageId} has no mapped Book.`,
      );
    }
    const reference: ScriptureReference = Object.freeze({
      workCode: opened.work.code,
      bookNumber: chapter.bookNumber,
      osisId: chapter.osisId,
      chapterNumber: chapter.record.chapterNumber,
    });
    chaptersByKey.set(
      chapterKey(chapter.bookNumber, chapter.record.chapterNumber),
      Object.freeze({
        storageId: chapter.record.storageId,
        workCode: opened.work.code,
        bookNumber: chapter.bookNumber,
        chapterNumber: chapter.record.chapterNumber,
        absoluteChapterNumber: chapter.absoluteChapterNumber,
        reference,
        sectionCount: chapter.record.sectionCount,
        verseCount: chapter.record.verseCount,
      }),
    );
  }

  const verseRecordsByChapter = new Map<string, readonly LegacyVerseRecord[]>();
  const verseNumbersByChapter = new Map<string, Set<number>>();
  for (const verse of opened.verseRecords) {
    const chapter = locatedChaptersByStorageId.get(verse.chapterId);
    if (!chapter) {
      throw new Error(
        `Validated Verse ${verse.storageId} has no mapped Chapter.`,
      );
    }
    const key = chapterKey(chapter.bookNumber, chapter.record.chapterNumber);
    const verseNumbers =
      verseNumbersByChapter.get(key) ?? new Set<number>();
    if (verseNumbers.has(verse.verseNumber)) {
      throw new Error(
        `Chapter ${key} contains duplicate verseNumber ${verse.verseNumber}.`,
      );
    }
    verseNumbers.add(verse.verseNumber);
    verseNumbersByChapter.set(key, verseNumbers);
    const records = verseRecordsByChapter.get(key) ?? [];
    verseRecordsByChapter.set(key, [...records, verse]);
  }
  for (const [key, records] of verseRecordsByChapter) {
    verseRecordsByChapter.set(
      key,
      Object.freeze([...records].sort((left, right) => left.verseNumber - right.verseNumber)),
    );
  }

  return {
    work: opened.work,
    books: Object.freeze(books),
    booksByNumber,
    chaptersByKey,
    verseRecordsByChapter,
    readerSession: opened.session,
    searchSnapshot: opened.session.getSearchSnapshot(),
    versesByStorageId: new Map(),
  };
}

function chapterKey(bookNumber: number, chapterNumber: number): string {
  return `${bookNumber}:${chapterNumber}`;
}

function validateVerseRequest(request: VerseRequest): string | null {
  if (typeof request.workCode !== "string" || request.workCode.trim() === "") {
    return "workCode must not be empty.";
  }
  if (
    !Number.isInteger(request.absoluteChapterNumber) ||
    request.absoluteChapterNumber < 1 ||
    request.absoluteChapterNumber > TOTAL_CHAPTERS
  ) {
    return `absoluteChapterNumber must be an integer between 1 and ${TOTAL_CHAPTERS}.`;
  }
  if (
    !Number.isInteger(request.requestedVerseNumber) ||
    request.requestedVerseNumber < 1
  ) {
    return "requestedVerseNumber must be a positive integer.";
  }
  return null;
}
