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
  initialOverview,
  onDatasetLoaded,
  paneMemberIds,
  selectedSequenceNo: controlledSequenceNo,
  onSelectedSequenceNoChange,
  selectedStepId,
  onStepSelect,
}: {
  readonly reader: ReviewedThemeChainReader;
  readonly initialOverview?: ReviewedThemeChainOverview;
  readonly onDatasetLoaded?: (overview: ReviewedThemeChainOverview) => void;
  readonly paneMemberIds?: {
    readonly left: string | null;
    readonly right: string | null;
  };
  readonly selectedSequenceNo?: number;
  readonly onSelectedSequenceNoChange?: (sequenceNo: number) => void;
  readonly selectedStepId?: string | null;
  readonly onStepSelect?: (
    stepId: string,
    memberAnchors: Record<string, readonly import("../../core/reviewedThemeChain/ReviewedThemeChainTypes.js").ReviewedThemeAnchor[]>,
  ) => void;
}) {
  const [load, setLoad] = useState<LoadState>(
    initialOverview
      ? { status: "loaded", overview: initialOverview }
      : { status: "idle" },
  );
  const [attempt, setAttempt] = useState(0);
  const [localSelectedSequenceNo, setLocalSelectedSequenceNo] = useState(1);
  const selectedSequenceNo = controlledSequenceNo ?? localSelectedSequenceNo;
  const setSelectedSequenceNo = (sequenceNo: number) => {
    if (controlledSequenceNo === undefined) setLocalSelectedSequenceNo(sequenceNo);
    onSelectedSequenceNoChange?.(sequenceNo);
  };
  const [detail, setDetail] = useState<ReviewedChapterThemeDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [filter, setFilter] = useState<ReviewedThemeStatusFilter>("ALL");
  const onDatasetLoadedRef = useRef(onDatasetLoaded);
  onDatasetLoadedRef.current = onDatasetLoaded;

  useEffect(() => {
    if (initialOverview) {
      setLoad({ status: "loaded", overview: initialOverview });
      onDatasetLoadedRef.current?.(initialOverview);
      return;
    }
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
        setLoad({ status: "loaded", overview });
        onDatasetLoadedRef.current?.(overview);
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

  const members = load.status === "loaded" ? load.overview.members : [];
  const projection =
    load.status === "loaded"
      ? (() => {
            const fallback = defaultMemberProjection(members);
            const leftCandidate =
              paneMemberIds?.left ??
              paneMemberIds?.right ??
              fallback?.[0] ??
              null;
            const rightCandidate =
              paneMemberIds?.right ??
              paneMemberIds?.left ??
              fallback?.[1] ??
              null;
            const leftMemberId =
              leftCandidate && members.some((member) => member.memberId === leftCandidate)
                ? leftCandidate
                : fallback?.[0] ?? null;
            const rightMemberId =
              rightCandidate && rightCandidate !== leftMemberId &&
              members.some((member) => member.memberId === rightCandidate)
                ? rightCandidate
                : fallback?.find((memberId) => memberId !== leftMemberId) ??
                  null;
          return leftMemberId && rightMemberId
            ? ([leftMemberId, rightMemberId] as const)
            : null;
        })()
      : null;

  return (
    <section
      className="theme-chain-panel"
      aria-label="Reviewed Theme Chain workspace"
      id="theme-chain-workspace"
    >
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
                  selectedStepId={selectedStepId}
                  onStepSelect={onStepSelect}
                />
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
