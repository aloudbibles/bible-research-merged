/// <reference types="node" />
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { SqlJsStatic } from "sql.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";
import type { FutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";
import { normalizeFutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/index.js";
import {
  FutureThemeChainSyntheticRegistryV1,
  verifyFutureThemeChainPublicationAuthorityV1,
  validateSyntheticRegistryEntryV1,
  type FutureThemeChainSha256ProviderV1,
  type FutureThemeChainSyntheticRegistryEntryV1,
} from "../../../src/core/futureThemeChainPublicationAuthority/index.js";
import { buildSyntheticFutureThemeChainProductPackage } from "../../../src/platform/futureThemeChainProductSnapshot/buildSyntheticFutureThemeChainProductPackage.js";
import type { FutureThemeChainSyntheticProductPackage } from "../../../src/platform/futureThemeChainProductSnapshot/FutureThemeChainProductSnapshotTypes.js";
import { verifyFutureThemeChainProductSnapshot } from "../../../src/platform/futureThemeChainProductSnapshot/verifyFutureThemeChainProductSnapshot.js";
import { readFutureThemeChainSnapshot } from "../../../src/application/futureThemeChainReader/readFutureThemeChainSnapshot.js";

let sqlJsPromise: Promise<SqlJsStatic> | undefined;
function getSqlJs(): Promise<SqlJsStatic> {
  sqlJsPromise ??= initializeNodeSqlJs();
  return sqlJsPromise;
}

function sha256(bytes: Uint8Array): Promise<string> {
  return Promise.resolve(createHash("sha256").update(bytes).digest("hex"));
}

function payload(expression: "n+644" | "n+737" = "n+644"): FutureThemeChainInputV1 {
  const formulaId = expression === "n+644"
    ? "formula-translation-n-plus-644"
    : "formula-translation-n-plus-737";
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: formulaId,
      expression,
      title: `Synthetic ${expression}`,
      summary: "Synthetic authority fixture",
      formulaSpecific: { opaqueFormula: ["preserve", 1] },
    },
    dataset: {
      datasetId: `dataset:${expression}:1`,
      datasetCode: `DS_${expression === "n+644" ? "644" : "737"}`,
      title: "Synthetic Authority Dataset",
      datasetSpecific: { opaqueDataset: { nested: true } },
    },
    revision: {
      revisionId: `revision:${expression}:1`,
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic publication",
      revisionSpecific: { opaqueRevision: "preserve" },
    },
    revisions: [{
      revisionId: `revision:${expression}:1`,
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "PUBLISHED",
      changeSummary: "Synthetic publication",
      revisionSpecific: { opaqueRevision: "preserve" },
    }],
    members: [{
      memberId: `member:${expression}`,
      memberKey: `MEMBER_${expression}`,
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      bookLabel: "Genesis",
      startChapter: 1,
      endChapter: 2,
      canonicalOrder: 1,
      parentDatasetId: `dataset:${expression}:1`,
      memberSpecific: { opaqueMember: "preserve" },
    }],
    chapterMembers: [{
      chapterMemberId: `chapter-member:${expression}`,
      chapterThemeId: `chapter:${expression}`,
      memberId: `member:${expression}`,
      chapterNumber: 1,
      summary: "Synthetic chapter member",
      actionChain: "Synthetic action",
      memberSpecific: { opaqueChapterMember: "preserve" },
    }],
    chapters: [{
      chapterThemeId: `chapter:${expression}`,
      sequenceNo: 1,
      parentChapterThemeId: null,
      themeName: "Synthetic Chapter",
      themeShortLabel: "Synthetic",
      commonQuestion: "Synthetic question?",
      compactQuestion: "Synthetic compact",
      boundaryCounterevidence: "Synthetic boundary",
      researchStatus: "FROZEN",
      researchConfidence: "HIGH",
      displayOrder: 1,
      chapterSpecific: { opaqueChapter: "preserve" },
    }],
    steps: [{
      themeStepId: `step:${expression}`,
      chapterThemeId: `chapter:${expression}`,
      stepNo: 1,
      focus: "Synthetic focus",
      correspondence: "Synthetic correspondence",
      displayOrder: 1,
      stepSpecific: { opaqueStep: "preserve" },
    }],
    stepMembers: [{
      stepMemberId: `step-member:${expression}`,
      stepThemeId: `step:${expression}`,
      memberId: `member:${expression}`,
      sourceReference: "Genesis 1:1",
      observation: "Synthetic observation",
      referenceKind: "VERSE",
      memberSpecific: { opaqueStepMember: "preserve" },
      anchors: [{
        anchorId: `anchor:${expression}`,
        anchorOrder: 1,
        workCode: "SYNTHETIC",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 1,
        endVerse: 2,
        sourceReference: "Genesis 1:1-2",
        parentStepMemberId: `step-member:${expression}`,
        anchorSpecific: { opaqueAnchor: "preserve" },
      }],
    }],
    anchors: [{
      anchorId: `anchor:${expression}`,
      anchorOrder: 1,
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      startChapter: 1,
      startVerse: 1,
      endChapter: 1,
      endVerse: 2,
      sourceReference: "Genesis 1:1-2",
      parentStepMemberId: `step-member:${expression}`,
      anchorSpecific: { opaqueAnchor: "preserve" },
    }],
    transitions: [],
    notes: [{
      noteId: `note:${expression}`,
      chapterThemeId: null,
      noteType: "METHOD",
      title: "Synthetic note",
      content: "Synthetic note content",
      displayOrder: 1,
      noteSpecific: { opaqueNote: "preserve" },
    }],
    ...(expression === "n+644"
      ? { nPlus644: { opaqueExpression: "644-preserve" } }
      : { nPlus737: { opaqueExpression: "737-preserve" } }),
  };
}

