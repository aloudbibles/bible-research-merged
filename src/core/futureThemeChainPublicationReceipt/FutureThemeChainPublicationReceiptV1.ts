import type { FutureThemeChainFormulaCode } from "../futureThemeChain/FutureThemeChainInputV1.js";

export const FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_FORMAT_V1 =
  "BRMFutureThemeChainPublicationReceipt";
export const FUTURE_THEME_CHAIN_PUBLICATION_RECEIPT_VERSION_V1 = 1;
export const FUTURE_THEME_CHAIN_SYNTHETIC_ISSUER_IDENTITY =
  "SYNTHETIC_ONLY";
export const FUTURE_THEME_CHAIN_SYNTHETIC_EVIDENCE_METHOD_V1 =
  "ISOLATED_SQLJS_REOPEN_VERIFIED_V1";

export interface FutureThemeChainProductManifestV1 {
  readonly manifestFormat: "BRMFutureThemeChainProductManifest";
  readonly manifestVersion: 1;
  readonly publicationId: string;
  readonly formulaId: "formula-translation-n-plus-644" | "formula-translation-n-plus-737";
  readonly datasetId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly sourceIdentity: string;
  readonly preparedContentSha256: string;
  readonly sqliteSha256: string;
  readonly sqliteByteLength: number;
  readonly schemaVersion: 1;
  readonly applicationId: number;
  readonly userVersion: 1;
  readonly publicationStatus: "PUBLISHED";
  readonly publishedAt: string;
}

export interface FutureThemeChainPublicationReceiptV1 {
  readonly receiptFormat: "BRMFutureThemeChainPublicationReceipt";
  readonly receiptVersion: 1;
  readonly receiptId: string;
  readonly issuerIdentity: "SYNTHETIC_ONLY";
  readonly publicationId: string;
  readonly formulaId: "formula-translation-n-plus-644" | "formula-translation-n-plus-737";
  readonly datasetId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly sourceIdentity: string;
  readonly preparedContentSha256: string;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly manifestByteLength: number;
  readonly sqliteByteLength: number;
  readonly schemaVersion: 1;
  readonly applicationId: number;
  readonly userVersion: 1;
  readonly publicationStatus: "PUBLISHED";
  readonly publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1";
  readonly publishedAt: string;
  readonly formulaExpression?: FutureThemeChainFormulaCode;
}

export type FutureThemeChainPublicationReceiptErrorCode =
  | "RECEIPT_FORMAT_INVALID"
  | "RECEIPT_VERSION_INVALID"
  | "RECEIPT_IDENTITY_INVALID"
  | "ISSUER_NOT_SYNTHETIC"
  | "FORMULA_MISMATCH"
  | "DATASET_MISMATCH"
  | "REVISION_MISMATCH"
  | "PUBLICATION_MISMATCH"
  | "SOURCE_MISMATCH"
  | "HASH_MISMATCH"
  | "BYTE_LENGTH_MISMATCH"
  | "SCHEMA_MISMATCH"
  | "PUBLICATION_STATUS_INVALID"
  | "EVIDENCE_METHOD_INVALID";

export interface FutureThemeChainPublicationReceiptIssue {
  readonly code: FutureThemeChainPublicationReceiptErrorCode;
  readonly message: string;
  readonly path: string;
}

export type FutureThemeChainPublicationReceiptValidationResult =
  | { readonly valid: true; readonly issues: readonly [] }
  | { readonly valid: false; readonly issues: readonly FutureThemeChainPublicationReceiptIssue[] };
