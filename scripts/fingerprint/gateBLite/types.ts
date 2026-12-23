import type { FingerprintRevision } from "../../../src/core/fingerprint/FingerprintPersistence.js";

export interface ChapterCoordinate {
  readonly bookCode: string;
  readonly chapter: number;
  readonly absoluteChapterNumber: number;
}

export interface ChapterProfile extends ChapterCoordinate {
  readonly workCode: "KJV";
  readonly stepCount: number;
  readonly representedVerseCount: number;
  readonly serializedFingerprintBytes: number;
  readonly sourceRangeSpan: {
    readonly rangeCount: number;
    readonly minimumVerses: number;
    readonly maximumVerses: number;
    readonly meanVerses: number;
  };
  readonly nonEmptyFieldCounts: Readonly<Record<string, number>>;
  readonly representationDensity: Readonly<Record<string, number>>;
  readonly unsupportedProfileDimensions: readonly string[];
}

export interface NativeChapterFingerprint {
  readonly coordinate: ChapterCoordinate;
  readonly revision: FingerprintRevision;
  readonly serializedFingerprintBytes: number;
}

export type CandidateFamily =
  | "INV-CAND-001"
  | "INV-CAND-002"
  | "INV-CAND-003"
  | "INV-CAND-004"
  | "INV-CAND-005"
  | "BACKGROUND_OR_CONFOUND_PRONE";

export type FindingClassification =
  | "PRIMARY_QUALIFYING"
  | "SECONDARY_OBSERVATION"
  | "BACKGROUND_OR_CONFOUND_PRONE"
  | "REJECTED"
  | "UNRESOLVED";

export type Specificity = "HIGH" | "MEDIUM" | "LOW";
export type Cost = "LOW" | "MEDIUM" | "HIGH";
export type DualSidedStatus = "COMPLETE" | "PARTIAL" | "ONE_SIDED";
export type UnsupportedInference = "NONE" | "MINOR" | "MATERIAL";

export interface FamilyChecks {
  readonly stateOrPerceptionPresentOnBothSides?: boolean;
  readonly divergentOutcomePresentOnBothSides?: boolean;
  readonly resourceTransferPresentOnBothSides?: boolean;
  readonly moralSocialOutcomePresentOnBothSides?: boolean;
  readonly humanClaimPresentOnBothSides?: boolean;
  readonly authoritativeCorrectionPresentOnBothSides?: boolean;
}

export interface AssessmentFinding {
  readonly findingId: string;
  readonly candidateFamily: CandidateFamily;
  readonly anchorEvidence: readonly string[];
  readonly candidateEvidence: readonly string[];
  readonly anchorStructure: string;
  readonly candidateStructure: string;
  readonly correspondence: string;
  readonly materialDifference: string;
  readonly specificity: Specificity;
  readonly explanationCost: Cost;
  readonly genericity: Cost;
  readonly schemaCommonality: Cost;
  readonly dualSidedStatus: DualSidedStatus;
  readonly unsupportedInference: UnsupportedInference;
  readonly finalClassification: FindingClassification;
  readonly familyChecks: FamilyChecks;
}

export const ASSESSMENT_COUNT_KEYS = [
  "PRIMARY_HIGH_SPECIFICITY_COUNT",
  "PRIMARY_MEDIUM_SPECIFICITY_COUNT",
  "SECONDARY_OBSERVATION_COUNT",
  "BACKGROUND_CONFOUND_COUNT",
  "ONE_SIDED_COUNT",
  "REJECTED_COUNT",
  "UNRESOLVED_COUNT",
  "HIGH_EXPLANATION_COST_COUNT",
  "GENERIC_FEATURE_COUNT",
  "SCHEMA_COMMON_FEATURE_COUNT",
  "UNSUPPORTED_INFERENCE_COUNT",
] as const;

export type AssessmentCountKey = (typeof ASSESSMENT_COUNT_KEYS)[number];
export type AssessmentCounts = Readonly<Record<AssessmentCountKey, number>>;

export interface AssessmentPair {
  readonly candidateId: string;
  readonly findings: readonly AssessmentFinding[];
  readonly reportedCounts: AssessmentCounts;
  readonly reportedScore: number;
  readonly confidence: string;
  readonly unresolvedNotes: readonly string[];
}

export interface AssessmentResponse {
  readonly formatVersion: string;
  readonly experimentId: string;
  readonly packetId: string;
  readonly assessor: {
    readonly provider: string;
    readonly modelOrAgent: string;
    readonly runId: string;
  };
  readonly pairs: readonly AssessmentPair[];
  readonly reportedRanking: readonly string[];
  readonly boundaryValidation: Readonly<Record<string, boolean>>;
}

