import { describe, expect, it } from "vitest";
import {
  createHistoryTimeline,
  validateCandidateConsistency,
  validateHistoryEntry,
  type HistoryCandidateSnapshot,
  type HistoryCause,
  type HistoryEntryDraft,
  type HistoryPaneSnapshot,
} from "../../../src/core/comparison-history/index.js";

function pane(
  absoluteChapterNumber: number,
  requestedVerseNumber: number | null = 1,
  workCode = "KJV",
): HistoryPaneSnapshot {
  return {
    workCode,
    absoluteChapterNumber,
    requestedVerseRange: requestedVerseNumber === null ? null
      : { verseStart: requestedVerseNumber, verseEnd: requestedVerseNumber },
  };
}

function draft(
  id: string,
  options: {
    left?: HistoryPaneSnapshot;
    right?: HistoryPaneSnapshot;
    baseSide?: "left" | "right";
    candidate?: HistoryCandidateSnapshot;
    cause?: HistoryCause;
    createdAt?: string;
  } = {},
): HistoryEntryDraft {
  return {
    id,
    left: options.left ?? pane(1),
    right: options.right ?? pane(1),
    baseSide: options.baseSide ?? "left",
    candidate: options.candidate ?? { status: "none" },
    cause: options.cause ?? { type: "initial" },
    createdAt: options.createdAt ?? "2026-01-01T00:00:00.000Z",
  };
}

function push(
  timeline: ReturnType<typeof createHistoryTimeline>,
  entry: HistoryEntryDraft,
) {
  const result = timeline.push(entry);
  expect(result.valid).toBe(true);
  if (!result.valid) {
    throw new Error(result.error);
  }
  return result;
}

