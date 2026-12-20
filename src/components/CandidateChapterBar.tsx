import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CandidateLabel } from "./candidateChapterPanelModel.js";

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
      <section className="candidate-bar" aria-label="Candidate chapter panel">
      <h3 className="candidate-bar-heading">Candidate chapter panel</h3>
      <div className="candidate-custom-form">
        <div className="candidate-custom-label">
          <label htmlFor="custom-candidate-formula">自定义公式</label>
          <button
            ref={helpButtonRef}
            type="button"
            className="candidate-custom-help"
            aria-label="格式帮助"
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
            添加路线
          </button>
        </div>
        <div className="candidate-list" role="group" aria-label="Chapter candidates">
          {candidates.map((candidate) => {
            const identity = candidate.identity ?? candidate.label;
            const canDelete = candidate.custom && candidate.deletable;
            const selected =
              identity === activeCandidateIdentity &&
              candidate.selected;
            const verseText =
              candidate.requestedVerseNumber === null
                ? null
                : `V${candidate.requestedVerseNumber}`;
            const accessibleName =
              `${candidate.label}: absolute ${candidate.targetAbsoluteChapter}, ` +
              `${candidate.bookTitle} ${candidate.chapterNumber}` +
              (candidate.requestedVerseNumber === null
                ? ", verse not requested"
                : `, verse ${candidate.requestedVerseNumber} requested`) +
              (candidate.shown ? ", currently shown in target pane" : "");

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
                      ? `自定义公式：${accessibleName}`
                      : accessibleName
                  }
                  aria-pressed={selected}
                  aria-current={selected ? "true" : undefined}
                  disabled={loading || disabled}
                  onClick={() => onSelect(identity)}
                >
                  {candidate.custom && <small className="candidate-custom-badge">Custom</small>}
                  <strong>{candidate.label}</strong>
                  <span>{candidate.bookTitle} {candidate.chapterNumber}</span>
                  <small>
                    Abs. {candidate.targetAbsoluteChapter}
                    {verseText ? ` · ${verseText}` : ""}
                  </small>
                  {candidate.shown && (
                    <small className="candidate-shown">Shown in target</small>
                  )}
                </button>
                {canDelete && (
                  <button
                    type="button"
                    className="candidate-custom-delete"
                    aria-label={`删除自定义公式 ${candidate.label}`}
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
          <summary>自定义路线与 History</summary>
          <p className="candidate-history-note">
            自定义公式由本地存储恢复；Back/Forward 不恢复选中关系，也不会写入 History schema。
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
            自定义公式 · 格式帮助
          </h4>
          <p>
            n 是基准绝对章号。支持 n、n±整数、整数±n 或 ±整数（如 +10）；结果在 1–1189 章内循环，最多添加 6 条自定义路线。
          </p>
        </div>,
        document.body,
      )}
    </>
  );
}
