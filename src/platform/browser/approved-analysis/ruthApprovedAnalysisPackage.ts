import type { ApprovedAnalysisPackageLoader } from "../approvedAnalysisRuntime.js";
import {
  createBrowserRuthL2L3PilotRuntime,
  RUTH_L2_L3_PILOT_ASSET_HASHES,
  RUTH_L2_L3_PROJECTION_GUIDE_SHA256,
  type RuthL2L3PilotRawAssets,
} from "../createBrowserRuthL2L3Pilot.js";

export {
  RUTH_L2_L3_PILOT_ASSET_HASHES,
  RUTH_L2_L3_PROJECTION_GUIDE_SHA256,
};

export function createBrowserRuthApprovedAnalysisPackageLoader(
  assets?: RuthL2L3PilotRawAssets,
): ApprovedAnalysisPackageLoader {
  return Object.freeze({
    applicabilityScope: Object.freeze({
      native: Object.freeze([Object.freeze({
        sourceWorkCode: "CUVS",
        osisBookCode: "Ruth",
        chapterRange: Object.freeze({ startChapter: 1, endChapter: 4 }),
      })]),
      projected: Object.freeze([Object.freeze({
        targetWorkCode: "KJV",
        sourceWorkCode: "CUVS",
        osisBookCode: "Ruth",
        chapterRange: Object.freeze({ startChapter: 1, endChapter: 4 }),
      })]),
    }),
    async load() {
      const runtime = createBrowserRuthL2L3PilotRuntime(assets);
      await runtime.stepAnalysis.read({
        displayedWorkCode: "CUVS",
        osisBookCode: "Ruth",
        chapter: 1,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 5,
      });
      const packageValue = runtime.registry.findPackage({
        sourceWorkCode: "CUVS",
        osisBookCode: "Ruth",
      });
      if (packageValue) return packageValue;
      if (runtime.registry.listPackages().length === 0) return null;
      return null;
    },
  });
}

export function createBrowserRuthApprovedAnalysisPackage(
  assets?: RuthL2L3PilotRawAssets,
) {
  const runtime = createBrowserRuthL2L3PilotRuntime(assets);
  return {
    capability: runtime.capability,
    stepAnalysis: runtime.stepAnalysis,
    registry: runtime.registry,
  };
}
