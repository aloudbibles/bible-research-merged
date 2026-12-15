import {
  FutureThemeChainInputValidationError,
  normalizeFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
} from "../../core/futureThemeChain/index.js";
import type { FutureThemeChainInputV1 } from "../../core/futureThemeChain/FutureThemeChainInputV1.js";
import {
  validateFutureThemeChainPublicationIdentityV1,
  validateFutureThemeChainPublicationManifestV1,
} from "../../core/futureThemeChainPublication/index.js";
import type {
  FutureThemeChainPublicationIdentityV1,
  FutureThemeChainPublicationManifestV1,
} from "../../core/futureThemeChainPublication/FutureThemeChainPublicationV1.js";
import {
  presentFutureThemeChain,
} from "../themeChainPresentation/presentFutureThemeChain.js";
import {
  validateThemeChainPresentation,
} from "../themeChainPresentation/validateThemeChainPresentation.js";
import type {
  FutureThemeChainReaderError,
  FutureThemeChainReaderIdentityContext,
  FutureThemeChainReaderRequest,
  FutureThemeChainReaderResult,
  FutureThemeChainSnapshotProvider,
  FutureThemeChainSnapshotReceipt,
} from "./FutureThemeChainReaderTypes.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;

function freezeValue<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return Object.freeze(value.map((item) => freezeValue(item))) as T;
  }
  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as object)) {
    copy[key] = freezeValue(item);
  }
  return Object.freeze(copy) as T;
}

function identityContext(
  request?: Partial<FutureThemeChainReaderRequest>,
): FutureThemeChainReaderIdentityContext {
  return Object.freeze({
    formulaId: typeof request?.formulaId === "string" ? request.formulaId : null,
    datasetId: typeof request?.datasetId === "string" ? request.datasetId : null,
    revisionId: typeof request?.revisionId === "string" ? request.revisionId : null,
    publicationId: typeof request?.publicationId === "string" ? request.publicationId : null,
  });
}

