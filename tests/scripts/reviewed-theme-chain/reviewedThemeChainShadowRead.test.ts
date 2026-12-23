
/// <reference types="node" />
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { normalizeReviewedThemeChainAsset } from "../../../scripts/reviewed-theme-chain/normalization/normalizeReviewedThemeChainPilot.js";
import {
  REVIEWED_THEME_CHAIN_LEGACY_PROFILES,
  type ReviewedThemeChainLegacyProfile,
} from "../../../scripts/reviewed-theme-chain/normalization/reviewedThemeChainLegacyProfiles.js";
import { SqliteReviewedThemeChainV3Reader } from "../../../src/platform/sqlite/SqliteReviewedThemeChainV3Reader.js";
import {
  REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES,
  type ReviewedThemeChainV3ProfileId,
  type ReviewedThemeChainV3Snapshot,
} from "../../../src/core/reviewedThemeChainV3/index.js";
import {
  classifyStableReaderError,
  compareShadowReaderRecords,
  validateScriptureIdentityProfile,
  validateV3ExtensionCompleteness,
  validateV3FieldStateCompleteness,
  validateV3ScriptureIdentityCoverage,
  type ReviewedThemeChainShadowReaderRecord,
} from "../../../scripts/reviewed-theme-chain/shadow-read/reviewedThemeChainShadowComparison.js";
import { runReviewedThemeChainShadowRead } from "../../../scripts/reviewed-theme-chain/shadow-read/reviewedThemeChainShadowRead.js";

interface Fixture {
  readonly profile: ReviewedThemeChainLegacyProfile;
  readonly sourceManifestBytes: Uint8Array;
  readonly sourceSqliteBytes: Uint8Array;
  readonly candidateManifestBytes: Uint8Array;
  readonly candidateSqliteBytes: Uint8Array;
  readonly snapshot: ReviewedThemeChainV3Snapshot;
}

const root = resolve(process.cwd());
const profileIds: readonly ReviewedThemeChainV3ProfileId[] = [
  "MARK_2KINGS_LEGACY_V2",
  "LUKE_1SAMUEL_V2",
];
const temporaryDirectories: string[] = [];
const reportDirectories: string[] = [];
const fixtures = new Map<ReviewedThemeChainV3ProfileId, Fixture>();
let wasmBinary: Uint8Array;

function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function sourceDirectory(profileId: ReviewedThemeChainV3ProfileId): string {
  return profileId === "MARK_2KINGS_LEGACY_V2" ? "mark-2kings-1-16" : "luke-1samuel-1-21";
}

async function buildFixture(profileId: ReviewedThemeChainV3ProfileId): Promise<Fixture> {
  const profile = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find((item) => item.id === profileId);
  if (!profile) throw new Error(`Missing approved profile ${profileId}.`);
  const sourceRoot = join(root, "assets", "reviewed-theme-chain", sourceDirectory(profileId));
  const sourceSqliteBytes = new Uint8Array(await readFile(join(sourceRoot, "brm-reviewed-theme-chain.sqlite")));
  const sourceManifestBytes = new Uint8Array(await readFile(join(sourceRoot, "brm-reviewed-theme-chain.manifest.json")));
  const outputRoot = await mkdtemp(join(tmpdir(), "brm-r3b-shadow-read-test-"));
  temporaryDirectories.push(outputRoot);
  const outputDirectory = join(outputRoot, "candidate");
  await mkdir(outputDirectory);
  const generated = await normalizeReviewedThemeChainAsset({
    sourceSqlite: join(sourceRoot, "brm-reviewed-theme-chain.sqlite"),
    sourceManifest: join(sourceRoot, "brm-reviewed-theme-chain.manifest.json"),
    expectedProfile: profileId,
    outputDirectory,
  });
  const candidateManifestBytes = new Uint8Array(await readFile(generated.manifestPath));
  const candidateSqliteBytes = new Uint8Array(await readFile(generated.sqlitePath));
  const reader = await SqliteReviewedThemeChainV3Reader.open({
    expectedProfileId: profileId,
    manifestBytes: candidateManifestBytes,
    databaseBytes: candidateSqliteBytes,
    wasmBinary,
  });
  let snapshot: ReviewedThemeChainV3Snapshot;
  try {
    snapshot = reader.read();
  } finally {
    reader.dispose();
  }
  return Object.freeze({
    profile,
    sourceManifestBytes,
    sourceSqliteBytes,
    candidateManifestBytes,
    candidateSqliteBytes,
    snapshot,
  });
}

