import type { PassageFingerprintReadModel } from "./getFingerprintsForPassage.js";
import { parsePreparationSourceRange } from "../../core/fingerprint/preparation/fingerprintSourceRange.js";
import { validateFingerprintPassageQuery } from "../../core/fingerprint/fingerprintPersistenceValidation.js";

export interface PassageFingerprintStructureStep {
  readonly key: string;
  readonly artifactId: string;
  readonly revisionId: string;
  readonly stepId: string;
  readonly stepOrder: number;
  readonly bookCode: string;
  readonly chapter: number;
  readonly startVerse: number;
  readonly endVerse: number;
}

export function fingerprintStructureKey(artifactId: string, revisionId: string, stepId: string): string {
  return JSON.stringify([artifactId, revisionId, stepId]);
}

export function projectPassageFingerprintStructure(
  model: PassageFingerprintReadModel,
): readonly PassageFingerprintStructureStep[] {
  validateFingerprintPassageQuery({ workCode: model.workCode, passage: model.passage });
  const result: PassageFingerprintStructureStep[] = [];
  const keys = new Set<string>();
  for (const fingerprint of model.fingerprints) {
    const passage = fingerprint.passage;
    validateFingerprintPassageQuery({ workCode: model.workCode, passage: {
      bookCode: passage.bookCode, startChapter: passage.startChapter, startVerse: passage.startVerse,
      endChapter: passage.endChapter, endVerse: passage.endVerse,
    } });
    for (const revision of fingerprint.revisions) {
      if (revision.witness.workCode !== model.workCode) throw new Error("Fingerprint structure witness mismatch.");
      let previous: PassageFingerprintStructureStep | undefined;
      for (const step of [...revision.steps].sort((a, b) => a.stepOrder - b.stepOrder)) {
        const range = parsePreparationSourceRange(step.sourceRange, {
          family: "V05", version: 1, ordinalMode: "CANONICAL", bookAliases: {},
        });
        const key = fingerprintStructureKey(fingerprint.artifactId, revision.revisionId, step.stepId);
        if (
          !Number.isSafeInteger(step.stepOrder) || step.stepOrder < 1 || keys.has(key) ||
          range.bookCode !== passage.bookCode || range.chapter < passage.startChapter ||
          range.chapter > passage.endChapter ||
          (range.chapter === passage.startChapter && range.startVerse < passage.startVerse) ||
          (range.chapter === passage.endChapter && range.endVerse > passage.endVerse) ||
          (previous && (step.stepOrder <= previous.stepOrder || range.chapter < previous.chapter ||
            (range.chapter === previous.chapter && range.startVerse <= previous.endVerse)))
        ) throw new Error(`Invalid Fingerprint structure order or range: ${key} (${step.sourceRange}).`);
        keys.add(key);
        const projected = Object.freeze({
          ...range, key, artifactId: fingerprint.artifactId, revisionId: revision.revisionId,
          stepId: step.stepId, stepOrder: step.stepOrder,
        });
        result.push(projected);
        previous = projected;
      }
    }
  }
  const ordered = [...result].sort((a, b) =>
    (a.bookCode < b.bookCode ? -1 : a.bookCode > b.bookCode ? 1 : 0) ||
      a.chapter - b.chapter || a.startVerse - b.startVerse,
  );
  for (let index = 1; index < ordered.length; index++) {
    const previous = ordered[index - 1]!;
    const step = ordered[index]!;
    if (previous.bookCode === step.bookCode && previous.chapter === step.chapter &&
        previous.endVerse >= step.startVerse) {
      throw new Error(`Overlapping Fingerprint structures require a display decision: ${previous.key} / ${step.key}.`);
    }
  }
  return Object.freeze(result);
}
