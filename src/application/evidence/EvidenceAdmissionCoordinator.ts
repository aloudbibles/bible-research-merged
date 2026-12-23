import {
  proposeEvidenceAdmissionDecision,
  validateEvidenceDataset,
  validateEvidenceDatasetEvolution,
} from "../../core/evidence/index.js";
import type {
  EvidenceAdmissionJudgment,
  EvidenceDataset,
} from "../../core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../core/research/ResearchTypes.js";
import type {
  EvidenceStartupCoordinator,
  EvidenceStartupSnapshot,
} from "./EvidenceStartupCoordinator.js";
import type {
  EvidencePersistencePort,
  EvidencePersistenceSaveResult,
} from "./evidencePersistence.js";

type ReadyStartupSnapshot = Extract<
  EvidenceStartupSnapshot,
  { readonly status: "ready" }
>;

type EvidencePersistenceWriter = Pick<EvidencePersistencePort, "save">;
type EvidenceStartupReader = Pick<EvidenceStartupCoordinator, "getSnapshot">;

export type EvidenceAdmissionCoordinatorSnapshot =
  | {
      readonly status: "not-ready";
      readonly startupSnapshot: EvidenceStartupSnapshot;
    }
  | {
      readonly status: "ready";
      readonly startupSnapshot: ReadyStartupSnapshot;
      readonly researchState: ResearchState;
      readonly evidenceDataset: EvidenceDataset;
    }
  | {
      readonly status: "saving";
      readonly operationId: number;
      readonly operation: "admission" | "retry";
      readonly authoritativeDataset: EvidenceDataset;
      readonly proposedDataset: EvidenceDataset;
    }
  | {
      readonly status: "pending-known-noncommit";
      readonly startupSnapshot: ReadyStartupSnapshot;
      readonly researchState: ResearchState;
      readonly authoritativeDataset: EvidenceDataset;
      readonly pendingDataset: EvidenceDataset;
      readonly error: string;
    }
  | {
      readonly status: "recovery-required";
      readonly reason: "uncertain-outcome";
      readonly error: string;
    }
  | {
      readonly status: "previously-acknowledged-but-missing";
      readonly pendingDataset: EvidenceDataset;
      readonly error: string;
    }
  | {
      readonly status: "acknowledged-needs-startup-refresh";
      readonly startupSnapshotAtAcknowledgment: EvidenceStartupSnapshot;
      readonly startupAttemptAtAcknowledgment: number;
      readonly evidenceDataset: EvidenceDataset;
    };

export type EvidenceAdmissionMutationResult =
  | {
      readonly status: "acknowledged";
      readonly evidenceDataset: EvidenceDataset;
    }
  | {
      readonly status: "known-non-commit";
      readonly authoritativeDataset: EvidenceDataset;
      readonly pendingDataset: EvidenceDataset;
      readonly error: string;
    }
  | {
      readonly status: "uncertain-outcome";
      readonly error: string;
    }
  | {
      readonly status: "rejected";
      readonly reason: "proposal-invalid" | "evolution-invalid";
      readonly error: string;
    }
  | {
      readonly status: "blocked";
      readonly reason:
        | "not-ready"
        | "mutation-in-progress"
        | "save-in-flight"
        | "pending-proposal"
        | "recovery-required"
        | "previously-acknowledged-but-missing"
        | "startup-refresh-required"
        | "no-pending-proposal"
        | "authoritative-state-changed"
        | "stale-operation";
      readonly error: string;
    };

interface SaveOperation {
  readonly id: number;
  readonly kind: "admission" | "retry";
  readonly startupSnapshot: ReadyStartupSnapshot;
  readonly authoritativeDataset: EvidenceDataset;
  readonly proposedDataset: EvidenceDataset;
}

export class EvidenceAdmissionCoordinator {
  #snapshot: EvidenceAdmissionCoordinatorSnapshot;
  #listeners = new Set<() => void>();
  #nextOperationId = 1;
  #activeMutationId: number | null = null;
  #activeOperation: SaveOperation | null = null;
  #startup: EvidenceStartupReader;
  #persistence: EvidencePersistenceWriter;

