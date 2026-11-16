import { createHash } from "node:crypto";
import { deterministicJson } from "../../../src/core/fingerprint/import/deterministicJson.js";
import {
  EXPERIMENT_ID,
} from "./contract.js";
import { scoreAssessment, validateAssessmentResponse, validateScoredArtifactHash } from "./assessment.js";
import type {
  BlindPacket, GateBLitePacketId, GateBLiteRunSetId, RunSetFreezeManifest,
  RunSetFreezePacket, ScoredResult, SelectionFreezeManifest,
} from "./types.js";

const PACKET_IDS = ["PACKET-P1", "PACKET-P2", "PACKET-P3"] as const satisfies readonly GateBLitePacketId[];
const FREEZE_FORMAT = "BRMKjvFingerprintGateBLiteRunSetFreeze";
const VALIDATION_FORMAT = "BRMKjvFingerprintGateBLiteResponseValidation";

export interface RunSetStageFile<T> {
  readonly value: T;
  readonly bytes: Uint8Array;
}

export interface RunSetPublicInputReader {
  readSelectionFreeze(): Promise<RunSetStageFile<SelectionFreezeManifest>>;
  readPacket(packetId: GateBLitePacketId): Promise<RunSetStageFile<BlindPacket>>;
  readResponse(runSetId: GateBLiteRunSetId, packetId: GateBLitePacketId): Promise<RunSetStageFile<unknown>>;
}

export interface RunSetScoreIO extends RunSetPublicInputReader {
  writeValidation(runSetId: GateBLiteRunSetId, bytes: Uint8Array): Promise<void>;
  writeScored(runSetId: GateBLiteRunSetId, packetId: GateBLitePacketId, bytes: Uint8Array): Promise<void>;
}

export interface RunSetFreezeIO extends RunSetPublicInputReader {
  readValidation(runSetId: GateBLiteRunSetId): Promise<RunSetStageFile<RunSetValidationReport>>;
  readScored(runSetId: GateBLiteRunSetId, packetId: GateBLitePacketId): Promise<RunSetStageFile<ScoredResult>>;
  writeFreeze(runSetId: GateBLiteRunSetId, bytes: Uint8Array): Promise<void>;
}

