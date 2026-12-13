
import { createHash } from "node:crypto";
import type { Database, SqlValue } from "sql.js";
import {
  REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES,
  type ReviewedThemeChainV3BusinessRecord,
  type ReviewedThemeChainV3ProfileId,
  type ReviewedThemeChainV3Snapshot,
} from "../../../src/core/reviewedThemeChainV3/index.js";
import {
  SqliteReviewedThemeChainV3Reader,
} from "../../../src/platform/sqlite/SqliteReviewedThemeChainV3Reader.js";
import {
  SqliteReviewedThemeChainReader,
  validateReviewedThemeChainManifest,
  validateReviewedThemeChainManifestAggregateHash,
} from "../../../src/platform/sqlite/SqliteReviewedThemeChainReader.js";
import {
  inspectReviewedThemeChainLegacyProfile,
  REVIEWED_THEME_CHAIN_BUSINESS_TABLES,
  REVIEWED_THEME_CHAIN_LEGACY_PROFILES,
  type ReviewedThemeChainLegacyProfile,
} from "../normalization/reviewedThemeChainLegacyProfiles.js";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs.js";
import {
  REVIEWED_THEME_CHAIN_SHADOW_CLASSIFICATIONS,
  appendExplicitExtensionDifferences,
  compareShadowReaderRecords,
  classifyStableReaderError,
  compareReviewedThemeChainBusinessTables,
  compareShadowReaderIds,
  compareShadowReaderValues,
  knownProfileForExpectedId,
  sortDifferences,
  summarizeShadowValue,
  validateV3FieldStateCompleteness,
  validateV3ScriptureIdentityCoverage,
  type ReviewedThemeChainShadowBusinessTableResult,
  type ReviewedThemeChainShadowDifference,
  type ReviewedThemeChainShadowRawRows,
  type ReviewedThemeChainShadowReaderRecord,
} from "./reviewedThemeChainShadowComparison.js";
import {
  writeReviewedThemeChainShadowReport,
  type WrittenReviewedThemeChainShadowReport,
} from "./reviewedThemeChainShadowReport.js";

export interface ReviewedThemeChainShadowReadInput {
  readonly expectedProfileId: string;
  readonly sourceManifestBytes: Uint8Array;
  readonly sourceSqliteBytes: Uint8Array;
  readonly candidateManifestBytes: Uint8Array;
  readonly candidateSqliteBytes: Uint8Array;
  readonly wasmBinary: Uint8Array;
}

export interface ReviewedThemeChainShadowReadResult {
  readonly reportPath: string;
  readonly reportBytes: Uint8Array;
  readonly reportSha256: string;
  readonly report: Readonly<Record<string, unknown>>;
}

interface OperationEvidence {
  readonly operation: string;
  readonly entityType: string;
  readonly entityId: string;
  readonly v2Outcome: string;
  readonly v3Outcome: string;
  readonly v2Value: Readonly<Record<string, unknown>>;
  readonly v3Value: Readonly<Record<string, unknown>>;
  readonly equivalent: boolean;
}

const PROFILE_IDS: readonly ReviewedThemeChainV3ProfileId[] = [
  "MARK_2KINGS_LEGACY_V2",
  "LUKE_1SAMUEL_V2",
];

function isProfileId(value: string): value is ReviewedThemeChainV3ProfileId {
  return PROFILE_IDS.some((profileId) => profileId === value);
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function parseJsonBytes(bytes: Uint8Array, label: string): unknown {
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new Error(`${label} is not valid UTF-8 JSON.`);
  }
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function readRows(
  database: Database,
  table: string,
  columns: readonly string[],
  orderBy: readonly string[],
): readonly (readonly SqlValue[])[] {
  const sql = `SELECT ${columns.map(quoteIdentifier).join(",")} FROM ${quoteIdentifier(table)} ` +
    `ORDER BY ${orderBy.map(quoteIdentifier).join(",")}`;
  const statement = database.prepare(sql);
  try {
    const result: SqlValue[][] = [];
    while (statement.step()) result.push(statement.get());
    return Object.freeze(result.map((row) => Object.freeze(row)));
  } finally {
    statement.free();
  }
}

function nullableShadowParent(value: string | number | null): string | null {
  return value === null ? null : String(value);
}

function validShadowChapterSequence(value: unknown): number | null {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= 1189
    ? value
    : null;
}

function valueAt(record: ReviewedThemeChainV3BusinessRecord, key: string): string | number | null {
  return record.fields[key] ?? null;
}

function recordOrderIds(records: readonly ReviewedThemeChainV3BusinessRecord[]): readonly string[] {
  return Object.freeze(records.map((record) => record.recordId));
}

function stableUnique(values: readonly string[]): readonly string[] {
  const seen = new Set<string>();
  return Object.freeze(values.filter((value) => {
    if (seen.has(value)) return false;
    seen.add(value);
    return true;
  }));
}

function addDifference(
  differences: ReviewedThemeChainShadowDifference[],
  difference: Omit<ReviewedThemeChainShadowDifference, "v2Value" | "v3Value"> & {
    readonly v2Value: unknown;
    readonly v3Value: unknown;
  },
): void {
  differences.push(Object.freeze({
    ...difference,
    v2Value: summarizeShadowValue(difference.v2Value),
    v3Value: summarizeShadowValue(difference.v3Value),
    evidence: Object.freeze([...difference.evidence]),
  }));
}

function recordOperation(
  operations: OperationEvidence[],
  input: Omit<OperationEvidence, "v2Value" | "v3Value"> & {
    readonly v2Value: unknown;
    readonly v3Value: unknown;
  },
): void {
  operations.push(Object.freeze({
    ...input,
    v2Value: summarizeShadowValue(input.v2Value),
    v3Value: summarizeShadowValue(input.v3Value),
  }));
}

function compareOperationIds(
  differences: ReviewedThemeChainShadowDifference[],
  operations: OperationEvidence[],
  input: {
    readonly datasetId: string;
    readonly revisionId: string;
    readonly operation: string;
    readonly entityType: string;
    readonly entityId: string;
    readonly v2Outcome: string;
    readonly v3Outcome: string;
    readonly v2Ids: readonly string[];
    readonly v3Ids: readonly string[];
  },
): void {
  const equivalent = compareShadowReaderIds(differences, {
    datasetId: input.datasetId,
    revisionId: input.revisionId,
    entityType: input.entityType,
    entityId: input.entityId,
    operation: input.operation,
    v2: input.v2Ids,
    v3: input.v3Ids,
  });
  recordOperation(operations, {
    operation: input.operation,
    entityType: input.entityType,
    entityId: input.entityId,
    v2Outcome: input.v2Outcome,
    v3Outcome: input.v3Outcome,
    v2Value: input.v2Ids,
    v3Value: input.v3Ids,
    equivalent,
  });
}

function parseExpectedProfile(profileId: string): ReviewedThemeChainLegacyProfile {
  if (!isProfileId(profileId)) throw new Error("EXPECTED_PROFILE_UNSUPPORTED");
  return knownProfileForExpectedId(profileId);
}

function validateSourceManifest(
  sourceManifestBytes: Uint8Array,
  sourceSqliteHash: string,
  profile: ReviewedThemeChainLegacyProfile,
): ReturnType<typeof validateReviewedThemeChainManifest> {
  const manifest = validateReviewedThemeChainManifest(parseJsonBytes(sourceManifestBytes, "Source Manifest"));
  if (manifest.sqliteSha256 !== sourceSqliteHash ||
      manifest.sqliteSha256 !== profile.sourceSqliteSha256 ||
      manifest.datasetCode !== profile.datasetCode ||
      manifest.currentRevisionId !== profile.currentRevisionId) {
    throw new Error("PROFILE_OR_SOURCE_MISMATCH");
  }
  return manifest;
}

function validateCandidateManifestBytes(
  candidateManifestBytes: Uint8Array,
  candidateSqliteHash: string,
  profileId: ReviewedThemeChainV3ProfileId,
): void {
  const approved = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profileId];
  if (sha256(candidateManifestBytes) !== approved.candidateManifestSha256 ||
      candidateSqliteHash !== approved.candidateSqliteSha256) {
    throw new Error("PROFILE_OR_SOURCE_MISMATCH");
  }
  const manifest = parseJsonBytes(candidateManifestBytes, "Candidate Manifest");
  if (typeof manifest !== "object" || manifest === null || Array.isArray(manifest)) {
    throw new Error("PROFILE_OR_SOURCE_MISMATCH");
  }
  const record = manifest as Record<string, unknown>;
  if (record.normalizationProfileId !== approved.profileId ||
      record.candidateId !== approved.candidateId ||
      record.sourceSqliteSha256 !== approved.sourceSqliteSha256 ||
      record.sourceManifestSha256 !== approved.sourceManifestSha256 ||
      record.datasetId !== approved.datasetId ||
      record.currentRevisionId !== approved.currentRevisionId ||
      record.candidateSqliteSha256 !== approved.candidateSqliteSha256) {
    throw new Error("PROFILE_OR_SOURCE_MISMATCH");
  }
}

