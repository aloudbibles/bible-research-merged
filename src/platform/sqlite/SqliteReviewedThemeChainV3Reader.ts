import type { Database, SqlValue } from "sql.js";
import {
  REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES,
  REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES,
  REVIEWED_THEME_CHAIN_V3_FIELD_STATES,
  ReviewedThemeChainV3Error,
  validateReviewedThemeChainV3FieldState,
  type ReviewedThemeChainV3BusinessRecord,
  type ReviewedThemeChainV3BusinessTable,
  type ReviewedThemeChainV3CandidateProfile,
  type ReviewedThemeChainV3FieldState,
  type ReviewedThemeChainV3NormalizationProfile,
  type ReviewedThemeChainV3NormalizationSource,
  type ReviewedThemeChainV3Overview,
  type ReviewedThemeChainV3Chapter,
  type ReviewedThemeChainV3ProfileId,
  type ReviewedThemeChainV3ReaderContract,
  type ReviewedThemeChainV3ScriptureIdentity,
  type ReviewedThemeChainV3Snapshot,
  type ReviewedThemeChainV3SqliteValue,
} from "../../core/reviewedThemeChainV3/index.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import { initializeSqlJs } from "./initializeSqlJs.js";
import {
  REVIEWED_THEME_CHAIN_V3_SCHEMA,
  REVIEWED_THEME_CHAIN_V3_SCHEMA_TABLES,
  type TableName,
} from "./ReviewedThemeChainV3Schema.js";

const APPLICATION_ID = 1112691779;
const USER_VERSION = 3;

const BUSINESS_ORDER: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly string[]>> = {
  reviewed_theme_dataset: ["dataset_id"],
  reviewed_theme_revision: ["revision_number", "revision_id"],
  reviewed_theme_member: ["revision_id", "canonical_order", "member_id"],
  reviewed_theme_chapter: ["revision_id", "sequence_no", "chapter_theme_id"],
  reviewed_theme_chapter_member: ["chapter_theme_id", "member_id", "chapter_member_id"],
  reviewed_theme_step: ["chapter_theme_id", "display_order", "theme_step_id"],
  reviewed_theme_step_member: ["theme_step_id", "member_id", "step_member_id"],
  reviewed_theme_anchor: ["step_member_id", "anchor_order", "anchor_id"],
  reviewed_theme_transition: ["revision_id", "from_chapter_theme_id", "to_chapter_theme_id", "transition_id"],
  reviewed_theme_note: ["revision_id", "display_order", "note_id"],
};

const BUSINESS_PRIMARY_KEYS: Readonly<Record<ReviewedThemeChainV3BusinessTable, string>> = {
  reviewed_theme_dataset: "dataset_id",
  reviewed_theme_revision: "revision_id",
  reviewed_theme_member: "member_id",
  reviewed_theme_chapter: "chapter_theme_id",
  reviewed_theme_chapter_member: "chapter_member_id",
  reviewed_theme_step: "theme_step_id",
  reviewed_theme_step_member: "step_member_id",
  reviewed_theme_anchor: "anchor_id",
  reviewed_theme_transition: "transition_id",
  reviewed_theme_note: "note_id",
};

const FIELD_STATE_FIELDS = {
  reviewed_theme_chapter: ["research_confidence", "research_provenance_json"],
  reviewed_theme_step: ["evidence_strength", "support_assessment", "research_provenance_json", "source_row"],
} as const;

export interface SqliteReviewedThemeChainV3ReaderOptions {
  readonly expectedProfileId: ReviewedThemeChainV3ProfileId;
  readonly manifestBytes: Uint8Array;
  readonly databaseBytes: Uint8Array;
  readonly wasmBinary?: Uint8Array;
}

function fail(code: ConstructorParameters<typeof ReviewedThemeChainV3Error>[0], message: string, cause?: unknown): never {
  throw new ReviewedThemeChainV3Error(code, message, { cause });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hashRows(database: Database, sql: string): (string | number | null | Uint8Array)[][] {
  return database.exec(sql)[0]?.values ?? [];
}

function objectRows(database: Database, sql: string): Record<string, SqlValue>[] {
  const statement = database.prepare(sql);
  try {
    const result: Record<string, SqlValue>[] = [];
    while (statement.step()) result.push(statement.getAsObject());
    return result;
  } finally {
    statement.free();
  }
}

function quoteIdentifier(identifier: string): string {
  return `"${identifier.replaceAll('"', '""')}"`;
}

function asText(row: Record<string, SqlValue>, field: string): string {
  const value = row[field];
  if (typeof value !== "string") fail("V3_DATA_INVALID", `Persisted ${field} must be text.`);
  return value;
}

function nullableText(row: Record<string, SqlValue>, field: string): string | null {
  const value = row[field];
  if (value !== null && typeof value !== "string") fail("V3_DATA_INVALID", `Persisted ${field} must be text or NULL.`);
  return value;
}

function asInteger(row: Record<string, SqlValue>, field: string): number {
  const value = row[field];
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    fail("V3_DATA_INVALID", `Persisted ${field} must be a safe integer.`);
  }
  return value;
}

function sqliteValue(value: SqlValue, field: string): ReviewedThemeChainV3SqliteValue {
  if (value === null || typeof value === "string" || typeof value === "number") return value;
  fail("V3_DATA_INVALID", `Persisted ${field} contains an unsupported BLOB value.`);
}

function orderedNames(value: readonly string[]): readonly string[] {
  return [...value].sort();
}

function sameStrings(left: unknown, right: readonly string[]): boolean {
  return Array.isArray(left) &&
    left.length === right.length &&
    left.every((item, index) => item === right[index]);
}

function sameJsonValue(left: unknown, right: unknown): boolean {
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) &&
      left.length === right.length &&
      left.every((item, index) => sameJsonValue(item, right[index]));
  }
  if (isObject(left) || isObject(right)) {
    if (!isObject(left) || !isObject(right)) return false;
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return sameStrings(leftKeys, rightKeys) &&
      leftKeys.every((key) => sameJsonValue(left[key], right[key]));
  }
  return left === right;
}

