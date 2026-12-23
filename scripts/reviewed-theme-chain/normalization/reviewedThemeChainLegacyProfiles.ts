import { createHash } from "node:crypto";
import type { Database } from "sql.js";

export const REVIEWED_THEME_CHAIN_APPLICATION_ID = 1112691779;
export const REVIEWED_THEME_CHAIN_LEGACY_USER_VERSION = 2;
export const REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION = 3;
export const REVIEWED_THEME_CHAIN_CONVERTER_VERSION = "BRM_M1_R2_REVIEWED_NORMALIZER_V1";

export const REVIEWED_THEME_CHAIN_BUSINESS_TABLES = [
  {
    name: "reviewed_theme_dataset",
    orderBy: ["dataset_id"],
    primaryKey: "dataset_id",
  },
  {
    name: "reviewed_theme_revision",
    orderBy: ["revision_number", "revision_id"],
    primaryKey: "revision_id",
  },
  {
    name: "reviewed_theme_member",
    orderBy: ["revision_id", "canonical_order", "member_id"],
    primaryKey: "member_id",
  },
  {
    name: "reviewed_theme_chapter",
    orderBy: ["revision_id", "sequence_no", "chapter_theme_id"],
    primaryKey: "chapter_theme_id",
  },
  {
    name: "reviewed_theme_chapter_member",
    orderBy: ["chapter_theme_id", "member_id", "chapter_member_id"],
    primaryKey: "chapter_member_id",
  },
  {
    name: "reviewed_theme_step",
    orderBy: ["chapter_theme_id", "display_order", "theme_step_id"],
    primaryKey: "theme_step_id",
  },
  {
    name: "reviewed_theme_step_member",
    orderBy: ["theme_step_id", "member_id", "step_member_id"],
    primaryKey: "step_member_id",
  },
  {
    name: "reviewed_theme_anchor",
    orderBy: ["step_member_id", "anchor_order", "anchor_id"],
    primaryKey: "anchor_id",
  },
  {
    name: "reviewed_theme_transition",
    orderBy: ["revision_id", "from_chapter_theme_id", "to_chapter_theme_id", "transition_id"],
    primaryKey: "transition_id",
  },
  {
    name: "reviewed_theme_note",
    orderBy: ["revision_id", "display_order", "note_id"],
    primaryKey: "note_id",
  },
] as const;

export const REVIEWED_THEME_CHAIN_METADATA_TABLES = [
  "reviewed_theme_normalization_source",
  "reviewed_theme_normalization_profile",
  "reviewed_theme_field_state",
  "reviewed_theme_identity_state",
] as const;

export type ReviewedThemeChainLegacyProfileId =
  | "MARK_2KINGS_LEGACY_V2"
  | "LUKE_1SAMUEL_V2";

export type ReviewedThemeChainIdentityState = "UNKNOWN_LEGACY" | "VERIFIED";
export type ReviewedThemeChainNavigationCapability =
  | "UNSUPPORTED_UNKNOWN_WORK"
  | "SUPPORTED_BY_IDENTITY";

export interface ReviewedThemeChainLegacyProfile {
  readonly id: ReviewedThemeChainLegacyProfileId;
  readonly description: string;
  readonly sourceSqliteSha256: string;
  readonly sourceManifestSha256: string;
  readonly schemaFingerprintSha256: string;
  readonly datasetCode: string;
  readonly currentRevisionId: string;
  readonly outputStem: string;
  readonly workTokens: readonly string[];
  readonly workIdentity: "UNKNOWN_LEGACY" | "VERIFIED_CUVS";
  readonly resolvedWork: "CUVS" | null;
  readonly identityState: ReviewedThemeChainIdentityState;
  readonly navigationCapability: ReviewedThemeChainNavigationCapability;
  readonly sourceProviderDefault: string | null;
  readonly absentColumns: readonly string[];
  readonly tableColumns: Readonly<Record<string, readonly string[]>>;
}

