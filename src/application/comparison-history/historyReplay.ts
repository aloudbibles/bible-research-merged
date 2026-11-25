import {
  CANDIDATE_TRANSFORM_LABELS,
  type CandidateTransformLabel,
} from "../../core/scripture/candidateChapterTransforms.js";
import { absoluteChapterToBookChapter } from "../../core/scripture/chapterCoordinates.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import type {
  HistoryCandidateSnapshot,
  HistoryCause,
  HistoryEntry,
  HistoryEntryDraft,
  HistoryPaneSide,
  HistoryPaneSnapshot,
} from "../../core/comparison-history/HistoryTypes.js";
import {
  validateCandidateConsistency,
  validateHistoryEntry,
} from "../../core/comparison-history/historyValidation.js";
import type { BibleWork } from "../../core/scripture/BibleWork.js";
import type { Book } from "../../core/scripture/Book.js";
import type { Chapter } from "../../core/scripture/Chapter.js";
import type { Verse } from "../../core/scripture/Verse.js";
import type { LocatedChapter } from "../../core/scripture/chapterCoordinates.js";
import type { VerseResolution } from "../../core/repository/VerseResolution.js";

export type HistoryPaneAvailability =
  | "available"
  | "verse-unavailable"
  | "chapter-unavailable"
  | "work-unavailable"
  | "invalid-request";

export interface HistoryReplayPane {
  readonly workCode: string;
  readonly books: readonly Book[];
  readonly location: LocatedChapter;
  readonly absoluteChapterInput: string;
  readonly requestedVerseNumber: number | null;
  readonly selectedVerseNumber: number | null;
  readonly chapter: Chapter | null;
  readonly verses: readonly Verse[];
  readonly loading: false;
  readonly availability: HistoryPaneAvailability;
  readonly readError: null;
  readonly validationError: null;
}

export interface CurrentHistoryPane {
  readonly workCode: string | null;
  readonly books: readonly Book[];
  readonly location: LocatedChapter;
  readonly loading: boolean;
  readonly requestedVerseNumber: number | null;
  readonly selectedVerseNumber: number | null;
  readonly chapter: Chapter | null;
  readonly verses: readonly Verse[];
  readonly availability: HistoryPaneAvailability | "idle";
  readonly readError: string | null;
}

export type HistoryCaptureResult =
  | { readonly valid: true; readonly value: HistoryEntryDraft }
  | {
      readonly valid: false;
      readonly reason: "not-ready" | "candidate-mismatch";
      readonly error: string;
    };

export type HistoryReplayPreparation =
  | {
      readonly status: "ready";
      readonly left: HistoryReplayPane;
      readonly right: HistoryReplayPane;
      readonly baseSide: HistoryPaneSide;
      readonly candidate: HistoryCandidateSnapshot;
    }
  | {
      readonly status: "invalid-entry" | "candidate-mismatch";
      readonly error: string;
    }
  | { readonly status: "repository-error"; readonly error: unknown };

function isCandidateTransformLabel(
  label: string,
): label is CandidateTransformLabel {
  return CANDIDATE_TRANSFORM_LABELS.some((candidate) => candidate === label);
}

export function historyCandidateFromLabel(
  label: "原位" | CandidateTransformLabel | `custom:${string}` | null,
): HistoryCandidateSnapshot {
  if (label === null) return { status: "none" };
  if (label === "原位") return { status: "in-place" };
  if (label.startsWith("custom:")) return { status: "none" };
  if (!isCandidateTransformLabel(label)) {
    throw new Error(`Unsupported candidate label: ${label}`);
  }
  return { status: "transform", transform: label };
}

export function historyCandidateToLabel(
  candidate: HistoryCandidateSnapshot,
): "原位" | CandidateTransformLabel | null {
  switch (candidate.status) {
    case "none":
      return null;
    case "in-place":
      return "原位";
    case "transform":
      return candidate.transform;
  }
}

export function candidateAfterBaseSideChange(
  input: {
    readonly left: HistoryPaneSnapshot;
    readonly right: HistoryPaneSnapshot;
    readonly baseSide: HistoryPaneSide;
    readonly candidate: HistoryCandidateSnapshot;
  },
): HistoryCandidateSnapshot {
  if (input.candidate.status === "none") return input.candidate;
  const consistency = validateCandidateConsistency(input);
  return consistency.valid ? input.candidate : { status: "none" };
}

