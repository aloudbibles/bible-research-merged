import { describe, expect, it } from "vitest";
import {
  createStructureStepResearchCache,
  resolveStructureStepResearch,
  resolveStructureStepResearchWithReader,
  structureStepResearchCacheKey,
  type StructureStepResearchInput,
  type StructureStepResearchResolver,
} from "../../../src/application/reviewedThemeChain/index.js";
import type { ReviewedThemeChainReader } from "../../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeStep,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

const revision = {
  revisionId: "revision:1",
  revisionNumber: 1,
  publicationStatus: "PUBLISHED" as const,
  sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
  sourceFileName: "reviewed.xlsx",
  sourceFileHash: "a".repeat(64),
  sourceProvider: "test",
  importerVersion: "1",
  contentHash: "b".repeat(64),
  parentRevisionId: null,
  supersedesRevisionId: null,
};

function overview(): ReviewedThemeChainOverview {
  return {
    dataset: {
      datasetId: "dataset:1",
      datasetCode: "THEME_TEST",
      title: "Test",
      currentRevision: revision,
    },
    members: [
      { memberId: "mark", memberKey: "MARK", workCode: "Mark", bookCode: "Mark", bookLabel: "Mark",
        startChapter: 1, endChapter: 16, canonicalOrder: 1 },
      { memberId: "kings", memberKey: "SECOND_KINGS", workCode: "2Kgs", bookCode: "2Kgs", bookLabel: "2 Kings",
        startChapter: 1, endChapter: 16, canonicalOrder: 2 },
    ],
    chapters: [],
    transitions: [],
  };
}

function step(
  id: string,
  startVerse: number | null,
  endVerse: number | null,
  extras: Partial<ReviewedThemeStep> = {},
): ReviewedThemeStep {
  return {
    themeStepId: id,
    rowType: "STEP",
    sourceRowType: "step",
    stepNo: 1,
    focus: `focus-${id}`,
    correspondence: "correspondence",
    strengthCode: "STRONG",
    strengthLabel: "strong",
    anomaly: null,
    interpretation: `interpretation-${id}`,
    displayOrder: 1,
    memberContent: [{
      stepMemberId: `${id}:mark`,
      memberId: "mark",
      sourceReference: startVerse === null ? "whole chapter" : `${startVerse}-${endVerse ?? startVerse}`,
      observation: "observation",
      referenceKind: startVerse === null ? "WHOLE_CHAPTER" : "VERSE_RANGE",
      anchors: [{
        anchorId: `${id}:anchor`,
        anchorOrder: 1,
        workCode: "Mark",
        bookCode: "Mark",
        startChapter: 1,
        startVerse,
        endChapter: 1,
        endVerse,
        sourceReference: "Mark",
      }],
    }],
    ...extras,
  };
}

function detail(steps: readonly ReviewedThemeStep[]): ReviewedChapterThemeDetail {
  return {
    chapterThemeId: "chapter:1",
    sequenceNo: 1,
    themeName: "theme",
    themeShortLabel: "theme",
    commonQuestion: "question",
    compactQuestion: null,
    boundaryCounterevidence: null,
    researchStatus: "FROZEN",
    memberContent: [{ memberId: "mark", chapterMemberId: "mark:1", chapterNumber: 1, summary: "summary", actionChain: null }],
    displayOrder: 1,
    sourceSheet: "sheet",
    sourceRow: 2,
    steps,
    notes: [],
    incomingTransitions: [],
    outgoingTransitions: [],
  };
}

function input(overrides: Partial<StructureStepResearchInput> = {}): StructureStepResearchInput {
  return {
    workCode: "Mark",
    bookCode: "Mark",
    chapter: 1,
    structureStepIdentity: "fingerprint:artifact:revision:step",
    structureRange: { startVerse: 5, endVerse: 7 },
    revisionId: revision.revisionId,
    paneMembers: [
      { side: "left", memberId: "mark", workCode: "Mark" },
      { side: "right", memberId: "kings", workCode: "2Kgs" },
    ],
    themeChainOverview: overview(),
    themeChainDetail: detail([]),
    ...overrides,
  };
}

