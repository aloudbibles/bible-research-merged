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
  validateSyntheticCheckpointId,
  normalizeSyntheticRegistrySnapshotV1,
  serializeCanonicalSyntheticSnapshotV1,
  verifyTrustedSyntheticRegistryCheckpointV1,
  verifySyntheticLifecycleEvidenceChainV1,
  classifySyntheticD03V1,
  classifySyntheticD08V1,
  classifySyntheticD12V1,
  type SyntheticP256P1363ProviderV1,
  type SyntheticSha256ProviderV1,
  type SyntheticCanonicalRegistrySnapshotV1,
  type SyntheticLifecycleEvidenceV1,
  type SyntheticFreshnessEvidenceV1,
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
  readonly trustRootId?: string;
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

export type SyntheticForkEvidenceV1 = Readonly<{
  forkEvidenceFormat: "BRMFutureThemeChainAuthenticatedForkEvidence";
  forkEvidenceVersion: 1;
  forkEvidenceId: string;
  registryId: string;
  checkpointSequence: number;
  leftSnapshot: SyntheticCanonicalRegistrySnapshotV1;
  leftCheckpoint: SyntheticRegistryCheckpointV1;
  rightSnapshot: SyntheticCanonicalRegistrySnapshotV1;
  rightCheckpoint: SyntheticRegistryCheckpointV1;
}>;

export type SyntheticPartialCommitEvidenceV1 = Readonly<{
  partialCommitEnvelopeFormat: "BRMFutureThemeChainAuthenticatedPartialCommitEvidence";
  partialCommitEnvelopeVersion: 1;
  partialCommitEvidenceId: string;
  registryId: string;
  checkpointId: string;
  checkpointSequence: number;
  registryEntrySnapshotHash: string;
  ledgerFinalState: "UNDETERMINABLE";
  partialCommitEvidencePayloadHash: string;
  signatureBytes: string;
}>;

