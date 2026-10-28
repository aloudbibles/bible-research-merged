import { describe, expect, it } from "vitest";
import {
  researchAnchorsEquivalent,
  validateObservation,
  validateResearchAnchor,
  validateResearchState,
} from "../../../src/core/research/index.js";
import type {
  Observation,
  ResearchAnchor,
  ResearchState,
} from "../../../src/core/research/index.js";

const anchor: ResearchAnchor = {
  variant: "scripture-location",
  workCode: "UNAVAILABLE-WORK",
  bookNumber: 43,
  chapterNumber: 1,
  verseNumber: 2,
};

function state(
  runs: readonly { readonly id: string }[] = [],
  observations: readonly Observation[] = [],
): ResearchState {
  return { runs, observations };
}

function observation(
  overrides: Partial<Observation> = {},
): Observation {
  return {
    id: "observation-1",
    researchRunId: "run-1",
    content: "  authored content\n",
    anchors: [],
    ...overrides,
  };
}

describe("Research domain validation", () => {
  it("accepts and preserves a valid empty dataset and zero-Observation run", () => {
    expect(validateResearchState(state())).toMatchObject({
      valid: true,
      value: { runs: [], observations: [] },
    });
    expect(
      validateResearchState(state([{ id: "run-1" }], [])),
    ).toMatchObject({ valid: true, value: { runs: [{ id: "run-1" }] } });
  });

  it("preserves stable identities and exact researcher-authored content", () => {
    const content = "  text with leading and trailing spaces \n";
    const result = validateResearchState(
      state(
        [{ id: " run-1 " }],
        [
          observation({
            id: " observation-1 ",
            researchRunId: " run-1 ",
            content,
            anchors: [anchor],
          }),
        ],
      ),
    );
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value.runs[0]?.id).toBe(" run-1 ");
      expect(result.value.observations[0]?.content).toBe(content);
      expect(result.value.observations[0]?.anchors).toEqual([anchor]);
    }
  });

  it("uses ECMAScript Unicode whitespace semantics without normalizing content", () => {
    expect(
      validateObservation({
        ...observation(),
        content: "\u200b",
      }).valid,
    ).toBe(true);
    expect(
      validateObservation({
        ...observation(),
        content: "\ufeff",
      }).valid,
    ).toBe(false);
  });

  it.each(["", " ", "\t\n", "\u00a0"])(
    "rejects Observation content without a Unicode non-whitespace character (%j)",
    (content) => {
      expect(validateObservation({ ...observation(), content }).valid).toBe(false);
    },
  );

  it("rejects whitespace-only identities without rewriting them", () => {
    expect(
      validateResearchState(state([{ id: " \t" }], [])),
    ).toMatchObject({ valid: false });
    expect(
      validateResearchState(state([{ id: "run-1" }], [observation({ id: " " })])),
    ).toMatchObject({ valid: false });
  });

  it("rejects duplicate ResearchRun and Observation semantic identities", () => {
    expect(
      validateResearchState(
        state([{ id: "same" }, { id: "same" }], []),
      ),
    ).toMatchObject({ valid: false, error: expect.stringContaining("duplicate ResearchRun") });
    expect(
      validateResearchState(
        state([{ id: "run-1" }], [
          observation({ id: "same" }),
          observation({ id: "same", content: "different" }),
        ]),
      ),
    ).toMatchObject({ valid: false, error: expect.stringContaining("duplicate Observation") });
  });

  it("keeps ResearchRun and Observation identity namespaces type-scoped", () => {
    expect(
      validateResearchState(
        state([{ id: "shared-id" }], [
          observation({ id: "shared-id", researchRunId: "shared-id" }),
        ]),
      ).valid,
    ).toBe(true);
  });

  it("rejects orphaned, absent, or multiply described ownership", () => {
    expect(
      validateResearchState(
        state([{ id: "run-1" }], [
          observation({ researchRunId: "missing-run" }),
        ]),
      ),
    ).toMatchObject({ valid: false, error: expect.stringContaining("does not belong") });
    expect(
      validateResearchState(
        state([{ id: "run-1" }], [
          { ...observation(), researchRunId: "" },
        ]),
      ).valid,
    ).toBe(false);
    expect(
      validateResearchState(
        state([{ id: "run-1" }], [
          { ...observation(), runId: "other-run" } as unknown as Observation,
        ]),
      ).valid,
    ).toBe(false);
  });

  it("rejects missing and extra fields instead of defaulting or salvaging", () => {
    expect(validateResearchState({ runs: [] }).valid).toBe(false);
    expect(validateResearchState({ runs: [], observations: [], history: [] }).valid).toBe(
      false,
    );
    expect(
      validateResearchState(
        state([{ id: "run-1", kind: "blind" } as { id: string }], []),
      ).valid,
    ).toBe(false);
    expect(
      validateResearchState(
        state([{ id: "run-1" }], [
          { ...observation(), historyEntryId: "history-1" } as unknown as Observation,
        ]),
      ).valid,
    ).toBe(false);
  });

  it("accepts only canonical scripture-location anchors", () => {
    expect(validateResearchAnchor(anchor).valid).toBe(true);
    expect(
      validateResearchAnchor({ ...anchor, variant: "history-entry" }).valid,
    ).toBe(false);
    expect(
      validateResearchAnchor({ ...anchor, externalUri: "https://example.test" }).valid,
    ).toBe(false);
    expect(
      validateResearchAnchor({ ...anchor, workCode: " \t" }).valid,
    ).toBe(false);
  });

  it.each([
    [1, 1],
    [1, 50],
    [2, 1],
    [43, 1],
    [66, 22],
  ])("accepts canonical Book %i Chapter %i", (bookNumber, chapterNumber) => {
    expect(
      validateResearchAnchor({
        variant: "scripture-location",
        workCode: "WORK",
        bookNumber,
        chapterNumber,
      }).valid,
    ).toBe(true);
  });

  it.each([
    [0, 1],
    [67, 1],
    [1, 0],
    [43, 22],
    [1.5, 1],
    [1, Number.MAX_SAFE_INTEGER],
  ])("rejects invalid canonical Book %i Chapter %i", (bookNumber, chapterNumber) => {
    expect(
      validateResearchAnchor({
        variant: "scripture-location",
        workCode: "WORK",
        bookNumber,
        chapterNumber,
      }).valid,
    ).toBe(false);
  });

  it("accepts chapter-only, single-verse, and strictly increasing ranges", () => {
    const { verseNumber: _verseNumber, ...chapterOnly } = anchor;
    expect(validateResearchAnchor(chapterOnly).valid).toBe(true);
    expect(
      validateResearchAnchor({
        variant: "scripture-location",
        workCode: "WORK",
        bookNumber: 43,
        chapterNumber: 1,
        verseNumber: 3,
      }).valid,
    ).toBe(true);
    expect(
      validateResearchAnchor({ ...anchor, endVerseNumber: 4 }).valid,
    ).toBe(true);
  });

  it.each([
    { ...anchor, verseNumber: 0 },
    { ...anchor, verseNumber: 1.2 },
    { ...anchor, verseNumber: Number.MAX_SAFE_INTEGER + 1 },
    { ...anchor, verseNumber: 3, endVerseNumber: 3 },
    { ...anchor, verseNumber: 4, endVerseNumber: 3 },
    {
      variant: "scripture-location",
      workCode: "WORK",
      bookNumber: 43,
      chapterNumber: 1,
      endVerseNumber: 4,
    },
    { ...anchor, verseNumber: undefined },
  ])("rejects invalid verse or range form %#", (value) => {
    expect(validateResearchAnchor(value).valid).toBe(false);
  });

  it("compares anchor tuples independent of property order and object identity", () => {
    const reordered = {
      chapterNumber: 1,
      workCode: "UNAVAILABLE-WORK",
      variant: "scripture-location",
      verseNumber: 2,
      bookNumber: 43,
    } as const;
    expect(researchAnchorsEquivalent(anchor, reordered)).toBe(true);
    expect(
      validateResearchState(
        state([{ id: "run-1" }], [
          observation({ anchors: [anchor, reordered] }),
        ]),
      ).valid,
    ).toBe(false);
  });

  it("compares Work identity exactly and does not normalize anchor tuples", () => {
    const { verseNumber: _verseNumber, ...chapterOnly } = anchor;
    expect(
      researchAnchorsEquivalent(anchor, { ...anchor, workCode: "unavailable-work" }),
    ).toBe(false);
    expect(
      researchAnchorsEquivalent(anchor, { ...anchor, chapterNumber: 2 }),
    ).toBe(false);
    expect(researchAnchorsEquivalent(anchor, chapterOnly)).toBe(false);
  });

  it("allows equivalent targets across Observations and ResearchRuns", () => {
    const result = validateResearchState(
      state(
        [{ id: "run-1" }, { id: "run-2" }],
        [
          observation({ id: "obs-1", anchors: [anchor] }),
          observation({
            id: "obs-2",
            researchRunId: "run-1",
            anchors: [{ ...anchor }],
          }),
          observation({
            id: "obs-3",
            researchRunId: "run-2",
            anchors: [{ ...anchor }],
          }),
        ],
      ),
    );
    expect(result.valid).toBe(true);
  });

  it("treats anchor collection order as non-semantic", () => {
    const second = { ...anchor, bookNumber: 1, chapterNumber: 1 };
    const left = validateResearchState(
      state([{ id: "run-1" }], [
        observation({ anchors: [anchor, second] }),
      ]),
    );
    const right = validateResearchState(
      state([{ id: "run-1" }], [
        observation({ anchors: [second, anchor] }),
      ]),
    );
    expect(left.valid).toBe(true);
    expect(right.valid).toBe(true);
  });
});
