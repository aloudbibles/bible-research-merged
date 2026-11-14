import { describe, expect, it } from "vitest";
import { projectPassageFingerprintStructure } from "../../../src/application/fingerprint/projectPassageFingerprintStructure.js";
import { passageFingerprintModel } from "../../components/passageFingerprintFixture.js";

describe("validated Passage Fingerprint structure projection", () => {
  it("uses the existing Core range authority and Step order rather than array/row order without mutation", () => {
    const model = passageFingerprintModel();
    const fingerprint = model.fingerprints[0]!;
    const revision = fingerprint.revisions[0]!;
    const steps = revision.steps.map((step, index) => ({
      ...step, sourceRange: index === 0 ? "Genesis 1:1-4" : `Genesis 1:${index + 4}`,
    })).reverse();
    const input = { ...model, fingerprints: [{ ...fingerprint, revisions: [{ ...revision, steps }] }] };
    const before = JSON.stringify(input);
    const result = projectPassageFingerprintStructure(input);
    expect(result.map((step) => step.stepOrder)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(result[0]).toMatchObject({ bookCode: "Gen", chapter: 1, startVerse: 1, endVerse: 4 });
    expect(result[1]).toMatchObject({ startVerse: 5, endVerse: 5 });
    expect(JSON.stringify(input)).toBe(before);
    expect(Object.isFrozen(result)).toBe(true);
    expect(result.every(Object.isFrozen)).toBe(true);
  });

  it.each(["Genesis 1:4-1", "Genesis 1:0", "Genesis 1:1-2:3", "Exodus 1:1",
    "Genesis 2:1", "Genesis 1:32", "free form", "Genesis 1:1-5"])(
    "rejects malformed, outside-passage or overlapping ranges explicitly: %s", (sourceRange) => {
      const model = passageFingerprintModel();
      const fingerprint = model.fingerprints[0]!;
      const revision = fingerprint.revisions[0]!;
      expect(() => projectPassageFingerprintStructure({
        ...model, fingerprints: [{ ...fingerprint, revisions: [{
          ...revision, steps: revision.steps.map((step, index) => index === 0 ? { ...step, sourceRange } : step),
        }] }],
      })).toThrow();
    },
  );

  it("does not choose a winning Artifact or Revision when ranges compete", () => {
    const model = passageFingerprintModel(undefined, [1, 3]);
    expect(() => projectPassageFingerprintStructure(model)).toThrow(/Overlapping.*display decision/);
    const first = passageFingerprintModel();
    expect(() => projectPassageFingerprintStructure({
      ...first, fingerprints: [first.fingerprints[0]!, { ...first.fingerprints[0]!, artifactId: "independent" }],
    })).toThrow(/Overlapping.*display decision/);
  });
});
