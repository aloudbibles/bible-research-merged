export const REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES = [
  "reviewed_theme_dataset",
  "reviewed_theme_revision",
  "reviewed_theme_member",
  "reviewed_theme_chapter",
  "reviewed_theme_chapter_member",
  "reviewed_theme_step",
  "reviewed_theme_step_member",
  "reviewed_theme_anchor",
  "reviewed_theme_transition",
  "reviewed_theme_note",
] as const;

export const REVIEWED_THEME_CHAIN_V3_METADATA_TABLES = [
  "reviewed_theme_normalization_source",
  "reviewed_theme_normalization_profile",
  "reviewed_theme_field_state",
  "reviewed_theme_identity_state",
] as const;

export const REVIEWED_THEME_CHAIN_V3_FIELD_STATES = [
  "PRESENT_VALUE",
  "COLUMN_ABSENT",
  "NULL_VALUE",
  "EMPTY_STRING",
  "EXPLICIT_UNCLASSIFIED",
  "NOT_APPLICABLE",
  "UNKNOWN_LEGACY",
  "INVALID_SOURCE_VALUE",
] as const;

export type ReviewedThemeChainV3BusinessTable = typeof REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES[number];
export type ReviewedThemeChainV3MetadataTable = typeof REVIEWED_THEME_CHAIN_V3_METADATA_TABLES[number];
export type ReviewedThemeChainV3FieldStateKind = typeof REVIEWED_THEME_CHAIN_V3_FIELD_STATES[number];
export type ReviewedThemeChainV3ProfileId = "MARK_2KINGS_LEGACY_V2" | "LUKE_1SAMUEL_V2";
export type ReviewedThemeChainV3SqliteValue = string | number | null;

export interface ReviewedThemeChainV3CandidateProfile {
  readonly profileId: ReviewedThemeChainV3ProfileId;
  readonly candidateId: string;
  readonly candidateSqliteSha256: string;
  readonly candidateManifestSha256: string;
  readonly sourceSqliteSha256: string;
  readonly sourceManifestSha256: string;
  readonly schemaFingerprintSha256: string;
  readonly datasetId: string;
  readonly datasetCode: string;
  readonly currentRevisionId: string;
  readonly sourceContentHash: string;
  readonly sourceImporterVersion: string;
  readonly sourceProvider: string;
  readonly sourceAssetId: string;
  readonly sourceRevisionIdentity: string;
  readonly converterVersion: "BRM_M1_R2_REVIEWED_NORMALIZER_V1";
  readonly originalWorkTokens: readonly string[];
  readonly bookCodes: readonly string[];
  readonly resolvedWork: "CUVS" | null;
  readonly identityState: "UNKNOWN_LEGACY" | "VERIFIED";
  readonly navigationCapability: "UNSUPPORTED_UNKNOWN_WORK" | "SUPPORTED_BY_IDENTITY";
  readonly absentColumns: readonly string[];
  readonly businessRecordCounts: Readonly<Record<ReviewedThemeChainV3BusinessTable, number>>;
  readonly fieldStateCounts: Readonly<Partial<Record<ReviewedThemeChainV3FieldStateKind, number>>>;
  readonly identityRecordCount: number;
}

export const REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES: Readonly<
  Record<ReviewedThemeChainV3ProfileId, ReviewedThemeChainV3CandidateProfile>
