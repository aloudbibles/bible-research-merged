import { createHash } from "node:crypto";
import { readFile, realpath, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import initSqlJs from "sql.js";
import type { Database, SqlJsStatic, SqlValue } from "sql.js";
import {
  canonicalNormalizationJson,
  sha256Hex,
} from "./canonicalNormalizationManifest.js";
import {
  REVIEWED_THEME_CHAIN_APPLICATION_ID,
  REVIEWED_THEME_CHAIN_BUSINESS_TABLES,
  REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION,
  REVIEWED_THEME_CHAIN_CONVERTER_VERSION,
  REVIEWED_THEME_CHAIN_LEGACY_PROFILES,
  REVIEWED_THEME_CHAIN_METADATA_TABLES,
  ReviewedThemeChainNormalizationError,
  inspectReviewedThemeChainLegacyProfile,
  type ReviewedThemeChainLegacyProfile,
} from "./reviewedThemeChainLegacyProfiles.js";
import {
  validateReviewedThemeChainCandidate,
  type ReviewedThemeChainCandidateExpectation,
  type ReviewedThemeChainCandidateValidation,
} from "./validateReviewedThemeChainCandidate.js";

export interface ReviewedThemeChainNormalizationArguments {
  readonly sourceSqlite: string;
  readonly sourceManifest: string;
  readonly expectedProfile: string;
  readonly outputDirectory: string;
}

export interface ReviewedThemeChainNormalizationResult {
  readonly profileId: string;
  readonly candidateId: string;
  readonly sqliteSha256: string;
  readonly manifestSha256: string;
  readonly reportSha256: string;
  readonly sqlitePath: string;
  readonly manifestPath: string;
  readonly reportPath: string;
}

interface SourceManifest extends Record<string, unknown> {
  readonly assetType: string;
  readonly schemaVersion: number;
  readonly applicationId: number;
  readonly userVersion: number;
  readonly sqliteSha256: string;
  readonly datasetCode: string;
  readonly currentRevisionId: string;
  readonly revisionCount: number;
  readonly revisions: readonly Record<string, unknown>[];
}

interface SourceIdentity {
  readonly sourceSqliteSha256: string;
  readonly sourceManifestSha256: string;
  readonly datasetId: string;
  readonly currentRevisionId: string;
  readonly contentHash: string;
  readonly importerVersion: string;
  readonly sourceProvider: string;
  readonly sourceRevisionIdentity: string;
  readonly sourceAssetIdentity: string;
  readonly normalizationOf: Readonly<Record<string, string>>;
  readonly candidateId: string;
}

interface CandidateBuild {
  readonly bytes: Uint8Array;
  readonly sqliteSha256: string;
  readonly manifest: unknown;
  readonly manifestBytes: Buffer;
  readonly validation: ReviewedThemeChainCandidateValidation;
  readonly rowComparison: readonly {
    readonly table: string;
    readonly sourceRows: number;
    readonly candidateRows: number;
    readonly businessFieldsEqual: true;
  }[];
  readonly schemaDiff: Readonly<Record<string, unknown>>;
}

const FIELD_STATE_FIELDS = {
  reviewed_theme_chapter: ["research_confidence", "research_provenance_json"],
  reviewed_theme_step: [
    "evidence_strength",
    "support_assessment",
    "research_provenance_json",
    "source_row",
  ],
} as const;

const CANDIDATE_OUTPUT_SUFFIXES = [
  ".sqlite",
  ".manifest.json",
  ".normalization-report.json",
] as const;

function fail(code: string, message: string): never {
  throw new ReviewedThemeChainNormalizationError(code, message);
}

function sqlRows(database: Database, sql: string, values?: SqlValue[]): SqlValue[][] {
  const statement = database.prepare(sql);
  try {
    if (values) statement.bind(values);
    const result: SqlValue[][] = [];
    while (statement.step()) result.push(statement.get());
    return result;
  } finally {
    statement.free();
  }
}

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function valuesAsRecord(columns: readonly string[], values: readonly SqlValue[]): Record<string, SqlValue> {
  return Object.fromEntries(columns.map((column, index) => [column, values[index] ?? null]));
}

function object(value: unknown, name: string): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    fail("SOURCE_MANIFEST_INVALID", `${name} must be a JSON object.`);
  }
  return value as Record<string, unknown>;
}

function stringValue(value: unknown, name: string): string {
  if (typeof value !== "string" || value.length === 0) {
    fail("SOURCE_MANIFEST_INVALID", `${name} must be a non-empty string.`);
  }
  return value;
}

function numberValue(value: unknown, name: string): number {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    fail("SOURCE_MANIFEST_INVALID", `${name} must be a safe integer.`);
  }
  return value;
}

export function assertReviewedThemeChainIntegrityChecks(
  label: string,
  integrityRows: readonly (readonly SqlValue[])[],
  foreignKeyRows: readonly (readonly SqlValue[])[],
): void {
  if (integrityRows.length !== 1 || integrityRows[0][0] !== "ok") {
    fail(`${label}_INTEGRITY_CHECK_FAILED`, `${label} integrity_check did not return exactly 'ok'.`);
  }
  if (foreignKeyRows.length !== 0) {
    fail(`${label}_FOREIGN_KEY_CHECK_FAILED`, `${label} foreign_key_check returned violations.`);
  }
}

function assertIntegrity(database: Database, label: string): void {
  assertReviewedThemeChainIntegrityChecks(
    label,
    sqlRows(database, "PRAGMA integrity_check"),
    sqlRows(database, "PRAGMA foreign_key_check"),
  );
}

