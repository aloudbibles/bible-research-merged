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
}

interface CandidateChapterBarProps {
  readonly candidates: readonly CandidateChapterBarItem[];
  readonly activeCandidateIdentity: CandidateLabel | null;
  readonly loading?: boolean;
  readonly disabled?: boolean;
  readonly onSelect: (identity: CandidateLabel) => void;
}

export function CandidateChapterBar({
  candidates,
  activeCandidateIdentity,
  loading = false,
  disabled = false,
  onSelect,
}: CandidateChapterBarProps) {
  if (candidates.length === 0) {
    return null;
  }

  return (
    <section className="candidate-bar" aria-label="Candidate chapter panel">
      <h3 className="candidate-bar-heading">Candidate chapter panel</h3>
      <div className="candidate-list" role="group" aria-label="Chapter candidates">
        {candidates.map((candidate) => {
          const selected =
            candidate.identity === activeCandidateIdentity &&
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
            <button
              key={candidate.identity}
              type="button"
              className={[
                "candidate-row",
                selected ? "selected" : "",
                candidate.shown ? "shown" : "",
                candidate.identity === "原位" ? "in-place" : "",
              ].filter(Boolean).join(" ")}
              aria-label={accessibleName}
              aria-pressed={selected}
              aria-current={selected ? "true" : undefined}
              disabled={loading || disabled}
              onClick={() => onSelect(candidate.identity)}
            >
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
          );
        })}
      </div>
    </section>
  );
}
