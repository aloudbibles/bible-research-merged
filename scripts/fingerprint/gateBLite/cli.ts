/// <reference types="node" />
import { constants } from "node:fs";
import { lstat, mkdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { canonicalFingerprintJson } from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { deterministicJson } from "../../../src/core/fingerprint/import/deterministicJson.js";
import {
  EXPERIMENT_ID, OUTPUT_DIRECTORY,
} from "./contract.js";
import {
  createFreezeManifest, primaryQualificationReasons, validateAssessmentResponse,
  validateScoredArtifactHash,
} from "./assessment.js";
import { buildBlindPackets } from "./packets.js";
import { createChapterProfiles, readNativeKjvChapters } from "./profiles.js";
import {
  buildExclusionArtifact, selectDecoys, verifyPriorAssessmentExclusions,
  type ExclusionArtifact, type SelectionArtifact,
} from "./selection.js";
import { unblindFrozenPackets } from "./unblind.js";
import type {
  AssessorComparisonReport, AssessorPacketComparison, BlindPacket, GateBLiteGateOutcome,
  GateBLitePacketId, GateBLiteRunSetId, FreezeManifest, PrivateMapping, RunSetCandidateSummary,
  RunSetFreezePacket, RunSetPacketResult, RunSetUnblindedResult,
  ScoredResult, SelectionFreezeManifest, UnblindedPacketResult,
} from "./types.js";
import { createHash } from "node:crypto";
import {
  assertRunSetFreezeIdentity, freezeRunSet as freezeRunSetStage,
  scoreRunSet as scoreRunSetStage,
  validateRunSetResponses, validateRunSetFreezeManifest,
  type RunSetFreezeIO, type RunSetPublicInputReader, type RunSetScoreIO,
  type RunSetValidationReport,
} from "./runSetStages.js";

const ROOT = process.cwd();
const BASE = join(ROOT, ...OUTPUT_DIRECTORY);
const RUN_SET_IDS = ["copilot", "grok"] as const satisfies readonly GateBLiteRunSetId[];
const PACKET_IDS = ["PACKET-P1", "PACKET-P2", "PACKET-P3"] as const satisfies readonly GateBLitePacketId[];
const RUN_SET_FREEZE_FORMAT = "BRMKjvFingerprintGateBLiteRunSetFreeze";
const RUN_SET_RESULT_FORMAT = "BRMKjvFingerprintGateBLiteRunSetUnblinded";
const COMPARISON_FORMAT = "BRMKjvFingerprintGateBLiteAssessorComparison";

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_INVALID: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function encode(value: unknown): Uint8Array {
  return new TextEncoder().encode(deterministicJson(value));
}

function createHashSync(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function hashCanonical(value: unknown): string {
  return createHash("sha256").update(canonicalFingerprintJson(value), "utf8").digest("hex");
}

function pathOf(...parts: string[]): string {
  const path = resolve(BASE, ...parts);
  const rel = relative(BASE, path);
  assert(rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !resolve(rel).startsWith("..")),
    "Generated path escaped the disposable output root.");
  return path;
}

function runSetPath(runSetId: GateBLiteRunSetId, ...parts: string[]): string {
  return pathOf("runs", runSetId, ...parts);
}

function packetLabel(packetId: GateBLitePacketId): "p1" | "p2" | "p3" {
  return packetId.slice(-2).toLowerCase() as "p1" | "p2" | "p3";
}

export function runSetArtifactPaths(runSetId: GateBLiteRunSetId, packetId: GateBLitePacketId) {
  const label = packetLabel(packetId);
  return Object.freeze({
    responseFileName: `${runSetId}-${label}.json`,
    scoredFileName: `scored-${label}.json`,
    scoredPath: join("runs", runSetId, "scored", `scored-${label}.json`),
    runFreezePath: join("runs", runSetId, "freeze", "freeze-manifest.json"),
    resultPath: join("runs", runSetId, "result", "unblinded-result.json"),
  });
}

export function parseRunSet(args: readonly string[]): GateBLiteRunSetId | undefined {
  const index = args.findIndex((argument) => argument === "--run-set" || argument.startsWith("--run-set="));
  if (index < 0) {
    if (args.length === 0) return undefined;
    assert(args.length === 1 && RUN_SET_IDS.includes(args[0] as GateBLiteRunSetId),
      "Use --run-set copilot or --run-set grok.");
    return args[0] as GateBLiteRunSetId;
  }
  const raw = args[index] === "--run-set" ? args[index + 1] : args[index]!.slice("--run-set=".length);
  assert(RUN_SET_IDS.includes(raw as GateBLiteRunSetId),
    "Use --run-set copilot or --run-set grok.");
  return raw as GateBLiteRunSetId;
}

export type RunSetCommandAction =
  | { readonly kind: "run-set-validate" | "run-set-score" | "run-set-freeze" | "run-set-unblind"; readonly runSetId: GateBLiteRunSetId };

export function resolveRunSetCommandAction(
  command: "validate" | "score" | "freeze" | "unblind",
  args: readonly string[],
): RunSetCommandAction {
  const runSetId = parseRunSet(args);
  assert(runSetId, `${command} requires --run-set copilot or --run-set grok.`);
  if (command === "validate") return { kind: "run-set-validate", runSetId };
  if (command === "score") return { kind: "run-set-score", runSetId };
  return command === "freeze"
    ? { kind: "run-set-freeze", runSetId }
    : { kind: "run-set-unblind", runSetId };
}

export function parseRunSetComparison(args: readonly string[]): "copilot,grok" {
  const runsIndex = args.findIndex((argument) => argument === "--runs" || argument.startsWith("--runs="));
  const values = runsIndex < 0
    ? args
    : args[runsIndex] === "--runs"
      ? args.slice(runsIndex + 1) : [args[runsIndex]!.slice("--runs=".length)];
  const raw = values.flatMap((value) => value.split(/[,\s]+/u).filter(Boolean)).join(",");
  assert(raw === "copilot,grok", "Comparison requires --runs copilot,grok.");
  return "copilot,grok";
}

async function ensureSafeDirectory(directory: string): Promise<void> {
  const rootRelative = relative(ROOT, directory);
  assert(rootRelative && !rootRelative.startsWith(`..${sep}`) && rootRelative !== "..",
    "Generated directory is outside the repository.");
  let current = ROOT;
  for (const component of rootRelative.split(sep)) {
    current = join(current, component);
    try {
      const info = await lstat(current);
      assert(info.isDirectory() && !info.isSymbolicLink(), "Generated output path contains a non-directory or symbolic link.");
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
      await mkdir(current);
    }
  }
}

async function existingBytes(path: string): Promise<Uint8Array | undefined> {
  try {
    const info = await lstat(path);
    assert(info.isFile() && !info.isSymbolicLink(), "Generated output target is not a regular file.");
    return await readFile(path);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return undefined;
    throw error;
  }
}

async function writeFrozen(path: string, bytes: Uint8Array): Promise<void> {
  await ensureSafeDirectory(resolve(path, ".."));
  const existing = await existingBytes(path);
  if (existing) {
    assert(Buffer.from(existing).equals(Buffer.from(bytes)),
      `Refusing to overwrite a frozen or user-supplied artifact: ${relative(ROOT, path)}`);
    return;
  }
  try {
    await writeFile(path, bytes, { flag: "wx", mode: constants.S_IRUSR | constants.S_IWUSR });
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "EEXIST") {
      const raced = await existingBytes(path);
      assert(raced && Buffer.from(raced).equals(Buffer.from(bytes)),
        "A concurrent generated-artifact publication differs.");
      return;
    }
    throw error;
  }
}

