export const SYNTHETIC_TRUST_PROFILE_V1 =
  "BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-P256-SHA256-P1363-V1";

export const SYNTHETIC_CHECKPOINT_FORMAT_V1 =
  "BRMFutureThemeChainRegistryCheckpoint";

export const SYNTHETIC_SNAPSHOT_FORMAT_V1 =
  "BRMFutureThemeChainCanonicalRegistrySnapshot";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const CHECKPOINT_ID_PATTERN = /^BRM-RC1-[a-z2-7]{52}$/;
const UTF8 = new TextEncoder();

export interface SyntheticSha256ProviderV1 {
  readonly sha256: (bytes: Uint8Array) => Promise<string>;
}

export interface SyntheticP256P1363ProviderV1 {
  readonly signP1363: (signatureInput: Uint8Array) => Promise<Uint8Array>;
  readonly verifyP1363: (
    signatureInput: Uint8Array,
    signatureBytes: Uint8Array,
  ) => Promise<boolean>;
}

export type SyntheticRegistryEntryV1 = Readonly<{
  publicationId: string;
  receiptId: string;
  receiptCanonicalPayloadHash: string;
  formulaId: "formula-translation-n-plus-644" | "formula-translation-n-plus-737";
  datasetId: string;
  revisionId: string;
  revisionNumber: number;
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
  publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1";
  publicationStatus: "PUBLISHED";
  entryLifecycleState: "ACTIVE" | "SUPERSEDED" | "REVOKED";
  publishedAt: string;
}>;

export type SyntheticLifecycleEvidenceV1 = Readonly<{
  lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence";
  lifecycleEnvelopeVersion: 1;
  lifecycleEvidenceId: string;
  lifecycleEvidenceType:
    | "KEY_ACTIVATION"
    | "KEY_SUNSET"
    | "KEY_REVOCATION"
    | "ISSUER_REVOCATION"
    | "PUBLICATION_REVOCATION"
    | "ROTATION_OVERLAP";
  subjectType: "ISSUER" | "ISSUER_KEY" | "REGISTRY" | "REGISTRY_KEY" | "PUBLICATION";
  subjectId: string;
  issuerId: string | null;
  keyId: string | null;
  registryId: string;
  bindingCheckpointId: string;
  bindingCheckpointSequence: number;
  previousLifecycleEvidenceId: string | null;
  lifecycleState: "ACTIVE" | "SUNSET" | "REVOKED" | "OVERLAP" | "NOT_PROVEN";
  effectiveAtCheckpointId: string | null;
  effectiveAtCheckpointSequence: number | null;
  sunsetAtCheckpointId: string | null;
  sunsetAtCheckpointSequence: number | null;
  revocationEvidenceId: string | null;
  rotationOverlapEvidenceId: string | null;
  lifecycleEvidencePayloadHash: string;
}>;

export type SyntheticFreshnessEvidenceV1 = Readonly<{
  freshnessEnvelopeFormat: "BRMFutureThemeChainAuthenticatedFreshnessEvidence";
  freshnessEnvelopeVersion: 1;
  freshnessEvidenceId: string;
  registryId: string;
  checkpointId: string;
  checkpointSequence: number;
  registryEntrySnapshotHash: string;
  trustedLowerBoundCheckpointId: string;
  trustedLowerBoundCheckpointSequence: number;
  freshnessState: "CURRENT" | "STALE";
  freshnessEvidencePayloadHash: string;
  signatureBytes: string;
}>;

export type SyntheticCanonicalRegistrySnapshotV1 = Readonly<{
  snapshotFormat: "BRMFutureThemeChainCanonicalRegistrySnapshot";
  snapshotVersion: 1;
  registryId: string;
  checkpointSequence: number;
  entries: readonly SyntheticRegistryEntryV1[];
  lifecycleEvidence: readonly SyntheticLifecycleEvidenceV1[];
}>;

export type SyntheticCheckpointCoreV1 = Readonly<{
  checkpointFormat: "BRMFutureThemeChainRegistryCheckpoint";
  checkpointProfileVersion: typeof SYNTHETIC_TRUST_PROFILE_V1;
  registryId: string;
  checkpointId: string;
  checkpointSequence: number;
  previousCheckpointId: string | null;
  registryEntrySnapshotHash: string;
}>;

export type SyntheticCheckpointAuthenticationEvidenceV1 = Readonly<{
  registryKeyId: string;
  signatureProfileVersion: typeof SYNTHETIC_TRUST_PROFILE_V1;
  signatureBytes: string;
  registryTrustRootId: string;
}>;