describe("Comparison History Core", () => {
  it("starts with an empty timeline and no current entry", () => {
    const timeline = createHistoryTimeline();
    expect(timeline.entries).toEqual([]);
    expect(timeline.cursor).toBe(-1);
    expect(timeline.nextSequence).toBe(1);
    expect(timeline.current()).toBeNull();
    expect(timeline.canGoBack()).toBe(false);
    expect(timeline.canGoForward()).toBe(false);
  });

  it("pushes the initial entry as sequence 1", () => {
    const result = createHistoryTimeline().push(draft("s0"));
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.entry.sequence).toBe(1);
      expect(result.timeline.current()).toEqual(result.entry);
      expect(result.timeline.canGoBack()).toBe(false);
      expect(result.timeline.canGoForward()).toBe(false);
    }
  });

  it("exposes the current entry and cursor navigation availability", () => {
    const first = push(createHistoryTimeline(), draft("s0")).timeline;
    const second = push(first, draft("s1")).timeline;
    expect(second.current()?.id).toBe("s1");
    expect(second.canGoBack()).toBe(true);
    expect(second.canGoForward()).toBe(false);
  });

  it("moves Back and Forward without creating or changing entries", () => {
    const first = push(createHistoryTimeline(), draft("s0")).timeline;
    const second = push(first, draft("s1")).timeline;
    const entriesBefore = second.entries;
    const back = second.back();

    expect(back.current()?.id).toBe("s0");
    expect(back.canGoBack()).toBe(false);
    expect(back.canGoForward()).toBe(true);
    expect(back.entries).toEqual(entriesBefore);
    expect(back.entries[0]).toBe(entriesBefore[0]);
    expect(back.entries).toHaveLength(2);

    const forward = back.forward();
    expect(forward.current()?.id).toBe("s1");
    expect(forward.entries).toEqual(entriesBefore);
    expect(forward.entries[1]).toBe(entriesBefore[1]);
    expect(forward.entries).toHaveLength(2);
  });

  it("leaves the timeline unchanged when moving past a boundary", () => {
    const empty = createHistoryTimeline();
    expect(empty.back()).toBe(empty);

    const oneEntry = push(empty, draft("s0")).timeline;
    expect(oneEntry.back()).toBe(oneEntry);
    expect(oneEntry.forward()).toBe(oneEntry);
  });

  it("truncates the forward branch when pushing after Back", () => {
    let timeline = createHistoryTimeline();
    for (const id of ["s0", "s1", "s2", "s3"]) {
      timeline = push(timeline, draft(id)).timeline;
    }
    timeline = timeline.back();

    const result = push(timeline, draft("s4"));
    expect(result.timeline.entries.map((entry) => entry.id)).toEqual([
      "s0",
      "s1",
      "s2",
      "s4",
    ]);
    expect(result.timeline.current()?.id).toBe("s4");
    expect(result.timeline.canGoForward()).toBe(false);
  });

  it("keeps sequence numbers monotonic after truncating a branch", () => {
    let timeline = createHistoryTimeline();
    for (const id of ["s0", "s1", "s2", "s3"]) {
      timeline = push(timeline, draft(id)).timeline;
    }
    timeline = push(timeline.back(), draft("s4")).timeline;

    expect(timeline.entries.map((entry) => entry.sequence)).toEqual([
      1, 2, 3, 5,
    ]);
    expect(timeline.nextSequence).toBe(6);
  });

  it("preserves independent Left and Right pane snapshots", () => {
    const left = pane(998, 3, "CUVS");
    const right = pane(190, 3, "KJV");
    const result = push(
      createHistoryTimeline(),
      draft("independent", { left, right, baseSide: "right" }),
    );

    expect(result.entry.left).toEqual(left);
    expect(result.entry.right).toEqual(right);
    expect(result.entry.baseSide).toBe("right");
  });

  it("preserves requested verse numbers, including null", () => {
    const selected = push(
      createHistoryTimeline(),
      draft("verse", { left: pane(1, 7), right: pane(2, null) }),
    );
    expect(selected.entry.left.requestedVerseRange).toEqual({ verseStart: 7, verseEnd: 7 });
    expect(selected.entry.right.requestedVerseRange).toBeNull();
  });

  it("validates a transform target through the frozen Core transform", () => {
    const valid = validateHistoryEntry(
      {
        ...draft("transform", {
          left: pane(1010, 3),
          right: pane(190, 3),
          candidate: { status: "transform", transform: "1200-n" },
        }),
        sequence: 1,
      },
    );
    expect(valid.valid).toBe(true);
  });

  it("LEGACY-01 loads 447+n without mapping it to n+737", () => {
    const legacy = validateHistoryEntry({
      ...draft("legacy-447", {
        left: pane(1, 3),
        right: pane(448, 3),
        candidate: { status: "transform", transform: "447+n" },
      }),
      sequence: 1,
    });
    expect(legacy.valid).toBe(true);
    if (legacy.valid) {
      expect(legacy.value.candidate).toEqual({
        status: "transform",
        transform: "447+n",
      });
    }

    const mistakenAsNewFormula = validateHistoryEntry({
      ...draft("legacy-447-new-target", {
        left: pane(1, 3),
        right: pane(738, 3),
        candidate: { status: "transform", transform: "447+n" },
      }),
      sequence: 1,
    });
    expect(mistakenAsNewFormula).toMatchObject({
      valid: false,
      reason: "candidate-mismatch",
    });
  });

  it("LEGACY-02 loads 644+n as the old n+644-compatible formula", () => {
    const result = validateHistoryEntry({
      ...draft("legacy-644", {
        left: pane(1, 3),
        right: pane(645, 3),
        candidate: { status: "transform", transform: "644+n" },
      }),
      sequence: 1,
    });
    expect(result.valid).toBe(true);
  });

  it("LEGACY-03 accepts legacy transform labels in cause.candidate", () => {
    for (const transform of ["447+n", "644+n"] as const) {
      const target = transform === "447+n" ? 448 : 645;
      const result = validateHistoryEntry({
        ...draft(`legacy-cause-${transform}`, {
          left: pane(1, 3),
          right: pane(target, 3),
          candidate: { status: "transform", transform },
          cause: {
            type: "candidate-navigation",
            candidate: { status: "transform", transform },
          },
        }),
        sequence: 1,
      });
      expect(result.valid, transform).toBe(true);
    }
  });

  it("LEGACY-05 preserves the original 447+n label instead of rewriting it", () => {
    const pushed = push(
      createHistoryTimeline(),
      draft("legacy-preserved", {
        left: pane(1, 3),
        right: pane(448, 3),
        candidate: { status: "transform", transform: "447+n" },
      }),
    );
    expect(pushed.entry.candidate).toEqual({
      status: "transform",
      transform: "447+n",
    });
  });

  it("LEGACY-06 keeps new n+644 and n+737 history labels unchanged", () => {
    for (const transform of ["n+644", "n+737"] as const) {
      const target = transform === "n+644" ? 645 : 738;
      const pushed = push(
        createHistoryTimeline(),
        draft(`new-${transform}`, {
          left: pane(1, 3),
          right: pane(target, 3),
          candidate: { status: "transform", transform },
        }),
      );
      expect(pushed.entry.candidate).toEqual({
        status: "transform",
        transform,
      });
    }
  });

  it("LEGACY-07 rejects illegal transform labels", () => {
    const entry = {
      ...draft("illegal-transform", {
        left: pane(1, 3),
        right: pane(448, 3),
      }),
      candidate: { status: "transform", transform: "447-n" },
      sequence: 1,
    };
    const result = validateHistoryEntry(entry);
    expect(result).toMatchObject({
      valid: false,
      reason: "invalid-entry",
    });
  });

  it("LEGACY-08 restores legacy timelines through Back and Forward without changing entries", () => {
    let timeline = push(
      createHistoryTimeline(),
      draft("legacy-s0", {
        left: pane(1, 3),
        right: pane(448, 3),
        candidate: { status: "transform", transform: "447+n" },
      }),
    ).timeline;
    timeline = push(
      timeline,
      draft("legacy-s1", {
        left: pane(2, 3),
        right: pane(449, 3),
        candidate: { status: "transform", transform: "447+n" },
      }),
    ).timeline;
    const entriesBefore = timeline.entries;

    const back = timeline.back();
    expect(back.current()?.id).toBe("legacy-s0");
    expect(back.entries).toEqual(entriesBefore);

    const forward = back.forward();
    expect(forward.current()?.id).toBe("legacy-s1");
    expect(forward.entries).toEqual(entriesBefore);
  });

  it("rejects a transform chapter mismatch without repairing the entry", () => {
    const entry = {
      ...draft("bad-transform", {
        left: pane(1010, 3),
        right: pane(191, 3),
        candidate: { status: "transform", transform: "1200-n" },
      }),
      sequence: 1,
    };
    const result = validateHistoryEntry(entry);

    expect(result).toMatchObject({
      valid: false,
      reason: "candidate-mismatch",
    });
    expect(entry.right.absoluteChapterNumber).toBe(191);
  });

  it("rejects a transform requested-verse mismatch, including null mismatch", () => {
    const result = validateHistoryEntry({
      ...draft("bad-verse", {
        left: pane(1010, null),
        right: pane(190, 1),
        candidate: { status: "transform", transform: "1200-n" },
      }),
      sequence: 1,
    });
    expect(result).toMatchObject({
      valid: false,
      reason: "candidate-mismatch",
    });
  });

  it("validates in-place chapter and verse equality, including null/null", () => {
    const result = validateHistoryEntry({
      ...draft("in-place", {
        left: pane(998, null),
        right: pane(998, null),
        candidate: { status: "in-place" },
      }),
      sequence: 1,
    });
    expect(result.valid).toBe(true);
  });

  it("rejects an in-place chapter or verse mismatch", () => {
    const chapterMismatch = validateHistoryEntry({
      ...draft("bad-in-place-chapter", {
        left: pane(998, 3),
        right: pane(997, 3),
        candidate: { status: "in-place" },
      }),
      sequence: 1,
    });
    const verseMismatch = validateHistoryEntry({
      ...draft("bad-in-place-verse", {
        left: pane(998, null),
        right: pane(998, 3),
        candidate: { status: "in-place" },
      }),
      sequence: 1,
    });

    expect(chapterMismatch).toMatchObject({
      valid: false,
      reason: "candidate-mismatch",
    });
    expect(verseMismatch).toMatchObject({
      valid: false,
      reason: "candidate-mismatch",
    });
  });

  it("accepts manual target override as independent panes with no candidate", () => {
    const result = push(
      createHistoryTimeline(),
      draft("override", {
        left: pane(1010, 3),
        right: pane(191, 3),
        candidate: { status: "none" },
        cause: { type: "manual-target-override", side: "right" },
      }),
    );
    expect(result.entry.candidate).toEqual({ status: "none" });
  });

  it("preserves post-swap snapshots and physical baseSide", () => {
    const left = pane(190, 3, "KJV");
    const right = pane(1010, 3, "CUVS");
    const result = validateHistoryEntry({
      ...draft("swap", {
        left,
        right,
        baseSide: "left",
        candidate: { status: "none" },
        cause: { type: "swap" },
      }),
      sequence: 12,
    });
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value.left).toEqual(left);
      expect(result.value.right).toEqual(right);
      expect(result.value.baseSide).toBe("left");
    }
  });

  it.each([0, 1190, -1, 2.5, Number.NaN])(
    "rejects invalid absolute chapter %s without clamping",
    (absoluteChapterNumber) => {
      const result = validateHistoryEntry({
        ...draft("invalid-coordinate", {
          left: pane(absoluteChapterNumber),
        }),
        sequence: 1,
      });
      expect(result).toMatchObject({ valid: false, reason: "invalid-entry" });
    },
  );

  it.each([0, -1, 1.5, Number.NaN])(
    "rejects invalid requested verse %s",
    (requestedVerseNumber) => {
      const result = validateHistoryEntry({
        ...draft("invalid-verse", {
          left: pane(1, requestedVerseNumber),
        }),
        sequence: 1,
      });
      expect(result).toMatchObject({ valid: false, reason: "invalid-entry" });
    },
  );

  it("rejects pane fields outside the frozen snapshot contract", () => {
    const result = validateHistoryEntry({
      ...draft("extra-pane-data", {
        left: {
          ...pane(1),
          text: "not stored",
        } as HistoryPaneSnapshot,
      }),
      sequence: 1,
    });

    expect(result).toMatchObject({ valid: false, reason: "invalid-entry" });
  });

  it.each([
    { verseStart: 2, verseEnd: 1 },
    { verseStart: 1, verseEnd: 0 },
    { verseStart: 1, verseEnd: Number.MAX_SAFE_INTEGER + 1 },
    { verseStart: 1 },
    { verseStart: 1, verseEnd: 2, extra: true },
  ])("rejects malformed or reversed ranges: %j", (requestedVerseRange) => {
    const entry = draft("invalid-range");
    expect(validateHistoryEntry({
      ...entry,
      sequence: 1,
      left: { ...entry.left, requestedVerseRange },
    })).toMatchObject({ valid: false, reason: "invalid-entry" });
  });

  it("rejects persistence, Scripture text, and UI state on HistoryEntry", () => {
    const result = validateHistoryEntry({
      ...draft("extra-entry-data"),
      sequence: 1,
      storageId: "legacy-id",
      text: "Scripture",
      scrollTop: 100,
      loading: false,
      error: null,
      sha256: "digest",
      filePath: "path",
      directoryHandle: {},
    });
    expect(result).toMatchObject({ valid: false, reason: "invalid-entry" });
  });

  it("rejects unexpected runtime fields in a draft instead of dropping them", () => {
    const result = createHistoryTimeline().push({
      ...draft("unexpected-draft-field"),
      sequence: 99,
    } as HistoryEntryDraft);
    expect(result).toMatchObject({ valid: false, reason: "invalid-entry" });
  });

  it("does not use timestamps to determine timeline order", () => {
    let timeline = push(
      createHistoryTimeline(),
      draft("later-time", { createdAt: "2030-01-01T00:00:00.000Z" }),
    ).timeline;
    timeline = push(
      timeline,
      draft("earlier-time", { createdAt: "2000-01-01T00:00:00.000Z" }),
    ).timeline;
    expect(timeline.entries.map(({ id, sequence }) => [id, sequence])).toEqual([
      ["later-time", 1],
      ["earlier-time", 2],
    ]);
  });

  it("treats cause as provenance rather than candidate mathematics", () => {
    const result = validateHistoryEntry({
      ...draft("cause-independent", {
        left: pane(1010, 3),
        right: pane(190, 3),
        candidate: { status: "transform", transform: "1200-n" },
        cause: { type: "navigation", side: "right", source: "chapter" },
      }),
      sequence: 1,
    });
    expect(result.valid).toBe(true);
  });

  it("validates all approved cause variants", () => {
    const causes: readonly HistoryCause[] = [
      { type: "initial" },
      { type: "navigation", side: "left", source: "book" },
      { type: "navigation", side: "right", source: "chapter" },
      { type: "navigation", side: "left", source: "absolute-chapter" },
      { type: "work-change", side: "left" },
      { type: "verse-selection", side: "right" },
      {
        type: "candidate-navigation",
        candidate: { status: "in-place" },
      },
      {
        type: "candidate-navigation",
        candidate: { status: "transform", transform: "n+737" },
      },
      { type: "manual-target-override", side: "right" },
      { type: "base-side-change" },
      { type: "swap" },
    ];

    for (const cause of causes) {
      const result = validateHistoryEntry({
        ...draft(`cause-${cause.type}`, { cause }),
        sequence: 1,
      });
      expect(result.valid, cause.type).toBe(true);
    }
  });

  it("exposes candidate consistency validation explicitly", () => {
    const validEntry = {
      ...draft("consistency", {
        left: pane(1010, 3),
        right: pane(190, 3),
        candidate: { status: "transform", transform: "1200-n" },
      }),
      sequence: 1,
    };
    expect(validateCandidateConsistency(validEntry).valid).toBe(true);
  });

  it("copies and freezes accepted entries so caller mutation cannot alter history", () => {
    const mutablePane = {
      workCode: "KJV", absoluteChapterNumber: 1,
      requestedVerseRange: { verseStart: 1, verseEnd: 3 },
    };
    const input = draft("immutable", { left: mutablePane });
    const result = push(createHistoryTimeline(), input);
    mutablePane.workCode = "MUTATED";
    mutablePane.requestedVerseRange.verseEnd = 4;

    expect(result.entry.left.workCode).toBe("KJV");
    expect(result.entry.left.requestedVerseRange).toEqual({ verseStart: 1, verseEnd: 3 });
    expect(Object.isFrozen(result.entry)).toBe(true);
    expect(Object.isFrozen(result.entry.left)).toBe(true);
    expect(Object.isFrozen(result.timeline.entries)).toBe(true);
  });
});
