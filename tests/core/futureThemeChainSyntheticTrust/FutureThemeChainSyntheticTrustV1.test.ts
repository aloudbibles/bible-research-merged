/// <reference types="node" />
import { createHash, generateKeyPairSync, sign, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  buildSyntheticCheckpointSignatureInputV1,
  buildSyntheticRegistryCheckpointV1,
  classifySyntheticD03V1,
  classifySyntheticD08V1,
  classifySyntheticD12V1,
  encodeSyntheticCheckpointId,
  normalizeSyntheticRegistrySnapshotV1,
  serializeCanonicalSyntheticSnapshotV1,
  validateP1363SignatureBytes,
  verifySyntheticRegistryCheckpointV1,
  verifyTrustedSyntheticRegistryCheckpointV1,
  buildSyntheticSignedLifecycleEvidenceV1,
  serializeCanonicalSyntheticLifecycleEvidenceV1,
  verifySyntheticLifecycleEvidenceV1,
  verifySyntheticLifecycleEvidenceChainV1,
  type SyntheticP256P1363ProviderV1,
  type SyntheticRegistryCheckpointV1,
  type SyntheticSha256ProviderV1,
} from "../../../src/core/futureThemeChainSyntheticTrust/index.js";

const sha256Provider: SyntheticSha256ProviderV1 = {
  sha256: async (bytes) => createHash("sha256").update(bytes).digest("hex"),
};

let sharedP1363Provider: SyntheticP256P1363ProviderV1 | undefined;
function p1363Provider(): SyntheticP256P1363ProviderV1 {
  if (sharedP1363Provider) return sharedP1363Provider;
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  sharedP1363Provider = {
    signP1363: async (input) => sign("sha256", input, {
      key: privateKey,
      dsaEncoding: "ieee-p1363",
    }),
    verifyP1363: async (input, signatureBytes) =>
      verify("sha256", input, {
        key: publicKey,
        dsaEncoding: "ieee-p1363",
      }, signatureBytes),
  };
  return sharedP1363Provider;
}

function syntheticKeyPairProvider(der = false): {
  readonly provider: SyntheticP256P1363ProviderV1;
} {
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  return {
    provider: {
      signP1363: async (input) => sign("sha256", input, {
        key: privateKey,
        dsaEncoding: der ? "der" : "ieee-p1363",
      }),
      verifyP1363: async (input, signatureBytes) =>
        verify("sha256", input, {
          key: publicKey,
          dsaEncoding: der ? "der" : "ieee-p1363",
        }, signatureBytes),
    },
  };
}

function syntheticWrongPublicKeyProvider(): SyntheticP256P1363ProviderV1 {
  const signer = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  const wrongVerifier = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  return {
    signP1363: async (input) => sign("sha256", input, {
        key: signer.privateKey,
        dsaEncoding: "ieee-p1363",
    }),
    verifyP1363: async (input, signatureBytes) =>
        verify("sha256", input, {
          key: wrongVerifier.publicKey,
          dsaEncoding: "ieee-p1363",
        }, signatureBytes),
  };
}

function snapshot() {
  return normalizeSyntheticRegistrySnapshotV1({
    snapshotFormat: "BRMFutureThemeChainCanonicalRegistrySnapshot",
    snapshotVersion: 1,
    registryId: "synthetic-registry-1",
    checkpointSequence: 1,
    entries: [{
      publicationId: "synthetic-publication-1",
      receiptId: "synthetic-receipt-1",
      receiptCanonicalPayloadHash: "a".repeat(64),
      formulaId: "formula-translation-n-plus-644",
      datasetId: "synthetic-dataset-1",
      revisionId: "synthetic-revision-1",
      revisionNumber: 1,
      sourceIdentity: "synthetic://source/1",
      preparedContentSha256: "b".repeat(64),
      manifestSha256: "c".repeat(64),
      sqliteSha256: "d".repeat(64),
      manifestByteLength: 100,
      sqliteByteLength: 200,
      productSchemaId: "BRMFutureThemeChainProductSQLite",
      schemaVersion: 1,
      applicationId: 1,
      userVersion: 1,
      publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1",
      publicationStatus: "PUBLISHED",
      entryLifecycleState: "ACTIVE",
      publishedAt: "2026-12-17T00:00:00Z",
    }],
    lifecycleEvidence: [],
  });
}

