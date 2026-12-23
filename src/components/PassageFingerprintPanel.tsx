import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import type {
  PassageFingerprintReadModel,
  PassageFingerprintResolution,
  PassageFingerprintStep,
} from "../application/fingerprint/getFingerprintsForPassage.js";
import {
  FingerprintPersistenceError,
  type FingerprintPassageQuery,
} from "../core/fingerprint/FingerprintPersistence.js";
import {
  fingerprintStructureKey,
  projectPassageFingerprintStructure,
  type PassageFingerprintStructureStep,
} from "../application/fingerprint/projectPassageFingerprintStructure.js";
import type { ProjectedPassageFingerprintReadModel } from "../application/fingerprint/crossWorkFingerprintProjection.js";
import type {
  KjvToJndProjectedFingerprintStep,
  KjvToJndProjectedPassageFingerprintReadModel,
} from "../application/fingerprint/kjvToJndFingerprintProjection.js";
import { CANONICAL_BOOKS } from "../core/scripture/standardBookStructure.js";

type AnyPassageFingerprintReadModel =
  | PassageFingerprintReadModel
  | ProjectedPassageFingerprintReadModel
  | KjvToJndProjectedPassageFingerprintReadModel;

type AnyProjectedPassageFingerprintReadModel =
  | ProjectedPassageFingerprintReadModel
  | KjvToJndProjectedPassageFingerprintReadModel;

export interface PassageFingerprintCapability {
  getForPassage(
    input: FingerprintPassageQuery, availableTargetVerses?: readonly number[],
  ): Promise<AnyPassageFingerprintReadModel>;
}

function hasProjection(
  model: AnyPassageFingerprintReadModel,
): model is AnyProjectedPassageFingerprintReadModel {
  return "projection" in model && model.projection !== undefined;
}

type ReadState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly model: AnyPassageFingerprintReadModel;
      readonly steps: readonly PassageFingerprintStructureStep[]; readonly structureError: string | null;
      readonly capability: PassageFingerprintCapability; readonly requestKey: string }
  | { readonly status: "failed"; readonly message: string; readonly invalid: boolean;
      readonly capability: PassageFingerprintCapability; readonly requestKey: string };

export interface PassageFingerprintPresentation {
  readonly open: boolean;
  readonly structureVisible: boolean;
  readonly workCode: string | null;
  readonly steps: readonly PassageFingerprintStructureStep[];
  readonly model: AnyPassageFingerprintReadModel | null;
  readonly activeKey: string | null;
  readonly focusedKey: string | null;
  focusStep(key: string | null): void;
  hoverStep(key: string | null): void;
  selectStep(key: string): void;
}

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