export type SyntheticRegistryCheckpointV1 = Readonly<{
  checkpointFormat: "BRMFutureThemeChainRegistryCheckpoint";
  checkpointProfileVersion: typeof SYNTHETIC_TRUST_PROFILE_V1;
  registryId: string;
  checkpointId: string;
  checkpointSequence: number;
  previousCheckpointId: string | null;
  registryEntrySnapshotHash: string;
  checkpointContentHash: string;
  authenticationEvidence: SyntheticCheckpointAuthenticationEvidenceV1;
}>;

export type SyntheticTrustFailureCodeV1 =
  | "SCHEMA_MISMATCH"
  | "UNKNOWN_ISSUER"
  | "ISSUER_KEY_CONFLICT"
  | "SIGNATURE_PROFILE_MISMATCH"
  | "SIGNATURE_ALGORITHM_MISMATCH"
  | "NONCANONICAL_SIGNED_PAYLOAD"
  | "MIXED_PAIR"
  | "NONCANONICAL_SNAPSHOT"
  | "NONCANONICAL_CHECKPOINT_PAYLOAD"
  | "CHECKPOINT_HASH_MISMATCH"
  | "CHECKPOINT_SELF_REFERENCE"
  | "SIGNATURE_LENGTH_INVALID"
  | "SIGNATURE_ENCODING_INVALID"
  | "INVALID_SIGNATURE"
  | "REGISTRY_KEY_MISMATCH"
  | "UNKNOWN_KEY_ID"
  | "REGISTRY_CHAIN_CONFLICT"
  | "REGISTRY_FORK_CONFLICT"
  | "STALE_STATE"
  | "FRESHNESS_UNPROVABLE"
  | "MISSING_ENTRY"
  | "ROTATION_CONFLICT"
  | "IDENTITY_CONFLICT"
  | "REVOKED_PUBLICATION"
  | "ISSUER_REVOKED"
  | "KEY_REVOKED"
  | "KEY_SUNSET"
  | "LIFECYCLE_STATE_UNPROVABLE"
  | "REGISTRY_UNAVAILABLE"
  | "RECOVERY_REQUIRED"
  | "NONE";

function utf8Bytes(value: string): Uint8Array {
  return UTF8.encode(value);
}

function bytesToLowerHex(bytes: Uint8Array): string {
  let result = "";
  for (const byte of bytes) result += byte.toString(16).padStart(2, "0");
  return result;
}

function compareUtf8(left: string, right: string): number {
  const a = utf8Bytes(left);
  const b = utf8Bytes(right);
  const length = Math.min(a.length, b.length);
  for (let index = 0; index < length; index += 1) {
    if (a[index] !== b[index]) return a[index]! - b[index]!;
  }
  return a.length - b.length;
}

function isNfc(value: string): boolean {
  return value.normalize("NFC") === value;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" &&
    value.length > 0 &&
    value.trim().length > 0 &&
    isNfc(value);
}

function isPositiveSafeInteger(value: unknown): value is number {
  return typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0;
}

function exactKeys(value: object, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length &&
    actual.every((key, index) => key === expected[index]);
}

export function encodeSyntheticCheckpointId(random32: Uint8Array): string {
  if (!(random32 instanceof Uint8Array) || random32.byteLength !== 32) {
    throw new TypeError("Synthetic Checkpoint ID requires exactly 32 random bytes.");
  }
  const alphabet = "abcdefghijklmnopqrstuvwxyz234567";
  let bits = 0;
  let bitCount = 0;
  let encoded = "";
  for (const byte of random32) {
    bits = (bits << 8) | byte;
    bitCount += 8;
    while (bitCount >= 5) {
      bitCount -= 5;
      encoded += alphabet[(bits >>> bitCount) & 31];
    }
  }
  if (bitCount > 0) encoded += alphabet[(bits << (5 - bitCount)) & 31];
  if (encoded.length !== 52) throw new TypeError("Synthetic Base32 ID is invalid.");
  const id = `BRM-RC1-${encoded}`;
  if (!CHECKPOINT_ID_PATTERN.test(id)) throw new TypeError("Synthetic Checkpoint ID is invalid.");
  return id;
}

export function validateSyntheticCheckpointId(checkpointId: unknown): boolean {
  return typeof checkpointId === "string" &&
    CHECKPOINT_ID_PATTERN.test(checkpointId);
}

