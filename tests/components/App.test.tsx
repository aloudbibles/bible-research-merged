/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { createRef, Profiler, type ComponentProps } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import App, { type ScripturePaneNavigation } from "../../src/App.js";
import { loadAbFingerprintOverlayPreview } from "../../src/dev/abFingerprintOverlayPreview.js";
import type { ReviewedThemeChainReader } from "../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedThemeChainOverview,
} from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { FormulaIndexCapability } from "../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";
import type {
  PublishedThemeChainRevision,
  ThemeChainBranch,
  ThemeChainNode,
  ThemeChainParallelComparison,
  ThemeChainProject,
  ThemeFormula,
} from "../../src/core/formulaThemeChain/index.js";
import { createApprovedAnalysisPackageRegistry } from "../../src/application/l2l3/approvedAnalysisPackage.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../src/platform/browser/createBrowserRuthL2L3Pilot.js";
import type { BibleLibraryManagementCapability } from "../../src/application/bible-library/bibleLibraryManagement.js";
import type { PassageFingerprintCapability } from "../../src/components/PassageFingerprintPanel.js";
import type { PassageFingerprintReadModel } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { passageFingerprintModel } from "./passageFingerprintFixture.js";
import { ResearchService } from "../../src/application/research/ResearchService.js";
import type { ResearchPersistencePort } from "../../src/application/research/researchPersistence.js";
import type { HistoryPersistencePort } from "../../src/application/comparison-history/historyPersistence.js";
import { CANDIDATE_PANEL_LABELS } from "../../src/components/candidateChapterPanelModel.js";
import {
  createHistoryTimeline,
  type HistoryEntryDraft,
  type HistoryTimelineState,
} from "../../src/core/comparison-history/index.js";
import type { HistoryPersistenceLoadResult } from "../../src/application/comparison-history/historyPersistence.js";
import type { BibleRepository } from "../../src/core/repository/BibleRepository.js";
import type { VerseRequest } from "../../src/core/repository/VerseRequest.js";
import type { VerseResolution } from "../../src/core/repository/VerseResolution.js";
import type { BibleWork } from "../../src/core/scripture/BibleWork.js";
import type { Book } from "../../src/core/scripture/Book.js";
import type { Chapter } from "../../src/core/scripture/Chapter.js";
import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
} from "../../src/core/scripture/chapterCoordinates.js";
import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../src/core/scripture/standardBookStructure.js";
import type { Verse } from "../../src/core/scripture/Verse.js";
import type { CustomCandidateRouteStore } from "../../src/application/custom-candidate-routes/CustomCandidateRouteStore.js";
import type { ScriptureClipboard } from "../../src/application/scripture-copy/ScriptureClipboard.js";
import type { ScriptureSearchCapability } from "../../src/application/scripture-search/ScriptureSearchCapability.js";
import type { ScriptureSearchHistoryStore } from "../../src/application/scripture-search/ScriptureSearchHistoryStore.js";

const WORKS: readonly BibleWork[] = ["ONE", "TWO"].map((code) => ({
  code,
  name: code === "ONE" ? "Work One" : "Work Two",
  version: "synthetic-1",
  locale: "en",
  charset: "utf-8",
  bookCount: 66,
  chapterCount: 1189,
  sectionCount: 0,
  verseCount: 8,
  compatibility: "66/1189",
}));

const JND_WORK: BibleWork = {
  code: "JND",
  name: "French Darby 2006",
  version: "2006",
  locale: "fr",
  charset: "utf-8",
  bookCount: 66,
  chapterCount: 1189,
  sectionCount: 0,
  verseCount: 31107,
  compatibility: "66/1189",
};

const JND_SOURCE_BOOKS: Readonly<Record<number, { title: string; abbreviation: string }>> = {
  1: { title: "Genèse", abbreviation: "Gn" },
  9: { title: "1 Samuel", abbreviation: "1S" },
  23: { title: "ésa?e", abbreviation: "Es" },
  40: { title: "Matthieu", abbreviation: "Mt" },
  43: { title: "Jean", abbreviation: "Jn" },
  66: { title: "Apocalypse", abbreviation: "Ap" },
};

function makeBooks(workCode: string): readonly Book[] {
  const displayWork = workCode === "ONE" || workCode === "CUVS" ? "Work One" : "Work Two";
  return CANONICAL_BOOKS.map((canonical) => ({
    workCode,
    bookNumber: canonical.bookNumber,
    osisId: canonical.osisId,
    title: workCode === "JND"
      ? JND_SOURCE_BOOKS[canonical.bookNumber]?.title ?? `${workCode} ${canonical.title}`
      : `${displayWork} ${canonical.title}`,
    abbreviation: workCode === "JND"
      ? JND_SOURCE_BOOKS[canonical.bookNumber]?.abbreviation ?? `${workCode}-${canonical.abbreviation}`
      : `${workCode}-${canonical.abbreviation}`,
    chaptersOffset: canonical.chaptersOffset,
    chapterCount: canonical.chapterCount,
    sectionCount: 0,
    verseCount: 0,
  }));
}

function makeVerses(
  workCode: string,
  absoluteChapterNumber: number,
  numbers: readonly number[],
): readonly Verse[] {
  const location = absoluteChapterToBookChapter(absoluteChapterNumber);
  if (!location.valid) throw new Error(location.error);
  return numbers.map((verseNumber) => ({
    workCode,
    bookNumber: location.value.bookNumber,
    chapterNumber: location.value.chapterNumber,
    verseNumber,
    reference: {
      workCode,
      bookNumber: location.value.bookNumber,
      osisId: location.value.book.osisId,
      chapterNumber: location.value.chapterNumber,
      verseNumber,
    },
    text: `${workCode} ${location.value.book.title} ${location.value.chapterNumber}:${verseNumber} actual text`,
  }));
}

function versesFor(workCode: string, absoluteChapterNumber: number): readonly Verse[] {
  if ([998, 1000, 1001, 1010, 190, 189].includes(absoluteChapterNumber)) {
    const numbers = [1000, 1001].includes(absoluteChapterNumber)
      ? Array.from({ length: 16 }, (_, index) => index + 1)
      : absoluteChapterNumber === 190
        ? [1, 2]
        : [1, 2, 3];
    return makeVerses(workCode, absoluteChapterNumber, numbers);
  }
  return [];
}

interface SyntheticRepositoryOptions {
  readonly failStartup?: boolean;
  readonly works?: readonly BibleWork[];
  readonly missingChapters?: readonly number[];
  readonly beforeVerseRead?: (
    absoluteChapterNumber: number,
  ) => Promise<readonly Verse[]> | null;
}

class SyntheticBibleRepository implements BibleRepository {
  readonly resolutionRequests: VerseRequest[] = [];
  readonly verseReadCalls: string[] = [];
  readonly #options: SyntheticRepositoryOptions;

  constructor(options: SyntheticRepositoryOptions = {}) {
    this.#options = options;
  }

  async getWorks(): Promise<readonly BibleWork[]> {
    if (this.#options.failStartup) {
      throw new Error("synthetic startup failure");
    }
    return this.#options.works ?? WORKS;
  }

