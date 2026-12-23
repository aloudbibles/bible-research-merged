import {
  REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES,
  REVIEWED_THEME_CHAIN_V3_METADATA_TABLES,
  type ReviewedThemeChainV3BusinessTable,
  type ReviewedThemeChainV3MetadataTable,
} from "../../core/reviewedThemeChainV3/ReviewedThemeChainV3Types.js";

type TableName = ReviewedThemeChainV3BusinessTable | ReviewedThemeChainV3MetadataTable;

interface ForeignKeyDescriptor {
  readonly columns: readonly string[];
  readonly referencedTable: TableName;
  readonly referencedColumns: readonly string[];
  readonly onUpdate: "NO ACTION";
  readonly onDelete: "NO ACTION";
  readonly match: "NONE";
}

interface TableDescriptor {
  readonly columns: readonly string[];
  readonly nullableColumns: readonly string[];
  readonly primaryKey: readonly string[];
  readonly unique: readonly (readonly string[])[];
  readonly foreignKeys: readonly ForeignKeyDescriptor[];
  readonly withoutRowid: boolean;
  readonly createSqlSha256: string;
}

const fk = (
  columns: readonly string[],
  referencedTable: TableName,
  referencedColumns: readonly string[],
): ForeignKeyDescriptor => ({
  columns,
  referencedTable,
  referencedColumns,
  onUpdate: "NO ACTION",
  onDelete: "NO ACTION",
  match: "NONE",
});

