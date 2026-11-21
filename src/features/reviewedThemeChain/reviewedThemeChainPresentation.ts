import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeMember,
  ReviewedThemeResearchStatus,
  ReviewedThemeStep,
  ReviewedThemeStepMemberContent,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export type ReviewedThemeStatusFilter = "ALL" | ReviewedThemeResearchStatus;

export function statusLabel(status: ReviewedThemeResearchStatus): string {
  switch (status) {
    case "STRONG_CANDIDATE": return "强候选";
    case "FROZEN_CANDIDATE": return "冻结候选";
    case "FROZEN": return "冻结";
    case "CANDIDATE": return "候选";
    case "NEEDS_REFINEMENT": return "需完善";
    case "DRAFT": return "草稿";
  }
}

export function defaultMemberProjection(
  members: readonly ReviewedThemeMember[],
): readonly [string, string] | null {
  const ordered = [...members].sort((a, b) => a.canonicalOrder - b.canonicalOrder);
  if (ordered.length < 2) return null;
  return [ordered[0].memberId, ordered[1].memberId];
}

export function swapMemberProjection(
  projection: readonly [string, string],
): readonly [string, string] {
  return [projection[1], projection[0]];
}

export function memberContentFor(
  chapter: ReviewedChapterThemeDetail | ReviewedChapterThemeSummary,
  memberId: string,
) {
  return chapter.memberContent.find((content) => content.memberId === memberId) ?? null;
}

export function stepContentFor(
  step: ReviewedThemeStep,
  memberId: string,
): ReviewedThemeStepMemberContent | null {
  return step.memberContent.find((content) => content.memberId === memberId) ?? null;
}
