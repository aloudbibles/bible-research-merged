import { describe, expect, it } from "vitest";
import {
  countScriptureSearchMatches,
  getScriptureSearchHighlightSegments,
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
  it("counts matches and builds non-overlapping highlight segments", () => {
    const results = searchWholeCorpusLiteral(snapshot, "Alpha");
    expect(countScriptureSearchMatches(results)).toBe(2);
    expect(getScriptureSearchHighlightSegments(results[0].verseText, results[0])).toEqual([
      { text: "Alpha", marked: true },
      { text: " beta", marked: false },
    ]);
  });

  it("guards highlight ranges and counts only positive-length matches", () => {
    const result = Object.freeze({
      span: span(1, 0, 10),
      verseText: "abc",
      matches: Object.freeze([
        Object.freeze({ characterStart: -5, characterLength: 2, characterEnd: -3, matchedText: "ab", captureGroups: Object.freeze([]) }),
        Object.freeze({ characterStart: 1, characterLength: 0, characterEnd: 1, matchedText: "", captureGroups: Object.freeze([]) }),
        Object.freeze({ characterStart: 2, characterLength: 20, characterEnd: 22, matchedText: "c", captureGroups: Object.freeze([]) }),
      ]),
    });
    expect(countScriptureSearchMatches([result])).toBe(2);
    expect(getScriptureSearchHighlightSegments("abc", result)).toEqual([
      { text: "ab", marked: true },
      { text: "c", marked: true },
    ]);
  });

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

  it("finds whole-corpus literal matches only inside one Verse and groups matches", () => {
    expect(searchWholeCorpusLiteral(snapshot, "Alpha")).toMatchObject([
      {
        span: { verseNumber: 1 },
        verseText: "Alpha beta",
        matches: [
          { characterStart: 0, characterLength: 5, characterEnd: 5, matchedText: "Alpha" },
        ],
      },
      {
        span: { verseNumber: 2 },
        verseText: "Alpha",
        matches: [
          { characterStart: 0, characterLength: 5, characterEnd: 5, matchedText: "Alpha" },
        ],
      },
    ]);
    expect(searchWholeCorpusLiteral(snapshot, "")).toEqual([]);
  });

  it("rejects literal matches that cross a Verse boundary", () => {
    const boundarySnapshot: ScriptureSearchSnapshot = Object.freeze({
      workCode: "SYN",
      wholeText: "ABCD",
      verseSpans: Object.freeze([
        span(1, 0, 2),
        span(2, 2, 2),
      ]),
    });
    expect(searchWholeCorpusLiteral(boundarySnapshot, "BC")).toEqual([]);
  });

  it("groups multiple literal matches in one Verse and freezes the result", () => {
    const repeatedSnapshot: ScriptureSearchSnapshot = Object.freeze({
      workCode: "SYN",
      wholeText: "aba",
      verseSpans: Object.freeze([span(1, 0, 3)]),
    });
    const results = searchWholeCorpusLiteral(repeatedSnapshot, "a");

    expect(results).toHaveLength(1);
    expect(results[0]?.span.verseNumber).toBe(1);
    expect(results[0]?.matches.map((match) => match.characterStart)).toEqual([0, 2]);
    expect(Object.isFrozen(results)).toBe(true);
    expect(Object.isFrozen(results[0])).toBe(true);
    expect(Object.isFrozen(results[0]?.matches)).toBe(true);
  });

  it("finds regex matches within each Verse and exposes relative offsets", () => {
    expect(searchVersesByRegex(snapshot, "Alpha")).toMatchObject([
      {
        span: { verseNumber: 1 },
        verseText: "Alpha beta",
        matches: [
          { characterStart: 0, characterLength: 5, characterEnd: 5, matchedText: "Alpha" },
        ],
      },
      {
        span: { verseNumber: 2 },
        verseText: "Alpha",
        matches: [
          { characterStart: 0, characterLength: 5, characterEnd: 5, matchedText: "Alpha" },
        ],
      },
    ]);
  });

  it("returns capture groups and rejects invalid regular expressions", () => {
    const matches = searchVersesByRegex(snapshot, "(Al)(pha)");
    expect(matches[0]?.matches[0]?.captureGroups).toEqual(["Al", "pha"]);
    expect(() => searchVersesByRegex(snapshot, "[")).toThrow(ScriptureSearchRegexError);
  });

  it("ignores zero-length Regex matches", () => {
    expect(searchVersesByRegex(snapshot, "")).toEqual([]);
    expect(searchVersesByRegex(snapshot, "(?=Alpha)")).toEqual([]);
  });

  it("terminates immediately for a zero-length Regex match at Verse end", () => {
    const endSnapshot: ScriptureSearchSnapshot = Object.freeze({
      workCode: "SYN",
      wholeText: "Alpha",
      verseSpans: Object.freeze([span(1, 0, 5)]),
    });
    expect(searchVersesByRegex(endSnapshot, "$")).toEqual([]);
  });

  it("uses UTF-16 relative match ranges for Unicode Verse text", () => {
    const unicodeSnapshot: ScriptureSearchSnapshot = Object.freeze({
      workCode: "SYN",
      wholeText: "Aé😀B",
      verseSpans: Object.freeze([
        span(1, 0, 4),
        span(2, 4, 1),
      ]),
    });
    expect(searchVersesByRegex(unicodeSnapshot, "😀", "u")).toMatchObject([
      {
        span: { verseNumber: 1 },
        matches: [
          { characterStart: 2, characterLength: 2, characterEnd: 4, matchedText: "😀" },
        ],
      },
    ]);
  });
});