function Step({ step, stepKey, presentation, projectedStep }: {
  readonly step: PassageFingerprintStep;
  readonly stepKey: string;
  readonly presentation: PassageFingerprintPresentation;
  readonly projectedStep?: KjvToJndProjectedFingerprintStep;
}) {
  const unresolved = step.resolutions.filter((resolution) =>
    "resolutionOutcome" in resolution && resolution.resolutionOutcome === "UNRESOLVED_OBSERVATION",
  ).length;
  return (
    <details open={presentation.activeKey === stepKey} className={[
      "passage-fingerprint-step",
      presentation.activeKey === stepKey ? "structure-active" : "",
      presentation.focusedKey === stepKey ? "structure-focused" : "",
    ].filter(Boolean).join(" ")}>
      <summary aria-current={presentation.activeKey === stepKey ? "step" : undefined}
        onFocus={() => presentation.focusStep(stepKey)} onBlur={() => presentation.focusStep(null)}
        onMouseEnter={() => presentation.hoverStep(stepKey)} onMouseLeave={() => presentation.hoverStep(null)}
        onClick={() => presentation.selectStep(stepKey)}>
        <strong>Step {step.stepOrder} · {step.stepLabel}</strong>
        <span>Source range: {step.sourceRange}</span>
        <span>{step.sourceSummary}</span>
      </summary>
      {projectedStep?.excludedTargetVerses.length ? (() => {
        const book = CANONICAL_BOOKS.find((item) =>
          item.osisId === projectedStep.targetChapter.bookCode);
        if (!book) return null;
        const formatRange = (range: { readonly startVerse: number; readonly endVerse: number }) =>
          `${book.title} ${projectedStep.targetChapter.chapterNumber}:${range.startVerse}${
            range.endVerse === range.startVerse ? "" : `-${range.endVerse}`}`;
        return (
          <div className="fingerprint-projection-details">
            <p>Original KJV source range: {projectedStep.sourceAttribution.sourceRange}</p>
            <p>Displayed JND fragments: {projectedStep.visibleTargetFragments
              .map((fragment) => `JND ${formatRange(fragment)}`).join("; ")}</p>
            <p>Projection remains display-only; this is the original KJV Step.</p>
          </div>
        );
      })() : null}
      <dl>
        <dt>Actor observation</dt><dd>{step.actorObservation}</dd>
        <dt>Action observation</dt><dd>{step.actionObservation}</dd>
        <dt>Target observation</dt><dd>{step.targetObservation}</dd>
        <dt>Resulting-state observation</dt><dd>{step.resultingStateObservation}</dd>
        <dt>Relation/order observation</dt><dd>{step.relationOrderObservation}</dd>
        {step.uncertainty !== null && <><dt>Uncertainty</dt><dd>{step.uncertainty}</dd></>}
      </dl>
      <details className="fingerprint-technical">
        <summary>Stored Resolution outcomes · {step.resolutions.length} Resolutions · {unresolved} unresolved fields</summary>
        <ul>{step.resolutions.map((resolution) =>
          <Resolution key={resolution.resolutionId} resolution={resolution} />,
        )}</ul>
      </details>
    </details>
  );
}

function PassageFingerprintResult({ model, presentation }: {
  readonly model: AnyPassageFingerprintReadModel;
  readonly presentation: PassageFingerprintPresentation;
}) {
  if (model.fingerprints.length === 0) return (
    <p role="status">No Fingerprint available for this Work and passage.</p>
  );
  const projectedSteps = "projection" in model &&
    "scriptureWorkCode" in model.projection ? model.projection.steps : [];
  return (
    <>
      <p>Step colors indicate position and interaction only, not meaning or cross-passage correspondence.</p>
      {model.fingerprints.map((fingerprint, index) => (
        <article key={fingerprint.artifactId}>
          <h4>{fingerprint.passage.canonicalLabel}</h4>
          {fingerprint.revisions.map((revision) => (
            <section key={revision.revisionId} aria-label={`Artifact ${index + 1} Revision ${revision.revisionNumber}`}>
              {revision.steps.map((step) => {
                const stepKey = fingerprintStructureKey(
                  fingerprint.artifactId, revision.revisionId, step.stepId,
                );
                const projectedStep = projectedSteps.find((item) =>
                  item.key === stepKey && item.sourceAttribution.artifactId === fingerprint.artifactId &&
                  item.sourceAttribution.revisionId === revision.revisionId &&
                  item.sourceAttribution.stepId === step.stepId);
                return <Step key={step.stepId} step={step} stepKey={stepKey}
                  presentation={presentation} projectedStep={projectedStep} />;
              })}
              <details className="fingerprint-technical">
                <summary>Artifact {index + 1} · Revision {revision.revisionNumber} technical details</summary>
                <h4>Revision {revision.revisionNumber}</h4>
                <p>{revision.methodCode} · {revision.generatorIdentity} · {revision.steps.length} Steps ·{" "}
                  {revision.steps.reduce((total, step) => total + step.resolutions.length, 0)} Resolutions</p>
                <p>Unresolved fields (UNRESOLVED_OBSERVATION) are stored outcomes, not application errors.</p>
              </details>
            </section>
          ))}
        </article>
      ))}
    </>
  );
}

