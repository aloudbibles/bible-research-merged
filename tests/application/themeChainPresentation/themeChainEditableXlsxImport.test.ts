/// <reference types="node" />
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { SqliteReviewedThemeChainReader } from "../../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";
import {
  exportEditableThemeChainWorkbook,
  importEditableThemeChainWorkbook,
} from "../../../src/application/themeChainExcel/index.js";
import {
  presentNativeThemeChain,
  presentReviewedThemeChain,
  validateThemeChainPresentation,
} from "../../../src/application/themeChainPresentation/index.js";
import type {
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeNote,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ThemeChainResearchCandidatePresentation } from "../../../src/application/themeChainPresentation/ThemeChainPresentationModel.js";

const root = resolve(process.cwd());

async function wasmBinary(): Promise<Uint8Array> {
  const require = createRequire(import.meta.url);
  return new Uint8Array(await readFile(require.resolve("sql.js/dist/sql-wasm.wasm")));
}

async function openReviewed(directory: string) {
  const asset = resolve(root, "assets", "reviewed-theme-chain", directory);
  const manifest = JSON.parse((await readFile(join(asset, "brm-reviewed-theme-chain.manifest.json"))).toString("utf8")) as unknown;
  const databaseBytes = await readFile(join(asset, "brm-reviewed-theme-chain.sqlite"));
  const reader = await SqliteReviewedThemeChainReader.open({
    manifest,
    databaseBytes,
    wasmBinary: await wasmBinary(),
  });
  return { reader };
}

async function saveAndReopen(workbook: XLSX.WorkBook): Promise<{ workbook: XLSX.WorkBook; directory: string; path: string }> {
  const directory = await mkdtemp(join(tmpdir(), "brm-theme-chain-edit-"));
  const path = join(directory, "editable-theme-chain.xlsx");
  await writeFile(path, XLSX.write(workbook, { bookType: "xlsx", type: "buffer" }));
  const reopened = XLSX.read(await readFile(path), { type: "buffer", cellFormula: true });
  return { workbook: reopened, directory, path };
}

function setCell(workbook: XLSX.WorkBook, sheetName: string, address: string, value: unknown): void {
  const sheet = workbook.Sheets[sheetName];
  expect(sheet).toBeDefined();
  XLSX.utils.sheet_add_aoa(sheet!, [[value]], { origin: address });
}

function getRow(workbook: XLSX.WorkBook, sheetName: string, rowNumber: number): unknown[] {
  return (XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]!, { header: 1, defval: null }) as unknown[][])[rowNumber - 1]!;
}

async function loadMark() {
  const mark = await openReviewed("mark-2kings-1-16");
  const [dataset] = await mark.reader.listDatasets();
  const overview = await mark.reader.loadOverview(dataset!.datasetId);
  const chapter = await mark.reader.loadChapter(dataset!.datasetId, 1);
  const notes = await mark.reader.listNotes(dataset!.datasetId);
  return { mark, dataset: dataset!, overview: overview!, chapter: chapter!, notes };
}

