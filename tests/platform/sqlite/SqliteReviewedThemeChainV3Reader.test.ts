/// <reference types="node" />
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { mkdtemp, mkdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import initSqlJs from "sql.js";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";
import {
  REVIEWED_THEME_CHAIN_LEGACY_PROFILES,
} from "../../../scripts/reviewed-theme-chain/normalization/reviewedThemeChainLegacyProfiles.js";
import { normalizeReviewedThemeChainAsset } from "../../../scripts/reviewed-theme-chain/normalization/normalizeReviewedThemeChainPilot.js";
import {
  SqliteReviewedThemeChainV3Reader,
  type SqliteReviewedThemeChainV3ReaderOptions,
} from "../../../src/platform/sqlite/SqliteReviewedThemeChainV3Reader.js";
import { WebCryptoSha256Provider } from "../../../src/platform/crypto/WebCryptoSha256Provider.js";
import {
  REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES,
  REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES,
  type ReviewedThemeChainV3ProfileId,
} from "../../../src/core/reviewedThemeChainV3/index.js";

const root = resolve(process.cwd());
const tempDirectories: string[] = [];

function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function sourcePaths(profileId: ReviewedThemeChainV3ProfileId): {
  readonly sqlite: string;
  readonly manifest: string;
} {
  const directory = profileId === "MARK_2KINGS_LEGACY_V2"
    ? "mark-2kings-1-16"
    : "luke-1samuel-1-21";
  return {
    sqlite: join(root, "assets", "reviewed-theme-chain", directory, "brm-reviewed-theme-chain.sqlite"),
    manifest: join(root, "assets", "reviewed-theme-chain", directory, "brm-reviewed-theme-chain.manifest.json"),
  };
}

async function buildCandidate(profileId: ReviewedThemeChainV3ProfileId) {
  const temporaryRoot = await mkdtemp(join(tmpdir(), "brm-r3-a-"));
  tempDirectories.push(temporaryRoot);
  const outputDirectory = join(temporaryRoot, "candidate");
  await mkdir(outputDirectory);
  const source = sourcePaths(profileId);
  const sourceSqliteBefore = await readFile(source.sqlite);
  const sourceManifestBefore = await readFile(source.manifest);
  const generated = await normalizeReviewedThemeChainAsset({
    sourceSqlite: source.sqlite,
    sourceManifest: source.manifest,
    expectedProfile: profileId,
    outputDirectory,
  });
  const manifestBytes = new Uint8Array(await readFile(generated.manifestPath));
  const databaseBytes = new Uint8Array(await readFile(generated.sqlitePath));
  return {
    manifestBytes,
    databaseBytes,
    source,
    sourceSqliteHash: hash(sourceSqliteBefore),
    sourceManifestHash: hash(sourceManifestBefore),
  };
}

async function wasmBinary(): Promise<Uint8Array> {
  const require = createRequire(import.meta.url);
  return new Uint8Array(await readFile(require.resolve("sql.js/dist/sql-wasm.wasm")));
}

async function resealCandidate(
  profileId: ReviewedThemeChainV3ProfileId,
  candidate: { readonly manifestBytes: Uint8Array; readonly databaseBytes: Uint8Array },
  sql: string,
) {
  const wasm = await wasmBinary();
  const SQL = await initSqlJs({ wasmBinary: new Uint8Array(wasm).buffer });
  const database = new SQL.Database(Array.from(candidate.databaseBytes));
  let databaseBytes: Uint8Array;
  try {
    database.run(sql);
    databaseBytes = new Uint8Array(database.export());
  } finally {
    database.close();
  }
  const manifest = JSON.parse(new TextDecoder().decode(candidate.manifestBytes)) as Record<string, unknown>;
  manifest.candidateSqliteSha256 = hash(databaseBytes);
  const manifestBytes = new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`);
  return {
    manifestBytes,
    databaseBytes,
    databaseHash: hash(databaseBytes),
    manifestHash: hash(manifestBytes),
    profileId,
  };
}

async function openResealedCandidateForDeepValidation(
  profileId: ReviewedThemeChainV3ProfileId,
  candidate: { readonly manifestBytes: Uint8Array; readonly databaseBytes: Uint8Array },
  wasmBinaryBytes: Uint8Array,
) {
  const approved = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profileId];
  const manifest = JSON.parse(new TextDecoder().decode(candidate.manifestBytes)) as Record<string, unknown>;
  manifest.candidateSqliteSha256 = approved.candidateSqliteSha256;
  const manifestBytes = new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`);
  const digest = vi.spyOn(WebCryptoSha256Provider.prototype, "digest");
  digest
    .mockImplementationOnce(async () => approved.candidateManifestSha256)
    .mockImplementationOnce(async () => approved.candidateSqliteSha256);
  try {
    return await SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: profileId,
      manifestBytes,
      databaseBytes: candidate.databaseBytes,
      wasmBinary: wasmBinaryBytes,
    });
  } finally {
    digest.mockRestore();
  }
}

