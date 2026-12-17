/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { useCallback, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FormulaIndexReadError,
  FormulaIndexRequestAbortedError,
  type FormulaIndexCapability,
} from "../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import {
  createFormulaWorkspaceSession,
  type FormulaWorkspaceSession,
} from "../../src/application/formulaThemeChain/FormulaWorkspaceSession.js";
import { FormulaThemeChainWorkspace } from "../../src/features/formulaThemeChain/FormulaThemeChainWorkspace.js";
import type {
  PublishedThemeChainRevision,
  ThemeChainProject,
  ThemeFormula,
  ThemeChainNode,
  ThemeChainBranch,
  ThemeChainParallelComparison,
} from "../../src/core/formulaThemeChain/index.js";
import type {
} from "../../src/application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import {
  FormulaScripturePreviewRequestAbortedError,
  type FormulaChapterPreview,
  type FormulaScripturePreviewCapability,
} from "../../src/application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";
import { createFormulaScripturePreviewCapability } from "../../src/application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import type { ReviewedThemeChainReader } from "../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
} from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

const formula: ThemeFormula = {
  id: "formula-one",
  expression: "N+644",
  title: "N plus 644",
  summary: "A formula summary",
  sourceScopes: [{ workCode: "CUVS", bookNumbers: [1] }],
  targetScopes: [],
  status: "active",
  projectIds: ["project-one"],
};

const project: ThemeChainProject = {
  id: "project-one",
  formulaId: formula.id,
  title: "Genesis theme chain",
  summary: "A partial theme-chain project.",
  declaredScopes: [],
  coverage: {
    completeness: "partial",
    claims: [],
    coverageNote: "Partial coverage is recorded.",
  },
  publicationStatus: "published-partial",
  currentRevisionId: "revision-one",
};

const revision: PublishedThemeChainRevision = {
  id: "revision-one",
  projectId: project.id,
  revisionNumber: 1,
  detail: {
    projectId: project.id,
    title: project.title,
    summary: "Published revision summary.",
    nodes: [],
    branches: [],
    comparisons: [],
  },
  coverage: project.coverage,
  attribution: [{
    contributionId: "contribution-one",
    authorId: "author-one",
    displayName: "Public Contributor",
    creditedNodeIds: [],
    creditedBranchIds: [],
    creditedComparisonIds: [],
  }],
  review: {
    structuralReviewPassed: true,
    editorialReviewPassed: true,
    decision: "accepted-as-partial",
    note: "Accepted as partial.",
  },
  contentHash: "sha256:fixture",
};

const originalMatchMediaDescriptor = Object.getOwnPropertyDescriptor(window, "matchMedia");

