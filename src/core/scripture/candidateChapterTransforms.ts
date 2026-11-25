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
  "644+n",
] as const;

export type CandidateTransformLabel =
  (typeof CANDIDATE_TRANSFORM_LABELS)[number];

export interface CandidateTransformResult {
  readonly label: CandidateTransformLabel;
  readonly rawModuloResult: number;
  readonly normalizedAbsoluteChapter: number;
  readonly resolvedChapter: LocatedChapter;
}

export type CustomCandidateFormula =
  | { readonly kind: "N_PLUS_CONSTANT"; readonly constant: number }
  | { readonly kind: "N_MINUS_CONSTANT"; readonly constant: number }
  | { readonly kind: "CONSTANT_PLUS_N"; readonly constant: number }
  | { readonly kind: "CONSTANT_MINUS_N"; readonly constant: number };

export type CustomCandidateFormulaParseResult =
  | { readonly valid: true; readonly value: CustomCandidateFormula; readonly normalized: string }
  | { readonly valid: false; readonly error: string };

export function wrapAbsoluteChapter(value: number): number {
  if (!Number.isFinite(value) || !Number.isInteger(value)) {
    throw new RangeError("Wrapped absolute chapter must be a finite integer.");
  }
  return ((value - 1) % 1189 + 1189) % 1189 + 1;
}

export function normalizeCustomCandidateFormula(
  formula: CustomCandidateFormula,
): string {
  switch (formula.kind) {
    case "N_PLUS_CONSTANT":
    case "CONSTANT_PLUS_N":
      return `n+${formula.constant}`;
    case "N_MINUS_CONSTANT":
      return `n-${formula.constant}`;
    case "CONSTANT_MINUS_N":
      return `${formula.constant}-n`;
  }
}

function safeIntegerFromDigits(digits: string): number | null {
  if (!/^\d+$/.test(digits)) return null;
  if (digits.length > 16) return null;
  const value = Number(digits);
  return Number.isSafeInteger(value) ? value : null;
}

export function parseCustomCandidateFormula(
  input: string,
): CustomCandidateFormulaParseResult {
  if (input.trim().length === 0) {
    return { valid: false, error: "请输入整数。" };
  }

  const compact = input.replace(/\s+/gu, "");
  if (/[*\/%^()]/u.test(compact)) {
    return { valid: false, error: "只支持 n 与整数的简单加减法。" };
  }
  if (/[^\d+n-]/u.test(compact)) {
    return { valid: false, error: "只支持 n 与整数的简单加减法。" };
  }

  let formula: CustomCandidateFormula;
  let match: RegExpMatchArray | null;

  if (compact === "n") {
    formula = { kind: "N_PLUS_CONSTANT", constant: 0 };
  } else if ((match = compact.match(/^n\+(\d+)$/u))) {
    const constant = safeIntegerFromDigits(match[1]);
    if (constant === null) return { valid: false, error: "数字超出安全范围。" };
    formula = { kind: "N_PLUS_CONSTANT", constant };
  } else if ((match = compact.match(/^n-(\d+)$/u))) {
    const constant = safeIntegerFromDigits(match[1]);
    if (constant === null) return { valid: false, error: "数字超出安全范围。" };
    formula = { kind: "N_MINUS_CONSTANT", constant };
  } else if ((match = compact.match(/^(\d+)\+n$/u))) {
    const constant = safeIntegerFromDigits(match[1]);
    if (constant === null) return { valid: false, error: "数字超出安全范围。" };
    formula = { kind: "CONSTANT_PLUS_N", constant };
  } else if ((match = compact.match(/^(\d+)-n$/u))) {
    const constant = safeIntegerFromDigits(match[1]);
    if (constant === null) return { valid: false, error: "数字超出安全范围。" };
    formula = { kind: "CONSTANT_MINUS_N", constant };
  } else if ((match = compact.match(/^\+(\d+)$/u))) {
    const constant = safeIntegerFromDigits(match[1]);
    if (constant === null) return { valid: false, error: "数字超出安全范围。" };
    formula = { kind: "N_PLUS_CONSTANT", constant };
  } else if ((match = compact.match(/^-(\d+)$/u))) {
    const constant = safeIntegerFromDigits(match[1]);
    if (constant === null) return { valid: false, error: "数字超出安全范围。" };
    formula = { kind: "N_MINUS_CONSTANT", constant };
  } else if (/^\d*[.,]\d*$/u.test(compact)) {
    return { valid: false, error: "只支持 n 与整数的简单加减法。" };
  } else {
    return { valid: false, error: "只支持 n 与整数的简单加减法。" };
  }

  return {
    valid: true,
    value: formula,
    normalized: normalizeCustomCandidateFormula(formula),
  };
}

export function applyCustomCandidateFormula(
  formula: CustomCandidateFormula,
  n: number,
): number {
  if (!Number.isFinite(n) || !Number.isInteger(n)) {
    throw new RangeError("Candidate base chapter must be a finite integer.");
  }

  let rawResult: number;
  switch (formula.kind) {
    case "N_PLUS_CONSTANT":
    case "CONSTANT_PLUS_N":
      rawResult = n + formula.constant;
      break;
    case "N_MINUS_CONSTANT":
      rawResult = n - formula.constant;
      break;
    case "CONSTANT_MINUS_N":
      rawResult = formula.constant - n;
      break;
  }
  return wrapAbsoluteChapter(rawResult);
}

export function isFixedCustomCandidateFormula(normalized: string): boolean {
  const fixedNormalized = [
    "1176-n",
    "1162-n",
    "1190-n",
    "1200-n",
    "n+447",
    "n+755",
    "n+644",
  ];
  return fixedNormalized.includes(normalized);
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
  const labelText = label as string;
  if (labelText === "755+n" || labelText === "755+n") {
    rawModuloResult = 755 + n;
  } else switch (label) {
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
    case "644+n":
      rawModuloResult = 644 + n;
      break;
  }

  const normalizedAbsoluteChapter =
    wrapAbsoluteChapter(rawModuloResult);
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
