/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReviewedThemeChainPanel } from "../../../src/features/reviewedThemeChain/ReviewedThemeChainPanel.js";
import type { ReviewedThemeChainReader } from "../../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeChainOverview,
  ReviewedThemeMember,
  ReviewedThemeStep,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";

const members: readonly ReviewedThemeMember[] = [
  {
    memberId: "mark", memberKey: "MARK", workCode: "KJV", bookCode: "MRK",
    bookLabel: "马可福音", startChapter: 1, endChapter: 16, canonicalOrder: 1,
  },
  {
    memberId: "kings", memberKey: "SECOND_KINGS", workCode: null, bookCode: "2KI",
    bookLabel: "列王纪下", startChapter: 1, endChapter: 25, canonicalOrder: 2,
  },
];

const chapters: readonly ReviewedChapterThemeSummary[] = Array.from({ length: 16 }, (_, index) => {
  const sequenceNo = index + 1;
  return {
    chapterThemeId: `chapter-${sequenceNo}`,
    sequenceNo,
    themeName: `主题 ${sequenceNo}`,
    themeShortLabel: `短题 ${sequenceNo}`,
    commonQuestion: `共同问题 ${sequenceNo}`,
    compactQuestion: sequenceNo === 8 ? "紧凑问题八" : null,
    boundaryCounterevidence: sequenceNo === 8 ? "第八章边界反证" : null,
    researchStatus: sequenceNo % 5 === 0
      ? "FROZEN"
      : sequenceNo % 3 === 0
        ? "FROZEN_CANDIDATE"
        : "STRONG_CANDIDATE",
    memberContent: [
      { memberId: "mark", chapterMemberId: "mark-content", chapterNumber: sequenceNo, summary: `马可摘要${sequenceNo}`, actionChain: `马可动作${sequenceNo}` },
      { memberId: "kings", chapterMemberId: "kings-content", chapterNumber: sequenceNo, summary: `列王摘要${sequenceNo}`, actionChain: `列王动作${sequenceNo}` },
    ],
  };
});

const overview: ReviewedThemeChainOverview = {
  dataset: {
    datasetId: "dataset-1",
    datasetCode: "MARK-2KINGS",
    title: "马可与列王纪下主题链",
    currentRevision: {
      revisionId: "revision:mark-2kings-1-16:3",
      revisionNumber: 3,
      publicationStatus: "PUBLISHED",
      sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
      sourceFileName: "source.xlsx",
      sourceFileHash: "a".repeat(64),
      sourceProvider: "AloudBibles",
      importerVersion: "1",
      contentHash: "b".repeat(64),
      parentRevisionId: null,
      supersedesRevisionId: null,
    },
  },
  members,
  chapters,
  transitions: [],
};

function makeDetail(sequenceNo: number): ReviewedChapterThemeDetail {
  const summary = chapters[sequenceNo - 1];
  const steps: readonly ReviewedThemeStep[] = [
    {
      themeStepId: "step-1", rowType: "COUNTEREVIDENCE", sourceRowType: "COUNTEREVIDENCE",
      stepNo: 1, focus: "反证焦点", correspondence: "共享对应",
      strengthCode: "PARTIAL_SUPPORT", strengthLabel: "部分支持",
      anomaly: "异常说明", interpretation: "解释说明", displayOrder: 2,
      memberContent: [
        { stepMemberId: "sm-mark", memberId: "mark", sourceReference: "Mark 1:1", observation: "马可观察", referenceKind: "VERSE", anchors: [] },
        { stepMemberId: "sm-kings", memberId: "kings", sourceReference: "2 Kings 1:1", observation: "列王观察", referenceKind: "VERSE_RANGE", anchors: [] },
      ],
    },
    {
      themeStepId: "step-2", rowType: "LIMITATION", sourceRowType: "LIMITATION",
      stepNo: null, focus: "限制焦点", correspondence: null,
      strengthCode: "INSUFFICIENT_EVIDENCE", strengthLabel: "证据不足",
      anomaly: null, interpretation: null, displayOrder: 5,
      memberContent: [
        { stepMemberId: "sm-mark-narrative", memberId: "mark", sourceReference: "叙事范围", observation: "叙事观察", referenceKind: "NARRATIVE_SCOPE", anchors: [] },
        { stepMemberId: "sm-kings-multi", memberId: "kings", sourceReference: "2 Kings 1:1; 2:3", observation: "多范围观察", referenceKind: "MULTI_RANGE", anchors: [] },
      ],
    },
  ];
  return {
    ...summary,
    displayOrder: sequenceNo,
    sourceSheet: "sheet",
    sourceRow: sequenceNo + 1,
    steps,
    notes: [{
      noteId: `note-${sequenceNo}`,
      chapterThemeId: `chapter-${sequenceNo}`,
      noteType: "LIMITATION",
      title: `第${sequenceNo}章备注`,
      content: `第${sequenceNo}章研究限制说明`,
      displayOrder: 1,
    }],
    incomingTransitions: sequenceNo === 1 ? [] : [{
      transitionId: `incoming-${sequenceNo}`, fromChapterThemeId: `chapter-${sequenceNo - 1}`,
      toChapterThemeId: `chapter-${sequenceNo}`, fromSequenceNo: sequenceNo - 1,
      toSequenceNo: sequenceNo, transitionLabel: "进入", explanation: null, strengthLabel: null,
    }],
    outgoingTransitions: sequenceNo === 16 ? [] : [{
      transitionId: `outgoing-${sequenceNo}`, fromChapterThemeId: `chapter-${sequenceNo}`,
      toChapterThemeId: `chapter-${sequenceNo + 1}`, fromSequenceNo: sequenceNo,
      toSequenceNo: sequenceNo + 1, transitionLabel: "推进", explanation: null, strengthLabel: null,
    }],
  };
}

