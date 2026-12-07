/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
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
    researchConfidence: "HIGH",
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
    evidenceStrength: "STRONG",
    supportAssessment: "SUPPORTED",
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
    expect(screen.queryByText(/主题 1$/)).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "当前步骤详情" })).toHaveTextContent("正在读取当前主题步骤");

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

  it("uses chapterThemeId and themeStepId for selection and never opens Scripture navigation", async () => {
    const pair = makePair("pair-stable", "revision-a", 314, 958);
    const themeOne = makeSummary(1, "主题一");
    const themeTwo = { ...makeSummary(2, "主题二"), chapterThemeId: "stable-theme-two" };
    const detailTwo = {
      ...makeDetail(2, 2),
      chapterThemeId: "stable-theme-two",
      steps: [
        { ...makeStep(2, "先选步骤"), themeStepId: "stable-step-one", displayOrder: 1 },
        { ...makeStep(2, "次选步骤"), themeStepId: "stable-step-two", displayOrder: 2 },
      ],
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [themeOne, themeTwo],
        transitions: [],
      })),
      loadChapter: vi.fn(async (_datasetId, sequenceNo) =>
        sequenceNo === 2 ? detailTwo : makeDetail(1, 1)
      ),
      listNotes: vi.fn(async () => []),
    };
    const onThemeChange = vi.fn();
    const onStepChange = vi.fn();

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        onThemeChange={onThemeChange}
        onStepChange={onStepChange}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    const themeTwoButton = await screen.findByRole("button", { name: /主题二/u });
    fireEvent.click(themeTwoButton);
    expect(onThemeChange).toHaveBeenCalledWith("stable-theme-two");

    const firstStep = await screen.findByRole("button", { name: /先选步骤/u });
    expect(firstStep).toHaveAttribute("aria-current", "true");
    expect(onStepChange).toHaveBeenCalledWith("stable-step-one");

    fireEvent.click(screen.getByRole("button", { name: /次选步骤/u }));
    expect(onStepChange).toHaveBeenCalledWith("stable-step-two");
    expect(screen.queryByRole("button", { name: /在阅读与比较中打开/u })).not.toBeInTheDocument();
  });

  it("keeps reader calls stable across Step and callback updates", async () => {
    const pair = makePair("pair-count", "revision-a", 314, 958);
    const themeOne = makeSummary(1, "主题一");
    const themeTwo = makeSummary(2, "主题二");
    const detailOne = {
      ...makeDetail(1, 2),
      steps: [
        { ...makeStep(1, "步骤甲"), themeStepId: "step-a", displayOrder: 1 },
        { ...makeStep(1, "步骤乙"), themeStepId: "step-b", displayOrder: 2 },
      ],
    };
    const detailTwo = makeDetail(2, 1);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [themeOne, themeTwo],
        transitions: [],
      })),
      loadChapter: vi.fn(async (_datasetId, sequenceNo) =>
        sequenceNo === 1 ? detailOne : detailTwo
      ),
      listNotes: vi.fn(async () => []),
    };
    const rendered = render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        onThemeChange={vi.fn()}
        onStepChange={vi.fn()}
      />,
    );

    await waitFor(() => expect(reader.loadChapter).toHaveBeenCalledTimes(1));
    expect(reader.listDatasets).toHaveBeenCalledTimes(1);
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);

    fireEvent.click(await screen.findByRole("button", { name: /步骤乙/u }));
    await waitFor(() => expect(reader.loadChapter).toHaveBeenCalledTimes(1));
    expect(reader.listDatasets).toHaveBeenCalledTimes(1);
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);

    rendered.rerender(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        onThemeChange={vi.fn()}
        onStepChange={vi.fn()}
      />,
    );
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);
    expect(reader.loadChapter).toHaveBeenCalledTimes(1);

    fireEvent.click(await screen.findByRole("button", { name: /主题二/u }));
    await waitFor(() => expect(reader.loadChapter).toHaveBeenCalledTimes(2));
    expect(reader.loadChapter).toHaveBeenLastCalledWith("dataset-a", 2);
    expect(reader.listDatasets).toHaveBeenCalledTimes(1);
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);
  });

  it("ignores an overdue A chapter after controlled Theme B selection", async () => {
    const pair = makePair("pair-stale-theme", "revision-a", 314, 958);
    const chapterA = deferred<ReviewedChapterThemeDetail | null>();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(1, "主题 A"), makeSummary(2, "主题 B")],
        transitions: [],
      })),
      loadChapter: vi.fn((_datasetId, sequenceNo) =>
        sequenceNo === 1 ? chapterA.promise : Promise.resolve(makeDetail(2, 1))
      ),
      listNotes: vi.fn(async () => []),
    };

    function ControlledHarness() {
      const [activeThemeId, setActiveThemeId] = useState<string | null>("chapter-1");
      const [activeStepId, setActiveStepId] = useState<string | null>(null);
      return (
        <ThemeResearchPane
          pair={pair}
          reviewedThemeChainReader={reader}
          activeThemeId={activeThemeId}
          activeStepId={activeStepId}
          onThemeChange={(themeId) => {
            setActiveThemeId(themeId);
            setActiveStepId(null);
          }}
          onStepChange={setActiveStepId}
        />
      );
    }

    render(<ControlledHarness />);
    await waitFor(() => expect(reader.loadChapter).toHaveBeenCalledWith("dataset-a", 1));

    fireEvent.click(await screen.findByRole("button", { name: /主题 B/u }));
    await waitFor(() => expect(reader.loadChapter).toHaveBeenCalledWith("dataset-a", 2));
    expect(await screen.findByRole("heading", { name: "步骤 2.1" })).toBeInTheDocument();

    chapterA.resolve(makeDetail(1, 1));
    await waitFor(() => expect(screen.queryByRole("heading", { name: "步骤 1.1" })).not.toBeInTheDocument());
    expect(screen.getByRole("heading", { name: "步骤 2.1" })).toBeInTheDocument();
  });
});