function shadowInput(fixture: Fixture, expectedProfileId = fixture.profile.id) {
  return {
    expectedProfileId,
    sourceManifestBytes: fixture.sourceManifestBytes,
    sourceSqliteBytes: fixture.sourceSqliteBytes,
    candidateManifestBytes: fixture.candidateManifestBytes,
    candidateSqliteBytes: fixture.candidateSqliteBytes,
    wasmBinary,
  };
}

function getReportProperty(report: Readonly<Record<string, unknown>>, name: string): unknown {
  return report[name];
}

function identityFor(
  profileId: ReviewedThemeChainV3ProfileId,
  overrides: Readonly<Record<string, unknown>> = {},
): Readonly<Record<string, unknown>> {
  return Object.freeze({
    sourceTable: "reviewed_theme_member",
    sourceRecordId: "member:test",
    profileId,
    originalWorkToken: profileId === "MARK_2KINGS_LEGACY_V2" ? "Mark" : "CUVS",
    resolvedWork: profileId === "MARK_2KINGS_LEGACY_V2" ? null : "CUVS",
    identityState: profileId === "MARK_2KINGS_LEGACY_V2" ? "UNKNOWN_LEGACY" : "VERIFIED",
    bookCode: profileId === "MARK_2KINGS_LEGACY_V2" ? "Mark" : "Luke",
    navigationCapability: profileId === "MARK_2KINGS_LEGACY_V2"
      ? "UNSUPPORTED_UNKNOWN_WORK"
      : "SUPPORTED_BY_IDENTITY",
    ...overrides,
  });
}

function extensionValid(
  snapshot: ReviewedThemeChainV3Snapshot,
  overrides: { readonly fieldStates?: unknown; readonly scriptureIdentities?: unknown },
): boolean {
  return validateV3ExtensionCompleteness(
    snapshot.candidate.profileId,
    snapshot.businessRecords,
    overrides.fieldStates ?? snapshot.fieldStates,
    overrides.scriptureIdentities ?? snapshot.scriptureIdentities,
  );
}

beforeAll(async () => {
  const require = createRequire(import.meta.url);
  wasmBinary = new Uint8Array(await readFile(require.resolve("sql.js/dist/sql-wasm.wasm")));
  for (const profileId of profileIds) fixtures.set(profileId, await buildFixture(profileId));
}, 120_000);

afterAll(async () => {
  await Promise.all([
    ...temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true })),
    ...reportDirectories.map((directory) => rm(directory, { recursive: true, force: true })),
  ]);
});

