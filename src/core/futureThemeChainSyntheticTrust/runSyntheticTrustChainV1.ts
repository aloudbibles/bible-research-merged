import {
  FutureThemeChainSyntheticRegistryV1,
  type FutureThemeChainSyntheticRegistryEntryV1,
  verifyFutureThemeChainPublicationAuthorityV1,
  type FutureThemeChainAuthorityVerificationResultV1,
  type FutureThemeChainSha256ProviderV1,
} from "../futureThemeChainPublicationAuthority/index.js";
import type {
  FutureThemeChainPublicationReceiptV1,
} from "../futureThemeChainPublicationReceipt/index.js";
import {
  SYNTHETIC_TRUST_PROFILE_V1,
  buildSyntheticRegistryCheckpointV1,
  encodeSyntheticCheckpointId,
  normalizeSyntheticRegistrySnapshotV1,
  serializeCanonicalSyntheticSnapshotV1,
  verifyTrustedSyntheticRegistryCheckpointV1,
  classifySyntheticD03V1,
  classifySyntheticD08V1,
  classifySyntheticD12V1,
  type SyntheticP256P1363ProviderV1,
  type SyntheticSha256ProviderV1,
  type SyntheticCanonicalRegistrySnapshotV1,
  type SyntheticLifecycleEvidenceV1,
  type SyntheticRegistryCheckpointV1,
  type SyntheticRegistryCheckpointVerificationResultV1,
  type SyntheticTrustFailureCodeV1,
} from "./FutureThemeChainSyntheticTrustV1.js";

export const SYNTHETIC_RECEIPT_SIGNATURE_PROFILE_V1 =
  "BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-P1363-V1";

export type SyntheticReceiptCanonicalPayloadV1 = Readonly<{
  receiptId: string;
  issuerId: string;
  keyId: string;
  signatureProfileVersion: typeof SYNTHETIC_RECEIPT_SIGNATURE_PROFILE_V1;
  receiptFormat: "BRMFutureThemeChainPublicationReceipt";
  receiptVersion: 1;
  formulaId: "formula-translation-n-plus-644" | "formula-translation-n-plus-737";
  formulaExpression: "n+644" | "n+737" | null;
  datasetId: string;
  revisionId: string;
  revisionNumber: number;
  publicationId: string;
  parentRevisionId: string | null;
  supersedesRevisionId: string | null;
  sourceIdentity: string;
  preparedContentSha256: string;
  manifestSha256: string;
  sqliteSha256: string;
  manifestByteLength: number;
  sqliteByteLength: number;
  productSchemaId: "BRMFutureThemeChainProductSQLite";
  schemaVersion: 1;
  applicationId: number;
  userVersion: 1;
  publicationStatus: "PUBLISHED";
  publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1";
  publishedAt: string;
}>;

export type SyntheticSignedReceiptEnvelopeV1 = Readonly<{
  canonicalPayload: SyntheticReceiptCanonicalPayloadV1;
  signatureBytes: string;
}>;

export interface SyntheticIssuerTrustRootV1 {
  readonly issuerId: string;
  readonly keyId: string;
  readonly p256P1363: SyntheticP256P1363ProviderV1;
  readonly issuerState?: "ACTIVE" | "REVOKED";
  readonly keyState?: "ACTIVE" | "SUNSET" | "REVOKED";
}

export interface SyntheticRegistryTrustRootV1 {
  readonly registryId: string;
  readonly trustRootId: string;
  readonly keyId: string;
  readonly p256P1363: SyntheticP256P1363ProviderV1;
  readonly keyState?: "ACTIVE" | "SUNSET" | "REVOKED";
}

export interface SyntheticTrustPackageV1 {
  readonly manifestBytes: Uint8Array;
  readonly sqliteBytes: Uint8Array;
  readonly manifest: unknown;
  readonly receipt: FutureThemeChainPublicationReceiptV1;
}

