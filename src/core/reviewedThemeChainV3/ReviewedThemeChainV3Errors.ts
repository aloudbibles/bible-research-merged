export type ReviewedThemeChainV3ErrorCode =
  | "V3_MANIFEST_INVALID"
  | "V3_PROFILE_REQUIRED"
  | "V3_PROFILE_UNSUPPORTED"
  | "V3_CANDIDATE_IDENTITY_MISMATCH"
  | "V3_MANIFEST_HASH_MISMATCH"
  | "V3_DATABASE_HASH_MISMATCH"
  | "V3_APPLICATION_ID_MISMATCH"
  | "V3_USER_VERSION_MISMATCH"
  | "V3_INTEGRITY_CHECK_FAILED"
  | "V3_FOREIGN_KEY_CHECK_FAILED"
  | "V3_SCHEMA_TABLE_SET_MISMATCH"
  | "V3_SCHEMA_COLUMN_MISMATCH"
  | "V3_SCHEMA_DEFINITION_MISMATCH"
  | "V3_SCHEMA_INDEX_MISMATCH"
  | "V3_SCHEMA_FOREIGN_KEY_MISMATCH"
  | "V3_SCHEMA_UNEXPECTED_OBJECT"
  | "V3_FIELD_STATE_INVALID"
  | "V3_IDENTITY_STATE_INVALID"
  | "V3_DATA_INVALID"
  | "V3_DATASET_NOT_FOUND"
  | "V3_REVISION_NOT_FOUND"
  | "V3_CHAPTER_NOT_FOUND"
  | "V3_READER_DISPOSED";

export class ReviewedThemeChainV3Error extends Error {
  readonly code: ReviewedThemeChainV3ErrorCode;
  readonly cause?: unknown;

  constructor(code: ReviewedThemeChainV3ErrorCode, message: string, options?: { readonly cause?: unknown }) {
    super(message);
    this.name = "ReviewedThemeChainV3Error";
    this.code = code;
    this.cause = options?.cause;
  }
}
