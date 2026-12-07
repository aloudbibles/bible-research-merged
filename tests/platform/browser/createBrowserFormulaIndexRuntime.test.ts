import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FormulaIndexFormulaNotFoundError,
  FormulaIndexInvalidDataError,
  FormulaIndexReadError,
} from "../../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import {
  createBrowserFormulaIndexRuntime,
  reviewedStepObservation,
} from "../../../src/platform/browser/createBrowserFormulaIndexRuntime.js";
import type { ReviewedThemeChainReader } from "../../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type { ReviewedThemeStep } from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

const manifestUrl = "test://formula-manifest";
const payloadUrl = "test://formula-payload";
const chapterPairManifestUrl = "test://chapter-pair-manifest";
const chapterPairPayloadUrl = "test://chapter-pair-payload";
const allFilter = {
  query: "",
  publicationStatus: "all" as const,
  completeness: "all" as const,
};

function exactAssets() {
  return {
    manifestUrl,
    payloadUrl,
    chapterPairManifestUrl,
    chapterPairPayloadUrl,
  };
}

function bodyBytes(raw: string | Uint8Array): Uint8Array {
  return typeof raw === "string"
    ? new TextEncoder().encode(raw)
    : raw;
}

function mockAssetResponses(
  manifestText: string,
  payloadText: string | Uint8Array,
) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url === manifestUrl) {
      return new Response(manifestText, { status: 200 });
    }
    if (url === payloadUrl) {
      return new Response(bodyBytes(payloadText), { status: 200 });
    }
    if (url === chapterPairManifestUrl) {
      return new Response(readFileSync(
        "assets/formula-theme-chain/v1/brm-n644-chapter-pair-evaluation-v1.manifest.json",
        "utf8",
      ), { status: 200 });
    }
    if (url === chapterPairPayloadUrl) {
      return new Response(readFileSync(
        "assets/formula-theme-chain/v1/brm-n644-chapter-pair-evaluation-v1.json",
      ), { status: 200 });
    }
    return new Response(null, { status: 404 });
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browser Formula Index runtime", () => {
  it("loads the exact published Formula-only asset in authored order", async () => {
    const manifest = readFileSync(
      "assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json",
      "utf8",
    );
    const payload = readFileSync(
      "assets/formula-theme-chain/v1/brm-formula-index-v1.json",
    );
    mockAssetResponses(manifest, payload);

    const runtime = createBrowserFormulaIndexRuntime(exactAssets());
    const formulas = await runtime.capability.listFormulas(allFilter);

    expect(runtime.getState()).toBe("READY");
    expect(formulas.map((formula) => formula.expression)).toEqual([
      "1176-n",
      "1162-n",
      "1190-n",
      "1200-n",
      "n+447",
      "n-447",
      "n+644",
      "n+737",
    ]);
    expect(formulas).toHaveLength(8);
    for (const formula of formulas) {
      expect(formula.projectIds).toEqual([]);
      expect(Object.isFrozen(formula)).toBe(true);
      expect(Object.isFrozen(formula.projectIds)).toBe(true);
    }

    for (const formula of formulas) {
      await expect(runtime.capability.listProjects(formula.id)).resolves.toEqual([]);
    }
    await expect(runtime.capability.listProjects("unknown-formula"))
      .rejects.toBeInstanceOf(FormulaIndexFormulaNotFoundError);
    await expect(runtime.capability.getPublishedRevision("unknown-project"))
      .rejects.toBeInstanceOf(Error);
  });

  it("returns detached immutable Formula records", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(manifest, payload);
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    const first = await runtime.capability.listFormulas(allFilter);
    const second = await runtime.capability.listFormulas(allFilter);
    expect(first).toBe(second);

    const mutable = first[0] as unknown as { title: string; projectIds: string[] };
    expect(() => {
      mutable.title = "changed";
      mutable.projectIds.push("fake");
    }).toThrow();
  });

  it("fails closed on payload hash mismatch", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(manifest, new Uint8Array([...payload, 32]));
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
    expect(runtime.getState()).toBe("FAILED");
  });

  it("fails closed on manifest assetId mismatch", async () => {
    const manifestObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8"));
    manifestObject.assetId = "wrong-asset";
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(JSON.stringify(manifestObject), payload);
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on manifest count mismatch", async () => {
    const manifestObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8"));
    manifestObject.formulaCount = 7;
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(JSON.stringify(manifestObject), payload);
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());

    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on unsupported manifest and payload schema", async () => {
    const manifestObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8"));
    manifestObject.schemaVersion = 2;
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(JSON.stringify(manifestObject), payload);
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const payloadObject = JSON.parse(payload.toString("utf8"));
    payloadObject.schemaVersion = 2;
    const validManifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    mockAssetResponses(validManifest, JSON.stringify(payloadObject));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on malformed manifest and malformed payload", async () => {
    mockAssetResponses("{", readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json"));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    mockAssetResponses(manifest, "{");
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("fails closed on Core-invalid Formula and payload assetId mismatch", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payloadObject = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json", "utf8"));
    payloadObject.formulas[0].title = "";
    mockAssetResponses(manifest, JSON.stringify(payloadObject));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const validManifestObject = JSON.parse(manifest);
    const mismatchedPayload = JSON.parse(readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json", "utf8"));
    mismatchedPayload.assetId = "wrong-payload";
    mockAssetResponses(manifest, JSON.stringify(mismatchedPayload));
    await expect(createBrowserFormulaIndexRuntime(exactAssets()).capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
    expect(validManifestObject.assetId).toBe("brm-formula-discovery-register-v1");
  });

  it("loads the authorized n+644 pair and derives its bounded summary from the reviewed source", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(manifest, payload);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(async () => ({
        dataset: {
          datasetId: "dataset:mark-2kings-1-16",
          datasetCode: "MARK_2KINGS_01_16",
          title: "Mark 2 Kings",
          currentRevision: {
            revisionId: "revision:mark-2kings-1-16:3",
            revisionNumber: 3,
            publicationStatus: "PUBLISHED",
            sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
            sourceFileName: "source.xlsx",
            sourceFileHash: "a".repeat(64),
            sourceProvider: "AloudBibles",
            importerVersion: "3",
            contentHash: "b".repeat(64),
            parentRevisionId: "revision:mark-2kings-1-16:2",
            supersedesRevisionId: "revision:mark-2kings-1-16:2",
          },
        },
        members: [],
        chapters: [{
          chapterThemeId: "chapter-one",
          sequenceNo: 1,
          themeName: "神的主权",
          themeShortLabel: "神的主权",
          commonQuestion: "最终谁说了算？",
          compactQuestion: null,
          boundaryCounterevidence: null,
          researchStatus: "STRONG_CANDIDATE",
          memberContent: [],
        }],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => ({
        chapterThemeId: "chapter-one",
        sequenceNo: 1,
        themeName: "神的主权",
        themeShortLabel: "神的主权",
        commonQuestion: "最终谁说了算？",
        compactQuestion: null,
        boundaryCounterevidence: null,
        researchStatus: "STRONG_CANDIDATE",
        memberContent: [],
        displayOrder: 1,
        sourceSheet: "01_第1章",
        sourceRow: 2,
        steps: Array.from({ length: 7 }, (_, index) => ({
          themeStepId: `step-${index + 1}`,
          rowType: "STEP",
          sourceRowType: "Step",
          stepNo: index + 1,
          focus: `共同主题 ${index + 1}`,
          correspondence: "Source correspondence",
          strengthCode: "STRONG",
          strengthLabel: "强",
          anomaly: null,
          interpretation: null,
          displayOrder: index + 1,
          memberContent: [],
        })),
        notes: [],
        incomingTransitions: [],
        outgoingTransitions: [],
      })),
      listNotes: vi.fn(async () => []),
    };

    const runtime = createBrowserFormulaIndexRuntime(exactAssets(), reader);
    const pairs = await runtime.chapterPairCapability.listEvaluations(
      "formula-translation-n-plus-644",
    );
    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toMatchObject({
      id: "n644-2-kings-1-mark-1",
      left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 314 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision:mark-2kings-1-16:3",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      sharedThemeCount: 7,
    });
    await expect(runtime.chapterPairCapability.getCoverageSummary(
      "formula-translation-n-plus-644",
    )).resolves.toEqual({
      registeredPairs: 1,
      evaluatedPairs: 1,
      effectivePairs: 1,
      partialPairs: 0,
      noLinkObservedPairs: 0,
      unexaminedPairs: 0,
      contestedPairs: 0,
    });
  });

  it("binds n+737 to Luke / 1 Samuel by stable datasetId", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(manifest, payload);
    const overview = {
      dataset: {
        datasetId: "dataset:luke-1samuel-1-21",
        datasetCode: "LUKE_1SAMUEL_01_21",
        title: "Luke 1–21 and 1 Samuel 1–21 Reviewed Theme Chain",
        currentRevision: {
          revisionId: "revision:luke-1samuel-1-21:1",
          revisionNumber: 1,
          publicationStatus: "PUBLISHED" as const,
          sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
          sourceFileName: "LUKE_1SAMUEL_01_21_RESEARCH_BATCH_SET_V1",
          sourceFileHash: "a".repeat(64),
          sourceProvider: "AloudBibles",
          importerVersion: "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1",
          contentHash: "b".repeat(64),
          parentRevisionId: null,
          supersedesRevisionId: null,
        },
      },
      members: [
        { memberId: "luke", memberKey: "Luke", workCode: "CUVS", bookCode: "Luke", bookLabel: "Luke", startChapter: 1, endChapter: 21, canonicalOrder: 1 },
        { memberId: "samuel", memberKey: "1 Samuel", workCode: "CUVS", bookCode: "1Sam", bookLabel: "1 Samuel", startChapter: 1, endChapter: 21, canonicalOrder: 2 },
      ],
      chapters: [{
        chapterThemeId: "chapter-1",
        sequenceNo: 1,
        themeName: "Luke / 1 Samuel Chapter 1",
        themeShortLabel: "Chapter 1",
        commonQuestion: "共同主题",
        compactQuestion: null,
        boundaryCounterevidence: null,
        researchStatus: "STRONG_CANDIDATE" as const,
        researchConfidence: "HIGH" as const,
        memberContent: [
          { memberId: "luke", chapterMemberId: "luke-1", chapterNumber: 1, summary: "Luke 1", actionChain: null },
          { memberId: "samuel", chapterMemberId: "samuel-1", chapterNumber: 1, summary: "1 Samuel 1", actionChain: null },
        ],
      }],
      transitions: [],
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [overview.dataset]),
      loadOverview: vi.fn(async (datasetId: string) =>
        datasetId === "dataset:luke-1samuel-1-21" ? overview : null
      ),
      loadChapter: vi.fn(async (_datasetId: string, sequenceNo: number) =>
        sequenceNo === 1 ? {
          ...overview.chapters[0],
          displayOrder: 1,
          sourceSheet: "Luke-1Samuel",
          sourceRow: 2,
          steps: [],
          notes: [],
          incomingTransitions: [],
          outgoingTransitions: [],
        } : null
      ),
      listNotes: vi.fn(async () => []),
    };

    const runtime = createBrowserFormulaIndexRuntime(exactAssets(), reader);
    const projects = await runtime.capability.listProjects(
      "formula-translation-n-plus-737",
    );
    expect(projects).toHaveLength(1);
    expect(projects[0]).toMatchObject({
      id: "dataset:luke-1samuel-1-21",
      formulaId: "formula-translation-n-plus-737",
      title: "Luke 1–21 and 1 Samuel 1–21 Reviewed Theme Chain",
      currentRevisionId: "revision:luke-1samuel-1-21:1",
      publicationStatus: "published-partial",
    });
    const revision = await runtime.capability.getPublishedRevision(
      "dataset:luke-1samuel-1-21",
    );
    expect(revision).toMatchObject({
      id: "revision:luke-1samuel-1-21:1",
      projectId: "dataset:luke-1samuel-1-21",
      revisionNumber: 1,
      sourceKind: "REVIEWED_THEME_CHAIN",
      reviewedThemeDatasetId: "dataset:luke-1samuel-1-21",
    });
    expect(revision?.detail.nodes).toHaveLength(1);
  });

  it("adapts 21 chapters, 20 transitions, real ranges and counterevidence without 1:1 node references", async () => {
    const manifest = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.manifest.json", "utf8");
    const payload = readFileSync("assets/formula-theme-chain/v1/brm-formula-index-v1.json");
    mockAssetResponses(manifest, payload);
    const memberLuke = {
      memberId: "luke", memberKey: "Luke", workCode: "CUVS", bookCode: "Luke",
      bookLabel: "Luke", startChapter: 1, endChapter: 21, canonicalOrder: 1,
    };
    const memberSamuel = {
      memberId: "samuel", memberKey: "1 Samuel", workCode: "CUVS", bookCode: "1Sam",
      bookLabel: "1 Samuel", startChapter: 1, endChapter: 21, canonicalOrder: 2,
    };
    const chapters = Array.from({ length: 21 }, (_, index) => ({
      chapterThemeId: `chapter-${index + 1}`,
      sequenceNo: index + 1,
      themeName: `Chapter ${index + 1}`,
      themeShortLabel: `C${index + 1}`,
      commonQuestion: `Question ${index + 1}`,
      compactQuestion: null,
      boundaryCounterevidence: index === 4 ? "Boundary counterevidence" : null,
      researchStatus: "STRONG_CANDIDATE" as const,
      researchConfidence: "HIGH" as const,
      memberContent: [],
    }));
    const transitions = Array.from({ length: 20 }, (_, index) => ({
      transitionId: `transition-${index + 1}-${index + 2}`,
      fromChapterThemeId: `chapter-${index + 1}`,
      toChapterThemeId: `chapter-${index + 2}`,
      fromSequenceNo: index + 1,
      toSequenceNo: index + 2,
      transitionLabel: `Transition ${index + 1} → ${index + 2}`,
      explanation: `Explanation ${index + 1} → ${index + 2}`,
      strengthLabel: "候选",
    }));
    const overview = {
      dataset: {
        datasetId: "dataset:luke-1samuel-1-21",
        datasetCode: "LUKE_1SAMUEL_01_21",
        title: "Luke / 1 Samuel",
        currentRevision: {
          revisionId: "revision:luke-1samuel-1-21:1",
          revisionNumber: 1,
          publicationStatus: "PUBLISHED" as const,
          sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
          sourceFileName: "LUKE",
          sourceFileHash: "a".repeat(64),
          sourceProvider: "AloudBibles",
          importerVersion: "V1",
          contentHash: "b".repeat(64),
          parentRevisionId: null,
          supersedesRevisionId: null,
        },
      },
      members: [memberLuke, memberSamuel],
      chapters,
      transitions,
    };
    const makeDetail = (sequenceNo: number) => ({
      ...chapters[sequenceNo - 1],
      displayOrder: sequenceNo,
      sourceSheet: "source",
      sourceRow: sequenceNo,
      memberContent: [
        { memberId: "luke", chapterMemberId: "luke-member", chapterNumber: sequenceNo, summary: "Luke", actionChain: null },
        { memberId: "samuel", chapterMemberId: "samuel-member", chapterNumber: sequenceNo, summary: "Samuel", actionChain: null },
      ],
      steps: sequenceNo === 1 ? [
        {
          themeStepId: "verse-range",
          rowType: "STEP",
          sourceRowType: "STEP",
          stepNo: 1,
          focus: "Verse range",
          correspondence: "Range correspondence",
          strengthCode: "STRONG",
          strengthLabel: null,
          evidenceStrength: "STRONG",
          supportAssessment: "SUPPORTED",
          anomaly: null,
          interpretation: null,
          displayOrder: 1,
          memberContent: [
            { stepMemberId: "samuel-range", memberId: "samuel", sourceReference: "1Sam1:1-8", observation: "Samuel", referenceKind: "VERSE_RANGE", anchors: [
              { anchorId: "samuel-anchor", anchorOrder: 1, workCode: "CUVS", bookCode: "1Sam", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 8, sourceReference: "1Sam1:1-8" },
            ] },
            { stepMemberId: "luke-range", memberId: "luke", sourceReference: "Luke1:5-7", observation: "Luke", referenceKind: "VERSE_RANGE", anchors: [
              { anchorId: "luke-anchor", anchorOrder: 1, workCode: "CUVS", bookCode: "Luke", startChapter: 1, startVerse: 5, endChapter: 1, endVerse: 7, sourceReference: "Luke1:5-7" },
            ] },
          ],
        },
        {
          themeStepId: "multi-range",
          rowType: "STEP",
          sourceRowType: "STEP",
          stepNo: 2,
          focus: "Multi range",
          correspondence: "Multiple ranges",
          strengthCode: "STRONG",
          strengthLabel: null,
          evidenceStrength: "MODERATE",
          supportAssessment: "PARTIAL_SUPPORT",
          anomaly: null,
          interpretation: "Partial",
          displayOrder: 2,
          memberContent: [
            { stepMemberId: "luke-multi", memberId: "luke", sourceReference: "Luke1:26-45;57-66", observation: "Luke", referenceKind: "MULTI_RANGE", anchors: [
              { anchorId: "luke-a", anchorOrder: 1, workCode: "CUVS", bookCode: "Luke", startChapter: 1, startVerse: 26, endChapter: 1, endVerse: 45, sourceReference: "Luke1:26-45" },
              { anchorId: "luke-b", anchorOrder: 2, workCode: "CUVS", bookCode: "Luke", startChapter: 1, startVerse: 57, endChapter: 1, endVerse: 66, sourceReference: "Luke1:57-66" },
            ] },
            { stepMemberId: "samuel-multi", memberId: "samuel", sourceReference: "1Sam1:19-20", observation: "Samuel", referenceKind: "VERSE_RANGE", anchors: [
              { anchorId: "samuel-b", anchorOrder: 1, workCode: "CUVS", bookCode: "1Sam", startChapter: 1, startVerse: 19, endChapter: 1, endVerse: 20, sourceReference: "1Sam1:19-20" },
            ] },
          ],
        },
        {
          themeStepId: "counter",
          rowType: "COUNTEREVIDENCE",
          sourceRowType: "COUNTEREVIDENCE",
          stepNo: null,
          focus: "Counter",
          correspondence: "Counter correspondence",
          strengthCode: "STRONG",
          strengthLabel: null,
          evidenceStrength: "STRONG",
          supportAssessment: "PARTIAL_SUPPORT",
          anomaly: "Counter",
          interpretation: "Limitation",
          displayOrder: 3,
          memberContent: [
            { stepMemberId: "counter-luke", memberId: "luke", sourceReference: "Luke1:67-80", observation: "Counter Luke", referenceKind: "VERSE_RANGE", anchors: [
              { anchorId: "counter-luke-a", anchorOrder: 1, workCode: "CUVS", bookCode: "Luke", startChapter: 1, startVerse: 67, endChapter: 1, endVerse: 80, sourceReference: "Luke1:67-80" },
            ] },
          ],
        },
      ] : [],
      notes: sequenceNo === 1 ? [
        { noteId: "note-1", chapterThemeId: "chapter-1", noteType: "LIMITATION", title: "Limit", content: "Limit note", displayOrder: 1 },
      ] : [],
      incomingTransitions: [],
      outgoingTransitions: [],
    });
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [overview.dataset]),
      loadOverview: vi.fn(async (datasetId: string) =>
        datasetId === "dataset:luke-1samuel-1-21" ? overview : null
      ),
      loadChapter: vi.fn(async (datasetId: string, sequenceNo: number) =>
        datasetId === "dataset:luke-1samuel-1-21" ? makeDetail(sequenceNo) : null
      ),
      listNotes: vi.fn(async () => []),
    };
    const runtime = createBrowserFormulaIndexRuntime(exactAssets(), reader);
    await expect(runtime.capability.listProjects(
      "formula-translation-n-plus-737",
    )).resolves.toHaveLength(1);
    const revision = await runtime.capability.getPublishedRevision("dataset:luke-1samuel-1-21");
    expect(revision?.detail.nodes).toHaveLength(21);
    expect(revision?.detail.nodes[5]?.reviewedThemeChain?.transitionLabel).toBe("Transition 5 → 6");
    expect(revision?.detail.nodes[10]?.reviewedThemeChain?.transitionLabel).toBe("Transition 10 → 11");
    expect(revision?.detail.nodes[15]?.reviewedThemeChain?.transitionLabel).toBe("Transition 15 → 16");
    expect(revision?.detail.nodes[0]?.references).toEqual(expect.arrayContaining([
      expect.objectContaining({ workCode: "CUVS", chapterNumber: 1, verseStart: 5, verseEnd: 7 }),
      expect.objectContaining({ workCode: "CUVS", chapterNumber: 1, verseStart: 26, verseEnd: 45 }),
      expect.objectContaining({ workCode: "CUVS", chapterNumber: 1, verseStart: 57, verseEnd: 66 }),
    ]));
    expect(revision?.detail.nodes[0]?.references.every((reference) =>
      !(reference.verseStart === 1 && reference.verseEnd === 1),
    )).toBe(true);
    expect(revision?.detail.branches.some((branch) => branch.kind === "counterevidence")).toBe(true);
    expect(revision?.detail.nodes[0]?.reviewedThemeChain?.notes[0]?.title).toBe("Limit");
  });

  it("fails closed with explicit read failure for unavailable assets", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());
    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexReadError);
  });
});

describe("reviewedStepObservation", () => {
  const baseStep: ReviewedThemeStep = {
    themeStepId: "step-observation",
    rowType: "STEP",
    sourceRowType: "STEP",
    stepNo: 1,
    focus: "焦点回退",
    correspondence: null,
    strengthCode: "STRONG",
    strengthLabel: "Strong",
    evidenceStrength: "STRONG",
    supportAssessment: "SUPPORTED",
    anomaly: null,
    interpretation: null,
    displayOrder: 1,
    memberContent: [],
  };

  it("falls back through non-empty member observations to focus", () => {
    expect(reviewedStepObservation({
      ...baseStep,
      correspondence: " ",
      memberContent: [{
        stepMemberId: "member-content",
        memberId: "member",
        sourceReference: null,
        observation: " ",
        referenceKind: "NONE",
        anchors: [],
      }],
    })).toBe("焦点回退");

    expect(reviewedStepObservation({
      ...baseStep,
      correspondence: " ",
      memberContent: [{
        stepMemberId: "member-content",
        memberId: "member",
        sourceReference: null,
        observation: "成员观察",
        referenceKind: "VERSE",
        anchors: [],
      }],
    })).toBe("成员观察");
  });
});
