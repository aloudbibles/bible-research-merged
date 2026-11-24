export type ReviewedThemeChainErrorCode =
  | "THEME_CHAIN_MANIFEST_INVALID"
  | "THEME_CHAIN_ASSET_HASH_MISMATCH"
  | "THEME_CHAIN_APPLICATION_ID_MISMATCH"
  | "THEME_CHAIN_USER_VERSION_MISMATCH"
  | "THEME_CHAIN_INTEGRITY_CHECK_FAILED"
  | "THEME_CHAIN_FOREIGN_KEY_CHECK_FAILED"
  | "THEME_CHAIN_CURRENT_REVISION_MISSING"
  | "THEME_CHAIN_CURRENT_REVISION_NOT_PUBLISHED"
  | "THEME_CHAIN_REVISION_MANIFEST_MISMATCH"
  | "THEME_CHAIN_SOURCE_PROVIDER_MISMATCH"
  | "THEME_CHAIN_DATASET_MISSING"
  | "THEME_CHAIN_MEMBER_REFERENCE_INVALID"
  | "THEME_CHAIN_CROSS_REVISION_REFERENCE"
  | "THEME_CHAIN_DUPLICATE_SEQUENCE"
  | "THEME_CHAIN_DUPLICATE_CANONICAL_ORDER";

export class ReviewedThemeChainError extends Error {
  readonly code: ReviewedThemeChainErrorCode;
  readonly cause?: unknown;

  constructor(code: ReviewedThemeChainErrorCode, message: string, options?: { readonly cause?: unknown }) {
    super(message);
    this.name = "ReviewedThemeChainError";
    this.code = code;
    this.cause = options?.cause;
  }
}