describe("ThemeResearchPane controlled selection recovery", () => {
  it("retains a valid controlled second Theme without falling back to the first", async () => {
    const pair = makePair("pair-controlled-theme", "revision-a", 314, 958);
    const themeOne = makeSummary(1, "第一主题");
    const themeTwo = makeSummary(2, "第二主题");
    const onThemeChange = vi.fn();
    const loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>(async (_datasetId, sequenceNo) =>
      makeDetail(sequenceNo, 1)
    );
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [themeOne, themeTwo],
        transitions: [],
      })),
      loadChapter,
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-2"
        activeStepId={null}
        onThemeChange={onThemeChange}
        onStepChange={vi.fn()}
      />,
    );

    const secondTheme = await screen.findByRole("button", { name: /第二主题/u });
    await waitFor(() => expect(loadChapter).toHaveBeenCalledWith("dataset-a", 2));
    expect(onThemeChange).not.toHaveBeenCalled();
    expect(secondTheme).toHaveAttribute("aria-current", "true");
  });

  it("falls back once when controlled activeThemeId is invalid", async () => {
    const pair = makePair("pair-invalid-theme", "revision-a", 314, 958);
    const onThemeChange = vi.fn();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(2, "首个主题"), makeSummary(3, "后续主题")],
        transitions: [],
      })),
      loadChapter: vi.fn(async (_datasetId, sequenceNo) => makeDetail(sequenceNo, 1)),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="missing-theme"
        activeStepId={null}
        onThemeChange={onThemeChange}
        onStepChange={vi.fn()}
      />,
    );

    await waitFor(() => expect(onThemeChange).toHaveBeenCalledTimes(1));
    expect(onThemeChange).toHaveBeenCalledWith("chapter-2");
  });

  it("retains a valid controlled second Step and shows it in the detail column", async () => {
    const pair = makePair("pair-controlled-step", "revision-a", 314, 958);
    const theme = makeSummary(1, "受控主题");
    const detail = {
      ...makeDetail(1, 2),
      steps: [
        { ...makeStep(1, "首个步骤"), themeStepId: "step-one", displayOrder: 1 },
        { ...makeStep(1, "第二步骤"), themeStepId: "step-two", displayOrder: 2 },
      ],
    };
    const onStepChange = vi.fn();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [theme],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => detail),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId="step-two"
        onThemeChange={vi.fn()}
        onStepChange={onStepChange}
      />,
    );

    const secondStep = await screen.findByRole("button", { name: /第二步骤/u });
    expect(secondStep).toHaveAttribute("aria-current", "true");
    expect(onStepChange).not.toHaveBeenCalled();
    expect(await screen.findByRole("heading", { name: "第二步骤" })).toBeInTheDocument();
  });

  it("falls back once when controlled activeStepId is invalid", async () => {
    const pair = makePair("pair-invalid-step", "revision-a", 314, 958);
    const onStepChange = vi.fn();
    const detail = {
      ...makeDetail(1, 2),
      steps: [
        { ...makeStep(1, "首个步骤"), themeStepId: "step-one", displayOrder: 2 },
        { ...makeStep(1, "后续步骤"), themeStepId: "step-two", displayOrder: 3 },
      ],
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(1, "受控主题")],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => detail),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId="missing-step"
        onThemeChange={vi.fn()}
        onStepChange={onStepChange}
      />,
    );

    await waitFor(() => expect(onStepChange).toHaveBeenCalledTimes(1));
    expect(onStepChange).toHaveBeenCalledWith("step-one");
  });

  it("clears a stale controlled Step and does not render old details when the Theme has no Steps", async () => {
    const pair = makePair("pair-no-step", "revision-a", 314, 958);
    const onStepChange = vi.fn();
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(1, "无步骤主题")],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => ({ ...makeDetail(1, 0), steps: [] })),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId="old-step"
        onThemeChange={vi.fn()}
        onStepChange={onStepChange}
      />,
    );

    await waitFor(() => expect(onStepChange).toHaveBeenCalledTimes(1));
    expect(onStepChange).toHaveBeenCalledWith(null);
    expect(await screen.findByText("此章节主题没有已登记步骤。")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "步骤 1.1" })).not.toBeInTheDocument();
  });

  it("does not reload Overview or Chapter when activeStepId changes within the same Theme", async () => {
    const pair = makePair("pair-step-rerender", "revision-a", 314, 958);
    const detail = {
      ...makeDetail(1, 2),
      steps: [
        { ...makeStep(1, "步骤甲"), themeStepId: "step-a", displayOrder: 1 },
        { ...makeStep(1, "步骤乙"), themeStepId: "step-b", displayOrder: 2 },
      ],
    };
    const loadOverview = vi.fn(async () => ({
      dataset: datasetA,
      members: [],
      chapters: [makeSummary(1, "受控主题")],
      transitions: [],
    }));
    const loadChapter = vi.fn(async () => detail);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview,
      loadChapter,
      listNotes: vi.fn(async () => []),
    };

    function Harness() {
      const [activeStepId, setActiveStepId] = useState<string | null>("step-a");
      return (
        <ThemeResearchPane
          pair={pair}
          reviewedThemeChainReader={reader}
          activeThemeId="chapter-1"
          activeStepId={activeStepId}
          onThemeChange={vi.fn()}
          onStepChange={setActiveStepId}
        />
      );
    }

    render(<Harness />);
    await waitFor(() => expect(loadChapter).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole("button", { name: /步骤乙/u }));
    await waitFor(() => expect(screen.getByRole("heading", { name: "步骤乙" })).toBeInTheDocument());
    expect(loadOverview).toHaveBeenCalledTimes(1);
    expect(loadChapter).toHaveBeenCalledTimes(1);
  });

  it("preserves ready detail and reader call counts across a layout rerender", async () => {
    const pair = makePair("pair-layout-rerender", "revision-a", 314, 958);
    const detail = {
      ...makeDetail(1, 2),
      steps: [
        { ...makeStep(1, "宽屏步骤甲"), themeStepId: "wide-step-a", displayOrder: 1 },
        { ...makeStep(1, "宽屏步骤乙"), themeStepId: "wide-step-b", displayOrder: 2 },
      ],
    };
    const loadOverview = vi.fn(async () => ({
      dataset: datasetA,
      members: [],
      chapters: [makeSummary(1, "宽屏主题")],
      transitions: [],
    }));
    const loadChapter = vi.fn(async () => detail);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview,
      loadChapter,
      listNotes: vi.fn(async () => []),
    };
    const rendered = render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId="wide-step-b"
        rightPanelView="step-detail"
        onStepChange={vi.fn()}
      />,
    );

    expect(await screen.findByRole("article", { name: "当前研究步骤" })).toBeInTheDocument();
    expect(loadOverview).toHaveBeenCalledTimes(1);
    expect(loadChapter).toHaveBeenCalledTimes(1);

    rendered.rerender(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId="wide-step-b"
        rightPanelView="step-detail"
        onStepChange={vi.fn()}
      />,
    );

    expect(screen.getByRole("article", { name: "当前研究步骤" })).toBeVisible();
    expect(within(screen.getByRole("article", { name: "当前研究步骤" }))
      .getByRole("heading", { name: "宽屏步骤乙" })).toBeVisible();
    expect(loadOverview).toHaveBeenCalledTimes(1);
    expect(loadChapter).toHaveBeenCalledTimes(1);
  });

  it("shows a controlled no-step state instead of a blank right panel", async () => {
    const pair = makePair("pair-null-step", "revision-a", 314, 958);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(1, "无选中步骤主题")],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => makeDetail(1, 1)),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId={null}
        onStepChange={vi.fn()}
      />,
    );

    expect(await screen.findByText("当前主题没有可显示的 Step。")).toBeVisible();
  });

  it("shows empty-detail for a registered Step with no displayable detail", async () => {
    const pair = makePair("pair-empty-detail", "revision-a", 314, 958);
    const detail = {
      ...makeDetail(1, 1),
      steps: [{
        ...makeStep(1, ""),
        themeStepId: "empty-step",
        rowType: "" as never,
        sourceRowType: "",
        correspondence: null,
      }],
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(1, "空详情主题")],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => detail),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId="empty-step"
        onStepChange={vi.fn()}
      />,
    );

    expect(await screen.findByText("当前 Step 已登记，但没有可显示的研究详情。")).toBeVisible();
  });

  it("shows an explicit alert when Chapter detail loading fails", async () => {
    const pair = makePair("pair-detail-error", "revision-a", 314, 958);
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(1, "读取失败主题")],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => { throw new Error("章节详情失败"); }),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        activeThemeId="chapter-1"
        activeStepId={null}
      />,
    );

    const alerts = await screen.findAllByRole("alert");
    expect(alerts.some((alert) => alert.textContent?.includes("章节主题详情读取失败"))).toBe(true);
  });

  it("switches exactly one right tabpanel without changing activeStepId", async () => {
    const pair = makePair("pair-tabs", "revision-a", 314, 958);
    const detail = {
      ...makeDetail(1, 1),
      steps: [{
      ...makeStep(1, "标签步骤"),
      themeStepId: "tab-step",
      }],
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [],
        chapters: [makeSummary(1, "标签主题")],
        transitions: [],
      })),
      loadChapter: vi.fn(async () => detail),
      listNotes: vi.fn(async () => []),
    };
    const onRightView = vi.fn();

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        repository={undefined}
        activeThemeId="chapter-1"
        activeStepId="tab-step"
        onStepChange={vi.fn()}
        rightPanelView="step-detail"
        onRightPanelViewChange={onRightView}
      />,
    );

    const detailTab = await screen.findByRole("tab", { name: "经文" });
    expect(detailTab).toHaveAttribute("aria-selected", "true");
    expect(document.querySelector("#theme-right-panel-step-detail")).not.toHaveAttribute("hidden");
    expect(document.querySelector("#theme-right-panel-parallel-passage")).toHaveAttribute("hidden");

    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(onRightView).toHaveBeenCalledWith("parallel-passage");
  });
});

