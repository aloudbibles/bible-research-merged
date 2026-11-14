import { describe, expect, it } from "vitest";
import { parsePreparationSourceRange } from "../../../../src/core/fingerprint/preparation/fingerprintSourceRange.js";
import {
  GROK_PARSER_PROFILE, normalizeGrokProvisioning,
} from "../../../../src/core/fingerprint/preparation/grokProvisioningNormalizer.js";
import {
  grokTerminalEntry, parseGrokProvisioningBytes, parseGrokProvisioningText,
} from "../../../../src/core/fingerprint/preparation/grokProvisioningParser.js";

const STEP = (label: string, range: string, bfc = "PASS | checked") => [
  label, `sourceRange: ${range}`, "sourceSummary: summary", "actorRole: Joshua", "action: commands",
  "target: people", "stateChange: ready", "relationToPrevious: START", `BOUNDED_FIDELITY_CHECK: ${bfc}`, "",
];

interface Options {
  version?: string; inlineHeader?: boolean; extraHeader?: string[]; correction?: boolean; tailExtra?: string[];
  totalSteps?: number; chapterBody?: string[]; mapping?: boolean; stepsPerChapter?: string[];
}

function artifact(options: Options = {}): string {
  const header = options.inlineHeader === false
    ? ["PROJECT: FP-PROVISIONING-03", "GUIDE_VERSION: V0.5", "GOVERNING_GUIDE:", "guide.md", "EXPECTED_CHAPTERS:", "1"]
    : ["PROJECT: FP-PROVISIONING-03", `GUIDE_VERSION: ${options.version ?? "V0.5"}`, "GOVERNING_GUIDE: guide.md", "EXPECTED_CHAPTERS: 1"];
  const body = options.chapterBody ?? [
    ...STEP("S01", "约书亚记 1:1-9"), ...STEP("S02", "约书亚记 1:10-18"),
  ];
  return [
    ...header, ...(options.extraHeader ?? []), "=".repeat(20), "",
    "### CHAPTER 001 — Joshua 1 | 约书亚记1",
    "PASSAGE: Joshua 1 (约书亚记 1:1-18)", "STATUS: COMPLETED", "SUMMARY: opening",
    "MAJOR_MOVEMENTS_IDENTIFIED: 2", "MAJOR_MOVEMENTS_REPRESENTED: 2",
    ...(options.mapping ? ["MOVEMENT_MAPPING_NOTE: MM=2"] : []), "",
    ...body, "=".repeat(20), "FINAL GATE (computed by script)",
    "CHAPTERS_COMPLETED: 1", "CHAPTERS_PENDING: 0", `TOTAL_STEPS: ${options.totalSteps ?? 2}`,
    "BARE_BFC_PASS_COUNT: 0", "MAJOR_MOVEMENTS_IDENTIFIED_TOTAL: 2", "MAJOR_MOVEMENTS_REPRESENTED_TOTAL: 2",
    "STEPS_PER_CHAPTER:", ...(options.stepsPerChapter ?? ["001 Joshua 1: 2"]),
    "STEPS_PER_CHAPTER_HISTOGRAM (steps: chapters):", "2: 1",
    "INPUT_ANOMALIES: 1 (listed)", "  - Luke 1:2 EMPTY in corpus", ...(options.tailExtra ?? []),
    "CHECKPOINT_STATUS: DONE", "  2026-01-01T00:00:00 CP01 first=Joshua 1", "wrapped continuation",
    "PROVISIONING_STATUS: COMPLETED", "SEMANTIC_QC_STATUS: NOT_INDEPENDENTLY_REVIEWED",
    ...(options.correction ? ["CORRECTION_V05R: bounded fix"] : []),
    "END OF GENERATOR ARTIFACT", "",
  ].join("\n");
}

const codes = (text: string) => parseGrokProvisioningText(text).diagnostics.map((entry) => entry.code);
const errors = (text: string) => parseGrokProvisioningText(text).diagnostics.filter((entry) => entry.severity === "ERROR").map((entry) => entry.code);

