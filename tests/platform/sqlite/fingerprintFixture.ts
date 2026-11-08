import type {
  ConceptResolution, FingerprintPersistenceDraft, FingerprintRevisionDraft,
  HistoricalAmbiguityCompatibilityCommand, PersistedFingerprintStep, ReviewDecisionInput,
} from "../../../src/core/fingerprint/FingerprintPersistence.js";
import { prepareHistoricalAmbiguityCompatibilityWrite } from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";

export const FIXTURE_TIME = "2026-11-08T00:00:00.000Z";

export function fingerprintFixture(suffix = "one"): FingerprintRevisionDraft {
  function resolution(
    id: string, overrides: Partial<ConceptResolution> = {},
  ): ConceptResolution {
    return {
      resolutionId: `resolution:synthetic:${suffix}:${id}`, fieldCode: "ACTION",
      resolutionOutcome: "EXISTING_CONCEPT", selectedConceptCode: "MOVE", alternatives: [],
      reason: "Synthetic controlled abstraction", textualAnchor: "Luke 15:11",
      informationLost: null, addedPremise: null, forcedFitWarning: null,
      extension: { synthetic: true }, proposal: null, ...overrides,
    };
  }
  function step(order: number, overrides: Partial<PersistedFingerprintStep> = {}): PersistedFingerprintStep {
    return {
      stepId: `step:synthetic:${suffix}:${order}`, stepLabel: `S0${order}`, stepOrder: order,
      sourceRange: `Luke 15:${10 + order}`, sourceSummary: `Synthetic structural summary ${order}; not Scripture text`,
      actorObservation: "An unspecified participant", actionObservation: "A described movement",
      targetObservation: "A destination", resultingStateObservation: "A changed location",
      relationOrderObservation: order === 1 ? "START" : "THEN",
      uncertainty: null, multiActionPressure: false, multiParticipantPressure: false,
      granularityPressure: false, extension: { synthetic: true }, resolutions: [], ...overrides,
    };
  }
  return {
    artifactKey: "synthetic-independent-artifact",
    passage: {
      bookCode: "Luke", startChapter: 15, startVerse: 11, endChapter: 15, endVerse: 32,
      canonicalLabel: "Luke 15:11-32", createdAt: FIXTURE_TIME,
    },
    witness: {
      workCode: "SYNTHETIC_WORK_A", languageCode: "en",
      sourceVersion: "synthetic-fixture-v1", contentHash: null, createdAt: FIXTURE_TIME,
    },
    vocabulary: {
      snapshotCode: "SYNTHETIC_COARSE_VOCABULARY", snapshotVersion: "1", status: "FROZEN",
      definition: { synthetic: true, concepts: ["MOVE", "RETURN", "APPROACH"], extension: { z: 2, a: 1 } },
      createdAt: FIXTURE_TIME,
    },
    parentRevisionId: null, supersedesRevisionId: null, methodCode: "METHOD_B",
    contractVersion: "fingerprint-persistence/1", generatorType: "SYSTEM",
    generatorIdentity: "synthetic-fixture-generator", generationStatus: "GENERATED",
    usabilityJudgment: "REQUIRES_REVIEW", createdAt: FIXTURE_TIME,
    steps: [
      step(1, {
        multiActionPressure: true, actorObservation: "  Exact synthetic observation \n",
        resolutions: [
          resolution("existing"),
          resolution("ambiguous", {
            fieldCode: "TARGET_ROLE", resolutionOutcome: "AMBIGUOUS", selectedConceptCode: null,
            alternatives: ["RETURN", "APPROACH"], informationLost: "Direction remains uncertain",
            addedPremise: "Choosing RETURN would presume an earlier location",
            forcedFitWarning: "Do not force a destination into an actor role",
            extension: { unknownFutureField: { items: [null, false, 3, "retained"] } },
          }),
        ],
      }),
      step(2, {
        multiParticipantPressure: true, uncertainty: "Participant grouping is unresolved",
        resolutions: [
          resolution("unresolved", { fieldCode: "ACTOR_ROLE", resolutionOutcome: "UNRESOLVED_OBSERVATION", selectedConceptCode: null }),
          resolution("not-applicable", { fieldCode: "ORDERING", resolutionOutcome: "NOT_APPLICABLE", selectedConceptCode: null, reason: "" }),
        ],
      }),
      step(3, {
        granularityPressure: true,
        resolutions: [
          resolution("proposal", {
            fieldCode: "RESULTING_STATE", resolutionOutcome: "NEW_CONCEPT_PROPOSAL", selectedConceptCode: null,
            proposal: {
              proposalId: `proposal:synthetic:${suffix}`, fieldDomain: "RESULTING_STATE",
              proposedCanonicalCode: "SYNTHETIC_UNCLASSIFIED_STATE",
              proposedDefinition: "A synthetic state outside this fixture vocabulary",
              textualAnchor: "Luke 15:13", observedExample: "Synthetic example, not a textual quotation",
              nearestExistingConcepts: ["MOVE", "RETURN"],
              whyExistingInsufficient: "Movement does not describe the observed state",
              informationLostIfForced: "The distinct state would be lost",
              possibleBoundaryExample: "A synthetic unchanged-location state",
              proposerIdentity: "synthetic-fixture-generator", generationMethod: "METHOD_B",
              secondPassageEvidenceStatus: "NOT_CHECKED", proposalStatus: "RETAINED_UNADOPTED",
              createdAt: FIXTURE_TIME,
            },
          }),
          resolution("relation", { fieldCode: "SEMANTIC_RELATION", selectedConceptCode: "APPROACH" }),
        ],
      }),
    ],
  };
}

