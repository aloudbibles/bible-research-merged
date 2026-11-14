import type { PassageFingerprintReadModel } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import type { FingerprintPassageQuery } from "../../src/core/fingerprint/FingerprintPersistence.js";

export const genesisQuery: FingerprintPassageQuery = {
  workCode: "CUVS",
  passage: { bookCode: "Gen", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 1 },
};

export function passageFingerprintModel(
  query = genesisQuery, revisionNumbers = [1],
): PassageFingerprintReadModel {
  return {
    ...query,
    fingerprints: [{
      artifactId: "synthetic-artifact", artifactKey: "synthetic-key", artifactType: "PASSAGE_FINGERPRINT",
      passage: { ...query.passage, startVerse: 1, endVerse: 31, canonicalLabel: "Gen.1.1-Gen.1.31" },
      revisions: revisionNumbers.map((revisionNumber) => ({
        revisionId: `synthetic-revision-${revisionNumber}`, revisionNumber,
        methodCode: "METHOD_B", contractVersion: "synthetic", generatorType: "SYSTEM",
        generatorIdentity: "Synthetic generator", generationStatus: "GENERATED", usabilityJudgment: null,
        witness: { witnessRefId: "synthetic-witness", workCode: query.workCode, languageCode: "en", sourceVersion: null },
        vocabulary: { snapshotId: "synthetic-vocabulary", snapshotCode: "synthetic", snapshotVersion: "1" },
        steps: Array.from({ length: 6 }, (_, index) => ({
          stepId: `synthetic-step-${index + 1}`, stepLabel: `S0${index + 1}`, stepOrder: index + 1,
          sourceRange: `${query.passage.bookCode} ${query.passage.startChapter}:${index + 1}`,
          sourceSummary: `Synthetic source summary ${index + 1}`,
          actorObservation: "Exact synthetic actor observation", actionObservation: "Synthetic action observation",
          targetObservation: "Synthetic target observation", resultingStateObservation: "Synthetic resulting state",
          relationOrderObservation: "Synthetic order", uncertainty: index === 0 ? "Synthetic uncertainty" : null,
          resolutions: (["ACTOR_ROLE", "ACTION", "TARGET_ROLE", "RESULTING_STATE", "ORDERING"] as const).map((fieldCode) => ({
            resolutionId: `synthetic-resolution-${index}-${fieldCode}`, fieldCode,
            resolutionOutcome: "UNRESOLVED_OBSERVATION", selectedConceptCode: null,
            alternatives: [], proposalId: null, reason: null, textualAnchor: null,
            informationLost: null, addedPremise: null, forcedFitWarning: null,
          })),
        })),
      })),
    }],
  };
}
