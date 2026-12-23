import type {
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type {
  ThemeChainMatchedStep,
  ThemeChainMemberAnchorProjection,
} from "./resolveStructureStepResearch.js";

export interface CrossPaneRelationPaneIdentity {
  readonly side: "left" | "right";
  readonly workCode: string | null;
  readonly bookCode: string;
  readonly chapter: number;
  readonly memberId: string | null;
}

export interface CrossPaneRelationCandidate {
  readonly candidateId: string;
  readonly memberId: string;
  readonly memberKey: string;
  readonly workCode: string | null;
  readonly bookCode: string;
  readonly chapter: number;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly anchor: ReviewedThemeAnchor;
  readonly relationshipLabel: string;
}

export interface ThemeChainCrossPaneRelation {
  readonly relationId: string;
  readonly revisionId: string;
  readonly themeStepId: string;
  readonly sourceStepKey: string;
  readonly sourceSide: "left" | "right";
  readonly targetSide: "left" | "right";
  readonly sourceMemberId: string;
  readonly targetMemberId: string;
  readonly sourceAnchor: CrossPaneRelationCandidate;
  readonly targetAnchor: CrossPaneRelationCandidate;
}

export type CrossPaneRelationResolution =
  | { readonly kind: "UNIQUE_OPEN"; readonly relation: ThemeChainCrossPaneRelation; readonly candidate: CrossPaneRelationCandidate }
  | { readonly kind: "MULTIPLE_CANDIDATES"; readonly candidates: readonly CrossPaneRelationCandidate[] }
  | { readonly kind: "CHAPTER_NOT_OPEN"; readonly candidate: CrossPaneRelationCandidate }
  | { readonly kind: "NO_OTHER_MEMBER" }
  | { readonly kind: "INVALID_MEMBER_IDENTITY" }
  | { readonly kind: "REVISION_CHANGED" }
  | { readonly kind: "INVALID_PANE_IDENTITY" };

function safeVerseRange(anchor: ReviewedThemeAnchor): [number, number] | null {
  if (anchor.startChapter !== anchor.endChapter ||
      anchor.startVerse === null || anchor.endVerse === null ||
      !Number.isSafeInteger(anchor.startVerse) || !Number.isSafeInteger(anchor.endVerse) ||
      anchor.startVerse < 1 || anchor.endVerse < anchor.startVerse) {
    return null;
  }
  return [anchor.startVerse, anchor.endVerse];
}

function candidateId(
  memberId: string,
  anchor: ReviewedThemeAnchor,
): string {
  return `${memberId}:${anchor.bookCode}:${anchor.startChapter}:${anchor.startVerse ?? "x"}-${anchor.endVerse ?? "x"}:${anchor.anchorId}`;
}

export function deriveCrossPaneCandidates(
  sourceMemberId: string,
  step: ThemeChainMatchedStep,
): readonly CrossPaneRelationCandidate[] {
  const candidates: CrossPaneRelationCandidate[] = [];
  for (const member of step.memberAnchors) {
    if (member.memberId === sourceMemberId) continue;
    for (const anchor of member.anchors) {
      const range = safeVerseRange(anchor);
      if (!range) continue;
      candidates.push(Object.freeze({
        candidateId: candidateId(member.memberId, anchor),
        memberId: member.memberId,
        memberKey: member.memberKey,
        workCode: member.workCode,
        bookCode: anchor.bookCode,
        chapter: anchor.startChapter,
        startVerse: range[0],
        endVerse: range[1],
        anchor,
        relationshipLabel: `${member.memberKey} · ${anchor.sourceReference || `${anchor.bookCode} ${anchor.startChapter}:${range[0]}-${range[1]}`}`,
      }));
    }
  }
  return Object.freeze(candidates);
}

export function resolveCrossPaneRelation(
  input: {
    readonly revisionId: string;
    readonly sourceStepKey: string;
    readonly sourceSide: "left" | "right";
    readonly sourceMemberId: string | null;
    readonly sourcePane: CrossPaneRelationPaneIdentity;
    readonly targetPane: CrossPaneRelationPaneIdentity;
    readonly overview: ReviewedThemeChainOverview;
    readonly matchStep: ThemeChainMatchedStep;
    readonly selectedCandidateId?: string;
  },
): CrossPaneRelationResolution {
  if (input.sourceMemberId === null ||
      input.sourcePane.memberId !== input.sourceMemberId ||
      input.sourcePane.workCode === null ||
      input.targetPane.memberId === null ||
      input.sourcePane.side !== input.sourceSide ||
      input.targetPane.side === input.sourceSide ||
      input.overview.dataset.currentRevision.revisionId !== input.revisionId ||
      input.matchStep.revision.revisionId !== input.revisionId) {
    return input.overview.dataset.currentRevision.revisionId !== input.revisionId ||
      input.matchStep.revision.revisionId !== input.revisionId
      ? { kind: "REVISION_CHANGED" }
      : input.sourceMemberId === null ||
        input.targetPane.memberId === null ||
        input.sourcePane.memberId !== input.sourceMemberId
        ? { kind: "INVALID_MEMBER_IDENTITY" }
        : { kind: "INVALID_PANE_IDENTITY" };
  }

  const memberById = new Map(input.overview.members.map((member) => [member.memberId, member]));
  const sourceMember = memberById.get(input.sourceMemberId);
  if (!sourceMember ||
      sourceMember.memberId !== input.sourcePane.memberId ||
      sourceMember.bookCode !== input.sourcePane.bookCode ||
      input.sourcePane.chapter < sourceMember.startChapter ||
      input.sourcePane.chapter > sourceMember.endChapter ||
      sourceMember.workCode !== null && sourceMember.workCode !== input.sourcePane.workCode) {
    return { kind: "INVALID_MEMBER_IDENTITY" };
  }

  const candidates = deriveCrossPaneCandidates(input.sourceMemberId, input.matchStep);
  if (candidates.length === 0) return { kind: "NO_OTHER_MEMBER" };

  const sourceProjection = input.matchStep.memberAnchors.find(
    (member) => member.memberId === input.sourceMemberId,
  );
  const sourceSafeAnchor = sourceProjection?.anchors.find((anchor) =>
    anchor.bookCode === input.sourcePane.bookCode &&
    anchor.startChapter === input.sourcePane.chapter &&
    anchor.endChapter === input.sourcePane.chapter &&
    safeVerseRange(anchor) !== null &&
    (anchor.workCode === null || anchor.workCode === input.sourcePane.workCode),
  );
  const sourceRange = sourceSafeAnchor ? safeVerseRange(sourceSafeAnchor) : null;
  if (!sourceSafeAnchor || !sourceRange) return { kind: "INVALID_MEMBER_IDENTITY" };

  const selectedCandidates = input.selectedCandidateId
    ? candidates.filter((candidate) => candidate.candidateId === input.selectedCandidateId)
    : candidates;
  if (selectedCandidates.length === 0) return { kind: "INVALID_MEMBER_IDENTITY" };
  if (selectedCandidates.length > 1) {
    return { kind: "MULTIPLE_CANDIDATES", candidates: selectedCandidates };
  }
  if (!input.selectedCandidateId && candidates.length > 1) {
    return { kind: "MULTIPLE_CANDIDATES", candidates };
  }

  const candidate = selectedCandidates[0]!;
  const targetMember = memberById.get(candidate.memberId);
  if (!targetMember || targetMember.memberId !== input.targetPane.memberId) {
    return { kind: "INVALID_MEMBER_IDENTITY" };
  }
  if (candidate.workCode !== null &&
      input.targetPane.workCode !== null &&
      candidate.workCode !== input.targetPane.workCode) {
    return { kind: "INVALID_MEMBER_IDENTITY" };
  }
  if (targetMember.bookCode !== candidate.bookCode ||
      candidate.chapter < targetMember.startChapter ||
      candidate.chapter > targetMember.endChapter ||
      candidate.bookCode !== input.targetPane.bookCode ||
      candidate.chapter !== input.targetPane.chapter) {
    return { kind: "CHAPTER_NOT_OPEN", candidate };
  }

  const sourceAnchor = Object.freeze({
    candidateId: `source:${input.sourceMemberId}:${input.sourcePane.bookCode}:${input.sourcePane.chapter}:${sourceSafeAnchor.anchorId}`,
    memberId: input.sourceMemberId,
    memberKey: sourceMember.memberKey,
    workCode: sourceMember.workCode,
    bookCode: input.sourcePane.bookCode,
    chapter: input.sourcePane.chapter,
    startVerse: sourceRange[0],
    endVerse: sourceRange[1],
    anchor: sourceSafeAnchor,
    relationshipLabel: `${sourceMember.memberKey} · source`,
  });

  const targetSide = input.targetPane.side;
  const relation = Object.freeze({
    relationId: `theme:${input.revisionId}:${input.matchStep.themeStepId}:${input.sourceMemberId}:${candidate.memberId}:${candidate.anchor.anchorId}`,
    revisionId: input.revisionId,
    themeStepId: input.matchStep.themeStepId,
    sourceStepKey: input.sourceStepKey,
    sourceSide: input.sourceSide,
    targetSide,
    sourceMemberId: input.sourceMemberId,
    targetMemberId: candidate.memberId,
    sourceAnchor,
    targetAnchor: candidate,
  });
  return { kind: "UNIQUE_OPEN", relation, candidate };
}
