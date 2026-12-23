import { readFile } from "node:fs/promises";
import { basename } from "node:path";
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
import { prepareReviewedThemeRevision } from "./reviewedThemeChainPrepared.js";
import { DEFAULT_SOURCE_PROVIDER } from "./reviewedThemeChainValidation.js";
import { fail, normalizeChapterStatus, normalizeStrengthLabel, normalizeStepRowType, validatePreparedModelForPublication } from "./reviewedThemeChainValidation.js";

export const IMPORTER_VERSION_V1 = "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1";
export const IMPORTER_VERSION_V2 = "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2";
export const IMPORTER_VERSION_V3 = "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3";

export function importerVersionForRevision(revisionNumber: number): string {
  if (revisionNumber === 1) return IMPORTER_VERSION_V1;
  if (revisionNumber === 2) return IMPORTER_VERSION_V2;
  if (revisionNumber === 3) return IMPORTER_VERSION_V3;
  throw new Error(`Unsupported reviewed Theme Chain revision: ${revisionNumber}`);
}

export const IMPORTER_VERSION = IMPORTER_VERSION_V1;

export interface WorkbookInspection {
  readonly sourceFile: string;
  readonly sourceSha256: string;
  readonly fileSize: number;
  readonly worksheets: unknown[];
  readonly tables: Record<string, readonly string[]>;
  readonly tableMetadataStatus: Record<string, "DECLARED_TABLE_FOUND" | "NO_DECLARED_TABLE" | "TABLE_METADATA_UNAVAILABLE">;
  readonly declaredTableMetadata: Record<string, readonly { readonly tableName: string; readonly ref: string }[]>;
  readonly businessRanges: Record<string, { readonly startRow: number; readonly endRow: number }>;
  readonly businessRowCounts: Record<string, number>;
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
  const names = actual.slice(0, expected.length).map((value) => text(value));
  if (actual.length !== expected.length ||
    new Set(names).size !== expected.length ||
    names.some((value) => value === null) ||
    expected.some((value) => !names.includes(value))) {
    fail("HEADER_MISMATCH", "Workbook header does not match the frozen contract.", { sheet, actual, expected });
  }
}

function headerIndexes(actual: readonly unknown[], expected: readonly string[], sheet: string): Record<string, number> {
  exactHeader(actual, expected, sheet);
  const result: Record<string, number> = {};
  for (let index = 0; index < actual.length; index += 1) {
    const name = text(actual[index]);
    if (name) result[name] = index;
  }
  return result;
}

function getRows(workbook: XLSX.WorkBook, sheetName: string): unknown[][] {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) fail("WORKSHEET_MISSING", "Required worksheet is missing.", { sheet: sheetName });
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, blankrows: true }) as unknown[][];
}

export type DeclaredTableMetadataStatus =
  | "DECLARED_TABLE_FOUND"
  | "NO_DECLARED_TABLE"
  | "TABLE_METADATA_UNAVAILABLE";

export interface DeclaredTableMetadata {
  readonly tableName: string;
  readonly ref: string;
}

