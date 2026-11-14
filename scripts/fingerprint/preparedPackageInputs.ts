/// <reference types="node" />
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import {
  failFingerprintImport, PreparedFingerprintImportError,
  type PreparedFingerprintProjectionInput, type PreparedProjectProjectionInput,
} from "../../src/core/fingerprint/import/projectPreparedFingerprintImport.js";
import { canonicalFingerprintJson } from "../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import {
  GROK_FINGERPRINT_PROVISIONING_PROJECTS,
} from "../../src/application/fingerprint/fingerprintProvisioningProjects.js";
import { readSourceSelectionManifest } from "../../src/core/fingerprint/import/sourceSelectionManifest.js";
import { buildScriptureChapterIndex } from "../../src/core/fingerprint/import/scriptureChapterIndex.js";
import {
  preparationRecord, type PreparationSourceSelectionV1,
} from "../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import { validatePreparationSourceSelection } from "../../src/core/fingerprint/preparation/preparationSourceAuthority.js";
import { validatePreparedFingerprintProject } from "../../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import type { ScriptureEvidence } from "../../src/core/fingerprint/preparation/scriptureEvidence.js";

export const FP01_INPUT_HASHES = Object.freeze({
  prepared: "1de50265fe321ddf2e068edaf12120231b9fdb5a6a6655b50a3d3525c78f51c2",
  manifest: "6d740afee10071ff790f848ad6d0ce34e00639491134059ec56b5f3e3271da5d",
  corpus: "a2dd8e57b358cf0a720441fb4174dacf67e799be67bf4660cda051324654682e",
});
export const FP02_PREPARED_IDENTITY = Object.freeze({
  byteLength: 10405292,
  sha256: "05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921",
  packageIdentity: "07140c2cca1b3328c59148dc4cb4b19ffd016c2100a4ba46125c1e3e9fa56bde",
});
export const fingerprintInputHash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const json = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
function check(condition: boolean, code: string, message: string): asserts condition {
  if (!condition) failFingerprintImport(code, message);
}
function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function equal(actual: unknown, expected: unknown): void {
  check(canonicalFingerprintJson(actual) === canonicalFingerprintJson(expected),
    "PREPARED_INPUT_IDENTITY_MISMATCH", "Complete input identity comparison failed.");
}

export async function loadFp01ProjectionInput(root: string) {
  const project = "FP-PROVISIONING-01";
  const hashes = FP01_INPUT_HASHES;
  const inputDirectory = join(root, "local-input", "fingerprint-provisioning", "fp-provisioning-01");
  const preparedDirectory = join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-01", "prepared");
  const preparedBytes = await readFile(join(preparedDirectory, `${project}-BRM-PREPARED-IMPORT-V1.json`));
  const manifestBytes = await readFile(join(inputDirectory, `${project}-SOURCE-SELECTION.json`));
  check(fingerprintInputHash(preparedBytes) === hashes.prepared, "PREPARED_PACKAGE_HASH_MISMATCH", "Frozen Prepared bytes changed.");
  check(fingerprintInputHash(manifestBytes) === hashes.manifest, "MANIFEST_HASH_MISMATCH", "Frozen manifest bytes changed.");
  const manifestResult = readSourceSelectionManifest(manifestBytes);
  if (!manifestResult.manifest) throw new PreparedFingerprintImportError(manifestResult.diagnostics);
  const manifest = manifestResult.manifest;
  const sources = [];
  for (const source of manifest.sources) {
    const bytes = await readFile(join(inputDirectory, source.path));
    check(fingerprintInputHash(bytes) === source.sha256, "SOURCE_HASH_MISMATCH", source.sourceId);
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    sources.push({ sourceId: source.sourceId, fileName: source.path.split(/[\\/]/u).at(-1)!,
      fileSha256: fingerprintInputHash(bytes), byteLength: bytes.byteLength,
      lineCount: text.replace(/\r\n?/gu, "\n").split("\n").length });
  }
  const witness = manifest.scriptureWitness;
  const corpusBytes = await readFile(join(inputDirectory, witness.corpusPath));
  check(fingerprintInputHash(corpusBytes) === hashes.corpus, "CORPUS_HASH_MISMATCH", "Supplied three-book corpus bytes changed.");
  const scripture = await buildScriptureChapterIndex({
    corpusBytes,
    sha256Record: await readFile(join(inputDirectory, witness.sha256RecordPath), "utf8"),
    validationEvidence: await readFile(join(inputDirectory, witness.validationPath), "utf8"),
  }, witness, fingerprintInputHash);
  if (scripture.diagnostics.length) throw new PreparedFingerprintImportError(scripture.diagnostics);
  equal(scripture.emptyVerses, [
    { bookCode: "Gen", chapter: 24, verse: 30 }, { bookCode: "Exod", chapter: 38, verse: 15 },
    { bookCode: "Lev", chapter: 3, verse: 15 },
  ]);
  const prepared = json(preparedBytes);
  const validation = json(await readFile(join(preparedDirectory, `${project}-BRM-PARSER-VALIDATION-V1.json`)));
  const preservation = json(await readFile(join(preparedDirectory, `${project}-BRM-SOURCE-PRESERVATION-V1.json`)));
  const summary = await readFile(join(preparedDirectory, `${project}-BRM-IMPORT-SUMMARY-V1.txt`), "utf8");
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
  equal(prepared.validation, { errors: validation.errors, warnings: validation.warnings });
  equal(prepared.sourceFiles, preservation.sources);
  const input: PreparedFingerprintProjectionInput = {
    preparedBytes, manifestBytes, evidence: { preparedPackageSha256: hashes.prepared,
      sourceSelectionManifestSha256: hashes.manifest, corpusSha256: hashes.corpus, sources, scripture },
    sha256: fingerprintInputHash, clock: () => new Date().toISOString(),
  };
  return { input, warnings: validation.warnings };
}

