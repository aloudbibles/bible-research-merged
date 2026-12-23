import type {
  ApprovedAnalysisPackage,
  ApprovedAnalysisPackageIdentity,
  ApprovedAnalysisPackageRegistry,
  ApprovedAnalysisApplicabilityScope,
  ApprovedAnalysisRuntimeStatus,
} from "../../application/l2l3/approvedAnalysisPackage.js";
import { createApprovedAnalysisPackageRegistry } from "../../application/l2l3/approvedAnalysisPackage.js";

export interface ApprovedAnalysisPackageAsset {
  readonly role: "L2_MANIFEST" | "L2_ARTIFACT" | "L3_MANIFEST" | "L3_PACKAGE";
  readonly raw: string;
  readonly expectedSha256: string;
}

export interface ApprovedAnalysisPackageLoader {
  load(): Promise<ApprovedAnalysisPackage | null>;
  readonly applicabilityScope?: ApprovedAnalysisApplicabilityScope;
}

export type ApprovedAnalysisRuntimeState =
  | { readonly status: "LOADING"; readonly registry: ApprovedAnalysisPackageRegistry }
  | { readonly status: "READY"; readonly registry: ApprovedAnalysisPackageRegistry }
  | { readonly status: "FAILED"; readonly registry: ApprovedAnalysisPackageRegistry };

export interface ApprovedAnalysisRuntime {
  readonly getState: () => ApprovedAnalysisRuntimeState;
  readonly getRegistry: () => ApprovedAnalysisPackageRegistry;
  readonly load: () => Promise<ApprovedAnalysisRuntimeState>;
  readonly dispose: () => Promise<void>;
}

