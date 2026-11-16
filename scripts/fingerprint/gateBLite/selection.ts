import { createHash } from "node:crypto";
import { bookChapterToAbsoluteChapter } from "../../../src/core/scripture/chapterCoordinates.js";
import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../../src/core/scripture/standardBookStructure.js";
import {
  MATCH_RELAXATION_LEVELS, PRIOR_TARGETS, REAL_PAIRS,
} from "./contract.js";
import type { ChapterCoordinate, ChapterProfile, PrivateMapping, PrivatePacketMapping } from "./types.js";

export interface ExcludedChapter {
  readonly coordinate: ChapterCoordinate;
  readonly reasons: readonly string[];
}

export interface ExclusionArtifact {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteExclusions";
  readonly experimentId: string;
  readonly excluded: readonly ExcludedChapter[];
}

export interface MatchComponents {
  readonly stepCountAbsolute: number;
  readonly stepCountRelative: number;
  readonly representedVerseRelative: number;
  readonly serializedSizeRelative: number;
  readonly nonEmptyFieldCountRelative: number;
  readonly representationDensityRelative: Readonly<Record<string, number>>;
  readonly meanRepresentationDensityRelative: number;
}

export interface DecoySelection {
  readonly role: "DECOY_A" | "DECOY_B";
  readonly coordinate: ChapterCoordinate;
  readonly candidateDifficultyBaseline: "REAL_TARGET";
  readonly difficultyDistanceFromRealTarget: number;
  readonly anchorConfoundReference: "ANCHOR";
  readonly anchorConfoundDistance: number | null;
  readonly finalSelectionScore: number;
  readonly relaxationLevel: number;
  readonly relaxationName: string;
  readonly constraintsPassed: readonly string[];
  readonly structuralDistanceComponents: MatchComponents;
  readonly exclusionsChecked: readonly string[];
  readonly deterministicTieBreak: string;
}

export interface PacketSelection {
  readonly packetId: string;
  readonly anchor: ChapterCoordinate;
  readonly real: ChapterCoordinate;
  readonly decoys: readonly [DecoySelection, DecoySelection];
}