describe("Reviewed Theme Chain shadow read", () => {
  it.each(profileIds)("compares approved source and candidate lineage for %s", async (profileId) => {
    const fixture = fixtures.get(profileId);
    if (!fixture) throw new Error(`Fixture unavailable for ${profileId}.`);
    const before = [
      hash(fixture.sourceManifestBytes),
      hash(fixture.sourceSqliteBytes),
      hash(fixture.candidateManifestBytes),
      hash(fixture.candidateSqliteBytes),
    ];
    const result = await runReviewedThemeChainShadowRead(shadowInput(fixture));
    reportDirectories.push(dirname(result.reportPath));
    const after = [
      hash(fixture.sourceManifestBytes),
      hash(fixture.sourceSqliteBytes),
      hash(fixture.candidateManifestBytes),
      hash(fixture.candidateSqliteBytes),
    ];
    expect(after).toEqual(before);
    expect(result.reportSha256).toBe(hash(result.reportBytes));
    expect(result.reportBytes).toEqual(new TextEncoder().encode(new TextDecoder().decode(result.reportBytes)));
    expect(result.report.format).toBe("BRM_REVIEWED_THEME_CHAIN_SHADOW_READ_V1");
    expect(result.report.profileId).toBe(profileId);
    expect(result.report.executionStatus).toBe("COMPLETED");
    expect(result.report.identityPolicyValid).toBe(true);
    const summary = getReportProperty(result.report, "summary") as Record<string, unknown>;
    const classificationCounts = summary.classificationCounts as Record<string, number>;
    expect(summary.harnessStatus).toBe("OBSERVATION_CORRECT");
    expect(summary.productCompatibilityStatus).toBe("NO_GO");
    expect(classificationCounts.PROFILE_OR_SOURCE_MISMATCH ?? 0).toBe(0);
    expect(classificationCounts.READ_OR_INTEGRITY_FAILURE ?? 0).toBe(0);
    expect(classificationCounts.PRESENTATION_PROJECTION_UNSUPPORTED).toBe(1);
    expect(classificationCounts.REVISION_SELECTOR_CAPABILITY_DIFFERENCE).toBe(1);
    expect(result.report.productCompatibility).toMatchObject({ status: "NO_GO" });
    expect(result.report.harnessAssessment).toMatchObject({
      status: "OBSERVATION_CORRECT",
      blockingFindings: [],
    });

    const tables = getReportProperty(result.report, "businessTables");
    expect(Array.isArray(tables)).toBe(true);
    const tableResults = tables as readonly Record<string, unknown>[];
    expect(tableResults).toHaveLength(10);
    if (profileId === "MARK_2KINGS_LEGACY_V2") {
      expect(tableResults.every((table) => table.equal === true)).toBe(true);
    } else {
      expect(tableResults.filter((table) => table.equal === true)).toHaveLength(9);
      expect(tableResults.find((table) => table.table === "reviewed_theme_note")).toMatchObject({
        equal: false,
        readerOrderEqual: false,
      });
    }
    const operations = getReportProperty(result.report, "readerOperations") as readonly Record<string, unknown>[];
    expect(operations.length).toBeGreaterThan(0);
    const differences = result.report.differences as readonly Record<string, unknown>[];
    if (profileId === "LUKE_1SAMUEL_V2") {
      expect(differences.some((difference) =>
        difference.fieldPath === "reviewed_theme_note.$canonicalOrder" &&
        difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE",
      )).toBe(true);
    }
    const revisionSelectorDifferences = differences.filter((difference) =>
      difference.fieldPath === "loadChapter.revision-selector",
    );
    expect(revisionSelectorDifferences).toHaveLength(1);
    expect(revisionSelectorDifferences[0]).toMatchObject({
      classification: "REVISION_SELECTOR_CAPABILITY_DIFFERENCE",
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    });
    expect(operations).toContainEqual(expect.objectContaining({
      operation: "loadChapter(existing-historical-revision-capability)",
      v2Outcome: "UNSUPPORTED_EXPLICIT_REVISION_SELECTION",
      equivalent: false,
    }));
    expect(operations).toContainEqual(expect.objectContaining({
      operation: "loadOverview(invalid-dataset)",
      v2Outcome: "DATASET_NOT_FOUND",
      v3Outcome: "DATASET_NOT_FOUND",
      equivalent: true,
    }));
    expect(operations).toContainEqual(expect.objectContaining({
      operation: "loadChapter(invalid-chapter)",
      v2Outcome: "CHAPTER_NOT_FOUND",
      v3Outcome: "CHAPTER_NOT_FOUND",
      equivalent: true,
    }));
    for (const [tableName, expectedCount] of Object.entries(
      REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profileId].businessRecordCounts,
    )) {
      const table = tableResults.find((item) => item.table === tableName);
      expect(table?.rowCountV2).toBe(expectedCount);
      expect(table?.rowCountV3).toBe(expectedCount);
    }

    const presentation = getReportProperty(result.report, "presentationProjection");
    expect(presentation).toMatchObject({
      classification: "PRESENTATION_PROJECTION_UNSUPPORTED",
      supported: false,
      lossless: false,
      blocksProductCompatibility: true,
      blocksHarnessAcceptance: false,
    });
    const revisionCapability = getReportProperty(result.report, "revisionCapability") as Record<string, unknown>;
    expect(revisionCapability).toMatchObject({
      v2ExplicitHistoricalRevisionSelection: false,
      v3ExplicitRevisionSelection: true,
      historicalDataCompatibility: "NOT_ESTABLISHED_WITHOUT_V2_SELECTOR",
      blocksCompleteApiCompatibility: true,
    });
    if (profileId === "MARK_2KINGS_LEGACY_V2") {
      expect(result.report.expectedProfile).toMatchObject({
        identityState: "UNKNOWN_LEGACY",
        navigationCapability: "UNSUPPORTED_UNKNOWN_WORK",
      });
      expect(result.report.identityStateCounts).toHaveProperty("UNKNOWN_LEGACY");
    } else {
      expect(result.report.expectedProfile).toMatchObject({
        identityState: "VERIFIED",
        navigationCapability: "SUPPORTED_BY_IDENTITY",
      });
      expect(result.report.identityStateCounts).toHaveProperty("VERIFIED");
    }
    const sideEffects = getReportProperty(result.report, "sideEffects");
    expect(sideEffects).toMatchObject({
      inputBytesUnchanged: true,
      sourceDatabaseOpenedWithQueryOnly: true,
      sqliteBusinessWrites: false,
      historyWrites: false,
      researchWrites: false,
      formulaWrites: false,
      applicationOrPaneStateChanges: false,
      productCacheAccessed: false,
    });
    expect(result.reportBytes.byteLength).toBeGreaterThan(0);
    expect(result.reportPath).toContain("brm-r3b-shadow-read-");
  }, 120_000);

  it.each(profileIds)("emits byte-identical canonical reports for repeated identical %s input", async (profileId) => {
    const fixture = fixtures.get(profileId);
    if (!fixture) throw new Error(`${profileId} fixture unavailable.`);
    const first = await runReviewedThemeChainShadowRead(shadowInput(fixture));
    reportDirectories.push(dirname(first.reportPath));
    const second = await runReviewedThemeChainShadowRead(shadowInput(fixture));
    reportDirectories.push(dirname(second.reportPath));
    expect(second.reportBytes).toEqual(first.reportBytes);
    expect(second.reportSha256).toBe(first.reportSha256);
  }, 120_000);

  it.each([
    ["source SQLite changed", "sourceSqliteBytes"],
    ["source Manifest changed", "sourceManifestBytes"],
    ["candidate SQLite changed", "candidateSqliteBytes"],
    ["candidate Manifest changed", "candidateManifestBytes"],
  ] as const)("fails closed when the %s", async (_label, target) => {
    const fixture = fixtures.get("MARK_2KINGS_LEGACY_V2");
    if (!fixture) throw new Error("Mark fixture unavailable.");
    const input = shadowInput(fixture);
    const changed = { ...input, [target]: input[target].slice() };
    changed[target][0] = changed[target][0]! ^ 1;
    const result = await runReviewedThemeChainShadowRead(changed);
    reportDirectories.push(dirname(result.reportPath));
    expect(result.report.executionStatus).toBe("PROFILE_OR_SOURCE_MISMATCH");
    expect(JSON.stringify(result.report)).toContain("PROFILE_OR_SOURCE_MISMATCH");
  });

  it("rejects a candidate from another explicitly expected profile", async () => {
    const fixture = fixtures.get("MARK_2KINGS_LEGACY_V2");
    if (!fixture) throw new Error("Mark fixture unavailable.");
    const result = await runReviewedThemeChainShadowRead(
      shadowInput(fixture, "LUKE_1SAMUEL_V2"),
    );
    reportDirectories.push(dirname(result.reportPath));
    expect(result.report.executionStatus).toBe("PROFILE_OR_SOURCE_MISMATCH");
  });

  it("contains no source field content in its report values", async () => {
    const fixture = fixtures.get("LUKE_1SAMUEL_V2");
    if (!fixture) throw new Error("Luke fixture unavailable.");
    const body = fixture.snapshot.businessRecords.reviewed_theme_note
      .map((record) => record.fields.content)
      .find((value) => typeof value === "string" && value.length > 40);
    expect(typeof body).toBe("string");
    const result = await runReviewedThemeChainShadowRead(shadowInput(fixture));
    reportDirectories.push(dirname(result.reportPath));
    expect(new TextDecoder().decode(result.reportBytes)).not.toContain(body as string);
  });
});

