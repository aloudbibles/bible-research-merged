// @vitest-environment jsdom
import { act, cleanup, render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewedThemeChainFormulaView } from "../../src/features/formulaThemeChain/ReviewedThemeChainFormulaView.js";
import type { ReviewedThemeChainReader } from "../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeNote,
  ReviewedThemeStepMemberContent,
} from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

afterEach(cleanup);

async function findNavigationButton(): Promise<HTMLElement> {
  await screen.findByText("Step 1 · 类型：STEP");
  return screen.getByRole("button", { name: "在阅读与比较中打开" });
}

function createNavigationAnchor(
  overrides: Partial<ReviewedThemeAnchor> = {},
): ReviewedThemeAnchor {
  return {
    anchorId: "anchor",
    anchorOrder: 1,
    workCode: null,
    bookCode: "Luke",
    startChapter: 1,
    startVerse: 1,
    endChapter: 1,
    endVerse: 1,
    sourceReference: "此字段不用于解析导航范围",
    ...overrides,
  };
}

function createStepMemberContent(
  memberId: string,
  referenceKind: ReviewedThemeStepMemberContent["referenceKind"],
  anchors: readonly ReviewedThemeAnchor[],
): ReviewedThemeStepMemberContent {
  return {
    stepMemberId: `${memberId}-content`,
    memberId,
    sourceReference: "此字段不用于解析导航范围",
    observation: null,
    referenceKind,
    anchors,
  };
}

function createReviewedNote(
  chapterThemeId: string,
  title = "重试成功注记",
  content = "重试后读取的说明",
): ReviewedThemeNote {
  return {
    noteId: `note-${chapterThemeId}`,
    chapterThemeId,
    noteType: "METHOD",
    title,
    content,
    displayOrder: 1,
  };
}