export interface RunSyntheticTrustChainV1Input {
  readonly package: SyntheticTrustPackageV1;
  readonly sha256: SyntheticSha256ProviderV1;
  readonly issuer: SyntheticIssuerTrustRootV1;
  readonly registry: SyntheticRegistryTrustRootV1;
  readonly trustedRegistryKeyId?: string;
  readonly trustedRegistryTrustRootId?: string;
  readonly expectedRegistryKeyId?: string;
  readonly expectedRegistryTrustRootId?: string;
  readonly syntheticRegistry?: FutureThemeChainSyntheticRegistryV1;
  readonly signedReceipt?: SyntheticSignedReceiptEnvelopeV1;
  readonly checkpointId?: string;
  readonly checkpointRandom32?: Uint8Array;
  readonly previousCheckpointId?: string | null;
  readonly checkpointSequence?: number;
  readonly lifecycleEvidence?: readonly SyntheticLifecycleEvidenceV1[];
  readonly verificationSnapshot?: unknown;
  readonly verificationCheckpoint?: unknown;
  readonly freshnessProven?: boolean;
  readonly provenRollback?: boolean;
  readonly authenticatedFork?: boolean;
  readonly partialCommitAmbiguity?: boolean;
  readonly publicationRevoked?: boolean;
  readonly issuerRevoked?: boolean;
  readonly keyRevoked?: boolean;
  readonly keySunset?: boolean;
  readonly keyUnknown?: boolean;
  readonly keyStateUnproven?: boolean;
  readonly unauthorizedRotation?: boolean;
  readonly d03BindingFailure?: boolean;
  readonly d08ConstructionEpochFailure?: boolean;
  readonly d12LifecycleBindingFailure?: boolean;
}

export type SyntheticTrustChainDecisionV1 =
  | Readonly<{
      status: "SYNTHETIC_TRUST_FEASIBILITY_PASS";
      formalAuthorityProven: false;
      productionReady: false;
      authority: FutureThemeChainAuthorityVerificationResultV1;
      signedReceipt: SyntheticSignedReceiptEnvelopeV1;
      registrySnapshot: SyntheticCanonicalRegistrySnapshotV1;
      snapshotHash: string;
      checkpoint: SyntheticRegistryCheckpointV1;
      checkpointVerification: SyntheticRegistryCheckpointVerificationResultV1;
    }>
  | Readonly<{
      status: "SYNTHETIC_TRUST_FEASIBILITY_FAILED";
      code: SyntheticTrustFailureCodeV1;
      message: string;
      formalAuthorityProven: false;
      productionReady: false;
    }>;

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const RECEIPT_IDENTITY_PATTERN = /^.+$/;

