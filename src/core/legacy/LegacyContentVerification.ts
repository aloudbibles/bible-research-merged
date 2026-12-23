import type { LegacyContentIdentity } from "./LegacyContentIdentity.js";

/**
 * SHA-256 verification establishes byte identity and detects changed content,
 * protecting offsets from being used with stale text. It does not encrypt,
 * control access, provide DRM, identify an author, prevent modification, or
 * establish textual or theological correctness.
 */
export type LegacyContentVerification =
  | {
      readonly status: "verified";
      readonly identity: LegacyContentIdentity;
      readonly actualByteLength: number;
      readonly actualSha256: string;
    }
  | {
      readonly status: "invalid-identity";
      readonly identity: LegacyContentIdentity;
      readonly reason: string;
    }
  | {
      readonly status: "length-mismatch";
      readonly identity: LegacyContentIdentity;
      readonly expectedByteLength: number;
      readonly actualByteLength: number;
    }
  | {
      readonly status: "hash-mismatch";
      readonly identity: LegacyContentIdentity;
      readonly expectedSha256: string;
      readonly actualSha256: string;
      readonly actualByteLength: number;
    };
