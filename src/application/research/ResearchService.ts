import {
  createEmptyResearchState,
  validateObservation,
  validateResearchRun,
  validateResearchState,
} from "../../core/research/index.js";
import type {
  Observation,
  ResearchAnchor,
  ResearchRun,
  ResearchState,
} from "../../core/research/index.js";
import type {
  ResearchLoadFailure,
  ResearchLoadResult,
  ResearchLoadSuccess,
  ResearchPersistencePort,
  ResearchSaveResult,
} from "./researchPersistence.js";

export type ResearchServiceSnapshot =
  | {
      readonly status: "loading";
      readonly attempt: number;
      readonly recoveryRequired: boolean;
    }
  | {
      readonly status: "failed";
      readonly outcome: ResearchLoadFailure["status"] | "write-outcome-unknown";
      readonly error: string;
      readonly attempt: number;
      readonly recoveryRequired: boolean;
    }
  | {
      readonly status: "ready";
      readonly outcome: ResearchLoadSuccess["status"];
      readonly state: ResearchState;
      readonly writeStatus: "idle" | "saving" | "saved" | "unsaved";
      readonly writeError: string | null;
      readonly retryAvailable: boolean;
    };

export type ResearchOperationResult<T> =
  | { readonly status: "created"; readonly value: T }
  | { readonly status: "not-ready"; readonly error: string }
  | { readonly status: "busy"; readonly error: string }
  | { readonly status: "invalid"; readonly error: string }
  | {
      readonly status: "write-failed";
      readonly certainty: "not-committed";
      readonly error: string;
    }
  | {
      readonly status: "recovery-required";
      readonly error: string;
    };

export interface CreateObservationRequest {
  readonly researchRunId: string;
  readonly content: string;
  readonly anchors?: readonly ResearchAnchor[];
}

type CreatedResearchRecord = ResearchRun | Observation;

interface PendingWrite {
  readonly state: ResearchState;
  readonly record: CreatedResearchRecord;
}

export type ResearchIdGenerator = () => string;

