import { useState } from "react";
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

  if (candidates.length === 0) {
    return null;
  }

  return (
    <section className="candidate-bar" aria-label="Candidate chapter panel">
      <h3 className="candidate-bar-heading">Candidate chapter panel</h3>
      <div className="candidate-custom-form">
        <div className="candidate-custom-label">
          <label htmlFor="custom-candidate-formula">自定义公式</label>
          <button
            type="button"
            className="candidate-custom-help"
            aria-label="格式帮助"
            aria-describedby="custom-candidate-help"
            aria-expanded={helpVisible}
            onMouseEnter={() => setHelpVisible(true)}
            onMouseLeave={() => setHelpVisible(false)}
            onFocus={() => setHelpVisible(true)}
            onBlur={() => setHelpVisible(false)}
          >
            ?
            <span
              id="custom-candidate-help"
              className="candidate-custom-help-popover"
              role="tooltip"
              hidden={!helpVisible}
            >
              n 是基准绝对章号。支持 n、n±整数、整数±n 或 ±整数（如 +10）；结果在 1–1189 章内循环，最多添加 6 条自定义路线。
            </span>
          </button>
        </div>
        <div className="candidate-custom-controls">
          <input
            id="custom-candidate-formula"
            value={customInput}
            placeholder="+10"
            disabled={loading || disabled}
            aria-describedby={customError === null
              ? "custom-candidate-help"
              : "custom-candidate-help custom-candidate-feedback"}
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
  );
}
