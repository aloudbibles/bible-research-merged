import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { NormalizedFingerprintChapter } from "../../../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import {
  rfc8785Serialize,
  transformNormalizedFingerprintChapterToL2,
  transformNormalizedFingerprintChaptersToL2,
  validateL2ObservationEnvelope,
} from "../../../../src/core/fingerprint/l2/index.js";
import {
  createGateBPreparationAuthority,
  normalizeGateBChaptersAsync,
  type GateBKjvScriptureEvidence,
} from "../../../../scripts/fingerprint/kjvGateBNormalization.js";
import { kjvHash } from "../../../../scripts/fingerprint/kjvNativeCorpus.js";

const sha256 = async (bytes: Uint8Array): Promise<string> =>
  createHash("sha256").update(bytes).digest("hex");

function syntheticChapter(
  overrides: Partial<NormalizedFingerprintChapter> = {},
): NormalizedFingerprintChapter {
  return {
    workCode: "KJV",
    projectId: "PROJECT-GOLDEN",
    bookCode: "1Kgs",
    chapter: 1,
    source: {
      sourceId: "golden.txt",
      sha256: "a".repeat(64),
      byteLength: 1234,
    },
    parserProfile: {
      family: "KJV_GATE_B",
      version: 1,
      ordinalMode: "CANONICAL",
      bookAliases: {},
    },
    inventorySelectedSpan: { lineStart: 1, lineEnd: 20 },
    parsedChapterSpan: { lineStart: 1, lineEnd: 20 },
    status: "COMPLETED",
    summary: "Chapter summary",
    steps: [{
      stepLabel: "S01",
      stepOrder: 1,
      sourceRange: "1 Kings 1:1-2",
      sourceSummary: "Summary",
      actorObservation: "Actor",
      actionObservation: "Action",
      targetObservation: "Target",
      resultingStateObservation: "State",
      relationOrderObservation: "START",
      generatorSelfCheck: "Exact authored self-check",
      parsedStepSpan: { lineStart: 3, lineEnd: 8 },
      provenance: {
        unrecognizedFields: [],
      },
    }],
    pressureAssessment: {
      multiActionPressure: "NOT_ASSESSED",
      multiParticipantPressure: "NOT_ASSESSED",
      granularityPressure: "NOT_ASSESSED",
    },
    provenance: {
      unrecognizedFields: [],
    },
    ...overrides,
  };
}

