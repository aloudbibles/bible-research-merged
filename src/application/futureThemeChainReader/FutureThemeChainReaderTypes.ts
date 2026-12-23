import type { ThemeChainPresentationModel } from "../themeChainPresentation/ThemeChainPresentationModel.js";
import type { FutureThemeChainPublicationManifestV1 } from "../../core/futureThemeChainPublication/FutureThemeChainPublicationV1.js";
import type { FutureThemeChainInputV1 } from "../../core/futureThemeChain/FutureThemeChainInputV1.js";

export type FutureThemeChainReaderFormulaId =
  | "formula-translation-n-plus-644"
  | "formula-translation-n-plus-737";

export interface FutureThemeChainReaderRequest {
  readonly kind: "EXACT_REVISION";
  readonly formulaId: FutureThemeChainReaderFormulaId;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly publicationId: string;
}

export type FutureThemeChainSnapshotSourceClass =
  | "TEST_SYNTHETIC"
  | "PUBLISHED_RECEIPT";

export interface FutureThemeChainSnapshotIdentity {
  readonly formulaId: FutureThemeChainReaderFormulaId;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly publicationId: string;
  readonly sourceIdentity: string;
  readonly schemaVersion: number;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly publicationStatus: "PUBLISHED";
}

export interface FutureThemeChainSnapshotReceipt {
  readonly sourceClass: FutureThemeChainSnapshotSourceClass;
  readonly identity: FutureThemeChainSnapshotIdentity;
  readonly manifest: FutureThemeChainPublicationManifestV1;
  readonly payload: unknown;
  readonly manifestByteLength: number;
  readonly sqliteByteLength: number;
}

export type FutureThemeChainSnapshotProviderOutcome =
  | { readonly status: "SNAPSHOT"; readonly snapshot: FutureThemeChainSnapshotReceipt }
  | { readonly status: "UNINITIALIZED" }
  | { readonly status: "NOT_FOUND" }
  | { readonly status: "SOURCE_UNAVAILABLE" }
  | { readonly status: "RECOVERY_REQUIRED" };

export interface FutureThemeChainSnapshotProvider {
  readonly readSnapshot: (
    request: FutureThemeChainReaderRequest,
  ) => Promise<FutureThemeChainSnapshotProviderOutcome>;
}

export type FutureThemeChainReaderFailureStatus =
  | "UNINITIALIZED"
  | "SELECTION_REQUIRED"
  | "NOT_FOUND"
  | "INVALID_REQUEST"
  | "INVALID_MANIFEST"
  | "HASH_MISMATCH"
  | "SCHEMA_MISMATCH"
  | "IDENTITY_CONFLICT"
  | "CORRUPT_SNAPSHOT"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION"
  | "SOURCE_UNAVAILABLE";

export interface FutureThemeChainReaderIdentityContext {
  readonly formulaId: string | null;
  readonly datasetId: string | null;
  readonly revisionId: string | null;
  readonly publicationId: string | null;
}

export interface FutureThemeChainReaderError {
  readonly status: FutureThemeChainReaderFailureStatus;
  readonly code: FutureThemeChainReaderFailureStatus;
  readonly message: string;
  readonly identityContext: FutureThemeChainReaderIdentityContext;
}

export interface FutureThemeChainReaderSuccess {
  readonly status: "READY";
  readonly snapshot: {
    readonly sourceClass: FutureThemeChainSnapshotSourceClass;
    readonly identity: FutureThemeChainSnapshotIdentity;
  };
  readonly input: FutureThemeChainInputV1;
  readonly presentation: ThemeChainPresentationModel;
}

export type FutureThemeChainReaderResult =
  | FutureThemeChainReaderSuccess
  | FutureThemeChainReaderError;
