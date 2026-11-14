import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import assetUrl from "../../../assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite?url";
import { createBrowserPassageFingerprintRuntime } from "../../../src/platform/browser/createBrowserPassageFingerprintRuntime.js";
import { getFingerprintsForPassage } from "../../../src/application/fingerprint/getFingerprintsForPassage.js";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { projectPassageFingerprintStructure } from "../../../src/application/fingerprint/projectPassageFingerprintStructure.js";
import { decoratePassageFingerprintVerse } from "../../../src/components/passageFingerprintOverlayModel.js";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";

const directory = join(process.cwd(), "assets", "fingerprint", "cuvs");
const asset = join(directory, "brm-fingerprint-cuvs.sqlite");
const byteLength = 42876928;
const sha256 = "e33492a4678ad7d58d31573684818db88f121cdee16659735fbb10e28aba08b5";
const hash = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");

it("reads real Genesis and Numbers Fingerprints without changing production asset bytes or directory entries", async () => {
  const entries = (await readdir(directory)).sort();
  const before = await readFile(asset);
  expect(entries).toEqual(["brm-fingerprint-cuvs.sqlite"]);
  expect(before.byteLength).toBe(byteLength);
  expect(hash(before)).toBe(sha256);
  let repository: SqliteFingerprintRepository | undefined;
  const browserRuntime = createBrowserPassageFingerprintRuntime();
  const fetchAsset = vi.fn(async () => new Response(new Uint8Array(before)));
  vi.stubGlobal("fetch", fetchAsset);
  try {
    const wasmBinary = new Uint8Array(await readFile(
      new URL("../../../node_modules/sql.js/dist/sql-wasm.wasm", import.meta.url),
    ));
    // The repository receives only bytes for its isolated sql.js memory database, never a writable file handle.
    repository = await SqliteFingerprintRepository.open({ databaseBytes: before, wasmBinary });
    for (const expected of [
      {
        bookCode: "Gen", endVerse: 31,
        ranges: [[1, 5], [6, 8], [9, 13], [14, 19], [20, 23], [24, 31]],
        artifactId: "artifact:108727ca-ad41-4750-b880-f95981a32d04",
        artifactKey: "brm.fp.provisioning.fp01-my-gen001-010-qc1.gen.001",
        revisionId: "revision:6f266f61-1d75-465e-a932-0b4c296e9111",
      },
      {
        bookCode: "Num", endVerse: 54,
        ranges: [[1, 4], [5, 16], [17, 19], [20, 46], [47, 53], [54, 54]],
        artifactId: "artifact:e9c6d06c-438c-4589-80e4-d900d1aae663",
        artifactKey: "brm.fp.work.v1.3628a959827ef17d30444548e1db182e82c666e001c30d99d5ba49e5e88a6a2b",
        revisionId: "revision:1dd6e733-82c1-4cc8-a84e-8f8680263df1",
      },
    ]) {
      const request = {
        workCode: "CUVS",
        passage: { bookCode: expected.bookCode, startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 },
      };
      const model = await getFingerprintsForPassage(repository, request);
      expect(await browserRuntime.capability.getForPassage(request)).toEqual(model);
      expect(fetchAsset).toHaveBeenCalledExactlyOnceWith(assetUrl);
      expect(await getFingerprintsForPassage(repository, request)).toEqual(model);
      expect(model.fingerprints).toHaveLength(1);
      const fingerprint = model.fingerprints[0]!;
      expect(fingerprint).toMatchObject({
        artifactId: expected.artifactId, artifactKey: expected.artifactKey,
        passage: { ...request.passage, endVerse: expected.endVerse },
      });
      expect(fingerprint.revisions).toHaveLength(1);
      const revision = fingerprint.revisions[0]!;
      expect(revision.revisionId).toBe(expected.revisionId);
      expect(revision.revisionNumber).toBe(1);
      expect(revision.witness.workCode).toBe("CUVS");
      expect(revision.steps).toHaveLength(6);
      expect(revision.steps.map((step) => step.stepOrder)).toEqual([1, 2, 3, 4, 5, 6]);
      const structure = projectPassageFingerprintStructure(model);
      expect(structure.map((step) => [step.startVerse, step.endVerse])).toEqual(expected.ranges);
      const book = CANONICAL_BOOKS.find((item) => item.osisId === expected.bookCode)!;
      for (let verseNumber = 1; verseNumber <= expected.endVerse; verseNumber++) {
        const decoration = decoratePassageFingerprintVerse(structure, "CUVS", {
          workCode: "CUVS", bookNumber: book.bookNumber, chapterNumber: 1, verseNumber, text: "Synthetic row",
          reference: { workCode: "CUVS", bookNumber: book.bookNumber, osisId: book.osisId, chapterNumber: 1, verseNumber },
        }, null, null);
        const order = expected.ranges.findIndex(([start, end]) => start! <= verseNumber && verseNumber <= end!);
        expect(decoration).toMatchObject({
          step: { stepOrder: order + 1 }, token: order % 4,
          isStart: verseNumber === expected.ranges[order]![0],
          isEnd: verseNumber === expected.ranges[order]![1], isActive: false,
        });
      }
      const stored = await repository.loadRevision(revision.revisionId);
      expect(stored).not.toBeNull();
      for (const [index, step] of revision.steps.entries()) {
        expect(step.stepId).toBe(stored!.revision.steps[index]!.stepId);
        expect(step.sourceSummary).toBe(stored!.revision.steps[index]!.sourceSummary);
        expect(step.sourceSummary.length).toBeGreaterThan(0);
        expect(step.resolutions).toHaveLength(5);
        expect(step.resolutions.map((resolution) => resolution.fieldCode))
          .toEqual(["ACTOR_ROLE", "ACTION", "TARGET_ROLE", "RESULTING_STATE", "ORDERING"]);
        expect(step.resolutions.map((resolution) => resolution.resolutionId))
          .toEqual(stored!.revision.steps[index]!.resolutions.map((resolution) => resolution.resolutionId));
        for (const resolution of step.resolutions) {
          expect(resolution).toMatchObject({
            resolutionOutcome: "UNRESOLVED_OBSERVATION", selectedConceptCode: null, proposalId: null,
          });
        }
      }
      let totalSteps = 0;
      let totalArtifacts = 0;
      for (const bookCode of ["Gen", "Exod", "Lev", "Num", "Deut"]) {
        const book = CANONICAL_BOOKS.find((item) => item.osisId === bookCode)!;
        const model = await getFingerprintsForPassage(repository, {
          workCode: "CUVS", passage: { bookCode, startChapter: 1, startVerse: 1,
            endChapter: book.chapterCount, endVerse: Number.MAX_SAFE_INTEGER },
        });
        const structure = projectPassageFingerprintStructure(model);
        totalArtifacts += model.fingerprints.length;
        totalSteps += structure.length;
        expect(model.fingerprints.every((fingerprint) => fingerprint.revisions.length === 1)).toBe(true);
      }
      expect([totalArtifacts, totalSteps]).toEqual([187, 984]);
      const uncovered = await browserRuntime.capability.getForPassage({
        workCode: "CUVS", passage: { bookCode: "John", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 },
      });
      expect(uncovered.fingerprints).toEqual([]);
      expect(projectPassageFingerprintStructure(uncovered)).toEqual([]);
    }
  } finally {
    try { await Promise.all([repository?.dispose(), browserRuntime.dispose()]); }
    finally {
      vi.unstubAllGlobals();
      const after = await readFile(asset);
      expect(after.byteLength).toBe(byteLength);
      expect(hash(after)).toBe(sha256);
      expect(after.equals(before)).toBe(true);
      expect((await readdir(directory)).sort()).toEqual(entries);
    }
  }
}, 30000);
