import { useState } from "react";
import type { HistoryTimelineState } from "../core/comparison-history/HistoryTypes.js";
import { useInterfaceLanguage } from "../i18n/InterfaceLanguageProvider.js";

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
  const { t } = useInterfaceLanguage();

  return (
    <div className="comparison-history-controls" aria-busy={replaying}>
      <button
        type="button"
        aria-label={t("history.backAria")}
        disabled={!timeline.canGoBack() || disabled}
        onClick={onBack}
      >
        {t("toolbar.back")}
      </button>
      <button
        type="button"
        aria-label={t("history.forwardAria")}
        disabled={!timeline.canGoForward() || disabled}
        onClick={onForward}
      >
        {t("toolbar.forward")}
      </button>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="comparison-history-list"
        onClick={() => setOpen((current) => !current)}
      >
        {t("toolbar.history")}
      </button>
      {open && (
        <div
          id="comparison-history-list"
          className="comparison-history-list"
          role="group"
          aria-label={t("history.entriesAria")}
        >
          <ol>
            {timeline.entries.map((entry, index) => (
              <li key={`${entry.sequence}-${entry.id}`}>
                <button
                  type="button"
                  aria-current={index === timeline.cursor ? "true" : undefined}
                  aria-label={`${t("history.entryAria")} ${index + 1}: ${labels[index]}${index === timeline.cursor ? `, ${t("history.current").toLowerCase()}` : ""}`}
                  disabled={disabled}
                  onClick={() => {
                    onSelect(index);
                    setOpen(false);
                  }}
                >
                  <span>{labels[index]}</span>
                  {index === timeline.cursor && (
                    <span className="history-current-label">{t("history.current")}</span>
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
