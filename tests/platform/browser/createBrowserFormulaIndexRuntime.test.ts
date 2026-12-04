import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FormulaIndexFormulaNotFoundError,
  FormulaIndexInvalidDataError,
  FormulaIndexReadError,
} from "../../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import { createBrowserFormulaIndexRuntime } from "../../../src/platform/browser/createBrowserFormulaIndexRuntime.js";
import type { ReviewedThemeChainReader } from "../../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";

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

  it("fails closed with explicit read failure for unavailable assets", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response(null, { status: 404 })));
    const runtime = createBrowserFormulaIndexRuntime(exactAssets());
    await expect(runtime.capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexReadError);
  });
});