function reconstructEntry(entry: SyntheticRegistryEntryV1): SyntheticRegistryEntryV1 {
  return {
    publicationId: entry.publicationId,
    receiptId: entry.receiptId,
    receiptCanonicalPayloadHash: entry.receiptCanonicalPayloadHash,
    formulaId: entry.formulaId,
    datasetId: entry.datasetId,
    revisionId: entry.revisionId,
    revisionNumber: entry.revisionNumber,
    sourceIdentity: entry.sourceIdentity,
    preparedContentSha256: entry.preparedContentSha256,
    manifestSha256: entry.manifestSha256,
    sqliteSha256: entry.sqliteSha256,
    manifestByteLength: entry.manifestByteLength,
    sqliteByteLength: entry.sqliteByteLength,
    productSchemaId: "BRMFutureThemeChainProductSQLite",
    schemaVersion: 1,
    applicationId: entry.applicationId,
    userVersion: 1,
    publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1",
    publicationStatus: "PUBLISHED",
    entryLifecycleState: entry.entryLifecycleState,
    publishedAt: entry.publishedAt,
  };
}

export function normalizeSyntheticRegistrySnapshotV1(
  value: unknown,
): SyntheticCanonicalRegistrySnapshotV1 {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new TypeError("Synthetic snapshot must be an object.");
  }
  const snapshot = value as Record<string, unknown>;
  if (!exactKeys(snapshot, [
    "snapshotFormat",
    "snapshotVersion",
    "registryId",
    "checkpointSequence",
    "entries",
    "lifecycleEvidence",
  ])) throw new TypeError("SCHEMA_MISMATCH");
  if (snapshot.snapshotFormat !== SYNTHETIC_SNAPSHOT_FORMAT_V1 ||
      snapshot.snapshotVersion !== 1 ||
      !isNonEmptyString(snapshot.registryId) ||
      !isPositiveSafeInteger(snapshot.checkpointSequence) ||
      !Array.isArray(snapshot.entries) ||
      !Array.isArray(snapshot.lifecycleEvidence)) {
    throw new TypeError("SCHEMA_MISMATCH");
  }

  const entryKeys = [
    "publicationId", "receiptId", "receiptCanonicalPayloadHash", "formulaId",
    "datasetId", "revisionId", "revisionNumber", "sourceIdentity",
    "preparedContentSha256", "manifestSha256", "sqliteSha256",
    "manifestByteLength", "sqliteByteLength", "productSchemaId", "schemaVersion",
    "applicationId", "userVersion", "publicationEvidenceMethod",
    "publicationStatus", "entryLifecycleState", "publishedAt",
  ] as const;
  const entries = snapshot.entries.map((raw) => {
    if (raw === null || typeof raw !== "object" || Array.isArray(raw) ||
        !exactKeys(raw, entryKeys)) throw new TypeError("SCHEMA_MISMATCH");
    const entry = raw as unknown as SyntheticRegistryEntryV1;
    for (const key of [
      "publicationId", "receiptId", "receiptCanonicalPayloadHash", "datasetId",
      "revisionId", "sourceIdentity", "preparedContentSha256", "manifestSha256",
      "sqliteSha256", "publishedAt",
    ] as const) {
      if (!isNonEmptyString(entry[key])) throw new TypeError("SCHEMA_MISMATCH");
    }
    if (!SHA256_PATTERN.test(entry.receiptCanonicalPayloadHash) ||
        !SHA256_PATTERN.test(entry.preparedContentSha256) ||
        !SHA256_PATTERN.test(entry.manifestSha256) ||
        !SHA256_PATTERN.test(entry.sqliteSha256) ||
        !isPositiveSafeInteger(entry.revisionNumber) ||
        !isPositiveSafeInteger(entry.manifestByteLength) ||
        !isPositiveSafeInteger(entry.sqliteByteLength) ||
        !isPositiveSafeInteger(entry.applicationId) ||
        entry.schemaVersion !== 1 ||
        entry.userVersion !== 1 ||
        entry.productSchemaId !== "BRMFutureThemeChainProductSQLite" ||
        entry.publicationEvidenceMethod !== "ISOLATED_SQLJS_REOPEN_VERIFIED_V1" ||
        entry.publicationStatus !== "PUBLISHED") {
      throw new TypeError("SCHEMA_MISMATCH");
    }
    return reconstructEntry(entry);
  });

  entries.sort((left, right) =>
    compareUtf8(left.formulaId, right.formulaId) ||
    compareUtf8(left.datasetId, right.datasetId) ||
    compareUtf8(left.revisionId, right.revisionId) ||
    left.revisionNumber - right.revisionNumber ||
    compareUtf8(left.publicationId, right.publicationId) ||
    compareUtf8(left.receiptId, right.receiptId) ||
    compareUtf8(left.receiptCanonicalPayloadHash, right.receiptCanonicalPayloadHash));

  const seenPublicationIds = new Set<string>();
  const seenReceiptIds = new Set<string>();
  for (const entry of entries) {
    if (seenPublicationIds.has(entry.publicationId) ||
        seenReceiptIds.has(entry.receiptId)) {
      throw new TypeError("IDENTITY_CONFLICT");
    }
    seenPublicationIds.add(entry.publicationId);
    seenReceiptIds.add(entry.receiptId);
  }

  const lifecycleEvidence = [...snapshot.lifecycleEvidence] as SyntheticLifecycleEvidenceV1[];
  lifecycleEvidence.sort((left, right) =>
    left.bindingCheckpointSequence - right.bindingCheckpointSequence ||
    compareUtf8(left.bindingCheckpointId, right.bindingCheckpointId) ||
    compareUtf8(left.lifecycleEvidenceId, right.lifecycleEvidenceId) ||
    compareUtf8(left.lifecycleEvidenceType, right.lifecycleEvidenceType) ||
    compareUtf8(left.subjectType, right.subjectType) ||
    compareUtf8(left.subjectId, right.subjectId));

  const lifecycleIds = new Set<string>();
  for (const item of lifecycleEvidence) {
    if (lifecycleIds.has(item.lifecycleEvidenceId)) throw new TypeError("IDENTITY_CONFLICT");
    lifecycleIds.add(item.lifecycleEvidenceId);
  }

  return {
    snapshotFormat: SYNTHETIC_SNAPSHOT_FORMAT_V1,
    snapshotVersion: 1,
    registryId: snapshot.registryId,
    checkpointSequence: snapshot.checkpointSequence,
    entries: Object.freeze(entries),
    lifecycleEvidence: Object.freeze(lifecycleEvidence),
  };
}