const commonColumns = {
  reviewed_theme_dataset: ["dataset_id", "dataset_code", "title"],
  reviewed_theme_revision: [
    "revision_id",
    "dataset_id",
    "revision_number",
    "parent_revision_id",
    "supersedes_revision_id",
    "publication_status",
    "source_lock_status",
    "source_file_name",
    "source_file_hash",
    "source_provider",
    "importer_version",
    "content_hash",
    "change_summary",
    "created_at",
  ],
  reviewed_theme_member: [
    "member_id",
    "revision_id",
    "member_key",
    "work_code",
    "book_code",
    "book_label",
    "start_chapter",
    "end_chapter",
    "canonical_order",
  ],
  reviewed_theme_chapter_member: [
    "chapter_member_id",
    "chapter_theme_id",
    "member_id",
    "chapter_number",
    "summary",
    "action_chain",
  ],
  reviewed_theme_step_member: [
    "step_member_id",
    "theme_step_id",
    "member_id",
    "source_reference",
    "observation",
    "reference_kind",
  ],
  reviewed_theme_anchor: [
    "anchor_id",
    "step_member_id",
    "anchor_order",
    "work_code",
    "book_code",
    "start_chapter",
    "start_verse",
    "end_chapter",
    "end_verse",
    "source_reference",
  ],
  reviewed_theme_transition: [
    "transition_id",
    "revision_id",
    "from_chapter_theme_id",
    "to_chapter_theme_id",
    "transition_label",
    "explanation",
    "strength_label",
  ],
  reviewed_theme_note: [
    "note_id",
    "revision_id",
    "chapter_theme_id",
    "note_type",
    "title",
    "content",
    "display_order",
  ],
} as const;

const markColumns = {
  ...commonColumns,
  reviewed_theme_revision: [
    "revision_id",
    "dataset_id",
    "revision_number",
    "parent_revision_id",
    "supersedes_revision_id",
    "publication_status",
    "source_lock_status",
    "source_file_name",
    "source_file_hash",
    "importer_version",
    "content_hash",
    "change_summary",
    "created_at",
    "source_provider",
  ],
  reviewed_theme_chapter: [
    "chapter_theme_id",
    "revision_id",
    "sequence_no",
    "theme_name",
    "theme_short_label",
    "common_question",
    "compact_question",
    "boundary_counterevidence",
    "research_status",
    "display_order",
    "source_sheet",
    "source_row",
  ],
  reviewed_theme_step: [
    "theme_step_id",
    "chapter_theme_id",
    "row_type",
    "source_row_type",
    "step_no",
    "focus",
    "correspondence",
    "strength_code",
    "strength_label",
    "anomaly",
    "interpretation",
    "display_order",
    "source_sheet",
    "source_row",
  ],
} as const;

const lukeColumns = {
  ...commonColumns,
  reviewed_theme_revision: [
    "revision_id",
    "dataset_id",
    "revision_number",
    "parent_revision_id",
    "supersedes_revision_id",
    "publication_status",
    "source_lock_status",
    "source_file_name",
    "source_file_hash",
    "source_provider",
    "importer_version",
    "content_hash",
    "change_summary",
    "created_at",
  ],
  reviewed_theme_chapter: [
    "chapter_theme_id",
    "revision_id",
    "sequence_no",
    "theme_name",
    "theme_short_label",
    "common_question",
    "compact_question",
    "boundary_counterevidence",
    "research_status",
    "research_confidence",
    "research_provenance_json",
    "display_order",
    "source_sheet",
    "source_row",
  ],
  reviewed_theme_step: [
    "theme_step_id",
    "chapter_theme_id",
    "row_type",
    "source_row_type",
    "step_no",
    "focus",
    "correspondence",
    "strength_code",
    "strength_label",
    "evidence_strength",
    "support_assessment",
    "research_provenance_json",
    "anomaly",
    "interpretation",
    "display_order",
    "source_sheet",
    "source_row",
  ],
} as const;

