import {
  validateAssessment,
  validateAssessmentInResearchRunContext,
  validateAssessmentReconsiderationGraph,
  validateCompletedAssessmentBasis,
  validateEvaluation,
  validateEvaluationInResearchRunContext,
  validateResearchState,
} from "../../core/research/index.js";
import type {
  Assessment,
  Evaluation,
  ResearchState,
  ResearchValidationResult,
} from "../../core/research/index.js";

export const EVALUATION_ASSESSMENT_FORMAT = "BibleResearchEvaluationAssessment";
export const EVALUATION_ASSESSMENT_VERSION = 2;

export interface EvaluationAssessmentDataset {
  readonly format: typeof EVALUATION_ASSESSMENT_FORMAT;
  readonly version: 1 | typeof EVALUATION_ASSESSMENT_VERSION;
  readonly evaluations: readonly Evaluation[];
  readonly assessments: readonly Assessment[];
}

export type EvaluationAssessmentPersistenceLoadResult =
  | { readonly status: "no-data" }
  // Decoding does not resolve owners or establish application readiness.
  | {
      readonly status: "decoded";
      readonly dataset: EvaluationAssessmentDataset;
    }
  | {
      readonly status: "malformed-or-invalid";
      readonly error: string;
    }
  | {
      readonly status: "unsupported-format";
      readonly error: string;
    }
  | {
      readonly status: "storage-unavailable";
      readonly error: string;
    }
  | {
      readonly status: "read-failure";
      readonly error: string;
    };

export type EvaluationAssessmentPersistenceSaveResult =
  | { readonly status: "acknowledged" }
  | {
      readonly status: "known-non-commit";
      readonly kind:
        | "invalid-dataset"
        | "invalid-stored-state"
        | "storage-unavailable"
        | "write-failure";
      readonly error: string;
    }
  | {
      readonly status: "uncertain-outcome";
      readonly error: string;
    };

export interface EvaluationAssessmentPersistencePort {
  load(): Promise<EvaluationAssessmentPersistenceLoadResult>;
  /**
   * Validate against the supplied complete ResearchState before writing one
   * complete dataset without filtering or flattening retained semantics.
   * Acknowledgment covers the whole write; known non-commit leaves the
   * acknowledged dataset intact, and uncertainty asserts neither outcome.
   * Existing closed records must remain semantically identical. Old version-1
   * data is unclosed; decoding alone never establishes owner readiness.
   */
  save(
    dataset: unknown,
    researchState: ResearchState,
  ): Promise<EvaluationAssessmentPersistenceSaveResult>;
}

const DATASET_KEYS = ["format", "version", "evaluations", "assessments"];

export function validateEvaluationAssessmentDataset(
  value: unknown,
  researchState: ResearchState,
): ResearchValidationResult<EvaluationAssessmentDataset> {
  const research = validateResearchState(researchState);
  if (!research.valid) {
    return { valid: false, error: `ResearchRun context is invalid: ${research.error}` };
  }
  return validateDataset(value, research.value);
}

export function decodeEvaluationAssessmentDataset(
  value: unknown,
): ResearchValidationResult<EvaluationAssessmentDataset> {
  return validateDataset(value);
}

function validateDataset(
  value: unknown,
  researchState?: ResearchState,
): ResearchValidationResult<EvaluationAssessmentDataset> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    Reflect.ownKeys(value).length !== DATASET_KEYS.length ||
    !DATASET_KEYS.every((key) => Object.hasOwn(value, key))
  ) {
    return {
      valid: false,
      error: "EvaluationAssessmentDataset must contain exactly format, version, evaluations, and assessments.",
    };
  }
  if (
    !("format" in value) ||
    !("version" in value) ||
    value.format !== EVALUATION_ASSESSMENT_FORMAT ||
    (value.version !== 1 && value.version !== EVALUATION_ASSESSMENT_VERSION)
  ) {
    return { valid: false, error: "Unsupported EvaluationAssessmentDataset format or version." };
  }
  if (
    !("evaluations" in value) ||
    !("assessments" in value) ||
    !Array.isArray(value.evaluations) ||
    !Array.isArray(value.assessments)
  ) {
    return { valid: false, error: "EvaluationAssessmentDataset requires evaluations and assessments arrays." };
  }

  const evaluations: Evaluation[] = [];
  const evaluationsById = new Map<string, Evaluation>();
  for (const candidate of value.evaluations) {
    if (
      value.version === 1 &&
      typeof candidate === "object" &&
      candidate !== null &&
      Object.hasOwn(candidate, "formalClosure")
    ) {
      return { valid: false, error: "Version 1 cannot represent formal closure." };
    }
    const result = researchState === undefined
      ? validateEvaluation(candidate)
      : validateEvaluationInResearchRunContext(candidate, researchState);
    if (!result.valid) return result;
    if (evaluationsById.has(result.value.id)) {
      return { valid: false, error: `EvaluationAssessmentDataset contains duplicate Evaluation id "${result.value.id}".` };
    }
    evaluationsById.set(result.value.id, result.value);
    evaluations.push(result.value);
  }

  const assessments: Assessment[] = [];
  const assessmentIds = new Set<string>();
  for (const candidate of value.assessments) {
    if (
      value.version === 1 &&
      typeof candidate === "object" &&
      candidate !== null &&
      (Object.hasOwn(candidate, "completion") || Object.hasOwn(candidate, "reconsiders"))
    ) {
      return { valid: false, error: "Version 1 cannot represent Assessment completion or reconsideration." };
    }
    const result = researchState === undefined
      ? validateAssessment(candidate)
      : validateAssessmentInResearchRunContext(candidate, researchState);
    if (!result.valid) return result;
    if (assessmentIds.has(result.value.id)) {
      return { valid: false, error: `EvaluationAssessmentDataset contains duplicate Assessment id "${result.value.id}".` };
    }
    if (result.value.completion !== undefined) {
      const basis = validateCompletedAssessmentBasis(result.value, evaluationsById);
      if (!basis.valid) return basis;
    }
    assessmentIds.add(result.value.id);
    assessments.push(result.value);
  }
  const graph = validateAssessmentReconsiderationGraph(assessments);
  if (!graph.valid) return graph;

  return {
    valid: true,
    value: Object.freeze({
      format: EVALUATION_ASSESSMENT_FORMAT,
      version: value.version,
      evaluations: Object.freeze(evaluations),
      assessments: Object.freeze(assessments),
    }),
  };
}

