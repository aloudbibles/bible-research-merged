/// <reference types="node" />
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { link, lstat, mkdir, open, readFile, unlink } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  canonicalCatalogIdentity, preparationArray, preparationInteger, preparationRecord, preparationText,
  type PreparationSourceSelectionV1,
} from "../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import {
  prepareFingerprintProject, serializePreparedFingerprintProject, validatePreparedFingerprintProject,
  type PreparedFingerprintProjectV1,
} from "../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import { CuvsLegacySqliteEvidence } from "./scripture/CuvsLegacySqliteEvidence.js";

const projectId = "fp-provisioning-02";
const sourceId = `${projectId}/artifacts/FP-PROVISIONING-02-GROK-GENERATION-NUM001-DEU034-V05.txt`;
const outputName = "FP-PROVISIONING-02-BRM-PREPARED-PROJECT-V1.json";
const expected = Object.freeze({
  sourceHash: "8cc55f4cbdc35613800f526e300f96c50ae21a284680223d5069422fabb7b324",
  inventoryHash: "f69cb75d7dbe3b5673bffeda58a36dce0cd9967177e26531c062ad5ed104a879",
  validationHash: "df9a06b615032fd21896f2560de1ae11caf5fe2c02a726312ff209c0deec275f",
  summaryHash: "ffccc24940c4f42fe4df0773afe42ca2be1bde94a3d95cca36763a868fb12fd4",
  fp01Hash: "1de50265fe321ddf2e068edaf12120231b9fdb5a6a6655b50a3d3525c78f51c2",
  packageIdentity: "07140c2cca1b3328c59148dc4cb4b19ffd016c2100a4ba46125c1e3e9fa56bde",
  contentHash: "05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921",
  byteLength: 10405292,
});
const sha256 = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const decode = (bytes: Uint8Array) => new TextDecoder("utf-8", { fatal: true }).decode(bytes);
const json = (bytes: Uint8Array): unknown => JSON.parse(decode(bytes));
const hasCode = (error: unknown, code: string) =>
  typeof error === "object" && error !== null && "code" in error && error.code === code;

function assertProjectFacts(project: PreparedFingerprintProjectV1): void {
  assert.equal(project.format, "BRMPreparedFingerprintProject");
  assert.equal(project.version, 1);
  assert.equal(project.workCode, "CUVS");
  assert.equal(project.projectId, projectId);
  assert.equal(project.packageIdentity, expected.packageIdentity, "FP02 packageIdentity regression");
  assert.equal(project.chapters.length, 70);
  assert.equal(project.orderedChapterIdentities.length, 70);
  assert.deepEqual(project.orderedChapterIdentities, project.chapters.map(({ bookCode, chapter }) => ({ bookCode, chapter })));
  assert.deepEqual(project.orderedChapterIdentities[0], { bookCode: "Num", chapter: 1 });
  assert.deepEqual(project.orderedChapterIdentities.at(-1), { bookCode: "Deut", chapter: 34 });
  assert.equal(project.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0), 499);
  assert.equal(new Set(project.chapters.map((chapter) => chapter.artifactKey)).size, 70);
  assert.ok(project.chapters.every((chapter) => chapter.steps[0]?.relationOrderObservation === "START"));
  assert.deepEqual(project.sourceAuthority.sources, [
    { sourceId, sha256: expected.sourceHash, byteLength: 411480 },
  ]);
  assert.deepEqual(project.sourceAuthority.parserProfile, {
    family: "V05", version: 1, ordinalMode: "CANONICAL", bookAliases: {},
  });
  assert.deepEqual(project.diagnostics, []);
}

