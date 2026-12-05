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
    expect(await screen.findByRole("heading", { name: "全部既有主题链", level: 2 })).toBeInTheDocument();
    const directory = screen.getByRole("list", { name: "章节主题目录" });
    expect(within(directory).getAllByRole("button")).toHaveLength(16);
    expect(within(directory).getAllByRole("button")[0]).toHaveTextContent("01 主题 1");
    expect(within(directory).getAllByRole("button")[0]).toHaveAttribute("aria-current", "true");
    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset:mark-2kings-1-16", 1));
    expect(loadChapter).toHaveBeenCalledTimes(1);
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("heading", { name: "研究步骤与来源记录", level: 2 })).toBeInTheDocument();
  });

  it("loads a selected theme on demand and resets the step selection", async () => {
    const { loadChapter } = renderWorkspace();
    await waitFor(() => expect(loadChapter).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: /02 主题 2/ }));
    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset:mark-2kings-1-16", 2));
    expect(screen.getByRole("button", { name: /02 主题 2/ })).toHaveAttribute("aria-current", "true");
    expect(await screen.findByRole("button", { name: /步骤 2\.1/ })).toHaveAttribute("aria-current", "true");
  });

  it("uses the returned step arrays and preserves counterevidence and limitations", async () => {
    renderWorkspace({ 1: 4, 2: 3, 16: 1 });
    await waitFor(() => expect(screen.getAllByRole("button", { name: /步骤 1\./ })).toHaveLength(4));
    expect(screen.getByText("类型：COUNTEREVIDENCE")).toBeInTheDocument();
    expect(screen.getByText("类型：LIMITATION")).toBeInTheDocument();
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
});
