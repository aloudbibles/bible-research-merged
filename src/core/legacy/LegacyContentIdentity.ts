export interface LegacyContentIdentity {
  readonly fileName: string;
  readonly byteLength: number;
  readonly hashAlgorithm: "SHA-256";
  readonly sha256: string;
}

export type LegacyContentIdentityValidation =
  | {
      readonly valid: true;
      readonly identity: LegacyContentIdentity;
    }
  | {
      readonly valid: false;
      readonly identity: LegacyContentIdentity;
      readonly reason: string;
    };

export function validateLegacyContentIdentity(
  identity: LegacyContentIdentity,
): LegacyContentIdentityValidation {
  if (typeof identity.fileName !== "string" || identity.fileName.trim() === "") {
    return {
      valid: false,
      identity,
      reason: "fileName must not be empty or whitespace-only.",
    };
  }

  if (!Number.isInteger(identity.byteLength) || identity.byteLength < 0) {
    return {
      valid: false,
      identity,
      reason: "byteLength must be a non-negative integer.",
    };
  }

  if (identity.hashAlgorithm !== "SHA-256") {
    return {
      valid: false,
      identity,
      reason: 'hashAlgorithm must be "SHA-256".',
    };
  }

  if (
    typeof identity.sha256 !== "string" ||
    !/^[\da-f]{64}$/i.test(identity.sha256)
  ) {
    return {
      valid: false,
      identity,
      reason: "sha256 must contain exactly 64 hexadecimal characters.",
    };
  }

  return {
    valid: true,
    identity: Object.freeze({
      fileName: identity.fileName,
      byteLength: identity.byteLength,
      hashAlgorithm: "SHA-256",
      sha256: identity.sha256.toLowerCase(),
    }),
  };
}
