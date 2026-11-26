import { CANONICAL_BOOKS } from "../../src/core/scripture/standardBookStructure.js";
import {
  ALIGNMENT_UNITS,
  type ReviewedStepDirective,
} from "./kjvToJndReviewedAlignments.js";
import { calculateVisibleTargetFragments } from "../../src/application/fingerprint/kjvToJndFingerprintProjection.js";

export type ChapterClassification =
  | "EXACT_VERSE_SET"
  | "JND_EMPTY_TEXT_ONLY"
  | "KJV_HAS_EXTRA_COORDINATES"
  | "JND_HAS_EXTRA_COORDINATES"
  | "INTERNAL_COORDINATE_GAP"
  | "DIFFERENT_TERMINAL_VERSE"
  | "POSSIBLE_SPLIT_OR_MERGE"
  | "POSSIBLE_SHIFTED_NUMBERING"
  | "CROSS_CHAPTER_REVIEW_REQUIRED"
  | "UNRESOLVED";

export type MappingClassification =
  | "IDENTITY"
  | "EXPLICIT_ONE_TO_ONE"
  | "EXPLICIT_ONE_TO_MANY"
  | "EXPLICIT_MANY_TO_ONE"
  | "READY_WITH_EXCLUDED_EMPTY_TARGETS"
  | "EMPTY_TARGET_REJECTED"
  | "CROSS_CHAPTER_REJECTED"
  | "SEMANTIC_ALIGNMENT_REQUIRED"
  | "AMBIGUOUS_REVIEW_REQUIRED"
  | "UNRESOLVED"
  | "UNMATCHED";

export interface VerseText {
  readonly verseNumber: number;
  readonly text: string;
}

export function createMappingSegment(
  sourceStartVerse: number,
  sourceEndVerse: number,
  targetStartVerse: number,
  targetEndVerse: number,
): MappingSegment {
  const sourceCount = sourceEndVerse - sourceStartVerse + 1;
  const targetCount = targetEndVerse - targetStartVerse + 1;
  if (![sourceStartVerse, sourceEndVerse, targetStartVerse, targetEndVerse]
    .every((value) => Number.isSafeInteger(value) && value > 0) ||
      sourceCount <= 0 || targetCount <= 0) {
    throw new Error("Projection mapping ranges must be positive, ordered Verse intervals.");
  }
  const mappingType = sourceCount === targetCount
    ? "ONE_TO_ONE"
    : sourceCount === 1
      ? "ONE_TO_MANY"
      : targetCount === 1
        ? "MANY_TO_ONE"
        : undefined;
  if (!mappingType) {
    throw new Error("Unequal multi-Verse intervals require explicit segment-level mappings.");
  }
  return Object.freeze({
    source: range(sourceStartVerse, sourceEndVerse),
    target: Object.freeze([range(targetStartVerse, targetEndVerse)]),
    mappingType,
  });
}

export interface ChapterInput {
  readonly bookNumber: number;
  readonly bookCode: string;
  readonly bookName: string;
  readonly chapterNumber: number;
  readonly kjvVerses: readonly VerseText[];
  readonly jndVerses: readonly VerseText[];
}

export interface FingerprintStepRange {
  readonly bookCode: string;
  readonly chapter: number;
  readonly artifactId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly stepId: string;
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly sourceSummary: string | null;
  readonly startVerse: number;
  readonly endVerse: number;
}

export interface EmptyCoordinate {
  readonly bookNumber: number;
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly verseNumber: number;
}

export interface ChapterAnalysis extends ChapterInput {
  readonly kjvVerseNumbers: readonly number[];
  readonly jndVerseNumbers: readonly number[];
  readonly coordinatesOnlyInKjv: readonly number[];
  readonly coordinatesOnlyInJnd: readonly number[];
  readonly emptyJndCoordinates: readonly number[];
  readonly classification: ChapterClassification;
  readonly reviewRequired: boolean;
  readonly fingerprintSteps: readonly FingerprintStepRange[];
  readonly stepIntersections: readonly StepIntersection[];
  readonly fingerprintCoverage: "DIFFERENCE_TOUCHES_STEP" | "DIFFERENCE_OUTSIDE_STEPS" | "NO_STEPS";
}

export interface StepIntersection {
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly startVerse: number;
  readonly endVerse: number;
  readonly differingCoordinates: readonly number[];
  readonly emptyJndCoordinates: readonly number[];
  readonly boundaryTouched: boolean;
}

export interface MappingSegment {
  readonly source: { readonly startVerse: number; readonly endVerse: number };
  readonly target: readonly { readonly startVerse: number; readonly endVerse: number }[];
  readonly mappingType: "ONE_TO_ONE" | "ONE_TO_MANY" | "MANY_TO_ONE";
}

export interface StepMappingCandidate {
  readonly artifactId: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly stepId: string;
  readonly bookCode: string;
  readonly chapterNumber: number;
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly source: { readonly startVerse: number; readonly endVerse: number };
  readonly classification: MappingClassification;
  readonly initialClassification?: "SEMANTIC_ALIGNMENT_REQUIRED";
  readonly reviewStatus: "DEFAULT_IDENTITY_POLICY" | "SEMANTIC_ALIGNMENT_REQUIRED" | "REVIEW_ONLY";
  readonly targetSegments: readonly MappingSegment[];
  readonly targetRange?: { readonly startVerse: number; readonly endVerse: number };
  readonly excludedTargetVerses?: readonly number[];
  readonly visibleTargetFragments?: readonly { readonly startVerse: number; readonly endVerse: number }[];
  readonly emptyTargetHandling?: "EXCLUDE_EMPTY_TARGET_COORDINATES";
  readonly discoveredCorrespondence?: readonly {
    readonly source: { readonly startVerse: number; readonly endVerse: number };
    readonly targetChapter: number;
    readonly target: { readonly startVerse: number; readonly endVerse: number };
    readonly mappingType: "ONE_TO_ONE" | "ONE_TO_MANY" | "MANY_TO_ONE";
  }[];
  readonly textualEvidence?: {
    readonly alignmentUnit: string;
    readonly rationale: string;
    readonly supportingNote: string;
    readonly literalEnglishGloss: readonly {
      readonly sourceReference: string;
      readonly targetReference: string;
      readonly text: string;
      readonly status: "NON_AUTHORITATIVE_REVIEW_AID";
    }[];
    readonly sourceVerses: readonly VerseText[];
    readonly targetVerses: readonly {
      readonly chapterNumber: number;
      readonly verseNumber: number;
      readonly text: string;
    }[];
  };
  readonly evidence: readonly string[];
  readonly ambiguity: string | null;
}

export interface ChapterPair {
  readonly bookCode: string;
  readonly chapters: readonly [number, number];
  readonly kind: "POSSIBLE_SPLIT_OR_MERGE" | "CROSS_CHAPTER_REVIEW_REQUIRED";
  readonly kjvVerseCount: number;
  readonly jndVerseCount: number;
  readonly countDeltaPair: readonly [number, number];
}

