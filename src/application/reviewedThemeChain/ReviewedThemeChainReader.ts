import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeDatasetSummary,
  ReviewedThemeNote,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export interface ReviewedThemeChainReader {
  listDatasets(): Promise<readonly ReviewedThemeDatasetSummary[]>;
  loadOverview(datasetId: string): Promise<ReviewedThemeChainOverview | null>;
  loadChapter(datasetId: string, sequenceNo: number): Promise<ReviewedChapterThemeDetail | null>;
  listNotes(datasetId: string, chapterThemeId?: string): Promise<readonly ReviewedThemeNote[]>;
}
