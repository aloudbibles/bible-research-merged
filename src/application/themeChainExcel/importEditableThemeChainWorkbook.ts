import * as XLSX from "xlsx";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeNote,
  ReviewedThemeTransition,
  ReviewedThemeResearchStatus,
  ReviewedThemeEvidenceStrength,
  ReviewedThemeSupportAssessment,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ThemeChainResearchCandidatePresentation } from "../themeChainPresentation/ThemeChainPresentationModel.js";

type ContainerRow = readonly ["object" | "array", string, number];
type FieldRow = readonly [string, "string" | "number" | "boolean" | "null" | "undefined", string];

export interface EditableThemeChainDomain {
  readonly chapters: readonly ReviewedChapterThemeDetail[];
  readonly notes?: readonly ReviewedThemeNote[];
  readonly transitions?: readonly ReviewedThemeTransition[];
  readonly candidates?: readonly ThemeChainResearchCandidatePresentation[];
}

export interface EditableThemeChainExportInput extends EditableThemeChainDomain {
  readonly snapshot: unknown;
  readonly identity?: Readonly<Record<string, unknown>>;
}

export interface EditableThemeChainFieldChange {
  readonly sheet: "Chapters" | "Steps" | "MemberObservations" | "Candidates";
  readonly row: number;
  readonly fieldPath: string;
  readonly oldValue: unknown;
  readonly newValue: unknown;
  readonly stableId: string;
}

export interface EditableThemeChainParseError {
  readonly code:
    | "WORKSHEET_MISSING"
    | "COLUMN_MISSING"
    | "DUPLICATE_ID"
    | "UNKNOWN_ID"
    | "MISSING_ID"
    | "DELETED_ROW"
    | "NULL_OR_EMPTY"
    | "INVALID_VALUE"
    | "IDENTITY_MISMATCH"
    | "LOSSLESS_SNAPSHOT_CHANGED"
    | "IMMUTABLE_FIELD_CHANGED"
    | "UNKNOWN_COLUMN"
    | "DUPLICATE_COLUMN"
    | "UNNAMED_COLUMN_WITH_DATA"
    | "INVALID_TEST_MARKER"
    | "ARRAY_FIELD_UNSUPPORTED"
    | "ROW_RELATION_INVALID";
  readonly sheet: string;
  readonly path: string;
  readonly message: string;
  readonly row?: number;
}

export interface EditableThemeChainImportResult {
  readonly restoredSnapshot: unknown;
  readonly mergedSnapshot: unknown;
  readonly fieldChanges: readonly EditableThemeChainFieldChange[];
  readonly parseErrors: readonly EditableThemeChainParseError[];
  readonly accepted: boolean;
}

export interface EditableThemeChainImportOptions {
  readonly workbook: XLSX.WorkBook;
  readonly originalSnapshot: unknown;
  readonly originalDomain?: EditableThemeChainDomain;
}

export interface ImmutableColumnMapping {
  readonly column: string;
  readonly field: string;
  readonly kind: "string" | "number" | "boolean" | "null" | "array";
}

export function validateImmutableColumns(options: {
  readonly sheet: string;
  readonly rowNumber: number;
  readonly row: readonly unknown[];
  readonly headers: ReadonlyMap<string, number>;
  readonly originalRecord: Readonly<Record<string, unknown>>;
  readonly mappings: readonly ImmutableColumnMapping[];
  readonly errors: EditableThemeChainParseError[];
}): void {
  for (const mapping of options.mappings) {
    const columnIndex = options.headers.get(mapping.column);
    if (columnIndex === undefined) continue;
    const originalValue = options.originalRecord[mapping.field];
    const excelValue = options.row[columnIndex];
    let matches = false;

    if (mapping.kind === "array") {
      if (typeof excelValue === "string" && Array.isArray(originalValue)) {
        const parsed = excelValue.length === 0 ? [] : excelValue.split(", ");
        matches = parsed.length === originalValue.length &&
          parsed.every((value, index) => Object.is(value, originalValue[index]));
      } else {
        matches = Array.isArray(originalValue) && excelValue === null && originalValue.length === 0;
      }
    } else if (mapping.kind === "null") {
      matches = originalValue === null && excelValue === null;
    } else if (mapping.kind === "number") {
      matches = typeof originalValue === "number" &&
        typeof excelValue === "number" &&
        Object.is(originalValue, excelValue);
    } else if (mapping.kind === "boolean") {
      matches = typeof originalValue === "boolean" &&
        typeof excelValue === "boolean" &&
        Object.is(originalValue, excelValue);
    } else {
      matches = typeof originalValue === "string" &&
        typeof excelValue === "string" &&
        Object.is(originalValue, excelValue);
    }

    if (!matches) {
      options.errors.push({
        code: "IMMUTABLE_FIELD_CHANGED",
        sheet: options.sheet,
        row: options.rowNumber,
        path: `${options.sheet}[row=${options.rowNumber}].${mapping.column}`,
        message: `Immutable column ${mapping.column} changed; field ${mapping.field} must remain identical.`,
      });
    }
  }
}

function clone<T>(value: T): T {
  if (typeof structuredClone === "function") return structuredClone(value);
  if (Array.isArray(value)) return value.map((item) => clone(item)) as T;
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, clone(item)])) as T;
  }
  return value;
}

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
      flattenLossless(item, containers, fields, path ? `${path}.${key}` : key);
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

function restoreLossless(containers: readonly ContainerRow[], fields: readonly FieldRow[]): unknown {
  const root: Record<string, unknown> = {};
  const ordered = [...containers].sort((left, right) => pathSegments(left[1]).length - pathSegments(right[1]).length);
  for (const [kind, path, length] of ordered) {
    const segments = pathSegments(path);
    if (segments.length === 0) continue;
    let parent: any = root;
    for (let index = 0; index < segments.length - 1; index += 1) {
      parent = parent[segments[index]!];
    }
    const container: any = kind === "array" ? new Array(length) : {};
    parent[segments[segments.length - 1]!] = container;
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
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(rows), name);
}