function failure(code: SyntheticTrustFailureCodeV1, message: string): SyntheticTrustChainDecisionV1 {
  return Object.freeze({
    status: "SYNTHETIC_TRUST_FEASIBILITY_FAILED",
    code,
    message,
    formalAuthorityProven: false,
    productionReady: false,
  });
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function canonicalJsonString(value: string): string {
  const nfc = value.normalize("NFC");
  let output = "\"";
  for (const char of nfc) {
    const code = char.codePointAt(0)!;
    if (char === "\"" || char === "\\") {
      output += `\\${char}`;
    } else if (code <= 0x1f) {
      output += `\\u${code.toString(16).padStart(4, "0")}`;
    } else {
      output += char;
    }
  }
  return output + "\"";
}

function canonicalField(name: string, value: unknown): string {
  if (typeof value === "string") return `${canonicalJsonString(name)}:${canonicalJsonString(value)}`;
  if (value === null) return `${canonicalJsonString(name)}:null`;
  if (typeof value === "number") return `${canonicalJsonString(name)}:${value}`;
  throw new TypeError("NONCANONICAL_SIGNED_PAYLOAD");
}

export function serializeCanonicalSyntheticReceiptPayloadV1(
  payload: SyntheticReceiptCanonicalPayloadV1,
): Uint8Array {
  const fields: readonly (readonly [string, unknown])[] = [
    ["receiptId", payload.receiptId],
    ["issuerId", payload.issuerId],
    ["keyId", payload.keyId],
    ["signatureProfileVersion", payload.signatureProfileVersion],
    ["receiptFormat", payload.receiptFormat],
    ["receiptVersion", payload.receiptVersion],
    ["formulaId", payload.formulaId],
    ["formulaExpression", payload.formulaExpression],
    ["datasetId", payload.datasetId],
    ["revisionId", payload.revisionId],
    ["revisionNumber", payload.revisionNumber],
    ["publicationId", payload.publicationId],
    ["parentRevisionId", payload.parentRevisionId],
    ["supersedesRevisionId", payload.supersedesRevisionId],
    ["sourceIdentity", payload.sourceIdentity],
    ["preparedContentSha256", payload.preparedContentSha256],
    ["manifestSha256", payload.manifestSha256],
    ["sqliteSha256", payload.sqliteSha256],
    ["manifestByteLength", payload.manifestByteLength],
    ["sqliteByteLength", payload.sqliteByteLength],
    ["productSchemaId", payload.productSchemaId],
    ["schemaVersion", payload.schemaVersion],
    ["applicationId", payload.applicationId],
    ["userVersion", payload.userVersion],
    ["publicationStatus", payload.publicationStatus],
    ["publicationEvidenceMethod", payload.publicationEvidenceMethod],
    ["publishedAt", payload.publishedAt],
  ];
  const text = `{${fields.map(([name, value]) => canonicalField(name, value)).join(",")}}`;
  return new TextEncoder().encode(text);
}

export function buildSyntheticReceiptSignatureInputV1(
  canonicalPayloadBytes: Uint8Array,
): Uint8Array {
  if (canonicalPayloadBytes.byteLength > 0xffffffff) {
    throw new TypeError("NONCANONICAL_SIGNED_PAYLOAD");
  }
  const domain = new TextEncoder().encode(
    "BRM-FUTURE-THEME-CHAIN-RECEIPT-SIGNATURE-V1\0",
  );
  const length = new Uint8Array(4);
  new DataView(length.buffer).setUint32(0, canonicalPayloadBytes.byteLength, false);
  const output = new Uint8Array(domain.length + length.length + canonicalPayloadBytes.length);
  output.set(domain, 0);
  output.set(length, domain.length);
  output.set(canonicalPayloadBytes, domain.length + length.length);
  return output;
}

export function buildSyntheticCanonicalReceiptPayloadV1(input: {
  readonly receipt: FutureThemeChainPublicationReceiptV1;
  readonly issuerId: string;
  readonly keyId: string;
}): SyntheticReceiptCanonicalPayloadV1 {
  const receipt = input.receipt;
  const formulaExpression = receipt.formulaExpression ?? (
    receipt.formulaId === "formula-translation-n-plus-644" ? "n+644" : "n+737"
  );
  return Object.freeze({
    receiptId: receipt.receiptId,
    issuerId: input.issuerId,
    keyId: input.keyId,
    signatureProfileVersion: SYNTHETIC_RECEIPT_SIGNATURE_PROFILE_V1,
    receiptFormat: "BRMFutureThemeChainPublicationReceipt",
    receiptVersion: 1,
    formulaId: receipt.formulaId,
    formulaExpression,
    datasetId: receipt.datasetId,
    revisionId: receipt.revisionId,
    revisionNumber: receipt.revisionNumber,
    publicationId: receipt.publicationId,
    parentRevisionId: receipt.parentRevisionId,
    supersedesRevisionId: receipt.supersedesRevisionId,
    sourceIdentity: receipt.sourceIdentity,
    preparedContentSha256: receipt.preparedContentSha256,
    manifestSha256: receipt.manifestSha256,
    sqliteSha256: receipt.sqliteSha256,
    manifestByteLength: receipt.manifestByteLength,
    sqliteByteLength: receipt.sqliteByteLength,
    productSchemaId: "BRMFutureThemeChainProductSQLite",
    schemaVersion: 1,
    applicationId: receipt.applicationId,
    userVersion: receipt.userVersion,
    publicationStatus: "PUBLISHED",
    publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1",
    publishedAt: receipt.publishedAt,
  });
}

export async function buildSyntheticSignedReceiptEnvelopeV1(input: {
  readonly receipt: FutureThemeChainPublicationReceiptV1;
  readonly issuerId: string;
  readonly keyId: string;
  readonly p256P1363: SyntheticP256P1363ProviderV1;
}): Promise<SyntheticSignedReceiptEnvelopeV1> {
  const receipt = input.receipt;
  if (!isNonEmpty(input.issuerId) || !isNonEmpty(input.keyId)) {
    throw new TypeError("SCHEMA_MISMATCH");
  }
  const payload = buildSyntheticCanonicalReceiptPayloadV1({
    receipt,
    issuerId: input.issuerId,
    keyId: input.keyId,
  });
  const payloadBytes = serializeCanonicalSyntheticReceiptPayloadV1(payload);
  const signatureInput = buildSyntheticReceiptSignatureInputV1(payloadBytes);
  const signature = await input.p256P1363.signP1363(signatureInput);
  if (signature.byteLength !== 64) throw new TypeError("SIGNATURE_LENGTH_INVALID");
  let signatureBytes = "";
  for (const byte of signature) signatureBytes += byte.toString(16).padStart(2, "0");
  return Object.freeze({
    canonicalPayload: payload,
    signatureBytes,
  });
}

export async function verifySyntheticSignedReceiptEnvelopeV1(input: {
  readonly envelope: unknown;
  readonly expectedIssuerId: string;
  readonly expectedKeyId: string;
  readonly p256P1363: Pick<SyntheticP256P1363ProviderV1, "verifyP1363">;
  readonly receipt: FutureThemeChainPublicationReceiptV1;
}): Promise<SyntheticTrustFailureCodeV1> {
  if (input.envelope === null || typeof input.envelope !== "object" ||
      Array.isArray(input.envelope)) return "SCHEMA_MISMATCH";
  const envelope = input.envelope as Record<string, unknown>;
  if (Object.keys(envelope).sort().join(",") !== "canonicalPayload,signatureBytes") {
    return "SCHEMA_MISMATCH";
  }
  if (typeof envelope.signatureBytes !== "string") return "SIGNATURE_ENCODING_INVALID";
  if (!/^[0-9a-f]+$/.test(envelope.signatureBytes)) return "SIGNATURE_ENCODING_INVALID";
  if (envelope.signatureBytes.length !== 128) return "SIGNATURE_LENGTH_INVALID";

  const payload = envelope.canonicalPayload;
  if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
    return "SCHEMA_MISMATCH";
  }
  const canonicalPayload = payload as unknown as SyntheticReceiptCanonicalPayloadV1;
  if (canonicalPayload.signatureProfileVersion !== SYNTHETIC_RECEIPT_SIGNATURE_PROFILE_V1) {
    return "SIGNATURE_PROFILE_MISMATCH";
  }
  if (canonicalPayload.issuerId !== input.expectedIssuerId ||
      canonicalPayload.keyId !== input.expectedKeyId) {
    return "UNKNOWN_ISSUER";
  }
  if (!RECEIPT_IDENTITY_PATTERN.test(canonicalPayload.receiptId)) return "SCHEMA_MISMATCH";
  const canonicalBytes = serializeCanonicalSyntheticReceiptPayloadV1(canonicalPayload);
  const signatureInput = buildSyntheticReceiptSignatureInputV1(canonicalBytes);
  const signature = new Uint8Array(
    envelope.signatureBytes.match(/.{2}/g)!.map((part) => Number.parseInt(part, 16)),
  );
  try {
    const valid = await input.p256P1363.verifyP1363(signatureInput, signature);
    if (!valid) return "INVALID_SIGNATURE";
  } catch {
    return "INVALID_SIGNATURE";
  }

  const rebuiltPayload = buildSyntheticCanonicalReceiptPayloadV1({
    receipt: input.receipt,
    issuerId: input.expectedIssuerId,
    keyId: input.expectedKeyId,
  });
  const rebuiltBytes = serializeCanonicalSyntheticReceiptPayloadV1(rebuiltPayload);
  if (canonicalBytes.length !== rebuiltBytes.length ||
      canonicalBytes.some((byte, index) => byte !== rebuiltBytes[index])) {
    return "NONCANONICAL_SIGNED_PAYLOAD";
  }
  return "NONE";
}