export const REVIEW_FIXTURE: ReviewDecisionInput = {
  reviewerIdentity: "synthetic-reviewer", reviewType: "USER_REVIEW", decision: "ACCEPTED_WITH_FINDINGS",
  findings: { synthetic: true, informationLoss: ["Direction remains uncertain"], pressure: ["granularity"] },
  rationale: "Fixture review only; no Concept adoption", createdAt: FIXTURE_TIME,
};

// Controlled persistence scaffolding plus the exact S06 field; not a complete MY Artifact.
export function historicalAmbiguityFixture(suffix = "historical") {
  const ordinary = fingerprintFixture(suffix);
  const command: HistoricalAmbiguityCompatibilityCommand = {
    source: {
      experimentId: "FP-MVP-02A",
      historicalContractId: "FP-MVP-02A:MY:S06:TARGET_ROLE:HISTORICAL_PROTOCOL_CONTEXT",
      sourceEvidenceId: "FP-MVP-02A-PASSAGE-A-METHOD-B-MY-RECOVERED-SOURCE",
      analyst: "MY", methodCode: "METHOD_B",
      passage: { bookCode: "Luke", startChapter: 15, startVerse: 11, endChapter: 15, endVerse: 32 },
    },
    binding: {
      artifactKey: "controlled-s06-compatibility-test", revisionNumber: 1,
      parentRevisionId: null, supersedesRevisionId: null,
      stepId: `step:controlled:${suffix}:6`, stepLabel: "S06", stepOrder: 6, sourceRange: "Luke 15:28",
    },
    resolution: {
      kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION",
      compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY",
      resolutionId: `resolution:controlled:${suffix}:target`, fieldCode: "TARGET_ROLE",
      historicalOutcome: "AMBIGUOUS", historicalSelectedConcept: "NONE", historicalAlternatives: ["ROLE_CHILD"],
      reason: "The father's urging targets the older son, while the older son's refusal principally concerns entering/participating rather than acting upon a participant.",
      textualAnchor: null,
      informationLost: "The difference between refusing participation and being the recipient of the father's appeal.",
      addedPremise: "NONE", forcedFitWarning: "NO", proposal: null,
    },
  };
  const draft: FingerprintPersistenceDraft = {
    ...ordinary, artifactKey: command.binding.artifactKey,
    steps: [
      ...ordinary.steps,
      ...[4, 5, 6].map((order) => ({
        ...ordinary.steps[2], stepId: `step:controlled:${suffix}:${order}`,
        stepLabel: `S0${order}`, stepOrder: order,
        sourceRange: order === 6 ? command.binding.sourceRange : "Synthetic scaffolding only",
        sourceSummary: "Controlled persistence scaffolding; not recovered MY Step content",
        resolutions: order === 6 ? [{
          ...command.resolution, source: command.source,
          extension: { preservedSourceData: [null, "", false, { future: "opaque" }] },
        }] : [],
      })),
    ],
  };
  return { command, prepared: prepareHistoricalAmbiguityCompatibilityWrite(command), draft };
}