  async getWork(workCode: string): Promise<BibleWork | null> {
    return (this.#options.works ?? WORKS).find((work) => work.code === workCode) ?? null;
  }

  async getBooks(workCode: string): Promise<readonly Book[]> {
    if (!(await this.getWork(workCode))) return [];
    return makeBooks(workCode);
  }

  async getBook(workCode: string, bookNumber: number): Promise<Book | null> {
    return (await this.getBooks(workCode)).find((book) => book.bookNumber === bookNumber) ?? null;
  }

  async getChapter(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<Chapter | null> {
    if (!(await this.getWork(workCode))) return null;
    const absolute = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
    if (!absolute.valid || this.#options.missingChapters?.includes(absolute.value)) {
      return null;
    }
    const location = absoluteChapterToBookChapter(absolute.value);
    if (!location.valid) return null;
    return {
      workCode,
      bookNumber,
      chapterNumber,
      absoluteChapterNumber: absolute.value,
      reference: {
        workCode,
        bookNumber,
        osisId: location.value.book.osisId,
        chapterNumber,
      },
      sectionCount: 0,
      verseCount: versesFor(workCode, absolute.value).length,
    };
  }

  async getChapterByAbsoluteNumber(
    workCode: string,
    absoluteChapterNumber: number,
  ): Promise<Chapter | null> {
    const location = absoluteChapterToBookChapter(absoluteChapterNumber);
    if (!location.valid) return null;
    return this.getChapter(
      workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
    );
  }

  async getVerses(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
  ): Promise<readonly Verse[]> {
    this.verseReadCalls.push(`${workCode}-${bookNumber}-${chapterNumber}`);
    const absolute = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
    if (!absolute.valid) return [];
    const delayed = this.#options.beforeVerseRead?.(absolute.value);
    if (delayed) return delayed;
    if (this.#options.missingChapters?.includes(absolute.value)) return [];
    return versesFor(workCode, absolute.value);
  }

  async getVerse(
    workCode: string,
    bookNumber: number,
    chapterNumber: number,
    verseNumber: number,
  ): Promise<Verse | null> {
    return (
      (await this.getVerses(workCode, bookNumber, chapterNumber)).find(
        (verse) => verse.verseNumber === verseNumber,
      ) ?? null
    );
  }

  async resolveVerse(request: VerseRequest): Promise<VerseResolution> {
    this.resolutionRequests.push(request);
    if (!(await this.getWork(request.workCode))) {
      return { status: "work-unavailable", request };
    }
    const location = absoluteChapterToBookChapter(
      request.absoluteChapterNumber,
    );
    if (!location.valid || request.requestedVerseNumber < 1) {
      return {
        status: "invalid-request",
        request,
        reason: "Synthetic request is invalid.",
      };
    }
    const chapter = await this.getChapter(
      request.workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
    );
    if (!chapter) {
      return {
        status: "chapter-unavailable",
        request,
        requestedVerseNumber: request.requestedVerseNumber,
      };
    }
    const verse = await this.getVerse(
      request.workCode,
      location.value.bookNumber,
      location.value.chapterNumber,
      request.requestedVerseNumber,
    );
    if (!verse) {
      return {
        status: "verse-unavailable",
        request,
        chapter,
        requestedVerseNumber: request.requestedVerseNumber,
      };
    }
    return { status: "available", request, chapter, verse };
  }
}

const NO_HISTORY: HistoryPersistencePort = {
  load: async () => ({ status: "missing" }),
  save: async () => {},
};

const EMPTY_RESEARCH: ResearchPersistencePort = {
  load: async () => ({ status: "no-data" }),
  save: async () => ({ status: "saved" }),
};

class TestHistoryPersistence implements HistoryPersistencePort {
  readonly saved: HistoryTimelineState[] = [];

  constructor(
    private readonly loadResult: () => Promise<HistoryPersistenceLoadResult>,
    private readonly saveOperation: (
      timeline: HistoryTimelineState,
    ) => Promise<void> = async () => {},
  ) {}

  load(): Promise<HistoryPersistenceLoadResult> {
    return this.loadResult();
  }

  async save(timeline: HistoryTimelineState): Promise<void> {
    await this.saveOperation(timeline);
    this.saved.push(timeline);
  }
}

function historyDraft(
  id: string,
  leftAbsoluteChapterNumber: number,
  rightAbsoluteChapterNumber = leftAbsoluteChapterNumber,
): HistoryEntryDraft {
  return {
    id,
    left: {
      workCode: "TWO",
      absoluteChapterNumber: leftAbsoluteChapterNumber,
      requestedVerseRange: null,
    },
    right: {
      workCode: "TWO",
      absoluteChapterNumber: rightAbsoluteChapterNumber,
      requestedVerseRange: null,
    },
    baseSide: "left",
    candidate: { status: "none" },
    cause:
      id === "s0"
        ? { type: "initial" }
        : { type: "navigation", side: "left", source: "absolute-chapter" },
    createdAt: `2026-01-01T00:00:0${id.length}.000Z`,
  };
}

function pushHistory(
  timeline: ReturnType<typeof createHistoryTimeline>,
  draft: HistoryEntryDraft,
) {
  const result = timeline.push(draft);
  if (!result.valid) throw new Error(result.error);
  return result.timeline;
}

function renderApp(
  repository = new SyntheticBibleRepository(),
  historyPersistence: HistoryPersistencePort = NO_HISTORY,
  researchService = new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID()),
  fingerprintCapability?: PassageFingerprintCapability,
  bibleLibraryManagement?: BibleLibraryManagementCapability,
  customCandidateRouteStore?: CustomCandidateRouteStore,
  scriptureClipboard?: ScriptureClipboard,
  approvedAnalysisRuntimeStatus?: "LOADING" | "READY" | "FAILED",
  approvedAnalysisRegistry?: ComponentProps<typeof App>["approvedAnalysisRegistry"],
  scriptureSearchCapability?: ScriptureSearchCapability,
  scriptureSearchHistoryStore?: ScriptureSearchHistoryStore,
) {
  return render(
    <App
      repository={repository}
      historyPersistence={historyPersistence}
      researchService={researchService}
      fingerprintCapability={fingerprintCapability}
      bibleLibraryManagement={bibleLibraryManagement}
      customCandidateRouteStore={customCandidateRouteStore}
      scriptureClipboard={scriptureClipboard}
      approvedAnalysisRuntimeStatus={approvedAnalysisRuntimeStatus}
      approvedAnalysisRegistry={approvedAnalysisRegistry}
      scriptureSearchCapability={scriptureSearchCapability}
      scriptureSearchHistoryStore={scriptureSearchHistoryStore}
    />,
  );
}

function renderFormulaIndexApp(
  formulaIndexCapability: FormulaIndexCapability,
  historyPersistence: HistoryPersistencePort = NO_HISTORY,
) {
  return render(
    <App
      repository={new SyntheticBibleRepository()}
      historyPersistence={historyPersistence}
      researchService={new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID())}
      formulaIndexCapability={formulaIndexCapability}
    />,
  );
}

async function waitForInitialVerses() {
  await waitFor(() =>
    expect(
      screen.getAllByRole("button", {
        name: "Verse 1: ONE John 1:1 actual text",
      }),
    ).toHaveLength(2),
  );
}

function commitAbsoluteChapter(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

async function waitForHistoryEntries(count: number) {
  if (
    !screen.queryByRole("group", {
      name: "Comparison history entries",
    })
  ) {
    fireEvent.click(screen.getByRole("button", { name: "History" }));
  }
  await waitFor(() =>
    expect(
      within(
        screen.getByRole("group", {
          name: "Comparison history entries",
        }),
      ).getAllByRole("button", { name: /^History entry/ }),
    ).toHaveLength(count),
  );
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

function structuredAppModel(query: Parameters<PassageFingerprintCapability["getForPassage"]>[0]): PassageFingerprintReadModel {
  const model = passageFingerprintModel(query);
  return {
    ...model, fingerprints: model.fingerprints.map((fingerprint) => ({
      ...fingerprint, passage: { ...fingerprint.passage, endVerse: 3 },
      revisions: fingerprint.revisions.map((revision) => ({
        ...revision, steps: revision.steps.slice(0, 2).map((step, index) => ({
          ...step, sourceRange: `${query.passage.bookCode} ${query.passage.startChapter}:${index === 0 ? "1-2" : "3"}`,
        })),
      })),
    })),
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Theme Chain toggle", () => {
  it("keeps the legacy Reviewed panel mounted by default in development", async () => {
    const themeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(async () => null),
      loadChapter: vi.fn(async () => null),
      listNotes: vi.fn(async () => []),
    };
    render(
      <App
        repository={new SyntheticBibleRepository()}
        historyPersistence={NO_HISTORY}
        themeChainReader={themeChainReader}
      />,
    );

    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(await screen.findByRole("region", {
      name: "Reviewed Theme Chain workspace",
    })).toBeVisible();
    expect(screen.queryByRole("heading", {
      name: "Theme Chain research workspace",
    })).not.toBeInTheDocument();
  });

  it("uses the shared Reviewed presentation only for its explicit development preview route", async () => {
    const themeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(async () => null),
      loadChapter: vi.fn(async () => null),
      listNotes: vi.fn(async () => []),
    };
    render(
      <App
        repository={new SyntheticBibleRepository()}
        historyPersistence={NO_HISTORY}
        themeChainReader={themeChainReader}
        sharedThemeChainPresentationPreviewEnabled
      />,
    );

    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(await screen.findByRole("status")).toHaveAttribute("data-state", "empty");
    expect(screen.getByRole("heading", { name: "Theme Chain research workspace" })).toBeVisible();
    expect(screen.queryByRole("region", { name: "Reviewed Theme Chain workspace" }))
      .not.toBeInTheDocument();
    expect(themeChainReader.loadOverview).not.toHaveBeenCalled();
    expect(themeChainReader.loadChapter).not.toHaveBeenCalled();
  });

  it("ignores the preview flag in production and mounts only the production fallback", async () => {
    vi.stubEnv("DEV", false);
    render(
      <App
        repository={new SyntheticBibleRepository()}
        historyPersistence={NO_HISTORY}
        sharedThemeChainPresentationPreviewEnabled
      />,
    );

    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(await screen.findByRole("complementary", { name: "Theme Chain" })).toBeVisible();
    expect(screen.queryByRole("heading", {
      name: "Theme Chain research workspace",
    })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", {
      name: "Reviewed Theme Chain workspace",
    })).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "No approved Theme Chain analysis is available for this location.",
    );
  });

  it("does not expose raw initialization errors in the preview UI", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const themeChainReader = {
      listDatasets: vi.fn().mockRejectedValue(new Error(
        "C:\\Users\\example\\private\\reviewed.sqlite\nSELECT * FROM internal_table",
      )),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(),
    };
    render(
      <App
        repository={new SyntheticBibleRepository()}
        historyPersistence={NO_HISTORY}
        themeChainReader={themeChainReader}
        sharedThemeChainPresentationPreviewEnabled
      />,
    );

    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Reviewed Theme Chain data could not be loaded.");
    expect(alert).not.toHaveTextContent("C:\\Users");
    expect(alert).not.toHaveTextContent("reviewed.sqlite");
    expect(alert).not.toHaveTextContent("SELECT *");
    expect(alert).not.toHaveTextContent("internal_table");
    error.mockRestore();
  });

  it("renders Loading on the first commit after initialization Retry", async () => {
    const pendingDatasets =
      deferred<Awaited<ReturnType<ReviewedThemeChainReader["listDatasets"]>>>();
    const listDatasets = vi.fn<ReviewedThemeChainReader["listDatasets"]>()
      .mockRejectedValueOnce(new Error("initialization failure"))
      .mockReturnValueOnce(pendingDatasets.promise);
    const themeChainReader: ReviewedThemeChainReader = {
      listDatasets,
      loadOverview: vi.fn(async () => null),
      loadChapter: vi.fn(async () => null),
      listNotes: vi.fn(async () => []),
    };
    const commitStates: Array<string | null> = [];
    const onRender = () => {
      commitStates.push(
        document.querySelector("#theme-chain-sidebar [data-state]")?.getAttribute("data-state") ?? null,
      );
    };
    render(
      <Profiler id="theme-chain-app" onRender={onRender}>
        <App
          repository={new SyntheticBibleRepository()}
          historyPersistence={NO_HISTORY}
          themeChainReader={themeChainReader}
          sharedThemeChainPresentationPreviewEnabled
        />
      </Profiler>,
    );

    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(await screen.findByRole("alert")).toHaveAttribute("data-state", "error");
    commitStates.length = 0;

    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    expect(commitStates[0]).toBe("loading");
    expect(document.querySelector("#theme-chain-sidebar [data-state='error']")).toBeNull();
    expect(document.querySelector("#theme-chain-sidebar [data-state='loading']")).not.toBeNull();
    expect(listDatasets).toHaveBeenCalledTimes(2);
  });

  it("keeps preview navigation and Step selection isolated from History and Research writes", async () => {
    const dataset = {
      datasetId: "dataset:app-preview",
      datasetCode: "APP_PREVIEW",
      title: "App preview",
      currentRevision: {
        revisionId: "revision:app-preview",
        revisionNumber: 1,
        publicationStatus: "PUBLISHED" as const,
        sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
        sourceFileName: "reviewed.xlsx",
        sourceFileHash: "a".repeat(64),
        sourceProvider: "Reviewed",
        importerVersion: "1",
        contentHash: "b".repeat(64),
        parentRevisionId: null,
        supersedesRevisionId: null,
      },
    };
    const chapter = {
      chapterThemeId: "chapter:app-preview",
      sequenceNo: 1,
      themeName: "App preview theme",
      themeShortLabel: "Preview theme",
      commonQuestion: "Question",
      compactQuestion: null,
      boundaryCounterevidence: null,
      researchStatus: "CANDIDATE" as const,
      researchConfidence: "UNCLASSIFIED" as const,
      memberContent: [{
        memberId: "member:app-preview",
        chapterMemberId: "chapter-member:app-preview",
        chapterNumber: 1,
        summary: "Preview member",
        actionChain: null,
      }],
    };
    const overview: ReviewedThemeChainOverview = {
      dataset,
      members: [{
        memberId: "member:app-preview",
        memberKey: "APP_PREVIEW",
        workCode: "TWO",
        bookCode: "John",
        bookLabel: "John",
        startChapter: 1,
        endChapter: 3,
        canonicalOrder: 1,
      }],
      chapters: [chapter],
      transitions: [],
    };
    const detail: ReviewedChapterThemeDetail = {
      ...chapter,
      displayOrder: 1,
      sourceSheet: "Preview",
      sourceRow: 1,
      steps: [{
        themeStepId: "step:app-preview",
        rowType: "STEP",
        sourceRowType: "STEP",
        stepNo: 1,
        focus: "App preview step",
        correspondence: null,
        strengthCode: null,
        strengthLabel: null,
        evidenceStrength: "UNCLASSIFIED",
        supportAssessment: "UNCLASSIFIED",
        anomaly: null,
        interpretation: null,
        displayOrder: 1,
        memberContent: [{
          stepMemberId: "step-member:app-preview",
          memberId: "member:app-preview",
          sourceReference: "Authored citation text",
          observation: null,
          referenceKind: "MULTI_RANGE",
          anchors: [{
            anchorId: "available-reference",
            anchorOrder: 1,
            workCode: "TWO",
            bookCode: "John",
            startChapter: 3,
            endChapter: 3,
            startVerse: 1,
            endVerse: 2,
            sourceReference: "Authored citation text",
          }, {
            anchorId: "unavailable-reference",
            anchorOrder: 2,
            workCode: "MISSING",
            bookCode: "Matt",
            startChapter: 1,
            endChapter: 1,
            startVerse: 2,
            endVerse: 3,
            sourceReference: "Another authored citation",
          }],
        }],
      }],
      notes: [],
      incomingTransitions: [],
      outgoingTransitions: [],
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => overview),
      loadChapter: vi.fn(async () => detail),
      listNotes: vi.fn(async () => []),
    };
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    const researchPersistence = { ...EMPTY_RESEARCH, save: vi.fn(EMPTY_RESEARCH.save) };
    const researchService = new ResearchService(researchPersistence, () => crypto.randomUUID());

    render(
      <App
        repository={new SyntheticBibleRepository()}
        historyPersistence={history}
        researchService={researchService}
        themeChainReader={reader}
        sharedThemeChainPresentationPreviewEnabled
      />,
    );
    await waitForInitialVerses();
    await waitFor(() => expect(history.save).toHaveBeenCalled());
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    const navigation = await screen.findByRole("button", { name: /1\. App preview theme/ });
    const historyWritesBeforeSelection = history.save.mock.calls.length;
    fireEvent.click(navigation);
    const step = screen.getByRole("button", { name: /Step 1\. App preview step/ });
    fireEvent.click(step);

    expect(step).toHaveAttribute("aria-current", "true");
    expect(history.save).toHaveBeenCalledTimes(historyWritesBeforeSelection);
    expect(researchPersistence.save).not.toHaveBeenCalled();

    const readerCallsBeforeOpen = reader.loadChapter.mock.calls.length;
    const left = within(screen.getByLabelText("left Scripture passage"));
    const right = within(screen.getByLabelText("right Scripture passage"));
    expect(left.queryByText(/Requested verses/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", {
      name: "Open 43.3:1-2 in right Scripture pane",
    }));

    expect(await screen.findByText("Sent 43.3:1-2 to the right Scripture pane."))
      .toHaveAttribute("role", "status");
    expect(await right.findByText("Requested verses 1–2")).toBeVisible();
    expect(right.getByRole("button", { name: /^Verse 1: TWO .*actual text/ })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(left.queryByText(/Requested verses/)).not.toBeInTheDocument();
    await waitFor(() => expect(history.save).toHaveBeenCalledTimes(historyWritesBeforeSelection + 1));
    expect(history.save.mock.calls.at(-1)?.[0].current()).toMatchObject({
      left: { workCode: "ONE", absoluteChapterNumber: 998, requestedVerseRange: null },
      right: {
        workCode: "TWO",
        absoluteChapterNumber: 1000,
        requestedVerseRange: { verseStart: 1, verseEnd: 2 },
      },
    });
    expect(reader.loadChapter).toHaveBeenCalledTimes(readerCallsBeforeOpen);
    expect(screen.getByRole("heading", { name: "Theme Chain research workspace" })).toBeVisible();
    expect(step).toHaveAttribute("aria-current", "true");

    fireEvent.click(screen.getByRole("button", {
      name: "Open 40.1:2-3 in left Scripture pane",
    }));
    expect(screen.getByText("Sent 40.1:2-3 to the left Scripture pane.")).toHaveAttribute(
      "role",
      "status",
    );
    expect(await left.findByText("This Work is unavailable.")).toBeVisible();
    await waitFor(() => expect(history.save).toHaveBeenCalledTimes(historyWritesBeforeSelection + 2));
    expect(history.save.mock.calls.at(-1)?.[0].current()).toMatchObject({
      left: {
        workCode: "MISSING",
        absoluteChapterNumber: 930,
        requestedVerseRange: { verseStart: 2, verseEnd: 3 },
      },
      right: {
        workCode: "TWO",
        absoluteChapterNumber: 1000,
        requestedVerseRange: { verseStart: 1, verseEnd: 2 },
      },
    });
    expect(right.getByText("Requested verses 1–2")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Theme Chain research workspace" })).toBeVisible();
    expect(step).toHaveAttribute("aria-current", "true");
    expect(researchPersistence.save).not.toHaveBeenCalled();
  });

  it.each(["CUVS", "KJV"] as const)("keeps %s Fingerprint analysis without mounting an empty Step research card", async (code) => {
    renderApp(
      new SyntheticBibleRepository({ works: [{ ...WORKS[0]!, code }] }),
      NO_HISTORY,
      undefined,
      { getForPassage: async (query) => structuredAppModel(query) },
      undefined,
      undefined,
      undefined,
      "READY",
      createApprovedAnalysisPackageRegistry([]),
    );
    const marker = await screen.findByRole("button", { name: "Focus Step 1 in left Fingerprint analysis" }, { timeout: 3000 });
    expect(screen.queryByRole("region", { name: /Step \d+ research details/ })).not.toBeInTheDocument();
    fireEvent.click(marker);
    const analysis = screen.getByRole("region", { name: "left Fingerprint analysis panel" });
    expect(within(analysis).getByText("Source range: John 1:1-2")).toBeVisible();
    expect(marker).toHaveAttribute("aria-current", "step");
    expect(screen.queryByRole("region", { name: /Step \d+ research details/, hidden: true })).not.toBeInTheDocument();
  });

  it("reports a reviewed Theme Chain initialization failure on the selected Step", async () => {
    const themeChainReader = {
      listDatasets: vi.fn().mockRejectedValue(new Error("Cannot open reviewed asset")),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(),
    };
    render(
      <App
        repository={new SyntheticBibleRepository()}
        historyPersistence={NO_HISTORY}
        fingerprintCapability={{ getForPassage: async (query) => structuredAppModel(query) }}
        themeChainReader={themeChainReader}
      />,
    );
    const marker = await screen.findByRole("button", { name: "Focus Step 1 in left Fingerprint analysis" }, { timeout: 3000 });
    fireEvent.click(marker);
    const card = await screen.findByRole("region", { name: "left Step 1 research details" });
    expect(within(card).getByRole("alert")).toHaveTextContent("Approved Theme Chain analysis could not be loaded.");
    expect(screen.getByRole("region", { name: "left Fingerprint analysis panel" })).toBeVisible();
    expect(themeChainReader.loadChapter).not.toHaveBeenCalled();
  });

  it("discards a pending Theme Chain result when the Step card is closed", async () => {
    const dataset = {
      datasetId: "test-dataset", datasetCode: "TEST", title: "Test",
      currentRevision: {
        revisionId: "test-revision", revisionNumber: 1, publicationStatus: "PUBLISHED",
        sourceLockStatus: "FROZEN_FOR_DEVELOPMENT", sourceFileName: "test.xlsx", sourceProvider: "Test",
        sourceFileHash: "source", importerVersion: "1", contentHash: "content",
        parentRevisionId: null, supersedesRevisionId: null,
      },
    } as const;
    const chapter = {
      chapterThemeId: "chapter-1", sequenceNo: 1, themeName: "Test theme", themeShortLabel: "Theme",
      commonQuestion: "Question", compactQuestion: null, boundaryCounterevidence: null,
      researchStatus: "FROZEN", displayOrder: 1, sourceSheet: "Sheet", sourceRow: 1,
      memberContent: [{ memberId: "john", chapterMemberId: "john-1", chapterNumber: 1, summary: "", actionChain: null }],
    } as const;
    const late = deferred<null>();
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>()
      .mockReturnValueOnce(late.promise)
      .mockResolvedValue({
        ...chapter, notes: [], incomingTransitions: [], outgoingTransitions: [],
        steps: [{
          themeStepId: "reviewed-step", rowType: "STEP", sourceRowType: "Step", stepNo: 1,
          focus: "Reviewed focus", correspondence: null, strengthCode: null, strengthLabel: null,
          anomaly: null, interpretation: null, displayOrder: 1,
          memberContent: [{
            stepMemberId: "john-step", memberId: "john", sourceReference: "John 1:1-2",
            observation: null, referenceKind: "VERSE_RANGE",
            anchors: [{
              anchorId: "john-anchor", anchorOrder: 1, workCode: "ONE", bookCode: "John",
              startChapter: 1, endChapter: 1, startVerse: 1, endVerse: 2, sourceReference: "John 1:1-2",
            }],
          }],
        }],
      });
    const reader: ReviewedThemeChainReader = {
      listDatasets: async () => [dataset],
      loadOverview: async () => ({
        dataset, chapters: [chapter], transitions: [],
        members: [{ memberId: "john", memberKey: "JOHN", workCode: "ONE", bookCode: "John",
          bookLabel: "John", startChapter: 1, endChapter: 1, canonicalOrder: 1 }],
      }),
      loadChapter,
      listNotes: async () => [],
    };
    render(
      <App
        repository={new SyntheticBibleRepository()}
        historyPersistence={NO_HISTORY}
        fingerprintCapability={{ getForPassage: async (query) => structuredAppModel(query) }}
        themeChainReader={reader}
      />,
    );
    const marker = await screen.findByRole("button", { name: "Focus Step 1 in left Fingerprint analysis" }, { timeout: 3000 });
    expect(loadChapter).not.toHaveBeenCalled();
    fireEvent.click(marker);
    await waitFor(() => expect(loadChapter).toHaveBeenCalledTimes(1));
    fireEvent.click(marker);
    await act(async () => { late.resolve(null); });
    expect(screen.queryByRole("region", { name: "left Step 1 research details" })).not.toBeInTheDocument();

    fireEvent.click(marker);
    const card = await screen.findByRole("region", { name: "left Step 1 research details" });
    expect(card).toHaveTextContent("Reviewed focus");
    expect(loadChapter).toHaveBeenCalledTimes(2);
  });

  it("starts closed and closes the unavailable Theme Chain without affecting pane presentation controls", async () => {
    renderApp();
    await waitForInitialVerses();

    const toggle = screen.getByRole("button", { name: "Theme Chain" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("region", { name: "Theme Chain" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Reviewed Theme Chain workspace" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Candidate chapter panel" })).toBeInTheDocument();

    expect(screen.queryByRole("region", { name: "当前比较" })).not.toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1, name: "经文双栏比较" })).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent("No approved Theme Chain analysis is available for this location.");
    expect(screen.queryByRole("region", { name: "Candidate chapter panel" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Structure")).toBeChecked();
    expect(screen.getByLabelText("Fingerprint analysis")).not.toBeChecked();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByText("No approved Theme Chain analysis is available for this location.")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Candidate chapter panel" })).toBeInTheDocument();
  });

  it("distinguishes sidebar loading and actual package failure", async () => {
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID()),
      undefined,
      undefined,
      undefined,
      undefined,
      "LOADING",
      createApprovedAnalysisPackageRegistry([]),
    );
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading approved Theme Chain analysis...");

    cleanup();
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID()),
      undefined,
      undefined,
      undefined,
      undefined,
      "FAILED",
      createApprovedAnalysisPackageRegistry([]),
    );
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(screen.getByRole("status")).toHaveTextContent("Approved Theme Chain analysis could not be loaded.");
  });

  it("connects real Ruth runtime loading and failure state without blocking Scripture", async () => {
    const bundled = (name: string) => readFileSync(`assets/l2-l3-pilot/ruth-1-4/${name}`, "utf8");
    const runtime = createBrowserRuthL2L3PilotRuntime({
      l2Manifest: bundled("l2-approval-manifest.json"),
      l2Artifact: bundled("ruth-1.l2.json") + " ",
      l3Manifest: bundled("l3-approval-manifest.json"),
      l3Package: bundled("ruth-1-4.l3.json"),
    });
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID()),
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      runtime.registry,
    );
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(screen.getByRole("status")).toHaveTextContent("Loading approved Theme Chain analysis...");

    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    });
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Approved Theme Chain analysis could not be loaded."),
    );
    await waitForInitialVerses();
    expect(screen.getAllByRole("heading", { level: 2, name: "ONE — Work One John 1" })).toHaveLength(2);
  });

  it("reacts to an App package publication while runtime status remains READY", async () => {
    const bundled = (name: string) => readFileSync(`assets/l2-l3-pilot/ruth-1-4/${name}`, "utf8");
    const runtime = createBrowserRuthL2L3PilotRuntime({
      l2Manifest: bundled("l2-approval-manifest.json"),
      l2Artifact: bundled("ruth-1.l2.json"),
      l3Manifest: bundled("l3-approval-manifest.json"),
      l3Package: bundled("ruth-1-4.l3.json"),
    });
    await runtime.capability.l2.readStep({
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1,
    });
    const ruthPackage = runtime.registry.findPackage({
      sourceWorkCode: "CUVS", osisBookCode: "Ruth",
    });
    expect(ruthPackage).not.toBeNull();

    const registry = createApprovedAnalysisPackageRegistry([], {
      getStatus: () => "READY",
      subscribe: () => () => undefined,
    });
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID()),
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      registry,
    );
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Theme Chain" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "No approved Theme Chain analysis is available for this location.",
    );

    registry.replacePackages([ruthPackage!]);

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent(
        "No approved Theme Chain package is applicable to the current selection.",
      ),
    );
    expect(registry.getRuntimeStatus()).toBe("READY");
  });
});

