import { describe, expect, it } from "vitest";
import { CANONICAL_BOOKS } from "../../../src/core/scripture/standardBookStructure.js";
import {
  analyzeProjection,
  candidateGuide,
  createMappingSegment,
  isCompleteCanonicalCoverage,
  serializeDeterministically,
  type ChapterInput,
  type FingerprintStepRange,
} from "../../../scripts/fingerprint-projection/kjvToJndAnalysis.js";
import {
  classifyEmptyVerseStepIntersection,
} from "../../../scripts/fingerprint-projection/kjvToJndExceptionalReview.js";

function canonicalChapters(): ChapterInput[] {
  return CANONICAL_BOOKS.flatMap((book) =>
    Array.from({ length: book.chapterCount }, (_, index) => {
      const chapterNumber = index + 1;
      const verse = Object.freeze({ verseNumber: 1, text: "same" });
      return Object.freeze({
        bookNumber: book.bookNumber,
        bookCode: book.osisId,
        bookName: book.title,
        chapterNumber,
        kjvVerses: Object.freeze([verse]),
        jndVerses: Object.freeze([verse]),
      });
    }));
}

function replaceChapter(
  chapters: ChapterInput[],
  bookCode: string,
  chapterNumber: number,
  kjvVerses: readonly { verseNumber: number; text: string }[],
  jndVerses: readonly { verseNumber: number; text: string }[],
): void {
  const index = chapters.findIndex((chapter) =>
    chapter.bookCode === bookCode && chapter.chapterNumber === chapterNumber);
  const current = chapters[index];
  if (!current) throw new Error("Missing synthetic Chapter.");
  chapters[index] = {
    ...current,
    kjvVerses: Object.freeze(kjvVerses.map((verse) => Object.freeze({ ...verse }))),
    jndVerses: Object.freeze(jndVerses.map((verse) => Object.freeze({ ...verse }))),
  };
}

function verses(count: number, prefix: string) {
  return Array.from({ length: count }, (_, index) => ({
    verseNumber: index + 1,
    text: `${prefix}${index + 1}`,
  }));
}

function step(
  bookCode: string,
  chapter: number,
  stepOrder: number,
  startVerse: number,
  endVerse: number,
): FingerprintStepRange {
  return {
    bookCode, chapter, artifactId: `artifact-${bookCode}-${chapter}`,
    revisionId: `revision-${bookCode}-${chapter}`, revisionNumber: 1,
    stepId: `step-${bookCode}-${chapter}-${stepOrder}`,
    stepOrder, stepLabel: `S${stepOrder}`,
    sourceRange: `${bookCode} ${chapter}:${startVerse}-${endVerse}`,
    sourceSummary: `Synthetic Step ${stepOrder}`,
    startVerse, endVerse,
  };
}

