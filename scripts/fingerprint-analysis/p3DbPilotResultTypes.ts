export type P3InterfaceRetention = "RETAIN" | "WEAK_RETAIN" | "REJECT";

export type P3ConclusionStrength =
  | "FINAL_VERDICT"
  | "DIVINE_PRINCIPLE"
  | "TEXTUAL_REMINDER"
  | "STRUCTURAL_OBSERVATION"
  | "OPEN_QUESTION"
  | "UNRESOLVED";

export type P3TextualDecision =
  | "CONFIRMED_UNCHANGED"
  | "CONFIRMED_NARROWED"
  | "CONFIRMED_REFRAMED"
  | "DOWNGRADED_BY_TEXT"
  | "MERGED_AFTER_TEXT"
  | "REJECTED_AFTER_TEXT";

export type P3OverlapType =
  | "NONE"
  | "SHARED_EVIDENCE"
  | "PARENT_CHILD"
  | "SAME_RELATION_DIFFERENT_VIEW"
  | "PARTIAL_QUESTION_OVERLAP";

export type P3Tier =
  | "TIER_1_TEXTUALLY_STRONG"
  | "TIER_2_STRUCTURALLY_USEFUL"
  | "TIER_3_EXPLORATORY";

export type P3ResultErrorCode =
  | "RESULT_INVALID"
  | "INPUT_HASH_MISMATCH"
  | "UNKNOWN_STEP_ID"
  | "MATRIX_COUNT_MISMATCH"
  | "CANONICAL_DECISION_COUNT_MISMATCH"
  | "SEMANTIC_CLUSTER_COUNT_MISMATCH"
  | "CONCLUSION_COUNT_MISMATCH";

export interface P3ChapterResultIdentity {
  readonly workCode: "KJV";
  readonly bookCode: "Ezek" | "2Thess";
  readonly chapter: 12 | 2;
  readonly absoluteChapter: number;
}

export interface P3ModelResult {
  readonly format: "BRMP3ModelResult";
  readonly version: 1;
  readonly runIdentity: {
    readonly runId: "p3-gca-db-v1";
    readonly protocolVersion: "V3.1+P2-C01-C06-PATCH-01";
    readonly modelRequested: "GPT 6 Luna";
    readonly modelActual: string;
    readonly inputHashes: Readonly<Record<string, string>>;
  };
  readonly identityCheck: {
    readonly status: "PASS";
    readonly chapterA: P3ChapterResultIdentity;
    readonly chapterB: P3ChapterResultIdentity;
    readonly mapping: {
      readonly formula: "(1932-n)%1189";
      readonly inputAbsoluteChapter: number;
      readonly expectedMappedChapter: number;
      readonly resultZeroPolicy: "MAP_ZERO_TO_1189" | "REJECT_ZERO";
    };
  };
  readonly extraction: {
    readonly selectedRevisionIds: Readonly<{ chapterA: string; chapterB: string }>;
    readonly chapterAStepIds: readonly string[];
    readonly chapterBStepIds: readonly string[];
  };
  readonly directedMatrix: readonly P3DirectedMatrixRow[];
  readonly directionalCandidates: readonly P3DirectionalCandidate[];
  readonly canonicalCandidatesFrozen: {
    readonly status: "FINGERPRINT_EXTRACTION_FROZEN";
    readonly candidates: readonly P3CanonicalCandidate[];
  };
  readonly textReviewDecisions: {
    readonly decisions: readonly P3TextReviewDecision[];
    readonly allPassReviewWarningTriggered: boolean;
    readonly allPassReviewExplanation: string | null;
  };
  readonly responsibilityAudit: {
    readonly rows: readonly P3ResponsibilityRow[];
  };
  readonly lossAudit: {
    readonly entries: readonly P3LossAuditEntry[];
    readonly candidateLossesReconciled: boolean;
  };
  readonly semanticClusters: readonly P3SemanticCluster[];
  readonly strongestFindings: readonly P3StrongestFinding[];
  readonly counts: P3ModelResultCounts;
  readonly completion: {
    readonly status: "P3_DB_PILOT_COMPLETE" | "P3_DB_PILOT_INCOMPLETE";
    readonly databaseModified: false;
    readonly stopStatuses: readonly string[];
  };
}

