import type {
  FingerprintOverlayPassage,
  OverlayMode,
} from "./fingerprintOverlayModel.js";

export function FingerprintOverlayModeControls({
  side, mode, onModeChange,
}: {
  readonly side: "left" | "right";
  readonly mode: OverlayMode;
  readonly onModeChange: (mode: OverlayMode) => void;
}) {
  return (
    <fieldset className="passage-structure-controls">
      <legend>结构</legend>
      <div className="fp-modes">
        {(["OFF", "SUBTLE", "FOCUS"] as const).map((value) => (
          <label key={value}>
            <input
              type="radio"
              name={`fp-mode-${side}`}
              aria-label={`${side} overlay ${value}`}
              checked={mode === value}
              onChange={() => onModeChange(value)}
            />
            {value === "OFF" ? "关" : value === "SUBTLE" ? "轻量" : "聚焦"}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function FingerprintOverlayPanel({
  side, passage, mode, selectedStepId, provenance,
}: {
  readonly side: "left" | "right";
  readonly passage: FingerprintOverlayPassage | undefined;
  readonly mode: OverlayMode;
  readonly selectedStepId: string | null;
  readonly provenance: string;
}) {
  const step = mode === "OFF" ? undefined :
    passage?.steps.find((item) => item.stepId === selectedStepId);
  if (mode === "OFF") return null;

  return (
    <section className="fp-panel" aria-label={`${side} Fingerprint preview`}>
      {passage && (
        <div role="status" aria-live="polite">
          {step ? (
            <>
              <strong>{step.label} · {step.sourceRange}</strong>
              <p>{step.sourceSummary}</p>
            </>
          ) : (
            <p>Select a verse to inspect its Step. Color is temporary presentation identity.</p>
          )}
        </div>
      )}
      <details className="fp-preview-help">
        <summary>结构说明</summary>
        <p className="fp-provenance">{provenance}</p>
        <p>Preview is available for CUVS Luke 15 and 1 Samuel 24.</p>
        <p>
          Navigate to CUVS Luke 15 or 1 Samuel 24. These are independent visual fixtures, not a parallel pair.
        </p>
      </details>
    </section>
  );
}
