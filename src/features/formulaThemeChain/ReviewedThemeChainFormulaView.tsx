import { useEffect, useMemo, useRef, useState } from "react";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import { bookChapterToAbsoluteChapter } from "../../core/scripture/chapterCoordinates.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeMember,
  ReviewedThemeNote,
  ReviewedThemeReferenceKind,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { FormulaScriptureNavigationRequest } from "./ThemeResearchPane.js";
import { ResizableThemeResearchLayout } from "./ResizableThemeResearchLayout.js";
import { ReviewedStepScriptureView } from "./ReviewedStepScriptureView.js";
import { ThemeResearchDetailColumn, ThemeResearchNavigationColumn, ThemeResearchStepsColumn } from "./ThemeResearchColumns.js";

interface ReviewedThemeChainFormulaViewProps {
  readonly datasetId: string;
  readonly reader: ReviewedThemeChainReader;
  readonly repository?: BibleRepository;
  readonly leftWorkCode?: string | null;
  readonly rightWorkCode?: string | null;
  readonly onOpenReadingAndComparison?: (request: FormulaScriptureNavigationRequest) => void;
}

type LoadState =
  | { readonly status: "loading"; readonly datasetId: string }
  | { readonly status: "ready"; readonly datasetId: string; readonly overview: ReviewedThemeChainOverview }
  | { readonly status: "error"; readonly datasetId: string; readonly message: string };

type ChapterLoadState =
  | { readonly status: "loading"; readonly datasetId: string; readonly chapterThemeId: string | null }
  | {
      readonly status: "ready";
      readonly datasetId: string;
      readonly chapterThemeId: string;
      readonly chapter: ReviewedChapterThemeDetail;
    }
  | {
      readonly status: "error";
      readonly datasetId: string;
      readonly chapterThemeId: string;
      readonly message: string;
    };

type NotesLoadState =
  | {
      readonly status: "loading";
      readonly datasetId: string;
      readonly chapterThemeId: string;
    }
  | {
      readonly status: "ready";
      readonly datasetId: string;
      readonly chapterThemeId: string;
      readonly notes: readonly ReviewedThemeNote[];
    }
  | {
      readonly status: "error";
      readonly datasetId: string;
      readonly chapterThemeId: string;
      readonly message: string;
    };

type StepNavigationAnchor =
  | {
      readonly status: "ready";
      readonly pane: FormulaScriptureNavigationRequest["left"];
      readonly isMultiRange: boolean;
    }
  | { readonly status: "missing" }
  | { readonly status: "unavailable" };

function safeText(value: string | null | undefined): string {
  return value?.trim() || "未登记";
}

function isPositiveInteger(value: number | null): value is number {
  return value !== null && Number.isSafeInteger(value) && value > 0;
}

function isNavigableReferenceKind(kind: ReviewedThemeReferenceKind): boolean {
  return kind === "VERSE" ||
    kind === "VERSE_RANGE" ||
    kind === "MULTI_RANGE" ||
    kind === "WHOLE_CHAPTER";
}

function selectStepNavigationAnchor(
  step: ReviewedThemeStep,
  member: ReviewedThemeMember,
  fallbackWorkCode: string | null | undefined,
): StepNavigationAnchor {
  const memberContent = step.memberContent.find((item) => item.memberId === member.memberId);
  if (!memberContent) return { status: "missing" };
  if (memberContent.referenceKind === "NONE") return { status: "missing" };
  if (!isNavigableReferenceKind(memberContent.referenceKind)) {
    return { status: "unavailable" };
  }
  if (memberContent.anchors.length === 0) return { status: "missing" };

  const anchors = [...memberContent.anchors].sort((left, right) => left.anchorOrder - right.anchorOrder);
  for (const anchor of anchors) {
    const workCode = anchor.workCode ?? member.workCode ?? fallbackWorkCode ?? null;
    const book = CANONICAL_BOOKS.find((candidate) =>
      candidate.osisId === anchor.bookCode ||
      candidate.abbreviation === anchor.bookCode ||
      candidate.title === anchor.bookCode
    );
    if (!workCode?.trim() || !book || anchor.startChapter !== anchor.endChapter) continue;

    const absoluteChapter = bookChapterToAbsoluteChapter(book.bookNumber, anchor.startChapter);
    if (!absoluteChapter.valid) continue;

    let requestedVerseRange: FormulaScriptureNavigationRequest["left"]["requestedVerseRange"];
    if (memberContent.referenceKind === "WHOLE_CHAPTER") {
      requestedVerseRange = null;
    } else if (memberContent.referenceKind === "VERSE") {
      if (!isPositiveInteger(anchor.startVerse)) continue;
      requestedVerseRange = {
        verseStart: anchor.startVerse,
        verseEnd: anchor.startVerse,
      };
    } else {
      if (!isPositiveInteger(anchor.startVerse) ||
          !isPositiveInteger(anchor.endVerse) ||
          anchor.endVerse < anchor.startVerse) {
        continue;
      }
      requestedVerseRange = {
        verseStart: anchor.startVerse,
        verseEnd: anchor.endVerse,
      };
    }

    return {
      status: "ready",
      pane: {
        workCode,
        absoluteChapterNumber: absoluteChapter.value,
        requestedVerseRange,
      },
      isMultiRange: memberContent.referenceKind === "MULTI_RANGE",
    };
  }
  return { status: "unavailable" };
}

