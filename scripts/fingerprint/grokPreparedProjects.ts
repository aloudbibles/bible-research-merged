/// <reference types="node" />
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { link, lstat, mkdir, open, readFile, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  GROK_FINGERPRINT_PROVISIONING_PROJECTS, type GrokFingerprintProvisioningProject,
} from "../../src/application/fingerprint/fingerprintProvisioningProjects.js";
import {
  canonicalCatalogIdentity, preparationArray, preparationInteger, preparationRecord, preparationText,
  type PreparationSourceSelectionV1,
} from "../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import { GROK_PARSER_PROFILE } from "../../src/core/fingerprint/preparation/grokProvisioningNormalizer.js";
import {
  prepareFingerprintProject, serializePreparedFingerprintProject, validatePreparedFingerprintProject,
  type PreparedFingerprintProjectV1,
} from "../../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import { CuvsLegacySqliteEvidence } from "../scripture/CuvsLegacySqliteEvidence.js";

export const INVENTORY_IDENTITIES = Object.freeze({
  inventory: "f69cb75d7dbe3b5673bffeda58a36dce0cd9967177e26531c062ad5ed104a879",
  validation: "df9a06b615032fd21896f2560de1ae11caf5fe2c02a726312ff209c0deec275f",
  summary: "ffccc24940c4f42fe4df0773afe42ca2be1bde94a3d95cca36763a868fb12fd4",
});

const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const decode = (bytes: Uint8Array) => new TextDecoder("utf-8", { fatal: true }).decode(bytes);
const json = (bytes: Uint8Array): unknown => JSON.parse(decode(bytes));
const hasCode = (error: unknown, code: string) =>
  typeof error === "object" && error !== null && "code" in error && error.code === code;

export const grokProject = (cliName: string): GrokFingerprintProvisioningProject => {
  const found = GROK_FINGERPRINT_PROVISIONING_PROJECTS.find((entry) => entry.cliName === cliName);
  assert.ok(found, `Unknown Grok provisioning project: ${cliName}`);
  return found;
};
export const grokSourceId = (project: GrokFingerprintProvisioningProject) =>
  `${project.preparationProjectId}/artifacts/${project.sourceFileName}`;
export const preparedOutputName = (project: GrokFingerprintProvisioningProject) =>
  `${project.resultProjectId}-BRM-PREPARED-PROJECT-V1.json`;
export const preparedOutputDirectory = (root: string, project: GrokFingerprintProvisioningProject) =>
  join(root, "local-output", "fingerprint-provisioning", project.preparationProjectId, "prepared");

export async function readInventoryBytes(root: string): Promise<Uint8Array> {
  const directory = join(root, "local-output", "fingerprint-provisioning", "whole-bible-inventory");
  const [inventory, validationBytes, summary] = await Promise.all([
    readFile(join(directory, "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json")),
    readFile(join(directory, "WHOLE-BIBLE-PROVISIONING-VALIDATION-V1.json")),
    readFile(join(directory, "WHOLE-BIBLE-PROVISIONING-SUMMARY-V1.txt")),
  ]);
  assert.equal(sha256(inventory), INVENTORY_IDENTITIES.inventory, "Inventory identity mismatch");
  assert.equal(sha256(validationBytes), INVENTORY_IDENTITIES.validation, "Inventory validation identity mismatch");
  assert.equal(sha256(summary), INVENTORY_IDENTITIES.summary, "Inventory summary identity mismatch");
  const validation = preparationRecord(json(validationBytes));
  assert.equal(validation.status, "PASS", "Inventory validation is not PASS");
  assert.equal(validation.orderedIdentityEquality, true);
  assert.deepEqual(validation.diagnostics, []);
  return inventory;
}

export async function readGrokSource(root: string, project: GrokFingerprintProvisioningProject): Promise<Uint8Array> {
  const bytes = await readFile(join(root, "local-input", "fingerprint-provisioning", ...grokSourceId(project).split("/")));
  assert.equal(bytes.length, project.sourceByteLength, `${project.resultProjectId} source byteLength mismatch`);
  assert.equal(sha256(bytes), project.sourceSha256, `${project.resultProjectId} source identity mismatch`);
  return bytes;
}

