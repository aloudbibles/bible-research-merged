import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CandidateLabel } from "./candidateChapterPanelModel.js";
import { useInterfaceLanguage } from "../i18n/InterfaceLanguageProvider.js";

export interface CandidateChapterBarItem {
  readonly identity: CandidateLabel;
  readonly label: CandidateLabel;
  readonly bookTitle: string;
  readonly chapterNumber: number;
  readonly targetAbsoluteChapter: number;
  readonly requestedVerseNumber: number | null;
  readonly selected: boolean;
  readonly shown: boolean;
  readonly custom?: boolean;
  readonly deletable?: boolean;
}

interface CandidateChapterBarProps {
  readonly candidates: readonly CandidateChapterBarItem[];
  readonly activeCandidateIdentity: CandidateLabel | null;
  readonly loading?: boolean;
  readonly disabled?: boolean;
  readonly storageError?: string | null;
  readonly onSelect: (identity: CandidateLabel) => void;
  readonly onAddCustom: (input: string) => string | null;
  readonly onDeleteCustom: (identity: CandidateLabel) => void;
}

export function CandidateChapterBar({
  candidates,
  activeCandidateIdentity,
  loading = false,
  disabled = false,
  storageError = null,
  onSelect,
  onAddCustom,
  onDeleteCustom,
}: CandidateChapterBarProps) {
  const { t } = useInterfaceLanguage();
  const [customInput, setCustomInput] = useState("");
  const [customError, setCustomError] = useState<string | null>(null);
  const [helpVisible, setHelpVisible] = useState(false);
  const helpButtonRef = useRef<HTMLButtonElement>(null);
  const helpPopoverRef = useRef<HTMLDivElement>(null);
  const [helpPosition, setHelpPosition] = useState({ top: 0, left: 12 });

  useLayoutEffect(() => {
    if (!helpVisible) return;

    const positionPopover = () => {
      const button = helpButtonRef.current;
      const popover = helpPopoverRef.current;
      if (!button || !popover) return;

      const buttonRect = button.getBoundingClientRect();
      const popoverWidth = Math.min(400, window.innerWidth - 24);
      const popoverHeight = popover.offsetHeight;
      const viewportMargin = 12;
      const left = Math.max(
        viewportMargin,
        Math.min(
          buttonRect.left,
          window.innerWidth - popoverWidth - viewportMargin,
        ),
      );
      const belowTop = buttonRect.bottom + 8;
      const aboveTop = buttonRect.top - popoverHeight - 8;
      const top = belowTop + popoverHeight <= window.innerHeight - viewportMargin
        ? belowTop
        : Math.max(viewportMargin, aboveTop);

      setHelpPosition({ top, left });
    };

    positionPopover();
    window.addEventListener("resize", positionPopover);
    window.addEventListener("scroll", positionPopover, true);
    return () => {
      window.removeEventListener("resize", positionPopover);
      window.removeEventListener("scroll", positionPopover, true);
    };
  }, [helpVisible]);

  useLayoutEffect(() => {
    if (!helpVisible) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (
        helpButtonRef.current?.contains(target) ||
        helpPopoverRef.current?.contains(target)
      ) {
        return;
      }
      setHelpVisible(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setHelpVisible(false);
        helpButtonRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [helpVisible]);

  if (candidates.length === 0) {
    return null;
  }

  return (
    <>
      <section className="candidate-bar" aria-label={t("candidate.title")}>
      <h3 className="candidate-bar-heading">{t("candidate.title")}</h3>
      <div className="candidate-custom-form">
        <div className="candidate-custom-label">
          <label htmlFor="custom-candidate-formula">{t("candidate.customFormula")}</label>
          <button
            ref={helpButtonRef}
            type="button"
            className="candidate-custom-help"
            aria-label={t("candidate.formatHelp")}
            aria-haspopup="dialog"
            aria-controls="custom-candidate-help"
            aria-expanded={helpVisible}
            onClick={() => setHelpVisible((visible) => !visible)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setHelpVisible((visible) => !visible);
              }
            }}
          >
            ?
          </button>
        </div>
        <div className="candidate-custom-controls">
          <input
            id="custom-candidate-formula"
            value={customInput}
            placeholder="+10"
            disabled={loading || disabled}
            aria-describedby={customError === null
              ? helpVisible ? "custom-candidate-help" : undefined
              : helpVisible
                ? "custom-candidate-help custom-candidate-feedback"
                : "custom-candidate-feedback"}
            aria-invalid={customError !== null}
            onChange={(event) => {
              setCustomInput(event.target.value);
              setCustomError(null);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                const error = onAddCustom(customInput);
                setCustomError(error);
                if (error === null) setCustomInput("");
              }
            }}
          />
          <button
            type="button"
            className="candidate-custom-add"
            disabled={loading || disabled || customInput.trim().length === 0}
            onClick={() => {
              const error = onAddCustom(customInput);
              setCustomError(error);
              if (error === null) setCustomInput("");
            }}
          >
            {t("candidate.addRoute")}
          </button>
        </div>
        <div className="candidate-list" role="group" aria-label={t("candidate.listAria")}>
          {candidates.map((candidate) => {
            const identity = candidate.identity ?? candidate.label;
            const canDelete = candidate.custom && candidate.deletable;
            const selected =
              identity === activeCandidateIdentity &&
              candidate.selected;
            const verseText =
              candidate.requestedVerseNumber === null
                ? null
                : t("candidate.verseShort", { verse: candidate.requestedVerseNumber });
            const displayLabel = candidate.label === "原位"
              ? t("candidate.inPlace")
              : candidate.label;
            const accessibleName =
              `${displayLabel}: ${t("candidate.absolute")} ${candidate.targetAbsoluteChapter}, ` +
              `${candidate.bookTitle} ${candidate.chapterNumber}` +
              (candidate.requestedVerseNumber === null
                ? `, ${t("candidate.verseNotRequested")}`
                : `, ${t("candidate.verseRequested", { verse: candidate.requestedVerseNumber })}`) +
              (candidate.shown ? `, ${t("candidate.inTarget")}` : "");

            return (
              <div
                key={identity}
                className={canDelete ? "candidate-item deletable" : "candidate-item"}
              >
                <button
                  type="button"
                  className={[
                    "candidate-row",
                    candidate.custom ? "custom" : "",
                    selected ? "selected" : "",
                    candidate.shown ? "shown" : "",
                    identity === "原位" ? "in-place" : "",
                  ].filter(Boolean).join(" ")}
                  aria-label={
                    candidate.custom
                      ? t("candidate.customFormulaAria", { details: accessibleName })
                      : accessibleName
                  }
                  aria-pressed={selected}
                  aria-current={selected ? "true" : undefined}
                  disabled={loading || disabled}
                  onClick={() => onSelect(identity)}
                >
                  {candidate.custom && <small className="candidate-custom-badge">{t("candidate.customBadge")}</small>}
                  <strong>{displayLabel}</strong>
                  <span>{candidate.bookTitle} {candidate.chapterNumber}</span>
                  <small>
                    Abs. {candidate.targetAbsoluteChapter}
                    {verseText ? ` · ${verseText}` : ""}
                  </small>
                  {candidate.shown && (
                    <small className="candidate-shown">{t("candidate.shown")}</small>
                  )}
                </button>
                {canDelete && (
                  <button
                    type="button"
                    className="candidate-custom-delete"
                    aria-label={t("candidate.deleteCustomAria", { formula: candidate.label })}
                    disabled={loading || disabled}
                    onClick={() => onDeleteCustom(identity)}
                  >
                    <span aria-hidden="true">×</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <p id="custom-candidate-feedback" className="candidate-custom-error" role="status">
          {customError}
        </p>
        {storageError && (
          <p className="candidate-custom-error" role="status">
            {storageError}
          </p>
        )}
      </div>
      {candidates.some((candidate) => candidate.custom) && (
        <details className="candidate-history-help">
          <summary>{t("candidate.historySummary")}</summary>
          <p className="candidate-history-note">
            {t("candidate.historyNote")}
          </p>
        </details>
      )}
      </section>
      {helpVisible && createPortal(
        <div
          ref={helpPopoverRef}
          id="custom-candidate-help"
          className="candidate-custom-help-popover"
          role="dialog"
          aria-modal="false"
          aria-labelledby="custom-candidate-help-title"
          style={{
            top: helpPosition.top,
            left: helpPosition.left,
          }}
        >
          <h4 id="custom-candidate-help-title">
            {t("candidate.helpTitle")}
          </h4>
          <p>
            {t("candidate.helpText")}
          </p>
        </div>,
        document.body,
      )}
    </>
  );
}
