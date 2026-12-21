import { describe, expect, it, vi } from "vitest";
import {
  candidateAfterBaseSideChange,
  captureHistoryEntryDraft,
  hasSameHistoryState,
  historyCandidateFromLabel,
  historyCandidateToLabel,
  prepareHistoryReplay,
  type CurrentHistoryPane,
} from "../../../src/application/comparison-history/historyReplay.js";
import { InMemoryBibleRepository } from "../../../src/platform/memory/InMemoryBibleRepository.js";
import type { HistoryEntry } from "../../../src/core/comparison-history/HistoryTypes.js";
import { singleVerseRange } from "../../../src/core/comparison-history/RequestedVerseRange.js";
import { absoluteChapterToBookChapter } from "../../../src/core/scripture/chapterCoordinates.js";

const REPOSITORY = new InMemoryBibleRepository();
const LOCATION_RESULT = absoluteChapterToBookChapter(998);
if (!LOCATION_RESULT.valid) {
  throw new Error(LOCATION_RESULT.error);
}
const LOCATION = LOCATION_RESULT.value;

function historyEntry(
  leftVerse: number | null = 2,
  rightVerse: number | null = 2,
): HistoryEntry {
  return {
    id: "history-replay-test",
    sequence: 1,
    left: {
      workCode: "DEMO",
      absoluteChapterNumber: 998,
      requestedVerseRange: leftVerse === null ? null : singleVerseRange(leftVerse),
    },
    right: {
      workCode: "DEMO",
      absoluteChapterNumber: 998,
      requestedVerseRange: rightVerse === null ? null : singleVerseRange(rightVerse),
    },
    baseSide: "left",
    candidate: { status: "none" },
    cause: { type: "initial" },
    createdAt: "not-an-ordering-key",
  };
}

function currentPane(
  overrides: Partial<CurrentHistoryPane> = {},
): CurrentHistoryPane {
  return {
    workCode: null,
    books: [],
    location: LOCATION,
    loading: false,
    requestedVerseRange: null,
    selectedVerseNumber: null,
    chapter: null,
    verses: [],
    availability: "idle",
    readError: null,
    ...overrides,
  };
}