function sameStringRecord(left: unknown, right: Readonly<Record<string, unknown>>): boolean {
  if (!isObject(left)) return false;
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return sameStrings(leftKeys, rightKeys) && leftKeys.every((key) => sameJsonValue(left[key], right[key]));
}

function canonicalJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function parseManifest(bytes: Uint8Array): Record<string, unknown> {
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch (error) {
    fail("V3_MANIFEST_INVALID", "Candidate Manifest must be valid UTF-8.", error);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    fail("V3_MANIFEST_INVALID", "Candidate Manifest must be valid JSON.", error);
  }
  if (!isObject(parsed)) fail("V3_MANIFEST_INVALID", "Candidate Manifest must be an object.");
  return parsed;
}

function profileIdFromExpected(value: unknown): ReviewedThemeChainV3ProfileId {
  if (value === undefined || value === null) {
    fail("V3_PROFILE_REQUIRED", "An explicit expected M1-R2 candidate profile ID is required.");
  }
  if (typeof value !== "string") {
    fail("V3_PROFILE_UNSUPPORTED", "The expected M1-R2 candidate profile ID is not supported.");
  }
  const profileId = value;
  if (profileId !== "MARK_2KINGS_LEGACY_V2" && profileId !== "LUKE_1SAMUEL_V2") {
    fail("V3_PROFILE_UNSUPPORTED", "The expected M1-R2 candidate profile is not supported.");
  }
  return profileId;
}

function assertManifestIdentity(
  manifest: Record<string, unknown>,
  profile: ReviewedThemeChainV3CandidateProfile,
): void {
  const candidateIdentityMatches =
    manifest.manifestSchemaVersion === 1 &&
    manifest.candidateSchemaVersion === USER_VERSION &&
    manifest.applicationId === APPLICATION_ID &&
    manifest.candidateId === profile.candidateId &&
    manifest.normalizationProfileId === profile.profileId &&
    manifest.converterVersion === profile.converterVersion &&
    manifest.candidateSqliteSha256 === profile.candidateSqliteSha256 &&
    manifest.sourceAssetId === profile.sourceAssetId &&
    manifest.sourceSqliteSha256 === profile.sourceSqliteSha256 &&
    manifest.sourceManifestSha256 === profile.sourceManifestSha256 &&
    manifest.datasetId === profile.datasetId &&
    manifest.currentRevisionId === profile.currentRevisionId &&
    manifest.sourceRevisionIdentity === profile.sourceRevisionIdentity &&
    sameStringRecord(manifest.capabilities, {
      productWired: false,
      scriptureNavigation: profile.navigationCapability,
      scriptureWorkIdentity: profile.identityState === "VERIFIED" ? "VERIFIED_CUVS" : "UNKNOWN_LEGACY",
    }) &&
    sameStringRecord(manifest.identityPolicy, {
      bookCodeIsIndependentIdentity: true,
      identityState: profile.identityState,
      originalWorkTokens: profile.originalWorkTokens,
      resolvedWork: profile.resolvedWork,
    }) &&
    sameStringRecord(manifest.navigationPolicy, {
      executableNavigationTargetCount: 0,
      historyWrites: false,
      navigationCapability: profile.navigationCapability,
      researchWrites: false,
    }) &&
    sameStringRecord(manifest.normalizationOf, {
      sourceAssetIdentity: profile.sourceAssetId,
      sourceRevisionIdentity: profile.sourceRevisionIdentity,
    });

  if (!candidateIdentityMatches) {
    fail("V3_CANDIDATE_IDENTITY_MISMATCH", "Candidate Manifest does not match the explicit M1-R2 profile.");
  }

  const fieldPolicy = manifest.fieldStatePolicy;
  if (!isObject(fieldPolicy) ||
      !sameStrings(fieldPolicy.states, REVIEWED_THEME_CHAIN_V3_FIELD_STATES) ||
      !sameStringRecord(fieldPolicy.counts, profile.fieldStateCounts as Record<string, unknown>)) {
    fail("V3_CANDIDATE_IDENTITY_MISMATCH", "Candidate Manifest Field State policy or counts do not match the M1-R2 profile.");
  }

  const counts = manifest.recordCounts;
  if (!isObject(counts) ||
      !sameStringRecord(counts.business, profile.businessRecordCounts as Record<string, unknown>) ||
      !sameStringRecord(counts.fieldStates, profile.fieldStateCounts as Record<string, unknown>) ||
      !sameStringRecord(counts.identityStates, {
        [profile.identityState]: profile.identityRecordCount,
      }) ||
      !sameStringRecord(counts.navigation, {
        [profile.navigationCapability]: profile.identityRecordCount,
      })) {
    fail("V3_CANDIDATE_IDENTITY_MISMATCH", "Candidate Manifest record counts do not match the M1-R2 profile.");
  }
}

function assertTableSet(database: Database): void {
  const rows = hashRows(
    database,
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  ).map((row) => String(row[0]));
  if (!sameStrings(rows, orderedNames(REVIEWED_THEME_CHAIN_V3_SCHEMA_TABLES))) {
    fail("V3_SCHEMA_TABLE_SET_MISMATCH", "Candidate SQLite table set does not match M1-R2 v3.");
  }
}

function assertNoUnexpectedObjects(database: Database): void {
  const rows = hashRows(
    database,
    "SELECT type,name FROM sqlite_master WHERE type IN ('view','trigger') AND name NOT LIKE 'sqlite_%' ORDER BY type,name",
  );
  if (rows.length > 0) fail("V3_SCHEMA_UNEXPECTED_OBJECT", "Candidate SQLite contains an unapproved View or Trigger.");
}

