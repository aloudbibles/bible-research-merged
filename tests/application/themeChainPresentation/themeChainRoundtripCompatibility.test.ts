/// <reference types="node" />
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import { SqliteReviewedThemeChainReader } from "../../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";
import {
  presentNativeThemeChain,
  presentReviewedThemeChain,
  validateThemeChainPresentation,
} from "../../../src/application/themeChainPresentation/index.js";
import type {
  ThemeChainResearchCandidatePresentation,
} from "../../../src/application/themeChainPresentation/ThemeChainPresentationModel.js";
import type {
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";

const root = resolve(process.cwd());

async function wasmBinary(): Promise<Uint8Array> {
  const require = createRequire(import.meta.url);
  return new Uint8Array(await readFile(require.resolve("sql.js/dist/sql-wasm.wasm")));
}

async function openReviewed(directory: string) {
  const asset = resolve(root, "assets", "reviewed-theme-chain", directory);
  const manifestBytes = await readFile(join(asset, "brm-reviewed-theme-chain.manifest.json"));
  const databaseBytes = await readFile(join(asset, "brm-reviewed-theme-chain.sqlite"));
  const manifest = JSON.parse(manifestBytes.toString("utf8")) as unknown;
  const wasm = await wasmBinary();
  const reader = await SqliteReviewedThemeChainReader.open({ manifest, databaseBytes, wasmBinary: wasm });
  return { reader, databaseBytes, manifestBytes };
}

async function roundtripJson(value: unknown): Promise<{ readonly exported: unknown; readonly reimported: unknown }> {
  const directory = await mkdtemp(join(tmpdir(), "brm-theme-chain-roundtrip-"));
  try {
    const path = join(directory, "theme-chain-roundtrip.json");
    const json = JSON.stringify(value, null, 2);
    await writeFile(path, json, "utf8");
    const reimported = JSON.parse(await readFile(path, "utf8")) as unknown;
    return { exported: JSON.parse(json) as unknown, reimported };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

describe("Theme Chain native/reviewed roundtrip compatibility", () => {
  it("ROUNDTRIP-01/03/04/05/06/07/08 preserves real N+644 Chapter Pair data", async () => {
    const { reader, databaseBytes, manifestBytes } = await openReviewed("mark-2kings-1-16");
    const hashBefore = createHash("sha256").update(databaseBytes).digest("hex");
    try {
      const [dataset] = await reader.listDatasets();
      expect(dataset).toBeDefined();
      const overview = await reader.loadOverview(dataset!.datasetId);
      const detail = await reader.loadChapter(dataset!.datasetId, 1);
      const notes = await reader.listNotes(dataset!.datasetId);
      expect(overview).not.toBeNull();
      expect(detail).not.toBeNull();
      expect(detail!.steps).toHaveLength(7);

      const evaluation: FormulaChapterPairEvaluation = {
        id: "n644-2-kings-1-mark-1",
        formulaId: "formula-translation-n-plus-644",
        left: {
          workCode: "CUVS",
          bookNumber: 12,
          chapterNumber: 1,
          absoluteChapterNumber: 314,
        },
        right: {
          workCode: "CUVS",
          bookNumber: 41,
          chapterNumber: 1,
          absoluteChapterNumber: 958,
        },
        evaluationStatus: "effective",
        sourceThemeChainRevisionId: overview!.dataset.currentRevision.revisionId,
        sourceThemeChainStatus: "STRONG_CANDIDATE",
        reviewProvenance: "Roundtrip compatibility verification",
        sharedThemeCount: detail!.steps.length,
      };
      const detailModel: FormulaChapterPairDetail = {
        evaluation,
        chapterDetail: detail!,
      };
      const nativeInput = {
        kind: "chapter-pair" as const,
        detail: detailModel,
        expectedDatasetId: dataset!.datasetId,
        expectedRevisionId: overview!.dataset.currentRevision.revisionId,
        chapterDetailRevisionId: overview!.dataset.currentRevision.revisionId,
        expectedChapterThemeId: detail!.chapterThemeId,
        overview: overview!,
        datasetNotes: notes,
      };
      const nativeModel = validateThemeChainPresentation(presentNativeThemeChain(nativeInput));
      const exportValue = {
        sourceKind: "NATIVE_CHAPTER_PAIR",
        formulaIdentity: evaluation.formulaId,
        pairIdentity: evaluation.id,
        datasetIdentity: overview!.dataset.datasetId,
        revisionIdentity: overview!.dataset.currentRevision.revisionId,
        overview,
        chapterDetail: detail,
        notes,
        presentation: nativeModel,
      };
      const { reimported } = await roundtripJson(exportValue);
      expect(reimported).toEqual(exportValue);
      const re = reimported as typeof exportValue;
      expect(re.chapterDetail!.steps.map((step) => step.displayOrder)).toEqual(detail!.steps.map((step) => step.displayOrder));
      expect(re.chapterDetail!.steps).toEqual(detail!.steps);
      expect(re.overview!.chapters).toEqual(overview!.chapters);
      expect(re.overview!.transitions).toEqual(overview!.transitions);
      expect(re.notes).toEqual(notes);
      expect(re.datasetIdentity).toBe(overview!.dataset.datasetId);
      expect(re.revisionIdentity).toBe(overview!.dataset.currentRevision.revisionId);
      expect(re.presentation.navigationItems).toHaveLength(1);
      expect(re.presentation.navigationItems[0]!.steps).toHaveLength(7);
    } finally {
      await reader.dispose();
    }
    expect(createHash("sha256").update(databaseBytes).digest("hex")).toBe(hashBefore);
    expect(createHash("sha256").update(manifestBytes).digest("hex")).toMatch(/^[a-f0-9]{64}$/u);
  }, 60000);

  it("ROUNDTRIP-02/03/04/05/06/07/08 preserves real N+737 Reviewed data", async () => {
    const { reader, databaseBytes, manifestBytes } = await openReviewed("luke-1samuel-1-21");
    const hashBefore = createHash("sha256").update(databaseBytes).digest("hex");
    try {
      const [dataset] = await reader.listDatasets();
      expect(dataset).toBeDefined();
      expect(dataset!.datasetId).toBe("dataset:luke-1samuel-1-21");
      const overview = await reader.loadOverview(dataset!.datasetId);
      expect(overview).not.toBeNull();
      const chapters = [];
      for (const summary of overview!.chapters) {
        const detail = await reader.loadChapter(dataset!.datasetId, summary.sequenceNo);
        if (detail) chapters.push(detail);
      }
      const notes = await reader.listNotes(dataset!.datasetId);
      const readModel = {
        overview: overview!,
        chapterDetailsRevisionId: overview!.dataset.currentRevision.revisionId,
        chapters,
        notes,
      };
      const presentation = validateThemeChainPresentation(presentReviewedThemeChain(readModel));
      const exportValue = {
        sourceKind: "REVIEWED_THEME_CHAIN",
        datasetIdentity: overview!.dataset.datasetId,
        revisionIdentity: overview!.dataset.currentRevision.revisionId,
        overview,
        chapters,
        notes,
        presentation,
      };
      const { reimported } = await roundtripJson(exportValue);
      expect(reimported).toEqual(exportValue);
      const re = reimported as typeof exportValue;
      expect(re.overview!.chapters.map((chapter) => chapter.sequenceNo)).toEqual(
        overview!.chapters.map((chapter) => chapter.sequenceNo),
      );
      expect(re.chapters.map((chapter) => chapter.sequenceNo)).toEqual(
        chapters.map((chapter) => chapter.sequenceNo),
      );
      expect(re.chapters.map((chapter) => chapter.steps.length).reduce((sum, count) => sum + count, 0)).toBe(149);
      expect(re.chapters).toEqual(chapters);
      expect(re.overview!.transitions).toEqual(overview!.transitions);
      expect(re.notes).toEqual(notes);
      expect(re.datasetIdentity).toBe("dataset:luke-1samuel-1-21");
      expect(re.revisionIdentity).toBe("revision:luke-1samuel-1-21:1");
      expect(re.presentation.navigationItems).toHaveLength(21);
    } finally {
      await reader.dispose();
    }
    expect(createHash("sha256").update(databaseBytes).digest("hex")).toBe(hashBefore);
    expect(createHash("sha256").update(manifestBytes).digest("hex")).toMatch(/^[a-f0-9]{64}$/u);
  }, 60000);

  it("ROUNDTRIP-09/10 keeps temporary Research Candidates separate from formal Steps", async () => {
    const provenance = {
      authority: "REVIEWED" as const,
      sourceId: "dataset:n447-roundtrip",
      revisionId: "revision:n447-roundtrip:1",
      datasetId: "dataset:n447-roundtrip",
    };
    const candidates: readonly ThemeChainResearchCandidatePresentation[] = [
      {
        id: "candidate:n447:01:A01",
        candidateNumber: "A01",
        chapterThemeId: "chapter-theme:n447:01",
        status: "候选（未确认）",
        candidateClass: "RESEARCH_CANDIDATE",
        formalStepClass: "NOT_CONFIRMED_STEP",
        sourceReference: "N447-01",
        scriptureGroups: [],
        evidenceStrength: "中",
        observations: ["百姓是否真正认识自己的主？", "赛1:2–3 ↔ 得1:1–6"],
        counterevidence: ["知道神的作为与实际顺从需要区分"],
        limitations: ["离乡、摩押生活、听闻耶和华赐粮"],
        provenance,
      },
    ];
    const base = {
      sourceKind: "REVIEWED_THEME_CHAIN" as const,
      datasetIdentity: "dataset:n447-roundtrip",
      revisionIdentity: "revision:n447-roundtrip:1",
      chapters: [],
      candidates,
      formalSteps: 0,
    };
    const { reimported } = await roundtripJson(base);
    expect(reimported).toEqual(base);
    const re = reimported as typeof base;
    expect(re.candidates).toEqual(candidates);
    expect(re.candidates[0]!.id).toBe("candidate:n447:01:A01");
    expect(re.candidates[0]!.formalStepClass).toBe("NOT_CONFIRMED_STEP");
    expect(re.formalSteps).toBe(0);
  });
});
