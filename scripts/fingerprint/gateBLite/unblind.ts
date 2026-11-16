import { createHash } from "node:crypto";
import { canonicalFingerprintJson } from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import {
  assessGateOutcome, validateFreezeManifest, validateScoredArtifactHash,
} from "./assessment.js";
import { EXPERIMENT_ID } from "./contract.js";
import type {
  BlindPacket, FreezeManifest, PrivateMapping, PrivatePacketMapping, ScoredCandidate,
  ScoredResult, SelectionFreezeManifest, UnblindedPacketResult,
} from "./types.js";

export interface FrozenPacketArtifacts {
  readonly packet: BlindPacket;
  readonly packetBytes: Uint8Array;
  readonly responseBytes: Uint8Array;
  readonly scored: ScoredResult;
  readonly scoredBytes: Uint8Array;
  readonly freeze: FreezeManifest;
}

export interface UnblindInputs {
  readonly privateMap: PrivateMapping;
  readonly privateMapBytes: Uint8Array;
  readonly selection: unknown;
  readonly selectionBytes: Uint8Array;
  readonly exclusions: unknown;
  readonly exclusionsBytes: Uint8Array;
  readonly selectionFreeze: SelectionFreezeManifest;
  readonly selectionFreezeBytes: Uint8Array;
  readonly packets: readonly FrozenPacketArtifacts[];
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_UNBLIND_REJECTED: ${message}`);
}

function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function parseSame(bytes: Uint8Array, value: unknown, label: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    throw new Error(`KJV_GATE_B_LITE_UNBLIND_REJECTED: ${label} bytes are invalid JSON.`, { cause: error });
  }
  assert(canonicalFingerprintJson(parsed) === canonicalFingerprintJson(value),
    `${label} in-memory value differs from its frozen bytes.`);
}

function validateSelectionFreeze(input: UnblindInputs): void {
  const { selectionFreeze: manifest } = input;
  assert(manifest.formatVersion === "BRMKjvFingerprintGateBLiteSelectionFreeze" &&
    manifest.experimentId === EXPERIMENT_ID && manifest.seed === input.privateMap.seed,
  "Pre-assessment selection freeze identity is invalid.");
  assert(manifest.selectionHash === hash(input.selectionBytes), "Decoy selection changed after preparation.");
  assert(manifest.exclusionHash === hash(input.exclusionsBytes), "Exclusion artifact changed after preparation.");
  assert(manifest.privateMapHash === hash(input.privateMapBytes), "Private real/decoy mapping changed after preparation.");
  assert(manifest.packetHashes && Object.keys(manifest.packetHashes).length === 3,
    "Pre-assessment packet freeze is incomplete.");
  assert(input.privateMap.experimentId === EXPERIMENT_ID && input.privateMap.packets.length === 3,
    "Private mapping is incomplete.");
  parseSame(input.privateMapBytes, input.privateMap, "Private mapping");
  parseSame(input.selectionBytes, input.selection, "Selection");
  parseSame(input.exclusionsBytes, input.exclusions, "Exclusion artifact");
}

export function unblindPacket(
  mapping: PrivatePacketMapping,
  scored: ScoredResult,
): UnblindedPacketResult {
  assert(mapping.packetId === scored.packetId && scored.candidates.length === 3,
    "Private mapping and scored result are incomplete or mismatched.");
  const mappingIds = mapping.candidates.map((candidate) => candidate.candidateId).sort();
  const scoredIds = scored.candidates.map((candidate) => candidate.candidateId).sort();
  assert(mappingIds.length === 3 && mappingIds.every((id, index) => id === scoredIds[index]),
    "Private mapping and scored candidate sets differ.");
  const realMapping = mapping.candidates.find((candidate) => candidate.role === "REAL");
  assert(realMapping && mapping.candidates.filter((candidate) => candidate.role.startsWith("DECOY")).length === 2,
    "Private mapping must contain one real and two decoy identities.");
  const real = scored.candidates.find((candidate) => candidate.candidateId === realMapping.candidateId)!;
  const decoys = scored.candidates.filter((candidate) => candidate.candidateId !== realMapping.candidateId);
  const group = scored.ranking.find((entry) => entry.candidateIds.includes(real.candidateId));
  const lastGroup = scored.ranking.at(-1);
  assert(group, "Real candidate is missing from score ranking.");
  const bestDecoyScore = Math.max(...decoys.map((candidate) => candidate.score));
  const bestDecoys = decoys.filter((candidate) => candidate.score === bestDecoyScore)
    .sort((a, b) => a.candidateId.localeCompare(b.candidateId));
  const rate = (candidate: ScoredCandidate) => candidate.genericRate;
  return Object.freeze({
    packetId: scored.packetId,
    realCandidateId: real.candidateId,
    realCandidateIdentity: Object.freeze({ ...realMapping.coordinate }),
    decoyCandidateIds: Object.freeze(decoys.map((candidate) => candidate.candidateId).sort()),
    decoyIdentities: Object.freeze(decoys.map((candidate) => {
      const identity = mapping.candidates.find((entry) => entry.candidateId === candidate.candidateId)!;
      assert(identity.role === "DECOY_A" || identity.role === "DECOY_B",
        "A decoy candidate has an invalid private role.");
      return Object.freeze({
        candidateId: candidate.candidateId,
        role: identity.role,
        coordinate: Object.freeze({ ...identity.coordinate }),
      });
    }).sort((a, b) => a.candidateId.localeCompare(b.candidateId))),
    realPairRank: group.rank,
    realPairRanksLast: Boolean(lastGroup && lastGroup.rank > 1 &&
      lastGroup.candidateIds.includes(real.candidateId)),
    realPairScore: real.score,
    bestDecoyScore,
    realPairMargin: real.score - bestDecoyScore,
    realPrimaryQualifyingCount: real.counts.PRIMARY_HIGH_SPECIFICITY_COUNT,
    bestDecoyPrimaryQualifyingCount: Math.max(...decoys.map((candidate) =>
      candidate.counts.PRIMARY_HIGH_SPECIFICITY_COUNT)),
    bestDecoyGenericRates: Object.freeze(bestDecoys.map((candidate) => Object.freeze({
      candidateId: candidate.candidateId, rate: rate(candidate),
    }))),
    realGenericRate: rate(real),
    unresolvedCounts: Object.freeze(Object.fromEntries(scored.candidates.map((candidate) =>
      [candidate.candidateId, candidate.counts.UNRESOLVED_COUNT]))),
    pairwiseWinStatus: real.score > bestDecoyScore ? "WIN"
      : real.score === bestDecoyScore ? "TIE" : "LOSS",
  });
}

export function unblindFrozenPackets(input: UnblindInputs) {
  validateSelectionFreeze(input);
  assert(input.packets.length === 3, "Exactly three frozen scored packets are required.");
  assert(new Set(input.packets.map((entry) => entry.packet.packetId)).size === 3,
    "Frozen packet set contains duplicates.");
  const results: UnblindedPacketResult[] = [];
  for (const artifacts of input.packets) {
    const { packet, scored, freeze } = artifacts;
    const mapping = input.privateMap.packets.find((entry) => entry.packetId === packet.packetId);
    assert(mapping, `Private mapping missing ${packet.packetId}.`);
    const expectedPacketHash = input.selectionFreeze.packetHashes[packet.packetId];
    assert(expectedPacketHash && expectedPacketHash === hash(artifacts.packetBytes),
      `Packet ${packet.packetId} differs from its pre-assessment freeze.`);
    const selectionFreezeHash = hash(input.selectionFreezeBytes);
    validateFreezeManifest(
      freeze, packet.packetId, selectionFreezeHash,
      artifacts.packetBytes, artifacts.responseBytes, artifacts.scoredBytes,
    );
    parseSame(artifacts.packetBytes, packet, "Packet");
    parseSame(artifacts.scoredBytes, scored, "Scored result");
    assert(scored.packetId === packet.packetId && scored.experimentId === EXPERIMENT_ID &&
      scored.packetHash === packet.packetHash &&
      scored.responseHash === hash(artifacts.responseBytes),
    "Scored result does not bind the frozen packet and response.");
    assert(validateScoredArtifactHash(scored), "Scored artifact's internal hash is invalid.");
    const candidateIds = packet.candidates.map((candidate) => candidate.candidateId).sort();
    const scoredCandidateIds = scored.candidates.map((candidate) => candidate.candidateId).sort();
    assert(scored.candidates.length === 3 &&
      candidateIds.every((candidateId, index) => scoredCandidateIds[index] === candidateId) &&
      Object.keys(scored.boundaryValidation).length === 5,
    "Scored candidate set or boundary evidence is incomplete.");
    results.push(unblindPacket(mapping, scored));
  }
  const mappedIds = input.privateMap.packets.map((entry) => entry.packetId).sort();
  const scoredIds = input.packets.map((entry) => entry.packet.packetId).sort();
  assert(mappedIds.every((id, index) => id === scoredIds[index]),
    "Private map and frozen scored packet sets differ.");
  const scored = input.packets.map((entry) => entry.scored);
  const gate = assessGateOutcome(results, scored);
  return Object.freeze({
    formatVersion: "BRMKjvFingerprintGateBLiteUnblinded" as const,
    experimentId: EXPERIMENT_ID,
    selectionFreezeHash: hash(input.selectionFreezeBytes),
    gateOutcome: gate.outcome,
    packets: Object.freeze(results.sort((a, b) => a.packetId.localeCompare(b.packetId))),
    checks: gate.checks,
    reviewRequiredReasons: gate.reviewRequiredReasons,
  });
}
