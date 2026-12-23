import normalizationMap from "./normalization_map_v0.1.json" with { type: "json" };

export const FINGERPRINT_FIELDS = Object.freeze([
  "actorRole",
  "action",
  "target",
  "stateChange",
  "relationToPrevious",
] as const);

export type FingerprintField = (typeof FINGERPRINT_FIELDS)[number];
export type NormalizationState =
  | "MAPPED"
  | "IDENTITY_FALLBACK"
  | "UNRESOLVED"
  | "MISSING";
export type FieldMatch = "MATCH" | "DIFFERENT" | "UNRESOLVED" | "MISSING";
export type CandidateHeuristic =
  | "VERY_STRONG_CANDIDATE"
  | "STRONG_CANDIDATE"
  | "CANDIDATE"
  | "NO_AUTOMATIC_STEP_CANDIDATE";

export interface RawFingerprintStep {
  readonly stepId: string;
  readonly sourceRange: string;
  readonly sourceSummary: string;
  readonly actorRole: string;
  readonly action: string;
  readonly target: string;
  readonly stateChange: string;
  readonly relationToPrevious: string;
  readonly normalizationRationale: string;
}

export interface RawFingerprintRepresentation {
  readonly representationId: string;
  readonly passage: string;
  readonly isPrimary: true;
  readonly summary: string;
  readonly steps: readonly RawFingerprintStep[];
}

export type FingerprintResult<T> =
  | { readonly valid: true; readonly value: T }
  | { readonly valid: false; readonly error: string };

export interface NormalizedFingerprintValue {
  readonly raw: string | null | undefined;
  readonly normalized: string | null;
  readonly state: NormalizationState;
  readonly reason: string | null;
}

export interface NormalizedFingerprintStep {
  readonly raw: RawFingerprintStep;
  readonly fields: Readonly<Record<FingerprintField, NormalizedFingerprintValue>>;
}

export interface MatchProfile {
  readonly fields: Readonly<Record<FingerprintField, FieldMatch>>;
  readonly matchCount: number;
  readonly heuristic: CandidateHeuristic;
  readonly unresolvedFields: readonly FingerprintField[];
}

export interface StateChangeSequenceComparison {
  readonly field: "stateChange";
  readonly left: readonly NormalizedFingerprintValue[];
  readonly right: readonly NormalizedFingerprintValue[];
  readonly sharedOrderedPrefix: readonly string[];
  readonly inversionDetermination: "NOT_DETERMINED";
}

export interface FingerprintComparison {
  readonly left: {
    readonly raw: RawFingerprintRepresentation;
    readonly steps: readonly NormalizedFingerprintStep[];
  };
  readonly right: {
    readonly raw: RawFingerprintRepresentation;
    readonly steps: readonly NormalizedFingerprintStep[];
  };
  readonly stepCorrespondences: readonly {
    readonly leftStepId: string;
    readonly rightStepId: string;
    readonly profile: MatchProfile;
  }[];
  readonly unpairedLeftStepIds: readonly string[];
  readonly unpairedRightStepIds: readonly string[];
  readonly sequence: StateChangeSequenceComparison;
}

const STEP_FIELDS = [
  "stepId",
  "sourceRange",
  "sourceSummary",
  ...FINGERPRINT_FIELDS,
  "normalizationRationale",
] as const;
const MAPS: Readonly<Record<FingerprintField, Readonly<Record<string, string>>>> =
  normalizationMap;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasText(value: unknown): value is string {
  return typeof value === "string" && /\S/u.test(value);
}

function isRawStep(value: unknown): value is RawFingerprintStep {
  return (
    isRecord(value) &&
    STEP_FIELDS.every((field) => Object.hasOwn(value, field) && hasText(value[field]))
  );
}