> = Object.freeze({
  MARK_2KINGS_LEGACY_V2: Object.freeze({
    profileId: "MARK_2KINGS_LEGACY_V2",
    candidateId: "m1-r2:MARK_2KINGS_LEGACY_V2:3ae3b3f39a3b0ee54fcbe2d86c30203a78d299a60f4e39dc3254c22f3697b0ed",
    candidateSqliteSha256: "c222bb400b6d76dfbb478e8882a2ab230dfb5116e3b717a2c980e0aee77f49bb",
    candidateManifestSha256: "7597f7af6356116a643982e1cd81398ecef3f97be177077146547d580668052c",
    sourceSqliteSha256: "19fa3720e5f8f1a136f1ae01098c809143e26df83a780fdedddde2710f0465e6",
    sourceManifestSha256: "e4232dbdc2f69942fa7e5139df5f897ef35889ba876cb5688e19eadd690dd571",
    schemaFingerprintSha256: "2cbe7d5e81561f2db62c6404b90cde5794dc6915b10a083eeb2bf97f7affe701",
    datasetId: "dataset:mark-2kings-1-16",
    datasetCode: "MARK_2KINGS_01_16",
    currentRevisionId: "revision:mark-2kings-1-16:3",
    sourceContentHash: "0821d7f5f5cdb76521c0cb6638c1253171d9a1545d7c77a3de7682d095e434af",
    sourceImporterVersion: "BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3",
    sourceProvider: "AloudBibles",
    sourceAssetId: "reviewed-theme-chain:dataset:mark-2kings-1-16:19fa3720e5f8f1a136f1ae01098c809143e26df83a780fdedddde2710f0465e6",
    sourceRevisionIdentity: "dataset:mark-2kings-1-16:revision:mark-2kings-1-16:3",
    converterVersion: "BRM_M1_R2_REVIEWED_NORMALIZER_V1",
    originalWorkTokens: Object.freeze(["Mark", "2Kgs"]),
    bookCodes: Object.freeze(["Mark", "2Kgs"]),
    resolvedWork: null,
    identityState: "UNKNOWN_LEGACY",
    navigationCapability: "UNSUPPORTED_UNKNOWN_WORK",
    absentColumns: Object.freeze([
      "reviewed_theme_chapter.research_confidence",
      "reviewed_theme_chapter.research_provenance_json",
      "reviewed_theme_step.evidence_strength",
      "reviewed_theme_step.support_assessment",
      "reviewed_theme_step.research_provenance_json",
    ]),
    businessRecordCounts: Object.freeze({
      reviewed_theme_dataset: 1,
      reviewed_theme_revision: 3,
      reviewed_theme_member: 6,
      reviewed_theme_chapter: 48,
      reviewed_theme_chapter_member: 96,
      reviewed_theme_step: 504,
      reviewed_theme_step_member: 1008,
      reviewed_theme_anchor: 928,
      reviewed_theme_transition: 45,
      reviewed_theme_note: 139,
    }),
    fieldStateCounts: Object.freeze({
      COLUMN_ABSENT: 1608,
      PRESENT_VALUE: 504,
    }),
    identityRecordCount: 934,
  }),
  LUKE_1SAMUEL_V2: Object.freeze({
    profileId: "LUKE_1SAMUEL_V2",
    candidateId: "m1-r2:LUKE_1SAMUEL_V2:c5ca5f492c589cfc1be0cc6f0c0272b2557e723b1084ff6b1b0c8158b74405c5",
    candidateSqliteSha256: "b9d554392eda8584ab072a6f4df52d65492cad47542c3a5b747abe779c88c18f",
    candidateManifestSha256: "d2700be2925fcb22b6bc170371c48efa529a42cbac77f9f8f464956ccce2a7fb",
    sourceSqliteSha256: "cd2493fcb55de754bf8a999dde5b12e699d6b122ce13cf80f6b52f1558b285f1",
    sourceManifestSha256: "6259bcc66f1d1330bf4a8b3318a5ec37cdf6876e08cd6a80f6dffa5794debe01",
    schemaFingerprintSha256: "98242921d0528ef2fca3ef3ee922f40038b3aebd46e942fed6270f3d02277aa4",
    datasetId: "dataset:luke-1samuel-1-21",
    datasetCode: "LUKE_1SAMUEL_01_21",
    currentRevisionId: "revision:luke-1samuel-1-21:1",
    sourceContentHash: "9df46d9811bdba9313894fc770570d9b31263508727288948c03df8cce9c31fc",
    sourceImporterVersion: "BRM_REVIEWED_THEME_CHAIN_JSON_IMPORTER_V1",
    sourceProvider: "AloudBibles",
    sourceAssetId: "reviewed-theme-chain:dataset:luke-1samuel-1-21:cd2493fcb55de754bf8a999dde5b12e699d6b122ce13cf80f6b52f1558b285f1",
    sourceRevisionIdentity: "dataset:luke-1samuel-1-21:revision:luke-1samuel-1-21:1",
    converterVersion: "BRM_M1_R2_REVIEWED_NORMALIZER_V1",
    originalWorkTokens: Object.freeze(["CUVS"]),
    bookCodes: Object.freeze(["Luke", "1Sam"]),
    resolvedWork: "CUVS",
    identityState: "VERIFIED",
    navigationCapability: "SUPPORTED_BY_IDENTITY",
    absentColumns: Object.freeze([]),
    businessRecordCounts: Object.freeze({
      reviewed_theme_dataset: 1,
      reviewed_theme_revision: 1,
      reviewed_theme_member: 2,
      reviewed_theme_chapter: 21,
      reviewed_theme_chapter_member: 42,
      reviewed_theme_step: 149,
      reviewed_theme_step_member: 298,
      reviewed_theme_anchor: 301,
      reviewed_theme_transition: 20,
      reviewed_theme_note: 24,
    }),
    fieldStateCounts: Object.freeze({
      EXPLICIT_UNCLASSIFIED: 84,
      NULL_VALUE: 245,
      PRESENT_VALUE: 309,
    }),
    identityRecordCount: 303,
  }),
});

