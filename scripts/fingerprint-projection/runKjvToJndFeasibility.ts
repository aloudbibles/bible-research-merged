/// <reference types="node" />
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, mkdir, readdir, rename, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { AloudBiblesReader } from "../../src/core/legacy/AloudBiblesReader.js";
import { DefaultLegacyContentVerifier } from "../../src/core/legacy/LegacyContentVerifier.js";
import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import type { Verse } from "../../src/core/scripture/Verse.js";
import { getFingerprintsForPassage } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { projectPassageFingerprintStructure } from "../../src/application/fingerprint/projectPassageFingerprintStructure.js";
import { parseKjvToJndFingerprintProjectionGuide } from "../../src/application/fingerprint/kjvToJndFingerprintProjection.js";
import { parsePreparationSourceRange } from "../../src/core/fingerprint/preparation/fingerprintSourceRange.js";
import { SqliteFingerprintRepository } from "../../src/platform/sqlite/SqliteFingerprintRepository.js";
import { SqliteAloudBiblesRepositorySource } from "../../src/platform/aloudbibles/SqliteAloudBiblesRepositorySource.js";
import { AloudBiblesRepository } from "../../src/platform/aloudbibles/AloudBiblesRepository.js";
import { TextDecoderLegacyTextDecoder } from "../../src/platform/encoding/TextDecoderLegacyTextDecoder.js";
import { WebCryptoSha256Provider } from "../../src/platform/crypto/WebCryptoSha256Provider.js";
import { BibleLibrary } from "../bible/bibleLibrary.js";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";
import { ALIGNMENT_UNITS, buildReviewedStepDirectives } from "./kjvToJndReviewedAlignments.js";
import {
  buildEmptyVerseStepAudit,
  buildStructuralChapterReviews,
  structuralSummaryRows,
  type EmptyVerseStepAudit,
  type StructuralChapterReview,
} from "./kjvToJndExceptionalReview.js";
import { chapterListAsBookRanges, analyzeProjection, candidateGuide, compactVerseNumbers,
  buildLogicalStepLedger, prepareReviewPackets, serializeDeterministically,
  summarizeLogicalStepLedger, type ChapterAnalysis, type ChapterInput,
  type AlignmentUnitReviewPacket, type FingerprintStepRange, type LogicalStepLedgerEntry,
  type ProjectionAnalysis, type ProjectionReviewPacket, type VerseText,
} from "./kjvToJndAnalysis.js";

const ROOT = process.cwd();
const LIBRARY_ROOT = resolve(ROOT, "local-input", "bible");
const QUALITY_PATH = join(LIBRARY_ROOT, "source-quality.json");
const FINGERPRINT_PATH = resolve(ROOT, "assets", "fingerprint", "kjv", "brm-fingerprint-kjv.sqlite");
const FINGERPRINT_MANIFEST_PATH = resolve(ROOT, "assets", "fingerprint", "kjv", "brm-fingerprint-kjv.manifest.json");
const PROJECTION_GUIDE_PATH = resolve(ROOT, "assets", "fingerprint-projection", "kjv-to-jnd",
  "KJV-TO-JND-FINGERPRINT-PROJECTION-GUIDE-V1.json");
const OUTPUT_DIRECTORY = resolve(ROOT, "local-output", "fingerprint-projection", "kjv-to-jnd-review");
const JND_LENGTH = 4_423_136;
const JND_SHA256 = "894153e600bce887767e92b9886221bcb9e666ed66093ad5ee144cd71b3b0e52";
const KJV_LENGTH = 4_106_803;
const KJV_SHA256 = "8385c53308884812ef058629e5e0df0cd1e854faeecebe45676010d29cc66715";
const KJV_FINGERPRINT_LENGTH = 84_320_256;
const KJV_FINGERPRINT_SHA256 = "e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67";
const CUVS_FINGERPRINT_LENGTH = 289_927_168;
const CUVS_FINGERPRINT_SHA256 = "cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f";
const CUVS_FINGERPRINT_PATH = resolve(ROOT, "assets", "fingerprint", "cuvs", "brm-fingerprint-cuvs.sqlite");
const OUTPUT_NAMES = [
  "kjv-to-jnd-feasibility-report.json",
  "kjv-to-jnd-feasibility-report.md",
  "kjv-to-jnd-review-packets.json",
  "kjv-to-jnd-candidate-guide.json",
] as const;
const PREVIOUS_OUTPUT_IDENTITIES: Readonly<Record<string, { byteLength: number; sha256: string }>> =
  Object.freeze({
    "kjv-to-jnd-feasibility-report.json": {
      byteLength: 29_355_552,
      sha256: "01a82da1ffd47d20aa5ae9f1100b3dc7bb9d49f19a26888453a447b522fd2911",
    },
    "kjv-to-jnd-feasibility-report.md": {
      byteLength: 529_919,
      sha256: "3e680aa0101a875174b5eca6f7b0e3ef86e54582aa6709546905053d2d2df163",
    },
    "kjv-to-jnd-review-packets.json": {
      byteLength: 3_281_728,
      sha256: "fde45bc4d0be014f91ca3c628b05f9deb123e5c0e1b48b16698cdf2f092aef6f",
    },
    "kjv-to-jnd-candidate-guide.json": {
      byteLength: 538_137,
      sha256: "256f88705a32228532f173e6335d3ced8d9494b46741d82f9d000b3d4751655b",
    },
  });

interface SourceQualityReport {
  readonly format: string;
  readonly version: number;
  readonly workCode: string;
  readonly status: string;
  readonly productEligible: boolean;
  readonly developmentDisplayEligible: boolean;
  readonly issues: readonly {
    readonly kind: string;
    readonly bookNumber: number;
    readonly chapterNumber: number;
    readonly verseNumber: number;
  }[];
}

interface InputIdentity {
  readonly path: string;
  readonly byteLength: number;
  readonly sha256: string;
}

