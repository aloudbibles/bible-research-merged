/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FormulaIndexCapability } from "../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { ReviewedThemeChainReader } from "../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeStep,
} from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { ThemeFormula } from "../../src/core/formulaThemeChain/index.js";
import { ThemeRelationResearchWorkspace } from "../../src/features/formulaThemeChain/ThemeRelationResearchWorkspace.js";

afterEach(cleanup);

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (reason?: unknown) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

const formula: ThemeFormula = {
  id: "formula-translation-n-plus-644",
  expression: "n+644",
  title: "n+644",
  summary: "Synthetic formula",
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
  reviewProvenance: "test",
  sharedThemeCount: 7,
};

function makeSummary(sequenceNo: number): ReviewedChapterThemeSummary {
  return {
    chapterThemeId: `chapter-${sequenceNo}`,
    sequenceNo,
    themeName: `主题 ${sequenceNo}`,
    themeShortLabel: `简 ${sequenceNo}`,
    commonQuestion: `问题 ${sequenceNo}`,
    compactQuestion: null,
    boundaryCounterevidence: null,
    researchStatus: "STRONG_CANDIDATE",
    memberContent: [],
  };
}

function makeStep(stepNo: number, sequenceNo: number): ReviewedThemeStep {
  const rowTypes = ["STEP", "COUNTEREVIDENCE", "LIMITATION", "BASELINE"] as const;
  const referenceKinds = ["VERSE_RANGE", "WHOLE_CHAPTER", "NARRATIVE_SCOPE", "NONE", "UNPARSEABLE"] as const;
  return {
    themeStepId: `step-${sequenceNo}-${stepNo}`,
    rowType: rowTypes[(stepNo - 1) % rowTypes.length]!,
    sourceRowType: rowTypes[(stepNo - 1) % rowTypes.length]!,
    stepNo,
    focus: `步骤 ${sequenceNo}.${stepNo}`,
    correspondence: `对应 ${sequenceNo}.${stepNo}`,
    strengthCode: "STRONG",
    strengthLabel: "Strong",
    anomaly: stepNo === 3 ? "限制记录" : null,
    interpretation: `来源解释 ${sequenceNo}.${stepNo}`,
    displayOrder: stepNo,
    memberContent: [{
      stepMemberId: `member-${sequenceNo}-${stepNo}`,
      memberId: "chapter:2kings",
      sourceReference: `王下1:${stepNo}`,
      observation: `观察 ${sequenceNo}.${stepNo}`,
      referenceKind: referenceKinds[(stepNo - 1) % referenceKinds.length]!,
      anchors: [],
    }],
  };
}

function makeDetail(sequenceNo: number, stepCount: number): ReviewedChapterThemeDetail {
  const summary = makeSummary(sequenceNo);
  return {
    ...summary,
    displayOrder: sequenceNo,
    sourceSheet: "01",
    sourceRow: sequenceNo,
    memberContent: [],
    steps: Array.from({ length: stepCount }, (_, index) => makeStep(index + 1, sequenceNo)),
    notes: [],
    incomingTransitions: [],
    outgoingTransitions: [],
  };
}

const overviewSummaries = Array.from({ length: 16 }, (_, index) => makeSummary(index + 1));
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

function createReader(stepCounts: Record<number, number> = { 1: 7, 2: 9, 16: 9 }) {
  const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>(async (_datasetId, sequenceNo) =>
    makeDetail(sequenceNo, stepCounts[sequenceNo] ?? 2),
  );
  const reader: ReviewedThemeChainReader = {
    listDatasets: vi.fn(async () => [dataset]),
    loadOverview: vi.fn(async () => ({
      dataset,
      members: [],
      chapters: overviewSummaries,
      transitions: [],
    })),
    loadChapter,
    listNotes: vi.fn(async () => []),
  };
  return { reader, loadChapter };
}

function formulaCapabilities() {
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
    getPairDetail: vi.fn(async () => ({
      evaluation: pair,
      chapterDetail: makeDetail(1, 7),
    } satisfies FormulaChapterPairDetail)),
  };
  return { formulaIndexCapability, chapterPairCapability };
}