export interface ProjectionAnalysis {
  readonly chapters: readonly ChapterAnalysis[];
  readonly stepCandidates: readonly StepMappingCandidate[];
  readonly boundaryPairs: readonly ChapterPair[];
  readonly splitMergeCandidates: readonly ChapterPair[];
  readonly crossChapterCases: readonly ChapterPair[];
  readonly exactVerseSetChapters: readonly string[];
  readonly structurallyDifferentChapters: readonly string[];
  readonly differingChaptersTouchingFingerprintSteps: readonly string[];
  readonly partialEmptyTargetSteps: readonly StepMappingCandidate[];
  readonly suppressedEmptyTargetSteps: readonly StepMappingCandidate[];
  readonly unresolvedSteps: readonly StepMappingCandidate[];
  readonly explicitMappings: readonly StepMappingCandidate[];
  readonly alignmentUnits: readonly AlignmentUnitReviewPacket[];
}

export interface AlignmentUnitReviewPacket {
  readonly id: string;
  readonly bookCode: string;
  readonly chapters: readonly number[];
  readonly kjvVerses: readonly {
    readonly chapterNumber: number;
    readonly verseNumber: number;
    readonly text: string;
  }[];
  readonly jndVerses: readonly {
    readonly chapterNumber: number;
    readonly verseNumber: number;
    readonly text: string;
  }[];
  readonly kjvConcatenatedText: string;
  readonly jndConcatenatedText: string;
  readonly stepAlignments: readonly StepMappingCandidate[];
}

export interface ProjectionReviewPacket {
  readonly coordinate: {
    readonly bookNumber: number;
    readonly bookCode: string;
    readonly bookName: string;
    readonly chapterNumber: number;
  };
  readonly classification: ChapterClassification;
  readonly originalKjvText: readonly VerseText[];
  readonly originalJndFrenchText: readonly VerseText[];
  readonly literalEnglishGloss: readonly {
    readonly verseNumber: number;
    readonly text: string;
    readonly status: "NON_AUTHORITATIVE_REVIEW_AID";
  }[];
  readonly kjvFingerprintStepRanges: readonly FingerprintStepRange[];
  readonly proposedCoordinateMappings: readonly StepMappingCandidate[];
  readonly evidence: readonly string[];
  readonly ambiguities: readonly string[];
  readonly confidenceClassification: "LOW_REQUIRES_HUMAN_REVIEW";
}

export interface LogicalStepLedgerEntry {
  readonly logicalStepIdentity: {
    readonly workCode: "KJV";
    readonly artifactId: string;
    readonly revisionId: string;
    readonly stepId: string;
  };
  readonly stepOrder: number;
  readonly stepLabel: string;
  readonly sourceRange: string;
  readonly targetWorkCode: "JND";
  readonly targetRange: { readonly startVerse: number; readonly endVerse: number } | null;
  readonly visibleTargetFragments: readonly { readonly startVerse: number; readonly endVerse: number }[];
  readonly excludedTargetVerses: readonly number[];
  readonly logicalDisplayMarkerVerse: number | null;
  readonly markerPositionChanged: boolean;
  readonly multipleVisualFragments: boolean;
  readonly displayDisposition:
    | "FULLY_DISPLAYED"
    | "PARTIALLY_DISPLAYED_EMPTY_TARGETS"
    | "SUPPRESSED_CROSS_CHAPTER"
    | "SUPPRESSED_SEMANTIC_ALIGNMENT_REQUIRED"
    | "SUPPRESSED_UNRESOLVED"
    | "SUPPRESSED_EMPTY_ONLY";
}

const EMPTY_GLOSSES: Readonly<Record<string, string>> = Object.freeze({
  "Num.12.10": "And the cloud withdrew from above the tent; and behold, Mary was leprous like the snow; and Aaron turned toward Mary, and behold, she was leprous.",
  "Num.12.11": "And Aaron said to Moses: Ah, my lord! I pray thee, do not lay upon us this sin by which we have acted foolishly and by which we have sinned.",
  "Num.12.12": "I pray thee, let her not be like a dead [child], whose flesh is half consumed when he comes out of his mother's womb.",
  "Num.12.13": "And Moses cried to the LORD, saying: O God! I pray thee, heal her, I pray thee.",
  "Num.12.14": "And the LORD said to Moses: If her father had spat in her face, would she not be in shame for seven days? Let her be shut out seven days, outside the camp, and afterwards let her be gathered in.",
  "Num.12.15": "And Mary remained shut out outside the camp seven days; and the people did not set out until Mary had been gathered in.",
  "1Sam.23.19": "And the Ziphites went up to Saul at Gibeah, saying: Is not David hiding among us in the strongholds, in the wood, on the hill of Hachilah, which is south of Jeshimon?",
  "1Sam.23.20": "And now, O king, since all the desire of thy soul is to come down, come down; and it will be ours to deliver him into the king's hand.",
  "1Sam.23.21": "And Saul said: Blessed be ye of the LORD, because ye have had pity on me!",
  "1Sam.23.22": "Go, I pray you, make yet more certain; and learn and see the place where his foot is, and who has seen him there, for it has been told me that he is very crafty.",
  "1Sam.23.23": "And see and learn all the hiding places where he hides, and return to me with something certain, and I will go with you; and it will come to pass, if he is in the land, that I will search for him carefully among all the thousands of Judah.",
  "1Sam.23.24": "And they arose and went to Ziph before Saul; but David and his men were in the wilderness of Maon, in the plain, south of Jeshimon.",
  "1Sam.23.25": "And Saul and his men went to seek him; and it was reported to David, and he went down to the rock and dwelt in the wilderness of Maon. And Saul heard of it, and pursued David in the wilderness of Maon.",
  "1Sam.23.26": "And Saul went on this side of the mountain, and David and his men on the other side of the mountain; and David fled in haste to escape Saul, while Saul and his men sought to surround David and his men, to take them.",
  "1Sam.23.27": "And a messenger came to Saul, saying: Hasten and come, for the Philistines have fallen upon the land.",
  "1Sam.23.28": "And Saul ceased pursuing David, and went to meet the Philistines. Therefore that place was called Sela-hammahlekoth.",
  "Job.41.25": "He looks upon everything that is high; he is king over all the proud beasts.",
  "Ps.13.5": "But as for me, I have trusted in thy goodness; my heart has rejoiced in thy salvation.",
  "2Cor.13.11": "For the rest, brethren, rejoice; be perfected; be comforted; be of one mind; live in peace: and the God of love and peace shall be with you.",
  "2Cor.13.12": "Greet one another with a holy kiss.",
  "2Cor.13.13": "All the saints greet you. The grace of the Lord Jesus Christ, and the love of God, and the communion of the Holy Spirit, be with you all.",
});

function range(startVerse: number, endVerse: number) {
  return Object.freeze({ startVerse, endVerse });
}

function numbers(verses: readonly VerseText[]): number[] {
  return verses.map((verse) => verse.verseNumber).sort((a, b) => a - b);
}

function isContiguous(values: readonly number[]): boolean {
  return values.length > 0 && values.every((value, index) =>
    Number.isSafeInteger(value) && value > 0 &&
    (index === 0 || value === values[index - 1]! + 1));
}

