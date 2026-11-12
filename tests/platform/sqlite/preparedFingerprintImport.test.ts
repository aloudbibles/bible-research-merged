import * as files from "node:fs/promises";
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import type { Database, SqlJsStatic } from "sql.js";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository";
import {
  BRM_IMPORT_PRESSURE, classifyPreparedFingerprintConflict, comparePreparedFingerprintSemantics,
  projectPreparedFingerprintImport,
  type PreparedFingerprintProjection,
} from "../../../src/core/fingerprint/import/projectPreparedFingerprintImport";
import { canonicalFingerprintJson } from "../../../src/core/fingerprint/fingerprintPersistenceValidation";
import { projectionFixture, withPrepared } from "../../core/fingerprint/import/fixtureFactory";
import { fingerprintFixture, REVIEW_FIXTURE } from "./fingerprintFixture";
import {
  assertDisposableFingerprintPath, publishFingerprintAcceptanceOutputs, validateFingerprintSqliteImport,
} from "../../../scripts/validate-fingerprint-sqlite-import";

vi.mock("node:fs/promises", async (importOriginal) => ({
  ...await importOriginal<typeof import("node:fs/promises")>(),
}));

let runtime: SqlJsStatic;
let projection: PreparedFingerprintProjection;
const repositories: SqliteFingerprintRepository[] = [];
const temporaryDirectories: string[] = [];
const tables = [
  "passage", "textual_witness_ref", "vocabulary_snapshot", "fingerprint_artifact", "fingerprint_revision",
  "fingerprint_step", "concept_resolution", "concept_resolution_alternative", "concept_proposal", "review_decision",
];
const expectedCounts = [117, 117, 1, 117, 117, 485, 2425, 0, 0, 0];

beforeAll(async () => {
  runtime = await initializeSqlJs(new Uint8Array(await readFile(
    new URL("../../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url),
  )));
  const { prepared, input } = projectionFixture();
  const first = prepared.chapters[0]!;
  projection = await projectPreparedFingerprintImport(withPrepared(input, {
    ...prepared, chapters: [{ ...first, revision: { ...first.revision, steps: [{
      ...first.revision.steps[0]!, extension: { ...first.revision.steps[0]!.extension,
        unknownEvidence: { empty: "", absent: null, flag: false } },
    }, ...first.revision.steps.slice(1)] } }, ...prepared.chapters.slice(1)],
  }));
});
afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(repositories.splice(0).map((repository) => repository.dispose()));
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});
async function open(databaseBytes?: Uint8Array) {
  const repository = await SqliteFingerprintRepository.open({ databaseBytes });
  repositories.push(repository);
  return repository;
}
async function inspect<T>(repository: SqliteFingerprintRepository, action: (db: Database) => T) {
  const db = new runtime.Database(await repository.exportDatabase());
  try { return action(db); } finally { db.close(); }
}
function counts(db: Database) {
  return tables.map((table) => db.exec(`SELECT count(*) FROM ${table}`)[0]!.values[0]![0]);
}
function snapshot(db: Database) {
  return tables.map((table) => (db.exec(`SELECT * FROM ${table}`)[0]?.values ?? [])
    .map((row) => canonicalFingerprintJson(row)).sort());
}

