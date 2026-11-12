/// <reference types="node" />
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { lstat, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Database } from "sql.js";
import {
  classifyPreparedFingerprintConflict, comparePreparedFingerprintSemantics, projectPreparedFingerprintImport,
} from "../src/core/fingerprint/import/projectPreparedFingerprintImport.js";
import { canonicalFingerprintJson } from "../src/core/fingerprint/fingerprintPersistenceValidation.js";
import {
  preparationRecord, type PreparationSourceSelectionV1,
} from "../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import { validatePreparationSourceSelection } from "../src/core/fingerprint/preparation/preparationSourceAuthority.js";
import { validatePreparedFingerprintProject } from "../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import type { StoredFingerprintRevision } from "../src/core/fingerprint/FingerprintPersistence.js";
import { initializeSqlJs } from "../src/platform/sqlite/initializeSqlJs.js";
import { SqliteFingerprintRepository } from "../src/platform/sqlite/SqliteFingerprintRepository.js";
import { CuvsLegacySqliteEvidence } from "./scripture/CuvsLegacySqliteEvidence.js";
import {
  assertDisposableFingerprintPath, publishFingerprintAcceptanceOutputs,
} from "./validate-fingerprint-sqlite-import.js";

const PROJECT = "FP-PROVISIONING-02";
const PROJECT_ID = "fp-provisioning-02";
export const FP02_PREPARED_IDENTITY = Object.freeze({
  byteLength: 10405292,
  sha256: "05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921",
  packageIdentity: "07140c2cca1b3328c59148dc4cb4b19ffd016c2100a4ba46125c1e3e9fa56bde",
});
const TABLES = [
  "passage", "textual_witness_ref", "vocabulary_snapshot", "fingerprint_artifact", "fingerprint_revision",
  "fingerprint_step", "concept_resolution", "concept_resolution_alternative", "concept_proposal", "review_decision",
] as const;
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const json = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
const equal = (actual: unknown, expected: unknown) =>
  assert.equal(canonicalFingerprintJson(actual), canonicalFingerprintJson(expected), "Complete semantic equality failed.");

export async function loadFp02Projection(root: string, evidenceDirectory: string) {
  const preparedBytes = await readFile(join(root, "local-output", "fingerprint-provisioning", PROJECT_ID,
    "prepared", `${PROJECT}-BRM-PREPARED-PROJECT-V1.json`));
  assert.equal(preparedBytes.length, FP02_PREPARED_IDENTITY.byteLength, "Prepared byteLength mismatch.");
  assert.equal(hash(preparedBytes), FP02_PREPARED_IDENTITY.sha256, "Prepared SHA-256 mismatch.");
  const value = json(preparedBytes);
  const saved = preparationRecord(value);
  assert.equal(saved.packageIdentity, FP02_PREPARED_IDENTITY.packageIdentity, "Prepared packageIdentity mismatch.");
  assert.equal(saved.projectId, PROJECT_ID);
  assert.equal(saved.workCode, "CUVS");
  const authority = preparationRecord(saved.sourceAuthority);
  const evidence = await CuvsLegacySqliteEvidence.open(evidenceDirectory);
  const selection = validatePreparationSourceSelection({
    format: "BRMPreparationSourceSelection", version: 1, workCode: saved.workCode,
    canonicalCatalogIdentity: evidence.identity.canonicalMappingIdentity,
    inventoryIdentity: authority.inventoryIdentity, scriptureEvidenceIdentity: saved.scriptureEvidenceIdentity,
    projects: [{
      projectId: authority.projectId, parserProfile: authority.parserProfile,
      sources: authority.sources, chapters: authority.chapters,
    }],
  } satisfies Record<keyof PreparationSourceSelectionV1, unknown>);
  const preparation = {
    projectId: PROJECT_ID, selection, evidence, sha256: hash,
    inventoryBytes: await readFile(join(root, "local-output", "fingerprint-provisioning",
      "whole-bible-inventory", "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json")),
    sources: await Promise.all(selection.projects[0]!.sources.map(async (source) => ({
      sourceId: source.sourceId,
      bytes: await readFile(join(root, "local-input", "fingerprint-provisioning", ...source.sourceId.split("/"))),
    }))),
  };
  const project = await validatePreparedFingerprintProject(value, preparation);
  assert.equal(project.chapters.length, 70);
  assert.equal(project.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0), 499);
  equal(project.orderedChapterIdentities[0], { bookCode: "Num", chapter: 1 });
  equal(project.orderedChapterIdentities.at(-1), { bookCode: "Deut", chapter: 34 });
  const provenance = preparationRecord(project.chapters[0]!.provenance);
  assert.ok(Array.isArray(provenance.originalLines) && provenance.originalLines.includes("ANALYST: GROK_BOT"),
    "Explicit FP02 generator declaration is missing.");
  const input = {
    preparedBytes, preparedPackageSha256: FP02_PREPARED_IDENTITY.sha256, preparation,
    generator: { generatorType: "AI" as const, generatorIdentity: "GROK_BOT" },
    languageCode: "zh-Hans", sha256: hash, clock: () => new Date().toISOString(),
  };
  const projection = await projectPreparedFingerprintImport(input);
  equal(projection.drafts.map((draft) => draft.artifactKey), project.chapters.map((chapter) => chapter.artifactKey));
  assert.equal(new Set(projection.drafts.map((draft) => draft.artifactKey)).size, 70);
  return { project, projection, input };
}