describe("Bible library management integration", () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
    HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };
  });
  function manager(initial: readonly BibleWork[] = WORKS) {
    let installed = initial;
    const inspect = vi.fn(async () => ({ status: "healthy" as const, works: installed }));
    const reopenRuntime = vi.fn(async () => new SyntheticBibleRepository({ works: installed }));
    const management: BibleLibraryManagementCapability = {
      mutationAvailable: true,
      inspect,
      verify: inspect,
      refresh: inspect,
      selectLocalPackage: async () => ({ token: "package-token", label: "Local package" }),
      installLocalPackage: async () => {
        installed = WORKS;
        return { code: "INSTALLED" };
      },
      removeWork: async (code) => {
        installed = installed.filter((work) => work.code !== code);
        return { code: "REMOVED" };
      },
      reopenRuntime,
    };
    return { management, reopenRuntime };
  }

  it("opens/closes without History or Research writes and leaves pane selection intact", async () => {
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    const researchPersistence = { ...EMPTY_RESEARCH, save: vi.fn(EMPTY_RESEARCH.save) };
    const { management } = manager();
    renderApp(new SyntheticBibleRepository(), history,
      new ResearchService(researchPersistence, () => crypto.randomUUID()),
      undefined, management);
    await waitForInitialVerses();
    await waitFor(() => expect(history.save).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("button", { name: "Manage Bible Versions" }));
    expect(await screen.findByText("Library status: healthy")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close version manager" }));
    expect(history.save).toHaveBeenCalledOnce();
    expect(researchPersistence.save).not.toHaveBeenCalled();
    expect(screen.getByRole("combobox", { name: "left Work" })).toHaveValue("ONE");
    expect(screen.getByRole("combobox", { name: "right Work" })).toHaveValue("ONE");
  });

  it("installs without selecting the new Work or writing History", async () => {
    const { management, reopenRuntime } = manager(WORKS.slice(0, 1));
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    renderApp(new SyntheticBibleRepository({ works: WORKS.slice(0, 1) }),
      history, undefined, undefined, management);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "Manage Bible Versions" }));
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Install local package" }));
    await waitFor(() => expect(reopenRuntime).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByRole("combobox", { name: "right Work" })).toHaveValue("ONE"));
    expect(screen.getByRole("combobox", { name: "left Work" })).toHaveValue("ONE");
    expect(history.save).toHaveBeenCalledOnce();
  });

  it("removes an unused Work without changing either pane or creating History", async () => {
    const { management } = manager();
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    renderApp(new SyntheticBibleRepository(), history, undefined, undefined, management);
    await waitForInitialVerses();
    await waitFor(() => expect(history.save).toHaveBeenCalledOnce());
    fireEvent.click(screen.getByRole("button", { name: "Manage Bible Versions" }));
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Remove TWO" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm remove" }));
    await waitFor(() => expect(screen.getByText("Bible version removed from the installed library.")).toBeInTheDocument());
    expect(screen.getByRole("combobox", { name: "left Work" })).toHaveValue("ONE");
    expect(screen.getByRole("combobox", { name: "right Work" })).toHaveValue("ONE");
    expect(history.save).toHaveBeenCalledOnce();
  });

  it("removes a selected Work with fresh-runtime fallback, unchanged historical entry, and no Verse clamp", async () => {
    const { management, reopenRuntime } = manager();
    const history = new TestHistoryPersistence(async () => ({ status: "missing" }));
    renderApp(new SyntheticBibleRepository(), history, undefined, undefined, management);
    await waitForInitialVerses();
    fireEvent.change(screen.getByRole("combobox", { name: "left Work" }), { target: { value: "TWO" } });
    await waitFor(() => expect(screen.getByRole("combobox", { name: "left Work" })).toHaveValue("TWO"));
    fireEvent.click(await screen.findByRole("button", { name: /^Verse 3: TWO John 1:3 actual text/ }));
    commitAbsoluteChapter(screen.getByRole("textbox", { name: "left Absolute chapter" }), "190");
    await waitFor(() => expect(screen.getByRole("textbox", { name: "left Absolute chapter" })).toHaveValue("190"));
    await screen.findByText("Verse 3 is unavailable in this Chapter.");
    await waitFor(() => expect(history.saved.length).toBeGreaterThanOrEqual(3));
    const before = history.saved.at(-1)!.entries.map((entry) => entry.left.workCode);
    fireEvent.click(screen.getByRole("button", { name: "Manage Bible Versions" }));
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Remove TWO" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm remove" }));
    await waitFor(() => expect(reopenRuntime).toHaveBeenCalledOnce());
    await waitFor(() => expect(screen.getByRole("combobox", { name: "left Work" })).toHaveValue("ONE"));
    expect(screen.getByRole("combobox", { name: "right Work" })).toHaveValue("ONE");
    expect(screen.getByRole("textbox", { name: "left Absolute chapter" })).toHaveValue("190");
    expect(screen.getByText("Verse 3 is unavailable in this Chapter.")).toBeInTheDocument();
    await waitFor(() => expect(history.saved.at(-1)?.entries.at(-1)?.left.workCode).toBe("ONE"));
    expect(history.saved.at(-1)!.entries.length).toBeGreaterThan(before.length);
    expect(history.saved.at(-1)!.entries.slice(0, before.length).map((entry) => entry.left.workCode)).toEqual(before);
    fireEvent.click(screen.getByRole("button", { name: "Close version manager" }));
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    const oldEntry = within(screen.getByRole("group", { name: "Comparison history entries" }))
      .getAllByRole("button", { name: /^History entry/ })
      .find((button) => button.textContent?.includes("TWO 190"));
    expect(oldEntry).toBeDefined();
    fireEvent.click(oldEntry!);
    await waitFor(() => expect(within(screen.getByLabelText("left Scripture passage"))
      .getByText("This Work is unavailable.")).toBeInTheDocument());
  });

  it.each(["right", "both"] as const)(
    "falls back only the affected panes when removing a Work selected in %s", async (selection) => {
      const { management } = manager();
      renderApp(new SyntheticBibleRepository(), NO_HISTORY, undefined, undefined, management);
      await waitForInitialVerses();
      if (selection === "both") {
        fireEvent.change(screen.getByRole("combobox", { name: "left Work" }), { target: { value: "TWO" } });
      }
      fireEvent.change(screen.getByRole("combobox", { name: "right Work" }), { target: { value: "TWO" } });
      await waitFor(() => expect(screen.getByRole("combobox", { name: "right Work" })).toHaveValue("TWO"));
      fireEvent.click(screen.getByRole("button", { name: "Manage Bible Versions" }));
      await screen.findByText("Library status: healthy");
      fireEvent.click(screen.getByRole("button", { name: "Remove TWO" }));
      fireEvent.click(screen.getByRole("button", { name: "Confirm remove" }));
      await waitFor(() => expect(screen.getByRole("combobox", { name: "right Work" })).toHaveValue("ONE"));
      expect(screen.getByRole("combobox", { name: "left Work" })).toHaveValue("ONE");
    },
  );

  it("rejects a late read from the disposed runtime after removal refresh", async () => {
    const lateRead = deferred<readonly Verse[]>();
    let hold = false;
    const old = new SyntheticBibleRepository({
      beforeVerseRead: (chapter) => hold && chapter === 190 ? lateRead.promise : null,
    });
    const { management } = manager();
    renderApp(old, NO_HISTORY, undefined, undefined, management);
    await waitForInitialVerses();
    hold = true;
    commitAbsoluteChapter(screen.getByRole("textbox", { name: "left Absolute chapter" }), "190");
    await waitFor(() => expect(screen.getByRole("textbox", { name: "left Absolute chapter" })).toHaveValue("190"));
    fireEvent.click(screen.getByRole("button", { name: "Manage Bible Versions" }));
    await screen.findByText("Library status: healthy");
    fireEvent.click(screen.getByRole("button", { name: "Remove TWO" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm remove" }));
    await waitFor(() => expect(screen.getByRole("button", { name: /^Verse 1: ONE Joshua 3:1 actual text/ })).toBeInTheDocument());
    lateRead.resolve(makeVerses("ONE", 190, [99]));
    await waitFor(() => expect(screen.queryByRole("button", { name: /Verse 99:/ })).not.toBeInTheDocument());
  });
});

describe("per-physical-pane Passage Fingerprint integration", () => {
  it("places independent preview controls under each pane's copy action without writing History or Research", async () => {
    const repository = new SyntheticBibleRepository();
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    const researchPersistence = { ...EMPTY_RESEARCH, save: vi.fn(EMPTY_RESEARCH.save) };
    const researchService = new ResearchService(researchPersistence, () => crypto.randomUUID());
    const preview = loadAbFingerprintOverlayPreview(true, "?fingerprintOverlay=ab");
    if (!preview) throw new Error("Expected the development preview fixture.");

    render(
      <App
        repository={repository}
        historyPersistence={history}
        researchService={researchService}
        fingerprintOverlayPreview={preview}
      />,
    );
    await waitForInitialVerses();
    await waitFor(() => expect(history.save).toHaveBeenCalledTimes(1));

    const readCount = repository.verseReadCalls.length;
    const historyWriteCount = history.save.mock.calls.length;
    const leftPane = screen.getByLabelText("left Scripture passage").closest(".pane")!;
    const rightPane = screen.getByLabelText("right Scripture passage").closest(".pane")!;

    for (const [pane, side] of [[leftPane, "left"], [rightPane, "right"]] as const) {
      const actions = within(pane).getByLabelText(`${side} passage actions`);
      const copyButton = within(actions).getByRole("button", { name: /^复制 ONE .*全章$/ });
      const controls = within(actions).getByRole("group", { name: "结构" });
      const firstRadio = within(controls).getByRole("radio", { name: `${side} overlay SUBTLE` });
      expect(within(pane).getAllByRole("radio")).toHaveLength(3);
      expect(copyButton.compareDocumentPosition(firstRadio) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
      expect(controls.compareDocumentPosition(within(pane).getByRole("group", {
        name: `${side} chapter locator`,
      })) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    }

    fireEvent.click(within(leftPane).getByRole("radio", { name: "left overlay OFF" }));
    expect(within(leftPane).getByRole("radio", { name: "left overlay OFF" })).toBeChecked();
    expect(within(rightPane).getByRole("radio", { name: "right overlay SUBTLE" })).toBeChecked();
    expect(repository.verseReadCalls).toHaveLength(readCount);
    expect(history.save).toHaveBeenCalledTimes(historyWriteCount);
    expect(researchPersistence.save).not.toHaveBeenCalled();
  });

  it("keeps Scripture read errors visible when preview guidance is collapsed", async () => {
    const repository = new SyntheticBibleRepository();
    vi.spyOn(repository, "getVerses").mockRejectedValue(new Error("synthetic Scripture read failure"));
    const preview = loadAbFingerprintOverlayPreview(true, "?fingerprintOverlay=ab");
    if (!preview) throw new Error("Expected the development preview fixture.");

    render(<App
      repository={repository}
      historyPersistence={NO_HISTORY}
      researchService={new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID())}
      fingerprintOverlayPreview={preview}
    />);
    const alerts = await screen.findAllByText("Scripture read failed: synthetic Scripture read failure");
    expect(alerts).toHaveLength(2);
    for (const alert of alerts) {
      expect(alert).toHaveAttribute("role", "alert");
      expect(alert).toBeVisible();
      expect(alert.closest("details")).toBeNull();
    }
  });

  it("groups versions and layout separately from the shared chapter display controls", async () => {
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    const researchPersistence = { ...EMPTY_RESEARCH, save: vi.fn(EMPTY_RESEARCH.save) };
    renderApp(new SyntheticBibleRepository(), history,
      new ResearchService(researchPersistence, () => crypto.randomUUID()),
      { getForPassage: async (query) => structuredAppModel(query) });
    await waitForInitialVerses();
    const toolbar = within(screen.getByRole("group", { name: "版本" }));
    const comparisonActions = within(screen.getByRole("region", { name: "比较操作" }));
    const sharedDisplay = within(screen.getByRole("group", { name: "章节显示" }));
    expect(screen.queryByRole("group", { name: /^(显示|经文导航与布局)$/ })).not.toBeInTheDocument();
    const candidatePanel = screen.getByRole("region", { name: "Candidate chapter panel" });
    for (const side of ["left", "right"]) {
      expect(toolbar.getByRole("combobox", { name: `${side} Work` })).toBeInTheDocument();
      const locator = within(screen.getByRole("group", { name: `${side} chapter locator` }));
      expect(locator.getByRole("combobox", { name: `${side} Book` })).toBeInTheDocument();
      expect(locator.getByRole("combobox", { name: `${side} Chapter` })).toBeInTheDocument();
      expect(locator.getByRole("textbox", { name: `${side} Absolute chapter` })).toBeInTheDocument();
    }
    expect(sharedDisplay.getByRole("checkbox", { name: "Structure" })).toBeChecked();
    expect(sharedDisplay.getByRole("checkbox", { name: "Fingerprint analysis" })).not.toBeChecked();
    expect(toolbar.queryByRole("button", { name: "left comparison base" })).not.toBeInTheDocument();
    expect(toolbar.queryByRole("button", { name: "History" })).not.toBeInTheDocument();
    expect(comparisonActions.getByRole("button", { name: "left comparison base" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(comparisonActions.getByRole("button", { name: "Back in comparison history" })).toBeDisabled();
    expect(comparisonActions.getByRole("button", { name: "Forward in comparison history" })).toBeDisabled();
    expect(comparisonActions.getByRole("button", { name: "History" })).toBeInTheDocument();
    expect(comparisonActions.getByRole("button", { name: "交换" })).toBeInTheDocument();
    expect(comparisonActions.getByRole("button", { name: "Theme Chain" })).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.queryByRole("region", { name: "当前比较" })).not.toBeInTheDocument();
    expect(within(candidatePanel).queryByRole("button", { name: /comparison base/ })).not.toBeInTheDocument();
    const actionBar = screen.getByRole("region", { name: "比较操作" });
    const leftPane = document.getElementById("left-scripture-pane");
    expect(leftPane).not.toBeNull();
    expect(candidatePanel.compareDocumentPosition(actionBar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(actionBar.compareDocumentPosition(sharedDisplay.getByRole("checkbox", { name: "Structure" }))
      & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(sharedDisplay.getByRole("checkbox", { name: "Structure" })
      .compareDocumentPosition(comparisonActions.getByRole("button", { name: "Theme Chain" }))
      & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(actionBar.compareDocumentPosition(leftPane!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelectorAll("[id]").length)
      .toBe(new Set([...document.querySelectorAll("[id]")].map((element) => element.id)).size);
    await waitFor(() => expect(history.save).toHaveBeenCalledTimes(1));
    const saves = history.save.mock.calls.length;
    fireEvent.click(screen.getByRole("checkbox", { name: "Structure" }));
    expect(screen.getByRole("checkbox", { name: "Structure" })).not.toBeChecked();
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    expect(screen.getByRole("checkbox", { name: "Structure" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Fingerprint analysis" })).toBeChecked();
    expect(screen.getByRole("region", { name: "left Fingerprint analysis panel" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "right Fingerprint analysis panel" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Structure" }));
    expect(screen.getByRole("checkbox", { name: "Fingerprint analysis" })).not.toBeChecked();
    expect(screen.queryByRole("region", { name: "left Fingerprint analysis panel" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "right Fingerprint analysis panel" })).not.toBeInTheDocument();
    expect(history.save).toHaveBeenCalledTimes(saves);
    expect(researchPersistence.save).not.toHaveBeenCalled();
  });

  it("renders Scripture before default Structure reads settle and opens a marker's exact detail without another read", async () => {
    const pending = deferred<PassageFingerprintReadModel>();
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>(() => pending.promise);
    renderApp(new SyntheticBibleRepository(), NO_HISTORY, undefined, { getForPassage });
    await waitForInitialVerses();
    const scripture = screen.getByLabelText("left Scripture passage");
    expect(scripture.querySelector("[data-structure-step]")).toBeNull();
    expect(screen.queryByText("Loading Fingerprint analysis…")).not.toBeInTheDocument();
    expect(getForPassage).toHaveBeenCalledTimes(2);
    pending.resolve(structuredAppModel(getForPassage.mock.calls[0]![0]));
    const marker = await screen.findByRole("button", { name: "Focus Step 2 in left Fingerprint analysis" });
    expect(scripture.querySelectorAll("[data-structure-step]")).toHaveLength(3);
    expect(document.querySelector(".structure-active")).toBeNull();
    expect(document.querySelector(".structure-focused")).toBeNull();
    expect(screen.queryByRole("region", { name: "left Fingerprint analysis panel" })).not.toBeInTheDocument();
    const verses = [...scripture.querySelectorAll("[data-verse-number]")];
    fireEvent.click(marker);
    const panel = screen.getByRole("region", { name: "left Fingerprint analysis panel" });
    const selected = panel.querySelectorAll<HTMLDetailsElement>(".passage-fingerprint-step")[1]!;
    expect(selected.open).toBe(true);
    expect(selected.querySelector("summary")).toHaveAttribute("aria-current", "step");
    expect(verses.every((verse) => verse.getAttribute("aria-pressed") === "false")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "Close left Fingerprint analysis" }));
    expect(scripture.querySelectorAll("[data-structure-step]")).toHaveLength(3);
    expect(scripture.querySelector(".structure-active")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Fingerprint analysis" })).not.toBeChecked();
    expect(screen.queryByRole("region", { name: "right Fingerprint analysis panel" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    expect(screen.getByRole("region", { name: "right Fingerprint analysis panel" })).toBeInTheDocument();
    expect(panel).not.toBeInTheDocument();
    expect(scripture.querySelector(".structure-active")).toBeNull();
    expect(getForPassage).toHaveBeenCalledTimes(2);
  });

  it("retains the shared ON/OFF preference across uncovered navigation, Swap and History replay", async () => {
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>(async (query) =>
      query.passage.startChapter === 1 ? { ...query, fingerprints: [] } : structuredAppModel(query));
    renderApp(new SyntheticBibleRepository(), NO_HISTORY, undefined, { getForPassage });
    await waitForInitialVerses();
    const scripture = (side: "left" | "right") => screen.getByLabelText(`${side} Scripture passage`);
    const toggle = screen.getByRole("checkbox", { name: "Structure" });
    expect(toggle).toBeChecked();
    expect(scripture("left").querySelector("[data-structure-step]")).toBeNull();
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await waitFor(() => expect(scripture("left").querySelectorAll("[data-structure-step]")).toHaveLength(3));
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1001");
    await waitFor(() => expect(scripture("right").querySelectorAll("[data-structure-step]")).toHaveLength(3));
    fireEvent.click(toggle);
    expect(scripture("left").querySelector("[data-structure-step]")).toBeNull();
    expect(scripture("right").querySelector("[data-structure-step]")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "交换" }));
    await waitFor(() => expect(screen.getByLabelText("left Chapter")).toHaveValue("4"));
    expect(toggle).not.toBeChecked();
    expect(scripture("left").querySelector("[data-structure-step]")).toBeNull();
    expect(scripture("right").querySelector("[data-structure-step]")).toBeNull();
    fireEvent.click(toggle);
    await waitFor(() => expect(scripture("left").querySelectorAll("[data-structure-step]")).toHaveLength(3));
    await waitFor(() => expect(scripture("right").querySelectorAll("[data-structure-step]")).toHaveLength(3));
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "998");
    await waitFor(() => expect(screen.getByLabelText("left Chapter")).toHaveValue("1"));
    expect(scripture("left").querySelector("[data-structure-step]")).toBeNull();
    expect(toggle).toBeChecked();
    await waitFor(() => expect(screen.getByRole("button", { name: "Back in comparison history" })).toBeEnabled());
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() => expect(scripture("left").querySelectorAll("[data-structure-step]")).toHaveLength(3));
    expect(toggle).toBeChecked();
    expect(scripture("right").querySelectorAll("[data-structure-step]")).toHaveLength(3);
  });

  it("synchronizes independent structural ranges and keyboard markers without Verse, History, Research or Scripture reads", async () => {
    const repository = new SyntheticBibleRepository();
    const reads = [vi.spyOn(repository, "getVerses"), vi.spyOn(repository, "getChapter"), vi.spyOn(repository, "getBooks")];
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    const researchPersistence = { ...EMPTY_RESEARCH, save: vi.fn(EMPTY_RESEARCH.save) };
    const capability: PassageFingerprintCapability = { getForPassage: async (query) => structuredAppModel(query) };
    renderApp(repository, history, new ResearchService(researchPersistence, () => crypto.randomUUID()), capability);
    await waitForInitialVerses();
    const scripture = screen.getByLabelText("left Scripture passage");
    const verse = within(scripture).getByRole("button", { name: /^Verse 2:/ });
    fireEvent.click(verse);
    await waitFor(() => expect(verse).toHaveAttribute("aria-pressed", "true"));
    await waitFor(() => expect(history.save).toHaveBeenCalledTimes(2));
    const before = [...reads.map((spy) => spy.mock.calls.length), history.save.mock.calls.length];
    scripture.scrollTop = 137;
    await waitFor(() => expect(scripture.querySelectorAll("[data-structure-step]")).toHaveLength(3));
    expect(screen.queryByRole("region", { name: "left Fingerprint analysis panel" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("right Scripture passage").querySelectorAll("[data-structure-step]")).toHaveLength(3);
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    const panel = await screen.findByRole("region", { name: "left Fingerprint analysis panel" });
    await waitFor(() => expect(scripture.querySelectorAll("[data-structure-step]")).toHaveLength(3));
    expect(scripture.querySelectorAll("[data-structure-start]")).toHaveLength(2);
    expect(scripture.querySelector(".structure-active")).toBeNull();
    expect(screen.getByLabelText("right Scripture passage").querySelector(".structure-active")).toBeNull();
    const summaries = panel.querySelectorAll(".passage-fingerprint-step > summary");
    fireEvent.focus(summaries[0]!);
    expect(verse.parentElement).toHaveClass("structure-focused");
    expect(verse.parentElement).not.toHaveClass("structure-active");
    fireEvent.blur(summaries[0]!);
    fireEvent.click(summaries[0]!);
    expect(verse.parentElement).toHaveClass("structure-active");
    fireEvent.click(summaries[1]!);
    expect(verse.parentElement).toHaveClass("structure-dimmed");
    const marker = screen.getByRole("button", { name: "Focus Step 1 in left Fingerprint analysis" });
    fireEvent.focus(marker);
    expect(summaries[0]!.parentElement).toHaveClass("structure-focused");
    fireEvent.click(marker);
    expect(summaries[0]).toHaveAttribute("aria-current", "step");
    expect(screen.getByRole("region", { name: "right Fingerprint analysis panel" })).toBeInTheDocument();
    const right = await screen.findByRole("region", { name: "right Fingerprint analysis panel" });
    await within(right).findByText("Synthetic source summary 2");
    fireEvent.click(right.querySelectorAll(".passage-fingerprint-step > summary")[1]!);
    expect(verse.parentElement).toHaveClass("structure-active");
    expect(screen.getByLabelText("right Scripture passage").querySelectorAll(".structure-active")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Close left Fingerprint analysis" }));
    expect(scripture.querySelectorAll("[data-structure-step]")).toHaveLength(3);
    expect(scripture.querySelector(".structure-active")).toBeNull();
    expect(scripture.querySelector(".structure-focused")).toBeNull();
    expect(screen.getByRole("checkbox", { name: "Fingerprint analysis" })).toHaveFocus();
    expect(verse).toHaveAttribute("aria-pressed", "true");
    expect(scripture.scrollTop).toBe(137);
    expect([...reads.map((spy) => spy.mock.calls.length), history.save.mock.calls.length]).toEqual(before);
    expect(researchPersistence.save).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    await waitFor(() => expect(scripture.querySelectorAll("[data-structure-step]")).toHaveLength(3));
    expect(scripture.querySelector(".structure-active")).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Structure" }));
    expect(scripture.querySelector("[data-structure-step]")).toBeNull();
    expect(screen.queryByRole("region", { name: "left Fingerprint analysis panel" })).not.toBeInTheDocument();
    expect(verse).toHaveAttribute("aria-pressed", "true");
    expect(scripture.scrollTop).toBe(137);
    fireEvent.click(screen.getByRole("checkbox", { name: "Structure" }));
    expect(scripture.querySelectorAll("[data-structure-step]")).toHaveLength(3);
    expect([...reads.map((spy) => spy.mock.calls.length), history.save.mock.calls.length]).toEqual(before);
    expect(researchPersistence.save).not.toHaveBeenCalled();
  });

  it.each(["navigation", "work", "verse", "swap", "history", "candidate"] as const)(
    "clears a selected production overlay immediately on %s and rejects an obsolete second read", async (transition) => {
      const late = deferred<PassageFingerprintReadModel>();
      const capability = {
        getForPassage: vi.fn<PassageFingerprintCapability["getForPassage"]>()
          .mockImplementation(async (query) => structuredAppModel(query)),
      };
      const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
      renderApp(new SyntheticBibleRepository(), history, undefined, capability);
      await waitForInitialVerses();
      fireEvent.click(screen.getAllByRole("button", { name: /^Verse 2:/ })[0]!);
      await waitFor(() => expect(history.save).toHaveBeenCalledTimes(2));
      if (transition === "candidate") {
        commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1010");
        await screen.findByRole("button", { name: "Verse 1: ONE John 13:1 actual text" });
      }
      fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
      const marker = await screen.findByRole("button", { name: "Focus Step 1 in left Fingerprint analysis" });
      fireEvent.click(marker);
      const scripture = screen.getByLabelText("left Scripture passage");
      expect(scripture.querySelector(".structure-active")).not.toBeNull();
      const before = capability.getForPassage.mock.calls.length;
      capability.getForPassage.mockImplementationOnce(() => late.promise)
        .mockImplementation(async (query) => ({ ...query, fingerprints: [] }));
      if (transition === "navigation") commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
      if (transition === "work") fireEvent.change(screen.getByLabelText("left Work"), { target: { value: "TWO" } });
      if (transition === "verse") fireEvent.click(within(scripture).getByRole("button", { name: /^Verse 3:/ }));
      if (transition === "swap") fireEvent.click(screen.getByRole("button", { name: "交换" }));
      if (transition === "history") fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
      if (transition === "candidate") {
        fireEvent.click(screen.getByRole("button", { name: "right comparison base" }));
        fireEvent.click(screen.getByRole("button", { name: /1200-n/ }));
      }
      expect(scripture.querySelector("[data-structure-step]")).toBeNull();
      await waitFor(() => expect(capability.getForPassage.mock.calls.length).toBeGreaterThan(before));
      const obsolete = capability.getForPassage.mock.calls[before]![0];
      fireEvent.change(screen.getByLabelText("left Work"), { target: { value: transition === "work" ? "ONE" : "TWO" } });
      await within(screen.getByRole("region", { name: "left Fingerprint analysis panel" }))
        .findByText("No Fingerprint available for this Work and passage.");
      late.resolve(structuredAppModel(obsolete));
      await waitFor(() => expect(scripture.querySelector("[data-structure-step]")).toBeNull());
      expect(screen.getByRole("checkbox", { name: "Fingerprint analysis" })).toBeChecked();
    },
  );

  it("opens both pane surfaces, uses actual chapter bounds, and does not change Scripture, History or Research", async () => {
    const repository = new SyntheticBibleRepository();
    const getVerses = vi.spyOn(repository, "getVerses");
    const getChapter = vi.spyOn(repository, "getChapter");
    const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
    const researchPersistence = { ...EMPTY_RESEARCH, save: vi.fn(EMPTY_RESEARCH.save) };
    const research = new ResearchService(researchPersistence, () => crypto.randomUUID());
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>(
      async (query) => ({ ...query, fingerprints: [] }),
    );
    renderApp(repository, history, research, { getForPassage });
    await waitForInitialVerses();
    await waitFor(() => expect(history.save).toHaveBeenCalledTimes(1));
    const before = [getVerses.mock.calls.length, getChapter.mock.calls.length, history.save.mock.calls.length];
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    await within(screen.getByRole("region", { name: "left Fingerprint analysis panel" }))
      .findByText("No Fingerprint available for this Work and passage.");
    expect(getForPassage).toHaveBeenCalledTimes(2);
    expect(getForPassage).toHaveBeenCalledWith({
      workCode: "ONE", passage: { bookCode: "John", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 3 },
    });
    expect(screen.getByRole("region", { name: "right Fingerprint analysis panel" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Close left Fingerprint analysis" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    await waitFor(() => expect(getForPassage).toHaveBeenCalledTimes(2));
    expect([getVerses.mock.calls.length, getChapter.mock.calls.length, history.save.mock.calls.length]).toEqual(before);
    expect(researchPersistence.save).not.toHaveBeenCalled();
    expect(screen.getByLabelText("left Chapter")).toHaveValue("1");
    expect(screen.getByLabelText("left Work")).toHaveValue("ONE");
  });

  it.each(["navigation", "work", "verse", "swap", "history", "candidate"] as const)(
    "invalidates an in-flight Fingerprint on %s without moving panel ownership", async (transition) => {
      const old = deferred<PassageFingerprintReadModel>();
      const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>()
        .mockImplementation(async (query) => ({ ...query, fingerprints: [] }));
      const history = { ...NO_HISTORY, save: vi.fn(async () => {}) };
      renderApp(new SyntheticBibleRepository(), history, undefined, { getForPassage });
      await waitForInitialVerses();
      getForPassage.mockImplementationOnce(() => old.promise);
      fireEvent.click(screen.getAllByRole("button", { name: "Verse 2: ONE John 1:2 actual text" })[0]);
      await waitFor(() => expect(history.save.mock.calls.length).toBeGreaterThanOrEqual(2));
      if (transition === "candidate") {
        commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1010");
        await screen.findByRole("button", { name: "Verse 1: ONE John 13:1 actual text" });
      }
      fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
      const before = getForPassage.mock.calls.length;
      if (transition === "navigation") commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
      if (transition === "work") fireEvent.change(screen.getByLabelText("left Work"), { target: { value: "TWO" } });
      if (transition === "verse") fireEvent.click(screen.getAllByRole("button", { name: "Verse 3: ONE John 1:3 actual text" })[0]);
      if (transition === "swap") fireEvent.click(screen.getByRole("button", { name: "交换" }));
      if (transition === "history") fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
      if (transition === "candidate") {
        fireEvent.click(screen.getByRole("button", { name: "right comparison base" }));
        fireEvent.click(screen.getByRole("button", { name: /1200-n/ }));
      }
      await waitFor(() => expect(getForPassage.mock.calls.length).toBeGreaterThan(before));
      expect(getForPassage.mock.calls.slice(before).map(([query]) => query)).toContainEqual({
        workCode: transition === "work" ? "TWO" : "ONE",
        passage: {
          bookCode: transition === "candidate" ? "Josh" : "John",
          startChapter: transition === "navigation" || transition === "candidate" ? 3 : 1,
          startVerse: transition === "verse" ? 3 : transition === "history" || transition === "swap" || transition === "candidate" ? 1 : 2,
          endChapter: transition === "navigation" || transition === "candidate" ? 3 : 1,
          endVerse: transition === "history" || transition === "swap" ? 3 :
            transition === "verse" ? 3 : transition === "candidate" ? 2 : 2,
        },
      });
      old.resolve(passageFingerprintModel());
      await within(screen.getByRole("region", { name: "left Fingerprint analysis panel" }))
        .findByText("No Fingerprint available for this Work and passage.");
      expect(screen.queryByText("Gen.1.1-Gen.1.31")).not.toBeInTheDocument();
      expect(screen.getByRole("checkbox", { name: "Fingerprint analysis" })).toBeChecked();
      expect(screen.getByRole("region", { name: "right Fingerprint analysis panel" })).toBeInTheDocument();
    },
  );

  it.each([true, false])("preserves an unavailable Verse and queries only real chapter bounds (has Verses: %s)", async (hasVerses) => {
    const targetVerses = hasVerses
      ? makeVerses("ONE", 190, [2, 5]).map((verse) => verse.verseNumber === 5 ? { ...verse, text: "" } : verse)
      : [];
    const getForPassage = vi.fn<PassageFingerprintCapability["getForPassage"]>(
      async (query) => {
        if (query.passage.bookCode !== "Josh") return { ...query, fingerprints: [] };
        const model = passageFingerprintModel(query);
        return {
          ...model, fingerprints: model.fingerprints.map((fingerprint) => ({
            ...fingerprint,
            passage: { ...fingerprint.passage, startVerse: 2, endVerse: 5, canonicalLabel: "Josh.3.2-Josh.3.5" },
            revisions: fingerprint.revisions.map((revision) => ({
              ...revision, steps: [{ ...revision.steps[0]!, sourceRange: "Josh 3:2-5" }],
            })),
          })),
        };
      },
    );
    const repository = new SyntheticBibleRepository({
      beforeVerseRead: (chapter) => chapter === 190 ? Promise.resolve(targetVerses) : null,
    });
    renderApp(repository, NO_HISTORY, undefined, { getForPassage });
    await waitForInitialVerses();
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1010");
    await screen.findByRole("button", { name: "Verse 3: ONE John 13:3 actual text" });
    fireEvent.click(screen.getByRole("button", { name: "Verse 3: ONE John 13:3 actual text" }));
    fireEvent.click(screen.getByRole("button", { name: /1200-n/ }));
    await screen.findByText("Verse 3 is unavailable in this Chapter.");
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    const panel = within(screen.getByRole("region", { name: "right Fingerprint analysis panel" }));
    const scripture = screen.getByLabelText("right Scripture passage");
    if (hasVerses) {
      await panel.findByRole("heading", { name: "Josh.3.2-Josh.3.5" });
      expect(getForPassage).toHaveBeenCalledWith({
        workCode: "ONE", passage: { bookCode: "Josh", startChapter: 3, startVerse: 2, endChapter: 3, endVerse: 5 },
      });
      expect(scripture.querySelector("[data-structure-step]")).not.toBeNull();
      expect(scripture.querySelector(".structure-active")).toBeNull();
      expect(within(scripture).queryByRole("button", { name: /^Verse \d+:/, pressed: true })).not.toBeInTheDocument();
    } else {
      expect(panel.getByText("Select a Verse or wait for a loaded chapter with actual verse boundaries.")).toBeVisible();
      expect(getForPassage.mock.calls.some(([query]) => query.passage.bookCode === "Josh")).toBe(false);
    }
    expect(screen.getByText("Verse 3 is unavailable in this Chapter.")).toBeVisible();
    expect(repository.resolutionRequests).toContainEqual({
      workCode: "ONE", absoluteChapterNumber: 190, requestedVerseNumber: 3,
    });
  });
});

describe("Repository-backed dual-pane UI", () => {
  it("opens exact ranges on either physical pane and replays endpoint-only changes", async () => {
    const ref = createRef<ScripturePaneNavigation>();
    const repository = new SyntheticBibleRepository();
    const history = new TestHistoryPersistence(async () => ({ status: "missing" }));
    const researchSave = vi.fn(EMPTY_RESEARCH.save);
    const researchService = new ResearchService({ ...EMPTY_RESEARCH, save: researchSave }, () => crypto.randomUUID());
    render(<App ref={ref} repository={repository} historyPersistence={history} researchService={researchService} />);
    await waitForInitialVerses();
    await waitFor(() => expect(history.saved).toHaveLength(1));
    const left = within(screen.getByLabelText("left Scripture passage"));
    const right = within(screen.getByLabelText("right Scripture passage"));
    const open = (side: "left" | "right", workCode: string, absoluteChapterNumber: number, verseStart: number, verseEnd: number) => {
      act(() => ref.current!.navigateScripturePane(side, {
        workCode, absoluteChapterNumber, requestedVerseRange: { verseStart, verseEnd },
      }));
    };

    open("left", "TWO", 998, 1, 2);
    await waitFor(() => expect(history.saved).toHaveLength(2));
    expect(await left.findByText("Requested verses 1–2")).toBeVisible();
    expect(left.getByRole("button", { name: /^Verse 1: TWO .*in requested range/ })).toHaveAttribute("aria-pressed", "true");
    expect(left.getByRole("button", { name: /^Verse 2: TWO .*in requested range/ })).toHaveAttribute("aria-pressed", "false");
    expect(left.getByRole("button", { name: /^Verse 3:/ })).not.toHaveAttribute("data-requested-range");
    expect(right.getByRole("button", { name: /^Verse 1: ONE / })).toBeVisible();
    expect(right.queryByText(/Requested verses/)).not.toBeInTheDocument();

    open("right", "ONE", 1000, 4, 6);
    await waitFor(() => expect(history.saved).toHaveLength(3));
    expect(await right.findByText("Requested verses 4–6")).toBeVisible();
    expect(right.getAllByRole("button", { name: /in requested range/ }).length)
      .toBeGreaterThanOrEqual(2);
    expect(left.getByText("Requested verses 1–2")).toBeVisible();
    open("left", "TWO", 998, 1, 3);
    await waitFor(() => expect(history.saved).toHaveLength(4));
    expect(history.saved.at(-1)?.current()).toMatchObject({
      left: { workCode: "TWO", absoluteChapterNumber: 998, requestedVerseRange: { verseStart: 1, verseEnd: 3 } },
      right: { workCode: "ONE", absoluteChapterNumber: 1000, requestedVerseRange: { verseStart: 4, verseEnd: 6 } },
    });

    open("left", "TWO", 998, 1, 3);
    await waitForHistoryEntries(4);
    expect(history.saved).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    expect(await left.findByText("Requested verses 1–2")).toBeVisible();
    expect(right.getByText("Requested verses 4–6")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Forward in comparison history" }));
    expect(await left.findByText("Requested verses 1–3")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /^History entry 2:.*Verses 1–2/ }));
    expect(await left.findByText("Requested verses 1–2")).toBeVisible();
    expect(right.queryByText(/Requested verses/)).not.toBeInTheDocument();

    const chapter = await screen.findByLabelText("left Chapter");
    fireEvent.change(chapter, { target: { value: "3" } });
    await waitFor(() => expect(history.saved.at(-1)?.current()?.left).toEqual({
      workCode: "TWO", absoluteChapterNumber: 1000, requestedVerseRange: null,
    }));
    expect(left.queryByText(/Requested verses/)).not.toBeInTheDocument();
    fireEvent.click(left.getByRole("button", { name: /^Verse 2: TWO / }));
    await waitFor(() => expect(history.saved.at(-1)?.current()?.left.requestedVerseRange)
      .toEqual({ verseStart: 2, verseEnd: 2 }));
    fireEvent.click(screen.getByRole("button", { name: /^原位:/ }));
    await waitFor(() => expect(history.saved.at(-1)?.current()?.right.requestedVerseRange)
      .toEqual({ verseStart: 2, verseEnd: 2 }));
    expect(researchSave).not.toHaveBeenCalled();
  });

  it("selects copy Verses independently and copies a single selection or the loaded chapter", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      undefined,
      { writeText },
    );
    await waitForInitialVerses();

    const verseButton = screen.getAllByRole("button", {
      name: "Verse 1: ONE John 1:1 actual text",
    })[0];
    fireEvent.click(verseButton);
    expect(verseButton).toHaveAttribute("aria-pressed", "true");
    expect(verseButton).toHaveAttribute("data-copy-selected", "true");
    expect(screen.getAllByText("已选 1 节").length).toBeGreaterThan(0);

    const verseTwo = screen.getAllByRole("button", {
      name: "Verse 2: ONE John 1:2 actual text",
    })[0];
    fireEvent.click(verseTwo, { ctrlKey: true });
    expect(verseTwo).toHaveAttribute("data-copy-selected", "true");
    expect(screen.getAllByText("已选 2 节").length).toBeGreaterThan(0);

    fireEvent.click(verseButton, { ctrlKey: true });
    expect(verseButton).not.toHaveAttribute("data-copy-selected", "true");
    expect(screen.getAllByText("已选 1 节").length).toBeGreaterThan(0);

    fireEvent.click(verseButton, { ctrlKey: true });

    const verseThree = screen.getAllByRole("button", {
      name: "Verse 3: ONE John 1:3 actual text",
    })[0];
    fireEvent.click(verseThree, { shiftKey: true });
    expect(verseThree).toHaveAttribute("data-copy-selected", "true");
    expect(screen.getAllByText("已选 3 节").length).toBeGreaterThan(0);

    fireEvent.click(screen.getAllByRole("button", { name: "清除" })[0]!);
    expect(document.querySelector(".verse-copy")).not.toBeInTheDocument();
    expect(verseThree).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(verseButton);

    const copyButton = screen.getAllByRole("button", {
      name: "复制 ONE-John1:1",
    })[0];
    fireEvent.click(copyButton);
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(
        "(ONE-John1:1)ONE John 1:1 actual text",
      ),
    );

    expect(screen.getAllByText("已复制 ONE-John1:1").length).toBeGreaterThan(0);

    const chapterButtons = screen.getAllByRole("button", {
      name: "复制 ONE ONE-John1 全章",
    });
    fireEvent.click(chapterButtons[0]!);
    await waitFor(() =>
      expect(writeText).toHaveBeenLastCalledWith(
        "(ONE-John1:1)ONE John 1:1 actual text\n" +
        "(ONE-John1:2)ONE John 1:2 actual text\n" +
        "(ONE-John1:3)ONE John 1:3 actual text",
      ),
    );
  });

  it.each(["CUVS", "KJV"])("uses the only installed %s Work in both panes", async (code) => {
    renderApp(new SyntheticBibleRepository({ works: [{ ...WORKS[0], code }] }));
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue(code));
    await waitFor(() => expect(screen.getByLabelText("right Work")).toHaveValue(code));
  });

  it("uses enumerated CUVS/KJV for the initial pair and independently changes both panes", async () => {
    const works = WORKS.map((work, index) => ({
      ...work, code: index === 0 ? "CUVS" : "KJV",
    }));
    const repository = new SyntheticBibleRepository({ works });
    const history = new TestHistoryPersistence(async () => ({ status: "missing" }));
    renderApp(repository, history);
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("CUVS"));
    await waitFor(() => expect(screen.getByLabelText("right Work")).toHaveValue("KJV"));
    expect(within(screen.getByLabelText("left Work")).getAllByRole("option").map((option) => (option as HTMLOptionElement).value))
      .toEqual(["CUVS", "KJV"]);
    await screen.findByRole("button", { name: "Verse 1: KJV John 1:1 actual text" });
    fireEvent.change(screen.getByLabelText("left Work"), { target: { value: "KJV" } });
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("KJV"));
    expect(screen.getByLabelText("right Work")).toHaveValue("KJV");
    fireEvent.change(screen.getByLabelText("right Work"), { target: { value: "CUVS" } });
    await waitFor(() => expect(screen.getByLabelText("right Work")).toHaveValue("CUVS"));
    expect(screen.getByLabelText("left Work")).toHaveValue("KJV");
    await waitFor(() => expect(history.saved.at(-1)?.entries.at(-1)?.right.workCode).toBe("CUVS"));
    fireEvent.click(screen.getByRole("button", { name: /交换/ }));
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("CUVS"));
    expect(screen.getByLabelText("right Work")).toHaveValue("KJV");
    await waitFor(() => expect(history.saved.at(-1)?.entries.at(-1)?.left.workCode).toBe("CUVS"));
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("KJV"));
    expect(screen.getByLabelText("right Work")).toHaveValue("CUVS");
  });

  it("displays source-derived JND title and abbreviation without leaking labels between Works or panes", async () => {
    const works: readonly BibleWork[] = [
      { ...WORKS[0], code: "CUVS", name: "CUVS", locale: "zh" },
      JND_WORK,
      { ...WORKS[1], code: "KJV", name: "King James Version", locale: "en-UK" },
    ];
    renderApp(
      new SyntheticBibleRepository({ works }),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    );
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("CUVS"));
    await waitFor(() => expect(screen.getByLabelText("right Work")).toHaveValue("KJV"));
    const leftWork = screen.getByLabelText("left Work");
    const leftBook = screen.getByLabelText("left Book");
    const rightWork = screen.getByLabelText("right Work");
    const rightBook = screen.getByLabelText("right Book");

    expect(within(leftBook).getByRole("option", { name: "Work One Genesis" })).toBeInTheDocument();
    expect(within(rightBook).getByRole("option", { name: "Work Two John" })).toBeInTheDocument();
    fireEvent.change(leftWork, { target: { value: "JND" } });
    await waitFor(() => expect(leftWork).toHaveValue("JND"));
    expect(within(leftBook).getAllByRole("option")).toHaveLength(66);
    for (const [number, label] of [
      [1, "Genèse (Gn)"],
      [9, "1 Samuel (1S)"],
      [23, "ésa?e (Es)"],
      [40, "Matthieu (Mt)"],
      [66, "Apocalypse (Ap)"],
    ] as const) {
      expect(within(leftBook).getByRole("option", { name: label })).toHaveValue(String(number));
    }
    expect(screen.queryByText(/QUARANTINED_FOR_REVIEW/)).not.toBeInTheDocument();
    expect(screen.queryByText(/productEligible=false/)).not.toBeInTheDocument();
    expect(screen.queryByText(/developmentDisplayEligible=true/)).not.toBeInTheDocument();
    expect(rightWork).toHaveValue("KJV");
    expect(within(rightBook).getByRole("option", { name: "Work Two John" })).toBeInTheDocument();

    fireEvent.change(leftWork, { target: { value: "KJV" } });
    await waitFor(() => expect(leftWork).toHaveValue("KJV"));
    expect(within(leftBook).queryByRole("option", { name: "Matthieu (Mt)" })).not.toBeInTheDocument();
    expect(within(leftBook).getByRole("option", { name: "Work Two John" })).toBeInTheDocument();

    fireEvent.change(leftWork, { target: { value: "JND" } });
    await waitFor(() => expect(leftWork).toHaveValue("JND"));
    expect(within(leftBook).getByRole("option", { name: "Jean (Jn)" })).toBeInTheDocument();
    fireEvent.change(rightWork, { target: { value: "CUVS" } });
    await waitFor(() => expect(rightWork).toHaveValue("CUVS"));
    expect(leftWork).toHaveValue("JND");
    expect(within(leftBook).getByRole("option", { name: "Jean (Jn)" })).toBeInTheDocument();
    expect(within(rightBook).getByRole("option", { name: "Work One John" })).toBeInTheDocument();
  });

  it("keeps KJV Scripture visible with no CUVS Fingerprint projection", async () => {
    const works = WORKS.map((work, index) => ({
      ...work, code: index === 0 ? "CUVS" : "KJV",
    }));
    const capability: PassageFingerprintCapability = {
      getForPassage: vi.fn(async (query) => ({ ...query, fingerprints: [] })),
    };
    renderApp(new SyntheticBibleRepository({ works }), NO_HISTORY, undefined, capability);
    await screen.findByRole("button", { name: "Verse 1: KJV John 1:1 actual text" });
    expect(within(screen.getByLabelText("right Scripture passage"))
      .getByRole("button", { name: "Verse 1: KJV John 1:1 actual text" })).toBeVisible();
    fireEvent.click(screen.getByRole("checkbox", { name: "Fingerprint analysis" }));
    await waitFor(() => expect(within(screen.getByRole("region", { name: "right Fingerprint analysis panel" }))
      .getByText("No Fingerprint available for this Work and passage.")).toBeInTheDocument());
    expect(vi.mocked(capability.getForPassage).mock.calls.some(([query]) => query.workCode === "KJV")).toBe(true);
  });

  it("shows loading while Repository initialization is pending", async () => {
    const pending = deferred<readonly BibleWork[]>();
    const repository = new SyntheticBibleRepository();
    vi.spyOn(repository, "getWorks").mockReturnValue(pending.promise);
    renderApp(repository);
    expect(
      screen.getAllByRole("status").some((status) =>
        status.textContent?.includes("Loading comparison History"),
      ),
    ).toBe(true);
    pending.resolve(WORKS);
    await waitForInitialVerses();
  });

  it("shows Repository initialization failures explicitly", async () => {
    renderApp(new SyntheticBibleRepository({ failStartup: true }));
    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("synthetic startup failure");
  });

  it("reports when no compatible Work is available", async () => {
    renderApp(
      new SyntheticBibleRepository({
        works: [{ ...WORKS[0], compatibility: "unsupported" }],
      }),
    );
    expect(
      await screen.findByText(/No compatible 66-book/),
    ).toBeTruthy();
  });

  it("loads actual Repository Books and Verses at absolute Chapter 998", async () => {
    renderApp();
    await waitForInitialVerses();
    expect(screen.getByLabelText("left Book")).toHaveValue("43");
    expect(screen.getByLabelText("left Chapter")).toHaveValue("1");
    expect(
      screen.getAllByRole("option", { name: "Work One John" }),
    ).toHaveLength(2);
    expect(
      screen.getAllByRole("button", {
        name: "Verse 1: ONE John 1:1 actual text",
      }),
    ).toHaveLength(2);
  });

  it("updates requestedVerseNumber when an available Verse is selected", async () => {
    renderApp();
    await waitForInitialVerses();
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 2: ONE John 1:2 actual text",
      })[0],
    );
    expect(
      await screen.findByRole("button", { name: /1176-n:.*verse 2 requested/i }),
    ).toBeTruthy();
    expect(
      screen.getAllByRole("button", {
        name: "Verse 2: ONE John 1:2 actual text",
      })[0],
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("wraps compact candidate controls without giving delete a separate row", () => {
    const css = readFileSync(
      `${process.cwd()}/src/styles.css`,
      "utf8",
    );
    expect(css).toMatch(/\.candidate-list\s*\{[^}]*display:\s*flex[^}]*flex-wrap:\s*wrap/);
    expect(css).toMatch(/\.candidate-item\s*\{[^}]*position:\s*relative/);
    expect(css).toMatch(/\.candidate-custom-delete\s*\{[^}]*position:\s*absolute[^}]*top:[^}]*right:/);
  });

  it("defines full-width Verse rows without character-breaking text layout", () => {
    const css = readFileSync(
      `${process.cwd()}/src/styles.css`,
      "utf8",
    );
    expect(css).toMatch(/\.verse-row\s*\{[^}]*display:\s*block[^}]*width:\s*100%[^}]*min-width:\s*0/s);
    expect(css).toMatch(/\.structure-verse\s*\{[^}]*width:\s*100%[^}]*min-width:\s*0/s);
    expect(css).toMatch(/\.verse\s*\{[^}]*grid-template-columns:\s*3rem minmax\(0,\s*1fr\)[^}]*width:\s*100%[^}]*min-width:\s*0/s);
    expect(css).toMatch(/\.verse > span\s*\{[^}]*min-width:\s*0[^}]*overflow-wrap:\s*break-word[^}]*word-break:\s*normal[^}]*white-space:\s*normal/s);
    expect(css).not.toContain("word-break: break-all");
    expect(css).not.toMatch(/writing-mode:\s*vertical-/);
  });

  it("keeps candidate order frozen", async () => {
    renderApp();
    await waitForInitialVerses();
    const candidatePanel = screen.getByRole("region", {
      name: "Candidate chapter panel",
    });
    expect(screen.queryByText("Base chapter")).not.toBeInTheDocument();
    expect(document.querySelector(".candidate-sidebar")).not.toBeInTheDocument();
    expect(candidatePanel.closest(".comparison-layout")).not.toBeNull();
    expect(candidatePanel.closest(".pane")).toBeNull();
    const rows = within(candidatePanel).getByRole("group", {
      name: "Chapter candidates",
    });
    expect(
      Array.from(rows.querySelectorAll("button strong")).map(
        (node) => node.textContent,
      ),
    ).toEqual([
      "原位",
      "1176-n",
      "1162-n",
      "1190-n",
      "1200-n",
      "447+n",
      "644+n",
    ]);
  });

  it("disables every candidate while the base pane is loading and restores them afterward", async () => {
    const verseRead = deferred<readonly Verse[]>();
    const repository = new SyntheticBibleRepository({
      beforeVerseRead: (absoluteChapterNumber) =>
        absoluteChapterNumber === 1000 ? verseRead.promise : null,
    });
    renderApp(repository);
    await waitForInitialVerses();

    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");

    const candidatePanel = await screen.findByRole("region", {
      name: "Candidate chapter panel",
    });
    await waitFor(() =>
      {
        const buttons = candidatePanel.querySelectorAll("button.candidate-row");
        expect(buttons).toHaveLength(7);
        buttons.forEach((button) => expect(button).toBeDisabled());
      });

    verseRead.resolve(makeVerses("ONE", 1000, Array.from({ length: 16 }, (_, index) => index + 1)));
    await waitFor(() =>
      {
        const buttons = candidatePanel.querySelectorAll("button.candidate-row");
        expect(buttons).toHaveLength(7);
        buttons.forEach((button) => expect(button).toBeEnabled());
      });
  });

  it("disables every candidate while the target pane is loading and restores them afterward", async () => {
    const verseRead = deferred<readonly Verse[]>();
    const repository = new SyntheticBibleRepository({
      beforeVerseRead: (absoluteChapterNumber) =>
        absoluteChapterNumber === 1000 ? verseRead.promise : null,
    });
    renderApp(repository);
    await waitForInitialVerses();

    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1000");

    const candidatePanel = await screen.findByRole("region", {
      name: "Candidate chapter panel",
    });
    await waitFor(() =>
      {
        const buttons = candidatePanel.querySelectorAll("button.candidate-row");
        expect(buttons).toHaveLength(7);
        buttons.forEach((button) => expect(button).toBeDisabled());
      });

    verseRead.resolve(makeVerses("ONE", 1000, Array.from({ length: 16 }, (_, index) => index + 1)));
    await waitFor(() =>
      {
        const buttons = candidatePanel.querySelectorAll("button.candidate-row");
        expect(buttons).toHaveLength(7);
        buttons.forEach((button) => expect(button).toBeEnabled());
      });
  });

  it("disables every candidate during History replay and restores them afterward", async () => {
    const repository = new SyntheticBibleRepository();
    renderApp(repository);
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    await waitForHistoryEntries(2);

    const replayChapter = deferred<Chapter>();
    const originalGetChapter = repository.getChapter.bind(repository);
    vi.spyOn(repository, "getChapter").mockImplementation(
      async (workCode, bookNumber, chapterNumber) => {
        const absolute = bookChapterToAbsoluteChapter(bookNumber, chapterNumber);
        if (absolute.valid && absolute.value === 998) {
          await replayChapter.promise;
        }
        return originalGetChapter(workCode, bookNumber, chapterNumber);
      },
    );

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    const candidatePanel = await screen.findByRole("region", {
      name: "Candidate chapter panel",
    });
    await waitFor(() =>
      {
        const buttons = candidatePanel.querySelectorAll("button.candidate-row");
        expect(buttons).toHaveLength(7);
        buttons.forEach((button) => expect(button).toBeDisabled());
      });

    const originalChapter = await originalGetChapter("ONE", 1, 1);
    replayChapter.resolve(originalChapter as Chapter);
    await waitFor(() =>
      {
        const buttons = candidatePanel.querySelectorAll("button.candidate-row");
        expect(buttons).toHaveLength(7);
        buttons.forEach((button) => expect(button).toBeEnabled());
      });
  });

  it("does not create Research records from Scripture display, candidate navigation, or History capture", async () => {
    let saves = 0;
    const researchPersistence: ResearchPersistencePort = {
      load: async () => ({ status: "no-data" }),
      save: async () => {
        saves += 1;
        return { status: "saved" };
      },
    };
    const researchService = new ResearchService(
      researchPersistence,
      () => "unexpected-id",
    );
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      researchService,
    );
    await waitForInitialVerses();
    expect(screen.queryByText("No persisted Research dataset was found.")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create Observation" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Create ResearchRun" })).not.toBeInTheDocument();
    await waitForHistoryEntries(1);

    fireEvent.click(
      screen.getByRole("button", { name: /1176-n:.*verse .* requested/i }),
    );
    await waitForHistoryEntries(2);

    expect(researchService.getSnapshot().status).toBe("loading");
    expect(saves).toBe(0);
  });

  it("maps 1010 + 1200-n to 190 and propagates Verse 3 unchanged", async () => {
    const repository = new SyntheticBibleRepository();
    renderApp(repository);
    const baseInput = await screen.findByLabelText("left Absolute chapter");
    commitAbsoluteChapter(baseInput, "1010");
    const verseThree = await screen.findByRole("button", {
      name: "Verse 3: ONE John 13:3 actual text",
    });

    fireEvent.click(verseThree);
    fireEvent.click(
      screen.getByRole("button", { name: /^1200-n:/ }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("190"),
    );
    expect(
      await screen.findByText("Verse 3 is unavailable in this Chapter."),
    ).toBeTruthy();
    expect(
      repository.resolutionRequests.some(
        (request) =>
          request.workCode === "ONE" &&
          request.absoluteChapterNumber === 190 &&
          request.requestedVerseNumber === 3,
      ),
    ).toBe(true);
    const targetVerseTwo = screen.getByRole("button", {
      name: "Verse 2: ONE Joshua 3:2 actual text",
    });
    expect(targetVerseTwo).toHaveAttribute("aria-pressed", "false");
  });

  it("keeps a selected candidate transform live when the base Chapter changes", async () => {
    renderApp();
    const baseInput = await screen.findByLabelText("left Absolute chapter");
    commitAbsoluteChapter(baseInput, "1000");
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verse 3: ONE John 3:3 actual text",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^1190-n:/ }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("190"),
    );
    expect(
      screen.getByRole("button", { name: /^1190-n: absolute 190/ }),
    ).toHaveAttribute("aria-pressed", "true");

    commitAbsoluteChapter(baseInput, "1001");
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("189"),
    );
    expect(
      screen.getByRole("button", { name: /^1190-n: absolute 189/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", {
        name: "Verse 3: ONE Joshua 2:3 actual text",
      }),
    ).toBeTruthy();
  });

  it("clears the selected transform when the target is manually moved away", async () => {
    renderApp();
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1000");
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verse 3: ONE John 3:3 actual text",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^1190-n:/ }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("190"),
    );
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "191");
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("191"),
    );
    expect(
      screen.getByRole("button", { name: /^1190-n:/ }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      screen.getByRole("button", {
        name: "Verse 1: ONE John 3:1 actual text",
      }),
    ).toBeTruthy();
  });

  it("recomputes the active candidate from the unchanged physical base after swap", async () => {
    renderApp();
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1000");
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verse 3: ONE John 3:3 actual text",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^1190-n:/ }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("190"),
    );

    fireEvent.click(screen.getByRole("button", { name: "交换" }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1000"),
    );
    expect(
      screen.getByRole("button", { name: "left comparison base" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /^1190-n: absolute 1000/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("selecting a Verse does not reload the Chapter Verse array", async () => {
    const repository = new SyntheticBibleRepository();
    const getVerses = vi.spyOn(repository, "getVerses");
    renderApp(repository);
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1001");
    await screen.findByRole("button", {
      name: "Verse 14: ONE John 4:14 actual text",
    });
    const callsBeforeSelection = getVerses.mock.calls.length;
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 14: ONE John 4:14 actual text",
      })[0],
    );
    expect(getVerses).toHaveBeenCalledTimes(callsBeforeSelection);
    expect(
      screen.getAllByRole("button", {
        name: "Verse 14: ONE John 4:14 actual text",
      })[0],
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("preserves each physical pane scroll position across repeated Verse selections", async () => {
    renderApp();
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1001");
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1001");
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", {
          name: "Verse 16: ONE John 4:16 actual text",
        }),
      ).toHaveLength(2),
    );
    const leftScroll = screen.getByLabelText(
      "left Scripture passage",
    ) as HTMLDivElement;
    const rightScroll = screen.getByLabelText(
      "right Scripture passage",
    ) as HTMLDivElement;
    leftScroll.scrollTop = 320;
    rightScroll.scrollTop = 480;

    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 16: ONE John 4:16 actual text",
      })[0],
    );
    expect(
      screen.getByLabelText("left Scripture passage"),
    ).toBe(leftScroll);
    expect(
      screen.getByLabelText("right Scripture passage"),
    ).toBe(rightScroll);
    expect(leftScroll.scrollTop).toBe(320);
    expect(rightScroll.scrollTop).toBe(480);
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 14: ONE John 4:14 actual text",
      })[1],
    );
    expect(
      screen.getByLabelText("left Scripture passage"),
    ).toBe(leftScroll);
    expect(
      screen.getByLabelText("right Scripture passage"),
    ).toBe(rightScroll);
    expect(leftScroll.scrollTop).toBe(320);
    expect(rightScroll.scrollTop).toBe(480);
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 14: ONE John 4:14 actual text",
      })[0],
    );
    expect(
      screen.getByLabelText("left Scripture passage"),
    ).toBe(leftScroll);
    expect(
      screen.getByLabelText("right Scripture passage"),
    ).toBe(rightScroll);
    expect(leftScroll.scrollTop).toBe(320);
    expect(rightScroll.scrollTop).toBe(480);
  });

  it("selects the exact target Verse when resolution is available", async () => {
    renderApp();
    await waitForInitialVerses();
    const verses = screen.getAllByRole("button", {
      name: "Verse 1: ONE John 1:1 actual text",
    });
    fireEvent.click(verses[0]);
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", {
          name: "Verse 1: ONE John 1:1 actual text",
        })[0],
      ).toHaveAttribute("aria-pressed", "true"),
    );
  });

  it("shows no candidate target before an explicit candidate is active", async () => {
    renderApp();
    await waitForInitialVerses();

    expect(screen.queryByText("Shown in target")).toBeNull();
  });

  it("does not show a candidate target after a target Scripture read failure", async () => {
    let failTargetRead = false;
    const repository = new SyntheticBibleRepository({
      beforeVerseRead: (absoluteChapterNumber) =>
        failTargetRead && absoluteChapterNumber === 202
          ? Promise.reject(new Error("synthetic target read failure"))
          : null,
    });
    renderApp(repository);
    await waitForInitialVerses();

    failTargetRead = true;
    fireEvent.click(screen.getByRole("button", { name: /^1200-n:/ }));
    expect(
      await screen.findByText(/synthetic target read failure/),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /^1200-n: absolute 202/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByText("Shown in target")).toBeNull();
  });

  it("keeps Left and Right Work choices independent", async () => {
    renderApp();
    await waitForInitialVerses();
    fireEvent.change(screen.getByLabelText("right Work"), {
      target: { value: "TWO" },
    });
    await screen.findByRole("button", {
      name: "Verse 1: TWO John 1:1 actual text",
    });
    expect(screen.getByLabelText("left Work")).toHaveValue("ONE");
    expect(screen.getByLabelText("right Work")).toHaveValue("TWO");
  });

  it("preserves canonical position and requested Verse when changing Work", async () => {
    renderApp();
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1010");
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verse 3: ONE John 13:3 actual text",
      }),
    );
    fireEvent.change(screen.getByLabelText("left Work"), {
      target: { value: "TWO" },
    });
    expect(
      await screen.findByRole("button", {
        name: "Verse 1: TWO John 13:1 actual text",
      }),
    ).toBeTruthy();
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1010");
    expect(
      screen.getByRole("button", { name: /1200-n:.*verse 3 requested/i }),
    ).toBeTruthy();
    expect(screen.getByLabelText("right Work")).toHaveValue("ONE");
  });

  it("discards stale Verse reads after newer navigation", async () => {
    const delayed = deferred<readonly Verse[]>();
    const repository = new SyntheticBibleRepository({
      beforeVerseRead: (absolute) => (absolute === 1010 ? delayed.promise : null),
    });
    renderApp(repository);
    await waitForInitialVerses();
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 3: ONE John 1:3 actual text",
      })[0],
    );
    const input = await screen.findByLabelText("left Absolute chapter");
    commitAbsoluteChapter(input, "1010");
    await waitFor(() =>
      expect(repository.resolutionRequests.some((request) => request.absoluteChapterNumber === 1010)).toBe(true),
    );
    commitAbsoluteChapter(input, "998");
    await waitForInitialVerses();
    delayed.resolve(makeVerses("ONE", 1010, [1, 2, 3]));
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998"),
    );
    expect(screen.queryByText("ONE John 13:1 actual text")).toBeNull();
  });

  it("renders a Repository read failure instead of an empty successful passage", async () => {
    const repository = new SyntheticBibleRepository();
    vi.spyOn(repository, "getVerses").mockRejectedValue(
      new Error("synthetic verse read failure"),
    );
    renderApp(repository);
    const alerts = await screen.findAllByRole("alert");
    expect(
      alerts.some((alert) =>
        alert.textContent?.includes("synthetic verse read failure"),
      ),
    ).toBe(true);
    expect(
      screen.queryByText("No Verses are recorded for this Chapter."),
    ).toBeNull();
  });

  it("shows Chapter unavailability distinctly", async () => {
    renderApp(new SyntheticBibleRepository({ missingChapters: [998] }));
    expect(
      (await screen.findAllByText("This Chapter is unavailable.")).length,
    ).toBe(2);
  });

  it("keeps the physical Right side as base after swap", async () => {
    renderApp();
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "right comparison base" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "right comparison base" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    const rightChapterBeforeSwap = (
      screen.getByLabelText("right Absolute chapter") as HTMLInputElement
    ).value;
    fireEvent.click(screen.getByRole("button", { name: "交换" }));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "right comparison base" }),
      ).toHaveAttribute("aria-pressed", "true");
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue(
        rightChapterBeforeSwap,
      );
      const candidatePanel = screen.getByRole("region", {
        name: "Candidate chapter panel",
      });
      const candidateButtons = candidatePanel.querySelectorAll("button.candidate-row");
      expect(candidateButtons).toHaveLength(7);
      candidateButtons.forEach((button) => expect(button).toBeEnabled());
      expect(
        Array.from(candidateButtons).filter((button) => button.getAttribute("aria-pressed") === "true"),
      ).toHaveLength(0);
    });
    const candidatePanel = screen.getByRole("region", {
      name: "Candidate chapter panel",
    });
    fireEvent.click(within(candidatePanel).getByRole("button", { name: /^1200-n:/ }));
    await waitFor(() => {
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("202");
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue(
        rightChapterBeforeSwap,
      );
      const updatedPanel = screen.getByRole("region", {
        name: "Candidate chapter panel",
      });
      expect(
        within(updatedPanel).getByRole("button", { name: /^1200-n:.*abs/i }),
      ).toHaveAttribute("aria-pressed", "true");
    });
  });

  it.each(["blur", "Enter"])("commits only the final absolute Chapter on %s", async (trigger) => {
    const repository = new SyntheticBibleRepository();
    const history = new TestHistoryPersistence(NO_HISTORY.load);
    renderApp(repository, history);
    await waitForInitialVerses();
    await waitFor(() => expect(history.saved).toHaveLength(1));
    const getChapter = vi.spyOn(repository, "getChapter");
    const getVerses = vi.spyOn(repository, "getVerses");
    const input = screen.getByRole("textbox", { name: "left Absolute chapter" });
    for (const value of ["1", "10", "102", "1023"]) {
      fireEvent.change(input, { target: { value } });
      expect(input).toHaveValue(value);
      expect(screen.getByLabelText("left Book")).toHaveValue("43");
      expect(screen.getByLabelText("left Chapter")).toHaveValue("1");
    }
    expect(getChapter).not.toHaveBeenCalled();
    expect(getVerses).not.toHaveBeenCalled();
    expect(history.saved).toHaveLength(1);

    if (trigger === "Enter") fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.blur(input);
    await waitFor(() => expect(history.saved).toHaveLength(2));
    expect(history.saved[1].entries.map((entry) => entry.left.absoluteChapterNumber)).toEqual([998, 1023]);
    expect(history.saved[1].current()?.cause).toEqual({ type: "navigation", side: "left", source: "absolute-chapter" });
    expect(getChapter.mock.calls).toEqual([["ONE", 44, 5]]);
    expect(getVerses.mock.calls).toEqual([["ONE", 44, 5]]);
    expect(screen.getByLabelText("left Book")).toHaveValue("44");
    expect(screen.getByLabelText("left Chapter")).toHaveValue("5");
    expect(input).toHaveValue("1023");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");
  });

  it("restores invalid drafts without changing Scripture, candidates, or History and normalizes a no-op", async () => {
    const repository = new SyntheticBibleRepository();
    const history = new TestHistoryPersistence(NO_HISTORY.load);
    renderApp(repository, history);
    await waitForInitialVerses();
    await waitFor(() => expect(history.saved).toHaveLength(1));
    const getChapter = vi.spyOn(repository, "getChapter");
    const input = screen.getByRole("textbox", { name: "left Absolute chapter" });
    for (const value of ["", "abc", "1.5", "-1", "0", "1e2", "0x10", String(TOTAL_CHAPTERS + 1)]) {
      commitAbsoluteChapter(input, value);
      expect(input).toHaveValue("998");
      expect(input).toHaveAttribute("aria-invalid", "true");
      expect(input).toHaveAccessibleDescription(`Absolute chapter must be an integer between 1 and ${TOTAL_CHAPTERS}.`);
    }
    commitAbsoluteChapter(input, " 0998 ");
    expect(input).toHaveValue("998");
    expect(input).toHaveAttribute("aria-invalid", "false");
    expect(getChapter).not.toHaveBeenCalled();
    expect(history.saved).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Verse 1: ONE John 1:1 actual text" })).toHaveLength(2);
    expect(screen.getByRole("region", { name: "Candidate chapter panel" })).toBeInTheDocument();
  });

  it("keeps physical drafts independent and resets them on external navigation", async () => {
    renderApp();
    await waitForInitialVerses();
    const left = screen.getByLabelText("left Absolute chapter");
    const right = screen.getByLabelText("right Absolute chapter");
    fireEvent.change(left, { target: { value: "102" } });
    commitAbsoluteChapter(right, String(TOTAL_CHAPTERS));
    expect(right).toHaveValue(String(TOTAL_CHAPTERS));
    expect(left).toHaveValue("102");

    fireEvent.change(screen.getByLabelText("left Book"), { target: { value: "1" } });
    await waitFor(() => expect(left).toHaveValue("1"));
    fireEvent.change(left, { target: { value: "102" } });
    fireEvent.change(screen.getByLabelText("left Chapter"), { target: { value: "2" } });
    await waitFor(() => expect(left).toHaveValue("2"));
    fireEvent.change(right, { target: { value: "10" } });
    fireEvent.click(screen.getByRole("button", { name: "交换" }));
    expect(left).toHaveValue(String(TOTAL_CHAPTERS));
    expect(right).toHaveValue("2");
  });

  it("captures the initial stable comparison and restores it with Back without adding History", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Back in comparison history" }),
      ).toBeEnabled(),
    );

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998"),
    );
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");
    expect(
      screen.getByRole("button", { name: "Back in comparison history" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Forward in comparison history" }),
    ).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: "Forward in comparison history" }));
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1000"),
    );
  });

  it("suppresses semantic no-ops and branches after replay without reusing sequence numbers", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "998");
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1001");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 4:1 actual text",
    });
    await waitForHistoryEntries(3);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Back in comparison history" }),
      ).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1000"),
    );

    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1010");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 13:1 actual text",
    });
    const historyList = screen.getByRole("group", {
      name: "Comparison history entries",
    });
    await waitFor(() =>
      expect(
        within(historyList).getAllByRole("button", { name: /^History entry/ }),
      ).toHaveLength(3),
    );
    expect(
      within(historyList).getByRole("button", {
        name: /^History entry 3: 4\. Work One 1010/,
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Forward in comparison history" }),
    ).toBeDisabled();
  });

  it("replays candidate state with unavailable Verse preserved and no substitute selected", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1010");
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verse 3: ONE John 13:3 actual text",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^1200-n:/ }));
    await screen.findByText("Verse 3 is unavailable in this Chapter.");
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "191");
    await screen.findByText("No Verses are recorded for this Chapter.");
    const historyList = screen.getByRole("group", {
      name: "Comparison history entries",
    });
    const candidateEntry = await within(historyList).findByRole("button", {
      name: /Work One 1010 ↔ Work One 190/,
    });
    fireEvent.click(candidateEntry);

    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("190"),
    );
    expect(
      screen.getByText("Verse 3 is unavailable in this Chapter."),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /^1200-n: absolute 190/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Shown in target")).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: "Verse 1: ONE Joshua 3:1 actual text",
      }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("clears a candidate when target Verse selection breaks its requested-Verse relation", async () => {
    renderApp();
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1010");
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Verse 3: ONE John 13:3 actual text",
      }),
    );
    fireEvent.click(screen.getByRole("button", { name: /^1200-n:/ }));
    await screen.findByText("Verse 3 is unavailable in this Chapter.");
    fireEvent.click(
      screen.getByRole("button", {
        name: "Verse 1: ONE Joshua 3:1 actual text",
      }),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /^1200-n: absolute 190/ }),
      ).toHaveAttribute("aria-pressed", "false"),
    );
    expect(
      screen.queryByText(/candidate-mismatch/i),
    ).toBeNull();
  });

  it("preserves a still-valid candidate across base-side change and replays both states", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    fireEvent.change(screen.getByLabelText("right Work"), {
      target: { value: "TWO" },
    });
    await screen.findByRole("button", {
      name: "Verse 1: TWO John 1:1 actual text",
    });
    await waitForHistoryEntries(2);
    fireEvent.click(screen.getByRole("button", { name: /^1190-n:/ }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("192"),
    );
    await screen.findByText("No Verses are recorded for this Chapter.");
    await waitForHistoryEntries(3);

    fireEvent.click(screen.getByRole("button", { name: "right comparison base" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "right comparison base" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("192");
    expect(
      screen.getByRole("button", { name: /^1190-n:/ }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Shown in target")).toBeTruthy();
    await waitForHistoryEntries(4);
    expect(
      within(
        screen.getByRole("group", {
          name: "Comparison history entries",
        }),
      ).getAllByRole("button", { name: /^History entry/ }),
    ).toHaveLength(4);
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "left comparison base" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(
      screen.getByRole("button", { name: /^1190-n:/ }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Forward in comparison history" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "right comparison base" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("192");
    expect(
      screen.getByRole("button", { name: /^1190-n:/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("clears a candidate that is invalid from the new physical base without moving panes", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    fireEvent.click(screen.getByRole("button", { name: /^447\+n:/ }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("256"),
    );
    await screen.findByText("No Verses are recorded for this Chapter.");
    expect(
      screen.getByRole("button", { name: /^447\+n:/ }),
    ).toHaveAttribute("aria-pressed", "true");
    await waitForHistoryEntries(2);

    fireEvent.click(screen.getByRole("button", { name: "right comparison base" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "right comparison base" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("256");
    expect(
      screen.getByRole("button", { name: /^447\+n:/ }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      screen
        .getAllByRole("group", { name: "Chapter candidates" })
        .flatMap((group) => Array.from(group.querySelectorAll('button[aria-pressed="true"]'))),
    ).toHaveLength(0);
    await waitForHistoryEntries(3);

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("256"),
    );
    expect(
      screen.getByRole("button", { name: /^447\+n:/ }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "Forward in comparison history" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "right comparison base" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("256");
    expect(
      screen.getByRole("button", { name: /^447\+n:/ }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("restores in-place and candidate-none History snapshots without inference", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    fireEvent.click(screen.getByRole("button", { name: /^原位:/ }));
    await waitForHistoryEntries(2);
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    await waitForHistoryEntries(3);

    const historyList = screen.getByRole("group", {
      name: "Comparison history entries",
    });
    fireEvent.click(
      within(historyList).getByRole("button", {
        name: /^History entry 2:/,
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998"),
    );
    expect(
      screen.getByRole("button", { name: /^原位:/ }),
    ).toHaveAttribute("aria-pressed", "true");

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    fireEvent.click(
      within(
        screen.getByRole("group", {
          name: "Comparison history entries",
        }),
      ).getByRole("button", {
        name: /^History entry 3:/,
      }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1000"),
    );
    expect(
      screen.getByRole("button", { name: /^原位:/ }),
    ).toHaveAttribute("aria-pressed", "false");
  });

  it("replays the recorded post-Swap panes without changing physical baseSide", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    fireEvent.click(screen.getByRole("button", { name: /^1190-n:/ }));
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("192"),
    );
    await screen.findByText("No Verses are recorded for this Chapter.");
    await waitForHistoryEntries(2);
    fireEvent.click(screen.getByRole("button", { name: "交换" }));
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("192"),
    );
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");
    expect(
      screen.getByRole("button", { name: "left comparison base" }),
    ).toHaveAttribute("aria-pressed", "true");
    await waitForHistoryEntries(3);

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() => {
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("192");
    });
    fireEvent.click(screen.getByRole("button", { name: "Forward in comparison history" }));
    await waitFor(() => {
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("192");
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");
    });
    expect(
      screen.getByRole("button", { name: "left comparison base" }),
    ).toHaveAttribute("aria-pressed", "true");
    expect(
      screen.getByRole("button", { name: /^1190-n: absolute 998/ }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("ignores an older pending Verse resolution after a newer Verse request", async () => {
    const repository = new SyntheticBibleRepository();
    const delayedVerseOne = deferred<VerseResolution>();
    const resolveVerse = repository.resolveVerse.bind(repository);
    const resolveSpy = vi
      .spyOn(repository, "resolveVerse")
      .mockImplementation(async (request) => {
        if (request.requestedVerseNumber === 1) {
          return delayedVerseOne.promise;
        }
        return resolveVerse(request);
      });
    renderApp(repository);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: /^原位:/ }));
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 1: ONE John 1:1 actual text",
      })[0],
    );
    await waitFor(() =>
      expect(
        resolveSpy.mock.calls.some(
          ([request]) => request.requestedVerseNumber === 1,
        ),
      ).toBe(true),
    );
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Verse 2: ONE John 1:2 actual text",
      })[0],
    );
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", {
          name: "Verse 2: ONE John 1:2 actual text",
        })[1],
      ).toHaveAttribute("aria-pressed", "true"),
    );
    delayedVerseOne.resolve(
      await resolveVerse({
        workCode: "ONE",
        absoluteChapterNumber: 998,
        requestedVerseNumber: 1,
      }),
    );
    await waitFor(() =>
      expect(
        screen.getAllByRole("button", {
          name: "Verse 2: ONE John 1:2 actual text",
        })[1],
      ).toHaveAttribute("aria-pressed", "true"),
    );
  });

  it("keeps a failed pair replay atomic and leaves its timeline cursor unchanged", async () => {
    const repository = new SyntheticBibleRepository();
    renderApp(repository);
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1001");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 4:1 actual text",
    });
    await waitFor(() =>
      expect(
        within(
          screen.getByRole("group", {
            name: "Comparison history entries",
          }),
        ).getAllByRole("button", { name: /^History entry/ }),
      ).toHaveLength(3),
    );
    const originalGetChapterByAbsoluteNumber =
      repository.getChapterByAbsoluteNumber.bind(repository);
    const getChapterByAbsoluteNumber = vi.spyOn(
      repository,
      "getChapterByAbsoluteNumber",
    ).mockImplementation(async (workCode, absoluteChapterNumber) => {
      if (absoluteChapterNumber === 998) {
        throw new Error("injected replay failure");
      }
      return originalGetChapterByAbsoluteNumber(workCode, absoluteChapterNumber);
    });
    expect(getChapterByAbsoluteNumber).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    expect(
      await screen.findByText("History replay failed: injected replay failure"),
    ).toBeTruthy();
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1000");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1001");
    const currentEntry = screen.getByRole("group", {
      name: "Comparison history entries",
    }).querySelector('[aria-current="true"]');
    expect(currentEntry).toHaveAccessibleName(/^History entry 3:/);
  });

  it("does not let a stale replay overwrite a newer semantic transition", async () => {
    const repository = new SyntheticBibleRepository();
    const delay = deferred<void>();
    const getChapter = repository.getChapterByAbsoluteNumber.bind(repository);
    const getChapterByAbsoluteNumber = vi.spyOn(
      repository,
      "getChapterByAbsoluteNumber",
    );
    getChapterByAbsoluteNumber.mockImplementation(async (workCode, absolute) => {
      if (absolute === 998) await delay.promise;
      return getChapter(workCode, absolute);
    });
    renderApp(repository);
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1001");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 4:1 actual text",
    });
    await waitFor(() =>
      expect(
        within(
          screen.getByRole("group", {
            name: "Comparison history entries",
          }),
        ).getAllByRole("button", { name: /^History entry/ }),
      ).toHaveLength(3),
    );

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(getChapterByAbsoluteNumber).toHaveBeenCalledWith("ONE", 998),
    );
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1010");
    delay.resolve();
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 13:1 actual text",
    });
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1010");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1001");
  });

  it("allows a newer History replay to supersede an older pending replay", async () => {
    const repository = new SyntheticBibleRepository();
    const delay = deferred<void>();
    const getChapter = repository.getChapterByAbsoluteNumber.bind(repository);
    const getChapterByAbsoluteNumber = vi
      .spyOn(repository, "getChapterByAbsoluteNumber")
      .mockImplementation(async (workCode, absolute) => {
        if (absolute === 998) await delay.promise;
        return getChapter(workCode, absolute);
      });
    renderApp(repository);
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1001");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 4:1 actual text",
    });
    await waitForHistoryEntries(3);

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(getChapterByAbsoluteNumber).toHaveBeenCalledWith("ONE", 998),
    );
    fireEvent.click(
      within(
        screen.getByRole("group", {
          name: "Comparison history entries",
        }),
      ).getByRole("button", { name: /^History entry 1:/ }),
    );
    await waitFor(() =>
      expect(getChapterByAbsoluteNumber).toHaveBeenCalledTimes(3),
    );
    delay.resolve();

    await waitFor(() => {
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");
    });
    await waitForHistoryEntries(3);
    expect(
      screen.getByRole("group", {
        name: "Comparison history entries",
      }).querySelector('[aria-current="true"]'),
    ).toHaveAccessibleName(/^History entry 1:/);
  });

  it("invalidates pending replay work when Swap becomes the newer user transition", async () => {
    const repository = new SyntheticBibleRepository();
    const delay = deferred<void>();
    const getChapter = repository.getChapterByAbsoluteNumber.bind(repository);
    const getChapterByAbsoluteNumber = vi
      .spyOn(repository, "getChapterByAbsoluteNumber")
      .mockImplementation(async (workCode, absolute) => {
        if (absolute === 998) await delay.promise;
        return getChapter(workCode, absolute);
      });
    renderApp(repository);
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    commitAbsoluteChapter(screen.getByLabelText("right Absolute chapter"), "1001");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 4:1 actual text",
    });
    await waitForHistoryEntries(3);

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(getChapterByAbsoluteNumber).toHaveBeenCalledWith("ONE", 998),
    );
    fireEvent.click(screen.getByRole("button", { name: "交换" }));
    await waitFor(() => {
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1001");
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1000");
    });
    delay.resolve();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "left comparison base" }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1001");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1000");
  });

  it("preserves same-Chapter scroll on replay and moves different-Chapter replay to the top", async () => {
    renderApp();
    await waitForInitialVerses();
    await waitForHistoryEntries(1);
    commitAbsoluteChapter(await screen.findByLabelText("left Absolute chapter"), "1001");
    await screen.findByRole("button", {
      name: "Verse 16: ONE John 4:16 actual text",
    });
    const passage = screen.getByLabelText(
      "left Scripture passage",
    ) as HTMLDivElement;
    passage.scrollTop = 320;
    fireEvent.click(
      screen.getByRole("button", {
        name: "Verse 14: ONE John 4:14 actual text",
      }),
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Verse 16: ONE John 4:16 actual text",
      }),
    );
    await waitForHistoryEntries(4);
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Back in comparison history" }),
      ).toBeEnabled(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(
        screen.getByRole("button", {
          name: "Verse 14: ONE John 4:14 actual text",
        }),
      ).toHaveAttribute("aria-pressed", "true"),
    );
    expect(passage.scrollTop).toBe(320);

    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1001"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Back in comparison history" }));
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998"),
    );
    await waitFor(() => expect(passage.scrollTop).toBe(0));
  });

  it("waits for successful hydration before capturing or saving initial History", async () => {
    const pending = deferred<HistoryPersistenceLoadResult>();
    const persistence = new TestHistoryPersistence(() => pending.promise);
    renderApp(new SyntheticBibleRepository(), persistence);

    expect(
      screen.getAllByRole("status").some((status) =>
        status.textContent?.includes("Loading comparison History"),
      ),
    ).toBe(true);
    expect(persistence.saved).toHaveLength(0);

    pending.resolve({ status: "missing" });
    await waitForInitialVerses();
    await waitFor(() => expect(persistence.saved).toHaveLength(1));
    expect(persistence.saved[0].entries).toHaveLength(1);
    expect(persistence.saved[0].entries[0].cause).toEqual({ type: "initial" });
  });

  it("restores a persisted cursor and does not append another startup S0", async () => {
    let timeline = createHistoryTimeline();
    timeline = pushHistory(timeline, historyDraft("s0", 998));
    timeline = pushHistory(timeline, historyDraft("s1", 1000));
    timeline = pushHistory(timeline, historyDraft("s2", 1010, 190));
    timeline = timeline.back();
    const persistence = new TestHistoryPersistence(async () => ({
      status: "loaded",
      timeline,
    }));

    renderApp(new SyntheticBibleRepository(), persistence);
    await waitFor(() =>
      expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1000"),
    );
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1000");
    await waitForHistoryEntries(3);
    expect(
      screen.getByRole("group", { name: "Comparison history entries" })
        .querySelector('[aria-current="true"]'),
    ).toHaveAccessibleName(/^History entry 2:/);
    expect(persistence.saved).toHaveLength(0);
  });

  it("keeps History unavailable after load failure and retries hydration safely", async () => {
    let loads = 0;
    const persistence = new TestHistoryPersistence(async () => {
      loads += 1;
      if (loads === 1) throw new Error("storage read failed");
      return { status: "missing" };
    });
    renderApp(new SyntheticBibleRepository(), persistence);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "storage read failed",
    );
    expect(persistence.saved).toHaveLength(0);
    fireEvent.click(screen.getByRole("button", { name: "Retry History loading" }));
    await waitForInitialVerses();
    await waitFor(() => expect(persistence.saved).toHaveLength(1));
    expect(loads).toBe(2);
  });

  it("keeps the current History snapshot unsaved after write failure and restores durable status on retry", async () => {
    let writes = 0;
    const persistence = new TestHistoryPersistence(
      async () => ({ status: "missing" }),
      async () => {
        writes += 1;
        if (writes === 2) throw new Error("quota exceeded");
      },
    );
    renderApp(new SyntheticBibleRepository(), persistence);
    await waitForInitialVerses();
    await waitFor(() => expect(persistence.saved).toHaveLength(1));
    const durableS1 = persistence.saved[0];

    commitAbsoluteChapter(screen.getByLabelText("left Absolute chapter"), "1000");
    await screen.findByRole("button", {
      name: "Verse 1: ONE John 3:1 actual text",
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "quota exceeded",
    );
    await waitForHistoryEntries(2);
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("1000");
    expect(persistence.saved).toHaveLength(1);
    expect(persistence.saved[0]).toBe(durableS1);
    expect(
      screen.getByRole("button", { name: /History entry 2:.*1000/ }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Retry History save" }));
    await waitFor(() =>
      expect(screen.queryByText(/Comparison History is not saved/)).toBeNull(),
    );
    expect(writes).toBe(3);
    expect(persistence.saved).toHaveLength(2);
    expect(persistence.saved[1].entries).toHaveLength(2);
    expect(persistence.saved[1].current()?.left.absoluteChapterNumber).toBe(
      1000,
    );
  });
});

describe("Formula Index workspace navigation", () => {
  it("keeps all workspace choices in one ordered navigation with one active page", async () => {
    renderApp();
    await waitForInitialVerses();

    const navigation = screen.getByRole("navigation", { name: "主要工作区" });
    const workspaceButtons = within(navigation).getAllByRole("button");
    expect(workspaceButtons.map((button) => button.textContent)).toEqual([
      "阅读与比较",
      "全书搜索",
      "公式索引",
    ]);

    const expectActiveWorkspace = (name: string) => {
      expect(
        within(navigation).getAllByRole("button", { current: "page" }),
      ).toHaveLength(1);
      expect(within(navigation).getByRole("button", { name, current: "page" }))
        .toHaveClass("active");
    };

    expectActiveWorkspace("阅读与比较");
    fireEvent.click(workspaceButtons[1]);
    expectActiveWorkspace("全书搜索");
    fireEvent.click(workspaceButtons[2]);
    expectActiveWorkspace("公式索引");
    fireEvent.click(workspaceButtons[0]);
    expectActiveWorkspace("阅读与比较");
  });

  it("opens the Formula Index shell and restores the comparison workspace", async () => {
    renderApp();
    await waitForInitialVerses();

    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    expect(await screen.findByRole("heading", { name: "公式索引" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "公式索引" }))
      .toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("region", { name: "公式索引工作区" })).toBeInTheDocument();
    expect(screen.getByText("公式目录读取能力尚未配置。")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    expect(screen.getByRole("heading", { name: "经文双栏比较" })).toBeInTheDocument();
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
  });

  it("opens n+644 CUVS/CUVS as Reading and Comparison from the Formula workspace", async () => {
    const formula: ThemeFormula = {
      id: "formula-translation-n-plus-644",
      expression: "n+644",
      title: "n+644 Chapter Pair",
      summary: "Synthetic app integration formula.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: [],
    };
    const pair: FormulaChapterPairEvaluation = {
      id: "n644-2-kings-1-mark-1",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 314 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision:mark-2kings-1-16:3",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic app integration",
      sharedThemeCount: 7,
    };
    const detail: FormulaChapterPairDetail = {
      evaluation: pair,
      chapterDetail: {
        chapterThemeId: "chapter-one",
        sequenceNo: 1,
        themeName: "Synthetic theme",
        themeShortLabel: "Synthetic",
        commonQuestion: "Question",
        compactQuestion: "Question",
        boundaryCounterevidence: null,
        researchStatus: "STRONG_CANDIDATE",
        memberContent: [],
        displayOrder: 1,
        sourceSheet: "01",
        sourceRow: 2,
        steps: [],
        notes: [],
        incomingTransitions: [],
        outgoingTransitions: [],
      },
    };
    const formulaIndexCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    const chapterPairCapability: FormulaChapterPairCapability = {
      listEvaluations: vi.fn(async () => [pair]),
      getCoverageSummary: vi.fn(async () => ({
        registeredPairs: 1,
        evaluatedPairs: 1,
        effectivePairs: 1,
        partialPairs: 0,
        noLinkObservedPairs: 0,
        unexaminedPairs: 0,
        contestedPairs: 0,
      })),
      getPairDetail: vi.fn(async () => detail),
    };
    const cuvsWork: BibleWork = { ...WORKS[0]!, code: "CUVS", name: "CUVS" };
    const repository = new SyntheticBibleRepository({ works: [cuvsWork] });

    render(
      <App
        repository={repository}
        historyPersistence={NO_HISTORY}
        researchService={new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID())}
        formulaIndexCapability={formulaIndexCapability}
        formulaChapterPairCapability={chapterPairCapability}
      />,
    );

    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("CUVS"));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    fireEvent.click(await screen.findByRole("button", { name: /n\+644 Chapter Pair/ }));
    fireEvent.click(await screen.findByRole("button", { name: /列王记下 1/ }));
    fireEvent.click(await screen.findByRole("button", { name: "在阅读与比较中打开" }));

    expect(await screen.findByRole("heading", { name: "经文双栏比较" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("CUVS"));
    await waitFor(() => expect(screen.getByLabelText("right Work")).toHaveValue("CUVS"));
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("314");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("958");
  });

  it("completes the n+644 Formula-to-Research round trip and opens exact CUVS chapters", async () => {
    const formula: ThemeFormula = {
      id: "formula-translation-n-plus-644",
      expression: "n+644",
      title: "n+644 Chapter Pair",
      summary: "Synthetic app integration formula.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: [],
    };
    const pair: FormulaChapterPairEvaluation = {
      id: "n644-2-kings-1-mark-1",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 314 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision:mark-2kings-1-16:3",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic app integration",
      sharedThemeCount: 7,
    };
    const detail: FormulaChapterPairDetail = {
      evaluation: pair,
      chapterDetail: {
        chapterThemeId: "chapter-one",
        sequenceNo: 1,
        themeName: "Synthetic theme",
        themeShortLabel: "Synthetic",
        commonQuestion: "Question",
        compactQuestion: null,
        boundaryCounterevidence: null,
        researchStatus: "STRONG_CANDIDATE",
        memberContent: [],
        displayOrder: 1,
        sourceSheet: "01",
        sourceRow: 2,
        steps: Array.from({ length: 7 }, (_, index) => ({
          themeStepId: `step-${index + 1}`,
          rowType: "STEP",
          sourceRowType: "STEP",
          stepNo: index + 1,
          focus: `Synthetic claim ${index + 1}`,
          correspondence: `Synthetic correspondence ${index + 1}`,
          strengthCode: "INSUFFICIENT_EVIDENCE",
          strengthLabel: "证据不足",
          anomaly: null,
          interpretation: `Synthetic comparison ${index + 1}`,
          displayOrder: index + 1,
          memberContent: [
            {
              stepMemberId: `left-${index + 1}`,
              memberId: "chapter:2kings",
              sourceReference: "王下1全章",
              observation: `Left observation ${index + 1}`,
              referenceKind: "WHOLE_CHAPTER",
              anchors: [],
            },
            {
              stepMemberId: `right-${index + 1}`,
              memberId: "chapter:mark",
              sourceReference: "可1全章",
              observation: `Right observation ${index + 1}`,
              referenceKind: "WHOLE_CHAPTER",
              anchors: [],
            },
          ],
        })),
        notes: [],
        incomingTransitions: [],
        outgoingTransitions: [],
      },
    };
    const formulaIndexCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    const chapterPairCapability: FormulaChapterPairCapability = {
      listEvaluations: vi.fn(async () => [pair]),
      getCoverageSummary: vi.fn(async () => ({
        registeredPairs: 1,
        evaluatedPairs: 1,
        effectivePairs: 1,
        partialPairs: 0,
        noLinkObservedPairs: 0,
        unexaminedPairs: 0,
        contestedPairs: 0,
      })),
      getPairDetail: vi.fn(async () => detail),
    };
    const cuvsWork: BibleWork = { ...WORKS[0]!, code: "CUVS", name: "CUVS" };
    const repository = new SyntheticBibleRepository({ works: [cuvsWork] });
    const history = new TestHistoryPersistence(async () => ({ status: "missing" }));
    const dataset = {
      datasetId: "dataset:mark-2kings-1-16",
      datasetCode: "MARK_2KINGS_01_16",
      title: "Mark 2 Kings 1-16",
      currentRevision: {
        revisionId: "revision:mark-2kings-1-16:3",
        revisionNumber: 3,
        publicationStatus: "PUBLISHED" as const,
        sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
        sourceFileName: "source.xlsx",
        sourceProvider: "Test",
        sourceFileHash: "source",
        importerVersion: "1",
        contentHash: "content",
        parentRevisionId: null,
        supersedesRevisionId: null,
      },
    };
    const themeReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({
        dataset,
        members: [],
        chapters: Array.from({ length: 16 }, (_, index) => ({
          chapterThemeId: `chapter-${index + 1}`,
          sequenceNo: index + 1,
          themeName: `Synthetic theme ${index + 1}`,
          themeShortLabel: `Theme ${index + 1}`,
          commonQuestion: "Question",
          compactQuestion: null,
          boundaryCounterevidence: null,
          researchStatus: "STRONG_CANDIDATE",
          memberContent: [],
        })),
        transitions: [],
      })),
      loadChapter: vi.fn(async (_datasetId, sequenceNo) => ({
        ...detail.chapterDetail,
        chapterThemeId: `chapter-${sequenceNo}`,
        sequenceNo,
        themeName: `Synthetic theme ${sequenceNo}`,
        themeShortLabel: `Theme ${sequenceNo}`,
        steps: sequenceNo === 2
          ? detail.chapterDetail.steps.map((step, index) => ({ ...step, themeStepId: `theme-2-step-${index + 1}`, focus: `Theme 2 step ${index + 1}`, displayOrder: index + 1 }))
          : detail.chapterDetail.steps,
      })),
      listNotes: vi.fn(async () => []),
    };

    render(
      <App
        repository={repository}
        historyPersistence={history}
        researchService={new ResearchService(EMPTY_RESEARCH, () => crypto.randomUUID())}
        formulaIndexCapability={formulaIndexCapability}
        formulaChapterPairCapability={chapterPairCapability}
        themeChainReader={themeReader}
      />,
    );

    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("CUVS"));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    fireEvent.click(await screen.findByRole("radio", { name: "n+644" }));
    const themeChains = within(await screen.findByRole("region", { name: "Theme Chain 列表" }));
    fireEvent.click(await themeChains.findByRole("button", { name: /列王记下 1.*马可福音 1/ }));
    const historyWritesBeforeResearch = history.saved.length;
    expect(screen.queryByRole("button", { name: "打开主题关系研究" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "返回公式索引" })).not.toBeInTheDocument();
    await waitFor(() =>
      expect(within(screen.getByRole("region", { name: "全部章节主题" })).getAllByRole("button")).toHaveLength(16)
    );
    expect(screen.getByRole("button", { name: /01 Synthetic theme 1/ })).toHaveAttribute("aria-current", "true");
    expect((await screen.findAllByRole("button", { name: /Synthetic claim 1/ })).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole("button", { name: /02 Synthetic theme 2/ }));
    expect((await screen.findAllByRole("button", { name: /Theme 2 step 1/ })).length).toBeGreaterThan(0);
    expect(screen.queryByRole("region", { name: "Reviewed 主题链公式工作区" })).not.toBeInTheDocument();
    expect(history.saved.length).toBe(historyWritesBeforeResearch);
    expect(screen.getByRole("radio", { name: "n+644" }))
      .toHaveAttribute("aria-checked", "true");
    expect(await themeChains.findByRole("button", { name: /列王记下 1.*马可福音 1/ }))
      .toHaveAttribute("aria-current", "true");
    expect(history.saved.length).toBe(historyWritesBeforeResearch);

    fireEvent.click(screen.getByRole("button", { name: "在阅读与比较中打开" }));
    expect(await screen.findByRole("heading", { name: "经文双栏比较" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText("left Work")).toHaveValue("CUVS"));
    await waitFor(() => expect(screen.getByLabelText("right Work")).toHaveValue("CUVS"));
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("314");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("958");
  });

  it("restores Formula Index selections and tab from the App-owned session", async () => {
    const formula: ThemeFormula = {
      id: "formula-session",
      expression: "N+644",
      title: "Session formula",
      summary: "Session summary.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-session"],
    };
    const project: ThemeChainProject = {
      id: "project-session",
      formulaId: formula.id,
      title: "Session project",
      summary: "Session project summary.",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "" },
      publicationStatus: "published-partial",
      currentRevisionId: null,
    };
    const formulaIndexCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => null),
    };

    renderFormulaIndexApp(formulaIndexCapability);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByRole("button", { name: /Session formula/ });
    await screen.findByText("此项目尚无已发布 Revision。");
    fireEvent.click(screen.getByRole("button", { name: /Session project/ }));
    fireEvent.click(screen.getByRole("tab", { name: "比较" }));

    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    expect(screen.getByRole("heading", { name: "经文双栏比较" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));

    expect(await screen.findByRole("button", { name: /Session formula/ }))
      .toHaveAttribute("aria-current", "true");
    expect(await screen.findByRole("button", { name: /Session project/ }))
      .toHaveAttribute("aria-current", "true");
    await screen.findByText("此项目尚无已发布 Revision。");
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
    expect(formulaIndexCapability.getPublishedRevision).toHaveBeenCalledTimes(2);
  });

  it("restores the second selected Node across an App workspace round trip while Revision revalidation completes", async () => {
    const formula: ThemeFormula = {
      id: "formula-round-trip",
      expression: "N+644",
      title: "Round-trip formula",
      summary: "Round-trip summary.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-round-trip"],
    };
    const project: ThemeChainProject = {
      id: "project-round-trip",
      formulaId: formula.id,
      title: "Round-trip project",
      summary: "Round-trip project summary.",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "" },
      publicationStatus: "published-partial",
      currentRevisionId: "revision-round-trip",
    };
    const firstNode: ThemeChainNode = {
      id: "node-round-one",
      order: 1,
      title: "Round node one",
      explanation: "First.",
      references: [{
        workCode: "TWO",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        verseStart: 1,
        verseEnd: 1,
      }],
      relationToPrevious: "origin",
      evidenceStatus: "observation",
    };
    const secondNode: ThemeChainNode = {
      id: "node-round-two",
      order: 2,
      title: "Round node two",
      explanation: "Second.",
      references: [{
        workCode: "TWO",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        verseStart: 2,
        verseEnd: 4,
      }],
      relationToPrevious: "development",
      evidenceStatus: "supported",
    };
    const revision: PublishedThemeChainRevision = {
      id: "revision-round-trip",
      projectId: project.id,
      revisionNumber: 1,
      detail: {
        projectId: project.id,
        title: project.title,
        summary: "Round-trip revision.",
        nodes: [firstNode, secondNode],
        branches: [],
        comparisons: [{
          id: "comparison-round-trip",
          subject: { kind: "node", nodeId: secondNode.id },
          left: { label: "Round left", references: [firstNode.references[0]!] },
          right: { label: "Round right", references: [secondNode.references[0]!] },
          detail: {
            sharedQuestion: "Round-trip comparison question",
            leftSubject: "Round left subject",
            rightSubject: "Round right subject",
            leftAction: "Round left action",
            rightAction: "Round right action",
            leftObject: "Round left object",
            rightObject: "Round right object",
            leftStateChange: "Round left state",
            rightStateChange: "Round right state",
            leftGodRelationshipChange: null,
            rightGodRelationshipChange: null,
            relationship: "same-direction",
            conclusion: "Round-trip authored conclusion",
          },
          assessment: "supported",
          evidenceStatus: "supported",
        }],
      },
      coverage: project.coverage,
      attribution: [],
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "accepted-as-partial",
        note: "Accepted.",
      },
      contentHash: "sha256:round-trip",
    };
    let revisionReadCount = 0;
    let resolveRevalidation!: (value: PublishedThemeChainRevision) => void;
    const revalidation = new Promise<PublishedThemeChainRevision>((resolve) => {
      resolveRevalidation = resolve;
    });
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(() => {
        revisionReadCount += 1;
        return revisionReadCount === 1
          ? Promise.resolve(revision)
          : revalidation;
      }),
    };

    const history = new TestHistoryPersistence(async () => ({ status: "missing" }));
    renderFormulaIndexApp(capability, history);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByRole("button", { name: "2 · Round node two" });
    fireEvent.click(screen.getByRole("button", { name: "2 · Round node two" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "2 · Round node two" }))
        .toHaveAttribute("aria-current", "true"),
    );
    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(await screen.findByText("Round-trip comparison question")).toBeInTheDocument();
    const historyCountBeforeRoundTrip = history.saved.length;

    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByText("正在读取已发布 Revision…");
    resolveRevalidation(revision);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "2 · Round node two" }))
        .toHaveAttribute("aria-current", "true"),
    );
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("Round-trip comparison question")).toBeInTheDocument();
    expect(history.saved.length).toBe(historyCountBeforeRoundTrip);
    expect(screen.getByRole("button", { name: "1 · Round node one" }))
      .not.toHaveAttribute("aria-current");
    fireEvent.click(screen.getByRole("tab", { name: "经文" }));
    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "经文" })).toHaveAttribute("aria-selected", "true"),
    );
    expect(screen.getByRole("button", { name: "2 · Round node two" }))
      .toHaveAttribute("aria-current", "true");
    expect(history.saved.length).toBe(historyCountBeforeRoundTrip);
  });

  it("restores a selected Branch across an App workspace round trip", async () => {
    const formula: ThemeFormula = {
      id: "formula-branch-round-trip",
      expression: "N+644",
      title: "Branch round-trip formula",
      summary: "Branch round-trip summary.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-branch-round-trip"],
    };
    const project: ThemeChainProject = {
      id: "project-branch-round-trip",
      formulaId: formula.id,
      title: "Branch round-trip project",
      summary: "Branch round-trip project summary.",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "" },
      publicationStatus: "published-partial",
      currentRevisionId: "revision-branch-round-trip",
    };
    const node: ThemeChainNode = {
      id: "node-branch-round-trip",
      order: 1,
      title: "Branch round-trip node",
      explanation: "Branch round-trip explanation.",
      references: [{
        workCode: "TWO",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        verseStart: 1,
        verseEnd: 3,
      }],
      relationToPrevious: "origin",
      evidenceStatus: "supported",
    };
    const branch: ThemeChainBranch = {
      id: "branch-round-trip",
      parentNodeId: node.id,
      title: "Selected branch",
      references: [{
        workCode: "TWO",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        verseStart: 4,
        verseEnd: 6,
      }],
      kind: "branch",
      status: "attached",
      observation: "Selected branch observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "supported",
      comparisonId: null,
    };
    const revision: PublishedThemeChainRevision = {
      id: "revision-branch-round-trip",
      projectId: project.id,
      revisionNumber: 1,
      detail: {
        projectId: project.id,
        title: project.title,
        summary: "Branch round-trip revision.",
        nodes: [node],
        branches: [branch],
        comparisons: [],
      },
      coverage: project.coverage,
      attribution: [],
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "accepted-as-partial",
        note: "Accepted.",
      },
      contentHash: "sha256:branch-round-trip",
    };
    let revisionReadCount = 0;
    let resolveRevalidation!: (value: PublishedThemeChainRevision) => void;
    const revalidation = new Promise<PublishedThemeChainRevision>((resolve) => {
      resolveRevalidation = resolve;
    });
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(() => {
        revisionReadCount += 1;
        return revisionReadCount === 1
          ? Promise.resolve(revision)
          : revalidation;
      }),
    };

    renderFormulaIndexApp(capability);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByRole("button", { name: "研究细节：1 已接" });
    fireEvent.click(screen.getByRole("button", { name: "研究细节：1 已接" }));
    fireEvent.click(screen.getByRole("button", { name: "Selected branch" }));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Selected branch" }))
        .toHaveAttribute("aria-current", "true"),
    );

    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByText("正在读取已发布 Revision…");
    resolveRevalidation(revision);
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Selected branch" }))
        .toHaveAttribute("aria-current", "true"),
    );
    expect(screen.getByRole("button", { name: "1 · Branch round-trip node" }))
      .not.toHaveAttribute("aria-current");
  });

  it("maps one App Branch open-right action to the complete untrimmed range", async () => {
    const formula: ThemeFormula = {
      id: "formula-branch-open",
      expression: "N+644",
      title: "Branch open formula",
      summary: "Branch open summary.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-branch-open"],
    };
    const project: ThemeChainProject = {
      id: "project-branch-open",
      formulaId: formula.id,
      title: "Branch open project",
      summary: "Branch open project summary.",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "" },
      publicationStatus: "published-partial",
      currentRevisionId: "revision-branch-open",
    };
    const node: ThemeChainNode = {
      id: "node-branch-open",
      order: 1,
      title: "Branch open node",
      explanation: "Branch open explanation.",
      references: [{
        workCode: "TWO",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        verseStart: 1,
        verseEnd: 3,
      }],
      relationToPrevious: "origin",
      evidenceStatus: "supported",
    };
    const branchReference = {
      workCode: "TWO",
      bookNumber: 1,
      chapterNumber: 1,
      absoluteChapterNumber: 998,
      verseStart: 14,
      verseEnd: 20,
    };
    const branch: ThemeChainBranch = {
      id: "branch-open",
      parentNodeId: node.id,
      title: "Open branch",
      references: [branchReference],
      kind: "branch",
      status: "attached",
      observation: "Open branch observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "supported",
      comparisonId: null,
    };
    const revision: PublishedThemeChainRevision = {
      id: "revision-branch-open",
      projectId: project.id,
      revisionNumber: 1,
      detail: {
        projectId: project.id,
        title: project.title,
        summary: "Branch open revision.",
        nodes: [node],
        branches: [branch],
        comparisons: [],
      },
      coverage: project.coverage,
      attribution: [],
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "accepted-as-partial",
        note: "Accepted.",
      },
      contentHash: "sha256:branch-open",
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };
    const history = new TestHistoryPersistence(async () => ({ status: "missing" }));

    renderFormulaIndexApp(capability, history);
    await waitForInitialVerses();
    await waitFor(() => expect(history.saved).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByRole("button", { name: "研究细节：1 已接" });
    fireEvent.click(screen.getByRole("button", { name: "研究细节：1 已接" }));
    fireEvent.click(screen.getByRole("button", { name: "Open branch" }));
    fireEvent.click(screen.getByRole("button", {
      name: /在右侧打开：TWO · 书卷 1 · 1:14–20/,
    }));

    await waitFor(() => expect(history.saved).toHaveLength(2));
    expect(screen.getByRole("heading", { name: "经文双栏比较" })).toBeInTheDocument();
    expect(history.saved.at(-1)?.current()).toMatchObject({
      left: {
        workCode: "ONE",
        absoluteChapterNumber: 998,
        requestedVerseRange: null,
      },
      right: {
        workCode: "TWO",
        absoluteChapterNumber: 998,
        requestedVerseRange: { verseStart: 14, verseEnd: 20 },
      },
    });
  });

  it("maps App open-left/open-right actions to complete isolated pane ranges", async () => {
    const formula: ThemeFormula = {
      id: "formula-open",
      expression: "N+644",
      title: "Open formula",
      summary: "Open summary.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-open"],
    };
    const project: ThemeChainProject = {
      id: "project-open",
      formulaId: formula.id,
      title: "Open project",
      summary: "Open project summary.",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "" },
      publicationStatus: "published-partial",
      currentRevisionId: "revision-open",
    };
    const node: ThemeChainNode = {
      id: "node-open",
      order: 1,
      title: "Open node",
      explanation: "Open range.",
      references: [{
        workCode: "TWO",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        verseStart: 2,
        verseEnd: 4,
      }],
      relationToPrevious: "origin",
      evidenceStatus: "supported",
    };
    const revision: PublishedThemeChainRevision = {
      id: "revision-open",
      projectId: project.id,
      revisionNumber: 1,
      detail: {
        projectId: project.id,
        title: project.title,
        summary: "Open revision.",
        nodes: [node],
        branches: [],
        comparisons: [],
      },
      coverage: project.coverage,
      attribution: [],
      review: {
        structuralReviewPassed: true,
        editorialReviewPassed: true,
        decision: "accepted-as-partial",
        note: "Accepted.",
      },
      contentHash: "sha256:open",
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };
    const history = new TestHistoryPersistence(async () => ({ status: "missing" }));

    renderFormulaIndexApp(capability, history);
    await waitForInitialVerses();
    await waitFor(() => expect(history.saved).toHaveLength(1));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByRole("button", { name: "在左侧打开" });

    fireEvent.click(screen.getByRole("button", { name: "在左侧打开" }));
    await waitFor(() => expect(history.saved).toHaveLength(2));
    expect(screen.getByRole("heading", { name: "经文双栏比较" })).toBeInTheDocument();
    const left = within(screen.getByLabelText("left Scripture passage"));
    const right = within(screen.getByLabelText("right Scripture passage"));
    expect(await left.findByText("Requested verses 2–4")).toBeVisible();
    expect(left.getAllByRole("button", { name: /in requested range/ }).length)
      .toBeGreaterThanOrEqual(2);
    expect(right.queryByText(/Requested verses/)).not.toBeInTheDocument();
    expect(history.saved.at(-1)?.current()).toMatchObject({
      left: {
        workCode: "TWO",
        absoluteChapterNumber: 998,
        requestedVerseRange: { verseStart: 2, verseEnd: 4 },
      },
      right: {
        workCode: "ONE",
        absoluteChapterNumber: 998,
        requestedVerseRange: null,
      },
    });

    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByRole("button", { name: "在右侧打开" });
    fireEvent.click(screen.getByRole("button", { name: "在右侧打开" }));
    await waitFor(() => expect(history.saved).toHaveLength(3));
    expect(history.saved.at(-1)?.current()).toMatchObject({
      left: {
        workCode: "TWO",
        absoluteChapterNumber: 998,
        requestedVerseRange: { verseStart: 2, verseEnd: 4 },
      },
      right: {
        workCode: "TWO",
        absoluteChapterNumber: 998,
        requestedVerseRange: { verseStart: 2, verseEnd: 4 },
      },
    });
  });

  it("restores the directory query and reapplies it after workspace switching", async () => {
    const formula: ThemeFormula = {
      id: "formula-query",
      expression: "N+644",
      title: "Query formula",
      summary: "Query summary.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: [],
    };
    const listFormulas = vi.fn(async () => [formula]);
    const capability: FormulaIndexCapability = {
      listFormulas,
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    renderFormulaIndexApp(capability);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByRole("button", { name: /Query formula/ });
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "query restored" },
    });
    await waitFor(() =>
      expect(listFormulas).toHaveBeenLastCalledWith({
        query: "query restored",
        publicationStatus: "all",
        completeness: "all",
      }, expect.any(AbortSignal)),
    );

    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));

    expect(await screen.findByRole("searchbox")).toHaveValue("query restored");
    await waitFor(() =>
      expect(listFormulas).toHaveBeenLastCalledWith({
        query: "query restored",
        publicationStatus: "all",
        completeness: "all",
      }, expect.any(AbortSignal)),
    );
  });

  it("restores publication and completeness filters after workspace switching", async () => {
    const listFormulas = vi.fn(async () => []);
    const capability: FormulaIndexCapability = {
      listFormulas,
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    renderFormulaIndexApp(capability);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    await screen.findByText("没有符合条件的公式。");
    fireEvent.change(screen.getByLabelText("发布状态"), {
      target: { value: "published-partial" },
    });
    fireEvent.change(screen.getByLabelText("覆盖完成度"), {
      target: { value: "partial" },
    });
    await waitFor(() =>
      expect(listFormulas).toHaveBeenLastCalledWith({
        query: "",
        publicationStatus: "published-partial",
        completeness: "partial",
      }, expect.any(AbortSignal)),
    );

    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));

    expect(screen.getByLabelText("发布状态")).toHaveValue("published-partial");
    expect(screen.getByLabelText("覆盖完成度")).toHaveValue("partial");
    await waitFor(() =>
      expect(listFormulas).toHaveBeenLastCalledWith({
        query: "",
        publicationStatus: "published-partial",
        completeness: "partial",
      }, expect.any(AbortSignal)),
    );
  });

  it("restores a nondefault Formula and Project after workspace switching", async () => {
    const firstFormula: ThemeFormula = {
      id: "formula-first",
      expression: "N+644",
      title: "First formula",
      summary: "First summary.",
      sourceScopes: [],
      targetScopes: [],
      status: "active",
      projectIds: ["project-first"],
    };
    const secondFormula: ThemeFormula = {
      ...firstFormula,
      id: "formula-second",
      expression: "N+737",
      title: "Second formula",
      projectIds: ["project-second"],
    };
    const firstProject: ThemeChainProject = {
      id: "project-first",
      formulaId: firstFormula.id,
      title: "First project",
      summary: "First project summary.",
      declaredScopes: [],
      coverage: { completeness: "partial", claims: [], coverageNote: "" },
      publicationStatus: "published-partial",
      currentRevisionId: null,
    };
    const secondProject: ThemeChainProject = {
      ...firstProject,
      id: "project-second",
      formulaId: secondFormula.id,
      title: "Second project",
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [firstFormula, secondFormula]),
      listProjects: vi.fn(async (formulaId) =>
        formulaId === secondFormula.id ? [secondProject] : [firstProject],
      ),
      getPublishedRevision: vi.fn(async () => null),
    };

    renderFormulaIndexApp(capability);
    await waitForInitialVerses();
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    fireEvent.click(await screen.findByRole("button", { name: /Second formula/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Second project/ }));
    await screen.findByText("此项目尚无已发布 Revision。");

    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));

    expect(await screen.findByRole("button", { name: /Second formula/ }))
      .toHaveAttribute("aria-current", "true");
    expect(await screen.findByRole("button", { name: /Second project/ }))
      .toHaveAttribute("aria-current", "true");
  });
});

