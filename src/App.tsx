import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { ArrowLeftRight, Link2 } from "lucide-react";
import type { BibleRepository } from "./core/repository/BibleRepository.js";
import type { ResearchHistoryReadCapability } from "./application/research/ResearchHistoryReadService.js";
import type { ResearchService } from "./application/research/ResearchService.js";
import {
  createHistoryTimeline,
  type HistoryCause,
  type HistoryEntry,
  type HistoryPaneSnapshot,
  type HistoryTimelineState,
} from "./core/comparison-history/index.js";
import type { BibleWork } from "./core/scripture/BibleWork.js";
import type { Book } from "./core/scripture/Book.js";
import type { Chapter } from "./core/scripture/Chapter.js";
import type { Verse } from "./core/scripture/Verse.js";
import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
  type LocatedChapter,
} from "./core/scripture/chapterCoordinates.js";
import {
  buildCandidateRows,
  getCandidateNavigationForLabel,
  type CandidateLabel,
  type CandidatePanelRow,
  type PaneSide,
} from "./components/candidateChapterPanelModel.js";
import { ComparisonHistoryControls } from "./components/ComparisonHistoryControls.js";
import { BibleVersionManager } from "./components/BibleVersionManager.js";
import type { BibleLibraryManagementCapability } from "./application/bible-library/bibleLibraryManagement.js";
import { FingerprintOverlayPanel } from "./components/FingerprintOverlayPanel.js";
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
import { ResearchWorkbench } from "./components/ResearchWorkbench.js";
import {
  EvidenceWorkbench,
  type EvidenceWorkbenchCapability,
} from "./components/EvidenceWorkbench.js";
import { ReviewedThemeChainPanel } from "./features/reviewedThemeChain/ReviewedThemeChainPanel.js";
import type { ReviewedThemeChainReader } from "./application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
} from "./core/reviewedThemeChain/ReviewedThemeChainTypes.js";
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
  readonly absoluteChapterInput: string;
  readonly requestedVerseNumber: number | null;
  readonly selectedVerseNumber: number | null;
  readonly chapter: Chapter | null;
  readonly verses: readonly Verse[];
  readonly loading: boolean;
  readonly availability: Availability;
  readonly readError: string | null;
  readonly validationError: string | null;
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
    absoluteChapterInput: String(INITIAL_ABSOLUTE_CHAPTER),
    requestedVerseNumber: null,
    selectedVerseNumber: null,
    chapter: null,
    verses: [],
    loading: false,
    availability: "idle",
    readError: null,
    validationError: null,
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

function selectedReference(pane: PaneState): string {
  const book = selectedBook(pane);
  return book
    ? `${book.title} ${pane.location.chapterNumber}`
    : `Book ${pane.location.bookNumber} ${pane.location.chapterNumber}`;
}

function paneFromReplay(pane: HistoryReplayPane): PaneState {
  return {
    ...pane,
    validationError: null,
  };
}

function historyLabel(
  entry: HistoryEntry,
  works: readonly BibleWork[],
): string {
  const workName = (code: string) =>
    works.find((work) => work.code === code)?.name ?? code;
  return `${entry.sequence}. ${workName(entry.left.workCode)} ${entry.left.absoluteChapterNumber} ↔ ${workName(entry.right.workCode)} ${entry.right.absoluteChapterNumber}`;
}

