import { useEffect, useId, useMemo, useState } from "react";
import type {
  ThemeChainNavigationPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import { ThemeChainBranchList } from "./ThemeChainBranchList.js";
import { ThemeChainComparisonView } from "./ThemeChainComparisonView.js";
import { ThemeChainDetailSections } from "./ThemeChainDetailSections.js";
import { ThemeChainNavigationList } from "./ThemeChainNavigationList.js";
import { ThemeChainPresentationState, type ThemeChainPresentationViewState } from "./ThemeChainPresentationState.js";
import {
  ThemeChainBadges,
  ThemeChainDisclosureView,
  ThemeChainMetadataList,
  ThemeChainProvenanceDisclosure,
} from "./ThemeChainPresentationContent.js";
import {
  ThemeChainScriptureGroups,
  ThemeChainScriptureNavigationFeedbackContext,
  type ThemeChainScriptureNavigationHandler,
} from "./ThemeChainScriptureGroups.js";
import { ThemeChainResearchItemList } from "./ThemeChainResearchItemList.js";
import { ThemeChainResearchDetail } from "./ThemeChainResearchDetail.js";
import { toResearchDisplayItem } from "../../application/themeChainPresentation/ThemeChainResearchDisplayItem.js";
import "./themeChainPresentation.css";

export interface SharedThemeChainResearchViewProps {
  readonly state: ThemeChainPresentationViewState;
  readonly selectedNavigationItemId: string | null;
  readonly selectedStepId: string | null;
  readonly selectedCandidateId?: string | null;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onSelectCandidate?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly onRetry?: () => void;
  readonly repository?: BibleRepository;
}

function SummaryView({
  model,
}: {
  readonly model: Extract<ThemeChainPresentationViewState, { readonly kind: "ready" }>["model"];
}) {
  return (
    <header className="theme-chain-presentation-summary">
      <h2>{model.summary.title}</h2>
      {model.summary.subtitle && <p>{model.summary.subtitle}</p>}
      <p className="theme-chain-presentation-source">{model.summary.sourceLabel}</p>
      {model.summary.revisionLabel && <p>{model.summary.revisionLabel}</p>}
      <ThemeChainBadges badges={model.summary.badges} />
      <details className="theme-chain-presentation-summary-metadata">
        <summary>来源与元数据</summary>
        <ThemeChainMetadataList metadata={model.summary.metadata} />
        <ThemeChainProvenanceDisclosure provenance={model.summary.provenance} />
        {model.disclosures.map((disclosure) => (
          <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
        ))}
      </details>
    </header>
  );
}

function NavigationDetails({
  item,
  onSelectNavigationItem,
  onSelectStep,
  onOpenScriptureReference,
  repository,
}: {
  readonly item: ThemeChainNavigationPresentation;
  readonly onSelectNavigationItem?: (id: string) => void;
  readonly onSelectStep?: (id: string) => void;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
  readonly repository?: BibleRepository;
}) {
  const transitions = [
    ...item.incomingTransitions.map((transition) => ({
      key: `incoming:${transition.id}`,
      transition,
    })),
    ...item.outgoingTransitions.map((transition) => ({
      key: `outgoing:${transition.id}`,
      transition,
    })),
  ];
  return (
    <div className="theme-chain-presentation-navigation-details">
      <ThemeChainDetailSections sections={item.detailSections} />
      {item.disclosures.map((disclosure) => (
        <ThemeChainDisclosureView key={disclosure.id} disclosure={disclosure} />
      ))}
      {transitions.length > 0 && (
        <section aria-label="Transitions">
          <h3>Transitions</h3>
          <ol>
            {transitions.map(({ key, transition }) => (
              <li key={key}>
                <strong>{transition.fromLabel} → {transition.toLabel}: {transition.label}</strong>
                {transition.explanation && <p>{transition.explanation}</p>}
                {transition.strengthLabel && <p>{transition.strengthLabel}</p>}
                <ThemeChainProvenanceDisclosure provenance={transition.provenance} />
              </li>
            ))}
          </ol>
        </section>
      )}
      {item.memberProjections.length > 0 && (
        <section aria-label="Member projections">
          <h3>Member projections</h3>
          {item.memberProjections.map((projection) => (
            <section key={projection.memberId} aria-label={projection.memberLabel}>
              <h4>{projection.memberLabel}</h4>
              <ThemeChainScriptureGroups
                groups={projection.scriptureGroups}
                repository={repository}
                onOpenScriptureReference={onOpenScriptureReference}
              />
              <ThemeChainDetailSections sections={projection.detailSections} />
              <ThemeChainProvenanceDisclosure provenance={projection.provenance} />
            </section>
          ))}
        </section>
      )}
      <ThemeChainBranchList
        branches={item.branches}
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
        onOpenScriptureReference={onOpenScriptureReference}
      />
      {item.comparisons.map((comparison) => (
        <ThemeChainComparisonView
          key={comparison.id}
          comparison={comparison}
          onOpenScriptureReference={onOpenScriptureReference}
        />
      ))}
    </div>
  );
}

export function SharedThemeChainResearchView({
  state,
  selectedNavigationItemId,
  selectedStepId,
  onSelectNavigationItem,
  onSelectStep,
  onOpenScriptureReference,
  onRetry,
  selectedCandidateId,
  onSelectCandidate,
  repository,
}: SharedThemeChainResearchViewProps) {
  const headingId = useId();
  const model = state.kind === "ready" ? state.model : null;
  const [internalCandidateId, setInternalCandidateId] = useState<string | null>(null);
  const effectiveCandidateId = selectedCandidateId === undefined
    ? internalCandidateId
    : selectedCandidateId;
  const selectedNavigation = model?.navigationItems.find(
    (item) => item.id === selectedNavigationItemId,
  );
  const selectedStep = selectedNavigation?.steps.find((step) => step.id === selectedStepId);
  const formalSteps = model?.navigationItems.flatMap((item) => item.steps) ?? [];
  const hasFormalSteps = formalSteps.length > 0;
  const candidates = model?.researchCandidates ?? [];
  const chapterCandidates = selectedNavigation
    ? candidates.filter((candidate) => candidate.chapterThemeId === selectedNavigation.id)
    : candidates;
  const selectedCandidate = chapterCandidates.find((candidate) => candidate.id === effectiveCandidateId)
    ?? chapterCandidates[0]
    ?? null;
  const candidateMode = model !== null &&
    formalSteps.length === 0 &&
    candidates.length > 0 &&
    chapterCandidates.length > 0;
  useEffect(() => {
    if (selectedCandidateId !== undefined) return;
    if (selectedCandidate && internalCandidateId !== selectedCandidate.id) {
      setInternalCandidateId(selectedCandidate.id);
    }
  }, [selectedCandidate, selectedCandidateId, internalCandidateId]);
  const selectCandidate = (id: string) => {
    if (selectedCandidateId === undefined) setInternalCandidateId(id);
    onSelectCandidate?.(id);
  };
  const feedbackScope = useMemo(
    () => ({}),
    [model, selectedNavigationItemId, selectedStepId],
  );
  const [storedFeedback, setStoredFeedback] = useState<{
    readonly scope: object;
    readonly sequence: number;
    readonly message: string;
  } | null>(null);
  const feedbackContext = useMemo(
    () => ({
      scope: feedbackScope,
      onFeedback: (message: string) => {
        setStoredFeedback((current) => ({
          scope: feedbackScope,
          sequence: (current?.sequence ?? 0) + 1,
          message,
        }));
      },
    }),
    [feedbackScope],
  );
  const feedback = storedFeedback?.scope === feedbackScope ? storedFeedback : null;
  return (
    <ThemeChainScriptureNavigationFeedbackContext.Provider value={feedbackContext}>
      <section className="theme-chain-presentation-workspace" aria-labelledby={headingId}>
        <h1 id={headingId}>Theme Chain research workspace</h1>
        {feedback && (
          <p
            key={feedback.sequence}
            className="theme-chain-presentation-scripture-feedback"
            role="status"
          >
            {feedback.message}
          </p>
        )}
        <div className="theme-chain-presentation-columns">
          <aside role="region" aria-label="Theme Chain summary and navigation">
            {model ? (
              <>
                <SummaryView model={model} />
                <section aria-label="Navigation">
                  <h2>章节主题导航</h2>
                  <ThemeChainNavigationList
                    items={model.navigationItems}
                    selectedId={selectedNavigationItemId}
                    onSelect={onSelectNavigationItem}
                  />
                </section>
              </>
            ) : (
              <>
                <h2>Theme Chain</h2>
                <h3>Navigation</h3>
              </>
            )}
          </aside>
          <section role="region" aria-label={candidateMode || candidates.length > 0 ? "Research Candidates" : "Theme Chain steps"}>
            <h2>{candidateMode ? "Research Candidates" : "Steps"}</h2>
            {model ? (
              selectedNavigation ? (
                (hasFormalSteps || chapterCandidates.length > 0) ? (
                  <>
                    <ThemeChainResearchItemList
                      steps={selectedNavigation.steps}
                      candidates={chapterCandidates.length > 0 ? chapterCandidates : candidates}
                      selectedStepId={selectedStepId}
                      selectedCandidateId={selectedCandidate?.id ?? null}
                      onSelectStep={onSelectStep}
                      onSelectCandidate={selectCandidate}
                    />
                    {hasFormalSteps && (
                      <NavigationDetails
                        item={selectedNavigation}
                        onSelectNavigationItem={onSelectNavigationItem}
                        onSelectStep={onSelectStep}
                        onOpenScriptureReference={onOpenScriptureReference}
                        repository={repository}
                      />
                    )}
                  </>
                ) : null
              ) : <p>Select a navigation item to view its research items.</p>
            ) : state.kind !== "ready" ? (
              <ThemeChainPresentationState state={state} onRetry={onRetry} />
            ) : null}
          </section>
          <aside role="region" aria-label="Selected Theme Chain detail">
            <h2>Selected detail</h2>
            {!selectedStep && !selectedCandidate ? (
              <p>{hasFormalSteps
                ? "Select a step to view its details."
                : "Select a research item to view its details."}</p>
            ) : (
              <ThemeChainResearchDetail
                item={selectedStep
                  ? toResearchDisplayItem(selectedStep)
                  : selectedCandidate
                    ? toResearchDisplayItem(selectedCandidate)
                    : null}
                step={selectedStep}
                candidate={selectedCandidate}
                navigationItem={!selectedStep && !selectedCandidate ? selectedNavigation : null}
                repository={repository}
                onSelectNavigationItem={onSelectNavigationItem}
                onSelectStep={onSelectStep}
                onOpenScriptureReference={onOpenScriptureReference}
              />
            )}
          </aside>
        </div>
      </section>
    </ThemeChainScriptureNavigationFeedbackContext.Provider>
  );
}

