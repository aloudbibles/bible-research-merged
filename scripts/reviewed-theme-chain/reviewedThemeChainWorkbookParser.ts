import { readFile } from "node:fs/promises";
import JSZip from "jszip";
import * as XLSX from "xlsx";
import {
  chapterMemberId,
  chapterThemeId,
  DATASET_CODE,
  DATASET_ID,
  memberId,
  revisionId,
  stepId,
  stepMemberId,
  transitionId,
} from "./reviewedThemeChainIds.js";
import { hashReviewedThemeContent, hashReviewedThemeBytes } from "./reviewedThemeChainCanonicalJson.js";
import { parseReviewedThemeReference } from "./reviewedThemeChainReferences.js";
import type {
  PreparedReviewedThemeDatasetModel,
  PreparedReviewedThemeNote,
  PreparedReviewedThemeTransition,
  ReviewedThemeNoteType,
} from "./reviewedThemeChainPrepared.js";
import { fail, normalizeChapterStatus, normalizeStrengthLabel, normalizeStepRowType, validatePreparedModel } from "./reviewedThemeChainValidation.js";

export const IMPORTER_VERSION = "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1";

export interface WorkbookInspection {
  readonly sourceFile: string;
  readonly sourceSha256: string;
  readonly fileSize: number;
  readonly worksheets: unknown[];
  readonly tables: Record<string, readonly string[]>;
  readonly businessRanges: Record<string, { readonly startRow: number; readonly endRow: number }>;
  readonly tableRangeMismatches: Array<{ readonly sheet: string; readonly declared: readonly string[]; readonly populated: string }>;
  readonly headers: Record<string, readonly unknown[]>;
  readonly rowTypes: unknown[];
  readonly chapterResearchStatuses: unknown[];
  readonly strengthLabels: unknown[];
  readonly referenceSamples: unknown[];
  readonly statusConsistency: unknown[];
  readonly warnings: string[];
}

function text(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const result = String(value).trim();
  return result.length > 0 ? result : null;
}

function exactHeader(actual: readonly unknown[], expected: readonly string[], sheet: string): void {
  if (actual.length !== expected.length || actual.some((value, index) => text(value) !== expected[index])) {
    fail("HEADER_MISMATCH", "Workbook header does not match the frozen contract.", { sheet, actual, expected });
  }
}

function getRows(workbook: XLSX.WorkBook, sheetName: string): unknown[][] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) fail("WORKSHEET_MISSING", "Required worksheet is missing.", { sheet: sheetName });
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, blankrows: true }) as unknown[][];
}

