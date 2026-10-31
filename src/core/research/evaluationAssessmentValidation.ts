import type {
  Assessment,
  BoundarySet,
  Evaluation,
  EvaluationCompletion,
  EvaluationExecutionRecord,
  EvaluationInputUse,
  EvaluationOutcome,
  EvaluationPlan,
  EvaluationPlanAmendment,
  EvaluationReference,
  MaterialUnresolvedSet,
  OutcomePackage,
  ResearchSemanticReference,
  ResearchState,
  ResearchValidationResult,
} from "./ResearchTypes.js";
import { validateResearchState } from "./researchValidation.js";

const EVALUATION_KEYS = [
  "id",
  "researchRunId",
  "purpose",
  "targetSet",
  "scope",
  "inputSet",
  "plan",
  "planAmendments",
  "executionRecord",
  "completion",
  "outcomePackage",
];
const ASSESSMENT_KEYS = [
  "id",
  "researchRunId",
  "subject",
  "evaluationBasis",
  "epistemicStatement",
  "boundarySet",
  "materialUnresolvedSet",
];
const SEMANTIC_REFERENCE_KEYS = ["kind", "id"];
const STATEMENT_KEYS = ["statement"];
const INPUT_USE_KEYS = ["reference", "use"];
const PLAN_KEYS = ["status", "content"];
const PLAN_AMENDMENT_KEYS = ["content"];
const EXECUTION_RECORD_KEYS = ["status", "details"];
const COMPLETION_KEYS = ["status"];
const EVALUATION_REFERENCE_KEYS = ["evaluationId"];
const ITEM_SET_KEYS = ["kind", "items"];

type Validator<T> = (value: unknown) => ResearchValidationResult<T>;

function isRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<PropertyKey, unknown>,
  requiredKeys: readonly string[],
): boolean {
  const keys = Reflect.ownKeys(value);
  return (
    keys.length === requiredKeys.length &&
    requiredKeys.every((key) => Object.hasOwn(value, key)) &&
    keys.every((key) => typeof key === "string" && requiredKeys.includes(key))
  );
}

function hasNonWhitespace(value: unknown): value is string {
  return typeof value === "string" && /\S/u.test(value);
}

function invalid<T>(error: string): ResearchValidationResult<T> {
  return { valid: false, error };
}

function validateList<T>(
  value: unknown,
  validateItem: Validator<T>,
  error: string,
): ResearchValidationResult<readonly T[]> {
  if (!Array.isArray(value)) return invalid(error);
  const items: T[] = [];
  for (const candidate of value) {
    const result = validateItem(candidate);
    if (!result.valid) return invalid(result.error);
    items.push(result.value);
  }
  return { valid: true, value: Object.freeze(items) };
}

function validateListRecord<T>(
  value: unknown,
  key: string,
  validateItem: Validator<T>,
  label: string,
): ResearchValidationResult<readonly T[]> {
  const error = `${label} must contain exactly a ${key} array.`;
  if (!isRecord(value) || !hasExactKeys(value, [key])) return invalid(error);
  return validateList(value[key], validateItem, error);
}

function validateNullable<T>(
  value: unknown,
  validateValue: Validator<T>,
): ResearchValidationResult<T | null> {
  return value === null ? { valid: true, value: null } : validateValue(value);
}

function validateStatement(
  value: unknown,
  label: string,
): ResearchValidationResult<{ readonly statement: string }> {
  if (!isRecord(value) || !hasExactKeys(value, STATEMENT_KEYS)) {
    return invalid(`${label} must contain exactly one non-whitespace statement.`);
  }
  const { statement } = value;
  if (!hasNonWhitespace(statement)) {
    return invalid(`${label} must contain exactly one non-whitespace statement.`);
  }
  return { valid: true, value: Object.freeze({ statement }) };
}

function validateSemanticReference(
  value: unknown,
): ResearchValidationResult<ResearchSemanticReference> {
  const error =
    "ResearchSemanticReference must contain exactly a non-whitespace kind and id.";
  if (!isRecord(value) || !hasExactKeys(value, SEMANTIC_REFERENCE_KEYS)) {
    return invalid(error);
  }
  const { kind, id } = value;
  if (!hasNonWhitespace(kind) || !hasNonWhitespace(id)) return invalid(error);
  return { valid: true, value: Object.freeze({ kind, id }) };
}

function validateInputUse(
  value: unknown,
): ResearchValidationResult<EvaluationInputUse> {
  const error =
    "EvaluationInputUse must contain exactly a reference and a non-whitespace use.";
  if (!isRecord(value) || !hasExactKeys(value, INPUT_USE_KEYS)) {
    return invalid(error);
  }
  const { reference, use } = value;
  if (!hasNonWhitespace(use)) return invalid(error);
  const validatedReference = validateSemanticReference(reference);
  if (!validatedReference.valid) return invalid(validatedReference.error);
  return {
    valid: true,
    value: Object.freeze({ reference: validatedReference.value, use }),
  };
}