let syntheticPackage: FutureThemeChainSyntheticProductPackage;

async function packageFixture(): Promise<FutureThemeChainSyntheticProductPackage> {
  if (syntheticPackage) return syntheticPackage;
  const normalized = normalizeFutureThemeChainInputV1(payload("n+644"));
  const result = await buildSyntheticFutureThemeChainProductPackage(normalized, {
    publicationId: "publication:authority:u541",
    sourceIdentity: "synthetic://authority/source-u541",
  }, getSqlJs);
  expect(result.status).toBe("BUILT");
  if (result.status !== "BUILT") throw new Error(result.message);
  syntheticPackage = result.package;
  return syntheticPackage;
}

function exactRequest() {
  return {
    kind: "EXACT_REVISION" as const,
    formulaId: "formula-translation-n-plus-644" as const,
    datasetId: "dataset:n+644:1",
    revisionId: "revision:n+644:1",
    publicationId: "publication:authority:u541",
  };
}

async function entryForPackage(
  pkg: FutureThemeChainSyntheticProductPackage,
  overrides: Partial<FutureThemeChainSyntheticRegistryEntryV1> = {},
): Promise<FutureThemeChainSyntheticRegistryEntryV1> {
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
    immutableAssetLocator: "synthetic://immutable/u541/package",
    assetAvailability: "AVAILABLE",
    registryStatus: "ACTIVE",
    publicationState: "PUBLISHED",
    supersedesRevisionId: null,
    supersededByRevisionId: null,
    currentRelationship: "CURRENT",
    ...overrides,
  };
}

async function verifyPackage(
  pkg: FutureThemeChainSyntheticProductPackage,
  overrides: Partial<FutureThemeChainSyntheticRegistryEntryV1> = {},
) {
  const registry = new FutureThemeChainSyntheticRegistryV1();
  const entry = await entryForPackage(pkg, overrides);
  const registered = registry.register(entry);
  expect(registered.status).toBe("REGISTERED");
  return verifyFutureThemeChainPublicationAuthorityV1({
    request: exactRequest(),
    registry,
    manifestBytes: pkg.manifestBytes,
    sqliteBytes: pkg.sqliteBytes,
    receipt: pkg.receipt,
    sha256,
  });
}

