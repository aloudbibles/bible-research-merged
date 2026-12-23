import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  createBrowserJohnApprovedAnalysisPackage,
  JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES,
} from "../../../src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.js";
import {
  createApprovedAnalysisPackageRegistry,
} from "../../../src/application/l2l3/approvedAnalysisPackage.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../../src/platform/browser/createBrowserRuthL2L3Pilot.js";
import { createProductionApprovedAnalysisRuntime } from "../../../src/platform/browser/createProductionApprovedAnalysisRuntime.js";
import { createBrowserJohnApprovedAnalysisPackageLoader } from "../../../src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.js";
import {
  createApprovedAnalysisRuntime,
  type ApprovedAnalysisPackageLoader,
} from "../../../src/platform/browser/approvedAnalysisRuntime.js";
import type { ApprovedAnalysisPackage } from "../../../src/application/l2l3/approvedAnalysisPackage.js";

describe("John 1-3 production registration readiness", () => {
  it("registers John and Ruth in normal production composition", async () => {
    const main = readFileSync("src/main.tsx", "utf8");
    expect(main).toContain("createProductionApprovedAnalysisRuntime");
    expect(main).toContain("approvedAnalysisRuntime.getRegistry()");
    const production = createProductionApprovedAnalysisRuntime();
    await production.load();
    expect(production.getRegistry().findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    })?.identity.packageId).toBe("BRM-L2-L3-RUTH-1-4-PILOT-01");
    expect(production.getRegistry().findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
      chapter: 1,
    })?.identity.packageId).toBe("brm.analysis.cuvs.john.1-3");
    expect(production.getRegistry().findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
      chapter: 4,
    })?.identity.packageId).toBe("brm-john-4-6-l3-approved-v1");
  });

  it("loads John and Ruth as isolated CUVS packages", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    const ruth = createBrowserRuthL2L3PilotRuntime();

    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });

    const johnPackage = john.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
    });
    const ruthPackage = ruth.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    });

    expect(john.getState()).toBe("READY");
    expect(johnPackage?.identity.packageId).toBe("brm.analysis.cuvs.john.1-3");
    expect(ruthPackage?.identity.packageId).toBe("BRM-L2-L3-RUTH-1-4-PILOT-01");

    const forward = createApprovedAnalysisPackageRegistry([ruthPackage!, johnPackage!]);
    expect(forward.findPackage({ sourceWorkCode: "CUVS", osisBookCode: "John" }))
      .toBe(johnPackage);
    expect(forward.findPackage({ sourceWorkCode: "CUVS", osisBookCode: "Ruth" }))
      .toBe(ruthPackage);

    const reverse = createApprovedAnalysisPackageRegistry([johnPackage!, ruthPackage!]);
    expect(reverse.findPackage({ sourceWorkCode: "CUVS", osisBookCode: "John" }))
      .toBe(johnPackage);
    expect(reverse.findPackage({ sourceWorkCode: "CUVS", osisBookCode: "Ruth" }))
      .toBe(ruthPackage);
  });

  it("preserves Ruth when John fails and publishes package-set change", async () => {
    const johnFailure: ApprovedAnalysisPackageLoader = {
      applicabilityScope: {
        native: [{ sourceWorkCode: "CUVS", osisBookCode: "John" }],
        projected: [],
      },
      async load() { return null; },
    };
    const production = createProductionApprovedAnalysisRuntime({
      johnLoader: johnFailure,
      john46Loader: johnFailure,
    });
    const published: readonly (readonly { readonly identity: { readonly packageId: string } }[])[] = [];
    production.getRegistry().subscribePackages((nextPackages) => {
      published.push(nextPackages);
    });
    await production.load();
    expect(production.getRegistry().findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    })).not.toBeNull();
    expect(production.getRegistry().findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
      chapter: 4,
    })).toBeNull();
    expect(production.getRegistry().getStatusForScope({
      sourceWorkCode: "CUVS", osisBookCode: "John",
    })).toBe("FAILED");
    expect(published).toHaveLength(1);
    expect(published[0]?.map((item) => item.identity.packageId))
      .toEqual(["BRM-L2-L3-RUTH-1-4-PILOT-01"]);
  });

  it("publishes Ruth then John exactly once and in deterministic identity order", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    const johnPackage = john.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
    });
    const ruth = createBrowserRuthL2L3PilotRuntime();
    await ruth.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    });
    const ruthPackage = ruth.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    });
    expect(johnPackage).not.toBeNull();
    expect(ruthPackage).not.toBeNull();

    let resolveRuth!: (packageValue: ApprovedAnalysisPackage | null) => void;
    let resolveJohn!: (packageValue: ApprovedAnalysisPackage | null) => void;
    const ruthLoader: ApprovedAnalysisPackageLoader = {
      applicabilityScope: {
        native: [{ sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
        projected: [{ targetWorkCode: "KJV", sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
      },
      load: () => new Promise((resolve) => { resolveRuth = resolve; }),
    };
    const johnLoader: ApprovedAnalysisPackageLoader = {
      applicabilityScope: {
        native: [{ sourceWorkCode: "CUVS", osisBookCode: "John" }],
        projected: [],
      },
      load: () => new Promise((resolve) => { resolveJohn = resolve; }),
    };
    const runtime = createApprovedAnalysisRuntime([ruthLoader, johnLoader]);
    const observed: string[][] = [];
    runtime.getRegistry().subscribePackages((nextPackages) => {
      observed.push(nextPackages.map((item) => item.identity.packageId));
    });

    const pending = runtime.load();
    resolveRuth(ruthPackage!);
    await vi.waitFor(() => expect(observed).toEqual([
      ["BRM-L2-L3-RUTH-1-4-PILOT-01"],
    ]));

    resolveJohn(johnPackage!);
    await pending;

    expect(observed).toEqual([
      ["BRM-L2-L3-RUTH-1-4-PILOT-01"],
      ["BRM-L2-L3-RUTH-1-4-PILOT-01", "brm.analysis.cuvs.john.1-3"],
    ]);
  });

  it("preserves John when Ruth fails", async () => {
    const ruthFailure: ApprovedAnalysisPackageLoader = {
      applicabilityScope: {
        native: [{ sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
        projected: [{ targetWorkCode: "KJV", sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
      },
      async load() { return null; },
    };
    const production = createProductionApprovedAnalysisRuntime({
      ruthLoader: ruthFailure,
    });
    await production.load();
    expect(production.getRegistry().findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
      chapter: 1,
    })).not.toBeNull();
    expect(production.getRegistry().findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    })).toBeNull();
    expect(production.getRegistry().getStatusForScope({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    })).toBe("FAILED");
  });

  it("reports loading independently and both failures without affecting unknown scopes", async () => {
    let resolveJohn: ((value: never) => void) | undefined;
    const johnLoading: ApprovedAnalysisPackageLoader = {
      applicabilityScope: {
        native: [{ sourceWorkCode: "CUVS", osisBookCode: "John" }],
        projected: [],
      },
      load: () => new Promise((resolve) => {
        resolveJohn = () => resolve(null as never);
      }),
    };
    const production = createProductionApprovedAnalysisRuntime({
      johnLoader: johnLoading,
      ruthLoader: {
        applicabilityScope: {
          native: [{ sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
          projected: [],
        },
        async load() { return null; },
      },
    });
    const pending = production.load();
    expect(production.getRegistry().getStatusForScope({
      sourceWorkCode: "CUVS", osisBookCode: "John",
    })).toBe("LOADING");
    expect(production.getRegistry().getStatusForScope({
      sourceWorkCode: "TEST", osisBookCode: "Unknown",
    })).toBeNull();
    resolveJohn?.();
    await pending;
  });

  it("rejects duplicate package IDs and duplicate CUVS/John applicability", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    const johnPackage = john.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
    });
    expect(johnPackage).not.toBeNull();

    const duplicateId = {
      ...johnPackage!,
      identity: {
        ...johnPackage!.identity,
        osisBookCode: "Ruth",
      },
    };
    expect(() => createApprovedAnalysisPackageRegistry([
      johnPackage!,
      duplicateId,
    ])).toThrow(/duplicate packageId/u);

    const conflictingApplicability = {
      ...johnPackage!,
      identity: {
        ...johnPackage!.identity,
        packageId: "brm.analysis.cuvs.john.1-3-readiness-conflict",
      },
    };
    expect(() => createApprovedAnalysisPackageRegistry([
      johnPackage!,
      conflictingApplicability,
    ])).toThrow(/overlapping package chapter ranges/u);
  });

  it("keeps startup failure isolated and fail closed", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage({
      l2Artifact1: "{",
      l2Artifact2: readFileSync("assets/l2-l3-pilot/john-1-3/john-2.l2.json", "utf8"),
      l2Artifact3: readFileSync("assets/l2-l3-pilot/john-1-3/john-3.l2.json", "utf8"),
      l2Manifest: readFileSync("assets/l2-l3-pilot/john-1-3/l2-approval-manifest.json", "utf8"),
      l3Package: readFileSync("assets/l2-l3-pilot/john-1-3/john-1-3.l3.json", "utf8"),
      l3Manifest: readFileSync("assets/l2-l3-pilot/john-1-3/l3-approval-manifest.json", "utf8"),
      packageManifest: readFileSync("assets/l2-l3-pilot/john-1-3/approved-analysis-package.manifest.json", "utf8"),
    });

    expect(await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    })).toBeNull();
    expect(john.getState()).toBe("FAILED");
    expect(john.registry.listPackages()).toEqual([]);

    const ruth = createBrowserRuthL2L3PilotRuntime();
    await ruth.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    });
    expect(ruth.getState()).toBe("READY");
  });

  it("keeps KJV native and projected behavior closed for John package creation", () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    expect(john.registry.findPackage({
      sourceWorkCode: "KJV", osisBookCode: "John",
    })).toBeNull();
  });

  it("pins all approved browser asset identities", () => {
    expect(JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES).toEqual({
      l2Artifact1: "8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae",
      l2Artifact2: "f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae",
      l2Artifact3: "9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3",
      l2Manifest: "224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6",
      l3Package: "2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d",
      l3Manifest: "5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6",
      packageManifest: "72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e",
    });
  });

  it("preserves a frozen catalog across repeated reads", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    for (let index = 0; index < 20; index++) {
      await john.capability.l2.readStep({
        workCode: "CUVS", bookCode: "John", chapter: 2, stepOrder: 3,
      });
    }
    expect(john.getState()).toBe("READY");
    expect(john.capability.approvedStepCatalog.entries).toHaveLength(16);
    expect(Object.isFrozen(john.capability.approvedStepCatalog.entries)).toBe(true);
  });
});
