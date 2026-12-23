import { describe, expect, it } from "vitest";
import type {
  FormulaChapterPairDetail,
} from "../../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeNote,
  ReviewedThemeStep,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type {
  PublishedThemeChainRevision,
  ScriptureReference,
  ThemeChainBranch,
  ThemeChainDetail,
  ThemeChainProject,
  ThemeFormula,
} from "../../../src/core/formulaThemeChain/FormulaThemeChainTypes.js";
import { bookChapterToAbsoluteChapter } from "../../../src/core/scripture/chapterCoordinates.js";
import {
  presentNativeThemeChain,
  presentReviewedThemeChain,
  ThemeChainPresentationError,
  createFutureThemeChainPresentationKey,
  validateThemeChainPresentation,
} from "../../../src/application/themeChainPresentation/index.js";
import type {
  FutureThemeChainIdentityStatus,
  NativeThemeChainReadModel,
  ReviewedThemeChainReadModel,
  ThemeChainPresentationModel,
} from "../../../src/application/themeChainPresentation/index.js";

const datasetId = "dataset:theme-presentation-test";
const reviewedRevisionId = "revision:theme-presentation-test:1";
const members = [
  {
    memberId: "member:mark",
    memberKey: "MARK",
    workCode: "KJV",
    bookCode: "Mark",
    bookLabel: "Mark",
    startChapter: 1,
    endChapter: 16,
    canonicalOrder: 1,
  },
  {
    memberId: "member:2-kings",
    memberKey: "2KINGS",
    workCode: "CUVS",
    bookCode: "2Kgs",
    bookLabel: "2 Kings",
    startChapter: 1,
    endChapter: 25,
    canonicalOrder: 2,
  },
] as const;

const chapterMemberContent = [
  {
    memberId: "member:mark",
    chapterMemberId: "chapter-member:mark",
    chapterNumber: 1,
    summary: "Mark chapter observation.",
    actionChain: "Mark action chain.",
  },
  {
    memberId: "member:2-kings",
    chapterMemberId: "chapter-member:2-kings",
    chapterNumber: 1,
    summary: "2 Kings chapter observation.",
    actionChain: null,
  },
] as const;

function summary(
  chapterThemeId: string,
  sequenceNo: number,
  themeName: string,
  overrides: Partial<ReviewedChapterThemeSummary> = {},
): ReviewedChapterThemeSummary {
  return {
    chapterThemeId,
    sequenceNo,
    themeName,
    themeShortLabel: themeName,
    commonQuestion: "Who holds authority?",
    compactQuestion: "Who has authority?",
    boundaryCounterevidence: sequenceNo === 1 ? "A stated boundary observation." : null,
    researchStatus: "STRONG_CANDIDATE",
    researchConfidence: "HIGH",
    memberContent: sequenceNo === 1 ? chapterMemberContent : [],
    ...overrides,
  };
}

function anchor(
  anchorId: string,
  memberId: string,
  workCode: string,
  bookCode: string,
  startVerse: number,
  endVerse: number,
): ReviewedThemeAnchor {
  return {
    anchorId,
    anchorOrder: 1,
    workCode,
    bookCode,
    startChapter: 1,
    startVerse,
    endChapter: 1,
    endVerse,
    sourceReference: `${bookCode} 1:${startVerse}-${endVerse}`,
  };
}

function reviewedStep(
  themeStepId: string,
  displayOrder: number,
  focus: string,
  memberContent: ReviewedThemeStep["memberContent"],
): ReviewedThemeStep {
  return {
    themeStepId,
    rowType: "STEP",
    sourceRowType: "STEP",
    stepNo: displayOrder,
    focus,
    correspondence: `${focus} correspondence.`,
    strengthCode: "STRONG",
    strengthLabel: "Strong",
    evidenceStrength: "STRONG",
    supportAssessment: "SUPPORTED",
    anomaly: null,
    interpretation: "An authored interpretation.",
    displayOrder,
    memberContent,
  };
}

const firstChapterSummary = summary("chapter:1", 1, "Authority and response");
const secondChapterSummary = summary("chapter:2", 2, "Continuation", {
  commonQuestion: "What follows?",
  compactQuestion: null,
  boundaryCounterevidence: null,
  researchConfidence: "MODERATE",
  memberContent: [],
});

const chapterNote: ReviewedThemeNote = {
  noteId: "note:chapter-1",
  chapterThemeId: "chapter:1",
  noteType: "LIMITATION",
  title: "Chapter limitation",
  content: "This conclusion is bounded to the supplied passages.",
  displayOrder: 1,
};

const datasetNote: ReviewedThemeNote = {
  noteId: "note:dataset",
  chapterThemeId: null,
  noteType: "METHOD",
  title: "Method",
  content: "Source notes remain separate from conclusions.",
  displayOrder: 1,
};

const overview: ReviewedThemeChainOverview = {
  dataset: {
    datasetId,
    datasetCode: "THEME_PRESENTATION_TEST",
    title: "Theme Presentation Test",
    currentRevision: {
      revisionId: reviewedRevisionId,
      revisionNumber: 1,
      publicationStatus: "PUBLISHED",
      sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
      sourceFileName: "fixture.xlsx",
      sourceFileHash: "source-hash",
      sourceProvider: "Reviewed provider",
      importerVersion: "1",
      contentHash: "content-hash",
      parentRevisionId: null,
      supersedesRevisionId: null,
    },
  },
  members,
  chapters: [firstChapterSummary, secondChapterSummary],
  transitions: [{
    transitionId: "transition:1-2",
    fromChapterThemeId: "chapter:1",
    toChapterThemeId: "chapter:2",
    fromSequenceNo: 1,
    toSequenceNo: 2,
    transitionLabel: "Response to continuation",
    explanation: "The second chapter continues the first relation.",
    strengthLabel: "Strong",
  }],
};

const firstChapterDetail: ReviewedChapterThemeDetail = {
  ...firstChapterSummary,
  displayOrder: 1,
  sourceSheet: "Chapter 1",
  sourceRow: 2,
  steps: [
    reviewedStep("step:2", 2, "Later authored step", []),
    reviewedStep("step:1", 1, "First authored step", [
      {
        stepMemberId: "step-member:mark",
        memberId: "member:mark",
        sourceReference: "Mark 1:4-6",
        observation: "Mark member observation.",
        referenceKind: "VERSE_RANGE",
        anchors: [anchor("anchor:mark", "member:mark", "KJV", "Mark", 4, 6)],
      },
      {
        stepMemberId: "step-member:2-kings",
        memberId: "member:2-kings",
        sourceReference: "2 Kings 1:7-9",
        observation: "2 Kings member observation.",
        referenceKind: "VERSE_RANGE",
        anchors: [anchor("anchor:2-kings", "member:2-kings", "CUVS", "2Kgs", 7, 9)],
      },
    ]),
  ],
  notes: [chapterNote],
  incomingTransitions: [],
  outgoingTransitions: [overview.transitions[0]!],
};

const secondChapterDetail: ReviewedChapterThemeDetail = {
  ...secondChapterSummary,
  displayOrder: 2,
  sourceSheet: "Chapter 2",
  sourceRow: 3,
  steps: [],
  notes: [],
  incomingTransitions: [overview.transitions[0]!],
  outgoingTransitions: [],
};

function reviewedInput(): ReviewedThemeChainReadModel {
  return {
    overview,
    chapterDetailsRevisionId: reviewedRevisionId,
    chapters: [firstChapterDetail, secondChapterDetail],
    notes: [datasetNote, chapterNote],
  };
}

