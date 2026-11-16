import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { prepareKjvCorpus } from "../../../scripts/fingerprint/kjvNativeCorpus.js";

const root = process.env.BRM_KJV_CORPUS_DIRECTORY;
const corpusName = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B.txt";
const manifestName = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B-MANIFEST.txt";

describe.skipIf(!root)("native KJV corpus preparation", () => {
  it("verifies all 91 source identities and deterministically prepares complete ordered coverage", async () => {
    const corpus = await readFile(join(root!, corpusName));
    const manifest = await readFile(join(root!, manifestName));
    const first = prepareKjvCorpus(corpus, manifest);
    const second = prepareKjvCorpus(corpus, manifest);
    expect(first.sha256).toBe(second.sha256);
    expect(first.bytes).toEqual(second.bytes);
    expect(first.prepared.sources).toHaveLength(91);
    expect(first.prepared.chapters).toHaveLength(1189);
    expect(new Set(first.prepared.chapters.map((chapter) => chapter.bookCode)).size).toBe(66);
    expect(first.prepared.chapters.reduce((sum, chapter) => sum + chapter.steps.length, 0)).toBe(5361);
    expect(first.prepared.chapters.reduce((sum, chapter) => sum + chapter.endVerse, 0)).toBe(31102);
    expect(first.prepared.chapters[0]).toMatchObject({ bookCode: "Gen", chapter: 1 });
    expect(first.prepared.chapters.at(-1)).toMatchObject({ bookCode: "Rev", chapter: 22 });
    expect(first.prepared.sources.every((source) =>
      !/GROK-GENERATION-GEN001-LEV027-V05R|NUM001-NUM012-GENERATOR-ORIGINAL/u.test(source.fileName))).toBe(true);
    expect(first.prepared.chapters.some((chapter) => chapter.steps.some((step) =>
      step.discourseMode !== null && step.temporalOrientation !== null))).toBe(true);
    expect(first.prepared.chapters.some((chapter) => chapter.steps.some((step) =>
      step.sourceSummary === null))).toBe(true);
    const lines = corpus.toString("utf8").split("\n");
    const headings = new Set(first.prepared.chapters.flatMap((chapter) => chapter.steps.map((step) => {
      const line = lines[step.line - 1]!;
      return /^STEP_ID:/u.test(line) ? "STEP_ID" :
        /^STEP:/u.test(line) ? "STEP:" :
        /^STEP /u.test(line) ? "STEP" :
        /^Step /u.test(line) ? "Step" :
        /^S\d+ sourceRange:/u.test(line) ? "inline" : "SNN";
    })));
    expect(headings).toEqual(new Set(["STEP_ID", "STEP:", "STEP", "Step", "inline", "SNN"]));
    expect(first.prepared.chapters.flatMap((chapter) => chapter.steps)
      .filter((step) => step.sourceSummary === null)).toHaveLength(282);
  }, 120_000);

  it("rejects changed corpus and manifest bytes", async () => {
    const corpus = await readFile(join(root!, corpusName));
    const manifest = await readFile(join(root!, manifestName));
    const alteredCorpus = Buffer.from(corpus);
    alteredCorpus[1000] ^= 1;
    expect(() => prepareKjvCorpus(alteredCorpus, manifest)).toThrow("KJV_GATE_B_CORPUS_IDENTITY_MISMATCH");
    const alteredManifest = Buffer.from(manifest.toString().replace("SOURCE_FILE_COUNT: 91", "SOURCE_FILE_COUNT: 90"));
    expect(() => prepareKjvCorpus(corpus, alteredManifest)).toThrow("KJV_GATE_B_CORPUS_IDENTITY_MISMATCH");
  });
});
