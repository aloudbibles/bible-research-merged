/// <reference types="node" />
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Database, SqlJsStatic } from "sql.js";
import {
  importFingerprintPreparedPackages, selectFingerprintImportProjects,
  type FingerprintImportProject, type FingerprintPackageInput,
} from "../src/application/fingerprint/importFingerprintPreparedPackages.js";
import { canonicalFingerprintJson } from "../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { failFingerprintImport } from "../src/core/fingerprint/import/projectPreparedFingerprintImport.js";
import { initializeSqlJs } from "../src/platform/sqlite/initializeSqlJs.js";
import { FINGERPRINT_SCHEMA_VERSION, SqliteFingerprintRepository } from "../src/platform/sqlite/SqliteFingerprintRepository.js";
import {
  installFingerprintDatabase, readFingerprintTarget, requireUnchangedFingerprintTarget,
  validateFingerprintDatabasePath,
} from "./fingerprint/fingerprintDatabaseFile.js";
import {
  fingerprintInputHash, loadFp01ProjectionInput, loadFp02ProjectionInput, loadGrokProjectionInput,
} from "./fingerprint/preparedPackageInputs.js";
import { CuvsLegacySqliteEvidence } from "./scripture/CuvsLegacySqliteEvidence.js";

export interface FingerprintSqliteImportOptions {
  readonly root: string;
  readonly evidenceDirectory: string;
  readonly database: string;
  readonly projects: readonly string[];
  readonly execute?: boolean;
}
const TABLES = [
  "fingerprint_artifact", "fingerprint_revision", "fingerprint_step", "concept_resolution",
  "concept_resolution_alternative", "concept_proposal", "review_decision",
] as const;
function check(condition: boolean, code: string, message: string): asserts condition {
  if (!condition) failFingerprintImport(code, message);
}
function equal(actual: unknown, expected: unknown): void {
  check(canonicalFingerprintJson(actual) === canonicalFingerprintJson(expected),
    "DATABASE_SEMANTIC_MISMATCH", "Complete database semantic comparison failed.");
}
function scalar(database: Database, sql: string): number {
  const value = database.exec(sql)[0]?.values[0]?.[0];
  check(typeof value === "number", "DATABASE_INVALID", "Expected numeric SQLite metadata.");
  return value;
}
function inspect(runtime: SqlJsStatic, bytes: Uint8Array) {
  check(Buffer.from(bytes.subarray(0, 16)).equals(Buffer.from("SQLite format 3\0", "ascii")),
    "DATABASE_INVALID", "Existing target is not a SQLite database.");
  const database = new runtime.Database(bytes);
  try {
    check(scalar(database, "PRAGMA application_id") === 0x42524650,
      "SCHEMA_APPLICATION_ID_MISMATCH", "Existing target is not a Fingerprint database.");
    check(scalar(database, "PRAGMA user_version") === FINGERPRINT_SCHEMA_VERSION,
      "SCHEMA_USER_VERSION_MISMATCH", "Only compatible schema version 2 is supported; no migration.");
    equal(database.exec("PRAGMA foreign_key_check"), []);
    equal(database.exec("PRAGMA quick_check")[0]?.values, [["ok"]]);
    const schema = database.exec("SELECT type, name, tbl_name, sql FROM sqlite_master WHERE name NOT LIKE 'sqlite_%' ORDER BY type, name")[0]?.values ?? [];
    const names = database.exec("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name")[0]?.values ?? [];
    const tables: Record<string, readonly string[]> = {};
    for (const [name] of names) {
      check(typeof name === "string", "DATABASE_INVALID", "Invalid SQLite table metadata.");
      const quoted = `"${name.replace(/"/gu, '""')}"`;
      tables[name] = (database.exec(`SELECT * FROM ${quoted}`)[0]?.values ?? []).map((row) =>
        fingerprintInputHash(new TextEncoder().encode(canonicalFingerprintJson(row)))).sort();
    }
    const counts = Object.fromEntries(TABLES.map((table) => [table, scalar(database, `SELECT count(*) FROM ${table}`)]));
    const revisionIds = (database.exec("SELECT revision_id FROM fingerprint_revision ORDER BY revision_id")[0]?.values ?? [])
      .map(([id]) => {
        check(typeof id === "string", "DATABASE_INVALID", "Invalid Revision identity.");
        return id;
      });
    return { schema, tables, counts, revisionIds,
      initialRevisionCount: scalar(database, "SELECT count(*) FROM fingerprint_revision WHERE revision_number = 1") };
  } finally { database.close(); }
}

export function parseFingerprintImportArguments(arguments_: readonly string[]) {
  let database: string | undefined;
  let mode: "--execute" | "--dry-run" | undefined;
  const projects: string[] = [];
  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--execute" || argument === "--dry-run") {
      check(mode === undefined, "ARGUMENT_INVALID", "Choose at most one --execute or --dry-run flag.");
      mode = argument;
    } else if (argument === "--database" || argument === "--project") {
      const value = arguments_[++index];
      check(value !== undefined && value.trim().length > 0 && !value.startsWith("--"),
        "ARGUMENT_INVALID", `${argument} requires a value.`);
      if (argument === "--database") {
        check(database === undefined, "ARGUMENT_INVALID", "--database may appear only once.");
        database = value;
      } else projects.push(value);
    } else failFingerprintImport("ARGUMENT_INVALID", "Unknown importer argument.");
  }
  check(database !== undefined, "ARGUMENT_INVALID", "--database is required.");
  return { database, projects: selectFingerprintImportProjects(projects), execute: mode === "--execute" };
}

