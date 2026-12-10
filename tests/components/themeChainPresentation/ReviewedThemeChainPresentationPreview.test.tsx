// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReviewedThemeChainReader } from "../../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeChainOverview,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { ReviewedThemeChainPresentationPreview } from "../../../src/features/reviewedThemeChain/ReviewedThemeChainPresentationPreview.js";

const revision = {
  revisionId: "revision:preview",
  revisionNumber: 1,
  publicationStatus: "PUBLISHED" as const,
  sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
  sourceFileName: "reviewed.xlsx",
  sourceFileHash: "a".repeat(64),
  sourceProvider: "Reviewed",
  importerVersion: "1",
  contentHash: "b".repeat(64),
  parentRevisionId: null,
  supersedesRevisionId: null,
};

function makeOverview(datasetId = "dataset:preview"): ReviewedThemeChainOverview {
  const chapter: ReviewedChapterThemeSummary = {
    chapterThemeId: `chapter:${datasetId}`,
    sequenceNo: 1,
    themeName: `Theme ${datasetId}`,
    themeShortLabel: "Preview theme",
    commonQuestion: "Question",
    compactQuestion: null,
    boundaryCounterevidence: null,
    researchStatus: "CANDIDATE",
    researchConfidence: "UNCLASSIFIED",
    memberContent: [{
      memberId: "member:preview",
      chapterMemberId: "chapter-member:preview",
      chapterNumber: 1,
      summary: "Reviewed summary",
      actionChain: null,
    }],
  };
  return {
    dataset: {
      datasetId,
      datasetCode: "PREVIEW",
      title: "Reviewed Preview",
      currentRevision: revision,
    },
    members: [{
      memberId: "member:preview",
      memberKey: "PREVIEW",
      workCode: "KJV",
      bookCode: "GEN",
      bookLabel: "Genesis",
      startChapter: 1,
      endChapter: 1,
      canonicalOrder: 1,
    }],
    chapters: [chapter],
    transitions: [],
  };
}

function makeDetail(overview: ReviewedThemeChainOverview): ReviewedChapterThemeDetail {
  const summary = overview.chapters[0]!;
  return {
    ...summary,
    displayOrder: 1,
    sourceSheet: "Preview",
    sourceRow: 1,
    steps: [{
      themeStepId: `step:${overview.dataset.datasetId}`,
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: 1,
      focus: "Reviewed Step",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      evidenceStrength: "UNCLASSIFIED",
      supportAssessment: "UNCLASSIFIED",
      anomaly: null,
      interpretation: null,
      displayOrder: 1,
      memberContent: [],
    }],
    notes: [],
    incomingTransitions: [],
    outgoingTransitions: [],
  };
}

function createReader(
  loadChapter: ReviewedThemeChainReader["loadChapter"] = async (datasetId) =>
    makeDetail(makeOverview(datasetId)),
  listNotes: ReviewedThemeChainReader["listNotes"] = async () => [],
): ReviewedThemeChainReader {
  return {
    listDatasets: async () => [],
    loadOverview: async () => null,
    loadChapter: vi.fn(loadChapter),
    listNotes: vi.fn(listNotes),
  };
}

afterEach(cleanup);

describe("ReviewedThemeChainPresentationPreview", () => {
  it("maps initialization Loading, Empty, Unavailable and Error states without retry outside Error", () => {
    const { rerender } = render(
      <ReviewedThemeChainPresentationPreview
        reader={createReader()}
        overview={null}
        initialization="loading"
      />,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-state", "loading");
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();

    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={createReader()}
        overview={null}
        initialization="empty"
      />,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-state", "empty");

    rerender(
      <ReviewedThemeChainPresentationPreview
        overview={null}
        initialization="unavailable"
      />,
    );
    expect(screen.getByRole("status")).toHaveAttribute("data-state", "unavailable");

    const onRetryInitialization = vi.fn();
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={createReader()}
        overview={null}
        initialization="error"
        initializationError="Overview load failed."
        onRetryInitialization={onRetryInitialization}
      />,
    );
    expect(screen.getByRole("alert")).toHaveAttribute("data-state", "error");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(onRetryInitialization).toHaveBeenCalledOnce();
  });

  it("presents the authoritative Reviewed overview and keeps navigation and Step selection local", async () => {
    const overview = makeOverview();
    const reader = createReader();
    render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={overview}
        initialization="ready"
      />,
    );

    const navigation = await screen.findByRole("button", {
      name: /1\. Theme dataset:preview/,
    });
    expect(reader.loadChapter).toHaveBeenCalledExactlyOnceWith("dataset:preview", 1);
    expect(reader.listNotes).toHaveBeenCalledExactlyOnceWith("dataset:preview");
    fireEvent.click(navigation);

    const step = screen.getByRole("button", { name: /Step 1\. Reviewed Step/ });
    fireEvent.click(step);
    expect(step).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("heading", { name: "Step 1. Reviewed Step" })).toBeVisible();
  });

  it("retries presentation errors and does not let an older request replace a newer overview", async () => {
    const first = makeOverview("dataset:first");
    const second = makeOverview("dataset:second");
    const pending = new Map<string, (detail: ReviewedChapterThemeDetail) => void>();
    const reader = createReader((datasetId) => new Promise((resolve) => {
      pending.set(datasetId, resolve);
    }));
    const { rerender } = render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={first}
        initialization="ready"
      />,
    );
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={second}
        initialization="ready"
      />,
    );

    pending.get("dataset:second")?.(makeDetail(second));
    expect(await screen.findByRole("button", { name: /Theme dataset:second/ })).toBeVisible();
    pending.get("dataset:first")?.(makeDetail(first));
    await Promise.resolve();
    expect(screen.getByRole("button", { name: /Theme dataset:second/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Theme dataset:first/ })).not.toBeInTheDocument();

    const failingReader = createReader(
      async () => makeDetail(first),
      vi.fn()
        .mockRejectedValueOnce(new Error("Notes read failed."))
        .mockResolvedValueOnce([]),
    );
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={failingReader}
        overview={first}
        initialization="ready"
      />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent("Notes read failed.");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("button", { name: /Theme dataset:first/ })).toBeVisible();
  });

  it("maps a missing chapter detail to Unavailable", async () => {
    render(
      <ReviewedThemeChainPresentationPreview
        reader={createReader(async () => null)}
        overview={makeOverview()}
        initialization="ready"
      />,
    );
    expect(await screen.findByRole("status")).toHaveAttribute("data-state", "unavailable");
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });
});
