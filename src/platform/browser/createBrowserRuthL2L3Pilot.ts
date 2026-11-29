import {
  createRuthL2L3PilotCapability,
  createApprovedRuthAnalysisPackage,
  type L2ObservationReadRepository,
  type L3RelationshipReadRepository,
  type PilotStepAddress,
  type RuthL2L3PilotCapability,
} from "../../application/l2l3/ruthL2L3ReadModel.js";
import {
  createApprovedAnalysisPackageRegistry,
  type ApprovedAnalysisPackage,
  type ApprovedAnalysisPackageRegistry,
} from "../../application/l2l3/approvedAnalysisPackage.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import l2ManifestRaw from "../../../assets/l2-l3-pilot/ruth-1-4/l2-approval-manifest.json?raw";
import l2ArtifactRaw from "../../../assets/l2-l3-pilot/ruth-1-4/ruth-1.l2.json?raw";
import l2Artifact2Raw from "../../../assets/l2-l3-pilot/ruth-1-4/ruth-2.l2.json?raw";
import l2Artifact3Raw from "../../../assets/l2-l3-pilot/ruth-1-4/ruth-3.l2.json?raw";
import l2Artifact4Raw from "../../../assets/l2-l3-pilot/ruth-1-4/ruth-4.l2.json?raw";
import l3ManifestRaw from "../../../assets/l2-l3-pilot/ruth-1-4/l3-approval-manifest.json?raw";
import l3PackageRaw from "../../../assets/l2-l3-pilot/ruth-1-4/ruth-1-4.l3.json?raw";
import cuvsToKjvProjectionRaw from "../../../assets/fingerprint-projection/cuvs-to-kjv/CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json?raw";
import {
  createAnalysisProjectionPolicy,
  createStepAnalysisAdapter,
  type ApprovedAnalysisCatalog,
  type CanonicalRuntimeAddress,
  type StepAnalysisAdapter,
  type AnalysisProjectionGuideShape,
} from "../../application/l2l3/crossWorkAnalysisAdapter.js";
import { parseCrossWorkFingerprintGuide } from "../../application/fingerprint/crossWorkFingerprintProjection.js";

export const RUTH_L2_L3_PILOT_ASSET_HASHES = Object.freeze({
  l2Manifest: "18c40d528a9bba22ee7ddb488eba18548255fe06438b2421fd3a6aab6038eec5",
  l2Artifact: "d03d95fd1753f91c0c7dcf3e42927476a6aff34605e50013e97d6f2a1ef5c306",
  l2Artifact2: "89c760e233f7473cf3c97ba5f27bb3a8c54c229a11e6f4d66ef2c62869833c4b",
  l2Artifact3: "c0893026b576cc0b37dd5380f66cc787f6def4875281315b9bbb86a1c1fd86fd",
  l2Artifact4: "90cf3eea9ed620e9d433644742dad748a988cb62c83e85d933d2f6f8c8d807e1",
  l3Manifest: "0a57232f579b0a312c9b17296471ceec44d4b3b6b0cc4dea9f20c56df70af18b",
  l3Package: "22ae4ba57030c546e8202d5333090cf1d746b586cae16741ffd80a7ecebe8125",
});

export const RUTH_L2_L3_PROJECTION_GUIDE_SHA256 =
  "00ab2ca97b6342e34009107b5c77c4b6acf5391a9bee1e10c1d0120aa6e535db";

export interface RuthL2L3PilotRawAssets {
  readonly l2Manifest: string;
  readonly l2Artifact: string;
  readonly l2Artifact2?: string;
  readonly l2Artifact3?: string;
  readonly l2Artifact4?: string;
  readonly l3Manifest: string;
  readonly l3Package: string;
  readonly projectionGuideRaw?: string;
}

const BUNDLED_ASSETS: RuthL2L3PilotRawAssets = {
  l2Manifest: l2ManifestRaw,
  l2Artifact: l2ArtifactRaw,
  l2Artifact2: l2Artifact2Raw,
  l2Artifact3: l2Artifact3Raw,
  l2Artifact4: l2Artifact4Raw,
  l3Manifest: l3ManifestRaw,
  l3Package: l3PackageRaw,
  projectionGuideRaw: cuvsToKjvProjectionRaw,
};

export interface BrowserRuthL2L3PilotRuntime {
  readonly capability: RuthL2L3PilotCapability;
  readonly stepAnalysis: StepAnalysisAdapter;
  readonly registry: ApprovedAnalysisPackageRegistry;
  readonly getState: () => "LOADING" | "READY" | "FAILED";
}

interface VerifiedRuthL2L3PilotLoad {
  readonly capability: RuthL2L3PilotCapability;
  readonly projectionGuide: AnalysisProjectionGuideShape;
}

