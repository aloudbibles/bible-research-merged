import type {
  Assessment,
  AssessmentCompletion,
  BoundarySet,
  DefinitionVersionReference,
  Evaluation,
  EvaluationAmbiguityRecord,
  EvaluationCompletion,
  EvaluationExecutionHistory,
  EvaluationExecutionRecord,
  EvaluationInputUse,
  EvaluationOperation,
  EvaluationOperationPlanning,
  EvaluationOutcome,
  EvaluationPlan,
  EvaluationPlanAmendment,
  EvaluationReference,
  EvaluationResult,
  EvaluationStopRecord,
  MaterialUnresolvedSet,
  OutcomePackage,
  ResearchSemanticReference,
  ResearchState,
  ResearchValidationResult,
} from "./ResearchTypes.js";
import { validateResearchState } from "./researchValidation.js";
import { validateEvaluationFormalClosure } from "./evaluationFormalClosure.js";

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
  "executionHistory",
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
const EVALUATION_REFERENCE_WITH_RESULTS_KEYS = [
  "evaluationId",
  "resultLocalIds",
];
const ITEM_SET_KEYS = ["kind", "items"];
const EXECUTION_HISTORY_KEYS = ["operations", "results", "ambiguities", "stops"];
const DEFINITION_REFERENCE_KEYS = ["id", "version"];
const OPERATION_PLANNING_KEYS = ["status"];
const DEFINITION_APPLICATION_KEYS = [
  "kind",
  "localId",
  "definition",
  "planning",
  "execution",
];
const RESEARCHER_OPERATION_KEYS = [
  "kind",
  "localId",
  "description",
  "planning",
  "execution",
];
const RESULT_KEYS = ["kind", "localId", "producedBy", "outcome", "content"];
const DERIVED_RELATION_RESULT_KEYS = [
  "kind",
  "localId",
  "producedBy",
  "derivedFrom",
  "outcome",
  "content",
];
const AMBIGUITY_RECORD_KEYS = ["localId", "operationId", "statement"];
const STOP_RECORD_KEYS = ["localId", "kind", "operationId", "statement"];

const OPERATION_LABELS: Readonly<Record<EvaluationOperation["kind"], string>> = {
  "transform-application": "TransformApplication",
  "composition-application": "CompositionApplication",
  "researcher-operation": "ResearcherOperation",
};
const RESULT_LABELS: Readonly<Record<EvaluationResult["kind"], string>> = {
  "transform-result": "TransformResult",
  "relation-result": "RelationResult",
  "derived-relation-result": "DerivedRelationResult",
  "researcher-judgment": "ResearcherJudgment",
};
// Deterministic Transform/Relation output, Composition output, and
// researcher-specific judgment stay distinguishable by their producer.
const RESULT_PRODUCER_KIND: Readonly<
  Record<EvaluationResult["kind"], EvaluationOperation["kind"]>
> = {
  "transform-result": "transform-application",
  "relation-result": "transform-application",
  "derived-relation-result": "composition-application",
  "researcher-judgment": "researcher-operation",
};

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
    "EvaluationReference must contain a non-whitespace evaluationId and optional non-whitespace, non-duplicate resultLocalIds.";
  if (!isRecord(value)) return invalid(error);
  const hasResultLocalIds = Object.hasOwn(value, "resultLocalIds");
  if (
    !hasExactKeys(
      value,
      hasResultLocalIds
        ? EVALUATION_REFERENCE_WITH_RESULTS_KEYS
        : EVALUATION_REFERENCE_KEYS,
    )
  ) {
    return invalid(error);
  }
  const { evaluationId } = value;
  if (!hasNonWhitespace(evaluationId)) return invalid(error);
  if (!hasResultLocalIds) {
    return { valid: true, value: Object.freeze({ evaluationId }) };
  }
  const resultLocalIds = validateList<string>(
    value.resultLocalIds,
    (item) => (hasNonWhitespace(item) ? { valid: true, value: item } : invalid(error)),
    error,
  );
  if (!resultLocalIds.valid) return invalid(resultLocalIds.error);
  const seen = new Set<string>();
  for (const localId of resultLocalIds.value) {
    if (seen.has(localId)) {
      return invalid(
        `EvaluationReference for "${evaluationId}" contains duplicate subordinate result localId "${localId}".`,
      );
    }
    seen.add(localId);
  }
  return {
    valid: true,
    value: Object.freeze({
      evaluationId,
      resultLocalIds: resultLocalIds.value,
    }),
  };
}