export function serializeCanonicalSyntheticSnapshotV1(
  snapshot: SyntheticCanonicalRegistrySnapshotV1,
): Uint8Array {
  const orderedEntries = snapshot.entries.map((entry) => ({
    publicationId: entry.publicationId,
    receiptId: entry.receiptId,
    receiptCanonicalPayloadHash: entry.receiptCanonicalPayloadHash,
    formulaId: entry.formulaId,
    datasetId: entry.datasetId,
    revisionId: entry.revisionId,
    revisionNumber: entry.revisionNumber,
    sourceIdentity: entry.sourceIdentity,
    preparedContentSha256: entry.preparedContentSha256,
    manifestSha256: entry.manifestSha256,
    sqliteSha256: entry.sqliteSha256,
    manifestByteLength: entry.manifestByteLength,
    sqliteByteLength: entry.sqliteByteLength,
    productSchemaId: entry.productSchemaId,
    schemaVersion: entry.schemaVersion,
    applicationId: entry.applicationId,
    userVersion: entry.userVersion,
    publicationEvidenceMethod: entry.publicationEvidenceMethod,
    publicationStatus: entry.publicationStatus,
    entryLifecycleState: entry.entryLifecycleState,
    publishedAt: entry.publishedAt,
  }));
  const orderedLifecycle = snapshot.lifecycleEvidence.map((item) => ({
    lifecycleEnvelopeFormat: item.lifecycleEnvelopeFormat,
    lifecycleEnvelopeVersion: item.lifecycleEnvelopeVersion,
    lifecycleEvidenceId: item.lifecycleEvidenceId,
    lifecycleEvidenceType: item.lifecycleEvidenceType,
    subjectType: item.subjectType,
    subjectId: item.subjectId,
    issuerId: item.issuerId,
    keyId: item.keyId,
    registryId: item.registryId,
    bindingCheckpointId: item.bindingCheckpointId,
    bindingCheckpointSequence: item.bindingCheckpointSequence,
    previousLifecycleEvidenceId: item.previousLifecycleEvidenceId,
    lifecycleState: item.lifecycleState,
    effectiveAtCheckpointId: item.effectiveAtCheckpointId,
    effectiveAtCheckpointSequence: item.effectiveAtCheckpointSequence,
    sunsetAtCheckpointId: item.sunsetAtCheckpointId,
    sunsetAtCheckpointSequence: item.sunsetAtCheckpointSequence,
    revocationEvidenceId: item.revocationEvidenceId,
    rotationOverlapEvidenceId: item.rotationOverlapEvidenceId,
    lifecycleEvidencePayloadHash: item.lifecycleEvidencePayloadHash,
  }));
  const ordered = {
    snapshotFormat: snapshot.snapshotFormat,
    snapshotVersion: snapshot.snapshotVersion,
    registryId: snapshot.registryId,
    checkpointSequence: snapshot.checkpointSequence,
    entries: orderedEntries,
    lifecycleEvidence: orderedLifecycle,
  };
  return utf8Bytes(JSON.stringify(ordered));
}

