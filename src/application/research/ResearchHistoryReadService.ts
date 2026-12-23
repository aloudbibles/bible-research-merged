import type {
  Assessment,
  Evaluation,
  ResearchState,
} from "../../core/research/index.js";
import { validateResearchState } from "../../core/research/index.js";
import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDataset,
  validateEvaluationAssessmentDatasetPreservation,
} from "./evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistenceLoadResult,
  EvaluationAssessmentPersistencePort,
} from "./evaluationAssessmentPersistence.js";

export type ResearchHistoryLoadFailure = Exclude<
  EvaluationAssessmentPersistenceLoadResult,
  { status: "decoded" | "no-data" }
>;

export type ResearchHistoryReadSnapshot =
  | { readonly status: "not-ready" }
  | {
      readonly status: "ready";
      readonly dataset: EvaluationAssessmentDataset;
    }
  | {
      readonly status: "failed";
      readonly outcome: ResearchHistoryLoadFailure["status"];
      readonly error: string;
    };

export type ResearchHistoryReadResult =
  | { readonly status: "loaded"; readonly dataset: EvaluationAssessmentDataset }
  | { readonly status: "not-ready" | "busy"; readonly error: string }
  | ResearchHistoryLoadFailure;

export interface ResearchHistoryReadView {
  readonly status: ResearchHistoryReadSnapshot["status"];
  readonly outcome?: ResearchHistoryLoadFailure["status"];
  readonly error: string | null;
  readonly evaluations: readonly Evaluation[];
  readonly assessments: readonly Assessment[];
}

/**
 * Narrow presentation-facing read capability injected by the composition
 * root. Closure, completion, and reconsideration authority stay in the
 * accepted Application services behind this boundary.
 */
export interface ResearchHistoryReadCapability {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => ResearchHistoryReadView;
  reload(context: ResearchState): Promise<ResearchHistoryReadResult>;
}

/**
 * Production read seam over the accepted shared Evaluation/Assessment
 * dataset. It reloads and exposes retained records; it does not close,
 * complete, reconsider, rank, or select a current Assessment.
 */
export class ResearchHistoryReadService implements ResearchHistoryReadCapability {
  #snapshot: ResearchHistoryReadSnapshot = { status: "not-ready" };
  #listeners = new Set<() => void>();
  #busy = false;
  #acknowledged: EvaluationAssessmentDataset | undefined;

  constructor(
    private readonly persistence: EvaluationAssessmentPersistencePort,
  ) {}

  #view: ResearchHistoryReadView = Object.freeze({
    status: "not-ready",
    error: null,
    evaluations: Object.freeze([]),
    assessments: Object.freeze([]),
  });

  getSnapshot = (): ResearchHistoryReadView => this.#view;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  async reload(context: ResearchState): Promise<ResearchHistoryReadResult> {
    if (this.#busy) {
      return {
        status: "busy",
        error: "A research-history reload is in flight.",
      };
    }
    this.#busy = true;
    this.#publish({ status: "not-ready" });
    try {
      const ownerContext = validateResearchState(context);
      if (!ownerContext.valid) {
        this.#publish({
          status: "failed",
          outcome: "malformed-or-invalid",
          error: ownerContext.error,
        });
        return { status: "malformed-or-invalid", error: ownerContext.error };
      }
      const load = await this.persistence.load();
      if (load.status !== "decoded" && load.status !== "no-data") {
        this.#publish({
          status: "failed",
          outcome: load.status,
          error: load.error,
        });
        return load;
      }
      const source =
        load.status === "decoded"
          ? load.dataset
          : {
              format: EVALUATION_ASSESSMENT_FORMAT,
              version: EVALUATION_ASSESSMENT_VERSION,
              evaluations: [],
              assessments: [],
            };
      const result =
        this.#acknowledged === undefined
          ? validateEvaluationAssessmentDataset(source, ownerContext.value)
          : validateEvaluationAssessmentDatasetPreservation(
              this.#acknowledged,
              source,
              ownerContext.value,
            );
      if (!result.valid) {
        this.#publish({
          status: "failed",
          outcome: "malformed-or-invalid",
          error: result.error,
        });
        return { status: "malformed-or-invalid", error: result.error };
      }
      this.#acknowledged = result.value;
      this.#publish({ status: "ready", dataset: result.value });
      return { status: "loaded", dataset: result.value };
    } catch (error) {
      const message = `Research history reload failed: ${errorMessage(error)}`;
      this.#publish({
        status: "failed",
        outcome: "read-failure",
        error: message,
      });
      return { status: "read-failure", error: message };
    } finally {
      this.#busy = false;
    }
  }

  #publish(snapshot: ResearchHistoryReadSnapshot): void {
    this.#snapshot = Object.freeze(snapshot);
    this.#view =
      snapshot.status === "ready"
        ? Object.freeze({
            status: "ready",
            error: null,
            evaluations: snapshot.dataset.evaluations,
            assessments: snapshot.dataset.assessments,
          })
        : snapshot.status === "failed"
          ? Object.freeze({
              status: "failed",
              outcome: snapshot.outcome,
              error: snapshot.error,
              evaluations: Object.freeze([]),
              assessments: Object.freeze([]),
            })
          : Object.freeze({
              status: "not-ready",
              error: null,
              evaluations: Object.freeze([]),
              assessments: Object.freeze([]),
            });
    for (const listener of this.#listeners) listener();
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
