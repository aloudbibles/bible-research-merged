import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import {
  ALIGNMENT_UNITS,
  REVIEWED_VERSE_ALIGNMENT_RULES,
  UNRESOLVED_STEP_NOTES,
} from "./kjvToJndReviewedAlignments.js";
import type {
  ChapterAnalysis,
  EmptyCoordinate,
  FingerprintStepRange,
  MappingSegment,
  ProjectionAnalysis,
  StepMappingCandidate,
} from "./kjvToJndAnalysis.js";

export const STRUCTURAL_REVIEW_CHAPTERS = Object.freeze([
  "Lev.6",
  "Num.12",
  "1Sam.23",
  "Job.38",
  "Job.41",
  "Ps.13",
  "Ezek.20",
  "Hos.11",
  "Jonah.1",
  "2Cor.13",
]);

export type StepReadiness =
  | "READY_IDENTITY"
  | "READY_EXPLICIT_ONE_TO_ONE"
  | "READY_EXPLICIT_ONE_TO_MANY"
  | "READY_EXPLICIT_MANY_TO_ONE"
  | "READY_WITH_EXCLUDED_EMPTY_TARGETS"
  | "CROSS_CHAPTER_NOT_PROJECTABLE"
  | "SEMANTIC_ALIGNMENT_REQUIRED"
  | "UNRESOLVED";

export type EmptyVerseStepClassification =
  | "OUTSIDE_ALL_STEPS"
  | "AT_STEP_START"
  | "INSIDE_STEP"
  | "AT_STEP_END"
  | "SINGLE_VERSE_STEP"
  | "MULTIPLE_STEP_CONFLICT";

export interface ReviewedOriginalVerseRecord {
  readonly sourceOrTarget: "source" | "target";
  readonly workCode: "KJV" | "JND";
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly originalText: string;
  readonly originalFrenchText?: string;
}

export interface LiteralEnglishReviewTranslation {
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly originalFrenchText: string;
  readonly literalEnglishReview: string;
  readonly sourceKjvReferences: readonly string[];
  readonly translationUncertaintyNotes: readonly string[];
  readonly status: "NON_AUTHORITATIVE_REVIEW_AID";
}

export interface ClauseAlignment {
  readonly kjvCoordinate: string;
  readonly kjvClause: string;
  readonly jndCoordinate: string;
  readonly originalFrenchClause: string;
  readonly literalEnglishClause: string;
  readonly correspondenceType:
    | "EXACT_CLAUSE"
    | "CLOSE_SEMANTIC_CLAUSE"
    | "KJV_CLAUSE_SPLIT_ACROSS_JND"
    | "MULTIPLE_KJV_CLAUSES_MERGED_IN_JND"
    | "JND_ADDITIONAL_CLAUSE"
    | "KJV_CLAUSE_NOT_FOUND"
    | "JND_CLAUSE_NOT_FOUND"
    | "UNCERTAIN";
  readonly confidence: "HIGH" | "MEDIUM" | "LOW";
  readonly notes: string;
}

export interface VerseCorrespondence {
  readonly sourceCoordinate: string;
  readonly targetCoordinates: readonly string[];
  readonly relation:
    | "SAME_COORDINATE_SAME_CONTENT"
    | "DIFFERENT_COORDINATE_SAME_CONTENT"
    | "ONE_KJV_TO_MULTIPLE_JND"
    | "MULTIPLE_KJV_TO_ONE_JND"
    | "PARTIAL_CONTENT_MATCH"
    | "CROSSES_JND_CHAPTER_BOUNDARY"
    | "KJV_CONTENT_NOT_FOUND"
    | "AMBIGUOUS";
  readonly crossesChapterRelativeToKjv: boolean;
  readonly projectionAllowed: false | "review-only candidate";
  readonly notes: string;
}