function canonicalForeignKeys(database: Database, table: TableName): readonly object[] {
  const rows = hashRows(database, `PRAGMA foreign_key_list(${quoteIdentifier(table)})`);
  const groups = new Map<number, (string | number | null | Uint8Array)[][]>();
  for (const row of rows) {
    const id = Number(row[0]);
    const group = groups.get(id) ?? [];
    group.push(row);
    groups.set(id, group);
  }
  return [...groups.values()].map((group) => {
    const ordered = [...group].sort((a, b) => Number(a[1]) - Number(b[1]));
    return {
      columns: ordered.map((row) => String(row[3])),
      referencedTable: String(ordered[0]![2]),
      referencedColumns: ordered.map((row) => String(row[4])),
      onUpdate: String(ordered[0]![5]),
      onDelete: String(ordered[0]![6]),
      match: String(ordered[0]![7]),
    };
  });
}

async function assertCompleteSchema(database: Database, sha256: WebCryptoSha256Provider): Promise<void> {
  assertTableSet(database);
  assertNoUnexpectedObjects(database);

  for (const table of REVIEWED_THEME_CHAIN_V3_SCHEMA_TABLES) {
    const descriptor = REVIEWED_THEME_CHAIN_V3_SCHEMA[table];
    const columnRows = hashRows(database, `PRAGMA table_info(${quoteIdentifier(table)})`);
    const columnNames = columnRows.map((row) => String(row[1]));
    if (!sameStrings(columnNames, descriptor.columns)) {
      fail("V3_SCHEMA_COLUMN_MISMATCH", `Candidate SQLite column contract differs for ${table}.`);
    }
    const nullableColumns = new Set(descriptor.nullableColumns);
    if (columnRows.some((row) =>
      Number(row[3]) !== (nullableColumns.has(String(row[1])) ? 0 : 1),
    )) {
      fail("V3_SCHEMA_DEFINITION_MISMATCH", `Candidate SQLite NOT NULL contract differs for ${table}.`);
    }
    const primaryKeyColumns = columnRows
      .filter((row) => Number(row[5]) > 0)
      .sort((a, b) => Number(a[5]) - Number(b[5]))
      .map((row) => String(row[1]));
    if (!sameStrings(primaryKeyColumns, descriptor.primaryKey) ||
        columnRows.some((row) => row[4] !== null)) {
      fail("V3_SCHEMA_DEFINITION_MISMATCH", `Candidate SQLite primary key or default contract differs for ${table}.`);
    }

    const sqlRows = objectRows(database,
      `SELECT sql FROM sqlite_master WHERE type='table' AND name='${table.replaceAll("'", "''")}'`);
    if (sqlRows.length !== 1 || typeof sqlRows[0]!.sql !== "string") {
      fail("V3_SCHEMA_DEFINITION_MISMATCH", `Candidate SQLite definition is missing for ${table}.`);
    }
    const definitionHash = await sha256.digest(new TextEncoder().encode(sqlRows[0]!.sql as string));
    if (definitionHash !== descriptor.createSqlSha256) {
      fail("V3_SCHEMA_DEFINITION_MISMATCH", `Candidate SQLite constraints or table definition differ for ${table}.`);
    }

    const actualIndexes = hashRows(database, `PRAGMA index_list(${quoteIdentifier(table)})`).map((row) => {
      const indexName = String(row[1]);
      const indexColumns = hashRows(database, `PRAGMA index_info(${quoteIdentifier(indexName)})`)
        .map((indexRow) => indexRow[2]);
      if (indexColumns.some((column) => typeof column !== "string")) {
        fail("V3_SCHEMA_INDEX_MISMATCH", `Candidate SQLite index columns are invalid for ${table}.`);
      }
      return {
        columns: indexColumns,
        unique: Number(row[2]) === 1,
        origin: String(row[3]),
        partial: Number(row[4]) === 1,
      };
    });
    const expectedIndexes = [
      { columns: descriptor.primaryKey, unique: true, origin: "pk", partial: false },
      ...descriptor.unique.map((columns) => ({ columns, unique: true, origin: "u", partial: false })),
    ];
    const sortByJson = (items: readonly object[]) => [...items].sort((a, b) =>
      JSON.stringify(a).localeCompare(JSON.stringify(b)),
    );
    if (!sameJsonValue(sortByJson(actualIndexes), sortByJson(expectedIndexes))) {
      fail("V3_SCHEMA_INDEX_MISMATCH", `Candidate SQLite index contract differs for ${table}.`);
    }

    const actualForeignKeys = canonicalForeignKeys(database, table);
    const expectedForeignKeys = descriptor.foreignKeys;
    if (!sameJsonValue(sortByJson(actualForeignKeys), sortByJson(expectedForeignKeys))) {
      fail("V3_SCHEMA_FOREIGN_KEY_MISMATCH", `Candidate SQLite foreign-key contract differs for ${table}.`);
    }
  }
}

function countByState<T extends string>(items: readonly { readonly state: T }[]): Readonly<Record<string, number>> {
  const counts: Record<string, number> = {};
  for (const item of items) counts[item.state] = (counts[item.state] ?? 0) + 1;
  return counts;
}

function assertCounts(actual: Readonly<Record<string, number>>, expected: Readonly<Record<string, number>>, label: string): void {
  if (!sameStringRecord(actual, expected)) fail("V3_DATA_INVALID", `${label} counts do not match the approved M1-R2 candidate.`);
}

