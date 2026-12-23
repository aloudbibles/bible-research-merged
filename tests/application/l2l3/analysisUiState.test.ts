import { describe, expect, it } from "vitest";
import {
  analysisUiStateText,
  resolveAnalysisUiState,
} from "../../../src/application/l2l3/analysisUiState.js";
import { createApprovedAnalysisPackageRegistry } from "../../../src/application/l2l3/approvedAnalysisPackage.js";
import {
  createBrowserJohnApprovedAnalysisPackage,
} from "../../../src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../../src/platform/browser/createBrowserRuthL2L3Pilot.js";
import type { ApprovedAnalysisRuntimeStatus } from "../../../src/application/l2l3/approvedAnalysisPackage.js";

function createScopedRuthRegistry(status: ApprovedAnalysisRuntimeStatus) {
  return createApprovedAnalysisPackageRegistry([], {
    getStatus: () => status,
    applicabilityScope: {
      native: [{ sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
      projected: [{ targetWorkCode: "KJV", sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
    },
  });
}

describe("Theme Chain UI analysis state", () => {
  it("isolates Ruth runtime loading and failure from CUVS John", () => {
    for (const status of ["LOADING", "FAILED"] as const) {
      expect(resolveAnalysisUiState({
        address: { workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 2, startVerse: 6, endVerse: 13 },
        registry: createScopedRuthRegistry(status),
      }).kind).toBe("PACKAGE_NOT_APPLICABLE");
    }
  });

  it("isolates Ruth runtime loading and failure from KJV John projection", () => {
    for (const status of ["LOADING", "FAILED"] as const) {
      expect(resolveAnalysisUiState({
        address: { workCode: "KJV", bookCode: "John", chapter: 1, stepOrder: 3, startVerse: 29, endVerse: 34 },
        registry: createScopedRuthRegistry(status),
      }).kind).toBe("PROJECTION_NOT_AVAILABLE");
    }
  });

  it("applies Ruth runtime loading and failure to native CUVS Ruth", () => {
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5 },
      registry: createScopedRuthRegistry("LOADING"),
    }).kind).toBe("PACKAGE_LOADING");
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5 },
      registry: createScopedRuthRegistry("FAILED"),
    }).kind).toBe("PACKAGE_FAILED");
  });

  it("applies Ruth runtime loading and failure to projected KJV Ruth", () => {
    expect(resolveAnalysisUiState({
      address: { workCode: "KJV", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5 },
      registry: createScopedRuthRegistry("LOADING"),
    }).kind).toBe("PACKAGE_LOADING");
    expect(resolveAnalysisUiState({
      address: { workCode: "KJV", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5 },
      registry: createScopedRuthRegistry("FAILED"),
    }).kind).toBe("PACKAGE_FAILED");
  });

  it("distinguishes ready, approved-empty package behavior, loading, failure and missing Step", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({ workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 3 });
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5 },
      registry: createBrowserRuthL2L3PilotRuntime().registry,
    }).kind).toBe("READY_WITH_RELATIONSHIPS");
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 2, startVerse: 6, endVerse: 13 },
      registry: john.registry,
    }).kind).toBe("READY_WITH_RELATIONSHIPS");
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 99, startVerse: 1, endVerse: 1 },
      registry: createApprovedAnalysisPackageRegistry([]),
    }).kind).toBe("PACKAGE_NOT_APPLICABLE");
  });

  it("uses package-not-applicable and projection-not-available for live John cases", () => {
    const productionRegistry = createBrowserRuthL2L3PilotRuntime().registry;
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 2, startVerse: 6, endVerse: 13 },
      registry: productionRegistry,
    }).kind).toBe("PACKAGE_NOT_APPLICABLE");
    expect(resolveAnalysisUiState({
      address: { workCode: "KJV", bookCode: "John", chapter: 1, stepOrder: 3, startVerse: 29, endVerse: 34 },
      registry: productionRegistry,
    }).kind).toBe("PROJECTION_NOT_AVAILABLE");
  });

  it("resolves isolated John approved-empty and relationship-ready cases", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({ workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 3 });
    const emptyL3 = await john.capability.l3.readForL2Record({
      workCode: "CUVS",
      bookCode: "John",
      chapter: 1,
      l2RecordId: "sha256:2bca25a8fe2445010700a5e7d5f5503869f3a014ebf32c432d283f009f847739",
    });
    expect(emptyL3.relationships).toEqual([]);
    expect(emptyL3.hotspots).toEqual([]);

    const step2 = await john.capability.l2.readStep({ workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 2 });
    const step2L3 = await john.capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "John", chapter: 1, l2RecordId: step2!.recordId,
    });
    expect(step2L3.relationships.length).toBeGreaterThan(0);
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 3, startVerse: 14, endVerse: 18 },
      registry: john.registry,
    }).kind).toBe("APPROVED_EMPTY");
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 2, startVerse: 6, endVerse: 13 },
      registry: john.registry,
    }).kind).toBe("READY_WITH_RELATIONSHIPS");
  });

  it("resolves an exact missing Step from an applicable ready registry", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 99, startVerse: 1, endVerse: 1 },
      registry: john.registry,
    }).kind).toBe("STEP_NOT_FOUND");
  });

  it("classifies CUVS John chapter 4 as outside package scope", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 4, stepOrder: 1,
    });
    expect(resolveAnalysisUiState({
      address: { workCode: "CUVS", bookCode: "John", chapter: 4, stepOrder: 1, startVerse: 1, endVerse: 5 },
      registry: john.registry,
    }).kind).toBe("PACKAGE_NOT_APPLICABLE");
  });

  it("keeps KJV John projection unavailable and KJV native package absent", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    expect(john.registry.findPackage({ sourceWorkCode: "KJV", osisBookCode: "John" })).toBeNull();
    expect(resolveAnalysisUiState({
      address: { workCode: "KJV", bookCode: "John", chapter: 1, stepOrder: 3, startVerse: 29, endVerse: 34 },
      registry: john.registry,
    }).kind).toBe("PROJECTION_NOT_AVAILABLE");
  });

  it("uses structured projection evidence and identifies CUVS source", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    const cuvsPackage = john.registry.findPackage({ sourceWorkCode: "CUVS", osisBookCode: "John" })!;
    const projectionFixture = {
      ...cuvsPackage,
      projectAddress: () => ({
        kind: "AVAILABLE" as const,
        sourceWorkCode: "CUVS",
        sourceAddress: {
          workCode: "CUVS",
          bookCode: "John",
          chapter: 1,
          stepOrder: 3,
          startVerse: 14,
          endVerse: 18,
        },
      }),
    };
    const registry = createApprovedAnalysisPackageRegistry([projectionFixture]);
    expect(resolveAnalysisUiState({
      address: { workCode: "KJV", bookCode: "John", chapter: 1, stepOrder: 3, startVerse: 29, endVerse: 34 },
      registry,
    })).toMatchObject({ kind: "APPROVED_EMPTY", sourceWorkCode: "CUVS" });
  });

  it("provides the exact state-specific text table", () => {
    expect(analysisUiStateText({ kind: "APPROVED_EMPTY" }))
      .toBe("No approved Theme Chain relationships for this Step.");
    expect(analysisUiStateText({ kind: "PACKAGE_NOT_APPLICABLE" }))
      .toBe("No approved Theme Chain analysis is available for this location.");
    expect(analysisUiStateText({ kind: "PACKAGE_LOADING" }))
      .toBe("Loading approved Theme Chain analysis...");
    expect(analysisUiStateText({ kind: "PACKAGE_FAILED" }))
      .toBe("Approved Theme Chain analysis could not be loaded.");
    expect(analysisUiStateText({ kind: "STEP_NOT_FOUND" }))
      .toBe("No approved Theme Chain Step matches this location.");
    expect(analysisUiStateText({ kind: "PROJECTION_NOT_AVAILABLE" }))
      .toBe("No CUVS-sourced Theme Chain projection is available for this KJV Step.");
  });
});
