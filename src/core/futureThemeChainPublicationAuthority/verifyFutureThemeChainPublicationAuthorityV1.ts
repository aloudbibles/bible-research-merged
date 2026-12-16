import {
  FUTURE_THEME_CHAIN_SYNTHETIC_AUTHORITY_ISSUER_V1,
  type FutureThemeChainAuthorityVerificationFailureV1,
  type FutureThemeChainAuthorityVerificationInputV1,
  type FutureThemeChainAuthorityVerificationResultV1,
  type FutureThemeChainSha256ProviderClassificationV1,
  type FutureThemeChainSyntheticRegistryEntryV1,
  type FutureThemeChainRegistryLookupResultV1,
} from "./FutureThemeChainPublicationAuthorityV1.js";
import {
  validateFutureThemeChainProductManifestV1,
  validateFutureThemeChainPublicationReceiptV1,
  type FutureThemeChainProductManifestV1,
  type FutureThemeChainPublicationReceiptV1,
} from "../futureThemeChainPublicationReceipt/index.js";
import {
  FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID,
  FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION,
  FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION,
} from "../futureThemeChainProductSchema/index.js";
import { validateSyntheticRegistryEntryV1 } from "./FutureThemeChainSyntheticRegistryV1.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;

function failure(
  code: FutureThemeChainAuthorityVerificationFailureV1["code"],
  message: string,
): FutureThemeChainAuthorityVerificationFailureV1 {
  return Object.freeze({
    status: "FEASIBILITY_FAILED",
    code,
    message,
    formalAuthorityProven: false,
    productionReady: false,
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deepFreezeValue<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return Object.freeze(value.map((item) => deepFreezeValue(item))) as T;
  }
  if (value instanceof Uint8Array) {
    return new Uint8Array(value) as T;
  }
  if (ArrayBuffer.isView(value)) {
    if (value instanceof DataView) {
      return new DataView(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength)) as T;
    }
    const TypedArrayConstructor = value.constructor as {
      readonly prototype: object;
      new (input: ArrayLike<number>): ArrayBufferView;
    };
    return new TypedArrayConstructor(Array.from(value as unknown as ArrayLike<number>)) as T;
  }
  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as object)) {
    copy[key] = deepFreezeValue(item);
  }
  return Object.freeze(copy) as T;
}

async function computeSha256(
  provider: FutureThemeChainAuthorityVerificationInputV1["sha256"],
  bytes: Uint8Array,
): Promise<{ readonly classification: FutureThemeChainSha256ProviderClassificationV1; readonly hash: string }> {
  const ownedBytes = new Uint8Array(bytes);
  if (typeof provider === "function") {
    return {
      classification: "INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY",
      hash: await provider(ownedBytes),
    };
  }
  if (provider.providerClass !== "INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY" ||
      typeof provider.digest !== "function") {
    throw new TypeError("Unsupported synthetic SHA-256 provider.");
  }
  return {
    classification: "INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY",
    hash: await provider.digest(ownedBytes),
  };
}

function parseManifest(bytes: Uint8Array): FutureThemeChainProductManifestV1 | null {
  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const parsed = JSON.parse(text) as unknown;
    if (!isObject(parsed)) return null;
    return parsed as unknown as FutureThemeChainProductManifestV1;
  } catch {
    return null;
  }
}

function validateEntryAndRequest(
  entry: FutureThemeChainSyntheticRegistryEntryV1,
  input: FutureThemeChainAuthorityVerificationInputV1,
): FutureThemeChainAuthorityVerificationFailureV1 | null {
  const { request } = input;
  if (entry.formulaId !== request.formulaId ||
      entry.datasetId !== request.datasetId ||
      entry.revisionId !== request.revisionId ||
      entry.publicationId !== request.publicationId) {
    return failure("IDENTITY_CONFLICT", "Registry entry does not exactly match the requested identities.");
  }
  if (entry.registryStatus === "RECOVERY_REQUIRED") {
    return failure("RECOVERY_REQUIRED", "Synthetic registry requires recovery.");
  }
  if (entry.registryStatus === "STALE" ||
      entry.assetAvailability === "STALE") {
    return failure("STALE_REGISTRY", "Synthetic registry entry is stale.");
  }
  if (entry.assetAvailability === "MISSING") {
    return failure("MISSING_IMMUTABLE_ASSET", "The immutable synthetic asset is missing.");
  }
  if (entry.publicationState === "REVOKED") {
    return failure("REVOKED_PUBLICATION", "The synthetic Publication has been revoked.");
  }
  if (entry.publicationState === "RECOVERY_REQUIRED") {
    return failure("RECOVERY_REQUIRED", "The synthetic Publication requires recovery.");
  }
  if (entry.publicationState === "SUPERSEDED") {
    return failure("STALE_REGISTRY", "The exact superseded synthetic Publication is not eligible.");
  }
  if (entry.publicationState !== "PUBLISHED") {
    return failure("UNTRUSTED_RECEIPT", "The synthetic Publication state is not PUBLISHED.");
  }
  if (entry.receiptAuthorityClassification !== "SYNTHETIC_ONLY") {
    return failure("UNKNOWN_ISSUER", "The registry Receipt authority classification is unknown.");
  }
  if (entry.currentRelationship === "UNKNOWN") {
    return failure("STALE_REGISTRY", "Explicit Current relationship is unknown.");
  }
  if (entry.supersededByRevisionId !== null) {
    return failure("STALE_REGISTRY", "Explicit supersession conflicts with PUBLISHED state.");
  }
  if (entry.supersedesRevisionId === entry.revisionId ||
      entry.supersededByRevisionId === entry.revisionId) {
    return failure("IDENTITY_CONFLICT", "Self-supersession is prohibited.");
  }
  return null;
}