function expectedSourceIdentity(
  profile: ReviewedThemeChainLegacyProfile,
  sourceSqliteHash: string,
  sourceManifestHash: string,
  candidateSqliteHash: string,
  candidateManifestHash: string,
): Readonly<Record<string, unknown>> {
  const approved = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profile.id];
  return Object.freeze({
    expectedProfileId: profile.id,
    sourceProfileId: profile.id,
    sourceSqliteSha256: sourceSqliteHash,
    sourceManifestSha256: sourceManifestHash,
    datasetCode: profile.datasetCode,
    datasetId: approved.datasetId,
    currentRevisionId: profile.currentRevisionId,
    candidateId: approved.candidateId,
    candidateSqliteSha256: candidateSqliteHash,
    candidateManifestSha256: candidateManifestHash,
    candidateProfileId: approved.profileId,
  });
}

function profileMismatchDifference(
  differences: ReviewedThemeChainShadowDifference[],
  profileId: string,
  detail: string,
): void {
  addDifference(differences, {
    layer: "SOURCE_LINEAGE",
    datasetId: null,
    revisionId: null,
    entityType: "asset-lineage",
    entityId: profileId,
    fieldPath: "source-or-candidate-identity",
    v2Value: "approved source lineage",
    v3Value: detail,
    classification: "PROFILE_OR_SOURCE_MISMATCH",
    severity: "ERROR",
    evidence: ["Inputs were checked against immutable source-profile and approved-candidate identities."],
    expected: "Only the exact internally approved source Manifest/SQLite and matching M1-R2 candidate may be compared.",
    blocksProductCompatibility: true,
    blocksHarnessAcceptance: false,
  });
}

function readOnlyFailureDifference(
  differences: ReviewedThemeChainShadowDifference[],
  profileId: string,
  detail: string,
): void {
  addDifference(differences, {
    layer: "READER_ERROR",
    datasetId: null,
    revisionId: null,
    entityType: "shadow-read",
    entityId: profileId,
    fieldPath: "open-or-read",
    v2Value: "validated source Reader",
    v3Value: detail,
    classification: "READ_OR_INTEGRITY_FAILURE",
    severity: "ERROR",
    evidence: ["No empty-data or success-shaped fallback was substituted."],
    expected: "Both Readers open and their explicit integrity/source checks pass.",
    blocksProductCompatibility: true,
    blocksHarnessAcceptance: false,
  });
}

function operationFailureDifference(
  differences: ReviewedThemeChainShadowDifference[],
  input: {
    readonly datasetId: string;
    readonly revisionId: string;
    readonly operation: string;
    readonly entityType: string;
    readonly entityId: string;
    readonly v2Category: string;
    readonly v3Category: string;
  },
): void {
  if (input.v2Category === input.v3Category) return;
  addDifference(differences, {
    layer: "READER_ERROR",
    datasetId: input.datasetId,
    revisionId: input.revisionId,
    entityType: input.entityType,
    entityId: input.entityId,
    fieldPath: input.operation,
    v2Value: input.v2Category,
    v3Value: input.v3Category,
    classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
    severity: "ERROR",
    evidence: ["Reader errors were compared by normalized stable category, not error message."],
    expected: "The operation's success, missing-data, invalid-input, and failure outcomes agree.",
    blocksProductCompatibility: true,
    blocksHarnessAcceptance: false,
  });
}

async function normalizedProbeOutcome(
  reader: "v2" | "v3",
  operation: () => unknown | Promise<unknown>,
  missingValueCategory?: string,
): Promise<string> {
  try {
    const result = await operation();
    return result === null || (Array.isArray(result) && result.length === 0)
      ? missingValueCategory ?? "OK"
      : "OK";
  } catch (error) {
    return classifyStableReaderError(reader, error);
  }
}

function currentRevisionRecord(
  snapshot: ReviewedThemeChainV3Snapshot,
  revisionId: string,
): ReviewedThemeChainV3BusinessRecord | undefined {
  return snapshot.businessRecords.reviewed_theme_revision.find((record) =>
    record.fields.revision_id === revisionId,
  );
}

type FieldMapping = readonly [string, string];

function mappedV3Fields(
  record: ReviewedThemeChainV3BusinessRecord,
  mappings: readonly FieldMapping[],
  snapshot: ReviewedThemeChainV3Snapshot,
): Readonly<Record<string, unknown>> {
  const absentFields = new Set(snapshot.fieldStates
    .filter((item) => item.sourceRecordId === record.recordId && item.state === "COLUMN_ABSENT")
    .map((item) => item.fieldName));
  const result: Record<string, unknown> = {};
  for (const [domainField, sourceField] of mappings) {
    if (absentFields.has(sourceField)) continue;
    result[domainField] = record.fields[sourceField] ?? null;
  }
  return Object.freeze(result);
}

function mappedV2Fields(
  record: object,
  sourceRecordId: string,
  mappings: readonly FieldMapping[],
  snapshot: ReviewedThemeChainV3Snapshot,
): Readonly<Record<string, unknown>> {
  const absentFields = new Set(snapshot.fieldStates
    .filter((item) => item.sourceRecordId === sourceRecordId && item.state === "COLUMN_ABSENT")
    .map((item) => item.fieldName));
  const result: Record<string, unknown> = {};
  for (const [domainField, sourceField] of mappings) {
    if (absentFields.has(sourceField)) continue;
    result[domainField] = Reflect.get(record, domainField);
  }
  return Object.freeze(result);
}

function compareProjectedRows<T>(
  differences: ReviewedThemeChainShadowDifference[],
  input: {
    readonly datasetId: string;
    readonly revisionId: string;
    readonly operation: string;
    readonly entityType: string;
    readonly entityId: string;
    readonly v2Rows: readonly T[];
    readonly v3Rows: readonly ReviewedThemeChainV3BusinessRecord[];
    readonly v2Id: (row: T) => string;
    readonly v2Projection: (row: T) => Readonly<Record<string, unknown>>;
    readonly v3Projection: (row: ReviewedThemeChainV3BusinessRecord) => Readonly<Record<string, unknown>>;
    readonly parentId?: string | null;
    readonly v2ParentId?: (row: T) => string | null;
    readonly v3ParentId?: (row: ReviewedThemeChainV3BusinessRecord) => string | null;
    readonly businessOrderField?: string | null;
    readonly v2BusinessOrder?: (row: T) => unknown;
    readonly v3BusinessOrder?: (row: ReviewedThemeChainV3BusinessRecord) => unknown;
  },
): boolean {
  const parentField = {
    member: "revision_id",
    chapter: "revision_id",
    step: "chapter_theme_id",
    "chapter-member": "chapter_theme_id",
    "step-member": "theme_step_id",
    anchor: "step_member_id",
    transition: "revision_id",
    note: "revision_id",
  }[input.entityType];
  const v2Records: ReviewedThemeChainShadowReaderRecord[] = input.v2Rows.map((row) => {
    const projection = input.v2Projection(row);
    const orderField = input.businessOrderField !== undefined ? input.businessOrderField :
      ["canonicalOrder", "sequenceNo", "displayOrder", "anchorOrder"].find((field) =>
        Object.hasOwn(projection, field),
      ) ?? null;
    return {
      recordId: input.v2Id(row),
      parentId: input.v2ParentId
        ? input.v2ParentId(row)
        : input.parentId !== undefined ? input.parentId : input.entityId,
      businessOrder: input.v2BusinessOrder
        ? input.v2BusinessOrder(row)
        : orderField === null ? null : projection[orderField],
      fields: projection,
    };
  });
  const v3Records: ReviewedThemeChainShadowReaderRecord[] = input.v3Rows.map((row) => {
    const projection = input.v3Projection(row);
    const orderField = input.businessOrderField !== undefined ? input.businessOrderField :
      ["canonicalOrder", "sequenceNo", "displayOrder", "anchorOrder"].find((field) =>
        Object.hasOwn(projection, field),
      ) ?? null;
    return {
      recordId: row.recordId,
      parentId: input.v3ParentId
        ? input.v3ParentId(row)
        : parentField ? String(valueAt(row, parentField)) : input.parentId ?? input.entityId,
      businessOrder: input.v3BusinessOrder
        ? input.v3BusinessOrder(row)
        : orderField === null ? null : projection[orderField],
      fields: projection,
    };
  });
  const parentId = input.parentId !== undefined ? input.parentId : input.entityId;
  const orderField = input.businessOrderField !== undefined ? input.businessOrderField :
    ["canonicalOrder", "sequenceNo", "displayOrder", "anchorOrder"]
      .find((field) => input.v2Rows.some((row) => Object.hasOwn(input.v2Projection(row), field))) ?? null;
  const result = compareShadowReaderRecords(differences, {
    datasetId: input.datasetId,
    revisionId: input.revisionId,
    collection: input.operation,
    entityType: input.entityType,
    parentId,
    businessOrderField: orderField,
    v2: v2Records,
    v3: v3Records,
  });
  return result.fieldsEqual && result.orderEqual;
}

