import { createHash } from "node:crypto";
import { link, lstat, mkdir, mkdtemp, readFile, realpath, rm, unlink, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Database } from "sql.js";
import type { FingerprintRevisionDraft, StoredFingerprintRevision } from "../src/core/fingerprint/FingerprintPersistence.js";
import { canonicalFingerprintJson } from "../src/core/fingerprint/fingerprintPersistenceValidation.js";
import {
  BRM_IMPORT_MAPPING, BRM_IMPORT_PRESSURE, BRM_IMPORT_VOCABULARY,
  PreparedFingerprintImportError, classifyPreparedFingerprintConflict, comparePreparedFingerprintSemantics,
  failFingerprintImport, projectPreparedFingerprintImport,
} from "../src/core/fingerprint/import/projectPreparedFingerprintImport.js";
import { deterministicJson } from "../src/core/fingerprint/import/deterministicJson.js";
import { buildScriptureChapterIndex } from "../src/core/fingerprint/import/scriptureChapterIndex.js";
import { readSourceSelectionManifest } from "../src/core/fingerprint/import/sourceSelectionManifest.js";
import { initializeSqlJs } from "../src/platform/sqlite/initializeSqlJs.js";
import { SqliteFingerprintRepository } from "../src/platform/sqlite/SqliteFingerprintRepository.js";

// ACCEPTANCE VALIDATION TOOL -- not a production importer.
const PROJECT = "FP-PROVISIONING-01";
type AcceptanceProject = "FP-PROVISIONING-01" | "FP-PROVISIONING-02";
const HASHES = Object.freeze({
  prepared: "1de50265fe321ddf2e068edaf12120231b9fdb5a6a6655b50a3d3525c78f51c2",
  manifest: "6d740afee10071ff790f848ad6d0ce34e00639491134059ec56b5f3e3271da5d",
  corpus: "a2dd8e57b358cf0a720441fb4174dacf67e799be67bf4660cda051324654682e",
});
const EXPECTED_COUNTS = Object.freeze({
  passage: 117, textual_witness_ref: 117, vocabulary_snapshot: 1,
  fingerprint_artifact: 117, fingerprint_revision: 117, fingerprint_step: 485,
  concept_resolution: 2425, concept_resolution_alternative: 0, concept_proposal: 0, review_decision: 0,
});
function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
function check(condition: boolean, code: string, message: string): asserts condition {
  if (!condition) failFingerprintImport(code, message);
}
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function json(bytes: Uint8Array): unknown {
  try { return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); }
  catch (error) { failFingerprintImport("INPUT_JSON_INVALID", String(error)); }
}
function scalar(db: Database, sql: string): number {
  const value = db.exec(sql)[0]?.values[0]?.[0];
  check(typeof value === "number", "PERSISTED_SEMANTIC_MISMATCH", `Expected numeric query result: ${sql}`);
  return value;
}
function counts(db: Database): Record<string, number> {
  return Object.fromEntries(Object.keys(EXPECTED_COUNTS).map((table) => [table, scalar(db, `SELECT count(*) FROM ${table}`)]));
}
function businessState(db: Database): unknown {
  return Object.fromEntries(Object.keys(EXPECTED_COUNTS).map((table) =>
    [table, (db.exec(`SELECT * FROM ${table}`)[0]?.values ?? []).map((row) => canonicalFingerprintJson(row)).sort()]));
}
function assertEqual(a: unknown, b: unknown, code: string): void {
  check(canonicalFingerprintJson(a) === canonicalFingerprintJson(b), code, "Complete canonical semantic comparison failed.");
}

export async function assertDisposableFingerprintPath(
  root: string, target: string, project: AcceptanceProject = PROJECT,
): Promise<void> {
  check(project === PROJECT || project === "FP-PROVISIONING-02",
    "DISPOSABLE_PATH_REJECTED", "Unsupported disposable acceptance project.");
  const allowed = outputPaths(root, project).database;
  check(!target.split(/[\\/]/u).includes("..") && resolve(target) === allowed,
    "DISPOSABLE_PATH_REJECTED", "Only the named disposable acceptance database is permitted.");
  const rootInfo = await lstat(root);
  check(rootInfo.isDirectory() && !rootInfo.isSymbolicLink() && relative(resolve(root), await realpath(root)) === "",
    "DISPOSABLE_PATH_REJECTED", "The repository root must not redirect through a link.");
  const parts = relative(root, dirname(allowed)).split(sep);
  let directory = root;
  for (const part of parts) {
    directory = join(directory, part);
    try {
      const info = await lstat(directory);
      check(info.isDirectory() && !info.isSymbolicLink(), "DISPOSABLE_PATH_REJECTED", "Output ancestors must be real directories, not links.");
    } catch (error) {
      if (record(error) && error.code === "ENOENT") continue;
      throw error;
    }
  }
}
async function absent(path: string): Promise<void> {
  try {
    await lstat(path);
  } catch (error) {
    if (record(error) && error.code === "ENOENT") return;
    throw error;
  }
  failFingerprintImport("DATABASE_FILE_ALREADY_EXISTS", `Exclusive-create acceptance output already exists: ${path}`);
}