export async function prepareFp02Project(root: string, evidenceDirectory: string) {
  assert.ok(evidenceDirectory, "BRM_CUVS_EVIDENCE_DIRECTORY is required.");
  const inventoryDirectory = join(root, "local-output", "fingerprint-provisioning", "whole-bible-inventory");
  const [sourceBytes, inventoryBytes, validationBytes, summaryBytes, fp01Bytes] = await Promise.all([
    readFile(join(root, "local-input", "fingerprint-provisioning", ...sourceId.split("/"))),
    readFile(join(inventoryDirectory, "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json")),
    readFile(join(inventoryDirectory, "WHOLE-BIBLE-PROVISIONING-VALIDATION-V1.json")),
    readFile(join(inventoryDirectory, "WHOLE-BIBLE-PROVISIONING-SUMMARY-V1.txt")),
    readFile(join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-01",
      "prepared", "FP-PROVISIONING-01-BRM-PREPARED-IMPORT-V1.json")),
  ]);
  assert.equal(sourceBytes.length, 411480, "FP02 source byteLength mismatch");
  assert.equal(sha256(sourceBytes), expected.sourceHash, "FP02 source identity mismatch");
  assert.equal(sha256(inventoryBytes), expected.inventoryHash, "Inventory identity mismatch");
  assert.equal(sha256(validationBytes), expected.validationHash, "Inventory validation identity mismatch");
  assert.equal(sha256(summaryBytes), expected.summaryHash, "Inventory summary identity mismatch");
  assert.equal(sha256(fp01Bytes), expected.fp01Hash, "Frozen FP01 identity mismatch");
  const validation = preparationRecord(json(validationBytes));
  assert.equal(validation.status, "PASS", "Inventory validation is not PASS");
  assert.equal(validation.orderedIdentityEquality, true);
  assert.deepEqual(validation.diagnostics, []);
  const inventory = preparationRecord(json(inventoryBytes));
  const artifacts = preparationArray(inventory.artifacts).map(preparationRecord)
    .filter((artifact) => artifact.projectId === projectId);
  assert.equal(artifacts.length, 1, "FP02 requires exactly one Inventory artifact");
  const fact = artifacts[0]!;
  assert.equal(fact.selected, true);
  assert.equal(fact.relativePath, sourceId);
  assert.equal(fact.formatFamily, "V05");
  assert.equal(fact.workCode, "CUVS");
  assert.equal(fact.sha256, expected.sourceHash);
  assert.equal(fact.byteLength, sourceBytes.length);
  assert.equal(fact.chapterCount, 70);
  assert.equal(fact.stepCount, 499);
  assert.equal(fact.firstPassage, "Num.1");
  assert.equal(fact.lastPassage, "Deut.34");
  const owned = preparationArray(inventory.chapters).map(preparationRecord)
    .filter((chapter) => chapter.projectId === projectId);
  assert.equal(owned.length, 70);
  assert.equal(owned.reduce((sum, chapter) => sum + preparationInteger(chapter.stepCount), 0), 499);
  assert.ok(owned.every((chapter) => chapter.sourceRelativePath === sourceId));

  const evidence = await CuvsLegacySqliteEvidence.open(evidenceDirectory);
  const selection: PreparationSourceSelectionV1 = {
    format: "BRMPreparationSourceSelection", version: 1, workCode: "CUVS",
    canonicalCatalogIdentity: await canonicalCatalogIdentity(sha256),
    inventoryIdentity: sha256(inventoryBytes), scriptureEvidenceIdentity: evidence.identity,
    projects: [{
      projectId, parserProfile: { family: "V05", version: 1, ordinalMode: "CANONICAL", bookAliases: {} },
      sources: [{
        sourceId: preparationText(fact.relativePath), sha256: preparationText(fact.sha256),
        byteLength: preparationInteger(fact.byteLength),
      }],
      chapters: owned.map((chapter) => ({
        bookCode: preparationText(chapter.bookCode), chapter: preparationInteger(chapter.chapter),
        sourceId: preparationText(chapter.sourceRelativePath),
      })),
    }],
  };
  const input = {
    selection, inventoryBytes, projectId, evidence, sources: [{ sourceId, bytes: sourceBytes }], sha256,
  };
  const project = await prepareFingerprintProject(input);
  assertProjectFacts(project);
  await validatePreparedFingerprintProject(project, input);
  const lines = decode(sourceBytes).replace(/\r\n?/gu, "\n").split("\n");
  const footerStart = lines.indexOf("RUN SUMMARY (computed by script)");
  assert.ok(footerStart >= 0);
  const footer = lines.slice(footerStart);
  assert.equal(footer.filter((line) => /^\s*[A-Za-z][A-Za-z0-9_]*:/u.test(line)).length, 47);
  const retained = preparationArray(preparationRecord(project.chapters.at(-1)!.provenance).originalLines);
  assert.deepEqual(retained.slice(-footer.length), footer, "Terminal footer must remain verbatim");
  const serialized = await serializePreparedFingerprintProject(project, sha256);
  assert.equal(serialized.bytes.length, expected.byteLength, "FP02 serialized byteLength regression");
  assert.equal(serialized.contentHash, expected.contentHash, "FP02 contentHash regression");
  assert.equal(sha256(serialized.bytes), expected.contentHash);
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

