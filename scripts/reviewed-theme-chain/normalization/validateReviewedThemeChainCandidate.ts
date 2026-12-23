import type { Database } from "sql.js";
import {
  REVIEWED_THEME_CHAIN_APPLICATION_ID,
  REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION,
  REVIEWED_THEME_CHAIN_METADATA_TABLES,
  REVIEWED_THEME_CHAIN_BUSINESS_TABLES,
  ReviewedThemeChainNormalizationError,
  type ReviewedThemeChainLegacyProfile,
} from "./reviewedThemeChainLegacyProfiles.js";

export interface ReviewedThemeChainCandidateExpectation {
  readonly sourceSqliteSha256: string;
  readonly sourceManifestSha256: string;
  readonly sourceDatasetId: string;
  readonly sourceRevisionId: string;
  readonly candidateId: string;
  readonly sourceRowCounts: Readonly<Record<string, number>>;
}

export interface ReviewedThemeChainCandidateValidation {
  readonly recordCounts: Readonly<Record<string, number>>;
  readonly fieldStateCounts: Readonly<Record<string, number>>;
  readonly identityStateCounts: Readonly<Record<string, number>>;
  readonly navigationCounts: Readonly<Record<string, number>>;
  readonly originalWorkTokenCounts: Readonly<Record<string, number>>;
  readonly integrityCheck: "ok";
  readonly foreignKeyCheck: readonly never[];
  readonly reopenVerified: true;
}

function fail(code: string, message: string): never {
  throw new ReviewedThemeChainNormalizationError(code, message);
}

function rows(database: Database, sql: string): (string | number | null | Uint8Array)[][] {
  return database.exec(sql)[0]?.values ?? [];
}

function count(database: Database, table: string): number {
  return Number(rows(database, `SELECT COUNT(*) FROM "${table}"`)[0]?.[0] ?? 0);
}

function groupedCounts(database: Database, sql: string): Readonly<Record<string, number>> {
  return Object.fromEntries(rows(database, sql).map(([key, value]) => [String(key), Number(value)]));
}