describe("Prepared initial SQLite batch", () => {
  it("inspects empty and partial target history without changing SQLite bytes", async () => {
    const repository = await open();
    const before = await repository.exportDatabase();
    expect(await repository.inspectInitialTargets(projection.drafts)).toEqual([]);
    expect(Buffer.from(await repository.exportDatabase()).equals(Buffer.from(before))).toBe(true);
    const appended = await repository.appendInitialRevisionsAtomically(projection.drafts.slice(0, 1));
    if (appended.status !== "APPENDED") throw new Error("Initial import failed.");
    const partial = await repository.exportDatabase();
    expect(await repository.inspectInitialTargets(projection.drafts)).toEqual([
      { inputIndex: 0, revisions: appended.revisions, witnessConflict: false },
    ]);
    expect(Buffer.from(await repository.exportDatabase()).equals(Buffer.from(partial))).toBe(true);
  });

  it("persists the exact 117/485/2425 shape and preserves complete identity, pressure and evidence through two reopens", async () => {
    const repository = await open();
    const result = await repository.appendInitialRevisionsAtomically(projection.drafts);
    expect(result.status).toBe("APPENDED");
    if (result.status !== "APPENDED") throw new Error("Initial import failed.");
    expect(comparePreparedFingerprintSemantics(projection.drafts, result.revisions)).toBe(true);
    await inspect(repository, (db) => {
      expect(counts(db)).toEqual(expectedCounts);
      expect(db.exec("PRAGMA foreign_key_check")).toEqual([]);
      expect(db.exec("SELECT count(*) FROM fingerprint_revision WHERE revision_number <> 1 OR parent_revision_id IS NOT NULL OR supersedes_revision_id IS NOT NULL")[0]!.values).toEqual([[0]]);
      expect(db.exec("SELECT count(*) FROM concept_resolution WHERE resolution_outcome <> 'UNRESOLVED_OBSERVATION' OR selected_concept_code IS NOT NULL")[0]!.values).toEqual([[0]]);
      expect(db.exec("SELECT count(*) FROM fingerprint_step WHERE multi_action_pressure <> 0 OR multi_participant_pressure <> 0 OR granularity_pressure <> 0")[0]!.values).toEqual([[0]]);
      expect(db.exec("SELECT count(DISTINCT snapshot_id) FROM vocabulary_snapshot")[0]!.values).toEqual([[1]]);
      expect(db.exec("SELECT count(*) FROM (SELECT work_code, language_code, source_version, content_hash FROM textual_witness_ref GROUP BY work_code, language_code, source_version, content_hash)")[0]!.values).toEqual([[1]]);
    });
    const before = await inspect(repository, snapshot);
    const exported = await repository.exportDatabase();
    await repository.dispose();
    let bytes = exported;
    for (let round = 0; round < 2; round += 1) {
      const reopened = await open(bytes);
      expect(await inspect(reopened, snapshot)).toEqual(before);
      const loaded = [];
      for (const original of result.revisions) {
        loaded.push(await reopened.loadRevision(original.revision.revisionId));
      }
      expect(loaded).toEqual(result.revisions);
      for (const stored of loaded) {
        for (const step of stored!.revision.steps) {
          expect(step.extension).toHaveProperty("brmPreparedImport.pressureAssessment", BRM_IMPORT_PRESSURE);
        }
      }
      bytes = await reopened.exportDatabase();
      await reopened.dispose();
    }
  }, 30000);

  it("rejects identical re-import and corrected content with zero SQL changes, including changed identity evidence", async () => {
    const repository = await open();
    await repository.appendInitialRevisionsAtomically(projection.drafts);
    const before = await inspect(repository, snapshot);
    for (const [drafts, expected] of [
      [projection.drafts, "ALREADY_IMPORTED"],
      [projection.drafts.map((draft, index) => index === 0 ? { ...draft, generatorIdentity: "CORRECTED" } : draft),
        "CORRECTED_IMPORT_REQUIRES_AUTHORIZATION"],
    ] as const) {
      const result = await repository.appendInitialRevisionsAtomically(drafts);
      expect(result.status).toBe("TARGET_HISTORY_EXISTS");
      if (result.status !== "TARGET_HISTORY_EXISTS") throw new Error("Unexpected import.");
      expect(classifyPreparedFingerprintConflict(drafts, result.existing)).toBe(expected);
      expect(await inspect(repository, snapshot)).toEqual(before);
    }
  }, 30000);

  it("rejects partial ten-chapter history without creating any of the remaining 107 targets", async () => {
    const repository = await open();
    await repository.appendInitialRevisionsAtomically(projection.drafts.slice(0, 10));
    const before = await inspect(repository, snapshot);
    const result = await repository.appendInitialRevisionsAtomically(projection.drafts);
    expect(result.status).toBe("TARGET_HISTORY_EXISTS");
    if (result.status !== "TARGET_HISTORY_EXISTS") throw new Error("Unexpected import.");
    expect(classifyPreparedFingerprintConflict(projection.drafts, result.existing)).toBe("PARTIAL_TARGET_HISTORY_CONFLICT");
    expect(result.existing).toHaveLength(10);
    expect(await inspect(repository, snapshot)).toEqual(before);
  });

  it.each(["contentHash", "sourceVersion"] as const)(
    "prioritizes a conflicting witness %s over otherwise identical partial target history", async (field) => {
    const repository = await open();
    await repository.appendInitialRevisionsAtomically(projection.drafts.slice(0, 1));
    const draft = projection.drafts[1]!;
    const passage = await repository.resolvePassage(draft.passage);
    await repository.resolveWitness(passage.passageId, { ...draft.witness, [field]: "different-evidence" });
    const before = await inspect(repository, snapshot);
    const result = await repository.appendInitialRevisionsAtomically(projection.drafts);
    if (result.status !== "TARGET_HISTORY_EXISTS") throw new Error("Conflicting witness imported.");
    expect(result.existing).toMatchObject([
      { inputIndex: 0, witnessConflict: false }, { inputIndex: 1, revisions: [], witnessConflict: true },
    ]);
    expect(classifyPreparedFingerprintConflict(projection.drafts, result.existing)).toBe("CORRECTED_IMPORT_REQUIRES_AUTHORIZATION");
    expect(await inspect(repository, snapshot)).toEqual(before);
  });

  it("rolls back all business tables after a real SQL Step failure during chapter 39, preserving prior unrelated history", async () => {
    const seed = await open();
    const unrelated = await seed.appendRevision(fingerprintFixture("rollback-seed"));
    await seed.appendReviewDecision(unrelated.revision.revisionId, REVIEW_FIXTURE);
    const bytes = await inspect(seed, (db) => {
      db.run(`CREATE TRIGGER acceptance_fail_chapter_39 BEFORE INSERT ON fingerprint_step
        WHEN NEW.revision_id IN (
          SELECT r.revision_id FROM fingerprint_revision r
          JOIN fingerprint_artifact a ON a.artifact_id = r.artifact_id
          JOIN passage p ON p.passage_id = a.passage_id
          WHERE p.book_code = 'Gen' AND p.start_chapter = 39
        )
        BEGIN
          SELECT CASE WHEN (SELECT count(*) FROM fingerprint_revision) = 40
            THEN RAISE(ABORT, 'CHAPTER_39_REAL_SQL_FAILURE_AFTER_38_CHAPTERS')
            ELSE RAISE(ABORT, 'WRONG_FAILURE_POSITION') END;
        END;`);
      return db.export();
    });
    const repository = await open(bytes);
    const before = await inspect(repository, snapshot);
    await expect(repository.appendInitialRevisionsAtomically(projection.drafts)).rejects.toMatchObject({
      message: expect.stringContaining("BATCH_TRANSACTION_FAILED"),
      cause: { cause: { message: "CHAPTER_39_REAL_SQL_FAILURE_AFTER_38_CHAPTERS" } },
    });
    expect(await inspect(repository, snapshot)).toEqual(before);
    expect(await repository.loadRevision(unrelated.revision.revisionId)).toEqual(unrelated);
  });

  it("serializes concurrent batches and does not permit the second call to append Revision 2", async () => {
    const repository = await open();
    const [first, second] = await Promise.all([
      repository.appendInitialRevisionsAtomically(projection.drafts),
      repository.appendInitialRevisionsAtomically(projection.drafts),
    ]);
    expect(first.status).toBe("APPENDED");
    expect(second.status).toBe("TARGET_HISTORY_EXISTS");
    expect(await inspect(repository, counts)).toEqual(expectedCounts);
  }, 30000);

  it("validates the entire batch before any transaction and rejects duplicate targets and noninitial lineage", async () => {
    const repository = await open();
    await expect(repository.appendInitialRevisionsAtomically([
      ...projection.drafts.slice(0, 116), { ...projection.drafts[116]!, parentRevisionId: "revision:other" },
    ])).rejects.toMatchObject({ kind: "validation" });
    await expect(repository.appendInitialRevisionsAtomically([
      projection.drafts[0]!, projection.drafts[0]!,
    ])).rejects.toMatchObject({ kind: "validation" });
    expect(await inspect(repository, counts)).toEqual(Array(10).fill(0));
  });

  it.each([
    ["application_id", 7, "SCHEMA_APPLICATION_ID_MISMATCH"],
    ["user_version", 99, "SCHEMA_USER_VERSION_MISMATCH"],
  ] as const)("rejects wrong %s without migration", async (pragma, value, code) => {
    const seed = await open();
    const bytes = await inspect(seed, (db) => { db.run(`PRAGMA ${pragma} = ${value}`); return db.export(); });
    await expect(open(bytes)).rejects.toMatchObject({ message: expect.stringContaining(code) });
    const db = new runtime.Database(bytes);
    try { expect(db.exec(`PRAGMA ${pragma}`)[0]!.values).toEqual([[value]]); } finally { db.close(); }
  });

  it("rejects production paths, redirected output ancestors and existing unknown files without replacing bytes", async () => {
    const root = await mkdtemp(join(tmpdir(), "brm-import-path-test-"));
    temporaryDirectories.push(root);
    const directory = join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-01", "sqlite-validation");
    const target = join(directory, "FP-PROVISIONING-01-BRM-IMPORT-TEST.sqlite");
    await expect(assertDisposableFingerprintPath(root, join(root, "production.sqlite")))
      .rejects.toHaveProperty("diagnostics", [expect.objectContaining({ code: "DISPOSABLE_PATH_REJECTED" })]);
    await expect(assertDisposableFingerprintPath(root, join(directory, "another.sqlite")))
      .rejects.toHaveProperty("diagnostics", [expect.objectContaining({ code: "DISPOSABLE_PATH_REJECTED" })]);
    await expect(assertDisposableFingerprintPath(root, `${directory}\\..\\sqlite-validation\\FP-PROVISIONING-01-BRM-IMPORT-TEST.sqlite`))
      .rejects.toHaveProperty("diagnostics", [expect.objectContaining({ code: "DISPOSABLE_PATH_REJECTED" })]);
    await mkdir(directory, { recursive: true });
    const unknownBytes = new Uint8Array([7, 8, 9]);
    await writeFile(target, unknownBytes, { flag: "wx" });
    await expect(validateFingerprintSqliteImport(root))
      .rejects.toHaveProperty("diagnostics", [expect.objectContaining({ code: "DATABASE_FILE_ALREADY_EXISTS" })]);
    expect(new Uint8Array(await readFile(target))).toEqual(unknownBytes);
    const redirectedRoot = await mkdtemp(join(tmpdir(), "brm-import-link-test-"));
    temporaryDirectories.push(redirectedRoot);
    await symlink(join(root, "local-output"), join(redirectedRoot, "local-output"),
      process.platform === "win32" ? "junction" : "dir");
    await expect(assertDisposableFingerprintPath(redirectedRoot, join(redirectedRoot, "local-output",
      "fingerprint-provisioning", "fp-provisioning-01", "sqlite-validation", "FP-PROVISIONING-01-BRM-IMPORT-TEST.sqlite")))
      .rejects.toHaveProperty("diagnostics", [expect.objectContaining({ code: "DISPOSABLE_PATH_REJECTED" })]);
  });
});

