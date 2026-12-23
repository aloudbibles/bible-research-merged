
import { createHash } from "node:crypto";
import {
  REVIEWED_THEME_CHAIN_BUSINESS_TABLES,
  REVIEWED_THEME_CHAIN_LEGACY_PROFILES,
  type ReviewedThemeChainLegacyProfile,
} from "../normalization/reviewedThemeChainLegacyProfiles.js";
import type {
  ReviewedThemeChainV3BusinessRecord,
  ReviewedThemeChainV3BusinessTable,
  ReviewedThemeChainV3FieldState,
  ReviewedThemeChainV3ProfileId,
  ReviewedThemeChainV3ScriptureIdentity,
  ReviewedThemeChainV3Snapshot,
} from "../../../src/core/reviewedThemeChainV3/index.js";
import type { SqlValue } from "sql.js";

export const REVIEWED_THEME_CHAIN_SHADOW_CLASSIFICATIONS = [
  "EXACT_EQUIVALENT",
  "EXPECTED_EXPLICIT_FIELD_STATE",
  "EXPECTED_UNSUPPORTED_IDENTITY",
  "EXPECTED_REPRESENTATION_ORDER_DIFFERENCE",
  "REVISION_SELECTOR_CAPABILITY_DIFFERENCE",
  "UNEXPECTED_SEMANTIC_DIFFERENCE",
  "PROFILE_OR_SOURCE_MISMATCH",
  "READ_OR_INTEGRITY_FAILURE",
  "PRESENTATION_PROJECTION_UNSUPPORTED",
] as const;

export type ReviewedThemeChainShadowClassification =
  typeof REVIEWED_THEME_CHAIN_SHADOW_CLASSIFICATIONS[number];

export type ReviewedThemeChainHarnessStatus =
  | "OBSERVATION_CORRECT"
  | "OBSERVATION_INCOMPLETE"
  | "OBSERVATION_INVALID";

export type ReviewedThemeChainProductCompatibilityStatus =
  | "PASS"
  | "NO_GO"
  | "INSUFFICIENT_EVIDENCE";

export interface ReviewedThemeChainShadowOrderingEvidence {
  readonly collection: string;
  readonly parentId: string | null;
  readonly recordId: string;
  readonly v2Index: number | null;
  readonly v3Index: number | null;
  readonly businessOrderField: string | null;
  readonly v2BusinessOrder: unknown;
  readonly v3BusinessOrder: unknown;
  readonly parentRelationEqual: boolean;
  readonly businessFieldsEqual: boolean;
  readonly semanticOrderPreserved: boolean;
  readonly classification: ReviewedThemeChainShadowClassification;
  readonly reason: string;
}

export type ReviewedThemeChainShadowLayer =
  | "BUSINESS_TABLE"
  | "READER_DOMAIN"
  | "PRESENTATION_PROJECTION"
  | "SOURCE_LINEAGE"
  | "READER_ERROR"
  | "READ_ONLY_PROOF";

export interface ReviewedThemeChainShadowDifference {
  readonly layer: ReviewedThemeChainShadowLayer;
  readonly datasetId: string | null;
  readonly revisionId: string | null;
  readonly entityType: string;
  readonly entityId: string;
  readonly fieldPath: string;
  readonly v2Value: Readonly<Record<string, unknown>>;
  readonly v3Value: Readonly<Record<string, unknown>>;
  readonly classification: ReviewedThemeChainShadowClassification;
  readonly severity: "INFO" | "WARNING" | "ERROR";
  readonly evidence: readonly string[];
  readonly expected: string;
  readonly blocksProductCompatibility: boolean;
  readonly blocksHarnessAcceptance: boolean;
  readonly orderingEvidence?: ReviewedThemeChainShadowOrderingEvidence;
}

export interface ReviewedThemeChainShadowBusinessTableResult {
  readonly table: ReviewedThemeChainV3BusinessTable;
  readonly rowCountV2: number;
  readonly rowCountV3: number;
  readonly equal: boolean;
  readonly readerOrderEqual: boolean;
  readonly orderingDifferenceCount: number;
}

export interface ReviewedThemeChainHarnessGate {
  readonly name: string;
  readonly completed: boolean;
}

export interface ReviewedThemeChainShadowOutcomeAssessment {
  readonly harnessAssessment: Readonly<{
    readonly status: ReviewedThemeChainHarnessStatus;
    readonly evidence: readonly string[];
    readonly blockingFindings: readonly string[];
  }>;
  readonly productCompatibility: Readonly<{
    readonly status: ReviewedThemeChainProductCompatibilityStatus;
    readonly blockingDifferences: readonly string[];
    readonly unsupportedCapabilities: readonly string[];
    readonly evidence: readonly string[];
  }>;
}

export interface ReviewedThemeChainShadowRawRows {
  readonly table: string;
  readonly rows: readonly (readonly SqlValue[])[];
}

const MISSING = Symbol("shadow-missing");

function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return Object.fromEntries(
      Object.keys(record).sort().map((key) => [key, canonicalize(record[key])]),
    );
  }
  return value;
}

function digest(value: Uint8Array | string): string {
  return createHash("sha256").update(value).digest("hex");
}

function canonicalBytes(value: unknown): string {
  return JSON.stringify(canonicalize(value));
}

export function summarizeShadowValue(value: unknown): Readonly<Record<string, unknown>> {
  if (value === MISSING) return Object.freeze({ kind: "missing" });
  if (value === null) return Object.freeze({ kind: "null" });
  if (typeof value === "string") {
    return Object.freeze({
      kind: "string",
      length: value.length,
      sha256: digest(value),
    });
  }
  if (typeof value === "number") {
    return Object.freeze({
      kind: Number.isFinite(value) ? "number" : "non-finite-number",
      value: Number.isFinite(value) ? value : String(value),
    });
  }
  if (typeof value === "boolean") return Object.freeze({ kind: "boolean", value });
  if (value instanceof Uint8Array) {
    return Object.freeze({ kind: "blob", length: value.byteLength, sha256: digest(value) });
  }
  if (Array.isArray(value)) {
    return Object.freeze({
      kind: "array",
      length: value.length,
      sha256: digest(canonicalBytes(value)),
    });
  }
  if (typeof value === "object") {
    return Object.freeze({
      kind: "object",
      keys: Object.keys(value).sort(),
      sha256: digest(canonicalBytes(value)),
    });
  }
  return Object.freeze({ kind: typeof value });
}