function readBusinessRecords(
  database: Database,
  profile: ReviewedThemeChainV3CandidateProfile,
): Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>> {
  const result = {} as Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>;
  for (const table of REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES) {
    const columns = REVIEWED_THEME_CHAIN_V3_SCHEMA[table].columns;
    const businessOrderQuery = `SELECT * FROM ${quoteIdentifier(table)} ORDER BY ${BUSINESS_ORDER[table].map(quoteIdentifier).join(",")}`;
    const query = table === "reviewed_theme_chapter_member"
      ? "SELECT cm.* FROM reviewed_theme_chapter_member cm " +
        "JOIN reviewed_theme_member m ON m.member_id=cm.member_id " +
        "JOIN reviewed_theme_chapter c ON c.chapter_theme_id=cm.chapter_theme_id " +
        "ORDER BY c.revision_id,c.sequence_no,m.canonical_order,cm.chapter_member_id"
      : table === "reviewed_theme_step_member"
        ? "SELECT sm.* FROM reviewed_theme_step_member sm " +
          "JOIN reviewed_theme_member m ON m.member_id=sm.member_id " +
          "JOIN reviewed_theme_step s ON s.theme_step_id=sm.theme_step_id " +
          "JOIN reviewed_theme_chapter c ON c.chapter_theme_id=s.chapter_theme_id " +
          "ORDER BY c.revision_id,c.sequence_no,s.display_order,m.canonical_order,sm.step_member_id"
        : table === "reviewed_theme_anchor"
          ? "SELECT a.* FROM reviewed_theme_anchor a " +
            "JOIN reviewed_theme_step_member sm ON sm.step_member_id=a.step_member_id " +
            "JOIN reviewed_theme_member m ON m.member_id=sm.member_id " +
            "JOIN reviewed_theme_step s ON s.theme_step_id=sm.theme_step_id " +
            "JOIN reviewed_theme_chapter c ON c.chapter_theme_id=s.chapter_theme_id " +
            "ORDER BY c.revision_id,c.sequence_no,s.display_order,m.canonical_order,a.anchor_order,a.anchor_id"
          : table === "reviewed_theme_transition"
            ? "SELECT t.* FROM reviewed_theme_transition t " +
              "JOIN reviewed_theme_chapter fc ON fc.chapter_theme_id=t.from_chapter_theme_id " +
              "JOIN reviewed_theme_chapter tc ON tc.chapter_theme_id=t.to_chapter_theme_id " +
              "ORDER BY t.revision_id,fc.sequence_no,tc.sequence_no,t.transition_id"
            : businessOrderQuery;
    const rows = objectRows(database, query);
    if (rows.length !== profile.businessRecordCounts[table]) {
      fail("V3_DATA_INVALID", `Candidate row count differs for ${table}.`);
    }
    result[table] = Object.freeze(rows.map((row) => {
      const fields = Object.fromEntries(columns.map((column) => [column, sqliteValue(row[column]!, `${table}.${column}`)]));
      const primaryKey = BUSINESS_PRIMARY_KEYS[table];
      const recordId = fields[primaryKey];
      if (typeof recordId !== "string" || recordId.length === 0) {
        fail("V3_DATA_INVALID", `${table}.${primaryKey} must be non-empty text.`);
      }
      return Object.freeze({ table, recordId, fields: Object.freeze(fields) });
    }));
  }
  return Object.freeze(result);
}

function readNormalizationSource(
  database: Database,
  profile: ReviewedThemeChainV3CandidateProfile,
): ReviewedThemeChainV3NormalizationSource {
  const rows = objectRows(database, "SELECT * FROM reviewed_theme_normalization_source");
  if (rows.length !== 1) fail("V3_DATA_INVALID", "Candidate must contain exactly one normalization source.");
  const row = rows[0]!;
  const result: ReviewedThemeChainV3NormalizationSource = Object.freeze({
    normalization_source_id: asText(row, "normalization_source_id"),
    candidate_format_version: asText(row, "candidate_format_version"),
    converter_version: asText(row, "converter_version"),
    source_sqlite_sha256: asText(row, "source_sqlite_sha256"),
    source_manifest_sha256: asText(row, "source_manifest_sha256"),
    source_dataset_id: asText(row, "source_dataset_id"),
    source_current_revision_id: asText(row, "source_current_revision_id"),
    source_content_hash: asText(row, "source_content_hash"),
    source_importer_version: asText(row, "source_importer_version"),
    source_provider: asText(row, "source_provider"),
    legacy_profile_id: asText(row, "legacy_profile_id") as ReviewedThemeChainV3ProfileId,
    candidate_id: asText(row, "candidate_id"),
    source_asset_identity: asText(row, "source_asset_identity"),
    source_revision_identity: asText(row, "source_revision_identity"),
    normalization_of_json: asText(row, "normalization_of_json"),
  });
  if (result.normalization_source_id !== "source:1" ||
      result.candidate_format_version !== "BRM_REVIEWED_THEME_CHAIN_NORMALIZED_V3" ||
      result.converter_version !== profile.converterVersion ||
      result.source_sqlite_sha256 !== profile.sourceSqliteSha256 ||
      result.source_manifest_sha256 !== profile.sourceManifestSha256 ||
      result.source_dataset_id !== profile.datasetId ||
      result.source_current_revision_id !== profile.currentRevisionId ||
      result.source_content_hash !== profile.sourceContentHash ||
      result.source_importer_version !== profile.sourceImporterVersion ||
      result.source_provider !== profile.sourceProvider ||
      result.legacy_profile_id !== profile.profileId ||
      result.candidate_id !== profile.candidateId ||
      result.source_asset_identity !== profile.sourceAssetId ||
      result.source_revision_identity !== profile.sourceRevisionIdentity ||
      result.normalization_of_json !== canonicalJson({
        sourceAssetIdentity: profile.sourceAssetId,
        sourceRevisionIdentity: profile.sourceRevisionIdentity,
      })) {
    fail("V3_CANDIDATE_IDENTITY_MISMATCH", "SQLite normalization source does not match the exact M1-R2 identity.");
  }
  return result;
}