function consecutiveRange(values: readonly number[]): boolean {
  return values.length > 0 && values.every((value, index) =>
    Number.isSafeInteger(value) && (index === 0 || value === values[index - 1]! + 1));
}

function locationKey(bookCode: string, chapter: number): string {
  return `${bookCode}.${chapter}`;
}

function verseKey(bookCode: string, chapter: number, verse: number): string {
  return `${bookCode}.${chapter}.${verse}`;
}

function chapterDelta(chapter: ChapterInput): number {
  return chapter.jndVerses.length - chapter.kjvVerses.length;
}

function buildBoundaryPairs(chapters: readonly ChapterInput[]): ChapterPair[] {
  const ordered = [...chapters].sort((a, b) =>
    a.bookNumber - b.bookNumber || a.chapterNumber - b.chapterNumber);
  const result: ChapterPair[] = [];
  for (let index = 1; index < ordered.length; index++) {
    const previous = ordered[index - 1]!;
    const current = ordered[index]!;
    if (previous.bookCode !== current.bookCode ||
        previous.chapterNumber + 1 !== current.chapterNumber) continue;
    const previousDelta = chapterDelta(previous);
    const currentDelta = chapterDelta(current);
    if (previousDelta === 0 || currentDelta === 0 ||
        Math.sign(previousDelta) === Math.sign(currentDelta)) continue;
    const balances = previousDelta + currentDelta === 0;
    result.push(Object.freeze({
      bookCode: previous.bookCode,
      chapters: Object.freeze([previous.chapterNumber, current.chapterNumber]) as readonly [number, number],
      kind: balances ? "POSSIBLE_SPLIT_OR_MERGE" : "CROSS_CHAPTER_REVIEW_REQUIRED",
      kjvVerseCount: previous.kjvVerses.length + current.kjvVerses.length,
      jndVerseCount: previous.jndVerses.length + current.jndVerses.length,
      countDeltaPair: Object.freeze([previousDelta, currentDelta]) as readonly [number, number],
    }));
  }
  return result;
}

function classifyChapter(
  bookCode: string,
  chapterNumber: number,
  kjvNumbers: readonly number[],
  jndNumbers: readonly number[],
  emptyJndCoordinates: readonly number[],
  boundaryPairs: readonly ChapterPair[],
): ChapterClassification {
  if (!isContiguous(kjvNumbers) || !isContiguous(jndNumbers)) return "INTERNAL_COORDINATE_GAP";
  if (kjvNumbers.length === jndNumbers.length &&
      kjvNumbers.every((value, index) => value === jndNumbers[index]!)) {
    return emptyJndCoordinates.length ? "JND_EMPTY_TEXT_ONLY" : "EXACT_VERSE_SET";
  }

  const relatedPairs = boundaryPairs.filter((pair) =>
    pair.bookCode === bookCode && pair.chapters.includes(chapterNumber));
  if (relatedPairs.some((pair) => pair.kind === "POSSIBLE_SPLIT_OR_MERGE")) {
    return "POSSIBLE_SPLIT_OR_MERGE";
  }
  if (relatedPairs.length) return "CROSS_CHAPTER_REVIEW_REQUIRED";

  if (kjvNumbers.length === jndNumbers.length && kjvNumbers.length > 0) {
    const offset = jndNumbers[0]! - kjvNumbers[0]!;
    if (offset !== 0 && kjvNumbers.every((value, index) => jndNumbers[index] === value + offset)) {
      return "POSSIBLE_SHIFTED_NUMBERING";
    }
  }
  const kjvSet = new Set(kjvNumbers);
  const jndSet = new Set(jndNumbers);
  const onlyKjv = kjvNumbers.filter((value) => !jndSet.has(value));
  const onlyJnd = jndNumbers.filter((value) => !kjvSet.has(value));
  if (onlyKjv.length && !onlyJnd.length) return "KJV_HAS_EXTRA_COORDINATES";
  if (onlyJnd.length && !onlyKjv.length) return "JND_HAS_EXTRA_COORDINATES";
  if (onlyKjv.length && onlyJnd.length) return "POSSIBLE_SPLIT_OR_MERGE";
  if (kjvNumbers.at(-1) !== jndNumbers.at(-1)) return "DIFFERENT_TERMINAL_VERSE";
  return "UNRESOLVED";
}

function makeStepCandidate(
  chapter: ChapterAnalysis,
  step: FingerprintStepRange,
  reviewedIdentityChapters: ReadonlySet<string>,
): StepMappingCandidate {
  const sourceNumbers = Array.from(
    { length: step.endVerse - step.startVerse + 1 },
    (_, index) => step.startVerse + index,
  );
  const jndVerseMap = new Map(chapter.jndVerses.map((verse) => [verse.verseNumber, verse]));
  const emptyTargets = sourceNumbers.filter((verse) =>
    jndVerseMap.has(verse) && jndVerseMap.get(verse)!.text.length === 0);
  const allSameChapterCoordinatesExist = sourceNumbers.every((verse) => jndVerseMap.has(verse));
  const allNonEmptyCoordinatesExist = sourceNumbers.every((verse) =>
    jndVerseMap.has(verse) && jndVerseMap.get(verse)!.text.length > 0);
  const identity = Object.freeze({
    artifactId: step.artifactId,
    revisionId: step.revisionId,
    revisionNumber: step.revisionNumber,
    stepId: step.stepId,
  });
  const source = range(step.startVerse, step.endVerse);
  const evidence = [
    `Native KJV Step range: ${step.sourceRange}.`,
    `JND same-Chapter coordinates present: ${sourceNumbers.filter((verse) => jndVerseMap.has(verse)).join(", ") || "none"}.`,
  ];

  if (emptyTargets.length) {
    const visibleTargetFragments = calculateVisibleTargetFragments(source, emptyTargets);
    if (chapter.classification === "JND_EMPTY_TEXT_ONLY" &&
        allSameChapterCoordinatesExist && visibleTargetFragments.length > 0) {
      return Object.freeze({
        ...identity,
        bookCode: step.bookCode, chapterNumber: step.chapter, stepOrder: step.stepOrder,
        stepLabel: step.stepLabel, sourceRange: step.sourceRange, source,
        classification: "READY_WITH_EXCLUDED_EMPTY_TARGETS", reviewStatus: "REVIEW_ONLY",
        targetSegments: Object.freeze([]),
        targetRange: source,
        excludedTargetVerses: Object.freeze([...emptyTargets].sort((left, right) => left - right)),
        visibleTargetFragments,
        emptyTargetHandling: "EXCLUDE_EMPTY_TARGET_COORDINATES",
        evidence: Object.freeze([
          ...evidence,
          "The complete KJV/JND Verse-number sets are identical; empty JND text is the only exclusion.",
          `Excluded JND target Verse(s): ${emptyTargets.join(", ")}.`,
          `Visible JND fragments: ${visibleTargetFragments.map((target) =>
            `${target.startVerse}-${target.endVerse}`).join(", ")}.`,
        ]),
        ambiguity: null,
      });
    }
    return Object.freeze({
      ...identity,
      bookCode: step.bookCode, chapterNumber: step.chapter, stepOrder: step.stepOrder,
      stepLabel: step.stepLabel, sourceRange: step.sourceRange, source,
      classification: "EMPTY_TARGET_REJECTED", reviewStatus: "REVIEW_ONLY",
      targetSegments: Object.freeze([]),
      evidence: Object.freeze([...evidence, `Empty JND target Verse(s): ${emptyTargets.join(", ")}.`]),
      ambiguity: "Do not color any Step target containing an existing empty-text JND Verse.",
    });
  }
  const reviewedIdentity = reviewedIdentityChapters.has(
    `${chapter.bookCode}.${chapter.chapterNumber}`,
  );
  if ((chapter.classification === "EXACT_VERSE_SET" || reviewedIdentity) &&
      allNonEmptyCoordinatesExist) {
    const reviewStatus = chapter.classification === "EXACT_VERSE_SET"
      ? "DEFAULT_IDENTITY_POLICY" as const
      : "REVIEW_ONLY" as const;
    return Object.freeze({
      ...identity,
      bookCode: step.bookCode, chapterNumber: step.chapter, stepOrder: step.stepOrder,
      stepLabel: step.stepLabel, sourceRange: step.sourceRange, source,
      classification: "IDENTITY", reviewStatus,
      targetSegments: Object.freeze([Object.freeze({
        source, target: Object.freeze([source]), mappingType: "ONE_TO_ONE" as const,
      })]),
      evidence: Object.freeze([...evidence, chapter.classification === "EXACT_VERSE_SET"
        ? "The complete Chapter Verse-number sets are identical and every target text is non-empty."
        : "The reviewed identity Chapter contains this complete same-coordinate Step and every target text is non-empty."]),
      ambiguity: null,
    });
  }
  return Object.freeze({
    ...identity,
    bookCode: step.bookCode, chapterNumber: step.chapter, stepOrder: step.stepOrder,
    stepLabel: step.stepLabel, sourceRange: step.sourceRange, source,
    classification: "SEMANTIC_ALIGNMENT_REQUIRED",
    initialClassification: "SEMANTIC_ALIGNMENT_REQUIRED",
    reviewStatus: "SEMANTIC_ALIGNMENT_REQUIRED",
    targetSegments: Object.freeze([]),
    evidence: Object.freeze([
      ...evidence,
      `The Chapter is ${chapter.classification}; coordinate equality is insufficient to establish Step correspondence.`,
    ]),
    ambiguity: "Semantic alignment has not been reviewed; no target is proposed.",
  });
}

