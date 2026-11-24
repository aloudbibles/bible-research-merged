import type { ReviewedChapterThemeSummary } from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ReviewedThemeStatusFilter } from "./reviewedThemeChainPresentation.js";
import { statusLabel } from "./reviewedThemeChainPresentation.js";

export function ReviewedThemeChainOverview({
  chapters,
  filter,
  selectedSequenceNo,
  onSelect,
}: {
  readonly chapters: readonly ReviewedChapterThemeSummary[];
  readonly filter: ReviewedThemeStatusFilter;
  readonly selectedSequenceNo: number;
  readonly onSelect: (sequenceNo: number) => void;
}) {
  const visible = [...chapters]
    .sort((a, b) => a.sequenceNo - b.sequenceNo)
    .filter((chapter) => filter === "ALL" || chapter.researchStatus === filter);

  if (!visible.length) {
    return (
      <div className="theme-chain-empty" role="status">
        <p>当前筛选没有章。</p>
      </div>
    );
  }

  return (
    <ol className="theme-chain-overview" aria-label="主题链章节总览">
      {visible.map((chapter) => (
        <li key={chapter.chapterThemeId}>
          <button
            type="button"
            className={selectedSequenceNo === chapter.sequenceNo ? "theme-chain-chapter selected" : "theme-chain-chapter"}
            aria-current={selectedSequenceNo === chapter.sequenceNo ? "true" : undefined}
            aria-label={`第 ${chapter.sequenceNo} 章：${chapter.themeName}；摘要：${chapter.themeShortLabel}${selectedSequenceNo === chapter.sequenceNo ? "；当前选中" : ""}`}
            title={`${chapter.themeName} - ${chapter.themeShortLabel}`}
            onClick={() => onSelect(chapter.sequenceNo)}
          >
            <span className="theme-chain-sequence">{chapter.sequenceNo}</span>
            <strong className="theme-chain-card-title">{chapter.themeName}</strong>
            <span className="theme-chain-card-summary">{chapter.themeShortLabel}</span>
            <span className={`theme-chain-status status-${chapter.researchStatus}`}>
              {statusLabel(chapter.researchStatus)}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
}
