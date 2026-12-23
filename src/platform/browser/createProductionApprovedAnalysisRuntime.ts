import {
  createApprovedAnalysisRuntime,
  type ApprovedAnalysisRuntime,
} from "./approvedAnalysisRuntime.js";
import { createBrowserRuthApprovedAnalysisPackageLoader } from "./approved-analysis/ruthApprovedAnalysisPackage.js";
import { createBrowserJohnApprovedAnalysisPackageLoader } from "./approved-analysis/johnApprovedAnalysisPackage.js";
import { createBrowserJohn46ApprovedAnalysisPackageLoader } from "./approved-analysis/john46ApprovedAnalysisPackage.js";

export function createProductionApprovedAnalysisRuntime(input?: {
  readonly ruthLoader?: ReturnType<typeof createBrowserRuthApprovedAnalysisPackageLoader>;
  readonly johnLoader?: ReturnType<typeof createBrowserJohnApprovedAnalysisPackageLoader>;
  readonly john46Loader?: ReturnType<typeof createBrowserJohn46ApprovedAnalysisPackageLoader>;
}): ApprovedAnalysisRuntime {
  return createApprovedAnalysisRuntime([
    input?.ruthLoader ?? createBrowserRuthApprovedAnalysisPackageLoader(),
    input?.johnLoader ?? createBrowserJohnApprovedAnalysisPackageLoader(),
    input?.john46Loader ?? createBrowserJohn46ApprovedAnalysisPackageLoader(),
  ]);
}