function createNavigationReader(
  leftContent: ReviewedThemeStepMemberContent,
  rightContent: ReviewedThemeStepMemberContent,
  memberWorkCodes: readonly [string | null, string | null] = ["MEMBER_LEFT", "MEMBER_RIGHT"],
): ReviewedThemeChainReader {
  const chapterSummary: ReviewedChapterThemeSummary = {
    chapterThemeId: "navigation-chapter",
    sequenceNo: 1,
    themeName: "导航测试主题",
    themeShortLabel: "导航测试主题",
    commonQuestion: "导航测试问题",
    compactQuestion: null,
    boundaryCounterevidence: null,
    researchStatus: "CANDIDATE",
    researchConfidence: "HIGH",
    memberContent: [],
  };
  const overview: ReviewedThemeChainOverview = {
    dataset: {
      datasetId: "navigation-dataset",
      datasetCode: "NAVIGATION",
      title: "导航测试",
      currentRevision: {
        revisionId: "navigation-revision",
        revisionNumber: 1,
        publicationStatus: "PUBLISHED",
        sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
        sourceFileName: "navigation.txt",
        sourceFileHash: "0".repeat(64),
        sourceProvider: "test",
        importerVersion: "test",
        contentHash: "1".repeat(64),
        parentRevisionId: null,
        supersedesRevisionId: null,
      },
    },
    members: [
      {
        memberId: "left",
        memberKey: "Left",
        workCode: memberWorkCodes[0],
        bookCode: "Luke",
        bookLabel: "左侧",
        startChapter: 1,
        endChapter: 24,
        canonicalOrder: 1,
      },
      {
        memberId: "right",
        memberKey: "Right",
        workCode: memberWorkCodes[1],
        bookCode: "Mark",
        bookLabel: "右侧",
        startChapter: 1,
        endChapter: 16,
        canonicalOrder: 2,
      },
    ],
    chapters: [chapterSummary],
    transitions: [],
  };
  const step = {
    themeStepId: "navigation-step",
    rowType: "STEP" as const,
    sourceRowType: "STEP",
    stepNo: 1,
    focus: "导航测试 Step",
    correspondence: null,
    strengthCode: "STRONG" as const,
    strengthLabel: "强",
    evidenceStrength: "STRONG" as const,
    supportAssessment: "SUPPORTED" as const,
    anomaly: null,
    interpretation: null,
    displayOrder: 1,
    memberContent: [leftContent, rightContent],
  };
  const chapter: ReviewedChapterThemeDetail = {
    ...chapterSummary,
    displayOrder: 1,
    sourceSheet: "test",
    sourceRow: 1,
    steps: [step],
    notes: [],
    incomingTransitions: [],
    outgoingTransitions: [],
  };
  return {
    listDatasets: vi.fn(async () => []),
    loadOverview: vi.fn(async () => overview),
    loadChapter: vi.fn(async () => chapter),
    listNotes: vi.fn(async () => []),
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

function overviewForDataset(
  overview: ReviewedThemeChainOverview,
  datasetId: string,
  title: string,
): ReviewedThemeChainOverview {
  return {
    ...overview,
    dataset: { ...overview.dataset, datasetId, title },
    chapters: overview.chapters.map((chapter, index) => ({
      ...chapter,
      chapterThemeId: `${datasetId}-chapter-${index + 1}`,
    })),
  };
}

async function createRaceReader(
  chapterLoads = new Map<number, Promise<ReviewedChapterThemeDetail | null>>(),
) {
  const reader = createNavigationReader(
    createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
    createStepMemberContent("right", "VERSE", [
      createNavigationAnchor({ bookCode: "Mark" }),
    ]),
  );
  const baseOverview = await reader.loadOverview("race-dataset");
  if (!baseOverview) throw new Error("Expected a test overview.");

  const chapters: ReviewedChapterThemeSummary[] = [1, 2].map((sequenceNo) => ({
    ...baseOverview.chapters[0],
    chapterThemeId: `race-chapter-${sequenceNo}`,
    sequenceNo,
    themeName: `章节主题${sequenceNo}`,
    themeShortLabel: `章节主题${sequenceNo}`,
    commonQuestion: `章节问题${sequenceNo}`,
  }));
  const overview: ReviewedThemeChainOverview = {
    ...baseOverview,
    dataset: {
      ...baseOverview.dataset,
      datasetId: "race-dataset",
      title: "竞态测试数据集",
    },
    chapters,
  };
  const details = new Map<number, ReviewedChapterThemeDetail>(
    chapters.map((summary) => {
      const stepCount = summary.sequenceNo === 1 ? 2 : 1;
      const steps = Array.from({ length: stepCount }, (_, index) => {
        const stepNumber = index + 1;
        return {
          themeStepId: `step-${summary.sequenceNo}-${stepNumber}`,
          rowType: "STEP" as const,
          sourceRowType: "STEP",
          stepNo: stepNumber,
          focus: `Chapter ${summary.sequenceNo} Step ${stepNumber}`,
          correspondence: null,
          strengthCode: "STRONG" as const,
          strengthLabel: "强",
          evidenceStrength: "STRONG" as const,
          supportAssessment: "SUPPORTED" as const,
          anomaly: null,
          interpretation: null,
          displayOrder: stepNumber,
          memberContent: [
            createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
            createStepMemberContent("right", "VERSE", [
              createNavigationAnchor({ bookCode: "Mark" }),
            ]),
          ],
        };
      });
      return [summary.sequenceNo, {
        ...summary,
        displayOrder: summary.sequenceNo,
        sourceSheet: "test",
        sourceRow: summary.sequenceNo,
        steps,
        notes: [],
        incomingTransitions: [],
        outgoingTransitions: [],
        memberContent: [],
      }];
    }),
  );

  reader.loadOverview = vi.fn(async () => overview);
  reader.loadChapter = vi.fn(async (_datasetId, sequenceNo) =>
    chapterLoads.get(sequenceNo) ?? details.get(sequenceNo) ?? null
  );
  reader.listNotes = vi.fn(async () => []);
  return { reader, overview, details };
}

describe("ReviewedThemeChainFormulaView", () => {
  it("keeps the faster second chapter when the first chapter resolves late", async () => {
    const firstChapter = deferred<ReviewedChapterThemeDetail | null>();
    const secondChapter = deferred<ReviewedChapterThemeDetail | null>();
    const { reader, details } = await createRaceReader(new Map([
      [1, firstChapter.promise],
      [2, secondChapter.promise],
    ]));
    render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);

    await screen.findByRole("button", { name: "01 章节主题1" });
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    await screen.findAllByText("正在读取当前章节主题…");
    await act(async () => secondChapter.resolve(details.get(2) ?? null));
    await screen.findByRole("button", { name: /Chapter 2 Step 1/ });
    await act(async () => firstChapter.resolve(details.get(1) ?? null));

    expect(screen.getByRole("button", { name: /Chapter 2 Step 1/ })).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("button", { name: /Chapter 1 Step/ })).not.toBeInTheDocument();
  });

  it("does not show a late first-chapter failure after the second chapter succeeds", async () => {
    const firstChapter = deferred<ReviewedChapterThemeDetail | null>();
    const secondChapter = deferred<ReviewedChapterThemeDetail | null>();
    const { reader, details } = await createRaceReader(new Map([
      [1, firstChapter.promise],
      [2, secondChapter.promise],
    ]));
    render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);

    await screen.findByRole("button", { name: "01 章节主题1" });
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    await act(async () => secondChapter.resolve(details.get(2) ?? null));
    await screen.findByRole("button", { name: /Chapter 2 Step 1/ });
    await act(async () => firstChapter.reject(new Error("Chapter 1 failed")));

    expect(screen.getByRole("button", { name: /Chapter 2 Step 1/ })).toBeInTheDocument();
    expect(screen.queryByText("Chapter 1 failed")).not.toBeInTheDocument();
    expect(screen.queryByText("Chapter 1 failed")).not.toBeInTheDocument();
  });

  it("clears the previous chapter while loading and shows only the selected chapter failure", async () => {
    const secondChapter = deferred<ReviewedChapterThemeDetail | null>();
    const { reader } = await createRaceReader(new Map([[2, secondChapter.promise]]));
    render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);

    await screen.findByRole("button", { name: /Chapter 1 Step 1/ });
    fireEvent.click(screen.getByRole("button", { name: /Chapter 1 Step 2/ }));
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    await screen.findAllByText("正在读取当前章节主题…");
    expect(screen.getByRole("list", { name: "章节主题目录" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Chapter 1 Step/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "在阅读与比较中打开" })).toBeDisabled();

    await act(async () => secondChapter.reject(new Error("Chapter 2 failed")));
    expect(screen.getByText("当前章节主题读取失败：Chapter 2 failed")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Chapter 1 Step/ })).not.toBeInTheDocument();
  });

  it("keeps the new dataset overview when the previous dataset resolves late", async () => {
    const firstOverview = deferred<ReviewedThemeChainOverview | null>();
    const { reader, overview } = await createRaceReader();
    const datasetA = overviewForDataset(overview, "dataset-a", "Dataset A");
    const datasetB = overviewForDataset(overview, "dataset-b", "Dataset B");
    reader.loadOverview = vi.fn((datasetId) =>
      datasetId === "dataset-a" ? firstOverview.promise : Promise.resolve(datasetB)
    );
    const view = render(<ReviewedThemeChainFormulaView datasetId="dataset-a" reader={reader} />);

    view.rerender(<ReviewedThemeChainFormulaView datasetId="dataset-b" reader={reader} />);
    await screen.findByText("Dataset B");
    await screen.findByRole("button", { name: /Chapter 1 Step 1/ });
    await act(async () => firstOverview.resolve(datasetA));

    expect(screen.getByText("Dataset B")).toBeInTheDocument();
    expect(screen.queryByText("Dataset A")).not.toBeInTheDocument();
  });

  it("retries a failed overview without loading chapters or Notes until it succeeds", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadOverview = reader.loadOverview;
    reader.loadOverview = vi.fn<ReviewedThemeChainReader["loadOverview"]>()
      .mockRejectedValueOnce(new Error("First overview failure"))
      .mockImplementationOnce(() => loadOverview("navigation-dataset"));
    render(<ReviewedThemeChainFormulaView datasetId="navigation-dataset" reader={reader} />);

    expect(await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：First overview failure",
    )).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重试主题目录" })).toBeEnabled();
    expect(reader.loadChapter).not.toHaveBeenCalled();
    expect(reader.listNotes).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "重试主题目录" }));

    expect(await screen.findByText("Step 1 · 类型：STEP")).toBeInTheDocument();
    expect(screen.getByRole("list", { name: "章节主题目录" })).toBeInTheDocument();
    expect(reader.loadOverview).toHaveBeenCalledTimes(2);
    expect(reader.loadChapter).toHaveBeenCalledTimes(1);
    expect(reader.loadChapter).toHaveBeenCalledWith("navigation-dataset", 1);
    expect(reader.listNotes).toHaveBeenCalledTimes(1);
  });

  it("replaces a failed overview retry error and hides all chapter content", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.loadOverview = vi.fn<ReviewedThemeChainReader["loadOverview"]>()
      .mockRejectedValueOnce(new Error("First overview failure"))
      .mockRejectedValueOnce(new Error("Second overview failure"));
    render(<ReviewedThemeChainFormulaView datasetId="navigation-dataset" reader={reader} />);

    expect(await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：First overview failure",
    )).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试主题目录" }));

    expect(await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：Second overview failure",
    )).toBeInTheDocument();
    expect(screen.queryByText(
      "Reviewed Theme Chain主题目录读取失败：First overview failure",
    )).not.toBeInTheDocument();
    expect(screen.queryByRole("list", { name: "章节主题目录" })).not.toBeInTheDocument();
    expect(screen.queryByText("Step 1 · 类型：STEP")).not.toBeInTheDocument();
    expect(reader.loadChapter).not.toHaveBeenCalled();
    expect(reader.listNotes).not.toHaveBeenCalled();
  });

  it("disables overview retry while its request is pending and prevents duplicate calls", async () => {
    const retryOverview = deferred<ReviewedThemeChainOverview | null>();
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadOverview = reader.loadOverview;
    reader.loadOverview = vi.fn<ReviewedThemeChainReader["loadOverview"]>()
      .mockRejectedValueOnce(new Error("Initial overview failure"))
      .mockImplementationOnce(() => retryOverview.promise);
    render(<ReviewedThemeChainFormulaView datasetId="navigation-dataset" reader={reader} />);

    await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：Initial overview failure",
    );
    fireEvent.click(screen.getByRole("button", { name: "重试主题目录" }));

    const retryButton = await screen.findByRole("button", {
      name: "正在重试主题目录…",
    });
    expect(retryButton).toBeDisabled();
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(reader.loadOverview).toHaveBeenCalledTimes(2);
    fireEvent.click(retryButton);
    expect(reader.loadOverview).toHaveBeenCalledTimes(2);
    expect(reader.loadChapter).not.toHaveBeenCalled();
    expect(reader.listNotes).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "在阅读与比较中打开" })).not.toBeInTheDocument();

    await act(async () => retryOverview.resolve(await loadOverview("navigation-dataset")));
  });

  it("does not let a late overview retry replace a newer dataset", async () => {
    const retryOverview = deferred<ReviewedThemeChainOverview | null>();
    const { reader, overview } = await createRaceReader();
    const datasetA = overviewForDataset(overview, "dataset-a", "Dataset A");
    const datasetB = overviewForDataset(overview, "dataset-b", "Dataset B");
    let datasetACalls = 0;
    reader.loadOverview = vi.fn((datasetId) => {
      if (datasetId === "dataset-a") {
        datasetACalls += 1;
        return datasetACalls === 1
          ? Promise.reject(new Error("Dataset A initial failure"))
          : retryOverview.promise;
      }
      return Promise.resolve(datasetB);
    });
    const view = render(<ReviewedThemeChainFormulaView datasetId="dataset-a" reader={reader} />);

    await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：Dataset A initial failure",
    );
    fireEvent.click(screen.getByRole("button", { name: "重试主题目录" }));
    await screen.findByRole("button", { name: "正在重试主题目录…" });
    view.rerender(<ReviewedThemeChainFormulaView datasetId="dataset-b" reader={reader} />);
    await screen.findByText("Dataset B");
    await screen.findByRole("button", { name: /Chapter 1 Step 1/ });
    await act(async () => retryOverview.resolve(datasetA));

    expect(screen.getByText("Dataset B")).toBeInTheDocument();
    expect(screen.queryByText("Dataset A")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Chapter 1 Step 1/ })).toBeInTheDocument();
  });

  it("allows retry after an empty overview", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadOverview = reader.loadOverview;
    const overview = await loadOverview("navigation-dataset");
    if (!overview) throw new Error("Expected a test overview.");
    reader.loadOverview = vi.fn<ReviewedThemeChainReader["loadOverview"]>()
      .mockResolvedValueOnce({ ...overview, chapters: [] })
      .mockImplementationOnce(() => loadOverview("navigation-dataset"));
    render(<ReviewedThemeChainFormulaView datasetId="navigation-dataset" reader={reader} />);

    expect(await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：当前没有可用章节主题。",
    )).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试主题目录" }));

    expect(await screen.findByText("Step 1 · 类型：STEP")).toBeInTheDocument();
    expect(reader.loadOverview).toHaveBeenCalledTimes(2);
  });

  it("shows a stable fallback for a non-Error overview failure", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.loadOverview = vi.fn<ReviewedThemeChainReader["loadOverview"]>()
      .mockRejectedValue("failure");
    render(<ReviewedThemeChainFormulaView datasetId="navigation-dataset" reader={reader} />);

    expect(await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：未知错误",
    )).toBeInTheDocument();
  });

  it("ignores an overview retry completion after unmount", async () => {
    const retryOverview = deferred<ReviewedThemeChainOverview | null>();
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadOverview = reader.loadOverview;
    reader.loadOverview = vi.fn<ReviewedThemeChainReader["loadOverview"]>()
      .mockRejectedValueOnce(new Error("Initial overview failure"))
      .mockImplementationOnce(() => retryOverview.promise);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const view = render(<ReviewedThemeChainFormulaView datasetId="navigation-dataset" reader={reader} />);

    await screen.findByText(
      "Reviewed Theme Chain主题目录读取失败：Initial overview failure",
    );
    fireEvent.click(screen.getByRole("button", { name: "重试主题目录" }));
    await screen.findByRole("button", { name: "正在重试主题目录…" });
    const { container } = view;
    view.unmount();
    const unmountedMarkup = container.innerHTML;

    try {
      await act(async () => retryOverview.resolve(await loadOverview("navigation-dataset")));
      expect(container.innerHTML).toBe(unmountedMarkup);
      expect(consoleError).not.toHaveBeenCalled();
    } finally {
      consoleError.mockRestore();
    }
  });

  it("ignores an in-flight chapter completion after unmount", async () => {
    const chapter = deferred<ReviewedChapterThemeDetail | null>();
    const { reader } = await createRaceReader(new Map([[1, chapter.promise]]));
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const view = render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);
    await screen.findByRole("button", { name: "01 章节主题1" });
    const { container } = view;
    view.unmount();
    const unmountedMarkup = container.innerHTML;

    await act(async () => chapter.resolve(null));

    expect(container.innerHTML).toBe(unmountedMarkup);
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("selects the first ordinary Step of the newly loaded chapter", async () => {
    const secondChapter = deferred<ReviewedChapterThemeDetail | null>();
    const { reader, details } = await createRaceReader(new Map([[2, secondChapter.promise]]));
    render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);

    const secondStep = await screen.findByRole("button", { name: /Chapter 1 Step 2/ });
    fireEvent.click(secondStep);
    expect(secondStep).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    await act(async () => secondChapter.resolve(details.get(2) ?? null));

    const newChapterStep = await screen.findByRole("button", { name: /Chapter 2 Step 1/ });
    expect(newChapterStep).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("button", { name: /Chapter 1 Step 2/ })).not.toBeInTheDocument();
  });

  it("disables navigation while a chapter loads and enables it after its anchors load", async () => {
    const secondChapter = deferred<ReviewedChapterThemeDetail | null>();
    const { reader, details } = await createRaceReader(new Map([[2, secondChapter.promise]]));
    render(
      <ReviewedThemeChainFormulaView
        datasetId="race-dataset"
        reader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    await screen.findByRole("button", { name: /Chapter 1 Step 1/ });
    const openButton = screen.getByRole("button", { name: "在阅读与比较中打开" });
    expect(openButton).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    expect(openButton).toBeDisabled();
    await act(async () => secondChapter.resolve(details.get(2) ?? null));
    expect(await screen.findByRole("button", { name: "在阅读与比较中打开" })).toBeEnabled();
  });

  it("opens the selected Step's single-verse anchors using canonical chapter coordinates", async () => {
    const onOpenReadingAndComparison = vi.fn();
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [
        createNavigationAnchor({
          workCode: "ANCHOR_LEFT",
          bookCode: "Luke",
          startChapter: 1,
          startVerse: 9,
          endVerse: 9,
        }),
      ]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({
          bookCode: "Mark",
          startChapter: 1,
          startVerse: 4,
          endVerse: 4,
        }),
      ]),
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        leftWorkCode="FALLBACK_LEFT"
        rightWorkCode="FALLBACK_RIGHT"
        onOpenReadingAndComparison={onOpenReadingAndComparison}
      />,
    );

    const openButton = await findNavigationButton();
    expect(openButton).toBeEnabled();
    fireEvent.click(openButton);
    expect(onOpenReadingAndComparison).toHaveBeenCalledWith({
      left: {
        workCode: "ANCHOR_LEFT",
        absoluteChapterNumber: 974,
        requestedVerseRange: { verseStart: 9, verseEnd: 9 },
      },
      right: {
        workCode: "MEMBER_RIGHT",
        absoluteChapterNumber: 958,
        requestedVerseRange: { verseStart: 4, verseEnd: 4 },
      },
    });
  });

  it("opens VERSE_RANGE anchors with their inclusive start and end", async () => {
    const onOpenReadingAndComparison = vi.fn();
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE_RANGE", [
        createNavigationAnchor({ startVerse: 3, endVerse: 8 }),
      ]),
      createStepMemberContent("right", "VERSE_RANGE", [
        createNavigationAnchor({
          bookCode: "Mark",
          startVerse: 10,
          endVerse: 14,
        }),
      ]),
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        onOpenReadingAndComparison={onOpenReadingAndComparison}
      />,
    );

    fireEvent.click(await findNavigationButton());
    expect(onOpenReadingAndComparison).toHaveBeenCalledWith({
      left: {
        workCode: "MEMBER_LEFT",
        absoluteChapterNumber: 974,
        requestedVerseRange: { verseStart: 3, verseEnd: 8 },
      },
      right: {
        workCode: "MEMBER_RIGHT",
        absoluteChapterNumber: 958,
        requestedVerseRange: { verseStart: 10, verseEnd: 14 },
      },
    });
  });

  it("opens WHOLE_CHAPTER anchors without a requested verse range", async () => {
    const onOpenReadingAndComparison = vi.fn();
    const reader = createNavigationReader(
      createStepMemberContent("left", "WHOLE_CHAPTER", [
        createNavigationAnchor({ startVerse: null, endVerse: null }),
      ]),
      createStepMemberContent("right", "WHOLE_CHAPTER", [
        createNavigationAnchor({
          bookCode: "Mark",
          startVerse: null,
          endVerse: null,
        }),
      ]),
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        onOpenReadingAndComparison={onOpenReadingAndComparison}
      />,
    );

    fireEvent.click(await findNavigationButton());
    expect(onOpenReadingAndComparison).toHaveBeenCalledWith({
      left: {
        workCode: "MEMBER_LEFT",
        absoluteChapterNumber: 974,
        requestedVerseRange: null,
      },
      right: {
        workCode: "MEMBER_RIGHT",
        absoluteChapterNumber: 958,
        requestedVerseRange: null,
      },
    });
  });

  it("uses the supplied pane WorkCodes only when neither anchor nor member has one", async () => {
    const onOpenReadingAndComparison = vi.fn();
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [
        createNavigationAnchor({ workCode: null }),
      ]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ workCode: null, bookCode: "Mark" }),
      ]),
      [null, null],
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        leftWorkCode="FALLBACK_LEFT"
        rightWorkCode="FALLBACK_RIGHT"
        onOpenReadingAndComparison={onOpenReadingAndComparison}
      />,
    );

    fireEvent.click(await findNavigationButton());
    expect(onOpenReadingAndComparison).toHaveBeenCalledWith({
      left: {
        workCode: "FALLBACK_LEFT",
        absoluteChapterNumber: 974,
        requestedVerseRange: { verseStart: 1, verseEnd: 1 },
      },
      right: {
        workCode: "FALLBACK_RIGHT",
        absoluteChapterNumber: 958,
        requestedVerseRange: { verseStart: 1, verseEnd: 1 },
      },
    });
  });

  it("uses the lowest anchorOrder segment for MULTI_RANGE and explains the first-segment behavior", async () => {
    const onOpenReadingAndComparison = vi.fn();
    const reader = createNavigationReader(
      createStepMemberContent("left", "MULTI_RANGE", [
        createNavigationAnchor({
          anchorId: "later-segment",
          anchorOrder: 2,
          startVerse: 20,
          endVerse: 22,
        }),
        createNavigationAnchor({
          anchorId: "first-segment",
          anchorOrder: 1,
          startVerse: 5,
          endVerse: 7,
        }),
      ]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({
          bookCode: "Mark",
          startVerse: 2,
          endVerse: 2,
        }),
      ]),
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        onOpenReadingAndComparison={onOpenReadingAndComparison}
      />,
    );

    await findNavigationButton();
    expect(screen.getByText("多段引用默认打开第一段。")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "在阅读与比较中打开" }));
    expect(onOpenReadingAndComparison).toHaveBeenCalledWith({
      left: {
        workCode: "MEMBER_LEFT",
        absoluteChapterNumber: 974,
        requestedVerseRange: { verseStart: 5, verseEnd: 7 },
      },
      right: {
        workCode: "MEMBER_RIGHT",
        absoluteChapterNumber: 958,
        requestedVerseRange: { verseStart: 2, verseEnd: 2 },
      },
    });
  });

  it("disables navigation with a specific reason when one side has no formal anchor", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", []),
      createStepMemberContent("right", "VERSE", [createNavigationAnchor()]),
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await findNavigationButton()).toBeDisabled();
    expect(screen.getByText("当前Step没有两侧正式Anchor。")).toBeInTheDocument();
  });

  it("disables navigation when one side has an UNPARSEABLE reference", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "UNPARSEABLE", []),
      createStepMemberContent("right", "VERSE", [createNavigationAnchor()]),
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await findNavigationButton()).toBeDisabled();
    expect(screen.getByText("左侧Anchor不可导航。")).toBeInTheDocument();
  });

  it.each(["NONE", "NARRATIVE_SCOPE"] as const)(
    "does not navigate a %s reference",
    async (referenceKind) => {
      const reader = createNavigationReader(
        createStepMemberContent("left", referenceKind, [createNavigationAnchor()]),
        createStepMemberContent("right", "VERSE", [
          createNavigationAnchor({ bookCode: "Mark" }),
        ]),
      );
      render(
        <ReviewedThemeChainFormulaView
          datasetId="navigation-dataset"
          reader={reader}
          onOpenReadingAndComparison={vi.fn()}
        />,
      );

      expect(await findNavigationButton()).toBeDisabled();
      expect(screen.getByText(referenceKind === "NONE"
        ? "当前Step没有两侧正式Anchor。"
        : "左侧Anchor不可导航。")).toBeInTheDocument();
    },
  );

  it("disables navigation and reports when the callback capability is absent", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    expect(await findNavigationButton()).toBeDisabled();
    expect(screen.getByText("当前运行环境没有阅读与比较导航能力。")).toBeInTheDocument();
  });

  it("keeps chapter, Step, comparison and navigation available when Notes loading fails", async () => {
    const reader = createNavigationReader(
      {
        ...createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
        observation: "左侧来源观察",
      },
      {
        ...createStepMemberContent("right", "VERSE", [
          createNavigationAnchor({ bookCode: "Mark" }),
        ]),
        observation: "右侧来源观察",
      },
    );
    reader.listNotes = vi.fn(async () => {
      throw new Error("Notes read failed");
    });
    const onOpenReadingAndComparison = vi.fn();
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        onOpenReadingAndComparison={onOpenReadingAndComparison}
      />,
    );

    expect(await screen.findByText("研究说明与限制读取失败：Notes read failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重试研究说明" })).toBeEnabled();
    expect(screen.getByText("导航测试问题")).toBeInTheDocument();
    expect(screen.getByText("Step 1 · 类型：STEP")).toBeInTheDocument();
    expect(screen.queryByText("当前章节主题加载失败。")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(await screen.findByText("左侧来源观察")).toBeInTheDocument();
    expect(screen.getByText("右侧来源观察")).toBeInTheDocument();
    const openButton = screen.getByRole("button", { name: "在阅读与比较中打开" });
    expect(openButton).toBeEnabled();
    fireEvent.click(openButton);
    expect(onOpenReadingAndComparison).toHaveBeenCalledTimes(1);
  });

  it("retries a failed chapter without reloading the overview or Notes", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadChapter = reader.loadChapter;
    reader.loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>()
      .mockRejectedValueOnce(new Error("First chapter failure"))
      .mockImplementationOnce(async (datasetId, sequenceNo) => {
        const chapter = await loadChapter(datasetId, sequenceNo);
        const firstStep = chapter?.steps[0];
        return chapter && firstStep
          ? {
              ...chapter,
              steps: [
                firstStep,
                {
                  ...firstStep,
                  themeStepId: "second-navigation-step",
                  stepNo: 2,
                  focus: "第二个导航测试 Step",
                  displayOrder: 2,
                },
              ],
            }
          : chapter;
      });
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );

    expect(await screen.findByText("当前章节主题读取失败：First chapter failure")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重试当前章节" })).toBeEnabled();
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);
    expect(reader.listNotes).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "重试当前章节" }));

    const step = await screen.findByText("Step 1 · 类型：STEP");
    expect(step).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^导航测试 Step/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: /第二个导航测试 Step/ })).not.toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: "在阅读与比较中打开" })).toBeEnabled();
    expect(reader.loadChapter).toHaveBeenCalledTimes(2);
    expect(reader.loadChapter).toHaveBeenLastCalledWith("navigation-dataset", 1);
    expect(reader.loadOverview).toHaveBeenCalledTimes(1);
    expect(reader.listNotes).toHaveBeenCalledTimes(1);
  });

  it("replaces a chapter error when retry fails and keeps the chapter directory", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>()
      .mockRejectedValueOnce(new Error("First chapter failure"))
      .mockRejectedValueOnce(new Error("Second chapter failure"));
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    expect(await screen.findByText("当前章节主题读取失败：First chapter failure")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试当前章节" }));

    expect(await screen.findByText("当前章节主题读取失败：Second chapter failure")).toBeInTheDocument();
    expect(screen.queryByText("当前章节主题读取失败：First chapter failure")).not.toBeInTheDocument();
    expect(screen.getByRole("list", { name: "章节主题目录" })).toBeInTheDocument();
    expect(screen.queryByText("Step 1 · 类型：STEP")).not.toBeInTheDocument();
  });

  it("disables chapter retry while its request is pending", async () => {
    const retryChapter = deferred<ReviewedChapterThemeDetail | null>();
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadChapter = reader.loadChapter;
    reader.loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>()
      .mockRejectedValueOnce(new Error("First chapter failure"))
      .mockReturnValueOnce(retryChapter.promise);
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    await screen.findByText("当前章节主题读取失败：First chapter failure");
    fireEvent.click(screen.getByRole("button", { name: "重试当前章节" }));

    const retryButton = await screen.findByRole("button", { name: "正在重试当前章节…" });
    expect(retryButton).toBeDisabled();
    expect(screen.getByText("正在重试当前章节…", { selector: "p" })).toHaveAttribute("aria-live", "polite");
    fireEvent.click(retryButton);
    expect(reader.loadChapter).toHaveBeenCalledTimes(2);

    await act(async () => retryChapter.resolve(await loadChapter("navigation-dataset", 1)));
    expect(screen.getByText("Step 1 · 类型：STEP")).toBeInTheDocument();
  });

  it("ignores an old chapter retry result after selecting another chapter", async () => {
    const chapterOneRetry = deferred<ReviewedChapterThemeDetail | null>();
    const { reader, details } = await createRaceReader();
    let chapterOneLoads = 0;
    reader.loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>((_datasetId, sequenceNo) => {
      if (sequenceNo === 1) {
        chapterOneLoads += 1;
        if (chapterOneLoads === 1) return Promise.reject(new Error("Chapter 1 first failure"));
        return chapterOneRetry.promise;
      }
      return Promise.resolve(details.get(sequenceNo) ?? null);
    });
    render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);

    expect(await screen.findByText("当前章节主题读取失败：Chapter 1 first failure")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试当前章节" }));
    await screen.findByRole("button", { name: "正在重试当前章节…" });
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    expect(await screen.findByRole("button", { name: /Chapter 2 Step 1/ })).toBeInTheDocument();

    await act(async () => chapterOneRetry.resolve(details.get(1) ?? null));

    expect(screen.getByRole("button", { name: /Chapter 2 Step 1/ })).toHaveAttribute("aria-current", "true");
    expect(screen.queryByRole("button", { name: /Chapter 1 Step/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Chapter 1 first failure")).not.toBeInTheDocument();
  });

  it("shows Notes loaded before the chapter retry without rereading them", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadChapter = reader.loadChapter;
    reader.loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>()
      .mockRejectedValueOnce(new Error("Chapter read failed"))
      .mockImplementationOnce((datasetId, sequenceNo) => loadChapter(datasetId, sequenceNo));
    reader.listNotes = vi.fn(async () => [createReviewedNote("navigation-chapter")]);
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    await screen.findByText("当前章节主题读取失败：Chapter read failed");
    expect(screen.queryByText("重试成功注记")).not.toBeInTheDocument();
    expect(reader.listNotes).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "重试当前章节" }));

    expect(await screen.findByText("重试成功注记")).toBeInTheDocument();
    expect(reader.listNotes).toHaveBeenCalledTimes(1);
  });

  it("preserves a Notes error when the chapter retry succeeds", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    const loadChapter = reader.loadChapter;
    reader.loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>()
      .mockRejectedValueOnce(new Error("Chapter read failed"))
      .mockImplementationOnce((datasetId, sequenceNo) => loadChapter(datasetId, sequenceNo));
    reader.listNotes = vi.fn<ReviewedThemeChainReader["listNotes"]>()
      .mockRejectedValueOnce(new Error("Notes read failed"));
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    await screen.findByText("当前章节主题读取失败：Chapter read failed");
    expect(reader.listNotes).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "重试当前章节" }));

    expect(await screen.findByText("Step 1 · 类型：STEP")).toBeInTheDocument();
    expect(screen.getByText("研究说明与限制读取失败：Notes read failed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重试研究说明" })).toBeEnabled();
    expect(reader.listNotes).toHaveBeenCalledTimes(1);
  });

  it("shows a neutral reason for non-Error chapter failures", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.loadChapter = vi.fn<ReviewedThemeChainReader["loadChapter"]>()
      .mockRejectedValue("failure");
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    expect(await screen.findByText("当前章节主题读取失败：未知错误")).toBeInTheDocument();
  });

  it("retries failed Notes independently without reloading the chapter", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.listNotes = vi.fn<ReviewedThemeChainReader["listNotes"]>()
      .mockRejectedValueOnce(new Error("First Notes failure"))
      .mockResolvedValueOnce([createReviewedNote("navigation-chapter")]);
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    expect(await screen.findByText("研究说明与限制读取失败：First Notes failure")).toBeInTheDocument();
    expect(screen.getByText("导航测试问题")).toBeInTheDocument();
    expect(screen.getByText("Step 1 · 类型：STEP")).toBeInTheDocument();
    const chapterLoadCount = vi.mocked(reader.loadChapter).mock.calls.length;

    fireEvent.click(screen.getByRole("button", { name: "重试研究说明" }));

    const notesSummary = await screen.findByText("研究说明与限制", { selector: "summary" });
    expect(notesSummary.closest("details")).toHaveTextContent("重试后读取的说明");
    expect(screen.queryByText("研究说明与限制读取失败：First Notes failure")).not.toBeInTheDocument();
    expect(reader.listNotes).toHaveBeenCalledTimes(2);
    expect(reader.loadChapter).toHaveBeenCalledTimes(chapterLoadCount);
    expect(screen.getByText("Step 1 · 类型：STEP")).toBeInTheDocument();
  });

  it("replaces a Notes error when the retry also fails", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.listNotes = vi.fn<ReviewedThemeChainReader["listNotes"]>()
      .mockRejectedValueOnce(new Error("First Notes failure"))
      .mockRejectedValueOnce(new Error("Second Notes failure"));
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    expect(await screen.findByText("研究说明与限制读取失败：First Notes failure")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试研究说明" }));

    expect(await screen.findByText("研究说明与限制读取失败：Second Notes failure")).toBeInTheDocument();
    expect(screen.queryByText("研究说明与限制读取失败：First Notes failure")).not.toBeInTheDocument();
    expect(screen.getByText("Step 1 · 类型：STEP")).toBeInTheDocument();
  });

  it("disables the Notes retry while its request is pending", async () => {
    const retryNotes = deferred<readonly ReviewedThemeNote[]>();
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.listNotes = vi.fn<ReviewedThemeChainReader["listNotes"]>()
      .mockRejectedValueOnce(new Error("First Notes failure"))
      .mockReturnValueOnce(retryNotes.promise);
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    await screen.findByText("研究说明与限制读取失败：First Notes failure");
    fireEvent.click(screen.getByRole("button", { name: "重试研究说明" }));

    const retryButton = await screen.findByRole("button", { name: "正在重试研究说明…" });
    expect(retryButton).toBeDisabled();
    expect(screen.getByText("正在重试研究说明…", { selector: "p" })).toHaveAttribute("aria-live", "polite");
    fireEvent.click(retryButton);
    expect(reader.listNotes).toHaveBeenCalledTimes(2);

    await act(async () => retryNotes.resolve([]));
    expect(screen.queryByRole("button", { name: /重试研究说明/ })).not.toBeInTheDocument();
  });

  it("ignores an old Notes failure after selecting another chapter", async () => {
    const firstChapterNotes = deferred<readonly ReviewedThemeNote[]>();
    const { reader } = await createRaceReader();
    reader.listNotes = vi.fn((datasetId, chapterThemeId) =>
      chapterThemeId === "race-chapter-1"
        ? firstChapterNotes.promise
        : Promise.resolve([])
    );
    render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);

    await screen.findByRole("button", { name: /Chapter 1 Step 1/ });
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    await screen.findByRole("button", { name: /Chapter 2 Step 1/ });
    await act(async () => firstChapterNotes.reject(new Error("Old chapter Notes failure")));

    expect(screen.queryByText("研究说明与限制读取失败：Old chapter Notes failure")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "重试研究说明" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Chapter 2 Step 1/ })).toBeInTheDocument();
  });

  it("clears the previous chapter Notes error and retry after chapter navigation", async () => {
    const { reader } = await createRaceReader();
    reader.listNotes = vi.fn<ReviewedThemeChainReader["listNotes"]>()
      .mockRejectedValueOnce(new Error("Chapter 1 Notes failure"))
      .mockResolvedValue([]);
    render(<ReviewedThemeChainFormulaView datasetId="race-dataset" reader={reader} />);

    expect(await screen.findByText("研究说明与限制读取失败：Chapter 1 Notes failure")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "02 章节主题2" }));
    await screen.findByRole("button", { name: /Chapter 2 Step 1/ });

    expect(screen.queryByText("研究说明与限制读取失败：Chapter 1 Notes failure")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "重试研究说明" })).not.toBeInTheDocument();
  });

  it("accepts an empty Notes retry without rendering an empty disclosure", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.listNotes = vi.fn<ReviewedThemeChainReader["listNotes"]>()
      .mockRejectedValueOnce(new Error("First Notes failure"))
      .mockResolvedValueOnce([]);
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    await screen.findByText("研究说明与限制读取失败：First Notes failure");
    fireEvent.click(screen.getByRole("button", { name: "重试研究说明" }));

    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.queryByText(/研究说明与限制读取失败/)).not.toBeInTheDocument();
    expect(screen.queryByText("研究说明与限制")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "重试研究说明" })).not.toBeInTheDocument();
  });

  it("shows a neutral reason for non-Error Notes failures", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.listNotes = vi.fn<ReviewedThemeChainReader["listNotes"]>()
      .mockRejectedValue("failure");
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    expect(await screen.findByText("研究说明与限制读取失败：未知错误")).toBeInTheDocument();
  });

  it("does not display Notes by themselves when the Reviewed Chapter read fails", async () => {
    const reader = createNavigationReader(
      createStepMemberContent("left", "VERSE", [createNavigationAnchor()]),
      createStepMemberContent("right", "VERSE", [
        createNavigationAnchor({ bookCode: "Mark" }),
      ]),
    );
    reader.loadChapter = vi.fn(async () => {
      throw new Error("Chapter read failed");
    });
    reader.listNotes = vi.fn(async () => [{
      noteId: "orphan-note",
      chapterThemeId: "navigation-chapter",
      noteType: "METHOD",
      title: "孤立备注",
      content: "不得在章节失败时显示",
      displayOrder: 1,
    }]);
    render(
      <ReviewedThemeChainFormulaView
        datasetId="navigation-dataset"
        reader={reader}
      />,
    );

    expect(await screen.findByText("当前章节主题读取失败：Chapter read failed")).toBeInTheDocument();
    expect(screen.queryByText("孤立备注")).not.toBeInTheDocument();
    expect(screen.queryByText("不得在章节失败时显示")).not.toBeInTheDocument();
  });

  it("keeps Reviewed chapters and Steps in the shared workspace while only the right panel switches", async () => {
    const chapters: ReviewedChapterThemeSummary[] = Array.from({ length: 21 }, (_, index) => ({
      chapterThemeId: `chapter-${index + 1}`,
      sequenceNo: index + 1,
      themeName: index === 0 ? "生命来源" : `主题${index + 1}`,
      themeShortLabel: index === 0 ? "生命来源" : `主题${index + 1}`,
      commonQuestion: index === 0 ? "谁使生命开始？" : `问题${index + 1}`,
      compactQuestion: null,
      boundaryCounterevidence: index === 0 ? "边界限制" : null,
      researchStatus: "STRONG_CANDIDATE",
      researchConfidence: "HIGH",
      memberContent: [],
    }));
    const reader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn<ReviewedThemeChainReader["loadOverview"]>(async () => ({
        dataset: {
          datasetId: "dataset:luke-1samuel-1-21",
          datasetCode: "LUKE_1SAMUEL",
          title: "Luke / 1 Samuel",
          currentRevision: {
            revisionId: "revision-reviewed",
            revisionNumber: 1,
            publicationStatus: "PUBLISHED",
            sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
            sourceFileName: "source.txt",
            sourceFileHash: "0".repeat(64),
            sourceProvider: "test",
            importerVersion: "test",
            contentHash: "1".repeat(64),
            parentRevisionId: null,
            supersedesRevisionId: null,
          },
        },
        members: [
          { memberId: "luke", memberKey: "Luke", workCode: "CUVS", bookCode: "LUK", bookLabel: "路加福音", startChapter: 1, endChapter: 21, canonicalOrder: 1 },
          { memberId: "samuel", memberKey: "1 Samuel", workCode: "CUVS", bookCode: "1SA", bookLabel: "撒母耳记上", startChapter: 1, endChapter: 21, canonicalOrder: 2 },
        ],
        chapters,
        transitions: Array.from({ length: 20 }, (_, index) => ({
          transitionId: `transition-${index + 1}-${index + 2}`,
          fromChapterThemeId: `chapter-${index + 1}`,
          toChapterThemeId: `chapter-${index + 2}`,
          fromSequenceNo: index + 1,
          toSequenceNo: index + 2,
          transitionLabel: `承接第${index + 2}章`,
          explanation: `从第${index + 1}章推进到第${index + 2}章`,
          strengthLabel: "强",
        })),
      })),
      loadChapter: vi.fn<ReviewedThemeChainReader["loadChapter"]>(async (_datasetId, sequenceNo) => ({
        ...chapters[sequenceNo - 1],
        displayOrder: 1,
        sourceSheet: "01",
        sourceRow: 2,
        steps: [
          {
            themeStepId: "step-ordinary",
            rowType: "STEP",
            sourceRowType: "STEP",
            stepNo: 1,
            focus: "出生开始于神的作为",
            correspondence: "生命来源对应",
            strengthCode: "STRONG",
            strengthLabel: "强",
            evidenceStrength: "STRONG",
            supportAssessment: "SUPPORTED",
            anomaly: null,
            interpretation: "共同研究说明",
            displayOrder: 1,
            memberContent: [],
          },
          {
            themeStepId: "step-second",
            rowType: "STEP",
            sourceRowType: "STEP",
            stepNo: 2,
            focus: "第二步焦点",
            correspondence: "第二步共同对应",
            strengthCode: "STRONG",
            strengthLabel: "强",
            evidenceStrength: "STRONG",
            supportAssessment: "SUPPORTED",
            anomaly: null,
            interpretation: null,
            displayOrder: 2,
            memberContent: [
              { stepMemberId: "step-luke", memberId: "luke", sourceReference: "路1:2", observation: "Luke独立观察", referenceKind: "VERSE_RANGE", anchors: [] },
              { stepMemberId: "step-samuel", memberId: "samuel", sourceReference: "撒上1:2", observation: "Samuel独立观察", referenceKind: "VERSE_RANGE", anchors: [] },
            ],
          },
          {
            themeStepId: "step-counter",
            rowType: "COUNTEREVIDENCE",
            sourceRowType: "COUNTEREVIDENCE",
            stepNo: 2,
            focus: "反证焦点",
            correspondence: null,
            strengthCode: "PARTIAL_SUPPORT",
            strengthLabel: "部分支持",
            evidenceStrength: "MEDIUM_STRONG",
            supportAssessment: "CONFLICT",
            anomaly: "异常",
            interpretation: null,
            displayOrder: 3,
            memberContent: [],
          },
          {
            themeStepId: "step-progress",
            rowType: "PROGRESSION",
            sourceRowType: "PROGRESSION",
            stepNo: 3,
            focus: "承接下一章",
            correspondence: null,
            strengthCode: null,
            strengthLabel: null,
            evidenceStrength: "UNCLASSIFIED",
            supportAssessment: "UNCLASSIFIED",
            anomaly: null,
            interpretation: null,
            displayOrder: 4,
            memberContent: [],
          },
        ],
        notes: [],
        incomingTransitions: sequenceNo >= 2 ? [{
          transitionId: `transition-${sequenceNo - 1}-${sequenceNo}`,
          fromChapterThemeId: `chapter-${sequenceNo - 1}`,
          toChapterThemeId: `chapter-${sequenceNo}`,
          fromSequenceNo: sequenceNo - 1,
          toSequenceNo: sequenceNo,
          transitionLabel: `承接第${sequenceNo}章`,
          explanation: `从第${sequenceNo - 1}章推进到第${sequenceNo}章`,
          strengthLabel: "强",
        }] : [],
        outgoingTransitions: [],
        memberContent: [
          { chapterMemberId: "luke-member", memberId: "luke", chapterNumber: 1, summary: "Luke概要", actionChain: "应许；成就" },
          { chapterMemberId: "samuel-member", memberId: "samuel", chapterNumber: 1, summary: "1 Samuel概要", actionChain: "祷告；回应" },
        ],
      })),
      listNotes: vi.fn<ReviewedThemeChainReader["listNotes"]>(async () => [{
        noteId: "reviewed-note",
        chapterThemeId: "chapter-1",
        noteType: "METHOD",
        title: "研究注记",
        content: "记录方法",
        displayOrder: 1,
      }]),
    };

    render(
      <ReviewedThemeChainFormulaView
        datasetId="dataset:luke-1samuel-1-21"
        reader={reader}
      />,
    );

    const left = await screen.findByRole("complementary", { name: "主题链与主题导航" });
    const center = screen.getByRole("region", { name: "主题研究与 Step" });
    const right = screen.getByRole("region", { name: "当前步骤详情" });
    const grid = left.closest(".theme-research-resizable-grid");
    expect(grid?.querySelectorAll(":scope > .theme-research-grid-pane")).toHaveLength(3);
    expect(grid).toContainElement(center);
    expect(grid).toContainElement(right);
    expect(screen.getAllByRole("separator")).toHaveLength(2);
    expect(within(left).getByRole("heading", { name: "Theme Chain" })).toBeInTheDocument();
    expect(within(left).getByRole("heading", { name: "全部章节主题" })).toBeInTheDocument();
    const chain = within(left).getByRole("list", { name: "主题链目录" });
    expect(chain).toHaveTextContent("Luke / 1 Samuel");
    expect(chain).toHaveTextContent("Revision 1");
    expect(chain).toHaveTextContent("PUBLISHED");
    const themes = within(left).getByRole("list", { name: "章节主题目录" });
    expect(themes).toHaveClass("theme-relation-research-theme-list");
    expect(themes.children).toHaveLength(21);
    expect(within(themes).getByRole("button", { name: "01 生命来源" })).toHaveAttribute("aria-current", "true");
    expect(within(left).queryByText("谁使生命开始？")).not.toBeInTheDocument();
    expect(within(center).getByRole("heading", { name: "研究步骤与来源记录" })).toBeInTheDocument();
    expect(within(center).getByText("谁使生命开始？")).toBeInTheDocument();
    const chapterSummaries = (await within(center).findByText("两侧章概要")).closest("details");
    expect(chapterSummaries).not.toHaveAttribute("open");
    expect(within(center).getByText("Luke概要")).toBeInTheDocument();
    expect(within(center).getByText("1 Samuel概要")).toBeInTheDocument();
    expect(within(center).getByText(/应许；成就/)).toBeInTheDocument();
    expect(within(center).getByText(/HIGH/)).toBeInTheDocument();
    expect(within(center).getByRole("heading", { name: "反证与限制" })).toBeInTheDocument();
    expect(within(center).getByRole("heading", { name: "主题推进" })).toBeInTheDocument();
    expect(within(center).getByText("研究注记")).toBeInTheDocument();
    const steps = within(center).getByRole("list", { name: "当前主题研究步骤" });
    expect(steps).toHaveClass("theme-research-step-list");
    expect(steps.children).toHaveLength(2);
    expect(within(right).getByRole("heading", { name: "当前步骤详情" })).toBeInTheDocument();
    expect(within(right).getByText("Step 1 · 类型：STEP")).toBeInTheDocument();
    expect(within(right).getByText("研究判断").closest("details")).not.toHaveAttribute("open");
    expect(within(right).getByRole("button", { name: "在阅读与比较中打开" })).toBeDisabled();
    expect(within(right).getByRole("button", { name: "在阅读与比较中打开" }))
      .toHaveAccessibleDescription(
        "当前Step没有两侧正式Anchor。 当前运行环境没有阅读与比较导航能力。",
      );
    const tabs = within(right).getByRole("tablist", { name: "步骤右栏视图" });
    const scriptureTab = within(tabs).getByRole("tab", { name: "经文" });
    const comparisonTab = within(tabs).getByRole("tab", { name: "比较" });
    expect(scriptureTab).toHaveAttribute("aria-selected", "true");
    expect(within(right).getByRole("tabpanel", { name: "经文" })).toContainElement(
      within(right).getByRole("region", { name: "当前Step真实Anchor经文" }),
    );

    const secondStep = within(steps).getByRole("button", { name: /第二步焦点/ });
    expect(secondStep).toHaveTextContent("类型：STEP");
    expect(secondStep).toHaveTextContent("步骤号：2");
    expect(secondStep).toHaveTextContent("证据强度：强 · 支持判定：SUPPORTED");
    fireEvent.click(secondStep);
    expect(secondStep).toHaveAttribute("aria-current", "true");
    expect(within(right).getByText("Step 2 · 类型：STEP")).toBeInTheDocument();
    fireEvent.click(comparisonTab);
    const comparison = within(right).getByRole("tabpanel", { name: "比较" });
    expect(within(comparison).getByRole("region", { name: "路加福音" })).toHaveTextContent("Luke独立观察");
    expect(within(comparison).getByRole("region", { name: "撒母耳记上" })).toHaveTextContent("Samuel独立观察");
    expect(within(right).getByText(/第二步共同对应/)).toBeInTheDocument();
    expect(within(right).getAllByRole("tabpanel")).toEqual([comparison]);
    expect(screen.getByRole("complementary", { name: "主题链与主题导航" })).toBe(left);
    expect(screen.getByRole("region", { name: "主题研究与 Step" })).toBe(center);
    expect(within(center).getByRole("list", { name: "当前主题研究步骤" })).toBe(steps);

    fireEvent.click(within(themes).getByRole("button", { name: "02 主题2" }));
    expect(await within(center).findByText(/承接第2章/)).toBeInTheDocument();
    expect(reader.loadChapter).toHaveBeenCalledWith("dataset:luke-1samuel-1-21", 2);
  });
});
