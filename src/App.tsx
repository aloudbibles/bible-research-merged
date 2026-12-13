import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type Ref,
} from "react";
import { ArrowLeftRight } from "lucide-react";
import type { BibleRepository } from "./core/repository/BibleRepository.js";
import type { FormulaIndexCapability } from "./application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  FormulaScripturePreviewCapability,
} from "./application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import type { FormulaChapterPairCapability } from "./application/formulaThemeChain/FormulaChapterPairCapability.js";
import {
  createFormulaWorkspaceSession,
  type FormulaWorkspaceSession,
} from "./application/formulaThemeChain/FormulaWorkspaceSession.js";
import { FormulaThemeChainWorkspace } from "./features/formulaThemeChain/FormulaThemeChainWorkspace.js";
import type { ResearchHistoryReadCapability } from "./application/research/ResearchHistoryReadService.js";
import type { ResearchService } from "./application/research/ResearchService.js";
import {
  createHistoryTimeline,
  type HistoryCause,
  type HistoryEntry,
  type HistoryPaneSnapshot,
  type HistoryTimelineState,
  type RequestedVerseRange,
  includesRequestedVerse,
  sameVerseRange,
  singleVerseRange,
} from "./core/comparison-history/index.js";
import { isPaneSnapshot } from "./core/comparison-history/historyValidation.js";
import type { BibleWork } from "./core/scripture/BibleWork.js";
import type { Book } from "./core/scripture/Book.js";
import type { Chapter } from "./core/scripture/Chapter.js";
import type { Verse } from "./core/scripture/Verse.js";
import { CANONICAL_BOOKS } from "./core/scripture/standardBookStructure.js";
import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
  type LocatedChapter,
} from "./core/scripture/chapterCoordinates.js";
import {
  buildCandidateRows,
  buildCustomCandidateRow,
  getCandidateNavigation,
  getCandidateNavigationForLabel,
  type CandidateLabel,
  type CandidatePanelRow,
  type CustomCandidateRoute,
  type PaneSide,
} from "./components/candidateChapterPanelModel.js";
import {
  isFixedCustomCandidateFormula,
  parseCustomCandidateFormula,
} from "./core/scripture/candidateChapterTransforms.js";
import {
  loadCustomCandidateRoutes,
  type CustomCandidateRouteStore,
} from "./application/custom-candidate-routes/CustomCandidateRouteStore.js";
import { ComparisonHistoryControls } from "./components/ComparisonHistoryControls.js";
import { BibleVersionManager } from "./components/BibleVersionManager.js";
import {
  CandidateChapterBar,
  type CandidateChapterBarItem,
} from "./components/CandidateChapterBar.js";
import type { BibleLibraryManagementCapability } from "./application/bible-library/bibleLibraryManagement.js";
import {
  FingerprintOverlayModeControls,
  FingerprintOverlayPanel,
} from "./components/FingerprintOverlayPanel.js";
import {
  PassageFingerprintPanel,
  type PassageFingerprintCapability,
} from "./components/PassageFingerprintPanel.js";
import { decoratePassageFingerprintVerse } from "./components/passageFingerprintOverlayModel.js";
import {
  decorateOverlayVerse,
  matchOverlayPassage,
  type FingerprintOverlayPassage,
  type FingerprintOverlayPreview,
  type OverlayMode,
} from "./components/fingerprintOverlayModel.js";
import type { EvidenceWorkbenchCapability } from "./components/EvidenceWorkbench.js";
import { ReviewedThemeChainPanel } from "./features/reviewedThemeChain/ReviewedThemeChainPanel.js";
import {
  ReviewedThemeChainPresentationPreview,
  type ReviewedThemeChainPreviewInitialization,
} from "./features/reviewedThemeChain/ReviewedThemeChainPresentationPreview.js";
import type { ReviewedThemeChainReader } from "./application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type { BrowserReviewedThemeChainV3Runtime } from "./platform/browser/createBrowserReviewedThemeChainV3Runtime.js";
import {
  resolveStructureStepResearchWithReader,
} from "./application/reviewedThemeChain/structureStepResearchCache.js";
import type { StructureStepResearchResult } from "./application/reviewedThemeChain/resolveStructureStepResearch.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
} from "./core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import {
  resolveCrossPaneRelation,
  type CrossPaneRelationCandidate,
  type CrossPaneRelationResolution,
  type ThemeChainCrossPaneRelation,
} from "./application/reviewedThemeChain/themeChainCrossPaneRelation.js";
import type { ThemeChainMatchedStep } from "./application/reviewedThemeChain/resolveStructureStepResearch.js";
import { buildStepInsightSources } from "./application/stepInsightSource.js";
import type { ScriptureClipboard } from "./application/scripture-copy/ScriptureClipboard.js";
import {
  analysisUiStateText,
  resolveAnalysisUiState,
  type AnalysisUiState,
} from "./application/l2l3/analysisUiState.js";
import {
  formatChapterForCopy,
  formatVersesForCopy,
  type ScriptureCopyPassage,
} from "./application/scripture-copy/formatScriptureCopy.js";
import {
  ScriptureSearchWorkspace,
  type ScriptureSearchSession,
} from "./components/ScriptureSearchWorkspace.js";
import type {
  ScriptureSearchCapability,
  ScriptureSearchWork,
} from "./application/scripture-search/ScriptureSearchCapability.js";
import type { ScriptureSearchHistoryStore } from "./application/scripture-search/ScriptureSearchHistoryStore.js";
import type { ScriptureSearchResult } from "./core/search/index.js";

interface CrossPaneResearchSession {
  readonly sessionId: string;
  readonly revisionId: string;
  readonly sourceSide: PaneSide;
  readonly targetSide: PaneSide;
  readonly sourceStepKey: string;
  readonly sourceMemberId: string;
  readonly targetMemberId: string | null;
  readonly matchStep: ThemeChainMatchedStep;
  readonly sourceResult: StructureStepResearchResult;
  readonly candidate: CrossPaneRelationCandidate | null;
  readonly relation: ThemeChainCrossPaneRelation | null;
  readonly resolution: CrossPaneRelationResolution;
  readonly selectedCandidateId: string | null;
}
import {
  captureHistoryEntryDraft,
  candidateAfterBaseSideChange,
  hasSameHistoryState,
  historyCandidateFromLabel,
  historyCandidateToLabel,
  prepareHistoryReplay,
  type HistoryReplayPane,
} from "./application/comparison-history/historyReplay.js";
import {
  HistoryPersistenceError,
  validatePersistedHistoryTimeline,
  type HistoryPersistencePort,
} from "./application/comparison-history/historyPersistence.js";
import { StepObservationRelationshipPanel } from "./components/StepObservationRelationshipPanel.js";
import type { PilotStepAddress, RuthL2L3PilotCapability } from "./application/l2l3/ruthL2L3ReadModel.js";
import type {
  ApprovedAnalysisPackageRegistry,
  ApprovedAnalysisRuntimeStatus,
} from "./application/l2l3/approvedAnalysisPackage.js";
import type { StepAnalysisAdapter } from "./application/l2l3/crossWorkAnalysisAdapter.js";
import "./styles.css";

type Availability =
  | "idle"
  | "available"
  | "verse-unavailable"
  | "chapter-unavailable"
  | "work-unavailable"
  | "invalid-request";

interface PaneState {
  readonly workCode: string | null;
  readonly books: readonly Book[];
  readonly location: LocatedChapter;
  readonly requestedVerseRange: RequestedVerseRange | null;
  readonly selectedVerseNumber: number | null;
  readonly chapter: Chapter | null;
  readonly verses: readonly Verse[];
  readonly loading: boolean;
  readonly availability: Availability;
  readonly readError: string | null;
}

export interface ScripturePaneNavigation {
  navigateScripturePane(side: PaneSide, target: HistoryPaneSnapshot): void;
}

type CopyStatus =
  | { readonly kind: "idle" }
  | { readonly kind: "success"; readonly message: string }
  | { readonly kind: "error"; readonly message: string };

interface VerseCopySelection {
  readonly verseNumbers: readonly number[];
  readonly anchorVerseNumber: number | null;
}

type StartupState = "loading" | "ready" | "failed" | "no-compatible-work";

type HistoryHydrationState =
  | { readonly status: "loading"; readonly attempt: number }
  | {
      readonly status: "ready";
      readonly attempt: number;
      readonly origin: "missing" | "empty" | "non-empty";
    }
  | {
      readonly status: "failed";
      readonly attempt: number;
      readonly error: string;
      readonly kind: string;
    };

type HistoryLoadOrigin = "missing" | "empty" | "non-empty";

type HistoryDurabilityState =
  | { readonly status: "idle" }
  | { readonly status: "saved" }
  | { readonly status: "saving" }
  | { readonly status: "unsaved"; readonly error: string };

const INITIAL_ABSOLUTE_CHAPTER = 998;

