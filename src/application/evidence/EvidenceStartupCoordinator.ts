import {
  createEmptyEvidenceDataset,
  validateEvidenceDataset,
} from "../../core/evidence/index.js";
import type { EvidenceDataset } from "../../core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../core/research/ResearchTypes.js";
import type {
  ResearchService,
  ResearchServiceSnapshot,
} from "../research/ResearchService.js";
import type { EvidencePersistenceLoadResult } from "./evidencePersistence.js";

interface EvidencePersistenceReader {
  load(): Promise<EvidencePersistenceLoadResult>;
}

export type EvidenceStartupSnapshot =
  | { readonly status: "not-started" }
  | { readonly status: "loading"; readonly attempt: number }
  | {
      readonly status: "ready";
      readonly attempt: number;
      readonly researchState: ResearchState;
      readonly evidenceDataset: EvidenceDataset;
      readonly evidenceSource: "decoded" | "never-created";
    }
  | {
      readonly status: "failed";
      readonly attempt: number;
      readonly stage: "research";
      readonly reason: "research-failure";
      readonly outcome: Extract<
        ResearchServiceSnapshot,
        { readonly status: "failed" }
      >["outcome"];
      readonly error: string;
      readonly recoveryRequired: boolean;
    }
  | {
      readonly status: "failed";
      readonly attempt: number;
      readonly stage: "research";
      readonly reason:
        | "not-ready"
        | "hydrate-rejected"
        | "changed-during-evidence-load";
      readonly error: string;
    }
  | {
      readonly status: "failed";
      readonly attempt: number;
      readonly stage: "evidence";
      readonly reason: "persistence";
      readonly outcome: Exclude<
        EvidencePersistenceLoadResult["status"],
        "decoded" | "never-created"
      >;
      readonly error: string;
    }
  | {
      readonly status: "failed";
      readonly attempt: number;
      readonly stage: "evidence";
      readonly reason: "load-rejected" | "invalid-load-result";
      readonly error: string;
    }
  | {
      readonly status: "failed";
      readonly attempt: number;
      readonly stage: "evidence";
      readonly reason: "validation-failed";
      readonly error: string;
    };

export class EvidenceStartupCoordinator {
  #snapshot: EvidenceStartupSnapshot = { status: "not-started" };
  #listeners = new Set<() => void>();
  #attempt = 0;
  private readonly evidencePersistence: EvidencePersistenceReader;

  constructor(
    private readonly researchService: ResearchService,
    evidencePersistence: EvidencePersistenceReader,
  ) {
    this.evidencePersistence = Object.freeze({
      load: () => evidencePersistence.load(),
    });
  }

  getSnapshot = (): EvidenceStartupSnapshot => this.#snapshot;

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  async hydrate(): Promise<void> {
    const attempt = ++this.#attempt;
    this.#publish({ status: "loading", attempt });

    try {
      await this.researchService.hydrate();
    } catch (error) {
      if (attempt === this.#attempt) {
        this.#publishResearchHydrationFailure(attempt, error);
      }
      return;
    }

    if (attempt !== this.#attempt) return;

    const researchSnapshot = this.researchService.getSnapshot();
    if (researchSnapshot.status !== "ready") {
      this.#publishResearchNotReady(attempt, researchSnapshot);
      return;
    }

    await this.loadEvidence(attempt, researchSnapshot);
  }

  private async loadEvidence(
    attempt: number,
    researchSnapshot: Extract<ResearchServiceSnapshot, { status: "ready" }>,
  ): Promise<void> {
    const researchState = researchSnapshot.state;
    let researchChanged = false;
    const unsubscribe = this.researchService.subscribe(() => {
      if (attempt !== this.#attempt) return;
      const current = this.researchService.getSnapshot();
      if (current.status === "ready" && current.state === researchState) return;

      researchChanged = true;
      this.#attempt += 1;
      this.#publish({
        status: "failed",
        attempt,
        stage: "research",
        reason: "changed-during-evidence-load",
        error:
          "Validated Research state changed while Evidence startup validation was pending; hydrate again.",
      });
    });

    try {
      let result: EvidencePersistenceLoadResult;
      try {
        result = await this.evidencePersistence.load();
      } catch (error) {
        if (attempt === this.#attempt && !researchChanged) {
          this.#publish({
            status: "failed",
            attempt,
            stage: "evidence",
            reason: "load-rejected",
            error: `Evidence persistence load failed: ${errorMessage(error)}`,
          });
        }
        return;
      }

