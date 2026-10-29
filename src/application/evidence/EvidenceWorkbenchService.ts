import type { EvidenceAdmissionJudgment } from "../../core/evidence/EvidenceTypes.js";
import type { ResearchService } from "../research/ResearchService.js";
import {
  EvidenceAdmissionCoordinator,
  type EvidenceAdmissionCoordinatorSnapshot,
  type EvidenceAdmissionMutationResult,
} from "./EvidenceAdmissionCoordinator.js";
import type { EvidencePersistencePort } from "./evidencePersistence.js";
import {
  EvidenceStartupCoordinator,
  type EvidenceStartupSnapshot,
} from "./EvidenceStartupCoordinator.js";

export type EvidenceWorkbenchSnapshot = {
  readonly startup: EvidenceStartupSnapshot;
  readonly admission: EvidenceAdmissionCoordinatorSnapshot;
  readonly operation: "idle" | "hydrating" | "recovering";
  readonly lastMutation: EvidenceAdmissionMutationResult | null;
  readonly operationError: string | null;
};

export type EvidenceWorkbenchOperationResult =
  | { readonly status: "ok" }
  | { readonly status: "blocked"; readonly error: string };

type EvidenceStartupReader = Pick<
  EvidenceStartupCoordinator,
  "getSnapshot" | "subscribe" | "hydrate"
>;

type EvidenceAdmissionReader = Pick<
  EvidenceAdmissionCoordinator,
  "getSnapshot" | "subscribe" | "admit" | "retryPending"
>;

export class EvidenceWorkbenchService {
  #listeners = new Set<() => void>();
  #operationPromise: Promise<EvidenceWorkbenchOperationResult> | null = null;
  #operation: EvidenceWorkbenchSnapshot["operation"] = "idle";
  #lastMutation: EvidenceAdmissionMutationResult | null = null;
  #operationError: string | null = null;
  #startup: EvidenceStartupReader;
  #admission: EvidenceAdmissionReader;
  #unsubscribeStartup: (() => void) | null = null;
  #unsubscribeAdmission: (() => void) | null = null;
  #snapshot: EvidenceWorkbenchSnapshot;
  #persistence: EvidencePersistencePort;