function initialPane(): PaneState {
  const result = absoluteChapterToBookChapter(INITIAL_ABSOLUTE_CHAPTER);
  if (!result.valid) {
    throw new Error(result.error);
  }
  return {
    workCode: null,
    books: [],
    location: result.value,
    requestedVerseRange: null,
    selectedVerseNumber: null,
    chapter: null,
    verses: [],
    loading: false,
    availability: "idle",
    readError: null,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function selectedBook(pane: PaneState): Book | undefined {
  return pane.books.find(
    (book) => book.bookNumber === pane.location.bookNumber,
  );
}

function bookSelectorLabel(book: Book): string {
  return book.workCode === "JND" && book.abbreviation.length > 0
    ? `${book.title} (${book.abbreviation})`
    : book.title;
}

function selectedReference(pane: PaneState): string {
  const book = selectedBook(pane);
  return book
    ? `${book.title} ${pane.location.chapterNumber}`
    : `Book ${pane.location.bookNumber} ${pane.location.chapterNumber}`;
}

function paneFromReplay(pane: HistoryReplayPane): PaneState {
  return {
    ...pane,
  };
}

function historyLabel(
  entry: HistoryEntry,
  works: readonly BibleWork[],
): string {
  const workName = (code: string) =>
    works.find((work) => work.code === code)?.name ?? code;
  const labelPosition = (range: RequestedVerseRange | null) =>
    range === null ? "Chapter only"
      : range.verseStart === range.verseEnd ? `Verse ${range.verseStart}`
        : `Verses ${range.verseStart}–${range.verseEnd}`;
  const labelPane = ({ workCode, absoluteChapterNumber }: HistoryPaneSnapshot) =>
    `${workName(workCode)} ${absoluteChapterNumber}`;
  return `${entry.sequence}. ${labelPane(entry.left)} ↔ ${labelPane(entry.right)} · ${labelPosition(entry.left.requestedVerseRange)} ↔ ${labelPosition(entry.right.requestedVerseRange)}`;
}

export function StructureStepResearchCard({
  side,
  paneElement,
  anchorElement,
  stepKey,
  stepOrder,
  result,
  fingerprintStep,
  chapterTheme,
  onClose,
  relation,
  candidate,
  relationStatus,
  onSelectCandidate,
  onOpenCandidate,
  onDisconnect,
  l2l3Pilot,
  l2l3StepAnalysis,
  approvedAnalysisRegistry,
  pilotAddress,
  analysisState,
  themeChainInitializationFailed,
}: {
  readonly l2l3Pilot?: RuthL2L3PilotCapability;
  readonly l2l3StepAnalysis?: StepAnalysisAdapter;
  readonly approvedAnalysisRegistry?: ApprovedAnalysisPackageRegistry;
  readonly pilotAddress?: PilotStepAddress | null;
  readonly analysisState?: AnalysisUiState;
  readonly themeChainInitializationFailed?: boolean;
  readonly side: PaneSide;
  readonly paneElement: HTMLDivElement;
  readonly anchorElement: HTMLElement;
  readonly stepKey: string;
  readonly stepOrder: number;
  readonly result: StructureStepResearchResult;
  readonly fingerprintStep: import("./application/fingerprint/getFingerprintsForPassage.js").PassageFingerprintStep | null;
  readonly chapterTheme: string | null;
  readonly onClose: () => void;
  readonly relation?: ThemeChainCrossPaneRelation | null;
  readonly candidate?: CrossPaneRelationCandidate | null;
  readonly relationStatus?: CrossPaneRelationResolution | null;
  readonly onSelectCandidate?: (candidate: CrossPaneRelationCandidate) => void;
  readonly onOpenCandidate?: (candidate: CrossPaneRelationCandidate) => void;
  readonly onDisconnect?: () => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const insightSources = buildStepInsightSources({
    themeChainResult: result,
    fingerprintStep,
  });
  const [position, setPosition] = useState<{ top: number; left: number; width: number; maxHeight: number }>(
    { top: 8, left: 8, width: 260, maxHeight: 360 },
  );
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);

  const approvedNativePackage = pilotAddress
    ? approvedAnalysisRegistry?.findPackage({
        sourceWorkCode: "CUVS",
        osisBookCode: pilotAddress.bookCode,
        chapter: pilotAddress.chapter,
      })
    : null;
  const pilotActive = Boolean(pilotAddress && (
    l2l3StepAnalysis?.appliesTo(pilotAddress) ||
    l2l3Pilot?.appliesTo(pilotAddress) ||
    (pilotAddress.workCode === "CUVS" &&
     approvedNativePackage?.stepCatalog.hasExact(pilotAddress) === true)
  ));
  const reviewedResultFailed = result.kind === "UNAVAILABLE" &&
    result.reason !== "THEME_CHAIN_READER_NO_DATA";
  const analysisFailed = reviewedResultFailed || analysisState?.kind === "PACKAGE_FAILED" ||
    (!pilotActive && themeChainInitializationFailed);
  const analysisLoading = analysisState?.kind === "PACKAGE_LOADING";
  const hasReviewedContent = !pilotActive &&
    (result.kind === "THEME_CHAIN_MATCH" || result.kind === "THEME_CHAIN_AMBIGUOUS");
  const showFingerprintFallback = !pilotActive && result.kind === "FINGERPRINT_FALLBACK" && fingerprintStep !== null;
  const showCard = pilotActive || hasReviewedContent || showFingerprintFallback || analysisFailed || analysisLoading;

  useLayoutEffect(() => {
    if (!showCard) return;
    function place() {
      const paneRect = paneElement.getBoundingClientRect();
      const anchorRect = anchorElement.getBoundingClientRect();
      const card = cardRef.current;
      const cardHeight = card?.getBoundingClientRect().height ?? 220;
      const viewportTop = Math.max(paneRect.top, 0);
      const viewportBottom = Math.min(paneRect.bottom, window.innerHeight);
      const visiblePaneHeight = Math.max(120, viewportBottom - viewportTop);
      const cardLimit = Math.min(420, visiblePaneHeight - 16);
      const width = paneRect.width <= 520
        ? Math.max(220, paneRect.width - 16)
        : Math.min(520, paneRect.width - 16);
      const idealLeft = anchorRect.left - paneRect.left;
      const left = Math.max(8, Math.min(paneRect.width - width - 8, idealLeft));
      const availableAbove = Math.max(0, anchorRect.top - viewportTop - 8);
      const availableBelow = Math.max(0, viewportBottom - anchorRect.bottom - 8);
      const placeAbove = availableAbove >= availableBelow;
      const availableHeight = placeAbove ? availableAbove : availableBelow;
      const maxHeight = Math.max(
        120,
        Math.min(cardLimit, availableHeight > 0 ? availableHeight : cardLimit),
      );
      const anchorContentTop = anchorRect.top - paneRect.top + paneElement.scrollTop;
      const anchorContentBottom = anchorRect.bottom - paneRect.top + paneElement.scrollTop;
      let top = placeAbove
        ? anchorContentTop - Math.min(cardHeight, maxHeight) - 8
        : anchorContentBottom + 8;
      top = Math.max(paneElement.scrollTop + 8,
        Math.min(top, paneElement.scrollTop + paneRect.height - maxHeight - 8));
      setPosition({ top, left, width, maxHeight });
    }
    place();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(place);
    observer?.observe(paneElement);
    observer?.observe(anchorElement);
    if (cardRef.current) observer?.observe(cardRef.current);
    paneElement.addEventListener("scroll", place);
    window.addEventListener("resize", place);
    return () => {
      observer?.disconnect();
      paneElement.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, [paneElement, anchorElement, showCard]);

  useEffect(() => {
    if (!showCard) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [onClose, showCard]);

  if (!showCard) return null;
  const selectedCandidate = result.kind === "THEME_CHAIN_AMBIGUOUS"
    ? result.candidates.find((candidate) => candidate.themeStepId === selectedCandidateId) ?? null
    : null;

  return (
    <aside
      ref={cardRef}
      className={`structure-step-card structure-step-card-${result.kind.toLowerCase().replaceAll("_", "-")}`}
      role="region"
      aria-label={`${side} Step ${stepOrder} research details`}
      style={{
        top: position.top,
        left: position.left,
        width: position.width,
        maxHeight: position.maxHeight,
      }}
      data-step-key={stepKey}
      data-insight-sources={insightSources.map((source) => source.kind).join(" ")}
    >
      <div className="structure-step-card-heading">
        <strong>Step {stepOrder}</strong>
        <button type="button" aria-label={`Close Step ${stepOrder} research card`} onClick={onClose}>Close</button>
      </div>
      {hasReviewedContent && chapterTheme && <p><strong>当前章主题：</strong>{chapterTheme}</p>}
      {analysisFailed ? (
        <p role="alert">{analysisUiStateText({ kind: "PACKAGE_FAILED" })}</p>
      ) : analysisLoading ? (
        <p role="status">{analysisUiStateText({ kind: "PACKAGE_LOADING" })}</p>
      ) : null}
      {pilotActive && pilotAddress && (
        <StepObservationRelationshipPanel
          capability={l2l3Pilot}
          address={pilotAddress}
          stepAnalysis={l2l3StepAnalysis}
          approvedRegistry={approvedAnalysisRegistry}
        />
      )}
      {!pilotActive && result.kind === "THEME_CHAIN_MATCH" && (
        <>
          {result.step.focus && <p><strong>焦点</strong>：{result.step.focus}</p>}
          {result.step.correspondence && <p><strong>Correspondence</strong>：{result.step.correspondence}</p>}
          {result.step.strengthLabel && <p><strong>强度</strong>：{result.step.strengthLabel}</p>}
          {result.step.interpretation && <p><strong>解释</strong>：{result.step.interpretation}</p>}
          {result.step.memberAnchors.map((member) => (
            <div key={`${member.memberId}-${member.memberKey}`}>
              {member.anchors.map((anchor) => (
                <p key={anchor.anchorId}><strong>{member.memberKey} verse/range</strong>：{anchor.sourceReference}</p>
              ))}
            </div>
          ))}
          <p className="structure-step-card-source">
            Theme Chain revision {result.step.revision.revisionNumber} · {result.step.revision.sourceProvider}
            {result.step.revision.sourceFileName ? ` · ${result.step.revision.sourceFileName}` : ""}
          </p>
          {relation && (
            <p role="status" className="structure-step-card-relation">
              联动：{relation.relationId}
            </p>
          )}
        </>
      )}
      {relationStatus?.kind === "MULTIPLE_CANDIDATES" && (
        <div className="structure-step-cross-pane">
          <p role="status">存在多个候选，需要选择。</p>
          <div className="structure-step-candidates" aria-label="Cross-pane member candidate selection">
            {relationStatus.candidates.map((item) => (
              <button
                type="button"
                key={item.candidateId}
                aria-pressed={candidate?.candidateId === item.candidateId}
                onClick={() => onSelectCandidate?.(item)}
              >
                {item.relationshipLabel} · {item.memberKey} {item.chapter}:{item.startVerse}-{item.endVerse}
              </button>
            ))}
          </div>
        </div>
      )}
      {relationStatus?.kind === "CHAPTER_NOT_OPEN" && relationStatus.candidate && (
        <div className="structure-step-cross-pane">
          <p role="status">对应章节尚未在另一侧打开。</p>
          <button type="button" onClick={() => onOpenCandidate?.(relationStatus.candidate)}>
            在另一侧打开：{relationStatus.candidate.memberKey} {relationStatus.candidate.chapter}:{relationStatus.candidate.startVerse}-{relationStatus.candidate.endVerse}
          </button>
        </div>
      )}
      {relationStatus?.kind === "NO_OTHER_MEMBER" && (
        <p role="status">另一侧当前章节没有对应研究步骤。</p>
      )}
      {relationStatus?.kind === "INVALID_MEMBER_IDENTITY" && (
        <p role="status">另一侧当前章节没有对应研究步骤。</p>
      )}
      {relationStatus?.kind === "INVALID_PANE_IDENTITY" && (
        <p role="status">另一侧当前章节没有对应研究步骤。</p>
      )}
      {relation && onDisconnect && (
        <button type="button" className="structure-step-disconnect" onClick={onDisconnect}>
          取消联动
        </button>
      )}
      {!pilotActive && result.kind === "THEME_CHAIN_AMBIGUOUS" && (
        <>
          <p role="status">存在多个研究步骤候选；尚未自动选择。</p>
          <div className="structure-step-candidates" aria-label="Theme Chain candidate selection">
            {result.candidates.map((candidate) => (
              <button
                type="button"
                key={candidate.themeStepId}
                aria-pressed={selectedCandidateId === candidate.themeStepId}
                onClick={() => setSelectedCandidateId(candidate.themeStepId)}
              >
                {candidate.stepNo !== null ? `Step ${candidate.stepNo}` : "未编号候选"}
                {selectedCandidateId === candidate.themeStepId ? " · 已选择" : ""}
              </button>
            ))}
          </div>
          {selectedCandidate && (
            <p>
              已选择本次显示候选：{selectedCandidate.stepNo !== null ? `Step ${selectedCandidate.stepNo}` : selectedCandidate.themeStepId}。
              未写回研究数据。
            </p>
          )}
        </>
      )}
      {showFingerprintFallback && fingerprintStep && (
        <div>
          <p role="status">来源：Fingerprint（未视为 Theme Chain 研究结论）</p>
          {fingerprintStep.sourceSummary && <p>{fingerprintStep.sourceSummary}</p>}
          {fingerprintStep.actorObservation && <p><strong>Actor</strong>：{fingerprintStep.actorObservation}</p>}
          {fingerprintStep.actionObservation && <p><strong>Action</strong>：{fingerprintStep.actionObservation}</p>}
          {fingerprintStep.targetObservation && <p><strong>Target</strong>：{fingerprintStep.targetObservation}</p>}
          {fingerprintStep.resultingStateObservation && <p><strong>Result</strong>：{fingerprintStep.resultingStateObservation}</p>}
          {fingerprintStep.relationOrderObservation && <p><strong>Relation</strong>：{fingerprintStep.relationOrderObservation}</p>}
          {fingerprintStep.resolutions.map((resolution) => {
            const outcome = "kind" in resolution ? resolution.historicalOutcome : resolution.resolutionOutcome;
            return <p key={resolution.resolutionId}>{resolution.fieldCode}: {outcome}</p>;
          })}
        </div>
      )}
    </aside>
  );
}

function withApprovedAnalysisStepMarkers(
  steps: readonly import("./application/fingerprint/projectPassageFingerprintStructure.js").PassageFingerprintStructureStep[],
  capability: RuthL2L3PilotCapability | undefined,
  stepAnalysis: StepAnalysisAdapter | undefined,
  registry: ApprovedAnalysisPackageRegistry | undefined,
  workCode: string | null,
  bookCode: string,
  chapter: number,
) {
  if (workCode === null ||
      (workCode !== "CUVS" && workCode !== "KJV")) return steps;
  let entries: readonly import("./application/l2l3/approvedAnalysisPackage.js").ApprovedAnalysisStepIdentity[] =
    capability?.approvedStepCatalog.entries.map((entry) => ({
      sourceWorkCode: "CUVS",
      osisBookCode: "Ruth",
      chapter: entry.chapter,
      stepOrder: entry.stepOrder,
      startVerse: entry.startVerse,
      endVerse: entry.endVerse,
      l2RecordId: entry.l2RecordId,
    })) ?? [];
  if (registry) {
    const packageValue = registry.findPackage({
      sourceWorkCode: "CUVS",
      osisBookCode: bookCode,
      chapter,
    });
    entries = packageValue?.stepCatalog.entries ?? [];
  }
  entries = entries.filter((entry) =>
    entry.osisBookCode === bookCode &&
    entry.chapter === chapter &&
    (workCode === "CUVS" ||
      stepAnalysis?.appliesTo({
        workCode,
        bookCode,
        chapter,
        stepOrder: entry.stepOrder,
        startVerse: entry.startVerse,
        endVerse: entry.endVerse,
      }) === true));
  if (entries.length === 0) return steps;
  const result: import("./application/fingerprint/projectPassageFingerprintStructure.js").PassageFingerprintStructureStep[] = [];
  for (const entry of entries) {
    if (steps.some((step) =>
      step.stepOrder === entry.stepOrder &&
      step.startVerse === entry.startVerse &&
      step.endVerse === entry.endVerse)) continue;
    result.push({
      key: JSON.stringify(["approved-analysis", workCode, entry.osisBookCode, entry.chapter, entry.stepOrder]),
      artifactId: `approved-analysis-${workCode.toLowerCase()}-${entry.osisBookCode}-${entry.chapter}`,
      revisionId: "approved-analysis",
      stepId: `approved-analysis:${entry.osisBookCode}:${entry.chapter}:${entry.stepOrder}`,
      stepOrder: entry.stepOrder,
      bookCode: entry.osisBookCode,
      chapter: entry.chapter,
      startVerse: entry.startVerse,
      endVerse: entry.endVerse,
    });
  }
  for (const step of steps) {
    if (!result.some((candidate) =>
      candidate.stepOrder === step.stepOrder &&
      candidate.startVerse === step.startVerse &&
      candidate.endVerse === step.endVerse)) {
      result.push(step);
    }
  }
  return result.sort((a, b) => a.startVerse - b.startVerse);
}

function Passage({
  pane,
  side,
  isBase,
  scriptureClipboard,
  repository,
  themeStepAnchors,
  selectedThemeStepId,
  themeChainReader,
  l2l3Pilot,
  l2l3StepAnalysis,
  approvedAnalysisRegistry,
  approvedAnalysisRuntimeStatus,
  themeChainOverview,
  themeChainInitializationFailed,
  paneMemberId,
  paneMembers,
  presentationControls,
  chapterNavigationVersion,
  onAbsoluteCommit,
  onBookChange,
  onChapterChange,
  onVerseSelect,
  scrollRef,
  overlayPassage,
  overlayPreview,
  overlayModeControls,
  overlayMode,
  selectedOverlayStepId,
  onOverlayStepSelect,
  fingerprintCapability,
  fingerprintRequestIdentity,
  replaying,
  crossPaneSession,
  onCrossPaneStepClick,
  onCrossPaneCandidateSelect,
  onCrossPaneOpenCandidate,
  onCrossPaneClose,
  onCrossPaneDisconnect,
}: {
  readonly pane: PaneState;
  readonly side: PaneSide;
  readonly isBase: boolean;
  readonly repository: BibleRepository;
  readonly scriptureClipboard?: ScriptureClipboard;
  readonly themeChainReader?: ReviewedThemeChainReader;
  readonly l2l3Pilot?: RuthL2L3PilotCapability;
  readonly l2l3StepAnalysis?: StepAnalysisAdapter;
  readonly approvedAnalysisRegistry?: ApprovedAnalysisPackageRegistry;
  readonly approvedAnalysisRuntimeStatus?: ApprovedAnalysisRuntimeStatus;
  readonly themeChainOverview: ReviewedThemeChainOverview | null;
  readonly themeChainInitializationFailed: boolean;
  readonly paneMemberId: string | null;
  readonly paneMembers: readonly import("./application/reviewedThemeChain/resolveStructureStepResearch.js").StructureStepResearchPaneMember[];
  readonly presentationControls: {
    readonly structureEnabled: boolean;
    readonly analysisEnabled: boolean;
    readonly openAnalysis: () => void;
    readonly closeAnalysis: () => void;
    readonly focusAnalysisControl: () => void;
  };
  readonly chapterNavigationVersion: number;
  readonly onAbsoluteCommit: (location: LocatedChapter) => void;
  readonly onBookChange: (bookNumber: number) => void;
  readonly onChapterChange: (chapterNumber: number) => void;
  readonly onVerseSelect: (verseNumber: number) => void;
  readonly scrollRef: (element: HTMLDivElement | null) => void;
  readonly overlayPassage?: FingerprintOverlayPassage;
  readonly overlayPreview: ReactNode;
  readonly overlayModeControls: ReactNode;
  readonly overlayMode: OverlayMode;
  readonly selectedOverlayStepId: string | null;
  readonly onOverlayStepSelect: (stepId: string) => void;
  readonly fingerprintCapability?: PassageFingerprintCapability;
  readonly fingerprintRequestIdentity: string;
  readonly replaying: boolean;
  readonly themeStepAnchors: readonly ReviewedThemeAnchor[];
  readonly selectedThemeStepId: string | null;
  readonly crossPaneSession: CrossPaneResearchSession | null;
  readonly onCrossPaneStepClick: (
    side: PaneSide,
    stepKey: string,
    result: StructureStepResearchResult,
  ) => void;
  readonly onCrossPaneCandidateSelect: (candidate: CrossPaneRelationCandidate) => void;
  readonly onCrossPaneOpenCandidate: (candidate: CrossPaneRelationCandidate) => void;
  readonly onCrossPaneClose: () => void;
  readonly onCrossPaneDisconnect: () => void;
}) {
  const book = selectedBook(pane);
  const absoluteChapter = pane.location.absoluteChapterNumber;
  const [chapterEditor, setChapterEditor] = useState({
    version: chapterNavigationVersion,
    absoluteChapter,
    draft: null as string | null,
    error: null as string | null,
  });
  if (chapterEditor.version !== chapterNavigationVersion ||
      chapterEditor.absoluteChapter !== absoluteChapter) {
    setChapterEditor({ version: chapterNavigationVersion, absoluteChapter, draft: null, error: null });
  }
  const commitAbsoluteChapter = () => {
    if (chapterEditor.draft === null) return;
    const text = chapterEditor.draft.trim();
    const result = absoluteChapterToBookChapter(/^[0-9]+$/.test(text) ? Number(text) : Number.NaN);
    setChapterEditor({ ...chapterEditor, draft: null, error: result.valid ? null : result.error });
    if (result.valid && result.value.absoluteChapterNumber !== absoluteChapter) {
      onAbsoluteCommit(result.value);
    }
  };
  const chapterErrorId = `${side}-absolute-chapter-error`;
  const [copyStatus, setCopyStatus] = useState<CopyStatus>({ kind: "idle" });
  const [copySelection, setCopySelection] = useState<VerseCopySelection>({
    verseNumbers: [],
    anchorVerseNumber: null,
  });
  const [hoveredStepId, setHoveredStepId] = useState<string | null>(null);
  const [focusedStepId, setFocusedStepId] = useState<string | null>(null);
  const passageScrollElement = useRef<HTMLDivElement | null>(null);
  const [researchResults, setResearchResults] = useState<Record<string, StructureStepResearchResult>>({});
  const [openResearchStepKey, setOpenResearchStepKey] = useState<string | null>(null);
  const researchAnchorElements = useRef<Record<string, HTMLElement>>({});
  const markerElements = useRef<Record<string, HTMLButtonElement>>({});
  const researchRequestGeneration = useRef(0);
  const crossPaneSessionWasActive = useRef(false);
  useEffect(() => {
    setCopyStatus({ kind: "idle" });
    setCopySelection({ verseNumbers: [], anchorVerseNumber: null });
  }, [
    pane.workCode,
    pane.location.bookNumber,
    pane.location.chapterNumber,
    replaying,
  ]);
  useEffect(() => {
    setCopyStatus({ kind: "idle" });
    setCopySelection({ verseNumbers: [], anchorVerseNumber: null });
  }, [repository]);
  useEffect(() => {
    researchRequestGeneration.current += 1;
    setOpenResearchStepKey(null);
    setResearchResults({});
  }, [pane.workCode, pane.location.bookNumber, pane.location.chapterNumber, presentationControls.structureEnabled, replaying]);
  useEffect(() => {
    if (!presentationControls.structureEnabled) setOpenResearchStepKey(null);
  }, [presentationControls.structureEnabled]);
  useEffect(() => {
    researchRequestGeneration.current += 1;
    setOpenResearchStepKey(null);
  }, [isBase]);
  useEffect(() => {
    if (!crossPaneSession ||
        crossPaneSession.targetSide !== side ||
        !crossPaneSession.relation ||
        !crossPaneSession.candidate ||
        !themeChainReader ||
        !themeChainOverview ||
        !paneMemberId) return;
    const candidate = crossPaneSession.candidate;
    if (pane.location.book.osisId !== candidate.bookCode ||
        pane.location.chapterNumber !== candidate.chapter ||
        pane.workCode === null) return;
    const markers = passageScrollElement.current
      ? Array.from(passageScrollElement.current.querySelectorAll<HTMLElement>(
          "[data-structure-step][data-structure-range-start][data-structure-range-end]",
        ))
      : [];
    const matches = markers.filter((marker) => {
      const start = Number(marker.dataset.structureRangeStart);
      const end = Number(marker.dataset.structureRangeEnd);
      return Number.isSafeInteger(start) && Number.isSafeInteger(end) &&
        start <= candidate.endVerse && end >= candidate.startVerse;
    }).filter((marker, index, all) =>
      all.findIndex((item) => item.dataset.structureStep === marker.dataset.structureStep) === index);
    if (matches.length !== 1) {
      setOpenResearchStepKey(null);
      return;
    }
    const marker = matches[0]!;
    const key = marker.dataset.structureStep;
    if (!key) return;
    setOpenResearchStepKey(key);
    if (researchResults[key]) return;
    const start = Number(marker.dataset.structureRangeStart);
    const end = Number(marker.dataset.structureRangeEnd);
    const requestGeneration = ++researchRequestGeneration.current;
    void resolveStructureStepResearchWithReader(themeChainReader, {
      workCode: pane.workCode,
      bookCode: pane.location.book.osisId,
      chapter: pane.location.chapterNumber,
      structureStepIdentity: key,
      structureRange: { startVerse: start, endVerse: end },
      paneMembers,
    }).then((result) => {
      if (requestGeneration === researchRequestGeneration.current) {
        setResearchResults((current) => ({ ...current, [key]: result }));
      }
    });
  }, [
    crossPaneSession,
    side,
    pane.workCode,
    pane.location.book.osisId,
    pane.location.chapterNumber,
    themeChainReader,
    themeChainOverview,
    paneMemberId,
    paneMembers,
  ]);
  const combinedScrollRef = (element: HTMLDivElement | null) => {
    passageScrollElement.current = element;
    scrollRef(element);
  };
  useEffect(() => {
    if (selectedThemeStepId === null || themeStepAnchors.length === 0) return;
    const verseNumber = themeStepAnchors
      .find((anchor) =>
        anchor.bookCode === pane.location.book.osisId &&
        anchor.startChapter === pane.location.chapterNumber &&
        anchor.endChapter === pane.location.chapterNumber &&
        anchor.startVerse !== null)
      ?.startVerse;
    if (verseNumber === null || verseNumber === undefined) return;
    const verse = passageScrollElement.current?.querySelector<HTMLElement>(
      `[data-verse-number="${verseNumber}"]`,
    );
    if (verse) verse.scrollIntoView({ block: "nearest" });
  }, [selectedThemeStepId, themeStepAnchors, pane.location.chapterNumber, side]);

  useEffect(() => {
    if (
      pane.availability === "work-unavailable" ||
      pane.availability === "chapter-unavailable" ||
      pane.availability === "invalid-request" ||
      pane.readError !== null
    ) {
      setCopySelection({ verseNumbers: [], anchorVerseNumber: null });
      setCopyStatus({ kind: "idle" });
    }
  }, [
    pane.availability,
    pane.readError,
  ]);

  const copyBookAbbreviation =
    book?.abbreviation.trim()
      ? book.abbreviation
      : CANONICAL_BOOKS.find(
          (canonical) => canonical.bookNumber === pane.location.bookNumber,
        )?.abbreviation ?? "";

  const copyPassage: ScriptureCopyPassage | null =
    copyBookAbbreviation
      ? {
          bookAbbreviation: copyBookAbbreviation,
          chapterNumber: pane.location.chapterNumber,
          verses: pane.verses.map((verse) => ({
            verseNumber: verse.verseNumber,
            text: verse.text,
          })),
        }
      : null;

  const copyDisabled =
    !scriptureClipboard ||
    pane.loading ||
    pane.chapter === null ||
    pane.availability === "chapter-unavailable" ||
    pane.availability === "work-unavailable" ||
    pane.availability === "invalid-request" ||
    pane.readError !== null ||
    pane.verses.length === 0 ||
    copyBookAbbreviation.length === 0;
  const clearCopySelection = () => {
    setCopySelection({ verseNumbers: [], anchorVerseNumber: null });
    const activeVerseNumber = pane.selectedVerseNumber;
    if (activeVerseNumber !== null) {
      passageScrollElement.current
        ?.querySelector<HTMLButtonElement>(
          `button[data-verse-number="${activeVerseNumber}"]`,
        )
        ?.focus({ preventScroll: true });
    }
  };

  const selectVerseForCopy = (
    verseNumber: number,
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    const actualVerseNumbers = [...pane.verses
      .map((verse) => verse.verseNumber)
      .filter((number) => Number.isSafeInteger(number) && number > 0)]
      .filter((number, index, all) => all.indexOf(number) === index)
      .sort((left, right) => left - right);
    if (!actualVerseNumbers.includes(verseNumber)) return;

    if (event.shiftKey && copySelection.anchorVerseNumber !== null) {
      event.preventDefault();
      const anchor = copySelection.anchorVerseNumber;
      const anchorIndex = actualVerseNumbers.indexOf(anchor);
      const verseIndex = actualVerseNumbers.indexOf(verseNumber);
      if (anchorIndex >= 0 && verseIndex >= 0) {
        const first = Math.min(anchorIndex, verseIndex);
        const last = Math.max(anchorIndex, verseIndex);
        setCopySelection({
          verseNumbers: actualVerseNumbers.slice(first, last + 1),
          anchorVerseNumber: anchor,
        });
      }
    } else if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const alreadySelected = copySelection.verseNumbers.includes(verseNumber);
      const next = alreadySelected
        ? copySelection.verseNumbers.filter((number) => number !== verseNumber)
        : [...copySelection.verseNumbers, verseNumber]
          .sort((left, right) => left - right);
      setCopySelection({
        verseNumbers: next,
        anchorVerseNumber: verseNumber,
      });
    } else {
      if (event.shiftKey || event.ctrlKey || event.metaKey) event.preventDefault();
      setCopySelection({
        verseNumbers: [verseNumber],
        anchorVerseNumber: verseNumber,
      });
    }
    onVerseSelect(verseNumber);
  };

  const chapterVerseNumbers = pane.verses.map((verse) => verse.verseNumber);
  const requestedVerseStart = pane.requestedVerseRange?.verseStart ?? null;
  const multiVerseRange = pane.requestedVerseRange !== null &&
    pane.requestedVerseRange.verseStart < pane.requestedVerseRange.verseEnd
    ? pane.requestedVerseRange : null;
  const fingerprintVerse = requestedVerseStart !== null &&
    chapterVerseNumbers.includes(requestedVerseStart) ? requestedVerseStart : null;

  const copySelectedVerses = async () => {
    if (!copyPassage || !scriptureClipboard || copySelection.verseNumbers.length === 0) return;
    const result = formatVersesForCopy(copyPassage, copySelection.verseNumbers);
    if (!result.valid) {
      setCopyStatus({
        kind: "error",
        message:
          result.reason === "EMPTY_VERSE_TEXT"
            ? `第 ${pane.location.chapterNumber}:${copySelection.verseNumbers.join("、")} 节包含没有可复制正文的源数据。`
            : result.reason === "MISSING_BOOK_ABBREVIATION"
              ? "当前书卷缺少简写。"
              : "复制失败，请检查浏览器剪贴板权限。",
      });
      return;
    }
    try {
      await scriptureClipboard.writeText(result.value);
      setCopyStatus({
        kind: "success",
        message: copySelection.verseNumbers.length === 1
          ? `已复制 ${copyBookAbbreviation}${pane.location.chapterNumber}:${copySelection.verseNumbers[0]}`
          : `已复制 ${copySelection.verseNumbers.length} 节`,
      });
    } catch (error) {
      setCopyStatus({
        kind: "error",
        message: error instanceof Error
          ? error.message
          : "复制失败，请检查浏览器剪贴板权限。",
      });
    }
  };

  const copyChapter = async () => {
    if (!copyPassage || !scriptureClipboard) return;
    const result = formatChapterForCopy(copyPassage);
    if (!result.valid) {
      setCopyStatus({
        kind: "error",
        message:
          result.reason === "MISSING_BOOK_ABBREVIATION"
            ? "当前书卷缺少简写。"
            : result.reason === "EMPTY_CHAPTER"
              ? "当前章节尚未加载。"
              : result.reason === "EMPTY_VERSE_TEXT"
                ? "整章包含源数据为空的经文，未复制任何内容。"
              : "复制失败，请检查浏览器剪贴板权限。",
      });
      return;
    }
    try {
      await scriptureClipboard.writeText(result.value);
      setCopyStatus({
        kind: "success",
        message: `已复制 ${copyBookAbbreviation}${pane.location.chapterNumber} 全章`,
      });
    } catch (error) {
      setCopyStatus({
        kind: "error",
        message: error instanceof Error
          ? error.message
          : "复制失败，请检查浏览器剪贴板权限。",
      });
    }
  };

  const copySelectionCount = copySelection.verseNumbers.length;
  const copySelectionReferences = copySelection.verseNumbers
    .map((verseNumber) =>
      `${copyBookAbbreviation}${pane.location.chapterNumber}:${verseNumber}`)
    .join("、");
  const copySelectionAriaLabel = copySelectionCount === 1
    ? `复制 ${copySelectionReferences}`
    : copySelectionCount > 1
      ? `复制 ${copySelectionReferences}`
      : "复制所选";

  return (
    <section
      id={`${side}-scripture-pane`}
      data-pane-side={side}
      className={isBase ? "pane base-pane" : "pane target-pane"}
    >
      <div className="pane-heading-row passage-header">
        <h2 tabIndex={-1}>{pane.workCode ?? "Select a Work"} — {selectedReference(pane)}</h2>
        <div className="passage-header-actions" aria-label={`${side} passage actions`}>
          {copySelectionCount > 0 ? (
            <div className="selection-copy-toolbar" role="toolbar" aria-label={`${side} selection copy`}>
              <span className="selection-copy-count">
                已选 {copySelectionCount} 节
              </span>
              <button
                type="button"
                className="copy-action"
                disabled={copyDisabled}
                aria-label={copySelectionAriaLabel}
                onClick={(event) => {
                  event.stopPropagation();
                  void copySelectedVerses();
                }}
              >
                {copySelectionCount === 1 ? `复制 ${copySelectionReferences}` : "复制所选"}
              </button>
              <button
                type="button"
                className="copy-action"
                disabled={copyDisabled}
                aria-label={`复制 ${pane.workCode ?? ""} ${copyBookAbbreviation}${pane.location.chapterNumber} 全章`}
                onClick={(event) => {
                  event.stopPropagation();
                  void copyChapter();
                }}
              >
                复制本章
              </button>
              <button
                type="button"
                className="copy-action copy-clear"
                onClick={(event) => {
                  event.stopPropagation();
                  clearCopySelection();
                }}
              >
                清除
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="copy-action chapter-copy"
              disabled={copyDisabled}
              aria-label={`复制 ${pane.workCode ?? ""} ${copyBookAbbreviation}${pane.location.chapterNumber} 全章`}
              onClick={(event) => {
                event.stopPropagation();
                void copyChapter();
              }}
            >
              复制本章
            </button>
          )}
          {overlayModeControls}
        </div>
      </div>
      <div className="locator" role="group" aria-label={`${side} chapter locator`}>
        <label className="locator-book">
          Book
          <select
            aria-label={`${side} Book`}
            title={book ? bookSelectorLabel(book) : undefined}
            value={pane.location.bookNumber}
            onChange={(event) => onBookChange(Number(event.target.value))}
          >
            {pane.books.map((item) => (
              <option key={item.bookNumber} value={item.bookNumber}>
                {bookSelectorLabel(item)}
              </option>
            ))}
          </select>
        </label>
        <label>
          Chapter
          <select
            aria-label={`${side} Chapter`}
            value={pane.location.chapterNumber}
            onChange={(event) => onChapterChange(Number(event.target.value))}
          >
            {Array.from({ length: book?.chapterCount ?? 0 }, (_, index) => (
              <option key={index + 1} value={index + 1}>
                {index + 1}
              </option>
            ))}
          </select>
        </label>
        <label>
          Absolute
          <input
            aria-label={`${side} Absolute chapter`}
            type="text"
            inputMode="numeric"
            value={chapterEditor.draft ?? String(absoluteChapter)}
            aria-invalid={chapterEditor.error !== null}
            aria-describedby={chapterEditor.error ? chapterErrorId : undefined}
            onChange={(event) => setChapterEditor({ ...chapterEditor, draft: event.target.value, error: null })}
            onBlur={commitAbsoluteChapter}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                commitAbsoluteChapter();
              }
            }}
          />
        </label>
        {chapterEditor.error && (
          <p id={chapterErrorId} className="validation-error" role="alert">
            {chapterEditor.error}
          </p>
        )}
      </div>
      {overlayPreview}
      {copyStatus.kind !== "idle" && (
        <p
          className={copyStatus.kind === "error" ? "copy-status copy-status-error" : "copy-status"}
          role="status"
          aria-live="polite"
        >
          {copyStatus.message}
        </p>
      )}
      <PassageFingerprintPanel
        side={side}
        workCode={pane.workCode}
        capability={fingerprintCapability}
        targetVerseNumbers={pane.workCode === "KJV" || pane.workCode === "JND"
          ? chapterVerseNumbers
          : undefined}
        presentationControls={presentationControls}
        requestIdentity={fingerprintRequestIdentity}
        query={
          pane.workCode && pane.chapter && !pane.loading && !replaying &&
          !pane.readError &&
          (pane.availability === "available" || pane.availability === "verse-unavailable") &&
          chapterVerseNumbers.length > 0
            ? {
              workCode: pane.workCode,
              passage: {
                bookCode: pane.location.book.osisId,
                startChapter: pane.location.chapterNumber,
                endChapter: pane.location.chapterNumber,
                startVerse: fingerprintVerse ?? Math.min(...chapterVerseNumbers),
                endVerse: fingerprintVerse ?? Math.max(...chapterVerseNumbers),
              },
            } : null
        }
      >
      {(structure) => {
        const effectiveStructureSteps = withApprovedAnalysisStepMarkers(
          structure.steps,
          l2l3Pilot,
          l2l3StepAnalysis,
          approvedAnalysisRegistry,
          pane.workCode,
          pane.location.book.osisId,
          pane.location.chapterNumber,
        );
        return (
      <div
        ref={combinedScrollRef}
        className="verses"
        aria-label={`${side} Scripture passage`}
      >
        {pane.loading && <p role="status">Loading Scripture…</p>}
        {pane.readError && (
          <p className="read-error" role="alert">
            Scripture read failed: {pane.readError}
          </p>
        )}
        {!pane.loading && !pane.readError && (
          <>
            {pane.availability === "work-unavailable" && (
              <p role="status">This Work is unavailable.</p>
            )}
            {pane.availability === "chapter-unavailable" && (
              <p role="status">This Chapter is unavailable.</p>
            )}
            {pane.availability === "verse-unavailable" && (
              <p role="status">
                Verse {requestedVerseStart} is unavailable in this Chapter.
              </p>
            )}
            {pane.availability === "invalid-request" && (
              <p role="alert">The requested Scripture position is invalid.</p>
            )}
            {(pane.availability === "available" ||
              pane.availability === "verse-unavailable") &&
              pane.chapter && (
              <>
                {multiVerseRange && (
                  <p className="requested-range-label">
                    Requested verses {multiVerseRange.verseStart}–{multiVerseRange.verseEnd}
                  </p>
                )}
                {pane.verses.map((verse) => {
                  if (
                    pane.workCode === "JND" &&
                    pane.location.book.osisId === "Prov" &&
                    pane.location.chapterNumber === 31 &&
                    verse.verseNumber === 10 &&
                    verse.text.length === 0 &&
                    !includesRequestedVerse(multiVerseRange, verse.verseNumber)
                  ) return null;
                  const themeAnchor = themeStepAnchors.find((anchor) =>
                    anchor.bookCode === pane.location.book.osisId &&
                    anchor.startChapter === pane.location.chapterNumber &&
                    anchor.endChapter === pane.location.chapterNumber &&
                    anchor.startVerse !== null &&
                    verse.verseNumber >= anchor.startVerse &&
                    verse.verseNumber <= (anchor.endVerse ?? anchor.startVerse),
                  );
                  const decoration = decorateOverlayVerse(
                    overlayPassage, verse, structure.structureVisible ? "OFF" : overlayMode,
                    hoveredStepId ?? focusedStepId ?? selectedOverlayStepId,
                  );
                  const stepDecoration = structure.workCode ? decoratePassageFingerprintVerse(
                    effectiveStructureSteps, structure.workCode, verse, structure.activeKey, structure.focusedKey,
                  ) : undefined;
                  const approvedWorkCode = pane.workCode === "CUVS" || pane.workCode === "KJV"
                    ? pane.workCode
                    : null;
                  const approvedPackage = approvedWorkCode && approvedAnalysisRegistry
                    ? approvedAnalysisRegistry.findPackage({
                        sourceWorkCode: "CUVS",
                        osisBookCode: pane.location.book.osisId,
                        chapter: pane.location.chapterNumber,
                      })
                    : null;
                  const approvedEntry = approvedWorkCode && approvedPackage
                    ? approvedPackage.stepCatalog.entries.find((entry) =>
                        entry.chapter === pane.location.chapterNumber &&
                        entry.startVerse === verse.verseNumber &&
                        l2l3StepAnalysis?.appliesTo({
                          workCode: approvedWorkCode,
                          bookCode: pane.location.book.osisId,
                          chapter: pane.location.chapterNumber,
                          stepOrder: entry.stepOrder,
                          startVerse: entry.startVerse,
                          endVerse: entry.endVerse,
                        }))
                    : l2l3Pilot && approvedWorkCode
                      ? l2l3Pilot.approvedStepCatalog.entries.find((entry) =>
                          entry.chapter === pane.location.chapterNumber &&
                          entry.startVerse === verse.verseNumber &&
                          l2l3StepAnalysis?.appliesTo({
                            workCode: approvedWorkCode,
                            bookCode: pane.location.book.osisId,
                            chapter: pane.location.chapterNumber,
                            stepOrder: entry.stepOrder,
                            startVerse: entry.startVerse,
                            endVerse: entry.endVerse,
                          }))
                      : undefined;
                  const approvedMarkerKey = approvedEntry
                    ? JSON.stringify(["approved-analysis", approvedWorkCode, approvedEntry.osisBookCode, approvedEntry.chapter, approvedEntry.stepOrder])
                    : null;
                  const approvedMarkerAlreadyShown = Boolean(
                    approvedEntry &&
                    stepDecoration?.isMarker &&
                    stepDecoration.step.stepOrder === approvedEntry.stepOrder &&
                    stepDecoration.rangeStart === approvedEntry.startVerse &&
                    stepDecoration.rangeEnd === approvedEntry.endVerse,
                  );
                  const researchResult = stepDecoration
                    ? researchResults[stepDecoration.step.key] ?? null
                    : null;
                  const researchMatch = researchResult?.kind === "THEME_CHAIN_MATCH";
                  const researchAmbiguous = researchResult?.kind === "THEME_CHAIN_AMBIGUOUS";
                  const copySelected = copySelection.verseNumbers.includes(verse.verseNumber);
                  const rangeMember = includesRequestedVerse(multiVerseRange, verse.verseNumber);
                  return (
                  <div key={verse.verseNumber}
                    className={stepDecoration ? [
                      "structure-verse", `structure-token-${stepDecoration.token}`,
                      stepDecoration.isStart ? "structure-start" : "",
                      stepDecoration.isEnd ? "structure-end" : "",
                      stepDecoration.isFocused ? "structure-focused" : "",
                      stepDecoration.isActive ? "structure-active" : "",
                      stepDecoration.isDimmed ? "structure-dimmed" : "",
                      researchMatch ? "structure-theme-chain-match" : "",
                      researchAmbiguous ? "structure-theme-chain-ambiguous" : "",
                      copySelected ? "copy-selected" : "",
                      pane.selectedVerseNumber === verse.verseNumber ? "active-verse" : "",
                    ].filter(Boolean).join(" ") : [
                      "verse-row",
                      copySelected ? "copy-selected" : "",
                      pane.selectedVerseNumber === verse.verseNumber ? "active-verse" : "",
                    ].filter(Boolean).join(" ")}
                    data-structure-step={stepDecoration?.step.key}
                    data-structure-start={stepDecoration?.isStart || undefined}
                    data-structure-end={stepDecoration?.isEnd || undefined}
                    data-structure-range-start={stepDecoration?.rangeStart}
                    data-structure-range-end={stepDecoration?.rangeEnd}>
                  {approvedEntry && !approvedMarkerAlreadyShown && approvedMarkerKey && (
                    <button
                      ref={(element) => {
                        if (element) markerElements.current[approvedMarkerKey] = element;
                      }}
                      type="button"
                      className="structure-marker"
                      aria-label={`Focus Step ${approvedEntry.stepOrder} in ${side} ${approvedEntry.osisBookCode} L2/L3 observation and relationship`}
                      onClick={() => {
                        researchRequestGeneration.current += 1;
                        if (crossPaneSession?.sourceSide === side) onCrossPaneClose();
                        presentationControls.closeAnalysis();
                        setOpenResearchStepKey(approvedMarkerKey);
                        setResearchResults((current) => ({
                          ...current,
                          [approvedMarkerKey]: {
                            kind: "UNAVAILABLE",
                            reason: "THEME_CHAIN_READER_NO_DATA",
                            message: "No approved Theme Chain analysis is available for this location.",
                          },
                        }));
                      }}
                    >
                      Step {approvedEntry.stepOrder}
                    </button>
                  )}
                  {stepDecoration?.isMarker && (
                    <button
                      ref={(element) => {
                        if (element) {
                          markerElements.current[stepDecoration.step.key] = element;
                          researchAnchorElements.current[stepDecoration.step.key] = element;
                        }
                      }}
                      data-structure-range-start={stepDecoration.rangeStart}
                      data-structure-range-end={stepDecoration.rangeEnd}
                      type="button"
                      className={[
                        "structure-marker",
                        researchMatch ? "structure-marker-theme-chain" : "",
                        researchAmbiguous ? "structure-marker-ambiguous" : "",
                      ].filter(Boolean).join(" ")}
                      aria-label={`Focus Step ${stepDecoration.step.stepOrder} in ${side} ${
                        (l2l3StepAnalysis?.appliesTo({
                          workCode: pane.workCode ?? "",
                          bookCode: pane.location.book.osisId,
                          chapter: pane.location.chapterNumber,
                          stepOrder: stepDecoration.step.stepOrder,
                          startVerse: stepDecoration.rangeStart,
                          endVerse: stepDecoration.rangeEnd,
                        }) || l2l3Pilot?.appliesTo({
                          workCode: pane.workCode ?? "",
                          bookCode: pane.location.book.osisId,
                          chapter: pane.location.chapterNumber,
                          stepOrder: stepDecoration.step.stepOrder,
                          startVerse: stepDecoration.rangeStart,
                          endVerse: stepDecoration.rangeEnd,
                        })) ? "Ruth L2/L3 observation and relationship" :
                          researchMatch ? "Theme Chain matched structure" :
                          researchAmbiguous ? "Theme Chain ambiguous structure with multiple candidates" :
                          "Fingerprint analysis"
                      }`}
                      aria-current={stepDecoration.isActive ? "step" : undefined}
                      aria-describedby={researchAmbiguous ? `structure-ambiguous-${side}-${stepDecoration.step.stepOrder}` : undefined}
                      onFocus={() => structure.focusStep(stepDecoration.step.key)}
                      onBlur={() => structure.focusStep(null)}
                      onMouseEnter={() => structure.hoverStep(stepDecoration.step.key)}
                      onMouseLeave={() => structure.hoverStep(null)}
                      onClick={async () => {
                        const requestGeneration = ++researchRequestGeneration.current;
                        if (openResearchStepKey === stepDecoration.step.key) {
                          setOpenResearchStepKey(null);
                          if (crossPaneSession?.sourceStepKey === stepDecoration.step.key) onCrossPaneClose();
                          return;
                        }
                        if (crossPaneSession?.sourceSide === side) onCrossPaneClose();
                        const key = stepDecoration.step.key;
                        const pilotAddress: PilotStepAddress | null =
                          l2l3Pilot && pane.workCode
                            ? {
                                workCode: pane.workCode,
                                bookCode: pane.location.book.osisId,
                                chapter: pane.location.chapterNumber,
                                stepOrder: stepDecoration.step.stepOrder,
                                startVerse: stepDecoration.rangeStart,
                                endVerse: stepDecoration.rangeEnd,
                              }
                            : null;
                        if (pilotAddress &&
                            (l2l3StepAnalysis?.appliesTo(pilotAddress) ||
                             l2l3Pilot?.appliesTo(pilotAddress) ||
                             (pilotAddress.workCode === "CUVS" &&
                              approvedAnalysisRegistry?.findPackage({
                                sourceWorkCode: "CUVS",
                                osisBookCode: pilotAddress.bookCode,
                                chapter: pilotAddress.chapter,
                              })?.stepCatalog.hasExact(pilotAddress)))) {
                          presentationControls.closeAnalysis();
                          setOpenResearchStepKey(key);
                          const result: StructureStepResearchResult = {
                            kind: "UNAVAILABLE",
                            reason: "THEME_CHAIN_READER_NO_DATA",
                            message: "No approved Theme Chain analysis is available for this location.",
                          };
                          setResearchResults((current) => ({ ...current, [key]: result }));
                          onCrossPaneStepClick(side, key, result);
                          return;
                        }
                        structure.selectStep(stepDecoration.step.key);
                        setOpenResearchStepKey(key);
                        if (!researchResults[key] && themeChainReader && themeChainOverview && paneMemberId) {
                          const result = await resolveStructureStepResearchWithReader(themeChainReader, {
                            workCode: pane.workCode ?? "",
                            bookCode: pane.location.book.osisId,
                            chapter: pane.location.chapterNumber,
                            structureStepIdentity: stepDecoration.step.key,
                            structureRange: {
                              startVerse: stepDecoration.rangeStart,
                              endVerse: stepDecoration.rangeEnd,
                            },
                            paneMembers,
                          });
                          if (requestGeneration === researchRequestGeneration.current) {
                            setResearchResults((current) => ({ ...current, [key]: result }));
                            onCrossPaneStepClick(side, key, result);
                          }
                        } else if (!researchResults[key]) {
                          const result: StructureStepResearchResult = {
                            kind: "UNAVAILABLE",
                            reason: "THEME_CHAIN_READER_NO_DATA",
                            message: "No approved Theme Chain analysis is available for this location.",
                          };
                          setResearchResults((current) => ({
                            ...current,
                            [key]: result,
                          }));
                          onCrossPaneStepClick(side, key, result);
                        } else {
                          onCrossPaneStepClick(side, key, researchResults[key]!);
                        }
                      }}>
                      Step {stepDecoration.step.stepOrder}
                      {researchMatch && <span aria-label="Theme Chain match">链</span>}
                      {researchAmbiguous && <span id={`structure-ambiguous-${side}-${stepDecoration.step.stepOrder}`} aria-label="存在多个研究步骤候选">候选</span>}
                    </button>
                  )}
                  <button
                    data-verse-number={verse.verseNumber}
                    data-requested-range={rangeMember || undefined}
                    type="button"
                    className={[
                      "verse",
                      pane.selectedVerseNumber === verse.verseNumber ? "active" : "",
                      copySelected ? "copy-selected" : "",
                      decoration ? `fp-overlay fp-${overlayMode.toLowerCase()} fp-token-${decoration.step.visualToken}` : "",
                      themeAnchor ? "theme-step-verse theme-step-verse-active" : "",
                      decoration?.isStart ? "fp-start" : "",
                      decoration?.isEnd ? "fp-end" : "",
                      decoration?.isActive ? "fp-emphasis" : "",
                    ].filter(Boolean).join(" ")}
                    data-fp-step={decoration?.step.stepId}
                    data-fp-start={decoration?.isStart || undefined}
                    data-fp-end={decoration?.isEnd || undefined}
                    aria-pressed={
                      pane.selectedVerseNumber === verse.verseNumber
                    }
                    data-copy-selected={copySelected ? "true" : undefined}
                    aria-label={(verse.text.length === 0
                      ? `Verse ${verse.verseNumber}: 正文为空（源数据）`
                      : `Verse ${verse.verseNumber}: ${verse.text}`) +
                      (rangeMember ? " (in requested range)" : "")}
                    onMouseEnter={() => setHoveredStepId(decoration?.step.stepId ?? null)}
                    onMouseLeave={() => setHoveredStepId(null)}
                    onFocus={() => setFocusedStepId(decoration?.step.stepId ?? null)}
                    onBlur={() => setFocusedStepId(null)}
                    onClick={(event) => {
                      selectVerseForCopy(verse.verseNumber, event);
                      if (decoration) onOverlayStepSelect(decoration.step.stepId);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.preventDefault();
                        clearCopySelection();
                      }
                    }}
                  >
                    <b>{verse.verseNumber}</b>
                    <span>
                      {decoration?.isStart && overlayMode === "FOCUS" && (
                        <span className="fp-step-cue">
                          {decoration.step.label} · {decoration.step.sourceRange}
                        </span>
                      )}
                      {verse.text.length === 0
                        ? <span className="empty-verse-source-warning">正文为空（源数据）</span>
                        : verse.text}
                    </span>
                  </button>
                  </div>
                  );
                })}
                {pane.verses.length === 0 && (
                  <p role="status">No Verses are recorded for this Chapter.</p>
                )}
                {openResearchStepKey && structure.model && passageScrollElement.current && (() => {
                  const markerElement = markerElements.current[openResearchStepKey];
                  const result = researchResults[openResearchStepKey];
                  if (!markerElement || !result) return null;
                  const structureStep = effectiveStructureSteps.find((step) => step.key === openResearchStepKey);
                  let fingerprintStep: import("./application/fingerprint/getFingerprintsForPassage.js").PassageFingerprintStep | null = null;
                  for (const fp of structure.model.fingerprints) {
                    for (const revision of fp.revisions) {
                      fingerprintStep = revision.steps.find((step) =>
                        step.stepOrder === structureStep?.stepOrder) ?? fingerprintStep;
                    }
                  }
                  const chapterTheme = themeChainOverview?.chapters.find((chapter) =>
                    chapter.memberContent.some((content) =>
                      content.memberId === paneMemberId &&
                      content.chapterNumber === pane.location.chapterNumber),
                  )?.themeName ?? null;
                  return (
                    <StructureStepResearchCard
                      key={openResearchStepKey}
                      side={side}
                      paneElement={passageScrollElement.current}
                      anchorElement={markerElement}
                      stepKey={openResearchStepKey}
                      stepOrder={structureStep?.stepOrder ?? 0}
                      l2l3Pilot={l2l3Pilot}
                      l2l3StepAnalysis={l2l3StepAnalysis}
                      approvedAnalysisRegistry={approvedAnalysisRegistry}
                      themeChainInitializationFailed={themeChainInitializationFailed}
                      analysisState={structureStep && pane.workCode && approvedAnalysisRegistry
                        ? resolveAnalysisUiState({
                            address: {
                              workCode: pane.workCode,
                              bookCode: pane.location.book.osisId,
                              chapter: pane.location.chapterNumber,
                              stepOrder: structureStep.stepOrder,
                              startVerse: structureStep.startVerse,
                              endVerse: structureStep.endVerse,
                            },
                            registry: approvedAnalysisRegistry,
                            runtimeStatus: approvedAnalysisRuntimeStatus,
                          })
                        : undefined}
                      pilotAddress={structureStep && pane.workCode ? {
                        workCode: pane.workCode,
                        bookCode: pane.location.book.osisId,
                        chapter: pane.location.chapterNumber,
                        stepOrder: structureStep.stepOrder,
                        startVerse: structureStep.startVerse,
                        endVerse: structureStep.endVerse,
                      } : null}
                      result={result}
                      fingerprintStep={fingerprintStep}
                      chapterTheme={chapterTheme}
                      relation={crossPaneSession?.relation ?? null}
                      candidate={crossPaneSession?.candidate ?? null}
                      relationStatus={crossPaneSession?.resolution ?? null}
                      onSelectCandidate={onCrossPaneCandidateSelect}
                      onOpenCandidate={onCrossPaneOpenCandidate}
                      onDisconnect={onCrossPaneDisconnect}
                      onClose={() => {
                        researchRequestGeneration.current += 1;
                        setOpenResearchStepKey(null);
                        onCrossPaneClose();
                        markerElements.current[openResearchStepKey]?.focus({ preventScroll: true });
                      }}
                    />
                  );
                })()}
              </>
            )}
          </>
        )}
      </div>
        );
      }}
      </PassageFingerprintPanel>
    </section>
  );
}