export const REVIEWED_THEME_CHAIN_LEGACY_PROFILES: readonly ReviewedThemeChainLegacyProfile[] = [
  {
    id: "MARK_2KINGS_LEGACY_V2",
    description: "Hash-bound Mark / 2 Kings reviewed v2 asset with unresolved Scripture Work identity.",
    sourceSqliteSha256: "19fa3720e5f8f1a136f1ae01098c809143e26df83a780fdedddde2710f0465e6",
    sourceManifestSha256: "e4232dbdc2f69942fa7e5139df5f897ef35889ba876cb5688e19eadd690dd571",
    schemaFingerprintSha256: "2cbe7d5e81561f2db62c6404b90cde5794dc6915b10a083eeb2bf97f7affe701",
    datasetCode: "MARK_2KINGS_01_16",
    currentRevisionId: "revision:mark-2kings-1-16:3",
    outputStem: "m1-r2-mark-2kings",
    workTokens: ["Mark", "2Kgs"],
    workIdentity: "UNKNOWN_LEGACY",
    resolvedWork: null,
    identityState: "UNKNOWN_LEGACY",
    navigationCapability: "UNSUPPORTED_UNKNOWN_WORK",
    sourceProviderDefault: "AloudBibles",
    absentColumns: [
      "reviewed_theme_chapter.research_confidence",
      "reviewed_theme_chapter.research_provenance_json",
      "reviewed_theme_step.evidence_strength",
      "reviewed_theme_step.support_assessment",
      "reviewed_theme_step.research_provenance_json",
    ],
    tableColumns: markColumns,
  },
  {
    id: "LUKE_1SAMUEL_V2",
    description: "Hash-bound Luke / 1 Samuel reviewed v2 asset with verified CUVS Scripture identity.",
    sourceSqliteSha256: "cd2493fcb55de754bf8a999dde5b12e699d6b122ce13cf80f6b52f1558b285f1",
    sourceManifestSha256: "6259bcc66f1d1330bf4a8b3318a5ec37cdf6876e08cd6a80f6dffa5794debe01",
    schemaFingerprintSha256: "98242921d0528ef2fca3ef3ee922f40038b3aebd46e942fed6270f3d02277aa4",
    datasetCode: "LUKE_1SAMUEL_01_21",
    currentRevisionId: "revision:luke-1samuel-1-21:1",
    outputStem: "m1-r2-luke-1samuel",
    workTokens: ["CUVS"],
    workIdentity: "VERIFIED_CUVS",
    resolvedWork: "CUVS",
    identityState: "VERIFIED",
    navigationCapability: "SUPPORTED_BY_IDENTITY",
    sourceProviderDefault: null,
    absentColumns: [],
    tableColumns: lukeColumns,
  },
];

export class ReviewedThemeChainNormalizationError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ReviewedThemeChainNormalizationError";
  }
}

function fail(code: string, message: string): never {
  throw new ReviewedThemeChainNormalizationError(code, message);
}

function queryRows(database: Database, sql: string): (string | number | null | Uint8Array)[][] {
  return database.exec(sql)[0]?.values ?? [];
}

function sha256(value: string): string {
  return createHash("sha256").update(value, "utf8").digest("hex");
}

export function getReviewedThemeChainSchemaFingerprint(database: Database): string {
  const objects = queryRows(
    database,
    "SELECT type,name,tbl_name,sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type,name",
  );
  const tableNames = queryRows(
    database,
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  ).map((row) => String(row[0]));
  const tables = tableNames.map((name) => {
    const escaped = name.replaceAll("'", "''");
    const columns = queryRows(database, `PRAGMA table_info('${escaped}')`);
    const indexRows = queryRows(database, `PRAGMA index_list('${escaped}')`);
    const indexes = indexRows.map((row) => {
      const indexName = String(row[1]).replaceAll("'", "''");
      return {
        seq: row[0],
        name: row[1],
        unique: row[2],
        origin: row[3],
        partial: row[4],
        columns: queryRows(database, `PRAGMA index_info('${indexName}')`),
      };
    });
    const foreignKeys = queryRows(database, `PRAGMA foreign_key_list('${escaped}')`);
    return { name, columns, indexes, foreignKeys };
  });
  return sha256(JSON.stringify({ objects, tables }));
}

