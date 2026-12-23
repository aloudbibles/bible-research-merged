import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES,
  JOHN_APPROVED_EMPTY_RECORD_IDS,
  createBrowserJohnApprovedAnalysisPackage,
  type JohnL2L3RawAssets,
} from "../../../src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.js";
import {
  createApprovedAnalysisPackageRegistry,
} from "../../../src/application/l2l3/approvedAnalysisPackage.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../../src/platform/browser/createBrowserRuthL2L3Pilot.js";
import {
  createAnalysisProjectionPolicy,
} from "../../../src/application/l2l3/crossWorkAnalysisAdapter.js";
import { parseCrossWorkFingerprintGuide } from "../../../src/application/fingerprint/crossWorkFingerprintProjection.js";

const ASSET_DIR = "assets/l2-l3-pilot/john-1-3/";

function readAssets(): JohnL2L3RawAssets {
  return {
    l2Artifact1: readFileSync(ASSET_DIR + "john-1.l2.json", "utf8"),
    l2Artifact2: readFileSync(ASSET_DIR + "john-2.l2.json", "utf8"),
    l2Artifact3: readFileSync(ASSET_DIR + "john-3.l2.json", "utf8"),
    l2Manifest: readFileSync(ASSET_DIR + "l2-approval-manifest.json", "utf8"),
    l3Package: readFileSync(ASSET_DIR + "john-1-3.l3.json", "utf8"),
    l3Manifest: readFileSync(ASSET_DIR + "l3-approval-manifest.json", "utf8"),
    packageManifest: readFileSync(ASSET_DIR + "approved-analysis-package.manifest.json", "utf8"),
  };
}

const ALL_JOHN_STEPS = [
  [1, 1, 1, 5], [1, 2, 6, 13], [1, 3, 14, 18], [1, 4, 19, 28],
  [1, 5, 29, 34], [1, 6, 35, 42], [1, 7, 43, 51],
  [2, 1, 1, 11], [2, 2, 12, 12], [2, 3, 13, 22], [2, 4, 23, 25],
  [3, 1, 1, 8], [3, 2, 9, 15], [3, 3, 16, 21],
  [3, 4, 22, 30], [3, 5, 31, 36],
] as const;