export interface P3DirectedMatrixRow {
  readonly matrixId: string;
  readonly direction: "A_TO_B" | "B_TO_A";
  readonly sourceStepId: string;
  readonly targetStepId: string;
  readonly sourceRange: string;
  readonly targetRange: string;
  readonly sourceActor: string;
  readonly targetActor: string;
  readonly sourceAction: string;
  readonly targetAction: string;
  readonly sourceObject: string;
  readonly targetObject: string;
  readonly sourceCondition: string;
  readonly targetCondition: string;
  readonly sourceResult: string;
  readonly targetResult: string;
  readonly normalizedActorRelation: string;
  readonly normalizedActionRelation: string;
  readonly normalizedConditionResultRelation: string;
  readonly concreteInterfaces: readonly string[];
  readonly interfaceRetention: P3InterfaceRetention;
}

export interface P3DirectionalCandidate {
  readonly directionalCandidateId: string;
  readonly matrixId: string;
  readonly sourceSpecificElement: string;
  readonly targetSpecificElement: string;
  readonly question: string;
  readonly questionContainsSourceSpecificElement: boolean;
  readonly questionContainsTargetSpecificElement: boolean;
  readonly questionWouldStillFitUnrelatedPair: boolean;
  readonly substituteUnrelatedSourceStepId: string;
  readonly substituteUnrelatedTargetStepId: string;
  readonly substitutedQuestion: string;
  readonly questionStillWorks: boolean;
  readonly counterfactualReason: string;
  readonly interfaceRetention: Exclude<P3InterfaceRetention, "REJECT">;
}

export interface P3CanonicalCandidate {
  readonly canonicalCandidateId: string;
  readonly title: string;
  readonly memberDirectionalCandidateIds: readonly string[];
  readonly canonicalQuestion: string;
  readonly canonicalAnswerFunction: string;
  readonly distinctEvidenceUnits: readonly string[];
  readonly directionalDifference: "SUBSTANTIVE" | "RHETORICAL_ONLY" | "NONE";
  readonly normalizationDecision:
    | "KEEP_SEPARATE"
    | "MERGE_DIRECTIONAL_DUPLICATES"
    | "MERGE_TEMPLATE_DUPLICATES"
    | "MERGE_OVERLAPPING_EVIDENCE";
  readonly interfaceRetention: P3InterfaceRetention;
  readonly preTextConclusionStrength: P3ConclusionStrength;
  readonly principleSubtype?: string;
  readonly scope?: string;
  readonly generalizationAllowed?: "NONE" | "ANALOGICAL_ONLY" | "DIRECT";
  readonly whatItShows: string;
  readonly whatItDoesNotShow: string;
}

export interface P3TextEvidence {
  readonly chapter: "A" | "B";
  readonly verse: number;
  readonly quote: string;
}

export interface P3TextReviewDecision {
  readonly canonicalCandidateId: string;
  readonly preTextClaim: string;
  readonly supportingText: readonly P3TextEvidence[];
  readonly limitingText: readonly P3TextEvidence[];
  readonly contradictingText: readonly P3TextEvidence[];
  readonly missingExpectedText: readonly string[];
  readonly textualFinding: string;
  readonly postTextClaim: string;
  readonly changedFields: readonly string[];
  readonly changeReason: string;
  readonly doesTextSupportInterface: boolean;
  readonly doesTextSupportQuestion: boolean;
  readonly doesTextSupportAnswerFunction: boolean;
  readonly doesTextSupportConclusionStrength: boolean;
  readonly doesTextRequireDowngrade: boolean;
  readonly textualDecision: P3TextualDecision;
}

export interface P3ResponsibilityRow {
  readonly canonicalCandidateId: string;
  readonly dutyBearer: string;
  readonly dutyBeneficiary: string;
  readonly resourceSource: string;
  readonly resourceRecipient: string;
  readonly burdenBearer: string;
  readonly finalController: string;
}

