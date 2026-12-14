import type {
  FormulaChapterPairDetail,
} from "../formulaThemeChain/FormulaChapterPairCapability.js";
import {
  findReviewedThemeDatasetIdForFormula,
} from "../formulaThemeChain/formulaReviewedThemeChainRegistry.js";
import type {
  PublishedThemeChainRevision,
  ScriptureReference,
  ThemeChainBranch,
  ThemeChainDetail,
  ThemeChainNode,
  ThemeChainProject,
  ThemeFormula,
} from "../../core/formulaThemeChain/FormulaThemeChainTypes.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeNote,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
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
import {
  assertReviewedChapterBelongsToOverview,
  createReviewedThemeChainPresentation,
  type ReviewedThemeChainPresentationInput,
} from "./reviewedThemeChainMapping.js";
import { validateThemeChainPresentation } from "./validateThemeChainPresentation.js";
import type {
  ThemeChainBadgePresentation,
  ThemeChainBranchKind,
  ThemeChainBranchPresentation,
  ThemeChainComparisonPresentation,
  ThemeChainDetailSectionPresentation,
  ThemeChainFieldProvenance,
  ThemeChainNavigationPresentation,
  ThemeChainPresentationModel,
  ThemeChainScriptureGroupPresentation,
  ThemeChainSourceKind,
  ThemeChainStepPresentation,
} from "./ThemeChainPresentationModel.js";

export interface NativeReviewedThemeChainBinding extends ReviewedThemeChainPresentationInput {
  readonly expectedDatasetId: string;
  readonly expectedRevisionId: string;
}

export type NativeThemeChainReadModel =
  | {
      readonly kind: "formula";
      readonly formula: ThemeFormula;
      readonly project: ThemeChainProject;
      readonly revision: PublishedThemeChainRevision | null;
      readonly reviewedBinding?: NativeReviewedThemeChainBinding;
    }
  | {
      readonly kind: "chapter-pair";
      readonly detail: FormulaChapterPairDetail;
      readonly expectedDatasetId: string;
      readonly expectedRevisionId: string;
      readonly chapterDetailRevisionId: string;
      readonly expectedChapterThemeId: string;
      readonly overview: ReviewedThemeChainOverview;
      readonly datasetNotes?: readonly ReviewedThemeNote[];
    };

function mappingFailure(message: string, path: string): never {
  throw new ThemeChainPresentationError(
    "THEME_CHAIN_PRESENTATION_MAPPING_FAILED",
    message,
    path,
  );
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

function sourceUnsupported(message: string, path: string): never {
  throw new ThemeChainPresentationError(
    "THEME_CHAIN_SOURCE_UNSUPPORTED",
    message,
    path,
  );
}

function nonEmpty(value: string | null | undefined): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null;
}

function ensureUnique<T>(
  values: readonly T[],
  getId: (value: T) => string,
  path: string,
): Map<string, T> {
  const result = new Map<string, T>();
  values.forEach((value, index) => {
    const id = requiredText(getId(value), `${path}[${index}].id`);
    if (result.has(id)) identityConflict("Duplicate source identity.", `${path}[${index}]`);
    result.set(id, value);
  });
  return result;
}

function scriptureRange(
  reference: ScriptureReference,
  id: string,
  path: string,
): ScriptureRangeInput {
  const location = bookChapterToAbsoluteChapter(reference.bookNumber, reference.chapterNumber);
  if (!location.valid || location.value !== reference.absoluteChapterNumber) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
      "Native Scripture coordinates do not match the canonical Chapter.",
      path,
    );
  }
  const book = CANONICAL_BOOKS.find((candidate) => candidate.bookNumber === reference.bookNumber);
  if (!book) {
    throw new ThemeChainPresentationError(
      "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
      "Native Scripture Book identity is not canonical.",
      path,
    );
  }
  return {
    id,
    workCode: reference.workCode,
    bookCode: book.osisId,
    startChapter: reference.chapterNumber,
    endChapter: reference.chapterNumber,
    startVerse: reference.wholeChapter ? null : reference.verseStart,
    endVerse: reference.wholeChapter ? null : reference.verseEnd,
    sourceReference: reference.wholeChapter
      ? `${reference.bookNumber}.${reference.chapterNumber}`
      : `${reference.bookNumber}.${reference.chapterNumber}:${reference.verseStart}-${reference.verseEnd}`,
    wholeChapter: reference.wholeChapter === true,
  };
}