export interface StructuralStepReview {
  readonly artifactId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly stepId: string;
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly sourceSummary: string | null;
  readonly readiness: StepReadiness;
  readonly targetSegments: readonly MappingSegment[];
  readonly correspondence: readonly VerseCorrespondence[];
  readonly evidence: readonly string[];
  readonly unresolvedDetails: string | null;
}

export interface StructuralChapterReview {
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly alignmentUnit: string;
  readonly completeOriginalVerseRecords: readonly ReviewedOriginalVerseRecord[];
  readonly literalEnglishTranslations: readonly LiteralEnglishReviewTranslation[];
  readonly clauseAlignments: readonly ClauseAlignment[];
  readonly verseCorrespondences: readonly VerseCorrespondence[];
  readonly affectedFingerprintSteps: readonly StructuralStepReview[];
  readonly stepReadiness: Readonly<Record<string, StepReadiness>>;
  readonly confidence: "HIGH" | "MEDIUM" | "LOW";
  readonly unresolvedDetails: readonly string[];
}

export interface EmptyVerseStepAudit {
  readonly issueIdentifier: string;
  readonly bookNumber: number;
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly verseNumber: number;
  readonly qualityIssueKind: "EMPTY_VERSE";
  readonly classification: EmptyVerseStepClassification;
  readonly intersectingStepCount: number;
  readonly affectedSteps: readonly {
    readonly stepId: string;
    readonly stepOrder: number;
    readonly stepLabel: string;
    readonly sourceRange: string;
    readonly startVerse: number;
    readonly endVerse: number;
    readonly artifactId: string;
    readonly revisionId: string;
    readonly displayDisposition: "PARTIALLY_DISPLAYED" | "FULLY_SUPPRESSED";
    readonly targetRange: { readonly startVerse: number; readonly endVerse: number } | null;
    readonly excludedTargetVerses: readonly number[];
    readonly visibleTargetFragments: readonly { readonly startVerse: number; readonly endVerse: number }[];
    readonly markerPositionChanged: boolean;
    readonly multipleVisualFragments: boolean;
  }[];
  readonly blocksDefaultIdentityProjection: boolean;
  readonly blocksWholeStepProjection: boolean;
  readonly recommendedDisplayTreatment: string;
}

function chapterKey(chapter: { readonly bookCode: string; readonly chapterNumber: number }): string {
  return `${chapter.bookCode}.${chapter.chapterNumber}`;
}

function clauseParts(text: string): string[] {
  const parts = text.match(/[^;:.!?]+[;:.!?]?/g)?.map((part) => part.trim()).filter(Boolean);
  return parts?.length ? parts : [text];
}

function alignmentUnitFor(bookCode: string, chapterNumber: number): string {
  const unit = ALIGNMENT_UNITS.find((entry) =>
    entry.bookCode === bookCode && entry.chapters.includes(chapterNumber));
  if (unit) return unit.id;
  if (bookCode === "Ps" && chapterNumber === 13) return "PSALM_13";
  if (bookCode === "2Cor" && chapterNumber === 13) return "SECOND_CORINTHIANS_13";
  throw new Error(`Structural Chapter ${bookCode}.${chapterNumber} is missing an alignment unit.`);
}

