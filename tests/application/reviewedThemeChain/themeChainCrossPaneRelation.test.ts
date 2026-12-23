import { describe, expect, it } from "vitest";
import {
  resolveCrossPaneRelation,
  type CrossPaneRelationPaneIdentity,
} from "../../../src/application/reviewedThemeChain/themeChainCrossPaneRelation.js";
import type {
  ReviewedThemeChainOverview,
  ReviewedThemeStep,
  ReviewedThemeAnchor,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ThemeChainMatchedStep } from "../../../src/application/reviewedThemeChain/resolveStructureStepResearch.js";

const revision = {
  revisionId: "revision-1",
  revisionNumber: 1,
  publicationStatus: "PUBLISHED" as const,
  sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
  sourceFileName: "theme.xlsx",
  sourceFileHash: "a",
  sourceProvider: "test",
  importerVersion: "1",
  contentHash: "b",
  parentRevisionId: null,
  supersedesRevisionId: null,
};

function overview(): ReviewedThemeChainOverview {
  return {
    dataset: {
      datasetId: "dataset",
      datasetCode: "TEST",
      title: "Test",
      currentRevision: revision,
    },
    members: [
      { memberId: "gen", memberKey: "GENESIS", workCode: "CUVS", bookCode: "Gen", bookLabel: "Genesis", startChapter: 1, endChapter: 50, canonicalOrder: 1 },
      { memberId: "john", memberKey: "JOHN", workCode: "KJV", bookCode: "John", bookLabel: "John", startChapter: 1, endChapter: 21, canonicalOrder: 2 },
    ],
    chapters: [],
    transitions: [],
  };
}

function anchor(id: string, memberId: string, workCode: string | null, bookCode: string, chapter: number, start: number, end: number): ReviewedThemeAnchor {
  return {
    anchorId: id,
    anchorOrder: 1,
    workCode,
    bookCode,
    startChapter: chapter,
    endChapter: chapter,
    startVerse: start,
    endVerse: end,
    sourceReference: `${bookCode} ${chapter}:${start}-${end}`,
  };
}

function matched(memberAnchors: ThemeChainMatchedStep["memberAnchors"]): ThemeChainMatchedStep {
  return {
    themeStepId: "theme-step",
    stepNo: 3,
    rowType: "STEP",
    focus: "focus",
    correspondence: "correspondence",
    strengthLabel: "strong",
    interpretation: "interpretation",
    memberAnchors,
    incomingTransitions: [],
    outgoingTransitions: [],
    matchBasis: "EXACT_VERSE_RANGE",
    revision,
  };
}

function pane(side: "left" | "right", workCode: string, bookCode: string, chapter: number, memberId: string): CrossPaneRelationPaneIdentity {
  return { side, workCode, bookCode, chapter, memberId };
}

describe("Theme Chain cross-pane relation", () => {
  it("returns one safe relation across CUVS and KJV", () => {
    const step = matched([
      { side: "left", memberId: "gen", memberKey: "GENESIS", workCode: "CUVS", bookCode: "Gen",
        anchors: [anchor("gen-a", "gen", "CUVS", "Gen", 1, 1, 3)] },
      { side: "right", memberId: "john", memberKey: "JOHN", workCode: "KJV", bookCode: "John",
        anchors: [anchor("john-a", "john", "KJV", "John", 1, 4, 6)] },
    ]);
    const resolution = resolveCrossPaneRelation({
      revisionId: revision.revisionId,
      sourceStepKey: "step:1",
      sourceSide: "left",
      sourceMemberId: "gen",
      sourcePane: pane("left", "CUVS", "Gen", 1, "gen"),
      targetPane: pane("right", "KJV", "John", 1, "john"),
      overview: overview(),
      matchStep: step,
    });
    expect(resolution.kind).toBe("UNIQUE_OPEN");
  });

  it("requires a current target chapter match", () => {
    const step = matched([
      { side: "left", memberId: "gen", memberKey: "GENESIS", workCode: "CUVS", bookCode: "Gen",
        anchors: [anchor("gen-a", "gen", "CUVS", "Gen", 1, 1, 3)] },
      { side: "right", memberId: "john", memberKey: "JOHN", workCode: "KJV", bookCode: "John",
        anchors: [anchor("john-a", "john", "KJV", "John", 2, 4, 6)] },
    ]);
    const resolution = resolveCrossPaneRelation({
      revisionId: revision.revisionId,
      sourceStepKey: "step:1",
      sourceSide: "left",
      sourceMemberId: "gen",
      sourcePane: pane("left", "CUVS", "Gen", 1, "gen"),
      targetPane: pane("right", "KJV", "John", 1, "john"),
      overview: overview(),
      matchStep: step,
    });
    expect(resolution.kind).toBe("CHAPTER_NOT_OPEN");
  });

  it("does not select a first candidate automatically", () => {
    const step = matched([
      { side: "left", memberId: "gen", memberKey: "GENESIS", workCode: "CUVS", bookCode: "Gen",
        anchors: [anchor("gen-a", "gen", "CUVS", "Gen", 1, 1, 3)] },
      { side: "right", memberId: "john", memberKey: "JOHN", workCode: "KJV", bookCode: "John",
        anchors: [
          anchor("john-a", "john", "KJV", "John", 1, 4, 6),
          anchor("john-b", "john", "KJV", "John", 1, 8, 9),
        ] },
    ]);
    const resolution = resolveCrossPaneRelation({
      revisionId: revision.revisionId,
      sourceStepKey: "step:1",
      sourceSide: "left",
      sourceMemberId: "gen",
      sourcePane: pane("left", "CUVS", "Gen", 1, "gen"),
      targetPane: pane("right", "KJV", "John", 1, "john"),
      overview: overview(),
      matchStep: step,
    });
    expect(resolution.kind).toBe("MULTIPLE_CANDIDATES");
  });

  it("rejects revision and member identity changes", () => {
    const step = matched([
      { side: "left", memberId: "gen", memberKey: "GENESIS", workCode: "CUVS", bookCode: "Gen",
        anchors: [anchor("gen-a", "gen", "CUVS", "Gen", 1, 1, 3)] },
      { side: "right", memberId: "john", memberKey: "JOHN", workCode: "KJV", bookCode: "John",
        anchors: [anchor("john-a", "john", "KJV", "John", 1, 4, 6)] },
    ]);
    expect(resolveCrossPaneRelation({
      revisionId: "revision-old",
      sourceStepKey: "step:1",
      sourceSide: "left",
      sourceMemberId: "gen",
      sourcePane: pane("left", "CUVS", "Gen", 1, "gen"),
      targetPane: pane("right", "KJV", "John", 1, "john"),
      overview: overview(),
      matchStep: step,
    }).kind).toBe("REVISION_CHANGED");
    expect(resolveCrossPaneRelation({
      revisionId: revision.revisionId,
      sourceStepKey: "step:1",
      sourceSide: "left",
      sourceMemberId: "invalid",
      sourcePane: pane("left", "CUVS", "Gen", 1, "invalid"),
      targetPane: pane("right", "KJV", "John", 1, "john"),
      overview: overview(),
      matchStep: step,
    }).kind).toBe("INVALID_MEMBER_IDENTITY");
  });
});
