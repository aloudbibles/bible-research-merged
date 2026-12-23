import type {
  FutureThemeChainPublicationErrorV1,
  FutureThemeChainPublicationIdentityV1,
  FutureThemeChainPublicationManifestV1,
  FutureThemeChainCurrentPointerV1,
  FutureThemeChainPublicationValidationResultV1,
  FutureThemeChainSafePathIdentityV1,
  FutureThemeChainPublicationUniquenessResultV1,
} from "./FutureThemeChainPublicationV1.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;

export const FUTURE_THEME_CHAIN_FORMULA_IDS_V1 = {
  "n+755": null,
  "n+644": "formula-translation-n-plus-644",
  "n+737": "formula-translation-n-plus-737",
} as const;

function error(
  code: FutureThemeChainPublicationErrorV1["code"],
  message: string,
  entityId: string,
  severity: FutureThemeChainPublicationErrorV1["severity"] = "ERROR",
): FutureThemeChainPublicationErrorV1 {
  return Object.freeze({ code, message, entityId, severity });
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function validateFutureThemeChainPublicationIdentityV1(
  identity: FutureThemeChainPublicationIdentityV1,
): FutureThemeChainPublicationValidationResultV1 {
  const errors: FutureThemeChainPublicationErrorV1[] = [];
  const entityId = isNonEmpty(identity.publicationId) ? identity.publicationId : "<unknown>";

  if (!isNonEmpty(identity.publicationId) ||
      !isNonEmpty(identity.datasetId) ||
      !isNonEmpty(identity.revisionId) ||
      !isNonEmpty(identity.sourceIdentity) ||
      !SHA256_PATTERN.test(identity.candidateSha256)) {
    errors.push(error("INVALID_PUBLICATION_IDENTITY", "Publication identity fields are incomplete or invalid.", entityId));
  }
  if (identity.formulaId !== "formula-translation-n-plus-644" &&
      identity.formulaId !== "formula-translation-n-plus-737") {
    errors.push(error("FORMULA_MISMATCH", "Only n+644 and n+737 Formula IDs are publishable.", entityId));
  }
  if (!Number.isSafeInteger(identity.schemaVersion) || identity.schemaVersion <= 0) {
    errors.push(error("SCHEMA_MISMATCH", "Schema version must be a positive safe integer.", entityId));
  }

  return errors.length === 0
    ? { valid: true }
    : { valid: false, errors: Object.freeze(errors) };
}

function publicationIdentityEqualsV1(
  left: FutureThemeChainPublicationIdentityV1,
  right: FutureThemeChainPublicationIdentityV1,
): boolean {
  return left.publicationId === right.publicationId &&
    left.formulaId === right.formulaId &&
    left.datasetId === right.datasetId &&
    left.revisionId === right.revisionId &&
    left.candidateSha256 === right.candidateSha256 &&
    left.schemaVersion === right.schemaVersion &&
    left.sourceIdentity === right.sourceIdentity;
}

export function validateFutureThemeChainPublicationUniquenessV1(
  candidate: FutureThemeChainPublicationIdentityV1,
  existing: readonly FutureThemeChainPublicationIdentityV1[],
): FutureThemeChainPublicationUniquenessResultV1 {
  const identityResult = validateFutureThemeChainPublicationIdentityV1(candidate);
  if (!identityResult.valid) {
    return {
      valid: false,
      status: "PUBLICATION_CONFLICT",
      errors: identityResult.errors,
    };
  }

  const existingWithId = existing.filter((identity) =>
    identity.publicationId === candidate.publicationId,
  );
  if (existingWithId.length === 0) {
    return { valid: true, status: "NEW_PUBLICATION_ID" };
  }
  if (existingWithId.every((identity) =>
    publicationIdentityEqualsV1(candidate, identity),
  )) {
    return { valid: true, status: "IDEMPOTENT_SAME_IDENTITY" };
  }
  return {
    valid: false,
    status: "PUBLICATION_CONFLICT",
    errors: Object.freeze([
      error(
        "PUBLICATION_CONFLICT",
        "One Publication ID cannot bind more than one Publication identity.",
        candidate.publicationId,
        "CONFLICT",
      ),
    ]),
  };
}

export function validateFutureThemeChainPublicationManifestV1(
  manifest: FutureThemeChainPublicationManifestV1,
  identity: FutureThemeChainPublicationIdentityV1,
): FutureThemeChainPublicationValidationResultV1 {
  const errors: FutureThemeChainPublicationErrorV1[] = [];
  if (manifest.manifestVersion !== 1) {
    errors.push(error("SCHEMA_MISMATCH", "Manifest version must be 1.", manifest.publicationId));
  }
  if (manifest.publicationId !== identity.publicationId) {
    errors.push(error("INVALID_MANIFEST", "Manifest Publication ID differs from Publication identity.", manifest.publicationId));
  }
  if (manifest.formulaId !== identity.formulaId) {
    errors.push(error("FORMULA_MISMATCH", "Manifest Formula differs from Publication identity.", manifest.publicationId));
  }
  if (manifest.datasetId !== identity.datasetId) {
    errors.push(error("DATASET_MISMATCH", "Manifest Dataset differs from Publication identity.", manifest.publicationId));
  }
  if (manifest.revisionId !== identity.revisionId) {
    errors.push(error("REVISION_MISMATCH", "Manifest Revision differs from Publication identity.", manifest.publicationId));
  }
  if (manifest.schemaVersion !== identity.schemaVersion) {
    errors.push(error("SCHEMA_MISMATCH", "Manifest Schema Version differs from Publication identity.", manifest.publicationId));
  }
  if (!SHA256_PATTERN.test(manifest.sqliteSha256)) {
    errors.push(error("HASH_MISMATCH", "Manifest SQLite SHA-256 is invalid.", manifest.publicationId));
  }
  if (manifest.sqliteSha256 !== identity.candidateSha256) {
    errors.push(error("HASH_MISMATCH", "Manifest SQLite SHA-256 differs from the Publication candidate SHA-256.", manifest.publicationId));
  }
  if (manifest.sourceIdentity !== identity.sourceIdentity) {
    errors.push(error("INVALID_MANIFEST", "Manifest source identity differs from Publication identity.", manifest.publicationId));
  }
  if (!isNonEmpty(manifest.createdAt)) {
    errors.push(error("INVALID_MANIFEST", "Manifest createdAt is required.", manifest.publicationId));
  }
  return errors.length === 0
    ? { valid: true }
    : { valid: false, errors: Object.freeze(errors) };
}

export function validateFutureThemeChainCurrentPointerV1(
  pointer: FutureThemeChainCurrentPointerV1,
  manifest: FutureThemeChainPublicationManifestV1,
  expectedManifestSha256?: string,
): FutureThemeChainPublicationValidationResultV1 {
  const errors: FutureThemeChainPublicationErrorV1[] = [];
  if (pointer.pointerVersion !== 1) {
    errors.push(error("INVALID_CURRENT_POINTER", "Pointer version must be 1.", pointer.publicationId));
  }
  if (pointer.datasetId !== manifest.datasetId ||
      pointer.revisionId !== manifest.revisionId ||
      pointer.publicationId !== manifest.publicationId) {
    errors.push(error("INVALID_CURRENT_POINTER", "Pointer identities do not match the manifest.", pointer.publicationId));
  }
  if (manifest.publicationStatus !== "PUBLISHED") {
    errors.push(error("INVALID_CURRENT_POINTER", "A Current Pointer may reference only a Published Revision.", pointer.publicationId));
  }
  if (!SHA256_PATTERN.test(pointer.manifestSha256)) {
    errors.push(error("INVALID_CURRENT_POINTER", "Pointer manifest SHA-256 is invalid.", pointer.publicationId));
  }
  if (expectedManifestSha256 !== undefined &&
      (pointer.manifestSha256 !== expectedManifestSha256 ||
       !SHA256_PATTERN.test(expectedManifestSha256))) {
    errors.push(error("HASH_MISMATCH", "Pointer Manifest SHA-256 does not match the verified Manifest hash.", pointer.publicationId));
  }
  return errors.length === 0
    ? { valid: true }
    : { valid: false, errors: Object.freeze(errors) };
}

function fnv1a64(text: string): string {
  let hash = 0xcbf29ce484222325n;
  const prime = 0x100000001b3n;
  const bytes = new TextEncoder().encode(text);
  for (const byte of bytes) {
    hash ^= BigInt(byte);
    hash = (hash * prime) & 0xffffffffffffffffn;
  }
  return hash.toString(16).padStart(16, "0");
}

export function deriveFutureThemeChainSafePathKeysV1(
  identity: Pick<FutureThemeChainPublicationIdentityV1, "datasetId" | "revisionId">,
): { readonly datasetKey: string; readonly revisionKey: string } {
  const datasetNfc = identity.datasetId.normalize("NFC");
  const revisionNfc = identity.revisionId.normalize("NFC");
  if (!isNonEmpty(datasetNfc) || !isNonEmpty(revisionNfc) ||
      datasetNfc.includes("/") || datasetNfc.includes("\\") ||
      revisionNfc.includes("/") || revisionNfc.includes("\\") ||
      datasetNfc.includes("\0") || revisionNfc.includes("\0")) {
    throw new TypeError("INVALID_PUBLICATION_IDENTITY");
  }
  return Object.freeze({
    datasetKey: `d-${fnv1a64(datasetNfc)}`,
    revisionKey: `r-${fnv1a64(revisionNfc)}`,
  });
}

export function createFutureThemeChainSafePathIdentityV1(
  identity: FutureThemeChainPublicationIdentityV1,
): FutureThemeChainPublicationValidationResultV1 & { readonly path?: FutureThemeChainSafePathIdentityV1 } {
  const identityResult = validateFutureThemeChainPublicationIdentityV1(identity);
  if (!identityResult.valid) return identityResult;
  try {
    const { datasetKey, revisionKey } = deriveFutureThemeChainSafePathKeysV1(identity);
    const path: FutureThemeChainSafePathIdentityV1 = Object.freeze({
      publicationRoot: "publication-root",
      datasetKey,
      revisionKey,
      candidateRelativePath: Object.freeze(["datasets", datasetKey, "revisions", revisionKey, "candidate.sqlite"]) as FutureThemeChainSafePathIdentityV1["candidateRelativePath"],
      manifestRelativePath: Object.freeze(["datasets", datasetKey, "revisions", revisionKey, "manifest.json"]) as FutureThemeChainSafePathIdentityV1["manifestRelativePath"],
    });
    return { valid: true, path };
  } catch {
    return {
      valid: false,
      errors: Object.freeze([error("INVALID_PUBLICATION_IDENTITY", "Publication identity cannot be safely encoded as a path.", identity.publicationId)]),
    };
  }
}

export function verifyFutureThemeChainSafePathIdentityV1(
  identity: FutureThemeChainPublicationIdentityV1,
  path: FutureThemeChainSafePathIdentityV1,
): FutureThemeChainPublicationValidationResultV1 {
  const created = createFutureThemeChainSafePathIdentityV1(identity);
  if (!created.valid) return created;
  if (created.path?.datasetKey !== path.datasetKey ||
      created.path.revisionKey !== path.revisionKey ||
      created.path.candidateRelativePath.join("/") !== path.candidateRelativePath.join("/") ||
      created.path.manifestRelativePath.join("/") !== path.manifestRelativePath.join("/") ||
      path.publicationRoot !== "publication-root") {
    return {
      valid: false,
      errors: Object.freeze([error("PUBLICATION_CONFLICT", "Path identity is not bound to the Publication identity.", identity.publicationId, "CONFLICT")]),
    };
  }
  return { valid: true };
}
