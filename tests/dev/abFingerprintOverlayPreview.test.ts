import { describe, expect, it } from "vitest";
import preparedA from "../../docs/contracts/fp-mvp-02a/passage-a-import-preparation/my.prepared.json";
import preparedB from "../../docs/contracts/fp-mvp-02b/passage-b-import-preparation/my.prepared.json";
import {
  isAbFingerprintOverlayPreviewEnabled,
  loadAbFingerprintOverlayPreview,
  projectAbFingerprintOverlayFixture,
} from "../../src/dev/abFingerprintOverlayPreview.js";

describe("explicit development-only A/B projection", () => {
  it.each([
    [false, "?fingerprintOverlay=ab"], [true, ""], [true, "?fingerprintOverlay=a"],
    [false, ""],
  ])("does not activate for development=%s search=%s", (development, search) => {
    expect(isAbFingerprintOverlayPreviewEnabled(development, search)).toBe(false);
    expect(loadAbFingerprintOverlayPreview(development, search)).toBeUndefined();
  });

  it.each([[preparedA, "a"], [preparedB, "b"]] as const)(
    "projects only display fields from the actual committed fixture without mutation",
    (fixture, key) => {
      const before = JSON.stringify(fixture);
      const result = projectAbFingerprintOverlayFixture(fixture, key);
      expect(result.workCode).toBe(fixture.draft.witness.workCode);
      expect(result.steps.map((step) => step.sourceRange)).toEqual(fixture.draft.steps.map((step) => step.sourceRange));
      expect(result.steps.map((step) => step.sourceSummary)).toEqual(fixture.draft.steps.map((step) => step.sourceSummary));
      expect(result.steps.map((step) => step.stepId)).toEqual(fixture.draft.steps.map((step) => step.stepId));
      expect(Object.keys(result).sort()).toEqual([
        "bookNumber", "chapter", "endVerse", "osisId", "sourceRange", "startVerse", "steps", "workCode",
      ]);
      expect(Object.keys(result.steps[0]).sort()).toEqual([
        "bookNumber", "chapter", "endVerse", "label", "osisId", "sourceRange",
        "sourceSummary", "startVerse", "stepId", "stepOrder", "visualToken",
      ]);
      expect(JSON.stringify(fixture)).toBe(before);
      expect(Object.isFrozen(result)).toBe(true);
      expect(Object.isFrozen(result.steps)).toBe(true);
      expect(Object.isFrozen(result.steps[0])).toBe(true);
      expect(Reflect.set(result.steps[0], "sourceSummary", "changed")).toBe(false);
    },
  );

  it("returns an isolated frozen preview of two independent fixtures", () => {
    const result = loadAbFingerprintOverlayPreview(true, "?fingerprintOverlay=ab")!;
    expect(result.provenance).toBe("AI structure cue · historical preview · MY");
    expect(result.passages.map((passage) => passage.steps.length)).toEqual([8, 5]);
    expect(Object.isFrozen(result)).toBe(true);
    expect(Object.isFrozen(result.passages)).toBe(true);
  });

  it.each([
    null, {}, { analyst: "OTHER", draft: preparedA.draft },
    { ...preparedA, draft: { ...preparedA.draft, steps: [] } },
    { ...preparedA, draft: { ...preparedA.draft, witness: { workCode: "OTHER" } } },
    { ...preparedA, draft: { ...preparedA.draft, steps: [{ sourceRange: "Luke 15:1" }] } },
    { ...preparedA, draft: { ...preparedA.draft, passage: { ...preparedA.draft.passage, canonicalLabel: "John 15:11–32" } } },
  ])("fails explicitly for malformed or unrecognized historical input", (input) => {
    expect(() => projectAbFingerprintOverlayFixture(input, "a")).toThrow();
  });
});
