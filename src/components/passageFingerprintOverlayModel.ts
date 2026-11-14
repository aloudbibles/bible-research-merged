import type { PassageFingerprintStructureStep } from "../application/fingerprint/projectPassageFingerprintStructure.js";
import type { Verse } from "../core/scripture/Verse.js";

export interface PassageStepDecoration {
  readonly step: PassageFingerprintStructureStep;
  readonly token: number;
  readonly isStart: boolean;
  readonly isEnd: boolean;
  readonly isFocused: boolean;
  readonly isActive: boolean;
  readonly isDimmed: boolean;
}

export function decoratePassageFingerprintVerse(
  steps: readonly PassageFingerprintStructureStep[],
  workCode: string,
  verse: Verse,
  activeKey: string | null,
  focusedKey: string | null,
): PassageStepDecoration | undefined {
  if (verse.workCode !== workCode || verse.reference.workCode !== workCode ||
      verse.reference.bookNumber !== verse.bookNumber ||
      verse.reference.chapterNumber !== verse.chapterNumber ||
      verse.reference.verseNumber !== verse.verseNumber) return undefined;
  const step = steps.find((item) => item.bookCode === verse.reference.osisId &&
    item.chapter === verse.chapterNumber &&
    item.startVerse <= verse.verseNumber && verse.verseNumber <= item.endVerse);
  return step && {
    step, token: (step.stepOrder - 1) % 4,
    isStart: verse.verseNumber === step.startVerse,
    isEnd: verse.verseNumber === step.endVerse,
    isFocused: step.key === focusedKey,
    isActive: step.key === activeKey,
    isDimmed: activeKey !== null && step.key !== activeKey,
  };
}