export async function importFingerprintSqlite(
  options: FingerprintSqliteImportOptions,
  loadPackage: (project: FingerprintImportProject) => Promise<FingerprintPackageInput> = async (project) =>
    project === "fp01" ? (await loadFp01ProjectionInput(options.root)).input :
      project === "fp02" ?
        (await loadFp02ProjectionInput(options.root, () => CuvsLegacySqliteEvidence.open(options.evidenceDirectory))).input :
        (await loadGrokProjectionInput(options.root, project,
          () => CuvsLegacySqliteEvidence.open(options.evidenceDirectory))).input,
) {
  const projects = selectFingerprintImportProjects(options.projects);
  const path = await validateFingerprintDatabasePath(options, options.database);
  const original = await readFingerprintTarget(options, path);
  const wasmBinary = new Uint8Array(await readFile(join(options.root, "node_modules", "sql.js", "dist", "sql-wasm.wasm")));
  const runtime = await initializeSqlJs(wasmBinary);
  // Reject existing empty/foreign SQLite before open() could initialize a schema.
  if (original) inspect(runtime, original.bytes);
  const repository = await SqliteFingerprintRepository.open({ databaseBytes: original?.bytes, wasmBinary });
  let imported;
  let finalBytes: Uint8Array;
  let before;
  try {
    before = inspect(runtime, await repository.exportDatabase());
    for (const id of before.revisionIds) {
      check(await repository.loadRevision(id) !== null, "DATABASE_INVALID", "Existing Revision is missing.");
      await repository.listReviewDecisions(id);
    }
    imported = await importFingerprintPreparedPackages(projects, loadPackage, repository);
    finalBytes = imported.packages.some((entry) => entry.result === "APPENDED")
      ? await repository.exportDatabase() : original?.bytes ?? await repository.exportDatabase();
  } finally { await repository.dispose(); }
  const after = inspect(runtime, finalBytes);
  equal(after.schema, before.schema);
  for (const [table, rows] of Object.entries(before.tables)) {
    const retained = new Set(after.tables[table]);
    check(rows.every((row) => retained.has(row)), "EXISTING_DATA_CHANGED", "Existing database rows were not preserved.");
  }
  const appended = imported.packages.filter((entry) => entry.result === "APPENDED");
  for (const [table, delta] of [
    ["fingerprint_revision", appended.reduce((sum, entry) => sum + entry.initialRevisions, 0)],
    ["fingerprint_step", appended.reduce((sum, entry) => sum + entry.steps, 0)],
    ["concept_resolution", appended.reduce((sum, entry) => sum + entry.resolutions, 0)],
    ["concept_resolution_alternative", 0], ["concept_proposal", 0], ["review_decision", 0],
  ] as const) equal(after.counts[table], before.counts[table]! + delta);
  const verify = async (bytes: Uint8Array) => {
    equal(inspect(runtime, bytes), after);
    const reopened = await SqliteFingerprintRepository.open({ databaseBytes: bytes, wasmBinary });
    try {
      for (const stored of imported.revisions) {
        equal(await reopened.loadRevision(stored.revision.revisionId), stored);
      }
    } finally { await reopened.dispose(); }
  };
  await verify(finalBytes);
  await requireUnchangedFingerprintTarget(options, path, original);
  let backupPath: string | null = null;
  const write = options.execute === true && appended.length > 0;
  if (write) ({ backupPath } = await installFingerprintDatabase(options, path, original, finalBytes, verify));
  return {
    status: "PASS", targetAbsolutePath: path, targetExisted: original !== null,
    originalTargetSha256: original?.sha256 ?? null, finalProjectedSha256: fingerprintInputHash(finalBytes),
    dryRun: options.execute !== true, selectedProjects: projects, packages: imported.packages,
    selectedProjectionCounts: imported.projectedCounts,
    totalArtifactCount: after.counts.fingerprint_artifact,
    totalInitialRevisionCount: after.initialRevisionCount,
    totalStepCount: after.counts.fingerprint_step, totalResolutionCount: after.counts.concept_resolution,
    databaseCreated: write && original === null, databaseReplaced: write && original !== null, backupPath,
    reopenVerification: { inMemory: "PASS", installed: write ? "PASS" : "NOT_PERFORMED" },
    productionWritePerformed: write,
  };
}

export async function runFingerprintProductionImportCli(
  root: string, arguments_: readonly string[] = process.argv.slice(2),
): Promise<void> {
  try {
    const options = { ...parseFingerprintImportArguments(arguments_), root,
      evidenceDirectory: process.env.BRM_CUVS_EVIDENCE_DIRECTORY ?? "" };
    const path = await validateFingerprintDatabasePath(options, options.database);
    console.error(JSON.stringify({ event: "FINGERPRINT_IMPORT_TARGET", targetAbsolutePath: path,
      dryRun: !options.execute, selectedProjects: options.projects }));
    console.log(JSON.stringify(await importFingerprintSqlite(options), null, 2));
  } catch (error) {
    const messages = (value: unknown): string[] => value instanceof AggregateError
      ? [value.message, ...value.errors.flatMap(messages)] : [value instanceof Error ? value.message : String(value)];
    console.error(JSON.stringify({ status: "FAIL", errors: messages(error) }));
    process.exitCode = 1;
  }
}