function sameValue(left: unknown, right: unknown): boolean {
  if (left instanceof Uint8Array || right instanceof Uint8Array) {
    return left instanceof Uint8Array &&
      right instanceof Uint8Array &&
      left.length === right.length &&
      left.every((value, index) => value === right[index]);
  }
  return Object.is(left, right);
}

function makeDifference(
  input: Omit<ReviewedThemeChainShadowDifference, "v2Value" | "v3Value"> & {
    readonly v2Value: unknown;
    readonly v3Value: unknown;
    readonly v2ValueSummary?: Readonly<Record<string, unknown>>;
    readonly v3ValueSummary?: Readonly<Record<string, unknown>>;
  },
): ReviewedThemeChainShadowDifference {
  const { v2ValueSummary, v3ValueSummary, ...difference } = input;
  return Object.freeze({
    ...difference,
    v2Value: v2ValueSummary ?? summarizeShadowValue(input.v2Value),
    v3Value: v3ValueSummary ?? summarizeShadowValue(input.v3Value),
    evidence: Object.freeze([...input.evidence]),
  });
}

function compareNode(
  differences: ReviewedThemeChainShadowDifference[],
  context: {
    readonly layer: ReviewedThemeChainShadowLayer;
    readonly datasetId: string | null;
    readonly revisionId: string | null;
    readonly entityType: string;
    readonly entityId: string;
    readonly fieldPath: string;
    readonly classification: ReviewedThemeChainShadowClassification;
    readonly severity: "INFO" | "WARNING" | "ERROR";
    readonly evidence: readonly string[];
    readonly expected: string;
    readonly blocksProductCompatibility: boolean;
    readonly blocksHarnessAcceptance: boolean;
  },
  left: unknown,
  right: unknown,
): void {
  if (sameValue(left, right)) return;
  if (Array.isArray(left) && Array.isArray(right)) {
    if (left.length !== right.length) {
      differences.push(makeDifference({
        ...context,
        v2Value: left,
        v3Value: right,
      }));
    }
    const sharedLength = Math.min(left.length, right.length);
    for (let index = 0; index < sharedLength; index += 1) {
      compareNode(differences, { ...context, fieldPath: `${context.fieldPath}[${index}]` }, left[index], right[index]);
    }
    return;
  }
  if (isRecord(left) && isRecord(right)) {
    const keys = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
    for (const key of keys) {
      const leftValue = Object.hasOwn(left, key) ? left[key] : MISSING;
      const rightValue = Object.hasOwn(right, key) ? right[key] : MISSING;
      compareNode(
        differences,
        { ...context, fieldPath: context.fieldPath ? `${context.fieldPath}.${key}` : key },
        leftValue,
        rightValue,
      );
    }
    return;
  }
  differences.push(makeDifference({
    ...context,
    v2Value: left,
    v3Value: right,
  }));
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) && !(value instanceof Uint8Array);
}

export function compareShadowReaderValues(
  differences: ReviewedThemeChainShadowDifference[],
  input: {
    readonly datasetId: string;
    readonly revisionId: string;
    readonly entityType: string;
    readonly entityId: string;
    readonly operation: string;
    readonly v2: unknown;
    readonly v3: unknown;
  },
): boolean {
  const firstDifference = differences.length;
  compareNode(differences, {
    layer: "READER_DOMAIN",
    datasetId: input.datasetId,
    revisionId: input.revisionId,
    entityType: input.entityType,
    entityId: input.entityId,
    fieldPath: input.operation,
    classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
    severity: "ERROR",
    evidence: [`Compared ${input.operation} output from each explicitly opened Reader.`],
    expected: "The corresponding v2 and v3 Reader values and array order are identical.",
    blocksProductCompatibility: true,
    blocksHarnessAcceptance: false,
  }, input.v2, input.v3);
  return differences.length === firstDifference;
}

export function compareShadowReaderIds(
  differences: ReviewedThemeChainShadowDifference[],
  input: {
    readonly datasetId: string;
    readonly revisionId: string;
    readonly entityType: string;
    readonly entityId: string;
    readonly operation: string;
    readonly v2: readonly string[];
    readonly v3: readonly string[];
  },
): boolean {
  const startingCount = differences.length;
  const countIds = (ids: readonly string[]) => {
    const counts = new Map<string, number>();
    for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    return counts;
  };
  const leftCounts = countIds(input.v2);
  const rightCounts = countIds(input.v3);
  const allIds = [...new Set([...leftCounts.keys(), ...rightCounts.keys()])].sort(compareText);
  for (const id of allIds) {
    const leftCount = leftCounts.get(id) ?? 0;
    const rightCount = rightCounts.get(id) ?? 0;
    if (leftCount === rightCount && leftCount <= 1) continue;
    differences.push(makeDifference({
      layer: "READER_DOMAIN",
      datasetId: input.datasetId,
      revisionId: input.revisionId,
      entityType: input.entityType,
      entityId: id,
      fieldPath: `${input.operation}.${leftCount > 1 || rightCount > 1 ? "$duplicateId" : "$membership"}`,
      v2Value: leftCount,
      v3Value: rightCount,
      classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
      severity: "ERROR",
      evidence: ["Reader records were correlated by stable identity; duplicate and missing identities are explicit."],
      expected: "Each stable identity occurs exactly once in both Reader results.",
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    }));
  }
  return differences.length === startingCount;
}

export interface ReviewedThemeChainShadowReaderRecord {
  readonly recordId: string;
  readonly parentId: string | null;
  readonly businessOrder: unknown;
  readonly fields: Readonly<Record<string, unknown>>;
}

