import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
} from "../../core/scripture/chapterCoordinates.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { ScriptureReference } from "../../core/formulaThemeChain/index.js";

export interface FormulaChapterKey {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
}

export interface FormulaPreviewVerse {
  readonly verseNumber: number;
  readonly text: string;
}

export interface FormulaChapterPreview {
  readonly key: FormulaChapterKey;
  readonly workName: string;
  readonly bookTitle: string;
  readonly bookAbbreviation: string;
  readonly absoluteChapterNumber: number;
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

  constructor() {
    super("Scripture preview reference is invalid.");
    this.name = "FormulaScripturePreviewInvalidReferenceError";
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

export class FormulaScripturePreviewInvalidDataError extends Error {
  readonly kind = "invalid-data" as const;

  constructor() {
    super("Scripture Repository returned inconsistent preview data.");
    this.name = "FormulaScripturePreviewInvalidDataError";
  }
}

export class FormulaScripturePreviewReadError extends Error {
  readonly kind = "read-failure" as const;

  constructor() {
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
  read: () => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  assertSignalActive(signal);
  try {
    const result = await awaitWithAbort(Promise.resolve(read()), signal);
    assertSignalActive(signal);
    return result;
  } catch (error) {
    if (
      error instanceof FormulaScripturePreviewRequestAbortedError ||
      signal?.aborted
    ) {
      throw new FormulaScripturePreviewRequestAbortedError();
    }
    throw new FormulaScripturePreviewReadError();
  }
}

function validateReference(reference: ScriptureReference): void {
  if (
    typeof reference !== "object" ||
    reference === null ||
    typeof reference.workCode !== "string" ||
    reference.workCode.trim() === "" ||
    !Number.isSafeInteger(reference.bookNumber) ||
    !Number.isSafeInteger(reference.chapterNumber) ||
    !Number.isSafeInteger(reference.absoluteChapterNumber) ||
    !Number.isSafeInteger(reference.verseStart) ||
    !Number.isSafeInteger(reference.verseEnd) ||
    reference.verseStart < 1 ||
    reference.verseEnd < reference.verseStart
  ) {
    throw new FormulaScripturePreviewInvalidReferenceError();
  }

  const expectedAbsolute = bookChapterToAbsoluteChapter(
    reference.bookNumber,
    reference.chapterNumber,
  );
  if (
    !expectedAbsolute.valid ||
    expectedAbsolute.value !== reference.absoluteChapterNumber
  ) {
    throw new FormulaScripturePreviewInvalidReferenceError();
  }
}

function freezePreview(
  workName: string,
  bookTitle: string,
  bookAbbreviation: string,
  workCode: string,
  bookNumber: number,
  chapterNumber: number,
  absoluteChapterNumber: number,
  verses: readonly { readonly verseNumber: number; readonly text: string }[],
): FormulaChapterPreview {
  return Object.freeze({
    key: Object.freeze({ workCode, bookNumber, chapterNumber }),
    workName,
    bookTitle,
    bookAbbreviation,
    absoluteChapterNumber,
    verses: Object.freeze(
      verses.map((verse) =>
        Object.freeze({
          verseNumber: verse.verseNumber,
          text: verse.text,
        }),
      ),
    ),
  });
}

export function createFormulaScripturePreviewCapability(
  repository: BibleRepository,
): FormulaScripturePreviewCapability {
  return {
    async loadChapter(reference, signal) {
      assertSignalActive(signal);
      validateReference(reference);

      const work = await readRepository(
        () => repository.getWork(reference.workCode),
        signal,
      );
      if (work === null) {
        throw new FormulaScripturePreviewWorkNotFoundError(reference.workCode);
      }
      if (
        typeof work !== "object" ||
        work === null ||
        typeof work.name !== "string" ||
        work.code !== reference.workCode
      ) {
        throw new FormulaScripturePreviewInvalidDataError();
      }
      if (work.compatibility !== "66/1189") {
        throw new FormulaScripturePreviewUnsupportedWorkError(reference.workCode);
      }

      const book = await readRepository(
        () => repository.getBook(reference.workCode, reference.bookNumber),
        signal,
      );
      if (book === null) {
        throw new FormulaScripturePreviewBookNotFoundError(
          reference.workCode,
          reference.bookNumber,
        );
      }
      const canonicalLocation = absoluteChapterToBookChapter(
        reference.absoluteChapterNumber,
      );
      if (
        typeof book !== "object" ||
        book === null ||
        typeof book.title !== "string" ||
        typeof book.abbreviation !== "string" ||
        !canonicalLocation.valid ||
        book.workCode !== reference.workCode ||
        book.bookNumber !== reference.bookNumber ||
        book.chaptersOffset !== canonicalLocation.value.book.chaptersOffset ||
        book.chapterCount !== canonicalLocation.value.book.chapterCount
      ) {
        throw new FormulaScripturePreviewInvalidDataError();
      }

      const chapter = await readRepository(
        () => repository.getChapter(
          reference.workCode,
          reference.bookNumber,
          reference.chapterNumber,
        ),
        signal,
      );
      if (chapter === null) {
        throw new FormulaScripturePreviewChapterNotFoundError(
          reference.workCode,
          reference.bookNumber,
          reference.chapterNumber,
        );
      }
      if (
        typeof chapter !== "object" ||
        chapter === null ||
        chapter.workCode !== reference.workCode ||
        chapter.bookNumber !== reference.bookNumber ||
        chapter.chapterNumber !== reference.chapterNumber ||
        chapter.absoluteChapterNumber !== reference.absoluteChapterNumber ||
        !Number.isSafeInteger(chapter.verseCount) ||
        chapter.verseCount < 0
      ) {
        throw new FormulaScripturePreviewInvalidDataError();
      }

      const verses = await readRepository(
        () => repository.getVerses(
          reference.workCode,
          reference.bookNumber,
          reference.chapterNumber,
        ),
        signal,
      );
      if (!Array.isArray(verses)) {
        throw new FormulaScripturePreviewInvalidDataError();
      }
      let previousVerseNumber = 0;
      for (const verse of verses) {
        if (
          typeof verse !== "object" ||
          verse === null ||
          verse.workCode !== reference.workCode ||
          verse.bookNumber !== reference.bookNumber ||
          verse.chapterNumber !== reference.chapterNumber ||
          !Number.isSafeInteger(verse.verseNumber) ||
          verse.verseNumber <= previousVerseNumber ||
          typeof verse.text !== "string"
        ) {
          throw new FormulaScripturePreviewInvalidDataError();
        }
        previousVerseNumber = verse.verseNumber;
      }
      if (verses.length !== chapter.verseCount) {
        throw new FormulaScripturePreviewInvalidDataError();
      }
      assertSignalActive(signal);

      return freezePreview(
        work.name,
        book.title,
        book.abbreviation,
        reference.workCode,
        reference.bookNumber,
        reference.chapterNumber,
        chapter.absoluteChapterNumber,
        verses,
      );
    },
  };
}