async function loadVerified(raw: RuthL2L3PilotRawAssets): Promise<VerifiedRuthL2L3PilotLoad> {
  const sha = new WebCryptoSha256Provider();
  const encoder = new TextEncoder();
  const effective = {
    l2Manifest: raw.l2Manifest,
    l2Artifact: raw.l2Artifact,
    l2Artifact2: raw.l2Artifact2 ?? l2Artifact2Raw,
    l2Artifact3: raw.l2Artifact3 ?? l2Artifact3Raw,
    l2Artifact4: raw.l2Artifact4 ?? l2Artifact4Raw,
    l3Manifest: raw.l3Manifest,
    l3Package: raw.l3Package,
  };
  for (const key of Object.keys(RUTH_L2_L3_PILOT_ASSET_HASHES) as (keyof typeof RUTH_L2_L3_PILOT_ASSET_HASHES)[]) {
    if (await sha.digest(encoder.encode(effective[key as keyof typeof effective])) !== RUTH_L2_L3_PILOT_ASSET_HASHES[key]) {
      throw new Error(`Approved pilot asset integrity verification failed: ${key}.`);
    }
  }
  const capability = createRuthL2L3PilotCapability({
    l2Manifest: JSON.parse(effective.l2Manifest),
    l2Artifact: JSON.parse(effective.l2Artifact),
    l2Artifacts: [
      JSON.parse(effective.l2Artifact),
      JSON.parse(effective.l2Artifact2),
      JSON.parse(effective.l2Artifact3),
      JSON.parse(effective.l2Artifact4),
    ],
    l3Manifest: JSON.parse(effective.l3Manifest),
    l3Package: JSON.parse(effective.l3Package),
  });
  const guideRaw = raw.projectionGuideRaw ?? cuvsToKjvProjectionRaw;
  let projectionGuide: AnalysisProjectionGuideShape = Object.freeze({
    valid: false,
    mappings: Object.freeze([]),
    uncolored: Object.freeze([]),
  });
  if (await sha.digest(encoder.encode(guideRaw)) === RUTH_L2_L3_PROJECTION_GUIDE_SHA256) {
    try {
      const parsed = parseCrossWorkFingerprintGuide(JSON.parse(guideRaw));
      projectionGuide = Object.freeze({
        valid: true,
        mappings: parsed.mappings.map((mapping) => Object.freeze({
          bookCode: mapping.bookCode,
          chapterNumber: mapping.chapterNumber,
          source: Object.freeze({ startVerse: mapping.source.startVerse, endVerse: mapping.source.endVerse }),
          target: mapping.target.map((range) => Object.freeze({
            startVerse: range.startVerse,
            endVerse: range.endVerse,
          })),
        })),
        uncolored: parsed.uncolored.map((item) => Object.freeze({ ...item })),
      });
    } catch {
      projectionGuide = Object.freeze({
        valid: false,
        mappings: Object.freeze([]),
        uncolored: Object.freeze([]),
      });
    }
  }
  return Object.freeze({ capability, projectionGuide });
}

/**
 * Lazy, read-only runtime. Verification happens once on first read; any failure
 * fails closed (no L2 record, no approved L3 package) without a fallback.
 */
