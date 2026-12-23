import {
  validateThemeChainPresentation,
  type ThemeChainFieldProvenance,
  type ThemeChainPresentationModel,
} from "../../../src/application/themeChainPresentation/index.js";

type FixtureKind = "native-unbound" | "native-bound" | "reviewed" | "chapter-pair";

function provenance(authority: "NATIVE" | "REVIEWED"): ThemeChainFieldProvenance {
  return authority === "REVIEWED"
    ? {
        authority,
        sourceId: "dataset:fixture",
        revisionId: "revision:fixture:1",
        datasetId: "dataset:fixture",
      }
    : {
        authority,
        sourceId: "project:fixture",
        revisionId: "revision:native:1",
        datasetId: null,
      };
}

function passage(id: string, authority: "NATIVE" | "REVIEWED") {
  return {
    id,
    workCode: "KJV",
    bookNumber: 40,
    chapterNumber: 1,
    absoluteChapterNumber: 930,
    verseStart: 2,
    verseEnd: 4,
    displayReference: "Matt.1:2–4 (source wording)",
    navigation: {
      kind: "supported",
      target: {
        workCode: "KJV",
        absoluteChapterNumber: 930,
        requestedVerseRange: { verseStart: 2, verseEnd: 4 },
      },
    },
    provenance: provenance(authority),
  };
}

function scriptureGroup(id: string, label: string | null, authority: "NATIVE" | "REVIEWED") {
  return {
    id,
    label,
    passages: [passage(`${id}:passage`, authority)],
    provenance: provenance(authority),
  };
}

