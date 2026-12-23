import type {
  ReviewedChapterMemberContent,
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeMember,
  ReviewedThemeNote,
  ReviewedThemeStep,
  ReviewedThemeStepMemberContent,
  ReviewedThemeTransition,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { ThemeChainPresentationError } from "./ThemeChainPresentationError.js";
import {
  makeDisclosure,
  makeMetadata,
  makeProvenance,
  makeScriptureGroup,
  makeSection,
  requiredText,
  type ScriptureRangeInput,
} from "./presentationPrimitives.js";
import { validateThemeChainPresentation } from "./validateThemeChainPresentation.js";
import type {
  ThemeChainBadgePresentation,
  ThemeChainDetailSectionPresentation,
  ThemeChainDisclosurePresentation,
  ThemeChainFieldProvenance,
  ThemeChainMetadataPresentation,
  ThemeChainNavigationPresentation,
  ThemeChainPresentationEntryContext,
  ThemeChainPresentationModel,
  ThemeChainResearchCandidatePresentation,
  ThemeChainScriptureGroupPresentation,
  ThemeChainSourceKind,
  ThemeChainStepPresentation,
  ThemeChainStepAssessmentPresentation,
  ThemeChainTransitionPresentation,
} from "./ThemeChainPresentationModel.js";

export interface ReviewedThemeChainPresentationInput {
  readonly overview: ReviewedThemeChainOverview;
  readonly chapterDetailsRevisionId: string;
  readonly chapters: readonly ReviewedChapterThemeDetail[];
  readonly notes?: readonly ReviewedThemeNote[];
  readonly researchCandidates?: readonly ThemeChainResearchCandidatePresentation[];
}

export interface ReviewedPresentationOptions {
  readonly entryContext?: ThemeChainPresentationEntryContext;
  readonly visibleSequenceNos?: readonly number[];
  readonly extraDisclosures?: readonly ThemeChainDisclosurePresentation[];
  readonly nativeSource?: Readonly<{
    readonly sourceKind: ThemeChainSourceKind;
    readonly sourceId: string;
    readonly revisionId: string | null;
    readonly formulaId: string;
    readonly projectId: string;
    readonly provenance: ThemeChainFieldProvenance;
  }>;
}

function identityConflict(message: string, path: string): never {
  throw new ThemeChainPresentationError(
    "THEME_CHAIN_IDENTITY_CONFLICT",
    message,
    path,
  );
}

function revisionConflict(message: string, path: string): never {
  throw new ThemeChainPresentationError(
    "THEME_CHAIN_REVISION_CONFLICT",
    message,
    path,
  );
}

function nonEmpty(value: string | null | undefined): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function compareText(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function uniqueBy<T>(
  values: readonly T[],
  key: (value: T) => string,
  path: string,
): Map<string, T> {
  const result = new Map<string, T>();
  values.forEach((value, index) => {
    const identity = requiredText(key(value), `${path}[${index}].id`);
    if (result.has(identity)) identityConflict("Duplicate source identity.", `${path}[${index}]`);
    result.set(identity, value);
  });
  return result;
}

function chapterSummaryMatches(
  summary: ReviewedChapterThemeSummary,
  detail: ReviewedChapterThemeDetail,
): boolean {
  const memberContentMatches = summary.memberContent.length === detail.memberContent.length &&
    summary.memberContent.every((member, index) => {
      const other = detail.memberContent[index];
      return other !== undefined &&
        member.memberId === other.memberId &&
        member.chapterMemberId === other.chapterMemberId &&
        member.chapterNumber === other.chapterNumber &&
        member.summary === other.summary &&
        member.actionChain === other.actionChain;
    });
  return summary.chapterThemeId === detail.chapterThemeId &&
    summary.sequenceNo === detail.sequenceNo &&
    summary.themeName === detail.themeName &&
    summary.themeShortLabel === detail.themeShortLabel &&
    summary.commonQuestion === detail.commonQuestion &&
    summary.compactQuestion === detail.compactQuestion &&
    summary.boundaryCounterevidence === detail.boundaryCounterevidence &&
    summary.researchStatus === detail.researchStatus &&
    summary.researchConfidence === detail.researchConfidence &&
    memberContentMatches;
}

function validateAnchor(
  anchor: ReviewedThemeAnchor,
  member: ReviewedThemeMember,
  path: string,
): ScriptureRangeInput {
  const workCode = anchor.workCode ?? member.workCode;
  if (!workCode) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
      "A Scripture Work is not supplied by the authoritative anchor or member.",
      `${path}.workCode`,
    );
  }
  return {
    id: anchor.anchorId,
    workCode,
    bookCode: anchor.bookCode,
    startChapter: anchor.startChapter,
    endChapter: anchor.endChapter,
    startVerse: anchor.startVerse,
    endVerse: anchor.endVerse,
    sourceReference: anchor.sourceReference,
    allowUnsupportedVerseRanges: true,
  };
}

