import { useEffect, useRef, useState } from "react";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import { ReviewedThemeChainChapterDetail } from "./ReviewedThemeChainChapterDetail.js";
import { ReviewedThemeChainOverview as ReviewedThemeChainOverviewView } from "./ReviewedThemeChainOverview.js";
import { ReviewedThemeChainStatusFilter } from "./ReviewedThemeChainStatusFilter.js";
import {
  defaultMemberProjection,
  swapMemberProjection,
  type ReviewedThemeStatusFilter,
} from "./reviewedThemeChainPresentation.js";

type LoadState =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "loaded"; readonly overview: ReviewedThemeChainOverview }
  | { readonly status: "empty" }
  | { readonly status: "error"; readonly message: string };

export function ReviewedThemeChainPanel({
  reader,
  onClose,
}: {
  readonly reader: ReviewedThemeChainReader;
  readonly onClose: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [load, setLoad] = useState<LoadState>({ status: "idle" });
  const [attempt, setAttempt] = useState(0);
  const [selectedSequenceNo, setSelectedSequenceNo] = useState(1);
  const [detail, setDetail] = useState<ReviewedChapterThemeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReviewedThemeStatusFilter>("ALL");
  const [projection, setProjection] = useState<readonly [string, string] | null>(null);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    let disposed = false;
    setLoad({ status: "loading" });
    setDetail(null);
    void reader.listDatasets()
      .then(async (datasets) => {
        if (disposed) return;
        const dataset = datasets[0];
        if (!dataset) {
          if (!disposed) setLoad({ status: "empty" });
          return;
        }
        const overview = await reader.loadOverview(dataset.datasetId);
        if (disposed) return;
        if (!overview) {
          setLoad({ status: "empty" });
          return;
        }
        if (overview.chapters.length === 0) {
          setLoad({ status: "empty" });
          return;
        }
        setProjection(defaultMemberProjection(overview.members));
        setLoad({ status: "loaded", overview });
      })
      .catch((error: unknown) => {
        if (!disposed) {
          setLoad({
            status: "error",
            message: error instanceof Error ? error.message : "主题链数据无法加载。",
          });
        }
      });
    return () => { disposed = true; };
  }, [reader, attempt]);

  useEffect(() => {
    if (load.status !== "loaded") return;
    let disposed = false;
    setDetailLoading(true);
    setDetailError(null);
    const datasetId = load.overview.dataset.datasetId;
    void reader.loadChapter(datasetId, selectedSequenceNo)
      .then((nextDetail) => {
        if (disposed) return;
        if (!nextDetail) {
          setDetailError("当前章数据不可用。");
          setDetail(null);
          return;
        }
        setDetail(nextDetail);
      })
      .catch((error: unknown) => {
        if (!disposed) {
          setDetail(null);
          setDetailError(error instanceof Error ? error.message : "主题链章详情无法加载。");
        }
      })
      .finally(() => {
        if (!disposed) setDetailLoading(false);
      });
    return () => { disposed = true; };
  }, [load, reader, selectedSequenceNo]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  const datasetTitle = load.status === "loaded" ? load.overview.dataset.title : "";
  const revision = load.status === "loaded" ? load.overview.dataset.currentRevision : null;
  const members = load.status === "loaded" ? load.overview.members : [];

  return (
    <section
      ref={panelRef}
      className="theme-chain-panel"
      role="dialog"
      aria-modal="true"
      aria-labelledby="theme-chain-heading"
    >
      <header className="theme-chain-header">
        <div>
          <small>只读公开预览</small>
          <h2 id="theme-chain-heading">{datasetTitle || "Theme Chain"}</h2>
          {revision && (<>
            <p className="theme-chain-revision">
              Revision {revision.revisionNumber} · PUBLISHED
              {revision.revisionId === "revision:mark-2kings-1-16:2" ? " · " + revision.revisionId : ""}
            </p>
            <p className="theme-chain-revision">资料提供：{revision.sourceProvider}</p>
          </>)}
        </div>
        <button ref={closeRef} type="button" aria-label="关闭 Theme Chain" onClick={onClose}>
          关闭
        </button>
      </header>

      {load.status === "loading" && (
        <p className="theme-chain-status-message" role="status">正在加载主题链数据…</p>
      )}
      {load.status === "empty" && (
        <div className="theme-chain-status-message" role="status">
          <p>没有主题链数据。</p>
        </div>
      )}
      {load.status === "error" && (
        <div className="theme-chain-error" role="alert" aria-live="assertive">
          <p>主题链数据无法加载。</p>
          <p>{load.message}</p>
          <button type="button" onClick={() => setAttempt((value) => value + 1)}>
            重试
          </button>
        </div>
      )}
      {load.status === "loaded" && (
        <>
          <div className="theme-chain-toolbar">
            <ReviewedThemeChainStatusFilter
              value={filter}
              onChange={setFilter}
            />
            {projection && (
              <span className="theme-chain-member-pair" aria-live="polite">
                当前投影：
                {members.find((member) => member.memberId === projection[0])?.bookLabel}
                {" ／ "}
                {members.find((member) => member.memberId === projection[1])?.bookLabel}
              </span>
            )}
            {filter !== "ALL" && (
              <button type="button" onClick={() => setFilter("ALL")}>清除筛选</button>
            )}
          </div>
          <div className="theme-chain-content">
            <section className="theme-chain-overview-column" aria-label="章节总览">
              <ReviewedThemeChainOverviewView
                chapters={load.overview.chapters}
                filter={filter}
                selectedSequenceNo={selectedSequenceNo}
                onSelect={setSelectedSequenceNo}
              />
            </section>
            <section className="theme-chain-detail-column" aria-label="章节详情">
              {detailLoading && <p role="status">正在加载章节详情…</p>}
              {detailError && <p className="theme-chain-error" role="alert">{detailError}</p>}
              {!detailLoading && detail && projection && (
                <ReviewedThemeChainChapterDetail
                  detail={detail}
                  members={members}
                  leftMemberId={projection[0]}
                  rightMemberId={projection[1]}
                  onSwap={() => setProjection((current) =>
                    current ? swapMemberProjection(current) : current,
                  )}
                />
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
