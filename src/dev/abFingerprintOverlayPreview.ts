import preparedA from "../../docs/contracts/fp-mvp-02a/passage-a-import-preparation/my.prepared.json";
import preparedB from "../../docs/contracts/fp-mvp-02b/passage-b-import-preparation/my.prepared.json";
import {
  createFingerprintOverlayPassage,
  type FingerprintOverlayPreview,
} from "../components/fingerprintOverlayModel.js";

export function isAbFingerprintOverlayPreviewEnabled(development: boolean, search: string): boolean {
  return development && new URLSearchParams(search).get("fingerprintOverlay") === "ab";
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("Malformed historical overlay fixture object.");
  }
  return value as Record<string, unknown>;
}

function text(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error("Malformed historical overlay fixture text.");
  }
  return value;
}

export function projectAbFingerprintOverlayFixture(value: unknown, key: "a" | "b") {
  const fixture = record(value);
  const draft = record(fixture.draft);
  const passage = record(draft.passage);
  const witness = record(draft.witness);
  if (fixture.analyst !== "MY" || witness.workCode !== "CUVS" || !Array.isArray(draft.steps)) {
    throw new Error("Unexpected historical overlay analyst, witness or Steps.");
  }
  const expected = key === "a"
    ? { book: "Luke", chapter: 15, start: 11, end: 32, count: 8 }
    : { book: "1Sam", chapter: 24, start: 1, end: 22, count: 5 };
  if (
    passage.bookCode !== expected.book || passage.startChapter !== expected.chapter ||
    passage.endChapter !== expected.chapter || passage.startVerse !== expected.start ||
    passage.endVerse !== expected.end || draft.steps.length !== expected.count
  ) {
    throw new Error("Unexpected A/B historical overlay passage boundary.");
  }
  const steps = draft.steps.map((value: unknown) => {
    const step = record(value);
    if (typeof step.stepOrder !== "number") {
      throw new Error("Malformed historical overlay Step order.");
    }
    return {
      stepId: text(step.stepId),
      stepOrder: step.stepOrder,
      sourceRange: text(step.sourceRange),
      sourceSummary: text(step.sourceSummary),
    };
  });
  const projected = createFingerprintOverlayPassage(
    key, text(witness.workCode), text(passage.canonicalLabel), steps,
  );
  if (projected.osisId !== expected.book || projected.chapter !== expected.chapter ||
      projected.startVerse !== expected.start || projected.endVerse !== expected.end) {
    throw new Error("Historical overlay label disagrees with its passage boundary.");
  }
  return projected;
}

export function loadAbFingerprintOverlayPreview(
  development: boolean,
  search: string,
): FingerprintOverlayPreview | undefined {
  if (!isAbFingerprintOverlayPreviewEnabled(development, search)) return undefined;
  return Object.freeze({
    provenance: "AI structure cue · historical preview · MY",
    passages: Object.freeze([
      projectAbFingerprintOverlayFixture(preparedA, "a"),
      projectAbFingerprintOverlayFixture(preparedB, "b"),
    ]),
  });
}