describe("Editable Theme Chain XLSX import", () => {
  it("EDIT-01 exports N+644 and applies a Chapter field after real disk reopening", async () => {
    const loaded = await loadMark();
    try {
      const pairAsset = JSON.parse(await readFile(resolve(root, "assets", "formula-theme-chain", "v1", "brm-n644-chapter-pair-evaluation-v1.json"), "utf8")) as { pairs: readonly Record<string, unknown>[] };
      const row = pairAsset.pairs[0]!;
      const evaluation: FormulaChapterPairEvaluation = {
        id: String(row.id),
        formulaId: String(row.formulaId),
        left: row.left as FormulaChapterPairEvaluation["left"],
        right: row.right as FormulaChapterPairEvaluation["right"],
        evaluationStatus: row.evaluationStatus as FormulaChapterPairEvaluation["evaluationStatus"],
        sourceThemeChainRevisionId: String(row.sourceThemeChainRevisionId),
        sourceThemeChainStatus: "STRONG_CANDIDATE",
        reviewProvenance: String(row.reviewProvenance),
        sharedThemeCount: loaded.chapter.steps.length,
      };
      const detail: FormulaChapterPairDetail = { evaluation, chapterDetail: loaded.chapter };
      const snapshot = {
        formulaId: evaluation.formulaId,
        pairId: evaluation.id,
        datasetId: loaded.dataset.datasetId,
        revisionId: loaded.overview.dataset.currentRevision.revisionId,
        evaluation,
        chapterDetail: loaded.chapter,
        overview: loaded.overview,
        notes: loaded.notes,
      };
      const workbook = exportEditableThemeChainWorkbook({
        snapshot,
        chapters: [loaded.chapter],
        notes: loaded.notes,
        transitions: [...loaded.chapter.incomingTransitions, ...loaded.chapter.outgoingTransitions],
      });
      const reopened = await saveAndReopen(workbook);
      try {
        setCell(reopened.workbook, "Chapters", "C2", "EDIT-01 已编辑主题");
        await writeFile(reopened.path, XLSX.write(reopened.workbook, { bookType: "xlsx", type: "buffer" }));
        const diskWorkbook = XLSX.read(await readFile(reopened.path), { type: "buffer", cellFormula: true });
        const result = importEditableThemeChainWorkbook({
          workbook: diskWorkbook,
          originalSnapshot: snapshot,
          originalDomain: { chapters: [loaded.chapter], notes: loaded.notes, transitions: [...loaded.chapter.incomingTransitions, ...loaded.chapter.outgoingTransitions] },
        });
        expect(result.accepted).toBe(true);
        expect(result.fieldChanges).toContainEqual(expect.objectContaining({ fieldPath: "chapters." + loaded.chapter.chapterThemeId + ".themeName", newValue: "EDIT-01 已编辑主题" }));
        const merged = result.mergedSnapshot as typeof snapshot;
        expect(merged.chapterDetail.themeName).toBe("EDIT-01 已编辑主题");
        expect(merged.chapterDetail.steps).toHaveLength(7);
        const native = validateThemeChainPresentation(presentNativeThemeChain({
          kind: "chapter-pair",
          detail: { ...detail, chapterDetail: merged.chapterDetail },
          expectedDatasetId: loaded.dataset.datasetId,
          expectedRevisionId: loaded.overview.dataset.currentRevision.revisionId,
          chapterDetailRevisionId: loaded.overview.dataset.currentRevision.revisionId,
          expectedChapterThemeId: loaded.chapter.chapterThemeId,
          overview: merged.overview,
          datasetNotes: loaded.notes,
        }));
        expect(native.navigationItems[0]!.steps).toHaveLength(7);
      } finally {
        await rm(reopened.directory, { recursive: true, force: true });
      }
    } finally {
      await loaded.mark.reader.dispose();
    }
  }, 120000);

  it("EDIT-02 edits a Step field and preserves Step count", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      const reopened = await saveAndReopen(workbook);
      try {
        setCell(reopened.workbook, "Steps", "E2", "EDIT-02 焦点");
        await writeFile(reopened.path, XLSX.write(reopened.workbook, { bookType: "xlsx", type: "buffer" }));
        const result = importEditableThemeChainWorkbook({
          workbook: XLSX.read(await readFile(reopened.path), { type: "buffer" }),
          originalSnapshot: snapshot,
          originalDomain: { chapters: [loaded.chapter] },
        });
        expect(result.accepted).toBe(true);
        expect((result.mergedSnapshot as typeof snapshot).chapterDetail.steps).toHaveLength(7);
        expect((result.mergedSnapshot as typeof snapshot).chapterDetail.steps[0]!.focus).toBe("EDIT-02 焦点");
      } finally {
        await rm(reopened.directory, { recursive: true, force: true });
      }
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-03 edits MemberObservation and Source Reference", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      const reopened = await saveAndReopen(workbook);
      try {
        setCell(reopened.workbook, "MemberObservations", "D2", "EDIT-03:1-2");
        setCell(reopened.workbook, "MemberObservations", "E2", "EDIT-03 observation");
        await writeFile(reopened.path, XLSX.write(reopened.workbook, { bookType: "xlsx", type: "buffer" }));
        const result = importEditableThemeChainWorkbook(XLSX.read(await readFile(reopened.path), { type: "buffer" }), snapshot, { chapters: [loaded.chapter] });
        expect(result.accepted).toBe(true);
        expect(result.fieldChanges.length).toBeGreaterThanOrEqual(1);
      } finally {
        await rm(reopened.directory, { recursive: true, force: true });
      }
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-04 imports N+737 with 21 chapters and 149 steps, while editing a synthetic Candidate", async () => {
    const luke = await openReviewed("luke-1samuel-1-21");
    try {
      const [dataset] = await luke.reader.listDatasets();
      const overview = await luke.reader.loadOverview(dataset!.datasetId);
      const chapters: ReviewedChapterThemeDetail[] = [];
      for (const summary of overview!.chapters) {
        const chapter = await luke.reader.loadChapter(dataset!.datasetId, summary.sequenceNo);
        if (chapter) chapters.push(chapter);
      }
      const notes = await luke.reader.listNotes(dataset!.datasetId);
      const candidate: ThemeChainResearchCandidatePresentation = {
        id: "candidate:synthetic:test", candidateNumber: "A01", chapterThemeId: chapters[0]!.chapterThemeId,
        status: "候选（未确认）", candidateClass: "RESEARCH_CANDIDATE", formalStepClass: "NOT_CONFIRMED_STEP",
        sourceReference: "SYNTHETIC_TEST_DATA:1:1-3", scriptureGroups: [], evidenceStrength: "中",
        observations: ["SYNTHETIC_TEST_DATA"], counterevidence: [], limitations: [],
        provenance: { authority: "REVIEWED", sourceId: dataset!.datasetId, revisionId: overview!.dataset.currentRevision.revisionId, datasetId: dataset!.datasetId },
      };
      const snapshot = { datasetId: dataset!.datasetId, revisionId: overview!.dataset.currentRevision.revisionId, chapters, candidates: [candidate], syntheticMarker: "SYNTHETIC_TEST_DATA" };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters, notes, candidates: [candidate] });
      const reopened = await saveAndReopen(workbook);
      try {
        setCell(reopened.workbook, "Candidates", "E2", "已验证候选");
        setCell(reopened.workbook, "Candidates", "H2", "SYNTHETIC_TEST_DATA:edited");
        await writeFile(reopened.path, XLSX.write(reopened.workbook, { bookType: "xlsx", type: "buffer" }));
        const result = importEditableThemeChainWorkbook({
          workbook: XLSX.read(await readFile(reopened.path), { type: "buffer" }),
          originalSnapshot: snapshot,
          originalDomain: { chapters, notes, candidates: [candidate] },
        });
        expect(result.accepted).toBe(true);
        expect(chapters).toHaveLength(21);
        expect(chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0)).toBe(149);
        expect((result.mergedSnapshot as typeof snapshot).chapters).toHaveLength(21);
        expect((result.mergedSnapshot as typeof snapshot).candidates[0]!.status).toBe("已验证候选");
        const presentation = validateThemeChainPresentation(presentReviewedThemeChain({
          overview,
          chapterDetailsRevisionId: overview.dataset.currentRevision.revisionId,
          chapters: (result.mergedSnapshot as typeof snapshot).chapters,
          notes,
          researchCandidates: (result.mergedSnapshot as typeof snapshot).candidates,
        }));
        expect(presentation.navigationItems).toHaveLength(21);
        expect(presentation.navigationItems.reduce((sum, item) => sum + item.steps.length, 0)).toBe(149);
        expect(presentation.researchCandidates).toHaveLength(1);
      } finally {
        await rm(reopened.directory, { recursive: true, force: true });
      }
    } finally {
      await luke.reader.dispose();
    }
  }, 120000);

  it("EDIT-05 rejects duplicate stable ID", async () => {
    const snapshot = { datasetId: "dataset:test", revisionId: "revision:test", chapters: [] };
    const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [{
      chapterThemeId: "chapter:1", sequenceNo: 1, themeName: "A", themeShortLabel: "A", commonQuestion: "Q",
      compactQuestion: null, boundaryCounterevidence: null, researchStatus: "DRAFT", researchConfidence: "HIGH",
      memberContent: [], displayOrder: 1, sourceSheet: "S", sourceRow: 2, steps: [],
    }] });
    const reopened = await saveAndReopen(workbook);
    try {
      const sheet = reopened.workbook.Sheets["Chapters"]!;
      XLSX.utils.sheet_add_aoa(sheet, [["Chapters duplicate", 1, "A", "Q", "DRAFT", null]], { origin: "A3" });
      sheet["A3"] = { t: "s", v: "chapter:1" };
      const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null }) as unknown[][];
      const result = importEditableThemeChainWorkbook(reopened.workbook, snapshot, { chapters: [{ 
        chapterThemeId: "chapter:1", sequenceNo: 1, themeName: "A", themeShortLabel: "A", commonQuestion: "Q",
        compactQuestion: null, boundaryCounterevidence: null, researchStatus: "DRAFT", researchConfidence: "HIGH",
        memberContent: [], displayOrder: 1, sourceSheet: "S", sourceRow: 2, steps: [],
      }] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "DELETED_ROW" || error.code === "DUPLICATE_ID")).toBe(true);
      expect(rows.length).toBeGreaterThan(1);
    } finally {
      await rm(reopened.directory, { recursive: true, force: true });
    }
  });

  it("EDIT-06 rejects unknown stable ID", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "A2", "step:unknown");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "UNKNOWN_ID")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-07 rejects missing required column", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      delete workbook.Sheets["Steps"]!["E1"];
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "COLUMN_MISSING" && error.path.includes("Step Focus"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-08 rejects missing or deleted existing rows", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      delete workbook.Sheets["Steps"]!["A2"];
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "MISSING_ID" || error.code === "DELETED_ROW")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-09 rejects null required field", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      workbook.Sheets["Steps"]!["E2"] = { t: "s", v: "" };
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "NULL_OR_EMPTY")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-10 rejects invalid enum field value", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Chapters", "E2", "NOT_A_STATUS");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "INVALID_VALUE")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-11 rejects workbook identity mismatch", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Identity", "B2", "dataset:changed");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "IDENTITY_MISMATCH")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("EDIT-12 rejects immutable array and formal Step changes", async () => {
    const loaded = await loadMark();
    try {
      const candidate: ThemeChainResearchCandidatePresentation = {
        id: "candidate:test", candidateNumber: "A01", chapterThemeId: loaded.chapter.chapterThemeId,
        status: "候选", candidateClass: "RESEARCH_CANDIDATE", formalStepClass: "NOT_CONFIRMED_STEP",
        sourceReference: null, scriptureGroups: [], evidenceStrength: null,
        observations: ["old"], counterevidence: [], limitations: [],
        provenance: { authority: "REVIEWED", sourceId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, datasetId: loaded.dataset.datasetId },
      };
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      setCell(workbook, "Steps", "C2", 999);
      setCell(workbook, "Candidates", "A2", "candidate:changed");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "UNKNOWN_ID")).toBe(true);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-01 rejects Chapters Display Order changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Chapters", "G2", 999);
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Display Order"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-02 rejects Chapters Source Sheet changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Chapters", "H2", "changed-sheet");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Source Sheet"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-03 rejects Chapters Source Row changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Chapters", "I2", 999);
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Source Row"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-04 rejects Steps Row Type changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "F2", "CHANGED_ROW_TYPE");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Row Type"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-05 rejects Steps Strength Code changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "I2", "CHANGED_STRENGTH");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Strength Code"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-06 rejects MemberObservations Anchor ID list changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const member = loaded.chapter.steps.flatMap((step) => step.memberContent)[0];
      expect(member).toBeDefined();
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "MemberObservations", "G2", "anchor:changed");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Anchor IDs"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-07 rejects Member ID changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "MemberObservations", "C2", "member:changed");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Member ID"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-08 rejects Candidate Class changes", async () => {
    const loaded = await loadMark();
    try {
      const candidate: ThemeChainResearchCandidatePresentation = {
        id: "candidate:test", candidateNumber: "A01", chapterThemeId: loaded.chapter.chapterThemeId,
        status: "候选", candidateClass: "RESEARCH_CANDIDATE", formalStepClass: "NOT_CONFIRMED_STEP",
        sourceReference: null, scriptureGroups: [], evidenceStrength: null,
        observations: [], counterevidence: [], limitations: [],
        provenance: { authority: "REVIEWED", sourceId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, datasetId: loaded.dataset.datasetId },
      };
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      setCell(workbook, "Candidates", "E2", "FORMAL_STEP");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Candidate Class"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-09 rejects Formal Step Class changes", async () => {
    const loaded = await loadMark();
    try {
      const candidate: ThemeChainResearchCandidatePresentation = {
        id: "candidate:test", candidateNumber: "A01", chapterThemeId: loaded.chapter.chapterThemeId,
        status: "候选", candidateClass: "RESEARCH_CANDIDATE", formalStepClass: "NOT_CONFIRMED_STEP",
        sourceReference: null, scriptureGroups: [], evidenceStrength: null,
        observations: [], counterevidence: [], limitations: [],
        provenance: { authority: "REVIEWED", sourceId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, datasetId: loaded.dataset.datasetId },
      };
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      setCell(workbook, "Candidates", "F2", "FORMAL_STEP");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED" && error.path.includes("Formal Step Class"))).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-10 rejects deleted Identity rows", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      delete workbook.Sheets["Identity"]!["A2"];
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IDENTITY_MISMATCH")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-11 rejects duplicate Identity fields", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      XLSX.utils.sheet_add_aoa(workbook.Sheets["Identity"]!, [["datasetId", loaded.dataset.datasetId]], { origin: "A4" });
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "DUPLICATE_ID")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-12 accepts only allowed editable field changes", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "E2", "IMMUTABLE-12 allowed");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(true);
      expect(result.fieldChanges.length).toBeGreaterThan(0);
      expect(result.mergedSnapshot).not.toBe(snapshot);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-13 preserves deep consistency for unmodified XLSX", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, revisionId: loaded.overview.dataset.currentRevision.revisionId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(true);
      expect(result.fieldChanges).toEqual([]);
      expect(result.mergedSnapshot).toEqual(snapshot);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("IMMUTABLE-14 rejects all changes when immutable and allowed fields are mixed", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "E2", "LEGAL EDIT");
      setCell(workbook, "Steps", "F2", "ILLEGAL_EDIT");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "IMMUTABLE_FIELD_CHANGED")).toBe(true);
      expect(result.mergedSnapshot).not.toEqual(expect.objectContaining({ chapterDetail: expect.objectContaining({ steps: expect.arrayContaining([expect.objectContaining({ focus: "LEGAL EDIT" })]) }) }));
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  function syntheticCandidate(loaded: Awaited<ReturnType<typeof loadMark>>): ThemeChainResearchCandidatePresentation {
    return {
      id: "candidate:synthetic:column-test",
      candidateNumber: "A01",
      chapterThemeId: loaded.chapter.chapterThemeId,
      status: "候选",
      candidateClass: "RESEARCH_CANDIDATE",
      formalStepClass: "NOT_CONFIRMED_STEP",
      sourceReference: "SYNTHETIC_TEST_DATA:1:1",
      scriptureGroups: [],
      evidenceStrength: null,
      observations: ["SYNTHETIC_TEST_DATA"],
      counterevidence: [],
      limitations: [],
      provenance: {
        authority: "REVIEWED",
        sourceId: loaded.dataset.datasetId,
        revisionId: loaded.overview.dataset.currentRevision.revisionId,
        datasetId: loaded.dataset.datasetId,
      },
    };
  }

  it("COLUMN-01 rejects modified Candidate synthetic marker", async () => {
    const loaded = await loadMark();
    try {
      const candidate = syntheticCandidate(loaded);
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      setCell(workbook, "Candidates", "A2", "CHANGED_MARKER");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "INVALID_TEST_MARKER")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-02 rejects deleted Candidate synthetic marker", async () => {
    const loaded = await loadMark();
    try {
      const candidate = syntheticCandidate(loaded);
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      delete workbook.Sheets["Candidates"]!["A1"];
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "INVALID_TEST_MARKER")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-03 rejects duplicate Candidate marker column", async () => {
    const loaded = await loadMark();
    try {
      const candidate = syntheticCandidate(loaded);
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      setCell(workbook, "Candidates", "J1", "SYNTHETIC_TEST_DATA");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "DUPLICATE_COLUMN")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-04 rejects unknown Steps column", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "M1", "Unknown Steps Column");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "UNKNOWN_COLUMN")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-05 rejects unknown Chapters column", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Chapters", "J1", "Unknown Chapters Column");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "UNKNOWN_COLUMN")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-06 rejects unknown MemberObservations column", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "MemberObservations", "H1", "Unknown Member Column");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "UNKNOWN_COLUMN")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-07 rejects unknown Candidates column", async () => {
    const loaded = await loadMark();
    try {
      const candidate = syntheticCandidate(loaded);
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      setCell(workbook, "Candidates", "J1", "Unknown Candidate Column");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "UNKNOWN_COLUMN")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-08 rejects duplicate existing column name", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "M1", "Step ID");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "DUPLICATE_COLUMN")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-09 rejects unnamed column containing data", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      workbook.Sheets["Steps"]!["M1"] = { t: "s", v: "" };
      setCell(workbook, "Steps", "M2", "data in unnamed column");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.parseErrors.some((error) => error.code === "UNNAMED_COLUMN_WITH_DATA")).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-10 rejects unknown column together with allowed Step edit", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "E2", "LEGAL_EDIT");
      setCell(workbook, "Steps", "M1", "Unknown");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(false);
      expect(result.fieldChanges).toEqual([]);
      expect(result.parseErrors.some((error) => error.code === "UNKNOWN_COLUMN")).toBe(true);
      expect(result.mergedSnapshot).not.toEqual(expect.objectContaining({ chapterDetail: expect.objectContaining({ steps: expect.arrayContaining([expect.objectContaining({ focus: "LEGAL_EDIT" })]) }) }));
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-11 accepts unchanged XLSX", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(true);
      expect(result.fieldChanges).toEqual([]);
      expect(result.mergedSnapshot).toEqual(snapshot);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("COLUMN-12 accepts only allowed field edit", async () => {
    const loaded = await loadMark();
    try {
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter] });
      setCell(workbook, "Steps", "E2", "COLUMN-12 allowed");
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter] });
      expect(result.accepted).toBe(true);
      expect(result.fieldChanges.length).toBeGreaterThan(0);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });

  it("FORMAL-CANDIDATE does not require SYNTHETIC_TEST_DATA marker", async () => {
    const loaded = await loadMark();
    try {
      const candidate: ThemeChainResearchCandidatePresentation = {
        id: "candidate:formal:01",
        candidateNumber: "A01",
        chapterThemeId: loaded.chapter.chapterThemeId,
        status: "正式候选",
        candidateClass: "RESEARCH_CANDIDATE",
        formalStepClass: "NOT_CONFIRMED_STEP",
        sourceReference: null,
        scriptureGroups: [],
        evidenceStrength: null,
        observations: [],
        counterevidence: [],
        limitations: [],
        provenance: {
          authority: "REVIEWED",
          sourceId: loaded.dataset.datasetId,
          revisionId: loaded.overview.dataset.currentRevision.revisionId,
          datasetId: loaded.dataset.datasetId,
        },
      };
      const snapshot = { datasetId: loaded.dataset.datasetId, chapterDetail: loaded.chapter, candidates: [candidate] };
      const workbook = exportEditableThemeChainWorkbook({ snapshot, chapters: [loaded.chapter], candidates: [candidate] });
      const result = importEditableThemeChainWorkbook(workbook, snapshot, { chapters: [loaded.chapter], candidates: [candidate] });
      expect(workbook.SheetNames).toContain("Candidates");
      expect(workbook.Sheets["Candidates"]!["A1"]).toEqual({ t: "s", v: "Candidate ID" });
      expect(result.accepted).toBe(true);
    } finally {
      await loaded.mark.reader.dispose();
    }
  });
});
