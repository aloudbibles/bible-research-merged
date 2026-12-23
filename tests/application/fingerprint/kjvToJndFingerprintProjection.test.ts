import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { PassageFingerprintReadModel } from "../../../src/application/fingerprint/getFingerprintsForPassage.js";
import {
  calculateVisibleTargetFragments,
  parseKjvToJndFingerprintProjectionGuide,
  projectKjvToJndFingerprint,
} from "../../../src/application/fingerprint/kjvToJndFingerprintProjection.js";
import { passageFingerprintModel } from "../../components/passageFingerprintFixture.js";

const supplied = JSON.parse(readFileSync(
  "assets\\fingerprint-projection\\kjv-to-jnd\\KJV-TO-JND-FINGERPRINT-PROJECTION-GUIDE-V1.json",
  "utf8",
));
const guide = parseKjvToJndFingerprintProjectionGuide(supplied);

interface TestStep {
  readonly order: number;
  readonly label: string;
  readonly start: number;
  readonly end: number;
}

function source(bookCode: string, chapterNumber: number, steps: readonly TestStep[]): PassageFingerprintReadModel {
  const query = {
    workCode: "KJV",
    passage: {
      bookCode, startChapter: chapterNumber, startVerse: 1,
      endChapter: chapterNumber, endVerse: Math.max(...steps.map((step) => step.end)),
    },
  };
  const model = passageFingerprintModel(query);
  return {
    ...model,
    fingerprints: model.fingerprints.map((fingerprint) => ({
      ...fingerprint,
      passage: {
        ...fingerprint.passage, bookCode, startChapter: chapterNumber,
        endChapter: chapterNumber, endVerse: query.passage.endVerse,
      },
      revisions: fingerprint.revisions.map((revision) => ({
        ...revision,
        steps: steps.map((step, index) => ({
          ...revision.steps[index % revision.steps.length]!,
          stepId: `step-${bookCode}-${chapterNumber}-${step.order}`,
          stepOrder: step.order,
          stepLabel: step.label,
          sourceRange: (supplied.stepDecisions as readonly {
            readonly bookCode: string; readonly chapterNumber: number;
            readonly stepLabel: string; readonly sourceRange: string;
          }[]).find((decision) =>
            decision.bookCode === bookCode && decision.chapterNumber === chapterNumber &&
            decision.stepLabel === step.label)?.sourceRange ??
            `${bookCode} ${chapterNumber}:${step.start}${
              step.end === step.start ? "" : `-${step.end}`}`,
        })),
      })),
    })),
  };
}

function decisionSteps(bookCode: string, chapterNumber: number): readonly TestStep[] {
  return (supplied.stepDecisions as readonly {
    readonly bookCode: string; readonly chapterNumber: number; readonly stepOrder: number;
    readonly stepLabel: string; readonly sourceRange: string;
  }[])
    .filter((decision) => decision.bookCode === bookCode && decision.chapterNumber === chapterNumber)
    .map((decision) => {
      const match = /:(\d+)(?:-(\d+))?$/.exec(decision.sourceRange);
      if (!match) throw new Error(`Invalid reviewed source range ${decision.sourceRange}`);
      return Object.freeze({
        order: decision.stepOrder, label: decision.stepLabel,
        start: Number(match[1]), end: Number(match[2] ?? match[1]),
      });
    });
}

function available(last = 100): readonly number[] {
  return Array.from({ length: last }, (_, index) => index + 1);
}