function inverseRulesForTarget(
  bookCode: string,
  targetChapter: number,
  targetVerse: number,
): readonly { readonly sourceChapter: number; readonly sourceVerses: readonly number[] }[] {
  const exactRules = REVIEWED_VERSE_ALIGNMENT_RULES.filter((rule) =>
    rule.bookCode === bookCode && rule.targetChapter === targetChapter &&
    targetVerse >= rule.targetStartVerse && targetVerse <= rule.targetEndVerse);
  const partialRules = UNRESOLVED_STEP_NOTES
    .filter((note) => note.bookCode === bookCode)
    .flatMap((note) => note.partialCorrespondence)
    .filter((rule) =>
      rule.targetChapter === targetChapter &&
      targetVerse >= rule.targetStartVerse && targetVerse <= rule.targetEndVerse)
    .map((rule) => ({
      bookCode,
      chapterNumber: bookCode === "Ps" ? 13 : bookCode === "Jonah" ? 2 : targetChapter,
      sourceStartVerse: rule.sourceStartVerse,
      sourceEndVerse: rule.sourceEndVerse,
      targetChapter: rule.targetChapter,
      targetStartVerse: rule.targetStartVerse,
      targetEndVerse: rule.targetEndVerse,
    }));
  return [...exactRules, ...partialRules].map((rule) => {
    const sourceCount = rule.sourceEndVerse - rule.sourceStartVerse + 1;
    const targetCount = rule.targetEndVerse - rule.targetStartVerse + 1;
    const sourceVerses = sourceCount === targetCount
      ? [rule.sourceStartVerse + targetVerse - rule.targetStartVerse]
      : Array.from({ length: sourceCount }, (_, index) => rule.sourceStartVerse + index);
    return Object.freeze({
      sourceChapter: rule.chapterNumber,
      sourceVerses: Object.freeze(sourceVerses),
    });
  });
}

function correspondenceForCandidate(
  candidate: StepMappingCandidate,
): readonly VerseCorrespondence[] {
  const segments = candidate.discoveredCorrespondence ?? candidate.targetSegments.map((segment) => ({
    source: segment.source,
    targetChapter: candidate.chapterNumber,
    target: segment.target[0]!,
    mappingType: segment.mappingType,
  }));
  return Array.from(
    { length: candidate.source.endVerse - candidate.source.startVerse + 1 },
    (_, index) => candidate.source.startVerse + index,
  ).map((sourceVerse) => {
    const matched = segments.filter((segment) =>
      sourceVerse >= segment.source.startVerse && sourceVerse <= segment.source.endVerse);
    if (!matched.length) {
      return Object.freeze({
        sourceCoordinate: `${candidate.bookCode}.${candidate.chapterNumber}:${sourceVerse}`,
        targetCoordinates: Object.freeze([]),
        relation: "KJV_CONTENT_NOT_FOUND" as const,
        crossesChapterRelativeToKjv: false,
        projectionAllowed: false as const,
        notes: "No complete textual counterpart was located for this KJV Verse.",
      });
    }
    const targetCoordinates = matched.flatMap((segment) =>
      Array.from(
        { length: segment.target.endVerse - segment.target.startVerse + 1 },
        (_, offset) => `${candidate.bookCode}.${segment.targetChapter}:${
          segment.target.startVerse + offset}`,
      ));
    const crossesChapter = matched.some((segment) => segment.targetChapter !== candidate.chapterNumber);
    const sourceCount = matched.reduce((sum, segment) =>
      sum + segment.source.endVerse - segment.source.startVerse + 1, 0);
    const targetCount = matched.reduce((sum, segment) =>
      sum + segment.target.endVerse - segment.target.startVerse + 1, 0);
    const relation = crossesChapter
      ? "CROSSES_JND_CHAPTER_BOUNDARY" as const
      : candidate.classification === "UNRESOLVED"
        ? "PARTIAL_CONTENT_MATCH" as const
        : sourceCount === 1 && targetCount > 1
          ? "ONE_KJV_TO_MULTIPLE_JND" as const
          : sourceCount > 1 && targetCount === 1
            ? "MULTIPLE_KJV_TO_ONE_JND" as const
            : targetCoordinates.length === 1 && targetCoordinates[0] ===
                `${candidate.bookCode}.${candidate.chapterNumber}:${sourceVerse}`
              ? "SAME_COORDINATE_SAME_CONTENT" as const
              : "DIFFERENT_COORDINATE_SAME_CONTENT" as const;
    return Object.freeze({
      sourceCoordinate: `${candidate.bookCode}.${candidate.chapterNumber}:${sourceVerse}`,
      targetCoordinates: Object.freeze(targetCoordinates),
      relation,
      crossesChapterRelativeToKjv: crossesChapter,
      projectionAllowed: !crossesChapter && candidate.classification.startsWith("EXPLICIT_")
        ? "review-only candidate" as const
        : false as const,
      notes: crossesChapter
        ? "The reviewed correspondence is retained, but cross-Chapter projection is forbidden."
        : candidate.classification === "UNRESOLVED"
          ? "Only part of the source Step has been located; the complete boundary is unresolved."
          : "Clause review supports this verse-level correspondence.",
    });
  });
}