export async function verifyFutureThemeChainPublicationAuthorityV1(
  input: FutureThemeChainAuthorityVerificationInputV1,
): Promise<FutureThemeChainAuthorityVerificationResultV1> {
  if (input.request.kind !== "EXACT_REVISION") {
    return failure("IDENTITY_CONFLICT", "An exact Revision request is required.");
  }

  let lookup: FutureThemeChainRegistryLookupResultV1;
  try {
    lookup = input.registry.findExact(input.request);
  } catch {
    return failure("SOURCE_UNAVAILABLE", "The synthetic Registry lookup could not be completed.");
  }
  try {
    if (lookup.status === "NOT_FOUND") {
      return failure("NOT_FOUND", "The exact synthetic Registry entry was not found.");
    }
    if (lookup.status === "DUPLICATE") {
      return failure("DUPLICATE_REGISTRY_ENTRY", "The exact synthetic Registry identity is duplicated.");
    }
    if (lookup.status === "IDENTITY_CONFLICT") {
      return failure("IDENTITY_CONFLICT", "The synthetic Registry contains conflicting identity content.");
    }
    if (lookup.status !== "FOUND") {
      return failure("IDENTITY_CONFLICT", "The synthetic Registry returned an invalid lookup status.");
    }
  } catch {
    return failure("IDENTITY_CONFLICT", "The synthetic Registry returned an invalid lookup result.");
  }

  let entry: FutureThemeChainSyntheticRegistryEntryV1;
  try {
    entry = lookup.entry;
  } catch {
    return failure("IDENTITY_CONFLICT", "The synthetic Registry returned an invalid Entry.");
  }
  try {
    const validation = validateSyntheticRegistryEntryV1(entry);
    if (!validation.valid) {
      return failure("IDENTITY_CONFLICT", `Registry entry failed structural validation: ${validation.message}`);
    }
  } catch {
    return failure("IDENTITY_CONFLICT", "The synthetic Registry returned an invalid Entry.");
  }
  const entryFailure = validateEntryAndRequest(entry, input);
  if (entryFailure) return entryFailure;

  if (!isObject(input.receipt)) {
    return failure("UNTRUSTED_RECEIPT", "A synthetic Receipt is required.");
  }
  const receipt = input.receipt as unknown as FutureThemeChainPublicationReceiptV1;
  const receiptValidation = validateFutureThemeChainPublicationReceiptV1(receipt);
  if (!receiptValidation.valid) {
    const unknownIssuer = receiptValidation.issues.some((issue) => issue.code === "ISSUER_NOT_SYNTHETIC");
    return failure(
      unknownIssuer ? "UNKNOWN_ISSUER" : "UNTRUSTED_RECEIPT",
      unknownIssuer
        ? "Receipt issuer is unknown or not explicitly SYNTHETIC_ONLY."
        : "Synthetic Receipt validation failed.",
    );
  }
  if (receipt.issuerIdentity !== FUTURE_THEME_CHAIN_SYNTHETIC_AUTHORITY_ISSUER_V1) {
    return failure("UNKNOWN_ISSUER", "Receipt issuer is not the known synthetic issuer.");
  }
  if (receipt.receiptId !== entry.receiptIdentity) {
    return failure("IDENTITY_CONFLICT", "Receipt identity conflicts with the Registry entry.");
  }
  if (receipt.publicationId !== entry.publicationId ||
      receipt.formulaId !== entry.formulaId ||
      receipt.datasetId !== entry.datasetId ||
      receipt.revisionId !== entry.revisionId ||
      receipt.revisionNumber !== entry.revisionNumber) {
    return failure("IDENTITY_CONFLICT", "Receipt identity conflicts with the Registry entry.");
  }
  if (receipt.schemaVersion !== entry.productSchemaVersion ||
      receipt.schemaVersion !== FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION ||
      receipt.applicationId !== FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID ||
      receipt.userVersion !== FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION ||
      entry.productSchemaId !== "BRMFutureThemeChainProductSQLite") {
    return failure("SCHEMA_MISMATCH", "Receipt, Registry and product schema identities differ.");
  }
  if (receipt.publicationStatus !== "PUBLISHED" ||
      entry.publicationState !== "PUBLISHED") {
    return failure("UNTRUSTED_RECEIPT", "Synthetic Receipt and Registry must be PUBLISHED.");
  }

  const manifest = parseManifest(input.manifestBytes);
  if (!manifest) {
    return failure("CORRUPT_SNAPSHOT", "Manifest bytes cannot be decoded as strict UTF-8 JSON.");
  }
  if (manifest.manifestFormat !== "BRMFutureThemeChainProductManifest" ||
      manifest.manifestVersion !== 1) {
    return failure("SCHEMA_MISMATCH", "Manifest format or version is unsupported.");
  }
  const manifestValidation = validateFutureThemeChainProductManifestV1(manifest, receipt);
  if (!manifestValidation.valid) {
    return failure("IDENTITY_CONFLICT", "Manifest does not bind the exact Receipt identities.");
  }

  let manifestSha256: string;
  let sqliteSha256: string;
  let sha256ProviderClassification: FutureThemeChainSha256ProviderClassificationV1;
  try {
    const manifestResult = await computeSha256(input.sha256, input.manifestBytes);
    const sqliteResult = await computeSha256(input.sha256, input.sqliteBytes);
    manifestSha256 = manifestResult.hash;
    sqliteSha256 = sqliteResult.hash;
    sha256ProviderClassification = manifestResult.classification;
    if (sqliteResult.classification !== sha256ProviderClassification) {
      return failure("HASH_MISMATCH", "The synthetic SHA-256 provider classification changed during verification.");
    }
  } catch {
    return failure("SOURCE_UNAVAILABLE", "Synthetic asset SHA-256 verification is unavailable.");
  }
  if (!SHA256_PATTERN.test(manifestSha256) || !SHA256_PATTERN.test(sqliteSha256)) {
    return failure("HASH_MISMATCH", "The computed asset hashes are malformed.");
  }
  if (manifestSha256 !== receipt.manifestSha256 ||
      manifestSha256 !== entry.manifestSha256) {
    return failure("HASH_MISMATCH", "Manifest bytes, Receipt and Registry do not have one exact hash.");
  }
  if (manifest.sqliteSha256 !== sqliteSha256 ||
      sqliteSha256 !== receipt.sqliteSha256 ||
      sqliteSha256 !== entry.sqliteSha256) {
    return failure("HASH_MISMATCH", "SQLite bytes, Manifest, Receipt and Registry do not have one exact hash.");
  }
  const manifestByteLength = input.manifestBytes.byteLength;
  const sqliteByteLength = input.sqliteBytes.byteLength;
  if (manifestByteLength !== receipt.manifestByteLength ||
      manifestByteLength !== entry.manifestByteLength) {
    return failure("BYTE_LENGTH_MISMATCH", "Manifest byte length differs across assets and trust records.");
  }
  if (sqliteByteLength !== receipt.sqliteByteLength ||
      sqliteByteLength !== entry.sqliteByteLength ||
      manifest.sqliteByteLength !== sqliteByteLength) {
    return failure("BYTE_LENGTH_MISMATCH", "SQLite byte length differs across assets and trust records.");
  }
  if (manifest.publicationId !== input.request.publicationId ||
      manifest.revisionId !== input.request.revisionId ||
      manifest.datasetId !== input.request.datasetId ||
      manifest.formulaId !== input.request.formulaId ||
      manifest.revisionNumber !== entry.revisionNumber) {
    return failure("IDENTITY_CONFLICT", "Manifest identities form a mixed or mismatched Revision pair.");
  }

  return deepFreezeValue({
    status: "SYNTHETIC_CONTRACT_FEASIBILITY_PASS",
    authorityClassification: "SYNTHETIC_ONLY",
    formalAuthorityProven: false,
    productionReady: false,
    sha256ProviderClassification,
    entry: deepFreezeValue(entry),
    receipt: deepFreezeValue(receipt),
    manifest: deepFreezeValue(manifest),
    manifestSha256,
    sqliteSha256,
    manifestByteLength,
    sqliteByteLength,
  });
}