export async function buildGrokPreparationInput(
  root: string, evidenceDirectory: string, project: GrokFingerprintProvisioningProject,
) {
  const inventoryBytes = await readInventoryBytes(root);
  const sourceBytes = await readGrokSource(root, project);
  const sourceId = grokSourceId(project);
  const inventory = preparationRecord(json(inventoryBytes));
  const artifacts = preparationArray(inventory.artifacts).map(preparationRecord)
    .filter((artifact) => artifact.projectId === project.preparationProjectId);
  assert.equal(artifacts.length, 1, `${project.resultProjectId} requires exactly one Inventory artifact`);
  const fact = artifacts[0]!;
  assert.equal(fact.selected, true);
  assert.equal(fact.relativePath, sourceId);
  assert.equal(fact.formatFamily, "V05");
  assert.equal(fact.workCode, "CUVS");
  assert.equal(fact.sha256, project.sourceSha256);
  assert.equal(fact.byteLength, project.sourceByteLength);
  assert.equal(fact.chapterCount, project.chapters);
  assert.equal(fact.stepCount, project.steps);
  assert.equal(fact.firstPassage, project.firstPassage);
  assert.equal(fact.lastPassage, project.lastPassage);
  const owned = preparationArray(inventory.chapters).map(preparationRecord)
    .filter((chapter) => chapter.projectId === project.preparationProjectId);
  assert.equal(owned.length, project.chapters);
  assert.equal(owned.reduce((sum, chapter) => sum + preparationInteger(chapter.stepCount), 0), project.steps);
  assert.ok(owned.every((chapter) => chapter.sourceRelativePath === sourceId));

  const evidence = await CuvsLegacySqliteEvidence.open(evidenceDirectory);
  const selection: PreparationSourceSelectionV1 = {
    format: "BRMPreparationSourceSelection", version: 1, workCode: "CUVS",
    canonicalCatalogIdentity: await canonicalCatalogIdentity(sha256),
    inventoryIdentity: sha256(inventoryBytes), scriptureEvidenceIdentity: evidence.identity,
    projects: [{
      projectId: project.preparationProjectId, parserProfile: GROK_PARSER_PROFILE,
      sources: [{ sourceId, sha256: project.sourceSha256, byteLength: project.sourceByteLength }],
      chapters: owned.map((chapter) => ({
        bookCode: preparationText(chapter.bookCode), chapter: preparationInteger(chapter.chapter),
        sourceId: preparationText(chapter.sourceRelativePath),
      })),
    }],
  };
  return {
    selection, inventoryBytes, projectId: project.preparationProjectId, evidence,
    sources: [{ sourceId, bytes: sourceBytes }], sha256,
  };
}

function assertGrokProjectFacts(project: PreparedFingerprintProjectV1, definition: GrokFingerprintProvisioningProject) {
  assert.equal(project.format, "BRMPreparedFingerprintProject");
  assert.equal(project.version, 1);
  assert.equal(project.workCode, "CUVS");
  assert.equal(project.projectId, definition.preparationProjectId);
  assert.equal(project.chapters.length, definition.chapters);
  assert.deepEqual(project.orderedChapterIdentities, project.chapters.map(({ bookCode, chapter }) => ({ bookCode, chapter })));
  assert.equal(project.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0), definition.steps);
  assert.equal(new Set(project.chapters.map((chapter) => chapter.artifactKey)).size, definition.chapters);
  assert.ok(project.chapters.every((chapter) => chapter.steps[0]?.relationOrderObservation === "START"));
  assert.deepEqual(project.sourceAuthority.sources, [
    { sourceId: grokSourceId(definition), sha256: definition.sourceSha256, byteLength: definition.sourceByteLength },
  ]);
  assert.deepEqual(project.sourceAuthority.parserProfile, GROK_PARSER_PROFILE);
  assert.deepEqual(project.diagnostics, []);
}

export async function prepareGrokProject(root: string, evidenceDirectory: string, cliName: string) {
  assert.ok(evidenceDirectory, "BRM_CUVS_EVIDENCE_DIRECTORY is required.");
  const definition = grokProject(cliName);
  const input = await buildGrokPreparationInput(root, evidenceDirectory, definition);
  const project = await prepareFingerprintProject(input);
  assertGrokProjectFacts(project, definition);
  await validatePreparedFingerprintProject(project, input);
  const serialized = await serializePreparedFingerprintProject(project, sha256);
  assert.equal(sha256(serialized.bytes), serialized.contentHash);
  return { project, ...serialized };
}