function outputPaths(root: string, project: AcceptanceProject = PROJECT) {
  const directory = join(root, "local-output", "fingerprint-provisioning", project.toLowerCase(), "sqlite-validation");
  return {
    directory, database: join(directory, `${project}-BRM-IMPORT-TEST.sqlite`),
    summary: join(directory, `${project}-BRM-SQLITE-IMPORT-SUMMARY-V1.txt`),
    report: join(directory, `${project}-BRM-SQLITE-IMPORT-VALIDATION-V1.json`),
  };
}

export async function publishFingerprintAcceptanceOutputs(
  root: string, databaseBytes: Uint8Array, report: Record<string, unknown>, project: AcceptanceProject = PROJECT,
): Promise<void> {
  const bytes = new Uint8Array(databaseBytes);
  check(report.SQLITE_IMPORT_ACCEPTANCE === "PASS", "ACCEPTANCE_NOT_PASS", "Only a completed PASS result may be published.");
  check(report.databaseSha256 === hash(bytes), "DATABASE_HASH_MISMATCH", "Acceptance database hash differs from its report.");
  const paths = outputPaths(root, project);
  // Publish the PASS marker last; hard links exclusively create targets without replacing existing files.
  const outputs = [
    { path: paths.database, bytes },
    { path: paths.summary, bytes: new TextEncoder().encode(Object.entries(report).map(([key, value]) =>
      `${key}: ${typeof value === "object" ? canonicalFingerprintJson(value) : String(value)}`).join("\n") + "\n") },
    { path: paths.report, bytes: new TextEncoder().encode(deterministicJson(report)) },
  ];
  await assertDisposableFingerprintPath(root, paths.database, project);
  for (const output of outputs) await absent(output.path);
  await mkdir(paths.directory, { recursive: true });
  await assertDisposableFingerprintPath(root, paths.database, project);
  const temporary = await mkdtemp(join(paths.directory, ".fingerprint-import-"));
  const published: string[] = [];
  try {
    const staged = [];
    for (const [index, output] of outputs.entries()) {
      const path = join(temporary, String(index));
      await writeFile(path, output.bytes, { flag: "wx" });
      check(hash(await readFile(path)) === hash(output.bytes), "OUTPUT_BYTES_MISMATCH", "Temporary acceptance output differs.");
      staged.push(path);
    }
    await assertDisposableFingerprintPath(root, paths.database, project);
    for (const output of outputs) await absent(output.path);
    for (const [index, output] of outputs.entries()) {
      await link(staged[index]!, output.path);
      published.push(output.path);
    }
    for (const output of outputs) {
      check(hash(await readFile(output.path)) === hash(output.bytes), "OUTPUT_BYTES_MISMATCH", "Published acceptance output differs.");
    }
    const savedReport = json(await readFile(paths.report));
    check(record(savedReport) && savedReport.SQLITE_IMPORT_ACCEPTANCE === "PASS" &&
      savedReport.databaseSha256 === hash(await readFile(paths.database)),
    "DATABASE_HASH_MISMATCH", "Published database/report verification failed.");
    await rm(temporary, { recursive: true });
  } catch (error) {
    const cleanupErrors: unknown[] = [];
    for (const path of published.reverse()) {
      try { await unlink(path); } catch (cleanupError) { cleanupErrors.push(cleanupError); }
    }
    try { await rm(temporary, { recursive: true, force: true }); }
    catch (cleanupError) { cleanupErrors.push(cleanupError); }
    if (cleanupErrors.length) throw new AggregateError([error, ...cleanupErrors], "Acceptance publication and cleanup failed.");
    throw error;
  }
}