export function createApprovedAnalysisRuntime(
  loaders: readonly ApprovedAnalysisPackageLoader[],
): ApprovedAnalysisRuntime {
  const statuses = new Map<string, ApprovedAnalysisRuntimeStatus>();
  const aggregateListeners = new Set<(status: ApprovedAnalysisRuntimeStatus) => void>();
  let packages: readonly ApprovedAnalysisPackage[] = Object.freeze([]);
  let aggregateStatus: ApprovedAnalysisRuntimeStatus = "LOADING";
  const scopeStatusKey = (input: {
    readonly sourceWorkCode: string;
    readonly osisBookCode: string;
    readonly targetWorkCode?: string;
    readonly chapter?: number;
  }) => input.chapter !== undefined
    ? input.targetWorkCode
      ? `PROJECTED|${input.targetWorkCode}|${input.sourceWorkCode}|${input.osisBookCode}|${input.chapter}`
      : `NATIVE|${input.sourceWorkCode}|${input.osisBookCode}|${input.chapter}`
    : input.targetWorkCode
    ? `PROJECTED|${input.targetWorkCode}|${input.sourceWorkCode}|${input.osisBookCode}`
    : `NATIVE|${input.sourceWorkCode}|${input.osisBookCode}`;

  const combinedScope: ApprovedAnalysisApplicabilityScope = Object.freeze({
    native: Object.freeze(loaders.flatMap((loader) =>
      [...(loader.applicabilityScope?.native ?? [])].map((item) => Object.freeze({ ...item })))),
    projected: Object.freeze(loaders.flatMap((loader) =>
      [...(loader.applicabilityScope?.projected ?? [])].map((item) => Object.freeze({ ...item })))),
  });
  for (const item of combinedScope.native) {
    if (item.chapterRange) {
      for (let chapter = item.chapterRange.startChapter; chapter <= item.chapterRange.endChapter; chapter++) {
        statuses.set(`NATIVE|${item.sourceWorkCode}|${item.osisBookCode}|${chapter}`, "LOADING");
      }
    } else {
      statuses.set(`NATIVE|${item.sourceWorkCode}|${item.osisBookCode}`, "LOADING");
    }
  }
  for (const item of combinedScope.projected) {
    if (item.chapterRange) {
      for (let chapter = item.chapterRange.startChapter; chapter <= item.chapterRange.endChapter; chapter++) {
        statuses.set(`PROJECTED|${item.targetWorkCode}|${item.sourceWorkCode}|${item.osisBookCode}|${chapter}`, "LOADING");
      }
    } else {
      statuses.set(`PROJECTED|${item.targetWorkCode}|${item.sourceWorkCode}|${item.osisBookCode}`, "LOADING");
    }
  }
  const registry = createApprovedAnalysisPackageRegistry(packages, {
    getStatus: () => aggregateStatus,
    applicabilityScope: combinedScope,
    subscribe: (listener) => {
      aggregateListeners.add(listener);
      return () => { aggregateListeners.delete(listener); };
    },
    getStatusForScope: (input) => {
      const exact = statuses.get(scopeStatusKey(input));
      if (exact !== undefined) return exact;
      if (input.chapter !== undefined) {
        const unboundedKey = input.targetWorkCode
          ? `PROJECTED|${input.targetWorkCode}|${input.sourceWorkCode}|${input.osisBookCode}`
          : `NATIVE|${input.sourceWorkCode}|${input.osisBookCode}`;
        return statuses.get(unboundedKey) ?? null;
      }
      return null;
    },
  });
  let state: ApprovedAnalysisRuntimeState = Object.freeze({
    status: "LOADING",
    ...( { registry } as { registry: ApprovedAnalysisPackageRegistry }),
  });
  let loading: Promise<ApprovedAnalysisRuntimeState> | null = null;

  const notifyAggregateStatus = () => {
    for (const listener of aggregateListeners) listener(aggregateStatus);
  };
  const setScopeStatus = (
    scope: ApprovedAnalysisApplicabilityScope | undefined,
    status: ApprovedAnalysisRuntimeStatus,
  ) => {
    if (!scope) return;
    for (const item of scope.native) {
      if (item.chapterRange) {
        for (let chapter = item.chapterRange.startChapter; chapter <= item.chapterRange.endChapter; chapter++) {
          statuses.set(`NATIVE|${item.sourceWorkCode}|${item.osisBookCode}|${chapter}`, status);
        }
      } else {
        statuses.set(`NATIVE|${item.sourceWorkCode}|${item.osisBookCode}`, status);
      }
    }
    for (const item of scope.projected) {
      if (item.chapterRange) {
        for (let chapter = item.chapterRange.startChapter; chapter <= item.chapterRange.endChapter; chapter++) {
          statuses.set(`PROJECTED|${item.targetWorkCode}|${item.sourceWorkCode}|${item.osisBookCode}|${chapter}`, status);
        }
      } else {
        statuses.set(`PROJECTED|${item.targetWorkCode}|${item.sourceWorkCode}|${item.osisBookCode}`, status);
      }
    }
  };
  const publishPackages = (nextPackages: readonly ApprovedAnalysisPackage[]) => {
    const identities = new Set<string>();
    const applicability = new Set<string>();
    for (const packageValue of nextPackages) {
      if (identities.has(packageValue.identity.packageId)) {
        throw new Error("Approved analysis runtime: duplicate packageId.");
      }
      identities.add(packageValue.identity.packageId);
      const range = packageValue.chapterRange;
      const key = range
        ? `${packageValue.identity.sourceWorkCode}|${packageValue.identity.osisBookCode}|${range.startChapter}-${range.endChapter}`
        : `${packageValue.identity.sourceWorkCode}|${packageValue.identity.osisBookCode}`;
      if (applicability.has(key)) {
        throw new Error("Approved analysis runtime: duplicate package applicability.");
      }
      applicability.add(key);
    }
    const nextSet = Object.freeze(
      [...nextPackages].sort((a, b) =>
        a.identity.packageId.localeCompare(b.identity.packageId)),
    );
    registry.replacePackages(nextSet);
    packages = nextSet;
  };

  const load = () => (loading ??= (async () => {
    for (const loader of loaders) {
      setScopeStatus(loader.applicabilityScope, "LOADING");
    }
    aggregateStatus = loaders.length === 0 ? "READY" : "LOADING";
    notifyAggregateStatus();

    await Promise.all(loaders.map(async (loader) => {
      const scope = loader.applicabilityScope;
      try {
        const packageValue = await loader.load();
        if (packageValue) {
          setScopeStatus(scope, "READY");
          publishPackages([
            ...packages.filter((existing) =>
              existing.identity.packageId !== packageValue.identity.packageId),
            packageValue,
          ]);
        } else {
          setScopeStatus(scope, "FAILED");
        }
      } catch {
        setScopeStatus(scope, "FAILED");
      }
      const values = [...statuses.values()];
      aggregateStatus = values.includes("LOADING")
        ? "LOADING"
        : values.includes("READY")
          ? "READY"
          : "FAILED";
      notifyAggregateStatus();
    }));
    const values = [...statuses.values()];
    aggregateStatus = values.includes("LOADING")
      ? "LOADING"
      : values.includes("READY")
        ? "READY"
        : "FAILED";
    if (packages.length > 0) {
      state = Object.freeze({ status: "READY", registry });
    } else if (aggregateStatus === "LOADING") {
      state = Object.freeze({ status: "LOADING", registry });
    } else {
      state = Object.freeze({ status: "FAILED", registry });
    }
    return state;
  })());
  return Object.freeze({
    getState: () => state,
    getRegistry: () => registry,
    load,
    dispose: async () => undefined,
  });
}

export type { ApprovedAnalysisPackageIdentity };

export const createBrowserApprovedAnalysisRuntime = createApprovedAnalysisRuntime;
