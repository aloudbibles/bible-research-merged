import {
  FINGERPRINT_IMPORT_BOOKS,
  type FingerprintImportBookCode,
} from "./fingerprintImportTypes.js";

export interface ParsedFingerprintSourceRange {
  readonly bookCode: FingerprintImportBookCode;
  readonly chapter: number;
  readonly startVerse: number;
  readonly endVerse: number;
}

const BOOK_ALIASES = new Map<string, FingerprintImportBookCode>([
  ["genesis", "Gen"],
  ["exodus", "Exod"],
  ["leviticus", "Lev"],
]);

export function parseFingerprintSourceRange(value: string): ParsedFingerprintSourceRange | null {
  const match = /^(Genesis|Exodus|Leviticus)\s+([1-9]\d*):([1-9]\d*)(?:\s*-\s*([1-9]\d*))?$/iu.exec(value.trim());
  if (!match) return null;
  const bookCode = BOOK_ALIASES.get(match[1]!.toLowerCase());
  if (!bookCode) return null;
  const chapter = Number(match[2]);
  const startVerse = Number(match[3]);
  const endVerse = match[4] === undefined ? startVerse : Number(match[4]);
  const book = FINGERPRINT_IMPORT_BOOKS.find((entry) => entry.bookCode === bookCode);
  if (
    !book ||
    !Number.isSafeInteger(chapter) ||
    !Number.isSafeInteger(startVerse) ||
    !Number.isSafeInteger(endVerse) ||
    chapter > book.chapterCount ||
    endVerse < startVerse
  ) return null;
  return Object.freeze({ bookCode, chapter, startVerse, endVerse });
}

export function canonicalVerseRange(
  range: ParsedFingerprintSourceRange,
): { readonly startVerse: number; readonly endVerse: number } {
  return Object.freeze({ startVerse: range.startVerse, endVerse: range.endVerse });
}

export function canonicalChapterLabel(bookCode: FingerprintImportBookCode, chapter: number): string {
  return `${bookCode}.${chapter}`;
}