function reviewedInputWithAnchorRange(
  startVerse: number | null,
  endVerse: number | null,
): ReviewedThemeChainReadModel {
  const input = reviewedInput();
  return {
    ...input,
    chapters: input.chapters.map((chapter) => ({
      ...chapter,
      steps: chapter.steps.map((step) => ({
        ...step,
        memberContent: step.memberContent.map((memberContent, index) => index !== 0
          ? memberContent
          : {
              ...memberContent,
              anchors: memberContent.anchors.map((item, anchorIndex) => anchorIndex !== 0
                ? item
                : {
                    ...item,
                    startVerse,
                    endVerse,
                    sourceReference: `Mark 1:${startVerse ?? ""}-${endVerse ?? ""}`,
                  }),
            }),
      })),
    })),
  };
}

function firstReviewedPassage(model: ThemeChainPresentationModel) {
  return model.navigationItems[0]!.steps[0]!.memberProjections[0]!
    .scriptureGroups[0]!.passages[0]!;
}

function withFirstReviewedPassageNavigation(
  model: ThemeChainPresentationModel,
  navigation: unknown,
): unknown {
  const navigationItems = model.navigationItems.map((item, itemIndex) => {
    if (itemIndex !== 0) return item;
    const steps = item.steps.map((step, stepIndex) => {
      if (stepIndex !== 0) return step;
      const memberProjections = step.memberProjections.map((projection, projectionIndex) => {
        if (projectionIndex !== 0) return projection;
        const scriptureGroups = projection.scriptureGroups.map((group, groupIndex) => {
          if (groupIndex !== 0) return group;
          const passages = group.passages.map((passage, passageIndex) =>
            passageIndex === 0 ? { ...passage, navigation } : passage);
          return { ...group, passages };
        });
        return { ...projection, scriptureGroups };
      });
      return { ...step, memberProjections };
    });
    return { ...item, steps };
  });
  return {
    ...model,
    navigationItems,
  };
}

function reference(
  workCode: string,
  bookNumber: number,
  chapterNumber: number,
  verseStart: number,
  verseEnd: number,
): ScriptureReference {
  const absolute = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
  if (!absolute.valid) throw new Error(absolute.error);
  return {
    workCode,
    bookNumber,
    chapterNumber,
    absoluteChapterNumber: absolute.value,
    verseStart,
    verseEnd,
  };
}

function nativeNode(id: string, order: number, title: string): ThemeChainDetail["nodes"][number] {
  return {
    id,
    order,
    title,
    explanation: `${title} authored explanation.`,
    references: [reference("CUVS", 12, 1, order, order + 1)],
    relationToPrevious: order === 1 ? "origin" : "development",
    evidenceStatus: "observation",
  };
}

function nativeBranch(
  id: string,
  parentNodeId: string,
  kind: ThemeChainBranch["kind"],
  targetNodeId: string | null,
): ThemeChainBranch {
  return {
    id,
    parentNodeId,
    title: `Title ${id}`,
    references: [reference("CUVS", 12, 1, 3, 4)],
    kind,
    status: "attached",
    observation: `Observation for ${id}.`,
    attachmentNote: "Authored attachment note.",
    targetNodeId,
    evidenceStatus: "observation",
    comparisonId: null,
  };
}

function nativeDetail(
  overrides: Partial<ThemeChainDetail> = {},
): ThemeChainDetail {
  return {
    projectId: "project:native",
    title: "Native Research",
    summary: "Native summary.",
    nodes: [nativeNode("node:2", 2, "Second node"), nativeNode("node:1", 1, "First node")],
    branches: [
      nativeBranch("branch:branch", "node:1", "branch", "node:2"),
      nativeBranch("branch:bridge", "node:1", "bridge", null),
      nativeBranch("branch:counter", "node:1", "counterevidence", "node:2"),
      nativeBranch("branch:foreshadowing", "node:1", "foreshadowing", "node:2"),
      nativeBranch("branch:mirror", "node:1", "mirror", "node:2"),
    ],
    comparisons: [{
      id: "comparison:1",
      subject: { kind: "node", nodeId: "node:1" },
      left: {
        label: "Left passage",
        references: [reference("CUVS", 12, 1, 1, 2)],
      },
      right: {
        label: "Right passage",
        references: [reference("CUVS", 41, 1, 3, 4)],
      },
      detail: {
        sharedQuestion: "What is compared?",
        leftSubject: "Left subject",
        rightSubject: "Right subject",
        leftAction: "Left action",
        rightAction: "Right action",
        leftObject: "Left object",
        rightObject: "Right object",
        leftStateChange: "Left change",
        rightStateChange: "Right change",
        leftGodRelationshipChange: null,
        rightGodRelationshipChange: "Right relation change",
        relationship: "partial",
        conclusion: "A structured comparison conclusion.",
      },
      assessment: "unresolved",
      evidenceStatus: "observation",
    }],
    ...overrides,
  };
}

function nativeInput(
  detail = nativeDetail(),
  overrides: Partial<NativeThemeChainReadModel & { readonly kind: "formula" }> = {},
): Extract<NativeThemeChainReadModel, { readonly kind: "formula" }> {
  const formula: ThemeFormula = {
    id: "formula:native",
    expression: "n+644",
    title: "Native Formula",
    summary: "Native Formula summary.",
    sourceScopes: [],
    targetScopes: [],
    status: "active",
    projectIds: ["project:native"],
  };
  const project: ThemeChainProject = {
    id: "project:native",
    formulaId: formula.id,
    title: "Native Project",
    summary: "Native Project summary.",
    declaredScopes: [],
    coverage: { completeness: "partial", claims: [], coverageNote: "" },
    publicationStatus: "published-partial",
    currentRevisionId: "revision:native:1",
    sourceKind: "NATIVE_FORMULA",
  };
  const revision: PublishedThemeChainRevision = {
    id: project.currentRevisionId!,
    projectId: project.id,
    revisionNumber: 1,
    detail,
    coverage: project.coverage,
    attribution: [],
    review: {
      structuralReviewPassed: true,
      editorialReviewPassed: true,
      decision: "accepted",
      note: "",
    },
    contentHash: "native-content-hash",
    sourceKind: "NATIVE_FORMULA",
  };
  return {
    kind: "formula",
    formula,
    project,
    revision,
    ...overrides,
  };
}

function withReviewedSnapshot(
  input: Extract<NativeThemeChainReadModel, { readonly kind: "formula" }>,
): Extract<NativeThemeChainReadModel, { readonly kind: "formula" }> {
  const revision = input.revision!;
  const detail = {
    ...revision.detail,
    nodes: revision.detail.nodes.map((node) => node.id === "node:1"
      ? {
          ...node,
          reviewedThemeChain: {
            sequenceNo: firstChapterDetail.sequenceNo,
            researchStatus: firstChapterDetail.researchStatus,
            researchConfidence: firstChapterDetail.researchConfidence,
            boundaryCounterevidence: firstChapterDetail.boundaryCounterevidence,
            transitionLabel: null,
            transitionExplanation: null,
            transitionStrengthLabel: null,
            memberContent: firstChapterDetail.memberContent,
            steps: firstChapterDetail.steps.map((step) => ({
              themeStepId: step.themeStepId,
              rowType: step.rowType,
              focus: step.focus,
              correspondence: step.correspondence,
              evidenceStrength: step.evidenceStrength,
              supportAssessment: step.supportAssessment,
              anomaly: step.anomaly,
              interpretation: step.interpretation,
            })),
            notes: firstChapterDetail.notes.map((note) => ({
              noteType: note.noteType,
              title: note.title,
              content: note.content,
            })),
          },
        }
      : node),
  };
  return {
    ...input,
    project: { ...input.project, currentRevisionId: revision.id },
    revision: {
      ...revision,
      detail,
      reviewedThemeDatasetId: datasetId,
    },
  };
}

