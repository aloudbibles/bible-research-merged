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

interface ReviewedMapping extends Coordinate {
  readonly source: VerseRange;
  readonly target: readonly VerseRange[];
}

export interface CrossWorkFingerprintGuide {
  readonly version: "1.0.0";
  readonly mappings: readonly ReviewedMapping[];
  readonly uncolored: readonly (Coordinate & { readonly verse: number })[];
}

export interface ProjectedFingerprintStep extends PassageFingerprintStructureStep {
  readonly targetSegments: readonly VerseRange[];
}

export interface FingerprintProjection {
  readonly fingerprintSourceWorkCode: "CUVS";
  readonly scriptureTargetWorkCode: "KJV";
  readonly projectionMode: "VERSE_COORDINATE";
  readonly projectionGuideVersion: "1.0.0";
  readonly nativeFingerprint: false;
  readonly steps: readonly ProjectedFingerprintStep[];
}

export interface ProjectedPassageFingerprintReadModel extends PassageFingerprintReadModel {
  readonly projection: FingerprintProjection;
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Invalid Fingerprint projection guide.");
  }
  return value as Record<string, unknown>;
}

function array(value: unknown): readonly unknown[] {
  if (!Array.isArray(value)) throw new Error("Invalid Fingerprint projection guide array.");
  return value;
}

function positive(value: unknown): number {
  if (!Number.isSafeInteger(value) || (value as number) < 1) {
    throw new Error("Invalid Fingerprint projection Verse or Chapter number.");
  }
  return value as number;
}

function coordinate(value: unknown): Coordinate {
  const item = record(value);
  const book = CANONICAL_BOOKS.find((entry) => entry.osisId === item.bookCode);
  const chapterNumber = positive(item.chapterNumber);
  if (!book || chapterNumber > book.chapterCount) {
    throw new Error("Invalid Fingerprint projection canonical Chapter.");
  }
  return Object.freeze({ bookCode: book.osisId, chapterNumber });
}

function range(value: unknown): VerseRange {
  const item = record(value);
  if (Object.keys(item).some((key) => key !== "startVerse" && key !== "endVerse")) {
    throw new Error("Cross-Chapter Fingerprint projection segment is not supported.");
  }
  const startVerse = positive(item.startVerse);
  const endVerse = positive(item.endVerse);
  if (endVerse < startVerse) throw new Error("Invalid Fingerprint projection Verse range.");
  return Object.freeze({ startVerse, endVerse });
}

export function parseCrossWorkFingerprintGuide(value: unknown): CrossWorkFingerprintGuide {
  const guide = record(value);
  const policy = record(guide.policy);
  const provenance = record(policy.fingerprintProvenance);
  if (guide.format !== "BRMFingerprintProjectionGuide" || guide.version !== "1.0.0" ||
      guide.sourceWorkCode !== "CUVS" || guide.targetWorkCode !== "KJV" ||
      policy.defaultRule !== "SAME_CHAPTER_SAME_VERSE" ||
      policy.nativeChapterIdentityRequired !== true || policy.crossChapterProjection !== false ||
      policy.unmappedTargetVerseRule !== "LEAVE_UNCOLORED" ||
      policy.unmappedSourceVerseRule !== "IGNORE_FOR_TARGET_RENDERING" ||
      policy.fingerprintProvenanceLabelRequired !== true ||
      provenance.sourceFingerprintWorkCode !== "CUVS" ||
      provenance.displayedScriptureWorkCode !== "KJV" ||
      provenance.projectionMode !== "VERSE_COORDINATE") {
    throw new Error("Unsupported Fingerprint projection guide policy.");
  }
  const sourceKeys = new Set<string>();
  const targetKeys = new Set<string>();
  const mappings = array(guide.explicitMappings).map((value): ReviewedMapping => {
    const item = record(value);
    const location = coordinate(item);
    const source = range(item.source);
    const target = array(item.target).map(range);
    if (item.reviewDecision !== "MAP_CONFIRMED" || item.reviewStatus !== "REVIEWED" ||
        target.length !== 1 ||
        item.mappingType !== (source.startVerse === source.endVerse ? "ONE_TO_MANY" : "MANY_TO_ONE")) {
      throw new Error("Unreviewed or unsupported Fingerprint projection mapping.");
    }
    for (let verse = source.startVerse; verse <= source.endVerse; verse++) {
      const key = `${location.bookCode}.${location.chapterNumber}.${verse}`;
      if (sourceKeys.has(key)) throw new Error("Duplicate Fingerprint projection source mapping.");
      sourceKeys.add(key);
    }
    for (const segment of target) {
      for (let verse = segment.startVerse; verse <= segment.endVerse; verse++) {
        const key = `${location.bookCode}.${location.chapterNumber}.${verse}`;
        if (targetKeys.has(key)) throw new Error("Duplicate Fingerprint projection target mapping.");
        targetKeys.add(key);
      }
    }
    return Object.freeze({ ...location, source, target: Object.freeze(target) });
  });
  const uncoloredKeys = new Set<string>();
  const uncolored = array(guide.chapterBoundaryVariants).flatMap((value) => {
    const item = record(value);
    const sourceChapter = coordinate(item.sourceChapter);
    const targetChapter = coordinate(item.targetChapter);
    if (item.policy !== "NO_CROSS_CHAPTER_PROJECTION" || item.reviewStatus !== "REVIEWED" ||
        item.reviewDecision !== "NO_MAPPING_NEEDED" ||
        (sourceChapter.bookCode === targetChapter.bookCode &&
          sourceChapter.chapterNumber === targetChapter.chapterNumber)) {
      throw new Error("Invalid Fingerprint projection Chapter-boundary decision.");
    }
    const verses = array(item.uncoloredTargetVerses);
    if (verses.length === 0) throw new Error("Missing uncolored Fingerprint projection target.");
    return verses.map((entry) => {
      const target = record(entry);
      const location = coordinate(target);
      const verse = positive(target.verse);
      if (location.bookCode !== targetChapter.bookCode ||
          location.chapterNumber !== targetChapter.chapterNumber) {
        throw new Error("Invalid Fingerprint projection boundary target.");
      }
      const key = `${location.bookCode}.${location.chapterNumber}.${verse}`;
      if (uncoloredKeys.has(key)) throw new Error("Duplicate Fingerprint projection boundary target.");
      uncoloredKeys.add(key);
      return Object.freeze({ ...location, verse });
    });
  });
  return Object.freeze({ version: "1.0.0", mappings: Object.freeze(mappings), uncolored: Object.freeze(uncolored) });
}