describe("BRM L2 observation contract v0.2.1", () => {
  it("uses RFC 8785 property ordering, null, nested objects and arrays", () => {
    expect(rfc8785Serialize({
      z: null,
      a: { y: 2, x: "Unicode \u6c49\u5b57" },
      arr: [3, "text", false],
    })).toBe('{"a":{"x":"Unicode \u6c49\u5b57","y":2},"arr":[3,"text",false],"z":null}');
  });

  it("transforms a complete Chapter with stable IDs and null semantic identity", async () => {
    const first = await transformNormalizedFingerprintChapterToL2(syntheticChapter(), { sha256 });
    const second = await transformNormalizedFingerprintChapterToL2(syntheticChapter(), { sha256 });
    expect(first).toEqual(second);
    expect(first.schema_version).toBe("brm.l2.observation.v0.2.1");
    expect(first.transform.status).toBe("complete");
    expect(first.steps).toHaveLength(1);
    expect(first.steps[0]!.identity.semantic_identity).toBeNull();
    expect(first.identity.semantic_identity).toBeNull();
    expect(first.steps[0]!.address.source_range_parsed).toMatchObject({
      book_code: "1Kgs",
      start_chapter: 1,
      start_verse: 1,
      end_chapter: 1,
      end_verse: 2,
    });
    expect(first.identity.chapter_record_id).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(first.steps[0]!.identity.record_id).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(first.identity.chapter_record_id).toBe(
      "sha256:d2d0ef9c30ce76634223cfabc04bc868000f54577271969b0a78008d6a51a4ae");
    expect(first.steps[0]!.identity.record_id).toBe(
      "sha256:6979dec5a2032de157269a64adf2c7fe9a9c01c7362d2ad810c76612a525f458");
    validateL2ObservationEnvelope(first);
  });

  it("preserves empty observation strings and emits partial status", async () => {
    const input = syntheticChapter();
    const step = { ...input.steps[0]!, actorObservation: "" };
    const result = await transformNormalizedFingerprintChapterToL2(
      { ...input, steps: [step] }, { sha256 });
    expect(result.steps[0]!.observation.actor_observation_raw).toBe("");
    expect(result.steps[0]!.transform.status).toBe("partial");
    expect(result.steps[0]!.transform.issues.some((issue) =>
      issue.code === "L2_OBSERVATION_FIELD_EMPTY")).toBe(true);
  });

  it("reports missing required observations and missing self-check", async () => {
    const input = syntheticChapter();
    const step = { ...input.steps[0]! } as Record<string, unknown>;
    delete step.actionObservation;
    delete step.generatorSelfCheck;
    const result = await transformNormalizedFingerprintChapterToL2(
      { ...input, steps: [step] } as unknown as NormalizedFingerprintChapter,
      { sha256 });
    expect(result.transform.status).toBe("invalid_raw");
    expect(result.steps[0]!.transform.issues.map((issue) => issue.code)).toEqual(
      expect.arrayContaining([
        "L2_OBSERVATION_FIELD_MISSING",
        "L2_GENERATOR_SELF_CHECK_MISSING",
      ]),
    );
  });

  it("canonicalizes authoritative step order and emits an array mismatch", async () => {
    const input = syntheticChapter();
    const first = { ...input.steps[0]!, stepOrder: 1, stepLabel: "S01" };
    const second = { ...input.steps[0]!, stepOrder: 2, stepLabel: "S02",
      parsedStepSpan: { lineStart: 9, lineEnd: 12 } };
    const result = await transformNormalizedFingerprintChapterToL2(
      { ...input, steps: [second, first] }, { sha256 });
    expect(result.steps.map((step) => step.observation.step_label)).toEqual(["S01", "S02"]);
    expect(result.transform.status).toBe("partial");
    expect(result.transform.issues.some((issue) =>
      issue.code === "L2_STEP_ARRAY_ORDER_MISMATCH")).toBe(true);
  });

  it("preserves duplicate step order and emits invalid status", async () => {
    const input = syntheticChapter();
    const duplicate = { ...input.steps[0]!, stepLabel: "S02" };
    const result = await transformNormalizedFingerprintChapterToL2(
      { ...input, steps: [input.steps[0]!, duplicate] }, { sha256 });
    expect(result.steps).toHaveLength(2);
    expect(result.transform.status).toBe("invalid_raw");
    expect(result.transform.issues.some((issue) =>
      issue.code === "L2_STEP_ORDER_DUPLICATE")).toBe(true);
  });

  it("preserves an unparsed range and emits partial status", async () => {
    const input = syntheticChapter();
    const step = { ...input.steps[0]!, sourceRange: "not a range" };
    const result = await transformNormalizedFingerprintChapterToL2(
      { ...input, steps: [step] }, { sha256 });
    expect(result.steps[0]!.address.source_range_raw).toBe("not a range");
    expect(result.steps[0]!.address.source_range_parsed).toBeNull();
    expect(result.steps[0]!.transform.status).toBe("partial");
    expect(result.steps[0]!.transform.issues.some((issue) =>
      issue.code === "L2_SOURCE_RANGE_PARSE_FAILED")).toBe(true);
  });

  it("preserves ambiguous ranges without best-guess parsing", async () => {
    const input = syntheticChapter();
    const step = { ...input.steps[0]!, sourceRange: "1 Kings 1:1 / 1 Kings 1:2" };
    const result = await transformNormalizedFingerprintChapterToL2(
      { ...input, steps: [step] }, { sha256 });
    expect(result.steps[0]!.address.source_range_parsed).toBeNull();
    expect(result.transform.status).toBe("unresolved");
    expect(result.steps[0]!.transform.issues.some((issue) =>
      issue.code === "L2_SOURCE_RANGE_AMBIGUOUS")).toBe(true);
  });

  it("changes IDs when source SHA or Step source span changes", async () => {
    const base = await transformNormalizedFingerprintChapterToL2(syntheticChapter(), { sha256 });
    const changedSource = await transformNormalizedFingerprintChapterToL2(
      syntheticChapter({ source: {
        sourceId: "golden.txt",
        sha256: "b".repeat(64),
        byteLength: 1234,
      } }), { sha256 });
    const changedSpan = await transformNormalizedFingerprintChapterToL2(
      syntheticChapter({
        steps: [{ ...syntheticChapter().steps[0]!, parsedStepSpan: { lineStart: 4, lineEnd: 9 } }],
      }), { sha256 });
    expect(changedSource.steps[0]!.identity.record_id)
      .not.toBe(base.steps[0]!.identity.record_id);
    expect(changedSpan.steps[0]!.identity.record_id)
      .not.toBe(base.steps[0]!.identity.record_id);
  });

  it("batch transformation preserves input Chapter and Step order", async () => {
    const first = syntheticChapter();
    const second = syntheticChapter({ chapter: 2 });
    const batch = await transformNormalizedFingerprintChaptersToL2([first, second], { sha256 });
    expect(batch.map((chapter) => chapter.address.chapter)).toEqual([1, 2]);
  });
});

