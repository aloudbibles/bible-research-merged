import type { PassageFingerprintStructureStep } from "../application/fingerprint/projectPassageFingerprintStructure.js";
import type { ProjectedFingerprintStep } from "../application/fingerprint/crossWorkFingerprintProjection.js";
import type { Verse } from "../core/scripture/Verse.js";

export interface PassageStepDecoration {
  readonly step: PassageFingerprintStructureStep;
  readonly token: number;
  readonly isStart: boolean;
  readonly isEnd: boolean;
  readonly rangeStart: number;
  readonly rangeEnd: number;
  readonly isFocused: boolean;
  readonly isActive: boolean;
  readonly isDimmed: boolean;
}

export function decoratePassageFingerprintVerse(
  steps: readonly (PassageFingerprintStructureStep | ProjectedFingerprintStep)[],
  workCode: string,
  verse: Verse,
  activeKey: string | null,
  focusedKey: string | null,
): PassageStepDecoration | undefined {
  if (verse.workCode !== workCode || verse.reference.workCode !== workCode ||
      verse.reference.bookNumber !== verse.bookNumber ||
      verse.reference.chapterNumber !== verse.chapterNumber ||
      verse.reference.verseNumber !== verse.verseNumber) return undefined;
  const projected = (item: PassageFingerprintStructureStep | ProjectedFingerprintStep):
    item is ProjectedFingerprintStep => "targetSegments" in item;
  const step = steps.find((item) => item.bookCode === verse.reference.osisId &&
    item.chapter === verse.chapterNumber &&
    (projected(item)
      ? item.targetSegments.some((segment) =>
        segment.startVerse <= verse.verseNumber && verse.verseNumber <= segment.endVerse)
      : item.startVerse <= verse.verseNumber && verse.verseNumber <= item.endVerse));
  const segment = step && projected(step)
    ? step.targetSegments.find((item) =>
      item.startVerse <= verse.verseNumber && verse.verseNumber <= item.endVerse)
    : step;
  return step && {
    step, token: (step.stepOrder - 1) % 4,
    isStart: verse.verseNumber === segment?.startVerse,
    isEnd: verse.verseNumber === segment?.endVerse,
    rangeStart: segment?.startVerse ?? step.startVerse,
    rangeEnd: segment?.endVerse ?? step.endVerse,
    isFocused: step.key === focusedKey,
    isActive: step.key === activeKey,
    isDimmed: activeKey !== null && step.key !== activeKey,
  };
}
