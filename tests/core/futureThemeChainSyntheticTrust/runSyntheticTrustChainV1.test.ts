/// <reference types="node" />
import { createHash, generateKeyPairSync, sign, verify } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { SqlJsStatic } from "sql.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";
import type { FutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";
import { normalizeFutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/index.js";
import {
  FutureThemeChainSyntheticRegistryV1,
  type FutureThemeChainSyntheticRegistryEntryV1,
} from "../../../src/core/futureThemeChainPublicationAuthority/index.js";
import { buildSyntheticFutureThemeChainProductPackage } from "../../../src/platform/futureThemeChainProductSnapshot/buildSyntheticFutureThemeChainProductPackage.js";
import type { FutureThemeChainSyntheticProductPackage } from "../../../src/platform/futureThemeChainProductSnapshot/FutureThemeChainProductSnapshotTypes.js";
import {
  buildSyntheticSignedReceiptEnvelopeV1,
  encodeSyntheticCheckpointId,
  runSyntheticTrustChainV1,
  type SyntheticIssuerTrustRootV1,
  type SyntheticRegistryTrustRootV1,
  type SyntheticTrustChainDecisionV1,
  type SyntheticP256P1363ProviderV1,
  type SyntheticSha256ProviderV1,
} from "../../../src/core/futureThemeChainSyntheticTrust/index.js";

let sqlJsPromise: Promise<SqlJsStatic> | undefined;
function getSqlJs(): Promise<SqlJsStatic> {
  sqlJsPromise ??= initializeNodeSqlJs();
  return sqlJsPromise;
}

const sha256Provider: SyntheticSha256ProviderV1 = {
  sha256: async (bytes) => createHash("sha256").update(bytes).digest("hex"),
};

function keyPairProvider(): SyntheticP256P1363ProviderV1 {
  const pair = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
  return {
    signP1363: async (input) =>
      sign("sha256", input, { key: pair.privateKey, dsaEncoding: "ieee-p1363" }),
    verifyP1363: async (input, signature) =>
      verify("sha256", input, { key: pair.publicKey, dsaEncoding: "ieee-p1363" }, signature),
  };
}

function payload(): FutureThemeChainInputV1 {
  return normalizeFutureThemeChainInputV1({
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: "formula-translation-n-plus-644",
      expression: "n+644",
      title: "Synthetic 644",
      summary: "Synthetic trust E2E fixture",
      formulaSpecific: { opaqueFormula: ["preserve", 644] },
    },
    dataset: {
      datasetId: "dataset:u551-e2e",
      datasetCode: "DS_U551",
      title: "Synthetic U5.5.1 Dataset",
      datasetSpecific: { opaqueDataset: { nested: true } },
    },
    revision: {
      revisionId: "revision:u551-e2e",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic end-to-end publication",
      revisionSpecific: { opaqueRevision: "preserve" },
    },
    revisions: [{
      revisionId: "revision:u551-e2e",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic end-to-end publication",
      revisionSpecific: { opaqueRevision: "preserve" },
    }],
    members: [{
      memberId: "member:u551",
      memberKey: "MEMBER_U551",
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      bookLabel: "Genesis",
      startChapter: 1,
      endChapter: 1,
      canonicalOrder: 1,
      parentDatasetId: "dataset:u551-e2e",
      memberSpecific: { opaqueMember: "preserve" },
    }],
    chapterMembers: [{
      chapterMemberId: "chapter-member:u551",
      chapterThemeId: "chapter:u551",
      memberId: "member:u551",
      chapterNumber: 1,
      summary: "Synthetic chapter",
      actionChain: "Synthetic action",
      memberSpecific: { opaqueChapterMember: "preserve" },
    }],
    chapters: [{
      chapterThemeId: "chapter:u551",
      sequenceNo: 1,
      parentChapterThemeId: null,
      themeName: "Synthetic Trust",
      themeShortLabel: "Trust",
      commonQuestion: "Synthetic question?",
      compactQuestion: "Synthetic compact",
      boundaryCounterevidence: "Synthetic boundary",
      researchStatus: "FROZEN",
      researchConfidence: "HIGH",
      displayOrder: 1,
      chapterSpecific: { opaqueChapter: "preserve" },
    }],
    steps: [{
      themeStepId: "step:u551",
      chapterThemeId: "chapter:u551",
      stepNo: 1,
      focus: "Synthetic focus",
      correspondence: "Synthetic correspondence",
      displayOrder: 1,
      stepSpecific: { opaqueStep: "preserve" },
    }],
    stepMembers: [{
      stepMemberId: "step-member:u551",
      stepThemeId: "step:u551",
      memberId: "member:u551",
      sourceReference: "Genesis 1:1",
      observation: "Synthetic observation",
      referenceKind: "VERSE",
      memberSpecific: { opaqueStepMember: "preserve" },
      anchors: [],
    }],
    anchors: [{
      anchorId: "anchor:u551",
      anchorOrder: 1,
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      startChapter: 1,
      startVerse: 1,
      endChapter: 1,
      endVerse: 1,
      sourceReference: "Genesis 1:1",
      parentStepMemberId: "step-member:u551",
      anchorSpecific: { opaqueAnchor: "preserve" },
    }],
    transitions: [],
    notes: [],
    nPlus644: { opaqueExpression: "644-preserve" },
  });
}

let syntheticPackage: FutureThemeChainSyntheticProductPackage;
async function packageFixture(): Promise<FutureThemeChainSyntheticProductPackage> {
  if (syntheticPackage) return syntheticPackage;
  const result = await buildSyntheticFutureThemeChainProductPackage(payload(), {
    publicationId: "publication:u551-e2e",
    sourceIdentity: "synthetic://u551/source",
  }, getSqlJs);
  expect(result.status).toBe("BUILT");
  if (result.status !== "BUILT") throw new Error(result.message);
  syntheticPackage = result.package;
  return syntheticPackage;
}

function issuerRoot(provider = keyPairProvider()): SyntheticIssuerTrustRootV1 {
  return {
    issuerId: "synthetic-issuer-u551",
    keyId: "synthetic-issuer-key-u551",
    p256P1363: provider,
    issuerState: "ACTIVE",
    keyState: "ACTIVE",
  };
}

function registryRoot(provider = keyPairProvider()): SyntheticRegistryTrustRootV1 {
  return {
    registryId: "synthetic-registry-u551",
    trustRootId: "synthetic-registry-root-u551",
    keyId: "synthetic-registry-key-u551",
    p256P1363: provider,
    keyState: "ACTIVE",
  };
}

async function e2eInput(overrides: Record<string, unknown> = {}) {
  const pkg = await packageFixture();
  const issuer = (overrides.issuer as SyntheticIssuerTrustRootV1 | undefined) ?? issuerRoot();
  const registry = (overrides.registry as SyntheticRegistryTrustRootV1 | undefined) ?? registryRoot();
  return {
    package: { manifestBytes: pkg.manifestBytes, sqliteBytes: pkg.sqliteBytes, manifest: pkg.manifest, receipt: pkg.receipt },
    sha256: sha256Provider,
    issuer,
    registry,
    checkpointRandom32: new Uint8Array(32).fill(44),
    ...overrides,
  };
}

function registryEntry(pkg: FutureThemeChainSyntheticProductPackage): FutureThemeChainSyntheticRegistryEntryV1 {
  return {
    formulaId: pkg.receipt.formulaId,
    datasetId: pkg.receipt.datasetId,
    revisionId: pkg.receipt.revisionId,
    revisionNumber: pkg.receipt.revisionNumber,
    publicationId: pkg.receipt.publicationId,
    productSchemaId: "BRMFutureThemeChainProductSQLite",
    productSchemaVersion: 1,
    manifestSha256: pkg.receipt.manifestSha256,
    sqliteSha256: pkg.receipt.sqliteSha256,
    manifestByteLength: pkg.receipt.manifestByteLength,
    sqliteByteLength: pkg.receipt.sqliteByteLength,
    receiptIdentity: pkg.receipt.receiptId,
    receiptAuthorityClassification: "SYNTHETIC_ONLY",
    immutableAssetLocator: `synthetic://immutable/${pkg.receipt.publicationId}`,
    assetAvailability: "AVAILABLE",
    registryStatus: "ACTIVE",
    publicationState: "PUBLISHED",
    supersedesRevisionId: pkg.receipt.supersedesRevisionId,
    supersededByRevisionId: null,
    currentRelationship: "CURRENT",
  };
}

function expectFailure(result: SyntheticTrustChainDecisionV1, code: string): void {
  expect(result.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_FAILED");
  if (result.status === "SYNTHETIC_TRUST_FEASIBILITY_FAILED") {
    expect(result.code).toBe(code);
    expect(result.formalAuthorityProven).toBe(false);
    expect(result.productionReady).toBe(false);
  }
}

describe("UNIT-U5.5.1 synthetic trust chain E2E", () => {
  it("E2E-01 completes the complete synthetic trust chain", async () => {
    const result = await runSyntheticTrustChainV1(await e2eInput());
    expect(result.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    if (result.status === "SYNTHETIC_TRUST_FEASIBILITY_PASS") {
      expect(result.formalAuthorityProven).toBe(false);
      expect(result.productionReady).toBe(false);
      expect(result.checkpointVerification).toEqual({ status: "PASS", code: "NONE" });
    }
  });

  it("E2E-02 rejects an invalid Receipt signature", async () => {
    const pkg = await packageFixture();
    const issuer = issuerRoot();
    const signedReceipt = await buildSyntheticSignedReceiptEnvelopeV1({
      receipt: pkg.receipt,
      issuerId: issuer.issuerId,
      keyId: issuer.keyId,
      p256P1363: issuer.p256P1363,
    });
    const tampered = {
      ...signedReceipt,
      signatureBytes: "f".repeat(128),
    };
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({ issuer, signedReceipt: tampered })),
      "INVALID_SIGNATURE");
  });

  it("E2E-03 rejects an unknown issuer", async () => {
    const pkg = await packageFixture();
    const issuer = issuerRoot();
    const signedReceipt = await buildSyntheticSignedReceiptEnvelopeV1({
      receipt: pkg.receipt,
      issuerId: "unknown-synthetic-issuer",
      keyId: issuer.keyId,
      p256P1363: issuer.p256P1363,
    });
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({ issuer, signedReceipt })),
      "UNKNOWN_ISSUER");
  });

  it("E2E-04 rejects a Registry trust-root mismatch", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      trustedRegistryTrustRootId: "wrong-synthetic-registry-root",
    })),
      "REGISTRY_KEY_MISMATCH");
  });

  it("E2E-05 rejects a Registry key mismatch", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      trustedRegistryKeyId: "wrong-synthetic-registry-key",
    })),
      "REGISTRY_KEY_MISMATCH");
  });

  it("E2E-06 rejects an invalid checkpoint signature", async () => {
    const pkg = await packageFixture();
    const issuer = issuerRoot();
    const registry = registryRoot();
    const base = await e2eInput({ issuer, registry });
    const built = await runSyntheticTrustChainV1({
      ...base,
      verificationCheckpoint: (undefined as unknown),
    });
    expect(built.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    if (built.status !== "SYNTHETIC_TRUST_FEASIBILITY_PASS") return;
    const tamperedCheckpoint = {
      ...built.checkpoint,
      authenticationEvidence: {
        ...built.checkpoint.authenticationEvidence,
        signatureBytes: "f".repeat(128),
      },
    };
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      syntheticRegistry: new FutureThemeChainSyntheticRegistryV1(),
      verificationCheckpoint: tamperedCheckpoint,
    }), "INVALID_SIGNATURE");
  });

  it("E2E-07 rejects a Snapshot hash mismatch", async () => {
    const result = await runSyntheticTrustChainV1(await e2eInput({
      verificationSnapshot: {
        snapshotFormat: "BRMFutureThemeChainCanonicalRegistrySnapshot",
        snapshotVersion: 1,
        registryId: "synthetic-registry-u551",
        checkpointSequence: 1,
        entries: [{
          publicationId: "synthetic-publication-tampered",
          receiptId: "synthetic-receipt-tampered",
          receiptCanonicalPayloadHash: "e".repeat(64),
          formulaId: "formula-translation-n-plus-644",
          datasetId: "tampered",
          revisionId: "tampered",
          revisionNumber: 1,
          sourceIdentity: "synthetic://tampered",
          preparedContentSha256: "f".repeat(64),
          manifestSha256: "f".repeat(64),
          sqliteSha256: "f".repeat(64),
          manifestByteLength: 1,
          sqliteByteLength: 1,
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
      },
    }));
    expectFailure(result, "CHECKPOINT_HASH_MISMATCH");
  });

  it("E2E-08 rejects duplicate Registry identity", async () => {
    const pkg = await packageFixture();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(registryEntry(pkg));
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({ syntheticRegistry: registry })),
      "IDENTITY_CONFLICT");
  });

  it("E2E-09 rejects a checkpoint fork", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      authenticatedFork: true,
    })), "REGISTRY_FORK_CONFLICT");
  });

  it("E2E-10 rejects Registry rollback", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      provenRollback: true,
    })), "STALE_STATE");
  });

  it("E2E-11 rejects freshness unprovable", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      freshnessProven: false,
    })), "FRESHNESS_UNPROVABLE");
  });

  it("E2E-12 rejects Lifecycle Evidence conflict", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      lifecycleEvidence: [{
        lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence",
        lifecycleEnvelopeVersion: 1,
        lifecycleEvidenceId: "lifecycle:u551",
        lifecycleEvidenceType: "KEY_ACTIVATION",
        subjectType: "REGISTRY_KEY",
        subjectId: "wrong-subject",
        issuerId: null,
        keyId: "synthetic-registry-key-u551",
        registryId: "wrong-registry",
        bindingCheckpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(44)),
        bindingCheckpointSequence: 1,
        previousLifecycleEvidenceId: null,
        lifecycleState: "ACTIVE",
        effectiveAtCheckpointId: null,
        effectiveAtCheckpointSequence: null,
        sunsetAtCheckpointId: null,
        sunsetAtCheckpointSequence: null,
        revocationEvidenceId: null,
        rotationOverlapEvidenceId: null,
        lifecycleEvidencePayloadHash: "a".repeat(64),
      }],
    })), "LIFECYCLE_STATE_UNPROVABLE");
  });

  it("E2E-13 rejects a revoked key", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      keyRevoked: true,
    })), "KEY_REVOKED");
  });

  it("E2E-14 rejects unauthorized rotation", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      unauthorizedRotation: true,
    })), "ROTATION_CONFLICT");
  });

  it("E2E-15 rejects D03 binding failure", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      d03BindingFailure: true,
    })), "REGISTRY_CHAIN_CONFLICT");
  });

  it("E2E-16 rejects D08 construction epoch failure", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      d08ConstructionEpochFailure: true,
    })), "LIFECYCLE_STATE_UNPROVABLE");
  });

  it("E2E-17 rejects D12 lifecycle binding failure", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      d12LifecycleBindingFailure: true,
    })), "REGISTRY_CHAIN_CONFLICT");
  });

  it("E2E-18 rejects partial commit ambiguity", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      partialCommitAmbiguity: true,
    })), "RECOVERY_REQUIRED");
  });
});