const root = process.env.BRM_KJV_CORPUS_DIRECTORY;
const corpusName = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B.txt";
const manifestName = "BRM-V061-RAW-FINGERPRINT-CORPUS-GATE-B-MANIFEST.txt";

describe.skipIf(!root)("Gate B end-to-end L2", () => {
  it("transforms 1 Kings 1-5 to 5 envelopes and 18 steps deterministically", async () => {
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
    const bridgeSha = async (bytes: Uint8Array) => kjvHash(bytes);

    const bridgeStart = performance.now();
    const bridge = await normalizeGateBChaptersAsync(
      corpus, manifest, authority, evidence, selection, bridgeSha);
    const bridgeEnd = performance.now();

    const l2Start = performance.now();
    const first = await transformNormalizedFingerprintChaptersToL2(
      bridge.chapters, { sha256: bridgeSha });
    const second = await transformNormalizedFingerprintChaptersToL2(
      bridge.chapters, { sha256: bridgeSha });
    const l2End = performance.now();

    expect(first).toEqual(second);
    expect(first).toHaveLength(5);
    expect(first.flatMap((chapter) => chapter.steps)).toHaveLength(18);
    const chapterStatusCounts = first.reduce<Record<string, number>>((counts, chapter) => {
      counts[chapter.transform.status] = (counts[chapter.transform.status] ?? 0) + 1;
      return counts;
    }, {});
    console.log(`L2_STATUS_COUNTS=${JSON.stringify(chapterStatusCounts)}`);
    expect(first.map((chapter) => chapter.address.chapter)).toEqual([1, 2, 3, 4, 5]);
    for (const chapter of first) {
      validateL2ObservationEnvelope(chapter);
      expect(chapter.provenance.parser_profile.family).toBe("KJV_GATE_B");
      expect(chapter.identity.semantic_identity).toBeNull();
      for (const step of chapter.steps) {
        expect(step.identity.semantic_identity).toBeNull();
        expect(step.identity.record_id).toMatch(/^sha256:[0-9a-f]{64}$/u);
        expect(step.extensions).not.toHaveProperty("entity");
      }
    }
    console.log(`BRIDGE_TIME_MS=${(bridgeEnd - bridgeStart).toFixed(3)}`);
    console.log(`L2_TIME_MS=${(l2End - l2Start).toFixed(3)}`);
  }, 120_000);
});