function nativeScriptureGroups(
  references: readonly ScriptureReference[],
  ownerId: string,
  provenance: ThemeChainFieldProvenance,
  path: string,
): readonly ThemeChainScriptureGroupPresentation[] {
  return references.map((reference, index) => {
    const range = scriptureRange(reference, `${ownerId}:reference-${index + 1}`, `${path}[${index}]`);
    const group = makeScriptureGroup(
      `${ownerId}:scripture-${index + 1}`,
      `Reference ${index + 1}`,
      [range],
      provenance,
    );
    if (!group) mappingFailure("A Native Scripture reference produced no passage.", `${path}[${index}]`);
    return group;
  });
}

function nodeHasResearchContent(node: ThemeChainNode): boolean {
  return node.explanation.trim().length > 0 ||
    node.references.length > 0 ||
    node.relationToPrevious !== null;
}

function mapNativeNode(
  node: ThemeChainNode,
  provenance: ThemeChainFieldProvenance,
  branches: readonly ThemeChainBranchPresentation[],
): ThemeChainStepPresentation {
  const id = requiredText(node.id, "$.revision.detail.nodes.id");
  if (!Number.isSafeInteger(node.order) || node.order < 1) {
    identityConflict("Node order must be a positive stable order.", `$.revision.detail.nodes.${id}.order`);
  }
  const sections: ThemeChainDetailSectionPresentation[] = [];
  const explanation = makeSection(`${id}:explanation`, "Explanation", "default", [node.explanation], provenance);
  if (explanation) sections.push(explanation);
  const badges: ThemeChainBadgePresentation[] = [{
    id: `${id}:evidence-status`,
    label: node.evidenceStatus,
    tone: "neutral",
    provenance,
  }];
  return {
    id,
    number: node.order,
    title: requiredText(node.title, `$.revision.detail.nodes.${id}.title`),
    typeLabel: nonEmpty(node.relationToPrevious),
    badges,
    metadata: [],
    scriptureGroups: nativeScriptureGroups(node.references, id, provenance, `$.revision.detail.nodes.${id}.references`),
    detailSections: sections,
    disclosures: [],
    memberProjections: [],
    branches,
    comparison: null,
    provenance,
  };
}

function branchKind(kind: ThemeChainBranch["kind"], path: string): ThemeChainBranchKind {
  switch (kind as string) {
    case "branch":
    case "bridge":
    case "counterevidence":
    case "foreshadowing":
    case "mirror":
      return kind as ThemeChainBranchKind;
    default:
      throw new ThemeChainPresentationError(
        "THEME_CHAIN_BRANCH_KIND_UNSUPPORTED",
        "The production Branch kind is not supported by this Presentation version.",
        path,
      );
  }
}