async function loadInputs(root: string) {
  const inputDirectory = join(root, "local-input", "fingerprint-provisioning", "fp-provisioning-01");
  const preparedDirectory = join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-01", "prepared");
  const preparedBytes = await readFile(join(preparedDirectory, `${PROJECT}-BRM-PREPARED-IMPORT-V1.json`));
  const manifestBytes = await readFile(join(inputDirectory, `${PROJECT}-SOURCE-SELECTION.json`));
  check(hash(preparedBytes) === HASHES.prepared, "PREPARED_PACKAGE_HASH_MISMATCH", "Frozen Prepared bytes changed.");
  check(hash(manifestBytes) === HASHES.manifest, "MANIFEST_HASH_MISMATCH", "Frozen manifest bytes changed.");
  const manifestResult = readSourceSelectionManifest(manifestBytes);
  if (!manifestResult.manifest) throw new PreparedFingerprintImportError(manifestResult.diagnostics);
  const manifest = manifestResult.manifest;
  const sources = [];
  for (const source of manifest.sources) {
    const bytes = await readFile(join(inputDirectory, source.path));
    check(hash(bytes) === source.sha256, "SOURCE_HASH_MISMATCH", source.sourceId);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    sources.push({ sourceId: source.sourceId, fileName: source.path.split(/[\\/]/u).at(-1)!,
      fileSha256: hash(bytes), byteLength: bytes.byteLength, lineCount: text.replace(/\r\n?/gu, "\n").split("\n").length });
  }
  const witness = manifest.scriptureWitness;
  const corpusBytes = await readFile(join(inputDirectory, witness.corpusPath));
  check(hash(corpusBytes) === HASHES.corpus, "CORPUS_HASH_MISMATCH", "Supplied three-book corpus bytes changed.");
  const scripture = await buildScriptureChapterIndex({
    corpusBytes,
    sha256Record: await readFile(join(inputDirectory, witness.sha256RecordPath), "utf8"),
    validationEvidence: await readFile(join(inputDirectory, witness.validationPath), "utf8"),
  }, witness, hash);
  if (scripture.diagnostics.length) throw new PreparedFingerprintImportError(scripture.diagnostics);
  assertEqual(scripture.emptyVerses, [
    { bookCode: "Gen", chapter: 24, verse: 30 }, { bookCode: "Exod", chapter: 38, verse: 15 },
    { bookCode: "Lev", chapter: 3, verse: 15 },
  ], "PREPARED_INPUT_IDENTITY_MISMATCH");
  const prepared = json(preparedBytes);
  const validation = json(await readFile(join(preparedDirectory, `${PROJECT}-BRM-PARSER-VALIDATION-V1.json`)));
  const preservation = json(await readFile(join(preparedDirectory, `${PROJECT}-BRM-SOURCE-PRESERVATION-V1.json`)));
  const summary = await readFile(join(preparedDirectory, `${PROJECT}-BRM-IMPORT-SUMMARY-V1.txt`), "utf8");
  check(record(prepared) && record(validation) && record(validation.summary) &&
    record(preservation) && record(prepared.validation), "PREPARED_INPUT_IDENTITY_MISMATCH", "Invalid preparation reports.");
  check(prepared.status === "VALID" && validation.status === "VALID" &&
    Array.isArray(validation.errors) && validation.errors.length === 0 &&
    Array.isArray(validation.warnings) && validation.warnings.length === 3 &&
    validation.warnings.every((entry) => record(entry) && entry.code === "EMPTY_SCRIPTURE_TEXT") &&
    summary.includes("database writes performed: 0"), "PREPARED_INPUT_IDENTITY_MISMATCH", "Preparation status/warnings changed.");
  for (const [field, expected] of Object.entries({
    selectedChapters: 117, uniqueChapters: 117, missingChapters: 0, duplicateChapters: 0, duplicateSelections: 0,
    invalidStatuses: 0, invalidStepSequences: 0, missingRequiredFields: 0, duplicateRequiredFields: 0,
    invalidSourceRanges: 0, coverageGaps: 0, coverageOverlaps: 0, sourceHashMismatches: 0,
    preparedPackageErrors: 0, parserWarnings: 3, databaseWritesPerformed: 0,
  })) check(validation.summary[field] === expected, "PREPARED_INPUT_IDENTITY_MISMATCH", field);
  assertEqual(prepared.validation, { errors: validation.errors, warnings: validation.warnings }, "PREPARED_INPUT_IDENTITY_MISMATCH");
  assertEqual(prepared.sourceFiles, preservation.sources, "PREPARED_INPUT_IDENTITY_MISMATCH");
  const projection = await projectPreparedFingerprintImport({
    preparedBytes, manifestBytes, evidence: { preparedPackageSha256: HASHES.prepared,
      sourceSelectionManifestSha256: HASHES.manifest, corpusSha256: HASHES.corpus, sources, scripture },
    sha256: hash, clock: () => new Date().toISOString(),
  });
  return { projection, warnings: validation.warnings };
}

