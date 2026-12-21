import type { CandidateTransformLabel } from "../scripture/candidateChapterTransforms.js";

export type HistoryPaneSide = "left" | "right";

export type LegacyCandidateTransformLabel = "447+n" | "644+n";
export type HistoryCandidateTransformLabel =
  | CandidateTransformLabel
  | LegacyCandidateTransformLabel;

export interface RequestedVerseRange {
  readonly verseStart: number;
  readonly verseEnd: number;
}

export interface HistoryPaneSnapshot {
  readonly workCode: string;
  readonly absoluteChapterNumber: number;
  readonly requestedVerseRange: RequestedVerseRange | null;
}

export type HistoryCandidateSnapshot =
  | { readonly status: "none" }
  | { readonly status: "in-place" }
  | {
      readonly status: "transform";
      readonly transform: HistoryCandidateTransformLabel;
    };

export type HistoryActiveCandidateSnapshot = Exclude<
  HistoryCandidateSnapshot,
  { readonly status: "none" }
>;

export type HistoryNavigationSource =
  | "book"
  | "chapter"
  | "absolute-chapter";

export type HistoryCause =
  | { readonly type: "initial" }
  | {
      readonly type: "navigation";
      readonly side: HistoryPaneSide;
      readonly source: HistoryNavigationSource;
    }
  | { readonly type: "work-change"; readonly side: HistoryPaneSide }
  | { readonly type: "verse-selection"; readonly side: HistoryPaneSide }
  | {
      readonly type: "candidate-navigation";
      readonly candidate: HistoryActiveCandidateSnapshot;
    }
  | {
      readonly type: "manual-target-override";
      readonly side: HistoryPaneSide;
    }
  | { readonly type: "base-side-change" }
  | { readonly type: "swap" };

export interface HistoryEntry {
  readonly id: string;
  readonly sequence: number;
  readonly left: HistoryPaneSnapshot;
  readonly right: HistoryPaneSnapshot;
  readonly baseSide: HistoryPaneSide;
  readonly candidate: HistoryCandidateSnapshot;
  readonly cause: HistoryCause;
  readonly createdAt: string;
}

export type HistoryEntryDraft = Omit<HistoryEntry, "sequence">;

export type HistoryEntryValidationResult =
  | { readonly valid: true; readonly value: HistoryEntry }
  | {
      readonly valid: false;
      readonly reason: "invalid-entry" | "candidate-mismatch";
      readonly error: string;
    };

export type CandidateConsistencyResult =
  | { readonly valid: true }
  | {
      readonly valid: false;
      readonly reason: "candidate-mismatch";
      readonly error: string;
    };

export type HistoryTimelinePushResult =
  | {
      readonly valid: true;
      readonly timeline: HistoryTimelineState;
      readonly entry: HistoryEntry;
    }
  | {
      readonly valid: false;
      readonly reason: "invalid-entry" | "candidate-mismatch";
      readonly error: string;
    };

export interface HistoryTimelineState {
  readonly entries: readonly HistoryEntry[];
  readonly cursor: number;
  readonly nextSequence: number;

  current(): HistoryEntry | null;
  canGoBack(): boolean;
  canGoForward(): boolean;
  push(entry: HistoryEntryDraft): HistoryTimelinePushResult;
  back(): HistoryTimelineState;
  forward(): HistoryTimelineState;
}