export function serializeSyntheticCheckpointCoreV1(core: SyntheticCheckpointCoreV1): Uint8Array {
  const ordered = {
    checkpointFormat: SYNTHETIC_CHECKPOINT_FORMAT_V1,
    checkpointProfileVersion: SYNTHETIC_TRUST_PROFILE_V1,
    registryId: core.registryId,
    checkpointId: core.checkpointId,
    checkpointSequence: core.checkpointSequence,
    previousCheckpointId: core.previousCheckpointId,
    registryEntrySnapshotHash: core.registryEntrySnapshotHash,
  };
  return utf8Bytes(JSON.stringify(ordered));
}

export function buildSyntheticCheckpointSignatureInputV1(
  canonicalCoreBytes: Uint8Array,
  checkpointContentHash: string,
): Uint8Array {
  if (!SHA256_PATTERN.test(checkpointContentHash)) {
    throw new TypeError("CHECKPOINT_HASH_MISMATCH");
  }
  const domain = utf8Bytes("BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-SIGNATURE-V1\0");
  const lengthBytes = (value: number): Uint8Array => {
    if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
      throw new TypeError("NONCANONICAL_CHECKPOINT_PAYLOAD");
    }
    const output = new Uint8Array(4);
    new DataView(output.buffer).setUint32(0, value, false);
    return output;
  };
  const output = new Uint8Array(
    domain.length +
    4 +
    canonicalCoreBytes.length +
    4 +
    checkpointContentHash.length,
  );
  let offset = 0;
  const append = (bytes: Uint8Array): void => {
    output.set(bytes, offset);
    offset += bytes.length;
  };
  append(domain);
  append(lengthBytes(canonicalCoreBytes.length));
  append(canonicalCoreBytes);
  append(lengthBytes(checkpointContentHash.length));
  append(utf8Bytes(checkpointContentHash));
  return output;
}

export async function buildSyntheticRegistryCheckpointV1(input: {
  readonly snapshot: SyntheticCanonicalRegistrySnapshotV1;
  readonly checkpointId: string;
  readonly checkpointSequence: number;
  readonly previousCheckpointId: string | null;
  readonly registryKeyId: string;
  readonly registryTrustRootId: string;
  readonly sha256: SyntheticSha256ProviderV1;
  readonly p256P1363: SyntheticP256P1363ProviderV1;
}): Promise<SyntheticRegistryCheckpointV1> {
  if (!validateSyntheticCheckpointId(input.checkpointId) ||
      !isPositiveSafeInteger(input.checkpointSequence)) {
    throw new TypeError("NONCANONICAL_CHECKPOINT_PAYLOAD");
  }
  if (input.checkpointSequence === 1
    ? input.previousCheckpointId !== null
    : typeof input.previousCheckpointId !== "string") {
    throw new TypeError("NONCANONICAL_CHECKPOINT_PAYLOAD");
  }
  const snapshotBytes = serializeCanonicalSyntheticSnapshotV1(input.snapshot);
  const snapshotHash = await input.sha256.sha256(snapshotBytes);
  if (!SHA256_PATTERN.test(snapshotHash)) throw new TypeError("CHECKPOINT_HASH_MISMATCH");

  const core: SyntheticCheckpointCoreV1 = {
    checkpointFormat: SYNTHETIC_CHECKPOINT_FORMAT_V1,
    checkpointProfileVersion: SYNTHETIC_TRUST_PROFILE_V1,
    registryId: input.snapshot.registryId,
    checkpointId: input.checkpointId,
    checkpointSequence: input.checkpointSequence,
    previousCheckpointId: input.previousCheckpointId,
    registryEntrySnapshotHash: snapshotHash,
  };
  const coreBytes = serializeSyntheticCheckpointCoreV1(core);
  const contentHash = await input.sha256.sha256(coreBytes);
  if (!SHA256_PATTERN.test(contentHash)) throw new TypeError("CHECKPOINT_HASH_MISMATCH");
  const signatureInput = buildSyntheticCheckpointSignatureInputV1(coreBytes, contentHash);
  const signature = await input.p256P1363.signP1363(signatureInput);
  if (signature.byteLength !== 64) throw new TypeError("SIGNATURE_LENGTH_INVALID");

  return Object.freeze({
    ...core,
    checkpointContentHash: contentHash,
    authenticationEvidence: Object.freeze({
      registryKeyId: input.registryKeyId,
      signatureProfileVersion: SYNTHETIC_TRUST_PROFILE_V1,
      signatureBytes: bytesToLowerHex(signature),
      registryTrustRootId: input.registryTrustRootId,
    }),
  });
}

