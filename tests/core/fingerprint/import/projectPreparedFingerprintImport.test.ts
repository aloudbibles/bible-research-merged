import { describe, expect, it } from "vitest";
import {
  BRM_IMPORT_MAPPING, BRM_IMPORT_PRESSURE, projectPreparedFingerprintImport,
  fingerprintRevisionSemantics,
} from "../../../../src/core/fingerprint/import/projectPreparedFingerprintImport";
import {
  canonicalFingerprintJson, validateFingerprintRevisionDraft,
} from "../../../../src/core/fingerprint/fingerprintPersistenceValidation";
import { projectionFixture, withPrepared } from "./fixtureFactory";

describe("Prepared persistence projection", () => {
  it("projects 117 independent initial drafts and 2,425 unresolved observations without QC promotion", async () => {
    const { prepared, input } = projectionFixture();
    const result = await projectPreparedFingerprintImport(input);
    expect(result.drafts).toHaveLength(117);
    expect(result.drafts.flatMap((draft) => draft.steps)).toHaveLength(485);
    expect(result.drafts.flatMap((draft) => draft.steps.flatMap((step) => step.resolutions))).toHaveLength(2425);
    const ids = new Set<string>();
    for (const [index, draft] of result.drafts.entries()) {
      expect(draft.artifactKey).toBe(prepared.chapters[index]!.artifact.artifactKey);
      expect(draft).toMatchObject({
        methodCode: "FP_EFFICIENT_EXTRACTION", contractVersion: BRM_IMPORT_MAPPING,
        generationStatus: "COMPLETED", usabilityJudgment: null, parentRevisionId: null, supersedesRevisionId: null,
        witness: prepared.witness,
        vocabulary: { snapshotCode: "BRM_FP_UNRESOLVED_OBSERVATION_ONLY", snapshotVersion: "1",
          definition: { generatorVocabularyClaim: false, concepts: [] } },
      });
      for (const step of draft.steps) {
        ids.add(step.stepId);
        expect(step).toMatchObject({
          uncertainty: null, multiActionPressure: false, multiParticipantPressure: false, granularityPressure: false,
          extension: { brmPreparedImport: { pressureAssessment: BRM_IMPORT_PRESSURE } },
        });
        expect(step.resolutions.map((entry) => entry.fieldCode)).toEqual([
          "ACTOR_ROLE", "ACTION", "TARGET_ROLE", "RESULTING_STATE", "ORDERING",
        ]);
        for (const resolution of step.resolutions) {
          ids.add(resolution.resolutionId);
          expect(resolution).toMatchObject({
            resolutionOutcome: "UNRESOLVED_OBSERVATION", selectedConceptCode: null, alternatives: [], proposal: null,
          });
        }
        if (step.stepOrder !== 1) {
          expect(step.extension).not.toHaveProperty("brmPreparedImport.chapterMetadata");
        }
      }
    }
    expect(ids.size).toBe(2910);
    expect(new Set(result.drafts.map((draft) => canonicalFingerprintJson(draft.vocabulary))).size).toBe(1);
  });

  it("retains complete nested unknown fields, BFC, source coordinates and chapter/package evidence", async () => {
    const { prepared, input } = projectionFixture();
    const original = prepared.chapters[0]!;
    const step = original.revision.steps[0]!;
    const changed = { ...prepared, guideVersion: "synthetic-guide",
      witness: { ...prepared.witness, futureWitness: { value: "retained only as provenance" } },
      chapters: [{ ...original, futureChapter: "retained",
        passage: { ...original.passage, futurePassage: { value: "retained only as provenance" } }, revision: {
        ...original.revision, steps: [{ ...step, futureStep: { value: 7 }, extension: {
          ...step.extension, importerKey: "must not overwrite", futureUnknown: [null, "", false],
        } }, ...original.revision.steps.slice(1)],
      } }, ...prepared.chapters.slice(1)] };
    const result = await projectPreparedFingerprintImport(withPrepared(input, changed));
    expect(result.drafts[0]!.steps[0]!.extension).toMatchObject({
      prepared: {
        canonicalRange: step.canonicalRange, generatorSelfCheck: step.generatorSelfCheck,
        originalExtension: { importerKey: "must not overwrite", futureUnknown: [null, "", false] },
        unmappedFields: { futureStep: { value: 7 } }, source: { ...step.source, sourceId: original.source.sourceId },
      },
      brmPreparedImport: {
        chapterMetadata: { passage: { futurePassage: { value: "retained only as provenance" } },
          revision: { chapterSummary: original.revision.chapterSummary, qcState: original.revision.qcState },
          unmappedFields: { futureChapter: "retained" } },
        packageMetadata: { guideVersion: "synthetic-guide", parser: prepared.parser,
          witness: { futureWitness: { value: "retained only as provenance" } } },
        preparedPackageSha256: withPrepared(input, changed).evidence.preparedPackageSha256,
        manifestMetadata: { sha256: input.evidence.sourceSelectionManifestSha256 },
        corpusMetadata: { sha256: input.evidence.corpusSha256 },
        sourceEvidence: { sourceId: original.source.sourceId, fileName: original.source.fileName,
          fileSha256: original.source.fileSha256, byteLength: 1000,
          chapterLineStart: 1, chapterLineEnd: 100 },
      },
    });
  });

  it("keeps runtime timestamps out of deterministic identity and distinguishes false plus NOT_ASSESSED from assessed false", async () => {
    const { input } = projectionFixture();
    const first = await projectPreparedFingerprintImport(input);
    const later = await projectPreparedFingerprintImport({ ...input, clock: () => "2026-11-12T00:00:00Z" });
    expect(first.importIdentity).toBe(later.importIdentity);
    expect(first.drafts[0]!.createdAt).not.toBe(later.drafts[0]!.createdAt);
    expect(fingerprintRevisionSemantics(first.drafts[0]!)).toEqual(fingerprintRevisionSemantics(later.drafts[0]!));
    const assessed = validateFingerprintRevisionDraft(JSON.parse(
      canonicalFingerprintJson(first.drafts[0]!).replaceAll('"NOT_ASSESSED"', '"ASSESSED"'),
    ));
    expect(assessed.steps[0]).toMatchObject({
      multiActionPressure: false, multiParticipantPressure: false, granularityPressure: false,
    });
    expect(fingerprintRevisionSemantics(first.drafts[0]!)).not.toEqual(fingerprintRevisionSemantics(assessed));
    const changed = new Uint8Array(input.preparedBytes.length + 1);
    changed.set(input.preparedBytes);
    changed[changed.length - 1] = 32;
    const result = await projectPreparedFingerprintImport({
      ...input, preparedBytes: changed, evidence: { ...input.evidence, preparedPackageSha256: await input.sha256(changed) },
    });
    expect(result.importIdentity).not.toBe(first.importIdentity);
    expect(result.drafts[0]!.steps[0]!.stepId).not.toBe(first.drafts[0]!.steps[0]!.stepId);
  });

  it.each(["preparedPackageSha256", "sourceSelectionManifestSha256", "corpusSha256"] as const)(
    "rejects mismatched %s before producing drafts", async (field) => {
      const { input } = projectionFixture();
      const code = { preparedPackageSha256: "PREPARED_PACKAGE_HASH_MISMATCH",
        sourceSelectionManifestSha256: "MANIFEST_HASH_MISMATCH", corpusSha256: "CORPUS_HASH_MISMATCH" }[field];
      await expect(projectPreparedFingerprintImport({
        ...input, evidence: { ...input.evidence, [field]: "0".repeat(64) },
      })).rejects.toMatchObject({ diagnostics: [expect.objectContaining({ code })] });
    },
  );

  it("rejects unverified source evidence, invalid status, counts, sequence and line bounds", async () => {
    const { prepared, input } = projectionFixture();
    await expect(projectPreparedFingerprintImport({ ...input, evidence: {
      ...input.evidence, sources: input.evidence.sources.map((source) => ({ ...source, fileSha256: "0".repeat(64) })),
    } })).rejects.toHaveProperty("diagnostics", expect.arrayContaining([expect.objectContaining({ code: "SOURCE_HASH_MISMATCH" })]));
    await expect(projectPreparedFingerprintImport(withPrepared(input, { ...prepared, status: "REJECTED" })))
      .rejects.toHaveProperty("diagnostics", expect.arrayContaining([expect.objectContaining({ code: "PREPARED_STATUS_NOT_VALID" })]));
    const first = prepared.chapters[0]!;
    const damaged = { ...prepared, chapters: [{ ...first, revision: {
      ...first.revision, steps: [{ ...first.revision.steps[0]!, stepLabel: "S09", source: {
        ...first.revision.steps[0]!.source, lineEnd: 101,
      } }],
    } }, ...prepared.chapters.slice(2)] };
    await expect(projectPreparedFingerprintImport(withPrepared(input, damaged)))
      .rejects.toHaveProperty("diagnostics", expect.arrayContaining(
        ["CHAPTER_COUNT_MISMATCH", "STEP_COUNT_MISMATCH", "STEP_SEQUENCE_INVALID", "SOURCE_RANGE_INVALID"]
          .map((code) => expect.objectContaining({ code })),
      ));
  });

  it("rejects duplicate passages, unsupported parsers, cross-chapter ranges and complete-coverage violations", async () => {
    const { prepared, input } = projectionFixture();
    const first = prepared.chapters[0]!;
    const damage = (steps: unknown) => ({
      ...prepared, chapters: [{ ...first, revision: { ...first.revision, steps } }, ...prepared.chapters.slice(1)],
    });
    for (const [changed, code] of [
      [{ ...prepared, parser: { ...prepared.parser, version: "unsupported" } }, "PREPARED_PACKAGE_INVALID"],
      [{ ...prepared, chapters: [first, first, ...prepared.chapters.slice(2)] }, "PASSAGE_DUPLICATE"],
      [damage(first.revision.steps.map((step, index) => index === 0
        ? { ...step, sourceRange: "Genesis 2:1" } : step)), "SOURCE_RANGE_INVALID"],
      [damage(first.revision.steps.map((step, index) => index === 1
        ? { ...step, sourceRange: "Genesis 1:1", canonicalRange: { startVerse: 1, endVerse: 1 } } : step)), "COVERAGE_OVERLAP"],
    ] as const) {
      await expect(projectPreparedFingerprintImport(withPrepared(input, changed)))
        .rejects.toHaveProperty("diagnostics", expect.arrayContaining([expect.objectContaining({ code })]));
    }
  });
});