function readNormalizationProfile(
  database: Database,
  profile: ReviewedThemeChainV3CandidateProfile,
): ReviewedThemeChainV3NormalizationProfile {
  const rows = objectRows(database, "SELECT * FROM reviewed_theme_normalization_profile");
  if (rows.length !== 1) fail("V3_DATA_INVALID", "Candidate must contain exactly one normalization profile.");
  const row = rows[0]!;
  const expectedDescription = profile.profileId === "MARK_2KINGS_LEGACY_V2"
    ? "Hash-bound Mark / 2 Kings reviewed v2 asset with unresolved Scripture Work identity."
    : "Hash-bound Luke / 1 Samuel reviewed v2 asset with verified CUVS Scripture identity.";
  const result: ReviewedThemeChainV3NormalizationProfile = Object.freeze({
    legacy_profile_id: asText(row, "legacy_profile_id") as ReviewedThemeChainV3ProfileId,
    description: asText(row, "description"),
    source_sqlite_sha256: asText(row, "source_sqlite_sha256"),
    source_manifest_sha256: asText(row, "source_manifest_sha256"),
    source_schema_fingerprint_sha256: asText(row, "source_schema_fingerprint_sha256"),
    source_provider_default: nullableText(row, "source_provider_default"),
    identity_state: asText(row, "identity_state") as ReviewedThemeChainV3NormalizationProfile["identity_state"],
    navigation_capability: asText(row, "navigation_capability") as ReviewedThemeChainV3NormalizationProfile["navigation_capability"],
    absent_columns_json: asText(row, "absent_columns_json"),
  });
  if (result.legacy_profile_id !== profile.profileId ||
      result.description !== expectedDescription ||
      result.source_sqlite_sha256 !== profile.sourceSqliteSha256 ||
      result.source_manifest_sha256 !== profile.sourceManifestSha256 ||
      result.source_schema_fingerprint_sha256 !== profile.schemaFingerprintSha256 ||
      result.source_provider_default !== (profile.profileId === "MARK_2KINGS_LEGACY_V2" ? profile.sourceProvider : null) ||
      result.identity_state !== profile.identityState ||
      result.navigation_capability !== profile.navigationCapability ||
      result.absent_columns_json !== canonicalJson(profile.absentColumns)) {
    fail("V3_CANDIDATE_IDENTITY_MISMATCH", "SQLite normalization profile does not match the exact M1-R2 identity.");
  }
  return result;
}

function readFieldStates(
  database: Database,
  profile: ReviewedThemeChainV3CandidateProfile,
  businessRecords: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>>,
): readonly ReviewedThemeChainV3FieldState[] {
  const rows = objectRows(database,
    "SELECT source_table,source_record_id,field_name,state,original_value_json,legacy_profile_id,source_sqlite_sha256 " +
    "FROM reviewed_theme_field_state ORDER BY source_table,source_record_id,field_name");
  const fieldStates = rows.map((row) => validateReviewedThemeChainV3FieldState({
    sourceTable: asText(row, "source_table"),
    sourceRecordId: asText(row, "source_record_id"),
    fieldName: asText(row, "field_name"),
    state: asText(row, "state"),
    originalValueJson: nullableText(row, "original_value_json"),
    legacyProfileId: asText(row, "legacy_profile_id"),
    sourceSqliteSha256: asText(row, "source_sqlite_sha256"),
  }));
  const businessRecordIds = new Set([
    ...businessRecords.reviewed_theme_chapter.map((item) => `reviewed_theme_chapter\u0000${item.recordId}`),
    ...businessRecords.reviewed_theme_step.map((item) => `reviewed_theme_step\u0000${item.recordId}`),
  ]);
  const actualKeys = new Set<string>();
  for (const item of fieldStates) {
    if (item.legacyProfileId !== profile.profileId || item.sourceSqliteSha256 !== profile.sourceSqliteSha256) {
      fail("V3_FIELD_STATE_INVALID", "Field State provenance does not match its M1-R2 source profile.");
    }
    const sourceKey = `${item.sourceTable}\u0000${item.sourceRecordId}`;
    if (!businessRecordIds.has(sourceKey)) fail("V3_FIELD_STATE_INVALID", "Field State references a missing business record.");
    const key = `${sourceKey}\u0000${item.fieldName}`;
    if (actualKeys.has(key)) fail("V3_FIELD_STATE_INVALID", "Duplicate Field State identity.");
    actualKeys.add(key);
  }
  const expectedKeys = new Set<string>();
  for (const table of ["reviewed_theme_chapter", "reviewed_theme_step"] as const) {
    const fieldNames = FIELD_STATE_FIELDS[table];
    for (const record of businessRecords[table]) {
      for (const fieldName of fieldNames) expectedKeys.add(`${table}\u0000${record.recordId}\u0000${fieldName}`);
    }
  }
  if (actualKeys.size !== expectedKeys.size || [...expectedKeys].some((key) => !actualKeys.has(key))) {
    fail("V3_FIELD_STATE_INVALID", "Field State rows do not completely cover the M1-R2 normalized source fields.");
  }
  assertCounts(countByState(fieldStates), profile.fieldStateCounts, "Field State");
  return Object.freeze(fieldStates);
}