export interface RunSetValidationReport {
  readonly formatVersion: typeof VALIDATION_FORMAT;
  readonly experimentId: string;
  readonly runSetId: GateBLiteRunSetId;
  readonly status: "VALID" | "INVALID";
  readonly suppliedResponsesValidated: number;
  readonly privateMappingReadForValidation: false;
  readonly packets: readonly {
    readonly packetId: GateBLitePacketId;
    readonly responseFileName: string;
    readonly packetHash: string | null;
    readonly responseHash: string | null;
    readonly errors: readonly string[];
  }[];
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_INVALID: ${message}`);
}

function hash(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function encode(value: unknown): Uint8Array {
  return new TextEncoder().encode(deterministicJson(value));
}

function packetLabel(packetId: GateBLitePacketId): "p1" | "p2" | "p3" {
  return packetId.slice(-2).toLowerCase() as "p1" | "p2" | "p3";
}

function validateSelectionFreeze(value: SelectionFreezeManifest): void {
  assert(value.formatVersion === "BRMKjvFingerprintGateBLiteSelectionFreeze" &&
    value.experimentId === EXPERIMENT_ID &&
    value.packetHashes !== null && typeof value.packetHashes === "object" &&
    Object.keys(value.packetHashes).length === PACKET_IDS.length,
  "The pre-assessment selection freeze is invalid or incomplete.");
}

async function inspectResponses(
  runSetId: GateBLiteRunSetId,
  reader: RunSetPublicInputReader,
): Promise<{
  readonly report: RunSetValidationReport;
  readonly inputs: readonly {
    readonly packetId: GateBLitePacketId;
    readonly packet: BlindPacket;
    readonly packetBytes: Uint8Array;
    readonly response: unknown;
    readonly responseBytes: Uint8Array;
  }[];
  readonly selectionFreeze: RunSetStageFile<SelectionFreezeManifest>;
}> {
  const selectionFreeze = await reader.readSelectionFreeze();
  validateSelectionFreeze(selectionFreeze.value);
  const reportPackets: RunSetValidationReport["packets"][number][] = [];
  const inputs: {
    packetId: GateBLitePacketId;
    packet: BlindPacket;
    packetBytes: Uint8Array;
    response: unknown;
    responseBytes: Uint8Array;
  }[] = [];
  let suppliedResponsesValidated = 0;

  for (const packetId of PACKET_IDS) {
    const responseFileName = `${runSetId}-${packetLabel(packetId)}.json`;
    const errors: string[] = [];
    let packetFile: RunSetStageFile<BlindPacket> | undefined;
    let responseFile: RunSetStageFile<unknown> | undefined;
    try {
      packetFile = await reader.readPacket(packetId);
      assert(packetFile.value.packetId === packetId, `${packetId} packet identity mismatch.`);
      assert(selectionFreeze.value.packetHashes[packetId] === hash(packetFile.bytes),
        `${packetId} packet differs from the pre-assessment selection freeze.`);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `Unable to read ${packetId} packet.`);
    }
    try {
      responseFile = await reader.readResponse(runSetId, packetId);
      if (packetFile) {
        validateAssessmentResponse(responseFile.value, packetFile.value);
        suppliedResponsesValidated++;
      } else {
        errors.push(`${packetId} response cannot be validated because its packet is unavailable.`);
      }
    } catch (error) {
      errors.push(error instanceof Error ? error.message : `Unable to validate ${responseFileName}.`);
    }
    reportPackets.push(Object.freeze({
      packetId,
      responseFileName,
      packetHash: packetFile ? hash(packetFile.bytes) : null,
      responseHash: responseFile ? hash(responseFile.bytes) : null,
      errors: Object.freeze(errors),
    }));
    if (errors.length === 0 && packetFile && responseFile) {
      inputs.push(Object.freeze({
        packetId, packet: packetFile.value, packetBytes: packetFile.bytes,
        response: responseFile.value, responseBytes: responseFile.bytes,
      }));
    }
  }
  const report: RunSetValidationReport = Object.freeze({
    formatVersion: VALIDATION_FORMAT,
    experimentId: EXPERIMENT_ID,
    runSetId,
    status: reportPackets.every((packet) => packet.errors.length === 0) ? "VALID" : "INVALID",
    suppliedResponsesValidated,
    privateMappingReadForValidation: false,
    packets: Object.freeze(reportPackets),
  });
  return Object.freeze({ report, inputs: Object.freeze(inputs), selectionFreeze });
}

export async function validateRunSetResponses(
  runSetId: GateBLiteRunSetId,
  reader: RunSetPublicInputReader,
): Promise<RunSetValidationReport> {
  return (await inspectResponses(runSetId, reader)).report;
}

export async function scoreRunSet(
  runSetId: GateBLiteRunSetId,
  io: RunSetScoreIO,
): Promise<{
  readonly report: RunSetValidationReport;
  readonly scoringPerformed: boolean;
  readonly scoredArtifacts: number;
  readonly privateMappingReadForScoring: false;
}> {
  const { report, inputs } = await inspectResponses(runSetId, io);
  await io.writeValidation(runSetId, encode(report));
  if (report.status !== "VALID") {
    return Object.freeze({
      report, scoringPerformed: false, scoredArtifacts: 0,
      privateMappingReadForScoring: false,
    });
  }
  assert(report.suppliedResponsesValidated === 3 && inputs.length === 3,
    "Scoring requires exactly three validated responses.");
  const scored = inputs.map((input) => scoreAssessment(input.packet, input.response, input.responseBytes));
  const serialized = scored.map(encode);
  for (const [index, input] of inputs.entries()) {
    await io.writeScored(runSetId, input.packetId, serialized[index]!);
  }
  return Object.freeze({
    report, scoringPerformed: true, scoredArtifacts: scored.length,
    privateMappingReadForScoring: false,
  });
}

function assertPacketSet(packetIds: readonly string[], label: string): void {
  assert(packetIds.length === PACKET_IDS.length &&
    PACKET_IDS.every((packetId, index) => packetIds[index] === packetId),
  `${label} must contain PACKET-P1, PACKET-P2, and PACKET-P3 exactly once and in order.`);
}

export function createRunSetFreezeManifest(
  runSetId: GateBLiteRunSetId,
  packets: readonly RunSetFreezePacket[],
): RunSetFreezeManifest {
  assertPacketSet(packets.map((packet) => packet.packetId), "Run-set freeze");
  return Object.freeze({
    formatVersion: FREEZE_FORMAT,
    experimentId: EXPERIMENT_ID,
    runSetId,
    packets: Object.freeze(packets.map((packet) => Object.freeze({ ...packet }))),
  });
}

export function validateRunSetFreezeManifest(
  value: unknown,
  runSetId: GateBLiteRunSetId,
  expectedPackets: readonly RunSetFreezePacket[],
): asserts value is RunSetFreezeManifest {
  assert(value !== null && typeof value === "object" && !Array.isArray(value),
    "Run-set freeze manifest is invalid.");
  const record = value as Record<string, unknown>;
  assert(Object.keys(record).sort().join("|") === [
    "experimentId", "formatVersion", "packets", "runSetId",
  ].sort().join("|"), "Run-set freeze manifest has unsupported or missing properties.");
  assert(record.formatVersion === FREEZE_FORMAT &&
    record.experimentId === EXPERIMENT_ID && record.runSetId === runSetId,
  "Run-set freeze identity is invalid.");
  assert(Array.isArray(record.packets), "Run-set freeze packet records are missing.");
  assertPacketSet(record.packets.map((entry) =>
    entry !== null && typeof entry === "object" ? String((entry as Record<string, unknown>).packetId) : ""),
  "Run-set freeze");
  assertPacketSet(expectedPackets.map((entry) => entry.packetId), "Expected run-set freeze");
  const keys = ["packetHash", "packetId", "responseHash", "scoredResultHash"].sort();
  for (const [index, entry] of record.packets.entries()) {
    assert(entry !== null && typeof entry === "object" && !Array.isArray(entry),
      `Run-set freeze packet ${index + 1} is invalid.`);
    const actual = entry as Record<string, unknown>;
    assert(Object.keys(actual).sort().join("|") === keys.join("|"),
      `Run-set freeze packet ${index + 1} has unsupported or missing properties.`);
    const expected = expectedPackets[index]!;
    assert(actual.packetId === expected.packetId &&
      actual.packetHash === expected.packetHash &&
      actual.responseHash === expected.responseHash &&
      actual.scoredResultHash === expected.scoredResultHash,
    `Run-set freeze packet ${expected.packetId} does not match current run artifacts.`);
  }
}

export function assertRunSetFreezeIdentity(
  value: unknown,
  runSetId: GateBLiteRunSetId,
): asserts value is RunSetFreezeManifest {
  assert(value !== null && typeof value === "object" && !Array.isArray(value),
    "A complete score freeze is required before unblinding.");
  const record = value as Record<string, unknown>;
  assert(record.formatVersion === FREEZE_FORMAT &&
    record.experimentId === EXPERIMENT_ID && record.runSetId === runSetId &&
    Array.isArray(record.packets) && record.packets.length === PACKET_IDS.length,
  "A complete score freeze for this run set is required before unblinding.");
}

export async function freezeRunSet(
  runSetId: GateBLiteRunSetId,
  io: RunSetFreezeIO,
): Promise<{ readonly manifest: RunSetFreezeManifest; readonly privateMappingReadForFreeze: false }> {
  const validation = await io.readValidation(runSetId);
  assert(validation.value.runSetId === runSetId &&
    validation.value.experimentId === EXPERIMENT_ID &&
    validation.value.status === "VALID" &&
    validation.value.suppliedResponsesValidated === 3 &&
    validation.value.privateMappingReadForValidation === false,
  "A successful response-only validation and score stage is required before freezing.");
  assertPacketSet(validation.value.packets.map((packet) => packet.packetId), "Validation report");
  const selectionFreeze = await io.readSelectionFreeze();
  validateSelectionFreeze(selectionFreeze.value);
  const freezePackets: RunSetFreezePacket[] = [];
  for (const packetId of PACKET_IDS) {
    const [packetFile, responseFile, scoredFile] = await Promise.all([
      io.readPacket(packetId),
      io.readResponse(runSetId, packetId),
      io.readScored(runSetId, packetId),
    ]);
    assert(packetFile.value.packetId === packetId &&
      selectionFreeze.value.packetHashes[packetId] === hash(packetFile.bytes),
    `${packetId} packet differs from the public selection freeze.`);
    validateAssessmentResponse(responseFile.value, packetFile.value);
    const validationPacket = validation.value.packets.find((packet) => packet.packetId === packetId);
    assert(validationPacket?.packetHash === hash(packetFile.bytes) &&
      validationPacket.responseFileName === `${runSetId}-${packetLabel(packetId)}.json` &&
      validationPacket.responseHash === hash(responseFile.bytes),
    `${packetId} response or packet differs from Stage 1 validation.`);
    assert(scoredFile.value.packetId === packetId &&
      scoredFile.value.experimentId === EXPERIMENT_ID &&
      scoredFile.value.packetHash === packetFile.value.packetHash &&
      scoredFile.value.responseHash === hash(responseFile.bytes) &&
      validateScoredArtifactHash(scoredFile.value),
    `${packetId} scored artifact does not bind the validated run-set response.`);
    const scoredCandidateIds = scoredFile.value.candidates.map((candidate) => candidate.candidateId);
    const packetCandidateIds = packetFile.value.candidates.map((candidate) => candidate.candidateId);
    assert(scoredCandidateIds.length === packetCandidateIds.length &&
      new Set(scoredCandidateIds).size === packetCandidateIds.length &&
      scoredCandidateIds.every((candidateId) => packetCandidateIds.includes(candidateId)),
    `${packetId} scored candidate identities differ from the packet.`);
    freezePackets.push(Object.freeze({
      packetId,
      packetHash: hash(packetFile.bytes),
      responseHash: hash(responseFile.bytes),
      scoredResultHash: hash(scoredFile.bytes),
    }));
  }
  const manifest = createRunSetFreezeManifest(runSetId, freezePackets);
  await io.writeFreeze(runSetId, encode(manifest));
  return Object.freeze({ manifest, privateMappingReadForFreeze: false });
}
