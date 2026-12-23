import type { ReviewedChapterThemeDetail } from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";

export type ChapterPairEvaluationStatus =
  | "effective"
  | "partial"
  | "no-link-observed"
  | "unexamined"
  | "contested";

export interface FormulaChapterIdentity {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
}

export interface FormulaChapterPairEvaluation {
  readonly id: string;
  readonly formulaId: string;
  readonly left: FormulaChapterIdentity;
  readonly right: FormulaChapterIdentity;
  readonly evaluationStatus: ChapterPairEvaluationStatus;
  readonly sourceThemeChainRevisionId: string;
  readonly sourceThemeChainStatus: "STRONG_CANDIDATE";
  readonly reviewProvenance: string;
  readonly sharedThemeCount: number;
}

export interface FormulaChapterPairDetail {
  readonly evaluation: FormulaChapterPairEvaluation;
  readonly chapterDetail: ReviewedChapterThemeDetail;
}

export interface FormulaChapterPairCoverageSummary {
  readonly registeredPairs: number;
  readonly evaluatedPairs: number;
  readonly effectivePairs: number;
  readonly partialPairs: number;
  readonly noLinkObservedPairs: number;
  readonly unexaminedPairs: number;
  readonly contestedPairs: number;
}

export interface FormulaChapterPairCapability {
  listEvaluations(
    formulaId: string,
    signal?: AbortSignal,
  ): Promise<readonly FormulaChapterPairEvaluation[]>;
  getCoverageSummary(
    formulaId: string,
    signal?: AbortSignal,
  ): Promise<FormulaChapterPairCoverageSummary>;
  getPairDetail(
    pairId: string,
    signal?: AbortSignal,
  ): Promise<FormulaChapterPairDetail | null>;
}