function Passage({
  pane,
  side,
  isBase,
  themeStepAnchors,
  selectedThemeStepId,
  presentationControls,
  onAbsoluteChange,
  onBookChange,
  onChapterChange,
  onVerseSelect,
  scrollRef,
  overlayPassage,
  overlayMode,
  selectedOverlayStepId,
  onOverlayStepSelect,
  fingerprintCapability,
  fingerprintRequestIdentity,
  replaying,
}: {
  readonly pane: PaneState;
  readonly side: PaneSide;
  readonly isBase: boolean;
  readonly presentationControls: {
    readonly structureEnabled: boolean;
    readonly analysisEnabled: boolean;
    readonly openAnalysis: () => void;
    readonly closeAnalysis: () => void;
    readonly focusAnalysisControl: () => void;
  };
  readonly onAbsoluteChange: (input: string) => void;
  readonly onBookChange: (bookNumber: number) => void;
  readonly onChapterChange: (chapterNumber: number) => void;
  readonly onVerseSelect: (verseNumber: number) => void;
  readonly scrollRef: (element: HTMLDivElement | null) => void;
  readonly overlayPassage?: FingerprintOverlayPassage;
  readonly overlayMode: OverlayMode;
  readonly selectedOverlayStepId: string | null;
  readonly onOverlayStepSelect: (stepId: string) => void;
  readonly fingerprintCapability?: PassageFingerprintCapability;
  readonly fingerprintRequestIdentity: string;
  readonly replaying: boolean;
  readonly themeStepAnchors: readonly ReviewedThemeAnchor[];
  readonly selectedThemeStepId: string | null;
}) {
  const book = selectedBook(pane);
  const [hoveredStepId, setHoveredStepId] = useState<string | null>(null);
  const [focusedStepId, setFocusedStepId] = useState<string | null>(null);
  const passageScrollElement = useRef<HTMLDivElement | null>(null);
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

  return (
    <section className={isBase ? "pane base-pane" : "pane target-pane"}>
      <h2>{pane.workCode ?? "Select a Work"} — {selectedReference(pane)}</h2>
      <div className="locator" aria-label={`${side} chapter locator`}>
        <label>
          Absolute chapter
          <input
            aria-label={`${side} Absolute chapter`}
            type="number"
            min="1"
            max="1189"
            step="1"
            value={pane.absoluteChapterInput}
            aria-invalid={pane.validationError !== null}
            onChange={(event) => onAbsoluteChange(event.target.value)}
          />
        </label>
        <label>
          Book
          <select
            aria-label={`${side} Book`}
            value={pane.location.bookNumber}
            onChange={(event) => onBookChange(Number(event.target.value))}
          >
            {pane.books.map((item) => (
              <option key={item.bookNumber} value={item.bookNumber}>
                {item.title}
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
        <p className="locator-reference">
          Resolved: {selectedReference(pane)}
        </p>
        {pane.validationError && (
          <p className="validation-error" role="alert">
            {pane.validationError}
          </p>
        )}
      </div>
      <PassageFingerprintPanel
        side={side}
        workCode={pane.workCode}
        capability={fingerprintCapability}
        targetVerseNumbers={pane.workCode === "KJV" ? pane.verses.map((verse) => verse.verseNumber) : undefined}
        presentationControls={presentationControls}
        requestIdentity={fingerprintRequestIdentity}
        query={
          pane.workCode && pane.chapter && !pane.loading && !replaying &&
          !pane.readError && !pane.validationError &&
          (pane.availability === "available" || pane.availability === "verse-unavailable") &&
          (pane.requestedVerseNumber !== null || pane.verses.length > 0)
            ? {
              workCode: pane.workCode,
              passage: {
                bookCode: pane.location.book.osisId,
                startChapter: pane.location.chapterNumber,
                endChapter: pane.location.chapterNumber,
                startVerse: pane.requestedVerseNumber ?? Math.min(...pane.verses.map((verse) => verse.verseNumber)),
                endVerse: pane.requestedVerseNumber ?? Math.max(...pane.verses.map((verse) => verse.verseNumber)),
              },
            } : null
        }
      >
      {(structure) => (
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
                Verse {pane.requestedVerseNumber} is unavailable in this Chapter.
              </p>
            )}
            {pane.availability === "invalid-request" && (
              <p role="alert">The requested Scripture position is invalid.</p>
            )}
            {(pane.availability === "available" ||
              pane.availability === "verse-unavailable") &&
              pane.chapter && (
              <>
                {pane.verses.map((verse) => {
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
                    structure.steps, structure.workCode, verse, structure.activeKey, structure.focusedKey,
                  ) : undefined;
                  return (
                  <div key={verse.verseNumber}
                    className={stepDecoration ? [
                      "structure-verse", `structure-token-${stepDecoration.token}`,
                      stepDecoration.isStart ? "structure-start" : "",
                      stepDecoration.isEnd ? "structure-end" : "",
                      stepDecoration.isFocused ? "structure-focused" : "",
                      stepDecoration.isActive ? "structure-active" : "",
                      stepDecoration.isDimmed ? "structure-dimmed" : "",
                    ].filter(Boolean).join(" ") : "verse-row"}
                    data-structure-step={stepDecoration?.step.key}
                    data-structure-start={stepDecoration?.isStart || undefined}
                    data-structure-end={stepDecoration?.isEnd || undefined}>
                  {stepDecoration?.isStart && (
                    <button type="button" className="structure-marker"
                      aria-label={`Focus Step ${stepDecoration.step.stepOrder} in ${side} Fingerprint analysis`}
                      aria-current={stepDecoration.isActive ? "step" : undefined}
                      onFocus={() => structure.focusStep(stepDecoration.step.key)}
                      onBlur={() => structure.focusStep(null)}
                      onMouseEnter={() => structure.hoverStep(stepDecoration.step.key)}
                      onMouseLeave={() => structure.hoverStep(null)}
                      onClick={() => structure.selectStep(stepDecoration.step.key)}>
                      Step {stepDecoration.step.stepOrder}
                    </button>
                  )}
                  <button
                    data-verse-number={verse.verseNumber}
                    type="button"
                    className={[
                      "verse",
                      pane.selectedVerseNumber === verse.verseNumber ? "active" : "",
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
                    aria-label={`Verse ${verse.verseNumber}: ${verse.text}`}
                    onMouseEnter={() => setHoveredStepId(decoration?.step.stepId ?? null)}
                    onMouseLeave={() => setHoveredStepId(null)}
                    onFocus={() => setFocusedStepId(decoration?.step.stepId ?? null)}
                    onBlur={() => setFocusedStepId(null)}
                    onClick={() => {
                      onVerseSelect(verse.verseNumber);
                      if (decoration) onOverlayStepSelect(decoration.step.stepId);
                    }}
                  >
                    <b>{verse.verseNumber}</b>
                    <span>
                      {decoration?.isStart && overlayMode === "FOCUS" && (
                        <span className="fp-step-cue">
                          {decoration.step.label} · {decoration.step.sourceRange}
                        </span>
                      )}
                      {verse.text}
                    </span>
                  </button>
                  </div>
                  );
                })}
                {pane.verses.length === 0 && (
                  <p role="status">No Verses are recorded for this Chapter.</p>
                )}
              </>
            )}
          </>
        )}
      </div>
      )}
      </PassageFingerprintPanel>
    </section>
  );
}