async function readJson<T>(path: string): Promise<{ readonly value: T; readonly bytes: Uint8Array }> {
  const bytes = await readFile(path);
  let value: unknown;
  try {
    value = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes));
  } catch (error) {
    throw new Error(`KJV_GATE_B_LITE_INVALID_JSON: ${relative(ROOT, path)}`, { cause: error });
  }
  return { value: value as T, bytes };
}

function fileHash(bytes: Uint8Array): string {
  return createHashSync(bytes);
}

function selectionFreeze(
  selection: SelectionArtifact,
  selectionBytes: Uint8Array,
  exclusionBytes: Uint8Array,
  privateMapBytes: Uint8Array,
  packetBytes: Readonly<Record<string, Uint8Array>>,
): SelectionFreezeManifest {
  return Object.freeze({
    formatVersion: "BRMKjvFingerprintGateBLiteSelectionFreeze",
    experimentId: EXPERIMENT_ID,
    seed: selection.seed,
    selectionHash: fileHash(selectionBytes),
    exclusionHash: fileHash(exclusionBytes),
    privateMapHash: fileHash(privateMapBytes),
    packetHashes: Object.freeze(Object.fromEntries(Object.entries(packetBytes).map(([packetId, bytes]) =>
      [packetId, fileHash(bytes)]))),
  });
}

function parseSeed(args: readonly string[]): string {
  const value = args.find((item) => item.startsWith("--seed="))?.slice("--seed=".length);
  return value ?? "gate-b-lite-v1-seed-001";
}

async function assertPreparationPrecedesResponses(): Promise<void> {
  for (const runSetId of RUN_SET_IDS) {
    for (const packetId of PACKET_IDS) {
      const responsePath = pathOf("responses", runSetArtifactPaths(runSetId, packetId).responseFileName);
      try {
        await lstat(responsePath);
        assert(false, "Packet preparation is forbidden after any run-set response exists.");
      } catch (error) {
        if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
      }
    }
  }
}

