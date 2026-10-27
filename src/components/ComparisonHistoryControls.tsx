import { useState } from "react";
import type { HistoryTimelineState } from "../core/comparison-history/HistoryTypes.js";

export function ComparisonHistoryControls({
  timeline,
  labels,
  replaying,
  disabled,
  onBack,
  onForward,
  onSelect,
}: {
  readonly timeline: HistoryTimelineState;
  readonly labels: readonly string[];
  readonly replaying: boolean;
  readonly disabled: boolean;
  readonly onBack: () => void;
  readonly onForward: () => void;
  readonly onSelect: (index: number) => void;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="comparison-history-controls" aria-busy={replaying}>
      <button
        type="button"
        aria-label="Back in comparison history"
        disabled={!timeline.canGoBack() || disabled}
        onClick={onBack}
      >
        Back
      </button>
      <button
        type="button"
        aria-label="Forward in comparison history"
        disabled={!timeline.canGoForward() || disabled}
        onClick={onForward}
      >
        Forward
      </button>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="comparison-history-list"
        onClick={() => setOpen((current) => !current)}
      >
        History
      </button>
      {open && (
        <div
          id="comparison-history-list"
          className="comparison-history-list"
          role="group"
          aria-label="Comparison history entries"
        >
          <ol>
            {timeline.entries.map((entry, index) => (
              <li key={`${entry.sequence}-${entry.id}`}>
                <button
                  type="button"
                  aria-current={index === timeline.cursor ? "true" : undefined}
                  aria-label={`History entry ${index + 1}: ${labels[index]}${index === timeline.cursor ? ", current" : ""}`}
                  disabled={disabled}
                  onClick={() => {
                    onSelect(index);
                    setOpen(false);
                  }}
                >
                  <span>{labels[index]}</span>
                  {index === timeline.cursor && (
                    <span className="history-current-label">Current</span>
                  )}
                </button>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