function createReader(options?: { fail?: boolean }): ReviewedThemeChainReader {
  const reader = {
    listDatasets: vi.fn(async () => options?.fail ? Promise.reject(new Error("asset error")) : [overview.dataset]),
    loadOverview: vi.fn(async () => overview),
    loadChapter: vi.fn(async (_datasetId: string, sequenceNo: number) => makeDetail(sequenceNo)),
    listNotes: vi.fn(async () => []),
  };
  return reader;
}

afterEach(cleanup);

describe("ReviewedThemeChainPanel", () => {
  it("loads on open, renders 16 chapters, and supports status filters", async () => {
    const onClose = vi.fn();
    render(<ReviewedThemeChainPanel reader={createReader()} onClose={onClose} />);

    const cards = await screen.findAllByRole("button", { name: /短题/ });
    expect(cards).toHaveLength(16);
    expect(screen.getAllByText(/Revision 3 · PUBLISHED · revision:mark-2kings-1-16:3/)).toHaveLength(1);
    expect(screen.getAllByText("资料提供：AloudBibles")).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: /短题/ }).map((card) =>
      card.querySelector(".theme-chain-sequence")?.textContent,
    )).toEqual(Array.from({ length: 16 }, (_, index) => String(index + 1)));

    fireEvent.change(screen.getByLabelText("研究状态筛选"), { target: { value: "FROZEN" } });
    expect(screen.getAllByRole("button", { name: /短题/ })).toHaveLength(3);
    fireEvent.click(screen.getByRole("button", { name: "清除筛选" }));
    expect(screen.getAllByRole("button", { name: /短题/ })).toHaveLength(16);
  });

  it("shows chapter details, transitions, and performs presentation-only Swap", async () => {
    const reader = createReader();
    const onClose = vi.fn();
    render(<ReviewedThemeChainPanel reader={reader} onClose={onClose} />);

    await screen.findByRole("heading", { name: "主题 1" });
    fireEvent.click(screen.getByRole("button", { name: /短题 8/ }));
    expect(await screen.findByRole("heading", { name: "主题 8" })).toBeInTheDocument();
    expect(screen.getByText("紧凑问题八")).toBeInTheDocument();
    expect(screen.getByText("马可摘要8")).toBeInTheDocument();
    expect(screen.getByText("列王摘要8")).toBeInTheDocument();
    expect(screen.getByText(/第八章边界反证/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "交换主题链两侧" }));
    expect(screen.getByText("列王摘要8")).toBeInTheDocument();
    expect(screen.getByText("马可摘要8")).toBeInTheDocument();

    fireEvent.click(screen.getByText("查看详细研究步骤（2）"));
    expect(screen.getAllByText("叙事范围").length).toBeGreaterThan(0);
    expect(screen.getByText("2 Kings 1:1; 2:3")).toBeInTheDocument();
    expect(screen.getByText("第8章备注")).toBeInTheDocument();
    expect(screen.getByText("第8章研究限制说明")).toBeInTheDocument();
  });

  it("supports chapters 1 and 16 boundaries and Escape close", async () => {
    const onClose = vi.fn();
    render(<ReviewedThemeChainPanel reader={createReader()} onClose={onClose} />);

    await screen.findByRole("heading", { name: "主题 1" });
    expect(screen.getByText("第1章无 incoming transition。")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /短题 16/ }));
    expect(await screen.findByRole("heading", { name: "主题 16" })).toBeInTheDocument();
    expect(screen.getByText("第16章无 outgoing transition。")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("distinguishes load error and exposes retry", async () => {
    const reader = createReader({ fail: true });
    render(<ReviewedThemeChainPanel reader={reader} onClose={vi.fn()} />);
    expect(await screen.findByText("主题链数据无法加载。")).toBeInTheDocument();
    expect(screen.queryByText("没有主题链数据。")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "重试" })).toBeInTheDocument();
  });
});
