import {
  absoluteChapterToBookChapter,
  type LocatedChapter,
  type ValidationResult,
} from "./chapterCoordinates.js";

export const CANDIDATE_TRANSFORM_LABELS = [
  "1176-n",
  "1162-n",
  "1190-n",
  "1200-n",
  "447+n",
] as const;

export type CandidateTransformLabel =
  (typeof CANDIDATE_TRANSFORM_LABELS)[number];

export interface CandidateTransformResult {
  readonly label: CandidateTransformLabel;
  readonly rawModuloResult: number;
  readonly normalizedAbsoluteChapter: number;
  readonly resolvedChapter: LocatedChapter;
}

export function applyCandidateChapterTransform(
  label: CandidateTransformLabel,
  n: number,
): ValidationResult<CandidateTransformResult> {
  const source = absoluteChapterToBookChapter(n);
  if (!source.valid) {
    return source;
  }

  let rawModuloResult: number;
  switch (label) {
    case "1176-n":
      rawModuloResult = (1189 + 1176 - n) % 1189;
      break;
    case "1162-n":
      rawModuloResult = (1189 + 1162 - n) % 1189;
      break;
    case "1190-n":
      rawModuloResult = (1189 + 1190 - n) % 1189;
      break;
    case "1200-n":
      rawModuloResult = (1189 + 1200 - n) % 1189;
      break;
    case "447+n":
      rawModuloResult = (1189 + 447 + n) % 1189;
      break;
  }

  const normalizedAbsoluteChapter =
    rawModuloResult === 0 ? 1189 : rawModuloResult;
  const resolved = absoluteChapterToBookChapter(normalizedAbsoluteChapter);

  if (!resolved.valid) {
    return resolved;
  }

  return {
    valid: true,
    value: {
      label,
      rawModuloResult,
      normalizedAbsoluteChapter,
      resolvedChapter: resolved.value,
    },
  };
}