function validatePlan(value: unknown): ResearchValidationResult<EvaluationPlan> {
  const error =
    "EvaluationPlan must be null or contain exactly a non-whitespace status and content.";
  if (!isRecord(value) || !hasExactKeys(value, PLAN_KEYS)) return invalid(error);
  const { status, content } = value;
  if (!hasNonWhitespace(status) || !hasNonWhitespace(content)) {
    return invalid(error);
  }
  return { valid: true, value: Object.freeze({ status, content }) };
}

function validatePlanAmendment(
  value: unknown,
): ResearchValidationResult<EvaluationPlanAmendment> {
  const error =
    "EvaluationPlanAmendment must contain exactly one non-whitespace content.";
  if (!isRecord(value) || !hasExactKeys(value, PLAN_AMENDMENT_KEYS)) {
    return invalid(error);
  }
  const { content } = value;
  if (!hasNonWhitespace(content)) return invalid(error);
  return { valid: true, value: Object.freeze({ content }) };
}

function validateExecutionRecord(
  value: unknown,
): ResearchValidationResult<EvaluationExecutionRecord> {
  const error =
    "EvaluationExecutionRecord must be null or contain exactly a non-whitespace status and details.";
  if (!isRecord(value) || !hasExactKeys(value, EXECUTION_RECORD_KEYS)) {
    return invalid(error);
  }
  const { status, details } = value;
  if (!hasNonWhitespace(status) || !hasNonWhitespace(details)) {
    return invalid(error);
  }
  return { valid: true, value: Object.freeze({ status, details }) };
}

function validateCompletion(
  value: unknown,
): ResearchValidationResult<EvaluationCompletion> {
  const error =
    "EvaluationCompletion must contain exactly one non-whitespace status.";
  if (!isRecord(value) || !hasExactKeys(value, COMPLETION_KEYS)) {
    return invalid(error);
  }
  const { status } = value;
  if (!hasNonWhitespace(status)) return invalid(error);
  return { valid: true, value: Object.freeze({ status }) };
}

function validateOutcome(
  value: unknown,
): ResearchValidationResult<EvaluationOutcome> {
  return validateStatement(value, "EvaluationOutcome");
}

function validateOutcomePackage(
  value: unknown,
): ResearchValidationResult<OutcomePackage> {
  const outcomes = validateListRecord(
    value,
    "outcomes",
    validateOutcome,
    "OutcomePackage",
  );
  if (!outcomes.valid) return invalid(outcomes.error);
  return { valid: true, value: Object.freeze({ outcomes: outcomes.value }) };
}

function validateEvaluationReference(
  value: unknown,
): ResearchValidationResult<EvaluationReference> {
  const error =
    "EvaluationReference must contain exactly one non-whitespace evaluationId.";
  if (!isRecord(value) || !hasExactKeys(value, EVALUATION_REFERENCE_KEYS)) {
    return invalid(error);
  }
  const { evaluationId } = value;
  if (!hasNonWhitespace(evaluationId)) return invalid(error);
  return { valid: true, value: Object.freeze({ evaluationId }) };
}

function validateItemSet<Kind extends BoundarySet["kind"] | MaterialUnresolvedSet["kind"]>(
  value: unknown,
  kind: Kind,
  label: string,
): ResearchValidationResult<{ readonly kind: Kind; readonly items: readonly string[] }> {
  const error = `${label} must contain exactly kind "${kind}" and an array of non-whitespace items.`;
  if (!isRecord(value) || !hasExactKeys(value, ITEM_SET_KEYS)) {
    return invalid(error);
  }
  if (value.kind !== kind) return invalid(error);
  const items = validateList<string>(
    value.items,
    (item) => (hasNonWhitespace(item) ? { valid: true, value: item } : invalid(error)),
    error,
  );
  if (!items.valid) return invalid(items.error);
  return { valid: true, value: Object.freeze({ kind, items: items.value }) };
}

/**
 * Individual-record structural validation only. It does not resolve the
 * owning ResearchRun, TargetSet, or InputSet references, and keeps status
 * strings open without relating plan, execution, completion, and outcome.
 */
