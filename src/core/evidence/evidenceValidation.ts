import type { ResearchState } from "../research/ResearchTypes.js";
import { validateResearchState } from "../research/researchValidation.js";
import type {
  Evidence,
  EvidenceAdmissionDecision,
  EvidenceAdmissionJudgment,
  EvidenceDataset,
  EvidenceDecisionOutcome,
  EvidenceValidationResult,
} from "./EvidenceTypes.js";

const DATASET_KEYS = ["decisions", "evidence"];
const DECISION_KEYS = [
  "id",
  "observationId",
  "actorAttribution",
  "outcome",
];
const EVIDENCE_KEYS = ["id", "observationId", "establishingDecisionId"];
const JUDGMENT_KEYS = [
  "decisionId",
  "observationId",
  "actorAttribution",
  "outcome",
];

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

function invalid<T>(error: string): EvidenceValidationResult<T> {
  return { valid: false, error };
}

export function createEmptyEvidenceDataset(): EvidenceDataset {
  return Object.freeze({
    decisions: Object.freeze([]),
    evidence: Object.freeze([]),
  });
}

export function validateEvidenceDataset(
  value: unknown,
  researchState: ResearchState,
): EvidenceValidationResult<EvidenceDataset> {
  const research = validateResearchState(researchState);
  if (!research.valid) {
    return invalid(`ResearchState is invalid: ${research.error}`);
  }
  if (
    !isRecord(value) ||
    !hasExactKeys(value, DATASET_KEYS) ||
    !Array.isArray(value.decisions) ||
    !Array.isArray(value.evidence)
  ) {
    return invalid(
      "EvidenceDataset must contain exactly decisions and evidence arrays.",
    );
  }

  const observations = new Map(
    research.value.observations.map((observation) => [
      observation.id,
      observation,
    ]),
  );
  const decisionIds = new Set<string>();
  const evidenceIds = new Set<string>();
  const researchIdentityIds = new Set([
    ...research.value.runs.map((run) => run.id),
    ...research.value.observations.map((observation) => observation.id),
  ]);
  const decisions: EvidenceAdmissionDecision[] = [];

  for (const candidate of value.decisions) {
    const result = validateDecision(candidate, observations);
    if (!result.valid) return result;
    if (decisionIds.has(result.value.id)) {
      return invalid(
        `EvidenceDataset contains duplicate Decision id "${result.value.id}".`,
      );
    }
    if (researchIdentityIds.has(result.value.id)) {
      return invalid(
        `Decision id "${result.value.id}" duplicates another semantic identity.`,
      );
    }
    decisionIds.add(result.value.id);
    decisions.push(result.value);
  }

  const decisionById = new Map(
    decisions.map((decision) => [decision.id, decision]),
  );
  const chains = validateDecisionChains(decisions, decisionById);
  if (!chains.valid) return chains;

  const evidence: Evidence[] = [];
  const evidenceByObservation = new Map<string, Evidence>();
  for (const candidate of value.evidence) {
    const result = validateEvidence(candidate, observations, decisionById);
    if (!result.valid) return result;
    if (evidenceIds.has(result.value.id)) {
      return invalid(
        `EvidenceDataset contains duplicate Evidence id "${result.value.id}".`,
      );
    }
    if (researchIdentityIds.has(result.value.id) || decisionIds.has(result.value.id)) {
      return invalid(
        `Evidence id "${result.value.id}" duplicates another semantic identity.`,
      );
    }
    if (evidenceByObservation.has(result.value.observationId)) {
      return invalid(
        `Observation "${result.value.observationId}" has more than one Evidence record.`,
      );
    }
    evidenceIds.add(result.value.id);
    evidenceByObservation.set(result.value.observationId, result.value);
    evidence.push(result.value);
  }

  for (const [observationId, chain] of chains.value) {
    const artifact = evidenceByObservation.get(observationId);
    if (chain.firstAcceptedDecisionId === undefined) {
      if (artifact !== undefined) {
        return invalid(
          `Evidence for Observation "${observationId}" has no accepted Decision.`,
        );
      }
      continue;
    }
    if (artifact === undefined) {
      return invalid(
        `Accepted Decision history for Observation "${observationId}" has no Evidence record.`,
      );
    }
    if (artifact.establishingDecisionId !== chain.firstAcceptedDecisionId) {
      return invalid(
        `Evidence for Observation "${observationId}" does not reference its first accepted Decision.`,
      );
    }
  }

  for (const artifact of evidence) {
    if (!chains.value.has(artifact.observationId)) {
      return invalid(
        `Evidence for Observation "${artifact.observationId}" has no Decision history.`,
      );
    }
  }

  return {
    valid: true,
    value: Object.freeze({
      decisions: Object.freeze(decisions),
      evidence: Object.freeze(evidence),
    }),
  };
}

