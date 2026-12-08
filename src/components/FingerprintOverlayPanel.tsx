import type {
  FingerprintOverlayPassage,
  OverlayMode,
} from "./fingerprintOverlayModel.js";

export function FingerprintOverlayPanel({
  side, passage, mode, selectedStepId, provenance, onModeChange,
}: {
  readonly side: "left" | "right";
  readonly passage: FingerprintOverlayPassage | undefined;
  readonly mode: OverlayMode;
  readonly selectedStepId: string | null;
  readonly provenance: string;
  readonly onModeChange: (mode: OverlayMode) => void;
}) {
  const step = mode === "OFF" ? undefined :
    passage?.steps.find((item) => item.stepId === selectedStepId);
  return (
    <section className="fp-panel" aria-label={`${side} Fingerprint preview`}>
      <fieldset>
        <legend>结构预览</legend>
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
              {value}
            </label>
          ))}
        </div>
      </fieldset>
      {mode !== "OFF" && (
        <div role="status" aria-live="polite">
          <p className="fp-provenance">{provenance}</p>
          {step ? (
            <>
              <strong>{step.label} · {step.sourceRange}</strong>
              <p>{step.sourceSummary}</p>
            </>
          ) : (
            <p>{passage
              ? "Select a verse to inspect its Step. Color is temporary presentation identity."
              : "Preview is available for CUVS Luke 15 and 1 Samuel 24."}</p>
          )}
        </div>
      )}
      {mode !== "OFF" && !passage && (
        <details className="fp-preview-help">
          <summary>预览范围与说明</summary>
          <p>
            Navigate to CUVS Luke 15 or 1 Samuel 24. These are independent visual fixtures, not a parallel pair.
          </p>
        </details>
      )}
    </section>
  );
}
