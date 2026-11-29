import type {
  ApprovedAnalysisPackage,
  ApprovedAnalysisPackageIdentity,
  ApprovedAnalysisPackageRegistry,
} from "../../application/l2l3/approvedAnalysisPackage.js";
import { createApprovedAnalysisPackageRegistry } from "../../application/l2l3/approvedAnalysisPackage.js";

export interface ApprovedAnalysisPackageAsset {
  readonly role: "L2_MANIFEST" | "L2_ARTIFACT" | "L3_MANIFEST" | "L3_PACKAGE";
  readonly raw: string;
  readonly expectedSha256: string;
}

export interface ApprovedAnalysisPackageLoader {
  load(): Promise<ApprovedAnalysisPackage | null>;
}

export type ApprovedAnalysisRuntimeState =
  | { readonly status: "LOADING" }
  | { readonly status: "READY"; readonly registry: ApprovedAnalysisPackageRegistry }
  | { readonly status: "FAILED"; readonly registry: ApprovedAnalysisPackageRegistry };

export interface ApprovedAnalysisRuntime {
  readonly getState: () => ApprovedAnalysisRuntimeState;
  readonly load: () => Promise<ApprovedAnalysisRuntimeState>;
  readonly dispose: () => Promise<void>;
}

export function createApprovedAnalysisRuntime(
  loaders: readonly ApprovedAnalysisPackageLoader[],
): ApprovedAnalysisRuntime {
  let state: ApprovedAnalysisRuntimeState = Object.freeze({
    status: "LOADING",
  });
  let loading: Promise<ApprovedAnalysisRuntimeState> | null = null;
  const emptyRegistry = createApprovedAnalysisPackageRegistry([]);
  const load = () => (loading ??= (async () => {
    const packages: ApprovedAnalysisPackage[] = [];
    for (const loader of loaders) {
      try {
        const packageValue = await loader.load();
        if (packageValue) packages.push(packageValue);
      } catch {
        continue;
      }
    }
    if (packages.length === loaders.length) {
      const registry = createApprovedAnalysisPackageRegistry(packages);
      state = Object.freeze({ status: "READY", registry });
    } else {
      state = Object.freeze({ status: "FAILED", registry: emptyRegistry });
    }
    return state;
  })());
  return Object.freeze({
    getState: () => state,
    load,
    dispose: async () => undefined,
  });
}

export type { ApprovedAnalysisPackageIdentity };

export const createBrowserApprovedAnalysisRuntime = createApprovedAnalysisRuntime;