export default function App({
  repository: initialRepository,
  historyPersistence,
  researchService,
  historyRead,
  evidenceCapability,
  fingerprintOverlayPreview,
  fingerprintCapability,
  bibleLibraryManagement,
  themeChainReader,
}: {
  readonly repository: BibleRepository;
  readonly historyPersistence: HistoryPersistencePort;
  readonly researchService: ResearchService;
  readonly historyRead?: ResearchHistoryReadCapability;
  readonly evidenceCapability?: EvidenceWorkbenchCapability;
  readonly fingerprintOverlayPreview?: FingerprintOverlayPreview;
  readonly fingerprintCapability?: PassageFingerprintCapability;
  readonly bibleLibraryManagement?: BibleLibraryManagementCapability;
  readonly themeChainReader?: ReviewedThemeChainReader;
}) {
  const [repository, setRepository] = useState(initialRepository);
  const [structureEnabled, setStructureEnabled] = useState(true);
  const [analysisEnabled, setAnalysisEnabled] = useState(false);
  const [themeChainOpen, setThemeChainOpen] = useState(false);
  const [themeChainOverview, setThemeChainOverview] =
    useState<ReviewedThemeChainOverview | null>(null);
  const [themeSelectedSequenceNo, setThemeSelectedSequenceNo] = useState(1);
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
          readonly action: "preserve" | "top" | "ensure-verse";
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
      requestedVerseNumber: number | null,
      books?: readonly Book[],
      sourceRepository: BibleRepository = repository,
    ) => {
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
        absoluteChapterInput: String(location.absoluteChapterNumber),
        requestedVerseNumber,
        selectedVerseNumber: null,
        chapter: null,
        verses: [],
        loading: true,
        availability: "idle",
        readError: null,
        validationError: null,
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
          requestedVerseNumber,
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
      requestedVerseNumber: number | null,
    ) => {
      const resolutionVersion = ++resolutionVersions.current[side];
      resolutionPending.current[side] = requestedVerseNumber !== null;
      setPane(side, (pane) => ({
        ...pane,
        requestedVerseNumber,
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
          pane.requestedVerseNumber !== requestedVerseNumber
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
      if (!sidePlan || sidePlan.action === "preserve") continue;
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

  const pair = useMemo(
    () =>
      `${selectedReference(leftPane)}:${leftPane.requestedVerseNumber ?? "-"} ↔ ${selectedReference(rightPane)}:${rightPane.requestedVerseNumber ?? "-"}`,
    [leftPane, rightPane],
  );
  const researchPanel = (
    <>
      <ResearchWorkbench
        researchService={researchService}
        historyRead={historyRead}
        leftPosition={{
          workCode:
            leftPane.validationError === null ? leftPane.workCode : null,
          bookNumber: leftPane.location.bookNumber,
          chapterNumber: leftPane.location.chapterNumber,
        }}
        rightPosition={{
          workCode:
            rightPane.validationError === null ? rightPane.workCode : null,
          bookNumber: rightPane.location.bookNumber,
          chapterNumber: rightPane.location.chapterNumber,
        }}
      />
      {evidenceCapability && (
        <EvidenceWorkbench
          researchService={researchService}
          evidenceCapability={evidenceCapability}
        />
      )}
    </>
  );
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
  const baseAbsoluteChapterNumber =
    basePane.validationError === null
      ? basePane.location.absoluteChapterNumber
      : null;
  const candidateResult = useMemo(
    () => buildCandidateRows(baseAbsoluteChapterNumber ?? Number.NaN),
    [baseAbsoluteChapterNumber],
  );
  const candidateRows = candidateResult.valid ? candidateResult.value : [];

  const targetSide = baseSide === "left" ? "right" : "left";
  const historyDisabled =
    !historySessionReady ||
    leftPane.loading ||
    rightPane.loading ||
    resolutionPending.current.left ||
    resolutionPending.current.right;
  const syncSelectedTransform = (
    baseAbsoluteChapter: number,
    requestedVerseNumber: number | null,
    targetSnapshot?: PaneState,
  ) => {
    if (!selectedTransform) return;
    const candidates = buildCandidateRows(baseAbsoluteChapter);
    if (!candidates.valid) return;
    const row = candidates.value.find(
      (candidate) => candidate.label === selectedTransform,
    );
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
      currentTarget.requestedVerseNumber === requestedVerseNumber &&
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
        requestedVerseNumber,
      );
      return;
    }

    void loadPane(
      targetSide,
      workCode,
      location.value,
      requestedVerseNumber,
      currentTarget.books,
    );
  };

  const navigateToLocation = (
    side: PaneSide,
    location: LocatedChapter,
    source: "book" | "chapter" | "absolute-chapter",
  ) => {
    const pane = side === "left" ? leftPane : rightPane;
    let followsSelectedTransform = false;
    if (side === targetSide && selectedTransform) {
      const selectedRow = candidateRows.find(
        (candidate) => candidate.label === selectedTransform,
      );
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

    const requestedVerseNumber =
      followsSelectedTransform
        ? basePane.requestedVerseNumber
        : pane.requestedVerseNumber;
    if (
      pane.location.absoluteChapterNumber ===
        location.absoluteChapterNumber &&
      pane.requestedVerseNumber === requestedVerseNumber &&
      pane.validationError === null &&
      pane.readError === null
    ) {
      if (pane.absoluteChapterInput !== String(location.absoluteChapterNumber)) {
        setPane(side, (current) => ({
          ...current,
          absoluteChapterInput: String(location.absoluteChapterNumber),
          validationError: null,
        }));
      }
      return;
    }

    if (
      pane.location.absoluteChapterNumber ===
        location.absoluteChapterNumber &&
      pane.chapter !== null &&
      pane.workCode !== null &&
      pane.validationError === null &&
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
        requestedVerseNumber,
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
      requestedVerseNumber,
    );
    if (side === baseSide) {
      syncSelectedTransform(
        location.absoluteChapterNumber,
        pane.requestedVerseNumber,
      );
    }
  };

  const updateAbsoluteChapter = (side: PaneSide, input: string) => {
    const pane = side === "left" ? leftPane : rightPane;
    const number = input.trim() === "" ? Number.NaN : Number(input);
    const result = absoluteChapterToBookChapter(number);
    if (!result.valid) {
      replayVersion.current += 1;
      transitionVersion.current += 1;
      pendingCapture.current = null;
      requestVersions.current[side] += 1;
      resolutionVersions.current[side] += 1;
      resolutionPending.current[side] = false;
      setPane(side, (current) => ({
        ...current,
        absoluteChapterInput: input,
        selectedVerseNumber: null,
        loading: false,
        chapter: null,
        verses: [],
        validationError: result.error,
        readError: null,
      }));
      return;
    }
    navigateToLocation(side, result.value, "absolute-chapter");
  };

  const updateBook = (side: PaneSide, bookNumber: number) => {
    const result = bookChapterToAbsoluteChapter(bookNumber, 1);
    if (!result.valid) return;
    const location = absoluteChapterToBookChapter(result.value);
    if (!location.valid) return;
    navigateToLocation(side, location.value, "book");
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
    navigateToLocation(side, location.value, "chapter");
  };

  const changeWork = (side: PaneSide, workCode: string) => {
    const pane = side === "left" ? leftPane : rightPane;
    if (pane.workCode === workCode) return;
    const requestedVerseNumber =
      side === targetSide && selectedTransform
        ? basePane.requestedVerseNumber
        : pane.requestedVerseNumber;
    beginUserTransition({ type: "work-change", side });
    void loadPane(
      side,
      workCode,
      pane.location,
      requestedVerseNumber,
    );
    if (side === baseSide) {
      syncSelectedTransform(
        pane.location.absoluteChapterNumber,
        pane.requestedVerseNumber,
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
      plan.left.requestedVerseNumber);
    void loadPane("right", nextCode(plan.right), plan.right.location,
      plan.right.requestedVerseNumber);
  }, [repository, loadPane]);

  const selectVerse = (side: PaneSide, verseNumber: number) => {
    const pane = side === "left" ? leftPane : rightPane;
    if (
      pane.requestedVerseNumber === verseNumber &&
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
      verseNumber !== basePane.requestedVerseNumber;
    setPane(side, (current) => ({
      ...current,
      requestedVerseNumber: verseNumber,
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
        verseNumber,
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
          requestedVerseNumber: leftPane.requestedVerseNumber,
        }
      : null;
    const nextRight: HistoryPaneSnapshot | null = rightPane.workCode
      ? {
          workCode: rightPane.workCode,
          absoluteChapterNumber: rightPane.location.absoluteChapterNumber,
          requestedVerseNumber: rightPane.requestedVerseNumber,
        }
      : null;
    const candidate =
      nextLeft !== null && nextRight !== null
        ? candidateAfterBaseSideChange({
            left: nextLeft,
            right: nextRight,
            baseSide: side,
            candidate: historyCandidateFromLabel(selectedTransform),
          })
        : { status: "none" as const };
    setComparison((current) => ({
      ...current,
      baseSide: side,
      selectedTransform: historyCandidateToLabel(candidate),
    }));
  };

  const swap = () => {
    const left = rightPane;
    const right = leftPane;
    beginUserTransition({ type: "swap" });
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
          newBase.requestedVerseNumber,
          newBase.books,
        );
        syncSelectedTransform(
          newBase.location.absoluteChapterNumber,
          newBase.requestedVerseNumber,
          newTarget,
        );
      }
    } else {
      if (left.workCode) {
        void loadPane(
          "left",
          left.workCode,
          left.location,
          left.requestedVerseNumber,
          left.books,
        );
      }
      if (right.workCode) {
        void loadPane(
          "right",
          right.workCode,
          right.location,
          right.requestedVerseNumber,
          right.books,
        );
      }
    }
  };

  const selectCandidate = (candidate: CandidatePanelRow) => {
    const navigationResult = getCandidateNavigationForLabel(
      baseSide,
      candidateResult,
      candidate.label,
      basePane.requestedVerseNumber,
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
      targetPane.requestedVerseNumber === navigation.requestedVerseNumber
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
        targetPane.requestedVerseNumber !== navigation.requestedVerseNumber
      ) {
        void resolvePaneVerse(
          navigation.targetSide,
          targetWorkCode,
          targetLocation.value.absoluteChapterNumber,
          navigation.requestedVerseNumber,
        );
      }
      return;
    }
    void loadPane(
      navigation.targetSide,
      targetWorkCode,
      targetLocation.value,
      navigation.requestedVerseNumber,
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

    const scrollFor = (
      currentPane: PaneState,
      snapshot: HistoryPaneSnapshot,
      replayPane: HistoryReplayPane,
    ) => {
      const sameChapter =
        currentPane.workCode === snapshot.workCode &&
        currentPane.location.absoluteChapterNumber ===
          snapshot.absoluteChapterNumber;
      if (sameChapter) {
        return replayPane.availability === "available" &&
          replayPane.selectedVerseNumber !== null
          ? {
              action: "ensure-verse" as const,
              verseNumber: replayPane.selectedVerseNumber,
            }
          : { action: "preserve" as const, verseNumber: null };
      }
      return replayPane.availability === "available" &&
        replayPane.selectedVerseNumber !== null
        ? {
            action: "ensure-verse" as const,
            verseNumber: replayPane.selectedVerseNumber,
          }
        : { action: "top" as const, verseNumber: null };
    };

    replayScrollPlan.current = {
      left: scrollFor(leftPane, entry.left, prepared.left),
      right: scrollFor(rightPane, entry.right, prepared.right),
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
        <aside>{researchPanel}</aside>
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
        <aside>{researchPanel}</aside>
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
        <aside>{researchPanel}</aside>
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
        <aside>{researchPanel}</aside>
      </main>
    );
  }

  return (
    <main className="app-shell comparison-app">
      <header className="comparison-header">
        <div className="comparison-title">
          <small>RESEARCH WORKSPACE</small>
          <h1>经文双栏比较</h1>
          {themeChainOpen && themeChainStatus && (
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
        <div className="comparison-toolbar" aria-label="Comparison controls">
          <fieldset className="toolbar-group toolbar-versions">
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
          <fieldset className="toolbar-group toolbar-presentation">
            <legend>显示</legend>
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
            {themeChainReader && (
              <button
                type="button"
                aria-expanded={themeChainOpen}
                aria-controls="theme-chain-workspace"
                aria-pressed={themeChainOpen}
                onClick={() => {
                  setThemeChainOpen((current) => {
                    if (current) setThemeChainStatus(null);
                    return !current;
                  });
                }}
              >
                Theme Chain
              </button>
            )}
          </fieldset>
          <fieldset className="toolbar-group toolbar-navigation">
            <legend>经文导航与布局</legend>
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
      <div className={themeChainOpen ? "layout theme-chain-layout" : "layout"}>
        {themeChainOpen && themeChainReader && (
          <ReviewedThemeChainPanel
            reader={themeChainReader}
            paneMemberIds={paneMemberIds}
            selectedSequenceNo={themeSelectedSequenceNo}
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
        )}
        <Passage
          pane={leftPane}
          side="left"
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
          onAbsoluteChange={(input) => updateAbsoluteChapter("left", input)}
          onBookChange={(number) => updateBook("left", number)}
          onChapterChange={(number) => updateChapter("left", number)}
          onVerseSelect={(number) => selectVerse("left", number)}
          overlayPassage={overlayPassage("left")}
          overlayMode={overlayModes.left}
          selectedOverlayStepId={overlaySelections.left}
          onOverlayStepSelect={(stepId) => setOverlaySelections((current) => ({ ...current, left: stepId }))}
          scrollRef={(element) => {
            leftScrollRef.current = element;
          }}
        />
        <Passage
          pane={rightPane}
          side="right"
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
          onAbsoluteChange={(input) => updateAbsoluteChapter("right", input)}
          onBookChange={(number) => updateBook("right", number)}
          onChapterChange={(number) => updateChapter("right", number)}
          onVerseSelect={(number) => selectVerse("right", number)}
          overlayPassage={overlayPassage("right")}
          overlayMode={overlayModes.right}
          selectedOverlayStepId={overlaySelections.right}
          onOverlayStepSelect={(stepId) => setOverlaySelections((current) => ({ ...current, right: stepId }))}
          scrollRef={(element) => {
            rightScrollRef.current = element;
          }}
        />
        {!themeChainOpen && <aside>
          {import.meta.env.DEV && fingerprintOverlayPreview && (
            <div className="fp-preview">
              <h3>Development structure preview</h3>
              {(["left", "right"] as const).map((side) => (
                <FingerprintOverlayPanel
                  key={side}
                  side={side}
                  passage={overlayPassage(side)}
                  mode={overlayModes[side]}
                  selectedStepId={overlaySelections[side]}
                  provenance={fingerprintOverlayPreview.provenance}
                  onModeChange={(mode) => {
                    overlayScroll.current = {
                      left: leftScrollRef.current?.scrollTop ?? 0,
                      right: rightScrollRef.current?.scrollTop ?? 0,
                    };
                    setOverlayModes((current) => ({ ...current, [side]: mode }));
                    if (mode === "OFF") {
                      setOverlaySelections((current) => ({ ...current, [side]: null }));
                    }
                  }}
                />
              ))}
            </div>
          )}
          <h3>
            <Link2 size={15} />
            当前比较
          </h3>
          <p>{pair}</p>
          <section
            className="candidate-panel"
            aria-labelledby="candidate-heading"
          >
            <h3 id="candidate-heading">Candidate chapter panel</h3>
            <div className="base-chapter">
              <strong>Base chapter</strong>
              <span>{selectedReference(basePane)}</span>
              <small>
                Absolute{" "}
                {baseAbsoluteChapterNumber ??
                  (basePane.absoluteChapterInput || "—")}
              </small>
              {basePane.readError && (
                <span className="validation-error" role="alert">
                  Base Scripture read failed.
                </span>
              )}
              {!candidateResult.valid && (
                <span className="validation-error" role="status">
                  {candidateResult.error}
                </span>
              )}
            </div>
            <div
              className="candidate-list"
              role="group"
              aria-label="Chapter candidates"
            >
              {candidateRows.map((candidate) => {
                const selected =
                  selectedTransform === candidate.label &&
                  targetPane.validationError === null &&
                  candidate.targetAbsoluteChapter ===
                    targetPane.location.absoluteChapterNumber &&
                  targetPane.requestedVerseNumber ===
                    basePane.requestedVerseNumber;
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
                  )?.title ?? `Book ${candidate.bookNumber}`;
                return (
                  <button
                    key={candidate.label}
                    type="button"
                    className={[
                      "candidate-row",
                      selected ? "selected" : "",
                      shown ? "shown" : "",
                      candidate.label === "原位" ? "in-place" : "",
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    aria-pressed={selected}
                    aria-label={`${candidate.label}: absolute ${candidate.targetAbsoluteChapter}, ${title} ${candidate.chapterNumber}, verse ${basePane.requestedVerseNumber ?? "not selected"} requested${shown ? ", currently shown in target pane" : ""}`}
                    onClick={() => selectCandidate(candidate)}
                  >
                    <strong>{candidate.label}</strong>
                    <span>Absolute {candidate.targetAbsoluteChapter}</span>
                    <span>
                      {title} {candidate.chapterNumber}
                    </span>
                    <small>
                      Verse {basePane.requestedVerseNumber ?? "—"} requested
                    </small>
                    {shown && (
                      <small className="candidate-shown">Shown in target</small>
                    )}
                  </button>
                );
              })}
            </div>
            {!candidateResult.valid && (
              <p className="candidate-invalid">
                Candidates are unavailable until the base chapter is valid.
              </p>
            )}
          </section>
          {researchPanel}
        </aside>}
      </div>
    </main>
  );
}