function assertRowCountsMatchManifest(
  database: Database,
  profile: ReviewedThemeChainLegacyProfile,
  manifest: SourceManifest,
  currentRevisionId: string,
): void {
  const datasetRows = sqlRows(database, "SELECT dataset_id,dataset_code FROM reviewed_theme_dataset ORDER BY dataset_id");
  if (datasetRows.length !== 1 || datasetRows[0][1] !== profile.datasetCode) {
    fail("SOURCE_DATASET_IDENTITY_MISMATCH", "Source Dataset identity does not match the selected Legacy Profile.");
  }
  const revisionRows = sqlRows(
    database,
    `SELECT revision_id,revision_number,publication_status,source_lock_status,parent_revision_id,` +
    `supersedes_revision_id,source_file_hash,source_provider,importer_version,content_hash ` +
    "FROM reviewed_theme_revision ORDER BY revision_number,revision_id",
  );
  if (revisionRows.length !== manifest.revisionCount || revisionRows.length !== manifest.revisions.length) {
    fail("SOURCE_REVISION_COUNT_MISMATCH", "Source Revision rows do not match the Manifest.");
  }
  for (let index = 0; index < revisionRows.length; index += 1) {
    const row = revisionRows[index];
    const revision = object(manifest.revisions[index], `revisions[${index}]`);
    const expectedFields: readonly [string, SqlValue][] = [
      ["revisionId", row[0]],
      ["revisionNumber", row[1]],
      ["publicationStatus", row[2]],
      ["sourceLockStatus", row[3]],
      ["parentRevisionId", row[4]],
      ["supersedesRevisionId", row[5]],
      ["sourceFileSha256", row[6]],
      ["sourceProvider", row[7]],
      ["importerVersion", row[8]],
      ["preparedContentSha256", row[9]],
    ];
    for (const [field, expected] of expectedFields) {
      if (revision[field] !== expected) {
        fail("SOURCE_REVISION_MANIFEST_MISMATCH", `Manifest Revision field ${field} does not match SQLite.`);
      }
    }
  }

  const currentRevision = revisionRows.find((row) => row[0] === currentRevisionId);
  if (!currentRevision || manifest.currentRevisionId !== currentRevisionId) {
    fail("SOURCE_CURRENT_REVISION_MISMATCH", "Current Revision identity does not match the approved profile.");
  }
  const datasetId = String(datasetRows[0][0]);
  const expectedCounts: readonly [string, string][] = [
    ["memberCount", "SELECT COUNT(*) FROM reviewed_theme_member WHERE revision_id=?"],
    ["chapterThemeCount", "SELECT COUNT(*) FROM reviewed_theme_chapter WHERE revision_id=?"],
    ["chapterMemberCount", "SELECT COUNT(*) FROM reviewed_theme_chapter_member WHERE chapter_theme_id IN (SELECT chapter_theme_id FROM reviewed_theme_chapter WHERE revision_id=?)"],
    ["stepCount", "SELECT COUNT(*) FROM reviewed_theme_step WHERE chapter_theme_id IN (SELECT chapter_theme_id FROM reviewed_theme_chapter WHERE revision_id=?)"],
    ["stepMemberCount", "SELECT COUNT(*) FROM reviewed_theme_step_member WHERE theme_step_id IN (SELECT theme_step_id FROM reviewed_theme_step WHERE chapter_theme_id IN (SELECT chapter_theme_id FROM reviewed_theme_chapter WHERE revision_id=?))"],
    ["anchorCount", "SELECT COUNT(*) FROM reviewed_theme_anchor WHERE step_member_id IN (SELECT step_member_id FROM reviewed_theme_step_member WHERE theme_step_id IN (SELECT theme_step_id FROM reviewed_theme_step WHERE chapter_theme_id IN (SELECT chapter_theme_id FROM reviewed_theme_chapter WHERE revision_id=?)))"],
    ["transitionCount", "SELECT COUNT(*) FROM reviewed_theme_transition WHERE revision_id=?"],
    ["noteCount", "SELECT COUNT(*) FROM reviewed_theme_note WHERE revision_id=?"],
  ];
  for (const [field, sql] of expectedCounts) {
    const actual = Number(sqlRows(database, sql, [currentRevisionId])[0]?.[0] ?? 0);
    if (actual !== numberValue(manifest[field], field)) {
      fail("SOURCE_BUSINESS_COUNT_MISMATCH", `Manifest ${field} does not match current Revision ${currentRevisionId}.`);
    }
  }
  if (manifest.datasetCode !== profile.datasetCode ||
      manifest.applicationId !== REVIEWED_THEME_CHAIN_APPLICATION_ID ||
      manifest.userVersion !== 2 ||
      manifest.schemaVersion !== 3 ||
      manifest.assetType !== "BRM_REVIEWED_THEME_CHAIN") {
    fail("SOURCE_MANIFEST_METADATA_MISMATCH", "Source Manifest metadata does not match the recognized v2 asset.");
  }
  if (String(currentRevision[1]) !== String(manifest.currentRevisionNumber) ||
      String(currentRevision[2]) !== String(manifest.publicationStatus) ||
      String(currentRevision[3]) !== String(manifest.sourceLockStatus) ||
      currentRevision[4] !== (manifest.parentRevisionId ?? null) ||
      currentRevision[5] !== (manifest.supersedesRevisionId ?? null) ||
      currentRevision[7] !== manifest.sourceProvider ||
      currentRevision[8] !== manifest.importerVersion ||
      currentRevision[9] !== manifest.preparedContentSha256) {
    fail("SOURCE_CURRENT_REVISION_MANIFEST_MISMATCH", "Current Revision metadata does not match the source Manifest.");
  }
  const currentRevisionIdInDatabase = sqlRows(
    database,
    "SELECT revision_id FROM reviewed_theme_revision WHERE dataset_id=? AND revision_number=? ORDER BY revision_id",
    [datasetId, Number(currentRevision[1])],
  );
  if (currentRevisionIdInDatabase.length !== 1 || currentRevisionIdInDatabase[0][0] !== currentRevisionId) {
    fail("SOURCE_DATASET_REVISION_RELATIONSHIP_INVALID", "Current Revision does not belong to the source Dataset.");
  }
}