async function prepare(seed: string): Promise<void> {
  await assertPreparationPrecedesResponses();
  const { manifest, chapters } = await readNativeKjvChapters(ROOT);
  const profiles = createChapterProfiles(chapters);
  const exclusions = buildExclusionArtifact(profiles);
  assert(verifyPriorAssessmentExclusions(exclusions).length === 0,
    "One or more prior Assessment targets are absent from the exclusion set.");
  const { selection, privateMap } = selectDecoys(profiles, exclusions, seed);
  const packets = buildBlindPackets(selection, privateMap, chapters);
  const profileBytes = encode(profiles);
  const exclusionBytes = encode(exclusions);
  const selectionBytes = encode(selection);
  const privateMapBytes = encode(privateMap);
  const packetBytes = Object.fromEntries(packets.map((packet) =>
    [packet.packetId, encode(packet)]));
  const frozen = selectionFreeze(selection, selectionBytes, exclusionBytes, privateMapBytes, packetBytes);
  const paths: readonly (readonly [string, string, Uint8Array])[] = [
    ["profiles", "kjv-chapter-profiles.json", profileBytes],
    ["selection", "exclusions.json", exclusionBytes],
    ["selection", "decoy-selection.json", selectionBytes],
    ["selection", "private-real-decoy-map.json", privateMapBytes],
    ["selection", "freeze-manifest.json", encode(frozen)],
    ...packets.map((packet) => [
      "packets", `${packet.packetId.toLowerCase()}.json`, packetBytes[packet.packetId]!,
    ] as const),
  ] as const;
  for (const [folder, name, bytes] of paths) await writeFrozen(pathOf(folder, name), bytes);
  console.log(JSON.stringify({
    status: "PREPARED",
    experimentId: EXPERIMENT_ID,
    seed,
    workCode: manifest.workCode,
    chapterProfiles: profiles.length,
    packets: packets.length,
    anchorCandidateComparisons: packets.length * 3,
    outputDirectory: relative(ROOT, BASE),
    privateMappingWrittenSeparately: true,
  }, null, 2));
}

function runSetPublicInputReader(): RunSetPublicInputReader {
  return {
    readSelectionFreeze: () => readJson<SelectionFreezeManifest>(
      pathOf("selection", "freeze-manifest.json"),
    ),
    readPacket: (packetId) => readJson<BlindPacket>(
      pathOf("packets", `${packetId.toLowerCase()}.json`),
    ),
    readResponse: (runSetId, packetId) => readJson<unknown>(
      pathOf("responses", runSetArtifactPaths(runSetId, packetId).responseFileName),
    ),
  };
}

function runSetScoreIO(): RunSetScoreIO {
  return {
    ...runSetPublicInputReader(),
    writeValidation: (runSetId, bytes) =>
      writeFrozen(runSetPath(runSetId, "validation", "response-validation.json"), bytes),
    writeScored: (runSetId, packetId, bytes) =>
      writeFrozen(runSetPath(runSetId, "scored", runSetArtifactPaths(runSetId, packetId).scoredFileName), bytes),
  };
}

function runSetFreezeIO(): RunSetFreezeIO {
  return {
    ...runSetPublicInputReader(),
    readValidation: (runSetId) =>
      readJson<RunSetValidationReport>(runSetPath(runSetId, "validation", "response-validation.json")),
    readScored: (runSetId, packetId) =>
      readJson<ScoredResult>(runSetPath(runSetId, "scored", runSetArtifactPaths(runSetId, packetId).scoredFileName)),
    writeFreeze: (runSetId, bytes) =>
      writeFrozen(runSetPath(runSetId, "freeze", "freeze-manifest.json"), bytes),
  };
}

async function validateRunSet(runSetId: GateBLiteRunSetId): Promise<void> {
  const report = await validateRunSetResponses(runSetId, runSetPublicInputReader());
  await runSetScoreIO().writeValidation(runSetId, encode(report));
  console.log(JSON.stringify(report, null, 2));
  assert(report.status === "VALID", `${runSetId} response run set is invalid; see its validation report.`);
}

async function scoreRunSet(runSetId: GateBLiteRunSetId): Promise<void> {
  const result = await scoreRunSetStage(runSetId, runSetScoreIO());
  console.log(JSON.stringify({
    status: result.scoringPerformed ? "SCORED_OPAQUELY" : "INVALID",
    runSetId,
    suppliedResponsesValidated: result.report.suppliedResponsesValidated,
    scoringPerformed: result.scoringPerformed,
    scoredArtifacts: result.scoredArtifacts,
    privateMappingReadForValidation: result.report.privateMappingReadForValidation,
    privateMappingReadForScoring: result.privateMappingReadForScoring,
    outputDirectory: relative(ROOT, runSetPath(runSetId)),
  }, null, 2));
  assert(result.scoringPerformed, `${runSetId} response validation failed; scoring was not performed.`);
}

async function freezeRunSetCommand(runSetId: GateBLiteRunSetId): Promise<void> {
  const result = await freezeRunSetStage(runSetId, runSetFreezeIO());
  console.log(JSON.stringify({
    status: "SCORES_FROZEN",
    runSetId,
    packets: result.manifest.packets.length,
    privateMappingReadForFreeze: result.privateMappingReadForFreeze,
    freezePath: relative(ROOT, runSetPath(runSetId, "freeze", "freeze-manifest.json")),
  }, null, 2));
}

interface FrozenRunSetPacket {
  readonly packet: BlindPacket;
  readonly packetBytes: Uint8Array;
  readonly responseBytes: Uint8Array;
  readonly scored: ScoredResult;
  readonly scoredBytes: Uint8Array;
  readonly freeze: FreezeManifest;
}

