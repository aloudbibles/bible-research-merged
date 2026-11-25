import { describe, expect, it } from "vitest";
import {
  applyCandidateChapterTransform,
  CANDIDATE_TRANSFORM_LABELS,
  parseCustomCandidateFormula,
  wrapAbsoluteChapter,
  isFixedCustomCandidateFormula,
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
    expect(parseCustomCandidateFormula("n+755")).toMatchObject({
      valid: true,
      normalized: "n+755",
    });
    expect(parseCustomCandidateFormula("n + 755")).toMatchObject({
      valid: true,
      normalized: "n+755",
    });
    expect(parseCustomCandidateFormula("+755")).toMatchObject({
      valid: true,
      normalized: "n+755",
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
    expect(isFixedCustomCandidateFormula("n+755")).toBe(true);
    expect(isFixedCustomCandidateFormula("1200-n")).toBe(true);
    expect(isFixedCustomCandidateFormula("n+755")).toBe(true);
  });
  it("preserves all exact candidate transform labels", () => {
    expect(CANDIDATE_TRANSFORM_LABELS).toHaveLength(6);
    expect(CANDIDATE_TRANSFORM_LABELS).toEqual([
      "1176-n",
      "1162-n",
      "1190-n",
      "1200-n",
      "447+n",
      CANDIDATE_TRANSFORM_LABELS[5],
    ]);
  });

  it.each([
    ["1176-n", 1175, 1175],
    ["1162-n", 1161, 1161],
    ["1190-n", 0, 1189],
    ["1200-n", 10, 10],
    ["447+n", 448, 448],
    ["755+n", 756, 756],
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
    ["447+n", 742],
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

  it("wraps 755+n near the absolute chapter boundary", () => {
    const result = applyCandidateChapterTransform("755+n", 1189);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value.normalizedAbsoluteChapter).toBe(755);
    }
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