  constructor(
    startup: EvidenceStartupReader,
    persistence: EvidencePersistenceWriter,
  ) {
    this.#startup = Object.freeze({
      getSnapshot: () => startup.getSnapshot(),
    });
    this.#persistence = Object.freeze({
      save: (dataset, researchState) =>
        persistence.save(dataset, researchState),
    });
    this.#snapshot = this.#makeInitialSnapshot(this.#startup.getSnapshot());
  }

  getSnapshot = (): EvidenceAdmissionCoordinatorSnapshot => this.#snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  async admit(
    judgment: EvidenceAdmissionJudgment,
  ): Promise<EvidenceAdmissionMutationResult> {
    const operationId = this.#beginMutation();
    if (operationId === null) return this.#mutationBlocked();
    try {
      const ready = this.#readyForAdmission();
      if (ready.status !== "ready") return ready;

      const proposal = proposeEvidenceAdmissionDecision(
        ready.snapshot.researchState,
        ready.snapshot.evidenceDataset,
        judgment,
      );
      if (!proposal.valid) {
        return {
          status: "rejected",
          reason: "proposal-invalid",
          error: proposal.error,
        };
      }

      const evolution = validateEvidenceDatasetEvolution(
        ready.snapshot.evidenceDataset,
        proposal.value,
        ready.snapshot.researchState,
      );
      if (!evolution.valid) {
        return {
          status: "rejected",
          reason: "evolution-invalid",
          error: evolution.error,
        };
      }

      return await this.#saveProposal(
        operationId,
        "admission",
        ready.snapshot.startupSnapshot,
        ready.snapshot.evidenceDataset,
        proposal.value,
      );
    } finally {
      this.#endMutation(operationId);
    }
  }

  async retryPending(): Promise<EvidenceAdmissionMutationResult> {
    const operationId = this.#beginMutation();
    if (operationId === null) return this.#mutationBlocked();
    try {
      return await this.#retryPending(operationId);
    } finally {
      this.#endMutation(operationId);
    }
  }

  async #retryPending(
    operationId: number,
  ): Promise<EvidenceAdmissionMutationResult> {
    if (this.#snapshot.status === "saving") {
      return this.#blocked(
        "save-in-flight",
        "An Evidence save is already in flight.",
      );
    }
    if (this.#snapshot.status === "recovery-required") {
      return this.#blocked(
        "recovery-required",
        "Evidence mutation is blocked until a later recovery operation.",
      );
    }
    if (this.#snapshot.status === "previously-acknowledged-but-missing") {
      return this.#blocked(
        "previously-acknowledged-but-missing",
        "Exact retry is blocked because a previously acknowledged dataset is missing; recovery is outside Unit #4.",
      );
    }
    if (this.#snapshot.status !== "pending-known-noncommit") {
      return this.#blocked(
        "no-pending-proposal",
        "There is no known-noncommit Evidence proposal to retry.",
      );
    }

    const pending = this.#snapshot;
    const currentStartup = this.#startup.getSnapshot();
    if (currentStartup.status !== "ready") {
      return this.#blocked(
        "not-ready",
        "Exact retry requires a current validated Unit #3 READY snapshot.",
      );
    }

    if (
      !sameEvidenceDataset(
        pending.authoritativeDataset,
        currentStartup.evidenceDataset,
      )
    ) {
      return this.#blocked(
        "authoritative-state-changed",
        "The current READY Evidence dataset differs from the authoritative S0 retained with the pending proposal.",
      );
    }

    const s0 = validateEvidenceDataset(
      pending.authoritativeDataset,
      currentStartup.researchState,
    );
    const s1Evolution = validateEvidenceDatasetEvolution(
      pending.authoritativeDataset,
      pending.pendingDataset,
      currentStartup.researchState,
    );
    let validationError: string | null = null;
    if (!s0.valid) {
      validationError = `Current READY Research state no longer validates authoritative S0: ${s0.error}`;
    } else if (!s1Evolution.valid) {
      validationError = `Current READY Research state no longer validates the exact pending S1: ${s1Evolution.error}`;
    }
    if (validationError !== null) {
      return this.#blocked(
        "authoritative-state-changed",
        validationError,
      );
    }

    return this.#saveProposal(
      operationId,
      "retry",
      currentStartup,
      pending.authoritativeDataset,
      pending.pendingDataset,
    );
  }

  #readyForAdmission():
    | {
        readonly status: "ready";
        readonly snapshot: Extract<
          EvidenceAdmissionCoordinatorSnapshot,
          { readonly status: "ready" }
        >;
      }
    | EvidenceAdmissionMutationResult {
    if (this.#snapshot.status === "saving") {
      return this.#blocked(
        "save-in-flight",
        "An Evidence save is already in flight.",
      );
    }
    if (this.#snapshot.status === "pending-known-noncommit") {
      return this.#blocked(
        "pending-proposal",
        "A known-noncommit proposal must be retried before another semantic mutation.",
      );
    }
    if (this.#snapshot.status === "recovery-required") {
      return this.#blocked(
        "recovery-required",
        "Evidence mutation is blocked until a later recovery operation.",
      );
    }
    if (this.#snapshot.status === "previously-acknowledged-but-missing") {
      return this.#blocked(
        "previously-acknowledged-but-missing",
        "Evidence mutation is blocked because a previously acknowledged dataset is missing; recovery is outside Unit #4.",
      );
    }

    const currentStartup = this.#startup.getSnapshot();
    if (this.#snapshot.status === "acknowledged-needs-startup-refresh") {
      if (
        currentStartup.status !== "ready" ||
        currentStartup.attempt <=
          this.#snapshot.startupAttemptAtAcknowledgment
      ) {
        return this.#blocked(
          "startup-refresh-required",
          "The save was acknowledged while a Unit #3 startup attempt was in flight; wait for a later validated READY snapshot before mutating again.",
        );
      }
    }
    if (
      this.#snapshot.status === "ready" &&
      currentStartup === this.#snapshot.startupSnapshot
    ) {
      return { status: "ready", snapshot: this.#snapshot };
    }
    if (currentStartup.status !== "ready") {
      this.#publish({
        status: "not-ready",
        startupSnapshot: currentStartup,
      });
      return this.#blocked(
        "not-ready",
        "Evidence admission requires a current validated Unit #3 READY snapshot.",
      );
    }

    const validation = validateEvidenceDataset(
      currentStartup.evidenceDataset,
      currentStartup.researchState,
    );
    if (!validation.valid) {
      this.#publish({
        status: "not-ready",
        startupSnapshot: currentStartup,
      });
      return this.#blocked(
        "not-ready",
        `Current Unit #3 READY Evidence failed validation: ${validation.error}`,
      );
    }

    const snapshot = Object.freeze({
      status: "ready" as const,
      startupSnapshot: currentStartup,
      researchState: currentStartup.researchState,
      evidenceDataset: validation.value,
    });
    this.#publish(snapshot);
    if (this.#startup.getSnapshot() !== currentStartup) {
      const latestStartup = this.#startup.getSnapshot();
      this.#publish({
        status: "not-ready",
        startupSnapshot: latestStartup,
      });
      return this.#blocked(
        "not-ready",
        "Unit #3 READY changed while synchronizing the current Evidence state.",
      );
    }
    return { status: "ready", snapshot };
  }

  async #saveProposal(
    operationId: number,
    kind: SaveOperation["kind"],
    startupSnapshot: ReadyStartupSnapshot,
    authoritativeDataset: EvidenceDataset,
    proposedDataset: EvidenceDataset,
  ): Promise<EvidenceAdmissionMutationResult> {
    const operation: SaveOperation = {
      id: operationId,
      kind,
      startupSnapshot,
      authoritativeDataset,
      proposedDataset,
    };
    this.#activeOperation = operation;
    this.#publish({
      status: "saving",
      operationId: operation.id,
      operation: kind,
      authoritativeDataset,
      proposedDataset,
    });
    if (this.#startup.getSnapshot() !== startupSnapshot) {
      this.#activeOperation = null;
      const currentStartup = this.#startup.getSnapshot();
      if (kind === "retry") {
        this.#publish({
          status: "pending-known-noncommit",
          startupSnapshot,
          researchState: startupSnapshot.researchState,
          authoritativeDataset,
          pendingDataset: proposedDataset,
          error: "Exact retry was not started because Unit #3 READY changed.",
        });
      } else {
        this.#publish({
          status: "not-ready",
          startupSnapshot: currentStartup,
        });
      }
      return this.#blocked(
        "not-ready",
        "Unit #3 READY changed before Evidence persistence began.",
      );
    }

    let result: EvidencePersistenceSaveResult;
    try {
      const saveResult: unknown = await this.#persistence.save(
        proposedDataset,
        startupSnapshot.researchState,
      );
      if (!isEvidencePersistenceSaveResult(saveResult)) {
        return this.#finishUncertain(
          operation,
          "Evidence persistence returned an invalid save result; durable outcome is unknown.",
        );
      }
      result = saveResult;
    } catch (error) {
      return this.#finishUncertain(
        operation,
        `Evidence persistence save rejected; durable outcome is unknown: ${errorMessage(error)}`,
      );
    }

    if (!this.#isCurrentOperation(operation)) {
      return this.#blocked(
        "stale-operation",
        "The Evidence save completion no longer belongs to the active operation.",
      );
    }

    if (result.status === "uncertain-outcome") {
      return this.#finishUncertain(operation, result.error);
    }
    if (result.status === "known-non-commit") {
      this.#activeOperation = null;
      if (result.kind === "previously-acknowledged-but-missing") {
        this.#publish({
          status: "previously-acknowledged-but-missing",
          pendingDataset: proposedDataset,
          error: result.error,
        });
        return this.#blocked(
          "previously-acknowledged-but-missing",
          "Evidence persistence reports that a previously acknowledged dataset is missing; Unit #4 will not recreate or retry it.",
        );
      }
      this.#publish({
        status: "pending-known-noncommit",
        startupSnapshot: startupSnapshot,
        researchState: startupSnapshot.researchState,
        authoritativeDataset,
        pendingDataset: proposedDataset,
        error: result.error,
      });
      return {
        status: "known-non-commit",
        authoritativeDataset,
        pendingDataset: proposedDataset,
        error: result.error,
      };
    }

    this.#activeOperation = null;
    const currentStartup = this.#startup.getSnapshot();
    if (currentStartup !== startupSnapshot) {
      this.#publish({
        status: "acknowledged-needs-startup-refresh",
        startupSnapshotAtAcknowledgment: currentStartup,
        startupAttemptAtAcknowledgment: startupAttempt(currentStartup),
        evidenceDataset: proposedDataset,
      });
    } else {
      this.#publish({
        status: "ready",
        startupSnapshot,
        researchState: startupSnapshot.researchState,
        evidenceDataset: proposedDataset,
      });
    }
    return { status: "acknowledged", evidenceDataset: proposedDataset };
  }

  #finishUncertain(
    operation: SaveOperation,
    error: string,
  ): EvidenceAdmissionMutationResult {
    if (!this.#isCurrentOperation(operation)) {
      return this.#blocked(
        "stale-operation",
        "The uncertain Evidence save result no longer belongs to the active operation.",
      );
    }
    this.#activeOperation = null;
    this.#publish({
      status: "recovery-required",
      reason: "uncertain-outcome",
      error,
    });
    return { status: "uncertain-outcome", error };
  }

  #isCurrentOperation(operation: SaveOperation): boolean {
    return (
      this.#activeMutationId === operation.id &&
      this.#activeOperation?.id === operation.id &&
      this.#snapshot.status === "saving" &&
      this.#snapshot.operationId === operation.id
    );
  }

  #makeInitialSnapshot(
    startupSnapshot: EvidenceStartupSnapshot,
  ): EvidenceAdmissionCoordinatorSnapshot {
    if (startupSnapshot.status !== "ready") {
      return Object.freeze({ status: "not-ready", startupSnapshot });
    }
    const validation = validateEvidenceDataset(
      startupSnapshot.evidenceDataset,
      startupSnapshot.researchState,
    );
    if (!validation.valid) {
      const failedSnapshot: Extract<
        EvidenceStartupSnapshot,
        { readonly status: "failed" }
      > = {
        status: "failed",
        attempt: startupSnapshot.attempt,
        stage: "evidence",
        reason: "validation-failed",
        error: validation.error,
      };
      return Object.freeze({
        status: "not-ready",
        startupSnapshot: failedSnapshot,
      });
    }
    return Object.freeze({
      status: "ready",
      startupSnapshot,
      researchState: startupSnapshot.researchState,
      evidenceDataset: validation.value,
    });
  }

  #publish(snapshot: EvidenceAdmissionCoordinatorSnapshot): void {
    this.#snapshot = Object.freeze(snapshot);
    for (const listener of this.#listeners) {
      try {
        listener();
      } catch (error) {
        console.error("Evidence admission coordinator subscriber failed.", error);
      }
    }
  }

  #beginMutation(): number | null {
    if (this.#activeMutationId !== null) return null;
    const operationId = this.#nextOperationId++;
    this.#activeMutationId = operationId;
    return operationId;
  }

  #endMutation(operationId: number): void {
    if (this.#activeMutationId === operationId) {
      this.#activeMutationId = null;
    }
  }

  #mutationBlocked(): EvidenceAdmissionMutationResult {
    if (this.#snapshot.status === "saving") {
      return this.#blocked(
        "save-in-flight",
        "An Evidence mutation is already saving.",
      );
    }
    return this.#blocked(
      "mutation-in-progress",
      "Another Evidence mutation attempt is being coordinated.",
    );
  }

  #blocked(
    reason: Extract<
      EvidenceAdmissionMutationResult,
      { readonly status: "blocked" }
    >["reason"],
    error: string,
  ): EvidenceAdmissionMutationResult {
    return { status: "blocked", reason, error };
  }
}