async function expectSafeError(
  operation: Promise<unknown>,
  code: string,
): Promise<void> {
  try {
    await operation;
    throw new Error(`Expected ${code}.`);
  } catch (error) {
    const actualCode = typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : "no-code";
    expect(actualCode).toBe(code);
    expect((error as Error).message).not.toMatch(/[A-Za-z]:[\\/]|\\\\[^\\]+\\[^\\]+/u);
  }
}

afterEach(async () => {
  await Promise.all(tempDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe("SqliteReviewedThemeChainV3Reader", () => {
  it.each(REVIEWED_THEME_CHAIN_LEGACY_PROFILES)(
    "validates the exact M1-R2 candidate and reads every business and normalization record for $id",
    async (legacyProfile) => {
      const profileId = legacyProfile.id as ReviewedThemeChainV3ProfileId;
      const candidateIdentity = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profileId];
      const generated = await buildCandidate(profileId);
      const inputManifestBefore = generated.manifestBytes.slice();
      const inputDatabaseBefore = generated.databaseBytes.slice();
      expect(hash(generated.databaseBytes)).toBe(candidateIdentity.candidateSqliteSha256);
      expect(hash(generated.manifestBytes)).toBe(candidateIdentity.candidateManifestSha256);

      const reader = await SqliteReviewedThemeChainV3Reader.open({
        expectedProfileId: profileId,
        manifestBytes: generated.manifestBytes,
        databaseBytes: generated.databaseBytes,
        wasmBinary: await wasmBinary(),
      });
      try {
        const snapshot = reader.read();
        expect(snapshot.format).toBe("BRM_REVIEWED_THEME_CHAIN_NORMALIZED_V3");
        expect(snapshot.candidate.candidateId).toBe(candidateIdentity.candidateId);
        expect(snapshot.candidate.profileId).toBe(profileId);
        expect(snapshot.candidate).toBe(candidateIdentity);
        expect(snapshot.normalizationSource.candidate_id).toBe(candidateIdentity.candidateId);
        expect(snapshot.normalizationProfile.legacy_profile_id).toBe(profileId);

        for (const table of REVIEWED_THEME_CHAIN_V3_BUSINESS_TABLES) {
          expect(snapshot.businessRecords[table]).toHaveLength(candidateIdentity.businessRecordCounts[table]);
          for (const record of snapshot.businessRecords[table]) {
            expect(record.table).toBe(table);
            expect(record.recordId).toBeTruthy();
            expect(Object.keys(record.fields).length).toBeGreaterThan(0);
            expect(Object.isFrozen(record)).toBe(true);
            expect(Object.isFrozen(record.fields)).toBe(true);
          }
        }

        expect(snapshot.fieldStates).toHaveLength(
          Object.values(candidateIdentity.fieldStateCounts).reduce((sum, count) => sum + count, 0),
        );
        expect(snapshot.scriptureIdentities).toHaveLength(candidateIdentity.identityRecordCount);
        expect(snapshot.scriptureIdentities.every((identity) =>
          identity.sourceSqliteSha256 === candidateIdentity.sourceSqliteSha256,
        )).toBe(true);
        expect(Object.isFrozen(snapshot)).toBe(true);

        if (profileId === "MARK_2KINGS_LEGACY_V2") {
            expect(snapshot.candidate.resolvedWork).toBeNull();
            expect(snapshot.candidate.identityState).toBe("UNKNOWN_LEGACY");
            expect(snapshot.candidate.navigationCapability).toBe("UNSUPPORTED_UNKNOWN_WORK");
          expect(snapshot.scriptureIdentities.every((identity) =>
            identity.identityState === "UNKNOWN_LEGACY" &&
            identity.resolvedWork === null &&
            identity.navigationCapability === "UNSUPPORTED_UNKNOWN_WORK",
          )).toBe(true);
          expect(new Set(snapshot.scriptureIdentities.map((identity) => identity.originalWorkToken)))
            .toEqual(new Set(["Mark", "2Kgs"]));
        } else {
          expect(snapshot.scriptureIdentities.every((identity) =>
            identity.identityState === "VERIFIED" &&
            identity.resolvedWork === "CUVS" &&
            identity.originalWorkToken === "CUVS" &&
            identity.navigationCapability === "SUPPORTED_BY_IDENTITY",
          )).toBe(true);
          expect(new Set(snapshot.scriptureIdentities.map((identity) => identity.bookCode)))
            .toEqual(new Set(["Luke", "1Sam"]));
        }
      } finally {
        reader.dispose();
      }

      expect(generated.manifestBytes).toEqual(inputManifestBefore);
      expect(generated.databaseBytes).toEqual(inputDatabaseBefore);
      expect(hash(new Uint8Array(await readFile(generated.source.sqlite)))).toBe(generated.sourceSqliteHash);
      expect(hash(new Uint8Array(await readFile(generated.source.manifest)))).toBe(generated.sourceManifestHash);
    },
    60000,
  );

  it("rejects unknown identities, mutated candidate bytes, and v2 assets without falling back", async () => {
    const candidate = await buildCandidate("MARK_2KINGS_LEGACY_V2");
    await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: "UNAPPROVED_PROFILE" as ReviewedThemeChainV3ProfileId,
      manifestBytes: candidate.manifestBytes,
      databaseBytes: candidate.databaseBytes,
      wasmBinary: await wasmBinary(),
    }), "V3_PROFILE_UNSUPPORTED");

    const alteredManifest = JSON.parse(new TextDecoder().decode(candidate.manifestBytes)) as Record<string, unknown>;
    alteredManifest.normalizationProfileId = "UNAPPROVED_PROFILE";
    await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: "MARK_2KINGS_LEGACY_V2",
      manifestBytes: new TextEncoder().encode(JSON.stringify(alteredManifest)),
      databaseBytes: candidate.databaseBytes,
      wasmBinary: await wasmBinary(),
    }), "V3_MANIFEST_HASH_MISMATCH");

    const mutatedBytes = candidate.databaseBytes.slice();
    mutatedBytes[mutatedBytes.length - 1] ^= 0x01;
    await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: "MARK_2KINGS_LEGACY_V2",
      manifestBytes: candidate.manifestBytes,
      databaseBytes: mutatedBytes,
      wasmBinary: await wasmBinary(),
    }), "V3_DATABASE_HASH_MISMATCH");

    const v2Asset = sourcePaths("MARK_2KINGS_LEGACY_V2");
    await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: "MARK_2KINGS_LEGACY_V2",
      manifestBytes: new Uint8Array(await readFile(v2Asset.manifest)),
      databaseBytes: new Uint8Array(await readFile(v2Asset.sqlite)),
      wasmBinary: await wasmBinary(),
    }), "V3_MANIFEST_HASH_MISMATCH");
  }, 60000);

  it("types the expected identity as a profile ID, not a replaceable candidate profile", () => {
    const approved = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES.MARK_2KINGS_LEGACY_V2;
    const replacementProfile = {
      ...approved,
      candidateSqliteSha256: "a".repeat(64),
      candidateManifestSha256: "b".repeat(64),
    };

    expectTypeOf(replacementProfile)
      .not.toMatchTypeOf<SqliteReviewedThemeChainV3ReaderOptions["expectedProfileId"]>();
  });

  it("rejects a Note mutation after the candidate SQLite hash and Manifest claim are resealed", async () => {
    const candidate = await buildCandidate("MARK_2KINGS_LEGACY_V2");
    const resealed = await resealCandidate(
      "MARK_2KINGS_LEGACY_V2",
      candidate,
      "UPDATE reviewed_theme_note SET content='tampered' WHERE note_id=(SELECT note_id FROM reviewed_theme_note LIMIT 1)",
    );

    expect(resealed.databaseHash).not.toBe(
      REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES.MARK_2KINGS_LEGACY_V2.candidateSqliteSha256,
    );
    expect(resealed.manifestHash).not.toBe(
      REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES.MARK_2KINGS_LEGACY_V2.candidateManifestSha256,
    );
    await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: "MARK_2KINGS_LEGACY_V2",
      manifestBytes: resealed.manifestBytes,
      databaseBytes: resealed.databaseBytes,
      wasmBinary: await wasmBinary(),
    }), "V3_MANIFEST_HASH_MISMATCH");
  }, 60000);

  it("rejects a complete replacement expectedProfile object at runtime after type escape", async () => {
    const candidate = await buildCandidate("MARK_2KINGS_LEGACY_V2");
    const resealed = await resealCandidate(
      "MARK_2KINGS_LEGACY_V2",
      candidate,
      "UPDATE reviewed_theme_note SET content='tampered' WHERE note_id=(SELECT note_id FROM reviewed_theme_note LIMIT 1)",
    );
    const replacementProfile = {
      ...REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES.MARK_2KINGS_LEGACY_V2,
      candidateSqliteSha256: resealed.databaseHash,
      candidateManifestSha256: resealed.manifestHash,
    };

    await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: replacementProfile as unknown as ReviewedThemeChainV3ProfileId,
      manifestBytes: resealed.manifestBytes,
      databaseBytes: resealed.databaseBytes,
      wasmBinary: await wasmBinary(),
    }), "V3_PROFILE_UNSUPPORTED");
  }, 60000);

  it.each([
    ["Candidate ID", "candidateId", "unapproved-candidate"],
    ["Dataset ID", "datasetId", "dataset:unapproved"],
    ["current Revision", "currentRevisionId", "revision:unapproved"],
    ["Source Hash", "sourceSqliteSha256", "f".repeat(64)],
  ] as const)(
    "rejects a resealed Manifest with a changed %s before SQLite business reads",
    async (_label, field, value) => {
      const candidate = await buildCandidate("MARK_2KINGS_LEGACY_V2");
      const manifest = JSON.parse(new TextDecoder().decode(candidate.manifestBytes)) as Record<string, unknown>;
      manifest[field] = value;
      const manifestBytes = new TextEncoder().encode(`${JSON.stringify(manifest, null, 2)}\n`);

      await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
        expectedProfileId: "MARK_2KINGS_LEGACY_V2",
        manifestBytes,
        databaseBytes: candidate.databaseBytes,
        wasmBinary: await wasmBinary(),
      }), "V3_MANIFEST_HASH_MISMATCH");
    },
    60000,
  );

  it.each([
    ["MARK_2KINGS_LEGACY_V2", "LUKE_1SAMUEL_V2"],
    ["LUKE_1SAMUEL_V2", "MARK_2KINGS_LEGACY_V2"],
  ] as const)(
    "rejects %s-approved bytes when opened with the %s ID",
    async (candidateProfileId, expectedProfileId) => {
      const candidate = await buildCandidate(candidateProfileId);
      await expectSafeError(SqliteReviewedThemeChainV3Reader.open({
        expectedProfileId,
        manifestBytes: candidate.manifestBytes,
        databaseBytes: candidate.databaseBytes,
        wasmBinary: await wasmBinary(),
      }), "V3_MANIFEST_HASH_MISMATCH");
    },
    60000,
  );

  it("uses explicit operation-level dataset, overview, chapter, note, error, and dispose contracts", async () => {
    const candidate = await buildCandidate("LUKE_1SAMUEL_V2");
    const profile = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES.LUKE_1SAMUEL_V2;
    const reader = await SqliteReviewedThemeChainV3Reader.open({
      expectedProfileId: profile.profileId,
      manifestBytes: candidate.manifestBytes,
      databaseBytes: candidate.databaseBytes,
      wasmBinary: await wasmBinary(),
    });
    const snapshot = reader.read();
    const datasetId = profile.datasetId;
    const overview = reader.loadOverview(datasetId);
    expect(reader.listDatasets()).toHaveLength(1);
    expect(overview.dataset.fields.dataset_id).toBe(datasetId);
    expect(overview.revisions).toHaveLength(profile.businessRecordCounts.reviewed_theme_revision);
    expect(overview.members).toHaveLength(profile.businessRecordCounts.reviewed_theme_member);
    expect(overview.fieldStates.length).toBeGreaterThan(0);
    expect(overview.scriptureIdentities).toHaveLength(profile.identityRecordCount);

    const chapter = snapshot.businessRecords.reviewed_theme_chapter[0]!;
    const revisionId = String(chapter.fields.revision_id);
    const detail = reader.loadChapter(datasetId, revisionId, chapter.recordId);
    expect(detail.chapter).toBe(chapter);
    expect(detail.steps.length).toBeGreaterThan(0);
    expect(detail.anchors.length).toBeGreaterThan(0);
    expect(detail.fieldStates.some((fieldState) => fieldState.sourceRecordId === chapter.recordId)).toBe(true);
    expect(detail.scriptureIdentities.length).toBeGreaterThan(0);
    expect(reader.listNotes(datasetId, revisionId).length).toBeGreaterThan(0);
    expect(reader.listNotes(datasetId, revisionId, chapter.recordId).every((note) =>
      note.fields.chapter_theme_id === chapter.recordId,
    )).toBe(true);

    await expectSafeError(Promise.resolve().then(() => reader.loadOverview("missing-dataset")), "V3_DATASET_NOT_FOUND");
    await expectSafeError(
      Promise.resolve().then(() => reader.loadChapter(datasetId, "missing-revision", chapter.recordId)),
      "V3_REVISION_NOT_FOUND",
    );
    await expectSafeError(
      Promise.resolve().then(() => reader.loadChapter(datasetId, revisionId, "missing-chapter")),
      "V3_CHAPTER_NOT_FOUND",
    );
    await expectSafeError(
      Promise.resolve().then(() => reader.listNotes(datasetId, revisionId, "missing-chapter")),
      "V3_CHAPTER_NOT_FOUND",
    );

    reader.dispose();
    await expectSafeError(Promise.resolve().then(() => reader.listDatasets()), "V3_READER_DISPOSED");
    await expectSafeError(Promise.resolve().then(() => reader.loadOverview(datasetId)), "V3_READER_DISPOSED");
    await expectSafeError(
      Promise.resolve().then(() => reader.loadChapter(datasetId, revisionId, chapter.recordId)),
      "V3_READER_DISPOSED",
    );
    await expectSafeError(Promise.resolve().then(() => reader.listNotes(datasetId, revisionId)), "V3_READER_DISPOSED");
  }, 60000);

  it.each(["MARK_2KINGS_LEGACY_V2", "LUKE_1SAMUEL_V2"] as const)(
    "returns canonical nested Reader order for real %s data",
    async (profileId) => {
      const candidate = await buildCandidate(profileId);
      const profile = REVIEWED_THEME_CHAIN_V3_APPROVED_CANDIDATES[profileId];
      const reader = await SqliteReviewedThemeChainV3Reader.open({
        expectedProfileId: profileId,
        manifestBytes: candidate.manifestBytes,
        databaseBytes: candidate.databaseBytes,
        wasmBinary: await wasmBinary(),
      });
      try {
        const snapshot = reader.read();
        const currentRevisionChapters = snapshot.businessRecords.reviewed_theme_chapter.filter((record) =>
          record.fields.revision_id === profile.currentRevisionId,
        );
        const currentRevisionMembers = snapshot.businessRecords.reviewed_theme_member.filter((record) =>
          record.fields.revision_id === profile.currentRevisionId,
        );
        const canonicalByMemberId = new Map(
          currentRevisionMembers.map((record) =>
            [record.recordId, Number(record.fields.canonical_order)],
          ),
        );
        const chapterSequences = currentRevisionChapters.map((record) =>
          Number(record.fields.sequence_no),
        );
        expect(chapterSequences).toEqual([...chapterSequences].sort((left, right) => left - right));

        const memberCanonicalOrders = currentRevisionMembers.map((record) =>
          Number(record.fields.canonical_order),
        );
        expect(memberCanonicalOrders).toEqual([...memberCanonicalOrders].sort((left, right) => left - right));

        for (const chapter of currentRevisionChapters) {
          const chapterId = chapter.recordId;
          const revisionId = String(chapter.fields.revision_id);
          const detail = reader.loadChapter(profile.datasetId, revisionId, chapterId);
          const chapterMemberOrders = detail.chapterMembers.map((record) =>
            canonicalByMemberId.get(String(record.fields.member_id)) ?? -1,
          );
          expect(chapterMemberOrders).toEqual([...chapterMemberOrders].sort((left, right) => left - right));

          const stepOrders = detail.steps.map((record) => Number(record.fields.display_order));
          expect(stepOrders).toEqual([...stepOrders].sort((left, right) => left - right));

          const stepMemberOrders = detail.stepMembers.map((record) => {
            const stepId = String(record.fields.theme_step_id);
            const step = detail.steps.find((item) => item.recordId === stepId);
            const stepOrder = step ? Number(step.fields.display_order) : -1;
            const memberOrder = canonicalByMemberId.get(String(record.fields.member_id)) ?? -1;
            return [stepOrder, memberOrder];
          });
          for (let index = 1; index < stepMemberOrders.length; index += 1) {
            expect(stepMemberOrders[index - 1]![0] < stepMemberOrders[index]![0] ||
              (stepMemberOrders[index - 1]![0] === stepMemberOrders[index]![0] &&
                stepMemberOrders[index - 1]![1] <= stepMemberOrders[index]![1])).toBe(true);
          }

          const anchorOrders = detail.anchors.map((record) => {
            const stepMember = detail.stepMembers.find((item) =>
              item.recordId === String(record.fields.step_member_id),
            );
            const stepId = stepMember ? String(stepMember.fields.theme_step_id) : "";
            const step = detail.steps.find((item) => item.recordId === stepId);
            const stepOrder = step ? Number(step.fields.display_order) : -1;
            const memberOrder = canonicalByMemberId.get(
              stepMember ? String(stepMember.fields.member_id) : "",
            ) ?? -1;
            return [stepOrder, memberOrder, Number(record.fields.anchor_order)];
          });
          for (let index = 1; index < anchorOrders.length; index += 1) {
            const left = anchorOrders[index - 1]!;
            const right = anchorOrders[index]!;
            expect(left[0] < right[0] ||
              (left[0] === right[0] && left[1] < right[1]) ||
              (left[0] === right[0] && left[1] === right[1] && left[2] <= right[2])).toBe(true);
          }
        }
      } finally {
        reader.dispose();
      }
    },
    60000,
  );

  it("rejects deep Field State and Identity State mutations after candidate and Manifest hashes are resealed", async () => {
    const candidate = await buildCandidate("MARK_2KINGS_LEGACY_V2");
    const wasm = await wasmBinary();
    for (const [sql, code] of [
      [
        "UPDATE reviewed_theme_field_state SET state='NULL_VALUE' WHERE source_table='reviewed_theme_step' AND state='PRESENT_VALUE'",
        "V3_FIELD_STATE_INVALID",
      ],
      [
        "UPDATE reviewed_theme_identity_state SET identity_state='VERIFIED'",
        "V3_IDENTITY_STATE_INVALID",
      ],
    ] as const) {
      const resealed = await resealCandidate("MARK_2KINGS_LEGACY_V2", candidate, sql);
      expect(hash(resealed.databaseBytes)).toBe(resealed.databaseHash);
      expect(hash(resealed.manifestBytes)).toBe(resealed.manifestHash);
      await expectSafeError(
        openResealedCandidateForDeepValidation("MARK_2KINGS_LEGACY_V2", resealed, wasm),
        code,
      );
    }
  }, 60000);

  it("rejects altered constraints and unexpected SQLite objects after hashes are resealed", async () => {
    const candidate = await buildCandidate("MARK_2KINGS_LEGACY_V2");
    const wasm = await wasmBinary();
    const mutations = [
      {
        sql: "PRAGMA writable_schema=ON; UPDATE sqlite_master SET sql=replace(sql,'CHECK(revision_number > 0)','CHECK(revision_number >= 0)') WHERE name='reviewed_theme_revision'; PRAGMA writable_schema=OFF;",
        code: "V3_SCHEMA_DEFINITION_MISMATCH",
      },
      {
        sql: "PRAGMA writable_schema=ON; UPDATE sqlite_master SET sql=replace(sql,'title TEXT NOT NULL','title TEXT') WHERE name='reviewed_theme_dataset'; PRAGMA writable_schema=OFF;",
        code: "V3_SCHEMA_DEFINITION_MISMATCH",
      },
      {
        sql: "PRAGMA writable_schema=ON; UPDATE sqlite_master SET sql=replace(sql,'title TEXT NOT NULL','title TEXT NOT NULL DEFAULT ''x''') WHERE name='reviewed_theme_dataset'; PRAGMA writable_schema=OFF;",
        code: "V3_SCHEMA_DEFINITION_MISMATCH",
      },
      {
        sql: "PRAGMA writable_schema=ON; UPDATE sqlite_master SET sql=replace(sql,'dataset_id TEXT PRIMARY KEY NOT NULL','dataset_id TEXT NOT NULL') WHERE name='reviewed_theme_dataset'; PRAGMA writable_schema=OFF;",
        code: "V3_INTEGRITY_CHECK_FAILED",
      },
      {
        sql: "PRAGMA writable_schema=ON; UPDATE sqlite_master SET sql=replace(sql,'dataset_id TEXT NOT NULL REFERENCES reviewed_theme_dataset(dataset_id)','dataset_id TEXT NOT NULL') WHERE name='reviewed_theme_revision'; PRAGMA writable_schema=OFF;",
        code: "V3_SCHEMA_DEFINITION_MISMATCH",
      },
      { sql: "ALTER TABLE reviewed_theme_dataset ADD COLUMN unexpected TEXT", code: "V3_SCHEMA_COLUMN_MISMATCH" },
      { sql: "CREATE UNIQUE INDEX unexpected_index ON reviewed_theme_dataset(title)", code: "V3_SCHEMA_INDEX_MISMATCH" },
      { sql: "CREATE TABLE unexpected_table(value TEXT)", code: "V3_SCHEMA_TABLE_SET_MISMATCH" },
      { sql: "CREATE VIEW unexpected_view AS SELECT 1 AS value", code: "V3_SCHEMA_UNEXPECTED_OBJECT" },
      {
        sql: "CREATE TRIGGER unexpected_trigger AFTER INSERT ON reviewed_theme_dataset BEGIN SELECT 1; END",
        code: "V3_SCHEMA_UNEXPECTED_OBJECT",
      },
    ] as const;
    for (const mutation of mutations) {
      const resealed = await resealCandidate("MARK_2KINGS_LEGACY_V2", candidate, mutation.sql);
      await expectSafeError(
        openResealedCandidateForDeepValidation("MARK_2KINGS_LEGACY_V2", resealed, wasm),
        mutation.code,
      );
    }
  }, 60000);

  it("retains the independent v3 reader outside product composition", async () => {
    const productSources = await Promise.all([
      join(root, "src", "main.tsx"),
      join(root, "src", "App.tsx"),
      join(root, "src", "platform", "browser", "createBrowserReviewedThemeChainRuntime.ts"),
      join(root, "src", "application", "formulaThemeChain", "formulaReviewedThemeChainRegistry.ts"),
      join(root, "src", "application", "themeChainPresentation", "presentReviewedThemeChain.ts"),
      join(root, "src", "application", "reviewedThemeChain", "ReviewedThemeChainReader.ts"),
      join(root, "src", "core", "reviewedThemeChain", "ReviewedThemeChainTypes.ts"),
    ].map((path) => readFile(path, "utf8")));
    for (const source of productSources) {
      expect(source).not.toMatch(/ReviewedThemeChainV3|reviewedThemeChainV3|SqliteReviewedThemeChainV3Reader/u);
    }
  });
});