export class ResearchService {
  #snapshot: ResearchServiceSnapshot = {
    status: "loading",
    attempt: 0,
    recoveryRequired: false,
  };
  #listeners = new Set<() => void>();
  #loadPromise: Promise<void> | null = null;
  #writeCompletion: Promise<void> | null = null;
  #loadAttempt = 0;
  #writing = false;
  #pendingWrite: PendingWrite | null = null;

  constructor(
    private readonly persistence: ResearchPersistencePort,
    private readonly createId: ResearchIdGenerator,
  ) {}

  getSnapshot = (): ResearchServiceSnapshot => this.#snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  hydrate(): Promise<void> {
    if (this.#loadPromise) return this.#loadPromise;
    if (this.#writeCompletion) {
      return this.recoverAfterWrite(this.#writeCompletion);
    }
    if (this.#snapshot.status === "ready") return Promise.resolve();
    return this.loadCompleteDataset();
  }

  async recover(): Promise<void> {
    if (this.#loadPromise) return this.#loadPromise;
    if (this.#writeCompletion) {
      return this.recoverAfterWrite(this.#writeCompletion);
    }
    if (this.#pendingWrite) {
      throw new Error(
        "Cannot recover while a known non-commit Research proposal is pending; retry the same proposal first.",
      );
    }
    return this.loadCompleteDataset();
  }

  async createResearchRun(): Promise<ResearchOperationResult<ResearchRun>> {
    const ready = this.getReadyForMutation();
    if (ready.status !== "ready") return ready;

    let id: string;
    try {
      id = this.createId();
    } catch (error) {
      return { status: "invalid", error: errorMessage(error) };
    }
    const runResult = validateResearchRun({ id });
    if (!runResult.valid) return { status: "invalid", error: runResult.error };

    const candidate = validateResearchState({
      runs: [...ready.snapshot.state.runs, runResult.value],
      observations: ready.snapshot.state.observations,
    });
    if (!candidate.valid) {
      return { status: "invalid", error: candidate.error };
    }
    return this.persistProposal(ready.snapshot, candidate.value, runResult.value);
  }

  async createObservation(
    request: CreateObservationRequest,
  ): Promise<ResearchOperationResult<Observation>> {
    const ready = this.getReadyForMutation();
    if (ready.status !== "ready") return ready;

    let id: string;
    try {
      id = this.createId();
    } catch (error) {
      return { status: "invalid", error: errorMessage(error) };
    }
    const observationResult = validateObservation({
      id,
      researchRunId: request.researchRunId,
      content: request.content,
      anchors: request.anchors === undefined ? [] : request.anchors,
    });
    if (!observationResult.valid) {
      return { status: "invalid", error: observationResult.error };
    }
    const candidate = validateResearchState({
      runs: ready.snapshot.state.runs,
      observations: [
        ...ready.snapshot.state.observations,
        observationResult.value,
      ],
    });
    if (!candidate.valid) {
      return { status: "invalid", error: candidate.error };
    }
    return this.persistProposal(
      ready.snapshot,
      candidate.value,
      observationResult.value,
    );
  }

  async retryPendingWrite(): Promise<
    ResearchOperationResult<CreatedResearchRecord>
  > {
    const ready = this.getReadyForMutation(true);
    if (ready.status !== "ready") return ready;
    if (!this.#pendingWrite) {
      return { status: "invalid", error: "There is no failed Research write to retry." };
    }
    return this.persistProposal(
      ready.snapshot,
      this.#pendingWrite.state,
      this.#pendingWrite.record,
    );
  }

  private async loadCompleteDataset(): Promise<void> {
    const attempt = ++this.#loadAttempt;
    const recoveryRequired =
      this.#snapshot.status === "failed" &&
      this.#snapshot.recoveryRequired;
    this.#publish({
      status: "loading",
      attempt,
      recoveryRequired,
    });

    const operation = this.readAndValidate(attempt, recoveryRequired);
    this.#loadPromise = operation;
    try {
      await operation;
    } finally {
      if (this.#loadPromise === operation) this.#loadPromise = null;
    }
  }

  private async recoverAfterWrite(writeCompletion: Promise<void>): Promise<void> {
    await writeCompletion;
    if (this.#snapshot.status === "ready") return;
    if (this.#loadPromise) return this.#loadPromise;
    return this.loadCompleteDataset();
  }

  private async readAndValidate(
    attempt: number,
    recoveryRequired: boolean,
  ): Promise<void> {
    let result: ResearchLoadResult;
    try {
      result = await this.persistence.load();
    } catch (error) {
      this.#publishIfCurrent(attempt, {
        status: "failed",
        outcome: "read-failure",
        error: `Could not load Research: ${errorMessage(error)}`,
        attempt,
        recoveryRequired,
      });
      return;
    }

    if (attempt !== this.#loadAttempt) return;
    if (!isResearchLoadResult(result)) {
      this.#publish({
        status: "failed",
        outcome: "read-failure",
        error: "Research persistence returned an invalid load result.",
        attempt,
        recoveryRequired,
      });
      return;
    }
    if (isLoadFailure(result)) {
      this.#publish({
        status: "failed",
        outcome: result.status,
        error: result.error,
        attempt,
        recoveryRequired,
      });
      return;
    }

    const unvalidatedState =
      result.status === "no-data" ? createEmptyResearchState() : result.state;
    const validation = validateResearchState(unvalidatedState);
    if (
      !validation.valid ||
      (result.status === "loaded-empty" &&
        (validation.valid && (validation.value.runs.length > 0 ||
          validation.value.observations.length > 0))) ||
      (result.status === "loaded-non-empty" &&
        (validation.valid && validation.value.runs.length === 0 &&
          validation.value.observations.length === 0))
    ) {
      this.#publish({
        status: "failed",
        outcome: "malformed-or-invalid",
        error: validation.valid
          ? "Research persistence returned a dataset with an inconsistent load outcome."
          : `Persisted Research is invalid: ${validation.error}`,
        attempt,
        recoveryRequired,
      });
      return;
    }

    this.#pendingWrite = null;
    this.#publish({
      status: "ready",
      outcome: result.status,
      state: validation.value,
      writeStatus: result.status === "no-data" ? "idle" : "saved",
      writeError: null,
      retryAvailable: false,
    });
  }

  private getReadyForMutation(
    allowPendingWrite = false,
  ):
    | {
        readonly status: "ready";
        readonly snapshot: Extract<ResearchServiceSnapshot, { status: "ready" }>;
      }
    | { readonly status: "not-ready"; readonly error: string }
    | { readonly status: "busy"; readonly error: string } {
    if (this.#snapshot.status !== "ready") {
      return {
        status: "not-ready",
        error: "Research is not ready until a complete persisted dataset is validated.",
      };
    }
    if (this.#writing || this.#snapshot.writeStatus === "saving") {
      return { status: "busy", error: "A Research write is already in progress." };
    }
    if (this.#pendingWrite && !allowPendingWrite) {
      return {
        status: "busy",
        error: "Retry the pending Research write before another mutation.",
      };
    }
    if (this.#snapshot.retryAvailable && !this.#pendingWrite) {
      return {
        status: "not-ready",
        error: "Research requires a complete reload before mutation.",
      };
    }
    return { status: "ready", snapshot: this.#snapshot };
  }

  private async persistProposal<T extends CreatedResearchRecord>(
    previous: Extract<ResearchServiceSnapshot, { status: "ready" }>,
    proposedState: ResearchState,
    record: T,
  ): Promise<ResearchOperationResult<T>> {
    let finishWrite!: () => void;
    const writeCompletion = new Promise<void>((resolve) => {
      finishWrite = resolve;
    });
    this.#writeCompletion = writeCompletion;
    this.#writing = true;
    try {
      this.#publish({
        ...previous,
        writeStatus: "saving",
        writeError: null,
      });

      let result: ResearchSaveResult;
      try {
        result = await this.persistence.save(proposedState);
      } catch (error) {
        this.#pendingWrite = null;
        const message = `Research write outcome is unknown: ${errorMessage(error)}`;
        this.#publish({
          status: "failed",
          outcome: "write-outcome-unknown",
          error: message,
          attempt: this.#loadAttempt,
          recoveryRequired: true,
        });
        return { status: "recovery-required", error: message };
      }

      if (!isResearchSaveResult(result)) {
        this.#pendingWrite = null;
        const message =
          "Research persistence returned an invalid save result; its durable outcome is unknown.";
        this.#publish({
          status: "failed",
          outcome: "write-outcome-unknown",
          error: message,
          attempt: this.#loadAttempt,
          recoveryRequired: true,
        });
        return { status: "recovery-required", error: message };
      }

      if (result.status === "saved") {
        this.#pendingWrite = null;
        this.#publish({
          ...previous,
          state: proposedState,
          writeStatus: "saved",
          writeError: null,
          retryAvailable: false,
        });
        return { status: "created", value: record };
      }

      if (result.certainty === "unknown") {
        this.#pendingWrite = null;
        this.#publish({
          status: "failed",
          outcome: "write-outcome-unknown",
          error: result.error,
          attempt: this.#loadAttempt,
          recoveryRequired: true,
        });
        return { status: "recovery-required", error: result.error };
      }

      this.#pendingWrite = { state: proposedState, record };
      this.#publish({
        ...previous,
        writeStatus: "unsaved",
        writeError: result.error,
        retryAvailable: true,
      });
      return {
        status: "write-failed",
        certainty: "not-committed",
        error: result.error,
      };
    } finally {
      this.#writing = false;
      if (this.#writeCompletion === writeCompletion) {
        this.#writeCompletion = null;
      }
      finishWrite();
    }
  }

  #publish(snapshot: ResearchServiceSnapshot): void {
    this.#snapshot = Object.freeze(snapshot);
    for (const listener of this.#listeners) listener();
  }

  #publishIfCurrent(
    attempt: number,
    snapshot: ResearchServiceSnapshot,
  ): void {
    if (attempt === this.#loadAttempt) this.#publish(snapshot);
  }
}

