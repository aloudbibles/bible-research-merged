export type FingerprintJson =
  | null | boolean | number | string
  | readonly FingerprintJson[]
  | { readonly [key: string]: FingerprintJson };

export const RESOLUTION_FIELDS = [
  "ACTOR_ROLE", "ACTION", "TARGET_ROLE", "RESULTING_STATE", "ORDERING",
  "SEMANTIC_RELATION",
] as const;
export const RESOLUTION_OUTCOMES = [
  "EXISTING_CONCEPT", "AMBIGUOUS", "NEW_CONCEPT_PROPOSAL",
  "NOT_APPLICABLE", "UNRESOLVED_OBSERVATION",
] as const;
export const GENERATOR_TYPES = ["AI", "HUMAN", "SYSTEM", "ARBITRATION"] as const;
export const REVIEW_TYPES = [
  "USER_REVIEW", "CROSS_ANALYST_ARBITRATION", "METHOD_ESCALATION_REVIEW",
] as const;
export const REVIEW_DECISIONS = ["ACCEPTED", "ACCEPTED_WITH_FINDINGS", "REJECTED", "HOLD"] as const;
export const PROPOSAL_STATUSES = ["PROPOSED", "RETAINED_UNADOPTED", "REJECTED"] as const;
export const SECOND_PASSAGE_STATUSES = ["AVAILABLE", "NOT_AVAILABLE", "NOT_CHECKED"] as const;

export type FingerprintPersistenceErrorKind =
  | "schema-initialization" | "validation" | "conflict" | "missing-reference"
  | "corrupt-data" | "transaction" | "disposed" | "superseded";

export class FingerprintPersistenceError extends Error {
  constructor(
    readonly kind: FingerprintPersistenceErrorKind,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "FingerprintPersistenceError";
  }
}

export interface PassageInput {
  readonly bookCode: string;
  readonly startChapter: number;
  readonly startVerse: number;
  readonly endChapter: number;
  readonly endVerse: number;
  readonly canonicalLabel: string;
  readonly createdAt: string;
}
export interface Passage extends PassageInput { readonly passageId: string }

export type FingerprintPassageRange = Pick<
  PassageInput, "bookCode" | "startChapter" | "startVerse" | "endChapter" | "endVerse"
>;

export interface FingerprintPassageQuery {
  readonly workCode: TextualWitnessInput["workCode"];
  readonly passage: FingerprintPassageRange;
}

export interface FingerprintPassageReader {
  // Inclusive range intersection; only Revisions with this exact witness WorkCode.
  // Steps and Resolutions retain stepOrder and authored/persisted resolution order.
  listRevisionsForPassage(query: FingerprintPassageQuery): Promise<readonly FingerprintRevision[]>;
}

export interface TextualWitnessInput {
  readonly workCode: string;
  readonly languageCode: string;
  readonly sourceVersion: string | null;
  readonly contentHash: string | null;
  readonly createdAt: string;
}
export interface TextualWitnessReference extends TextualWitnessInput {
  readonly witnessRefId: string;
  readonly passageId: string;
}

export interface VocabularySnapshotInput {
  readonly snapshotCode: string;
  readonly snapshotVersion: string;
  readonly status: "FROZEN";
  readonly definition: FingerprintJson;
  readonly createdAt: string;
}
export interface VocabularySnapshot extends VocabularySnapshotInput {
  readonly snapshotId: string;
  readonly contentHash: string;
}

export interface FingerprintArtifact {
  readonly artifactId: string;
  readonly passageId: string;
  readonly artifactType: "PASSAGE_FINGERPRINT";
  readonly artifactKey: string;
  readonly createdAt: string;
}

export interface ConceptProposal {
  readonly proposalId: string;
  readonly fieldDomain: string;
  readonly proposedCanonicalCode: string;
  readonly proposedDefinition: string;
  readonly textualAnchor: string | null;
  readonly observedExample: string | null;
  readonly nearestExistingConcepts: readonly string[];
  readonly whyExistingInsufficient: string | null;
  readonly informationLostIfForced: string | null;
  readonly possibleBoundaryExample: string | null;
  readonly proposerIdentity: string;
  readonly generationMethod: string;
  readonly secondPassageEvidenceStatus: (typeof SECOND_PASSAGE_STATUSES)[number];
  readonly proposalStatus: (typeof PROPOSAL_STATUSES)[number];
  readonly createdAt: string;
}

export interface ConceptResolution {
  readonly resolutionId: string;
  readonly fieldCode: (typeof RESOLUTION_FIELDS)[number];
  readonly resolutionOutcome: (typeof RESOLUTION_OUTCOMES)[number];
  readonly selectedConceptCode: string | null;
  readonly alternatives: readonly string[];
  readonly reason: string | null;
  readonly textualAnchor: string | null;
  readonly informationLost: string | null;
  readonly addedPremise: string | null;
  readonly forcedFitWarning: string | null;
  readonly extension: FingerprintJson;
  readonly proposal: ConceptProposal | null;
}

export interface PersistedFingerprintStep {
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
  readonly multiActionPressure: boolean;
  readonly multiParticipantPressure: boolean;
  readonly granularityPressure: boolean;
  readonly extension: FingerprintJson;
  readonly resolutions: readonly ConceptResolution[];
}

