import type { ReviewedThemeChainReader } from "./ReviewedThemeChainReader.js";
import type { ReviewedThemeChainOverview } from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export function loadReviewedThemeChainOverview(
  reader: ReviewedThemeChainReader,
  datasetId: string,
): Promise<ReviewedThemeChainOverview | null> {
  return reader.loadOverview(datasetId);
}
