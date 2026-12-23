import { closeEvaluation, validateResearchState } from "../../core/research/index.js";
import type { Evaluation, ResearchState } from "../../core/research/index.js";
import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDataset,
  validateEvaluationAssessmentDatasetEvolution,
  validateEvaluationAssessmentDatasetPreservation,
} from "./evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistencePort,
  EvaluationAssessmentPersistenceLoadResult,
  EvaluationAssessmentPersistenceSaveResult,
} from "./evaluationAssessmentPersistence.js";

export type EvaluationClosureSnapshot =
  | { readonly status: "not-ready" }
  | { readonly status: "ready" | "saving"; readonly dataset: EvaluationAssessmentDataset }
  | { readonly status: "failed"; readonly outcome: LoadFailure["status"]; readonly error: string }
  | { readonly status: "recovery-required"; readonly error: string };

type LoadFailure = Exclude<EvaluationAssessmentPersistenceLoadResult, { status: "decoded" | "no-data" }>;

export type EvaluationClosureResult =
  | { readonly status: "closed"; readonly evaluation: Evaluation }
  | { readonly status: "loaded"; readonly dataset: EvaluationAssessmentDataset }
  | { readonly status: "invalid" | "not-ready" | "busy"; readonly error: string }
  | LoadFailure
  | Exclude<EvaluationAssessmentPersistenceSaveResult, { status: "acknowledged" }>;

export class EvaluationClosureService {
  #snapshot: EvaluationClosureSnapshot = { status: "not-ready" };
  #busy = false;
  #acknowledged: EvaluationAssessmentDataset | undefined;

  constructor(private readonly persistence: EvaluationAssessmentPersistencePort) {}

  getSnapshot(): EvaluationClosureSnapshot { return Object.freeze(this.#snapshot); }

  async reload(context: ResearchState): Promise<EvaluationClosureResult> {
    if (this.#busy) return { status: "busy", error: "A closure or reload operation is in flight." };
    this.#busy = true;
    this.#snapshot = { status: "not-ready" };
    try {
      const ownerContext = validateResearchState(context);
      if (!ownerContext.valid) {
        this.#snapshot = { status: "failed", outcome: "malformed-or-invalid", error: ownerContext.error };
        return { status: "malformed-or-invalid", error: ownerContext.error };
      }
      const load = await this.persistence.load();
      if (load.status !== "decoded" && load.status !== "no-data") {
        this.#snapshot = { status: "failed", outcome: load.status, error: load.error };
        return load;
      }
      const source = load.status === "decoded" ? load.dataset : {
        format: EVALUATION_ASSESSMENT_FORMAT,
        version: EVALUATION_ASSESSMENT_VERSION,
        evaluations: [], assessments: [],
      };
      const result = this.#acknowledged === undefined
        ? validateEvaluationAssessmentDataset(source, ownerContext.value)
        : validateEvaluationAssessmentDatasetPreservation(this.#acknowledged, source, ownerContext.value);
      if (!result.valid) {
        this.#snapshot = { status: "failed", outcome: "malformed-or-invalid", error: result.error };
        return { status: "malformed-or-invalid", error: result.error };
      }
      this.#acknowledged = result.value;
      this.#snapshot = { status: "ready", dataset: result.value };
      return { status: "loaded", dataset: result.value };
    } catch (error) {
      const message = `Evaluation reload failed: ${errorMessage(error)}`;
      this.#snapshot = { status: "failed", outcome: "read-failure", error: message };
      return { status: "read-failure", error: message };
    } finally {
      this.#busy = false;
    }
  }

  async close(
    evaluationId: string,
    declaration: unknown,
    context: ResearchState,
  ): Promise<EvaluationClosureResult> {
    if (this.#busy) return { status: "busy", error: "A closure or reload operation is in flight." };
    if (this.#snapshot.status !== "ready") {
      return { status: "not-ready", error: "Reload and validate the complete dataset before closure." };
    }
    this.#busy = true;
    try {
      const before = this.#snapshot.dataset;
      const ownerContext = validateResearchState(context);
      if (!ownerContext.valid) return { status: "invalid", error: ownerContext.error };
      const current = before.evaluations.find((record) => record.id === evaluationId);
      if (current === undefined) return { status: "invalid", error: "Evaluation identity does not exist in the loaded dataset." };
      const closed = closeEvaluation(current, declaration, ownerContext.value);
      if (!closed.valid) return { status: "invalid", error: closed.error };
      const proposed = validateEvaluationAssessmentDatasetEvolution(before, {
        ...before,
        version: EVALUATION_ASSESSMENT_VERSION,
        evaluations: before.evaluations.map((record) => record.id === evaluationId ? closed.value : record),
      }, ownerContext.value);
      if (!proposed.valid) return { status: "invalid", error: proposed.error };
      this.#snapshot = { status: "saving", dataset: before };
      let outcome: EvaluationAssessmentPersistenceSaveResult;
      try {
        outcome = await this.persistence.save(proposed.value, ownerContext.value);
      } catch (error) {
        outcome = { status: "uncertain-outcome", error: `Closure write did not report an outcome: ${errorMessage(error)}` };
      }
      if (outcome.status === "acknowledged") {
        this.#acknowledged = proposed.value;
        this.#snapshot = { status: "ready", dataset: proposed.value };
        return { status: "closed", evaluation: closed.value };
      }
      this.#snapshot = outcome.status === "known-non-commit"
        ? { status: "ready", dataset: before }
        : { status: "recovery-required", error: outcome.error };
      return outcome;
    } finally {
      this.#busy = false;
    }
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