export async function loadGrokProjectionInput(
  root: string, cliName: string, openEvidence: () => Promise<ScriptureEvidence>,
) {
  const definition = GROK_FINGERPRINT_PROVISIONING_PROJECTS.find((entry) => entry.cliName === cliName);
  check(definition !== undefined, "PREPARED_INPUT_IDENTITY_MISMATCH", `Unknown Grok project ${cliName}.`);
  const projectId = definition.preparationProjectId;
  const expected = definition.prepared;
  const preparedBytes = await readFile(join(root, "local-output", "fingerprint-provisioning", projectId,
    "prepared", `${definition.resultProjectId}-BRM-PREPARED-PROJECT-V1.json`));
  check(preparedBytes.length === expected.byteLength && fingerprintInputHash(preparedBytes) === expected.sha256,
    "PREPARED_PACKAGE_HASH_MISMATCH", `${definition.resultProjectId} Prepared raw identity mismatch.`);
  const value = json(preparedBytes);
  const saved = preparationRecord(value);
  check(saved.packageIdentity === expected.packageIdentity && saved.projectId === projectId && saved.workCode === "CUVS",
    "PREPARED_INPUT_IDENTITY_MISMATCH", `${definition.resultProjectId} package identity mismatch.`);
  const authority = preparationRecord(saved.sourceAuthority);
  const evidence = await openEvidence();
  const selection = validatePreparationSourceSelection({
    format: "BRMPreparationSourceSelection", version: 1, workCode: saved.workCode,
    canonicalCatalogIdentity: evidence.identity.canonicalMappingIdentity,
    inventoryIdentity: authority.inventoryIdentity, scriptureEvidenceIdentity: saved.scriptureEvidenceIdentity,
    projects: [{
      projectId: authority.projectId, parserProfile: authority.parserProfile,
      sources: authority.sources, chapters: authority.chapters,
    }],
  } satisfies Record<keyof PreparationSourceSelectionV1, unknown>);
  const sources = await Promise.all(selection.projects[0]!.sources.map(async (source) => ({
    sourceId: source.sourceId,
    bytes: await readFile(join(root, "local-input", "fingerprint-provisioning", ...source.sourceId.split("/"))),
  })));
  const preparation = {
    projectId, selection, evidence, sha256: fingerprintInputHash, sources,
    inventoryBytes: await readFile(join(root, "local-output", "fingerprint-provisioning",
      "whole-bible-inventory", "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json")),
  };
  const project = await validatePreparedFingerprintProject(value, preparation);
  check(project.chapters.length === definition.chapters &&
    project.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0) === definition.steps,
  "PREPARED_INPUT_IDENTITY_MISMATCH", `${definition.resultProjectId} chapter/Step regression.`);
  const [first, last] = [project.orderedChapterIdentities[0]!, project.orderedChapterIdentities.at(-1)!];
  check(`${first.bookCode}.${first.chapter}` === definition.firstPassage &&
    `${last.bookCode}.${last.chapter}` === definition.lastPassage,
  "PREPARED_INPUT_IDENTITY_MISMATCH", `${definition.resultProjectId} ordered chapter span regression.`);
  check(new TextDecoder().decode(sources[0]!.bytes).split(/\r\n?|\n/u).includes("ANALYST: GROK_BOT"),
    "PREPARED_INPUT_IDENTITY_MISMATCH", "Explicit Grok generator declaration is missing from the source.");
  const input: PreparedProjectProjectionInput = {
    preparedBytes, preparedPackageSha256: expected.sha256, preparation,
    generator: { generatorType: "AI", generatorIdentity: "GROK_BOT" },
    languageCode: "zh-Hans", sha256: fingerprintInputHash, clock: () => new Date().toISOString(),
  };
  return { project, input };
}

