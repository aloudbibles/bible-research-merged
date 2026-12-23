import { useEffect, useState } from "react";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeChainOverview,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { statusLabel } from "./reviewedThemeChainPresentation.js";

type LoadState =
  | { readonly status: "loading" }
  | { readonly status: "loaded"; readonly detail: ReviewedChapterThemeDetail }
  | { readonly status: "empty" }
  | { readonly status: "error"; readonly message: string };

export function ReviewedThemeChainSidebar({
  reader,
  overview,
  selectedSequenceNo,
  onSelectedSequenceNoChange,
  onOpenWorkspace,
}: {
  readonly reader: ReviewedThemeChainReader;
  readonly overview: ReviewedThemeChainOverview | null;
  readonly selectedSequenceNo: number | null;
  readonly onSelectedSequenceNoChange: (sequenceNo: number) => void;
  readonly onOpenWorkspace: () => void;
}) {
  const [detailLoad, setDetailLoad] = useState<LoadState>({ status: "empty" });

  useEffect(() => {
    if (!overview || selectedSequenceNo === null) {
      setDetailLoad({ status: "empty" });
      return;
    }
    let disposed = false;
    setDetailLoad({ status: "loading" });
    void reader.loadChapter(overview.dataset.datasetId, selectedSequenceNo)
      .then((detail) => {
        if (disposed) return;
        setDetailLoad(detail
          ? { status: "loaded", detail }
          : { status: "empty" });
      })
      .catch((error: unknown) => {
        if (disposed) return;
        setDetailLoad({
          status: "error",
          message: error instanceof Error ? error.message : "主题链章详情无法加载。",
        });
      });
    return () => { disposed = true; };
  }, [overview, reader, selectedSequenceNo]);

  if (!overview || selectedSequenceNo === null) {
    return (
      <div className="theme-chain-sidebar-content" aria-label="Theme Chain high-level information">
          <h3>Theme Chain</h3>
          <p className="theme-chain-sidebar-empty" role="status">
            当前章节没有已发布的主题链研究
          </p>
      </div>
    );
  }

  const summary = overview.chapters.find((chapter) =>
    chapter.sequenceNo === selectedSequenceNo,
  ) ?? null;
  const detail = detailLoad.status === "loaded" ? detailLoad.detail : null;

  return (
    <div className="theme-chain-sidebar-content" aria-label="Theme Chain high-level information">
        <h3>Theme Chain</h3>
        {summary ? (
          <>
            <section className="theme-chain-sidebar-current" aria-label="Current chapter theme">
              <span className="theme-chain-sidebar-kicker">第 {summary.sequenceNo} 章主题</span>
              <h4>{summary.themeName}</h4>
              <p>{summary.themeShortLabel}</p>
              <div className="theme-chain-sidebar-status">
                <span>研究状态</span>
                <strong>{statusLabel(summary.researchStatus)}</strong>
              </div>
            </section>

            {detailLoad.status === "loading" && (
              <p role="status">正在加载章节详情…</p>
            )}
            {detailLoad.status === "error" && (
              <p className="theme-chain-sidebar-error" role="alert">{detailLoad.message}</p>
            )}
            {detail && (
              <>
                <section aria-label="Chapter step count">
                  <h4>步骤</h4>
                  <strong className="theme-chain-sidebar-step-count">{detail.steps.length}</strong>
                </section>
                <section aria-label="Left and right member overview">
                  <h4>左右成员对应</h4>
                  <div className="theme-chain-sidebar-members">
                    {overview.members.map((member) => {
                      const content = summary.memberContent.find((item) =>
                        item.memberId === member.memberId,
                      );
                      return (
                        <div key={member.memberId}>
                          <strong>{member.bookLabel}</strong>
                          <span>{content ? `第 ${content.chapterNumber} 章` : "当前章"}</span>
                          {content && <p>{content.summary}</p>}
                        </div>
                      );
                    })}
                  </div>
                </section>
              </>
            )}
          </>
        ) : (
          <p className="theme-chain-sidebar-empty" role="status">
            当前章节没有已发布的主题链研究
          </p>
        )}

        <nav className="theme-chain-sidebar-chapters" aria-label="可选择的章主题">
          <h4>章主题</h4>
          {overview.chapters.map((chapter: ReviewedChapterThemeSummary) => (
            <button
              key={chapter.chapterThemeId}
              type="button"
              aria-current={chapter.sequenceNo === selectedSequenceNo ? "true" : undefined}
              onClick={() => onSelectedSequenceNoChange(chapter.sequenceNo)}
            >
              <span>{chapter.sequenceNo}</span>
              <strong>{chapter.themeName}</strong>
            </button>
          ))}
        </nav>
        <button
          className="theme-chain-sidebar-open"
          type="button"
          onClick={onOpenWorkspace}
          aria-controls="theme-chain-workspace"
          aria-expanded={false}
        >
          打开 Theme Chain 详细工作区
        </button>
    </div>
  );
}
