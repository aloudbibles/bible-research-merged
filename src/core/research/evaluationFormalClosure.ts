import type {
  Evaluation,
  EvaluationFormalClosure,
  ResearchValidationResult,
} from "./ResearchTypes.js";

function exactRecord(
  value: unknown,
  keys: readonly string[],
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value) &&
    Reflect.ownKeys(value).length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key));
}

export function validateEvaluationFormalClosure(
  value: unknown,
  evaluation: Pick<Evaluation, "executionHistory" | "outcomePackage">,
): ResearchValidationResult<EvaluationFormalClosure> {
  if (
    !exactRecord(value, ["executionDisposition", "noFurtherExecution", "materialHistory"]) ||
    (value.executionDisposition !== "finished" &&
      value.executionDisposition !== "definitively-ceased") ||
    value.noFurtherExecution !== true
  ) {
    return {
      valid: false,
      error: "Formal closure requires an explicit finished/definitively-ceased disposition and no-further-execution declaration.",
    };
  }
  const material = value.materialHistory;
  if (
    !exactRecord(material, ["complete", "localIds", "outcomeStatements"]) ||
    material.complete !== true ||
    !Array.isArray(material.localIds) ||
    !Array.isArray(material.outcomeStatements)
  ) {
    return {
      valid: false,
      error: "Formal closure requires an explicit complete material-history inventory.",
    };
  }
  if (evaluation.outcomePackage === null) {
    return { valid: false, error: "Formal closure requires a non-null OutcomePackage." };
  }
  const history = evaluation.executionHistory;
  const localIds = [
    ...history.operations.map((record) => record.localId),
    ...history.results.map((record) => record.localId),
    ...history.ambiguities.map((record) => record.localId),
    ...history.stops.map((record) => record.localId),
  ];
  const statements = evaluation.outcomePackage.outcomes.map((outcome) => outcome.statement);
  const declaredIds = material.localIds;
  const declaredStatements = material.outcomeStatements;
  if (
    declaredIds.length !== localIds.length ||
    !localIds.every((id, index) => declaredIds[index] === id) ||
    declaredStatements.length !== statements.length ||
    !statements.every((statement, index) => declaredStatements[index] === statement)
  ) {
    return {
      valid: false,
      error: "Declared material history is missing, reordered, or does not match the complete retained local history and outcomes.",
    };
  }
  return {
    valid: true,
    value: Object.freeze({
      executionDisposition: value.executionDisposition,
      noFurtherExecution: true,
      materialHistory: Object.freeze({
        complete: true,
        localIds: Object.freeze(localIds),
        outcomeStatements: Object.freeze(statements),
      }),
    }),
  };
}