function compareOrderValue(left: unknown, right: unknown): number | null {
  if (typeof left === "number" && typeof right === "number") return left - right;
  if (typeof left === "string" && typeof right === "string") return compareText(left, right);
  if (Array.isArray(left) && Array.isArray(right) && left.length === right.length) {
    for (let index = 0; index < left.length; index += 1) {
      const compared = compareOrderValue(left[index], right[index]);
      if (compared === null) return null;
      if (compared !== 0) return compared;
    }
    return 0;
  }
  return Object.is(left, right) ? 0 : null;
}

function sameOrderValue(left: unknown, right: unknown): boolean {
  return compareOrderValue(left, right) === 0;
}

function validChapterSequence(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 1189;
}

function completeOrderValue(value: unknown, businessOrderField: string | null): boolean {
  if (businessOrderField === "fromChapterSequence,toChapterSequence,transitionId") {
    return Array.isArray(value) &&
      value.length === 3 &&
      validChapterSequence(value[0]) &&
      validChapterSequence(value[1]) &&
      typeof value[2] === "string" &&
      value[2].trim().length > 0;
  }
  if (Array.isArray(value)) {
    return value.length > 0 &&
      value.every((entry) =>
        (typeof entry === "number" && Number.isSafeInteger(entry) && entry > 0) ||
        (typeof entry === "string" && entry.trim().length > 0),
      );
  }
  return (typeof value === "number" &&
      Number.isSafeInteger(value) &&
      value >= 0) ||
    (typeof value === "string" && value.trim().length > 0);
}

function independentlyCanonicalOrder(
  records: readonly ReviewedThemeChainShadowReaderRecord[],
  businessOrderField: string | null,
): boolean {
  if (businessOrderField === null || records.length === 0) return false;
  if (new Set(records.map((record) => record.recordId)).size !== records.length) return false;
  if (!records.every((record) => completeOrderValue(record.businessOrder, businessOrderField))) return false;
  const parentGroups = new Map<string, ReviewedThemeChainShadowReaderRecord[]>();
  for (const record of records) {
    const parentKey = record.parentId ?? "<root>";
    const group = parentGroups.get(parentKey) ?? [];
    group.push(record);
    parentGroups.set(parentKey, group);
  }
  for (const group of parentGroups.values()) {
    for (let left = 0; left < group.length; left += 1) {
      for (let right = left + 1; right < group.length; right += 1) {
        const order = compareOrderValue(group[left]!.businessOrder, group[right]!.businessOrder);
        if (order === null || order === 0) return false;
      }
    }
    if (!group.every((record, index) =>
      index === 0 ||
      (compareOrderValue(group[index - 1]!.businessOrder, record.businessOrder) ?? 0) < 0,
    )) return false;
  }
  return true;
}

function uniqueOrderedIds(
  records: readonly ReviewedThemeChainShadowReaderRecord[],
): readonly string[] | null {
  const ids = records.map((record) => record.recordId);
  return new Set(ids).size === ids.length ? ids : null;
}