async function loadedRevisions(repository: SqliteFingerprintRepository, originals: readonly StoredFingerprintRevision[]) {
  const loaded: StoredFingerprintRevision[] = [];
  for (const original of originals) {
    const value = await repository.loadRevision(original.revision.revisionId);
    check(value !== null, "REOPEN_SEMANTIC_MISMATCH", "A reopened revision is missing.");
    loaded.push(value);
  }
  return loaded;
}
function assertProjection(drafts: readonly FingerprintRevisionDraft[], stored: readonly StoredFingerprintRevision[]) {
  for (const { revision } of stored) {
    assertEqual({ snapshotCode: revision.vocabulary.snapshotCode, snapshotVersion: revision.vocabulary.snapshotVersion,
      status: revision.vocabulary.status, definition: revision.vocabulary.definition }, BRM_IMPORT_VOCABULARY, "VOCABULARY_POLICY_MISSING");
    for (const step of revision.steps) {
      const extension = step.extension;
      check(record(extension) && record(extension.brmPreparedImport), "PRESSURE_POLICY_MISSING", "Step pressure envelope missing.");
      assertEqual(extension.brmPreparedImport.pressureAssessment, BRM_IMPORT_PRESSURE, "PRESSURE_POLICY_MISSING");
    }
  }
  check(comparePreparedFingerprintSemantics(drafts, stored), "PERSISTED_SEMANTIC_MISMATCH", "Prepared/native/provenance semantics differ.");
}
function assertDatabase(db: Database): void {
  check(scalar(db, "PRAGMA application_id") === 0x42524650, "SCHEMA_APPLICATION_ID_MISMATCH", "Wrong application_id.");
  check(scalar(db, "PRAGMA user_version") === 2, "SCHEMA_USER_VERSION_MISMATCH", "Wrong user_version.");
  assertEqual(counts(db), EXPECTED_COUNTS, "PERSISTED_SEMANTIC_MISMATCH");
  check(db.exec("PRAGMA foreign_key_check").length === 0, "PERSISTED_SEMANTIC_MISMATCH", "Broken relationships.");
  for (const query of [
    "SELECT count(*) FROM fingerprint_revision WHERE revision_number <> 1 OR parent_revision_id IS NOT NULL OR supersedes_revision_id IS NOT NULL",
    "SELECT count(*) FROM concept_resolution WHERE resolution_outcome <> 'UNRESOLVED_OBSERVATION' OR selected_concept_code IS NOT NULL",
    "SELECT count(*) FROM fingerprint_step WHERE multi_action_pressure <> 0 OR multi_participant_pressure <> 0 OR granularity_pressure <> 0",
    "SELECT count(*) FROM fingerprint_revision WHERE generation_status <> 'COMPLETED' OR usability_judgment IS NOT NULL",
    "SELECT count(*) FROM (SELECT step_id FROM concept_resolution GROUP BY step_id HAVING count(*) <> 5)",
    "SELECT count(*) FROM concept_resolution WHERE field_code = 'SEMANTIC_RELATION'",
  ]) check(scalar(db, query) === 0, "PERSISTED_SEMANTIC_MISMATCH", query);
  check(scalar(db, "SELECT count(*) FROM (SELECT work_code, language_code, source_version, content_hash FROM textual_witness_ref GROUP BY work_code, language_code, source_version, content_hash)") === 1,
    "PERSISTED_SEMANTIC_MISMATCH", "Expected one logical Work/language/corpus tuple, referenced by 117 Passages.");
}