export async function loadFp02ProjectionInput(root: string, openEvidence: () => Promise<ScriptureEvidence>) {
  const projectId = "fp-provisioning-02";
  const preparedBytes = await readFile(join(root, "local-output", "fingerprint-provisioning", projectId,
    "prepared", "FP-PROVISIONING-02-BRM-PREPARED-PROJECT-V1.json"));
  check(preparedBytes.length === FP02_PREPARED_IDENTITY.byteLength &&
    fingerprintInputHash(preparedBytes) === FP02_PREPARED_IDENTITY.sha256,
  "PREPARED_PACKAGE_HASH_MISMATCH", "FP02 Prepared raw identity mismatch.");
  const value = json(preparedBytes);
  const saved = preparationRecord(value);
  check(saved.packageIdentity === FP02_PREPARED_IDENTITY.packageIdentity &&
    saved.projectId === projectId && saved.workCode === "CUVS",
  "PREPARED_INPUT_IDENTITY_MISMATCH", "FP02 package identity mismatch.");
  const authority = preparationRecord(saved.sourceAuthority);
  const evidence = await openEvidence();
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
    projectId, selection, evidence, sha256: fingerprintInputHash,
    inventoryBytes: await readFile(join(root, "local-output", "fingerprint-provisioning",
      "whole-bible-inventory", "WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json")),
    sources: await Promise.all(selection.projects[0]!.sources.map(async (source) => ({
      sourceId: source.sourceId,
      bytes: await readFile(join(root, "local-input", "fingerprint-provisioning", ...source.sourceId.split("/"))),
    }))),
  };
  const project = await validatePreparedFingerprintProject(value, preparation);
  check(project.chapters.length === 70 &&
    project.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0) === 499,
  "PREPARED_INPUT_IDENTITY_MISMATCH", "FP02 chapter/Step regression.");
  equal(project.orderedChapterIdentities[0], { bookCode: "Num", chapter: 1 });
  equal(project.orderedChapterIdentities.at(-1), { bookCode: "Deut", chapter: 34 });
  const provenance = preparationRecord(project.chapters[0]!.provenance);
  check(Array.isArray(provenance.originalLines) && provenance.originalLines.includes("ANALYST: GROK_BOT"),
    "PREPARED_INPUT_IDENTITY_MISMATCH", "Explicit FP02 generator declaration is missing.");
  const input: PreparedProjectProjectionInput = {
    preparedBytes, preparedPackageSha256: FP02_PREPARED_IDENTITY.sha256, preparation,
    generator: { generatorType: "AI", generatorIdentity: "GROK_BOT" },
    languageCode: "zh-Hans", sha256: fingerprintInputHash, clock: () => new Date().toISOString(),
  };
  return { project, input };
}