function validateAssessmentCompletion(
  value: unknown,
): ResearchValidationResult<AssessmentCompletion> {
  const error = 'AssessmentCompletion must contain exactly status "completed".';
  if (!isRecord(value) || !hasExactKeys(value, COMPLETION_KEYS)) {
    return invalid(error);
  }
  const { status } = value;
  if (status !== "completed") return invalid(error);
  return { valid: true, value: Object.freeze({ status: "completed" }) };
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

function validateDefinitionReference(
  value: unknown,
  label: string,
): ResearchValidationResult<DefinitionVersionReference> {
  const error = `${label} definition must contain exactly a non-whitespace id and version.`;
  if (!isRecord(value) || !hasExactKeys(value, DEFINITION_REFERENCE_KEYS)) {
    return invalid(error);
  }
  const { id, version } = value;
  if (!hasNonWhitespace(id) || !hasNonWhitespace(version)) return invalid(error);
  return { valid: true, value: Object.freeze({ id, version }) };
}

function validateOperationPlanning(
  value: unknown,
  label: string,
): ResearchValidationResult<EvaluationOperationPlanning> {
  const error = `${label} planning must contain exactly one non-whitespace status.`;
  if (!isRecord(value) || !hasExactKeys(value, OPERATION_PLANNING_KEYS)) {
    return invalid(error);
  }
  const { status } = value;
  if (!hasNonWhitespace(status)) return invalid(error);
  return { valid: true, value: Object.freeze({ status }) };
}

function validateOperationExecution(
  value: unknown,
  label: string,
): ResearchValidationResult<EvaluationExecutionRecord> {
  const execution = validateExecutionRecord(value);
  if (!execution.valid) {
    return invalid(
      `${label} execution must contain exactly a non-whitespace status and details.`,
    );
  }
  return execution;
}

function validateOperation(
  value: unknown,
): ResearchValidationResult<EvaluationOperation> {
  const operationError =
    "EvaluationOperation must be a TransformApplication, CompositionApplication, or ResearcherOperation.";
  if (!isRecord(value)) return invalid(operationError);
  const candidateKind = value.kind;
  if (
    typeof candidateKind !== "string" ||
    !Object.hasOwn(OPERATION_LABELS, candidateKind)
  ) {
    return invalid(operationError);
  }
  const kind = candidateKind as EvaluationOperation["kind"];
  const label = OPERATION_LABELS[kind];
  const keys =
    kind === "researcher-operation"
      ? RESEARCHER_OPERATION_KEYS
      : DEFINITION_APPLICATION_KEYS;
  if (!hasExactKeys(value, keys)) {
    return invalid(`${label} must contain exactly the ${label} fields.`);
  }
  const { localId } = value;
  if (!hasNonWhitespace(localId)) {
    return invalid(`${label} requires a non-whitespace localId.`);
  }
  const planning = validateOperationPlanning(value.planning, label);
  if (!planning.valid) return invalid(planning.error);
  const execution = validateOperationExecution(value.execution, label);
  if (!execution.valid) return invalid(execution.error);

  if (kind === "researcher-operation") {
    const { description } = value;
    if (!hasNonWhitespace(description)) {
      return invalid(`${label} requires a non-whitespace description.`);
    }
    return {
      valid: true,
      value: Object.freeze({
        kind,
        localId,
        description,
        planning: planning.value,
        execution: execution.value,
      }),
    };
  }

  const definition = validateDefinitionReference(value.definition, label);
  if (!definition.valid) return invalid(definition.error);
  return {
    valid: true,
    value: Object.freeze({
      kind,
      localId,
      definition: definition.value,
      planning: planning.value,
      execution: execution.value,
    }),
  };
}

function validateResult(
  value: unknown,
): ResearchValidationResult<EvaluationResult> {
  const resultError =
    "EvaluationResult must be a TransformResult, RelationResult, DerivedRelationResult, or ResearcherJudgment.";
  if (!isRecord(value)) return invalid(resultError);
  const candidateKind = value.kind;
  if (typeof candidateKind !== "string" || !Object.hasOwn(RESULT_LABELS, candidateKind)) {
    return invalid(resultError);
  }
  const kind = candidateKind as EvaluationResult["kind"];
  const label = RESULT_LABELS[kind];
  const keys =
    kind === "derived-relation-result" ? DERIVED_RELATION_RESULT_KEYS : RESULT_KEYS;
  if (!hasExactKeys(value, keys)) {
    return invalid(`${label} must contain exactly the ${label} fields.`);
  }
  const { localId, producedBy, outcome, content } = value;
  if (!hasNonWhitespace(localId)) {
    return invalid(`${label} requires a non-whitespace localId.`);
  }
  if (!hasNonWhitespace(producedBy)) {
    return invalid(`${label} requires a non-whitespace producedBy operation localId.`);
  }
  if (!hasNonWhitespace(outcome) || !hasNonWhitespace(content)) {
    return invalid(`${label} requires a non-whitespace outcome and content.`);
  }

  if (kind !== "derived-relation-result") {
    return {
      valid: true,
      value: Object.freeze({ kind, localId, producedBy, outcome, content }),
    };
  }

  const derivedFromError = `${label} derivedFrom must be a non-empty array of non-whitespace localIds.`;
  const derivedFrom = validateList<string>(
    value.derivedFrom,
    (item) =>
      hasNonWhitespace(item) ? { valid: true, value: item } : invalid(derivedFromError),
    derivedFromError,
  );
  if (!derivedFrom.valid) return invalid(derivedFrom.error);
  if (derivedFrom.value.length === 0) return invalid(derivedFromError);
  return {
    valid: true,
    value: Object.freeze({
      kind,
      localId,
      producedBy,
      derivedFrom: derivedFrom.value,
      outcome,
      content,
    }),
  };
}

function validateOperationReference(
  value: unknown,
  label: string,
): ResearchValidationResult<string | null> {
  if (value === null) return { valid: true, value: null };
  if (!hasNonWhitespace(value)) {
    return invalid(`${label} operationId must be null or a non-whitespace localId.`);
  }
  return { valid: true, value };
}

function validateAmbiguityRecord(
  value: unknown,
): ResearchValidationResult<EvaluationAmbiguityRecord> {
  const label = "EvaluationAmbiguityRecord";
  if (!isRecord(value) || !hasExactKeys(value, AMBIGUITY_RECORD_KEYS)) {
    return invalid(`${label} must contain exactly a localId, operationId, and statement.`);
  }
  const { localId, statement } = value;
  if (!hasNonWhitespace(localId) || !hasNonWhitespace(statement)) {
    return invalid(`${label} requires a non-whitespace localId and statement.`);
  }
  const operationId = validateOperationReference(value.operationId, label);
  if (!operationId.valid) return invalid(operationId.error);
  return {
    valid: true,
    value: Object.freeze({ localId, operationId: operationId.value, statement }),
  };
}

function validateStopRecord(
  value: unknown,
): ResearchValidationResult<EvaluationStopRecord> {
  const label = "EvaluationStopRecord";
  if (!isRecord(value) || !hasExactKeys(value, STOP_RECORD_KEYS)) {
    return invalid(
      `${label} must contain exactly a localId, kind, operationId, and statement.`,
    );
  }
  const { localId, kind, statement } = value;
  if (kind !== "legal-stop" && kind !== "blocked") {
    return invalid(`${label} kind must be "legal-stop" or "blocked".`);
  }
  if (!hasNonWhitespace(localId) || !hasNonWhitespace(statement)) {
    return invalid(`${label} requires a non-whitespace localId and statement.`);
  }
  const operationId = validateOperationReference(value.operationId, label);
  if (!operationId.valid) return invalid(operationId.error);
  return {
    valid: true,
    value: Object.freeze({
      localId,
      kind,
      operationId: operationId.value,
      statement,
    }),
  };
}

function hasDerivationCycle(
  start: string,
  derivedById: ReadonlyMap<string, readonly string[]>,
): boolean {
  const visited = new Set<string>();
  const pending = [...(derivedById.get(start) ?? [])];
  while (pending.length > 0) {
    const current = pending.pop() as string;
    if (current === start) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    for (const source of derivedById.get(current) ?? []) pending.push(source);
  }
  return false;
}

/**
 * Structural validation of subordinate retained history. All localIds share
 * one namespace that is resolved only within the owning Evaluation.
 */
function validateExecutionHistory(
  value: unknown,
): ResearchValidationResult<EvaluationExecutionHistory> {
  const error =
    "EvaluationExecutionHistory must contain exactly operations, results, ambiguities, and stops arrays.";
  if (!isRecord(value) || !hasExactKeys(value, EXECUTION_HISTORY_KEYS)) {
    return invalid(error);
  }
  const operations = validateList(value.operations, validateOperation, error);
  if (!operations.valid) return invalid(operations.error);
  const results = validateList(value.results, validateResult, error);
  if (!results.valid) return invalid(results.error);
  const ambiguities = validateList(value.ambiguities, validateAmbiguityRecord, error);
  if (!ambiguities.valid) return invalid(ambiguities.error);
  const stops = validateList(value.stops, validateStopRecord, error);
  if (!stops.valid) return invalid(stops.error);

  const localIds = new Set<string>();
  for (const record of [
    ...operations.value,
    ...results.value,
    ...ambiguities.value,
    ...stops.value,
  ]) {
    if (localIds.has(record.localId)) {
      return invalid(
        `EvaluationExecutionHistory localId "${record.localId}" must be unique within the Evaluation.`,
      );
    }
    localIds.add(record.localId);
  }

  const operationsById = new Map(
    operations.value.map((operation) => [operation.localId, operation]),
  );
  const resultsById = new Map(results.value.map((result) => [result.localId, result]));
  const derivedById = new Map<string, readonly string[]>();

  for (const result of results.value) {
    const label = `${RESULT_LABELS[result.kind]} "${result.localId}"`;
    const producer = operationsById.get(result.producedBy);
    if (producer === undefined) {
      return invalid(
        `${label} producedBy must reference an operation in the same Evaluation.`,
      );
    }
    if (producer.kind !== RESULT_PRODUCER_KIND[result.kind]) {
      return invalid(
        `${label} cannot be produced by ${OPERATION_LABELS[producer.kind]} "${producer.localId}".`,
      );
    }
    if (result.kind !== "derived-relation-result") continue;
    for (const source of result.derivedFrom) {
      if (source === result.localId) {
        return invalid(`${label} cannot be derived from itself.`);
      }
      const input = resultsById.get(source);
      if (
        input === undefined ||
        (input.kind !== "relation-result" && input.kind !== "derived-relation-result")
      ) {
        return invalid(
          `${label} derivedFrom must reference RelationResult or DerivedRelationResult records in the same Evaluation.`,
        );
      }
    }
    derivedById.set(result.localId, result.derivedFrom);
  }

  for (const localId of derivedById.keys()) {
    if (hasDerivationCycle(localId, derivedById)) {
      return invalid(
        `DerivedRelationResult "${localId}" derivedFrom must not form a derivation cycle.`,
      );
    }
  }

  for (const record of [...ambiguities.value, ...stops.value]) {
    if (record.operationId !== null && !operationsById.has(record.operationId)) {
      return invalid(
        `Record "${record.localId}" operationId must reference an operation in the same Evaluation.`,
      );
    }
  }

  return {
    valid: true,
    value: Object.freeze({
      operations: operations.value,
      results: results.value,
      ambiguities: ambiguities.value,
      stops: stops.value,
    }),
  };
}

/**
 * Individual-record structural validation only. It does not resolve the
 * owning ResearchRun, TargetSet, or InputSet references, and keeps status
 * strings open without relating plan, execution, completion, and outcome.
 * Retained execution-history localIds and references are resolved only
 * within the same Evaluation. If present, formalClosure must retain an
 * explicit cessation declaration and matching material inventory; validation
 * does not create closure or certify unrecorded material completeness.
 */
export function validateEvaluation(
  value: unknown,
): ResearchValidationResult<Evaluation> {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, Object.hasOwn(value, "formalClosure")
      ? [...EVALUATION_KEYS, "formalClosure"] : EVALUATION_KEYS)
  ) {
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
  const executionHistory = validateExecutionHistory(value.executionHistory);
  if (!executionHistory.valid) return invalid(executionHistory.error);
  const completion = validateCompletion(value.completion);
  if (!completion.valid) return invalid(completion.error);
  const outcomePackage = validateNullable(
    value.outcomePackage,
    validateOutcomePackage,
  );
  if (!outcomePackage.valid) return invalid(outcomePackage.error);
  const closure = Object.hasOwn(value, "formalClosure")
    ? validateEvaluationFormalClosure(value.formalClosure, {
        executionHistory: executionHistory.value,
        outcomePackage: outcomePackage.value,
      })
    : null;
  if (closure !== null && !closure.valid) return invalid(closure.error);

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
      executionHistory: executionHistory.value,
      completion: completion.value,
      outcomePackage: outcomePackage.value,
      ...(closure !== null && closure.valid ? { formalClosure: closure.value } : {}),
    }),
  };
}

