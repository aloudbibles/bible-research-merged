import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { NormalizedFingerprintChapter } from "../../../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import {
  rfc8785Serialize,
  transformNormalizedFingerprintChapterToL2,
  transformNormalizedFingerprintChaptersToL2,
  transformNormalizedFingerprintChapterToL2Result,
  transformNormalizedFingerprintChaptersToL2Result,
  L2_OBSERVATION_SCHEMA_V021,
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

  it("RFC 8785 exposes official number and Unicode serialization vectors", () => {
    expect(rfc8785Serialize({
      one: 1e21,
      seven: 1e-7,
      decimal: 333333333.33333329,
      negativeZero: -0,
    })).toBe('{"decimal":333333333.3333333,"negativeZero":0,"one":1e+21,"seven":1e-7}');
    expect(rfc8785Serialize({
      quotation: "\"",
      reverseSolidus: "\\",
      controls: "\b\t\n\f\r",
      bmp: "漢字",
      supplementary: "\u{1D11E}",
      u2028: "\u2028",
      u2029: "\u2029",
    })).toBe('{"bmp":"漢字","controls":"\\b\\t\\n\\f\\r","quotation":"\\"","reverseSolidus":"\\\\","supplementary":"𝄞","u2028":" ","u2029":" "}');
  });

  it("rejects invalid JCS scalar values", () => {
    expect(() => rfc8785Serialize(Number.NaN)).toThrow();
    expect(() => rfc8785Serialize(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => rfc8785Serialize(undefined)).toThrow();
  });

  it("returns typed failure instead of invented Record-ID provenance", async () => {
    const invalid = syntheticChapter({
      source: { sourceId: "", sha256: "z".repeat(64), byteLength: -1 },
      projectId: "",
      workCode: "",
      bookCode: "Invalid",
      parsedChapterSpan: { lineStart: 0, lineEnd: 0 },
    });
    const result = await transformNormalizedFingerprintChapterToL2Result(invalid, { sha256 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe("invalid_raw");
      expect(result.issues.map((issue) => issue.code)).toContain("L2_RECORD_ID_INPUT_INVALID");
      expect(result.issues.map((issue) => issue.code)).toEqual(
        expect.arrayContaining([
          "L2_SOURCE_ID_MISSING",
          "L2_SOURCE_SHA256_INVALID",
          "L2_PROJECT_ID_MISSING",
        ]),
      );
    }
  });

  it("batch transformation retains failures attributable to input indexes", async () => {
    const valid = syntheticChapter();
    const invalid = syntheticChapter({ projectId: "" });
    const batch = await transformNormalizedFingerprintChaptersToL2Result(
      [valid, invalid], { sha256 });
    expect(batch.map((entry) => entry.index)).toEqual([0, 1]);
    expect(batch[0]!.result.ok).toBe(true);
    expect(batch[1]!.result.ok).toBe(false);
  });

  it("rejects unknown parser profiles without fallback values", async () => {
    const invalid = syntheticChapter({
      parserProfile: {
        family: "UNKNOWN" as "FP01_LEGACY",
        version: 1,
        ordinalMode: "UNKNOWN" as "CANONICAL",
        bookAliases: {},
      },
    });
    const result = await transformNormalizedFingerprintChapterToL2Result(invalid, { sha256 });
    expect(result.ok).toBe(false);
  });

  it("rejects a [1, 3] complete Step-order sequence", async () => {
    const input = syntheticChapter({
      steps: [
        syntheticChapter().steps[0]!,
        { ...syntheticChapter().steps[0]!, stepOrder: 3, stepLabel: "S03",
          parsedStepSpan: { lineStart: 9, lineEnd: 12 } },
      ],
    });
    const envelope = await transformNormalizedFingerprintChapterToL2(input, { sha256 });
    expect(envelope.transform.status).toBe("partial");
    expect(() => validateL2ObservationEnvelope(envelope)).not.toThrow();
  });

  it("rejects unknown envelope fields under full schema validation", async () => {
    const envelope = await transformNormalizedFingerprintChapterToL2(syntheticChapter(), { sha256 });
    expect(() => validateL2ObservationEnvelope({
      ...envelope,
      unknownField: true,
    })).toThrow(/JSON Schema validation failed/u);
  });

  it("executable Schema structurally matches the Contract Markdown", async () => {
    const contract = await readFile(join(process.cwd(), "docs/contracts/BRM_L2_Observation_Contract_v0.2.1_Complete.md"), "utf8");
    const marker = "```json";
    const endMarker = "```";
    let position = 0;
    let contractSchema: unknown = null;
    while (position < contract.length) {
      const start = contract.indexOf(marker, position);
      if (start < 0) break;
      const end = contract.indexOf(endMarker, start + marker.length);
      if (end < 0) break;
      const candidateText = contract.slice(start + marker.length, end).trim();
      try {
        const candidate = JSON.parse(candidateText) as { readonly $schema?: unknown };
        if (candidate.$schema === "https://json-schema.org/draft/2020-12/schema") {
          contractSchema = candidate;
          break;
        }
      } catch {
        // The Contract also contains non-Schema JSON examples.
      }
      position = end + endMarker.length;
    }
    expect(contractSchema).not.toBeNull();
    expect(rfc8785Serialize(L2_OBSERVATION_SCHEMA_V021))
      .toBe(rfc8785Serialize(contractSchema));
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
