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
  buildSyntheticFreshnessEvidenceV1,
  buildSyntheticPartialCommitEvidenceV1,
  buildSyntheticCanonicalReceiptPayloadV1,
  buildSyntheticRegistryCheckpointV1,
  buildSyntheticSignedLifecycleEvidenceV1,
  encodeSyntheticCheckpointId,
  normalizeSyntheticRegistrySnapshotV1,
  runSyntheticTrustChainV1,
  serializeCanonicalSyntheticReceiptPayloadV1,
  serializeCanonicalSyntheticSnapshotV1,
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
    trustRootId: "synthetic-issuer-root-u551",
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
  const checkpointSequence =
    typeof overrides.checkpointSequence === "number" ? overrides.checkpointSequence : 1;
  const checkpointRandom32 = Object.prototype.hasOwnProperty.call(overrides, "checkpointRandom32")
    ? overrides.checkpointRandom32
    : new Uint8Array(32).fill(44);
  let checkpointId =
    typeof overrides.checkpointId === "string"
      ? overrides.checkpointId
      : encodeSyntheticCheckpointId(new Uint8Array(32).fill(44));
  if (typeof overrides.checkpointId !== "string" &&
      checkpointRandom32 instanceof Uint8Array &&
      checkpointRandom32.byteLength === 32) {
    checkpointId = encodeSyntheticCheckpointId(checkpointRandom32);
  }
  let lifecycleEvidence =
    overrides.lifecycleEvidence as readonly any[] | undefined;
  if (lifecycleEvidence === undefined) {
    lifecycleEvidence = [await buildSyntheticSignedLifecycleEvidenceV1({
      lifecycleEvidenceId: "lifecycle:u551:activation",
      lifecycleEvidenceType: "KEY_ACTIVATION",
      subjectType: "REGISTRY_KEY",
      subjectId: registry.keyId,
      issuerId: null,
      keyId: registry.keyId,
      registryId: registry.registryId,
      bindingCheckpointId: checkpointId,
      bindingCheckpointSequence: checkpointSequence,
      previousLifecycleEvidenceId: null,
      lifecycleState: "ACTIVE",
      effectiveAtCheckpointId: checkpointId,
      effectiveAtCheckpointSequence: checkpointSequence,
      sunsetAtCheckpointId: null,
      sunsetAtCheckpointSequence: null,
      revocationEvidenceId: null,
      rotationOverlapEvidenceId: null,
      signerTrustRootId: registry.trustRootId,
      signerId: registry.registryId,
      signerKeyId: registry.keyId,
      sha256: sha256Provider,
      p256P1363: registry.p256P1363,
    })];
  } else {
    lifecycleEvidence = await Promise.all(
      (lifecycleEvidence as readonly any[]).map(async (item) => {
        if (item.authenticationEvidence !== undefined) return item;
        return buildSyntheticSignedLifecycleEvidenceV1({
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
          signerTrustRootId: registry.trustRootId,
          signerId: item.registryId,
          signerKeyId: registry.keyId,
          sha256: sha256Provider,
          p256P1363: registry.p256P1363,
        });
      }),
    );
  }
  const snapshot = normalizeSyntheticRegistrySnapshotV1({
    snapshotFormat: "BRMFutureThemeChainCanonicalRegistrySnapshot",
    snapshotVersion: 1,
    registryId: registry.registryId,
    checkpointSequence,
    entries: [{
      publicationId: pkg.receipt.publicationId,
      receiptId: pkg.receipt.receiptId,
      receiptCanonicalPayloadHash: await sha256Provider.sha256(
        serializeCanonicalSyntheticReceiptPayloadV1(
          buildSyntheticCanonicalReceiptPayloadV1({
            receipt: pkg.receipt,
            issuerId: issuer.issuerId,
            keyId: issuer.keyId,
          }),
        ),
      ),
      formulaId: pkg.receipt.formulaId,
      datasetId: pkg.receipt.datasetId,
      revisionId: pkg.receipt.revisionId,
      revisionNumber: pkg.receipt.revisionNumber,
      sourceIdentity: pkg.receipt.sourceIdentity,
      preparedContentSha256: pkg.receipt.preparedContentSha256,
      manifestSha256: pkg.receipt.manifestSha256,
      sqliteSha256: pkg.receipt.sqliteSha256,
      manifestByteLength: pkg.receipt.manifestByteLength,
      sqliteByteLength: pkg.receipt.sqliteByteLength,
      productSchemaId: "BRMFutureThemeChainProductSQLite",
      schemaVersion: 1,
      applicationId: pkg.receipt.applicationId,
      userVersion: 1,
      publicationEvidenceMethod: "ISOLATED_SQLJS_REOPEN_VERIFIED_V1",
      publicationStatus: "PUBLISHED",
      entryLifecycleState: "ACTIVE",
      publishedAt: pkg.receipt.publishedAt,
    }],
    lifecycleEvidence: lifecycleEvidence ?? [],
  });
  const snapshotHash = await sha256Provider.sha256(
    serializeCanonicalSyntheticSnapshotV1(snapshot),
  );
  const freshnessEvidence = await buildSyntheticFreshnessEvidenceV1({
    freshnessEvidenceId: "freshness:u551:e2e",
    registryId: registry.registryId,
    checkpointId,
    checkpointSequence,
    registryEntrySnapshotHash: snapshotHash,
    trustedLowerBoundCheckpointId: checkpointId,
    trustedLowerBoundCheckpointSequence: checkpointSequence,
    freshnessState: "CURRENT",
    p256P1363: registry.p256P1363,
    sha256: sha256Provider,
  });
  return {
    package: { manifestBytes: pkg.manifestBytes, sqliteBytes: pkg.sqliteBytes, manifest: pkg.manifest, receipt: pkg.receipt },
    sha256: sha256Provider,
    issuer,
    registry,
    trustedIssuerId: issuer.issuerId,
    trustedIssuerKeyId: issuer.keyId,
    trustedIssuerTrustRootId: issuer.trustRootId,
    checkpointRandom32,
    checkpointId: typeof overrides.checkpointId === "string"
      ? overrides.checkpointId
      : checkpointId,
    freshnessEvidence,
    checkpointSequence,
    ...overrides,
    lifecycleEvidence,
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

  it("EV-04 / EVIDENCE-01 rejects a real authenticated checkpoint fork", async () => {
    const base = await e2eInput();
    const left = await runSyntheticTrustChainV1(base);
    expect(left.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    if (left.status !== "SYNTHETIC_TRUST_FEASIBILITY_PASS") return;
    const rightSnapshot = normalizeSyntheticRegistrySnapshotV1({
      ...left.registrySnapshot,
      entries: [{
        ...left.registrySnapshot.entries[0]!,
        publicationId: "publication:u551-fork-right",
      }],
    });
    const rightCheckpoint = await buildSyntheticRegistryCheckpointV1({
      snapshot: rightSnapshot,
      checkpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(45)),
      checkpointSequence: 1,
      previousCheckpointId: null,
      registryKeyId: base.registry.keyId,
      registryTrustRootId: base.registry.trustRootId,
      sha256: sha256Provider,
      p256P1363: base.registry.p256P1363,
    });
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      syntheticRegistry: new FutureThemeChainSyntheticRegistryV1(),
      forkEvidence: {
        forkEvidenceFormat: "BRMFutureThemeChainAuthenticatedForkEvidence",
        forkEvidenceVersion: 1,
        forkEvidenceId: "fork:u551:e2e",
        registryId: "synthetic-registry-u551",
        checkpointSequence: 1,
        leftSnapshot: left.registrySnapshot,
        leftCheckpoint: left.checkpoint,
        rightSnapshot,
        rightCheckpoint,
      },
    }), "REGISTRY_FORK_CONFLICT");
  });

  it("EV-03 / EVIDENCE-02 rejects a real rollback freshness state", async () => {
    const base = await e2eInput();
    const freshnessEvidence = await buildSyntheticFreshnessEvidenceV1({
      freshnessEvidenceId: "freshness:u551:rollback",
      registryId: "synthetic-registry-u551",
      checkpointId: base.checkpointId as string,
      checkpointSequence: 1,
      registryEntrySnapshotHash: base.freshnessEvidence.registryEntrySnapshotHash,
      trustedLowerBoundCheckpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(55)),
      trustedLowerBoundCheckpointSequence: 2,
      freshnessState: "STALE",
      p256P1363: base.registry.p256P1363,
      sha256: sha256Provider,
    });
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      freshnessEvidence,
    }), "STALE_STATE");
  });

  it("E2E-11 rejects freshness unprovable", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      freshnessEvidence: undefined,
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
    })), "REGISTRY_KEY_MISMATCH");
  });

  it("EV-08 / EVIDENCE-04 rejects real key revocation evidence", async () => {
    const base = await e2eInput();
    const checkpointId = base.checkpointId as string;
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      lifecycleEvidence: [{
        lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence",
        lifecycleEnvelopeVersion: 1,
        lifecycleEvidenceId: "lifecycle:u551:revoked",
        lifecycleEvidenceType: "KEY_REVOCATION",
        subjectType: "REGISTRY_KEY",
        subjectId: "synthetic-registry-key-u551",
        issuerId: null,
        keyId: "synthetic-registry-key-u551",
        registryId: "synthetic-registry-u551",
        bindingCheckpointId: checkpointId,
        bindingCheckpointSequence: 1,
        previousLifecycleEvidenceId: null,
        lifecycleState: "REVOKED",
        effectiveAtCheckpointId: checkpointId,
        effectiveAtCheckpointSequence: 1,
        sunsetAtCheckpointId: null,
        sunsetAtCheckpointSequence: null,
        revocationEvidenceId: "revocation:u551",
        rotationOverlapEvidenceId: null,
        lifecycleEvidencePayloadHash: "c".repeat(64),
      }],
    })), "KEY_REVOKED");
  });

  it("EV-09 / EVIDENCE-05 rejects real unauthorized rotation evidence", async () => {
    const base = await e2eInput();
    const checkpointId = base.checkpointId as string;
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      lifecycleEvidence: [{
        lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence",
        lifecycleEnvelopeVersion: 1,
        lifecycleEvidenceId: "lifecycle:u551:rotation",
        lifecycleEvidenceType: "KEY_ACTIVATION",
        subjectType: "REGISTRY_KEY",
        subjectId: "synthetic-registry-key-u551-new",
        issuerId: null,
        keyId: "synthetic-registry-key-u551-new",
        registryId: "synthetic-registry-u551",
        bindingCheckpointId: checkpointId,
        bindingCheckpointSequence: 1,
        previousLifecycleEvidenceId: null,
        lifecycleState: "ACTIVE",
        effectiveAtCheckpointId: checkpointId,
        effectiveAtCheckpointSequence: 1,
        sunsetAtCheckpointId: null,
        sunsetAtCheckpointSequence: null,
        revocationEvidenceId: null,
        rotationOverlapEvidenceId: null,
        lifecycleEvidencePayloadHash: "d".repeat(64),
      }],
    })), "ROTATION_CONFLICT");
  });

  it("EV-05 / EVIDENCE-03 rejects real D03 binding mismatch evidence", async () => {
    const base = await e2eInput();
    const checkpointId = base.checkpointId as string;
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      lifecycleEvidence: [{
        lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence",
        lifecycleEnvelopeVersion: 1,
        lifecycleEvidenceId: "lifecycle:u551:binding-id",
        lifecycleEvidenceType: "KEY_ACTIVATION",
        subjectType: "REGISTRY_KEY",
        subjectId: "synthetic-registry-key-u551",
        issuerId: null,
        keyId: "synthetic-registry-key-u551",
        registryId: "synthetic-registry-u551",
        bindingCheckpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(66)),
        bindingCheckpointSequence: 1,
        previousLifecycleEvidenceId: null,
        lifecycleState: "ACTIVE",
        effectiveAtCheckpointId: checkpointId,
        effectiveAtCheckpointSequence: 1,
        sunsetAtCheckpointId: null,
        sunsetAtCheckpointSequence: null,
        revocationEvidenceId: null,
        rotationOverlapEvidenceId: null,
        lifecycleEvidencePayloadHash: "e".repeat(64),
      }],
    })), "REGISTRY_CHAIN_CONFLICT");
  });

  it("E2E-16 rejects D08 construction epoch failure", async () => {
    const base = await e2eInput();
    const checkpointId = base.checkpointId as string;
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      lifecycleEvidence: [{
        lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence",
        lifecycleEnvelopeVersion: 1,
        lifecycleEvidenceId: "lifecycle:u551:epoch",
        lifecycleEvidenceType: "KEY_ACTIVATION",
        subjectType: "REGISTRY_KEY",
        subjectId: "synthetic-registry-key-u551",
        issuerId: null,
        keyId: "synthetic-registry-key-u551",
        registryId: "synthetic-registry-u551",
        bindingCheckpointId: checkpointId,
        bindingCheckpointSequence: 1,
        previousLifecycleEvidenceId: null,
        lifecycleState: "NOT_PROVEN",
        effectiveAtCheckpointId: checkpointId,
        effectiveAtCheckpointSequence: 1,
        sunsetAtCheckpointId: null,
        sunsetAtCheckpointSequence: null,
        revocationEvidenceId: null,
        rotationOverlapEvidenceId: null,
        lifecycleEvidencePayloadHash: "b".repeat(64),
      }],
    })), "LIFECYCLE_STATE_UNPROVABLE");
  });

  it("EV-06 / EVIDENCE-03 rejects real D12 lifecycle binding mismatch evidence", async () => {
    const base = await e2eInput();
    const checkpointId = base.checkpointId as string;
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      lifecycleEvidence: [{
        lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence",
        lifecycleEnvelopeVersion: 1,
        lifecycleEvidenceId: "lifecycle:u551:binding-sequence",
        lifecycleEvidenceType: "KEY_ACTIVATION",
        subjectType: "REGISTRY_KEY",
        subjectId: "synthetic-registry-key-u551",
        issuerId: null,
        keyId: "synthetic-registry-key-u551",
        registryId: "synthetic-registry-u551",
        bindingCheckpointId: checkpointId,
        bindingCheckpointSequence: 2,
        previousLifecycleEvidenceId: null,
        lifecycleState: "ACTIVE",
        effectiveAtCheckpointId: checkpointId,
        effectiveAtCheckpointSequence: 1,
        sunsetAtCheckpointId: null,
        sunsetAtCheckpointSequence: null,
        revocationEvidenceId: null,
        rotationOverlapEvidenceId: null,
        lifecycleEvidencePayloadHash: "f".repeat(64),
      }],
    })), "REGISTRY_CHAIN_CONFLICT");
  });

  it("EV-10 / EVIDENCE-06 rejects real partial commit evidence", async () => {
    const base = await e2eInput();
    const partialCommitEvidence = await buildSyntheticPartialCommitEvidenceV1({
      partialCommitEvidenceId: "partial:u551:e2e",
      registryId: "synthetic-registry-u551",
      checkpointId: base.checkpointId as string,
      checkpointSequence: 1,
      registryEntrySnapshotHash: base.freshnessEvidence.registryEntrySnapshotHash,
      p256P1363: base.registry.p256P1363,
      sha256: sha256Provider,
    });
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      partialCommitEvidence,
    }), "RECOVERY_REQUIRED");
  });

  it("FRESH-01 rejects missing Freshness Evidence", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      freshnessEvidence: undefined,
    })), "FRESHNESS_UNPROVABLE");
  });

  it("FRESH-02 rejects invalid Freshness Evidence", async () => {
    const base = await e2eInput();
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      freshnessEvidence: {
        ...base.freshnessEvidence,
        signatureBytes: "f".repeat(128),
      },
    }), "FRESHNESS_UNPROVABLE");
  });

  it("FRESH-03 rejects a Checkpoint below the trusted Lower Bound", async () => {
    const base = await e2eInput();
    const stale = await buildSyntheticFreshnessEvidenceV1({
      freshnessEvidenceId: "freshness:u551:lower-bound",
      registryId: "synthetic-registry-u551",
      checkpointId: base.checkpointId as string,
      checkpointSequence: 1,
      registryEntrySnapshotHash: base.freshnessEvidence.registryEntrySnapshotHash,
      trustedLowerBoundCheckpointId: encodeSyntheticCheckpointId(new Uint8Array(32).fill(67)),
      trustedLowerBoundCheckpointSequence: 2,
      freshnessState: "CURRENT",
      p256P1363: base.registry.p256P1363,
      sha256: sha256Provider,
    });
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      freshnessEvidence: stale,
    }), "STALE_STATE");
  });

  it("FRESH-04 accepts independently authenticated Freshness Evidence", async () => {
    const result = await runSyntheticTrustChainV1(await e2eInput());
    expect(result.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
  });

  it("ID-01 accepts an independent 32-byte random ID", async () => {
    const base = await e2eInput();
    const result = await runSyntheticTrustChainV1(base);
    expect(result.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
  });

  it("ID-02 fails closed when no random source is provided", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      checkpointRandom32: undefined,
      checkpointRandom32Provider: undefined,
      checkpointId: undefined,
    })), "SCHEMA_MISMATCH");
  });

  it("ID-03 rejects random bytes with the wrong length", async () => {
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      checkpointRandom32: new Uint8Array(31).fill(44),
      checkpointId: undefined,
    })), "SCHEMA_MISMATCH");
  });

  it("ID-04 produces different IDs from different random inputs", async () => {
    const left = await runSyntheticTrustChainV1(await e2eInput({
      checkpointRandom32: new Uint8Array(32).fill(44),
    }));
    const right = await runSyntheticTrustChainV1(await e2eInput({
      checkpointRandom32: new Uint8Array(32).fill(45),
    }));
    expect(left.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    expect(right.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    if (left.status === "SYNTHETIC_TRUST_FEASIBILITY_PASS" &&
        right.status === "SYNTHETIC_TRUST_FEASIBILITY_PASS") {
      expect(left.checkpoint.checkpointId).not.toBe(right.checkpoint.checkpointId);
    }
  });

  it("REG-01 leaves the caller Registry unchanged after Receipt failure", async () => {
    const pkg = await packageFixture();
    const issuer = issuerRoot();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    const signedReceipt = await buildSyntheticSignedReceiptEnvelopeV1({
      receipt: pkg.receipt,
      issuerId: issuer.issuerId,
      keyId: issuer.keyId,
      p256P1363: issuer.p256P1363,
    });
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      issuer,
      syntheticRegistry: registry,
      signedReceipt: {
        ...signedReceipt,
        signatureBytes: "f".repeat(128),
      },
    })), "INVALID_SIGNATURE");
    expect(registry.list()).toHaveLength(0);
  });

  it("REG-02 leaves the caller Registry unchanged after Checkpoint failure", async () => {
    const base = await e2eInput();
    const first = await runSyntheticTrustChainV1(base);
    expect(first.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    if (first.status !== "SYNTHETIC_TRUST_FEASIBILITY_PASS") return;
    const callerRegistry = new FutureThemeChainSyntheticRegistryV1();
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      syntheticRegistry: callerRegistry,
      verificationCheckpoint: {
        ...first.checkpoint,
        authenticationEvidence: {
          ...first.checkpoint.authenticationEvidence,
          signatureBytes: "f".repeat(128),
        },
      },
    }), "INVALID_SIGNATURE");
    expect(callerRegistry.list()).toHaveLength(0);
  });

  it("REG-03 leaves the caller Registry unchanged after Lifecycle failure", async () => {
    const callerRegistry = new FutureThemeChainSyntheticRegistryV1();
    expectFailure(await runSyntheticTrustChainV1(await e2eInput({
      syntheticRegistry: callerRegistry,
      lifecycleEvidence: [{
        lifecycleEnvelopeFormat: "BRMFutureThemeChainAuthenticatedLifecycleEvidence",
        lifecycleEnvelopeVersion: 1,
        lifecycleEvidenceId: "lifecycle:u551:reg-failure",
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
    })), "REGISTRY_KEY_MISMATCH");
    expect(callerRegistry.list()).toHaveLength(0);
  });

  it("TRUST-E2E-15 rejects missing trusted Issuer ID before registration", async () => {
    const callerRegistry = new FutureThemeChainSyntheticRegistryV1();
    const issuer = issuerRoot();
    const base = await e2eInput({ issuer, syntheticRegistry: callerRegistry });
    const checkpointId = base.checkpointId as string;
    const revoked = await buildSyntheticSignedLifecycleEvidenceV1({
      lifecycleEvidenceId: "lifecycle:u551:issuer-trust-15",
      lifecycleEvidenceType: "ISSUER_REVOCATION",
      subjectType: "ISSUER",
      subjectId: issuer.issuerId,
      issuerId: issuer.issuerId,
      keyId: null,
      registryId: "synthetic-registry-u551",
      bindingCheckpointId: checkpointId,
      bindingCheckpointSequence: 1,
      previousLifecycleEvidenceId: null,
      lifecycleState: "REVOKED",
      effectiveAtCheckpointId: checkpointId,
      effectiveAtCheckpointSequence: 1,
      sunsetAtCheckpointId: null,
      sunsetAtCheckpointSequence: null,
      revocationEvidenceId: "revocation:u551:issuer-trust-15",
      rotationOverlapEvidenceId: null,
      signerTrustRootId: issuer.trustRootId as string,
      signerId: issuer.issuerId,
      signerKeyId: issuer.keyId,
      sha256: sha256Provider,
      p256P1363: issuer.p256P1363,
    });
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      trustedIssuerId: undefined,
      lifecycleEvidence: [revoked],
    }), "SCHEMA_MISMATCH");
    expect(callerRegistry.list()).toHaveLength(0);
  });

  it("TRUST-E2E-16 rejects failed Issuer revocation verification before registration", async () => {
    const callerRegistry = new FutureThemeChainSyntheticRegistryV1();
    const issuer = issuerRoot();
    const checkpointId = encodeSyntheticCheckpointId(new Uint8Array(32).fill(44));
    const revoked = await buildSyntheticSignedLifecycleEvidenceV1({
      lifecycleEvidenceId: "lifecycle:u551:issuer-revoked",
      lifecycleEvidenceType: "ISSUER_REVOCATION",
      subjectType: "ISSUER",
      subjectId: issuer.issuerId,
      issuerId: issuer.issuerId,
      keyId: null,
      registryId: "synthetic-registry-u551",
      bindingCheckpointId: checkpointId,
      bindingCheckpointSequence: 1,
      previousLifecycleEvidenceId: null,
      lifecycleState: "REVOKED",
      effectiveAtCheckpointId: checkpointId,
      effectiveAtCheckpointSequence: 1,
      sunsetAtCheckpointId: null,
      sunsetAtCheckpointSequence: null,
      revocationEvidenceId: "revocation:u551:issuer",
      rotationOverlapEvidenceId: null,
      signerTrustRootId: issuer.trustRootId as string,
      signerId: issuer.issuerId,
      signerKeyId: issuer.keyId,
      sha256: sha256Provider,
      p256P1363: issuer.p256P1363,
    });
    const base = await e2eInput({ issuer, syntheticRegistry: callerRegistry, lifecycleEvidence: [revoked] });
    expectFailure(await runSyntheticTrustChainV1({
      ...base,
      trustedIssuerTrustRootId: "wrong-issuer-trust-root",
    }), "ISSUER_KEY_CONFLICT");
    expect(callerRegistry.list()).toHaveLength(0);
  });

  it("TRUST-E2E-17 rejects attempted ACTIVE restore and no registration", async () => {
    const callerRegistry = new FutureThemeChainSyntheticRegistryV1();
    const issuer = issuerRoot();
    const checkpointId = encodeSyntheticCheckpointId(new Uint8Array(32).fill(44));
    const active = await buildSyntheticSignedLifecycleEvidenceV1({
      lifecycleEvidenceId: "lifecycle:u551:issuer-active",
      lifecycleEvidenceType: "ISSUER_REVOCATION",
      subjectType: "ISSUER",
      subjectId: issuer.issuerId,
      issuerId: issuer.issuerId,
      keyId: null,
      registryId: "synthetic-registry-u551",
      bindingCheckpointId: checkpointId,
      bindingCheckpointSequence: 1,
      previousLifecycleEvidenceId: null,
      lifecycleState: "ACTIVE",
      effectiveAtCheckpointId: checkpointId,
      effectiveAtCheckpointSequence: 1,
      sunsetAtCheckpointId: null,
      sunsetAtCheckpointSequence: null,
      revocationEvidenceId: "revocation:u551:issuer-active-marker",
      rotationOverlapEvidenceId: null,
      signerTrustRootId: issuer.trustRootId as string,
      signerId: issuer.issuerId,
      signerKeyId: issuer.keyId,
      sha256: sha256Provider,
      p256P1363: issuer.p256P1363,
    });
    const revoked = await buildSyntheticSignedLifecycleEvidenceV1({
      lifecycleEvidenceId: "lifecycle:u551:issuer-revoked",
      lifecycleEvidenceType: "ISSUER_REVOCATION",
      subjectType: "ISSUER",
      subjectId: issuer.issuerId,
      issuerId: issuer.issuerId,
      keyId: null,
      registryId: "synthetic-registry-u551",
      bindingCheckpointId: checkpointId,
      bindingCheckpointSequence: 1,
      previousLifecycleEvidenceId: active.lifecycleEvidenceId,
      lifecycleState: "REVOKED",
      effectiveAtCheckpointId: checkpointId,
      effectiveAtCheckpointSequence: 2,
      sunsetAtCheckpointId: null,
      sunsetAtCheckpointSequence: null,
      revocationEvidenceId: "revocation:u551:issuer",
      rotationOverlapEvidenceId: null,
      signerTrustRootId: issuer.trustRootId as string,
      signerId: issuer.issuerId,
      signerKeyId: issuer.keyId,
      sha256: sha256Provider,
      p256P1363: issuer.p256P1363,
    });
    const restored = await buildSyntheticSignedLifecycleEvidenceV1({
      lifecycleEvidenceId: "lifecycle:u551:issuer-restored",
      lifecycleEvidenceType: "ISSUER_REVOCATION",
      subjectType: "ISSUER",
      subjectId: issuer.issuerId,
      issuerId: issuer.issuerId,
      keyId: null,
      registryId: "synthetic-registry-u551",
      bindingCheckpointId: checkpointId,
      bindingCheckpointSequence: 1,
      previousLifecycleEvidenceId: revoked.lifecycleEvidenceId,
      lifecycleState: "ACTIVE",
      effectiveAtCheckpointId: checkpointId,
      effectiveAtCheckpointSequence: 3,
      sunsetAtCheckpointId: null,
      sunsetAtCheckpointSequence: null,
      revocationEvidenceId: "revocation:u551:issuer-restored-marker",
      rotationOverlapEvidenceId: null,
      signerTrustRootId: issuer.trustRootId as string,
      signerId: issuer.issuerId,
      signerKeyId: issuer.keyId,
      sha256: sha256Provider,
      p256P1363: issuer.p256P1363,
    });
    const base = await e2eInput({
      issuer,
      syntheticRegistry: callerRegistry,
      lifecycleEvidence: [restored, revoked, active],
    });
    expectFailure(await runSyntheticTrustChainV1(base), "ISSUER_REVOKED");
    expect(callerRegistry.list()).toHaveLength(0);
  });

  it("REG-04 registers an Entry only after complete success", async () => {
    const callerRegistry = new FutureThemeChainSyntheticRegistryV1();
    const result = await runSyntheticTrustChainV1(await e2eInput({
      syntheticRegistry: callerRegistry,
    }));
    expect(result.status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    expect(callerRegistry.list()).toHaveLength(1);
  });

  it("REG-05 repeated execution leaves no partial or duplicate state", async () => {
    const callerRegistry = new FutureThemeChainSyntheticRegistryV1();
    const base = await e2eInput({ syntheticRegistry: callerRegistry });
    expect((await runSyntheticTrustChainV1(base)).status).toBe("SYNTHETIC_TRUST_FEASIBILITY_PASS");
    expectFailure(await runSyntheticTrustChainV1(base), "IDENTITY_CONFLICT");
    expect(callerRegistry.list()).toHaveLength(1);
  });

});
