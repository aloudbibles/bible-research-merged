import { describe, expect, it } from "vitest";
import {
  normalizeFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
  FutureThemeChainInputValidationError,
} from "../../../src/core/futureThemeChain/index.js";
import {
  createFutureThemeChainPresentationKey,
  presentFutureThemeChain,
  ThemeChainPresentationError,
  validateThemeChainPresentation,
} from "../../../src/application/themeChainPresentation/index.js";
import type {
  FutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";

function syntheticInput(): FutureThemeChainInputV1 {
  const formulaId = "formula-translation-n-plus-644";
  const datasetId = "dataset:synthetic-u34";
  const memberIds = ["member:synthetic-u34-a", "member:synthetic-u34-b"] as const;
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
    members: [
      {
        memberId: memberIds[0],
        memberKey: "SYNTHETIC_A",
        workCode: "SYNTHETIC",
        bookCode: "Gen",
        bookLabel: "Synthetic Member Alpha",
        startChapter: 1,
        endChapter: 1,
        canonicalOrder: 1,
        parentDatasetId: datasetId,
        memberSpecific: { opaqueExample: "do not interpret" },
      },
      {
        memberId: memberIds[1],
        memberKey: "SYNTHETIC_B",
        workCode: "SYNTHETIC",
        bookCode: "Exo",
        bookLabel: "Synthetic Member Beta",
        startChapter: 2,
        endChapter: 2,
        canonicalOrder: 2,
        parentDatasetId: datasetId,
        memberSpecific: { opaqueExample: "do not interpret" },
      },
    ],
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
    stepMembers: steps.flatMap((step, index) => memberIds.map((memberId, memberIndex) => {
      const stepMemberId = `step-member:${index + 1}:${memberIndex + 1}`;
      if (index === 0 && memberIndex === 0) {
        return {
          stepMemberId,
          stepThemeId: step.themeStepId,
          memberId,
          sourceReference: "Genesis 1:1-3",
          observation: `Observation ${index + 1}.${memberIndex + 1} — synthetic`,
          referenceKind: "VERSE_RANGE" as const,
          anchors: [],
          memberSpecific: { opaqueExample: `step-member-${index + 1}-${memberIndex + 1}` },
        };
      }
      if (index === 1 && memberIndex === 0) {
        return {
          stepMemberId,
          stepThemeId: step.themeStepId,
          memberId,
          sourceReference: "Genesis 1",
          observation: `Observation ${index + 1}.${memberIndex + 1} — synthetic`,
          referenceKind: "WHOLE_CHAPTER" as const,
          anchors: [],
          memberSpecific: { opaqueExample: `step-member-${index + 1}-${memberIndex + 1}` },
        };
      }
      if (index === 2 && memberIndex === 0) {
        return {
          stepMemberId,
          stepThemeId: step.themeStepId,
          memberId,
          sourceReference: "Genesis 1:1-2; Exodus 2:1-4",
          observation: `Observation ${index + 1}.${memberIndex + 1} — synthetic`,
          referenceKind: "MULTI_RANGE" as const,
          anchors: [],
          memberSpecific: { opaqueExample: `step-member-${index + 1}-${memberIndex + 1}` },
        };
      }
      if (index === 3 && memberIndex === 0) {
        return {
          stepMemberId,
          stepThemeId: step.themeStepId,
          memberId,
          sourceReference: "Genesis to Exodus narrative scope",
          observation: `Observation ${index + 1}.${memberIndex + 1} — synthetic`,
          referenceKind: "NARRATIVE_SCOPE" as const,
          anchors: [],
          memberSpecific: { opaqueExample: `step-member-${index + 1}-${memberIndex + 1}` },
        };
      }
      return {
        stepMemberId,
        stepThemeId: step.themeStepId,
        memberId,
        sourceReference: null,
        observation: `Observation ${index + 1}.${memberIndex + 1} — synthetic`,
        referenceKind: "NONE" as const,
        anchors: [],
        memberSpecific: { opaqueExample: `step-member-${index + 1}-${memberIndex + 1}` },
      };
    })),
    chapterMembers: chapterIds.flatMap((chapterThemeId, chapterIndex) =>
      memberIds.map((memberId, memberIndex) => ({
        chapterMemberId: `chapter-member:${chapterIndex + 1}:${memberIndex + 1}`,
        chapterThemeId,
        memberId,
        chapterNumber: chapterIndex + 1,
        summary: `Member summary ${chapterIndex + 1}.${memberIndex + 1} — synthetic`,
        actionChain: `Action chain ${chapterIndex + 1}.${memberIndex + 1} — synthetic`,
        memberSpecific: { opaqueExample: `chapter-member-${chapterIndex + 1}-${memberIndex + 1}` },
      })),
    ),
    anchors: [
      {
        anchorId: "anchor:synthetic-u34:1",
        anchorOrder: 2,
        workCode: "CUVS",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 1,
        endVerse: 3,
        sourceReference: "Genesis 1:1-3",
        parentStepMemberId: "step-member:1:1",
      },
      {
        anchorId: "anchor:synthetic-u34:2",
        anchorOrder: 1,
        workCode: "KJV",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: null,
        endChapter: 1,
        endVerse: null,
        sourceReference: "Genesis 1",
        parentStepMemberId: "step-member:2:1",
      },
      {
        anchorId: "anchor:synthetic-u34:3",
        anchorOrder: 2,
        workCode: "CUVS",
        bookCode: "Exod",
        startChapter: 2,
        startVerse: 1,
        endChapter: 2,
        endVerse: 4,
        sourceReference: "Exodus 2:1-4",
        parentStepMemberId: "step-member:3:1",
      },
      {
        anchorId: "anchor:synthetic-u34:4",
        anchorOrder: 1,
        workCode: "CUVS",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 1,
        endVerse: 2,
        sourceReference: "Genesis 1:1-2",
        parentStepMemberId: "step-member:3:1",
      },
      {
        anchorId: "anchor:synthetic-u34:5",
        anchorOrder: 1,
        workCode: "CUVS",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 2,
        endVerse: 4,
        sourceReference: "Genesis 1 to Exodus 2:4",
        parentStepMemberId: "step-member:4:1",
      },
    ],
    transitions: [
      {
        transitionId: "transition:a-alpha-to-beta",
        fromChapterThemeId: "chapter:alpha",
        toChapterThemeId: "chapter:beta",
        transitionLabel: "Alpha advances to Beta",
        explanation: "The Beta Chapter continues the Alpha relation.",
        strengthLabel: "Moderate",
      },
      {
        transitionId: "transition:b-beta-to-alpha",
        fromChapterThemeId: "chapter:beta",
        toChapterThemeId: "chapter:alpha",
        transitionLabel: "Beta returns to Alpha",
        explanation: null,
        strengthLabel: null,
      },
    ],
    notes: [
      {
        noteId: "note:dataset-c",
        chapterThemeId: null,
        noteType: "LIMITATION",
        title: "Dataset synthetic limitation",
        content: "Dataset Note C — verbatim synthetic content.",
        displayOrder: 30,
        noteSpecific: { opaqueExample: "do not interpret" },
      },
      {
        noteId: "note:chapter-b",
        chapterThemeId: "chapter:beta",
        noteType: "DISPLAY_GUIDANCE",
        title: "Beta chapter display guidance",
        content: "Chapter Note B — verbatim synthetic content.",
        displayOrder: 20,
        noteSpecific: { opaqueExample: "do not interpret" },
      },
      {
        noteId: "note:chapter-a",
        chapterThemeId: "chapter:alpha",
        noteType: "METHOD",
        title: "Alpha chapter method",
        content: "Chapter Note A — verbatim synthetic content.",
        displayOrder: 10,
        noteSpecific: { opaqueExample: "do not interpret" },
      },
    ],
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
    expect(JSON.stringify(model)).toContain("UNPARSEABLE");
    expect(JSON.stringify(model)).not.toContain('"referenceKind":"NONE"');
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

  it("CASE-T01-T09 projects and attaches ordered Future Transitions with stable identities", () => {
    const { model } = project();
    const alpha = model.navigationItems[0]!;
    const beta = model.navigationItems[1]!;
    const outgoing = alpha.outgoingTransitions;
    const incoming = beta.incomingTransitions;

    expect(outgoing.map((transition) => transition.id)).toEqual(["transition:a-alpha-to-beta"]);
    expect(incoming.map((transition) => transition.id)).toEqual(["transition:a-alpha-to-beta"]);
    expect(outgoing[0]).toEqual(expect.objectContaining({
      id: "transition:a-alpha-to-beta",
      fromChapterThemeId: "chapter:alpha",
      toChapterThemeId: "chapter:beta",
      fromLabel: "Synthetic Chapter 1",
      toLabel: "Synthetic Chapter 2",
      label: "Alpha advances to Beta",
      explanation: "The Beta Chapter continues the Alpha relation.",
      strengthLabel: "Moderate",
      provenance: {
        authority: "FUTURE",
        sourceId: "formula-translation-n-plus-644",
        revisionId: "revision:synthetic-u34:1",
        datasetId: "dataset:synthetic-u34",
      },
    }));
  });

  it("CASE-T08-T10 preserves deterministic ordering and nullable content", () => {
    const input = syntheticInput();
    input.transitions = [...input.transitions!].reverse();
    const { model } = project(input);
    const alpha = model.navigationItems[0]!;
    const beta = model.navigationItems[1]!;

    expect(beta.outgoingTransitions.map((transition) => transition.id))
      .toEqual(["transition:b-beta-to-alpha"]);
    expect(alpha.incomingTransitions.map((transition) => transition.id))
      .toEqual(["transition:b-beta-to-alpha"]);
    expect(alpha.incomingTransitions[0]!.explanation).toBeNull();
    expect(alpha.incomingTransitions[0]!.strengthLabel).toBeNull();
  });

  it("CASE-U4-C1.2 orders multiple Incoming and Outgoing Transitions by transitionId", () => {
    const input = syntheticInput();
    input.transitions = [
      {
        transitionId: "transition:d-alpha-to-beta",
        fromChapterThemeId: "chapter:alpha",
        toChapterThemeId: "chapter:beta",
        transitionLabel: "Alpha to Beta D",
        explanation: null,
        strengthLabel: null,
      },
      {
        transitionId: "transition:b-alpha-to-beta",
        fromChapterThemeId: "chapter:alpha",
        toChapterThemeId: "chapter:beta",
        transitionLabel: "Alpha to Beta B",
        explanation: "B explanation",
        strengthLabel: "B strength",
      },
      {
        transitionId: "transition:c-alpha-to-beta",
        fromChapterThemeId: "chapter:alpha",
        toChapterThemeId: "chapter:beta",
        transitionLabel: "Alpha to Beta C",
        explanation: "C explanation",
        strengthLabel: "C strength",
      },
    ];

    const forward = project(input).model;
    const shuffled = project({
      ...input,
      transitions: [input.transitions![2]!, input.transitions![0]!, input.transitions![1]!],
    }).model;
    const reverse = project({
      ...input,
      transitions: [...input.transitions!].reverse(),
    }).model;
    const expected = [
      "transition:b-alpha-to-beta",
      "transition:c-alpha-to-beta",
      "transition:d-alpha-to-beta",
    ];

    expect(forward.navigationItems[0]!.outgoingTransitions.map((transition) => transition.id)).toEqual(expected);
    expect(forward.navigationItems[1]!.incomingTransitions.map((transition) => transition.id)).toEqual(expected);
    expect(shuffled).toEqual(forward);
    expect(reverse).toEqual(forward);

    const unsorted = {
      ...forward,
      navigationItems: forward.navigationItems.map((item, index) => index === 0
        ? {
            ...item,
            outgoingTransitions: [...item.outgoingTransitions].reverse(),
          }
        : item),
    };
    expect(() => validateThemeChainPresentation(unsorted)).toThrowError(
      expect.objectContaining({
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[0].outgoingTransitions",
      }),
    );
  });

  it("CASE-U4-C1.2 preserves omitted and explicit null optional text equivalently", () => {
    const input = syntheticInput();
    const original = input.transitions![0]!;
    const omitted: FutureThemeChainInputV1 = {
      ...input,
      transitions: [{
        transitionId: original.transitionId,
        fromChapterThemeId: original.fromChapterThemeId,
        toChapterThemeId: original.toChapterThemeId,
        transitionLabel: original.transitionLabel,
      }],
    };
    const explicitNull: FutureThemeChainInputV1 = {
      ...input,
      transitions: [{
        ...original,
        explanation: null,
        strengthLabel: null,
      }],
    };
    expect(validateFutureThemeChainInputV1(explicitNull).valid).toBe(true);
    expect(validateFutureThemeChainInputV1(omitted).valid).toBe(true);
    expect(project(omitted).model.navigationItems[0]!.outgoingTransitions[0]!)
      .toEqual(project(explicitNull).model.navigationItems[0]!.outgoingTransitions[0]!);
  });

  it("CASE-U4-C1.2 rejects invalid or whitespace-only optional text in Presentation", () => {
    for (const field of ["explanation", "strengthLabel"] as const) {
      const source = syntheticInput();
      const invalidType = {
        ...source,
        transitions: [{
          ...source.transitions![0]!,
          [field]: 7,
        }],
      };

      expect(validateFutureThemeChainInputV1(invalidType).valid).toBe(true);
      expect(() => presentFutureThemeChain(
        normalizeFutureThemeChainInputV1(invalidType),
        "SYNTHETIC_TEST_DATA",
      )).toThrowError(expect.objectContaining({
        code: "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
        path: `$.transitions.transition:a-alpha-to-beta.${field}`,
      }));

      const whitespace = syntheticInput();
      whitespace.transitions = [{
        ...whitespace.transitions![0]!,
        [field]: "   ",
      }];
      expect(() => presentFutureThemeChain(
        normalizeFutureThemeChainInputV1(whitespace),
        "SYNTHETIC_TEST_DATA",
      )).toThrowError(expect.objectContaining({
        code: "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
        path: `$.transitions.transition:a-alpha-to-beta.${field}`,
      }));
    }
  });

  it("CASE-T12 preserves neutral strength wording without confidence conversion", () => {
    const { model } = project();
    expect(model.navigationItems[0]!.outgoingTransitions[0]!.strengthLabel).toBe("Moderate");
    expect(JSON.stringify(model)).not.toContain('"confidence"');
  });

  it("CASE-T13-T14 rejects unknown source and destination Chapters", () => {
    const unknownSource = syntheticInput();
    unknownSource.transitions = [{
      transitionId: "transition:unknown-source",
      fromChapterThemeId: "chapter:missing",
      toChapterThemeId: "chapter:beta",
      transitionLabel: "Unknown source",
      explanation: null,
      strengthLabel: null,
    }];
    expect(validateFutureThemeChainInputV1(unknownSource)).toEqual(expect.objectContaining({
      valid: false,
    }));
    expect(() => normalizeFutureThemeChainInputV1(unknownSource)).toThrowError(
      expect.objectContaining({ code: "FUTURE_THEME_CHAIN_INPUT_INVALID" }),
    );

    const unknownDestination = syntheticInput();
    unknownDestination.transitions = [{
      transitionId: "transition:unknown-destination",
      fromChapterThemeId: "chapter:alpha",
      toChapterThemeId: "chapter:missing",
      transitionLabel: "Unknown destination",
      explanation: null,
      strengthLabel: null,
    }];
    expect(validateFutureThemeChainInputV1(unknownDestination).valid).toBe(false);
  });

  it("CASE-T15 rejects duplicate Transition IDs", () => {
    const input = syntheticInput();
    input.transitions = [input.transitions![0]!, input.transitions![0]!];
    expect(validateFutureThemeChainInputV1(input)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({ code: "id.duplicate", entityId: "transition:a-alpha-to-beta" }),
      ]),
    }));
  });

  it("CASE-T19 allows a valid self-Transition at its one Chapter", () => {
    const input = syntheticInput();
    input.transitions = [{
      transitionId: "transition:self-alpha",
      fromChapterThemeId: "chapter:alpha",
      toChapterThemeId: "chapter:alpha",
      transitionLabel: "Alpha remains in view",
      explanation: "Synthetic self relation.",
      strengthLabel: null,
    }];
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);
    const { model } = project(input);
    const incoming = model.navigationItems[0]!.incomingTransitions;
    const outgoing = model.navigationItems[0]!.outgoingTransitions;
    expect(incoming.map((transition) => transition.id)).toEqual(["transition:self-alpha"]);
    expect(outgoing.map((transition) => transition.id)).toEqual(["transition:self-alpha"]);
    expect(incoming[0]).toEqual(outgoing[0]);
    expect(incoming[0]).toEqual(expect.objectContaining({
      id: "transition:self-alpha",
      fromChapterThemeId: "chapter:alpha",
      toChapterThemeId: "chapter:alpha",
      label: "Alpha remains in view",
      explanation: "Synthetic self relation.",
      strengthLabel: null,
      provenance: {
        authority: "FUTURE",
        sourceId: "formula-translation-n-plus-644",
        revisionId: "revision:synthetic-u34:1",
        datasetId: "dataset:synthetic-u34",
      },
    }));
  });

  it("CASE-T21-T23 rejects malformed Transition content explicitly", () => {
    const malformedLabel = syntheticInput();
    malformedLabel.transitions = [{
      ...malformedLabel.transitions![0]!,
      transitionLabel: " ",
    }];
    expect(() => presentFutureThemeChain(
      normalizeFutureThemeChainInputV1(malformedLabel),
      "SYNTHETIC_TEST_DATA",
    )).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      path: "$.transitions.transition:a-alpha-to-beta.transitionLabel",
    }));

    const malformedExplanation = syntheticInput();
    malformedExplanation.transitions = [{
      ...malformedExplanation.transitions![0]!,
      explanation: 7 as unknown as null,
    }];
    expect(() => presentFutureThemeChain(
      normalizeFutureThemeChainInputV1(malformedExplanation),
      "SYNTHETIC_TEST_DATA",
    )).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      path: "$.transitions.transition:a-alpha-to-beta.explanation",
    }));

    const malformedStrength = syntheticInput();
    malformedStrength.transitions = [{
      ...malformedStrength.transitions![0]!,
      strengthLabel: "" ,
    }];
    expect(() => presentFutureThemeChain(
      normalizeFutureThemeChainInputV1(malformedStrength),
      "SYNTHETIC_TEST_DATA",
    )).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
      path: "$.transitions.transition:a-alpha-to-beta.strengthLabel",
    }));
  });

  it("CASE-T24-T25 projects repeated input deterministically without mutation", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    const before = JSON.stringify(normalized);
    const first = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    const second = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(second).toEqual(first);
    expect(JSON.stringify(normalized)).toBe(before);
  });

  it("CASE-T16-T18 rejects cross-Chapter leakage, conflicting copies and missing counterparts", () => {
    const { model } = project();
    const alphaIndex = model.navigationItems.findIndex((item) => item.id === "chapter:alpha");
    const betaIndex = model.navigationItems.findIndex((item) => item.id === "chapter:beta");

    const crossLeaked = {
      ...model,
      navigationItems: model.navigationItems.map((item, index) => index === betaIndex
        ? {
            ...item,
            outgoingTransitions: [model.navigationItems[alphaIndex]!.outgoingTransitions[0]!],
          }
        : index === alphaIndex
          ? { ...item, outgoingTransitions: [] }
          : item),
    };
    expect(() => validateThemeChainPresentation(crossLeaked)).toThrowError(
      expect.objectContaining({
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
      }),
    );

    const conflicting = {
      ...model,
      navigationItems: model.navigationItems.map((item, index) => index === alphaIndex
        ? {
            ...item,
            outgoingTransitions: [{
              ...item.outgoingTransitions[0]!,
              label: "Conflicting label",
            }],
          }
        : item),
    };
    expect(() => validateThemeChainPresentation(conflicting)).toThrowError(
      expect.objectContaining({
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
      }),
    );

    const missing = {
      ...model,
      navigationItems: model.navigationItems.map((item, index) => index === betaIndex
        ? { ...item, incomingTransitions: [] }
        : item),
    };
    expect(() => validateThemeChainPresentation(missing)).toThrowError(
      expect.objectContaining({
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
      }),
    );
  });

  it("CASE-U4-C1.2 rejects exact Incoming/Outgoing consistency negative controls", () => {
    const { model } = project();
    const alphaIndex = model.navigationItems.findIndex((item) => item.id === "chapter:alpha");
    const betaIndex = model.navigationItems.findIndex((item) => item.id === "chapter:beta");
    const alpha = model.navigationItems[alphaIndex]!;
    const beta = model.navigationItems[betaIndex]!;

    const cases: readonly {
      readonly name: string;
      readonly model: typeof model;
      readonly code: "THEME_CHAIN_IDENTITY_CONFLICT";
      readonly path: string;
    }[] = [
      {
        name: "incoming copy missing",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === betaIndex ? { ...item, incomingTransitions: [] } : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[0].outgoingTransitions[0]",
      },
      {
        name: "outgoing copy missing",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === alphaIndex ? { ...item, outgoingTransitions: [] } : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].incomingTransitions[0]",
      },
      {
        name: "conflicting label",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === alphaIndex
              ? { ...item, outgoingTransitions: [{ ...alpha.outgoingTransitions[0]!, label: "Conflicting" }] }
              : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].incomingTransitions[0]",
      },
      {
        name: "conflicting explanation",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === alphaIndex
              ? { ...item, outgoingTransitions: [{ ...alpha.outgoingTransitions[0]!, explanation: "Conflicting" }] }
              : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].incomingTransitions[0]",
      },
      {
        name: "conflicting strength",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === alphaIndex
              ? { ...item, outgoingTransitions: [{ ...alpha.outgoingTransitions[0]!, strengthLabel: "Conflicting" }] }
              : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].incomingTransitions[0]",
      },
      {
        name: "conflicting endpoint identity",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === alphaIndex
              ? { ...item, outgoingTransitions: [{ ...alpha.outgoingTransitions[0]!, toChapterThemeId: "chapter:alpha" }] }
              : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].incomingTransitions[0]",
      },
      {
        name: "conflicting provenance",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === alphaIndex
              ? {
                  ...item,
                  outgoingTransitions: [{
                    ...alpha.outgoingTransitions[0]!,
                    provenance: { ...alpha.outgoingTransitions[0]!.provenance, revisionId: "revision:conflict" },
                  }],
                }
              : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].incomingTransitions[0]",
      },
      {
        name: "incoming attached to wrong Chapter",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === alphaIndex
              ? { ...item, incomingTransitions: [beta.incomingTransitions[0]!] }
              : index === betaIndex
                ? { ...item, incomingTransitions: [] }
                : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[0].incomingTransitions[0].toChapterThemeId",
      },
      {
        name: "outgoing attached to wrong Chapter",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === betaIndex
              ? { ...item, outgoingTransitions: [alpha.outgoingTransitions[0]!] }
              : index === alphaIndex
                ? { ...item, outgoingTransitions: [] }
                : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].outgoingTransitions[0].fromChapterThemeId",
      },
      {
        name: "duplicate copy in one Chapter category",
        model: {
          ...model,
          navigationItems: model.navigationItems.map((item, index) =>
            index === betaIndex
              ? { ...item, incomingTransitions: [beta.incomingTransitions[0]!, beta.incomingTransitions[0]!] }
              : item),
        },
        code: "THEME_CHAIN_IDENTITY_CONFLICT",
        path: "$.navigationItems[1].incomingTransitions[1].id",
      },
    ];

    for (const control of cases) {
      expect(() => validateThemeChainPresentation(control.model), control.name).toThrowError(
        expect.objectContaining({
          code: control.code,
          path: control.path,
        }),
      );
    }
  });

  it("CASE-M01 accepts a valid synthetic two-Member fixture", () => {
    const { normalized, model } = project();
    expect(normalized.members).toHaveLength(2);
    expect(normalized.chapterMembers).toHaveLength(4);
    expect(normalized.stepMembers).toHaveLength(8);
    expect(model.navigationItems.flatMap((chapter) => chapter.memberProjections)).toHaveLength(4);
  });

  it("CASE-M02 preserves Member identity and key", () => {
    const { model } = project();
    const chapterProjections = model.navigationItems.flatMap((chapter) => chapter.memberProjections);
    expect(chapterProjections.map((projection) => projection.memberId)).toEqual([
      "member:synthetic-u34-a",
      "member:synthetic-u34-b",
      "member:synthetic-u34-a",
      "member:synthetic-u34-b",
    ]);
    const allMetadata = JSON.stringify(chapterProjections);
    expect(allMetadata).toContain("SYNTHETIC_A");
    expect(allMetadata).toContain("SYNTHETIC_B");
  });

  it("CASE-M03 preserves Member display ordering", () => {
    const input = syntheticInput();
    const reordered = {
      ...input,
      members: [...input.members].reverse(),
    };
    const { model } = project(reordered);
    expect(model.navigationItems[0]!.memberProjections.map((projection) => projection.memberId)).toEqual([
      "member:synthetic-u34-a",
      "member:synthetic-u34-b",
    ]);
  });

  it("CASE-M04 preserves distinct Member display labels", () => {
    const { model } = project();
    const labels = model.navigationItems.flatMap((chapter) =>
      chapter.memberProjections.map((projection) => projection.memberLabel),
    );
    expect(labels).toContain("Synthetic Member Alpha");
    expect(labels).toContain("Synthetic Member Beta");
  });

  it("CASE-M05 preserves Chapter Member ownership", () => {
    const { model } = project();
    expect(model.navigationItems.map((chapter) => [
      chapter.id,
      chapter.memberProjections.map((projection) => projection.memberId),
    ])).toEqual([
      ["chapter:alpha", ["member:synthetic-u34-a", "member:synthetic-u34-b"]],
      ["chapter:beta", ["member:synthetic-u34-a", "member:synthetic-u34-b"]],
    ]);
  });

  it("CASE-M06 preserves Step Member ownership", () => {
    const { model } = project();
    expect(model.navigationItems.map((chapter) => [
      chapter.id,
      chapter.steps.map((step) => [
        step.id,
        step.memberProjections.map((projection) => projection.memberId),
      ]),
    ])).toEqual([
      ["chapter:alpha", [
        ["step:chapter:alpha:second", ["member:synthetic-u34-a", "member:synthetic-u34-b"]],
        ["step:chapter:alpha:first", ["member:synthetic-u34-a", "member:synthetic-u34-b"]],
      ]],
      ["chapter:beta", [
        ["step:chapter:beta:second", ["member:synthetic-u34-a", "member:synthetic-u34-b"]],
        ["step:chapter:beta:first", ["member:synthetic-u34-a", "member:synthetic-u34-b"]],
      ]],
    ]);
  });

  it("CASE-M07 rejects an unknown Member relationship", () => {
    const input = syntheticInput();
    const invalid = {
      ...input,
      chapterMembers: [{
        chapterMemberId: "chapter-member:unknown",
        chapterThemeId: "chapter:alpha",
        memberId: "member:missing",
        chapterNumber: 1,
        summary: "Unknown",
        actionChain: null,
      }],
    };
    expect(validateFutureThemeChainInputV1(invalid).valid).toBe(false);
  });

  it("CASE-M08 rejects duplicate Member identity", () => {
    const input = syntheticInput();
    const invalid = {
      ...input,
      members: [...input.members, input.members[0]!],
    };
    expect(validateFutureThemeChainInputV1(invalid).valid).toBe(false);
  });

  it("CASE-M09 distinguishes Chapter-Member reassignment from duplicate projection", () => {
    const input = syntheticInput();
    const reassigned = {
      ...input,
      chapterMembers: input.chapterMembers!
        .filter((relation) =>
          !((relation.chapterThemeId === "chapter:alpha" || relation.chapterThemeId === "chapter:beta") &&
            relation.memberId === "member:synthetic-u34-a"),
        )
        .concat([{
          chapterMemberId: "chapter-member:reassigned:a",
          chapterThemeId: "chapter:beta",
          memberId: "member:synthetic-u34-a",
          chapterNumber: 2,
          summary: "Reassigned Chapter Member — synthetic",
          actionChain: null,
        }]),
    };
    expect(validateFutureThemeChainInputV1(reassigned).valid).toBe(true);
    const normalized = normalizeFutureThemeChainInputV1(reassigned);
    const model = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(model.navigationItems.map((chapter) => [
      chapter.id,
      chapter.memberProjections.map((projection) => projection.memberId),
    ])).toEqual([
      ["chapter:alpha", ["member:synthetic-u34-b"]],
      ["chapter:beta", ["member:synthetic-u34-a", "member:synthetic-u34-b"]],
    ]);
  });

  it("CASE-M09 rejects a nonexistent Chapter reference", () => {
    const input = syntheticInput();
    const invalid = {
      ...input,
      chapterMembers: [{
        ...input.chapterMembers![0]!,
        chapterMemberId: "chapter-member:missing-chapter",
        chapterThemeId: "chapter:missing",
      }],
    };
    expect(validateFutureThemeChainInputV1(invalid)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "chapter-member.parent.missing",
          path: "chapterMembers[0].chapterThemeId",
          entityId: "chapter-member:missing-chapter",
        }),
      ]),
    }));
  });

  it("CASE-M09 rejects duplicate Chapter-Member projection by memberId", () => {
    const input = syntheticInput();
    const duplicate = {
      ...input,
      chapterMembers: [
        ...input.chapterMembers!,
        {
          ...input.chapterMembers![0]!,
          chapterMemberId: "chapter-member:duplicate:a",
        },
      ],
    };
    expect(validateFutureThemeChainInputV1(duplicate).valid).toBe(true);
    expect(() => presentFutureThemeChain(
      normalizeFutureThemeChainInputV1(duplicate),
      "SYNTHETIC_TEST_DATA",
    )).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_IDENTITY_CONFLICT",
      message: "Duplicate Chapter Member projection.",
      path: "$.chapterMembers.chapter-member:duplicate:a",
    } satisfies Partial<ThemeChainPresentationError>));
  });

  it("CASE-M10 distinguishes Step-Member reassignment from duplicate projection", () => {
    const input = syntheticInput();
    const reassigned = {
      ...input,
      stepMembers: input.stepMembers!
        .filter((relation) =>
          !((relation.stepThemeId === "step:chapter:alpha:first" ||
            relation.stepThemeId === "step:chapter:beta:first") &&
            relation.memberId === "member:synthetic-u34-a"),
        )
        .concat([{
          stepMemberId: "step-member:reassigned:a",
          stepThemeId: "step:chapter:beta:first",
          memberId: "member:synthetic-u34-a",
          sourceReference: null,
          observation: "Reassigned Step Member — synthetic",
          referenceKind: "NONE",
          anchors: [],
        }]),
      anchors: input.anchors!.filter((anchor) =>
        anchor.parentStepMemberId !== "step-member:1:1" &&
        anchor.parentStepMemberId !== "step-member:3:1"),
    };
    expect(validateFutureThemeChainInputV1(reassigned).valid).toBe(true);
    const model = presentFutureThemeChain(
      normalizeFutureThemeChainInputV1(reassigned),
      "SYNTHETIC_TEST_DATA",
    );
    const alphaFirst = model.navigationItems[0]!.steps.find((step) =>
      step.id === "step:chapter:alpha:first");
    const betaFirst = model.navigationItems[1]!.steps.find((step) =>
      step.id === "step:chapter:beta:first");
    expect(alphaFirst?.memberProjections.map((projection) => projection.memberId))
      .toEqual(["member:synthetic-u34-b"]);
    expect(betaFirst?.memberProjections.map((projection) => projection.memberId))
      .toEqual(["member:synthetic-u34-a", "member:synthetic-u34-b"]);
  });

  it("CASE-M10 rejects a nonexistent Step reference", () => {
    const input = syntheticInput();
    const invalid = {
      ...input,
      stepMembers: [{
        ...input.stepMembers![0]!,
        stepMemberId: "step-member:missing-step",
        stepThemeId: "step:missing",
      }],
    };
    expect(validateFutureThemeChainInputV1(invalid)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "step-member.step.missing",
          path: "stepMembers[0].stepThemeId",
          entityId: "step-member:missing-step",
        }),
      ]),
    }));
  });

  it("CASE-M10 rejects duplicate Step-Member projection by memberId", () => {
    const input = syntheticInput();
    const duplicate = {
      ...input,
      stepMembers: [
        ...input.stepMembers!,
        {
          ...input.stepMembers![0]!,
          stepMemberId: "step-member:duplicate:a",
        },
      ],
    };
    expect(validateFutureThemeChainInputV1(duplicate).valid).toBe(true);
    expect(() => presentFutureThemeChain(
      normalizeFutureThemeChainInputV1(duplicate),
      "SYNTHETIC_TEST_DATA",
    )).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_IDENTITY_CONFLICT",
      message: "Duplicate Step Member projection.",
      path: "$.stepMembers.step-member:duplicate:a",
    } satisfies Partial<ThemeChainPresentationError>));
  });

  it("CASE-M11 retains Future provenance for Member projections", () => {
    const { model } = project();
    const projection = model.navigationItems[0]!.memberProjections[0]!;
    expect(projection.provenance).toEqual({
      authority: "FUTURE",
      sourceId: "formula-translation-n-plus-644",
      revisionId: "revision:synthetic-u34:1",
      datasetId: "dataset:synthetic-u34",
    });
  });

  it("CASE-M12 preserves synthetic identity status", () => {
    const { model } = project();
    expect(model.entryContext).toEqual(expect.objectContaining({
      kind: "FUTURE_THEME_CHAIN",
      identityStatus: "SYNTHETIC_TEST_DATA",
    }));
  });

  it("CASE-M13 does not coerce unsupported ReferenceKind", () => {
    const input = syntheticInput();
    const unknownKind = {
      ...input,
      stepMembers: input.stepMembers!.map((member, index) =>
        index === 0 ? { ...member, referenceKind: "UNPARSEABLE" } : member,
      ),
    };
    expect(validateFutureThemeChainInputV1(unknownKind).valid).toBe(true);
    const normalized = normalizeFutureThemeChainInputV1(unknownKind);
    expect(JSON.stringify(normalized)).toContain('"referenceKind":"UNPARSEABLE"');
    const model = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(JSON.stringify(model)).toContain("UNPARSEABLE");
    expect(JSON.stringify(model)).not.toContain('"referenceKind":"NONE"');
    const disclosure = model.disclosures.find((item) => item.id === "future-compatibility-scope");
    expect(disclosure?.body).toEqual({
      kind: "items",
      items: expect.arrayContaining([
        expect.stringContaining("ReferenceKind"),
        expect.stringContaining("Unknown ReferenceKind values"),
      ]),
    });
  });

  it("CASE-R01 preserves Source Reference text and supported ReferenceKind", () => {
    const { model } = project();
    const alphaFirst = model.navigationItems[0]!.steps.find((step) =>
      step.id === "step:chapter:alpha:first")!;
    const firstStepMember = alphaFirst.memberProjections[0]!;
    expect(JSON.stringify(firstStepMember.detailSections)).toContain("Genesis 1:1-3");
    expect(JSON.stringify(firstStepMember.detailSections)).toContain("VERSE_RANGE");
  });

  it("CASE-R02 preserves Anchor identity and deterministic Anchor order", () => {
    const { model } = project();
    const betaFirst = model.navigationItems[1]!.steps.find((step) =>
      step.id === "step:chapter:beta:first")!;
    const stepMember = betaFirst.memberProjections[0]!;
    const passages = stepMember.scriptureGroups.flatMap((group) => group.passages);
    expect(passages.map((passage) => passage.id)).toEqual([
      "anchor:synthetic-u34:4",
      "anchor:synthetic-u34:3",
    ]);
  });

  it("CASE-R03 preserves Work, Book, Chapter and Verse coordinates", () => {
    const { model } = project();
    const alphaFirst = model.navigationItems[0]!.steps.find((step) =>
      step.id === "step:chapter:alpha:first")!;
    const stepMember = alphaFirst.memberProjections[0]!;
    const passage = stepMember.scriptureGroups[0]!.passages[0]!;
    expect(passage).toEqual(expect.objectContaining({
      id: "anchor:synthetic-u34:1",
      workCode: "CUVS",
      bookNumber: 1,
      chapterNumber: 1,
      absoluteChapterNumber: 1,
      verseStart: 1,
      verseEnd: 3,
    }));
  });

  it("CASE-R04 preserves missing Source Reference as MISSING_REFERENCE", () => {
    const { model } = project();
    const missing = model.navigationItems[0]!.steps[0]!.memberProjections[1]!;
    expect(JSON.stringify(missing.detailSections)).toContain("MISSING_REFERENCE");
  });

  it("CASE-R05 discloses Cross-Chapter Anchors without navigation", () => {
    const { model } = project();
    const betaSecond = model.navigationItems[1]!.steps.find((step) =>
      step.id === "step:chapter:beta:second")!;
    const crossChapterMember = betaSecond.memberProjections[0]!;
    expect(JSON.stringify(crossChapterMember.detailSections)).toContain("CROSS_CHAPTER_UNSUPPORTED");
    expect(JSON.stringify(crossChapterMember.detailSections)).toContain("Start Chapter");
    expect(JSON.stringify(crossChapterMember.detailSections)).toContain("End Chapter");
    expect(crossChapterMember.scriptureGroups).toEqual([]);
  });

  it("CASE-R06 rejects unknown Anchor parent with the validator code", () => {
    const input = syntheticInput();
    const invalid = {
      ...input,
      anchors: [{
        anchorId: "anchor:unknown-parent",
        anchorOrder: 1,
        workCode: "CUVS",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 1,
        endVerse: 1,
        sourceReference: "Genesis 1:1",
        parentStepMemberId: "step-member:missing",
      }],
    };
    expect(validateFutureThemeChainInputV1(invalid)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "anchor.parent.missing",
          path: "anchors[0].parentStepMemberId",
          entityId: "anchor:unknown-parent",
        }),
      ]),
    }));
  });

  it("CASE-R07 rejects duplicate Anchor identity", () => {
    const input = syntheticInput();
    const invalid = {
      ...input,
      anchors: [...input.anchors!, input.anchors![0]!],
    };
    expect(validateFutureThemeChainInputV1(invalid)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "id.duplicate",
          path: "anchors[5].anchorId",
          entityId: "anchor:synthetic-u34:1",
        }),
      ]),
    }));
  });

  it("CASE-R08 preserves exact whole-Chapter and single-Verse navigation targets", () => {
    const input = syntheticInput();
    input.anchors = [
      {
        anchorId: "anchor:whole-chapter",
        anchorOrder: 1,
        workCode: "KJV",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: null,
        endChapter: 1,
        endVerse: null,
        sourceReference: "Genesis 1",
        parentStepMemberId: "step-member:1:1",
      },
      {
        anchorId: "anchor:single-verse",
        anchorOrder: 2,
        workCode: "KJV",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 7,
        endChapter: 1,
        endVerse: 7,
        sourceReference: "Genesis 1:7",
        parentStepMemberId: "step-member:1:1",
      },
    ];

    const { model } = project(input);
    const member = model.navigationItems[0]!.steps
      .find((step) => step.id === "step:chapter:alpha:first")!
      .memberProjections[0]!;
    const passages = member.scriptureGroups.flatMap((group) => group.passages);

    expect(passages).toEqual([
      expect.objectContaining({
        id: "anchor:whole-chapter",
        workCode: "KJV",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 1,
        verseStart: null,
        verseEnd: null,
        displayReference: "Genesis 1",
        navigation: {
          kind: "supported",
          target: {
            workCode: "KJV",
            absoluteChapterNumber: 1,
            requestedVerseRange: null,
          },
        },
      }),
      expect.objectContaining({
        id: "anchor:single-verse",
        workCode: "KJV",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 1,
        verseStart: 7,
        verseEnd: 7,
        displayReference: "Genesis 1:7",
        navigation: {
          kind: "supported",
          target: {
            workCode: "KJV",
            absoluteChapterNumber: 1,
            requestedVerseRange: { verseStart: 7, verseEnd: 7 },
          },
        },
      }),
    ]);
  });

  it("CASE-R09 preserves distinct WorkCodes and canonical Exodus coordinates", () => {
    const input = syntheticInput();
    input.anchors = [{
      anchorId: "anchor:exodus-range",
      anchorOrder: 1,
      workCode: "KJV",
      bookCode: "Exod",
      startChapter: 2,
      startVerse: 3,
      endChapter: 2,
      endVerse: 5,
      sourceReference: "Exodus 2:3-5",
      parentStepMemberId: "step-member:1:1",
    }];

    const { model } = project(input);
    const passage = model.navigationItems[0]!.steps
      .find((step) => step.id === "step:chapter:alpha:first")!
      .memberProjections[0]!.scriptureGroups[0]!.passages[0]!;

    expect(passage).toEqual(expect.objectContaining({
      id: "anchor:exodus-range",
      workCode: "KJV",
      bookNumber: 2,
      chapterNumber: 2,
      absoluteChapterNumber: 52,
      verseStart: 3,
      verseEnd: 5,
      displayReference: "Exodus 2:3-5",
      navigation: {
        kind: "supported",
        target: {
          workCode: "KJV",
          absoluteChapterNumber: 52,
          requestedVerseRange: { verseStart: 3, verseEnd: 5 },
        },
      },
    }));
  });

  it("CASE-R10 retains one-sided endpoints as incomplete-range without navigation", () => {
    const input = syntheticInput();
    input.anchors = [
      {
        anchorId: "anchor:start-only",
        anchorOrder: 1,
        workCode: "CUVS",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 4,
        endChapter: 1,
        endVerse: null,
        sourceReference: "Genesis 1:4-",
        parentStepMemberId: "step-member:1:1",
      },
      {
        anchorId: "anchor:end-only",
        anchorOrder: 2,
        workCode: "CUVS",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: null,
        endChapter: 1,
        endVerse: 6,
        sourceReference: "Genesis 1:-6",
        parentStepMemberId: "step-member:1:1",
      },
    ];

    const { model } = project(input);
    const member = model.navigationItems[0]!.steps
      .find((step) => step.id === "step:chapter:alpha:first")!
      .memberProjections[0]!;
    const passages = member.scriptureGroups.flatMap((group) => group.passages);

    expect(passages).toHaveLength(2);
    expect(passages[0]).toEqual(expect.objectContaining({
      id: "anchor:start-only",
      verseStart: 4,
      verseEnd: null,
      navigation: { kind: "unsupported", reason: "incomplete-range" },
    }));
    expect(passages[1]).toEqual(expect.objectContaining({
      id: "anchor:end-only",
      verseStart: null,
      verseEnd: 6,
      navigation: { kind: "unsupported", reason: "incomplete-range" },
    }));
  });

  it("CASE-R11 rejects reversed and invalid Anchor coordinates exactly", () => {
    const reversed = syntheticInput();
    reversed.anchors = [{
      anchorId: "anchor:reversed",
      anchorOrder: 1,
      workCode: "CUVS",
      bookCode: "Gen",
      startChapter: 1,
      startVerse: 4,
      endChapter: 1,
      endVerse: 2,
      sourceReference: "Genesis 1:4-2",
      parentStepMemberId: "step-member:1:1",
    }];
    expect(validateFutureThemeChainInputV1(reversed)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "anchor.verse.reversed",
          path: "anchors[0].endVerse",
          entityId: "anchor:reversed",
        }),
      ]),
    }));

    const invalid = syntheticInput();
    invalid.anchors = [{
      anchorId: "anchor:invalid",
      anchorOrder: 1,
      workCode: "CUVS",
      bookCode: "Gen",
      startChapter: 1,
      startVerse: 1.5,
      endChapter: 1,
      endVerse: 3,
      sourceReference: "Genesis 1:1.5-3",
      parentStepMemberId: "step-member:1:1",
    }];
    expect(validateFutureThemeChainInputV1(invalid)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "anchor.coordinate.invalid",
          path: "anchors[0].startVerse",
          entityId: "anchor:invalid",
        }),
      ]),
    }));
  });

  it("CASE-R12 presents supported kinds verbatim and unknown kinds unsupported", () => {
    const supportedKinds = [
      "VERSE",
      "VERSE_RANGE",
      "MULTI_RANGE",
      "WHOLE_CHAPTER",
      "NARRATIVE_SCOPE",
      "NONE",
    ] as const;

    for (const referenceKind of supportedKinds) {
      const input = syntheticInput();
      input.stepMembers = input.stepMembers!.map((member, index) =>
        index === 0 ? { ...member, referenceKind } : member,
      );
      const { model } = project(input);
      expect(JSON.stringify(model)).toContain(`"${referenceKind}"`);
    }

    const unknown = syntheticInput();
    unknown.stepMembers = unknown.stepMembers!.map((member, index) =>
      index === 0
        ? { ...member, referenceKind: "UNPARSEABLE" as unknown as "VERSE" }
        : member,
    );
    const { model } = project(unknown);
    const member = model.navigationItems[0]!.steps
      .find((step) => step.id === "step:chapter:alpha:first")!
      .memberProjections[0]!;
    expect(JSON.stringify(member.detailSections)).toContain("Unsupported ReferenceKind");
    expect(JSON.stringify(member.detailSections)).toContain("UNPARSEABLE");
    expect(JSON.stringify(member.detailSections)).not.toContain('"value":"NONE"');
  });

  it("CASE-R13 repeated cross-Chapter projection is deterministic and input is unchanged", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    const before = JSON.stringify(normalized);
    const first = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    const second = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    const betaSecond = second.navigationItems[1]!.steps
      .find((step) => step.id === "step:chapter:beta:second")!;
    const crossMember = betaSecond.memberProjections[0]!;

    expect(second).toEqual(first);
    expect(JSON.stringify(normalized)).toBe(before);
    expect(crossMember.scriptureGroups).toEqual([]);
    expect(JSON.stringify(crossMember.detailSections)).toContain("CROSS_CHAPTER_UNSUPPORTED");
  });

  it("CASE-R14 accepts a valid Anchor reassignment and prevents cross-relationship leakage", () => {
    const input = syntheticInput();
    input.anchors = [{
      ...input.anchors![0]!,
      anchorId: "anchor:reassigned",
      parentStepMemberId: "step-member:3:1",
    }];
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);

    const { model } = project(input);
    const alphaFirst = model.navigationItems[0]!.steps
      .find((step) => step.id === "step:chapter:alpha:first")!;
    const betaFirst = model.navigationItems[1]!.steps
      .find((step) => step.id === "step:chapter:beta:first")!;

    expect(alphaFirst.memberProjections[0]!.scriptureGroups).toEqual([]);
    expect(betaFirst.memberProjections[0]!.scriptureGroups
      .flatMap((group) => group.passages)
      .map((passage) => passage.id)).toEqual(["anchor:reassigned"]);
  });

  it("CASE-M14 repeated Member projection is deterministic", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    expect(presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA")).toEqual(
      presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA"),
    );
  });

  it("CASE-M15 does not mutate Member fixture input", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    const before = JSON.stringify(normalized);
    presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(JSON.stringify(normalized)).toBe(before);
  });

  it("CASE-N01-N06 preserves valid Chapter Note identity, scope, type, title and verbatim content", () => {
    const { model } = project();
    const alpha = model.navigationItems[0]!;
    const disclosure = alpha.disclosures.find((item) => item.id
      === "chapter:chapter:alpha:note:note:chapter-a");
    expect(disclosure).toEqual(expect.objectContaining({
      id: "chapter:chapter:alpha:note:note:chapter-a",
      title: "Note: Alpha chapter method",
      body: {
        kind: "items",
        items: [
          "Note ID: note:chapter-a",
          "Scope: CHAPTER",
          "Note type: METHOD",
          "Title: Alpha chapter method",
          "Content: Chapter Note A — verbatim synthetic content.",
          "Display order: 10",
        ],
      },
      provenance: {
        authority: "FUTURE",
        sourceId: "formula-translation-n-plus-644",
        revisionId: "revision:synthetic-u34:1",
        datasetId: "dataset:synthetic-u34",
      },
    }));
  });

  it("CASE-N02-N05-N12 preserves a Dataset Note at root scope", () => {
    const { model } = project();
    const disclosure = model.disclosures.find((item) => item.id
      === "dataset:dataset:synthetic-u34:note:note:dataset-c");
    expect(disclosure).toEqual(expect.objectContaining({
      title: "Note: Dataset synthetic limitation",
      body: {
        kind: "items",
        items: expect.arrayContaining([
          "Note ID: note:dataset-c",
          "Scope: DATASET",
          "Note type: LIMITATION",
          "Title: Dataset synthetic limitation",
          "Content: Dataset Note C — verbatim synthetic content.",
        ]),
      },
    }));
  });

  it("CASE-N02 accepts UNIT-C datasetNotes as Dataset-scoped Notes", () => {
    const input = syntheticInput();
    delete input.notes;
    input.datasetNotes = [{
      noteId: "note:dataset-only",
      chapterThemeId: null,
      noteType: "SOURCE",
      title: "Dataset-only source note",
      content: "Dataset-only verbatim content",
      displayOrder: 5,
      noteSpecific: { opaqueExample: "do not interpret" },
    }];
    const { model } = project(input);
    expect(
      model.disclosures.find((item) => item.id
        === "dataset:dataset:synthetic-u34:note:note:dataset-only")?.body,
    ).toEqual({
      kind: "items",
      items: [
        "Note ID: note:dataset-only",
        "Scope: DATASET",
        "Note type: SOURCE",
        "Title: Dataset-only source note",
        "Content: Dataset-only verbatim content",
        "Display order: 5",
      ],
    });
  });

  it("rejects dual Note sources without merge or loss", () => {
    const input = syntheticInput();
    input.datasetNotes = [{
      noteId: "note:second-source",
      chapterThemeId: null,
      noteType: "SOURCE",
      title: "Second source",
      content: "Second source content",
      displayOrder: 50,
    }];
    const validation = validateFutureThemeChainInputV1(input);
    expect(validation.valid).toBe(false);
    expect(validation.issues).toEqual([
      expect.objectContaining({
        code: "note.source.mutuallyExclusive",
        entityKind: "input",
        path: "$",
      }),
    ]);
    expect(() => presentFutureThemeChain(input, "SYNTHETIC_TEST_DATA")).toThrowError(
      FutureThemeChainInputValidationError,
    );
  });

  it("CASE-N07-N15-N16 orders Notes deterministically by displayOrder and noteId", () => {
    const input = syntheticInput();
    input.notes = [
      ...input.notes!,
      {
        noteId: "note:chapter-tie-z",
        chapterThemeId: "chapter:alpha",
        noteType: "OTHER",
        title: "Tie Z",
        content: "Tie Z content",
        displayOrder: 10,
      },
      {
        noteId: "note:chapter-tie-a",
        chapterThemeId: "chapter:alpha",
        noteType: "OTHER",
        title: "Tie A",
        content: "Tie A content",
        displayOrder: 10,
      },
    ];
    const forward = project(input).model;
    const shuffled = project({
      ...input,
      notes: [...input.notes].reverse(),
    }).model;
    expect(shuffled).toEqual(forward);
    expect(forward.navigationItems[0]!.disclosures.map((item) =>
      item.id)).toEqual([
      "chapter:chapter:alpha:note:note:chapter-a",
      "chapter:chapter:alpha:note:note:chapter-tie-a",
      "chapter:chapter:alpha:note:note:chapter-tie-z",
    ]);
  });

  it("CASE-N08 rejects an unknown Chapter scope", () => {
    const input = syntheticInput();
    input.notes = [{
      noteId: "note:unknown-chapter",
      chapterThemeId: "chapter:missing",
      noteType: "OTHER",
      title: "Unknown",
      content: "Unknown Chapter Note",
      displayOrder: 1,
    }];
    expect(validateFutureThemeChainInputV1(input)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "note.parent.missing",
          path: "notes[0].chapterThemeId",
          entityId: "note:unknown-chapter",
        }),
      ]),
    }));
  });

  it("CASE-N09 rejects duplicate Note identities", () => {
    const input = syntheticInput();
    input.notes = [input.notes![0]!, input.notes![0]!];
    expect(validateFutureThemeChainInputV1(input)).toEqual(expect.objectContaining({
      valid: false,
      issues: expect.arrayContaining([
        expect.objectContaining({
          code: "id.duplicate",
          path: "notes[1].noteId",
          entityId: "note:dataset-c",
        }),
      ]),
    }));
  });

  it("CASE-N10-N11 prevents cross-Chapter and Dataset Note leakage", () => {
    const { model } = project();
    expect(model.navigationItems[0]!.disclosures.map((item) => item.id))
      .not.toContain("chapter:chapter:alpha:note:note:chapter-b");
    expect(model.navigationItems[1]!.disclosures.map((item) => item.id))
      .not.toContain("chapter:chapter:beta:note:note:chapter-a");
    expect(model.navigationItems
      .flatMap((chapter) => chapter.disclosures.map((item) => item.id)))
      .not.toContain("chapter:chapter:alpha:note:note:dataset-c");
  });

  it("CASE-N14 preserves opaque noteSpecific without interpreting it", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    const model = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(JSON.stringify(model)).not.toContain("opaqueExample");
  });

  it("CASE-N17-N18 repeated projection is deterministic and input is unchanged", () => {
    const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
    const before = JSON.stringify(normalized);
    const first = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    const second = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
    expect(second).toEqual(first);
    expect(JSON.stringify(normalized)).toBe(before);
  });
});
