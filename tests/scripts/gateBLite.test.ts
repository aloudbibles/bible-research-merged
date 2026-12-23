import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type {
  FingerprintArtifact, FingerprintRevision, Passage, PersistedFingerprintStep,
  TextualWitnessReference, VocabularySnapshot,
} from "../../src/core/fingerprint/FingerprintPersistence";
import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../src/core/scripture/standardBookStructure";
import { bookChapterToAbsoluteChapter } from "../../src/core/scripture/chapterCoordinates";
import { deterministicJson } from "../../src/core/fingerprint/import/deterministicJson";
import {
  DEFAULT_SEED, EXPERIMENT_ID, FORMAT_VERSION, PRIMARY_FAMILIES, REAL_PAIRS,
} from "../../scripts/fingerprint/gateBLite/contract";
import { ASSESSMENT_COUNT_KEYS } from "../../scripts/fingerprint/gateBLite/types";
import {
  assessGateOutcome, createFreezeManifest, primaryQualificationReasons, scoreAssessment,
  validateAssessmentResponse, validateFreezeManifest, validateScoredArtifactHash,
} from "../../scripts/fingerprint/gateBLite/assessment";
import {
  compareUnblindedRunSets, parseRunSet, parseRunSetComparison,
  resolveRunSetCommandAction, runSetArtifactPaths,
  sealRunSetUnblindedResult, validateRunSetUnblindedResult,
} from "../../scripts/fingerprint/gateBLite/cli";
import {
  assertRunSetFreezeIdentity, freezeRunSet, scoreRunSet,
  validateRunSetFreezeManifest, validateRunSetResponses,
  type RunSetFreezeIO, type RunSetScoreIO, type RunSetStageFile,
} from "../../scripts/fingerprint/gateBLite/runSetStages";
import { buildBlindPackets, validateBlindPacket } from "../../scripts/fingerprint/gateBLite/packets";
import { createChapterProfile, createChapterProfiles } from "../../scripts/fingerprint/gateBLite/profiles";
import {
  buildExclusionArtifact, selectDecoys, verifyPriorAssessmentExclusions,
} from "../../scripts/fingerprint/gateBLite/selection";
import { unblindFrozenPackets, unblindPacket } from "../../scripts/fingerprint/gateBLite/unblind";
import type {
  AssessmentCounts, AssessmentFinding, AssessmentResponse,
  ChapterCoordinate, ChapterProfile, GateBLitePacketId, GateBLiteRunSetId,
  NativeChapterFingerprint, PrivateMapping, RunSetCandidateSummary, RunSetFreezeManifest,
  RunSetPacketResult, RunSetUnblindedResult, ScoredResult, SelectionFreezeManifest,
  UnblindedPacketResult,
} from "../../scripts/fingerprint/gateBLite/types";
import type { RunSetValidationReport } from "../../scripts/fingerprint/gateBLite/runSetStages";

const createdAt = "2026-01-01T00:00:00.000Z";
const packetIds = ["PACKET-P1", "PACKET-P2", "PACKET-P3"] as const satisfies readonly GateBLitePacketId[];

function runSetCandidate(
  candidateId: string,
  role: RunSetCandidateSummary["role"],
): RunSetCandidateSummary {
  return {
    candidateId, role, score: 5, qualifyingPrimaryFamilies: ["ACTOR"],
    qualifyingPrimaryCount: 1, genericFindingCount: 0, backgroundFindingCount: 0,
    unresolvedFindingCount: 0, mechanicallyDowngradedCount: 0, familyCapExcludedCount: 0,
  };
}

function runSetPacket(packetId: GateBLitePacketId): RunSetPacketResult {
  return {
    packetId,
    realCandidateId: `${packetId}-real`,
    realCandidateIdentity: { bookCode: "Gen", chapter: 1, absoluteChapterNumber: 1 },
    decoyCandidateIds: [`${packetId}-a`, `${packetId}-b`],
    decoyIdentities: [
      { candidateId: `${packetId}-a`, role: "DECOY_A", coordinate: { bookCode: "Exod", chapter: 1, absoluteChapterNumber: 51 } },
      { candidateId: `${packetId}-b`, role: "DECOY_B", coordinate: { bookCode: "Lev", chapter: 1, absoluteChapterNumber: 91 } },
    ],
    realPairRank: 1, realPairRanksLast: false, realPairScore: 5, bestDecoyScore: 3,
    realPairMargin: 2, realPrimaryQualifyingCount: 1, bestDecoyPrimaryQualifyingCount: 0,
    bestDecoyGenericRates: [], realGenericRate: 0, unresolvedCounts: {}, pairwiseWinStatus: "WIN",
    candidateSummaries: [
      runSetCandidate(`${packetId}-real`, "REAL"),
      runSetCandidate(`${packetId}-a`, "DECOY_A"),
      runSetCandidate(`${packetId}-b`, "DECOY_B"),
    ],
    mechanicalDowngradeCount: 0, familyCapExcludedCount: 0,
  };
}

function runSetResult(runSetId: GateBLiteRunSetId): RunSetUnblindedResult {
  return sealRunSetUnblindedResult({
    formatVersion: "BRMKjvFingerprintGateBLiteRunSetUnblinded",
    experimentId: EXPERIMENT_ID,
    runSetId,
    scoreFreezeHash: "a".repeat(64),
    gateOutcome: "PASS",
    packets: packetIds.map(runSetPacket),
    checks: { gate: true },
    reviewRequiredReasons: [],
  });
}

function fakeStep(bookCode: string, chapter: number, order = 1): PersistedFingerprintStep {
  const book = CANONICAL_BOOKS.find((entry) => entry.osisId === bookCode)!;
  return {
    stepId: `source:${bookCode}.${chapter}.${order}`,
    stepLabel: `S${String(order).padStart(2, "0")}`,
    stepOrder: order,
    sourceRange: `${book.title} ${chapter}:${order}`,
    sourceSummary: "Synthetic structural summary; not Scripture text.",
    actorObservation: "An actor is represented.",
    actionObservation: "An action is represented.",
    targetObservation: "A target is represented.",
    resultingStateObservation: "A state is represented.",
    relationOrderObservation: order === 1 ? "START" : "THEN",
    uncertainty: null,
    multiActionPressure: false,
    multiParticipantPressure: false,
    granularityPressure: false,
    extension: { prepared: { discourseMode: "NARRATIVE", temporalOrientation: "PAST" } },
    resolutions: [],
  };
}

