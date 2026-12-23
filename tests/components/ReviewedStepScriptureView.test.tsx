// @vitest-environment jsdom
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { BibleRepository } from "../../src/core/repository/BibleRepository.js";
import type {
  ReviewedThemeAnchor,
  ReviewedThemeChainOverview,
  ReviewedThemeMember,
  ReviewedThemeStep,
  ReviewedThemeStepMemberContent,
} from "../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import type { BibleWork } from "../../src/core/scripture/BibleWork.js";
import type { Chapter } from "../../src/core/scripture/Chapter.js";
import type { Verse } from "../../src/core/scripture/Verse.js";
import { ReviewedStepScriptureView } from "../../src/features/formulaThemeChain/ReviewedStepScriptureView.js";

afterEach(cleanup);

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function member(
  memberId: string,
  bookCode: string,
  workCode: string | null,
  canonicalOrder: number,
): ReviewedThemeMember {
  return {
    memberId,
    memberKey: memberId,
    workCode,
    bookCode,
    bookLabel: memberId,
    startChapter: 1,
    endChapter: 1,
    canonicalOrder,
  };
}

function overview(members: readonly ReviewedThemeMember[]): ReviewedThemeChainOverview {
  return {
    dataset: {
      datasetId: "dataset",
      datasetCode: "TEST",
      title: "Test",
      currentRevision: {
        revisionId: "revision",
        revisionNumber: 1,
        publicationStatus: "PUBLISHED",
        sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
        sourceFileName: "test",
        sourceFileHash: "0".repeat(64),
        sourceProvider: "test",
        importerVersion: "test",
        contentHash: "1".repeat(64),
        parentRevisionId: null,
        supersedesRevisionId: null,
      },
    },
    members,
    chapters: [],
    transitions: [],
  };
}

function anchor(
  anchorId: string,
  bookCode: string,
  chapter: number,
  workCode: string | null = "CUVS",
  sourceReference: string = `${bookCode} ${chapter}`,
): ReviewedThemeAnchor {
  return {
    anchorId,
    anchorOrder: 1,
    workCode,
    bookCode,
    startChapter: chapter,
    startVerse: null,
    endChapter: chapter,
    endVerse: null,
    sourceReference,
  };
}

function memberContent(
  memberId: string,
  anchors: readonly ReviewedThemeAnchor[],
  referenceKind: ReviewedThemeStepMemberContent["referenceKind"] = "WHOLE_CHAPTER",
): ReviewedThemeStepMemberContent {
  return {
    stepMemberId: `${memberId}-step-member`,
    memberId,
    sourceReference: anchors[0]?.sourceReference ?? null,
    observation: null,
    referenceKind,
    anchors,
  };
}

function step(
  themeStepId: string,
  memberContent: readonly ReviewedThemeStepMemberContent[],
): ReviewedThemeStep {
  return {
    themeStepId,
    rowType: "STEP",
    sourceRowType: "STEP",
    stepNo: 1,
    focus: themeStepId,
    correspondence: null,
    strengthCode: null,
    strengthLabel: null,
    evidenceStrength: "UNCLASSIFIED",
    supportAssessment: "UNCLASSIFIED",
    anomaly: null,
    interpretation: null,
    displayOrder: 1,
    memberContent,
  };
}

function work(code: string): BibleWork {
  return {
    code,
    name: code,
    version: "test",
    locale: "en",
    charset: "utf-8",
    bookCount: 66,
    chapterCount: 1189,
    sectionCount: 0,
    verseCount: 0,
    compatibility: "66/1189",
  };
}

function chapter(workCode: string, absoluteChapterNumber: number): Chapter {
  return {
    workCode,
    bookNumber: 1,
    chapterNumber: absoluteChapterNumber,
    absoluteChapterNumber,
    reference: {
      workCode,
      bookNumber: 1,
      osisId: "Gen",
      chapterNumber: absoluteChapterNumber,
    },
    sectionCount: 0,
    verseCount: 1,
  };
}

function verse(workCode: string, chapterNumber: number, text: string): Verse {
  return {
    workCode,
    bookNumber: 1,
    chapterNumber,
    verseNumber: 1,
    reference: {
      workCode,
      bookNumber: 1,
      osisId: "Gen",
      chapterNumber,
      verseNumber: 1,
    },
    text,
  };
}

