import type {
  ConceptResolution, FingerprintArtifact, FingerprintPassageQuery, FingerprintPassageRange,
  FingerprintPassageReader, FingerprintPersistenceStep, FingerprintRevision,
  Passage, PersistedHistoricalAmbiguityCompatibilityResolution, TextualWitnessReference, VocabularySnapshot,
} from "../../core/fingerprint/FingerprintPersistence.js";
import {
  isHistoricalAmbiguityCompatibilityResolution, validateFingerprintPassageQuery,
} from "../../core/fingerprint/fingerprintPersistenceValidation.js";

type ResolutionDetails = "resolutionId" | "fieldCode" | "reason" | "textualAnchor" |
  "informationLost" | "addedPremise" | "forcedFitWarning";

export type PassageFingerprintResolution =
  | (Pick<ConceptResolution, ResolutionDetails |
      "resolutionOutcome" | "selectedConceptCode" | "alternatives"> & {
      readonly proposalId: string | null;
    })
  | Pick<PersistedHistoricalAmbiguityCompatibilityResolution, ResolutionDetails |
      "kind" | "compatibilityClassification" | "historicalOutcome" |
      "historicalSelectedConcept" | "historicalAlternatives">;

export interface PassageFingerprintStep extends Pick<FingerprintPersistenceStep,
  "stepId" | "stepLabel" | "stepOrder" | "sourceRange" | "sourceSummary" |
  "actorObservation" | "actionObservation" | "targetObservation" |
  "resultingStateObservation" | "relationOrderObservation" | "uncertainty"
> {
  readonly resolutions: readonly PassageFingerprintResolution[];
}

export interface PassageFingerprintRevision extends Pick<FingerprintRevision,
  "revisionId" | "revisionNumber" | "methodCode" | "contractVersion" | "generatorType" |
  "generatorIdentity" | "generationStatus" | "usabilityJudgment"
> {
  readonly witness: Pick<TextualWitnessReference, "witnessRefId" | "workCode" | "languageCode" | "sourceVersion">;
  readonly vocabulary: Pick<VocabularySnapshot, "snapshotId" | "snapshotCode" | "snapshotVersion">;
  readonly steps: readonly PassageFingerprintStep[];
}

export interface PassageFingerprint extends Pick<FingerprintArtifact, "artifactId" | "artifactKey" | "artifactType"> {
  readonly passage: FingerprintPassageRange & Pick<Passage, "canonicalLabel">;
  readonly revisions: readonly PassageFingerprintRevision[];
}

export interface PassageFingerprintReadModel extends FingerprintPassageQuery {
  readonly fingerprints: readonly PassageFingerprint[];
}

function projectStep(step: FingerprintPersistenceStep): PassageFingerprintStep {
  return Object.freeze({
    stepId: step.stepId, stepLabel: step.stepLabel, stepOrder: step.stepOrder,
    sourceRange: step.sourceRange, sourceSummary: step.sourceSummary,
    actorObservation: step.actorObservation, actionObservation: step.actionObservation,
    targetObservation: step.targetObservation, resultingStateObservation: step.resultingStateObservation,
    relationOrderObservation: step.relationOrderObservation, uncertainty: step.uncertainty,
    resolutions: Object.freeze(step.resolutions.map((resolution): PassageFingerprintResolution => {
      if (isHistoricalAmbiguityCompatibilityResolution(resolution)) {
        return Object.freeze({
          resolutionId: resolution.resolutionId, fieldCode: resolution.fieldCode,
          reason: resolution.reason, textualAnchor: resolution.textualAnchor,
          informationLost: resolution.informationLost, addedPremise: resolution.addedPremise,
          forcedFitWarning: resolution.forcedFitWarning,
          kind: resolution.kind, compatibilityClassification: resolution.compatibilityClassification,
          historicalOutcome: resolution.historicalOutcome,
          historicalSelectedConcept: resolution.historicalSelectedConcept,
          historicalAlternatives: Object.freeze([...resolution.historicalAlternatives] as const),
        });
      }
      return Object.freeze({
        resolutionId: resolution.resolutionId, fieldCode: resolution.fieldCode,
        reason: resolution.reason, textualAnchor: resolution.textualAnchor,
        informationLost: resolution.informationLost, addedPremise: resolution.addedPremise,
        forcedFitWarning: resolution.forcedFitWarning,
        resolutionOutcome: resolution.resolutionOutcome,
        selectedConceptCode: resolution.selectedConceptCode,
        alternatives: Object.freeze([...resolution.alternatives]),
        proposalId: resolution.proposal?.proposalId ?? null,
      });
    })),
  });
}

function projectRevision(revision: FingerprintRevision): PassageFingerprintRevision {
  return Object.freeze({
    revisionId: revision.revisionId, revisionNumber: revision.revisionNumber,
    methodCode: revision.methodCode, contractVersion: revision.contractVersion,
    generatorType: revision.generatorType, generatorIdentity: revision.generatorIdentity,
    generationStatus: revision.generationStatus, usabilityJudgment: revision.usabilityJudgment,
    witness: Object.freeze({
      witnessRefId: revision.witness.witnessRefId, workCode: revision.witness.workCode,
      languageCode: revision.witness.languageCode, sourceVersion: revision.witness.sourceVersion,
    }),
    vocabulary: Object.freeze({
      snapshotId: revision.vocabulary.snapshotId, snapshotCode: revision.vocabulary.snapshotCode,
      snapshotVersion: revision.vocabulary.snapshotVersion,
    }),
    steps: Object.freeze([...revision.steps].sort((a, b) => a.stepOrder - b.stepOrder).map(projectStep)),
  });
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

export async function getFingerprintsForPassage(
  reader: FingerprintPassageReader,
  query: FingerprintPassageQuery,
): Promise<PassageFingerprintReadModel> {
  const validated = validateFingerprintPassageQuery(query);
  const revisions = await reader.listRevisionsForPassage(validated);
  const grouped = new Map<string, FingerprintRevision[]>();
  for (const revision of revisions) {
    const group = grouped.get(revision.artifact.artifactId);
    if (group) group.push(revision);
    else grouped.set(revision.artifact.artifactId, [revision]);
  }
  const fingerprints = [...grouped.values()].map((group): PassageFingerprint => {
    const { artifact, passage } = group[0]!;
    return Object.freeze({
      artifactId: artifact.artifactId, artifactKey: artifact.artifactKey, artifactType: artifact.artifactType,
      passage: Object.freeze({
        bookCode: passage.bookCode, startChapter: passage.startChapter, startVerse: passage.startVerse,
        endChapter: passage.endChapter, endVerse: passage.endVerse, canonicalLabel: passage.canonicalLabel,
      }),
      revisions: Object.freeze([...group].sort((a, b) => a.revisionNumber - b.revisionNumber).map(projectRevision)),
    });
  }).sort((a, b) =>
    a.passage.startChapter - b.passage.startChapter || a.passage.startVerse - b.passage.startVerse ||
    a.passage.endChapter - b.passage.endChapter || a.passage.endVerse - b.passage.endVerse ||
    compareText(a.artifactKey, b.artifactKey) || compareText(a.artifactId, b.artifactId),
  );
  return Object.freeze({ ...validated, fingerprints: Object.freeze(fingerprints) });
}
