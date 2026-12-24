import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  kjvHash,
  parseGateBFieldOccurrences,
  parseGateBKnownFields,
  parseGateBCorpus,
  prepareKjvCorpus,
  splitGateBLogicalLines,
} from "../../../scripts/fingerprint/kjvNativeCorpus.js";
import {
  createGateBPreparationAuthority,
  normalizeGateBChaptersAsync,
  validateGateBNormalization,
  type GateBKjvScriptureEvidence,
} from "../../../scripts/fingerprint/kjvGateBNormalization.js";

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
    expect(first.bytes.byteLength).toBe(8268588);
    expect(first.sha256).toBe("648e41940e4d8583b0b625e0c3a354ee037c8b33de8d4bdf42620da9f6a044ba");
    expect(first.prepared.packageIdentity).toBe("90f7b916c37b529befeb9d74506def626a6d3217d2af3d881bc06a198389c336");
    const asset = await readFile(join(
      process.cwd(), "macos-build-assets", "m2b1-b5-light", "assets", "brm-fingerprint-kjv.sqlite",
    ));
    expect(asset.byteLength).toBe(84320256);
    expect(kjvHash(asset)).toBe("e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67");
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

describe("Gate B parser occurrence capture", () => {
  const lf = [
    "PASSAGE: 1 Kings 1",
    "STATUS: COMPLETED",
    "UNKNOWN_CHAPTER: chapter value",
    "S01",
    "sourceRange: 1 Kings 1:1",
    "sourceSummary: Exact summary",
    "actorRole: Actor",
    "UNKNOWN_STEP: step value",
    "UNKNOWN_STEP: repeated step value",
    "action: Action",
    "target: Target",
    "stateChange: State",
    "relationToPrevious: START",
    "BOUNDED_FIDELITY_CHECK: PASS",
  ].join("\n");

  it("preserves repeated unknown occurrences and exact source-line spans in LF and CRLF", () => {
    const lfLines = splitGateBLogicalLines(lf);
    const crlfLines = splitGateBLogicalLines(lf.replace(/\n/u, "\r\n"));
    for (const lines of [lfLines, crlfLines]) {
      const occurrences = parseGateBFieldOccurrences(lines, 3, lines.length, 0);
      expect(occurrences.map((item) => [item.name, item.value])).toContainEqual(["UNKNOWN_STEP", "step value"]);
      expect(occurrences.map((item) => [item.name, item.value])).toContainEqual(["UNKNOWN_STEP", "repeated step value"]);
      expect(occurrences.filter((item) => item.name === "UNKNOWN_STEP")).toHaveLength(2);
      expect(occurrences.find((item) => item.name === "sourceSummary")).toMatchObject({
        value: "Exact summary",
        sourceSpan: { lineStart: 6, lineEnd: 6 },
        originalOrder: 2,
      });
      expect(parseGateBKnownFields(lines, 3, lines.length).get("sourceSummary")).toBe("Exact summary");
    }
  });

  it("rejects duplicate known fields", () => {
    expect(() => parseGateBKnownFields(splitGateBLogicalLines(lf), 3, 14))
      .not.toThrow();
    const duplicate = lf.replace("sourceSummary: Exact summary", "sourceSummary: First\nsourceSummary: Second");
    expect(() => parseGateBKnownFields(splitGateBLogicalLines(duplicate), 3, 15))
      .toThrow("Duplicate sourceSummary");
  });
});

