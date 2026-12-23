import type { ReviewedThemeChainReader } from "./ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeRevisionSummary,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export interface StructureStepResearchRange {
  readonly startVerse: number;
  readonly endVerse: number;
}

export interface StructureStepResearchPaneMember {
  readonly side: "left" | "right";
  readonly memberId: string;
  readonly workCode: string;
}

export interface StructureStepResearchInput {
  readonly workCode: string;
  readonly bookCode: string;
  readonly chapter: number;
  readonly structureStepIdentity: string;
  readonly structureRange: StructureStepResearchRange;
  readonly revisionId: string;
  readonly paneMembers: readonly StructureStepResearchPaneMember[];
  readonly themeChainDetail: ReviewedChapterThemeDetail | null;
  readonly themeChainOverview: ReviewedThemeChainOverview | null;
}

export interface ThemeChainMemberAnchorProjection {
  readonly side: "left" | "right";
  readonly memberId: string;
  readonly memberKey: string;
  readonly workCode: string | null;
  readonly bookCode: string;
  readonly anchors: readonly ReviewedThemeAnchor[];
}

export type StructureStepResearchMatchBasis =
  | "EXACT_VERSE_RANGE"
  | "THEME_CHAIN_CONTAINS_STRUCTURE_RANGE"
  | "STRUCTURE_CONTAINS_THEME_CHAIN_RANGE"
  | "PARTIAL_VERSE_OVERLAP";

export type StructureStepResearchFallbackReason =
  | "NO_THEME_CHAIN_CHAPTER"
  | "NO_SAFE_THEME_CHAIN_STEP"
  | "NO_SAFE_MEMBER_MAPPING"
  | "CROSS_CHAPTER_ANCHOR_ONLY";

export type StructureStepResearchAmbiguousReason =
  | "MULTIPLE_EQUIVALENT_VERSE_RANGES"
  | "MULTIPLE_PARTIAL_OVERLAPS";

export interface ThemeChainMatchedStep {
  readonly themeStepId: string;
  readonly stepNo: number | null;
  readonly rowType: ReviewedThemeStep["rowType"];
  readonly focus: string;
  readonly correspondence: string | null;
  readonly strengthLabel: string | null;
  readonly interpretation: string | null;
  readonly memberAnchors: readonly ThemeChainMemberAnchorProjection[];
  readonly incomingTransitions: ReviewedChapterThemeDetail["incomingTransitions"];
  readonly outgoingTransitions: ReviewedChapterThemeDetail["outgoingTransitions"];
  readonly matchBasis: StructureStepResearchMatchBasis;
  readonly revision: ReviewedThemeRevisionSummary;
}

export type StructureStepResearchResult =
  | {
      readonly kind: "THEME_CHAIN_MATCH";
      readonly step: ThemeChainMatchedStep;
    }
  | {
      readonly kind: "THEME_CHAIN_AMBIGUOUS";
      readonly candidates: readonly {
        readonly themeStepId: string;
        readonly stepNo: number | null;
        readonly matchBasis: StructureStepResearchMatchBasis;
      }[];
      readonly reason: StructureStepResearchAmbiguousReason;
      readonly revision: ReviewedThemeRevisionSummary;
    }
  | {
      readonly kind: "FINGERPRINT_FALLBACK";
      readonly reason: StructureStepResearchFallbackReason;
      readonly revision: ReviewedThemeRevisionSummary | null;
    }
  | {
      readonly kind: "UNAVAILABLE";
      readonly reason: "THEME_CHAIN_READER_NO_DATA" | "THEME_CHAIN_READER_FAILURE" | "INVALID_INPUT_IDENTITY";
      readonly message: string;
    };

interface Candidate {
  readonly step: ReviewedThemeStep;
  readonly score: number;
  readonly basis: StructureStepResearchMatchBasis;
  readonly memberAnchors: readonly ThemeChainMemberAnchorProjection[];
}

function safeInteger(value: unknown, minimum: number, maximum: number = Number.MAX_SAFE_INTEGER): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= minimum && value <= maximum;
}