function getDomain(snapshot: unknown, explicit?: EditableThemeChainDomain): EditableThemeChainDomain {
  if (explicit) return explicit;
  const record = snapshot as Record<string, unknown>;
  const chapters = Array.isArray(record?.chapters)
    ? record.chapters as readonly ReviewedChapterThemeDetail[]
    : Array.isArray((record?.chapterDetail as { chapters?: unknown[] } | undefined)?.chapters)
      ? (record.chapterDetail as { chapters: ReviewedChapterThemeDetail[] }).chapters
      : Array.isArray(record?.chapterDetail)
        ? record.chapterDetail as readonly ReviewedChapterThemeDetail[]
        : record?.chapterDetail
          ? [record.chapterDetail as ReviewedChapterThemeDetail]
          : [];
  const candidates = Array.isArray(record?.candidates)
    ? record.candidates as readonly ThemeChainResearchCandidatePresentation[]
    : undefined;
  return { chapters, candidates };
}

function chapterRows(chapters: readonly ReviewedChapterThemeDetail[]): unknown[][] {
  return aoa(
    ["Chapter Theme ID", "Chapter Order", "Theme Name", "Common Question", "Research Status", "Boundary Counterevidence", "Display Order", "Source Sheet", "Source Row"],
    chapters.map((chapter) => [
      chapter.chapterThemeId, chapter.sequenceNo, chapter.themeName, chapter.commonQuestion,
      chapter.researchStatus, chapter.boundaryCounterevidence, chapter.displayOrder,
      chapter.sourceSheet, chapter.sourceRow,
    ]),
  );
}

function stepRows(chapters: readonly ReviewedChapterThemeDetail[]): unknown[][] {
  const rows: unknown[][] = [];
  for (const chapter of chapters) {
    for (const step of chapter.steps) {
      rows.push([
        step.themeStepId, chapter.chapterThemeId, step.stepNo, step.displayOrder, step.focus,
        step.rowType, step.evidenceStrength, step.supportAssessment, step.strengthCode,
        step.strengthLabel, step.anomaly, step.interpretation,
      ]);
    }
  }
  return aoa(
    ["Step ID", "Chapter Theme ID", "Step Order", "Display Order", "Step Focus", "Row Type", "Evidence Strength", "Support Assessment", "Strength Code", "Strength Label", "Anomaly", "Interpretation"],
    rows,
  );
}

function memberRows(chapters: readonly ReviewedChapterThemeDetail[]): unknown[][] {
  const rows: unknown[][] = [];
  for (const chapter of chapters) {
    for (const step of chapter.steps) {
      for (const member of step.memberContent) {
        rows.push([
          step.themeStepId, member.stepMemberId, member.memberId, member.sourceReference,
          member.observation, member.referenceKind, member.anchors.map((anchor) => anchor.anchorId).join(", "),
        ]);
      }
    }
  }
  return aoa(
    ["Step ID", "Step Member ID", "Member ID", "Source Reference", "Observation", "Reference Kind", "Anchor IDs"],
    rows,
  );
}

function candidateRows(candidates: readonly ThemeChainResearchCandidatePresentation[]): unknown[][] {
  const synthetic = candidates.filter((candidate) =>
    candidate.id.includes("synthetic") ||
    candidate.sourceReference?.includes("SYNTHETIC_TEST_DATA") ||
    candidate.observations.some((observation) => observation.includes("SYNTHETIC_TEST_DATA")) ||
    candidate.counterevidence.some((observation) => observation.includes("SYNTHETIC_TEST_DATA")) ||
    candidate.limitations.some((observation) => observation.includes("SYNTHETIC_TEST_DATA")));
  const syntheticIds = new Set(synthetic.map((candidate) => candidate.id));
  const hasSyntheticMarkers = synthetic.length > 0;
  if (!hasSyntheticMarkers) {
    return aoa(
      ["Candidate ID", "Candidate Number", "Chapter Theme ID", "Status", "Candidate Class", "Formal Step Class", "Source Reference", "Evidence Strength"],
      candidates.map((candidate) => [
        candidate.id, candidate.candidateNumber, candidate.chapterThemeId,
        candidate.status, candidate.candidateClass, candidate.formalStepClass,
        candidate.sourceReference, candidate.evidenceStrength,
      ]),
    );
  }
  return aoa(
    ["SYNTHETIC_TEST_DATA", "Candidate ID", "Candidate Number", "Chapter Theme ID", "Status", "Candidate Class", "Formal Step Class", "Source Reference", "Evidence Strength"],
    candidates.map((candidate) => [
      syntheticIds.has(candidate.id) ? "SYNTHETIC_TEST_DATA" : null, candidate.id, candidate.candidateNumber, candidate.chapterThemeId,
      candidate.status, candidate.candidateClass, candidate.formalStepClass,
      candidate.sourceReference, candidate.evidenceStrength,
    ]),
  );
}

function identityRows(snapshot: unknown, identity?: Readonly<Record<string, unknown>>): unknown[][] {
  const record = snapshot !== null && typeof snapshot === "object" ? snapshot as Record<string, unknown> : {};
  const keys = identity
    ? Object.entries(identity)
    : Object.entries(record).filter(([key]) => ["formulaId", "pairId", "datasetId", "revisionId"].includes(key));
  return aoa(["Field", "Value"], keys.map(([key, value]) => [key, value]));
}