describe("Grok provisioning parser", () => {
  it("parses a valid artifact with exact counts and no errors", () => {
    const result = parseGrokProvisioningText(artifact());
    expect(errors(artifact())).toEqual([]);
    expect(result.valid).toBe(true);
    expect(result.artifactVersion).toBe("V0.5");
    expect(result.chapters).toHaveLength(1);
    expect(result.stepCount).toBe(2);
    expect(result.chapters[0]!.passageRange).toEqual({ bookName: "约书亚记", chapter: 1, startVerse: 1, endVerse: 18 });
    expect(codes(artifact())).toContain("SEMANTIC_QC_NOT_INDEPENDENTLY_REVIEWED");
  });

  it("accepts a BOM, CRLF and strict UTF-8 bytes without altering results", () => {
    const text = artifact();
    const bytes = new TextEncoder().encode(`\uFEFF${text.replace(/\n/gu, "\r\n")}`);
    const result = parseGrokProvisioningBytes(bytes);
    expect(result.valid).toBe(true);
    expect(result.sourceByteLength).toBe(bytes.byteLength);
    expect(result.chapters[0]!.steps[1]!.sourceSummary).toBe("summary");
  });

  it("rejects malformed UTF-8 explicitly", () => {
    const result = parseGrokProvisioningBytes(new Uint8Array([0xff, 0xfe, 0x41]));
    expect(result.valid).toBe(false);
    expect(result.diagnostics[0]!.code).toBe("UTF8_INVALID");
  });

  it("reads header values placed on the next line", () => {
    const result = parseGrokProvisioningText(artifact({ inlineHeader: false }));
    expect(result.metadata.governingGuide).toBe("guide.md");
    expect(result.metadata.expectedChapters).toBe(1);
    expect(result.valid).toBe(true);
  });

  it("retains unknown header metadata as extras and rejects duplicate headers", () => {
    expect(parseGrokProvisioningText(artifact({ extraHeader: ["NEW_KEY: kept"] })).metadata.extras).toEqual({ NEW_KEY: "kept" });
    expect(errors(artifact({ extraHeader: ["PROJECT: other"] }))).toContain("HEADER_FIELD_DUPLICATE");
  });

  it("signals V0.5R only through CORRECTION_V05R", () => {
    const result = parseGrokProvisioningText(artifact({ correction: true }));
    expect(result.artifactVersion).toBe("V0.5R");
    expect(result.corrections).toHaveLength(1);
    expect(result.valid).toBe(true);
    expect(errors(artifact({ version: "V0.6" }))).toContain("GUIDE_VERSION_UNSUPPORTED");
  });

  it("supports suffixed Step labels and rejects orphan suffixes", () => {
    const suffixed = [...STEP("S01", "约书亚记 1:1-9"), ...STEP("S01A", "约书亚记 1:10-18")];
    expect(errors(artifact({ chapterBody: suffixed, totalSteps: 2 }))).toEqual([]);
    const orphan = [...STEP("S01", "约书亚记 1:1-9"), ...STEP("S03A", "约书亚记 1:10-18")];
    expect(errors(artifact({ chapterBody: orphan }))).toContain("STEP_ORDER_MISMATCH");
  });

  it("splits BFC into status and explanation and flags bare PASS", () => {
    const body = [...STEP("S01", "约书亚记 1:1-9", "PASS"), ...STEP("S02", "约书亚记 1:10-18", "PASS | a | b")];
    const result = parseGrokProvisioningText(artifact({ chapterBody: body }));
    expect(result.chapters[0]!.steps[0]!.boundedFidelityCheck).toEqual({ raw: "PASS", status: "PASS", explanation: null });
    expect(result.chapters[0]!.steps[1]!.boundedFidelityCheck.explanation).toBe("a | b");
    expect(result.diagnostics.map((entry) => entry.code)).toContain("BFC_BARE_PASS");
    expect(errors(artifact({ chapterBody: body }))).toContain("TERMINAL_COUNT_MISMATCH");
  });

  it("retains MOVEMENT_MAPPING_NOTE and unrecognized Step fields", () => {
    const body = [...STEP("S01", "约书亚记 1:1-9"), "extraField: x", ...STEP("S02", "约书亚记 1:10-18")];
    const result = parseGrokProvisioningText(artifact({ mapping: true, chapterBody: body }));
    expect(result.chapters[0]!.movementMappingNote).toBe("MM=2");
    expect(result.chapters[0]!.steps[0]!.unrecognizedFields[0]).toMatchObject({ name: "extraField", value: "x" });
    expect(result.valid).toBe(true);
  });

  it("parses wrapped terminal records and keeps stray notes out of scalar fields", () => {
    const result = parseGrokProvisioningText(artifact({ tailExtra: ["NEXT_CHAPTER_NOT_GENERATED: NONE", "scope completed note"] }));
    const checkpoint = grokTerminalEntry(result.terminal, "CHECKPOINT_STATUS")!;
    expect(checkpoint.items).toEqual(["2026-01-01T00:00:00 CP01 first=Joshua 1 wrapped continuation"]);
    expect(grokTerminalEntry(result.terminal, "NEXT_CHAPTER_NOT_GENERATED")!.value).toBe("NONE");
    expect(result.terminal!.notes.map((note) => note.text)).toContain("scope completed note");
    expect(grokTerminalEntry(result.terminal, "INPUT_ANOMALIES")!.items).toHaveLength(1);
  });

  it("cross-checks terminal counts and per-chapter records", () => {
    expect(errors(artifact({ totalSteps: 3 }))).toContain("TERMINAL_COUNT_MISMATCH");
    expect(errors(artifact({ stepsPerChapter: ["001 Joshua 1: 3"] }))).toContain("STEPS_PER_CHAPTER_MISMATCH");
  });

  it("fails closed on missing tail, end marker and chapters", () => {
    const text = artifact();
    expect(errors(text.slice(0, text.indexOf("FINAL GATE")))).toContain("TAIL_MISSING");
    expect(errors(text.replace("END OF GENERATOR ARTIFACT", ""))).toContain("END_MARKER_MISSING");
    expect(parseGrokProvisioningText("PROJECT: X\n").valid).toBe(false);
  });

  it("rejects missing or duplicate Step fields and continuation lines", () => {
    const missing = STEP("S01", "约书亚记 1:1-18").filter((line) => !line.startsWith("action:"));
    expect(errors(artifact({ chapterBody: missing, totalSteps: 1 }))).toContain("STEP_FIELD_MISSING");
    const duplicate = [...STEP("S01", "约书亚记 1:1-18").slice(0, -1), "action: again", ""];
    expect(errors(artifact({ chapterBody: duplicate, totalSteps: 1 }))).toContain("STEP_FIELD_DUPLICATE");
    const wrapped = [...STEP("S01", "约书亚记 1:1-18").slice(0, -1), "continuation of nothing", ""];
    expect(errors(artifact({ chapterBody: wrapped, totalSteps: 1 }))).toContain("BODY_LINE_UNRECOGNIZED");
  });

  it("detects verse coverage gaps, overlaps and chapter mismatches", () => {
    const gap = [...STEP("S01", "约书亚记 1:1-8"), ...STEP("S02", "约书亚记 1:10-18")];
    expect(errors(artifact({ chapterBody: gap }))).toContain("VERSE_COVERAGE_GAP");
    const overlap = [...STEP("S01", "约书亚记 1:1-10"), ...STEP("S02", "约书亚记 1:10-18")];
    expect(errors(artifact({ chapterBody: overlap }))).toContain("VERSE_COVERAGE_OVERLAP");
    const other = [...STEP("S01", "约书亚记 1:1-9"), ...STEP("S02", "约书亚记 2:10-18")];
    expect(errors(artifact({ chapterBody: other }))).toContain("SOURCE_RANGE_OUTSIDE_PASSAGE");
    expect(errors(artifact({ chapterBody: ["S01", "sourceRange: bad"] }))).toContain("SOURCE_RANGE_INVALID");
  });
});