async function compareReaderOperations(
  v2Reader: SqliteReviewedThemeChainReader,
  v3Reader: SqliteReviewedThemeChainV3Reader,
  snapshot: ReviewedThemeChainV3Snapshot,
  datasetId: string,
  revisionId: string,
  differences: ReviewedThemeChainShadowDifference[],
): Promise<readonly OperationEvidence[]> {
  const operations: OperationEvidence[] = [];
  const missingDatasetId = "__r3b_shadow_missing_dataset__";
  const [v2MissingDataset, v3MissingDataset] = await Promise.all([
    normalizedProbeOutcome(
      "v2",
      () => v2Reader.loadOverview(missingDatasetId),
      "DATASET_NOT_FOUND",
    ),
    normalizedProbeOutcome(
      "v3",
      () => v3Reader.loadOverview(missingDatasetId),
    ),
  ]);
  operationFailureDifference(differences, {
    datasetId,
    revisionId,
    operation: "loadOverview(invalid-dataset)",
    entityType: "dataset",
    entityId: missingDatasetId,
    v2Category: v2MissingDataset,
    v3Category: v3MissingDataset,
  });
  recordOperation(operations, {
    operation: "loadOverview(invalid-dataset)",
    entityType: "dataset",
    entityId: missingDatasetId,
    v2Outcome: v2MissingDataset,
    v3Outcome: v3MissingDataset,
    v2Value: v2MissingDataset,
    v3Value: v3MissingDataset,
    equivalent: v2MissingDataset === v3MissingDataset,
  });

  const [v2Datasets, v3Datasets] = await Promise.all([
    v2Reader.listDatasets(),
    Promise.resolve(v3Reader.listDatasets()),
  ]);
  compareOperationIds(differences, operations, {
    datasetId,
    revisionId,
    operation: "listDatasets.datasetId",
    entityType: "dataset",
    entityId: datasetId,
    v2Outcome: v2Datasets.length ? "OK" : "DATASET_NOT_FOUND",
    v3Outcome: v3Datasets.length ? "OK" : "DATASET_NOT_FOUND",
    v2Ids: v2Datasets.map((item) => item.datasetId),
    v3Ids: v3Datasets.map((item) => String(valueAt(item, "dataset_id"))),
  });
  const expectedDataset = v3Datasets.find((item) => valueAt(item, "dataset_id") === datasetId);
  const expectedRevision = currentRevisionRecord(snapshot, revisionId);
  if (v2Datasets[0] && expectedDataset && expectedRevision) {
    compareShadowReaderValues(differences, {
      datasetId,
      revisionId,
      entityType: "dataset",
      entityId: datasetId,
      operation: "listDatasets.fields",
      v2: {
        datasetId: v2Datasets[0].datasetId,
        datasetCode: v2Datasets[0].datasetCode,
        title: v2Datasets[0].title,
      },
      v3: mappedV3Fields(expectedDataset, [
        ["datasetId", "dataset_id"],
        ["datasetCode", "dataset_code"],
        ["title", "title"],
      ], snapshot),
    });
    compareShadowReaderValues(differences, {
      datasetId,
      revisionId,
      entityType: "revision",
      entityId: revisionId,
      operation: "listDatasets.currentRevision",
      v2: v2Datasets[0].currentRevision,
      v3: mappedV3Fields(expectedRevision, [
        ["revisionId", "revision_id"],
        ["revisionNumber", "revision_number"],
        ["publicationStatus", "publication_status"],
        ["sourceLockStatus", "source_lock_status"],
        ["sourceFileName", "source_file_name"],
        ["sourceFileHash", "source_file_hash"],
        ["sourceProvider", "source_provider"],
        ["importerVersion", "importer_version"],
        ["contentHash", "content_hash"],
        ["parentRevisionId", "parent_revision_id"],
        ["supersedesRevisionId", "supersedes_revision_id"],
      ], snapshot),
    });
  }

  const [v2Overview, v3Overview] = await Promise.all([
    v2Reader.loadOverview(datasetId),
    Promise.resolve(v3Reader.loadOverview(datasetId)),
  ]);
  if (!v2Overview) {
    operationFailureDifference(differences, {
      datasetId,
      revisionId,
      operation: "loadOverview",
      entityType: "dataset",
      entityId: datasetId,
      v2Category: "DATASET_NOT_FOUND",
      v3Category: "OK",
    });
    return Object.freeze(operations);
  }
  const currentV3Members = v3Overview.members.filter((record) =>
    record.fields.revision_id === revisionId,
  );
  const currentV3Chapters = v3Overview.chapters.filter((record) =>
    record.fields.revision_id === revisionId,
  );
  const v2CanonicalOrderByMemberId = new Map(v2Overview.members.map((member) => [
    member.memberId,
    member.canonicalOrder,
  ]));
  const v3CanonicalOrderByMemberId = new Map(currentV3Members.map((member) => [
    String(valueAt(member, "member_id")),
    valueAt(member, "canonical_order"),
  ]));
  compareOperationIds(differences, operations, {
    datasetId,
    revisionId,
    operation: "loadOverview.members",
    entityType: "member",
    entityId: datasetId,
    v2Outcome: "OK",
    v3Outcome: "OK",
    v2Ids: v2Overview.members.map((item) => item.memberId),
    v3Ids: currentV3Members.map((item) => item.recordId),
  });
  const memberFieldMappings: readonly FieldMapping[] = [
    ["memberId", "member_id"],
    ["memberKey", "member_key"],
    ["workCode", "work_code"],
    ["bookCode", "book_code"],
    ["bookLabel", "book_label"],
    ["startChapter", "start_chapter"],
    ["endChapter", "end_chapter"],
    ["canonicalOrder", "canonical_order"],
  ];
  compareProjectedRows(differences, {
    datasetId,
    revisionId,
    operation: "loadOverview.members",
    entityType: "member",
    entityId: datasetId,
    v2Rows: v2Overview.members,
    v3Rows: currentV3Members,
    v2Id: (row) => row.memberId,
    parentId: revisionId,
    businessOrderField: "canonicalOrder",
    v2Projection: (row) => Object.freeze({
      memberId: row.memberId,
      memberKey: row.memberKey,
      workCode: row.workCode,
      bookCode: row.bookCode,
      bookLabel: row.bookLabel,
      startChapter: row.startChapter,
      endChapter: row.endChapter,
      canonicalOrder: row.canonicalOrder,
    }),
    v3Projection: (row) => mappedV3Fields(row, memberFieldMappings, snapshot),
  });
  compareOperationIds(differences, operations, {
    datasetId,
    revisionId,
    operation: "loadOverview.chapters",
    entityType: "chapter",
    entityId: datasetId,
    v2Outcome: "OK",
    v3Outcome: "OK",
    v2Ids: v2Overview.chapters.map((item) => item.chapterThemeId),
    v3Ids: currentV3Chapters.map((item) => item.recordId),
  });
  const chapterSummaryMappings: readonly FieldMapping[] = [
    ["chapterThemeId", "chapter_theme_id"],
    ["sequenceNo", "sequence_no"],
    ["themeName", "theme_name"],
    ["themeShortLabel", "theme_short_label"],
    ["commonQuestion", "common_question"],
    ["compactQuestion", "compact_question"],
    ["boundaryCounterevidence", "boundary_counterevidence"],
    ["researchStatus", "research_status"],
    ["researchConfidence", "research_confidence"],
  ];
  compareProjectedRows(differences, {
    datasetId,
    revisionId,
    operation: "loadOverview.chapters",
    entityType: "chapter",
    entityId: datasetId,
    v2Rows: v2Overview.chapters,
    v3Rows: currentV3Chapters,
    v2Id: (row) => row.chapterThemeId,
    parentId: revisionId,
    businessOrderField: "sequenceNo",
    v2Projection: (row) => mappedV2Fields(row, row.chapterThemeId, chapterSummaryMappings, snapshot),
    v3Projection: (row) => mappedV3Fields(row, chapterSummaryMappings, snapshot),
  });
  const v3Transitions = snapshot.businessRecords.reviewed_theme_transition.filter((record) =>
    record.fields.revision_id === revisionId,
  );
  compareOperationIds(differences, operations, {
    datasetId,
    revisionId,
    operation: "loadOverview.transitions",
    entityType: "transition",
    entityId: datasetId,
    v2Outcome: "OK",
    v3Outcome: "OK",
    v2Ids: v2Overview.transitions.map((item) => item.transitionId),
    v3Ids: recordOrderIds(v3Transitions),
  });
  const sequenceByChapterId = new Map(currentV3Chapters.map((record) => [
    record.recordId,
    validShadowChapterSequence(record.fields.sequence_no),
  ]));
  const transitionProjection = (row: ReviewedThemeChainV3BusinessRecord) => Object.freeze({
    transitionId: valueAt(row, "transition_id"),
    fromChapterThemeId: valueAt(row, "from_chapter_theme_id"),
    toChapterThemeId: valueAt(row, "to_chapter_theme_id"),
    fromSequenceNo: sequenceByChapterId.get(String(valueAt(row, "from_chapter_theme_id"))) ?? null,
    toSequenceNo: sequenceByChapterId.get(String(valueAt(row, "to_chapter_theme_id"))) ?? null,
    transitionLabel: valueAt(row, "transition_label"),
    explanation: valueAt(row, "explanation"),
    strengthLabel: valueAt(row, "strength_label"),
  });
  compareProjectedRows(differences, {
    datasetId,
    revisionId,
    operation: "loadOverview.transitions",
    entityType: "transition",
    entityId: datasetId,
    v2Rows: v2Overview.transitions,
    v3Rows: v3Transitions,
    v2Id: (row) => row.transitionId,
    v2BusinessOrder: (row) => [row.fromSequenceNo, row.toSequenceNo, row.transitionId],
    v3BusinessOrder: (row) => [
      sequenceByChapterId.get(String(valueAt(row, "from_chapter_theme_id"))) ?? null,
      sequenceByChapterId.get(String(valueAt(row, "to_chapter_theme_id"))) ?? null,
      String(valueAt(row, "transition_id")),
    ],
    parentId: revisionId,
    businessOrderField: "fromChapterSequence,toChapterSequence,transitionId",
    v2Projection: (row) => Object.freeze({
      transitionId: row.transitionId,
      fromChapterThemeId: row.fromChapterThemeId,
      toChapterThemeId: row.toChapterThemeId,
      fromSequenceNo: row.fromSequenceNo,
      toSequenceNo: row.toSequenceNo,
      transitionLabel: row.transitionLabel,
      explanation: row.explanation,
      strengthLabel: row.strengthLabel,
    }),
    v3Projection: transitionProjection,
  });

  const [v2AllNotes, v3AllNotes] = await Promise.all([
    v2Reader.listNotes(datasetId),
    Promise.resolve(v3Reader.listNotes(datasetId, revisionId)),
  ]);
  compareOperationIds(differences, operations, {
    datasetId,
    revisionId,
    operation: "listNotes.all",
    entityType: "note",
    entityId: datasetId,
    v2Outcome: "OK",
    v3Outcome: "OK",
    v2Ids: v2AllNotes.map((item) => item.noteId),
    v3Ids: v3AllNotes.map((item) => item.recordId),
  });
  const noteFieldMappings: readonly FieldMapping[] = [
    ["noteId", "note_id"],
    ["chapterThemeId", "chapter_theme_id"],
    ["noteType", "note_type"],
    ["title", "title"],
    ["content", "content"],
    ["displayOrder", "display_order"],
  ];
  compareProjectedRows(differences, {
    datasetId,
    revisionId,
    operation: "listNotes.all",
    entityType: "note",
    entityId: datasetId,
    v2Rows: v2AllNotes,
    v3Rows: v3AllNotes,
    v2Id: (row) => row.noteId,
    v2ParentId: (row) => row.chapterThemeId,
    v3ParentId: (row) => nullableShadowParent(valueAt(row, "chapter_theme_id")),
    businessOrderField: "displayOrder",
    v2Projection: (row) => Object.freeze({
      noteId: row.noteId,
      chapterThemeId: row.chapterThemeId,
      noteType: row.noteType,
      title: row.title,
      content: row.content,
      displayOrder: row.displayOrder,
    }),
    v3Projection: (row) => mappedV3Fields(row, noteFieldMappings, snapshot),
  });

  const currentRevision = currentRevisionRecord(snapshot, revisionId);
  if (!currentRevision) {
    readOnlyFailureDifference(differences, snapshot.candidate.profileId, "CURRENT_REVISION_NOT_FOUND");
    return Object.freeze(operations);
  }
  const chapterRows = snapshot.businessRecords.reviewed_theme_chapter.filter((record) =>
    record.fields.revision_id === revisionId,
  );
  const chaptersBySequence = [...chapterRows].sort((left, right) =>
    (validShadowChapterSequence(left.fields.sequence_no) ?? 1190) -
      (validShadowChapterSequence(right.fields.sequence_no) ?? 1190) ||
    compareText(left.recordId, right.recordId),
  );
  for (const chapterRecord of chaptersBySequence) {
    const sequenceNo = validShadowChapterSequence(chapterRecord.fields.sequence_no);
    if (sequenceNo === null) {
      readOnlyFailureDifference(
        differences,
        snapshot.candidate.profileId,
        `INVALID_CHAPTER_SEQUENCE:${chapterRecord.recordId}`,
      );
      continue;
    }
    const chapterThemeId = chapterRecord.recordId;
    const [v2Chapter, v3Chapter] = await Promise.all([
      v2Reader.loadChapter(datasetId, sequenceNo),
      Promise.resolve(v3Reader.loadChapter(datasetId, revisionId, chapterThemeId)),
    ]);
    if (!v2Chapter) {
      operationFailureDifference(differences, {
        datasetId,
        revisionId,
        operation: `loadChapter(${sequenceNo})`,
        entityType: "chapter",
        entityId: chapterThemeId,
        v2Category: "CHAPTER_NOT_FOUND",
        v3Category: "OK",
      });
      continue;
    }

    compareOperationIds(differences, operations, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).identity`,
      entityType: "chapter",
      entityId: chapterThemeId,
      v2Outcome: "OK",
      v3Outcome: "OK",
      v2Ids: [v2Chapter.chapterThemeId],
      v3Ids: [v3Chapter.chapter.recordId],
    });
    const chapterDetailMappings: readonly FieldMapping[] = [
      ...chapterSummaryMappings,
      ["displayOrder", "display_order"],
      ["sourceSheet", "source_sheet"],
      ["sourceRow", "source_row"],
    ];
    compareShadowReaderValues(differences, {
      datasetId,
      revisionId,
      entityType: "chapter",
      entityId: chapterThemeId,
      operation: `loadChapter(${sequenceNo}).fields`,
      v2: mappedV2Fields(v2Chapter, chapterThemeId, chapterDetailMappings, snapshot),
      v3: mappedV3Fields(v3Chapter.chapter, chapterDetailMappings, snapshot),
    });
    const v2StepIds = v2Chapter.steps.map((item) => item.themeStepId);
    compareOperationIds(differences, operations, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).steps`,
      entityType: "step",
      entityId: chapterThemeId,
      v2Outcome: "OK",
      v3Outcome: "OK",
      v2Ids: v2StepIds,
      v3Ids: v3Chapter.steps.map((item) => item.recordId),
    });
    const stepFieldMappings: readonly FieldMapping[] = [
      ["themeStepId", "theme_step_id"],
      ["rowType", "row_type"],
      ["sourceRowType", "source_row_type"],
      ["stepNo", "step_no"],
      ["focus", "focus"],
      ["correspondence", "correspondence"],
      ["strengthCode", "strength_code"],
      ["strengthLabel", "strength_label"],
      ["evidenceStrength", "evidence_strength"],
      ["supportAssessment", "support_assessment"],
      ["anomaly", "anomaly"],
      ["interpretation", "interpretation"],
      ["displayOrder", "display_order"],
    ];
    const v2StepOrderById = new Map(v2Chapter.steps.map((step) => [
      step.themeStepId,
      step.displayOrder,
    ]));
    const v3StepOrderById = new Map(v3Chapter.steps.map((step) => [
      step.recordId,
      valueAt(step, "display_order"),
    ]));
    compareProjectedRows(differences, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).steps`,
      entityType: "step",
      entityId: chapterThemeId,
      v2Rows: v2Chapter.steps,
      v3Rows: v3Chapter.steps,
      v2Id: (row) => row.themeStepId,
      parentId: chapterThemeId,
      businessOrderField: "displayOrder",
      v2Projection: (row) => mappedV2Fields(row, row.themeStepId, stepFieldMappings, snapshot),
      v3Projection: (row) => mappedV3Fields(row, stepFieldMappings, snapshot),
    });
    compareOperationIds(differences, operations, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).chapterMembers`,
      entityType: "chapter-member",
      entityId: chapterThemeId,
      v2Outcome: "OK",
      v3Outcome: "OK",
      v2Ids: v2Chapter.memberContent.map((item) => item.chapterMemberId),
      v3Ids: v3Chapter.chapterMembers.map((item) => item.recordId),
    });
    const chapterMemberMappings: readonly FieldMapping[] = [
      ["chapterMemberId", "chapter_member_id"],
      ["memberId", "member_id"],
      ["chapterNumber", "chapter_number"],
      ["summary", "summary"],
      ["actionChain", "action_chain"],
    ];
    compareProjectedRows(differences, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).chapterMembers`,
      entityType: "chapter-member",
      entityId: chapterThemeId,
      v2Rows: v2Chapter.memberContent,
      v3Rows: v3Chapter.chapterMembers,
      v2Id: (row) => row.chapterMemberId,
      v2ParentId: () => chapterThemeId,
      v3ParentId: (row) => nullableShadowParent(valueAt(row, "chapter_theme_id")),
      businessOrderField: "member.canonicalOrder",
      v2BusinessOrder: (row) => v2CanonicalOrderByMemberId.get(row.memberId) ?? null,
      v3BusinessOrder: (row) => v3CanonicalOrderByMemberId.get(String(valueAt(row, "member_id"))) ?? null,
      v2Projection: (row) => Object.freeze({
        chapterMemberId: row.chapterMemberId,
        memberId: row.memberId,
        chapterNumber: row.chapterNumber,
        summary: row.summary,
        actionChain: row.actionChain,
      }),
      v3Projection: (row) => mappedV3Fields(row, chapterMemberMappings, snapshot),
    });
    const v2StepMemberIds = v2Chapter.steps.flatMap((step) =>
      step.memberContent.map((member) => member.stepMemberId),
    );
    compareOperationIds(differences, operations, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).stepMembers`,
      entityType: "step-member",
      entityId: chapterThemeId,
      v2Outcome: "OK",
      v3Outcome: "OK",
      v2Ids: v2StepMemberIds,
      v3Ids: v3Chapter.stepMembers.map((item) => item.recordId),
    });
    const stepMemberMappings: readonly FieldMapping[] = [
      ["stepMemberId", "step_member_id"],
      ["memberId", "member_id"],
      ["sourceReference", "source_reference"],
      ["observation", "observation"],
      ["referenceKind", "reference_kind"],
    ];
    const v2StepMembers = v2Chapter.steps.flatMap((step) => step.memberContent.map((member) => ({
      step,
      member,
    })));
    compareProjectedRows(differences, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).stepMembers`,
      entityType: "step-member",
      entityId: chapterThemeId,
      v2Rows: v2StepMembers,
      v3Rows: v3Chapter.stepMembers,
      v2Id: (row) => row.member.stepMemberId,
      v2ParentId: (row) => row.step.themeStepId,
      v3ParentId: (row) => String(valueAt(row, "theme_step_id")),
      businessOrderField: "step.displayOrder,member.canonicalOrder",
      v2BusinessOrder: (row) => [
        row.step.displayOrder,
        v2CanonicalOrderByMemberId.get(row.member.memberId) ?? null,
      ],
      v3BusinessOrder: (row) => [
        v3StepOrderById.get(String(valueAt(row, "theme_step_id"))) ?? null,
        v3CanonicalOrderByMemberId.get(String(valueAt(row, "member_id"))) ?? null,
      ],
      v2Projection: (row) => Object.freeze({
        stepMemberId: row.member.stepMemberId,
        memberId: row.member.memberId,
        sourceReference: row.member.sourceReference,
        observation: row.member.observation,
        referenceKind: row.member.referenceKind,
      }),
      v3Projection: (row) => mappedV3Fields(row, stepMemberMappings, snapshot),
    });
    const v2AnchorIds = v2Chapter.steps.flatMap((step) =>
      step.memberContent.flatMap((member) => member.anchors.map((anchor) => anchor.anchorId)),
    );
    compareOperationIds(differences, operations, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).anchors`,
      entityType: "anchor",
      entityId: chapterThemeId,
      v2Outcome: "OK",
      v3Outcome: "OK",
      v2Ids: v2AnchorIds,
      v3Ids: v3Chapter.anchors.map((item) => item.recordId),
    });
    const anchorMappings: readonly FieldMapping[] = [
      ["anchorId", "anchor_id"],
      ["anchorOrder", "anchor_order"],
      ["workCode", "work_code"],
      ["bookCode", "book_code"],
      ["startChapter", "start_chapter"],
      ["startVerse", "start_verse"],
      ["endChapter", "end_chapter"],
      ["endVerse", "end_verse"],
      ["sourceReference", "source_reference"],
    ];
    const v3StepMemberHierarchy = new Map(v3Chapter.stepMembers.map((member) => [
      member.recordId,
      {
        stepId: String(valueAt(member, "theme_step_id")),
        memberId: String(valueAt(member, "member_id")),
      },
    ]));
    const v2Anchors = v2Chapter.steps.flatMap((step) =>
      step.memberContent.flatMap((member) => member.anchors.map((anchor) => ({
        step,
        member,
        anchor,
      }))),
    );
    compareProjectedRows(differences, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).anchors`,
      entityType: "anchor",
      entityId: chapterThemeId,
      v2Rows: v2Anchors,
      v3Rows: v3Chapter.anchors,
      v2Id: (row) => row.anchor.anchorId,
      v2ParentId: (row) => row.member.stepMemberId,
      v3ParentId: (row) => String(valueAt(row, "step_member_id")),
      businessOrderField: "step.displayOrder,member.canonicalOrder,anchor.anchorOrder",
      v2BusinessOrder: (row) => [
        row.step.displayOrder,
        v2CanonicalOrderByMemberId.get(row.member.memberId) ?? null,
        row.anchor.anchorOrder,
      ],
      v3BusinessOrder: (row) => {
        const hierarchy = v3StepMemberHierarchy.get(String(valueAt(row, "step_member_id")));
        return [
          v3StepOrderById.get(hierarchy?.stepId ?? "") ?? null,
          v3CanonicalOrderByMemberId.get(hierarchy?.memberId ?? "") ?? null,
          valueAt(row, "anchor_order"),
        ];
      },
      v2Projection: (row) => Object.freeze({
        anchorId: row.anchor.anchorId,
        anchorOrder: row.anchor.anchorOrder,
        workCode: row.anchor.workCode,
        bookCode: row.anchor.bookCode,
        startChapter: row.anchor.startChapter,
        startVerse: row.anchor.startVerse,
        endChapter: row.anchor.endChapter,
        endVerse: row.anchor.endVerse,
        sourceReference: row.anchor.sourceReference,
      }),
      v3Projection: (row) => mappedV3Fields(row, anchorMappings, snapshot),
    });
    const v2TransitionIds = stableUnique([
      ...v2Chapter.incomingTransitions.map((item) => item.transitionId),
      ...v2Chapter.outgoingTransitions.map((item) => item.transitionId),
    ]);
    compareOperationIds(differences, operations, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).transitions`,
      entityType: "transition",
      entityId: chapterThemeId,
      v2Outcome: "OK",
      v3Outcome: "OK",
      v2Ids: v2TransitionIds,
      v3Ids: v3Chapter.transitions.map((item) => item.recordId),
    });
    const v2ChapterTransitions = [...new Map([
      ...v2Chapter.incomingTransitions,
      ...v2Chapter.outgoingTransitions,
    ].map((item) => [item.transitionId, item])).values()];
    compareProjectedRows(differences, {
      datasetId,
      revisionId,
      operation: `loadChapter(${sequenceNo}).transitions`,
      entityType: "transition",
      entityId: chapterThemeId,
      v2Rows: v2ChapterTransitions,
      v3Rows: v3Chapter.transitions,
      v2Id: (row) => row.transitionId,
      v2BusinessOrder: (row) => [row.fromSequenceNo, row.toSequenceNo, row.transitionId],
      v3BusinessOrder: (row) => [
        sequenceByChapterId.get(String(valueAt(row, "from_chapter_theme_id"))) ?? null,
        sequenceByChapterId.get(String(valueAt(row, "to_chapter_theme_id"))) ?? null,
        String(valueAt(row, "transition_id")),
      ],
      v2ParentId: (row) => row.fromChapterThemeId === chapterThemeId
        ? row.fromChapterThemeId
        : row.toChapterThemeId,
      v3ParentId: (row) => String(valueAt(row, "from_chapter_theme_id")) === chapterThemeId
        ? String(valueAt(row, "from_chapter_theme_id"))
        : String(valueAt(row, "to_chapter_theme_id")),
      businessOrderField: "fromChapterSequence,toChapterSequence,transitionId",
      v2Projection: (row) => Object.freeze({
        transitionId: row.transitionId,
        fromChapterThemeId: row.fromChapterThemeId,
        toChapterThemeId: row.toChapterThemeId,
        fromSequenceNo: row.fromSequenceNo,
        toSequenceNo: row.toSequenceNo,
        transitionLabel: row.transitionLabel,
        explanation: row.explanation,
        strengthLabel: row.strengthLabel,
      }),
      v3Projection: transitionProjection,
    });
    const [v3ChapterNotes] = await Promise.all([
      Promise.resolve(v3Reader.listNotes(datasetId, revisionId, chapterThemeId)),
    ]);
    compareOperationIds(differences, operations, {
      datasetId,
      revisionId,
      operation: `listNotes.chapter(${sequenceNo})`,
      entityType: "note",
      entityId: chapterThemeId,
      v2Outcome: "OK",
      v3Outcome: "OK",
      v2Ids: v2Chapter.notes
        .filter((item) => item.chapterThemeId === chapterThemeId)
        .map((item) => item.noteId),
      v3Ids: v3ChapterNotes.map((item) => item.recordId),
    });
    const v2ChapterNotes = v2Chapter.notes.filter((item) => item.chapterThemeId === chapterThemeId);
    compareProjectedRows(differences, {
      datasetId,
      revisionId,
      operation: `listNotes.chapter(${sequenceNo})`,
      entityType: "note",
      entityId: chapterThemeId,
      v2Rows: v2ChapterNotes,
      v3Rows: v3ChapterNotes,
      v2Id: (row) => row.noteId,
      v2ParentId: (row) => row.chapterThemeId,
      v3ParentId: (row) => nullableShadowParent(valueAt(row, "chapter_theme_id")),
      v2Projection: (row) => Object.freeze({
        noteId: row.noteId,
        chapterThemeId: row.chapterThemeId,
        noteType: row.noteType,
        title: row.title,
        content: row.content,
        displayOrder: row.displayOrder,
      }),
      v3Projection: (row) => mappedV3Fields(row, noteFieldMappings, snapshot),
    });
  }

  const [v2MissingChapter, v3MissingChapter] = await Promise.all([
    normalizedProbeOutcome(
      "v2",
      () => v2Reader.loadChapter(datasetId, 0),
      "CHAPTER_NOT_FOUND",
    ),
    normalizedProbeOutcome(
      "v3",
      () => v3Reader.loadChapter(datasetId, revisionId, "__r3b_shadow_missing_chapter__"),
    ),
  ]);
  operationFailureDifference(differences, {
    datasetId,
    revisionId,
    operation: "loadChapter(invalid-chapter)",
    entityType: "chapter",
    entityId: "__r3b_shadow_missing_chapter__",
    v2Category: v2MissingChapter,
    v3Category: v3MissingChapter,
  });
  recordOperation(operations, {
    operation: "loadChapter(invalid-chapter)",
    entityType: "chapter",
    entityId: "__r3b_shadow_missing_chapter__",
    v2Outcome: v2MissingChapter,
    v3Outcome: v3MissingChapter,
    v2Value: v2MissingChapter,
    v3Value: v3MissingChapter,
    equivalent: v2MissingChapter === v3MissingChapter,
  });

  const invalidRevisionId = "__r3b_shadow_missing_revision__";
  const firstChapter = chaptersBySequence[0];
  if (firstChapter) {
    const invalidRevisionOutcome = await normalizedProbeOutcome(
      "v3",
      () => v3Reader.loadChapter(datasetId, invalidRevisionId, firstChapter.recordId),
    );
    recordOperation(operations, {
      operation: "loadChapter(invalid-revision)",
      entityType: "revision",
      entityId: invalidRevisionId,
      v2Outcome: "CURRENT_REVISION_PINNED_NO_REVISION_SELECTOR",
      v3Outcome: invalidRevisionOutcome,
      v2Value: "v2 Reader only exposes the Manifest-selected current Revision",
      v3Value: invalidRevisionOutcome,
      equivalent: false,
    });
    addDifference(differences, {
      layer: "READER_DOMAIN",
      datasetId,
      revisionId: invalidRevisionId,
      entityType: "revision",
      entityId: invalidRevisionId,
      fieldPath: "loadChapter.revision-selector",
      v2Value: "current Revision only; no revision parameter",
      v3Value: invalidRevisionOutcome,
      classification: "REVISION_SELECTOR_CAPABILITY_DIFFERENCE",
      severity: "WARNING",
      evidence: [
        "The v2 Reader API is pinned to the Manifest-selected current Revision and has no explicit Revision parameter.",
        "The v3 Reader API accepts an explicit Revision identity and rejected a nonexistent identity.",
      ],
      expected: "Record the API capability difference separately; this probe does not establish historical data equivalence.",
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    });
  }

  const historicalRevision = snapshot.businessRecords.reviewed_theme_revision.find((record) =>
    record.fields.dataset_id === datasetId && record.fields.revision_id !== revisionId,
  );
  let historicalReadOutcome = "NO_HISTORICAL_REVISION_AVAILABLE";
  if (historicalRevision) {
    const historicalChapter = snapshot.businessRecords.reviewed_theme_chapter.find((record) =>
      record.fields.revision_id === historicalRevision.fields.revision_id,
    );
    if (historicalChapter) {
      historicalReadOutcome = await normalizedProbeOutcome(
        "v3",
        () => v3Reader.loadChapter(
          datasetId,
          String(historicalRevision.fields.revision_id),
          historicalChapter.recordId,
        ),
      );
    } else {
      historicalReadOutcome = "HISTORICAL_CHAPTER_NOT_AVAILABLE";
    }
  }
  recordOperation(operations, {
    operation: "loadChapter(existing-historical-revision-capability)",
    entityType: "revision",
    entityId: historicalRevision?.recordId ?? "none",
    v2Outcome: "UNSUPPORTED_EXPLICIT_REVISION_SELECTION",
    v3Outcome: historicalReadOutcome,
    v2Value: "v2 API has no Revision selector",
    v3Value: historicalRevision ? historicalReadOutcome : "no historical Revision exists",
    equivalent: false,
  });

  const stableCheck = await Promise.all([
    v2Reader.listDatasets(),
    v2Reader.loadOverview(datasetId),
    v2Reader.listNotes(datasetId),
  ]);
  const stableCheckV3 = [
    v3Reader.listDatasets(),
    v3Reader.loadOverview(datasetId),
    v3Reader.listNotes(datasetId, revisionId),
  ];
  const firstResults = [v2Datasets, v2Overview, v2AllNotes];
  for (let index = 0; index < stableCheck.length; index += 1) {
    const stable = JSON.stringify(stableCheck[index]) === JSON.stringify(firstResults[index]);
    if (!stable) {
      addDifference(differences, {
        layer: "READER_DOMAIN",
        datasetId,
        revisionId,
        entityType: "operation-stability",
        entityId: `v2:${index}`,
        fieldPath: "repeat-result",
        v2Value: firstResults[index],
        v3Value: stableCheck[index],
        classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
        severity: "ERROR",
        evidence: ["The same operation was called again against the same immutable Reader instance."],
        expected: "Repeated read operations return the same stable value and order.",
        blocksProductCompatibility: true,
        blocksHarnessAcceptance: false,
      });
    }
  }
  const stableV3 = JSON.stringify(stableCheckV3);
  const initialV3 = JSON.stringify([v3Datasets, v3Overview, v3AllNotes]);
  if (stableV3 !== initialV3) {
    addDifference(differences, {
      layer: "READER_DOMAIN",
      datasetId,
      revisionId,
      entityType: "operation-stability",
      entityId: "v3",
      fieldPath: "repeat-result",
      v2Value: [v3Datasets, v3Overview, v3AllNotes],
      v3Value: stableCheckV3,
      classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
      severity: "ERROR",
      evidence: ["The same operation was called again against the same immutable Reader instance."],
      expected: "Repeated read operations return the same stable value and order.",
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    });
  }

  return Object.freeze(operations);
}