export function validateFingerprintRepresentation(
  value: unknown,
): FingerprintResult<RawFingerprintRepresentation> {
  if (!isRecord(value)) {
    return { valid: false, error: "Fingerprint Representation must be an object." };
  }
  const { representationId, passage, isPrimary, summary, steps } = value;
  if (
    !["representationId", "passage", "isPrimary", "summary", "steps"].every(
      (field) => Object.hasOwn(value, field),
    ) ||
    !hasText(representationId) ||
    !hasText(passage) ||
    !hasText(summary) ||
    isPrimary !== true
  ) {
    return {
      valid: false,
      error: "Representation requires representationId, passage, summary and isPrimary=true.",
    };
  }
  if (!Array.isArray(steps) || steps.length < 3 || steps.length > 10) {
    return { valid: false, error: "Representation must contain 3-10 Steps." };
  }
  const rawSteps: RawFingerprintStep[] = [];
  const stepIds = new Set<string>();
  for (const [index, step] of steps.entries()) {
    const error = `steps[${index}] requires non-empty strings for ${STEP_FIELDS.join(", ")}.`;
    if (!isRecord(step)) {
      return { valid: false, error };
    }
    const {
      stepId, sourceRange, sourceSummary, actorRole, action, target,
      stateChange, relationToPrevious, normalizationRationale,
    } = step;
    const rawStep = {
      stepId, sourceRange, sourceSummary, actorRole, action, target,
      stateChange, relationToPrevious, normalizationRationale,
    };
    if (
      !STEP_FIELDS.every((field) => Object.hasOwn(step, field)) ||
      !isRawStep(rawStep)
    ) {
      return {
        valid: false,
        error,
      };
    }
    if (index === 0 && rawStep.relationToPrevious !== "START") {
      return { valid: false, error: "The first Step's relationToPrevious must be START." };
    }
    if (stepIds.has(rawStep.stepId)) {
      return { valid: false, error: `Duplicate stepId: ${rawStep.stepId}.` };
    }
    stepIds.add(rawStep.stepId);
    rawSteps.push(Object.freeze(rawStep));
  }
  return {
    valid: true,
    value: Object.freeze({
      representationId,
      passage,
      isPrimary,
      summary,
      steps: Object.freeze(rawSteps),
    }),
  };
}

export function normalizeFingerprintValue(
  field: FingerprintField,
  raw: string | null | undefined,
): NormalizedFingerprintValue {
  if (!FINGERPRINT_FIELDS.includes(field)) {
    throw new TypeError("Unsupported FingerprintField.");
  }
  if (raw !== null && raw !== undefined && typeof raw !== "string") {
    throw new TypeError(`${field} must be a string, null or undefined.`);
  }
  if (!hasText(raw)) {
    return Object.freeze({ raw, normalized: null, state: "MISSING", reason: null });
  }
  const map = MAPS[field];
  if (Object.hasOwn(map, raw)) {
    return Object.freeze({ raw, normalized: map[raw], state: "MAPPED", reason: null });
  }
  const conflict = normalizationMap.unresolved.find(
    (rule) => rule.field === field && rule.rawValues.includes(raw),
  );
  return Object.freeze({
    raw,
    normalized: raw,
    state: conflict ? "UNRESOLVED" : "IDENTITY_FALLBACK",
    reason: conflict?.reason ?? null,
  });
}

export function normalizeFingerprintStep(
  step: RawFingerprintStep,
): NormalizedFingerprintStep {
  const {
    stepId, sourceRange, sourceSummary, actorRole, action, target,
    stateChange, relationToPrevious, normalizationRationale,
  } = step;
  const raw = Object.freeze({
    stepId, sourceRange, sourceSummary, actorRole, action, target,
    stateChange, relationToPrevious, normalizationRationale,
  });
  return Object.freeze({
    raw,
    fields: Object.freeze({
      actorRole: normalizeFingerprintValue("actorRole", actorRole),
      action: normalizeFingerprintValue("action", action),
      target: normalizeFingerprintValue("target", target),
      stateChange: normalizeFingerprintValue("stateChange", stateChange),
      relationToPrevious: normalizeFingerprintValue("relationToPrevious", relationToPrevious),
    }),
  });
}