export function validateP1363SignatureBytes(signatureBytes: Uint8Array): boolean {
  if (signatureBytes.byteLength !== 64) return false;
  return true;
}

export type SyntheticRegistryCheckpointVerificationResultV1 =
  | Readonly<{
      status: "PASS";
      code: "NONE";
    }>
  | Readonly<{
      status: "FAIL";
      code: Exclude<SyntheticTrustFailureCodeV1, "NONE">;
    }>;

export async function verifySyntheticRegistryCheckpointV1(input: {
  readonly checkpoint: unknown;
  readonly snapshot: unknown;
  readonly sha256: SyntheticSha256ProviderV1;
  readonly p256P1363: SyntheticP256P1363ProviderV1;
  readonly registryId?: string;
  readonly registryKeyId?: string;
  readonly registryTrustRootId?: string;
  readonly expectedRegistryKeyId?: string;
  readonly expectedRegistryTrustRootId?: string;
}): Promise<SyntheticRegistryCheckpointVerificationResultV1> {
  const fail = (
    code: Exclude<SyntheticTrustFailureCodeV1, "NONE">,
  ): SyntheticRegistryCheckpointVerificationResultV1 => Object.freeze({
    status: "FAIL",
    code,
  });

  if (input.checkpoint === null ||
      typeof input.checkpoint !== "object" ||
      Array.isArray(input.checkpoint)) {
    return fail("SCHEMA_MISMATCH");
  }
  const checkpoint = input.checkpoint as Record<string, unknown>;
  if (!exactKeys(checkpoint, [
    "checkpointFormat",
    "checkpointProfileVersion",
    "registryId",
    "checkpointId",
    "checkpointSequence",
    "previousCheckpointId",
    "registryEntrySnapshotHash",
    "checkpointContentHash",
    "authenticationEvidence",
  ])) return fail("SCHEMA_MISMATCH");
  if (checkpoint.checkpointFormat !== SYNTHETIC_CHECKPOINT_FORMAT_V1 ||
      checkpoint.checkpointProfileVersion !== SYNTHETIC_TRUST_PROFILE_V1 ||
      !isNonEmptyString(checkpoint.registryId) ||
      !validateSyntheticCheckpointId(checkpoint.checkpointId) ||
      !isPositiveSafeInteger(checkpoint.checkpointSequence) ||
      !SHA256_PATTERN.test(String(checkpoint.registryEntrySnapshotHash ?? "")) ||
      !SHA256_PATTERN.test(String(checkpoint.checkpointContentHash ?? ""))) {
    return fail("SCHEMA_MISMATCH");
  }
  if (checkpoint.checkpointSequence === 1
    ? checkpoint.previousCheckpointId !== null
    : typeof checkpoint.previousCheckpointId !== "string" ||
      !isNonEmptyString(checkpoint.previousCheckpointId)) {
    return fail("NONCANONICAL_CHECKPOINT_PAYLOAD");
  }
  if (checkpoint.previousCheckpointId !== null &&
      !validateSyntheticCheckpointId(checkpoint.previousCheckpointId)) {
    return fail("SCHEMA_MISMATCH");
  }

  const authentication = checkpoint.authenticationEvidence;
  if (authentication === null ||
      typeof authentication !== "object" ||
      Array.isArray(authentication) ||
      !exactKeys(authentication, [
        "registryKeyId",
        "signatureProfileVersion",
        "signatureBytes",
        "registryTrustRootId",
      ])) return fail("SCHEMA_MISMATCH");
  const evidence = authentication as Record<string, unknown>;
  if (evidence.signatureProfileVersion !== SYNTHETIC_TRUST_PROFILE_V1 ||
      !isNonEmptyString(evidence.registryKeyId) ||
      !isNonEmptyString(evidence.registryTrustRootId) ||
      typeof evidence.signatureBytes !== "string") {
    return fail("SCHEMA_MISMATCH");
  }

  let snapshotValue: SyntheticCanonicalRegistrySnapshotV1;
  try {
    snapshotValue = normalizeSyntheticRegistrySnapshotV1(input.snapshot);
  } catch (error) {
    if (error instanceof Error && error.message === "IDENTITY_CONFLICT") {
      return fail("IDENTITY_CONFLICT");
    }
    return fail("SCHEMA_MISMATCH");
  }

  if (input.registryId !== undefined && input.registryId !== checkpoint.registryId) {
    return fail("REGISTRY_KEY_MISMATCH");
  }
  if (snapshotValue.registryId !== checkpoint.registryId) {
    return fail("REGISTRY_KEY_MISMATCH");
  }
  if (snapshotValue.checkpointSequence !== checkpoint.checkpointSequence) {
    return fail("REGISTRY_CHAIN_CONFLICT");
  }

  const expectedKeyId =
    input.expectedRegistryKeyId ?? input.registryKeyId;
  const expectedTrustRootId =
    input.expectedRegistryTrustRootId ?? input.registryTrustRootId;
  if (expectedKeyId !== undefined && expectedKeyId !== evidence.registryKeyId) {
    return fail("REGISTRY_KEY_MISMATCH");
  }
  if (expectedTrustRootId !== undefined &&
      expectedTrustRootId !== evidence.registryTrustRootId) {
    return fail("REGISTRY_KEY_MISMATCH");
  }

  const snapshotBytes = serializeCanonicalSyntheticSnapshotV1(snapshotValue);
  const snapshotHash = await input.sha256.sha256(snapshotBytes);
  if (!SHA256_PATTERN.test(snapshotHash) ||
      snapshotHash !== checkpoint.registryEntrySnapshotHash) {
    return fail("CHECKPOINT_HASH_MISMATCH");
  }

  const core: SyntheticCheckpointCoreV1 = {
    checkpointFormat: SYNTHETIC_CHECKPOINT_FORMAT_V1,
    checkpointProfileVersion: SYNTHETIC_TRUST_PROFILE_V1,
    registryId: checkpoint.registryId as string,
    checkpointId: checkpoint.checkpointId as string,
    checkpointSequence: checkpoint.checkpointSequence,
    previousCheckpointId: checkpoint.previousCheckpointId as string | null,
    registryEntrySnapshotHash: checkpoint.registryEntrySnapshotHash as string,
  };
  const coreBytes = serializeSyntheticCheckpointCoreV1(core);
  const contentHash = await input.sha256.sha256(coreBytes);
  if (!SHA256_PATTERN.test(contentHash) ||
      contentHash !== checkpoint.checkpointContentHash) {
    return fail("CHECKPOINT_HASH_MISMATCH");
  }

  const signatureHex = evidence.signatureBytes as string;
  if (!/^[0-9a-f]+$/.test(signatureHex)) {
    return fail("SIGNATURE_ENCODING_INVALID");
  }
  if (signatureHex.length !== 128) {
    return fail("SIGNATURE_LENGTH_INVALID");
  }
  const signatureBytes = new Uint8Array(
    signatureHex.match(/.{2}/g)!.map((part) => Number.parseInt(part, 16)),
  );
  if (!validateP1363SignatureBytes(signatureBytes)) {
    return fail("SIGNATURE_LENGTH_INVALID");
  }

  const signatureInput = buildSyntheticCheckpointSignatureInputV1(
    coreBytes,
    contentHash,
  );
  let signatureValid: boolean;
  try {
    signatureValid = await input.p256P1363.verifyP1363(
      signatureInput,
      signatureBytes,
    );
  } catch {
    signatureValid = false;
  }
  if (!signatureValid) return fail("INVALID_SIGNATURE");
  return Object.freeze({
    status: "PASS",
    code: "NONE",
  });
}

