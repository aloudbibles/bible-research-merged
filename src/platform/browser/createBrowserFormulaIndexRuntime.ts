import {
  createFormulaIndexCapability,
  FormulaIndexInvalidDataError,
  FormulaIndexReadError,
  type FormulaIndexCapability,
  type FormulaIndexReader,
} from "../../application/formulaThemeChain/FormulaIndexCapability.js";
import {
  validateThemeFormula,
  type ThemeChainValidationIssue,
  type ThemeFormula,
  type ThemeChainProject,
  type PublishedThemeChainRevision,
  type ThemeChainProjectId,
  type ThemeFormulaId,
  type ThemeChainNode,
  type ThemeChainBranch,
  type ThemeChainParallelComparison,
  type ScriptureReference,
} from "../../core/formulaThemeChain/index.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import {
  formulaThemeChainAsset,
  type FormulaThemeChainAssetUrls,
} from "./formulaThemeChainAssets.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairCoverageSummary,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import { findReviewedThemeDatasetIdForFormula } from "../../application/formulaThemeChain/formulaReviewedThemeChainRegistry.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import { bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

const ASSET_ID = "brm-formula-discovery-register-v1";
const PAYLOAD_PATH = "brm-formula-index-v1.json";
const PAYLOAD_SHA256 =
  "148b88ee2ed3ebce7b1406943bd01d9ca884f26085bc6ba9cb7ffd9be3666de1";
const AUTHORED_EXPRESSIONS = Object.freeze([
  "1176-n",
  "1162-n",
  "1190-n",
  "1200-n",
  "n+447",
  "n-447",
  "n+644",
  "n+737",
]);

export interface BrowserFormulaIndexRuntime {
  readonly capability: FormulaIndexCapability;
  readonly chapterPairCapability: FormulaChapterPairCapability;
  readonly getState: () => "LOADING" | "READY" | "FAILED";
  dispose(): Promise<void>;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function invalidData(
  message: string,
  code = "formulaAsset.invalid",
  path = "asset",
): FormulaIndexInvalidDataError {
  return new FormulaIndexInvalidDataError(message, [
    Object.freeze({
      code,
      message,
      entityKind: "bundle",
      path,
    }),
  ]);
}

function validateManifest(value: unknown): asserts value is Record<string, unknown> {
  if (!isObject(value)) throw invalidData("Formula index manifest is invalid.", "manifest.root", "manifest");
  if (value.schemaVersion !== 1) throw invalidData("Formula index manifest schema is unsupported.", "manifest.schemaVersion", "manifest.schemaVersion");
  if (typeof value.assetId !== "string" || value.assetId.trim() === "") throw invalidData("Formula index manifest assetId is invalid.", "manifest.assetId", "manifest.assetId");
  if (value.assetId !== ASSET_ID) throw invalidData("Formula index manifest assetId is mismatched.", "manifest.assetIdMismatch", "manifest.assetId");
  if (value.payloadPath !== PAYLOAD_PATH) throw invalidData("Formula index manifest payloadPath is mismatched.", "manifest.payloadPath", "manifest.payloadPath");
  if (typeof value.payloadSha256 !== "string" || !/^[0-9a-f]{64}$/.test(value.payloadSha256)) throw invalidData("Formula index manifest payloadSha256 is invalid.", "manifest.payloadSha256", "manifest.payloadSha256");
  if (value.payloadSha256 !== PAYLOAD_SHA256) throw invalidData("Formula index manifest payload hash is mismatched.", "manifest.payloadSha256Mismatch", "manifest.payloadSha256");
  if (value.formulaCount !== 8) throw invalidData("Formula index manifest Formula count is mismatched.", "manifest.formulaCount", "manifest.formulaCount");
  if (value.projectCount !== 0) throw invalidData("Formula index manifest Project count is mismatched.", "manifest.projectCount", "manifest.projectCount");
  if (value.publishedRevisionCount !== 0) throw invalidData("Formula index manifest Revision count is mismatched.", "manifest.publishedRevisionCount", "manifest.publishedRevisionCount");
  if (value.reviewDecision !== "accepted-as-partial") throw invalidData("Formula index manifest reviewDecision is unsupported.", "manifest.reviewDecision", "manifest.reviewDecision");
}

const PAIR_ASSET_ID = "brm-n644-first-effective-chapter-pair-v1";
const PAIR_PAYLOAD_PATH = "brm-n644-chapter-pair-evaluation-v1.json";
const PAIR_PAYLOAD_SHA256 = "2ebafd495d562b064b98bd3cb3913bf9e98254ca9e2184928a985032c3d6155b";
const PAIR_REVISION_ID = "revision:mark-2kings-1-16:3";
const PAIR_DATASET_ID = "dataset:mark-2kings-1-16";

function synthesizeReviewedThemeProject(
  formulaId: ThemeFormulaId,
  overview: ReviewedThemeChainOverview,
): ThemeChainProject {
  const scopes = overview.members.map((member) => {
    const book = CANONICAL_BOOKS.find(
      (candidate) =>
        candidate.osisId === member.bookCode ||
        candidate.abbreviation === member.bookCode,
    );
    return Object.freeze({
      workCode: member.workCode ?? "CUVS",
      bookNumber: book?.bookNumber ?? 0,
      chapterStart: member.startChapter,
      chapterEnd: member.endChapter,
    });
  }).filter((scope) => scope.bookNumber > 0);

  const claims = scopes.map((scope, index) => Object.freeze({
    id: `coverage:${overview.dataset.datasetId}:${index + 1}`,
    scope,
    assessment: "link-supported" as const,
    note: `Reviewed Theme Chain dataset ${overview.dataset.datasetId} chapter scope.`,
  }));

  return Object.freeze({
    id: overview.dataset.datasetId,
    formulaId,
    sourceKind: "REVIEWED_THEME_CHAIN",
    title: overview.dataset.title,
    summary: `${overview.chapters.length} reviewed chapters published in ${overview.dataset.datasetCode}.`,
    declaredScopes: Object.freeze(scopes),
    coverage: Object.freeze({
      completeness: "substantially-covered" as const,
      claims: Object.freeze(claims),
      coverageNote: `Published Revision ${overview.dataset.currentRevision.revisionNumber} for ${overview.dataset.title}.`,
    }),
    publicationStatus: "published-partial",
    currentRevisionId: overview.dataset.currentRevision.revisionId,
  });
}

function memberBook(
  overview: ReviewedThemeChainOverview,
  memberId: string,
) {
  const member = overview.members.find((candidate) => candidate.memberId === memberId);
  if (!member) return null;
  const book = CANONICAL_BOOKS.find((candidate) =>
    candidate.osisId === member.bookCode ||
    candidate.abbreviation === member.bookCode,
  );
  return book ? Object.freeze({ member, book }) : null;
}

function mapAnchorReference(
  overview: ReviewedThemeChainOverview,
  stepMember: import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeStepMemberContent,
  anchor: import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeAnchor,
) {
  const member = memberBook(overview, stepMember.memberId);
  if (!member) return null;
  const absolute = bookChapterToAbsoluteChapter(member.book.bookNumber, anchor.startChapter);
  if (!absolute.valid) return null;

  if (stepMember.referenceKind === "MULTI_RANGE") {
    // Each anchor is retained separately; callers do not merge non-contiguous ranges.
  }
  if (stepMember.referenceKind === "WHOLE_CHAPTER") {
    return Object.freeze({
      workCode: anchor.workCode ?? member.member.workCode ?? "CUVS",
      bookNumber: member.book.bookNumber,
      chapterNumber: anchor.startChapter,
      absoluteChapterNumber: absolute.value,
      verseStart: 1,
      verseEnd: 1,
      wholeChapter: true as const,
    });
  }
  if (stepMember.referenceKind === "VERSE") {
    if (anchor.startVerse === null) return null;
    return Object.freeze({
      workCode: anchor.workCode ?? member.member.workCode ?? "CUVS",
      bookNumber: member.book.bookNumber,
      chapterNumber: anchor.startChapter,
      absoluteChapterNumber: absolute.value,
      verseStart: anchor.startVerse,
      verseEnd: anchor.startVerse,
    });
  }
  if (stepMember.referenceKind === "VERSE_RANGE" || stepMember.referenceKind === "MULTI_RANGE") {
    if (anchor.startVerse === null || anchor.endVerse === null) return null;
    return Object.freeze({
      workCode: anchor.workCode ?? member.member.workCode ?? "CUVS",
      bookNumber: member.book.bookNumber,
      chapterNumber: anchor.startChapter,
      absoluteChapterNumber: absolute.value,
      verseStart: anchor.startVerse,
      verseEnd: anchor.endVerse,
    });
  }
  return null;
}

function stepReferences(
  overview: ReviewedThemeChainOverview,
  step: ReviewedThemeStep,
): readonly ScriptureReference[] {
  const references: ScriptureReference[] = [];
  for (const stepMember of step.memberContent) {
    for (const anchor of stepMember.anchors) {
      const reference = mapAnchorReference(overview, stepMember, anchor);
      if (reference) references.push(reference);
    }
  }
  return Object.freeze(references);
}

function evidenceStatusForStep(step: ReviewedThemeStep): import("../../core/formulaThemeChain/FormulaThemeChainTypes.js").ThemeChainEvidenceStatus {
  if (step.rowType === "COUNTEREVIDENCE") return "contested";
  if (step.supportAssessment === "PARTIAL_SUPPORT") return "observation";
  if (step.supportAssessment === "CONFLICT") return "contested";
  if (step.supportAssessment === "INSUFFICIENT_EVIDENCE" ||
      step.supportAssessment === "UNCLASSIFIED") return "unresolved";
  if (step.supportAssessment === "SUPPORTED") return "supported";
  return "observation";
}

export function reviewedStepObservation(step: ReviewedThemeStep): string {
  const correspondence = step.correspondence?.trim() ?? "";
  if (correspondence) return correspondence;
  const memberObservation = step.memberContent
    .map((member) => member.observation?.trim() ?? "")
    .filter((observation) => observation.length > 0)
    .join("；");
  if (memberObservation) return memberObservation;
  return step.focus.trim();
}

function relationForTransition(label: string): import("../../core/formulaThemeChain/FormulaThemeChainTypes.js").ThemeChainRelation {
  if (label.includes("对比") || label.includes("冲突") || label.includes("反")) return "contrast";
  if (label.includes("回应") || label.includes("回转") || label.includes("归")) return "response";
  if (label.includes("转向") || label.includes("冲突") || label.includes("检验")) return "turning-point";
  if (label.includes("实现") || label.includes("最终") || label.includes("完全")) return "fulfillment";
  if (label.includes("来源") || label.includes("开始") || label.includes("起")) return "origin";
  return "development";
}

async function synthesizeReviewedThemeRevision(
  formulaId: ThemeFormulaId,
  overview: ReviewedThemeChainOverview,
  reader: ReviewedThemeChainReader,
): Promise<PublishedThemeChainRevision> {
  const project = synthesizeReviewedThemeProject(formulaId, overview);
  const orderedChapters = overview.chapters
    .slice()
    .sort((left, right) => left.sequenceNo - right.sequenceNo);
  const orderedDetails: ReviewedChapterThemeDetail[] = [];
  for (const chapter of orderedChapters) {
    const detail = await reader.loadChapter(overview.dataset.datasetId, chapter.sequenceNo);
    if (!detail) {
      throw invalidData(
        `Reviewed Theme Chain Chapter ${chapter.sequenceNo} could not be loaded.`,
        "reviewedTheme.chapterMissing",
        `chapter.${chapter.sequenceNo}`,
      );
    }
    if (detail.sequenceNo !== chapter.sequenceNo) {
      throw invalidData(
        "Reviewed Theme Chain Chapter sequence changed unexpectedly.",
        "reviewedTheme.chapterSequenceMismatch",
        `chapter.${chapter.sequenceNo}`,
      );
    }
    orderedDetails.push(detail);
  }

  const transitionsByToSequence = new Map<number, typeof overview.transitions[number]>();
  for (const transition of overview.transitions) {
    if (transition.fromSequenceNo < 1 ||
        transition.toSequenceNo !== transition.fromSequenceNo + 1 ||
        transition.fromSequenceNo >= orderedChapters.length ||
        transition.toSequenceNo > orderedChapters.length) {
      throw invalidData(
        "Reviewed Theme Chain Transition direction is invalid.",
        "reviewedTheme.transition.direction",
        `transition.${transition.transitionId}`,
      );
    }
    if (transitionsByToSequence.has(transition.toSequenceNo)) {
      throw invalidData(
        "Reviewed Theme Chain has duplicate inbound Transitions.",
        "reviewedTheme.transition.duplicate",
        `transition.${transition.transitionId}`,
      );
    }
    transitionsByToSequence.set(transition.toSequenceNo, transition);
  }
  for (let sequenceNo = 2; sequenceNo <= orderedChapters.length; sequenceNo += 1) {
    if (!transitionsByToSequence.has(sequenceNo)) {
      throw invalidData(
        `Reviewed Theme Chain Transition ${sequenceNo - 1} to ${sequenceNo} is missing.`,
        "reviewedTheme.transition.missing",
        `transition.${sequenceNo - 1}:${sequenceNo}`,
      );
    }
  }

  const nodes: ThemeChainNode[] = orderedDetails.map((chapter, index) => {
    const ordinarySteps = chapter.steps.filter((step) =>
      step.rowType === "STEP",
    );
    let references = ordinarySteps.flatMap((step) => [...stepReferences(overview, step)]);
    if (references.length === 0) {
      references = chapter.memberContent.flatMap((content) => {
        const member = memberBook(overview, content.memberId);
        if (!member) return [];
        const absolute = bookChapterToAbsoluteChapter(
          member.book.bookNumber,
          content.chapterNumber,
        );
        if (!absolute.valid) return [];
        return [Object.freeze({
          workCode: member.member.workCode ?? "CUVS",
          bookNumber: member.book.bookNumber,
          chapterNumber: content.chapterNumber,
          absoluteChapterNumber: absolute.value,
          verseStart: 1,
          verseEnd: 1,
          wholeChapter: true as const,
        })];
      });
    }
    const worstStep = [...chapter.steps].sort((left, right) => {
      const rank = (step: ReviewedThemeStep) =>
        step.supportAssessment === "PARTIAL_SUPPORT" ||
        step.supportAssessment === "CONFLICT" ||
        step.supportAssessment === "INSUFFICIENT_EVIDENCE"
          ? 0
          : step.supportAssessment === "UNCLASSIFIED" ? 1 : 2;
      return rank(left) - rank(right);
    })[0];
    const evidenceStatus =
      chapter.researchStatus === "NEEDS_REFINEMENT" ||
      chapter.researchStatus === "DRAFT"
        ? "observation" as const
        : worstStep
          ? evidenceStatusForStep(worstStep)
          : chapter.researchStatus === "FROZEN" ||
            chapter.researchStatus === "FROZEN_CANDIDATE"
            ? "supported" as const
            : "observation" as const;
    const inbound = chapter.sequenceNo >= 2
      ? transitionsByToSequence.get(chapter.sequenceNo) ?? null
      : null;
    const notes = chapter.notes.map((note) => Object.freeze({
      noteType: note.noteType,
      title: note.title,
      content: note.content,
    }));
    const steps = chapter.steps.map((step) => Object.freeze({
      themeStepId: step.themeStepId,
      rowType: step.rowType,
      focus: step.focus,
      correspondence: step.correspondence,
      evidenceStrength: step.evidenceStrength,
      supportAssessment: step.supportAssessment,
      anomaly: step.anomaly,
      interpretation: step.interpretation,
    }));

    return Object.freeze({
      id: chapter.chapterThemeId,
      order: index + 1,
      title: chapter.themeName,
      explanation: chapter.commonQuestion,
      references: Object.freeze(references),
      relationToPrevious: inbound
        ? relationForTransition(inbound.transitionLabel)
        : null,
      evidenceStatus,
      reviewedThemeChain: Object.freeze({
        sequenceNo: chapter.sequenceNo,
        researchStatus: chapter.researchStatus,
        researchConfidence: chapter.researchConfidence,
        boundaryCounterevidence: chapter.boundaryCounterevidence,
        transitionLabel: inbound?.transitionLabel ?? null,
        transitionExplanation: inbound?.explanation ?? null,
        transitionStrengthLabel: inbound?.strengthLabel ?? null,
        memberContent: Object.freeze(chapter.memberContent.map((member) => Object.freeze({
          memberId: member.memberId,
          chapterMemberId: member.chapterMemberId,
          chapterNumber: member.chapterNumber,
          summary: member.summary,
          actionChain: member.actionChain,
        }))),
        steps: Object.freeze(steps),
        notes: Object.freeze(notes),
      }),
    });
  });

  const branches: ThemeChainBranch[] = [];
  for (const chapter of orderedDetails) {
    for (const step of chapter.steps) {
      if (step.rowType !== "COUNTEREVIDENCE" &&
          step.rowType !== "LIMITATION" &&
          step.rowType !== "ENHANCEMENT" &&
          step.rowType !== "PROGRESSION") continue;
      branches.push(Object.freeze({
        id: step.themeStepId,
        parentNodeId: chapter.chapterThemeId,
        title: step.focus,
        references: stepReferences(overview, step),
        kind: step.rowType === "COUNTEREVIDENCE"
          ? "counterevidence" as const
          : step.rowType === "LIMITATION"
            ? "unclassified" as const
            : step.rowType === "PROGRESSION"
              ? "branch" as const
              : "bridge" as const,
        status: step.rowType === "COUNTEREVIDENCE"
          ? "contested" as const
          : "attached" as const,
        observation: reviewedStepObservation(step),
        attachmentNote: step.interpretation,
        targetNodeId: null,
        evidenceStatus: evidenceStatusForStep(step),
        comparisonId: null,
      }));
    }
  }

  const comparisons: ThemeChainParallelComparison[] = [];
  for (const chapter of orderedDetails) {
    for (const step of chapter.steps) {
      if (step.rowType !== "STEP") continue;
      const members = step.memberContent
        .map((stepMember) => Object.freeze({
          stepMember,
          references: stepMember.anchors
            .map((anchor) => mapAnchorReference(overview, stepMember, anchor))
            .filter((reference): reference is ScriptureReference => reference !== null),
        }))
        .filter((entry) => entry.references.length > 0);
      if (members.length < 2) continue;
      const left = members[0]!;
      const right = members[1]!;
      comparisons.push(Object.freeze({
        id: `comparison:${step.themeStepId}`,
        subject: Object.freeze({ kind: "node" as const, nodeId: chapter.chapterThemeId }),
        left: Object.freeze({
          label: left.stepMember.sourceReference ?? left.stepMember.memberId,
          references: Object.freeze(left.references),
        }),
        right: Object.freeze({
          label: right.stepMember.sourceReference ?? right.stepMember.memberId,
          references: Object.freeze(right.references),
        }),
        detail: Object.freeze({
          sharedQuestion: step.focus,
          leftSubject: step.focus,
          rightSubject: step.focus,
          leftAction: left.stepMember.observation?.trim() || step.focus,
          rightAction: right.stepMember.observation?.trim() || step.focus,
          leftObject: step.correspondence ?? "",
          rightObject: step.correspondence ?? "",
          leftStateChange: left.stepMember.observation ?? "未提供状态变化",
          rightStateChange: right.stepMember.observation ?? "未提供状态变化",
          leftGodRelationshipChange: null,
          rightGodRelationshipChange: null,
          relationship: "partial" as const,
          conclusion: step.interpretation ?? step.correspondence ?? "",
        }),
        assessment: step.supportAssessment === "SUPPORTED"
          ? "supported" as const
          : step.supportAssessment === "PARTIAL_SUPPORT"
            ? "partially-supported" as const
            : step.supportAssessment === "CONFLICT"
              ? "counterevidence" as const
              : step.supportAssessment === "INSUFFICIENT_EVIDENCE"
                ? "insufficient-evidence" as const
                : "unresolved" as const,
        evidenceStatus: evidenceStatusForStep(step),
      }));
    }
  }

  return Object.freeze({
    id: overview.dataset.currentRevision.revisionId,
    projectId: project.id,
    revisionNumber: overview.dataset.currentRevision.revisionNumber,
    detail: Object.freeze({
      projectId: project.id,
      title: project.title,
      summary: project.summary,
      nodes: Object.freeze(nodes),
      branches: Object.freeze(branches),
      comparisons: Object.freeze(comparisons),
    }),
    coverage: project.coverage,
    attribution: Object.freeze([]),
    review: Object.freeze({
      structuralReviewPassed: true,
      editorialReviewPassed: true,
      decision: "accepted-as-partial" as const,
      note: "Adapted read-only from the published Reviewed Theme Chain asset.",
    }),
    contentHash: overview.dataset.currentRevision.contentHash,
    sourceKind: "REVIEWED_THEME_CHAIN",
    reviewedThemeDatasetId: overview.dataset.datasetId,
  });
}

function freezeDetached<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    if (Array.isArray(value)) {
      for (const item of value) freezeDetached(item);
    } else {
      for (const item of Object.values(value as Record<string, unknown>)) freezeDetached(item);
    }
    return Object.freeze(value);
  }
  return value;
}