function repository(overrides: {
  readonly getWork?: (workCode: string) => Promise<BibleWork | null>;
  readonly getChapter?: (workCode: string, absoluteChapterNumber: number) => Promise<Chapter | null>;
  readonly getVerses?: (workCode: string, bookNumber: number, chapterNumber: number) => Promise<readonly Verse[]>;
} = {}): BibleRepository {
  return {
    getWork: vi.fn(overrides.getWork ?? (async (workCode) => work(workCode))),
    getChapterByAbsoluteNumber: vi.fn(
      overrides.getChapter ?? (async (workCode, absoluteChapterNumber) => chapter(workCode, absoluteChapterNumber)),
    ),
    getVerses: vi.fn(
      overrides.getVerses ?? (async (workCode, _bookNumber, chapterNumber) =>
        [verse(workCode, chapterNumber, `${workCode} verse ${chapterNumber}`)]),
    ),
  } as unknown as BibleRepository;
}

describe("ReviewedStepScriptureView", () => {
  it("preserves an unmapped member state when another member's asynchronous read completes", async () => {
    const workRead = deferred<null>();
    const repository = {
      getWork: vi.fn(() => workRead.promise),
    } as unknown as BibleRepository;
    const overview: ReviewedThemeChainOverview = {
      dataset: {
        datasetId: "dataset",
        datasetCode: "TEST",
        title: "Test",
        currentRevision: {
          revisionId: "revision",
          revisionNumber: 1,
          publicationStatus: "PUBLISHED",
          sourceLockStatus: "FROZEN_FOR_DEVELOPMENT",
          sourceFileName: "test",
          sourceFileHash: "0".repeat(64),
          sourceProvider: "test",
          importerVersion: "test",
          contentHash: "1".repeat(64),
          parentRevisionId: null,
          supersedesRevisionId: null,
        },
      },
      members: [
        member("unmapped", "2Kgs", null, 1),
        member("mapped", "Mark", "CUVS", 2),
      ],
      chapters: [],
      transitions: [],
    };
    const step: ReviewedThemeStep = {
      themeStepId: "step",
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: 1,
      focus: "Test",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      evidenceStrength: "UNCLASSIFIED",
      supportAssessment: "UNCLASSIFIED",
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [
        {
          stepMemberId: "unmapped-step-member",
          memberId: "unmapped",
          sourceReference: "2Kgs 1:1",
          observation: null,
          referenceKind: "VERSE",
          anchors: [{
            anchorId: "unmapped-anchor",
            anchorOrder: 1,
            workCode: null,
            bookCode: "2Kgs",
            startChapter: 1,
            startVerse: 1,
            endChapter: 1,
            endVerse: 1,
            sourceReference: "2Kgs 1:1",
          }],
        },
        {
          stepMemberId: "mapped-step-member",
          memberId: "mapped",
          sourceReference: "Mark 2:1",
          observation: null,
          referenceKind: "VERSE",
          anchors: [{
            anchorId: "mapped-anchor",
            anchorOrder: 1,
            workCode: "CUVS",
            bookCode: "Mark",
            startChapter: 2,
            startVerse: 1,
            endChapter: 2,
            endVerse: 1,
            sourceReference: "Mark 2:1",
          }],
        },
      ],
    };

    const { container } = render(
      <ReviewedStepScriptureView step={step} overview={overview} repository={repository} />,
    );

    expect(await screen.findByText("锚点和正式成员均未登记 WorkCode。")).toBeInTheDocument();
    expect(screen.getByText("正在读取锚点经文…")).toBeInTheDocument();
    workRead.resolve(null);

    await screen.findByText("指定译本不可用。");
    await waitFor(() => {
      expect(container.querySelectorAll(".reviewed-step-scripture-anchor")).toHaveLength(2);
      expect(screen.getByText("锚点和正式成员均未登记 WorkCode。")).toBeInTheDocument();
    });
  });

  it("keeps a mapped result before an unmapped member in DOM order", async () => {
    const members = [
      member("mapped", "Mark", "CUVS", 1),
      member("unmapped", "2Kgs", null, 2),
    ];
    const currentStep = step("mapped-first", [
      memberContent("mapped", [anchor("mapped-anchor", "Mark", 2)]),
      memberContent("unmapped", [anchor("unmapped-anchor", "2Kgs", 1, null)]),
    ]);
    const { container } = render(
      <ReviewedStepScriptureView
        step={currentStep}
        overview={overview(members)}
        repository={repository()}
      />,
    );

    await screen.findByText("CUVS verse 959");

    const items = container.querySelectorAll(".reviewed-step-scripture-anchor");
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent("CUVS verse 959");
    expect(items[1]).toHaveTextContent("锚点和正式成员均未登记 WorkCode。");
  });

  it("keeps two MULTI_RANGE requests followed by an unmapped member", async () => {
    const members = [
      member("ranges", "Mark", "CUVS", 1),
      member("unmapped", "2Kgs", null, 2),
    ];
    const currentStep = step("multi-range", [
      memberContent("ranges", [
        anchor("range-1", "Mark", 2, "CUVS", "范围1"),
        { ...anchor("range-2", "Mark", 3, "CUVS", "范围2"), anchorOrder: 2 },
      ], "MULTI_RANGE"),
      memberContent("unmapped", [anchor("unmapped-anchor", "2Kgs", 1, null)]),
    ]);
    const { container } = render(
      <ReviewedStepScriptureView
        step={currentStep}
        overview={overview(members)}
        repository={repository()}
      />,
    );

    await screen.findByText("CUVS verse 960");

    const items = container.querySelectorAll(".reviewed-step-scripture-anchor");
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveTextContent("Mark 第2章");
    expect(items[0]).toHaveTextContent("CUVS verse 959");
    expect(items[1]).toHaveTextContent("Mark 第3章");
    expect(items[1]).toHaveTextContent("CUVS verse 960");
    expect(items[2]).toHaveTextContent("锚点和正式成员均未登记 WorkCode。");
  });

  it("preserves a successful request alongside a later request failure", async () => {
    const members = [member("ranges", "Mark", "CUVS", 1)];
    const currentStep = step("partial-failure", [
      memberContent("ranges", [
        anchor("range-1", "Mark", 2),
        { ...anchor("range-2", "Mark", 3), anchorOrder: 2 },
      ], "MULTI_RANGE"),
    ]);
    const passageRepository = repository({
      getChapter: async (workCode, absoluteChapterNumber) => {
        if (absoluteChapterNumber === 960) throw new Error("second request failed");
        return chapter(workCode, absoluteChapterNumber);
      },
    });

    render(
      <ReviewedStepScriptureView
        step={currentStep}
        overview={overview(members)}
        repository={passageRepository}
      />,
    );

    expect(await screen.findByText("CUVS verse 959")).toBeInTheDocument();
    expect(await screen.findByRole("alert")).toHaveTextContent("经文读取失败：second request failed");
  });

  it("ignores an older Step read that finishes after the newly rendered Step", async () => {
    const oldWork = deferred<BibleWork | null>();
    const passageRepository = repository({
      getWork: async (workCode) => workCode === "OLD" ? oldWork.promise : work(workCode),
    });
    const oldStep = step("step-a", [
      memberContent("member", [anchor("old-anchor", "Mark", 2, "OLD")]),
    ]);
    const newStep = step("step-b", [
      memberContent("member", [anchor("new-anchor", "Mark", 3, "NEW")]),
    ]);
    const oldOverview = overview([member("member", "Mark", "OLD", 1)]);
    const newOverview = overview([member("member", "Mark", "NEW", 1)]);
    const rendered = render(
      <ReviewedStepScriptureView
        step={oldStep}
        overview={oldOverview}
        repository={passageRepository}
      />,
    );

    await waitFor(() => expect(passageRepository.getWork).toHaveBeenCalledWith("OLD"));
    rendered.rerender(
      <ReviewedStepScriptureView
        step={newStep}
        overview={newOverview}
        repository={passageRepository}
      />,
    );
    expect(await screen.findByText("NEW verse 960")).toBeInTheDocument();

    await act(async () => {
      oldWork.resolve(work("OLD"));
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(screen.getByText("NEW verse 960")).toBeInTheDocument();
    expect(screen.queryByText("OLD verse 959")).not.toBeInTheDocument();
    expect(rendered.container.querySelectorAll(".reviewed-step-scripture-anchor")).toHaveLength(1);
  });

  it("reports when no read-only Scripture Repository is available", async () => {
    render(
      <ReviewedStepScriptureView
        step={step("no-repository", [])}
        overview={overview([])}
      />,
    );

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "当前运行环境没有只读经文 Repository 能力。",
    );
  });
});