describe("Comparison History application replay", () => {
  it("maps UI candidate labels without treating 原位 as a transform", () => {
    expect(historyCandidateFromLabel(null)).toEqual({ status: "none" });
    expect(historyCandidateFromLabel("原位")).toEqual({
      status: "in-place",
    });
    expect(historyCandidateFromLabel("1200-n")).toEqual({
      status: "transform",
      transform: "1200-n",
    });
    expect(historyCandidateToLabel({ status: "in-place" })).toBe("原位");
    expect(
      historyCandidateToLabel({ status: "transform", transform: "1200-n" }),
    ).toBe("1200-n");
    expect(historyCandidateFromLabel("custom:n+10")).toEqual({
      status: "none",
    });
    expect(historyCandidateToLabel({ status: "none" })).toBeNull();
  });

  it("preserves only the same candidate that validates against a new physical base", () => {
    const reversible = historyEntry(null, null);
    expect(
      candidateAfterBaseSideChange({
        left: reversible.left,
        right: { ...reversible.right, absoluteChapterNumber: 192 },
        baseSide: "right",
        candidate: { status: "transform", transform: "1190-n" },
      }),
    ).toEqual({ status: "transform", transform: "1190-n" });

    expect(
      candidateAfterBaseSideChange({
        left: reversible.left,
        right: { ...reversible.right, absoluteChapterNumber: 256 },
        baseSide: "right",
        candidate: { status: "transform", transform: "n+737" },
      }),
    ).toEqual({ status: "none" });

    expect(
      candidateAfterBaseSideChange({
        left: { ...reversible.left, absoluteChapterNumber: 703 },
        right: { ...reversible.right, absoluteChapterNumber: 256 },
        baseSide: "right",
        candidate: { status: "transform", transform: "447+n" },
      }),
    ).toEqual({ status: "transform", transform: "447+n" });

    expect(
      candidateAfterBaseSideChange({
        left: reversible.left,
        right: reversible.right,
        baseSide: "right",
        candidate: { status: "in-place" },
      }),
    ).toEqual({ status: "in-place" });
  });

  it("clears the existing candidate for requested-Verse mismatch and never infers another", () => {
    const candidateMismatch = historyEntry(1, 2);
    expect(
      candidateAfterBaseSideChange({
        left: candidateMismatch.left,
        right: {
          ...candidateMismatch.right,
          absoluteChapterNumber: 192,
        },
        baseSide: "right",
        candidate: { status: "transform", transform: "1190-n" },
      }),
    ).toEqual({ status: "none" });

    expect(
      candidateAfterBaseSideChange({
        left: { ...candidateMismatch.left, requestedVerseRange: { verseStart: 1, verseEnd: 1 } },
        right: {
          ...candidateMismatch.right,
          requestedVerseRange: { verseStart: 1, verseEnd: 2 },
        },
        baseSide: "right",
        candidate: { status: "in-place" },
      }),
    ).toEqual({ status: "none" });

    const noCandidate = historyEntry(null, null);
    expect(
      candidateAfterBaseSideChange({
        left: noCandidate.left,
        right: { ...noCandidate.right, absoluteChapterNumber: 192 },
        baseSide: "right",
        candidate: { status: "none" },
      }),
    ).toEqual({ status: "none" });
  });

  it("captures only stable canonical pane snapshots and validates candidate relations", () => {
    const pane = currentPane({
      workCode: "DEMO",
      availability: "available",
      location: LOCATION,
      chapter: {
        workCode: "DEMO",
        bookNumber: 43,
        chapterNumber: 1,
        absoluteChapterNumber: 998,
        reference: {
          workCode: "DEMO",
          bookNumber: 43,
          osisId: "John",
          chapterNumber: 1,
        },
        sectionCount: 0,
        verseCount: 3,
      },
    });
    const result = captureHistoryEntryDraft({
      left: { ...pane, requestedVerseRange: { verseStart: 2, verseEnd: 3 } },
      right: { ...pane, requestedVerseRange: { verseStart: 2, verseEnd: 3 } },
      baseSide: "left",
      candidate: { status: "in-place" },
      cause: { type: "candidate-navigation", candidate: { status: "in-place" } },
      id: "capture-test",
      createdAt: "2025-01-01T00:00:00.000Z",
    });
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(Object.keys(result.value.left).sort()).toEqual([
      "absoluteChapterNumber",
      "requestedVerseRange",
      "workCode",
    ]);
    expect(result.value.left.requestedVerseRange).toEqual({ verseStart: 2, verseEnd: 3 });
    expect(result.value.right.requestedVerseRange).toEqual({ verseStart: 2, verseEnd: 3 });

    const mismatch = captureHistoryEntryDraft({
      left: { ...pane, requestedVerseRange: singleVerseRange(2) },
      right: {
        ...pane,
        location: { ...LOCATION, absoluteChapterNumber: 999 },
        requestedVerseRange: singleVerseRange(2),
      },
      baseSide: "left",
      candidate: { status: "in-place" },
      cause: { type: "candidate-navigation", candidate: { status: "in-place" } },
      id: "mismatch-test",
      createdAt: "2025-01-01T00:00:00.000Z",
    });
    expect(mismatch).toMatchObject({
      valid: false,
      reason: "candidate-mismatch",
    });
  });

  it("compares semantic state without considering cause or timestamps", () => {
    const current = historyEntry();
    const next = {
      ...current,
      cause: { type: "swap" as const },
      createdAt: "later",
    };
    const draft = {
      id: next.id,
      left: next.left,
      right: next.right,
      baseSide: next.baseSide,
      candidate: next.candidate,
      cause: next.cause,
      createdAt: next.createdAt,
    };
    expect(hasSameHistoryState(current, draft)).toBe(true);
    expect(hasSameHistoryState(current, {
      ...draft, left: { ...draft.left, requestedVerseRange: singleVerseRange(2) },
    })).toBe(true);
    expect(hasSameHistoryState(current, {
      ...draft, left: { ...draft.left, requestedVerseRange: { verseStart: 2, verseEnd: 3 } },
    })).toBe(false);
  });

  it("replays current Repository data and preserves unavailable Verse requests", async () => {
    const result = await prepareHistoryReplay(
      REPOSITORY,
      historyEntry(99, null),
      { left: currentPane(), right: currentPane() },
    );
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.left.availability).toBe("verse-unavailable");
    expect(result.left.requestedVerseRange).toEqual(singleVerseRange(99));
    expect(result.left.selectedVerseNumber).toBeNull();
    expect(result.right.availability).toBe("available");
    expect(result.right.requestedVerseRange).toBeNull();
  });

  it("preserves Work and Chapter unavailability as pane state", async () => {
    const base = historyEntry();
    const workUnavailable = await prepareHistoryReplay(
      REPOSITORY,
      {
        ...base,
        left: { ...base.left, workCode: "MISSING" },
      },
      { left: currentPane(), right: currentPane() },
    );
    expect(workUnavailable.status).toBe("ready");
    if (workUnavailable.status === "ready") {
      expect(workUnavailable.left.availability).toBe("work-unavailable");
    }

    const chapterUnavailable = await prepareHistoryReplay(
      REPOSITORY,
      {
        ...base,
        left: {
          ...base.left,
          absoluteChapterNumber: 999,
          requestedVerseRange: null,
        },
      },
      { left: currentPane(), right: currentPane() },
    );
    expect(chapterUnavailable.status).toBe("ready");
    if (chapterUnavailable.status === "ready") {
      expect(chapterUnavailable.left.availability).toBe("chapter-unavailable");
      expect(chapterUnavailable.left.requestedVerseRange).toBeNull();
    }
  });

  it("rejects malformed entries and candidate mismatches before Repository reads", async () => {
    const getWork = vi.spyOn(REPOSITORY, "getWork");
    const base = historyEntry();
    const invalid = await prepareHistoryReplay(
      REPOSITORY,
      { ...base, sequence: 0 },
      { left: currentPane(), right: currentPane() },
    );
    expect(invalid.status).toBe("invalid-entry");

    const mismatch = await prepareHistoryReplay(
      REPOSITORY,
      {
        ...base,
        candidate: { status: "transform", transform: "1200-n" },
      },
      { left: currentPane(), right: currentPane() },
    );
    expect(mismatch.status).toBe("candidate-mismatch");
    expect(getWork).not.toHaveBeenCalled();
    getWork.mockRestore();
  });

  it("reuses loaded same-Chapter data while resolving the restored Verse", async () => {
    const books = await REPOSITORY.getBooks("DEMO");
    const chapter = await REPOSITORY.getChapterByAbsoluteNumber("DEMO", 998);
    const verses = await REPOSITORY.getVerses("DEMO", 43, 1);
    if (!chapter) throw new Error("Expected the seeded John 1 Chapter.");
    const current = currentPane({
      workCode: "DEMO",
      books,
      location: LOCATION,
      requestedVerseRange: singleVerseRange(2),
      selectedVerseNumber: 2,
      chapter,
      verses,
      availability: "available",
    });
    const getBooks = vi.spyOn(REPOSITORY, "getBooks");
    const getChapter = vi.spyOn(REPOSITORY, "getChapterByAbsoluteNumber");
    const getVerses = vi.spyOn(REPOSITORY, "getVerses");
    const resolveVerse = vi
      .spyOn(REPOSITORY, "resolveVerse")
      .mockImplementation(async (request) => {
        const verse = verses.find(
          (item) => item.verseNumber === request.requestedVerseNumber,
        );
        if (!verse) throw new Error("Expected the requested fixture Verse.");
        return { status: "available", request, chapter, verse };
      });

    const entry = historyEntry(2, 2);
    const range = { verseStart: 2, verseEnd: 3 };
    const result = await prepareHistoryReplay(
      REPOSITORY,
      { ...entry, left: { ...entry.left, requestedVerseRange: range } },
      { left: current, right: current },
    );
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.left.selectedVerseNumber).toBe(2);
    expect(result.left.requestedVerseRange).toEqual(range);
    expect(getBooks).not.toHaveBeenCalled();
    expect(getChapter).not.toHaveBeenCalled();
    expect(getVerses).not.toHaveBeenCalled();
    resolveVerse.mockRestore();
    getBooks.mockRestore();
    getChapter.mockRestore();
    getVerses.mockRestore();
  });

  it("reports Repository failures separately from unavailable content", async () => {
    const getWork = vi.spyOn(REPOSITORY, "getWork").mockRejectedValue(
      new Error("repository replay failure"),
    );
    const result = await prepareHistoryReplay(
      REPOSITORY,
      historyEntry(),
      { left: currentPane(), right: currentPane() },
    );
    expect(result.status).toBe("repository-error");
    if (result.status === "repository-error") {
      expect(result.error).toEqual(new Error("repository replay failure"));
    }
    getWork.mockRestore();
  });
});