function readinessFor(candidate: StepMappingCandidate): StepReadiness {
  if (candidate.classification === "CROSS_CHAPTER_REJECTED") return "CROSS_CHAPTER_NOT_PROJECTABLE";
  if (candidate.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS") {
    return "READY_WITH_EXCLUDED_EMPTY_TARGETS";
  }
  if (candidate.classification === "EXPLICIT_ONE_TO_MANY") return "READY_EXPLICIT_ONE_TO_MANY";
  if (candidate.classification === "EXPLICIT_MANY_TO_ONE") return "READY_EXPLICIT_MANY_TO_ONE";
  if (candidate.classification === "EXPLICIT_ONE_TO_ONE" || candidate.classification === "IDENTITY") {
    return candidate.targetSegments.every((segment) =>
      segment.source.startVerse === segment.target[0]?.startVerse &&
      segment.source.endVerse === segment.target[0]?.endVerse)
      ? "READY_IDENTITY"
      : "READY_EXPLICIT_ONE_TO_ONE";
  }
  if (candidate.classification === "UNRESOLVED") return "UNRESOLVED";
  return "SEMANTIC_ALIGNMENT_REQUIRED";
}

function literalTranslations(
  bookCode: string,
  unitChapters: readonly ChapterAnalysis[],
): readonly LiteralEnglishReviewTranslation[] {
  return unitChapters.flatMap((targetChapter) =>
    targetChapter.jndVerses.filter((verse) => verse.text.length > 0).map((targetVerse) => {
      const matches = inverseRulesForTarget(bookCode, targetChapter.chapterNumber, targetVerse.verseNumber);
      const sourceRecords = matches.flatMap((match) => {
        const sourceChapter = unitChapters.find((chapter) =>
          chapter.chapterNumber === match.sourceChapter);
        return match.sourceVerses.map((verseNumber) => {
          const verse = sourceChapter?.kjvVerses.find((item) => item.verseNumber === verseNumber);
          if (!verse) throw new Error(`Missing KJV source for ${bookCode}.${match.sourceChapter}:${verseNumber}.`);
          return Object.freeze({
            coordinate: `${bookCode}.${match.sourceChapter}:${verseNumber}`,
            text: verse.text,
          });
        });
      });
      const fallback = targetChapter.kjvVerses.find((verse) =>
        verse.verseNumber === targetVerse.verseNumber);
      const sources = sourceRecords.length
        ? sourceRecords
        : fallback
          ? [Object.freeze({
              coordinate: `${bookCode}.${targetChapter.chapterNumber}:${fallback.verseNumber}`,
              text: fallback.text,
            })]
          : [];
      if (!sources.length) {
        throw new Error(`No reviewed KJV wording supports JND ${
          bookCode}.${targetChapter.chapterNumber}:${targetVerse.verseNumber}.`);
      }
      return Object.freeze({
        bookCode,
        chapterNumber: targetChapter.chapterNumber,
        verseNumber: targetVerse.verseNumber,
        originalFrenchText: targetVerse.text,
        literalEnglishReview: sources.map((source) => source.text).join(" "),
        sourceKjvReferences: Object.freeze(sources.map((source) => source.coordinate)),
        translationUncertaintyNotes: Object.freeze([
          "Non-authoritative alignment aid: the English wording is retained only after clause-level comparison with the listed KJV content; it is not a new English Bible version.",
          matches.length > 1
            ? "More than one reviewed inverse correspondence meets this JND Verse; inspect the clause alignment before any use."
            : "French grammatical nuance may differ even where the clause sequence and semantic content agree.",
        ]),
        status: "NON_AUTHORITATIVE_REVIEW_AID" as const,
      });
    }));
}