function readStableBusinessRows(database: Database, profile: ReviewedThemeChainLegacyProfile): {
  readonly rowsByTable: Readonly<Record<string, readonly (readonly SqlValue[])[]>>;
  readonly counts: Readonly<Record<string, number>>;
} {
  const rowsByTable: Record<string, readonly (readonly SqlValue[])[]> = {};
  const counts: Record<string, number> = {};
  for (const table of REVIEWED_THEME_CHAIN_BUSINESS_TABLES) {
    const columns = profile.tableColumns[table.name];
    const selectColumns = columns.map(quoteIdentifier).join(",");
    const orderBy = table.orderBy.map(quoteIdentifier).join(",");
    const result = sqlRows(
      database,
      `SELECT ${selectColumns} FROM ${quoteIdentifier(table.name)} ORDER BY ${orderBy}`,
    );
    rowsByTable[table.name] = result;
    counts[table.name] = result.length;
  }
  return { rowsByTable, counts };
}

function stateForValue(value: SqlValue): string {
  if (value === null) return "NULL_VALUE";
  if (value === "") return "EMPTY_STRING";
  if (value === "UNCLASSIFIED") return "EXPLICIT_UNCLASSIFIED";
  return "PRESENT_VALUE";
}

function sourceIdentity(
  database: Database,
  profile: ReviewedThemeChainLegacyProfile,
  manifest: SourceManifest,
  sourceSqliteSha256: string,
  sourceManifestSha256: string,
): SourceIdentity {
  const datasetId = String(sqlRows(database, "SELECT dataset_id FROM reviewed_theme_dataset ORDER BY dataset_id")[0]?.[0] ?? "");
  const currentRevision = sqlRows(
    database,
    "SELECT revision_id,content_hash,importer_version,source_provider FROM reviewed_theme_revision WHERE revision_id=? ORDER BY revision_id",
    [profile.currentRevisionId],
  )[0];
  if (!currentRevision || currentRevision[0] !== profile.currentRevisionId) {
    fail("SOURCE_CURRENT_REVISION_NOT_FOUND", "Profile current Revision is missing from source SQLite.");
  }
  const sourceRevisionIdentity = `${datasetId}:${profile.currentRevisionId}`;
  const sourceAssetIdentity = `reviewed-theme-chain:${datasetId}:${sourceSqliteSha256}`;
  const normalizationOf = {
    sourceAssetIdentity,
    sourceRevisionIdentity,
  };
  const candidateIdentityInput = {
    candidateFormatVersion: "BRM_REVIEWED_THEME_CHAIN_NORMALIZED_V3",
    converterVersion: REVIEWED_THEME_CHAIN_CONVERTER_VERSION,
    profileId: profile.id,
    sourceSqliteSha256,
    sourceManifestSha256,
    sourceAssetIdentity,
    sourceRevisionIdentity,
  };
  const candidateId = `m1-r2:${profile.id}:${sha256Hex(canonicalNormalizationJson(candidateIdentityInput))}`;
  if (manifest.datasetCode !== profile.datasetCode) {
    fail("SOURCE_DATASET_IDENTITY_MISMATCH", "Source Manifest Dataset code does not match its Legacy Profile.");
  }
  return {
    sourceSqliteSha256,
    sourceManifestSha256,
    datasetId,
    currentRevisionId: profile.currentRevisionId,
    contentHash: String(currentRevision[1]),
    importerVersion: String(currentRevision[2]),
    sourceProvider: String(currentRevision[3]),
    sourceRevisionIdentity,
    sourceAssetIdentity,
    normalizationOf,
    candidateId,
  };
}

function fieldStateRows(
  database: Database,
  profile: ReviewedThemeChainLegacyProfile,
  sourceSqliteSha256: string,
): readonly (readonly SqlValue[])[] {
  const states: (readonly SqlValue[])[] = [];
  for (const [tableName, fieldNames] of Object.entries(FIELD_STATE_FIELDS)) {
    const table = REVIEWED_THEME_CHAIN_BUSINESS_TABLES.find((item) => item.name === tableName);
    const columns = profile.tableColumns[tableName];
    if (!table || !columns) fail("LEGACY_PROFILE_TABLE_METADATA_INVALID", `Profile lacks ${tableName}.`);
    const selectedColumns = [
      table.primaryKey,
      ...fieldNames.filter((fieldName) => columns.includes(fieldName)),
    ];
    const rows = sqlRows(
      database,
      `SELECT ${selectedColumns.map(quoteIdentifier).join(",")} FROM ${quoteIdentifier(tableName)} ` +
      `ORDER BY ${table.orderBy.map(quoteIdentifier).join(",")}`,
    );
    for (const row of rows) {
      const sourceRecord = valuesAsRecord(selectedColumns, row);
      const sourceRecordId = sourceRecord[table.primaryKey];
      if (typeof sourceRecordId !== "string") {
        fail("SOURCE_RECORD_ID_INVALID", `${tableName} record ID must be text.`);
      }
      for (const fieldName of fieldNames) {
        const present = columns.includes(fieldName);
        const value = present ? sourceRecord[fieldName] as SqlValue : null;
        const state = present ? stateForValue(value) : "COLUMN_ABSENT";
        states.push([
          tableName,
          sourceRecordId,
          fieldName,
          state,
          present ? JSON.stringify(value) : null,
          profile.id,
          sourceSqliteSha256,
        ]);
      }
    }
  }
  return states;
}

