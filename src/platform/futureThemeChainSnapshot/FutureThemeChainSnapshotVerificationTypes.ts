import type { SqlJsStatic } from "sql.js";
import type {
  FutureThemeChainReaderRequest,
  FutureThemeChainSnapshotReceipt,
} from "../../application/futureThemeChainReader/FutureThemeChainReaderTypes.js";
import type { FutureThemeChainInputV1 } from "../../core/futureThemeChain/FutureThemeChainInputV1.js";
import type { FutureThemeChainPublicationManifestV1 } from "../../core/futureThemeChainPublication/FutureThemeChainPublicationV1.js";

export type FutureThemeChainSyntheticVerificationStatus =
  | "SNAPSHOT"
  | "INVALID_REQUEST"
  | "NOT_FOUND"
  | "INVALID_MANIFEST"
  | "HASH_MISMATCH"
  | "SCHEMA_MISMATCH"
  | "IDENTITY_CONFLICT"
  | "CORRUPT_SNAPSHOT"
  | "SOURCE_UNAVAILABLE"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION";

export interface FutureThemeChainSyntheticTrustedReceipt {
  readonly formulaId: "formula-translation-n-plus-644" | "formula-translation-n-plus-737";
  readonly datasetId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly publicationId: string;
  readonly sourceIdentity: string;
  readonly schemaVersion: number;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly manifestByteLength: number;
  readonly sqliteByteLength: number;
}

export interface FutureThemeChainSyntheticPackage {
  readonly manifestBytes: Uint8Array;
  readonly sqliteBytes: Uint8Array;
  readonly manifest: FutureThemeChainPublicationManifestV1;
  readonly payload: FutureThemeChainInputV1;
  readonly trustedReceipt: FutureThemeChainSyntheticTrustedReceipt;
}

export interface FutureThemeChainSyntheticVerificationSuccess {
  readonly status: "SNAPSHOT";
  readonly snapshot: FutureThemeChainSnapshotReceipt;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly manifestByteLength: number;
  readonly sqliteByteLength: number;
  readonly readBack: FutureThemeChainInputV1;
  readonly trustClass: "SYNTHETIC_BYTE_VERIFIED";
}

export interface FutureThemeChainSyntheticVerificationFailure {
  readonly status: Exclude<FutureThemeChainSyntheticVerificationStatus, "SNAPSHOT">;
  readonly code: Exclude<FutureThemeChainSyntheticVerificationStatus, "SNAPSHOT">;
  readonly message: string;
}

export type FutureThemeChainSyntheticVerificationResult =
  | FutureThemeChainSyntheticVerificationSuccess
  | FutureThemeChainSyntheticVerificationFailure;

export interface FutureThemeChainSnapshotVerificationProviderOptions {
  readonly package: FutureThemeChainSyntheticPackage;
  readonly initializeSqlJs: () => Promise<SqlJsStatic>;
}