function mapNativeBranch(
  branch: ThemeChainBranch,
  order: number,
  nodesById: ReadonlyMap<string, ThemeChainNode>,
  provenance: ThemeChainFieldProvenance,
): ThemeChainBranchPresentation {
  const id = requiredText(branch.id, "$.revision.detail.branches.id");
  const kind = branchKind(branch.kind, `$.revision.detail.branches.${id}.kind`);
  const parent = nodesById.get(branch.parentNodeId);
  if (!parent || !nodeHasResearchContent(parent)) {
    mappingFailure(
      "A Branch parent does not map to a selectable Native Step.",
      `$.revision.detail.branches.${id}.parentNodeId`,
    );
  }
  if (branch.targetNodeId !== null && !nodesById.has(branch.targetNodeId)) {
    identityConflict("Branch target does not resolve to a source Node ID.", `$.revision.detail.branches.${id}.targetNodeId`);
  }
  const detailSections: ThemeChainDetailSectionPresentation[] = [];
  const attachment = makeSection(
    `${id}:attachment-note`,
    "Attachment note",
    branch.kind === "counterevidence" ? "warning" : "default",
    [branch.attachmentNote],
    provenance,
  );
  if (attachment) detailSections.push(attachment);
  return {
    id,
    kind,
    order,
    title: requiredText(branch.title, `$.revision.detail.branches.${id}.title`),
    summary: nonEmpty(branch.observation),
    targetNavigationItemId: null,
    targetStepId: branch.targetNodeId,
    scriptureGroups: nativeScriptureGroups(
      branch.references,
      id,
      provenance,
      `$.revision.detail.branches.${id}.references`,
    ),
    detailSections,
    provenance,
  };
}

function mapNativeComparison(
  comparison: ThemeChainDetail["comparisons"][number],
  provenance: ThemeChainFieldProvenance,
): ThemeChainComparisonPresentation {
  const id = requiredText(comparison.id, "$.revision.detail.comparisons.id");
  const leftReferences = nativeScriptureGroups(
    comparison.left.references,
    `${id}:left`,
    provenance,
    `$.revision.detail.comparisons.${id}.left.references`,
  );
  const rightReferences = nativeScriptureGroups(
    comparison.right.references,
    `${id}:right`,
    provenance,
    `$.revision.detail.comparisons.${id}.right.references`,
  );
  const detail = comparison.detail;
  return {
    id,
    subjectId: comparison.subject.kind === "node" ? comparison.subject.nodeId : comparison.subject.branchId,
    kind: "native-parallel",
    groups: [
      ...leftReferences.map((group) => ({ ...group, label: comparison.left.label })),
      ...rightReferences.map((group) => ({ ...group, label: comparison.right.label })),
    ],
    structuredDetail: {
      sharedQuestion: detail.sharedQuestion,
      leftSubject: detail.leftSubject,
      rightSubject: detail.rightSubject,
      leftAction: detail.leftAction,
      rightAction: detail.rightAction,
      leftObject: detail.leftObject,
      rightObject: detail.rightObject,
      leftStateChange: detail.leftStateChange,
      rightStateChange: detail.rightStateChange,
      leftGodRelationshipChange: detail.leftGodRelationshipChange,
      rightGodRelationshipChange: detail.rightGodRelationshipChange,
      relationshipLabel: comparison.detail.relationship,
      assessmentLabel: comparison.assessment,
      conclusion: detail.conclusion,
    },
    notes: [],
    provenance,
  };
}