      if (attempt !== this.#attempt || researchChanged) return;
      if (!isEvidencePersistenceLoadResult(result)) {
        this.#publish({
          status: "failed",
          attempt,
          stage: "evidence",
          reason: "invalid-load-result",
          error: "Evidence persistence returned an invalid load result.",
        });
        return;
      }

      if (result.status !== "decoded" && result.status !== "never-created") {
        this.#publish({
          status: "failed",
          attempt,
          stage: "evidence",
          reason: "persistence",
          outcome: result.status,
          error:
            "error" in result
              ? result.error
              : "Previously acknowledged Evidence is missing; startup remains non-ready.",
        });
        return;
      }

      const candidate =
        result.status === "decoded"
          ? result.dataset
          : createEmptyEvidenceDataset();
      const validation = validateEvidenceDataset(candidate, researchState);
      if (!validation.valid) {
        this.#publish({
          status: "failed",
          attempt,
          stage: "evidence",
          reason: "validation-failed",
          error: validation.error,
        });
        return;
      }

      const currentResearch = this.researchService.getSnapshot();
      if (
        attempt !== this.#attempt ||
        researchChanged ||
        currentResearch.status !== "ready" ||
        currentResearch.state !== researchState
      ) {
        return;
      }

      this.#publish({
        status: "ready",
        attempt,
        researchState,
        evidenceDataset: validation.value,
        evidenceSource: result.status,
      });
    } finally {
      unsubscribe();
    }
  }

  #publishResearchHydrationFailure(
    attempt: number,
    error: unknown,
  ): void {
    const snapshot = this.researchService.getSnapshot();
    if (snapshot.status === "failed") {
      this.#publish({
        status: "failed",
        attempt,
        stage: "research",
        reason: "research-failure",
        outcome: snapshot.outcome,
        error: snapshot.error,
        recoveryRequired: snapshot.recoveryRequired,
      });
      return;
    }

    this.#publish({
      status: "failed",
      attempt,
      stage: "research",
      reason: "hydrate-rejected",
      error: `Research hydration failed: ${errorMessage(error)}`,
    });
  }

  #publishResearchNotReady(
    attempt: number,
    snapshot: ResearchServiceSnapshot,
  ): void {
    if (snapshot.status === "failed") {
      this.#publish({
        status: "failed",
        attempt,
        stage: "research",
        reason: "research-failure",
        outcome: snapshot.outcome,
        error: snapshot.error,
        recoveryRequired: snapshot.recoveryRequired,
      });
      return;
    }

    this.#publish({
      status: "failed",
      attempt,
      stage: "research",
      reason: "not-ready",
      error: "Research did not reach validated ready state before Evidence loading.",
    });
  }

  #publish(snapshot: EvidenceStartupSnapshot): void {
    this.#snapshot = Object.freeze(snapshot);
    for (const listener of this.#listeners) listener();
  }
}

function isEvidencePersistenceLoadResult(
  value: unknown,
): value is EvidencePersistenceLoadResult {
  if (typeof value !== "object" || value === null || !("status" in value)) {
    return false;
  }

  switch (value.status) {
    case "never-created":
    case "previously-acknowledged-but-missing":
      return true;
    case "decoded":
      return "dataset" in value;
    case "malformed":
    case "unsupported-format":
    case "storage-unavailable":
    case "read-failure":
      return "error" in value && typeof value.error === "string";
    default:
      return false;
  }
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
