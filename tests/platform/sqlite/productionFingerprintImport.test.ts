import * as files from "node:fs/promises";
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { SqlJsStatic } from "sql.js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { importFingerprintSqlite, parseFingerprintImportArguments } from "../../../scripts/import-fingerprint-sqlite";
import {
  installFingerprintDatabase, readFingerprintTarget, validateFingerprintDatabasePath,
} from "../../../scripts/fingerprint/fingerprintDatabaseFile";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository";
import { projectPreparedFingerprintImport } from "../../../src/core/fingerprint/import/projectPreparedFingerprintImport";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure";
import { importerFixture } from "../../application/fingerprint/importFixture";
import { fingerprintFixture, REVIEW_FIXTURE } from "./fingerprintFixture";

vi.mock("node:fs/promises", async (original) => ({ ...await original<typeof import("node:fs/promises")>() }));
let fixture: Awaited<ReturnType<typeof importerFixture>>;
let fp01: Awaited<ReturnType<typeof projectPreparedFingerprintImport>>;
let fp02: Awaited<ReturnType<typeof projectPreparedFingerprintImport>>;
let runtime: SqlJsStatic;
let empty: Uint8Array;
const directories: string[] = [];
const root = process.cwd();
const policy = { root, evidenceDirectory: process.env.BRM_CUVS_EVIDENCE_DIRECTORY ?? join(tmpdir(), "brm-protected-evidence") };
beforeAll(async () => {
  runtime = await initializeSqlJs(new Uint8Array(await readFile(join(root, "node_modules", "sql.js", "dist", "sql-wasm.wasm"))));
  fixture = await importerFixture();
  fp01 = await projectPreparedFingerprintImport(fixture.fp01);
  fp02 = await projectPreparedFingerprintImport(fixture.fp02);
  const repository = await SqliteFingerprintRepository.open();
  try { empty = await repository.exportDatabase(); } finally { await repository.dispose(); }
});
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});
async function temporary() {
  const directory = await mkdtemp(join(tmpdir(), "brm-production-import-test-"));
  directories.push(directory);
  return directory;
}
async function target(bytes?: Uint8Array) {
  const directory = await temporary();
  const database = join(directory, "fingerprints.sqlite");
  if (bytes) await writeFile(database, bytes, { flag: "wx" });
  return { directory, database };
}
async function seed(projects: readonly ("fp01" | "fp02")[], modify?: "partial" | "corrected") {
  const repository = await SqliteFingerprintRepository.open();
  try {
    for (const project of projects) {
      let drafts = (project === "fp01" ? fp01 : fp02).drafts;
      if (modify === "partial") drafts = drafts.slice(0, 1);
      if (modify === "corrected") drafts = [{ ...drafts[0]!, generatorIdentity: "CORRECTED_TEST_ONLY" }];
      await repository.appendInitialRevisionsAtomically(drafts);
    }
    return await repository.exportDatabase();
  } finally { await repository.dispose(); }
}
function run(database: string, projects = ["fp01", "fp02"], execute = true) {
  expect(directories.some((directory) => database.startsWith(`${directory}\\`) || database.startsWith(`${directory}/`))).toBe(true);
  return importFingerprintSqlite({ ...policy, database, projects, execute }, fixture.load);
}
function mutate(bytes: Uint8Array, sql: string) {
  const database = new runtime.Database(bytes);
  try { database.run(sql); return database.export(); } finally { database.close(); }
}
function expectSameBytes(actual: Uint8Array, expected: Uint8Array) {
  expect(Buffer.from(actual).equals(Buffer.from(expected))).toBe(true);
}