  constructor(
    researchService: ResearchService,
    persistence: EvidencePersistencePort,
  ) {
    this.#persistence = persistence;
    const startup = new EvidenceStartupCoordinator(researchService, persistence);
    this.#startup = startup;
    this.#admission = new EvidenceAdmissionCoordinator(startup, persistence);
    this.#snapshot = Object.freeze({
      startup: this.#startup.getSnapshot(),
      admission: this.#admission.getSnapshot(),
      operation: "idle",
      lastMutation: null,
      operationError: null,
    });
    this.#subscribeStartup();
    this.#subscribeAdmission();
  }

  getSnapshot = (): EvidenceWorkbenchSnapshot => this.#snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  async hydrate(): Promise<EvidenceWorkbenchOperationResult> {
    return this.#runOperation("hydrating", async () => {
      await this.#startup.hydrate();
      const admission = this.#admission.getSnapshot();
      const startup = this.#startup.getSnapshot();
      if (
        startup.status === "ready" &&
        (admission.status === "not-ready" ||
          admission.status === "previously-acknowledged-but-missing")
      ) {
        this.#replaceAdmissionCoordinator();
      }
      return { status: "ok" };
    });
  }

  async recover(): Promise<EvidenceWorkbenchOperationResult> {
    if (this.#operationPromise) return this.#operationPromise;
    const unsafeBefore = this.#coordinatorReplacementUnsafeReason(
      "before-hydration",
    );
    if (unsafeBefore !== null) {
      return { status: "blocked", error: unsafeBefore };
    }
    return this.#runOperation("recovering", async () => {
      await this.#startup.hydrate();
      // The accepted coordinator may have changed while hydration was in
      // flight; never replace it from a hydration it has since outrun.
      const unsafeAfter = this.#coordinatorReplacementUnsafeReason(
        "before-replacement",
      );
      if (unsafeAfter !== null) {
        return { status: "blocked", error: unsafeAfter };
      }
      this.#replaceAdmissionCoordinator();
      return this.#startup.getSnapshot().status === "ready"
        ? { status: "ok" }
        : {
            status: "blocked",
            error:
              "Evidence recovery did not reach READY; check startup diagnostics before mutating.",
          };
    });
  }

  async admit(
    judgment: EvidenceAdmissionJudgment,
  ): Promise<EvidenceAdmissionMutationResult> {
    const result = await this.#admission.admit(judgment);
    this.#lastMutation = result;
    this.#operationError = null;
    this.#publish();
    return result;
  }

  async retryPending(): Promise<EvidenceAdmissionMutationResult> {
    const result = await this.#admission.retryPending();
    this.#lastMutation = result;
    this.#operationError = null;
    this.#publish();
    return result;
  }

  async #runOperation(
    operation: EvidenceWorkbenchSnapshot["operation"],
    action: () => Promise<EvidenceWorkbenchOperationResult>,
  ): Promise<EvidenceWorkbenchOperationResult> {
    if (this.#operationPromise) return this.#operationPromise;
    this.#operation = operation;
    this.#operationError = null;
    this.#publish();
    const pending = async (): Promise<EvidenceWorkbenchOperationResult> => {
      try {
        const result = await action();
        if (result.status === "blocked") this.#operationError = result.error;
        return result;
      } catch (error) {
        this.#operationError = errorMessage(error);
        return { status: "blocked", error: this.#operationError };
      } finally {
        if (this.#operationPromise === operationPromise) {
          this.#operationPromise = null;
        }
        this.#operation = "idle";
        this.#publish();
      }
    };
    const operationPromise = pending();
    this.#operationPromise = operationPromise;
    return operationPromise;
  }

  /**
   * Safe-to-recover predicate over accepted public Unit #4 state. Returns
   * the blocking reason when replacing the admission coordinator could
   * discard an in-flight mutation or a pending exact proposal. At the
   * replacement point it additionally requires the hydrated startup
   * attempt to be strictly later than any attempt current at
   * acknowledgment, mirroring the accepted Unit #4 freshness rule.
   */
  #coordinatorReplacementUnsafeReason(
    point: "before-hydration" | "before-replacement",
  ): string | null {
    const admission = this.#admission.getSnapshot();
    if (admission.status === "saving") {
      return "An Evidence save is in flight; recovery is blocked until persistence reports its outcome.";
    }
    if (admission.status === "pending-known-noncommit") {
      return "Retry the exact pending Evidence proposal before requesting full recovery.";
    }
    if (
      point === "before-replacement" &&
      admission.status === "acknowledged-needs-startup-refresh"
    ) {
      const startup = this.#startup.getSnapshot();
      if (
        startup.status === "not-started" ||
        startup.attempt <= admission.startupAttemptAtAcknowledgment
      ) {
        return "Evidence was acknowledged during an in-flight startup attempt; recovery requires a strictly later startup attempt.";
      }
    }
    return null;
  }

  #replaceAdmissionCoordinator(): void {
    this.#unsubscribeAdmission?.();
    this.#unsubscribeAdmission = null;
    this.#admission = new EvidenceAdmissionCoordinator(
      this.#startup,
      this.#persistence,
    );
    this.#subscribeAdmission();
  }

  #subscribeStartup(): void {
    this.#unsubscribeStartup = this.#startup.subscribe(() => this.#publish());
  }

  #subscribeAdmission(): void {
    this.#unsubscribeAdmission = this.#admission.subscribe(() => this.#publish());
  }

  #publish(): void {
    this.#snapshot = Object.freeze({
      startup: this.#startup.getSnapshot(),
      admission: this.#admission.getSnapshot(),
      operation: this.#operation,
      lastMutation: this.#lastMutation,
      operationError: this.#operationError,
    });
    for (const listener of this.#listeners) listener();
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
