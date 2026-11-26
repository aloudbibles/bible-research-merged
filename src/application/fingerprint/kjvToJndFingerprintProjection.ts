import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import type { PassageFingerprintReadModel } from "./getFingerprintsForPassage.js";
import {
  projectPassageFingerprintStructure,
  type PassageFingerprintStructureStep,
} from "./projectPassageFingerprintStructure.js";

interface Coordinate {
  readonly bookCode: string;
  readonly chapterNumber: number;
}

interface VerseRange {
  readonly startVerse: number;
  readonly endVerse: number;
}

interface FileIdentity {
  readonly path: string;
  readonly byteLength: number;
  readonly sha256: string;
}

type ReadyClassification =
  | "READY_IDENTITY"
  | "READY_EXPLICIT_ONE_TO_ONE"
  | "READY_EXPLICIT_ONE_TO_MANY"
  | "READY_EXPLICIT_MANY_TO_ONE";

type RejectedClassification =
  | "CROSS_CHAPTER_NOT_PROJECTABLE"
  | "EMPTY_TARGET_REJECTED"
  | "SEMANTIC_ALIGNMENT_REQUIRED"
  | "UNRESOLVED"
  | "DISPLAY_INELIGIBLE";

type StepClassification = ReadyClassification | RejectedClassification;

interface StepDecision extends Coordinate {
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly classification: StepClassification;
  readonly targetSegments: readonly VerseRange[];
}

interface EmptyTargetVerse extends Coordinate {
  readonly verseNumber: number;
  readonly classification: "AT_STEP_START" | "INSIDE_STEP" | "AT_STEP_END";
  readonly affectedSteps: readonly string[];
}

export interface KjvToJndFingerprintProjectionGuide {
  readonly version: "1.0.0";
  readonly identityChapters: ReadonlySet<string>;
  readonly stepDecisions: readonly StepDecision[];
  readonly sourceFingerprintAssetIdentity: FileIdentity;
  readonly targetScriptureIdentity: FileIdentity;
  readonly reviewEvidenceIdentities: readonly FileIdentity[];
  readonly emptyTargetVerses: readonly EmptyTargetVerse[];
}

export interface KjvToJndProjectedFingerprintStep extends PassageFingerprintStructureStep {
  readonly targetSegments: readonly VerseRange[];
}

export interface KjvToJndProjectedPassageFingerprintReadModel extends PassageFingerprintReadModel {
  readonly projection: {
    readonly fingerprintSourceWorkCode: "KJV";
    readonly scriptureWorkCode: "JND";
    readonly projectionKind: "REVIEWED_DISPLAY_PROJECTION";
    readonly projectionGuideVersion: "1.0.0";
    readonly sourceFingerprintAssetIdentity: FileIdentity;
    readonly targetScriptureIdentity: FileIdentity;
    readonly steps: readonly KjvToJndProjectedFingerprintStep[];
  };
}

const KJV_ASSET_IDENTITY = Object.freeze({
  path: "assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite",
  byteLength: 84_320_256,
  sha256: "e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67",
});

const JND_SCRIPTURE_IDENTITY = Object.freeze({
  path: "local-input/bible/sources/JND/JND.txt",
  byteLength: 4_423_136,
  sha256: "894153e600bce887767e92b9886221bcb9e666ed66093ad5ee144cd71b3b0e52",
});

const REVIEW_EVIDENCE_IDENTITIES = Object.freeze([
  Object.freeze({
    path: "local-output/fingerprint-projection/kjv-to-jnd-review/kjv-to-jnd-candidate-guide.json",
    byteLength: 538_137,
    sha256: "256f88705a32228532f173e6335d3ced8d9494b46741d82f9d000b3d4751655b",
  }),
  Object.freeze({
    path: "local-output/fingerprint-projection/kjv-to-jnd-review/kjv-to-jnd-feasibility-report.json",
    byteLength: 29_355_552,
    sha256: "01a82da1ffd47d20aa5ae9f1100b3dc7bb9d49f19a26888453a447b522fd2911",
  }),
  Object.freeze({
    path: "local-output/fingerprint-projection/kjv-to-jnd-review/kjv-to-jnd-review-packets.json",
    byteLength: 3_281_728,
    sha256: "fde45bc4d0be014f91ca3c628b05f9deb123e5c0e1b48b16698cdf2f092aef6f",
  }),
]);

const READY = new Set<ReadyClassification>([
  "READY_IDENTITY",
  "READY_EXPLICIT_ONE_TO_ONE",
  "READY_EXPLICIT_ONE_TO_MANY",
  "READY_EXPLICIT_MANY_TO_ONE",
]);