function compareField(
  field: FingerprintField,
  left: NormalizedFingerprintValue,
  right: NormalizedFingerprintValue,
): FieldMatch {
  if (left.state === "MISSING" || right.state === "MISSING") return "MISSING";
  // A conflict concerns distinct endpoints, not two occurrences of the same Raw value.
  if (
    left.raw !== right.raw &&
    normalizationMap.unresolved.some(
      (rule) =>
        rule.field === field &&
        typeof left.raw === "string" &&
        typeof right.raw === "string" &&
        rule.rawValues.includes(left.raw) &&
        rule.rawValues.includes(right.raw),
    )
  ) {
    return "UNRESOLVED";
  }
  return left.normalized === right.normalized ? "MATCH" : "DIFFERENT";
}

export function compareFingerprintSteps(
  left: NormalizedFingerprintStep,
  right: NormalizedFingerprintStep,
): MatchProfile {
  const match = (field: FingerprintField) =>
    compareField(field, left.fields[field], right.fields[field]);
  const fields = Object.freeze({
    actorRole: match("actorRole"),
    action: match("action"),
    target: match("target"),
    stateChange: match("stateChange"),
    relationToPrevious: match("relationToPrevious"),
  });
  const matchCount = FINGERPRINT_FIELDS.filter((field) => fields[field] === "MATCH").length;
  const heuristic: CandidateHeuristic =
    matchCount === 5 ? "VERY_STRONG_CANDIDATE" :
    matchCount === 4 ? "STRONG_CANDIDATE" :
    matchCount === 3 ? "CANDIDATE" : "NO_AUTOMATIC_STEP_CANDIDATE";
  return Object.freeze({
    fields,
    matchCount,
    heuristic,
    unresolvedFields: Object.freeze(
      FINGERPRINT_FIELDS.filter((field) => fields[field] === "UNRESOLVED"),
    ),
  });
}

export function compareStateChangeSequences(
  left: readonly NormalizedFingerprintStep[],
  right: readonly NormalizedFingerprintStep[],
): StateChangeSequenceComparison {
  const a = left.map((step) => step.fields.stateChange);
  const b = right.map((step) => step.fields.stateChange);
  const sharedOrderedPrefix: string[] = [];
  for (let index = 0; index < Math.min(a.length, b.length); index += 1) {
    if (compareField("stateChange", a[index], b[index]) !== "MATCH") break;
    const value = a[index].normalized;
    if (value === null) break;
    sharedOrderedPrefix.push(value);
  }
  return Object.freeze({
    field: "stateChange",
    left: Object.freeze(a),
    right: Object.freeze(b),
    sharedOrderedPrefix: Object.freeze(sharedOrderedPrefix),
    inversionDetermination: "NOT_DETERMINED",
  });
}

// FP-MVP-01 pairs Steps positionally by array index, not by semantic Step alignment.
export function compareFingerprintRepresentations(
  left: unknown,
  right: unknown,
): FingerprintResult<FingerprintComparison> {
  const a = validateFingerprintRepresentation(left);
  if (!a.valid) return { valid: false, error: `Left: ${a.error}` };
  const b = validateFingerprintRepresentation(right);
  if (!b.valid) return { valid: false, error: `Right: ${b.error}` };
  const leftSteps = a.value.steps.map(normalizeFingerprintStep);
  const rightSteps = b.value.steps.map(normalizeFingerprintStep);
  const pairedCount = Math.min(leftSteps.length, rightSteps.length);
  return {
    valid: true,
    value: Object.freeze({
      left: Object.freeze({ raw: a.value, steps: Object.freeze(leftSteps) }),
      right: Object.freeze({ raw: b.value, steps: Object.freeze(rightSteps) }),
      stepCorrespondences: Object.freeze(
        leftSteps.slice(0, pairedCount).map((step, index) => Object.freeze({
          leftStepId: step.raw.stepId,
          rightStepId: rightSteps[index].raw.stepId,
          profile: compareFingerprintSteps(step, rightSteps[index]),
        })),
      ),
      unpairedLeftStepIds: Object.freeze(
        leftSteps.slice(pairedCount).map((step) => step.raw.stepId),
      ),
      unpairedRightStepIds: Object.freeze(
        rightSteps.slice(pairedCount).map((step) => step.raw.stepId),
      ),
      sequence: compareStateChangeSequences(leftSteps, rightSteps),
    }),
  };
}