function scalar(db: Database, sql: string): number {
  const value = db.exec(sql)[0]?.values[0]?.[0];
  assert.equal(typeof value, "number", sql);
  return Number(value);
}
function counts(db: Database) {
  return Object.fromEntries(TABLES.map((table) => [table, scalar(db, `SELECT count(*) FROM ${table}`)]));
}
function businessState(db: Database) {
  return Object.fromEntries(TABLES.map((table) => [table,
    (db.exec(`SELECT * FROM ${table}`)[0]?.values ?? []).map((row) => canonicalFingerprintJson(row)).sort(),
  ]));
}
async function loadAll(repository: SqliteFingerprintRepository, originals: readonly StoredFingerprintRevision[]) {
  const loaded: StoredFingerprintRevision[] = [];
  for (const original of originals) {
    const value = await repository.loadRevision(original.revision.revisionId);
    assert.ok(value, "Reopened Revision is missing.");
    loaded.push(value);
  }
  return loaded;
}

// Fixed disposable acceptance only; no application or user database target is accepted.
export async function validateFp02SqliteImport(root: string, evidenceDirectory: string) {
  const databasePath = join(root, "local-output", "fingerprint-provisioning", PROJECT_ID,
    "sqlite-validation", `${PROJECT}-BRM-IMPORT-TEST.sqlite`);
  await assertDisposableFingerprintPath(root, databasePath, PROJECT);
  try {
    await lstat(databasePath);
    throw new Error("DATABASE_FILE_ALREADY_EXISTS: existing disposable output is preserved.");
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  const { project, projection, input } = await loadFp02Projection(root, evidenceDirectory);
  const drafts = projection.drafts;
  const resolutionCount = drafts.reduce((sum, draft) =>
    sum + draft.steps.reduce((total, step) => total + step.resolutions.length, 0), 0);
  const runtime = await initializeSqlJs(new Uint8Array(await readFile(
    join(root, "node_modules", "sql.js", "dist", "sql-wasm.wasm"))));
  const inspect = <T>(bytes: Uint8Array, action: (db: Database) => T): T => {
    const db = new runtime.Database(bytes);
    try { return action(db); } finally { db.close(); }
  };
  const expectedCounts = {
    passage: 70, textual_witness_ref: 70, vocabulary_snapshot: 1,
    fingerprint_artifact: 70, fingerprint_revision: 70, fingerprint_step: 499,
    concept_resolution: resolutionCount, concept_resolution_alternative: 0, concept_proposal: 0, review_decision: 0,
  };
  const checkDatabase = (db: Database) => {
    equal(counts(db), expectedCounts);
    assert.equal(scalar(db, "PRAGMA application_id"), 0x42524650);
    assert.equal(scalar(db, "PRAGMA user_version"), 2);
    equal(db.exec("PRAGMA foreign_key_check"), []);
    for (const sql of [
      "SELECT count(*) FROM fingerprint_revision WHERE revision_number <> 1 OR parent_revision_id IS NOT NULL OR supersedes_revision_id IS NOT NULL",
      "SELECT count(*) FROM fingerprint_artifact WHERE artifact_type <> 'PASSAGE_FINGERPRINT'",
      "SELECT count(*) FROM textual_witness_ref WHERE work_code <> 'CUVS'",
      "SELECT count(*) FROM concept_resolution WHERE resolution_outcome <> 'UNRESOLVED_OBSERVATION' OR selected_concept_code IS NOT NULL",
    ]) assert.equal(scalar(db, sql), 0, sql);
    assert.equal(scalar(db, "SELECT count(DISTINCT artifact_key) FROM fingerprint_artifact"), 70);
    equal(db.exec("SELECT artifact_id FROM fingerprint_revision GROUP BY artifact_id HAVING count(*) <> 1"), []);
  };
  const repositories: SqliteFingerprintRepository[] = [];
  const open = async (databaseBytes?: Uint8Array) => {
    const repository = await SqliteFingerprintRepository.open({ databaseBytes });
    repositories.push(repository);
    return repository;
  };
  const temporary = await mkdtemp(join(tmpdir(), "brm-fp02-sqlite-"));
  try {
    const repository = await open();
    const result = await repository.appendInitialRevisionsAtomically(drafts);
    assert.equal(result.status, "APPENDED", "Fresh FP02 batch did not append.");
    if (result.status !== "APPENDED") throw new Error("FP02_BATCH_FAILED");
    const originals = await loadAll(repository, result.revisions);
    equal(originals, result.revisions);
    assert.ok(comparePreparedFingerprintSemantics(drafts, originals));
    const bytes = await repository.exportDatabase();
    inspect(bytes, checkDatabase);
    const originalState = inspect(bytes, businessState);
    await repository.dispose();

    const stagedFile = join(temporary, `${PROJECT}-BRM-IMPORT-TEST.sqlite`);
    await writeFile(stagedFile, bytes, { flag: "wx" });
    const savedBytes = new Uint8Array(await readFile(stagedFile));
    assert.equal(hash(savedBytes), hash(bytes));
    const reopened = await open(savedBytes);
    equal(await loadAll(reopened, originals), originals);
    assert.ok(comparePreparedFingerprintSemantics(drafts, await loadAll(reopened, originals)));
    inspect(await reopened.exportDatabase(), checkDatabase);

    const repeated = await projectPreparedFingerprintImport(input);
    const beforeNoop = await reopened.exportDatabase();
    const noop = await reopened.appendInitialRevisionsAtomically(repeated.drafts);
    assert.equal(noop.status, "TARGET_HISTORY_EXISTS");
    if (noop.status !== "TARGET_HISTORY_EXISTS") throw new Error("FP02_IDEMPOTENCY_FAILED");
    const identicalReimport = classifyPreparedFingerprintConflict(repeated.drafts, noop.existing);
    assert.equal(identicalReimport, "ALREADY_IMPORTED");
    const afterNoop = await reopened.exportDatabase();
    assert.equal(hash(afterNoop), hash(beforeNoop), "No-op reimport changed SQLite bytes.");
    equal(inspect(afterNoop, businessState), originalState);
    equal(await loadAll(reopened, originals), originals);
    await reopened.dispose();

    const isolated = await open(savedBytes);
    const changed = drafts.map((draft, index) => index === 0
      ? { ...draft, generatorIdentity: "CONFLICT_PROBE_ONLY" } : draft);
    const beforeConflict = await isolated.exportDatabase();
    const conflict = await isolated.appendInitialRevisionsAtomically(changed);
    assert.equal(conflict.status, "TARGET_HISTORY_EXISTS");
    if (conflict.status !== "TARGET_HISTORY_EXISTS") throw new Error("FP02_CONFLICT_OVERWROTE_DATA");
    const conflictResult = classifyPreparedFingerprintConflict(changed, conflict.existing);
    assert.equal(conflictResult, "CORRECTED_IMPORT_REQUIRES_AUTHORIZATION");
    const afterConflict = await isolated.exportDatabase();
    assert.equal(hash(afterConflict), hash(beforeConflict), "Conflict changed SQLite bytes.");
    equal(inspect(afterConflict, businessState), originalState);
    await isolated.dispose();

    const report = {
      tool: "DISPOSABLE SQLITE ACCEPTANCE; NOT PRODUCTION IMPORTER",
      SQLITE_IMPORT_ACCEPTANCE: "PASS", project: PROJECT, databasePath, databaseSha256: hash(savedBytes),
      preparedIdentity: FP02_PREPARED_IDENTITY, importIdentity: projection.importIdentity,
      passageRange: "Num.1 -> Deut.34", workCode: project.workCode,
      artifactKeyUniqueness: 70, artifactKeysEqualPrepared: true,
      artifacts: drafts.length, initialRevisions: originals.length, steps: 499, resolutions: resolutionCount,
      persistedCounts: inspect(savedBytes, counts), fileReopenSemanticEquality: "PASS",
      identicalReimport, idempotencyBytesUnchanged: true, conflictResult, conflictBytesUnchanged: true,
      conflictBusinessWrites: 0, productionDatabaseWrites: 0,
    };
    await publishFingerprintAcceptanceOutputs(root, savedBytes, report, PROJECT);
    const publishedBytes = new Uint8Array(await readFile(databasePath));
    assert.equal(hash(publishedBytes), hash(savedBytes));
    const published = await open(publishedBytes);
    equal(await loadAll(published, originals), originals);
    inspect(await published.exportDatabase(), checkDatabase);
    await published.dispose();
    console.log(JSON.stringify(report, null, 2));
    return report;
  } finally {
    await Promise.all(repositories.map((repository) => repository.dispose()));
    await rm(temporary, { recursive: true, force: true });
  }
}

export async function runFp02SqliteImportCli(
  root: string, arguments_: readonly string[] = process.argv.slice(2),
): Promise<void> {
  try {
    assert.equal(arguments_.length, 0, "FP02 acceptance accepts no paths or options.");
    const directory = process.env.BRM_CUVS_EVIDENCE_DIRECTORY;
    assert.ok(directory, "BRM_CUVS_EVIDENCE_DIRECTORY is required for read-only Prepared validation.");
    await validateFp02SqliteImport(root, directory);
  } catch (error) {
    console.error("FP02_SQLITE_IMPORT_ACCEPTANCE_FAILED", error);
    process.exitCode = 1;
  }
}