describe("UNIT-U5.4.1 synthetic Publication Authority and Registry feasibility", () => {
  it("A01 accepts the known synthetic issuer and proves no formal authority", async () => {
    const pkg = await packageFixture();
    const result = await verifyPackage(pkg);
    expect(result.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    if (result.status === "SYNTHETIC_CONTRACT_FEASIBILITY_PASS") {
      expect(result.authorityClassification).toBe("SYNTHETIC_ONLY");
      expect(result.formalAuthorityProven).toBe(false);
      expect(result.productionReady).toBe(false);
    }
  });

  it("A01 rejects an unknown issuer", async () => {
    const pkg = await packageFixture();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(await entryForPackage(pkg));
    const result = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry,
      manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt: { ...pkg.receipt, issuerIdentity: "REAL_AUTHORITY" },
      sha256,
    });
    expect(result.status).toBe("FEASIBILITY_FAILED");
    if (result.status === "FEASIBILITY_FAILED") expect(result.code).toBe("UNKNOWN_ISSUER");
  });

  it("A02 rejects issuer and Receipt mismatch", async () => {
    const pkg = await packageFixture();
    const result = await verifyPackage(pkg, { receiptIdentity: "receipt:other" });
    expect(result.status).toBe("FEASIBILITY_FAILED");
    if (result.status === "FEASIBILITY_FAILED") expect(result.code).toBe("IDENTITY_CONFLICT");
  });

  it("A03 keeps synthetic Registry and Receipt independent inputs", async () => {
    const pkg = await packageFixture();
    const result = await verifyPackage(pkg);
    expect(result.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
  });

  it("A04 rejects missing or conflicting Receipt identity", async () => {
    const pkg = await packageFixture();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(await entryForPackage(pkg));
    const missing = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(), registry, manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes, receipt: null, sha256,
    });
    expect(missing.status).toBe("FEASIBILITY_FAILED");
    if (missing.status === "FEASIBILITY_FAILED") expect(missing.code).toBe("UNTRUSTED_RECEIPT");

    const conflicting = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(), registry, manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt: { ...pkg.receipt, receiptId: "receipt:conflict" }, sha256,
    });
    expect(conflicting.status).toBe("FEASIBILITY_FAILED");
  });

  it("A05 supports exact Registry lookup and rejects missing Registry entry", async () => {
    const pkg = await packageFixture();
    const empty = new FutureThemeChainSyntheticRegistryV1();
    const missing = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(), registry: empty, manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes, receipt: pkg.receipt, sha256,
    });
    expect(missing.status).toBe("FEASIBILITY_FAILED");
    if (missing.status === "FEASIBILITY_FAILED") expect(missing.code).toBe("NOT_FOUND");

    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(await entryForPackage(pkg));
    expect(registry.findExact(exactRequest()).status).toBe("FOUND");
  });

  it("A05 rejects duplicate and conflicting Registry entries", async () => {
    const pkg = await packageFixture();
    const entry = await entryForPackage(pkg);
    const registry = new FutureThemeChainSyntheticRegistryV1();
    expect(registry.register(entry).status).toBe("REGISTERED");
    expect(registry.register(entry).status).toBe("DUPLICATE_REGISTRY_ENTRY");
    expect(registry.findExact(exactRequest()).status).toBe("FOUND");
    expect(registry.list()).toHaveLength(1);

    const conflictRegistry = new FutureThemeChainSyntheticRegistryV1();
    conflictRegistry.register(entry);
    expect(conflictRegistry.register({ ...entry, sqliteSha256: "f".repeat(64) }).status).toBe("IDENTITY_CONFLICT");
  });

  it("A06 verifies real Manifest and SQLite hashes and byte lengths", async () => {
    const pkg = await packageFixture();
    const success = await verifyPackage(pkg);
    expect(success.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");

    const mismatchRegistry = new FutureThemeChainSyntheticRegistryV1();
    mismatchRegistry.register(await entryForPackage(pkg, { manifestSha256: "f".repeat(64) }));
    const mismatch = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(), registry: mismatchRegistry,
      manifestBytes: pkg.manifestBytes, sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt, sha256,
    });
    expect(mismatch.status).toBe("FEASIBILITY_FAILED");
  });

  it("A06 rejects replacement and mixed Revision assets", async () => {
    const pkg = await packageFixture();
    const replacedManifest = new TextEncoder().encode(JSON.stringify({
      ...pkg.manifest,
      revisionId: "revision:other",
    }));
    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(await entryForPackage(pkg));
    const result = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(), registry,
      manifestBytes: replacedManifest, sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt, sha256,
    });
    expect(result.status).toBe("FEASIBILITY_FAILED");
  });

  it("A07 performs exact Revision selection with no latest fallback", async () => {
    const pkg = await packageFixture();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(await entryForPackage(pkg));
    const missing = await verifyFutureThemeChainPublicationAuthorityV1({
      request: { ...exactRequest(), revisionId: "revision:n+755:99" },
      registry, manifestBytes: pkg.manifestBytes, sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt, sha256,
    });
    expect(missing.status).toBe("FEASIBILITY_FAILED");
    if (missing.status === "FEASIBILITY_FAILED") expect(missing.code).toBe("NOT_FOUND");
  });

  it("A07 rejects stale registry and supersession conflict", async () => {
    const pkg = await packageFixture();
    expect((await verifyPackage(pkg, { registryStatus: "STALE" })).status).toBe("FEASIBILITY_FAILED");
    expect((await verifyPackage(pkg, {
      publicationState: "SUPERSEDED",
      supersededByRevisionId: "revision:n+644:2",
      supersedesRevisionId: null,
      currentRelationship: "NOT_CURRENT",
    })).status).toBe("FEASIBILITY_FAILED");
  });

  it("A07 rejects unknown Current relationship", async () => {
    const pkg = await packageFixture();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    const entry = await entryForPackage(pkg, { currentRelationship: "UNKNOWN" });
    expect(() => registry.register(entry)).toThrow(/INVALID_SYNTHETIC_REGISTRY_ENTRY/);
    expect(registry.list()).toHaveLength(0);
  });

  it("A08 rejects revoked and recovery-required Publication states", async () => {
    const pkg = await packageFixture();
    expect((await verifyPackage(pkg, { publicationState: "REVOKED", currentRelationship: "NOT_CURRENT" })).status).toBe("FEASIBILITY_FAILED");
    expect((await verifyPackage(pkg, { publicationState: "RECOVERY_REQUIRED", currentRelationship: "NOT_CURRENT" })).status).toBe("FEASIBILITY_FAILED");
  });

  it("A09 performs no Ledger or Current mutation", async () => {
    const pkg = await packageFixture();
    const result = await verifyPackage(pkg);
    expect(result.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    if (result.status === "SYNTHETIC_CONTRACT_FEASIBILITY_PASS") {
      expect(result.entry.currentRelationship).toBe("CURRENT");
      expect(result.entry.immutableAssetLocator).toBe("synthetic://immutable/u541/package");
    }
  });

  it("A10 fails closed for recovery-required registry state", async () => {
    const pkg = await packageFixture();
    const result = await verifyPackage(pkg, { registryStatus: "RECOVERY_REQUIRED" });
    expect(result.status).toBe("FEASIBILITY_FAILED");
    if (result.status === "FEASIBILITY_FAILED") expect(result.code).toBe("RECOVERY_REQUIRED");
  });

  it("A11 rejects PUBLISHED_RECEIPT as independent production Reader evidence", async () => {
    const pkg = await packageFixture();
    const verification = await verifyFutureThemeChainProductSnapshot(
      exactRequest(),
      pkg,
      getSqlJs,
    );
    expect(verification.status).toBe("SNAPSHOT");
    if (verification.status !== "SNAPSHOT") return;
    const reader = await readFutureThemeChainSnapshot({
      readSnapshot: async () => ({
        status: "SNAPSHOT",
        snapshot: { ...verification.snapshot, sourceClass: "PUBLISHED_RECEIPT" },
      }),
    }, exactRequest());
    expect(reader.status).toBe("MANUAL_INTERVENTION");
  });

  it("A12 keeps synthetic verification isolated and leaves package bytes unchanged", async () => {
    const pkg = await packageFixture();
    const manifestBefore = await sha256(pkg.manifestBytes);
    const sqliteBefore = await sha256(pkg.sqliteBytes);
    const result = await verifyPackage(pkg);
    expect(result.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    expect(await sha256(pkg.manifestBytes)).toBe(manifestBefore);
    expect(await sha256(pkg.sqliteBytes)).toBe(sqliteBefore);
  });

  it("registry duplicate and conflict registration have no mutation side effects", async () => {
    const pkg = await packageFixture();
    const entry = await entryForPackage(pkg);
    const registry = new FutureThemeChainSyntheticRegistryV1();

    expect(registry.register(entry).status).toBe("REGISTERED");
    const before = registry.list();
    expect(registry.register({ ...entry }).status).toBe("DUPLICATE_REGISTRY_ENTRY");
    expect(registry.list()).toHaveLength(1);
    expect(registry.list()[0]).toBe(before[0]);
    expect(registry.findExact(exactRequest()).status).toBe("FOUND");

    expect(registry.register({ ...entry, sqliteSha256: "f".repeat(64) }).status).toBe("IDENTITY_CONFLICT");
    expect(registry.list()).toHaveLength(1);
    expect(registry.list()[0]).toBe(before[0]);
    expect(registry.findExact(exactRequest()).status).toBe("FOUND");
  });

  it("registry rejects operational and supersession state conflicts without mutation", async () => {
    const pkg = await packageFixture();
    const entry = await entryForPackage(pkg);
    const scenarios: Array<Partial<FutureThemeChainSyntheticRegistryEntryV1>> = [
      { registryStatus: "STALE" },
      { registryStatus: "RECOVERY_REQUIRED" },
      { assetAvailability: "MISSING" },
      { assetAvailability: "STALE" },
      { currentRelationship: "NOT_CURRENT" },
      { publicationState: "REVOKED", supersededByRevisionId: null, currentRelationship: "NOT_CURRENT" },
      { publicationState: "SUPERSEDED", supersededByRevisionId: "revision:n+644:2", currentRelationship: "NOT_CURRENT" },
      { supersedesRevisionId: "revision:n+644:0" },
      { supersededByRevisionId: "revision:n+644:2" },
    ];
    for (const overrides of scenarios) {
      const registry = new FutureThemeChainSyntheticRegistryV1();
      expect(registry.register(entry).status).toBe("REGISTERED");
      const originalEntry = registry.list()[0];
      const originalEntrySnapshot = { ...originalEntry };
      const candidate = { ...entry, ...overrides };
      const validation = validateSyntheticRegistryEntryV1(candidate);
      if (!validation.valid) {
        expect(() => registry.register(candidate)).toThrow(
          /INVALID_SYNTHETIC_REGISTRY_ENTRY/,
        );
      } else {
        const conflict = registry.register(candidate);
        expect(conflict.status).toBe("IDENTITY_CONFLICT");
      }
      expect(registry.list()).toHaveLength(1);
      expect(registry.list()[0]).toBe(originalEntry);
      expect(registry.list()[0]).toEqual(originalEntrySnapshot);
      expect(registry.findExact(exactRequest()).status).toBe("FOUND");
    }
  });

  it("registry structural validation rejects self-supersession combinations", async () => {
    const pkg = await packageFixture();
    const entry = await entryForPackage(pkg);
    const invalid: Array<Partial<FutureThemeChainSyntheticRegistryEntryV1>> = [
      { publicationState: "SUPERSEDED", currentRelationship: "CURRENT", supersededByRevisionId: "revision:n+644:2" },
      { publicationState: "REVOKED", currentRelationship: "CURRENT" },
      { publicationState: "RECOVERY_REQUIRED", currentRelationship: "CURRENT" },
      { publicationState: "SUPERSEDED", currentRelationship: "NOT_CURRENT", supersededByRevisionId: null },
      { publicationState: "PUBLISHED", currentRelationship: "UNKNOWN" },
      { supersedesRevisionId: "revision:n+644:1" },
      { supersededByRevisionId: "revision:n+644:1" },
      { supersedesRevisionId: "revision:n+644:2", supersededByRevisionId: "revision:n+755:2" },
      { publicationState: "PUBLISHED", supersededByRevisionId: "revision:n+755:2" },
    ];
    for (const overrides of invalid) {
      expect(validateSyntheticRegistryEntryV1({ ...entry, ...overrides }).valid).toBe(false);
      const registry = new FutureThemeChainSyntheticRegistryV1();
      expect(() => registry.register({ ...entry, ...overrides })).toThrow(/INVALID_SYNTHETIC_REGISTRY_ENTRY/);
      expect(registry.list()).toHaveLength(0);
    }
    for (const overrides of [
      { supersedesRevisionId: entry.revisionId },
      { supersededByRevisionId: entry.revisionId },
    ]) {
      const registry = new FutureThemeChainSyntheticRegistryV1();
      expect(() => registry.register({ ...entry, ...overrides })).toThrow(/INVALID_SYNTHETIC_REGISTRY_ENTRY/);
      expect(registry.list()).toHaveLength(0);
    }
  });

  it("custom Registry entries are revalidated before verification", async () => {
    const pkg = await packageFixture();
    const validEntry = await entryForPackage(pkg);
    const invalidEntries: unknown[] = [
      null,
      {},
      { ...validEntry, productSchemaVersion: 2 },
      { ...validEntry, receiptAuthorityClassification: "REAL_AUTHORITY" },
      { ...validEntry, immutableAssetLocator: "/formal/asset" },
      { ...validEntry, publicationState: "UNKNOWN" },
      { ...validEntry, currentRelationship: "UNKNOWN" },
      { ...validEntry, formulaId: "formula:n+755" },
    ];
    for (const invalidEntry of invalidEntries) {
      const registry = {
        findExact: () => ({ status: "FOUND" as const, entry: invalidEntry as FutureThemeChainSyntheticRegistryEntryV1 }),
      };
      const result = await verifyFutureThemeChainPublicationAuthorityV1({
        request: exactRequest(),
        registry,
        manifestBytes: pkg.manifestBytes,
        sqliteBytes: pkg.sqliteBytes,
        receipt: pkg.receipt,
        sha256,
      });
      expect(result.status).toBe("FEASIBILITY_FAILED");
      if (result.status === "FEASIBILITY_FAILED") {
        expect(result.formalAuthorityProven).toBe(false);
        expect(result.productionReady).toBe(false);
      }
    }
  });

  it("custom Registry identity conflicts and lookup exceptions fail closed", async () => {
    const pkg = await packageFixture();
    const entry = await entryForPackage(pkg);
    const identityConflict = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry: { findExact: () => ({
        status: "FOUND",
        entry: { ...entry, revisionId: "revision:other" },
      }) },
      manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt,
      sha256,
    });
    expect(identityConflict.status).toBe("FEASIBILITY_FAILED");
    if (identityConflict.status === "FEASIBILITY_FAILED") {
      expect(identityConflict.code).toBe("IDENTITY_CONFLICT");
    }

    const thrown = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry: { findExact: () => { throw new Error("malicious registry"); } },
      manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt,
      sha256,
    });
    expect(thrown.status).toBe("FEASIBILITY_FAILED");
    if (thrown.status === "FEASIBILITY_FAILED") {
      expect(thrown.code).toBe("SOURCE_UNAVAILABLE");
    }
  });

  it("verification success and evidence are deeply isolated and immutable", async () => {
    const pkg = await packageFixture();
    const manifest = {
      ...pkg.manifest,
      unknownNested: Object.freeze({ items: Object.freeze([{ value: "original" }]) }),
    } as typeof pkg.manifest & { unknownNested: { items: readonly { value: string }[] } };
    const manifestBytes = new TextEncoder().encode(JSON.stringify(manifest));
    const manifestHash = await sha256(manifestBytes);
    const sqliteHash = await sha256(pkg.sqliteBytes);
    const receipt = {
      ...pkg.receipt,
      formulaExpression: "n+644" as const,
      manifestSha256: manifestHash,
      sqliteSha256: sqliteHash,
      manifestByteLength: manifestBytes.byteLength,
      unknownReceiptNested: Object.freeze({
        items: Object.freeze(["original"]),
        bytes: new Uint8Array([1, 2, 3]),
      }),
    };
    const entry = await entryForPackage(pkg, {
      manifestSha256: manifestHash,
      sqliteSha256: sqliteHash,
      manifestByteLength: manifestBytes.byteLength,
    });
    const nestedEntry = {
      ...entry,
      unknownEntryNested: Object.freeze({
        items: Object.freeze(["original"]),
        bytes: new Uint8Array([4, 5, 6]),
      }),
    };
    const registry = new FutureThemeChainSyntheticRegistryV1();
    expect(registry.register(nestedEntry).status).toBe("REGISTERED");

    const result = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry,
      manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt,
      sha256,
    });
    expect(result.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    if (result.status !== "SYNTHETIC_CONTRACT_FEASIBILITY_PASS") return;

    const resultManifest = result.manifest as typeof manifest;
    const resultReceipt = result.receipt as typeof receipt;
    const resultEntry = result.entry as typeof nestedEntry;
    const repeated = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry,
      manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt,
      sha256,
    });
    expect(repeated.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    if (repeated.status === "SYNTHETIC_CONTRACT_FEASIBILITY_PASS") {
      expect(repeated.manifestSha256).toBe(result.manifestSha256);
      expect(repeated.sqliteSha256).toBe(result.sqliteSha256);
    }
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(resultManifest)).toBe(true);
    expect(Object.isFrozen(resultManifest.unknownNested)).toBe(true);
    expect(Object.isFrozen(resultManifest.unknownNested.items)).toBe(true);
    expect(Object.isFrozen(resultReceipt)).toBe(true);
    expect(Object.isFrozen(resultEntry)).toBe(true);
    expect(resultReceipt.unknownReceiptNested.bytes).not.toBe(receipt.unknownReceiptNested.bytes);
    expect(resultEntry.unknownEntryNested.bytes).not.toBe(nestedEntry.unknownEntryNested.bytes);
    expect(Array.from(resultReceipt.unknownReceiptNested.bytes)).toEqual([1, 2, 3]);
    expect(Array.from(resultEntry.unknownEntryNested.bytes)).toEqual([4, 5, 6]);
    resultReceipt.unknownReceiptNested.bytes[0] = 9;
    resultEntry.unknownEntryNested.bytes[0] = 9;
    expect(receipt.unknownReceiptNested.bytes[0]).toBe(1);
    expect(nestedEntry.unknownEntryNested.bytes[0]).toBe(4);
    const registeredEntry = registry.list()[0] as typeof nestedEntry;
    expect(Array.from(registeredEntry.unknownEntryNested.bytes)).toEqual([4, 5, 6]);
    expect(result.manifestSha256).toBe(manifestHash);
    expect(result.sqliteSha256).toBe(sqliteHash);
    const repeatedAfterEvidenceMutation = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry,
      manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt,
      sha256,
    });
    expect(repeatedAfterEvidenceMutation.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    if (repeatedAfterEvidenceMutation.status === "SYNTHETIC_CONTRACT_FEASIBILITY_PASS") {
      expect(repeatedAfterEvidenceMutation.manifestSha256).toBe(result.manifestSha256);
      expect(repeatedAfterEvidenceMutation.sqliteSha256).toBe(result.sqliteSha256);
    }

    expect(() => {
      (resultManifest as unknown as Record<string, unknown>).revisionId = "revision:mutated";
    }).toThrow();
    expect(() => {
      (resultManifest.unknownNested.items[0] as unknown as Record<string, unknown>).value = "mutated";
    }).toThrow();
    expect(() => {
      (resultReceipt as unknown as Record<string, unknown>).receiptId = "receipt:mutated";
    }).toThrow();
    expect(() => {
      (resultEntry as unknown as Record<string, unknown>).publicationId = "publication:mutated";
    }).toThrow();

    expect(manifest.unknownNested.items[0]?.value).toBe("original");
    expect(receipt.unknownReceiptNested.items[0]).toBe("original");
    expect(nestedEntry.unknownEntryNested.items[0]).toBe("original");
    expect(resultManifest.revisionId).toBe(pkg.manifest.revisionId);
    expect(resultReceipt.receiptId).toBe(pkg.receipt.receiptId);
    expect(resultEntry.publicationId).toBe(pkg.receipt.publicationId);
  });

  it("controlled-looking SHA-256 provider objects cannot elevate trust", async () => {
    const pkg = await packageFixture();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(await entryForPackage(pkg));
    const forgedControlledProvider = {
      providerClass: "CONTROLLED_SHA256_COMPUTATION",
      digest: sha256,
    } as unknown as FutureThemeChainSha256ProviderV1;
    const result = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry,
      manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt,
      sha256: forgedControlledProvider,
    });
    expect(result.status).toBe("FEASIBILITY_FAILED");
    if (result.status === "FEASIBILITY_FAILED") {
      expect(result.code).toBe("SOURCE_UNAVAILABLE");
      expect(result.formalAuthorityProven).toBe(false);
      expect(result.productionReady).toBe(false);
    }
  });

  it("verification copies non-empty Uint8Array inputs without freezing or mutating them", async () => {
    const pkg = await packageFixture();
    const registry = new FutureThemeChainSyntheticRegistryV1();
    registry.register(await entryForPackage(pkg));
    const manifestBytes = new Uint8Array(pkg.manifestBytes);
    const sqliteBytes = new Uint8Array(pkg.sqliteBytes);
    const manifestBefore = await sha256(manifestBytes);
    const sqliteBefore = await sha256(sqliteBytes);
    const result = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry,
      manifestBytes,
      sqliteBytes,
      receipt: pkg.receipt,
      sha256,
    });
    expect(result.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    expect(await sha256(manifestBytes)).toBe(manifestBefore);
    expect(await sha256(sqliteBytes)).toBe(sqliteBefore);
    expect(Object.isFrozen(manifestBytes)).toBe(false);
    expect(Object.isFrozen(sqliteBytes)).toBe(false);
  });

  it("hash providers are explicitly classified and fail closed for malformed or wrong hashes", async () => {
    const pkg = await packageFixture();
    const entry = await entryForPackage(pkg);

    for (const badSha of [
      async () => "0".repeat(63),
      async () => "wrong",
      async () => { throw new Error("provider unavailable"); },
    ]) {
      const registry = new FutureThemeChainSyntheticRegistryV1();
      registry.register(entry);
      const result = await verifyFutureThemeChainPublicationAuthorityV1({
        request: exactRequest(),
        registry,
        manifestBytes: pkg.manifestBytes,
        sqliteBytes: pkg.sqliteBytes,
        receipt: pkg.receipt,
        sha256: badSha,
      });
      expect(result.status).toBe("FEASIBILITY_FAILED");
      if (result.status === "FEASIBILITY_FAILED") {
        expect(result.formalAuthorityProven).toBe(false);
        expect(result.productionReady).toBe(false);
      }
    }

    const synthetic = await import("../../../src/core/futureThemeChainPublicationAuthority/index.js");
    const provider = synthetic.createFutureThemeChainSyntheticSha256ProviderV1(async (bytes) =>
      sha256(bytes));
    const result = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry: (() => {
        const registry = new FutureThemeChainSyntheticRegistryV1();
        registry.register(entry);
        return registry;
      })(),
      manifestBytes: pkg.manifestBytes,
      sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt,
      sha256: provider,
    });
    expect(result.status).toBe("SYNTHETIC_CONTRACT_FEASIBILITY_PASS");
    if (result.status === "SYNTHETIC_CONTRACT_FEASIBILITY_PASS") {
      expect(result.sha256ProviderClassification).toBe("INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY");
    }
  });

  it("changed Manifest and SQLite bytes cannot pass immutable asset binding", async () => {
    const pkg = await packageFixture();
    const entry = await entryForPackage(pkg);

    const changedManifest = new Uint8Array(pkg.manifestBytes);
    changedManifest[changedManifest.length - 1] ^= 1;
    const manifestResult = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry: (() => { const registry = new FutureThemeChainSyntheticRegistryV1(); registry.register(entry); return registry; })(),
      manifestBytes: changedManifest,
      sqliteBytes: pkg.sqliteBytes,
      receipt: pkg.receipt,
      sha256,
    });
    expect(manifestResult.status).toBe("FEASIBILITY_FAILED");

    const changedSqlite = new Uint8Array(pkg.sqliteBytes);
    changedSqlite[0] ^= 1;
    const sqliteResult = await verifyFutureThemeChainPublicationAuthorityV1({
      request: exactRequest(),
      registry: (() => { const registry = new FutureThemeChainSyntheticRegistryV1(); registry.register(entry); return registry; })(),
      manifestBytes: pkg.manifestBytes,
      sqliteBytes: changedSqlite,
      receipt: pkg.receipt,
      sha256,
    });
    expect(sqliteResult.status).toBe("FEASIBILITY_FAILED");
  });
});