export async function readReviewedThemeChainTableMetadata(sourceFile: string): Promise<{
  readonly tables: Record<string, readonly string[]>;
  readonly status: Record<string, DeclaredTableMetadataStatus>;
  readonly metadata: Record<string, readonly DeclaredTableMetadata[]>;
}> {
  const bytes = await readFile(sourceFile);
  const zip = await JSZip.loadAsync(bytes);
  const workbookXml = await zip.file("xl/workbook.xml")?.async("text");
  const relsXml = await zip.file("xl/_rels/workbook.xml.rels")?.async("text");
  const tables: Record<string, readonly string[]> = {};
  const status: Record<string, DeclaredTableMetadataStatus> = {};
  const metadata: Record<string, readonly DeclaredTableMetadata[]> = {};
  if (!workbookXml || !relsXml) {
    return { tables, status, metadata };
  }

  const resolvePackagePath = (baseFile: string, target: string): string => {
    const cleanTarget = target.replace(/\\/gu, "/").replace(/^\/+/u, "");
    if (cleanTarget.startsWith("xl/")) return cleanTarget;
    const baseParts = baseFile.split("/").slice(0, -1);
    for (const part of cleanTarget.split("/")) {
      if (part === "..") baseParts.pop();
      else if (part !== ".") baseParts.push(part);
    }
    return baseParts.join("/");
  };

  const sheetTargets = new Map<string, string>();
  for (const match of relsXml.matchAll(/<Relationship\b[^>]*\/?>/gu)) {
    const tag = match[0];
    const id = /\bId="([^"]+)"/u.exec(tag)?.[1];
    const target = /\bTarget="([^"]+)"/u.exec(tag)?.[1];
    if (id && target) sheetTargets.set(id, target);
  }
  const result: Record<string, readonly string[]> = {};
  const statusResult: Record<string, DeclaredTableMetadataStatus> = {};
  const metadataResult: Record<string, readonly DeclaredTableMetadata[]> = {};
  const workbookSheetNames: string[] = [];
  for (const match of workbookXml.matchAll(/<sheet\b[^>]*>/gu)) {
    const tag = match[0];
    const sheetName = /\bname="([^"]+)"/u.exec(tag)?.[1];
    const relationshipId = /\br:id="([^"]+)"/u.exec(tag)?.[1];
    if (!sheetName) continue;
    workbookSheetNames.push(sheetName);
    if (!relationshipId) {
      statusResult[sheetName] = "TABLE_METADATA_UNAVAILABLE";
      continue;
    }
    const relationshipTarget = sheetTargets.get(relationshipId);
    if (!relationshipTarget) {
      statusResult[sheetName] = "TABLE_METADATA_UNAVAILABLE";
      continue;
    }
    const sheetFile = resolvePackagePath("xl/workbook.xml", relationshipTarget);
    const sheetFileName = sheetFile.split("/").pop();
    if (!sheetFileName) {
      statusResult[sheetName] = "TABLE_METADATA_UNAVAILABLE";
      continue;
    }
    const worksheetRelsFile = `${sheetFile.slice(0, -sheetFileName.length)}_rels/${sheetFileName}.rels`;
    const worksheetRels = await zip.file(worksheetRelsFile)?.async("text");
    const refs: string[] = [];
    const found: DeclaredTableMetadata[] = [];
    if (!worksheetRels) {
      statusResult[sheetName] = "TABLE_METADATA_UNAVAILABLE";
    } else {
      for (const rel of worksheetRels.matchAll(/<Relationship\b[^>]*\/?>/gu)) {
        const tag = rel[0];
        if (!/Type="[^"]*\/table"/u.test(tag)) continue;
        const tableTarget = /\bTarget="([^"]+)"/u.exec(tag)?.[1];
        if (!tableTarget) continue;
        const tableFile = resolvePackagePath(sheetFile, tableTarget);
        const tableXml = await zip.file(tableFile)?.async("text");
        if (!tableXml) {
          statusResult[sheetName] = "TABLE_METADATA_UNAVAILABLE";
          continue;
        }
        const tableTag = /<table\b[^>]*>/u.exec(tableXml)?.[0];
        const ref = tableTag?.match(/\bref="([^"]+)"/u)?.[1];
        const tableName = tableTag?.match(/\bname="([^"]+)"/u)?.[1];
        if (ref && tableName) {
          refs.push(ref);
          found.push({ tableName, ref });
        } else {
          statusResult[sheetName] = "TABLE_METADATA_UNAVAILABLE";
        }
      }
    }
    result[sheetName] = refs;
    metadataResult[sheetName] = found;
    if (found.length > 0) statusResult[sheetName] = "DECLARED_TABLE_FOUND";
    else if (refs.length === 0 && worksheetRels && !statusResult[sheetName]) statusResult[sheetName] = "NO_DECLARED_TABLE";
    else if (!statusResult[sheetName]) statusResult[sheetName] = "NO_DECLARED_TABLE";
  }
  for (const sheetName of workbookSheetNames) {
    if (!statusResult[sheetName]) statusResult[sheetName] = "NO_DECLARED_TABLE";
  }
  return { tables: result, status: statusResult, metadata: metadataResult };
}