export function validateEvidenceDatasetEvolution(
  previousValue: unknown,
  proposedValue: unknown,
  researchState: ResearchState,
): EvidenceValidationResult<EvidenceDataset> {
  const previous = validateEvidenceDataset(previousValue, researchState);
  if (!previous.valid) {
    return invalid(`Acknowledged EvidenceDataset is invalid: ${previous.error}`);
  }
  const proposed = validateEvidenceDataset(proposedValue, researchState);
  if (!proposed.valid) return proposed;

  const proposedDecisions = new Map(
    proposed.value.decisions.map((decision) => [decision.id, decision]),
  );
  for (const decision of previous.value.decisions) {
    const retained = proposedDecisions.get(decision.id);
    if (retained === undefined || !sameDecision(decision, retained)) {
      return invalid(
        `Acknowledged Decision "${decision.id}" was removed or changed.`,
      );
    }
  }

  const proposedEvidence = new Map(
    proposed.value.evidence.map((artifact) => [artifact.id, artifact]),
  );
  for (const artifact of previous.value.evidence) {
    const retained = proposedEvidence.get(artifact.id);
    if (retained === undefined || !sameEvidence(artifact, retained)) {
      return invalid(
        `Established Evidence "${artifact.id}" was removed or changed.`,
      );
    }
  }

  return proposed;
}

export function proposeEvidenceAdmissionDecision(
  researchState: ResearchState,
  acknowledgedValue: unknown,
  judgmentValue: unknown,
): EvidenceValidationResult<EvidenceDataset> {
  const acknowledged = validateEvidenceDataset(
    acknowledgedValue,
    researchState,
  );
  if (!acknowledged.valid) {
    return invalid(
      `Acknowledged EvidenceDataset is invalid: ${acknowledged.error}`,
    );
  }
  const judgment = validateJudgment(judgmentValue);
  if (!judgment.valid) return judgment;
  const validatedResearch = validateResearchState(researchState);
  if (!validatedResearch.valid) {
    return invalid(`ResearchState is invalid: ${validatedResearch.error}`);
  }

  const observation = validatedResearch.value.observations.find(
    (candidate) => candidate.id === judgment.value.observationId,
  );
  if (observation === undefined) {
    return invalid(
      `Observation "${judgment.value.observationId}" is not an eligible source.`,
    );
  }

  const existingEvidence = acknowledged.value.evidence.find(
    (artifact) => artifact.observationId === observation.id,
  );
  const evidenceId = judgment.value.evidenceId;
  if (judgment.value.outcome === "ACCEPTED" && existingEvidence === undefined) {
    if (!hasNonWhitespace(evidenceId)) {
      return invalid(
        "A first ACCEPTED Decision requires a new Evidence identity.",
      );
    }
  } else if (evidenceId !== undefined) {
    return invalid(
      "An Evidence identity is only supplied when acceptance first establishes Evidence.",
    );
  }

  const effective = effectiveDecision(
    acknowledged.value.decisions,
    observation.id,
  );
  const decision: EvidenceAdmissionDecision = Object.freeze({
    id: judgment.value.decisionId,
    observationId: observation.id,
    actorAttribution: judgment.value.actorAttribution,
    outcome: judgment.value.outcome,
    ...(effective === undefined
      ? {}
      : { supersedesDecisionId: effective.id }),
  });
  const decisions = [...acknowledged.value.decisions, decision];
  let evidence = [...acknowledged.value.evidence];
  if (judgment.value.outcome === "ACCEPTED" && existingEvidence === undefined) {
    if (!hasNonWhitespace(evidenceId)) {
      return invalid(
        "A first ACCEPTED Decision requires a new Evidence identity.",
      );
    }
    evidence = [
      ...evidence,
      Object.freeze({
        id: evidenceId,
        observationId: observation.id,
        establishingDecisionId: decision.id,
      }),
    ];
  }
  const proposed = validateEvidenceDatasetEvolution(
    acknowledged.value,
    { decisions, evidence },
    validatedResearch.value,
  );
  return proposed.valid
    ? {
        valid: true,
        value: Object.freeze({
          decisions: proposed.value.decisions,
          evidence: proposed.value.evidence,
        }),
      }
    : proposed;
}