/**
 * Individual-record structural validation only. It does not resolve the
 * owning ResearchRun, Subject references, or referenced Evaluations;
 * EvaluationBasis cardinality is unrestricted for uncompleted records.
 * When completion is present, it must explicitly declare status "completed"
 * with a non-empty, non-duplicate EvaluationBasis.
 */
export function validateAssessment(
  value: unknown,
): ResearchValidationResult<Assessment> {
  const hasCompletion = isRecord(value) && Object.hasOwn(value, "completion");
  const hasReconsideration = isRecord(value) && Object.hasOwn(value, "reconsiders");
  if (
    !isRecord(value) ||
    !hasExactKeys(
      value,
      [
        ...ASSESSMENT_KEYS,
        ...(hasCompletion ? ["completion"] : []),
        ...(hasReconsideration ? ["reconsiders"] : []),
      ],
    )
  ) {
    return invalid("Assessment must contain exactly the Assessment fields.");
  }
  const { id, researchRunId } = value;
  if (!hasNonWhitespace(id)) {
    return invalid("Assessment requires a non-whitespace id.");
  }
  if (!hasNonWhitespace(researchRunId)) {
    return invalid("Assessment requires one non-whitespace owning researchRunId.");
  }
  const reconsiders = hasReconsideration
    ? validateList(
        value.reconsiders,
        (target) => hasNonWhitespace(target)
          ? { valid: true, value: target }
          : invalid<string>("Reconsideration requires non-whitespace Assessment identities."),
        "Assessment reconsiders must be an array of Assessment identities.",
      )
    : null;
  if (reconsiders !== null) {
    if (!reconsiders.valid) return invalid(reconsiders.error);
    if (reconsiders.value.includes(id)) {
      return invalid("Assessment reconsideration cannot reference itself.");
    }
    if (new Set(reconsiders.value).size !== reconsiders.value.length) {
      return invalid("Assessment reconsideration contains duplicate references.");
    }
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
  const completion = hasCompletion
    ? validateAssessmentCompletion(value.completion)
    : null;
  if (completion !== null && !completion.valid) return invalid(completion.error);
  if (completion !== null) {
    if (evaluations.value.length === 0) {
      return invalid(
        `Completed Assessment "${id}" requires at least one Evaluation in its EvaluationBasis.`,
      );
    }
    const seenEvaluationIds = new Set<string>();
    for (const reference of evaluations.value) {
      if (seenEvaluationIds.has(reference.evaluationId)) {
        return invalid(
          `Completed Assessment "${id}" EvaluationBasis contains duplicate Evaluation reference "${reference.evaluationId}".`,
        );
      }
      seenEvaluationIds.add(reference.evaluationId);
    }
  }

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
      ...(completion !== null && completion.valid
        ? { completion: completion.value }
        : {}),
      ...(reconsiders !== null && reconsiders.valid
        ? { reconsiders: reconsiders.value }
        : {}),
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

export function closeEvaluation(
  value: unknown,
  declaration: unknown,
  researchState: ResearchState,
): ResearchValidationResult<Evaluation> {
  const evaluation = validateEvaluationInResearchRunContext(value, researchState);
  if (!evaluation.valid) return evaluation;
  if (evaluation.value.formalClosure !== undefined) {
    return invalid("Evaluation is already formally closed; its history cannot be rewritten.");
  }
  const closure = validateEvaluationFormalClosure(declaration, evaluation.value);
  if (!closure.valid) return closure;
  return {
    valid: true,
    value: Object.freeze({ ...evaluation.value, formalClosure: closure.value }),
  };
}

export function validateCompletedAssessmentBasis(
  assessment: unknown,
  evaluationsById: ReadonlyMap<string, Evaluation>,
): ResearchValidationResult<Assessment> {
  const validatedAssessment = validateAssessment(assessment);
  if (!validatedAssessment.valid) return validatedAssessment;
  const record = validatedAssessment.value;
  if (record.completion === undefined) {
    return invalid(`Assessment "${record.id}" is not completed.`);
  }
  if (!(evaluationsById instanceof Map)) {
    return invalid("Completed Assessment basis validation requires a Map of Evaluations.");
  }
  const seenEvaluationIds = new Set<string>();
  for (const reference of record.evaluationBasis.evaluations) {
    if (seenEvaluationIds.has(reference.evaluationId)) {
      return invalid(
        `Completed Assessment "${record.id}" EvaluationBasis contains duplicate Evaluation reference "${reference.evaluationId}".`,
      );
    }
    seenEvaluationIds.add(reference.evaluationId);
    const rawTarget = evaluationsById.get(reference.evaluationId);
    if (rawTarget === undefined) {
      return invalid(
        `Completed Assessment "${record.id}" EvaluationBasis references nonexistent Evaluation "${reference.evaluationId}".`,
      );
    }
    const targetValidation = validateEvaluation(rawTarget);
    if (!targetValidation.valid) return invalid(targetValidation.error);
    const targetEvaluation = targetValidation.value;
    if (targetEvaluation.id !== reference.evaluationId) {
      return invalid(
        `Completed Assessment "${record.id}" EvaluationBasis reference "${reference.evaluationId}" does not match Evaluation id "${targetEvaluation.id}".`,
      );
    }
    if (targetEvaluation.formalClosure === undefined) {
      return invalid(
        `Completed Assessment "${record.id}" EvaluationBasis requires formally closed Evaluation "${reference.evaluationId}".`,
      );
    }
    if (reference.resultLocalIds !== undefined) {
      const retainedResultsById = new Map(
        targetEvaluation.executionHistory.results.map((result) => [
          result.localId,
          result,
        ]),
      );
      for (const localId of reference.resultLocalIds) {
        if (!retainedResultsById.has(localId)) {
          return invalid(
            `Completed Assessment "${record.id}" EvaluationBasis references nonexistent or non-result subordinate localId "${localId}" in Evaluation "${reference.evaluationId}".`,
          );
        }
      }
      const retainedResultIds = targetEvaluation.executionHistory.results.map(
        (result) => result.localId,
      );
      if (
        reference.resultLocalIds.length !== retainedResultIds.length ||
        !retainedResultIds.every(
          (id, index) => reference.resultLocalIds![index] === id,
        )
      ) {
        return invalid(
          `Completed Assessment "${record.id}" EvaluationBasis for Evaluation "${reference.evaluationId}" cannot omit or reorder retained Evaluation results.`,
        );
      }
    }
  }
  return { valid: true, value: record };
}

export function completeAssessment(
  value: unknown,
  evaluations: unknown,
  researchState: ResearchState,
): ResearchValidationResult<Assessment> {
  if (isRecord(value) && Object.hasOwn(value, "completion")) {
    return invalid(
      "Assessment is already completed; its historical content cannot be rewritten.",
    );
  }
  const assessment = validateAssessmentInResearchRunContext(value, researchState);
  if (!assessment.valid) return assessment;
  if (!Array.isArray(evaluations)) {
    return invalid("Assessment completion requires an array of retained Evaluations.");
  }
  const evaluationsById = new Map<string, Evaluation>();
  for (const candidate of evaluations) {
    const validatedEvaluation = validateEvaluationInResearchRunContext(
      candidate,
      researchState,
    );
    if (!validatedEvaluation.valid) return invalid(validatedEvaluation.error);
    if (evaluationsById.has(validatedEvaluation.value.id)) {
      return invalid(
        `Retained Evaluations contain duplicate Evaluation id "${validatedEvaluation.value.id}".`,
      );
    }
    evaluationsById.set(validatedEvaluation.value.id, validatedEvaluation.value);
  }
  const completed: Assessment = Object.freeze({
    ...assessment.value,
    completion: Object.freeze({ status: "completed" as const }),
  });
  return validateCompletedAssessmentBasis(completed, evaluationsById);
}
