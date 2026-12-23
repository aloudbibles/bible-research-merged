import {
  CANONICAL_BOOKS,
  TOTAL_CHAPTERS,
  type CanonicalBook,
} from "./standardBookStructure.js";

export interface LocatedChapter {
  readonly book: CanonicalBook;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
}

export type ValidationResult<T> =
  | { readonly valid: true; readonly value: T }
  | { readonly valid: false; readonly error: string };

export function bookChapterToAbsoluteChapter(
  bookNumber: number,
  chapterNumber: number,
): ValidationResult<number> {
  const book = CANONICAL_BOOKS.find(
    (candidate) => candidate.bookNumber === bookNumber,
  );

  if (!book) {
    return { valid: false, error: "Book number must be between 1 and 66." };
  }

  if (
    !Number.isInteger(chapterNumber) ||
    chapterNumber < 1 ||
    chapterNumber > book.chapterCount
  ) {
    return {
      valid: false,
      error: `Chapter number must be between 1 and ${book.chapterCount}.`,
    };
  }

  return {
    valid: true,
    value: book.chaptersOffset + chapterNumber,
  };
}

export function absoluteChapterToBookChapter(
  absoluteChapterNumber: number,
): ValidationResult<LocatedChapter> {
  if (
    !Number.isInteger(absoluteChapterNumber) ||
    absoluteChapterNumber < 1 ||
    absoluteChapterNumber > TOTAL_CHAPTERS
  ) {
    return {
      valid: false,
      error: `Absolute chapter must be an integer between 1 and ${TOTAL_CHAPTERS}.`,
    };
  }

  const book = CANONICAL_BOOKS.find(
    (candidate) =>
      candidate.chaptersOffset < absoluteChapterNumber &&
      absoluteChapterNumber <=
        candidate.chaptersOffset + candidate.chapterCount,
  );

  if (!book) {
    return { valid: false, error: "Absolute chapter has no canonical location." };
  }

  return {
    valid: true,
    value: {
      book,
      bookNumber: book.bookNumber,
      chapterNumber: absoluteChapterNumber - book.chaptersOffset,
      absoluteChapterNumber,
    },
  };
}