function identityStateRows(
  database: Database,
  profile: ReviewedThemeChainLegacyProfile,
  sourceSqliteSha256: string,
): readonly (readonly SqlValue[])[] {
  const result: (readonly SqlValue[])[] = [];
  const identitySources = [
    {
      table: "reviewed_theme_member",
      id: "member_id",
      orderBy: "revision_id,canonical_order,member_id",
    },
    {
      table: "reviewed_theme_anchor",
      id: "anchor_id",
      orderBy: "step_member_id,anchor_order,anchor_id",
    },
  ] as const;
  const tokenSet = new Set<string>();
  const allowedBookCodes = profile.id === "MARK_2KINGS_LEGACY_V2"
    ? new Set(["Mark", "2Kgs"])
    : new Set(["Luke", "1Sam"]);
  for (const source of identitySources) {
    const rows = sqlRows(
      database,
      `SELECT ${quoteIdentifier(source.id)},work_code,book_code FROM ${quoteIdentifier(source.table)} ` +
      `ORDER BY ${source.orderBy}`,
    );
    for (const [recordId, workToken, bookCode] of rows) {
      if (typeof recordId !== "string" || typeof bookCode !== "string" || !allowedBookCodes.has(bookCode)) {
        fail("SOURCE_SCRIPTURE_IDENTITY_INVALID", `Unexpected ${source.table} record identity.`);
      }
      if (workToken !== null && typeof workToken !== "string") {
        fail("SOURCE_WORK_TOKEN_INVALID", `${source.table} Work token must be text or NULL.`);
      }
      if (profile.workIdentity === "UNKNOWN_LEGACY") {
        if (typeof workToken !== "string" || !profile.workTokens.includes(workToken)) {
          fail("UNKNOWN_LEGACY_WORK_TOKEN_INVALID", "Mark / 2 Kings identity includes an unreviewed Work token.");
        }
        tokenSet.add(workToken);
      } else if (workToken !== "CUVS") {
        fail("VERIFIED_CUVS_WORK_TOKEN_INVALID", "Luke / 1 Samuel must retain the exact CUVS Work token.");
      } else {
        tokenSet.add(workToken);
      }
      result.push([
        source.table,
        recordId,
        workToken,
        profile.resolvedWork,
        profile.identityState,
        bookCode,
        profile.navigationCapability,
        profile.id,
        sourceSqliteSha256,
      ]);
    }
  }
  if (JSON.stringify([...tokenSet].sort()) !== JSON.stringify([...profile.workTokens].sort())) {
    fail("SOURCE_WORK_TOKEN_SET_MISMATCH", "Source Work token set does not match the approved Legacy Profile.");
  }
  return result;
}

function insertRows(
  database: Database,
  tableName: string,
  columns: readonly string[],
  records: readonly (readonly SqlValue[])[],
): void {
  if (records.length === 0) return;
  const sql = `INSERT INTO ${quoteIdentifier(tableName)} (${columns.map(quoteIdentifier).join(",")}) ` +
    `VALUES (${columns.map(() => "?").join(",")})`;
  const statement = database.prepare(sql);
  try {
    for (const record of records) {
      statement.bind([...record]);
      statement.step();
      statement.reset();
    }
  } finally {
    statement.free();
  }
}

function insertBusinessTables(
  sourceDatabase: Database,
  candidateDatabase: Database,
  profile: ReviewedThemeChainLegacyProfile,
): Readonly<Record<string, number>> {
  const sourceRecords = readStableBusinessRows(sourceDatabase, profile);
  for (const table of REVIEWED_THEME_CHAIN_BUSINESS_TABLES) {
    const sourceColumns = profile.tableColumns[table.name];
    const candidateColumns = sqlRows(
      candidateDatabase,
      `PRAGMA table_info(${quoteIdentifier(table.name)})`,
    ).map((row) => String(row[1]));
    const tableRows = sourceRecords.rowsByTable[table.name];
    const records = tableRows.map((row) => {
      const sourceRecord = valuesAsRecord(sourceColumns, row);
      return candidateColumns.map((column) =>
        Object.hasOwn(sourceRecord, column) ? sourceRecord[column] as SqlValue : null
      );
    });
    insertRows(candidateDatabase, table.name, candidateColumns, records);
  }
  return sourceRecords.counts;
}

function addFieldAndIdentityStates(
  sourceDatabase: Database,
  candidateDatabase: Database,
  profile: ReviewedThemeChainLegacyProfile,
  sourceSqliteSha256: string,
): void {
  const fields = fieldStateRows(sourceDatabase, profile, sourceSqliteSha256);
  insertRows(candidateDatabase, "reviewed_theme_field_state", [
    "source_table",
    "source_record_id",
    "field_name",
    "state",
    "original_value_json",
    "legacy_profile_id",
    "source_sqlite_sha256",
  ], fields);
  const identities = identityStateRows(sourceDatabase, profile, sourceSqliteSha256);
  insertRows(candidateDatabase, "reviewed_theme_identity_state", [
    "source_table",
    "source_record_id",
    "original_work_token",
    "resolved_work",
    "identity_state",
    "book_code",
    "navigation_capability",
    "legacy_profile_id",
    "source_sqlite_sha256",
  ], identities);
}

function assertBusinessShadowRead(
  sourceDatabase: Database,
  candidateDatabase: Database,
  profile: ReviewedThemeChainLegacyProfile,
): readonly {
  readonly table: string;
  readonly sourceRows: number;
  readonly candidateRows: number;
  readonly businessFieldsEqual: true;
}[] {
  const comparisons = [];
  for (const table of REVIEWED_THEME_CHAIN_BUSINESS_TABLES) {
    const columns = profile.tableColumns[table.name];
    const selectColumns = columns.map(quoteIdentifier).join(",");
    const orderBy = table.orderBy.map(quoteIdentifier).join(",");
    const sourceRows = sqlRows(
      sourceDatabase,
      `SELECT ${selectColumns} FROM ${quoteIdentifier(table.name)} ORDER BY ${orderBy}`,
    );
    const candidateRows = sqlRows(
      candidateDatabase,
      `SELECT ${selectColumns} FROM ${quoteIdentifier(table.name)} ORDER BY ${orderBy}`,
    );
    if (JSON.stringify(sourceRows) !== JSON.stringify(candidateRows)) {
      fail("BUSINESS_SHADOW_READ_MISMATCH", `Source and candidate business fields differ for ${table.name}.`);
    }
    comparisons.push({
      table: table.name,
      sourceRows: sourceRows.length,
      candidateRows: candidateRows.length,
      businessFieldsEqual: true as const,
    });
  }
  return comparisons;
}

