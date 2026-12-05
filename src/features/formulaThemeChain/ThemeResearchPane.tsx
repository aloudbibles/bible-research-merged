import { useEffect, useMemo, useState } from "react";
import type { FormulaChapterPairDetail } from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeReferenceKind,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { RequestedVerseRange } from "../../core/comparison-history/index.js";

export interface FormulaScriptureNavigationRequest {
  readonly left: {
    readonly workCode: string;
    readonly absoluteChapterNumber: number;
    readonly requestedVerseRange: RequestedVerseRange | null;
  };
  readonly right: {
    readonly workCode: string;
    readonly absoluteChapterNumber: number;
    readonly requestedVerseRange: RequestedVerseRange | null;
  };
}

export interface ThemeResearchPaneProps {
  readonly pair: FormulaChapterPairDetail;
  readonly reviewedThemeChainReader: ReviewedThemeChainReader;
  readonly onOpenReadingAndComparison: (request: FormulaScriptureNavigationRequest) => void;
}

type OverviewState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly value: ReviewedThemeChainOverview }
  | { readonly status: "empty"; readonly message: string }
  | { readonly status: "error"; readonly message: string };

type ChapterState =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly value: ReviewedChapterThemeDetail }
  | { readonly status: "empty" }
  | { readonly status: "error"; readonly message: string };

function referenceKindLabel(kind: ReviewedThemeReferenceKind): string {
  switch (kind) {
    case "VERSE": return "经节";
    case "VERSE_RANGE": return "经节范围";
    case "MULTI_RANGE": return "多段经节范围";
    case "WHOLE_CHAPTER": return "全章";
    case "NARRATIVE_SCOPE": return "叙事范围";
    case "NONE": return "未登记引用";
    case "UNPARSEABLE": return "来源引用无法解析";
  }
}

function verseRangeFromAnchors(anchors: readonly ReviewedThemeAnchor[]): RequestedVerseRange | null {
  const anchor = anchors.find((item) =>
    item.startVerse !== null && item.endVerse !== null
  );
  if (anchor?.startVerse === null || anchor?.endVerse === null || !anchor) return null;
  return { verseStart: anchor.startVerse, verseEnd: anchor.endVerse };
}

function memberSide(step: ReviewedThemeStep, memberKey: "2kings" | "mark") {
  return step.memberContent.find((member) =>
    member.memberId.endsWith(`:${memberKey}`) ||
    member.memberId.includes(`:${memberKey}:`)
  ) ?? null;
}