export function exportEditableThemeChainWorkbook(input: EditableThemeChainExportInput): XLSX.WorkBook {
  const snapshot = clone(input.snapshot);
  const domain = getDomain(snapshot, input);
  const containers: ContainerRow[] = [];
  const fields: FieldRow[] = [];
  flattenLossless(snapshot, containers, fields);
  const workbook = XLSX.utils.book_new();
  appendSheet(workbook, "Identity", identityRows(snapshot, input.identity));
  appendSheet(workbook, "Chapters", chapterRows(domain.chapters));
  appendSheet(workbook, "Steps", stepRows(domain.chapters));
  appendSheet(workbook, "MemberObservations", memberRows(domain.chapters));
  if (domain.candidates) appendSheet(workbook, "Candidates", candidateRows(domain.candidates));
  appendSheet(workbook, "LosslessContainers", aoa(["Kind", "Path", "Length"], containers));
  appendSheet(workbook, "LosslessFields", aoa(["Path", "Type", "Value"], fields));
  return workbook;
}

function sheetRows(workbook: XLSX.WorkBook, name: string, errors: EditableThemeChainParseError[]): unknown[][] {
  const sheet = workbook.Sheets[name];
  if (!sheet) {
    errors.push({ code: "WORKSHEET_MISSING", sheet: name, path: `${name}`, message: `Required worksheet ${name} is missing.` });
    return [];
  }
  return XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null, blankrows: true }) as unknown[][];
}

function headerIndex(rows: readonly (readonly unknown[])[], required: readonly string[], sheet: string, errors: EditableThemeChainParseError[]): Map<string, number> {
  const header = rows[0] ?? [];
  const allowedColumns: Record<string, readonly string[]> = {
    Identity: ["Field", "Value"],
    Chapters: ["Chapter Theme ID", "Chapter Order", "Theme Name", "Common Question", "Research Status", "Boundary Counterevidence", "Display Order", "Source Sheet", "Source Row"],
    Steps: ["Step ID", "Chapter Theme ID", "Step Order", "Display Order", "Step Focus", "Row Type", "Evidence Strength", "Support Assessment", "Strength Code", "Strength Label", "Anomaly", "Interpretation"],
    MemberObservations: ["Step ID", "Step Member ID", "Member ID", "Source Reference", "Observation", "Reference Kind", "Anchor IDs"],
    Candidates: ["SYNTHETIC_TEST_DATA", "Candidate ID", "Candidate Number", "Chapter Theme ID", "Status", "Candidate Class", "Formal Step Class", "Source Reference", "Evidence Strength", "Observations", "Counterevidence", "Limitations"],
  };
  const seen = new Map<string, number>();
  for (let index = 0; index < header.length; index += 1) {
    const value = header[index];
    if (value === null || value === undefined) continue;
    if (typeof value !== "string" || value.trim().length === 0) {
      const hasData = rows.slice(1).some((row) => row[index] !== null && row[index] !== undefined && String(row[index]).trim().length > 0);
      if (hasData) {
        errors.push({ code: "UNNAMED_COLUMN_WITH_DATA", sheet, row: 1, path: `${sheet}.column[${index + 1}]`, message: "A column with data has no column name." });
      }
      continue;
    }
    const name = value.trim();
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    if (count > 0) {
      errors.push({ code: "DUPLICATE_COLUMN", sheet, row: 1, path: `${sheet}.${name}`, message: `Column ${name} appears more than once.` });
    }
    if (!allowedColumns[sheet]?.includes(name)) {
      errors.push({ code: "UNKNOWN_COLUMN", sheet, row: 1, path: `${sheet}.${name}`, message: `Unknown column ${name} is not allowed.` });
    }
  }
  const result = new Map<string, number>();
  for (let index = 0; index < header.length; index += 1) {
    const value = header[index];
    if (typeof value === "string" && value.length > 0) result.set(value, index);
  }
  for (const name of required) {
    if (!result.has(name)) {
      errors.push({ code: "COLUMN_MISSING", sheet, path: `${sheet}.${name}`, message: `Required column ${name} is missing.` });
    }
  }
  return result;
}

export function validateKnownColumns(options: {
  readonly sheet: string;
  readonly rows: readonly (readonly unknown[])[];
  readonly allowedColumns: readonly string[];
  readonly errors: EditableThemeChainParseError[];
}): Map<string, number> {
  const header = options.rows[0] ?? [];
  const result = new Map<string, number>();
  const seen = new Map<string, number>();
  for (let index = 0; index < header.length; index += 1) {
    const value = header[index];
    if (value === null || value === undefined) continue;
    if (typeof value !== "string" || value.trim().length === 0) {
      const hasData = options.rows.slice(1).some((row) => row[index] !== null && row[index] !== undefined && String(row[index]).trim().length > 0);
      if (hasData) {
        options.errors.push({ code: "UNNAMED_COLUMN_WITH_DATA", sheet: options.sheet, row: 1, path: `${options.sheet}.column[${index + 1}]`, message: "A column with data has no column name." });
      }
      continue;
    }
    const name = value.trim();
    const count = seen.get(name) ?? 0;
    seen.set(name, count + 1);
    if (count > 0) {
      options.errors.push({ code: "DUPLICATE_COLUMN", sheet: options.sheet, row: 1, path: `${options.sheet}.${name}`, message: `Column ${name} appears more than once.` });
    } else {
      result.set(name, index);
    }
    if (!options.allowedColumns.includes(name)) {
      options.errors.push({ code: "UNKNOWN_COLUMN", sheet: options.sheet, row: 1, path: `${options.sheet}.${name}`, message: `Unknown column ${name} is not allowed.` });
    }
  }
  return result;
}

function textCell(row: readonly unknown[], index: number | undefined): unknown {
  if (index === undefined) return undefined;
  return row[index] === null || row[index] === undefined ? null : row[index];
}

function textValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value !== "string") return String(value);
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : value;
}

