/// <reference types="node" />
import { createHash } from "node:crypto";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createRequire } from "node:module";
import * as XLSX from "xlsx";
import { describe, expect, it } from "vitest";
import { SqliteReviewedThemeChainReader } from "../../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";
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
  ReviewedThemeStep,
  ReviewedThemeTransition,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ThemeChainResearchCandidatePresentation } from "../../../src/application/themeChainPresentation/ThemeChainPresentationModel.js";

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
  const reader = await SqliteReviewedThemeChainReader.open({
    manifest,
    databaseBytes,
    wasmBinary: await wasmBinary(),
  });
  return { reader, databaseBytes, manifestBytes };
}

type ContainerRow = readonly [kind: "object" | "array", path: string, length: number];
type FieldRow = readonly [path: string, type: "string" | "number" | "boolean" | "null" | "undefined", value: string];

function flattenLossless(
  value: unknown,
  containers: ContainerRow[],
  fields: FieldRow[],
  path = "",
): void {
  if (Array.isArray(value)) {
    containers.push(["array", path, value.length]);
    value.forEach((item, index) => flattenLossless(item, containers, fields, `${path}[${index}]`));
    return;
  }
  if (value !== null && typeof value === "object") {
    containers.push(["object", path, Object.keys(value).length]);
    for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
      const next = path ? `${path}.${key}` : key;
      flattenLossless(item, containers, fields, next);
    }
    return;
  }
  if (value === null) fields.push([path, "null", ""]);
  else if (value === undefined) fields.push([path, "undefined", ""]);
  else if (typeof value === "string") fields.push([path, "string", value]);
  else if (typeof value === "number") fields.push([path, "number", String(value)]);
  else if (typeof value === "boolean") fields.push([path, "boolean", value ? "true" : "false"]);
  else throw new Error(`Unsupported XLSX lossless field type: ${typeof value} at ${path}`);
}

function pathSegments(path: string): readonly (string | number)[] {
  if (!path) return [];
  const segments: (string | number)[] = [];
  const pattern = /([^.[\]]+)|\[(\d+)\]/gu;
  for (const match of path.matchAll(pattern)) {
    segments.push(match[2] === undefined ? match[1]! : Number(match[2]));
  }
  return segments;
}

function setAtPath(rootValue: Record<string, unknown>, path: string, value: unknown): void {
  const segments = pathSegments(path);
  if (segments.length === 0) throw new Error("The lossless root cannot be set as a field.");
  let current: any = rootValue;
  for (let index = 0; index < segments.length - 1; index += 1) {
    current = current[segments[index]!];
  }
  current[segments[segments.length - 1]!] = value;
}

function restoreLossless(containers: ContainerRow[], fields: FieldRow[]): unknown {
  const root: Record<string, unknown> = {};
  const orderedContainers = [...containers].sort((left, right) =>
    pathSegments(left[1]).length - pathSegments(right[1]).length);
  for (const [kind, path, length] of orderedContainers) {
    const segments = pathSegments(path);
    let container: any = kind === "array" ? [] : {};
    if (segments.length === 0) Object.assign(root, container);
    else {
      let parent: any = root;
      for (let index = 0; index < segments.length - 1; index += 1) {
        parent = parent[segments[index]!];
      }
      if (kind === "array") {
        container = new Array(length);
        parent[segments[segments.length - 1]!] = container;
      } else {
        container = {};
        parent[segments[segments.length - 1]!] = container;
      }
    }
  }
  for (const [path, type, value] of fields) {
    let restored: unknown;
    if (type === "null") restored = null;
    else if (type === "undefined") restored = undefined;
    else if (type === "string") restored = value;
    else if (type === "number") restored = Number(value);
    else restored = value === "true";
    setAtPath(root, path, restored);
  }
  return root;
}

function aoa(headers: readonly string[], rows: readonly (readonly unknown[])[]): unknown[][] {
  return [headers as unknown as unknown[], ...rows.map((row) => [...row])];
}

function appendSheet(workbook: XLSX.WorkBook, name: string, rows: unknown[][]): void {
  const worksheet = XLSX.utils.aoa_to_sheet(rows);
  XLSX.utils.book_append_sheet(workbook, worksheet, name);
}