function isLoadFailure(
  result: Awaited<ReturnType<ResearchPersistencePort["load"]>>,
): result is Extract<
  Awaited<ReturnType<ResearchPersistencePort["load"]>>,
  { readonly status: ResearchLoadFailure["status"] }
> {
  return (
    result.status === "storage-unavailable" ||
    result.status === "read-failure" ||
    result.status === "malformed-or-invalid" ||
    result.status === "unsupported-format"
  );
}

function isResearchLoadResult(value: unknown): value is ResearchLoadResult {
  if (typeof value !== "object" || value === null || !("status" in value)) {
    return false;
  }
  switch (value.status) {
    case "no-data":
      return true;
    case "loaded-empty":
    case "loaded-non-empty":
      return "state" in value;
    case "storage-unavailable":
    case "read-failure":
    case "malformed-or-invalid":
    case "unsupported-format":
      return "error" in value && typeof value.error === "string";
    default:
      return false;
  }
}

function isResearchSaveResult(value: unknown): value is ResearchSaveResult {
  if (typeof value !== "object" || value === null || !("status" in value)) {
    return false;
  }
  if (value.status === "saved") return true;
  if (
    value.status !== "failed" ||
    !("certainty" in value) ||
    !("kind" in value) ||
    !("error" in value) ||
    typeof value.error !== "string"
  ) {
    return false;
  }
  return (
    (value.certainty === "not-committed" &&
      (value.kind === "storage-unavailable" ||
        value.kind === "write-failure")) ||
    (value.certainty === "unknown" &&
      value.kind === "write-outcome-unknown")
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