function buildNativeNavigation(
  detail: ThemeChainDetail,
  provenance: ThemeChainFieldProvenance,
): ThemeChainNavigationPresentation {
  const nodesById = ensureUnique(detail.nodes, (node) => node.id, "$.revision.detail.nodes");
  const nodeOrders = new Set<number>();
  const orderedNodes = detail.nodes.slice().sort((left, right) => left.order - right.order);
  orderedNodes.forEach((node) => {
    if (!Number.isSafeInteger(node.order) || node.order < 1 || nodeOrders.has(node.order)) {
      identityConflict("Native Node order must be unique and positive.", `$.revision.detail.nodes.${node.id}.order`);
    }
    nodeOrders.add(node.order);
  });
  const branchIds = new Set<string>();
  const branchesByParent = new Map<string, ThemeChainBranchPresentation[]>();
  detail.branches.forEach((branch, index) => {
    if (branchIds.has(branch.id)) identityConflict("Duplicate Branch identity.", `$.revision.detail.branches[${index}].id`);
    branchIds.add(branch.id);
    const mapped = mapNativeBranch(branch, index + 1, nodesById, provenance);
    const parentBranches = branchesByParent.get(branch.parentNodeId) ?? [];
    parentBranches.push(mapped);
    branchesByParent.set(branch.parentNodeId, parentBranches);
  });
  const eligibleNodes = orderedNodes.filter(node =>
    requiredText(node.id, "$.revision.detail.nodes.id").length > 0 && nodeHasResearchContent(node),
  );
  const steps = eligibleNodes.map((node) =>
    mapNativeNode(node, provenance, branchesByParent.get(node.id) ?? []),
  );
  const comparisons = detail.comparisons.map((comparison) => {
    if (comparison.subject.kind === "node" && !nodesById.has(comparison.subject.nodeId)) {
      identityConflict("Comparison references an unknown Node ID.", `$.revision.detail.comparisons.${comparison.id}.subject`);
    }
    if (comparison.subject.kind === "branch" && !branchIds.has(comparison.subject.branchId)) {
      identityConflict("Comparison references an unknown Branch ID.", `$.revision.detail.comparisons.${comparison.id}.subject`);
    }
    return mapNativeComparison(comparison, provenance);
  });

  const sections: ThemeChainDetailSectionPresentation[] = [];
  const summary = makeSection(`${detail.projectId}:summary`, "Project summary", "default", [detail.summary], provenance);
  if (summary) sections.push(summary);
  return {
    id: detail.projectId,
    order: 1,
    title: requiredText(detail.title, "$.revision.detail.title"),
    subtitle: null,
    badges: [],
    metadata: [],
    detailSections: sections,
    disclosures: [],
    incomingTransitions: [],
    outgoingTransitions: [],
    branches: [],
    comparisons,
    memberProjections: [],
    steps,
    provenance,
  };
}

function presentationKey(
  sourceKind: ThemeChainSourceKind,
  sourceId: string,
  revisionId: string | null,
  contextId: string,
): string {
  return [
    sourceKind,
    encodeURIComponent(sourceId),
    encodeURIComponent(revisionId ?? "unversioned"),
    "NATIVE_FORMULA",
    encodeURIComponent(contextId),
  ].join(":");
}

function createNativeFormulaWithoutRevision(
  formula: ThemeFormula,
  project: ThemeChainProject,
): ThemeChainPresentationModel {
  const sourceId = requiredText(project.id, "$.project.id");
  const provenance = makeProvenance("NATIVE", sourceId, null, null);
  const metadata = [
    makeMetadata(`${formula.id}:expression`, "Formula", formula.expression, provenance),
    makeMetadata(`${project.id}:publication-status`, "Project status", project.publicationStatus, provenance),
  ].filter((item) => item !== null);
  const disclosure = makeDisclosure(
    `${project.id}:source-details`,
    "Native source provenance",
    [`Formula: ${formula.expression}`, `Project: ${project.title}`],
    provenance,
  );
  return validateThemeChainPresentation({
    version: 1,
    identity: {
      presentationKey: presentationKey("NATIVE_FORMULA", sourceId, null, project.id),
      sourceId,
      revisionId: null,
      datasetId: null,
    },
    sourceKind: "NATIVE_FORMULA",
    entryContext: {
      kind: "NATIVE_FORMULA",
      formulaId: formula.id,
      projectId: project.id,
    },
    summary: {
      title: requiredText(project.title, "$.project.title"),
      subtitle: nonEmpty(formula.expression),
      sourceLabel: "Native Formula",
      revisionLabel: "Revision not provided",
      badges: [],
      metadata,
      provenance,
    },
    navigationItems: [],
    disclosures: disclosure ? [disclosure] : [],
  });
}

