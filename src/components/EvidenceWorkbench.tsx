import { useEffect, useState, useSyncExternalStore } from "react";
import type { ResearchService } from "../application/research/ResearchService.js";

export type EvidenceAdmissionOutcomeChoice = "ACCEPTED" | "REJECTED";

export interface EvidenceAdmissionRequest {
  readonly decisionId: string;
  readonly observationId: string;
  readonly actorAttribution: string;
  readonly outcome: EvidenceAdmissionOutcomeChoice;
  readonly evidenceId?: string;
}

export type EvidenceStartupView =
  | { readonly status: "not-started" | "loading" | "ready" }
  | {
      readonly status: "failed";
      readonly stage: "research" | "evidence";
      readonly reason: string;
      readonly outcome?: string;
      readonly error: string;
    };

export interface EvidenceAdmissionView {
  readonly status:
    | "not-ready"
    | "ready"
    | "saving"
    | "pending-known-noncommit"
    | "recovery-required"
    | "previously-acknowledged-but-missing"
    | "acknowledged-needs-startup-refresh";
}

export interface EvidenceWorkbenchView {
  readonly startup: EvidenceStartupView;
  readonly admission: EvidenceAdmissionView;
  readonly operation: "idle" | "hydrating" | "recovering";
  readonly operationError: string | null;
}

export type EvidenceAdmissionOutcome =
  | { readonly status: "acknowledged" }
  | { readonly status: "known-non-commit"; readonly error: string }
  | { readonly status: "uncertain-outcome"; readonly error: string }
  | { readonly status: "rejected"; readonly error: string }
  | {
      readonly status: "blocked";
      readonly reason: string;
      readonly error: string;
    };

export type EvidenceOperationOutcome =
  | { readonly status: "ok" }
  | { readonly status: "blocked"; readonly error: string };

/**
 * Narrow presentation-facing capability injected by the composition root.
 * Proposal construction, persistence outcomes, retry identity, and
 * freshness decisions stay in the Application layer behind this boundary.
 */
export interface EvidenceWorkbenchCapability {
  readonly subscribe: (listener: () => void) => () => void;
  readonly getSnapshot: () => EvidenceWorkbenchView;
  hydrate(): Promise<EvidenceOperationOutcome>;
  recover(): Promise<EvidenceOperationOutcome>;
  admit(request: EvidenceAdmissionRequest): Promise<EvidenceAdmissionOutcome>;
  retryPending(): Promise<EvidenceAdmissionOutcome>;
}

interface EvidenceWorkbenchProps {
  readonly researchService: ResearchService;
  readonly evidenceCapability: EvidenceWorkbenchCapability;
}

