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

export interface FormulaChapterPreview {
  readonly key: FormulaChapterKey;
  readonly workName: string;
  readonly bookTitle: string;
  readonly bookAbbreviation: string;
  readonly absoluteChapterNumber: number;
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

export class FormulaScripturePreviewVerseRangeUnavailableError extends Error {
  readonly kind = "verse-range-unavailable" as const;
  readonly requestedVerseRange: FormulaPreviewVerseRange;
  readonly missingVerseNumbers: readonly number[];

  constructor(
    verseStart: number,
    verseEnd: number,
    missingVerseNumbers: readonly number[],
  ) {
    super("One or more requested Scripture range endpoints are unavailable.");
    this.name = "FormulaScripturePreviewVerseRangeUnavailableError";
    this.requestedVerseRange = Object.freeze({ verseStart, verseEnd });
    this.missingVerseNumbers = Object.freeze([...missingVerseNumbers]);
  }
}

export interface FormulaScripturePreviewConsistencyIssue {
  readonly code: string;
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
  | FormulaScripturePreviewVerseRangeUnavailableError
  | FormulaScripturePreviewInvalidDataError
  | FormulaScripturePreviewReadError;

interface ValidatedChapterPayload {
  readonly key: FormulaChapterKey;
  readonly workName: string;
  readonly bookTitle: string;
  readonly bookAbbreviation: string;
  readonly absoluteChapterNumber: number;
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
  path: string,
  message: string,
): FormulaScripturePreviewConsistencyIssue {
  return Object.freeze({ code, path, message });
}

function invalidData(
  code: string,
  path: string,
  message: string,
): FormulaScripturePreviewInvalidDataError {
  return new FormulaScripturePreviewInvalidDataError([
    consistencyIssue(code, path, message),
  ]);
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
    workName: chapter.workName,
    bookTitle: chapter.bookTitle,
    bookAbbreviation: chapter.bookAbbreviation,
    absoluteChapterNumber: chapter.absoluteChapterNumber,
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
    throw new FormulaScripturePreviewVerseRangeUnavailableError(
      verseStart,
      verseEnd,
      missing,
    );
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
    if (
      typeof work !== "object" ||
      typeof work.name !== "string" ||
      work.code !== key.workCode
    ) {
      throw invalidData(
        "repository.work.identity.mismatch",
        "work.code",
        "Repository Work identity or name is inconsistent.",
      );
    }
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
    if (
      typeof book !== "object" ||
      book === null ||
      typeof book.title !== "string" ||
      typeof book.abbreviation !== "string" ||
      !canonicalLocation.valid ||
      book.workCode !== key.workCode ||
      book.bookNumber !== key.bookNumber
    ) {
      throw invalidData(
        "repository.book.identity.mismatch",
        "book",
        "Repository Book identity or display metadata is inconsistent.",
      );
    }
    if (
      book.chaptersOffset !== canonicalLocation.value.book.chaptersOffset ||
      book.chapterCount !== canonicalLocation.value.book.chapterCount
    ) {
      throw invalidData(
        "repository.book.structure.mismatch",
        "book.chaptersOffset",
        "Repository Book structure does not match canonical Scripture coordinates.",
      );
    }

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
    if (
      typeof chapter !== "object" ||
      chapter === null ||
      chapter.workCode !== key.workCode ||
      chapter.bookNumber !== key.bookNumber ||
      chapter.chapterNumber !== key.chapterNumber ||
      chapter.absoluteChapterNumber !== expectedAbsoluteChapterNumber
    ) {
      throw invalidData(
        "repository.chapter.identity.mismatch",
        "chapter",
        "Repository Chapter identity does not match the requested canonical coordinates.",
      );
    }
    if (!Number.isSafeInteger(chapter.verseCount) || chapter.verseCount < 0) {
      throw invalidData(
        "repository.chapter.verseCount.invalid",
        "chapter.verseCount",
        "Repository Chapter verseCount must be a non-negative safe integer.",
      );
    }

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
      throw invalidData(
        "repository.verses.collection.invalid",
        "verses",
        "Repository Chapter Verses must be an array.",
      );
    }
    let previousVerseNumber = 0;
    for (const verse of verses) {
      if (typeof verse !== "object" || verse === null) {
        throw invalidData(
          "repository.verse.invalid",
          "verses",
          "Repository returned a malformed Verse.",
        );
      }
      if (
        verse.workCode !== key.workCode ||
        verse.bookNumber !== key.bookNumber ||
        verse.chapterNumber !== key.chapterNumber
      ) {
        throw invalidData(
          "repository.verse.identity.mismatch",
          "verses.identity",
          "Repository Verse identity does not match the requested Chapter.",
        );
      }
      if (
        !Number.isSafeInteger(verse.verseNumber) ||
        verse.verseNumber <= previousVerseNumber
      ) {
        throw invalidData(
          "repository.verse.order.invalid",
          "verses.verseNumber",
          "Repository Verses must have unique, increasing verse numbers.",
        );
      }
      if (typeof verse.text !== "string") {
        throw invalidData(
          "repository.verse.text.invalid",
          "verses.text",
          "Repository Verse text must be a string.",
        );
      }
      previousVerseNumber = verse.verseNumber;
    }
    if (verses.length !== chapter.verseCount) {
      throw invalidData(
        "repository.verses.count.mismatch",
        "chapter.verseCount",
        "Repository returned an incomplete Chapter Verse array.",
      );
    }
    assertSignalActive(signal);

    return Object.freeze({
      key: Object.freeze({ ...key }),
      workName: work.name,
      bookTitle: book.title,
      bookAbbreviation: book.abbreviation,
      absoluteChapterNumber: chapter.absoluteChapterNumber,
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
      validateRequestedRange(chapter, request.verseStart, request.verseEnd);
      return createPreview(chapter, request.verseStart, request.verseEnd);
    },
  };
}