function isEvidencePersistenceSaveResult(
  value: unknown,
): value is EvidencePersistenceSaveResult {
  if (typeof value !== "object" || value === null || !("status" in value)) {
    return false;
  }
  if (value.status === "acknowledged") return true;
  if (
    value.status === "uncertain-outcome" &&
    "error" in value &&
    typeof value.error === "string"
  ) {
    return true;
  }
  if (
    value.status !== "known-non-commit" ||
    !("kind" in value) ||
    !("error" in value) ||
    typeof value.error !== "string"
  ) {
    return false;
  }
  return (
    value.kind === "invalid-dataset" ||
    value.kind === "previously-acknowledged-but-missing" ||
    value.kind === "invalid-stored-state" ||
    value.kind === "storage-unavailable" ||
    value.kind === "write-failure"
  );
}

function sameEvidenceDataset(
  left: EvidenceDataset,
  right: EvidenceDataset,
): boolean {
  return (
    left.decisions.length === right.decisions.length &&
    left.evidence.length === right.evidence.length &&
    left.decisions.every((decision) => {
      const match = right.decisions.find(
        (candidate) => candidate.id === decision.id,
      );
      return (
        match !== undefined &&
        match.observationId === decision.observationId &&
        match.actorAttribution === decision.actorAttribution &&
        match.outcome === decision.outcome &&
        match.supersedesDecisionId === decision.supersedesDecisionId
      );
    }) &&
    left.evidence.every((artifact) => {
      const match = right.evidence.find(
        (candidate) => candidate.id === artifact.id,
      );
      return (
        match !== undefined &&
        match.observationId === artifact.observationId &&
        match.establishingDecisionId === artifact.establishingDecisionId
      );
    })
  );
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function startupAttempt(snapshot: EvidenceStartupSnapshot): number {
  return "attempt" in snapshot ? snapshot.attempt : 0;
}
