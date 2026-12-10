import { useEffect, useRef, useState } from "react";
import {
  presentReviewedThemeChain,
  validateThemeChainPresentation,
} from "../../application/themeChainPresentation/index.js";
import type { ThemeChainPresentationViewState } from "../themeChainPresentation/ThemeChainPresentationState.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { SharedThemeChainResearchView } from "../themeChainPresentation/SharedThemeChainResearchView.js";

export type ReviewedThemeChainPreviewInitialization =
  | "loading"
  | "ready"
  | "empty"
  | "unavailable"
  | "error";

export function ReviewedThemeChainPresentationPreview({
  reader,
  overview,
  initialization,
  initializationError,
  onRetryInitialization,
}: {
  readonly reader?: ReviewedThemeChainReader;
  readonly overview: ReviewedThemeChainOverview | null;
  readonly initialization: ReviewedThemeChainPreviewInitialization;
  readonly initializationError?: string;
  readonly onRetryInitialization?: () => void;
}) {
  const [state, setState] = useState<ThemeChainPresentationViewState>({
    kind: "loading",
    message: "Loading Reviewed Theme Chain data…",
  });
  const [attempt, setAttempt] = useState(0);
  const [selectedNavigationItemId, setSelectedNavigationItemId] = useState<string | null>(null);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const requestGeneration = useRef(0);

  useEffect(() => {
    const generation = ++requestGeneration.current;
    let active = true;
    const isCurrent = () => active && requestGeneration.current === generation;

    if (initialization === "loading") {
      setState({ kind: "loading", message: "Loading Reviewed Theme Chain data…" });
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (initialization === "empty") {
      setState({ kind: "empty", message: "No Reviewed Theme Chain dataset is available." });
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (initialization === "unavailable" || !reader) {
      setState({ kind: "unavailable", message: "Reviewed Theme Chain data is unavailable." });
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (initialization === "error") {
      setState({
        kind: "error",
        message: initializationError ?? "Reviewed Theme Chain data could not be loaded.",
      });
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (!overview) {
      setState({ kind: "unavailable", message: "The Reviewed Theme Chain overview is unavailable." });
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (overview.chapters.length === 0) {
      setState({ kind: "empty", message: "The Reviewed Theme Chain dataset contains no chapters." });
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }

    setState({ kind: "loading", message: "Loading Reviewed Theme Chain details…" });
    const datasetId = overview.dataset.datasetId;
    void Promise.all([
      Promise.all(overview.chapters.map((chapter) =>
        reader.loadChapter(datasetId, chapter.sequenceNo))),
      reader.listNotes(datasetId),
    ])
      .then(([chapters, notes]) => {
        if (!isCurrent()) return;
        if (chapters.some((chapter) => chapter === null)) {
          setState({
            kind: "unavailable",
            message: "One or more Reviewed Theme Chain chapter details are unavailable.",
          });
          return;
        }
        const availableChapters = chapters.filter(
          (chapter): chapter is ReviewedChapterThemeDetail => chapter !== null,
        );
        const model = validateThemeChainPresentation(presentReviewedThemeChain({
          overview,
          chapterDetailsRevisionId: overview.dataset.currentRevision.revisionId,
          chapters: availableChapters,
          notes,
        }));
        if (!isCurrent()) return;
        setSelectedNavigationItemId(null);
        setSelectedStepId(null);
        setState({ kind: "ready", model });
      })
      .catch((error: unknown) => {
        if (!isCurrent()) return;
        setState({
          kind: "error",
          message: error instanceof Error
            ? error.message
            : "Reviewed Theme Chain presentation could not be created.",
        });
      });

    return () => {
      active = false;
      if (requestGeneration.current === generation) requestGeneration.current += 1;
    };
  }, [attempt, initialization, initializationError, overview, reader]);

  const model = state.kind === "ready" ? state.model : null;
  const handleSelectNavigationItem = (id: string) => {
    if (!model?.navigationItems.some((item) => item.id === id)) return;
    setSelectedNavigationItemId(id);
    setSelectedStepId(null);
  };
  const handleSelectStep = (id: string) => {
    const navigation = model?.navigationItems.find((item) =>
      item.steps.some((step) => step.id === id));
    if (!navigation) return;
    setSelectedNavigationItemId(navigation.id);
    setSelectedStepId(id);
  };
  const retry = state.kind === "error"
    ? initialization === "error"
      ? onRetryInitialization
      : () => setAttempt((value) => value + 1)
    : undefined;

  return (
    <div id="theme-chain-sidebar">
      <SharedThemeChainResearchView
        state={state}
        selectedNavigationItemId={selectedNavigationItemId}
        selectedStepId={selectedStepId}
        onSelectNavigationItem={handleSelectNavigationItem}
        onSelectStep={handleSelectStep}
        onRetry={retry}
      />
    </div>
  );
}