export interface CandidateFingerprint {
  readonly candidateId: string;
  readonly workCode: "KJV";
  readonly steps: readonly {
    readonly stepId: string;
    readonly stepLabel: string;
    readonly stepOrder: number;
    readonly sourceRange: string;
    readonly sourceSummary: string;
    readonly actorObservation: string;
    readonly actionObservation: string;
    readonly targetObservation: string;
    readonly resultingStateObservation: string;
    readonly relationOrderObservation: string;
    readonly uncertainty: string | null;
    readonly resolutions: readonly {
      readonly fieldCode: string;
      readonly resolutionOutcome: string;
      readonly selectedConceptCode: string | null;
      readonly alternatives: readonly string[];
      readonly reason: string | null;
      readonly informationLost: string | null;
      readonly addedPremise: string | null;
      readonly forcedFitWarning: string | null;
    }[];
  }[];
}

export interface BlindPacket {
  readonly formatVersion: "BRMKjvFingerprintGateBLitePacket";
  readonly experimentId: string;
  readonly packetId: string;
  readonly workCode: "KJV";
  readonly assetManifestIdentity: string;
  readonly anchor: CandidateFingerprint & { readonly candidateId: string };
  readonly candidates: readonly [CandidateFingerprint, CandidateFingerprint, CandidateFingerprint];
  readonly candidateFeatureContract: unknown;
  readonly assessorPrompt: string;
  readonly responseJsonSchema: unknown;
  readonly packetHash: string;
}

export interface PrivateCandidateMapping {
  readonly candidateId: string;
  readonly role: "REAL" | "DECOY_A" | "DECOY_B";
  readonly coordinate: ChapterCoordinate;
}

export interface PrivatePacketMapping {
  readonly packetId: string;
  readonly anchor: ChapterCoordinate;
  readonly candidates: readonly PrivateCandidateMapping[];
}

export interface PrivateMapping {
  readonly formatVersion: "BRMKjvFingerprintGateBLitePrivateMap";
  readonly experimentId: string;
  readonly seed: string;
  readonly packets: readonly PrivatePacketMapping[];
}

export interface ScoredCandidate {
  readonly candidateId: string;
  readonly findings: readonly AssessmentFinding[];
  readonly reportedCounts: AssessmentCounts;
  readonly reportedScore: number;
  readonly counts: AssessmentCounts;
  readonly score: number;
  readonly totalFindingCount: number;
  readonly plausibleFindingCount: number;
  readonly mechanicallyDowngradedFindings: readonly {
    readonly findingId: string;
    readonly reasons: readonly string[];
  }[];
  readonly familyCapExcludedFindings: readonly string[];
  readonly genericRate: number;
}

export interface ScoredPair {
  readonly candidateId: string;
  readonly ranking: readonly {
    readonly rank: number;
    readonly score: number;
    readonly candidateIds: readonly string[];
  }[];
  readonly candidates: readonly ScoredCandidate[];
}

export interface ScoredResult {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteScored";
  readonly experimentId: string;
  readonly packetId: string;
  readonly packetHash: string;
  readonly responseHash: string;
  readonly candidates: readonly ScoredCandidate[];
  readonly ranking: ScoredPair["ranking"];
  readonly reportedDifferences: readonly {
    readonly candidateId: string;
    readonly countDeltas: Readonly<Record<AssessmentCountKey, number>>;
    readonly scoreDelta: number;
    readonly reportedRankingValid: boolean;
  }[];
  readonly boundaryValidation: Readonly<Record<string, boolean>>;
  readonly scoredArtifactHash: string;
}

export interface FreezeManifest {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteFreeze";
  readonly experimentId: string;
  readonly packetId: string;
  readonly selectionFreezeHash: string;
  readonly packetHash: string;
  readonly responseHash: string;
  readonly scoredResultHash: string;
}

export type GateBLiteRunSetId = "copilot" | "grok";
export type GateBLitePacketId = "PACKET-P1" | "PACKET-P2" | "PACKET-P3";
export type GateBLiteGateOutcome =
  | "PASS" | "CONDITIONAL_PASS" | "FAIL_NO_DISCRIMINATION" | "FAIL_TRIVIAL_DECOYS"
  | "FAIL_RUBRIC_LEAKAGE" | "FAIL_OVERGENERATION" | "FAIL_UNDERDETECTION" | "INVALID"
  | "REVIEW_REQUIRED";

export interface RunSetFreezePacket {
  readonly packetId: GateBLitePacketId;
  readonly packetHash: string;
  readonly responseHash: string;
  readonly scoredResultHash: string;
}

export interface RunSetFreezeManifest {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteRunSetFreeze";
  readonly experimentId: string;
  readonly runSetId: GateBLiteRunSetId;
  readonly packets: readonly RunSetFreezePacket[];
}

