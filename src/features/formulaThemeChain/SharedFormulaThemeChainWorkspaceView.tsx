import { useEffect, useRef, useState } from "react";
import type { FormulaChapterPairDetail } from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import {
  presentNativeThemeChain,
  presentReviewedThemeChain,
  validateThemeChainPresentation,
} from "../../application/themeChainPresentation/index.js";
import type { ThemeChainPresentationViewState } from "../themeChainPresentation/ThemeChainPresentationState.js";
import { SharedThemeChainResearchView } from "../themeChainPresentation/SharedThemeChainResearchView.js";
import type { ThemeChainScriptureNavigationHandler } from "../themeChainPresentation/ThemeChainScriptureGroups.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import { findReviewedThemeDatasetIdForFormula } from "../../application/formulaThemeChain/formulaReviewedThemeChainRegistry.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";

export interface SharedFormulaThemeChainWorkspaceViewProps {
  readonly formulaExpression: string;
  readonly reader: ReviewedThemeChainReader;
  readonly reviewedDatasetId?: string | null;
  readonly pairDetail?: FormulaChapterPairDetail | null;
  readonly pairDetailStatus?: "idle" | "loading" | "ready" | "error" | "unavailable";
  readonly pairDetailError?: string;
  readonly onRetryLoad?: () => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly repository?: BibleRepository;
}