export function projectCrossWorkFingerprint(
  source: PassageFingerprintReadModel,
  targetWorkCode: string,
  availableTargetVerses: readonly number[],
  guide: CrossWorkFingerprintGuide,
): ProjectedPassageFingerprintReadModel {
  if (source.workCode !== "CUVS" || targetWorkCode !== "KJV" ||
      source.passage.startChapter !== source.passage.endChapter ||
      availableTargetVerses.some((verse) => !Number.isSafeInteger(verse) || verse < 1)) {
    throw new Error("Invalid Fingerprint projection request.");
  }
  const { bookCode, startChapter: chapterNumber } = source.passage;
  const available = new Set(availableTargetVerses);
  const excluded = new Set(guide.uncolored.filter((item) =>
    item.bookCode === bookCode && item.chapterNumber === chapterNumber).map((item) => item.verse));
  const mappings = guide.mappings.filter((item) =>
    item.bookCode === bookCode && item.chapterNumber === chapterNumber);
  const owners = new Map<number, string>();
  const steps = projectPassageFingerprintStructure(source).map((step): ProjectedFingerprintStep => {
    const targets = new Set<number>();
    for (let verse = step.startVerse; verse <= step.endVerse; verse++) {
      const mapping = mappings.find((item) => item.source.startVerse <= verse && verse <= item.source.endVerse);
      if (mapping) {
        for (const segment of mapping.target) {
          for (let target = segment.startVerse; target <= segment.endVerse; target++) targets.add(target);
        }
      } else targets.add(verse);
    }
    const sorted = [...targets].filter((verse) => available.has(verse) && !excluded.has(verse))
      .sort((a, b) => a - b);
    const segments: VerseRange[] = [];
    for (const verse of sorted) {
      const previous = owners.get(verse);
      if (previous && previous !== step.key) throw new Error("Fingerprint projection conflict.");
      owners.set(verse, step.key);
      const last = segments[segments.length - 1];
      if (last && last.endVerse === verse - 1) {
        segments[segments.length - 1] = { startVerse: last.startVerse, endVerse: verse };
      } else segments.push({ startVerse: verse, endVerse: verse });
    }
    return Object.freeze({
      ...step, targetSegments: Object.freeze(segments.map((segment) => Object.freeze(segment))),
    });
  });
  return Object.freeze({
    ...source,
    projection: Object.freeze({
      fingerprintSourceWorkCode: "CUVS", scriptureTargetWorkCode: "KJV",
      projectionMode: "VERSE_COORDINATE", projectionGuideVersion: guide.version,
      nativeFingerprint: false, steps: Object.freeze(steps),
    }),
  });
}