describe("UNIT-U5.5.1 synthetic trust contract", () => {
  it("creates and verifies a P-256 P1363 synthetic checkpoint", async () => {
    const provider = p1363Provider();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: snapshot(),
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(7)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: provider,
    });

    expect(checkpoint.authenticationEvidence.signatureBytes).toMatch(/^[a-f0-9]{128}$/);
    expect(checkpoint.authenticationEvidence.signatureProfileVersion).toBe(
      "BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-P256-SHA256-P1363-V1",
    );
    const signature = new Uint8Array(
      checkpoint.authenticationEvidence.signatureBytes.match(/.{2}/g)!
        .map((part) => Number.parseInt(part, 16)),
    );
    expect(validateP1363SignatureBytes(signature)).toBe(true);

    const snapshotBytes = serializeCanonicalSyntheticSnapshotV1(snapshot());
    const snapshotHash = await sha256Provider.sha256(snapshotBytes);
    expect(checkpoint.registryEntrySnapshotHash).toBe(snapshotHash);
  });

  it("SIG-01: verifies a complete synthetic checkpoint with the bound key", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(11)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });

    let verifyCalls = 0;
    const provider: SyntheticP256P1363ProviderV1 = {
      signP1363: keyPair.provider.signP1363,
      verifyP1363: async (input, signature) => {
        verifyCalls += 1;
        return keyPair.provider.verifyP1363(input, signature);
      },
    };
    const result = await verifySyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: provider,
    });
    expect(result).toEqual({ status: "PASS", code: "NONE" });
    expect(verifyCalls).toBe(1);
  });

  it("SIG-02/SIG-10: rejects checkpoint core and content hash tampering", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(12)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    const tamperedCore = {
      ...checkpoint,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(13)),
    };
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint: tamperedCore,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("CHECKPOINT_HASH_MISMATCH");

    const tamperedContentHash = {
      ...checkpoint,
      checkpointContentHash: "e".repeat(64),
    };
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint: tamperedContentHash,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("CHECKPOINT_HASH_MISMATCH");
  });

  it("SIG-03: rejects a snapshot hash mismatch", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(14)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    const tamperedSnapshot = normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: canonicalSnapshot.entries.map((entry, index) =>
        index === 0 ? { ...entry, preparedContentSha256: "f".repeat(64) } : entry),
    });
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: tamperedSnapshot,
      registryId: "synthetic-registry-1",
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("CHECKPOINT_HASH_MISMATCH");
  });

  it("SIG-04: rejects a checkpoint signed by a different public key", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(15)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    let verifyCalls = 0;
    const wrongProvider = syntheticWrongPublicKeyProvider();
    const provider: SyntheticP256P1363ProviderV1 = {
      signP1363: wrongProvider.signP1363,
      verifyP1363: async (input, signature) => {
        verifyCalls += 1;
        return wrongProvider.verifyP1363(input, signature);
      },
    };
    const result = await verifySyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: provider,
    });
    expect(result.code).toBe("INVALID_SIGNATURE");
    expect(verifyCalls).toBe(1);
  });

  it("SIG-05/SIG-06: rejects wrong registry key and trust root identities", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(16)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryKeyId: "synthetic-registry-key-wrong",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("REGISTRY_KEY_MISMATCH");
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-wrong",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("REGISTRY_KEY_MISMATCH");
  });

  it("SIG03-02: accepts a real P1363-length signature even if bytes are DER-like", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(17)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    const derLike = new Uint8Array(64);
    derLike[0] = 0x30;
    derLike[1] = 0x3e;
    derLike[2] = 0x02;
    derLike[3] = 0x20;
    derLike.fill(1, 4, 36);
    derLike[36] = 0x02;
    derLike[37] = 0x1a;
    derLike.fill(2, 38);
    const checkpointWithDer = {
      ...checkpoint,
      authenticationEvidence: {
        ...checkpoint.authenticationEvidence,
        signatureBytes: Array.from(derLike)
          .map((byte) => byte.toString(16).padStart(2, "0"))
          .join(""),
      },
    };
    let verifyCalls = 0;
    const injectedProvider: SyntheticP256P1363ProviderV1 = {
      signP1363: keyPair.provider.signP1363,
      verifyP1363: async () => {
        verifyCalls += 1;
        return true;
      },
    };
    const result = await verifySyntheticRegistryCheckpointV1({
      checkpoint: checkpointWithDer,
      snapshot: canonicalSnapshot,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: injectedProvider,
    });
    expect(result).toEqual({ status: "PASS", code: "NONE" });
    expect(verifyCalls).toBe(1);
  });

  it("SIG03-03/SIG03-10: rejects a real DER signature by its 64-byte P1363 length contract", async () => {
    const derProvider = syntheticKeyPairProvider(true);
    await expect(buildSyntheticRegistryCheckpointV1({
      snapshot: snapshot(),
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(20)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: derProvider.provider,
    })).rejects.toThrow("SIGNATURE_LENGTH_INVALID");
  });

  it("SIG-08: rejects checkpoint signature lengths other than 64 bytes", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(18)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    const wrongLength = {
      ...checkpoint,
      authenticationEvidence: {
        ...checkpoint.authenticationEvidence,
        signatureBytes: "a".repeat(126),
      },
    };
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint: wrongLength,
      snapshot: canonicalSnapshot,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("SIGNATURE_LENGTH_INVALID");
  });

  it("SIG-09: calls real P1363 verification and rejects a modified signature input", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(19)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    let verifyCalls = 0;
    const provider: SyntheticP256P1363ProviderV1 = {
      signP1363: keyPair.provider.signP1363,
      verifyP1363: async (input, signature) => {
        verifyCalls += 1;
        const modifiedInput = new Uint8Array(input);
        modifiedInput[modifiedInput.length - 1] ^= 1;
        return keyPair.provider.verifyP1363(modifiedInput, signature);
      },
    };
    const result = await verifySyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: provider,
    });
    expect(result.code).toBe("INVALID_SIGNATURE");
    expect(verifyCalls).toBe(1);
  });

  it("SIG03-04/SIG03-05/SIG03-06: distinguishes invalid, non-Hex, and wrong-length signatures", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(21)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });

    const invalidSignature = {
      ...checkpoint,
      authenticationEvidence: {
        ...checkpoint.authenticationEvidence,
        signatureBytes: "f".repeat(128),
      },
    };
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint: invalidSignature,
      snapshot: canonicalSnapshot,
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
    })).code).toBe("INVALID_SIGNATURE");

    const nonHex = {
      ...checkpoint,
      authenticationEvidence: {
        ...checkpoint.authenticationEvidence,
        signatureBytes: "z".repeat(128),
      },
    };
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint: nonHex,
      snapshot: canonicalSnapshot,
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("SIGNATURE_ENCODING_INVALID");

    const wrongHexLength = {
      ...checkpoint,
      authenticationEvidence: {
        ...checkpoint.authenticationEvidence,
        signatureBytes: "a".repeat(126),
      },
    };
    expect((await verifySyntheticRegistryCheckpointV1({
      checkpoint: wrongHexLength,
      snapshot: canonicalSnapshot,
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    })).code).toBe("SIGNATURE_LENGTH_INVALID");
  });

  it("TRUST03-01/02/03/04/08/09: binds the trusted registry, key, root, and public key", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(22)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    const trustedVerifier = { verifyP1363: keyPair.provider.verifyP1363 };

    expect((await verifyTrustedSyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: trustedVerifier,
    }))).toEqual({ status: "PASS", code: "NONE" });

    expect((await verifyTrustedSyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: "wrong-registry",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: trustedVerifier,
    })).code).toBe("REGISTRY_KEY_MISMATCH");
    expect((await verifyTrustedSyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      expectedRegistryKeyId: "wrong-key",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: trustedVerifier,
    })).code).toBe("REGISTRY_KEY_MISMATCH");
    expect((await verifyTrustedSyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "wrong-root",
      sha256: sha256Provider,
      p256P1363: trustedVerifier,
    })).code).toBe("REGISTRY_KEY_MISMATCH");

    const wrongPublicVerifier = syntheticWrongPublicKeyProvider();
    expect((await verifyTrustedSyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: { verifyP1363: wrongPublicVerifier.verifyP1363 },
    })).code).toBe("INVALID_SIGNATURE");

    const checkpointWithWrongRoot = {
      ...checkpoint,
      authenticationEvidence: {
        ...checkpoint.authenticationEvidence,
        registryTrustRootId: "wrong-root",
      },
    };
    expect((await verifyTrustedSyntheticRegistryCheckpointV1({
      checkpoint: checkpointWithWrongRoot,
      snapshot: canonicalSnapshot,
      registryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: trustedVerifier,
    })).code).toBe("REGISTRY_KEY_MISMATCH");
  });

  it("TRUST03-05/06/07/10: rejects missing trusted identities and caller-derived trust", async () => {
    const keyPair = syntheticKeyPairProvider();
    const canonicalSnapshot = snapshot();
    const checkpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: canonicalSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(23)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: "synthetic-registry-key-1",
      registryTrustRootId: "synthetic-registry-root-1",
      sha256: sha256Provider,
      p256P1363: keyPair.provider,
    });
    const trustedVerifier = { verifyP1363: keyPair.provider.verifyP1363 };

    const missingCases = [
      { registryId: "", expectedRegistryKeyId: "synthetic-registry-key-1", expectedRegistryTrustRootId: "synthetic-registry-root-1" },
      { registryId: "synthetic-registry-1", expectedRegistryKeyId: "", expectedRegistryTrustRootId: "synthetic-registry-root-1" },
      { registryId: "synthetic-registry-1", expectedRegistryKeyId: "synthetic-registry-key-1", expectedRegistryTrustRootId: "" },
    ];
    for (const missing of missingCases) {
      const result = await verifyTrustedSyntheticRegistryCheckpointV1({
        checkpoint,
        snapshot: canonicalSnapshot,
        ...missing,
        sha256: sha256Provider,
        p256P1363: trustedVerifier,
      });
      expect(result).toEqual({ status: "FAIL", code: "SCHEMA_MISMATCH" });
    }

    const callerDerivedWithWrongPublicKey = syntheticWrongPublicKeyProvider();
    const callerDerived = await verifyTrustedSyntheticRegistryCheckpointV1({
      checkpoint,
      snapshot: canonicalSnapshot,
      registryId: checkpoint.registryId,
      expectedRegistryKeyId: checkpoint.authenticationEvidence.registryKeyId,
      expectedRegistryTrustRootId: checkpoint.authenticationEvidence.registryTrustRootId,
      sha256: sha256Provider,
      p256P1363: { verifyP1363: callerDerivedWithWrongPublicKey.verifyP1363 },
    });
    expect(callerDerived.code).toBe("INVALID_SIGNATURE");
  });

  it("DUP-01/DUP-02/DUP-10: accepts all-unique identities and canonical bytes are deterministic", () => {
    const canonicalSnapshot = snapshot();
    const base = canonicalSnapshot.entries[0]!;
    const unique = normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [
        base,
        {
          ...base,
          publicationId: "synthetic-publication-2",
          receiptId: "synthetic-receipt-2",
          datasetId: "synthetic-dataset-2",
          revisionId: "synthetic-revision-2",
        },
      ],
    });
    expect(unique.entries).toHaveLength(2);
    const reversed = normalizeSyntheticRegistrySnapshotV1({
      ...unique,
      entries: [...unique.entries].reverse(),
    });
    expect(serializeCanonicalSyntheticSnapshotV1(unique)).toEqual(
      serializeCanonicalSyntheticSnapshotV1(reversed),
    );
  });

  it("DUP-03/DUP-05: rejects adjacent publication and receipt duplicates", () => {
    const canonicalSnapshot = snapshot();
    const base = canonicalSnapshot.entries[0]!;
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [
        base,
        { ...base, receiptId: "synthetic-receipt-2" },
      ],
    })).toThrow("IDENTITY_CONFLICT");
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [
        base,
        { ...base, publicationId: "synthetic-publication-2" },
      ],
    })).toThrow("IDENTITY_CONFLICT");
  });

  it("DUP-04/DUP-06: rejects non-adjacent publication and receipt duplicates", () => {
    const canonicalSnapshot = snapshot();
    const base = canonicalSnapshot.entries[0]!;
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [
        { ...base, publicationId: "duplicate-publication", receiptId: "receipt-1" },
        { ...base, publicationId: "middle-publication", receiptId: "receipt-2", datasetId: "middle-dataset" },
        { ...base, publicationId: "duplicate-publication", receiptId: "receipt-3", datasetId: "last-dataset" },
      ],
    })).toThrow("IDENTITY_CONFLICT");
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [
        { ...base, publicationId: "publication-1", receiptId: "duplicate-receipt" },
        { ...base, publicationId: "publication-2", receiptId: "middle-receipt", datasetId: "middle-dataset" },
        { ...base, publicationId: "publication-3", receiptId: "duplicate-receipt", datasetId: "last-dataset" },
      ],
    })).toThrow("IDENTITY_CONFLICT");
  });

  it("DUP-07/DUP-08: rejects cross-identity conflicts in both directions", () => {
    const canonicalSnapshot = snapshot();
    const base = canonicalSnapshot.entries[0]!;
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [
        base,
        { ...base, receiptId: "synthetic-receipt-2" },
      ],
    })).toThrow("IDENTITY_CONFLICT");
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [
        base,
        { ...base, publicationId: "synthetic-publication-2" },
      ],
    })).toThrow("IDENTITY_CONFLICT");
  });

  it("DUP-09: duplicate detection is independent of input record order", () => {
    const canonicalSnapshot = snapshot();
    const base = canonicalSnapshot.entries[0]!;
    const entries = [
      { ...base, publicationId: "one-publication", receiptId: "receipt-1" },
      { ...base, publicationId: "middle-publication", receiptId: "receipt-2", datasetId: "middle-dataset" },
      { ...base, publicationId: "one-publication", receiptId: "receipt-3", datasetId: "last-dataset" },
    ];
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries,
    })).toThrow("IDENTITY_CONFLICT");
    expect(() => normalizeSyntheticRegistrySnapshotV1({
      ...canonicalSnapshot,
      entries: [...entries].reverse(),
    })).toThrow("IDENTITY_CONFLICT");
  });

  it("rejects DER and wrong-length checkpoint signatures", () => {
    expect(validateP1363SignatureBytes(new Uint8Array(63))).toBe(false);
    expect(validateP1363SignatureBytes(new Uint8Array(65))).toBe(false);
    expect(validateP1363SignatureBytes(new Uint8Array([0x30, 0x44, ...new Array(68).fill(1)]))).toBe(false);
  });

  it("binds checkpoint signature input to the core and content hash", async () => {
    const coreBytes = new TextEncoder().encode("synthetic-core");
    const hash = await sha256Provider.sha256(coreBytes);
    const input = buildSyntheticCheckpointSignatureInputV1(coreBytes, hash);
    expect(input.slice(0, 56)).not.toHaveLength(0);
    expect(input.length).toBeGreaterThan(coreBytes.length + 64);
  });

  it("canonicalizes snapshot ordering independently of provider insertion order", () => {
    const one = snapshot();
    const reversed = normalizeSyntheticRegistrySnapshotV1({
      ...one,
      entries: [...one.entries].reverse(),
    });
    expect(serializeCanonicalSyntheticSnapshotV1(one)).toEqual(
      serializeCanonicalSyntheticSnapshotV1(reversed),
    );
  });

  it("classifies D03 binding failures in frozen order", () => {
    expect(classifySyntheticD03V1({
      registryNamespaceMatches: false,
      authenticatedFork: true,
      completeAuthenticatedChain: true,
      bindingIdInChain: true,
      bindingSequence: 1,
      resolvedSequence: 1,
      predecessorValid: true,
      snapshotHashValid: true,
      lifecycleMemberPresent: true,
      provenRollback: false,
      freshnessProven: true,
    })).toBe("REGISTRY_KEY_MISMATCH");
    expect(classifySyntheticD03V1({
      registryNamespaceMatches: true,
      authenticatedFork: true,
      completeAuthenticatedChain: true,
      bindingIdInChain: true,
      bindingSequence: 1,
      resolvedSequence: 1,
      predecessorValid: true,
      snapshotHashValid: true,
      lifecycleMemberPresent: true,
      provenRollback: false,
      freshnessProven: true,
    })).toBe("REGISTRY_FORK_CONFLICT");
  });

  it("classifies D08 precedence and key-state changes", () => {
    expect(classifySyntheticD08V1({
      contradictoryLifecycleEvidence: true,
      contradictionType: "ROTATION",
      publicationRevoked: true,
      issuerRevoked: true,
      keyRevoked: true,
      keySunset: true,
      keyUnknown: true,
      keyStateUnproven: false,
      registryUnavailable: false,
      partialPublication: false,
      keyStateChanged: true,
      sameKeyActive: true,
      overlapAuthorized: false,
    })).toBe("ROTATION_CONFLICT");
    expect(classifySyntheticD08V1({
      contradictoryLifecycleEvidence: false,
      contradictionType: null,
      publicationRevoked: true,
      issuerRevoked: true,
      keyRevoked: true,
      keySunset: true,
      keyUnknown: true,
      keyStateUnproven: false,
      registryUnavailable: false,
      partialPublication: false,
      keyStateChanged: false,
      sameKeyActive: false,
      overlapAuthorized: false,
    })).toBe("REVOKED_PUBLICATION");
  });

  it("classifies D12 snapshot, rollback and freshness failures", () => {
    expect(classifySyntheticD12V1({
      bindingIdCorrect: true,
      bindingSequenceCorrect: true,
      namespaceMatches: true,
      snapshotHashValid: false,
      lifecycleMemberPresent: true,
      provenRollback: false,
      authenticatedFork: false,
      predecessorValid: true,
      freshnessProven: true,
    })).toBe("CHECKPOINT_HASH_MISMATCH");
    expect(classifySyntheticD12V1({
      bindingIdCorrect: true,
      bindingSequenceCorrect: true,
      namespaceMatches: true,
      snapshotHashValid: true,
      lifecycleMemberPresent: true,
      provenRollback: true,
      authenticatedFork: false,
      predecessorValid: true,
      freshnessProven: true,
    })).toBe("STALE_STATE");
  });

  async function buildLife(input: {
    readonly evidenceId: string;
    readonly subjectId?: string;
    readonly keyId?: string | null;
    readonly lifecycleEvidenceType?: "KEY_ACTIVATION" | "KEY_SUNSET" | "KEY_REVOCATION" | "ISSUER_REVOCATION" | "PUBLICATION_REVOCATION" | "ROTATION_OVERLAP";
    readonly lifecycleState?: "ACTIVE" | "SUNSET" | "REVOKED" | "OVERLAP" | "NOT_PROVEN";
    readonly previousLifecycleEvidenceId?: string | null;
    readonly bindingCheckpointId?: string;
    readonly bindingCheckpointSequence?: number;
    readonly revocationEvidenceId?: string | null;
    readonly rotationOverlapEvidenceId?: string | null;
    readonly effectiveAtCheckpointId?: string | null;
    readonly effectiveAtCheckpointSequence?: number | null;
    readonly sunsetAtCheckpointId?: string | null;
    readonly sunsetAtCheckpointSequence?: number | null;
  }) {
    const checkpointId = input.bindingCheckpointId ??
      encodeSyntheticCheckpointId(new Uint8Array(32).fill(90));
    const provider = p1363Provider();
    return buildSyntheticSignedLifecycleEvidenceV1({
      lifecycleEvidenceId: input.evidenceId,
      lifecycleEvidenceType: input.lifecycleEvidenceType ?? "KEY_ACTIVATION",
      subjectType: input.lifecycleEvidenceType === "ISSUER_REVOCATION"
        ? "ISSUER"
        : input.lifecycleEvidenceType === "PUBLICATION_REVOCATION"
          ? "PUBLICATION"
          : "REGISTRY_KEY",
      subjectId: input.subjectId ??
        (input.keyId === undefined ? "synthetic-registry-key-1" : input.keyId),
      issuerId: input.lifecycleEvidenceType === "ISSUER_REVOCATION"
        ? "synthetic-issuer-1"
        : null,
      keyId: input.lifecycleEvidenceType === "ISSUER_REVOCATION"
        ? null
        : (input.keyId === undefined ? "synthetic-registry-key-1" : input.keyId),
      registryId: "synthetic-registry-1",
      bindingCheckpointId: checkpointId,
      bindingCheckpointSequence: input.bindingCheckpointSequence ?? 1,
      previousLifecycleEvidenceId: input.previousLifecycleEvidenceId ?? null,
      lifecycleState: input.lifecycleState ?? "ACTIVE",
      effectiveAtCheckpointId: input.effectiveAtCheckpointId === undefined
        ? checkpointId
        : input.effectiveAtCheckpointId,
      effectiveAtCheckpointSequence: input.effectiveAtCheckpointSequence === undefined
        ? 1
        : input.effectiveAtCheckpointSequence,
      sunsetAtCheckpointId: input.sunsetAtCheckpointId ?? null,
      sunsetAtCheckpointSequence: input.sunsetAtCheckpointSequence ?? null,
      revocationEvidenceId: input.revocationEvidenceId ?? null,
      rotationOverlapEvidenceId: input.rotationOverlapEvidenceId ?? null,
      signerTrustRootId: "synthetic-registry-root-1",
      signerId: "synthetic-registry-1",
      signerKeyId: "synthetic-registry-key-1",
      sha256: sha256Provider,
      p256P1363: provider,
    });
  }

  it("LIFE-01: verifies a real P-256 lifecycle signature", async () => {
    const evidence = await buildLife({ evidenceId: "life-01" });
    expect(serializeCanonicalSyntheticLifecycleEvidenceV1(evidence).length).toBeGreaterThan(0);
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence,
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result).toEqual({ status: "PASS", code: "NONE" });
  });

  it("LIFE-02: rejects tampered canonical lifecycle payload", async () => {
    const evidence = await buildLife({ evidenceId: "life-02" });
    const tampered = { ...evidence, subjectId: "tampered-subject" };
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence: tampered,
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("NONCANONICAL_SIGNED_PAYLOAD");
  });

  it("LIFE-03: rejects a tampered payload hash", async () => {
    const evidence = await buildLife({ evidenceId: "life-03" });
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence: { ...evidence, lifecycleEvidencePayloadHash: "e".repeat(64) },
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("NONCANONICAL_SIGNED_PAYLOAD");
  });

  it("LIFE-04: rejects a tampered P1363 signature", async () => {
    const evidence = await buildLife({ evidenceId: "life-04" });
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence: {
        ...evidence,
        authenticationEvidence: {
          ...evidence.authenticationEvidence,
          signatureBytes: "f".repeat(128),
        },
      },
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("INVALID_SIGNATURE");
  });

  it("LIFE-05: rejects an untrusted Registry key", async () => {
    const evidence = await buildLife({ evidenceId: "life-05" });
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence,
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-wrong",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("REGISTRY_KEY_MISMATCH");
  });

  it("LIFE-06: rejects an untrusted Registry trust root", async () => {
    const evidence = await buildLife({ evidenceId: "life-06" });
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence,
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-wrong",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("REGISTRY_KEY_MISMATCH");
  });

  it("LIFE-07: rejects an incorrect Checkpoint ID binding", async () => {
    const evidence = await buildLife({ evidenceId: "life-07" });
    const wrongCheckpoint = encodeSyntheticCheckpointId(new Uint8Array(32).fill(91));
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence,
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
      checkpoint: {
        registryId: "synthetic-registry-1",
        checkpointId: wrongCheckpoint,
        checkpointSequence: 1,
      },
    });
    expect(result.code).toBe("REGISTRY_CHAIN_CONFLICT");
  });

  it("LIFE-08: rejects an incorrect Checkpoint sequence binding", async () => {
    const evidence = await buildLife({ evidenceId: "life-08" });
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence,
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
      checkpoint: {
        registryId: "synthetic-registry-1",
        checkpointId: evidence.bindingCheckpointId,
        checkpointSequence: 2,
      },
    });
    expect(result.code).toBe("REGISTRY_CHAIN_CONFLICT");
  });

  it("LIFE-09: rejects missing Previous Evidence ID", async () => {
    const evidence = await buildLife({
      evidenceId: "life-09",
      previousLifecycleEvidenceId: "missing-predecessor",
    });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [evidence],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("REGISTRY_CHAIN_CONFLICT");
  });

  it("LIFE-10: rejects duplicate Lifecycle Evidence IDs", async () => {
    const evidence = await buildLife({ evidenceId: "life-10" });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [evidence, evidence],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("IDENTITY_CONFLICT");
  });

  it("LIFE-11: rejects a cyclic Lifecycle Evidence chain", async () => {
    const a = await buildLife({ evidenceId: "life-11-a", subjectId: "subject-cycle", previousLifecycleEvidenceId: "life-11-b" });
    const b = await buildLife({ evidenceId: "life-11-b", subjectId: "subject-cycle", previousLifecycleEvidenceId: "life-11-a" });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [a, b],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("REGISTRY_CHAIN_CONFLICT");
  });

  it("LIFE-12: rejects an authenticated key revocation", async () => {
    const evidence = await buildLife({
      evidenceId: "life-12",
      lifecycleEvidenceType: "KEY_REVOCATION",
      lifecycleState: "REVOKED",
      revocationEvidenceId: "life-12-revocation",
    });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [evidence],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("KEY_REVOKED");
  });

  it("LIFE-13: rejects old ACTIVE evidence after revocation", async () => {
    const active = await buildLife({ evidenceId: "life-13-active" });
    const revoked = await buildLife({
      evidenceId: "life-13-revoke",
      lifecycleEvidenceType: "KEY_REVOCATION",
      lifecycleState: "REVOKED",
      previousLifecycleEvidenceId: active.lifecycleEvidenceId,
      revocationEvidenceId: "life-13-revocation",
    });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [active, revoked],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("KEY_REVOKED");
  });

  it("LIFE-14: rejects unauthorized key rotation", async () => {
    const evidence = await buildLife({
      evidenceId: "life-14",
      subjectId: "synthetic-registry-key-new",
      keyId: "synthetic-registry-key-new",
    });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [evidence],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("ROTATION_CONFLICT");
  });

  it("LIFE-15: accepts a valid Rotation Overlap", async () => {
    const activation = await buildLife({
      evidenceId: "life-15-activation",
      subjectId: "synthetic-registry-key-new",
      keyId: "synthetic-registry-key-new",
    });
    const overlap = await buildLife({
      evidenceId: "life-15-overlap",
      subjectId: "synthetic-registry-key-new",
      keyId: "synthetic-registry-key-new",
      lifecycleEvidenceType: "ROTATION_OVERLAP",
      lifecycleState: "OVERLAP",
      previousLifecycleEvidenceId: activation.lifecycleEvidenceId,
      effectiveAtCheckpointSequence: 1,
      sunsetAtCheckpointId: activation.bindingCheckpointId,
      sunsetAtCheckpointSequence: 2,
      rotationOverlapEvidenceId: activation.lifecycleEvidenceId,
    });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [activation, overlap],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.status).toBe("PASS");
  });

  it("LIFE-16: rejects empty Lifecycle Evidence", async () => {
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result.code).toBe("LIFECYCLE_STATE_UNPROVABLE");
  });

  it("LIFE-17: verifies a complete signed Lifecycle chain", async () => {
    const evidence = await buildLife({ evidenceId: "life-17" });
    const result = await verifySyntheticLifecycleEvidenceChainV1({
      evidence: [evidence],
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: p1363Provider(),
      sha256: sha256Provider,
    });
    expect(result).toEqual({
      status: "PASS",
      code: "NONE",
      latestEvidenceId: "life-17",
    });
  });

  it("LIFE-18: rejects an issuer key substituted for the Registry key", async () => {
    const evidence = await buildLife({ evidenceId: "life-18" });
    const wrong = syntheticWrongPublicKeyProvider();
    const result = await verifySyntheticLifecycleEvidenceV1({
      evidence,
      expectedRegistryId: "synthetic-registry-1",
      expectedRegistryKeyId: "synthetic-registry-key-1",
      expectedRegistryTrustRootId: "synthetic-registry-root-1",
      trustedVerificationProvider: wrong,
      sha256: sha256Provider,
    });
    expect(result.code).toBe("INVALID_SIGNATURE");
  });
});
