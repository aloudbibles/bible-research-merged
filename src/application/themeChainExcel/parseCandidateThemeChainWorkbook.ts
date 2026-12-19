import * as XLSX from "xlsx";
import type {
  CandidateDataset,
  ThemeChainImportChapter,
} from "../../platform/sqlite/SqliteThemeChainImportStaging.js";
import type {
  ThemeChainFieldProvenance,
  ThemeChainResearchCandidatePresentation,
  ThemeChainScriptureGroupPresentation,
} from "../themeChainPresentation/ThemeChainPresentationModel.js";
import { makeProvenance, makeScriptureGroup } from "../themeChainPresentation/presentationPrimitives.js";
import { parseThemeChainFormulaOffset, validateThemeChainAbsoluteChapterPairs } from "./validateThemeChainAbsoluteChapterPairs.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";

export interface CandidateThemeChainParseError {
  readonly sheet: string;
  readonly row: number | null;
  readonly column: string | null;
  readonly code:
    | "MISSING_SHEET"
    | "MISSING_COLUMN"
    | "DUPLICATE_COLUMN"
    | "UNKNOWN_COLUMN"
    | "UNNAMED_COLUMN_WITH_DATA"
    | "UNKNOWN_REFERENCE"
    | "INVALID_CANDIDATE"
    | "DUPLICATE_CANDIDATE_ID"
    | "INVALID_CHAPTER_ID"
    | "INVALID_PROVENANCE"
    | "ABSOLUTE_CHAPTER_VALIDATION"
    | "MISSING_PAIR"
    | "DUPLICATE_PAIR"
    | "UNKNOWN_BOOK"
    | "INVALID_CHAPTER"
    | "DIFFERENCE_MISMATCH"
    | "FORMULA_MISMATCH";
  readonly message: string;
}

export interface CandidateThemeChainWorkbookMetadata {
  readonly sourceFileName: string;
  readonly sourceHash: string | null;
  readonly workbookSheetNames: readonly string[];
  readonly sheetRowCounts: Readonly<Record<string, number>>;
  readonly absoluteChapterValidation?: import("./validateThemeChainAbsoluteChapterPairs.js").ThemeChainAbsoluteChapterValidation;
  readonly formulaId: string;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly candidateCount: number;
  readonly formalStepCount: number;
}

export interface CandidateThemeChainParseOptions {
  readonly workbook: XLSX.WorkBook;
  readonly sourceFileName: string;
  readonly sourceHash?: string;
  readonly targetFormulaExpression?: string;
}

export type CandidateThemeChainParseResult =
  | {
      readonly ok: true;
      readonly dataset: CandidateDataset;
      readonly metadata: CandidateThemeChainWorkbookMetadata;
    }
  | {
      readonly ok: false;
      readonly errors: readonly CandidateThemeChainParseError[];
    };

export class CandidateThemeChainWorkbookParseError extends Error {
  readonly errors: readonly CandidateThemeChainParseError[];

  constructor(errors: readonly CandidateThemeChainParseError[]) {
    super(errors.map((error) =>
      `${error.sheet}${error.row === null ? "" : `!row=${error.row}`}${error.column === null ? "" : `!${error.column}`}: ${error.code}: ${error.message}`,
    ).join("\n"));
    this.name = "CandidateThemeChainWorkbookParseError";
    this.errors = errors;
  }
}

function text(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = value.trim();
  return normalized.length === 0 ? null : normalized;
}

function stringValue(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function sheetRows(workbook: XLSX.WorkBook, name: string): unknown[][] {
  const sheet = workbook.Sheets[name];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: null,
    raw: true,
  }) as unknown[][];
}