function outputManifest(
  profile: ReviewedThemeChainLegacyProfile,
  source: SourceIdentity,
  sourceManifestSha256: string,
  candidateSqliteSha256: string,
  validation: ReviewedThemeChainCandidateValidation,
): unknown {
  return {
    manifestSchemaVersion: 1,
    candidateSchemaVersion: REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION,
    applicationId: REVIEWED_THEME_CHAIN_APPLICATION_ID,
    candidateId: source.candidateId,
    normalizationProfileId: profile.id,
    converterVersion: REVIEWED_THEME_CHAIN_CONVERTER_VERSION,
    sourceAssetId: source.sourceAssetIdentity,
    sourceSqliteSha256: source.sourceSqliteSha256,
    sourceManifestSha256,
    candidateSqliteSha256,
    datasetId: source.datasetId,
    currentRevisionId: source.currentRevisionId,
    sourceRevisionIdentity: source.sourceRevisionIdentity,
    capabilities: {
      scriptureWorkIdentity: profile.workIdentity,
      scriptureNavigation: profile.navigationCapability,
      productWired: false,
    },
    identityPolicy: {
      originalWorkTokens: [...profile.workTokens],
      resolvedWork: profile.resolvedWork,
      identityState: profile.identityState,
      bookCodeIsIndependentIdentity: true,
    },
    fieldStatePolicy: {
      states: [
        "PRESENT_VALUE",
        "COLUMN_ABSENT",
        "NULL_VALUE",
        "EMPTY_STRING",
        "EXPLICIT_UNCLASSIFIED",
        "NOT_APPLICABLE",
        "UNKNOWN_LEGACY",
        "INVALID_SOURCE_VALUE",
      ],
      counts: validation.fieldStateCounts,
    },
    navigationPolicy: {
      navigationCapability: profile.navigationCapability,
      executableNavigationTargetCount: 0,
      historyWrites: false,
      researchWrites: false,
    },
    recordCounts: {
      business: validation.recordCounts,
      fieldStates: validation.fieldStateCounts,
      identityStates: validation.identityStateCounts,
      navigation: validation.navigationCounts,
    },
    normalizationOf: source.normalizationOf,
  };
}

function schemaDifference(profile: ReviewedThemeChainLegacyProfile): Readonly<Record<string, unknown>> {
  return {
    sourceSchemaFingerprintSha256: profile.schemaFingerprintSha256,
    candidateUserVersion: REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION,
    addedBusinessColumns: profile.absentColumns.map((column) => ({
      column,
      candidateValue: null,
      fieldState: "COLUMN_ABSENT",
    })),
    normalizedBusinessConstraints: [
      {
        column: "reviewed_theme_chapter.research_confidence",
        change: "nullable with no default so column absence remains distinct from explicit UNCLASSIFIED",
      },
      {
        column: "reviewed_theme_step.evidence_strength",
        change: "nullable with no default so column absence remains distinct from explicit UNCLASSIFIED",
      },
      {
        column: "reviewed_theme_step.support_assessment",
        change: "nullable with no default so column absence remains distinct from explicit UNCLASSIFIED",
      },
      {
        column: "reviewed_theme_step.source_row",
        change: "nullable to preserve the existing Luke / 1 Samuel NULL values",
      },
      {
        column: "reviewed_theme_revision.source_provider",
        change: "normalized to a required value without a legacy default",
      },
    ],
    metadataTables: [...REVIEWED_THEME_CHAIN_METADATA_TABLES],
  };
}

function reportCore(
  profile: ReviewedThemeChainLegacyProfile,
  source: SourceIdentity,
  sourceManifestSha256: string,
  build: CandidateBuild,
  sourceCounts: Readonly<Record<string, number>>,
): Readonly<Record<string, unknown>> {
  const identityCount = Object.values(build.validation.identityStateCounts).reduce((sum, value) => sum + value, 0);
  const unsupportedCount = build.validation.navigationCounts.UNSUPPORTED_UNKNOWN_WORK ?? 0;
  return {
    reportSchemaVersion: 1,
    candidateId: source.candidateId,
    profileId: profile.id,
    sourceAsset: {
      sourceAssetId: source.sourceAssetIdentity,
      sourceSqliteSha256: source.sourceSqliteSha256,
      sourceManifestSha256,
      datasetId: source.datasetId,
      currentRevisionId: source.currentRevisionId,
      sourceContentHash: source.contentHash,
      sourceImporterVersion: source.importerVersion,
      sourceProvider: source.sourceProvider,
    },
    candidateAsset: {
      candidateId: source.candidateId,
      candidateSqliteSha256: build.sqliteSha256,
      candidateManifestSha256: sha256Hex(build.manifestBytes),
      candidateSchemaVersion: REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION,
      normalizationOf: source.normalizationOf,
    },
    schemaDifference: build.schemaDiff,
    businessRows: build.rowComparison,
    sourceBusinessRecordCounts: sourceCounts,
    candidateBusinessRecordCounts: build.validation.recordCounts,
    fieldStateCounts: build.validation.fieldStateCounts,
    identityStateCounts: build.validation.identityStateCounts,
    originalWorkTokenCounts: build.validation.originalWorkTokenCounts,
    navigationCounts: {
      identityRecords: identityCount,
      byCapability: build.validation.navigationCounts,
      executableNavigationTargets: 0,
      unsupportedUnknownWorkRecords: unsupportedCount,
    },
    integrityCheck: build.validation.integrityCheck,
    foreignKeyCheck: build.validation.foreignKeyCheck,
    reopenVerified: build.validation.reopenVerified,
    determinism: {
      sqliteRun1Sha256: build.sqliteSha256,
      sqliteRun2Sha256: build.sqliteSha256,
      sqliteBytesEqual: true,
      manifestRun1Sha256: sha256Hex(build.manifestBytes),
      manifestRun2Sha256: sha256Hex(build.manifestBytes),
      manifestBytesEqual: true,
      canonicalReportContentSha256Run1: "",
      canonicalReportContentSha256Run2: "",
      canonicalReportContentEqual: true,
    },
    forbiddenInferences: [
      "Formula CUVS identity is not evidence for Mark / 2 Kings Work identity.",
      "Dataset ID, source provider, file name, pane state, BookCode, and Revision references do not establish Bible Work identity.",
      "Strength code, strength label, row type, badges, and display text do not synthesize missing research fields.",
      "Normalization does not create a research Revision, History entry, or Research record.",
    ],
    warnings: profile.workIdentity === "UNKNOWN_LEGACY"
      ? ["Scripture Work identity remains UNKNOWN_LEGACY; all candidate navigation is unsupported."]
      : ["Identity supports navigation in principle; this isolated candidate is not product-wired."],
    blockers: [],
  };
}