export function captureHistoryEntryDraft(
  input: {
    readonly left: CurrentHistoryPane;
    readonly right: CurrentHistoryPane;
    readonly baseSide: HistoryPaneSide;
    readonly candidate: HistoryCandidateSnapshot;
    readonly cause: HistoryCause;
    readonly id: string;
    readonly createdAt: string;
  },
): HistoryCaptureResult {
  const { left, right } = input;
  if (
    left.workCode === null ||
    right.workCode === null ||
    left.loading ||
    right.loading ||
    left.readError !== null ||
    right.readError !== null ||
    left.availability === "idle" ||
    right.availability === "idle" ||
    left.availability === "invalid-request" ||
    right.availability === "invalid-request"
  ) {
    return {
      valid: false,
      reason: "not-ready",
      error: "Both panes must have a stable valid request before capture.",
    };
  }

  const value: HistoryEntryDraft = {
    id: input.id,
    left: {
      workCode: left.workCode,
      absoluteChapterNumber: left.location.absoluteChapterNumber,
      requestedVerseNumber: left.requestedVerseNumber,
    },
    right: {
      workCode: right.workCode,
      absoluteChapterNumber: right.location.absoluteChapterNumber,
      requestedVerseNumber: right.requestedVerseNumber,
    },
    baseSide: input.baseSide,
    candidate: input.candidate,
    cause: input.cause,
    createdAt: input.createdAt,
  };
  const consistency = validateCandidateConsistency(value);
  return consistency.valid
    ? { valid: true, value }
    : {
        valid: false,
        reason: consistency.reason,
        error: consistency.error,
      };
}

export function hasSameHistoryState(
  current: HistoryEntry | null,
  next: HistoryEntryDraft,
): boolean {
  if (!current) return false;
  return (
    current.left.workCode === next.left.workCode &&
    current.left.absoluteChapterNumber === next.left.absoluteChapterNumber &&
    current.left.requestedVerseNumber === next.left.requestedVerseNumber &&
    current.right.workCode === next.right.workCode &&
    current.right.absoluteChapterNumber === next.right.absoluteChapterNumber &&
    current.right.requestedVerseNumber === next.right.requestedVerseNumber &&
    current.baseSide === next.baseSide &&
    current.candidate.status === next.candidate.status &&
    (current.candidate.status !== "transform" ||
      (next.candidate.status === "transform" &&
        current.candidate.transform === next.candidate.transform))
  );
}

function paneFromAvailability(
  snapshot: HistoryPaneSnapshot,
  location: LocatedChapter,
  books: readonly Book[],
  chapter: Chapter | null,
  verses: readonly Verse[],
  availability: HistoryPaneAvailability,
  selectedVerseNumber: number | null = null,
): HistoryReplayPane {
  return {
    workCode: snapshot.workCode,
    books,
    location,
    absoluteChapterInput: String(snapshot.absoluteChapterNumber),
    requestedVerseNumber: snapshot.requestedVerseNumber,
    selectedVerseNumber,
    chapter,
    verses,
    loading: false,
    availability,
    readError: null,
    validationError: null,
  };
}

function assertResolutionRequest(
  resolution: VerseResolution,
  snapshot: HistoryPaneSnapshot,
): void {
  if (
    resolution.request.workCode !== snapshot.workCode ||
    resolution.request.absoluteChapterNumber !==
      snapshot.absoluteChapterNumber ||
    resolution.request.requestedVerseNumber !== snapshot.requestedVerseNumber
  ) {
    throw new Error("BibleRepository returned a mismatched VerseResolution request.");
  }
}

