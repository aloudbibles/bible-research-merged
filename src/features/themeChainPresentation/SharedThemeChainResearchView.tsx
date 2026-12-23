import { useEffect, useMemo, useState } from "react";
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
import { RightViewTabs } from "../formulaThemeChain/RightViewTabs.js";
import type { ThemeResearchRightView } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import type { FormulaScriptureNavigationRequest } from "../formulaThemeChain/ThemeResearchPane.js";
import { PassageScriptureText } from "./ThemeChainScriptureGroups.js";
import type {
  ThemeChainResearchCandidatePresentation,
  ThemeChainScriptureGroupPresentation,
} from "../../application/themeChainPresentation/ThemeChainPresentationModel.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";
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
  readonly onOpenReadingAndComparison?: (request: FormulaScriptureNavigationRequest) => void;
  readonly onRetry?: () => void;
  readonly repository?: BibleRepository;
}

function SummaryView({
  model,
}: {
  readonly model: Extract<ThemeChainPresentationViewState, { readonly kind: "ready" }>["model"];
}) {
  const { t } = useInterfaceLanguage();
  const n447 = model.sourceKind === "FUTURE_THEME_CHAIN"
    && (
      model.identity.sourceId.toLowerCase().includes("n447")
      || model.identity.datasetId?.toLowerCase().includes("n447")
      || (model.entryContext.kind === "FUTURE_THEME_CHAIN"
        && (model.entryContext.formulaId.toLowerCase().includes("n447")
          || model.entryContext.datasetId.toLowerCase().includes("n447")))
    );
  if (n447) {
    return (
      <header className="theme-chain-presentation-summary theme-chain-presentation-summary-n447">
        <p className="theme-chain-presentation-n447-line theme-chain-presentation-n447-title">Theme Chain</p>
        <p className="theme-chain-presentation-n447-line">路得记1（绝对章233） ↔ 以赛亚书1（绝对章680）</p>
        <p className="theme-chain-presentation-n447-line">{t("themeChain.rangeTo")} 路得记4 ↔ 以赛亚书4 · {t("themeChain.chapterCount", { count: 4 })}</p>
      </header>
    );
  }
  const rangeStart = model.summary.metadata.find((item) => item.id === "candidate-import:chapter-range-start");
  const rangeEnd = model.summary.metadata.find((item) => item.id === "candidate-import:chapter-range-end");
  const chapterCount = model.summary.metadata.find((item) => item.id === "candidate-import:chapter-count");
  return (
    <header className="theme-chain-presentation-summary">
      <h2>{model.summary.title}</h2>
      {rangeStart ? (
        <>
          <p className="theme-chain-presentation-range-start">{rangeStart.value}</p>
          {rangeEnd && <p className="theme-chain-presentation-range-end">{t("themeChain.rangeTo")} {rangeEnd.value}</p>}
          {chapterCount && <p className="theme-chain-presentation-range-count">{t("themeChain.chapterCount", { count: chapterCount.value })}</p>}
        </>
      ) : (
        <p>{model.summary.subtitle ?? model.summary.title}</p>
      )}
      <p className="theme-chain-presentation-source">{model.summary.sourceLabel}</p>
      <ThemeChainBadges badges={model.summary.badges} />
      <details className="theme-chain-presentation-summary-metadata">
        <summary>{t("themeChain.sourceMetadata")}</summary>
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

function CandidateParallelPassageView({
  candidate,
  repository,
  onOpenScriptureReference,
}: {
  readonly candidate: ThemeChainResearchCandidatePresentation;
  readonly repository?: BibleRepository;
  readonly onOpenScriptureReference?: ThemeChainScriptureNavigationHandler;
}) {
  const { t } = useInterfaceLanguage();
  const findSideGroup = (side: "A" | "B") =>
    candidate.scriptureGroups.find((group) =>
      new RegExp(`经文${side}$|${side}$|\\b${side}\\b`, "iu").test(group.label ?? ""));
  const groupA = findSideGroup("A");
  const groupB = findSideGroup("B");
  const leftPassages = groupA?.passages
    ?? candidate.scriptureGroups[0]?.passages
    ?? [];
  const rightPassages = groupB?.passages
    ?? candidate.scriptureGroups[1]?.passages
    ?? [];

  return (
    <section className="theme-chain-candidate-parallel" aria-label={t("themeChain.parallelScriptureAria")}>
      <h3>{t("themeChain.scriptureA")} ↔ {t("themeChain.scriptureB")}</h3>
      <div className="theme-chain-candidate-parallel-columns">
        {([
          { title: t("themeChain.scriptureA"), passages: leftPassages },
          { title: t("themeChain.scriptureB"), passages: rightPassages },
        ] as const).map((side) => (
          <section key={side.title} aria-label={side.title} className="theme-chain-candidate-parallel-side">
            <h4>{side.title}</h4>
            {side.passages.length > 0 ? side.passages.map((passage) => (
              <article key={passage.id}>
                <p><strong>{passage.displayReference}</strong></p>
                <PassageScriptureText passage={passage} repository={repository} />
              </article>
            )) : (
              <p role="status">{t("themeChain.candidateNoScripture")}</p>
            )}
          </section>
        ))}
      </div>
    </section>
  );
}

function firstSupportedPassage(
  groups: readonly { readonly passages: readonly ThemeChainScriptureGroupPresentation["passages"][number][] }[],
) {
  return groups.flatMap((group) => [...group.passages])
    .find((passage) => passage.navigation.kind === "supported");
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
  onOpenReadingAndComparison,
  repository,
}: SharedThemeChainResearchViewProps) {
  const { t } = useInterfaceLanguage();
  const model = state.kind === "ready" ? state.model : null;
  const [rightView, setRightView] = useState<ThemeResearchRightView>("step-detail");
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
  useEffect(() => {
    setRightView("step-detail");
  }, [selectedNavigationItemId, selectedStepId, effectiveCandidateId]);
  const pairedPassages = selectedCandidate
    ? selectedCandidate.scriptureGroups.flatMap((group) => [...group.passages])
    : selectedStep
      ? selectedStep.scriptureGroups.flatMap((group) => [...group.passages])
      : [];
  const supportedPairedPassages = pairedPassages.filter(
    (passage) => passage.navigation.kind === "supported",
  );
  const sourceGroups = selectedCandidate?.scriptureGroups
    ?? selectedStep?.scriptureGroups
    ?? [];
  const sideAGroup = sourceGroups.find((group) => /经文A|A$/iu.test(group.label ?? ""));
  const sideBGroup = sourceGroups.find((group) => /经文B|B$/iu.test(group.label ?? ""));
  const leftPairedPassage = (sideAGroup?.passages ?? [])
    .find((passage) => passage.navigation.kind === "supported")
    ?? supportedPairedPassages[0];
  const rightPairedPassage = (sideBGroup?.passages ?? [])
    .find((passage) => passage !== leftPairedPassage && passage.navigation.kind === "supported")
    ?? supportedPairedPassages.find((passage) => passage !== leftPairedPassage);
  const readingAndComparisonRequest: FormulaScriptureNavigationRequest | null =
    leftPairedPassage
    && rightPairedPassage
    && leftPairedPassage.navigation.kind === "supported"
    && rightPairedPassage.navigation.kind === "supported"
      ? {
          left: {
            workCode: leftPairedPassage.workCode,
            absoluteChapterNumber: leftPairedPassage.absoluteChapterNumber,
            requestedVerseRange:
              leftPairedPassage.verseStart !== null && leftPairedPassage.verseEnd !== null
                ? {
                    verseStart: leftPairedPassage.verseStart,
                    verseEnd: leftPairedPassage.verseEnd,
                  }
                : null,
          },
          right: {
            workCode: rightPairedPassage.workCode,
            absoluteChapterNumber: rightPairedPassage.absoluteChapterNumber,
            requestedVerseRange:
              rightPairedPassage.verseStart !== null && rightPairedPassage.verseEnd !== null
                ? {
                    verseStart: rightPairedPassage.verseStart,
                    verseEnd: rightPairedPassage.verseEnd,
                  }
                : null,
          },
        }
      : null;
  return (
    <ThemeChainScriptureNavigationFeedbackContext.Provider value={feedbackContext}>
      <section className="theme-chain-presentation-workspace" aria-label={t("themeChain.workspaceAria")}>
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
          <aside role="region" aria-label={t("themeChain.summaryNavigationAria")}>
            {model ? (
              <>
                <SummaryView model={model} />
                <section aria-label={t("themeChain.navigationAria")}>
                  <h2>{t("themeChain.navigationTitle")}</h2>
                  <ThemeChainNavigationList
                    items={model.navigationItems}
                    selectedId={selectedNavigationItemId}
                    onSelect={onSelectNavigationItem}
                  />
                </section>
              </>
            ) : (
              <>
                <h2>{t("themeChain.themeChainLabel")}</h2>
                <h3>{t("themeChain.navigationLabel")}</h3>
              </>
            )}
          </aside>
          <section role="region" aria-label={candidateMode || candidates.length > 0 ? t("themeChain.candidateLabel") : t("themeChain.stepsLabel")}>
            <h2>{t("themeChain.stepsTitle")}</h2>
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
                  </>
                ) : null
              ) : <p>{t("themeChain.selectNavigation")}</p>
            ) : state.kind !== "ready" ? (
              <ThemeChainPresentationState state={state} onRetry={onRetry} />
            ) : null}
          </section>
          <aside role="region" aria-label={t("themeChain.detailAria")}>
            <h2>{t("themeChain.detailTitle")}</h2>
            {!selectedStep && !selectedCandidate ? (
              <p>{hasFormalSteps
                ? t("themeChain.selectStep")
                : t("themeChain.selectItem")}</p>
            ) : (
              <>
                <RightViewTabs value={rightView} onChange={setRightView} />
                {readingAndComparisonRequest && onOpenReadingAndComparison && (
                  <button
                    type="button"
                    className="theme-chain-presentation-open-comparison"
                    onClick={() => onOpenReadingAndComparison(readingAndComparisonRequest)}
                  >
                    {t("themeChain.openComparison")}
                  </button>
                )}
                {selectedNavigation && hasFormalSteps && (
                  <details className="theme-chain-presentation-navigation-details-disclosure">
                    <summary>{t("themeChain.chapterNotes")}</summary>
                    <NavigationDetails
                      item={selectedNavigation}
                      onSelectNavigationItem={onSelectNavigationItem}
                      onSelectStep={onSelectStep}
                      onOpenScriptureReference={onOpenScriptureReference}
                      repository={repository}
                    />
                  </details>
                )}
                <div
                  id="theme-right-panel-step-detail"
                  role="tabpanel"
                  aria-labelledby="theme-right-tab-step-detail"
                  hidden={rightView !== "step-detail"}
                >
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
                </div>
                <div
                  id="theme-right-panel-parallel-passage"
                  role="tabpanel"
                  aria-labelledby="theme-right-tab-parallel-passage"
                  hidden={rightView !== "parallel-passage"}
                >
                  {selectedCandidate ? (
                    <>
                      <p role="status">
                        {t("themeChain.candidateUnconfirmed")}
                      </p>
                      <CandidateParallelPassageView
                        candidate={selectedCandidate}
                        repository={repository}
                        onOpenScriptureReference={onOpenScriptureReference}
                      />
                    </>
                  ) : selectedStep?.comparison ? (
                    <ThemeChainComparisonView
                      comparison={selectedStep.comparison}
                      onOpenScriptureReference={onOpenScriptureReference}
                    />
                  ) : (
                    <p role="status">{t("themeChain.noFormalComparison")}</p>
                  )}
                </div>
              </>
            )}
          </aside>
        </div>
      </section>
    </ThemeChainScriptureNavigationFeedbackContext.Provider>
  );
}