function validatePairManifest(value: unknown): asserts value is Record<string, unknown> {
  if (!isObject(value)) throw invalidData("Chapter Pair manifest is invalid.", "pairManifest.root", "pairManifest");
  if (value.schemaVersion !== 1) throw invalidData("Chapter Pair manifest schema is unsupported.", "pairManifest.schemaVersion", "pairManifest.schemaVersion");
  if (value.assetId !== PAIR_ASSET_ID) throw invalidData("Chapter Pair manifest assetId is mismatched.", "pairManifest.assetIdMismatch", "pairManifest.assetId");
  if (value.payloadPath !== PAIR_PAYLOAD_PATH) throw invalidData("Chapter Pair manifest payloadPath is mismatched.", "pairManifest.payloadPathMismatch", "pairManifest.payloadPath");
  if (typeof value.payloadSha256 !== "string" || !/^[0-9a-f]{64}$/u.test(value.payloadSha256)) {
    throw invalidData("Chapter Pair manifest payloadSha256 is invalid.", "pairManifest.payloadSha256", "pairManifest.payloadSha256");
  }
  if (value.payloadSha256 !== PAIR_PAYLOAD_SHA256) {
    throw invalidData("Chapter Pair manifest payload hash is mismatched.", "pairManifest.payloadSha256Mismatch", "pairManifest.payloadSha256");
  }
  if (value.pairCount !== 1) throw invalidData("Chapter Pair manifest pairCount must be 1.", "pairManifest.pairCount", "pairManifest.pairCount");
  if (value.reviewDecision !== "approved") throw invalidData("Chapter Pair reviewDecision must be approved.", "pairManifest.reviewDecision", "pairManifest.reviewDecision");
}

