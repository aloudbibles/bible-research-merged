import {
  restoreHistoryTimeline,
  type HistoryTimelineSnapshot,
} from "../../core/comparison-history/HistoryTimeline.js";
import type { HistoryTimelineState } from "../../core/comparison-history/HistoryTypes.js";
import { singleVerseRange } from "../../core/comparison-history/RequestedVerseRange.js";

export type HistoryPersistenceLoadResult =
  | { readonly status: "missing" }
  | {
      readonly status: "loaded";
      readonly timeline: HistoryTimelineState;
    };

export interface HistoryPersistencePort {
  load(): Promise<HistoryPersistenceLoadResult>;
  save(timeline: HistoryTimelineState): Promise<void>;
}

export type HistoryPersistenceFailureKind =
  | "unavailable"
  | "malformed"
  | "unsupported-version"
  | "read-failed"
  | "write-failed";

export class HistoryPersistenceError extends Error {
  constructor(
    readonly kind: HistoryPersistenceFailureKind,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "HistoryPersistenceError";
  }
}

export type HistoryTimelineValidationResult =
  | { readonly valid: true; readonly timeline: HistoryTimelineState }
  | {
      readonly valid: false;
      readonly reason: "invalid-timeline" | "invalid-entry" | "candidate-mismatch";
      readonly error: string;
    };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function migrateLegacyPane(value: unknown): unknown {
  if (!isRecord(value) ||
      Reflect.ownKeys(value).length !== 3 ||
      !Object.hasOwn(value, "workCode") ||
      !Object.hasOwn(value, "absoluteChapterNumber") ||
      !Object.hasOwn(value, "requestedVerseNumber")) return undefined;
  const { workCode, absoluteChapterNumber, requestedVerseNumber } = value;
  if (requestedVerseNumber !== null &&
      (typeof requestedVerseNumber !== "number" ||
        !Number.isSafeInteger(requestedVerseNumber) || requestedVerseNumber < 1)) return undefined;
  return {
    workCode,
    absoluteChapterNumber,
    requestedVerseRange: requestedVerseNumber === null ? null : singleVerseRange(requestedVerseNumber),
  };
}

export function migratePersistedHistoryV1(value: unknown): HistoryTimelineValidationResult {
  if (!isRecord(value) || !Array.isArray(value.entries)) {
    return { valid: false, reason: "invalid-timeline", error: "Legacy History timeline is malformed." };
  }
  // Only the two strictly shaped v1 panes are translated; the shared validator
  // still checks every entry field, candidate relation and timeline invariant.
  return validatePersistedHistoryTimeline({
    ...value,
    entries: value.entries.map((entry: unknown) => isRecord(entry) ? {
      ...entry,
      left: migrateLegacyPane(entry.left),
      right: migrateLegacyPane(entry.right),
    } : entry),
  });
}

export function validatePersistedHistoryTimeline(
  value: unknown,
): HistoryTimelineValidationResult {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value) ||
    Reflect.ownKeys(value).length !== 3 ||
    !Object.hasOwn(value, "entries") ||
    !Object.hasOwn(value, "cursor") ||
    !Object.hasOwn(value, "nextSequence")
  ) {
    return {
      valid: false,
      reason: "invalid-timeline",
      error: "History timeline fields are malformed or contain unsupported data.",
    };
  }

  const snapshot = value as HistoryTimelineSnapshot;
  if (!Array.isArray(snapshot.entries)) {
    return {
      valid: false,
      reason: "invalid-timeline",
      error: "History timeline entries must be an array.",
    };
  }

  const ids = new Set<string>();
  for (const entry of snapshot.entries) {
    if (
      typeof entry !== "object" ||
      entry === null ||
      typeof entry.id !== "string"
    ) {
      continue;
    }
    if (ids.has(entry.id)) {
      return {
        valid: false,
        reason: "invalid-timeline",
        error: `History timeline contains duplicate entry ID "${entry.id}".`,
      };
    }
    ids.add(entry.id);
  }

  return restoreHistoryTimeline(snapshot);
}
