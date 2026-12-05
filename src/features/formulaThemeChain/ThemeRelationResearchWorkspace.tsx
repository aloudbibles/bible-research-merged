import { useEffect, useMemo, useRef, useState } from "react";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { FormulaIndexCapability } from "../../application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  FormulaScripturePreviewCapability,
} from "../../application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import type { ThemeFormula } from "../../core/formulaThemeChain/index.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeReferenceKind,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import type { RequestedVerseRange } from "../../core/comparison-history/index.js";

export interface ThemeRelationResearchSelection {
  readonly formulaId: string;
  readonly chapterPairId: string;
  readonly selectedClaimId?: string;
}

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

export interface ThemeRelationResearchWorkspaceProps {
  readonly selection: ThemeRelationResearchSelection;
  readonly formulaIndexCapability: FormulaIndexCapability;
  readonly chapterPairCapability: FormulaChapterPairCapability;
  readonly reviewedThemeChainReader: ReviewedThemeChainReader;
  readonly scripturePreviewCapability?: FormulaScripturePreviewCapability;
  readonly onBackToFormulaIndex: (selection: ThemeRelationResearchSelection) => void;
  readonly onOpenReadingAndComparison: (request: FormulaScriptureNavigationRequest) => void;
}

type LoadState<T> =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly value: T }
  | { readonly status: "empty" }
  | { readonly status: "error"; readonly message: string };

type NarrowStep = "overview" | "steps" | "detail";
type OverviewLoadState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly value: ReviewedThemeChainOverview }
  | { readonly status: "empty"; readonly message: string }
  | { readonly status: "error"; readonly message: string };
type ChapterLoadState =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly value: ReviewedChapterThemeDetail }
  | { readonly status: "empty" }
  | { readonly status: "error"; readonly message: string };

function chapterLabel(bookNumber: number, chapterNumber: number): string {
  const names: Readonly<Record<number, string>> = {
    12: "列王纪下",
    41: "马可福音",
  };
  const name = names[bookNumber] ??
    CANONICAL_BOOKS.find((book) => book.bookNumber === bookNumber)?.title ??
    `书卷 ${bookNumber}`;
  return `${name} ${chapterNumber}`;
}

function memberSide(step: ReviewedThemeStep, memberKey: "2kings" | "mark") {
  return step.memberContent.find((member) =>
    member.memberId.endsWith(`:${memberKey}`) ||
    member.memberId.includes(`:${memberKey}:`)
  ) ?? null;
}

function verseRangeFromAnchors(anchors: readonly ReviewedThemeAnchor[]): RequestedVerseRange | null {
  const verseAnchor = anchors.find((anchor) =>
    anchor.startVerse !== null && anchor.endVerse !== null
  );
  if (!verseAnchor?.startVerse || !verseAnchor.endVerse) return null;
  return {
    verseStart: verseAnchor.startVerse,
    verseEnd: verseAnchor.endVerse,
  };
}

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

function verseEvidenceLabel(kind: ReviewedThemeReferenceKind): string {
  switch (kind) {
    case "VERSE": return "经节";
    case "VERSE_RANGE": return "经节范围";
    case "MULTI_RANGE": return "多段经节范围";
    case "WHOLE_CHAPTER": return "全章引用";
    case "NARRATIVE_SCOPE": return "叙事范围";
    case "NONE": return "引用尚未登记";
    case "UNPARSEABLE": return "来源引用无法解析";
  }
}

