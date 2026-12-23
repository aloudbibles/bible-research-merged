import { bookChapterToAbsoluteChapter } from "../scripture/chapterCoordinates.js";
import type {
  Observation,
  ResearchAnchor,
  ResearchRun,
  ResearchState,
  ResearchValidationResult,
  ScriptureLocationResearchAnchor,
} from "./ResearchTypes.js";

const RESEARCH_STATE_KEYS = ["runs", "observations"];
const RESEARCH_RUN_KEYS = ["id"];
const OBSERVATION_KEYS = ["id", "researchRunId", "content", "anchors"];
const SCRIPTURE_ANCHOR_KEYS = [
  "variant",
  "workCode",
  "bookNumber",
  "chapterNumber",
];
const OPTIONAL_SCRIPTURE_ANCHOR_KEYS = ["verseNumber", "endVerseNumber"];

function isRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<PropertyKey, unknown>,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
): boolean {
  const keys = Reflect.ownKeys(value);
  return (
    requiredKeys.every((key) => Object.hasOwn(value, key)) &&
    keys.length >= requiredKeys.length &&
    keys.every(
      (key) =>
        typeof key === "string" &&
        (requiredKeys.includes(key) || optionalKeys.includes(key)),
    )
  );
}

function hasNonWhitespace(value: unknown): value is string {
  return typeof value === "string" && /\S/u.test(value);
}

function isSafeInteger(value: unknown): value is number {
  return Number.isSafeInteger(value);
}

function invalid<T>(error: string): ResearchValidationResult<T> {
  return { valid: false, error };
}

export function createEmptyResearchState(): ResearchState {
  return Object.freeze({
    runs: Object.freeze([]),
    observations: Object.freeze([]),
  });
}

export function validateResearchRun(
  value: unknown,
): ResearchValidationResult<ResearchRun> {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, RESEARCH_RUN_KEYS) ||
    !hasNonWhitespace(value.id)
  ) {
    return invalid("ResearchRun must contain exactly one non-whitespace id.");
  }
  return {
    valid: true,
    value: Object.freeze({ id: value.id }),
  };
}

export function validateResearchAnchor(
  value: unknown,
): ResearchValidationResult<ResearchAnchor> {
  if (
    !isRecord(value) ||
    !hasExactKeys(
      value,
      SCRIPTURE_ANCHOR_KEYS,
      OPTIONAL_SCRIPTURE_ANCHOR_KEYS,
    ) ||
    value.variant !== "scripture-location" ||
    !hasNonWhitespace(value.workCode)
  ) {
    return invalid("ResearchAnchor must be a scripture-location value.");
  }

  const { bookNumber, chapterNumber, verseNumber, endVerseNumber } = value;
  const hasVerseNumber = Object.hasOwn(value, "verseNumber");
  const hasEndVerseNumber = Object.hasOwn(value, "endVerseNumber");
  if (
    (hasVerseNumber && verseNumber === undefined) ||
    (hasEndVerseNumber && endVerseNumber === undefined)
  ) {
    return invalid("Optional ResearchAnchor coordinates must be absent or valid integers.");
  }
  let canonicalVerseNumber: number | undefined;
  let canonicalEndVerseNumber: number | undefined;
  if (
    !isSafeInteger(bookNumber) ||
    !isSafeInteger(chapterNumber) ||
    !bookChapterToAbsoluteChapter(bookNumber, chapterNumber).valid
  ) {
    return invalid("ResearchAnchor has an invalid canonical Book or Chapter.");
  }
  if (hasVerseNumber) {
    if (!isSafeInteger(verseNumber) || verseNumber < 1) {
      return invalid(
        "ResearchAnchor verseNumber must be a positive safe integer.",
      );
    }
    canonicalVerseNumber = verseNumber;
  }
  if (hasEndVerseNumber) {
    if (
      !isSafeInteger(endVerseNumber) ||
      endVerseNumber < 1 ||
      canonicalVerseNumber === undefined ||
      endVerseNumber <= canonicalVerseNumber
    ) {
      return invalid(
        "ResearchAnchor endVerseNumber must be greater than a present verseNumber.",
      );
    }
    canonicalEndVerseNumber = endVerseNumber;
  }

  const anchor: ScriptureLocationResearchAnchor = {
    variant: "scripture-location",
    workCode: value.workCode,
    bookNumber,
    chapterNumber,
    ...(canonicalVerseNumber === undefined
      ? {}
      : { verseNumber: canonicalVerseNumber }),
    ...(canonicalEndVerseNumber === undefined
      ? {}
      : { endVerseNumber: canonicalEndVerseNumber }),
  };
  return { valid: true, value: Object.freeze(anchor) };
}