function headersAndRows(
  workbook: XLSX.WorkBook,
  sheetName: string,
  requiredColumns: readonly string[],
  errors: CandidateThemeChainParseError[],
  allowedColumns?: readonly string[],
): { readonly headers: readonly string[]; readonly rows: readonly unknown[][] } {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) {
    errors.push({
      sheet: sheetName,
      row: null,
      column: null,
      code: "MISSING_SHEET",
      message: "The required research sheet is missing.",
    });
    return { headers: [], rows: [] };
  }

  const rows = sheetRows(workbook, sheetName);
  const headers = (rows[0] ?? []).map((value) => stringValue(value));
  const occurrences = new Map<string, number>();
  headers.forEach((header, index) => {
    if (header.length === 0) {
      const hasData = rows.slice(1).some((row) => row[index] !== null && row[index] !== undefined && stringValue(row[index]).length > 0);
      if (hasData) {
        errors.push({
          sheet: sheetName,
          row: null,
          column: null,
          code: "UNNAMED_COLUMN_WITH_DATA",
          message: `Column ${index + 1} has data but no title.`,
        });
      }
      return;
    }
    occurrences.set(header, (occurrences.get(header) ?? 0) + 1);
  });
  for (const [header, count] of occurrences) {
    if (count > 1) {
      errors.push({
        sheet: sheetName,
        row: 1,
        column: header,
        code: "DUPLICATE_COLUMN",
        message: `The column title occurs ${count} times.`,
      });
    }
  }
  for (const required of requiredColumns) {
    if (!occurrences.has(required)) {
      errors.push({
        sheet: sheetName,
        row: 1,
        column: required,
        code: "MISSING_COLUMN",
        message: "The required workbook column is missing.",
      });
    }
  }
  if (allowedColumns) {
    const allowed = new Set(allowedColumns);
    for (const header of occurrences.keys()) {
      if (!allowed.has(header)) {
        errors.push({
          sheet: sheetName,
          row: 1,
          column: header,
          code: "UNKNOWN_COLUMN",
          message: "This workbook column is not mapped by the real N+447 parser.",
        });
      }
    }
  }
  return { headers, rows: rows.slice(1) };
}

function headerMap(headers: readonly string[]): ReadonlyMap<string, number> {
  return new Map(headers.map((header, index) => [header, index]));
}