function actualTableColumns(database: Database): Readonly<Record<string, readonly string[]>> {
  const tableNames = queryRows(
    database,
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  ).map((row) => String(row[0]));
  return Object.fromEntries(tableNames.map((name) => {
    const escaped = name.replaceAll("'", "''");
    const columns = queryRows(database, `PRAGMA table_info('${escaped}')`).map((row) => String(row[1]));
    return [name, columns];
  }));
}

function sameStringRecord(
  actual: Readonly<Record<string, readonly string[]>>,
  expected: Readonly<Record<string, readonly string[]>>,
): boolean {
  const actualNames = Object.keys(actual).sort();
  const expectedNames = Object.keys(expected).sort();
  return JSON.stringify(actualNames) === JSON.stringify(expectedNames) &&
    expectedNames.every((name) => JSON.stringify(actual[name]) === JSON.stringify(expected[name]));
}

export function resolveReviewedThemeChainLegacyProfile(
  identity: {
    readonly sourceSqliteSha256: string;
    readonly sourceManifestSha256: string;
    readonly applicationId: number;
    readonly userVersion: number;
    readonly schemaFingerprintSha256: string;
    readonly tableColumns: Readonly<Record<string, readonly string[]>>;
  },
  expectedProfileId?: string,
): ReviewedThemeChainLegacyProfile {
  const profile = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find(
    (candidate) => candidate.sourceSqliteSha256 === identity.sourceSqliteSha256,
  );
  if (!profile) {
    fail("LEGACY_PROFILE_SQLITE_HASH_UNKNOWN", "No approved legacy profile matches this SQLite byte identity.");
  }
  if (identity.sourceManifestSha256 !== profile.sourceManifestSha256) {
    fail("LEGACY_PROFILE_MANIFEST_HASH_MISMATCH", "The source Manifest bytes do not match the approved legacy profile.");
  }
  if (identity.applicationId !== REVIEWED_THEME_CHAIN_APPLICATION_ID) {
    fail("LEGACY_PROFILE_APPLICATION_ID_MISMATCH", "The source SQLite application_id is not approved.");
  }
  if (identity.userVersion !== REVIEWED_THEME_CHAIN_LEGACY_USER_VERSION) {
    fail("LEGACY_PROFILE_USER_VERSION_MISMATCH", "The source SQLite user_version is not approved.");
  }
  if (identity.schemaFingerprintSha256 !== profile.schemaFingerprintSha256) {
    fail("LEGACY_PROFILE_SCHEMA_MISMATCH", "The source SQLite schema fingerprint is not approved.");
  }
  if (!sameStringRecord(identity.tableColumns, profile.tableColumns)) {
    fail("LEGACY_PROFILE_TABLE_COLUMNS_MISMATCH", "The source SQLite tables or exact columns do not match the approved profile.");
  }
  if (expectedProfileId !== undefined && expectedProfileId !== profile.id) {
    fail("EXPECTED_PROFILE_MISMATCH", "The detected profile does not match --expected-profile.");
  }
  return profile;
}

export function inspectReviewedThemeChainLegacyProfile(
  database: Database,
  identity: {
    readonly sourceSqliteSha256: string;
    readonly sourceManifestSha256: string;
  },
  expectedProfileId?: string,
): ReviewedThemeChainLegacyProfile {
  const applicationId = Number(queryRows(database, "PRAGMA application_id")[0]?.[0]);
  const userVersion = Number(queryRows(database, "PRAGMA user_version")[0]?.[0]);
  return resolveReviewedThemeChainLegacyProfile({
    ...identity,
    applicationId,
    userVersion,
    schemaFingerprintSha256: getReviewedThemeChainSchemaFingerprint(database),
    tableColumns: actualTableColumns(database),
  }, expectedProfileId);
}