async function loadFrozenRunSet(runSetId: GateBLiteRunSetId): Promise<{
  readonly freezeBytes: Uint8Array;
  readonly packets: readonly FrozenRunSetPacket[];
}> {
  const [runFreezeFile, selectionFreezeFile, validationFile] = await Promise.all([
    readJson<unknown>(runSetPath(runSetId, "freeze", "freeze-manifest.json")),
    readJson<SelectionFreezeManifest>(pathOf("selection", "freeze-manifest.json")),
    readJson<RunSetValidationReport>(runSetPath(runSetId, "validation", "response-validation.json")),
  ]);
  assertRunSetFreezeIdentity(runFreezeFile.value, runSetId);
  assert(validationFile.value.runSetId === runSetId &&
    validationFile.value.experimentId === EXPERIMENT_ID &&
    validationFile.value.status === "VALID" &&
    validationFile.value.suppliedResponsesValidated === PACKET_IDS.length &&
    validationFile.value.privateMappingReadForValidation === false,
  "Successful response-only validation is required before unblinding.");
  assert(validationFile.value.packets.length === PACKET_IDS.length &&
    PACKET_IDS.every((packetId, index) => validationFile.value.packets[index]?.packetId === packetId),
  "Stage 1 validation must contain exactly PACKET-P1, PACKET-P2, and PACKET-P3.");
  assert(selectionFreezeFile.value.formatVersion === "BRMKjvFingerprintGateBLiteSelectionFreeze" &&
    selectionFreezeFile.value.experimentId === EXPERIMENT_ID,
  "Pre-assessment selection freeze is invalid.");
  const packets: FrozenRunSetPacket[] = [];
  const freezeEntries: RunSetFreezePacket[] = [];
  for (const packetId of PACKET_IDS) {
    const paths = runSetArtifactPaths(runSetId, packetId);
    const [packetFile, responseFile, scoredFile] = await Promise.all([
      readJson<BlindPacket>(pathOf("packets", `${packetId.toLowerCase()}.json`)),
      readJson<unknown>(pathOf("responses", paths.responseFileName)),
      readJson<ScoredResult>(runSetPath(runSetId, "scored", paths.scoredFileName)),
    ]);
    assert(packetFile.value.packetId === packetId &&
      selectionFreezeFile.value.packetHashes[packetId] === fileHash(packetFile.bytes),
    `${packetId} packet does not match the pre-assessment selection freeze.`);
    validateAssessmentResponse(responseFile.value, packetFile.value);
    const validationPacket = validationFile.value.packets.find((packet) => packet.packetId === packetId);
    assert(validationPacket?.packetHash === fileHash(packetFile.bytes) &&
      validationPacket.responseFileName === paths.responseFileName &&
      validationPacket.responseHash === fileHash(responseFile.bytes),
    `${packetId} packet or response differs from the validated Stage 1 input.`);
    assert(scoredFile.value.packetId === packetId &&
      scoredFile.value.experimentId === EXPERIMENT_ID &&
      scoredFile.value.packetHash === packetFile.value.packetHash &&
      scoredFile.value.responseHash === fileHash(responseFile.bytes) &&
      validateScoredArtifactHash(scoredFile.value),
    `${packetId} scored artifact is invalid or does not bind this run-set response.`);
    const expectedCandidateIds = packetFile.value.candidates.map((candidate) => candidate.candidateId).sort();
    const actualCandidateIds = scoredFile.value.candidates.map((candidate) => candidate.candidateId).sort();
    assert(actualCandidateIds.length === expectedCandidateIds.length &&
      actualCandidateIds.every((candidateId, index) => candidateId === expectedCandidateIds[index]),
    `${packetId} scored candidate set differs from its frozen packet.`);
    freezeEntries.push(Object.freeze({
      packetId,
      packetHash: fileHash(packetFile.bytes),
      responseHash: fileHash(responseFile.bytes),
      scoredResultHash: fileHash(scoredFile.bytes),
    }));
    packets.push(Object.freeze({
      packet: packetFile.value,
      packetBytes: packetFile.bytes,
      responseBytes: responseFile.bytes,
      scored: scoredFile.value,
      scoredBytes: scoredFile.bytes,
      freeze: createFreezeManifest(
        packetId,
        fileHash(selectionFreezeFile.bytes),
        packetFile.bytes,
        responseFile.bytes,
        scoredFile.bytes,
      ),
    }));
  }
  validateRunSetFreezeManifest(
    runFreezeFile.value,
    runSetId,
    freezeEntries,
  );
  return Object.freeze({ freezeBytes: runFreezeFile.bytes, packets: Object.freeze(packets) });
}

function candidateSummary(
  candidate: ScoredResult["candidates"][number],
  role: RunSetCandidateSummary["role"],
): RunSetCandidateSummary {
  const downgraded = new Set(candidate.mechanicallyDowngradedFindings.map((entry) => entry.findingId));
  const capped = new Set(candidate.familyCapExcludedFindings);
  const qualifying = candidate.findings.filter((finding) =>
    finding.finalClassification === "PRIMARY_QUALIFYING" &&
    primaryQualificationReasons(finding).length === 0 &&
    !downgraded.has(finding.findingId) &&
    !capped.has(finding.findingId),
  );
  return Object.freeze({
    candidateId: candidate.candidateId,
    role,
    score: candidate.score,
    qualifyingPrimaryFamilies: Object.freeze([...new Set(qualifying.map((finding) =>
      finding.candidateFamily))].sort()),
    qualifyingPrimaryCount: candidate.counts.PRIMARY_HIGH_SPECIFICITY_COUNT,
    genericFindingCount: candidate.counts.GENERIC_FEATURE_COUNT,
    backgroundFindingCount: candidate.counts.BACKGROUND_CONFOUND_COUNT,
    unresolvedFindingCount: candidate.counts.UNRESOLVED_COUNT,
    mechanicallyDowngradedCount: candidate.mechanicallyDowngradedFindings.length,
    familyCapExcludedCount: candidate.familyCapExcludedFindings.length,
  });
}