function verifyFormulaAndRevision(
  formula: ThemeFormula,
  project: ThemeChainProject,
  revision: PublishedThemeChainRevision | null,
): void {
  if (project.formulaId !== formula.id) {
    identityConflict("Project Formula identity does not match.", "$.project.formulaId");
  }
  if (project.sourceKind && revision?.sourceKind && project.sourceKind !== revision.sourceKind) {
    revisionConflict("Project and Revision source kinds conflict.", "$.revision.sourceKind");
  }
  if (project.currentRevisionId === null) {
    if (revision !== null) revisionConflict("A Revision was supplied for a Project with no current Revision.", "$.revision");
    return;
  }
  if (!revision) revisionConflict("The current Revision is missing.", "$.revision");
  if (project.currentRevisionId !== revision.id || revision.projectId !== project.id) {
    revisionConflict("Revision identity does not match the Project.", "$.revision.id");
  }
  if (revision.detail.projectId !== project.id) {
    identityConflict("Revision detail belongs to another Project.", "$.revision.detail.projectId");
  }
  if (!Number.isSafeInteger(revision.revisionNumber) || revision.revisionNumber < 1) {
    revisionConflict("Revision number must be positive.", "$.revision.revisionNumber");
  }
}

function reviewInput(
  binding: NativeReviewedThemeChainBinding,
): ReviewedThemeChainPresentationInput {
  return {
    overview: binding.overview,
    chapterDetailsRevisionId: binding.chapterDetailsRevisionId,
    chapters: binding.chapters,
    notes: binding.notes,
  };
}