export function SharedFormulaThemeChainWorkspaceView({
  formulaExpression,
  reader,
  reviewedDatasetId,
  pairDetail,
  pairDetailStatus = "idle",
  pairDetailError,
  onRetryLoad,
  onOpenScriptureReference,
  repository,
}: SharedFormulaThemeChainWorkspaceViewProps) {
  const { t } = useInterfaceLanguage();
  const identity = formulaExpression === "n+755"
    ? `native:${pairDetail?.evaluation.id ?? "missing"}`
    : `reviewed:${reviewedDatasetId ?? findReviewedThemeDatasetIdForFormula(formulaExpression) ?? "missing"}`;
  const [attempt, setAttempt] = useState(0);
  const [selectedNavigationItemId, setSelectedNavigationItemId] = useState<string | null>(null);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const [stored, setStored] = useState<{
    readonly identity: string;
    readonly attempt: number;
    readonly state: ThemeChainPresentationViewState;
  } | null>(null);
  const generation = useRef(0);
  const state = stored?.identity === identity && stored.attempt === attempt
    ? stored.state
    : formulaExpression === "n+755" && !pairDetail && pairDetailStatus === "loading"
      ? { kind: "loading", message: "正在读取所选章节对的主题详情…" } as const
      : formulaExpression === "n+755" && !pairDetail
        ? { kind: "empty", message: "N+755 尚无可用章节对主题链。" } as const
        : { kind: "loading", message: "正在加载主题链呈现…" } as const;
  const stateWithPairStatus: ThemeChainPresentationViewState =
    formulaExpression === "n+755"
      ? pairDetailStatus === "loading"
        ? { kind: "loading", message: "正在读取所选章节对的主题详情…" }
        : pairDetailStatus === "error"
          ? { kind: "error", message: pairDetailError ?? "章节对主题详情读取失败。" }
          : pairDetailStatus === "unavailable"
            ? { kind: "unavailable", message: "章节对主题详情读取能力尚不可用。" }
            : state
      : state;

  useEffect(() => {
    const currentGeneration = ++generation.current;
    setSelectedNavigationItemId(null);
    setSelectedStepId(null);

    const publish = (nextState: ThemeChainPresentationViewState) => {
      if (generation.current !== currentGeneration) return;
      setStored({ identity, attempt, state: nextState });
    };

    const load = async () => {
      publish({ kind: "loading", message: "正在加载主题链呈现…" });
      try {
        if (formulaExpression === "n+755" && pairDetailStatus === "loading") {
          publish({ kind: "loading", message: "正在读取所选章节对的主题详情…" });
          return;
        }
        if (formulaExpression === "n+755" && pairDetailStatus === "error") {
          publish({ kind: "error", message: pairDetailError ?? "章节对主题详情读取失败。" });
          return;
        }
        if (formulaExpression === "n+755" && pairDetailStatus === "unavailable") {
          publish({ kind: "unavailable", message: "章节对主题详情读取能力尚不可用。" });
          return;
        }
        if (formulaExpression === "n+755") {
          if (!pairDetail) {
            publish({ kind: "empty", message: "N+755 尚无可用章节对主题链。" });
            return;
          }
          const datasets = await reader.listDatasets();
          if (generation.current !== currentGeneration) return;
          const dataset = datasets.find((candidate) =>
            candidate.currentRevision.revisionId === pairDetail.evaluation.sourceThemeChainRevisionId
          );
          if (!dataset) {
            publish({
              kind: "unavailable",
              message: "N+755 找不到与章节对来源 Revision 匹配的主题链数据。",
            });
            return;
          }
          const overview = await reader.loadOverview(dataset.datasetId);
          if (generation.current !== currentGeneration) return;
          if (!overview) {
            publish({ kind: "unavailable", message: "N+755 主题链目录不可用。" });
            return;
          }
          const notes = await reader.listNotes(dataset.datasetId, pairDetail.chapterDetail.chapterThemeId);
          if (generation.current !== currentGeneration) return;
          const model = validateThemeChainPresentation(presentNativeThemeChain({
            kind: "chapter-pair",
            detail: pairDetail,
            expectedDatasetId: dataset.datasetId,
            expectedRevisionId: pairDetail.evaluation.sourceThemeChainRevisionId,
            chapterDetailRevisionId: overview.dataset.currentRevision.revisionId,
            expectedChapterThemeId: pairDetail.chapterDetail.chapterThemeId,
            overview,
            datasetNotes: notes,
          }));
          setSelectedNavigationItemId(model.navigationItems[0]?.id ?? null);
          setSelectedStepId(null);
          publish({ kind: "ready", model });
          return;
        }

        const datasetId = reviewedDatasetId ??
          findReviewedThemeDatasetIdForFormula(formulaExpression);
        if (!datasetId) {
          publish({ kind: "empty", message: "N+737 尚无可用 Reviewed Theme Chain 数据集。" });
          return;
        }
        const overview = await reader.loadOverview(datasetId);
        if (generation.current !== currentGeneration) return;
        if (!overview || overview.chapters.length === 0) {
          publish({ kind: "empty", message: "N+737 当前没有可用章节主题。" });
          return;
        }
        const chapters = await Promise.all(
          overview.chapters
            .slice()
            .sort((left, right) => left.sequenceNo - right.sequenceNo)
            .map((chapter) => reader.loadChapter(datasetId, chapter.sequenceNo)),
        );
        if (generation.current !== currentGeneration) return;
        const availableChapters = chapters.filter((chapter) => chapter !== null);
        if (availableChapters.length === 0) {
          publish({ kind: "empty", message: "N+737 当前没有可用章节详情。" });
          return;
        }
        const notes = await reader.listNotes(datasetId);
        if (generation.current !== currentGeneration) return;
        const model = validateThemeChainPresentation(presentReviewedThemeChain({
          overview,
          chapterDetailsRevisionId: overview.dataset.currentRevision.revisionId,
          chapters: availableChapters,
          notes,
        }));
        setSelectedNavigationItemId(model.navigationItems[0]?.id ?? null);
        setSelectedStepId(null);
        publish({ kind: "ready", model });
      } catch (error: unknown) {
        if (generation.current !== currentGeneration) return;
        publish({
          kind: "error",
          message: error instanceof Error
            ? `主题链加载失败：${error.message}`
            : "主题链加载失败。",
        });
      }
    };

    void load();
    return () => {
      if (generation.current === currentGeneration) generation.current += 1;
    };
  }, [attempt, identity, formulaExpression, pairDetail, pairDetailStatus, pairDetailError, reader, reviewedDatasetId]);

  const modelReady = stateWithPairStatus.kind === "ready";
  const selectedNavigation = modelReady
    ? stateWithPairStatus.model.navigationItems.find((item) => item.id === selectedNavigationItemId) ??
      stateWithPairStatus.model.navigationItems[0]
    : null;
  const effectiveSelectedNavigationItemId = modelReady
    ? selectedNavigation?.id ?? null
    : null;
  const selectedStep = modelReady
    ? selectedNavigation?.steps.find((step) => step.id === selectedStepId) ?? null
    : null;

  return (
    <section aria-label={`${formulaExpression} ${t("themeChain.workspaceAria")}`}>
      <SharedThemeChainResearchView
        state={stateWithPairStatus}
        selectedNavigationItemId={effectiveSelectedNavigationItemId}
        selectedStepId={selectedStep?.id ?? null}
        onSelectNavigationItem={(id) => {
          setSelectedNavigationItemId(id);
          setSelectedStepId(null);
        }}
        onSelectStep={setSelectedStepId}
        onOpenScriptureReference={onOpenScriptureReference}
        repository={repository}
        onRetry={() => {
          setAttempt((value) => value + 1);
          onRetryLoad?.();
        }}
      />
    </section>
  );
}
