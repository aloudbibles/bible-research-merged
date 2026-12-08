import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeNote,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import {
  createReviewedThemeChainPresentation,
  type ReviewedThemeChainPresentationInput,
} from "./reviewedThemeChainMapping.js";
import type {
  ThemeChainPresentationModel,
} from "./ThemeChainPresentationModel.js";

export interface ReviewedThemeChainReadModel {
  readonly overview: ReviewedThemeChainOverview;
  readonly chapterDetailsRevisionId: string;
  readonly chapters: readonly ReviewedChapterThemeDetail[];
  readonly notes?: readonly ReviewedThemeNote[];
}

export function presentReviewedThemeChain(
  input: ReviewedThemeChainReadModel,
): ThemeChainPresentationModel {
  const mappedInput: ReviewedThemeChainPresentationInput = {
    overview: input.overview,
    chapterDetailsRevisionId: input.chapterDetailsRevisionId,
    chapters: input.chapters,
    notes: input.notes,
  };
  return createReviewedThemeChainPresentation(mappedInput);
}
