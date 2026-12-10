// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { Profiler } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReviewedThemeChainReader } from "../../../src/application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type {
  ReviewedChapterThemeDetail,
  ReviewedChapterThemeSummary,
  ReviewedThemeChainOverview,
  ReviewedThemeAnchor,
} from "../../../src/core/reviewedThemeChain/ReviewedThemeChainTypes.js";
import { ReviewedThemeChainPresentationPreview } from "../../../src/features/reviewedThemeChain/ReviewedThemeChainPresentationPreview.js";

const sharedViewSelections = vi.hoisted(() => ({
  calls: [] as Array<{
    readonly stateKind: string;
    readonly selectedNavigationItemId: string | null;
    readonly selectedStepId: string | null;
  }>,
}));

vi.mock("../../../src/features/themeChainPresentation/SharedThemeChainResearchView.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import(
    "../../../src/features/themeChainPresentation/SharedThemeChainResearchView.js"
  )>();
  const React = await import("react");
  return {
    ...actual,
    SharedThemeChainResearchView: (props: Parameters<typeof actual.SharedThemeChainResearchView>[0]) => {
      sharedViewSelections.calls.push({
        stateKind: props.state.kind,
        selectedNavigationItemId: props.selectedNavigationItemId,
        selectedStepId: props.selectedStepId,
      });
      return React.createElement(actual.SharedThemeChainResearchView, props);
    },
  };
});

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

function makeOverview(
  datasetId = "dataset:preview",
  revisionId = revision.revisionId,
  chapterSequences: readonly number[] = [1],
): ReviewedThemeChainOverview {
  const chapters: ReviewedChapterThemeSummary[] = chapterSequences.map((sequenceNo) => ({
    chapterThemeId: sequenceNo === 1
      ? `chapter:${datasetId}`
      : `chapter:${datasetId}:${sequenceNo}`,
    sequenceNo,
    themeName: `Theme ${datasetId}${sequenceNo === 1 ? "" : ` ${sequenceNo}`}`,
    themeShortLabel: "Preview theme",
    commonQuestion: "Question",
    compactQuestion: null,
    boundaryCounterevidence: null,
    researchStatus: "CANDIDATE",
    researchConfidence: "UNCLASSIFIED",
    memberContent: [{
      memberId: "member:preview",
      chapterMemberId: `chapter-member:preview:${sequenceNo}`,
      chapterNumber: sequenceNo,
      summary: "Reviewed summary",
      actionChain: null,
    }],
  }));
  return {
    dataset: {
      datasetId,
      datasetCode: "PREVIEW",
      title: "Reviewed Preview",
      currentRevision: { ...revision, revisionId },
    },
    members: [{
      memberId: "member:preview",
      memberKey: "PREVIEW",
      workCode: "KJV",
      bookCode: "Genesis",
      bookLabel: "Genesis",
      startChapter: 1,
      endChapter: Math.max(...chapterSequences),
      canonicalOrder: 1,
    }],
    chapters,
    transitions: [],
  };
}

function makeDetail(
  overview: ReviewedThemeChainOverview,
  sequenceNo = 1,
  stepIds?: readonly string[],
): ReviewedChapterThemeDetail {
  const summary = overview.chapters.find((chapter) => chapter.sequenceNo === sequenceNo);
  if (!summary) throw new Error(`Missing test chapter ${sequenceNo}.`);
  const identities = stepIds ?? [
    `step:${overview.dataset.datasetId}${sequenceNo === 1 ? "" : `:${sequenceNo}`}`,
  ];
  return {
    ...summary,
    displayOrder: 1,
    sourceSheet: "Preview",
    sourceRow: 1,
    steps: identities.map((themeStepId, index) => ({
      themeStepId,
      rowType: "STEP",
      sourceRowType: "STEP",
      stepNo: index + 1,
      focus: "Reviewed Step",
      correspondence: null,
      strengthCode: null,
      strengthLabel: null,
      evidenceStrength: "UNCLASSIFIED",
      supportAssessment: "UNCLASSIFIED",
      anomaly: null,
      interpretation: null,
      displayOrder: index + 1,
      memberContent: [],
    })),
    notes: [],
    incomingTransitions: [],
    outgoingTransitions: [],
  };
}