function validatePairPayload(value: unknown, manifest: Record<string, unknown>): readonly FormulaChapterPairEvaluation[] {
  if (!isObject(value)) throw invalidData("Chapter Pair payload is invalid.", "pairPayload.root", "pairPayload");
  if (value.schemaVersion !== 1) throw invalidData("Chapter Pair payload schema is unsupported.", "pairPayload.schemaVersion", "pairPayload.schemaVersion");
  if (value.assetId !== manifest.assetId) throw invalidData("Chapter Pair payload assetId is mismatched.", "pairPayload.assetIdMismatch", "pairPayload.assetId");
  if (!Array.isArray(value.pairs) || value.pairs.length !== 1) {
    throw invalidData("Chapter Pair payload must contain exactly one pair.", "pairPayload.pairCount", "pairPayload.pairs");
  }
  const pair = value.pairs[0];
  if (!isObject(pair) || !isObject(pair.left) || !isObject(pair.right)) {
    throw invalidData("Chapter Pair payload contains a malformed pair.", "pairPayload.pairMalformed", "pairPayload.pairs[0]");
  }
  if (
    pair.id !== "n644-2-kings-1-mark-1" ||
    pair.formulaId !== "formula-translation-n-plus-644" ||
    pair.evaluationStatus !== "effective" ||
    pair.sourceThemeChainRevisionId !== PAIR_REVISION_ID ||
    pair.sourceThemeChainStatus !== "STRONG_CANDIDATE" ||
    typeof pair.reviewProvenance !== "string" ||
    pair.reviewProvenance.trim().length === 0
  ) {
    throw invalidData("Chapter Pair payload identities or decision do not match authorization.", "pairPayload.authorizationMismatch", "pairPayload.pairs[0]");
  }
  if (
    pair.left.workCode !== "CUVS" ||
    pair.left.bookNumber !== 12 ||
    pair.left.chapterNumber !== 1 ||
    pair.left.absoluteChapterNumber !== 314 ||
    pair.right.workCode !== "CUVS" ||
    pair.right.bookNumber !== 41 ||
    pair.right.chapterNumber !== 1 ||
    pair.right.absoluteChapterNumber !== 958
  ) {
    throw invalidData("Chapter Pair payload Scripture identities do not match n+644.", "pairPayload.scriptureMismatch", "pairPayload.pairs[0]");
  }
  const left = Object.freeze({
    workCode: "CUVS",
    bookNumber: 12,
    chapterNumber: 1,
    absoluteChapterNumber: 314,
  });
  const right = Object.freeze({
    workCode: "CUVS",
    bookNumber: 41,
    chapterNumber: 1,
    absoluteChapterNumber: 958,
  });
  return Object.freeze([
    Object.freeze({
      id: "n644-2-kings-1-mark-1",
      formulaId: "formula-translation-n-plus-644",
      left,
      right,
      evaluationStatus: "effective" as const,
      sourceThemeChainRevisionId: PAIR_REVISION_ID,
      sourceThemeChainStatus: "STRONG_CANDIDATE" as const,
      reviewProvenance: pair.reviewProvenance,
      sharedThemeCount: 0,
    }),
  ]);
}

