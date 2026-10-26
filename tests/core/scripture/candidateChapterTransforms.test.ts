import { describe, expect, it } from "vitest";
import {
  applyCandidateChapterTransform,
  CANDIDATE_TRANSFORM_LABELS,
} from "../../../src/core/scripture/candidateChapterTransforms.js";

describe("candidate chapter transforms", () => {
  it("preserves all exact candidate transform labels", () => {
    expect(CANDIDATE_TRANSFORM_LABELS).toEqual([
      "1176-n",
      "1162-n",
      "1190-n",
      "1200-n",
      "447+n",
    ]);
  });

  it.each([
    ["1176-n", 1175, 1175],
    ["1162-n", 1161, 1161],
    ["1190-n", 0, 1189],
    ["1200-n", 10, 10],
    ["447+n", 448, 448],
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

  it.each([0, 1190, 2.5, Number.NaN])(
    "rejects invalid source chapter %s without clamping",
    (absoluteChapterNumber) => {
      expect(
        applyCandidateChapterTransform("1176-n", absoluteChapterNumber).valid,
      ).toBe(false);
    },
  );
});