export function validateEvaluation(
  value: unknown,
): ResearchValidationResult<Evaluation> {
  if (!isRecord(value) || !hasExactKeys(value, EVALUATION_KEYS)) {
    return invalid("Evaluation must contain exactly the Evaluation fields.");
  }
  const { id, researchRunId } = value;
  if (!hasNonWhitespace(id)) {
    return invalid("Evaluation requires a non-whitespace id.");
  }
  if (!hasNonWhitespace(researchRunId)) {
    return invalid("Evaluation requires one non-whitespace owning researchRunId.");
  }

  const purpose = validateStatement(value.purpose, "EvaluationPurpose");
  if (!purpose.valid) return invalid(purpose.error);
  const targets = validateListRecord(
    value.targetSet,
    "targets",
    validateSemanticReference,
    "EvaluationTargetSet",
  );
  if (!targets.valid) return invalid(targets.error);
  const scope = validateStatement(value.scope, "EvaluationScope");
  if (!scope.valid) return invalid(scope.error);
  const inputs = validateListRecord(
    value.inputSet,
    "inputs",
    validateInputUse,
    "EvaluationInputSet",
  );
  if (!inputs.valid) return invalid(inputs.error);
  const plan = validateNullable(value.plan, validatePlan);
  if (!plan.valid) return invalid(plan.error);
  const planAmendments = validateList(
    value.planAmendments,
    validatePlanAmendment,
    "Evaluation planAmendments must be an array.",
  );
  if (!planAmendments.valid) return invalid(planAmendments.error);
  const executionRecord = validateNullable(
    value.executionRecord,
    validateExecutionRecord,
  );
  if (!executionRecord.valid) return invalid(executionRecord.error);
  const completion = validateCompletion(value.completion);
  if (!completion.valid) return invalid(completion.error);
  const outcomePackage = validateNullable(
    value.outcomePackage,
    validateOutcomePackage,
  );
  if (!outcomePackage.valid) return invalid(outcomePackage.error);

  return {
    valid: true,
    value: Object.freeze({
      id,
      researchRunId,
      purpose: purpose.value,
      targetSet: Object.freeze({ targets: targets.value }),
      scope: scope.value,
      inputSet: Object.freeze({ inputs: inputs.value }),
      plan: plan.value,
      planAmendments: planAmendments.value,
      executionRecord: executionRecord.value,
      completion: completion.value,
      outcomePackage: outcomePackage.value,
    }),
  };
}

/**
 * Individual-record structural validation only. It does not resolve the
 * owning ResearchRun, Subject references, or referenced Evaluations;
 * EvaluationBasis cardinality is unrestricted.
 */
export function validateAssessment(
  value: unknown,
): ResearchValidationResult<Assessment> {
  if (!isRecord(value) || !hasExactKeys(value, ASSESSMENT_KEYS)) {
    return invalid("Assessment must contain exactly the Assessment fields.");
  }
  const { id, researchRunId } = value;
  if (!hasNonWhitespace(id)) {
    return invalid("Assessment requires a non-whitespace id.");
  }
  if (!hasNonWhitespace(researchRunId)) {
    return invalid("Assessment requires one non-whitespace owning researchRunId.");
  }

  const references = validateListRecord(
    value.subject,
    "references",
    validateSemanticReference,
    "Subject",
  );
  if (!references.valid) return invalid(references.error);
  const evaluations = validateListRecord(
    value.evaluationBasis,
    "evaluations",
    validateEvaluationReference,
    "EvaluationBasis",
  );
  if (!evaluations.valid) return invalid(evaluations.error);
  const epistemicStatement = validateStatement(
    value.epistemicStatement,
    "EpistemicStatement",
  );
  if (!epistemicStatement.valid) return invalid(epistemicStatement.error);
  const boundarySet = validateItemSet(
    value.boundarySet,
    "boundary-set",
    "BoundarySet",
  );
  if (!boundarySet.valid) return invalid(boundarySet.error);
  const materialUnresolvedSet = validateItemSet(
    value.materialUnresolvedSet,
    "material-unresolved-set",
    "MaterialUnresolvedSet",
  );
  if (!materialUnresolvedSet.valid) return invalid(materialUnresolvedSet.error);

  return {
    valid: true,
    value: Object.freeze({
      id,
      researchRunId,
      subject: Object.freeze({ references: references.value }),
      evaluationBasis: Object.freeze({ evaluations: evaluations.value }),
      epistemicStatement: epistemicStatement.value,
      boundarySet: boundarySet.value,
      materialUnresolvedSet: materialUnresolvedSet.value,
    }),
  };
}

function resolveOwner<OwnedRecord extends { readonly id: string; readonly researchRunId: string }>(
  record: OwnedRecord,
  researchState: ResearchState,
  label: string,
): ResearchValidationResult<OwnedRecord> {
  const research = validateResearchState(researchState);
  if (!research.valid) {
    return invalid(`ResearchRun context is invalid: ${research.error}`);
  }
  if (!research.value.runs.some((run) => run.id === record.researchRunId)) {
    return invalid(
      `${label} "${record.id}" does not belong to an existing ResearchRun in the supplied context.`,
    );
  }
  return { valid: true, value: record };
}

/**
 * Structural validation followed by owner resolution against a supplied
 * complete ResearchState. Ownership is the top-level researchRunId only and
 * is never inferred from TargetSet or InputSet references.
 */
export function validateEvaluationInResearchRunContext(
  value: unknown,
  researchState: ResearchState,
): ResearchValidationResult<Evaluation> {
  const evaluation = validateEvaluation(value);
  if (!evaluation.valid) return evaluation;
  return resolveOwner(evaluation.value, researchState, "Evaluation");
}

/**
 * Structural validation followed by owner resolution against a supplied
 * complete ResearchState. Ownership is the top-level researchRunId only and
 * is never inferred from Subject or EvaluationBasis references.
 */
export function validateAssessmentInResearchRunContext(
  value: unknown,
  researchState: ResearchState,
): ResearchValidationResult<Assessment> {
  const assessment = validateAssessment(value);
  if (!assessment.valid) return assessment;
  return resolveOwner(assessment.value, researchState, "Assessment");
}