export function getEffectiveEvidenceAdmissionDecision(
  value: unknown,
  researchState: ResearchState,
  observationId: string,
): EvidenceValidationResult<EvidenceAdmissionDecision | undefined> {
  const dataset = validateEvidenceDataset(value, researchState);
  if (!dataset.valid) return dataset;
  if (!hasNonWhitespace(observationId)) {
    return invalid("Observation id must contain a non-whitespace character.");
  }
  const research = validateResearchState(researchState);
  if (!research.valid) {
    return invalid(`ResearchState is invalid: ${research.error}`);
  }
  if (!research.value.observations.some((item) => item.id === observationId)) {
    return invalid(`Observation "${observationId}" is not an eligible source.`);
  }
  return {
    valid: true,
    value: effectiveDecision(dataset.value.decisions, observationId),
  };
}

function validateDecision(
  value: unknown,
  observations: ReadonlyMap<string, unknown>,
): EvidenceValidationResult<EvidenceAdmissionDecision> {
  const supersedesDecisionId = isRecord(value)
    ? value.supersedesDecisionId
    : undefined;
  if (
    !isRecord(value) ||
    !hasExactKeys(value, DECISION_KEYS, ["supersedesDecisionId"]) ||
    !hasNonWhitespace(value.id) ||
    !hasNonWhitespace(value.observationId) ||
    !hasNonWhitespace(value.actorAttribution) ||
    !isOutcome(value.outcome) ||
    !observations.has(value.observationId)
  ) {
    return invalid(
      "EvidenceAdmissionDecision requires a unique id, eligible Observation, actor attribution, and explicit outcome.",
    );
  }
  const hasPredecessor = Object.hasOwn(value, "supersedesDecisionId");
  if (
    hasPredecessor &&
    !hasNonWhitespace(supersedesDecisionId)
  ) {
    return invalid(
      "supersedesDecisionId must be absent or a non-whitespace identity.",
    );
  }
  const canonicalPredecessorId =
    hasPredecessor && hasNonWhitespace(supersedesDecisionId)
      ? supersedesDecisionId
      : undefined;
  return {
    valid: true,
    value: Object.freeze({
      id: value.id,
      observationId: value.observationId,
      actorAttribution: value.actorAttribution,
      outcome: value.outcome,
      ...(canonicalPredecessorId === undefined
        ? {}
        : { supersedesDecisionId: canonicalPredecessorId }),
    }),
  };
}

function validateEvidence(
  value: unknown,
  observations: ReadonlyMap<string, unknown>,
  decisions: ReadonlyMap<string, EvidenceAdmissionDecision>,
): EvidenceValidationResult<Evidence> {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, EVIDENCE_KEYS) ||
    !hasNonWhitespace(value.id) ||
    !hasNonWhitespace(value.observationId) ||
    !hasNonWhitespace(value.establishingDecisionId) ||
    !observations.has(value.observationId)
  ) {
    return invalid(
      "Evidence requires an identity, one eligible source Observation, and one establishing Decision.",
    );
  }
  const establishingDecision = decisions.get(value.establishingDecisionId);
  if (
    establishingDecision === undefined ||
    establishingDecision.outcome !== "ACCEPTED" ||
    establishingDecision.observationId !== value.observationId
  ) {
    return invalid(
      "Evidence must reference an ACCEPTED establishing Decision for the same Observation.",
    );
  }
  return {
    valid: true,
    value: Object.freeze({
      id: value.id,
      observationId: value.observationId,
      establishingDecisionId: value.establishingDecisionId,
    }),
  };
}

function validateDecisionChains(
  decisions: readonly EvidenceAdmissionDecision[],
  decisionById: ReadonlyMap<string, EvidenceAdmissionDecision>,
): EvidenceValidationResult<
  ReadonlyMap<
    string,
    { readonly terminalDecisionId: string; readonly firstAcceptedDecisionId?: string }
  >