export function ThemeRelationResearchWorkspace({
  selection,
  formulaIndexCapability,
  chapterPairCapability,
  reviewedThemeChainReader,
  onBackToFormulaIndex,
  onOpenReadingAndComparison,
}: ThemeRelationResearchWorkspaceProps) {
  const [narrowStep, setNarrowStep] = useState<NarrowStep>("overview");
  const [formulaState, setFormulaState] = useState<LoadState<ThemeFormula>>({ status: "loading" });
  const [pairState, setPairState] = useState<LoadState<FormulaChapterPairDetail>>({ status: "loading" });
  const [overviewState, setOverviewState] = useState<OverviewLoadState>({ status: "loading" });
  const [chapterState, setChapterState] = useState<ChapterLoadState>({ status: "idle" });
  const [selectedSequenceNo, setSelectedSequenceNo] = useState<number | null>(null);
  const [selectedThemeStepId, setSelectedThemeStepId] = useState<string | null>(null);
  const overviewHeadingRef = useRef<HTMLHeadingElement>(null);
  const claimsHeadingRef = useRef<HTMLHeadingElement>(null);
  const detailHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setFormulaState({ status: "loading" });
    void formulaIndexCapability.listFormulas(
      { query: "", publicationStatus: "all", completeness: "all" },
      controller.signal,
    ).then((formulas) => {
      if (controller.signal.aborted) return;
      const formula = formulas.find((item) => item.id === selection.formulaId);
      setFormulaState(formula ? { status: "ready", value: formula } : { status: "empty" });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setFormulaState({
          status: "error",
          message: error instanceof Error ? error.message : "Formula读取失败。",
        });
      }
    });
    return () => controller.abort();
  }, [formulaIndexCapability, selection.formulaId]);

  useEffect(() => {
    const controller = new AbortController();
    setPairState({ status: "loading" });
    void chapterPairCapability.listEvaluations(selection.formulaId, controller.signal).then(async (pairs) => {
      if (controller.signal.aborted) return;
      const pair = pairs.find((item) => item.id === selection.chapterPairId);
      if (!pair) {
        setPairState({ status: "empty" });
        return;
      }
      try {
        const detail = await chapterPairCapability.getPairDetail(pair.id, controller.signal);
        if (!controller.signal.aborted) {
          setPairState(detail ? { status: "ready", value: detail } : { status: "empty" });
        }
      } catch (error: unknown) {
        if (!controller.signal.aborted) {
          setPairState({
            status: "error",
            message: error instanceof Error ? error.message : "章节对读取失败。",
          });
        }
      }
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) {
        setPairState({
          status: "error",
          message: error instanceof Error ? error.message : "章节对读取失败。",
        });
      }
    });
    return () => controller.abort();
  }, [chapterPairCapability, selection.formulaId, selection.chapterPairId]);

  const pair = pairState.status === "ready" ? pairState.value.evaluation : null;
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

  useEffect(() => {
    let disposed = false;
    setOverviewState({ status: "loading" });
    setSelectedSequenceNo(null);
    setSelectedThemeStepId(null);
    setChapterState({ status: "idle" });

    if (pairState.status !== "ready") {
      return () => { disposed = true; };
    }

    const sourceThemeChainRevisionId = pairState.value.evaluation.sourceThemeChainRevisionId;
    if (!sourceThemeChainRevisionId) {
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
          candidate.currentRevision.revisionId === sourceThemeChainRevisionId
        );
        if (!dataset) {
          setOverviewState({
            status: "error",
            message: "找不到与当前章节对来源 Revision 匹配的 Reviewed Theme Chain。",
          });
          return;
        }

        let overview: ReviewedThemeChainOverview | null;
        try {
          overview = await reviewedThemeChainReader.loadOverview(dataset.datasetId);
        } catch (error: unknown) {
          if (!disposed) {
            setOverviewState({
              status: "error",
              message: error instanceof Error ? error.message : "章节主题目录读取失败。",
            });
          }
          return;
        }
        if (disposed) return;
        if (!overview || overview.chapters.length === 0) {
          setOverviewState({
            status: "empty",
            message: "当前发布 Revision 中没有已登记章节主题。",
          });
          return;
        }
        setOverviewState({ status: "ready", value: overview });
        const minimumSequenceNo = [...overview.chapters].sort(
          (left, right) => left.sequenceNo - right.sequenceNo,
        )[0]!.sequenceNo;
        setSelectedSequenceNo(minimumSequenceNo);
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
  }, [pairState, reviewedThemeChainReader]);

  useEffect(() => {
    if (overviewState.status !== "ready" || selectedSequenceNo === null) return;
    let disposed = false;
    const datasetId = overviewState.value.dataset.datasetId;
    setChapterState({ status: "loading" });
    setSelectedThemeStepId(null);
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
      .catch((error: unknown) => {
        if (!disposed) {
          setChapterState({
            status: "error",
            message: "章节主题详情读取失败",
          });
        }
      });
    return () => { disposed = true; };
  }, [overviewState, reviewedThemeChainReader, selectedSequenceNo]);

  const selectNarrowStep = (step: NarrowStep, focusHeading = true) => {
    setNarrowStep(step);
    if (focusHeading) {
      window.requestAnimationFrame(() => {
        const heading = step === "overview"
          ? overviewHeadingRef.current
          : step === "steps"
            ? claimsHeadingRef.current
            : detailHeadingRef.current;
        heading?.focus({ preventScroll: true });
      });
    }
  };

  const leftMember = selectedStep ? memberSide(selectedStep, "2kings") : null;
  const rightMember = selectedStep ? memberSide(selectedStep, "mark") : null;

  const openReading = () => {
    if (!pair) return;
    const leftRange = verseRangeFromAnchors(leftMember?.anchors ?? []);
    const rightRange = verseRangeFromAnchors(rightMember?.anchors ?? []);
    onOpenReadingAndComparison({
      left: {
        workCode: pair.left.workCode,
        absoluteChapterNumber: pair.left.absoluteChapterNumber,
        requestedVerseRange: leftRange,
      },
      right: {
        workCode: pair.right.workCode,
        absoluteChapterNumber: pair.right.absoluteChapterNumber,
        requestedVerseRange: rightRange,
      },
    });
  };

  const formula = formulaState.status === "ready" ? formulaState.value : null;
  const subtitle = "候选章节对、主题观察与证据复核";
  const overview = overviewState.status === "ready" ? overviewState.value : null;
  const orderedThemes = overview
    ? [...overview.chapters].sort((left, right) => left.sequenceNo - right.sequenceNo)
    : [];
  const selectedTheme = orderedThemes.find((theme) => theme.sequenceNo === selectedSequenceNo) ?? null;

  return (
    <section className="theme-relation-research" aria-label="主题关系研究工作区">
      <header className="theme-relation-research-header">
        <div>
          <h1 id="theme-relation-research-title">主题关系研究</h1>
          <p aria-describedby="theme-relation-research-title">{subtitle}</p>
        </div>
        <div className="theme-relation-research-header-actions">
          <button type="button" onClick={() => onBackToFormulaIndex(selection)}>
            返回公式索引
          </button>
          {pair && (
            <button type="button" onClick={openReading}>
              在阅读与比较中打开
            </button>
          )}
        </div>
      </header>

      {formulaState.status === "loading" || pairState.status === "loading" ? (
        <p role="status">正在读取主题关系研究数据…</p>
      ) : formulaState.status === "error" ? (
        <p role="alert" className="theme-relation-research-error">{formulaState.message}</p>
      ) : pairState.status === "error" ? (
        <p role="alert" className="theme-relation-research-error">{pairState.message}</p>
      ) : formulaState.status === "empty" || pairState.status === "empty" || !pair || !formula ? (
        <p className="theme-relation-research-empty">所选 Formula 或章节对暂无可用数据。</p>
      ) : (
        <>
          <nav className="theme-relation-research-narrow-nav" aria-label="主题关系研究步骤">
            {([
              ["overview", "全部主题"],
              ["steps", "主题步骤"],
              ["detail", "步骤详情"],
            ] as const).map(([step, label]) => (
              <button
                key={step}
                type="button"
                aria-current={narrowStep === step ? "step" : undefined}
                aria-pressed={narrowStep === step}
                onClick={() => selectNarrowStep(step)}
              >
                {label}
              </button>
            ))}
          </nav>

          <section className="theme-relation-research-lead" aria-label="候选章节对概览">
            <h2>{chapterLabel(pair.left.bookNumber, pair.left.chapterNumber)} ↔ {chapterLabel(pair.right.bookNumber, pair.right.chapterNumber)}</h2>
            <div>
              <span>译本：{pair.left.workCode} ↔ {pair.right.workCode}</span>
              <span>Formula：{formula.expression}</span>
              <span>候选章节对：{pair.left.absoluteChapterNumber} ↔ {pair.right.absoluteChapterNumber}</span>
              <span className="theme-relation-research-risk">数学定位不构成释经证据</span>
            </div>
          </section>

          <div className="theme-relation-research-grid">
            <section
              className={`theme-relation-research-panel theme-relation-research-overview${narrowStep === "overview" ? " mobile-active" : ""}`}
              aria-label="全部章节主题"
            >
              <h2 ref={overviewHeadingRef} tabIndex={-1}>全部既有主题链</h2>
              <p className="theme-relation-research-helper">来自当前已发布 Reviewed Theme Chain Revision</p>
              {overviewState.status === "loading" && (
                <p role="status">正在加载章节主题目录…</p>
              )}
              {overviewState.status === "empty" && (
                <p role="status" className="theme-relation-research-empty">{overviewState.message}</p>
              )}
              {overviewState.status === "error" && (
                <p role="alert" className="theme-relation-research-error">{overviewState.message}</p>
              )}
              {overviewState.status === "ready" && (
                <ol className="theme-relation-research-theme-list" aria-label="章节主题目录">
                  {orderedThemes.map((theme) => (
                    <li key={theme.chapterThemeId}>
                      <button
                        type="button"
                        aria-current={selectedSequenceNo === theme.sequenceNo ? "true" : undefined}
                        onClick={() => {
                          if (selectedSequenceNo === theme.sequenceNo) {
                            setNarrowStep("steps");
                            return;
                          }
                          setSelectedThemeStepId(null);
                          setChapterState({ status: "loading" });
                          setSelectedSequenceNo(theme.sequenceNo);
                          setNarrowStep("steps");
                        }}
                      >
                        <strong>{String(theme.sequenceNo).padStart(2, "0")} {theme.themeName}</strong>
                        {theme.themeShortLabel && theme.themeShortLabel !== theme.themeName &&
                          <span>{theme.themeShortLabel}</span>}
                        <span>来源状态：{theme.researchStatus}</span>
                        {selectedSequenceNo === theme.sequenceNo && chapterState.status === "ready" &&
                          <span>已加载 {chapterState.value.steps.length} 项步骤</span>}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section
              className={`theme-relation-research-panel theme-relation-research-claims${narrowStep === "steps" ? " mobile-active" : ""}`}
              aria-label="当前主题研究步骤"
            >
              <h2 ref={claimsHeadingRef} tabIndex={-1}>研究步骤与来源记录</h2>
              {selectedTheme && (
                <div className="theme-relation-research-theme-heading">
                  <strong>{selectedTheme.themeName}</strong>
                  <span>sequenceNo {selectedTheme.sequenceNo}</span>
                </div>
              )}
              {chapterState.status === "loading" && (
                <p role="status">正在加载“{selectedTheme?.themeName ?? "所选主题"}”的主题步骤……</p>
              )}
              {chapterState.status === "empty" && (
                <p role="status" className="theme-relation-research-empty">所选章节主题没有已登记详情。</p>
              )}
              {chapterState.status === "error" && (
                <p role="alert" className="theme-relation-research-error">
                  {chapterState.status === "error" ? chapterState.message : ""}
                </p>
              )}
              {chapterState.status === "ready" && steps.length === 0 && (
                <p className="theme-relation-research-empty">此章节主题没有已登记步骤。</p>
              )}
              {chapterState.status === "ready" && steps.length > 0 && (
                <ol aria-label="当前主题研究步骤">
                  {steps.map((step) => (
                    <li key={step.themeStepId}>
                      <button
                        type="button"
                        aria-current={selectedStep?.themeStepId === step.themeStepId ? "true" : undefined}
                        onClick={() => {
                          setSelectedThemeStepId(step.themeStepId);
                          setNarrowStep("detail");
                        }}
                      >
                        <strong>{step.focus}</strong>
                        <span>类型：{step.rowType}</span>
                        {step.stepNo !== null && <span>步骤号：{step.stepNo}</span>}
                        {step.strengthCode && <span>来源强度：{step.strengthCode}</span>}
                        {step.correspondence && <span>{step.correspondence}</span>}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
            </section>

            <section
              className={`theme-relation-research-panel theme-relation-research-detail${narrowStep === "detail" ? " mobile-active" : ""}`}
              aria-label="当前步骤详情"
            >
              <h2 ref={detailHeadingRef} tabIndex={-1} className="theme-relation-research-detail-heading">当前步骤详情</h2>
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
                        <p>{verseEvidenceLabel(member.referenceKind)}：{member.sourceReference ?? "原始引用未登记"}</p>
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
                </article>
              ) : (
                <p className="theme-relation-research-empty">请选择一个已加载主题步骤。</p>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