interface ReviewedThemeChainV3FieldStateBase {
  readonly sourceTable: "reviewed_theme_chapter" | "reviewed_theme_step";
  readonly sourceRecordId: string;
  readonly fieldName: string;
  readonly legacyProfileId: ReviewedThemeChainV3ProfileId;
  readonly sourceSqliteSha256: string;
}

export type ReviewedThemeChainV3FieldState =
  | (ReviewedThemeChainV3FieldStateBase & {
      readonly state: "COLUMN_ABSENT";
      readonly originalValueJson: null;
    })
  | (ReviewedThemeChainV3FieldStateBase & {
      readonly state: "NULL_VALUE";
      readonly originalValueJson: "null";
    })
  | (ReviewedThemeChainV3FieldStateBase & {
      readonly state: "EMPTY_STRING";
      readonly originalValueJson: '""';
    })
  | (ReviewedThemeChainV3FieldStateBase & {
      readonly state: "EXPLICIT_UNCLASSIFIED";
      readonly originalValueJson: '"UNCLASSIFIED"';
    })
  | (ReviewedThemeChainV3FieldStateBase & {
      readonly state: "PRESENT_VALUE" | "NOT_APPLICABLE" | "UNKNOWN_LEGACY" | "INVALID_SOURCE_VALUE";
      readonly originalValueJson: string;
    });

interface ReviewedThemeChainV3IdentityBase {
  readonly sourceTable: "reviewed_theme_member" | "reviewed_theme_anchor";
  readonly sourceRecordId: string;
  readonly sourceSqliteSha256: string;
}

export interface ReviewedThemeChainV3UnknownLegacyIdentity extends ReviewedThemeChainV3IdentityBase {
  readonly profileId: "MARK_2KINGS_LEGACY_V2";
  readonly originalWorkToken: "Mark" | "2Kgs";
  readonly resolvedWork: null;
  readonly identityState: "UNKNOWN_LEGACY";
  readonly bookCode: "Mark" | "2Kgs";
  readonly navigationCapability: "UNSUPPORTED_UNKNOWN_WORK";
}

export interface ReviewedThemeChainV3VerifiedCuvsIdentity extends ReviewedThemeChainV3IdentityBase {
  readonly profileId: "LUKE_1SAMUEL_V2";
  readonly originalWorkToken: "CUVS";
  readonly resolvedWork: "CUVS";
  readonly identityState: "VERIFIED";
  readonly bookCode: "Luke" | "1Sam";
  readonly navigationCapability: "SUPPORTED_BY_IDENTITY";
}

