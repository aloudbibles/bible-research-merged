import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { importFingerprintSqlite } from "../../../scripts/import-fingerprint-sqlite";
import { fingerprintInputHash } from "../../../scripts/fingerprint/preparedPackageInputs";
import { readSourceSelectionManifest } from "../../../src/core/fingerprint/import/sourceSelectionManifest";
import { initializeSqlJs } from "../../../src/platform/sqlite/initializeSqlJs";

const root = process.cwd();
const evidenceDirectory = process.env.BRM_CUVS_EVIDENCE_DIRECTORY;
const executeFile = promisify(execFile);

async function withTemporary(test: (temporary: string) => Promise<void>) {
  const temporary = await mkdtemp(join(tmpdir(), "brm-real-production-import-test-"));
  const evidenceNames = ["CUVS.txt", "CUVS.db", "CUVS.manifest.json", "bibles.json"];
  const hashes = () => Promise.all(evidenceNames.map(async (name) =>
    fingerprintInputHash(await readFile(join(evidenceDirectory!, name)))));
  const evidenceBefore = await hashes();
  const directoryBefore = await readdir(evidenceDirectory!);
  try { await test(temporary); }
  finally {
    try {
      expect(await readdir(evidenceDirectory!)).toEqual(directoryBefore);
      expect(await hashes()).toEqual(evidenceBefore);
    } finally { await rm(temporary, { recursive: true, force: true }); }
  }
}

async function isolatedAcceptanceRoot(temporary: string) {
  const isolatedRoot = join(temporary, "acceptance-root");
  await mkdir(join(isolatedRoot, "scripts"), { recursive: true });
  for (const name of ["node_modules", "src"]) {
    await symlink(join(root, name), join(isolatedRoot, name), process.platform === "win32" ? "junction" : "dir");
  }
  for (const name of ["fingerprint", "scripture"]) {
    await symlink(join(root, "scripts", name), join(isolatedRoot, "scripts", name),
      process.platform === "win32" ? "junction" : "dir");
  }
  for (const name of ["run-fingerprint-sqlite-import-validation.mjs",
    "validate-fingerprint-sqlite-import.ts", "validate-fp02-sqlite-import.ts"]) {
    await cp(join(root, "scripts", name), join(isolatedRoot, "scripts", name), { errorOnExist: true, force: false });
  }
  const fp01Input = join("local-input", "fingerprint-provisioning", "fp-provisioning-01");
  const manifestPath = join(fp01Input, "FP-PROVISIONING-01-SOURCE-SELECTION.json");
  const manifest = readSourceSelectionManifest(await readFile(join(root, manifestPath))).manifest;
  expect(manifest).not.toBeNull();
  if (!manifest) throw new Error("Missing FP01 manifest.");
  const preparedBase = join("local-output", "fingerprint-provisioning", "fp-provisioning-01", "prepared");
  const paths = [
    manifestPath, ...manifest.sources.map((source) => join(fp01Input, source.path)),
    ...[manifest.scriptureWitness.corpusPath, manifest.scriptureWitness.sha256RecordPath,
      manifest.scriptureWitness.validationPath].map((path) => join(fp01Input, path)),
    ...["PREPARED-IMPORT-V1.json", "PARSER-VALIDATION-V1.json", "SOURCE-PRESERVATION-V1.json", "IMPORT-SUMMARY-V1.txt"]
      .map((suffix) => join(preparedBase, `FP-PROVISIONING-01-BRM-${suffix}`)),
    join("local-input", "fingerprint-provisioning", "fp-provisioning-02", "artifacts",
      "FP-PROVISIONING-02-GROK-GENERATION-NUM001-DEU034-V05.txt"),
    join("local-output", "fingerprint-provisioning", "whole-bible-inventory", "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json"),
    join("local-output", "fingerprint-provisioning", "fp-provisioning-02", "prepared",
      "FP-PROVISIONING-02-BRM-PREPARED-PROJECT-V1.json"),
  ];
  for (const path of paths) {
    await mkdir(dirname(join(isolatedRoot, path)), { recursive: true });
    await writeFile(join(isolatedRoot, path), await readFile(join(root, path)), { flag: "wx" });
  }
  return isolatedRoot;
}

describe.skipIf(!evidenceDirectory)("Opt-in real inputs, OS-temp SQLite only", () => {
  it("imports the actual pair and proves installed reopen/no-op equality", async () => {
    await withTemporary(async (temporary) => {
      const database = join(temporary, "actual-pair.sqlite");
      const options = { root, evidenceDirectory: evidenceDirectory!, database, projects: ["fp02", "fp01"], execute: true };
      const report = await importFingerprintSqlite(options);
      expect(report).toMatchObject({
        selectedProjects: ["fp01", "fp02"], totalArtifactCount: 187, totalInitialRevisionCount: 187,
        totalStepCount: 984, totalResolutionCount: 4920, reopenVerification: { installed: "PASS" },
      });
      expect(report.packages.map((entry) => entry.preparedSha256)).toEqual([
        "1de50265fe321ddf2e068edaf12120231b9fdb5a6a6655b50a3d3525c78f51c2",
        "05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921",
      ]);
      const bytes = await readFile(database);
      const runtime = await initializeSqlJs();
      const db = new runtime.Database(bytes);
      try {
        expect(db.exec("SELECT count(DISTINCT artifact_key) FROM fingerprint_artifact")[0]!.values).toEqual([[187]]);
        expect(db.exec("SELECT count(*) FROM fingerprint_revision WHERE revision_number <> 1")[0]!.values).toEqual([[0]]);
        expect(db.exec("SELECT count(*) FROM concept_proposal")[0]!.values).toEqual([[0]]);
        expect(db.exec("SELECT count(*) FROM review_decision")[0]!.values).toEqual([[0]]);
      } finally { db.close(); }
      const again = await importFingerprintSqlite(options);
      expect(again.packages.map((entry) => entry.result)).toEqual(["ALREADY_IMPORTED", "ALREADY_IMPORTED"]);
      expect(again.productionWritePerformed).toBe(false);
      expect((await readFile(database)).equals(bytes)).toBe(true);

    });
  }, 180000);

  it.each([{ project: "FP01", arguments_: [] }, { project: "FP02", arguments_: ["--fp02"] }])(
    "replays the unchanged $project disposable acceptance runner in an isolated root", async ({ arguments_ }) => {
      await withTemporary(async (temporary) => {
        const isolatedRoot = await isolatedAcceptanceRoot(temporary);
        const { stdout } = await executeFile(process.execPath,
          [join(isolatedRoot, "scripts", "run-fingerprint-sqlite-import-validation.mjs"), ...arguments_],
          { cwd: isolatedRoot, env: { ...process.env, BRM_CUVS_EVIDENCE_DIRECTORY: evidenceDirectory! },
            timeout: 120000, maxBuffer: 1024 * 1024 });
        expect(stdout).toMatch(/"SQLITE_IMPORT_ACCEPTANCE": "PASS"/u);
      });
    }, 180000,
  );
});
