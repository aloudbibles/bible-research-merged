import { useEffect, useMemo, useRef, useState } from "react";
import {
  presentReviewedThemeChain,
  presentReviewedThemeChainV3,
  validateThemeChainPresentation,
} from "../../application/themeChainPresentation/index.js";
import type { BrowserReviewedThemeChainV3Runtime } from "../../platform/browser/createBrowserReviewedThemeChainV3Runtime.js";
import type { ThemeChainPresentationViewState } from "../themeChainPresentation/ThemeChainPresentationState.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
} from "../../core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { SharedThemeChainResearchView } from "../themeChainPresentation/SharedThemeChainResearchView.js";
import type { ThemeChainScriptureNavigationHandler } from "../themeChainPresentation/ThemeChainScriptureGroups.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";

export type ReviewedThemeChainPreviewInitialization =
  | "loading"
  | "ready"
  | "empty"
  | "unavailable"
  | "error";

function stateBeforeRequestEffect(
  initialization: ReviewedThemeChainPreviewInitialization,
  reader: ReviewedThemeChainReader | undefined,
  overview: ReviewedThemeChainOverview | null,
): ThemeChainPresentationViewState {
  if (initialization === "loading") {
    return { kind: "loading", message: "Loading Reviewed Theme Chain data…" };
  }
  if (initialization === "empty") {
    return { kind: "empty", message: "No Reviewed Theme Chain dataset is available." };
  }
  if (initialization === "unavailable" || !reader) {
    return { kind: "unavailable", message: "Reviewed Theme Chain data is unavailable." };
  }
  if (initialization === "error") {
    return { kind: "error", message: "Reviewed Theme Chain data could not be loaded." };
  }
  if (!overview) {
    return { kind: "unavailable", message: "The Reviewed Theme Chain overview is unavailable." };
  }
  if (overview.chapters.length === 0) {
    return { kind: "empty", message: "The Reviewed Theme Chain dataset contains no chapters." };
  }
  return { kind: "loading", message: "Loading Reviewed Theme Chain details…" };
}

