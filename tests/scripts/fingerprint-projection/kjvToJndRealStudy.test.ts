import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { runKjvToJndFeasibilityStudy } from "../../../scripts/fingerprint-projection/runKjvToJndFeasibility.js";

const outputDirectory = resolve("local-output", "fingerprint-projection", "kjv-to-jnd-review");

describe("supplied KJV-to-JND projection study", () => {
  it("verifies complete real coverage, review-only outputs, empty targets, and unchanged inputs", async () => {
    const result = await runKjvToJndFeasibilityStudy();
    const repeat = await runKjvToJndFeasibilityStudy();
    const report = JSON.parse(await readFile(
      resolve(outputDirectory, "kjv-to-jnd-feasibility-report.json"), "utf8",
    )) as {
      readonly installedWorkCodes: readonly string[];
      readonly libraryStatus: string;
      readonly canonicalCoverage: { readonly bookCount: number; readonly chapterCount: number };
      readonly exactVerseSetChapterCount: number;
      readonly structurallyDifferentChapterCount: number;
      readonly differingChaptersTouchingFingerprintStepCount: number;
      readonly jndQuality: {
        readonly status: string;
        readonly productEligible: boolean;
        readonly developmentDisplayEligible: boolean;
        readonly emptyVerseRecordCount: number;
        readonly emptyVerseRecords: readonly unknown[];
      };
      readonly fingerprintCoverage: { readonly stepCount: number; readonly artifactChapterCount: number };
      readonly allChapterInventory: readonly {
        readonly bookCode: string;
        readonly chapterNumber: number;
        readonly classification: string;
        readonly jndVerses: readonly { readonly text: string }[];
      }[];
      readonly allStepMappingCandidates: readonly {
        readonly bookCode: string;
        readonly chapterNumber: number;
        readonly stepOrder: number;
        readonly classification: string;
        readonly reviewStatus: string;
        readonly targetSegments: readonly unknown[];
        readonly discoveredCorrespondence?: readonly {
          readonly source: { readonly startVerse: number; readonly endVerse: number };
          readonly targetChapter: number;
          readonly target: { readonly startVerse: number; readonly endVerse: number };
        }[];
        readonly textualEvidence?: {
          readonly alignmentUnit: string;
          readonly literalEnglishGloss: readonly { readonly text: string }[];
          readonly sourceVerses: readonly unknown[];
          readonly targetVerses: readonly unknown[];
        };
        readonly ambiguity: string | null;
      }[];
      readonly partiallyDisplayedEmptyTargets: readonly {
        readonly classification: string;
        readonly targetSegments: readonly unknown[];
      }[];
      readonly suppressedEmptyTargets: readonly {
        readonly classification: string;
        readonly targetSegments: readonly unknown[];
      }[];
      readonly logicalStepLedger: readonly {
        readonly logicalStepIdentity: {
          readonly artifactId: string;
          readonly revisionId: string;
          readonly stepId: string;
        };
        readonly displayDisposition: string;
        readonly visibleTargetFragments: readonly { readonly startVerse: number; readonly endVerse: number }[];
        readonly excludedTargetVerses: readonly number[];
        readonly logicalDisplayMarkerVerse: number | null;
        readonly markerPositionChanged: boolean;
        readonly multipleVisualFragments: boolean;
      }[];
      readonly logicalStepSummary: {
        readonly nativeStepCount: number;
        readonly fullyDisplayed: number;
        readonly partiallyDisplayed: number;
        readonly suppressedCrossChapter: number;
        readonly suppressedSemanticAlignmentRequired: number;
        readonly suppressedUnresolved: number;
        readonly suppressedEmptyOnly: number;
        readonly logicalDisplayEligible: number;
        readonly excludedEmptyTargetCoordinateCount: number;
        readonly multipleVisualFragmentSteps: number;
        readonly markerPositionChanges: number;
      };
      readonly alignmentUnits: readonly {
        readonly id: string;
        readonly chapters: readonly number[];
        readonly kjvVerses: readonly { readonly chapterNumber: number; readonly verseNumber: number }[];
        readonly jndVerses: readonly { readonly chapterNumber: number; readonly verseNumber: number }[];
        readonly kjvConcatenatedText: string;
        readonly jndConcatenatedText: string;
        readonly stepAlignments: readonly unknown[];
      }[];
      readonly structuralChapterReviews: readonly {
        readonly bookCode: string;
        readonly chapterNumber: number;
        readonly literalEnglishTranslations: readonly {
          readonly originalFrenchText: string;
          readonly literalEnglishReview: string;
          readonly status: string;
        }[];
        readonly completeOriginalVerseRecords: readonly unknown[];
        readonly affectedFingerprintSteps: readonly {
          readonly stepLabel: string;
          readonly readiness: string;
        }[];
      }[];
      readonly emptyVerseStepAudit: readonly {
        readonly bookCode: string;
        readonly chapterNumber: number;
        readonly verseNumber: number;
        readonly qualityIssueKind: string;
        readonly classification: string;
        readonly blocksWholeStepProjection: boolean;
        readonly affectedSteps: readonly {
          readonly stepId: string;
          readonly stepLabel: string;
          readonly displayDisposition: string;
          readonly excludedTargetVerses: readonly number[];
          readonly visibleTargetFragments: readonly {
            readonly startVerse: number;
            readonly endVerse: number;
          }[];
          readonly markerPositionChanged: boolean;
          readonly multipleVisualFragments: boolean;
        }[];
      }[];
      readonly reviewPackets: readonly {
        readonly literalEnglishGloss: readonly unknown[];
        readonly originalKjvText: readonly unknown[];
        readonly originalJndFrenchText: readonly unknown[];
      }[];
      readonly inputIdentities: readonly unknown[];
      readonly unchangedInputIdentitiesAfterRead: readonly unknown[];
      readonly writes: {
        readonly scriptureFilesModified: boolean;
        readonly fingerprintAssetsModified: boolean;
        readonly jndEligibilityChanged: boolean;
        readonly runtimeOrUiActivated: boolean;
      };
      readonly recommendation: string;
    };
    const candidate = JSON.parse(await readFile(
      resolve(outputDirectory, "kjv-to-jnd-candidate-guide.json"), "utf8",
    )) as {
      readonly active: boolean;
      readonly reviewOnly: boolean;
      readonly sourceWorkCode: string;
      readonly targetWorkCode: string;
      readonly projectionPurpose: string;
      readonly crossChapterProjection: boolean;
      readonly sourceFingerprintKind: string;
      readonly targetFingerprintKind: string;
      readonly targetProductEligible: boolean;
      readonly explicitMappings: readonly {
        readonly classification: string;
        readonly reviewStatus: string;
        readonly textualEvidence?: unknown;
      }[];
      readonly partiallyDisplayedEmptyTargets: readonly {
        readonly classification: string;
        readonly excludedTargetVerses: readonly number[];
        readonly visibleTargetFragments: readonly {
          readonly startVerse: number;
          readonly endVerse: number;
        }[];
      }[];
      readonly logicalStepLedger: readonly unknown[];
      readonly logicalStepSummary: { readonly nativeStepCount: number };
      readonly rejectedCrossChapterSteps: readonly {
        readonly classification: string;
        readonly targetSegments: readonly unknown[];
      }[];
      readonly unresolvedSteps: readonly {
        readonly classification: string;
      }[];
      readonly semanticAlignmentRequired: readonly {
        readonly classification: string;
      }[];
    };

    const findStep = (bookCode: string, chapterNumber: number, stepOrder: number) =>
      report.allStepMappingCandidates.find((candidate) =>
        candidate.bookCode === bookCode && candidate.chapterNumber === chapterNumber &&
        candidate.stepOrder === stepOrder);
    expect(result.outputStatus).toMatch(/^(CREATED|IDENTICAL_EXISTING|REPLACED_KNOWN_PREDECESSOR)$/);
    expect(repeat.outputStatus).toBe("IDENTICAL_EXISTING");
    expect(repeat.outputHashes).toEqual(result.outputHashes);
    expect(report.libraryStatus).toBe("HEALTHY");
    expect(report.installedWorkCodes).toEqual(["CUVS", "JND", "KJV"]);
    expect(report.canonicalCoverage).toEqual({ bookCount: 66, chapterCount: 1189 });
    expect(report.allChapterInventory).toHaveLength(1189);
    expect(report.exactVerseSetChapterCount).toBe(1157);
    expect(report.structurallyDifferentChapterCount).toBe(26);
    expect(report.differingChaptersTouchingFingerprintStepCount).toBe(10);
    expect(report.fingerprintCoverage).toMatchObject({
      stepCount: 5361,
      artifactChapterCount: 1189,
    });
    expect(report.jndQuality).toMatchObject({
      status: "QUARANTINED_FOR_REVIEW",
      productEligible: false,
      developmentDisplayEligible: true,
      emptyVerseRecordCount: 9,
    });
    expect(report.jndQuality.emptyVerseRecords).toHaveLength(9);
    expect(report.partiallyDisplayedEmptyTargets).toHaveLength(6);
    expect(report.suppressedEmptyTargets).toEqual([]);
    expect(report.logicalStepSummary).toEqual({
      nativeStepCount: 5361,
      fullyDisplayed: 5293,
      partiallyDisplayed: 6,
      suppressedCrossChapter: 9,
      suppressedSemanticAlignmentRequired: 51,
      suppressedUnresolved: 2,
      suppressedEmptyOnly: 0,
      logicalDisplayEligible: 5299,
      excludedEmptyTargetCoordinateCount: 9,
      multipleVisualFragmentSteps: 4,
      markerPositionChanges: 1,
    });
    expect(report.logicalStepLedger).toHaveLength(5361);
    expect(new Set(report.logicalStepLedger.map((step) =>
      `${step.logicalStepIdentity.artifactId}:${step.logicalStepIdentity.revisionId}:` +
      step.logicalStepIdentity.stepId)).size).toBe(5361);
    expect(report.alignmentUnits).toHaveLength(7);
    expect(report.alignmentUnits.every((unit) =>
      unit.kjvVerses.length > 0 && unit.jndVerses.length > 0 &&
      unit.kjvConcatenatedText.split("\n").length === unit.kjvVerses.length &&
      unit.jndConcatenatedText.split("\n").length === unit.jndVerses.length)).toBe(true);
    expect(report.reviewPackets).toHaveLength(10);
    expect(report.reviewPackets.every((packet) =>
      packet.originalKjvText.length > 0 && packet.originalJndFrenchText.length > 0)).toBe(true);
    expect(report.structuralChapterReviews).toHaveLength(10);
    expect(new Set(report.structuralChapterReviews.map((review) =>
      `${review.bookCode}.${review.chapterNumber}`))).toEqual(new Set([
      "Lev.6", "Num.12", "1Sam.23", "Job.38", "Job.41",
      "Ps.13", "Ezek.20", "Hos.11", "Jonah.1", "2Cor.13",
    ]));
    expect(report.structuralChapterReviews.every((review) =>
      review.completeOriginalVerseRecords.length > 0 &&
      review.literalEnglishTranslations.every((translation) =>
        translation.originalFrenchText.length > 0 &&
        translation.literalEnglishReview.length > 0 &&
        translation.status === "NON_AUTHORITATIVE_REVIEW_AID"))).toBe(true);
    expect(report.emptyVerseStepAudit).toHaveLength(9);
    expect(report.emptyVerseStepAudit.every((record) =>
      record.qualityIssueKind === "EMPTY_VERSE" && !record.blocksWholeStepProjection &&
      record.affectedSteps.length === 1 &&
      record.affectedSteps[0]?.displayDisposition === "PARTIALLY_DISPLAYED" &&
      record.affectedSteps[0]?.excludedTargetVerses.includes(record.verseNumber))).toBe(true);
    expect(new Set(report.emptyVerseStepAudit.map((record) =>
      `${record.bookCode}.${record.chapterNumber}:${record.verseNumber}`))).toEqual(new Set([
      "Prov.31:10", "Isa.14:9", "Matt.23:14",
      "Acts.8:37", "Acts.8:38", "Acts.15:34", "Acts.15:35",
      "Rom.8:34", "Rom.8:35",
    ]));
    expect(report.reviewPackets.reduce((sum, packet) =>
      sum + packet.literalEnglishGloss.length, 0)).toBe(21);
    expect(report.inputIdentities).toEqual(report.unchangedInputIdentitiesAfterRead);
    expect(findStep("Lev", 6, 1)).toMatchObject({
      classification: "CROSS_CHAPTER_REJECTED",
      targetSegments: [],
    });
    expect(findStep("Lev", 6, 1)?.discoveredCorrespondence).toContainEqual({
      source: { startVerse: 1, endVerse: 7 },
      targetChapter: 5,
      target: { startVerse: 20, endVerse: 26 },
      mappingType: "ONE_TO_ONE",
    });
    expect(findStep("Job", 41, 1)).toMatchObject({
      classification: "CROSS_CHAPTER_REJECTED",
      targetSegments: [],
    });
    expect(findStep("Job", 41, 1)?.discoveredCorrespondence?.map((item) =>
      item.targetChapter)).toEqual([40, 41, 41]);
    expect(findStep("2Cor", 13, 4)).toMatchObject({
      classification: "EXPLICIT_MANY_TO_ONE",
      reviewStatus: "REVIEW_ONLY",
      targetSegments: [
        { source: { startVerse: 11, endVerse: 11 }, target: [{ startVerse: 11, endVerse: 11 }], mappingType: "ONE_TO_ONE" },
        { source: { startVerse: 12, endVerse: 12 }, target: [{ startVerse: 12, endVerse: 12 }], mappingType: "ONE_TO_ONE" },
        { source: { startVerse: 13, endVerse: 14 }, target: [{ startVerse: 13, endVerse: 13 }], mappingType: "MANY_TO_ONE" },
      ],
    });
    expect(findStep("2Cor", 13, 4)?.textualEvidence?.literalEnglishGloss.some((entry) =>
      entry.text.includes("grace"))).toBe(true);
    expect(findStep("Ps", 13, 3)).toMatchObject({
      classification: "UNRESOLVED",
      targetSegments: [],
    });
    expect(findStep("Ps", 13, 3)?.discoveredCorrespondence).toContainEqual({
      source: { startVerse: 5, endVerse: 5 },
      targetChapter: 13,
      target: { startVerse: 5, endVerse: 5 },
      mappingType: "ONE_TO_ONE",
    });
    expect(report.structuralChapterReviews.find((review) =>
      review.bookCode === "Lev" && review.chapterNumber === 6)
      ?.affectedFingerprintSteps.find((step) => step.stepLabel === "S01")?.readiness)
      .toBe("CROSS_CHAPTER_NOT_PROJECTABLE");
    expect(report.structuralChapterReviews.find((review) =>
      review.bookCode === "Job" && review.chapterNumber === 41)
      ?.affectedFingerprintSteps.find((step) => step.stepLabel === "S01")?.readiness)
      .toBe("CROSS_CHAPTER_NOT_PROJECTABLE");
    expect(report.partiallyDisplayedEmptyTargets.every((candidate) =>
      candidate.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS" &&
      candidate.targetSegments.length === 0)).toBe(true);
    expect(report.logicalStepLedger.filter((step) =>
      step.displayDisposition === "PARTIALLY_DISPLAYED_EMPTY_TARGETS").map((step) => ({
      excluded: step.excludedTargetVerses,
      fragmentCount: step.visibleTargetFragments.length,
      markerChanged: step.markerPositionChanged,
    }))).toEqual([
      { excluded: [10], fragmentCount: 1, markerChanged: true },
      { excluded: [9], fragmentCount: 2, markerChanged: false },
      { excluded: [14], fragmentCount: 2, markerChanged: false },
      { excluded: [37, 38], fragmentCount: 2, markerChanged: false },
      { excluded: [34, 35], fragmentCount: 1, markerChanged: false },
      { excluded: [34, 35], fragmentCount: 2, markerChanged: false },
    ]);
    expect(report.allStepMappingCandidates.filter((candidate) =>
      candidate.classification === "CROSS_CHAPTER_REJECTED")).toHaveLength(9);
    expect(report.allStepMappingCandidates.filter((candidate) =>
      candidate.classification.startsWith("EXPLICIT_")).every((candidate) =>
      candidate.reviewStatus === "REVIEW_ONLY" && candidate.textualEvidence &&
      candidate.textualEvidence.sourceVerses.length > 0 &&
      candidate.textualEvidence.targetVerses.length > 0)).toBe(true);
    const chapterByKey = new Map(report.allChapterInventory.map((chapter) =>
      [`${chapter.bookCode}.${chapter.chapterNumber}`, chapter]));
    expect(report.allStepMappingCandidates.filter((candidate) =>
      candidate.classification === "IDENTITY" &&
      candidate.reviewStatus === "DEFAULT_IDENTITY_POLICY").every((candidate) => {
      const chapter = chapterByKey.get(`${candidate.bookCode}.${candidate.chapterNumber}`);
      return chapter?.classification === "EXACT_VERSE_SET" &&
        chapter.jndVerses.every((verse) => verse.text.length > 0);
    })).toBe(true);
    expect(report.allStepMappingCandidates.filter((candidate) =>
      candidate.bookCode === "John" && candidate.chapterNumber === 1 &&
      candidate.classification === "IDENTITY" && candidate.reviewStatus === "REVIEW_ONLY"))
      .toHaveLength(5);
    expect(report.writes).toEqual({
      scriptureFilesModified: false,
      fingerprintAssetsModified: false,
      jndEligibilityChanged: false,
      runtimeOrUiActivated: false,
    });
    expect(report.recommendation).toBe("PARTIAL_PROJECTION_ONLY");
    expect(candidate).toMatchObject({
      active: false,
      reviewOnly: true,
      sourceWorkCode: "KJV",
      targetWorkCode: "JND",
      projectionPurpose: "DISPLAY_ONLY",
      crossChapterProjection: false,
      sourceFingerprintKind: "NATIVE_KJV",
      targetFingerprintKind: "PROJECTED",
      targetProductEligible: false,
    });
    expect(candidate.explicitMappings.some((mapping) =>
      mapping.classification === "EXPLICIT_MANY_TO_ONE" &&
      mapping.reviewStatus === "REVIEW_ONLY")).toBe(true);
    expect(candidate.partiallyDisplayedEmptyTargets).toHaveLength(6);
    expect(candidate.partiallyDisplayedEmptyTargets.every((mapping) =>
      mapping.classification === "READY_WITH_EXCLUDED_EMPTY_TARGETS" &&
      mapping.visibleTargetFragments.length > 0)).toBe(true);
    expect(candidate.logicalStepLedger).toHaveLength(5361);
    expect(candidate.logicalStepSummary.nativeStepCount).toBe(5361);
    expect(candidate.rejectedCrossChapterSteps.every((mapping) =>
      mapping.classification === "CROSS_CHAPTER_REJECTED" &&
      mapping.targetSegments.length === 0)).toBe(true);
    expect(candidate.unresolvedSteps.some((mapping) =>
      mapping.classification === "UNRESOLVED")).toBe(true);
    expect(candidate.semanticAlignmentRequired.every((mapping) =>
      mapping.classification === "SEMANTIC_ALIGNMENT_REQUIRED")).toBe(true);
    expect(candidate.semanticAlignmentRequired).toHaveLength(51);
  }, 180_000);
});