export interface RunSyntheticTrustChainV1Input {
  readonly package: SyntheticTrustPackageV1;
  readonly sha256: SyntheticSha256ProviderV1;
  readonly issuer: SyntheticIssuerTrustRootV1;
  readonly registry: SyntheticRegistryTrustRootV1;
  readonly trustedRegistryKeyId?: string;
  readonly trustedRegistryTrustRootId?: string;
  readonly expectedRegistryKeyId?: string;
  readonly expectedRegistryTrustRootId?: string;
  readonly trustedIssuerId?: string;
  readonly trustedIssuerKeyId?: string;
  readonly trustedIssuerTrustRootId?: string;
  readonly syntheticRegistry?: FutureThemeChainSyntheticRegistryV1;
  readonly signedReceipt?: SyntheticSignedReceiptEnvelopeV1;
  readonly checkpointId?: string;
  readonly checkpointRandom32?: Uint8Array;
  readonly checkpointRandom32Provider?: () => Uint8Array | Promise<Uint8Array>;
  readonly previousCheckpointId?: string | null;
  readonly checkpointSequence?: number;
  readonly lifecycleEvidence?: readonly SyntheticLifecycleEvidenceV1[];
  readonly freshnessEvidence?: SyntheticFreshnessEvidenceV1;
  readonly forkEvidence?: SyntheticForkEvidenceV1;
  readonly partialCommitEvidence?: SyntheticPartialCommitEvidenceV1;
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

function syntheticEvidenceUtf8(value: string): Uint8Array {
  return new TextEncoder().encode(value);
}

function hexToUint8Array(value: string): Uint8Array {
  return new Uint8Array(value.match(/.{2}/g)!.map((part) => Number.parseInt(part, 16)));
}

export interface BuildSyntheticFreshnessEvidenceV1Input {
  readonly freshnessEvidenceId: string;
  readonly registryId: string;
  readonly checkpointId: string;
  readonly checkpointSequence: number;
  readonly registryEntrySnapshotHash: string;
  readonly trustedLowerBoundCheckpointId: string;
  readonly trustedLowerBoundCheckpointSequence: number;
  readonly freshnessState: "CURRENT" | "STALE";
  readonly p256P1363: Pick<SyntheticP256P1363ProviderV1, "signP1363">;
  readonly sha256: Pick<SyntheticSha256ProviderV1, "sha256">;
}

export async function buildSyntheticFreshnessEvidenceV1(
  input: BuildSyntheticFreshnessEvidenceV1Input,
): Promise<SyntheticFreshnessEvidenceV1> {
  if (!isNonEmpty(input.freshnessEvidenceId) ||
      !isNonEmpty(input.registryId) ||
      !validateSyntheticCheckpointId(input.checkpointId) ||
      !validateSyntheticCheckpointId(input.trustedLowerBoundCheckpointId) ||
      !Number.isSafeInteger(input.checkpointSequence) || input.checkpointSequence < 1 ||
      !Number.isSafeInteger(input.trustedLowerBoundCheckpointSequence) ||
      input.trustedLowerBoundCheckpointSequence < 1 ||
      !SHA256_PATTERN.test(input.registryEntrySnapshotHash)) {
    throw new TypeError("SCHEMA_MISMATCH");
  }
  const payload = {
    freshnessEnvelopeFormat: "BRMFutureThemeChainAuthenticatedFreshnessEvidence",
    freshnessEnvelopeVersion: 1,
    freshnessEvidenceId: input.freshnessEvidenceId,
    registryId: input.registryId,
    checkpointId: input.checkpointId,
    checkpointSequence: input.checkpointSequence,
    registryEntrySnapshotHash: input.registryEntrySnapshotHash,
    trustedLowerBoundCheckpointId: input.trustedLowerBoundCheckpointId,
    trustedLowerBoundCheckpointSequence: input.trustedLowerBoundCheckpointSequence,
    freshnessState: input.freshnessState,
  } as const;
  const payloadBytes = syntheticEvidenceUtf8(
    "BRM-FUTURE-THEME-CHAIN-SYNTHETIC-FRESHNESS-EVIDENCE-V1\0" +
    JSON.stringify(payload),
  );
  const freshnessEvidencePayloadHash = await input.sha256.sha256(payloadBytes);
  if (!SHA256_PATTERN.test(freshnessEvidencePayloadHash)) {
    throw new TypeError("SCHEMA_MISMATCH");
  }
  const signature = await input.p256P1363.signP1363(payloadBytes);
  if (signature.byteLength !== 64) throw new TypeError("SIGNATURE_LENGTH_INVALID");
  let signatureBytes = "";
  for (const byte of signature) signatureBytes += byte.toString(16).padStart(2, "0");
  return Object.freeze({
    ...payload,
    freshnessEvidencePayloadHash,
    signatureBytes,
  });
}

export interface BuildSyntheticPartialCommitEvidenceV1Input {
  readonly partialCommitEvidenceId: string;
  readonly registryId: string;
  readonly checkpointId: string;
  readonly checkpointSequence: number;
  readonly registryEntrySnapshotHash: string;
  readonly p256P1363: Pick<SyntheticP256P1363ProviderV1, "signP1363">;
  readonly sha256: Pick<SyntheticSha256ProviderV1, "sha256">;
}

export async function buildSyntheticPartialCommitEvidenceV1(
  input: BuildSyntheticPartialCommitEvidenceV1Input,
): Promise<SyntheticPartialCommitEvidenceV1> {
  if (!isNonEmpty(input.partialCommitEvidenceId) ||
      !isNonEmpty(input.registryId) ||
      !validateSyntheticCheckpointId(input.checkpointId) ||
      !Number.isSafeInteger(input.checkpointSequence) || input.checkpointSequence < 1 ||
      !SHA256_PATTERN.test(input.registryEntrySnapshotHash)) {
    throw new TypeError("SCHEMA_MISMATCH");
  }
  const payload = {
    partialCommitEnvelopeFormat: "BRMFutureThemeChainAuthenticatedPartialCommitEvidence",
    partialCommitEnvelopeVersion: 1,
    partialCommitEvidenceId: input.partialCommitEvidenceId,
    registryId: input.registryId,
    checkpointId: input.checkpointId,
    checkpointSequence: input.checkpointSequence,
    registryEntrySnapshotHash: input.registryEntrySnapshotHash,
    ledgerFinalState: "UNDETERMINABLE",
  } as const;
  const payloadBytes = syntheticEvidenceUtf8(
    "BRM-FUTURE-THEME-CHAIN-SYNTHETIC-PARTIAL-COMMIT-EVIDENCE-V1\0" +
    JSON.stringify(payload),
  );
  const partialCommitEvidencePayloadHash = await input.sha256.sha256(payloadBytes);
  if (!SHA256_PATTERN.test(partialCommitEvidencePayloadHash)) {
    throw new TypeError("SCHEMA_MISMATCH");
  }
  const signature = await input.p256P1363.signP1363(payloadBytes);
  if (signature.byteLength !== 64) throw new TypeError("SIGNATURE_LENGTH_INVALID");
  let signatureBytes = "";
  for (const byte of signature) signatureBytes += byte.toString(16).padStart(2, "0");
  return Object.freeze({
    ...payload,
    partialCommitEvidencePayloadHash,
    signatureBytes,
  });
}

async function verifySyntheticFreshnessEvidenceV1(input: {
  readonly evidence: unknown;
  readonly checkpoint: SyntheticRegistryCheckpointV1;
  readonly snapshotHash: string;
  readonly registryId: string;
  readonly registryKeyId: string;
  readonly p256P1363: Pick<SyntheticP256P1363ProviderV1, "verifyP1363">;
  readonly sha256: Pick<SyntheticSha256ProviderV1, "sha256">;
}): Promise<{ readonly valid: boolean; readonly stale: boolean }> {
  if (input.evidence === null || typeof input.evidence !== "object" || Array.isArray(input.evidence)) {
    return { valid: false, stale: false };
  }
  const evidence = input.evidence as SyntheticFreshnessEvidenceV1;
  if (evidence.freshnessEnvelopeFormat !== "BRMFutureThemeChainAuthenticatedFreshnessEvidence" ||
      evidence.freshnessEnvelopeVersion !== 1 ||
      !isNonEmpty(evidence.freshnessEvidenceId) ||
      evidence.registryId !== input.registryId ||
      evidence.checkpointId !== input.checkpoint.checkpointId ||
      evidence.checkpointSequence !== input.checkpoint.checkpointSequence ||
      evidence.registryEntrySnapshotHash !== input.snapshotHash ||
      !validateSyntheticCheckpointId(evidence.trustedLowerBoundCheckpointId) ||
      !Number.isSafeInteger(evidence.trustedLowerBoundCheckpointSequence) ||
      evidence.trustedLowerBoundCheckpointSequence < 1 ||
      (evidence.freshnessState !== "CURRENT" && evidence.freshnessState !== "STALE") ||
      !SHA256_PATTERN.test(evidence.freshnessEvidencePayloadHash) ||
      typeof evidence.signatureBytes !== "string" ||
      evidence.signatureBytes.length !== 128 ||
      !/^[0-9a-f]{128}$/.test(evidence.signatureBytes)) {
    return { valid: false, stale: false };
  }
  const payload = {
    freshnessEnvelopeFormat: "BRMFutureThemeChainAuthenticatedFreshnessEvidence",
    freshnessEnvelopeVersion: 1,
    freshnessEvidenceId: evidence.freshnessEvidenceId,
    registryId: evidence.registryId,
    checkpointId: evidence.checkpointId,
    checkpointSequence: evidence.checkpointSequence,
    registryEntrySnapshotHash: evidence.registryEntrySnapshotHash,
    trustedLowerBoundCheckpointId: evidence.trustedLowerBoundCheckpointId,
    trustedLowerBoundCheckpointSequence: evidence.trustedLowerBoundCheckpointSequence,
    freshnessState: evidence.freshnessState,
  } as const;
  const payloadBytes = syntheticEvidenceUtf8(
    "BRM-FUTURE-THEME-CHAIN-SYNTHETIC-FRESHNESS-EVIDENCE-V1\0" +
    JSON.stringify(payload),
  );
  const actualHash = await input.sha256.sha256(payloadBytes);
  if (actualHash !== evidence.freshnessEvidencePayloadHash) {
    return { valid: false, stale: false };
  }
  try {
    const valid = await input.p256P1363.verifyP1363(
      payloadBytes,
      hexToUint8Array(evidence.signatureBytes),
    );
    if (!valid) return { valid: false, stale: false };
  } catch {
    return { valid: false, stale: false };
  }
  let stale = evidence.freshnessState === "STALE";
  if (evidence.trustedLowerBoundCheckpointSequence > evidence.checkpointSequence) {
    stale = true;
  } else if (evidence.trustedLowerBoundCheckpointSequence === evidence.checkpointSequence &&
             evidence.trustedLowerBoundCheckpointId !== evidence.checkpointId) {
    stale = true;
  }
  return { valid: true, stale };
}

async function verifySyntheticPartialCommitEvidenceV1(input: {
  readonly evidence: unknown;
  readonly checkpoint: SyntheticRegistryCheckpointV1;
  readonly snapshotHash: string;
  readonly registryId: string;
  readonly p256P1363: Pick<SyntheticP256P1363ProviderV1, "verifyP1363">;
  readonly sha256: Pick<SyntheticSha256ProviderV1, "sha256">;
}): Promise<boolean> {
  if (input.evidence === null || typeof input.evidence !== "object" || Array.isArray(input.evidence)) {
    return false;
  }
  const evidence = input.evidence as SyntheticPartialCommitEvidenceV1;
  if (evidence.partialCommitEnvelopeFormat !== "BRMFutureThemeChainAuthenticatedPartialCommitEvidence" ||
      evidence.partialCommitEnvelopeVersion !== 1 ||
      !isNonEmpty(evidence.partialCommitEvidenceId) ||
      evidence.registryId !== input.registryId ||
      evidence.checkpointId !== input.checkpoint.checkpointId ||
      evidence.checkpointSequence !== input.checkpoint.checkpointSequence ||
      evidence.registryEntrySnapshotHash !== input.snapshotHash ||
      evidence.ledgerFinalState !== "UNDETERMINABLE" ||
      !SHA256_PATTERN.test(evidence.partialCommitEvidencePayloadHash) ||
      typeof evidence.signatureBytes !== "string" ||
      evidence.signatureBytes.length !== 128 ||
      !/^[0-9a-f]{128}$/.test(evidence.signatureBytes)) {
    return false;
  }
  const payload = {
    partialCommitEnvelopeFormat: "BRMFutureThemeChainAuthenticatedPartialCommitEvidence",
    partialCommitEnvelopeVersion: 1,
    partialCommitEvidenceId: evidence.partialCommitEvidenceId,
    registryId: evidence.registryId,
    checkpointId: evidence.checkpointId,
    checkpointSequence: evidence.checkpointSequence,
    registryEntrySnapshotHash: evidence.registryEntrySnapshotHash,
    ledgerFinalState: "UNDETERMINABLE",
  } as const;
  const payloadBytes = syntheticEvidenceUtf8(
    "BRM-FUTURE-THEME-CHAIN-SYNTHETIC-PARTIAL-COMMIT-EVIDENCE-V1\0" +
    JSON.stringify(payload),
  );
  if (await input.sha256.sha256(payloadBytes) !== evidence.partialCommitEvidencePayloadHash) return false;
  try {
    return await input.p256P1363.verifyP1363(
      payloadBytes,
      hexToUint8Array(evidence.signatureBytes),
    );
  } catch {
    return false;
  }
}

async function verifySyntheticForkEvidenceV1(input: {
  readonly evidence: unknown;
  readonly registryId: string;
  readonly registryKeyId: string;
  readonly registryTrustRootId: string;
  readonly sha256: SyntheticSha256ProviderV1;
  readonly p256P1363: SyntheticP256P1363ProviderV1;
}): Promise<boolean> {
  if (input.evidence === null || typeof input.evidence !== "object" || Array.isArray(input.evidence)) {
    return false;
  }
  const evidence = input.evidence as SyntheticForkEvidenceV1;
  if (evidence.forkEvidenceFormat !== "BRMFutureThemeChainAuthenticatedForkEvidence" ||
      evidence.forkEvidenceVersion !== 1 ||
      !isNonEmpty(evidence.forkEvidenceId) ||
      evidence.registryId !== input.registryId ||
      evidence.checkpointSequence < 1 ||
      evidence.leftCheckpoint.registryId !== input.registryId ||
      evidence.rightCheckpoint.registryId !== input.registryId ||
      evidence.leftSnapshot.registryId !== input.registryId ||
      evidence.rightSnapshot.registryId !== input.registryId ||
      evidence.leftCheckpoint.checkpointSequence !== evidence.checkpointSequence ||
      evidence.rightCheckpoint.checkpointSequence !== evidence.checkpointSequence ||
      evidence.leftSnapshot.checkpointSequence !== evidence.checkpointSequence ||
      evidence.rightSnapshot.checkpointSequence !== evidence.checkpointSequence) {
    return false;
  }
  const left = await verifyTrustedSyntheticRegistryCheckpointV1({
    checkpoint: evidence.leftCheckpoint,
    snapshot: evidence.leftSnapshot,
    registryId: input.registryId,
    expectedRegistryKeyId: input.registryKeyId,
    expectedRegistryTrustRootId: input.registryTrustRootId,
    sha256: input.sha256,
    p256P1363: { verifyP1363: input.p256P1363.verifyP1363 },
  });
  const right = await verifyTrustedSyntheticRegistryCheckpointV1({
    checkpoint: evidence.rightCheckpoint,
    snapshot: evidence.rightSnapshot,
    registryId: input.registryId,
    expectedRegistryKeyId: input.registryKeyId,
    expectedRegistryTrustRootId: input.registryTrustRootId,
    sha256: input.sha256,
    p256P1363: { verifyP1363: input.p256P1363.verifyP1363 },
  });
  if (left.status !== "PASS" || right.status !== "PASS") return false;
  return evidence.leftCheckpoint.registryEntrySnapshotHash !==
    evidence.rightCheckpoint.registryEntrySnapshotHash ||
    evidence.leftSnapshot.entries.length !== evidence.rightSnapshot.entries.length ||
    evidence.leftSnapshot.entries.some((entry, index) =>
      JSON.stringify(entry) !== JSON.stringify(evidence.rightSnapshot.entries[index]));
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

  const callerSyntheticRegistry = input.syntheticRegistry ?? new FutureThemeChainSyntheticRegistryV1();
  const stagedSyntheticRegistry = new FutureThemeChainSyntheticRegistryV1();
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
  const registration = stagedSyntheticRegistry.register(entry);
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
    registry: stagedSyntheticRegistry,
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
  if (lifecycleEvidence.length === 0) {
    return failure(
      "LIFECYCLE_STATE_UNPROVABLE",
      "Authenticated synthetic Registry Key Lifecycle Evidence is missing.",
    );
  }
  if (lifecycleEvidence.some((item) =>
    item.lifecycleEvidenceType === "ISSUER_REVOCATION")) {
    if (typeof input.trustedIssuerId !== "string" ||
        input.trustedIssuerId.trim().length === 0 ||
        typeof input.trustedIssuerKeyId !== "string" ||
        input.trustedIssuerKeyId.trim().length === 0 ||
        typeof input.trustedIssuerTrustRootId !== "string" ||
        input.trustedIssuerTrustRootId.trim().length === 0 ||
        input.issuer.p256P1363 === null ||
        typeof input.issuer.p256P1363 !== "object" ||
        typeof input.issuer.p256P1363.verifyP1363 !== "function") {
      return failure(
        "SCHEMA_MISMATCH",
        "Independent trusted Issuer identity and verification provider are required.",
      );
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
    if (input.checkpointId !== undefined) {
      if (!validateSyntheticCheckpointId(input.checkpointId)) {
        throw new TypeError("Synthetic Checkpoint ID is invalid.");
      }
      checkpointId = input.checkpointId;
    } else {
      let random32: Uint8Array;
      if (input.checkpointRandom32 !== undefined) {
        random32 = input.checkpointRandom32;
      } else if (input.checkpointRandom32Provider !== undefined) {
        random32 = await input.checkpointRandom32Provider();
      } else {
        throw new TypeError("Synthetic Checkpoint ID randomness source is required.");
      }
      if (!(random32 instanceof Uint8Array)) {
        throw new TypeError("Synthetic Checkpoint ID random bytes must be a Uint8Array.");
      }
      checkpointId = encodeSyntheticCheckpointId(random32);
    }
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

  if (input.forkEvidence !== undefined) {
    const forkValid = await verifySyntheticForkEvidenceV1({
      evidence: input.forkEvidence,
      registryId: input.registry.registryId,
      registryKeyId: trustedRegistryKeyId,
      registryTrustRootId: trustedRegistryTrustRootId,
      sha256: input.sha256,
      p256P1363: input.registry.p256P1363,
    });
    if (forkValid) {
      return failure("REGISTRY_FORK_CONFLICT", "Authenticated synthetic Registry checkpoints conflict.");
    }
  }

  let freshnessProven = false;
  if (input.freshnessEvidence !== undefined) {
    const freshness = await verifySyntheticFreshnessEvidenceV1({
      evidence: input.freshnessEvidence,
      checkpoint,
      snapshotHash: actualSnapshotHash,
      registryId: input.registry.registryId,
      registryKeyId: trustedRegistryKeyId,
      p256P1363: input.registry.p256P1363,
      sha256: input.sha256,
    });
    if (!freshness.valid) {
      return failure("FRESHNESS_UNPROVABLE", "Synthetic Registry Freshness Evidence is invalid.");
    }
    if (freshness.stale) {
      return failure("STALE_STATE", "The synthetic Registry state is below its trusted freshness lower bound.");
    }
    freshnessProven = true;
  } else {
    return failure("FRESHNESS_UNPROVABLE", "Synthetic Registry Freshness Evidence is missing.");
  }

  const lifecycleChain = await verifySyntheticLifecycleEvidenceChainV1({
    evidence: lifecycleEvidence,
    expectedRegistryId: input.registry.registryId,
    expectedRegistryKeyId: trustedRegistryKeyId,
    expectedRegistryTrustRootId: trustedRegistryTrustRootId,
    trustedIssuerId: input.trustedIssuerId,
    trustedIssuerKeyId: input.trustedIssuerKeyId,
    trustedIssuerTrustRootId: input.trustedIssuerTrustRootId,
    trustedVerificationProvider: {
      verifyP1363: input.registry.p256P1363.verifyP1363,
    },
    trustedIssuerVerificationProvider: {
      verifyP1363: input.issuer.p256P1363.verifyP1363,
    },
    sha256: input.sha256,
    checkpoint,
    snapshot,
  });
  if (lifecycleChain.status !== "PASS") {
    return failure(
      lifecycleChain.code,
      "The authenticated synthetic Lifecycle Evidence chain verification failed.",
    );
  }

  const publicationRevoked =
    input.publicationRevoked === true ||
    lifecycleEvidence.some((item) =>
      item.lifecycleEvidenceType === "PUBLICATION_REVOCATION" &&
      item.subjectType === "PUBLICATION" &&
      item.lifecycleState === "REVOKED");
  const keyStateUnproven = input.keyStateUnproven === true;
  const issuerRevoked =
    issuerRevokedBeforeD08 ||
    lifecycleEvidence.some((item) =>
      item.lifecycleEvidenceType === "ISSUER_REVOCATION" &&
      item.subjectType === "ISSUER" &&
      item.lifecycleState === "REVOKED");
  const keyRevocationEvidence = lifecycleEvidence.some((item) =>
    item.lifecycleEvidenceType === "KEY_REVOCATION" &&
    item.subjectType === "REGISTRY_KEY" &&
    item.lifecycleState === "REVOKED");
  const keyRevoked = keyRevokedBeforeD08 || keyRevocationEvidence;
  const keySunset =
    keySunsetBeforeD08 ||
    lifecycleEvidence.some((item) =>
      item.lifecycleEvidenceType === "KEY_SUNSET" &&
      item.subjectType === "REGISTRY_KEY" &&
      item.lifecycleState === "SUNSET");
  const keyUnknown = keyUnknownBeforeD08;
  const keyActivationEvidence = lifecycleEvidence.filter((item) =>
    item.lifecycleEvidenceType === "KEY_ACTIVATION" &&
    item.subjectType === "REGISTRY_KEY");
  const rotationOverlapEvidence = lifecycleEvidence.some((item) =>
    item.lifecycleEvidenceType === "ROTATION_OVERLAP" &&
    item.lifecycleState === "OVERLAP");
  const unauthorizedRotation =
    keyActivationEvidence.some((item) =>
      item.keyId !== null &&
      item.keyId !== input.registry.keyId &&
      item.subjectId !== input.registry.keyId) &&
    !rotationOverlapEvidence;

  if (publicationRevoked) {
    return failure("REVOKED_PUBLICATION", "The synthetic Publication is revoked.");
  }
  if (keyStateUnproven) {
    return failure("LIFECYCLE_STATE_UNPROVABLE", "Synthetic key lifecycle is unproven.");
  }
  if (unauthorizedRotation) {
    return failure("ROTATION_CONFLICT", "The synthetic key rotation is unauthorized.");
  }

  if (lifecycleEvidence.some((item) => item.lifecycleState === "NOT_PROVEN")) {
    return failure("LIFECYCLE_STATE_UNPROVABLE", "Synthetic lifecycle construction epoch is unprovable.");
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
    keyStateUnproven,
    registryUnavailable: false,
    partialPublication: false,
    keyStateChanged: unauthorizedRotation,
    sameKeyActive: !unauthorizedRotation,
    overlapAuthorized: !unauthorizedRotation || rotationOverlapEvidence,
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
    authenticatedFork: false,
    completeAuthenticatedChain: previousCheckpointId === null || typeof previousCheckpointId === "string",
    bindingIdInChain: lifecycleEvidence.every((item) =>
      item.bindingCheckpointId === checkpoint.checkpointId),
    bindingSequence: checkpoint.checkpointSequence,
    resolvedSequence: snapshot.checkpointSequence,
    predecessorValid: checkpoint.checkpointSequence === 1 || typeof previousCheckpointId === "string",
    snapshotHashValid: true,
    lifecycleMemberPresent: true,
    provenRollback: false,
    freshnessProven,
  });
  if (d03Code !== "NONE") {
    return failure(d03Code, "Synthetic D03 binding validation failed.");
  }

  const d12Code = classifySyntheticD12V1({
    bindingIdCorrect: lifecycleEvidence.every((item) =>
      item.bindingCheckpointId === checkpoint.checkpointId),
    bindingSequenceCorrect: lifecycleEvidence.every((item) =>
      item.bindingCheckpointSequence === checkpoint.checkpointSequence),
    namespaceMatches: snapshot.registryId === input.registry.registryId,
    snapshotHashValid: true,
    lifecycleMemberPresent: true,
    provenRollback: false,
    authenticatedFork: false,
    predecessorValid: checkpoint.checkpointSequence === 1 || typeof previousCheckpointId === "string",
    freshnessProven,
  });
  if (d12Code !== "NONE") {
    return failure(d12Code, "Synthetic D12 lifecycle binding validation failed.");
  }

  if (input.partialCommitEvidence !== undefined) {
    const partialCommitValid = await verifySyntheticPartialCommitEvidenceV1({
      evidence: input.partialCommitEvidence,
      checkpoint,
      snapshotHash: actualSnapshotHash,
      registryId: input.registry.registryId,
      p256P1363: input.registry.p256P1363,
      sha256: input.sha256,
    });
    if (!partialCommitValid) {
      return failure("RECOVERY_REQUIRED", "Synthetic partial commit evidence is ambiguous.");
    }
    return failure("RECOVERY_REQUIRED", "Synthetic Registry commit final state is not determined.");
  }

  if (input.registry.keyState === "REVOKED") {
    return failure("KEY_REVOKED", "The synthetic Registry key is revoked.");
  }
  if (input.registry.keyState === "SUNSET") {
    return failure("KEY_SUNSET", "The synthetic Registry key is sunset.");
  }

  const finalRegistration = callerSyntheticRegistry.register(entry);
  if (finalRegistration.status === "DUPLICATE_REGISTRY_ENTRY") {
    return failure("IDENTITY_CONFLICT", "Duplicate synthetic Registry identity.");
  }
  if (finalRegistration.status === "IDENTITY_CONFLICT") {
    return failure("IDENTITY_CONFLICT", "Synthetic Registry identity conflict.");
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