interface StudyReport {
  readonly format: "BRMKjvToJndFingerprintProjectionFeasibility";
  readonly version: 2;
  readonly startingWorkCode: "KJV";
  readonly targetWorkCode: "JND";
  readonly libraryStatus: "HEALTHY";
  readonly installedWorkCodes: readonly string[];
  readonly jndQuality: {
    readonly status: "QUARANTINED_FOR_REVIEW";
    readonly productEligible: false;
    readonly developmentDisplayEligible: true;
    readonly emptyVerseRecordCount: 9;
    readonly emptyVerseRecords: SourceQualityReport["issues"];
  };
  readonly inputIdentities: readonly InputIdentity[];
  readonly unchangedInputIdentitiesAfterRead: readonly InputIdentity[];
  readonly canonicalCoverage: { readonly bookCount: 66; readonly chapterCount: 1189 };
  readonly exactVerseSetChapterCount: number;
  readonly exactVerseSetChapters: readonly string[];
  readonly structurallyDifferentChapterCount: number;
  readonly structurallyDifferentChapters: readonly ChapterAnalysis[];
  readonly differingChaptersTouchingFingerprintStepCount: number;
  readonly differingChaptersTouchingFingerprintSteps: readonly ChapterAnalysis[];
  readonly fingerprintCoverage: {
    readonly nativeFingerprintKind: "NATIVE_KJV";
    readonly artifactChapterCount: number;
    readonly stepCount: number;
    readonly totalDifferingChapters: number;
    readonly differingChaptersOutsideAllSteps: readonly string[];
    readonly differingChaptersTouchingSteps: readonly string[];
    readonly differencesTouchingStepBoundaryCount: number;
  };
  readonly allChapterInventory: readonly ChapterAnalysis[];
  readonly allStepMappingCandidates: ProjectionAnalysis["stepCandidates"];
  readonly explicitMappings: ProjectionAnalysis["explicitMappings"];
  readonly partiallyDisplayedEmptyTargets: ProjectionAnalysis["partialEmptyTargetSteps"];
  readonly suppressedEmptyTargets: ProjectionAnalysis["suppressedEmptyTargetSteps"];
  readonly logicalStepLedger: readonly LogicalStepLedgerEntry[];
  readonly logicalStepSummary: ReturnType<typeof summarizeLogicalStepLedger>;
  readonly splitMergeCandidates: ProjectionAnalysis["splitMergeCandidates"];
  readonly crossChapterCases: ProjectionAnalysis["crossChapterCases"];
  readonly unresolvedSteps: ProjectionAnalysis["unresolvedSteps"];
  readonly reviewPackets: readonly ProjectionReviewPacket[];
  readonly alignmentUnits: readonly AlignmentUnitReviewPacket[];
  readonly structuralChapterReviews: readonly StructuralChapterReview[];
  readonly emptyVerseStepAudit: readonly EmptyVerseStepAudit[];
  readonly recommendation: "PARTIAL_PROJECTION_ONLY";
  readonly writes: {
    readonly scriptureFilesModified: false;
    readonly fingerprintAssetsModified: false;
    readonly jndEligibilityChanged: false;
    readonly runtimeOrUiActivated: false;
  };
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function getIdentity(path: string): Promise<InputIdentity> {
  const hash = createHash("sha256");
  let byteLength = 0;
  for await (const chunk of createReadStream(path)) {
    hash.update(chunk);
    byteLength += chunk.byteLength;
  }
  const fileInfo = await stat(path);
  if (fileInfo.size !== byteLength) throw new Error(`Input changed while hashing: ${path}`);
  return Object.freeze({
    path: path.replace(`${ROOT}\\`, ""),
    byteLength,
    sha256: hash.digest("hex"),
  });
}

async function snapshotInputs(): Promise<readonly InputIdentity[]> {
  const paths = [
    join(LIBRARY_ROOT, "bibles.sqlite"),
    join(LIBRARY_ROOT, "bibles.manifest.json"),
    QUALITY_PATH,
    join(LIBRARY_ROOT, "sources", "CUVS", "CUVS.txt"),
    join(LIBRARY_ROOT, "sources", "JND", "JND.txt"),
    join(LIBRARY_ROOT, "sources", "KJV", "KJV.txt"),
    FINGERPRINT_PATH,
    FINGERPRINT_MANIFEST_PATH,
    CUVS_FINGERPRINT_PATH,
  ];
  return Object.freeze(await Promise.all(paths.map(getIdentity)));
}

function sameIdentities(
  before: readonly InputIdentity[],
  after: readonly InputIdentity[],
): boolean {
  return before.length === after.length && before.every((entry, index) =>
    entry.path === after[index]?.path &&
    entry.byteLength === after[index]?.byteLength &&
    entry.sha256 === after[index]?.sha256);
}

function bytesEqual(left: Uint8Array, right: Uint8Array): boolean {
  return left.byteLength === right.byteLength && left.every((byte, index) => byte === right[index]);
}

async function verifyQualityReport(
  repository: AloudBiblesRepository,
): Promise<SourceQualityReport> {
  const value = JSON.parse(await readFile(QUALITY_PATH, "utf8")) as SourceQualityReport;
  if (value.format !== "BibleResearchScriptureSourceQuality" || value.version !== 1 ||
      value.workCode !== "JND" || value.status !== "QUARANTINED_FOR_REVIEW" ||
      value.productEligible !== false || value.developmentDisplayEligible !== true ||
      value.issues.length !== 9 || value.issues.some((issue) => issue.kind !== "EMPTY_VERSE")) {
    throw new Error("JND source-quality report does not match the authorized quarantined-review state.");
  }
  const unique = new Set(value.issues.map((issue) =>
    `${issue.bookNumber}:${issue.chapterNumber}:${issue.verseNumber}`));
  if (unique.size !== 9) throw new Error("JND quality report duplicates an EMPTY_VERSE coordinate.");
  for (const issue of value.issues) {
    const verse = await repository.getVerse(
      "JND", issue.bookNumber, issue.chapterNumber, issue.verseNumber,
    );
    if (!verse || verse.text !== "") {
      throw new Error(`JND EMPTY_VERSE record is not an existing empty-text Verse: ${
        issue.bookNumber}.${issue.chapterNumber}.${issue.verseNumber}`);
    }
  }
  return value;
}

async function verifyNativeAsset(bytes: Uint8Array): Promise<void> {
  const manifest = JSON.parse(await readFile(FINGERPRINT_MANIFEST_PATH, "utf8")) as {
    readonly format: string;
    readonly version: number;
    readonly workCode: string;
    readonly assetFileName: string;
    readonly byteLength: number;
    readonly sha256: string;
    readonly bookCount: number;
    readonly chapterCount: number;
    readonly stepCount: number;
    readonly schemaVersion: number;
    readonly validation: string;
  };
  if (manifest.format !== "BRMNativeFingerprintAsset" || manifest.version !== 1 ||
      manifest.workCode !== "KJV" || manifest.assetFileName !== "brm-fingerprint-kjv.sqlite" ||
      manifest.byteLength !== KJV_FINGERPRINT_LENGTH || manifest.sha256 !== KJV_FINGERPRINT_SHA256 ||
      bytes.byteLength !== KJV_FINGERPRINT_LENGTH || sha256(bytes) !== KJV_FINGERPRINT_SHA256 ||
      manifest.bookCount !== 66 || manifest.chapterCount !== 1189 ||
      manifest.stepCount !== 5361 || manifest.schemaVersion !== 2 ||
      manifest.validation !== "PASS") {
    throw new Error("Native KJV Fingerprint asset identity or manifest validation failed.");
  }
}

async function readScripture(
  repository: AloudBiblesRepository,
  quality: SourceQualityReport,
): Promise<ChapterInput[]> {
  const works = await repository.getWorks();
  const workCodes = works.map((work) => work.code).sort();
  if (workCodes.join(",") !== "CUVS,JND,KJV") {
    throw new Error(`Expected installed Works CUVS, JND, and KJV; found ${workCodes.join(", ")}.`);
  }
  if ((await repository.getWorkFailures()).length !== 0) {
    throw new Error("One or more installed Scripture Works failed Repository verification.");
  }
  const [kjvBooks, jndBooks] = await Promise.all([
    repository.getBooks("KJV"), repository.getBooks("JND"),
  ]);
  if (kjvBooks.length !== CANONICAL_BOOKS.length || jndBooks.length !== CANONICAL_BOOKS.length) {
    throw new Error("KJV/JND Book coverage is not the complete canonical 66-Book structure.");
  }
  const emptyCoords = new Set(quality.issues.map((issue) =>
    `${issue.bookNumber}:${issue.chapterNumber}:${issue.verseNumber}`));
  const chapters: ChapterInput[] = [];
  for (const book of CANONICAL_BOOKS) {
    const kjvBook = kjvBooks[book.bookNumber - 1];
    const jndBook = jndBooks[book.bookNumber - 1];
    if (!kjvBook || !jndBook || kjvBook.bookNumber !== book.bookNumber ||
        jndBook.bookNumber !== book.bookNumber || kjvBook.osisId !== book.osisId ||
        jndBook.osisId !== book.osisId ||
        kjvBook.chapterCount !== book.chapterCount || jndBook.chapterCount !== book.chapterCount) {
      throw new Error(`Non-canonical Book structure at ${book.bookNumber}:${book.osisId}.`);
    }
    for (let chapterNumber = 1; chapterNumber <= book.chapterCount; chapterNumber++) {
      const [kjvChapter, jndChapter, kjvVerses, jndVerses] = await Promise.all([
        repository.getChapter("KJV", book.bookNumber, chapterNumber),
        repository.getChapter("JND", book.bookNumber, chapterNumber),
        repository.getVerses("KJV", book.bookNumber, chapterNumber),
        repository.getVerses("JND", book.bookNumber, chapterNumber),
      ]);
      if (!kjvChapter || !jndChapter ||
          kjvChapter.absoluteChapterNumber !== jndChapter.absoluteChapterNumber ||
          kjvChapter.absoluteChapterNumber !== book.chaptersOffset + chapterNumber) {
        throw new Error(`Missing or non-canonical Chapter at ${book.osisId}.${chapterNumber}.`);
      }
      const verifyVerses = (workCode: string, verses: readonly Verse[]) => {
        if (verses.some((verse, index) =>
          verse.workCode !== workCode || verse.bookNumber !== book.bookNumber ||
          verse.chapterNumber !== chapterNumber ||
          !Number.isSafeInteger(verse.verseNumber) || verse.verseNumber < 1 ||
          (index > 0 && verses[index - 1]!.verseNumber >= verse.verseNumber))) {
          throw new Error(`Invalid actual Verse coordinates for ${workCode} ${book.osisId}.${chapterNumber}.`);
        }
      };
      verifyVerses("KJV", kjvVerses);
      verifyVerses("JND", jndVerses);
      for (const verse of jndVerses) {
        const key = `${book.bookNumber}:${chapterNumber}:${verse.verseNumber}`;
        if (emptyCoords.has(key) !== (verse.text.length === 0)) {
          throw new Error(`Source-quality EMPTY_VERSE status differs from JND text at ${book.osisId}.${chapterNumber}:${verse.verseNumber}.`);
        }
      }
      chapters.push(Object.freeze({
        bookNumber: book.bookNumber,
        bookCode: book.osisId,
        bookName: book.title,
        chapterNumber,
        kjvVerses: Object.freeze(kjvVerses.map((verse) => Object.freeze({
          verseNumber: verse.verseNumber, text: verse.text,
        }))),
        jndVerses: Object.freeze(jndVerses.map((verse) => Object.freeze({
          verseNumber: verse.verseNumber, text: verse.text,
        }))),
      }));
    }
  }
  return chapters;
}

async function readNativeFingerprintSteps(
  databaseBytes: Uint8Array,
  wasmBinary: Uint8Array,
): Promise<FingerprintStepRange[]> {
  const reader = await SqliteFingerprintRepository.open({ databaseBytes, wasmBinary });
  const steps: FingerprintStepRange[] = [];
  try {
    for (const book of CANONICAL_BOOKS) {
      const model = await getFingerprintsForPassage(reader, {
        workCode: "KJV",
        passage: {
          bookCode: book.osisId,
          startChapter: 1,
          startVerse: 1,
          endChapter: book.chapterCount,
          endVerse: 1000,
        },
      });
      const validatedStructure = projectPassageFingerprintStructure(model);
      const projectedByKey = new Map(validatedStructure.map((entry) => [entry.key, entry]));
      for (const fingerprint of model.fingerprints) {
        if (fingerprint.passage.bookCode !== book.osisId ||
            fingerprint.passage.startChapter !== fingerprint.passage.endChapter) {
          throw new Error(`Native KJV Fingerprint contains a non-Chapter Artifact at ${book.osisId}.`);
        }
        for (const revision of fingerprint.revisions) {
          if (revision.witness.workCode !== "KJV") {
            throw new Error("Native KJV Fingerprint query returned a non-KJV witness.");
          }
          for (const step of revision.steps) {
            const parsed = parsePreparationSourceRange(step.sourceRange, {
              family: "V05", version: 1, ordinalMode: "CANONICAL", bookAliases: {},
            });
            const projected = projectedByKey.get(JSON.stringify([
              fingerprint.artifactId, revision.revisionId, step.stepId,
            ]));
            if (!projected || parsed.bookCode !== book.osisId ||
                parsed.chapter !== fingerprint.passage.startChapter ||
                parsed.startVerse !== projected.startVerse ||
                parsed.endVerse !== projected.endVerse) {
              throw new Error(`Native KJV Fingerprint Step range failed canonical validation: ${step.sourceRange}.`);
            }
            steps.push(Object.freeze({
              bookCode: parsed.bookCode,
              chapter: parsed.chapter,
              artifactId: fingerprint.artifactId,
              revisionId: revision.revisionId,
              revisionNumber: revision.revisionNumber,
              stepId: step.stepId,
              stepOrder: step.stepOrder,
              stepLabel: step.stepLabel,
              sourceRange: step.sourceRange,
              sourceSummary: step.sourceSummary,
              startVerse: parsed.startVerse,
              endVerse: parsed.endVerse,
            }));
          }
        }
      }
    }
  } finally {
    await reader.dispose();
  }
  const uniqueChapters = new Set(steps.map((step) => `${step.bookCode}.${step.chapter}`));
  if (steps.length !== 5361 || uniqueChapters.size !== 1189) {
    throw new Error(`Expected 5,361 validated native KJV Steps across 1,189 Chapters; found ${steps.length}/${uniqueChapters.size}.`);
  }
  return steps.sort((a, b) =>
    CANONICAL_BOOKS.findIndex((book) => book.osisId === a.bookCode) -
      CANONICAL_BOOKS.findIndex((book) => book.osisId === b.bookCode) ||
    a.chapter - b.chapter || a.stepOrder - b.stepOrder);
}

function renderMarkdown(
  report: StudyReport,
  analysis: ProjectionAnalysis,
  packets: readonly ProjectionReviewPacket[],
): string {
  const structural = report.structurallyDifferentChapters;
  const exactRefs = chapterListAsBookRanges(analysis.chapters, "EXACT_VERSE_SET");
  const emptyTextRefs = chapterListAsBookRanges(analysis.chapters, "JND_EMPTY_TEXT_ONLY");
  const rows = structural.map((chapter) => {
    const toRanges = (steps: readonly FingerprintStepRange[]) =>
      steps.length ? steps.map((step) => step.sourceRange).join("; ") : "none";
    const stepHits = chapter.stepIntersections.filter((step) => step.differingCoordinates.length);
    return `| ${chapter.bookName} ${chapter.bookCode}.${chapter.chapterNumber} | ${chapter.classification} | ${compactVerseNumbers(chapter.kjvVerseNumbers)} | ${compactVerseNumbers(chapter.jndVerseNumbers)} | ${compactVerseNumbers(chapter.coordinatesOnlyInKjv)} | ${compactVerseNumbers(chapter.coordinatesOnlyInJnd)} | ${toRanges(chapter.fingerprintSteps)} | ${stepHits.map((step) => `${step.stepLabel} (${compactVerseNumbers(step.differingCoordinates)}${step.boundaryTouched ? ", boundary" : ""})`).join("; ") || "none"} |`;
  });
  const explicit = analysis.explicitMappings.map((mapping) =>
    `- ${mapping.bookCode}.${mapping.chapterNumber} ${mapping.stepLabel} ${mapping.sourceRange} → ${mapping.targetSegments.map((segment) =>
      `${segment.source.startVerse}-${segment.source.endVerse} → ${segment.target.map((target) =>
        `${target.startVerse}-${target.endVerse}`).join(",")} (${segment.mappingType})`).join("; ")} — ${mapping.reviewStatus}`);
  const packetSections = packets.map((packet) => {
    const coordinate = `${packet.coordinate.bookName} ${packet.coordinate.bookCode}.${packet.coordinate.chapterNumber}`;
    const gloss = packet.literalEnglishGloss.map((item) =>
      `  - JND ${packet.coordinate.bookCode}.${packet.coordinate.chapterNumber}:${item.verseNumber}: “${item.text}”`).join("\n");
    const steps = packet.kjvFingerprintStepRanges.map((step) =>
      `  - ${step.stepLabel}: ${step.sourceRange}`).join("\n");
    const ambiguities = packet.ambiguities.map((item) => `  - ${item}`).join("\n");
    return `### ${coordinate}\n\n- Chapter classification: \`${packet.classification}\`\n- Confidence: \`${packet.confidenceClassification}\`\n- Fingerprint ranges:\n${steps}\n- Literal English gloss (non-authoritative):\n${gloss || "  - No same-Chapter JND Verse exists inside the affected Step range."}\n- Ambiguities:\n${ambiguities}`;
  }).join("\n\n");
  const emptyConflicts = analysis.suppressedEmptyTargetSteps.map((item) =>
    `- ${item.bookCode}.${item.chapterNumber} ${item.stepLabel} ${item.sourceRange}: ${
      item.evidence.at(-1)}`).join("\n");
  const boundary = analysis.boundaryPairs.map((pair) =>
    `- ${pair.bookCode}.${pair.chapters[0]}–${pair.bookCode}.${pair.chapters[1]}: ${
      pair.kind}; count deltas JND−KJV ${pair.countDeltaPair.join(", ")}; cross-Chapter projection remains forbidden.`).join("\n");
  const unresolved = analysis.unresolvedSteps.map((item) =>
    `- ${item.bookCode}.${item.chapterNumber} ${item.stepLabel} ${item.sourceRange}: ${item.classification} — ${item.ambiguity}`).join("\n");
  const alignmentSections = analysis.alignmentUnits.map((unit) => {
    const steps = unit.stepAlignments.map((item) => {
      const sourceTarget = item.discoveredCorrespondence?.map((segment) =>
        `${item.bookCode}.${item.chapterNumber}:${segment.source.startVerse}-${segment.source.endVerse} → ${
          item.bookCode}.${segment.targetChapter}:${segment.target.startVerse}-${segment.target.endVerse}`
      ).join("; ");
      const gloss = item.textualEvidence?.literalEnglishGloss
        .map((entry) => `${entry.sourceReference}→${entry.targetReference}`).join(", ");
      const note = item.textualEvidence?.supportingNote;
      return `- ${item.stepLabel} ${item.sourceRange}: **${item.classification}**${
        sourceTarget ? `; discovered correspondence ${sourceTarget}` : ""
      }${gloss ? `; verse-boundary English parallel: ${gloss}` : ""}${
        note ? `; textual note: ${note}` : ""
      }${
        item.ambiguity ? `; ${item.ambiguity}` : ""
      }`;
    }).join("\n");
    return `### ${unit.id} (${unit.bookCode}.${unit.chapters[0]}-${unit.chapters.at(-1)})\n\n` +
      `The machine-readable packet preserves every original KJV and JND verse separately and in canonical chapter/verse order.\n\n${steps}`;
  }).join("\n\n");
  const structuralSummary = structuralSummaryRows(report.structuralChapterReviews).map((row) =>
    `| ${row.chapter} | ${row.affectedSteps} | ${row.ready} | ${row.crossChapterRejected} | ${
      row.partiallyDisplayedEmptyTargets} | ${row.semanticReviewRequired} | ${row.unresolved} |`).join("\n");
  const structuralSections = report.structuralChapterReviews.map((review) => {
    const translations = review.literalEnglishTranslations.map((translation) =>
      `- JND ${translation.bookCode}.${translation.chapterNumber}:${translation.verseNumber}\n` +
      `  - Original French: ${translation.originalFrenchText}\n` +
      `  - Literal English review: ${translation.literalEnglishReview}\n` +
      `  - Uncertainty: ${translation.translationUncertaintyNotes.join(" ")}\n` +
      `  - Status: \`${translation.status}\``).join("\n");
    const steps = review.affectedFingerprintSteps.map((step) =>
      `- ${step.stepLabel} \`${step.sourceRange}\` — **${step.readiness}**${
        step.targetSegments.length
          ? `; target: ${step.targetSegments.map((segment) =>
              `${segment.source.startVerse}-${segment.source.endVerse} -> ${
                segment.target.map((target) => `${target.startVerse}-${target.endVerse}`).join(",")}`
            ).join("; ")}`
          : ""
      }${step.unresolvedDetails ? `; ${step.unresolvedDetails}` : ""}`).join("\n");
    const correspondences = review.verseCorrespondences.map((correspondence) =>
      `- KJV ${correspondence.sourceCoordinate} -> ${
        correspondence.targetCoordinates.join(", ") || "not located"
      }; relation: ${correspondence.relation}; projection: ${
        correspondence.projectionAllowed === false ? "forbidden" : "review-only candidate"
      }; ${correspondence.notes}`).join("\n");
    return `### ${review.bookCode}.${review.chapterNumber} — ${review.alignmentUnit}\n\n` +
      `Confidence: **${review.confidence}**. Original KJV and JND Verse records are preserved separately in the JSON report.\n\n` +
      `#### Affected native KJV Steps\n\n${steps}\n\n` +
      `#### Verse correspondence\n\n${correspondences}\n\n` +
      `#### Verse-separated French and literal English review\n\n${translations}`;
  }).join("\n\n");
  const emptyAuditRows = report.emptyVerseStepAudit.map((record) =>
    `| ${record.bookCode}.${record.chapterNumber}:${record.verseNumber} | ${
      record.issueIdentifier} | ${record.classification} | ${
      record.intersectingStepCount} | ${record.affectedSteps.map((step) =>
        `${step.stepLabel} ${step.sourceRange}: ${step.displayDisposition}; ` +
        `excluded ${step.excludedTargetVerses.join(",") || "none"}; fragments ${
          step.visibleTargetFragments.map((range) => `${range.startVerse}-${range.endVerse}`).join(",") || "none"}; ` +
        `marker ${step.markerPositionChanged ? "moves to first visible fragment" : "unchanged"}; ` +
        `${step.multipleVisualFragments ? "multiple visual fragments" : "one visual fragment"}`
      ).join("; ") || "none"} | ${
      record.blocksWholeStepProjection ? "yes" : "no"} | ${
      record.recommendedDisplayTreatment} |`).join("\n");
  const logicalStepSummary = report.logicalStepSummary;
  return [
    "# KJV-to-JND Fingerprint projection feasibility",
    "",
    "Review-only analysis. This does not activate projection, change Scripture, publish native JND Fingerprint data, or alter JND quarantine/product eligibility.",
    "",
    "## Identity and coverage",
    "",
    `- Installed Works: ${report.installedWorkCodes.join(", ")}; library verification: **${report.libraryStatus}**.`,
    `- Canonical comparison: ${report.canonicalCoverage.bookCount} Books / ${report.canonicalCoverage.chapterCount} Chapters; actual Verse records compared (not metadata counts).`,
    `- JND: ${report.jndQuality.status}; productEligible=${report.jndQuality.productEligible}; developmentDisplayEligible=${report.jndQuality.developmentDisplayEligible}; ${report.jndQuality.emptyVerseRecordCount} EMPTY_VERSE records retained.`,
    `- Native KJV Fingerprint: ${report.fingerprintCoverage.stepCount} validated Steps in ${report.fingerprintCoverage.artifactChapterCount} Chapters.`,
    `- EXACT_VERSE_SET Chapters: **${report.exactVerseSetChapterCount}** (${exactRefs.join(", ")}).`,
    `- JND_EMPTY_TEXT_ONLY Chapters: **${emptyTextRefs.length}** (${emptyTextRefs.join(", ")}).`,
    `- Structurally different Chapters: **${report.structurallyDifferentChapterCount}**; ${report.differingChaptersTouchingFingerprintStepCount} intersect a KJV Fingerprint Step.`,
    `- Recommendation: **${report.recommendation}**.`,
    "",
    "## Exceptional structural-Chapter summary",
    "",
    "| Chapter | Affected Steps | Ready | Cross-Chapter Rejected | Partial Empty-Target Steps | Semantic Review Required | Unresolved |",
    "|---|---:|---:|---:|---:|---:|---:|",
    structuralSummary,
    "",
    "## Native KJV logical-Step display ledger",
    "",
    `- Native logical Steps: ${logicalStepSummary.nativeStepCount}.`,
    `- Fully displayed: ${logicalStepSummary.fullyDisplayed}; partially displayed with empty JND coordinates excluded: ${logicalStepSummary.partiallyDisplayed}.`,
    `- Suppressed: cross-Chapter ${logicalStepSummary.suppressedCrossChapter}, semantic-alignment-required ${logicalStepSummary.suppressedSemanticAlignmentRequired}, unresolved ${logicalStepSummary.suppressedUnresolved}, empty-only ${logicalStepSummary.suppressedEmptyOnly}.`,
    `- Display-eligible logical Steps: ${logicalStepSummary.logicalDisplayEligible}; excluded empty target coordinates: ${logicalStepSummary.excludedEmptyTargetCoordinateCount}; multiple visual fragments: ${logicalStepSummary.multipleVisualFragmentSteps}; marker positions changed: ${logicalStepSummary.markerPositionChanges}.`,
    "- The JSON report and candidate guide retain one ledger row per native KJV Step, including original Artifact/Revision/Step identities, logical source range, target range, visible fragments, excluded coordinates, marker position, and display disposition.",
    "",
    "## Input identities",
    "",
    "| Input | Bytes | SHA-256 |",
    "|---|---:|---|",
    ...report.inputIdentities.map((item) => `| \`${item.path}\` | ${item.byteLength} | \`${item.sha256}\` |`),
    "",
    "Every listed input was rehashed after read-only analysis and matched exactly. The source-quality report was also checked against every one of its nine actual empty-text JND Verse records.",
    "",
    "## Structural differences",
    "",
    "| Canonical Chapter | Classification | KJV coordinates | JND coordinates | KJV-only | JND-only | Native Steps | Step intersections |",
    "|---|---|---|---|---|---|---|---|",
    ...rows,
    "",
    "EXACT_VERSE_SET coordinates are fully enumerated in `kjv-to-jnd-feasibility-report.json`; contiguous coordinate runs above are compact range notation. Existing empty text is separately marked and never treated as a missing Verse.",
    "",
    "## Fingerprint coverage and candidate mappings",
    "",
    `- Differences outside all native Step ranges: ${report.fingerprintCoverage.differingChaptersOutsideAllSteps.length} Chapters (${report.fingerprintCoverage.differingChaptersOutsideAllSteps.join(", ") || "none"}).`,
    `- Differences touching a Step: ${report.fingerprintCoverage.differingChaptersTouchingSteps.length} Chapters (${report.fingerprintCoverage.differingChaptersTouchingSteps.join(", ") || "none"}).`,
    `- Differing coordinates touch a Step boundary in ${report.fingerprintCoverage.differencesTouchingStepBoundaryCount} Chapters.`,
    `- Textually reviewed mapping proposals: ${analysis.explicitMappings.length}; all remain review-only and inactive. Coordinate equality inside any structurally different Chapter is insufficient.`,
    ...explicit,
    "",
    "### Empty-target Step decisions",
    "",
    `${analysis.partialEmptyTargetSteps.length} native Steps are partially displayed with their reviewed empty JND coordinates excluded; ${analysis.suppressedEmptyTargetSteps.length} remain fully suppressed for empty-target reasons. All nine source-quality EMPTY_VERSE records remain visible and uncolored.`,
    emptyConflicts || "- none",
    ...analysis.partialEmptyTargetSteps.map((step) =>
      `- ${step.bookCode}.${step.chapterNumber} ${step.stepLabel} ${step.sourceRange}: ` +
      `exclude ${step.excludedTargetVerses?.join(", ") ?? "none"}; visible fragments ${
        step.visibleTargetFragments?.map((range) => `${range.startVerse}-${range.endVerse}`).join(", ") ?? "none"}.`),
    "",
    "### Possible split/merge and cross-Chapter cases",
    "",
    "Adjacent count changes are evidence for review only. The specified multi-Chapter alignment units were compared in canonical order; discovered cross-Chapter correspondences remain rejected for projection.",
    ...boundary,
    "",
    "### Unresolved and rejected Steps",
    "",
    unresolved || "- none",
    "",
    "## Textual alignment units",
    "",
    "Each unit packet retains the complete source and target Verse texts with their original Chapter/Verse coordinates. Step-level glosses are concise non-authoritative review aids; they do not replace the preserved verse-by-verse text.",
    "",
    ...alignmentSections,
    "",
    "### Additional reviewed cases",
    "",
    "- 2 Corinthians 13:11-14 → JND 13:11-13 remains an inactive EXPLICIT_MANY_TO_ONE candidate: KJV 13:13-14 correspond to the single JND 13:13.",
    "- Psalm 13:5-6 is UNRESOLVED: JND 13:5 covers KJV 13:5's trust/salvation clauses, but the KJV Step's singing/bountiful-dealing clause in 13:6 has no JND counterpart.",
    "- Jonah 2 S01 is UNRESOLVED because the complete KJV Step is not represented by the opening JND verses.",
    "",
    "## Exceptional-Chapter review packets",
    "",
    "The JSON packet file contains complete original KJV and JND chapter text, all Step ranges, per-verse glosses where an actual same-Chapter target exists, candidate mappings, evidence, and ambiguity notes. Glosses are review aids only.",
    "",
    packetSections,
    "",
    "## Final exceptional structural reviews",
    "",
    "All translations below are **NON_AUTHORITATIVE_REVIEW_AID**. They preserve JND Verse boundaries and are not a new English Bible version.",
    "",
    structuralSections,
    "",
    "## Empty JND Verse versus native KJV Step audit",
    "",
    "| JND coordinate | Quality issue | Classification | Intersecting Steps | Affected Steps | Blocks whole Step | Display treatment |",
    "|---|---|---|---:|---|---|---|",
    emptyAuditRows,
    "",
    "## Translation method and limitations",
    "",
    "The literal English review fields are alignment aids derived only after comparing each separate JND French Verse with its reviewed clause-aligned KJV counterpart. They preserve the JND coordinate boundaries, may repeat supplied KJV wording only where the French supports it, carry explicit uncertainty notes, and are not independent Scripture, textual certification, replacement text, or approval.",
    "",
    "## Determinism and write boundary",
    "",
    "The JSON and Markdown outputs use stable canonical Book/Chapter/Verse/Step order, fixed field ordering, no timestamps, and a final newline. The runner refuses to overwrite an existing non-identical output set; reruns accept only byte-identical outputs. Scripture and Fingerprint reads are read-only; the Fingerprint asset is opened from supplied bytes in an isolated in-memory repository.",
    "",
    "No Scripture source, Bible SQLite, source-quality report, native Fingerprint asset/manifest, CUVS Fingerprint asset, runtime, or UI was modified. No JND Scripture was repaired and no native JND Fingerprint asset was produced. JND remains quarantined, product-ineligible, and development-display-only. Projection remains inactive.",
    "",
  ].join("\n");
}

async function publishOutputs(
  outputs: ReadonlyMap<string, Uint8Array>,
): Promise<"CREATED" | "IDENTICAL_EXISTING" | "REPLACED_KNOWN_PREDECESSOR"> {
  let names: string[] | undefined;
  try {
    names = await readdir(OUTPUT_DIRECTORY);
  } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
  if (names && names.length > 0) {
    if (names.sort().join("\n") !== [...OUTPUT_NAMES].sort().join("\n")) {
      throw new Error(`Review output directory is not the exact expected file set: ${OUTPUT_DIRECTORY}`);
    }
    let identical = true;
    let knownPredecessor = true;
    for (const name of OUTPUT_NAMES) {
      const existing = await readFile(join(OUTPUT_DIRECTORY, name));
      const expected = outputs.get(name);
      if (!expected || !bytesEqual(existing, expected)) identical = false;
      const predecessor = PREVIOUS_OUTPUT_IDENTITIES[name];
      if (!predecessor || existing.byteLength !== predecessor.byteLength ||
          sha256(existing) !== predecessor.sha256) knownPredecessor = false;
    }
    if (identical) return "IDENTICAL_EXISTING";
    if (!knownPredecessor) {
      throw new Error(`Existing review output differs and is not the exact authorized predecessor set: ${OUTPUT_DIRECTORY}`);
    }

    const stage = `${OUTPUT_DIRECTORY}.stage-${process.pid}`;
    const backup = `${OUTPUT_DIRECTORY}.pre-partial-display-${process.pid}`;
    let stageCreated = false;
    let predecessorMoved = false;
    try {
      await mkdir(stage);
      stageCreated = true;
      for (const name of OUTPUT_NAMES) {
        const bytes = outputs.get(name);
        if (!bytes) throw new Error(`Missing generated output: ${name}`);
        await writeFile(join(stage, name), bytes, { flag: "wx" });
      }
      await rename(OUTPUT_DIRECTORY, backup);
      predecessorMoved = true;
      try {
        await rename(stage, OUTPUT_DIRECTORY);
        stageCreated = false;
      } catch (error) {
        await rename(backup, OUTPUT_DIRECTORY);
        predecessorMoved = false;
        throw error;
      }
      predecessorMoved = false;
      await rm(backup, { recursive: true });
      return "REPLACED_KNOWN_PREDECESSOR";
    } catch (error) {
      if (predecessorMoved) {
        try {
          await rename(backup, OUTPUT_DIRECTORY);
        } catch (restoreError) {
          throw new AggregateError(
            [error, restoreError],
            `Output replacement failed and predecessor restoration failed: ${backup}`,
          );
        }
      }
      throw error;
    } finally {
      if (stageCreated) await rm(stage, { recursive: true, force: true });
    }
  }

  const stage = `${OUTPUT_DIRECTORY}.stage-${process.pid}`;
  await mkdir(dirname(OUTPUT_DIRECTORY), { recursive: true });
  await mkdir(stage);
  let stageCreated = true;
  try {
    for (const name of OUTPUT_NAMES) {
      const bytes = outputs.get(name);
      if (!bytes) throw new Error(`Missing generated output: ${name}`);
      await writeFile(join(stage, name), bytes, { flag: "wx" });
    }
    await rename(stage, OUTPUT_DIRECTORY);
    stageCreated = false;
  } finally {
    if (stageCreated) await rm(stage, { recursive: true, force: true });
  }
  return "CREATED";
}

export async function runKjvToJndFeasibilityStudy(): Promise<{
  readonly outputDirectory: string;
  readonly outputStatus: "CREATED" | "IDENTICAL_EXISTING" | "REPLACED_KNOWN_PREDECESSOR";
  readonly outputHashes: Readonly<Record<string, string>>;
  readonly exactVerseSetChapterCount: number;
  readonly structurallyDifferentChapterCount: number;
  readonly differingChaptersTouchingFingerprintStepCount: number;
  readonly emptyTargetConflictCount: number;
  readonly explicitMappingCount: number;
}> {
  const before = await snapshotInputs();
  const library = new BibleLibrary(LIBRARY_ROOT);
  const inspection = await library.verifyLibrary();
  if (inspection.status !== "HEALTHY" ||
      inspection.works.map((work) => work.code).sort().join(",") !== "CUVS,JND,KJV") {
    throw new Error("Authoritative installed Bible library is not healthy with exactly CUVS/JND/KJV.");
  }
  const jnd = inspection.works.find((work) => work.code === "JND");
  if (!jnd || jnd.source.byteLength !== JND_LENGTH || jnd.source.sha256 !== JND_SHA256) {
    throw new Error("Installed JND source identity does not match the authorized source.");
  }
  const kjv = inspection.works.find((work) => work.code === "KJV");
  if (!kjv || kjv.source.byteLength !== KJV_LENGTH || kjv.source.sha256 !== KJV_SHA256) {
    throw new Error("Installed KJV source identity does not match the authorized source.");
  }
  const assetBytes = new Uint8Array(await readFile(FINGERPRINT_PATH));
  await verifyNativeAsset(assetBytes);
  const cuvsFingerprint = before.find((item) => item.path ===
    CUVS_FINGERPRINT_PATH.replace(`${ROOT}\\`, ""));
  if (!cuvsFingerprint || cuvsFingerprint.byteLength !== CUVS_FINGERPRINT_LENGTH ||
      cuvsFingerprint.sha256 !== CUVS_FINGERPRINT_SHA256) {
    throw new Error("The existing CUVS Fingerprint asset identity is not the expected protected identity.");
  }
  const qualityBytes = new Uint8Array(await readFile(QUALITY_PATH));
  const quality = JSON.parse(new TextDecoder().decode(qualityBytes)) as SourceQualityReport;
  const wasmBinary = new Uint8Array(await readFile(resolve(ROOT, "node_modules", "sql.js", "dist", "sql-wasm.wasm")));

  await initializeNodeSqlJs();
  const source = new SqliteAloudBiblesRepositorySource({
    async readBytes(name) {
      return new Uint8Array(await readFile(join(LIBRARY_ROOT, name)));
    },
  }, {
    databaseFileName: "bibles.sqlite",
    manifestFileName: "bibles.manifest.json",
    library: true,
  });
  const repository = new AloudBiblesRepository(source, new AloudBiblesReader(
    new DefaultLegacyContentVerifier(new WebCryptoSha256Provider()),
    new TextDecoderLegacyTextDecoder(),
  ));
  let scripture: ChapterInput[];
  let emptyQuality: SourceQualityReport;
  let fingerprintSteps: FingerprintStepRange[];
  try {
    emptyQuality = await verifyQualityReport(repository);
    scripture = await readScripture(repository, emptyQuality);
    fingerprintSteps = await readNativeFingerprintSteps(assetBytes, wasmBinary);
  } finally {
    await source.dispose();
    library.close();
  }

  const after = await snapshotInputs();
  if (!sameIdentities(before, after)) {
    throw new Error("A protected Scripture/Fingerprint input identity changed during analysis.");
  }
  const emptyCoordinates = emptyQuality.issues.map((issue) => {
    const canonical = CANONICAL_BOOKS[issue.bookNumber - 1];
    if (!canonical) throw new Error("Source-quality report contains an invalid Book number.");
    return {
      bookNumber: issue.bookNumber,
      bookCode: canonical.osisId,
      chapterNumber: issue.chapterNumber,
      verseNumber: issue.verseNumber,
    };
  });
  const reviewedDirectives = buildReviewedStepDirectives(fingerprintSteps);
  const projectionGuide = parseKjvToJndFingerprintProjectionGuide(JSON.parse(
    await readFile(PROJECTION_GUIDE_PATH, "utf8"),
  ));
  const analysis = analyzeProjection(
    scripture, fingerprintSteps, emptyCoordinates, reviewedDirectives,
    projectionGuide.identityChapters,
  );
  if (analysis.alignmentUnits.length !== ALIGNMENT_UNITS.length) {
    throw new Error("Not all authorized alignment units were represented in the review analysis.");
  }
  const packets = prepareReviewPackets(analysis);
  if (packets.length !== analysis.differingChaptersTouchingFingerprintSteps.length) {
    throw new Error("Every differing Chapter intersecting native Fingerprint Steps requires a review packet.");
  }
  const exactSetChapters = analysis.chapters.filter((chapter) =>
    chapter.classification === "EXACT_VERSE_SET");
  const structurallyDifferent = analysis.chapters.filter((chapter) =>
    chapter.classification !== "EXACT_VERSE_SET" && chapter.classification !== "JND_EMPTY_TEXT_ONLY");
  const touchingSteps = structurallyDifferent.filter((chapter) =>
    chapter.fingerprintCoverage === "DIFFERENCE_TOUCHES_STEP");
  const structuralChapterReviews = buildStructuralChapterReviews(analysis);
  const emptyVerseStepAudit = buildEmptyVerseStepAudit(
    emptyCoordinates, fingerprintSteps, analysis.stepCandidates,
  );
  const logicalStepLedger = buildLogicalStepLedger(analysis.stepCandidates);
  const logicalStepSummary = summarizeLogicalStepLedger(logicalStepLedger);
  const report: StudyReport = Object.freeze({
    format: "BRMKjvToJndFingerprintProjectionFeasibility",
    version: 2,
    startingWorkCode: "KJV",
    targetWorkCode: "JND",
    libraryStatus: "HEALTHY",
    installedWorkCodes: Object.freeze(["CUVS", "JND", "KJV"]),
    jndQuality: Object.freeze({
      status: "QUARANTINED_FOR_REVIEW",
      productEligible: false,
      developmentDisplayEligible: true,
      emptyVerseRecordCount: 9,
      emptyVerseRecords: emptyQuality.issues,
    }),
    inputIdentities: before,
    unchangedInputIdentitiesAfterRead: after,
    canonicalCoverage: Object.freeze({ bookCount: 66, chapterCount: 1189 }),
    exactVerseSetChapterCount: exactSetChapters.length,
    exactVerseSetChapters: analysis.exactVerseSetChapters,
    structurallyDifferentChapterCount: structurallyDifferent.length,
    structurallyDifferentChapters: Object.freeze(structurallyDifferent),
    differingChaptersTouchingFingerprintStepCount: touchingSteps.length,
    differingChaptersTouchingFingerprintSteps: Object.freeze(touchingSteps),
    fingerprintCoverage: Object.freeze({
      nativeFingerprintKind: "NATIVE_KJV",
      artifactChapterCount: new Set(fingerprintSteps.map((step) => `${step.bookCode}.${step.chapter}`)).size,
      stepCount: fingerprintSteps.length,
      totalDifferingChapters: structurallyDifferent.length,
      differingChaptersOutsideAllSteps: Object.freeze(structurallyDifferent
        .filter((chapter) => chapter.fingerprintCoverage !== "DIFFERENCE_TOUCHES_STEP")
        .map((chapter) => `${chapter.bookCode}.${chapter.chapterNumber}`)),
      differingChaptersTouchingSteps: Object.freeze(touchingSteps
        .map((chapter) => `${chapter.bookCode}.${chapter.chapterNumber}`)),
      differencesTouchingStepBoundaryCount: touchingSteps.filter((chapter) =>
        chapter.stepIntersections.some((step) => step.differingCoordinates.length && step.boundaryTouched)).length,
    }),
    allChapterInventory: analysis.chapters,
    allStepMappingCandidates: analysis.stepCandidates,
    explicitMappings: analysis.explicitMappings,
    partiallyDisplayedEmptyTargets: analysis.partialEmptyTargetSteps,
    suppressedEmptyTargets: analysis.suppressedEmptyTargetSteps,
    logicalStepLedger,
    logicalStepSummary,
    splitMergeCandidates: analysis.splitMergeCandidates,
    crossChapterCases: analysis.crossChapterCases,
    unresolvedSteps: analysis.unresolvedSteps,
    reviewPackets: packets,
    alignmentUnits: analysis.alignmentUnits,
    structuralChapterReviews,
    emptyVerseStepAudit,
    recommendation: "PARTIAL_PROJECTION_ONLY",
    writes: Object.freeze({
      scriptureFilesModified: false,
      fingerprintAssetsModified: false,
      jndEligibilityChanged: false,
      runtimeOrUiActivated: false,
    }),
  });
  const candidate = candidateGuide(analysis);
  const outputs = new Map<string, Uint8Array>([
    [OUTPUT_NAMES[0], serializeDeterministically(report)],
    [OUTPUT_NAMES[1], new TextEncoder().encode(renderMarkdown(report, analysis, packets))],
    [OUTPUT_NAMES[2], serializeDeterministically({
      format: "BRMKjvToJndFingerprintProjectionReviewPackets", version: 1, packets,
      alignmentUnits: analysis.alignmentUnits,
      structuralChapterReviews,
      emptyVerseStepAudit,
      logicalStepLedger,
      logicalStepSummary,
    })],
    [OUTPUT_NAMES[3], serializeDeterministically(candidate)],
  ]);
  const outputStatus = await publishOutputs(outputs);
  const outputHashes = Object.freeze(Object.fromEntries(
    OUTPUT_NAMES.map((name) => [name, sha256(outputs.get(name)!)]),
  ));
  return Object.freeze({
    outputDirectory: OUTPUT_DIRECTORY,
    outputStatus,
    outputHashes,
    exactVerseSetChapterCount: exactSetChapters.length,
    structurallyDifferentChapterCount: structurallyDifferent.length,
    differingChaptersTouchingFingerprintStepCount: touchingSteps.length,
    partiallyDisplayedEmptyTargetStepCount: analysis.partialEmptyTargetSteps.length,
    suppressedEmptyTargetStepCount: analysis.suppressedEmptyTargetSteps.length,
    logicalStepSummary,
    explicitMappingCount: analysis.explicitMappings.length,
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    console.log(JSON.stringify(await runKjvToJndFeasibilityStudy(), null, 2));
  } catch (error) {
    console.error("KJV_TO_JND_PROJECTION_FEASIBILITY_FAILED", error);
    process.exitCode = 1;
  }
}