describe("Reader record comparison classifies order only with proof", () => {
  function compare(
    left: readonly ReviewedThemeChainShadowReaderRecord[],
    right: readonly ReviewedThemeChainShadowReaderRecord[],
    businessOrderField: string | null,
  ) {
    const differences: Parameters<typeof compareShadowReaderRecords>[0] = [];
    const result = compareShadowReaderRecords(differences, {
      datasetId: "dataset:test",
      revisionId: "revision:test",
      collection: "records",
      entityType: "record",
      parentId: "parent:test",
      businessOrderField,
      v2: left,
      v3: right,
    });
    return { result, differences };
  }

  it("blocks a Reader order that reverses canonical unique explicit order", () => {
    const left = [
      { recordId: "a", parentId: "p", businessOrder: 1, fields: { value: "A" } },
      { recordId: "b", parentId: "p", businessOrder: 2, fields: { value: "B" } },
    ];
    const right = [...left].reverse();
    const { result, differences } = compare(left, right, "business_order");
    expect(result).toMatchObject({ fieldsEqual: true, orderEqual: false, orderingDifferenceCount: 2 });
    expect(differences).toHaveLength(2);
    expect(differences.every((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE" &&
      difference.blocksProductCompatibility === true &&
      difference.orderingEvidence?.semanticOrderPreserved === false,
    )).toBe(true);
  });

  it("accepts unchanged canonical Reader order with unique explicit order", () => {
    const records = [
      { recordId: "a", parentId: "p", businessOrder: 1, fields: { value: "A" } },
      { recordId: "b", parentId: "p", businessOrder: 2, fields: { value: "B" } },
    ];
    const { result, differences } = compare(records, records, "business_order");
    expect(result).toMatchObject({ fieldsEqual: true, orderEqual: true, orderingDifferenceCount: 0 });
    expect(differences).toHaveLength(0);
  });

  it.each([
    ["no explicit ordering field", null, [1, 2]],
    ["duplicate order values", "display_order", [1, 1]],
  ] as const)("blocks unproven ordering changes: %s", (_label, orderField, values) => {
    const left = [
      { recordId: "a", parentId: "p", businessOrder: values[0], fields: { value: "A" } },
      { recordId: "b", parentId: "p", businessOrder: values[1], fields: { value: "B" } },
    ];
    const { differences } = compare(left, [...left].reverse(), orderField);
    expect(differences.some((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE" &&
      difference.blocksProductCompatibility,
    )).toBe(true);
  });

  it("does not excuse changed parent relationships as order", () => {
    const left = [
      { recordId: "a", parentId: "p", businessOrder: 1, fields: { value: "A" } },
      { recordId: "b", parentId: "p", businessOrder: 2, fields: { value: "B" } },
    ];
    const right = [...left].reverse().map((record) =>
      record.recordId === "a"
        ? { ...record, parentId: "other-parent" }
        : record,
    );
    const { differences } = compare(left, right, "business_order");
    expect(differences.some((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE" &&
      difference.blocksProductCompatibility,
    )).toBe(true);
  });

  it("does not excuse changed business fields as order", () => {
    const left = [
      { recordId: "a", parentId: "p", businessOrder: 1, fields: { value: "A" } },
      { recordId: "b", parentId: "p", businessOrder: 2, fields: { value: "B" } },
    ];
    const right = [...left].reverse().map((record) =>
      record.recordId === "a"
        ? { ...record, fields: { value: "changed" } }
        : record,
    );
    const { differences } = compare(left, right, "business_order");
    expect(differences.some((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE" &&
      difference.blocksProductCompatibility,
    )).toBe(true);
  });

  it("reports missing and duplicate stable IDs instead of correlating by position", () => {
    const left = [
      { recordId: "a", parentId: "p", businessOrder: 1, fields: { value: "A" } },
      { recordId: "b", parentId: "p", businessOrder: 2, fields: { value: "B" } },
    ];
    const missing = compare(left, [left[0]!], "business_order");
    expect(missing.differences.some((difference) =>
      difference.fieldPath === "records.$membership",
    )).toBe(true);
    const duplicate = compare(left, [left[0]!, left[0]!], "business_order");
    expect(duplicate.differences.some((difference) =>
      difference.fieldPath === "records.$duplicateId" &&
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE",
    )).toBe(true);
  });

  it("uses and conservatively validates the Transition composite business order", () => {
    const field = "fromChapterSequence,toChapterSequence,transitionId";
    const a = { recordId: "t-a", parentId: "revision:r", businessOrder: [1, 2, "t-a"], fields: { label: "A" } };
    const b = { recordId: "t-b", parentId: "revision:r", businessOrder: [2, 3, "t-b"], fields: { label: "B" } };
    const canonical = [a, b];

    const legal = compare(canonical, canonical, field);
    expect(legal.result.orderEqual).toBe(true);
    expect(legal.differences).toHaveLength(0);

    const v3Reversed = compare(canonical, [...canonical].reverse(), field);
    expect(v3Reversed.result.orderEqual).toBe(false);
    expect(v3Reversed.differences.every((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE" &&
      difference.blocksProductCompatibility === true &&
      difference.orderingEvidence?.businessOrderField === field &&
      difference.orderingEvidence.semanticOrderPreserved === false,
    )).toBe(true);

    const v2Reversed = compare([...canonical].reverse(), canonical, field);
    expect(v2Reversed.result.orderEqual).toBe(false);
    expect(v2Reversed.differences.every((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE" &&
      difference.blocksProductCompatibility === true,
    )).toBe(true);

    const changedBusinessValue = compare(canonical, canonical.map((record) =>
      record.recordId === "t-a"
        ? { ...record, businessOrder: [2, 3, "t-a"] }
        : record,
    ), field);
    expect(changedBusinessValue.differences.some((difference) =>
      difference.fieldPath === "records.$businessOrder" &&
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE",
    )).toBe(true);

    const missingEndpoint = compare(canonical, canonical.map((record) =>
      record.recordId === "t-a"
        ? { ...record, businessOrder: [null, 2, "t-a"] }
        : record,
    ), field);
    expect(missingEndpoint.differences.some((difference) =>
      difference.fieldPath === "records.$businessOrder",
    )).toBe(true);

    const crossRevision = compare(canonical, canonical.map((record) =>
      record.recordId === "t-a"
        ? { ...record, parentId: "revision:other" }
        : record,
    ), field);
    expect(crossRevision.differences.some((difference) =>
      difference.fieldPath === "records.$parentId" &&
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE",
    )).toBe(true);

    const duplicateComposite = compare(
      [
        a,
        { ...b, recordId: "t-b", businessOrder: [1, 2, "t-b"] },
      ],
      [
        a,
        { ...b, recordId: "t-b", businessOrder: [1, 2, "t-b"] },
      ],
      field,
    );
    expect(duplicateComposite.result.orderEqual).toBe(true);

    const duplicateCompleteTuple = compare(
      [
        { recordId: "t-a", parentId: "revision:r", businessOrder: [1, 2, "shared"], fields: { label: "A" } },
        { recordId: "t-b", parentId: "revision:r", businessOrder: [1, 2, "shared"], fields: { label: "B" } },
      ],
      [
        { recordId: "t-a", parentId: "revision:r", businessOrder: [1, 2, "shared"], fields: { label: "A" } },
        { recordId: "t-b", parentId: "revision:r", businessOrder: [1, 2, "shared"], fields: { label: "B" } },
      ],
      field,
    );
    expect(duplicateCompleteTuple.result.orderEqual).toBe(false);
    expect(duplicateCompleteTuple.differences.some((difference) =>
      difference.fieldPath === "records.$canonicalOrder",
    )).toBe(true);

    for (const invalid of [null, undefined, "not-a-number", 0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      const invalidSequence = [
        { recordId: "t-a", parentId: "revision:r", businessOrder: [invalid, 2, "t-a"], fields: { label: "A" } },
      ];
      const invalidIdentical = compare(invalidSequence, invalidSequence, field);
      expect(invalidIdentical.result.orderEqual).toBe(false);
      expect(invalidIdentical.differences.some((difference) =>
        difference.fieldPath === "records.$canonicalOrder",
      )).toBe(true);
    }

    const nonCanonicalIdentical = compare(
      [
        { recordId: "t-b", parentId: "revision:r", businessOrder: [3, 4, "t-b"], fields: { label: "B" } },
        { recordId: "t-a", parentId: "revision:r", businessOrder: [1, 2, "t-a"], fields: { label: "A" } },
      ],
      [
        { recordId: "t-b", parentId: "revision:r", businessOrder: [3, 4, "t-b"], fields: { label: "B" } },
        { recordId: "t-a", parentId: "revision:r", businessOrder: [1, 2, "t-a"], fields: { label: "A" } },
      ],
      field,
    );
    expect(nonCanonicalIdentical.result.orderEqual).toBe(false);

    const tieBreaker = [
      { recordId: "t-a", parentId: "revision:r", businessOrder: [1, 2, "t-a"], fields: { label: "A" } },
      { recordId: "t-b", parentId: "revision:r", businessOrder: [1, 2, "t-b"], fields: { label: "B" } },
    ];
    const tieReverse = compare(tieBreaker, [...tieBreaker].reverse(), field);
    expect(tieReverse.differences.every((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE",
    )).toBe(true);

    const chapterTenVsOne = [
      { recordId: "t-1", parentId: "revision:r", businessOrder: [1, 10, "t-1"], fields: { label: "A" } },
      { recordId: "t-10", parentId: "revision:r", businessOrder: [10, 1, "t-10"], fields: { label: "B" } },
    ];
    expect(compare(chapterTenVsOne, chapterTenVsOne, field).result.orderEqual).toBe(true);
  });

  it("proves the CMP-002 Expected branch is unreachable for unique canonical composite orders", () => {
    const field = "fromChapterSequence,toChapterSequence,transitionId";
    const records = [
      { recordId: "t-a", parentId: "revision:r", businessOrder: [1, 2, "t-a"], fields: { label: "A" } },
      { recordId: "t-b", parentId: "revision:r", businessOrder: [3, 4, "t-b"], fields: { label: "B" } },
    ];
    const canonical = compare(records, records, field);
    expect(canonical.result.orderEqual).toBe(true);
    expect(canonical.differences.some((difference) =>
      difference.classification === "EXPECTED_REPRESENTATION_ORDER_DIFFERENCE",
    )).toBe(false);
  });
});

describe("v3 extension coverage rejects lossy or ambiguous input", () => {
  const mark = () => {
    const fixture = fixtures.get("MARK_2KINGS_LEGACY_V2");
    if (!fixture) throw new Error("Mark fixture unavailable.");
    return fixture.snapshot;
  };

  it.each([
    ["missing Field State", (snapshot: ReviewedThemeChainV3Snapshot) => snapshot.fieldStates.slice(1), undefined],
    ["duplicate Field State", (snapshot: ReviewedThemeChainV3Snapshot) => [...snapshot.fieldStates, snapshot.fieldStates[0]!], undefined],
    ["unknown Field State field", (snapshot: ReviewedThemeChainV3Snapshot) => [
      ...snapshot.fieldStates,
      { ...snapshot.fieldStates[0]!, fieldName: "unrecognized_field" },
    ], undefined],
    ["unknown Field State record", (snapshot: ReviewedThemeChainV3Snapshot) => [
      ...snapshot.fieldStates,
      { ...snapshot.fieldStates[0]!, sourceRecordId: "unknown-record" },
    ], undefined],
    ["Field State profile mismatch", (snapshot: ReviewedThemeChainV3Snapshot) => [
      { ...snapshot.fieldStates[0]!, legacyProfileId: "LUKE_1SAMUEL_V2" },
      ...snapshot.fieldStates.slice(1),
    ], undefined],
    ["missing Scripture Identity", (snapshot: ReviewedThemeChainV3Snapshot) => snapshot.fieldStates, (snapshot: ReviewedThemeChainV3Snapshot) => snapshot.scriptureIdentities.slice(1)],
    ["duplicate Scripture Identity", (snapshot: ReviewedThemeChainV3Snapshot) => snapshot.fieldStates, (snapshot: ReviewedThemeChainV3Snapshot) => [...snapshot.scriptureIdentities, snapshot.scriptureIdentities[0]!]],
    ["unknown Scripture Identity", (snapshot: ReviewedThemeChainV3Snapshot) => snapshot.fieldStates, (snapshot: ReviewedThemeChainV3Snapshot) => [
      ...snapshot.scriptureIdentities,
      { ...snapshot.scriptureIdentities[0]!, sourceRecordId: "unknown-record" },
    ]],
    ["wrong Scripture Identity profile", (snapshot: ReviewedThemeChainV3Snapshot) => snapshot.fieldStates, (snapshot: ReviewedThemeChainV3Snapshot) => [
      { ...snapshot.scriptureIdentities[0]!, profileId: "LUKE_1SAMUEL_V2" },
      ...snapshot.scriptureIdentities.slice(1),
    ]],
  ] as const)("rejects %s", (_label, fieldStateFactory, identityFactory) => {
    const snapshot = mark();
    expect(extensionValid(snapshot, {
      fieldStates: fieldStateFactory(snapshot),
      scriptureIdentities: identityFactory?.(snapshot),
    })).toBe(false);
  });

  it("rejects altered Field State payload and source provenance", () => {
    const snapshot = mark();
    const first = snapshot.fieldStates[0];
    for (const mutation of [
      { state: "NOT_A_STATE" },
      { originalValueJson: '"tampered"' },
      { sourceSqliteSha256: "f".repeat(64) },
    ]) {
      expect(validateV3FieldStateCompleteness(
        snapshot.candidate.profileId,
        snapshot.businessRecords,
        [{ ...first, ...mutation }, ...snapshot.fieldStates.slice(1)],
      )).toBe(false);
    }
    const firstIdentity = snapshot.scriptureIdentities[0];
    expect(validateV3ScriptureIdentityCoverage(
      snapshot.candidate.profileId,
      snapshot.businessRecords,
      [{ ...firstIdentity, sourceSqliteSha256: "f".repeat(64) }, ...snapshot.scriptureIdentities.slice(1)],
    )).toBe(false);
  });

  it("rejects changed business order even when traversal positions are identical", () => {
    const left: readonly ReviewedThemeChainShadowReaderRecord[] = [
      { recordId: "a", parentId: null, businessOrder: 1, fields: { value: "x" } },
    ];
    const right: readonly ReviewedThemeChainShadowReaderRecord[] = [
      { recordId: "a", parentId: null, businessOrder: 2, fields: { value: "x" } },
    ];
    const differences: Parameters<typeof compareShadowReaderRecords>[0] = [];
    const result = compareShadowReaderRecords(differences, {
      datasetId: "d", revisionId: "r", collection: "notes", entityType: "note",
      parentId: null, businessOrderField: "display_order", v2: left, v3: right,
    });
    expect(result.fieldsEqual).toBe(false);
    expect(result.orderEqual).toBe(true);
    expect(differences.some((difference) =>
      difference.fieldPath === "notes.$businessOrder" &&
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE" &&
      difference.blocksProductCompatibility)).toBe(true);
  });

  it("does not treat a primary-key tie-breaker as unique business order", () => {
    const left: readonly ReviewedThemeChainShadowReaderRecord[] = [
      { recordId: "a", parentId: "p", businessOrder: [3], fields: { display_order: 3 } },
      { recordId: "b", parentId: "p", businessOrder: [3], fields: { display_order: 3 } },
    ];
    const differences: Parameters<typeof compareShadowReaderRecords>[0] = [];
    compareShadowReaderRecords(differences, {
      datasetId: "d", revisionId: "r", collection: "notes", entityType: "note",
      parentId: "p", businessOrderField: "display_order", v2: left, v3: [...left].reverse(),
    });
    expect(differences.some((difference) =>
      difference.classification === "UNEXPECTED_SEMANTIC_DIFFERENCE")).toBe(true);
    expect(differences.some((difference) =>
      difference.classification === "EXPECTED_REPRESENTATION_ORDER_DIFFERENCE")).toBe(false);
  });

  it("reports Field State and Scripture Identity coverage independently", () => {
    const snapshot = mark();
    expect(validateV3FieldStateCompleteness(
      snapshot.candidate.profileId,
      snapshot.businessRecords,
      snapshot.fieldStates.slice(1),
    )).toBe(false);
    expect(validateV3ScriptureIdentityCoverage(
      snapshot.candidate.profileId,
      snapshot.businessRecords,
      snapshot.scriptureIdentities,
    )).toBe(true);
    expect(validateV3FieldStateCompleteness(
      snapshot.candidate.profileId,
      snapshot.businessRecords,
      snapshot.fieldStates,
    )).toBe(true);
    expect(validateV3ScriptureIdentityCoverage(
      snapshot.candidate.profileId,
      snapshot.businessRecords,
      snapshot.scriptureIdentities.slice(1),
    )).toBe(false);
  });

  it.each([
    ["Mark", "MARK_2KINGS_LEGACY_V2", { originalWorkToken: "CUVS", bookCode: "CUVS" }, false],
    ["Mark", "MARK_2KINGS_LEGACY_V2", { resolvedWork: "CUVS" }, false],
    ["Mark", "MARK_2KINGS_LEGACY_V2", { identityState: "VERIFIED" }, false],
    ["Mark", "MARK_2KINGS_LEGACY_V2", { navigationCapability: "SUPPORTED_BY_IDENTITY" }, false],
    ["Mark", "MARK_2KINGS_LEGACY_V2", { bookCode: "2Kgs" }, false],
    ["Mark", "MARK_2KINGS_LEGACY_V2", { sourceTable: "reviewed_theme_revision" }, false],
    ["Mark", "MARK_2KINGS_LEGACY_V2", { sourceRecordId: "" }, false],
    ["Mark", "MARK_2KINGS_LEGACY_V2", {}, true],
    ["Luke", "LUKE_1SAMUEL_V2", { bookCode: "1Sam" }, true],
    ["Luke", "LUKE_1SAMUEL_V2", { originalWorkToken: "Mark" }, false],
    ["Luke", "LUKE_1SAMUEL_V2", { resolvedWork: null }, false],
    ["Luke", "LUKE_1SAMUEL_V2", { identityState: "UNKNOWN_LEGACY" }, false],
    ["Luke", "LUKE_1SAMUEL_V2", { navigationCapability: "UNSUPPORTED_UNKNOWN_WORK" }, false],
    ["Luke", "LUKE_1SAMUEL_V2", { bookCode: "Mark" }, false],
  ] as const)("keeps %s identity classification for mutation %j", (profile, profileId, mutation, expected) => {
    expect(validateScriptureIdentityProfile(
      profileId,
      identityFor(profileId, mutation),
    )).toBe(expected);
  });

  it.each([
    ["v2 missing dataset", "v2", "THEME_CHAIN_DATASET_MISSING", "DATASET_NOT_FOUND"],
    ["v2 integrity failure", "v2", "THEME_CHAIN_INTEGRITY_CHECK_FAILED", "INTEGRITY_FAILURE"],
    ["v2 schema mismatch", "v2", "THEME_CHAIN_USER_VERSION_MISMATCH", "UNSUPPORTED_SCHEMA"],
    ["v3 missing revision", "v3", "V3_REVISION_NOT_FOUND", "REVISION_NOT_FOUND"],
    ["v3 missing chapter", "v3", "V3_CHAPTER_NOT_FOUND", "CHAPTER_NOT_FOUND"],
    ["v3 disposed Reader", "v3", "V3_READER_DISPOSED", "READER_DISPOSED"],
    ["v3 integrity failure", "v3", "V3_FOREIGN_KEY_CHECK_FAILED", "INTEGRITY_FAILURE"],
  ] as const)("normalizes %s to a stable category", (_label, reader, code, expected) => {
    const error = Object.assign(new Error("deliberately different low-level message"), { code });
    expect(classifyStableReaderError(reader, error)).toBe(expected);
  });
});
