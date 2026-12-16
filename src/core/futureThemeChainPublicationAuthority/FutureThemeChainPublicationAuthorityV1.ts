import type {
  FutureThemeChainProductManifestV1,
  FutureThemeChainPublicationReceiptV1,
} from "../futureThemeChainPublicationReceipt/index.js";
import type { FutureThemeChainFormulaIdV1 } from "../futureThemeChainPublication/index.js";

export const FUTURE_THEME_CHAIN_SYNTHETIC_AUTHORITY_ISSUER_V1 =
  "SYNTHETIC_ONLY";
export const FUTURE_THEME_CHAIN_SYNTHETIC_REGISTRY_LOCATOR_PREFIX_V1 =
  "synthetic://immutable/";

export type FutureThemeChainSyntheticAuthorityClassificationV1 =
  | "SYNTHETIC_ONLY";

export type FutureThemeChainRegistryPublicationStateV1 =
  | "PUBLISHED"
  | "SUPERSEDED"
  | "REVOKED"
  | "RECOVERY_REQUIRED";

export type FutureThemeChainRegistryAssetAvailabilityV1 =
  | "AVAILABLE"
  | "MISSING"
  | "STALE";

export type FutureThemeChainRegistryStatusV1 =
  | "ACTIVE"
  | "STALE"
  | "RECOVERY_REQUIRED";

export type FutureThemeChainRegistryCurrentRelationshipV1 =
  | "CURRENT"
  | "NOT_CURRENT"
  | "UNKNOWN";

export interface FutureThemeChainExactRevisionRequestV1 {
  readonly kind: "EXACT_REVISION";
  readonly formulaId: FutureThemeChainFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly publicationId: string;
}

export interface FutureThemeChainSyntheticRegistryEntryV1 {
  readonly formulaId: FutureThemeChainFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly publicationId: string;
  readonly productSchemaId: "BRMFutureThemeChainProductSQLite";
  readonly productSchemaVersion: 1;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly manifestByteLength: number;
  readonly sqliteByteLength: number;
  readonly receiptIdentity: string;
  readonly receiptAuthorityClassification: FutureThemeChainSyntheticAuthorityClassificationV1;
  readonly immutableAssetLocator: string;
  readonly assetAvailability: FutureThemeChainRegistryAssetAvailabilityV1;
  readonly registryStatus: FutureThemeChainRegistryStatusV1;
  readonly publicationState: FutureThemeChainRegistryPublicationStateV1;
  readonly supersedesRevisionId: string | null;
  readonly supersededByRevisionId: string | null;
  readonly currentRelationship: FutureThemeChainRegistryCurrentRelationshipV1;
}

export type FutureThemeChainAuthorityVerificationFailureCodeV1 =
  | "NOT_FOUND"
  | "UNKNOWN_ISSUER"
  | "UNTRUSTED_RECEIPT"
  | "MISSING_REGISTRY_ENTRY"
  | "DUPLICATE_REGISTRY_ENTRY"
  | "IDENTITY_CONFLICT"
  | "SCHEMA_MISMATCH"
  | "HASH_MISMATCH"
  | "BYTE_LENGTH_MISMATCH"
  | "CORRUPT_SNAPSHOT"
  | "SOURCE_UNAVAILABLE"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION"
  | "REVOKED_PUBLICATION"
  | "MISSING_IMMUTABLE_ASSET"
  | "STALE_REGISTRY";

export interface FutureThemeChainAuthorityVerificationFailureV1 {
  readonly status: "FEASIBILITY_FAILED";
  readonly code: FutureThemeChainAuthorityVerificationFailureCodeV1;
  readonly message: string;
  readonly formalAuthorityProven: false;
  readonly productionReady: false;
}

export interface FutureThemeChainAuthorityVerificationSuccessV1 {
  readonly status: "SYNTHETIC_CONTRACT_FEASIBILITY_PASS";
  readonly authorityClassification: "SYNTHETIC_ONLY";
  readonly formalAuthorityProven: false;
  readonly productionReady: false;
  readonly sha256ProviderClassification: FutureThemeChainSha256ProviderClassificationV1;
  readonly entry: FutureThemeChainSyntheticRegistryEntryV1;
  readonly receipt: FutureThemeChainPublicationReceiptV1;
  readonly manifest: FutureThemeChainProductManifestV1;
  readonly manifestSha256: string;
  readonly sqliteSha256: string;
  readonly manifestByteLength: number;
  readonly sqliteByteLength: number;
}

export type FutureThemeChainAuthorityVerificationResultV1 =
  | FutureThemeChainAuthorityVerificationSuccessV1
  | FutureThemeChainAuthorityVerificationFailureV1;

export type FutureThemeChainSha256ProviderV1 =
  | ((bytes: Uint8Array) => Promise<string>)
  | {
      readonly providerClass: "INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY";
      readonly digest: (bytes: Uint8Array) => Promise<string>;
    }
  | {
      readonly providerClass: "CONTROLLED_SHA256_COMPUTATION";
      readonly digest: (bytes: Uint8Array) => Promise<string>;
    };

export type FutureThemeChainSha256ProviderClassificationV1 =
  | "INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY"
  | "CONTROLLED_SHA256_COMPUTATION";

export function createFutureThemeChainSyntheticSha256ProviderV1(
  digest: (bytes: Uint8Array) => Promise<string>,
): Extract<FutureThemeChainSha256ProviderV1, { readonly providerClass: "INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY" }> {
  return Object.freeze({
    providerClass: "INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY" as const,
    digest,
  });
}

export interface FutureThemeChainAuthorityVerificationInputV1 {
  readonly request: FutureThemeChainExactRevisionRequestV1;
  readonly registry: {
    readonly findExact: (
      request: FutureThemeChainExactRevisionRequestV1,
    ) => FutureThemeChainRegistryLookupResultV1;
  };
  readonly manifestBytes: Uint8Array;
  readonly sqliteBytes: Uint8Array;
  readonly receipt: unknown;
  readonly sha256: FutureThemeChainSha256ProviderV1;
}

export type FutureThemeChainRegistryLookupResultV1 =
  | { readonly status: "FOUND"; readonly entry: FutureThemeChainSyntheticRegistryEntryV1 }
  | { readonly status: "NOT_FOUND" }
  | { readonly status: "DUPLICATE"; readonly entries: readonly FutureThemeChainSyntheticRegistryEntryV1[] }
  | { readonly status: "IDENTITY_CONFLICT"; readonly entries: readonly FutureThemeChainSyntheticRegistryEntryV1[] };
