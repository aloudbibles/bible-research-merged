import { describe, expect, it } from "vitest";
import {
  searchVersesByRegex,
  searchWholeCorpusLiteral,
  ScriptureSearchRegexError,
} from "../../../src/core/search/ScriptureSearch.js";
import {
  validateScriptureSearchSnapshot,
  type ScriptureSearchSnapshot,
} from "../../../src/core/search/ScriptureSearchSnapshot.js";

function span(
  verseNumber: number,
  characterStart: number,
  characterLength: number,
) {
  return Object.freeze({
    workCode: "SYN",
    storageId: `SYN-verse-${verseNumber}`,
    bookNumber: 1,
    chapterNumber: 1,
    absoluteChapterNumber: 1,
    verseNumber,
    osisId: "Gen.1",
    characterStart,
    characterLength,
  });
}

const snapshot: ScriptureSearchSnapshot = Object.freeze({
  workCode: "SYN",
  wholeText: "Alpha beta Alpha",
  verseSpans: Object.freeze([
    span(1, 0, 10),
    span(2, 11, 5),
  ]),
});

describe("Scripture search Core", () => {
  it("validates immutable snapshot identity and ordered non-overlapping spans", () => {
    expect(validateScriptureSearchSnapshot(snapshot)).toEqual({ valid: true });
    expect(Object.isFrozen(snapshot)).toBe(true);
    expect(Object.isFrozen(snapshot.verseSpans)).toBe(true);
    expect(Object.isFrozen(snapshot.verseSpans[0])).toBe(true);
  });

  it("rejects non-canonical, overlapping, and out-of-bounds spans", () => {
    expect(validateScriptureSearchSnapshot({
      workCode: "SYN",
      wholeText: "text",
      verseSpans: [span(2, 0, 2), span(1, 2, 2)],
    }).valid).toBe(false);
    expect(validateScriptureSearchSnapshot({
      workCode: "SYN",
      wholeText: "text",
      verseSpans: [span(1, 0, 3), span(2, 2, 2)],
    }).valid).toBe(false);
    expect(validateScriptureSearchSnapshot({
      workCode: "SYN",
      wholeText: "text",
      verseSpans: [span(1, 3, 3)],
    }).valid).toBe(false);
  });

  it("finds whole-corpus literal matches with canonical containing spans", () => {
    expect(searchWholeCorpusLiteral(snapshot, "Alpha")).toMatchObject([
      { characterStart: 0, characterLength: 5, characterEnd: 5, matchedText: "Alpha" },
      { characterStart: 11, characterLength: 5, characterEnd: 16, matchedText: "Alpha" },
    ]);
    expect(searchWholeCorpusLiteral(snapshot, "")).toEqual([]);
  });

  it("finds regex matches within each Verse and preserves absolute offsets", () => {
    expect(searchVersesByRegex(snapshot, "Alpha")).toMatchObject([
      {
        characterStart: 0,
        characterLength: 5,
        characterEnd: 5,
        matchedText: "Alpha",
        span: { verseNumber: 1 },
      },
      {
        characterStart: 11,
        characterLength: 5,
        characterEnd: 16,
        matchedText: "Alpha",
        span: { verseNumber: 2 },
      },
    ]);
  });

  it("returns capture groups and rejects invalid regular expressions", () => {
    const matches = searchVersesByRegex(snapshot, "(Al)(pha)");
    expect(matches[0]?.captureGroups).toEqual(["Al", "pha"]);
    expect(() => searchVersesByRegex(snapshot, "[")).toThrow(ScriptureSearchRegexError);
  });
});