function readScriptureIdentities(
  database: Database,
  profile: ReviewedThemeChainV3CandidateProfile,
  businessRecords: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>>,
): readonly ReviewedThemeChainV3ScriptureIdentity[] {
  const rows = objectRows(database,
    "SELECT source_table,source_record_id,original_work_token,resolved_work,identity_state,book_code," +
    "navigation_capability,legacy_profile_id,source_sqlite_sha256 FROM reviewed_theme_identity_state " +
    "ORDER BY source_table,source_record_id");
  const businessRecordIds = new Map<string, ReviewedThemeChainV3BusinessRecord>();
  for (const record of [
    ...businessRecords.reviewed_theme_member,
    ...businessRecords.reviewed_theme_anchor,
  ]) {
    businessRecordIds.set(`${record.table}\u0000${record.recordId}`, record);
  }
  const identities = rows.map((row): ReviewedThemeChainV3ScriptureIdentity => {
    const sourceTable = asText(row, "source_table");
    const sourceRecordId = asText(row, "source_record_id");
    const originalWorkToken = nullableText(row, "original_work_token");
    const resolvedWork = nullableText(row, "resolved_work");
    const identityState = asText(row, "identity_state");
    const bookCode = asText(row, "book_code");
    const navigationCapability = asText(row, "navigation_capability");
    const legacyProfileId = asText(row, "legacy_profile_id");
    const sourceSqliteSha256 = asText(row, "source_sqlite_sha256");
    const businessRecord = businessRecordIds.get(`${sourceTable}\u0000${sourceRecordId}`);
    if (!businessRecord) fail("V3_DATA_INVALID", "Scripture Identity State references a missing Member or Anchor.");
    if (sourceSqliteSha256 !== profile.sourceSqliteSha256 || legacyProfileId !== profile.profileId) {
      fail("V3_IDENTITY_STATE_INVALID", "Scripture Identity State provenance does not match its M1-R2 source profile.");
    }

    const businessWorkCode = businessRecord.fields.work_code;
    const businessBookCode = businessRecord.fields.book_code;
    if (businessBookCode !== bookCode || businessWorkCode !== originalWorkToken) {
      fail("V3_IDENTITY_STATE_INVALID", "Scripture Identity State does not preserve its source Member or Anchor tokens.");
    }

    if (profile.profileId === "MARK_2KINGS_LEGACY_V2") {
      if ((originalWorkToken !== "Mark" && originalWorkToken !== "2Kgs") ||
          (bookCode !== "Mark" && bookCode !== "2Kgs") ||
          originalWorkToken !== bookCode ||
          resolvedWork !== null ||
          identityState !== "UNKNOWN_LEGACY" ||
          navigationCapability !== "UNSUPPORTED_UNKNOWN_WORK") {
        fail("V3_IDENTITY_STATE_INVALID", "Mark / 2 Kings identity must remain UNKNOWN_LEGACY and non-navigable.");
      }
      return Object.freeze({
        sourceTable: sourceTable as "reviewed_theme_member" | "reviewed_theme_anchor",
        sourceRecordId,
        sourceSqliteSha256,
        profileId: "MARK_2KINGS_LEGACY_V2",
        originalWorkToken,
        resolvedWork: null,
        identityState: "UNKNOWN_LEGACY",
        bookCode,
        navigationCapability: "UNSUPPORTED_UNKNOWN_WORK",
      });
    }

    if (originalWorkToken !== "CUVS" ||
        resolvedWork !== "CUVS" ||
        identityState !== "VERIFIED" ||
        navigationCapability !== "SUPPORTED_BY_IDENTITY" ||
        (bookCode !== "Luke" && bookCode !== "1Sam")) {
      fail("V3_IDENTITY_STATE_INVALID", "Luke / 1 Samuel identity must remain VERIFIED_CUVS.");
    }
    return Object.freeze({
      sourceTable: sourceTable as "reviewed_theme_member" | "reviewed_theme_anchor",
      sourceRecordId,
      sourceSqliteSha256,
      profileId: "LUKE_1SAMUEL_V2",
      originalWorkToken: "CUVS",
      resolvedWork: "CUVS",
      identityState: "VERIFIED",
      bookCode,
      navigationCapability: "SUPPORTED_BY_IDENTITY",
    });
  });
  const expectedRecordIds = new Set(businessRecordIds.keys());
  const actualRecordIds = new Set(identities.map((item) => `${item.sourceTable}\u0000${item.sourceRecordId}`));
  if (actualRecordIds.size !== expectedRecordIds.size ||
      [...expectedRecordIds].some((key) => !actualRecordIds.has(key)) ||
      identities.length !== profile.identityRecordCount) {
    fail("V3_IDENTITY_STATE_INVALID", "Scripture Identity State does not cover every M1-R2 Member and Anchor exactly once.");
  }
  assertCounts(
    countByState(identities.map((identity) => ({ state: identity.identityState }))),
    { [profile.identityState]: profile.identityRecordCount },
    "Scripture Identity State",
  );
  return Object.freeze(identities);
}

function validateCurrentRevision(
  businessRecords: Readonly<Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>>,
  profile: ReviewedThemeChainV3CandidateProfile,
): void {
  const dataset = businessRecords.reviewed_theme_dataset.find((item) =>
    item.fields.dataset_id === profile.datasetId &&
    item.fields.dataset_code === profile.datasetCode,
  );
  if (businessRecords.reviewed_theme_dataset.length !== 1 || !dataset) {
    fail("V3_CANDIDATE_IDENTITY_MISMATCH", "Candidate Dataset does not match the M1-R2 source profile.");
  }
  const revision = businessRecords.reviewed_theme_revision.find((item) =>
    item.fields.revision_id === profile.currentRevisionId,
  );
  if (!revision ||
      revision.fields.dataset_id !== profile.datasetId ||
      revision.fields.content_hash !== profile.sourceContentHash ||
      revision.fields.importer_version !== profile.sourceImporterVersion ||
      revision.fields.source_provider !== profile.sourceProvider ||
      revision.fields.publication_status !== "PUBLISHED" ||
      revision.fields.source_lock_status !== "FROZEN_FOR_DEVELOPMENT") {
    fail("V3_CANDIDATE_IDENTITY_MISMATCH", "Candidate current Revision does not match the M1-R2 source profile.");
  }
}

export class SqliteReviewedThemeChainV3Reader implements ReviewedThemeChainV3ReaderContract {
  readonly #database: Database;
  readonly #profile: ReviewedThemeChainV3CandidateProfile;
  #disposed = false;

  #snapshot: ReviewedThemeChainV3Snapshot | undefined;

  private constructor(database: Database, profile: ReviewedThemeChainV3CandidateProfile) {
    this.#database = database;
    this.#profile = profile;
  }

