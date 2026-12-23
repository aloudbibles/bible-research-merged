import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { canonicalFingerprintJson } from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import type { FingerprintRevision, FingerprintPassageQuery } from "../../../src/core/fingerprint/FingerprintPersistence.js";
import { SqliteFingerprintRepository } from "../../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { CANONICAL_BOOKS, TOTAL_CHAPTERS } from "../../../src/core/scripture/standardBookStructure.js";
import { bookChapterToAbsoluteChapter } from "../../../src/core/scripture/chapterCoordinates.js";
import {
  KJV_ASSET_BYTES, KJV_ASSET_DIRECTORY, KJV_ASSET_FILE, KJV_MANIFEST_FILE, KJV_MANIFEST_IDENTITY,
} from "./contract.js";
import type { ChapterProfile, NativeChapterFingerprint } from "./types.js";

interface KJVManifest {
  readonly format: "BRMNativeFingerprintAsset";
  readonly version: 1;
  readonly workCode: "KJV";
  readonly locale: "en-UK";
  readonly assetFileName: string;
  readonly byteLength: number;
  readonly sha256: string;
  readonly bookCount: number;
  readonly chapterCount: number;
  readonly stepCount: number;
  readonly schemaVersion: number;
  readonly validation: "PASS";
}

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`KJV_GATE_B_LITE_SOURCE_INVALID: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function preparedMetadata(step: FingerprintRevision["steps"][number]): Record<string, unknown> {
  const extension = step.extension;
  if (!isRecord(extension) || !isRecord(extension.prepared)) return {};
  return extension.prepared;
}

function canonicalBook(name: string) {
  const normalized = name.trim().replace(/\s+/gu, " ").toLocaleLowerCase("en");
  return CANONICAL_BOOKS.find((book) =>
    [book.title, book.abbreviation, book.osisId].some((candidate) =>
      candidate.toLocaleLowerCase("en") === normalized,
    ) || (book.osisId === "Ps" && normalized === "psalm"));
}

function parseStepRange(sourceRange: string, revision: FingerprintRevision): readonly [number, number] {
  const start = /^(.+?)\s+(\d+):(\d+)(.*)$/u.exec(sourceRange.trim());
  assert(start, "A Step sourceRange is not a canonical single-chapter range.");
  const startBook = canonicalBook(start[1]!);
  const startChapter = Number(start[2]);
  const startVerse = Number(start[3]);
  assert(startBook?.osisId === revision.passage.bookCode &&
    startChapter === revision.passage.startChapter && startVerse > 0,
  "A Step sourceRange does not belong to its KJV Passage.");
  let endVerse = startVerse;
  const suffix = start[4]!.trim();
  if (suffix) {
    const end = /^[-–—]\s*(?:(.+?)\s+)?(\d+)(?::(\d+))?$/u.exec(suffix);
    assert(end, "A Step sourceRange end is malformed.");
    if (end[1]) assert(canonicalBook(end[1])?.osisId === revision.passage.bookCode,
      "A Step sourceRange crosses Books.");
    if (end[3]) {
      assert(Number(end[2]) === revision.passage.startChapter, "A Step sourceRange crosses Chapters.");
      endVerse = Number(end[3]);
    } else {
      endVerse = Number(end[2]);
    }
  }
  assert(Number.isSafeInteger(endVerse) && endVerse >= startVerse &&
    endVerse <= revision.passage.endVerse, "A Step sourceRange is outside its Passage.");
  return [startVerse, endVerse];
}

export function createChapterProfile(input: NativeChapterFingerprint): ChapterProfile {
  const { revision } = input;
  const stepCount = revision.steps.length;
  assert(stepCount > 0, "A native KJV Fingerprint has no Steps.");
  const intervals = revision.steps.map((step) => parseStepRange(step.sourceRange, revision));
  const sorted = [...intervals].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  let coveredVerses = 0;
  let coverageStart = sorted[0]![0];
  let coverageEnd = sorted[0]![1];
  for (const [start, end] of sorted.slice(1)) {
    if (start <= coverageEnd + 1) coverageEnd = Math.max(coverageEnd, end);
    else {
      coveredVerses += coverageEnd - coverageStart + 1;
      coverageStart = start;
      coverageEnd = end;
    }
  }
  coveredVerses += coverageEnd - coverageStart + 1;

  const fields: Record<string, (step: FingerprintRevision["steps"][number]) => boolean> = {
    sourceRange: (step) => Boolean(step.sourceRange.trim()),
    sourceSummary: (step) => Boolean(step.sourceSummary.trim()),
    actorObservation: (step) => Boolean(step.actorObservation.trim()),
    actionObservation: (step) => Boolean(step.actionObservation.trim()),
    targetObservation: (step) => Boolean(step.targetObservation.trim()),
    resultingStateObservation: (step) => Boolean(step.resultingStateObservation.trim()),
    relationOrderObservation: (step) => Boolean(step.relationOrderObservation.trim()),
    uncertainty: (step) => Boolean(step.uncertainty?.trim()),
    resolution: (step) => step.resolutions.length > 0,
    discourseMode: (step) => {
      const value = preparedMetadata(step).discourseMode;
      return typeof value === "string" && Boolean(value.trim());
    },
    temporalOrientation: (step) => {
      const value = preparedMetadata(step).temporalOrientation;
      return typeof value === "string" && Boolean(value.trim());
    },
  };
  const nonEmptyFieldCounts = Object.fromEntries(Object.entries(fields).map(([field, present]) =>
    [field, revision.steps.filter(present).length]));
  const representationDensity = Object.fromEntries(Object.entries(nonEmptyFieldCounts).map(([field, count]) =>
    [field, count / stepCount]));
  const spanLengths = intervals.map(([start, end]) => end - start + 1);
  const absolute = bookChapterToAbsoluteChapter(
    CANONICAL_BOOKS.find((book) => book.osisId === revision.passage.bookCode)!.bookNumber,
    revision.passage.startChapter,
  );
  assert(absolute.valid, "A native KJV Passage has an invalid canonical coordinate.");
  const serializedFingerprintBytes = new TextEncoder().encode(canonicalFingerprintJson(revision)).byteLength;
  return Object.freeze({
    workCode: "KJV",
    bookCode: revision.passage.bookCode,
    chapter: revision.passage.startChapter,
    absoluteChapterNumber: absolute.value,
    stepCount,
    representedVerseCount: coveredVerses,
    serializedFingerprintBytes,
    sourceRangeSpan: Object.freeze({
      rangeCount: spanLengths.length,
      minimumVerses: Math.min(...spanLengths),
      maximumVerses: Math.max(...spanLengths),
      meanVerses: spanLengths.reduce((sum, length) => sum + length, 0) / spanLengths.length,
    }),
    nonEmptyFieldCounts: Object.freeze(nonEmptyFieldCounts),
    representationDensity: Object.freeze(representationDensity),
    unsupportedProfileDimensions: Object.freeze([
      "resourceTransferDensity",
      "collectiveTargetDensity",
      "leadershipAdministrationDensity",
      "conditionalDiscourseDensity",
      "speechClaimDensity",
      "interpretationResponseDensity",
    ]),
  });
}

export function createChapterProfiles(chapters: readonly NativeChapterFingerprint[]): readonly ChapterProfile[] {
  const profiles = chapters.map(createChapterProfile).sort((a, b) =>
    a.absoluteChapterNumber - b.absoluteChapterNumber);
  assert(profiles.length === TOTAL_CHAPTERS, `Expected ${TOTAL_CHAPTERS} KJV chapter profiles.`);
  assert(profiles.every((profile, index) => profile.absoluteChapterNumber === index + 1),
    "KJV chapter profiles are missing or duplicated.");
  return Object.freeze(profiles);
}

export async function readNativeKjvChapters(repositoryRoot = process.cwd()): Promise<{
  readonly manifest: KJVManifest;
  readonly chapters: readonly NativeChapterFingerprint[];
}> {
  const assetDirectory = join(repositoryRoot, ...KJV_ASSET_DIRECTORY);
  const assetPath = join(assetDirectory, KJV_ASSET_FILE);
  const manifestPath = join(assetDirectory, KJV_MANIFEST_FILE);
  const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as KJVManifest;
  assert(manifest.format === "BRMNativeFingerprintAsset" && manifest.version === 1 &&
    manifest.workCode === "KJV" && manifest.locale === "en-UK" &&
    manifest.assetFileName === KJV_ASSET_FILE && manifest.byteLength === KJV_ASSET_BYTES &&
    manifest.sha256 === KJV_MANIFEST_IDENTITY && manifest.bookCount === 66 &&
    manifest.chapterCount === TOTAL_CHAPTERS && manifest.stepCount === 5361 &&
    manifest.schemaVersion === 2 && manifest.validation === "PASS",
  "The native KJV manifest does not match the reviewed identity.");
  const fileStatsBefore = await stat(assetPath);
  assert(fileStatsBefore.size === manifest.byteLength, "The native KJV asset byte length differs from its manifest.");
  const databaseBytes = await readFile(assetPath);
  const fileStatsAfterRead = await stat(assetPath);
  assert(databaseBytes.byteLength === manifest.byteLength &&
    fileStatsAfterRead.size === fileStatsBefore.size &&
    fileStatsAfterRead.mtimeMs === fileStatsBefore.mtimeMs,
  "The native KJV asset changed while being read.");
  const wasmBinary = await readFile(join(repositoryRoot, "node_modules", "sql.js", "dist", "sql-wasm.wasm"));
  console.error("Opening native KJV Fingerprint repository.");
  const repository = await SqliteFingerprintRepository.open({ databaseBytes, wasmBinary });
  console.error("Native KJV Fingerprint repository opened.");
  const revisions: FingerprintRevision[] = [];
  try {
    for (const book of CANONICAL_BOOKS) {
      const query: FingerprintPassageQuery = {
        workCode: "KJV",
        passage: {
          bookCode: book.osisId, startChapter: 1, startVerse: 1,
          endChapter: book.chapterCount, endVerse: Number.MAX_SAFE_INTEGER,
        },
      };
      console.error(`Querying native KJV Fingerprints for ${book.osisId}.`);
      revisions.push(...await repository.listRevisionsForPassage(query));
      console.error(`Loaded native KJV Fingerprints through ${book.osisId}: ${revisions.length}.`);
    }
  } finally {
    await repository.dispose();
  }
  assert(revisions.length === TOTAL_CHAPTERS, `Expected ${TOTAL_CHAPTERS} native KJV Fingerprints.`);
  const chapters = revisions.map((revision): NativeChapterFingerprint => {
    assert(revision.witness.workCode === "KJV" && revision.witness.languageCode === "en-UK",
      "A native Fingerprint has a non-KJV or unexpected locale witness.");
    assert(revision.passage.startChapter === revision.passage.endChapter &&
      revision.passage.startVerse === 1,
    "A native KJV Fingerprint is not a complete single-chapter Passage.");
    const book = CANONICAL_BOOKS.find((candidate) => candidate.osisId === revision.passage.bookCode);
    assert(book, "A native KJV Fingerprint has an unknown canonical Book.");
    const absolute = bookChapterToAbsoluteChapter(book.bookNumber, revision.passage.startChapter);
    assert(absolute.valid, "A native KJV Fingerprint has an invalid canonical Chapter.");
    return Object.freeze({
      coordinate: Object.freeze({
        bookCode: book.osisId, chapter: revision.passage.startChapter,
        absoluteChapterNumber: absolute.value,
      }),
      revision,
      serializedFingerprintBytes: new TextEncoder().encode(canonicalFingerprintJson(revision)).byteLength,
    });
  });
  const profiles = createChapterProfiles(chapters);
  assert(profiles.reduce((sum, profile) => sum + profile.stepCount, 0) === manifest.stepCount,
    "Native KJV Step count differs from the manifest.");
  const fileStatsAfterQuery = await stat(assetPath);
  assert(fileStatsAfterQuery.size === fileStatsBefore.size &&
    fileStatsAfterQuery.mtimeMs === fileStatsBefore.mtimeMs,
  "The native KJV asset changed during the read-only repository query.");
  return Object.freeze({ manifest, chapters: Object.freeze(chapters) });
}