export function compareShadowReaderRecords(
  differences: ReviewedThemeChainShadowDifference[],
  input: {
    readonly datasetId: string;
    readonly revisionId: string;
    readonly collection: string;
    readonly entityType: string;
    readonly parentId: string | null;
    readonly businessOrderField: string | null;
    readonly v2: readonly ReviewedThemeChainShadowReaderRecord[];
    readonly v3: readonly ReviewedThemeChainShadowReaderRecord[];
  },
): Readonly<{ readonly fieldsEqual: boolean; readonly orderEqual: boolean; readonly orderingDifferenceCount: number }> {
  const startingCount = differences.length;
  const leftIds = uniqueOrderedIds(input.v2);
  const rightIds = uniqueOrderedIds(input.v3);
  const leftById = new Map(input.v2.map((record) => [record.recordId, record]));
  const rightById = new Map(input.v3.map((record) => [record.recordId, record]));
  const allIds = [...new Set([...leftById.keys(), ...rightById.keys()])].sort(compareText);
  const countIds = (records: readonly ReviewedThemeChainShadowReaderRecord[]) => {
    const counts = new Map<string, number>();
    for (const record of records) counts.set(record.recordId, (counts.get(record.recordId) ?? 0) + 1);
    return counts;
  };
  const leftCounts = countIds(input.v2);
  const rightCounts = countIds(input.v3);
  let allFieldsEqual = leftIds !== null && rightIds !== null &&
    leftIds.length === rightIds.length && leftIds.every((id) => rightById.has(id));
  for (const recordId of allIds) {
    const leftCount = leftCounts.get(recordId) ?? 0;
    const rightCount = rightCounts.get(recordId) ?? 0;
    if (leftCount < 2 && rightCount < 2) continue;
    allFieldsEqual = false;
    differences.push(makeDifference({
      layer: "READER_DOMAIN",
      datasetId: input.datasetId,
      revisionId: input.revisionId,
      entityType: input.entityType,
      entityId: recordId,
      fieldPath: `${input.collection}.$duplicateId`,
      v2Value: leftCount,
      v3Value: rightCount,
      classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
      severity: "ERROR",
      evidence: ["Duplicate stable identities were counted explicitly before record comparison."],
      expected: "Each stable identity occurs no more than once in each Reader result.",
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    }));
  }
  for (const recordId of allIds) {
    const left = leftById.get(recordId);
    const right = rightById.get(recordId);
    if (!left || !right) {
      allFieldsEqual = false;
      differences.push(makeDifference({
        layer: "READER_DOMAIN",
        datasetId: input.datasetId,
        revisionId: input.revisionId,
        entityType: input.entityType,
        entityId: recordId,
        fieldPath: `${input.collection}.$membership`,
        v2Value: left ? "present" : MISSING,
        v3Value: right ? "present" : MISSING,
        classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
        severity: "ERROR",
        evidence: ["Stable record identities were compared independently of returned array position."],
        expected: "Every business record identity occurs in both Reader results.",
        blocksProductCompatibility: true,
        blocksHarnessAcceptance: false,
      }));
      continue;
    }
    if (left.parentId !== right.parentId) {
      allFieldsEqual = false;
      differences.push(makeDifference({
        layer: "READER_DOMAIN",
        datasetId: input.datasetId,
        revisionId: input.revisionId,
        entityType: input.entityType,
        entityId: recordId,
        fieldPath: `${input.collection}.$parentId`,
        v2Value: left.parentId,
        v3Value: right.parentId,
        classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
        severity: "ERROR",
        evidence: ["Parent relationships were compared for the same stable record identity."],
        expected: "A stable record retains its parent identity across Readers.",
        blocksProductCompatibility: true,
        blocksHarnessAcceptance: false,
      }));
    }
    if (!sameOrderValue(left.businessOrder, right.businessOrder)) {
      allFieldsEqual = false;
      differences.push(makeDifference({
        layer: "READER_DOMAIN",
        datasetId: input.datasetId,
        revisionId: input.revisionId,
        entityType: input.entityType,
        entityId: recordId,
        fieldPath: `${input.collection}.$businessOrder`,
        v2Value: left.businessOrder,
        v3Value: right.businessOrder,
        classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
        severity: "ERROR",
        evidence: ["Explicit business-order values were compared by stable record identity, independently of traversal order."],
        expected: "The same record retains its business-order value across Readers.",
        blocksProductCompatibility: true,
        blocksHarnessAcceptance: false,
      }));
    }
    const equal = compareShadowReaderValues(differences, {
      datasetId: input.datasetId,
      revisionId: input.revisionId,
      entityType: input.entityType,
      entityId: recordId,
      operation: `${input.collection}.fields`,
      v2: left.fields,
      v3: right.fields,
    });
    allFieldsEqual = allFieldsEqual && equal;
  }

  const v2Positions = new Map(input.v2.map((record, index) => [record.recordId, index]));
  const v3Positions = new Map(input.v3.map((record, index) => [record.recordId, index]));
  const orderDiffers = leftIds === null || rightIds === null ||
    leftIds.length !== rightIds.length ||
    leftIds.some((id, index) => rightIds[index] !== id);

  let businessOrderUnique = input.businessOrderField !== null &&
    (
      input.businessOrderField === "fromChapterSequence,toChapterSequence,transitionId" ||
      input.businessOrderField.split(",").every((field) =>
        !/(?:^|_)(?:id)$|(?:[A-Za-z])Id$/i.test(field.trim()),
      )
    ) &&
    leftIds !== null && rightIds !== null && leftIds.length === rightIds.length &&
    leftIds.every((id) => rightById.has(id));
  const v2IndependentCanonical = independentlyCanonicalOrder(input.v2, input.businessOrderField);
  const v3IndependentCanonical = independentlyCanonicalOrder(input.v3, input.businessOrderField);
  const v2Canonical = businessOrderUnique && v2IndependentCanonical;
  const v3Canonical = businessOrderUnique && v3IndependentCanonical;
  if (!orderDiffers && input.businessOrderField !== null &&
      (!v2Canonical || !v3Canonical)) {
    differences.push(makeDifference({
      layer: "READER_DOMAIN",
      datasetId: input.datasetId,
      revisionId: input.revisionId,
      entityType: input.entityType,
      entityId: input.collection,
      fieldPath: `${input.collection}.$canonicalOrder`,
      v2Value: input.v2.map((record) => record.businessOrder),
      v3Value: input.v3.map((record) => record.businessOrder),
      classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
      severity: "ERROR",
      evidence: ["A Reader result was rejected unless every complete business-order tuple is unique and canonically ordered independently."],
      expected: "Each Reader independently has complete, unique, canonical business-order values.",
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    }));
  }
  if (!orderDiffers) {
    const independentlyValid = input.businessOrderField === null ||
      (v2Canonical && v3Canonical);
    return Object.freeze({
      fieldsEqual: allFieldsEqual && differences.length === startingCount,
      orderEqual: independentlyValid,
      orderingDifferenceCount: 0,
    });
  }
  const semanticOrderPreserved = businessOrderUnique &&
    v2Canonical &&
    v3Canonical &&
    allFieldsEqual &&
    input.v2.every((record) => {
      const other = rightById.get(record.recordId);
      return other !== undefined &&
        sameOrderValue(record.businessOrder, other.businessOrder) &&
        record.parentId === other.parentId;
    });
  const classification: ReviewedThemeChainShadowClassification = semanticOrderPreserved
    ? "EXPECTED_REPRESENTATION_ORDER_DIFFERENCE"
    : "UNEXPECTED_SEMANTIC_DIFFERENCE";
  const orderingDifferenceCount = allIds.filter((id) =>
    v2Positions.get(id) !== v3Positions.get(id),
  ).length;
  for (const recordId of allIds) {
    const v2Index = v2Positions.get(recordId) ?? null;
    const v3Index = v3Positions.get(recordId) ?? null;
    if (v2Index === v3Index) continue;
    const left = leftById.get(recordId);
    const right = rightById.get(recordId);
    const evidence: ReviewedThemeChainShadowOrderingEvidence = Object.freeze({
      collection: input.collection,
      parentId: input.parentId,
      recordId,
      v2Index,
      v3Index,
      businessOrderField: input.businessOrderField,
      v2BusinessOrder: left?.businessOrder ?? null,
      v3BusinessOrder: right?.businessOrder ?? null,
      parentRelationEqual: left !== undefined && right !== undefined && left.parentId === right.parentId,
      businessFieldsEqual: left !== undefined && right !== undefined &&
        sameValue(canonicalBytes(left.fields), canonicalBytes(right.fields)),
      semanticOrderPreserved,
      classification,
      reason: semanticOrderPreserved
        ? "Stable identities, parent relations, business fields, and unique explicit business-order values agree; only Reader traversal order differs."
        : input.businessOrderField === null
          ? "No explicit business-order field proves that the changed Reader order is representational."
          : "Identity, parent, field, uniqueness, or business-order evidence is insufficient to prove a representation-only difference.",
    });
    differences.push(makeDifference({
      layer: "READER_DOMAIN",
      datasetId: input.datasetId,
      revisionId: input.revisionId,
      entityType: input.entityType,
      entityId: recordId,
      fieldPath: `${input.collection}.$order`,
      v2Value: v2Index,
      v3Value: v3Index,
      classification,
      severity: semanticOrderPreserved ? "INFO" : "ERROR",
      evidence: [evidence.reason],
      expected: "Only a proven Reader traversal-order difference may be classified as representational.",
      blocksProductCompatibility: !semanticOrderPreserved,
      blocksHarnessAcceptance: false,
      orderingEvidence: evidence,
    }));
  }
  return Object.freeze({
    fieldsEqual: allFieldsEqual,
    orderEqual: !orderDiffers,
    orderingDifferenceCount,
  });
}