export default function App({
  repository: initialRepository,
  scriptureSearchCapability,
  scriptureSearchHistoryStore,
  historyPersistence,
  scriptureClipboard,
  customCandidateRouteStore,
  fingerprintOverlayPreview,
  fingerprintCapability,
  bibleLibraryManagement,
  themeChainReader,
  themeChainV3Runtime,
  sharedThemeChainPresentationPreviewEnabled,
  l2l3Pilot,
  l2l3StepAnalysis,
  approvedAnalysisRegistry,
  approvedAnalysisRuntimeStatus,
  formulaIndexCapability,
  formulaChapterPairCapability,
  formulaPreviewCapability,
  ref,
  researchService: _researchService,
  historyRead: _historyRead,
  evidenceCapability: _evidenceCapability,
}: {
  readonly repository: BibleRepository;
  readonly scriptureSearchCapability?: ScriptureSearchCapability;
  readonly scriptureSearchHistoryStore?: ScriptureSearchHistoryStore;
  readonly historyPersistence: HistoryPersistencePort;
  readonly scriptureClipboard?: ScriptureClipboard;
  readonly customCandidateRouteStore?: CustomCandidateRouteStore;
  readonly researchService?: ResearchService;
  readonly historyRead?: ResearchHistoryReadCapability;
  readonly evidenceCapability?: EvidenceWorkbenchCapability;
  readonly fingerprintOverlayPreview?: FingerprintOverlayPreview;
  readonly fingerprintCapability?: PassageFingerprintCapability;
  readonly bibleLibraryManagement?: BibleLibraryManagementCapability;
  readonly themeChainReader?: ReviewedThemeChainReader;
  readonly themeChainV3Runtime?: BrowserReviewedThemeChainV3Runtime;
  readonly sharedThemeChainPresentationPreviewEnabled?: boolean;
  readonly l2l3Pilot?: RuthL2L3PilotCapability;
  readonly l2l3StepAnalysis?: StepAnalysisAdapter;
  readonly approvedAnalysisRegistry?: ApprovedAnalysisPackageRegistry;
  readonly approvedAnalysisRuntimeStatus?: ApprovedAnalysisRuntimeStatus;
  readonly formulaIndexCapability?: FormulaIndexCapability;
  readonly formulaChapterPairCapability?: FormulaChapterPairCapability;
  readonly formulaPreviewCapability?: FormulaScripturePreviewCapability;
  readonly ref?: Ref<ScripturePaneNavigation>;
}) {
  const [approvedAnalysisLiveStatus, setApprovedAnalysisLiveStatus] =
    useState<ApprovedAnalysisRuntimeStatus>(
      approvedAnalysisRuntimeStatus ??
      approvedAnalysisRegistry?.getRuntimeStatus?.() ??
      "READY",
    );
  const [, setApprovedAnalysisPackageRevision] = useState(0);
  useEffect(() => {
    if (approvedAnalysisRuntimeStatus) {
      setApprovedAnalysisLiveStatus(approvedAnalysisRuntimeStatus);
      return;
    }
    if (!approvedAnalysisRegistry) {
      setApprovedAnalysisLiveStatus("READY");
      return;
    }
    setApprovedAnalysisLiveStatus(approvedAnalysisRegistry.getRuntimeStatus());
    const unsubscribeStatus = approvedAnalysisRegistry.subscribeRuntimeStatus(setApprovedAnalysisLiveStatus);
    const unsubscribePackages = approvedAnalysisRegistry.subscribePackages(() => {
      setApprovedAnalysisLiveStatus(approvedAnalysisRegistry.getRuntimeStatus());
      setApprovedAnalysisPackageRevision((revision) => revision + 1);
    });
    return () => {
      unsubscribeStatus();
      unsubscribePackages();
    };
  }, [approvedAnalysisRegistry, approvedAnalysisRuntimeStatus]);

  const [repository, setRepository] = useState(initialRepository);
  const [structureEnabled, setStructureEnabled] = useState(true);
  const [analysisEnabled, setAnalysisEnabled] = useState(false);
  const [themeChainOpen, setThemeChainOpen] = useState(false);
  const [themeChainPreviewInitialization, setThemeChainPreviewInitialization] =
    useState<ReviewedThemeChainPreviewInitialization>("loading");
  const [themeChainLoadAttempt, setThemeChainLoadAttempt] = useState(0);
  const [themeChainOverview, setThemeChainOverview] =
    useState<ReviewedThemeChainOverview | null>(null);
  const [themeChainInitializationFailed, setThemeChainInitializationFailed] = useState(false);
  const [themeSelectedSequenceNo, setThemeSelectedSequenceNo] =
    useState<number | null>(null);
  const [themeSelectedStepId, setThemeSelectedStepId] = useState<string | null>(null);
  const [themeStepMemberAnchors, setThemeStepMemberAnchors] =
    useState<Record<string, readonly ReviewedThemeAnchor[]>>({});
  const [themeChainStatus, setThemeChainStatus] = useState<{
    readonly datasetCode: string;
    readonly revisionNumber: number;
    readonly publicationStatus: "PUBLISHED";
    readonly sourceProvider: string;
    readonly revisionId: string;
  } | null>(null);
  const [crossPaneSession, setCrossPaneSession] =
    useState<CrossPaneResearchSession | null>(null);

  useEffect(() => {
    setThemeChainInitializationFailed(false);
    setThemeChainPreviewInitialization("loading");
    if (!themeChainReader) {
      setThemeChainPreviewInitialization("unavailable");
      return;
    }
    let disposed = false;
    void themeChainReader.listDatasets()
      .then(async (datasets) => {
        if (disposed) return;
        const dataset = datasets[0];
        if (!dataset) {
          if (!disposed) {
            setThemeChainOverview(null);
            setThemeChainStatus(null);
            setThemeChainPreviewInitialization("empty");
          }
          return;
        }
        const overview = await themeChainReader.loadOverview(dataset.datasetId);
        if (disposed) return;
        if (!overview) {
          setThemeChainOverview(null);
          setThemeChainStatus(null);
          setThemeChainPreviewInitialization("unavailable");
          return;
        }
        setThemeChainOverview(overview);
        const { dataset: summary } = overview;
        setThemeChainStatus({
          datasetCode: summary.datasetCode,
          revisionNumber: summary.currentRevision.revisionNumber,
          publicationStatus: summary.currentRevision.publicationStatus,
          sourceProvider: summary.currentRevision.sourceProvider,
          revisionId: summary.currentRevision.revisionId,
        });
        setThemeChainPreviewInitialization("ready");
      })
      .catch((error: unknown) => {
        if (!disposed) {
          if (import.meta.env.DEV) {
            console.error("Reviewed Theme Chain preview initialization failed.", error);
          }
          setThemeChainInitializationFailed(true);
          setThemeChainOverview(null);
          setThemeChainStatus(null);
          setThemeChainPreviewInitialization("error");
        }
      });
    return () => { disposed = true; };
  }, [themeChainReader, themeChainLoadAttempt]);

  const toggleThemeChain = () => {
    setThemeChainOpen((current) => {
      if (current) {
        setThemeChainStatus(null);
        setThemeSelectedSequenceNo(null);
        setThemeSelectedStepId(null);
        setThemeStepMemberAnchors({});
        setCrossPaneSession(null);
        return false;
      }
      if (themeChainOverview) {
        const { dataset } = themeChainOverview;
        setThemeChainStatus({
          datasetCode: dataset.datasetCode,
          revisionNumber: dataset.currentRevision.revisionNumber,
          publicationStatus: dataset.currentRevision.publicationStatus,
          sourceProvider: dataset.currentRevision.sourceProvider,
          revisionId: dataset.currentRevision.revisionId,
        });
      }
      return true;
    });
  };

  const analysisControl = useRef<HTMLInputElement>(null);
  const [overlayModes, setOverlayModes] = useState<Record<PaneSide, OverlayMode>>({
    left: "SUBTLE", right: "SUBTLE",
  });
  const [overlaySelections, setOverlaySelections] = useState<Record<PaneSide, string | null>>({
    left: null, right: null,
  });
  const [startup, setStartup] = useState<StartupState>("loading");
  const [startupError, setStartupError] = useState<string | null>(null);
  const [works, setWorks] = useState<readonly BibleWork[]>([]);
  const [workspaceView, setWorkspaceView] =
    useState<"comparison" | "search" | "formula-index">("comparison");
  const [formulaWorkspaceSession, setFormulaWorkspaceSession] =
    useState<FormulaWorkspaceSession>(createFormulaWorkspaceSession);
  const [searchSession, setSearchSession] =
    useState<ScriptureSearchSession | null>(null);
  const [historyHydration, setHistoryHydration] =
    useState<HistoryHydrationState>({ status: "loading", attempt: 0 });
  const [historySessionReady, setHistorySessionReady] = useState(false);
  const [historyDurability, setHistoryDurability] =
    useState<HistoryDurabilityState>({ status: "idle" });
  const [comparison, setComparison] = useState(() => ({
    leftPane: initialPane(),
    rightPane: initialPane(),
    baseSide: "left" as PaneSide,
    selectedTransform: null as CandidateLabel | null,
    historyTimeline: createHistoryTimeline(),
    historyError: null as string | null,
    replaying: false,
  }));
  const [customCandidateRoutes, setCustomCandidateRoutes] = useState<
    readonly CustomCandidateRoute[]
  >(() =>
    loadCustomCandidateRoutes(customCandidateRouteStore).flatMap((normalized) => {
      const parsed = parseCustomCandidateFormula(normalized);
      if (!parsed.valid) return [];
      return [{
        id: `custom:${parsed.normalized}` as `custom:${string}`,
        normalized: parsed.normalized,
        formula: parsed.value,
      }];
    }),
  );
  const customCandidateRoutesRef = useRef(customCandidateRoutes);
  const [customCandidateRouteSaveError, setCustomCandidateRouteSaveError] =
    useState<string | null>(null);
  const {
    leftPane,
    rightPane,
    baseSide,
    selectedTransform,
    historyTimeline,
    historyError,
    replaying,
  } = comparison;
  const overlayPassage = (side: PaneSide) => {
    const pane = side === "left" ? leftPane : rightPane;
    return import.meta.env.DEV && fingerprintOverlayPreview
      ? matchOverlayPassage(fingerprintOverlayPreview.passages, pane.workCode,
          pane.location.bookNumber, pane.location.chapterNumber)
      : undefined;
  };
  const paneStates = useRef({ leftPane, rightPane });
  paneStates.current = { leftPane, rightPane };
  const requestVersions = useRef<Record<PaneSide, number>>({
    left: 0,
    right: 0,
  });
  const resolutionVersions = useRef<Record<PaneSide, number>>({
    left: 0,
    right: 0,
  });
  const resolutionPending = useRef<Record<PaneSide, boolean>>({
    left: false,
    right: false,
  });
  const [scrollRevision, setScrollRevision] = useState(0);
  const leftScrollRef = useRef<HTMLDivElement | null>(null);
  const rightScrollRef = useRef<HTMLDivElement | null>(null);
  const overlayScroll = useRef<{ left: number; right: number } | null>(null);
  const changeOverlayMode = (side: PaneSide, mode: OverlayMode) => {
    overlayScroll.current = {
      left: leftScrollRef.current?.scrollTop ?? 0,
      right: rightScrollRef.current?.scrollTop ?? 0,
    };
    setOverlayModes((current) => ({ ...current, [side]: mode }));
    if (mode === "OFF") {
      setOverlaySelections((current) => ({ ...current, [side]: null }));
    }
  };
  const renderOverlayModeControls = (side: PaneSide) =>
    !themeChainOpen && import.meta.env.DEV && fingerprintOverlayPreview ? (
      <FingerprintOverlayModeControls
        side={side}
        mode={overlayModes[side]}
        onModeChange={(mode) => changeOverlayMode(side, mode)}
      />
    ) : null;
  const renderOverlayPreview = (side: PaneSide) =>
    !themeChainOpen && import.meta.env.DEV && fingerprintOverlayPreview ? (
      <FingerprintOverlayPanel
        side={side}
        passage={overlayPassage(side)}
        mode={overlayModes[side]}
        selectedStepId={overlaySelections[side]}
        provenance={fingerprintOverlayPreview.provenance}
      />
    ) : null;
  useLayoutEffect(() => {
    if (overlayScroll.current) {
      if (leftScrollRef.current) leftScrollRef.current.scrollTop = overlayScroll.current.left;
      if (rightScrollRef.current) rightScrollRef.current.scrollTop = overlayScroll.current.right;
      overlayScroll.current = null;
    }
  }, [overlayModes]);
  const replayScrollPlan = useRef<
    Partial<
      Record<
        PaneSide,
        {
          readonly action: "top" | "ensure-verse";
          readonly verseNumber: number | null;
        }
      >
    >
  >({});
  const replayVersion = useRef(0);
  const transitionVersion = useRef(0);
  const hydrationAttempt = useRef(0);
  const initializedHistoryAttempt = useRef(0);
  const initialReplayAttempt = useRef(0);
  const saveGeneration = useRef(0);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const pendingCapture = useRef<{
    readonly version: number;
    readonly cause: HistoryCause;
  } | null>(null);
  const libraryRefresh = useRef<{
    readonly left: PaneState;
    readonly right: PaneState;
    readonly works: readonly BibleWork[];
    readonly changedSide: PaneSide | null;
  } | null>(null);

  const loadHistory = useCallback(async () => {
    const attempt = ++hydrationAttempt.current;
    setHistorySessionReady(false);
    setHistoryHydration({ status: "loading", attempt });
    try {
      const result = await historyPersistence.load();
      if (hydrationAttempt.current !== attempt) return;
      let timeline: HistoryTimelineState = createHistoryTimeline();
      let origin: HistoryLoadOrigin = "missing";
      if (result.status === "loaded") {
        const validation = validatePersistedHistoryTimeline(result.timeline);
        if (!validation.valid) {
          throw new HistoryPersistenceError(
            "malformed",
            `Persisted History is invalid: ${validation.error}`,
          );
        }
        timeline = validation.timeline;
        origin =
          timeline.entries.length === 0 ? "empty" : "non-empty";
      }
      setComparison((current) => ({
        ...current,
        historyTimeline: timeline,
        historyError: null,
      }));
      setHistoryDurability(
        origin === "non-empty" || origin === "empty"
          ? { status: "saved" }
          : { status: "idle" },
      );
      setHistoryHydration({ status: "ready", attempt, origin });
    } catch (error) {
      if (hydrationAttempt.current !== attempt) return;
      setHistoryHydration({
        status: "failed",
        attempt,
        error: errorMessage(error),
        kind:
          error instanceof HistoryPersistenceError ? error.kind : "read-failed",
      });
    }
  }, [historyPersistence]);

  useEffect(() => {
    void loadHistory();
    return () => {
      hydrationAttempt.current += 1;
    };
  }, [loadHistory]);

  const saveHistory = useCallback(
    (timeline: HistoryTimelineState) => {
      if (historyHydration.status !== "ready") return;
      const generation = ++saveGeneration.current;
      const validation = validatePersistedHistoryTimeline(timeline);
      if (!validation.valid) {
        setHistoryDurability({
          status: "unsaved",
          error: `History was not saved: ${validation.error}`,
        });
        return;
      }

      setHistoryDurability({ status: "saving" });
      const operation = saveQueue.current
        .catch(() => undefined)
        .then(() => historyPersistence.save(validation.timeline));
      saveQueue.current = operation.catch(() => undefined);
      void operation.then(
        () => {
          if (saveGeneration.current === generation) {
            setHistoryDurability({ status: "saved" });
          }
        },
        (error: unknown) => {
          if (saveGeneration.current === generation) {
            setHistoryDurability({
              status: "unsaved",
              error: errorMessage(error),
            });
          }
        },
      );
    },
    [historyHydration.status, historyPersistence],
  );

  const setPane = useCallback(
    (side: PaneSide, update: (pane: PaneState) => PaneState) => {
      setComparison((current) =>
        side === "left"
          ? { ...current, leftPane: update(current.leftPane) }
          : { ...current, rightPane: update(current.rightPane) },
      );
    },
    [],
  );

  const beginUserTransition = (cause: HistoryCause) => {
    replayVersion.current += 1;
    const version = ++transitionVersion.current;
    pendingCapture.current = { version, cause };
    setComparison((current) => ({
      ...current,
      replaying: false,
      historyError: null,
    }));
  };

  const loadPane = useCallback(
    async (
      side: PaneSide,
      workCode: string,
      location: LocatedChapter,
      requestedVerseRange: RequestedVerseRange | null,
      books?: readonly Book[],
      sourceRepository: BibleRepository = repository,
    ) => {
      const requestedVerseNumber = requestedVerseRange?.verseStart ?? null;
      const requestVersion = ++requestVersions.current[side];
      resolutionVersions.current[side] += 1;
      resolutionPending.current[side] = false;
      setPane(side, (pane) => ({
        ...pane,
        workCode,
        books:
          books ??
          (pane.workCode === workCode ? pane.books : []),
        location,
        requestedVerseRange,
        selectedVerseNumber: null,
        chapter: null,
        verses: [],
        loading: true,
        availability: "idle",
        readError: null,
      }));

      const isCurrent = () =>
        requestVersions.current[side] === requestVersion;

      try {
        const work = await sourceRepository.getWork(workCode);
        if (!isCurrent()) return;
        if (!work) {
          setPane(side, (pane) => ({
            ...pane,
            loading: false,
            availability: "work-unavailable",
            books: books ?? pane.books,
          }));
          return;
        }

        const loadedBooks = books ?? (await sourceRepository.getBooks(workCode));
        if (!isCurrent()) return;
        const [chapter, verses, resolution] = await Promise.all([
          sourceRepository.getChapter(
            workCode,
            location.bookNumber,
            location.chapterNumber,
          ),
          sourceRepository.getVerses(
            workCode,
            location.bookNumber,
            location.chapterNumber,
          ),
          requestedVerseNumber === null
            ? Promise.resolve(null)
            : sourceRepository.resolveVerse({
                workCode,
                absoluteChapterNumber: location.absoluteChapterNumber,
                requestedVerseNumber,
              }),
        ]);
        if (!isCurrent()) return;

        if (!chapter) {
          setPane(side, (pane) => ({
            ...pane,
            books: loadedBooks,
            chapter: null,
            verses: [],
            loading: false,
            availability: "chapter-unavailable",
          }));
          return;
        }

        let availability: Availability = "available";
        let selectedVerseNumber: number | null = null;
        if (resolution) {
          switch (resolution.status) {
            case "available":
              if (
                resolution.verse.verseNumber !== requestedVerseNumber ||
                !verses.some(
                  (verse) =>
                    verse.verseNumber === resolution.verse.verseNumber,
                )
              ) {
                throw new Error(
                  "VerseResolution did not match the requested Verse in the loaded Chapter.",
                );
              }
              availability = "available";
              selectedVerseNumber = resolution.verse.verseNumber;
              break;
            case "verse-unavailable":
              availability = "verse-unavailable";
              break;
            case "chapter-unavailable":
              availability = "chapter-unavailable";
              break;
            case "work-unavailable":
              availability = "work-unavailable";
              break;
            case "invalid-request":
              availability = "invalid-request";
              break;
          }
        }

        setPane(side, (pane) => ({
          ...pane,
          books: loadedBooks,
          chapter:
            availability === "chapter-unavailable" ||
            availability === "work-unavailable"
              ? null
              : chapter,
          verses:
            availability === "chapter-unavailable" ||
            availability === "work-unavailable"
              ? []
              : verses,
          loading: false,
          availability,
          selectedVerseNumber,
          readError: null,
          requestedVerseRange,
        }));
      } catch (error) {
        if (!isCurrent()) return;
        setPane(side, (pane) => ({
          ...pane,
          chapter: null,
          verses: [],
          loading: false,
          availability: "idle",
          readError: errorMessage(error),
        }));
      }
    },
    [repository, setPane],
  );

  const resolvePaneVerse = useCallback(
    async (
      side: PaneSide,
      workCode: string,
      absoluteChapterNumber: number,
      requestedVerseRange: RequestedVerseRange | null,
    ) => {
      const requestedVerseNumber = requestedVerseRange?.verseStart ?? null;
      const resolutionVersion = ++resolutionVersions.current[side];
      resolutionPending.current[side] = requestedVerseNumber !== null;
      setPane(side, (pane) => ({
        ...pane,
        requestedVerseRange,
        selectedVerseNumber: null,
        availability: requestedVerseNumber === null ? "available" : pane.availability,
        readError: null,
      }));
      if (requestedVerseNumber === null) return;

      try {
        const resolution = await repository.resolveVerse({
          workCode,
          absoluteChapterNumber,
          requestedVerseNumber,
        });
        if (resolutionVersions.current[side] !== resolutionVersion) return;
        resolutionPending.current[side] = false;
        const pane =
          side === "left"
            ? paneStates.current.leftPane
            : paneStates.current.rightPane;
        if (
          pane.workCode !== workCode ||
          pane.location.absoluteChapterNumber !== absoluteChapterNumber ||
          !sameVerseRange(pane.requestedVerseRange, requestedVerseRange)
        ) {
          resolutionPending.current[side] = false;
          return;
        }

        switch (resolution.status) {
          case "available":
            if (
              resolution.verse.verseNumber !== requestedVerseNumber ||
              !pane.verses.some(
                (verse) =>
                  verse.verseNumber === resolution.verse.verseNumber,
              )
            ) {
              throw new Error(
                "VerseResolution did not match the requested Verse in the loaded Chapter.",
              );
            }
            setPane(side, (current) => ({
              ...current,
              availability: "available",
              selectedVerseNumber: resolution.verse.verseNumber,
              readError: null,
            }));
            break;
          case "verse-unavailable":
            setPane(side, (current) => ({
              ...current,
              availability: "verse-unavailable",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
          case "chapter-unavailable":
            setPane(side, (current) => ({
              ...current,
              availability: "chapter-unavailable",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
          case "work-unavailable":
            setPane(side, (current) => ({
              ...current,
              availability: "work-unavailable",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
          case "invalid-request":
            setPane(side, (current) => ({
              ...current,
              availability: "invalid-request",
              selectedVerseNumber: null,
              readError: null,
            }));
            break;
        }
      } catch (error) {
        if (resolutionVersions.current[side] !== resolutionVersion) return;
        resolutionPending.current[side] = false;
        setPane(side, (current) => ({
          ...current,
          selectedVerseNumber: null,
          readError: errorMessage(error),
        }));
      }
    },
    [repository, setPane],
  );

  useEffect(() => {
    let active = true;
    setStartup("loading");
    setStartupError(null);
    repository
      .getWorks()
      .then((availableWorks) => {
        if (!active) return;
        const compatibleWorks = availableWorks.filter(
          (work) => work.compatibility === "66/1189",
        );
        if (compatibleWorks.length === 0) {
          setWorks([]);
          setStartup("no-compatible-work");
          return;
        }
        setWorks(compatibleWorks);
        setStartup("ready");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setStartupError(errorMessage(error));
        setStartup("failed");
      });
    return () => {
      active = false;
      replayVersion.current += 1;
      requestVersions.current.left += 1;
      requestVersions.current.right += 1;
      resolutionVersions.current.left += 1;
      resolutionVersions.current.right += 1;
      resolutionPending.current.left = false;
      resolutionPending.current.right = false;
    };
  }, [loadPane, repository]);

  useLayoutEffect(() => {
    const pending = pendingCapture.current;
    if (
      startup !== "ready" ||
      historyHydration.status !== "ready" ||
      !historySessionReady ||
      !pending
    ) return;
    if (leftPane.readError !== null || rightPane.readError !== null) {
      pendingCapture.current = null;
      return;
    }
    if (
      resolutionPending.current.left ||
      resolutionPending.current.right
    ) {
      return;
    }

    const result = captureHistoryEntryDraft({
      left: leftPane,
      right: rightPane,
      baseSide,
      candidate: historyCandidateFromLabel(selectedTransform),
      cause: pending.cause,
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    });
    if (!result.valid) {
      if (result.reason === "candidate-mismatch") {
        pendingCapture.current = null;
        setComparison((current) => ({
          ...current,
          historyError: result.error,
        }));
      }
      return;
    }

    if (hasSameHistoryState(historyTimeline.current(), result.value)) {
      pendingCapture.current = null;
      return;
    }

    const pushResult = historyTimeline.push(result.value);
    if (!pushResult.valid) {
      pendingCapture.current = null;
      setComparison((current) => ({
        ...current,
        historyError: pushResult.error,
      }));
      return;
    }

    if (pendingCapture.current?.version !== pending.version) return;
    pendingCapture.current = null;
    setComparison((current) => ({
      ...current,
      historyTimeline: pushResult.timeline,
    }));
    saveHistory(pushResult.timeline);
  }, [
    baseSide,
    historyTimeline,
    historyHydration.status,
    historySessionReady,
    leftPane,
    rightPane,
    saveHistory,
    selectedTransform,
    startup,
  ]);

  useEffect(() => {
    if (scrollRevision === 0) return;
    const plan = replayScrollPlan.current;
    replayScrollPlan.current = {};
    for (const side of ["left", "right"] as const) {
      const sidePlan = plan[side];
      if (!sidePlan) continue;
      const container =
        side === "left" ? leftScrollRef.current : rightScrollRef.current;
      if (!container) continue;

      if (sidePlan.action === "top") {
        container.scrollTop = 0;
        continue;
      }

      if (sidePlan.verseNumber === null) continue;
      const verse = container.querySelector<HTMLElement>(
        `[data-verse-number="${sidePlan.verseNumber}"]`,
      );
      if (!verse) continue;
      const containerBounds = container.getBoundingClientRect();
      const verseBounds = verse.getBoundingClientRect();
      if (
        verseBounds.top < containerBounds.top ||
        verseBounds.bottom > containerBounds.bottom
      ) {
        verse.scrollIntoView?.({ block: "nearest" });
      }
    }
  }, [scrollRevision]);

  const basePane = baseSide === "left" ? leftPane : rightPane;
  const targetPane = baseSide === "left" ? rightPane : leftPane;
  const paneMemberIds = useMemo(() => {
    if (!themeChainOverview) return { left: null, right: null };
    const memberForPane = (pane: PaneState) =>
      themeChainOverview.members.find((member) =>
        (pane.workCode !== null && member.workCode === pane.workCode) ||
        member.bookCode === pane.location.book.osisId,
      )?.memberId ?? null;
    return {
      left: memberForPane(leftPane),
      right: memberForPane(rightPane),
    };
  }, [themeChainOverview, leftPane.workCode, rightPane.workCode]);

  useEffect(() => {
    if (!themeChainOverview) return;
    const memberForPane = (pane: PaneState) =>
      themeChainOverview.members.find((member) =>
        member.bookCode === pane.location.book.osisId &&
        pane.location.chapterNumber >= member.startChapter &&
        pane.location.chapterNumber <= member.endChapter,
      ) ?? null;
    const matchedMember =
      memberForPane(basePane) ??
      memberForPane(targetPane);
    if (!matchedMember) {
      setThemeSelectedSequenceNo(null);
      return;
    }
    const pane =
      memberForPane(leftPane)?.memberId === matchedMember.memberId
        ? leftPane
        : rightPane;
    const chapter = pane.location.chapterNumber;
    const exists = themeChainOverview.chapters.some((item) =>
      item.sequenceNo === chapter &&
      item.memberContent.some((content) =>
        content.memberId === matchedMember.memberId &&
        content.chapterNumber === chapter,
      ),
    );
    setThemeSelectedSequenceNo(exists ? chapter : null);
  }, [
    themeChainOverview,
    leftPane.location.bookNumber,
    leftPane.location.chapterNumber,
    rightPane.location.bookNumber,
    rightPane.location.chapterNumber,
  ]);

  useEffect(() => {
    if (!crossPaneSession) return;
    if (!themeChainOverview ||
        !structureEnabled ||
        crossPaneSession.revisionId !== themeChainOverview.dataset.currentRevision.revisionId) {
      setCrossPaneSession(null);
      return;
    }
  }, [crossPaneSession, themeChainOverview, structureEnabled]);

  useEffect(() => {
    if (!crossPaneSession) return;
    const sourcePane = crossPaneSession.sourceSide === "left" ? leftPane : rightPane;
    const targetPane = crossPaneSession.targetSide === "left" ? leftPane : rightPane;
    if (crossPaneSession.relation) {
      const sourceMemberId = crossPaneSession.sourceSide === "left" ? paneMemberIds.left : paneMemberIds.right;
      const targetMemberId = crossPaneSession.targetSide === "left" ? paneMemberIds.left : paneMemberIds.right;
      if (sourceMemberId !== crossPaneSession.relation.sourceMemberId ||
          targetMemberId !== crossPaneSession.relation.targetMemberId ||
          sourcePane.location.book.osisId !== crossPaneSession.relation.sourceAnchor.bookCode ||
          sourcePane.location.chapterNumber !== crossPaneSession.relation.sourceAnchor.chapter ||
          targetPane.location.book.osisId !== crossPaneSession.relation.targetAnchor.bookCode ||
          targetPane.location.chapterNumber !== crossPaneSession.relation.targetAnchor.chapter) {
        setCrossPaneSession(null);
        return;
      }
    }
  }, [crossPaneSession, leftPane, rightPane, paneMemberIds]);

  const closeCrossPaneSession = useCallback(() => {
    setCrossPaneSession(null);
  }, []);

  const handleCrossPaneStepClick = useCallback((
    sourceSide: PaneSide,
    stepKey: string,
    result: StructureStepResearchResult,
  ) => {
    if (!themeChainOverview ||
        result.kind !== "THEME_CHAIN_MATCH") {
      setCrossPaneSession(null);
      return;
    }
    const sourcePane = sourceSide === "left" ? leftPane : rightPane;
    const targetSide = sourceSide === "left" ? "right" as const : "left" as const;
    const targetPane = targetSide === "left" ? leftPane : rightPane;
    const sourceMemberId = sourceSide === "left" ? paneMemberIds.left : paneMemberIds.right;
    if (!sourceMemberId) {
      setCrossPaneSession(null);
      return;
    }
    const targetMemberId = targetSide === "left" ? paneMemberIds.left : paneMemberIds.right;
    const resolution = resolveCrossPaneRelation({
      revisionId: themeChainOverview.dataset.currentRevision.revisionId,
      sourceStepKey: stepKey,
      sourceSide,
      sourceMemberId,
      sourcePane: {
        side: sourceSide,
        workCode: sourcePane.workCode,
        bookCode: sourcePane.location.book.osisId,
        chapter: sourcePane.location.chapterNumber,
        memberId: sourceMemberId,
      },
      targetPane: {
        side: targetSide,
        workCode: targetPane.workCode,
        bookCode: targetPane.location.book.osisId,
        chapter: targetPane.location.chapterNumber,
        memberId: targetMemberId,
      },
      overview: themeChainOverview,
      matchStep: result.step,
    });
    if (resolution.kind === "UNIQUE_OPEN") {
      const candidate = resolution.candidate;
      const targetMemberBook = targetPane.books.find((item) => item.osisId === candidate.bookCode);
      const targetAbsolute = targetMemberBook
        ? bookChapterToAbsoluteChapter(targetMemberBook.bookNumber, candidate.chapter)
        : null;
      setCrossPaneSession({
        sessionId: resolution.relation.relationId,
        revisionId: themeChainOverview.dataset.currentRevision.revisionId,
        sourceSide,
        targetSide,
        sourceStepKey: stepKey,
        sourceMemberId,
        targetMemberId: candidate.memberId,
        matchStep: result.step,
        sourceResult: result,
        candidate,
        relation: resolution.relation,
        resolution,
        selectedCandidateId: candidate.candidateId,
      });
      if (targetAbsolute?.valid) {
        void resolvePaneVerse(
          targetSide,
          candidate.workCode ?? targetPane.workCode ?? works[0]?.code ?? "",
          targetAbsolute.value,
          singleVerseRange(candidate.startVerse),
        );
      }
      return;
    }
    setCrossPaneSession({
      sessionId: `theme:${themeChainOverview.dataset.currentRevision.revisionId}:${result.step.themeStepId}:${sourceMemberId}`,
      revisionId: themeChainOverview.dataset.currentRevision.revisionId,
      sourceSide,
      targetSide,
      sourceStepKey: stepKey,
      sourceMemberId,
      targetMemberId,
      matchStep: result.step,
      sourceResult: result,
      candidate: resolution.kind === "CHAPTER_NOT_OPEN" ? resolution.candidate : null,
      relation: null,
      resolution,
      selectedCandidateId: null,
    });
  }, [
    themeChainOverview,
    leftPane,
    rightPane,
    paneMemberIds,
    works,
    resolvePaneVerse,
  ]);

  const handleCrossPaneCandidateSelect = useCallback((candidate: CrossPaneRelationCandidate) => {
    if (!crossPaneSession || !themeChainOverview) return;
    const targetSide = crossPaneSession.targetSide;
    const targetPane = targetSide === "left" ? leftPane : rightPane;
    const sourcePane = crossPaneSession.sourceSide === "left" ? leftPane : rightPane;
    const sourceMemberId = crossPaneSession.sourceMemberId;
    const resolution = resolveCrossPaneRelation({
      revisionId: crossPaneSession.revisionId,
      sourceStepKey: crossPaneSession.sourceStepKey,
      sourceSide: crossPaneSession.sourceSide,
      sourceMemberId,
      sourcePane: {
        side: crossPaneSession.sourceSide,
        workCode: sourcePane.workCode,
        bookCode: sourcePane.location.book.osisId,
        chapter: sourcePane.location.chapterNumber,
        memberId: sourceMemberId,
      },
      targetPane: {
        side: targetSide,
        workCode: targetPane.workCode,
        bookCode: targetPane.location.book.osisId,
        chapter: targetPane.location.chapterNumber,
        memberId: targetPane.location.book.osisId
          ? paneMemberIds[targetSide]
          : null,
      },
      overview: themeChainOverview,
      matchStep: crossPaneSession.matchStep,
      selectedCandidateId: candidate.candidateId,
    });
    setCrossPaneSession((current) => current ? {
      ...current,
      candidate,
      relation: resolution.kind === "UNIQUE_OPEN" ? resolution.relation : null,
      resolution,
      selectedCandidateId: candidate.candidateId,
    } : null);
    if (resolution.kind === "UNIQUE_OPEN") {
      const targetBook = targetPane.books.find((item) => item.osisId === candidate.bookCode);
      if (targetBook) {
        const absolute = bookChapterToAbsoluteChapter(targetBook.bookNumber, candidate.chapter);
        if (absolute.valid) {
          void resolvePaneVerse(
            targetSide,
            candidate.workCode ?? targetPane.workCode ?? works[0]?.code ?? "",
            absolute.value,
            singleVerseRange(candidate.startVerse),
          );
        }
      }
    }
  }, [crossPaneSession, themeChainOverview, leftPane, rightPane, paneMemberIds, works, resolvePaneVerse]);

  const baseAbsoluteChapterNumber = basePane.location.absoluteChapterNumber;
  const candidateResult = useMemo(
    () => buildCandidateRows(baseAbsoluteChapterNumber),
    [baseAbsoluteChapterNumber],
  );
  const candidateRows = candidateResult.valid ? candidateResult.value : [];
  const customCandidateRows = customCandidateRoutes.flatMap((route) => {
    const row = buildCustomCandidateRow(route, baseAbsoluteChapterNumber);
    return row.valid ? [row.value] : [];
  });

  const targetSide = baseSide === "left" ? "right" : "left";
  const historyDisabled =
    !historySessionReady ||
    leftPane.loading ||
    rightPane.loading ||
    resolutionPending.current.left ||
    resolutionPending.current.right;
  const syncSelectedTransform = (
    baseAbsoluteChapter: number,
    requestedVerseRange: RequestedVerseRange | null,
    targetSnapshot?: PaneState,
  ) => {
    if (!selectedTransform) return;
    let row: CandidatePanelRow | undefined;
    if (typeof selectedTransform === "string" &&
        selectedTransform.startsWith("custom:")) {
      const route = customCandidateRoutes.find(
        (candidate) => candidate.id === selectedTransform,
      );
      if (!route) return;
      const customRow = buildCustomCandidateRow(route, baseAbsoluteChapter);
      if (!customRow.valid) return;
      row = customRow.value;
    } else {
      const candidates = buildCandidateRows(baseAbsoluteChapter);
      if (!candidates.valid) return;
      row = candidates.value.find(
        (candidate) => candidate.label === selectedTransform,
      );
    }
    if (!row) return;
    const location = absoluteChapterToBookChapter(
      row.targetAbsoluteChapter,
    );
    if (!location.valid) return;

    const currentTarget = targetSnapshot ??
      (targetSide === "left" ? leftPane : rightPane);
    const workCode = currentTarget.workCode ?? works[0]?.code;
    if (!workCode) return;

    if (
      currentTarget.workCode === workCode &&
      currentTarget.location.absoluteChapterNumber ===
        location.value.absoluteChapterNumber &&
      currentTarget.chapter &&
      sameVerseRange(currentTarget.requestedVerseRange, requestedVerseRange) &&
      currentTarget.readError === null
    ) {
      return;
    }

    if (
      currentTarget.workCode === workCode &&
      currentTarget.location.absoluteChapterNumber ===
        location.value.absoluteChapterNumber &&
      currentTarget.chapter &&
      currentTarget.readError === null
    ) {
      void resolvePaneVerse(
        targetSide,
        workCode,
        location.value.absoluteChapterNumber,
        requestedVerseRange,
      );
      return;
    }

    void loadPane(
      targetSide,
      workCode,
      location.value,
      requestedVerseRange,
      currentTarget.books,
    );
  };

  const navigateToLocation = (
    side: PaneSide,
    location: LocatedChapter,
    source: "book" | "chapter" | "absolute-chapter",
    clearRequestedVerse = false,
  ) => {
    const pane = side === "left" ? leftPane : rightPane;
    let followsSelectedTransform = false;
    if (side === targetSide && selectedTransform) {
      let selectedRow = candidateRows.find(
        (candidate) => candidate.label === selectedTransform,
      );
      if (!selectedRow &&
          typeof selectedTransform === "string" &&
          selectedTransform.startsWith("custom:")) {
        const route = customCandidateRoutes.find(
          (candidate) => candidate.id === selectedTransform,
        );
        if (route) {
          const customRow = buildCustomCandidateRow(
            route,
            basePane.location.absoluteChapterNumber,
          );
          if (customRow.valid) selectedRow = customRow.value;
        }
      }
      followsSelectedTransform =
        selectedRow?.targetAbsoluteChapter ===
        location.absoluteChapterNumber;
      if (!followsSelectedTransform) {
        beginUserTransition({
          type: "manual-target-override",
          side,
        });
        setComparison((current) => ({
          ...current,
          selectedTransform: null,
        }));
      }
    }

    const requestedVerseRange = followsSelectedTransform
      ? basePane.requestedVerseRange
      : clearRequestedVerse &&
          pane.location.absoluteChapterNumber !== location.absoluteChapterNumber &&
          selectedTransform === null
        ? null
        : pane.requestedVerseRange;
    if (
      pane.location.absoluteChapterNumber ===
        location.absoluteChapterNumber &&
      sameVerseRange(pane.requestedVerseRange, requestedVerseRange) &&
      pane.readError === null
    ) {
      return;
    }

    if (
      pane.location.absoluteChapterNumber ===
        location.absoluteChapterNumber &&
      pane.chapter !== null &&
      pane.workCode !== null &&
      pane.readError === null
    ) {
      if (!(side === targetSide && selectedTransform && !followsSelectedTransform)) {
        beginUserTransition({
          type: "navigation",
          side,
          source,
        });
      }
      void resolvePaneVerse(
        side,
        pane.workCode,
        location.absoluteChapterNumber,
        requestedVerseRange,
      );
      return;
    }

    if (!(side === targetSide && selectedTransform && !followsSelectedTransform)) {
      beginUserTransition({
        type: "navigation",
        side,
        source,
      });
    }
    void loadPane(
      side,
      pane.workCode ?? works[0].code,
      location,
      requestedVerseRange,
    );
    if (side === baseSide) {
      syncSelectedTransform(
        location.absoluteChapterNumber,
        requestedVerseRange,
      );
    }
  };

  const navigateScripturePane = (
    side: PaneSide,
    target: HistoryPaneSnapshot,
  ) => {
    if (!isPaneSnapshot(target)) throw new Error("Invalid Scripture pane navigation target.");
    const location = absoluteChapterToBookChapter(
      target.absoluteChapterNumber,
    );
    if (!location.valid) throw new Error(location.error);
    const range = target.requestedVerseRange === null ? null : { ...target.requestedVerseRange };
    const pane = side === "left" ? leftPane : rightPane;
    beginUserTransition({
      type: "navigation",
      side,
      source: "chapter",
    });
    setComparison((current) => ({
      ...current,
      selectedTransform: null,
    }));
    if (pane.workCode === target.workCode &&
        pane.location.absoluteChapterNumber === target.absoluteChapterNumber &&
        pane.chapter !== null && pane.readError === null) {
      if (!sameVerseRange(pane.requestedVerseRange, range)) {
        void resolvePaneVerse(side, target.workCode, target.absoluteChapterNumber, range);
      }
    } else {
      void loadPane(side, target.workCode, location.value, range);
    }
    setWorkspaceView("comparison");
    window.setTimeout(() => {
      const heading = document.querySelector(
        `#${side}-scripture-pane h2`,
      );
      if (heading instanceof HTMLElement) {
        heading.focus({ preventScroll: true });
      }
    }, 0);
  };
  useImperativeHandle(ref, () => ({ navigateScripturePane }));

  const openSearchResult = (side: PaneSide, { span }: ScriptureSearchResult) =>
    navigateScripturePane(side, {
      workCode: span.workCode,
      absoluteChapterNumber: span.absoluteChapterNumber,
      requestedVerseRange: singleVerseRange(span.verseNumber),
    });

  const handleCrossPaneOpenCandidate = useCallback((candidate: CrossPaneRelationCandidate) => {
    if (!crossPaneSession) return;
    const targetSide = crossPaneSession.targetSide;
    const targetPane = targetSide === "left" ? leftPane : rightPane;
    const book = targetPane.books.find((item) => item.osisId === candidate.bookCode);
    if (!book) return;
    const absolute = bookChapterToAbsoluteChapter(book.bookNumber, candidate.chapter);
    if (!absolute.valid) return;
    const location = absoluteChapterToBookChapter(absolute.value);
    if (!location.valid) return;
    navigateToLocation(targetSide, location.value, "chapter");
  }, [crossPaneSession, leftPane, rightPane, navigateToLocation]);

  const updateBook = (side: PaneSide, bookNumber: number) => {
    const result = bookChapterToAbsoluteChapter(bookNumber, 1);
    if (!result.valid) return;
    const location = absoluteChapterToBookChapter(result.value);
    if (!location.valid) return;
    navigateToLocation(side, location.value, "book", true);
  };

  const updateChapter = (side: PaneSide, chapterNumber: number) => {
    const pane = side === "left" ? leftPane : rightPane;
    const result = bookChapterToAbsoluteChapter(
      pane.location.bookNumber,
      chapterNumber,
    );
    if (!result.valid) return;
    const location = absoluteChapterToBookChapter(result.value);
    if (!location.valid) return;
    navigateToLocation(side, location.value, "chapter", true);
  };

  const changeWork = (side: PaneSide, workCode: string) => {
    const pane = side === "left" ? leftPane : rightPane;
    if (pane.workCode === workCode) return;
    const requestedVerseRange =
      side === targetSide && selectedTransform
        ? basePane.requestedVerseRange
        : pane.requestedVerseRange;
    beginUserTransition({ type: "work-change", side });
    void loadPane(
      side,
      workCode,
      pane.location,
      requestedVerseRange,
    );
    if (side === baseSide) {
      syncSelectedTransform(
        pane.location.absoluteChapterNumber,
        requestedVerseRange,
      );
    }
  };

  const refreshAfterLibraryMutation = async (
    code: "INSTALLED" | "REMOVED",
    removedWorkCode?: string,
  ) => {
    if (!bibleLibraryManagement) throw new Error("Bible library management is unavailable.");
    const freshRepository = await bibleLibraryManagement.reopenRuntime();
    const installed = (await freshRepository.getWorks()).filter(
      (work) => work.compatibility === "66/1189",
    );
    if (!installed.length) throw new Error("The refreshed Bible library has no compatible Work.");
    const removedLeft = code === "REMOVED" && leftPane.workCode === removedWorkCode;
    const removedRight = code === "REMOVED" && rightPane.workCode === removedWorkCode;
    replayVersion.current += 1;
    transitionVersion.current += 1;
    pendingCapture.current = null;
    libraryRefresh.current = {
      left: leftPane, right: rightPane, works: installed,
      changedSide: removedLeft ? "left" : removedRight ? "right" : null,
    };
    setRepository(freshRepository);
    setWorks(installed);
  };

  useEffect(() => {
    const plan = libraryRefresh.current;
    if (!plan) return;
    libraryRefresh.current = null;
    if (plan.changedSide) {
      beginUserTransition({ type: "work-change", side: plan.changedSide });
    }
    const nextCode = (pane: PaneState) =>
      plan.works.some((work) => work.code === pane.workCode)
        ? pane.workCode! : plan.works[0].code;
    void loadPane("left", nextCode(plan.left), plan.left.location,
      plan.left.requestedVerseRange);
    void loadPane("right", nextCode(plan.right), plan.right.location,
      plan.right.requestedVerseRange);
  }, [repository, loadPane]);

  const selectVerse = (side: PaneSide, verseNumber: number) => {
    const pane = side === "left" ? leftPane : rightPane;
    const range = singleVerseRange(verseNumber);
    if (
      sameVerseRange(pane.requestedVerseRange, range) &&
      pane.selectedVerseNumber === verseNumber &&
      pane.availability === "available"
    ) {
      return;
    }
    beginUserTransition({ type: "verse-selection", side });
    resolutionVersions.current[side] += 1;
    resolutionPending.current[side] = false;
    const clearsCandidate =
      side === targetSide &&
      selectedTransform !== null &&
      !sameVerseRange(range, basePane.requestedVerseRange);
    setPane(side, (current) => ({
      ...current,
      requestedVerseRange: range,
      selectedVerseNumber: verseNumber,
      availability: "available",
      readError: null,
    }));
    if (clearsCandidate) {
      setComparison((current) => ({
        ...current,
        selectedTransform: null,
      }));
    }
    if (side === baseSide && selectedTransform && pane.workCode) {
      syncSelectedTransform(
        pane.location.absoluteChapterNumber,
        range,
      );
    }
  };

  const changeBaseSide = (side: PaneSide) => {
    if (side === baseSide) return;
    beginUserTransition({ type: "base-side-change" });
    const nextLeft: HistoryPaneSnapshot | null = leftPane.workCode
      ? {
          workCode: leftPane.workCode,
          absoluteChapterNumber: leftPane.location.absoluteChapterNumber,
          requestedVerseRange: leftPane.requestedVerseRange,
        }
      : null;
    const nextRight: HistoryPaneSnapshot | null = rightPane.workCode
      ? {
          workCode: rightPane.workCode,
          absoluteChapterNumber: rightPane.location.absoluteChapterNumber,
          requestedVerseRange: rightPane.requestedVerseRange,
        }
      : null;
    let selectedAfterChange: CandidateLabel | null = null;
    if (
      typeof selectedTransform === "string" &&
      selectedTransform.startsWith("custom:")
    ) {
      const route = customCandidateRoutes.find(
        (candidate) => candidate.id === selectedTransform,
      );
      const newBase = side === "left" ? leftPane : rightPane;
      const newTarget = side === "left" ? rightPane : leftPane;
      if (route) {
        const row = buildCustomCandidateRow(
          route,
          newBase.location.absoluteChapterNumber,
        );
        if (
          row.valid &&
          newTarget.location.absoluteChapterNumber ===
            row.value.targetAbsoluteChapter &&
          sameVerseRange(newTarget.requestedVerseRange, newBase.requestedVerseRange)
        ) {
          selectedAfterChange = selectedTransform;
        }
      }
    } else {
      const candidate =
        nextLeft !== null && nextRight !== null
          ? candidateAfterBaseSideChange({
              left: nextLeft,
              right: nextRight,
              baseSide: side,
              candidate: historyCandidateFromLabel(selectedTransform),
            })
          : { status: "none" as const };
      selectedAfterChange = historyCandidateToLabel(candidate);
    }
    setComparison((current) => ({
      ...current,
      baseSide: side,
      selectedTransform: selectedAfterChange,
    }));
  };

  const swap = () => {
    const left = rightPane;
    const right = leftPane;
    beginUserTransition({ type: "swap" });
    setCrossPaneSession((current) => {
      if (!current) return null;
      if (current.relation) {
        const reversedSourceMemberId = current.relation.targetMemberId;
        const reversedTargetMemberId = current.relation.sourceMemberId;
        return {
          ...current,
          sessionId: current.sessionId,
          sourceSide: current.targetSide,
          targetSide: current.sourceSide,
          sourceStepKey: current.sourceStepKey,
          sourceMemberId: reversedSourceMemberId,
          targetMemberId: reversedTargetMemberId,
          relation: Object.freeze({
            ...current.relation,
            sourceSide: current.targetSide,
            targetSide: current.sourceSide,
            sourceMemberId: reversedSourceMemberId,
            targetMemberId: reversedTargetMemberId,
            sourceAnchor: current.relation.targetAnchor,
            targetAnchor: current.relation.sourceAnchor,
          }),
        };
      }
      return null;
    });
    requestVersions.current.left += 1;
    requestVersions.current.right += 1;
    resolutionVersions.current.left += 1;
    resolutionVersions.current.right += 1;
    resolutionPending.current.left = false;
    resolutionPending.current.right = false;
    setComparison((current) => ({
      ...current,
      leftPane: left,
      rightPane: right,
    }));
    if (selectedTransform) {
      const newBase = baseSide === "left" ? left : right;
      const newTarget = baseSide === "left" ? right : left;
      if (newBase.workCode) {
        void loadPane(
          baseSide,
          newBase.workCode,
          newBase.location,
          newBase.requestedVerseRange,
          newBase.books,
        );
        syncSelectedTransform(
          newBase.location.absoluteChapterNumber,
          newBase.requestedVerseRange,
          newTarget,
        );
      }
    } else {
      if (left.workCode) {
        void loadPane(
          "left",
          left.workCode,
          left.location,
          left.requestedVerseRange,
          left.books,
        );
      }
      if (right.workCode) {
        void loadPane(
          "right",
          right.workCode,
          right.location,
          right.requestedVerseRange,
          right.books,
        );
      }
    }
  };

  const selectCandidate = (candidate: CandidatePanelRow) => {
    const range = basePane.requestedVerseRange;
    const navigationResult = getCandidateNavigationForLabel(
      baseSide,
      candidateResult,
      candidate.label,
      range?.verseStart ?? null,
    );
    if (!navigationResult.valid) return;
    const navigation = navigationResult.value;
    const targetLocation = absoluteChapterToBookChapter(
      navigation.targetAbsoluteChapter,
    );
    if (!targetLocation.valid) return;

    const targetWorkCode = targetPane.workCode ?? works[0]?.code;
    if (!targetWorkCode) return;
    const candidateSnapshot = historyCandidateFromLabel(candidate.label);
    if (candidateSnapshot.status === "none") return;
    if (
      selectedTransform === candidate.label &&
      targetPane.location.absoluteChapterNumber ===
        targetLocation.value.absoluteChapterNumber &&
      sameVerseRange(targetPane.requestedVerseRange, range)
    ) {
      return;
    }
    beginUserTransition({
      type: "candidate-navigation",
      candidate: candidateSnapshot,
    });
    setComparison((current) => ({
      ...current,
      selectedTransform: candidate.label,
    }));
    if (
      targetPane.workCode === targetWorkCode &&
      targetPane.location.absoluteChapterNumber ===
        targetLocation.value.absoluteChapterNumber &&
      targetPane.chapter !== null &&
      targetPane.readError === null
    ) {
      if (
        !sameVerseRange(targetPane.requestedVerseRange, range)
      ) {
        void resolvePaneVerse(
          navigation.targetSide,
          targetWorkCode,
          targetLocation.value.absoluteChapterNumber,
          range,
        );
      }
      return;
    }
    void loadPane(
      navigation.targetSide,
      targetWorkCode,
      targetLocation.value,
      range,
    );
  };

  const persistCustomCandidateRoutes = (
    routes: readonly CustomCandidateRoute[],
  ): void => {
    if (!customCandidateRouteStore) return;
    let result;
    try {
      result = customCandidateRouteStore.save(
        routes.map((route) => route.normalized),
      );
    } catch {
      setCustomCandidateRouteSaveError(
        "本地保存失败，本次会话仍可使用。",
      );
      return;
    }
    setCustomCandidateRouteSaveError(
      result.ok ? null : "本地保存失败，本次会话仍可使用。",
    );
  };

  const addCustomCandidate = (input: string): string | null => {
    if (input.trim().length === 0) return null;
    const parsed = parseCustomCandidateFormula(input);
    if (!parsed.valid) return parsed.error;
    if (isFixedCustomCandidateFormula(parsed.normalized)) {
      return "该路线已经存在于固定候选中。";
    }
    const id: `custom:${string}` = `custom:${parsed.normalized}`;
    const current = customCandidateRoutesRef.current;
    if (current.some((route) => route.id === id)) {
      return "该路线已经存在。";
    }
    if (current.length >= 6) {
      return "最多可添加 6 条自定义路线。";
    }
    const next: readonly CustomCandidateRoute[] = [
      ...current,
      { id, normalized: parsed.normalized, formula: parsed.value },
    ];
    customCandidateRoutesRef.current = next;
    setCustomCandidateRoutes(next);
    persistCustomCandidateRoutes(next);
    return null;
  };

  const deleteCustomCandidate = (identity: CandidateLabel) => {
    if (!identity.startsWith("custom:")) return;
    const next = customCandidateRoutesRef.current.filter(
      (route) => route.id !== identity,
    );
    customCandidateRoutesRef.current = next;
    setCustomCandidateRoutes(next);
    persistCustomCandidateRoutes(next);
    if (selectedTransform === identity) {
      setComparison((current) => ({
        ...current,
        selectedTransform: null,
      }));
    }
  };

  const selectCustomCandidate = (candidate: CandidatePanelRow) => {
    const range = basePane.requestedVerseRange;
    const candidateIdentity = candidate.identity ?? candidate.label;
    const targetLocation = absoluteChapterToBookChapter(
      candidate.targetAbsoluteChapter,
    );
    if (!targetLocation.valid) return;
    const navigation = getCandidateNavigation(
      baseSide,
      candidate,
      range?.verseStart ?? null,
    );
    const targetWorkCode = targetPane.workCode ?? works[0]?.code;
    if (!targetWorkCode) return;
    if (
      selectedTransform === candidateIdentity &&
      targetPane.location.absoluteChapterNumber ===
        targetLocation.value.absoluteChapterNumber &&
      sameVerseRange(targetPane.requestedVerseRange, range)
    ) {
      return;
    }
    beginUserTransition({
      type: "navigation",
      side: navigation.targetSide,
      source: "absolute-chapter",
    });
    setComparison((current) => ({
      ...current,
      selectedTransform: candidateIdentity,
    }));
    if (
      targetPane.workCode === targetWorkCode &&
      targetPane.location.absoluteChapterNumber ===
        targetLocation.value.absoluteChapterNumber &&
      targetPane.chapter !== null &&
      targetPane.readError === null
    ) {
      if (
        !sameVerseRange(targetPane.requestedVerseRange, range)
      ) {
        void resolvePaneVerse(
          navigation.targetSide,
          targetWorkCode,
          targetLocation.value.absoluteChapterNumber,
          range,
        );
      }
      return;
    }
    void loadPane(
      navigation.targetSide,
      targetWorkCode,
      targetLocation.value,
      range,
    );
  };

  const replayTimeline = async (
    targetTimeline: HistoryTimelineState,
    persistCursorChange = true,
  ): Promise<boolean> => {
    const entry = targetTimeline.current();
    if (!entry) return false;

    const generation = ++replayVersion.current;
    transitionVersion.current += 1;
    pendingCapture.current = null;
    requestVersions.current.left += 1;
    requestVersions.current.right += 1;
    resolutionVersions.current.left += 1;
    resolutionVersions.current.right += 1;
    resolutionPending.current.left = false;
    resolutionPending.current.right = false;
    setComparison((current) => ({
      ...current,
      replaying: true,
      historyError: null,
    }));

    const prepared = await prepareHistoryReplay(repository, entry, {
      left: leftPane,
      right: rightPane,
    });
    if (replayVersion.current !== generation) return false;
    if (prepared.status !== "ready") {
      setComparison((current) => ({
        ...current,
        replaying: false,
        historyError:
          prepared.status === "repository-error"
            ? `History replay failed: ${errorMessage(prepared.error)}`
            : `History replay ${prepared.status}: ${prepared.error}`,
      }));
      return false;
    }

    const scrollFor = (replayPane: HistoryReplayPane) => {
      const firstRequestedVerse = replayPane.verses.find((verse) =>
        includesRequestedVerse(replayPane.requestedVerseRange, verse.verseNumber),
      );
      return firstRequestedVerse
        ? {
            action: "ensure-verse" as const,
            verseNumber: firstRequestedVerse.verseNumber,
          }
        : { action: "top" as const, verseNumber: null };
    };

    replayScrollPlan.current = {
      left: scrollFor(prepared.left),
      right: scrollFor(prepared.right),
    };
    setComparison((current) => ({
      ...current,
      leftPane: paneFromReplay(prepared.left),
      rightPane: paneFromReplay(prepared.right),
      baseSide: prepared.baseSide,
      selectedTransform: historyCandidateToLabel(prepared.candidate),
      historyTimeline: targetTimeline,
      historyError: null,
      replaying: false,
    }));
    setScrollRevision((current) => current + 1);
    if (persistCursorChange) {
      saveHistory(targetTimeline);
    }
    return true;
  };

  useEffect(() => {
    if (
      startup !== "ready" ||
      historyHydration.status !== "ready" ||
      initializedHistoryAttempt.current === historyHydration.attempt
    ) {
      return;
    }

    initializedHistoryAttempt.current = historyHydration.attempt;
    const initialWork = works[0];
    if (!initialWork) return;
    const cuvs = works.find((work) => work.code === "CUVS");
    const kjv = works.find((work) => work.code === "KJV");
    const leftWork = cuvs && kjv ? cuvs : initialWork;
    const rightWork = cuvs && kjv ? kjv : initialWork;
    const locationResult = absoluteChapterToBookChapter(
      INITIAL_ABSOLUTE_CHAPTER,
    );
    if (!locationResult.valid) {
      setStartupError(locationResult.error);
      setStartup("failed");
      return;
    }

    if (historyHydration.origin === "non-empty") {
      pendingCapture.current = null;
      initialReplayAttempt.current = historyHydration.attempt;
      setHistorySessionReady(false);
    } else {
      pendingCapture.current = {
        version: ++transitionVersion.current,
        cause: { type: "initial" },
      };
      setHistorySessionReady(true);
    }
    void loadPane(
      "left",
      leftWork.code,
      locationResult.value,
      null,
    );
    void loadPane(
      "right",
      rightWork.code,
      locationResult.value,
      null,
    );
  }, [historyHydration, loadPane, startup, works]);

  useEffect(() => {
    if (
      startup !== "ready" ||
      historyHydration.status !== "ready" ||
      historyHydration.origin !== "non-empty" ||
      initialReplayAttempt.current !== historyHydration.attempt ||
      leftPane.loading ||
      rightPane.loading ||
      leftPane.workCode === null ||
      rightPane.workCode === null
    ) {
      return;
    }

    const attempt = historyHydration.attempt;
    initialReplayAttempt.current = 0;
    void replayTimeline(historyTimeline, false).finally(() => {
      if (hydrationAttempt.current === attempt) {
        setHistorySessionReady(true);
      }
    });
  }, [
    historyHydration,
    historyTimeline,
    leftPane.loading,
    leftPane.workCode,
    replayTimeline,
    rightPane.loading,
    rightPane.workCode,
    startup,
  ]);

  const moveHistory = (direction: "back" | "forward") => {
    const targetTimeline =
      direction === "back"
        ? historyTimeline.back()
        : historyTimeline.forward();
    if (targetTimeline === historyTimeline) return;
    void replayTimeline(targetTimeline);
  };

  const selectHistoryEntry = (index: number) => {
    if (!Number.isSafeInteger(index) || index < 0 || index >= historyTimeline.entries.length) {
      return;
    }
    let targetTimeline: HistoryTimelineState = historyTimeline;
    while (targetTimeline.cursor > index) {
      targetTimeline = targetTimeline.back();
    }
    while (targetTimeline.cursor < index) {
      targetTimeline = targetTimeline.forward();
    }
    if (targetTimeline !== historyTimeline) {
      void replayTimeline(targetTimeline);
    }
  };

  if (historyHydration.status === "loading") {
    return (
      <main>
        <header>
          <div>
            <small>RESEARCH WORKSPACE</small>
            <h1>经文双栏比较</h1>
          </div>
        </header>
        <p role="status">Loading comparison History…</p>
      </main>
    );
  }

  if (historyHydration.status === "failed") {
    return (
      <main>
        <header>
          <div>
            <small>RESEARCH WORKSPACE</small>
            <h1>经文双栏比较</h1>
          </div>
        </header>
        <p role="alert">
          Comparison History is not ready ({historyHydration.kind}):{" "}
          {historyHydration.error}
        </p>
        <button type="button" onClick={() => void loadHistory()}>
          Retry History loading
        </button>
      </main>
    );
  }

  if (startup === "ready" && !historySessionReady) {
    return (
      <main>
        <header>
          <div>
            <small>RESEARCH WORKSPACE</small>
            <h1>经文双栏比较</h1>
          </div>
        </header>
        <p role="status">Restoring comparison History…</p>
      </main>
    );
  }

  if (startup !== "ready") {
    return (
      <main>
        <header>
          <div>
            <small>RESEARCH WORKSPACE</small>
            <h1>经文双栏比较</h1>
          </div>
        </header>
        <p role={startup === "failed" ? "alert" : "status"}>
          {startup === "loading" && "Loading Bible Works…"}
          {startup === "failed" && `Repository initialization failed: ${startupError}`}
          {startup === "no-compatible-work" &&
            "No compatible 66-book / 1189-chapter Work is available."}
        </p>
      </main>
    );
  }

  return (
    <main className="app-shell comparison-app">
      <header className="comparison-header">
        <div className="comparison-title">
          <small>RESEARCH WORKSPACE</small>
          <nav className="workspace-primary-nav" aria-label="主要工作区">
            <button
              type="button"
              aria-current={workspaceView === "comparison" ? "page" : undefined}
              className={workspaceView === "comparison" ? "active" : undefined}
              onClick={() => setWorkspaceView("comparison")}
            >
              阅读与比较
            </button>
            <button
              type="button"
              aria-current={workspaceView === "search" ? "page" : undefined}
              className={workspaceView === "search" ? "active" : undefined}
              onClick={() => setWorkspaceView("search")}
            >
              全书搜索
            </button>
            <button
              type="button"
              aria-current={
                workspaceView === "formula-index"
                  ? "page"
                  : undefined
              }
              className={
                workspaceView === "formula-index"
                  ? "active"
                  : undefined
              }
              onClick={() => setWorkspaceView("formula-index")}
            >
              公式索引
            </button>
          </nav>
          {workspaceView === "comparison" && (
            <h1>经文双栏比较</h1>
          )}
          {workspaceView === "formula-index" && <h1>公式索引</h1>}
          {workspaceView === "comparison" && themeChainOpen && themeChainStatus && (
            <div
              className="theme-chain-status-line"
              aria-label="Theme Chain status"
              title={`Revision ID: ${themeChainStatus.revisionId}`}
            >
              <span>{themeChainStatus.datasetCode}</span>
              <span>Revision {themeChainStatus.revisionNumber}</span>
              <span className="theme-chain-published-badge">{themeChainStatus.publicationStatus}</span>
              <span>Provider: {themeChainStatus.sourceProvider}</span>
            </div>
          )}
        </div>
        <div
          className="comparison-toolbar"
          aria-label="Comparison controls"
          style={workspaceView !== "comparison" ? { display: "none" } : undefined}
        >
          <fieldset className="toolbar-group toolbar-version-controls">
            <legend>版本</legend>
            {(["left", "right"] as const).map((side) => (
              <label key={side}>
                {side === "left" ? "Left version" : "Right version"}
                <select aria-label={`${side} Work`}
                  value={(side === "left" ? leftPane : rightPane).workCode ?? ""}
                  onChange={(event) => changeWork(side, event.target.value)}>
                  {works.map((work) => <option key={work.code} value={work.code}>
                    {work.name} ({work.code})
                  </option>)}
                </select>
              </label>
            ))}
            {bibleLibraryManagement && <BibleVersionManager
              capability={bibleLibraryManagement}
              leftWorkCode={leftPane.workCode}
              rightWorkCode={rightPane.workCode}
              onMutation={refreshAfterLibraryMutation}
            />}
          </fieldset>
        </div>
      </header>
      {historyError && (
        <p className="read-error" role="alert">
          {historyError}
        </p>
      )}
      {historyDurability.status === "saving" && (
        <p role="status">Saving comparison History…</p>
      )}
      {historyDurability.status === "unsaved" && (
        <p className="read-error" role="alert">
          Comparison History is not saved: {historyDurability.error}{" "}
          <button
            type="button"
            onClick={() => saveHistory(historyTimeline)}
          >
            Retry History save
          </button>
        </p>
      )}
      <div
        className={
          workspaceView === "formula-index"
            ? "layout formula-index-layout"
            : themeChainOpen
            ? "layout theme-chain-layout"
            : workspaceView === "search"
              ? "layout comparison-layout search-layout"
              : "layout comparison-layout"
        }
      >
        {workspaceView === "formula-index" ? (
          <FormulaThemeChainWorkspace
            capability={formulaIndexCapability}
            chapterPairCapability={formulaChapterPairCapability}
            previewCapability={formulaPreviewCapability}
            reviewedThemeChainReader={themeChainReader}
            repository={repository}
            session={formulaWorkspaceSession}
            onSessionChange={setFormulaWorkspaceSession}
            onOpenChapterPair={(left, right) => {
              navigateScripturePane("left", {
                workCode: left.workCode,
                absoluteChapterNumber: left.absoluteChapterNumber,
                requestedVerseRange: null,
              });
              navigateScripturePane("right", {
                workCode: right.workCode,
                absoluteChapterNumber: right.absoluteChapterNumber,
                requestedVerseRange: null,
              });
            }}
            onOpenReadingAndComparison={(request) => {
              setWorkspaceView("comparison");
              navigateScripturePane("left", request.left);
              navigateScripturePane("right", request.right);
            }}
            onOpenScriptureReference={(side, reference) => {
              navigateScripturePane(side, {
                workCode: reference.workCode,
                absoluteChapterNumber: reference.absoluteChapterNumber,
                requestedVerseRange: {
                  verseStart: reference.verseStart,
                  verseEnd: reference.verseEnd,
                },
              });
            }}
          />
        ) : workspaceView === "search" &&
        scriptureSearchCapability &&
        scriptureSearchHistoryStore ? (
          <ScriptureSearchWorkspace
            capability={scriptureSearchCapability}
            historyStore={scriptureSearchHistoryStore}
            repository={repository}
            works={works.map((work): ScriptureSearchWork => ({
              code: work.code,
              name: work.name,
              compatibility: work.compatibility,
            }))}
            preferredWorkCode={
              leftPane.workCode ?? rightPane.workCode
            }
            session={searchSession ?? undefined}
            onSessionChange={setSearchSession}
            onOpenResult={openSearchResult}
          />
        ) : (
          <>
        {themeChainOpen && import.meta.env.DEV && sharedThemeChainPresentationPreviewEnabled ? (
          <ReviewedThemeChainPresentationPreview
            reader={themeChainReader}
            overview={themeChainOverview}
            initialization={themeChainPreviewInitialization}
            v3Runtime={themeChainV3Runtime}
            onRetryInitialization={() => {
              setThemeChainInitializationFailed(false);
              setThemeChainOverview(null);
              setThemeChainStatus(null);
              setThemeChainPreviewInitialization("loading");
              setThemeChainLoadAttempt((value) => value + 1);
            }}
            onOpenScriptureReference={(side, target) => {
              navigateScripturePane(side, target);
            }}
          />
        ) : themeChainOpen && themeChainReader ? (
          <ReviewedThemeChainPanel
            reader={themeChainReader}
            paneMemberIds={paneMemberIds}
            initialOverview={themeChainOverview ?? undefined}
            selectedSequenceNo={themeSelectedSequenceNo ?? 1}
            onSelectedSequenceNoChange={(sequenceNo) => {
              setThemeSelectedSequenceNo(sequenceNo);
              setThemeSelectedStepId(null);
              setThemeStepMemberAnchors({});
            }}
            selectedStepId={themeSelectedStepId}
            onStepSelect={(stepId, memberAnchors) => {
              setThemeSelectedStepId(stepId);
              setThemeStepMemberAnchors(memberAnchors);
            }}
            onDatasetLoaded={(overview: ReviewedThemeChainOverview) => {
              setThemeChainOverview(overview);
              const { dataset } = overview;
              setThemeChainStatus({
                datasetCode: dataset.datasetCode,
                revisionNumber: dataset.currentRevision.revisionNumber,
                publicationStatus: dataset.currentRevision.publicationStatus,
                sourceProvider: dataset.currentRevision.sourceProvider,
                revisionId: dataset.currentRevision.revisionId,
              });
            }}
          />
        ) : themeChainOpen ? (
          <aside
            id="theme-chain-sidebar"
            className="theme-chain-sidebar"
            aria-label="Theme Chain"
          >
            <div className="theme-chain-sidebar-content">
              <h3>Theme Chain</h3>
              <p className="theme-chain-sidebar-error" role="status">
                {approvedAnalysisLiveStatus === "FAILED"
                  ? "Approved Theme Chain analysis could not be loaded."
                  : approvedAnalysisLiveStatus === "LOADING"
                    ? "Loading approved Theme Chain analysis..."
                    : approvedAnalysisRegistry && approvedAnalysisRegistry.listPackages().length > 0
                      ? "No approved Theme Chain package is applicable to the current selection."
                      : "No approved Theme Chain analysis is available for this location."}
              </p>
            </div>
          </aside>
        ) : null}
        {!themeChainOpen && !candidateResult.valid && (
          <p className="candidate-bar-status" role="status">
            {candidateResult.error ||
              "Candidates are unavailable until the base chapter is valid."}
          </p>
        )}
        {!themeChainOpen && candidateRows.length > 0 && candidateResult.valid && (() => {
          const candidateItems: CandidateChapterBarItem[] = [
            ...candidateRows.map((candidate) => {
            const selected =
              selectedTransform === candidate.label &&
              candidate.targetAbsoluteChapter ===
                targetPane.location.absoluteChapterNumber &&
              sameVerseRange(targetPane.requestedVerseRange, basePane.requestedVerseRange);
            const shown =
              selected &&
              !targetPane.loading &&
              targetPane.readError === null &&
              (targetPane.availability === "available" ||
                targetPane.availability === "verse-unavailable") &&
              targetPane.chapter?.workCode === targetPane.workCode &&
              targetPane.chapter.absoluteChapterNumber ===
                candidate.targetAbsoluteChapter;
            const title =
              targetPane.books.find(
                (book) => book.bookNumber === candidate.bookNumber,
              )?.title ?? candidate.bookTitle;
            return {
              identity: candidate.identity ?? candidate.label,
              label: candidate.label,
              bookTitle: title,
              chapterNumber: candidate.chapterNumber,
              targetAbsoluteChapter: candidate.targetAbsoluteChapter,
              requestedVerseNumber: basePane.requestedVerseRange?.verseStart ?? null,
              selected,
              shown,
            };
            }),
            ...customCandidateRows.map((candidate) => {
              const identity = candidate.identity ?? candidate.label;
              const selected =
                selectedTransform === identity &&
                candidate.targetAbsoluteChapter ===
                  targetPane.location.absoluteChapterNumber &&
                sameVerseRange(targetPane.requestedVerseRange, basePane.requestedVerseRange);
              const shown =
                selected &&
                !targetPane.loading &&
                targetPane.readError === null &&
                (targetPane.availability === "available" ||
                  targetPane.availability === "verse-unavailable") &&
                targetPane.chapter?.workCode === targetPane.workCode &&
                targetPane.chapter.absoluteChapterNumber ===
                  candidate.targetAbsoluteChapter;
              const title =
                targetPane.books.find(
                  (book) => book.bookNumber === candidate.bookNumber,
                )?.title ?? candidate.bookTitle;
              return {
                identity: candidate.identity ?? candidate.label,
                label: candidate.label,
                bookTitle: title,
                chapterNumber: candidate.chapterNumber,
                targetAbsoluteChapter: candidate.targetAbsoluteChapter,
                requestedVerseNumber: basePane.requestedVerseRange?.verseStart ?? null,
                selected,
                shown,
                custom: true,
                deletable: true,
              };
            }),
          ];
          return (
            <CandidateChapterBar
              candidates={candidateItems}
              activeCandidateIdentity={selectedTransform}
              loading={
                basePane.loading ||
                targetPane.loading ||
                replaying
              }
              storageError={customCandidateRouteSaveError}
              onSelect={(identity) => {
                const customCandidate = customCandidateRows.find(
                  (row) => (row.identity ?? row.label) === identity,
                );
                if (customCandidate) {
                  selectCustomCandidate(customCandidate);
                  return;
                }
                const candidate = candidateRows.find((row) => row.label === identity);
                if (candidate) selectCandidate(candidate);
              }}
              onAddCustom={addCustomCandidate}
              onDeleteCustom={deleteCustomCandidate}
            />
          );
        })()}
        <section className="comparison-action-bar" aria-label="比较操作">
          <div className="base-side" role="group" aria-label="Physical comparison base">
            {(["left", "right"] as const).map((side) => (
              <button key={side} type="button"
                aria-label={`${side} comparison base`}
                aria-pressed={baseSide === side}
                onClick={() => changeBaseSide(side)}>
                {side === "left" ? "Left" : "Right"}
              </button>
            ))}
          </div>
          <ComparisonHistoryControls
            timeline={historyTimeline}
            labels={historyTimeline.entries.map((entry) =>
              historyLabel(entry, works),
            )}
            replaying={replaying}
            disabled={historyDisabled}
            onBack={() => moveHistory("back")}
            onForward={() => moveHistory("forward")}
            onSelect={selectHistoryEntry}
          />
          <button type="button" onClick={swap}>
            <ArrowLeftRight size={16} />
            交换
          </button>
          <div className="comparison-display-controls" role="group" aria-label="章节显示">
            <label><input type="checkbox" checked={structureEnabled}
              onChange={(event) => {
                setStructureEnabled(event.target.checked);
                if (!event.target.checked) setAnalysisEnabled(false);
              }} />Structure</label>
            <label><input ref={analysisControl} type="checkbox" checked={analysisEnabled}
              onChange={(event) => {
                setAnalysisEnabled(event.target.checked);
                if (event.target.checked) setStructureEnabled(true);
              }} />Fingerprint analysis</label>
          </div>
          <button
            type="button"
            className={themeChainOpen
              ? "toolbar-toggle theme-chain-button active"
              : "toolbar-toggle theme-chain-button"}
            aria-expanded={themeChainOpen}
            aria-controls="theme-chain-sidebar"
            aria-pressed={themeChainOpen}
            onClick={toggleThemeChain}
          >
            Theme Chain
          </button>
        </section>
        <Passage
          pane={leftPane}
          side="left"
          repository={repository}
          scriptureClipboard={scriptureClipboard}
          l2l3Pilot={l2l3Pilot}
          l2l3StepAnalysis={l2l3StepAnalysis}
          approvedAnalysisRegistry={approvedAnalysisRegistry}
          approvedAnalysisRuntimeStatus={approvedAnalysisLiveStatus}
          themeChainReader={themeChainReader}
          themeChainOverview={themeChainOverview}
          themeChainInitializationFailed={themeChainInitializationFailed}
          paneMemberId={paneMemberIds.left}
          paneMembers={[
            ...(paneMemberIds.left ? [{ side: "left" as const, memberId: paneMemberIds.left, workCode: leftPane.workCode ?? "" }] : []),
            ...(paneMemberIds.right ? [{ side: "right" as const, memberId: paneMemberIds.right, workCode: rightPane.workCode ?? "" }] : []),
          ]}
          themeStepAnchors={
            paneMemberIds.left
              ? themeStepMemberAnchors[paneMemberIds.left] ?? []
              : []
          }
          selectedThemeStepId={themeSelectedStepId}
          fingerprintCapability={fingerprintCapability}
          fingerprintRequestIdentity={JSON.stringify([requestVersions.current.left, resolutionVersions.current.left, replaying])}
          replaying={replaying}
          isBase={baseSide === "left"}
          presentationControls={{
            structureEnabled, analysisEnabled,
            openAnalysis: () => { setStructureEnabled(true); setAnalysisEnabled(true); },
            closeAnalysis: () => setAnalysisEnabled(false),
            focusAnalysisControl: () => analysisControl.current?.focus({ preventScroll: true }),
          }}
          chapterNavigationVersion={requestVersions.current.left}
          onAbsoluteCommit={(location) => navigateToLocation("left", location, "absolute-chapter")}
          onBookChange={(number) => updateBook("left", number)}
          onChapterChange={(number) => updateChapter("left", number)}
          onVerseSelect={(number) => selectVerse("left", number)}
          overlayPassage={overlayPassage("left")}
          overlayPreview={renderOverlayPreview("left")}
          overlayModeControls={renderOverlayModeControls("left")}
          overlayMode={overlayModes.left}
          selectedOverlayStepId={overlaySelections.left}
          onOverlayStepSelect={(stepId) => setOverlaySelections((current) => ({ ...current, left: stepId }))}
          scrollRef={(element) => {
            leftScrollRef.current = element;
          }}
          crossPaneSession={crossPaneSession?.sourceSide === "left" || crossPaneSession?.targetSide === "left" ? crossPaneSession : null}
          onCrossPaneStepClick={handleCrossPaneStepClick}
          onCrossPaneCandidateSelect={handleCrossPaneCandidateSelect}
          onCrossPaneOpenCandidate={handleCrossPaneOpenCandidate}
          onCrossPaneClose={closeCrossPaneSession}
          onCrossPaneDisconnect={closeCrossPaneSession}
        />
        <Passage
          pane={rightPane}
          side="right"
          repository={repository}
          scriptureClipboard={scriptureClipboard}
          l2l3Pilot={l2l3Pilot}
          l2l3StepAnalysis={l2l3StepAnalysis}
          approvedAnalysisRegistry={approvedAnalysisRegistry}
          approvedAnalysisRuntimeStatus={approvedAnalysisLiveStatus}
          themeChainReader={themeChainReader}
          themeChainOverview={themeChainOverview}
          themeChainInitializationFailed={themeChainInitializationFailed}
          paneMemberId={paneMemberIds.right}
          paneMembers={[
            ...(paneMemberIds.left ? [{ side: "left" as const, memberId: paneMemberIds.left, workCode: leftPane.workCode ?? "" }] : []),
            ...(paneMemberIds.right ? [{ side: "right" as const, memberId: paneMemberIds.right, workCode: rightPane.workCode ?? "" }] : []),
          ]}
          themeStepAnchors={
            paneMemberIds.right
              ? themeStepMemberAnchors[paneMemberIds.right] ?? []
              : []
          }
          selectedThemeStepId={themeSelectedStepId}
          fingerprintCapability={fingerprintCapability}
          fingerprintRequestIdentity={JSON.stringify([requestVersions.current.right, resolutionVersions.current.right, replaying])}
          replaying={replaying}
          isBase={baseSide === "right"}
          presentationControls={{
            structureEnabled, analysisEnabled,
            openAnalysis: () => { setStructureEnabled(true); setAnalysisEnabled(true); },
            closeAnalysis: () => setAnalysisEnabled(false),
            focusAnalysisControl: () => analysisControl.current?.focus({ preventScroll: true }),
          }}
          chapterNavigationVersion={requestVersions.current.right}
          onAbsoluteCommit={(location) => navigateToLocation("right", location, "absolute-chapter")}
          onBookChange={(number) => updateBook("right", number)}
          onChapterChange={(number) => updateChapter("right", number)}
          onVerseSelect={(number) => selectVerse("right", number)}
          overlayPassage={overlayPassage("right")}
          overlayPreview={renderOverlayPreview("right")}
          overlayModeControls={renderOverlayModeControls("right")}
          overlayMode={overlayModes.right}
          selectedOverlayStepId={overlaySelections.right}
          onOverlayStepSelect={(stepId) => setOverlaySelections((current) => ({ ...current, right: stepId }))}
          scrollRef={(element) => {
            rightScrollRef.current = element;
          }}
          crossPaneSession={crossPaneSession?.sourceSide === "right" || crossPaneSession?.targetSide === "right" ? crossPaneSession : null}
          onCrossPaneStepClick={handleCrossPaneStepClick}
          onCrossPaneCandidateSelect={handleCrossPaneCandidateSelect}
          onCrossPaneOpenCandidate={handleCrossPaneOpenCandidate}
          onCrossPaneClose={closeCrossPaneSession}
          onCrossPaneDisconnect={closeCrossPaneSession}
        />
          </>
        )}
      </div>
    </main>
  );
}
