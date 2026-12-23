import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";
import { parseFingerprintSourceRange } from "../import/sourceRange.js";
import { canonicalChapter, failPreparation, type ParserProfile } from "./fingerprintPreparationTypes.js";

export function resolvePreparationBookCode(name: string, profile: ParserProfile): string | undefined {
  return CANONICAL_BOOKS.find((book) =>
    book.title.toLowerCase() === name.toLowerCase() || book.osisId === name ||
    (book.osisId === "Song" && name === "Song of Songs"))?.osisId ?? profile.bookAliases[name];
}

export function parsePreparationSourceRange(value: string, profile: ParserProfile): {
  readonly bookCode: string; readonly chapter: number; readonly startVerse: number; readonly endVerse: number;
} {
  const legacy = parseFingerprintSourceRange(value);
  if (legacy) return legacy;
  const match = /^(.*?)\s+([1-9]\d*):([1-9]\d*)(?:\s*[-–—]\s*([1-9]\d*))?$/u.exec(value.trim());
  const code = match && resolvePreparationBookCode(match[1]!, profile);
  if (!match || !code) failPreparation("SCRIPTURE_RANGE_INVALID", "Range requires an explicit canonical book and chapter.");
  const result = {
    bookCode: code, chapter: Number(match[2]), startVerse: Number(match[3]), endVerse: Number(match[4] ?? match[3]),
  };
  canonicalChapter(result);
  if (![result.startVerse, result.endVerse].every(Number.isSafeInteger) || result.endVerse < result.startVerse) {
    failPreparation("SCRIPTURE_RANGE_INVALID", "Range is reversed or invalid.");
  }
  return result;
}
