import type { RequestedVerseRange } from "./HistoryTypes.js";

export function singleVerseRange(verse: number): RequestedVerseRange {
  return { verseStart: verse, verseEnd: verse };
}

export function sameVerseRange(
  left: RequestedVerseRange | null,
  right: RequestedVerseRange | null,
): boolean {
  return left === null || right === null
    ? left === right
    : left.verseStart === right.verseStart && left.verseEnd === right.verseEnd;
}

export function includesRequestedVerse(
  range: RequestedVerseRange | null,
  verseNumber: number,
): boolean {
  return range !== null && range.verseStart <= verseNumber && verseNumber <= range.verseEnd;
}