export function createThemeChainPresentationFixture(
  kind: FixtureKind = "reviewed",
): ThemeChainPresentationModel {
  const isReviewed = kind === "reviewed" || kind === "chapter-pair";
  const sourceKind = isReviewed
    ? "REVIEWED_THEME_CHAIN"
    : "NATIVE_FORMULA";
  const entryContext = kind === "chapter-pair"
    ? {
        kind: "NATIVE_CHAPTER_PAIR",
        formulaId: "formula:fixture",
        pairId: "pair:fixture",
      }
    : kind === "reviewed"
      ? { kind: "REVIEWED_THEME_CHAIN", datasetId: "dataset:fixture" }
      : { kind: "NATIVE_FORMULA", formulaId: "formula:fixture", projectId: "project:fixture" };
  const reviewedFields = isReviewed || kind === "native-bound";
  const primaryAuthority = reviewedFields ? "REVIEWED" : "NATIVE";
  const nativeProvenance = kind === "chapter-pair"
    ? {
        authority: "NATIVE" as const,
        sourceId: "pair:fixture",
        revisionId: null,
        datasetId: null,
      }
    : provenance("NATIVE");
  const fieldProvenance = (authority: "NATIVE" | "REVIEWED") =>
    authority === "NATIVE" && kind === "chapter-pair"
      ? nativeProvenance
      : provenance(authority);

  const detail = {
    sharedQuestion: "How is the comparison structured?",
    leftSubject: "Left subject",
    rightSubject: "Right subject",
    leftAction: "Left action",
    rightAction: "Right action",
    leftObject: "Left object",
    rightObject: "Right object",
    leftStateChange: "Left state change",
    rightStateChange: "Right state change",
    leftGodRelationshipChange: "Left relationship change",
    rightGodRelationshipChange: "Right relationship change",
    relationshipLabel: "Parallel",
    assessmentLabel: "Unresolved",
    conclusion: "Structured conclusion",
  };
  const branches = (["branch", "bridge", "counterevidence", "foreshadowing", "mirror"] as const)
    .map((branchKind, index) => ({
      id: `branch:${branchKind}`,
      kind: branchKind,
      order: index + 1,
      title: `${branchKind} relationship`,
      summary: `${branchKind} summary`,
      targetNavigationItemId: index === 0 ? "navigation:fixture" : null,
      targetStepId: index === 0 ? "step:fixture" : null,
      scriptureGroups: [],
      detailSections: [],
      provenance: fieldProvenance(primaryAuthority),
    }));

  const input = {
    version: 1,
    identity: {
      presentationKey: `presentation:${kind}`,
      sourceId: isReviewed ? "dataset:fixture" : "project:fixture",
      revisionId: isReviewed ? "revision:fixture:1" : "revision:native:1",
      datasetId: reviewedFields ? "dataset:fixture" : null,
    },
    sourceKind,
    entryContext,
    summary: {
      title: `${kind} summary`,
      subtitle: "Summary subtitle",
      sourceLabel: kind === "reviewed" || kind === "chapter-pair"
        ? "Reviewed Theme Chain"
        : "Native Formula",
      revisionLabel: "Revision 1",
      badges: [{
        id: "summary-badge",
        label: "Reviewed authority",
        tone: "neutral",
        provenance: fieldProvenance(primaryAuthority),
      }],
      metadata: [
        ...(kind === "native-bound"
          ? [{
              id: "native-entry",
              label: "Native Formula entry",
              value: "formula:fixture",
              provenance: provenance("NATIVE"),
            }]
          : []),
        {
          id: "summary-metadata",
          label: "Dataset",
          value: "fixture dataset",
          provenance: fieldProvenance(primaryAuthority),
        },
      ],
      provenance: fieldProvenance(primaryAuthority),
    },
    navigationItems: [{
      id: "navigation:fixture",
      order: 1,
      title: "Navigation title",
      subtitle: "Navigation subtitle",
      badges: [{
        id: "navigation-badge",
        label: "Navigation badge",
        tone: "positive",
        provenance: fieldProvenance(primaryAuthority),
      }],
      metadata: [{
        id: "navigation-metadata",
        label: "Status",
        value: "Available",
        provenance: fieldProvenance(primaryAuthority),
      }],
      detailSections: [{
        id: "navigation-detail",
        title: "Navigation detail",
        tone: "default",
        body: { kind: "paragraphs", paragraphs: ["Navigation authored detail."] },
        provenance: fieldProvenance(primaryAuthority),
      }],
      disclosures: [{
        id: "navigation-disclosure",
        title: "Dataset Notes",
        body: { kind: "items", items: ["Authored dataset note."] },
        defaultOpen: false,
        provenance: fieldProvenance(primaryAuthority),
      }],
      incomingTransitions: [{
        id: "transition:incoming",
        fromLabel: "Earlier",
        toLabel: "Current",
        label: "Incoming transition",
        explanation: "Transition explanation",
        strengthLabel: "Moderate",
        provenance: fieldProvenance(primaryAuthority),
      }],
      outgoingTransitions: [],
      branches,
      comparisons: [],
      memberProjections: [{
        memberId: "member:left",
        memberLabel: "Left member",
        scriptureGroups: [scriptureGroup("member:left:group", "Left member references", primaryAuthority)],
        detailSections: [{
          id: "member:left:detail",
          title: "Left member observation",
          tone: "default",
          body: { kind: "paragraphs", paragraphs: ["Left member content."] },
          provenance: fieldProvenance(primaryAuthority),
        }],
        provenance: fieldProvenance(primaryAuthority),
      }, {
        memberId: "member:right",
        memberLabel: "Right member",
        scriptureGroups: [scriptureGroup("member:right:group", "Right member references", primaryAuthority)],
        detailSections: [{
          id: "member:right:detail",
          title: "Right member observation",
          tone: "default",
          body: { kind: "paragraphs", paragraphs: ["Right member content."] },
          provenance: fieldProvenance(primaryAuthority),
        }],
        provenance: fieldProvenance(primaryAuthority),
      }],
      steps: [{
        id: "step:fixture",
        number: 1,
        title: "Step title",
        typeLabel: "STEP",
        badges: [{
          id: "step-badge",
          label: "Step badge",
          tone: "warning",
          provenance: fieldProvenance(primaryAuthority),
        }],
        ...(reviewedFields ? {
          assessment: {
            evidenceStrength: { label: "Evidence Strength", value: "STRONG" },
            supportAssessment: { label: "Support Assessment", value: "SUPPORTED" },
          },
        } : {}),
        metadata: [{
          id: "step-metadata",
          label: "Step metadata",
          value: "Step value",
          provenance: fieldProvenance(primaryAuthority),
        }],
        scriptureGroups: [scriptureGroup("step:group", "Step references", primaryAuthority)],
        detailSections: [{
          id: "step-detail",
          title: "Step details",
          tone: "warning",
          body: { kind: "items", items: ["First structured detail", "Second structured detail"] },
          provenance: fieldProvenance(primaryAuthority),
        }],
        disclosures: [{
          id: "step-provenance",
          title: "Detailed Provenance",
          body: { kind: "paragraphs", paragraphs: ["Detailed provenance content."] },
          defaultOpen: false,
          provenance: fieldProvenance(primaryAuthority),
        }],
        memberProjections: [],
        branches: [],
        comparison: {
          id: "comparison:fixture",
          subjectId: "step:fixture",
          kind: "native-parallel",
          groups: [
            scriptureGroup("comparison:left", "Left comparison reference", primaryAuthority),
            scriptureGroup("comparison:right", "Right comparison reference", primaryAuthority),
          ],
          structuredDetail: detail,
          notes: ["Comparison note"],
          provenance: fieldProvenance(primaryAuthority),
        },
        provenance: fieldProvenance(primaryAuthority),
      }],
      provenance: fieldProvenance(primaryAuthority),
    }],
    disclosures: kind === "chapter-pair" ? [{
      id: "pair-entry",
      title: "Native Chapter Pair entry context",
      body: { kind: "paragraphs", paragraphs: ["Native pair entry."] },
      defaultOpen: false,
      provenance: nativeProvenance,
    }] : [],
  };

  return validateThemeChainPresentation(input);
}

export function createPassageWithoutVerseRangeFixture() {
  const model = createThemeChainPresentationFixture("reviewed");
  const updated = {
    ...model,
    navigationItems: model.navigationItems.map((item) => ({
      ...item,
      steps: item.steps.map((step) => ({
        ...step,
        scriptureGroups: step.scriptureGroups.map((group) => ({
          ...group,
          label: null,
          passages: group.passages.map((part) => ({
            ...part,
            verseStart: null,
            verseEnd: null,
            navigation: {
              kind: "supported" as const,
              target: {
                workCode: part.workCode,
                absoluteChapterNumber: part.absoluteChapterNumber,
                requestedVerseRange: null,
              },
            },
          })),
        })),
      })),
    })),
  };
  return validateThemeChainPresentation(updated);
}