describe("reviewed KJV-to-JND Fingerprint guide", () => {
  it("binds the development-only identities and complete Step decision coverage", () => {
    expect(guide.identityChapters.size).toBe(1158);
    expect(guide.stepDecisions).toHaveLength(134);
    const classifications = guide.stepDecisions.reduce<Record<string, number>>((counts, decision) => ({
      ...counts, [decision.classification]: (counts[decision.classification] ?? 0) + 1,
    }), {});
    expect(classifications).toEqual({
      READY_IDENTITY: 29,
      READY_EXPLICIT_ONE_TO_ONE: 42,
      READY_EXPLICIT_MANY_TO_ONE: 1,
      CROSS_CHAPTER_NOT_PROJECTABLE: 9,
      READY_WITH_EXCLUDED_EMPTY_TARGETS: 6,
      SEMANTIC_ALIGNMENT_REQUIRED: 45,
      UNRESOLVED: 2,
    });
    expect(guide.sourceFingerprintAssetIdentity.sha256)
      .toBe("e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67");
    expect(guide.targetScriptureIdentity.sha256)
      .toBe("894153e600bce887767e92b9886221bcb9e666ed66093ad5ee144cd71b3b0e52");
    expect(guide.emptyTargetVerses).toHaveLength(9);
  });

  it.each([
    ["format", { format: "other" }],
    ["version", { version: "2.0.0" }],
    ["source Work", { sourceWorkCode: "CUVS" }],
    ["target Work", { targetWorkCode: "KJV" }],
    ["development-only status", { developmentOnly: false }],
    ["KJV asset identity", { sourceFingerprintAssetIdentity: {
      ...supplied.sourceFingerprintAssetIdentity, sha256: "0".repeat(64),
    } }],
    ["JND Scripture identity", { targetScriptureIdentity: {
      ...supplied.targetScriptureIdentity, sha256: "0".repeat(64),
    } }],
    ["review evidence identity", { reviewEvidenceIdentities: [
      { ...supplied.reviewEvidenceIdentities[0], byteLength: 1 },
      ...supplied.reviewEvidenceIdentities.slice(1),
    ] }],
    ["empty rejection evidence", { emptyTargetVerses: supplied.emptyTargetVerses.slice(1) }],
  ])("rejects a guide with the wrong %s", (_label, change) => {
    expect(() => parseKjvToJndFingerprintProjectionGuide({ ...supplied, ...change })).toThrow();
  });

  it.each([
    "READY_IDENTITY", "READY_EXPLICIT_ONE_TO_ONE",
    "READY_EXPLICIT_ONE_TO_MANY", "READY_EXPLICIT_MANY_TO_ONE",
  ] as const)("supports the reviewed %s readiness class", (classification) => {
    const changed = structuredClone(supplied);
    const decision = changed.stepDecisions.find((entry: { bookCode: string; chapterNumber: number; stepLabel: string }) =>
      entry.bookCode === "Lev" && entry.chapterNumber === 6 && entry.stepLabel === "S01");
    decision.classification = classification;
    decision.targetSegments = [{ startVerse: 1, endVerse: 7 }];
    const result = projectKjvToJndFingerprint(
      source("Lev", 6, [{ order: 1, label: "S01", start: 1, end: 7 }]),
      "JND", available(7), parseKjvToJndFingerprintProjectionGuide(changed),
    );
    expect(result.projection.steps).toHaveLength(1);
    expect(result.fingerprints[0]?.revisions[0]?.steps.map((step) => step.stepLabel)).toEqual(["S01"]);
  });

  it.each([
    "CROSS_CHAPTER_NOT_PROJECTABLE", "EMPTY_TARGET_REJECTED",
    "SEMANTIC_ALIGNMENT_REQUIRED", "UNRESOLVED", "UNKNOWN",
  ])("suppresses a Step classified %s without suppressing neighboring Steps", (classification) => {
    const changed = structuredClone(supplied);
    const decision = changed.stepDecisions.find((entry: { bookCode: string; chapterNumber: number; stepLabel: string }) =>
      entry.bookCode === "Lev" && entry.chapterNumber === 6 && entry.stepLabel === "S01");
    decision.classification = classification;
    decision.targetSegments = [];
    const parsed = parseKjvToJndFingerprintProjectionGuide(changed);
    const result = projectKjvToJndFingerprint(
      source("Lev", 6, [
        { order: 1, label: "S01", start: 1, end: 7 },
        { order: 2, label: "S02", start: 8, end: 13 },
      ]),
      "JND", available(13), parsed,
    );
    expect(result.projection.steps.map((step) => step.stepOrder)).toEqual([2]);
    expect(result.fingerprints[0]?.revisions[0]?.steps.map((step) => step.stepLabel)).toEqual(["S02"]);
  });

  it("projects exact reviewed Chapters by identity without a same-coordinate fallback elsewhere", () => {
    const exact = projectKjvToJndFingerprint(
      source("Gen", 1, [{ order: 1, label: "S01", start: 1, end: 3 }]),
      "JND", [1, 2, 3], guide,
    );
    expect(exact.projection.steps[0]?.visibleTargetFragments).toEqual([{ startVerse: 1, endVerse: 3 }]);
    const missing = projectKjvToJndFingerprint(
      source("Num", 30, [{ order: 4, label: "S04", start: 17, end: 17 }]),
      "JND", [17], guide,
    );
    expect(missing.projection.steps).toEqual([]);
    expect(missing.fingerprints).toEqual([]);
  });

  it("projects the real guide's John 1 Steps by reviewed identity", () => {
    expect(guide.identityChapters.has("John.1")).toBe(true);
    const johnOne = projectKjvToJndFingerprint(
      source("John", 1, [
        { order: 1, label: "S01", start: 1, end: 18 },
        { order: 2, label: "S02", start: 19, end: 28 },
        { order: 3, label: "S03", start: 29, end: 34 },
        { order: 4, label: "S04", start: 35, end: 42 },
        { order: 5, label: "S05", start: 43, end: 51 },
      ]), "JND", available(52), guide,
    );
    expect(johnOne.projection.steps).toHaveLength(5);
    expect(johnOne.projection.steps.map((step) => step.visibleTargetFragments)).toEqual([
      [{ startVerse: 1, endVerse: 18 }],
      [{ startVerse: 19, endVerse: 28 }],
      [{ startVerse: 29, endVerse: 34 }],
      [{ startVerse: 35, endVerse: 42 }],
      [{ startVerse: 43, endVerse: 51 }],
    ]);
  });

  it.each([
    ["Lev", 6, [2, 3, 4, 5]],
    ["Num", 12, [1, 2]],
    ["1Sam", 23, [1, 2, 3]],
    ["Job", 38, [1, 2, 3]],
    ["Job", 41, [2, 3]],
    ["Ps", 13, [1, 2]],
    ["Ezek", 20, [1, 2, 3, 4, 5, 6, 7]],
    ["Hos", 11, [1, 2, 3, 4]],
    ["Jonah", 1, [1, 2, 3, 4, 5]],
  ] as const)("suppresses only rejected Steps in %s %i", (bookCode, chapterNumber, expected) => {
    const result = projectKjvToJndFingerprint(
      source(bookCode, chapterNumber, decisionSteps(bookCode, chapterNumber)),
      "JND", available(), guide,
    );
    expect(result.projection.steps.map((step) => step.stepOrder)).toEqual(expected);
  });

  it("uses reviewed identity and many-to-one mappings in 2 Corinthians 13", () => {
    const result = projectKjvToJndFingerprint(
      source("2Cor", 13, decisionSteps("2Cor", 13)), "JND", available(), guide,
    );
    expect(result.projection.steps.map((step) => step.stepOrder)).toEqual([1, 2, 3, 4]);
    expect(result.projection.steps[3]?.visibleTargetFragments).toEqual([{ startVerse: 11, endVerse: 13 }]);
  });

  it("tracks all nine empty target coordinates outside their logical Step fragments", () => {
    expect(guide.emptyTargetVerses.map((entry) =>
      `${entry.bookCode}.${entry.chapterNumber}:${entry.verseNumber} ${entry.classification}`))
      .toEqual([
        "Prov.31:10 AT_STEP_START", "Isa.14:9 INSIDE_STEP", "Matt.23:14 INSIDE_STEP",
        "Acts.8:37 INSIDE_STEP", "Acts.8:38 INSIDE_STEP",
        "Acts.15:34 INSIDE_STEP", "Acts.15:35 AT_STEP_END",
        "Rom.8:34 INSIDE_STEP", "Rom.8:35 INSIDE_STEP",
      ]);
    for (const empty of guide.emptyTargetVerses) {
      const result = projectKjvToJndFingerprint(
        source(empty.bookCode, empty.chapterNumber,
          decisionSteps(empty.bookCode, empty.chapterNumber)),
        "JND", available(), guide,
      );
      for (const label of empty.affectedSteps) {
        const logicalStep = result.projection.steps.find((step) => step.stepLabel === label);
        const decision = guide.stepDecisions.find((entry) =>
          entry.bookCode === empty.bookCode && entry.chapterNumber === empty.chapterNumber &&
          entry.stepLabel === label);
        expect(logicalStep).toBeDefined();
        expect(logicalStep?.excludedTargetVerses).toContain(empty.verseNumber);
        expect(logicalStep?.sourceAttribution).toMatchObject({
          workCode: "KJV", stepId: logicalStep?.stepId,
        });
        expect(result.fingerprints.flatMap((fingerprint) =>
          fingerprint.revisions.flatMap((revision) => revision.steps))
          .filter((step) => step.stepLabel === label)).toHaveLength(1);
        expect(logicalStep?.visibleTargetFragments).toEqual(decision?.visibleTargetFragments);
      }
      expect(available().includes(empty.verseNumber)).toBe(true);
      expect(result.projection.steps.every((step) => step.visibleTargetFragments.every((segment) =>
        empty.verseNumber < segment.startVerse || empty.verseNumber > segment.endVerse))).toBe(true);
    }
  });

  it("projects all seven reviewed Proverbs 31 Steps and excludes JND Verse 10", () => {
    const result = projectKjvToJndFingerprint(
      source("Prov", 31, decisionSteps("Prov", 31)), "JND", available(31), guide,
    );
    const step = result.projection.steps.find((entry) => entry.stepLabel === "S04");
    expect(result.projection.steps.map((entry) => entry.stepLabel)).toEqual([
      "S01", "S02", "S03", "S04", "S05", "S06", "S07",
    ]);
    expect(result.projection.steps.map((entry) => entry.visibleTargetFragments)).toEqual([
      [{ startVerse: 1, endVerse: 3 }],
      [{ startVerse: 4, endVerse: 7 }],
      [{ startVerse: 8, endVerse: 9 }],
      [{ startVerse: 11, endVerse: 18 }],
      [{ startVerse: 19, endVerse: 24 }],
      [{ startVerse: 25, endVerse: 27 }],
      [{ startVerse: 28, endVerse: 31 }],
    ]);
    expect(step).toMatchObject({
      stepOrder: 4,
      sourceAttribution: { workCode: "KJV", sourceRange: "Proverbs 31:10-18" },
      targetChapter: { workCode: "JND", bookCode: "Prov", chapterNumber: 31 },
      targetRange: { startVerse: 10, endVerse: 18 },
      visibleTargetFragments: [{ startVerse: 11, endVerse: 18 }],
      excludedTargetVerses: [10],
      emptyTargetHandling: "EXCLUDE_EMPTY_TARGET_COORDINATES",
    });
    expect(result.fingerprints.flatMap((fingerprint) =>
      fingerprint.revisions.flatMap((revision) => revision.steps))
      .filter((entry) => entry.stepLabel === "S04")).toHaveLength(1);
    expect(result.projection.steps).toHaveLength(7);
  });

  it.each([
    ["start", { startVerse: 10, endVerse: 18 }, [10], [{ startVerse: 11, endVerse: 18 }]],
    ["inside", { startVerse: 8, endVerse: 15 }, [10], [
      { startVerse: 8, endVerse: 9 }, { startVerse: 11, endVerse: 15 },
    ]],
    ["end", { startVerse: 8, endVerse: 15 }, [15], [{ startVerse: 8, endVerse: 14 }]],
    ["non-adjacent", { startVerse: 8, endVerse: 15 }, [10, 12], [
      { startVerse: 8, endVerse: 9 }, { startVerse: 11, endVerse: 11 },
      { startVerse: 13, endVerse: 15 },
    ]],
    ["adjacent", { startVerse: 8, endVerse: 15 }, [10, 11], [
      { startVerse: 8, endVerse: 9 }, { startVerse: 12, endVerse: 15 },
    ]],
    ["all", { startVerse: 8, endVerse: 10 }, [8, 9, 10], []],
    ["outside", { startVerse: 8, endVerse: 10 }, [7, 11], [{ startVerse: 8, endVerse: 10 }]],
    ["duplicate", { startVerse: 8, endVerse: 12 }, [10, 10, 11], [
      { startVerse: 8, endVerse: 9 }, { startVerse: 12, endVerse: 12 },
    ]],
  ] as const)("calculates visible fragments for empty targets at %s", (_case, targetRange, excluded, expected) => {
    expect(calculateVisibleTargetFragments(targetRange, excluded)).toEqual(expected);
  });

  it("rejects malformed ranges when calculating fragments", () => {
    expect(() => calculateVisibleTargetFragments({ startVerse: 4, endVerse: 3 }, [])).toThrow();
    expect(() => calculateVisibleTargetFragments({ startVerse: 1, endVerse: 3 }, [0])).toThrow();
  });

  it("rejects changing an empty-target Step to another classification without removing its exclusion binding", () => {
    const changed = structuredClone(supplied);
    const decision = changed.stepDecisions.find((entry: {
      bookCode: string; chapterNumber: number; stepLabel: string;
    }) => entry.bookCode === "Prov" && entry.chapterNumber === 31 && entry.stepLabel === "S04");
    decision.classification = "CROSS_CHAPTER_NOT_PROJECTABLE";
    decision.targetSegments = [];
    delete decision.targetRange;
    delete decision.excludedTargetVerses;
    delete decision.visibleTargetFragments;
    delete decision.emptyTargetHandling;
    expect(() => parseKjvToJndFingerprintProjectionGuide(changed)).toThrow();
  });

  it("rejects an incomplete target range rather than partially coloring a Step", () => {
    const result = projectKjvToJndFingerprint(
      source("2Cor", 13, decisionSteps("2Cor", 13)), "JND",
      available(12), guide,
    );
    expect(result.projection.steps.map((step) => step.stepOrder)).toEqual([1, 2, 3]);
  });
});