describe("Scripture Search workspace round trip", () => {
  it("preserves the search preview across Comparison and does not re-run the query", async () => {
    const repository = new SyntheticBibleRepository();
    const search = vi.fn(async () => ({
      kind: "success" as const,
      results: [1, 2].map((verseNumber) => ({
        span: {
          workCode: "ONE",
          storageId: `ONE-998-${verseNumber}`,
          bookNumber: 43,
          chapterNumber: 1,
          absoluteChapterNumber: 998,
          verseNumber,
          osisId: `John.1.${verseNumber}`,
          characterStart: verseNumber - 1,
          characterLength: 4,
        },
        verseText: `ONE John 1:${verseNumber} actual text`,
        matches: [{
          characterStart: 0,
          characterLength: 4,
          characterEnd: 4,
          matchedText: "ONE ",
          captureGroups: [],
        }],
      })),
    }));
    const searchCapability: ScriptureSearchCapability = {
      listWorks: vi.fn(async () => [
        { code: "ONE", name: "Work One", compatibility: "66/1189" as const },
      ]),
      search,
    };
    const searchHistoryStore: ScriptureSearchHistoryStore = {
      load: () => ({ schema: "brm.scripture-search-history.v1", entries: [] }),
      save: () => true,
    };

    renderApp(
      repository,
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      searchCapability,
      searchHistoryStore,
    );
    await waitForInitialVerses();

    fireEvent.click(screen.getByRole("button", { name: "全书搜索" }));
    fireEvent.change(screen.getByLabelText("搜索内容"), {
      target: { value: "ONE" },
    });
    fireEvent.click(screen.getByRole("button", { name: "搜索" }));
    await waitFor(() => expect(search).toHaveBeenCalledTimes(1));

    await waitFor(() => {
      expect(document.querySelectorAll(".search-results > li")).toHaveLength(2);
    });
    const resultButtons = screen.getAllByRole("button", {
      name: /1:2/,
    });
    fireEvent.click(resultButtons[0]);

    fireEvent.click(screen.getByRole("radio", { name: "表格" }));
    expect(screen.getByRole("radio", { name: "表格" })).toBeChecked();
    expect(screen.getByRole("table")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "公式索引" }));
    fireEvent.click(screen.getByRole("button", { name: "阅读与比较" }));
    fireEvent.click(screen.getByRole("button", { name: "全书搜索" }));
    expect(screen.getByRole("radio", { name: "表格" })).toBeChecked();
    expect(screen.getByRole("table")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /在右侧打开/ }));
    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "经文双栏比较" })).toBeInTheDocument();
    });
    const previewReadsAtComparison = repository.verseReadCalls.filter(
      (call) => call === "ONE-43-1",
    ).length;

    fireEvent.click(screen.getByRole("button", { name: "全书搜索" }));
    await waitFor(() => {
      expect(screen.getByLabelText("搜索内容")).toHaveValue("ONE");
      expect(document.querySelectorAll(".search-result-table tbody tr")).toHaveLength(2);
    });
    expect(screen.getByRole("radio", { name: "表格" })).toBeChecked();
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(search).toHaveBeenCalledTimes(1);
    expect(
      repository.verseReadCalls.filter((call) => call === "ONE-43-1").length,
    ).toBe(previewReadsAtComparison);
  });
});

