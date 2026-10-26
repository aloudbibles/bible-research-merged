import { describe, expect, it, vi } from "vitest";
import {
  validateLegacyContentIdentity,
  type LegacyContentIdentity,
} from "../../../src/core/legacy/LegacyContentIdentity.js";
import { DefaultLegacyContentVerifier } from "../../../src/core/legacy/LegacyContentVerifier.js";
import type { Sha256Provider } from "../../../src/core/legacy/Sha256Provider.js";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";

const encoder = new TextEncoder();
const provider: Sha256Provider = new WebCryptoSha256Provider();

async function digest(bytes: Uint8Array): Promise<string> {
  return provider.digest(bytes);
}

async function createIdentity(
  bytes: Uint8Array,
  overrides: Partial<LegacyContentIdentity> = {},
): Promise<LegacyContentIdentity> {
  return {
    fileName: "synthetic.txt",
    byteLength: bytes.byteLength,
    hashAlgorithm: "SHA-256",
    sha256: await digest(bytes),
    ...overrides,
  };
}

function invalidIdentity(overrides: Record<string, unknown>): LegacyContentIdentity {
  return {
    fileName: "synthetic.txt",
    byteLength: 3,
    hashAlgorithm: "SHA-256",
    sha256: "a".repeat(64),
    ...overrides,
  } as LegacyContentIdentity;
}

describe("LegacyContentIdentity validation", () => {
  const validIdentity: LegacyContentIdentity = {
    fileName: "synthetic.txt",
    byteLength: 0,
    hashAlgorithm: "SHA-256",
    sha256: "a".repeat(64),
  };

  it.each(["", "   "])("rejects empty file name %j", (fileName) => {
    const result = validateLegacyContentIdentity({
      ...validIdentity,
      fileName,
    });

    expect(result.valid).toBe(false);
  });

  it.each([-1, 1.5, Number.NaN])(
    "rejects invalid byte length %s",
    (byteLength) => {
      const result = validateLegacyContentIdentity({
        ...validIdentity,
        byteLength,
      });

      expect(result.valid).toBe(false);
    },
  );

  it("rejects an unsupported runtime hash algorithm", () => {
    const result = validateLegacyContentIdentity(
      invalidIdentity({ hashAlgorithm: "SHA-1" }),
    );

    expect(result.valid).toBe(false);
  });

  it.each(["a".repeat(63), "a".repeat(65), `${"a".repeat(63)}g`])(
    "rejects malformed SHA-256 digest %s",
    (sha256) => {
      const result = validateLegacyContentIdentity({
        ...validIdentity,
        sha256,
      });

      expect(result.valid).toBe(false);
    },
  );

  it("normalizes uppercase digest input to canonical lowercase", () => {
    const result = validateLegacyContentIdentity({
      ...validIdentity,
      sha256: "ABCDEF".repeat(10) + "ABCD",
    });

    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.identity.sha256).toBe(result.identity.sha256.toLowerCase());
      expect(result.identity.sha256).toBe("abcdef".repeat(10) + "abcd");
    }
  });
});