describe("Structure Step Theme Chain read-model matching", () => {
  it("matches exact verse range", () => {
    const result = resolveStructureStepResearch(input({ themeChainDetail: detail([step("exact", 5, 7)]) }));
    expect(result.kind).toBe("THEME_CHAIN_MATCH");
    if (result.kind === "THEME_CHAIN_MATCH") expect(result.step.matchBasis).toBe("EXACT_VERSE_RANGE");
  });

  it("matches when the Theme Chain range contains the Structure range", () => {
    const result = resolveStructureStepResearch(input({ themeChainDetail: detail([step("contains", 4, 9)]) }));
    expect(result.kind).toBe("THEME_CHAIN_MATCH");
    if (result.kind === "THEME_CHAIN_MATCH") {
      expect(result.step.matchBasis).toBe("THEME_CHAIN_CONTAINS_STRUCTURE_RANGE");
    }
  });

  it("matches when the Structure range contains the Theme Chain range", () => {
    const result = resolveStructureStepResearch(input({
      structureRange: { startVerse: 3, endVerse: 10 },
      themeChainDetail: detail([step("contained", 5, 7)]),
    }));
    expect(result.kind).toBe("THEME_CHAIN_MATCH");
    if (result.kind === "THEME_CHAIN_MATCH") {
      expect(result.step.matchBasis).toBe("STRUCTURE_CONTAINS_THEME_CHAIN_RANGE");
    }
  });

  it("matches partial overlap and exposes its lower-priority basis", () => {
    const result = resolveStructureStepResearch(input({
      structureRange: { startVerse: 7, endVerse: 10 },
      themeChainDetail: detail([step("partial", 5, 8)]),
    }));
    expect(result.kind).toBe("THEME_CHAIN_MATCH");
    if (result.kind === "THEME_CHAIN_MATCH") expect(result.step.matchBasis).toBe("PARTIAL_VERSE_OVERLAP");
  });

  it("returns ambiguous instead of selecting equivalent candidates", () => {
    const result = resolveStructureStepResearch(input({
      themeChainDetail: detail([step("a", 5, 7), step("b", 5, 7)]),
    }));
    expect(result.kind).toBe("THEME_CHAIN_AMBIGUOUS");
    if (result.kind === "THEME_CHAIN_AMBIGUOUS") {
      expect(result.candidates.map((candidate) => candidate.themeStepId)).toEqual(["a", "b"]);
      expect(result.reason).toBe("MULTIPLE_EQUIVALENT_VERSE_RANGES");
    }
  });

  it("falls back when there is no Theme Chain chapter", () => {
    expect(resolveStructureStepResearch(input({ themeChainDetail: null })).kind).toBe("FINGERPRINT_FALLBACK");
  });

  it("falls back when a loaded chapter has no safe corresponding step", () => {
    const result = resolveStructureStepResearch(input({ themeChainDetail: detail([step("other", 20, 21)]) }));
    expect(result).toMatchObject({ kind: "FINGERPRINT_FALLBACK", reason: "NO_SAFE_THEME_CHAIN_STEP" });
  });

  it("does not decorate when left and right pane Works differ", () => {
    const result = resolveStructureStepResearch(input({
      workCode: "CUVS",
      paneMembers: [
        { side: "left", memberId: "mark", workCode: "CUVS" },
        { side: "right", memberId: "kings", workCode: "KJV" },
      ],
      themeChainDetail: detail([step("work", 5, 7)]),
    }));
    expect(result).toMatchObject({ kind: "FINGERPRINT_FALLBACK", reason: "NO_SAFE_MEMBER_MAPPING" });
  });

  it("rejects cross-chapter anchors as current-chapter decoration", () => {
    const cross = step("cross", 5, 7);
    cross.memberContent[0]!.anchors[0]!.startChapter;
    const crossed = {
      ...cross,
      memberContent: [{
        ...cross.memberContent[0]!,
        anchors: [{ ...cross.memberContent[0]!.anchors[0]!, startChapter: 1, endChapter: 2 }],
      }],
    };
    const result = resolveStructureStepResearch(input({ themeChainDetail: detail([crossed]) }));
    expect(result).toMatchObject({ kind: "FINGERPRINT_FALLBACK", reason: "CROSS_CHAPTER_ANCHOR_ONLY" });
  });

  it("distinguishes invalid input and Reader failure", () => {
    expect(resolveStructureStepResearch(input({ chapter: 0 })).kind).toBe("UNAVAILABLE");
  });

  it("returns UNAVAILABLE on Reader failure and no data", async () => {
    const failureReader: ReviewedThemeChainReader = {
      listDatasets: async () => { throw new Error("reader failed"); },
      loadOverview: async () => null,
      loadChapter: async () => null,
      listNotes: async () => [],
    };
    await expect(resolveStructureStepResearchWithReader(failureReader, {
      workCode: "Mark", bookCode: "Mark", chapter: 1,
      structureStepIdentity: "step", structureRange: { startVerse: 5, endVerse: 7 },
      paneMembers: [{ side: "left", memberId: "mark", workCode: "Mark" }],
    })).resolves.toMatchObject({ kind: "UNAVAILABLE", reason: "THEME_CHAIN_READER_FAILURE" });

    const emptyReader: ReviewedThemeChainReader = {
      listDatasets: async () => [],
      loadOverview: async () => null,
      loadChapter: async () => null,
      listNotes: async () => [],
    };
    await expect(resolveStructureStepResearchWithReader(emptyReader, {
      workCode: "Mark", bookCode: "Mark", chapter: 1,
      structureStepIdentity: "step", structureRange: { startVerse: 5, endVerse: 7 },
      paneMembers: [{ side: "left", memberId: "mark", workCode: "Mark" }],
    })).resolves.toMatchObject({ kind: "UNAVAILABLE", reason: "THEME_CHAIN_READER_NO_DATA" });
  });

  it("keys cache by complete identity and invalidates when revision changes", () => {
    const cache = createStructureStepResearchCache();
    const first = input();
    const firstKey = structureStepResearchCacheKey(first);
    const changedRevision = { ...first, revisionId: "revision:2" };
    expect(structureStepResearchCacheKey(changedRevision)).not.toBe(firstKey);
    cache.resolve(first);
    expect(cache.size).toBe(1);
    cache.resolve(first);
    expect(cache.size).toBe(1);
    cache.resolve(changedRevision);
    expect(cache.size).toBe(2);
  });

  it("returns no safe member mapping when a step member belongs to an inconsistent Work", () => {
    const inconsistent = step("bad", 5, 7, {});
    inconsistent.memberContent[0]!.stepMemberId;
    const result = resolveStructureStepResearch(input({
      workCode: "Mark",
      paneMembers: [{ side: "left", memberId: "mark", workCode: "KJV" }],
      themeChainDetail: detail([inconsistent]),
    }));
    expect(result.kind).toBe("FINGERPRINT_FALLBACK");
  });
});
