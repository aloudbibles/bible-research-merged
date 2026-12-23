export interface ScriptureSearchVerseSpan {
  readonly workCode: string;
  readonly storageId: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
  readonly verseNumber: number;
  readonly osisId: string;
  readonly characterStart: number;
  readonly characterLength: number;
}

export interface ScriptureSearchSnapshot {
  readonly workCode: string;
  readonly wholeText: string;
  readonly verseSpans: readonly ScriptureSearchVerseSpan[];
}

export interface ScriptureSearchSnapshotValidationResult {
  readonly valid: boolean;
  readonly reason?: string;
}

export function validateScriptureSearchSnapshot(
  snapshot: ScriptureSearchSnapshot,
): ScriptureSearchSnapshotValidationResult {
  if (typeof snapshot.workCode !== "string" || snapshot.workCode.trim() === "") {
    return { valid: false, reason: "workCode must not be empty." };
  }
  if (typeof snapshot.wholeText !== "string") {
    return { valid: false, reason: "wholeText must be text." };
  }

  let previousAbsoluteChapter = 0;
  let previousVerseNumber = 0;
  let previousEnd = -1;
  for (const span of snapshot.verseSpans) {
    if (
      span.workCode !== snapshot.workCode ||
      !Number.isInteger(span.bookNumber) ||
      span.bookNumber < 1 ||
      !Number.isInteger(span.chapterNumber) ||
      span.chapterNumber < 1 ||
      !Number.isInteger(span.absoluteChapterNumber) ||
      span.absoluteChapterNumber < 1 ||
      span.absoluteChapterNumber > 1189 ||
      !Number.isInteger(span.verseNumber) ||
      span.verseNumber < 1 ||
      typeof span.osisId !== "string" ||
      span.osisId.trim() === "" ||
      typeof span.storageId !== "string" ||
      span.storageId.trim() === ""
    ) {
      return { valid: false, reason: "Verse span has invalid canonical identity." };
    }
    if (
      !Number.isInteger(span.characterStart) ||
      span.characterStart < 0 ||
      !Number.isInteger(span.characterLength) ||
      span.characterLength < 0 ||
      span.characterStart + span.characterLength > snapshot.wholeText.length
    ) {
      return { valid: false, reason: "Verse span is outside wholeText." };
    }
    if (
      span.absoluteChapterNumber < previousAbsoluteChapter ||
      (
        span.absoluteChapterNumber === previousAbsoluteChapter &&
        span.verseNumber < previousVerseNumber
      ) ||
      (
        span.absoluteChapterNumber === previousAbsoluteChapter &&
        span.verseNumber === previousVerseNumber
      )
    ) {
      return { valid: false, reason: "Verse spans are not canonically ordered." };
    }
    if (span.characterStart < previousEnd) {
      return { valid: false, reason: "Verse spans overlap." };
    }

    previousAbsoluteChapter = span.absoluteChapterNumber;
    previousVerseNumber = span.verseNumber;
    previousEnd = span.characterStart + span.characterLength;
  }

  return { valid: true };
}