function nativeChapter(coordinate: ChapterCoordinate, sourceSummary?: string): NativeChapterFingerprint {
  const book = CANONICAL_BOOKS.find((entry) => entry.osisId === coordinate.bookCode)!;
  const passage: Passage = {
    passageId: `passage:${coordinate.bookCode}.${coordinate.chapter}`,
    bookCode: coordinate.bookCode, startChapter: coordinate.chapter, startVerse: 1,
    endChapter: coordinate.chapter, endVerse: 1,
    canonicalLabel: `${coordinate.bookCode}.${coordinate.chapter}.1-${coordinate.bookCode}.${coordinate.chapter}.1`,
    createdAt,
  };
  const artifact: FingerprintArtifact = {
    artifactId: `artifact:${coordinate.bookCode}.${coordinate.chapter}`,
    passageId: passage.passageId, artifactType: "PASSAGE_FINGERPRINT",
    artifactKey: `key:${coordinate.bookCode}.${coordinate.chapter}`, createdAt,
  };
  const witness: TextualWitnessReference = {
    witnessRefId: `witness:${coordinate.bookCode}.${coordinate.chapter}`,
    passageId: passage.passageId, workCode: "KJV", languageCode: "en-UK",
    sourceVersion: null, contentHash: null, createdAt,
  };
  const vocabulary: VocabularySnapshot = {
    snapshotId: "vocabulary:synthetic", snapshotCode: "SYNTHETIC",
    snapshotVersion: "1", status: "FROZEN", definition: { synthetic: true },
    contentHash: "0".repeat(64), createdAt,
  };
  const steps = [fakeStep(book.osisId, coordinate.chapter, 1)];
  if (sourceSummary) steps[0] = { ...steps[0]!, sourceSummary };
  const revision: FingerprintRevision = {
    revisionId: `revision:${coordinate.bookCode}.${coordinate.chapter}`,
    revisionNumber: 1,
    artifact,
    passage,
    witness,
    vocabulary,
    parentRevisionId: null,
    supersedesRevisionId: null,
    methodCode: "METHOD_B",
    contractVersion: "synthetic-v1",
    generatorType: "SYSTEM",
    generatorIdentity: "synthetic-fixture",
    generationStatus: "GENERATED",
    usabilityJudgment: null,
    createdAt,
    steps,
  };
  return {
    coordinate, revision,
    serializedFingerprintBytes: new TextEncoder().encode(deterministicJson(revision)).byteLength,
  };
}

function syntheticProfile(
  bookCode: string, chapter: number, absoluteChapterNumber: number,
): ChapterProfile {
  const fields = {
    sourceRange: 1, sourceSummary: 1, actorObservation: 1, actionObservation: 1,
    targetObservation: 1, resultingStateObservation: 1, relationOrderObservation: 1,
    uncertainty: 0, resolution: 0, discourseMode: 1, temporalOrientation: 1,
  };
  return {
    workCode: "KJV", bookCode, chapter, absoluteChapterNumber,
    stepCount: 1, representedVerseCount: 1, serializedFingerprintBytes: 1200,
    sourceRangeSpan: { rangeCount: 1, minimumVerses: 1, maximumVerses: 1, meanVerses: 1 },
    nonEmptyFieldCounts: fields,
    representationDensity: Object.fromEntries(Object.keys(fields).map((field) => [field, fields[field as keyof typeof fields]])),
    unsupportedProfileDimensions: [],
  };
}

function allSyntheticProfiles(): ChapterProfile[] {
  return CANONICAL_BOOKS.flatMap((book) => Array.from({ length: book.chapterCount }, (_, index) => {
    const chapter = index + 1;
    const absolute = bookChapterToAbsoluteChapter(book.bookNumber, chapter);
    if (!absolute.valid) throw new Error("Synthetic canonical coordinate failed.");
    return syntheticProfile(book.osisId, chapter, absolute.value);
  }));
}

function profileAt(profiles: readonly ChapterProfile[], bookCode: string, chapter: number): ChapterProfile {
  const profile = profiles.find((entry) => entry.bookCode === bookCode && entry.chapter === chapter);
  if (!profile) throw new Error(`Missing synthetic profile ${bookCode}.${chapter}.`);
  return profile;
}

function shapedProfile(
  profile: ChapterProfile,
  stepCount: number,
  density = 1,
): ChapterProfile {
  return {
    ...profile,
    stepCount,
    representedVerseCount: stepCount,
    serializedFingerprintBytes: stepCount * 1200,
    nonEmptyFieldCounts: Object.fromEntries(Object.keys(profile.nonEmptyFieldCounts).map((field) =>
      [field, Math.round(stepCount * density)])),
    representationDensity: Object.fromEntries(Object.keys(profile.representationDensity).map((field) =>
      [field, density])),
  };
}

function p1SelectionFixture(options: {
  readonly anchorSteps: number;
  readonly targetSteps: number;
  readonly candidateSteps: readonly [number, number, number];
  readonly anchorDensity?: number;
  readonly targetDensity?: number;
  readonly emphasizedCandidateDensity?: number;
}): { readonly profiles: readonly ChapterProfile[]; readonly exclusions: ReturnType<typeof buildExclusionArtifact> } {
  const initial = allSyntheticProfiles();
  const initialExclusions = buildExclusionArtifact(initial);
  const excludedIds = new Set(initialExclusions.excluded.map((entry) =>
    `${entry.coordinate.bookCode}.${entry.coordinate.chapter}`));
  const referenceIds = new Set<string>();
  const pairCoordinates = [
    { anchor: ["1Kgs", 4], real: ["Job", 12] },
    { anchor: ["Prov", 11], real: ["Lev", 14] },
    { anchor: ["Ezek", 12], real: ["2Thess", 2] },
  ] as const;
  for (const pair of pairCoordinates) {
    referenceIds.add(`${pair.anchor[0]}.${pair.anchor[1]}`);
    referenceIds.add(`${pair.real[0]}.${pair.real[1]}`);
  }
  const candidateProfiles = initial.filter((profile) =>
    !excludedIds.has(`${profile.bookCode}.${profile.chapter}`) &&
    !referenceIds.has(`${profile.bookCode}.${profile.chapter}`),
  ).slice(0, 5);
  if (candidateProfiles.length !== 5) throw new Error("Insufficient synthetic decoy coordinates.");
  const candidates = candidateProfiles.map((profile) =>
    `${profile.bookCode}.${profile.chapter}`);
  const updated = new Map(initial.map((profile) => [
    `${profile.bookCode}.${profile.chapter}`,
    shapedProfile(profile, 1000, 0),
  ]));
  const setShape = (bookCode: string, chapter: number, steps: number, density = 1) => {
    const id = `${bookCode}.${chapter}`;
    const original = profileAt(initial, bookCode, chapter);
    updated.set(id, shapedProfile(original, steps, density));
  };
  for (const pair of pairCoordinates.slice(1)) {
    setShape(pair.anchor[0], pair.anchor[1], 100, 0);
    setShape(pair.real[0], pair.real[1], 100, 0);
  }
  for (const id of candidates.slice(3)) {
    const [bookCode, chapter] = id.split(".");
    setShape(bookCode!, Number(chapter), 100, 0);
  }
  const anchorDensity = options.anchorDensity ?? 1;
  const targetDensity = options.targetDensity ?? 1;
  setShape("1Kgs", 4, options.anchorSteps, anchorDensity);
  setShape("Job", 12, options.targetSteps, targetDensity);
  for (const [index, steps] of options.candidateSteps.entries()) {
    const [bookCode, chapter] = candidates[index]!.split(".");
    const profile = shapedProfile(
      profileAt(initial, bookCode!, Number(chapter)),
      steps,
      targetDensity,
    );
    const emphasizedDensity = options.emphasizedCandidateDensity;
    if (index === 2 && emphasizedDensity !== undefined) {
      const emphasized = new Set([
        "actorObservation", "targetObservation", "actionObservation", "resultingStateObservation",
      ]);
      updated.set(`${bookCode}.${chapter}`, {
        ...profile,
        representationDensity: Object.fromEntries(Object.entries(profile.representationDensity).map(([field, value]) =>
          [field, emphasized.has(field) ? emphasizedDensity : value])),
      });
    } else {
      updated.set(`${bookCode}.${chapter}`, profile);
    }
  }
  const profiles = initial.map((profile) =>
    updated.get(`${profile.bookCode}.${profile.chapter}`)!);
  return { profiles, exclusions: buildExclusionArtifact(profiles) };
}