export function ThemeResearchPane({
  pair,
  reviewedThemeChainReader,
  onOpenReadingAndComparison,
}: ThemeResearchPaneProps) {
  const [overviewState, setOverviewState] = useState<OverviewState>({ status: "loading" });
  const [chapterState, setChapterState] = useState<ChapterState>({ status: "idle" });
  const [selectedSequenceNo, setSelectedSequenceNo] = useState<number | null>(null);
  const [selectedThemeStepId, setSelectedThemeStepId] = useState<string | null>(null);

  useEffect(() => {
    let disposed = false;
    setOverviewState({ status: "loading" });
    setChapterState({ status: "idle" });
    setSelectedSequenceNo(null);
    setSelectedThemeStepId(null);

    const sourceRevision = pair.evaluation.sourceThemeChainRevisionId;
    if (!sourceRevision) {
      setOverviewState({
        status: "error",
        message: "当前章节对没有登记 Reviewed Theme Chain 来源 Revision。",
      });
      return () => { disposed = true; };
    }

    void reviewedThemeChainReader.listDatasets()
      .then(async (datasets) => {
        if (disposed) return;
        if (datasets.length === 0) {
          setOverviewState({
            status: "empty",
            message: "当前没有可用的 Reviewed Theme Chain 数据集。",
          });
          return;
        }
        const dataset = datasets.find((candidate) =>
          candidate.currentRevision.revisionId === sourceRevision
        );
        if (!dataset) {
          setOverviewState({
            status: "error",
            message: "找不到与当前章节对来源 Revision 匹配的 Reviewed Theme Chain。",
          });
          return;
        }
        try {
          const overview = await reviewedThemeChainReader.loadOverview(dataset.datasetId);
          if (disposed) return;
          if (!overview || overview.chapters.length === 0) {
            setOverviewState({
              status: "empty",
              message: "当前发布 Revision 中没有已登记章节主题。",
            });
            return;
          }
          setOverviewState({ status: "ready", value: overview });
          const minimum = [...overview.chapters].sort(
            (left, right) => left.sequenceNo - right.sequenceNo,
          )[0]!;
          setSelectedSequenceNo(minimum.sequenceNo);
        } catch (error: unknown) {
          if (!disposed) {
            setOverviewState({
              status: "error",
              message: error instanceof Error ? error.message : "章节主题目录读取失败。",
            });
          }
        }
      })
      .catch((error: unknown) => {
        if (!disposed) {
          setOverviewState({
            status: "error",
            message: error instanceof Error ? error.message : "章节主题目录读取失败。",
          });
        }
      });
    return () => { disposed = true; };
  }, [pair.evaluation.id, pair.evaluation.sourceThemeChainRevisionId, reviewedThemeChainReader]);

  useEffect(() => {
    if (overviewState.status !== "ready" || selectedSequenceNo === null) return;
    let disposed = false;
    setChapterState({ status: "loading" });
    setSelectedThemeStepId(null);
    const datasetId = overviewState.value.dataset.datasetId;
    void reviewedThemeChainReader.loadChapter(datasetId, selectedSequenceNo)
      .then((detail) => {
        if (disposed) return;
        if (!detail) {
          setChapterState({ status: "empty" });
          return;
        }
        setChapterState({ status: "ready", value: detail });
        const firstStep = [...detail.steps].sort(
          (left, right) => left.displayOrder - right.displayOrder,
        )[0];
        setSelectedThemeStepId(firstStep?.themeStepId ?? null);
      })
      .catch(() => {
        if (!disposed) setChapterState({
          status: "error",
          message: "章节主题详情读取失败",
        });
      });
    return () => { disposed = true; };
  }, [overviewState, reviewedThemeChainReader, selectedSequenceNo]);

  const orderedThemes = useMemo(
    () => overviewState.status === "ready"
      ? [...overviewState.value.chapters].sort(
        (left, right) => left.sequenceNo - right.sequenceNo,
      )
      : [],
    [overviewState],
  );
  const chapterDetail = chapterState.status === "ready" ? chapterState.value : null;
  const steps = useMemo(
    () => chapterDetail
      ? [...chapterDetail.steps].sort((left, right) => left.displayOrder - right.displayOrder)
      : [],
    [chapterDetail],
  );
  const selectedStep = steps.find((step) => step.themeStepId === selectedThemeStepId) ??
    steps[0] ??
    null;
  const selectedTheme: ReviewedChapterThemeSummary | null =
    orderedThemes.find((theme) => theme.sequenceNo === selectedSequenceNo) ?? null;

  const openReading = () => {
    const leftMember = selectedStep ? memberSide(selectedStep, "2kings") : null;
    const rightMember = selectedStep ? memberSide(selectedStep, "mark") : null;
    onOpenReadingAndComparison({
      left: {
        workCode: pair.evaluation.left.workCode,
        absoluteChapterNumber: pair.evaluation.left.absoluteChapterNumber,
        requestedVerseRange: verseRangeFromAnchors(leftMember?.anchors ?? []),
      },
      right: {
        workCode: pair.evaluation.right.workCode,
        absoluteChapterNumber: pair.evaluation.right.absoluteChapterNumber,
        requestedVerseRange: verseRangeFromAnchors(rightMember?.anchors ?? []),
      },
    });
  };

  return (
    <section className="theme-research-pane" aria-label="共享主题研究">
      {overviewState.status === "loading" && (
        <p role="status" className="theme-relation-research-empty">正在加载章节主题目录…</p>
      )}
      {overviewState.status === "empty" && (
        <p role="status" className="theme-relation-research-empty">{overviewState.message}</p>
      )}
      {overviewState.status === "error" && (
        <p role="alert" className="theme-relation-research-error">{overviewState.message}</p>
      )}
      {overviewState.status === "ready" && (
        <div className="theme-research-pane-grid">
          <section className="theme-relation-research-panel theme-relation-research-overview" aria-label="全部章节主题">
            <h2>全部既有主题链</h2>
            <h3>共享主题链当前主题：{selectedTheme?.themeName ?? "未选择"}</h3>
            <p className="theme-relation-research-helper">
              主题 {orderedThemes.findIndex((theme) => theme.sequenceNo === selectedSequenceNo) + 1} / {orderedThemes.length}
            </p>
            <label>
              主题选择器
              <select
                value={selectedSequenceNo ?? ""}
                onChange={(event) => {
                  setSelectedThemeStepId(null);
                  setSelectedSequenceNo(Number(event.currentTarget.value));
                }}
              >
                {orderedThemes.map((theme) => (
                  <option key={theme.chapterThemeId} value={theme.sequenceNo}>
                    {theme.sequenceNo}. {theme.themeName}
                  </option>
                ))}
              </select>
            </label>
            <ol className="theme-relation-research-theme-list" aria-label="章节主题目录">
              {orderedThemes.map((theme) => (
                <li key={theme.chapterThemeId}>
                  <button
                    type="button"
                    aria-current={selectedSequenceNo === theme.sequenceNo ? "true" : undefined}
                    onClick={() => {
                      setSelectedThemeStepId(null);
                      setSelectedSequenceNo(theme.sequenceNo);
                    }}
                  >
                    <strong>{String(theme.sequenceNo).padStart(2, "0")} {theme.themeName}</strong>
                    {theme.themeShortLabel && theme.themeShortLabel !== theme.themeName &&
                      <span>{theme.themeShortLabel}</span>}
                    <span>来源状态：{theme.researchStatus}</span>
                  </button>
                </li>
              ))}
            </ol>
            <h2>研究步骤与来源记录</h2>
            {chapterState.status === "loading" && (
              <p role="status">正在加载“{selectedTheme?.themeName ?? "所选主题"}”的主题步骤……</p>
            )}
            {chapterState.status === "empty" && (
              <p role="status" className="theme-relation-research-empty">所选章节主题没有已登记详情。</p>
            )}
            {chapterState.status === "error" && (
              <p role="alert" className="theme-relation-research-error">{chapterState.message}</p>
            )}
            {chapterState.status === "ready" && steps.length === 0 && (
              <p className="theme-relation-research-empty">此章节主题没有已登记步骤。</p>
            )}
            {chapterState.status === "ready" && steps.length > 0 && (
              <ol aria-label="当前主题研究步骤" className="theme-research-step-list">
                {steps.map((step) => (
                  <li key={step.themeStepId}>
                    <button
                      type="button"
                      aria-current={selectedStep?.themeStepId === step.themeStepId ? "true" : undefined}
                      onClick={() => setSelectedThemeStepId(step.themeStepId)}
                    >
                      <strong>{step.focus}</strong>
                      <span>类型：{step.rowType}</span>
                      {step.stepNo !== null && <span>步骤号：{step.stepNo}</span>}
                      {step.correspondence && <span>{step.correspondence}</span>}
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className="theme-relation-research-panel theme-relation-research-detail" aria-label="当前步骤详情">
            <h2>当前步骤详情</h2>
            {selectedStep ? (
              <article aria-label="当前研究步骤">
                <p className="theme-relation-research-claim-kind">来源记录：{selectedStep.rowType}</p>
                <h3>{selectedStep.focus}</h3>
                {selectedStep.correspondence && <p>{selectedStep.correspondence}</p>}
                {selectedStep.memberContent.map((member) => (
                  <section key={member.stepMemberId} aria-label={`成员 ${member.memberId}`}>
                    <h4>成员：{member.memberId}</h4>
                    {member.observation && <p>{member.observation}</p>}
                    <p>引用类型：{referenceKindLabel(member.referenceKind)}</p>
                    {member.referenceKind !== "NONE" && (
                      <p>经文引用：{member.sourceReference ?? "原始引用未登记"}</p>
                    )}
                    {member.referenceKind === "NONE" && <p>引用尚未登记</p>}
                    {member.anchors.map((anchor) => (
                      <details key={anchor.anchorId}>
                        <summary>引用锚点 {anchor.anchorOrder}</summary>
                        <p>原始引用：{anchor.sourceReference}</p>
                        <p>WorkCode：{anchor.workCode ?? "未登记"}</p>
                        <p>章：{anchor.startChapter}–{anchor.endChapter}</p>
                        {anchor.startVerse !== null && anchor.endVerse !== null &&
                          <p>经节：{anchor.startVerse}–{anchor.endVerse}</p>}
                      </details>
                    ))}
                  </section>
                ))}
                {selectedStep.interpretation && <p><strong>来源解释：</strong>{selectedStep.interpretation}</p>}
                {selectedStep.anomaly && <p><strong>限制或反证：</strong>{selectedStep.anomaly}</p>}
                {chapterDetail?.boundaryCounterevidence &&
                  <p><strong>章节边界反证：</strong>{chapterDetail.boundaryCounterevidence}</p>}
                <details>
                  <summary>来源与技术信息</summary>
                  <p>来源强度：{selectedStep.strengthCode ?? "未登记"}</p>
                  <p>原始强度标签：{selectedStep.strengthLabel ?? "未登记"}</p>
                  <p>来源记录类型：{selectedStep.sourceRowType}</p>
                  {selectedStep.stepNo !== null && <p>step number：{selectedStep.stepNo}</p>}
                  {chapterDetail?.sourceSheet && <p>来源工作表：{chapterDetail.sourceSheet}</p>}
                  {chapterDetail?.sourceRow !== null && chapterDetail?.sourceRow !== undefined &&
                    <p>来源行：{chapterDetail.sourceRow}</p>}
                  {chapterDetail?.notes.map((note) => (
                    <p key={note.noteId}>{note.noteType}：{note.title} — {note.content}</p>
                  ))}
                </details>
                <button type="button" onClick={openReading}>打开当前步骤阅读与比较</button>
              </article>
            ) : (
              <p className="theme-relation-research-empty">请选择一个已加载主题步骤。</p>
            )}
          </section>
        </div>
      )}
    </section>
  );
}