export function ReviewedThemeChainFormulaView({
  datasetId,
  reader,
  repository,
  leftWorkCode,
  rightWorkCode,
  onOpenReadingAndComparison,
}: ReviewedThemeChainFormulaViewProps) {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading", datasetId });
  const [chapterState, setChapterState] = useState<ChapterLoadState>({
    status: "loading",
    datasetId,
    chapterThemeId: null,
  });
  const [notesState, setNotesState] = useState<NotesLoadState>({
    status: "loading",
    datasetId,
    chapterThemeId: "",
  });
  const [chapterRetryToken, setChapterRetryToken] = useState(0);
  const [notesRetryToken, setNotesRetryToken] = useState(0);
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [rightView, setRightView] = useState<ThemeResearchRightView>("step-detail");
  const [overviewRetryToken, setOverviewRetryToken] = useState(0);
  const overviewGeneration = useRef(0);
  const chapterGeneration = useRef(0);
  const notesGeneration = useRef(0);
  const retryingOverviewDatasetId = useRef<string | null>(null);
  const retryingChapterIdentity = useRef<{ datasetId: string; chapterThemeId: string } | null>(null);
  const retryingNotesIdentity = useRef<{ datasetId: string; chapterThemeId: string } | null>(null);

  useEffect(() => {
    const generation = ++overviewGeneration.current;
    if (retryingOverviewDatasetId.current !== datasetId) {
      retryingOverviewDatasetId.current = null;
    }
    ++chapterGeneration.current;
    ++notesGeneration.current;
    setLoadState({ status: "loading", datasetId });
    setChapterState({ status: "loading", datasetId, chapterThemeId: null });
    setSelectedThemeId(null);
    setSelectedStepId(null);
    setRightView("step-detail");
    void (async () => {
      try {
        const overview = await reader.loadOverview(datasetId);
        if (generation !== overviewGeneration.current) return;
        if (retryingOverviewDatasetId.current === datasetId) {
          retryingOverviewDatasetId.current = null;
        }
        if (!overview || overview.chapters.length === 0) {
          setLoadState({ status: "error", datasetId, message: "当前没有可用章节主题。" });
          return;
        }
        setLoadState({ status: "ready", datasetId, overview });
        const first = [...overview.chapters].sort(
          (left, right) => left.sequenceNo - right.sequenceNo,
        )[0];
        setSelectedThemeId(first?.chapterThemeId ?? null);
      } catch (error: unknown) {
        if (generation !== overviewGeneration.current) return;
        if (retryingOverviewDatasetId.current === datasetId) {
          retryingOverviewDatasetId.current = null;
        }
        setLoadState({
          status: "error",
          datasetId,
          message: error instanceof Error ? error.message : "未知错误",
        });
      }
    })();
    return () => {
      if (overviewGeneration.current === generation) {
        overviewGeneration.current += 1;
      }
    };
  }, [datasetId, reader, overviewRetryToken]);

  const activeLoadState: LoadState =
    loadState.datasetId === datasetId ? loadState : { status: "loading", datasetId };
  const isRetryingOverview =
    activeLoadState.status === "loading" &&
    retryingOverviewDatasetId.current === datasetId;
  const overview =
    activeLoadState.status === "ready" ? activeLoadState.overview : null;
  const orderedThemes = useMemo(
    () => overview
      ? [...overview.chapters].sort((left, right) => left.sequenceNo - right.sequenceNo)
      : [],
    [overview],
  );
  const selectedTheme =
    orderedThemes.find((theme) => theme.chapterThemeId === selectedThemeId) ??
    orderedThemes[0] ??
    null;

  useEffect(() => {
    const generation = ++chapterGeneration.current;
    retryingNotesIdentity.current = null;
    if (!overview || !selectedTheme) {
      retryingChapterIdentity.current = null;
      setChapterState({ status: "loading", datasetId, chapterThemeId: null });
      setSelectedStepId(null);
    } else {
      const chapterThemeId = selectedTheme.chapterThemeId;
      const isRetry = retryingChapterIdentity.current?.datasetId === datasetId &&
        retryingChapterIdentity.current.chapterThemeId === chapterThemeId;
      if (!isRetry) retryingChapterIdentity.current = null;
      setChapterState({
        status: "loading",
        datasetId,
        chapterThemeId,
      });
      setSelectedStepId(null);
      void (async () => {
        try {
          const loadedChapter = await reader.loadChapter(datasetId, selectedTheme.sequenceNo);
          if (generation !== chapterGeneration.current) return;
          if (!loadedChapter) {
            retryingChapterIdentity.current = null;
            setChapterState({
              status: "error",
              datasetId,
              chapterThemeId,
              message: "当前章节主题不存在。",
            });
            return;
          }
          if (loadedChapter.sequenceNo !== selectedTheme.sequenceNo) {
            retryingChapterIdentity.current = null;
            setChapterState({
              status: "error",
              datasetId,
              chapterThemeId,
              message: "读取的章节主题与当前选择不一致。",
            });
            return;
          }
          retryingChapterIdentity.current = null;
          setChapterState({
            status: "ready",
            datasetId,
            chapterThemeId,
            chapter: loadedChapter,
          });
          const steps = [...loadedChapter.steps].sort(
            (left, right) => left.displayOrder - right.displayOrder,
          );
          const firstOrdinary = steps.find((step) => step.rowType === "STEP");
          setSelectedStepId(firstOrdinary?.themeStepId ?? null);
        } catch (error: unknown) {
          if (generation !== chapterGeneration.current) return;
          retryingChapterIdentity.current = null;
          setSelectedStepId(null);
          setChapterState({
            status: "error",
            datasetId,
            chapterThemeId,
            message: error instanceof Error ? error.message : "未知错误",
          });
        }
      })();
    }
    return () => {
      if (chapterGeneration.current === generation) {
        chapterGeneration.current += 1;
      }
    };
  }, [
    datasetId,
    reader,
    overview,
    selectedTheme?.chapterThemeId,
    selectedTheme?.sequenceNo,
    chapterRetryToken,
  ]);

  useEffect(() => {
    if (!overview || !selectedTheme) return;
    const generation = ++notesGeneration.current;
    const chapterThemeId = selectedTheme.chapterThemeId;
    setNotesState({ status: "loading", datasetId, chapterThemeId });
    void (async () => {
      try {
        const notes = await reader.listNotes(datasetId, chapterThemeId);
        if (generation !== notesGeneration.current) return;
        if (
          retryingNotesIdentity.current?.datasetId === datasetId &&
          retryingNotesIdentity.current.chapterThemeId === chapterThemeId
        ) {
          retryingNotesIdentity.current = null;
        }
        setNotesState({ status: "ready", datasetId, chapterThemeId, notes });
      } catch (error: unknown) {
        if (generation !== notesGeneration.current) return;
        if (
          retryingNotesIdentity.current?.datasetId === datasetId &&
          retryingNotesIdentity.current.chapterThemeId === chapterThemeId
        ) {
          retryingNotesIdentity.current = null;
        }
        setNotesState({
          status: "error",
          datasetId,
          chapterThemeId,
          message: error instanceof Error ? error.message : "未知错误",
        });
      }
    })();
    return () => {
      if (notesGeneration.current === generation) {
        notesGeneration.current += 1;
      }
    };
  }, [datasetId, reader, overview, selectedTheme?.chapterThemeId, notesRetryToken]);

  const currentChapterState: ChapterLoadState =
    selectedTheme &&
    chapterState.datasetId === datasetId &&
    chapterState.chapterThemeId === selectedTheme.chapterThemeId
      ? chapterState
      : { status: "loading", datasetId, chapterThemeId: selectedTheme?.chapterThemeId ?? null };
  const chapter = currentChapterState.status === "ready" ? currentChapterState.chapter : null;
  const isRetryingChapter =
    currentChapterState.status === "loading" &&
    retryingChapterIdentity.current?.datasetId === datasetId &&
    retryingChapterIdentity.current.chapterThemeId === selectedTheme?.chapterThemeId;
  const currentNotesState =
    selectedTheme &&
    notesState.datasetId === datasetId &&
    notesState.chapterThemeId === selectedTheme.chapterThemeId
      ? notesState
      : null;
  const isRetryingNotes =
    currentNotesState?.status === "loading" &&
    retryingNotesIdentity.current?.datasetId === datasetId &&
    retryingNotesIdentity.current.chapterThemeId === selectedTheme?.chapterThemeId;
  const steps = useMemo(
    () => [...(chapter?.steps ?? [])].sort((left, right) => left.displayOrder - right.displayOrder),
    [chapter],
  );
  const ordinarySteps = steps.filter((step) => step.rowType === "STEP");
  const counterevidenceSteps = steps.filter((step) =>
    step.rowType === "COUNTEREVIDENCE" || step.rowType === "LIMITATION"
  );
  const progressionSteps = steps.filter((step) => step.rowType === "PROGRESSION");
  const selectedStep =
    ordinarySteps.find((step) => step.themeStepId === selectedStepId) ??
    ordinarySteps[0] ??
    null;
  if (activeLoadState.status === "loading") {
    if (isRetryingOverview) {
      return (
        <section role="status" aria-live="polite" className="reviewed-theme-read-status">
          <p>正在重试主题目录…</p>
          <button type="button" disabled>正在重试主题目录…</button>
        </section>
      );
    }
    return <p role="status" className="reviewed-theme-read-status">正在读取 Reviewed Theme Chain…</p>;
  }
  if (activeLoadState.status === "error") {
    return (
      <section role="alert" className="reviewed-theme-read-error">
        <p>Reviewed Theme Chain主题目录读取失败：{activeLoadState.message}</p>
        <button
          type="button"
          onClick={() => {
            if (
              activeLoadState.status !== "error" ||
              retryingOverviewDatasetId.current === datasetId
            ) {
              return;
            }
            retryingOverviewDatasetId.current = datasetId;
            setLoadState({ status: "loading", datasetId });
            setOverviewRetryToken((value) => value + 1);
          }}
        >
          重试主题目录
        </button>
      </section>
    );
  }
  if (!overview || !selectedTheme) {
    return <p role="status" className="reviewed-theme-read-status">暂无章节主题。</p>;
  }

  const incoming = chapter?.incomingTransitions ?? [];
  const chapterStatus = currentChapterState.status === "loading"
    ? <p role="status">正在读取当前章节主题…</p>
    : null;
  const chapterRightStatus = currentChapterState.status === "error"
    ? <p role="status">当前章节主题未读取，无法显示此Step。</p>
    : chapterStatus;
  const chapterCenterStatus = currentChapterState.status === "error"
    ? <div role="alert">
        <p>当前章节主题读取失败：{currentChapterState.message}</p>
        <button
          type="button"
          onClick={() => {
            if (currentChapterState.status !== "error" || !selectedTheme) return;
            retryingChapterIdentity.current = {
              datasetId,
              chapterThemeId: selectedTheme.chapterThemeId,
            };
            setChapterState({
              status: "loading",
              datasetId,
              chapterThemeId: selectedTheme.chapterThemeId,
            });
            setSelectedStepId(null);
            setChapterRetryToken((value) => value + 1);
          }}
        >
          重试当前章节
        </button>
      </div>
    : isRetryingChapter
      ? <div role="status" aria-live="polite">
          <p aria-live="polite">正在重试当前章节…</p>
          <button type="button" disabled>正在重试当前章节…</button>
        </div>
      : chapterStatus;
  const leftMember = overview.members[0] ?? null;
  const rightMember = overview.members[1] ?? null;
  const unavailableStep = <p role="status">此章节主题没有普通 Step。</p>;
  const leftNavigation = selectedStep && leftMember
    ? selectStepNavigationAnchor(selectedStep, leftMember, leftWorkCode)
    : { status: "missing" as const };
  const rightNavigation = selectedStep && rightMember
    ? selectStepNavigationAnchor(selectedStep, rightMember, rightWorkCode)
    : { status: "missing" as const };
  const navigationRequest =
    leftNavigation.status === "ready" && rightNavigation.status === "ready"
      ? { left: leftNavigation.pane, right: rightNavigation.pane }
      : null;
  const navigationReasons: string[] = [];
  if (!leftMember || !rightMember ||
      leftNavigation.status === "missing" ||
      rightNavigation.status === "missing") {
    navigationReasons.push("当前Step没有两侧正式Anchor。");
  }
  if (leftNavigation.status === "unavailable") {
    navigationReasons.push("左侧Anchor不可导航。");
  }
  if (rightNavigation.status === "unavailable") {
    navigationReasons.push("右侧Anchor不可导航。");
  }
  if (!onOpenReadingAndComparison) {
    navigationReasons.push("当前运行环境没有阅读与比较导航能力。");
  }
  const hasMultiRange =
    leftNavigation.status === "ready" && leftNavigation.isMultiRange ||
    rightNavigation.status === "ready" && rightNavigation.isMultiRange;
  const navigationDescriptionIds = [
    navigationReasons.length > 0 ? "reviewed-open-scripture-reason" : null,
    hasMultiRange ? "reviewed-open-scripture-multirange" : null,
  ].filter((id): id is string => id !== null);

  return (
    <section className="theme-research-pane" aria-label="Reviewed 主题链公式工作区">
      <ResizableThemeResearchLayout
        left={
          <ThemeResearchNavigationColumn
            chains={[{
              id: overview.dataset.datasetId,
              chainTitle: overview.dataset.title || "Reviewed Theme Chain",
              chainMetadata: [`Revision ${overview.dataset.currentRevision.revisionNumber}`, overview.dataset.currentRevision.publicationStatus],
            }]}
            themes={orderedThemes.map((theme) => ({
              id: theme.chapterThemeId, sequenceNo: theme.sequenceNo, label: theme.themeShortLabel || theme.themeName,
            }))}
            selectedThemeId={selectedTheme.chapterThemeId}
            onThemeChange={setSelectedThemeId}
          />
        }
        center={
          <ThemeResearchStepsColumn
            theme={{
              number: selectedTheme.sequenceNo,
              title: selectedTheme.themeName,
              question: selectedTheme.commonQuestion,
              status: chapter?.researchStatus ?? selectedTheme.researchStatus,
            }}
            steps={ordinarySteps.map((step) => ({
              id: step.themeStepId,
              step: { title: step.focus, type: step.rowType, number: step.stepNo ?? step.displayOrder },
              selected: selectedStep?.themeStepId === step.themeStepId,
              extras: `证据强度：${safeText(step.strengthLabel ?? step.evidenceStrength)} · 支持判定：${safeText(step.supportAssessment)}`,
              onSelect: () => setSelectedStepId(step.themeStepId),
            }))}
            status={chapterCenterStatus ?? (chapter && ordinarySteps.length === 0 ? unavailableStep : null)}
            extensions={<>
          {chapter && chapter.memberContent.length > 0 && (
            <details key={selectedTheme.chapterThemeId} className="theme-research-member-summaries">
              <summary>两侧章概要</summary>
              {chapter.memberContent.map((memberContent) => {
                const member = overview.members.find((item) => item.memberId === memberContent.memberId);
                const label = member?.bookLabel || member?.memberKey || "未登记译本";
                return (
                  <section key={memberContent.chapterMemberId}>
                    <h4>{label}第{memberContent.chapterNumber}章</h4>
                    <p>{safeText(memberContent.summary)}</p>
                    {memberContent.actionChain && (
                      <p><strong>行动链：</strong>{memberContent.actionChain}</p>
                    )}
                  </section>
                );
              })}
            </details>
          )}
          <p><strong>研究置信度：</strong>{chapter?.researchConfidence ?? selectedTheme.researchConfidence}</p>
          {incoming.map((transition) => (
            <p key={transition.transitionId}>
              <strong>承接上一章：</strong>{safeText(transition.transitionLabel)}
              {transition.explanation ? ` · ${transition.explanation}` : ""}
            </p>
          ))}

        {(counterevidenceSteps.length > 0 || chapter?.boundaryCounterevidence?.trim()) && (
          <section className="reviewed-theme-counterevidence" aria-label="反证与限制">
            <h3>反证与限制</h3>
            {chapter?.boundaryCounterevidence?.trim() && (
              <p><strong>章节边界限制：</strong>{chapter.boundaryCounterevidence}</p>
            )}
            {counterevidenceSteps.map((step) => (
              <article key={step.themeStepId}>
                <h4>{step.rowType === "LIMITATION" ? "限制" : "反证"}</h4>
                <p>{step.focus}</p>
                {step.anomaly && <p><strong>异常：</strong>{step.anomaly}</p>}
              </article>
            ))}
          </section>
        )}

        {progressionSteps.length > 0 && (
          <section className="reviewed-theme-progression" aria-label="主题推进">
            <h3>主题推进</h3>
            {progressionSteps.map((step) => (
              <article key={step.themeStepId}>
                <h4>承接下一章</h4>
                <p>{step.focus}</p>
              </article>
            ))}
          </section>
        )}

        {chapter && (
          <>
            {currentNotesState?.status === "error" && (
              <p role="status" className="reviewed-theme-read-error" aria-live="polite">
                研究说明与限制读取失败：{currentNotesState.message}
              </p>
            )}
            {isRetryingNotes && (
              <p role="status" aria-live="polite">正在重试研究说明…</p>
            )}
            {(currentNotesState?.status === "error" ||
              isRetryingNotes) && (
              <button
                type="button"
                disabled={currentNotesState.status === "loading"}
                onClick={() => {
                  if (currentNotesState.status !== "error") return;
                  retryingNotesIdentity.current = {
                    datasetId,
                    chapterThemeId: selectedTheme.chapterThemeId,
                  };
                  setNotesState({
                    status: "loading",
                    datasetId,
                    chapterThemeId: selectedTheme.chapterThemeId,
                  });
                  setNotesRetryToken((value) => value + 1);
                }}
              >
                {isRetryingNotes ? "正在重试研究说明…" : "重试研究说明"}
              </button>
            )}
            {currentNotesState?.status === "ready" && currentNotesState.notes.length > 0 && (
              <details className="reviewed-theme-notes">
                <summary>研究说明与限制</summary>
                {currentNotesState.notes.map((note) => (
                  <p key={note.noteId}><strong>{note.title}</strong>：{note.content}</p>
                ))}
              </details>
            )}
          </>
        )}
            </>}
          />
        }
        right={
          <ThemeResearchDetailColumn
            view={rightView}
            onViewChange={setRightView}
            step={selectedStep && {
              title: selectedStep.focus, type: selectedStep.rowType,
              number: selectedStep.stepNo ?? selectedStep.displayOrder, correspondence: selectedStep.correspondence,
            }}
            stepSummaryExtras={selectedStep && <>
              <p><strong>证据强度：</strong>{safeText(selectedStep.strengthLabel ?? selectedStep.evidenceStrength)}</p>
              <p><strong>支持判定：</strong>{safeText(selectedStep.supportAssessment)}</p>
              {selectedStep.interpretation && <p><strong>研究说明：</strong>{selectedStep.interpretation}</p>}
              {selectedStep.anomaly && <p><strong>异常或限制：</strong>{selectedStep.anomaly}</p>}
            </>}
            openAction={
              <>
                <button
                  type="button"
                  className="formula-workspace-open-scripture"
                  disabled={!navigationRequest || !onOpenReadingAndComparison}
                  aria-describedby={navigationDescriptionIds.length > 0
                    ? navigationDescriptionIds.join(" ")
                    : undefined}
                  onClick={() => {
                    if (navigationRequest) onOpenReadingAndComparison?.(navigationRequest);
                  }}
                >
                  在阅读与比较中打开
                </button>
                {navigationReasons.length > 0 && (
                  <small id="reviewed-open-scripture-reason">{navigationReasons.join(" ")}</small>
                )}
                {hasMultiRange && (
                  <small id="reviewed-open-scripture-multirange">多段引用默认打开第一段。</small>
                )}
              </>
            }
            scriptureContent={rightView === "step-detail" && (chapterRightStatus ?? (selectedStep ? (
              <ReviewedStepScriptureView
                key={`${selectedTheme.chapterThemeId}:${selectedStep.themeStepId}`}
                step={selectedStep}
                overview={overview}
                repository={repository}
                leftWorkCode={leftMember?.workCode ?? leftWorkCode ?? null}
                rightWorkCode={rightMember?.workCode ?? rightWorkCode ?? null}
              />
            ) : unavailableStep))}
            comparisonContent={rightView === "parallel-passage" && (chapterRightStatus ?? (selectedStep ? (
              <div className="parallel-passage-view">
                {overview.members.map((member) => {
                  const content = selectedStep.memberContent.find((item) => item.memberId === member.memberId);
                  const label = member.bookLabel || member.memberKey;
                  return (
                    <section key={member.memberId} className="parallel-passage-side" aria-label={label}>
                      <h3>{label}</h3>
                      <p><strong>研究观察：</strong>{safeText(content?.observation)}</p>
                      {content?.sourceReference && <p><strong>经文引用：</strong>{content.sourceReference}</p>}
                    </section>
                  );
                })}
              </div>
            ) : unavailableStep))}
          />
        }
      />
    </section>
  );
}
