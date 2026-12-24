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

  it("GT-01 Simple complete Step", async () => {
    const envelope = await transformNormalizedFingerprintChapterToL2(syntheticChapter(), { sha256 });
    expect(envelope.transform.status).toBe("complete");
    expect(envelope.identity.chapter_record_id).toBe("sha256:d2d0ef9c30ce76634223cfabc04bc868000f54577271969b0a78008d6a51a4ae");
    expect(envelope.steps.map((step) => step.identity.record_id)).toEqual([
      "sha256:6979dec5a2032de157269a64adf2c7fe9a9c01c7362d2ad810c76612a525f458",
    ]);
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe(
      "ed11ae3f69db0cd61b9f98da172fb8725d82e11d587b6d4831a9fa0143f18722");
  });

  it("GT-02 Multiple ordered Steps", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [
        base.steps[0]!,
        { ...base.steps[0]!, stepLabel: "S02", stepOrder: 2, parsedStepSpan: { lineStart: 9, lineEnd: 12 } },
        { ...base.steps[0]!, stepLabel: "S03", stepOrder: 3, parsedStepSpan: { lineStart: 13, lineEnd: 16 } },
      ],
    }, { sha256 });
    expect(envelope.steps.map((step) => step.observation.step_label)).toEqual(["S01", "S02", "S03"]);
    expect(envelope.steps.map((step) => step.identity.record_id)).toEqual([
      "sha256:6979dec5a2032de157269a64adf2c7fe9a9c01c7362d2ad810c76612a525f458",
      "sha256:cec051cc56fcb0894cb07b0ffe5d3ec881c6a7ae0ca4a5650262758e745da45b",
      "sha256:0a9405cbb024c0ccc3531e2141b4cd3fadbd8c9eda2453c229e0ac505cfb37a0",
    ]);
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("8de8e7db4cc07e9bf86b22e3e14c3396d92f771c4194baa70e3c723f553a6cce");
  });

  it("GT-03 Transport array differs from authoritative order", async () => {
    const base = syntheticChapter();
    const s1 = { ...base.steps[0]!, stepLabel: "S01", stepOrder: 1 };
    const s2 = { ...base.steps[0]!, stepLabel: "S02", stepOrder: 2, parsedStepSpan: { lineStart: 9, lineEnd: 12 } };
    const s3 = { ...base.steps[0]!, stepLabel: "S03", stepOrder: 3, parsedStepSpan: { lineStart: 13, lineEnd: 16 } };
    const envelope = await transformNormalizedFingerprintChapterToL2({ ...base, steps: [s2, s1, s3] }, { sha256 });
    expect(envelope.steps.map((step) => step.observation.step_label)).toEqual(["S01", "S02", "S03"]);
    expect(envelope.transform.status).toBe("partial");
    expect(envelope.transform.issues.some((issue) => issue.code === "L2_STEP_ARRAY_ORDER_MISMATCH")).toBe(true);
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("55c179f7e0b0ca121ae59f696374e9d310b3e90891f1866644a13d7011e3c94b");
  });

  it("GT-04 Multiple actors/actions in text", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [{ ...base.steps[0]!, actorObservation: "Actors A and B", actionObservation: "Actions X and Y", targetObservation: "Targets C and D" }],
    }, { sha256 });
    expect(envelope.steps[0]!.observation.actor_observation_raw).toBe("Actors A and B");
    expect(envelope.steps[0]!.observation.action_observation_raw).toBe("Actions X and Y");
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("589a2a75f51bd8af2b317b978f3022379df9c1690d55fa39b236cec550a495e6");
  });

  it("GT-05 Resulting state without before", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [{ ...base.steps[0]!, actorObservation: "", actionObservation: "", targetObservation: "", resultingStateObservation: "Result only" }],
    }, { sha256 });
    expect(envelope.steps[0]!.observation.resulting_state_observation_raw).toBe("Result only");
    expect(envelope.steps[0]!.observation.actor_observation_raw).toBe("");
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("5f09b42ba487662fb8b40eae946128e7b1643102b2770b84643cddf4aa7cb209");
  });

  it("GT-06 Relation/order text", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [{ ...base.steps[0]!, relationOrderObservation: "A precedes B; B follows A" }],
    }, { sha256 });
    expect(envelope.steps[0]!.observation.relation_order_observation_raw).toBe("A precedes B; B follows A");
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("321d502082c3cdcfcac4c222145bf5162cd25fa5445e3b86d00691ee7bc5b071");
  });

  it("GT-07 Source-range parse failure", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [{ ...base.steps[0]!, sourceRange: "not a range" }],
    }, { sha256 });
    expect(envelope.steps[0]!.address.source_range_raw).toBe("not a range");
    expect(envelope.steps[0]!.address.source_range_parsed).toBeNull();
    expect(envelope.steps[0]!.transform.status).toBe("partial");
    expect(envelope.steps[0]!.transform.issues.some((issue) => issue.code === "L2_SOURCE_RANGE_PARSE_FAILED")).toBe(true);
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("0073ccb498eb56e6e137a17e344f5bffbb83b9ea9dac1d40b63ae778a5dfad1f");
  });

  it("GT-08 Ambiguous source range", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [{ ...base.steps[0]!, sourceRange: "1 Kings 1:1 / 1 Kings 1:2" }],
    }, { sha256 });
    expect(envelope.steps[0]!.address.source_range_parsed).toBeNull();
    expect(envelope.transform.status).toBe("unresolved");
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("1f8e7f48860279b9910efbd1d77c363f84556ddff9169835250ef6ebf723ddd5");
  });

  it("GT-09 Invalid Raw order", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [
        base.steps[0]!,
        { ...base.steps[0]!, stepLabel: "S02", stepOrder: 1, parsedStepSpan: { lineStart: 9, lineEnd: 12 } },
      ],
    }, { sha256 });
    expect(envelope.transform.status).toBe("invalid_raw");
    expect(envelope.transform.issues.some((issue) => issue.code === "L2_STEP_ORDER_DUPLICATE")).toBe(true);
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("e90aef1ae2b4d3d8f81b43692568c0e4f9e136c44ac46214035b6ebff3769db2");
  });

  it("GT-10 Gapped order and empty observation", async () => {
    const base = syntheticChapter();
    const envelope = await transformNormalizedFingerprintChapterToL2({
      ...base,
      steps: [
        base.steps[0]!,
        { ...base.steps[0]!, stepLabel: "S02", stepOrder: 2, actorObservation: "", parsedStepSpan: { lineStart: 9, lineEnd: 12 } },
        { ...base.steps[0]!, stepLabel: "S04", stepOrder: 4, parsedStepSpan: { lineStart: 13, lineEnd: 16 } },
      ],
    }, { sha256 });
    expect(envelope.transform.status).toBe("partial");
    expect(envelope.steps.map((step) => step.observation.step_order)).toEqual([1, 2, 4]);
    expect(envelope.steps[1]!.observation.actor_observation_raw).toBe("");
    expect(envelope.transform.issues.some((issue) => issue.code === "L2_STEP_ORDER_GAP")).toBe(true);
    expect(createHash("sha256").update(rfc8785Serialize(envelope)).digest("hex")).toBe("833c6edaea1b258cf5de2d253c216b1eb0f555227813bec33a2a21271da7b3ec");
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

  it("rejects parser profile version !== 1 as typed invalid_raw", async () => {
    const invalid = syntheticChapter({
      parserProfile: { family: "KJV_GATE_B", version: 2 as 1, ordinalMode: "CANONICAL", bookAliases: {} },
    });
    const result = await transformNormalizedFingerprintChapterToL2Result(invalid, { sha256 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe("invalid_raw");
      expect(result.issues.map((issue) => issue.code)).toContain("L2_RECORD_ID_INPUT_INVALID");
      expect(result.issues.map((issue) => issue.code)).toContain("L2_NORMALIZATION_UNKNOWN_VALUE");
    }
  });

  it("rejects invalid ordinalMode as typed invalid_raw", async () => {
    const invalid = syntheticChapter({
      parserProfile: { family: "KJV_GATE_B", version: 1, ordinalMode: "UNKNOWN" as "CANONICAL", bookAliases: {} },
    });
    const result = await transformNormalizedFingerprintChapterToL2Result(invalid, { sha256 });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.status).toBe("invalid_raw");
      expect(result.issues.map((issue) => issue.code)).toContain("L2_RECORD_ID_INPUT_INVALID");
    }
  });

  it("rejects non-record and non-string bookAliases as typed invalid_raw", async () => {
    for (const bookAliases of [null, [] as unknown, { Kings: 1 }]) {
      const invalid = syntheticChapter({
        parserProfile: { family: "KJV_GATE_B", version: 1, ordinalMode: "CANONICAL",
          bookAliases: bookAliases as unknown as Record<string, string> },
      });
      const result = await transformNormalizedFingerprintChapterToL2Result(invalid, { sha256 });
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.status).toBe("invalid_raw");
        expect(result.issues.map((issue) => issue.code)).toContain("L2_RECORD_ID_INPUT_INVALID");
      }
    }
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
    const totalEnd = l2End;

    expect(first).toEqual(second);
    expect(first).toHaveLength(5);
    expect(first.flatMap((chapter) => chapter.steps)).toHaveLength(18);
    const chapterStatusCounts = first.reduce<Record<string, number>>((counts, chapter) => {
      counts[chapter.transform.status] = (counts[chapter.transform.status] ?? 0) + 1;
      return counts;
    }, {});
    console.log(`L2_STATUS_COUNTS=${JSON.stringify(chapterStatusCounts)}`);
    expect(chapterStatusCounts).toEqual({ complete: 5 });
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
    const prepared = await readFile(join(process.cwd(), "local-output", "fingerprint-provisioning", "kjv-native", "KJV-BRM-PREPARED-PROJECT-V1.json"));
    expect(prepared.byteLength).toBe(8268588);
    expect(await sha256(prepared)).toBe("648e41940e4d8583b0b625e0c3a354ee037c8b33de8d4bdf42620da9f6a044ba");
    const preparedJson = JSON.parse(prepared.toString("utf8")) as { readonly packageIdentity: string };
    expect(preparedJson.packageIdentity).toBe("90f7b916c37b529befeb9d74506def626a6d3217d2af3d881bc06a198389c336");
    const nativeAsset = await readFile(join(
      process.cwd(), "macos-build-assets", "m2b1-b5-light", "assets", "brm-fingerprint-kjv.sqlite",
    ));
    expect(nativeAsset.byteLength).toBe(84320256);
    expect(await sha256(nativeAsset)).toBe("e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67");
    console.log(`BRIDGE_TIME_MS=${(bridgeEnd - bridgeStart).toFixed(3)}`);
    console.log(`L2_TIME_MS=${(l2End - l2Start).toFixed(3)}`);
    console.log(`TOTAL_TIME_MS=${(totalEnd - bridgeStart).toFixed(3)}`);
  }, 120_000);
});