function buildCandidateDatabase(
  SQL: SqlJsStatic,
  sourceDatabase: Database,
  profile: ReviewedThemeChainLegacyProfile,
  source: SourceIdentity,
  sourceManifest: SourceManifest,
  sourceManifestSha256: string,
  schemaSql: string,
  sourceCounts: Readonly<Record<string, number>>,
): CandidateBuild {
  const candidate = new SQL.Database();
  candidate.run("PRAGMA foreign_keys = ON");
  candidate.run("BEGIN IMMEDIATE");
  try {
    candidate.run(schemaSql);
    const copiedCounts = insertBusinessTables(sourceDatabase, candidate, profile);
    addFieldAndIdentityStates(sourceDatabase, candidate, profile, source.sourceSqliteSha256);
    insertRows(candidate, "reviewed_theme_normalization_source", [
      "normalization_source_id",
      "candidate_format_version",
      "converter_version",
      "source_sqlite_sha256",
      "source_manifest_sha256",
      "source_dataset_id",
      "source_current_revision_id",
      "source_content_hash",
      "source_importer_version",
      "source_provider",
      "legacy_profile_id",
      "candidate_id",
      "source_asset_identity",
      "source_revision_identity",
      "normalization_of_json",
    ], [[
      "source:1",
      "BRM_REVIEWED_THEME_CHAIN_NORMALIZED_V3",
      REVIEWED_THEME_CHAIN_CONVERTER_VERSION,
      source.sourceSqliteSha256,
      sourceManifestSha256,
      source.datasetId,
      source.currentRevisionId,
      source.contentHash,
      source.importerVersion,
      source.sourceProvider,
      profile.id,
      source.candidateId,
      source.sourceAssetIdentity,
      source.sourceRevisionIdentity,
      canonicalNormalizationJson(source.normalizationOf),
    ]]);
    insertRows(candidate, "reviewed_theme_normalization_profile", [
      "legacy_profile_id",
      "description",
      "source_sqlite_sha256",
      "source_manifest_sha256",
      "source_schema_fingerprint_sha256",
      "source_provider_default",
      "identity_state",
      "navigation_capability",
      "absent_columns_json",
    ], [[
      profile.id,
      profile.description,
      profile.sourceSqliteSha256,
      profile.sourceManifestSha256,
      profile.schemaFingerprintSha256,
      profile.sourceProviderDefault,
      profile.identityState,
      profile.navigationCapability,
      canonicalNormalizationJson(profile.absentColumns),
    ]]);
    candidate.run(`PRAGMA application_id = ${REVIEWED_THEME_CHAIN_APPLICATION_ID}`);
    candidate.run(`PRAGMA user_version = ${REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION}`);
    candidate.run("COMMIT");
    if (JSON.stringify(copiedCounts) !== JSON.stringify(sourceCounts)) {
      fail("CANDIDATE_COPY_ROW_COUNT_MISMATCH", "Candidate copy counts differ from the source snapshot.");
    }
  } catch (error) {
    try {
      candidate.run("ROLLBACK");
    } catch {
      candidate.close();
      throw error;
    }
    candidate.close();
    throw error;
  }

  assertIntegrity(candidate, "CANDIDATE");
  const rowComparison = assertBusinessShadowRead(sourceDatabase, candidate, profile);
  const expectation: ReviewedThemeChainCandidateExpectation = {
    sourceSqliteSha256: source.sourceSqliteSha256,
    sourceManifestSha256,
    sourceDatasetId: source.datasetId,
    sourceRevisionId: source.currentRevisionId,
    candidateId: source.candidateId,
    sourceRowCounts: sourceCounts,
  };
  const validation = validateReviewedThemeChainCandidate(candidate, profile, expectation);
  const bytes = candidate.export();
  candidate.close();
  const sqliteSha256 = sha256Hex(bytes);

  const reopened = new SQL.Database(bytes);
  reopened.run("PRAGMA query_only = ON");
  assertIntegrity(reopened, "CANDIDATE_REOPEN");
  const reopenedComparison = assertBusinessShadowRead(sourceDatabase, reopened, profile);
  if (JSON.stringify(reopenedComparison) !== JSON.stringify(rowComparison)) {
    reopened.close();
    fail("CANDIDATE_REOPEN_SHADOW_READ_MISMATCH", "Reopened candidate business rows differ from the validated candidate.");
  }
  const reopenValidation = validateReviewedThemeChainCandidate(reopened, profile, expectation);
  reopened.close();

  const manifest = outputManifest(profile, source, sourceManifestSha256, sqliteSha256, reopenValidation);
  const manifestBytes = Buffer.from(canonicalNormalizationJson(manifest), "utf8");
  return {
    bytes,
    sqliteSha256,
    manifest,
    manifestBytes,
    validation: reopenValidation,
    rowComparison,
    schemaDiff: schemaDifference(profile),
  };
}

function isWithin(parent: string, child: string): boolean {
  const relativePath = relative(parent, child);
  return relativePath === "" ||
    (!relativePath.startsWith(`..${sep}`) && relativePath !== ".." && !isAbsolute(relativePath));
}