function validatePayload(value: unknown, manifest: Record<string, unknown>): asserts value is Record<string, unknown> {
  if (!isObject(value)) throw invalidData("Formula index payload is invalid.", "payload.root", "payload");
  const allowed = new Set(["schemaVersion", "assetId", "formulas", "projects", "publishedRevisions"]);
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) throw invalidData("Formula index payload has an unexpected top-level field.", "payload.unexpectedField", `payload.${key}`);
  }
  if (value.schemaVersion !== 1) throw invalidData("Formula index payload schema is unsupported.", "payload.schemaVersion", "payload.schemaVersion");
  if (value.assetId !== manifest.assetId) throw invalidData("Formula index payload assetId is mismatched.", "payload.assetIdMismatch", "payload.assetId");
  if (!Array.isArray(value.formulas) || value.formulas.length !== 8) throw invalidData("Formula index payload Formula count is mismatched.", "payload.formulaCount", "payload.formulas");
  if (!Array.isArray(value.projects) || value.projects.length !== 0) throw invalidData("Formula index payload Project count is mismatched.", "payload.projectCount", "payload.projects");
  if (!Array.isArray(value.publishedRevisions) || value.publishedRevisions.length !== 0) throw invalidData("Formula index payload Revision count is mismatched.", "payload.publishedRevisionCount", "payload.publishedRevisions");

  const formulas = value.formulas as readonly unknown[];
  const expressions = formulas.map((formula) => isObject(formula) ? formula.expression : undefined);
  if (expressions.length !== AUTHORED_EXPRESSIONS.length ||
      expressions.some((expression, index) => expression !== AUTHORED_EXPRESSIONS[index])) {
    throw invalidData("Formula index payload Formula authored order is mismatched.", "payload.formulaOrder", "payload.formulas");
  }
  for (let index = 0; index < formulas.length; index++) {
    const formula = formulas[index];
    if (!isObject(formula)) throw invalidData("Formula index payload contains a malformed Formula.", "payload.formulaMalformed", `payload.formulas[${index}]`);
    if (!Array.isArray(formula.sourceScopes) ||
        !Array.isArray(formula.targetScopes) ||
        !Array.isArray(formula.projectIds)) {
      throw invalidData("Formula index payload contains a malformed Formula.", "payload.formulaMalformed", `payload.formulas[${index}]`);
    }
    const result = validateThemeFormula(formula as unknown as ThemeFormula);
    if (!result.valid) {
      throw new FormulaIndexInvalidDataError(
        "Formula index payload contains an invalid Formula.",
        result.issues as readonly ThemeChainValidationIssue[],
      );
    }
  }

}

