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
  type SyntheticP256P1363ProviderV1,
  type SyntheticSha256ProviderV1,
} from "../../../src/core/futureThemeChainSyntheticTrust/index.js";

const sha256Provider: SyntheticSha256ProviderV1 = {
  sha256: async (bytes) => createHash("sha256").update(bytes).digest("hex"),
};

function p1363Provider(): SyntheticP256P1363ProviderV1 {
  const { privateKey, publicKey } = generateKeyPairSync("ec", {
    namedCurve: "prime256v1",
  });
  return {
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
});
