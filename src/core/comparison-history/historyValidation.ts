import {
  applyCandidateChapterTransform,
  CANDIDATE_TRANSFORM_LABELS,
} from "../scripture/candidateChapterTransforms.js";
import { TOTAL_CHAPTERS } from "../scripture/standardBookStructure.js";
import { sameVerseRange } from "./RequestedVerseRange.js";
import type {
  HistoryCandidateSnapshot,
  HistoryCause,
  HistoryEntry,
  HistoryEntryValidationResult,
  HistoryPaneSide,
  HistoryPaneSnapshot,
  HistoryNavigationSource,
  CandidateConsistencyResult,
  RequestedVerseRange,
} from "./HistoryTypes.js";
import type {
  HistoryCandidateTransformLabel,
  LegacyCandidateTransformLabel,
} from "./HistoryTypes.js";

const ENTRY_KEYS = [
  "id",
  "sequence",
  "left",
  "right",
  "baseSide",
  "candidate",
  "cause",
  "createdAt",
] as const;
const PANE_KEYS = [
  "workCode",
  "absoluteChapterNumber",
  "requestedVerseRange",
] as const;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<string, unknown>,
  keys: readonly string[],
): boolean {
  const actualKeys = Reflect.ownKeys(value);
  return (
    actualKeys.length === keys.length &&
    keys.every((key) => Object.hasOwn(value, key)) &&
    actualKeys.every(
      (key) => typeof key === "string" && keys.includes(key),
    )
  );
}

function isPaneSide(value: unknown): value is HistoryPaneSide {
  return value === "left" || value === "right";
}

function isNavigationSource(
  value: unknown,
): value is HistoryNavigationSource {
  return (
    value === "book" ||
    value === "chapter" ||
    value === "absolute-chapter"
  );
}

function isLegacyCandidateTransformLabel(
  value: unknown,
): value is LegacyCandidateTransformLabel {
  return value === "447+n" || value === "644+n";
}

function isCandidateTransformLabel(
  value: unknown,
): value is HistoryCandidateTransformLabel {
  if (isLegacyCandidateTransformLabel(value)) {
    return true;
  }
  return CANDIDATE_TRANSFORM_LABELS.some((label) => label === value);
}

function isCanonicalChapterNumber(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 1 &&
    value <= TOTAL_CHAPTERS
  );
}

function isPositiveSafeInteger(value: unknown): value is number {
  return (
    typeof value === "number" &&
    Number.isSafeInteger(value) &&
    value > 0
  );
}

export function isRequestedVerseRange(value: unknown): value is RequestedVerseRange {
  return isRecord(value) &&
    hasExactKeys(value, ["verseStart", "verseEnd"]) &&
    isPositiveSafeInteger(value.verseStart) &&
    isPositiveSafeInteger(value.verseEnd) &&
    value.verseStart <= value.verseEnd;
}

export function isPaneSnapshot(value: unknown): value is HistoryPaneSnapshot {
  if (!isRecord(value) || !hasExactKeys(value, PANE_KEYS)) {
    return false;
  }

  return (
    typeof value.workCode === "string" &&
    value.workCode.trim().length > 0 &&
    isCanonicalChapterNumber(value.absoluteChapterNumber) &&
    (value.requestedVerseRange === null ||
      isRequestedVerseRange(value.requestedVerseRange))
  );
}

function isCandidateSnapshot(
  value: unknown,
): value is HistoryCandidateSnapshot {
  if (!isRecord(value) || typeof value.status !== "string") {
    return false;
  }

  switch (value.status) {
    case "none":
    case "in-place":
      return hasExactKeys(value, ["status"]);
    case "transform":
      return (
        hasExactKeys(value, ["status", "transform"]) &&
        isCandidateTransformLabel(value.transform)
      );
    default:
      return false;
  }
}

function isActiveCandidateSnapshot(
  value: unknown,
): value is Exclude<HistoryCandidateSnapshot, { readonly status: "none" }> {
  return (
    isCandidateSnapshot(value) &&
    (value.status === "in-place" || value.status === "transform")
  );
}

function isHistoryCause(value: unknown): value is HistoryCause {
  if (!isRecord(value) || typeof value.type !== "string") {
    return false;
  }

  switch (value.type) {
    case "initial":
    case "base-side-change":
    case "swap":
      return hasExactKeys(value, ["type"]);
    case "navigation":
      return (
        hasExactKeys(value, ["type", "side", "source"]) &&
        isPaneSide(value.side) &&
        isNavigationSource(value.source)
      );
    case "work-change":
    case "verse-selection":
    case "manual-target-override":
      return hasExactKeys(value, ["type", "side"]) && isPaneSide(value.side);
    case "candidate-navigation":
      return (
        hasExactKeys(value, ["type", "candidate"]) &&
        isActiveCandidateSnapshot(value.candidate)
      );
    default:
      return false;
  }
}

function isHistoryEntryShape(value: unknown): value is HistoryEntry {
  return (
    isRecord(value) &&
    hasExactKeys(value, ENTRY_KEYS) &&
    typeof value.id === "string" &&
    value.id.trim().length > 0 &&
    isPositiveSafeInteger(value.sequence) &&
    isPaneSnapshot(value.left) &&
    isPaneSnapshot(value.right) &&
    isPaneSide(value.baseSide) &&
    isCandidateSnapshot(value.candidate) &&
    isHistoryCause(value.cause) &&
    typeof value.createdAt === "string" &&
    value.createdAt.trim().length > 0
  );
}

export function validateCandidateConsistency(
  entry: Pick<
    HistoryEntry,
    "left" | "right" | "baseSide" | "candidate"
  >,
): CandidateConsistencyResult {
  const base = entry.baseSide === "left" ? entry.left : entry.right;
  const target = entry.baseSide === "left" ? entry.right : entry.left;

  if (entry.candidate.status === "none") {
    return { valid: true };
  }

  const targetChapter =
    entry.candidate.status === "in-place"
      ? base.absoluteChapterNumber
      : (() => {
          if (entry.candidate.transform === "447+n") {
            const rawModuloResult = (1189 + 447 + base.absoluteChapterNumber) % 1189;
            return ((rawModuloResult - 1) % 1189 + 1189) % 1189 + 1;
          }
          if (entry.candidate.transform === "644+n") {
            const rawValue = base.absoluteChapterNumber + 644;
            return ((rawValue - 1) % 1189 + 1189) % 1189 + 1;
          }
          const result = applyCandidateChapterTransform(
            entry.candidate.transform,
            base.absoluteChapterNumber,
          );
          return result.valid
            ? result.value.normalizedAbsoluteChapter
            : null;
        })();

  if (
    targetChapter !== target.absoluteChapterNumber ||
    !sameVerseRange(base.requestedVerseRange, target.requestedVerseRange)
  ) {
    return {
      valid: false,
      reason: "candidate-mismatch",
      error:
        "Active candidate target chapter and requested verse range must match the physical base candidate result.",
    };
  }

  return { valid: true };
}

export function validateHistoryEntry(
  value: unknown,
): HistoryEntryValidationResult {
  if (!isHistoryEntryShape(value)) {
    return {
      valid: false,
      reason: "invalid-entry",
      error: "HistoryEntry fields are malformed or contain unsupported data.",
    };
  }

  const consistency = validateCandidateConsistency(value);
  return consistency.valid ? { valid: true, value } : consistency;
}