describe("KJV-to-JND projection feasibility analysis", () => {
  it("requires complete canonical coverage of all 66 Books and 1,189 Chapters", () => {
    const chapters = canonicalChapters();
    expect(isCompleteCanonicalCoverage(chapters)).toBe(true);
    expect(isCompleteCanonicalCoverage(chapters.slice(1))).toBe(false);
    expect(() => analyzeProjection(chapters.slice(1), [], [])).toThrow(/66 canonical Books/);
  });

  it("compares actual Verse-number sets rather than equal verse counts", () => {
    const chapters = canonicalChapters();
    replaceChapter(chapters, "Gen", 1, verses(3, "K"), [
      { verseNumber: 1, text: "J1" },
      { verseNumber: 2, text: "J2" },
      { verseNumber: 4, text: "J4" },
    ]);
    const result = analyzeProjection(chapters, [], []);
    const genesis = result.chapters.find((chapter) => chapter.bookCode === "Gen" && chapter.chapterNumber === 1)!;
    expect(genesis.kjvVerseNumbers).toEqual([1, 2, 3]);
    expect(genesis.jndVerseNumbers).toEqual([1, 2, 4]);
    expect(genesis.coordinatesOnlyInKjv).toEqual([3]);
    expect(genesis.coordinatesOnlyInJnd).toEqual([4]);
  });

  it("classifies internal gaps and constant shifted numbering separately", () => {
    const gapChapters = canonicalChapters();
    replaceChapter(gapChapters, "Gen", 1, [
      { verseNumber: 1, text: "K1" }, { verseNumber: 3, text: "K3" },
    ], [
      { verseNumber: 1, text: "J1" }, { verseNumber: 3, text: "J3" },
    ]);
    expect(analyzeProjection(gapChapters, [], []).chapters[0]?.classification)
      .toBe("INTERNAL_COORDINATE_GAP");

    const shiftedChapters = canonicalChapters();
    replaceChapter(shiftedChapters, "Gen", 1, [
      { verseNumber: 1, text: "K1" }, { verseNumber: 2, text: "K2" },
    ], [
      { verseNumber: 2, text: "J2" }, { verseNumber: 3, text: "J3" },
    ]);
    expect(analyzeProjection(shiftedChapters, [], []).chapters[0]?.classification)
      .toBe("POSSIBLE_SHIFTED_NUMBERING");
  });

  it("keeps an existing empty-text target distinct from a missing coordinate", () => {
    const chapters = canonicalChapters();
    replaceChapter(chapters, "Gen", 1, verses(2, "K"), [
      { verseNumber: 1, text: "J1" },
      { verseNumber: 2, text: "" },
    ]);
    const result = analyzeProjection(chapters, [
      step("Gen", 1, 1, 1, 2),
    ], [{ bookNumber: 1, bookCode: "Gen", chapterNumber: 1, verseNumber: 2 }]);
    const chapter = result.chapters.find((entry) => entry.bookCode === "Gen" && entry.chapterNumber === 1)!;
    expect(chapter.coordinatesOnlyInKjv).toEqual([]);
    expect(chapter.coordinatesOnlyInJnd).toEqual([]);
    expect(chapter.emptyJndCoordinates).toEqual([2]);
    expect(result.stepCandidates[0]).toMatchObject({
      classification: "READY_WITH_EXCLUDED_EMPTY_TARGETS",
      targetRange: { startVerse: 1, endVerse: 2 },
      excludedTargetVerses: [2],
      visibleTargetFragments: [{ startVerse: 1, endVerse: 1 }],
    });
  });

  it("uses identity only for equal complete sets with non-empty target text", () => {
    const chapters = canonicalChapters();
    replaceChapter(chapters, "Gen", 1, verses(3, "K"), verses(3, "J"));
    const result = analyzeProjection(chapters, [step("Gen", 1, 1, 1, 3)], []);
    expect(result.stepCandidates[0]?.classification).toBe("IDENTITY");
    expect(result.stepCandidates[0]?.reviewStatus).toBe("DEFAULT_IDENTITY_POLICY");
  });

  it("requires semantic review when coordinates exist in a structurally different Chapter", () => {
    const chapters = canonicalChapters();
    replaceChapter(chapters, "Gen", 1, verses(3, "K"), verses(4, "J"));
    const result = analyzeProjection(chapters, [step("Gen", 1, 1, 1, 2)], []);
    expect(result.stepCandidates[0]?.classification).toBe("SEMANTIC_ALIGNMENT_REQUIRED");
    expect(result.stepCandidates[0]?.initialClassification).toBe("SEMANTIC_ALIGNMENT_REQUIRED");
    expect(result.stepCandidates[0]?.targetSegments).toEqual([]);
    expect(result.explicitMappings).toHaveLength(0);
  });

  it("represents one-to-many and many-to-one segments without inferring cross-Chapter mappings", () => {
    expect(createMappingSegment(1, 1, 1, 2).mappingType).toBe("ONE_TO_MANY");
    expect(createMappingSegment(1, 2, 1, 1).mappingType).toBe("MANY_TO_ONE");
    expect(() => createMappingSegment(1, 2, 1, 3)).toThrow(/segment-level mappings/);
  });

  it("identifies adjacent split/merge candidates without inferring a cross-Chapter mapping", () => {
    const chapters = canonicalChapters();
    replaceChapter(chapters, "Gen", 1, verses(3, "K"), verses(2, "J"));
    replaceChapter(chapters, "Gen", 2, verses(2, "K"), verses(3, "J"));
    const result = analyzeProjection(chapters, [step("Gen", 1, 1, 3, 3)], []);
    expect(result.splitMergeCandidates).toHaveLength(1);
    expect(result.splitMergeCandidates[0]?.countDeltaPair).toEqual([-1, 1]);
    expect(result.stepCandidates[0]?.classification).toBe("SEMANTIC_ALIGNMENT_REQUIRED");
    expect(candidateGuide(result).crossChapterProjection).toBe(false);
  });

  it("requires semantic review for a missing same-Chapter target without inventing a correspondence", () => {
    const chapters = canonicalChapters();
    replaceChapter(chapters, "Gen", 1, verses(3, "K"), verses(2, "J"));
    const result = analyzeProjection(chapters, [step("Gen", 1, 1, 3, 3)], []);
    expect(result.stepCandidates[0]?.classification).toBe("SEMANTIC_ALIGNMENT_REQUIRED");
  });

  it("records Fingerprint Step intersections, boundary hits, and stable output bytes", () => {
    const chapters = canonicalChapters();
    replaceChapter(chapters, "Gen", 1, verses(3, "K"), verses(2, "J"));
    const input = {
      chapters,
      steps: [step("Gen", 1, 1, 2, 3)],
      empty: [],
    };
    const first = analyzeProjection(input.chapters, input.steps, input.empty);
    const second = analyzeProjection(input.chapters, input.steps, input.empty);
    const chapter = first.chapters.find((entry) => entry.bookCode === "Gen" && entry.chapterNumber === 1)!;
    expect(chapter.fingerprintCoverage).toBe("DIFFERENCE_TOUCHES_STEP");
    expect(chapter.stepIntersections[0]?.differingCoordinates).toEqual([3]);
    expect(chapter.stepIntersections[0]?.boundaryTouched).toBe(true);
    expect(serializeDeterministically(first)).toEqual(serializeDeterministically(second));
  }, 30_000);

  it("preserves all supplied EMPTY_VERSE records as distinct coordinates", () => {
    const chapters = canonicalChapters();
    const emptyCoordinates = [
      [20, "Prov", 31, 10], [23, "Isa", 14, 9], [40, "Matt", 23, 14],
      [44, "Acts", 8, 37], [44, "Acts", 8, 38], [44, "Acts", 15, 34],
      [44, "Acts", 15, 35], [45, "Rom", 8, 34], [45, "Rom", 8, 35],
    ] as const;
    for (const [bookNumber, bookCode, chapterNumber, verseNumber] of emptyCoordinates) {
      const chapter = chapters.find((item) =>
        item.bookNumber === bookNumber && item.chapterNumber === chapterNumber)!;
      const actualVerses = Array.from({ length: verseNumber }, (_, index) => ({
        verseNumber: index + 1,
        text: index + 1 === verseNumber ? "" : `J${index + 1}`,
      }));
      replaceChapter(chapters, bookCode, chapterNumber,
        actualVerses.map((verse) => ({ ...verse, text: `K${verse.verseNumber}` })),
        actualVerses);
      expect(chapter).toBeDefined();
    }
    const result = analyzeProjection(chapters, [], emptyCoordinates.map(
      ([bookNumber, bookCode, chapterNumber, verseNumber]) => ({
        bookNumber, bookCode, chapterNumber, verseNumber,
      }),
    ));
    expect(result.chapters.reduce((sum, chapter) => sum + chapter.emptyJndCoordinates.length, 0)).toBe(9);
    expect(result.chapters.filter((chapter) => chapter.classification === "JND_EMPTY_TEXT_ONLY")).toHaveLength(6);
  });

  it.each([
    ["outside", 9, [{ startVerse: 1, endVerse: 4 }], "OUTSIDE_ALL_STEPS"],
    ["start", 2, [{ startVerse: 2, endVerse: 4 }], "AT_STEP_START"],
    ["inside", 3, [{ startVerse: 2, endVerse: 4 }], "INSIDE_STEP"],
    ["end", 4, [{ startVerse: 2, endVerse: 4 }], "AT_STEP_END"],
    ["single-Verse Step", 3, [{ startVerse: 3, endVerse: 3 }], "SINGLE_VERSE_STEP"],
    ["multiple-Step conflict", 3, [
      { startVerse: 1, endVerse: 3 },
      { startVerse: 3, endVerse: 5 },
    ], "MULTIPLE_STEP_CONFLICT"],
  ])("classifies an empty Verse at a Step %s", (_name, verseNumber, steps, expected) => {
    expect(classifyEmptyVerseStepIntersection(
      verseNumber as number,
      steps as readonly { readonly startVerse: number; readonly endVerse: number }[],
    )).toBe(expected);
  });
});