export interface RunSetCandidateSummary {
  readonly candidateId: string;
  readonly role: "REAL" | "DECOY_A" | "DECOY_B";
  readonly score: number;
  readonly qualifyingPrimaryFamilies: readonly string[];
  readonly qualifyingPrimaryCount: number;
  readonly genericFindingCount: number;
  readonly backgroundFindingCount: number;
  readonly unresolvedFindingCount: number;
  readonly mechanicallyDowngradedCount: number;
  readonly familyCapExcludedCount: number;
}

export interface RunSetPacketResult extends UnblindedPacketResult {
  readonly packetId: GateBLitePacketId;
  readonly candidateSummaries: readonly RunSetCandidateSummary[];
  readonly mechanicalDowngradeCount: number;
  readonly familyCapExcludedCount: number;
}

export interface RunSetUnblindedResult {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteRunSetUnblinded";
  readonly experimentId: string;
  readonly runSetId: GateBLiteRunSetId;
  readonly scoreFreezeHash: string;
  readonly gateOutcome: GateBLiteGateOutcome;
  readonly packets: readonly RunSetPacketResult[];
  readonly checks: Readonly<Record<string, boolean>>;
  readonly reviewRequiredReasons: readonly string[];
  readonly resultHash: string;
}

export type AssessorComparisonClassification =
  | "MODEL_CONCORDANT_PASS" | "MODEL_CONCORDANT_CONDITIONAL"
  | "MODEL_CONCORDANT_FAILURE" | "MODEL_PARTIAL_AGREEMENT"
  | "MODEL_DISAGREEMENT" | "MODEL_INVALID" | "REVIEW_REQUIRED";

export interface AssessorPacketComparison {
  readonly packetId: GateBLitePacketId;
  readonly copilot: {
    readonly realPairRank: number;
    readonly pairwiseWinStatus: UnblindedPacketResult["pairwiseWinStatus"];
    readonly realPairScore: number;
    readonly bestDecoyScore: number;
    readonly realPairMargin: number;
    readonly qualifyingPrimaryFamilies: readonly string[];
    readonly qualifyingPrimaryCount: number;
    readonly unresolvedCounts: Readonly<Record<string, number>>;
    readonly mechanicalDowngradeCount: number;
    readonly genericFindingCount: number;
    readonly backgroundFindingCount: number;
    readonly candidateSummaries: readonly RunSetCandidateSummary[];
  };
  readonly grok: AssessorPacketComparison["copilot"];
  readonly rankAgreement: boolean;
  readonly winnerAgreement: boolean;
  readonly primaryFamilyAgreement: boolean;
  readonly qualifyingPrimaryAgreement: boolean;
  readonly scoreDirectionAgreement: boolean;
  readonly marginSignAgreement: boolean;
  readonly unresolvedBehaviorAgreement: boolean;
  readonly mechanicalDowngradeCountAgreement: boolean;
  readonly disagreementNotes: readonly string[];
}

export interface AssessorComparisonReport {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteAssessorComparison";
  readonly experimentId: string;
  readonly classification: AssessorComparisonClassification;
  readonly runs: Readonly<Record<GateBLiteRunSetId, {
    readonly gateOutcome: GateBLiteGateOutcome;
    readonly resultHash: string;
  }>>;
  readonly packets: readonly AssessorPacketComparison[];
  readonly mergedGateOutcome: null;
  readonly mergedScore: null;
  readonly findingsMerged: false;
  readonly reviewRequiredReasons: readonly string[];
}

export interface SelectionFreezeManifest {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteSelectionFreeze";
  readonly experimentId: string;
  readonly seed: string;
  readonly selectionHash: string;
  readonly exclusionHash: string;
  readonly privateMapHash: string;
  readonly packetHashes: Readonly<Record<string, string>>;
}

export interface UnblindedPacketResult {
  readonly packetId: string;
  readonly realCandidateId: string;
  readonly realCandidateIdentity: ChapterCoordinate;
  readonly decoyCandidateIds: readonly string[];
  readonly decoyIdentities: readonly {
    readonly candidateId: string;
    readonly role: "DECOY_A" | "DECOY_B";
    readonly coordinate: ChapterCoordinate;
  }[];
  readonly realPairRank: number;
  readonly realPairRanksLast: boolean;
  readonly realPairScore: number;
  readonly bestDecoyScore: number;
  readonly realPairMargin: number;
  readonly realPrimaryQualifyingCount: number;
  readonly bestDecoyPrimaryQualifyingCount: number;
  readonly bestDecoyGenericRates: readonly { readonly candidateId: string; readonly rate: number }[];
  readonly realGenericRate: number;
  readonly unresolvedCounts: Readonly<Record<string, number>>;
  readonly pairwiseWinStatus: "WIN" | "TIE" | "LOSS";
}
