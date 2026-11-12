import { setImmediate } from "node:timers/promises";
import { beforeAll, describe, expect, it } from "vitest";
import { canonicalFingerprintJson } from "../../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { parseFingerprintTxt } from "../../../../src/core/fingerprint/import/parseFingerprintTxt.js";
import {
  prepareFingerprintProject, serializePreparedFingerprintProject, validatePreparedFingerprintProject, workAwareArtifactKey,
} from "../../../../src/core/fingerprint/preparation/prepareFingerprintProject.js";
import {
  resolvePreparationSourceAuthority, validatePreparationSourceSelection,
} from "../../../../src/core/fingerprint/preparation/preparationSourceAuthority.js";
import type { InventoryChapter } from "../../../../src/core/fingerprint/inventory/fingerprintInventoryTypes.js";
import { fixture, encode, hash, serialize } from "./fixtureFactory.js";

describe("Synthetic preparation projects", () => {
  let base: Awaited<ReturnType<typeof fixture>>;
  beforeAll(async () => { base = await fixture(); });

  function inventoryInput(change: Partial<InventoryChapter>, targetChapter = 1) {
    const inventoryBytes = serialize({
      ...base.inventory, chapters: base.inventory.chapters.map((chapter) =>
        chapter.bookCode === "Num" && chapter.chapter === targetChapter ? { ...chapter, ...change } : chapter),
    });
    return { ...base.inputs[1]!, inventoryBytes, selection: { ...base.selection, inventoryIdentity: hash(inventoryBytes) } };
  }

  it.each([
    ["A required-like optional field", (text: string) => text.replace(
      "target: Synthetic target", "target: Synthetic target\ntarget value: conflicting target",
    )],
    ["B malformed field after artifact footer", (text: string) => text + "\nGENERATOR FOOTER\naction = malformed"],
  ])("closes original false-PASS probe %s", async (_name, transform) => {
    const changed = await fixture({ index: 1, transform });
    await expect(prepareFingerprintProject(changed.inputs[1]!)).rejects.toThrow("PARSER_REQUIRED_FIELD_INVALID");
  });

  it.each([
    ["C source span", { sourceChapterLineStart: 1000000000, sourceChapterLineEnd: 1000000001 }],
    ["C Step count", { stepCount: 9999 }],
  ])("closes original false-PASS probe %s", async (_name, change) => {
    await expect(prepareFingerprintProject(inventoryInput(change))).rejects.toThrow("SOURCE_SELECTION_MISMATCH");
  });

  it.each([
    ["target", "target value: conflicting target"],
    ["target", "target_value: conflicting target"],
    ["target", "target-value: conflicting target"],
    ["target", "target extra: conflicting target"],
    ["target", "target = conflicting target"],
    ["target", "**target value:** conflicting target"],
    ["target", "**target\\_value:** conflicting target"],
    ["target", "_target-value_: conflicting target"],
    ["target", "- **target extra:** conflicting target"],
    ["action", "action value: malformed"],
    ["action", "action = malformed"],
    ["action", "**action\\_value:** malformed"],
    ["sourceRange", "sourceRange value: Numbers 1:1"],
    ["sourceRange", "sourceRange = Numbers 1:1"],
    ["sourceRange", "**source\\_Range\\_value:** Numbers 1:1"],
    ["STATUS", "STATUS value: COMPLETED"],
    ["STATUS", "STATUS = COMPLETED"],
    ["STATUS", "**STATUS\\_value:** COMPLETED"],
    ["SUMMARY", "SUMMARY value: malformed"],
    ["PASSAGE", "PASSAGE value: Numbers 1"],
    ["sourceSummary", "sourceSummary_value: malformed"],
    ["actorRole", "actorRole-value: malformed"],
    ["stateChange", "stateChange value: malformed"],
    ["relationToPrevious", "relationToPrevious = malformed"],
    ["BOUNDED_FIDELITY_CHECK", "**BOUNDED\\_FIDELITY\\_CHECK\\_value:** malformed"],
    ["MAJOR_MOVEMENTS_IDENTIFIED", "MAJOR_MOVEMENTS_IDENTIFIED value: 2"],
    ["MAJOR_MOVEMENTS_REPRESENTED", "MAJOR_MOVEMENTS_REPRESENTED = 2"],
  ])("rejects malformed %s attempt %s with exact field and artifact line context", async (field, line) => {
    const changed = await fixture({ index: 1, transform: (text) =>
      text.replace("target: Synthetic target", `target: Synthetic target\n${line}`) });
    // Inventory V1 structural PASS is not certification of required semantic field syntax.
    const inventoryBytes = serialize({ ...changed.inventory, diagnostics: [] });
    const input = {
      ...changed.inputs[1]!, inventoryBytes,
      selection: { ...changed.selection, inventoryIdentity: hash(inventoryBytes) },
    };
    const actualLine = new TextDecoder().decode(input.sources[0]!.bytes).split("\n").indexOf(line) + 1;
    await expect(prepareFingerprintProject(input)).rejects.toMatchObject({
      diagnostics: [{
        code: "PARSER_REQUIRED_FIELD_INVALID", stage: "parse", field, line: actualLine,
        projectId: input.projectId, workCode: "CUVS", source: input.sources[0]!.sourceId,
      }],
    });
  });

  it.each([
    ["header", (text: string) => "target value: conflicting target\n" + text],
    ["GENERATOR FOOTER", (text: string) => text + "\nGENERATOR FOOTER\naction = malformed"],
    ["FINAL AUDIT", (text: string) => text + "\nFINAL AUDIT\ntarget value: conflicting target"],
    ["RUN SUMMARY", (text: string) => text + "\nRUN SUMMARY\nSTATUS = COMPLETED"],
    ["correction section", (text: string) => text.replace(
      "  preserved continuation", "  preserved continuation\nCORRECTION_NOTE: action and target status\nSUMMARY value: malformed",
    )],
    ["trailing audit area", (text: string) => text + "\nGENERATOR FOOTER\nAUDIT_NOTE: retained\nCHECKPOINT: retained\naction = malformed"],
  ])("scans malformed required attempts throughout the artifact, including %s", async (_area, transform) => {
    const changed = await fixture({ index: 1, transform });
    await expect(prepareFingerprintProject(changed.inputs[1]!)).rejects.toThrow("PARSER_REQUIRED_FIELD_INVALID");
  });

  async function expectMalformedMarkdown(
    line: string, field: string, transform: (text: string) => string,
  ) {
    // Let Vitest flush worker updates between CPU-bound synthetic probes.
    await setImmediate();
    const changed = await fixture({ index: 1, transform });
    const input = changed.inputs[1]!;
    const actualLine = new TextDecoder().decode(input.sources[0]!.bytes).split("\n").indexOf(line) + 1;
    expect(actualLine).toBeGreaterThan(0);
    await expect(prepareFingerprintProject(input)).rejects.toMatchObject({
      diagnostics: [{
        code: "PARSER_REQUIRED_FIELD_INVALID", stage: "parse", field, line: actualLine,
        projectId: input.projectId, workCode: "CUVS", source: input.sources[0]!.sourceId,
      }],
    });
  }

  it.each([
    ["target", "target value:"], ["target", "target_value:"], ["target", "target-value:"], ["target", "target ="],
    ["action", "action value:"], ["action", "action ="],
    ["sourceRange", "sourceRange value:"], ["sourceRange", "sourceRange ="],
    ["STATUS", "STATUS value:"], ["STATUS", "STATUS ="],
    ["SUMMARY", "SUMMARY value:"], ["SUMMARY", "SUMMARY ="],
  ].flatMap(([field, attempt], index) => [
    "", ["> ", ">> ", "> > "][index % 3]!, ["* ", "- ", "+ "][index % 3]!,
    ["1. ", "10. ", "1) "][index % 3]!, ["> * ", "* > ", "> 1. ", "1. > "][index % 4]!,
  ].map((wrapper) => [field!, `${wrapper}${attempt} conflicting value`])))(
    "rejects wrapped malformed %s field %s with exact diagnostic context", async (field, line) => {
      await expectMalformedMarkdown(line, field, (text) => `${text}\nGENERATOR FOOTER\n${line}`);
    },
  );

  it.each(([
    ["header", (text: string, line: string) => `${line}\n${text}`],
    ["chapter metadata", (text: string, line: string) => text.replace(
      "SUMMARY: Synthetic chapter summary.", `SUMMARY: Synthetic chapter summary.\n${line}`,
    )],
    ["Step", (text: string, line: string) => text.replace("target: Synthetic target", `target: Synthetic target\n${line}`)],
    ["empty correction", (text: string, line: string) => text.replace(
      "  preserved continuation", `  preserved continuation\nCORRECTION_NOTE:\n${line}`,
    )],
    ["GENERATOR FOOTER", (text: string, line: string) => `${text}\nGENERATOR FOOTER\n${line}`],
    ["FINAL AUDIT", (text: string, line: string) => `${text}\nFINAL AUDIT\n${line}`],
    ["RUN SUMMARY", (text: string, line: string) => `${text}\nRUN SUMMARY\n${line}`],
    ["trailing audit", (text: string, line: string) => `${text}\nGENERATOR FOOTER\nAUDIT_NOTE: retained\nCHECKPOINT: retained\n${line}`],
  ] as const).flatMap(([area, place]) => [
    "* **target value:** conflicting target",
    "> **target value:** conflicting target",
    "1. **target value:** conflicting target",
  ].map((line) => ({ area, line, place }))))(
    "closes original Markdown bypass after $area: $line", async ({ line, place }) => {
      await expectMalformedMarkdown(line, "target", (text) => place(text, line));
    },
  );

  it.each([
    "> **target value:** malformed", "* *target value:* malformed", "1. __target value:__ malformed",
    "+ _target value:_ malformed", "> * **target\\_value:** malformed",
    "* > **target value:** malformed", "> 1. **action = malformed**",
    "1. > **STATUS value:** COMPLETED", "2. **action = malformed**", "10. **STATUS value:** COMPLETED",
    "  \t> \t- \t**target value:** malformed",
  ])("recognizes finite emphasis and nested wrappers: %s", async (line) => {
    const field = line.includes("STATUS") ? "STATUS" : line.includes("action") ? "action" : "target";
    await expectMalformedMarkdown(line, field, (text) => `${text}\nFINAL AUDIT\n${line}`);
  });

  it.each([8, 9])("fails closed at Markdown wrapper depth %i", async (depth) => {
    const line = "> ".repeat(depth) + "**target value:** conflicting target";
    await expectMalformedMarkdown(line, depth === 8 ? "target" : "markdownWrapperDepth",
      (text) => `${text}\nGENERATOR FOOTER\n${line}`);
  });

  it("accepts prose at the wrapper limit but rejects deeper nesting without scanning indefinitely", async () => {
    const prose = "> ".repeat(8) + "The target wording was clarified.";
    const changed = await fixture({ index: 1, transform: (text) => `${text}\nGENERATOR FOOTER\n${prose}` });
    const project = await prepareFingerprintProject(changed.inputs[1]!);
    expect(canonicalFingerprintJson(project.chapters.at(-1)!.provenance)).toContain(prose);
    const overflow = "> " + prose;
    await expectMalformedMarkdown(overflow, "markdownWrapperDepth", (text) => `${text}\nGENERATOR FOOTER\n${overflow}`);
  });

  it("preserves Markdown prose, non-list punctuation and optional metadata as provenance", async () => {
    const prose = [
      "* The target wording was clarified.", "> The action remains unchanged.", "1. This summary is prose.",
      "-target is not a list.", "+target is not a list.", "*target is not a list.",
    ];
    const footer = [
      "GENERATOR FOOTER", "* PROVISIONING_STATUS: COMPLETED",
      "* SEMANTIC_QC_STATUS: NOT_INDEPENDENTLY_REVIEWED",
    ];
    const changed = await fixture({ index: 1, transform: (text) => text.replace(
      "  preserved continuation",
      `  preserved continuation\nCORRECTION_NOTE:\n${prose.join("\n")}\nMOVEMENT_MAPPING_NOTE:\n> The action remains mapped to S01.`,
    ) + `\n${footer.join("\n")}` });
    const project = await prepareFingerprintProject(changed.inputs[1]!);
    const first = canonicalFingerprintJson(project.chapters[0]!.provenance);
    for (const line of [...prose, "> The action remains mapped to S01."]) expect(first).toContain(line);
    const last = canonicalFingerprintJson(project.chapters.at(-1)!.provenance);
    for (const line of footer) expect(last).toContain(line);
    expect(project.chapters[0]!.steps[0]!.targetObservation).toBe("Synthetic target");
    expect(project.diagnostics).toEqual([]);
  });

  it.each(["GENERATOR FOOTER", "FINAL AUDIT", "RUN SUMMARY"])(
    "retains legal optional/correction/%s metadata without inventing required STATUS", async (footer) => {
      const changed = await fixture({ index: 1, transform: (text) => text.replace(
        "MOVEMENT_MAPPING_NOTE: Synthetic mapping",
        "MOVEMENT_MAPPING_NOTE: action target status\nCORRECTION_NOTE: action target status\nGENERATOR: status action target",
      ) + `\n${footer}\nPROVISIONING_STATUS: COMPLETED\nSEMANTIC_QC_STATUS: COMPLETED\nTOTAL_STEPS: 74\nCHAPTERS_COMPLETED: 74` });
      const project = await prepareFingerprintProject(changed.inputs[1]!);
      expect(project.chapters[0]!.status).toBe("COMPLETED");
      const first = canonicalFingerprintJson(project.chapters[0]!.provenance);
      expect(first).toContain("CORRECTION_NOTE");
      expect(first).toContain("action target status");
      const last = canonicalFingerprintJson(project.chapters.at(-1)!.provenance);
      for (const name of ["PROVISIONING_STATUS", "SEMANTIC_QC_STATUS", "TOTAL_STEPS", "CHAPTERS_COMPLETED"]) {
        expect(last).toContain(name);
      }
      expect(project.diagnostics).toEqual([]);
    },
  );

  it("preserves approved Markdown and escaped-underscore required-field syntax", async () => {
    const changed = await fixture({ index: 1, transform: (text) => text
      .replace("STATUS: COMPLETED", "**STATUS:** COMPLETED")
      .replace("SUMMARY: Synthetic chapter summary.", "**SUMMARY:** Synthetic chapter summary.")
      .replace("sourceRange: Numbers 1:1-2", "**source\\_Range:** Numbers 1:1-2")
      .replace("action: Synthetic action", "**action:** Synthetic action")
      .replace("target: Synthetic target", "**target:** Synthetic target")
      .replace("BOUNDED_FIDELITY_CHECK: PASS", "**BOUNDED\\_FIDELITY\\_CHECK:** PASS") });
    const project = await prepareFingerprintProject(changed.inputs[1]!);
    expect(project.chapters[0]).toMatchObject({
      status: "COMPLETED", summary: "Synthetic chapter summary.",
      steps: [{ sourceRange: "Numbers 1:1-2", actionObservation: "Synthetic action", targetObservation: "Synthetic target" }],
    });
  });

  it.each([
    ["zero start", () => ({ sourceChapterLineStart: 0 })],
    ["reversed", () => ({ sourceChapterLineStart: 10, sourceChapterLineEnd: 9 })],
    ["beyond current bytes", () => ({ sourceChapterLineEnd: new TextDecoder().decode(base.inputs[1]!.sources[0]!.bytes).split("\n").length + 1 })],
    ["billion-line span", () => ({ sourceChapterLineStart: 1000000000, sourceChapterLineEnd: 1000000001 })],
    ["previous chapter start", () => ({ sourceChapterLineStart: 3 })],
    ["crosses next PASSAGE", () => ({ sourceChapterLineEnd: base.inventory.chapters.find((c) => c.bookCode === "Num" && c.chapter === 3)!.sourceChapterLineStart })],
    ["wrong chapter", () => {
      const wrong = base.inventory.chapters.find((c) => c.bookCode === "Num" && c.chapter === 3)!;
      return { sourceChapterLineStart: wrong.sourceChapterLineStart, sourceChapterLineEnd: wrong.sourceChapterLineEnd };
    }],
    ["does not anchor PASSAGE", () => {
      const fact = base.inventory.chapters.find((c) => c.bookCode === "Num" && c.chapter === 2)!;
      return { sourceChapterLineStart: fact.sourceChapterLineStart + 1 };
    }],
    ["wrong source", () => ({ sourceRelativePath: base.selection.projects[0]!.sources[0]!.sourceId })],
    ["wrong source filename", () => ({ sourceFile: "another-source.txt" })],
  ])("authority rejects Inventory span %s against current selected bytes", async (_name, change) => {
    const input = inventoryInput(change(), 2);
    await expect(resolvePreparationSourceAuthority({ ...input, evidenceIdentity: input.evidence.identity }))
      .rejects.toThrow("SOURCE_SELECTION_MISMATCH");
    await expect(prepareFingerprintProject(input)).rejects.toThrow("SOURCE_SELECTION_MISMATCH");
  });

  it.each([2, 9999, 0])("authority rejects Inventory Step count %i against actual ordered Steps", async (stepCount) => {
    const input = inventoryInput({ stepCount });
    await expect(resolvePreparationSourceAuthority({ ...input, evidenceIdentity: input.evidence.identity }))
      .rejects.toThrow("SOURCE_SELECTION_MISMATCH");
    await expect(prepareFingerprintProject(input)).rejects.toThrow("SOURCE_SELECTION_MISMATCH");
  });

  it("accepts a real Inventory span starting at CHAPTER while preserving the distinct parsed PASSAGE span", async () => {
    const fact = base.inventory.chapters.find((c) => c.bookCode === "Num" && c.chapter === 1)!;
    const input = inventoryInput({ sourceChapterLineStart: fact.sourceChapterLineStart - 1 });
    const { authority, chapters } = await resolvePreparationSourceAuthority({ ...input, evidenceIdentity: input.evidence.identity });
    const expectedInventory = { lineStart: fact.sourceChapterLineStart - 1, lineEnd: fact.sourceChapterLineEnd };
    expect(authority.inventorySpans[0]).toEqual(expectedInventory);
    expect(chapters[0]!.inventorySelectedSpan).toEqual(expectedInventory);
    const project = await prepareFingerprintProject(input);
    expect(project.chapters[0]!.inventorySelectedSpan).toEqual(expectedInventory);
    expect(project.chapters[0]!.parsedChapterSpan).toEqual(chapters[0]!.parsedChapterSpan);
    expect(project.chapters[0]!.parsedChapterSpan.lineStart).toBe(fact.sourceChapterLineStart);
    expect(project.chapters[0]!.parsedChapterSpan).not.toEqual(expectedInventory);
  });

  it("authority hash-checks and parses its captured byte snapshot despite caller mutation during hashing", async () => {
    const input = base.inputs[1]!;
    const sources = input.sources.map((source) => ({ ...source, bytes: new Uint8Array(source.bytes) }));
    let hashedSource = false;
    const { authority, chapters } = await resolvePreparationSourceAuthority({
      ...input, sources, evidenceIdentity: input.evidence.identity,
      sha256: (bytes) => {
        const digest = hash(bytes);
        if (digest === base.selection.projects[1]!.sources[0]!.sha256) {
          hashedSource = true;
          sources[0]!.bytes.fill(0);
        }
        return digest;
      },
    });
    expect(hashedSource).toBe(true);
    expect(chapters).toHaveLength(authority.chapters.length);
    expect(chapters[0]!.steps).toHaveLength(1);
    expect(Object.isFrozen(chapters[0]!.steps[0])).toBe(true);
    await expect(resolvePreparationSourceAuthority({ ...input, sources, evidenceIdentity: input.evidence.identity }))
      .rejects.toThrow("SOURCE_ARTIFACT_HASH_MISMATCH");
  });

  it("wraps FP01 without modifying delegated parser output, diagnostics or spans", async () => {
    const input = base.inputs[0]!;
    const project = await prepareFingerprintProject(input);
    expect(project.chapters).toHaveLength(117);
    const parsed = parseFingerprintTxt({
      sourceId: input.sources[0]!.sourceId, path: input.sources[0]!.sourceId, bytes: input.sources[0]!.bytes,
    });
    expect(project.chapters[0]!.provenance).toMatchObject({
      delegatedParsedChapter: parsed.chapters[0], delegatedDiagnostics: parsed.diagnostics,
    });
    expect(project.chapters[0]!.parsedChapterSpan).toEqual({
      lineStart: parsed.chapters[0]!.startLine, lineEnd: parsed.chapters[0]!.endLine,
    });
    expect(project.chapters[0]!.inventorySelectedSpan).not.toEqual(project.chapters[0]!.parsedChapterSpan);
    expect(await prepareFingerprintProject(input)).toEqual(project);
  });

  it("normalizes multi-book V05, preserves movement/multiline/correction/footer metadata and never infers pressure", async () => {
    const changed = await fixture({ index: 1, transform: (text) =>
      text.replace("MOVEMENT_MAPPING_NOTE: Synthetic mapping", "MOVEMENT_MAPPING_NOTE: Synthetic mapping\nCORRECTION_DETAIL:\n  synthetic correction") +
      "\nGENERATOR FOOTER\nAUDIT_NOTE: synthetic footer\n  footer continuation" });
    const project = await prepareFingerprintProject(changed.inputs[1]!);
    expect(project.chapters[0]).toMatchObject({ bookCode: "Num", chapter: 1 });
    expect(project.chapters.at(-1)).toMatchObject({ bookCode: "Deut", chapter: 34 });
    expect(project.chapters[0]!.pressureAssessment).toEqual({
      multiActionPressure: "NOT_ASSESSED", multiParticipantPressure: "NOT_ASSESSED", granularityPressure: "NOT_ASSESSED",
    });
    expect(canonicalFingerprintJson(project.chapters[0]!.provenance)).toContain("synthetic correction");
    expect(canonicalFingerprintJson(project.chapters.at(-1)!.provenance)).toContain("footer continuation");
    expect(project.chapters[0]!.presentEmptyVerseIdentities).toEqual([2]);
    expect(project.chapters[0]!.verseIdentities).toEqual([1, 2]);
  });

  it("validates project-local ordinals separately from canonical Scripture identity", async () => {
    const project = await prepareFingerprintProject(base.inputs[5]!);
    expect(project.chapters[0]).toMatchObject({ bookCode: "Matt", chapter: 1 });
    const invalid = await fixture({ index: 5, transform: (text) => text.replace("CHAPTER 001", "CHAPTER 930") });
    await expect(prepareFingerprintProject(invalid.inputs[5]!)).rejects.toThrow("PARSER_REQUIRED_FIELD_INVALID");
  });

  it.each([
    ["missing required field", (text: string) => text.replace("actorRole: Synthetic actor\n", "")],
    ["duplicate required field", (text: string) => text.replace("action: Synthetic action", "action: Synthetic action\naction: duplicated")],
    ["malformed required field", (text: string) => text.replace("target: Synthetic target", "target = malformed")],
    ["duplicate STATUS inside Step", (text: string) => text.replace("S01", "S01\nSTATUS: COMPLETED")],
    ["malformed semantic line following metadata", (text: string) => text.replace("  preserved continuation", "  actorRole = malformed")],
    ["required Step field before Steps", (text: string) => text.replace("SUMMARY: Synthetic chapter summary.", "SUMMARY: Synthetic chapter summary.\naction: misplaced")],
    ["required Step field after chapter footer", (text: string) => text.replace("CHAPTER_FIDELITY_RESULT: PASS", "CHAPTER_FIDELITY_RESULT: PASS\naction: misplaced")],
    ["malformed required field after chapter footer", (text: string) => text.replace("CHAPTER_FIDELITY_RESULT: PASS", "CHAPTER_FIDELITY_RESULT: PASS\nactor Role = malformed")],
  ])("rejects %s without a partial package", async (_name, transform) => {
    const changed = await fixture({ index: 1, transform });
    await expect(prepareFingerprintProject(changed.inputs[1]!)).rejects.toThrow();
  });

  it("rejects missing Scripture, inconsistent present-empty states and coverage gaps", async () => {
    const input = base.inputs[1]!;
    await expect(prepareFingerprintProject({ ...input, evidence: {
      ...input.evidence, readChapter: () => { throw new Error("SCRIPTURE_CHAPTER_MISSING"); },
    } })).rejects.toThrow("SCRIPTURE_CHAPTER_MISSING");
    await expect(prepareFingerprintProject({ ...input, evidence: {
      ...input.evidence, readChapter: (book, chapter) => ({
        ...input.evidence.readChapter(book, chapter),
        verses: [{ identity: { workCode: "CUVS", bookCode: book, chapter, verse: 1 }, state: "PRESENT_TEXT", text: "" }],
      }),
    } })).rejects.toThrow("SCRIPTURE_CHAPTER_MISSING");
    const changed = await fixture({ index: 1, transform: (text) => text.replace("Numbers 1:1-2", "Numbers 1:1") });
    await expect(prepareFingerprintProject(changed.inputs[1]!)).rejects.toThrow("SCRIPTURE_RANGE_INVALID");
    expect(() => input.evidence.readVerseText("Num", 1, 3)).toThrow("SCRIPTURE_VERSE_MISSING");
    expect(input.evidence.readVerseText("Num", 1, 2)).toMatchObject({ state: "PRESENT_EMPTY", text: "" });
  });

  it("checks raw hashes before parsing, WorkCode, explicit selection and inventory bytes", async () => {
    const input = base.inputs[1]!;
    await expect(prepareFingerprintProject({ ...input, sources: input.sources.map((source) => ({
      ...source, bytes: encode("changed raw bytes"),
    })) })).rejects.toThrow("SOURCE_ARTIFACT_HASH_MISMATCH");
    await expect(prepareFingerprintProject({ ...input, inventoryBytes: encode("{}") })).rejects.toThrow("SOURCE_SELECTION_MISMATCH");
    await expect(prepareFingerprintProject({ ...input, evidence: {
      ...input.evidence, identity: { ...input.evidence.identity, workCode: "OTHER" },
    } })).rejects.toThrow("SCRIPTURE_WORK_MISMATCH");
    await expect(prepareFingerprintProject({ ...input, sources: [...input.sources, { sourceId: "FINAL.txt", bytes: encode("unlisted") }] }))
      .rejects.toThrow("SOURCE_SELECTION_MISMATCH");
  });

  it("rejects missing/duplicate/order/owner/unsupported-family selection independently of totals", async () => {
    const selected = base.selection.projects[1]!;
    const alter = (project: unknown) => ({ ...base.selection, projects: base.selection.projects.map((p, i) => i === 1 ? project : p) });
    for (const [selection, code] of [
      [alter({ ...selected, chapters: selected.chapters.slice(1) }), "CHAPTER_OWNER_MISMATCH"],
      [alter({ ...selected, chapters: [selected.chapters[0], ...selected.chapters.slice(0, -1)] }), "CHAPTER_DUPLICATE"],
      [alter({ ...selected, chapters: [...selected.chapters].reverse() }), "CHAPTER_ORDER_MISMATCH"],
      [alter({ ...selected, chapters: selected.chapters.map((chapter, i) => i === 0 ? { ...chapter, sourceId: "winner.txt" } : chapter) }), "CHAPTER_OWNER_MISMATCH"],
      [alter({ ...selected, parserProfile: { ...selected.parserProfile, family: "UNKNOWN" } }), "FORMAT_FAMILY_UNSUPPORTED"],
    ] as const) {
      await expect(prepareFingerprintProject({ ...base.inputs[1]!, selection })).rejects.toThrow(code);
    }
    expect(() => validatePreparationSourceSelection({ ...base.selection, extraAuthority: true })).toThrow();
  });

  it("domain-separates Work/passage keys while source and package corrections retain chapter keys", async () => {
    const coordinate = { bookCode: "Num", chapter: 1 };
    const key = await workAwareArtifactKey("CUVS", coordinate, hash);
    expect(await workAwareArtifactKey("CUVS", coordinate, hash)).toBe(key);
    expect(await workAwareArtifactKey("OTHER", coordinate, hash)).not.toBe(key);
    expect(await workAwareArtifactKey("CUVS", { ...coordinate, chapter: 2 }, hash)).not.toBe(key);
    const original = await prepareFingerprintProject(base.inputs[1]!);
    const changed = await fixture({ index: 1, transform: (text) => text.replace("Synthetic action", "Corrected synthetic action") });
    const corrected = await prepareFingerprintProject(changed.inputs[1]!);
    expect(corrected.packageIdentity).not.toBe(original.packageIdentity);
    expect(corrected.chapters.map((chapter) => chapter.artifactKey)).toEqual(original.chapters.map((chapter) => chapter.artifactKey));
  });

  it("distinguishes semantic package identity from serialized-byte content hash", async () => {
    const original = await prepareFingerprintProject(base.inputs[1]!);
    const serialized = await serializePreparedFingerprintProject(original, hash);
    expect(serialized.contentHash).toBe(hash(serialized.bytes));
    expect(serialized.contentHash).not.toBe(original.packageIdentity);
    const rerun = await serializePreparedFingerprintProject(await prepareFingerprintProject(base.inputs[1]!), hash);
    expect(rerun.contentHash).toBe(serialized.contentHash);
    expect(Buffer.compare(rerun.bytes, serialized.bytes)).toBe(0);
    expect(hash(serialize(original))).not.toBe(serialized.contentHash);
  });

  it("rejects stale packages and WorkCode conflicts against current verified inputs", async () => {
    const original = await prepareFingerprintProject(base.inputs[1]!);
    const changed = await fixture({ index: 1, transform: (text) => text.replace("Synthetic action", "Corrected synthetic action") });
    await expect(validatePreparedFingerprintProject(original, changed.inputs[1]!)).rejects.toThrow("PREPARED_PACKAGE_STALE");
    await expect(validatePreparedFingerprintProject({ ...original, workCode: "OTHER" }, base.inputs[1]!))
      .rejects.toThrow("PREPARED_PACKAGE_WORK_CODE_CONFLICT");
  });

  it("resolves explicit non-English range aliases without changing canonical PASSAGE authority", async () => {
    const changed = await fixture({ index: 5, transform: (text) => text.replace(/sourceRange: Matthew /gu, "sourceRange: 马太福音 ") });
    const selection = {
      ...changed.selection, projects: changed.selection.projects.map((project, i) => i !== 5 ? project : ({
        ...project, parserProfile: { ...project.parserProfile, bookAliases: { 马太福音: "Matt" } },
      })),
    };
    const project = await prepareFingerprintProject({ ...changed.inputs[5]!, selection });
    expect(project.chapters[0]).toMatchObject({ bookCode: "Matt", chapter: 1 });
    expect(project.chapters[0]!.steps[0]!.sourceRange).toBe("马太福音 1:1-2");
    await expect(prepareFingerprintProject(changed.inputs[5]!)).rejects.toThrow("SCRIPTURE_RANGE_INVALID");
  });

  it("rejects runtime paths and ambiguous alias spellings in selection", () => {
    const selected = base.selection.projects[1]!;
    const selection = (project: unknown) => ({ ...base.selection, projects: [project] });
    for (const sourceId of ["C:\\runtime\\source.txt", "/runtime/source.txt", "../source.txt"]) {
      expect(() => validatePreparationSourceSelection(selection({
        ...selected, sources: [{ ...selected.sources[0]!, sourceId }],
      }))).toThrow("SOURCE_SELECTION_MISMATCH");
    }
    expect(() => validatePreparationSourceSelection(selection({
      ...selected, parserProfile: { ...selected.parserProfile, bookAliases: { ALIAS: "Num", alias: "Deut" } },
    }))).toThrow("SOURCE_SELECTION_MISMATCH");
  });

  it("uses explicit source order rather than runtime enumeration order", async () => {
    const multiple = await fixture(undefined, true);
    const input = multiple.inputs[0]!;
    expect(input.sources).toHaveLength(2);
    const project = await prepareFingerprintProject(input);
    expect(await prepareFingerprintProject({ ...input, sources: [...input.sources].reverse() })).toEqual(project);
  });
});
