import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { canonicalBookCatalog } from "../../../src/application/l2l3/canonicalBookCatalog.js";
import {
  createAnalysisProjectionPolicy,
  createCanonicalRuntimeAddress,
  createStepAnalysisAdapter,
  selectAnalysisSource,
  createApprovedRuthAnalysisCatalog,
} from "../../../src/application/l2l3/crossWorkAnalysisAdapter.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../../src/platform/browser/createBrowserRuthL2L3Pilot.js";
import { parseCrossWorkFingerprintGuide } from "../../../src/application/fingerprint/crossWorkFingerprintProjection.js";

const guideValue = JSON.parse(readFileSync(
  "assets/fingerprint-projection/cuvs-to-kjv/CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json",
  "utf8",
));
const parsedGuide = parseCrossWorkFingerprintGuide(guideValue);
const projectionPolicy = createAnalysisProjectionPolicy(parsedGuide);

const ALL_RUTH_RANGES = [
  [1,1,1,5],[1,2,6,14],[1,3,15,18],[1,4,19,22],
  [2,1,1,7],[2,2,8,16],[2,3,17,18],[2,4,19,23],
  [3,1,1,5],[3,2,6,9],[3,3,10,15],[3,4,16,18],
  [4,1,1,8],[4,2,9,12],[4,3,13,17],[4,4,18,22],
] as const;