function wrapBoundReview(
  input: Extract<NativeThemeChainReadModel, { readonly kind: "formula" }>,
  binding: NativeReviewedThemeChainBinding,
  sourceKind: ThemeChainSourceKind,
): ThemeChainPresentationModel {
  const { formula, project, revision } = input;
  if (!revision) revisionConflict("A Reviewed binding cannot exist without a current Native Revision.", "$.reviewedBinding");
  const expectedDatasetId = requiredText(binding.expectedDatasetId, "$.reviewedBinding.expectedDatasetId");
  const expectedRevisionId = requiredText(binding.expectedRevisionId, "$.reviewedBinding.expectedRevisionId");
  const actual = binding.overview.dataset;
  if (actual.datasetId !== expectedDatasetId) {
    identityConflict("Reviewed Dataset does not match the registered binding.", "$.reviewedBinding.overview.dataset.datasetId");
  }
  if (actual.currentRevision.revisionId !== expectedRevisionId) {
    revisionConflict("Reviewed data is not the expected current Revision.", "$.reviewedBinding.overview.dataset.currentRevision.revisionId");
  }
  if (sourceKind === "REVIEWED_THEME_CHAIN" && revision.id !== expectedRevisionId) {
    revisionConflict("The Revision-level Reviewed identity does not match the resolved binding.", "$.revision.id");
  }
  if (revision.reviewedThemeDatasetId && revision.reviewedThemeDatasetId !== expectedDatasetId) {
    identityConflict("Native Revision names a different Reviewed Dataset.", "$.revision.reviewedThemeDatasetId");
  }
  const registeredDatasetId = findReviewedThemeDatasetIdForFormula(formula.expression);
  if (registeredDatasetId && registeredDatasetId !== expectedDatasetId) {
    identityConflict("Reviewed Dataset does not match the Formula registry.", "$.reviewedBinding.expectedDatasetId");
  }
  const claimedDatasetId = revision.reviewedThemeDatasetId ?? registeredDatasetId;
  if (!claimedDatasetId || claimedDatasetId !== expectedDatasetId) {
    sourceUnsupported("The Reviewed binding is not established by a source identity.", "$.reviewedBinding");
  }

  const embeddedNodes = revision.detail.nodes.filter((node) => node.reviewedThemeChain !== undefined);
  const detailsBySequence = new Map(binding.chapters.map((chapter) => [chapter.sequenceNo, chapter]));
  for (const [index, node] of embeddedNodes.entries()) {
    const embedded = node.reviewedThemeChain!;
    const detail = detailsBySequence.get(embedded.sequenceNo);
    if (!detail) {
      revisionConflict("Embedded Reviewed content has no matching loaded Chapter.", `$.revision.detail.nodes[${index}].reviewedThemeChain`);
    }
    const embeddedMembers = embedded.memberContent.map((member) => ({
      memberId: member.memberId,
      chapterMemberId: member.chapterMemberId,
      chapterNumber: member.chapterNumber,
      summary: member.summary,
      actionChain: member.actionChain,
    }));
    const currentMembers = detail.memberContent.map((member) => ({
      memberId: member.memberId,
      chapterMemberId: member.chapterMemberId,
      chapterNumber: member.chapterNumber,
      summary: member.summary,
      actionChain: member.actionChain,
    }));
    const embeddedSteps = embedded.steps.map((step) => ({
      themeStepId: step.themeStepId,
      rowType: step.rowType,
      focus: step.focus,
      correspondence: step.correspondence,
      evidenceStrength: step.evidenceStrength,
      supportAssessment: step.supportAssessment,
      anomaly: step.anomaly,
      interpretation: step.interpretation,
    }));
    const currentSteps = detail.steps.map((step) => ({
      themeStepId: step.themeStepId,
      rowType: step.rowType,
      focus: step.focus,
      correspondence: step.correspondence,
      evidenceStrength: step.evidenceStrength,
      supportAssessment: step.supportAssessment,
      anomaly: step.anomaly,
      interpretation: step.interpretation,
    }));
    const embeddedNotes = embedded.notes.map((note) => ({
      noteType: note.noteType,
      title: note.title,
      content: note.content,
    }));
    const currentNotes = detail.notes.map((note) => ({
      noteType: note.noteType,
      title: note.title,
      content: note.content,
    }));
    if (embedded.researchStatus !== detail.researchStatus ||
        embedded.researchConfidence !== detail.researchConfidence ||
        embedded.boundaryCounterevidence !== detail.boundaryCounterevidence ||
        JSON.stringify(embeddedMembers) !== JSON.stringify(currentMembers) ||
        JSON.stringify(embeddedSteps) !== JSON.stringify(currentSteps) ||
        JSON.stringify(embeddedNotes) !== JSON.stringify(currentNotes)) {
      revisionConflict("Embedded Reviewed content conflicts with the bound Revision.", `$.revision.detail.nodes[${index}].reviewedThemeChain`);
    }
  }

  const nativeProvenance = makeProvenance("NATIVE", project.id, revision.id, null);
  const identitySourceId = sourceKind === "REVIEWED_THEME_CHAIN" ? expectedDatasetId : project.id;
  const identityRevisionId = sourceKind === "REVIEWED_THEME_CHAIN"
    ? expectedRevisionId
    : revision.id;
  return createReviewedThemeChainPresentation(reviewInput(binding), {
    entryContext: {
      kind: "NATIVE_FORMULA",
      formulaId: formula.id,
      projectId: project.id,
    },
    nativeSource: {
      sourceKind,
      sourceId: identitySourceId,
      revisionId: identityRevisionId,
      formulaId: formula.id,
      projectId: project.id,
      provenance: nativeProvenance,
    },
  });
}

function validatePairCoordinates(
  pair: FormulaChapterPairDetail["evaluation"],
): void {
  for (const [side, location] of [["left", pair.left], ["right", pair.right]] as const) {
    const absolute = bookChapterToAbsoluteChapter(location.bookNumber, location.chapterNumber);
    if (!absolute.valid || absolute.value !== location.absoluteChapterNumber || !location.workCode.trim()) {
      throw new ThemeChainPresentationError(
        "THEME_CHAIN_SCRIPTURE_RANGE_INVALID",
        "Chapter Pair coordinates do not match the canonical Scripture identity.",
        `$.detail.evaluation.${side}`,
      );
    }
  }
}