describe("Acceptance CLI exclusive publication", () => {
  async function publicationFixture() {
    const root = await mkdtemp(join(tmpdir(), "brm-import-publication-"));
    temporaryDirectories.push(root);
    const directory = join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-01", "sqlite-validation");
    const names = [
      "FP-PROVISIONING-01-BRM-IMPORT-TEST.sqlite",
      "FP-PROVISIONING-01-BRM-SQLITE-IMPORT-SUMMARY-V1.txt",
      "FP-PROVISIONING-01-BRM-SQLITE-IMPORT-VALIDATION-V1.json",
    ];
    const bytes = await (await open()).exportDatabase();
    const report = { SQLITE_IMPORT_ACCEPTANCE: "PASS", databaseSha256: createHash("sha256").update(bytes).digest("hex") };
    return { root, directory, names, bytes, report };
  }

  it("publishes exactly three verified outputs and no temporary files, with the PASS report last", async () => {
    const { root, directory, names, bytes, report } = await publicationFixture();
    const link = files.link;
    const publications: string[] = [];
    vi.spyOn(files, "link").mockImplementation(async (source, target) => {
      expect((await readdir(directory)).filter((name) => names.includes(name)).sort()).toEqual([...publications].sort());
      await link(source, target);
      publications.push(String(target).split(/[\\/]/u).at(-1)!);
    });
    await publishFingerprintAcceptanceOutputs(root, bytes, report);
    expect(publications).toEqual(names);
    expect((await readdir(directory)).sort()).toEqual([...names].sort());
    expect(new Uint8Array(await readFile(join(directory, names[0]!)))).toEqual(bytes);
    expect(JSON.parse(await readFile(join(directory, names[2]!), "utf8"))).toEqual(report);
    expect(await readFile(join(directory, names[1]!), "utf8")).toContain("SQLITE_IMPORT_ACCEPTANCE: PASS");
  });

  it.each([0, 1, 2])("preserves an existing output at position %s and creates no other outputs", async (index) => {
    const { root, directory, names, bytes, report } = await publicationFixture();
    await mkdir(directory, { recursive: true });
    const existing = join(directory, names[index]!);
    await writeFile(existing, "pre-existing", { flag: "wx" });
    await expect(validateFingerprintSqliteImport(root)).rejects.toHaveProperty("diagnostics",
      [expect.objectContaining({ code: "DATABASE_FILE_ALREADY_EXISTS" })]);
    await expect(publishFingerprintAcceptanceOutputs(root, bytes, report)).rejects.toHaveProperty("diagnostics",
      [expect.objectContaining({ code: "DATABASE_FILE_ALREADY_EXISTS" })]);
    expect(await readFile(existing, "utf8")).toBe("pre-existing");
    expect(await readdir(directory)).toEqual([names[index]]);
  });

  it.each(["temporary-write", "temporary-verification", "publication", "published-verification"])(
    "cleans this attempt's outputs on %s failure without reporting PASS", async (stage) => {
      const { root, directory, bytes, report } = await publicationFixture();
      if (stage === "temporary-write") {
        const write = files.writeFile;
        vi.spyOn(files, "writeFile").mockImplementationOnce(write).mockRejectedValueOnce(new Error("write failure"));
      } else if (stage === "publication") {
        const link = files.link;
        vi.spyOn(files, "link").mockImplementationOnce(link).mockRejectedValueOnce(new Error("link failure"));
      } else {
        const read = files.readFile;
        const spy = vi.spyOn(files, "readFile");
        if (stage === "published-verification") {
          spy.mockImplementationOnce(read).mockImplementationOnce(read).mockImplementationOnce(read);
        }
        spy.mockResolvedValueOnce(Buffer.from("corrupted output bytes"));
      }
      const log = vi.spyOn(console, "log");
      await expect(publishFingerprintAcceptanceOutputs(root, bytes, report)).rejects.toBeInstanceOf(Error);
      expect(await readdir(directory)).toEqual([]);
      expect(log).not.toHaveBeenCalled();
    },
  );

  it("preserves a concurrently created target when exclusive publication fails", async () => {
    const { root, directory, names, bytes, report } = await publicationFixture();
    const link = files.link;
    vi.spyOn(files, "link").mockImplementationOnce(link).mockImplementationOnce(async (source, target) => {
      await writeFile(target, "concurrent owner", { flag: "wx" });
      await link(source, target);
    });
    await expect(publishFingerprintAcceptanceOutputs(root, bytes, report)).rejects.toMatchObject({ code: "EEXIST" });
    expect(await readdir(directory)).toEqual([names[1]]);
    expect(await readFile(join(directory, names[1]!), "utf8")).toBe("concurrent owner");
  });

  it.each(["not-pass", "wrong-hash"])("rejects %s before creating any output", async (gate) => {
    const { root, directory, bytes, report } = await publicationFixture();
    const invalid = gate === "not-pass" ? { ...report, SQLITE_IMPORT_ACCEPTANCE: "FAIL" }
      : { ...report, databaseSha256: "0".repeat(64) };
    await expect(publishFingerprintAcceptanceOutputs(root, bytes, invalid)).rejects.toHaveProperty("diagnostics",
      [expect.objectContaining({ code: gate === "not-pass" ? "ACCEPTANCE_NOT_PASS" : "DATABASE_HASH_MISMATCH" })]);
    await expect(readdir(directory)).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("executes the package one-shot entry and exits nonzero rather than silently skipping failed CLI gates", async () => {
    const root = process.cwd();
    const pkg: { scripts: Record<string, string> } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
    const [runner, script] = pkg.scripts["fingerprint:validate-sqlite-import"]!.split(" ");
    expect(runner).toBe("node");
    const result = spawnSync(process.execPath, [
      resolve(root, script!),
      "--database=production.sqlite",
    ], { cwd: root, encoding: "utf8", timeout: 20000 });
    expect(result.error).toBeUndefined();
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("DISPOSABLE_PATH_REJECTED");
    expect(result.stderr).toContain('"SQLITE_IMPORT_ACCEPTANCE": "FAIL"');
    expect(result.stdout).not.toContain("PASS");
  }, 30000);
});