function applyReviewedDirective(
  candidate: StepMappingCandidate,
  directive: ReviewedStepDirective,
  chapters: readonly ChapterAnalysis[],
): StepMappingCandidate {
  if (candidate.classification === "EMPTY_TARGET_REJECTED" ||
      candidate.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS") return candidate;
  const sourceChapter = chapters.find((chapter) =>
    chapter.bookCode === candidate.bookCode && chapter.chapterNumber === candidate.chapterNumber);
  if (!sourceChapter) throw new Error("Missing source Chapter while applying reviewed Step alignment.");

  const sourceVerses = sourceChapter.kjvVerses.filter((verse) =>
    verse.verseNumber >= candidate.source.startVerse &&
    verse.verseNumber <= candidate.source.endVerse);
  const targetVerses = directive.segments.flatMap((segment) => {
    const targetChapter = chapters.find((chapter) =>
      chapter.bookCode === candidate.bookCode && chapter.chapterNumber === segment.targetChapter);
    if (!targetChapter) throw new Error(`Missing target Chapter ${candidate.bookCode}.${segment.targetChapter}.`);
    return targetChapter.jndVerses
      .filter((verse) => verse.verseNumber >= segment.targetStartVerse &&
        verse.verseNumber <= segment.targetEndVerse)
      .map((verse) => Object.freeze({
        chapterNumber: segment.targetChapter,
        verseNumber: verse.verseNumber,
        text: verse.text,
      }));
  }).sort((left, right) =>
    left.chapterNumber - right.chapterNumber || left.verseNumber - right.verseNumber);
  const mappedTargetsArePresent = directive.segments.every((segment) => {
    const targetChapter = chapters.find((chapter) =>
      chapter.bookCode === candidate.bookCode && chapter.chapterNumber === segment.targetChapter);
    if (!targetChapter) return false;
    for (let verse = segment.targetStartVerse; verse <= segment.targetEndVerse; verse++) {
      const target = targetChapter.jndVerses.find((item) => item.verseNumber === verse);
      if (!target || target.text.length === 0) return false;
    }
    return true;
  });
  const evidence = [
    ...candidate.evidence,
    `Textual review unit: ${directive.alignmentUnit}.`,
    `Reviewed correspondence: ${directive.segments.map((segment) =>
      `${candidate.bookCode}.${candidate.chapterNumber}:${segment.sourceStartVerse}-${segment.sourceEndVerse} → ${
        candidate.bookCode}.${segment.targetChapter}:${segment.targetStartVerse}-${segment.targetEndVerse}`
    ).join("; ") || "no complete verse mapping"}.`,
    directive.rationale,
  ];

  const literalEnglishGloss = directive.segments.flatMap((segment) => {
    const sourceCount = segment.sourceEndVerse - segment.sourceStartVerse + 1;
    const targetCount = segment.targetEndVerse - segment.targetStartVerse + 1;
    return sourceVerses
      .filter((verse) => verse.verseNumber >= segment.sourceStartVerse &&
        verse.verseNumber <= segment.sourceEndVerse)
      .map((verse, index) => {
        const targetVerse = sourceCount === targetCount
          ? segment.targetStartVerse + index
          : segment.targetStartVerse;
        return Object.freeze({
          sourceReference: `${candidate.bookCode}.${candidate.chapterNumber}:${verse.verseNumber}`,
          targetReference: `${candidate.bookCode}.${segment.targetChapter}:${targetVerse}`,
          text: verse.text,
          status: "NON_AUTHORITATIVE_REVIEW_AID" as const,
        });
      });
  });
  const textualEvidence = Object.freeze({
    alignmentUnit: directive.alignmentUnit,
    rationale: directive.rationale,
    supportingNote: directive.supportingNote,
    literalEnglishGloss: Object.freeze(literalEnglishGloss),
    sourceVerses: Object.freeze(sourceVerses),
    targetVerses: Object.freeze(targetVerses),
  });
  const discoveredCorrespondence = Object.freeze(directive.segments.map((segment) => Object.freeze({
    source: range(segment.sourceStartVerse, segment.sourceEndVerse),
    targetChapter: segment.targetChapter,
    target: range(segment.targetStartVerse, segment.targetEndVerse),
    mappingType: segment.mappingType,
  })));

  if (!mappedTargetsArePresent && directive.segments.length) {
    const emptyTargets = directive.segments.flatMap((segment) => {
      const targetChapter = chapters.find((chapter) =>
        chapter.bookCode === candidate.bookCode && chapter.chapterNumber === segment.targetChapter);
      return targetChapter?.jndVerses
        .filter((verse) => verse.verseNumber >= segment.targetStartVerse &&
          verse.verseNumber <= segment.targetEndVerse && verse.text.length === 0)
        .map((verse) => `${candidate.bookCode}.${segment.targetChapter}:${verse.verseNumber}`) ?? [];
    });
    if (emptyTargets.length) {
      return Object.freeze({
        ...candidate,
        classification: "EMPTY_TARGET_REJECTED",
        reviewStatus: "REVIEW_ONLY",
        targetSegments: Object.freeze([]),
        discoveredCorrespondence,
        textualEvidence,
        evidence: Object.freeze([...evidence, `Mapped target contains empty JND Verse(s): ${emptyTargets.join(", ")}.`]),
        ambiguity: "Empty-text JND targets are rejected and remain uncolored.",
      });
    }
    return Object.freeze({
      ...candidate,
      classification: "UNRESOLVED",
      reviewStatus: "REVIEW_ONLY",
      targetSegments: Object.freeze([]),
      discoveredCorrespondence,
      textualEvidence,
      evidence: Object.freeze([...evidence, "One or more reviewed JND target coordinates are absent."]),
      ambiguity: "The discovered correspondence does not resolve to complete existing JND Verse records.",
    });
  }

  if (directive.disposition === "CROSS_CHAPTER_REJECTED") {
    return Object.freeze({
      ...candidate,
      classification: "CROSS_CHAPTER_REJECTED",
      reviewStatus: "REVIEW_ONLY",
      targetSegments: Object.freeze([]),
      discoveredCorrespondence,
      textualEvidence,
      evidence: Object.freeze([...evidence, "Cross-Chapter correspondence is retained as review evidence only; projection is forbidden."]),
      ambiguity: "The textual counterpart is outside the source canonical Chapter, so no projection is permitted.",
    });
  }

  if (directive.disposition === "UNRESOLVED") {
    return Object.freeze({
      ...candidate,
      classification: "UNRESOLVED",
      reviewStatus: "REVIEW_ONLY",
      targetSegments: Object.freeze([]),
      discoveredCorrespondence,
      textualEvidence,
      evidence: Object.freeze([...evidence, "Partial textual correspondence is insufficient to map the complete Step."]),
      ambiguity: directive.rationale,
    });
  }

  if (directive.segments.some((segment) => segment.targetChapter !== candidate.chapterNumber)) {
    throw new Error(`An explicit projection crosses a Chapter boundary: ${candidate.bookCode}.${candidate.chapterNumber}.${candidate.stepLabel}.`);
  }
  const targetSegments = directive.segments.map((segment): MappingSegment => Object.freeze({
    source: range(segment.sourceStartVerse, segment.sourceEndVerse),
    target: Object.freeze([range(segment.targetStartVerse, segment.targetEndVerse)]),
    mappingType: segment.mappingType,
  }));
  const mappingClassification = targetSegments.some((segment) => segment.mappingType === "ONE_TO_MANY")
    ? "EXPLICIT_ONE_TO_MANY"
    : targetSegments.some((segment) => segment.mappingType === "MANY_TO_ONE")
      ? "EXPLICIT_MANY_TO_ONE"
      : "EXPLICIT_ONE_TO_ONE";
  return Object.freeze({
    ...candidate,
    classification: mappingClassification,
    reviewStatus: "REVIEW_ONLY",
    targetSegments: Object.freeze(targetSegments),
    discoveredCorrespondence,
    textualEvidence,
    evidence: Object.freeze([...evidence, "Mapping is textually supported and remains an inactive review-only candidate."]),
    ambiguity: "Proposed mapping requires human review; it is not an approval or active projection.",
  });
}

export function analyzeProjection(
  inputs: readonly ChapterInput[],
  steps: readonly FingerprintStepRange[],
  emptyCoordinates: readonly EmptyCoordinate[],
  reviewedDirectives: readonly ReviewedStepDirective[] = [],
  reviewedIdentityChapters: ReadonlySet<string> = new Set(),
): ProjectionAnalysis {
  const expected = CANONICAL_BOOKS.flatMap((book) =>
    Array.from({ length: book.chapterCount }, (_, index) =>
      `${book.bookNumber}:${book.osisId}.${index + 1}`));
  const actual = inputs.map((chapter) =>
    `${chapter.bookNumber}:${chapter.bookCode}.${chapter.chapterNumber}`).sort();
  if (inputs.length !== 1189 || actual.length !== expected.length ||
      expected.some((coordinate) => !actual.includes(coordinate)) ||
      new Set(actual).size !== actual.length) {
    throw new Error("Scripture analysis requires exactly one record for all 66 canonical Books and 1,189 Chapters.");
  }
  const stepByChapter = new Map<string, FingerprintStepRange[]>();
  for (const step of steps) {
    const key = locationKey(step.bookCode, step.chapter);
    const current = stepByChapter.get(key) ?? [];
    current.push(step);
    stepByChapter.set(key, current);
  }
  const emptyByChapter = new Map<string, number[]>();
  for (const coordinate of emptyCoordinates) {
    const key = locationKey(coordinate.bookCode, coordinate.chapterNumber);
    const current = emptyByChapter.get(key) ?? [];
    current.push(coordinate.verseNumber);
    emptyByChapter.set(key, current);
  }
  const boundaryPairs = buildBoundaryPairs(inputs);
  const chapterAnalyses = inputs.map((chapter): ChapterAnalysis => {
    const kjvVerseNumbers = numbers(chapter.kjvVerses);
    const jndVerseNumbers = numbers(chapter.jndVerses);
    const kjvSet = new Set(kjvVerseNumbers);
    const jndSet = new Set(jndVerseNumbers);
    const emptyJndCoordinates = [...(emptyByChapter.get(locationKey(chapter.bookCode, chapter.chapterNumber)) ?? [])]
      .sort((a, b) => a - b);
    const chapterSteps = [...(stepByChapter.get(locationKey(chapter.bookCode, chapter.chapterNumber)) ?? [])]
      .sort((a, b) => a.stepOrder - b.stepOrder);
    const differingCoordinates = new Set([
      ...kjvVerseNumbers.filter((verse) => !jndSet.has(verse)),
      ...jndVerseNumbers.filter((verse) => !kjvSet.has(verse)),
    ]);
    const stepIntersections = chapterSteps.map((step): StepIntersection => {
      const stepNumbers = Array.from(
        { length: step.endVerse - step.startVerse + 1 },
        (_, index) => step.startVerse + index,
      );
      const differing = stepNumbers.filter((verse) => differingCoordinates.has(verse));
      const empty = stepNumbers.filter((verse) => emptyJndCoordinates.includes(verse));
      return Object.freeze({
        stepOrder: step.stepOrder, stepLabel: step.stepLabel, sourceRange: step.sourceRange,
        startVerse: step.startVerse, endVerse: step.endVerse,
        differingCoordinates: Object.freeze(differing),
        emptyJndCoordinates: Object.freeze(empty),
        boundaryTouched: differing.some((verse) => verse === step.startVerse || verse === step.endVerse),
      });
    });
    const classification = classifyChapter(
      chapter.bookCode, chapter.chapterNumber, kjvVerseNumbers, jndVerseNumbers,
      emptyJndCoordinates, boundaryPairs,
    );
    const emptyCoordinatesActuallyPresent = emptyJndCoordinates.filter((verse) => jndSet.has(verse));
    const fingerprintCoverage = differingCoordinates.size === 0
      ? (chapterSteps.length ? "NO_STEPS" : "NO_STEPS")
      : chapterSteps.length === 0
        ? "NO_STEPS"
        : stepIntersections.some((step) => step.differingCoordinates.length > 0)
          ? "DIFFERENCE_TOUCHES_STEP"
          : "DIFFERENCE_OUTSIDE_STEPS";
    return Object.freeze({
      ...chapter,
      kjvVerseNumbers: Object.freeze(kjvVerseNumbers),
      jndVerseNumbers: Object.freeze(jndVerseNumbers),
      coordinatesOnlyInKjv: Object.freeze(kjvVerseNumbers.filter((verse) => !jndSet.has(verse))),
      coordinatesOnlyInJnd: Object.freeze(jndVerseNumbers.filter((verse) => !kjvSet.has(verse))),
      emptyJndCoordinates: Object.freeze(emptyCoordinatesActuallyPresent),
      classification,
      reviewRequired: classification !== "EXACT_VERSE_SET" || emptyCoordinatesActuallyPresent.length > 0,
      fingerprintSteps: Object.freeze(chapterSteps),
      stepIntersections: Object.freeze(stepIntersections),
      fingerprintCoverage,
    });
  }).sort((a, b) => a.bookNumber - b.bookNumber || a.chapterNumber - b.chapterNumber);

  const directiveByKey = new Map(reviewedDirectives.map((directive) => [
    `${directive.bookCode}.${directive.chapterNumber}.S${String(directive.stepOrder).padStart(2, "0")}`,
    directive,
  ]));
  const chapterCandidateList = chapterAnalyses.flatMap((chapter) =>
    chapter.fingerprintSteps.map((step) =>
      makeStepCandidate(chapter, step, reviewedIdentityChapters)));
  const stepCandidates = chapterCandidateList.map((candidate) => {
    const directive = directiveByKey.get(
      `${candidate.bookCode}.${candidate.chapterNumber}.S${String(candidate.stepOrder).padStart(2, "0")}`,
    );
    return directive ? applyReviewedDirective(candidate, directive, chapterAnalyses) : candidate;
  });
  if (directiveByKey.size !== stepCandidates.filter((candidate) =>
    directiveByKey.has(`${candidate.bookCode}.${candidate.chapterNumber}.S${String(candidate.stepOrder).padStart(2, "0")}`)).length) {
    throw new Error("A reviewed alignment directive does not match an actual Fingerprint Step.");
  }
  const alignmentUnits = ALIGNMENT_UNITS.map((unit): AlignmentUnitReviewPacket => {
    const unitChapters = chapterAnalyses.filter((chapter) =>
      chapter.bookCode === unit.bookCode && unit.chapters.includes(chapter.chapterNumber));
    if (unitChapters.length !== unit.chapters.length) {
      throw new Error(`Missing Chapter in reviewed alignment unit ${unit.id}.`);
    }
    return Object.freeze({
      id: unit.id,
      bookCode: unit.bookCode,
      chapters: unit.chapters,
      kjvVerses: Object.freeze(unitChapters.flatMap((chapter) => chapter.kjvVerses.map((verse) =>
        Object.freeze({ chapterNumber: chapter.chapterNumber, ...verse })))),
      jndVerses: Object.freeze(unitChapters.flatMap((chapter) => chapter.jndVerses.map((verse) =>
        Object.freeze({ chapterNumber: chapter.chapterNumber, ...verse })))),
      kjvConcatenatedText: unitChapters.flatMap((chapter) => chapter.kjvVerses.map((verse) =>
        `[${chapter.chapterNumber}:${verse.verseNumber}] ${verse.text}`)).join("\n"),
      jndConcatenatedText: unitChapters.flatMap((chapter) => chapter.jndVerses.map((verse) =>
        `[${chapter.chapterNumber}:${verse.verseNumber}] ${verse.text}`)).join("\n"),
      stepAlignments: Object.freeze(stepCandidates.filter((candidate) =>
        candidate.bookCode === unit.bookCode && unit.chapters.includes(candidate.chapterNumber))),
    });
  });
  const differs = chapterAnalyses.filter((chapter) =>
    chapter.classification !== "EXACT_VERSE_SET" && chapter.classification !== "JND_EMPTY_TEXT_ONLY");
  return Object.freeze({
    chapters: Object.freeze(chapterAnalyses),
    stepCandidates: Object.freeze(stepCandidates),
    boundaryPairs: Object.freeze(boundaryPairs),
    splitMergeCandidates: Object.freeze(boundaryPairs.filter((pair) => pair.kind === "POSSIBLE_SPLIT_OR_MERGE")),
    crossChapterCases: Object.freeze(boundaryPairs.filter((pair) => pair.kind === "CROSS_CHAPTER_REVIEW_REQUIRED")),
    exactVerseSetChapters: Object.freeze(chapterAnalyses
      .filter((chapter) => chapter.classification === "EXACT_VERSE_SET")
      .map((chapter) => locationKey(chapter.bookCode, chapter.chapterNumber))),
    structurallyDifferentChapters: Object.freeze(differs
      .map((chapter) => locationKey(chapter.bookCode, chapter.chapterNumber))),
    differingChaptersTouchingFingerprintSteps: Object.freeze(differs
      .filter((chapter) => chapter.fingerprintCoverage === "DIFFERENCE_TOUCHES_STEP")
      .map((chapter) => locationKey(chapter.bookCode, chapter.chapterNumber))),
    partialEmptyTargetSteps: Object.freeze(stepCandidates
      .filter((candidate) => candidate.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS")),
    suppressedEmptyTargetSteps: Object.freeze(stepCandidates
      .filter((candidate) => candidate.classification === "EMPTY_TARGET_REJECTED")),
    unresolvedSteps: Object.freeze(stepCandidates.filter((candidate) =>
      candidate.classification === "SEMANTIC_ALIGNMENT_REQUIRED" ||
      candidate.classification === "UNRESOLVED" ||
      candidate.classification === "AMBIGUOUS_REVIEW_REQUIRED" ||
      candidate.classification === "CROSS_CHAPTER_REJECTED" ||
      candidate.classification === "UNMATCHED")),
    explicitMappings: Object.freeze(stepCandidates.filter((candidate) =>
      candidate.classification.startsWith("EXPLICIT_"))),
    alignmentUnits: Object.freeze(alignmentUnits),
  });
}

export function prepareReviewPackets(analysis: ProjectionAnalysis): readonly ProjectionReviewPacket[] {
  const chapters = analysis.chapters.filter((chapter) =>
    chapter.classification !== "EXACT_VERSE_SET" &&
    chapter.classification !== "JND_EMPTY_TEXT_ONLY" &&
    chapter.fingerprintCoverage === "DIFFERENCE_TOUCHES_STEP");
  return Object.freeze(chapters.map((chapter) => {
    const hitSteps = chapter.stepIntersections.filter((step) => step.differingCoordinates.length > 0);
    const relevantJndVerses = chapter.jndVerses.filter((verse) =>
      hitSteps.some((step) => verse.verseNumber >= step.startVerse && verse.verseNumber <= step.endVerse));
    const gloss = relevantJndVerses.map((verse) => {
      const text = EMPTY_GLOSSES[verseKey(chapter.bookCode, chapter.chapterNumber, verse.verseNumber)];
      if (!text) throw new Error(`Missing literal gloss for ${chapter.bookCode}.${chapter.chapterNumber}.${verse.verseNumber}.`);
      return Object.freeze({
        verseNumber: verse.verseNumber, text, status: "NON_AUTHORITATIVE_REVIEW_AID" as const,
      });
    });
    const candidatePrefix = `${chapter.bookCode}.${chapter.chapterNumber}.`;
    const mappings = analysis.stepCandidates.filter((candidate) =>
      candidate.bookCode === chapter.bookCode && candidate.chapterNumber === chapter.chapterNumber);
    const ambiguities = [
      `Full KJV/JND Verse-set equality: ${chapter.kjvVerseNumbers.length === chapter.jndVerseNumbers.length &&
        chapter.kjvVerseNumbers.every((verse, index) => verse === chapter.jndVerseNumbers[index]) ? "yes" : "no"}.`,
      ...chapter.coordinatesOnlyInKjv.map((verse) => `KJV-only coordinate ${candidatePrefix}${verse}.`),
      ...chapter.coordinatesOnlyInJnd.map((verse) => `JND-only coordinate ${candidatePrefix}${verse}.`),
      ...mappings.filter((candidate) => candidate.ambiguity).map((candidate) =>
        `${candidate.stepLabel} ${candidate.sourceRange}: ${candidate.ambiguity}`),
      ...analysis.boundaryPairs.filter((pair) =>
        pair.bookCode === chapter.bookCode && pair.chapters.includes(chapter.chapterNumber))
        .map((pair) => `Adjacent boundary ${pair.bookCode}.${pair.chapters[0]}-${pair.chapters[1]} remains review-only; cross-Chapter mapping is forbidden.`),
    ];
    const evidence = [
      `Complete Verse-number sets were read from actual KJV and JND Verse records, not count metadata.`,
      `KJV Fingerprint coverage comes from ${chapter.fingerprintSteps.length} native Step record(s) in this Chapter.`,
      ...hitSteps.map((step) =>
        `${step.stepLabel} ${step.sourceRange} intersects differing coordinate(s) ${step.differingCoordinates.join(", ")}.`,
      ),
      ...gloss.map((entry) => `JND ${chapter.bookCode}.${chapter.chapterNumber}:${entry.verseNumber} has a separate non-authoritative gloss.`),
    ];
    return Object.freeze({
      coordinate: Object.freeze({
        bookNumber: chapter.bookNumber, bookCode: chapter.bookCode,
        bookName: chapter.bookName, chapterNumber: chapter.chapterNumber,
      }),
      classification: chapter.classification,
      originalKjvText: chapter.kjvVerses,
      originalJndFrenchText: chapter.jndVerses,
      literalEnglishGloss: Object.freeze(gloss),
      kjvFingerprintStepRanges: chapter.fingerprintSteps,
      proposedCoordinateMappings: Object.freeze(mappings),
      evidence: Object.freeze(evidence),
      ambiguities: Object.freeze(ambiguities),
      confidenceClassification: "LOW_REQUIRES_HUMAN_REVIEW" as const,
    });
  }));
}

export function chapterListAsBookRanges(
  chapters: readonly ChapterAnalysis[],
  classification: ChapterClassification,
): readonly string[] {
  const selected = chapters.filter((chapter) => chapter.classification === classification);
  const result: string[] = [];
  let index = 0;
  while (index < selected.length) {
    const first = selected[index]!;
    let last = first;
    while (index + 1 < selected.length &&
      selected[index + 1]!.bookCode === first.bookCode &&
      selected[index + 1]!.chapterNumber === last.chapterNumber + 1) {
      last = selected[++index]!;
    }
    result.push(first.bookCode === last.bookCode && first.chapterNumber === last.chapterNumber
      ? `${first.bookCode}.${first.chapterNumber}`
      : `${first.bookCode}.${first.chapterNumber}-${last.chapterNumber}`);
    index++;
  }
  return Object.freeze(result);
}

export function candidateGuide(analysis: ProjectionAnalysis) {
  const logicalStepLedger = buildLogicalStepLedger(analysis.stepCandidates);
  return Object.freeze({
    format: "BRMFingerprintProjectionCandidate",
    version: 2,
    sourceWorkCode: "KJV",
    targetWorkCode: "JND",
    projectionPurpose: "DISPLAY_ONLY",
    crossChapterProjection: false,
    sourceFingerprintKind: "NATIVE_KJV",
    targetFingerprintKind: "PROJECTED",
    targetProductEligible: false,
    active: false,
    reviewOnly: true,
    policy: Object.freeze({
      defaultIdentity: "SAME_CANONICAL_CHAPTER_AND_VERSE_ONLY_WHEN_COMPLETE_VERSE_SETS_ARE_IDENTICAL_AND_ALL_TARGET_TEXT_IS_NONEMPTY",
      emptyTargetHandling: "EXCLUDE_EMPTY_TARGET_COORDINATES_ONLY_WHEN_EMPTY_TEXT_IS_THE_ONLY_BLOCKER",
      unmatchedJndVerses: "LEAVE_VISIBLE_UNCOLORED",
      unmatchedKjvStep: "NO_PROJECTION",
      structurallyDifferentChapterSteps: "SEMANTIC_ALIGNMENT_REQUIRED_UNLESS_A_TEXTUALLY_REVIEWED_MAPPING_IS_LISTED",
    }),
    explicitMappings: analysis.explicitMappings,
    logicalStepLedger,
    logicalStepSummary: summarizeLogicalStepLedger(logicalStepLedger),
    partiallyDisplayedEmptyTargets: analysis.partialEmptyTargetSteps.map((candidate) => ({
      bookCode: candidate.bookCode, chapterNumber: candidate.chapterNumber,
      artifactId: candidate.artifactId, revisionId: candidate.revisionId, stepId: candidate.stepId,
      stepOrder: candidate.stepOrder,
      stepLabel: candidate.stepLabel, sourceRange: candidate.sourceRange,
      classification: candidate.classification,
      targetRange: candidate.targetRange,
      excludedTargetVerses: candidate.excludedTargetVerses,
      visibleTargetFragments: candidate.visibleTargetFragments,
      emptyTargetHandling: candidate.emptyTargetHandling,
    })),
    suppressedEmptyTargets: analysis.suppressedEmptyTargetSteps,
    rejectedCrossChapterSteps: analysis.stepCandidates.filter((candidate) =>
      candidate.classification === "CROSS_CHAPTER_REJECTED"),
    semanticAlignmentRequired: analysis.stepCandidates.filter((candidate) =>
      candidate.classification === "SEMANTIC_ALIGNMENT_REQUIRED"),
    unresolvedSteps: analysis.unresolvedSteps.filter((candidate) =>
      candidate.classification === "UNRESOLVED" ||
      candidate.classification === "AMBIGUOUS_REVIEW_REQUIRED" ||
      candidate.classification === "UNMATCHED"),
  });
}

export function buildLogicalStepLedger(
  candidates: readonly StepMappingCandidate[],
): readonly LogicalStepLedgerEntry[] {
  const identities = new Set<string>();
  const ledger = candidates.map((candidate): LogicalStepLedgerEntry => {
    const identity = JSON.stringify([
      candidate.artifactId, candidate.revisionId, candidate.stepId,
    ]);
    if (identities.has(identity)) throw new Error("Duplicate native KJV logical Step identity.");
    identities.add(identity);
    const displayDisposition: LogicalStepLedgerEntry["displayDisposition"] =
      candidate.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS"
        ? "PARTIALLY_DISPLAYED_EMPTY_TARGETS"
        : ["IDENTITY", "EXPLICIT_ONE_TO_ONE", "EXPLICIT_ONE_TO_MANY",
          "EXPLICIT_MANY_TO_ONE"].includes(candidate.classification)
          ? "FULLY_DISPLAYED"
          : candidate.classification === "CROSS_CHAPTER_REJECTED"
            ? "SUPPRESSED_CROSS_CHAPTER"
            : candidate.classification === "SEMANTIC_ALIGNMENT_REQUIRED"
              ? "SUPPRESSED_SEMANTIC_ALIGNMENT_REQUIRED"
              : candidate.classification === "EMPTY_TARGET_REJECTED"
                ? "SUPPRESSED_EMPTY_ONLY"
                : "SUPPRESSED_UNRESOLVED";
    const fragments = candidate.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS"
      ? candidate.visibleTargetFragments ?? []
      : candidate.targetSegments.flatMap((segment) => segment.target);
    const sortedFragments = [...fragments].sort((left, right) =>
      left.startVerse - right.startVerse || left.endVerse - right.endVerse);
    const visibleTargetFragments: { startVerse: number; endVerse: number }[] = [];
    for (const fragment of sortedFragments) {
      const previous = visibleTargetFragments.at(-1);
      if (previous && fragment.startVerse <= previous.endVerse + 1) {
        visibleTargetFragments[visibleTargetFragments.length - 1] = Object.freeze({
          startVerse: previous.startVerse,
          endVerse: Math.max(previous.endVerse, fragment.endVerse),
        });
      } else {
        visibleTargetFragments.push(Object.freeze({ ...fragment }));
      }
    }
    const targetRange = candidate.targetRange ?? (visibleTargetFragments.length
      ? Object.freeze({
        startVerse: Math.min(...visibleTargetFragments.map((fragment) => fragment.startVerse)),
        endVerse: Math.max(...visibleTargetFragments.map((fragment) => fragment.endVerse)),
      })
      : null);
    return Object.freeze({
      logicalStepIdentity: Object.freeze({
        workCode: "KJV",
        artifactId: candidate.artifactId,
        revisionId: candidate.revisionId,
        stepId: candidate.stepId,
      }),
      stepOrder: candidate.stepOrder,
      stepLabel: candidate.stepLabel,
      sourceRange: candidate.sourceRange,
      targetWorkCode: "JND",
      targetRange,
      visibleTargetFragments: Object.freeze(visibleTargetFragments),
      excludedTargetVerses: Object.freeze([...(candidate.excludedTargetVerses ?? [])]),
      logicalDisplayMarkerVerse: displayDisposition === "FULLY_DISPLAYED" ||
        displayDisposition === "PARTIALLY_DISPLAYED_EMPTY_TARGETS"
        ? visibleTargetFragments[0]?.startVerse ?? null
        : null,
      markerPositionChanged: displayDisposition === "PARTIALLY_DISPLAYED_EMPTY_TARGETS" &&
        candidate.excludedTargetVerses?.includes(candidate.source.startVerse) === true,
      multipleVisualFragments: displayDisposition === "PARTIALLY_DISPLAYED_EMPTY_TARGETS" &&
        visibleTargetFragments.length > 1,
      displayDisposition,
    });
  });
  return Object.freeze(ledger);
}

export function summarizeLogicalStepLedger(ledger: readonly LogicalStepLedgerEntry[]) {
  const count = (disposition: LogicalStepLedgerEntry["displayDisposition"]) =>
    ledger.filter((entry) => entry.displayDisposition === disposition).length;
  return Object.freeze({
    nativeStepCount: ledger.length,
    fullyDisplayed: count("FULLY_DISPLAYED"),
    partiallyDisplayed: count("PARTIALLY_DISPLAYED_EMPTY_TARGETS"),
    suppressedCrossChapter: count("SUPPRESSED_CROSS_CHAPTER"),
    suppressedSemanticAlignmentRequired: count("SUPPRESSED_SEMANTIC_ALIGNMENT_REQUIRED"),
    suppressedUnresolved: count("SUPPRESSED_UNRESOLVED"),
    suppressedEmptyOnly: count("SUPPRESSED_EMPTY_ONLY"),
    logicalDisplayEligible: count("FULLY_DISPLAYED") + count("PARTIALLY_DISPLAYED_EMPTY_TARGETS"),
    excludedEmptyTargetCoordinateCount: new Set(ledger.flatMap((entry) =>
      entry.excludedTargetVerses.map((verse) =>
        `${entry.logicalStepIdentity.artifactId}:${entry.logicalStepIdentity.revisionId}:` +
        `${entry.logicalStepIdentity.stepId}:${verse}`))).size,
    multipleVisualFragmentSteps: ledger.filter((entry) => entry.multipleVisualFragments).length,
    markerPositionChanges: ledger.filter((entry) => entry.markerPositionChanged).length,
  });
}

export function serializeDeterministically(value: unknown): Uint8Array {
  return new TextEncoder().encode(`${JSON.stringify(value, null, 2)}\n`);
}

export function literalGlossFor(
  bookCode: string,
  chapter: number,
  verse: number,
): string | undefined {
  return EMPTY_GLOSSES[verseKey(bookCode, chapter, verse)];
}

export function compactVerseNumbers(values: readonly number[]): string {
  if (!values.length) return "—";
  const chunks: string[] = [];
  let start = values[0]!;
  let previous = start;
  for (const value of values.slice(1)) {
    if (value !== previous + 1) {
      chunks.push(start === previous ? `${start}` : `${start}-${previous}`);
      start = value;
    }
    previous = value;
  }
  chunks.push(start === previous ? `${start}` : `${start}-${previous}`);
  return chunks.join(", ");
}

export function isCompleteCanonicalCoverage(chapters: readonly ChapterInput[]): boolean {
  if (chapters.length !== 1189) return false;
  const coordinates = new Set(chapters.map((chapter) =>
    `${chapter.bookNumber}:${chapter.bookCode}.${chapter.chapterNumber}`));
  return CANONICAL_BOOKS.length === 66 &&
    CANONICAL_BOOKS.every((book) => Array.from({ length: book.chapterCount }, (_, index) =>
      coordinates.has(`${book.bookNumber}:${book.osisId}.${index + 1}`)).every(Boolean));
}