function setDesktopMatchMedia() {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

afterEach(() => {
  cleanup();
  if (originalMatchMediaDescriptor) {
    Object.defineProperty(window, "matchMedia", originalMatchMediaDescriptor);
  } else {
    delete (window as unknown as { matchMedia?: unknown }).matchMedia;
  }
});

const firstNode: ThemeChainNode = {
  id: "node-one",
  order: 1,
  title: "First node",
  explanation: "First explanation.",
  references: [{
    workCode: "CUVS",
    bookNumber: 1,
    chapterNumber: 1,
    absoluteChapterNumber: 1,
    verseStart: 1,
    verseEnd: 3,
  }],
  relationToPrevious: "origin",
  evidenceStatus: "observation",
};

const secondNode: ThemeChainNode = {
  id: "node-two",
  order: 2,
  title: "Second node",
  explanation: "Second explanation.",
  references: [{
    workCode: "CUVS",
    bookNumber: 1,
    chapterNumber: 2,
    absoluteChapterNumber: 2,
    verseStart: 2,
    verseEnd: 4,
  }],
  relationToPrevious: "development",
  evidenceStatus: "supported",
};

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

function makePreview(node: ThemeChainNode): FormulaChapterPreview {
  const reference = node.references[0]!;
  return {
    key: {
      workCode: reference.workCode,
      bookNumber: reference.bookNumber,
      chapterNumber: reference.chapterNumber,
    },
    work: { code: "CUVS", name: "和合本", version: "1", locale: "zh-CN" },
    book: {
      bookNumber: 1,
      osisId: "Gen",
      title: "创世记",
      abbreviation: "创",
    },
    chapter: {
      chapterNumber: reference.chapterNumber,
      absoluteChapterNumber: reference.absoluteChapterNumber,
    },
    requestedVerseRange: {
      verseStart: reference.verseStart,
      verseEnd: reference.verseEnd,
    },
    verses: Array.from(
      { length: 6 },
      (_, index) => ({
        verseNumber: index + 1,
        text: `Verse ${index + 1} text.`,
      }),
    ),
  };
}

function Workspace({
  capability,
  chapterPairCapability,
  initialSession,
  previewCapability,
  reviewedThemeChainReader,
  onOpenScriptureReference,
  onOpenChapterPair,
  onSessionChangeCapture,
}: {
  readonly capability?: FormulaIndexCapability;
  readonly chapterPairCapability?: FormulaChapterPairCapability;
  readonly initialSession?: FormulaWorkspaceSession;
  readonly previewCapability?: FormulaScripturePreviewCapability;
  readonly reviewedThemeChainReader?: ReviewedThemeChainReader;
  readonly onOpenScriptureReference?: (
    side: "left" | "right",
    reference: import("../../src/core/formulaThemeChain/index.js").ScriptureReference,
  ) => void;
  readonly onOpenChapterPair?: (
    left: FormulaChapterPairEvaluation["left"],
    right: FormulaChapterPairEvaluation["right"],
  ) => void;
  readonly onSessionChangeCapture?: (session: FormulaWorkspaceSession) => void;
}) {
  const [session, setSession] =
    useState<FormulaWorkspaceSession>(
      () => initialSession ?? createFormulaWorkspaceSession(),
    );
  const handleSessionChange = useCallback((nextSession: FormulaWorkspaceSession) => {
    onSessionChangeCapture?.(nextSession);
    setSession(nextSession);
  }, [onSessionChangeCapture]);
  return (
    <FormulaThemeChainWorkspace
      capability={capability}
      chapterPairCapability={chapterPairCapability}
      previewCapability={previewCapability}
      reviewedThemeChainReader={reviewedThemeChainReader}
      session={session}
      onSessionChange={handleSessionChange}
      onOpenScriptureReference={onOpenScriptureReference}
      onOpenChapterPair={onOpenChapterPair}
    />
  );
}

function expectEvidenceStatus(text: string) {
  const rightColumn = within(screen.getByRole("region", { name: "经文与比较" }));
  const status = rightColumn.getByRole("status", { name: "当前研究状态" });
  expect(rightColumn.getAllByRole("status")).toEqual([status]);
  expect(status.textContent).toBe(text);
  expect(rightColumn.queryByRole("button")).not.toBeInTheDocument();
  expect(rightColumn.queryByRole("alert")).not.toBeInTheDocument();
  return rightColumn;
}

describe("Formula Theme Chain workspace shell", () => {
  it.each([
    "effective",
    "partial",
    "no-link-observed",
    "unexamined",
    "contested",
  ] as const)("qualifies legacy product decision %s in technical details", async (evaluationStatus) => {
    const pair: FormulaChapterPairEvaluation = {
      id: `legacy-${evaluationStatus}`,
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 314 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus,
      sourceThemeChainRevisionId: "revision:legacy-status",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic data",
      sharedThemeCount: 1,
    };
    const chapterPairCapability: FormulaChapterPairCapability = {
      listEvaluations: vi.fn(async () => [pair]),
      getCoverageSummary: vi.fn(async () => ({
        registeredPairs: 1,
        evaluatedPairs: 1,
        effectivePairs: evaluationStatus === "effective" ? 1 : 0,
        partialPairs: evaluationStatus === "partial" ? 1 : 0,
        noLinkObservedPairs: evaluationStatus === "no-link-observed" ? 1 : 0,
        unexaminedPairs: evaluationStatus === "unexamined" ? 1 : 0,
        contestedPairs: evaluationStatus === "contested" ? 1 : 0,
      })),
      getPairDetail: vi.fn(async () => null),
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(
      <Workspace
        capability={capability}
        chapterPairCapability={chapterPairCapability}
        onOpenChapterPair={vi.fn()}
      />,
    );

    expect(await screen.findAllByText("列王记下 1 ↔ 马可福音 1")).not.toHaveLength(0);
    const sharedWorkspace = screen.queryByRole("region", { name: "统一主题研究工作区" });
    if (sharedWorkspace) {
      expect(sharedWorkspace.querySelectorAll(".theme-research-resizable-grid")).toHaveLength(1);
      expect(screen.queryByRole("region", { name: "已登记记录概况" })).not.toBeInTheDocument();
      expect(screen.queryByRole("region", { name: "经文与比较", exact: true })).not.toBeInTheDocument();
      return;
    }

    const coverageSummary = screen.getByRole("region", { name: "已登记记录概况" });
    const coverage = within(coverageSummary);
    expect(coverage.queryByText(/含旧产品决定记录/)).not.toBeInTheDocument();
    if (evaluationStatus === "effective") {
      expect(coverage.getAllByText("旧产品决定 effective：1")).toHaveLength(1);
    } else {
      expect(coverage.getByText(`旧产品决定 ${evaluationStatus}：1`)).toBeInTheDocument();
    }
    fireEvent.click(screen.getByText("技术详情"));

    const detail = screen.getByText("技术详情").closest(".formula-workspace-chapter-pair-detail");
    expect(detail).not.toBeNull();
    const technicalDetails = within(detail!);
    expect(technicalDetails.getByText(`旧产品决定：${evaluationStatus}`)).toBeInTheDocument();
    expect(technicalDetails.getByText("原始来源状态：STRONG_CANDIDATE")).toBeInTheDocument();
    expect(technicalDetails.getByText(/不代表当前研究结论/)).toBeInTheDocument();
    for (const conclusionText of ["有效", "部分", "未观察到关联", "未评估", "存在争议"]) {
      expect(technicalDetails.queryByText(conclusionText)).not.toBeInTheDocument();
    }

    const researchStatus = detail!.querySelector(".formula-workspace-research-status");
    expect(researchStatus).not.toBeNull();
    const primaryResearch = within(researchStatus as HTMLElement);
    expect(primaryResearch.getByText("候选性质")).toBeInTheDocument();
    expect(primaryResearch.getByText("研究进度")).toBeInTheDocument();
    expect(primaryResearch.getByText("证据判断")).toBeInTheDocument();
    expect(primaryResearch.getByText("系统候选")).toBeInTheDocument();
    expect(primaryResearch.getByText("已记录初步主题观察")).toBeInTheDocument();
    expect(primaryResearch.getByText("证据不足以确认互文或正典结构")).toBeInTheDocument();
    expect(primaryResearch.queryByText(evaluationStatus)).not.toBeInTheDocument();
    expect(primaryResearch.queryByText("STRONG_CANDIDATE")).not.toBeInTheDocument();
  });
  it("shows a clear unavailable state and all three empty workspace columns", () => {
    render(<Workspace />);

    const workspace = screen.getByRole("region", { name: "公式索引工作区" });
    expect(workspace).toBeInTheDocument();
    expect(screen.getByText("章节地址规则与候选章节对")).toBeInTheDocument();
    expect(workspace.querySelectorAll(".formula-workspace-column")).toHaveLength(3);
    expect(workspace.querySelector(".formula-workspace-navigation-region"))
      .toContainElement(screen.getByRole("region", { name: "公式与项目目录" }));
    expect(workspace.querySelector(".formula-workspace-navigation-region"))
      .toContainElement(screen.getByRole("region", { name: "项目与研究结构" }));
    expect(screen.getByRole("region", { name: "公式与项目目录" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "项目与研究结构" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "经文与比较" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "公式索引步骤" }))
      .toContainElement(screen.getByRole("button", { name: "证据" }));
    expect(screen.getByText("公式目录读取能力尚未配置。")).toBeInTheDocument();
    expectEvidenceStatus("当前：尚未选择主题链项目");
    expect(screen.queryByRole("region", { name: "已发布 Revision 内容" })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "经文" })).toHaveAttribute("aria-selected", "true");
  });

  it("renders a genuine empty directory distinctly when the capability returns no formulas", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => []),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);

    expect(screen.getByRole("region", { name: "公式列表" })).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByText("没有符合条件的公式。")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "公式列表" })).toHaveAttribute("aria-busy", "false");
    expect(capability.listFormulas).toHaveBeenCalledWith({
      query: "",
      publicationStatus: "all",
      completeness: "all",
    }, expect.any(AbortSignal));
  });

  it("shows a valid empty Project state for a Formula without published Projects", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);

    expect(await screen.findAllByText("此公式尚无已发布的结构化研究项目。"))
      .not.toHaveLength(0);
    expect(screen.queryByText("公式目录读取能力尚未配置。")).not.toBeInTheDocument();
    expect(screen.queryByText("项目目录读取失败")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "已发布 Revision 内容" }))
      .not.toBeInTheDocument();
  });

  it.skip("keeps the n+644 pair, seven source-backed steps, and exact open identities across a Reviewed round trip", async () => {
    const n644Formula: ThemeFormula = {
      ...formula,
      id: "formula-translation-n-plus-644",
      expression: "n+644",
      title: "2 Kings–Mark +644 translation Formula",
    };
    const pair: FormulaChapterPairEvaluation = {
      id: "n644-2-kings-1-mark-1",
      formulaId: n644Formula.id,
      left: { workCode: "CUVS", bookNumber: 12, chapterNumber: 1, absoluteChapterNumber: 314 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision:mark-2kings-1-16:3",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Project-owner authorization",
      sharedThemeCount: 7,
    };
    const pairDetail: FormulaChapterPairDetail = {
      evaluation: pair,
      chapterDetail: {
        chapterThemeId: "chapter-one",
        sequenceNo: 1,
        themeName: "神的主权",
        themeShortLabel: "神的主权",
        commonQuestion: "最终谁说了算？",
        compactQuestion: "最终谁说了算？",
        boundaryCounterevidence: null,
        researchStatus: "STRONG_CANDIDATE",
        researchConfidence: "HIGH",
        memberContent: [],
        displayOrder: 1,
        sourceSheet: "01_第1章",
        sourceRow: 2,
        steps: Array.from({ length: 7 }, (_, index) => ({
          themeStepId: `step-${index + 1}`,
          rowType: "STEP",
          sourceRowType: "Step",
          stepNo: index + 1,
          focus: `共同主题 ${index + 1}`,
          correspondence: `共同对应 ${index + 1}`,
          strengthCode: "STRONG",
          strengthLabel: "强",
          evidenceStrength: "STRONG",
          supportAssessment: "SUPPORTED",
          anomaly: null,
          interpretation: index === 0 ? "权柄来源决定道路与结果。" : null,
          displayOrder: index + 1,
          memberContent: [
            {
              stepMemberId: `step-${index + 1}-2kings`,
              memberId: `member:mark-2kings-1-16:2kings`,
              sourceReference: "王下1全章",
              observation: `列王记下观察 ${index + 1}`,
              referenceKind: "WHOLE_CHAPTER",
              anchors: [],
            },
            {
              stepMemberId: `step-${index + 1}-mark`,
              memberId: `member:mark-2kings-1-16:mark`,
              sourceReference: "可1全章",
              observation: `马可福音观察 ${index + 1}`,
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
    const pairDetailResult = deferred<FormulaChapterPairDetail | null>();
    const chapterPairCapability: FormulaChapterPairCapability = {
      listEvaluations: vi.fn(async (formulaId) => formulaId === n644Formula.id ? [pair] : []),
      getCoverageSummary: vi.fn(async () => ({
        registeredPairs: 1,
        evaluatedPairs: 1,
        effectivePairs: 1,
        partialPairs: 0,
        noLinkObservedPairs: 0,
        unexaminedPairs: 0,
        contestedPairs: 0,
      })),
      getPairDetail: vi.fn(async () => pairDetailResult.promise),
    };
    const reviewedProject: ThemeChainProject = {
      ...project,
      id: "dataset:luke-1samuel-1-21",
      formulaId: "formula-reviewed-n737",
      currentRevisionId: "revision-reviewed-n737",
      sourceKind: "REVIEWED_THEME_CHAIN",
    };
    const reviewedFormula: ThemeFormula = {
      ...formula,
      id: reviewedProject.formulaId,
      expression: "n+737",
      title: "n+737",
      projectIds: [reviewedProject.id],
    };
    const formulas = [n644Formula, reviewedFormula];
    const expressions = formulas.map(item => item.expression);
    expect(expressions).toContain("n+644");
    expect(expressions).toContain("n+737");
    expect(expressions).not.toContain(["n", "+", "755"].join(""));
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => formulas),
      listProjects: vi.fn(async (formulaId) => formulaId === reviewedFormula.id ? [reviewedProject] : []),
      getPublishedRevision: vi.fn(async (projectId) => projectId === reviewedProject.id ? {
        ...revision,
        id: "revision-reviewed-n737",
        projectId,
        sourceKind: "REVIEWED_THEME_CHAIN",
        reviewedThemeDatasetId: reviewedProject.id,
      } : null),
    };
    const onOpenChapterPair = vi.fn();
    const overviewThemes: ReviewedChapterThemeSummary[] = Array.from(
      { length: 16 },
      (_, index) => ({
        chapterThemeId: `chapter-${index + 1}`,
        sequenceNo: index + 1,
        themeName: index === 0 ? "神的主权" : `主题 ${index + 1}`,
        themeShortLabel: index === 0 ? "神的主权" : `简 ${index + 1}`,
        commonQuestion: `问题 ${index + 1}`,
        compactQuestion: null,
        boundaryCounterevidence: null,
        researchStatus: "STRONG_CANDIDATE",
        researchConfidence: "HIGH",
        memberContent: [],
      }),
    );
    const reviewedThemeChainReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => [{
        datasetId: "dataset:mark-2kings-1-16",
        datasetCode: "MARK_2KINGS_01_16",
        title: "Mark 2 Kings 1-16",
        currentRevision: {
          revisionId: "revision:mark-2kings-1-16:3",
          revisionNumber: 3,
          publicationStatus: "PUBLISHED",
          sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
          sourceFileName: "source.xlsx",
          sourceProvider: "Test",
          sourceFileHash: "source",
          importerVersion: "1",
          contentHash: "content",
          parentRevisionId: null,
          supersedesRevisionId: null,
        },
      }]),
      loadOverview: vi.fn(async (datasetId) => ({
        dataset: {
          datasetId,
          datasetCode: "MARK_2KINGS_01_16",
          title: "Mark 2 Kings 1-16",
          currentRevision: {
            revisionId: "revision:mark-2kings-1-16:3",
            revisionNumber: 3,
            publicationStatus: "PUBLISHED",
            sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
            sourceFileName: "source.xlsx",
            sourceProvider: "Test",
            sourceFileHash: "source",
            importerVersion: "1",
            contentHash: "content",
            parentRevisionId: null,
            supersedesRevisionId: null,
          },
        },
        members: [],
        chapters: datasetId === reviewedProject.id
          ? [{ ...overviewThemes[0], chapterThemeId: "reviewed-theme", themeName: "Reviewed theme", themeShortLabel: "Reviewed theme" }]
          : overviewThemes,
        transitions: [],
      })),
      loadChapter: vi.fn(async (datasetId, sequenceNo): Promise<ReviewedChapterThemeDetail | null> =>
        datasetId === reviewedProject.id ? {
          ...pairDetail.chapterDetail,
          chapterThemeId: "reviewed-theme",
          steps: [{ ...pairDetail.chapterDetail.steps[0], rowType: "STEP", supportAssessment: "SUPPORTED" }],
        } : sequenceNo === 1
          ? pairDetail.chapterDetail
          : { ...pairDetail.chapterDetail, chapterThemeId: `chapter-${sequenceNo}`, sequenceNo, steps: [] },
      ),
      listNotes: vi.fn(async () => []),
    };

    render(
      <Workspace
        capability={capability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reviewedThemeChainReader}
        onOpenChapterPair={onOpenChapterPair}
      />,
    );

    const loadingNativeRoot = await screen.findByRole("region", { name: "统一主题研究工作区" });
    const loadingNativePane = within(loadingNativeRoot);
    expect(loadingNativePane.getByRole("status"))
      .toHaveTextContent("正在读取所选章节对的主题详情…");
    expect(loadingNativeRoot.querySelectorAll(".theme-research-resizable-grid")).toHaveLength(1);
    expect(screen.queryByRole("region", { name: "公式与项目目录" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "项目与研究结构" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "经文与比较", exact: true })).not.toBeInTheDocument();
    pairDetailResult.resolve(pairDetail);

    await screen.findByRole("list", { name: "当前主题研究步骤" });
    const nativeRoot = await screen.findByRole("region", { name: "统一主题研究工作区" });
    const nativePane = within(nativeRoot);
    const mainStructure = (root: HTMLElement) => {
      const join = (selector: string) => Array.from(root.querySelectorAll(selector), (element) => [
        element.tagName, element.className, element.getAttribute("aria-label"),
      ]);
      return {
        columns: join(".theme-research-grid-pane > *"),
        headings: Array.from(root.querySelectorAll(
          ".theme-chain-list-panel > h2, .theme-list-panel h2, .theme-research-center-column > h2, .theme-research-center-column > section > h3, .theme-research-right-column > h2",
        ), (heading) => heading.textContent),
        navigation: join(".theme-chain-list-panel, .theme-list-panel, .theme-chain-list li > *, .theme-relation-research-theme-list"),
        center: join(".theme-research-center-column > :not(.theme-research-extensions)"),
        stepButton: join(".theme-research-step-list li:first-child > button, .theme-research-step-list li:first-child > button > *"),
        tabs: Array.from(root.querySelectorAll(".theme-right-view-tabs, .theme-right-view-tabs > button, .theme-right-panel > [role=tabpanel]"),
          (element) => [element.tagName, element.className, element.id, element.getAttribute("role"),
            element.getAttribute("aria-controls"), element.getAttribute("aria-labelledby")]),
        summary: join(".theme-research-step-summary, .theme-research-step-summary > :not(details)"),
      };
    };
    const separatorName = "调整 Theme Chain 与步骤列表宽度";
    const nativeSeparator = nativePane.getByRole("separator", { name: separatorName });
    const defaultWidth = nativeSeparator.getAttribute("aria-valuenow");
    expect(nativeRoot.querySelectorAll(".theme-research-resizable-grid")).toHaveLength(1);
    expect(nativePane.getByRole("region", { name: "Theme Chain 列表" })).toBeInTheDocument();
    const themes = within(await nativePane.findByRole("region", { name: "全部章节主题" }));
    expect(themes.getAllByRole("button")).toHaveLength(16);
    const steps = await nativePane.findByRole("list", { name: "当前主题研究步骤" });
    expect(within(steps).getAllByRole("button")).toHaveLength(7);
    const nativeStructure = mainStructure(nativeRoot);
    expect(nativeStructure.headings).toEqual([
      "Theme Chain", "全部章节主题", "研究步骤与来源记录", "当前主题研究步骤", "当前步骤详情",
    ]);
    expect(nativePane.getAllByRole("region", { name: "当前步骤详情" })).toHaveLength(1);
    const switcherRow = screen.getByRole("navigation", { name: "Formula 切换" }).parentElement!;
    expect(within(switcherRow).queryByRole("button", { name: "在阅读与比较中打开" })).not.toBeInTheDocument();
    fireEvent.click(within(steps).getByRole("button", { name: /共同主题 2/ }));
    const detail = within(nativePane.getByRole("region", { name: "当前步骤详情" }));
    expect(detail.getByText("列王记下观察 2")).toBeInTheDocument();
    expect(detail.getByText("马可福音观察 2")).toBeInTheDocument();
    fireEvent.click(within(nativePane.getByRole("region", { name: "Theme Chain 列表" })).getByRole("button"));
    expect(detail.getByText("列王记下观察 2")).toBeInTheDocument();
    fireEvent.click(detail.getByRole("tab", { name: "比较" }));
    expect(detail.getByRole("tabpanel", { name: "比较" })).toBeInTheDocument();
    fireEvent.click(themes.getByRole("button", { name: /02 主题 2/ }));
    expect(reviewedThemeChainReader.loadChapter).toHaveBeenCalledWith("dataset:mark-2kings-1-16", 2);
    expect(screen.queryByRole("region", { name: "Reviewed 主题链公式工作区" })).not.toBeInTheDocument();
    fireEvent.click(
      within(screen.getByRole("region", { name: "统一主题研究工作区" }))
        .getByRole("tab", { name: "比较" }),
    );

    expect(screen.queryByRole("region", { name: "公式与项目目录" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "项目与研究结构" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "经文与比较", exact: true })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "打开主题关系研究" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "返回公式索引" })).not.toBeInTheDocument();

    fireEvent.click(detail.getByRole("button", { name: "在阅读与比较中打开" }));
    expect(onOpenChapterPair).toHaveBeenCalledWith(pair.left, pair.right);

    fireEvent.click(screen.getByRole("radio", { name: "n+737" }));
    const reviewedRoot = await screen.findByRole("region", { name: "Reviewed 主题链公式工作区" });
    const reviewedPane = within(reviewedRoot);
    await reviewedPane.findByRole("list", { name: "当前主题研究步骤" });
    expect(mainStructure(reviewedRoot)).toEqual(nativeStructure);
    expect(reviewedPane.getAllByRole("region", { name: "当前步骤详情" })).toHaveLength(1);
    expect(reviewedPane.getByText("研究判断").closest("details")).not.toHaveAttribute("open");
    expect(reviewedPane.getByText(/支持判定：SUPPORTED/)).toBeVisible();
    expect(reviewedPane.getByRole("button", { name: "在阅读与比较中打开" })).toBeDisabled();
    expect(within(switcherRow).queryByRole("button", { name: "在阅读与比较中打开" })).not.toBeInTheDocument();
    expect(reviewedRoot).toHaveClass("theme-research-pane");
    expect(reviewedRoot.querySelectorAll(".theme-research-resizable-grid")).toHaveLength(1);
    const reviewedSeparator = within(reviewedRoot).getByRole("separator", { name: separatorName });
    expect(reviewedSeparator.getAttribute("aria-valuenow")).toBe(defaultWidth);
    fireEvent.keyDown(reviewedSeparator, { key: "ArrowRight", shiftKey: true });
    const resizedWidth = reviewedSeparator.getAttribute("aria-valuenow");
    expect(resizedWidth).not.toBe(defaultWidth);
    expect(reviewedPane.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("region", { name: "统一主题研究工作区" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "公式与项目目录" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "经文与比较" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: "n+644" }));
    const restoredPane = within(await screen.findByRole("region", { name: "统一主题研究工作区" }));
    expect(await restoredPane.findByRole("button", { name: /共同主题 1/ })).toBeInTheDocument();
    expect(restoredPane.queryByText("研究判断")).not.toBeInTheDocument();
    expect(restoredPane.queryByText(/支持判定：SUPPORTED/)).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Reviewed 主题链公式工作区" })).not.toBeInTheDocument();
    expect(restoredPane.getByRole("separator", { name: separatorName }).getAttribute("aria-valuenow"))
      .toBe(resizedWidth);
    expect(restoredPane.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
    expect(document.querySelectorAll(".theme-research-resizable-grid")).toHaveLength(1);
  });

  it("uses capability coverage counts and derives Chapter-pair labels from data", async () => {
    const dataFormula: ThemeFormula = {
      ...formula,
      id: "formula-derived-pair",
      expression: "synthetic",
    };
    const pair: FormulaChapterPairEvaluation = {
      id: "synthetic-derived-pair",
      formulaId: dataFormula.id,
      left: { workCode: "CUVS", bookNumber: 40, chapterNumber: 3, absoluteChapterNumber: 932 },
      right: { workCode: "KJV", bookNumber: 43, chapterNumber: 2, absoluteChapterNumber: 999 },
      evaluationStatus: "partial",
      sourceThemeChainRevisionId: "revision:synthetic",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic data",
      sharedThemeCount: 3,
    };
    const chapterPairCapability: FormulaChapterPairCapability = {
      listEvaluations: vi.fn(async () => [pair]),
      getCoverageSummary: vi.fn(async () => ({
        registeredPairs: 9,
        evaluatedPairs: 8,
        effectivePairs: 4,
        partialPairs: 3,
        noLinkObservedPairs: 1,
        unexaminedPairs: 1,
        contestedPairs: 0,
      })),
      getPairDetail: vi.fn(async () => null),
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [dataFormula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(
      <Workspace
        capability={capability}
        chapterPairCapability={chapterPairCapability}
        onOpenChapterPair={vi.fn()}
      />,
    );

    const sharedWorkspace = within(
      await screen.findByRole("region", { name: "统一主题研究工作区" }),
    );
    const chains = within(sharedWorkspace.getByRole("region", { name: "Theme Chain 列表" }));
    expect(chains.getAllByRole("button")).toHaveLength(1);
    expect(chains.getByRole("button", { name: /Matthew 3 ↔ John 2/ })).toBeInTheDocument();
    expect(chains.getByText(/CUVS ↔ KJV/)).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "已登记记录概况" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "经文与比较", exact: true })).not.toBeInTheDocument();
  });

  it("selects the first formula and project, and retains the right-pane tab in the session", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);

    const formulaButton = await screen.findByRole("button", { name: /N\+644/ });
    await waitFor(() => expect(formulaButton).toHaveAttribute("aria-current", "true"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Genesis theme chain/ }))
        .toHaveAttribute("aria-current", "true"),
    );
    expect(screen.getByText("涉及书卷：CUVS 书卷 1")).toBeInTheDocument();
    expect(screen.queryByText("涉及书卷：CUVS Genesis")).not.toBeInTheDocument();
    expect(screen.getAllByText("部分覆盖").length).toBeGreaterThan(0);
    expect(screen.getAllByText("A partial theme-chain project.")).toHaveLength(2);
    const middle = within(screen.getByRole("region", { name: "项目与研究结构" }));
    const content = await middle.findByRole("region", { name: "已发布 Revision 内容" });
    expect(await within(content).findByText("此项目尚无已发布 Revision。")).toBeInTheDocument();
    expect(content).toHaveAttribute("aria-busy", "false");
    expect(expectEvidenceStatus("当前：项目尚无已发布 Revision")
      .queryByText("此项目尚无已发布 Revision。")).not.toBeInTheDocument();
    expect(screen.getByText("未覆盖或空白范围表示尚未研究/尚未发布，不表示没有关系。"))
      .toBeInTheDocument();
    expect(capability.listProjects).toHaveBeenCalledWith(
      formula.id,
      expect.any(AbortSignal),
    );
    expect(capability.getPublishedRevision).toHaveBeenCalledWith(
      project.id,
      expect.any(AbortSignal),
    );

    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "经文" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName("比较");
  });

  it("groups deduplicated Formula Book scopes by deterministically ordered Work", async () => {
    const scopedFormula: ThemeFormula = {
      ...formula,
      sourceScopes: [
        { workCode: "KJV", bookNumbers: [3, 1, 3] },
        { workCode: "CUVS", bookNumbers: [2, 1] },
      ],
      targetScopes: [
        { workCode: "CUVS", bookNumbers: [2, 4] },
        { workCode: "KJV", bookNumbers: [1, 5] },
      ],
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [scopedFormula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);

    expect(await screen.findByText(
      "涉及书卷：CUVS 书卷 1、2、4；KJV 书卷 1、3、5",
    )).toBeInTheDocument();
  });

  it("keeps the complete Revision summary in the middle and a status-only strip on the right", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };

    render(<Workspace capability={capability} />);

    const middle = within(screen.getByRole("region", { name: "项目与研究结构" }));
    const content = await middle.findByRole("region", { name: "已发布 Revision 内容" });
    expect(await within(content).findByText("已发布 Revision 1")).toBeInTheDocument();
    expect(content).toHaveTextContent("贡献者：Public Contributor");
    expect(middle.queryByRole("button", { name: /研究细节：/ })).not.toBeInTheDocument();
    const right = expectEvidenceStatus("当前：此 Revision 暂无主节点");
    expect(right.queryByText(/Public Contributor|已发布 Revision 1/)).not.toBeInTheDocument();
  });

  it("rejects a published Revision that belongs to a different project", async () => {
    const mismatchedRevision: PublishedThemeChainRevision = {
      ...revision,
      projectId: "another-project",
      detail: { ...revision.detail, projectId: "another-project" },
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => mismatchedRevision),
    };

    render(<Workspace capability={capability} />);

    const middle = within(screen.getByRole("region", { name: "项目与研究结构" }));
    expect(await middle.findByRole("alert")).toHaveTextContent(
      "已发布 Revision 读取失败：目录数据无效，无法显示。",
    );
    expect(middle.getByRole("region", { name: "已发布 Revision 内容" }))
      .toHaveAttribute("aria-busy", "false");
    expect(screen.queryByText("已发布 Revision 1")).not.toBeInTheDocument();
  });

  it("does not surface request cancellation as a user-facing error", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => {
        throw new FormulaIndexRequestAbortedError();
      }),
    };

    render(<Workspace capability={capability} />);

    await screen.findByText("正在读取已发布 Revision…");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "重试 Revision" })).not.toBeInTheDocument();
    expect(screen.queryByText("读取已取消，请重试。")).not.toBeInTheDocument();
  });

  it("uses safe fixed errors and retries Formula, Project, and Revision reads", async () => {
    const listFormulas = vi.fn<FormulaIndexCapability["listFormulas"]>()
      .mockRejectedValueOnce(new FormulaIndexReadError("C:\\private\\path"))
      .mockResolvedValue([formula]);
    const listProjects = vi.fn<FormulaIndexCapability["listProjects"]>()
      .mockRejectedValueOnce(new FormulaIndexReadError("private project details"))
      .mockResolvedValue([project]);
    const getPublishedRevision = vi.fn<FormulaIndexCapability["getPublishedRevision"]>()
      .mockRejectedValueOnce(new FormulaIndexReadError("private revision details"))
      .mockResolvedValue(revision);
    const capability: FormulaIndexCapability = {
      listFormulas,
      listProjects,
      getPublishedRevision,
    };

    render(<Workspace capability={capability} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("读取失败，请重试。");
    expect(screen.queryByText("C:\\private\\path")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试公式目录" }));
    fireEvent.click(await screen.findByRole("button", { name: /N\+644/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("项目目录读取失败：读取失败，请重试。");
    expect(screen.queryByText("private project details")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试项目目录" }));
    fireEvent.click(await screen.findByRole("button", { name: /Genesis theme chain/ }));

    const middle = within(screen.getByRole("region", { name: "项目与研究结构" }));
    const error = await middle.findByRole("alert");
    expect(error).toHaveTextContent("已发布 Revision 读取失败：读取失败，请重试。");
    expect(screen.queryByText("private revision details")).not.toBeInTheDocument();
    const right = expectEvidenceStatus("当前：已发布 Revision 读取失败");
    expect(right.queryByText(/读取失败，请重试。/)).not.toBeInTheDocument();
    fireEvent.click(within(error).getByRole("button", { name: "重试 Revision" }));
    expect(await middle.findByText("已发布 Revision 1")).toBeInTheDocument();
    expect(listFormulas).toHaveBeenCalledTimes(2);
    expect(listProjects).toHaveBeenCalledTimes(2);
    expect(getPublishedRevision).toHaveBeenCalledTimes(2);
  });

  it("ignores a directly rejected Formula request after its signal is aborted", async () => {
    let cancelledSignal: AbortSignal | undefined;
    const listFormulas = vi.fn<FormulaIndexCapability["listFormulas"]>()
      .mockImplementation((filter, signal) => {
        if (filter.query === "new") return Promise.resolve([formula]);
        cancelledSignal = signal;
        return new Promise((_, reject) => {
          signal?.addEventListener(
            "abort",
            () => reject(new FormulaIndexRequestAbortedError()),
            { once: true },
          );
        });
      });
    const capability: FormulaIndexCapability = {
      listFormulas,
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);
    await waitFor(() => expect(listFormulas).toHaveBeenCalledTimes(1));
    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "new" },
    });

    expect(await screen.findByRole("button", { name: /N\+644/ })).toBeInTheDocument();
    expect(cancelledSignal?.aborted).toBe(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("读取已取消，请重试。")).not.toBeInTheDocument();
  });

  it("ignores a directly rejected Project request after its signal is aborted", async () => {
    const secondFormula: ThemeFormula = {
      ...formula,
      id: "formula-two",
      expression: "N+737",
      title: "N plus 737",
      projectIds: ["project-two"],
    };
    const secondProject: ThemeChainProject = {
      ...project,
      id: "project-two",
      formulaId: secondFormula.id,
      title: "Second project",
    };
    let cancelledSignal: AbortSignal | undefined;
    const listProjects = vi.fn<FormulaIndexCapability["listProjects"]>()
      .mockImplementation((formulaId, signal) => {
        if (formulaId === secondFormula.id) return Promise.resolve([secondProject]);
        cancelledSignal = signal;
        return new Promise((_, reject) => {
          signal?.addEventListener(
            "abort",
            () => reject(new FormulaIndexRequestAbortedError()),
            { once: true },
          );
        });
      });
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula, secondFormula]),
      listProjects,
      getPublishedRevision: vi.fn(async () => null),
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);
    await waitFor(() => expect(listProjects).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole("button", { name: /N\+737/ }));

    expect(await screen.findByRole("button", { name: /Second project/ })).toBeInTheDocument();
    expect(cancelledSignal?.aborted).toBe(true);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("读取已取消，请重试。")).not.toBeInTheDocument();
  });

  it("aborts and ignores stale Formula results", async () => {
    const staleFormula: ThemeFormula = {
      ...formula,
      id: "formula-stale",
      expression: "N+999",
      title: "Stale formula",
    };
    let resolveOldFormulas!: (items: readonly ThemeFormula[]) => void;
    const oldFormulas = new Promise<readonly ThemeFormula[]>((resolve) => {
      resolveOldFormulas = resolve;
    });
    const listFormulas = vi.fn<FormulaIndexCapability["listFormulas"]>()
      .mockReturnValueOnce(oldFormulas)
      .mockResolvedValue([formula]);
    const capability: FormulaIndexCapability = {
      listFormulas,
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "new" } });
    expect(await screen.findByRole("button", { name: /N\+644/ })).toBeInTheDocument();
    expect(listFormulas.mock.calls[0]?.[1]?.aborted).toBe(true);
    resolveOldFormulas([staleFormula]);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /N\+999/ })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /N\+644/ })).toBeInTheDocument();
    });
  });

  it("aborts and ignores stale Project results", async () => {
    const secondFormula: ThemeFormula = {
      ...formula,
      id: "formula-two",
      expression: "N+737",
      title: "N plus 737",
      projectIds: ["project-two"],
    };
    const secondProject: ThemeChainProject = {
      ...project,
      id: "project-two",
      formulaId: secondFormula.id,
      title: "Second project",
    };
    let resolveOldProjects!: (items: readonly ThemeChainProject[]) => void;
    const oldProjects = new Promise<readonly ThemeChainProject[]>((resolve) => {
      resolveOldProjects = resolve;
    });
    const listProjects = vi.fn<FormulaIndexCapability["listProjects"]>()
      .mockReturnValueOnce(oldProjects)
      .mockResolvedValue([secondProject]);
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula, secondFormula]),
      listProjects,
      getPublishedRevision: vi.fn(async () => null),
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);
    await waitFor(() => expect(listProjects).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole("button", { name: /N\+737/ }));
    expect(await screen.findByRole("button", { name: /Second project/ })).toBeInTheDocument();
    expect(listProjects.mock.calls[0]?.[1]?.aborted).toBe(true);

    resolveOldProjects([project]);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /Genesis theme chain/ })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Second project/ })).toBeInTheDocument();
    });
  });

  it("aborts and ignores stale Revision results", async () => {
    const secondProject: ThemeChainProject = {
      ...project,
      id: "project-two",
      title: "Second project",
      currentRevisionId: "revision-two",
    };
    const secondRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-two",
      projectId: secondProject.id,
      revisionNumber: 2,
      detail: { ...revision.detail, projectId: secondProject.id },
    };
    let resolveOldRevision!: (value: PublishedThemeChainRevision) => void;
    const oldRevision = new Promise<PublishedThemeChainRevision>((resolve) => {
      resolveOldRevision = resolve;
    });
    const getPublishedRevision = vi.fn<FormulaIndexCapability["getPublishedRevision"]>()
      .mockReturnValueOnce(oldRevision)
      .mockResolvedValue(secondRevision);
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project, secondProject]),
      getPublishedRevision,
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
      selectedProjectId: project.id,
      activeThemeChainId: project.id,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);
    const middle = within(screen.getByRole("region", { name: "项目与研究结构" }));
    const content = await middle.findByRole("region", { name: "已发布 Revision 内容" });
    expect(within(content).getByRole("status")).toHaveTextContent("正在读取已发布 Revision…");
    expect(content).toHaveAttribute("aria-busy", "true");
    const right = expectEvidenceStatus("当前：正在读取已发布 Revision");
    expect(right.queryByText(/正在读取已发布 Revision…|已发布 Revision \d|贡献者：/))
      .not.toBeInTheDocument();
    await waitFor(() => expect(getPublishedRevision).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole("button", { name: /Second project/ }));

    expect(await screen.findByText("已发布 Revision 2")).toBeInTheDocument();
    expect(getPublishedRevision.mock.calls[0]?.[1]?.aborted).toBe(true);
    resolveOldRevision(revision);
    await waitFor(() => {
      expect(screen.queryByText("已发布 Revision 1")).not.toBeInTheDocument();
      expect(screen.getByText("已发布 Revision 2")).toBeInTheDocument();
    });
  });

  it.each([
    ["ArrowLeft", "scripture", "比较"],
    ["ArrowRight", "comparison", "经文"],
    ["Home", "comparison", "经文"],
    ["End", "scripture", "比较"],
  ] as const)("supports %s tab navigation", (key, initialTab, nextTabName) => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => []),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      rightPaneTab: initialTab,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);
    const activeTab = screen.getByRole("tab", {
      name: initialTab === "scripture" ? "经文" : "比较",
    });
    activeTab.focus();
    fireEvent.keyDown(activeTab, { key });

    const nextTab = screen.getByRole("tab", { name: nextTabName });
    expect(nextTab).toHaveFocus();
    expect(nextTab).toHaveAttribute("aria-selected", "true");
  });

  it("renders authored Nodes, restores second selection, highlights a complete Chapter, and exposes explicit open actions", async () => {
    const nodesRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode, secondNode],
        branches: [],
      },
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => nodesRevision),
    };
    const previewCapability: FormulaScripturePreviewCapability = {
      loadChapter: vi.fn(async (reference) =>
        makePreview(
          reference.chapterNumber === 1 ? firstNode : secondNode,
        ),
      ),
    };
    const open = vi.fn();
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedSubject: { kind: "node" as const, id: secondNode.id },
    };

    render(
      <Workspace
        capability={capability}
        previewCapability={previewCapability}
        initialSession={initialSession}
        onOpenScriptureReference={open}
      />,
    );

    const nodeList = await screen.findByRole("list", { name: "主节点" });
    expect(within(nodeList).getAllByRole("article").length).toBe(2);
    expect(within(nodeList).getAllByRole("heading").map((heading) =>
      heading.textContent,
    )).toEqual(["1 · First node", "2 · Second node"]);

    await waitFor(() => {
      const evidence = within(screen.getByRole("region", { name: "经文与比较" }));
      expect(evidence.getByRole("heading", { level: 3 }).textContent)
        .toContain("创世记");
    });
    expect(screen.getAllByText("当前引用")).toHaveLength(3);
    for (const marker of screen.getAllByText("当前引用")) {
      expect(marker).toBeInTheDocument();
      expect(marker.parentElement).toHaveAttribute("aria-current", "true");
    }
    expect(screen.getAllByText(/Verse \d text\./)).toHaveLength(6);
    expect(screen.queryByText("此已发布 Revision 暂无主节点。")).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "研究细节：暂无枝子" })).toHaveLength(2);

    const secondArticle = within(nodeList).getAllByRole("article")[1]!;
    fireEvent.click(within(secondArticle).getByRole("button", { name: "在左侧打开" }));
    fireEvent.click(within(secondArticle).getByRole("button", { name: "在右侧打开" }));
    expect(open).toHaveBeenNthCalledWith(1, "left", secondNode.references[0]);
    expect(open).toHaveBeenNthCalledWith(2, "right", secondNode.references[0]);
  });

  it("renders ordered Branch details, preserves counterevidence, and supports Branch selection and preview", async () => {
    const branchReference = {
      workCode: "CUVS",
      bookNumber: 1,
      chapterNumber: 3,
      absoluteChapterNumber: 3,
      verseStart: 4,
      verseEnd: 6,
    };
    const attachedBranch: ThemeChainBranch = {
      id: "branch-attached",
      parentNodeId: firstNode.id,
      title: "Attached branch",
      references: [branchReference],
      kind: "branch",
      status: "attached",
      observation: "Authored attached observation.",
      attachmentNote: "Attached note.",
      targetNodeId: secondNode.id,
      evidenceStatus: "supported",
      comparisonId: null,
    };
    const counterBranch: ThemeChainBranch = {
      id: "branch-counter",
      parentNodeId: firstNode.id,
      title: "Counter branch",
      references: [],
      kind: "counterevidence",
      status: "contested",
      observation: "Authored counterevidence observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "contested",
      comparisonId: null,
    };
    const branchRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode, secondNode],
        branches: [attachedBranch, counterBranch],
      },
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => branchRevision),
    };
    const previewCapability: FormulaScripturePreviewCapability = {
      loadChapter: vi.fn(async () => makePreview({
        ...firstNode,
        references: [branchReference],
      })),
    };
    const open = vi.fn();

    render(
      <Workspace
        capability={capability}
        previewCapability={previewCapability}
        onOpenScriptureReference={open}
      />,
    );

    const summary = await screen.findByRole("button", {
      name: "研究细节：1 已接 · 1 争议 · 1 反证",
    });
    expect(summary).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(summary);
    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "研究细节：1 已接 · 1 争议 · 1 反证",
        }),
      ).toHaveAttribute("aria-expanded", "true");
    });

    const branchList = screen.getByRole("list", { name: "First node的枝子" });
    const branchRows = within(branchList).getAllByRole("article");
    expect(within(branchRows[0]!).getByText("Attached branch")).toBeInTheDocument();
    expect(within(branchRows[0]!).getByText("枝子")).toBeInTheDocument();
    expect(within(branchRows[0]!).getByText("已接入")).toBeInTheDocument();
    expect(within(branchRows[0]!).getByText("已支持")).toBeInTheDocument();
    expect(within(branchRows[0]!).getByText("附加说明：Attached note.")).toBeInTheDocument();
    expect(within(branchRows[1]!).getByText("反证")).toBeInTheDocument();
    expect(within(branchRows[1]!).getAllByText("有争议")).toHaveLength(2);
    expect(within(branchRows[1]!).getByText("无经文引用")).toBeInTheDocument();

    fireEvent.click(within(branchRows[0]!).getByRole("button", { name: "Attached branch" }));
    await waitFor(() => {
      expect(previewCapability.loadChapter).toHaveBeenCalledWith(
        branchReference,
        expect.any(AbortSignal),
      );
    });
    expect(branchRows[0]).toHaveAttribute("aria-current", "true");

    fireEvent.click(within(branchRows[0]!).getByRole("button", { name: /^在左侧打开/ }));
    expect(open).toHaveBeenCalledWith("left", branchReference);
  });

  it("preserves a user-expanded Branch through late Revision reconciliation", async () => {
    const branchReference = {
      workCode: "CUVS",
      bookNumber: 1,
      chapterNumber: 3,
      absoluteChapterNumber: 3,
      verseStart: 4,
      verseEnd: 6,
    };
    const attachedBranch: ThemeChainBranch = {
      id: "branch-race-attached",
      parentNodeId: firstNode.id,
      title: "Race attached branch",
      references: [branchReference],
      kind: "branch",
      status: "attached",
      observation: "Race attached observation.",
      attachmentNote: null,
      targetNodeId: secondNode.id,
      evidenceStatus: "supported",
      comparisonId: null,
    };
    const branchRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode, secondNode],
        branches: [attachedBranch],
      },
    };
    const lateRevision = deferred<PublishedThemeChainRevision | null>();
    const initialCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => branchRevision),
    };
    const lateCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(() => lateRevision.promise),
    };
    const previewCapability: FormulaScripturePreviewCapability = {
      loadChapter: vi.fn(async () => makePreview({
        ...firstNode,
        references: [branchReference],
      })),
    };
    const sessionCapture = vi.fn();

    const rendered = render(
      <Workspace
        capability={initialCapability}
        previewCapability={previewCapability}
        onSessionChangeCapture={sessionCapture}
      />,
    );

    const summary = await screen.findByRole("button", {
      name: "研究细节：1 已接",
    });
    expect(summary).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(summary);
    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "研究细节：1 已接",
        }),
      ).toHaveAttribute("aria-expanded", "true");
      expect(sessionCapture.mock.calls.at(-1)?.[0]).toMatchObject({
        expandedNodeIds: ["node-one"],
      });
    });
    expect(sessionCapture.mock.calls.at(-1)?.[0]).toMatchObject({
      expandedNodeIds: ["node-one"],
    });

    rendered.rerender(
      <Workspace
        capability={lateCapability}
        previewCapability={previewCapability}
        onSessionChangeCapture={sessionCapture}
      />,
    );
    await waitFor(() => expect(lateCapability.getPublishedRevision).toHaveBeenCalledTimes(1));

    lateRevision.resolve(branchRevision);

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: "研究细节：1 已接",
        }),
      ).toHaveAttribute("aria-expanded", "true");
    });
    await waitFor(() => {
      const finalSession = sessionCapture.mock.calls.at(-1)?.[0] as FormulaWorkspaceSession;
      expect(finalSession.expandedNodeIds).toEqual(["node-one"]);
      expect(finalSession.selectedSubject).toEqual({ kind: "node", id: "node-one" });
      expect(finalSession.rightPanelView).toBe("step-detail");
      expect(finalSession.activeThemeId).toBeNull();
      expect(finalSession.activeStepId).toBeNull();
      expect(finalSession.previewKey).toEqual({
        workCode: "CUVS",
        bookNumber: 1,
        chapterNumber: 3,
      });
    });
  });

  it("keeps an aborted Preview silent and ignores a stale late result", async () => {
    const nodesRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: { ...revision.detail, nodes: [firstNode, secondNode] },
    };
    let resolveSecond!: (preview: FormulaChapterPreview) => void;
    const secondPreview = new Promise<FormulaChapterPreview>((resolve) => {
      resolveSecond = resolve;
    });
    const previewCapability: FormulaScripturePreviewCapability = {
      loadChapter: vi.fn((reference) => {
        if (reference.chapterNumber === 1) {
          return new Promise<FormulaChapterPreview>((_, reject) => {
            const signal = previewCapability.loadChapter.mock.calls
              .find((call) => call[0].chapterNumber === 1)?.[1];
            signal?.addEventListener("abort", () =>
              reject(new FormulaScripturePreviewRequestAbortedError()),
            );
          });
        }
        return secondPreview;
      }),
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => nodesRevision),
    };

    render(
      <Workspace capability={capability} previewCapability={previewCapability} />,
    );
    await screen.findByRole("button", { name: "1 · First node" });
    const firstPreview = screen.getAllByRole("button", { name: "预览" })[0]!;
    const secondNodeButton = screen.getByRole("button", { name: "2 · Second node" });
    fireEvent.click(firstPreview);
    fireEvent.click(secondNodeButton);
    resolveSecond(makePreview(secondNode));

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: /和合本.*创世记.*2/ }))
        .toBeInTheDocument();
    });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("keeps a retained Branch across Revision replacement and ignores stale parent data", async () => {
    const branch: ThemeChainBranch = {
      id: "branch-retained",
      parentNodeId: firstNode.id,
      title: "Retained branch",
      references: [{
        workCode: "CUVS",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 1,
        verseStart: 1,
        verseEnd: 2,
      }],
      kind: "branch",
      status: "attached",
      observation: "Retained observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "supported",
      comparisonId: null,
    };
    const firstRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-retained-one",
      revisionNumber: 1,
      contentHash: "sha256:retained-one",
      detail: {
        ...revision.detail,
        nodes: [firstNode, secondNode],
        branches: [branch],
      },
    };
    const movedBranch = { ...branch, parentNodeId: secondNode.id };
    const secondRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-retained-two",
      revisionNumber: 2,
      contentHash: "sha256:retained-two",
      detail: {
        ...revision.detail,
        nodes: [firstNode, secondNode],
        branches: [movedBranch],
      },
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
      selectedProjectId: project.id,
      activeThemeChainId: project.id,
      selectedSubject: { kind: "branch" as const, id: branch.id },
      expandedNodeIds: [firstNode.id, secondNode.id],
    };
    const firstCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => firstRevision),
    };
    const secondCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => secondRevision),
    };
    const previewCapability: FormulaScripturePreviewCapability = {
      loadChapter: vi.fn(async (reference) => makePreview({
        ...firstNode,
        references: [reference],
      })),
    };

    const rendered = render(
      <Workspace
        capability={firstCapability}
        previewCapability={previewCapability}
        initialSession={initialSession}
      />,
    );
    await screen.findByRole("button", { name: "Retained branch" });

    rendered.rerender(
      <Workspace
        capability={secondCapability}
        previewCapability={previewCapability}
        initialSession={initialSession}
      />,
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Retained branch" }))
        .toHaveAttribute("aria-current", "true"),
    );
    expect(screen.getByRole("button", { name: "1 · First node" }))
      .not.toHaveAttribute("aria-current");
    expect(screen.getByRole("button", { name: "2 · Second node" }))
      .not.toHaveAttribute("aria-current");
  });

  it("falls back a removed Branch to the previous Revision parent, then the first Node", async () => {
    const branch: ThemeChainBranch = {
      id: "branch-removed",
      parentNodeId: firstNode.id,
      title: "Removed branch",
      references: [],
      kind: "branch",
      status: "attached",
      observation: "Removed observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "supported",
      comparisonId: null,
    };
    const firstRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-removed-one",
      revisionNumber: 1,
      contentHash: "sha256:removed-one",
      detail: {
        ...revision.detail,
        nodes: [firstNode, secondNode],
        branches: [branch],
      },
    };
    const parentFallbackRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-removed-two",
      revisionNumber: 2,
      contentHash: "sha256:removed-two",
      detail: {
        ...revision.detail,
        nodes: [firstNode, secondNode],
        branches: [],
      },
    };
    const firstNodeFallbackRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-removed-three",
      revisionNumber: 3,
      contentHash: "sha256:removed-three",
      detail: {
        ...revision.detail,
        nodes: [secondNode],
        branches: [],
      },
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
      selectedProjectId: project.id,
      activeThemeChainId: project.id,
      selectedSubject: { kind: "branch" as const, id: branch.id },
      expandedNodeIds: [firstNode.id, secondNode.id],
    };
    const makeCapability = (loadedRevision: PublishedThemeChainRevision): FormulaIndexCapability => ({
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => loadedRevision),
    });

    const rendered = render(
      <Workspace capability={makeCapability(firstRevision)} initialSession={initialSession} />,
    );
    await screen.findByRole("button", { name: "Removed branch" });

    rendered.rerender(
      <Workspace
        capability={makeCapability(parentFallbackRevision)}
        initialSession={initialSession}
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "1 · First node" }))
        .toHaveAttribute("aria-current", "true"),
    );

    rendered.rerender(
      <Workspace
        capability={makeCapability(firstNodeFallbackRevision)}
        initialSession={initialSession}
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "2 · Second node" }))
        .toHaveAttribute("aria-current", "true"),
    );
  });

  it("reuses one complete-Chapter cache for same-Chapter Node-to-Branch Preview", async () => {
    const nodeReference = {
      workCode: "CUVS",
      bookNumber: 1,
      chapterNumber: 1,
      absoluteChapterNumber: 1,
      verseStart: 1,
      verseEnd: 2,
    };
    const branchReference = {
      workCode: "CUVS",
      bookNumber: 1,
      chapterNumber: 1,
      absoluteChapterNumber: 1,
      verseStart: 4,
      verseEnd: 6,
    };
    const node = { ...firstNode, references: [nodeReference] };
    const branch: ThemeChainBranch = {
      id: "branch-same-chapter",
      parentNodeId: node.id,
      title: "Same chapter branch",
      references: [branchReference],
      kind: "branch",
      status: "attached",
      observation: "Same-chapter observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "supported",
      comparisonId: null,
    };
    const loadedRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [node],
        branches: [branch],
      },
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => loadedRevision),
    };
    const getWork = vi.fn(async () => ({
      code: "CUVS",
      name: "和合本",
      version: "1",
      locale: "zh-CN",
      charset: "utf-8",
      bookCount: 66,
      chapterCount: 1189,
      sectionCount: 0,
      verseCount: 31100,
      compatibility: "66/1189" as const,
    }));
    const getBook = vi.fn(async () => ({
      workCode: "CUVS",
      bookNumber: 1,
      osisId: "Gen",
      title: "创世记",
      abbreviation: "创",
      chaptersOffset: 0,
      chapterCount: 50,
      sectionCount: 0,
      verseCount: 0,
    }));
    const getChapter = vi.fn(async () => ({
      workCode: "CUVS",
      bookNumber: 1,
      chapterNumber: 1,
      absoluteChapterNumber: 1,
      reference: { workCode: "CUVS", bookNumber: 1, osisId: "Gen", chapterNumber: 1 },
      sectionCount: 0,
      verseCount: 6,
    }));
    const getVerses = vi.fn(async () =>
      Array.from({ length: 6 }, (_, index) => ({
        workCode: "CUVS",
        bookNumber: 1,
        chapterNumber: 1,
        verseNumber: index + 1,
        reference: {
          workCode: "CUVS",
          bookNumber: 1,
          osisId: "Gen",
          chapterNumber: 1,
          verseNumber: index + 1,
        },
        text: `Verse ${index + 1} text.`,
      })),
    );
    const repository = {
      getWork,
      getBook,
      getChapter,
      getVerses,
    } as unknown as import("../../src/core/repository/BibleRepository.js").BibleRepository;
    const previewCapability = createFormulaScripturePreviewCapability(repository);
    const scrollIntoView = vi.fn();
    const originalDescriptor = Object.getOwnPropertyDescriptor(
      HTMLElement.prototype,
      "scrollIntoView",
    );
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value: scrollIntoView,
    });

    try {
      render(<Workspace capability={capability} previewCapability={previewCapability} />);
      await screen.findByRole("button", { name: "1 · First node" });
      fireEvent.click(screen.getByRole("button", { name: "研究细节：1 已接" }));
      fireEvent.click(screen.getByRole("button", { name: "Same chapter branch" }));

      await waitFor(() =>
        expect(screen.getByRole("heading", { name: /和合本.*创世记.*1/ }))
          .toBeInTheDocument(),
      );
      expect(screen.getByRole("button", { name: "Same chapter branch" }))
        .toHaveAttribute("aria-current", "true");
      const previewRegion = within(screen.getByRole("region", { name: "经文与比较" }));
      expect(previewRegion.getAllByText("当前引用")).toHaveLength(3);
      expect(previewRegion.getByText("Verse 4 text.").closest("[data-preview-verse]"))
        .toHaveAttribute("data-preview-verse", "4");
      expect(getChapter).toHaveBeenCalledTimes(1);
      expect(getVerses).toHaveBeenCalledTimes(1);
      expect(scrollIntoView).toHaveBeenCalledWith({
        block: "start",
        behavior: "smooth",
      });
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(
          HTMLElement.prototype,
          "scrollIntoView",
          originalDescriptor,
        );
      } else {
        delete (HTMLElement.prototype as Partial<HTMLElement>).scrollIntoView;
      }
    }
  });

  it("does not read or write workspace state through localStorage during interactions", async () => {
    const getItem = vi.spyOn(window.localStorage, "getItem");
    const setItem = vi.spyOn(window.localStorage, "setItem");
    const removeItem = vi.spyOn(window.localStorage, "removeItem");
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);
    await screen.findByText("此项目尚无已发布 Revision。");

    fireEvent.change(screen.getByRole("searchbox"), {
      target: { value: "local-only query" },
    });
    fireEvent.change(screen.getByLabelText("发布状态"), {
      target: { value: "published-partial" },
    });
    fireEvent.change(screen.getByLabelText("覆盖完成度"), {
      target: { value: "partial" },
    });
    fireEvent.click(await screen.findByRole("button", { name: /N\+644/ }));
    fireEvent.click(await screen.findByRole("button", { name: /Genesis theme chain/ }));
    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    fireEvent.click(screen.getByRole("button", { name: "证据" }));

    expect(getItem).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
  });

  it("renders a Node Comparison in contract field order without rewriting or reloading Scripture Preview", async () => {
    const node: ThemeChainNode = {
      ...firstNode,
      references: [{
        workCode: "CUVS",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 1,
        verseStart: 1,
        verseEnd: 3,
      }],
    };
    const comparison: ThemeChainParallelComparison = {
      id: "comparison-node",
      subject: { kind: "node", nodeId: node.id },
      left: {
        label: "左侧段落",
        references: [node.references[0]!],
      },
      right: {
        label: "右侧段落",
        references: [{
          workCode: "CUVS",
          bookNumber: 1,
          chapterNumber: 2,
          absoluteChapterNumber: 2,
          verseStart: 2,
          verseEnd: 4,
        }],
      },
      detail: {
        sharedQuestion: "共同问题文本",
        leftSubject: "左侧行动者",
        rightSubject: "右侧行动者",
        leftAction: "左侧行动",
        rightAction: "右侧行动",
        leftObject: "左侧对象",
        rightObject: "右侧对象",
        leftStateChange: "左侧状态变化",
        rightStateChange: "右侧状态变化",
        leftGodRelationshipChange: "左侧与神关系变化",
        rightGodRelationshipChange: null,
        relationship: "same-direction",
        conclusion: "作者结论文本",
      },
      assessment: "partially-supported",
      evidenceStatus: "supported",
    };
    const nodeRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [node],
        comparisons: [comparison],
      },
    };
    const loadChapter = vi.fn(async () => makePreview(node));
    const previewCapability: FormulaScripturePreviewCapability = { loadChapter };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => nodeRevision),
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedSubject: { kind: "node" as const, id: node.id },
      rightPaneTab: "comparison" as const,
    };

    render(
      <Workspace
        capability={capability}
        previewCapability={previewCapability}
        initialSession={initialSession}
      />,
    );

    expect(await screen.findByText("共同问题文本")).toBeInTheDocument();
    expect(screen.getByText("左侧行动者")).toBeInTheDocument();
    expect(screen.getByText("右侧行动者")).toBeInTheDocument();
    expect(screen.getByText("同向")).toBeInTheDocument();
    expect(screen.getByText("部分支持")).toBeInTheDocument();
    expect(screen.getByText("已支持")).toBeInTheDocument();
    expect(screen.getByText("作者结论文本")).toBeInTheDocument();
    expect(screen.queryByText("same-direction")).not.toBeInTheDocument();

    const panelText = screen.getByRole("tabpanel").textContent ?? "";
    expect(panelText.indexOf("共同问题")).toBeLessThan(panelText.indexOf("左侧经文范围"));
    expect(panelText.indexOf("左侧经文范围")).toBeLessThan(panelText.indexOf("左侧主体"));
    expect(panelText.indexOf("左侧主体")).toBeLessThan(panelText.indexOf("右侧经文范围"));
    expect(panelText.indexOf("右侧经文范围")).toBeLessThan(panelText.indexOf("右侧主体"));
    expect(panelText.indexOf("右侧主体")).toBeLessThan(panelText.indexOf("两侧状态变化"));
    expect(panelText.indexOf("两侧状态变化")).toBeLessThan(panelText.indexOf("与神关系变化"));

    fireEvent.click(screen.getByRole("tab", { name: "经文" }));
    await waitFor(() => expect(loadChapter).toHaveBeenCalledTimes(1));
  });

  it("renders Branch comparison only through its comparisonId and verifies the subject", async () => {
    const branch: ThemeChainBranch = {
      id: "branch-one",
      parentNodeId: firstNode.id,
      title: "Detached branch",
      references: [secondNode.references[0]!],
      kind: "branch",
      status: "detached",
      observation: "Branch observation.",
      attachmentNote: "Authored attachment note.",
      targetNodeId: null,
      evidenceStatus: "contested",
      comparisonId: "comparison-branch",
    };
    const comparison: ThemeChainParallelComparison = {
      id: "comparison-branch",
      subject: { kind: "branch", branchId: branch.id },
      left: { label: "Left", references: [firstNode.references[0]!] },
      right: { label: "Right", references: [secondNode.references[0]!] },
      detail: {
        sharedQuestion: "Branch question",
        leftSubject: "L subject",
        rightSubject: "R subject",
        leftAction: "L action",
        rightAction: "R action",
        leftObject: "L object",
        rightObject: "R object",
        leftStateChange: "L state",
        rightStateChange: "R state",
        leftGodRelationshipChange: null,
        rightGodRelationshipChange: null,
        relationship: "partial",
        conclusion: "Branch authored conclusion",
      },
      assessment: "unresolved",
      evidenceStatus: "contested",
    };
    const branchRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode],
        branches: [branch],
        comparisons: [comparison],
      },
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => branchRevision),
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      rightPaneTab: "comparison" as const,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);

    const middle = await screen.findByRole("region", { name: "项目与研究结构" });
    const researchToggle = await within(middle).findByRole("button", { name: "研究细节：1 未接" });
    fireEvent.click(researchToggle);
    fireEvent.click(await within(middle).findByRole("button", { name: "Detached branch" }));

    expect(await screen.findByText("Branch question")).toBeInTheDocument();
    expect(screen.getByText("Branch authored conclusion")).toBeInTheDocument();
    expect(screen.getAllByText("当前未接入").length).toBeGreaterThan(0);
    expect(screen.getAllByText("有争议").length).toBeGreaterThan(0);
    expect(screen.queryByText("counterevidence")).not.toBeInTheDocument();
  });

  it("shows direct missing Node and Branch Comparison states", async () => {
    const nodeRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode],
        branches: [],
        comparisons: [],
      },
    };
    const nodeCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => nodeRevision),
    };
    const nodeRendered = render(
      <Workspace
        capability={nodeCapability}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          activeThemeChainId: project.id,
          selectedSubject: { kind: "node", id: firstNode.id },
          rightPaneTab: "comparison",
        }}
      />,
    );
    expect(await screen.findByText("当前主节点没有已发布比较。")).toBeInTheDocument();

    nodeRendered.unmount();
    const branch: ThemeChainBranch = {
      id: "branch-missing",
      parentNodeId: firstNode.id,
      title: "Missing branch",
      references: [firstNode.references[0]!],
      kind: "branch",
      status: "detached",
      observation: "Detached.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "observation",
      comparisonId: null,
    };
    const branchRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode],
        branches: [branch],
        comparisons: [],
      },
    };
    const branchCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => branchRevision),
    };
    render(
      <Workspace
        capability={branchCapability}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          activeThemeChainId: project.id,
          selectedSubject: { kind: "branch", id: branch.id },
          rightPaneTab: "comparison",
        }}
      />,
    );
    expect(await screen.findByText("当前枝子没有已发布比较。")).toBeInTheDocument();
    expect(screen.getByText("此枝子已经研究，当前未接入主链；尚未发布进一步原因。")).toBeInTheDocument();
  });

  it("shows the fixed error for invalid Branch targets and subject mismatches", async () => {
    const branch: ThemeChainBranch = {
      id: "branch-invalid",
      parentNodeId: firstNode.id,
      title: "Invalid branch",
      references: [firstNode.references[0]!],
      kind: "branch",
      status: "attached",
      observation: "Invalid.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "observation",
      comparisonId: "comparison-missing",
    };
    const missingRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode],
        branches: [branch],
        comparisons: [],
      },
    };
    const makeCapability = (loadedRevision: PublishedThemeChainRevision): FormulaIndexCapability => ({
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => loadedRevision),
    });
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
      selectedProjectId: project.id,
      activeThemeChainId: project.id,
      selectedSubject: { kind: "branch" as const, id: branch.id },
      rightPaneTab: "comparison" as const,
    };
    const rendered = render(
      <Workspace capability={makeCapability(missingRevision)} initialSession={initialSession} />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("当前比较数据无法通过验证。");

    const mismatchComparison: ThemeChainParallelComparison = {
      id: "comparison-missing",
      subject: { kind: "branch", branchId: "another-branch" },
      left: { label: "Left", references: [firstNode.references[0]!] },
      right: { label: "Right", references: [firstNode.references[0]!] },
      detail: {
        sharedQuestion: "Mismatch",
        leftSubject: "Left",
        rightSubject: "Right",
        leftAction: "Left action",
        rightAction: "Right action",
        leftObject: "Left object",
        rightObject: "Right object",
        leftStateChange: "Left state",
        rightStateChange: "Right state",
        leftGodRelationshipChange: null,
        rightGodRelationshipChange: null,
        relationship: "unresolved",
        conclusion: "Mismatch conclusion",
      },
      assessment: "unresolved",
      evidenceStatus: "unresolved",
    };
    const mismatchRevision: PublishedThemeChainRevision = {
      ...missingRevision,
      detail: {
        ...missingRevision.detail,
        comparisons: [mismatchComparison],
      },
    };
    rendered.rerender(
      <Workspace capability={makeCapability(mismatchRevision)} initialSession={initialSession} />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("当前比较数据无法通过验证。");
  });

  it("rejects duplicate Node-subject Comparisons and preserves unattached dispositions", async () => {
    const makeComparison = (id: string): ThemeChainParallelComparison => ({
      id,
      subject: { kind: "node", nodeId: firstNode.id },
      left: { label: "Left", references: [firstNode.references[0]!] },
      right: { label: "Right", references: [firstNode.references[0]!] },
      detail: {
        sharedQuestion: "Duplicate",
        leftSubject: "Left",
        rightSubject: "Right",
        leftAction: "Left action",
        rightAction: "Right action",
        leftObject: "Left object",
        rightObject: "Right object",
        leftStateChange: "Left state",
        rightStateChange: "Right state",
        leftGodRelationshipChange: null,
        rightGodRelationshipChange: null,
        relationship: "unresolved",
        conclusion: "Duplicate conclusion",
      },
      assessment: "unresolved",
      evidenceStatus: "unresolved",
    });
    const duplicateRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode],
        comparisons: [makeComparison("comparison-one"), makeComparison("comparison-two")],
      },
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => duplicateRevision),
    };
    render(
      <Workspace
        capability={capability}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedSubject: { kind: "node", id: firstNode.id },
          rightPaneTab: "comparison",
        }}
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("当前比较数据无法通过验证。");
  });

  it("uses authored attachment notes and distinct neutral Branch fallbacks", async () => {
    const authoredBranch: ThemeChainBranch = {
      id: "branch-authored",
      parentNodeId: firstNode.id,
      title: "Authored branch",
      references: [firstNode.references[0]!],
      kind: "branch",
      status: "detached",
      observation: "Detached with note.",
      attachmentNote: "Authored detached attachment note.",
      targetNodeId: null,
      evidenceStatus: "observation",
      comparisonId: null,
    };
    const makeCapability = (branches: readonly ThemeChainBranch[]): FormulaIndexCapability => ({
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => ({
        ...revision,
        detail: {
          ...revision.detail,
          nodes: [firstNode],
          branches,
          comparisons: [],
        },
      })),
    });
    const authoredRendered = render(
      <Workspace
        capability={makeCapability([authoredBranch])}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          activeThemeChainId: project.id,
          selectedSubject: { kind: "branch", id: authoredBranch.id },
          rightPaneTab: "comparison",
        }}
      />,
    );
    expect(await screen.findByText("Authored detached attachment note.")).toBeInTheDocument();

    authoredRendered.unmount();
    const statuses: readonly ThemeChainBranch["status"][] =
      ["partially-attached", "deferred", "contested"];
    const fallbacks: readonly string[] = [
      "此枝子目前仅部分接入；尚未发布进一步说明。",
      "此枝子已暂缓处理；尚未发布进一步说明。",
      "此枝子目前存在争议；尚未发布进一步说明。",
    ];
    for (let index = 0; index < statuses.length; index += 1) {
      const branch: ThemeChainBranch = {
        id: `branch-${statuses[index]!}`,
        parentNodeId: firstNode.id,
        title: `Branch ${statuses[index]!}`,
        references: [firstNode.references[0]!],
        kind: "branch",
        status: statuses[index]!,
        observation: "No note.",
        attachmentNote: null,
        targetNodeId: null,
        evidenceStatus: "observation",
        comparisonId: null,
      };
      const rendered = render(
        <Workspace
          capability={makeCapability([branch])}
          initialSession={{
            ...createFormulaWorkspaceSession(),
            selectedFormulaId: formula.id,
            selectedProjectId: project.id,
            activeThemeChainId: project.id,
            selectedSubject: { kind: "branch", id: branch.id },
            rightPaneTab: "comparison",
          }}
        />,
      );
      expect(await screen.findByText(fallbacks[index]!)).toBeInTheDocument();
      rendered.unmount();
    }

    const counterevidence: ThemeChainBranch = {
      id: "branch-counterevidence",
      parentNodeId: firstNode.id,
      title: "Counterevidence branch",
      references: [firstNode.references[0]!],
      kind: "counterevidence",
      status: "detached",
      observation: "Counterevidence observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "contested",
      comparisonId: null,
    };
    render(
      <Workspace
        capability={makeCapability([counterevidence])}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          activeThemeChainId: project.id,
          selectedSubject: { kind: "branch", id: counterevidence.id },
          rightPaneTab: "comparison",
        }}
      />,
    );
    expect(await screen.findByText("反证")).toBeInTheDocument();
    expect(screen.getByText("反证分支尚未发布结构化比较；未发布进一步说明。")).toBeInTheDocument();
  });

  it("keeps one narrow step visible and retains the active step and evidence tab across viewport mode", async () => {
    let narrow = true;
    let narrowListener: ((event: MediaQueryListEvent) => void) | null = null;
    const matchMedia = vi.fn().mockImplementation(() => ({
      get matches() {
        return narrow;
      },
      media: "(max-width: 900px)",
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn((_type: "change", listener: (event: MediaQueryListEvent) => void) => {
        narrowListener = listener;
      }),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    Object.defineProperty(window, "matchMedia", {
      configurable: true,
      value: matchMedia,
    });

    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => ({
        ...revision,
        detail: {
          ...revision.detail,
          nodes: [firstNode],
        },
      })),
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
      selectedProjectId: project.id,
      activeThemeChainId: project.id,
      selectedSubject: { kind: "node" as const, id: firstNode.id },
      rightPaneTab: "comparison" as const,
      narrowActiveStep: "formula" as const,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);

    await waitFor(() => {
      expect(screen.getByRole("region", { name: "公式与项目目录" }))
        .not.toHaveAttribute("hidden");
    });
    expect(document.querySelector('[aria-label="项目与研究结构"]'))
      .toHaveAttribute("hidden");
    expect(document.querySelector('[aria-label="经文与比较"]'))
      .toHaveAttribute("hidden");

    fireEvent.click(screen.getByRole("button", { name: "主题链" }));
    expect(document.querySelector('[aria-label="公式与项目目录"]'))
      .toHaveAttribute("hidden");
    await waitFor(() => {
      expect(document.querySelector('[aria-label="项目与研究结构"]'))
        .not.toHaveAttribute("hidden");
      expect(screen.getByRole("button", { name: "主题链" }))
        .toHaveAttribute("aria-current", "step");
    });

    fireEvent.click(screen.getByRole("button", { name: "前往证据" }));
    await waitFor(() => {
      expect(document.querySelector('[aria-label="项目与研究结构"]'))
        .toHaveAttribute("hidden");
      expect(document.querySelector('[aria-label="经文与比较"]'))
        .not.toHaveAttribute("hidden");
    });
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");

    narrow = false;
    narrowListener?.({ matches: false } as MediaQueryListEvent);
    await waitFor(() => {
      expect(document.querySelector('[aria-label="公式与项目目录"]'))
        .not.toHaveAttribute("hidden");
      expect(document.querySelector('[aria-label="项目与研究结构"]'))
        .not.toHaveAttribute("hidden");
      expect(document.querySelector('[aria-label="经文与比较"]'))
        .not.toHaveAttribute("hidden");
    });

    narrow = true;
    narrowListener?.({ matches: true } as MediaQueryListEvent);
    await waitFor(() =>
      expect(screen.getByRole("region", { name: "经文与比较" }))
        .not.toHaveAttribute("hidden"),
    );
    expect(document.querySelector('[aria-label="公式与项目目录"]'))
      .toHaveAttribute("hidden");
    expect(document.querySelector('[aria-label="项目与研究结构"]'))
      .toHaveAttribute("hidden");
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
  });

  it("isolates Comparison errors from a successful Scripture Preview", async () => {
    const branch: ThemeChainBranch = {
      id: "branch-error-preview",
      parentNodeId: firstNode.id,
      title: "Error preview branch",
      references: [firstNode.references[0]!],
      kind: "branch",
      status: "attached",
      observation: "Branch observation.",
      attachmentNote: null,
      targetNodeId: null,
      evidenceStatus: "supported",
      comparisonId: "comparison-missing",
    };
    const invalidRevision: PublishedThemeChainRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [firstNode],
        branches: [branch],
        comparisons: [],
      },
    };
    const loadChapter = vi.fn(async () => makePreview(firstNode));
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => invalidRevision),
    };
    render(
      <Workspace
        capability={capability}
        previewCapability={{ loadChapter }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          activeThemeChainId: project.id,
          selectedSubject: { kind: "branch", id: branch.id },
          rightPaneTab: "scripture",
        }}
      />,
    );
    await waitFor(() => expect(loadChapter).toHaveBeenCalledTimes(1));
    const middle = await screen.findByRole("region", { name: "项目与研究结构" });
    fireEvent.click(await within(middle).findByRole("button", { name: "研究细节：1 已接" }));
    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("当前比较数据无法通过验证。");
    expect(screen.getByRole("button", { name: "Error preview branch" }))
      .toHaveAttribute("aria-current", "true");

    fireEvent.click(screen.getByRole("tab", { name: "经文" }));
    expect(await screen.findByText("Verse 1 text.")).toBeInTheDocument();
    expect(loadChapter).toHaveBeenCalledTimes(1);
  });
});