export interface FingerprintRevisionDraft {
  readonly artifactKey: string;
  readonly passage: PassageInput;
  readonly witness: TextualWitnessInput;
  readonly vocabulary: VocabularySnapshotInput;
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly methodCode: string;
  readonly contractVersion: string;
  readonly generatorType: (typeof GENERATOR_TYPES)[number];
  readonly generatorIdentity: string;
  readonly generationStatus: string;
  readonly usabilityJudgment: string | null;
  readonly createdAt: string;
  readonly steps: readonly PersistedFingerprintStep[];
}

export interface HistoricalSingleAlternativeAmbiguityCompatibilityResolution {
  readonly kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION";
  readonly compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY";
  readonly resolutionId: string;
  readonly fieldCode: (typeof RESOLUTION_FIELDS)[number];
  readonly historicalOutcome: "AMBIGUOUS";
  readonly historicalSelectedConcept: "NONE";
  readonly historicalAlternatives: readonly [string];
  readonly reason: string;
  readonly textualAnchor: string | null;
  readonly informationLost: string;
  readonly addedPremise: string;
  readonly forcedFitWarning: string;
  readonly proposal: null;
}

export interface HistoricalSingleAlternativeAmbiguityCompatibilityCommand {
  readonly source: {
    readonly experimentId: "FP-MVP-02A";
    // Repository approval lookup key, not an original protocol version or byte identity.
    readonly historicalContractId: string;
    readonly sourceEvidenceId: string;
    readonly analyst: "MY";
    readonly methodCode: "METHOD_B";
    readonly passage: Pick<
      PassageInput, "bookCode" | "startChapter" | "startVerse" | "endChapter" | "endVerse"
    >;
  };
  readonly binding: {
    readonly artifactKey: string;
    readonly revisionNumber: 1;
    readonly parentRevisionId: null;
    readonly supersedesRevisionId: null;
    readonly stepId: string;
    readonly stepLabel: string;
    readonly stepOrder: number;
    readonly sourceRange: string;
  };
  readonly resolution: HistoricalSingleAlternativeAmbiguityCompatibilityResolution;
}

declare const preparedHistoricalAmbiguityWriteBrand: unique symbol;

// A field-scoped preparation receipt, not whole-Artifact readiness or import authorization.
export interface PreparedHistoricalSingleAlternativeAmbiguityCompatibilityWrite {
  readonly [preparedHistoricalAmbiguityWriteBrand]: true;
  readonly scope: "MY_S06_TARGET_ROLE_ONLY" | "HISTORICAL_SINGLE_ALTERNATIVE_AMBIGUITY_ONLY";
  readonly command: HistoricalSingleAlternativeAmbiguityCompatibilityCommand;
}

export type HistoricalAmbiguityCompatibilityResolution =
  HistoricalSingleAlternativeAmbiguityCompatibilityResolution;
export type HistoricalAmbiguityCompatibilityCommand =
  HistoricalSingleAlternativeAmbiguityCompatibilityCommand;
export type PreparedHistoricalAmbiguityCompatibilityWrite =
  PreparedHistoricalSingleAlternativeAmbiguityCompatibilityWrite;

export interface PersistedHistoricalAmbiguityCompatibilityResolution
  extends HistoricalAmbiguityCompatibilityResolution {
  readonly source: HistoricalAmbiguityCompatibilityCommand["source"];
  readonly extension: FingerprintJson;
}

export type FingerprintPersistenceResolution =
  | ConceptResolution | PersistedHistoricalAmbiguityCompatibilityResolution;

export interface FingerprintPersistenceStep extends Omit<PersistedFingerprintStep, "resolutions"> {
  readonly resolutions: readonly FingerprintPersistenceResolution[];
}

// A persistence representation, not authority to write historical content.
export interface FingerprintPersistenceDraft extends Omit<FingerprintRevisionDraft, "steps"> {
  readonly steps: readonly FingerprintPersistenceStep[];
}

export interface FingerprintRevision extends Omit<
  FingerprintPersistenceDraft, "artifactKey" | "passage" | "witness" | "vocabulary"
> {
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly artifact: FingerprintArtifact;
  readonly passage: Passage;
  readonly witness: TextualWitnessReference;
  readonly vocabulary: VocabularySnapshot;
}

export interface StoredFingerprintRevision {
  readonly revision: FingerprintRevision;
  readonly rawArtifactJson: string;
  readonly contentHash: string;
}

export interface ReviewDecisionInput {
  readonly reviewerIdentity: string;
  readonly reviewType: (typeof REVIEW_TYPES)[number];
  readonly decision: (typeof REVIEW_DECISIONS)[number];
  readonly findings: FingerprintJson;
  readonly rationale: string | null;
  readonly createdAt: string;
}
export interface ReviewDecision extends ReviewDecisionInput {
  readonly reviewId: string;
  readonly revisionId: string;
}

export interface FingerprintPersistence {
  resolvePassage(input: PassageInput): Promise<Passage>;
  resolveWitness(passageId: string, input: TextualWitnessInput): Promise<TextualWitnessReference>;
  resolveVocabularySnapshot(input: VocabularySnapshotInput): Promise<VocabularySnapshot>;
  resolveArtifact(passageId: string, artifactKey: string, createdAt: string): Promise<FingerprintArtifact>;
  appendRevision(input: FingerprintRevisionDraft): Promise<StoredFingerprintRevision>;
  loadRevision(revisionId: string): Promise<StoredFingerprintRevision | null>;
  listRevisions(artifactId: string): Promise<readonly FingerprintRevision[]>;
  appendReviewDecision(revisionId: string, input: ReviewDecisionInput): Promise<ReviewDecision>;
  listReviewDecisions(revisionId: string): Promise<readonly ReviewDecision[]>;
}
