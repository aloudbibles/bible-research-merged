import type { SqlJsStatic } from "sql.js";
import type { FutureThemeChainInputV1 } from "../../core/futureThemeChain/FutureThemeChainInputV1.js";
import type {
  FutureThemeChainProductManifestV1,
  FutureThemeChainPublicationReceiptV1,
} from "../../core/futureThemeChainPublicationReceipt/FutureThemeChainPublicationReceiptV1.js";
import type { FutureThemeChainReaderRequest } from "../../application/futureThemeChainReader/FutureThemeChainReaderTypes.js";
import type { FutureThemeChainSnapshotReceipt } from "../../application/futureThemeChainReader/FutureThemeChainReaderTypes.js";

export interface FutureThemeChainSyntheticProductPackage {
  readonly manifestBytes: Uint8Array;
  readonly sqliteBytes: Uint8Array;
  readonly manifest: FutureThemeChainProductManifestV1;
  readonly receipt: FutureThemeChainPublicationReceiptV1;
  readonly payload: FutureThemeChainInputV1;
}

export interface FutureThemeChainProductBuildOptions {
  readonly publicationId: string;
  readonly sourceIdentity: string;
  readonly receiptId?: string;
  readonly publishedAt?: string;
  readonly failTableName?: string;
}

export type FutureThemeChainProductBuildFailureCode =
  | "INVALID_INPUT"
  | "RECEIPT_VALIDATION_FAILED"
  | "BUSINESS_TABLE_WRITE_FAILURE"
  | "SQLITE_BUILD_FAILURE";

export interface FutureThemeChainProductBuildFailure {
  readonly status: "BUILD_FAILURE";
  readonly code: FutureThemeChainProductBuildFailureCode;
  readonly message: string;
  readonly tableName?: string;
}

export type FutureThemeChainProductBuildResult =
  | { readonly status: "BUILT"; readonly package: FutureThemeChainSyntheticProductPackage }
  | FutureThemeChainProductBuildFailure;

export type FutureThemeChainProductVerificationStatus =
  | "SNAPSHOT"
  | "INVALID_REQUEST"
  | "NOT_FOUND"
  | "INVALID_MANIFEST"
  | "HASH_MISMATCH"
  | "BYTE_LENGTH_MISMATCH"
  | "SCHEMA_MISMATCH"
  | "IDENTITY_CONFLICT"
  | "CORRUPT_SNAPSHOT"
  | "SOURCE_UNAVAILABLE"
  | "MANUAL_INTERVENTION";

export interface FutureThemeChainProductVerificationFailure {
  readonly status: Exclude<FutureThemeChainProductVerificationStatus, "SNAPSHOT">;
  readonly code: Exclude<FutureThemeChainProductVerificationStatus, "SNAPSHOT">;
  readonly message: string;
}

export interface FutureThemeChainProductVerificationSuccess {
  readonly status: "SNAPSHOT";
  readonly snapshot: FutureThemeChainSnapshotReceipt;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly manifestByteLength: number;
  readonly sqliteByteLength: number;
  readonly readBack: FutureThemeChainInputV1;
  readonly receipt: FutureThemeChainPublicationReceiptV1;
  readonly trustClass: "SYNTHETIC_RECEIPT_VALID";
}

export type FutureThemeChainProductVerificationResult =
  | FutureThemeChainProductVerificationSuccess
  | FutureThemeChainProductVerificationFailure;

export interface FutureThemeChainProductSnapshotProviderOptions {
  readonly package: FutureThemeChainSyntheticProductPackage;
  readonly initializeSqlJs: () => Promise<SqlJsStatic>;
}