async function readTableRefs(sourceFile: string): Promise<Record<string, readonly string[]>> {
  const bytes = await readFile(sourceFile);
  const zip = await JSZip.loadAsync(bytes);
  const workbookXml = await zip.file("xl/workbook.xml")?.async("text");
  const relsXml = await zip.file("xl/_rels/workbook.xml.rels")?.async("text");
  if (!workbookXml || !relsXml) return {};
  const sheetTargets = new Map<string, string>();
  for (const match of relsXml.matchAll(/<Relationship[^>]*Id="([^"]*)"[^>]*Target="([^"]*)"[^>]*/gu)) {
    sheetTargets.set(match[1], match[2].replace(/^\.\.?\//u, ""));
  }
  const result: Record<string, readonly string[]> = {};
  for (const match of workbookXml.matchAll(/<sheet[^>]*name="([^"]*)"[^>]*r:id="([^"]*)"[^>]*\/?>/gu)) {
    const sheetName = match[1];
    const relationshipId = match[2];
    let target = sheetTargets.get(relationshipId);
    if (!target) continue;
    if (!target.startsWith("xl/")) target = `xl/${target}`;
    const sheetNumberMatch = /sheet(\d+)\.xml$/u.exec(target);
    if (!sheetNumberMatch) continue;
    const sheetFile = `xl/worksheets/sheet${sheetNumberMatch[1]}.xml`;
    const worksheetRelsFile = `xl/worksheets/_rels/sheet${sheetNumberMatch[1]}.xml.rels`;
    const worksheetRels = await zip.file(worksheetRelsFile)?.async("text");
    const refs: string[] = [];
    if (worksheetRels) {
      for (const rel of worksheetRels.matchAll(/<Relationship[^>]*Type="[^"]*\/table"[^>]*Target="([^"]*)"[^>]*/gu)) {
        const tableTarget = rel[1];
        const tableFile = tableTarget.startsWith("../")
          ? `xl/${tableTarget.slice(3)}`
          : `xl/tables/${tableTarget}`;
        const tableXml = await zip.file(tableFile)?.async("text");
        const ref = tableXml?.match(/<table[^>]*ref="([^"]+)"/u)?.[1];
        if (ref) refs.push(ref);
      }
    }
    result[sheetName] = refs;
  }
  return result;
}

export async function inspectReviewedThemeChainWorkbook(sourceFile: string, sourceSha256: string, fileSize: number): Promise<{ readonly workbook: XLSX.WorkBook; readonly inspection: WorkbookInspection }> {
  const sourceBytes = await readFile(sourceFile);
  const workbook = XLSX.read(sourceBytes, { type: "buffer", cellFormula: true, defval: null, cellStyles: true });
  const worksheets = workbook.SheetNames.map((name) => {
    const sheet = workbook.Sheets[name];
    const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
    return {
      name,
      hidden: workbook.Workbook?.Sheets?.find((entry) => entry.name === name)?.Hidden ?? 0,
      maxRow: range.e.r + 1,
      maxColumn: range.e.c + 1,
      usedRange: sheet["!ref"] ?? null,
      mergedCells: (sheet["!merges"] ?? []).map((range_) => XLSX.utils.encode_range(range_)),
      hiddenRows: (sheet["!rows"] ?? []).map((row, index) => row?.hidden ? index + 1 : null).filter((value): value is number => value !== null),
      hiddenColumns: (sheet["!cols"] ?? []).map((column, index) => column?.hidden ? index + 1 : null).filter((value): value is number => value !== null),
    };
  });
  const tables = await readTableRefs(sourceFile);
  const businessRanges: Record<string, { startRow: number; endRow: number }> = {};
  const mismatches: Array<{ sheet: string; declared: readonly string[]; populated: string }> = [];
  const rowTypes: Array<{ sheet: string; row: number; value: string }> = [];
  const strengthLabels: Array<{ sheet: string; row: number; label: string }> = [];
  const referenceSamples: Array<{ sheet: string; row: number; member: string; reference: string }> = [];
  for (let sequence = 1; sequence <= 16; sequence += 1) {
    const sheetName = `${String(sequence).padStart(2, "0")}_第${sequence}章`;
    const rows = getRows(workbook, sheetName);
    exactHeader(rows[0] ?? [], ["类型", "焦点", "马可位置", "马可观察", "王下位置", "王下观察", "互补/呼应", "强度", "谜语/异常", "简要解读"], sheetName);
    let lastBusinessRow = 1;
    let populatedCount = 0;
    for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
      const row = rows[rowIndex];
      if (row?.some((value) => text(value) !== null)) {
        lastBusinessRow = rowIndex + 1;
        populatedCount += 1;
      }
      const rowType = text(row?.[0]);
      if (rowType) rowTypes.push({ sheet: sheetName, row: rowIndex + 1, value: rowType });
      const strength = text(row?.[7]);
      if (strength) strengthLabels.push({ sheet: sheetName, row: rowIndex + 1, label: strength });
      for (const [index, member] of [[2, "MARK"], [4, "SECOND_KINGS"]] as const) {
        const reference = text(row?.[index]);
        if (reference) referenceSamples.push({ sheet: sheetName, row: rowIndex + 1, member, reference });
      }
    }
    businessRanges[sheetName] = { startRow: 2, endRow: lastBusinessRow };
    const declared = tables[sheetName] ?? [];
    const populated = `A1:J${lastBusinessRow}`;
    if (declared.length === 0 || declared.some((range) => range !== populated)) {
      mismatches.push({ sheet: sheetName, declared, populated });
    }
  }
  return {
    workbook,
    inspection: {
      sourceFile,
      sourceSha256,
      fileSize,
      worksheets,
      tables,
      businessRanges,
      tableRangeMismatches: mismatches,
      headers: {
        themeSummary: getRows(workbook, "01_主题总表")[0],
        compactSummary: getRows(workbook, "01_复核总表_正序去重")[0],
        chapter: getRows(workbook, "01_第1章")[0],
        notes: getRows(workbook, "19_说明与字段")[0],
      },
      rowTypes,
      chapterResearchStatuses: [],
      strengthLabels,
      referenceSamples,
      statusConsistency: [],
      warnings: mismatches.map((entry) => `TABLE_RANGE_MISMATCH:${entry.sheet}:${entry.declared.join(",")}:${entry.populated}`),
    },
  };
}

export async function parseReviewedThemeChainWorkbook(sourceFile: string, sourceSha256: string, fileSize: number): Promise<{ readonly model: PreparedReviewedThemeDatasetModel; readonly inspection: WorkbookInspection; readonly tableRangeMismatchCount: number; readonly populatedBusinessRowCount: number; readonly importedBusinessRowCount: number }> {
  const { workbook, inspection } = await inspectReviewedThemeChainWorkbook(sourceFile, sourceSha256, fileSize);
  const themeRows = getRows(workbook, "01_主题总表");
  const compactRows = getRows(workbook, "01_复核总表_正序去重");
  exactHeader(themeRows[0] ?? [], ["章", "共同主题词", "共同问题", "列王纪下扣题", "马可福音平行", "状态", "软件短标签", "推进到下一章"], "01_主题总表");
  exactHeader(compactRows[0] ?? [], ["章", "冻结/候选主题", "共同问题", "王下正序动作链", "马可正序动作链", "去重边界/反证", "状态"], "01_复核总表_正序去重");
  const compactByChapter = new Map<number, unknown[]>();
  for (const row of compactRows.slice(1)) {
    const chapter = typeof row[0] === "number" ? row[0] : Number(String(row[0] ?? "").trim());
    if (chapter >= 1 && chapter <= 16) compactByChapter.set(chapter, row);
  }
  const statusConsistency: Array<{ chapter: number; themeStatus: string; compactStatus: string }> = [];
  const chapterResearchStatuses: Array<{ chapter: number; status: string }> = [];
  const chapters: PreparedReviewedThemeDatasetModel["chapters"] = [];
  let populatedBusinessRowCount = 0;
  let importedBusinessRowCount = 0;
  for (let sequence = 1; sequence <= 16; sequence += 1) {
    const themeRow = themeRows.find((row) => Number(row[0]) === sequence);
    const compactRow = compactByChapter.get(sequence);
    if (!themeRow || !compactRow) fail("CHAPTER_SUMMARY_MISSING", "Required chapter summary row is missing.", { chapter: sequence });
    const themeStatus = normalizeChapterStatus(text(themeRow[5]), { sheet: "01_主题总表", row: sequence + 1 });
    const compactStatus = normalizeChapterStatus(text(compactRow[6]), { sheet: "01_复核总表_正序去重", row: sequence + 1 });
    if (themeStatus !== compactStatus) {
      fail("CHAPTER_STATUS_MISMATCH", "The two summary sheets disagree on chapter status.", {
        chapter: sequence,
        themeSheet: "01_主题总表",
        themeRow: sequence + 1,
        compactSheet: "01_复核总表_正序去重",
        compactRow: sequence + 1,
      });
    }
    statusConsistency.push({ chapter: sequence, themeStatus, compactStatus });
    chapterResearchStatuses.push({ chapter: sequence, status: themeStatus });
    const themeName = text(themeRow[1]);
    const commonQuestion = text(themeRow[2]);
    const shortLabel = text(themeRow[6]);
    if (!themeName || !commonQuestion || !shortLabel) {
      fail("CHAPTER_SUMMARY_FIELD_MISSING", "Required chapter summary field is missing.", { chapter: sequence });
    }
    const chapterSheet = `${String(sequence).padStart(2, "0")}_第${sequence}章`;
    const chapterRows = getRows(workbook, chapterSheet);
    const steps: PreparedReviewedThemeDatasetModel["chapters"][number]["steps"] = [];
    let displayOrder = 0;
    const stepNumbers = new Set<number>();
    for (let rowIndex = 1; rowIndex < chapterRows.length; rowIndex += 1) {
      const row = chapterRows[rowIndex];
      if (!row?.some((value) => text(value) !== null)) continue;
      populatedBusinessRowCount += 1;
      importedBusinessRowCount += 1;
      const normalized = normalizeStepRowType(text(row[0]), { sheet: chapterSheet, row: rowIndex + 1, value: text(row[0]) });
      if (normalized.stepNo !== null) {
        if (stepNumbers.has(normalized.stepNo)) fail("DUPLICATE_STEP_NUMBER", "Repeated Step number must be reported.", { sheet: chapterSheet, row: rowIndex + 1, stepNo: normalized.stepNo });
        stepNumbers.add(normalized.stepNo);
      }
      displayOrder += 1;
      const strength = normalizeStrengthLabel(text(row[7]));
      const markReference = parseReviewedThemeReference(text(row[2]), "MARK", sequence, displayOrder);
      const kingsReference = parseReviewedThemeReference(text(row[4]), "SECOND_KINGS", sequence, displayOrder);
      const themeStepId = stepId(sequence, displayOrder);
      steps.push({
        themeStepId,
        rowType: normalized.rowType,
        sourceRowType: text(row[0]) ?? "",
        stepNo: normalized.stepNo,
        focus: text(row[1]) ?? "",
        correspondence: text(row[6]),
        strengthCode: strength.code,
        strengthLabel: strength.label,
        anomaly: text(row[8]),
        interpretation: text(row[9]),
        displayOrder,
        sourceSheet: chapterSheet,
        sourceRow: rowIndex + 1,
        memberContent: [
          {
            stepMemberId: stepMemberId(sequence, displayOrder, "MARK"),
            memberId: memberId("MARK"),
            sourceReference: markReference.sourceReference || null,
            observation: text(row[3]),
            referenceKind: markReference.kind,
            anchors: markReference.anchors,
          },
          {
            stepMemberId: stepMemberId(sequence, displayOrder, "SECOND_KINGS"),
            memberId: memberId("SECOND_KINGS"),
            sourceReference: kingsReference.sourceReference || null,
            observation: text(row[5]),
            referenceKind: kingsReference.kind,
            anchors: kingsReference.anchors,
          },
        ],
      });
    }
    chapters.push({
      chapterThemeId: chapterThemeId(sequence),
      sequenceNo: sequence,
      themeName,
      themeShortLabel: shortLabel,
      commonQuestion,
      compactQuestion: text(compactRow[1]),
      boundaryCounterevidence: text(compactRow[5]),
      researchStatus: themeStatus,
      displayOrder: sequence,
      sourceSheet: "01_主题总表",
      sourceRow: sequence + 1,
      memberContent: [
        {
          chapterMemberId: chapterMemberId(sequence, "MARK"),
          memberId: memberId("MARK"),
          chapterNumber: sequence,
          summary: text(themeRow[4]) ?? "",
          actionChain: text(compactRow[4]),
        },
        {
          chapterMemberId: chapterMemberId(sequence, "SECOND_KINGS"),
          memberId: memberId("SECOND_KINGS"),
          chapterNumber: sequence,
          summary: text(themeRow[3]) ?? "",
          actionChain: text(compactRow[3]),
        },
      ],
      steps,
    });
  }
  const transitions: PreparedReviewedThemeTransition[] = [];
  for (let sequence = 1; sequence < 16; sequence += 1) {
    const themeRow = themeRows.find((row) => Number(row[0]) === sequence);
    const transition = text(themeRow?.[7]);
    transitions.push({
      transitionId: transitionId(sequence, sequence + 1),
      fromChapterThemeId: chapterThemeId(sequence),
      toChapterThemeId: chapterThemeId(sequence + 1),
      transitionLabel: transition ?? `Chapter ${sequence} to Chapter ${sequence + 1}`,
      explanation: null,
      strengthLabel: null,
    });
  }
  const noteRows = getRows(workbook, "19_说明与字段");
  const notes: PreparedReviewedThemeNote[] = [];
  for (let rowIndex = 1; rowIndex < noteRows.length; rowIndex += 1) {
    const title = text(noteRows[rowIndex]?.[0]);
    const content = text(noteRows[rowIndex]?.[1]);
    if (!title || !content) continue;
    let noteType: ReviewedThemeNoteType = "OTHER";
    const upper = title.toUpperCase();
    if (upper === "METHOD") noteType = "METHOD";
    else if (upper === "DISPLAY_GUIDANCE") noteType = "DISPLAY_GUIDANCE";
    else if (upper === "FIELD_GUIDANCE") noteType = "FIELD_GUIDANCE";
    else if (upper === "STEP_SUMMARY") noteType = "STEP_SUMMARY";
    else if (upper === "LIMITATION" || title.includes("限制")) noteType = "LIMITATION";
    else if (upper === "CROSS_CHAPTER_CHAIN") noteType = "CROSS_CHAPTER_CHAIN";
    else if (upper === "SOURCE") noteType = "SOURCE";
    notes.push({
      noteId: `note:mark-2kings-1-16:${String(rowIndex).padStart(3, "0")}`,
      chapterThemeId: null,
      noteType,
      title,
      content,
      displayOrder: rowIndex,
    });
  }
  const model: PreparedReviewedThemeDatasetModel = {
    dataset: { datasetId: DATASET_ID, datasetCode: DATASET_CODE, title: "Mark 1–16 and 2 Kings 1–16 Reviewed Theme Chain" },
    revision: {
      revisionId: revisionId(),
      revisionNumber: 1,
      publicationStatus: "PUBLISHED",
      sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
      sourceFileName: "冻结开发版 Excel.xlsx",
      sourceFileHash: sourceSha256,
      importerVersion: IMPORTER_VERSION,
      contentHash: "",
    },
    members: [
      { memberId: memberId("MARK"), memberKey: "MARK", workCode: "Mark", bookCode: "Mark", bookLabel: "Mark", startChapter: 1, endChapter: 16, canonicalOrder: 1 },
      { memberId: memberId("SECOND_KINGS"), memberKey: "SECOND_KINGS", workCode: "2Kgs", bookCode: "2Kgs", bookLabel: "2 Kings", startChapter: 1, endChapter: 16, canonicalOrder: 2 },
    ],
    chapters,
    transitions,
    notes,
  };
  const contentHash = hashReviewedThemeContent(model);
  const prepared = { ...model, revision: { ...model.revision, contentHash } };
  validatePreparedModel(prepared);
  return {
    model: prepared,
    inspection: {
      ...inspection,
      chapterResearchStatuses,
      statusConsistency,
    },
    tableRangeMismatchCount: inspection.tableRangeMismatches.length,
    populatedBusinessRowCount,
    importedBusinessRowCount,
  };
}