export async function inspectReviewedThemeChainWorkbook(sourceFile: string, sourceSha256: string, fileSize: number): Promise<{ readonly workbook: XLSX.WorkBook; readonly inspection: WorkbookInspection }> {
  const sourceBytes = await readFile(sourceFile);
  const workbook = XLSX.read(sourceBytes, { type: "buffer", cellFormula: true, cellStyles: true });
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
  const tableMetadata = await readReviewedThemeChainTableMetadata(sourceFile);
  const tables = tableMetadata.tables;
  const tableMetadataStatus = tableMetadata.status;
  const declaredTableMetadata = tableMetadata.metadata;
  const businessRanges: Record<string, { startRow: number; endRow: number }> = {};
  const businessRowCounts: Record<string, number> = {};
  const mismatches: Array<{ sheet: string; declared: readonly string[]; populated: string }> = [];
  const rowTypes: Array<{ sheet: string; row: number; value: string }> = [];
  const strengthLabels: Array<{ sheet: string; row: number; label: string }> = [];
  const referenceSamples: Array<{ sheet: string; row: number; member: string; reference: string }> = [];
  for (let sequence = 1; sequence <= 16; sequence += 1) {
    const sheetName = `${String(sequence).padStart(2, "0")}_第${sequence}章`;
    if (!tableMetadataStatus[sheetName]) tableMetadataStatus[sheetName] = "TABLE_METADATA_UNAVAILABLE";
    const rows = getRows(workbook, sheetName);
    const chapterHeader = headerIndexes(rows[0] ?? [], ["类型", "焦点", "马可位置", "马可观察", "王下位置", "王下观察", "互补/呼应", "强度", "谜语/异常", "简要解读"], sheetName);
    let lastBusinessRow = 1;
    let populatedCount = 0;
    for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
      const row = rows[rowIndex];
      if (row?.some((value) => text(value) !== null)) {
        lastBusinessRow = rowIndex + 1;
        populatedCount += 1;
      }
      const rowType = text(row?.[chapterHeader["类型"]]);
      if (rowType) rowTypes.push({ sheet: sheetName, row: rowIndex + 1, value: rowType });
      const strength = text(row?.[chapterHeader["强度"]]);
      if (strength) strengthLabels.push({ sheet: sheetName, row: rowIndex + 1, label: strength });
      for (const [headerName, member] of [["马可位置", "MARK"], ["王下位置", "SECOND_KINGS"]] as const) {
        const index = chapterHeader[headerName];
        const reference = text(row?.[index]);
        if (reference) referenceSamples.push({ sheet: sheetName, row: rowIndex + 1, member, reference });
      }
    }
    businessRanges[sheetName] = { startRow: 2, endRow: lastBusinessRow };
    businessRowCounts[sheetName] = populatedCount;
    const declared = tables[sheetName] ?? [];
    const populated = `A1:J${lastBusinessRow}`;
    if (tableMetadataStatus[sheetName] === "DECLARED_TABLE_FOUND" &&
      (declared.length === 0 || declared.some((range) => range !== populated))) {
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
      tableMetadataStatus,
      declaredTableMetadata,
      businessRanges,
      businessRowCounts,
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

export async function parseReviewedThemeChainWorkbook(
  sourceFile: string,
  sourceSha256: string,
  fileSize: number,
  revisionNumber: number = 1,
  sourceProvider: string = DEFAULT_SOURCE_PROVIDER,
  createdAt: string | null = null,
): Promise<{ readonly model: PreparedReviewedThemeDatasetModel; readonly inspection: WorkbookInspection; readonly tableRangeMismatchCount: number; readonly populatedBusinessRowCount: number; readonly importedBusinessRowCount: number }> {
  const { workbook, inspection } = await inspectReviewedThemeChainWorkbook(sourceFile, sourceSha256, fileSize);
  const themeRows = getRows(workbook, "01_主题总表");
  const compactRows = getRows(workbook, "01_复核总表_正序去重");
  const themeHeader = headerIndexes(themeRows[0] ?? [], ["章", "共同主题词", "共同问题", "列王纪下扣题", "马可福音平行", "状态", "软件短标签", "推进到下一章"], "01_主题总表");
  const compactHeader = headerIndexes(compactRows[0] ?? [], ["章", "冻结/候选主题", "共同问题", "王下正序动作链", "马可正序动作链", "去重边界/反证", "状态"], "01_复核总表_正序去重");
  const compactByChapter = new Map<number, unknown[]>();
  for (const row of compactRows.slice(1)) {
    const chapterValue = row[compactHeader["章"]];
    const chapter = typeof chapterValue === "number" ? chapterValue : Number(String(chapterValue ?? "").trim());
    if (chapter >= 1 && chapter <= 16) compactByChapter.set(chapter, row);
  }
  const statusConsistency: Array<{ chapter: number; themeStatus: string; compactStatus: string }> = [];
  const chapterResearchStatuses: Array<{ chapter: number; status: string }> = [];
  const chapters: Array<PreparedReviewedThemeDatasetModel["chapters"][number]> = [];
  const populatedBusinessRowCount = Object.values(inspection.businessRowCounts).reduce((sum, count) => sum + count, 0);
  let importedBusinessRowCount = 0;
  for (let sequence = 1; sequence <= 16; sequence += 1) {
    const themeRow = themeRows.find((row) => Number(row[themeHeader["章"]]) === sequence);
    const compactRow = compactByChapter.get(sequence);
    if (!themeRow || !compactRow) fail("CHAPTER_SUMMARY_MISSING", "Required chapter summary row is missing.", { chapter: sequence });
    const themeStatus = normalizeChapterStatus(text(themeRow[themeHeader["状态"]]), { sheet: "01_主题总表", row: sequence + 1 });
    const compactStatus = normalizeChapterStatus(text(compactRow[compactHeader["状态"]]), { sheet: "01_复核总表_正序去重", row: sequence + 1 });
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
    const themeName = text(themeRow[themeHeader["共同主题词"]]);
    const commonQuestion = text(themeRow[themeHeader["共同问题"]]);
    const shortLabel = text(themeRow[themeHeader["软件短标签"]]);
    if (!themeName || !commonQuestion || !shortLabel) {
      fail("CHAPTER_SUMMARY_FIELD_MISSING", "Required chapter summary field is missing.", { chapter: sequence });
    }
    const chapterSheet = `${String(sequence).padStart(2, "0")}_第${sequence}章`;
    const chapterRows = getRows(workbook, chapterSheet);
    const chapterHeader = headerIndexes(chapterRows[0] ?? [], ["类型", "焦点", "马可位置", "马可观察", "王下位置", "王下观察", "互补/呼应", "强度", "谜语/异常", "简要解读"], chapterSheet);
    const steps: Array<PreparedReviewedThemeDatasetModel["chapters"][number]["steps"][number]> = [];
    let displayOrder = 0;
    const stepNumbers = new Set<number>();
    for (let rowIndex = 1; rowIndex < chapterRows.length; rowIndex += 1) {
      const row = chapterRows[rowIndex];
      if (!row?.some((value) => text(value) !== null)) continue;
      importedBusinessRowCount += 1;
      const normalized = normalizeStepRowType(text(row[chapterHeader["类型"]]), { sheet: chapterSheet, row: rowIndex + 1, value: text(row[chapterHeader["类型"]]) });
      if (normalized.stepNo !== null) {
        if (stepNumbers.has(normalized.stepNo)) fail("DUPLICATE_STEP_NUMBER", "Repeated Step number must be reported.", { sheet: chapterSheet, row: rowIndex + 1, stepNo: normalized.stepNo });
        stepNumbers.add(normalized.stepNo);
      }
      displayOrder += 1;
      const strength = normalizeStrengthLabel(text(row[chapterHeader["强度"]]));
      const markReference = parseReviewedThemeReference(text(row[chapterHeader["马可位置"]]), "MARK", sequence, displayOrder, revisionNumber);
      const kingsReference = parseReviewedThemeReference(text(row[chapterHeader["王下位置"]]), "SECOND_KINGS", sequence, displayOrder, revisionNumber);
      const themeStepId = stepId(sequence, displayOrder, revisionNumber);
      steps.push({
        themeStepId,
        rowType: normalized.rowType,
        sourceRowType: text(row[0]) ?? "",
        stepNo: normalized.stepNo,
        focus: text(row[chapterHeader["焦点"]]) ?? "",
        correspondence: text(row[chapterHeader["互补/呼应"]]),
        strengthCode: strength.code,
        strengthLabel: strength.label,
        evidenceStrength: strength.code === "EXTREME" ? "EXTREME" :
          strength.code === "STRONG" ? "STRONG" :
          strength.code === "MEDIUM_STRONG" ? "MEDIUM_STRONG" :
          strength.code === "PARTIAL_SUPPORT" ? "MODERATE" :
          "UNCLASSIFIED",
        supportAssessment: strength.code === "PARTIAL_SUPPORT" ? "PARTIAL_SUPPORT" :
          strength.code === "NON_MATCH" ? "NON_MATCH" :
          strength.code === "INSUFFICIENT_EVIDENCE" ? "INSUFFICIENT_EVIDENCE" :
          "UNCLASSIFIED",
        anomaly: text(row[chapterHeader["谜语/异常"]]),
        interpretation: text(row[chapterHeader["简要解读"]]),
        displayOrder,
        sourceSheet: chapterSheet,
        sourceRow: rowIndex + 1,
        memberContent: [
          {
            stepMemberId: stepMemberId(sequence, displayOrder, "MARK", revisionNumber),
            memberId: memberId("MARK", revisionNumber),
            sourceReference: markReference.sourceReference || null,
            observation: text(row[chapterHeader["马可观察"]]),
            referenceKind: markReference.kind,
            anchors: markReference.anchors,
          },
          {
            stepMemberId: stepMemberId(sequence, displayOrder, "SECOND_KINGS", revisionNumber),
            memberId: memberId("SECOND_KINGS", revisionNumber),
            sourceReference: kingsReference.sourceReference || null,
            observation: text(row[chapterHeader["王下观察"]]),
            referenceKind: kingsReference.kind,
            anchors: kingsReference.anchors,
          },
        ],
      });
    }
    chapters.push({
      chapterThemeId: chapterThemeId(sequence, revisionNumber),
      sequenceNo: sequence,
      themeName,
      themeShortLabel: shortLabel,
      commonQuestion,
      compactQuestion: text(compactRow[compactHeader["共同问题"]]),
      boundaryCounterevidence: text(compactRow[compactHeader["去重边界/反证"]]),
      researchStatus: themeStatus,
      researchConfidence: "UNCLASSIFIED",
      displayOrder: sequence,
      sourceSheet: "01_主题总表",
      sourceRow: sequence + 1,
      memberContent: [
        {
          chapterMemberId: chapterMemberId(sequence, "MARK", revisionNumber),
          memberId: memberId("MARK", revisionNumber),
          chapterNumber: sequence,
          summary: text(themeRow[themeHeader["马可福音平行"]]) ?? "",
          actionChain: text(compactRow[compactHeader["马可正序动作链"]]),
        },
        {
          chapterMemberId: chapterMemberId(sequence, "SECOND_KINGS", revisionNumber),
          memberId: memberId("SECOND_KINGS", revisionNumber),
          chapterNumber: sequence,
          summary: text(themeRow[themeHeader["列王纪下扣题"]]) ?? "",
          actionChain: text(compactRow[compactHeader["王下正序动作链"]]),
        },
      ],
      steps,
      incomingTransitionIds: [],
      outgoingTransitionIds: [],
    });
  }
  const transitions: PreparedReviewedThemeTransition[] = [];
  for (let sequence = 1; sequence < 16; sequence += 1) {
    const themeRow = themeRows.find((row) => Number(row[themeHeader["章"]]) === sequence);
    const transition = text(themeRow?.[themeHeader["推进到下一章"]]);
    transitions.push({
      transitionId: transitionId(sequence, sequence + 1, revisionNumber),
      fromChapterThemeId: chapterThemeId(sequence, revisionNumber),
      toChapterThemeId: chapterThemeId(sequence + 1, revisionNumber),
      fromSequenceNo: sequence,
      toSequenceNo: sequence + 1,
      transitionLabel: transition ?? `Chapter ${sequence} to Chapter ${sequence + 1}`,
      explanation: null,
      strengthLabel: null,
    });
  }
  for (let index = 0; index < chapters.length; index += 1) {
    const sequence = index + 1;
    chapters[index] = {
      ...chapters[index],
      incomingTransitionIds: sequence === 1 ? [] : [transitionId(sequence - 1, sequence, revisionNumber)],
      outgoingTransitionIds: sequence === 16 ? [] : [transitionId(sequence, sequence + 1, revisionNumber)],
    };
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
    const suffix = revisionNumber === 1 ? "" : `:revision-${revisionNumber}`;
    notes.push({
      noteId: `note:mark-2kings-1-16:${String(rowIndex).padStart(3, "0")}${suffix}`,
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
      ...prepareReviewedThemeRevision({
      revisionId: revisionId(revisionNumber),
      revisionNumber,
      parentRevisionId: revisionNumber === 1 ? null : revisionId(revisionNumber - 1),
      supersedesRevisionId: revisionNumber === 1 ? null : revisionId(revisionNumber - 1),
      publicationStatus: "PUBLISHED",
      sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
      sourceFileName: revisionNumber >= 3 ? basename(sourceFile) : "冻结开发版 Excel.xlsx",
      sourceFileHash: sourceSha256,
      sourceProvider,
      importerVersion: importerVersionForRevision(revisionNumber),
      createdAt,
      }),
      sourceIdentities: [{
        sourceFileName: revisionNumber >= 3 ? basename(sourceFile) : "冻结开发版 Excel.xlsx",
        sourceFileHash: sourceSha256,
      }],
    },
    members: [
      { memberId: memberId("MARK", revisionNumber), memberKey: "MARK", workCode: "Mark", bookCode: "Mark", bookLabel: "Mark", startChapter: 1, endChapter: 16, canonicalOrder: 1 },
      { memberId: memberId("SECOND_KINGS", revisionNumber), memberKey: "SECOND_KINGS", workCode: "2Kgs", bookCode: "2Kgs", bookLabel: "2 Kings", startChapter: 1, endChapter: 16, canonicalOrder: 2 },
    ],
    chapters,
    transitions,
    notes,
  };
  const contentHash = hashReviewedThemeContent(model);
  const prepared = { ...model, revision: { ...model.revision, contentHash } };
  validatePreparedModelForPublication(prepared);
  if (populatedBusinessRowCount !== importedBusinessRowCount) {
    fail("BUSINESS_ROW_PARITY_FAILED", "Independent inspection and imported business row counts differ.");
  }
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
