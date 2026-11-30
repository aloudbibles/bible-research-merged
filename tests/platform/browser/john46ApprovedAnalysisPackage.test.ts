import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  JOHN46_APPROVED_ASSET_HASHES,
  createBrowserJohn46ApprovedAnalysisPackage,
  createBrowserJohn46ApprovedAnalysisPackageLoader,
  type John46ApprovedRawAssets,
} from "../../../src/platform/browser/approved-analysis/john46ApprovedAnalysisPackage.js";
import { createProductionApprovedAnalysisRuntime } from "../../../src/platform/browser/createProductionApprovedAnalysisRuntime.js";

const APPROVED_DIR = "assets/l2-l3-pilot/john-4-6-l3-approved/";
const L2_DIR = "assets/l2-l3-pilot/john-4-6/";

function assets(): John46ApprovedRawAssets {
  return {
    l2Artifact4: readFileSync(L2_DIR + "john-4.l2.json", "utf8"),
    l2Artifact5: readFileSync(L2_DIR + "john-5.l2.json", "utf8"),
    l2Artifact6: readFileSync(L2_DIR + "john-6.l2.json", "utf8"),
    l2Manifest: readFileSync(L2_DIR + "l2-approval-manifest.json", "utf8"),
    l3Approved: readFileSync(APPROVED_DIR + "john-4-6.l3.approved.json", "utf8"),
    l3ApprovalManifest: readFileSync(APPROVED_DIR + "l3-approval-manifest.json", "utf8"),
    packageManifest: readFileSync(APPROVED_DIR + "approved-package-manifest.json", "utf8"),
  };
}

describe("browser John 4-6 approved L3 package", () => {
  it("registers John 4-6 as a separate approved native CUVS package", async () => {
    const runtime = createProductionApprovedAnalysisRuntime();
    await runtime.load();
    expect(runtime.getRegistry().findPackage({
      sourceWorkCode: "CUVS",
      osisBookCode: "John",
      chapter: 4,
    })?.identity).toMatchObject({
      packageId: "brm-john-4-6-l3-approved-v1",
      sourceWorkCode: "CUVS",
      osisBookCode: "John",
      bookNumber: 43,
      contractVersion: "V1",
    });
    expect(runtime.getRegistry().findPackage({
      sourceWorkCode: "CUVS",
      osisBookCode: "John",
      chapter: 1,
    })?.identity.packageId).toBe("brm.analysis.cuvs.john.1-3");
  });

  it("loads the exact 19-Step catalog, 14 relationships and 3 hotspots", async () => {
    const runtime = createBrowserJohn46ApprovedAnalysisPackage();
    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 4, stepOrder: 1,
    });
    expect(runtime.getState()).toBe("READY");
    expect(runtime.capability.approvedStepCatalog.entries).toHaveLength(19);
    expect(runtime.capability.approvedStepCatalog.entries
      .filter((entry) => entry.chapter === 4)).toHaveLength(6);
    expect(runtime.capability.approvedStepCatalog.entries
      .filter((entry) => entry.chapter === 5)).toHaveLength(5);
    expect(runtime.capability.approvedStepCatalog.entries
      .filter((entry) => entry.chapter === 6)).toHaveLength(8);

    let relationshipCount = 0;
    let hotspotCount = 0;
    const relationshipIds = new Set<string>();
    const hotspotIds = new Set<string>();
    for (const entry of runtime.capability.approvedStepCatalog.entries) {
      const l3 = await runtime.capability.l3.readForL2Record({
        workCode: "CUVS",
        bookCode: "John",
        chapter: entry.chapter,
        l2RecordId: entry.l2RecordId,
      });
      relationshipCount += l3.relationships.length;
      hotspotCount += l3.hotspots.length;
      for (const relationship of l3.relationships) relationshipIds.add(relationship.traitId);
      for (const hotspot of l3.hotspots) hotspotIds.add(hotspot.hotspotId);
    }
    expect(relationshipCount).toBe(14);
    expect(hotspotCount).toBe(3);
    expect(relationshipIds.size).toBe(14);
    expect(hotspotIds.size).toBe(3);
  });

  it("loads through the generic approved package loader", async () => {
    const packageValue = await createBrowserJohn46ApprovedAnalysisPackageLoader().load();
    expect(packageValue?.identity.packageId).toBe("brm-john-4-6-l3-approved-v1");
    expect(packageValue?.chapterRange).toEqual({ startChapter: 4, endChapter: 6 });
  });

  it("does not expose candidate data or unrelated approved packages", async () => {
    const runtime = createBrowserJohn46ApprovedAnalysisPackage();
    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 4, stepOrder: 1,
    });
    await expect(runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 1,
    })).resolves.toBeNull();
    await expect(runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    })).resolves.toBeNull();
    let relationshipCount = 0;
    let hotspotCount = 0;
    for (const entry of runtime.capability.approvedStepCatalog.entries) {
      const l3 = await runtime.capability.l3.readForL2Record({
        workCode: "CUVS", bookCode: "John", chapter: entry.chapter,
        l2RecordId: entry.l2RecordId,
      });
      relationshipCount += l3.relationships.length;
      hotspotCount += l3.hotspots.length;
    }
    expect(relationshipCount).toBe(14);
    expect(hotspotCount).toBe(3);
  });

  it("fails closed for missing or altered approved artifacts", async () => {
    const changed = createBrowserJohn46ApprovedAnalysisPackage({
      ...assets(),
      l3Approved: assets().l3Approved + " ",
    });
    expect(await changed.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 4, stepOrder: 1,
    })).toBeNull();
    expect(changed.getState()).toBe("FAILED");
    expect(changed.registry.listPackages()).toEqual([]);

    const malformed = createBrowserJohn46ApprovedAnalysisPackage({
      ...assets(),
      l3Approved: "{",
    });
    expect(await malformed.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 4, stepOrder: 1,
    })).toBeNull();
    expect(malformed.getState()).toBe("FAILED");
  });

  it("pins all approved and frozen-input identities", () => {
    expect(JOHN46_APPROVED_ASSET_HASHES).toEqual({
      l2Artifact4: "57278df1d4e95c8518073b3dc7f34832681b30b402412e6b9d494954465dddcd",
      l2Artifact5: "813bc89bc07db0397344b330e3c48ccd49316b4e64d5d7caa0f8069776dc977a",
      l2Artifact6: "8f2c3bdb065f1cd71f33d7cbab2091e16dab9e6f1c40bfce579ad7f44a964f76",
      l2Manifest: "80fb0c1fbe17e7e3c15a6970a98e0890a2ff7e9c840cad2512828ccdddba9d5e",
      l3Approved: "83338c27708074316501ca9299071fd237e410502fd20456677e4a122c69c20f",
      l3ApprovalManifest: "05604114ee51cf5d3cbb329a052794dbf2a8a41e83c8f1d59794c7ecaa2b28a0",
      packageManifest: "26444e442294a1138b6075c5c6e4b47a5ef2d2c130a983c0b73299bfeec0ef1e",
    });
  });
});