function findSection(
  model: ThemeChainPresentationModel,
  title: string,
) {
  return model.navigationItems
    .flatMap((navigation) => navigation.detailSections)
    .find((section) => section.title === title);
}

function expectProvenanceError(
  input: unknown,
  code: ThemeChainPresentationError["code"],
  path: string,
): void {
  let thrown: unknown;
  try {
    validateThemeChainPresentation(input);
  } catch (error) {
    thrown = error;
  }

  expect(thrown).toBeInstanceOf(ThemeChainPresentationError);
  const presentationError = thrown as ThemeChainPresentationError;
  expect(presentationError.code).toBe(code);
  expect(presentationError.path).toBe(path);
}

type FuturePresentationFixture =
  Omit<ThemeChainPresentationModel, "sourceKind" | "entryContext"> & {
    readonly sourceKind: "FUTURE_THEME_CHAIN";
    readonly entryContext: Extract<
      ThemeChainPresentationModel["entryContext"],
      { readonly kind: "FUTURE_THEME_CHAIN" }
    >;
  };

function futurePresentation(
  identityStatus: FutureThemeChainIdentityStatus = "UNVERIFIED_SOURCE_DATA",
): FuturePresentationFixture {
  const formulaId = "formula:future-test";
  const futureDatasetId = "dataset:future-test";
  const revisionId = "revision:future-test:1";
  const provenance = {
    authority: "FUTURE" as const,
    sourceId: formulaId,
    revisionId,
    datasetId: futureDatasetId,
  };
  return {
    version: 1,
    identity: {
      presentationKey: createFutureThemeChainPresentationKey(formulaId, futureDatasetId, revisionId),
      sourceId: formulaId,
      revisionId,
      datasetId: futureDatasetId,
    },
    sourceKind: "FUTURE_THEME_CHAIN",
    entryContext: {
      kind: "FUTURE_THEME_CHAIN",
      formulaId,
      datasetId: futureDatasetId,
      revisionId,
      identityStatus,
    },
    summary: {
      title: "Synthetic future presentation",
      subtitle: null,
      sourceLabel: "Future Theme Chain",
      revisionLabel: null,
      badges: [],
      metadata: [],
      provenance,
    },
    navigationItems: [],
    disclosures: [{
      id: "future-source-details",
      title: "Future source details",
      body: { kind: "paragraphs", paragraphs: ["Synthetic presentation fields."] },
      defaultOpen: false,
      provenance,
    }],
  };
}

