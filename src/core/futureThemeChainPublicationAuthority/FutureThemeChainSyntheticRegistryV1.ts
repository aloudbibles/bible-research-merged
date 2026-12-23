import type {
  FutureThemeChainExactRevisionRequestV1,
  FutureThemeChainRegistryLookupResultV1,
  FutureThemeChainSyntheticRegistryEntryV1,
} from "./FutureThemeChainPublicationAuthorityV1.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;

function freezeValue<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) return Object.freeze(value.map((item) => freezeValue(item))) as T;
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
  for (const [key, item] of Object.entries(value as object)) copy[key] = freezeValue(item);
  return Object.freeze(copy) as T;
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function sameImmutableAssetIdentity(
  left: FutureThemeChainSyntheticRegistryEntryV1,
  right: FutureThemeChainSyntheticRegistryEntryV1,
): boolean {
  return left.formulaId === right.formulaId &&
    left.datasetId === right.datasetId &&
    left.revisionId === right.revisionId &&
    left.revisionNumber === right.revisionNumber &&
    left.publicationId === right.publicationId &&
    left.productSchemaId === right.productSchemaId &&
    left.productSchemaVersion === right.productSchemaVersion &&
    left.manifestSha256 === right.manifestSha256 &&
    left.sqliteSha256 === right.sqliteSha256 &&
    left.manifestByteLength === right.manifestByteLength &&
    left.sqliteByteLength === right.sqliteByteLength &&
    left.receiptIdentity === right.receiptIdentity &&
    left.receiptAuthorityClassification === right.receiptAuthorityClassification &&
    left.immutableAssetLocator === right.immutableAssetLocator;
}

export function sameRegistryRecordIdentity(
  left: FutureThemeChainSyntheticRegistryEntryV1,
  right: FutureThemeChainSyntheticRegistryEntryV1,
): boolean {
  return sameImmutableAssetIdentity(left, right) &&
    left.supersedesRevisionId === right.supersedesRevisionId &&
    left.supersededByRevisionId === right.supersededByRevisionId;
}

export function sameRegistryOperationalState(
  left: FutureThemeChainSyntheticRegistryEntryV1,
  right: FutureThemeChainSyntheticRegistryEntryV1,
): boolean {
  return left.assetAvailability === right.assetAvailability &&
    left.registryStatus === right.registryStatus &&
    left.publicationState === right.publicationState &&
    left.currentRelationship === right.currentRelationship;
}

export function sameRegistryRecord(
  left: FutureThemeChainSyntheticRegistryEntryV1,
  right: FutureThemeChainSyntheticRegistryEntryV1,
): boolean {
  return sameRegistryRecordIdentity(left, right) &&
    sameRegistryOperationalState(left, right);
}

export type FutureThemeChainSyntheticRegistryRegisterResultV1 =
  | { readonly status: "REGISTERED"; readonly entry: FutureThemeChainSyntheticRegistryEntryV1 }
  | { readonly status: "DUPLICATE_REGISTRY_ENTRY"; readonly entry: FutureThemeChainSyntheticRegistryEntryV1 }
  | { readonly status: "IDENTITY_CONFLICT"; readonly existing: FutureThemeChainSyntheticRegistryEntryV1; readonly entry: FutureThemeChainSyntheticRegistryEntryV1 };

export class FutureThemeChainSyntheticRegistryV1 {
  private readonly entries: FutureThemeChainSyntheticRegistryEntryV1[] = [];

  register(entry: unknown): FutureThemeChainSyntheticRegistryRegisterResultV1 {
    const validation = validateSyntheticRegistryEntryV1(entry);
    if (!validation.valid) {
      throw new TypeError(`INVALID_SYNTHETIC_REGISTRY_ENTRY:${validation.message}`);
    }
    const frozen = freezeValue(entry) as FutureThemeChainSyntheticRegistryEntryV1;

    for (const existing of this.entries) {
      if (existing.publicationId === frozen.publicationId &&
          (!sameRegistryRecord(existing, frozen))) {
        return { status: "IDENTITY_CONFLICT", existing, entry: frozen };
      }
    }

    for (const existing of this.entries) {
      if (existing.formulaId === frozen.formulaId &&
          existing.datasetId === frozen.datasetId &&
          existing.revisionId === frozen.revisionId &&
          existing.publicationId === frozen.publicationId &&
          sameRegistryRecord(existing, frozen)) {
        return { status: "DUPLICATE_REGISTRY_ENTRY", entry: existing };
      }
      if (existing.formulaId === frozen.formulaId &&
          existing.datasetId === frozen.datasetId &&
          existing.revisionId === frozen.revisionId &&
          existing.publicationId !== frozen.publicationId) {
        return { status: "IDENTITY_CONFLICT", existing, entry: frozen };
      }
    }

    this.entries.push(frozen);
    return { status: "REGISTERED", entry: frozen };
  }

  findExact(request: FutureThemeChainExactRevisionRequestV1): FutureThemeChainRegistryLookupResultV1 {
    if (request.kind !== "EXACT_REVISION") return { status: "NOT_FOUND" };
    const matches = this.entries.filter((entry) =>
      entry.formulaId === request.formulaId &&
      entry.datasetId === request.datasetId &&
      entry.revisionId === request.revisionId &&
      entry.publicationId === request.publicationId,
    );
    if (matches.length === 0) return { status: "NOT_FOUND" };
    if (matches.length > 1) return { status: "DUPLICATE", entries: Object.freeze([...matches]) };
    return { status: "FOUND", entry: matches[0]! };
  }