export function EvidenceWorkbench({
  researchService,
  evidenceCapability,
}: EvidenceWorkbenchProps) {
  const evidence = useSyncExternalStore(
    evidenceCapability.subscribe,
    evidenceCapability.getSnapshot,
    evidenceCapability.getSnapshot,
  );
  const research = useSyncExternalStore(
    researchService.subscribe,
    researchService.getSnapshot,
    researchService.getSnapshot,
  );
  const [decisionId, setDecisionId] = useState("evidence-decision-1");
  const [observationId, setObservationId] = useState("");
  const [actorAttribution, setActorAttribution] = useState("researcher");
  const [outcome, setOutcome] = useState<EvidenceAdmissionOutcomeChoice>("ACCEPTED");
  const [evidenceId, setEvidenceId] = useState("evidence-1");
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    void evidenceCapability.hydrate();
  }, [evidenceCapability]);

  useEffect(() => {
    if (research.status !== "ready") return;
    if (observationId.length > 0) return;
    const first = research.state.observations[0];
    if (first) setObservationId(first.id);
  }, [research, observationId]);

  const startup = evidence.startup;
  const admission = evidence.admission;
  const saving = admission.status === "saving";
  const mutationBlocked = admission.status !== "ready" || saving;

  const submitAdmission = async () => {
    setNotice(null);
    const result = await evidenceCapability.admit({
      decisionId,
      observationId,
      actorAttribution,
      outcome,
      ...(outcome === "ACCEPTED" && evidenceId.length > 0 ? { evidenceId } : {}),
    });
    if (result.status === "acknowledged") {
      setNotice("Evidence admission acknowledged.");
      return;
    }
    if (result.status === "known-non-commit") {
      setNotice(`Evidence write did not commit: ${result.error}`);
      return;
    }
    if (result.status === "uncertain-outcome") {
      setNotice(`Evidence write outcome is uncertain: ${result.error}`);
      return;
    }
    if (result.status === "rejected") {
      setNotice(`Evidence proposal rejected: ${result.error}`);
      return;
    }
    setNotice(`Evidence mutation blocked (${result.reason}): ${result.error}`);
  };

  const retryPending = async () => {
    setNotice(null);
    const result = await evidenceCapability.retryPending();
    if (result.status === "acknowledged") {
      setNotice("Pending Evidence proposal acknowledged.");
      return;
    }
    if (result.status === "known-non-commit") {
      setNotice(`Evidence retry did not commit: ${result.error}`);
      return;
    }
    if (result.status === "uncertain-outcome") {
      setNotice(`Evidence retry outcome is uncertain: ${result.error}`);
      return;
    }
    if (result.status === "rejected") {
      setNotice(`Evidence retry rejected: ${result.error}`);
      return;
    }
    setNotice(`Evidence retry blocked (${result.reason}): ${result.error}`);
  };

  const recover = async () => {
    setNotice(null);
    const result = await evidenceCapability.recover();
    if (result.status === "ok") {
      setNotice("Evidence startup reload completed.");
      return;
    }
    setNotice(result.error);
  };

  return (
    <section aria-labelledby="evidence-heading">
      <h3 id="evidence-heading">Evidence admission</h3>
      {evidence.operation !== "idle" && (
        <p role="status">
          {evidence.operation === "hydrating"
            ? "Loading Evidence startup state…"
            : "Recovering Evidence startup state…"}
        </p>
      )}
      {evidence.operationError && <p role="alert">{evidence.operationError}</p>}
      {notice && <p role="status">{notice}</p>}
      {startup.status === "failed" && (
        <p role="alert">
          Evidence startup failed ({startup.stage}/{startup.reason}
          {"outcome" in startup ? `/${startup.outcome}` : ""}): {startup.error}
        </p>
      )}
      {admission.status === "recovery-required" && (
        <p role="alert">
          Evidence mutation is blocked until a complete startup recovery succeeds.
        </p>
      )}
      {admission.status === "pending-known-noncommit" && (
        <p role="alert">
          Pending Evidence proposal must be retried before another mutation.
        </p>
      )}
      {admission.status === "previously-acknowledged-but-missing" && (
        <p role="alert">
          Previously acknowledged Evidence is missing; mutation remains blocked.
        </p>
      )}
      {admission.status === "acknowledged-needs-startup-refresh" && (
        <p role="alert">
          Evidence acknowledged; wait for a later READY startup snapshot before the
          next mutation.
        </p>
      )}

      <div>
        <button
          type="button"
          onClick={() => void evidenceCapability.hydrate()}
          disabled={evidence.operation !== "idle"}
        >
          Reload complete Evidence startup
        </button>
        <button
          type="button"
          onClick={() => void recover()}
          disabled={
            evidence.operation !== "idle" ||
            admission.status === "saving" ||
            admission.status === "pending-known-noncommit"
          }
        >
          Recover Evidence readiness
        </button>
        <button
          type="button"
          onClick={() => void retryPending()}
          disabled={
            admission.status !== "pending-known-noncommit" ||
            evidence.operation !== "idle"
          }
        >
          Retry pending Evidence proposal
        </button>
      </div>

      <fieldset disabled={mutationBlocked || evidence.operation !== "idle"}>
        <legend>Explicit Evidence admission action</legend>
        <label htmlFor="evidence-decision-id">Decision id</label>
        <input
          id="evidence-decision-id"
          value={decisionId}
          onChange={(event) => setDecisionId(event.target.value)}
        />
        <label htmlFor="evidence-observation-id">Observation id</label>
        <input
          id="evidence-observation-id"
          value={observationId}
          onChange={(event) => setObservationId(event.target.value)}
        />
        <label htmlFor="evidence-actor-attribution">Actor attribution</label>
        <input
          id="evidence-actor-attribution"
          value={actorAttribution}
          onChange={(event) => setActorAttribution(event.target.value)}
        />
        <label htmlFor="evidence-outcome">Outcome</label>
        <select
          id="evidence-outcome"
          value={outcome}
          onChange={(event) =>
            setOutcome(event.target.value as EvidenceAdmissionOutcomeChoice)
          }
        >
          <option value="ACCEPTED">ACCEPTED</option>
          <option value="REJECTED">REJECTED</option>
        </select>
        <label htmlFor="evidence-id">Evidence id (first ACCEPTED only)</label>
        <input
          id="evidence-id"
          value={evidenceId}
          onChange={(event) => setEvidenceId(event.target.value)}
          disabled={outcome !== "ACCEPTED"}
        />
        <button
          type="button"
          onClick={() => void submitAdmission()}
        >
          Submit Evidence admission
        </button>
      </fieldset>
    </section>
  );
}
