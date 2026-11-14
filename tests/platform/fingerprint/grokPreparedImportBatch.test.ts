import { createHash } from "node:crypto";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  GROK_FINGERPRINT_PROVISIONING_PROJECTS,
} from "../../../src/application/fingerprint/fingerprintProvisioningProjects.js";
import { importFingerprintSqlite } from "../../../scripts/import-fingerprint-sqlite.js";
import {
  verifyWholeBibleCoverage, wholeBibleCoverageFailures, type WholeBibleCoverageReport,
} from "../../../scripts/fingerprint/verifyWholeBibleCoverage.js";
import { prepareGrokProject } from "../../../scripts/fingerprint/grokPreparedProjects.js";
import { fingerprintInputHash, loadGrokProjectionInput } from "../../../scripts/fingerprint/preparedPackageInputs.js";
import { CuvsLegacySqliteEvidence } from "../../../scripts/scripture/CuvsLegacySqliteEvidence.js";

const SYNTHETIC_PASS: WholeBibleCoverageReport = {
  databaseSha256: "0".repeat(64), books: 66, chapters: 1189, artifacts: 1189, uniqueArtifactKeys: 1189, revisions: 1189,
  steps: 5588, resolutions: 27940, proposals: 0, reviews: 0, missingChapters: [], duplicateChapters: [],
  nonInitialRevisions: 0, nonUnresolvedResolutions: 0, invalidStructures: [],
};

describe("Whole-Bible coverage gate (synthetic reports)", () => {
  it("passes only the exact 66/1,189/5,588 contract", () => {
    expect(wholeBibleCoverageFailures(SYNTHETIC_PASS)).toEqual([]);
    expect(wholeBibleCoverageFailures({ ...SYNTHETIC_PASS, steps: 5587 })).toHaveLength(1);
    expect(wholeBibleCoverageFailures({ ...SYNTHETIC_PASS, missingChapters: ["Gen.1"], duplicateChapters: ["Gen.2"] }))
      .toHaveLength(2);
    expect(wholeBibleCoverageFailures({ ...SYNTHETIC_PASS, proposals: 1, nonInitialRevisions: 1 })).toHaveLength(2);
  });
});

const evidenceDirectory = process.env.BRM_CUVS_EVIDENCE_DIRECTORY;
const root = process.cwd();
const temporaryDirectories: string[] = [];
afterAll(async () => {
  await Promise.all(temporaryDirectories.map((directory) => rm(directory, { recursive: true, force: true })));
});

describe.skipIf(!evidenceDirectory)("FP03-FP06 real Prepared packages and six-project batch import", () => {
  it.each(GROK_FINGERPRINT_PROVISIONING_PROJECTS.map((project) => [project.cliName, project] as const))(
    "%s: saved Prepared package is deterministic and its projection input validates", async (_, project) => {
      const { project: prepared, input } = await loadGrokProjectionInput(
        root, project.cliName, () => CuvsLegacySqliteEvidence.open(evidenceDirectory!));
      expect(prepared.chapters).toHaveLength(project.chapters);
      expect(prepared.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0)).toBe(project.steps);
      expect(prepared.diagnostics).toEqual([]);
      expect(input.preparedPackageSha256).toBe(project.prepared.sha256);
      const rerun = await prepareGrokProject(root, evidenceDirectory!, project.cliName);
      expect(createHash("sha256").update(rerun.bytes).digest("hex")).toBe(project.prepared.sha256);
      expect(rerun.bytes.byteLength).toBe(project.prepared.byteLength);
      expect(fingerprintInputHash(rerun.bytes)).toBe(project.prepared.sha256);
    }, 120000);

  // Takes roughly 8 minutes per import pass; opt in with BRM_FP_BATCH_IMPORT=1.
  it.skipIf(process.env.BRM_FP_BATCH_IMPORT !== "1")("imports all six projects into a disposable database, reopens it with complete coverage, and reruns idempotently", async () => {
    const directory = await mkdtemp(join(tmpdir(), "brm-fp-batch-"));
    temporaryDirectories.push(directory);
    const database = join(directory, "six-project.sqlite");
    const options = {
      root, evidenceDirectory: evidenceDirectory!, database, execute: true,
      projects: ["fp01", "fp02", "fp03", "fp04", "fp05", "fp06"],
    };
    const first = await importFingerprintSqlite(options);
    expect(first.totalArtifactCount).toBe(1189);
    expect(first.totalStepCount).toBe(5588);
    expect(first.totalResolutionCount).toBe(27940);
    expect(first.reopenVerification).toEqual({ inMemory: "PASS", installed: "PASS" });
    const bytes = new Uint8Array(await readFile(database));
    const report = await verifyWholeBibleCoverage(root, bytes);
    expect(wholeBibleCoverageFailures(report)).toEqual([]);
    const second = await importFingerprintSqlite(options);
    expect(second.productionWritePerformed).toBe(false);
    expect(second.backupPath).toBeNull();
    expect(second.packages.every((entry) => entry.result === "ALREADY_IMPORTED")).toBe(true);
    expect(Buffer.from(await readFile(database)).equals(Buffer.from(bytes))).toBe(true);
    expect(await readdir(directory)).toEqual(["six-project.sqlite"]);
  }, 2400000);
});