function chapterRows(chapters: readonly ReviewedChapterThemeDetail[]): unknown[][] {
  const rows: unknown[][] = [["Chapter Theme ID", "Chapter Order", "Theme Name", "Common Question", "Research Status", "Boundary Counterevidence", "Display Order", "Source Sheet", "Source Row"]];
  for (const chapter of chapters) {
    rows.push([
      chapter.chapterThemeId,
      chapter.sequenceNo,
      chapter.themeName,
      chapter.commonQuestion,
      chapter.researchStatus,
      chapter.boundaryCounterevidence,
      chapter.displayOrder,
      chapter.sourceSheet,
      chapter.sourceRow,
    ]);
  }
  return rows;
}

function stepRows(chapters: readonly ReviewedChapterThemeDetail[]): unknown[][] {
  const rows: unknown[][] = [["Step ID", "Chapter Theme ID", "Step Order", "Display Order", "Step Focus", "Row Type", "Evidence Strength", "Support Assessment", "Strength Code", "Strength Label", "Anomaly", "Interpretation"]];
  for (const chapter of chapters) {
    for (const step of chapter.steps) {
      rows.push([
        step.themeStepId,
        chapter.chapterThemeId,
        step.stepNo,
        step.displayOrder,
        step.focus,
        step.rowType,
        step.evidenceStrength,
        step.supportAssessment,
        step.strengthCode,
        step.strengthLabel,
        step.anomaly,
        step.interpretation,
      ]);
    }
  }
  return rows;
}

function memberRows(chapters: readonly ReviewedChapterThemeDetail[]): unknown[][] {
  const rows: unknown[][] = [["Step ID", "Step Member ID", "Member ID", "Source Reference", "Observation", "Reference Kind", "Anchor IDs"]];
  for (const chapter of chapters) {
    for (const step of chapter.steps) {
      for (const member of step.memberContent) {
        rows.push([
          step.themeStepId,
          member.stepMemberId,
          member.memberId,
          member.sourceReference,
          member.observation,
          member.referenceKind,
          member.anchors.map((anchor) => anchor.anchorId).join(", "),
        ]);
      }
    }
  }
  return rows;
}

function anchorRows(chapters: readonly ReviewedChapterThemeDetail[]): unknown[][] {
  const rows: unknown[][] = [["Anchor ID", "Anchor Order", "Work Code", "Book Code", "Start Chapter", "Start Verse", "End Chapter", "End Verse", "Source Reference"]];
  for (const chapter of chapters) {
    for (const step of chapter.steps) {
      for (const member of step.memberContent) {
        for (const anchor of member.anchors) {
          rows.push([
            anchor.anchorId,
            anchor.anchorOrder,
            anchor.workCode,
            anchor.bookCode,
            anchor.startChapter,
            anchor.startVerse,
            anchor.endChapter,
            anchor.endVerse,
            anchor.sourceReference,
          ]);
        }
      }
    }
  }
  return rows;
}

function noteRows(notes: readonly ReviewedThemeNote[]): unknown[][] {
  const rows: unknown[][] = [["Note ID", "Chapter Theme ID", "Note Type", "Title", "Content", "Display Order"]];
  for (const note of notes) {
    rows.push([note.noteId, note.chapterThemeId, note.noteType, note.title, note.content, note.displayOrder]);
  }
  return rows;
}

function transitionRows(transitions: readonly ReviewedThemeTransition[]): unknown[][] {
  const rows: unknown[][] = [["Transition ID", "From Chapter Theme ID", "To Chapter Theme ID", "From Sequence", "To Sequence", "Label", "Explanation", "Strength Label"]];
  for (const transition of transitions) {
    rows.push([
      transition.transitionId,
      transition.fromChapterThemeId,
      transition.toChapterThemeId,
      transition.fromSequenceNo,
      transition.toSequenceNo,
      transition.transitionLabel,
      transition.explanation,
      transition.strengthLabel,
    ]);
  }
  return rows;
}

function candidateRows(candidates: readonly ThemeChainResearchCandidatePresentation[]): unknown[][] {
  const rows: unknown[][] = [["SYNTHETIC_TEST_DATA", "Candidate ID", "Candidate Number", "Chapter Theme ID", "Status", "Candidate Class", "Formal Step Class", "Source Reference", "Evidence Strength", "Observations", "Counterevidence", "Limitations"]];
  for (const candidate of candidates) {
    const observations = candidate.observations.length > 0 ? candidate.observations.join(" || ") : "";
    const counterevidence = candidate.counterevidence.length > 0 ? candidate.counterevidence.join(" || ") : "";
    const limitations = candidate.limitations.length > 0 ? candidate.limitations.join(" || ") : "";
    rows.push([
      "SYNTHETIC_TEST_DATA",
      candidate.id,
      candidate.candidateNumber,
      candidate.chapterThemeId,
      candidate.status,
      candidate.candidateClass,
      candidate.formalStepClass,
      candidate.sourceReference,
      candidate.evidenceStrength,
      observations,
      counterevidence,
      limitations,
    ]);
  }
  return rows;
}