async function fetchExactText(url: string): Promise<string> {
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new FormulaIndexReadError("Formula index asset could not be loaded.");
  }
  if (!response.ok) throw new FormulaIndexReadError("Formula index asset could not be loaded.");
  try {
    return await response.text();
  } catch {
    throw new FormulaIndexReadError("Formula index asset could not be loaded.");
  }
}

export function createBrowserFormulaIndexRuntime(
  assets: FormulaThemeChainAssetUrls = formulaThemeChainAsset,
  reviewedThemeChainReader?: ReviewedThemeChainReader,
): BrowserFormulaIndexRuntime {
  let disposed = false;
  let state: "LOADING" | "READY" | "FAILED" = "LOADING";
  let initialization: Promise<{
    readonly formulas: readonly ThemeFormula[];
    readonly chapterPairs: readonly FormulaChapterPairEvaluation[];
  }> | null = null;

  const assertOpen = () => {
    if (disposed) throw new FormulaIndexReadError("Formula index runtime is disposed.");
  };

  const openAsset = async () => {
    const manifestText = await fetchExactText(assets.manifestUrl);
    let manifest: unknown;
    try {
      manifest = JSON.parse(manifestText);
    } catch {
      throw new FormulaIndexInvalidDataError("Formula index manifest is malformed.", [
        Object.freeze({
          code: "manifest.malformed",
          message: "Formula index manifest is malformed.",
          entityKind: "bundle",
          path: "manifest",
        }),
      ]);
    }
    validateManifest(manifest);

    let payloadResponse: Response;
    try {
      payloadResponse = await fetch(assets.payloadUrl);
    } catch {
      throw new FormulaIndexReadError("Formula index payload could not be loaded.");
    }
    if (!payloadResponse.ok) throw new FormulaIndexReadError("Formula index payload could not be loaded.");
    let payloadBytes: Uint8Array;
    try {
      payloadBytes = new Uint8Array(await payloadResponse.arrayBuffer());
    } catch {
      throw new FormulaIndexReadError("Formula index payload could not be loaded.");
    }
    const digest = await new WebCryptoSha256Provider().digest(payloadBytes);
    if (digest !== manifest.payloadSha256) {
      throw invalidData("Formula index payload SHA-256 mismatch.", "payload.sha256Mismatch", "payload.sha256");
    }

    let payloadText: string;
    try {
      payloadText = new TextDecoder("utf-8", { fatal: true }).decode(payloadBytes);
    } catch {
      throw invalidData("Formula index payload is not valid UTF-8.", "payload.utf8", "payload");
    }
    let payload: unknown;
    try {
      payload = JSON.parse(payloadText);
    } catch {
      throw invalidData("Formula index payload is malformed.", "payload.malformed", "payload");
    }
    validatePayload(payload, manifest);

    let reviewedDatasets: readonly import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeDatasetSummary[] =
      Object.freeze([]);
    if (reviewedThemeChainReader) {
      try {
        reviewedDatasets = await reviewedThemeChainReader.listDatasets();
      } catch (error) {
        throw new FormulaIndexReadError(
          `主题链资产加载失败：${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }
    const reviewedDatasetIds = new Set(
      reviewedDatasets.map((dataset) => dataset.datasetId),
    );
    const formulas = Object.freeze(
      (payload.formulas as readonly ThemeFormula[]).map((formula) => {
        const datasetId = findReviewedThemeDatasetIdForFormula(formula.expression);
        const projectIds = datasetId && reviewedDatasetIds.has(datasetId)
          ? Object.freeze([datasetId])
          : Object.freeze([]);
        return Object.freeze({
          ...formula,
          sourceScopes: Object.freeze([]),
          targetScopes: Object.freeze([]),
          projectIds,
        });
      }),
    );
    let chapterPairs: readonly FormulaChapterPairEvaluation[] = Object.freeze([]);
    if (assets.chapterPairManifestUrl && assets.chapterPairPayloadUrl) {
      const pairManifestText = await fetchExactText(assets.chapterPairManifestUrl);
      let pairManifest: unknown;
      try {
        pairManifest = JSON.parse(pairManifestText);
      } catch {
        throw new FormulaIndexInvalidDataError("Chapter Pair manifest is malformed.", [
          Object.freeze({
            code: "pairManifest.malformed",
            message: "Chapter Pair manifest is malformed.",
            entityKind: "bundle",
            path: "pairManifest",
          }),
        ]);
      }
      validatePairManifest(pairManifest);

      let pairPayloadResponse: Response;
      try {
        pairPayloadResponse = await fetch(assets.chapterPairPayloadUrl);
      } catch {
        throw new FormulaIndexReadError("Chapter Pair payload could not be loaded.");
      }
      if (!pairPayloadResponse.ok) throw new FormulaIndexReadError("Chapter Pair payload could not be loaded.");
      let pairPayloadBytes: Uint8Array;
      try {
        pairPayloadBytes = new Uint8Array(await pairPayloadResponse.arrayBuffer());
      } catch {
        throw new FormulaIndexReadError("Chapter Pair payload could not be loaded.");
      }
      const pairDigest = await new WebCryptoSha256Provider().digest(pairPayloadBytes);
      if (pairDigest !== (pairManifest as Record<string, unknown>).payloadSha256) {
        throw invalidData("Chapter Pair payload SHA-256 mismatch.", "pairPayload.sha256Mismatch", "pairPayload.sha256");
      }
      let pairPayload: unknown;
      try {
        pairPayload = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(pairPayloadBytes));
      } catch {
        throw invalidData("Chapter Pair payload is malformed.", "pairPayload.malformed", "pairPayload");
      }
      chapterPairs = validatePairPayload(pairPayload, pairManifest as Record<string, unknown>);
    }
    state = "READY";
    return Object.freeze({ formulas, chapterPairs });
  };

  const getInitialization = () => {
    if (!initialization) {
      initialization = openAsset().catch((error: unknown) => {
        state = "FAILED";
        initialization = null;
        throw error;
      });
    }
    return initialization;
  };

  const reader: FormulaIndexReader & { readonly preserveAuthoredFormulaOrder: true } =
    Object.freeze({
      preserveAuthoredFormulaOrder: true,
      async listFormulas(signal?: AbortSignal) {
        assertOpen();
        if (signal?.aborted) throw new FormulaIndexReadError("Formula index request aborted.");
        const opened = await getInitialization();
        assertOpen();
        return opened.formulas;
      },
      async listProjects(formulaId: ThemeFormulaId, signal?: AbortSignal) {
        assertOpen();
        if (signal?.aborted) throw new FormulaIndexReadError("Formula index request aborted.");
        const opened = await getInitialization();
        assertOpen();
        if (!reviewedThemeChainReader) {
          return Object.freeze([]) as readonly ThemeChainProject[];
        }
        const formula = opened.formulas.find((candidate) => candidate.id === formulaId);
        if (!formula) return Object.freeze([]) as readonly ThemeChainProject[];
        const datasetId = findReviewedThemeDatasetIdForFormula(formula.expression);
        if (!datasetId) return Object.freeze([]) as readonly ThemeChainProject[];
        const overview = await reviewedThemeChainReader.loadOverview(datasetId);
        if (!overview) return Object.freeze([]) as readonly ThemeChainProject[];
        return Object.freeze([
          synthesizeReviewedThemeProject(formulaId, overview),
        ]);
      },
      async getPublishedRevision(projectId: ThemeChainProjectId, signal?: AbortSignal) {
        assertOpen();
        if (signal?.aborted) throw new FormulaIndexReadError("Formula index request aborted.");
        const opened = await getInitialization();
        assertOpen();
        if (!reviewedThemeChainReader) {
          return null as PublishedThemeChainRevision | null;
        }
        const overview = await reviewedThemeChainReader.loadOverview(projectId);
        if (!overview) return null;
        const formula = opened.formulas.find((candidate) =>
          candidate.projectIds.includes(projectId)
        );
        if (!formula) return null;
        return synthesizeReviewedThemeRevision(formula.id, overview, reviewedThemeChainReader);
      },
    });

  const capability = createFormulaIndexCapability(reader);
  const chapterPairCapability: FormulaChapterPairCapability = Object.freeze({
    async listEvaluations(formulaId: string, signal?: AbortSignal) {
      assertOpen();
      if (signal?.aborted) throw new FormulaIndexReadError("Chapter Pair request aborted.");
      const opened = await getInitialization();
      assertOpen();
      if (signal?.aborted) throw new FormulaIndexReadError("Chapter Pair request aborted.");
      const pairs = opened.chapterPairs.filter((pair) => pair.formulaId === formulaId);
      if (pairs.length === 0) return Object.freeze([]);
      if (!reviewedThemeChainReader) return pairs;

      const overview = await reviewedThemeChainReader.loadOverview(PAIR_DATASET_ID);
      if (!overview) {
        throw new FormulaIndexReadError("Reviewed Theme Chain overview could not be read.");
      }
      if (overview.dataset.currentRevision.revisionId !== PAIR_REVISION_ID) {
        throw invalidData(
          "Reviewed Theme Chain revision does not match the authorized pair.",
          "pairPayload.sourceRevisionMismatch",
          "pairPayload.sourceThemeChainRevisionId",
        );
      }
      const chapter = overview.chapters.find((item) => item.sequenceNo === 1);
      if (!chapter) {
        throw invalidData(
          "Reviewed Theme Chain Chapter 1 is missing.",
          "pairPayload.sourceChapterMissing",
          "pairPayload.sourceChapter",
        );
      }
      if (chapter.researchStatus !== "STRONG_CANDIDATE") {
        throw invalidData(
          "Reviewed Theme Chain Chapter 1 status changed unexpectedly.",
          "pairPayload.sourceStatusMismatch",
          "pairPayload.sourceThemeChainStatus",
        );
      }
      const detail = await reviewedThemeChainReader.loadChapter(PAIR_DATASET_ID, 1);
      if (!detail) {
        throw new FormulaIndexReadError("Reviewed Theme Chain Chapter 1 could not be read.");
      }
      if (detail.displayOrder !== 1 || detail.steps.length !== 7) {
        throw invalidData(
          "Reviewed Theme Chain Chapter 1 ordered step count changed unexpectedly.",
          "pairPayload.sourceStepCountMismatch",
          "pairPayload.sharedThemeCount",
        );
      }
      return freezeDetached(pairs.map((pair) =>
        Object.freeze({
          ...pair,
          sharedThemeCount: detail.steps.length,
        }),
      ));
    },
    async getCoverageSummary(formulaId: string, signal?: AbortSignal) {
      assertOpen();
      if (signal?.aborted) throw new FormulaIndexReadError("Chapter Pair request aborted.");
      const pairs = await chapterPairCapability.listEvaluations(formulaId, signal);
      const summary: FormulaChapterPairCoverageSummary = {
        registeredPairs: pairs.length,
        evaluatedPairs: pairs.filter((pair) => pair.evaluationStatus !== "unexamined").length,
        effectivePairs: pairs.filter((pair) => pair.evaluationStatus === "effective").length,
        partialPairs: pairs.filter((pair) => pair.evaluationStatus === "partial").length,
        noLinkObservedPairs: pairs.filter((pair) => pair.evaluationStatus === "no-link-observed").length,
        unexaminedPairs: pairs.filter((pair) => pair.evaluationStatus === "unexamined").length,
        contestedPairs: pairs.filter((pair) => pair.evaluationStatus === "contested").length,
      };
      return Object.freeze(summary);
    },
    async getPairDetail(pairId: string, signal?: AbortSignal) {
      assertOpen();
      if (signal?.aborted) throw new FormulaIndexReadError("Chapter Pair request aborted.");
      const opened = await getInitialization();
      assertOpen();
      const evaluation = opened.chapterPairs.find((pair) => pair.id === pairId) ?? null;
      if (!evaluation) return null;
      if (!reviewedThemeChainReader) {
        throw new FormulaIndexReadError("Reviewed Theme Chain reader is unavailable.");
      }
      const overview = await reviewedThemeChainReader.loadOverview(PAIR_DATASET_ID);
      if (!overview || overview.dataset.currentRevision.revisionId !== PAIR_REVISION_ID) {
        throw invalidData(
          "Reviewed Theme Chain source identity does not match the authorized pair.",
          "pairPayload.sourceRevisionMismatch",
          "pairPayload.sourceThemeChainRevisionId",
        );
      }
      const chapter = overview.chapters.find((item) => item.sequenceNo === 1);
      if (!chapter || chapter.researchStatus !== evaluation.sourceThemeChainStatus) {
        throw invalidData(
          "Reviewed Theme Chain Chapter 1 provenance changed unexpectedly.",
          "pairPayload.sourceStatusMismatch",
          "pairPayload.sourceThemeChainStatus",
        );
      }
      const detail = await reviewedThemeChainReader.loadChapter(PAIR_DATASET_ID, 1);
      if (!detail || detail.displayOrder !== 1 || detail.steps.length !== 7) {
        throw invalidData(
          "Reviewed Theme Chain Chapter 1 could not be reproduced exactly.",
          "pairPayload.sourceDetailMismatch",
          "pairPayload.chapterDetail",
        );
      }
      return freezeDetached(Object.freeze({
        evaluation: Object.freeze({
          ...evaluation,
          sharedThemeCount: detail.steps.length,
        }),
        chapterDetail: detail,
      }));
    },
  });
  return Object.freeze({
    capability,
    chapterPairCapability,
    getState: () => state,
    async dispose() {
      disposed = true;
      initialization = null;
    },
  });
}