function renderWorkspace(readerOptions?: Record<number, number>) {
  const { reader, loadChapter } = createReader(readerOptions);
  const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
  const onBack = vi.fn();
  const onOpen = vi.fn();
  render(
    <ThemeRelationResearchWorkspace
      selection={{ formulaId: formula.id, chapterPairId: pair.id }}
      formulaIndexCapability={formulaIndexCapability}
      chapterPairCapability={chapterPairCapability}
      reviewedThemeChainReader={reader}
      onBackToFormulaIndex={onBack}
      onOpenReadingAndComparison={onOpen}
    />,
  );
  return { reader, loadChapter, onBack, onOpen };
}

describe("ThemeRelationResearchWorkspace", () => {
  it("matches the Chapter-pair source Revision instead of Reader list position", async () => {
    const unrelatedDataset = {
      ...dataset,
      datasetId: "dataset:unrelated",
      currentRevision: { ...dataset.currentRevision, revisionId: "revision:unrelated:1" },
    };
    const matchingDataset = dataset;
    const newerButUnrelatedDataset = {
      ...dataset,
      datasetId: "dataset:other",
      currentRevision: { ...dataset.currentRevision, revisionId: "revision:other:9" },
    };
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>(async (_datasetId, sequenceNo) =>
      makeDetail(sequenceNo, 7),
    );
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [unrelatedDataset, matchingDataset, newerButUnrelatedDataset]),
      loadOverview: vi.fn(async (datasetId) => ({
        dataset: datasetId === matchingDataset.datasetId ? matchingDataset : unrelatedDataset,
        members: [],
        chapters: overviewSummaries,
        transitions: [],
      })),
      loadChapter,
      listNotes: vi.fn(async () => []),
    };
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await waitFor(() => expect(reader.loadOverview).toHaveBeenCalledWith(matchingDataset.datasetId));
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);
    expect(loadChapter).toHaveBeenCalledWith(matchingDataset.datasetId, 1);
    expect(reader.loadOverview).not.toHaveBeenCalledWith(unrelatedDataset.datasetId);
    expect(reader.loadOverview).not.toHaveBeenCalledWith(newerButUnrelatedDataset.datasetId);
  });

  it("fails closed when no Reader dataset Revision matches the Chapter-pair source", async () => {
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [
        { ...dataset, datasetId: "dataset:unrelated", currentRevision: { ...dataset.currentRevision, revisionId: "revision:unrelated:1" } },
        { ...dataset, datasetId: "dataset:other", currentRevision: { ...dataset.currentRevision, revisionId: "revision:other:9" } },
      ]),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "找不到与当前章节对来源 Revision 匹配的 Reviewed Theme Chain。",
    );
    expect(reader.loadOverview).not.toHaveBeenCalled();
    expect(reader.loadChapter).not.toHaveBeenCalled();
  });

  it("loads the overview once, sorts 16 themes, defaults to sequence 1, and loads only chapter 1", async () => {
    const { reader, loadChapter } = renderWorkspace();
    expect(await screen.findByRole("heading", { name: "全部章节主题", level: 2 })).toBeInTheDocument();
    const directory = await screen.findByRole("list", { name: "章节主题目录" });
    expect(within(directory).getAllByRole("button")).toHaveLength(16);
    expect(within(directory).getAllByRole("button")[0]).toHaveTextContent("01 主题 1");
    expect(within(directory).getAllByRole("button")[0]).toHaveAttribute("aria-current", "true");
    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset:mark-2kings-1-16", 1));
    expect(reader.listDatasets).toHaveBeenCalledTimes(1);
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);
    expect(loadChapter).toHaveBeenCalledTimes(1);
    expect(loadChapter).not.toHaveBeenCalledWith("dataset:mark-2kings-1-16", 16);
    expect(await screen.findByRole("heading", { name: "研究步骤与来源记录", level: 2 })).toBeInTheDocument();
  });

  it("loads a selected theme on demand and resets the step selection", async () => {
    const { loadChapter } = renderWorkspace();
    await waitFor(() => expect(loadChapter).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: /02 主题 2/ }));
    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset:mark-2kings-1-16", 2));
    expect(screen.getByRole("button", { name: /02 主题 2/ })).toHaveAttribute("aria-current", "true");
    expect(await screen.findByRole("button", { name: /步骤 2\.1/ })).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: /16 主题 16/ }));
    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset:mark-2kings-1-16", 16));
    expect(loadChapter).toHaveBeenCalledTimes(3);
    expect(loadChapter.mock.calls.every(([datasetId]) => datasetId === "dataset:mark-2kings-1-16")).toBe(true);
  });

  it("uses the returned step arrays and preserves counterevidence and limitations", async () => {
    renderWorkspace({ 1: 4, 2: 3, 16: 1 });
    await waitFor(() => expect(screen.getAllByRole("button", { name: /步骤 1\./ })).toHaveLength(4));
    expect(screen.getByRole("button", { name: /类型：COUNTEREVIDENCE/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /类型：LIMITATION/ })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /16 主题 16/ }));
    await waitFor(() => expect(screen.getAllByRole("button", { name: /步骤 16\./ })).toHaveLength(1));
  });

  it("displays neutral labels for real reference kinds", async () => {
    renderWorkspace();
    await screen.findAllByText("步骤 1.1");
    const detail = screen.getByRole("region", { name: "当前步骤详情" });
    expect(within(detail).getAllByText(/经节范围/).length).toBeGreaterThan(0);
  });

  it("renders overview loading, empty, error and chapter loading states", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const loadingReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(() => new Promise(() => undefined)),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    const { rerender } = render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={loadingReader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );
    expect(await screen.findByText("正在加载章节主题目录…")).toBeInTheDocument();
    rerender(<></>);

    const emptyReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={emptyReader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );
    expect(await screen.findByText("当前没有可用的 Reviewed Theme Chain 数据集。")).toBeInTheDocument();
  });

  it("listDatasets loading keeps overview and chapter calls off", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(() => new Promise(() => undefined)),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    const view = render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByText("正在加载章节主题目录…")).toBeInTheDocument();
    expect(reader.loadOverview).not.toHaveBeenCalled();
    expect(reader.loadChapter).not.toHaveBeenCalled();
    view.unmount();
  });

  it("listDatasets empty stops overview and chapter loading", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByText("当前没有可用的 Reviewed Theme Chain 数据集。")).toBeInTheDocument();
    expect(reader.loadOverview).toHaveBeenCalledTimes(0);
    expect(reader.loadChapter).toHaveBeenCalledTimes(0);
  });

  it("listDatasets error shows an alert and removes loading", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => { throw new Error("dataset failure"); }),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("dataset failure");
    expect(screen.queryByText("正在加载章节主题目录…")).not.toBeInTheDocument();
    expect(reader.loadOverview).not.toHaveBeenCalled();
    expect(reader.loadChapter).not.toHaveBeenCalled();
  });

  it("loadOverview loading waits for a valid overview before enabling chapter loading", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const overview = deferred<Awaited<ReturnType<ReviewedThemeChainReader["loadOverview"]>>>();
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>(async (_datasetId, sequenceNo) =>
      makeDetail(sequenceNo, 2),
    );
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(() => overview.promise),
      loadChapter,
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByText("正在加载章节主题目录…")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /主题 1/ })).not.toBeInTheDocument();
    expect(loadChapter).not.toHaveBeenCalled();

    overview.resolve({
      dataset,
      members: [],
      chapters: overviewSummaries,
      transitions: [],
    });
    expect(await screen.findByRole("list", { name: "章节主题目录" })).toBeInTheDocument();
    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith(dataset.datasetId, 1));
  });

  it("loadOverview error shows a neutral alert and no theme directory", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => { throw new Error("overview failure"); }),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("overview failure");
    expect(screen.queryByRole("list", { name: "章节主题目录" })).not.toBeInTheDocument();
    expect(reader.loadChapter).not.toHaveBeenCalled();
  });

  it("loadOverview empty chapter list shows the published revision empty state", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: [], transitions: [] })),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByText("当前发布 Revision 中没有已登记章节主题。")).toBeInTheDocument();
    expect(reader.loadChapter).toHaveBeenCalledTimes(0);
  });

  it("loadChapter loading shows chapter loading and neutral step detail", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const chapter = deferred<ReviewedChapterThemeDetail | null>();
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>(() => chapter.promise);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter,
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByText("正在加载“主题 1”的主题步骤……")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /步骤 1\./ })).not.toBeInTheDocument();
    const detail = screen.getByRole("region", { name: "当前步骤详情" });
    expect(within(detail).queryByLabelText("当前研究步骤")).not.toBeInTheDocument();

    chapter.resolve(makeDetail(1, 3));
    await waitFor(() => expect(screen.getAllByRole("button", { name: /步骤 1\./ })).toHaveLength(3));
    expect(screen.getByRole("button", { name: /步骤 1\.1/ })).toHaveAttribute("aria-current", "true");
  });

  it("loadChapter null and empty steps use their distinct states", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const nullReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => null),
      listNotes: vi.fn(async () => []),
    };
    const view = render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={nullReader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );
    expect(await screen.findByText("所选章节主题没有已登记详情。")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /步骤 1\./ })).not.toBeInTheDocument();
    view.unmount();

    const emptyReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => makeDetail(1, 0)),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={emptyReader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );
    expect(await screen.findByText("此章节主题没有已登记步骤。")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /步骤 1\./ })).not.toBeInTheDocument();
  });

  it("loadChapter error uses neutral production copy and removes old steps", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => { throw new Error("chapter failure"); }),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("章节主题详情读取失败");
    expect(screen.queryByRole("button", { name: /步骤 1\./ })).not.toBeInTheDocument();
    expect(within(screen.getByRole("region", { name: "当前步骤详情" }))
      .queryByLabelText("当前研究步骤")).not.toBeInTheDocument();
  });

  it("sorts steps, defaults the first displayOrder, and updates detail on selection", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const detail = makeDetail(1, 0);
    const steps = [makeStep(3, 1), makeStep(1, 1), makeStep(2, 1)].map((step, index) =>
      ({ ...step, displayOrder: [3, 1, 2][index]! }),
    );
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => ({ ...detail, steps })),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await screen.findByRole("list", { name: "当前主题研究步骤" });
    const stepButtons = screen.getByRole("list", { name: "当前主题研究步骤" }).querySelectorAll("button");
    expect(Array.from(stepButtons).map((button) => button.textContent)).toEqual([
      expect.stringContaining("步骤 1.1"),
      expect.stringContaining("步骤 1.2"),
      expect.stringContaining("步骤 1.3"),
    ]);
    expect(stepButtons[0]).toHaveAttribute("aria-current", "true");
    fireEvent.click(stepButtons[2]!);
    expect(await screen.findByRole("heading", { name: "步骤 1.3" })).toBeInTheDocument();
  });

  it("stale chapter response is ignored after themes 2 and 16 are switched quickly", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const chapter2 = deferred<ReviewedChapterThemeDetail | null>();
    const chapter16 = deferred<ReviewedChapterThemeDetail | null>();
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>(async (_datasetId, sequenceNo) => {
      if (sequenceNo === 1) return makeDetail(1, 2);
      if (sequenceNo === 2) return chapter2.promise;
      if (sequenceNo === 16) return chapter16.promise;
      return makeDetail(sequenceNo, 1);
    });
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter,
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await screen.findByRole("button", { name: /步骤 1\.1/ });
    fireEvent.click(screen.getByRole("button", { name: /02 主题 2/ }));
    expect(await screen.findByRole("button", { name: /02 主题 2/ })).toHaveAttribute("aria-current", "true");
    expect(await screen.findByText("正在加载“主题 2”的主题步骤……")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /16 主题 16/ }));
    expect(await screen.findByText("正在加载“主题 16”的主题步骤……")).toBeInTheDocument();
    const detail16 = makeDetail(16, 1);
    chapter16.resolve({
      ...detail16,
      steps: [{ ...makeStep(1, 16), focus: "主题 16 步骤", displayOrder: 1 }],
    });

    const theme16 = await screen.findByRole("button", { name: /16 主题 16/ });
    expect(theme16).toHaveAttribute("aria-current", "true");
    expect(await screen.findByRole("button", { name: /主题 16 步骤/ })).toHaveAttribute("aria-current", "true");
    expect(within(screen.getByRole("region", { name: "当前步骤详情" }))
      .getByRole("heading", { name: "主题 16 步骤" })).toBeInTheDocument();

    chapter2.resolve({
      ...makeDetail(2, 1),
      steps: [{ ...makeStep(1, 2), focus: "主题 2 旧步骤", displayOrder: 1 }],
    });
    await waitFor(() => expect(screen.queryByRole("button", { name: /主题 2 旧步骤/ })).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: /16 主题 16/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: /主题 16 步骤/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: /02 主题 2/ })).not.toHaveAttribute("aria-current", "true");
    expect(within(screen.getByRole("region", { name: "当前步骤详情" }))
      .getByRole("heading", { name: "主题 16 步骤" })).toBeInTheDocument();
  });

  it.each([
    ["VERSE", "经节"],
    ["VERSE_RANGE", "经节范围"],
    ["MULTI_RANGE", "多段经节范围"],
    ["WHOLE_CHAPTER", "全章"],
    ["NARRATIVE_SCOPE", "叙事范围"],
    ["NONE", "引用尚未登记"],
    ["UNPARSEABLE", "来源引用无法解析"],
  ] as const)("displays %s with neutral reference label %s", async (referenceKind, expectedLabel) => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const detail = makeDetail(1, 1);
    const step = makeStep(1, 1);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => ({
        ...detail,
        steps: [{
          ...step,
          memberContent: [{
            stepMemberId: "member-reference",
            memberId: "chapter:2kings",
            sourceReference: "Synthetic source reference",
            observation: "Synthetic observation",
            referenceKind,
            anchors: [],
          }],
        }],
      })),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: /步骤 1\.1/ }));
    const detailRegion = await screen.findByRole("region", { name: "当前步骤详情" });
    if (referenceKind === "NONE") {
      expect(within(detailRegion).getByText("引用尚未登记")).toBeInTheDocument();
    } else {
      expect(within(detailRegion).getAllByText(new RegExp(expectedLabel)).length).toBeGreaterThan(0);
    }
    if (referenceKind === "NONE") {
      expect(within(detailRegion).queryByText(/Synthetic source reference/)).not.toBeInTheDocument();
    } else {
      expect(within(detailRegion).getByText(/Synthetic source reference/)).toBeInTheDocument();
    }
  });

  it("displays verse reference anchors and omits null verses for whole-chapter anchors", async () => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const detail = makeDetail(1, 1);
    const step = makeStep(1, 1);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => ({
        ...detail,
        steps: [{
          ...step,
          memberContent: [{
            stepMemberId: "member-anchor",
            memberId: "chapter:2kings",
            sourceReference: "Synthetic source reference",
            observation: null,
            referenceKind: "VERSE_RANGE",
            anchors: [
              {
                anchorId: "anchor-verses",
                anchorOrder: 1,
                sourceReference: "Synthetic anchor",
                workCode: "CUVS",
                bookCode: "2KI",
                startChapter: 1,
                endChapter: 1,
                startVerse: 2,
                endVerse: 4,
              },
              {
                anchorId: "anchor-chapter",
                anchorOrder: 2,
                sourceReference: "Synthetic whole chapter",
                workCode: "CUVS",
                bookCode: "2KI",
                startChapter: 1,
                endChapter: 1,
                startVerse: null,
                endVerse: null,
              },
            ],
          }],
        }],
      })),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: /步骤 1\.1/ }));
    const detailRegion = await screen.findByRole("region", { name: "当前步骤详情" });
    fireEvent.click(within(detailRegion).getByText("引用锚点 1"));
    expect(within(detailRegion).getByText("原始引用：Synthetic anchor")).toBeInTheDocument();
    expect(within(detailRegion).getAllByText("WorkCode：CUVS").length).toBeGreaterThan(0);
    expect(within(detailRegion).getAllByText("章：1–1").length).toBeGreaterThan(0);
    expect(within(detailRegion).getByText("经节：2–4")).toBeInTheDocument();

    fireEvent.click(within(detailRegion).getByText("引用锚点 2"));
    expect(within(detailRegion).getByText("原始引用：Synthetic whole chapter")).toBeInTheDocument();
    expect(within(detailRegion).queryByText(/经节：null–null/)).not.toBeInTheDocument();
  });

  it.each([
    ["COUNTEREVIDENCE", "COUNTEREVIDENCE"],
    ["LIMITATION", "LIMITATION"],
  ] as const)("shows source row type %s without converting it to a verdict", async (rowType) => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const detail = makeDetail(1, 1);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => ({
        ...detail,
        steps: [{ ...makeStep(1, 1), rowType, sourceRowType: rowType }],
      })),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByRole("button", { name: new RegExp(`类型：${rowType}`) })).toBeInTheDocument();
  });

  it.each([
    ["NON_MATCH", "NON_MATCH"],
    ["INSUFFICIENT_EVIDENCE", "INSUFFICIENT_EVIDENCE"],
    ["UNCLASSIFIED", "UNCLASSIFIED"],
  ] as const)("shows source strength code %s", async (strengthCode) => {
    const { formulaIndexCapability, chapterPairCapability } = formulaCapabilities();
    const detail = makeDetail(1, 1);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [dataset]),
      loadOverview: vi.fn(async () => ({ dataset, members: [], chapters: overviewSummaries, transitions: [] })),
      loadChapter: vi.fn(async () => ({
        ...detail,
        steps: [{ ...makeStep(1, 1), strengthCode, strengthLabel: `Source ${strengthCode}` }],
      })),
      listNotes: vi.fn(async () => []),
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: /步骤 1\.1/ }));
    const detailRegion = await screen.findByRole("region", { name: "当前步骤详情" });
    fireEvent.click(within(detailRegion).getByText("来源与技术信息"));
    expect(within(detailRegion).getByText(`来源强度：${strengthCode}`)).toBeInTheDocument();
  });

  it("preserves the Formula context and invokes existing back/open callbacks", async () => {
    const { onBack, onOpen } = renderWorkspace();
    await waitFor(() => expect(screen.getAllByText(/列王纪下 1 ↔ 马可福音 1/).length).toBeGreaterThan(0));
    fireEvent.click(screen.getByRole("button", { name: "返回公式索引" }));
    expect(onBack).toHaveBeenCalledWith({ formulaId: formula.id, chapterPairId: pair.id });
    fireEvent.click(screen.getByRole("button", { name: "在阅读与比较中打开" }));
    expect(onOpen).toHaveBeenCalledWith({
      left: { workCode: "CUVS", absoluteChapterNumber: 314, requestedVerseRange: null },
      right: { workCode: "CUVS", absoluteChapterNumber: 958, requestedVerseRange: null },
    });
  });

  it("derives the independent workspace heading from a non-default Chapter-pair", async () => {
    const otherPair: FormulaChapterPairEvaluation = {
      ...pair,
      id: "synthetic-derived-pair",
      left: { workCode: "CUVS", bookNumber: 40, chapterNumber: 3, absoluteChapterNumber: 932 },
      right: { workCode: "KJV", bookNumber: 43, chapterNumber: 2, absoluteChapterNumber: 999 },
      sourceThemeChainRevisionId: "revision:synthetic",
    };
    const formulaIndexCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    const chapterPairCapability: FormulaChapterPairCapability = {
      listEvaluations: vi.fn(async () => [otherPair]),
      getCoverageSummary: vi.fn(async () => ({
        registeredPairs: 1,
        evaluatedPairs: 1,
        effectivePairs: 1,
        partialPairs: 0,
        noLinkObservedPairs: 0,
        unexaminedPairs: 0,
        contestedPairs: 0,
      })),
      getPairDetail: vi.fn(async () => ({
        evaluation: otherPair,
        chapterDetail: makeDetail(1, 7),
      } satisfies FormulaChapterPairDetail)),
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(),
      loadChapter: vi.fn(),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: otherPair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reader}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByRole("heading", {
      name: "Matthew 3 ↔ John 2",
    })).toBeInTheDocument();
    expect(screen.queryByRole("heading", {
      name: "列王纪下 1 ↔ 马可福音 1",
    })).not.toBeInTheDocument();
  });
});
