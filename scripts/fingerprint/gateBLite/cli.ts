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
  createFreezeManifest, scoreAssessment, validateAssessmentResponse, validateFreezeManifest,
  validateScoredArtifactHash,
} from "./assessment.js";
import { buildBlindPackets, validateBlindPacket } from "./packets.js";
import { createChapterProfiles, readNativeKjvChapters } from "./profiles.js";
import {
  buildExclusionArtifact, selectDecoys, verifyPriorAssessmentExclusions,
  type ExclusionArtifact, type SelectionArtifact,
} from "./selection.js";
import { unblindFrozenPackets } from "./unblind.js";
import type {
  BlindPacket, FreezeManifest, PrivateMapping, ScoredResult, SelectionFreezeManifest,
} from "./types.js";
import { createHash } from "node:crypto";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import { bookChapterToAbsoluteChapter } from "../../../src/core/scripture/chapterCoordinates.js";

const ROOT = process.cwd();
const BASE = join(ROOT, ...OUTPUT_DIRECTORY);

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_INVALID: ${message}`);
}

function encode(value: unknown): Uint8Array {
  return new TextEncoder().encode(deterministicJson(value));
}

function createHashSync(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function pathOf(...parts: string[]): string {
  const path = resolve(BASE, ...parts);
  const rel = relative(BASE, path);
  assert(rel === "" || (!rel.startsWith(`..${sep}`) && rel !== ".." && !resolve(rel).startsWith("..")),
    "Generated path escaped the disposable output root.");
  return path;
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

function assertProfileDataset(value: unknown): asserts value is Awaited<ReturnType<typeof createChapterProfiles>> {
  assert(Array.isArray(value) && value.length === 1189, "Profile artifact must contain exactly 1189 Chapters.");
  const ids = new Set<number>();
  for (const entry of value) {
    const book = CANONICAL_BOOKS.find((candidate) => candidate.osisId === entry?.bookCode);
    const canonical = book && Number.isSafeInteger(entry?.chapter)
      ? bookChapterToAbsoluteChapter(book.bookNumber, entry.chapter) : undefined;
    assert(entry && entry.workCode === "KJV" && typeof entry.bookCode === "string" &&
      Number.isSafeInteger(entry.chapter) && entry.chapter > 0 &&
      Number.isSafeInteger(entry.absoluteChapterNumber) && entry.absoluteChapterNumber >= 1 &&
      canonical?.valid && canonical.value === entry.absoluteChapterNumber &&
      entry.stepCount > 0 && entry.representedVerseCount > 0 &&
      entry.serializedFingerprintBytes > 0 && entry.sourceRangeSpan?.rangeCount === entry.stepCount,
    "Profile artifact contains an invalid Chapter profile.");
    assert(!ids.has(entry.absoluteChapterNumber), "Profile artifact contains a duplicate Chapter.");
    ids.add(entry.absoluteChapterNumber);
    for (const [field, count] of Object.entries(entry.nonEmptyFieldCounts)) {
      assert(typeof count === "number" && Number.isSafeInteger(count) && count >= 0 && count <= entry.stepCount,
        `Invalid profile field count: ${field}.`);
    }
    for (const [field, density] of Object.entries(entry.representationDensity)) {
      assert(typeof density === "number" && Number.isFinite(density) && density >= 0 && density <= 1,
        `Invalid profile density: ${field}.`);
    }
  }
  assert([...ids].sort((a, b) => a - b).every((id, index) => id === index + 1),
    "Profile artifact has missing canonical chapters.");
}

function assertSelectionEqual(actual: unknown, expected: unknown, label: string): void {
  assert(canonicalFingerprintJson(actual) === canonicalFingerprintJson(expected),
    `${label} differs from deterministic recomputation.`);
}

async function prepare(seed: string): Promise<void> {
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

async function validate(): Promise<void> {
  const [profilesFile, exclusionsFile, selectionFile, privateMapFile, selectionFreezeFile] = await Promise.all([
    readJson<unknown>(pathOf("profiles", "kjv-chapter-profiles.json")),
    readJson<ExclusionArtifact>(pathOf("selection", "exclusions.json")),
    readJson<SelectionArtifact>(pathOf("selection", "decoy-selection.json")),
    readJson<PrivateMapping>(pathOf("selection", "private-real-decoy-map.json")),
    readJson<SelectionFreezeManifest>(pathOf("selection", "freeze-manifest.json")),
  ]);
  assertProfileDataset(profilesFile.value);
  const profiles = profilesFile.value;
  const expectedExclusions = buildExclusionArtifact(profiles);
  assertSelectionEqual(exclusionsFile.value, expectedExclusions, "Exclusion artifact");
  assert(verifyPriorAssessmentExclusions(exclusionsFile.value).length === 0,
    "Prior Assessment target exclusions are incomplete.");
  const recomputed = selectDecoys(profiles, exclusionsFile.value, selectionFile.value.seed);
  assertSelectionEqual(selectionFile.value, recomputed.selection, "Decoy selection");
  assertSelectionEqual(privateMapFile.value, recomputed.privateMap, "Private mapping");
  assert(selectionFreezeFile.value.formatVersion === "BRMKjvFingerprintGateBLiteSelectionFreeze" &&
    selectionFreezeFile.value.seed === selectionFile.value.seed &&
    selectionFreezeFile.value.selectionHash === fileHash(selectionFile.bytes) &&
    selectionFreezeFile.value.exclusionHash === fileHash(exclusionsFile.bytes) &&
    selectionFreezeFile.value.privateMapHash === fileHash(privateMapFile.bytes),
  "Pre-assessment selection freeze is missing or mismatched.");
  let packetCount = 0;
  let responseCount = 0;
  const packetContractBytes: string[] = [];
  const schemaBytes: string[] = [];
  for (const packetMapping of privateMapFile.value.packets) {
    const packetPath = pathOf("packets", `${packetMapping.packetId.toLowerCase()}.json`);
    const packetFile = await readJson<BlindPacket>(packetPath);
    validateBlindPacket(packetFile.value, packetMapping, selectionFile.value.seed);
    assert(selectionFreezeFile.value.packetHashes[packetMapping.packetId] === fileHash(packetFile.bytes),
      `Packet ${packetMapping.packetId} differs from its pre-assessment freeze.`);
    packetContractBytes.push(canonicalFingerprintJson(packetFile.value.candidateFeatureContract));
    schemaBytes.push(canonicalFingerprintJson(packetFile.value.responseJsonSchema));
    packetCount++;
    const responsePath = pathOf("responses", `response-${packetMapping.packetId.slice(-2).toLowerCase()}.json`);
    try {
      const responseFile = await readJson<unknown>(responsePath);
      validateAssessmentResponse(responseFile.value, packetFile.value);
      responseCount++;
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
  }
  assert(packetCount === 3 && new Set(packetContractBytes).size === 1 && new Set(schemaBytes).size === 1,
    "Packet set is incomplete or frozen contract/schema differs.");
  console.log(JSON.stringify({
    status: "VALID",
    experimentId: EXPERIMENT_ID,
    opaquePacketsValidated: packetCount,
    suppliedResponsesValidated: responseCount,
    priorAssessmentTargetsExcluded: PRIOR_TARGETS_COUNT,
    privateMappingReadForValidation: true,
  }, null, 2));
}

const PRIOR_TARGETS_COUNT = 18;

async function score(): Promise<void> {
  const selectionFreezeFile = await readJson<SelectionFreezeManifest>(pathOf("selection", "freeze-manifest.json"));
  const packets = ["P1", "P2", "P3"];
  for (const label of packets) {
    const packetId = `PACKET-${label}`;
    const packetPath = pathOf("packets", `${packetId.toLowerCase()}.json`);
    const responsePath = pathOf("responses", `response-${label.toLowerCase()}.json`);
    const packetFile = await readJson<BlindPacket>(packetPath);
    const responseFile = await readJson<unknown>(responsePath);
    assert(packetFile.value.packetId === packetId, "Packet identity mismatch.");
    const scored = scoreAssessment(packetFile.value, responseFile.value, responseFile.bytes);
    const scoredBytes = encode(scored);
    const freeze = createFreezeManifest(
      packetId, fileHash(selectionFreezeFile.bytes), packetFile.bytes, responseFile.bytes, scoredBytes,
    );
    const scoredPath = pathOf("scored", `scored-${label.toLowerCase()}.json`);
    const freezePath = pathOf("scored", `freeze-${label.toLowerCase()}.json`);
    await writeFrozen(scoredPath, scoredBytes);
    await writeFrozen(freezePath, encode(freeze));
  }
  console.log(JSON.stringify({
    status: "SCORED_OPAQUELY",
    experimentId: EXPERIMENT_ID,
    packets: 3,
    privateMappingRead: false,
    selectionFreezeBound: true,
  }, null, 2));
}

async function unblind(): Promise<void> {
  const [privateMapFile, selectionFile, exclusionsFile, selectionFreezeFile] = await Promise.all([
    readJson<PrivateMapping>(pathOf("selection", "private-real-decoy-map.json")),
    readJson<SelectionArtifact>(pathOf("selection", "decoy-selection.json")),
    readJson<ExclusionArtifact>(pathOf("selection", "exclusions.json")),
    readJson<SelectionFreezeManifest>(pathOf("selection", "freeze-manifest.json")),
  ]);
  const artifacts = [];
  for (const label of ["P1", "P2", "P3"]) {
    const packetId = `PACKET-${label}`;
    const packetFile = await readJson<BlindPacket>(pathOf("packets", `${packetId.toLowerCase()}.json`));
    const responseFile = await readJson<unknown>(pathOf("responses", `response-${label.toLowerCase()}.json`));
    const scoredFile = await readJson<ScoredResult>(pathOf("scored", `scored-${label.toLowerCase()}.json`));
    const freezeFile = await readJson<FreezeManifest>(pathOf("scored", `freeze-${label.toLowerCase()}.json`));
    validateFreezeManifest(
      freezeFile.value, packetId, fileHash(selectionFreezeFile.bytes),
      packetFile.bytes, responseFile.bytes, scoredFile.bytes,
    );
    assert(validateScoredArtifactHash(scoredFile.value), `Scored result hash invalid for ${packetId}.`);
    artifacts.push({
      packet: packetFile.value, packetBytes: packetFile.bytes,
      responseBytes: responseFile.bytes, scored: scoredFile.value,
      scoredBytes: scoredFile.bytes, freeze: freezeFile.value,
    });
  }
  const mapBytes = privateMapFile.bytes;
  const result = unblindFrozenPackets({
    privateMap: privateMapFile.value,
    privateMapBytes: mapBytes,
    selection: selectionFile.value,
    selectionBytes: selectionFile.bytes,
    exclusions: exclusionsFile.value,
    exclusionsBytes: exclusionsFile.bytes,
    selectionFreeze: selectionFreezeFile.value,
    selectionFreezeBytes: selectionFreezeFile.bytes,
    packets: artifacts,
  });
  const jsonBytes = encode(result);
  const report = [
    "# KJV Fingerprint Gate B-lite V1 result",
    "",
    `Outcome: **${result.gateOutcome}**`,
    "",
    ...result.packets.flatMap((packet) => [
      `## ${packet.packetId}`,
      "",
      `- Real: ${packet.realCandidateIdentity.bookCode} ${packet.realCandidateIdentity.chapter} (${packet.realCandidateId})`,
      `- Rank: ${packet.realPairRank}; score: ${packet.realPairScore}; best-decoy score: ${packet.bestDecoyScore}; margin: ${packet.realPairMargin}`,
      `- Decoys: ${packet.decoyIdentities.map((entry) =>
        `${entry.role}: ${entry.coordinate.bookCode} ${entry.coordinate.chapter} (${entry.candidateId})`,
      ).join("; ")}`,
      "",
    ]),
    "## Review notes",
    "",
    ...(result.reviewRequiredReasons.length ? result.reviewRequiredReasons.map((reason) => `- ${reason}`) : ["- None."]),
    "",
  ].join("\n");
  await writeFrozen(pathOf("result", "calibration-result.json"), jsonBytes);
  await writeFrozen(pathOf("result", "calibration-result.md"), new TextEncoder().encode(report));
  console.log(JSON.stringify({
    status: "UNBLINDED",
    gateOutcome: result.gateOutcome,
    packets: result.packets.length,
    outputDirectory: relative(ROOT, BASE),
  }, null, 2));
}

export async function runGateBLiteCli(argv: readonly string[]): Promise<void> {
  const commandIndex = argv.findIndex((argument) =>
    ["prepare", "validate", "score", "unblind"].includes(argument));
  const command = argv[commandIndex];
  const args = commandIndex < 0 ? [] : argv.slice(commandIndex + 1).filter((argument) => argument !== "--");
  if (command === "prepare") return prepare(parseSeed(args));
  if (command === "validate") return validate();
  if (command === "score") return score();
  if (command === "unblind") return unblind();
  throw new Error("Usage: gateBLite <prepare|validate|score|unblind> [--seed=VALUE]");
}

if (process.argv[1] && resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  runGateBLiteCli(process.argv.slice(2)).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unexpected Gate B-lite failure.";
    console.error(message);
    process.exitCode = 1;
  });
}