export async function publishFp02PreparedPackage(
  outputDirectory: string, bytes: Uint8Array,
): Promise<"CREATED" | "ALREADY_EXISTS"> {
  const captured = Buffer.from(bytes);
  await mkdir(outputDirectory, { recursive: true });
  const stat = await lstat(outputDirectory);
  assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), "Prepared output directory must not be a link.");
  const output = join(outputDirectory, outputName);
  const verifyExisting = (saved: Buffer) =>
    assert.ok(saved.equals(captured), `FP02_OUTPUT_CONFLICT: existing output preserved: ${output}`);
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
    assert.equal(staged.length, captured.length);
    assert.equal(sha256(staged), sha256(captured));
    assert.ok(staged.equals(captured), "FP02 temporary read-back differs");
    try {
      // Unlike rename, link cannot overwrite a concurrently published file.
      await link(temporary, output);
    } catch (error) {
      if (!hasCode(error, "EEXIST")) throw error;
      const concurrent = await readExisting(output);
      assert.ok(concurrent !== null, "Concurrent FP02 output disappeared");
      verifyExisting(concurrent);
      return "ALREADY_EXISTS";
    }
    verifyExisting(await readFile(output));
    return "CREATED";
  } finally { await unlink(temporary); }
}

export async function runFp02PreparedImportPilot(
  root = process.cwd(), evidenceDirectory = process.env.BRM_CUVS_EVIDENCE_DIRECTORY,
) {
  assert.ok(evidenceDirectory, "BRM_CUVS_EVIDENCE_DIRECTORY is required.");
  const candidate = await prepareFp02Project(root, evidenceDirectory);
  let directory = root;
  for (const part of ["local-output", "fingerprint-provisioning", projectId, "prepared"]) {
    directory = join(directory, part);
    try { await mkdir(directory); } catch (error) { if (!hasCode(error, "EEXIST")) throw error; }
    const stat = await lstat(directory);
    assert.ok(stat.isDirectory() && !stat.isSymbolicLink(), `Output directory must not be a link: ${directory}`);
  }
  const publication = await publishFp02PreparedPackage(directory, candidate.bytes);
  const outputPath = join(directory, outputName);
  const saved = await readFile(outputPath);
  assert.equal(saved.length, expected.byteLength);
  assert.equal(sha256(saved), expected.contentHash);
  assert.ok(saved.equals(Buffer.from(candidate.bytes)));
  assert.deepEqual(json(saved), candidate.project, "Saved Prepared JSON differs from the validated project");

  const rerun = await prepareFp02Project(root, evidenceDirectory);
  assert.ok(saved.equals(Buffer.from(rerun.bytes)), "Saved-versus-rerun byte equality failed");
  assert.equal(rerun.contentHash, sha256(saved));
  assert.equal(rerun.project.packageIdentity, candidate.project.packageIdentity);
  assert.deepEqual(rerun.project.chapters.map((chapter) => chapter.artifactKey),
    candidate.project.chapters.map((chapter) => chapter.artifactKey));
  return {
    status: "FP02_PREPARED_PUBLICATION_PASS", publication, outputPath,
    chapters: 70, steps: 499, packageIdentity: candidate.project.packageIdentity,
    contentHash: sha256(saved), byteLength: saved.length, savedVersusRerun: "IDENTICAL",
    databaseWrites: 0,
  } as const;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    assert.equal(process.argv.slice(2).length, 0, "FP02 preparation accepts no paths or options.");
    console.log(JSON.stringify(await runFp02PreparedImportPilot(), null, 2));
  } catch (error) {
    console.error("FP02_PREPARED_PUBLICATION_FAILED", error);
    process.exitCode = 1;
  }
}