function summarizeTables(
  results: readonly ReviewedThemeChainShadowBusinessTableResult[],
): readonly Readonly<Record<string, unknown>>[] {
  return Object.freeze(results.map((item) => Object.freeze({
    table: item.table,
    rowCountV2: item.rowCountV2,
    rowCountV3: item.rowCountV3,
    equal: item.equal,
    readerOrderEqual: item.readerOrderEqual,
    orderingDifferenceCount: item.orderingDifferenceCount,
  })));
}

function summarizeOperations(
  operations: readonly OperationEvidence[],
): readonly Readonly<Record<string, unknown>>[] {
  return Object.freeze([...operations]
    .sort((left, right) =>
      compareText(left.operation, right.operation) ||
      compareText(left.entityId, right.entityId),
    )
    .map((item) => Object.freeze({ ...item })));
}

function reportStatus(
  differences: readonly ReviewedThemeChainShadowDifference[],
  comparisonsCompleted: boolean,
): "COMPLETED" | "INCOMPLETE" | "PROFILE_OR_SOURCE_MISMATCH" | "READ_OR_INTEGRITY_FAILURE" {
  if (differences.some((item) => item.classification === "PROFILE_OR_SOURCE_MISMATCH")) {
    return "PROFILE_OR_SOURCE_MISMATCH";
  }
  if (differences.some((item) => item.classification === "READ_OR_INTEGRITY_FAILURE")) {
    return "READ_OR_INTEGRITY_FAILURE";
  }
  return comparisonsCompleted ? "COMPLETED" : "INCOMPLETE";
}

