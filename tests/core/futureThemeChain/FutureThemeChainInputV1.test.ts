import { describe, expect, it } from "vitest";
import {
  normalizeFutureThemeChainInputV1,
  serializeCanonicalFutureThemeChainInputV1,
  validateFutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/index.js";

function validInput(expression: "n+644" | "n+737" | "n+755" = "n+644"): Record<string, unknown> {
  const formulaId = expression === "n+644"
    ? "formula-translation-n-plus-644"
    : expression === "n+737"
      ? "formula-translation-n-plus-737"
      : "formula-translation-n-plus-755";
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: { id: formulaId, expression, formulaSpecific: { researchText: "formula text  unchanged" } },
    dataset: { datasetId: "dataset:test", datasetCode: "TEST", title: "Unified Future Theme Chain test", datasetSpecific: { researchText: "dataset text  unchanged" } },
    revision: { revisionId: "revision:test:1", revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null, revisionSpecific: { researchText: "revision text  unchanged" } },
    revisions: [{ revisionId: "revision:test:1", revisionNumber: 1, parentRevisionId: null, supersedesRevisionId: null, revisionSpecific: { researchText: "revision text  unchanged" } }],
    members: [{ memberId: "member:a", memberKey: "source", workCode: "CUVS", bookCode: "2Kgs", bookLabel: "2 Kings", startChapter: 1, endChapter: 1, canonicalOrder: 1, parentDatasetId: "dataset:test", memberSpecific: { researchText: "member text  unchanged" } }],
    chapterMembers: [{ chapterMemberId: "chapter-member:1", chapterThemeId: "chapter:1", memberId: "member:a", chapterNumber: 1, summary: "Test member summary", actionChain: null, memberSpecific: { researchText: "chapter member text  unchanged" } }],
    chapters: [{ chapterThemeId: "chapter:1", sequenceNo: 1, parentChapterThemeId: null, themeName: "Test Chapter", themeShortLabel: "Test", commonQuestion: "Test question", compactQuestion: null, boundaryCounterevidence: null, researchStatus: "DRAFT", researchConfidence: "UNCLASSIFIED", displayOrder: 1, chapterSpecific: { researchText: "chapter text  unchanged" } }],
    steps: [{ themeStepId: "step:1", chapterThemeId: "chapter:1", stepNo: 1, focus: "Test focus", correspondence: "Test correspondence", displayOrder: 1, stepSpecific: { researchText: "step text  unchanged" } }],
    stepMembers: [{ stepMemberId: "step-member:1", stepThemeId: "step:1", memberId: "member:a", sourceReference: "2Kgs 1:1", observation: "Test observation", referenceKind: "VERSE", memberSpecific: { researchText: "step member text  unchanged" } }],
    anchors: [{ anchorId: "anchor:1", anchorOrder: 1, workCode: "CUVS", bookCode: "2Kgs", startChapter: 1, startVerse: 1, endChapter: 1, endVerse: 2, sourceReference: "2 Kings 1:1-2", parentStepMemberId: "step-member:1", anchorSpecific: { researchText: "anchor text  unchanged" } }],
    transitions: [],
    notes: [
      { noteId: "note:dataset", chapterThemeId: null, noteType: "METHOD", title: "Dataset note", content: "Dataset-level note", displayOrder: 1, noteSpecific: { researchText: "dataset note text  unchanged" } },
      { noteId: "note:chapter", chapterThemeId: "chapter:1", noteType: "STEP_SUMMARY", title: "Chapter note", content: "Chapter-level note", displayOrder: 2, noteSpecific: { researchText: "chapter note text  unchanged" } },
    ],
  };
}

