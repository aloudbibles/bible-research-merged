import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { expect, it } from "vitest";
import manifest from "../../../assets/fingerprint/kjv/brm-fingerprint-kjv.manifest.json";
import { getFingerprintsForPassage } from "../../../src/application/fingerprint/getFingerprintsForPassage.js";
import {
  parseKjvToJndFingerprintProjectionGuide,
  projectKjvToJndFingerprint,
} from "../../../src/application/fingerprint/kjvToJndFingerprintProjection.js";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";

it("reads native KJV Fingerprints from the published hash-bound asset across canonical divisions", async () => {
  const bytes = await readFile(join(
    process.cwd(), "macos-build-assets", "m2b1-b5-light", "assets", manifest.assetFileName,
  ));
  expect(bytes.byteLength).toBe(manifest.byteLength);
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(manifest.sha256);
  expect(manifest).toMatchObject({
    workCode: "KJV", locale: "en-UK", chapterCount: 1189, stepCount: 5361,
    schemaVersion: 2, validation: "PASS",
  });
  const reader = await SqliteFingerprintRepository.open({
    databaseBytes: bytes,
    wasmBinary: await readFile(join(process.cwd(), "node_modules", "sql.js", "dist", "sql-wasm.wasm")),
  });
  try {
    const projectionGuide = parseKjvToJndFingerprintProjectionGuide(JSON.parse(await readFile(
      join(process.cwd(), "assets", "fingerprint-projection", "kjv-to-jnd",
        "KJV-TO-JND-FINGERPRINT-PROJECTION-GUIDE-V1.json"), "utf8",
    )));
    const targetVerses = Array.from({ length: 1_000 }, (_, index) => index + 1);
    let chapters = 0;
    let steps = 0;
    let projectedSteps = 0;
    let partiallyDisplayedSteps = 0;
    let excludedTargetCoordinates = 0;
    for (const { osisId: bookCode, chapterCount } of CANONICAL_BOOKS) {
      const model = await getFingerprintsForPassage(reader, {
        workCode: "KJV",
        passage: { bookCode, startChapter: 1, startVerse: 1,
          endChapter: chapterCount, endVerse: Number.MAX_SAFE_INTEGER },
      });
      expect(model.fingerprints).toHaveLength(chapterCount);
      chapters += model.fingerprints.length;
      steps += model.fingerprints.reduce((total, item) => total + item.revisions[0]!.steps.length, 0);
      for (const fingerprint of model.fingerprints) {
        const passage = {
          bookCode: fingerprint.passage.bookCode,
          startChapter: fingerprint.passage.startChapter,
          startVerse: fingerprint.passage.startVerse,
          endChapter: fingerprint.passage.endChapter,
          endVerse: fingerprint.passage.endVerse,
        };
        const targetVerseNumbers =
          bookCode === "John" && fingerprint.passage.startChapter === 1
            ? Array.from({ length: 52 }, (_, index) => index + 1)
            : bookCode === "Lev" && fingerprint.passage.startChapter === 6
              ? Array.from({ length: 23 }, (_, index) => index + 1)
              : bookCode === "2Cor" && fingerprint.passage.startChapter === 13
                ? Array.from({ length: 13 }, (_, index) => index + 1)
                : targetVerses;
        const projected = projectKjvToJndFingerprint({
          ...model, passage, fingerprints: [fingerprint],
        }, "JND", targetVerseNumbers, projectionGuide);
        projectedSteps += projected.projection.steps.length;
        const partialSteps = projected.projection.steps.filter((step) =>
          step.excludedTargetVerses.length > 0);
        partiallyDisplayedSteps += partialSteps.length;
        excludedTargetCoordinates += partialSteps.reduce((total, step) =>
          total + step.excludedTargetVerses.length, 0);
        expect(projected.fingerprints.reduce((total, item) =>
          total + item.revisions.reduce((revisionTotal, revision) =>
            revisionTotal + revision.steps.length, 0), 0)).toBe(projected.projection.steps.length);
        if (bookCode === "John" && fingerprint.passage.startChapter === 1) {
          expect(fingerprint.revisions[0]!.steps.map((step) => step.stepLabel))
            .toEqual(["S01", "S02", "S03", "S04", "S05"]);
          expect(projected.projection.steps.map((step) => step.visibleTargetFragments)).toEqual([
            [{ startVerse: 1, endVerse: 18 }],
            [{ startVerse: 19, endVerse: 28 }],
            [{ startVerse: 29, endVerse: 34 }],
            [{ startVerse: 35, endVerse: 42 }],
            [{ startVerse: 43, endVerse: 51 }],
          ]);
        }
        if (bookCode === "Lev" && fingerprint.passage.startChapter === 6) {
          expect(projected.projection.steps.map((step) => step.stepOrder)).toEqual([2, 3, 4, 5]);
          expect(projected.fingerprints.flatMap((item) =>
            item.revisions.flatMap((revision) => revision.steps.map((step) => step.stepLabel))))
            .toEqual(["S02", "S03", "S04", "S05"]);
        }
        if (bookCode === "2Cor" && fingerprint.passage.startChapter === 13) {
          expect(projected.projection.steps).toHaveLength(4);
          expect(projected.projection.steps[3]?.visibleTargetFragments).toEqual([
            { startVerse: 11, endVerse: 13 },
          ]);
        }
      }
      if (["Gen", "Josh", "Ps", "Isa", "Matt", "Acts", "Rom", "Rev"].includes(bookCode)) {
        const first = model.fingerprints[0]!.revisions[0]!;
        expect(first.witness.workCode).toBe("KJV");
        expect(first.steps[0]!.sourceSummary).toBeTruthy();
        expect(first.steps[0]!.actorObservation).toBeTruthy();
      }
    }
    expect([chapters, steps, projectedSteps, partiallyDisplayedSteps, excludedTargetCoordinates])
      .toEqual([1189, 5361, 5305, 6, 9]);
    expect(projectedSteps - partiallyDisplayedSteps).toBe(5299);
    const cuvs = await getFingerprintsForPassage(reader, {
      workCode: "CUVS", passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 },
    });
    expect(cuvs.fingerprints).toEqual([]);
  } finally { await reader.dispose(); }
}, 120_000);