  list(): readonly FutureThemeChainSyntheticRegistryEntryV1[] {
    return Object.freeze([...this.entries]);
  }
}

export function validateSyntheticRegistryEntryV1(value: unknown):
  | { readonly valid: true }
  | { readonly valid: false; readonly message: string } {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return { valid: false, message: "Registry entry must be an object." };
  }
  const entry = value as Record<string, unknown>;
  const formulaIds = new Set(["formula-translation-n-plus-644", "formula-translation-n-plus-737"]);
  if (!formulaIds.has(entry.formulaId as string)) return { valid: false, message: "Formula identity is unsupported." };
  for (const field of ["datasetId", "revisionId", "publicationId", "receiptIdentity"] as const) {
    if (!isNonEmpty(entry[field])) return { valid: false, message: `${field} must be non-empty.` };
  }
  if (!Number.isSafeInteger(entry.revisionNumber) || (entry.revisionNumber as number) <= 0) {
    return { valid: false, message: "revisionNumber must be positive." };
  }
  if (entry.productSchemaId !== "BRMFutureThemeChainProductSQLite" || entry.productSchemaVersion !== 1) {
    return { valid: false, message: "Product schema identity is unsupported." };
  }
  for (const field of ["manifestSha256", "sqliteSha256"] as const) {
    if (typeof entry[field] !== "string" || !SHA256_PATTERN.test(entry[field])) {
      return { valid: false, message: `${field} must be a lowercase SHA-256.` };
    }
  }
  for (const field of ["manifestByteLength", "sqliteByteLength"] as const) {
    if (!Number.isSafeInteger(entry[field]) || (entry[field] as number) < 0) {
      return { valid: false, message: `${field} must be a non-negative safe integer.` };
    }
  }
  if (entry.receiptAuthorityClassification !== "SYNTHETIC_ONLY") {
    return { valid: false, message: "Only the synthetic authority classification is allowed." };
  }
  if (typeof entry.immutableAssetLocator !== "string" ||
      !entry.immutableAssetLocator.startsWith("synthetic://immutable/")) {
    return { valid: false, message: "Immutable asset locator must use the synthetic locator namespace." };
  }
  if (!["AVAILABLE", "MISSING", "STALE"].includes(entry.assetAvailability as string)) {
    return { valid: false, message: "assetAvailability is invalid." };
  }
  if (!["ACTIVE", "STALE", "RECOVERY_REQUIRED"].includes(entry.registryStatus as string)) {
    return { valid: false, message: "registryStatus is invalid." };
  }
  if (!["PUBLISHED", "SUPERSEDED", "REVOKED", "RECOVERY_REQUIRED"].includes(entry.publicationState as string)) {
    return { valid: false, message: "publicationState is invalid." };
  }
  if (entry.supersedesRevisionId !== null && !isNonEmpty(entry.supersedesRevisionId)) {
    return { valid: false, message: "supersedesRevisionId must be null or non-empty." };
  }
  if (entry.supersededByRevisionId !== null && !isNonEmpty(entry.supersededByRevisionId)) {
    return { valid: false, message: "supersededByRevisionId must be null or non-empty." };
  }
  if (entry.supersedesRevisionId !== null && entry.supersedesRevisionId === entry.revisionId) {
    return { valid: false, message: "A Revision cannot supersede itself." };
  }
  if (entry.supersededByRevisionId !== null && entry.supersededByRevisionId === entry.revisionId) {
    return { valid: false, message: "A Revision cannot be superseded by itself." };
  }
  if (entry.supersedesRevisionId !== null &&
      entry.supersededByRevisionId === entry.supersedesRevisionId) {
    return { valid: false, message: "Predecessor and successor Revision identities conflict." };
  }
  if (!["CURRENT", "NOT_CURRENT", "UNKNOWN"].includes(entry.currentRelationship as string)) {
    return { valid: false, message: "currentRelationship is invalid." };
  }
  if (entry.publicationState === "PUBLISHED") {
    if (entry.currentRelationship === "UNKNOWN") {
      return { valid: false, message: "PUBLISHED entries cannot have an UNKNOWN Current relationship." };
    }
    if (entry.supersededByRevisionId !== null) {
      return { valid: false, message: "PUBLISHED entries cannot have a supersededByRevisionId." };
    }
  }
  if (entry.publicationState === "SUPERSEDED") {
    if (entry.currentRelationship === "CURRENT") {
      return { valid: false, message: "SUPERSEDED entries cannot be CURRENT." };
    }
    if (entry.supersededByRevisionId === null) {
      return { valid: false, message: "SUPERSEDED entries require a successor Revision identity." };
    }
  }
  if (entry.publicationState === "REVOKED" && entry.currentRelationship === "CURRENT") {
    return { valid: false, message: "REVOKED entries cannot be CURRENT." };
  }
  if (entry.publicationState === "RECOVERY_REQUIRED" && entry.currentRelationship === "CURRENT") {
    return { valid: false, message: "RECOVERY_REQUIRED entries cannot be CURRENT." };
  }

  return { valid: true };
}