function equalDeep(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((value, index) => equalDeep(value, right[index]));
  }
  if (left !== null && right !== null && typeof left === "object" && typeof right === "object") {
    const leftKeys = Object.keys(left as Record<string, unknown>);
    const rightKeys = Object.keys(right as Record<string, unknown>);
    if (leftKeys.length !== rightKeys.length) return false;
    return leftKeys.every((key) => rightKeys.includes(key) && equalDeep((left as Record<string, unknown>)[key], (right as Record<string, unknown>)[key]));
  }
  return false;
}

function findIdentityRecord(value: unknown, identities: readonly { readonly key: string; readonly value: unknown }[]): unknown[] {
  if (value === null || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap((item) => findIdentityRecord(item, identities));
  const record = value as Record<string, unknown>;
  if (identities.every(({ key, value: expected }) => Object.prototype.hasOwnProperty.call(record, key) && equalDeep(record[key], expected))) return [record];
  return Object.values(record).flatMap((item) => findIdentityRecord(item, identities));
}

function findStableRecords(value: unknown, idField: string, id: string): Record<string, unknown>[] {
  if (value === null || typeof value !== "object") return [];
  if (Array.isArray(value)) return value.flatMap((item) => findStableRecords(item, idField, id));
  const record = value as Record<string, unknown>;
  const found = record[idField] === id ? [record] : [];
  return [...found, ...Object.values(record).flatMap((item) => findStableRecords(item, idField, id))];
}

function applyNullableString(
  record: Record<string, unknown>,
  field: string,
  value: unknown,
  sheet: EditableThemeChainFieldChange["sheet"],
  row: number,
  stableId: string,
  fieldPath: string,
  changes: EditableThemeChainFieldChange[],
): void {
  const oldValue = record[field];
  const next = textValue(value);
  if (!equalDeep(oldValue, next)) {
    record[field] = next;
    changes.push({ sheet, row, fieldPath, stableId, oldValue, newValue: next });
  }
}

const researchStatuses = new Set<ReviewedThemeResearchStatus>(["DRAFT", "NEEDS_REFINEMENT", "CANDIDATE", "STRONG_CANDIDATE", "FROZEN_CANDIDATE", "FROZEN"]);
const evidenceStrengths = new Set<ReviewedThemeEvidenceStrength>(["EXTREME", "STRONG", "MEDIUM_STRONG", "MODERATE", "WEAK", "UNCLASSIFIED"]);
const supportAssessments = new Set<ReviewedThemeSupportAssessment>(["SUPPORTED", "PARTIAL_SUPPORT", "CONFLICT", "INSUFFICIENT_EVIDENCE", "NON_MATCH", "UNCLASSIFIED"]);

export function importEditableThemeChainWorkbook(
  workbookOrOptions: XLSX.WorkBook | EditableThemeChainImportOptions,
  originalSnapshotArg?: unknown,
  originalDomain?: EditableThemeChainDomain,
): EditableThemeChainImportResult {
  const workbook = "Sheets" in workbookOrOptions ? workbookOrOptions : workbookOrOptions.workbook;
  const originalSnapshot = "Sheets" in workbookOrOptions ? originalSnapshotArg : workbookOrOptions.originalSnapshot;
  const domainArg = "Sheets" in workbookOrOptions ? originalDomain : workbookOrOptions.originalDomain;
  const errors: EditableThemeChainParseError[] = [];

  const restored = restoreFromWorkbook(workbook, errors);
  if (restored === null) return { restoredSnapshot: clone(originalSnapshot), mergedSnapshot: clone(originalSnapshot), fieldChanges: [], parseErrors: errors, accepted: false };

  const original = clone(originalSnapshot);
  const snapshot = clone(restored);
  if (!equalDeep(restored, original)) {
    errors.push({
      code: "LOSSLESS_SNAPSHOT_CHANGED",
      sheet: "LosslessFields",
      path: "Lossless",
      message: "Lossless snapshot edits are not supported; edit only the stable-ID business worksheets.",
    });
  }
  const originalRecord = original as Record<string, unknown>;
  const restoredRecord = restored as Record<string, unknown>;
  const identityKeys = ["formulaId", "pairId", "datasetId", "revisionId"];
  for (const key of identityKeys) {
    if (Object.prototype.hasOwnProperty.call(originalRecord, key)) {
      if (!Object.prototype.hasOwnProperty.call(restoredRecord, key) || !equalDeep(originalRecord[key], restoredRecord[key])) {
        errors.push({ code: "IDENTITY_MISMATCH", sheet: "Identity", path: `Identity.${key}`, message: `Identity field ${key} changed or is missing.` });
      }
    }
  }
  const identityRowsInWorkbook = sheetRows(workbook, "Identity", errors);
  if (identityRowsInWorkbook.length > 0) {
    validateKnownColumns({
      sheet: "Identity",
      rows: identityRowsInWorkbook,
      allowedColumns: ["Field", "Value"],
      errors,
    });
    const identityMap = new Map<string, unknown[]>();
    for (let rowIndex = 1; rowIndex < identityRowsInWorkbook.length; rowIndex += 1) {
      const row = identityRowsInWorkbook[rowIndex]!;
      if (typeof row[0] !== "string") continue;
      const values = identityMap.get(row[0]) ?? [];
      values.push(row[1]);
      identityMap.set(row[0], values);
    }
    for (const [key, originalValue] of Object.entries(originalRecord).filter(([key]) => identityKeys.includes(key))) {
      const values = identityMap.get(key);
      if (!values || values.length === 0) {
        errors.push({ code: "IDENTITY_MISMATCH", sheet: "Identity", row: 0, path: `Identity.${key}`, message: `Identity row ${key} is missing.` });
      } else if (values.length > 1) {
        errors.push({ code: "DUPLICATE_ID", sheet: "Identity", row: 0, path: `Identity.${key}`, message: `Identity field ${key} is duplicated.` });
      } else if (!equalDeep(values[0], originalValue)) {
        errors.push({ code: "IDENTITY_MISMATCH", sheet: "Identity", row: 0, path: `Identity.${key}`, message: `Identity field ${key} changed.` });
      }
    }
    for (const [key, values] of identityMap) {
      if (!identityKeys.includes(key)) continue;
      if (!Object.prototype.hasOwnProperty.call(originalRecord, key)) {
        errors.push({ code: "UNKNOWN_ID", sheet: "Identity", row: 0, path: `Identity.${key}`, message: `Identity field ${key} is unknown.` });
      } else if (values.length > 1) {
        errors.push({ code: "DUPLICATE_ID", sheet: "Identity", row: 0, path: `Identity.${key}`, message: `Identity field ${key} is duplicated.` });
      }
    }
  }

  const domain = getDomain(original, domainArg);
  const changes: EditableThemeChainFieldChange[] = [];

  const chapterRowsValue = sheetRows(workbook, "Chapters", errors);
  if (chapterRowsValue.length > 0) {
    const headers = headerIndex(chapterRowsValue, ["Chapter Theme ID", "Chapter Order", "Theme Name", "Common Question", "Research Status", "Boundary Counterevidence", "Display Order", "Source Sheet", "Source Row"], "Chapters", errors);
    validateStableRows(
      chapterRowsValue,
      headers,
      "Chapter Theme ID",
      "Chapter Theme",
      domain.chapters.map((chapter) => chapter.chapterThemeId),
      errors,
    );
    if (errors.length === 0) {
      for (let rowIndex = 1; rowIndex < chapterRowsValue.length; rowIndex += 1) {
        const row = chapterRowsValue[rowIndex]!;
        if (row.every((value) => value === null || value === undefined || String(value).trim() === "")) continue;
        const id = String(textCell(row, headers.get("Chapter Theme ID")) ?? "");
        const chapterOriginal = domain.chapters.find((chapter) => chapter.chapterThemeId === id);
        if (chapterOriginal) {
          validateImmutableColumns({
            sheet: "Chapters",
            rowNumber: rowIndex + 1,
            row,
            headers,
            originalRecord: chapterOriginal as unknown as Readonly<Record<string, unknown>>,
            mappings: [
              { column: "Chapter Theme ID", field: "chapterThemeId", kind: "string" },
              { column: "Chapter Order", field: "sequenceNo", kind: "number" },
              { column: "Display Order", field: "displayOrder", kind: "number" },
              { column: "Source Sheet", field: "sourceSheet", kind: "string" },
              { column: "Source Row", field: "sourceRow", kind: "number" },
            ],
            errors,
          });
        }
        const records = findStableRecords(snapshot, "chapterThemeId", id);
        if (records.length === 0) {
          errors.push({ code: "ROW_RELATION_INVALID", sheet: "Chapters", path: `Chapters[row=${rowIndex + 1}]`, row: rowIndex + 1, message: "Chapter stable ID does not resolve unambiguously." });
          continue;
        }
        const themeName = textValue(textCell(row, headers.get("Theme Name")));
        if (!themeName) errors.push({ code: "NULL_OR_EMPTY", sheet: "Chapters", path: `Chapters.${id}.themeName`, row: rowIndex + 1, message: "Theme Name cannot be null or empty." });
        else for (const record of records) if (Object.prototype.hasOwnProperty.call(record, "themeName")) setStringField(record, "themeName", themeName, "Chapters", rowIndex + 1, id, `chapters.${id}.themeName`, changes);
        const commonQuestion = textValue(textCell(row, headers.get("Common Question")));
        if (!commonQuestion) errors.push({ code: "NULL_OR_EMPTY", sheet: "Chapters", path: `Chapters.${id}.commonQuestion`, row: rowIndex + 1, message: "Common Question cannot be null or empty." });
        else for (const record of records) if (Object.prototype.hasOwnProperty.call(record, "commonQuestion")) setStringField(record, "commonQuestion", commonQuestion, "Chapters", rowIndex + 1, id, `chapters.${id}.commonQuestion`, changes);
        const status = textValue(textCell(row, headers.get("Research Status")));
        if (!status || !researchStatuses.has(status as ReviewedThemeResearchStatus)) errors.push({ code: "INVALID_VALUE", sheet: "Chapters", path: `Chapters.${id}.researchStatus`, row: rowIndex + 1, message: "Research Status is invalid." });
        else for (const record of records) if (Object.prototype.hasOwnProperty.call(record, "researchStatus")) setStringField(record, "researchStatus", status, "Chapters", rowIndex + 1, id, `chapters.${id}.researchStatus`, changes);
        for (const record of records) if (Object.prototype.hasOwnProperty.call(record, "boundaryCounterevidence")) applyNullableString(record, "boundaryCounterevidence", textCell(row, headers.get("Boundary Counterevidence")), "Chapters", rowIndex + 1, id, `chapters.${id}.boundaryCounterevidence`, changes);
      }
    }
  }

  const stepRowsValue = sheetRows(workbook, "Steps", errors);
  if (stepRowsValue.length > 0) {
    const headers = headerIndex(stepRowsValue, ["Step ID", "Chapter Theme ID", "Step Order", "Display Order", "Step Focus", "Row Type", "Evidence Strength", "Support Assessment", "Strength Code", "Strength Label", "Anomaly", "Interpretation"], "Steps", errors);
    validateStableRows(stepRowsValue, headers, "Step ID", "Step", domain.chapters.flatMap((chapter) => chapter.steps.map((step) => step.themeStepId)), errors);
    if (!errors.some((error) => error.sheet === "Steps")) {
      for (let rowIndex = 1; rowIndex < stepRowsValue.length; rowIndex += 1) {
        const row = stepRowsValue[rowIndex]!;
        const id = String(textCell(row, headers.get("Step ID")) ?? "");
        const records = findStableRecords(snapshot, "themeStepId", id);
        if (records.length !== 1) {
          errors.push({ code: "ROW_RELATION_INVALID", sheet: "Steps", path: `Steps[row=${rowIndex + 1}]`, row: rowIndex + 1, message: "Step stable ID does not resolve unambiguously." });
          continue;
        }
        const record = records[0]!;
        const chapterId = String(textCell(row, headers.get("Chapter Theme ID")) ?? "");
        const stepOriginal = domain.chapters.flatMap((chapter) => chapter.steps).find((step) => step.themeStepId === id);
        if (!stepOriginal || !domain.chapters.some((chapter) => chapter.chapterThemeId === chapterId && chapter.steps.some((step) => step.themeStepId === id))) {
          errors.push({ code: "ROW_RELATION_INVALID", sheet: "Steps", path: `Steps.${id}.Chapter Theme ID`, row: rowIndex + 1, message: "Step and Chapter relationship changed." });
        }
        if (stepOriginal) {
          const owningChapter = domain.chapters.find((chapter) => chapter.steps.some((step) => step.themeStepId === id));
          const stepImmutableRecord = {
            ...(stepOriginal as unknown as Record<string, unknown>),
            immutableChapterThemeId: owningChapter?.chapterThemeId,
          };
          validateImmutableColumns({
            sheet: "Steps",
            rowNumber: rowIndex + 1,
            row,
            headers,
            originalRecord: stepImmutableRecord,
            mappings: [
              { column: "Step ID", field: "themeStepId", kind: "string" },
              { column: "Chapter Theme ID", field: "immutableChapterThemeId", kind: "string" },
              { column: "Step Order", field: "stepNo", kind: stepOriginal.stepNo === null ? "null" : "number" },
              { column: "Display Order", field: "displayOrder", kind: "number" },
              { column: "Row Type", field: "rowType", kind: "string" },
              { column: "Strength Code", field: "strengthCode", kind: stepOriginal.strengthCode === null ? "null" : "string" },
              { column: "Strength Label", field: "strengthLabel", kind: stepOriginal.strengthLabel === null ? "null" : "string" },
            ],
            errors,
          });
        }
        const focus = textValue(textCell(row, headers.get("Step Focus")));
        if (!focus) errors.push({ code: "NULL_OR_EMPTY", sheet: "Steps", path: `Steps.${id}.focus`, row: rowIndex + 1, message: "Step Focus cannot be null or empty." });
        else setStringField(record, "focus", focus, "Steps", rowIndex + 1, id, `steps.${id}.focus`, changes);
        const evidence = textValue(textCell(row, headers.get("Evidence Strength")));
        if (!evidence || !evidenceStrengths.has(evidence as ReviewedThemeEvidenceStrength)) errors.push({ code: "INVALID_VALUE", sheet: "Steps", path: `Steps.${id}.evidenceStrength`, row: rowIndex + 1, message: "Evidence Strength is invalid." });
        else setStringField(record, "evidenceStrength", evidence, "Steps", rowIndex + 1, id, `steps.${id}.evidenceStrength`, changes);
        const support = textValue(textCell(row, headers.get("Support Assessment")));
        if (!support || !supportAssessments.has(support as ReviewedThemeSupportAssessment)) errors.push({ code: "INVALID_VALUE", sheet: "Steps", path: `Steps.${id}.supportAssessment`, row: rowIndex + 1, message: "Support Assessment is invalid." });
        else setStringField(record, "supportAssessment", support, "Steps", rowIndex + 1, id, `steps.${id}.supportAssessment`, changes);
        applyNullableString(record, "anomaly", textCell(row, headers.get("Anomaly")), "Steps", rowIndex + 1, id, `steps.${id}.anomaly`, changes);
        applyNullableString(record, "interpretation", textCell(row, headers.get("Interpretation")), "Steps", rowIndex + 1, id, `steps.${id}.interpretation`, changes);
      }
    }
  }

  const memberRowsValue = sheetRows(workbook, "MemberObservations", errors);
  if (memberRowsValue.length > 0) {
    const headers = headerIndex(memberRowsValue, ["Step ID", "Step Member ID", "Member ID", "Source Reference", "Observation", "Reference Kind", "Anchor IDs"], "MemberObservations", errors);
    validateStableRows(memberRowsValue, headers, "Step Member ID", "MemberObservation", domain.chapters.flatMap((chapter) => chapter.steps.flatMap((step) => step.memberContent.map((member) => member.stepMemberId))), errors);
    if (!errors.some((error) => error.sheet === "MemberObservations")) {
      for (let rowIndex = 1; rowIndex < memberRowsValue.length; rowIndex += 1) {
        const row = memberRowsValue[rowIndex]!;
        const id = String(textCell(row, headers.get("Step Member ID")) ?? "");
        const records = findStableRecords(snapshot, "stepMemberId", id);
        if (records.length !== 1) {
          errors.push({ code: "ROW_RELATION_INVALID", sheet: "MemberObservations", path: `MemberObservations[row=${rowIndex + 1}]`, row: rowIndex + 1, message: "Member observation stable ID does not resolve unambiguously." });
          continue;
        }
        const record = records[0]!;
        const memberOriginal = domain.chapters.flatMap((chapter) => chapter.steps).flatMap((step) => step.memberContent).find((member) => member.stepMemberId === id);
        if (memberOriginal) {
          const owningStep = domain.chapters.flatMap((chapter) => chapter.steps).find((step) => step.memberContent.some((member) => member.stepMemberId === id));
          const anchorIds = memberOriginal.anchors.map((anchor) => anchor.anchorId);
          const memberImmutableRecord = {
            immutableStepId: owningStep?.themeStepId,
            memberId: memberOriginal.memberId,
            stepMemberId: memberOriginal.stepMemberId,
            referenceKind: memberOriginal.referenceKind,
            anchorIds,
          };
          validateImmutableColumns({
            sheet: "MemberObservations",
            rowNumber: rowIndex + 1,
            row,
            headers,
            originalRecord: memberImmutableRecord,
            mappings: [
              { column: "Step ID", field: "immutableStepId", kind: "string" },
              { column: "Step Member ID", field: "stepMemberId", kind: "string" },
              { column: "Member ID", field: "memberId", kind: "string" },
              { column: "Reference Kind", field: "referenceKind", kind: "string" },
              { column: "Anchor IDs", field: "anchorIds", kind: "array" },
            ],
            errors,
          });
        }
        applyNullableString(record, "sourceReference", textCell(row, headers.get("Source Reference")), "MemberObservations", rowIndex + 1, id, `memberObservations.${id}.sourceReference`, changes);
        applyNullableString(record, "observation", textCell(row, headers.get("Observation")), "MemberObservations", rowIndex + 1, id, `memberObservations.${id}.observation`, changes);
      }
    }
  }

  if (workbook.Sheets["Candidates"]) {
    const candidateRowsValue = sheetRows(workbook, "Candidates", errors);
    if (candidateRowsValue.length > 0) {
      const headers = headerIndex(candidateRowsValue, ["Candidate ID", "Candidate Number", "Chapter Theme ID", "Status", "Candidate Class", "Formal Step Class", "Source Reference", "Evidence Strength"], "Candidates", errors);
      const candidates = domain.candidates ?? [];
      const syntheticCandidates = candidates.filter((candidate) =>
        candidate.id.includes("synthetic") ||
        candidate.sourceReference?.includes("SYNTHETIC_TEST_DATA") ||
        candidate.observations.some((observation) => observation.includes("SYNTHETIC_TEST_DATA")) ||
        candidate.counterevidence.some((observation) => observation.includes("SYNTHETIC_TEST_DATA")) ||
        candidate.limitations.some((observation) => observation.includes("SYNTHETIC_TEST_DATA")));
      const markerColumnIndex = headers.get("SYNTHETIC_TEST_DATA");
      if (syntheticCandidates.length > 0) {
        const rawHeader = candidateRowsValue[0] ?? [];
        const markerHeaderCount = rawHeader.filter((value) => typeof value === "string" && value === "SYNTHETIC_TEST_DATA").length;
        if (markerColumnIndex === undefined || markerHeaderCount !== 1) {
          errors.push({
            code: "INVALID_TEST_MARKER",
            sheet: "Candidates",
            row: 1,
            path: "Candidates.SYNTHETIC_TEST_DATA",
            message: "Synthetic Candidate workbook must contain exactly one SYNTHETIC_TEST_DATA marker column.",
          });
        } else {
          for (const candidate of syntheticCandidates) {
            const candidateRowIndex = candidateRowsValue.findIndex((row, index) => index > 0 && String(textCell(row, headers.get("Candidate ID")) ?? "") === candidate.id);
            if (candidateRowIndex < 1) continue;
            if (candidateRowsValue[candidateRowIndex]![markerColumnIndex] !== "SYNTHETIC_TEST_DATA") {
              errors.push({
                code: "INVALID_TEST_MARKER",
                sheet: "Candidates",
                row: candidateRowIndex + 1,
                path: `Candidates.${candidate.id}.SYNTHETIC_TEST_DATA`,
                message: "Synthetic Candidate marker value is missing or changed.",
              });
            }
          }
        }
      }
      validateStableRows(candidateRowsValue, headers, "Candidate ID", "Candidate", candidates.map((candidate) => candidate.id), errors);
      if (!errors.some((error) => error.sheet === "Candidates")) {
        for (let rowIndex = 1; rowIndex < candidateRowsValue.length; rowIndex += 1) {
          const row = candidateRowsValue[rowIndex]!;
          const id = String(textCell(row, headers.get("Candidate ID")) ?? "");
          const records = findStableRecords(snapshot, "id", id);
          if (records.length !== 1) {
            errors.push({ code: "ROW_RELATION_INVALID", sheet: "Candidates", path: `Candidates[row=${rowIndex + 1}]`, row: rowIndex + 1, message: "Candidate stable ID does not resolve unambiguously." });
            continue;
          }
          const record = records[0]!;
          const status = textValue(textCell(row, headers.get("Status")));
          if (!status) errors.push({ code: "NULL_OR_EMPTY", sheet: "Candidates", path: `Candidates.${id}.status`, row: rowIndex + 1, message: "Candidate Status cannot be null or empty." });
          else setStringField(record, "status", status, "Candidates", rowIndex + 1, id, `candidates.${id}.status`, changes);
          applyNullableString(record, "sourceReference", textCell(row, headers.get("Source Reference")), "Candidates", rowIndex + 1, id, `candidates.${id}.sourceReference`, changes);
          const evidence = textCell(row, headers.get("Evidence Strength"));
          applyNullableString(record, "evidenceStrength", evidence, "Candidates", rowIndex + 1, id, `candidates.${id}.evidenceStrength`, changes);

          const originalCandidate = candidates.find((candidate) => candidate.id === id);
          if (originalCandidate) {
            validateImmutableColumns({
              sheet: "Candidates",
              rowNumber: rowIndex + 1,
              row,
              headers,
              originalRecord: originalCandidate as unknown as Readonly<Record<string, unknown>>,
              mappings: [
                { column: "Candidate ID", field: "id", kind: "string" },
                { column: "Candidate Number", field: "candidateNumber", kind: "string" },
                { column: "Chapter Theme ID", field: "chapterThemeId", kind: "string" },
                { column: "Candidate Class", field: "candidateClass", kind: "string" },
                { column: "Formal Step Class", field: "formalStepClass", kind: "string" },
              ],
              errors,
            });
            for (const [column, field] of [
              ["Observations", "observations"],
              ["Counterevidence", "counterevidence"],
              ["Limitations", "limitations"],
            ] as const) {
              const columnIndex = headers.get(column);
              if (columnIndex === undefined) continue;
              const originalValue = (originalCandidate as unknown as Record<string, unknown[]>)[field];
              const originalText = Array.isArray(originalValue) && originalValue.length > 0
                ? originalValue.join(field === "observations" ? " || " : " || ")
                : "";
              const editedText = textValue(row[columnIndex]);
              if ((editedText ?? "") !== originalText) {
                errors.push({
                  code: "ARRAY_FIELD_UNSUPPORTED",
                  sheet: "Candidates",
                  path: `Candidates.${id}.${field}`,
                  row: rowIndex + 1,
                  message: `Candidate array field ${field} is not supported for editable import.`,
                });
              }
            }
          }
        }
      }
    }
  } else if ((domain.candidates?.length ?? 0) > 0) {
    errors.push({
      code: "WORKSHEET_MISSING",
      sheet: "Candidates",
      path: "Candidates",
      message: "Required Candidates worksheet is missing.",
    });
  }

  for (const oldCandidateError of errors) {
    if (oldCandidateError.code === "ARRAY_FIELD_UNSUPPORTED") continue;
  }

  const accepted = errors.length === 0;
  return {
    restoredSnapshot: restored,
    mergedSnapshot: accepted ? snapshot : clone(restored),
    fieldChanges: accepted ? changes : [],
    parseErrors: errors,
    accepted,
  };
}

function restoreFromWorkbook(workbook: XLSX.WorkBook, errors: EditableThemeChainParseError[]): unknown | null {
  for (const name of ["Identity", "LosslessContainers", "LosslessFields"]) {
    if (!workbook.Sheets[name]) {
      errors.push({ code: "WORKSHEET_MISSING", sheet: name, path: name, message: `Lossless worksheet ${name} is missing.` });
    }
  }
  if (errors.some((error) => error.code === "WORKSHEET_MISSING")) return null;
  const containerRows = XLSX.utils.sheet_to_json(workbook.Sheets["LosslessContainers"]!, { header: 1, defval: null }) as unknown[][];
  const fieldRows = XLSX.utils.sheet_to_json(workbook.Sheets["LosslessFields"]!, { header: 1, defval: null }) as unknown[][];
  const containers = containerRows.slice(1).map((row) => [row[0], row[1], Number(row[2])] as ContainerRow);
  const fields = fieldRows.slice(1).map((row) => [row[0], row[1], row[2] === null ? "" : String(row[2])] as FieldRow);
  return restoreLossless(containers, fields);
}

function setStringField(
  record: Record<string, unknown>,
  field: string,
  next: string,
  sheet: EditableThemeChainFieldChange["sheet"],
  row: number,
  stableId: string,
  fieldPath: string,
  changes: EditableThemeChainFieldChange[],
): void {
  const oldValue = record[field];
  if (!equalDeep(oldValue, next)) {
    record[field] = next;
    changes.push({ sheet, row, stableId, fieldPath, oldValue, newValue: next });
  }
}

function validateStableRows(
  rows: readonly (readonly unknown[])[],
  headers: Map<string, number>,
  idColumn: string,
  label: string,
  originalIds: readonly string[],
  errors: EditableThemeChainParseError[],
): void {
  const idIndex = headers.get(idColumn);
  if (idIndex === undefined) return;
  const seen = new Set<string>();
  const present = new Set<string>();
  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index]!;
    if (row.every((value) => value === null || value === undefined || String(value).trim() === "")) {
      errors.push({ code: "DELETED_ROW", sheet: label === "Chapter Theme" ? "Chapters" : label === "Step" ? "Steps" : label === "MemberObservation" ? "MemberObservations" : "Candidates", path: `${label}[row=${index + 1}]`, row: index + 1, message: "Deleting an existing row is not supported." });
      continue;
    }
    const id = textValue(row[idIndex]);
    if (!id) {
      errors.push({ code: "MISSING_ID", sheet: label === "Chapter Theme" ? "Chapters" : label === "Step" ? "Steps" : label === "MemberObservation" ? "MemberObservations" : "Candidates", path: `${label}[row=${index + 1}].${idColumn}`, row: index + 1, message: "Stable ID is missing." });
      continue;
    }
    if (seen.has(id)) errors.push({ code: "DUPLICATE_ID", sheet: label === "Chapter Theme" ? "Chapters" : label === "Step" ? "Steps" : label === "MemberObservation" ? "MemberObservations" : "Candidates", path: `${label}.${id}`, row: index + 1, message: "Stable ID is duplicated." });
    seen.add(id);
    if (!originalIds.includes(id)) errors.push({ code: "UNKNOWN_ID", sheet: label === "Chapter Theme" ? "Chapters" : label === "Step" ? "Steps" : label === "MemberObservation" ? "MemberObservations" : "Candidates", path: `${label}.${id}`, row: index + 1, message: "Stable ID is unknown." });
    present.add(id);
  }
  for (const id of originalIds) {
    if (!present.has(id)) {
      errors.push({ code: "DELETED_ROW", sheet: label === "Chapter Theme" ? "Chapters" : label === "Step" ? "Steps" : label === "MemberObservation" ? "MemberObservations" : "Candidates", path: `${label}.${id}`, message: "Existing stable row is missing." });
    }
  }
}