async function xlsxRoundtrip(
  payload: unknown,
  domain: {
    readonly chapters: readonly ReviewedChapterThemeDetail[];
    readonly notes: readonly ReviewedThemeNote[];
    readonly transitions: readonly ReviewedThemeTransition[];
    readonly candidates?: readonly ThemeChainResearchCandidatePresentation[];
  },
): Promise<{ readonly workbook: XLSX.WorkBook; readonly reimported: unknown }> {
  const directory = await mkdtemp(join(tmpdir(), "brm-theme-chain-xlsx-"));
  const path = join(directory, "theme-chain-roundtrip.xlsx");
  try {
    const containers: ContainerRow[] = [];
    const fields: FieldRow[] = [];
    flattenLossless(payload, containers, fields);

    const workbook = XLSX.utils.book_new();
    appendSheet(workbook, "Identity", aoa(
      ["Field", "Value"],
      Object.entries(payload as Record<string, unknown>)
        .filter(([key]) => ["formulaId", "pairId", "datasetId", "revisionId"].includes(key))
        .map(([key, value]) => [key, value]),
    ));
    appendSheet(workbook, "Chapters", chapterRows(domain.chapters));
    appendSheet(workbook, "Steps", stepRows(domain.chapters));
    appendSheet(workbook, "MemberObservations", memberRows(domain.chapters));
    appendSheet(workbook, "ScriptureReferences", anchorRows(domain.chapters));
    appendSheet(workbook, "Notes", noteRows(domain.notes));
    appendSheet(workbook, "Transitions", transitionRows(domain.transitions));
    if (domain.candidates) {
      appendSheet(workbook, "Candidates", candidateRows(domain.candidates));
    }
    appendSheet(workbook, "LosslessContainers", aoa(["Kind", "Path", "Length"], containers));
    appendSheet(workbook, "LosslessFields", aoa(["Path", "Type", "Value"], fields));

    const workbookBytes = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });
    await writeFile(path, workbookBytes);
    XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([["closed"]]), "ClosedWriteMarker");
    const diskBytes = await readFile(path);
    const reopened = XLSX.read(diskBytes, { type: "buffer", cellFormula: true });
    const containerRows = XLSX.utils.sheet_to_json(reopened.Sheets["LosslessContainers"]!, { header: 1, defval: null }) as unknown[][];
    const fieldRows = XLSX.utils.sheet_to_json(reopened.Sheets["LosslessFields"]!, { header: 1, defval: null }) as unknown[][];
    const restoredContainers = containerRows.slice(1).map((row) => [row[0], row[1], Number(row[2])] as ContainerRow);
    const restoredFields = fieldRows.slice(1).map((row) => [row[0], row[1], row[2] === null ? "" : String(row[2])] as FieldRow);
    const reimported = restoreLossless(restoredContainers, restoredFields);
    return { workbook: reopened, reimported };
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

function formalStepCount(chapters: readonly ReviewedChapterThemeDetail[]): number {
  return chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0);
}