export async function verifyTrustedSyntheticRegistryCheckpointV1(input: {
  readonly checkpoint: unknown;
  readonly snapshot: unknown;
  readonly registryId: unknown;
  readonly expectedRegistryKeyId: unknown;
  readonly expectedRegistryTrustRootId: unknown;
  readonly sha256: SyntheticSha256ProviderV1;
  readonly p256P1363: Readonly<Pick<
    SyntheticP256P1363ProviderV1,
    "verifyP1363"
  >>;
}): Promise<SyntheticRegistryCheckpointVerificationResultV1> {
  if (!isNonEmptyString(input.registryId) ||
      !isNonEmptyString(input.expectedRegistryKeyId) ||
      !isNonEmptyString(input.expectedRegistryTrustRootId) ||
      input.sha256 === null ||
      typeof input.sha256 !== "object" ||
      typeof input.sha256.sha256 !== "function" ||
      input.p256P1363 === null ||
      typeof input.p256P1363 !== "object" ||
      typeof input.p256P1363.verifyP1363 !== "function") {
    return Object.freeze({
      status: "FAIL",
      code: "SCHEMA_MISMATCH",
    });
  }

  const verificationProvider: SyntheticP256P1363ProviderV1 = {
    signP1363: async () => {
      throw new TypeError("Trusted verification provider does not authorize signing.");
    },
    verifyP1363: input.p256P1363.verifyP1363,
  };
  return verifySyntheticRegistryCheckpointV1({
    checkpoint: input.checkpoint,
    snapshot: input.snapshot,
    registryId: input.registryId,
    registryKeyId: input.expectedRegistryKeyId,
    registryTrustRootId: input.expectedRegistryTrustRootId,
    expectedRegistryKeyId: input.expectedRegistryKeyId,
    expectedRegistryTrustRootId: input.expectedRegistryTrustRootId,
    sha256: input.sha256,
    p256P1363: verificationProvider,
  });
}

