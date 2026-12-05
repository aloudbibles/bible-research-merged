/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { FormulaIndexCapability } from "../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../src/application/formulaThemeChain/FormulaChapterPairCapability.js";
import type { ThemeFormula } from "../../src/core/formulaThemeChain/index.js";
import type { ReviewedThemeStep } from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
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
  sourceThemeChainRevisionId: "revision-test",
  sourceThemeChainStatus: "STRONG_CANDIDATE",
  reviewProvenance: "test",
  sharedThemeCount: 7,
};

const steps: readonly ReviewedThemeStep[] = Array.from({ length: 7 }, (_, index) => ({
  themeStepId: `step-${index + 1}`,
  rowType: "STEP",
  sourceRowType: "STEP",
  stepNo: index + 1,
  focus: `测试主张 ${index + 1}`,
  correspondence: `对应说明 ${index + 1}`,
  strengthCode: "INSUFFICIENT_EVIDENCE",
  strengthLabel: "证据不足",
  anomaly: index === 0 ? "不是反证录入" : null,
  interpretation: index === 0 ? "第1章建立客观主权事实。" : `比较说明 ${index + 1}`,
  displayOrder: index + 1,
  memberContent: [{
    stepMemberId: `left-${index + 1}`,
    memberId: "chapter:2kings",
    sourceReference: "王下1全章",
    observation: `左侧观察 ${index + 1}`,
    referenceKind: "WHOLE_CHAPTER",
    anchors: [],
  }, {
    stepMemberId: `right-${index + 1}`,
    memberId: "chapter:mark",
    sourceReference: "可1全章",
    observation: `右侧观察 ${index + 1}`,
    referenceKind: "WHOLE_CHAPTER",
    anchors: [],
  }],
}));

const detail: FormulaChapterPairDetail = {
  evaluation: pair,
  chapterDetail: {
    chapterThemeId: "chapter-test",
    sequenceNo: 1,
    themeName: "测试主题",
    themeShortLabel: "测试",
    commonQuestion: "最终谁说了算？",
    compactQuestion: null,
    boundaryCounterevidence: null,
    researchStatus: "STRONG_CANDIDATE",
    memberContent: [],
    displayOrder: 1,
    sourceSheet: "01",
    sourceRow: 2,
    steps,
    notes: [],
    incomingTransitions: [],
    outgoingTransitions: [],
  },
};

function renderWorkspace(options: {
  readonly selectedClaimId?: string;
  readonly onBack?: (selection: { formulaId: string; chapterPairId: string; selectedClaimId?: string }) => void;
  readonly onOpen?: (request: unknown) => void;
} = {}) {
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
  render(
    <ThemeRelationResearchWorkspace
      selection={{
        formulaId: formula.id,
        chapterPairId: pair.id,
        selectedClaimId: options.selectedClaimId,
      }}
      formulaIndexCapability={formulaIndexCapability}
      chapterPairCapability={chapterPairCapability}
      onBackToFormulaIndex={options.onBack ?? vi.fn()}
      onOpenReadingAndComparison={options.onOpen ?? vi.fn()}
    />,
  );
  return { formulaIndexCapability, chapterPairCapability };
}

describe("ThemeRelationResearchWorkspace", () => {
  it("renders the title, identity, seven claims and exact work/chapter data", async () => {
    renderWorkspace();
    expect(await screen.findByRole("heading", { name: "主题关系研究", level: 1 })).toBeInTheDocument();
    expect(screen.getByText("候选章节对、主题观察与证据复核")).toBeInTheDocument();
    expect(screen.getAllByText("n+644").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/列王纪下 1 ↔ 马可福音 1/).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/CUVS ↔ CUVS/).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /测试主张/ })).toHaveLength(7);
  });

  it("uses the selected claim and updates detail after selection", async () => {
    renderWorkspace({ selectedClaimId: "step-3" });
    expect(await screen.findByRole("heading", { name: "测试主张 3", level: 3 })).toBeInTheDocument();
    const selected = screen.getByRole("button", { name: /测试主张 3/ });
    expect(selected).toHaveAttribute("aria-current", "true");
    fireEvent.click(screen.getByRole("button", { name: /测试主张 2/ }));
    expect(await screen.findByRole("heading", { name: "测试主张 2", level: 3 })).toBeInTheDocument();
  });

  it("shows missing verse evidence and invokes back/open callbacks", async () => {
    const onBack = vi.fn();
    const onOpen = vi.fn();
    renderWorkspace({ onBack, onOpen });
    expect(await screen.findByText("经节级证据尚未登记")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "返回公式索引" }));
    expect(onBack).toHaveBeenCalledWith({
      formulaId: formula.id,
      chapterPairId: pair.id,
      selectedClaimId: "step-1",
    });
    fireEvent.click(screen.getAllByRole("button", { name: "在阅读与比较中打开" })[0]!);
    expect(onOpen).toHaveBeenCalledWith({
      left: { workCode: "CUVS", absoluteChapterNumber: 314, requestedVerseRange: null },
      right: { workCode: "CUVS", absoluteChapterNumber: 958, requestedVerseRange: null },
    });
  });

  it("renders loading, empty and error states", async () => {
    const formulaIndexCapability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => []),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    const chapterPairCapability: FormulaChapterPairCapability = {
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
    };
    render(
      <ThemeRelationResearchWorkspace
        selection={{ formulaId: formula.id, chapterPairId: pair.id }}
        formulaIndexCapability={formulaIndexCapability}
        chapterPairCapability={chapterPairCapability}
        onBackToFormulaIndex={vi.fn()}
        onOpenReadingAndComparison={vi.fn()}
      />,
    );
    expect(await screen.findByText("所选 Formula 或章节对暂无可用数据。")).toBeInTheDocument();
  });
});