describe("XLSX Theme Chain real roundtrip", () => {
  it("XLSX-01 through XLSX-12 preserves N+644 and N+737 with XLSX disk I/O", async () => {
    const pairAsset = JSON.parse(await readFile(resolve(root, "assets", "formula-theme-chain", "v1", "brm-n644-chapter-pair-evaluation-v1.json"), "utf8")) as {
      readonly pairs: readonly Record<string, unknown>[];
    };
    const pairRow = pairAsset.pairs[0] as unknown as {
      id: string;
      formulaId: string;
      left: FormulaChapterPairEvaluation["left"];
      right: FormulaChapterPairEvaluation["right"];
      evaluationStatus: FormulaChapterPairEvaluation["evaluationStatus"];
      sourceThemeChainRevisionId: string;
      sourceThemeChainStatus: "STRONG_CANDIDATE";
      reviewProvenance: string;
    };

    const mark = await openReviewed("mark-2kings-1-16");
    const markHashBefore = createHash("sha256").update(mark.databaseBytes).digest("hex");
    let n755HashBefore = "";
    let n755ManifestHashBefore = "";
    let markManifestHashBefore = "";
    try {
      markManifestHashBefore = createHash("sha256").update(mark.manifestBytes).digest("hex");
      const [markDataset] = await mark.reader.listDatasets();
      expect(markDataset).toBeDefined();
      const markOverview = await mark.reader.loadOverview(markDataset!.datasetId);
      const markDetail = await mark.reader.loadChapter(markDataset!.datasetId, 1);
      const markNotes = await mark.reader.listNotes(markDataset!.datasetId);
      expect(markOverview).not.toBeNull();
      expect(markDetail).not.toBeNull();
      expect(markDetail!.steps).toHaveLength(7);

      const evaluation: FormulaChapterPairEvaluation = {
        id: pairRow.id,
        formulaId: pairRow.formulaId,
        left: pairRow.left,
        right: pairRow.right,
        evaluationStatus: pairRow.evaluationStatus,
        sourceThemeChainRevisionId: pairRow.sourceThemeChainRevisionId,
        sourceThemeChainStatus: pairRow.sourceThemeChainStatus,
        reviewProvenance: pairRow.reviewProvenance,
        sharedThemeCount: markDetail!.steps.length,
      };
      const detail: FormulaChapterPairDetail = { evaluation, chapterDetail: markDetail! };
      const nativeInput = {
        kind: "chapter-pair" as const,
        detail,
        expectedDatasetId: markDataset!.datasetId,
        expectedRevisionId: markOverview!.dataset.currentRevision.revisionId,
        chapterDetailRevisionId: markOverview!.dataset.currentRevision.revisionId,
        expectedChapterThemeId: markDetail!.chapterThemeId,
        overview: markOverview!,
        datasetNotes: markNotes,
      };
      const nativeModel = validateThemeChainPresentation(presentNativeThemeChain(nativeInput));
      expect(nativeModel.navigationItems).toHaveLength(1);
      expect(nativeModel.navigationItems[0]!.steps).toHaveLength(7);

      const n755Payload = {
        formulaId: evaluation.formulaId,
        pairId: evaluation.id,
        datasetId: markDataset!.datasetId,
        revisionId: markOverview!.dataset.currentRevision.revisionId,
        evaluation,
        chapterDetail: markDetail!,
        overview: markOverview!,
        notes: markNotes,
      };
      const n755Workbook = await xlsxRoundtrip(n755Payload, {
        chapters: [markDetail!],
        notes: markNotes,
        transitions: [...markDetail!.incomingTransitions, ...markDetail!.outgoingTransitions],
      });
      expect(n755Workbook.workbook.SheetNames).toContain("LosslessFields");
      expect(n755Workbook.reimported).toEqual(n755Payload);
      const n755Restored = n755Workbook.reimported as typeof n755Payload;
      expect(n755Restored.chapterDetail.steps).toHaveLength(7);
      expect(n755Restored.evaluation.formulaId).toBe("formula-translation-n-plus-644");
      expect(n755Restored.datasetId).toBe("dataset:mark-2kings-1-16");
      expect(n755Restored.revisionId).toBe("revision:mark-2kings-1-16:3");

      const luke = await openReviewed("luke-1samuel-1-21");
      n755HashBefore = createHash("sha256").update(luke.databaseBytes).digest("hex");
      n755ManifestHashBefore = createHash("sha256").update(luke.manifestBytes).digest("hex");
      try {
        const [lukeDataset] = await luke.reader.listDatasets();
        expect(lukeDataset).toBeDefined();
        expect(lukeDataset!.datasetId).toBe("dataset:luke-1samuel-1-21");
        const lukeOverview = await luke.reader.loadOverview(lukeDataset!.datasetId);
        expect(lukeOverview).not.toBeNull();
        const lukeChapters: ReviewedChapterThemeDetail[] = [];
        for (const summary of lukeOverview!.chapters) {
          const chapter = await luke.reader.loadChapter(lukeDataset!.datasetId, summary.sequenceNo);
          if (chapter) lukeChapters.push(chapter);
        }
        const lukeNotes = await luke.reader.listNotes(lukeDataset!.datasetId);
        expect(lukeChapters).toHaveLength(21);
        expect(formalStepCount(lukeChapters)).toBe(149);

        const syntheticCandidate: ThemeChainResearchCandidatePresentation = {
          id: "candidate:xlsx-synthetic:01:A01",
          candidateNumber: "A01",
          chapterThemeId: "chapter-theme:xlsx-synthetic:01",
          status: "候选（未确认）",
          candidateClass: "RESEARCH_CANDIDATE",
          formalStepClass: "NOT_CONFIRMED_STEP",
          sourceReference: "SYNTHETIC_TEST_DATA:1:1-3",
          scriptureGroups: [{
            id: "candidate:xlsx-synthetic:01:A01:scripture-1",
            label: "SYNTHETIC_TEST_DATA scripture",
            passages: [{
              id: "candidate:xlsx-synthetic:01:A01:passage-1",
              workCode: "CUVS",
              bookNumber: 1,
              chapterNumber: 1,
              absoluteChapterNumber: 1,
              verseStart: 1,
              verseEnd: 3,
              displayReference: "TEST 1:1-3",
              navigation: {
                kind: "supported",
                target: {
                  workCode: "CUVS",
                  absoluteChapterNumber: 1,
                  requestedVerseRange: { verseStart: 1, verseEnd: 3 },
                },
              },
              provenance: {
                authority: "REVIEWED",
                sourceId: lukeDataset!.datasetId,
                revisionId: lukeOverview!.dataset.currentRevision.revisionId,
                datasetId: lukeDataset!.datasetId,
              },
            }],
            provenance: {
              authority: "REVIEWED",
              sourceId: lukeDataset!.datasetId,
              revisionId: lukeOverview!.dataset.currentRevision.revisionId,
              datasetId: lukeDataset!.datasetId,
            },
          }],
          evidenceStrength: "中",
          observations: ["SYNTHETIC_TEST_DATA:member observation"],
          counterevidence: ["SYNTHETIC_TEST_DATA:boundary counterevidence"],
          limitations: ["SYNTHETIC_TEST_DATA:explicit limitation"],
          provenance: {
            authority: "REVIEWED",
            sourceId: lukeDataset!.datasetId,
            revisionId: lukeOverview!.dataset.currentRevision.revisionId,
            datasetId: lukeDataset!.datasetId,
          },
        };

        const lukePayload = {
          datasetId: lukeDataset!.datasetId,
          revisionId: lukeOverview!.dataset.currentRevision.revisionId,
          overview: lukeOverview!,
          chapters: lukeChapters,
          notes: lukeNotes,
          candidates: [syntheticCandidate],
          syntheticMarker: "SYNTHETIC_TEST_DATA",
        };
        const lukeWorkbook = await xlsxRoundtrip(lukePayload, {
          chapters: lukeChapters,
          notes: lukeNotes,
          transitions: lukeOverview!.transitions,
          candidates: [syntheticCandidate],
        });
        expect(lukeWorkbook.workbook.SheetNames).toContain("LosslessFields");
        expect(lukeWorkbook.reimported).toEqual(lukePayload);
        const lukeRestored = lukeWorkbook.reimported as typeof lukePayload;
        expect(lukeRestored.chapters).toHaveLength(21);
        expect(formalStepCount(lukeRestored.chapters)).toBe(149);
        expect(lukeRestored.candidates).toHaveLength(1);
        expect(lukeRestored.candidates[0]!.id).toBe("candidate:xlsx-synthetic:01:A01");
        expect(lukeRestored.candidates[0]!.id).toContain("xlsx-synthetic");
        expect(lukeRestored.candidates[0]!.provenance.sourceId).toBe("dataset:luke-1samuel-1-21");
        expect(lukeRestored.candidates[0]!.formalStepClass).toBe("NOT_CONFIRMED_STEP");

        const lukePresentation = validateThemeChainPresentation(presentReviewedThemeChain({
          overview: lukeRestored.overview,
          chapterDetailsRevisionId: lukeRestored.revisionId,
          chapters: lukeRestored.chapters,
          notes: lukeRestored.notes,
          researchCandidates: lukeRestored.candidates,
        }));
        expect(lukePresentation.navigationItems).toHaveLength(21);
        expect(lukePresentation.navigationItems.reduce((sum, item) => sum + item.steps.length, 0)).toBe(149);
        expect(lukePresentation.researchCandidates).toHaveLength(1);
        expect(lukePresentation.researchCandidates![0]!.id).not.toBe(lukePresentation.navigationItems[0]!.steps[0]!.id);
      } finally {
        await luke.reader.dispose();
      }

      expect(createHash("sha256").update(luke.databaseBytes).digest("hex")).toBe(n755HashBefore);
      expect(createHash("sha256").update(luke.manifestBytes).digest("hex")).toBe(n755ManifestHashBefore);
    } finally {
      await mark.reader.dispose();
    }
    expect(createHash("sha256").update(mark.databaseBytes).digest("hex")).toBe(markHashBefore);
    expect(createHash("sha256").update(mark.manifestBytes).digest("hex")).toBe(markManifestHashBefore);
  }, 120000);
});
