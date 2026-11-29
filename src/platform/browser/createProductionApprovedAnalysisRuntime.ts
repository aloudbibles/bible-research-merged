import {
  createApprovedAnalysisRuntime,
  type ApprovedAnalysisRuntime,
} from "./approvedAnalysisRuntime.js";
import { createBrowserRuthApprovedAnalysisPackageLoader } from "./approved-analysis/ruthApprovedAnalysisPackage.js";
import { createBrowserJohnApprovedAnalysisPackageLoader } from "./approved-analysis/johnApprovedAnalysisPackage.js";

export function createProductionApprovedAnalysisRuntime(input?: {
  readonly ruthLoader?: ReturnType<typeof createBrowserRuthApprovedAnalysisPackageLoader>;
  readonly johnLoader?: ReturnType<typeof createBrowserJohnApprovedAnalysisPackageLoader>;
}): ApprovedAnalysisRuntime {
  return createApprovedAnalysisRuntime([
    input?.ruthLoader ?? createBrowserRuthApprovedAnalysisPackageLoader(),
    input?.johnLoader ?? createBrowserJohnApprovedAnalysisPackageLoader(),
  ]);
}