function clauseAlignments(
  translations: readonly LiteralEnglishReviewTranslation[],
  unitChapters: readonly ChapterAnalysis[],
  bookCode: string,
): readonly ClauseAlignment[] {
  return translations.flatMap((translation) => {
    const frenchClauses = clauseParts(translation.originalFrenchText);
    const englishClauses = clauseParts(translation.literalEnglishReview);
    const maximum = Math.max(frenchClauses.length, englishClauses.length);
    return Array.from({ length: maximum }, (_, index) => {
      const original = frenchClauses[index] ?? "";
      const literal = englishClauses[index] ?? "";
      const references = translation.sourceKjvReferences;
      const sourceReference = references[index] ?? references.at(-1) ?? `${bookCode}.${translation.chapterNumber}:?`;
      const sourceChapterNumber = Number(sourceReference.split(":")[0]?.split(".").at(-1));
      const sourceVerseNumber = Number(sourceReference.split(":").at(-1));
      const sourceChapter = unitChapters.find((chapter) =>
        chapter.chapterNumber === sourceChapterNumber);
      const sourceText = sourceChapter?.kjvVerses.find((verse) =>
        verse.verseNumber === sourceVerseNumber)?.text ?? literal;
      return Object.freeze({
        kjvCoordinate: sourceReference,
        kjvClause: clauseParts(sourceText)[index] ?? clauseParts(sourceText).at(-1) ?? sourceText,
        jndCoordinate: `${bookCode}.${translation.chapterNumber}:${translation.verseNumber}`,
        originalFrenchClause: original,
        literalEnglishClause: literal,
        correspondenceType: !original || !literal
          ? "UNCERTAIN" as const
          : original === literal
            ? "EXACT_CLAUSE" as const
            : "CLOSE_SEMANTIC_CLAUSE" as const,
        confidence: translation.translationUncertaintyNotes.some((note) =>
          note.startsWith("More than one"))
          ? "MEDIUM" as const
          : "HIGH" as const,
        notes: "Review alignment by clause order and semantic content; the English clause is a non-authoritative aid, not source Scripture.",
      });
    });
  });
}