function runSetPacketResult(
  packet: UnblindedPacketResult,
  scored: ScoredResult,
): RunSetPacketResult {
  const packetId = PACKET_IDS.find((candidate) => candidate === packet.packetId);
  assert(packetId, `Unsupported unblinded packet identity ${packet.packetId}.`);
  const candidateSummaries = scored.candidates.map((candidate) => {
    const role: RunSetCandidateSummary["role"] = candidate.candidateId === packet.realCandidateId
      ? "REAL"
      : packet.decoyIdentities.find((identity) => identity.candidateId === candidate.candidateId)?.role ?? "REAL";
    assert(role !== "REAL" || candidate.candidateId === packet.realCandidateId,
      `Could not establish the unblinded role of ${candidate.candidateId}.`);
    return candidateSummary(candidate, role);
  });
  return Object.freeze({
    ...packet,
    packetId,
    candidateSummaries: Object.freeze(candidateSummaries),
    mechanicalDowngradeCount: candidateSummaries.reduce((sum, candidate) =>
      sum + candidate.mechanicallyDowngradedCount, 0),
    familyCapExcludedCount: candidateSummaries.reduce((sum, candidate) =>
      sum + candidate.familyCapExcludedCount, 0),
  });
}

export function sealRunSetUnblindedResult(
  result: Omit<RunSetUnblindedResult, "resultHash">,
): RunSetUnblindedResult {
  return Object.freeze({ ...result, resultHash: hashCanonical(result) });
}

export function validateRunSetUnblindedResult(
  value: unknown,
  expectedRunSetId: GateBLiteRunSetId,
): asserts value is RunSetUnblindedResult {
  assert(isRecord(value) && value.formatVersion === RUN_SET_RESULT_FORMAT &&
    value.experimentId === EXPERIMENT_ID && value.runSetId === expectedRunSetId &&
    typeof value.scoreFreezeHash === "string" &&
    typeof value.resultHash === "string" && Array.isArray(value.packets),
  `A completed ${expectedRunSetId} unblinded run result is required.`);
  const packets = value.packets;
  assert(packets.length === PACKET_IDS.length &&
    PACKET_IDS.every((packetId, index) =>
      isRecord(packets[index]) && packets[index]!.packetId === packetId),
  "Unblinded run result must contain PACKET-P1, PACKET-P2, and PACKET-P3 exactly once and in order.");
  assert(packets.every((packet) => isRecord(packet) && Array.isArray(packet.candidateSummaries)),
    "Unblinded run result is missing per-candidate analysis summaries.");
  const { resultHash, ...base } = value;
  assert(resultHash === hashCanonical(base), `${expectedRunSetId} unblinded result integrity hash is invalid.`);
}

function runSetResultMarkdown(result: RunSetUnblindedResult): string {
  return [
    `# KJV Fingerprint Gate B-lite V1 — ${result.runSetId} run`,
    "",
    `Independent Gate outcome: **${result.gateOutcome}**`,
    "",
    ...result.packets.flatMap((packet) => [
      `## ${packet.packetId}`,
      "",
      `- Real: ${packet.realCandidateIdentity.bookCode} ${packet.realCandidateIdentity.chapter}`,
      `- Rank: ${packet.realPairRank}; pairwise: ${packet.pairwiseWinStatus}; real score: ${packet.realPairScore}; best decoy: ${packet.bestDecoyScore}; margin: ${packet.realPairMargin}`,
      `- Real primary findings: ${packet.realPrimaryQualifyingCount}; best-decoy primary findings: ${packet.bestDecoyPrimaryQualifyingCount}`,
      `- Mechanical downgrades: ${packet.mechanicalDowngradeCount}; family-cap exclusions: ${packet.familyCapExcludedCount}`,
      ...packet.candidateSummaries.map((candidate) =>
        `- ${candidate.role} (${candidate.candidateId}): score ${candidate.score}; qualifying primary families ${candidate.qualifyingPrimaryFamilies.join(", ") || "none"}; generic ${candidate.genericFindingCount}; background ${candidate.backgroundFindingCount}; unresolved ${candidate.unresolvedFindingCount}; mechanical downgrades ${candidate.mechanicallyDowngradedCount}`,
      ),
      "",
    ]),
    "## Automatic checks",
    "",
    ...Object.entries(result.checks).map(([name, passed]) => `- ${name}: ${passed ? "PASS" : "FAIL"}`),
    "",
    "## Review notes",
    "",
    ...(result.reviewRequiredReasons.length
      ? result.reviewRequiredReasons.map((reason) => `- ${reason}`)
      : ["- None."]),
    "",
  ].join("\n");
}