export async function validateFingerprintSqliteImport(root: string) {
  const { database: databasePath, report: reportPath, summary: summaryPath } = outputPaths(root);
  await assertDisposableFingerprintPath(root, databasePath);
  for (const path of [databasePath, reportPath, summaryPath]) await absent(path);
  const { projection, warnings } = await loadInputs(root);
  const runtime = await initializeSqlJs(new Uint8Array(await readFile(join(root, "node_modules", "sql.js", "dist", "sql-wasm.wasm"))));
  const inspect = <T>(bytes: Uint8Array, action: (db: Database) => T): T => {
    const db = new runtime.Database(bytes);
    try { return action(db); } finally { db.close(); }
  };
  const repositories: SqliteFingerprintRepository[] = [];
  const open = async (databaseBytes?: Uint8Array, code = "DATABASE_REOPEN_FAILED") => {
    try {
      const repository = await SqliteFingerprintRepository.open({ databaseBytes });
      repositories.push(repository);
      return repository;
    } catch (error) {
      failFingerprintImport(code, String(error));
    }
  };
  try {
    const repository = await open();
    const emptyBytes = await repository.exportDatabase();
    const emptyState = inspect(emptyBytes, businessState);
    const rollbackBytes = inspect(emptyBytes, (db) => {
      db.run(`CREATE TRIGGER acceptance_chapter_39 BEFORE INSERT ON fingerprint_step
        WHEN NEW.revision_id IN (
          SELECT r.revision_id FROM fingerprint_revision r
          JOIN fingerprint_artifact a ON a.artifact_id = r.artifact_id
          JOIN passage p ON p.passage_id = a.passage_id
          WHERE p.book_code = 'Gen' AND p.start_chapter = 39)
        BEGIN SELECT CASE WHEN (SELECT count(*) FROM fingerprint_revision) = 39
          THEN RAISE(ABORT, 'CHAPTER_39_REAL_SQL_FAILURE_AFTER_38_CHAPTERS')
          ELSE RAISE(ABORT, 'WRONG_FAILURE_POSITION') END; END;`);
      return db.export();
    });
    const rollbackRepository = await open(rollbackBytes);
    let injectedFailure = false;
    try {
      await rollbackRepository.appendInitialRevisionsAtomically(projection.drafts);
    } catch (error) {
      check(error instanceof Error && error.message.includes("BATCH_TRANSACTION_FAILED") &&
        error.cause instanceof Error && error.cause.cause instanceof Error &&
        error.cause.cause.message === "CHAPTER_39_REAL_SQL_FAILURE_AFTER_38_CHAPTERS",
      "ROLLBACK_PROBE_FAILED", `Unexpected failure: ${String(error)}`);
      injectedFailure = true;
    }
    check(injectedFailure, "ROLLBACK_PROBE_FAILED", "Chapter 39 SQL trigger did not abort.");
    assertEqual(inspect(await rollbackRepository.exportDatabase(), businessState), emptyState, "ROLLBACK_PROBE_FAILED");
    await rollbackRepository.dispose();

    const result = await repository.appendInitialRevisionsAtomically(projection.drafts);
    check(result.status === "APPENDED", "BATCH_TRANSACTION_FAILED", "Fresh import did not append.");
    const originals = await loadedRevisions(repository, result.revisions);
    assertProjection(projection.drafts, originals);
    const bytes = await repository.exportDatabase();
    inspect(bytes, assertDatabase);
    const originalState = inspect(bytes, businessState);
    const conflict = await repository.appendInitialRevisionsAtomically(projection.drafts);
    check(conflict.status === "TARGET_HISTORY_EXISTS" &&
      classifyPreparedFingerprintConflict(projection.drafts, conflict.existing) === "ALREADY_IMPORTED",
    "IDEMPOTENCY_PROBE_FAILED", "Identical import was not rejected.");
    assertEqual(inspect(await repository.exportDatabase(), businessState), originalState, "IDEMPOTENCY_PROBE_FAILED");
    const changed = projection.drafts.map((draft, index) => index === 0 ? { ...draft, generatorIdentity: "CORRECTED_IMPORT_PROBE" } : draft);
    const corrected = await repository.appendInitialRevisionsAtomically(changed);
    check(corrected.status === "TARGET_HISTORY_EXISTS" &&
      classifyPreparedFingerprintConflict(changed, corrected.existing) === "CORRECTED_IMPORT_REQUIRES_AUTHORIZATION",
    "IDEMPOTENCY_PROBE_FAILED", "Corrected import was not rejected.");
    assertEqual(inspect(await repository.exportDatabase(), businessState), originalState, "IDEMPOTENCY_PROBE_FAILED");
    const partialRepository = await open(emptyBytes);
    await partialRepository.appendInitialRevisionsAtomically(projection.drafts.slice(0, 10));
    const partialBefore = inspect(await partialRepository.exportDatabase(), businessState);
    const partial = await partialRepository.appendInitialRevisionsAtomically(projection.drafts);
    check(partial.status === "TARGET_HISTORY_EXISTS" &&
      classifyPreparedFingerprintConflict(projection.drafts, partial.existing) === "PARTIAL_TARGET_HISTORY_CONFLICT",
    "IDEMPOTENCY_PROBE_FAILED", "Partial history was not rejected.");
    assertEqual(inspect(await partialRepository.exportDatabase(), businessState), partialBefore, "IDEMPOTENCY_PROBE_FAILED");
    await partialRepository.dispose();

    await repository.dispose();
    const savedBytes = bytes;
    const reopened = await open(savedBytes);
    assertEqual(await loadedRevisions(reopened, originals), originals, "REOPEN_SEMANTIC_MISMATCH");
    const reopenedBytes = await reopened.exportDatabase();
    assertEqual(inspect(reopenedBytes, businessState), originalState, "REOPEN_SEMANTIC_MISMATCH");
    inspect(reopenedBytes, assertDatabase);
    await reopened.dispose();
    const reexported = await open(reopenedBytes, "EXPORT_REOPEN_SEMANTIC_MISMATCH");
    assertEqual(await loadedRevisions(reexported, originals), originals, "EXPORT_REOPEN_SEMANTIC_MISMATCH");
    const finalBytes = await reexported.exportDatabase();
    assertEqual(inspect(finalBytes, businessState), originalState, "EXPORT_REOPEN_SEMANTIC_MISMATCH");
    inspect(finalBytes, assertDatabase);
    await reexported.dispose();
    const report = {
      tool: "ACCEPTANCE VALIDATION TOOL; NOT PRODUCTION IMPORTER",
      SQLITE_IMPORT_ACCEPTANCE: "PASS", project: PROJECT,
      mappingContractVersion: BRM_IMPORT_MAPPING, importIdentity: projection.importIdentity,
      preparedPackageSha256: HASHES.prepared, manifestSha256: HASHES.manifest, corpusSha256: HASHES.corpus,
      importTimestamp: projection.drafts[0]!.createdAt, databasePath, databaseSha256: hash(savedBytes),
      chaptersProjected: 117, stepsProjected: 485, unresolvedResolutionsProjected: 2425,
      persistedCounts: inspect(savedBytes, counts), logicalWitnessMetadataTuples: 1,
      pressurePolicy: "FALSE_STORAGE_ENCODING_WITH_NOT_ASSESSED_PROVENANCE",
      pressureDimensions: Object.keys(BRM_IMPORT_PRESSURE.dimensions), pressureNotAssessedSteps: 485,
      warnings, sourceArchivePolicy: "EXTERNAL_HASH_BOUND_EVIDENCE_BUNDLE",
      transactionResult: "ONE_ATOMIC_BATCH_COMMITTED", chapter39Rollback: "PASS",
      identicalReimport: "ALREADY_IMPORTED", partialHistory: "PARTIAL_TARGET_HISTORY_CONFLICT",
      correctedReimport: "CORRECTED_IMPORT_REQUIRES_AUTHORIZATION", conflictBusinessWrites: 0,
      preExportSemanticEquality: "PASS", fileReopenSemanticEquality: "PASS", reexportReopenSemanticEquality: "PASS",
      productionDatabaseWrites: 0, indexedDbWrites: 0, cloudDatabaseWrites: 0,
    };
    await publishFingerprintAcceptanceOutputs(root, savedBytes, report);
    console.log(deterministicJson(report));
    return report;
  } finally {
    await Promise.all(repositories.map((repository) => repository.dispose()));
  }
}

// The one-shot runner owns compilation only; all acceptance gates remain here.
export async function runFingerprintSqliteImportCli(
  root: string, arguments_: readonly string[] = process.argv.slice(2),
): Promise<void> {
  try {
    check(arguments_.every((argument) => argument === "--fresh"),
      "DISPOSABLE_PATH_REJECTED", "No database/output path override is supported. Existing outputs are never removed.");
    await validateFingerprintSqliteImport(root);
  } catch (error) {
    console.error(deterministicJson({ SQLITE_IMPORT_ACCEPTANCE: "FAIL",
      diagnostics: error instanceof PreparedFingerprintImportError ? error.diagnostics : [{
        code: error instanceof Error && "code" in error && error.code === "EEXIST"
          ? "DATABASE_FILE_ALREADY_EXISTS" : "ACCEPTANCE_EXECUTION_FAILED",
        message: String(error),
      }], productionDatabaseWrites: 0, indexedDbWrites: 0, cloudDatabaseWrites: 0 }));
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await runFingerprintSqliteImportCli(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
}