function error(
  status: FutureThemeChainReaderError["status"],
  message: string,
  request?: Partial<FutureThemeChainReaderRequest>,
): FutureThemeChainReaderError {
  return freezeValue({
    status,
    code: status,
    message,
    identityContext: identityContext(request),
  });
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function validateRequest(
  request: unknown,
): { valid: true; request: FutureThemeChainReaderRequest } | { valid: false; error: FutureThemeChainReaderError } {
  if (!isObject(request)) {
    return {
      valid: false,
      error: error("INVALID_REQUEST", "Reader request must be an object."),
    };
  }
  const keys = Object.keys(request);
  const allowed = new Set(["kind", "formulaId", "datasetId", "revisionId", "publicationId"]);
  if (keys.some((key) => !allowed.has(key))) {
    return {
      valid: false,
      error: error("INVALID_REQUEST", "Reader request contains unsupported fields.", request as Partial<FutureThemeChainReaderRequest>),
    };
  }
  if (request.kind !== "EXACT_REVISION") {
    return {
      valid: false,
      error: error("SELECTION_REQUIRED", "An exact Formula/Dataset/Revision/Publication selection is required.", request as Partial<FutureThemeChainReaderRequest>),
    };
  }
  if (!isNonEmpty(request.datasetId) ||
      !isNonEmpty(request.revisionId) ||
      !isNonEmpty(request.publicationId)) {
    return {
      valid: false,
      error: error("INVALID_REQUEST", "Reader request identities must be non-empty.", request as Partial<FutureThemeChainReaderRequest>),
    };
  }
  if (request.formulaId !== "formula-translation-n-plus-644" &&
      request.formulaId !== "formula-translation-n-plus-737") {
    return {
      valid: false,
      error: error("INVALID_REQUEST", "Only n+644 and n+737 are eligible Reader Formula identities.", request as Partial<FutureThemeChainReaderRequest>),
    };
  }
  return {
    valid: true,
    request: freezeValue({
      kind: "EXACT_REVISION",
      formulaId: request.formulaId,
      datasetId: request.datasetId,
      revisionId: request.revisionId,
      publicationId: request.publicationId,
    }) as unknown as FutureThemeChainReaderRequest,
  };
}

function validateSnapshotManifest(
  snapshot: FutureThemeChainSnapshotReceipt,
): FutureThemeChainReaderError | null {
  if (!isObject(snapshot) ||
      !isObject(snapshot.identity) ||
      !isObject(snapshot.manifest)) {
    return error("CORRUPT_SNAPSHOT", "Snapshot receipt is malformed.");
  }
  const identity = snapshot.identity;
  if (!snapshot.manifest ||
      snapshot.manifest.manifestVersion !== 1 ||
      snapshot.manifest.publicationStatus !== "PUBLISHED") {
    return error("INVALID_MANIFEST", "Snapshot Manifest is missing, unsupported or not Published.");
  }
  if (!SHA256_PATTERN.test(identity.manifestSha256) ||
      !SHA256_PATTERN.test(identity.sqliteSha256) ||
      !SHA256_PATTERN.test(snapshot.manifest.sqliteSha256)) {
    return error("HASH_MISMATCH", "Snapshot Manifest or SQLite hash claims are invalid.");
  }
  if (identity.sqliteSha256 !== snapshot.manifest.sqliteSha256) {
    return error("HASH_MISMATCH", "Manifest SQLite hash claim differs from the Snapshot identity.");
  }
  if (!Number.isSafeInteger(snapshot.manifestByteLength) ||
      snapshot.manifestByteLength < 0 ||
      !Number.isSafeInteger(snapshot.sqliteByteLength) ||
      snapshot.sqliteByteLength < 0) {
    return error("CORRUPT_SNAPSHOT", "Snapshot byte lengths are invalid.");
  }

  const publicationIdentity: FutureThemeChainPublicationIdentityV1 = {
    publicationId: identity.publicationId,
    formulaId: identity.formulaId,
    datasetId: identity.datasetId,
    revisionId: identity.revisionId,
    candidateSha256: identity.sqliteSha256,
    schemaVersion: identity.schemaVersion,
    sourceIdentity: identity.sourceIdentity,
  };
  const identityValidation = validateFutureThemeChainPublicationIdentityV1(publicationIdentity);
  if (!identityValidation.valid) {
    return error("SCHEMA_MISMATCH", "Snapshot Publication identity or schema claim is invalid.");
  }
  const manifestValidation = validateFutureThemeChainPublicationManifestV1(
    snapshot.manifest as FutureThemeChainPublicationManifestV1,
    publicationIdentity,
  );
  if (!manifestValidation.valid) {
    return error("IDENTITY_CONFLICT", "Snapshot Manifest does not bind the same Publication identities.");
  }
  return null;
}

export async function readFutureThemeChainSnapshot(
  provider: FutureThemeChainSnapshotProvider,
  request: unknown,
): Promise<FutureThemeChainReaderResult> {
  const requestValidation = validateRequest(request);
  if (!requestValidation.valid) return requestValidation.error;
  const exactRequest = requestValidation.request;

  let providerOutcome;
  try {
    providerOutcome = await provider.readSnapshot(exactRequest);
  } catch {
    return error("SOURCE_UNAVAILABLE", "Snapshot Provider could not read the source.", exactRequest);
  }

  if (!isObject(providerOutcome) || typeof providerOutcome.status !== "string") {
    return error("SOURCE_UNAVAILABLE", "Snapshot Provider returned a malformed outcome.", exactRequest);
  }
  if (providerOutcome.status === "UNINITIALIZED") {
    return error("UNINITIALIZED", "No valid Formula Current exists.", exactRequest);
  }
  if (providerOutcome.status === "NOT_FOUND") {
    return error("NOT_FOUND", "The requested Formula/Dataset/Revision/Publication snapshot was not found.", exactRequest);
  }
  if (providerOutcome.status === "SOURCE_UNAVAILABLE") {
    return error("SOURCE_UNAVAILABLE", "Snapshot source capability or files are unavailable.", exactRequest);
  }
  if (providerOutcome.status === "RECOVERY_REQUIRED") {
    return error("RECOVERY_REQUIRED", "Snapshot or Publication evidence requires recovery.", exactRequest);
  }
  if (providerOutcome.status !== "SNAPSHOT") {
    return error("SOURCE_UNAVAILABLE", "Snapshot Provider returned an unsupported outcome.", exactRequest);
  }

  const snapshot = providerOutcome.snapshot;
  if (!isObject(snapshot) ||
      !isObject(snapshot.identity) ||
      !isObject(snapshot.manifest)) {
    return error("CORRUPT_SNAPSHOT", "Snapshot Provider returned a malformed SNAPSHOT receipt.", exactRequest);
  }
  if (snapshot.sourceClass === "PUBLISHED_RECEIPT") {
    return error(
      "MANUAL_INTERVENTION",
      "A Provider PUBLISHED_RECEIPT is not independent Platform verification evidence for this Reader.",
      exactRequest,
    );
  }
  const manifestError = validateSnapshotManifest(snapshot);
  if (manifestError) return error(manifestError.status, manifestError.message, exactRequest);

  const identity = snapshot.identity;
  if (identity.formulaId !== exactRequest.formulaId ||
      identity.datasetId !== exactRequest.datasetId ||
      identity.revisionId !== exactRequest.revisionId ||
      identity.publicationId !== exactRequest.publicationId) {
    return error("IDENTITY_CONFLICT", "Resolved snapshot identities differ from the exact Reader request.", exactRequest);
  }
  if (snapshot.sourceClass !== "TEST_SYNTHETIC" &&
      snapshot.sourceClass !== "PUBLISHED_RECEIPT") {
    return error("IDENTITY_CONFLICT", "Snapshot source class is unsupported.", exactRequest);
  }

  const validation = validateFutureThemeChainInputV1(snapshot.payload);
  if (!validation.valid) {
    return error("CORRUPT_SNAPSHOT", "Snapshot payload fails complete UNIT-C validation.", exactRequest);
  }

  let normalized: FutureThemeChainInputV1;
  try {
    normalized = normalizeFutureThemeChainInputV1(snapshot.payload);
  } catch (caught) {
    if (caught instanceof FutureThemeChainInputValidationError) {
      return error("CORRUPT_SNAPSHOT", "Snapshot payload cannot be normalized as UNIT-C input.", exactRequest);
    }
    return error("CORRUPT_SNAPSHOT", "Snapshot payload normalization failed.", exactRequest);
  }

  if (normalized.formula.id !== identity.formulaId ||
      normalized.dataset.datasetId !== identity.datasetId ||
      normalized.revision.revisionId !== identity.revisionId ||
      normalized.revision.revisionNumber !== identity.revisionNumber ||
      normalized.revision.publicationStatus !== "PUBLISHED") {
    return error("IDENTITY_CONFLICT", "UNIT-C payload identities differ from the verified Snapshot identity.", exactRequest);
  }
  if (normalized.revisions?.some((revision) =>
    revision.revisionId === identity.revisionId &&
    revision.revisionNumber !== identity.revisionNumber
  )) {
    return error("IDENTITY_CONFLICT", "UNIT-C Revision lineage has a Revision-number conflict.", exactRequest);
  }

  let presentation;
  try {
    const projected = presentFutureThemeChain(normalized, "UNVERIFIED_SOURCE_DATA");
    presentation = validateThemeChainPresentation(projected);
  } catch {
    return error("CORRUPT_SNAPSHOT", "Snapshot payload cannot produce a valid Future presentation.", exactRequest);
  }

  return freezeValue({
    status: "READY",
    snapshot: {
      sourceClass: snapshot.sourceClass,
      identity: snapshot.identity,
    },
    input: normalized,
    presentation,
  });
}
