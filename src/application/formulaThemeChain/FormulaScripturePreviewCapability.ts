import { absoluteChapterToBookChapter } from "../../core/scripture/chapterCoordinates.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import {
  validateScriptureReference,
  type ScriptureReference,
  type ThemeChainValidationIssue,
} from "../../core/formulaThemeChain/index.js";

export interface FormulaChapterKey {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
}

export interface FormulaPreviewVerse {
  readonly verseNumber: number;
  readonly text: string;
}

export interface FormulaPreviewVerseRange {
  readonly verseStart: number;
  readonly verseEnd: number;
}

export interface FormulaPreviewWork {
  readonly code: string;
  readonly name: string;
  readonly version: string;
  readonly locale: string;
}

export interface FormulaPreviewBook {
  readonly bookNumber: number;
  readonly osisId: string;
  readonly title: string;
  readonly abbreviation: string;
}

export interface FormulaPreviewChapter {
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
}

export interface FormulaChapterPreview {
  readonly key: FormulaChapterKey;
  readonly work: FormulaPreviewWork;
  readonly book: FormulaPreviewBook;
  readonly chapter: FormulaPreviewChapter;
  readonly requestedVerseRange: FormulaPreviewVerseRange;
  readonly verses: readonly FormulaPreviewVerse[];
}

export interface FormulaScripturePreviewCapability {
  loadChapter(
    reference: ScriptureReference,
    signal?: AbortSignal,
  ): Promise<FormulaChapterPreview>;
}

export class FormulaScripturePreviewRequestAbortedError extends Error {
  readonly kind = "aborted" as const;

  constructor() {
    super("Scripture preview request aborted.");
    this.name = "FormulaScripturePreviewRequestAbortedError";
  }
}

export class FormulaScripturePreviewInvalidReferenceError extends Error {
  readonly kind = "invalid-reference" as const;
  readonly issues: readonly ThemeChainValidationIssue[];

  constructor(issues: readonly ThemeChainValidationIssue[]) {
    super("Scripture preview reference is invalid.");
    this.name = "FormulaScripturePreviewInvalidReferenceError";
    this.issues = Object.freeze(
      issues.map((item) => Object.freeze({ ...item })),
    );
  }
}

export class FormulaScripturePreviewWorkNotFoundError extends Error {
  readonly kind = "work-not-found" as const;

  constructor(readonly workCode: string) {
    super("Scripture Work is unavailable.");
    this.name = "FormulaScripturePreviewWorkNotFoundError";
  }
}

export class FormulaScripturePreviewUnsupportedWorkError extends Error {
  readonly kind = "unsupported-work" as const;

  constructor(readonly workCode: string) {
    super("Scripture Work does not use the canonical 66-book, 1189-chapter structure.");
    this.name = "FormulaScripturePreviewUnsupportedWorkError";
  }
}

export class FormulaScripturePreviewBookNotFoundError extends Error {
  readonly kind = "book-not-found" as const;

  constructor(
    readonly workCode: string,
    readonly bookNumber: number,
  ) {
    super("Scripture Book is unavailable.");
    this.name = "FormulaScripturePreviewBookNotFoundError";
  }
}

export class FormulaScripturePreviewChapterNotFoundError extends Error {
  readonly kind = "chapter-not-found" as const;

  constructor(
    readonly workCode: string,
    readonly bookNumber: number,
    readonly chapterNumber: number,
  ) {
    super("Scripture Chapter is unavailable.");
    this.name = "FormulaScripturePreviewChapterNotFoundError";
  }
}

export interface FormulaScripturePreviewConsistencyIssue {
  readonly code: string;
  readonly entity:
    | "work"
    | "book"
    | "chapter"
    | "verse"
    | "verses"
    | "verse-range";
  readonly message: string;
  readonly path: string;
}

export class FormulaScripturePreviewInvalidDataError extends Error {
  readonly kind = "invalid-data" as const;
  readonly issues: readonly FormulaScripturePreviewConsistencyIssue[];

  constructor(issues: readonly FormulaScripturePreviewConsistencyIssue[]) {
    super("Scripture Repository returned inconsistent preview data.");
    this.name = "FormulaScripturePreviewInvalidDataError";
    this.issues = Object.freeze(
      issues.map((item) => Object.freeze({ ...item })),
    );
  }
}

export class FormulaScripturePreviewReadError extends Error {
  readonly kind = "read-failure" as const;