async function readExisting(path: string): Promise<Buffer | null> {
  try {
    const stat = await lstat(path);
    assert.ok(stat.isFile() && !stat.isSymbolicLink(), `Expected a regular output file: ${path}`);
    return await readFile(path);
  } catch (error) {
    if (hasCode(error, "ENOENT")) return null;
    throw error;
  }
}

// Mirrors the FP02 publisher: verified temporary sibling, link-based install that cannot overwrite.
export async function publishPreparedPackage(
  outputDirectory: string, outputName: string, bytes: Uint8Array,
): Promise<"CREATED" | "ALREADY_EXISTS"> {
  const captured = Buffer.from(bytes);
  await mkdir(outputDirectory, { recursive: true });
  const stat = await lstat(outputDirectory);
  assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), "Prepared output directory must not be a link.");
  const output = join(outputDirectory, outputName);
  const verifyExisting = (saved: Buffer) =>
    assert.ok(saved.equals(captured), `PREPARED_OUTPUT_CONFLICT: existing output preserved: ${output}`);
  const existing = await readExisting(output);
  if (existing !== null) {
    verifyExisting(existing);
    return "ALREADY_EXISTS";
  }
  const temporary = join(outputDirectory, `.${outputName}.${randomUUID()}.tmp`);
  const handle = await open(temporary, "wx");
  try {
    try {
      await handle.writeFile(captured);
      await handle.sync();
    } finally { await handle.close(); }
    const staged = await readFile(temporary);
    assert.ok(staged.equals(captured), "Prepared temporary read-back differs");
    try {
      await link(temporary, output);
    } catch (error) {
      if (!hasCode(error, "EEXIST")) throw error;
      const concurrent = await readExisting(output);
      assert.ok(concurrent !== null, "Concurrent Prepared output disappeared");
      verifyExisting(concurrent);
      return "ALREADY_EXISTS";
    }
    verifyExisting(await readFile(output));
    return "CREATED";
  } finally { await unlink(temporary); }
}

export async function runGrokPreparedPublication(
  cliName: string, root = process.cwd(), evidenceDirectory = process.env.BRM_CUVS_EVIDENCE_DIRECTORY,
) {
  assert.ok(evidenceDirectory, "BRM_CUVS_EVIDENCE_DIRECTORY is required.");
  const definition = grokProject(cliName);
  const candidate = await prepareGrokProject(root, evidenceDirectory, cliName);
  let directory = root;
  for (const part of ["local-output", "fingerprint-provisioning", definition.preparationProjectId, "prepared"]) {
    directory = join(directory, part);
    try { await mkdir(directory); } catch (error) { if (!hasCode(error, "EEXIST")) throw error; }
    const stat = await lstat(directory);
    assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), `Output directory must not be a link: ${directory}`);
  }
  const publication = await publishPreparedPackage(directory, preparedOutputName(definition), candidate.bytes);
  const outputPath = join(directory, preparedOutputName(definition));
  const saved = await readFile(outputPath);
  assert.equal(sha256(saved), candidate.contentHash);
  assert.ok(saved.equals(Buffer.from(candidate.bytes)));
  assert.deepEqual(json(saved), candidate.project, "Saved Prepared JSON differs from the validated project");
  const rerun = await prepareGrokProject(root, evidenceDirectory, cliName);
  assert.ok(saved.equals(Buffer.from(rerun.bytes)), "Saved-versus-rerun byte equality failed");
  assert.equal(rerun.project.packageIdentity, candidate.project.packageIdentity);
  return {
    status: "GROK_PREPARED_PUBLICATION_PASS", projectId: definition.resultProjectId, publication, outputPath,
    chapters: candidate.project.chapters.length,
    steps: candidate.project.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0),
    artifactKeys: new Set(candidate.project.chapters.map((chapter) => chapter.artifactKey)).size,
    packageIdentity: candidate.project.packageIdentity, contentHash: sha256(saved), byteLength: saved.length,
    diagnostics: candidate.project.diagnostics.length, savedVersusRerun: "IDENTICAL", databaseWrites: 0,
  } as const;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const names = process.argv.slice(2).filter((name) => name !== "--");
    assert.ok(names.length > 0, "Usage: grokPreparedProjects.ts <fp03|fp04|fp05|fp06>...");
    for (const name of names) console.log(JSON.stringify(await runGrokPreparedPublication(name), null, 2));
  } catch (error) {
    console.error("GROK_PREPARED_PUBLICATION_FAILED", error);
    process.exitCode = 1;
  }
}