describe("Future Theme Chain unified input contract", () => {
  it("CASE-01 accepts n+644", () => {
    expect(validateFutureThemeChainInputV1(validInput("n+644")).valid).toBe(true);
  });
  it("CASE-02 accepts n+737", () => {
    expect(validateFutureThemeChainInputV1(validInput("n+737")).valid).toBe(true);
  });
  it("CASE-03 rejects n+755", () => {
    expect(validateFutureThemeChainInputV1(validInput("n+755")).valid).toBe(false);
  });
  it("CASE-04 rejects formula id mismatch", () => {
    const input = validInput("n+644");
    input.formula = { ...(input.formula as Record<string, unknown>), id: "formula-translation-n-plus-737" };
    expect(validateFutureThemeChainInputV1(input).issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "formula.identity.mismatch" })]));
  });
  it("CASE-05 preserves nPlus644", () => {
    const input = validInput("n+644");
    input.nPlus644 = { targetAnchor: "Mark 644", preservedResearchField: "644-only" };
    const normalized = normalizeFutureThemeChainInputV1(input);
    expect(normalized.nPlus644).toEqual({ targetAnchor: "Mark 644", preservedResearchField: "644-only" });
  });
  it("CASE-06 preserves nPlus737", () => {
    const input = validInput("n+737");
    input.nPlus737 = { targetAnchor: "Luke 737", preservedResearchField: "737-only" };
    const normalized = normalizeFutureThemeChainInputV1(input);
    expect(normalized.nPlus737).toEqual({ targetAnchor: "Luke 737", preservedResearchField: "737-only" });
  });
  it("CASE-07 rejects cross Formula fields", () => {
    const input755 = validInput("n+644");
    input755.nPlus737 = { targetAnchor: "Luke 737" };
    expect(validateFutureThemeChainInputV1(input755).valid).toBe(false);
  });
  it("CASE-C rejects n+755 + nPlus755", () => {
    const input = validInput("n+755");
    input.nPlus755 = { targetAnchor: "755" };
    expect(validateFutureThemeChainInputV1(input).valid).toBe(false);
  });
  it("CASE-D rejects n+737 + nPlus755", () => {
    const input = validInput("n+737");
    input.nPlus755 = { targetAnchor: "755" };
    expect(validateFutureThemeChainInputV1(input).valid).toBe(false);
  });
  it("CASE-E rejects n+755 + nPlus755", () => {
    const input = validInput("n+755");
    input.nPlus755 = { targetAnchor: "755" };
    expect(validateFutureThemeChainInputV1(input).valid).toBe(false);
  });
  it("CASE-F rejects n+755 + nPlus755", () => {
    const input = validInput("n+755");
    input.nPlus755 = { targetAnchor: "755" };
    expect(validateFutureThemeChainInputV1(input).valid).toBe(false);
  });
  it("CASE-08 rejects missing Chapter Parent", () => {
    const input = validInput("n+644");
    (input.chapters as Record<string, unknown>[])[0].parentChapterThemeId = "chapter:missing";
    expect(validateFutureThemeChainInputV1(input).issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "chapter.parent.missing" })]));
  });
  it("CASE-09 rejects a real Chapter cycle", () => {
    const input = validInput("n+644");
    input.chapters = [
      { ...(input.chapters as Record<string, unknown>[])[0], chapterThemeId: "chapter:a", parentChapterThemeId: "chapter:b" },
      { ...(input.chapters as Record<string, unknown>[])[0], chapterThemeId: "chapter:b", parentChapterThemeId: "chapter:a" },
    ];
    expect(validateFutureThemeChainInputV1(input).issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "chapter.cycle" })]));
  });
  it("CASE-10 rejects a Revision cycle", () => {
    const input = validInput("n+644");
    input.revisions = [
      { revisionId: "revision:a", revisionNumber: 1, parentRevisionId: "revision:b", supersedesRevisionId: null },
      { revisionId: "revision:b", revisionNumber: 2, parentRevisionId: "revision:a", supersedesRevisionId: null },
    ];
    expect(validateFutureThemeChainInputV1(input).issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "revision.cycle" })]));
  });
  it("CASE-11 preserves a Dataset Note", () => {
    const input = validInput("n+644");
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);
    expect((input.notes as Record<string, unknown>[])[0].chapterThemeId).toBeNull();
  });
  it("CASE-12 preserves a Chapter Note", () => {
    const input = validInput("n+644");
    expect((input.notes as Record<string, unknown>[])[1].chapterThemeId).toBe("chapter:1");
  });
  it("CASE-13 rejects an illegal Anchor", () => {
    const input = validInput("n+644");
    (input.anchors as Record<string, unknown>[])[0].bookCode = "NotABook";
    expect(validateFutureThemeChainInputV1(input).issues).toEqual(expect.arrayContaining([expect.objectContaining({ code: "anchor.book.unknown" })]));
  });
  it("CASE-14 canonical normalization is deterministic", () => {
    const input = validInput("n+644");
    input.nPlus644 = { z: 2, a: { z: 2, a: 1 } };
    const original = JSON.stringify(input);
    const normalized = normalizeFutureThemeChainInputV1(input);
    expect(normalized.nPlus644).toEqual({ z: 2, a: { z: 2, a: 1 } });
    expect(normalized.formula.formulaSpecific).toEqual({ researchText: "formula text  unchanged" });
    expect(JSON.stringify(input)).toBe(original);
    const a = serializeCanonicalFutureThemeChainInputV1(normalized);
    const b = serializeCanonicalFutureThemeChainInputV1(JSON.parse(JSON.stringify(normalized)));
    expect(a).toBe(b);
  });
  it("CASE-15 has no partial output for invalid input", () => {
    expect(() => normalizeFutureThemeChainInputV1({ format: "wrong", version: 1 })).toThrow();
  });
  it("CASE-16 preserves research text unchanged", () => {
    const normalized = normalizeFutureThemeChainInputV1(validInput("n+644"));
    expect(normalized.dataset.datasetSpecific).toEqual({ researchText: "dataset text  unchanged" });
  });
  it("CASE-S01 accepts notes-only input", () => {
    const input = validInput("n+644");
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);
  });
  it("CASE-S02 accepts datasetNotes-only and normalizes to notes", () => {
    const input = validInput("n+644");
    const datasetNotes = input.notes as Record<string, unknown>[];
    delete input.notes;
    input.datasetNotes = datasetNotes;
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);
    const normalized = normalizeFutureThemeChainInputV1(input);
    expect(normalized.notes.map((note) => note.noteId)).toEqual(["note:dataset", "note:chapter"]);
    expect(Object.prototype.hasOwnProperty.call(normalized, "datasetNotes")).toBe(false);
  });
  it("CASE-S03 accepts neither collection and canonicalizes notes to empty", () => {
    const input = validInput("n+755");
    delete input.notes;
    const accepted = validInput("n+644");
    delete accepted.notes;
    expect(validateFutureThemeChainInputV1(accepted).valid).toBe(true);
    expect(normalizeFutureThemeChainInputV1(accepted).notes).toEqual([]);
  });
  it("CASE-S04 accepts empty notes", () => {
    const input = validInput("n+644");
    input.notes = [];
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);
  });
  it("CASE-S05 accepts empty datasetNotes", () => {
    const input = validInput("n+644");
    delete input.notes;
    input.datasetNotes = [];
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);
    expect(normalizeFutureThemeChainInputV1(input).notes).toEqual([]);
  });
  it("CASE-S06 rejects both nonempty arrays", () => {
    const input = validInput("n+755");
    input.notes = [{ noteId: "note:a", chapterThemeId: null, noteType: "METHOD", title: "A", content: "A", displayOrder: 1 }];
    input.datasetNotes = [{ noteId: "note:b", chapterThemeId: null, noteType: "METHOD", title: "B", content: "B", displayOrder: 1 }];
    const input755 = validInput("n+755");
    input755.notes = input.notes;
    input755.datasetNotes = input.datasetNotes;
    const result = validateFutureThemeChainInputV1(input755);
    expect(result.valid).toBe(false);
    expect(result.issues).toEqual(expect.arrayContaining([
      expect.objectContaining({ code: "note.source.mutuallyExclusive", path: "$" }),
    ]));
  });
  it("CASE-S07-S09 reject every dual empty/nonempty combination", () => {
    for (const [notes, datasetNotes] of [
      [[], [{ noteId: "note:b", chapterThemeId: null, noteType: "METHOD", title: "B", content: "B", displayOrder: 1 }]],
      [[{ noteId: "note:a", chapterThemeId: null, noteType: "METHOD", title: "A", content: "A", displayOrder: 1 }], []],
      [[], []],
    ] as const) {
      const input = validInput("n+644");
      input.notes = notes;
      input.datasetNotes = datasetNotes;
      const result = validateFutureThemeChainInputV1(input);
      expect(result.valid).toBe(false);
      expect(result.issues).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: "note.source.mutuallyExclusive" }),
      ]));
    }
  });
  it("CASE-S10-S11 reject duplicate noteId in each selected collection", () => {
    for (const source of ["notes", "datasetNotes"] as const) {
      const input = validInput("n+644");
      delete input.notes;
      const notes = [
        { noteId: "note:duplicate", chapterThemeId: null, noteType: "METHOD", title: "A", content: "A", displayOrder: 1 },
        { noteId: "note:duplicate", chapterThemeId: null, noteType: "METHOD", title: "B", content: "B", displayOrder: 2 },
      ];
      input[source] = notes;
      const result = validateFutureThemeChainInputV1(input);
      expect(result.valid).toBe(false);
      expect(result.issues).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: "id.duplicate", path: `${source}[1].noteId` }),
      ]));
    }
  });
  it("CASE-S12-S13 mutual exclusion precedes duplicate and content checks", () => {
    for (const secondNote of [
      { noteId: "note:same", chapterThemeId: null, noteType: "METHOD", title: "Same", content: "Same", displayOrder: 1 },
      { noteId: "note:same", chapterThemeId: null, noteType: "METHOD", title: "Different", content: "Different", displayOrder: 1 },
    ]) {
      const input = validInput("n+644");
      input.notes = [{ noteId: "note:same", chapterThemeId: null, noteType: "METHOD", title: "Same", content: "Same", displayOrder: 1 }];
      input.datasetNotes = [secondNote];
      const result = validateFutureThemeChainInputV1(input);
      expect(result.issues).toEqual([
        expect.objectContaining({ code: "note.source.mutuallyExclusive" }),
      ]);
    }
  });
  it("rejects invalid explicitly present note collection types", () => {
    for (const [source, value] of [
      ["notes", null],
      ["notes", "invalid"],
      ["datasetNotes", undefined],
      ["datasetNotes", 7],
    ] as const) {
      const input = validInput("n+644");
      delete input.notes;
      input[source] = value;
      const result = validateFutureThemeChainInputV1(input);
      expect(result.valid).toBe(false);
      expect(result.issues).toEqual(expect.arrayContaining([
        expect.objectContaining({ code: "note.collection.type", path: source }),
      ]));
    }
  });
  it("does not count inherited note properties and preserves input immutability", () => {
    const input = Object.create(validInput("n+644")) as Record<string, unknown>;
    expect(Object.prototype.hasOwnProperty.call(input, "notes")).toBe(false);
    expect(validateFutureThemeChainInputV1(input).valid).toBe(true);
    expect(normalizeFutureThemeChainInputV1(input).notes).toEqual([]);
  });
  it("preserves original input and deep-freezes canonical normalized notes", () => {
    const input = validInput("n+644");
    const original = JSON.stringify(input);
    const normalized = normalizeFutureThemeChainInputV1(input);
    expect(JSON.stringify(input)).toBe(original);
    expect(Object.isFrozen(normalized)).toBe(true);
    expect(Object.isFrozen(normalized.notes)).toBe(true);
    expect(Object.isFrozen(normalized.notes[0])).toBe(true);
  });
});


