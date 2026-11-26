import type { PassageFingerprintStructureStep } from "../application/fingerprint/projectPassageFingerprintStructure.js";
import type { ProjectedFingerprintStep } from "../application/fingerprint/crossWorkFingerprintProjection.js";
import type { KjvToJndProjectedFingerprintStep } from "../application/fingerprint/kjvToJndFingerprintProjection.js";
import type { Verse } from "../core/scripture/Verse.js";

type ProjectedStep = ProjectedFingerprintStep | KjvToJndProjectedFingerprintStep;
type DecoratableStep = PassageFingerprintStructureStep | ProjectedStep;

export interface PassageStepDecoration {
  readonly step: PassageFingerprintStructureStep;
  readonly token: number;
  readonly isStart: boolean;
  readonly isEnd: boolean;
  readonly isMarker: boolean;
  readonly rangeStart: number;
  readonly rangeEnd: number;
  readonly isFocused: boolean;
  readonly isActive: boolean;
  readonly isDimmed: boolean;
}

export function decoratePassageFingerprintVerse(
  steps: readonly DecoratableStep[],
  workCode: string,
  verse: Verse,
  activeKey: string | null,
  focusedKey: string | null,
): PassageStepDecoration | undefined {
  if (verse.workCode !== workCode || verse.reference.workCode !== workCode ||
      verse.reference.bookNumber !== verse.bookNumber ||
      verse.reference.chapterNumber !== verse.chapterNumber ||
      verse.reference.verseNumber !== verse.verseNumber) return undefined;
  const projected = (item: DecoratableStep): item is ProjectedStep =>
    "targetSegments" in item || "visibleTargetFragments" in item;
  const segments = (item: DecoratableStep) =>
    "visibleTargetFragments" in item
      ? item.visibleTargetFragments
      : "targetSegments" in item ? item.targetSegments : undefined;
  const step = steps.find((item) => item.bookCode === verse.reference.osisId &&
    item.chapter === verse.chapterNumber &&
    (projected(item)
      ? segments(item)!.some((segment) =>
        segment.startVerse <= verse.verseNumber && verse.verseNumber <= segment.endVerse)
      : item.startVerse <= verse.verseNumber && verse.verseNumber <= item.endVerse));
  const segment = step && projected(step)
    ? segments(step)!.find((item) =>
      item.startVerse <= verse.verseNumber && verse.verseNumber <= item.endVerse)
    : step;
  const firstFragment = step && projected(step) ? segments(step)?.[0] : step;
  const markerRange = step && projected(step) &&
    "excludedTargetVerses" in step && step.excludedTargetVerses.length > 0
    ? firstFragment
    : segment;
  return step && {
    step, token: (step.stepOrder - 1) % 4,
    isStart: verse.verseNumber === segment?.startVerse,
    isEnd: verse.verseNumber === segment?.endVerse,
    isMarker: verse.verseNumber === markerRange?.startVerse,
    rangeStart: segment?.startVerse ?? step.startVerse,
    rangeEnd: segment?.endVerse ?? step.endVerse,
    isFocused: step.key === focusedKey,
    isActive: step.key === activeKey,
    isDimmed: activeKey !== null && step.key !== activeKey,
  };
}
