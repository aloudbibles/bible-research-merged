/// <reference types="node" />
import assert from "node:assert/strict";
import { constants } from "node:fs";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { getFingerprintsForPassage } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { canonicalFingerprintJson, fingerprintJson } from "../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import {
  comparePreparedFingerprintSemantics, projectNormalizedImport, type ProjectionChapter,
} from "../../src/core/fingerprint/import/projectPreparedFingerprintImport.js";
import { workAwareArtifactKey } from "../../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import { initializeSqlJs } from "../../src/platform/sqlite/initializeSqlJs.js";
import { FINGERPRINT_SCHEMA_VERSION, SqliteFingerprintRepository } from "../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { kjvHash, prepareKjvCorpus, type KjvPrepared } from "./kjvNativeCorpus.js";

const outputDirectory = join(process.cwd(), "local-output", "fingerprint-provisioning", "kjv-native");
const assetDirectory = join(process.cwd(), "assets", "fingerprint", "kjv");
const assetName = "brm-fingerprint-kjv.sqlite";
const manifestName = "brm-fingerprint-kjv.manifest.json";
const representative = ["Gen", "Josh", "Ps", "Isa", "Matt", "Acts", "Rom", "Rev"];
const sha = async (bytes: Uint8Array) => kjvHash(bytes);
const clock = () => "2026-01-01T00:00:00.000Z";
function scalar(database: import("sql.js").Database, query: string): number {
  const value = database.exec(query)[0]?.values[0]?.[0];
  assert.ok(typeof value === "number", `Expected numeric SQLite result: ${query}`);
  return value;
}

export async function projectKjvPrepared(prepared: KjvPrepared) {
  const chapters: ProjectionChapter[] = [];
  for (const chapter of prepared.chapters) {
    const source = prepared.sources[chapter.sourceIndex - 1]!;
    const artifactKey = await workAwareArtifactKey("KJV",
      { bookCode: chapter.bookCode, chapter: chapter.chapter }, sha);
    chapters.push({
      artifactKey, generatorType: "AI", generatorIdentity: "KJV_GATE_B_SOURCE_CORPUS",
      semanticPayload: chapter,
      passage: {
        bookCode: chapter.bookCode, startChapter: chapter.chapter, endChapter: chapter.chapter,
        startVerse: 1, endVerse: chapter.endVerse,
        canonicalLabel: `${chapter.bookCode}.${chapter.chapter}.1-${chapter.bookCode}.${chapter.chapter}.${chapter.endVerse}`,
      },
      steps: chapter.steps.map((step): ProjectionChapter["steps"][number] => ({
        stepLabel: `S${String(step.stepOrder).padStart(2, "0")}`,
        stepOrder: step.stepOrder,
        sourceRange: step.sourceRange,
        sourceSummary: step.sourceSummary ?? "[No sourceSummary supplied in Gate B corpus]",
        actorObservation: step.actorRole, actionObservation: step.action, targetObservation: step.target,
        resultingStateObservation: step.stateChange, relationOrderObservation: step.relationToPrevious,
        preparedMetadata: fingerprintJson({
          originalSourceRange: step.originalSourceRange, sourceSummarySupplied: step.sourceSummary !== null,
          discourseMode: step.discourseMode, temporalOrientation: step.temporalOrientation,
          boundedFidelityCheck: step.boundedFidelityCheck, sourceLine: step.line,
        }),
        importMetadata: step.stepOrder === 1 ? {
          chapterMetadata: fingerprintJson({
            summary: chapter.summary, status: chapter.status, sourceArtifactIndex: source.index,
            sourceFileName: source.fileName, sourceSha256: source.sha256, chapterLine: chapter.line,
          }),
          packageMetadata: fingerprintJson({
            packageIdentity: prepared.packageIdentity, corpus: prepared.corpus, manifest: prepared.manifest,
          }),
        } : {},
      })),
    });
  }
  const importIdentity = kjvHash(new TextEncoder().encode(canonicalFingerprintJson({
    domain: "BRM_KJV_NATIVE_IMPORT_V1", packageIdentity: prepared.packageIdentity,
  })));
  return projectNormalizedImport(chapters, {
    workCode: "KJV", languageCode: "en-UK", sourceVersion: null,
    contentHash: prepared.scriptureContentSha256,
  }, importIdentity, { sha256: sha, clock });
}

