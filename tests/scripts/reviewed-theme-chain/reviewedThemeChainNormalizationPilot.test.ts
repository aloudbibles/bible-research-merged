import { createRequire } from "node:module";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import initSqlJs from "sql.js";
import {
  REVIEWED_THEME_CHAIN_APPLICATION_ID,
  REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION,
  REVIEWED_THEME_CHAIN_LEGACY_PROFILES,
  resolveReviewedThemeChainLegacyProfile,
} from "../../../scripts/reviewed-theme-chain/normalization/reviewedThemeChainLegacyProfiles.js";
import {
  assertReviewedThemeChainIntegrityChecks,
  normalizeReviewedThemeChainAsset,
  parseReviewedThemeChainNormalizationArguments,
  validateNormalizationOutputDirectory,
} from "../../../scripts/reviewed-theme-chain/normalization/normalizeReviewedThemeChainPilot.js";

const repoRoot = resolve(process.cwd());
const tempDirectories: string[] = [];

function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function newOutputDirectory(label: string): Promise<string> {
  const root = await mkdtemp(join(tmpdir(), `brm-m1-r2-${label}-`));
  tempDirectories.push(root);
  const output = join(root, "output");
  await mkdir(output);
  return output;
}

function sourcePaths(profileId: string): {
  readonly sqlite: string;
  readonly manifest: string;
} {
  const profile = REVIEWED_THEME_CHAIN_LEGACY_PROFILES.find((item) => item.id === profileId);
  if (!profile) throw new Error(`Unknown test profile: ${profileId}`);
  const relativeDirectory = profile.id === "MARK_2KINGS_LEGACY_V2"
    ? "assets/reviewed-theme-chain/mark-2kings-1-16"
    : "assets/reviewed-theme-chain/luke-1samuel-1-21";
  return {
    sqlite: join(repoRoot, relativeDirectory, "brm-reviewed-theme-chain.sqlite"),
    manifest: join(repoRoot, relativeDirectory, "brm-reviewed-theme-chain.manifest.json"),
  };
}

async function openCandidate(path: string) {
  const require = createRequire(import.meta.url);
  const wasmBinary = await readFile(require.resolve("sql.js/dist/sql-wasm.wasm"));
  const SQL = await initSqlJs({
    wasmBinary: wasmBinary.buffer.slice(
      wasmBinary.byteOffset,
      wasmBinary.byteOffset + wasmBinary.byteLength,
    ),
  });
  return new SQL.Database(await readFile(path));
}