export function compareReviewedThemeChainBusinessTables(
  profile: ReviewedThemeChainLegacyProfile,
  v2Tables: readonly ReviewedThemeChainShadowRawRows[],
  v3Snapshot: ReviewedThemeChainV3Snapshot,
  differences: ReviewedThemeChainShadowDifference[],
  datasetId: string,
  revisionId: string,
): readonly ReviewedThemeChainShadowBusinessTableResult[] {
  const v2ByTable = new Map(v2Tables.map((item) => [item.table, item.rows]));
  const results: ReviewedThemeChainShadowBusinessTableResult[] = [];

  for (const table of REVIEWED_THEME_CHAIN_BUSINESS_TABLES) {
    const tableName = table.name as ReviewedThemeChainV3BusinessTable;
    const leftRows = v2ByTable.get(table.name) ?? [];
    const rightRows = v3Snapshot.businessRecords[tableName];
    const columns = profile.tableColumns[table.name] ?? [];
    const v2SequenceByChapterId = tableName === "reviewed_theme_transition"
      ? new Map(
          (v2ByTable.get("reviewed_theme_chapter") ?? []).map((row) => {
            const fields = Object.fromEntries(
              (profile.tableColumns.reviewed_theme_chapter ?? []).map((column, index) =>
                [column, row[index] ?? null]),
            );
                const sequenceNo = typeof fields.sequence_no === "number" &&
                  Number.isSafeInteger(fields.sequence_no) &&
                  fields.sequence_no > 0 &&
                  fields.sequence_no <= 1189
                  ? fields.sequence_no
                  : null;
                return [String(fields.chapter_theme_id), sequenceNo];
          }),
        )
      : null;
    const v3SequenceByChapterId = tableName === "reviewed_theme_transition"
      ? new Map(v3Snapshot.businessRecords.reviewed_theme_chapter.map((record) =>
              [record.recordId,
                typeof record.fields.sequence_no === "number" &&
                Number.isSafeInteger(record.fields.sequence_no) &&
                record.fields.sequence_no > 0 &&
                record.fields.sequence_no <= 1189
                  ? record.fields.sequence_no
                  : null]))
      : null;
    const v2Records = leftRows.map((row) => {
      const fields = Object.fromEntries(columns.map((column, index) => [column, row[index] ?? null]));
      return Object.freeze({
        recordId: String(fields[table.primaryKey]),
        parentId: businessParentId(table.name, fields),
        businessOrder: tableName === "reviewed_theme_transition"
          ? [
              v2SequenceByChapterId?.get(String(fields.from_chapter_theme_id)) ?? null,
              v2SequenceByChapterId?.get(String(fields.to_chapter_theme_id)) ?? null,
              String(fields.transition_id),
            ]
          : table.orderBy.filter((field) => !/(?:^|_)id$/.test(field)).map((field) => fields[field] ?? null),
        fields: Object.freeze(fields),
      });
    });
    const v3Records = rightRows.map((record) => Object.freeze({
      recordId: record.recordId,
      parentId: businessParentId(table.name, record.fields),
      businessOrder: tableName === "reviewed_theme_transition"
        ? [
            v3SequenceByChapterId?.get(String(record.fields.from_chapter_theme_id)) ?? null,
            v3SequenceByChapterId?.get(String(record.fields.to_chapter_theme_id)) ?? null,
            record.recordId,
          ]
        : table.orderBy.filter((field) => !/(?:^|_)id$/.test(field)).map((field) => record.fields[field] ?? null),
      fields: Object.freeze(Object.fromEntries(columns.map((column) => [column, record.fields[column]]))),
    }));
    const sortedV2Records = tableName === "reviewed_theme_transition"
      ? [...v2Records].sort((left, right) =>
          compareOrderValue(left.businessOrder, right.businessOrder) ?? 0)
      : v2Records;
    const sortedV3Records = tableName === "reviewed_theme_transition"
      ? [...v3Records].sort((left, right) =>
          compareOrderValue(left.businessOrder, right.businessOrder) ?? 0)
      : v3Records;
    const result = compareShadowReaderRecords(differences, {
      datasetId,
      revisionId,
      collection: table.name,
      entityType: table.name,
      parentId: null,
      businessOrderField: tableName === "reviewed_theme_transition"
        ? "fromChapterSequence,toChapterSequence,transitionId"
        : table.orderBy.filter((field) => !/(?:^|_)id$/.test(field)).join(",") || null,
      v2: sortedV2Records,
      v3: sortedV3Records,
    });
    results.push(Object.freeze({
      table: tableName,
      rowCountV2: leftRows.length,
      rowCountV3: rightRows.length,
      equal: result.fieldsEqual && leftRows.length === rightRows.length,
      readerOrderEqual: result.orderEqual,
      orderingDifferenceCount: result.orderingDifferenceCount,
    }));
  }
  return Object.freeze(results);
}

