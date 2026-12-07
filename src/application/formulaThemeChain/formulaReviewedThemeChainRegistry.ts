export interface FormulaReviewedThemeChainBinding {
  readonly formulaCode: string;
  readonly reviewedThemeDatasetId: string;
}

export const formulaReviewedThemeChainRegistry: readonly FormulaReviewedThemeChainBinding[] =
  Object.freeze([
    Object.freeze({
      formulaCode: "n+644",
      reviewedThemeDatasetId: "dataset:mark-2kings-1-16",
    }),
    Object.freeze({
      formulaCode: "n+737",
      reviewedThemeDatasetId: "dataset:luke-1samuel-1-21",
    }),
  ]);

export function findReviewedThemeDatasetIdForFormula(
  formulaCode: string,
): string | null {
  return formulaReviewedThemeChainRegistry.find(
    (binding) => binding.formulaCode === formulaCode,
  )?.reviewedThemeDatasetId ?? null;
}

export function findFormulaCodeForReviewedThemeDataset(
  datasetId: string,
): string | null {
  return formulaReviewedThemeChainRegistry.find(
    (binding) => binding.reviewedThemeDatasetId === datasetId,
  )?.formulaCode ?? null;
}