function presentNativeChapterPair(
  input: Extract<NativeThemeChainReadModel, { readonly kind: "chapter-pair" }>,
): ThemeChainPresentationModel {
  const { evaluation, chapterDetail } = input.detail;
  const expectedDatasetId = requiredText(input.expectedDatasetId, "$.expectedDatasetId");
  const expectedRevisionId = requiredText(input.expectedRevisionId, "$.expectedRevisionId");
  if (input.chapterDetailRevisionId !== expectedRevisionId) {
    revisionConflict("Chapter details were read for a stale Reviewed Revision.", "$.chapterDetailRevisionId");
  }
  if (chapterDetail.chapterThemeId !== requiredText(input.expectedChapterThemeId, "$.expectedChapterThemeId")) {
    identityConflict("Chapter detail does not match the selected Chapter Theme.", "$.detail.chapterDetail.chapterThemeId");
  }
  if (evaluation.sourceThemeChainRevisionId !== expectedRevisionId) {
    revisionConflict("Chapter Pair source Revision does not match the expected binding.", "$.detail.evaluation.sourceThemeChainRevisionId");
  }
  if (input.overview.dataset.datasetId !== expectedDatasetId) {
    identityConflict("Chapter Pair Dataset does not match the expected binding.", "$.overview.dataset.datasetId");
  }
  if (input.overview.dataset.currentRevision.revisionId !== expectedRevisionId) {
    revisionConflict("Chapter Pair Reviewed Revision is stale.", "$.overview.dataset.currentRevision.revisionId");
  }
  validatePairCoordinates(evaluation);
  assertReviewedChapterBelongsToOverview(input.overview, chapterDetail);
  const provenance = makeProvenance("NATIVE", evaluation.id, null, null);
  const pairContext = makeDisclosure(
    `${evaluation.id}:chapter-pair-context`,
    "Native Chapter Pair entry context",
    [
      `Formula: ${evaluation.formulaId}`,
      `Pair: ${evaluation.id}`,
      `Left: ${evaluation.left.workCode} ${evaluation.left.bookNumber}.${evaluation.left.chapterNumber}`,
      `Right: ${evaluation.right.workCode} ${evaluation.right.bookNumber}.${evaluation.right.chapterNumber}`,
      `Evaluation status: ${evaluation.evaluationStatus}`,
      evaluation.reviewProvenance,
    ],
    provenance,
  );
  return createReviewedThemeChainPresentation({
    overview: input.overview,
    chapterDetailsRevisionId: input.chapterDetailRevisionId,
    chapters: [chapterDetail],
    notes: input.datasetNotes,
  }, {
    entryContext: {
      kind: "NATIVE_CHAPTER_PAIR",
      formulaId: evaluation.formulaId,
      pairId: evaluation.id,
    },
    visibleSequenceNos: [chapterDetail.sequenceNo],
    extraDisclosures: pairContext ? [pairContext] : [],
  });
}