const EXPECTED_EMPTY_VERSES = new Set([
  "Prov.31:10", "Isa.14:9", "Matt.23:14", "Acts.8:37", "Acts.8:38",
  "Acts.15:34", "Acts.15:35", "Rom.8:34", "Rom.8:35",
]);

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid KJV-to-JND Fingerprint projection guide.");
  }
  return value as Record<string, unknown>;
}

function array(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error("Invalid KJV-to-JND Fingerprint projection guide array.");
  return value;
}

function positive(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) {
    throw new Error("Invalid KJV-to-JND projection Chapter or Verse number.");
  }
  return value as number;
}

function text(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new Error("Invalid KJV-to-JND projection text value.");
  }
  return value;
}

function coordinate(value: Record<string, unknown>): Coordinate {
  const bookCode = text(value.bookCode);
  const book = CANONICAL_BOOKS.find((entry) => entry.osisId === bookCode);
  const chapterNumber = positive(value.chapterNumber);
  if (!book || chapterNumber > book.chapterCount) {
    throw new Error("Invalid KJV-to-JND projection canonical Chapter.");
  }
  return Object.freeze({ bookCode, chapterNumber });
}

function range(value: unknown): VerseRange {
  const item = record(value);
  const startVerse = positive(item.startVerse);
  const endVerse = positive(item.endVerse);
  if (endVerse < startVerse) throw new Error("Invalid KJV-to-JND projection Verse range.");
  return Object.freeze({ startVerse, endVerse });
}

function identity(value: unknown, expected: FileIdentity): FileIdentity {
  const item = record(value);
  const parsed = Object.freeze({
    path: text(item.path), byteLength: positive(item.byteLength), sha256: text(item.sha256),
  });
  if (parsed.path !== expected.path || parsed.byteLength !== expected.byteLength ||
      parsed.sha256 !== expected.sha256) {
    throw new Error("KJV-to-JND projection asset identity mismatch.");
  }
  return parsed;
}

function chapterKey(value: string): string {
  const [bookCode, chapterText] = value.split(".");
  const chapterNumber = Number(chapterText);
  const book = CANONICAL_BOOKS.find((entry) => entry.osisId === bookCode);
  if (!book || !Number.isSafeInteger(chapterNumber) || chapterNumber < 1 ||
      chapterNumber > book.chapterCount || value !== `${bookCode}.${chapterNumber}`) {
    throw new Error("Invalid reviewed KJV-to-JND identity Chapter.");
  }
  return value;
}

function classification(value: unknown): StepClassification {
  return typeof value === "string" && (
    READY.has(value as ReadyClassification) ||
    ["CROSS_CHAPTER_NOT_PROJECTABLE", "EMPTY_TARGET_REJECTED",
      "SEMANTIC_ALIGNMENT_REQUIRED", "UNRESOLVED"].includes(value)
  ) ? value as StepClassification : "DISPLAY_INELIGIBLE";
}

