import { describe, expect, it } from "vitest";
import {
  parseThemeChainFormulaOffset,
  resolveThemeChainBookChapter,
  validateThemeChainAbsoluteChapterPairs,
} from "../../../src/application/themeChainExcel/validateThemeChainAbsoluteChapterPairs.js";

const N447_PAIRS = [
  { sourceRow: 2, chapterSequence: 1, referenceA: "Ruth1", referenceB: "Isaiah1" },
  { sourceRow: 3, chapterSequence: 2, referenceA: "Ruth2", referenceB: "Isaiah2" },
  { sourceRow: 4, chapterSequence: 3, referenceA: "Ruth3", referenceB: "Isaiah3" },
  { sourceRow: 5, chapterSequence: 4, referenceA: "Ruth4", referenceB: "Isaiah4" },
] as const;

describe("Theme Chain absolute chapter pair validation", () => {
  it("N447-ABS-01 passes all four actual N+447 pairs", () => {
    const result = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs: N447_PAIRS,
    });

    expect(result.targetDifference).toBe(447);
    expect(result.passed).toBe(true);
    expect(result.errors).toEqual([]);
    expect(result.pairs).toHaveLength(4);
    expect(result.pairs.map((pair) => pair.absoluteDifference)).toEqual([447, 447, 447, 447]);
    for (const pair of result.pairs) {
      expect(pair.passed).toBe(true);
      expect(pair.errorCode).toBe("PASS");
      expect(pair.errorReason).toBeNull();
    }
  });

  it("N447-ABS-02 rejects a difference of 446", () => {
    const pairs = N447_PAIRS.map((pair, index) =>
      index === 0 ? { ...pair, referenceA: "Ruth2", referenceB: "Isaiah1" } : pair);
    const result = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs,
    });
    expect(result.passed).toBe(false);
    expect(result.pairs[0]?.absoluteDifference).toBe(446);
    expect(result.pairs[0]?.errorCode).toBe("DIFFERENCE_MISMATCH");
  });

  it("N447-ABS-03 rejects a difference of 448", () => {
    const pairs = N447_PAIRS.map((pair, index) =>
      index === 0 ? { ...pair, referenceB: "Isaiah2" } : pair);
    const result = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs,
    });
    expect(result.passed).toBe(false);
    expect(result.pairs[0]?.absoluteDifference).toBe(448);
    expect(result.pairs[0]?.errorCode).toBe("DIFFERENCE_MISMATCH");
  });

  it("N447-ABS-04 accepts reversed A/B chapter order", () => {
    const result = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs: N447_PAIRS.map((pair) => ({
        ...pair,
        referenceA: pair.referenceB,
        referenceB: pair.referenceA,
      })),
    });
    expect(result.passed).toBe(true);
    expect(result.pairs.map((pair) => pair.absoluteDifference)).toEqual([447, 447, 447, 447]);
  });

  it("N447-ABS-05 rejects unknown books and illegal chapters", () => {
    expect(resolveThemeChainBookChapter("Unknown1")).toBeNull();
    expect(resolveThemeChainBookChapter("Ruth5")).toBeNull();
    const result = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs: N447_PAIRS.map((pair, index) =>
        index === 0 ? { ...pair, referenceA: "Unknown1" } : pair),
    });
    expect(result.passed).toBe(false);
    expect(result.pairs[0]?.errorCode).toBe("UNKNOWN_BOOK");
  });

  it("N447-ABS-06 rejects missing and duplicate pairs", () => {
    const missing = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs: [
        { sourceRow: 2, chapterSequence: 1, referenceA: null, referenceB: "Isaiah1" },
        ...N447_PAIRS.slice(1),
      ],
    });
    expect(missing.passed).toBe(false);
    expect(missing.pairs[0]?.errorCode).toBe("MISSING_PAIR");

    const duplicate = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs: [
        N447_PAIRS[0],
        N447_PAIRS[0],
        N447_PAIRS[2],
        N447_PAIRS[3],
      ],
    });
    expect(duplicate.passed).toBe(false);
    expect(duplicate.pairs[1]?.errorCode).toBe("DUPLICATE_PAIR");
  });

  it("N447-ABS-07 rejects Excel formula mismatch", () => {
    const result = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      sourceFormulaExpression: "n+466",
      pairs: N447_PAIRS,
    });
    expect(result.passed).toBe(false);
    expect(result.errors.some((error) => error.includes("目标公式与 Excel 内容不一致"))).toBe(true);
  });

  it("N447-ABS-08 retains the real workbook four-pair parser values", () => {
    const result = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+447",
      pairs: [
        { sourceRow: 2, chapterSequence: 1, referenceA: "路得记1", referenceB: "以赛亚书1" },
        { sourceRow: 3, chapterSequence: 2, referenceA: "路得记2", referenceB: "以赛亚书2" },
        { sourceRow: 4, chapterSequence: 3, referenceA: "路得记3", referenceB: "以赛亚书3" },
        { sourceRow: 5, chapterSequence: 4, referenceA: "路得记4", referenceB: "以赛亚书4" },
      ],
    });
    expect(result.passed).toBe(true);
    expect(result.pairs.map((pair) => [pair.absoluteA, pair.absoluteB, pair.absoluteDifference]))
      .toEqual([[233, 680, 447], [234, 681, 447], [235, 682, 447], [236, 683, 447]]);
  });

  it("N447-ABS-09 preserves N+644 and N+737 formula behavior", () => {
    expect(parseThemeChainFormulaOffset("n+755")).toBe(755);
    expect(parseThemeChainFormulaOffset("n+644")).toBe(644);
    expect(parseThemeChainFormulaOffset("n+737")).toBe(737);

    const n644 = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+644",
      pairs: [1, 2, 3, 4].map((chapter, index) => ({
        sourceRow: index + 2,
        chapterSequence: chapter,
        referenceA: `2 Kings${chapter}`,
        referenceB: `Mark${chapter}`,
      })),
    });
    expect(n644.passed).toBe(true);
    expect(n644.pairs.map((pair) => pair.absoluteDifference)).toEqual([644, 644, 644, 644]);

    const n737 = validateThemeChainAbsoluteChapterPairs({
      targetFormulaExpression: "n+737",
      pairs: [1, 2, 3, 4].map((chapter, index) => ({
        sourceRow: index + 2,
        chapterSequence: chapter,
        referenceA: `Luke${chapter}`,
        referenceB: `1 Samuel${chapter}`,
      })),
    });
    expect(n737.passed).toBe(true);
  });
});
