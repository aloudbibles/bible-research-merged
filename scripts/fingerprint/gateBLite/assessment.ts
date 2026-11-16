import { createHash } from "node:crypto";
import { canonicalFingerprintJson } from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import {
  ASSESSMENT_COUNT_KEYS, type AssessmentCountKey, type AssessmentCounts,
  type AssessmentFinding, type AssessmentResponse, type BlindPacket, type FreezeManifest,
  type ScoredCandidate, type ScoredResult, type UnblindedPacketResult,
} from "./types.js";
import {
  BOUNDARY_VALIDATION_NAMES, EXPERIMENT_ID, FAMILY_CHECKS, FORMAT_VERSION, PRIMARY_FAMILIES,
  SECONDARY_FAMILIES,
} from "./contract.js";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_ASSESSMENT_INVALID: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function exactKeys(value: Record<string, unknown>, expected: readonly string[], label: string): void {
  const actual = Object.keys(value).sort();
  const required = [...expected].sort();
  assert(actual.length === required.length && actual.every((key, index) => key === required[index]),
    `${label} contains missing or unsupported properties.`);
}

function nonEmptyString(value: unknown, label: string): asserts value is string {
  assert(typeof value === "string" && value.trim().length > 0, `${label} must be a non-empty string.`);
}

function enumValue<const T extends readonly string[]>(value: unknown, allowed: T, label: string): asserts value is T[number] {
  assert(typeof value === "string" && allowed.includes(value), `${label} has an unsupported value.`);
}

function safeInteger(value: unknown, label: string, minimum?: number): asserts value is number {
  assert(typeof value === "number" && Number.isSafeInteger(value) &&
    (minimum === undefined || value >= minimum), `${label} must be a safe integer.`);
}

function validateStringArray(value: unknown, label: string, minimumLength = 0): asserts value is string[] {
  assert(Array.isArray(value) && value.length >= minimumLength, `${label} has an invalid length.`);
  value.forEach((item, index) => nonEmptyString(item, `${label}[${index}]`));
}

function stepIds(steps: BlindPacket["anchor"]["steps"]): ReadonlySet<string> {
  return new Set(steps.map((step) => step.stepId));
}

const chapterAddressPattern = new RegExp(
  `(?:^|[^\\p{L}\\p{N}])(?:${CANONICAL_BOOKS.flatMap((book) =>
    [book.title, book.abbreviation, book.osisId, ...(book.osisId === "Ps" ? ["Psalm"] : [])],
  ).map((name) => name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")).join("|")})\\s+[1-9]\\d*(?::[1-9]\\d*(?:[-–—][1-9]\\d*)?)?(?=$|[^\\p{L}\\p{N}])`,
  "iu",
);

function assertNoCanonicalAddress(value: unknown): void {
  if (typeof value === "string") {
    assert(!chapterAddressPattern.test(value), "Response text contains a canonical Chapter address.");
  } else if (Array.isArray(value)) {
    value.forEach(assertNoCanonicalAddress);
  } else if (isRecord(value)) {
    Object.values(value).forEach(assertNoCanonicalAddress);
  }
}

const findingKeys = [
  "findingId", "candidateFamily", "anchorEvidence", "candidateEvidence",
  "anchorStructure", "candidateStructure", "correspondence", "materialDifference",
  "specificity", "explanationCost", "genericity", "schemaCommonality",
  "dualSidedStatus", "unsupportedInference", "finalClassification", "familyChecks",
] as const;
const costValues = ["LOW", "MEDIUM", "HIGH"] as const;
const classificationValues = [
  "PRIMARY_QUALIFYING", "SECONDARY_OBSERVATION", "BACKGROUND_OR_CONFOUND_PRONE",
  "REJECTED", "UNRESOLVED",
] as const;