function businessParentId(
  table: string,
  fields: Readonly<Record<string, unknown>>,
): string | null {
  const parentField = {
    reviewed_theme_revision: "dataset_id",
    reviewed_theme_member: "revision_id",
    reviewed_theme_chapter: "revision_id",
    reviewed_theme_chapter_member: "chapter_theme_id",
    reviewed_theme_step: "chapter_theme_id",
    reviewed_theme_step_member: "theme_step_id",
    reviewed_theme_anchor: "step_member_id",
    reviewed_theme_transition: "revision_id",
    reviewed_theme_note: "revision_id",
  }[table];
  const parent = parentField ? fields[parentField] : null;
  return typeof parent === "string" ? parent : null;
}

export function appendExplicitExtensionDifferences(
  snapshot: ReviewedThemeChainV3Snapshot,
  differences: ReviewedThemeChainShadowDifference[],
  datasetId: string,
  revisionId: string,
): Readonly<{
  readonly fieldStateCounts: Readonly<Record<string, number>>;
  readonly identityStateCounts: Readonly<Record<string, number>>;
  readonly identityPolicyValid: boolean;
}> {
  const fieldStateCounts: Record<string, number> = {};
  for (const item of snapshot.fieldStates) {
    fieldStateCounts[item.state] = (fieldStateCounts[item.state] ?? 0) + 1;
    differences.push(makeDifference({
      layer: "READER_DOMAIN",
      datasetId,
      revisionId,
      entityType: "field-state",
      entityId: `${item.sourceTable}:${item.sourceRecordId}`,
      fieldPath: item.fieldName,
      v2Value: MISSING,
      v3Value: { state: item.state, originalValueJson: item.originalValueJson },
      v2ValueSummary: Object.freeze({ kind: "not-represented-in-v2" }),
      v3ValueSummary: Object.freeze({
        kind: "field-state",
        state: item.state,
        originalValueJson: summarizeShadowValue(item.originalValueJson),
      }),
      classification: "EXPECTED_EXPLICIT_FIELD_STATE",
      severity: "INFO",
      evidence: ["The v3 Reader returned the validated Field State with source-bound provenance."],
      expected: "v2 does not represent this Field State; retain it as v3-only information.",
      blocksProductCompatibility: false,
      blocksHarnessAcceptance: false,
    }));
  }

  const identityStateCounts: Record<string, number> = {};
  let identityPolicyValid = true;
  for (const item of snapshot.scriptureIdentities) {
    identityStateCounts[item.identityState] = (identityStateCounts[item.identityState] ?? 0) + 1;
    const expectedUnknown = snapshot.candidate.profileId === "MARK_2KINGS_LEGACY_V2";
    const valid = validateScriptureIdentityProfile(snapshot.candidate.profileId, item);
    if (!valid) identityPolicyValid = false;

    differences.push(makeDifference({
      layer: "READER_DOMAIN",
      datasetId,
      revisionId,
      entityType: "scripture-identity",
      entityId: `${item.sourceTable}:${item.sourceRecordId}`,
      fieldPath: "identityState",
      v2Value: MISSING,
      v3Value: item,
      v2ValueSummary: Object.freeze({ kind: "not-represented-in-v2" }),
      v3ValueSummary: Object.freeze({
        kind: "scripture-identity",
        profileId: item.profileId,
        originalWorkToken: item.originalWorkToken,
        resolvedWork: item.resolvedWork,
        identityState: item.identityState,
        bookCode: item.bookCode,
        navigationCapability: item.navigationCapability,
      }),
      classification: expectedUnknown
        ? "EXPECTED_UNSUPPORTED_IDENTITY"
        : "EXPECTED_EXPLICIT_FIELD_STATE",
      severity: valid ? "INFO" : "ERROR",
      evidence: [
        "The v3 Reader validated identity state against its internally approved candidate profile.",
        expectedUnknown
          ? "Mark / 2 Kings retains the original Work token, null resolved Work, and unsupported navigation."
          : "Luke / 1 Samuel retains CUVS identity and supported-by-identity capability without navigating.",
      ],
      expected: expectedUnknown
        ? "Do not resolve this legacy Work or create a Scripture navigation target."
        : "Retain the explicit CUVS identity without performing product navigation.",
      blocksProductCompatibility: !valid,
      blocksHarnessAcceptance: !valid,
    }));
  }

  return Object.freeze({
    fieldStateCounts: Object.freeze(fieldStateCounts),
    identityStateCounts: Object.freeze(identityStateCounts),
    identityPolicyValid,
  });
}

export function validateScriptureIdentityProfile(
  profileId: ReviewedThemeChainV3ProfileId,
  value: unknown,
): boolean {
  if (!isRecord(value)) return false;
  if (value.profileId !== profileId ||
      typeof value.sourceTable !== "string" ||
      (value.sourceTable !== "reviewed_theme_member" && value.sourceTable !== "reviewed_theme_anchor") ||
      typeof value.sourceRecordId !== "string" ||
      value.sourceRecordId.length === 0) {
    return false;
  }
  if (profileId === "MARK_2KINGS_LEGACY_V2") {
    return (value.originalWorkToken === "Mark" || value.originalWorkToken === "2Kgs") &&
      value.originalWorkToken === value.bookCode &&
      value.resolvedWork === null &&
      value.identityState === "UNKNOWN_LEGACY" &&
      value.navigationCapability === "UNSUPPORTED_UNKNOWN_WORK";
  }
  return value.originalWorkToken === "CUVS" &&
    value.resolvedWork === "CUVS" &&
    value.identityState === "VERIFIED" &&
    value.navigationCapability === "SUPPORTED_BY_IDENTITY" &&
    (value.bookCode === "Luke" || value.bookCode === "1Sam");
}


