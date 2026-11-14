import { useEffect, useId, useRef, useState } from "react";
import type {
  PassageFingerprintReadModel,
  PassageFingerprintResolution,
  PassageFingerprintStep,
} from "../application/fingerprint/getFingerprintsForPassage.js";
import {
  FingerprintPersistenceError,
  type FingerprintPassageQuery,
} from "../core/fingerprint/FingerprintPersistence.js";

export interface PassageFingerprintCapability {
  getForPassage(input: FingerprintPassageQuery): Promise<PassageFingerprintReadModel>;
}

type ReadState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly model: PassageFingerprintReadModel; readonly capability: PassageFingerprintCapability }
  | { readonly status: "failed"; readonly message: string; readonly invalid: boolean; readonly capability: PassageFingerprintCapability };

function Resolution({ resolution }: { readonly resolution: PassageFingerprintResolution }) {
  const historical = "kind" in resolution;
  const outcome = historical ? resolution.historicalOutcome : resolution.resolutionOutcome;
  const selected = historical ? null : resolution.selectedConceptCode;
  const alternatives = historical ? resolution.historicalAlternatives : resolution.alternatives;
  return (
    <li>
      <strong>{resolution.fieldCode}</strong>: {outcome}
      {historical && " (historical compatibility)"}
      {selected && <> · Selected concept: {selected}</>}
      {" · "}{alternatives.length} alternatives
      {!historical && resolution.proposalId && " · Unadopted proposal present"}
      {[
        ["Reason", resolution.reason], ["Textual anchor", resolution.textualAnchor],
        ["Information lost", resolution.informationLost], ["Added premise", resolution.addedPremise],
        ["Forced-fit warning", resolution.forcedFitWarning],
      ].map(([label, value]) => value !== null && <p key={label}>{label}: {value}</p>)}
    </li>
  );
}

function Step({ step }: { readonly step: PassageFingerprintStep }) {
  const unresolved = step.resolutions.filter((resolution) =>
    "resolutionOutcome" in resolution && resolution.resolutionOutcome === "UNRESOLVED_OBSERVATION",
  ).length;
  return (
    <details className="passage-fingerprint-step">
      <summary>
        <strong>Step {step.stepOrder} · {step.stepLabel}</strong>
        <span>Source range: {step.sourceRange}</span>
        <span>{step.sourceSummary}</span>
        <span>{step.resolutions.length} Resolutions · {unresolved} unresolved fields</span>
      </summary>
      <dl>
        <dt>Actor observation</dt><dd>{step.actorObservation}</dd>
        <dt>Action observation</dt><dd>{step.actionObservation}</dd>
        <dt>Target observation</dt><dd>{step.targetObservation}</dd>
        <dt>Resulting-state observation</dt><dd>{step.resultingStateObservation}</dd>
        <dt>Relation/order observation</dt><dd>{step.relationOrderObservation}</dd>
        {step.uncertainty !== null && <><dt>Uncertainty</dt><dd>{step.uncertainty}</dd></>}
      </dl>
      <h5>Stored Resolution outcomes</h5>
      <ul>{step.resolutions.map((resolution) =>
        <Resolution key={resolution.resolutionId} resolution={resolution} />,
      )}</ul>
    </details>
  );
}

function PassageFingerprintResult({
  capability, query,
}: {
  readonly capability: PassageFingerprintCapability;
  readonly query: FingerprintPassageQuery;
}) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ReadState>({ status: "loading" });
  const { workCode, passage } = query;
  const { bookCode, startChapter, startVerse, endChapter, endVerse } = passage;
  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    void (async () => {
      try {
        const model = await capability.getForPassage({
          workCode, passage: { bookCode, startChapter, startVerse, endChapter, endVerse },
        });
        if (active) setState({ status: "ready", model, capability });
      } catch (error) {
        if (active) setState({
          status: "failed", capability,
          message: error instanceof Error ? error.message : String(error),
          invalid: error instanceof FingerprintPersistenceError && error.kind === "validation",
        });
      }
    })();
    return () => { active = false; };
  }, [capability, attempt, workCode, bookCode, startChapter, startVerse, endChapter, endVerse]);

  if (state.status === "loading" || state.capability !== capability) return <p role="status">Loading Fingerprint analysis…</p>;
  if (state.status === "failed") return (
    <div>
      <p className="read-error" role="alert">
        {state.invalid ? "Invalid Fingerprint passage" : "Fingerprint read/initialization failed"}: {state.message}
      </p>
      <button type="button" onClick={() => setAttempt((value) => value + 1)}>Retry Fingerprint analysis</button>
    </div>
  );
  if (state.model.fingerprints.length === 0) return (
    <p role="status">No Fingerprint available for this Work and passage.</p>
  );
  return (
    <>
      <p>{state.model.fingerprints.length} Artifact(s) · Structural observations, not final interpretations.</p>
      <p>Unresolved fields (UNRESOLVED_OBSERVATION) are stored outcomes, not application errors.</p>
      {state.model.fingerprints.map((fingerprint, index) => (
        <article key={fingerprint.artifactId}>
          <h4>{fingerprint.passage.canonicalLabel}</h4>
          <p>Artifact {index + 1} · {fingerprint.revisions.length} stored Revision(s)</p>
          {fingerprint.revisions.map((revision) => (
            <section key={revision.revisionId} aria-label={`Artifact ${index + 1} Revision ${revision.revisionNumber}`}>
              <h4>Revision {revision.revisionNumber}</h4>
              <p>{revision.methodCode} · {revision.generatorIdentity} · {revision.steps.length} Steps ·{" "}
                {revision.steps.reduce((total, step) => total + step.resolutions.length, 0)} Resolutions</p>
              {revision.steps.map((step) => <Step key={step.stepId} step={step} />)}
            </section>
          ))}
        </article>
      ))}
    </>
  );
}

export function PassageFingerprintPanel({
  side, workCode, query, requestIdentity, capability,
}: {
  readonly side: "left" | "right";
  readonly workCode: string | null;
  readonly query: FingerprintPassageQuery | null;
  readonly requestIdentity: string;
  readonly capability?: PassageFingerprintCapability;
}) {
  const [open, setOpen] = useState(false);
  const control = useRef<HTMLButtonElement>(null);
  const id = useId();
  const requestKey = JSON.stringify([requestIdentity, query]);
  return (
    <div className="passage-fingerprint">
      <button ref={control} type="button" aria-label={`${side} Fingerprint analysis`}
        aria-expanded={open} aria-controls={id} onClick={() => setOpen((value) => !value)}>
        Fingerprint analysis
      </button>
      {open && (
        <section id={id} className="passage-fingerprint-panel" aria-label={`${side} Fingerprint analysis panel`}>
          <div className="passage-fingerprint-heading">
            <h3>Fingerprint analysis</h3>
            <button type="button" aria-label={`Close ${side} Fingerprint analysis`}
              onClick={() => { setOpen(false); control.current?.focus(); }}>Close</button>
          </div>
          <p>{workCode ?? "No Work selected"}{query && <> · Requested:{" "}
            {query.passage.bookCode}.{query.passage.startChapter}.{query.passage.startVerse}-
            {query.passage.bookCode}.{query.passage.endChapter}.{query.passage.endVerse}</>}</p>
          {!capability ? <p role="status">Fingerprint capability unavailable.</p> :
            !query ? <p role="status">Select a Verse or wait for a loaded chapter with actual verse boundaries.</p> :
            <PassageFingerprintResult key={requestKey} capability={capability} query={query} />}
        </section>
      )}
    </div>
  );
}