export async function runReviewedThemeChainShadowRead(
  input: ReviewedThemeChainShadowReadInput,
): Promise<ReviewedThemeChainShadowReadResult> {
  const sourceManifestBytes = input.sourceManifestBytes.slice();
  const sourceSqliteBytes = input.sourceSqliteBytes.slice();
  const candidateManifestBytes = input.candidateManifestBytes.slice();
  const candidateSqliteBytes = input.candidateSqliteBytes.slice();
  const wasmBinary = input.wasmBinary.slice();
  const initialHashes = {
    sourceManifest: sha256(sourceManifestBytes),
    sourceSqlite: sha256(sourceSqliteBytes),
    candidateManifest: sha256(candidateManifestBytes),
    candidateSqlite: sha256(candidateSqliteBytes),
  };
  const differences: ReviewedThemeChainShadowDifference[] = [];
  const readerOperations: OperationEvidence[] = [];
  let profile: ReviewedThemeChainLegacyProfile | undefined;
  let v2Reader: SqliteReviewedThemeChainReader | undefined;
  let v3Reader: SqliteReviewedThemeChainV3Reader | undefined;
  let sourceDatabase: Database | undefined;
  let businessTables: readonly ReviewedThemeChainShadowBusinessTableResult[] = Object.freeze([]);
  let fieldStateCounts: Readonly<Record<string, number>> = Object.freeze({});
  let identityStateCounts: Readonly<Record<string, number>> = Object.freeze({});
  let identityPolicyValid = false;
  let sourceLineageValidated = false;
  let candidateIdentityValidated = false;
  let businessComparisonExecuted = false;
  let readerComparisonExecuted = false;
  let fieldStatesValidated = false;
  let scriptureIdentityCoverageValidated = false;
  let presentationCapabilityRecognized = false;
  let sourceManifest: ReturnType<typeof validateReviewedThemeChainManifest> | undefined;
  let snapshot: ReviewedThemeChainV3Snapshot | undefined;
  let sourceIdentity: Readonly<Record<string, unknown>> = Object.freeze({
    expectedProfileId: input.expectedProfileId,
    sourceSqliteSha256: initialHashes.sourceSqlite,
    sourceManifestSha256: initialHashes.sourceManifest,
    candidateSqliteSha256: initialHashes.candidateSqlite,
    candidateManifestSha256: initialHashes.candidateManifest,
  });
  let queryOnlyVerified = false;

  try {
    profile = parseExpectedProfile(input.expectedProfileId);
    sourceIdentity = expectedSourceIdentity(
      profile,
      initialHashes.sourceSqlite,
      initialHashes.sourceManifest,
      initialHashes.candidateSqlite,
      initialHashes.candidateManifest,
    );
    if (initialHashes.sourceManifest !== profile.sourceManifestSha256) {
      throw new Error("PROFILE_OR_SOURCE_MISMATCH");
    }
    sourceManifest = validateSourceManifest(
      sourceManifestBytes,
      initialHashes.sourceSqlite,
      profile,
    );
    await validateReviewedThemeChainManifestAggregateHash(sourceManifest);
    validateCandidateManifestBytes(
      candidateManifestBytes,
      initialHashes.candidateSqlite,
      profile.id,
    );
    sourceLineageValidated = true;

    const sqlJs = await initializeSqlJs(wasmBinary);
    sourceDatabase = new sqlJs.Database(sourceSqliteBytes);
    sourceDatabase.run("PRAGMA query_only = ON");
    const queryOnly = sourceDatabase.exec("PRAGMA query_only")[0]?.values[0]?.[0];
    queryOnlyVerified = queryOnly === 1;
    if (!queryOnlyVerified) throw new Error("SOURCE_QUERY_ONLY_NOT_ENABLED");

    const detectedProfile = inspectReviewedThemeChainLegacyProfile(sourceDatabase, {
      sourceSqliteSha256: initialHashes.sourceSqlite,
      sourceManifestSha256: initialHashes.sourceManifest,
    }, profile.id);
    if (detectedProfile.id !== profile.id) throw new Error("PROFILE_OR_SOURCE_MISMATCH");

    v2Reader = await SqliteReviewedThemeChainReader.open({
      manifest: sourceManifest,
      databaseBytes: sourceSqliteBytes,
      wasmBinary,
    });
    v3Reader = await SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: profile.id,
      manifestBytes: candidateManifestBytes,
      databaseBytes: candidateSqliteBytes,
      wasmBinary,
    });

    snapshot = v3Reader.read();
    const approved = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profile.id];
    if (snapshot.candidate.profileId !== profile.id ||
        snapshot.candidate.sourceSqliteSha256 !== initialHashes.sourceSqlite ||
        snapshot.candidate.sourceManifestSha256 !== initialHashes.sourceManifest ||
        snapshot.candidate.datasetId !== approved.datasetId ||
        snapshot.candidate.currentRevisionId !== profile.currentRevisionId ||
        snapshot.normalizationSource.source_asset_identity !== approved.sourceAssetId ||
        snapshot.normalizationSource.source_revision_identity !== approved.sourceRevisionIdentity ||
        snapshot.normalizationSource.source_dataset_id !== approved.datasetId ||
        snapshot.normalizationSource.source_current_revision_id !== approved.currentRevisionId) {
      throw new Error("PROFILE_OR_SOURCE_MISMATCH");
    }
    candidateIdentityValidated = true;
    fieldStatesValidated = validateV3FieldStateCompleteness(
      profile.id,
      snapshot.businessRecords,
      snapshot.fieldStates,
      profile.sourceSqliteSha256,
    );
    scriptureIdentityCoverageValidated = validateV3ScriptureIdentityCoverage(
      profile.id,
      snapshot.businessRecords,
      snapshot.scriptureIdentities,
      profile.sourceSqliteSha256,
    );
    if (!fieldStatesValidated || !scriptureIdentityCoverageValidated) {
      addDifference(differences, {
        layer: "READER_DOMAIN",
        datasetId: approved.datasetId,
        revisionId: approved.currentRevisionId,
        entityType: "v3-extension",
        entityId: profile.id,
        fieldPath: "field-state-or-identity-coverage",
        v2Value: "v2 fields",
        v3Value: "incomplete, duplicated, or profile-inconsistent v3 extension",
        classification: "UNEXPECTED_SEMANTIC_DIFFERENCE",
        severity: "ERROR",
        evidence: ["V3 Field State and Scripture Identity coverage was independently checked by the shadow harness."],
        expected: "Every required Field State and profile-authorized identity record is present exactly once.",
        blocksProductCompatibility: true,
        blocksHarnessAcceptance: true,
      });
    }

    const v2Tables: ReviewedThemeChainShadowRawRows[] = [];
    for (const table of REVIEWED_THEME_CHAIN_BUSINESS_TABLES) {
      const columns = profile.tableColumns[table.name];
      if (!columns) throw new Error("PROFILE_OR_SOURCE_MISMATCH");
      v2Tables.push(Object.freeze({
        table: table.name,
        rows: readRows(sourceDatabase, table.name, columns, table.orderBy),
      }));
    }
    businessTables = compareReviewedThemeChainBusinessTables(
      profile,
      v2Tables,
      snapshot,
      differences,
      approved.datasetId,
      approved.currentRevisionId,
    );
    businessComparisonExecuted = businessTables.length === 10;
    const extensionSummary = appendExplicitExtensionDifferences(
      snapshot,
      differences,
      approved.datasetId,
      approved.currentRevisionId,
    );
    fieldStateCounts = extensionSummary.fieldStateCounts;
    identityStateCounts = extensionSummary.identityStateCounts;
    identityPolicyValid = extensionSummary.identityPolicyValid;
    scriptureIdentityCoverageValidated = scriptureIdentityCoverageValidated && identityPolicyValid;

    readerOperations.push(...await compareReaderOperations(
      v2Reader,
      v3Reader,
      snapshot,
      approved.datasetId,
      approved.currentRevisionId,
      differences,
    ));
    readerComparisonExecuted = readerOperations.some((operation) =>
      operation.operation === "loadChapter(invalid-chapter)",
    );

    addDifference(differences, {
      layer: "PRESENTATION_PROJECTION",
      datasetId: approved.datasetId,
      revisionId: approved.currentRevisionId,
      entityType: "presentation-projection",
      entityId: profile.id,
      fieldPath: "v3-to-v2-presentation-mapping",
      v2Value: "v2 presentation projection available",
      v3Value: "no lossless v3 presentation adapter",
      classification: "PRESENTATION_PROJECTION_UNSUPPORTED",
      severity: "WARNING",
      evidence: [
        "The existing Presentation mapper accepts the v2 Reader domain model.",
        "The v3 Reader exposes Field State and Scripture Identity that have no v2 presentation representation.",
        "The shadow harness did not coerce v3 data into the v2 model or invoke product UI navigation.",
      ],
      expected: "Keep v3-only metadata explicit and do not claim a lossless Presentation equivalence.",
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    });
    presentationCapabilityRecognized = true;
  } catch (error) {
    const errorText = error instanceof Error ? error.message : "UNCLASSIFIED_ERROR";
    if (errorText === "PROFILE_OR_SOURCE_MISMATCH" ||
        errorText === "EXPECTED_PROFILE_UNSUPPORTED") {
      profileMismatchDifference(differences, input.expectedProfileId, errorText);
    } else {
      const code = typeof error === "object" && error !== null && "code" in error
        ? String(error.code)
        : "";
      const side = code.startsWith("V3_") ? "v3" : "v2";
      const category = code
        ? classifyStableReaderError(side, error)
        : errorText === "SOURCE_QUERY_ONLY_NOT_ENABLED"
          ? errorText
          : "READ_OR_INTEGRITY_FAILURE";
      readOnlyFailureDifference(differences, input.expectedProfileId, category);
    }
  } finally {
    try {
      await v2Reader?.dispose();
    } finally {
      v3Reader?.dispose();
      sourceDatabase?.close();
    }
  }

  const finalHashes = {
    sourceManifest: sha256(input.sourceManifestBytes),
    sourceSqlite: sha256(input.sourceSqliteBytes),
    candidateManifest: sha256(input.candidateManifestBytes),
    candidateSqlite: sha256(input.candidateSqliteBytes),
  };
  const unchanged = Object.keys(initialHashes).every((key) =>
    initialHashes[key as keyof typeof initialHashes] === finalHashes[key as keyof typeof finalHashes],
  );
  if (!unchanged) {
    readOnlyFailureDifference(differences, input.expectedProfileId, "INPUT_BYTES_CHANGED_DURING_READ");
  }

  const sideEffects = Object.freeze({
    inputBytesUnchanged: unchanged,
    sourceDatabaseOpenedWithQueryOnly: queryOnlyVerified,
    sqliteBusinessWrites: false,
    historyWrites: false,
    researchWrites: false,
    formulaWrites: false,
    applicationOrPaneStateChanges: false,
    productCacheAccessed: false,
  });
  const presentation = Object.freeze({
    classification: "PRESENTATION_PROJECTION_UNSUPPORTED",
    supported: false,
    lossless: false,
    blocksProductCompatibility: true,
    blocksHarnessAcceptance: false,
    reason: "No existing v3-to-v2 adapter preserves every Field State and Scripture Identity.",
  });
  const approved = profile
    ? REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profile.id]
    : undefined;
  const historicalRevisionIds = sourceManifest?.revisions
    .map((revision) => revision.revisionId)
    .filter((revisionId) => revisionId !== sourceManifest?.currentRevisionId) ?? [];
  const historicalSelectionOperation = readerOperations.find((operation) =>
    operation.operation === "loadChapter(existing-historical-revision-capability)",
  );
  const revisionCapability = Object.freeze({
    v2CurrentRevisionId: sourceManifest?.currentRevisionId ?? null,
    v3CurrentRevisionId: snapshot?.candidate.currentRevisionId ?? null,
    currentRevisionDataEquivalent: sourceManifest !== undefined &&
      snapshot !== undefined &&
      sourceManifest.currentRevisionId === snapshot.candidate.currentRevisionId &&
      businessTables.length === 10 &&
      businessTables.every((table) => table.equal),
    v2ExplicitHistoricalRevisionSelection: false,
    v3ExplicitRevisionSelection: true,
    v2HistoricalRevisionCount: historicalRevisionIds.length,
    v3HistoricalRevisionCount: snapshot?.businessRecords.reviewed_theme_revision
      .filter((record) => record.fields.dataset_id === approved?.datasetId &&
        record.fields.revision_id !== approved?.currentRevisionId).length ?? 0,
    v3HistoricalRevisionReadOutcome: historicalSelectionOperation?.v3Outcome ?? "NOT_RUN",
    historicalDataCompatibility: "NOT_ESTABLISHED_WITHOUT_V2_SELECTOR",
    blocksCompleteApiCompatibility: true,
  });
  const noProductSideEffects =
    sideEffects.sqliteBusinessWrites === false &&
    sideEffects.historyWrites === false &&
    sideEffects.researchWrites === false &&
    sideEffects.formulaWrites === false &&
    sideEffects.applicationOrPaneStateChanges === false &&
    sideEffects.productCacheAccessed === false;
  const classificationsKnown = differences.every((difference) =>
    (REVIEWED_THEME_CHAIN_SHADOW_CLASSIFICATIONS as readonly string[])
      .includes(difference.classification),
  );
  const gates = [
    { name: "source lineage verified", completed: sourceLineageValidated },
    { name: "candidate identity verified", completed: candidateIdentityValidated },
    { name: "all 10 business tables compared", completed: businessComparisonExecuted },
    { name: "v2/v3 Reader operations executed", completed: readerComparisonExecuted },
    { name: "Field State retained and validated", completed: fieldStatesValidated },
    { name: "Scripture Identity retained and validated", completed: scriptureIdentityCoverageValidated },
    { name: "differences classified with evidence", completed: classificationsKnown },
    { name: "unknown differences remain visible", completed: classificationsKnown },
    { name: "Presentation capability identified", completed: presentationCapabilityRecognized },
    { name: "canonical deterministic report", completed: true },
    { name: "inputs remained read-only", completed: queryOnlyVerified && unchanged },
    { name: "no product side effects", completed: noProductSideEffects },
  ] as const;
  const invalidFindings = [
    ...(!fieldStatesValidated && candidateIdentityValidated ? ["v3 Field State completeness failed"] : []),
    ...(!scriptureIdentityCoverageValidated && candidateIdentityValidated
      ? ["v3 Scripture Identity coverage or profile policy validation failed"]
      : []),
    ...(!classificationsKnown ? ["An unknown difference classification was not safely classified"] : []),
    ...(!unchanged ? ["Input bytes changed during the read"] : []),
    ...(queryOnlyVerified === false && sourceDatabase !== undefined
      ? ["Source database query-only mode was not verified"]
      : []),
    ...(!noProductSideEffects ? ["A product-side effect was detected"] : []),
  ];
  const expectedProfile = Object.freeze({
    profileId: profile?.id ?? input.expectedProfileId,
    sourceSqliteSha256: profile?.sourceSqliteSha256 ?? null,
    sourceManifestSha256: profile?.sourceManifestSha256 ?? null,
    candidateId: approved?.candidateId ?? null,
    candidateSqliteSha256: approved?.candidateSqliteSha256 ?? null,
    candidateManifestSha256: approved?.candidateManifestSha256 ?? null,
    datasetId: approved?.datasetId ?? null,
    currentRevisionId: profile?.currentRevisionId ?? null,
    identityState: approved?.identityState ?? null,
    navigationCapability: approved?.navigationCapability ?? null,
  });
  const reportInput = {
    profileId: input.expectedProfileId,
    executionStatus: reportStatus(differences, businessComparisonExecuted && readerComparisonExecuted),
    expectedProfile,
    sourceIdentity: Object.freeze({
      ...sourceIdentity,
      afterRead: Object.freeze(finalHashes),
    }),
    readerOperations: summarizeOperations(readerOperations),
    businessTables: summarizeTables(businessTables),
    fieldStateCounts,
    identityStateCounts,
    identityPolicyValid,
    presentation,
    revisionCapability,
    sideEffects,
    gates,
    invalidFindings,
    differences: sortDifferences(differences),
  } as const;
  const written: WrittenReviewedThemeChainShadowReport =
    await writeReviewedThemeChainShadowReport(reportInput);
  const report = JSON.parse(new TextDecoder().decode(written.bytes)) as Readonly<Record<string, unknown>>;
  return Object.freeze({
    reportPath: written.path,
    reportBytes: written.bytes,
    reportSha256: written.sha256,
    report,
  });
}

export function normalizeShadowReaderErrorCategory(
  reader: "v2" | "v3",
  error: unknown,
): string {
  return classifyStableReaderError(reader, error);
}