export function createBrowserRuthL2L3PilotRuntime(
  assets: RuthL2L3PilotRawAssets = BUNDLED_ASSETS,
): BrowserRuthL2L3PilotRuntime {
  let verifiedLoad: VerifiedRuthL2L3PilotLoad | null = null;
  let runtimeState: "LOADING" | "READY" | "FAILED" = "LOADING";
  const statusListeners = new Set<(status: "LOADING" | "READY" | "FAILED") => void>();
  const notifyStatus = (status: "LOADING" | "READY" | "FAILED") => {
    for (const listener of statusListeners) listener(status);
  };
  const subscribeStatus = (listener: (status: "LOADING" | "READY" | "FAILED") => void) => {
    statusListeners.add(listener);
    return () => { statusListeners.delete(listener); };
  };
  const emptyRegistry = createApprovedAnalysisPackageRegistry([], {
    getStatus: () => runtimeState,
    subscribe: subscribeStatus,
    getStatusForScope: (input) => {
      if (input.targetWorkCode) {
        return input.targetWorkCode === "KJV" &&
          input.sourceWorkCode === "CUVS" &&
          input.osisBookCode === "Ruth"
          ? runtimeState
          : null;
      }
      return input.sourceWorkCode === "CUVS" && input.osisBookCode === "Ruth"
        ? runtimeState
        : null;
    },
    applicabilityScope: {
      native: Object.freeze([
        Object.freeze({
          sourceWorkCode: "CUVS",
          osisBookCode: "Ruth",
          chapterRange: Object.freeze({ startChapter: 1, endChapter: 4 }),
        }),
      ]),
      projected: Object.freeze([
        Object.freeze({
          targetWorkCode: "KJV",
          sourceWorkCode: "CUVS",
          osisBookCode: "Ruth",
          chapterRange: Object.freeze({ startChapter: 1, endChapter: 4 }),
        }),
      ]),
    },
  });
  let registry: ApprovedAnalysisPackageRegistry = emptyRegistry;
  let projectionGuide: AnalysisProjectionGuideShape = Object.freeze({
    valid: false,
    mappings: Object.freeze([]),
    uncolored: Object.freeze([]),
  });
  if (assets === BUNDLED_ASSETS) {
    try {
      const bundledCapability = createRuthL2L3PilotCapability({
        l2Manifest: JSON.parse(assets.l2Manifest),
        l2Artifacts: [
          JSON.parse(assets.l2Artifact),
          JSON.parse(assets.l2Artifact2 ?? l2Artifact2Raw),
          JSON.parse(assets.l2Artifact3 ?? l2Artifact3Raw),
          JSON.parse(assets.l2Artifact4 ?? l2Artifact4Raw),
        ],
        l3Manifest: JSON.parse(assets.l3Manifest),
        l3Package: JSON.parse(assets.l3Package),
      });
      const parsed = parseCrossWorkFingerprintGuide(JSON.parse(
        assets.projectionGuideRaw ?? cuvsToKjvProjectionRaw,
      ));
      projectionGuide = Object.freeze({
        valid: true,
        mappings: parsed.mappings.map((mapping) => Object.freeze({
          bookCode: mapping.bookCode,
          chapterNumber: mapping.chapterNumber,
          source: Object.freeze({ startVerse: mapping.source.startVerse, endVerse: mapping.source.endVerse }),
          target: mapping.target.map((range) => Object.freeze({
            startVerse: range.startVerse,
            endVerse: range.endVerse,
          })),
        })),
        uncolored: parsed.uncolored.map((item) => Object.freeze({ ...item })),
      });
      verifiedLoad = Object.freeze({ capability: bundledCapability, projectionGuide });
      registry.replacePackages([
        createApprovedRuthAnalysisPackage(bundledCapability, {
          runtimeStatus: "READY",
          projectAddress(address) {
            const projected = createAnalysisProjectionPolicy(projectionGuide).projectRange({
              sourceWorkCode: "CUVS",
              targetWorkCode: address.workCode,
              osisBookCode: address.bookCode,
              chapter: address.chapter,
              startVerse: address.startVerse,
              endVerse: address.endVerse,
            });
            return projected
              ? Object.freeze({
                  kind: "AVAILABLE" as const,
                  sourceWorkCode: "CUVS",
                  sourceAddress: Object.freeze({
                    workCode: "CUVS",
                    bookCode: projected.osisBookCode,
                    chapter: projected.sourceChapter,
                    stepOrder: address.stepOrder,
                    startVerse: projected.source.startVerse,
                    endVerse: projected.source.endVerse,
                  }),
                })
              : Object.freeze({ kind: "NOT_AVAILABLE" as const });
          },
        }),
      ]);
      runtimeState = "READY";
      notifyStatus("READY");
    } catch {
      verifiedLoad = null;
      registry.replacePackages([]);
      runtimeState = "FAILED";
      notifyStatus("FAILED");
    }
  }
  let loading: Promise<VerifiedRuthL2L3PilotLoad | null> | null = null;
  const load = () => (loading ??= loadVerified(assets).then((loadResult) => {
    verifiedLoad = loadResult;
    projectionGuide = loadResult.projectionGuide;
    registry.replacePackages([
      createApprovedRuthAnalysisPackage(loadResult.capability, {
        runtimeStatus: "READY",
        projectAddress(address) {
          const projected = createAnalysisProjectionPolicy(projectionGuide).projectRange({
            sourceWorkCode: "CUVS",
            targetWorkCode: address.workCode,
            osisBookCode: address.bookCode,
            chapter: address.chapter,
            startVerse: address.startVerse,
            endVerse: address.endVerse,
          });
          return projected
            ? Object.freeze({
                kind: "AVAILABLE" as const,
                sourceWorkCode: "CUVS",
                sourceAddress: Object.freeze({
                  workCode: "CUVS",
                  bookCode: projected.osisBookCode,
                  chapter: projected.sourceChapter,
                  stepOrder: address.stepOrder,
                  startVerse: projected.source.startVerse,
                  endVerse: projected.source.endVerse,
                }),
              })
            : Object.freeze({ kind: "NOT_AVAILABLE" as const });
        },
      }),
    ]);
    runtimeState = "READY";
    notifyStatus("READY");
    return loadResult;
  }).catch(() => {
    verifiedLoad = null;
    registry.replacePackages([]);
    runtimeState = "FAILED";
    notifyStatus("FAILED");
    projectionGuide = Object.freeze({
      valid: false,
      mappings: Object.freeze([]),
      uncolored: Object.freeze([]),
    });
    return null;
  }));

  const l2: L2ObservationReadRepository = {
    async readStep(input) {
      const loaded = await load();
      return loaded ? loaded.capability.l2.readStep(input) : null;
    },
  };
  const l3: L3RelationshipReadRepository = {
    async readForL2Record(input) {
      const loaded = await load();
      return loaded
        ? loaded.capability.l3.readForL2Record(input)
        : { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: false, relationships: [], hotspots: [] };
    },
  };
  const emptyCatalog = Object.freeze({
    entries: Object.freeze([]),
    findExact() { return null; },
    hasExact() { return false; },
    findByL2RecordId() { return null; },
  });
  const capability: RuthL2L3PilotCapability = Object.freeze({
    get approvedStepCatalog() {
      return verifiedLoad?.capability.approvedStepCatalog ?? emptyCatalog;
    },
    appliesTo(address: PilotStepAddress) {
      return address.workCode === "CUVS" &&
        (verifiedLoad?.capability.approvedStepCatalog.hasExact(address) ?? false);
    },
    l2,
    l3,
  });
  const nativeCatalog: ApprovedAnalysisCatalog = Object.freeze({
    hasApprovedSource(input: { readonly sourceWorkCode: string; readonly osisBookCode: string; readonly chapter: number }) {
      return input.sourceWorkCode === "CUVS" &&
        input.osisBookCode === "Ruth" &&
        (verifiedLoad?.capability.approvedStepCatalog.entries.some((entry) =>
          entry.chapter === input.chapter) ?? false);
    },
    hasExactAddress(input: {
      readonly sourceWorkCode: string;
      readonly osisBookCode: string;
      readonly chapter: number;
      readonly stepOrder: number;
      readonly startVerse: number;
      readonly endVerse: number;
    }) {
      if (!verifiedLoad || input.sourceWorkCode !== "CUVS" || input.osisBookCode !== "Ruth") return false;
      return verifiedLoad.capability.approvedStepCatalog.hasExact({
        workCode: "CUVS",
        bookCode: "Ruth",
        chapter: input.chapter,
        stepOrder: input.stepOrder,
        startVerse: input.startVerse,
        endVerse: input.endVerse,
      });
    },
  });
  const baseStepAnalysis = createStepAnalysisAdapter({
    l2,
    l3,
    registry: Object.freeze({
      findPackage(input: { readonly sourceWorkCode: string; readonly osisBookCode: string }) {
        return registry.findPackage(input);
      },
      listPackages() {
        return registry.listPackages();
      },
      getRuntimeStatus() {
        return registry.getRuntimeStatus();
      },
      getApplicabilityScope() {
        return registry.getApplicabilityScope();
      },
      getStatusForScope(input: { readonly sourceWorkCode: string; readonly osisBookCode: string; readonly targetWorkCode?: string }) {
        return registry.getStatusForScope(input);
      },
      subscribeRuntimeStatus(listener: (status: "LOADING" | "READY" | "FAILED") => void) {
        return registry.subscribeRuntimeStatus(listener);
      },
      subscribePackages(listener: (packages: readonly ApprovedAnalysisPackage[]) => void) {
        return registry.subscribePackages(listener);
      },
      replacePackages(packages: readonly ApprovedAnalysisPackage[]) {
        registry.replacePackages(packages);
      },
    }),
    projectionPolicy: Object.freeze({
      projectRange(input) {
        return createAnalysisProjectionPolicy(projectionGuide).projectRange(input);
      },
    }),
    nativeCatalog,
  });
  const stepAnalysis: StepAnalysisAdapter = Object.freeze({
    appliesTo(address: PilotStepAddress) {
      if (!verifiedLoad) return false;
      if (address.workCode === "KJV" && projectionGuide.valid !== true) return false;
      return baseStepAnalysis.appliesTo(address);
    },
    async read(address: CanonicalRuntimeAddress) {
      const loaded = await load();
      if (!loaded) return Object.freeze({
        availability: "NO_APPROVED_SOURCE",
        displayedWorkCode: address.displayedWorkCode,
        sourceWorkCode: null,
        osisBookCode: address.osisBookCode,
        reason: "本段暂无已批准的分析。",
      });
      projectionGuide = loaded.projectionGuide;
      return baseStepAnalysis.read(address);
    },
  });
  return Object.freeze({
    capability,
    stepAnalysis,
    get registry() { return registry; },
    getState: () => runtimeState,
  });
}