describe("LegacyContentVerifier", () => {
  const verifier = new DefaultLegacyContentVerifier(provider);

  it("verifies exact raw bytes and returns actual length and lowercase digest", async () => {
    const bytes = encoder.encode("abc");
    const identity = await createIdentity(bytes);
    const result = await verifier.verify(identity, bytes);

    expect(result).toEqual({
      status: "verified",
      identity: { ...identity, sha256: identity.sha256.toLowerCase() },
      actualByteLength: 3,
      actualSha256: "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    });
  });

  it("returns hash-mismatch for same-length bytes with one changed byte", async () => {
    const expectedBytes = encoder.encode("abc");
    const changedBytes = encoder.encode("abd");
    const identity = await createIdentity(expectedBytes);
    const result = await verifier.verify(identity, changedBytes);

    expect(result.status).toBe("hash-mismatch");
    if (result.status === "hash-mismatch") {
      expect(result.expectedSha256).toBe(identity.sha256);
      expect(result.actualSha256).toBe(await digest(changedBytes));
    }
  });

  it.each([
    ["added", encoder.encode("abcd")],
    ["removed", encoder.encode("ab")],
  ])("returns length-mismatch for %s bytes", async (_change, bytes) => {
    const identity = await createIdentity(encoder.encode("abc"));
    const noDigest = vi.fn(async () => "a".repeat(64));
    const result = await new DefaultLegacyContentVerifier({
      digest: noDigest,
    }).verify(identity, bytes);

    expect(result.status).toBe("length-mismatch");
    expect(noDigest).not.toHaveBeenCalled();
  });

  it("treats CRLF and LF byte sequences as different content", async () => {
    const crlf = encoder.encode("line1\r\nline2");
    const lf = encoder.encode("line1\nline2");
    const identity = await createIdentity(crlf);
    const result = await verifier.verify(identity, lf);

    expect(result.status).toBe("length-mismatch");
  });

  it("treats BOM and non-BOM byte sequences as different content", async () => {
    const withBom = new Uint8Array([0xef, 0xbb, 0xbf, ...encoder.encode("x")]);
    const withoutBom = encoder.encode("x");
    const identity = await createIdentity(withBom);
    const result = await verifier.verify(identity, withoutBom);

    expect(result.status).toBe("length-mismatch");
  });

  it("does not equate byte sequences from different encodings", async () => {
    const utf8 = new Uint8Array([0xc3, 0xa9]);
    const latin1 = new Uint8Array([0xe9]);
    const identity = await createIdentity(utf8);
    const result = await verifier.verify(identity, latin1);

    expect(result.status).toBe("length-mismatch");
  });

  it("does not mutate the input bytes or identity", async () => {
    const bytes = encoder.encode("abc");
    const identity = await createIdentity(bytes, { sha256: (await digest(bytes)).toUpperCase() });
    const bytesBefore = [...bytes];
    const identityBefore = { ...identity };

    await verifier.verify(identity, bytes);

    expect([...bytes]).toEqual(bytesBefore);
    expect(identity).toEqual(identityBefore);
  });

  it("does not call the provider when the length differs", async () => {
    const spy = vi.fn(async () => "a".repeat(64));
    const identity = await createIdentity(encoder.encode("abc"));

    await new DefaultLegacyContentVerifier({ digest: spy }).verify(
      identity,
      encoder.encode("too long"),
    );

    expect(spy).not.toHaveBeenCalled();
  });

  it("preserves expected and actual hashes on hash mismatch", async () => {
    const expectedBytes = encoder.encode("abc");
    const changedBytes = encoder.encode("abd");
    const identity = await createIdentity(expectedBytes);
    const result = await verifier.verify(identity, changedBytes);

    expect(result).toMatchObject({
      status: "hash-mismatch",
      expectedSha256: identity.sha256,
      actualByteLength: changedBytes.byteLength,
      actualSha256: await digest(changedBytes),
    });
  });

  it("normalizes the provider digest before comparison", async () => {
    const bytes = encoder.encode("abc");
    const sha256 = await digest(bytes);
    const identity = await createIdentity(bytes, { sha256: sha256.toUpperCase() });
    const uppercaseProvider = new DefaultLegacyContentVerifier({
      digest: async () => sha256.toUpperCase(),
    });

    const result = await uppercaseProvider.verify(identity, bytes);

    expect(result.status).toBe("verified");
    if (result.status === "verified") {
      expect(result.actualSha256).toBe(sha256);
      expect(result.identity.sha256).toBe(sha256);
    }
  });

  it("compares digests deterministically", async () => {
    const bytes = encoder.encode("same bytes");
    const identity = await createIdentity(bytes);
    const results = await Promise.all([
      verifier.verify(identity, bytes),
      verifier.verify(identity, bytes),
      verifier.verify(identity, bytes),
    ]);

    expect(results[0]).toEqual(results[1]);
    expect(results[1]).toEqual(results[2]);
  });

  it("propagates unexpected provider failures", async () => {
    const failure = new Error("crypto unavailable");
    const identity = await createIdentity(encoder.encode("abc"));
    const failingVerifier = new DefaultLegacyContentVerifier({
      digest: async () => {
        throw failure;
      },
    });

    await expect(
      failingVerifier.verify(identity, encoder.encode("abc")),
    ).rejects.toBe(failure);
  });

  it("rejects a provider that returns a malformed digest", async () => {
    const identity = await createIdentity(encoder.encode("abc"));
    const malformedProvider = new DefaultLegacyContentVerifier({
      digest: async () => "not-a-digest",
    });

    await expect(
      malformedProvider.verify(identity, encoder.encode("abc")),
    ).rejects.toThrow("64-character hexadecimal digest");
  });
});

describe("WebCryptoSha256Provider", () => {
  it("returns the standard SHA-256 digest for the empty byte sequence", async () => {
    const actual = await provider.digest(new Uint8Array());

    expect(actual).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  it("returns exactly 64 lowercase hexadecimal characters", async () => {
    const actual = await provider.digest(encoder.encode("synthetic"));

    expect(actual).toMatch(/^[\da-f]{64}$/);
  });
});
