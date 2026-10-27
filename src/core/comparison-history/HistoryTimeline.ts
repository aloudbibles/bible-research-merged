import { validateHistoryEntry } from "./historyValidation.js";
import type {
  HistoryCause,
  HistoryEntry,
  HistoryEntryDraft,
  HistoryPaneSnapshot,
  HistoryPaneSide,
  HistoryTimelinePushResult,
  HistoryTimelineState,
} from "./HistoryTypes.js";

const ENTRY_DRAFT_KEYS = [
  "id",
  "left",
  "right",
  "baseSide",
  "candidate",
  "cause",
  "createdAt",
] as const;

function isHistoryEntryDraft(value: unknown): value is HistoryEntryDraft {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const keys = Reflect.ownKeys(value);
  return (
    keys.length === ENTRY_DRAFT_KEYS.length &&
    ENTRY_DRAFT_KEYS.every((key) => Object.hasOwn(value, key)) &&
    keys.every(
      (key) =>
        typeof key === "string" &&
        ENTRY_DRAFT_KEYS.some((expectedKey) => expectedKey === key),
    )
  );
}

function freezeCause(cause: HistoryCause): HistoryCause {
  if (cause.type === "candidate-navigation") {
    return Object.freeze({
      ...cause,
      candidate: Object.freeze({ ...cause.candidate }),
    });
  }
  return Object.freeze({ ...cause });
}

function freezeEntry(entry: HistoryEntry): HistoryEntry {
  const candidate = Object.freeze({ ...entry.candidate });
  return Object.freeze({
    ...entry,
    left: Object.freeze({ ...entry.left }),
    right: Object.freeze({ ...entry.right }),
    candidate,
    cause: freezeCause(entry.cause),
  });
}

export class HistoryTimeline implements HistoryTimelineState {
  readonly entries: readonly HistoryEntry[];
  readonly cursor: number;
  readonly nextSequence: number;

  private constructor(
    entries: readonly HistoryEntry[],
    cursor: number,
    nextSequence: number,
  ) {
    this.entries = Object.freeze([...entries]);
    this.cursor = cursor;
    this.nextSequence = nextSequence;
    Object.freeze(this);
  }

  static empty(): HistoryTimeline {
    return new HistoryTimeline([], -1, 1);
  }

  current(): HistoryEntry | null {
    return this.cursor < 0 ? null : this.entries[this.cursor] ?? null;
  }

  canGoBack(): boolean {
    return this.cursor > 0;
  }

  canGoForward(): boolean {
    return this.cursor >= 0 && this.cursor < this.entries.length - 1;
  }

  push(entry: HistoryEntryDraft): HistoryTimelinePushResult {
    if (!isHistoryEntryDraft(entry)) {
      return {
        valid: false,
        reason: "invalid-entry",
        error: "HistoryEntry draft fields are malformed or contain unsupported data.",
      };
    }

    if (
      !Number.isSafeInteger(this.nextSequence) ||
      this.nextSequence >= Number.MAX_SAFE_INTEGER
    ) {
      return {
        valid: false,
        reason: "invalid-entry",
        error: "History sequence has exceeded the safe integer range.",
      };
    }

    const nextEntry: HistoryEntry = {
      ...entry,
      sequence: this.nextSequence,
    };
    const validation = validateHistoryEntry(nextEntry);
    if (!validation.valid) {
      return validation;
    }

    const frozenEntry = freezeEntry(validation.value);
    const nextEntries = [
      ...this.entries.slice(0, this.cursor + 1),
      frozenEntry,
    ];
    const timeline = new HistoryTimeline(
      nextEntries,
      nextEntries.length - 1,
      this.nextSequence + 1,
    );

    return {
      valid: true,
      timeline,
      entry: frozenEntry,
    };
  }

  back(): HistoryTimeline {
    if (!this.canGoBack()) {
      return this;
    }
    return new HistoryTimeline(this.entries, this.cursor - 1, this.nextSequence);
  }

  forward(): HistoryTimeline {
    if (!this.canGoForward()) {
      return this;
    }
    return new HistoryTimeline(this.entries, this.cursor + 1, this.nextSequence);
  }
}

export function createHistoryTimeline(): HistoryTimeline {
  return HistoryTimeline.empty();
}

export type {
  HistoryCause,
  HistoryEntry,
  HistoryEntryDraft,
  HistoryPaneSnapshot,
  HistoryPaneSide,
  HistoryTimelineState,
};