function inputInvalid(input: StructureStepResearchInput): boolean {
  return typeof input.workCode !== "string" || input.workCode.trim().length === 0 ||
    typeof input.bookCode !== "string" || input.bookCode.trim().length === 0 ||
    !safeInteger(input.chapter, 1) ||
    typeof input.structureStepIdentity !== "string" || input.structureStepIdentity.trim().length === 0 ||
    typeof input.revisionId !== "string" || input.revisionId.trim().length === 0 ||
    !safeInteger(input.structureRange?.startVerse, 1) ||
    !safeInteger(input.structureRange?.endVerse, 1) ||
    input.structureRange.endVerse < input.structureRange.startVerse ||
    input.paneMembers.length === 0;
}

function freezeResult<T>(value: T): T {
  return Object.freeze(value as object) as T;
}

function verseOverlap(
  input: StructureStepResearchInput,
  anchor: ReviewedThemeAnchor,
): { readonly score: number; readonly basis: StructureStepResearchMatchBasis } | null {
  if (anchor.startChapter !== input.chapter || anchor.endChapter !== input.chapter ||
      anchor.bookCode !== input.bookCode) {
    return null;
  }
  if (anchor.workCode !== null && anchor.workCode !== input.workCode) return null;

  const anchorStart = anchor.startVerse;
  const anchorEnd = anchor.endVerse;
  if (anchorStart === null || anchorEnd === null) {
    return null;
  }
  if (anchorStart === input.structureRange.startVerse && anchorEnd === input.structureRange.endVerse) {
    return { score: 4, basis: "EXACT_VERSE_RANGE" };
  }
  if (anchorStart <= input.structureRange.startVerse && anchorEnd >= input.structureRange.endVerse) {
    return { score: 3, basis: "THEME_CHAIN_CONTAINS_STRUCTURE_RANGE" };
  }
  if (input.structureRange.startVerse <= anchorStart && input.structureRange.endVerse >= anchorEnd) {
    return { score: 3, basis: "STRUCTURE_CONTAINS_THEME_CHAIN_RANGE" };
  }
  if (anchorStart <= input.structureRange.endVerse && anchorEnd >= input.structureRange.startVerse) {
    return { score: 1, basis: "PARTIAL_VERSE_OVERLAP" };
  }
  return null;
}

