import { describe, expect, it } from "vitest";
import {
  normalizeFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/index.js";
import {
  createFutureThemeChainPresentationKey,
  presentFutureThemeChain,
  ThemeChainPresentationError,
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
});