export function validateReviewedThemeChainCandidate(
  database: Database,
  profile: ReviewedThemeChainLegacyProfile,
  expected: ReviewedThemeChainCandidateExpectation,
): ReviewedThemeChainCandidateValidation {
  const applicationId = Number(rows(database, "PRAGMA application_id")[0]?.[0]);
  const userVersion = Number(rows(database, "PRAGMA user_version")[0]?.[0]);
  if (applicationId !== REVIEWED_THEME_CHAIN_APPLICATION_ID) {
    fail("CANDIDATE_APPLICATION_ID_MISMATCH", "Candidate application_id is incorrect.");
  }
  if (userVersion !== REVIEWED_THEME_CHAIN_CANDIDATE_USER_VERSION) {
    fail("CANDIDATE_USER_VERSION_MISMATCH", "Candidate user_version must be 3.");
  }
  const integrity = rows(database, "PRAGMA integrity_check").map((row) => String(row[0]));
  if (integrity.length !== 1 || integrity[0] !== "ok") {
    fail("CANDIDATE_INTEGRITY_CHECK_FAILED", "Candidate integrity_check did not return exactly 'ok'.");
  }
  const foreignKeyCheck = rows(database, "PRAGMA foreign_key_check");
  if (foreignKeyCheck.length !== 0) {
    fail("CANDIDATE_FOREIGN_KEY_CHECK_FAILED", "Candidate foreign_key_check returned violations.");
  }

  const actualTables = rows(
    database,
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name",
  ).map((row) => String(row[0]));
  const expectedTables = [
    ...REVIEWED_THEME_CHAIN_BUSINESS_TABLES.map((table) => table.name),
    ...REVIEWED_THEME_CHAIN_METADATA_TABLES,
  ].sort();
  if (JSON.stringify(actualTables) !== JSON.stringify(expectedTables)) {
    fail("CANDIDATE_TABLE_SET_MISMATCH", "Candidate table set does not match the v3 normalization schema.");
  }

  const recordCounts: Record<string, number> = {};
  for (const table of REVIEWED_THEME_CHAIN_BUSINESS_TABLES) {
    recordCounts[table.name] = count(database, table.name);
    if (recordCounts[table.name] !== expected.sourceRowCounts[table.name]) {
      fail("CANDIDATE_BUSINESS_ROW_COUNT_MISMATCH", `Candidate row count differs for ${table.name}.`);
    }
  }
  const source = rows(database, "SELECT * FROM reviewed_theme_normalization_source");
  if (source.length !== 1 ||
      source[0][3] !== expected.sourceSqliteSha256 ||
      source[0][4] !== expected.sourceManifestSha256 ||
      source[0][5] !== expected.sourceDatasetId ||
      source[0][6] !== expected.sourceRevisionId ||
      source[0][10] !== profile.id ||
      source[0][11] !== expected.candidateId) {
    fail("CANDIDATE_SOURCE_IDENTITY_MISMATCH", "Candidate normalization source identity is incomplete or inconsistent.");
  }
  const normalizedProfile = rows(database, "SELECT * FROM reviewed_theme_normalization_profile");
  if (normalizedProfile.length !== 1 ||
      normalizedProfile[0][0] !== profile.id ||
      normalizedProfile[0][2] !== profile.sourceSqliteSha256 ||
      normalizedProfile[0][3] !== profile.sourceManifestSha256 ||
      normalizedProfile[0][4] !== profile.schemaFingerprintSha256) {
    fail("CANDIDATE_PROFILE_MISMATCH", "Candidate Legacy Profile record does not match the verified profile.");
  }

  const fieldStateCounts = groupedCounts(
    database,
    "SELECT state,COUNT(*) FROM reviewed_theme_field_state GROUP BY state ORDER BY state",
  );
  const identityStateCounts = groupedCounts(
    database,
    "SELECT identity_state,COUNT(*) FROM reviewed_theme_identity_state GROUP BY identity_state ORDER BY identity_state",
  );
  const navigationCounts = groupedCounts(
    database,
    "SELECT navigation_capability,COUNT(*) FROM reviewed_theme_identity_state GROUP BY navigation_capability ORDER BY navigation_capability",
  );
  const originalWorkTokenCounts = groupedCounts(
    database,
    "SELECT original_work_token,COUNT(*) FROM reviewed_theme_identity_state WHERE original_work_token IS NOT NULL GROUP BY original_work_token ORDER BY original_work_token",
  );

  const identity = rows(
    database,
    "SELECT COUNT(*),SUM(CASE WHEN resolved_work IS NULL THEN 0 ELSE 1 END),SUM(CASE WHEN navigation_capability='UNSUPPORTED_UNKNOWN_WORK' THEN 1 ELSE 0 END) FROM reviewed_theme_identity_state",
  )[0];
  if (profile.workIdentity === "UNKNOWN_LEGACY") {
    if (Number(identity?.[0]) === 0 || Number(identity?.[1]) !== 0 ||
        Number(identity?.[2]) !== Number(identity?.[0]) ||
        navigationCounts.SUPPORTED_BY_IDENTITY !== undefined) {
      fail("MARK_CANDIDATE_NAVIGATION_NOT_BLOCKED", "Unknown legacy Work identity must have no resolved Work or navigable target.");
    }
    if (fieldStateCounts.COLUMN_ABSENT !== expected.sourceRowCounts.reviewed_theme_chapter * 2 +
        expected.sourceRowCounts.reviewed_theme_step * 3) {
      fail("MARK_COLUMN_ABSENT_STATE_COUNT_MISMATCH", "The five absent legacy columns were not represented per source row.");
    }
  } else if (profile.workIdentity === "VERIFIED_CUVS") {
    if (Number(identity?.[0]) === 0 || Number(identity?.[1]) !== Number(identity?.[0]) ||
        navigationCounts.SUPPORTED_BY_IDENTITY !== Number(identity?.[0]) ||
        navigationCounts.UNSUPPORTED_UNKNOWN_WORK !== undefined) {
      fail("LUKE_CANDIDATE_IDENTITY_MISMATCH", "Verified CUVS identities must remain identity-safe and distinct from product wiring.");
    }
  }

  return {
    recordCounts,
    fieldStateCounts,
    identityStateCounts,
    navigationCounts,
    originalWorkTokenCounts,
    integrityCheck: "ok",
    foreignKeyCheck: [],
    reopenVerified: true,
  };
}