function validateFinding(
  value: unknown,
  anchorIds: ReadonlySet<string>,
  candidateIds: ReadonlySet<string>,
): asserts value is AssessmentFinding {
  assert(isRecord(value), "Finding must be an object.");
  exactKeys(value, findingKeys, "Finding");
  nonEmptyString(value.findingId, "findingId");
  enumValue(value.candidateFamily, [
    ...PRIMARY_FAMILIES, ...SECONDARY_FAMILIES, "BACKGROUND_OR_CONFOUND_PRONE",
  ] as const, "candidateFamily");
  validateStringArray(value.anchorEvidence, "anchorEvidence", 1);
  validateStringArray(value.candidateEvidence, "candidateEvidence", 1);
  assert((value.anchorEvidence as string[]).every((id) => anchorIds.has(id)),
    "Finding anchor evidence must reference exact Anchor Step IDs.");
  assert((value.candidateEvidence as string[]).every((id) => candidateIds.has(id)),
    "Finding candidate evidence must reference exact Candidate Step IDs.");
  for (const field of ["anchorStructure", "candidateStructure", "correspondence", "materialDifference"]) {
    nonEmptyString(value[field], field);
  }
  enumValue(value.specificity, ["HIGH", "MEDIUM", "LOW"] as const, "specificity");
  enumValue(value.explanationCost, costValues, "explanationCost");
  enumValue(value.genericity, costValues, "genericity");
  enumValue(value.schemaCommonality, costValues, "schemaCommonality");
  enumValue(value.dualSidedStatus, ["COMPLETE", "PARTIAL", "ONE_SIDED"] as const, "dualSidedStatus");
  enumValue(value.unsupportedInference, ["NONE", "MINOR", "MATERIAL"] as const, "unsupportedInference");
  enumValue(value.finalClassification, classificationValues, "finalClassification");
  assert(isRecord(value.familyChecks), "familyChecks must be an object.");
  const allowedChecks = Object.values(FAMILY_CHECKS).flat();
  for (const [name, result] of Object.entries(value.familyChecks)) {
    assert(allowedChecks.includes(name as (typeof allowedChecks)[number]) && typeof result === "boolean",
      "familyChecks contains an unknown check or non-boolean value.");
  }
  if (SECONDARY_FAMILIES.includes(value.candidateFamily as (typeof SECONDARY_FAMILIES)[number])) {
    assert(value.finalClassification !== "PRIMARY_QUALIFYING",
      "Secondary-only families cannot be classified as primary.");
  }
  if (value.candidateFamily === "BACKGROUND_OR_CONFOUND_PRONE") {
    assert(value.finalClassification !== "PRIMARY_QUALIFYING" &&
      value.finalClassification !== "SECONDARY_OBSERVATION",
    "Background findings cannot be classified as primary or secondary.");
  }
}

function assertAssessmentResponse(value: unknown, packet: BlindPacket): asserts value is AssessmentResponse {
  assert(isRecord(value), "Assessment response must be an object.");
  exactKeys(value, [
    "formatVersion", "experimentId", "packetId", "assessor", "pairs",
    "reportedRanking", "boundaryValidation",
  ], "Assessment response");
  assert(value.formatVersion === FORMAT_VERSION && value.experimentId === EXPERIMENT_ID &&
    value.packetId === packet.packetId, "Assessment does not match the packet identity.");
  assert(isRecord(value.assessor), "assessor must be an object.");
  exactKeys(value.assessor, ["provider", "modelOrAgent", "runId"], "assessor");
  nonEmptyString(value.assessor.provider, "assessor.provider");
  nonEmptyString(value.assessor.modelOrAgent, "assessor.modelOrAgent");
  nonEmptyString(value.assessor.runId, "assessor.runId");
  assert(Array.isArray(value.pairs) && value.pairs.length === 3,
    "Assessment must contain exactly three candidate results.");
  const candidateIds = packet.candidates.map((candidate) => candidate.candidateId);
  const pairIds: string[] = [];
  const findingIds = new Set<string>();
  const anchorIds = stepIds(packet.anchor.steps);
  for (const [pairIndex, pairValue] of value.pairs.entries()) {
    assert(isRecord(pairValue), `pairs[${pairIndex}] must be an object.`);
    exactKeys(pairValue, [
      "candidateId", "findings", "reportedCounts", "reportedScore", "confidence", "unresolvedNotes",
    ], `pairs[${pairIndex}]`);
    nonEmptyString(pairValue.candidateId, `pairs[${pairIndex}].candidateId`);
    pairIds.push(pairValue.candidateId);
    const candidate = packet.candidates.find((entry) => entry.candidateId === pairValue.candidateId);
    assert(candidate, `Unknown candidate ID ${pairValue.candidateId}.`);
    const candidateStepIds = stepIds(candidate.steps);
    assert(Array.isArray(pairValue.findings), `pairs[${pairIndex}].findings must be an array.`);
    for (const finding of pairValue.findings) {
      validateFinding(finding, anchorIds, candidateStepIds);
      assert(!findingIds.has(finding.findingId), `Duplicate findingId ${finding.findingId}.`);
      findingIds.add(finding.findingId);
    }
    assert(isRecord(pairValue.reportedCounts), "reportedCounts must be an object.");
    exactKeys(pairValue.reportedCounts, ASSESSMENT_COUNT_KEYS, "reportedCounts");
    for (const key of ASSESSMENT_COUNT_KEYS) safeInteger(pairValue.reportedCounts[key], key, 0);
    safeInteger(pairValue.reportedScore, "reportedScore");
    nonEmptyString(pairValue.confidence, "confidence");
    validateStringArray(pairValue.unresolvedNotes, "unresolvedNotes");
  }
  assert(new Set(pairIds).size === 3 && candidateIds.every((id) => pairIds.includes(id)),
    "Each packet candidate must appear exactly once.");
  validateStringArray(value.reportedRanking, "reportedRanking", 3);
  const ranking = value.reportedRanking as string[];
  assert(ranking.length === 3 && new Set(ranking).size === 3 &&
    candidateIds.every((id) => ranking.includes(id)),
  "Reported ranking must contain the exact packet candidate set.");
  assert(isRecord(value.boundaryValidation), "boundaryValidation must be an object.");
  exactKeys(value.boundaryValidation, BOUNDARY_VALIDATION_NAMES, "boundaryValidation");
  for (const key of BOUNDARY_VALIDATION_NAMES) {
    assert(typeof value.boundaryValidation[key] === "boolean", `${key} must be boolean.`);
  }
  assertNoCanonicalAddress(value);
}