function makeDetailWithAnchorRange(
  overview: ReviewedThemeChainOverview,
  startVerse: number | null,
  endVerse: number | null,
): ReviewedChapterThemeDetail {
  const detail = makeDetail(overview);
  const anchor: ReviewedThemeAnchor = {
    anchorId: "anchor:preview",
    anchorOrder: 1,
    workCode: "KJV",
    bookCode: "Genesis",
    startChapter: 1,
    startVerse,
    endChapter: 1,
    endVerse,
    sourceReference: `Genesis 1:${startVerse ?? ""}-${endVerse ?? ""}`,
  };
  return {
    ...detail,
    steps: detail.steps.map((step) => ({
      ...step,
      memberContent: [{
        stepMemberId: "step-member:preview",
        memberId: "member:preview",
        sourceReference: anchor.sourceReference,
        observation: "Reviewed member content.",
        referenceKind: "VERSE_RANGE",
        anchors: [anchor],
      }],
    })),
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

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  sharedViewSelections.calls.length = 0;
});

describe("ReviewedThemeChainPresentationPreview", () => {
  it.each(["loading", "empty", "unavailable", "error"] as const)(
    "does not pass selected Navigation or Step to the shared View while %s",
    async (initialization) => {
      const overview = makeOverview();
      const reader = createReader();
      const { rerender } = render(
        <ReviewedThemeChainPresentationPreview
          reader={reader}
          overview={overview}
          initialization="ready"
        />,
      );
      const navigation = await screen.findByRole("button", { name: /Theme dataset:preview/ });
      fireEvent.click(navigation);
      fireEvent.click(screen.getByRole("button", { name: /Step 1\. Reviewed Step/ }));
      expect(sharedViewSelections.calls.at(-1)).toMatchObject({
        stateKind: "ready",
        selectedNavigationItemId: expect.any(String),
        selectedStepId: expect.any(String),
      });

      rerender(
        <ReviewedThemeChainPresentationPreview
          reader={reader}
          overview={overview}
          initialization={initialization}
        />,
      );

      expect(sharedViewSelections.calls.at(-1)).toEqual({
        stateKind: initialization,
        selectedNavigationItemId: null,
        selectedStepId: null,
      });
    },
  );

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
        onRetryInitialization={onRetryInitialization}
      />,
    );
    expect(screen.getByRole("alert")).toHaveAttribute("data-state", "error");
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Reviewed Theme Chain data could not be loaded.",
    );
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

  it.each([
    ["invalid start", 0, 2],
    ["reversed range", 4, 2],
    ["unsafe start", Number.MAX_SAFE_INTEGER + 1, 2],
    ["unsafe end", 2, Number.MAX_SAFE_INTEGER + 1],
  ] as const)("keeps the production Reviewed Preview Ready for an %s", async (_label, start, end) => {
    const overview = makeOverview();
    const reader = createReader(async () => makeDetailWithAnchorRange(overview, start, end));
    const onOpenScriptureReference = vi.fn();
    render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={overview}
        initialization="ready"
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );

    fireEvent.click(await screen.findByRole("button", { name: /Step 1\. Reviewed Step/ }));
    expect(await screen.findAllByText(`Genesis 1:${start ?? ""}-${end ?? ""}`)).not.toHaveLength(0);
    expect(screen.getAllByText("This reference cannot be opened in Scripture.")).not.toHaveLength(0);
    expect(screen.getByRole("button", { name: /Theme dataset:preview/ })).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Open .* in (left|right) Scripture pane/ }))
      .not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(sharedViewSelections.calls.at(-1)).toMatchObject({ stateKind: "ready" });
    expect(reader.loadChapter).toHaveBeenCalledExactlyOnceWith("dataset:preview", 1);
    expect(reader.listNotes).toHaveBeenCalledExactlyOnceWith("dataset:preview");
    expect(onOpenScriptureReference).not.toHaveBeenCalled();
  });

  it("supports sequential navigation and Step browsing without clearing a Step on the active Navigation", async () => {
    const overview = makeOverview("dataset:browse", revision.revisionId, [1, 2]);
    const reader = createReader(async (_datasetId, sequenceNo) => makeDetail(
      overview,
      sequenceNo,
      [1, 2, 3].map((stepNo) => `step:browse:${sequenceNo}:${stepNo}`),
    ));
    render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={overview}
        initialization="ready"
      />,
    );

    const previousNavigation = await screen.findByRole("button", {
      name: "Previous navigation item",
    });
    const nextNavigation = screen.getByRole("button", { name: "Next navigation item" });
    expect(previousNavigation).toBeDisabled();
    expect(nextNavigation).toBeEnabled();
    fireEvent.click(nextNavigation);

    expect(previousNavigation).toBeEnabled();
    expect(nextNavigation).toBeDisabled();
    const navigationItems = screen.getAllByRole("button", { name: /Theme dataset:browse/ });
    expect(navigationItems[1]).toHaveAttribute("aria-current", "true");
    expect(screen.getByText("Select a step to view its details.")).toBeVisible();

    const firstStep = screen.getByRole("button", { name: /Step 1\. Reviewed Step/ });
    fireEvent.click(firstStep);
    expect(firstStep).toHaveAttribute("aria-current", "true");
    fireEvent.click(navigationItems[1]!);
    expect(firstStep).toHaveAttribute("aria-current", "true");

    const previousStep = screen.getByRole("button", { name: "Previous step" });
    const nextStep = screen.getByRole("button", { name: "Next step" });
    expect(previousStep).toBeDisabled();
    expect(nextStep).toBeEnabled();
    fireEvent.click(nextStep);
    expect(screen.getByRole("button", { name: /Step 2\. Reviewed Step/ }))
      .toHaveAttribute("aria-current", "true");

    fireEvent.click(previousStep);
    expect(firstStep).toHaveAttribute("aria-current", "true");
    fireEvent.click(nextStep);
    fireEvent.click(nextStep);
    expect(screen.getByRole("button", { name: /Step 3\. Reviewed Step/ }))
      .toHaveAttribute("aria-current", "true");
    expect(nextStep).toBeDisabled();
    expect(reader.loadChapter).toHaveBeenCalledTimes(2);
    expect(reader.listNotes).toHaveBeenCalledOnce();
  });

  it("preserves valid selection across Ready publications and falls back to a valid navigation", async () => {
    const overview = makeOverview();
    const { rerender } = render(
      <ReviewedThemeChainPresentationPreview
        reader={createReader()}
        overview={overview}
        initialization="ready"
      />,
    );

    const navigation = await screen.findByRole("button", { name: /Theme dataset:preview/ });
    expect(navigation).toHaveAttribute("aria-current", "true");
    fireEvent.click(navigation);
    const step = screen.getByRole("button", { name: /Step 1\. Reviewed Step/ });
    fireEvent.click(step);

    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={createReader()}
        overview={overview}
        initialization="ready"
      />,
    );
    const refreshedNavigation = await screen.findByRole("button", {
      name: /Theme dataset:preview/,
    });
    const refreshedStep = await screen.findByRole("button", {
      name: /Step 1\. Reviewed Step/,
    });
    expect(refreshedNavigation).toHaveAttribute("aria-current", "true");
    expect(refreshedStep).toHaveAttribute("aria-current", "true");

    const replacementOverview = makeOverview("dataset:replacement");
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={createReader()}
        overview={replacementOverview}
        initialization="ready"
      />,
    );
    const replacementNavigation = await screen.findByRole("button", {
      name: /Theme dataset:replacement/,
    });
    const replacementStep = await screen.findByRole("button", {
      name: /Step 1\. Reviewed Step/,
    });
    expect(replacementNavigation).toHaveAttribute("aria-current", "true");
    expect(replacementStep).not.toHaveAttribute("aria-current", "true");
  });

  it("falls back when the selected Navigation is removed from the next model", async () => {
    const overview = makeOverview("dataset:multiple", revision.revisionId, [1, 2]);
    const reader = createReader(async (_datasetId, sequenceNo) => makeDetail(overview, sequenceNo));
    const { rerender } = render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={overview}
        initialization="ready"
      />,
    );
    const navigations = await screen.findAllByRole("button", { name: /Theme dataset:multiple/ });
    fireEvent.click(navigations[1]!);
    fireEvent.click(screen.getByRole("button", { name: /Step 1\. Reviewed Step/ }));

    const replacementOverview = makeOverview("dataset:multiple", "revision:replacement", [1]);
    const replacementReader = createReader(async (_datasetId, sequenceNo) =>
      makeDetail(replacementOverview, sequenceNo));
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={replacementReader}
        overview={replacementOverview}
        initialization="ready"
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /Theme dataset:multiple/ })).toHaveLength(1);
      expect(screen.getByRole("button", { name: /Theme dataset:multiple/ }))
        .toHaveAttribute("aria-current", "true");
    });
    expect(screen.getByRole("button", { name: /Step 1\. Reviewed Step/ }))
      .not.toHaveAttribute("aria-current", "true");
    expect(screen.getByText("Select a step to view its details.")).toBeVisible();
  });

  it("clears a selected Step removed from the refreshed Navigation", async () => {
    const overview = makeOverview("dataset:steps");
    const reader = createReader(async () =>
      makeDetail(overview, 1, ["step:kept", "step:removed"]));
    const { rerender } = render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={overview}
        initialization="ready"
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: /Theme dataset:steps/ }));
    fireEvent.click(screen.getByRole("button", { name: /Step 2\. Reviewed Step/ }));
    expect(screen.getByRole("button", { name: /Step 2\. Reviewed Step/ }))
      .toHaveAttribute("aria-current", "true");

    const refreshedReader = createReader(async () =>
      makeDetail(overview, 1, ["step:kept"]));
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={refreshedReader}
        overview={overview}
        initialization="ready"
      />,
    );

    await screen.findByRole("button", { name: /Step 1\. Reviewed Step/ });
    expect(screen.queryByRole("button", { name: /Step 2\. Reviewed Step/ }))
      .not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Step 1\. Reviewed Step/ }))
      .not.toHaveAttribute("aria-current", "true");
    expect(screen.getByText("Select a step to view its details.")).toBeVisible();
  });

  it("clears a selected Step that moves to a different Navigation", async () => {
    const overview = makeOverview("dataset:moving-step", revision.revisionId, [1, 2]);
    const reader = createReader(async (_datasetId, sequenceNo) => makeDetail(
      overview,
      sequenceNo,
      sequenceNo === 1 ? ["step:moving"] : ["step:other"],
    ));
    const { rerender } = render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={overview}
        initialization="ready"
      />,
    );
    const navigations = await screen.findAllByRole("button", { name: /Theme dataset:moving-step/ });
    fireEvent.click(navigations[0]!);
    fireEvent.click(screen.getByRole("button", { name: /Step 1\. Reviewed Step/ }));

    const movedReader = createReader(async (_datasetId, sequenceNo) => makeDetail(
      overview,
      sequenceNo,
      sequenceNo === 1 ? ["step:replacement"] : ["step:moving"],
    ));
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={movedReader}
        overview={overview}
        initialization="ready"
      />,
    );

    await waitFor(() => {
      expect(screen.getAllByRole("button", { name: /Theme dataset:moving-step/ })[0])
        .toHaveAttribute("aria-current", "true");
    });
    expect(sharedViewSelections.calls.at(-1)).toMatchObject({
      stateKind: "ready",
      selectedNavigationItemId: "chapter:dataset:moving-step",
      selectedStepId: null,
    });
    expect(screen.getByText("Select a step to view its details.")).toBeVisible();
    fireEvent.click(screen.getAllByRole("button", { name: /Theme dataset:moving-step/ })[1]!);
    expect(screen.getByRole("button", { name: /Step 1\. Reviewed Step/ }))
      .not.toHaveAttribute("aria-current", "true");
  });

  it("renders Loading on the first commit after retry and request identity changes", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const commitStates: Array<string | null> = [];
    let rejectAttempt: ((error: Error) => void) | undefined;
    const reader = createReader(() => new Promise((_resolve, reject) => {
      rejectAttempt = reject;
    }));
    const onRender = () => {
      commitStates.push(document.body.querySelector("[data-state]")?.getAttribute("data-state") ?? null);
    };
    const { rerender } = render(
      <Profiler id="preview" onRender={onRender}>
        <ReviewedThemeChainPresentationPreview
          reader={reader}
          overview={makeOverview()}
          initialization="ready"
        />
      </Profiler>,
    );

    await waitFor(() => expect(rejectAttempt).toBeDefined());
    await act(async () => {
      rejectAttempt?.(new Error("first attempt failed"));
      await Promise.resolve();
    });
    expect(await screen.findByRole("alert")).toBeVisible();

    commitStates.length = 0;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(commitStates[0]).toBe("loading");
    expect(screen.getByRole("status")).toHaveAttribute("data-state", "loading");
    expect(screen.getByRole("heading", {
      name: "Theme Chain research workspace",
    })).not.toHaveFocus();
    expect(screen.queryByRole("button", { name: /Step \d/ })).not.toBeInTheDocument();

    const replacementOverview = makeOverview("dataset:identity-change");
    commitStates.length = 0;
    rerender(
      <Profiler id="preview" onRender={onRender}>
        <ReviewedThemeChainPresentationPreview
          reader={createReader(() => new Promise(() => {}))}
          overview={replacementOverview}
          initialization="ready"
        />
      </Profiler>,
    );
    expect(commitStates[0]).toBe("loading");
    expect(screen.getByRole("status")).toHaveAttribute("data-state", "loading");
  });

  it("shows Empty for an overview with no chapters", async () => {
    const overview = { ...makeOverview(), chapters: [] };
    const reader = createReader();
    render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={overview}
        initialization="ready"
      />,
    );

    expect(await screen.findByRole("status")).toHaveAttribute("data-state", "empty");
    expect(reader.loadChapter).not.toHaveBeenCalled();
    expect(reader.listNotes).not.toHaveBeenCalled();
  });

  it("does not let late success or failure from an older overview replace the current one", async () => {
    const first = makeOverview("dataset:first");
    const second = makeOverview("dataset:second");
    const pending = new Map<string, {
      resolve: (detail: ReviewedChapterThemeDetail) => void;
      reject: (error: Error) => void;
    }>();
    const reader = createReader((datasetId) => new Promise((resolve, reject) => {
      pending.set(datasetId, { resolve, reject });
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

    pending.get("dataset:second")?.resolve(makeDetail(second));
    expect(await screen.findByRole("button", { name: /Theme dataset:second/ })).toBeVisible();
    pending.get("dataset:first")?.reject(new Error(
      "C:\\Users\\example\\private\\reviewed.sqlite\nSELECT * FROM internal_table",
    ));
    await Promise.resolve();
    expect(screen.getByRole("button", { name: /Theme dataset:second/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Theme dataset:first/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("does not let a pending retry replace a newer dataset revision", async () => {
    const first = makeOverview("dataset:first", "revision:first");
    const second = makeOverview("dataset:second", "revision:second");
    const attempts: Array<{
      resolve: (detail: ReviewedChapterThemeDetail) => void;
      reject: (error: Error) => void;
    }> = [];
    const reader = createReader(() => new Promise((resolve, reject) => {
      attempts.push({ resolve, reject });
    }));
    const { rerender } = render(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={first}
        initialization="ready"
      />,
    );

    attempts[0]?.reject(new Error("first load failed"));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Reviewed Theme Chain presentation could not be created.",
    );
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(attempts).toHaveLength(2));
    rerender(
      <ReviewedThemeChainPresentationPreview
        reader={reader}
        overview={second}
        initialization="ready"
      />,
    );
    await waitFor(() => expect(attempts).toHaveLength(3));
    attempts[2]?.resolve(makeDetail(second));
    expect(await screen.findByRole("button", { name: /Theme dataset:second/ })).toBeVisible();
    attempts[1]?.resolve(makeDetail(first));
    await Promise.resolve();
    expect(screen.getByRole("button", { name: /Theme dataset:second/ })).toBeVisible();
    expect(screen.queryByRole("button", { name: /Theme dataset:first/ })).not.toBeInTheDocument();
  });

  it("ignores results settled after unmount", async () => {
    const hostileError = new Error(
      "C:\\Users\\example\\private\\reviewed.sqlite\nSELECT * FROM internal_table",
    );
    let rejectPending!: (error: Error) => void;
    const pending = new Promise<ReviewedChapterThemeDetail>((_resolve, reject) => {
      rejectPending = reject;
    });
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const { unmount } = render(
      <ReviewedThemeChainPresentationPreview
        reader={createReader(() => pending)}
        overview={makeOverview()}
        initialization="ready"
      />,
    );

    unmount();
    rejectPending(hostileError);
    await act(async () => { await Promise.resolve(); });
    expect(error).not.toHaveBeenCalled();
  });

  it("keeps raw reader errors out of the visible error message", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    const hostileMessage =
      "C:\\Users\\example\\private\\reviewed.sqlite\nSELECT * FROM internal_table";
    const overview = makeOverview();
    const failingReader = createReader(
      async () => makeDetail(overview),
      vi.fn()
        .mockRejectedValueOnce(new Error(hostileMessage))
        .mockResolvedValueOnce([]),
    );
    render(
      <ReviewedThemeChainPresentationPreview
        reader={failingReader}
        overview={overview}
        initialization="ready"
      />,
    );
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Reviewed Theme Chain presentation could not be created.");
    expect(alert).not.toHaveTextContent("C:\\Users");
    expect(alert).not.toHaveTextContent("reviewed.sqlite");
    expect(alert).not.toHaveTextContent("SELECT *");
    expect(alert).not.toHaveTextContent("internal_table");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByRole("button", { name: /Theme dataset:preview/ })).toBeVisible();
  });

  it("maps a missing chapter detail to Unavailable", async () => {
    render(
      <ReviewedThemeChainPresentationPreview
        reader={createReader(async () => null)}
        overview={makeOverview()}
        initialization="ready"
      />,
    );
    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveAttribute("data-state", "unavailable"),
    );
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });
});