export function buildStructuralChapterReviews(
  analysis: ProjectionAnalysis,
): readonly StructuralChapterReview[] {
  if (new Set(STRUCTURAL_REVIEW_CHAPTERS).size !== 10) {
    throw new Error("The authorized structural Chapter list is not unique.");
  }
  return Object.freeze(STRUCTURAL_REVIEW_CHAPTERS.map((key) => {
    const [bookCode, chapterText] = key.split(".");
    const chapterNumber = Number(chapterText);
    const chapter = analysis.chapters.find((entry) =>
      entry.bookCode === bookCode && entry.chapterNumber === chapterNumber);
    if (!chapter || chapter.fingerprintCoverage !== "DIFFERENCE_TOUCHES_STEP") {
      throw new Error(`Missing authorized structural Fingerprint Chapter ${key}.`);
    }
    const unitName = alignmentUnitFor(bookCode!, chapterNumber);
    const declaredUnit = ALIGNMENT_UNITS.find((unit) => unit.id === unitName);
    const unitChapterNumbers = declaredUnit?.chapters ?? Object.freeze([chapterNumber]);
    const unitChapters = analysis.chapters.filter((entry) =>
      entry.bookCode === bookCode && unitChapterNumbers.includes(entry.chapterNumber));
    const translations = literalTranslations(bookCode!, unitChapters);
    const clauses = clauseAlignments(translations, unitChapters, bookCode!);
    const candidates = analysis.stepCandidates.filter((candidate) =>
      candidate.bookCode === bookCode && candidate.chapterNumber === chapterNumber);
    const affected = candidates.map((candidate) => {
      const step = chapter.fingerprintSteps.find((entry) => entry.stepOrder === candidate.stepOrder);
      if (!step) throw new Error(`Missing native Step identity for ${key} S${candidate.stepOrder}.`);
      const correspondence = correspondenceForCandidate(candidate);
      const readiness = readinessFor(candidate);
      return Object.freeze({
        artifactId: step.artifactId,
        revisionId: step.revisionId,
        revisionNumber: step.revisionNumber,
        stepId: step.stepId,
        stepOrder: step.stepOrder,
        stepLabel: step.stepLabel,
        sourceRange: step.sourceRange,
        startVerse: step.startVerse,
        endVerse: step.endVerse,
        sourceSummary: step.sourceSummary,
        readiness,
        targetSegments: candidate.targetSegments,
        correspondence,
        evidence: candidate.evidence,
        unresolvedDetails: candidate.ambiguity,
      });
    });
    const allCorrespondences = affected.flatMap((step) => step.correspondence);
    const unresolvedDetails = affected.flatMap((step) =>
      step.unresolvedDetails ? [`${step.stepLabel}: ${step.unresolvedDetails}`] : []);
    const originalRecords = unitChapters.flatMap((unitChapter) => [
      ...unitChapter.kjvVerses.map((verse) => Object.freeze({
        sourceOrTarget: "source" as const,
        workCode: "KJV" as const,
        bookCode: unitChapter.bookCode,
        chapterNumber: unitChapter.chapterNumber,
        verseNumber: verse.verseNumber,
        originalText: verse.text,
      })),
      ...unitChapter.jndVerses.map((verse) => Object.freeze({
        sourceOrTarget: "target" as const,
        workCode: "JND" as const,
        bookCode: unitChapter.bookCode,
        chapterNumber: unitChapter.chapterNumber,
        verseNumber: verse.verseNumber,
        originalText: verse.text,
        originalFrenchText: verse.text,
      })),
    ]);
    return Object.freeze({
      bookCode: chapter.bookCode,
      chapterNumber: chapter.chapterNumber,
      alignmentUnit: unitName,
      completeOriginalVerseRecords: Object.freeze(originalRecords),
      literalEnglishTranslations: translations,
      clauseAlignments: clauses,
      verseCorrespondences: Object.freeze(allCorrespondences),
      affectedFingerprintSteps: Object.freeze(affected),
      stepReadiness: Object.freeze(Object.fromEntries(
        affected.map((step) => [step.stepLabel, step.readiness]),
      )),
      confidence: unresolvedDetails.length ? "MEDIUM" as const : "HIGH" as const,
      unresolvedDetails: Object.freeze(unresolvedDetails),
    });
  }));
}

export function classifyEmptyVerseStepIntersection(
  verseNumber: number,
  steps: readonly Pick<FingerprintStepRange, "startVerse" | "endVerse">[],
): EmptyVerseStepClassification {
  const containing = steps.filter((step) =>
    verseNumber >= step.startVerse && verseNumber <= step.endVerse);
  if (!containing.length) return "OUTSIDE_ALL_STEPS";
  if (containing.length > 1) return "MULTIPLE_STEP_CONFLICT";
  const [step] = containing;
  if (step.startVerse === verseNumber && step.endVerse === verseNumber) return "SINGLE_VERSE_STEP";
  if (step.startVerse === verseNumber) return "AT_STEP_START";
  if (step.endVerse === verseNumber) return "AT_STEP_END";
  return "INSIDE_STEP";
}