describe("cross-Work approved L2/L3 canonical catalog", () => {
  it("wraps canonical Ruth identity without using display names or storage IDs", () => {
    expect(canonicalBookCatalog.findByOsisId("Ruth")).toEqual({ osisBookCode: "Ruth", bookNumber: 8 });
    expect(canonicalBookCatalog.findByBookNumber(8)).toEqual({ osisBookCode: "Ruth", bookNumber: 8 });
    expect(canonicalBookCatalog.findByOsisId("路得记")).toBeNull();
    expect(canonicalBookCatalog.findByOsisId("123")).toBeNull();
  });

  it("creates only validated canonical runtime addresses", () => {
    expect(createCanonicalRuntimeAddress({
      workCode: "KJV", bookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).toEqual({
      displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    });
    expect(createCanonicalRuntimeAddress({
      workCode: "KJV", bookCode: "路得记", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).toBeNull();
    expect(createCanonicalRuntimeAddress({
      workCode: "KJV", bookCode: "Ruth", chapter: 2,
      stepOrder: 1, startVerse: 6, endVerse: 5,
    })).toBeNull();
  });
});

describe("cross-Work source selection and projection", () => {
  it("prefers native CUVS and projects KJV through CUVS", async () => {
    const runtime = createBrowserRuthL2L3PilotRuntime();
    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    });
    const nativeCatalog = createApprovedRuthAnalysisCatalog(runtime.capability);
    expect(selectAnalysisSource({
      displayedWorkCode: "CUVS", osisBookCode: "Ruth", chapter: 1,
      nativeCatalog,
    })).toMatchObject({
      sourceWorkCode: "CUVS", mode: "NATIVE_EXACT", reason: "NATIVE_APPROVED",
    });
    expect(selectAnalysisSource({
      displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter: 1,
      nativeCatalog,
    })).toMatchObject({
      sourceWorkCode: "CUVS", mode: "PROJECTED_CANONICAL", reason: "PROJECTED_CUVS_APPROVED",
    });
    expect(selectAnalysisSource({
      displayedWorkCode: "JND", osisBookCode: "Ruth", chapter: 1,
    })).toBeNull();
  });

  it("allows Ruth 1:1-5 as a same-canonical-range projection", () => {
    expect(projectionPolicy.projectRange({
      sourceWorkCode: "CUVS", targetWorkCode: "KJV",
      osisBookCode: "Ruth", chapter: 1, startVerse: 1, endVerse: 5,
    })).toMatchObject({
      kind: "SAME_CANONICAL_RANGE",
      sourceWorkCode: "CUVS", targetWorkCode: "KJV",
      osisBookCode: "Ruth", sourceChapter: 1, targetChapter: 1,
      source: { startVerse: 1, endVerse: 5 },
      target: { startVerse: 1, endVerse: 5 },
    });
  });

  it("rejects cross-chapter and unknown-target projection", () => {
    expect(projectionPolicy.projectRange({
      sourceWorkCode: "CUVS", targetWorkCode: "JND",
      osisBookCode: "Ruth", chapter: 1, startVerse: 1, endVerse: 5,
    })).toBeNull();
    expect(projectionPolicy.projectRange({
      sourceWorkCode: "CUVS", targetWorkCode: "KJV",
      osisBookCode: "John", chapter: 7, startVerse: 53, endVerse: 53,
    })).toBeNull();
  });

  it("fails closed for an explicitly invalid projection guide", () => {
    const invalid = createAnalysisProjectionPolicy({
      valid: false,
      mappings: [],
      uncolored: [],
    });
    expect(invalid.projectRange({
      sourceWorkCode: "CUVS", targetWorkCode: "KJV",
      osisBookCode: "Ruth", chapter: 1, startVerse: 1, endVerse: 5,
    })).toBeNull();
  });

  it("preserves reviewed explicit verse mappings", () => {
    expect(projectionPolicy.projectRange({
      sourceWorkCode: "CUVS", targetWorkCode: "KJV",
      osisBookCode: "Deut", chapter: 13, startVerse: 17, endVerse: 17,
    })).toMatchObject({
      kind: "EXPLICIT_VERSE_MAPPING",
      target: { startVerse: 17, endVerse: 18 },
    });
    expect(projectionPolicy.projectRange({
      sourceWorkCode: "CUVS", targetWorkCode: "KJV",
      osisBookCode: "3John", chapter: 1, startVerse: 14, endVerse: 15,
    })).toMatchObject({
      kind: "EXPLICIT_VERSE_MAPPING",
      target: { startVerse: 14, endVerse: 14 },
    });
  });
});

describe("complete StepAnalysisAdapter", () => {
  it.each(ALL_RUTH_RANGES)(
    "covers Ruth %i Step %i for CUVS and safely projected KJV",
    async (chapter, stepOrder, startVerse, endVerse) => {
      const runtime = createBrowserRuthL2L3PilotRuntime();
      const cuvs = await runtime.stepAnalysis.read({
        displayedWorkCode: "CUVS", osisBookCode: "Ruth", chapter,
        stepOrder, startVerse, endVerse,
      });
      expect(cuvs.availability).toBe("AVAILABLE");
      if (cuvs.availability !== "AVAILABLE") throw new Error("CUVS expected available.");
      expect(cuvs.projectionMode).toBe("NATIVE_EXACT");
      expect(cuvs.sourceStartVerse).toBe(startVerse);
      expect(cuvs.sourceEndVerse).toBe(endVerse);
      const kjv = await runtime.stepAnalysis.read({
        displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter,
        stepOrder, startVerse, endVerse,
      });
      expect(kjv.availability).toBe("AVAILABLE");
      if (kjv.availability !== "AVAILABLE") throw new Error("KJV expected available.");
      expect(kjv.projectionMode).toBe("PROJECTED_CANONICAL");
      expect(kjv.observation.recordId).toBe(cuvs.observation.recordId);
      expect(kjv.relationships.supportingL2RecordId).toBe(cuvs.relationships.supportingL2RecordId);
    },
  );

  it("returns the approved CUVS record for native CUVS", async () => {
    const runtime = createBrowserRuthL2L3PilotRuntime();
    const result = await runtime.stepAnalysis.read({
      displayedWorkCode: "CUVS", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    });
    expect(result.availability).toBe("AVAILABLE");
    if (result.availability !== "AVAILABLE") throw new Error("Expected available.");
    expect(result).toMatchObject({
      displayedWorkCode: "CUVS", sourceWorkCode: "CUVS",
      osisBookCode: "Ruth", bookNumber: 8,
      projectionMode: "NATIVE_EXACT", projectionKind: "NATIVE_EXACT",
      observation: { recordId: "sha256:5064252ffe2a1db64f0d029fce58b8a46efff54b8327bd1b0881e7b9f632335f" },
    });
    expect(result.relationships.relationships[0]?.traitId).toBe("trait:r1s1-naomi-separated");
  });

  it("returns the same approved CUVS record and trait for projected KJV", async () => {
    const runtime = createBrowserRuthL2L3PilotRuntime();
    const result = await runtime.stepAnalysis.read({
      displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    });
    expect(result.availability).toBe("AVAILABLE");
    if (result.availability !== "AVAILABLE") throw new Error("Expected available.");
    expect(result).toMatchObject({
      displayedWorkCode: "KJV", sourceWorkCode: "CUVS",
      osisBookCode: "Ruth", projectionMode: "PROJECTED_CANONICAL",
      projectionKind: "SAME_CANONICAL_RANGE",
    });
    expect(result.observation.recordId).toBe("sha256:5064252ffe2a1db64f0d029fce58b8a46efff54b8327bd1b0881e7b9f632335f");
    expect(result.relationships.relationships[0]?.traitId).toBe("trait:r1s1-naomi-separated");
  });

  it("fails closed for unknown, identity and unprojectable cases", async () => {
    const runtime = createBrowserRuthL2L3PilotRuntime();
    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    });
    const nativeCatalog = createApprovedRuthAnalysisCatalog(runtime.capability);
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "JND", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("NO_APPROVED_SOURCE");
    expect((await runtime.stepAnalysis.read({
      displayedWorkCode: "KJV", osisBookCode: "路得记", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("IDENTITY_FAILURE");
    const rejectingPolicy = createAnalysisProjectionPolicy({
      mappings: [], uncolored: [{ bookCode: "Ruth", chapterNumber: 1, verse: 3 }],
    });
    const rejecting = createStepAnalysisAdapter({
      l2: runtime.capability.l2,
      l3: runtime.capability.l3,
      projectionPolicy: rejectingPolicy,
      nativeCatalog,
    });
    expect((await rejecting.read({
      displayedWorkCode: "KJV", osisBookCode: "Ruth", chapter: 1,
      stepOrder: 1, startVerse: 1, endVerse: 5,
    })).availability).toBe("UNPROJECTABLE_RANGE");
  });
});