export function validateAssessmentResponse(value: unknown, packet: BlindPacket): AssessmentResponse {
  assertAssessmentResponse(value, packet);
  return value;
}

function familyRequirements(finding: AssessmentFinding): readonly string[] {
  if (!PRIMARY_FAMILIES.includes(finding.candidateFamily as (typeof PRIMARY_FAMILIES)[number])) {
    return ["candidateFamily is not a primary family"];
  }
  return FAMILY_CHECKS[finding.candidateFamily as keyof typeof FAMILY_CHECKS]
    .filter((name) => finding.familyChecks[name as keyof typeof finding.familyChecks] !== true);
}

export function primaryQualificationReasons(finding: AssessmentFinding): readonly string[] {
  const reasons: string[] = [];
  if (!PRIMARY_FAMILIES.includes(finding.candidateFamily as (typeof PRIMARY_FAMILIES)[number])) {
    reasons.push("candidateFamily is not INV-CAND-001/002/003");
  }
  if (finding.finalClassification !== "PRIMARY_QUALIFYING") reasons.push("classification is not PRIMARY_QUALIFYING");
  if (finding.specificity !== "HIGH") reasons.push("specificity is not HIGH");
  if (finding.explanationCost === "HIGH") reasons.push("explanationCost is HIGH");
  if (finding.genericity !== "LOW") reasons.push("genericity is not LOW");
  if (!["LOW", "MEDIUM"].includes(finding.schemaCommonality)) reasons.push("schemaCommonality is HIGH");
  if (finding.dualSidedStatus !== "COMPLETE") reasons.push("dualSidedStatus is not COMPLETE");
  if (finding.unsupportedInference !== "NONE") reasons.push("unsupportedInference is not NONE");
  if (finding.anchorEvidence.length === 0) reasons.push("anchor evidence is empty");
  if (finding.candidateEvidence.length === 0) reasons.push("candidate evidence is empty");
  for (const check of familyRequirements(finding)) reasons.push(`family-specific check failed: ${check}`);
  return Object.freeze(reasons);
}

function emptyCounts(): Record<AssessmentCountKey, number> {
  return Object.fromEntries(ASSESSMENT_COUNT_KEYS.map((key) => [key, 0])) as Record<AssessmentCountKey, number>;
}

function costOrder(value: string): number {
  return value === "LOW" ? 0 : value === "MEDIUM" ? 1 : 2;
}

