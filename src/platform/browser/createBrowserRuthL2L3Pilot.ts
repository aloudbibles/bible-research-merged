import {
  createRuthL2L3PilotCapability,
  isRuthL2L3PilotAddress,
  type L2ObservationReadRepository,
  type L3RelationshipReadRepository,
  type RuthL2L3PilotCapability,
} from "../../application/l2l3/ruthL2L3ReadModel.js";
import { WebCryptoSha256Provider } from "../crypto/WebCryptoSha256Provider.js";
import l2ManifestRaw from "../../../assets/l2-l3-pilot/ruth-1-4/l2-approval-manifest.json?raw";
import l2ArtifactRaw from "../../../assets/l2-l3-pilot/ruth-1-4/ruth-1.l2.json?raw";
import l3ManifestRaw from "../../../assets/l2-l3-pilot/ruth-1-4/l3-approval-manifest.json?raw";
import l3PackageRaw from "../../../assets/l2-l3-pilot/ruth-1-4/ruth-1-4.l3.json?raw";
import cuvsToKjvProjectionRaw from "../../../assets/fingerprint-projection/cuvs-to-kjv/CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json?raw";
import {
  createAnalysisProjectionPolicy,
  createStepAnalysisAdapter,
  type StepAnalysisAdapter,
  type AnalysisProjectionGuideShape,
} from "../../application/l2l3/crossWorkAnalysisAdapter.js";
import { parseCrossWorkFingerprintGuide } from "../../application/fingerprint/crossWorkFingerprintProjection.js";

export const RUTH_L2_L3_PILOT_ASSET_HASHES = Object.freeze({
  l2Manifest: "18c40d528a9bba22ee7ddb488eba18548255fe06438b2421fd3a6aab6038eec5",
  l2Artifact: "d03d95fd1753f91c0c7dcf3e42927476a6aff34605e50013e97d6f2a1ef5c306",
  l3Manifest: "0a57232f579b0a312c9b17296471ceec44d4b3b6b0cc4dea9f20c56df70af18b",
  l3Package: "22ae4ba57030c546e8202d5333090cf1d746b586cae16741ffd80a7ecebe8125",
});

export interface RuthL2L3PilotRawAssets {
  readonly l2Manifest: string;
  readonly l2Artifact: string;
  readonly l3Manifest: string;
  readonly l3Package: string;
  readonly projectionGuideRaw?: string;
}

const BUNDLED_ASSETS: RuthL2L3PilotRawAssets = {
  l2Manifest: l2ManifestRaw,
  l2Artifact: l2ArtifactRaw,
  l3Manifest: l3ManifestRaw,
  l3Package: l3PackageRaw,
  projectionGuideRaw: cuvsToKjvProjectionRaw,
};

export interface BrowserRuthL2L3PilotRuntime {
  readonly capability: RuthL2L3PilotCapability;
  readonly stepAnalysis: StepAnalysisAdapter;
}

async function loadVerified(raw: RuthL2L3PilotRawAssets): Promise<RuthL2L3PilotCapability> {
  const sha = new WebCryptoSha256Provider();
  const encoder = new TextEncoder();
  for (const key of Object.keys(RUTH_L2_L3_PILOT_ASSET_HASHES) as (keyof typeof RUTH_L2_L3_PILOT_ASSET_HASHES)[]) {
    if (await sha.digest(encoder.encode(raw[key])) !== RUTH_L2_L3_PILOT_ASSET_HASHES[key]) {
      throw new Error(`Approved pilot asset integrity verification failed: ${key}.`);
    }
  }
  return createRuthL2L3PilotCapability({
    l2Manifest: JSON.parse(raw.l2Manifest),
    l2Artifact: JSON.parse(raw.l2Artifact),
    l3Manifest: JSON.parse(raw.l3Manifest),
    l3Package: JSON.parse(raw.l3Package),
  });
}

/**
 * Lazy, read-only runtime. Verification happens once on first read; any failure
 * fails closed (no L2 record, no approved L3 package) without a fallback.
 */
export function createBrowserRuthL2L3PilotRuntime(
  assets: RuthL2L3PilotRawAssets = BUNDLED_ASSETS,
): BrowserRuthL2L3PilotRuntime {
  let loading: Promise<RuthL2L3PilotCapability | null> | null = null;
  const load = () => (loading ??= loadVerified(assets).catch(() => null));

  const l2: L2ObservationReadRepository = {
    async readStep(input) {
      const capability = await load();
      return capability ? capability.l2.readStep(input) : null;
    },
  };
  const l3: L3RelationshipReadRepository = {
    async readForL2Record(input) {
      const capability = await load();
      return capability
        ? capability.l3.readForL2Record(input)
        : { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: false, relationships: [], hotspots: [] };
    },
  };
  const capability = Object.freeze({ appliesTo: isRuthL2L3PilotAddress, l2, l3 });
  let projectionGuide: AnalysisProjectionGuideShape;
  try {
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
  } catch {
    projectionGuide = Object.freeze({
      valid: false,
      mappings: Object.freeze([]),
      uncolored: Object.freeze([]),
    });
  }
  const stepAnalysis = createStepAnalysisAdapter({
    l2,
    l3,
    projectionPolicy: createAnalysisProjectionPolicy(projectionGuide),
  });
  return Object.freeze({ capability, stepAnalysis });
}