async function validateAsset(bytes: Uint8Array, prepared: KjvPrepared,
  projection: Awaited<ReturnType<typeof projectKjvPrepared>>, wasmBinary: Uint8Array) {
  const runtime = await initializeSqlJs(wasmBinary);
  const db = new runtime.Database(bytes);
  try {
    assert.deepEqual(db.exec("PRAGMA integrity_check")[0]?.values, [["ok"]]);
    assert.deepEqual(db.exec("PRAGMA foreign_key_check"), []);
    assert.equal(scalar(db, "PRAGMA user_version"), FINGERPRINT_SCHEMA_VERSION);
    assert.equal(scalar(db, "PRAGMA application_id"), 0x42524650);
    assert.equal(scalar(db, "SELECT count(*) FROM fingerprint_artifact"), 1189);
    assert.equal(scalar(db, "SELECT count(*) FROM fingerprint_revision"), 1189);
    assert.equal(scalar(db, "SELECT count(*) FROM fingerprint_step"), 5361);
    assert.equal(scalar(db, "SELECT count(*) FROM concept_resolution"), 5361 * 5);
    assert.equal(scalar(db, "SELECT count(*) FROM passage"), 1189);
    assert.equal(scalar(db, "SELECT count(*) FROM textual_witness_ref WHERE work_code = 'KJV'"), 1189);
    assert.equal(scalar(db, "SELECT count(*) FROM fingerprint_step s LEFT JOIN fingerprint_revision r ON s.revision_id = r.revision_id WHERE r.revision_id IS NULL"), 0);
    assert.equal(scalar(db, "SELECT count(*) FROM (SELECT revision_id, step_order FROM fingerprint_step GROUP BY revision_id, step_order HAVING count(*) > 1)"), 0);
  } finally { db.close(); }
  const reader = await SqliteFingerprintRepository.open({ databaseBytes: bytes, wasmBinary });
  try {
    const loaded = [];
    for (const draft of projection.drafts) {
      const result = await getFingerprintsForPassage(reader, {
        workCode: "KJV", passage: {
          bookCode: draft.passage.bookCode, startChapter: draft.passage.startChapter,
          startVerse: 1, endChapter: draft.passage.endChapter, endVerse: draft.passage.endVerse,
        },
      });
      assert.equal(result.fingerprints.length, 1, draft.passage.canonicalLabel);
      assert.equal(result.fingerprints[0]!.revisions[0]!.steps.length, draft.steps.length);
      const revisionId = result.fingerprints[0]!.revisions[0]!.revisionId;
      const persisted = await reader.loadRevision(revisionId);
      assert.ok(persisted, `Missing persisted Revision ${revisionId}`);
      loaded.push(persisted);
      if (representative.includes(draft.passage.bookCode) && draft.passage.startChapter === 1) {
        assert.equal(result.fingerprints[0]!.revisions[0]!.witness.workCode, "KJV");
        assert.ok(result.fingerprints[0]!.revisions[0]!.steps.every((step) =>
          step.sourceSummary.length > 0 && step.actorObservation.length > 0));
      }
    }
    assert.ok(comparePreparedFingerprintSemantics(projection.drafts, loaded),
      "Prepared-to-reloaded SQLite semantics differ");
    assert.equal(prepared.chapters.length, loaded.length);
  } finally { await reader.dispose(); }
}

export async function runKjvNativeAsset(inputDirectory: string, publish: boolean) {
  const corpusBytes = await readFile(join(inputDirectory, "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B.txt"));
  const manifestBytes = await readFile(join(inputDirectory, "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B-MANIFEST.txt"));
  const { prepared, bytes: preparedBytes, sha256: preparedSha256 } = prepareKjvCorpus(corpusBytes, manifestBytes);
  await mkdir(outputDirectory, { recursive: true });
  const preparedPath = join(outputDirectory, "KJV-BRM-PREPARED-PROJECT-V1.json");
  try {
    await writeFile(preparedPath, preparedBytes, { flag: "wx" });
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "EEXIST")) throw error;
  }
  assert.equal(kjvHash(await readFile(preparedPath)), preparedSha256);
  const replay = prepareKjvCorpus(corpusBytes, manifestBytes);
  assert.ok(Buffer.from(replay.bytes).equals(Buffer.from(preparedBytes)));
  if (!publish) return { preparedSha256, packageIdentity: prepared.packageIdentity, preparedPath };

  const wasmBinary = await readFile(join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm"));
  const projection = await projectKjvPrepared(prepared);
  const repository = await SqliteFingerprintRepository.open({ wasmBinary });
  let bytes: Uint8Array;
  try {
    const result = await repository.appendInitialRevisionsAtomically(projection.drafts);
    assert.equal(result.status, "APPENDED");
    bytes = await repository.exportDatabase();
  } finally { await repository.dispose(); }
  const disposable = join(outputDirectory, "brm-fingerprint-kjv.disposable.sqlite");
  await writeFile(disposable, bytes, { flag: "wx" });
  assert.equal(kjvHash(await readFile(disposable)), kjvHash(bytes));
  await validateAsset(bytes, prepared, projection, wasmBinary);
  const assetSha256 = kjvHash(bytes);
  const manifest = {
    format: "BRMNativeFingerprintAsset", version: 1, workCode: "KJV", locale: "en-UK",
    assetFileName: assetName, byteLength: bytes.byteLength, sha256: assetSha256,
    corpus: prepared.corpus, sourceManifest: prepared.manifest, preparedPackageIdentity: prepared.packageIdentity,
    preparedSha256, bookCount: CANONICAL_BOOKS.length, chapterCount: prepared.chapters.length,
    stepCount: prepared.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0),
    schemaVersion: FINGERPRINT_SCHEMA_VERSION, validation: "PASS",
  };
  await mkdir(assetDirectory, { recursive: true });
  await copyFile(disposable, join(assetDirectory, assetName), constants.COPYFILE_EXCL);
  assert.equal(kjvHash(await readFile(join(assetDirectory, assetName))), assetSha256);
  await writeFile(join(assetDirectory, manifestName), `${JSON.stringify(manifest, null, 2)}\n`, { flag: "wx" });
  return { ...manifest, preparedPath, disposable };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const inputDirectory = process.env.BRM_KJV_CORPUS_DIRECTORY;
    assert.ok(inputDirectory, "BRM_KJV_CORPUS_DIRECTORY is required");
    assert.ok(process.argv.includes("--prepare") || process.argv.includes("--accept"),
      "Use --prepare or --accept");
    console.log(JSON.stringify(await runKjvNativeAsset(inputDirectory, process.argv.includes("--accept")), null, 2));
  } catch (error) {
    console.error("KJV_NATIVE_FINGERPRINT_ASSET_01_NOT_VALIDATED", error);
    process.exitCode = 1;
  }
}