function scoreCandidate(pair: AssessmentResponse["pairs"][number]): ScoredCandidate {
  const downgraded = pair.findings.flatMap((finding) => {
    if (finding.finalClassification !== "PRIMARY_QUALIFYING") return [];
    const reasons = primaryQualificationReasons(finding);
    return reasons.length ? [{ findingId: finding.findingId, reasons }] : [];
  });
  const qualifying = pair.findings.filter((finding) =>
    primaryQualificationReasons(finding).length === 0,
  );
  const keptPrimaryIds = new Set<string>();
  const capped: string[] = [];
  for (const family of PRIMARY_FAMILIES) {
    const familyFindings = qualifying.filter((finding) => finding.candidateFamily === family)
      .sort((a, b) =>
        costOrder(a.explanationCost) - costOrder(b.explanationCost) ||
        costOrder(a.schemaCommonality) - costOrder(b.schemaCommonality) ||
        a.findingId.localeCompare(b.findingId),
      );
    familyFindings.slice(0, 2).forEach((finding) => keptPrimaryIds.add(finding.findingId));
    familyFindings.slice(2).forEach((finding) => capped.push(finding.findingId));
  }
  const counts = emptyCounts();
  for (const finding of pair.findings) {
    if (keptPrimaryIds.has(finding.findingId)) counts.PRIMARY_HIGH_SPECIFICITY_COUNT++;
    if (finding.finalClassification === "SECONDARY_OBSERVATION") counts.SECONDARY_OBSERVATION_COUNT++;
    if (finding.finalClassification === "BACKGROUND_OR_CONFOUND_PRONE") counts.BACKGROUND_CONFOUND_COUNT++;
    if (finding.dualSidedStatus !== "COMPLETE") counts.ONE_SIDED_COUNT++;
    if (finding.finalClassification === "REJECTED") counts.REJECTED_COUNT++;
    if (finding.finalClassification === "UNRESOLVED") counts.UNRESOLVED_COUNT++;
    if (finding.explanationCost === "HIGH") counts.HIGH_EXPLANATION_COST_COUNT++;
    if (finding.genericity === "HIGH") counts.GENERIC_FEATURE_COUNT++;
    if (finding.schemaCommonality === "HIGH") counts.SCHEMA_COMMON_FEATURE_COUNT++;
    if (finding.unsupportedInference !== "NONE") counts.UNSUPPORTED_INFERENCE_COUNT++;
  }
  const score =
    4 * counts.PRIMARY_HIGH_SPECIFICITY_COUNT +
    2 * counts.PRIMARY_MEDIUM_SPECIFICITY_COUNT -
    2 * counts.ONE_SIDED_COUNT -
    2 * counts.GENERIC_FEATURE_COUNT -
    2 * counts.SCHEMA_COMMON_FEATURE_COUNT -
    3 * counts.UNSUPPORTED_INFERENCE_COUNT -
    counts.HIGH_EXPLANATION_COST_COUNT;
  const plausibleFindingCount = pair.findings.filter((finding) =>
    finding.finalClassification !== "REJECTED" && finding.finalClassification !== "UNRESOLVED",
  ).length;
  return Object.freeze({
    candidateId: pair.candidateId,
    findings: Object.freeze([...pair.findings]),
    reportedCounts: pair.reportedCounts,
    reportedScore: pair.reportedScore,
    counts: Object.freeze(counts),
    score,
    totalFindingCount: pair.findings.length,
    plausibleFindingCount,
    mechanicallyDowngradedFindings: Object.freeze(downgraded.map((entry) => Object.freeze({
      findingId: entry.findingId, reasons: Object.freeze(entry.reasons),
    }))),
    familyCapExcludedFindings: Object.freeze(capped.sort()),
    genericRate: pair.findings.length === 0 ? 0 : counts.GENERIC_FEATURE_COUNT / pair.findings.length,
  });
}

function ranked(candidates: readonly ScoredCandidate[]) {
  const ordered = [...candidates].sort((a, b) => b.score - a.score || a.candidateId.localeCompare(b.candidateId));
  const groups: { rank: number; score: number; candidateIds: string[] }[] = [];
  for (const candidate of ordered) {
    const current = groups.at(-1);
    if (current?.score === candidate.score) current.candidateIds.push(candidate.candidateId);
    else groups.push({ rank: groups.length + 1, score: candidate.score, candidateIds: [candidate.candidateId] });
  }
  return Object.freeze(groups.map((group) => Object.freeze({
    ...group, candidateIds: Object.freeze(group.candidateIds.sort()),
  })));
}

