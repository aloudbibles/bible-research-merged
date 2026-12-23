import type { ReviewedThemeChainReader } from "./ReviewedThemeChainReader.js";
import type { ReviewedChapterThemeDetail } from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export function loadReviewedThemeChainChapter(
  reader: ReviewedThemeChainReader,
  datasetId: string,
  sequenceNo: number,
): Promise<ReviewedChapterThemeDetail | null> {
  return reader.loadChapter(datasetId, sequenceNo);
}
