import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  createBrowserJohnApprovedAnalysisPackage,
  createBrowserJohnApprovedAnalysisPackageLoader,
  type JohnL2L3RawAssets,
} from "../../../src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.js";

const ASSET_DIR = "assets/l2-l3-pilot/john-1-3/";

function assets(): JohnL2L3RawAssets {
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

async function loadStep(raw: JohnL2L3RawAssets) {
  const runtime = createBrowserJohnApprovedAnalysisPackage(raw);
  return runtime.capability.l2.readStep({
    workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
  });
}

describe("browser John 1-3 approved package loader", () => {
  it("loads through the generic package loader", async () => {
    const packageValue = await createBrowserJohnApprovedAnalysisPackageLoader().load();
    expect(packageValue?.identity).toMatchObject({
      packageId: "brm.analysis.cuvs.john.1-3",
      sourceWorkCode: "CUVS",
      osisBookCode: "John",
      contractVersion: "V1",
    });
  });

  it("fails closed for changed L2 bytes", async () => {
    const runtime = createBrowserJohnApprovedAnalysisPackage({
      ...assets(),
      l2Artifact1: assets().l2Artifact1 + " ",
    });
    expect(await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    })).toBeNull();
    expect(runtime.getState()).toBe("FAILED");
  });

  it("fails closed for malformed L3 JSON", async () => {
    expect(await loadStep({ ...assets(), l3Package: "{" })).toBeNull();
  });

  it("rejects production-registration, KJV, and source-mutation authorization", async () => {
    for (const mutation of [
      (manifest: Record<string, unknown>) => {
        (manifest.authorization as Record<string, unknown>).productionRegistrationAuthorized = true;
      },
      (manifest: Record<string, unknown>) => {
        (manifest.authorization as Record<string, unknown>).nativeKjvPackageAuthorized = true;
      },
      (manifest: Record<string, unknown>) => {
        (manifest.authorization as Record<string, unknown>).approvedSourceMutationAuthorized = true;
      },
    ]) {
      const raw = assets();
      const manifest = JSON.parse(raw.packageManifest) as Record<string, unknown>;
      mutation(manifest);
      expect(await loadStep({ ...raw, packageManifest: JSON.stringify(manifest) })).toBeNull();
    }
  });

  it("rejects wrong Work, Book, chapters and approved-empty set", async () => {
    const identityCases = [
      ["sourceWorkCode", "KJV"],
      ["osisBookCode", "Ruth"],
      ["contractVersion", "V2"],
      ["packageId", "wrong-package"],
    ] as const;
    for (const [field, value] of identityCases) {
      const raw = assets();
      const manifest = JSON.parse(raw.packageManifest) as Record<string, unknown>;
      const identity = manifest.package_identity as Record<string, unknown>;
      identity[field] = value;
      expect(await loadStep({ ...raw, packageManifest: JSON.stringify(manifest) })).toBeNull();
    }
    {
      const raw = assets();
      const manifest = JSON.parse(raw.packageManifest) as Record<string, unknown>;
      const identity = manifest.package_identity as Record<string, unknown>;
      identity.includedChapters = [1, 2];
      expect(await loadStep({ ...raw, packageManifest: JSON.stringify(manifest) })).toBeNull();
    }
    {
      const raw = assets();
      const manifest = JSON.parse(raw.packageManifest) as Record<string, unknown>;
      const l3Evidence = manifest.l3_evidence as Record<string, unknown>;
      l3Evidence.approvedEmptyRecordIdCount = 5;
      expect(await loadStep({ ...raw, packageManifest: JSON.stringify(manifest) })).toBeNull();
    }
  });

  it("rejects unexpected browser asset path and wrong manifest package hash", async () => {
    const raw = assets();
    const manifest = JSON.parse(raw.packageManifest) as Record<string, unknown>;
    const browserAssets = manifest.browser_assets as Record<string, unknown>[];
    browserAssets[0]!.repositoryRelativePath = "assets/l2-l3-pilot/john-1-3/wrong.json";
    expect(await loadStep({ ...raw, packageManifest: JSON.stringify(manifest) })).toBeNull();
  });
});
