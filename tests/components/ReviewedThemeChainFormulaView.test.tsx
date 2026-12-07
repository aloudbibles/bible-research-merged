// @vitest-environment jsdom
import { render, screen, fireEvent, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { describe, expect, it, vi } from "vitest";
import { ReviewedThemeChainFormulaView } from "../../src/features/formulaThemeChain/ReviewedThemeChainFormulaView.js";
import type { ReviewedThemeChainReader } from "../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type { ReviewedChapterThemeSummary } from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

describe("ReviewedThemeChainFormulaView", () => {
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
      .toHaveAccessibleDescription("尚不支持从 Reviewed Step 引用锚点跳转。");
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
