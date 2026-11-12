import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import {
  BRM_IMPORT_PRESSURE, classifyPreparedFingerprintConflict, comparePreparedFingerprintSemantics,
  projectPreparedFingerprintImport, type PreparedProjectProjectionInput,
} from "../../../src/core/fingerprint/import/projectPreparedFingerprintImport";
import {
  prepareFingerprintProject, serializePreparedFingerprintProject, type PreparedFingerprintProjectV1,
} from "../../../src/core/fingerprint/preparation/prepareFingerprintProject";
import type { ScriptureEvidenceChapter, ScriptureVerseText } from "../../../src/core/fingerprint/preparation/scriptureEvidence";
import { fingerprintJson } from "../../../src/core/fingerprint/fingerprintPersistenceValidation";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository";
import { fixture, encode, hash } from "../../core/fingerprint/preparation/fixtureFactory";
import { assertDisposableFingerprintPath } from "../../../scripts/validate-fingerprint-sqlite-import";
import { validateFp02SqliteImport } from "../../../scripts/validate-fp02-sqlite-import";

let input: PreparedProjectProjectionInput;
let project: PreparedFingerprintProjectV1;
let projection: Awaited<ReturnType<typeof projectPreparedFingerprintImport>>;
const repositories: SqliteFingerprintRepository[] = [];
const temporaryDirectories: string[] = [];
async function open(bytes?: Uint8Array) {
  const repository = await SqliteFingerprintRepository.open({
    databaseBytes: bytes,
    wasmBinary: new Uint8Array(await readFile(new URL("../../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url))),
  });
  repositories.push(repository);
  return repository;
}
async function temporaryDirectory() {
  const directory = await mkdtemp(join(tmpdir(), "brm-prepared-project-import-test-"));
  temporaryDirectories.push(directory);
  return directory;
}

beforeAll(async () => {
  let chapterIndex = 0;
  const base = await fixture({ index: 1, transform: (source) =>
    source.replace(/S01\nsourceRange: ([^\n]+):1-2\n([\s\S]*?)(?=CHAPTER_FIDELITY_RESULT: PASS)/gu,
      (_block, reference: string, fields: string) => {
        const count = chapterIndex++ < 9 ? 8 : 7;
        return Array.from({ length: count }, (_, index) =>
          `S${String(index + 1).padStart(2, "0")}\nsourceRange: ${reference}:${index + 1}\n` +
          fields.replace("relationToPrevious: START", `relationToPrevious: ${index === 0 ? "START" : "CONTINUATION"}`),
        ).join("");
      }),
  });
  const readChapter = (bookCode: string, chapter: number): ScriptureEvidenceChapter => {
    if (bookCode !== "Num" && bookCode !== "Deut") return base.evidence.readChapter(bookCode, chapter);
    const count = bookCode === "Num" && chapter <= 9 ? 8 : 7;
    return {
      identity: { workCode: "CUVS", bookCode, chapter, verseCount: count },
      verses: Array.from({ length: count }, (_, index): ScriptureVerseText => ({
        identity: { workCode: "CUVS", bookCode, chapter, verse: index + 1 },
        state: "PRESENT_TEXT", text: `Synthetic verse ${index + 1}`,
      })),
      rawChapterContentHash: hash(encode(`synthetic ${bookCode}.${chapter}`)),
    };
  };
  const preparation = {
    ...base.inputs[1]!,
    evidence: {
      ...base.evidence, readChapter,
      chapterContentHash: (book: string, chapter: number) => readChapter(book, chapter).rawChapterContentHash,
    },
  };
  project = await prepareFingerprintProject(preparation);
  const serialized = await serializePreparedFingerprintProject(project, hash);
  input = {
    preparedBytes: serialized.bytes, preparedPackageSha256: serialized.contentHash, preparation,
    generator: { generatorType: "AI", generatorIdentity: "SYNTHETIC_GENERATOR" }, languageCode: "zh-Hans",
    sha256: hash, clock: () => "2026-11-13T00:00:00Z",
  };
  projection = await projectPreparedFingerprintImport(input);
});
afterEach(async () => {
  await Promise.all(repositories.splice(0).map((repository) => repository.dispose()));
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

describe("Prepared Project V1 existing persistence projection", () => {
  it("projects the synthetic FP02 70/499 shape, preserving every key, observation, order and provenance", () => {
    expect(projection.drafts).toHaveLength(70);
    expect(projection.drafts.flatMap((draft) => draft.steps)).toHaveLength(499);
    expect(new Set(projection.drafts.map((draft) => draft.artifactKey)).size).toBe(70);
    for (const [index, draft] of projection.drafts.entries()) {
      const chapter = project.chapters[index]!;
      expect(draft.artifactKey).toBe(chapter.artifactKey);
      expect(draft.witness).toMatchObject({
        workCode: "CUVS", languageCode: "zh-Hans", sourceVersion: null,
        contentHash: project.scriptureEvidenceIdentity.content.sha256,
      });
      expect(draft.passage).toMatchObject({
        bookCode: chapter.bookCode, startChapter: chapter.chapter, endChapter: chapter.chapter,
        startVerse: 1, endVerse: chapter.verseIdentities.at(-1),
      });
      const { steps: _steps, ...metadata } = chapter;
      const { chapters: _chapters, ...packageMetadata } = project;
      expect(draft.steps[0]!.extension).toMatchObject({
        brmPreparedImport: { chapterMetadata: metadata, packageMetadata,
          preparedPackageSha256: input.preparedPackageSha256 },
      });
      for (const [stepIndex, stored] of draft.steps.entries()) {
        const prepared = chapter.steps[stepIndex]!;
        expect(stored).toMatchObject({
          stepLabel: prepared.stepLabel, stepOrder: prepared.stepOrder,
          sourceRange: prepared.sourceRange, sourceSummary: prepared.sourceSummary,
          actorObservation: prepared.actorObservation, actionObservation: prepared.actionObservation,
          targetObservation: prepared.targetObservation, resultingStateObservation: prepared.resultingStateObservation,
          relationOrderObservation: prepared.relationOrderObservation,
          multiActionPressure: false, multiParticipantPressure: false, granularityPressure: false,
          extension: { prepared, brmPreparedImport: { pressureAssessment: BRM_IMPORT_PRESSURE } },
        });
        expect(stored.resolutions.map((resolution) => resolution.fieldCode)).toEqual([
          "ACTOR_ROLE", "ACTION", "TARGET_ROLE", "RESULTING_STATE", "ORDERING",
        ]);
        expect(stored.resolutions.every((resolution) =>
          resolution.resolutionOutcome === "UNRESOLVED_OBSERVATION" &&
          resolution.selectedConceptCode === null && resolution.proposal === null)).toBe(true);
      }
    }
  });

  it("fails closed on raw-byte, rehashed payload and currently changed source evidence", async () => {
    await expect(projectPreparedFingerprintImport({ ...input, preparedPackageSha256: "0".repeat(64) }))
      .rejects.toThrow("PREPARED_PACKAGE_HASH_MISMATCH");
    const changed = encode(JSON.stringify({ ...project, chapters: project.chapters.slice(1) }));
    await expect(projectPreparedFingerprintImport({
      ...input, preparedBytes: changed, preparedPackageSha256: hash(changed),
    })).rejects.toThrow("PREPARED_PACKAGE_STALE");
    await expect(projectPreparedFingerprintImport({
      ...input, preparation: { ...input.preparation,
        sources: input.preparation.sources.map((source) => ({ ...source, bytes: encode("changed") })) },
    })).rejects.toThrow("SOURCE_ARTIFACT_HASH_MISMATCH");
  });

  it("roundtrips all 70 Artifacts and 499 Steps through a saved SQLite file and a fresh instance", async () => {
    const repository = await open();
    const result = await repository.appendInitialRevisionsAtomically(projection.drafts);
    expect(result.status).toBe("APPENDED");
    if (result.status !== "APPENDED") throw new Error("Initial import failed.");
    expect(comparePreparedFingerprintSemantics(projection.drafts, result.revisions)).toBe(true);
    const bytes = await repository.exportDatabase();
    await repository.dispose();
    const path = join(await temporaryDirectory(), "synthetic-fp02.sqlite");
    await writeFile(path, bytes, { flag: "wx" });
    const reopened = await open(new Uint8Array(await readFile(path)));
    const loaded = [];
    for (const original of result.revisions) {
      loaded.push(await reopened.loadRevision(original.revision.revisionId));
    }
    expect(loaded).toEqual(result.revisions);
  }, 30000);

  it("treats reprojected reimport as byte-exact no-op and rejects conflict on an isolated target copy", async () => {
    const repository = await open();
    const drafts = projection.drafts.slice(0, 1);
    const result = await repository.appendInitialRevisionsAtomically(drafts);
    expect(result.status).toBe("APPENDED");
    const bytes = await repository.exportDatabase();
    const reopened = await open(bytes);
    const later = await projectPreparedFingerprintImport({ ...input, clock: () => "2026-11-14T00:00:00Z" });
    expect(later.importIdentity).toBe(projection.importIdentity);
    const repeatedDrafts = later.drafts.slice(0, 1);
    const before = await reopened.exportDatabase();
    const repeated = await reopened.appendInitialRevisionsAtomically(repeatedDrafts);
    expect(repeated.status).toBe("TARGET_HISTORY_EXISTS");
    if (repeated.status !== "TARGET_HISTORY_EXISTS") throw new Error("Unexpected repeated import.");
    expect(classifyPreparedFingerprintConflict(repeatedDrafts, repeated.existing)).toBe("ALREADY_IMPORTED");
    expect(repeated.existing.every((entry) => entry.revisions.length === 1)).toBe(true);
    expect(hash(await reopened.exportDatabase())).toBe(hash(before));
    const isolated = await open(bytes);
    const changed = drafts.map((draft, index) => index === 0 ? {
      ...draft, steps: draft.steps.map((step, stepIndex) => stepIndex === 0
        ? { ...step, extension: fingerprintJson({ conflicting: true }) } : step),
    } : draft);
    const prior = await isolated.exportDatabase();
    const conflict = await isolated.appendInitialRevisionsAtomically(changed);
    expect(conflict.status).toBe("TARGET_HISTORY_EXISTS");
    if (conflict.status !== "TARGET_HISTORY_EXISTS") throw new Error("Conflict silently imported.");
    expect(classifyPreparedFingerprintConflict(changed, conflict.existing)).toBe("CORRECTED_IMPORT_REQUIRES_AUTHORIZATION");
    expect(hash(await isolated.exportDatabase())).toBe(hash(prior));
  }, 30000);

  it("allows only the fixed FP02 disposable path and preserves existing database bytes", async () => {
    const root = await temporaryDirectory();
    const path = join(root, "local-output", "fingerprint-provisioning", "fp-provisioning-02",
      "sqlite-validation", "FP-PROVISIONING-02-BRM-IMPORT-TEST.sqlite");
    await expect(assertDisposableFingerprintPath(root, path, "FP-PROVISIONING-02")).resolves.toBeUndefined();
    await expect(assertDisposableFingerprintPath(root, path)).rejects.toThrow("DISPOSABLE_PATH_REJECTED");
    await expect(assertDisposableFingerprintPath(root, join(root, "production.sqlite"), "FP-PROVISIONING-02"))
      .rejects.toThrow("DISPOSABLE_PATH_REJECTED");
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, "preserve existing database");
    await expect(validateFp02SqliteImport(root, "unused")).rejects.toThrow("DATABASE_FILE_ALREADY_EXISTS");
    expect(await readFile(path, "utf8")).toBe("preserve existing database");
  });
});