function presentNativeFormula(
  input: Extract<NativeThemeChainReadModel, { readonly kind: "formula" }>,
): ThemeChainPresentationModel {
  const { formula, project, revision } = input;
  const projectSourceKind: string | undefined = project.sourceKind;
  const revisionSourceKind: string | undefined = revision?.sourceKind;
  if (projectSourceKind === "FUTURE_THEME_CHAIN" ||
      revisionSourceKind === "FUTURE_THEME_CHAIN") {
    sourceUnsupported(
      "Future Theme Chain input is not supported by the Native adapter.",
      projectSourceKind === "FUTURE_THEME_CHAIN" ? "$.project.sourceKind" : "$.revision.sourceKind",
    );
  }
  verifyFormulaAndRevision(formula, project, revision);
  if (project.currentRevisionId === null && project.sourceKind === "REVIEWED_THEME_CHAIN") {
    sourceUnsupported("A Reviewed source cannot be identified without a current Revision.", "$.project.sourceKind");
  }
  if (project.sourceKind === "REVIEWED_THEME_CHAIN" && revision?.sourceKind === "NATIVE_FORMULA") {
    revisionConflict("Project and Revision source kinds conflict.", "$.revision.sourceKind");
  }
  if (project.currentRevisionId === null) {
    if (input.reviewedBinding || project.sourceKind === "REVIEWED_THEME_CHAIN" ||
        findReviewedThemeDatasetIdForFormula(formula.expression)) {
      revisionConflict("A Formula binding cannot resolve without a current Revision.", "$.reviewedBinding");
    }
    return createNativeFormulaWithoutRevision(formula, project);
  }
  const currentRevision = revision!;
  const sourceKind: ThemeChainSourceKind =
    currentRevision.sourceKind ?? project.sourceKind ?? "NATIVE_FORMULA";
  if (sourceKind !== "NATIVE_FORMULA" && sourceKind !== "REVIEWED_THEME_CHAIN") {
    sourceUnsupported("The Revision source kind is not supported.", "$.revision.sourceKind");
  }

  const registryDatasetId = findReviewedThemeDatasetIdForFormula(formula.expression);
  const claimedDatasetId = currentRevision.reviewedThemeDatasetId ?? registryDatasetId;
  const hasEmbeddedReviewed = currentRevision.detail.nodes.some((node) => node.reviewedThemeChain !== undefined);
  if (input.reviewedBinding) {
    return wrapBoundReview(input, input.reviewedBinding, sourceKind);
  }
  if (claimedDatasetId || sourceKind === "REVIEWED_THEME_CHAIN" || hasEmbeddedReviewed) {
    mappingFailure(
      "The Native entry claims Reviewed authority but no validated Dataset and Revision were supplied.",
      "$.reviewedBinding",
    );
  }

  const sourceId = requiredText(project.id, "$.project.id");
  const revisionId = requiredText(currentRevision.id, "$.revision.id");
  const provenance = makeProvenance("NATIVE", sourceId, revisionId, null);
  const navigationItem = buildNativeNavigation(currentRevision.detail, provenance);
  const metadata = [
    makeMetadata(`${formula.id}:expression`, "Formula", formula.expression, provenance),
    makeMetadata(`${project.id}:publication-status`, "Project status", project.publicationStatus, provenance),
    makeMetadata(`${revisionId}:revision-number`, "Revision", String(currentRevision.revisionNumber), provenance),
  ].filter((item) => item !== null);
  const sourceDisclosure = makeDisclosure(
    `${project.id}:source-details`,
    "Native source provenance",
    [
      `Formula: ${formula.expression}`,
      `Project: ${project.id}`,
      `Revision: ${revisionId}`,
      `Content hash: ${currentRevision.contentHash}`,
    ],
    provenance,
  );
  return validateThemeChainPresentation({
    version: 1,
    identity: {
      presentationKey: presentationKey("NATIVE_FORMULA", sourceId, revisionId, project.id),
      sourceId,
      revisionId,
      datasetId: null,
    },
    sourceKind: "NATIVE_FORMULA",
    entryContext: {
      kind: "NATIVE_FORMULA",
      formulaId: formula.id,
      projectId: project.id,
    },
    summary: {
      title: requiredText(project.title || formula.title, "$.project.title"),
      subtitle: nonEmpty(formula.expression),
      sourceLabel: "Native Formula",
      revisionLabel: `Revision ${currentRevision.revisionNumber}`,
      badges: [],
      metadata,
      provenance,
    },
    navigationItems: [navigationItem],
    disclosures: sourceDisclosure ? [sourceDisclosure] : [],
  });
}

export function presentNativeThemeChain(
  input: NativeThemeChainReadModel,
): ThemeChainPresentationModel {
  switch (input.kind) {
    case "formula":
      return presentNativeFormula(input);
    case "chapter-pair":
      return presentNativeChapterPair(input);
    default:
      return sourceUnsupported("Unsupported Native Theme Chain entry context.", "$.kind");
  }
}