export type SyntheticD03InputV1 = Readonly<{
  registryNamespaceMatches: boolean;
  authenticatedFork: boolean;
  completeAuthenticatedChain: boolean;
  bindingIdInChain: boolean;
  bindingSequence: number;
  resolvedSequence: number;
  predecessorValid: boolean;
  snapshotHashValid: boolean;
  lifecycleMemberPresent: boolean;
  provenRollback: boolean;
  freshnessProven: boolean;
}>;

export function classifySyntheticD03V1(input: SyntheticD03InputV1): SyntheticTrustFailureCodeV1 {
  if (!input.registryNamespaceMatches) return "REGISTRY_KEY_MISMATCH";
  if (input.authenticatedFork) return "REGISTRY_FORK_CONFLICT";
  if (!input.completeAuthenticatedChain) return "FRESHNESS_UNPROVABLE";
  if (!input.bindingIdInChain) return "REGISTRY_CHAIN_CONFLICT";
  if (input.resolvedSequence !== input.bindingSequence) return "REGISTRY_CHAIN_CONFLICT";
  if (!input.predecessorValid) return "REGISTRY_CHAIN_CONFLICT";
  if (!input.snapshotHashValid) return "CHECKPOINT_HASH_MISMATCH";
  if (!input.lifecycleMemberPresent) return "MISSING_ENTRY";
  if (input.provenRollback) return "STALE_STATE";
  if (!input.freshnessProven) return "FRESHNESS_UNPROVABLE";
  return "NONE";
}

export type SyntheticD12InputV1 = Readonly<{
  bindingIdCorrect: boolean;
  bindingSequenceCorrect: boolean;
  namespaceMatches: boolean;
  snapshotHashValid: boolean;
  lifecycleMemberPresent: boolean;
  provenRollback: boolean;
  authenticatedFork: boolean;
  predecessorValid: boolean;
  freshnessProven: boolean;
}>;

export function classifySyntheticD12V1(input: SyntheticD12InputV1): SyntheticTrustFailureCodeV1 {
  if (!input.namespaceMatches) return "REGISTRY_KEY_MISMATCH";
  if (input.authenticatedFork) return "REGISTRY_FORK_CONFLICT";
  if (!input.bindingIdCorrect || !input.bindingSequenceCorrect) return "REGISTRY_CHAIN_CONFLICT";
  if (!input.predecessorValid) return "REGISTRY_CHAIN_CONFLICT";
  if (!input.snapshotHashValid) return "CHECKPOINT_HASH_MISMATCH";
  if (!input.lifecycleMemberPresent) return "MISSING_ENTRY";
  if (input.provenRollback) return "STALE_STATE";
  if (!input.freshnessProven) return "FRESHNESS_UNPROVABLE";
  return "NONE";
}

export type SyntheticD08InputV1 = Readonly<{
  contradictoryLifecycleEvidence: boolean;
  contradictionType: "ROTATION" | "IDENTITY" | null;
  publicationRevoked: boolean;
  issuerRevoked: boolean;
  keyRevoked: boolean;
  keySunset: boolean;
  keyUnknown: boolean;
  keyStateUnproven: boolean;
  registryUnavailable: boolean;
  partialPublication: boolean;
  keyStateChanged: boolean;
  sameKeyActive: boolean;
  overlapAuthorized: boolean;
}>;

export function classifySyntheticD08V1(input: SyntheticD08InputV1): SyntheticTrustFailureCodeV1 {
  if (input.contradictoryLifecycleEvidence) {
    return input.contradictionType === "ROTATION" ? "ROTATION_CONFLICT" : "IDENTITY_CONFLICT";
  }
  if (input.publicationRevoked) return "REVOKED_PUBLICATION";
  if (input.issuerRevoked) return "ISSUER_REVOKED";
  if (input.keyRevoked) return "KEY_REVOKED";
  if (input.keySunset) return "KEY_SUNSET";
  if (input.keyUnknown) return "UNKNOWN_KEY_ID";
  if (input.registryUnavailable) return "REGISTRY_UNAVAILABLE";
  if (input.keyStateUnproven) return "LIFECYCLE_STATE_UNPROVABLE";
  if (input.partialPublication) return "RECOVERY_REQUIRED";
  if (input.keyStateChanged && (!input.sameKeyActive || !input.overlapAuthorized)) {
    return "ROTATION_CONFLICT";
  }
  return "NONE";
}
