export interface ScriptureCopyVerse {
  readonly verseNumber: number;
  readonly text: string;
}

export interface ScriptureCopyPassage {
  readonly bookAbbreviation: string;
  readonly chapterNumber: number;
  readonly verses: readonly ScriptureCopyVerse[];
}

export type ScriptureCopyFormatResult =
  | { readonly valid: true; readonly value: string }
  | {
      readonly valid: false;
      readonly reason:
        | "MISSING_BOOK_ABBREVIATION"
        | "INVALID_CHAPTER_NUMBER"
        | "INVALID_VERSE_NUMBER"
        | "VERSE_NOT_FOUND"
        | "EMPTY_VERSE_TEXT"
        | "EMPTY_CHAPTER"
        | "DUPLICATE_VERSE_NUMBER";
      readonly error: string;
    };

export const DEFAULT_SCRIPTURE_COPY_TEMPLATE =
  "REFERENCE_THEN_TEXT_V1" as const;

function validPositiveInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

function abbreviationError(value: string): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? null
    : "The book abbreviation is missing.";
}

export function formatVerseForCopy(
  passage: ScriptureCopyPassage,
  verseNumber: number,
): ScriptureCopyFormatResult {
  const abbreviationErrorMessage = abbreviationError(passage.bookAbbreviation);
  if (abbreviationErrorMessage) {
    return {
      valid: false,
      reason: "MISSING_BOOK_ABBREVIATION",
      error: abbreviationErrorMessage,
    };
  }
  if (!validPositiveInteger(passage.chapterNumber)) {
    return {
      valid: false,
      reason: "INVALID_CHAPTER_NUMBER",
      error: "The chapter number must be a positive integer.",
    };
  }
  if (!validPositiveInteger(verseNumber)) {
    return {
      valid: false,
      reason: "INVALID_VERSE_NUMBER",
      error: "The verse number must be a positive integer.",
    };
  }
  const verse = passage.verses.find((item) => item.verseNumber === verseNumber);
  if (!verse) {
    return {
      valid: false,
      reason: "VERSE_NOT_FOUND",
      error: "The requested Verse is not in the loaded chapter.",
    };
  }
  if (verse.text.length === 0) {
    return {
      valid: false,
      reason: "EMPTY_VERSE_TEXT",
      error: "The Verse has no copyable text.",
    };
  }
  return {
    valid: true,
    value: `(${passage.bookAbbreviation}${passage.chapterNumber}:${verseNumber})${verse.text}`,
  };
}

export function formatChapterForCopy(
  passage: ScriptureCopyPassage,
): ScriptureCopyFormatResult {
  const abbreviationErrorMessage = abbreviationError(passage.bookAbbreviation);
  if (abbreviationErrorMessage) {
    return {
      valid: false,
      reason: "MISSING_BOOK_ABBREVIATION",
      error: abbreviationErrorMessage,
    };
  }
  if (!validPositiveInteger(passage.chapterNumber)) {
    return {
      valid: false,
      reason: "INVALID_CHAPTER_NUMBER",
      error: "The chapter number must be a positive integer.",
    };
  }
  if (passage.verses.length === 0) {
    return {
      valid: false,
      reason: "EMPTY_CHAPTER",
      error: "The loaded chapter has no Verses.",
    };
  }
  const verseNumbers = new Set<number>();
  for (const verse of passage.verses) {
    if (!validPositiveInteger(verse.verseNumber)) {
      return {
        valid: false,
        reason: "INVALID_VERSE_NUMBER",
        error: "Every Verse number must be a positive integer.",
      };
    }
    if (verseNumbers.has(verse.verseNumber)) {
      return {
        valid: false,
        reason: "DUPLICATE_VERSE_NUMBER",
        error: "The loaded chapter has duplicate Verse numbers.",
      };
    }
    verseNumbers.add(verse.verseNumber);
  }
  const sorted = [...passage.verses].sort(
    (left, right) => left.verseNumber - right.verseNumber,
  );
  const emptyVerse = sorted.find((verse) => verse.text.length === 0);
  if (emptyVerse) {
    return {
      valid: false,
      reason: "EMPTY_VERSE_TEXT",
      error: `Verse ${emptyVerse.verseNumber} has no copyable text.`,
    };
  }
  return {
    valid: true,
    value: sorted
      .map((verse) =>
        `(${passage.bookAbbreviation}${passage.chapterNumber}:${verse.verseNumber})${verse.text}`)
      .join("\n"),
  };
}

export function formatVersesForCopy(
  passage: ScriptureCopyPassage,
  verseNumbers: readonly number[],
): ScriptureCopyFormatResult {
  const abbreviationErrorMessage = abbreviationError(passage.bookAbbreviation);
  if (abbreviationErrorMessage) {
    return {
      valid: false,
      reason: "MISSING_BOOK_ABBREVIATION",
      error: abbreviationErrorMessage,
    };
  }
  if (!validPositiveInteger(passage.chapterNumber)) {
    return {
      valid: false,
      reason: "INVALID_CHAPTER_NUMBER",
      error: "The chapter number must be a positive integer.",
    };
  }
  if (verseNumbers.length === 0) {
    return {
      valid: false,
      reason: "EMPTY_CHAPTER",
      error: "No Verses are selected.",
    };
  }

  const unique = [...new Set(verseNumbers)].sort((left, right) => left - right);
  const lines: string[] = [];
  for (const verseNumber of unique) {
    if (!validPositiveInteger(verseNumber)) {
      return {
        valid: false,
        reason: "INVALID_VERSE_NUMBER",
        error: "Every selected Verse number must be a positive integer.",
      };
    }
    const verse = passage.verses.find((item) => item.verseNumber === verseNumber);
    if (!verse) {
      return {
        valid: false,
        reason: "VERSE_NOT_FOUND",
        error: "A selected Verse is not in the loaded chapter.",
      };
    }
    if (verse.text.length === 0) {
      return {
        valid: false,
        reason: "EMPTY_VERSE_TEXT",
        error: `Verse ${verseNumber} has no copyable text.`,
      };
    }
    lines.push(
      `(${passage.bookAbbreviation}${passage.chapterNumber}:${verseNumber})${verse.text}`,
    );
  }
  return { valid: true, value: lines.join("\n") };
}
