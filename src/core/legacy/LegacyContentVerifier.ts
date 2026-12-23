import type { LegacyContentIdentity } from "./LegacyContentIdentity.js";
import { validateLegacyContentIdentity } from "./LegacyContentIdentity.js";
import type { LegacyContentVerification } from "./LegacyContentVerification.js";
import type { Sha256Provider } from "./Sha256Provider.js";

export interface LegacyContentVerifier {
  verify(
    identity: LegacyContentIdentity,
    bytes: Uint8Array,
  ): Promise<LegacyContentVerification>;
}

function normalizeDigest(digest: string): string {
  if (!/^[\da-f]{64}$/i.test(digest)) {
    throw new Error("Sha256Provider must return a 64-character hexadecimal digest.");
  }
  return digest.toLowerCase();
}

export class DefaultLegacyContentVerifier implements LegacyContentVerifier {
  constructor(private readonly sha256Provider: Sha256Provider) {}

  async verify(
    identity: LegacyContentIdentity,
    bytes: Uint8Array,
  ): Promise<LegacyContentVerification> {
    const identityValidation = validateLegacyContentIdentity(identity);
    if (!identityValidation.valid) {
      return {
        status: "invalid-identity",
        identity,
        reason: identityValidation.reason,
      };
    }

    const normalizedIdentity = identityValidation.identity;
    const actualByteLength = bytes.byteLength;
    if (actualByteLength !== normalizedIdentity.byteLength) {
      return {
        status: "length-mismatch",
        identity: normalizedIdentity,
        expectedByteLength: normalizedIdentity.byteLength,
        actualByteLength,
      };
    }

    const actualSha256 = normalizeDigest(
      await this.sha256Provider.digest(bytes),
    );
    if (actualSha256 !== normalizedIdentity.sha256) {
      return {
        status: "hash-mismatch",
        identity: normalizedIdentity,
        expectedSha256: normalizedIdentity.sha256,
        actualSha256,
        actualByteLength,
      };
    }

    return {
      status: "verified",
      identity: normalizedIdentity,
      actualByteLength,
      actualSha256,
    };
  }
}