export async function validateNormalizationOutputDirectory(
  outputDirectory: string,
  repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", ".."),
): Promise<string> {
  if (!isAbsolute(outputDirectory)) {
    fail("OUTPUT_DIRECTORY_MUST_BE_ABSOLUTE", "--output-directory must be an absolute path.");
  }
  let actualOutput: string;
  try {
    actualOutput = await realpath(outputDirectory);
  } catch {
    fail("OUTPUT_DIRECTORY_NOT_FOUND", "--output-directory must already exist as a directory.");
  }
  const [actualRepository, actualTemp] = await Promise.all([
    realpath(repositoryRoot),
    realpath(tmpdir()),
  ]);
  const normalizedOutput = process.platform === "win32" ? actualOutput.toLowerCase() : actualOutput;
  const normalizedRepo = process.platform === "win32" ? actualRepository.toLowerCase() : actualRepository;
  const normalizedTemp = process.platform === "win32" ? actualTemp.toLowerCase() : actualTemp;
  if (isWithin(normalizedRepo, normalizedOutput)) {
    fail("OUTPUT_DIRECTORY_INSIDE_REPOSITORY", "Candidate outputs may not be written anywhere inside the repository.");
  }
  if (!isWithin(normalizedTemp, normalizedOutput)) {
    fail("OUTPUT_DIRECTORY_OUTSIDE_SYSTEM_TEMP", "Candidate outputs are restricted to the system temporary directory.");
  }
  return actualOutput;
}

function parseSourceManifest(bytes: Uint8Array, sha256: string): SourceManifest {
  if (sha256 !== REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find(
    (profile) => profile.sourceManifestSha256 === sha256,
  )?.sourceManifestSha256) {
    fail("SOURCE_MANIFEST_HASH_UNKNOWN", "Source Manifest hash is not bound to an approved Legacy Profile.");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(bytes).toString("utf8"));
  } catch {
    fail("SOURCE_MANIFEST_INVALID", "Source Manifest is not valid UTF-8 JSON.");
  }
  const record = object(parsed, "source Manifest");
  return record as SourceManifest;
}

function verifyManifestSourceHash(manifest: SourceManifest, sourceSqliteSha256: string): void {
  if (manifest.sqliteSha256 !== sourceSqliteSha256) {
    fail("SOURCE_MANIFEST_SQLITE_HASH_MISMATCH", "Source Manifest sqliteSha256 does not match source bytes.");
  }
}

async function initializeSqlJs(): Promise<SqlJsStatic> {
  const require = (await import("node:module")).createRequire(import.meta.url);
  const wasmBinary = await readFile(require.resolve("sql.js/dist/sql-wasm.wasm"));
  return initSqlJs({ wasmBinary: wasmBinary.buffer.slice(
    wasmBinary.byteOffset,
    wasmBinary.byteOffset + wasmBinary.byteLength,
  ) });
}

function sourceCounts(database: Database, profile: ReviewedThemeChainLegacyProfile): Readonly<Record<string, number>> {
  return Object.fromEntries(REVIEWED_THEME_CHAIN_BUSINESS_TABLES.map((table) => [
    table.name,
    Number(sqlRows(database, `SELECT COUNT(*) FROM ${quoteIdentifier(table.name)}`)[0]?.[0] ?? 0),
  ]));
}

function finalReportBytes(
  profile: ReviewedThemeChainLegacyProfile,
  source: SourceIdentity,
  sourceManifestSha256: string,
  build1: CandidateBuild,
  build2: CandidateBuild,
  beforeCounts: Readonly<Record<string, number>>,
): Buffer {
  if (!Buffer.from(build1.bytes).equals(Buffer.from(build2.bytes))) {
    fail("CANDIDATE_NONDETERMINISTIC_SQLITE", "Two in-memory SQLite candidate builds produced different bytes.");
  }
  if (!build1.manifestBytes.equals(build2.manifestBytes)) {
    fail("CANDIDATE_NONDETERMINISTIC_MANIFEST", "Two in-memory candidate Manifests produced different bytes.");
  }
  const core1 = reportCore(profile, source, sourceManifestSha256, build1, beforeCounts);
  const core2 = reportCore(profile, source, sourceManifestSha256, build2, beforeCounts);
  const coreBytes1 = Buffer.from(canonicalNormalizationJson(core1));
  const coreBytes2 = Buffer.from(canonicalNormalizationJson(core2));
  if (!coreBytes1.equals(coreBytes2)) {
    fail("CANDIDATE_NONDETERMINISTIC_REPORT", "Two canonical report-content builds produced different bytes.");
  }
  const report = {
    ...core1,
    determinism: {
      sqliteRun1Sha256: build1.sqliteSha256,
      sqliteRun2Sha256: build2.sqliteSha256,
      sqliteBytesEqual: true,
      manifestRun1Sha256: sha256Hex(build1.manifestBytes),
      manifestRun2Sha256: sha256Hex(build2.manifestBytes),
      manifestBytesEqual: true,
      canonicalReportContentSha256Run1: sha256Hex(coreBytes1),
      canonicalReportContentSha256Run2: sha256Hex(coreBytes2),
      canonicalReportContentEqual: true,
    },
  };
  return Buffer.from(canonicalNormalizationJson(report), "utf8");
}

async function writeExclusive(filePath: string, bytes: Uint8Array): Promise<void> {
  await writeFile(filePath, bytes, { flag: "wx" });
}

export function parseReviewedThemeChainNormalizationArguments(
  arguments_: readonly string[],
): ReviewedThemeChainNormalizationArguments {
  const values = new Map<string, string>();
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--") continue;
    if (![
      "--source-sqlite",
      "--source-manifest",
      "--expected-profile",
      "--output-directory",
    ].includes(argument)) {
      fail("ARGUMENT_INVALID", `Unknown argument: ${argument}`);
    }
    const value = arguments_[index + 1];
    if (!value || value.startsWith("--")) fail("ARGUMENT_INVALID", `${argument} requires a value.`);
    if (values.has(argument)) fail("ARGUMENT_DUPLICATE", `${argument} may only be supplied once.`);
    values.set(argument, value);
    index += 1;
  }
  const sourceSqlite = values.get("--source-sqlite");
  const sourceManifest = values.get("--source-manifest");
  const expectedProfile = values.get("--expected-profile");
  const outputDirectory = values.get("--output-directory");
  if (!sourceSqlite || !sourceManifest || !expectedProfile || !outputDirectory) {
    fail("ARGUMENT_REQUIRED", "--source-sqlite, --source-manifest, --expected-profile, and --output-directory are required.");
  }
  return { sourceSqlite, sourceManifest, expectedProfile, outputDirectory };
}

