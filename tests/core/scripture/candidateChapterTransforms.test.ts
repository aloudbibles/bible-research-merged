import { describe, expect, it } from "vitest";
import {
  applyCandidateChapterTransform,
  CANDIDATE_TRANSFORM_LABELS,
  parseCustomCandidateFormula,
  wrapAbsoluteChapter,
  isFixedCustomCandidateFormula,
  applyCustomCandidateFormula,
} from "../../../src/core/scripture/candidateChapterTransforms.js";

describe("candidate chapter transforms", () => {
  it("wraps absolute chapters over the 1–1189 closed loop", () => {
    expect(wrapAbsoluteChapter(1)).toBe(1);
    expect(wrapAbsoluteChapter(1189)).toBe(1189);
    expect(wrapAbsoluteChapter(1190)).toBe(1);
    expect(wrapAbsoluteChapter(0)).toBe(1189);
    expect(wrapAbsoluteChapter(-1)).toBe(1188);
  });

  it("rejects non-integer and non-finite wrapped values", () => {
    expect(() => wrapAbsoluteChapter(2.5)).toThrow(RangeError);
    expect(() => wrapAbsoluteChapter(Number.NaN)).toThrow(RangeError);
    expect(() => wrapAbsoluteChapter(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it("supports large positive and negative wrapped values", () => {
    expect(wrapAbsoluteChapter(1189 * 1000 + 1190)).toBe(1);
    expect(wrapAbsoluteChapter(-1189 * 1000)).toBe(1189);
  });

  it("parses only the supported simple custom formula forms", () => {
    expect(parseCustomCandidateFormula("n+644")).toMatchObject({
      valid: true,
      normalized: "n+644",
    });
    expect(parseCustomCandidateFormula("n + 644")).toMatchObject({
      valid: true,
      normalized: "n+644",
    });
    expect(parseCustomCandidateFormula("+644")).toMatchObject({
      valid: true,
      normalized: "n+644",
    });
    expect(parseCustomCandidateFormula("n-12")).toMatchObject({
      valid: true,
      normalized: "n-12",
    });
    expect(parseCustomCandidateFormula("1200-n")).toMatchObject({
      valid: true,
      normalized: "1200-n",
    });
    expect(parseCustomCandidateFormula("12+n")).toMatchObject({
      valid: true,
      normalized: "n+12",
    });
  });

  it("rejects unsupported custom formula syntax", () => {
    for (const input of [
      "",
      "n*2",
      "n/2",
      "n+1+2",
      "(n+2)",
      "alert(1)",
      "n+1.5",
      "n+9007199254740992",
      "n^2",
    ]) {
      expect(parseCustomCandidateFormula(input).valid).toBe(false);
    }
  });

  it("recognizes fixed transform formulas as duplicates", () => {
    expect(isFixedCustomCandidateFormula("1200-n")).toBe(true);
    expect(isFixedCustomCandidateFormula("n+644")).toBe(true);
    expect(isFixedCustomCandidateFormula("n+737")).toBe(true);
    expect(isFixedCustomCandidateFormula("644+n")).toBe(false);
    expect(isFixedCustomCandidateFormula("n+10")).toBe(false);
    expect(isFixedCustomCandidateFormula("n+0")).toBe(true);
  });
  it("preserves all exact candidate transform labels", () => {
    expect(CANDIDATE_TRANSFORM_LABELS).toHaveLength(6);
    expect(CANDIDATE_TRANSFORM_LABELS).toEqual([
      "1176-n",
      "1162-n",
      "1190-n",
      "1200-n",
      "n+644",
      "n+737",
    ]);
  });

  it.each([
    ["1176-n", 1175, 1175],
    ["1162-n", 1161, 1161],
    ["1190-n", 0, 1189],
    ["1200-n", 10, 10],
    ["n+644", 645, 645],
    ["n+737", 738, 738],
  ] as const)(
    "applies %s to absolute chapter 1",
    (label, rawModuloResult, normalizedAbsoluteChapter) => {
      const result = applyCandidateChapterTransform(label, 1);

      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.value.label).toBe(label);
        expect(result.value.rawModuloResult).toBe(rawModuloResult);
        expect(result.value.normalizedAbsoluteChapter).toBe(
          normalizedAbsoluteChapter,
        );
      }
    },
  );

  it.each([
    ["1176-n", 1176],
    ["1162-n", 1162],
    ["1190-n", 1],
    ["1200-n", 11],
  ] as const)(
    "normalizes a modulo result of 0 for %s",
    (label, absoluteChapterNumber) => {
      const result = applyCandidateChapterTransform(
        label,
        absoluteChapterNumber,
      );

      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.value.rawModuloResult).toBe(0);
        expect(result.value.normalizedAbsoluteChapter).toBe(1189);
        expect(result.value.resolvedChapter.book.title).toBe("Revelation");
        expect(result.value.resolvedChapter.chapterNumber).toBe(22);
      }
    },
  );

  it("keeps every normalized result within the canonical range", () => {
    for (let absoluteChapterNumber = 1; absoluteChapterNumber <= 1189; absoluteChapterNumber += 1) {
      for (const label of CANDIDATE_TRANSFORM_LABELS) {
        const result = applyCandidateChapterTransform(
          label,
          absoluteChapterNumber,
        );

        expect(result.valid).toBe(true);
        if (result.valid) {
          expect(result.value.normalizedAbsoluteChapter).toBeGreaterThanOrEqual(1);
          expect(result.value.normalizedAbsoluteChapter).toBeLessThanOrEqual(1189);
        }
      }
    }
  });

  it("applies n+644 to 2 Kings 1 and 2 Kings 16", () => {
    expect(applyCandidateChapterTransform("n+644", 314).value?.normalizedAbsoluteChapter).toBe(958);
    expect(applyCandidateChapterTransform("n+644", 329).value?.normalizedAbsoluteChapter).toBe(973);
  });

  it("wraps n+644 on both sides of the absolute chapter boundary", () => {
    const before = applyCandidateChapterTransform("n+644", 545);
    const at = applyCandidateChapterTransform("n+644", 546);
    const boundary = applyCandidateChapterTransform("n+644", 1189);
    expect(before.valid).toBe(true);
    expect(at.valid).toBe(true);
    expect(boundary.valid).toBe(true);
    if (before.valid && at.valid && boundary.valid) {
      expect(before.value.normalizedAbsoluteChapter).toBe(1189);
      expect(at.value.normalizedAbsoluteChapter).toBe(1);
      expect(boundary.value.normalizedAbsoluteChapter).toBe(644);
    }
  });

  it("calculates all four custom formula branches and wraps negative and large values", () => {
    expect(applyCustomCandidateFormula({ kind: "N_PLUS_CONSTANT", constant: 10 }, 958)).toBe(968);
    expect(applyCustomCandidateFormula({ kind: "N_MINUS_CONSTANT", constant: 10 }, 958)).toBe(948);
    expect(applyCustomCandidateFormula({ kind: "CONSTANT_PLUS_N", constant: 644 }, 10)).toBe(654);
    expect(applyCustomCandidateFormula({ kind: "CONSTANT_MINUS_N", constant: 10 }, 958)).toBe(241);
    expect(applyCustomCandidateFormula({ kind: "N_PLUS_CONSTANT", constant: 5000 }, 1189)).toBe(244);
    expect(applyCustomCandidateFormula({ kind: "N_MINUS_CONSTANT", constant: 5000 }, 1)).toBe(946);
  });

  it("normalizes 644+n aliases and keeps n and n+0 in-place", () => {
    expect(parseCustomCandidateFormula("644+n").normalized).toBe("n+644");
    const normalized = parseCustomCandidateFormula("644+n");
    expect(normalized.valid && isFixedCustomCandidateFormula(normalized.normalized)).toBe(true);
    expect(parseCustomCandidateFormula("n")).toMatchObject({ valid: true, normalized: "n+0" });
    expect(parseCustomCandidateFormula("n+0")).toMatchObject({ valid: true, normalized: "n+0" });
  });

  it("wraps n+644 near the absolute chapter boundary", () => {
    const result = applyCandidateChapterTransform("n+644", 1189);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value.normalizedAbsoluteChapter).toBe(644);
    }
  });

  it("applies n+737 to 1 Samuel 1 and keeps it in canonical bounds", () => {
    expect(applyCandidateChapterTransform("n+737", 237).value?.normalizedAbsoluteChapter).toBe(974);
    expect(applyCandidateChapterTransform("n+737", 452).value?.normalizedAbsoluteChapter).toBe(1189);
    expect(applyCandidateChapterTransform("n+737", 453).value?.normalizedAbsoluteChapter).toBe(1);
  });

  it.each([0, 1190, 2.5, Number.NaN])(
    "rejects invalid source chapter %s without clamping",
    (absoluteChapterNumber) => {
      expect(
        applyCandidateChapterTransform("1176-n", absoluteChapterNumber).valid,
      ).toBe(false);
    },
  );
});