  static async open(options: SqliteReviewedThemeChainV3ReaderOptions): Promise<SqliteReviewedThemeChainV3Reader> {
    const profileId = profileIdFromExpected(options.expectedProfileId);
    const profile = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profileId];
    const manifestBytes = options.manifestBytes.slice();
    const databaseBytes = options.databaseBytes.slice();
    const sha256 = new WebCryptoSha256Provider();
    const manifestHash = await sha256.digest(manifestBytes);
    if (manifestHash !== profile.candidateManifestSha256) {
      fail("V3_MANIFEST_HASH_MISMATCH", "Candidate Manifest bytes do not match the internally approved identity.");
    }
    const manifest = parseManifest(manifestBytes);
    if (manifest.candidateId !== profile.candidateId ||
        manifest.normalizationProfileId !== profile.profileId) {
      fail("V3_CANDIDATE_IDENTITY_MISMATCH", "Candidate Manifest identity does not match the internally approved candidate.");
    }
    const databaseHash = await sha256.digest(databaseBytes);
    if (databaseHash !== profile.candidateSqliteSha256) {
      fail("V3_DATABASE_HASH_MISMATCH", "Candidate SQLite bytes do not match the internally approved identity.");
    }
    if (manifest.candidateSqliteSha256 !== profile.candidateSqliteSha256) {
      fail("V3_DATABASE_HASH_MISMATCH", "Candidate Manifest SQLite hash does not match the internally approved identity.");
    }
    assertManifestIdentity(manifest, profile);