export function resolveStructureStepResearch(
  input: StructureStepResearchInput,
): StructureStepResearchResult {
  if (inputInvalid(input)) {
    return freezeResult({
      kind: "UNAVAILABLE",
      reason: "INVALID_INPUT_IDENTITY",
      message: "Structure Step identity, verse range or pane identity is invalid.",
    });
  }

  const overview = input.themeChainOverview;
  const detail = input.themeChainDetail;
  if (!overview) {
    return freezeResult({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "No published Theme Chain overview was loaded.",
    });
  }
  const revision = overview.dataset.currentRevision;
  if (revision.revisionId !== input.revisionId) {
    return freezeResult({
      kind: "UNAVAILABLE",
      reason: "INVALID_INPUT_IDENTITY",
      message: "The supplied revision identity does not match the loaded Theme Chain revision.",
    });
  }

  const memberById = new Map(overview.members.map((member) => [member.memberId, member]));
  const paneSideByMember = new Map(input.paneMembers.map((pane) => [pane.memberId, pane]));
  if (detail === null) {
    const hasChapter = overview.chapters.some((chapter) =>
      chapter.memberContent.some((content) => {
        const member = memberById.get(content.memberId);
        const pane = paneSideByMember.get(content.memberId);
        return member?.workCode === input.workCode && pane?.workCode === input.workCode &&
          content.chapterNumber === input.chapter;
      }),
    );
    return freezeResult({
      kind: "FINGERPRINT_FALLBACK",
      reason: hasChapter ? "NO_SAFE_THEME_CHAIN_STEP" : "NO_THEME_CHAIN_CHAPTER",
      revision,
    });
  }

  if (detail.sequenceNo < 1 || detail.memberContent.length === 0) {
    return freezeResult({
      kind: "FINGERPRINT_FALLBACK",
      reason: "NO_THEME_CHAIN_CHAPTER",
      revision,
    });
  }

  const candidates: Candidate[] = [];
  for (const step of detail.steps) {
    let score = 0;
    let basis: StructureStepResearchMatchBasis | null = null;
    const memberAnchors: ThemeChainMemberAnchorProjection[] = [];
    let hasCrossChapterOnly = false;
    let mappedMemberCount = 0;

    for (const memberContent of step.memberContent) {
      const member = memberById.get(memberContent.memberId);
      const pane = paneSideByMember.get(memberContent.memberId);
      if (!member || !pane || pane.workCode !== input.workCode ||
          member.workCode !== pane.workCode) {
        continue;
      }
      mappedMemberCount += 1;
      const safeAnchors: ReviewedThemeAnchor[] = [];
      for (const anchor of memberContent.anchors) {
        if (anchor.startChapter !== anchor.endChapter) {
          hasCrossChapterOnly = hasCrossChapterOnly ||
            anchor.startChapter === input.chapter || anchor.endChapter === input.chapter;
          continue;
        }
        if (anchor.startChapter !== input.chapter || anchor.endChapter !== input.chapter ||
            anchor.bookCode !== input.bookCode ||
            (anchor.workCode !== null && anchor.workCode !== input.workCode)) {
          continue;
        }
        safeAnchors.push(anchor);
        const match = verseOverlap(input, anchor);
        if (match && match.score > score) {
          score = match.score;
          basis = match.basis;
        }
      }
      if (safeAnchors.length > 0) {
        memberAnchors.push(freezeResult({
          side: pane.side,
          memberId: member.memberId,
          memberKey: member.memberKey,
          workCode: member.workCode,
          bookCode: member.bookCode,
          anchors: Object.freeze([...safeAnchors]),
        }));
      }
    }

    if (mappedMemberCount === 0) continue;
    if (score > 0 && basis) {
      candidates.push(freezeResult({ step, score, basis, memberAnchors: Object.freeze(memberAnchors) }));
    } else if (hasCrossChapterOnly && memberAnchors.length === 0) {
      // Retain this fact for the fallback decision below.
    }
  }

  if (candidates.length === 0) {
    const mappedStepExists = detail.steps.some((step) =>
      step.memberContent.some((content) => {
        const member = memberById.get(content.memberId);
        const pane = paneSideByMember.get(content.memberId);
        return member && pane && pane.workCode === input.workCode && member.workCode === pane.workCode;
      }),
    );
    if (!mappedStepExists) {
      return freezeResult({
        kind: "FINGERPRINT_FALLBACK",
        reason: "NO_SAFE_MEMBER_MAPPING",
        revision,
      });
    }
    const crossChapterOnly = detail.steps.some((step) =>
      step.memberContent.some((content) =>
        content.anchors.some((anchor) =>
          anchor.startChapter !== anchor.endChapter &&
          (anchor.startChapter === input.chapter || anchor.endChapter === input.chapter),
        ),
      ),
    );
    return freezeResult({
      kind: "FINGERPRINT_FALLBACK",
      reason: crossChapterOnly ? "CROSS_CHAPTER_ANCHOR_ONLY" : "NO_SAFE_THEME_CHAIN_STEP",
      revision,
    });
  }

  const highestScore = Math.max(...candidates.map((candidate) => candidate.score));
  const winners = candidates.filter((candidate) => candidate.score === highestScore);
  if (winners.length > 1) {
    const sameExactOrContained = winners.every((candidate) =>
      candidate.basis === winners[0]!.basis &&
      (candidate.basis === "EXACT_VERSE_RANGE" ||
       candidate.basis === "THEME_CHAIN_CONTAINS_STRUCTURE_RANGE" ||
       candidate.basis === "STRUCTURE_CONTAINS_THEME_CHAIN_RANGE"),
    );
    return freezeResult({
      kind: "THEME_CHAIN_AMBIGUOUS",
      candidates: Object.freeze(winners.map((candidate) => ({
        themeStepId: candidate.step.themeStepId,
        stepNo: candidate.step.stepNo,
        matchBasis: candidate.basis,
      }))),
      reason: sameExactOrContained
        ? "MULTIPLE_EQUIVALENT_VERSE_RANGES"
        : "MULTIPLE_PARTIAL_OVERLAPS",
      revision,
    });
  }

  const winner = winners[0]!;
  return freezeResult({
    kind: "THEME_CHAIN_MATCH",
    step: freezeResult({
      themeStepId: winner.step.themeStepId,
      stepNo: winner.step.stepNo,
      rowType: winner.step.rowType,
      focus: winner.step.focus,
      correspondence: winner.step.correspondence,
      strengthLabel: winner.step.strengthLabel,
      interpretation: winner.step.interpretation,
      memberAnchors: winner.memberAnchors,
      incomingTransitions: detail.incomingTransitions,
      outgoingTransitions: detail.outgoingTransitions,
      matchBasis: winner.basis,
      revision,
    }),
  });
}