export function validateEvaluationAssessmentDatasetEvolution(
  previous: unknown,
  candidate: unknown,
  researchState: ResearchState,
): ResearchValidationResult<EvaluationAssessmentDataset> {
  const preserved = validateEvaluationAssessmentDatasetPreservation(previous, candidate, researchState);
  if (!preserved.valid) return preserved;
  const before = validateEvaluationAssessmentDataset(previous, researchState);
  if (!before.valid) return before;
  const historical = new Map(before.value.assessments.map((record) => [record.id, record]));
  for (const record of preserved.value.assessments) {
    if (historical.has(record.id)) continue;
    for (const targetId of record.reconsiders ?? []) {
      if (historical.get(targetId)?.completion === undefined) {
        return {
          valid: false,
          error: `New Assessment "${record.id}" must reconsider an already-existing completed historical Assessment "${targetId}" in the authoritative predecessor dataset.`,
        };
      }
    }
  }
  return preserved;
}

/**
 * Reload may observe multiple intervening acknowledged writes. Preserve known
 * history and validate the graph, without treating all newly loaded records as
 * one candidate write that must prove historical existence against a stale view.
 */
export function validateEvaluationAssessmentDatasetPreservation(
  previous: unknown,
  candidate: unknown,
  researchState: ResearchState,
): ResearchValidationResult<EvaluationAssessmentDataset> {
  const before = validateEvaluationAssessmentDataset(previous, researchState);
  if (!before.valid) return before;
  const after = validateEvaluationAssessmentDataset(candidate, researchState);
  if (!after.valid) return after;
  const evaluations = new Map(after.value.evaluations.map((record) => [record.id, record]));
  for (const record of before.value.evaluations) {
    const next = evaluations.get(record.id);
    if (next === undefined || next.researchRunId !== record.researchRunId) {
      return { valid: false, error: `Acknowledged Evaluation "${record.id}" or its owner is missing/changed.` };
    }
    const { formalClosure: priorClosure, ...priorContent } = record;
    const { formalClosure: nextClosure, ...nextContent } = next;
    if (
      (priorClosure !== undefined && JSON.stringify(record) !== JSON.stringify(next)) ||
      (nextClosure !== undefined && JSON.stringify(priorContent) !== JSON.stringify(nextContent))
    ) {
      return { valid: false, error: `Evaluation "${record.id}" cannot close with rewritten history or modify closed history; use a distinct identity.` };
    }
  }
  const assessments = new Map(after.value.assessments.map((record) => [record.id, record]));
  for (const record of before.value.assessments) {
    const next = assessments.get(record.id);
    if (next === undefined || next.researchRunId !== record.researchRunId) {
      return { valid: false, error: `Acknowledged Assessment "${record.id}" or its owner is missing/changed.` };
    }
    const { completion: priorCompletion, ...priorContent } = record;
    const { completion: nextCompletion, ...nextContent } = next;
    if (
      (priorCompletion !== undefined && JSON.stringify(record) !== JSON.stringify(next)) ||
      (nextCompletion !== undefined && JSON.stringify(priorContent) !== JSON.stringify(nextContent)) ||
      JSON.stringify(priorContent) !== JSON.stringify(nextContent)
    ) {
      return { valid: false, error: `Assessment "${record.id}" cannot complete with rewritten content or modify completed history; use a distinct identity.` };
    }
  }
  return after;
}