export function validateObservation(
  value: unknown,
): ResearchValidationResult<Observation> {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, OBSERVATION_KEYS) ||
    !hasNonWhitespace(value.id) ||
    !hasNonWhitespace(value.researchRunId) ||
    typeof value.content !== "string" ||
    !/\S/u.test(value.content) ||
    !Array.isArray(value.anchors)
  ) {
    return invalid(
      "Observation requires non-whitespace identity and ownership, non-whitespace content, and an anchor array.",
    );
  }

  const anchors: ResearchAnchor[] = [];
  const anchorKeys = new Set<string>();
  for (const candidate of value.anchors) {
    const result = validateResearchAnchor(candidate);
    if (!result.valid) return result;
    const key = researchAnchorKey(result.value);
    if (anchorKeys.has(key)) {
      return invalid("Observation contains duplicate equivalent ResearchAnchors.");
    }
    anchorKeys.add(key);
    anchors.push(result.value);
  }

  return {
    valid: true,
    value: Object.freeze({
      id: value.id,
      researchRunId: value.researchRunId,
      content: value.content,
      anchors: Object.freeze(anchors),
    }),
  };
}

export function validateResearchState(
  value: unknown,
): ResearchValidationResult<ResearchState> {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, RESEARCH_STATE_KEYS) ||
    !Array.isArray(value.runs) ||
    !Array.isArray(value.observations)
  ) {
    return invalid("ResearchState must contain exactly runs and observations arrays.");
  }

  const runs: ResearchRun[] = [];
  const runIds = new Set<string>();
  for (const candidate of value.runs) {
    const result = validateResearchRun(candidate);
    if (!result.valid) return result;
    if (runIds.has(result.value.id)) {
      return invalid(`ResearchState contains duplicate ResearchRun id "${result.value.id}".`);
    }
    runIds.add(result.value.id);
    runs.push(result.value);
  }

  const observations: Observation[] = [];
  const observationIds = new Set<string>();
  for (const candidate of value.observations) {
    const result = validateObservation(candidate);
    if (!result.valid) return result;
    if (observationIds.has(result.value.id)) {
      return invalid(
        `ResearchState contains duplicate Observation id "${result.value.id}".`,
      );
    }
    if (!runIds.has(result.value.researchRunId)) {
      return invalid(
        `Observation "${result.value.id}" does not belong to an existing ResearchRun.`,
      );
    }
    observationIds.add(result.value.id);
    observations.push(result.value);
  }

  return {
    valid: true,
    value: Object.freeze({
      runs: Object.freeze(runs),
      observations: Object.freeze(observations),
    }),
  };
}

export function researchAnchorsEquivalent(
  left: ResearchAnchor,
  right: ResearchAnchor,
): boolean {
  return researchAnchorKey(left) === researchAnchorKey(right);
}

function researchAnchorKey(anchor: ResearchAnchor): string {
  return JSON.stringify([
    anchor.variant,
    anchor.workCode,
    anchor.bookNumber,
    anchor.chapterNumber,
    anchor.verseNumber ?? null,
    anchor.endVerseNumber ?? null,
  ]);
}
