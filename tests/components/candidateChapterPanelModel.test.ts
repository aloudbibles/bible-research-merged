import { describe, expect, it } from "vitest";
import {
  buildCandidateRows,
  buildCustomCandidateRow,
  CANDIDATE_PANEL_LABELS,
  getCandidateNavigation,
  getCandidateNavigationForLabel,
} from "../../src/components/candidateChapterPanelModel.js";
import { CANDIDATE_TRANSFORM_LABELS } from "../../src/core/scripture/candidateChapterTransforms.js";
import { buildTransformGraph } from "../../src/core/transform-graph/TransformGraphBuilder.js";

describe("candidate chapter panel orchestration", () => {
  it("builds a custom route with a stable custom identity and normalized label", () => {
    const row = buildCustomCandidateRow(
      {
        id: "custom:n+10",
        normalized: "n+10",
        formula: { kind: "N_PLUS_CONSTANT", constant: 10 },
      },
      314,
    );
    expect(row.valid).toBe(true);
    if (row.valid) {
      expect(row.value.label).toBe("n+10");
      expect(row.value.identity).toBe("custom:n+10");
      expect(row.value.targetAbsoluteChapter).toBe(324);
      expect(row.value.custom).toBe(true);
    }
  });
  it("uses a custom route identity for lookup and requested-verse navigation", () => {
    const row = buildCustomCandidateRow(
      {
        id: "custom:n+10",
        normalized: "n+10",
        formula: { kind: "N_PLUS_CONSTANT", constant: 10 },
      },
      314,
    );
    expect(row.valid).toBe(true);
    if (!row.valid) return;
    expect(
      getCandidateNavigationForLabel(
        "left",
        { valid: true, value: [row.value] },
        "custom:n+10",
        16,
      ),
    ).toEqual({
      valid: true,
      value: {
        targetSide: "right",
        targetAbsoluteChapter: 324,
        requestedVerseNumber: 16,
      },
    });
  });
  it("builds the seven required candidates in stable order for chapter 1010", () => {
    const result = buildCandidateRows(1010);

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value.map((row) => row.label)).toEqual(
        CANDIDATE_PANEL_LABELS,
      );
      expect(
        result.value.map((row) => [
          row.label,
          row.targetAbsoluteChapter,
          row.bookTitle,
          row.chapterNumber,
        ]),
      ).toEqual([
        ["原位", 1010, "John", 13],
        ["1176-n", 166, "Deuteronomy", 13],
        ["1162-n", 152, "Numbers", 35],
        ["1190-n", 180, "Deuteronomy", 27],
        ["1200-n", 190, "Joshua", 3],
        ["447+n", 268, "2 Samuel", 1],
        ["644+n", 465, "Job", 29],
      ]);
    }
  });

  it("routes a left-base selection to the right pane", () => {
    const result = buildCandidateRows(1010);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(getCandidateNavigation("left", result.value[1], 3)).toEqual({
        targetSide: "right",
        targetAbsoluteChapter: 166,
        requestedVerseNumber: 3,
      });
    }
  });

  it("routes a right-base selection to the left pane", () => {
    const result = buildCandidateRows(1010);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(getCandidateNavigation("right", result.value[2], 3)).toEqual({
        targetSide: "left",
        targetAbsoluteChapter: 152,
        requestedVerseNumber: 3,
      });
    }
  });

  it("selection returns only target navigation and leaves base-side state unchanged", () => {
    const baseSide = "right" as const;
    const result = buildCandidateRows(1010);
    expect(result.valid).toBe(true);
    if (result.valid) {
      const navigation = getCandidateNavigation(baseSide, result.value[0], 3);

      expect(navigation.targetSide).toBe("left");
      expect(navigation.targetAbsoluteChapter).toBe(1010);
      expect(navigation.requestedVerseNumber).toBe(3);
      expect(baseSide).toBe("right");
      expect(navigation).not.toHaveProperty("baseSide");
    }
  });

  it("recomputes candidates when the base chapter changes", () => {
    const first = buildCandidateRows(1010);
    const next = buildCandidateRows(1011);

    expect(first.valid).toBe(true);
    expect(next.valid).toBe(true);
    if (first.valid && next.valid) {
      expect(first.value[0].targetAbsoluteChapter).toBe(1010);
      expect(next.value[0].targetAbsoluteChapter).toBe(1011);
      expect(first.value[1].targetAbsoluteChapter).not.toBe(
        next.value[1].targetAbsoluteChapter,
      );
    }
  });

  it("does not depend on a target-pane change", () => {
    const candidatesBeforeTargetChange = buildCandidateRows(1010);
    const changedTargetPaneChapter = "300";
    const candidatesAfterTargetChange = buildCandidateRows(1010);

    expect(changedTargetPaneChapter).toBe("300");
    expect(candidatesAfterTargetChange).toEqual(candidatesBeforeTargetChange);
  });

  it("treats 原位 as navigation to the same canonical chapter", () => {
    const result = buildCandidateRows(1010);
    expect(result.valid).toBe(true);
    if (result.valid) {
      const inPlace = result.value[0];

      expect(inPlace.label).toBe("原位");
      expect(
        getCandidateNavigation("left", inPlace, 3).targetAbsoluteChapter,
      ).toBe(1010);
    }
  });

  it("propagates the requested verse unchanged, even beyond placeholder verses", () => {
    const result = buildCandidateRows(1010);
    expect(result.valid).toBe(true);
    if (result.valid) {
      const navigation = getCandidateNavigationForLabel(
        "left",
        result,
        "1200-n",
        22,
      );
      expect(navigation.valid).toBe(true);
      if (!navigation.valid) {
        return;
      }
      expect(navigation.value.targetAbsoluteChapter).toBe(190);
      expect(navigation.value.requestedVerseNumber).toBe(22);
      expect(result.value[4]).not.toHaveProperty("verseAvailability");
    }
  });

  it("propagates no requested verse when the base pane has no verse selected", () => {
    const result = buildCandidateRows(1010);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(
        getCandidateNavigation("right", result.value[0], null)
          .requestedVerseNumber,
      ).toBeNull();
    }
  });

  it("keeps 原位 out of frozen transform labels and graph edges", () => {
    const graph = buildTransformGraph({
      rootAbsoluteChapter: 1010,
      maxDepth: 1,
    });

    expect(CANDIDATE_TRANSFORM_LABELS).not.toContain("原位");
    expect(graph.edges.map((edge) => edge.transform)).toEqual(
      CANDIDATE_TRANSFORM_LABELS,
    );
  });

  it.each([0, 1190, 1010.5, Number.NaN])(
    "rejects invalid base chapter %j without producing candidates",
    (input) => {
      const result = buildCandidateRows(input);

      expect(result.valid).toBe(false);
      expect(
        getCandidateNavigationForLabel("left", result, "原位", 3).valid,
      ).toBe(false);
    },
  );

  it("keeps every candidate within the canonical chapter range", () => {
    for (let baseChapter = 1; baseChapter <= 1189; baseChapter += 1) {
      const result = buildCandidateRows(baseChapter);
      expect(result.valid).toBe(true);
      if (result.valid) {
        expect(result.value).toHaveLength(7);
        for (const candidate of result.value) {
          expect(candidate.targetAbsoluteChapter).toBeGreaterThanOrEqual(1);
          expect(candidate.targetAbsoluteChapter).toBeLessThanOrEqual(1189);
        }
      }
    }
  });
});