function anchorGroups(
  anchors: readonly ReviewedThemeAnchor[],
  member: ReviewedThemeMember,
  ownerId: string,
  provenance: ThemeChainFieldProvenance,
  path: string,
): readonly ThemeChainScriptureGroupPresentation[] {
  return anchors.map((anchor, index) => {
    const range = validateAnchor(anchor, member, `${path}[${index}]`);
    const group = makeScriptureGroup(
      `${ownerId}:${member.memberId}:${range.id}`,
      range.sourceReference || null,
      [range],
      provenance,
    );
    if (!group) identityConflict("An anchor did not produce Scripture.", `${path}[${index}]`);
    return group;
  });
}

function memberFor(
  members: ReadonlyMap<string, ReviewedThemeMember>,
  memberId: string,
  path: string,
): ReviewedThemeMember {
  const member = members.get(memberId);
  if (!member) identityConflict("Member content references an unknown member ID.", path);
  return member;
}

function mapChapterMemberContent(
  content: readonly ReviewedChapterMemberContent[],
  members: ReadonlyMap<string, ReviewedThemeMember>,
  chapterId: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainNavigationPresentation["memberProjections"] {
  const seen = new Set<string>();
  const projections = content.map((item, index) => {
    const path = `$.chapters.${chapterId}.memberContent[${index}]`;
    const member = memberFor(members, item.memberId, `${path}.memberId`);
    if (seen.has(item.memberId)) identityConflict("Duplicate Member projection.", `${path}.memberId`);
    seen.add(item.memberId);
    const sections: ThemeChainDetailSectionPresentation[] = [];
    const summary = makeSection(
      `${item.chapterMemberId}:summary`,
      "Member summary",
      "default",
      [item.summary],
      provenance,
    );
    if (summary) sections.push(summary);
    const action = makeSection(
      `${item.chapterMemberId}:action-chain`,
      "Action chain",
      "default",
      [item.actionChain],
      provenance,
    );
    if (action) sections.push(action);
    return {
      memberId: item.memberId,
      memberLabel: requiredText(member.bookLabel, `${path}.memberLabel`),
      scriptureGroups: [],
      detailSections: sections,
      provenance,
    };
  });
  return projections;
}

function mapStepMemberContent(
  content: readonly ReviewedThemeStepMemberContent[],
  members: ReadonlyMap<string, ReviewedThemeMember>,
  stepId: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainStepPresentation["memberProjections"] {
  const seen = new Set<string>();
  return content.map((item, index) => {
    const path = `$.steps.${stepId}.memberContent[${index}]`;
    const member = memberFor(members, item.memberId, `${path}.memberId`);
    if (seen.has(item.memberId)) identityConflict("Duplicate Member projection.", `${path}.memberId`);
    seen.add(item.memberId);
    const sections: ThemeChainDetailSectionPresentation[] = [];
    const observation = makeSection(
      `${item.stepMemberId}:observation`,
      "Observation",
      "default",
      [item.observation],
      provenance,
    );
    if (observation) sections.push(observation);
    const sourceReference = makeSection(
      `${item.stepMemberId}:source-reference`,
      "Source reference",
      "default",
      [item.sourceReference],
      provenance,
    );
    if (sourceReference) sections.push(sourceReference);
    const referenceKind = makeMetadata(
      `${item.stepMemberId}:reference-kind`,
      "Reference kind",
      item.referenceKind === "NONE" ? null : item.referenceKind,
      provenance,
    );
    if (referenceKind) {
      sections.push({
        id: `${item.stepMemberId}:reference-kind`,
        title: "Reference kind",
        tone: "default",
        body: { kind: "metadata", items: [referenceKind] },
        provenance,
      });
    }
    return {
      memberId: item.memberId,
      memberLabel: requiredText(member.bookLabel, `${path}.memberLabel`),
      scriptureGroups: anchorGroups(item.anchors, member, stepId, provenance, `${path}.anchors`),
      detailSections: sections,
      provenance,
    };
  });
}

function noteDisclosure(
  notes: readonly ReviewedThemeNote[],
  ownerId: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainDisclosurePresentation | null {
  const content = notes
    .slice()
    .sort((left, right) => left.displayOrder - right.displayOrder || compareText(left.noteId, right.noteId))
    .map((note) => {
      const title = nonEmpty(note.title);
      const body = nonEmpty(note.content);
      if (title && body) return `${title}: ${body}`;
      return title ?? body;
    });
  return makeDisclosure(
    `${ownerId}:notes`,
    "Research notes",
    content,
    provenance,
  );
}

function mapStep(
  step: ReviewedThemeStep,
  members: ReadonlyMap<string, ReviewedThemeMember>,
  chapterId: string,
  provenance: ThemeChainFieldProvenance,
): ThemeChainStepPresentation {
  const stepId = requiredText(step.themeStepId, `$.chapters.${chapterId}.steps[${step.displayOrder}].themeStepId`);
  if (!Number.isSafeInteger(step.displayOrder) || step.displayOrder < 1) {
    identityConflict("Step display order must be a positive stable order.", `$.chapters.${chapterId}.steps.${stepId}.displayOrder`);
  }
  const assessment: ThemeChainStepAssessmentPresentation = {
    evidenceStrength: {
      label: "Evidence Strength",
      value: step.evidenceStrength,
    },
    supportAssessment: {
      label: "Support Assessment",
      value: step.supportAssessment,
    },
  };
  const sections: ThemeChainDetailSectionPresentation[] = [];
  const correspondence = makeSection(`${stepId}:correspondence`, "Correspondence", "default", [step.correspondence], provenance);
  if (correspondence) sections.push(correspondence);
  const anomaly = makeSection(
    `${stepId}:anomaly`,
    step.rowType === "COUNTEREVIDENCE" || step.rowType === "LIMITATION" ? "Counterevidence or limitation" : "Anomaly",
    step.rowType === "COUNTEREVIDENCE" || step.rowType === "LIMITATION" ? "warning" : "default",
    [step.anomaly],
    provenance,
  );
  if (anomaly) sections.push(anomaly);
  const interpretation = makeSection(`${stepId}:interpretation`, "Interpretation", "default", [step.interpretation], provenance);
  if (interpretation) sections.push(interpretation);
  return {
    id: stepId,
    number: step.stepNo,
    title: requiredText(step.focus, `$.chapters.${chapterId}.steps.${stepId}.focus`),
    typeLabel: nonEmpty(step.rowType),
    badges: [],
    assessment,
    metadata: [],
    scriptureGroups: [],
    detailSections: sections,
    disclosures: [],
    memberProjections: mapStepMemberContent(step.memberContent, members, stepId, provenance),
    branches: [],
    comparison: null,
    provenance,
  };
}

function mapTransition(
  transition: ReviewedThemeTransition,
  chaptersById: ReadonlyMap<string, ReviewedChapterThemeSummary>,
  provenance: ThemeChainFieldProvenance,
): ThemeChainTransitionPresentation {
  const from = chaptersById.get(transition.fromChapterThemeId);
  const to = chaptersById.get(transition.toChapterThemeId);
  if (!from || !to ||
      from.sequenceNo !== transition.fromSequenceNo ||
      to.sequenceNo !== transition.toSequenceNo) {
    identityConflict("Transition endpoints do not match authoritative chapter identities.", `$.transitions.${transition.transitionId}`);
  }
  return {
    id: requiredText(transition.transitionId, "$.transitions.transitionId"),
    fromLabel: requiredText(from.themeShortLabel, `$.chapters.${from.chapterThemeId}.themeShortLabel`),
    toLabel: requiredText(to.themeShortLabel, `$.chapters.${to.chapterThemeId}.themeShortLabel`),
    label: requiredText(transition.transitionLabel, `$.transitions.${transition.transitionId}.transitionLabel`),
    explanation: nonEmpty(transition.explanation),
    strengthLabel: nonEmpty(transition.strengthLabel),
    provenance,
  };
}

function mergeNotes(
  overviewNotes: readonly ReviewedThemeNote[],
  detailNotes: readonly ReviewedThemeNote[],
): readonly ReviewedThemeNote[] {
  const byId = new Map<string, ReviewedThemeNote>();
  [...overviewNotes, ...detailNotes].forEach((note) => {
    const existing = byId.get(note.noteId);
    if (existing && JSON.stringify(existing) !== JSON.stringify(note)) {
      revisionConflict("A Note identity has conflicting values in the same Revision.", `$.notes.${note.noteId}`);
    }
    byId.set(note.noteId, note);
  });
  return [...byId.values()].sort(
    (left, right) => left.displayOrder - right.displayOrder || compareText(left.noteId, right.noteId),
  );
}

export function createReviewedThemeChainPresentation(
  input: ReviewedThemeChainPresentationInput,
  options: ReviewedPresentationOptions = {},
): ThemeChainPresentationModel {
  const overview = input.overview;
  const datasetId = requiredText(overview.dataset.datasetId, "$.dataset.datasetId");
  const revision = overview.dataset.currentRevision;
  const revisionId = requiredText(revision.revisionId, "$.dataset.currentRevision.revisionId");
  if (requiredText(input.chapterDetailsRevisionId, "$.chapterDetailsRevisionId") !== revisionId) {
    revisionConflict("Chapter details were read for a different Reviewed Revision.", "$.chapterDetailsRevisionId");
  }
  if (revision.publicationStatus !== "PUBLISHED") {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_SOURCE_UNSUPPORTED",
      "Only a published Reviewed Revision can be presented.",
      "$.dataset.currentRevision.publicationStatus",
    );
  }
  const provenance = makeProvenance("REVIEWED", datasetId, revisionId, datasetId);
  const members = uniqueBy(overview.members, (member) => member.memberId, "$.members");
  const chaptersById = uniqueBy(overview.chapters, (chapter) => chapter.chapterThemeId, "$.chapters");
  uniqueBy(overview.chapters, (chapter) => String(chapter.sequenceNo), "$.chapters.sequenceNo");
  const detailById = uniqueBy(input.chapters, (chapter) => chapter.chapterThemeId, "$.chapterDetails");
  const detailBySequence = uniqueBy(input.chapters, (chapter) => String(chapter.sequenceNo), "$.chapterDetails.sequenceNo");

  input.chapters.forEach((detail) => {
    const summary = chaptersById.get(detail.chapterThemeId);
    if (!summary || !chapterSummaryMatches(summary, detail)) {
      revisionConflict("Chapter detail does not match the selected Dataset Revision.", `$.chapterDetails.${detail.chapterThemeId}`);
    }
  });

  const visibleSequences = options.visibleSequenceNos
    ? new Set(options.visibleSequenceNos)
    : null;
  uniqueBy(overview.transitions, (transition) => transition.transitionId, "$.transitions");
  const transitions = overview.transitions.map((transition) => mapTransition(transition, chaptersById, provenance));
  const transitionById = new Map(overview.transitions.map((transition) => [transition.transitionId, transition]));

  const notes = mergeNotes(input.notes ?? [], input.chapters.flatMap((chapter) => chapter.notes));
  const notesByChapter = new Map<string, ReviewedThemeNote[]>();
  notes.forEach((note) => {
    if (note.chapterThemeId === null) return;
    if (!chaptersById.has(note.chapterThemeId)) {
      identityConflict("Note references an unknown Chapter Theme.", `$.notes.${note.noteId}.chapterThemeId`);
    }
    const existing = notesByChapter.get(note.chapterThemeId) ?? [];
    existing.push(note);
    notesByChapter.set(note.chapterThemeId, existing);
  });
  const datasetNotes = notes.filter((note) => note.chapterThemeId === null);

  const navigationItems: ThemeChainNavigationPresentation[] = overview.chapters
    .slice()
    .sort((left, right) => left.sequenceNo - right.sequenceNo)
    .filter((chapter) => !visibleSequences || visibleSequences.has(chapter.sequenceNo))
    .map((chapter) => {
      const detail = detailById.get(chapter.chapterThemeId);
      const chapterProjections = mapChapterMemberContent(chapter.memberContent, members, chapter.chapterThemeId, provenance);
      const sections: ThemeChainDetailSectionPresentation[] = [];
      const questionValues = [...new Set([nonEmpty(chapter.commonQuestion), nonEmpty(chapter.compactQuestion)].filter(
        (value): value is string => value !== null,
      ))];
      const question = makeSection(
        `${chapter.chapterThemeId}:question`,
        "Research question",
        "default",
        questionValues,
        provenance,
      );
      if (question) sections.push(question);
      const confidence = makeSection(
        `${chapter.chapterThemeId}:research-confidence`,
        "Research confidence",
        "default",
        [chapter.researchConfidence],
        provenance,
      );
      if (confidence) sections.push(confidence);
      const counterevidence = makeSection(
        `${chapter.chapterThemeId}:boundary-counterevidence`,
        "Boundary counterevidence",
        "warning",
        [chapter.boundaryCounterevidence],
        provenance,
      );
      if (counterevidence) sections.push(counterevidence);

      const chapterNotes = notesByChapter.get(chapter.chapterThemeId) ?? [];
      const notesSection = noteDisclosure(chapterNotes, chapter.chapterThemeId, provenance);
      const disclosures = notesSection ? [notesSection] : [];
      const incomingTransitions = transitions.filter((transition) => {
        const source = transitionById.get(transition.id);
        return source?.toChapterThemeId === chapter.chapterThemeId;
      });
      const outgoingTransitions = transitions.filter((transition) => {
        const source = transitionById.get(transition.id);
        return source?.fromChapterThemeId === chapter.chapterThemeId;
      });
      const stepOrders = new Set<number>();
      const steps = (detail?.steps ?? [])
        .slice()
        .sort((left, right) => left.displayOrder - right.displayOrder)
        .map((step) => {
          if (stepOrders.has(step.displayOrder)) {
            identityConflict("Step display order must be unique within its Chapter.", `$.chapterDetails.${chapter.chapterThemeId}.steps.${step.themeStepId}.displayOrder`);
          }
          stepOrders.add(step.displayOrder);
          return mapStep(step, members, chapter.chapterThemeId, provenance);
        });
      const sourceOrder = chapter.sequenceNo;
      if (!Number.isSafeInteger(sourceOrder) || sourceOrder < 1) {
        identityConflict("Chapter sequence must be a positive stable order.", `$.chapters.${chapter.chapterThemeId}.sequenceNo`);
      }
      if (detail && detailBySequence.get(String(chapter.sequenceNo)) !== detail) {
        identityConflict("Chapter sequence resolves to conflicting details.", `$.chapterDetails.${chapter.chapterThemeId}.sequenceNo`);
      }
      return {
        id: chapter.chapterThemeId,
        order: sourceOrder,
        title: requiredText(chapter.themeName, `$.chapters.${chapter.chapterThemeId}.themeName`),
        subtitle: nonEmpty(chapter.themeShortLabel),
        badges: [{
          id: `${chapter.chapterThemeId}:research-status`,
          label: chapter.researchStatus,
          tone: "neutral",
          provenance,
        }],
        metadata: [],
        detailSections: sections,
        disclosures,
        incomingTransitions,
        outgoingTransitions,
        branches: [],
        comparisons: [],
        memberProjections: chapterProjections,
        steps,
        provenance,
      };
    });

  const rootDisclosure = noteDisclosure(datasetNotes, datasetId, provenance);
  const sourceDetails = makeDisclosure(
    `${datasetId}:revision-provenance`,
    "Source and Revision provenance",
    [
      `Dataset: ${datasetId}`,
      `Revision: ${revisionId}`,
      `Source provider: ${revision.sourceProvider}`,
      `Importer version: ${revision.importerVersion}`,
      `Source lock status: ${revision.sourceLockStatus}`,
      `Revision content hash: ${revision.contentHash}`,
    ],
    provenance,
  );
  const nativeDisclosures = options.extraDisclosures ?? [];
  const disclosures = [
    ...(rootDisclosure ? [rootDisclosure] : []),
    ...(sourceDetails ? [sourceDetails] : []),
    ...nativeDisclosures,
  ];
  const sourceKind = options.nativeSource?.sourceKind ?? "REVIEWED_THEME_CHAIN";
  const sourceId = options.nativeSource?.sourceId ?? datasetId;
  const sourceRevisionId = options.nativeSource?.revisionId ?? revisionId;
  const entryContext = options.entryContext ?? {
    kind: "REVIEWED_THEME_CHAIN" as const,
    datasetId,
  };
  const presentationKey = [
    sourceKind,
    encodeURIComponent(sourceId),
    encodeURIComponent(sourceRevisionId ?? "unversioned"),
    entryContext.kind,
    entryContext.kind === "NATIVE_CHAPTER_PAIR"
      ? encodeURIComponent(entryContext.pairId)
      : entryContext.kind === "NATIVE_FORMULA"
        ? encodeURIComponent(entryContext.projectId)
        : encodeURIComponent(entryContext.datasetId),
  ].join(":");
  const summaryMetadata: ThemeChainMetadataPresentation[] = [
    makeMetadata(`${datasetId}:dataset-code`, "Dataset code", overview.dataset.datasetCode, provenance),
    makeMetadata(`${revisionId}:revision-number`, "Revision", String(revision.revisionNumber), provenance),
    makeMetadata(`${revisionId}:source-provider`, "Source provider", revision.sourceProvider, provenance),
  ].filter((item): item is ThemeChainMetadataPresentation => item !== null);
  if (options.nativeSource) {
    summaryMetadata.push({
      id: `${sourceId}:native-entry`,
      label: "Native Formula entry",
      value: `${options.nativeSource.formulaId} · ${options.nativeSource.projectId}`,
      provenance: options.nativeSource.provenance,
    });
  }

  return validateThemeChainPresentation({
    version: 1,
    identity: {
      presentationKey,
      sourceId,
      revisionId: sourceRevisionId,
      datasetId,
    },
    sourceKind,
    entryContext,
    summary: {
      title: requiredText(overview.dataset.title, "$.dataset.title"),
      subtitle: null,
      sourceLabel: "Reviewed Theme Chain",
      revisionLabel: `Revision ${revision.revisionNumber}`,
      badges: [],
      metadata: summaryMetadata,
      provenance,
    },
    navigationItems,
    disclosures,
    ...(input.researchCandidates ? { researchCandidates: input.researchCandidates } : {}),
  });
}

export function assertReviewedChapterBelongsToOverview(
  overview: ReviewedThemeChainOverview,
  chapter: ReviewedChapterThemeDetail,
): void {
  const summary = overview.chapters.find((item) => item.chapterThemeId === chapter.chapterThemeId);
  if (!summary || !chapterSummaryMatches(summary, chapter)) {
    revisionConflict("Chapter detail does not match its Reviewed overview.", `$.chapters.${chapter.chapterThemeId}`);
  }
}