function authorityFailureCode(
  result: Extract<FutureThemeChainAuthorityVerificationResultV1,
    { readonly status: "FEASIBILITY_FAILED" }>,
): SyntheticTrustFailureCodeV1 {
  switch (result.code) {
    case "UNKNOWN_ISSUER": return "UNKNOWN_ISSUER";
    case "DUPLICATE_REGISTRY_ENTRY": return "IDENTITY_CONFLICT";
    case "IDENTITY_CONFLICT": return "IDENTITY_CONFLICT";
    case "HASH_MISMATCH": return "CHECKPOINT_HASH_MISMATCH";
    case "BYTE_LENGTH_MISMATCH": return "CHECKPOINT_HASH_MISMATCH";
    case "SCHEMA_MISMATCH": return "SCHEMA_MISMATCH";
    case "CORRUPT_SNAPSHOT": return "SCHEMA_MISMATCH";
    case "REVOKED_PUBLICATION": return "REVOKED_PUBLICATION";
    case "RECOVERY_REQUIRED": return "RECOVERY_REQUIRED";
    case "STALE_REGISTRY": return "STALE_STATE";
    default: return "REGISTRY_UNAVAILABLE";
  }
}

export async function runSyntheticTrustChainV1(
  input: RunSyntheticTrustChainV1Input,
): Promise<SyntheticTrustChainDecisionV1> {
  if (!input.package || !input.package.receipt ||
      !(input.package.manifestBytes instanceof Uint8Array) ||
      !(input.package.sqliteBytes instanceof Uint8Array)) {
    return failure("SCHEMA_MISMATCH", "A complete synthetic package is required.");
  }

  const syntheticRegistry = input.syntheticRegistry ?? new FutureThemeChainSyntheticRegistryV1();
  const entry: FutureThemeChainSyntheticRegistryEntryV1 = {
    formulaId: input.package.receipt.formulaId,
    datasetId: input.package.receipt.datasetId,
    revisionId: input.package.receipt.revisionId,
    revisionNumber: input.package.receipt.revisionNumber,
    publicationId: input.package.receipt.publicationId,
    productSchemaId: "BRMFutureThemeChainProductSQLite",
    productSchemaVersion: 1,
    manifestSha256: input.package.receipt.manifestSha256,
    sqliteSha256: input.package.receipt.sqliteSha256,
    manifestByteLength: input.package.receipt.manifestByteLength,
    sqliteByteLength: input.package.receipt.sqliteByteLength,
    receiptIdentity: input.package.receipt.receiptId,
    receiptAuthorityClassification: "SYNTHETIC_ONLY",
    immutableAssetLocator: `synthetic://immutable/${input.package.receipt.publicationId}`,
    assetAvailability: "AVAILABLE",
    registryStatus: "ACTIVE",
    publicationState: "PUBLISHED",
    supersedesRevisionId: input.package.receipt.supersedesRevisionId,
    supersededByRevisionId: null,
    currentRelationship: "CURRENT",
  };
  const registration = syntheticRegistry.register(entry);
  if (registration.status === "DUPLICATE_REGISTRY_ENTRY") {
    return failure("IDENTITY_CONFLICT", "Duplicate synthetic Registry identity.");
  }
  if (registration.status === "IDENTITY_CONFLICT") {
    return failure("IDENTITY_CONFLICT", "Synthetic Registry identity conflict.");
  }

  const authoritySha256: FutureThemeChainSha256ProviderV1 = input.sha256.sha256;
  const authority = await verifyFutureThemeChainPublicationAuthorityV1({
    request: {
      kind: "EXACT_REVISION",
      formulaId: input.package.receipt.formulaId,
      datasetId: input.package.receipt.datasetId,
      revisionId: input.package.receipt.revisionId,
      publicationId: input.package.receipt.publicationId,
    },
    registry: syntheticRegistry,
    manifestBytes: input.package.manifestBytes,
    sqliteBytes: input.package.sqliteBytes,
    receipt: input.package.receipt,
    sha256: authoritySha256,
  });
  if (authority.status === "FEASIBILITY_FAILED") {
    return failure(authorityFailureCode(authority), authority.message);
  }

  let signedReceipt: SyntheticSignedReceiptEnvelopeV1;
  try {
    signedReceipt = input.signedReceipt ?? await buildSyntheticSignedReceiptEnvelopeV1({
      receipt: input.package.receipt,
      issuerId: input.issuer.issuerId,
      keyId: input.issuer.keyId,
      p256P1363: input.issuer.p256P1363,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Receipt signing failed.";
    if (message === "SIGNATURE_LENGTH_INVALID") {
      return failure("SIGNATURE_LENGTH_INVALID", "Synthetic Receipt signature length is invalid.");
    }
    return failure("SCHEMA_MISMATCH", message);
  }

  const receiptCode = await verifySyntheticSignedReceiptEnvelopeV1({
    envelope: signedReceipt,
    expectedIssuerId: input.issuer.issuerId,
    expectedKeyId: input.issuer.keyId,
    p256P1363: input.issuer.p256P1363,
    receipt: input.package.receipt,
  });
  if (receiptCode !== "NONE") {
    if (receiptCode === "UNKNOWN_ISSUER") {
      return failure("UNKNOWN_ISSUER", "The synthetic Receipt issuer is unknown.");
    }
    if (receiptCode === "NONCANONICAL_SIGNED_PAYLOAD") {
      return failure("NONCANONICAL_SIGNED_PAYLOAD", "The signed Receipt payload is noncanonical.");
    }
    if (receiptCode === "SIGNATURE_PROFILE_MISMATCH") {
      return failure("SIGNATURE_PROFILE_MISMATCH", "The synthetic Receipt signature profile is unsupported.");
    }
    return failure(receiptCode, "The synthetic Receipt signature verification failed.");
  }

  const issuerRevokedBeforeD08 =
    (input.issuerRevoked as boolean | undefined) === true ||
    (input.issuer.issuerState as "ACTIVE" | "REVOKED" | undefined) === "REVOKED";
  const keyRevokedBeforeD08 =
    (input.keyRevoked as boolean | undefined) === true ||
    (input.issuer.keyState as "ACTIVE" | "SUNSET" | "REVOKED" | undefined) === "REVOKED";
  const keySunsetBeforeD08 =
    (input.keySunset as boolean | undefined) === true ||
    (input.issuer.keyState as "ACTIVE" | "SUNSET" | "REVOKED" | undefined) === "SUNSET";
  const keyUnknownBeforeD08 = (input.keyUnknown as boolean | undefined) === true;

  if (issuerRevokedBeforeD08) {
    return failure("ISSUER_REVOKED", "The synthetic Issuer key is revoked.");
  }
  if (keyRevokedBeforeD08) {
    return failure("KEY_REVOKED", "The synthetic Issuer key is revoked.");
  }
  if (keySunsetBeforeD08) {
    return failure("KEY_SUNSET", "The synthetic Issuer key is sunset.");
  }
  if (keyUnknownBeforeD08) {
    return failure("UNKNOWN_KEY_ID", "The synthetic Issuer key is unknown.");
  }

  const lifecycleEvidence = input.lifecycleEvidence ? [...input.lifecycleEvidence] : [];
  for (const evidence of lifecycleEvidence) {
    if (evidence.registryId !== input.registry.registryId ||
        !isNonEmpty(evidence.lifecycleEvidenceId) ||
        !isNonEmpty(evidence.subjectId) ||
        !SHA256_PATTERN.test(evidence.lifecycleEvidencePayloadHash)) {
      return failure("LIFECYCLE_STATE_UNPROVABLE", "Synthetic Lifecycle Evidence conflicts with the Registry.");
    }
  }

  const checkpointSequence = input.checkpointSequence ?? 1;
  if (input.previousCheckpointId !== undefined &&
      checkpointSequence === 1 &&
      input.previousCheckpointId !== null) {
    return failure("NONCANONICAL_CHECKPOINT_PAYLOAD", "Sequence 1 must have no predecessor.");
  }
  const previousCheckpointId = input.previousCheckpointId ??
    (checkpointSequence === 1 ? null : undefined);
  if (checkpointSequence > 1 && typeof previousCheckpointId !== "string") {
    return failure("REGISTRY_CHAIN_CONFLICT", "A non-first Checkpoint requires a predecessor.");
  }

  let checkpointId: string;
  try {
    checkpointId = input.checkpointId ??
      encodeSyntheticCheckpointId(
        input.checkpointRandom32 ?? new Uint8Array(32).fill(checkpointSequence),
      );
  } catch (error) {
    return failure("SCHEMA_MISMATCH", error instanceof Error ? error.message : "Invalid Checkpoint ID.");
  }

  const snapshotEntry = {
    publicationId: entry.publicationId,
    receiptId: entry.receiptIdentity,
    receiptCanonicalPayloadHash: await input.sha256.sha256(
      serializeCanonicalSyntheticReceiptPayloadV1(signedReceipt.canonicalPayload),
    ),
    formulaId: entry.formulaId,
    datasetId: entry.datasetId,
    revisionId: entry.revisionId,
    revisionNumber: entry.revisionNumber,
    sourceIdentity: input.package.receipt.sourceIdentity,
    preparedContentSha256: input.package.receipt.preparedContentSha256,
    manifestSha256: entry.manifestSha256,
    sqliteSha256: entry.sqliteSha256,
    manifestByteLength: entry.manifestByteLength,
    sqliteByteLength: entry.sqliteByteLength,
    productSchemaId: "BRMFutureThemeChainProductSQLite" as const,
    schemaVersion: 1 as const,
    applicationId: input.package.receipt.applicationId,
    userVersion: 1 as const,
    publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1" as const,
    publicationStatus: "PUBLISHED" as const,
    entryLifecycleState: "ACTIVE" as const,
    publishedAt: input.package.receipt.publishedAt,
  };

  let snapshot: SyntheticCanonicalRegistrySnapshotV1;
  try {
    snapshot = normalizeSyntheticRegistrySnapshotV1({
      snapshotFormat: "BRMFutureThemeChainCanonicalRegistrySnapshot",
      snapshotVersion: 1,
      registryId: input.registry.registryId,
      checkpointSequence,
      entries: [snapshotEntry],
      lifecycleEvidence,
    });
  } catch (error) {
    return failure("SCHEMA_MISMATCH", error instanceof Error ? error.message : "Invalid synthetic snapshot.");
  }

  const canonicalSnapshotBytes = serializeCanonicalSyntheticSnapshotV1(snapshot);
  const actualSnapshotHash = await input.sha256.sha256(canonicalSnapshotBytes);
  if (!SHA256_PATTERN.test(actualSnapshotHash)) {
    return failure("CHECKPOINT_HASH_MISMATCH", "Snapshot hash is not a lowercase SHA-256.");
  }

  let checkpoint: SyntheticRegistryCheckpointV1;
  try {
    checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot,
      checkpointId,
      checkpointSequence,
      previousCheckpointId: previousCheckpointId as string | null,
      registryKeyId: input.registry.keyId,
      registryTrustRootId: input.registry.trustRootId,
      sha256: input.sha256,
      p256P1363: input.registry.p256P1363,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Checkpoint construction failed.";
    return failure("SCHEMA_MISMATCH", message);
  }

  const verificationSnapshot = input.verificationSnapshot ?? snapshot;
  const verificationCheckpoint = input.verificationCheckpoint ?? checkpoint;
  const trustedRegistryKeyId = input.trustedRegistryKeyId ??
    input.expectedRegistryKeyId ??
    input.registry.keyId;
  const trustedRegistryTrustRootId = input.trustedRegistryTrustRootId ??
    input.expectedRegistryTrustRootId ??
    input.registry.trustRootId;
  const checkpointVerification = await verifyTrustedSyntheticRegistryCheckpointV1({
    checkpoint: verificationCheckpoint,
    snapshot: verificationSnapshot,
    registryId: input.registry.registryId,
    expectedRegistryKeyId: trustedRegistryKeyId,
    expectedRegistryTrustRootId: trustedRegistryTrustRootId,
    sha256: input.sha256,
    p256P1363: { verifyP1363: input.registry.p256P1363.verifyP1363 },
  });
  if (checkpointVerification.status === "FAIL") {
    return failure(checkpointVerification.code, "The synthetic Registry Checkpoint verification failed.");
  }

  const publicationRevoked = input.publicationRevoked === true;
  const keyStateUnproven = input.keyStateUnproven === true;
  const unauthorizedRotation = input.unauthorizedRotation === true;
  const issuerRevoked = issuerRevokedBeforeD08;
  const keyRevoked = keyRevokedBeforeD08;
  const keySunset = keySunsetBeforeD08;
  const keyUnknown = keyUnknownBeforeD08;
  const d08ConstructionEpochFailure = input.d08ConstructionEpochFailure === true;
  const partialCommitAmbiguity = input.partialCommitAmbiguity === true;
  const provenRollback = input.provenRollback === true;
  const authenticatedFork = input.authenticatedFork === true;
  const freshnessProven = input.freshnessProven !== false;
  const d03BindingFailure = input.d03BindingFailure === true;
  const d12LifecycleBindingFailure = input.d12LifecycleBindingFailure === true;

  if (publicationRevoked) {
    return failure("REVOKED_PUBLICATION", "The synthetic Publication is revoked.");
  }
  if (keyStateUnproven) {
    return failure("LIFECYCLE_STATE_UNPROVABLE", "Synthetic key lifecycle is unproven.");
  }
  if (unauthorizedRotation) {
    return failure("ROTATION_CONFLICT", "The synthetic key rotation is unauthorized.");
  }

  const d08Code = classifySyntheticD08V1({
    contradictoryLifecycleEvidence: lifecycleEvidence.some((item) =>
      item.lifecycleState === "NOT_PROVEN" ||
      (item.lifecycleEvidenceType === "KEY_REVOCATION" && item.lifecycleState === "ACTIVE"),
    ),
    contradictionType: "ROTATION",
    publicationRevoked,
    issuerRevoked,
    keyRevoked,
    keySunset,
    keyUnknown,
    keyStateUnproven: keyStateUnproven || d08ConstructionEpochFailure,
    registryUnavailable: false,
    partialPublication: partialCommitAmbiguity,
    keyStateChanged: unauthorizedRotation,
    sameKeyActive: !unauthorizedRotation,
    overlapAuthorized: !unauthorizedRotation,
  });
  if (d08Code !== "NONE") {
    if (d08Code === "LIFECYCLE_STATE_UNPROVABLE") {
      return failure(d08Code, "Synthetic lifecycle construction epoch is unprovable.");
    }
    return failure(d08Code, "Synthetic Lifecycle Evidence validation failed.");
  }

  const lifecycleMemberPresent =
    lifecycleEvidence.length === 0 ||
    lifecycleEvidence.every((item) =>
      item.bindingCheckpointId === checkpoint.checkpointId &&
      item.bindingCheckpointSequence === checkpoint.checkpointSequence &&
      item.registryId === input.registry.registryId);
  const d03Code = classifySyntheticD03V1({
    registryNamespaceMatches: snapshot.registryId === input.registry.registryId,
    authenticatedFork,
    completeAuthenticatedChain: previousCheckpointId === null || typeof previousCheckpointId === "string",
    bindingIdInChain: true,
    bindingSequence: checkpoint.checkpointSequence,
    resolvedSequence: snapshot.checkpointSequence,
    predecessorValid: checkpoint.checkpointSequence === 1 || typeof previousCheckpointId === "string",
    snapshotHashValid: true,
    lifecycleMemberPresent,
    provenRollback,
    freshnessProven,
  });
  if (d03Code !== "NONE" || d03BindingFailure) {
    const code = d03BindingFailure
      ? "REGISTRY_CHAIN_CONFLICT"
      : d03Code;
    return failure(code, "Synthetic D03 binding validation failed.");
  }

  const d12Code = classifySyntheticD12V1({
    bindingIdCorrect: lifecycleEvidence.every((item) =>
      item.bindingCheckpointId === checkpoint.checkpointId),
    bindingSequenceCorrect: lifecycleEvidence.every((item) =>
      item.bindingCheckpointSequence === checkpoint.checkpointSequence),
    namespaceMatches: snapshot.registryId === input.registry.registryId,
    snapshotHashValid: true,
    lifecycleMemberPresent,
    provenRollback,
    authenticatedFork,
    predecessorValid: checkpoint.checkpointSequence === 1 || typeof previousCheckpointId === "string",
    freshnessProven,
  });
  if (d12Code !== "NONE" || d12LifecycleBindingFailure) {
    const code = d12LifecycleBindingFailure
      ? "REGISTRY_CHAIN_CONFLICT"
      : d12Code;
    return failure(code, "Synthetic D12 lifecycle binding validation failed.");
  }

  if (partialCommitAmbiguity) {
    return failure("RECOVERY_REQUIRED", "Partial synthetic commit ambiguity.");
  }
  if (provenRollback) {
    return failure("STALE_STATE", "Synthetic Registry rollback is proven.");
  }
  if (authenticatedFork) {
    return failure("REGISTRY_FORK_CONFLICT", "Synthetic Registry checkpoint fork is authenticated.");
  }
  if (!freshnessProven) {
    return failure("FRESHNESS_UNPROVABLE", "Synthetic Registry freshness is unprovable.");
  }

  if (input.registry.keyState === "REVOKED") {
    return failure("KEY_REVOKED", "The synthetic Registry key is revoked.");
  }
  if (input.registry.keyState === "SUNSET") {
    return failure("KEY_SUNSET", "The synthetic Registry key is sunset.");
  }

  return Object.freeze({
    status: "SYNTHETIC_TRUST_FEASIBILITY_PASS",
    formalAuthorityProven: false,
    productionReady: false,
    authority,
    signedReceipt,
    registrySnapshot: snapshot,
    snapshotHash: actualSnapshotHash,
    checkpoint,
    checkpointVerification,
  });
}
