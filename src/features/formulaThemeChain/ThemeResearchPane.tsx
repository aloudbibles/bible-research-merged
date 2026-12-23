import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { FormulaChapterPairDetail } from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeChainOverview,
  ReviewedThemeReferenceKind,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { RequestedVerseRange } from "../../core/comparison-history/index.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import {
  createParallelPassageReadCapability,
} from "../../application/formulaThemeChain/ParallelPassageReadModel.js";
import { ThemeResearchDetailColumn, ThemeResearchNavigationColumn, ThemeResearchStepsColumn } from "./ThemeResearchColumns.js";
import { ParallelPassageView } from "./ParallelPassageView.js";
import { ResizableThemeResearchLayout } from "./ResizableThemeResearchLayout.js";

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

export interface ThemeChainNavigationItem {
  readonly id: string;
  readonly title: string;
  readonly context: string;
  readonly revisionId: string | null;
}

export interface ThemeResearchPaneProps {
  readonly pair: FormulaChapterPairDetail;
  readonly reviewedThemeChainReader: ReviewedThemeChainReader;
  readonly repository?: BibleRepository;
  readonly rightPanelView?: ThemeResearchRightView;
  readonly onRightPanelViewChange?: (view: ThemeResearchRightView) => void;
  readonly onOpenReadingAndComparison?: (request: FormulaScriptureNavigationRequest) => void;
  readonly openAction?: ReactNode;
  readonly themeChains?: readonly ThemeChainNavigationItem[];
  readonly activeThemeChainId?: string | null;
  readonly activeThemeId?: string | null;
  readonly activeStepId?: string | null;
  readonly onThemeChainChange?: (themeChainId: string) => void;
  readonly onThemeChange?: (chapterThemeId: string) => void;
  readonly onStepChange?: (themeStepId: string | null) => void;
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

function sortedSteps(detail: ReviewedChapterThemeDetail): readonly ReviewedThemeStep[] {
  return [...detail.steps].sort((left, right) => left.displayOrder - right.displayOrder);
}

export function ThemeResearchPane({
  pair,
  reviewedThemeChainReader,
  repository,
  rightPanelView,
  onRightPanelViewChange,
  openAction,
  themeChains = [],
  activeThemeChainId,
  activeThemeId,
  activeStepId,
  onThemeChainChange,
  onThemeChange,
  onStepChange,
}: ThemeResearchPaneProps) {
  const [overviewState, setOverviewState] = useState<OverviewState>({ status: "loading" });
  const [chapterState, setChapterState] = useState<ChapterState>({ status: "idle" });
  const [internalThemeId, setInternalThemeId] = useState<string | null>(null);
  const [internalStepId, setInternalStepId] = useState<string | null>(null);
  const overviewGeneration = useRef(0);
  const chapterGeneration = useRef(0);
  const internalThemeIdRef = useRef<string | null>(null);
  const internalStepIdRef = useRef<string | null>(null);
  const onThemeChangeRef = useRef(onThemeChange);
  const onStepChangeRef = useRef(onStepChange);
  const activeThemeIdRef = useRef(activeThemeId);
  const activeStepIdRef = useRef(activeStepId);
  onThemeChangeRef.current = onThemeChange;
  onStepChangeRef.current = onStepChange;
  activeThemeIdRef.current = activeThemeId;
  activeStepIdRef.current = activeStepId;
  internalThemeIdRef.current = internalThemeId;
  internalStepIdRef.current = internalStepId;
  const themeControlled = activeThemeId !== undefined;
  const stepControlled = activeStepId !== undefined;

  useEffect(() => {
    const generation = ++overviewGeneration.current;
    ++chapterGeneration.current;
    setOverviewState({ status: "loading" });
    setChapterState({ status: "idle" });
    setInternalThemeId(null);
    setInternalStepId(null);

    const sourceRevision = pair.evaluation.sourceThemeChainRevisionId;
    if (!sourceRevision) {
      setOverviewState({
        status: "error",
        message: "当前章节对没有登记 Reviewed Theme Chain 来源 Revision。",
      });
      return;
    }

    void (async () => {
      try {
        const datasets = await reviewedThemeChainReader.listDatasets();
        if (generation !== overviewGeneration.current) return;
        if (datasets.length === 0) {
          setOverviewState({ status: "empty", message: "当前没有可用的 Reviewed Theme Chain 数据集。" });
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
        const overview = await reviewedThemeChainReader.loadOverview(dataset.datasetId);
        if (generation !== overviewGeneration.current) return;
        if (!overview || overview.chapters.length === 0) {
          setOverviewState({
            status: "empty",
            message: "当前发布 Revision 中没有已登记章节主题。",
          });
          return;
        }
        setOverviewState({ status: "ready", value: overview });
        const ordered = [...overview.chapters].sort((left, right) => left.sequenceNo - right.sequenceNo);
        const firstTheme = ordered[0] ?? null;
        if (themeControlled) {
          const controlledThemeId = activeThemeIdRef.current ?? null;
          const retainedTheme = ordered.find((theme) =>
            theme.chapterThemeId === controlledThemeId
          ) ?? null;
          if (!retainedTheme && firstTheme) {
            onThemeChangeRef.current?.(firstTheme.chapterThemeId);
          }
        } else {
          const retainedTheme = ordered.find((theme) =>
            theme.chapterThemeId === internalThemeIdRef.current
          ) ?? null;
          const nextThemeId = retainedTheme?.chapterThemeId ?? firstTheme?.chapterThemeId ?? null;
          setInternalThemeId(nextThemeId);
          if (!retainedTheme && firstTheme) {
            onThemeChangeRef.current?.(firstTheme.chapterThemeId);
          }
        }
      } catch (error: unknown) {
        if (generation !== overviewGeneration.current) return;
        setOverviewState({
          status: "error",
          message: error instanceof Error ? error.message : "章节主题目录读取失败。",
        });
      }
    })();
  }, [
    pair.evaluation.id,
    pair.evaluation.sourceThemeChainRevisionId,
    reviewedThemeChainReader,
    themeControlled,
  ]);

  const orderedThemes = useMemo(
    () => overviewState.status === "ready"
      ? [...overviewState.value.chapters].sort((left, right) => left.sequenceNo - right.sequenceNo)
      : [],
    [overviewState],
  );

  const selectedThemeId = themeControlled ? activeThemeId ?? null : internalThemeId;
  const selectedTheme =
    orderedThemes.find((theme) => theme.chapterThemeId === selectedThemeId) ?? null;

  useEffect(() => {
    if (overviewState.status !== "ready" || !selectedTheme) {
      setChapterState({ status: "idle" });
      if (!stepControlled) setInternalStepId(null);
      return;
    }
    const generation = ++chapterGeneration.current;
    setChapterState({ status: "loading" });
    if (!stepControlled) setInternalStepId(null);
    const datasetId = overviewState.value.dataset.datasetId;
    void (async () => {
      try {
        const detail = await reviewedThemeChainReader.loadChapter(datasetId, selectedTheme.sequenceNo);
        if (generation !== chapterGeneration.current) return;
        if (!detail) {
          setChapterState({ status: "empty" });
          return;
        }
        setChapterState({ status: "ready", value: detail });
        const orderedSteps = sortedSteps(detail);
        const firstStep = orderedSteps[0] ?? null;
        if (orderedSteps.length === 0) {
          setInternalStepId(null);
          if (stepControlled && activeStepIdRef.current !== null) {
            onStepChangeRef.current?.(null);
          }
          return;
        }
        if (stepControlled) {
          const controlledStepId = activeStepIdRef.current ?? null;
          const retainedStep = orderedSteps.find((step) =>
            step.themeStepId === controlledStepId
          ) ?? null;
          if (!retainedStep) {
            onStepChangeRef.current?.(firstStep!.themeStepId);
          }
        } else {
          const retainedStep = orderedSteps.find((step) =>
            step.themeStepId === internalStepIdRef.current
          ) ?? null;
          const nextStepId = retainedStep?.themeStepId ?? firstStep!.themeStepId;
          setInternalStepId(nextStepId);
          if (!retainedStep) {
            onStepChangeRef.current?.(firstStep!.themeStepId);
          }
        }
      } catch {
        if (generation !== chapterGeneration.current) return;
        setChapterState({
          status: "error",
          message: "章节主题详情读取失败。",
        });
      }
    })();
  }, [
    overviewState,
    reviewedThemeChainReader,
    selectedTheme?.chapterThemeId,
    selectedTheme?.sequenceNo,
    stepControlled,
  ]);

  const chapterDetail = chapterState.status === "ready" ? chapterState.value : null;
  const steps = chapterDetail ? sortedSteps(chapterDetail) : [];
  const selectedStepId = stepControlled ? activeStepId ?? null : internalStepId;
  const selectedStep = steps.find((step) => step.themeStepId === selectedStepId) ?? null;
  const [internalRightPanelView, setInternalRightPanelView] =
    useState<ThemeResearchRightView>("step-detail");
  const selectedRightPanelView = rightPanelView ?? internalRightPanelView;
  const parallelReadCapability = useMemo(
    () => repository ? createParallelPassageReadCapability(repository) : null,
    [repository],
  );
  const changeRightPanelView = (view: ThemeResearchRightView) => {
    if (rightPanelView === undefined) setInternalRightPanelView(view);
    onRightPanelViewChange?.(view);
  };

  const chooseTheme = (theme: ReviewedChapterThemeSummary) => {
    setChapterState({ status: "idle" });
    setInternalStepId(null);
    if (themeControlled) {
      onThemeChangeRef.current?.(theme.chapterThemeId);
    } else {
      setInternalThemeId(theme.chapterThemeId);
      setInternalStepId(null);
      onThemeChangeRef.current?.(theme.chapterThemeId);
    }
  };

  const chooseStep = (step: ReviewedThemeStep) => {
    if (stepControlled) {
      onStepChangeRef.current?.(step.themeStepId);
    } else {
      setInternalStepId(step.themeStepId);
      onStepChangeRef.current?.(step.themeStepId);
    }
  };

  const detailState:
    | "loading"
    | "ready"
    | "no-step"
    | "invalid-step"
    | "empty-detail"
    | "error" =
    chapterState.status === "loading" || chapterState.status === "idle"
      ? "loading"
      : chapterState.status === "error"
        ? "error"
        : !selectedStep
          ? (activeStepId && chapterState.status === "ready" ? "invalid-step" : "no-step")
          : (() => {
              const hasMemberContent = selectedStep.memberContent.length > 0;
              const hasAnchors = selectedStep.memberContent.some((member) => member.anchors.length > 0);
              const hasDetail =
                selectedStep.focus.trim().length > 0 ||
                Boolean(selectedStep.correspondence?.trim()) ||
                Boolean(selectedStep.interpretation?.trim()) ||
                Boolean(selectedStep.anomaly?.trim()) ||
                Boolean(chapterDetail?.boundaryCounterevidence?.trim()) ||
                hasMemberContent ||
                hasAnchors ||
                Boolean(selectedStep.sourceRowType.trim());
              return hasDetail ? "ready" : "empty-detail";
            })();

  return (
    <section className="theme-research-pane" aria-label="统一主题研究工作区">
      <ResizableThemeResearchLayout
        left={
          <ThemeResearchNavigationColumn
            chains={themeChains.map((item) => ({
              id: item.id,
              chainTitle: item.title,
              chainMetadata: [item.context, ...(item.revisionId ? [`Revision：${item.revisionId}`] : [])],
              interactiveChainHeader: onThemeChainChange && {
                selected: activeThemeChainId === item.id,
                onSelect: () => onThemeChainChange(item.id),
              },
            }))}
            themes={orderedThemes.map((theme) => ({
              id: theme.chapterThemeId, sequenceNo: theme.sequenceNo, label: theme.themeName, subtitle: theme.themeShortLabel,
            }))}
            selectedThemeId={selectedTheme?.chapterThemeId ?? null}
            onThemeChange={(id) => {
              const theme = orderedThemes.find((item) => item.chapterThemeId === id);
              if (theme) chooseTheme(theme);
            }}
            status={overviewState.status === "loading" ? (
              <p role="status" className="theme-relation-research-empty">正在加载章节主题目录…</p>
            ) : overviewState.status === "empty" ? (
              <p role="status" className="theme-relation-research-empty">{overviewState.message}</p>
            ) : overviewState.status === "error" ? (
              <p role="alert" className="theme-relation-research-error">{overviewState.message}</p>
            ) : null}
          />
        }
        center={
          <ThemeResearchStepsColumn
            theme={selectedTheme && {
              number: selectedTheme.sequenceNo,
              title: selectedTheme.themeName,
              question: selectedTheme.compactQuestion || selectedTheme.commonQuestion,
              status: chapterDetail?.researchStatus ?? selectedTheme.researchStatus,
            }}
            steps={chapterState.status === "ready" ? steps.map((step) => ({
              id: step.themeStepId,
              step: { title: step.focus, type: step.rowType, number: step.stepNo },
              selected: selectedStep?.themeStepId === step.themeStepId,
              onSelect: () => chooseStep(step),
            })) : []}
            status={selectedTheme ? (<>
              {chapterState.status === "loading" && (
                <p role="status">正在加载“{selectedTheme.themeName}”的主题步骤……</p>
              )}
              {chapterState.status === "idle" && (
                <p role="status" className="theme-relation-research-empty">正在准备主题步骤…</p>
              )}
              {chapterState.status === "empty" && (
                <p role="status" className="theme-relation-research-empty">所选章节主题没有已登记详情。</p>
              )}
              {chapterState.status === "error" && (
                <p className="theme-relation-research-error">{chapterState.message}</p>
              )}
              {chapterState.status === "ready" && steps.length === 0 && (
                <p role="status" className="theme-relation-research-empty">此章节主题没有已登记步骤。</p>
              )}
            </>) : <p className="theme-relation-research-empty">请选择一个已加载主题。</p>}
          />
        }
        right={
          <ThemeResearchDetailColumn
            view={selectedRightPanelView}
            onViewChange={changeRightPanelView}
            openAction={openAction}
            step={detailState === "ready" && selectedStep ? {
              title: selectedStep.focus, type: selectedStep.rowType, number: selectedStep.stepNo,
              correspondence: selectedStep.correspondence,
            } : null}
            scriptureContent={<>
              {detailState === "loading" && (
                <p role="status" className="theme-relation-research-empty">正在读取当前主题步骤……</p>
              )}
              {detailState === "error" && (
                <p role="alert" className="theme-relation-research-error">{chapterState.status === "error" ? chapterState.message : "章节主题详情读取失败。"}</p>
              )}
              {detailState === "no-step" && (
                <p role="status" className="theme-relation-research-empty">
                  {overviewState.status === "empty" ? "当前主题目录为空，暂无可显示的 Step。" : "当前主题没有可显示的 Step。"}
                </p>
              )}
              {detailState === "invalid-step" && (
                <p role="status" className="theme-relation-research-empty">当前 Step 已不属于所选主题，正在恢复选择。</p>
              )}
              {detailState === "empty-detail" && (
                <p role="status" className="theme-relation-research-empty">当前 Step 已登记，但没有可显示的研究详情。</p>
              )}
              {detailState === "ready" && selectedStep && chapterDetail && (
                <article aria-label="当前研究步骤">
                  {selectedStep.memberContent.map((member) => (
                    <section key={member.stepMemberId} aria-label={`成员 ${member.memberId}`}>
                      <h4>成员：{member.memberId}</h4>
                      {member.observation && <p>{member.observation}</p>}
                      <p>引用类型：{referenceKindLabel(member.referenceKind)}</p>
                      {member.sourceReference && member.referenceKind !== "NONE" &&
                        <p>经文引用：{member.sourceReference}</p>}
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
                  {chapterDetail.boundaryCounterevidence &&
                    <p><strong>章节边界反证：</strong>{chapterDetail.boundaryCounterevidence}</p>}
                  <details>
                    <summary>来源与技术信息</summary>
                    <p>来源强度：{selectedStep.strengthCode ?? "未登记"}</p>
                    <p>原始强度标签：{selectedStep.strengthLabel ?? "未登记"}</p>
                    <p>来源记录类型：{selectedStep.sourceRowType}</p>
                    {selectedStep.stepNo !== null && <p>step number：{selectedStep.stepNo}</p>}
                    {chapterDetail.sourceSheet && <p>来源工作表：{chapterDetail.sourceSheet}</p>}
                    {chapterDetail.sourceRow !== null && <p>来源行：{chapterDetail.sourceRow}</p>}
                    {chapterDetail.notes.map((note) => (
                      <p key={note.noteId}>{note.noteType}：{note.title} — {note.content}</p>
                    ))}
                  </details>
                </article>
              )}
            </>}
            comparisonContent={selectedStep && overviewState.status === "ready" ? (
                <ParallelPassageView
                  step={selectedStep}
                  members={overviewState.value.members}
                  leftMemberId={overviewState.value.members[0]?.memberId ?? ""}
                  rightMemberId={overviewState.value.members[1]?.memberId ?? ""}
                  readCapability={parallelReadCapability}
                  active={selectedRightPanelView === "parallel-passage"}
                  leftWorkCode={pair.evaluation?.left?.workCode ?? null}
                  rightWorkCode={pair.evaluation?.right?.workCode ?? null}
                />
              ) : (
                <p className="theme-relation-research-empty">当前主题没有可选择的 Step。</p>
            )}
          />
        }
      />
    </section>
  );
}
