import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  createBrowserRuthL2L3PilotRuntime,
  type RuthL2L3PilotRawAssets,
} from "../../../src/platform/browser/createBrowserRuthL2L3Pilot.js";

const address = { workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1 };

describe("browser Ruth L2/L3 pilot runtime", () => {
  it("publishes exactly one generic registered Ruth package", () => {
    const runtime = createBrowserRuthL2L3PilotRuntime();
    expect(runtime.getState()).toBe("READY");
    expect(runtime.registry.getRuntimeStatus()).toBe("READY");
    expect(runtime.registry.listPackages()).toHaveLength(1);
    expect(runtime.registry.findPackage({
      sourceWorkCode: "CUVS",
      osisBookCode: "Ruth",
    })?.identity).toMatchObject({
      packageId: "BRM-L2-L3-RUTH-1-4-PILOT-01",
      sourceWorkCode: "CUVS",
      osisBookCode: "Ruth",
      bookNumber: 8,
    });
  });
  it("loads the bundled, hash-verified assets", async () => {
    const runtime = createBrowserRuthL2L3PilotRuntime();
    const l2 = await runtime.capability.l2.readStep(address);
    expect(l2?.sourceRange).toBe("Ruth 1:1-5");
    const l3 = await runtime.capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, l2RecordId: l2!.recordId,
    });
    expect(l3.hasApprovedPackage).toBe(true);
    expect(l3.relationships).toHaveLength(1);
  });

  it("fails closed without fallback when an asset's bytes differ", async () => {
    const bundled = (name: string) => readFileSync(`assets/l2-l3-pilot/ruth-1-4/${name}`, "utf8");
    const assets: RuthL2L3PilotRawAssets = {
      l2Manifest: bundled("l2-approval-manifest.json"),
      l2Artifact: bundled("ruth-1.l2.json") + " ",
      l3Manifest: bundled("l3-approval-manifest.json"),
      l3Package: bundled("ruth-1-4.l3.json"),
    };
    const runtime = createBrowserRuthL2L3PilotRuntime(assets);
    expect(runtime.registry.getRuntimeStatus()).toBe("LOADING");
    const observed: string[] = [];
    const unsubscribe = runtime.registry.subscribeRuntimeStatus((status) => observed.push(status));
    expect(runtime.capability.appliesTo({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5,
    })).toBe(false);
    expect(runtime.capability.approvedStepCatalog.entries).toHaveLength(0);
    expect(await runtime.capability.l2.readStep(address)).toBeNull();
    expect(await runtime.capability.l3.readForL2Record({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, l2RecordId: "x",
    })).toMatchObject({ hasApprovedPackage: false, relationships: [] });
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "CUVS", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("NO_APPROVED_SOURCE");
    unsubscribe();
    expect(runtime.getState()).toBe("FAILED");
    expect(runtime.registry.getRuntimeStatus()).toBe("FAILED");
    expect(observed).toContain("FAILED");
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("NO_APPROVED_SOURCE");
  });

  it("isolates an invalid analysis projection guide from native CUVS analysis", async () => {
    const bundled = (name: string) => readFileSync(`assets/l2-l3-pilot/ruth-1-4/${name}`, "utf8");
    const assets: RuthL2L3PilotRawAssets = {
      l2Manifest: bundled("l2-approval-manifest.json"),
      l2Artifact: bundled("ruth-1.l2.json"),
      l3Manifest: bundled("l3-approval-manifest.json"),
      l3Package: bundled("ruth-1-4.l3.json"),
      projectionGuideRaw: "{}",
    };
    const runtime = createBrowserRuthL2L3PilotRuntime(assets);
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "CUVS", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("AVAILABLE");
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("UNPROJECTABLE_RANGE");
  });

  it("isolates malformed analysis projection JSON from native CUVS analysis", async () => {
    const bundled = (name: string) => readFileSync(`assets/l2-l3-pilot/ruth-1-4/${name}`, "utf8");
    const assets: RuthL2L3PilotRawAssets = {
      l2Manifest: bundled("l2-approval-manifest.json"),
      l2Artifact: bundled("ruth-1.l2.json"),
      l3Manifest: bundled("l3-approval-manifest.json"),
      l3Package: bundled("ruth-1-4.l3.json"),
      projectionGuideRaw: "{",
    };
    const runtime = createBrowserRuthL2L3PilotRuntime(assets);
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "CUVS", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("AVAILABLE");
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("UNPROJECTABLE_RANGE");
  });
});