function selectedSyntheticChapters(mapping: PrivateMapping): NativeChapterFingerprint[] {
  const coordinates = mapping.packets.flatMap((packet) =>
    [packet.anchor, ...packet.candidates.map((candidate) => candidate.coordinate)]);
  const unique = new Map(coordinates.map((coordinate) =>
    [`${coordinate.bookCode}.${coordinate.chapter}`, coordinate]));
  return [...unique.values()].map((coordinate) => nativeChapter(coordinate));
}

function zeroCounts(): AssessmentCounts {
  return Object.fromEntries(ASSESSMENT_COUNT_KEYS.map((key) => [key, 0])) as AssessmentCounts;
}

function makeFinding(
  findingId: string,
  candidateFamily: AssessmentFinding["candidateFamily"],
  anchorId: string,
  candidateId: string,
  classification: AssessmentFinding["finalClassification"] = "PRIMARY_QUALIFYING",
  overrides: Partial<AssessmentFinding> = {},
): AssessmentFinding {
  const familyChecks: AssessmentFinding["familyChecks"] =
    candidateFamily === "INV-CAND-001"
      ? { stateOrPerceptionPresentOnBothSides: true, divergentOutcomePresentOnBothSides: true }
      : candidateFamily === "INV-CAND-002"
        ? { resourceTransferPresentOnBothSides: true, moralSocialOutcomePresentOnBothSides: true }
        : candidateFamily === "INV-CAND-003"
          ? { humanClaimPresentOnBothSides: true, authoritativeCorrectionPresentOnBothSides: true }
          : {};
  return {
    findingId, candidateFamily,
    anchorEvidence: [anchorId], candidateEvidence: [candidateId],
    anchorStructure: "Synthetic Anchor structure.",
    candidateStructure: "Synthetic Candidate structure.",
    correspondence: "Synthetic correspondence claim.",
    materialDifference: "Synthetic material difference.",
    specificity: "HIGH", explanationCost: "LOW", genericity: "LOW",
    schemaCommonality: "LOW", dualSidedStatus: "COMPLETE",
    unsupportedInference: "NONE", finalClassification: classification,
    familyChecks, ...overrides,
  };
}

function responseFor(
  packet: ReturnType<typeof buildBlindPackets>[number],
  privateMap: PrivateMapping,
): AssessmentResponse {
  const mapping = privateMap.packets.find((entry) => entry.packetId === packet.packetId)!;
  return {
    formatVersion: FORMAT_VERSION, experimentId: EXPERIMENT_ID, packetId: packet.packetId,
    assessor: { provider: "synthetic", modelOrAgent: "test-agent", runId: packet.packetId },
    pairs: packet.candidates.map((candidate) => {
      const identity = mapping.candidates.find((entry) => entry.candidateId === candidate.candidateId)!;
      const anchorStep = packet.anchor.steps[0]!;
      const candidateStep = candidate.steps[0]!;
      const isReal = identity.role === "REAL";
      const finding = makeFinding(
        `${candidate.candidateId}-F1`,
        isReal ? "INV-CAND-001" : "INV-CAND-004",
        anchorStep.stepId,
        candidateStep.stepId,
        isReal ? "PRIMARY_QUALIFYING" : "SECONDARY_OBSERVATION",
      );
      return {
        candidateId: candidate.candidateId,
        findings: [finding],
        reportedCounts: zeroCounts(),
        reportedScore: 0,
        confidence: "Synthetic test confidence.",
        unresolvedNotes: [],
      };
    }),
    reportedRanking: packet.candidates.map((candidate) => candidate.candidateId),
    boundaryValidation: {
      usesOnlySuppliedFingerprints: true, noIdentityInference: true, noScriptureText: true,
      noFormulaReconstruction: true, sameMethodAppliedToAllCandidates: true,
    },
  };
}

function setup(seed = DEFAULT_SEED) {
  const profiles = allSyntheticProfiles();
  const exclusions = buildExclusionArtifact(profiles);
  const selected = selectDecoys(profiles, exclusions, seed);
  const chapters = selectedSyntheticChapters(selected.privateMap);
  const packets = buildBlindPackets(selected.selection, selected.privateMap, chapters);
  return { profiles, exclusions, ...selected, chapters, packets };
}