async function unblindRunSet(runSetId: GateBLiteRunSetId): Promise<void> {
  const frozen = await loadFrozenRunSet(runSetId);
  const [privateMapFile, selectionFile, exclusionsFile, selectionFreezeFile] = await Promise.all([
    readJson<PrivateMapping>(pathOf("selection", "private-real-decoy-map.json")),
    readJson<SelectionArtifact>(pathOf("selection", "decoy-selection.json")),
    readJson<ExclusionArtifact>(pathOf("selection", "exclusions.json")),
    readJson<SelectionFreezeManifest>(pathOf("selection", "freeze-manifest.json")),
  ]);
  const unblinded = unblindFrozenPackets({
    privateMap: privateMapFile.value,
    privateMapBytes: privateMapFile.bytes,
    selection: selectionFile.value,
    selectionBytes: selectionFile.bytes,
    exclusions: exclusionsFile.value,
    exclusionsBytes: exclusionsFile.bytes,
    selectionFreeze: selectionFreezeFile.value,
    selectionFreezeBytes: selectionFreezeFile.bytes,
    packets: frozen.packets,
  });
  const packets = unblinded.packets.map((packet) => {
    const scored = frozen.packets.find((entry) => entry.packet.packetId === packet.packetId)!.scored;
    return runSetPacketResult(packet, scored);
  });
  const result = sealRunSetUnblindedResult({
    formatVersion: RUN_SET_RESULT_FORMAT,
    experimentId: EXPERIMENT_ID,
    runSetId,
    scoreFreezeHash: fileHash(frozen.freezeBytes),
    gateOutcome: unblinded.gateOutcome,
    packets: Object.freeze(packets),
    checks: unblinded.checks,
    reviewRequiredReasons: unblinded.reviewRequiredReasons,
  });
  const paths = runSetPath(runSetId, "result");
  await writeFrozen(join(paths, "unblinded-result.json"), encode(result));
  await writeFrozen(join(paths, "unblinded-result.md"),
    new TextEncoder().encode(runSetResultMarkdown(result)));
  console.log(JSON.stringify({
    status: "UNBLINDED",
    runSetId,
    gateOutcome: result.gateOutcome,
    packets: result.packets.length,
    scoreFreezeHash: result.scoreFreezeHash,
    outputDirectory: relative(ROOT, paths),
  }, null, 2));
}

function candidateSummariesByRole(packet: RunSetPacketResult): ReadonlyMap<string, RunSetCandidateSummary> {
  return new Map(packet.candidateSummaries.map((candidate) => [candidate.role, candidate]));
}

function comparisonPacket(
  copilot: RunSetPacketResult,
  grok: RunSetPacketResult,
): AssessorPacketComparison {
  const copilotSummary = candidateSummariesByRole(copilot);
  const grokSummary = candidateSummariesByRole(grok);
  const candidateRoles = ["REAL", "DECOY_A", "DECOY_B"] as const;
  const primaryFamilyAgreement = candidateRoles.every((role) =>
    JSON.stringify(copilotSummary.get(role)?.qualifyingPrimaryFamilies) ===
    JSON.stringify(grokSummary.get(role)?.qualifyingPrimaryFamilies));
  const qualifyingPrimaryAgreement = candidateRoles.every((role) =>
    copilotSummary.get(role)?.qualifyingPrimaryCount === grokSummary.get(role)?.qualifyingPrimaryCount);
  const unresolvedBehaviorAgreement = candidateRoles.every((role) =>
    copilotSummary.get(role)?.unresolvedFindingCount === grokSummary.get(role)?.unresolvedFindingCount);
  const mechanicalDowngradeCountAgreement = candidateRoles.every((role) =>
    copilotSummary.get(role)?.mechanicallyDowngradedCount ===
      grokSummary.get(role)?.mechanicallyDowngradedCount);
  const scoreDirectionAgreement = copilot.pairwiseWinStatus === grok.pairwiseWinStatus;
  const marginSignAgreement = Math.sign(copilot.realPairMargin) === Math.sign(grok.realPairMargin);
  const disagreementNotes = [
    ...(copilot.realPairRank !== grok.realPairRank ? ["REAL_PAIR_RANK_DIFFERS"] : []),
    ...(!scoreDirectionAgreement ? ["PAIRWISE_WIN_STATUS_DIFFERS"] : []),
    ...(!primaryFamilyAgreement ? ["QUALIFYING_PRIMARY_FAMILY_SET_DIFFERS"] : []),
    ...(!qualifyingPrimaryAgreement ? ["QUALIFYING_PRIMARY_COUNT_DIFFERS"] : []),
    ...(!marginSignAgreement ? ["REAL_MARGIN_SIGN_DIFFERS"] : []),
    ...(!unresolvedBehaviorAgreement ? ["UNRESOLVED_COUNTS_DIFFER"] : []),
    ...(!mechanicalDowngradeCountAgreement ? ["MECHANICAL_DOWNGRADE_COUNTS_DIFFER"] : []),
  ];
  return Object.freeze({
    packetId: copilot.packetId,
    copilot: Object.freeze({
      realPairRank: copilot.realPairRank,
      pairwiseWinStatus: copilot.pairwiseWinStatus,
      realPairScore: copilot.realPairScore,
      bestDecoyScore: copilot.bestDecoyScore,
      realPairMargin: copilot.realPairMargin,
      qualifyingPrimaryFamilies: copilotSummary.get("REAL")?.qualifyingPrimaryFamilies ?? Object.freeze([]),
      qualifyingPrimaryCount: copilot.realPrimaryQualifyingCount,
      unresolvedCounts: copilot.unresolvedCounts,
      mechanicalDowngradeCount: copilot.mechanicalDowngradeCount,
      genericFindingCount: copilotSummary.get("REAL")?.genericFindingCount ?? 0,
      backgroundFindingCount: copilotSummary.get("REAL")?.backgroundFindingCount ?? 0,
      candidateSummaries: copilot.candidateSummaries,
    }),
    grok: Object.freeze({
      realPairRank: grok.realPairRank,
      pairwiseWinStatus: grok.pairwiseWinStatus,
      realPairScore: grok.realPairScore,
      bestDecoyScore: grok.bestDecoyScore,
      realPairMargin: grok.realPairMargin,
      qualifyingPrimaryFamilies: grokSummary.get("REAL")?.qualifyingPrimaryFamilies ?? Object.freeze([]),
      qualifyingPrimaryCount: grok.realPrimaryQualifyingCount,
      unresolvedCounts: grok.unresolvedCounts,
      mechanicalDowngradeCount: grok.mechanicalDowngradeCount,
      genericFindingCount: grokSummary.get("REAL")?.genericFindingCount ?? 0,
      backgroundFindingCount: grokSummary.get("REAL")?.backgroundFindingCount ?? 0,
      candidateSummaries: grok.candidateSummaries,
    }),
    rankAgreement: copilot.realPairRank === grok.realPairRank,
    winnerAgreement: scoreDirectionAgreement,
    primaryFamilyAgreement,
    qualifyingPrimaryAgreement,
    scoreDirectionAgreement,
    marginSignAgreement,
    unresolvedBehaviorAgreement,
    mechanicalDowngradeCountAgreement,
    disagreementNotes: Object.freeze(disagreementNotes),
  });
}

