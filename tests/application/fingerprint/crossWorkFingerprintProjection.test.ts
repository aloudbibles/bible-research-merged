import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  parseCrossWorkFingerprintGuide, projectCrossWorkFingerprint,
} from "../../../src/application/fingerprint/crossWorkFingerprintProjection.js";
import { passageFingerprintModel } from "../../components/passageFingerprintFixture.js";

const supplied = JSON.parse(readFileSync(
  new URL("../../../assets/fingerprint-projection/cuvs-to-kjv/CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json", import.meta.url),
  "utf8",
));
const guide = parseCrossWorkFingerprintGuide(supplied);

function source(bookCode: string, chapter: number, ranges: readonly (readonly [number, number])[]) {
  const model = passageFingerprintModel({
    workCode: "CUVS", passage: {
      bookCode, startChapter: chapter, endChapter: chapter, startVerse: 1,
      endVerse: ranges.at(-1)![1],
    },
  });
  return {
    ...model,
    fingerprints: model.fingerprints.map((fingerprint) => ({
      ...fingerprint,
      passage: { ...fingerprint.passage, bookCode, startChapter: chapter,
        endChapter: chapter, endVerse: ranges.at(-1)![1] },
      revisions: fingerprint.revisions.map((revision) => ({
        ...revision,
        steps: ranges.map(([start, end], index) => ({
          ...revision.steps[index]!, stepOrder: index + 1,
          sourceRange: `${bookCode} ${chapter}:${start}${end === start ? "" : `-${end}`}`,
        })),
      })),
    })),
  };
}
function projected(book: string, chapter: number, ranges: readonly (readonly [number, number])[], available: number[]) {
  return projectCrossWorkFingerprint(source(book, chapter, ranges), "KJV", available, guide).projection.steps;
}

describe("reviewed CUVS-to-KJV Fingerprint guide and projection", () => {
  it("accepts the supplied guide and freezes its reviewed mapping and boundary decisions", () => {
    expect(guide.mappings).toHaveLength(3);
    expect(guide.uncolored).toHaveLength(2);
    expect(Object.isFrozen(guide.mappings[0]?.target[0])).toBe(true);
  });
  it.each([
    ["format", { format: "other" }],
    ["version", { version: "2.0.0" }],
    ["source pair", { sourceWorkCode: "OTHER" }],
    ["target pair", { targetWorkCode: "OTHER" }],
    ["unreviewed mapping", { explicitMappings: [{ ...supplied.explicitMappings[0], reviewStatus: "PENDING" }] }],
    ["cross-chapter enabled", { policy: { ...supplied.policy, crossChapterProjection: true } }],
    ["duplicate mapping", { explicitMappings: [supplied.explicitMappings[0], supplied.explicitMappings[0]] }],
    ["invalid canonical chapter", { explicitMappings: [{ ...supplied.explicitMappings[0], chapterNumber: 35 }] }],
    ["invalid range", { explicitMappings: [{ ...supplied.explicitMappings[0],
      source: { startVerse: 18, endVerse: 17 } }] }],
    ["unreviewed boundary", { chapterBoundaryVariants: [{
      ...supplied.chapterBoundaryVariants[0], reviewStatus: "PENDING",
    }] }],
  ])("rejects %s", (_label, change) => {
    expect(() => parseCrossWorkFingerprintGuide({ ...supplied, ...change })).toThrow();
  });
  it("preserves source identity, order, color token and actual target availability", () => {
    const original = source("Gen", 1, [[1, 3], [4, 6]]);
    const before = JSON.stringify(original);
    const result = projectCrossWorkFingerprint(original, "KJV", [1, 2, 4, 5], guide);
    expect(result.workCode).toBe("CUVS");
    expect(result.projection).toMatchObject({
      fingerprintSourceWorkCode: "CUVS", scriptureTargetWorkCode: "KJV",
      projectionMode: "VERSE_COORDINATE", projectionGuideVersion: "1.0.0", nativeFingerprint: false,
    });
    expect(result.projection.steps.map((step) => [step.stepOrder, step.stepId, step.targetSegments]))
      .toEqual([[1, "synthetic-step-1", [{ startVerse: 1, endVerse: 2 }]],
        [2, "synthetic-step-2", [{ startVerse: 4, endVerse: 5 }]]]);
    expect(JSON.stringify(original)).toBe(before);
    expect(Object.isFrozen(result.projection.steps[0]?.targetSegments)).toBe(true);
  });
  it.each([
    ["Deut", 13, [[15, 17]], 18, [{ startVerse: 15, endVerse: 18 }]],
    ["Ps", 116, [[15, 18]], 19, [{ startVerse: 15, endVerse: 19 }]],
    ["3John", 1, [[14, 15]], 14, [{ startVerse: 14, endVerse: 14 }]],
  ] as const)("maps reviewed %s %i without duplicate coloring or phantom Verses", (book, chapter, ranges, last, expected) => {
    const available = Array.from({ length: last }, (_, index) => index + 1);
    expect(projected(book, chapter, ranges, available)[0]?.targetSegments).toEqual(expected);
    if (book === "3John") expect(projected(book, chapter, ranges, [...available, 15])[0]?.targetSegments)
      .toEqual(expected);
  });
  it.each([
    ["1Chr", 22, 1, 2],
    ["John", 7, 53, 52],
  ] as const)("keeps %s %i:%i uncolored without shifting later same-chapter Verses", (book, chapter, excluded, neighbor) => {
    expect(projected(book, chapter, [[Math.min(neighbor, excluded), Math.max(neighbor, excluded)]],
      [neighbor, excluded])[0]?.targetSegments)
      .toEqual([{ startVerse: neighbor, endVerse: neighbor }]);
  });
  it("rejects a target claimed by two different Steps rather than choosing a color", () => {
    const conflicting = parseCrossWorkFingerprintGuide({
      ...supplied, explicitMappings: [{
        bookCode: "Gen", chapterNumber: 1, mappingType: "ONE_TO_MANY",
        source: { startVerse: 1, endVerse: 1 },
        target: [{ startVerse: 1, endVerse: 2 }],
        reviewDecision: "MAP_CONFIRMED", reviewStatus: "REVIEWED",
      }],
    });
    expect(() => projectCrossWorkFingerprint(source("Gen", 1, [[1, 1], [2, 2]]),
      "KJV", [1, 2], conflicting)).toThrow("Fingerprint projection conflict");
  });
});