describe.skipIf(!root)("Gate B 1 Kings normalization bridge", () => {
  it("normalizes 1 Kings 1-5 deterministically without changing Prepared or native identities", async () => {
    const corpus = await readFile(join(root!, corpusName));
    const manifest = await readFile(join(root!, manifestName));
    const authority = createGateBPreparationAuthority(corpus, manifest);
    const evidence: GateBKjvScriptureEvidence = {
      workCode: "KJV",
      sha256: "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715",
      chapters: [
        { bookCode: "1Kgs", chapter: 1, endVerse: 53 },
        { bookCode: "1Kgs", chapter: 2, endVerse: 46 },
        { bookCode: "1Kgs", chapter: 3, endVerse: 28 },
        { bookCode: "1Kgs", chapter: 4, endVerse: 34 },
        { bookCode: "1Kgs", chapter: 5, endVerse: 18 },
      ],
    };
    const selection = [
      { bookCode: "1Kgs", chapter: 1 },
      { bookCode: "1Kgs", chapter: 2 },
      { bookCode: "1Kgs", chapter: 3 },
      { bookCode: "1Kgs", chapter: 4 },
      { bookCode: "1Kgs", chapter: 5 },
    ] as const;

    const sha256 = async (bytes: Uint8Array) => kjvHash(bytes);
    const bridgeStart = performance.now();
    const first = await normalizeGateBChaptersAsync(corpus, manifest, authority, evidence, selection, sha256);
    const second = await normalizeGateBChaptersAsync(corpus, manifest, authority, evidence, selection, sha256);
    const bridgeEnd = performance.now();
    console.log(`BRIDGE_TIME_MS=${(bridgeEnd - bridgeStart).toFixed(3)}`);

    expect(first.status).toBe("GATE_B_NORMALIZATION_COMPLETE");
    expect(first.issues).toEqual([]);
    expect(first.chapters).toHaveLength(5);
    expect(first.chapters.map((chapter) => chapter.chapter)).toEqual([1, 2, 3, 4, 5]);
    expect(first.chapters.flatMap((chapter) => chapter.steps)).toHaveLength(18);
    expect(first.chapters.every((chapter) =>
      chapter.workCode === "KJV" &&
      chapter.projectId === "FP-PROVISIONING-KJV-GATE-B-V061" &&
      chapter.parserProfile.family === "KJV_GATE_B" &&
      chapter.parserProfile.version === 1 &&
      chapter.parserProfile.ordinalMode === "CANONICAL")).toBe(true);
    expect(first.chapters.every((chapter) =>
      chapter.source.sourceId === "FP-PROVISIONING-KJV-1KI001-1KI012-V061-GENERATOR-ORIGINAL.txt")).toBe(true);
    expect(first.chapters.flatMap((chapter) => chapter.steps)
      .filter((step) => step.sourceSummary === "").length).toBe(0);
    expect(first.chapters.flatMap((chapter) => chapter.steps).every((step) =>
      step.sourceSummary.length > 0 &&
      step.actorObservation.length > 0 &&
      step.actionObservation.length > 0 &&
      step.targetObservation.length > 0 &&
      step.resultingStateObservation.length > 0 &&
      step.relationOrderObservation.length > 0)).toBe(true);
    expect(first.chapters.every((chapter) =>
      Number.isSafeInteger(chapter.parsedChapterSpan.lineStart) &&
      chapter.parsedChapterSpan.lineStart >= 1 &&
      Number.isSafeInteger(chapter.parsedChapterSpan.lineEnd) &&
      chapter.parsedChapterSpan.lineEnd >= chapter.parsedChapterSpan.lineStart &&
      chapter.steps.every((step) =>
        step.parsedStepSpan.lineStart >= chapter.parsedChapterSpan.lineStart &&
        step.parsedStepSpan.lineEnd <= chapter.parsedChapterSpan.lineEnd))).toBe(true);
    expect(first.chapters.map((chapter) => [
      chapter.chapter,
      chapter.parsedChapterSpan,
    ])).toEqual([
      [1, { lineStart: 17, lineEnd: 71 }],
      [2, { lineStart: 73, lineEnd: 118 }],
      [3, { lineStart: 120, lineEnd: 156 }],
      [4, { lineStart: 158, lineEnd: 194 }],
      [5, { lineStart: 196, lineEnd: 232 }],
    ]);
    expect(first.chapters[0]!.steps.map((step) => step.parsedStepSpan)).toEqual([
      { lineStart: 22, lineEnd: 30 },
      { lineStart: 31, lineEnd: 39 },
      { lineStart: 40, lineEnd: 48 },
      { lineStart: 49, lineEnd: 57 },
      { lineStart: 58, lineEnd: 66 },
    ]);
    const parsedCorpus = parseGateBCorpus(corpus, manifest);
    const selected = parsedCorpus.chapters.filter((chapter) =>
      chapter.bookCode === "1Kgs" && chapter.chapter >= 1 && chapter.chapter <= 5);
    expect(selected.flatMap((chapter) => chapter.steps)
      .filter((step) => step.sourceSummary === null)).toHaveLength(0);
    expect(first.deterministicBytes).toEqual(second.deterministicBytes);
    expect(first.sha256).toBe(second.sha256);
    expect(first.sha256).toMatch(/^[0-9a-f]{64}$/u);

    const prepared = prepareKjvCorpus(corpus, manifest);
    expect(prepared.bytes.byteLength).toBe(8268588);
    expect(prepared.sha256).toBe("648e41940e4d8583b0b625e0c3a354ee037c8b33de8d4bdf42620da9f6a044ba");
    expect(prepared.prepared.packageIdentity).toBe("90f7b916c37b529befeb9d74506def626a6d3217d2af3d881bc06a198389c336");
  }, 120_000);

  it("blocks a Chapter with a missing sourceSummary", async () => {
    const corpus = await readFile(join(root!, corpusName));
    const manifest = await readFile(join(root!, manifestName));
    const authority = createGateBPreparationAuthority(corpus, manifest);
    const evidence: GateBKjvScriptureEvidence = {
      workCode: "KJV",
      sha256: "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715",
      chapters: [{ bookCode: "1Kgs", chapter: 1, endVerse: 53 }],
    };
    const parsed = parseGateBCorpus(corpus, manifest);
    const chapter = parsed.chapters.find((item) => item.bookCode === "1Kgs" && item.chapter === 1)!;
    const missing = {
      ...chapter,
      steps: chapter.steps.map((step, index) =>
        index === 0 ? { ...step, sourceSummary: null } : step),
    };
    const source = parsed.sources.find((item) => item.index === chapter.sourceIndex)!;
    const issues = validateGateBNormalization(authority, evidence, missing, source.fileName);
    expect(issues).toContainEqual(expect.objectContaining({
      code: "GATE_B_SOURCE_SUMMARY_MISSING",
      severity: "error",
      chapter: 1,
      stepOrder: 1,
    }));
  }, 120_000);
});