function isPositiveOutcome(outcome: GateBLiteGateOutcome): boolean {
  return outcome === "PASS" || outcome === "CONDITIONAL_PASS";
}

function isFailureOutcome(outcome: GateBLiteGateOutcome): boolean {
  return [
    "FAIL_NO_DISCRIMINATION", "FAIL_TRIVIAL_DECOYS", "FAIL_RUBRIC_LEAKAGE",
    "FAIL_OVERGENERATION", "FAIL_UNDERDETECTION",
  ].includes(outcome);
}

function classifyAssessorOutcomes(
  copilot: GateBLiteGateOutcome,
  grok: GateBLiteGateOutcome,
): { classification: AssessorComparisonReport["classification"]; reasons: readonly string[] } {
  if (copilot === "INVALID" || grok === "INVALID") {
    return { classification: "MODEL_INVALID", reasons: Object.freeze(["At least one run result is INVALID."]) };
  }
  if (copilot === "PASS" && grok === "PASS") {
    return { classification: "MODEL_CONCORDANT_PASS", reasons: Object.freeze([]) };
  }
  if (copilot === "CONDITIONAL_PASS" && grok === "CONDITIONAL_PASS") {
    return { classification: "MODEL_CONCORDANT_CONDITIONAL", reasons: Object.freeze([]) };
  }
  if (isFailureOutcome(copilot) && copilot === grok) {
    return { classification: "MODEL_CONCORDANT_FAILURE", reasons: Object.freeze([]) };
  }
  const outcomes = [copilot, grok];
  if (outcomes.some(isPositiveOutcome) &&
    outcomes.some((outcome) => outcome === "REVIEW_REQUIRED" || outcome === "FAIL_UNDERDETECTION")) {
    return {
      classification: "MODEL_PARTIAL_AGREEMENT",
      reasons: Object.freeze(["One assessor has a positive outcome while the other requires review or reports under-detection."]),
    };
  }
  if (outcomes.some(isPositiveOutcome) && outcomes.some(isFailureOutcome)) {
    return {
      classification: "MODEL_DISAGREEMENT",
      reasons: Object.freeze(["Assessors differ between a positive outcome and a defined failure outcome."]),
    };
  }
  return {
    classification: "REVIEW_REQUIRED",
    reasons: Object.freeze(["The independent outcomes do not fit a defined cross-assessor classification."]),
  };
}