describe("Formula Theme Chain workspace controlled selection clearing", () => {
  it("clears Project, Pair, Theme Chain, Theme, and Step when Formula changes", async () => {
    const secondFormula: ThemeFormula = {
      ...formula,
      id: "formula-two",
      expression: "N+447",
      title: "N plus 447",
      projectIds: [],
    };
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula, secondFormula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    render(
      <Workspace
        capability={capability}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          selectedChapterPairId: "pair-a",
          activeThemeChainId: "chain-a",
          activeThemeId: "theme-a",
          activeStepId: "step-a",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    fireEvent.click(await screen.findByRole("radio", { name: "N+447" }));
    await waitFor(() => expect(capture).toHaveBeenCalled());
    const nextSession = capture.mock.calls
      .map((call) => call[0])
      .find((session) => session.selectedFormulaId === "formula-two");
    expect(nextSession).toMatchObject({
      selectedFormulaId: "formula-two",
      selectedProjectId: null,
      selectedChapterPairId: null,
      activeThemeChainId: null,
      activeThemeId: null,
      activeStepId: null,
    });
  });

  it.skip("retains an explicitly selected Pair and does not replace it with Project", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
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
      getPairDetail: vi.fn(async () => null),
    };
    const reviewedThemeChainReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(async () => null),
      loadChapter: vi.fn(async () => null),
      listNotes: vi.fn(async () => []),
    };

    render(
      <Workspace
        capability={capability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reviewedThemeChainReader}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: "pair-a",
          activeThemeChainId: "pair-a",
          activeThemeId: "theme-a",
          activeStepId: "step-a",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    const chainList = await screen.findByRole("region", { name: "Theme Chain 列表" });
    await waitFor(() => expect(within(chainList).getAllByRole("button")).toHaveLength(1));
    expect(capture).not.toHaveBeenCalled();
    expect(within(chainList).getAllByRole("button")).toHaveLength(1);
    const researchWorkspaceRoot = screen.getByRole("region", { name: "统一主题研究工作区" });
    const researchWorkspace = within(researchWorkspaceRoot);
    await researchWorkspace.findByText("所选章节对暂无可用主题详情。");
    expect(researchWorkspace.getByRole("status"))
      .toHaveTextContent("所选章节对暂无可用主题详情。");
    expect(screen.queryByRole("region", { name: "公式与项目目录" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "项目与研究结构" })).not.toBeInTheDocument();
  });

  it.skip("keeps the shared research workspace when native pair detail loading fails", async () => {
    setDesktopMatchMedia();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-error",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-error",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    const capability: FormulaIndexCapability = {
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
      getPairDetail: vi.fn(async () => {
        throw new Error("Synthetic detail read failure");
      }),
    };
    const reviewedThemeChainReader: ReviewedThemeChainReader = {
      listDatasets: vi.fn(async () => []),
      loadOverview: vi.fn(async () => null),
      loadChapter: vi.fn(async () => null),
      listNotes: vi.fn(async () => []),
    };

    render(
      <Workspace
        capability={capability}
        chapterPairCapability={chapterPairCapability}
        reviewedThemeChainReader={reviewedThemeChainReader}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedChapterPairId: pair.id,
          activeThemeChainId: pair.id,
        }}
      />,
    );

    const researchWorkspaceRoot = await screen.findByRole("region", { name: "统一主题研究工作区" });
    const researchWorkspace = within(researchWorkspaceRoot);
    expect(await researchWorkspace.findByRole("alert"))
      .toHaveTextContent("章节对主题详情读取失败：Synthetic detail read failure");
    expect(researchWorkspaceRoot.querySelectorAll(".theme-research-resizable-grid"))
      .toHaveLength(1);
    expect(screen.queryByRole("region", { name: "公式与项目目录" })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "项目与研究结构" })).not.toBeInTheDocument();
  });

  it("switches Pair and clears active Theme/Step together", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    const pairA: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    const pairB: FormulaChapterPairEvaluation = {
      ...pairA,
      id: "pair-b",
      left: { workCode: "CUVS", bookNumber: 2, chapterNumber: 1, absoluteChapterNumber: 51 },
      right: { workCode: "CUVS", bookNumber: 42, chapterNumber: 1, absoluteChapterNumber: 997 },
      sourceThemeChainRevisionId: "revision-b",
    };
    const chapterPairCapability: FormulaChapterPairCapability = {
      listEvaluations: vi.fn(async () => [pairA, pairB]),
      getCoverageSummary: vi.fn(async () => ({
        registeredPairs: 2,
        evaluatedPairs: 2,
        effectivePairs: 2,
        partialPairs: 0,
        noLinkObservedPairs: 0,
        unexaminedPairs: 0,
        contestedPairs: 0,
      })),
      getPairDetail: vi.fn(async () => null),
    };

    render(
      <Workspace
        capability={capability}
        chapterPairCapability={chapterPairCapability}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: "pair-a",
          activeThemeChainId: "pair-a",
          activeThemeId: "theme-a",
          activeStepId: "step-a",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    const chainList = await screen.findByRole("region", { name: "Theme Chain 列表" });
    await waitFor(() => expect(within(chainList).getAllByRole("button")).toHaveLength(2));
    const pairButtons = within(chainList).getAllByRole("button");
    expect(pairButtons).toHaveLength(2);
    fireEvent.click(pairButtons[1]!);
    await waitFor(() => expect(capture).toHaveBeenCalled());
    const nextSession = capture.mock.calls.at(-1)?.[0];
    expect(nextSession).toMatchObject({
      selectedProjectId: null,
      selectedChapterPairId: "pair-b",
      activeThemeChainId: "pair-b",
      activeThemeId: null,
      activeStepId: null,
    });
  });

  it("uses Project-first once when both default choices are initially null", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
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
      getPairDetail: vi.fn(async () => null),
    };

    render(
      <Workspace
        capability={capability}
        chapterPairCapability={chapterPairCapability}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => {
      expect(capture.mock.calls.at(-1)?.[0]).toMatchObject({
        selectedProjectId: "project-one",
        selectedChapterPairId: null,
        activeThemeChainId: "project-one",
      });
    });
    const callsAtSettledState = capture.mock.calls.length;
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).toHaveBeenCalledTimes(callsAtSettledState);
    expect(capture.mock.calls.at(-1)?.[0]).toMatchObject({
      selectedProjectId: "project-one",
      selectedChapterPairId: null,
    });
  });

  it("preserves an explicitly selected Project when a Pair is also available", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };
    render(
      <Workspace
        capability={capability}
        chapterPairCapability={{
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
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          selectedChapterPairId: null,
          activeThemeChainId: project.id,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => expect(capability.listProjects).toHaveBeenCalled());
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).not.toHaveBeenCalled();
  });

  it("preserves an explicitly selected Pair when a Project is also available", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => [project]),
          getPublishedRevision: vi.fn(async () => revision),
        }}
        chapterPairCapability={{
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
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: pair.id,
          activeThemeChainId: pair.id,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await within(await screen.findByRole("region", { name: "Theme Chain 列表" }))
      .findByRole("button");
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).not.toHaveBeenCalled();
  });

  it("selects the default Project when no Pair is available", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => [project]),
          getPublishedRevision: vi.fn(async () => revision),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => expect(capture.mock.calls.at(-1)?.[0]).toMatchObject({
      selectedProjectId: "project-one",
      selectedChapterPairId: null,
    }));
  });

  it("selects the default Pair when no Project is available", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => []),
          getPublishedRevision: vi.fn(async () => null),
        }}
        chapterPairCapability={{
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
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => expect(capture.mock.calls.at(-1)?.[0]).toMatchObject({
      selectedProjectId: null,
      selectedChapterPairId: "pair-a",
      activeThemeChainId: "pair-a",
    }));
  });

  it("clears old choices and applies Project-first after Formula changes", async () => {
    setDesktopMatchMedia();
    const secondFormula: ThemeFormula = {
      ...formula,
      id: "formula-two",
      expression: "N+447",
      title: "N plus 447",
      projectIds: ["project-two"],
    };
    const secondProject: ThemeChainProject = {
      ...project,
      id: "project-two",
      formulaId: secondFormula.id,
      title: "Second theme chain",
    };
    const secondPair: FormulaChapterPairEvaluation = {
      id: "pair-b",
      formulaId: secondFormula.id,
      left: { workCode: "CUVS", bookNumber: 2, chapterNumber: 1, absoluteChapterNumber: 51 },
      right: { workCode: "CUVS", bookNumber: 42, chapterNumber: 1, absoluteChapterNumber: 997 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-b",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula, secondFormula]),
          listProjects: vi.fn(async (formulaId: string) =>
            formulaId === secondFormula.id ? [secondProject] : [project]
          ),
          getPublishedRevision: vi.fn(async (projectId: string) =>
            projectId === secondProject.id
              ? { ...revision, id: "revision-two", projectId: secondProject.id }
              : revision
          ),
        }}
        chapterPairCapability={{
          listEvaluations: vi.fn(async (formulaId: string) =>
            formulaId === secondFormula.id ? [secondPair] : []
          ),
          getCoverageSummary: vi.fn(async () => ({
            registeredPairs: 1,
            evaluatedPairs: 1,
            effectivePairs: 1,
            partialPairs: 0,
            noLinkObservedPairs: 0,
            unexaminedPairs: 0,
            contestedPairs: 0,
          })),
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: project.id,
          selectedChapterPairId: null,
          activeThemeChainId: project.id,
          activeThemeId: "old-theme",
          activeStepId: "old-step",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    fireEvent.click(await screen.findByRole("radio", { name: "N+447" }));
    await waitFor(() => expect(capture.mock.calls
      .map((call) => call[0])
      .some((session) =>
        session.selectedFormulaId === "formula-two" &&
        session.selectedProjectId === "project-two" &&
        session.selectedChapterPairId === null
      )).toBe(true));
    const finalSession = capture.mock.calls
      .map((call) => call[0])
      .filter((session) =>
        session.selectedFormulaId === "formula-two"
      ).at(-1);
    expect(finalSession).toMatchObject({
      selectedFormulaId: "formula-two",
      selectedProjectId: "project-two",
      selectedChapterPairId: null,
      activeThemeChainId: "project-two",
      activeThemeId: null,
      activeStepId: null,
    });
  });

  it("repairs a stale active Theme Chain identity to the selected Project once", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => [project]),
          getPublishedRevision: vi.fn(async () => revision),
        }}
        chapterPairCapability={{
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
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: "project-one",
          selectedChapterPairId: null,
          activeThemeChainId: "old-pair",
          activeThemeId: "old-theme",
          activeStepId: "old-step",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => {
      expect(capture).toHaveBeenCalledTimes(1);
      expect(capture.mock.calls[0]?.[0]).toMatchObject({
        selectedProjectId: "project-one",
        selectedChapterPairId: null,
        activeThemeChainId: "project-one",
        activeThemeId: null,
        activeStepId: null,
      });
    });
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it("repairs a stale active Theme Chain identity to the selected Pair once", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => [project]),
          getPublishedRevision: vi.fn(async () => revision),
        }}
        chapterPairCapability={{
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
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: "pair-a",
          activeThemeChainId: "old-project",
          activeThemeId: "old-theme",
          activeStepId: "old-step",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => {
      expect(capture).toHaveBeenCalledTimes(1);
      expect(capture.mock.calls[0]?.[0]).toMatchObject({
        selectedProjectId: null,
        selectedChapterPairId: "pair-a",
        activeThemeChainId: "pair-a",
        activeThemeId: null,
        activeStepId: null,
      });
    });
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it("repairs a null active Theme Chain identity to the selected Project", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => [project]),
          getPublishedRevision: vi.fn(async () => revision),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: "project-one",
          selectedChapterPairId: null,
          activeThemeChainId: null,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => expect(capture).toHaveBeenCalledTimes(1));
    expect(capture.mock.calls[0]?.[0]).toMatchObject({
      selectedProjectId: "project-one",
      selectedChapterPairId: null,
      activeThemeChainId: "project-one",
    });
  });

  it("repairs a null active Theme Chain identity to the selected Pair", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => []),
          getPublishedRevision: vi.fn(async () => null),
        }}
        chapterPairCapability={{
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
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: "pair-a",
          activeThemeChainId: null,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => expect(capture).toHaveBeenCalledTimes(1));
    expect(capture.mock.calls[0]?.[0]).toMatchObject({
      selectedProjectId: null,
      selectedChapterPairId: "pair-a",
      activeThemeChainId: "pair-a",
    });
  });

  it("writes no session change when the selected Project identity is already consistent", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };
    render(
      <Workspace
        capability={capability}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: "project-one",
          selectedChapterPairId: null,
          activeThemeChainId: "project-one",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => expect(capability.listProjects).toHaveBeenCalled());
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).not.toHaveBeenCalled();
  });

  it("writes no session change when the selected Pair identity is already consistent", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    const pair: FormulaChapterPairEvaluation = {
      id: "pair-a",
      formulaId: formula.id,
      left: { workCode: "CUVS", bookNumber: 1, chapterNumber: 1, absoluteChapterNumber: 1 },
      right: { workCode: "CUVS", bookNumber: 41, chapterNumber: 1, absoluteChapterNumber: 958 },
      evaluationStatus: "effective",
      sourceThemeChainRevisionId: "revision-a",
      sourceThemeChainStatus: "STRONG_CANDIDATE",
      reviewProvenance: "Synthetic",
      sharedThemeCount: 1,
    };
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => []),
          getPublishedRevision: vi.fn(async () => null),
        }}
        chapterPairCapability={{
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
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: "pair-a",
          activeThemeChainId: "pair-a",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await within(await screen.findByRole("region", { name: "Theme Chain 列表" }))
      .findByRole("button");
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).not.toHaveBeenCalled();
  });

  it("clears a stale active Theme Chain when neither a Project nor a Pair is available", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => []),
          getPublishedRevision: vi.fn(async () => null),
        }}
        chapterPairCapability={{
          listEvaluations: vi.fn(async () => []),
          getCoverageSummary: vi.fn(async () => ({
            registeredPairs: 0,
            evaluatedPairs: 0,
            effectivePairs: 0,
            partialPairs: 0,
            noLinkObservedPairs: 0,
            unexaminedPairs: 0,
            contestedPairs: 0,
          })),
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: null,
          activeThemeChainId: "stale-chain",
          activeThemeId: "old-theme",
          activeStepId: "old-step",
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() => expect(capture).toHaveBeenCalledTimes(1));
    expect(capture.mock.calls[0]?.[0]).toMatchObject({
      selectedProjectId: null,
      selectedChapterPairId: null,
      activeThemeChainId: null,
      activeThemeId: null,
      activeStepId: null,
    });
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).toHaveBeenCalledTimes(1);
  });

  it("writes no session change when neither choice is available and active Theme Chain is null", async () => {
    setDesktopMatchMedia();
    const capture = vi.fn<(session: FormulaWorkspaceSession) => void>();
    render(
      <Workspace
        capability={{
          listFormulas: vi.fn(async () => [formula]),
          listProjects: vi.fn(async () => []),
          getPublishedRevision: vi.fn(async () => null),
        }}
        chapterPairCapability={{
          listEvaluations: vi.fn(async () => []),
          getCoverageSummary: vi.fn(async () => ({
            registeredPairs: 0,
            evaluatedPairs: 0,
            effectivePairs: 0,
            partialPairs: 0,
            noLinkObservedPairs: 0,
            unexaminedPairs: 0,
            contestedPairs: 0,
          })),
          getPairDetail: vi.fn(async () => null),
        }}
        initialSession={{
          ...createFormulaWorkspaceSession(),
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: null,
          activeThemeChainId: null,
        }}
        onSessionChangeCapture={capture}
      />,
    );

    await waitFor(() =>
      expect(screen.getAllByText("此公式尚无已发布的结构化研究项目。").length).toBeGreaterThan(0),
    );
    await new Promise<void>((resolve) => queueMicrotask(resolve));
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    expect(capture).not.toHaveBeenCalled();
  });
});