> {
  const byObservation = new Map<string, EvidenceAdmissionDecision[]>();
  const successorById = new Map<string, string>();
  for (const decision of decisions) {
    const chain = byObservation.get(decision.observationId) ?? [];
    chain.push(decision);
    byObservation.set(decision.observationId, chain);

    if (decision.supersedesDecisionId === undefined) continue;
    const predecessor = decisionById.get(decision.supersedesDecisionId);
    if (
      predecessor === undefined ||
      predecessor.observationId !== decision.observationId ||
      predecessor.id === decision.id
    ) {
      return invalid(
        `Decision "${decision.id}" has a missing, self, or cross-source predecessor.`,
      );
    }
    if (successorById.has(predecessor.id)) {
      return invalid(
        `Decision "${predecessor.id}" has more than one superseding successor.`,
      );
    }
    successorById.set(predecessor.id, decision.id);
  }

  const result = new Map<
    string,
    { terminalDecisionId: string; firstAcceptedDecisionId?: string }
  >();
  for (const [observationId, chain] of byObservation) {
    const roots = chain.filter(
      (decision) => decision.supersedesDecisionId === undefined,
    );
    if (roots.length !== 1) {
      return invalid(
        `Decision history for Observation "${observationId}" must have exactly one root.`,
      );
    }
    let current: EvidenceAdmissionDecision | undefined = roots[0];
    if (current === undefined) {
      return invalid(
        `Decision history for Observation "${observationId}" has no root.`,
      );
    }
    const visited = new Set<string>();
    let firstAcceptedDecisionId: string | undefined;
    let terminalDecisionId: string | undefined;
    while (current !== undefined) {
      if (visited.has(current.id)) {
        return invalid(
          `Decision history for Observation "${observationId}" contains a cycle.`,
        );
      }
      visited.add(current.id);
      if (
        firstAcceptedDecisionId === undefined &&
        current.outcome === "ACCEPTED"
      ) {
        firstAcceptedDecisionId = current.id;
      }
      const successorId = successorById.get(current.id);
      if (successorId === undefined) {
        terminalDecisionId = current.id;
        break;
      }
      current = decisionById.get(successorId);
    }
    if (visited.size !== chain.length) {
      return invalid(
        `Decision history for Observation "${observationId}" is disconnected or cyclic.`,
      );
    }
    if (terminalDecisionId === undefined) {
      return invalid(
        `Decision history for Observation "${observationId}" has no terminal Decision.`,
      );
    }
    result.set(observationId, {
      terminalDecisionId,
      ...(firstAcceptedDecisionId === undefined
        ? {}
        : { firstAcceptedDecisionId }),
    });
  }
  return { valid: true, value: result };
}

function validateJudgment(
  value: unknown,
): EvidenceValidationResult<EvidenceAdmissionJudgment> {
  const evidenceId = isRecord(value) ? value.evidenceId : undefined;
  if (
    !isRecord(value) ||
    !hasExactKeys(value, JUDGMENT_KEYS, ["evidenceId"]) ||
    !hasNonWhitespace(value.decisionId) ||
    !hasNonWhitespace(value.observationId) ||
    !hasNonWhitespace(value.actorAttribution) ||
    !isOutcome(value.outcome) ||
    (Object.hasOwn(value, "evidenceId") &&
      !hasNonWhitespace(evidenceId))
  ) {
    return invalid(
      "Admission judgment requires decision and Observation identities, actor attribution, and ACCEPTED or REJECTED outcome.",
    );
  }
  const canonicalEvidenceId =
    Object.hasOwn(value, "evidenceId") && hasNonWhitespace(evidenceId)
      ? evidenceId
      : undefined;
  return {
    valid: true,
    value: Object.freeze({
      decisionId: value.decisionId,
      observationId: value.observationId,
      actorAttribution: value.actorAttribution,
      outcome: value.outcome,
      ...(canonicalEvidenceId === undefined
        ? {}
        : { evidenceId: canonicalEvidenceId }),
    }),
  };
}

function effectiveDecision(
  decisions: readonly EvidenceAdmissionDecision[],
  observationId: string,
): EvidenceAdmissionDecision | undefined {
  const superseded = new Set(
    decisions.flatMap((decision) =>
      decision.supersedesDecisionId === undefined
        ? []
        : [decision.supersedesDecisionId],
    ),
  );
  return decisions.find(
    (decision) =>
      decision.observationId === observationId && !superseded.has(decision.id),
  );
}

function sameDecision(
  left: EvidenceAdmissionDecision,
  right: EvidenceAdmissionDecision,
): boolean {
  return (
    left.id === right.id &&
    left.observationId === right.observationId &&
    left.actorAttribution === right.actorAttribution &&
    left.outcome === right.outcome &&
    left.supersedesDecisionId === right.supersedesDecisionId
  );
}

function sameEvidence(left: Evidence, right: Evidence): boolean {
  return (
    left.id === right.id &&
    left.observationId === right.observationId &&
    left.establishingDecisionId === right.establishingDecisionId
  );
}

function isOutcome(value: unknown): value is EvidenceDecisionOutcome {
  return value === "ACCEPTED" || value === "REJECTED";
}