export function parseKjvToJndFingerprintProjectionGuide(
  value: unknown,
): KjvToJndFingerprintProjectionGuide {
  const guide = record(value);
  const policy = record(guide.policy);
  if (guide.format !== "BRMKjvToJndFingerprintProjectionGuide" ||
      guide.version !== "1.0.0" || guide.sourceWorkCode !== "KJV" ||
      guide.targetWorkCode !== "JND" || guide.projectionPurpose !== "DISPLAY_ONLY" ||
      guide.crossChapterProjection !== false || guide.sourceFingerprintKind !== "NATIVE_KJV" ||
      guide.targetFingerprintKind !== "PROJECTED" || guide.targetProductEligible !== false ||
      guide.developmentOnly !== true ||
      policy.defaultIdentity !== "ONLY_FOR_REVIEWED_EXACT_CHAPTERS_WITH_NO_EMPTY_TARGET" ||
      policy.unknownClassification !== "DISPLAY_INELIGIBLE" ||
      policy.unknownStep !== "DISPLAY_INELIGIBLE" ||
      policy.crossChapterStep !== "DISPLAY_INELIGIBLE" ||
      policy.partialRejectedStep !== "FORBIDDEN") {
    throw new Error("Unsupported KJV-to-JND projection guide policy.");
  }
  const sourceFingerprintAssetIdentity = identity(
    guide.sourceFingerprintAssetIdentity, KJV_ASSET_IDENTITY,
  );
  const targetScriptureIdentity = identity(guide.targetScriptureIdentity, JND_SCRIPTURE_IDENTITY);
  const reviewEvidence = array(guide.reviewEvidenceIdentities).map((entry, index) => {
    const expected = REVIEW_EVIDENCE_IDENTITIES[index];
    if (!expected) throw new Error("Unexpected KJV-to-JND review evidence identity.");
    return identity(entry, expected);
  });
  if (reviewEvidence.length !== REVIEW_EVIDENCE_IDENTITIES.length) {
    throw new Error("Missing KJV-to-JND review evidence identity.");
  }
  const identityChapters = array(guide.identityChapters).map((entry) => chapterKey(text(entry)));
  if (identityChapters.length !== 1_158 || new Set(identityChapters).size !== identityChapters.length) {
    throw new Error("KJV-to-JND reviewed identity Chapters are incomplete.");
  }
  const identityChapterSet = new Set(identityChapters);
  const decisionKeys = new Set<string>();
  const chapterKeys = new Set<string>();
  const stepDecisions = array(guide.stepDecisions).map((value): StepDecision => {
    const item = record(value);
    const location = coordinate(item);
    const stepOrder = positive(item.stepOrder);
    const stepLabel = text(item.stepLabel);
    const sourceRange = text(item.sourceRange);
    const key = `${location.bookCode}.${location.chapterNumber}#${stepOrder}`;
    if (decisionKeys.has(key) || identityChapterSet.has(`${location.bookCode}.${location.chapterNumber}`)) {
      throw new Error("Duplicate or conflicting KJV-to-JND Step decision.");
    }
    decisionKeys.add(key);
    chapterKeys.add(`${location.bookCode}.${location.chapterNumber}`);
    const parsedClassification = classification(item.classification);
    let targets = array(item.targetSegments).map(range);
    if (parsedClassification === "DISPLAY_INELIGIBLE") {
      targets = [];
    }
    if (!READY.has(parsedClassification as ReadyClassification) && targets.length !== 0) {
      throw new Error("Rejected KJV-to-JND Step must not contain target segments.");
    }
    if (READY.has(parsedClassification as ReadyClassification) && targets.length === 0) {
      throw new Error("Display-eligible KJV-to-JND Step is missing target segments.");
    }
    const owned = new Set<number>();
    for (const target of targets) {
      for (let verse = target.startVerse; verse <= target.endVerse; verse++) {
        if (owned.has(verse)) throw new Error("Overlapping KJV-to-JND Step target segments.");
        owned.add(verse);
      }
    }
    return Object.freeze({
      ...location, stepOrder, stepLabel, sourceRange, classification: parsedClassification,
      targetSegments: Object.freeze(targets),
    });
  });
  if (stepDecisions.length !== 134 ||
      identityChapterSet.size + chapterKeys.size !== CANONICAL_BOOKS.reduce(
        (total, book) => total + book.chapterCount, 0,
      )) {
    throw new Error("KJV-to-JND reviewed Chapter coverage is incomplete.");
  }
  const emptyTargetVerses = array(guide.emptyTargetVerses).map((value): EmptyTargetVerse => {
    const item = record(value);
    const location = coordinate(item);
    const verseNumber = positive(item.verseNumber);
    const itemClassification = text(item.classification);
    if (!["AT_STEP_START", "INSIDE_STEP", "AT_STEP_END"].includes(itemClassification)) {
      throw new Error("Invalid KJV-to-JND empty-target classification.");
    }
    const affectedSteps = array(item.affectedSteps).map(text);
    if (affectedSteps.length === 0) throw new Error("Empty JND target is missing its affected Step.");
    for (const label of affectedSteps) {
      const decision = stepDecisions.find((entry) =>
        entry.bookCode === location.bookCode && entry.chapterNumber === location.chapterNumber &&
        entry.stepLabel === label);
      if (!decision || decision.classification !== "EMPTY_TARGET_REJECTED") {
        throw new Error("Empty JND target is not bound to a rejected Fingerprint Step.");
      }
    }
    return Object.freeze({
      ...location, verseNumber,
      classification: itemClassification as EmptyTargetVerse["classification"],
      affectedSteps: Object.freeze(affectedSteps),
    });
  });
  const emptyKeys = new Set(emptyTargetVerses.map((entry) =>
    `${entry.bookCode}.${entry.chapterNumber}:${entry.verseNumber}`));
  if (emptyKeys.size !== 9 || emptyKeys.size !== EXPECTED_EMPTY_VERSES.size ||
      [...EXPECTED_EMPTY_VERSES].some((key) => !emptyKeys.has(key))) {
    throw new Error("KJV-to-JND reviewed empty-Verse coverage is incomplete.");
  }
  return Object.freeze({
    version: "1.0.0",
    identityChapters: Object.freeze(new Set(identityChapters)) as ReadonlySet<string>,
    stepDecisions: Object.freeze(stepDecisions),
    sourceFingerprintAssetIdentity, targetScriptureIdentity,
    reviewEvidenceIdentities: Object.freeze(reviewEvidence),
    emptyTargetVerses: Object.freeze(emptyTargetVerses),
  });
}