export async function normalizeReviewedThemeChainAsset(
  arguments_: ReviewedThemeChainNormalizationArguments,
): Promise<ReviewedThemeChainNormalizationResult> {
  const outputDirectory = await validateNormalizationOutputDirectory(arguments_.outputDirectory);
  const profile = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find((item) => item.id === arguments_.expectedProfile);
  if (!profile) fail("EXPECTED_PROFILE_UNKNOWN", "--expected-profile must name an explicitly approved Legacy Profile.");

  const [sourceBytes, manifestBytes, schemaSql] = await Promise.all([
    readFile(arguments_.sourceSqlite),
    readFile(arguments_.sourceManifest),
    readFile(new URL("./reviewedThemeChainNormalizationSchema.sql", import.meta.url), "utf8"),
  ]);
  const sourceSqliteSha256 = sha256Hex(sourceBytes);
  const sourceManifestSha256 = sha256Hex(manifestBytes);
  const sourceManifest = parseSourceManifest(manifestBytes, sourceManifestSha256);
  verifyManifestSourceHash(sourceManifest, sourceSqliteSha256);

  const SQL = await initializeSqlJs();
  const sourceDatabase = new SQL.Database(sourceBytes);
  sourceDatabase.run("PRAGMA query_only = ON");
  try {
    assertIntegrity(sourceDatabase, "SOURCE");
    const detectedProfile = inspectReviewedThemeChainLegacyProfile(sourceDatabase, {
      sourceSqliteSha256,
      sourceManifestSha256,
    }, arguments_.expectedProfile);
    if (sourceManifest.currentRevisionId !== detectedProfile.currentRevisionId ||
        sourceManifest.datasetCode !== detectedProfile.datasetCode) {
      fail("SOURCE_MANIFEST_PROFILE_MISMATCH", "Source Manifest identities do not match the selected Legacy Profile.");
    }
    assertRowCountsMatchManifest(
      sourceDatabase,
      detectedProfile,
      sourceManifest,
      detectedProfile.currentRevisionId,
    );
    const identity = sourceIdentity(
      sourceDatabase,
      detectedProfile,
      sourceManifest,
      sourceSqliteSha256,
      sourceManifestSha256,
    );
    const sourceRows = sourceCounts(sourceDatabase, detectedProfile);
    const build1 = buildCandidateDatabase(
      SQL,
      sourceDatabase,
      detectedProfile,
      identity,
      sourceManifest,
      sourceManifestSha256,
      schemaSql,
      sourceRows,
    );
    const build2 = buildCandidateDatabase(
      SQL,
      sourceDatabase,
      detectedProfile,
      identity,
      sourceManifest,
      sourceManifestSha256,
      schemaSql,
      sourceRows,
    );
    const reportBytes = finalReportBytes(
      detectedProfile,
      identity,
      sourceManifestSha256,
      build1,
      build2,
      sourceRows,
    );
    const outputFiles = {
      sqlitePath: resolve(outputDirectory, `${detectedProfile.outputStem}.sqlite`),
      manifestPath: resolve(outputDirectory, `${detectedProfile.outputStem}.manifest.json`),
      reportPath: resolve(outputDirectory, `${detectedProfile.outputStem}.normalization-report.json`),
    };
    for (const path of Object.values(outputFiles)) {
      try {
        await realpath(path);
        fail("OUTPUT_FILE_ALREADY_EXISTS", `Refusing to overwrite an existing output file.`);
      } catch (error) {
        if (error instanceof ReviewedThemeChainNormalizationError) throw error;
        if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
      }
    }
    const [sourceAfter, manifestAfter] = await Promise.all([
      readFile(arguments_.sourceSqlite),
      readFile(arguments_.sourceManifest),
    ]);
    if (!Buffer.from(sourceAfter).equals(sourceBytes) || !Buffer.from(manifestAfter).equals(manifestBytes)) {
      fail("SOURCE_CHANGED_DURING_NORMALIZATION", "Read-only source bytes changed during the pilot run.");
    }

    const createdFiles: string[] = [];
    try {
      for (const [path, bytes] of [
        [outputFiles.sqlitePath, build1.bytes],
        [outputFiles.manifestPath, build1.manifestBytes],
        [outputFiles.reportPath, reportBytes],
      ] as const) {
        await writeExclusive(path, bytes);
        createdFiles.push(path);
      }
    } catch (error) {
      await Promise.all(createdFiles.map((path) => unlink(path)));
      throw error;
    }
    return {
      profileId: detectedProfile.id,
      candidateId: identity.candidateId,
      sqliteSha256: build1.sqliteSha256,
      manifestSha256: sha256Hex(build1.manifestBytes),
      reportSha256: sha256Hex(reportBytes),
      ...outputFiles,
    };
  } finally {
    sourceDatabase.close();
  }
}

async function main(): Promise<void> {
  const parsed = parseReviewedThemeChainNormalizationArguments(process.argv.slice(2));
  const result = await normalizeReviewedThemeChainAsset(parsed);
  console.log(JSON.stringify({
    profileId: result.profileId,
    candidateId: result.candidateId,
    candidateSqliteSha256: result.sqliteSha256,
    manifestSha256: result.manifestSha256,
    normalizationReportSha256: result.reportSha256,
  }));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((error: unknown) => {
    if (error instanceof ReviewedThemeChainNormalizationError) {
      console.error(`NO-GO — ${error.code}: ${error.message}`);
    } else if (error instanceof Error) {
      console.error(`NO-GO — ${error.message}`);
    } else {
      console.error("NO-GO — unexpected normalization failure.");
    }
    process.exitCode = 1;
  });
}