  constructor(
    readonly stage: "work" | "book" | "chapter" | "verses",
  ) {
    super("Scripture preview could not be read.");
    this.name = "FormulaScripturePreviewReadError";
  }
}

export type FormulaScripturePreviewError =
  | FormulaScripturePreviewRequestAbortedError
  | FormulaScripturePreviewInvalidReferenceError
  | FormulaScripturePreviewWorkNotFoundError
  | FormulaScripturePreviewUnsupportedWorkError
  | FormulaScripturePreviewBookNotFoundError
  | FormulaScripturePreviewChapterNotFoundError
  | FormulaScripturePreviewInvalidDataError
  | FormulaScripturePreviewReadError;

interface ValidatedChapterPayload {
  readonly key: FormulaChapterKey;
  readonly work: FormulaPreviewWork;
  readonly book: FormulaPreviewBook;
  readonly chapter: FormulaPreviewChapter;
  readonly verses: readonly FormulaPreviewVerse[];
}

interface SharedChapterRead {
  promise: Promise<ValidatedChapterPayload>;
  readonly controller: AbortController;
  consumers: number;
  settled: boolean;
}

function assertSignalActive(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new FormulaScripturePreviewRequestAbortedError();
  }
}

function awaitWithAbort<T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (signal === undefined) return promise;
  assertSignalActive(signal);

  return new Promise<T>((resolve, reject) => {
    const cleanup = () => signal.removeEventListener("abort", onAbort);
    const onAbort = () => {
      cleanup();
      reject(new FormulaScripturePreviewRequestAbortedError());
    };
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        try {
          assertSignalActive(signal);
          resolve(value);
        } catch (error) {
          reject(error);
        }
      },
      (error: unknown) => {
        cleanup();
        reject(
          signal.aborted
            ? new FormulaScripturePreviewRequestAbortedError()
            : error,
        );
      },
    );
  });
}

async function readRepository<T>(
  stage: FormulaScripturePreviewReadError["stage"],
  read: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  assertSignalActive(signal);
  try {
    const result = await awaitWithAbort(Promise.resolve().then(read), signal);
    assertSignalActive(signal);
    return result;
  } catch (error) {
    if (
      error instanceof FormulaScripturePreviewRequestAbortedError ||
      signal?.aborted
    ) {
      throw new FormulaScripturePreviewRequestAbortedError();
    }
    throw new FormulaScripturePreviewReadError(stage);
  }
}

function invalidReference(
  issues: readonly ThemeChainValidationIssue[],
): FormulaScripturePreviewInvalidReferenceError {
  return new FormulaScripturePreviewInvalidReferenceError(issues);
}

function validateReference(reference: ScriptureReference): void {
  if (typeof reference !== "object" || reference === null) {
    throw invalidReference([{
      code: "scripture.reference.invalid",
      message: "ScriptureReference must be an object.",
      entityKind: "scripture-reference",
      path: "scripture",
    }]);
  }
  const validation = validateScriptureReference(reference);
  if (!validation.valid) {
    throw invalidReference(validation.issues);
  }
}

