/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FormulaChapterPairDetail } from "../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { ReviewedThemeChainReader } from "../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeChainOverview,
  ReviewedThemeStep,
} from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { ThemeResearchPane } from "../../src/features/formulaThemeChain/ThemeResearchPane.js";

afterEach(cleanup);

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function makePair(id: string, revisionId: string, leftChapter: number, rightChapter: number): FormulaChapterPairDetail {
  return {
    evaluation: {
      id,
      formulaId: "formula-n-plus-644",
      left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: leftChapter },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: rightChapter },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: revisionId,
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    },
    chapterDetail: makeDetail(revisionId.includes("a") ? 1 : 2, 1),
  };
}

function makeSummary(sequenceNo: number, themeName: string): ReviewedChapterThemeSummary {
  return {
    chapterThemeId: `chapter-${sequenceNo}`,
    sequenceNo,
    themeName,
    themeShortLabel: themeName,
    commonQuestion: null,
    compactQuestion: null,
    boundaryCounterevidence: null,
    researchStatus: "STRONG_CANDIDATE",
    memberContent: [],
  };
}

function makeStep(sequenceNo: number, focus: string): ReviewedThemeStep {
  return {
    themeStepId: `step-${sequenceNo}`,
    rowType: "STEP",
    sourceRowType: "STEP",
    stepNo: 1,
    focus,
    correspondence: `${focus} 对应`,
    strengthCode: "STRONG",
    strengthLabel: "Strong",
    anomaly: null,
    interpretation: null,
    displayOrder: 1,
    memberContent: [],
  };
}

function makeDetail(sequenceNo: number, stepCount: number): ReviewedChapterThemeDetail {
  const summary = makeSummary(sequenceNo, `主题 ${sequenceNo}`);
  return {
    ...summary,
    displayOrder: sequenceNo,
    sourceSheet: "01",
    sourceRow: sequenceNo,
    memberContent: [],
    steps: Array.from({ length: stepCount }, (_, index) =>
      makeStep(sequenceNo, `步骤 ${sequenceNo}.${index + 1}`)
    ),
    notes: [],
    incomingTransitions: [],
    outgoingTransitions: [],
  };
}

const datasetA = {
  datasetId: "dataset-a",
  datasetCode: "DATASET_A",
  title: "Dataset A",
  currentRevision: {
    revisionId: "revision-a",
    revisionNumber: 1,
    publicationStatus: "PUBLISHED" as const,
    sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
    sourceFileName: "a.xlsx",
    sourceProvider: "Synthetic",
    sourceFileHash: "a",
    importerVersion: "1",
    contentHash: "a",
    parentRevisionId: null,
    supersedesRevisionId: null,
  },
};

const datasetB = {
  ...datasetA,
  datasetId: "dataset-b",
  datasetCode: "DATASET_B",
  title: "Dataset B",
  currentRevision: {
    ...datasetA.currentRevision,
    revisionId: "revision-b",
  },
};

describe("ThemeResearchPane pair changes", () => {
  it("clears Pair A content immediately and ignores a stale overview after Pair B resolves", async () => {
    const pairA = makePair("pair-a", "revision-a", 314, 958);
    const pairB = makePair("pair-b", "revision-b", 932, 999);
    const overviewA = deferred<ReviewedThemeChainOverview | null>();
    const overviewB = deferred<ReviewedThemeChainOverview | null>();
    const loadOverview = vi.fn<ReviewedThemeChainReader["loadOverview"]>((datasetId) =>
      datasetId === "dataset-a" ? overviewA.promise : overviewB.promise
    );
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>(async (datasetId, sequenceNo) =>
      makeDetail(sequenceNo, 1)
    );
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA, datasetB]),
      loadOverview,
      loadChapter,
      listNotes: vi.fn(async () => []),
    };
    const rendered = render(
      <ThemeResearchPane
        pair={pairA}
        reviewedThemeChainReader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await waitFor(() => expect(loadOverview).toHaveBeenCalledWith("dataset-a"));

    rendered.rerender(
      <ThemeResearchPane
        pair={pairB}
        reviewedThemeChainReader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await waitFor(() => expect(loadOverview).toHaveBeenCalledWith("dataset-b"));
    expect(screen.getByRole("status")).toHaveTextContent("正在加载章节主题目录");
    expect(screen.queryByText(/主题 1$/)).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "当前步骤详情" })).not.toBeInTheDocument();

    overviewB.resolve({
      dataset: datasetB,
      members: [],
      chapters: [makeSummary(2, "Pair B 主题")],
      transitions: [],
    });
    expect(await screen.findByRole("button", { name: /Pair B 主题/ })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "步骤 2.1" })).toBeInTheDocument();

    overviewA.resolve({
      dataset: datasetA,
      members: [],
      chapters: [makeSummary(1, "Pair A 旧主题")],
      transitions: [],
    });
    await waitFor(() => expect(screen.queryByText(/Pair A 旧主题/)).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Pair B 主题/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Pair A/ })).not.toBeInTheDocument();
    expect(loadChapter).not.toHaveBeenCalledWith("dataset-a", expect.anything());
  });

  it("ignores a stale Pair A chapter after Pair B overview and chapter complete", async () => {
    const pairA = makePair("pair-a", "revision-a", 314, 958);
    const pairB = makePair("pair-b", "revision-b", 932, 999);
    const chapterA = deferred<ReviewedChapterThemeDetail | null>();
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>((datasetId, sequenceNo) => {
      if (datasetId === "dataset-a") return chapterA.promise;
      if (datasetId === "dataset-b") return Promise.resolve(makeDetail(sequenceNo, 1));
      return Promise.resolve(null);
    });
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA, datasetB]),
      loadOverview: vi.fn(async (datasetId) => ({
        dataset: datasetId === "dataset-a" ? datasetA : datasetB,
        members: [],
        chapters: [
          makeSummary(datasetId === "dataset-a" ? 1 : 2,
            datasetId === "dataset-a" ? "Pair A 主题" : "Pair B 主题"),
        ],
        transitions: [],
      })),
      loadChapter,
      listNotes: vi.fn(async () => []),
    };
    const rendered = render(
      <ThemeResearchPane
        pair={pairA}
        reviewedThemeChainReader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset-a", 1));
    rendered.rerender(
      <ThemeResearchPane
        pair={pairB}
        reviewedThemeChainReader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset-b", 2));
    expect(await screen.findByRole("button", { name: /Pair B 主题/ })).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: "步骤 2.1" })).toBeInTheDocument();

    chapterA.resolve(makeDetail(1, 1));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "步骤 1.1" })).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: /Pair B 主题/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "步骤 2.1" })).toBeInTheDocument();
  });
});