afterEach(async () => {
  await Promise.all(tempDirectories.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

describe("Reviewed Theme Chain M1-R2 normalization pilot", () => {
  it("requires explicit CLI inputs and rejects an unknown profile", () => {
    expect(() => parseReviewedThemeChainNormalizationArguments([])).toThrow(/required/);
    expect(() => parseReviewedThemeChainNormalizationArguments([
      "--source-sqlite", "input.sqlite",
      "--source-manifest", "input.json",
      "--expected-profile", "GUESS",
      "--output-directory", "C:\\Temp\\pilot",
    ])).not.toThrow();
    expect(() => resolveReviewedThemeChainLegacyProfile({
      sourceSqliteSha256: "0".repeat(64),
      sourceManifestSha256: "0".repeat(64),
      applicationId: REVIEWED_THEME_CHAIN_APPLICATION_ID,
      userVersion: 2,
      schemaFingerprintSha256: "0".repeat(64),
      tableColumns: {},
    })).toThrow(/No approved legacy profile/);
  });

  it("fails closed on profile/schema drift and SQLite integrity failures", () => {
    const profile = REVIEWED_THEME_CHAIN_LEGACY_PROFILES[0];
    const identity = {
      sourceSqliteSha256: profile.sourceSqliteSha256,
      sourceManifestSha256: profile.sourceManifestSha256,
      applicationId: REVIEWED_THEME_CHAIN_APPLICATION_ID,
      userVersion: 2,
      schemaFingerprintSha256: profile.schemaFingerprintSha256,
      tableColumns: profile.tableColumns,
    };
    expect(resolveReviewedThemeChainLegacyProfile(identity, profile.id).id).toBe(profile.id);
    expect(() => resolveReviewedThemeChainLegacyProfile({
      ...identity,
      sourceManifestSha256: "0".repeat(64),
    })).toThrow(/Manifest bytes/);
    expect(() => resolveReviewedThemeChainLegacyProfile({
      ...identity,
      schemaFingerprintSha256: "1".repeat(64),
    })).toThrow(/schema fingerprint/);
    expect(() => resolveReviewedThemeChainLegacyProfile({
      ...identity,
      sourceSqliteSha256: "2".repeat(64),
    })).toThrow(/No approved legacy profile/);
    expect(() => resolveReviewedThemeChainLegacyProfile({
      sourceSqliteSha256: REVIEWED_THEME_CHAIN_LEGACY_PROFILES[1].sourceSqliteSha256,
      sourceManifestSha256: REVIEWED_THEME_CHAIN_LEGACY_PROFILES[1].sourceManifestSha256,
      applicationId: REVIEWED_THEME_CHAIN_APPLICATION_ID,
      userVersion: 2,
      schemaFingerprintSha256: REVIEWED_THEME_CHAIN_LEGACY_PROFILES[1].schemaFingerprintSha256,
      tableColumns: {
        ...REVIEWED_THEME_CHAIN_LEGACY_PROFILES[1].tableColumns,
        reviewed_theme_step: REVIEWED_THEME_CHAIN_LEGACY_PROFILES[1].tableColumns.reviewed_theme_step.filter((column) =>
          column !== "evidence_strength"
        ),
      },
    })).toThrow(/schema fingerprint|exact columns/);
    expect(() => resolveReviewedThemeChainLegacyProfile({
      ...identity,
      applicationId: 7,
    })).toThrow(/application_id/);
    expect(() => resolveReviewedThemeChainLegacyProfile({
      ...identity,
      userVersion: 9,
    })).toThrow(/user_version/);
    expect(() => assertReviewedThemeChainIntegrityChecks("SOURCE", [["corrupt"]], []))
      .toThrow(/integrity_check/);
    expect(() => assertReviewedThemeChainIntegrityChecks("SOURCE", [["ok"]], [["bad"]]))
      .toThrow(/foreign_key_check/);
  });

  it("rejects unknown asset combinations, repo output paths, and file replacement", async () => {
    const paths = sourcePaths("MARK_2KINGS_LEGACY_V2");
    const sourceBytesBefore = await readFile(paths.sqlite);
    const output = await newOutputDirectory("guard");
    await expect(validateNormalizationOutputDirectory(repoRoot)).rejects.toThrow(/inside the repository/);

    const first = await normalizeReviewedThemeChainAsset({
      sourceSqlite: paths.sqlite,
      sourceManifest: paths.manifest,
      expectedProfile: "MARK_2KINGS_LEGACY_V2",
      outputDirectory: output,
    });
    const originalCandidate = await readFile(first.sqlitePath);
    await expect(normalizeReviewedThemeChainAsset({
      sourceSqlite: paths.sqlite,
      sourceManifest: paths.manifest,
      expectedProfile: "MARK_2KINGS_LEGACY_V2",
      outputDirectory: output,
    })).rejects.toThrow(/Refusing to overwrite/);
    expect(await readFile(first.sqlitePath)).toEqual(originalCandidate);

    const badRoot = await mkdtemp(join(tmpdir(), "brm-m1-r2-unknown-"));
    tempDirectories.push(badRoot);
    const changed = Buffer.from(await readFile(paths.sqlite));
    changed[changed.length - 1] ^= 0x01;
    const changedPath = join(badRoot, "changed.sqlite");
    await writeFile(changedPath, changed);
    const changedOutput = join(badRoot, "changed-output");
    await mkdir(changedOutput);
    await expect(normalizeReviewedThemeChainAsset({
      sourceSqlite: changedPath,
      sourceManifest: paths.manifest,
      expectedProfile: "MARK_2KINGS_LEGACY_V2",
      outputDirectory: changedOutput,
    })).rejects.toThrow(/does not match source bytes/);
    expect(await readFile(paths.sqlite)).toEqual(sourceBytesBefore);
  }, 30000);

  it.each(REVIEWED_THEME_CHAIN_LEGACY_PROFILES)(
    "builds deterministic v3 candidates and preserves identity/state for $id",
    async (profile) => {
      const input = sourcePaths(profile.id);
      const beforeSqlite = await readFile(input.sqlite);
      const beforeManifest = await readFile(input.manifest);
      const sqliteHashBefore = hash(beforeSqlite);
      const manifestHashBefore = hash(beforeManifest);
      const output1 = await newOutputDirectory(`${profile.id}-one`);
      const output2 = await newOutputDirectory(`${profile.id}-two`);
      const first = await normalizeReviewedThemeChainAsset({
        sourceSqlite: input.sqlite,
        sourceManifest: input.manifest,
        expectedProfile: profile.id,
        outputDirectory: output1,
      });
      const second = await normalizeReviewedThemeChainAsset({
        sourceSqlite: input.sqlite,
        sourceManifest: input.manifest,
        expectedProfile: profile.id,
        outputDirectory: output2,
      });

      expect(first.profileId).toBe(profile.id);
      expect(first.candidateId).toBe(second.candidateId);
      expect(first.sqliteSha256).toBe(second.sqliteSha256);
      expect(first.manifestSha256).toBe(second.manifestSha256);
      expect(first.reportSha256).toBe(second.reportSha256);
      expect(await readFile(first.sqlitePath)).toEqual(await readFile(second.sqlitePath));
      expect(await readFile(first.manifestPath)).toEqual(await readFile(second.manifestPath));
      expect(await readFile(first.reportPath)).toEqual(await readFile(second.reportPath));
      expect(hash(await readFile(input.sqlite))).toBe(sqliteHashBefore);
      expect(hash(await readFile(input.manifest))).toBe(manifestHashBefore);

      const db = await openCandidate(first.sqlitePath);
      try {
        expect(db.exec("PRAGMA application_id")[0].values[0][0]).toBe(REVIEWED_THEME_CHAIN_APPLICATION_ID);
        expect(db.exec("PRAGMA user_version")[0].values[0][0]).toBe(REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION);
        expect(db.exec("PRAGMA integrity_check")[0].values).toEqual([["ok"]]);
        expect(db.exec("PRAGMA foreign_key_check")).toEqual([]);
        const sourceCounts = JSON.parse((await readFile(first.reportPath, "utf8"))).sourceBusinessRecordCounts;
        const candidateCounts = JSON.parse((await readFile(first.reportPath, "utf8"))).candidateBusinessRecordCounts;
        expect(candidateCounts).toEqual(sourceCounts);
        expect(JSON.parse((await readFile(first.reportPath, "utf8"))).businessRows)
          .toHaveLength(10);

        if (profile.id === "MARK_2KINGS_LEGACY_V2") {
          expect(db.exec("SELECT work_code,book_code FROM reviewed_theme_member GROUP BY work_code,book_code ORDER BY work_code")
            [0].values).toEqual([["2Kgs", "2Kgs"], ["Mark", "Mark"]]);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_chapter WHERE research_confidence IS NULL")
            [0].values[0][0]).toBe(sourceCounts.reviewed_theme_chapter);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_step WHERE evidence_strength='UNCLASSIFIED' OR support_assessment='UNCLASSIFIED'")
            [0].values[0][0]).toBe(0);
          expect(db.exec("SELECT state,COUNT(*) FROM reviewed_theme_field_state GROUP BY state ORDER BY state")
            [0].values.find((row) => row[0] === "COLUMN_ABSENT")?.[1])
            .toBe(sourceCounts.reviewed_theme_chapter * 2 + sourceCounts.reviewed_theme_step * 3);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_identity_state WHERE resolved_work IS NOT NULL OR navigation_capability <> 'UNSUPPORTED_UNKNOWN_WORK'")
            [0].values[0][0]).toBe(0);
          expect(db.exec("SELECT state FROM reviewed_theme_field_state WHERE source_table='reviewed_theme_step' AND field_name='source_row' GROUP BY state")
            [0].values).toEqual([["PRESENT_VALUE"]]);
          expect(db.exec("SELECT MAX(revision_number) FROM reviewed_theme_revision")[0].values[0][0]).toBe(3);
          expect(db.exec("SELECT work_code FROM reviewed_theme_anchor GROUP BY work_code ORDER BY work_code")
            [0].values).toEqual([["2Kgs"], ["Mark"]]);
        } else {
          expect(db.exec("SELECT work_code,book_code FROM reviewed_theme_member GROUP BY work_code,book_code ORDER BY book_code")
            [0].values).toEqual([["CUVS", "1Sam"], ["CUVS", "Luke"]]);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_identity_state WHERE resolved_work <> 'CUVS' OR identity_state <> 'VERIFIED' OR navigation_capability <> 'SUPPORTED_BY_IDENTITY'")
            [0].values[0][0]).toBe(0);
          expect(db.exec("SELECT state,COUNT(*) FROM reviewed_theme_field_state WHERE state='EXPLICIT_UNCLASSIFIED' GROUP BY state")
            [0].values[0][1]).toBe(84);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_step WHERE source_row IS NULL")
            [0].values[0][0]).toBe(96);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_step WHERE research_provenance_json IS NULL")
            [0].values[0][0]).toBe(sourceCounts.reviewed_theme_step);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_step WHERE evidence_strength='UNCLASSIFIED'")
            [0].values[0][0]).toBe(42);
          expect(db.exec("SELECT COUNT(*) FROM reviewed_theme_step WHERE support_assessment='UNCLASSIFIED'")
            [0].values[0][0]).toBe(42);
        }

        const reportText = await readFile(first.reportPath, "utf8");
        expect(reportText).not.toContain(repoRoot);
        expect(reportText).not.toMatch(/\b(?:generatedAt|createdAt|processId|hostname|temporaryPath)\b/i);
        const manifest = JSON.parse(await readFile(first.manifestPath, "utf8"));
        expect(manifest.candidateSqliteSha256).toBe(first.sqliteSha256);
        expect(manifest.candidateSchemaVersion).toBe(3);
        expect(manifest.capabilities.productWired).toBe(false);
        expect(manifest.navigationPolicy.executableNavigationTargetCount).toBe(0);
      } finally {
        db.close();
      }
    },
    60000,
  );
});
