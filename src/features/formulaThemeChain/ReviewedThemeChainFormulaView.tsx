import { useEffect, useMemo, useRef, useState } from "react";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
  ReviewedThemeNote,
  ReviewedThemeStep,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { ResizableThemeResearchLayout } from "./ResizableThemeResearchLayout.js";
import { ReviewedStepScriptureView } from "./ReviewedStepScriptureView.js";
import { ThemeResearchDetailColumn, ThemeResearchNavigationColumn, ThemeResearchStepsColumn } from "./ThemeResearchColumns.js";

interface ReviewedThemeChainFormulaViewProps {
  readonly datasetId: string;
  readonly reader: ReviewedThemeChainReader;
  readonly repository?: BibleRepository;
  readonly leftWorkCode?: string | null;
  readonly rightWorkCode?: string | null;
}

type LoadState =
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly overview: ReviewedThemeChainOverview }
  | { readonly status: "error"; readonly message: string };

function safeText(value: string | null | undefined): string {
  return value?.trim() || "未登记";
}

export function ReviewedThemeChainFormulaView({
  datasetId,
  reader,
  repository,
  leftWorkCode,
  rightWorkCode,
}: ReviewedThemeChainFormulaViewProps) {
  const [loadState, setLoadState] = useState<LoadState>({ status: "loading" });
  const [chapter, setChapter] = useState<ReviewedChapterThemeDetail | null>(null);
  const [notes, setNotes] = useState<readonly ReviewedThemeNote[]>([]);
  const [selectedThemeId, setSelectedThemeId] = useState<string | null>(null);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [rightView, setRightView] = useState<ThemeResearchRightView>("step-detail");
  const overviewGeneration = useRef(0);
  const chapterGeneration = useRef(0);

  useEffect(() => {
    const generation = ++overviewGeneration.current;
    ++chapterGeneration.current;
    setLoadState({ status: "loading" });
    setChapter(null);
    setNotes([]);
    setSelectedThemeId(null);
    setSelectedStepId(null);
    setRightView("step-detail");
    void (async () => {
      try {
        const overview = await reader.loadOverview(datasetId);
        if (generation !== overviewGeneration.current) return;
        if (!overview || overview.chapters.length === 0) {
          setLoadState({ status: "error", message: "当前没有可用章节主题。" });
          return;
        }
        setLoadState({ status: "ready", overview });
        const first = [...overview.chapters].sort(
          (left, right) => left.sequenceNo - right.sequenceNo,
        )[0];
        setSelectedThemeId(first?.chapterThemeId ?? null);
      } catch (error: unknown) {
        if (generation !== overviewGeneration.current) return;
        setLoadState({
          status: "error",
          message: error instanceof Error ? error.message : "主题目录读取失败。",
        });
      }
    })();
  }, [datasetId, reader]);

  const overview =
    loadState.status === "ready" ? loadState.overview : null;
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
    if (!overview || !selectedTheme) {
      setChapter(null);
      setNotes([]);
      setSelectedStepId(null);
      return;
    }
    const generation = ++chapterGeneration.current;
    setChapter(null);
    setNotes([]);
    setSelectedStepId(null);
    void (async () => {
      try {
        const [loadedChapter, loadedNotes] = await Promise.all([
          reader.loadChapter(datasetId, selectedTheme.sequenceNo),
          reader.listNotes(datasetId, selectedTheme.chapterThemeId),
        ]);
        if (generation !== chapterGeneration.current) return;
        setChapter(loadedChapter);
        setNotes(loadedNotes);
        const steps = [...(loadedChapter?.steps ?? [])].sort(
          (left, right) => left.displayOrder - right.displayOrder,
        );
        const firstOrdinary = steps.find((step) => step.rowType === "STEP");
        setSelectedStepId(firstOrdinary?.themeStepId ?? null);
      } catch (error: unknown) {
        if (generation !== chapterGeneration.current) return;
        setChapter(null);
        setNotes([]);
        setSelectedStepId(null);
      }
    })();
  }, [datasetId, reader, overview, selectedTheme?.chapterThemeId, selectedTheme?.sequenceNo]);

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
  if (loadState.status === "loading") {
    return <p role="status" className="reviewed-theme-read-status">正在读取 Reviewed Theme Chain…</p>;
  }
  if (loadState.status === "error") {
    return <p role="alert" className="reviewed-theme-read-error">{loadState.message}</p>;
  }
  if (!overview || !selectedTheme) {
    return <p role="status" className="reviewed-theme-read-status">暂无章节主题。</p>;
  }

  const incoming = chapter?.incomingTransitions ?? [];
  const leftMember = overview.members[0] ?? null;
  const rightMember = overview.members[1] ?? null;
  const unavailableStep = <p role="status">此章节主题没有普通 Step。</p>;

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
            status={chapter && ordinarySteps.length === 0 ? unavailableStep : null}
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

        {notes.length > 0 && (
          <details className="reviewed-theme-notes">
            <summary>研究说明与限制</summary>
            {notes.map((note) => (
              <p key={note.noteId}><strong>{note.title}</strong>：{note.content}</p>
            ))}
          </details>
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
                <button type="button" className="formula-workspace-open-scripture" disabled aria-describedby="reviewed-open-scripture-reason">
                  在阅读与比较中打开
                </button>
                <small id="reviewed-open-scripture-reason">尚不支持从 Reviewed Step 引用锚点跳转。</small>
              </>
            }
            scriptureContent={rightView === "step-detail" && (selectedStep ? (
              <ReviewedStepScriptureView
                key={`${selectedTheme.chapterThemeId}:${selectedStep.themeStepId}`}
                step={selectedStep}
                overview={overview}
                repository={repository}
                leftWorkCode={leftMember?.workCode ?? leftWorkCode ?? null}
                rightWorkCode={rightMember?.workCode ?? rightWorkCode ?? null}
              />
            ) : unavailableStep)}
            comparisonContent={rightView === "parallel-passage" && (selectedStep ? (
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
            ) : unavailableStep)}
          />
        }
      />
    </section>
  );
}
