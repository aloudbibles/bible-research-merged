import { useEffect, useMemo, useRef, useState } from "react";
import type { FormulaChapterPairDetail } from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeChainOverview,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { RequestedVerseRange } from "../../core/comparison-history/index.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import {
  createParallelPassageReadCapability,
} from "../../application/formulaThemeChain/ParallelPassageReadModel.js";
import { RightViewTabs } from "./RightViewTabs.js";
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

function sortedSteps(detail: ReviewedChapterThemeDetail): readonly ReviewedThemeStep[] {
  return [...detail.steps].sort((left, right) => left.displayOrder - right.displayOrder);
}

export function ThemeResearchPane({
  pair,
  reviewedThemeChainReader,
  repository,
  rightPanelView,
  onRightPanelViewChange,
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
        const ordinarySteps = orderedSteps.filter((step) => step.rowType === "STEP");
        const firstStep = ordinarySteps[0] ?? null;
        if (ordinarySteps.length === 0) {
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
  const ordinarySteps = steps.filter((step) => step.rowType === "STEP");
  const counterevidenceSteps = steps.filter((step) =>
    step.rowType === "COUNTEREVIDENCE" ||
    step.rowType === "LIMITATION" ||
    step.rowType === "PROGRESSION"
  );
  const selectedStepId = stepControlled ? activeStepId ?? null : internalStepId;
  const selectedStep = steps.find((step) => step.themeStepId === selectedStepId) ?? null;
  const wholeChapterStep = useMemo<ReviewedThemeStep | null>(() => {
    if (selectedStep || !chapterDetail || chapterDetail.memberContent.length === 0) return null;
    const members = overviewState.status === "ready" ? overviewState.value.members : [];
    const memberContent = chapterDetail.memberContent.map((chapterMember) => {
      const member = members.find((item) => item.memberId === chapterMember.memberId);
      const bookCode = member?.bookCode ?? member?.memberKey ?? chapterMember.memberId;
      return {
        stepMemberId: `whole-chapter:${chapterMember.chapterMemberId}`,
        memberId: chapterMember.memberId,
        sourceReference: `${bookCode} ${chapterMember.chapterNumber}章全章`,
        observation: chapterMember.summary,
        referenceKind: "WHOLE_CHAPTER" as const,
        anchors: [{
          anchorId: `whole-chapter-anchor:${chapterMember.chapterMemberId}`,
          anchorOrder: 1,
          workCode: member?.workCode ?? null,
          bookCode,
          startChapter: chapterMember.chapterNumber,
          startVerse: null,
          endChapter: chapterMember.chapterNumber,
          endVerse: null,
          sourceReference: `${bookCode} ${chapterMember.chapterNumber}章全章`,
        }],
      };
    });
    return {
      themeStepId: `whole-chapter:${chapterDetail.chapterThemeId}`,
      rowType: "FREEZE_CANDIDATE",
      sourceRowType: "WHOLE_CHAPTER",
      stepNo: null,
      focus: chapterDetail.themeName,
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      evidenceStrength: "UNCLASSIFIED",
      supportAssessment: "UNCLASSIFIED",
      anomaly: null,
      interpretation: null,
      displayOrder: 0,
      memberContent,
    };
  }, [chapterDetail, overviewState, selectedStep]);
  const evidenceStep = selectedStep ?? wholeChapterStep;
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
        <aside className="theme-research-left-column" aria-label="主题链与主题导航">
          <section className="theme-chain-list-panel" aria-label="Theme Chain 列表">
            <h2>Theme Chain</h2>
            {themeChains.length > 0 ? (
              <ol className="theme-chain-list" aria-label="主题链目录">
                {themeChains.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      aria-current={activeThemeChainId === item.id ? "true" : undefined}
                      onClick={() => onThemeChainChange?.(item.id)}
                    >
                      <strong>{item.title}</strong>
                      <span>{item.context}</span>
                      {item.revisionId && <span>Revision：{item.revisionId}</span>}
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="theme-relation-research-empty">暂无可用 Theme Chain。</p>
            )}
          </section>

        </aside>
        }
        center={
        <section className="theme-research-center-column" aria-label="主题研究与 Step">
          {selectedTheme ? (
            <>
              <h2>研究步骤与来源记录</h2>
              <section className="reviewed-theme-navigation" aria-label="章节主题导航">
                <h2>全部既有主题链</h2>
                <div className="reviewed-theme-navigation-buttons">
                  <button
                    type="button"
                    disabled={
                      orderedThemes.findIndex((theme) =>
                        theme.chapterThemeId === selectedTheme.chapterThemeId
                      ) <= 0
                    }
                    onClick={() => {
                      const index = orderedThemes.findIndex((theme) =>
                        theme.chapterThemeId === selectedTheme.chapterThemeId
                      );
                      if (index > 0) chooseTheme(orderedThemes[index - 1]!);
                    }}
                  >
                    上一主题
                  </button>
                  <button
                    type="button"
                    disabled={
                      orderedThemes.findIndex((theme) =>
                        theme.chapterThemeId === selectedTheme.chapterThemeId
                      ) >= orderedThemes.length - 1
                    }
                    onClick={() => {
                      const index = orderedThemes.findIndex((theme) =>
                        theme.chapterThemeId === selectedTheme.chapterThemeId
                      );
                      if (index >= 0 && index < orderedThemes.length - 1) {
                        chooseTheme(orderedThemes[index + 1]!);
                      }
                    }}
                  >
                    下一主题
                  </button>
                </div>
                <nav aria-label="21章主题选择器">
                  <ol className="reviewed-theme-chapter-selector">
                    {orderedThemes.map((theme) => (
                      <li key={theme.chapterThemeId}>
                        <button
                          type="button"
                          aria-current={
                            selectedTheme.chapterThemeId === theme.chapterThemeId ? "true" : undefined
                          }
                          onClick={() => chooseTheme(theme)}
                        >
                          <span>{theme.sequenceNo}</span>
                          <strong>{theme.themeShortLabel || theme.themeName}</strong>
                        </button>
                      </li>
                    ))}
                  </ol>
                </nav>
              </section>

              <article className="reviewed-selected-theme-card" aria-label="选中主题卡">
                <header className="theme-research-theme-header" tabIndex={-1}>
                  <p>主题 {selectedTheme.sequenceNo}</p>
                  <h2>{selectedTheme.themeName}</h2>
                  <p><strong>共同问题：</strong>{selectedTheme.commonQuestion}</p>
                  <p>
                    <strong>研究状态：</strong>{chapterDetail?.researchStatus ?? selectedTheme.researchStatus}
                    {" · "}
                    <strong>研究置信度：</strong>{chapterDetail?.researchConfidence ?? selectedTheme.researchConfidence}
                  </p>
                </header>
                {chapterDetail && chapterDetail.incomingTransitions.length > 0 && (
                  <section className="reviewed-theme-transition" aria-label="承接上一章">
                    {chapterDetail.incomingTransitions.map((transition) => (
                      <div key={transition.transitionId}>
                        <p><strong>承接上一章：</strong>{transition.transitionLabel}</p>
                        {transition.explanation && <p>{transition.explanation}</p>}
                        {transition.strengthLabel && <p>{transition.strengthLabel}</p>}
                      </div>
                    ))}
                  </section>
                )}

                {chapterDetail && chapterDetail.memberContent.length > 0 && (
                  <section className="reviewed-theme-member-summaries" aria-label="两侧Chapter概要">
                    {[...chapterDetail.memberContent]
                      .sort((left, right) => left.chapterNumber - right.chapterNumber)
                      .map((memberContent) => {
                        const member = overviewState.status === "ready"
                          ? overviewState.value.members.find((item) => item.memberId === memberContent.memberId)
                          : null;
                        const label = member?.bookLabel || member?.memberKey || memberContent.memberId;
                        return (
                          <section key={memberContent.chapterMemberId}>
                            <h3>{label} {memberContent.chapterNumber}</h3>
                            <p>{memberContent.summary}</p>
                            {memberContent.actionChain && (
                              <p><strong>行动链：</strong>{memberContent.actionChain}</p>
                            )}
                          </section>
                        );
                      })}
                  </section>
                )}

                {chapterDetail && ordinarySteps.length > 0 && (
                  <section aria-label="普通Step选择器">
                    <h3>普通 Step</h3>
                    <ol className="theme-research-step-list">
                      {ordinarySteps.map((step) => (
                        <li key={step.themeStepId}>
                          <button
                            type="button"
                            aria-current={
                              selectedStep?.themeStepId === step.themeStepId ? "true" : undefined
                            }
                            onClick={() => chooseStep(step)}
                          >
                            <strong>Step {step.stepNo ?? step.displayOrder}</strong>
                            <span>焦点：{step.focus}</span>
                            <span>对应关系：{step.correspondence?.trim() || "未登记"}</span>
                            <span>证据强度：{step.evidenceStrength}</span>
                            <span>支持判定：{step.supportAssessment}</span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </section>
                )}

                {chapterDetail && (counterevidenceSteps.length > 0 || chapterDetail.boundaryCounterevidence?.trim()) && (
                  <section className="reviewed-theme-counterevidence" aria-label="反证与限制">
                    <h3>反证与限制</h3>
                    {chapterDetail.boundaryCounterevidence?.trim() && (
                      <article>
                        <h4>章节边界反证</h4>
                        <p>{chapterDetail.boundaryCounterevidence}</p>
                      </article>
                    )}
                    {counterevidenceSteps.map((step) => (
                      <article key={step.themeStepId}>
                        <button type="button" onClick={() => chooseStep(step)}>
                          查看反证证据：{step.focus}
                        </button>
                        <p><strong>焦点：</strong>{step.focus}</p>
                        {step.anomaly && <p><strong>反常：</strong>{step.anomaly}</p>}
                        {step.interpretation && <p><strong>解释：</strong>{step.interpretation}</p>}
                        <p>证据强度：{step.evidenceStrength}</p>
                        <p>支持判定：{step.supportAssessment}</p>
                        {step.memberContent.map((member) =>
                          member.anchors.map((anchor) => (
                            <p key={anchor.anchorId}>
                              真实Anchor引用：{anchor.sourceReference}
                            </p>
                          ))
                        )}
                      </article>
                    ))}
                  </section>
                )}
              </article>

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
              {chapterState.status === "ready" && ordinarySteps.length === 0 && (
                <p role="status" className="theme-relation-research-empty">此章节主题没有已登记步骤。</p>
              )}
            </>
          ) : (
            <p className="theme-relation-research-empty">请选择一个已加载主题。</p>
          )}
        </section>
        }
        right={
        overviewState.status === "ready" ? (
          <aside role="region" className="theme-research-right-column" aria-label="当前步骤详情">
            <h2>当前步骤详情</h2>
            <RightViewTabs value={selectedRightPanelView} onChange={changeRightPanelView} />
            <section
              id="theme-right-panel-step-detail"
              role="tabpanel"
              aria-labelledby="theme-right-tab-step-detail"
              hidden={selectedRightPanelView !== "step-detail"}
              className="theme-right-panel"
            >
              {detailState === "loading" && (
                <p role="status" className="theme-relation-research-empty">正在读取当前主题步骤……</p>
              )}
              {detailState === "error" && (
                <p role="alert" className="theme-relation-research-error">{chapterState.status === "error" ? chapterState.message : "章节主题详情读取失败。"}</p>
              )}
              {detailState === "no-step" && (
                <p role="status" className="theme-relation-research-empty">当前主题没有可显示的 Step。</p>
              )}
              {detailState === "invalid-step" && (
                <p role="status" className="theme-relation-research-empty">当前 Step 已不属于所选主题，正在恢复选择。</p>
              )}
              {detailState === "empty-detail" && (
                <p role="status" className="theme-relation-research-empty">当前 Step 已登记，但没有可显示的研究详情。</p>
              )}
              {selectedStep && (
                <article aria-label="当前研究步骤">
                  <h3>{selectedStep.focus}</h3>
                  {selectedStep.correspondence && <p>{selectedStep.correspondence}</p>}
                  {selectedStep.memberContent.map((member) => (
                    <section key={member.stepMemberId} aria-label={`成员 ${member.memberId}`}>
                      <p>
                        {member.observation?.trim() ||
                          selectedStep.correspondence?.trim() ||
                          selectedStep.focus}
                      </p>
                      {member.sourceReference && member.referenceKind !== "NONE" && (
                        <p>经文引用：{member.sourceReference}</p>
                      )}
                    </section>
                  ))}
                </article>
              )}
              {evidenceStep && (
                <ParallelPassageView
                  step={evidenceStep}
                  members={overviewState.value.members}
                  leftMemberId={overviewState.value.members[0]?.memberId ?? ""}
                  rightMemberId={overviewState.value.members[1]?.memberId ?? ""}
                  readCapability={parallelReadCapability}
                  active={selectedRightPanelView === "step-detail"}
                  leftWorkCode={pair.evaluation?.left?.workCode ?? null}
                  rightWorkCode={pair.evaluation?.right?.workCode ?? null}
                />
              )}
            </section>
            <section
              id="theme-right-panel-parallel-passage"
              role="tabpanel"
              aria-labelledby="theme-right-tab-parallel-passage"
              hidden={selectedRightPanelView !== "parallel-passage"}
              className="theme-right-panel"
            >
              {evidenceStep ? (
                <article className="reviewed-step-comparison" aria-label="当前Step两侧比较">
                  <h3>{evidenceStep.stepNo !== null ? `Step ${evidenceStep.stepNo}` : "整章"} · {evidenceStep.focus}</h3>
                  {evidenceStep.correspondence && <p><strong>对应关系：</strong>{evidenceStep.correspondence}</p>}
                  <p>证据强度：{evidenceStep.evidenceStrength} · 支持判定：{evidenceStep.supportAssessment}</p>
                  <div className="parallel-passage-view">
                    {overviewState.value.members.slice(0, 2).map((member, index) => {
                      const memberContent = evidenceStep.memberContent.find((item) =>
                        item.memberId === member.memberId
                      ) ?? null;
                      const workCode = index === 0
                        ? pair.evaluation.left.workCode
                        : pair.evaluation.right.workCode;
                      return (
                        <section key={member.memberId} className="parallel-passage-side" aria-label={`${member.bookLabel}比较`}>
                          <h3>{member.bookLabel}</h3>
                          {memberContent ? (
                            <>
                              <p><strong>sourceReference：</strong>{memberContent.sourceReference ?? "未登记"}</p>
                              <p><strong>observation：</strong>{memberContent.observation?.trim() || evidenceStep.focus}</p>
                              <p><strong>对应关系：</strong>{evidenceStep.correspondence?.trim() || "未登记"}</p>
                              <p><strong>supportAssessment：</strong>{evidenceStep.supportAssessment}</p>
                              <p><strong>evidenceStrength：</strong>{evidenceStep.evidenceStrength}</p>
                              <p>Work：{workCode}</p>
                            </>
                          ) : (
                            <p role="status">另一侧未提供证据</p>
                          )}
                        </section>
                      );
                    })}
                    {overviewState.value.members.length < 2 && (
                      <section className="parallel-passage-side" aria-label="另一侧比较">
                        <h3>另一侧</h3>
                        <p role="status">另一侧未提供证据</p>
                      </section>
                    )}
                  </div>
                </article>
              ) : (
                <p className="theme-relation-research-empty">当前主题没有可选择的 Step。</p>
              )}
            </section>
          </aside>
        ) : (
          <aside role="region" className="theme-research-right-column" aria-label="当前步骤详情">
            {overviewState.status === "loading" && <p role="status" className="theme-relation-research-empty">正在读取当前主题步骤……</p>}
            {overviewState.status === "empty" && <p role="status" className="theme-relation-research-empty">当前主题目录为空，暂无可显示的 Step。</p>}
            {overviewState.status === "error" && <p role="status" className="theme-relation-research-error">章节主题目录读取失败，暂无可显示的 Step。</p>}
          </aside>
        )
        }
      />
    </section>
  );
}