describe("Grok normalizer", () => {
  const source = { sourceId: "fp03", sha256: "0".repeat(64), byteLength: 1 };

  it("maps a valid parse to prepared chapters with verbatim Step content and project-local identity", () => {
    const parsed = parseGrokProvisioningText(artifact({ correction: true, mapping: true }));
    const [chapter] = normalizeGrokProvisioning(parsed, { projectId: "FP-PROVISIONING-03", workCode: "CUVS", source });
    expect(chapter).toMatchObject({ bookCode: "Josh", chapter: 1, status: "COMPLETED", workCode: "CUVS" });
    expect(chapter!.parserProfile).toMatchObject({ family: "V05", ordinalMode: "PROJECT_LOCAL" });
    expect(chapter!.steps.map((step) => step.stepOrder)).toEqual([1, 2]);
    expect(chapter!.steps[0]).toMatchObject({ stepLabel: "S01", generatorSelfCheck: "PASS | checked", actorObservation: "Joshua" });
    expect(chapter!.pressureAssessment.granularityPressure).toBe("NOT_ASSESSED");
    expect(JSON.stringify(chapter!.provenance)).toContain("MM=2");
    expect(Object.isFrozen(chapter)).toBe(true);
  });

  it("stores canonical English Step ranges that parse without aliases and retains the authored text in provenance", () => {
    const parsed = parseGrokProvisioningText(artifact());
    const [chapter] = normalizeGrokProvisioning(parsed, { projectId: "FP-PROVISIONING-03", workCode: "CUVS", source });
    expect(chapter!.steps.map((step) => step.sourceRange)).toEqual(["Joshua 1:1-9", "Joshua 1:10-18"]);
    for (const step of chapter!.steps) {
      expect(parsePreparationSourceRange(step.sourceRange, { ...GROK_PARSER_PROFILE, bookAliases: {} }))
        .toMatchObject({ bookCode: "Josh", chapter: 1 });
    }
    expect(JSON.stringify(chapter!.steps[0]!.provenance)).toContain("约书亚记 1:1-9");
  });

  it("refuses to normalize an invalid parse or an unknown book", () => {
    const options = { projectId: "p", workCode: "CUVS", source };
    expect(() => normalizeGrokProvisioning(parseGrokProvisioningText(artifact({ totalSteps: 9 })), options)).toThrow();
    const unknown = artifact().replace(/约书亚记/gu, "未知书");
    expect(() => normalizeGrokProvisioning(parseGrokProvisioningText(unknown), options)).toThrow(/SCRIPTURE_RANGE_INVALID|PARSER_REQUIRED/u);
  });
});