export type ReviewedThemeChainV3ScriptureIdentity =
  | ReviewedThemeChainV3UnknownLegacyIdentity
  | ReviewedThemeChainV3VerifiedCuvsIdentity;

export interface ReviewedThemeChainV3BusinessRecord {
  readonly table: ReviewedThemeChainV3BusinessTable;
  readonly recordId: string;
  readonly fields: Readonly<Record<string, ReviewedThemeChainV3SqliteValue>>;
}

export interface ReviewedThemeChainV3NormalizationSource {
  readonly normalization_source_id: string;
  readonly candidate_format_version: string;
  readonly converter_version: string;
  readonly source_sqlite_sha256: string;
  readonly source_manifest_sha256: string;
  readonly source_dataset_id: string;
  readonly source_current_revision_id: string;
  readonly source_content_hash: string;
  readonly source_importer_version: string;
  readonly source_provider: string;
  readonly legacy_profile_id: ReviewedThemeChainV3ProfileId;
  readonly candidate_id: string;
  readonly source_asset_identity: string;
  readonly source_revision_identity: string;
  readonly normalization_of_json: string;
}

export interface ReviewedThemeChainV3NormalizationProfile {
  readonly legacy_profile_id: ReviewedThemeChainV3ProfileId;
  readonly description: string;
  readonly source_sqlite_sha256: string;
  readonly source_manifest_sha256: string;
  readonly source_schema_fingerprint_sha256: string;
  readonly source_provider_default: string | null;
  readonly identity_state: "UNKNOWN_LEGACY" | "VERIFIED";
  readonly navigation_capability: "UNSUPPORTED_UNKNOWN_WORK" | "SUPPORTED_BY_IDENTITY";
  readonly absent_columns_json: string;
}

export interface ReviewedThemeChainV3Snapshot {
  readonly format: "BRM_REVIEWED_THEME_CHAIN_NORMALIZED_V3";
  readonly candidate: ReviewedThemeChainV3CandidateProfile;
  readonly businessRecords: Readonly<
    Record<ReviewedThemeChainV3BusinessTable, readonly ReviewedThemeChainV3BusinessRecord[]>
  >;
  readonly normalizationSource: ReviewedThemeChainV3NormalizationSource;
  readonly normalizationProfile: ReviewedThemeChainV3NormalizationProfile;
  readonly fieldStates: readonly ReviewedThemeChainV3FieldState[];
  readonly scriptureIdentities: readonly ReviewedThemeChainV3ScriptureIdentity[];
}

export interface ReviewedThemeChainV3Overview {
  readonly dataset: ReviewedThemeChainV3BusinessRecord;
  readonly revisions: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly members: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly chapters: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly fieldStates: readonly ReviewedThemeChainV3FieldState[];
  readonly scriptureIdentities: readonly ReviewedThemeChainV3ScriptureIdentity[];
}

export interface ReviewedThemeChainV3Chapter {
  readonly chapter: ReviewedThemeChainV3BusinessRecord;
  readonly chapterMembers: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly steps: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly stepMembers: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly anchors: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly transitions: readonly ReviewedThemeChainV3BusinessRecord[];
  readonly fieldStates: readonly ReviewedThemeChainV3FieldState[];
  readonly scriptureIdentities: readonly ReviewedThemeChainV3ScriptureIdentity[];
}

export interface ReviewedThemeChainV3ReaderContract {
  listDatasets(): readonly ReviewedThemeChainV3BusinessRecord[];
  loadOverview(datasetId: string): ReviewedThemeChainV3Overview;
  loadChapter(datasetId: string, revisionId: string, chapterThemeId: string): ReviewedThemeChainV3Chapter;
  listNotes(datasetId: string, revisionId: string, chapterThemeId?: string): readonly ReviewedThemeChainV3BusinessRecord[];
  read(): ReviewedThemeChainV3Snapshot;
  dispose(): void;
}
