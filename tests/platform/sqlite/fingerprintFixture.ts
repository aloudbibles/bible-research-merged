import type {
  ConceptResolution, FingerprintPersistenceDraft, FingerprintRevisionDraft,
  HistoricalAmbiguityCompatibilityCommand, PersistedFingerprintStep, ReviewDecisionInput,
} from "../../../src/core/fingerprint/FingerprintPersistence.js";
import {
  prepareHistoricalAmbiguityCompatibilityWrite,
  prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite,
} from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";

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
    generatorType: "AI", generatorIdentity: "MY",
    steps: [
      ...ordinary.steps,
      ...[4, 5, 6].map((order) => ({
        ...ordinary.steps[2], stepId: `step:controlled:${suffix}:${order}`,
        stepLabel: `S0${order}`, stepOrder: order,
        sourceRange: order === 6 ? command.binding.sourceRange : "Synthetic scaffolding only",
        sourceSummary: "Controlled persistence scaffolding; not recovered MY Step content",
        targetObservation: order === 6
          ? "The refusal concerns participation in the household celebration; the father's appeal is directed toward the older son."
          : ordinary.steps[2].targetObservation,
        uncertainty: order === 6
          ? "The father's appeal is explicit, but the supplied Action vocabulary has no precise Concept for urging or entreating."
          : ordinary.steps[2].uncertainty,
        ...(order === 6 ? {
          sourceSummary: "The older son becomes angry and refuses to enter; the father comes out and urges him.",
          actorObservation: "The older son refuses participation while the father comes toward him and urges him.",
          actionObservation: "The older son refuses to go in; the father responds by coming out and appealing to him.",
          resultingStateObservation: "Explicit disagreement exists between the older son's refusal and his father's attempt to bring him in.",
          relationOrderObservation: "THEN; the refusal responds to what the older son has learned.",
          multiActionPressure: true, multiParticipantPressure: true, granularityPressure: false,
        } : {}),
        resolutions: order === 6 ? [{
          ...command.resolution, source: command.source,
          extension: { preservedSourceData: [null, "", false, { future: "opaque" }] },
        }] : [],
      })),
    ],
  };
  return { command, prepared: prepareHistoricalAmbiguityCompatibilityWrite(command), draft };
}

// The exact preserved B1 record with only the surrounding data needed for contract tests.
export function historicalPassageBFixture(suffix = "passage-b") {
  const ordinary = fingerprintFixture(suffix);
  const command: HistoricalAmbiguityCompatibilityCommand = {
    source: {
      experimentId: "FP-MVP-02A",
      historicalContractId: "FP-MVP-02A:MY:B1:ACTION:HISTORICAL_PROTOCOL_CONTEXT",
      sourceEvidenceId: "FP-MVP-02A-PASSAGE-B-METHOD-B-MY-RECOVERED-SOURCE",
      analyst: "MY", methodCode: "METHOD_B",
      passage: { bookCode: "1Sam", startChapter: 24, startVerse: 1, endChapter: 24, endVerse: 22 },
    },
    binding: {
      artifactKey: "test-only-opaque-passage-b", revisionNumber: 1,
      parentRevisionId: null, supersedesRevisionId: null,
      stepId: `step:controlled:${suffix}:b1`, stepLabel: "B1", stepOrder: 1,
      sourceRange: "1 Samuel 24:1–3",
    },
    resolution: {
      kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION",
      compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY",
      resolutionId: `resolution:controlled:${suffix}:action`, fieldCode: "ACTION",
      historicalOutcome: "AMBIGUOUS", historicalSelectedConcept: "NONE",
      historicalAlternatives: ["ACT_ATTACK"],
      reason: "敌对追寻非常明确，但把寻找/追猎直接归为实际 ACT_ATTACK 会压平追捕与具体攻击行为之间的差别。",
      textualAnchor: "vv.1–2；v.11。",
      informationLost: "pursuit/search-for-harm 与 completed/attempted attack 的区别。",
      addedPremise: "YES if resolved as ACT_ATTACK",
      forcedFitWarning: "YES, if ACT_ATTACK were forced", proposal: null,
    },
  };
  const draft: FingerprintPersistenceDraft = {
    ...ordinary, artifactKey: command.binding.artifactKey,
    passage: { ...ordinary.passage, ...command.source.passage, canonicalLabel: "1 Samuel 24:1-22" },
    generatorType: "AI", generatorIdentity: "MY / M365 Copilot",
    steps: [{
      ...ordinary.steps[0], stepId: command.binding.stepId, stepLabel: "B1", stepOrder: 1,
      sourceRange: command.binding.sourceRange,
      sourceSummary: "扫罗获知大卫所在，带领三千人寻找大卫；大卫及跟随者藏在洞中，而扫罗进入该洞。",
      actorObservation: "扫罗及其所带领的人。",
      actionObservation: "扫罗主动追寻大卫；这一追寻使双方进入直接空间接近。",
      targetObservation: "大卫和跟随他的人。",
      resultingStateObservation: "原有敌对关系持续，同时双方进入一个扫罗并不知情的近距离情境。",
      relationOrderObservation: "Passage opening condition。",
      uncertainty: "单看“寻索”并不需要抽象成实际攻击行为，但后文大卫明确说扫罗“猎取我的命”，因此敌对追寻是文本内部支持的。此 Step 不宣称攻击已经实际发生。",
      multiActionPressure: true, multiParticipantPressure: true, granularityPressure: false,
      extension: null,
      resolutions: [{ ...command.resolution, source: command.source, extension: null }],
    }],
  };
  return { command, draft, prepared: prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(command, draft) };
}