describe("Production importer arguments and protected targets", () => {
  it("defaults to dry-run and orders explicit selections canonically", () => {
    expect(parseFingerprintImportArguments(["--database", "new.sqlite", "--project", "fp02", "--project", "fp01"]))
      .toEqual({ database: "new.sqlite", projects: ["fp01", "fp02"], execute: false });
    expect(parseFingerprintImportArguments(["--database", "new.sqlite", "--project", "fp01", "--execute"]).execute).toBe(true);
  });
  it.each([
    [], ["--project", "fp01"], ["--database", ""], ["--database", "x"],
    ["--database", "x", "--project", "fp03"], ["--database", "x", "--project", "fp01", "--project", "fp01"],
    ["--database", "x", "--project", "fp01", "--execute", "--dry-run"],
    ["--database", "x", "--database", "y"], ["--database", "x", "--unknown"],
  ].map((args) => ({ args })))("rejects incomplete or ambiguous CLI arguments $args", ({ args }) => {
    expect(() => parseFingerprintImportArguments(args)).toThrow();
  });
  it.each([
    "", " ", "file:///C:/test.sqlite", "https://example.test/test.sqlite", "CUVS.db",
    "FP-PROVISIONING-01-BRM-IMPORT-TEST.sqlite", "FP-PROVISIONING-02-BRM-IMPORT-TEST.sqlite",
    join(root, "local-input", "fingerprint-provisioning", "anything.sqlite"),
    join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-02", "prepared", "target.sqlite"),
    join(root, "local-output", "fingerprint-provisioning", "whole-bible-inventory", "target.sqlite"),
    join(policy.evidenceDirectory, "another.sqlite"),
  ])("rejects protected/invalid target %s", async (path) => {
    await expect(validateFingerprintDatabasePath(policy, path)).rejects.toThrow("DATABASE_PATH_REJECTED");
  });
  it("rejects directories, linked ancestors and SQLite sidecars", async () => {
    const directory = await temporary();
    await expect(validateFingerprintDatabasePath(policy, directory)).rejects.toThrow("DATABASE_PATH_REJECTED");
    const alias = join(await temporary(), "alias");
    await symlink(directory, alias, process.platform === "win32" ? "junction" : "dir");
    await expect(validateFingerprintDatabasePath(policy, join(alias, "x.sqlite"))).rejects.toThrow("DATABASE_PATH_REJECTED");
    const database = join(directory, "x.sqlite");
    await writeFile(`${database}-wal`, "uncheckpointed");
    await expect(validateFingerprintDatabasePath(policy, database)).rejects.toThrow("DATABASE_IN_USE");
  });
  it("rejects a symbolic-link target where file symlinks are supported", async (context) => {
    const { directory, database } = await target(empty);
    const alias = join(directory, "alias.sqlite");
    try { await symlink(database, alias, "file"); }
    catch (error) {
      if (error instanceof Error && "code" in error && error.code === "EPERM") { context.skip(); return; }
      throw error;
    }
    await expect(validateFingerprintDatabasePath(policy, alias)).rejects.toThrow("DATABASE_PATH_REJECTED");
    expectSameBytes(await readFile(database), empty);
  });
});