export function PassageFingerprintPanel({
  side, workCode, query, targetVerseNumbers, requestIdentity, capability, presentationControls, children,
}: {
  readonly side: "left" | "right";
  readonly workCode: string | null;
  readonly query: FingerprintPassageQuery | null;
  readonly targetVerseNumbers?: readonly number[];
  readonly requestIdentity: string;
  readonly capability?: PassageFingerprintCapability;
  readonly presentationControls?: {
    readonly structureEnabled: boolean;
    readonly analysisEnabled: boolean;
    readonly openAnalysis: () => void;
    readonly closeAnalysis: () => void;
    readonly focusAnalysisControl: () => void;
  };
  readonly children?: (presentation: PassageFingerprintPresentation) => ReactNode;
}) {
  const [localOpen, setLocalOpen] = useState(false);
  const [localStructurePreference, setLocalStructurePreference] = useState(true);
  const open = presentationControls?.analysisEnabled ?? localOpen;
  const structurePreference = presentationControls?.structureEnabled ?? localStructurePreference;
  const control = useRef<HTMLButtonElement>(null);
  const id = useId();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ReadState>({ status: "loading" });
  const [interaction, setInteraction] = useState<{
    state: ReadState; activeKey: string | null; focusedKey: string | null; hoveredKey: string | null;
  } | null>(null);
  useEffect(() => {
    if (!open || !structurePreference) setInteraction(null);
  }, [open, structurePreference]);
  const requestKey = JSON.stringify([requestIdentity, query, targetVerseNumbers, attempt]);
  useEffect(() => {
    let active = true;
    setState({ status: "loading" });
    setInteraction(null);
    if (capability && query) {
      void (async () => {
        try {
          const model = query.workCode === "KJV" || query.workCode === "JND"
            ? await capability.getForPassage(query, targetVerseNumbers)
            : await capability.getForPassage(query);
          const targetWorkCode = hasProjection(model)
            ? "scriptureWorkCode" in model.projection
              ? model.projection.scriptureWorkCode
              : model.projection.scriptureTargetWorkCode
            : null;
          const validProjectionSource = hasProjection(model) && (
            "scriptureWorkCode" in model.projection
              ? model.workCode === "KJV" &&
                model.projection.fingerprintSourceWorkCode === "KJV" &&
                model.projection.projectionKind === "REVIEWED_DISPLAY_PROJECTION"
              : model.workCode === "CUVS" &&
                model.projection.fingerprintSourceWorkCode === "CUVS"
          );
          if (hasProjection(model)
            ? !validProjectionSource || targetWorkCode !== query.workCode
            : model.workCode !== query.workCode) {
            throw new Error("Fingerprint source does not match the requested Work.");
          }
          let steps: readonly PassageFingerprintStructureStep[] = [];
          let structureError: string | null = null;
          try {
            steps = hasProjection(model) ? model.projection.steps : projectPassageFingerprintStructure(model);
          }
          catch (error) { structureError = error instanceof Error ? error.message : String(error); }
          if (active) setState({ status: "ready", model, steps, structureError, capability, requestKey });
        } catch (error) {
          if (
            (error instanceof FingerprintPersistenceError && error.kind === "superseded") ||
            (error instanceof Error && error.message === "Fingerprint request was superseded.")
          ) return;
          if (active) setState({
            status: "failed", capability, requestKey,
            message: error instanceof Error ? error.message : String(error),
            invalid: error instanceof FingerprintPersistenceError && error.kind === "validation",
          });
        }
      })();
    }
    return () => { active = false; };
    // The serialized key includes the complete query and the existing pane request generation.
  }, [capability, requestKey]);
  const current = state.status !== "loading" &&
    state.capability === capability && state.requestKey === requestKey ? state : null;
  const selection = current && interaction?.state === current ? interaction : null;
  const presentation: PassageFingerprintPresentation = {
    open, workCode,
    structureVisible: structurePreference && current?.status === "ready" && current.steps.length > 0,
    steps: structurePreference && current?.status === "ready" ? current.steps : [],
    model: current?.status === "ready" ? current.model : null,
    activeKey: selection?.activeKey ?? null, focusedKey: selection?.focusedKey ?? selection?.hoveredKey ?? null,
    focusStep(key) {
      if (current?.status === "ready" && current.steps.some((step) => step.key === key)) {
        setInteraction((value) => ({
          state: current, activeKey: value?.state === current ? value.activeKey : null, focusedKey: key,
          hoveredKey: value?.state === current ? value.hoveredKey : null,
        }));
      } else if (key === null) {
        setInteraction((value) => value && ({ ...value, focusedKey: null }));
      }
    },
    hoverStep(key) {
      if (current?.status === "ready") {
        setInteraction((value) => ({
          state: current, activeKey: value?.state === current ? value.activeKey : null,
          focusedKey: value?.state === current ? value.focusedKey : null,
          hoveredKey: current.steps.some((step) => step.key === key) ? key : null,
        }));
      }
    },
    selectStep(key) {
      if (current?.status === "ready" && current.steps.some((step) => step.key === key)) {
        if (presentationControls) presentationControls.openAnalysis();
        else { setLocalStructurePreference(true); setLocalOpen(true); }
        setInteraction((value) => ({
          state: current, activeKey: key, focusedKey: value?.state === current ? value.focusedKey : null,
          hoveredKey: value?.state === current ? value.hoveredKey : null,
        }));
      }
    },
  };
  function closeAnalysis() {
    if (presentationControls) presentationControls.closeAnalysis();
    else setLocalOpen(false);
    setInteraction(null);
    if (presentationControls) presentationControls.focusAnalysisControl();
    else control.current?.focus({ preventScroll: true });
  }
  const readFeedback = current?.status === "failed" ? <div>
    <p className="read-error" role="alert">
      {current.invalid ? "Invalid Fingerprint passage" : "Fingerprint read/initialization failed"}: {current.message}
    </p>
    <button type="button" onClick={() => setAttempt((value) => value + 1)}>Retry Fingerprint analysis</button>
  </div> : current?.status === "ready" && current.structureError ? (
    <p className="read-error" role="alert">
      Fingerprint structure overlay unavailable: {current.structureError}
    </p>
  ) : null;
  return (
    <>
    <div className="passage-fingerprint">
      {!presentationControls && <div className="passage-fingerprint-controls">
      <button type="button" aria-label={`${side} Structure`} aria-pressed={structurePreference}
        onClick={() => {
          setLocalStructurePreference((value) => !value);
          setLocalOpen(false);
          setInteraction(null);
        }}>
        Structure {structurePreference ? "ON" : "OFF"}
      </button>
      <button ref={control} type="button" aria-label={`${side} Fingerprint analysis`}
        aria-expanded={open} aria-controls={id} onClick={() => {
          if (open) closeAnalysis();
          else { setLocalStructurePreference(true); setLocalOpen(true); }
        }}>
        Fingerprint analysis
      </button>
      </div>}
      {!open && structurePreference && readFeedback}
      {open && (
        <section id={id} className="passage-fingerprint-panel" aria-label={`${side} Fingerprint analysis panel`}>
          <div className="passage-fingerprint-heading">
            <h3>Fingerprint analysis</h3>
            <button type="button" aria-label={`Close ${side} Fingerprint analysis`}
              onClick={closeAnalysis}>Close</button>
          </div>
          <p>{workCode ?? "No Work selected"}{query && <> · Requested:{" "}
            {query.passage.bookCode}.{query.passage.startChapter}.{query.passage.startVerse}-
            {query.passage.bookCode}.{query.passage.endChapter}.{query.passage.endVerse}</>}</p>
          {current?.status === "ready" && hasProjection(current.model) && (
            "scriptureWorkCode" in current.model.projection ? (
              <p>Fingerprint source: KJV · Displayed on: JND · Projection: reviewed display-only.
                Analysis below describes the native KJV source, not a native JND Fingerprint.</p>
            ) : (
              <p>Structure source: CUVS Fingerprint · Projected onto KJV by Verse coordinates.
                Analysis below describes the CUVS source, not a native KJV Fingerprint.</p>
            )
          )}
          {current?.status === "ready" && !hasProjection(current.model) && current.model.workCode === "KJV" && (
            <p>Structure source: native KJV Fingerprint.</p>
          )}
          {!capability ? <p role="status">Fingerprint capability unavailable.</p> :
            !query ? <p role="status">Select a Verse or wait for a loaded chapter with actual verse boundaries.</p> :
            !current ? <p role="status">Loading Fingerprint analysis…</p> :
            current.status === "failed" ? readFeedback : <>
              {readFeedback}
              <PassageFingerprintResult key={requestKey} model={current.model} presentation={presentation} />
            </>}
        </section>
      )}
    </div>
    {children?.(presentation)}
    </>
  );
}