describe("Reviewed Theme Chain selected theme presentation", () => {
  it("keeps the n+737 Chapter 1 theme card, summaries, steps and counterevidence visible across tabs", async () => {
    const pair = makePair("pair-737", "revision-a", 998, 314);
    const chapters = Array.from({ length: 21 }, (_, index) => ({
      ...makeSummary(index + 1, index === 0 ? "生命来源" : `主题 ${index + 1}`),
      commonQuestion: index === 0 ? "谁使生命开始？" : `问题 ${index + 1}`,
      themeShortLabel: index === 0 ? "生命来源" : `主题 ${index + 1}`,
      memberContent: [],
    }));
    const detail: ReviewedChapterThemeDetail = {
      ...makeDetail(1, 2),
      themeName: "生命来源",
      themeShortLabel: "生命来源",
      commonQuestion: "谁使生命开始？",
      researchStatus: "STRONG_CANDIDATE",
      researchConfidence: "HIGH",
      memberContent: [
        {
          chapterMemberId: "luke-member",
          memberId: "member-luke",
          chapterNumber: 1,
          summary: "生命在路加福音第1章从神的作为显明。",
          actionChain: "应许；成就",
        },
        {
          chapterMemberId: "samuel-member",
          memberId: "member-samuel",
          chapterNumber: 1,
          summary: "生命在撒母耳记上第1章通过祷告与回应显明。",
          actionChain: "祷告；回应",
        },
      ],
      steps: [
        {
          ...makeStep(1, "出生开始于神的作为"),
          evidenceStrength: "STRONG",
          supportAssessment: "SUPPORTED",
          memberContent: [],
        },
        {
          ...makeStep(2, "祷告对应神的应许"),
          evidenceStrength: "MEDIUM_STRONG",
          supportAssessment: "PARTIAL_SUPPORT",
          memberContent: [],
        },
        {
          ...makeStep(3, "反证与限制"),
          rowType: "COUNTEREVIDENCE",
          sourceRowType: "COUNTEREVIDENCE",
          anomaly: "个别叙事不能直接证明普遍结论",
          interpretation: "必须限定于所比较的叙事范围",
          evidenceStrength: "MEDIUM_STRONG",
          supportAssessment: "PARTIAL_SUPPORT",
          memberContent: [],
        },
      ],
      boundaryCounterevidence: "第一章边界内仍有叙事差异。",
      incomingTransitions: [],
    };
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [datasetA]),
      loadOverview: vi.fn(async () => ({
        dataset: datasetA,
        members: [
          {
            memberId: "member-luke",
            memberKey: "Luke",
            workCode: "JND",
            bookCode: "Luke",
            bookLabel: "Luke",
            startChapter: 1,
            endChapter: 1,
            canonicalOrder: 1,
          },
          {
            memberId: "member-samuel",
            memberKey: "1 Samuel",
            workCode: "JND",
            bookCode: "1Sam",
            bookLabel: "1 Samuel",
            startChapter: 1,
            endChapter: 1,
            canonicalOrder: 2,
          },
        ],
        chapters,
        transitions: [],
      })),
      loadChapter: vi.fn(async () => detail),
      listNotes: vi.fn(async () => []),
    };

    render(
      <ThemeResearchPane
        pair={pair}
        reviewedThemeChainReader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    const card = await screen.findByRole("article", { name: "选中主题卡" });
    expect(within(card).getByRole("heading", { name: "生命来源" })).toBeInTheDocument();
    expect(within(card).getByText(/谁使生命开始？/)).toBeInTheDocument();
    expect(within(card).getByText(/STRONG_CANDIDATE/)).toBeInTheDocument();
    expect(within(card).getByText(/HIGH/)).toBeInTheDocument();
    expect(await within(card).findByRole("heading", { name: "Luke 1" })).toBeInTheDocument();
    expect(await within(card).findByRole("heading", { name: "1 Samuel 1" })).toBeInTheDocument();
    expect(within(card).getByRole("region", { name: "反证与限制" })).toBeInTheDocument();

    expect(screen.getByRole("navigation", { name: "21章主题选择器" })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /主题 21|主题21/ }).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "下一主题" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "上一主题" })).toBeDisabled();

    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(screen.getByRole("article", { name: "选中主题卡" })).toBeVisible();
  });
});