describe("Production importer isolated-file behavior", () => {
  it.each([
    [["fp01"], 117, 485, 2425], [["fp02"], 70, 499, 2495], [["fp01", "fp02"], 187, 984, 4920],
  ] as const)("creates a verified new target for %j", async (projects, artifacts, steps, resolutions) => {
    const { database, directory } = await target();
    const report = await run(database, [...projects]);
    expect(report).toMatchObject({
      status: "PASS", totalArtifactCount: artifacts, totalInitialRevisionCount: artifacts,
      totalStepCount: steps, totalResolutionCount: resolutions, databaseCreated: true,
      databaseReplaced: false, backupPath: null, reopenVerification: { installed: "PASS" },
    });
    expect(report.packages.every((entry) => entry.result === "APPENDED")).toBe(true);
    const db = new runtime.Database(new Uint8Array(await readFile(database)));
    try {
      expect(db.exec("SELECT count(DISTINCT artifact_key) FROM fingerprint_artifact")[0]!.values).toEqual([[artifacts]]);
      expect(db.exec("SELECT count(*) FROM fingerprint_revision WHERE revision_number <> 1 OR parent_revision_id IS NOT NULL OR supersedes_revision_id IS NOT NULL")[0]!.values).toEqual([[0]]);
      for (const table of ["concept_proposal", "review_decision", "concept_resolution_alternative"]) {
        expect(db.exec(`SELECT count(*) FROM ${table}`)[0]!.values).toEqual([[0]]);
      }
      if (projects.length === 2) {
        const coverage = db.exec("SELECT book_code, start_chapter FROM passage ORDER BY rowid")[0]!.values;
        expect(coverage).toEqual(CANONICAL_BOOKS.slice(0, 5).flatMap((book) =>
          Array.from({ length: book.chapterCount }, (_, index) => [book.osisId, index + 1])));
      }
    } finally { db.close(); }
    expect(await readdir(directory)).toEqual(["fingerprints.sqlite"]);
  }, 120000);

  it("adds FP02 after FP01, retains an exact original backup, and reimports both without any file write", async () => {
    const original = await seed(["fp01"]);
    const { database, directory } = await target(original);
    const report = await run(database);
    expect(report.packages.map((entry) => entry.result)).toEqual(["ALREADY_IMPORTED", "APPENDED"]);
    expect(report.databaseReplaced).toBe(true);
    expect(report.backupPath).not.toBeNull();
    expectSameBytes(await readFile(report.backupPath!), original);
    const before = await readFile(database);
    const names = await readdir(directory);
    const repeated = await run(database);
    expect(repeated.packages.map((entry) => entry.result)).toEqual(["ALREADY_IMPORTED", "ALREADY_IMPORTED"]);
    expect(repeated).toMatchObject({ productionWritePerformed: false, databaseReplaced: false, backupPath: null });
    expectSameBytes(await readFile(database), before);
    expect(await readdir(directory)).toEqual(names);
  }, 120000);

  it.each(["fp01", "fp02"] as const)("rejects partial %s before any append or physical change", async (project) => {
    const original = await seed([project], "partial");
    const { database, directory } = await target(original);
    const append = vi.spyOn(SqliteFingerprintRepository.prototype, "appendInitialRevisionsAtomically");
    await expect(run(database)).rejects.toThrow("PARTIAL_TARGET_HISTORY_CONFLICT");
    expect(append).not.toHaveBeenCalled();
    expectSameBytes(await readFile(database), original);
    expect(await readdir(directory)).toEqual(["fingerprints.sqlite"]);
  }, 60000);

  it.each(["fp01", "fp02"] as const)("rejects corrected %s before any append or physical change", async (project) => {
    const original = await seed([project], "corrected");
    const { database } = await target(original);
    const append = vi.spyOn(SqliteFingerprintRepository.prototype, "appendInitialRevisionsAtomically");
    await expect(run(database)).rejects.toThrow("CORRECTED_IMPORT_REQUIRES_AUTHORIZATION");
    expect(append).not.toHaveBeenCalled();
    expectSameBytes(await readFile(database), original);
  }, 30000);

  it("keeps the physical target unchanged if FP02 append fails after FP01 succeeded in memory", async () => {
    const { database } = await target(empty);
    const original = SqliteFingerprintRepository.prototype.appendInitialRevisionsAtomically;
    vi.spyOn(SqliteFingerprintRepository.prototype, "appendInitialRevisionsAtomically").mockImplementation(function (this: SqliteFingerprintRepository, drafts) {
      if (drafts[0]!.passage.bookCode === "Num") throw new Error("FP02_TEST_FAILURE");
      return original.call(this, drafts);
    });
    await expect(run(database)).rejects.toThrow("FP02_TEST_FAILURE");
    expectSameBytes(await readFile(database), empty);
  }, 30000);

  it.each([
    ["application id", () => mutate(empty, "PRAGMA application_id = 7")],
    ["schema version", () => mutate(empty, "PRAGMA user_version = 1")],
    ["non-SQLite bytes", () => new TextEncoder().encode("not a database")],
    ["empty SQLite", () => { const db = new runtime.Database(); try { return db.export(); } finally { db.close(); } }],
    ["corrupt SQLite", () => empty.slice(0, 200)],
  ])("rejects %s without initializing, migrating or replacing it", async (_name, bytes) => {
    const original = bytes();
    const { database } = await target(original);
    await expect(run(database, ["fp01"])).rejects.toThrow();
    expectSameBytes(await readFile(database), original);
  });

  it("rejects foreign key corruption before projection or any physical change", async () => {
    const original = mutate(await seed(["fp01"], "partial"), "DELETE FROM passage");
    const { database } = await target(original);
    const load = vi.fn(fixture.load);
    await expect(importFingerprintSqlite({ ...policy, database, projects: ["fp01"], execute: true }, load)).rejects.toThrow();
    expect(load).not.toHaveBeenCalled();
    expectSameBytes(await readFile(database), original);
  });

  it("detects concurrent target mutation and preserves the external bytes", async () => {
    const { database } = await target(empty);
    const changed = new TextEncoder().encode("external concurrent mutation");
    await expect(importFingerprintSqlite({ ...policy, database, projects: ["fp01"], execute: true }, async (project) => {
      await writeFile(database, changed);
      return fixture.load(project);
    })).rejects.toThrow("TARGET_CHANGED_CONCURRENTLY");
    expectSameBytes(await readFile(database), changed);
  }, 30000);

  it("dry-runs a missing parent directory and an existing target with zero filesystem writes", async () => {
    const directory = await temporary();
    const missing = join(directory, "not-created", "fingerprints.sqlite");
    const preview = await run(missing, ["fp01"], false);
    expect(preview).toMatchObject({ dryRun: true, productionWritePerformed: false, databaseCreated: false });
    expect(await readdir(directory)).toEqual([]);
    const { database, directory: existingDirectory } = await target(empty);
    const existing = await run(database, ["fp02"], false);
    expect(existing).toMatchObject({ dryRun: true, productionWritePerformed: false, backupPath: null });
    expectSameBytes(await readFile(database), empty);
    expect(await readdir(existingDirectory)).toEqual(["fingerprints.sqlite"]);
  }, 60000);

  it("preserves unrelated existing revisions, Concepts, proposals and reviews", async () => {
    const repository = await SqliteFingerprintRepository.open();
    let original;
    let stored;
    try {
      stored = await repository.appendRevision(fingerprintFixture("production-preservation"));
      await repository.appendReviewDecision(stored.revision.revisionId, REVIEW_FIXTURE);
      original = await repository.exportDatabase();
    } finally { await repository.dispose(); }
    const { database } = await target(original);
    const report = await run(database, ["fp02"]);
    expect(report).toMatchObject({ totalArtifactCount: 71, totalInitialRevisionCount: 71 });
    const reopened = await SqliteFingerprintRepository.open({ databaseBytes: new Uint8Array(await readFile(database)) });
    try {
      expect(await reopened.loadRevision(stored.revision.revisionId)).toEqual(stored);
      expect(await reopened.listReviewDecisions(stored.revision.revisionId)).toMatchObject([REVIEW_FIXTURE]);
    } finally { await reopened.dispose(); }
  }, 60000);

  it.each([true, false])("restores original/absent target after final installed verification failure (existing=%s)", async (exists) => {
    const { database, directory } = await target(exists ? empty : undefined);
    const original = await readFingerprintTarget(policy, database);
    const candidate = await seed(["fp01"], "partial");
    let calls = 0;
    await expect(installFingerprintDatabase(policy, database, original, candidate, async () => {
      if (++calls === 2) throw new Error("FINAL_REOPEN_TEST_FAILURE");
    })).rejects.toThrow("DATABASE_PUBLICATION_FAILED");
    expect(calls).toBe(2);
    if (exists) expectSameBytes(await readFile(database), empty);
    else await expect(readFile(database)).rejects.toMatchObject({ code: "ENOENT" });
    expect((await readdir(directory)).filter((name) => name.endsWith(".tmp") || name.endsWith(".lock"))).toEqual([]);
  });

  it("preserves the original if atomic replacement is unavailable", async () => {
    const { database } = await target(empty);
    vi.spyOn(files, "rename").mockRejectedValueOnce(new Error("ATOMIC_REPLACE_UNAVAILABLE"));
    await expect(run(database, ["fp01"])).rejects.toThrow("DATABASE_PUBLICATION_FAILED");
    expectSameBytes(await readFile(database), empty);
  }, 30000);
});
