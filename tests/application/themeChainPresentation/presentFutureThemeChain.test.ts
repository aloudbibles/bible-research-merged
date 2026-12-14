import { describe, expect, it } from "vitest";
import {
  normalizeFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/index.js";
import {
  createFutureThemeChainPresentationKey,
  presentFutureThemeChain,
} from "../../../src/application/themeChainPresentation/index.js";
import type {
  FutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";

function syntheticInput(): FutureThemeChainInputV1 {
  const formulaId = "formula-translation-n-plus-644";
  const datasetId = "dataset:synthetic-u34";
  const memberId = "member:synthetic-u34";
  const chapterIds = ["chapter:alpha", "chapter:beta"] as const;
  const steps = chapterIds.flatMap((chapterThemeId, chapterIndex) => [
    {
      themeStepId: `step:${chapterThemeId}:first`,
      chapterThemeId,
      stepNo: 1,
      focus: `Focus ${chapterIndex + 1}.1 — synthetic`,
      correspondence: `Correspondence ${chapterIndex + 1}.1 — synthetic`,
      displayOrder: 20,
      stepSpecific: { opaqueExample: `step-${chapterIndex + 1}-1` },
    },
    {
      themeStepId: `step:${chapterThemeId}:second`,
      chapterThemeId,
      stepNo: 2,
      focus: `Focus ${chapterIndex + 1}.2 — synthetic`,
      correspondence: `Correspondence ${chapterIndex + 1}.2 — synthetic`,
      displayOrder: 10,
      stepSpecific: { opaqueExample: `step-${chapterIndex + 1}-2` },
    },
  ]);
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: {
      id: formulaId,
      expression: "n+644",
      title: "Synthetic formula title",
      summary: "Synthetic formula summary",
      formulaSpecific: { opaqueExample: "do not interpret" },
    },
    dataset: {
      datasetId,
      datasetCode: "SYNTHETIC_U34",
      title: "Synthetic U3.4 Dataset",
      datasetSpecific: { opaqueExample: "do not interpret" },
    },
    revision: {
      revisionId: "revision:synthetic-u34:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
      publicationStatus: "DRAFT",
      changeSummary: "Synthetic revision only",
      revisionSpecific: { opaqueExample: "do not interpret" },
    },
    members: [{
      memberId,
      memberKey: "SYNTHETIC",
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      bookLabel: "Synthetic Genesis",
      startChapter: 1,
      endChapter: 2,
      canonicalOrder: 1,
      parentDatasetId: datasetId,
      memberSpecific: { opaqueExample: "do not interpret" },
    }],
    chapters: chapterIds.map((chapterThemeId, index) => ({
      chapterThemeId,
      sequenceNo: index + 1,
      parentChapterThemeId: null,
      themeName: `Synthetic Chapter ${index + 1}`,
      themeShortLabel: `Synthetic ${index + 1}`,
      commonQuestion: `Synthetic question ${index + 1}`,
      compactQuestion: `Question ${index + 1}`,
      boundaryCounterevidence: `Counterevidence ${index + 1}`,
      researchStatus: "DRAFT",
      researchConfidence: "UNCLASSIFIED",
      displayOrder: index === 0 ? 2 : 1,
      chapterSpecific: { opaqueExample: `chapter-${index + 1}` },
    })),
    steps,
    stepMembers: steps.map((step, index) => ({
      stepMemberId: `step-member:${index + 1}`,
      stepThemeId: step.themeStepId,
      memberId,
      sourceReference: null,
      observation: null,
      referenceKind: "NONE",
      anchors: [],
      memberSpecific: { opaqueExample: `step-member-${index + 1}` },
    })),
    chapterMembers: [],
    anchors: [],
    transitions: [],
    notes: [],
    nPlus644: { opaqueExample: "do not interpret" },
  };
}

function project(input: FutureThemeChainInputV1 = syntheticInput()) {
  const validation = validateFutureThemeChainInputV1(input);
  expect(validation.valid).toBe(true);
  const normalized = normalizeFutureThemeChainInputV1(input);
  return { normalized, model: presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA") };
}

describe("presentFutureThemeChain", () => {
  it("CASE-P01 accepts the synthetic UNIT-C fixture and projects two Chapters with four Steps", () => {
    const { normalized, model } = project();
    expect(normalized.formula.expression).toBe("n+644");
    expect(model.navigationItems).toHaveLength(2);
    expect(model.navigationItems.flatMap((chapter) => chapter.steps)).toHaveLength(4);
  });

  it("CASE-P02 rejects invalid UNIT-C input before normalization", () => {
    const invalid = { ...syntheticInput(), format: "wrong-format" };
    expect(validateFutureThemeChainInputV1(invalid).valid).toBe(false);
    expect(() => normalizeFutureThemeChainInputV1(invalid)).toThrow();
  });

  it("CASE-P03 rejects duplicate Step identities", () => {
    const input = syntheticInput();
    const invalid = { ...input, steps: [...input.steps!, input.steps![0]!] };
    expect(validateFutureThemeChainInputV1(invalid)).toEqual(expect.objectContaining({ valid: false }));
    expect(() => normalizeFutureThemeChainInputV1(invalid)).toThrow();
  });

  it("CASE-P04 rejects a Step whose Chapter relationship is invalid", () => {
    const input = syntheticInput();
    const invalid = {
      ...input,
      steps: input.steps!.map((step, index) => index === 0
        ? { ...step, chapterThemeId: "chapter:missing" }
        : step),
    };
    expect(validateFutureThemeChainInputV1(invalid)).toEqual(expect.objectContaining({ valid: false }));
    expect(() => normalizeFutureThemeChainInputV1(invalid)).toThrow();
  });

  it("CASE-P05 deterministically orders Chapters by sequence and Steps by display order", () => {
    const input = syntheticInput();
    const reordered = {
      ...input,
      chapters: [...input.chapters].reverse(),
      steps: [...input.steps!].reverse(),
    };
    const { model } = project(reordered);
    expect(model.navigationItems.map((chapter) => chapter.id)).toEqual([
      "chapter:alpha",
      "chapter:beta",
    ]);
    expect(model.navigationItems[0]!.steps.map((step) => step.id)).toEqual([
      "step:chapter:alpha:second",
      "step:chapter:alpha:first",
    ]);
  });

  it("CASE-P06 preserves separate Step number and display ordering", () => {
    const { model } = project();
    const steps = model.navigationItems[0]!.steps;
    expect(steps.map((step) => step.number)).toEqual([2, 1]);
    expect(steps.map((step) => step.metadata[0]!.value)).toEqual(["10", "20"]);
  });

  it("CASE-P07 preserves Chapter identity and title", () => {
    const { model } = project();
    expect(model.navigationItems.map(({ id, title }) => [id, title])).toEqual([
      ["chapter:alpha", "Synthetic Chapter 1"],
      ["chapter:beta", "Synthetic Chapter 2"],
    ]);
  });

  it("CASE-P08 preserves Step identity", () => {
    const { model } = project();
    expect(model.navigationItems.flatMap((chapter) => chapter.steps.map((step) => step.id)))
      .toEqual([
        "step:chapter:alpha:second",
        "step:chapter:alpha:first",
        "step:chapter:beta:second",
        "step:chapter:beta:first",
      ]);
  });

  it("CASE-P09 preserves Chapter ownership of each Step", () => {
    const { model } = project();
    expect(model.navigationItems.map((chapter) => [
      chapter.id,
      chapter.steps.map((step) => step.id),
    ])).toEqual([
      ["chapter:alpha", ["step:chapter:alpha:second", "step:chapter:alpha:first"]],
      ["chapter:beta", ["step:chapter:beta:second", "step:chapter:beta:first"]],
    ]);
  });

  it("CASE-P10 preserves Focus text without adding a judgment", () => {
    const { model } = project();
    expect(model.navigationItems[0]!.steps[0]!.title).toBe("Focus 1.2 — synthetic");
    expect(model.navigationItems[0]!.steps[0]!.assessment).toBeUndefined();
  });

  it("CASE-P11 preserves Correspondence text as neutral detail", () => {
    const { model } = project();
    expect(model.navigationItems[0]!.steps[0]!.detailSections).toEqual([
      expect.objectContaining({
        title: "Correspondence",
        body: { kind: "paragraphs", paragraphs: ["Correspondence 1.2 — synthetic"] },
      }),
    ]);
  });

  it("CASE-P12 binds Formula, Dataset and Revision to Future source provenance", () => {
    const { normalized, model } = project();
    expect(model.sourceKind).toBe("FUTURE_THEME_CHAIN");
    expect(model.identity).toEqual({
      presentationKey: createFutureThemeChainPresentationKey(
        normalized.formula.id,
        normalized.dataset.datasetId,
        normalized.revision.revisionId,
      ),
      sourceId: normalized.formula.id,
      revisionId: normalized.revision.revisionId,
      datasetId: normalized.dataset.datasetId,
    });
    expect(model.entryContext).toEqual({
      kind: "FUTURE_THEME_CHAIN",
      formulaId: normalized.formula.id,
      datasetId: normalized.dataset.datasetId,
      revisionId: normalized.revision.revisionId,
      identityStatus: "SYNTHETIC_TEST_DATA",
    });
    expect(model.summary.provenance).toEqual({
      authority: "FUTURE",
      sourceId: normalized.formula.id,
      revisionId: normalized.revision.revisionId,
      datasetId: normalized.dataset.datasetId,
    });
  });

  it("CASE-P13 retains the synthetic identity status and does not claim verification", () => {
    const { model } = project();
    expect(model.entryContext.kind).toBe("FUTURE_THEME_CHAIN");
    if (model.entryContext.kind !== "FUTURE_THEME_CHAIN") {
      throw new Error("Future entry context was not retained.");
    }
    expect(model.entryContext.identityStatus).toBe("SYNTHETIC_TEST_DATA");
    expect(model.entryContext.identityStatus).not.toBe("VERIFIED_SOURCE_DATA");
  });

  it("CASE-P14 discloses unsupported and out-of-scope Future fields", () => {
    const { model } = project();
    const disclosure = model.disclosures.find((item) => item.id === "future-compatibility-scope");
    expect(disclosure?.body).toEqual({
      kind: "items",
      items: expect.arrayContaining([
        expect.stringContaining("PROJECTED:"),
        expect.stringContaining("INTENTIONALLY_OUT_OF_SCOPE:"),
        expect.stringContaining("UNSUPPORTED:"),
        expect.stringContaining("SEMANTIC_CONFLICT:"),
        expect.stringContaining("*Specific"),
        expect.stringContaining("complete Future Theme Chain compatibility"),
      ]),
    });
  });

  it("CASE-P15 does not coerce an unknown ReferenceKind to NONE", () => {
    const input = syntheticInput();
    const unknownKind = {
      ...input,
      stepMembers: input.stepMembers!.map((member, index) => index === 0
        ? { ...member, referenceKind: "UNPARSEABLE" }
        : member),
    };
    expect(validateFutureThemeChainInputV1(unknownKind).valid).toBe(true);
    const normalized = normalizeFutureThemeChainInputV1(unknownKind);
    expect(JSON.stringify(normalized)).toContain('"referenceKind":"UNPARSEABLE"');
    const model = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(JSON.stringify(model)).not.toContain("UNPARSEABLE");
    expect(JSON.stringify(model)).not.toContain('"NONE"');
  });

  it("CASE-P16 returns identical output for repeated projection", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    const first = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    const second = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(second).toEqual(first);
  });

  it("CASE-P17 does not mutate its normalized input", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    const before = JSON.stringify(normalized);
    presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(JSON.stringify(normalized)).toBe(before);
  });
});
