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

  if (candidates.length === 0) {
    return null;
  }

  return (
    <section className="candidate-bar" aria-label="Candidate chapter panel">
      <div className="candidate-bar-header">
        <h3 className="candidate-bar-heading">Candidate chapter panel</h3>
        <p className="candidate-wrap-note" title="实际章节 = ((公式原始结果 - 1) mod 1189 + 1189) mod 1189 + 1">
          公式结果按 1–1189 章闭环计算。
        </p>
      </div>
      <div className="candidate-custom-form">
        <label htmlFor="custom-candidate-formula">自定义公式</label>
        <div className="candidate-custom-controls">
          <input
            id="custom-candidate-formula"
            value={customInput}
            placeholder="+644"
            disabled={loading || disabled}
            aria-describedby="custom-candidate-feedback"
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
        <p
          id="custom-candidate-feedback"
          className={customError ? "candidate-custom-error" : "candidate-custom-hint"}
          role="status"
        >
          {customError ?? "支持 n、n±整数、整数±n；最多 6 条自定义路线。"}
        </p>
        {storageError && (
          <p className="candidate-custom-error" role="status">
            {storageError}
          </p>
        )}
      </div>
      <div className="candidate-list" role="group" aria-label="Chapter candidates">
        {candidates.map((candidate) => {
          const identity = candidate.identity ?? candidate.label;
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
              className={[
                "candidate-item",
                candidate.custom ? "custom" : "",
              ].filter(Boolean).join(" ")}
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
              {candidate.custom && (
                <button
                  type="button"
                  className="candidate-custom-delete"
                  aria-label={`删除自定义公式 ${candidate.label}`}
                  disabled={loading || disabled}
                  onClick={() => onDeleteCustom(identity)}
                >
                  删除
                </button>
              )}
            </div>
          );
        })}
      </div>
      {candidates.some((candidate) => candidate.custom) && (
        <p className="candidate-history-note" role="status">
          自定义公式由本地存储恢复；Back/Forward 不恢复选中关系，也不会写入 History schema。
        </p>
      )}
    </section>
  );
}