async function preparePane(
  repository: BibleRepository,
  snapshot: HistoryPaneSnapshot,
  current: CurrentHistoryPane,
): Promise<HistoryReplayPane> {
  const locationResult = absoluteChapterToBookChapter(
    snapshot.absoluteChapterNumber,
  );
  if (!locationResult.valid) {
    throw new Error(locationResult.error);
  }
  const location = locationResult.value;

  if (
    current.workCode === snapshot.workCode &&
    current.location.absoluteChapterNumber === snapshot.absoluteChapterNumber &&
    current.chapter !== null &&
    current.readError === null
  ) {
    if (snapshot.requestedVerseNumber === null) {
      return paneFromAvailability(
        snapshot,
        location,
        current.books,
        current.chapter,
        current.verses,
        "available",
      );
    }

    const resolution = await repository.resolveVerse({
      workCode: snapshot.workCode,
      absoluteChapterNumber: snapshot.absoluteChapterNumber,
      requestedVerseNumber: snapshot.requestedVerseNumber,
    });
    assertResolutionRequest(resolution, snapshot);
    return resolvePaneFromResolution(
      snapshot,
      location,
      current.books,
      current.chapter,
      current.verses,
      resolution,
    );
  }

  const work: BibleWork | null = await repository.getWork(snapshot.workCode);
  if (!work) {
    return paneFromAvailability(
      snapshot,
      location,
      [],
      null,
      [],
      "work-unavailable",
    );
  }

  const [books, chapter] = await Promise.all([
    repository.getBooks(snapshot.workCode),
    repository.getChapterByAbsoluteNumber(
      snapshot.workCode,
      snapshot.absoluteChapterNumber,
    ),
  ]);
  if (!chapter) {
    return paneFromAvailability(
      snapshot,
      location,
      books,
      null,
      [],
      "chapter-unavailable",
    );
  }

  const verses = await repository.getVerses(
    snapshot.workCode,
    location.bookNumber,
    location.chapterNumber,
  );
  if (snapshot.requestedVerseNumber === null) {
    return paneFromAvailability(
      snapshot,
      location,
      books,
      chapter,
      verses,
      "available",
    );
  }

  const resolution = await repository.resolveVerse({
    workCode: snapshot.workCode,
    absoluteChapterNumber: snapshot.absoluteChapterNumber,
    requestedVerseNumber: snapshot.requestedVerseNumber,
  });
  assertResolutionRequest(resolution, snapshot);
  return resolvePaneFromResolution(
    snapshot,
    location,
    books,
    chapter,
    verses,
    resolution,
  );
}

function resolvePaneFromResolution(
  snapshot: HistoryPaneSnapshot,
  location: LocatedChapter,
  books: readonly Book[],
  chapter: Chapter,
  verses: readonly Verse[],
  resolution: VerseResolution,
): HistoryReplayPane {
  switch (resolution.status) {
    case "available":
      if (
        resolution.verse.verseNumber !== snapshot.requestedVerseNumber ||
        !verses.some(
          (verse) => verse.verseNumber === resolution.verse.verseNumber,
        )
      ) {
        throw new Error(
          "VerseResolution did not match the requested Verse in the loaded Chapter.",
        );
      }
      return paneFromAvailability(
        snapshot,
        location,
        books,
        chapter,
        verses,
        "available",
        resolution.verse.verseNumber,
      );
    case "verse-unavailable":
      return paneFromAvailability(
        snapshot,
        location,
        books,
        chapter,
        verses,
        "verse-unavailable",
      );
    case "chapter-unavailable":
      return paneFromAvailability(
        snapshot,
        location,
        books,
        null,
        [],
        "chapter-unavailable",
      );
    case "work-unavailable":
      return paneFromAvailability(
        snapshot,
        location,
        [],
        null,
        [],
        "work-unavailable",
      );
    case "invalid-request":
      return paneFromAvailability(
        snapshot,
        location,
        books,
        chapter,
        verses,
        "invalid-request",
      );
  }
}

export async function prepareHistoryReplay(
  repository: BibleRepository,
  value: unknown,
  current: {
    readonly left: CurrentHistoryPane;
    readonly right: CurrentHistoryPane;
  },
): Promise<HistoryReplayPreparation> {
  const validation = validateHistoryEntry(value);
  if (!validation.valid) {
    return {
      status: validation.reason,
      error: validation.error,
    };
  }

  try {
    const [left, right] = await Promise.all([
      preparePane(repository, validation.value.left, current.left),
      preparePane(repository, validation.value.right, current.right),
    ]);
    return {
      status: "ready",
      left,
      right,
      baseSide: validation.value.baseSide,
      candidate: validation.value.candidate,
    };
  } catch (error) {
    return { status: "repository-error", error };
  }
}