describe("Theme Chain Presentation adapters", () => {
  it("maps unbound Native Formula data without inventing Reviewed judgments", () => {
    const model = presentNativeThemeChain(nativeInput());

    expect(model.sourceKind).toBe("NATIVE_FORMULA");
    expect(model.entryContext.kind).toBe("NATIVE_FORMULA");
    expect(model.summary.sourceLabel).toBe("Native Formula");
    expect(model.navigationItems[0]!.steps.map((step) => step.id)).toEqual(["node:1", "node:2"]);
    expect(model.navigationItems[0]!.detailSections.map((section) => section.title))
      .toEqual(["Project summary"]);
    expect(model.navigationItems[0]!.steps[0]!.assessment).toBeUndefined();
    expect(model.navigationItems[0]!.steps[0]!.badges.map((badge) => badge.label))
      .toEqual(["observation"]);
    expect(JSON.stringify(model)).not.toContain("researchConfidence");
    expect(JSON.stringify(model)).not.toContain("supportAssessment");
    expect(JSON.stringify(model)).not.toContain("Reviewed conclusion");
    expect(model.summary.provenance.authority).toBe("NATIVE");
  });

  it("maps direct Reviewed selection with source provenance and collapsed notes", () => {
    const model = presentReviewedThemeChain(reviewedInput());

    expect(model.sourceKind).toBe("REVIEWED_THEME_CHAIN");
    expect(model.entryContext).toEqual({ kind: "REVIEWED_THEME_CHAIN", datasetId });
    expect(model.identity).toMatchObject({
      sourceId: datasetId,
      revisionId: reviewedRevisionId,
      datasetId,
    });

    expect(model.summary.sourceLabel).toBe("Reviewed Theme Chain");
    expect(model.navigationItems.map((item) => item.id)).toEqual(["chapter:1", "chapter:2"]);
    expect(model.navigationItems[0]!.steps.map((step) => step.id)).toEqual(["step:1", "step:2"]);
    expect(model.navigationItems[0]!.steps[0]!.assessment).toEqual({
      evidenceStrength: { label: "Evidence Strength", value: "STRONG" },
      supportAssessment: { label: "Support Assessment", value: "SUPPORTED" },
    });
    expect(model.navigationItems[0]!.steps[0]!.badges).toEqual([]);
    expect(model.disclosures.every((disclosure) => disclosure.defaultOpen === false)).toBe(true);
    expect(model.navigationItems[0]!.disclosures[0]!.defaultOpen).toBe(false);
    expect(findSection(model, "Research confidence")?.provenance).toEqual({
      authority: "REVIEWED",
      sourceId: datasetId,
      revisionId: reviewedRevisionId,
      datasetId,
    });
  });

  it.each([
    ["non-positive start", 0, 2, "invalid-range"],
    ["non-positive end", 2, -1, "invalid-range"],
    ["reversed range", 4, 2, "invalid-range"],
    ["unsafe start", Number.MAX_SAFE_INTEGER + 1, 2, "invalid-range"],
    ["unsafe end", 2, Number.MAX_SAFE_INTEGER + 1, "invalid-range"],
    ["incomplete start", null, 2, "incomplete-range"],
    ["incomplete end", 2, null, "incomplete-range"],
  ] as const)("maps a Reviewed %s to explicit unsupported navigation", (_label, start, end, reason) => {
    const model = presentReviewedThemeChain(reviewedInputWithAnchorRange(start, end));
    const passage = firstReviewedPassage(model);

    expect(passage.navigation).toEqual({ kind: "unsupported", reason });
    expect(passage.navigation).not.toHaveProperty("target");
    expect(passage.displayReference).toBe(`41.1:${start ?? ""}-${end ?? ""}`);
    expect(model.navigationItems[0]!.steps[0]!.memberProjections[0]!.scriptureGroups[0]!.label)
      .toBe(`Mark 1:${start ?? ""}-${end ?? ""}`);
  });

  it("keeps Reviewed Chapter and closed-range navigation supported", () => {
    const chapter = firstReviewedPassage(
      presentReviewedThemeChain(reviewedInputWithAnchorRange(null, null)),
    );
    const range = firstReviewedPassage(
      presentReviewedThemeChain(reviewedInputWithAnchorRange(4, 6)),
    );

    expect(chapter.navigation).toEqual({
      kind: "supported",
      target: {
        workCode: "KJV",
        absoluteChapterNumber: 958,
        requestedVerseRange: null,
      },
    });
    expect(range.navigation).toEqual({
      kind: "supported",
      target: {
        workCode: "KJV",
        absoluteChapterNumber: 958,
        requestedVerseRange: { verseStart: 4, verseEnd: 6 },
      },
    });
  });

  it("validates explicit unsupported classifications and rejects invalid navigation states", () => {
    const incompleteModel = presentReviewedThemeChain(reviewedInputWithAnchorRange(null, 2));
    const invalidModel = presentReviewedThemeChain(reviewedInputWithAnchorRange(0, 2));
    expect(validateThemeChainPresentation(incompleteModel)).toEqual(incompleteModel);
    expect(validateThemeChainPresentation(invalidModel)).toEqual(invalidModel);

    const validModel = presentReviewedThemeChain(reviewedInput());
    const validTarget = firstReviewedPassage(validModel).navigation;
    if (validTarget.kind !== "supported") throw new Error("Expected supported test navigation.");
    expect(() => validateThemeChainPresentation(withFirstReviewedPassageNavigation(
      validModel,
      { kind: "unsupported", reason: "invalid-range", target: validTarget.target },
    ))).toThrowError(ThemeChainPresentationError);

    expect(() => validateThemeChainPresentation(withFirstReviewedPassageNavigation(
      invalidModel,
      {
        kind: "supported",
        target: {
          workCode: "KJV",
          absoluteChapterNumber: 958,
          requestedVerseRange: { verseStart: 0, verseEnd: 2 },
        },
      },
    ))).toThrowError(ThemeChainPresentationError);
    expect(() => validateThemeChainPresentation(withFirstReviewedPassageNavigation(
      validModel,
      { kind: "unsupported", reason: "unknown-reason" },
    ))).toThrowError(ThemeChainPresentationError);
    expect(() => validateThemeChainPresentation(withFirstReviewedPassageNavigation(
      validModel,
      {
        kind: "supported",
        target: validTarget.target,
        unexpected: true,
      },
    ))).toThrowError(ThemeChainPresentationError);
  });

  it("uses the same Reviewed research values when reached through a valid Native binding", () => {
    const direct = presentReviewedThemeChain(reviewedInput());
    const native = withReviewedSnapshot(nativeInput());
    const bound = presentNativeThemeChain({
      ...native,
      reviewedBinding: {
        expectedDatasetId: datasetId,
        expectedRevisionId: reviewedRevisionId,
        chapterDetailsRevisionId: reviewedRevisionId,
        overview,
        chapters: [firstChapterDetail, secondChapterDetail],
        notes: [datasetNote, chapterNote],
      },
    });

    expect(bound.sourceKind).toBe("NATIVE_FORMULA");
    expect(bound.entryContext).toMatchObject({ kind: "NATIVE_FORMULA" });
    expect(bound.navigationItems).toEqual(direct.navigationItems);
    expect(bound.summary.metadata.some((item) => item.label === "Native Formula entry")).toBe(true);
    expect(bound.summary.provenance).toEqual({
      authority: "REVIEWED",
      sourceId: datasetId,
      revisionId: reviewedRevisionId,
      datasetId,
    });
    expect(bound.summary.provenance).toEqual(direct.summary.provenance);
    expect(bound.summary.metadata.find((item) => item.label === "Native Formula entry")?.provenance)
      .toMatchObject({ authority: "NATIVE", sourceId: "project:native" });
    expect(bound.navigationItems[0]!.steps[0]!.assessment).toEqual(
      direct.navigationItems[0]!.steps[0]!.assessment,
    );
    expect(bound.navigationItems[0]!.steps[0]!.assessment?.evidenceStrength?.provenance).toBeUndefined();
    expect(bound.navigationItems[0]!.steps[0]!.assessment?.supportAssessment?.provenance).toBeUndefined();
    expect(bound.navigationItems[0]!.steps[0]!.badges).toEqual([]);
    expect(bound.navigationItems[0]!.steps[0]!.provenance).toEqual({
      authority: "REVIEWED",
      sourceId: datasetId,
      revisionId: reviewedRevisionId,
      datasetId,
    });
  });

  it("maps a Native Chapter Pair as entry context without changing Reviewed source kind", () => {
    const pair: FormulaChapterPairDetail = {
      evaluation: {
        id: "pair:n644-mark-1",
        formulaId: "formula:n644",
        left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 314 },
        right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
        evaluationStatus: "effective",
        sourceThemeChainRevisionId: reviewedRevisionId,
        sourceThemeChainStatus: "STRONG_CANDIDATE",
        reviewProvenance: "Project-owner authorization.",
        sharedThemeCount: 1,
      },
      chapterDetail: firstChapterDetail,
    };
    const pairModel = presentNativeThemeChain({
      kind: "chapter-pair",
      detail: pair,
      expectedDatasetId: datasetId,
      expectedRevisionId: reviewedRevisionId,
      chapterDetailRevisionId: reviewedRevisionId,
      expectedChapterThemeId: firstChapterDetail.chapterThemeId,
      overview,
      datasetNotes: [datasetNote],
    });
    const direct = presentReviewedThemeChain({
      overview,
      chapterDetailsRevisionId: reviewedRevisionId,
      chapters: [firstChapterDetail],
      notes: [datasetNote],
    });

    expect(pairModel.sourceKind).toBe("REVIEWED_THEME_CHAIN");
    expect(pairModel.entryContext).toEqual({
      kind: "NATIVE_CHAPTER_PAIR",
      formulaId: "formula:n644",
      pairId: "pair:n644-mark-1",
    });
    expect(pairModel.navigationItems).toEqual([direct.navigationItems[0]]);
    const pairDisclosure = pairModel.disclosures.find(
      (item) => item.title === "Native Chapter Pair entry context",
    );
    expect(pairDisclosure).toBeDefined();
    expect(pairDisclosure!.provenance).toEqual({
      authority: "NATIVE",
      sourceId: "pair:n644-mark-1",
      revisionId: null,
      datasetId: null,
    });
    expect(() => validateThemeChainPresentation({
      ...pairModel,
      disclosures: pairModel.disclosures.map((item) =>
        item.title === "Native Chapter Pair entry context"
          ? {
              ...item,
              provenance: {
                ...item.provenance,
                revisionId: reviewedRevisionId,
              },
            }
          : item,
      ),
    })).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_REVISION_CONFLICT",
      path: "$.disclosures[2].provenance",
    }));
  });

  it("rejects stale Chapter Pair detail generations and mismatched Chapter identities", () => {
    const detail: FormulaChapterPairDetail = {
      evaluation: {
        id: "pair:n644-mark-1",
        formulaId: "formula:n644",
        left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 314 },
        right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
        evaluationStatus: "effective",
        sourceThemeChainRevisionId: reviewedRevisionId,
        sourceThemeChainStatus: "STRONG_CANDIDATE",
        reviewProvenance: "Project-owner authorization.",
        sharedThemeCount: 1,
      },
      chapterDetail: firstChapterDetail,
    };
    const base = {
      kind: "chapter-pair" as const,
      detail,
      expectedDatasetId: datasetId,
      expectedRevisionId: reviewedRevisionId,
      expectedChapterThemeId: firstChapterDetail.chapterThemeId,
      overview,
    };
    expect(() => presentNativeThemeChain({
      ...base,
      chapterDetailRevisionId: "revision:old",
    })).toThrowError(expect.objectContaining({ code: "THEME_CHAIN_REVISION_CONFLICT" }));
    expect(() => presentNativeThemeChain({
      ...base,
      chapterDetailRevisionId: reviewedRevisionId,
      expectedChapterThemeId: "chapter:stale",
    })).toThrowError(expect.objectContaining({ code: "THEME_CHAIN_IDENTITY_CONFLICT" }));
  });

  it("fails closed for stale or mismatched Reviewed bindings", () => {
    const native = withReviewedSnapshot(nativeInput());
    const stale: Extract<NativeThemeChainReadModel, { readonly kind: "formula" }> = {
      ...native,
      reviewedBinding: {
        expectedDatasetId: datasetId,
        expectedRevisionId: "revision:old",
        chapterDetailsRevisionId: "revision:old",
        overview,
        chapters: [firstChapterDetail],
      },
    };
    expect(() => presentNativeThemeChain(stale)).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_REVISION_CONFLICT" }),
    );

    const wrongDataset: Extract<NativeThemeChainReadModel, { readonly kind: "formula" }> = {
      ...native,
      reviewedBinding: {
        expectedDatasetId: "dataset:wrong",
        expectedRevisionId: reviewedRevisionId,
        chapterDetailsRevisionId: reviewedRevisionId,
        overview,
        chapters: [firstChapterDetail],
      },
    };
    expect(() => presentNativeThemeChain(wrongDataset)).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_IDENTITY_CONFLICT" }),
    );
    expect(() => presentReviewedThemeChain({
      ...reviewedInput(),
      chapterDetailsRevisionId: "revision:old",
    })).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_REVISION_CONFLICT" }),
    );
  });

  it("preserves chapter-level Reviewed content and ordered transitions", () => {
    const model = presentReviewedThemeChain(reviewedInput());
    const first = model.navigationItems[0]!;
    const second = model.navigationItems[1]!;

    expect(first.detailSections.map((section) => section.title)).toContain("Research confidence");
    expect(first.detailSections.find((section) => section.title === "Boundary counterevidence")?.tone)
      .toBe("warning");
    expect(first.outgoingTransitions.map((transition) => transition.id)).toEqual(["transition:1-2"]);
    expect(second.incomingTransitions.map((transition) => transition.id)).toEqual(["transition:1-2"]);
    expect(first.outgoingTransitions[0]!.provenance.authority).toBe("REVIEWED");
  });

  it("requires transition IDs to be unique per direction while allowing a shared self-transition ID", () => {
    const model = presentReviewedThemeChain(reviewedInput());
    const outgoing = model.navigationItems[0]!.outgoingTransitions[0]!;
    const selfTransitionModel = validateThemeChainPresentation({
      ...model,
      navigationItems: model.navigationItems.map((item, index) => index === 0
        ? { ...item, incomingTransitions: [outgoing] }
        : item),
    });

    expect(selfTransitionModel.navigationItems[0]!.incomingTransitions[0]!.id).toBe(outgoing.id);
    expect(selfTransitionModel.navigationItems[0]!.outgoingTransitions[0]!.id).toBe(outgoing.id);

    expect(() => validateThemeChainPresentation({
      ...selfTransitionModel,
      navigationItems: selfTransitionModel.navigationItems.map((item, index) => index === 0
        ? { ...item, incomingTransitions: [outgoing, outgoing] }
        : item),
    })).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_IDENTITY_CONFLICT",
      path: "$.navigationItems[0].incomingTransitions[1].id",
    }));

    expect(() => validateThemeChainPresentation({
      ...selfTransitionModel,
      navigationItems: selfTransitionModel.navigationItems.map((item, index) => index === 0
        ? { ...item, outgoingTransitions: [outgoing, outgoing] }
        : item),
    })).toThrowError(expect.objectContaining({
      code: "THEME_CHAIN_IDENTITY_CONFLICT",
      path: "$.navigationItems[0].outgoingTransitions[1].id",
    }));
  });

  it("keeps Member projections keyed by identity so a physical Swap is reversible", () => {
    const model = presentReviewedThemeChain(reviewedInput());
    const chapter = model.navigationItems[0]!;
    const step = chapter.steps[0]!;
    const byId = new Map(step.memberProjections.map((projection) => [projection.memberId, projection]));
    const leftId = "member:mark";
    const rightId = "member:2-kings";
    const original = [byId.get(leftId)!, byId.get(rightId)!];
    const swapped = [byId.get(rightId)!, byId.get(leftId)!];
    const restored = [swapped[1]!, swapped[0]!];

    expect(original.map((projection) => projection.memberId)).toEqual([
      "member:mark",
      "member:2-kings",
    ]);
    expect(restored).toEqual(original);
    expect(byId.get(leftId)!.scriptureGroups[0]!.passages[0]!.workCode).toBe("KJV");
    expect(byId.get(rightId)!.scriptureGroups[0]!.passages[0]!.workCode).toBe("CUVS");
    expect(chapter.memberProjections.map((projection) => projection.memberId)).toEqual([
      "member:mark",
      "member:2-kings",
    ]);
  });

  it("maps all five Branch kinds in source order without turning them into Steps", () => {
    const model = presentNativeThemeChain(nativeInput());
    const firstStep = model.navigationItems[0]!.steps[0]!;

    expect(firstStep.branches.map((branch) => branch.kind)).toEqual([
      "branch",
      "bridge",
      "counterevidence",
      "foreshadowing",
      "mirror",
    ]);
    expect(firstStep.branches.map((branch) => branch.id)).toEqual([
      "branch:branch",
      "branch:bridge",
      "branch:counter",
      "branch:foreshadowing",
      "branch:mirror",
    ]);
    expect(firstStep.branches.map((branch) => branch.order)).toEqual([1, 2, 3, 4, 5]);
    expect(firstStep.branches).toHaveLength(5);
    expect(model.navigationItems[0]!.steps.map((step) => step.id)).not.toContain("branch:branch");
    expect(firstStep.branches[2]!.detailSections[0]!.tone).toBe("warning");
  });

  it("fails explicitly for unknown Branch kinds and retains null target identities", () => {
    const unknown = nativeBranch("branch:unknown", "node:1", "unclassified", null);
    expect(() => presentNativeThemeChain(nativeInput(nativeDetail({ branches: [unknown] })))).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_BRANCH_KIND_UNSUPPORTED" }),
    );

    const model = presentNativeThemeChain(nativeInput());
    const noTarget = model.navigationItems[0]!.steps[0]!.branches[1]!;
    const hasTarget = model.navigationItems[0]!.steps[0]!.branches[0]!;
    expect(noTarget.targetNavigationItemId).toBeNull();
    expect(noTarget.targetStepId).toBeNull();
    expect(hasTarget.targetStepId).toBe("node:2");
    expect(hasTarget.targetNavigationItemId).toBeNull();
  });

  it("preserves structured SVO Comparison data", () => {
    const comparison = presentNativeThemeChain(nativeInput()).navigationItems[0]!.comparisons[0]!;
    expect(comparison).toMatchObject({
      id: "comparison:1",
      subjectId: "node:1",
      kind: "native-parallel",
      structuredDetail: {
        sharedQuestion: "What is compared?",
        leftSubject: "Left subject",
        rightSubject: "Right subject",
        leftAction: "Left action",
        rightAction: "Right action",
        leftObject: "Left object",
        rightObject: "Right object",
        leftStateChange: "Left change",
        rightStateChange: "Right change",
        rightGodRelationshipChange: "Right relation change",
        relationshipLabel: "partial",
        assessmentLabel: "unresolved",
        conclusion: "A structured comparison conclusion.",
      },
    });
    expect(comparison.groups.map((group) => group.label)).toEqual(["Left passage", "Right passage"]);
  });

  it("omits empty optional sections and discloses an absent Native Revision without inventing an ID", () => {
    const emptyNative = nativeInput(nativeDetail({
      nodes: [{ ...nativeNode("node:label-only", 1, "Label only"), explanation: "", references: [], relationToPrevious: null }],
      branches: [],
      comparisons: [],
    }));
    const noSteps = presentNativeThemeChain(emptyNative);
    expect(noSteps.navigationItems[0]!.steps).toEqual([]);
    expect(noSteps.navigationItems[0]!.detailSections).toEqual([
      expect.objectContaining({ title: "Project summary" }),
    ]);

    const withoutRevision = presentNativeThemeChain({
      ...emptyNative,
      project: { ...emptyNative.project, currentRevisionId: null },
      revision: null,
    });
    expect(withoutRevision.identity.revisionId).toBeNull();
    expect(withoutRevision.summary.revisionLabel).toBe("Revision not provided");
    expect(withoutRevision.navigationItems).toEqual([]);
  });

  it("rejects invalid Scripture ranges with a stable mapping error code", () => {
    const detail = nativeDetail({
      nodes: [{
        ...nativeNode("node:bad-range", 1, "Bad range"),
        references: [{ ...reference("CUVS", 12, 1, 1, 2), absoluteChapterNumber: 1 }],
      }],
      branches: [],
      comparisons: [],
    });
    expect(() => presentNativeThemeChain(nativeInput(detail))).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_SCRIPTURE_RANGE_INVALID" }),
    );
  });

  it("returns frozen deterministic output without mutating its read model", () => {
    const input = nativeInput();
    const before = JSON.stringify(input);
    const first = presentNativeThemeChain(input);
    const second = presentNativeThemeChain(input);

    expect(JSON.stringify(input)).toBe(before);
    expect(second).toEqual(first);
    expect(Object.isFrozen(first)).toBe(true);
    expect(Object.isFrozen(first.navigationItems)).toBe(true);
    expect(Object.isFrozen(first.navigationItems[0]!.steps[0]!.branches[0]!)).toBe(true);
  });

  it("validates detached inert models and rejects executable values", () => {
    const model = presentReviewedThemeChain(reviewedInput());
    expect(validateThemeChainPresentation(model)).toEqual(model);
    expect(() => validateThemeChainPresentation({
      ...model,
      summary: { ...model.summary, title: () => "not data" },
    })).toThrowError(ThemeChainPresentationError);
  });

  it("maps the independent Reviewed assessment fields without reusing Step provenance", () => {
    const input = reviewedInput();
    const chapters = input.chapters.map((chapter) => chapter.chapterThemeId !== "chapter:1"
      ? chapter
      : {
          ...chapter,
          steps: chapter.steps.map((step) => step.themeStepId !== "step:1"
            ? step
            : {
                ...step,
                evidenceStrength: "UNCLASSIFIED" as const,
                supportAssessment: "PARTIAL_SUPPORT" as const,
              }),
        });
    const model = presentReviewedThemeChain({ ...input, chapters });
    const step = model.navigationItems[0]!.steps[0]!;

    expect(step.assessment).toEqual({
      evidenceStrength: { label: "Evidence Strength", value: "UNCLASSIFIED" },
      supportAssessment: { label: "Support Assessment", value: "PARTIAL_SUPPORT" },
    });
    expect(step.badges).toEqual([]);
    expect(step.provenance.authority).toBe("REVIEWED");
    expect(step.assessment?.evidenceStrength?.provenance).toBeUndefined();
    expect(step.assessment?.supportAssessment?.provenance).toBeUndefined();
  });

  it("validates optional Step assessment values independently and reports field paths", () => {
    const base = presentReviewedThemeChain(reviewedInput());
    const withStep = (update: (step: Record<string, unknown>) => Record<string, unknown>) =>
      validateThemeChainPresentation({
        ...base,
        navigationItems: base.navigationItems.map((navigation, navigationIndex) =>
          navigationIndex === 0
            ? {
                ...navigation,
                steps: navigation.steps.map((step, stepIndex) =>
                  stepIndex === 0 ? update({ ...step }) : step,
                ),
              }
            : navigation,
        ),
      });

    expect(withStep((step) => ({ ...step, assessment: {} }))).toEqual(
      expect.objectContaining({ navigationItems: expect.any(Array) }),
    );
    expect(withStep((step) => ({
      ...step,
      assessment: {
        evidenceStrength: { label: "Evidence Strength", value: "STRONG" },
      },
    }))).toEqual(expect.objectContaining({ navigationItems: expect.any(Array) }));
    expect(withStep((step) => ({
      ...step,
      assessment: {
        supportAssessment: { label: "Support Assessment", value: "UNCLASSIFIED" },
      },
    }))).toEqual(expect.objectContaining({ navigationItems: expect.any(Array) }));

    const invalidCases: Array<{
      readonly value: unknown;
      readonly path: string;
    }> = [
      { value: "not-an-object", path: "$.navigationItems[0].steps[0].assessment" },
      {
        value: { evidenceStrength: { label: "", value: "STRONG" } },
        path: "$.navigationItems[0].steps[0].assessment.evidenceStrength.label",
      },
      {
        value: { evidenceStrength: { label: "Evidence Strength", value: "" } },
        path: "$.navigationItems[0].steps[0].assessment.evidenceStrength.value",
      },
      {
        value: { supportAssessment: { label: "Support Assessment", value: "SUPPORTED", tone: "unknown" } },
        path: "$.navigationItems[0].steps[0].assessment.supportAssessment.tone",
      },
      {
        value: {
          evidenceStrength: {
            label: "Evidence Strength",
            value: "STRONG",
            provenance: {
              authority: "UNKNOWN",
              sourceId: "source",
              revisionId: "revision",
              datasetId: "dataset",
            },
          },
        },
        path: "$.navigationItems[0].steps[0].assessment.evidenceStrength.provenance.authority",
      },
      {
        value: { unknownField: { label: "Unknown", value: "value" } },
        path: "$.navigationItems[0].steps[0].assessment",
      },
    ];

    for (const invalid of invalidCases) {
      expect(() => withStep((step) => ({ ...step, assessment: invalid.value }))).toThrowError(
        expect.objectContaining({
          code: "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
          path: invalid.path,
        }),
      );
    }

    expect(() => withStep((step) => ({
      ...step,
      assessment: {
        evidenceStrength: { label: "Evidence Strength", value: "STRONG" },
        supportAssessment: { label: "Support Assessment", value: "SUPPORTED" },
        other: "not allowed",
      },
    }))).toThrowError(expect.objectContaining({
      path: "$.navigationItems[0].steps[0].assessment",
    }));
  });

  it("rejects cross-authority provenance at deeply nested Presentation locations", () => {
    const boundInput = withReviewedSnapshot(nativeInput());
    const bound = presentNativeThemeChain({
      ...boundInput,
      reviewedBinding: {
        expectedDatasetId: datasetId,
        expectedRevisionId: reviewedRevisionId,
        chapterDetailsRevisionId: reviewedRevisionId,
        overview,
        chapters: [firstChapterDetail, secondChapterDetail],
      },
    });
    const native = presentNativeThemeChain(nativeInput());
    const reviewed = presentReviewedThemeChain(reviewedInput());

    expectProvenanceError({
      ...bound,
      navigationItems: bound.navigationItems.map((item, itemIndex) => itemIndex === 0
        ? {
            ...item,
            steps: item.steps.map((step, stepIndex) => stepIndex === 0
              ? {
                  ...step,
                  provenance: {
                    ...step.provenance,
                    sourceId: "dataset:other",
                    datasetId: "dataset:other",
                  },
                }
              : step),
          }
        : item),
    }, "THEME_CHAIN_IDENTITY_CONFLICT", "$.navigationItems[0].steps[0].provenance");

    expectProvenanceError({
      ...native,
      navigationItems: native.navigationItems.map((item, itemIndex) => itemIndex === 0
        ? {
            ...item,
            steps: item.steps.map((step) => step.id === "node:1"
              ? {
                  ...step,
                  branches: step.branches.map((branch, branchIndex) => branchIndex === 0
                    ? {
                        ...branch,
                        provenance: { ...branch.provenance, datasetId },
                      }
                    : branch),
                }
              : step),
          }
        : item),
    }, "THEME_CHAIN_IDENTITY_CONFLICT", "$.navigationItems[0].steps[0].branches[0].provenance");

    expectProvenanceError({
      ...native,
      navigationItems: native.navigationItems.map((item, itemIndex) => itemIndex === 0
        ? {
            ...item,
            comparisons: item.comparisons.map((comparison, comparisonIndex) =>
              comparisonIndex === 0
                ? {
                    ...comparison,
                    provenance: { ...comparison.provenance, datasetId },
                  }
                : comparison),
          }
        : item),
    }, "THEME_CHAIN_IDENTITY_CONFLICT", "$.navigationItems[0].comparisons[0].provenance");

    expectProvenanceError({
      ...reviewed,
      navigationItems: reviewed.navigationItems.map((item, itemIndex) => itemIndex === 0
        ? {
            ...item,
            steps: item.steps.map((step, stepIndex) => stepIndex === 0
              ? {
                  ...step,
                  memberProjections: step.memberProjections.map((projection, projectionIndex) =>
                    projectionIndex === 0
                      ? {
                          ...projection,
                          provenance: {
                            ...projection.provenance,
                            sourceId: "dataset:other",
                            datasetId: "dataset:other",
                          },
                        }
                      : projection),
                }
              : step),
          }
        : item),
    }, "THEME_CHAIN_IDENTITY_CONFLICT",
    "$.navigationItems[0].steps[0].memberProjections[0].provenance");

    expectProvenanceError({
      ...reviewed,
      navigationItems: reviewed.navigationItems.map((item, itemIndex) => itemIndex === 0
        ? {
            ...item,
            steps: item.steps.map((step, stepIndex) => stepIndex === 0
              ? {
                  ...step,
                  memberProjections: step.memberProjections.map((projection, projectionIndex) =>
                    projectionIndex === 0
                      ? {
                          ...projection,
                          scriptureGroups: projection.scriptureGroups.map((group, groupIndex) =>
                            groupIndex === 0
                              ? {
                                  ...group,
                                  passages: group.passages.map((passage, passageIndex) =>
                                    passageIndex === 0
                                      ? {
                                          ...passage,
                                          provenance: {
                                            ...passage.provenance,
                                            sourceId: "dataset:other",
                                            datasetId: "dataset:other",
                                          },
                                        }
                                      : passage),
                                }
                              : group),
                        }
                      : projection),
                }
              : step),
          }
        : item),
    }, "THEME_CHAIN_IDENTITY_CONFLICT",
    "$.navigationItems[0].steps[0].memberProjections[0].scriptureGroups[0].passages[0].provenance");
  });

  it("distinguishes missing Reviewed provenance from Native Dataset claims", () => {
    const reviewed = presentReviewedThemeChain(reviewedInput());
    const native = presentNativeThemeChain(nativeInput());

    expectProvenanceError({
      ...reviewed,
      summary: {
        ...reviewed.summary,
        provenance: { ...reviewed.summary.provenance, revisionId: null },
      },
    }, "THEME_CHAIN_PRESENTATION_MAPPING_FAILED", "$.summary.provenance");

    expectProvenanceError({
      ...reviewed,
      summary: {
        ...reviewed.summary,
        provenance: { ...reviewed.summary.provenance, datasetId: null },
      },
    }, "THEME_CHAIN_PRESENTATION_MAPPING_FAILED", "$.summary.provenance");

    expectProvenanceError({
      ...native,
      summary: {
        ...native.summary,
        provenance: { ...native.summary.provenance, datasetId },
      },
    }, "THEME_CHAIN_IDENTITY_CONFLICT", "$.summary.provenance");
  });

  it("rejects cross-authority identity and provenance conflicts", () => {
    const boundInput = withReviewedSnapshot(nativeInput());
    const bound = presentNativeThemeChain({
      ...boundInput,
      reviewedBinding: {
        expectedDatasetId: datasetId,
        expectedRevisionId: reviewedRevisionId,
        chapterDetailsRevisionId: reviewedRevisionId,
        overview,
        chapters: [firstChapterDetail, secondChapterDetail],
      },
    });
    const reviewed = presentReviewedThemeChain(reviewedInput());
    const native = presentNativeThemeChain(nativeInput());

    expect(() => validateThemeChainPresentation({
      ...bound,
      summary: {
        ...bound.summary,
        provenance: {
          authority: "NATIVE",
          sourceId: bound.identity.sourceId,
          revisionId: bound.identity.revisionId,
          datasetId: null,
        },
      },
    })).toThrowError(expect.objectContaining({ code: "THEME_CHAIN_IDENTITY_CONFLICT" }));

    expect(() => validateThemeChainPresentation({
      ...reviewed,
      summary: {
        ...reviewed.summary,
        provenance: {
          ...reviewed.summary.provenance,
          sourceId: "dataset:other",
          datasetId: "dataset:other",
        },
      },
    })).toThrowError(expect.objectContaining({ code: "THEME_CHAIN_IDENTITY_CONFLICT" }));

    expect(() => validateThemeChainPresentation({
      ...bound,
      navigationItems: bound.navigationItems.map((item, index) => index === 0
        ? {
            ...item,
            provenance: {
              ...item.provenance,
              revisionId: "revision:other",
            },
          }
        : item),
    })).toThrowError(expect.objectContaining({ code: "THEME_CHAIN_REVISION_CONFLICT" }));

    expect(() => validateThemeChainPresentation({
      ...native,
      identity: { ...native.identity, sourceId: "project:other" },
    })).toThrowError(expect.objectContaining({ code: "THEME_CHAIN_IDENTITY_CONFLICT" }));
  });

  it("does not substitute Reviewed data when an embedded binding has no authority identity", () => {
    const input = nativeInput();
    const revision = input.revision!;
    const node = {
      ...revision.detail.nodes[0]!,
      reviewedThemeChain: {
        sequenceNo: 1,
        researchStatus: "STRONG_CANDIDATE",
        researchConfidence: "HIGH",
        boundaryCounterevidence: null,
        transitionLabel: null,
        transitionExplanation: null,
        transitionStrengthLabel: null,
        memberContent: [],
        steps: [],
        notes: [],
      },
    };
    const unbound: Extract<NativeThemeChainReadModel, { readonly kind: "formula" }> = {
      ...input,
      revision: { ...revision, detail: { ...revision.detail, nodes: [node] } },
    };
    expect(() => presentNativeThemeChain(unbound)).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_PRESENTATION_MAPPING_FAILED" }),
    );
  });

  it("rejects Formula/Project Revision identity conflicts", () => {
    const input = nativeInput();
    const inconsistent: Extract<NativeThemeChainReadModel, { readonly kind: "formula" }> = {
      ...input,
      project: { ...input.project, currentRevisionId: "revision:other" },
    };
    expect(() => presentNativeThemeChain(inconsistent)).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_REVISION_CONFLICT" }),
    );
  });

  it("maps Chapter Pair fields through the exact Reviewed Revision identity", () => {
    const detail: FormulaChapterPairDetail = {
      evaluation: {
        id: "pair:invalid-coordinate",
        formulaId: "formula:n644",
        left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 313 },
        right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
        evaluationStatus: "effective",
        sourceThemeChainRevisionId: reviewedRevisionId,
        sourceThemeChainStatus: "STRONG_CANDIDATE",
        reviewProvenance: "Explicit authorization.",
        sharedThemeCount: 1,
      },
      chapterDetail: firstChapterDetail,
    };
    expect(() => presentNativeThemeChain({
      kind: "chapter-pair",
      detail,
      expectedDatasetId: datasetId,
      expectedRevisionId: reviewedRevisionId,
      chapterDetailRevisionId: reviewedRevisionId,
      expectedChapterThemeId: firstChapterDetail.chapterThemeId,
      overview,
    })).toThrowError(
      expect.objectContaining({ code: "THEME_CHAIN_SCRIPTURE_RANGE_INVALID" }),
    );
  });

  it("preserves Native and Reviewed adapter identities and keys", () => {
    const native = presentNativeThemeChain(nativeInput());
    const reviewed = presentReviewedThemeChain(reviewedInput());

    expect(native).toMatchObject({
      sourceKind: "NATIVE_FORMULA",
      identity: {
        presentationKey: "NATIVE_FORMULA:project%3Anative:revision%3Anative%3A1:NATIVE_FORMULA:project%3Anative",
        sourceId: "project:native",
        revisionId: "revision:native:1",
        datasetId: null,
      },
      entryContext: {
        kind: "NATIVE_FORMULA",
        formulaId: "formula:native",
        projectId: "project:native",
      },
      summary: { sourceLabel: "Native Formula", provenance: { authority: "NATIVE" } },
    });
    expect(reviewed).toMatchObject({
      sourceKind: "REVIEWED_THEME_CHAIN",
      identity: {
        presentationKey: "REVIEWED_THEME_CHAIN:dataset%3Atheme-presentation-test:revision%3Atheme-presentation-test%3A1:REVIEWED_THEME_CHAIN:dataset%3Atheme-presentation-test",
        sourceId: datasetId,
        revisionId: reviewedRevisionId,
        datasetId,
      },
      entryContext: { kind: "REVIEWED_THEME_CHAIN", datasetId },
      summary: { sourceLabel: "Reviewed Theme Chain", provenance: { authority: "REVIEWED" } },
    });
  });

  it.each([
    ["SYNTHETIC_TEST_DATA", "Synthetic test identity remains explicitly classified."],
    ["UNVERIFIED_SOURCE_DATA", "Unverified source identity remains explicitly classified."],
  ] as const)("accepts Future identity status %s without asserting publication", (identityStatus) => {
    const model = futurePresentation(identityStatus);
    const validated = validateThemeChainPresentation(model);

    expect(validated.sourceKind).toBe("FUTURE_THEME_CHAIN");
    expect(validated.entryContext).toMatchObject({ kind: "FUTURE_THEME_CHAIN", identityStatus });
    expect(validated.summary.provenance).toEqual({
      authority: "FUTURE",
      sourceId: "formula:future-test",
      datasetId: "dataset:future-test",
      revisionId: "revision:future-test:1",
    });
    expect(validated.summary.sourceLabel).toBe("Future Theme Chain");
    expect(JSON.stringify(validated).toLowerCase()).not.toContain("published");
    expect(Object.isFrozen(validated)).toBe(true);
  });

  it("rejects verified and unsupported Future identity statuses", () => {
    expect(() => validateThemeChainPresentation(futurePresentation("VERIFIED_SOURCE_DATA")))
      .toThrowError(ThemeChainPresentationError);
    expect(() => validateThemeChainPresentation({
      ...futurePresentation(),
      entryContext: {
        ...futurePresentation().entryContext,
        identityStatus: "UNRECOGNIZED",
      },
    })).toThrowError(ThemeChainPresentationError);
  });

  it.each([
    ["Formula", "sourceId", "another-formula"],
    ["Dataset", "datasetId", "another-dataset"],
    ["Revision", "revisionId", "another-revision"],
  ] as const)("rejects a Future %s identity mismatch", (_label, identityField, value) => {
    const model = futurePresentation();
    expect(() => validateThemeChainPresentation({
      ...model,
      identity: { ...model.identity, [identityField]: value },
    })).toThrowError(ThemeChainPresentationError);
  });

  it("rejects missing Future identity values", () => {
    const model = futurePresentation();
    expect(() => validateThemeChainPresentation({
      ...model,
      identity: { ...model.identity, revisionId: null },
    })).toThrowError(ThemeChainPresentationError);
    expect(() => validateThemeChainPresentation({
      ...model,
      entryContext: { ...model.entryContext, formulaId: "" },
    })).toThrowError(ThemeChainPresentationError);
  });

  it("recognizes Future kind and authority while preserving explicit unknown-kind errors", () => {
    const model = futurePresentation();
    expect(model.sourceKind).toBe("FUTURE_THEME_CHAIN");
    expect(model.summary.provenance.authority).toBe("FUTURE");
    expect(validateThemeChainPresentation(model).sourceKind).toBe("FUTURE_THEME_CHAIN");
    expectProvenanceError(
      { ...model, sourceKind: "UNSUPPORTED_THEME_CHAIN" },
      "THEME_CHAIN_SOURCE_UNSUPPORTED",
      "$.sourceKind",
    );
  });

  it.each([
    ["NATIVE_FORMULA", { kind: "NATIVE_FORMULA", formulaId: "formula", projectId: "project" }],
    ["REVIEWED_THEME_CHAIN", { kind: "REVIEWED_THEME_CHAIN", datasetId }],
  ] as const)("rejects Future source paired with %s context", (_kind, entryContext) => {
    const model = futurePresentation();
    expect(() => validateThemeChainPresentation({ ...model, entryContext }))
      .toThrowError(ThemeChainPresentationError);
  });

  it.each(["NATIVE", "REVIEWED"] as const)(
    "rejects %s provenance in a Future presentation",
    (authority) => {
      const model = futurePresentation();
      expect(() => validateThemeChainPresentation({
        ...model,
        summary: {
          ...model.summary,
          provenance: { ...model.summary.provenance, authority },
        },
      })).toThrowError(ThemeChainPresentationError);
    },
  );

  it.each([
    ["NATIVE_FORMULA", presentNativeThemeChain(nativeInput())],
    ["REVIEWED_THEME_CHAIN", presentReviewedThemeChain(reviewedInput())],
  ] as const)("rejects Future provenance in %s presentations", (_sourceKind, model) => {
    expect(() => validateThemeChainPresentation({
      ...model,
      summary: {
        ...model.summary,
        provenance: {
          authority: "FUTURE",
          sourceId: "formula:future-test",
          revisionId: "revision:future-test:1",
          datasetId: "dataset:future-test",
        },
      },
    })).toThrowError(ThemeChainPresentationError);
  });

  it("binds Future presentation keys deterministically without tuple collisions", () => {
    const first = createFutureThemeChainPresentationKey("a:b", "c", "d");
    const same = createFutureThemeChainPresentationKey("a:b", "c", "d");
    const distinct = createFutureThemeChainPresentationKey("a", "b:c", "d");

    expect(first).toContain("FUTURE_THEME_CHAIN:");
    expect(first).toBe(same);
    expect(first).not.toBe(distinct);
    expect(() => validateThemeChainPresentation({
      ...futurePresentation(),
      identity: { ...futurePresentation().identity, presentationKey: "future:unbound" },
    })).toThrowError(ThemeChainPresentationError);
  });

  it("does not let the Native adapter relabel a Future source as Native", () => {
    const input = nativeInput();
    const futureInput = {
      ...input,
      project: {
        ...input.project,
        currentRevisionId: null,
        sourceKind: "FUTURE_THEME_CHAIN",
      },
    };

    expect(() => presentNativeThemeChain(futureInput as unknown as NativeThemeChainReadModel))
      .toThrowError(expect.objectContaining({ code: "THEME_CHAIN_SOURCE_UNSUPPORTED" }));
  });

  it("preserves Native-bound-Reviewed provenance behavior", () => {
    const native = withReviewedSnapshot(nativeInput());
    const bound = presentNativeThemeChain({
      ...native,
      reviewedBinding: {
        expectedDatasetId: datasetId,
        expectedRevisionId: reviewedRevisionId,
        chapterDetailsRevisionId: reviewedRevisionId,
        overview,
        chapters: [firstChapterDetail, secondChapterDetail],
      },
    });

    expect(bound.sourceKind).toBe("NATIVE_FORMULA");
    expect(bound.summary.provenance).toEqual({
      authority: "REVIEWED",
      sourceId: datasetId,
      revisionId: reviewedRevisionId,
      datasetId,
    });
    expect(bound.summary.metadata.find((item) => item.label === "Native Formula entry")?.provenance.authority)
      .toBe("NATIVE");
  });
});