// Validate the extension against the pinned source profile AND the original business row.
// Coverage alone is not evidence of a truthful Field State payload.
function validShadowFieldPayload(
  item: Record<string, unknown>,
  businessRecords: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>>,
  profileId: ReviewedThemeChainV3ProfileId,
): boolean {
  const table = item.sourceTable;
  const recordId = item.sourceRecordId;
  const fieldName = item.fieldName;
  if ((table !== "reviewed_theme_chapter" && table !== "reviewed_theme_step") ||
      typeof recordId !== "string" || typeof fieldName !== "string") return false;
  const profile = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find((p) => p.id === profileId);
  const row = businessRecords[table].find((record) => record.recordId === recordId);
  if (!profile || !row) return false;
  const absent = profile.absentColumns.includes(`${table}.${fieldName}`) ||
    !profile.tableColumns[table]?.includes(fieldName);
  if (absent) return item.state === "COLUMN_ABSENT" && item.originalValueJson === null;
  if (!Object.prototype.hasOwnProperty.call(row.fields, fieldName)) return false;
  const value = row.fields[fieldName];
  if (value === null) return item.state === "NULL_VALUE" && item.originalValueJson === "null";
  if (value === "") return item.state === "EMPTY_STRING" && item.originalValueJson === '""';
  if (value === "UNCLASSIFIED") return item.state === "EXPLICIT_UNCLASSIFIED" &&
    item.originalValueJson === '"UNCLASSIFIED"';
  return item.state === "PRESENT_VALUE" && item.originalValueJson === JSON.stringify(value);
}

export function validateV3ExtensionCompleteness(
  profileId: ReviewedThemeChainV3ProfileId,
  businessRecords: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>>,
  fieldStates: unknown,
  identities: unknown,
): boolean {
  return validateV3FieldStateCompleteness(profileId, businessRecords, fieldStates) &&
    validateV3ScriptureIdentityCoverage(profileId, businessRecords, identities);
}

export function validateV3FieldStateCompleteness(
  profileId: ReviewedThemeChainV3ProfileId,
  businessRecords: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>>,
  fieldStates: unknown,
  expectedSourceSqliteSha256: string = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find((p) => p.id === profileId)?.sourceSqliteSha256 ?? "",
): boolean {
  if (!Array.isArray(fieldStates)) return false;
  const requiredFields = {
    reviewed_theme_chapter: ["research_confidence", "research_provenance_json"],
    reviewed_theme_step: [
      "evidence_strength",
      "support_assessment",
      "research_provenance_json",
      "source_row",
    ],
  } as const;
  const requiredKeys = new Set<string>();
  for (const table of ["reviewed_theme_chapter", "reviewed_theme_step"] as const) {
    for (const record of businessRecords[table]) {
      for (const fieldName of requiredFields[table]) {
        requiredKeys.add(`${table}\u0000${record.recordId}\u0000${fieldName}`);
      }
    }
  }
  const actualKeys = fieldStates.map((value) => {
    if (!isRecord(value) ||
        typeof value.sourceTable !== "string" ||
        typeof value.sourceRecordId !== "string" ||
        typeof value.fieldName !== "string") {
      return null;
    }
    return `${value.sourceTable}\u0000${value.sourceRecordId}\u0000${value.fieldName}`;
  });
  if (actualKeys.length !== requiredKeys.size || new Set(actualKeys).size !== actualKeys.length ||
      actualKeys.some((key) => key === null || !requiredKeys.has(key)) ||
      fieldStates.some((item) => !isRecord(item) || item.legacyProfileId !== profileId ||
        item.sourceSqliteSha256 !== expectedSourceSqliteSha256 ||
        !validShadowFieldPayload(item, businessRecords, profileId))) {
    return false;
  }
  return true;
}

export function validateV3ScriptureIdentityCoverage(
  profileId: ReviewedThemeChainV3ProfileId,
  businessRecords: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>>,
  identities: unknown,
  expectedSourceSqliteSha256: string = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find((p) => p.id === profileId)?.sourceSqliteSha256 ?? "",
): boolean {
  if (!Array.isArray(identities)) return false;
  const expectedIdentities = [
    ...businessRecords.reviewed_theme_member.map((record) =>
      `reviewed_theme_member\u0000${record.recordId}`,
    ),
    ...businessRecords.reviewed_theme_anchor.map((record) =>
      `reviewed_theme_anchor\u0000${record.recordId}`,
    ),
  ];
  const actualIdentities = identities.map((value) => {
    if (!isRecord(value) || typeof value.sourceTable !== "string" || typeof value.sourceRecordId !== "string") {
      return null;
    }
    return `${value.sourceTable}\u0000${value.sourceRecordId}`;
  });
  return actualIdentities.length === expectedIdentities.length &&
    new Set(actualIdentities).size === actualIdentities.length &&
    !actualIdentities.some((key) => key === null || !expectedIdentities.includes(key)) &&
    !expectedIdentities.some((key) => !actualIdentities.includes(key)) &&
    identities.every((item) => validateScriptureIdentityProfile(profileId, item) &&
      isRecord(item) && item.sourceSqliteSha256 === expectedSourceSqliteSha256);
}