export interface P3LossAuditEntry {
  readonly directionalCandidateId: string;
  readonly disposition: "CANONICALIZED" | "DROPPED";
  readonly canonicalCandidateId: string | null;
  readonly reason: string;
}

export interface P3SemanticCluster {
  readonly clusterId: string;
  readonly title: string;
  readonly primaryCanonicalCandidateIds: readonly string[];
  readonly secondaryCanonicalCandidateIds: readonly string[];
  readonly coreQuestion: string;
  readonly answerFunction: string;
  readonly conclusionStrength: P3ConclusionStrength;
  readonly principleSubtype?: string;
  readonly scope?: string;
  readonly generalizationAllowed?: "NONE" | "ANALOGICAL_ONLY" | "DIRECT";
  readonly tier: P3Tier;
  readonly overlapsWithClusters: readonly string[];
  readonly overlapType: P3OverlapType;
  readonly independentFinding: boolean;
  readonly whatItShows: string;
  readonly whatItDoesNotShow: string;
}

export interface P3StrongestFinding {
  readonly findingId: string;
  readonly semanticClusterId: string;
  readonly title: string;
  readonly finding: string;
}

export interface P3ModelResultCounts {
  readonly chapterAStepCount: number;
  readonly chapterBStepCount: number;
  readonly matrixRowCount: number;
  readonly retainedDirectionalRecordCount: number;
  readonly weakRetainedDirectionalRecordCount: number;
  readonly rejectedMatrixRowCount: number;
  readonly preTextCanonicalCandidateCount: number;
  readonly confirmedUnchangedCount: number;
  readonly confirmedNarrowedCount: number;
  readonly confirmedReframedCount: number;
  readonly downgradedByTextCount: number;
  readonly mergedAfterTextCount: number;
  readonly rejectedAfterTextCount: number;
  readonly semanticClusterCount: number;
  readonly independentProductFindingCount: number;
  readonly finalVerdictCount: number;
  readonly divinePrincipleCount: number;
  readonly textualReminderCount: number;
  readonly structuralObservationCount: number;
  readonly openQuestionCount: number;
  readonly unresolvedCount: number;
  readonly tier1FindingCount: number;
  readonly tier2FindingCount: number;
  readonly tier3FindingCount: number;
}

export interface P3FutureMetrics {
  readonly runStartedAt: string | null;
  readonly runFinishedAt: string | null;
  readonly elapsedWallMs: number | null;
  readonly inputPreparationMs: number | null;
  readonly agentExecutionMs: number | null;
  readonly validationMs: number | null;
  readonly humanReviewMs: number | null;
  readonly phaseTimings: Readonly<Record<
    "identity" | "matrix" | "candidateGeneration" | "normalization" |
    "textReview" | "clusterAudit" | "rendering",
    number | null
  >>;
  readonly modelRequested: string;
  readonly modelActual: string | null;
  readonly inputBytes: number | null;
  readonly outputBytes: number | null;
  readonly inputCharacters: number | null;
  readonly outputCharacters: number | null;
  readonly promptFileCount: number | null;
  readonly toolCallCount: number | null;
  readonly modelInvocationCount: number | null;
  readonly reportedInputTokens: number | null;
  readonly reportedOutputTokens: number | null;
  readonly reportedCachedTokens: number | null;
  readonly reportedCost: number | null;
  readonly reportedCostCurrency: string | null;
  readonly costEvidenceSource: string | null;
  readonly reportedBillingUnitName: string | null;
  readonly reportedBillingUnitValue: string | number | null;
}

export interface P3ModelResultValidationContext {
  readonly inputHashes: Readonly<Record<string, string>>;
  readonly chapterASteps: readonly { readonly stepId: string; readonly sourceRange: string }[];
  readonly chapterBSteps: readonly { readonly stepId: string; readonly sourceRange: string }[];
  readonly selectedRevisionIds: Readonly<{ chapterA: string; chapterB: string }>;
  readonly chapterAVerses: readonly { readonly verse: number; readonly text: string }[];
  readonly chapterBVerses: readonly { readonly verse: number; readonly text: string }[];
}