function consistencyIssue(
  code: string,
  entity: FormulaScripturePreviewConsistencyIssue["entity"],
  path: string,
  message: string,
): FormulaScripturePreviewConsistencyIssue {
  return Object.freeze({ code, entity, path, message });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function addReferenceConsistencyIssues(
  issues: FormulaScripturePreviewConsistencyIssue[],
  value: unknown,
  entity: "chapter" | "verse",
  path: string,
  expectedFields: readonly (readonly [string, unknown])[],
): void {
  const code = `preview.${entity}.referenceMismatch`;
  if (!isRecord(value)) {
    issues.push(consistencyIssue(
      code,
      entity,
      path,
      "Repository Scripture reference is malformed.",
    ));
    return;
  }
  for (const [field, expected] of expectedFields) {
    if (value[field] !== expected) {
      issues.push(consistencyIssue(
        code,
        entity,
        `${path}.${field}`,
        "Repository Scripture reference does not match its containing record.",
      ));
    }
  }
}

function invalidData(
  issues: readonly FormulaScripturePreviewConsistencyIssue[],
): FormulaScripturePreviewInvalidDataError {
  return new FormulaScripturePreviewInvalidDataError(issues);
}

function chapterCacheKey(key: FormulaChapterKey): string {
  return JSON.stringify([key.workCode, key.bookNumber, key.chapterNumber]);
}

function createPreview(
  chapter: ValidatedChapterPayload,
  verseStart: number,
  verseEnd: number,
): FormulaChapterPreview {
  return Object.freeze({
    key: chapter.key,
    work: chapter.work,
    book: chapter.book,
    chapter: chapter.chapter,
    requestedVerseRange: Object.freeze({ verseStart, verseEnd }),
    verses: chapter.verses,
  });
}

function validateRequestedRange(
  chapter: ValidatedChapterPayload,
  verseStart: number,
  verseEnd: number,
): void {
  const availableVerses = new Set(
    chapter.verses.map((verse) => verse.verseNumber),
  );
  const missing = [verseStart, verseEnd].filter(
    (verseNumber, index, values) =>
      !availableVerses.has(verseNumber) &&
      values.indexOf(verseNumber) === index,
  );
  if (missing.length > 0) {
    const issues: FormulaScripturePreviewConsistencyIssue[] = [];
    if (missing.includes(verseStart)) {
      issues.push(consistencyIssue(
        "preview.range.startMissing",
        "verse-range",
        "reference.verseStart",
        "Requested range start Verse is unavailable in the loaded Chapter.",
      ));
    }
    if (missing.includes(verseEnd)) {
      issues.push(consistencyIssue(
        "preview.range.endMissing",
        "verse-range",
        "reference.verseEnd",
        "Requested range end Verse is unavailable in the loaded Chapter.",
      ));
    }
    throw invalidData(issues);
  }
}

function subscribeToSharedRead(
  shared: SharedChapterRead,
  signal: AbortSignal | undefined,
  onLastConsumer: () => void,
): Promise<ValidatedChapterPayload> {
  assertSignalActive(signal);
  shared.consumers += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    shared.consumers -= 1;
    if (shared.consumers === 0 && !shared.settled) {
      onLastConsumer();
    }
  };

  return new Promise<ValidatedChapterPayload>((resolve, reject) => {
    let completed = false;
    const cleanup = () => signal?.removeEventListener("abort", onAbort);
    const finish = () => {
      if (completed) return false;
      completed = true;
      cleanup();
      release();
      return true;
    };
    const onAbort = () => {
      if (finish()) {
        reject(new FormulaScripturePreviewRequestAbortedError());
      }
    };

    signal?.addEventListener("abort", onAbort, { once: true });
    if (signal?.aborted) {
      onAbort();
      return;
    }
    shared.promise.then(
      (value) => {
        if (signal?.aborted) {
          onAbort();
        } else if (finish()) {
          resolve(value);
        }
      },
      (error: unknown) => {
        if (finish()) {
          reject(
            signal?.aborted
              ? new FormulaScripturePreviewRequestAbortedError()
              : error,
          );
        }
      },
    );
  });
}