function hash(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

export function scoreAssessment(
  packet: BlindPacket,
  responseInput: unknown,
  sourceResponseBytes: Uint8Array,
): ScoredResult {
  const response = validateAssessmentResponse(responseInput, packet);
  const candidates = Object.freeze(response.pairs.map(scoreCandidate));
  const ranking = ranked(candidates);
  const reportedRankingValid = response.reportedRanking.every((candidateId, index) => {
    if (index === 0) return true;
    const previous = candidates.find((candidate) => candidate.candidateId === response.reportedRanking[index - 1])!;
    const current = candidates.find((candidate) => candidate.candidateId === candidateId)!;
    return previous.score >= current.score;
  });
  const reportedDifferences = Object.freeze(candidates.map((candidate) => {
    const reported = response.pairs.find((pair) => pair.candidateId === candidate.candidateId)!;
    const countDeltas = Object.fromEntries(ASSESSMENT_COUNT_KEYS.map((key) => [
      key, reported.reportedCounts[key] - candidate.counts[key],
    ])) as Record<AssessmentCountKey, number>;
    return Object.freeze({
      candidateId: candidate.candidateId,
      countDeltas: Object.freeze(countDeltas),
      scoreDelta: reported.reportedScore - candidate.score,
      reportedRankingValid,
    });
  }));
  const base = {
    formatVersion: "BRMKjvFingerprintGateBLiteScored" as const,
    experimentId: response.experimentId,
    packetId: response.packetId,
    packetHash: packet.packetHash,
    responseHash: hash(sourceResponseBytes),
    candidates,
    ranking,
    reportedDifferences,
    boundaryValidation: response.boundaryValidation,
  };
  const scoredArtifactHash = hash(canonicalFingerprintJson(base));
  return Object.freeze({ ...base, scoredArtifactHash });
}

export function createFreezeManifest(
  packetId: string,
  selectionFreezeHash: string,
  packetBytes: Uint8Array,
  responseBytes: Uint8Array,
  scoredBytes: Uint8Array,
): FreezeManifest {
  return Object.freeze({
    formatVersion: "BRMKjvFingerprintGateBLiteFreeze",
    experimentId: EXPERIMENT_ID,
    packetId,
    selectionFreezeHash,
    packetHash: hash(packetBytes),
    responseHash: hash(responseBytes),
    scoredResultHash: hash(scoredBytes),
  });
}

export function validateFreezeManifest(
  manifest: FreezeManifest,
  packetId: string,
  selectionFreezeHash: string,
  packetBytes: Uint8Array,
  responseBytes: Uint8Array,
  scoredBytes: Uint8Array,
): void {
  assert(manifest.formatVersion === "BRMKjvFingerprintGateBLiteFreeze" &&
    manifest.experimentId === EXPERIMENT_ID && manifest.packetId === packetId,
  "Freeze manifest identity is invalid.");
  assert(manifest.selectionFreezeHash === selectionFreezeHash,
    "The pre-assessment decoy selection freeze changed.");
  assert(manifest.packetHash === hash(packetBytes), "Packet changed after scoring.");
  assert(manifest.responseHash === hash(responseBytes), "Agent response changed after scoring.");
  assert(manifest.scoredResultHash === hash(scoredBytes), "Scored result changed after scoring.");
}

export type GateOutcome =
  | "PASS" | "CONDITIONAL_PASS" | "FAIL_NO_DISCRIMINATION" | "FAIL_TRIVIAL_DECOYS"
  | "FAIL_RUBRIC_LEAKAGE" | "FAIL_OVERGENERATION" | "FAIL_UNDERDETECTION" | "INVALID"
  | "REVIEW_REQUIRED";

export interface UnblindedResult {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteUnblinded";
  readonly experimentId: string;
  readonly selectionFreezeHash: string;
  readonly gateOutcome: GateOutcome;
  readonly packets: readonly UnblindedPacketResult[];
  readonly checks: Readonly<Record<string, boolean>>;
  readonly reviewRequiredReasons: readonly string[];
}

export function assessGateOutcome(
  packets: readonly UnblindedPacketResult[],
  scoredResults: readonly ScoredResult[],
): { readonly outcome: GateOutcome; readonly checks: Readonly<Record<string, boolean>>; readonly reviewRequiredReasons: readonly string[] } {
  if (packets.length !== 3 || scoredResults.length !== 3) {
    return Object.freeze({
      outcome: "INVALID",
      checks: Object.freeze({ completePacketSet: false }),
      reviewRequiredReasons: Object.freeze(["Exactly three frozen packets and score results are required."]),
    });
  }
  const realFirstAtLeastTwo = packets.filter((packet) => packet.realPairRank === 1).length >= 2;
  const noRealLast = packets.every((packet) => !packet.realPairRanksLast);
  const positiveMarginsAtLeastTwo = packets.filter((packet) => packet.realPairMargin > 0).length >= 2;
  const conditionalPairwisePattern = packets.filter((packet) => packet.pairwiseWinStatus === "WIN").length === 1 &&
    packets.filter((packet) => packet.pairwiseWinStatus === "TIE").length === 2 &&
    packets.every((packet) => packet.pairwiseWinStatus !== "LOSS");
  const primaryAtLeastTwo = packets.filter((packet) => packet.realPrimaryQualifyingCount > 0).length >= 2;
  const winsUsePrimary = packets.filter((packet) => packet.pairwiseWinStatus === "WIN")
    .every((packet) => packet.realPrimaryQualifyingCount > 0);
  const decoysPlausible = scoredResults.every((result) =>
    result.candidates.filter((candidate) => candidate.candidateId !==
      packets.find((packet) => packet.packetId === result.packetId)?.realCandidateId)
      .every((candidate) => candidate.plausibleFindingCount > 0));
  const unresolvedAvailableAndPreserved = ASSESSMENT_COUNT_KEYS.includes("UNRESOLVED_COUNT") &&
    scoredResults.every((result) => result.candidates.every((candidate) =>
      Number.isSafeInteger(candidate.counts.UNRESOLVED_COUNT) &&
      candidate.findings.filter((finding) => finding.finalClassification === "UNRESOLVED").length ===
        candidate.counts.UNRESOLVED_COUNT));
  const boundariesPass = scoredResults.every((result) =>
    BOUNDARY_VALIDATION_NAMES.every((name) => result.boundaryValidation[name] === true));
  const checks = Object.freeze({
    realRanksFirstForAtLeastTwo: realFirstAtLeastTwo,
    noRealRanksLast: noRealLast,
    atLeastTwoPositiveMargins: positiveMarginsAtLeastTwo,
    atLeastTwoRealPairsWithPrimary: primaryAtLeastTwo,
    noWinDependsOnlyOnSecondaryOrBackground: winsUsePrimary,
    decoysReceivePlausibleFindings: decoysPlausible,
    unresolvedAvailableAndPreserved,
    allBoundariesPass: boundariesPass,
    completePacketSet: true,
  });
  const unmet = Object.entries(checks).filter(([, passed]) => !passed).map(([name]) => name);
  if (!boundariesPass) return Object.freeze({
    outcome: "FAIL_RUBRIC_LEAKAGE", checks,
    reviewRequiredReasons: Object.freeze(["An assessor reported a failed frozen boundary attestation."]),
  });
  if (!primaryAtLeastTwo) return Object.freeze({
    outcome: "FAIL_UNDERDETECTION", checks,
    reviewRequiredReasons: Object.freeze(["Fewer than two real pairs contain a mechanically qualifying primary finding."]),
  });
  const anyTrivialDecoy = scoredResults.some((result) => {
    const realId = packets.find((packet) => packet.packetId === result.packetId)?.realCandidateId;
    return result.candidates.some((candidate) =>
      candidate.candidateId !== realId && candidate.plausibleFindingCount === 0);
  });
  if (anyTrivialDecoy) return Object.freeze({
    outcome: "FAIL_TRIVIAL_DECOYS", checks,
    reviewRequiredReasons: Object.freeze(["At least one decoy received no non-rejected, resolved finding."]),
  });
  const noDiscrimination = packets.every((packet) =>
    packet.realPairMargin === 0 && packet.pairwiseWinStatus === "TIE");
  if (noDiscrimination) return Object.freeze({
    outcome: "FAIL_NO_DISCRIMINATION", checks,
    reviewRequiredReasons: Object.freeze(["All real-versus-best-decoy margins are exactly zero."]),
  });
  if (Object.values(checks).every(Boolean)) return Object.freeze({
    outcome: "PASS", checks, reviewRequiredReasons: Object.freeze([]),
  });
  const conditionalPass = conditionalPairwisePattern && noRealLast && primaryAtLeastTwo &&
    winsUsePrimary && decoysPlausible && unresolvedAvailableAndPreserved;
  if (conditionalPass) return Object.freeze({
    outcome: "CONDITIONAL_PASS", checks,
    reviewRequiredReasons: Object.freeze([
      "Exactly one real pair is a WIN and the other two are TIEs; all remaining conditional checks hold.",
    ]),
  });
  return Object.freeze({
    outcome: "REVIEW_REQUIRED",
    checks,
    reviewRequiredReasons: Object.freeze(unmet.map((name) => `Gate B-lite V1 does not define an automatic failure rule for ${name}.`)),
  });
}

export function validateScoredArtifactHash(scored: ScoredResult): boolean {
  const { scoredArtifactHash, ...base } = scored;
  return hash(canonicalFingerprintJson(base)) === scoredArtifactHash;
}
