import type {
  ApprovedAnalysisPackageRegistry,
  ApprovedAnalysisRuntimeStatus,
  CanonicalStepAddress,
} from "./approvedAnalysisPackage.js";

export type AnalysisUiState =
  | { readonly kind: "READY_WITH_RELATIONSHIPS"; readonly sourceWorkCode?: string }
  | { readonly kind: "APPROVED_EMPTY"; readonly sourceWorkCode?: string }
  | { readonly kind: "PACKAGE_NOT_APPLICABLE" }
  | { readonly kind: "PACKAGE_LOADING" }
  | { readonly kind: "PACKAGE_FAILED" }
  | { readonly kind: "STEP_NOT_FOUND" }
  | { readonly kind: "PROJECTION_NOT_AVAILABLE"; readonly sourceWorkCode?: "CUVS" };

export interface AnalysisUiAddress extends CanonicalStepAddress {}

export type AnalysisProjectionLookupResult =
  | {
      readonly kind: "AVAILABLE";
      readonly sourceWorkCode: string;
      readonly sourceAddress: CanonicalStepAddress;
    }
  | { readonly kind: "NOT_AVAILABLE" };

export function analysisUiStateText(state: AnalysisUiState): string {
  switch (state.kind) {
    case "READY_WITH_RELATIONSHIPS":
      return "";
    case "APPROVED_EMPTY":
      return "No approved Theme Chain relationships for this Step.";
    case "PACKAGE_NOT_APPLICABLE":
      return "No approved Theme Chain analysis is available for this location.";
    case "PACKAGE_LOADING":
      return "Loading approved Theme Chain analysis...";
    case "PACKAGE_FAILED":
      return "Approved Theme Chain analysis could not be loaded.";
    case "STEP_NOT_FOUND":
      return "No approved Theme Chain Step matches this location.";
    case "PROJECTION_NOT_AVAILABLE":
      return "No CUVS-sourced Theme Chain projection is available for this KJV Step.";
  }
}

export function resolveAnalysisUiState(input: {
  readonly address: AnalysisUiAddress;
  readonly registry?: ApprovedAnalysisPackageRegistry;
  readonly runtimeStatus?: ApprovedAnalysisRuntimeStatus;
  readonly projectionLookup?: AnalysisProjectionLookupResult;
}): AnalysisUiState {
  const registry = input.registry;
  if (!registry) return Object.freeze({ kind: "PACKAGE_NOT_APPLICABLE" });

  const runtimeStatus = input.runtimeStatus ?? registry.getRuntimeStatus();
  const scope = registry.getApplicabilityScope();
  const nativeApplicable = scope.native.length > 0
    ? scope.native.some((item) =>
        item.sourceWorkCode === input.address.workCode &&
        item.osisBookCode === input.address.bookCode &&
        (!item.chapterRange ||
          (input.address.chapter >= item.chapterRange.startChapter &&
           input.address.chapter <= item.chapterRange.endChapter)))
    : registry.findPackage({
        sourceWorkCode: input.address.workCode,
        osisBookCode: input.address.bookCode,
        chapter: input.address.chapter,
      }) !== null;
  const projectedApplicable = scope.projected.length > 0
    ? scope.projected.some((item) =>
        item.targetWorkCode === input.address.workCode &&
        item.sourceWorkCode === "CUVS" &&
        item.osisBookCode === input.address.bookCode &&
        (!item.chapterRange ||
          (input.address.chapter >= item.chapterRange.startChapter &&
           input.address.chapter <= item.chapterRange.endChapter)))
    : input.address.workCode === "KJV" &&
      registry.findPackage({
        sourceWorkCode: "CUVS",
        osisBookCode: input.address.bookCode,
        chapter: input.address.chapter,
      }) !== null;

  const nativeScopeStatus = nativeApplicable
    ? registry.getStatusForScope({
        sourceWorkCode: input.address.workCode,
        osisBookCode: input.address.bookCode,
        chapter: input.address.chapter,
      })
    : null;
  const projectedScopeStatus = projectedApplicable
    ? registry.getStatusForScope({
        sourceWorkCode: "CUVS",
        osisBookCode: input.address.bookCode,
        targetWorkCode: input.address.workCode,
        chapter: input.address.chapter,
      })
    : null;
  const applicableScopeStatus = nativeScopeStatus ?? projectedScopeStatus;
  if (applicableScopeStatus === "FAILED") {
    return Object.freeze({ kind: "PACKAGE_FAILED" });
  }
  if (applicableScopeStatus === "LOADING") {
    return Object.freeze({ kind: "PACKAGE_LOADING" });
  }

  if (runtimeStatus === "FAILED" || runtimeStatus === "LOADING") {
    if (nativeApplicable || projectedApplicable) {
      return Object.freeze({
        kind: runtimeStatus === "FAILED" ? "PACKAGE_FAILED" : "PACKAGE_LOADING",
      });
    }
  }

  const nativePackage = registry.findPackage({
    sourceWorkCode: input.address.workCode,
    osisBookCode: input.address.bookCode,
    chapter: input.address.chapter,
  });
  if (nativePackage) {
    if (nativePackage.runtimeStatus === "FAILED") return Object.freeze({ kind: "PACKAGE_FAILED" });
    if (nativePackage.runtimeStatus === "LOADING") return Object.freeze({ kind: "PACKAGE_LOADING" });
    const exact = nativePackage.stepCatalog.findExact(input.address);
    return exact
      ? exact.l2RecordId && nativePackage.approvedEmptyRecordIds?.includes(exact.l2RecordId)
        ? Object.freeze({ kind: "APPROVED_EMPTY", sourceWorkCode: nativePackage.identity.sourceWorkCode })
        : Object.freeze({ kind: "READY_WITH_RELATIONSHIPS", sourceWorkCode: nativePackage.identity.sourceWorkCode })
      : Object.freeze({ kind: "STEP_NOT_FOUND" });
  }

  if (input.address.workCode === "KJV") {
    const projectedPackage = registry.findPackage({
      sourceWorkCode: "CUVS",
      osisBookCode: input.address.bookCode,
      chapter: input.address.chapter,
    });
    if (projectedPackage) {
      if (projectedPackage.runtimeStatus === "FAILED") return Object.freeze({ kind: "PACKAGE_FAILED" });
      if (projectedPackage.runtimeStatus === "LOADING") return Object.freeze({ kind: "PACKAGE_LOADING" });
      const lookup = input.projectionLookup ??
        (projectedPackage.projectAddress
          ? projectedPackage.projectAddress(input.address)
          : undefined);
      if (lookup?.kind === "AVAILABLE" && lookup.sourceWorkCode === "CUVS") {
        const exact = projectedPackage.stepCatalog.findExact(lookup.sourceAddress);
        if (exact) {
          return exact.l2RecordId && projectedPackage.approvedEmptyRecordIds?.includes(exact.l2RecordId)
            ? Object.freeze({ kind: "APPROVED_EMPTY", sourceWorkCode: "CUVS" })
            : Object.freeze({ kind: "READY_WITH_RELATIONSHIPS", sourceWorkCode: "CUVS" });
        }
      }
    }
    return Object.freeze({ kind: "PROJECTION_NOT_AVAILABLE", sourceWorkCode: "CUVS" });
  }

  return Object.freeze({ kind: "PACKAGE_NOT_APPLICABLE" });
}