export const REVIEWED_THEME_CHAIN_V3_SCHEMA: Readonly<Record<TableName, TableDescriptor>> = Object.freeze({
  reviewed_theme_dataset: {
    columns: ["dataset_id", "dataset_code", "title"],
    nullableColumns: [],
    primaryKey: ["dataset_id"],
    unique: [["dataset_code"]],
    foreignKeys: [],
    withoutRowid: false,
    createSqlSha256: "5a69881875556d254ab5079c84104404e42857bb2fa758ed5eafc9a8d4ae968b",
  },
  reviewed_theme_revision: {
    columns: [
      "revision_id", "dataset_id", "revision_number", "parent_revision_id", "supersedes_revision_id",
      "publication_status", "source_lock_status", "source_file_name", "source_file_hash", "importer_version",
      "content_hash", "change_summary", "created_at", "source_provider",
    ],
    nullableColumns: ["parent_revision_id", "supersedes_revision_id", "change_summary"],
    primaryKey: ["revision_id"],
    unique: [["revision_id", "dataset_id"], ["dataset_id", "revision_number"]],
    foreignKeys: [
      fk(["dataset_id"], "reviewed_theme_dataset", ["dataset_id"]),
      fk(["parent_revision_id", "dataset_id"], "reviewed_theme_revision", ["revision_id", "dataset_id"]),
      fk(["supersedes_revision_id", "dataset_id"], "reviewed_theme_revision", ["revision_id", "dataset_id"]),
    ],
    withoutRowid: false,
    createSqlSha256: "ade5c415b7fc938005f3959ee40d8f839d7f40c45f14d733148b4cf4242f9626",
  },
  reviewed_theme_member: {
    columns: [
      "member_id", "revision_id", "member_key", "work_code", "book_code", "book_label",
      "start_chapter", "end_chapter", "canonical_order",
    ],
    nullableColumns: ["work_code"],
    primaryKey: ["member_id"],
    unique: [["revision_id", "member_key"], ["revision_id", "canonical_order"]],
    foreignKeys: [fk(["revision_id"], "reviewed_theme_revision", ["revision_id"])],
    withoutRowid: false,
    createSqlSha256: "6c58e6711bff3b239bc7a9793b0586d827355701d7ff88ddf663658801275801",
  },
  reviewed_theme_chapter: {
    columns: [
      "chapter_theme_id", "revision_id", "sequence_no", "theme_name", "theme_short_label", "common_question",
      "compact_question", "boundary_counterevidence", "research_status", "research_confidence",
      "research_provenance_json", "display_order", "source_sheet", "source_row",
    ],
    nullableColumns: [
      "compact_question", "boundary_counterevidence", "research_confidence", "research_provenance_json",
    ],
    primaryKey: ["chapter_theme_id"],
    unique: [["revision_id", "sequence_no"], ["revision_id", "display_order"]],
    foreignKeys: [fk(["revision_id"], "reviewed_theme_revision", ["revision_id"])],
    withoutRowid: false,
    createSqlSha256: "9560e69589ae4423e5c60c5d0522d8cedcefc8d820fd7dbac3c3086b03d4ebdc",
  },
  reviewed_theme_chapter_member: {
    columns: ["chapter_member_id", "chapter_theme_id", "member_id", "chapter_number", "summary", "action_chain"],
    nullableColumns: ["action_chain"],
    primaryKey: ["chapter_member_id"],
    unique: [["chapter_theme_id", "member_id"]],
    foreignKeys: [
      fk(["chapter_theme_id"], "reviewed_theme_chapter", ["chapter_theme_id"]),
      fk(["member_id"], "reviewed_theme_member", ["member_id"]),
    ],
    withoutRowid: false,
    createSqlSha256: "2753d01db41ad35919f61fe9a3faf54d4a96e1f3b61f5d1f6d839f41d6d2400d",
  },
  reviewed_theme_step: {
    columns: [
      "theme_step_id", "chapter_theme_id", "row_type", "source_row_type", "step_no", "focus", "correspondence",
      "strength_code", "strength_label", "evidence_strength", "support_assessment", "research_provenance_json",
      "anomaly", "interpretation", "display_order", "source_sheet", "source_row",
    ],
    nullableColumns: [
      "step_no", "correspondence", "strength_code", "strength_label", "evidence_strength",
      "support_assessment", "research_provenance_json", "anomaly", "interpretation", "source_row",
    ],
    primaryKey: ["theme_step_id"],
    unique: [["chapter_theme_id", "display_order"]],
    foreignKeys: [fk(["chapter_theme_id"], "reviewed_theme_chapter", ["chapter_theme_id"])],
    withoutRowid: false,
    createSqlSha256: "c84c25a31873aeddc951752b849daf3bb07ffabd8f99eaa0fd60dd529c537b67",
  },
  reviewed_theme_step_member: {
    columns: ["step_member_id", "theme_step_id", "member_id", "source_reference", "observation", "reference_kind"],
    nullableColumns: ["source_reference", "observation"],
    primaryKey: ["step_member_id"],
    unique: [["theme_step_id", "member_id"]],
    foreignKeys: [
      fk(["theme_step_id"], "reviewed_theme_step", ["theme_step_id"]),
      fk(["member_id"], "reviewed_theme_member", ["member_id"]),
    ],
    withoutRowid: false,
    createSqlSha256: "6c0e80704b7f8ff3fc2406f2a6fb7cbe9a42294ca813e5db0f515d25f29ce2f9",
  },
  reviewed_theme_anchor: {
    columns: [
      "anchor_id", "step_member_id", "anchor_order", "work_code", "book_code", "start_chapter", "start_verse",
      "end_chapter", "end_verse", "source_reference",
    ],
    nullableColumns: ["work_code", "start_verse", "end_verse"],
    primaryKey: ["anchor_id"],
    unique: [["step_member_id", "anchor_order"]],
    foreignKeys: [fk(["step_member_id"], "reviewed_theme_step_member", ["step_member_id"])],
    withoutRowid: false,
    createSqlSha256: "f3df2633ae7a632986910229d8abf0abd26c577d4a76ab294e5344f7d9f132c2",
  },
  reviewed_theme_transition: {
    columns: [
      "transition_id", "revision_id", "from_chapter_theme_id", "to_chapter_theme_id", "transition_label",
      "explanation", "strength_label",
    ],
    nullableColumns: ["explanation", "strength_label"],
    primaryKey: ["transition_id"],
    unique: [["revision_id", "from_chapter_theme_id", "to_chapter_theme_id"]],
    foreignKeys: [
      fk(["revision_id"], "reviewed_theme_revision", ["revision_id"]),
      fk(["from_chapter_theme_id"], "reviewed_theme_chapter", ["chapter_theme_id"]),
      fk(["to_chapter_theme_id"], "reviewed_theme_chapter", ["chapter_theme_id"]),
    ],
    withoutRowid: false,
    createSqlSha256: "8471a00d928142aa92aa7fb45a39bceb683374a3d4d4b17f24a83af988388b77",
  },
  reviewed_theme_note: {
    columns: ["note_id", "revision_id", "chapter_theme_id", "note_type", "title", "content", "display_order"],
    nullableColumns: ["chapter_theme_id"],
    primaryKey: ["note_id"],
    unique: [],
    foreignKeys: [
      fk(["revision_id"], "reviewed_theme_revision", ["revision_id"]),
      fk(["chapter_theme_id"], "reviewed_theme_chapter", ["chapter_theme_id"]),
    ],
    withoutRowid: false,
    createSqlSha256: "09171be7e96e53bc84c7094f4409777cee1d2b359aa7ce1ddf1b4cdc2fc3a827",
  },
  reviewed_theme_normalization_source: {
    columns: [
      "normalization_source_id", "candidate_format_version", "converter_version", "source_sqlite_sha256",
      "source_manifest_sha256", "source_dataset_id", "source_current_revision_id", "source_content_hash",
      "source_importer_version", "source_provider", "legacy_profile_id", "candidate_id", "source_asset_identity",
      "source_revision_identity", "normalization_of_json",
    ],
    nullableColumns: [],
    primaryKey: ["normalization_source_id"],
    unique: [],
    foreignKeys: [],
    withoutRowid: false,
    createSqlSha256: "db05a3a65e99163bd211c7c383460b0b3e6c7dce3099f0d2b82975ce7f8c123d",
  },
  reviewed_theme_normalization_profile: {
    columns: [
      "legacy_profile_id", "description", "source_sqlite_sha256", "source_manifest_sha256",
      "source_schema_fingerprint_sha256", "source_provider_default", "identity_state", "navigation_capability",
      "absent_columns_json",
    ],
    nullableColumns: ["source_provider_default"],
    primaryKey: ["legacy_profile_id"],
    unique: [],
    foreignKeys: [],
    withoutRowid: false,
    createSqlSha256: "8640d3a2699eec5302335154f33efd01920990b8bcde6a88d6796d8e70743d06",
  },
  reviewed_theme_field_state: {
    columns: [
      "source_table", "source_record_id", "field_name", "state", "original_value_json", "legacy_profile_id",
      "source_sqlite_sha256",
    ],
    nullableColumns: ["original_value_json"],
    primaryKey: ["source_table", "source_record_id", "field_name"],
    unique: [],
    foreignKeys: [],
    withoutRowid: true,
    createSqlSha256: "9b418bb38bfc67d64f5b06de4822cd82e553e37b690f3d149f7cdb163600a690",
  },
  reviewed_theme_identity_state: {
    columns: [
      "source_table", "source_record_id", "original_work_token", "resolved_work", "identity_state", "book_code",
      "navigation_capability", "legacy_profile_id", "source_sqlite_sha256",
    ],
    nullableColumns: ["original_work_token", "resolved_work"],
    primaryKey: ["source_table", "source_record_id"],
    unique: [],
    foreignKeys: [],
    withoutRowid: true,
    createSqlSha256: "a345d4c79402ec18e444201fb62d995f58393241204f85824c3fdf4b8ea74245",
  },
});

export const REVIEWED_THEME_CHAIN_V3_SCHEMA_TABLES = Object.freeze([
  ...REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES,
  ...REVIEWED_THEME_CHAIN_V3_METADATA_TABLES,
]);

export type { ForeignKeyDescriptor, TableDescriptor, TableName };
