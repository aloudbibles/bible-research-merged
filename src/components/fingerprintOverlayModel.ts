import { CANONICAL_BOOKS } from "../core/scripture/standardBookStructure.js";
import type { Verse } from "../core/scripture/Verse.js";

export type OverlayMode = "OFF" | "SUBTLE" | "FOCUS";

export interface OverlaySourceRange {
  readonly sourceRange: string;
  readonly bookNumber: number;
  readonly osisId: string;
  readonly chapter: number;
  readonly startVerse: number;
  readonly endVerse: number;
}

export interface FingerprintOverlayStep extends OverlaySourceRange {
  readonly stepId: string;
  readonly stepOrder: number;
  readonly label: string;
  readonly sourceSummary: string;
  readonly visualToken: string;
}

export interface FingerprintOverlayPassage extends OverlaySourceRange {
  readonly workCode: string;
  readonly steps: readonly FingerprintOverlayStep[];
}

export interface FingerprintOverlayPreview {
  readonly provenance: string;
  readonly passages: readonly FingerprintOverlayPassage[];
}

export interface VerseOverlayDecoration {
  readonly step: FingerprintOverlayStep;
  readonly isStart: boolean;
  readonly isEnd: boolean;
  readonly isActive: boolean;
}

export function parseOverlaySourceRange(sourceRange: string): OverlaySourceRange {
  const match = /^(.+) ([1-9]\d*):([1-9]\d*)(?:[–-]([1-9]\d*))?$/.exec(sourceRange);
  const book = match && CANONICAL_BOOKS.find((item) => item.title === match[1]);
  if (!match || !book) {
    throw new Error(`Unsupported overlay sourceRange: ${sourceRange}`);
  }
  const chapter = Number(match[2]);
  const startVerse = Number(match[3]);
  const endVerse = Number(match[4] ?? match[3]);
  if (
    ![chapter, startVerse, endVerse].every(Number.isSafeInteger) ||
    chapter > book.chapterCount ||
    endVerse < startVerse
  ) {
    throw new Error(`Invalid overlay sourceRange bounds: ${sourceRange}`);
  }
  return Object.freeze({
    sourceRange, bookNumber: book.bookNumber, osisId: book.osisId,
    chapter, startVerse, endVerse,
  });
}

export function createFingerprintOverlayPassage(
  key: "a" | "b",
  workCode: string,
  sourceRange: string,
  input: readonly {
    readonly stepId: string;
    readonly stepOrder: number;
    readonly sourceRange: string;
    readonly sourceSummary: string;
  }[],
): FingerprintOverlayPassage {
  const passage = parseOverlaySourceRange(sourceRange);
  if (!workCode.trim() || input.length === 0) {
    throw new Error("Overlay requires a witness Work and non-empty Steps.");
  }
  let nextVerse = passage.startVerse;
  const ids = new Set<string>();
  const steps = input.map((step, index): FingerprintOverlayStep => {
    const range = parseOverlaySourceRange(step.sourceRange);
    if (
      !step.stepId.trim() || ids.has(step.stepId) ||
      step.stepOrder !== index + 1 || !step.sourceSummary.trim() ||
      range.osisId !== passage.osisId || range.chapter !== passage.chapter ||
      range.startVerse !== nextVerse || range.endVerse > passage.endVerse
    ) {
      throw new Error(`Invalid overlay Step order, identity or coverage: ${step.stepId}`);
    }
    ids.add(step.stepId);
    nextVerse = range.endVerse + 1;
    return Object.freeze({
      ...range,
      stepId: step.stepId,
      stepOrder: step.stepOrder,
      sourceSummary: step.sourceSummary,
      label: key === "a" ? `S${String(step.stepOrder).padStart(2, "0")}` : `B${step.stepOrder}`,
      visualToken: `${key}-${index % 4}`,
    });
  });
  if (nextVerse !== passage.endVerse + 1) {
    throw new Error("Overlay Steps leave a coverage gap.");
  }
  return Object.freeze({ ...passage, workCode, steps: Object.freeze(steps) });
}

export function matchOverlayPassage(
  passages: readonly FingerprintOverlayPassage[],
  workCode: string | null,
  bookNumber: number,
  chapterNumber: number,
): FingerprintOverlayPassage | undefined {
  return passages.find((passage) =>
    passage.workCode === workCode && passage.bookNumber === bookNumber &&
    passage.chapter === chapterNumber,
  );
}

export function decorateOverlayVerse(
  passage: FingerprintOverlayPassage | undefined,
  verse: Verse,
  mode: OverlayMode,
  activeStepId: string | null,
): VerseOverlayDecoration | undefined {
  if (
    !passage || mode === "OFF" || verse.workCode !== passage.workCode ||
    verse.bookNumber !== passage.bookNumber || verse.chapterNumber !== passage.chapter ||
    verse.reference.workCode !== verse.workCode ||
    verse.reference.osisId !== passage.osisId ||
    verse.reference.bookNumber !== verse.bookNumber ||
    verse.reference.chapterNumber !== verse.chapterNumber
  ) return undefined;
  const step = passage.steps.find((item) =>
    item.startVerse <= verse.verseNumber && verse.verseNumber <= item.endVerse,
  );
  return step && {
    step,
    isStart: verse.verseNumber === step.startVerse,
    isEnd: verse.verseNumber === step.endVerse,
    isActive: step.stepId === activeStepId,
  };
}