export function classifyStableReaderError(
  reader: "v2" | "v3",
  error: unknown,
): string {
  const code = typeof error === "object" && error !== null && "code" in error
    ? String(error.code)
    : "";
  if (reader === "v2") {
    if (code === "THEME_CHAIN_MANIFEST_INVALID" ||
        code.startsWith("MANIFEST_SOURCE_")) return "INVALID_MANIFEST";
    if (code === "THEME_CHAIN_APPLICATION_ID_MISMATCH") return "APPLICATION_ID_MISMATCH";
    if (code === "THEME_CHAIN_USER_VERSION_MISMATCH") return "UNSUPPORTED_SCHEMA";
    if (code === "THEME_CHAIN_ASSET_HASH_MISMATCH") return "SQLITE_HASH_MISMATCH";
    if (code === "THEME_CHAIN_INTEGRITY_CHECK_FAILED" ||
        code === "THEME_CHAIN_FOREIGN_KEY_CHECK_FAILED") return "INTEGRITY_FAILURE";
    if (code === "THEME_CHAIN_DATASET_MISSING") return "DATASET_NOT_FOUND";
    if (code === "THEME_CHAIN_CURRENT_REVISION_MISSING" ||
        code === "THEME_CHAIN_REVISION_MANIFEST_MISMATCH") return "REVISION_NOT_FOUND";
    if (code === "THEME_CHAIN_DUPLICATE_SEQUENCE") return "CHAPTER_INVALID";
    if (code === "THEME_CHAIN_CURRENT_REVISION_NOT_PUBLISHED") return "REVISION_INVALID";
    if (error instanceof Error && error.message.includes("disposed")) return "READER_DISPOSED";
    return "UNKNOWN_V2_READER_ERROR";
  }
  if (code === "V3_MANIFEST_INVALID" || code === "V3_MANIFEST_HASH_MISMATCH") return "INVALID_MANIFEST";
  if (code === "V3_PROFILE_REQUIRED" || code === "V3_PROFILE_UNSUPPORTED") return "PROFILE_INVALID";
  if (code === "V3_CANDIDATE_IDENTITY_MISMATCH") return "PROFILE_OR_SOURCE_MISMATCH";
  if (code === "V3_DATABASE_HASH_MISMATCH") return "SQLITE_HASH_MISMATCH";
  if (code === "V3_USER_VERSION_MISMATCH") return "UNSUPPORTED_SCHEMA";
  if (code === "V3_INTEGRITY_CHECK_FAILED" || code === "V3_FOREIGN_KEY_CHECK_FAILED") {
    return "INTEGRITY_FAILURE";
  }
  if (code === "V3_DATASET_NOT_FOUND") return "DATASET_NOT_FOUND";
  if (code === "V3_REVISION_NOT_FOUND") return "REVISION_NOT_FOUND";
  if (code === "V3_CHAPTER_NOT_FOUND") return "CHAPTER_NOT_FOUND";
  if (code === "V3_READER_DISPOSED") return "READER_DISPOSED";
  if (code.startsWith("V3_SCHEMA_")) return "UNSUPPORTED_SCHEMA";
  return "UNKNOWN_V3_READER_ERROR";
}

export function sortDifferences(
  differences: readonly ReviewedThemeChainShadowDifference[],
): readonly ReviewedThemeChainShadowDifference[] {
  return Object.freeze([...differences].sort((left, right) =>
    compareText(left.layer, right.layer) ||
    compareText(left.datasetId ?? "", right.datasetId ?? "") ||
    compareText(left.revisionId ?? "", right.revisionId ?? "") ||
    compareText(left.entityType, right.entityType) ||
    compareText(left.entityId, right.entityId) ||
    compareText(left.fieldPath, right.fieldPath) ||
    compareText(left.classification, right.classification),
  ));
}

export function assessShadowOutcomes(input: {
  readonly gates: readonly ReviewedThemeChainHarnessGate[];
  readonly invalidFindings: readonly string[];
  readonly differences: readonly ReviewedThemeChainShadowDifference[];
}): ReviewedThemeChainShadowOutcomeAssessment {
  const knownClassifications = new Set<string>(REVIEWED_THEME_CHAIN_SHADOW_CLASSIFICATIONS);
  const unknownClassifications = input.differences
    .filter((difference) => !knownClassifications.has(difference.classification))
    .map((difference) => `${difference.entityType}:${difference.entityId}:${difference.fieldPath}`);
  const incompleteGates = input.gates.filter((gate) => !gate.completed).map((gate) => gate.name);
  const harnessBlocking = [
    ...input.invalidFindings,
    ...unknownClassifications.map((item) => `Unclassified difference: ${item}`),
    ...input.differences
      .filter((difference) => difference.blocksHarnessAcceptance)
      .map((difference) => `${difference.entityType}:${difference.entityId}:${difference.fieldPath}`),
  ].sort(compareText);
  const productBlocking = input.differences
    .filter((difference) => difference.blocksProductCompatibility)
    .map((difference) => `${difference.classification}:${difference.entityType}:${difference.entityId}:${difference.fieldPath}`)
    .sort(compareText);
  const unsupportedCapabilities = input.differences
    .filter((difference) =>
      difference.classification === "PRESENTATION_PROJECTION_UNSUPPORTED" ||
      difference.classification === "REVISION_SELECTOR_CAPABILITY_DIFFERENCE",
    )
    .map((difference) => difference.classification)
    .filter((value, index, values) => values.indexOf(value) === index)
    .sort(compareText);
  const harnessStatus: ReviewedThemeChainHarnessStatus = harnessBlocking.length > 0
    ? "OBSERVATION_INVALID"
    : incompleteGates.length > 0
      ? "OBSERVATION_INCOMPLETE"
      : "OBSERVATION_CORRECT";
  const productStatus: ReviewedThemeChainProductCompatibilityStatus = productBlocking.length > 0
    ? "NO_GO"
    : harnessStatus !== "OBSERVATION_CORRECT"
      ? "INSUFFICIENT_EVIDENCE"
      : "PASS";
  return Object.freeze({
    harnessAssessment: Object.freeze({
      status: harnessStatus,
      evidence: Object.freeze([
        ...input.gates.filter((gate) => gate.completed).map((gate) => `${gate.name}: completed`),
        ...input.invalidFindings.map((item) => `Invalid: ${item}`),
        ...incompleteGates.map((item) => `${item}: incomplete`),
      ].sort(compareText)),
      blockingFindings: Object.freeze(harnessBlocking),
    }),
    productCompatibility: Object.freeze({
      status: productStatus,
      blockingDifferences: Object.freeze(productBlocking),
      unsupportedCapabilities: Object.freeze(unsupportedCapabilities),
      evidence: Object.freeze(input.differences
        .filter((difference) => difference.blocksProductCompatibility)
        .flatMap((difference) => difference.evidence)
        .filter((item, index, values) => values.indexOf(item) === index)
        .sort(compareText)),
    }),
  });
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function knownProfileForExpectedId(
  profileId: ReviewedThemeChainV3ProfileId,
): ReviewedThemeChainLegacyProfile {
  const legacyProfile = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find((item) => item.id === profileId);
  if (!legacyProfile) throw new Error("The internally approved Legacy Profile is missing.");
  return legacyProfile;
}