describe("browser John 1-3 approved analysis read model", () => {
  it("loads the exact package manifest, assets and 16-Step catalog", async () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage();
    const l2 = await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    expect(runtime.getState()).toBe("READY");
    expect(l2?.sourceRange).toBe("John 1:1-5");
    expect(runtime.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
    })?.identity).toMatchObject({
      packageId: "brm.analysis.cuvs.john.1-3",
      sourceWorkCode: "CUVS",
      osisBookCode: "John",
      bookNumber: 43,
      contractVersion: "V1",
    });
    expect(runtime.capability.approvedStepCatalog.entries).toHaveLength(16);
    for (const chapter of [1, 2, 3] as const) {
      const steps = runtime.capability.approvedStepCatalog.entries
        .filter((entry) => entry.chapter === chapter)
        .map((entry) => entry.stepOrder);
      expect(steps).toEqual(chapter === 1 ? [1, 2, 3, 4, 5, 6, 7] :
        chapter === 2 ? [1, 2, 3, 4] : [1, 2, 3, 4, 5]);
    }
  });

  it("resolves every exact canonical range to the expected L2 Record ID", async () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage();
    const manifest = JSON.parse(readAssets().packageManifest) as {
      l2_catalog_evidence: { orderedInventory: readonly { l2RecordId: string }[] };
    };
    for (let index = 0; index < ALL_JOHN_STEPS.length; index++) {
      const [chapter, stepOrder, startVerse, endVerse] = ALL_JOHN_STEPS[index]!;
      const l2 = await runtime.capability.l2.readStep({
        workCode: "CUVS", bookCode: "John", chapter, stepOrder,
      });
      expect(l2).toMatchObject({
        workCode: "CUVS", bookCode: "John", chapter, stepOrder,
        startVerse, endVerse,
        recordId: manifest.l2_catalog_evidence.orderedInventory[index]!.l2RecordId,
      });
    }
  });

  it("returns 10 referenced L3 sets and 6 successful approved-empty sets", async () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage();
    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    const referenced = new Set<string>();
    for (const entry of runtime.capability.approvedStepCatalog.entries) {
      const l3 = await runtime.capability.l3.readForL2Record({
        workCode: "CUVS", bookCode: "John", chapter: entry.chapter,
        l2RecordId: entry.l2RecordId,
      });
      expect(l3.supportingL2RecordId).toBe(entry.l2RecordId);
      expect(l3.hasApprovedPackage).toBe(true);
      if (l3.relationships.length > 0 || l3.hotspots.length > 0) {
        referenced.add(entry.l2RecordId);
      }
    }
    expect(referenced.size).toBe(10);
    expect(JOHN_APPROVED_EMPTY_RECORD_IDS).toHaveLength(6);
  });

  it("binds the John 3 Step 1 interpretive hotspot", async () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage();
    const l2 = await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 3, stepOrder: 1,
    });
    const l3 = await runtime.capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "John", chapter: 3, l2RecordId: l2!.recordId,
    });
    expect(l3.hotspots).toEqual([{
      hotspotId: "hotspot:j3s1-nicodemus-reference",
      resolutionStatus: "CLEAR",
    }]);
  });

  it("fails closed for unsupported Work, Book, chapter and unknown L2 identity", async () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage();
    expect(await runtime.capability.l2.readStep({
      workCode: "KJV", bookCode: "John", chapter: 1, stepOrder: 1,
    })).toBeNull();
    expect(await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    })).toBeNull();
    expect(await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 4, stepOrder: 1,
    })).toBeNull();
    expect(await runtime.capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "John", chapter: 1, l2RecordId: "sha256:unknown",
    })).toMatchObject({ hasApprovedPackage: false, relationships: [], hotspots: [] });
  });

  it("coexists with Ruth in an isolated registry and rejects collisions", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    });
    const ruth = createBrowserRuthL2L3PilotRuntime();
    const johnPackage = john.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "John",
    });
    const ruthPackage = ruth.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    });
    expect(johnPackage).not.toBeNull();
    expect(ruthPackage).not.toBeNull();
    const forward = createApprovedAnalysisPackageRegistry([ruthPackage!, johnPackage!]);
    const reverse = createApprovedAnalysisPackageRegistry([johnPackage!, ruthPackage!]);
    expect(forward.findPackage({ sourceWorkCode: "CUVS", osisBookCode: "John" })?.identity.packageId)
      .toBe("brm.analysis.cuvs.john.1-3");
    expect(reverse.findPackage({ sourceWorkCode: "CUVS", osisBookCode: "Ruth" })?.identity.packageId)
      .toBe("BRM-L2-L3-RUTH-1-4-PILOT-01");
    expect(() => createApprovedAnalysisPackageRegistry([johnPackage!, johnPackage!]))
      .toThrow(/duplicate/u);
  });

  it("rejects wrong identity, malformed assets and changed manifest bytes", async () => {
    const badManifestAssets = readAssets();
    const manifest = JSON.parse(badManifestAssets.packageManifest) as Record<string, unknown>;
    const identity = manifest.package_identity as Record<string, unknown>;
    identity.packageId = "wrong";
    const wrongIdentityRuntime = createBrowserJohnApprovedAnalysisPackage({
      ...badManifestAssets,
      packageManifest: JSON.stringify(manifest),
    });
    expect(await wrongIdentityRuntime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    })).toBeNull();
    expect(wrongIdentityRuntime.getState()).toBe("FAILED");

    const malformedRuntime = createBrowserJohnApprovedAnalysisPackage({
      ...readAssets(),
      l2Artifact1: "{",
    });
    expect(await malformedRuntime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    })).toBeNull();
    expect(malformedRuntime.getState()).toBe("FAILED");
  });

  it("rejects duplicate L2 IDs and unknown or invalid L3 bindings", async () => {
    const duplicateRaw = readAssets();
    const artifact = JSON.parse(duplicateRaw.l2Artifact1) as {
      steps: { identity: { record_id: string } }[];
    };
    artifact.steps[1]!.identity.record_id = artifact.steps[0]!.identity.record_id;
    expect(await createBrowserJohnApprovedAnalysisPackage({
      ...duplicateRaw,
      l2Artifact1: JSON.stringify(artifact),
    }).capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    })).toBeNull();

    const unknownRaw = readAssets();
    const l3 = JSON.parse(unknownRaw.l3Package) as {
      relational_traits: { l2_record_ids: string[] }[];
    };
    l3.relational_traits[0]!.l2_record_ids = ["sha256:unknown"];
    expect(await createBrowserJohnApprovedAnalysisPackage({
      ...unknownRaw,
      l3Package: JSON.stringify(l3),
    }).capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    })).toBeNull();
  });

  it("keeps package state immutable across repeated reads", async () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage();
    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 2, stepOrder: 3,
    });
    const before = runtime.capability.approvedStepCatalog.entries.map((entry) => ({ ...entry }));
    for (let index = 0; index < 3; index++) {
      await runtime.capability.l2.readStep({
        workCode: "CUVS", bookCode: "John", chapter: 2, stepOrder: 3,
      });
    }
    expect(runtime.capability.approvedStepCatalog.entries).toEqual(before);
  });

  it("keeps CUVS native and leaves KJV package-native behavior closed", () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage();
    expect(runtime.registry.findPackage({
      sourceWorkCode: "KJV", osisBookCode: "John",
    })).toBeNull();
    const guide = parseCrossWorkFingerprintGuide(JSON.parse(readFileSync(
      "assets/fingerprint-projection/cuvs-to-kjv/CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json",
      "utf8",
    )));
    const projection = createAnalysisProjectionPolicy(guide);
    expect(projection.projectRange({
      sourceWorkCode: "CUVS",
      targetWorkCode: "KJV",
      osisBookCode: "John",
      chapter: 1,
      startVerse: 1,
      endVerse: 5,
    })).toMatchObject({
      kind: "SAME_CANONICAL_RANGE",
      sourceWorkCode: "CUVS",
      targetWorkCode: "KJV",
    });
  });

  it("retains pinned asset identities", () => {
    expect(JOHN_APPROVED_ANALYSIS_PACKAGE_ASSET_HASHES.packageManifest)
      .toBe("72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e");
  });
});