const sha = (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const bytes = (value: unknown) => new TextEncoder().encode(deterministicJson(value));

function runSetStageHarness(runSetId: GateBLiteRunSetId = "copilot") {
  const state = setup();
  const packetFiles = new Map(state.packets.map((packet) =>
    [packet.packetId, { value: packet, bytes: bytes(packet) }] as const));
  const responseFiles = new Map(state.packets.map((packet) => {
    const response = responseFor(packet, state.privateMap);
    return [packet.packetId, { value: response, bytes: bytes(response) }] as const;
  }));
  const packetHashes = Object.fromEntries([...packetFiles].map(([packetId, file]) => [packetId, sha(file.bytes)]));
  const selectionFreeze: SelectionFreezeManifest = {
    formatVersion: "BRMKjvFingerprintGateBLiteSelectionFreeze",
    experimentId: EXPERIMENT_ID,
    seed: DEFAULT_SEED,
    selectionHash: sha(bytes(state.selection)),
    exclusionHash: sha(bytes(state.exclusions)),
    privateMapHash: sha(bytes(state.privateMap)),
    packetHashes,
  };
  const selectionFreezeFile = { value: selectionFreeze, bytes: bytes(selectionFreeze) };
  const accessLog: string[] = [];
  const scoredFiles = new Map<GateBLitePacketId, RunSetStageFile<ScoredResult>>();
  let validationFile: RunSetStageFile<unknown> | undefined;
  let freezeFile: RunSetStageFile<RunSetFreezeManifest> | undefined;
  let privateMapOpenAttempts = 0;
  const forbiddenReadCapability = (): never => {
    privateMapOpenAttempts++;
    throw new Error("Private mapping access is forbidden in this test stage.");
  };
  const publicInputReader = {
    readSelectionFreeze: async () => {
      accessLog.push("selection-freeze");
      return selectionFreezeFile;
    },
    readPacket: async (packetId: GateBLitePacketId) => {
      accessLog.push(`packet:${packetId}`);
      return packetFiles.get(packetId)!;
    },
    readResponse: async (requestedRunSetId: GateBLiteRunSetId, packetId: GateBLitePacketId) => {
      accessLog.push(`response:${requestedRunSetId}:${packetId}`);
      if (requestedRunSetId !== runSetId) throw new Error("Unexpected run-set response request.");
      return responseFiles.get(packetId)!;
    },
  };
  const scoreIO: RunSetScoreIO & { readPrivateMap: () => never } = Object.assign({
    ...publicInputReader,
    writeValidation: async (requestedRunSetId: GateBLiteRunSetId, value: Uint8Array) => {
      accessLog.push(`write-validation:${requestedRunSetId}`);
      validationFile = { value: JSON.parse(new TextDecoder().decode(value)), bytes: value };
    },
    writeScored: async (
      requestedRunSetId: GateBLiteRunSetId,
      packetId: GateBLitePacketId,
      value: Uint8Array,
    ) => {
      accessLog.push(`write-scored:${requestedRunSetId}:${packetId}`);
      scoredFiles.set(packetId, { value: JSON.parse(new TextDecoder().decode(value)), bytes: value });
    },
  }, { readPrivateMap: forbiddenReadCapability });
  const freezeIO: RunSetFreezeIO & { readPrivateMap: () => never } = Object.assign({
    ...publicInputReader,
    readValidation: async (requestedRunSetId: GateBLiteRunSetId) => {
      accessLog.push(`read-validation:${requestedRunSetId}`);
      if (requestedRunSetId !== runSetId || !validationFile) throw new Error("Validation report unavailable.");
      return validationFile as RunSetStageFile<RunSetValidationReport>;
    },
    readScored: async (requestedRunSetId: GateBLiteRunSetId, packetId: GateBLitePacketId) => {
      accessLog.push(`read-scored:${requestedRunSetId}:${packetId}`);
      if (requestedRunSetId !== runSetId || !scoredFiles.has(packetId)) throw new Error("Scored artifact unavailable.");
      return scoredFiles.get(packetId)!;
    },
    writeFreeze: async (requestedRunSetId: GateBLiteRunSetId, value: Uint8Array) => {
      accessLog.push(`write-freeze:${requestedRunSetId}`);
      freezeFile = { value: JSON.parse(new TextDecoder().decode(value)), bytes: value };
    },
  }, { readPrivateMap: forbiddenReadCapability });
  return {
    state, accessLog, scoreIO, freezeIO, scoredFiles, get validationFile() { return validationFile; },
    get freezeFile() { return freezeFile; }, get privateMapOpenAttempts() { return privateMapOpenAttempts; },
    forbiddenReadCapability,
    getSourceHashes: () => [...packetFiles.values(), ...responseFiles.values()].map((file) => sha(file.bytes)),
  };
}

describe("KJV Fingerprint Gate B-lite V1", () => {
  it("creates deterministic mechanical chapter profiles from persisted fields and exact Step ranges", () => {
    const input = nativeChapter({ bookCode: "Gen", chapter: 1, absoluteChapterNumber: 1 });
    const first = createChapterProfile(input);
    const second = createChapterProfile(input);
    expect(first).toEqual(second);
    expect(first).toMatchObject({
      workCode: "KJV", bookCode: "Gen", chapter: 1, absoluteChapterNumber: 1,
      stepCount: 1, representedVerseCount: 1,
      nonEmptyFieldCounts: { actorObservation: 1, actionObservation: 1, discourseMode: 1 },
    });
  });

  it("accepts exactly 1189 ordered chapter profiles and rejects a missing chapter", () => {
    const coordinates = allSyntheticProfiles().map((profile) => nativeChapter(profile));
    const result = createChapterProfiles(coordinates);
    expect(result).toHaveLength(TOTAL_CHAPTERS);
    expect(result[0]!.absoluteChapterNumber).toBe(1);
    expect(result.at(-1)!.absoluteChapterNumber).toBe(1189);
    expect(() => createChapterProfiles(coordinates.slice(1))).toThrow(/1189/u);
  });

  it("excludes every anchor, real target, and Assessment 001-006 target with reasons", () => {
    const state = setup();
    expect(verifyPriorAssessmentExclusions(state.exclusions)).toEqual([]);
    expect(state.exclusions.excluded.some((entry) => entry.reasons.includes("A006_PRIOR_TARGET"))).toBe(true);
    expect(state.selection.packets).toHaveLength(3);
  });

  it("selects deterministic, distinct decoys under bounded matching relaxations", () => {
    const state = setup();
    const repeated = selectDecoys(state.profiles, state.exclusions, DEFAULT_SEED);
    expect(repeated).toEqual({ selection: state.selection, privateMap: state.privateMap });
    expect(bytes(repeated.selection)).toEqual(bytes(state.selection));
    const repeatedPackets = buildBlindPackets(repeated.selection, repeated.privateMap, state.chapters);
    expect(repeatedPackets.map(bytes)).toEqual(state.packets.map(bytes));
    for (const packet of state.selection.packets) {
      expect(packet.decoys).toHaveLength(2);
      expect(new Set(packet.decoys.map((entry) => `${entry.coordinate.bookCode}.${entry.coordinate.chapter}`)).size).toBe(2);
      expect(packet.decoys.every((entry) => entry.relaxationLevel >= 0 && entry.relaxationLevel <= 2)).toBe(true);
      expect(packet.decoys.every((entry) => entry.constraintsPassed.length === 5)).toBe(true);
      expect(packet.decoys.every((entry) =>
        entry.candidateDifficultyBaseline === "REAL_TARGET" &&
        entry.anchorConfoundReference === "ANCHOR")).toBe(true);
    }
  });

  it("matches DECOY_A to the Real Target rather than the Anchor", () => {
    const fixture = p1SelectionFixture({
      anchorSteps: 10, targetSteps: 12, candidateSteps: [10, 12, 13],
    });
    const selection = selectDecoys(fixture.profiles, fixture.exclusions, DEFAULT_SEED).selection;
    const decoyA = selection.packets.find((packet) => packet.packetId === "PACKET-P1")!.decoys[0];
    expect(profileAt(fixture.profiles, decoyA.coordinate.bookCode, decoyA.coordinate.chapter).stepCount).toBe(12);
    expect(decoyA.structuralDistanceComponents.stepCountAbsolute).toBe(0);
    expect(decoyA.difficultyDistanceFromRealTarget).toBe(0);
    expect(decoyA.anchorConfoundDistance).toBeNull();
    expect(decoyA.finalSelectionScore).toBe(decoyA.difficultyDistanceFromRealTarget);
    expect(selection.generationConfiguration.decoyAObjective)
      .toBe("MINIMUM_REAL_TARGET_STRUCTURAL_DISTANCE");
  });

  it("requires DECOY_B to pass Real Target hard constraints before anchor emphasis", () => {
    const fixture = p1SelectionFixture({
      anchorSteps: 100, targetSteps: 12, candidateSteps: [100, 12, 13],
    });
    const selection = selectDecoys(fixture.profiles, fixture.exclusions, DEFAULT_SEED).selection;
    const decoys = selection.packets.find((packet) => packet.packetId === "PACKET-P1")!.decoys;
    expect(decoys.map((decoy) =>
      profileAt(fixture.profiles, decoy.coordinate.bookCode, decoy.coordinate.chapter).stepCount,
    )).toEqual(expect.arrayContaining([12, 13]));
    expect(decoys.every((decoy) => decoy.constraintsPassed.length === 5)).toBe(true);
    expect(selection.generationConfiguration.decoyBEligibility).toBe("REAL_TARGET_HARD_CONSTRAINTS");
  });

  it("records separate Real Target difficulty and Anchor-confound distances for DECOY_B", () => {
    const fixture = p1SelectionFixture({
      anchorSteps: 12,
      targetSteps: 12,
      candidateSteps: [12, 12, 12],
      anchorDensity: 1,
      targetDensity: 0.5,
      emphasizedCandidateDensity: 0.75,
    });
    const selection = selectDecoys(fixture.profiles, fixture.exclusions, DEFAULT_SEED).selection;
    const packet = selection.packets.find((entry) => entry.packetId === "PACKET-P1")!;
    const decoyA = packet.decoys[0];
    const decoyB = packet.decoys[1];
    expect(decoyB.difficultyDistanceFromRealTarget).toBe(0.125);
    if (decoyB.anchorConfoundDistance === null) throw new Error("DECOY_B must record its Anchor distance.");
    expect(decoyB.anchorConfoundDistance).toBe(0.25);
    const exactDifficultyAlternative = fixture.profiles.find((profile) =>
      profile.stepCount === 12 &&
      profile.bookCode !== "Job" &&
      !(profile.bookCode === decoyA.coordinate.bookCode && profile.chapter === decoyA.coordinate.chapter) &&
      Object.values(profile.representationDensity).every((value) => value === 0.5));
    expect(exactDifficultyAlternative).toBeDefined();
    expect(decoyB.finalSelectionScore).toBeLessThan(0.5);
    expect(decoyB.finalSelectionScore).toBe(
      decoyB.difficultyDistanceFromRealTarget + decoyB.anchorConfoundDistance,
    );
    expect(decoyB.candidateDifficultyBaseline).toBe("REAL_TARGET");
    expect(decoyB.anchorConfoundReference).toBe("ANCHOR");
    expect(selection.generationConfiguration).toMatchObject({
      decoyBEligibility: "REAL_TARGET_HARD_CONSTRAINTS",
      decoyBObjective: "REAL_TARGET_DIFFICULTY_PLUS_ANCHOR_CONFOUND_EMPHASIS",
      decoyBScoreFormula: "DIFFICULTY_DISTANCE_PLUS_ANCHOR_CONFOUND_DISTANCE",
      noCanonicalDistance: true,
    });
  });

  it("keeps selected coordinates stable across seeds while changing opaque IDs or candidate order", () => {
    const first = setup("seed-one");
    const second = setup("seed-two");
    expect(second.selection.packets.map((packet) =>
      packet.decoys.map((entry) => entry.coordinate),
    )).toEqual(first.selection.packets.map((packet) =>
      packet.decoys.map((entry) => entry.coordinate),
    ));
    expect(second.privateMap).not.toEqual(first.privateMap);
    expect(second.packets.map((packet) => packet.candidates.map((candidate) => candidate.candidateId)))
      .not.toEqual(first.packets.map((packet) => packet.candidates.map((candidate) => candidate.candidateId)));
  });

  it("keeps private identities and real/decoy labels out of packets and catches identity leakage", () => {
    const state = setup();
    const packetText = JSON.stringify(state.packets[0]);
    expect(packetText).not.toContain("privateMap");
    expect(packetText).not.toContain("DECOY_A");
    expect(packetText).not.toContain("REAL");
    expect(packetText).not.toContain(state.privateMap.packets[0]!.anchor.bookCode);
    expect(() => validateBlindPacket(state.packets[0]!, state.privateMap.packets[0]!, DEFAULT_SEED)).not.toThrow();

    const leakedCoordinate = state.privateMap.packets[0]!.anchor;
    const chapters = selectedSyntheticChapters(state.privateMap).map((chapter) =>
      chapter.coordinate.bookCode === leakedCoordinate.bookCode &&
      chapter.coordinate.chapter === leakedCoordinate.chapter
        ? nativeChapter(chapter.coordinate, `${chapter.revision.passage.bookCode} ${chapter.coordinate.chapter}`)
        : chapter,
    );
    expect(() => buildBlindPackets(state.selection, state.privateMap, chapters)).toThrow(/identity leaked/u);
  });

  it("validates response schema and exact candidate and Step-evidence sets", () => {
    const state = setup();
    const packet = state.packets[0]!;
    const response = responseFor(packet, state.privateMap);
    expect(validateAssessmentResponse(response, packet)).toEqual(response);
    const unknownCandidate = {
      ...response, pairs: response.pairs.map((pair, index) =>
        index === 0 ? { ...pair, candidateId: "CANDIDATE-UNKNOWN" } : pair),
    };
    expect(() => validateAssessmentResponse(unknownCandidate, packet)).toThrow(/Unknown candidate/u);
    const extraIdentityField = { ...response, realCandidate: "Job 12" };
    expect(() => validateAssessmentResponse(extraIdentityField, packet)).toThrow(/unsupported properties/u);
    const wrongStep = {
      ...response,
      pairs: response.pairs.map((pair, index) => index === 0 ? {
        ...pair, findings: pair.findings.map((finding) => ({
          ...finding, candidateEvidence: ["STEP 99"],
        })),
      } : pair),
    };
    expect(() => validateAssessmentResponse(wrongStep, packet)).toThrow(/exact Candidate Step IDs/u);
  });

  it("mechanically downgrades a primary that fails a required condition and applies the per-family cap", () => {
    const state = setup();
    const packet = state.packets[0]!;
    const candidate = packet.candidates[0]!;
    const anchorStep = packet.anchor.steps[0]!.stepId;
    const candidateStep = candidate.steps[0]!.stepId;
    const downgraded = makeFinding("LOW-SPEC", "INV-CAND-001", anchorStep, candidateStep,
      "PRIMARY_QUALIFYING", { specificity: "MEDIUM" });
    expect(primaryQualificationReasons(downgraded)).toContain("specificity is not HIGH");
    const pair = {
      candidateId: candidate.candidateId,
      findings: [
        downgraded,
        makeFinding("F-2", "INV-CAND-001", anchorStep, candidateStep),
        makeFinding("F-1", "INV-CAND-001", anchorStep, candidateStep),
        makeFinding("F-3", "INV-CAND-001", anchorStep, candidateStep),
      ],
      reportedCounts: zeroCounts(), reportedScore: 999, confidence: "test", unresolvedNotes: [],
    };
    const response: AssessmentResponse = {
      ...responseFor(packet, state.privateMap),
      pairs: [pair, ...responseFor(packet, state.privateMap).pairs.slice(1)],
    };
    const scored = scoreAssessment(packet, response, bytes(response));
    const result = scored.candidates.find((entry) => entry.candidateId === candidate.candidateId)!;
    expect(result.counts.PRIMARY_HIGH_SPECIFICITY_COUNT).toBe(2);
    expect(result.mechanicallyDowngradedFindings[0]!.findingId).toBe("LOW-SPEC");
    expect(result.familyCapExcludedFindings).toHaveLength(1);
    expect(result.findings[0]).toEqual(downgraded);
  });

  it("recomputes score and all count categories instead of trusting reported values", () => {
    const state = setup();
    const packet = state.packets[0]!;
    const response = responseFor(packet, state.privateMap);
    const realId = state.privateMap.packets.find((entry) => entry.packetId === packet.packetId)!
      .candidates.find((entry) => entry.role === "REAL")!.candidateId;
    const realPair = response.pairs.find((pair) => pair.candidateId === realId)!;
    const realCandidate = packet.candidates.find((candidate) => candidate.candidateId === realId)!;
    const findings = [
      ...realPair.findings,
      makeFinding("GENERIC", "INV-CAND-004", packet.anchor.steps[0]!.stepId,
        realCandidate.steps[0]!.stepId, "SECONDARY_OBSERVATION", {
          genericity: "HIGH", schemaCommonality: "HIGH", explanationCost: "HIGH",
          unsupportedInference: "MINOR", dualSidedStatus: "PARTIAL",
        }),
    ];
    const edited = {
      ...response,
      pairs: response.pairs.map((pair) => pair.candidateId === realId
        ? { ...pair, findings, reportedScore: 12345 } : pair),
    };
    const scored = scoreAssessment(packet, edited, bytes(edited));
    const result = scored.candidates.find((entry) => entry.candidateId === realId)!;
    expect(result.counts.PRIMARY_HIGH_SPECIFICITY_COUNT).toBe(1);
    expect(result.counts.PRIMARY_MEDIUM_SPECIFICITY_COUNT).toBe(0);
    expect(result.counts.ONE_SIDED_COUNT).toBe(1);
    expect(result.counts.GENERIC_FEATURE_COUNT).toBe(1);
    expect(result.counts.SCHEMA_COMMON_FEATURE_COUNT).toBe(1);
    expect(result.counts.UNSUPPORTED_INFERENCE_COUNT).toBe(1);
    expect(result.counts.HIGH_EXPLANATION_COST_COUNT).toBe(1);
    expect(result.score).toBe(4 - 2 - 2 - 2 - 3 - 1);
    expect(scored.reportedDifferences.find((entry) => entry.candidateId === realId)!.scoreDelta)
      .toBe(12345 - result.score);
    expect(validateScoredArtifactHash(scored)).toBe(true);
  });

  it("reproduces opaque score freezes and unblinds only after byte hashes agree", () => {
    const state = setup();
    const packet = state.packets[0]!;
    const response = responseFor(packet, state.privateMap);
    const responseBytes = bytes(response);
    const packetBytes = bytes(packet);
    const scored = scoreAssessment(packet, response, responseBytes);
    const scoredBytes = bytes(scored);
    const selectionBytes = bytes(state.selection);
    const exclusionBytes = bytes(state.exclusions);
    const mapBytes = bytes(state.privateMap);
    const selectionFreeze = {
      formatVersion: "BRMKjvFingerprintGateBLiteSelectionFreeze" as const,
      experimentId: EXPERIMENT_ID, seed: DEFAULT_SEED,
      selectionHash: sha(selectionBytes), exclusionHash: sha(exclusionBytes), privateMapHash: sha(mapBytes),
      packetHashes: { [packet.packetId]: sha(packetBytes) },
    };
    const selectionFreezeBytes = bytes(selectionFreeze);
    const freeze = createFreezeManifest(
      packet.packetId, sha(selectionFreezeBytes), packetBytes, responseBytes, scoredBytes,
    );
    expect(() => validateFreezeManifest(
      freeze, packet.packetId, sha(selectionFreezeBytes), packetBytes, responseBytes, scoredBytes,
    )).not.toThrow();
    expect(() => validateFreezeManifest(
      freeze, packet.packetId, sha(selectionFreezeBytes), packetBytes, responseBytes,
      new TextEncoder().encode("changed"),
    )).toThrow(/Scored result changed/u);
    expect(unblindPacket(state.privateMap.packets[0]!, scored).realPairRank).toBeGreaterThan(0);
  });

  it("rejects changed response and packet bytes and preserves exact score ties", () => {
    const state = setup();
    const packet = state.packets[0]!;
    const response = responseFor(packet, state.privateMap);
    const responseBytes = bytes(response);
    const packetBytes = bytes(packet);
    const scored = scoreAssessment(packet, response, responseBytes);
    const scoredBytes = bytes(scored);
    const selectionFreezeHash = sha(bytes(state.selection));
    const freeze = createFreezeManifest(packet.packetId, selectionFreezeHash,
      packetBytes, responseBytes, scoredBytes);
    expect(() => validateFreezeManifest(freeze, packet.packetId, selectionFreezeHash,
      packetBytes, bytes({ ...response, assessor: { ...response.assessor, runId: "changed" } }), scoredBytes))
      .toThrow(/Agent response changed/u);
    expect(() => validateFreezeManifest(freeze, packet.packetId, selectionFreezeHash,
      bytes({ ...packet, packetHash: "changed" }), responseBytes, scoredBytes))
      .toThrow(/Packet changed/u);

    const tiedResponse = {
      ...response,
      pairs: response.pairs.map((pair) => ({
        ...pair,
        findings: [makeFinding(`${pair.candidateId}-U`, "INV-CAND-004",
          packet.anchor.steps[0]!.stepId,
          packet.candidates.find((candidate) => candidate.candidateId === pair.candidateId)!.steps[0]!.stepId,
          "UNRESOLVED")],
      })),
    };
    const tied = scoreAssessment(packet, tiedResponse, bytes(tiedResponse));
    expect(tied.ranking).toEqual([{ rank: 1, score: 0, candidateIds: [...tiedResponse.pairs.map((pair) => pair.candidateId)].sort() }]);
    const mapping = state.privateMap.packets.find((entry) => entry.packetId === packet.packetId)!;
    const realId = mapping.candidates.find((candidate) => candidate.role === "REAL")!.candidateId;
    const decoyIds = mapping.candidates.filter((candidate) => candidate.role !== "REAL")
      .map((candidate) => candidate.candidateId);
    const realTiedForLast: ScoredResult = {
      ...scored,
      ranking: [
        { rank: 1, score: 1, candidateIds: [decoyIds[0]!] },
        { rank: 2, score: 0, candidateIds: [realId, decoyIds[1]!].sort() },
      ],
    };
    expect(unblindPacket(mapping, realTiedForLast).realPairRanksLast).toBe(true);
  });

  it("requires a complete three-packet, pre-frozen input set and applies explicit gate rules", () => {
    const state = setup();
    const artifacts = state.packets.map((packet) => {
      const response = responseFor(packet, state.privateMap);
      const responseBytes = bytes(response);
      const scored = scoreAssessment(packet, response, responseBytes);
      const scoredBytes = bytes(scored);
      const packetBytes = bytes(packet);
      const selectionBytes = bytes(state.selection);
      const selectionFreeze = {
        formatVersion: "BRMKjvFingerprintGateBLiteSelectionFreeze" as const,
        experimentId: EXPERIMENT_ID, seed: DEFAULT_SEED,
        selectionHash: sha(selectionBytes), exclusionHash: sha(bytes(state.exclusions)),
        privateMapHash: sha(bytes(state.privateMap)),
        packetHashes: Object.fromEntries(state.packets.map((entry) => [entry.packetId, sha(bytes(entry))])),
      };
      const selectionFreezeBytes = bytes(selectionFreeze);
      const freeze = createFreezeManifest(packet.packetId, sha(selectionFreezeBytes),
        packetBytes, responseBytes, scoredBytes);
      return { packet, packetBytes, responseBytes, scored, scoredBytes, freeze };
    });
    const selectionBytes = bytes(state.selection);
    const exclusionsBytes = bytes(state.exclusions);
    const privateMapBytes = bytes(state.privateMap);
    const packetHashes = Object.fromEntries(artifacts.map((entry) =>
      [entry.packet.packetId, sha(entry.packetBytes)]));
    const selectionFreeze = {
      formatVersion: "BRMKjvFingerprintGateBLiteSelectionFreeze" as const,
      experimentId: EXPERIMENT_ID, seed: DEFAULT_SEED,
      selectionHash: sha(selectionBytes), exclusionHash: sha(exclusionsBytes),
      privateMapHash: sha(privateMapBytes), packetHashes,
    };
    const selectionFreezeBytes = bytes(selectionFreeze);
    const fixedArtifacts = artifacts.map((entry) => ({
      ...entry,
      freeze: createFreezeManifest(entry.packet.packetId, sha(selectionFreezeBytes),
        entry.packetBytes, entry.responseBytes, entry.scoredBytes),
    }));
    const unblinded = unblindFrozenPackets({
      privateMap: state.privateMap, privateMapBytes,
      selection: state.selection, selectionBytes,
      exclusions: state.exclusions, exclusionsBytes,
      selectionFreeze, selectionFreezeBytes,
      packets: fixedArtifacts,
    });
    expect(unblinded.packets).toHaveLength(3);
    expect(unblinded.packets.every((packet) => packet.pairwiseWinStatus === "WIN")).toBe(true);
    expect(unblinded.gateOutcome).toBe("PASS");
    const conditionalPackets: UnblindedPacketResult[] = unblinded.packets.map((packet, index) => ({
      ...packet,
      pairwiseWinStatus: index === 0 ? "WIN" : "TIE",
      realPairRank: 1,
      realPairRanksLast: false,
      realPairMargin: index === 0 ? 1 : 0,
    }));
    const conditional = assessGateOutcome(conditionalPackets, fixedArtifacts.map((entry) => entry.scored));
    expect(conditional.outcome).toBe("CONDITIONAL_PASS");
    expect(conditional.checks.atLeastTwoPositiveMargins).toBe(false);

    const lossPackets: UnblindedPacketResult[] = conditionalPackets.map((packet, index) => ({
      ...packet,
      pairwiseWinStatus: index === 0 ? "WIN" : index === 1 ? "TIE" : "LOSS",
      realPairRank: index === 2 ? 3 : 1,
      realPairRanksLast: index === 2,
      realPairMargin: index === 0 ? 1 : index === 2 ? -1 : 0,
    }));
    expect(assessGateOutcome(lossPackets, fixedArtifacts.map((entry) => entry.scored)).outcome)
      .toBe("REVIEW_REQUIRED");

    const twoWinPackets: UnblindedPacketResult[] = unblinded.packets.map((packet, index) => ({
      ...packet,
      pairwiseWinStatus: index < 2 ? "WIN" : "TIE",
      realPairRank: 1,
      realPairRanksLast: false,
      realPairMargin: index < 2 ? 1 : 0,
    }));
    const twoWins = assessGateOutcome(twoWinPackets, fixedArtifacts.map((entry) => entry.scored));
    expect(twoWins.outcome).toBe("PASS");
    expect(() => unblindFrozenPackets({
      privateMap: state.privateMap, privateMapBytes,
      selection: state.selection, selectionBytes,
      exclusions: state.exclusions, exclusionsBytes,
      selectionFreeze, selectionFreezeBytes,
      packets: fixedArtifacts.slice(0, 2),
    })).toThrow(/Exactly three frozen scored packets/u);
    const rejected = assessGateOutcome(unblinded.packets, fixedArtifacts.map((entry) => entry.scored));
    expect(rejected.outcome).toBe("PASS");
  });

  it("requires all three candidate identities exactly once and rejects invalid family claims", () => {
    const state = setup();
    const packet = state.packets[0]!;
    const response = responseFor(packet, state.privateMap);
    const duplicate = {
      ...response,
      pairs: [
        response.pairs[0],
        { ...response.pairs[0]!, findings: [] },
        response.pairs[2],
      ],
    };
    expect(() => validateAssessmentResponse(duplicate, packet)).toThrow(/appear exactly once/u);
    const secondaryAsPrimary = {
      ...response,
      pairs: response.pairs.map((pair, index) => index === 0 ? {
        ...pair,
        findings: pair.findings.map((finding) => ({
          ...finding, candidateFamily: "INV-CAND-004", finalClassification: "PRIMARY_QUALIFYING",
        })),
      } : pair),
    };
    expect(() => validateAssessmentResponse(secondaryAsPrimary, packet)).toThrow(/cannot be classified as primary/u);
    expect(PRIMARY_FAMILIES).toEqual(["INV-CAND-001", "INV-CAND-002", "INV-CAND-003"]);
  });

  it("keeps assessor artifacts in separate run-set paths and rejects cross-run freezes", () => {
    const copilotPaths = runSetArtifactPaths("copilot", packetIds[0]);
    const grokPaths = runSetArtifactPaths("grok", packetIds[0]);
    expect(copilotPaths.responseFileName).not.toBe(grokPaths.responseFileName);
    expect(copilotPaths.scoredPath).not.toBe(grokPaths.scoredPath);
    expect(copilotPaths.runFreezePath).not.toBe(grokPaths.runFreezePath);

    const packets = packetIds.map((packetId) => {
      return {
        packetId,
        packetHash: "a".repeat(64),
        responseHash: "b".repeat(64),
        scoredResultHash: "c".repeat(64),
      };
    });
    const manifest: RunSetFreezeManifest = {
      formatVersion: "BRMKjvFingerprintGateBLiteRunSetFreeze",
      experimentId: EXPERIMENT_ID,
      runSetId: "copilot",
      packets,
    };
    expect(() => validateRunSetFreezeManifest(manifest, "copilot", packets)).not.toThrow();
    expect(() => validateRunSetFreezeManifest(manifest, "grok", packets))
      .toThrow(/freeze identity is invalid/u);
    expect(() => validateRunSetFreezeManifest(manifest, "copilot", packets.slice(1)))
      .toThrow(/exactly once and in order/u);
    expect(() => assertRunSetFreezeIdentity(undefined, "copilot"))
      .toThrow(/complete score freeze/u);
    const crossedResponse = packets.map((packet, index) => ({
      ...packet,
      responseHash: index === 0 ? "f".repeat(64) : packet.responseHash,
    }));
    expect(() => validateRunSetFreezeManifest(manifest, "copilot", crossedResponse))
      .toThrow(/does not match current run artifacts/u);
  });

  it("validates and scores exactly three responses using only the response-only capability", async () => {
    const harness = runSetStageHarness("copilot");
    const originalHashes = harness.getSourceHashes();
    const validation = await validateRunSetResponses("copilot", harness.scoreIO);
    expect(validation.status).toBe("VALID");
    expect(validation.suppliedResponsesValidated).toBe(3);
    expect(validation.privateMappingReadForValidation).toBe(false);
    expect(harness.accessLog.filter((entry) => entry.startsWith("response:"))).toHaveLength(3);
    expect(harness.privateMapOpenAttempts).toBe(0);

    harness.accessLog.length = 0;
    const score = await scoreRunSet("copilot", harness.scoreIO);
    expect(score.scoringPerformed).toBe(true);
    expect(score.scoredArtifacts).toBe(3);
    expect(score.report.suppliedResponsesValidated).toBe(3);
    expect(score.report.privateMappingReadForValidation).toBe(false);
    expect(score.privateMappingReadForScoring).toBe(false);
    expect(harness.accessLog.filter((entry) => entry.startsWith("response:"))).toHaveLength(3);
    expect([...harness.scoredFiles.keys()]).toEqual(packetIds);
    expect(harness.freezeFile).toBeUndefined();
    expect(harness.privateMapOpenAttempts).toBe(0);

    harness.accessLog.length = 0;
    const freeze = await freezeRunSet("copilot", harness.freezeIO);
    expect(freeze.privateMappingReadForFreeze).toBe(false);
    expect(freeze.manifest.packets).toHaveLength(3);
    expect(Object.keys(freeze.manifest).sort()).toEqual(["experimentId", "formatVersion", "packets", "runSetId"]);
    expect(Object.keys(freeze.manifest.packets[0]!).sort())
      .toEqual(["packetHash", "packetId", "responseHash", "scoredResultHash"]);
    expect(harness.accessLog.filter((entry) => entry.startsWith("response:"))).toHaveLength(3);
    expect(harness.privateMapOpenAttempts).toBe(0);
    expect(harness.getSourceHashes()).toEqual(originalHashes);
  });

  it("fails closed on missing run sets and prevents legacy validation fallback", () => {
    expect(parseRunSet(["--run-set", "copilot"])).toBe("copilot");
    expect(parseRunSet(["--run-set=grok"])).toBe("grok");
    expect(() => parseRunSet(["--run-set", "unknown"])).toThrow(/Use --run-set/u);
    expect(() => parseRunSet(["--run-set"])).toThrow(/Use --run-set/u);
    expect(resolveRunSetCommandAction("validate", ["--run-set", "copilot"]))
      .toEqual({ kind: "run-set-validate", runSetId: "copilot" });
    expect(() => resolveRunSetCommandAction("validate", [])).toThrow(/requires --run-set/u);
    expect(() => resolveRunSetCommandAction("freeze", [])).toThrow(/requires --run-set/u);
    expect(() => resolveRunSetCommandAction("unblind", ["--run-set", "unknown"]))
      .toThrow(/Use --run-set/u);
    expect(parseRunSetComparison(["copilot", "grok"])).toBe("copilot,grok");
    expect(parseRunSetComparison(["copilot grok"])).toBe("copilot,grok");
    expect(parseRunSetComparison(["--runs", "copilot,grok"])).toBe("copilot,grok");
    expect(parseRunSetComparison(["--runs", "copilot", "grok"])).toBe("copilot,grok");
    expect(() => parseRunSetComparison(["copilot"])).toThrow(/Comparison requires/u);
  });

  it("compares only integrity-checked unblinded results without merging findings or outcomes", () => {
    const copilot = runSetResult("copilot");
    const grok = runSetResult("grok");
    const comparison = compareUnblindedRunSets(copilot, grok);
    expect(comparison.packets).toHaveLength(3);
    expect(comparison.classification).toBe("MODEL_CONCORDANT_PASS");
    expect(comparison.mergedGateOutcome).toBeNull();
    expect(comparison.mergedScore).toBeNull();
    expect(comparison.findingsMerged).toBe(false);
    expect(comparison.packets[0]!.primaryFamilyAgreement).toBe(true);
    expect(() => validateRunSetUnblindedResult(
      { ...copilot, gateOutcome: "INVALID" }, "copilot",
    )).toThrow(/integrity hash/u);
    expect(() => compareUnblindedRunSets({}, grok)).toThrow(/completed copilot unblinded run result/u);
  });
});