describe("custom candidate route persistence", () => {
  function createStore(initial: readonly string[] = []) {
    let formulas = [...initial];
    const save = vi.fn((next: readonly string[]) => {
      formulas = [...next];
      return { ok: true as const };
    });
    return {
      load: vi.fn(() => formulas),
      save,
    };
  }

  it("restores formulas across remount without navigation or selection", async () => {
    const store = createStore(["n+10"]);
    const first = renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      store,
    );
    await waitForInitialVerses();
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");
    expect(screen.getByRole("button", {
      name: /自定义公式：n\+10: absolute 1008/,
    })).toHaveAttribute("aria-pressed", "false");

    first.unmount();
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      store,
    );
    await waitForInitialVerses();
    expect(screen.getByLabelText("left Absolute chapter")).toHaveValue("998");
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");
    const remounted = screen.getByRole("button", {
      name: /自定义公式：n\+10: absolute 1008/,
    });
    expect(remounted).toHaveAttribute("aria-pressed", "false");
    fireEvent.click(remounted);
    await waitFor(() =>
      expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("1008"),
    );
    expect(remounted).toHaveAttribute("aria-pressed", "true");
  });

  it("adds and deletes formulas and saves complete normalized snapshots", async () => {
    const store = createStore();
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      store,
    );
    await waitForInitialVerses();
    const input = screen.getByRole("textbox", { name: "自定义公式" });
    const help = screen.getByText(/n 是基准绝对章号/);
    const formatHelp = screen.getByText("格式帮助");
    expect(formatHelp.closest("details")).not.toHaveAttribute("open");
    expect(help).not.toBeVisible();
    expect(input).toHaveAccessibleDescription(help.textContent);
    expect(screen.queryByRole("button", { name: /删除自定义公式/ })).not.toBeInTheDocument();

    fireEvent.click(formatHelp);
    expect(help).toBeVisible();
    fireEvent.change(input, { target: { value: "n*2" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription(/最多添加 6 条自定义路线。.*只支持 n 与整数的简单加减法。/);
    expect(help).toBeVisible();
    expect(store.save).not.toHaveBeenCalled();

    fireEvent.change(input, {
      target: { value: "n + 10" },
    });
    fireEvent.click(screen.getByRole("button", { name: "添加路线" }));
    await waitFor(() =>
      expect(screen.getByRole("button", {
        name: /自定义公式：n\+10: absolute 1008/,
      })).toBeInTheDocument(),
    );
    expect(store.save).toHaveBeenCalledWith(["n+10"]);
    const historyHelp = screen.getByText("自定义路线与 History");
    expect(historyHelp.closest("details")).not.toHaveAttribute("open");
    const historyNote = screen.getByText(/自定义公式由本地存储恢复/);
    expect(historyNote).not.toBeVisible();
    fireEvent.click(historyHelp);
    expect(historyNote).toBeVisible();

    const deleteButton = screen.getByRole("button", {
      name: "删除自定义公式 n+10",
    });
    expect(deleteButton).toHaveTextContent("×");
    expect(screen.getAllByRole("button", { name: /删除自定义公式/ })).toHaveLength(1);
    fireEvent.click(deleteButton);
    await waitFor(() =>
      expect(screen.queryByRole("button", {
        name: /自定义公式：n\+10/,
      })).not.toBeInTheDocument(),
    );
    expect(screen.queryByText("自定义路线与 History")).not.toBeInTheDocument();
    expect(store.save).toHaveBeenLastCalledWith([]);
    expect(screen.getByLabelText("right Absolute chapter")).toHaveValue("998");

    cleanup();
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      store,
    );
    await waitForInitialVerses();
    expect(screen.queryByRole("button", {
      name: /自定义公式：n\+10/,
    })).not.toBeInTheDocument();
  });

  it("keeps session changes after save failure and clears the error after success", async () => {
    let shouldFail = true;
    let formulas: readonly string[] = [];
    const store: CustomCandidateRouteStore = {
      load: () => formulas,
      save: vi.fn((next) => {
        if (shouldFail) return { ok: false, error: "blocked" };
        formulas = [...next];
        return { ok: true };
      }),
    };
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      store,
    );
    await waitForInitialVerses();
    fireEvent.change(screen.getByLabelText("自定义公式"), {
      target: { value: "+14" },
    });
    fireEvent.click(screen.getByRole("button", { name: "添加路线" }));
    expect(screen.getByRole("button", {
      name: /自定义公式：n\+14/,
    })).toBeInTheDocument();
    expect(screen.getByText("本地保存失败，本次会话仍可使用。")).toBeInTheDocument();

    shouldFail = false;
    fireEvent.click(screen.getByRole("button", {
      name: "删除自定义公式 n+14",
    }));
    await waitFor(() =>
      expect(screen.queryByText("本地保存失败，本次会话仍可使用。")).not.toBeInTheDocument(),
    );
  });

  it("does not write formulas when the store load is empty", async () => {
    const store: CustomCandidateRouteStore = {
      load: () => [],
      save: vi.fn(() => ({ ok: true })),
    };
    renderApp(
      new SyntheticBibleRepository(),
      NO_HISTORY,
      undefined,
      undefined,
      undefined,
      store,
    );
    await waitForInitialVerses();
    expect(store.save).not.toHaveBeenCalled();
  });
});