function decisionFor(
  guide: KjvToJndFingerprintProjectionGuide,
  step: PassageFingerprintStructureStep,
): StepDecision | undefined {
  return guide.stepDecisions.find((decision) =>
    decision.bookCode === step.bookCode && decision.chapterNumber === step.chapter &&
    decision.stepOrder === step.stepOrder);
}

function coalesceRanges(ranges: readonly VerseRange[]): readonly VerseRange[] {
  const sorted = [...ranges].sort((left, right) =>
    left.startVerse - right.startVerse || left.endVerse - right.endVerse);
  const result: VerseRange[] = [];
  for (const rangeValue of sorted) {
    const previous = result.at(-1);
    if (previous && rangeValue.startVerse <= previous.endVerse + 1) {
      result[result.length - 1] = Object.freeze({
        startVerse: previous.startVerse,
        endVerse: Math.max(previous.endVerse, rangeValue.endVerse),
      });
    } else {
      result.push(Object.freeze({ ...rangeValue }));
    }
  }
  return Object.freeze(result);
}

export function projectKjvToJndFingerprint(
  source: PassageFingerprintReadModel,
  targetWorkCode: string,
  availableTargetVerses: readonly number[],
  guide: KjvToJndFingerprintProjectionGuide,
): KjvToJndProjectedPassageFingerprintReadModel {
  if (source.workCode !== "KJV" || targetWorkCode !== "JND" ||
      source.passage.startChapter !== source.passage.endChapter ||
      availableTargetVerses.some((verse) => !Number.isSafeInteger(verse) || verse < 1)) {
    throw new Error("Invalid KJV-to-JND Fingerprint projection request.");
  }
  const available = new Set(availableTargetVerses);
  const chapterKeyValue = `${source.passage.bookCode}.${source.passage.startChapter}`;
  const structure = projectPassageFingerprintStructure(source);
  const projectedSteps: KjvToJndProjectedFingerprintStep[] = [];
  const eligibleIds = new Set<string>();
  for (const step of structure) {
    const decision = decisionFor(guide, step);
    let targets: readonly VerseRange[] = [];
    if (!decision && guide.identityChapters.has(chapterKeyValue)) {
      targets = Object.freeze([{ startVerse: step.startVerse, endVerse: step.endVerse }]);
    } else if (decision && READY.has(decision.classification as ReadyClassification)) {
      const sourceFingerprint = source.fingerprints.flatMap((fingerprint) =>
        fingerprint.revisions.flatMap((revision) => revision.steps.map((item) => ({
          fingerprint, revision, item,
        })))).find((entry) =>
        entry.item.stepId === step.stepId &&
        entry.item.stepOrder === decision.stepOrder &&
        entry.item.stepLabel === decision.stepLabel &&
        entry.item.sourceRange === decision.sourceRange);
      if (!sourceFingerprint) {
        throw new Error("KJV-to-JND reviewed Step identity mismatch.");
      }
      targets = decision.targetSegments;
    }
    const complete = targets.length > 0 && targets.every((target) =>
      Array.from(
        { length: target.endVerse - target.startVerse + 1 },
        (_, index) => target.startVerse + index,
      ).every((verse) => available.has(verse)));
    if (!complete) continue;
    eligibleIds.add(step.stepId);
    projectedSteps.push(Object.freeze({
      ...step, targetSegments: coalesceRanges(targets),
    }));
  }
  const owners = new Map<number, string>();
  for (const step of projectedSteps) {
    for (const segment of step.targetSegments) {
      for (let verse = segment.startVerse; verse <= segment.endVerse; verse++) {
        const previous = owners.get(verse);
        if (previous && previous !== step.key) throw new Error("KJV-to-JND projection conflict.");
        owners.set(verse, step.key);
      }
    }
  }
  const fingerprints = source.fingerprints.flatMap((fingerprint) => {
    const revisions = fingerprint.revisions.flatMap((revision) => {
      const steps = revision.steps.filter((step) => eligibleIds.has(step.stepId));
      return steps.length ? [Object.freeze({ ...revision, steps: Object.freeze(steps) })] : [];
    });
    return revisions.length ? [Object.freeze({
      ...fingerprint, revisions: Object.freeze(revisions),
    })] : [];
  });
  return Object.freeze({
    ...source,
    fingerprints: Object.freeze(fingerprints),
    projection: Object.freeze({
      fingerprintSourceWorkCode: "KJV",
      scriptureWorkCode: "JND",
      projectionKind: "REVIEWED_DISPLAY_PROJECTION",
      projectionGuideVersion: guide.version,
      sourceFingerprintAssetIdentity: guide.sourceFingerprintAssetIdentity,
      targetScriptureIdentity: guide.targetScriptureIdentity,
      steps: Object.freeze(projectedSteps),
    }),
  });
}