function rowObject(headers: readonly string[], row: readonly unknown[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  headers.forEach((header, index) => {
    if (header.length > 0) result[header] = row[index] ?? null;
  });
  return result;
}

function dataRows(rows: readonly unknown[][]): readonly { rowNumber: number; row: readonly unknown[] }[] {
  return rows.map((row, index) => ({ rowNumber: index + 2, row }))
    .filter(({ row }) => row.some((value) => value !== null && value !== undefined && stringValue(value).length > 0));
}

function normalizeReferenceText(value: string): string {
  return value
    .replace(/[～−–—]/gu, "-")
    .replace(/[，,]/gu, "、")
    .replace(/[：]/gu, ":")
    .replace(/[（）]/gu, "");
}

interface ScriptureRangeInput {
  readonly id: string;
  readonly workCode: string;
  readonly bookCode: string;
  readonly startChapter: number;
  readonly endChapter: number;
  readonly startVerse: number | null;
  readonly endVerse: number | null;
  readonly sourceReference: string;
}

function parseOneReference(
  rawReference: string,
  candidateId: string,
  side: "A" | "B",
): { readonly ranges: readonly ScriptureRangeInput[]; readonly explicit: boolean } {
  const normalized = normalizeReferenceText(rawReference);
  if (/未提供|无对应|未给|—|^-$|待研究/u.test(normalized)) {
    return { ranges: [], explicit: false };
  }

  const ranges: ScriptureRangeInput[] = [];
  const segments = normalized.split(/[；;]/u).map((segment) => segment.trim()).filter(Boolean);
  for (const segment of segments) {
    const genericCandidates = CANONICAL_BOOKS
      .flatMap((book) => [
        { book, name: book.title },
        { book, name: book.abbreviation },
        { book, name: book.osisId },
      ])
      .sort((left, right) => right.name.length - left.name.length);
    for (const candidate of genericCandidates) {
      const escapedName = candidate.name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
      const genericMatch = segment.match(new RegExp(`^\\s*${escapedName}\\s*(\\d+)\\s*[:：]?\\s*(.*)$`, "iu"));
      if (!genericMatch) continue;
      const chapter = Number(genericMatch[1]);
      const body = genericMatch[2]!.replace(/跨章|\(.*?\)/gu, "").trim();
      if (!Number.isSafeInteger(chapter) || chapter < 1 || chapter > candidate.book.chapterCount) continue;
      if (body.length === 0) {
        ranges.push({
          id: `${candidateId}:${side}:whole:${chapter}`,
          workCode: "CUVS",
          bookCode: candidate.book.osisId,
          startChapter: chapter,
          endChapter: chapter,
          startVerse: null,
          endVerse: null,
          sourceReference: rawReference,
        });
        continue;
      }
      for (const part of body.split(/[、,]/u).map((value) => value.trim()).filter(Boolean)) {
        const rangeMatch = part.match(/^(\d+)(?:-(\d+))?/u);
        if (!rangeMatch) continue;
        const startVerse = Number(rangeMatch[1]);
        const endVerse = rangeMatch[2] === undefined ? startVerse : Number(rangeMatch[2]);
        if (!Number.isSafeInteger(startVerse) || !Number.isSafeInteger(endVerse) || startVerse < 1 || endVerse < startVerse) continue;
        ranges.push({
          id: `${candidateId}:${side}:${chapter}:${startVerse}-${endVerse}`,
          workCode: "CUVS",
          bookCode: candidate.book.osisId,
          startChapter: chapter,
          endChapter: chapter,
          startVerse,
          endVerse,
          sourceReference: rawReference,
        });
      }
      break;
    }
    const matches = [...segment.matchAll(/([赛得])(\d+)\s*[:：]?\s*([^赛得；;]*)/gu)];
    for (const match of matches) {
      const bookMarker = match[1]!;
      const bookCode = bookMarker.includes("赛") ? "Isa" : "Ruth";
      const chapter = Number(match[2]);
      const body = match[3]!.replace(/跨章|\(.*?\)/gu, "").trim();
      if (!Number.isSafeInteger(chapter) || chapter < 1) continue;
      if (body.length === 0) {
        ranges.push({
          id: `${candidateId}:${side}:whole:${chapter}`,
          workCode: "CUVS",
          bookCode,
          startChapter: chapter,
          endChapter: chapter,
          startVerse: null,
          endVerse: null,
          sourceReference: rawReference,
        });
        continue;
      }
      for (const part of body.split(/[、,]/u).map((value) => value.trim()).filter(Boolean)) {
        const rangeMatch = part.match(/^(\d+)(?:-(\d+))?/u);
        if (!rangeMatch) continue;
        const startVerse = Number(rangeMatch[1]);
        const endVerse = rangeMatch[2] === undefined ? startVerse : Number(rangeMatch[2]);
        if (!Number.isSafeInteger(startVerse) || !Number.isSafeInteger(endVerse) || startVerse < 1 || endVerse < startVerse) continue;
        ranges.push({
          id: `${candidateId}:${side}:${chapter}:${startVerse}-${endVerse}`,
          workCode: "CUVS",
          bookCode,
          startChapter: chapter,
          endChapter: chapter,
          startVerse,
          endVerse,
          sourceReference: rawReference,
        });
      }
    }
  }
  return { ranges, explicit: true };
}

function parseScriptureGroups(
  candidateId: string,
  referenceA: string,
  referenceB: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainScriptureGroupPresentation[] {
  const groups: ThemeChainScriptureGroupPresentation[] = [];
  const entries: readonly { label: string; side: "A" | "B"; reference: string }[] = [
    { label: "经文A", side: "A", reference: referenceA },
    { label: "经文B", side: "B", reference: referenceB },
  ];
  for (const entry of entries) {
    const parsed = parseOneReference(entry.reference, candidateId, entry.side);
    if (!parsed.explicit || parsed.ranges.length === 0) continue;
    const group = makeScriptureGroup(
      `${candidateId}:${entry.side.toLowerCase()}`,
      entry.label,
      parsed.ranges,
      provenance,
    );
    if (group) groups.push(group);
  }
  return groups;
}

function chapterExtension(
  chapterRow: Record<string, unknown>,
  reviewRow: Record<string, unknown> | null,
  supplements: readonly Record<string, unknown>[],
): unknown {
  return {
    workbook: {
      chapterRow,
      reviewRow,
      supplements,
    },
  };
}

function scanWorkbookFormulaExpression(workbook: XLSX.WorkBook): string | null {
  const mappingSheet = workbook.Sheets["00_项目与映射"];
  if (!mappingSheet) return null;
  const rows = sheetRows(workbook, "00_项目与映射");
  for (const row of rows) {
    const label = typeof row[0] === "string" ? row[0].trim() : "";
    if (label === "公式表达式") {
      const value = typeof row[1] === "string" ? row[1] : "";
      const match = value.match(/n\s*[+＋]\s*(\d+)/iu);
      if (match) return `n+${Number(match[1])}`;
    }
  }
  return null;
}

export function tryParseCandidateThemeChainWorkbook(
  options: CandidateThemeChainParseOptions,
): CandidateThemeChainParseResult {
  const errors: CandidateThemeChainParseError[] = [];
  if (options.sourceHash !== undefined && !/^[a-f0-9]{64}$/u.test(options.sourceHash)) {
    errors.push({
      sheet: "$",
      row: null,
      column: "sourceHash",
      code: "INVALID_PROVENANCE",
      message: "sourceHash must be a lowercase 64-character SHA-256.",
    });
  }

  const targetFormulaExpression = (options.targetFormulaExpression ?? "n+447").trim().toLowerCase();
  const targetOffset = parseThemeChainFormulaOffset(targetFormulaExpression);
  if (targetOffset === null) {
    errors.push({
      sheet: "$",
      row: null,
      column: "targetFormulaExpression",
      code: "FORMULA_MISMATCH",
      message: "目标公式必须是可解析的 N+数字。",
    });
  }
  const formulaSlug = `n${targetOffset ?? 447}`;
  const formulaId = targetOffset === 447
    ? "formula:n447:isaiah-1-4-ruth-1-4"
    : `formula:${formulaSlug}:theme-chain-v1`;
  const datasetId = targetOffset === 447
    ? "dataset:n447:isaiah-1-4-ruth-1-4:v2"
    : `dataset:${formulaSlug}:theme-chain-v1`;
  const revisionId = targetOffset === 447
    ? "revision:n447:isaiah-1-4-ruth-1-4:v2"
    : `revision:${formulaSlug}:theme-chain-v1`;
  const provenance = makeProvenance("FUTURE", formulaId, revisionId, datasetId);

  const chapterDefinition = headersAndRows(options.workbook, "01_主题总表", [
    "章节", "书卷A章节", "书卷B章节", "共同主题词", "共同问题", "主要支持",
    "反证与限制", "研究状态", "下一章递进", "来源记录ID", "主题链ID", "章主题ID",
  ], errors, [
    "章节", "书卷A章节", "书卷B章节", "共同主题词", "共同问题", "主要支持",
    "反证与限制", "研究状态", "下一章递进", "来源记录ID", "主题链ID", "章主题ID",
  ]);
  const reviewDefinition = headersAndRows(options.workbook, "02_逐章复核", [
    "章节", "书卷A正序动作链", "书卷B正序动作链", "候选总数", "已确认Step数",
    "对应范围/边界", "研究判定", "未解决问题", "来源记录ID", "章主题ID",
  ], errors, [
    "章节", "书卷A正序动作链", "书卷B正序动作链", "候选总数", "已确认Step数",
    "对应范围/边界", "研究判定", "未解决问题", "来源记录ID", "章主题ID",
  ]);
  const candidateDefinition = headersAndRows(options.workbook, "03_候选与证据", [
    "来源记录ID", "章节", "候选编号", "经文A", "A提出的问题/观察", "经文B",
    "B观察事实", "对应等级", "证据性质", "限制与待核查", "候选状态", "原始来源",
    "主题链ID", "章主题ID", "候选内部ID", "候选分类", "正式Step分类",
  ], errors, [
    "来源记录ID", "章节", "候选编号", "经文A", "A提出的问题/观察", "经文B",
    "B观察事实", "对应等级", "证据性质", "限制与待核查", "候选状态", "原始来源",
    "主题链ID", "章主题ID", "候选内部ID", "候选分类", "正式Step分类",
  ]);
  const confirmedDefinition = headersAndRows(options.workbook, "04_已确认步骤", [
    "章节", "Step序号", "共同焦点", "经文A", "观察A", "经文B", "观察B",
    "互补/呼应", "强度", "反证与限制", "解读", "来源候选ID", "确认依据",
    "Step内部ID", "Step分类",
  ], errors, [
    "章节", "Step序号", "共同焦点", "经文A", "观察A", "经文B", "观察B",
    "互补/呼应", "强度", "反证与限制", "解读", "来源候选ID", "确认依据",
    "Step内部ID", "Step分类",
  ]);
  const supplementDefinition = headersAndRows(options.workbook, "05_逐章补充记录", [
    "章节", "记录类型", "焦点", "经文A", "观察A", "经文B", "观察B",
    "内容/反证/推进", "来源ID", "状态", "章主题ID", "补充记录内部ID",
  ], errors, [
    "章节", "记录类型", "焦点", "经文A", "观察A", "经文B", "观察B",
    "内容/反证/推进", "来源ID", "状态", "章主题ID", "补充记录内部ID",
  ]);

  if (errors.length > 0) return { ok: false, errors };

  const chapterHeaders = headerMap(chapterDefinition.headers);
  const reviewHeaders = headerMap(reviewDefinition.headers);
  const candidateHeaders = headerMap(candidateDefinition.headers);
  const supplementHeaders = headerMap(supplementDefinition.headers);

  const chapterThemeIds = new Map<number, string>();
  const chapterRows = dataRows(chapterDefinition.rows);
  const absoluteChapterPairs = chapterRows.map((item) => {
    const row = rowObject(chapterDefinition.headers, item.row);
    const sequenceNo = Number(row["章节"]);
    return {
      sourceRow: item.rowNumber,
      chapterSequence: Number.isSafeInteger(sequenceNo) ? sequenceNo : null,
      referenceA: text(row["书卷A章节"]),
      referenceB: text(row["书卷B章节"]),
    };
  });
  const sourceFormulaExpression = scanWorkbookFormulaExpression(options.workbook);
  const absoluteChapterValidation = validateThemeChainAbsoluteChapterPairs({
    targetFormulaExpression,
    pairs: absoluteChapterPairs,
    sourceFormulaExpression,
  });
  if (!absoluteChapterValidation.passed) {
    for (const result of absoluteChapterValidation.pairs) {
      if (result.passed) continue;
      errors.push({
        sheet: "01_主题总表",
        row: result.sourceRow,
        column: "书卷A章节 / 书卷B章节",
        code: result.errorCode === "PASS"
          ? "ABSOLUTE_CHAPTER_VALIDATION"
          : result.errorCode === "DUPLICATE_PAIR"
            ? "DUPLICATE_PAIR"
            : result.errorCode === "MISSING_PAIR"
              ? "MISSING_PAIR"
              : result.errorCode === "UNKNOWN_BOOK"
                ? "UNKNOWN_BOOK"
              : result.errorCode === "DIFFERENCE_MISMATCH"
                ? "DIFFERENCE_MISMATCH"
                : "ABSOLUTE_CHAPTER_VALIDATION",
        message: result.errorReason ?? "绝对章差校验失败。",
      });
    }
    if (absoluteChapterValidation.errors.some((error) => error.includes("目标公式与 Excel 内容不一致"))) {
      errors.push({
        sheet: "$",
        row: null,
        column: "目标公式",
        code: "FORMULA_MISMATCH",
        message: absoluteChapterValidation.errors.find((error) =>
          error.includes("目标公式与 Excel 内容不一致"))!,
      });
    }
  }
  const supplementByChapter = new Map<number, Record<string, unknown>[]>();
  for (const item of dataRows(supplementDefinition.rows)) {
    const supplementRow = rowObject(supplementDefinition.headers, item.row);
    const chapterNumber = Number(supplementRow["章节"]);
    if (!Number.isSafeInteger(chapterNumber) || chapterNumber < 1) continue;
    const list = supplementByChapter.get(chapterNumber) ?? [];
    list.push(supplementRow);
    supplementByChapter.set(chapterNumber, list);
  }

  const reviewByChapter = new Map<number, Record<string, unknown>>();
  for (const item of dataRows(reviewDefinition.rows)) {
    const reviewRow = rowObject(reviewDefinition.headers, item.row);
    const chapterNumber = Number(reviewRow["章节"]);
    if (Number.isSafeInteger(chapterNumber) && chapterNumber >= 1) reviewByChapter.set(chapterNumber, reviewRow);
  }

  const chapters: ThemeChainImportChapter[] = [];
  for (const item of chapterRows) {
    const chapterRow = rowObject(chapterDefinition.headers, item.row);
    const sequenceNo = Number(chapterRow["章节"]);
    if (!Number.isSafeInteger(sequenceNo) || sequenceNo < 1 || sequenceNo > 4) {
      errors.push({
        sheet: "01_主题总表",
        row: item.rowNumber,
        column: "章节",
        code: "INVALID_CHAPTER_ID",
        message: "The chapter number must be an integer from 1 through 4.",
      });
      continue;
    }
    const suppliedId = text(chapterRow["章主题ID"]);
    const chapterThemeId = suppliedId ?? `chapter-theme:${formulaSlug}:${String(sequenceNo).padStart(2, "0")}`;
    const chapterIdentityPrefix = targetOffset === 447 ? "chapter-theme:n447:" : `chapter-theme:${formulaSlug}:`;
    if (!chapterThemeId.startsWith(chapterIdentityPrefix)) {
      errors.push({
        sheet: "01_主题总表",
        row: item.rowNumber,
        column: "章主题ID",
        code: "INVALID_CHAPTER_ID",
        message: `The Chapter Theme ID must belong to the ${targetFormulaExpression} identity.`,
      });
      continue;
    }
    if (chapterThemeIds.has(sequenceNo)) {
      errors.push({
        sheet: "01_主题总表",
        row: item.rowNumber,
        column: "章主题ID",
        code: "INVALID_CHAPTER_ID",
        message: "The chapter sequence is duplicated.",
      });
      continue;
    }
    chapterThemeIds.set(sequenceNo, chapterThemeId);
    const themeName = text(chapterRow["共同主题词"]) ?? "待确认";
    const commonQuestion = text(chapterRow["共同问题"]) ?? "";
    if (commonQuestion.length === 0) {
      errors.push({
        sheet: "01_主题总表",
        row: item.rowNumber,
        column: "共同问题",
        code: "MISSING_COLUMN",
        message: "The chapter common question is empty.",
      });
      continue;
    }
    chapters.push({
      chapterThemeId,
      sequenceNo,
      themeName,
      commonQuestion,
      extensionJson: chapterExtension(
        chapterRow,
        reviewByChapter.get(sequenceNo) ?? null,
        supplementByChapter.get(sequenceNo) ?? [],
      ),
    });
  }

  if (chapterRows.length !== 4) {
    errors.push({
      sheet: "01_主题总表",
      row: null,
      column: "章节",
      code: "INVALID_CHAPTER_ID",
      message: `Expected 4 chapter rows; found ${chapterRows.length}.`,
    });
  }

  const candidateIds = new Set<string>();
  const candidates: ThemeChainResearchCandidatePresentation[] = [];
  for (const item of dataRows(candidateDefinition.rows)) {
    const row = rowObject(candidateDefinition.headers, item.row);
    const chapterNumber = Number(row["章节"]);
    const candidateNumber = text(row["候选编号"]);
    const chapterThemeId = chapterThemeIds.get(chapterNumber);
    if (!Number.isSafeInteger(chapterNumber) || chapterThemeId === undefined || candidateNumber === null) {
      errors.push({
        sheet: "03_候选与证据",
        row: item.rowNumber,
        column: "章节",
        code: "INVALID_CANDIDATE",
        message: "The Candidate row has no valid Chapter or Candidate Number.",
      });
      continue;
    }
    const suppliedId = text(row["候选内部ID"]);
    const candidateId = suppliedId ?? `candidate:${formulaSlug}:${String(chapterNumber).padStart(2, "0")}:${candidateNumber}`;
    const candidateIdentityPrefix = targetOffset === 447 ? "candidate:n447:" : `candidate:${formulaSlug}:`;
    if (!candidateId.startsWith(candidateIdentityPrefix)) {
      errors.push({
        sheet: "03_候选与证据",
        row: item.rowNumber,
        column: "候选内部ID",
        code: "INVALID_CANDIDATE",
        message: `The Candidate ID must belong to the ${targetFormulaExpression} identity.`,
      });
      continue;
    }
    if (candidateIds.has(candidateId)) {
      errors.push({
        sheet: "03_候选与证据",
        row: item.rowNumber,
        column: "候选内部ID",
        code: "DUPLICATE_CANDIDATE_ID",
        message: `Duplicate Candidate ID: ${candidateId}`,
      });
      continue;
    }
    candidateIds.add(candidateId);

    const status = text(row["候选状态"]) ?? "候选（未确认）";
    const candidateClass = text(row["候选分类"]) ?? "RESEARCH_CANDIDATE";
    const formalStepClass = text(row["正式Step分类"]) ?? "NOT_CONFIRMED_STEP";
    if (candidateClass !== "RESEARCH_CANDIDATE" || formalStepClass !== "NOT_CONFIRMED_STEP") {
      errors.push({
        sheet: "03_候选与证据",
        row: item.rowNumber,
        column: "候选分类",
        code: "INVALID_CANDIDATE",
        message: "Candidate rows must use RESEARCH_CANDIDATE and NOT_CONFIRMED_STEP.",
      });
      continue;
    }

    const observationA = text(row["A提出的问题/观察"]);
    const observationB = text(row["B观察事实"]);
    const researchQuestion = observationA;
    const scriptureAObservation = observationA;
    const scriptureBObservation = observationB;
    const evidenceNature = text(row["证据性质"]);
    const sourceRecordId = text(row["来源记录ID"]);
    const observations = [observationA, observationB].filter((value): value is string =>
      value !== null && !/^(-|—|未提供)$/u.test(value),
    );
    const limitation = text(row["限制与待核查"]);
    const limitations = limitation === null ? [] : [limitation];

    const chapterCounterevidence = (supplementByChapter.get(chapterNumber) ?? [])
      .filter((record) => ["反证", "研究警告", "待核查"].includes(String(record["记录类型"])))
      .map((record) => text(record["内容/反证/推进"]))
      .filter((value): value is string => value !== null);
    const counterevidence = [
      ...chapterCounterevidence,
      ...(limitation && /反证|缺少|未获|未证明|不能|不等|无对应/u.test(limitation) ? [limitation] : []),
    ].filter((value, index, values) => values.indexOf(value) === index);

    const referenceA = text(row["经文A"]) ?? "";
    const referenceB = text(row["经文B"]) ?? "";
    const scriptureGroups = parseScriptureGroups(candidateId, referenceA, referenceB, provenance);
    const rawReference = text(row["原始来源"]);
    const sourceReference = rawReference;

    candidates.push({
      id: candidateId,
      candidateNumber,
      chapterThemeId,
      status,
      candidateClass,
      formalStepClass,
      sourceReference,
      researchQuestion,
      scriptureAObservation,
      scriptureBObservation,
      evidenceNature,
      sourceRecordId,
      scriptureGroups,
      evidenceStrength: text(row["对应等级"]),
      observations,
      counterevidence,
      limitations,
      provenance,
      extensionJson: {
        sourceSheet: "03_候选与证据",
        sourceRow: item.rowNumber,
        rawFields: row,
        evidenceNature,
        scriptureReferences: {
          sideA: referenceA,
          sideB: referenceB,
          workCode: "CUVS",
        },
      },
    });
  }

  const confirmedRows = dataRows(confirmedDefinition.rows);
  if (confirmedRows.length !== 0) {
    errors.push({
      sheet: "04_已确认步骤",
      row: confirmedRows[0]!.rowNumber,
      column: null,
      code: "INVALID_CANDIDATE",
      message: "The real workbook contains confirmed Step rows; this Candidate parser must retain formalStepCount as 0.",
    });
  }

  if (errors.length > 0) return { ok: false, errors };
  if (chapters.length !== 4) {
    return {
      ok: false,
      errors: [{
        sheet: "01_主题总表",
        row: null,
        column: "章节",
        code: "INVALID_CHAPTER_ID",
        message: `Expected 4 chapters; parsed ${chapters.length}.`,
      }],
    };
  }

  const dataset: CandidateDataset = {
    formulaId,
    datasetId,
    chapters,
    candidates,
    formalStepCount: 0,
    extensionJson: {
      source: {
        fileName: options.sourceFileName,
        sha256: options.sourceHash ?? null,
        workbookSheetNames: options.workbook.SheetNames,
        workbookSheetRowCounts: Object.fromEntries(options.workbook.SheetNames.map((name) => [
          name,
          sheetRows(options.workbook, name).length,
        ])),
      },
      projectMapping: options.workbook.Sheets["00_项目与映射"]
        ? dataRows(sheetRows(options.workbook, "00_项目与映射"))
            .map((item) => rowObject(["项目", "填写值", "填写说明"], item.row))
        : [],
      identityPolicy: {
        formulaId,
        datasetId,
        revisionId,
        formulaRegistration: "UNREGISTERED_IN_SOURCE",
        noN644Reuse: true,
        noN737Reuse: true,
        scriptureWorkCode: "CUVS",
      },
      absoluteChapterValidation,
    },
  };

  const sheetRowCounts: Record<string, number> = {};
  for (const name of options.workbook.SheetNames) sheetRowCounts[name] = sheetRows(options.workbook, name).length;

  return {
    ok: true,
    dataset,
    metadata: {
      sourceFileName: options.sourceFileName,
      sourceHash: options.sourceHash ?? null,
      workbookSheetNames: options.workbook.SheetNames,
      sheetRowCounts,
      formulaId,
      datasetId,
      revisionId,
      candidateCount: candidates.length,
      formalStepCount: 0,
      absoluteChapterValidation,
    },
  };
}

export function parseCandidateThemeChainWorkbook(
  options: CandidateThemeChainParseOptions,
): { readonly dataset: CandidateDataset; readonly metadata: CandidateThemeChainWorkbookMetadata } {
  const result = tryParseCandidateThemeChainWorkbook(options);
  if (!result.ok) throw new CandidateThemeChainWorkbookParseError(result.errors);
  return { dataset: result.dataset, metadata: result.metadata };
}