export function ReviewedThemeChainPresentationPreview({
  reader,
  overview,
  initialization,
  v3Runtime,
  onRetryInitialization,
  onOpenScriptureReference,
  repository,
}: {
  readonly reader?: ReviewedThemeChainReader;
  readonly overview: ReviewedThemeChainOverview | null;
  readonly initialization: ReviewedThemeChainPreviewInitialization;
  readonly v3Runtime?: BrowserReviewedThemeChainV3Runtime;
  readonly onRetryInitialization?: () => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly repository?: BibleRepository;
}) {
  const [attempt, setAttempt] = useState(0);
  const [selectedV3Profile, setSelectedV3Profile] = useState<
    "MARK_2KINGS_LEGACY_V2" | "LUKE_1SAMUEL_V2"
  >("MARK_2KINGS_LEGACY_V2");
  const [selectedNavigationItemId, setSelectedNavigationItemId] = useState<string | null>(null);
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);
  const requestIdentity = useMemo(
    () => ({}),
    [attempt, initialization, overview, reader, v3Runtime, selectedV3Profile],
  );
  const [storedState, setStoredState] = useState<{
    readonly requestIdentity: object;
    readonly state: ThemeChainPresentationViewState;
  } | null>(null);
  const state: ThemeChainPresentationViewState = storedState?.requestIdentity === requestIdentity
    ? storedState.state
    : v3Runtime
      ? { kind: "loading", message: "Loading unified v3 Candidate data…" }
      : stateBeforeRequestEffect(initialization, reader, overview);
  const requestGeneration = useRef(0);

  useEffect(() => {
    const generation = ++requestGeneration.current;
    let active = true;
    const isCurrent = () => active && requestGeneration.current === generation;
    const publishState = (nextState: ThemeChainPresentationViewState) => {
      setStoredState({ requestIdentity, state: nextState });
    };
    if (v3Runtime) {
      publishState({ kind: "loading", message: "Loading unified v3 Candidate data…" });
      void v3Runtime.load(selectedV3Profile)
        .then((snapshot) => {
          if (!isCurrent()) return;
          const model = validateThemeChainPresentation(presentReviewedThemeChainV3(snapshot));
          setSelectedNavigationItemId(model.navigationItems[0]?.id ?? null);
          setSelectedStepId(null);
          publishState({ kind: "ready", model });
        })
        .catch((error: unknown) => {
          if (!isCurrent()) return;
          if (import.meta.env.DEV) {
            console.error("Unified Theme Chain v3 preview could not load.", error);
          }
          publishState({
            kind: "error",
            message: "Unified v3 Candidate data could not be loaded.",
          });
        });
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }

    if (initialization === "loading") {
      publishState(stateBeforeRequestEffect(initialization, reader, overview));
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (initialization === "empty") {
      publishState(stateBeforeRequestEffect(initialization, reader, overview));
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (initialization === "unavailable" || !reader) {
      publishState(stateBeforeRequestEffect(initialization, reader, overview));
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (initialization === "error") {
      publishState(stateBeforeRequestEffect(initialization, reader, overview));
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (!overview) {
      publishState(stateBeforeRequestEffect(initialization, reader, overview));
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }
    if (overview.chapters.length === 0) {
      publishState(stateBeforeRequestEffect(initialization, reader, overview));
      return () => {
        active = false;
        if (requestGeneration.current === generation) requestGeneration.current += 1;
      };
    }

    publishState(stateBeforeRequestEffect(initialization, reader, overview));
    const datasetId = overview.dataset.datasetId;
    void Promise.all([
      Promise.all(overview.chapters.map((chapter) =>
        reader.loadChapter(datasetId, chapter.sequenceNo))),
      reader.listNotes(datasetId),
    ])
      .then(([chapters, notes]) => {
        if (!isCurrent()) return;
        if (chapters.some((chapter) => chapter === null)) {
          publishState({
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
        const selectedNavigation = model.navigationItems.find(
          (item) => item.id === selectedNavigationItemId,
        ) ?? model.navigationItems[0];
        const selectedStep = selectedNavigation?.steps.find(
          (step) => step.id === selectedStepId,
        );
        setSelectedNavigationItemId(selectedNavigation?.id ?? null);
        setSelectedStepId(selectedStep?.id ?? null);
        publishState({ kind: "ready", model });
      })
      .catch((error: unknown) => {
        if (!isCurrent()) return;
        if (import.meta.env.DEV) {
          console.error("Reviewed Theme Chain preview presentation failed.", error);
        }
        publishState({
          kind: "error",
          message: "Reviewed Theme Chain presentation could not be created.",
        });
      });

    return () => {
      active = false;
      if (requestGeneration.current === generation) requestGeneration.current += 1;
    };
  }, [
    attempt,
    initialization,
    overview,
    reader,
    v3Runtime,
    selectedV3Profile,
    requestIdentity,
  ]);

  const model = state.kind === "ready" ? state.model : null;
  const handleSelectNavigationItem = (id: string) => {
    if (
      !model?.navigationItems.some((item) => item.id === id) ||
      id === selectedNavigationItemId
    ) return;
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
  const isReady = state.kind === "ready";

  return (
    <div id="theme-chain-sidebar">
      {v3Runtime && (
        <label className="theme-chain-presentation-dataset-select">
          <span>Unified v3 Dataset</span>
          <select
            aria-label="Unified v3 Dataset"
            value={selectedV3Profile}
            onChange={(event) => {
              const profile = event.target.value;
              if (profile === "MARK_2KINGS_LEGACY_V2" || profile === "LUKE_1SAMUEL_V2") {
                setSelectedV3Profile(profile);
                setSelectedNavigationItemId(null);
                setSelectedStepId(null);
              }
            }}
          >
            <option value="MARK_2KINGS_LEGACY_V2">MARK_2KINGS_LEGACY_V2</option>
            <option value="LUKE_1SAMUEL_V2">LUKE_1SAMUEL_V2</option>
          </select>
        </label>
      )}
      <SharedThemeChainResearchView
        state={state}
        selectedNavigationItemId={isReady ? selectedNavigationItemId : null}
        selectedStepId={isReady ? selectedStepId : null}
        onSelectNavigationItem={handleSelectNavigationItem}
        onSelectStep={handleSelectStep}
        onOpenScriptureReference={onOpenScriptureReference}
        onRetry={retry}
        repository={repository}
      />
    </div>
  );
}