export function buildEmptyVerseStepAudit(
  emptyCoordinates: readonly EmptyCoordinate[],
  steps: readonly FingerprintStepRange[],
  stepCandidates: readonly StepMappingCandidate[],
): readonly EmptyVerseStepAudit[] {
  if (emptyCoordinates.length !== 9) {
    throw new Error(`Expected exactly nine reviewed empty JND Verses; found ${emptyCoordinates.length}.`);
  }
  return Object.freeze(emptyCoordinates.map((coordinate, index) => {
    const chapterSteps = steps.filter((step) =>
      step.bookCode === coordinate.bookCode && step.chapter === coordinate.chapterNumber);
    const affected = chapterSteps.filter((step) =>
      coordinate.verseNumber >= step.startVerse && coordinate.verseNumber <= step.endVerse);
    const classification = classifyEmptyVerseStepIntersection(coordinate.verseNumber, chapterSteps);
    const intersects = affected.length > 0;
    const decisions = affected.map((step) => {
      const decision = stepCandidates.find((candidate) =>
        candidate.artifactId === step.artifactId &&
        candidate.revisionId === step.revisionId &&
        candidate.stepId === step.stepId);
      if (!decision) throw new Error(`Missing display decision for native Step ${step.stepId}.`);
      const partial = decision.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS";
      return Object.freeze({
        step,
        decision,
        partial,
      });
    });
    return Object.freeze({
      issueIdentifier: `EMPTY_VERSE-${String(index + 1).padStart(3, "0")}`,
      bookNumber: coordinate.bookNumber,
      bookCode: coordinate.bookCode,
      chapterNumber: coordinate.chapterNumber,
      verseNumber: coordinate.verseNumber,
      qualityIssueKind: "EMPTY_VERSE" as const,
      classification,
      intersectingStepCount: affected.length,
      affectedSteps: Object.freeze(decisions.map(({ step, decision, partial }) => Object.freeze({
        stepId: step.stepId,
        stepOrder: step.stepOrder,
        stepLabel: step.stepLabel,
        sourceRange: step.sourceRange,
        startVerse: step.startVerse,
        endVerse: step.endVerse,
        artifactId: step.artifactId,
        revisionId: step.revisionId,
        displayDisposition: partial ? "PARTIALLY_DISPLAYED" as const : "FULLY_SUPPRESSED" as const,
        targetRange: decision.targetRange ?? null,
        excludedTargetVerses: Object.freeze([...(decision.excludedTargetVerses ?? [])]),
        visibleTargetFragments: Object.freeze([...(decision.visibleTargetFragments ?? [])]),
        markerPositionChanged: partial &&
          decision.excludedTargetVerses?.includes(step.startVerse) === true,
        multipleVisualFragments: partial && (decision.visibleTargetFragments?.length ?? 0) > 1,
      }))),
      blocksDefaultIdentityProjection: intersects,
      blocksWholeStepProjection: decisions.some((entry) => !entry.partial),
      recommendedDisplayTreatment: intersects
        ? decisions.every((entry) => entry.partial)
          ? "Keep the original logical Step and source identity; leave only this empty JND Verse visible and uncolored, and display maximal contiguous non-empty target fragments."
          : "Suppress the affected Step because its empty target cannot be excluded without violating another reviewed eligibility condition."
        : "Record no current Fingerprint conflict; leave the empty JND Verse visible with its existing warning and create no special mapping.",
    });
  }));
}

export function structuralSummaryRows(
  reviews: readonly StructuralChapterReview[],
) {
  return reviews.map((review) => {
    const readiness = review.affectedFingerprintSteps.map((step) => step.readiness);
    return Object.freeze({
      chapter: `${review.bookCode}.${review.chapterNumber}`,
      affectedSteps: readiness.length,
      ready: readiness.filter((item) => item.startsWith("READY_")).length,
      crossChapterRejected: readiness.filter((item) =>
        item === "CROSS_CHAPTER_NOT_PROJECTABLE").length,
      partiallyDisplayedEmptyTargets: 0,
      semanticReviewRequired: readiness.filter((item) =>
        item === "SEMANTIC_ALIGNMENT_REQUIRED").length,
      unresolved: readiness.filter((item) => item === "UNRESOLVED").length,
    });
  });
}

export function canonicalBookCode(bookNumber: number): string {
  const book = CANONICAL_BOOKS[bookNumber - 1];
  if (!book) throw new Error(`Invalid canonical Book number ${bookNumber}.`);
  return book.osisId;
}
