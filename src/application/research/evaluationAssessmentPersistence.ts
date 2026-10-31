import {
  validateAssessmentInResearchRunContext,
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
export const EVALUATION_ASSESSMENT_VERSION = 1;

export interface EvaluationAssessmentDataset {
  readonly format: typeof EVALUATION_ASSESSMENT_FORMAT;
  readonly version: typeof EVALUATION_ASSESSMENT_VERSION;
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
   * This boundary does not determine closure/completion eligibility.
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
    value.version !== EVALUATION_ASSESSMENT_VERSION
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
  const evaluationIds = new Set<string>();
  for (const candidate of value.evaluations) {
    const result = validateEvaluationInResearchRunContext(candidate, research.value);
    if (!result.valid) return result;
    if (evaluationIds.has(result.value.id)) {
      return { valid: false, error: `EvaluationAssessmentDataset contains duplicate Evaluation id "${result.value.id}".` };
    }
    evaluationIds.add(result.value.id);
    evaluations.push(result.value);
  }

  const assessments: Assessment[] = [];
  const assessmentIds = new Set<string>();
  for (const candidate of value.assessments) {
    const result = validateAssessmentInResearchRunContext(candidate, research.value);
    if (!result.valid) return result;
    if (assessmentIds.has(result.value.id)) {
      return { valid: false, error: `EvaluationAssessmentDataset contains duplicate Assessment id "${result.value.id}".` };
    }
    assessmentIds.add(result.value.id);
    assessments.push(result.value);
  }

  return {
    valid: true,
    value: Object.freeze({
      format: EVALUATION_ASSESSMENT_FORMAT,
      version: EVALUATION_ASSESSMENT_VERSION,
      evaluations: Object.freeze(evaluations),
      assessments: Object.freeze(assessments),
    }),
  };
}