export function compareUnblindedRunSets(
  copilot: unknown,
  grok: unknown,
): AssessorComparisonReport {
  validateRunSetUnblindedResult(copilot, "copilot");
  validateRunSetUnblindedResult(grok, "grok");
  const packetComparisons = PACKET_IDS.map((packetId) => {
    const copilotPacket = copilot.packets.find((packet) => packet.packetId === packetId);
    const grokPacket = grok.packets.find((packet) => packet.packetId === packetId);
    assert(copilotPacket && grokPacket, `Both unblinded results must contain ${packetId}.`);
    return comparisonPacket(copilotPacket, grokPacket);
  });
  const classification = classifyAssessorOutcomes(copilot.gateOutcome, grok.gateOutcome);
  const disagreementReasons = packetComparisons.flatMap((packet) =>
    packet.disagreementNotes.map((note) => `${packet.packetId}: ${note}`));
  const reviewRequiredReasons = Object.freeze([
    ...classification.reasons,
    ...disagreementReasons,
  ]);
  return Object.freeze({
    formatVersion: COMPARISON_FORMAT,
    experimentId: EXPERIMENT_ID,
    classification: classification.classification,
    runs: Object.freeze({
      copilot: Object.freeze({ gateOutcome: copilot.gateOutcome, resultHash: copilot.resultHash }),
      grok: Object.freeze({ gateOutcome: grok.gateOutcome, resultHash: grok.resultHash }),
    }),
    packets: Object.freeze(packetComparisons),
    mergedGateOutcome: null,
    mergedScore: null,
    findingsMerged: false,
    reviewRequiredReasons,
  });
}

function comparisonMarkdown(report: AssessorComparisonReport): string {
  return [
    "# KJV Fingerprint Gate B-lite V1 — independent assessor comparison",
    "",
    `Comparison classification: **${report.classification}**`,
    "",
    "This report compares two already-unblinded independent runs. It contains no merged findings, score, or Gate outcome.",
    "",
    ...report.packets.flatMap((packet) => [
      `## ${packet.packetId}`,
      "",
      `- Copilot: rank ${packet.copilot.realPairRank}, ${packet.copilot.pairwiseWinStatus}, score ${packet.copilot.realPairScore}, best decoy ${packet.copilot.bestDecoyScore}, margin ${packet.copilot.realPairMargin}`,
      `- Grok: rank ${packet.grok.realPairRank}, ${packet.grok.pairwiseWinStatus}, score ${packet.grok.realPairScore}, best decoy ${packet.grok.bestDecoyScore}, margin ${packet.grok.realPairMargin}`,
      `- Agreement: rank ${packet.rankAgreement}; winner ${packet.winnerAgreement}; primary families ${packet.primaryFamilyAgreement}; qualifying-primary counts ${packet.qualifyingPrimaryAgreement}; score direction ${packet.scoreDirectionAgreement}; margin sign ${packet.marginSignAgreement}; unresolved ${packet.unresolvedBehaviorAgreement}; downgrades ${packet.mechanicalDowngradeCountAgreement}`,
      ...packet.disagreementNotes.map((note) => `- Disagreement: ${note}`),
      "",
    ]),
    "## Review notes",
    "",
    ...(report.reviewRequiredReasons.length
      ? report.reviewRequiredReasons.map((reason) => `- ${reason}`)
      : ["- No mechanical disagreement was detected. This is not evidence that a hidden formula is true."]),
    "",
  ].join("\n");
}

async function compareRunSets(): Promise<void> {
  const [copilotFile, grokFile] = await Promise.all([
    readJson<unknown>(runSetPath("copilot", "result", "unblinded-result.json")),
    readJson<unknown>(runSetPath("grok", "result", "unblinded-result.json")),
  ]);
  const report = compareUnblindedRunSets(copilotFile.value, grokFile.value);
  const comparisonDirectory = pathOf("comparison");
  await writeFrozen(join(comparisonDirectory, "assessor-comparison.json"), encode(report));
  await writeFrozen(
    join(comparisonDirectory, "assessor-comparison.md"),
    new TextEncoder().encode(comparisonMarkdown(report)),
  );
  console.log(JSON.stringify({
    status: "COMPARED_INDEPENDENT_RUNS",
    classification: report.classification,
    packets: report.packets.length,
    mergedGateOutcome: null,
    mergedScore: null,
    outputDirectory: relative(ROOT, comparisonDirectory),
  }, null, 2));
}

export async function runGateBLiteCli(argv: readonly string[]): Promise<void> {
  const commandIndex = argv.findIndex((argument) =>
    ["prepare", "validate", "score", "freeze", "unblind", "compare"].includes(argument));
  const command = argv[commandIndex];
  const args = commandIndex < 0 ? [] : argv.slice(commandIndex + 1).filter((argument) => argument !== "--");
  if (command === "prepare") return prepare(parseSeed(args));
  if (command === "compare") {
    parseRunSetComparison(args);
    return compareRunSets();
  }
  assert(command === "validate" || command === "score" || command === "freeze" || command === "unblind",
    "Usage: gateBLite <prepare|validate|score|freeze|unblind|compare> [--run-set copilot|grok]");
  const action = resolveRunSetCommandAction(command, args);
  if (action.kind === "run-set-validate") return validateRunSet(action.runSetId);
  if (action.kind === "run-set-score") return scoreRunSet(action.runSetId);
  if (action.kind === "run-set-freeze") return freezeRunSetCommand(action.runSetId);
  if (action.kind === "run-set-unblind") return unblindRunSet(action.runSetId);
  throw new Error("Usage: gateBLite <prepare|validate|score|freeze|unblind|compare> [--run-set copilot|grok]");
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  runGateBLiteCli(process.argv.slice(2)).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unexpected Gate B-lite failure.";
    console.error(message);
    process.exitCode = 1;
  });
}