export interface SelectionArtifact {
  readonly formatVersion: "BRMKjvFingerprintGateBLiteSelection";
  readonly experimentId: string;
  readonly workCode: "KJV";
  readonly seed: string;
  readonly generationConfiguration: {
    readonly metric: "SYMMETRIC_RELATIVE_DIFFERENCE";
    readonly stepCountRule: "ABSOLUTE_DIFFERENCE_LE_1_OR_RELATIVE_THRESHOLD";
    readonly densityFields: readonly string[];
    readonly relaxationLevels: typeof MATCH_RELAXATION_LEVELS;
    readonly decoyAObjective: "MINIMUM_REAL_TARGET_STRUCTURAL_DISTANCE";
    readonly decoyBEligibility: "REAL_TARGET_HARD_CONSTRAINTS";
    readonly decoyBObjective: "REAL_TARGET_DIFFICULTY_PLUS_ANCHOR_CONFOUND_EMPHASIS";
    readonly decoyBScoreFormula: "DIFFICULTY_DISTANCE_PLUS_ANCHOR_CONFOUND_DISTANCE";
    readonly noCanonicalDistance: true;
  };
  readonly packets: readonly PacketSelection[];
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_SELECTION_INVALID: ${message}`);
}

function coordinateFromName(name: string): ChapterCoordinate {
  const match = /^(.*?)\s+([1-9]\d*)$/u.exec(name);
  const normalized = match?.[1]?.replace(/\s+/gu, " ").toLocaleLowerCase("en");
  const book = CANONICAL_BOOKS.find((candidate) =>
    [candidate.title, candidate.abbreviation, candidate.osisId].some((value) =>
      value.toLocaleLowerCase("en") === normalized,
    ) || (candidate.osisId === "Ps" && normalized === "psalm"));
  const chapter = Number(match?.[2]);
  assert(book && chapter <= book.chapterCount, `Unknown canonical Chapter: ${name}`);
  const absolute = bookChapterToAbsoluteChapter(book.bookNumber, chapter);
  assert(absolute.valid, `Invalid canonical Chapter: ${name}`);
  return Object.freeze({ bookCode: book.osisId, chapter, absoluteChapterNumber: absolute.value });
}

function key(coordinate: Pick<ChapterCoordinate, "bookCode" | "chapter">): string {
  return `${coordinate.bookCode}.${coordinate.chapter}`;
}

export function buildExclusionArtifact(profiles: readonly ChapterProfile[]): ExclusionArtifact {
  const reasons = new Map<string, { coordinate: ChapterCoordinate; reasons: Set<string> }>();
  const add = (coordinate: ChapterCoordinate, reason: string) => {
    const id = key(coordinate);
    const entry = reasons.get(id) ?? { coordinate, reasons: new Set<string>() };
    entry.reasons.add(reason);
    reasons.set(id, entry);
  };
  for (const [index, pair] of REAL_PAIRS.entries()) {
    add(coordinateFromName(pair.anchor), `ANCHOR_P${index + 1}`);
    add(coordinateFromName(pair.target), `REAL_TARGET_P${index + 1}`);
  }
  for (const [assessment, name] of PRIOR_TARGETS) {
    add(coordinateFromName(name), `${assessment}_PRIOR_TARGET`);
  }
  const valid = new Set<string>();
  for (const profile of profiles) {
    const id = key(profile);
    assert(!valid.has(id), `Duplicate chapter profile ${id}.`);
    valid.add(id);
  }
  for (const book of CANONICAL_BOOKS) {
    for (let chapter = 1; chapter <= book.chapterCount; chapter++) {
      if (valid.has(`${book.osisId}.${chapter}`)) continue;
      const absolute = bookChapterToAbsoluteChapter(book.bookNumber, chapter);
      assert(absolute.valid, "Canonical chapter enumeration failed.");
      add({ bookCode: book.osisId, chapter, absoluteChapterNumber: absolute.value },
        "MISSING_OR_INVALID_NATIVE_FINGERPRINT_DATA");
    }
  }
  const excluded = [...reasons.values()].sort((a, b) =>
    a.coordinate.absoluteChapterNumber - b.coordinate.absoluteChapterNumber,
  ).map(({ coordinate, reasons: why }) => Object.freeze({
    coordinate, reasons: Object.freeze([...why].sort()),
  }));
  return Object.freeze({
    formatVersion: "BRMKjvFingerprintGateBLiteExclusions",
    experimentId: "KJV-FINGERPRINT-GATE-B-LITE-V1",
    excluded: Object.freeze(excluded),
  });
}

const DENSITY_FIELDS = [
  "actorObservation", "actionObservation", "targetObservation",
  "resultingStateObservation", "relationOrderObservation",
  "sourceSummary", "discourseMode", "temporalOrientation",
] as const;

const EMPHASIS_FIELDS: Readonly<Record<string, readonly string[]>> = Object.freeze({
  "PACKET-P1": ["actorObservation", "targetObservation", "actionObservation", "resultingStateObservation"],
  "PACKET-P2": ["resultingStateObservation", "discourseMode", "actionObservation", "targetObservation"],
  "PACKET-P3": ["temporalOrientation", "actionObservation", "resultingStateObservation", "relationOrderObservation"],
});

function relativeDifference(a: number, b: number): number {
  return Math.abs(a - b) / Math.max(Math.abs(a), Math.abs(b), 1);
}

function fieldCount(profile: ChapterProfile): number {
  return Object.values(profile.nonEmptyFieldCounts).filter((count) => count > 0).length;
}

function components(reference: ChapterProfile, candidate: ChapterProfile): MatchComponents {
  const densities = Object.fromEntries(DENSITY_FIELDS.map((field) => [
    field, Math.abs((reference.representationDensity[field] ?? 0) -
      (candidate.representationDensity[field] ?? 0)),
  ]));
  const vals = Object.values(densities);
  return Object.freeze({
    stepCountAbsolute: Math.abs(reference.stepCount - candidate.stepCount),
    stepCountRelative: relativeDifference(reference.stepCount, candidate.stepCount),
    representedVerseRelative: relativeDifference(reference.representedVerseCount, candidate.representedVerseCount),
    serializedSizeRelative: relativeDifference(reference.serializedFingerprintBytes, candidate.serializedFingerprintBytes),
    nonEmptyFieldCountRelative: relativeDifference(fieldCount(reference), fieldCount(candidate)),
    representationDensityRelative: Object.freeze(densities),
    meanRepresentationDensityRelative: vals.reduce((sum, value) => sum + value, 0) / vals.length,
  });
}

function passedConstraints(match: MatchComponents, level: typeof MATCH_RELAXATION_LEVELS[number]): readonly string[] {
  const passed: string[] = [];
  if (match.stepCountAbsolute <= 1 || match.stepCountRelative <= level.stepRelative) passed.push("STEP_COUNT");
  if (match.representedVerseRelative <= level.verseRelative) passed.push("COVERED_VERSE_COUNT");
  if (match.serializedSizeRelative <= level.sizeRelative) passed.push("SERIALIZED_FINGERPRINT_SIZE");
  if (match.nonEmptyFieldCountRelative <= level.fieldRelative) passed.push("NON_EMPTY_FIELD_COUNT");
  if (Object.values(match.representationDensityRelative).every((value) => value <= level.densityRelative)) {
    passed.push("REPRESENTATION_DENSITY");
  }
  return Object.freeze(passed);
}

function stableTie(role: string, packetId: string, coordinate: ChapterCoordinate): string {
  return createHash("sha256")
    .update(`${packetId}\0${role}\0${coordinate.bookCode}.${coordinate.chapter}`, "utf8")
    .digest("hex");
}

function difficultyDistance(match: MatchComponents): number {
  return Number((
    match.stepCountRelative +
    match.representedVerseRelative +
    match.serializedSizeRelative +
    match.nonEmptyFieldCountRelative +
    match.meanRepresentationDensityRelative
  ).toFixed(12));
}

function anchorConfoundDistance(
  anchor: ChapterProfile,
  candidate: ChapterProfile,
  packetId: string,
): number {
  const emphasized = EMPHASIS_FIELDS[packetId]!;
  const distance = emphasized.reduce((sum, field) =>
    sum + Math.abs((anchor.representationDensity[field] ?? 0) -
      (candidate.representationDensity[field] ?? 0)), 0) / emphasized.length;
  return Number(distance.toFixed(12));
}

function chooseDecoy(
  role: DecoySelection["role"],
  anchor: ChapterProfile,
  realTarget: ChapterProfile,
  profiles: readonly ChapterProfile[],
  excluded: ReadonlySet<string>,
  alreadySelected: ReadonlySet<string>,
  packetId: string,
): DecoySelection {
  for (const level of MATCH_RELAXATION_LEVELS) {
    const viable = profiles.flatMap((candidate) => {
      const id = key(candidate);
      if (id === key(anchor) || id === key(realTarget) || excluded.has(id) || alreadySelected.has(id)) return [];
      const distance = components(realTarget, candidate);
      const checks = passedConstraints(distance, level);
      if (checks.length !== 5) return [];
      const candidateDifficultyDistance = difficultyDistance(distance);
      const confoundDistance = role === "DECOY_B"
        ? anchorConfoundDistance(anchor, candidate, packetId) : null;
      const finalSelectionScore = Number((
        candidateDifficultyDistance + (confoundDistance ?? 0)
      ).toFixed(12));
      return [{
        candidate, distance, checks, candidateDifficultyDistance,
        confoundDistance, finalSelectionScore,
      }];
    }).sort((a, b) =>
      a.finalSelectionScore - b.finalSelectionScore ||
      stableTie(role, packetId, a.candidate).localeCompare(stableTie(role, packetId, b.candidate)),
    );
    const selected = viable[0];
    if (!selected) continue;
    const tieBreak = stableTie(role, packetId, selected.candidate);
    return Object.freeze({
      role,
      coordinate: Object.freeze({
        bookCode: selected.candidate.bookCode,
        chapter: selected.candidate.chapter,
        absoluteChapterNumber: selected.candidate.absoluteChapterNumber,
      }),
      candidateDifficultyBaseline: "REAL_TARGET",
      difficultyDistanceFromRealTarget: selected.candidateDifficultyDistance,
      anchorConfoundReference: "ANCHOR",
      anchorConfoundDistance: selected.confoundDistance,
      finalSelectionScore: selected.finalSelectionScore,
      relaxationLevel: level.level,
      relaxationName: level.name,
      constraintsPassed: selected.checks,
      structuralDistanceComponents: selected.distance,
      exclusionsChecked: Object.freeze(["ANCHOR_EXCLUSION", "REAL_TARGET_EXCLUSION",
        "ALL_A001_A006_PRIOR_TARGETS", "NATIVE_DATA_VALID", "NO_DUPLICATE_IN_PACKET"]),
      deterministicTieBreak: tieBreak,
    });
  }
  throw new Error(`KJV_GATE_B_LITE_NO_MATCH: No bounded ${role} match for ${packetId}.`);
}

export function selectDecoys(
  profiles: readonly ChapterProfile[],
  exclusions: ExclusionArtifact,
  seed: string,
): { readonly selection: SelectionArtifact; readonly privateMap: PrivateMapping } {
  assert(seed.trim().length > 0, "An explicit non-empty deterministic seed is required.");
  assert(profiles.length === TOTAL_CHAPTERS, `Expected ${TOTAL_CHAPTERS} profiles before selection.`);
  const profileByCoordinate = new Map(profiles.map((profile) => [key(profile), profile]));
  const excluded = new Set(exclusions.excluded.map((entry) => key(entry.coordinate)));
  const packets: PacketSelection[] = [];
  const mappings: PrivatePacketMapping[] = [];
  for (const [index, pair] of REAL_PAIRS.entries()) {
    const packetId = pair.packetId;
    const anchorCoordinate = coordinateFromName(pair.anchor);
    const realCoordinate = coordinateFromName(pair.target);
    const anchor = profileByCoordinate.get(key(anchorCoordinate));
    const real = profileByCoordinate.get(key(realCoordinate));
    assert(anchor && real, `Missing anchor or real-target profile for ${packetId}.`);
    const alreadySelected = new Set<string>();
    const decoyA = chooseDecoy("DECOY_A", anchor, real, profiles, excluded, alreadySelected, packetId);
    alreadySelected.add(key(decoyA.coordinate));
    const decoyB = chooseDecoy("DECOY_B", anchor, real, profiles, excluded, alreadySelected, packetId);
    packets.push(Object.freeze({
      packetId, anchor: anchorCoordinate, real: realCoordinate, decoys: [decoyA, decoyB] as const,
    }));
    const roleCandidates = [
      { role: decoyA.role, coordinate: decoyA.coordinate },
      { role: decoyB.role, coordinate: decoyB.coordinate },
      { role: "REAL" as const, coordinate: realCoordinate },
    ];
    const candidates = [...roleCandidates].sort((a, b) =>
      createHash("sha256").update(`${seed}\0${packetId}\0${a.role}`, "utf8").digest("hex")
        .localeCompare(createHash("sha256").update(`${seed}\0${packetId}\0${b.role}`, "utf8").digest("hex")),
    ).map((candidate, candidateIndex) => ({
      candidateId: `CANDIDATE-P${index + 1}-${String.fromCharCode(65 + candidateIndex)}`,
      ...candidate,
    }));
    mappings.push(Object.freeze({
      packetId, anchor: anchorCoordinate,
      candidates: Object.freeze(candidates.map((candidate) => Object.freeze(candidate))),
    }));
  }
  const selection: SelectionArtifact = Object.freeze({
    formatVersion: "BRMKjvFingerprintGateBLiteSelection",
    experimentId: "KJV-FINGERPRINT-GATE-B-LITE-V1",
    workCode: "KJV",
    seed,
    generationConfiguration: Object.freeze({
      metric: "SYMMETRIC_RELATIVE_DIFFERENCE",
      stepCountRule: "ABSOLUTE_DIFFERENCE_LE_1_OR_RELATIVE_THRESHOLD",
      densityFields: DENSITY_FIELDS,
      relaxationLevels: MATCH_RELAXATION_LEVELS,
      decoyAObjective: "MINIMUM_REAL_TARGET_STRUCTURAL_DISTANCE",
      decoyBEligibility: "REAL_TARGET_HARD_CONSTRAINTS",
      decoyBObjective: "REAL_TARGET_DIFFICULTY_PLUS_ANCHOR_CONFOUND_EMPHASIS",
      decoyBScoreFormula: "DIFFICULTY_DISTANCE_PLUS_ANCHOR_CONFOUND_DISTANCE",
      noCanonicalDistance: true,
    }),
    packets: Object.freeze(packets),
  });
  const privateMap: PrivateMapping = Object.freeze({
    formatVersion: "BRMKjvFingerprintGateBLitePrivateMap",
    experimentId: "KJV-FINGERPRINT-GATE-B-LITE-V1",
    seed,
    packets: Object.freeze(mappings),
  });
  return Object.freeze({ selection, privateMap });
}

export function verifyPriorAssessmentExclusions(exclusions: ExclusionArtifact): readonly string[] {
  const found = new Set(exclusions.excluded.flatMap((entry) => entry.reasons));
  return Object.freeze(PRIOR_TARGETS.map(([assessment]) => assessment)
    .filter((assessment, index, list) => list.indexOf(assessment) === index)
    .filter((assessment) => ![...found].some((reason) => reason === `${assessment}_PRIOR_TARGET`)));
}