export function createFormulaScripturePreviewCapability(
  repository: BibleRepository,
): FormulaScripturePreviewCapability {
  const cache = new Map<string, ValidatedChapterPayload>();
  const inFlight = new Map<string, SharedChapterRead>();

  const loadChapterPayload = async (
    key: FormulaChapterKey,
    expectedAbsoluteChapterNumber: number,
    signal: AbortSignal,
  ): Promise<ValidatedChapterPayload> => {
    const work = await readRepository(
      "work",
      () => repository.getWork(key.workCode),
      signal,
    );
    if (work === null) {
      throw new FormulaScripturePreviewWorkNotFoundError(key.workCode);
    }
    const workIssues: FormulaScripturePreviewConsistencyIssue[] = [];
    if (!isRecord(work) || work.code !== key.workCode) {
      workIssues.push(consistencyIssue(
        "preview.work.codeMismatch",
        "work",
        "work.code",
        "Repository Work code does not match the requested Work.",
      ));
    }
    if (!isRecord(work) || typeof work.name !== "string" || work.name.trim() === "") {
      workIssues.push(consistencyIssue(
        "preview.work.nameInvalid",
        "work",
        "work.name",
        "Repository Work name must be a non-empty string.",
      ));
    }
    if (!isRecord(work) || typeof work.version !== "string" || work.version.trim() === "") {
      workIssues.push(consistencyIssue(
        "preview.work.versionInvalid",
        "work",
        "work.version",
        "Repository Work version must be a non-empty string.",
      ));
    }
    if (!isRecord(work) || typeof work.locale !== "string" || work.locale.trim() === "") {
      workIssues.push(consistencyIssue(
        "preview.work.localeInvalid",
        "work",
        "work.locale",
        "Repository Work locale must be a non-empty string.",
      ));
    }
    if (workIssues.length > 0) throw invalidData(workIssues);
    if (work.compatibility !== "66/1189") {
      throw new FormulaScripturePreviewUnsupportedWorkError(key.workCode);
    }

    const book = await readRepository(
      "book",
      () => repository.getBook(key.workCode, key.bookNumber),
      signal,
    );
    if (book === null) {
      throw new FormulaScripturePreviewBookNotFoundError(
        key.workCode,
        key.bookNumber,
      );
    }
    const canonicalLocation = absoluteChapterToBookChapter(
      expectedAbsoluteChapterNumber,
    );
    const bookIssues: FormulaScripturePreviewConsistencyIssue[] = [];
    if (!isRecord(book) || book.workCode !== key.workCode) {
      bookIssues.push(consistencyIssue(
        "preview.book.workMismatch",
        "book",
        "book.workCode",
        "Repository Book Work does not match the requested Work.",
      ));
    }
    if (!isRecord(book) || book.bookNumber !== key.bookNumber) {
      bookIssues.push(consistencyIssue(
        "preview.book.numberMismatch",
        "book",
        "book.bookNumber",
        "Repository Book number does not match the requested Book.",
      ));
    }
    if (!isRecord(book) || typeof book.osisId !== "string" || book.osisId.trim() === "") {
      bookIssues.push(consistencyIssue(
        "preview.book.osisIdInvalid",
        "book",
        "book.osisId",
        "Repository Book OSIS ID must be a non-empty string.",
      ));
    }
    if (!isRecord(book) || typeof book.title !== "string" || book.title.trim() === "") {
      bookIssues.push(consistencyIssue(
        "preview.book.titleInvalid",
        "book",
        "book.title",
        "Repository Book title must be a non-empty string.",
      ));
    }
    if (!isRecord(book) || typeof book.abbreviation !== "string" || book.abbreviation.trim() === "") {
      bookIssues.push(consistencyIssue(
        "preview.book.abbreviationInvalid",
        "book",
        "book.abbreviation",
        "Repository Book abbreviation must be a non-empty string.",
      ));
    }
    if (!isRecord(book) || !canonicalLocation.valid) {
      bookIssues.push(consistencyIssue(
        "preview.book.structureMismatch",
        "book",
        "book",
        "Repository Book structure does not match canonical Scripture coordinates.",
      ));
    } else {
      if (book.chaptersOffset !== canonicalLocation.value.book.chaptersOffset) {
        bookIssues.push(consistencyIssue(
          "preview.book.structureMismatch",
          "book",
          "book.chaptersOffset",
          "Repository Book structure does not match canonical Scripture coordinates.",
        ));
      }
      if (book.chapterCount !== canonicalLocation.value.book.chapterCount) {
        bookIssues.push(consistencyIssue(
          "preview.book.structureMismatch",
          "book",
          "book.chapterCount",
          "Repository Book structure does not match canonical Scripture coordinates.",
        ));
      }
    }
    if (bookIssues.length > 0) throw invalidData(bookIssues);

    const chapter = await readRepository(
      "chapter",
      () => repository.getChapter(
        key.workCode,
        key.bookNumber,
        key.chapterNumber,
      ),
      signal,
    );
    if (chapter === null) {
      throw new FormulaScripturePreviewChapterNotFoundError(
        key.workCode,
        key.bookNumber,
        key.chapterNumber,
      );
    }
    const chapterIssues: FormulaScripturePreviewConsistencyIssue[] = [];
    if (!isRecord(chapter) || chapter.workCode !== key.workCode) {
      chapterIssues.push(consistencyIssue(
        "preview.chapter.workMismatch",
        "chapter",
        "chapter.workCode",
        "Repository Chapter Work does not match the requested Work.",
      ));
    }
    if (!isRecord(chapter) || chapter.bookNumber !== key.bookNumber) {
      chapterIssues.push(consistencyIssue(
        "preview.chapter.bookMismatch",
        "chapter",
        "chapter.bookNumber",
        "Repository Chapter Book does not match the requested Book.",
      ));
    }
    if (!isRecord(chapter) || chapter.chapterNumber !== key.chapterNumber) {
      chapterIssues.push(consistencyIssue(
        "preview.chapter.numberMismatch",
        "chapter",
        "chapter.chapterNumber",
        "Repository Chapter number does not match the request.",
      ));
    }
    if (
      !isRecord(chapter) ||
      chapter.absoluteChapterNumber !== expectedAbsoluteChapterNumber
    ) {
      chapterIssues.push(consistencyIssue(
        "preview.chapter.absoluteMismatch",
        "chapter",
        "chapter.absoluteChapterNumber",
        "Repository Chapter absolute number does not match canonical coordinates.",
      ));
    }
    if (
      !isRecord(chapter) ||
      typeof chapter.verseCount !== "number" ||
      !Number.isSafeInteger(chapter.verseCount) ||
      chapter.verseCount < 0
    ) {
      chapterIssues.push(consistencyIssue(
        "preview.chapter.verseCountInvalid",
        "chapter",
        "chapter.verseCount",
        "Repository Chapter verseCount must be a non-negative safe integer.",
      ));
    }
    addReferenceConsistencyIssues(
      chapterIssues,
      isRecord(chapter) ? chapter.reference : undefined,
      "chapter",
      "chapter.reference",
      [
        ["workCode", key.workCode],
        ["bookNumber", key.bookNumber],
        ["osisId", book.osisId],
        ["chapterNumber", key.chapterNumber],
      ],
    );
    if (chapterIssues.length > 0) throw invalidData(chapterIssues);

    const verses = await readRepository(
      "verses",
      () => repository.getVerses(
        key.workCode,
        key.bookNumber,
        key.chapterNumber,
      ),
      signal,
    );
    if (!Array.isArray(verses)) {
      throw invalidData([consistencyIssue(
        "preview.verses.collectionInvalid",
        "verses",
        "verses",
        "Repository Chapter Verses must be an array.",
      )]);
    }
    const verseIssues: FormulaScripturePreviewConsistencyIssue[] = [];
    const seenVerseNumbers = new Set<number>();
    let previousVerseNumber: number | undefined;
    for (const [index, verse] of verses.entries()) {
      const path = `verses[${index}]`;
      if (!isRecord(verse)) {
        verseIssues.push(consistencyIssue(
          "preview.verse.invalid",
          "verse",
          path,
          "Repository returned a malformed Verse.",
        ));
        continue;
      }
      if (verse.workCode !== key.workCode) {
        verseIssues.push(consistencyIssue(
          "preview.verse.workMismatch",
          "verse",
          `${path}.workCode`,
          "Repository Verse Work does not match the requested Work.",
        ));
      }
      if (verse.bookNumber !== key.bookNumber) {
        verseIssues.push(consistencyIssue(
          "preview.verse.bookMismatch",
          "verse",
          `${path}.bookNumber`,
          "Repository Verse Book does not match the requested Book.",
        ));
      }
      if (verse.chapterNumber !== key.chapterNumber) {
        verseIssues.push(consistencyIssue(
          "preview.verse.chapterMismatch",
          "verse",
          `${path}.chapterNumber`,
          "Repository Verse Chapter does not match the requested Chapter.",
        ));
      }
      const verseNumber = verse.verseNumber;
      if (
        typeof verseNumber !== "number" ||
        !Number.isSafeInteger(verseNumber) ||
        verseNumber < 1
      ) {
        verseIssues.push(consistencyIssue(
          "preview.verse.numberInvalid",
          "verse",
          `${path}.verseNumber`,
          "Repository Verse number must be a positive safe integer.",
        ));
      } else {
        const validVerseNumber = verseNumber;
        if (seenVerseNumbers.has(validVerseNumber)) {
          verseIssues.push(consistencyIssue(
            "preview.verse.numberDuplicate",
            "verse",
            `${path}.verseNumber`,
            "Repository Chapter contains a duplicate Verse number.",
          ));
        } else if (
          previousVerseNumber !== undefined &&
          validVerseNumber < previousVerseNumber
        ) {
          verseIssues.push(consistencyIssue(
            "preview.verse.orderInvalid",
            "verse",
            `${path}.verseNumber`,
            "Repository Verses must be ordered by increasing Verse number.",
          ));
        }
        seenVerseNumbers.add(validVerseNumber);
        previousVerseNumber = validVerseNumber;
      }
      if (typeof verse.text !== "string") {
        verseIssues.push(consistencyIssue(
          "preview.verse.textInvalid",
          "verse",
          `${path}.text`,
          "Repository Verse text must be a string.",
        ));
      }
      addReferenceConsistencyIssues(
        verseIssues,
        verse.reference,
        "verse",
        `${path}.reference`,
        [
          ["workCode", key.workCode],
          ["bookNumber", key.bookNumber],
          ["osisId", book.osisId],
          ["chapterNumber", key.chapterNumber],
          ["verseNumber", verseNumber],
        ],
      );
    }
    if (verses.length !== chapter.verseCount) {
      verseIssues.push(consistencyIssue(
        "preview.verses.countMismatch",
        "verses",
        "chapter.verseCount",
        "Repository returned an incomplete Chapter Verse array.",
      ));
    }
    if (verseIssues.length > 0) throw invalidData(verseIssues);
    assertSignalActive(signal);

    return Object.freeze({
      key: Object.freeze({ ...key }),
      work: Object.freeze({
        code: work.code,
        name: work.name,
        version: work.version,
        locale: work.locale,
      }),
      book: Object.freeze({
        bookNumber: book.bookNumber,
        osisId: book.osisId,
        title: book.title,
        abbreviation: book.abbreviation,
      }),
      chapter: Object.freeze({
        chapterNumber: chapter.chapterNumber,
        absoluteChapterNumber: chapter.absoluteChapterNumber,
      }),
      verses: Object.freeze(
        verses.map((verse) =>
          Object.freeze({
            verseNumber: verse.verseNumber,
            text: verse.text,
          }),
        ),
      ),
    });
  };

  const readSharedChapter = (
    key: FormulaChapterKey,
    absoluteChapterNumber: number,
    signal?: AbortSignal,
  ): Promise<ValidatedChapterPayload> => {
    assertSignalActive(signal);
    const cacheKey = chapterCacheKey(key);
    const cached = cache.get(cacheKey);
    if (cached !== undefined) {
      assertSignalActive(signal);
      return Promise.resolve(cached);
    }

    let shared = inFlight.get(cacheKey);
    if (shared === undefined) {
      const controller = new AbortController();
      const created: SharedChapterRead = {
        controller,
        consumers: 0,
        settled: false,
        promise: Promise.resolve().then(() =>
          loadChapterPayload(key, absoluteChapterNumber, controller.signal),
        ),
      };
      shared = created;
      inFlight.set(cacheKey, created);
      created.promise = created.promise.then(
        (payload) => {
          created.settled = true;
          if (
            !controller.signal.aborted &&
            inFlight.get(cacheKey) === created
          ) {
            cache.set(cacheKey, payload);
            inFlight.delete(cacheKey);
          }
          return payload;
        },
        (error: unknown) => {
          created.settled = true;
          if (inFlight.get(cacheKey) === created) {
            inFlight.delete(cacheKey);
          }
          throw error;
        },
      );
    }

    const sharedRead = shared;
    return subscribeToSharedRead(sharedRead, signal, () => {
      if (inFlight.get(cacheKey) === sharedRead) {
        inFlight.delete(cacheKey);
        sharedRead.controller.abort();
      }
    });
  };

  return {
    async loadChapter(reference, signal) {
      assertSignalActive(signal);
      validateReference(reference);

      const request = {
        workCode: reference.workCode,
        bookNumber: reference.bookNumber,
        chapterNumber: reference.chapterNumber,
        absoluteChapterNumber: reference.absoluteChapterNumber,
        verseStart: reference.verseStart,
        verseEnd: reference.verseEnd,
      };
      const key = {
        workCode: request.workCode,
        bookNumber: request.bookNumber,
        chapterNumber: request.chapterNumber,
      };
      const chapter = await readSharedChapter(
        key,
        request.absoluteChapterNumber,
        signal,
      );
      assertSignalActive(signal);
      if (reference.wholeChapter === true) {
        const lastVerse = chapter.verses.reduce(
          (maximum, verse) => Math.max(maximum, verse.verseNumber),
          0,
        );
        if (lastVerse < 1) {
          throw invalidData([consistencyIssue(
            "preview.range.wholeChapterEmpty",
            "verses",
            "reference.verseEnd",
            "Whole-Chapter reference could not determine its real final Verse.",
          )]);
        }
        return createPreview(chapter, 1, lastVerse);
      }
      validateRequestedRange(chapter, request.verseStart, request.verseEnd);
      return createPreview(chapter, request.verseStart, request.verseEnd);
    },
  };
}
