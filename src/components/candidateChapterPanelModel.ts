import {
  applyCandidateChapterTransform,
  CANDIDATE_TRANSFORM_LABELS,
  type CandidateTransformLabel,
} from "../core/scripture/candidateChapterTransforms.js";
import {
  absoluteChapterToBookChapter,
  type ValidationResult,
} from "../core/scripture/chapterCoordinates.js";

export type PaneSide = "left" | "right";
export type CandidateLabel = "原位" | CandidateTransformLabel;

export interface CandidatePanelRow {
  readonly label: CandidateLabel;
  readonly targetAbsoluteChapter: number;
  readonly bookNumber: number;
  readonly bookTitle: string;
  readonly chapterNumber: number;
}

export interface CandidateNavigation {
  readonly targetSide: PaneSide;
  readonly targetAbsoluteChapter: number;
  readonly requestedVerseNumber: number | null;
}

export const CANDIDATE_PANEL_LABELS: readonly CandidateLabel[] = [
  "原位",
  ...CANDIDATE_TRANSFORM_LABELS,
];

export function buildCandidateRows(
  sourceAbsoluteChapter: number,
): ValidationResult<readonly CandidatePanelRow[]> {
  const source = absoluteChapterToBookChapter(sourceAbsoluteChapter);
  if (!source.valid) {
    return source;
  }

  const rows: CandidatePanelRow[] = [
    {
      label: "原位",
      targetAbsoluteChapter: source.value.absoluteChapterNumber,
      bookNumber: source.value.bookNumber,
      bookTitle: source.value.book.title,
      chapterNumber: source.value.chapterNumber,
    },
  ];

  for (const transform of CANDIDATE_TRANSFORM_LABELS) {
    const result = applyCandidateChapterTransform(
      transform,
      sourceAbsoluteChapter,
    );
    if (!result.valid) {
      return result;
    }

    const target = absoluteChapterToBookChapter(
      result.value.normalizedAbsoluteChapter,
    );
    if (!target.valid) {
      return target;
    }

    rows.push({
      label: transform,
      targetAbsoluteChapter: target.value.absoluteChapterNumber,
      bookNumber: target.value.bookNumber,
      bookTitle: target.value.book.title,
      chapterNumber: target.value.chapterNumber,
    });
  }

  return { valid: true, value: rows };
}

export function getCandidateNavigation(
  baseSide: PaneSide,
  candidate: CandidatePanelRow,
  requestedVerseNumber: number | null,
): CandidateNavigation {
  return {
    targetSide: baseSide === "left" ? "right" : "left",
    targetAbsoluteChapter: candidate.targetAbsoluteChapter,
    requestedVerseNumber,
  };
}

export function getCandidateNavigationForLabel(
  baseSide: PaneSide,
  candidates: ValidationResult<readonly CandidatePanelRow[]>,
  label: CandidateLabel,
  requestedVerseNumber: number | null,
): ValidationResult<CandidateNavigation> {
  if (!candidates.valid) {
    return candidates;
  }

  const candidate = candidates.value.find((row) => row.label === label);
  if (!candidate) {
    return { valid: false, error: "Candidate is unavailable." };
  }

  return {
    valid: true,
    value: getCandidateNavigation(
      baseSide,
      candidate,
      requestedVerseNumber,
    ),
  };
}
