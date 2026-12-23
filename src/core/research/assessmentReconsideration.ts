import type { Assessment, ResearchValidationResult } from "./ResearchTypes.js";
import { validateAssessment } from "./evaluationAssessmentValidation.js";

export function validateAssessmentReconsiderationGraph(
  value: unknown,
): ResearchValidationResult<readonly Assessment[]> {
  if (!Array.isArray(value)) {
    return { valid: false, error: "Assessment reconsideration requires a complete Assessment array." };
  }
  const assessments: Assessment[] = [];
  const byId = new Map<string, Assessment>();
  for (const candidate of value) {
    const result = validateAssessment(candidate);
    if (!result.valid) return result;
    if (byId.has(result.value.id)) {
      return { valid: false, error: `Duplicate Assessment identity "${result.value.id}".` };
    }
    byId.set(result.value.id, result.value);
    assessments.push(result.value);
  }

  const remaining = new Map<string, number>();
  const dependents = new Map<string, string[]>();
  const ready: string[] = [];
  for (const assessment of assessments) {
    const targets = assessment.reconsiders ?? [];
    remaining.set(assessment.id, targets.length);
    if (targets.length === 0) ready.push(assessment.id);
    for (const targetId of targets) {
      const target = byId.get(targetId);
      if (target === undefined || target.completion === undefined) {
        return {
          valid: false,
          error: `Assessment "${assessment.id}" must reconsider an existing completed Assessment; target "${targetId}" is missing or uncompleted.`,
        };
      }
      const sources = dependents.get(targetId) ?? [];
      sources.push(assessment.id);
      dependents.set(targetId, sources);
    }
  }

  // Remove prior leaves iteratively: graph depth cannot exhaust the call stack.
  for (let index = 0; index < ready.length; index += 1) {
    for (const source of dependents.get(ready[index]!) ?? []) {
      const count = remaining.get(source)! - 1;
      remaining.set(source, count);
      if (count === 0) ready.push(source);
    }
  }
  if (ready.length !== assessments.length) {
    return { valid: false, error: "Assessment reconsideration graph contains a cycle." };
  }
  return { valid: true, value: Object.freeze(assessments) };
}
