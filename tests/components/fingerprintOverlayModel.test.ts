import { describe, expect, it } from "vitest";
import {
  createFingerprintOverlayPassage,
  decorateOverlayVerse,
  matchOverlayPassage,
  parseOverlaySourceRange,
} from "../../src/components/fingerprintOverlayModel.js";
import { loadAbFingerprintOverlayPreview } from "../../src/dev/abFingerprintOverlayPreview.js";
import type { Verse } from "../../src/core/scripture/Verse.js";

const preview = loadAbFingerprintOverlayPreview(true, "?fingerprintOverlay=ab")!;
const [a, b] = preview.passages;
const verse: Verse = {
  workCode: "CUVS", bookNumber: 42, chapterNumber: 15, verseNumber: 28,
  reference: { workCode: "CUVS", bookNumber: 42, osisId: "Luke", chapterNumber: 15, verseNumber: 28 },
  text: "Synthetic Scripture remains unchanged.",
};

describe("bounded overlay sourceRanges", () => {
  it("retains the original range and parses inclusive canonical coordinates", () => {
    expect(parseOverlaySourceRange("Luke 15:13–16")).toEqual({
      sourceRange: "Luke 15:13–16", bookNumber: 42, osisId: "Luke",
      chapter: 15, startVerse: 13, endVerse: 16,
    });
    expect(parseOverlaySourceRange("1 Samuel 24:22")).toMatchObject({
      bookNumber: 9, osisId: "1Sam", chapter: 24, startVerse: 22, endVerse: 22,
    });
    expect(parseOverlaySourceRange("Luke 15:13-16").endVerse).toBe(16);
  });

  it.each([
    "", " 15:1", "Luke 15:0", "Luke 0:1", "Luke 25:1", "Luke 15:16–13",
    "Luke 15:1–16:2", "Luke 15:1,3", "Luke 15", "Unknown 15:1", "Luke 15:1 onward",
    "Luke 15:-1", "Luke 15:1–0", " Luke 15:1", "Luke 15:9007199254740992",
  ])("rejects unsupported syntax or bounds: %s", (source) => {
    expect(() => parseOverlaySourceRange(source)).toThrow(/sourceRange/);
  });
});

describe("historical A/B coverage and visual identity", () => {
  it.each([
    [a, [[11, 12], [13, 16], [17, 19], [20, 24], [25, 27], [28, 28], [29, 30], [31, 32]]],
    [b, [[1, 3], [4, 7], [8, 15], [16, 21], [22, 22]]],
  ] as const)("preserves exact Step order and gap-free, non-overlapping 22-verse coverage", (passage, ranges) => {
    expect(passage.steps.map((step) => [step.startVerse, step.endVerse])).toEqual(ranges);
    expect(passage.steps.map((step) => step.stepOrder)).toEqual(ranges.map((_, index) => index + 1));
    const coverage = passage.steps.flatMap((step) =>
      Array.from({ length: step.endVerse - step.startVerse + 1 }, (_, index) => step.startVerse + index),
    );
    expect(coverage).toEqual(Array.from({ length: 22 }, (_, index) => passage.startVerse + index));
    expect(new Set(coverage).size).toBe(22);
    passage.steps.slice(1).forEach((step, index) => {
      expect(step.visualToken).not.toBe(passage.steps[index].visualToken);
    });
  });

  it("cycles tokens deterministically without conflating A/B identities", () => {
    expect(a.steps[0].visualToken).toBe(a.steps[4].visualToken);
    expect(a.steps[0].stepId).not.toBe(a.steps[4].stepId);
    expect(a.steps.every((step) => b.steps.every((other) =>
      step.visualToken !== other.visualToken,
    ))).toBe(true);
    expect(loadAbFingerprintOverlayPreview(true, "?fingerprintOverlay=ab")).toEqual(preview);
  });

  it.each(["overlap", "gap", "order", "duplicate", "wrong-book", "empty-summary"] as const)(
    "rejects %s instead of repairing coverage",
    (failure) => {
      const steps = a.steps.map((step) => ({ ...step }));
      if (failure === "overlap") steps[1].sourceRange = "Luke 15:12–16";
      if (failure === "gap") steps[1].sourceRange = "Luke 15:14–16";
      if (failure === "order") steps[1].stepOrder = 1;
      if (failure === "duplicate") steps[1].stepId = steps[0].stepId;
      if (failure === "wrong-book") steps[1].sourceRange = "John 15:13–16";
      if (failure === "empty-summary") steps[1].sourceSummary = "";
      expect(() => createFingerprintOverlayPassage("a", "CUVS", a.sourceRange, steps)).toThrow();
    },
  );
  it("rejects missing final coverage and missing witness", () => {
    expect(() => createFingerprintOverlayPassage("a", "CUVS", a.sourceRange, a.steps.slice(0, -1))).toThrow(/gap/);
    expect(() => createFingerprintOverlayPassage("a", "", a.sourceRange, a.steps)).toThrow(/Work/);
  });
});

describe("canonical verse decoration", () => {
  it("marks a single verse as both boundaries without changing Scripture", () => {
    expect(decorateOverlayVerse(a, verse, "SUBTLE", a.steps[5].stepId)).toEqual({
      step: a.steps[5], isStart: true, isEnd: true, isActive: true,
    });
    expect(verse.text).toBe("Synthetic Scripture remains unchanged.");
  });
  it("maps multi-verse Steps inclusively", () => {
    for (let number = 8; number <= 15; number++) {
      const target = { ...verse, bookNumber: 9, chapterNumber: 24, verseNumber: number,
        reference: { ...verse.reference, bookNumber: 9, osisId: "1Sam", chapterNumber: 24, verseNumber: number } };
      expect(decorateOverlayVerse(b, target, "FOCUS", null)).toMatchObject({
        step: b.steps[2], isStart: number === 8, isEnd: number === 15,
      });
    }
  });
  it.each([
    { workCode: "OTHER" }, { bookNumber: 43 }, { chapterNumber: 14 }, { verseNumber: 10 },
    { reference: { ...verse.reference, osisId: "John" } },
    { reference: { ...verse.reference, workCode: "OTHER" } },
  ])("does not decorate a mismatched witness or coordinate", (change) => {
    expect(decorateOverlayVerse(a, { ...verse, ...change }, "SUBTLE", null)).toBeUndefined();
  });
  it("matches the complete chapter context and OFF removes all decoration", () => {
    expect(matchOverlayPassage(preview.passages, "CUVS", 42, 15)).toBe(a);
    expect(matchOverlayPassage(preview.passages, "OTHER", 42, 15)).toBeUndefined();
    expect(matchOverlayPassage(preview.passages, "CUVS", 43, 15)).toBeUndefined();
    expect(matchOverlayPassage(preview.passages, "CUVS", 42, 14)).toBeUndefined();
    expect(decorateOverlayVerse(a, verse, "OFF", a.steps[5].stepId)).toBeUndefined();
  });
});
