import { describe, expect, it } from "vitest";
import { projectPassageFingerprintStructure } from "../../src/application/fingerprint/projectPassageFingerprintStructure.js";
import { decoratePassageFingerprintVerse } from "../../src/components/passageFingerprintOverlayModel.js";
import type { Verse } from "../../src/core/scripture/Verse.js";
import { passageFingerprintModel } from "./passageFingerprintFixture.js";

const projected = projectPassageFingerprintStructure(passageFingerprintModel());
const steps = [{ ...projected[0]!, startVerse: 1, endVerse: 4 }, ...projected.slice(4)];
function verse(number: number): Verse {
  return Object.freeze({
    workCode: "CUVS", bookNumber: 1, chapterNumber: 1, verseNumber: number, text: "Unchanged Scripture",
    reference: Object.freeze({ workCode: "CUVS", bookNumber: 1, osisId: "Gen", chapterNumber: 1, verseNumber: number }),
  });
}

describe("production structural Verse decoration", () => {
  it("maps inclusive single/multi-Verse ranges and exact boundaries, including a partial visible range", () => {
    for (const number of [1, 2, 3, 4, 5, 6, 7]) {
      const input = verse(number);
      const before = JSON.stringify(input);
      const decoration = decoratePassageFingerprintVerse(steps, "CUVS", input, steps[0]!.key, null);
      if (number === 7) expect(decoration).toBeUndefined();
      else expect(decoration).toMatchObject({
        isStart: [1, 5, 6].includes(number), isEnd: [4, 5, 6].includes(number),
        isActive: number <= 4, isDimmed: number > 4,
      });
      expect(JSON.stringify(input)).toBe(before);
    }
    // A viewport beginning inside a Step does not manufacture a new Step start.
    expect(decoratePassageFingerprintVerse(steps, "CUVS", verse(3), null, steps[0]!.key))
      .toMatchObject({ isStart: false, isEnd: false, isFocused: true, isActive: false, isDimmed: false });
  });

  it("cycles only authoritative Step order and never derives styling from IDs or content", () => {
    expect(projected.map((step, index) =>
      decoratePassageFingerprintVerse([step], "CUVS", verse(index + 1), null, null)?.token,
    )).toEqual([0, 1, 2, 3, 0, 1]);
  });

  it("does not decorate a different Work, chapter or inconsistent Verse reference", () => {
    expect(decoratePassageFingerprintVerse(steps, "OTHER", verse(1), null, null)).toBeUndefined();
    expect(decoratePassageFingerprintVerse(steps, "CUVS", {
      ...verse(1), chapterNumber: 2,
    }, null, null)).toBeUndefined();
    expect(decoratePassageFingerprintVerse(steps, "CUVS", {
      ...verse(1), reference: { ...verse(1).reference, osisId: "Num" },
    }, null, null)).toBeUndefined();
  });

  it("uses projected KJV segments and the original CUVS Step token without coloring gaps", () => {
    const source = projected[0]!;
    const step = { ...source, startVerse: 1, endVerse: 3,
      targetSegments: [{ startVerse: 1, endVerse: 2 }, { startVerse: 4, endVerse: 4 }] };
    const target = (number: number): Verse => ({
      ...verse(number), workCode: "KJV", reference: { ...verse(number).reference, workCode: "KJV" },
    });
    expect(decoratePassageFingerprintVerse([step], "KJV", target(1), null, null))
      .toMatchObject({ isStart: true, isEnd: false, token: 0 });
    expect(decoratePassageFingerprintVerse([step], "KJV", target(2), null, null))
      .toMatchObject({ isStart: false, isEnd: true, token: 0 });
    expect(decoratePassageFingerprintVerse([step], "KJV", target(3), null, null)).toBeUndefined();
    expect(decoratePassageFingerprintVerse([step], "KJV", target(4), null, null))
      .toMatchObject({ isStart: true, isEnd: true, token: 0 });
    expect(decoratePassageFingerprintVerse([step], "CUVS", target(1), null, null)).toBeUndefined();
  });

  it("uses multiple JND fragments for one logical Step and emits one marker at the first fragment", () => {
    const source = projected[0]!;
    const step = {
      ...source,
      bookCode: "Prov",
      chapter: 31,
      startVerse: 10,
      endVerse: 18,
      visibleTargetFragments: [
        { startVerse: 11, endVerse: 13 },
        { startVerse: 15, endVerse: 18 },
      ],
      excludedTargetVerses: [14],
    };
    const target = (number: number, text = "JND text"): Verse => ({
      ...verse(number), workCode: "JND", bookNumber: 20, chapterNumber: 31, text,
      reference: {
        ...verse(number).reference, workCode: "JND", bookNumber: 20,
        osisId: "Prov", chapterNumber: 31, verseNumber: number,
      },
    });
    expect(decoratePassageFingerprintVerse([step], "JND", target(11), null, null))
      .toMatchObject({ isStart: true, isMarker: true, rangeStart: 11, rangeEnd: 13 });
    expect(decoratePassageFingerprintVerse([step], "JND", target(14, ""), null, null))
      .toBeUndefined();
    expect(decoratePassageFingerprintVerse([step], "JND", target(15), null, null))
      .toMatchObject({ isStart: true, isMarker: false, rangeStart: 15, rangeEnd: 18 });
  });
});