    let database: Database | undefined;
    try {
      const runtime = await initializeSqlJs(options.wasmBinary);
      try {
        database = new runtime.Database(databaseBytes);
      } catch (error) {
        fail("V3_SCHEMA_DEFINITION_MISMATCH", "Candidate SQLite schema cannot be opened.", error);
      }
      database.run("PRAGMA query_only = ON");

      const applicationId = Number(hashRows(database, "PRAGMA application_id")[0]?.[0]);
      if (applicationId !== APPLICATION_ID) fail("V3_APPLICATION_ID_MISMATCH", "Candidate SQLite application_id is not M1-R2.");
      const userVersion = Number(hashRows(database, "PRAGMA user_version")[0]?.[0]);
      if (userVersion !== USER_VERSION) fail("V3_USER_VERSION_MISMATCH", "Candidate SQLite user_version must be 3.");
      let integrity: string[];
      try {
        integrity = hashRows(database, "PRAGMA integrity_check").map((row) => String(row[0]));
      } catch (error) {
        fail("V3_INTEGRITY_CHECK_FAILED", "Candidate SQLite integrity_check could not complete.", error);
      }
      if (integrity.length !== 1 || integrity[0] !== "ok") {
        fail("V3_INTEGRITY_CHECK_FAILED", "Candidate SQLite integrity_check did not return exactly 'ok'.");
      }
      let foreignKeyViolations: (string | number | null | Uint8Array)[][];
      try {
        foreignKeyViolations = hashRows(database, "PRAGMA foreign_key_check");
      } catch (error) {
        fail("V3_FOREIGN_KEY_CHECK_FAILED", "Candidate SQLite foreign_key_check could not complete.", error);
      }
      if (foreignKeyViolations.length > 0) {
        fail("V3_FOREIGN_KEY_CHECK_FAILED", "Candidate SQLite foreign_key_check returned violations.");
      }
      await assertCompleteSchema(database, sha256);

      const reader = new SqliteReviewedThemeChainV3Reader(database, profile);
      reader.#snapshot = reader.read();
      return reader;
    } catch (error) {
      database?.close();
      if (error instanceof ReviewedThemeChainV3Error) throw error;
      throw new ReviewedThemeChainV3Error("V3_DATA_INVALID", "Could not open the exact M1-R2 Reviewed Theme Chain v3 candidate.", {
        cause: error,
      });
    }
  }

  read(): ReviewedThemeChainV3Snapshot {
    if (this.#disposed) fail("V3_READER_DISPOSED", "Reviewed Theme Chain v3 Reader is disposed.");
    if (this.#snapshot) return this.#snapshot;
    const businessRecords = readBusinessRecords(this.#database, this.#profile);
    validateCurrentRevision(businessRecords, this.#profile);
    const normalizationSource = readNormalizationSource(this.#database, this.#profile);
    const normalizationProfile = readNormalizationProfile(this.#database, this.#profile);
    const fieldStates = readFieldStates(this.#database, this.#profile, businessRecords);
    const scriptureIdentities = readScriptureIdentities(this.#database, this.#profile, businessRecords);
    const snapshot = Object.freeze({
      format: "BRM_REVIEWED_THEME_CHAIN_NORMALIZED_V3",
      candidate: this.#profile,
      businessRecords,
      normalizationSource,
      normalizationProfile,
      fieldStates,
      scriptureIdentities,
    });
    this.#snapshot = snapshot;
    return snapshot;
  }

  listDatasets(): readonly ReviewedThemeChainV3BusinessRecord[] {
    return this.read().businessRecords.reviewed_theme_dataset;
  }

  loadOverview(datasetId: string): ReviewedThemeChainV3Overview {
    const snapshot = this.read();
    const dataset = snapshot.businessRecords.reviewed_theme_dataset.find((record) =>
      record.fields.dataset_id === datasetId,
    );
    if (!dataset) fail("V3_DATASET_NOT_FOUND", "The requested Dataset does not exist in this candidate.");
    const revisions = snapshot.businessRecords.reviewed_theme_revision.filter((record) =>
      record.fields.dataset_id === datasetId,
    );
    const revisionIds = new Set(revisions.map((record) => record.recordId));
    const members = snapshot.businessRecords.reviewed_theme_member.filter((record) =>
      typeof record.fields.revision_id === "string" && revisionIds.has(record.fields.revision_id),
    );
    const chapters = snapshot.businessRecords.reviewed_theme_chapter.filter((record) =>
      typeof record.fields.revision_id === "string" && revisionIds.has(record.fields.revision_id),
    );
    const chapterIds = new Set(chapters.map((record) => record.recordId));
    const steps = snapshot.businessRecords.reviewed_theme_step.filter((record) =>
      typeof record.fields.chapter_theme_id === "string" && chapterIds.has(record.fields.chapter_theme_id),
    );
    const stepIds = new Set(steps.map((record) => record.recordId));
    const stepMembers = snapshot.businessRecords.reviewed_theme_step_member.filter((record) =>
      typeof record.fields.theme_step_id === "string" && stepIds.has(record.fields.theme_step_id),
    );
    const stepMemberIds = new Set(stepMembers.map((record) => record.recordId));
    const anchors = snapshot.businessRecords.reviewed_theme_anchor.filter((record) =>
      typeof record.fields.step_member_id === "string" && stepMemberIds.has(record.fields.step_member_id),
    );
    const fieldStateIds = new Set([...chapterIds, ...stepIds]);
    const scriptureIdentityIds = new Set([
      ...members.map((record) => `reviewed_theme_member\u0000${record.recordId}`),
      ...anchors.map((record) => `reviewed_theme_anchor\u0000${record.recordId}`),
    ]);
    return Object.freeze({
      dataset,
      revisions: Object.freeze(revisions),
      members: Object.freeze(members),
      chapters: Object.freeze(chapters),
      fieldStates: Object.freeze(snapshot.fieldStates.filter((fieldState) =>
        fieldStateIds.has(fieldState.sourceRecordId),
      )),
      scriptureIdentities: Object.freeze(snapshot.scriptureIdentities.filter((identity) =>
        scriptureIdentityIds.has(`${identity.sourceTable}\u0000${identity.sourceRecordId}`),
      )),
    });
  }

  loadChapter(datasetId: string, revisionId: string, chapterThemeId: string): ReviewedThemeChainV3Chapter {
    const snapshot = this.read();
    const dataset = snapshot.businessRecords.reviewed_theme_dataset.find((record) =>
      record.fields.dataset_id === datasetId,
    );
    if (!dataset) fail("V3_DATASET_NOT_FOUND", "The requested Dataset does not exist in this candidate.");

    const revision = snapshot.businessRecords.reviewed_theme_revision.find((record) =>
      record.fields.revision_id === revisionId && record.fields.dataset_id === datasetId,
    );
    if (!revision) fail("V3_REVISION_NOT_FOUND", "The requested Revision does not belong to this Dataset.");

    const chapter = snapshot.businessRecords.reviewed_theme_chapter.find((record) =>
      record.fields.chapter_theme_id === chapterThemeId && record.fields.revision_id === revisionId,
    );
    if (!chapter) fail("V3_CHAPTER_NOT_FOUND", "The requested Chapter does not belong to this Revision.");

    const chapterMembers = snapshot.businessRecords.reviewed_theme_chapter_member.filter((record) =>
      record.fields.chapter_theme_id === chapterThemeId,
    );
    const steps = snapshot.businessRecords.reviewed_theme_step.filter((record) =>
      record.fields.chapter_theme_id === chapterThemeId,
    );
    const stepIds = new Set(steps.map((record) => record.recordId));
    const stepMembers = snapshot.businessRecords.reviewed_theme_step_member.filter((record) =>
      typeof record.fields.theme_step_id === "string" && stepIds.has(record.fields.theme_step_id),
    );
    const stepMemberIds = new Set(stepMembers.map((record) => record.recordId));
    const anchorRecords = snapshot.businessRecords.reviewed_theme_anchor.filter((record) =>
      typeof record.fields.step_member_id === "string" && stepMemberIds.has(record.fields.step_member_id),
    );
    const scriptureIdentityIds = new Set([
      ...chapterMembers.map((record) => `reviewed_theme_member\u0000${String(record.fields.member_id)}`),
      ...stepMembers.map((record) => `reviewed_theme_member\u0000${String(record.fields.member_id)}`),
      ...anchorRecords.map((record) => `reviewed_theme_anchor\u0000${record.recordId}`),
    ]);
    return Object.freeze({
      chapter,
      chapterMembers: Object.freeze(chapterMembers),
      steps: Object.freeze(steps),
      stepMembers: Object.freeze(stepMembers),
      anchors: Object.freeze(anchorRecords),
      transitions: Object.freeze(snapshot.businessRecords.reviewed_theme_transition.filter((record) =>
        record.fields.from_chapter_theme_id === chapterThemeId ||
        record.fields.to_chapter_theme_id === chapterThemeId,
      )),
      fieldStates: Object.freeze(snapshot.fieldStates.filter((fieldState) =>
        (fieldState.sourceTable === "reviewed_theme_chapter" && fieldState.sourceRecordId === chapterThemeId) ||
        (fieldState.sourceTable === "reviewed_theme_step" && stepIds.has(fieldState.sourceRecordId)),
      )),
      scriptureIdentities: Object.freeze(snapshot.scriptureIdentities.filter((identity) =>
        scriptureIdentityIds.has(`${identity.sourceTable}\u0000${identity.sourceRecordId}`),
      )),
    });
  }

  listNotes(datasetId: string, revisionId: string, chapterThemeId?: string): readonly ReviewedThemeChainV3BusinessRecord[] {
    const snapshot = this.read();
    const dataset = snapshot.businessRecords.reviewed_theme_dataset.find((record) =>
      record.fields.dataset_id === datasetId,
    );
    if (!dataset) fail("V3_DATASET_NOT_FOUND", "The requested Dataset does not exist in this candidate.");
    const revision = snapshot.businessRecords.reviewed_theme_revision.find((record) =>
      record.fields.revision_id === revisionId && record.fields.dataset_id === datasetId,
    );
    if (!revision) fail("V3_REVISION_NOT_FOUND", "The requested Revision does not belong to this Dataset.");
    if (chapterThemeId !== undefined &&
        !snapshot.businessRecords.reviewed_theme_chapter.some((record) =>
          record.fields.chapter_theme_id === chapterThemeId && record.fields.revision_id === revisionId,
        )) {
      fail("V3_CHAPTER_NOT_FOUND", "The requested Chapter does not belong to this Revision.");
    }
    return Object.freeze(snapshot.businessRecords.reviewed_theme_note.filter((record) =>
      record.fields.revision_id === revisionId &&
      (chapterThemeId === undefined || record.fields.chapter_theme_id === chapterThemeId),
    ));
  }

  dispose(): void {
    if (!this.#disposed) {
      this.#disposed = true;
      this.#database.close();
    }
  }
}
