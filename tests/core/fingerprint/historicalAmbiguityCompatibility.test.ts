import { describe, expect, it } from "vitest";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { FingerprintPersistenceError, RESOLUTION_FIELDS } from "../../../src/core/fingerprint/FingerprintPersistence.js";
import type {
  ConceptResolution, FingerprintPersistence, FingerprintRevisionDraft,
  HistoricalAmbiguityCompatibilityCommand, HistoricalAmbiguityCompatibilityResolution,
  PreparedHistoricalAmbiguityCompatibilityWrite,
} from "../../../src/core/fingerprint/FingerprintPersistence.js";
import type { RawFingerprintStep } from "../../../src/core/fingerprint/fingerprintCompare.js";
import {
  fingerprintJson, prepareHistoricalAmbiguityCompatibilityWrite, validateFingerprintRevisionDraft,
  validateHistoricalAmbiguityCompatibilityCommand, validateHistoricalAmbiguityCompatibilityResolution,
  verifyPreparedHistoricalAmbiguityCompatibilityWrite,
  prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite,
  validateHistoricalSingleAlternativeAmbiguityCompatibilityClass,
  validateFingerprintPersistenceDraft, validateHistoricalAmbiguityCompatibilityWriteDraft,
  isHistoricalAmbiguityCompatibilityResolution,
} from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { fingerprintFixture, historicalAmbiguityFixture, historicalPassageBFixture } from "../../platform/sqlite/fingerprintFixture.js";

type Assert<T extends true> = T;
type Assignable<T, U> = [T] extends [U] ? true : false;
type Same<T, U> = Assignable<T, U> extends true ? Assignable<U, T> : false;
type HistoricalIsNotOrdinary = Assert<
  Assignable<HistoricalAmbiguityCompatibilityResolution, ConceptResolution> extends false ? true : false
>;
type CommandIsNotPrepared = Assert<
  Assignable<HistoricalAmbiguityCompatibilityCommand, PreparedHistoricalAmbiguityCompatibilityWrite> extends false ? true : false
>;
type VisibleReceiptIsNotPrepared = Assert<
  Assignable<{
    readonly scope: "MY_S06_TARGET_ROLE_ONLY";
    readonly command: HistoricalAmbiguityCompatibilityCommand;
  }, PreparedHistoricalAmbiguityCompatibilityWrite> extends false ? true : false
>;
type OrdinaryDraftExcludesHistorical = Assert<
  Assignable<
    HistoricalAmbiguityCompatibilityResolution,
    FingerprintRevisionDraft["steps"][number]["resolutions"][number]
  > extends false ? true : false
>;
type OrdinaryWriteInputIsUnchanged = Assert<
  Same<Parameters<FingerprintPersistence["appendRevision"]>[0], FingerprintRevisionDraft>
>;
type PreparedIsNotOrdinaryWriteInput = Assert<
  Assignable<
    PreparedHistoricalAmbiguityCompatibilityWrite,
    Parameters<FingerprintPersistence["appendRevision"]>[0]
  > extends false ? true : false
>;
type ComparisonStepFieldsAreUnchanged = Assert<Same<
  keyof RawFingerprintStep,
  "stepId" | "sourceRange" | "sourceSummary" | "actorRole" | "action" | "target" |
  "stateChange" | "relationToPrevious" | "normalizationRationale"
>>;
type HistoricalIsNotComparisonInput = Assert<
  Assignable<HistoricalAmbiguityCompatibilityResolution, RawFingerprintStep> extends false ? true : false
>;

// Only the bounded S06 facts, not a complete MY fixture or an import-ready Artifact.
function historicalCommand(): HistoricalAmbiguityCompatibilityCommand {
  return {
    source: {
      experimentId: "FP-MVP-02A",
      historicalContractId: "FP-MVP-02A:MY:S06:TARGET_ROLE:HISTORICAL_PROTOCOL_CONTEXT",
      sourceEvidenceId: "FP-MVP-02A-PASSAGE-A-METHOD-B-MY-RECOVERED-SOURCE",
      analyst: "MY", methodCode: "METHOD_B",
      passage: { bookCode: "Luke", startChapter: 15, startVerse: 11, endChapter: 15, endVerse: 32 },
    },
    binding: {
      artifactKey: "test-only-opaque-key", revisionNumber: 1,
      parentRevisionId: null, supersedesRevisionId: null,
      stepId: "step:test-only:my-s06", stepLabel: "S06", stepOrder: 6, sourceRange: "Luke 15:28",
    },
    resolution: {
      kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION",
      compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY",
      resolutionId: "resolution:test-only:my-s06-target", fieldCode: "TARGET_ROLE",
      historicalOutcome: "AMBIGUOUS", historicalSelectedConcept: "NONE",
      historicalAlternatives: ["ROLE_CHILD"],
      reason: "The father's urging targets the older son, while the older son's refusal principally concerns entering/participating rather than acting upon a participant.",
      textualAnchor: null,
      informationLost: "The difference between refusing participation and being the recipient of the father's appeal.",
      addedPremise: "NONE", forcedFitWarning: "NO", proposal: null,
    },
  };
}

function ordinaryResolution(overrides: Partial<ConceptResolution> = {}): ConceptResolution {
  return {
    ...fingerprintFixture().steps[0].resolutions[1],
    alternatives: ["ROLE_CHILD", "ROLE_PARENT"], ...overrides,
  };
}

function ordinaryDraft(resolution: unknown) {
  const fixture = fingerprintFixture();
  return {
    ...fixture,
    steps: [{ ...fixture.steps[0], resolutions: [resolution] }, ...fixture.steps.slice(1)],
  };
}

function expectValidationFailure(action: () => unknown, message?: string): void {
  expect(action).toThrow(FingerprintPersistenceError);
  expect(action).toThrow(expect.objectContaining({ kind: "validation" }));
  if (message) expect(action).toThrow(message);
}

describe("ordinary modern Resolution isolation", () => {
  it("NORMAL-01: accepts two distinct AMBIGUOUS alternatives with no selected Concept", () => {
    const resolved = ordinaryResolution();
    expect(validateFingerprintRevisionDraft(ordinaryDraft(resolved)).steps[0].resolutions[0])
      .toEqual(resolved);
  });

  describe("D2 historical class eligibility and exact record authorization", () => {
    it("supports the shared shape across actual field enums without authorizing their records", () => {
      const { command, draft } = historicalPassageBFixture();
      for (const fieldCode of RESOLUTION_FIELDS) {
        const resolved = { ...command.resolution, fieldCode };
        expect(validateHistoricalSingleAlternativeAmbiguityCompatibilityClass(resolved, draft.steps[0].actionObservation))
          .toEqual(resolved);
        if (fieldCode !== "ACTION") expectValidationFailure(() =>
          prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite({ ...command, resolution: resolved }, draft),
        );
      }
      expectValidationFailure(() => validateHistoricalSingleAlternativeAmbiguityCompatibilityClass({
        ...command.resolution, fieldCode: "RELATION_OR_ORDERING",
      }, draft.steps[0].actionObservation));
    });

    it("authorizes B1 only with the exact MY SOURCE, never the arbitration summary", async () => {
      const { command, draft, prepared } = historicalPassageBFixture();
      const bytes = await readFile(new URL(
        "../../../docs/contracts/fp-mvp-02b/FP-MVP-02A-PASSAGE-B-METHOD-B-MY-RECOVERED-SOURCE.md", import.meta.url,
      ));
      expect(createHash("sha256").update(bytes).digest("hex"))
        .toBe("d830beee7bef6ee198f0ebace59e6dc9f84ab0fc575ac3c9a9e85584366a9834");
      const b1 = bytes.toString("utf8").split(" Step B2")[0];
      const action = b1.split("\nAction\n")[1].split("\nTarget Role\n")[0].split(/\r?\n/u);
      for (const [label, field] of [
        ["reason", "reason"], ["textualAnchor", "textualAnchor"],
        ["informationLostByAbstraction", "informationLost"], ["addedPremise", "addedPremise"],
        ["forcedFitWarning", "forcedFitWarning"],
      ] as const) expect(action).toContain(`- ${label}: ${command.resolution[field]}`);
      expect(b1.split(/\r?\n/u)).toContain(`- Action observation: ${draft.steps[0].actionObservation}`);
      expect(b1.split(/\r?\n/u)).toContain(`- Uncertainty: ${draft.steps[0].uncertainty}`);
      for (const [label, field] of [
        ["Actor observation", "actorObservation"], ["Target observation", "targetObservation"],
        ["Resulting-state observation", "resultingStateObservation"],
        ["Relation/order observation", "relationOrderObservation"],
      ] as const) expect(b1.split(/\r?\n/u)).toContain(`- ${label}: ${draft.steps[0][field]}`);
      expect(b1).toContain(`Source Range: ${draft.steps[0].sourceRange}\n`);
      expect(b1).toContain(`Source Summary: ${draft.steps[0].sourceSummary} Structural Observation`);
      expect(validateHistoricalAmbiguityCompatibilityWriteDraft(prepared, draft)).toEqual(draft);
      expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite(command));
      const historical = draft.steps[0].resolutions[0];
      if (!isHistoricalAmbiguityCompatibilityResolution(historical)) throw new Error("Expected the explicit B1 variant.");
      const { source, historicalOutcome, historicalSelectedConcept, historicalAlternatives, kind,
        compatibilityClassification, ...fields } = historical;
      expectValidationFailure(() => validateFingerprintRevisionDraft({
        ...draft, steps: [{ ...draft.steps[0], resolutions: [{
          ...fields, resolutionOutcome: historicalOutcome, selectedConceptCode: null, alternatives: historicalAlternatives,
        }] }],
      }));
    });

    it("preserves the unchanged accepted A package through both preparation APIs", async () => {
      const bytes = await readFile(new URL(
        "../../../docs/contracts/fp-mvp-02a/passage-a-import-preparation/my.prepared.json", import.meta.url,
      ));
      const wrapper: unknown = JSON.parse(bytes.toString("utf8"));
      if (typeof wrapper !== "object" || wrapper === null || !("draft" in wrapper) || !("compatibilityCommand" in wrapper)) {
        throw new Error("Expected the preserved A preparation wrapper.");
      }
      const legacy = prepareHistoricalAmbiguityCompatibilityWrite(wrapper.compatibilityCommand);
      const generalized = prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(wrapper.compatibilityCommand, wrapper.draft);
      expect(validateHistoricalAmbiguityCompatibilityWriteDraft(legacy, wrapper.draft)).toEqual(wrapper.draft);
      expect(validateHistoricalAmbiguityCompatibilityWriteDraft(generalized, wrapper.draft)).toEqual(wrapper.draft);
      expect(validateFingerprintPersistenceDraft(wrapper.draft)).toEqual(wrapper.draft);
      expectValidationFailure(() => validateFingerprintRevisionDraft(wrapper.draft));
    });

    it.each([
      { historicalSelectedConcept: "ACT_ATTACK" }, { historicalAlternatives: [] },
      { historicalAlternatives: ["ACT_ATTACK", "ACT_RESIST"] }, { historicalAlternatives: [""] },
      { reason: "" }, { reason: " \t\n" }, { reason: "changed" }, { historicalOutcome: "EXISTING_CONCEPT" },
      { historicalOutcome: "NEW_CONCEPT_PROPOSAL", proposal: fingerprintFixture().steps[2].resolutions[0].proposal },
      { textualAnchor: "vv.1-2;v.11" }, { informationLost: "changed" },
      { addedPremise: "NO" }, { forcedFitWarning: "NO" }, { fieldCode: "TARGET_ROLE" },
      { historicalAlternatives: ["ACT_RESIST"] }, { compatibilityClassification: "OTHER" },
      { historicalImport: true }, { selectedConceptCode: "ACT_ATTACK" },
    ])("rejects B1 Resolution/class/source near-miss %j", (change) => {
      const { command, draft } = historicalPassageBFixture();
      expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite({
        ...command, resolution: { ...command.resolution, ...change },
      }, draft));
    });

    it.each([
      { historicalContractId: "UNKNOWN" },
      { historicalContractId: "FP-MVP-02A:MY:S06:TARGET_ROLE:HISTORICAL_PROTOCOL_CONTEXT" },
      { historicalContractId: "FP-MVP-02A:MY:C1:ACTION:HISTORICAL_PROTOCOL_CONTEXT" },
      { historicalContractId: "FP-MVP-02A:MY:D1:ACTION:HISTORICAL_PROTOCOL_CONTEXT" },
      { historicalContractId: undefined }, { sourceEvidenceId: "ARBITRATION" },
      { analyst: "GROK" }, { methodCode: "METHOD_A" }, { experimentId: "FP-MVP-02B" },
      { sourceHash: "d830beee7bef6ee198f0ebace59e6dc9f84ab0fc575ac3c9a9e85584366a9834" },
      { approved: true }, { registry: { analyst: "MY", fieldCode: "ACTION", alternative: "ACT_ATTACK" } },
    ])("rejects unapproved/copied/caller-declared provenance %j", (change) => {
      const { command, draft } = historicalPassageBFixture();
      expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite({
        ...command, source: { ...command.source, ...change },
      }, draft));
    });

    it.each([
      { bookCode: "Luke" }, { startChapter: 23 }, { startVerse: 2 }, { endChapter: 25 }, { endVerse: 21 },
    ])("rejects wrong B Passage coordinate %j", (change) => {
      const { command, draft } = historicalPassageBFixture();
      expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite({
        ...command, source: { ...command.source, passage: { ...command.source.passage, ...change } },
      }, draft));
    });

    it.each([
      { stepLabel: "B2" }, { stepOrder: 2 }, { sourceRange: "1 Samuel 24:1-3" },
      { stepId: "step:another" }, { artifactKey: "another" }, { revisionNumber: 2 },
      { parentRevisionId: "revision:prior" }, { supersedesRevisionId: "revision:prior" },
    ])("rejects wrong B binding %j", (change) => {
      const { command, draft } = historicalPassageBFixture();
      expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite({
        ...command, binding: { ...command.binding, ...change },
      }, draft));
    });

    it.each([
      "sourceSummary", "actorObservation", "actionObservation", "targetObservation",
      "resultingStateObservation", "relationOrderObservation", "uncertainty",
      "multiActionPressure", "multiParticipantPressure", "granularityPressure",
    ])("rejects changed/absent B source-bound Step evidence: %s", (field) => {
      const { command, draft } = historicalPassageBFixture();
      Reflect.set(draft.steps[0], field, field.endsWith("Pressure") ? !Reflect.get(draft.steps[0], field) : "");
      expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(command, draft));
      if (field === "actionObservation") expectValidationFailure(() =>
        validateHistoricalSingleAlternativeAmbiguityCompatibilityClass(command.resolution, draft.steps[0].actionObservation),
      );
    });

    it.each(["generatorIdentity", "generatorType", "methodCode", "parentRevisionId", "supersedesRevisionId"])(
      "rejects wrong historical draft provenance/lineage: %s", (field) => {
        const { command, draft } = historicalPassageBFixture();
        Reflect.set(draft, field, field === "generatorType" ? "SYSTEM" : "changed");
        expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(command, draft));
      },
    );

    it("cannot exchange A/B approvals or receipts even with the same opaque Artifact key", () => {
      const a = historicalAmbiguityFixture();
      const b = historicalPassageBFixture();
      const sameKeyB = {
        ...b.draft, artifactKey: a.draft.artifactKey,
      };
      expectValidationFailure(() => validateHistoricalAmbiguityCompatibilityWriteDraft(a.prepared, b.draft));
      expectValidationFailure(() => validateHistoricalAmbiguityCompatibilityWriteDraft(b.prepared, a.draft));
      expectValidationFailure(() => validateHistoricalAmbiguityCompatibilityWriteDraft(a.prepared, sameKeyB));
      expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite({
        ...a.command, source: b.command.source,
      }, a.draft));
      expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite({
        ...b.command, source: a.command.source,
      }, b.draft));
    });

    it("binds the legacy A receipt on first validated use and then rejects unrelated mutation", () => {
      const { prepared, draft } = historicalAmbiguityFixture();
      expect(validateHistoricalAmbiguityCompatibilityWriteDraft(prepared, draft)).toEqual(draft);
      expectValidationFailure(() => validateHistoricalAmbiguityCompatibilityWriteDraft(prepared, {
        ...draft, witness: { ...draft.witness, workCode: "another" },
      }));
    });

    it.each(["targetObservation", "actorObservation", "uncertainty", "generatorIdentity"])(
      "rejects source-bound A near-misses through shared record validation: %s", (field) => {
        const { command, draft } = historicalAmbiguityFixture();
        if (field === "generatorIdentity") Reflect.set(draft, field, "GROK");
        else Reflect.set(draft.steps[5], field, "changed");
        expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(command, draft));
      },
    );

    it("deep freezes new receipts and rejects every copied/serialized authority shape", () => {
      const { prepared } = historicalPassageBFixture();
      expect(prepared.scope).toBe("HISTORICAL_SINGLE_ALTERNATIVE_AMBIGUITY_ONLY");
      for (const value of [
        prepared, prepared.command, prepared.command.source, prepared.command.source.passage,
        prepared.command.binding, prepared.command.resolution, prepared.command.resolution.historicalAlternatives,
      ]) expect(Object.isFrozen(value)).toBe(true);
      for (const copy of [
        { ...prepared }, JSON.parse(JSON.stringify(prepared)), Object.assign({}, prepared),
        Object.freeze({ ...prepared }), new Proxy(prepared, {}),
        Object.create(Object.getPrototypeOf(prepared), Object.getOwnPropertyDescriptors(prepared)),
      ]) expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(copy));
    });

    it.each(["witness", "vocabulary", "createdAt", "extension", "resolutionId"])(
      "rejects mutation of the complete bound draft: %s", (field) => {
        const { prepared, draft } = historicalPassageBFixture();
        if (field === "witness") Reflect.set(draft.witness, "workCode", "OTHER");
        else if (field === "vocabulary") Reflect.set(draft.vocabulary, "definition", { changed: true });
        else if (field === "extension") Reflect.set(draft.steps[0], "extension", { changed: true });
        else if (field === "resolutionId") Reflect.set(draft.steps[0].resolutions[0], "resolutionId", "resolution:other");
        else Reflect.set(draft, "createdAt", "other");
        expectValidationFailure(() => validateHistoricalAmbiguityCompatibilityWriteDraft(prepared, draft));
      },
    );

    it("isolates new authority from mutable input and keeps ordinary multi-alternative handling", () => {
      const { command, prepared, draft } = historicalPassageBFixture();
      Reflect.set(command.resolution, "reason", "changed");
      expect(validateHistoricalAmbiguityCompatibilityWriteDraft(prepared, draft)).toEqual(draft);
      const ordinary = ordinaryResolution({
        fieldCode: "ACTION", alternatives: ["ACT_ATTACK", "ACT_RESIST"],
      });
      expect(validateFingerprintRevisionDraft(ordinaryDraft(ordinary)).steps[0].resolutions[0]).toEqual(ordinary);
    });

    it("does not rescue unrelated invalid records or a second privileged field", () => {
      const { command, draft } = historicalPassageBFixture();
      const other = fingerprintFixture();
      for (const resolutions of [
        [draft.steps[0].resolutions[0], { ...other.steps[0].resolutions[0], fieldCode: "TARGET_ROLE", selectedConceptCode: null }],
        [draft.steps[0].resolutions[0], { ...draft.steps[0].resolutions[0], resolutionId: "resolution:extra", fieldCode: "TARGET_ROLE" }],
      ]) expectValidationFailure(() => prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(command, {
        ...draft, steps: [{ ...draft.steps[0], resolutions }],
      }));
    });
  });

  it.each([
    ["NORMAL-02: one alternative", ["ROLE_CHILD"]],
    ["NORMAL-03: zero alternatives", []],
    ["NORMAL-04: duplicate alternatives", ["ROLE_CHILD", "ROLE_CHILD"]],
    ["empty alternative", ["ROLE_CHILD", ""]],
  ] as const)("rejects %s", (_, alternatives) => {
    expectValidationFailure(() =>
      validateFingerprintRevisionDraft(ordinaryDraft(ordinaryResolution({ alternatives }))),
    );
  });

  it("NORMAL-05: preserves all existing non-AMBIGUOUS outcomes and diagnostic null/empty values", () => {
    const fixture = fingerprintFixture();
    expect(validateFingerprintRevisionDraft(fixture)).toEqual(fixture);
    expect(fixture.steps.flatMap((step) => step.resolutions.map((resolved) => resolved.resolutionOutcome)))
      .toEqual([
        "EXISTING_CONCEPT", "AMBIGUOUS", "UNRESOLVED_OBSERVATION", "NOT_APPLICABLE",
        "NEW_CONCEPT_PROPOSAL", "EXISTING_CONCEPT",
      ]);
  });

  it.each([
    { resolutionOutcome: "EXISTING_CONCEPT", selectedConceptCode: null },
    { resolutionOutcome: "AMBIGUOUS", selectedConceptCode: "ROLE_CHILD" },
    { resolutionOutcome: "NOT_APPLICABLE", selectedConceptCode: "ROLE_CHILD" },
    { resolutionOutcome: "UNRESOLVED_OBSERVATION", selectedConceptCode: "ROLE_CHILD" },
    { resolutionOutcome: "NEW_CONCEPT_PROPOSAL", selectedConceptCode: null, proposal: null },
  ] satisfies readonly Partial<ConceptResolution>[])("retains ordinary outcome consistency rejection: %j", (change) => {
    expectValidationFailure(() =>
      validateFingerprintRevisionDraft(ordinaryDraft(ordinaryResolution(change))),
    );
  });

  it("NORMAL-06: compatibility-looking extension JSON remains opaque ordinary data", () => {
    const extension = {
      kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION",
      compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY",
      historical: true, prepared: { scope: "MY_S06_TARGET_ROLE_ONLY", command: historicalCommand() },
    };
    const resolved = ordinaryResolution({ extension: fingerprintJson(extension) });
    const validated = validateFingerprintRevisionDraft(ordinaryDraft(resolved));
    expect(validated.steps[0].resolutions[0].extension).toEqual(extension);
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(extension));
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(extension.prepared));
    expectValidationFailure(() => validateFingerprintRevisionDraft(
      ordinaryDraft({ ...resolved, alternatives: ["ROLE_CHILD"] }),
    ));
  });

  it.each([
    { historical: true },
    { compatibilityClassification: "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY" },
    { kind: "HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION" },
  ])("rejects ordinary caller self-declaration: %j", (marker) => {
    expectValidationFailure(() => validateFingerprintRevisionDraft(
      ordinaryDraft({ ...ordinaryResolution({ alternatives: ["ROLE_CHILD"] }), ...marker }),
    ));
  });

  it("cannot insert either a historical variant or prepared write into an ordinary draft", () => {
    const command = historicalCommand();
    const prepared = prepareHistoricalAmbiguityCompatibilityWrite(command);
    expectValidationFailure(() => validateFingerprintRevisionDraft(ordinaryDraft(command.resolution)));
    expectValidationFailure(() => validateFingerprintRevisionDraft(ordinaryDraft(prepared)));
    expectValidationFailure(() => validateFingerprintRevisionDraft(prepared));
  });
});

describe("bounded historical compatibility and source equivalence", () => {
  it("COMPAT-01: validates the exact MY S06 payload and source-bound command", () => {
    const command = historicalCommand();
    expect(validateHistoricalAmbiguityCompatibilityResolution(command.resolution)).toEqual(command.resolution);
    expect(validateHistoricalAmbiguityCompatibilityCommand(command)).toEqual(command);
  });

  it("COMPAT-02/03: creates a field-scoped runtime-verifiable deeply frozen receipt", () => {
    const command = historicalCommand();
    const prepared = prepareHistoricalAmbiguityCompatibilityWrite(command);
    expect(verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared)).toBe(prepared);
    expect(prepared.scope).toBe("MY_S06_TARGET_ROLE_ONLY");
    expect(prepared.command).toEqual(command);
    for (const value of [
      prepared, prepared.command, prepared.command.source, prepared.command.source.passage,
      prepared.command.binding, prepared.command.resolution, prepared.command.resolution.historicalAlternatives,
    ]) expect(Object.isFrozen(value)).toBe(true);
    expect(Reflect.set(prepared.command.binding, "artifactKey", "other")).toBe(false);
    expect(Reflect.set(prepared.command.resolution.historicalAlternatives, "0", "ROLE_PARENT")).toBe(false);
    expect(Reflect.set(prepared.command.resolution, "reason", "changed")).toBe(false);
  });

  it("isolates receipt content from subsequent mutation of every caller-owned nested value", () => {
    const command = historicalCommand();
    const prepared = prepareHistoricalAmbiguityCompatibilityWrite(command);
    Reflect.set(command.source, "analyst", "GROK");
    Reflect.set(command.source.passage, "startVerse", 12);
    Reflect.set(command.binding, "artifactKey", "other");
    Reflect.set(command.resolution, "reason", "changed");
    Reflect.set(command.resolution.historicalAlternatives, "0", "ROLE_PARENT");
    expect(prepared.command).toEqual(historicalCommand());
    expect(verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared)).toBe(prepared);
  });

  it("structural payload validation alone confers no authority or source equivalence", () => {
    const resolution = validateHistoricalAmbiguityCompatibilityResolution({
      ...historicalCommand().resolution, reason: "Different historical claim",
    });
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(resolution));
    expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite({
      ...historicalCommand(), resolution,
    }), "Historical source mismatch: reason");
    const command = validateHistoricalAmbiguityCompatibilityCommand(historicalCommand());
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(command));
  });

  it.each([
    ["COMPAT-07: classification", { compatibilityClassification: "OTHER_HISTORICAL_COMPATIBILITY" }],
    ["COMPAT-10: field", { fieldCode: "ACTOR_ROLE" }],
    ["COMPAT-11: outcome", { historicalOutcome: "NOT_APPLICABLE" }],
    ["COMPAT-12: selected Concept", { historicalSelectedConcept: "ROLE_CHILD" }],
    ["COMPAT-13: zero alternatives", { historicalAlternatives: [] }],
    ["COMPAT-14: invented second alternative", { historicalAlternatives: ["ROLE_CHILD", "ROLE_PARENT"] }],
    ["reordered alternatives", { historicalAlternatives: ["ROLE_PARENT", "ROLE_CHILD"] }],
    ["wrong single alternative", { historicalAlternatives: ["ROLE_PARENT"] }],
    ["duplicate alternatives", { historicalAlternatives: ["ROLE_CHILD", "ROLE_CHILD"] }],
    ["empty alternative", { historicalAlternatives: [""] }],
    ["COMPAT-15: reason", { reason: "Changed reason" }],
    ["reason whitespace normalization", { reason: `${historicalCommand().resolution.reason} ` }],
    ["COMPAT-16: information loss", { informationLost: "Changed information loss" }],
    ["COMPAT-17: added premise", { addedPremise: "Added premise" }],
    ["added premise omitted", { addedPremise: undefined }],
    ["NONE is not missing", { addedPremise: null }],
    ["COMPAT-18: forced fit", { forcedFitWarning: "YES" }],
    ["NO is not missing", { forcedFitWarning: null }],
    ["COMPAT-19: proposal", { proposal: {} }],
    ["invented Resolution-level anchor", { textualAnchor: "Luke 15:28" }],
    ["missing anchor representation", { textualAnchor: undefined }],
    ["selected NONE is not unrecorded", { historicalSelectedConcept: null }],
    ["unsupported extension state", { extension: { historical: true } }],
    ["caller boolean", { historical: true }],
    ["ordinary discriminator", { kind: "NORMAL_MODERN_RESOLUTION" }],
    ["local Resolution label", { resolutionId: "TARGET_ROLE" }],
    ["empty Resolution namespace", { resolutionId: "resolution:" }],
  ] as const)("rejects historical payload mismatch: %s", (_, change) => {
    const command = historicalCommand();
    expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite({
      ...command, resolution: { ...command.resolution, ...change },
    }));
  });

  it.each([
    ["experiment", { experimentId: "FP-MVP-02B" }],
    ["later modern contract", { historicalContractId: "BRM-METHOD-B-FINGERPRINT-GENERATION-CONTRACT-V1.0" }],
    ["invented historical version", { historicalContractId: "FP-MVP-02A/V1.0" }],
    ["wrong recovered source", { sourceEvidenceId: "GROK-RECOVERED-SOURCE" }],
    ["analyst", { analyst: "GROK" }],
    ["Method", { methodCode: "METHOD_A" }],
    ["caller-created source hash", { sourceHash: "a".repeat(64) }],
    ["caller generator label", { generatorIdentity: "MY" }],
  ] as const)("COMPAT-20: rejects unsupported source identity: %s", (_, change) => {
    const command = historicalCommand();
    expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite({
      ...command, source: { ...command.source, ...change },
    }));
  });

  it.each([
    { bookCode: "Matt" }, { startChapter: 14 }, { startVerse: 12 },
    { endChapter: 16 }, { endVerse: 31 }, { canonicalLabel: "Luke 15:11-32" },
  ])("COMPAT-08: rejects wrong or unsupported Passage identity: %j", (change) => {
    const command = historicalCommand();
    expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite({
      ...command, source: {
        ...command.source, passage: { ...command.source.passage, ...change },
      },
    }));
  });

  it.each([
    ["COMPAT-09: Step label", { stepLabel: "S05" }],
    ["Step order", { stepOrder: 5 }],
    ["Step source range", { sourceRange: "Luke 15:27" }],
    ["local Step ID", { stepId: "S06" }],
    ["empty Step namespace", { stepId: "step:" }],
    ["empty key", { artifactKey: "" }],
    ["whitespace key", { artifactKey: "\t " }],
    ["missing key", { artifactKey: undefined }],
    ["synthetic Revision 2", { revisionNumber: 2 }],
    ["missing revision expectation", { revisionNumber: undefined }],
    ["invented parent", { parentRevisionId: "revision:invented" }],
    ["invented supersedes", { supersedesRevisionId: "revision:invented" }],
    ["unrecorded parent", { parentRevisionId: undefined }],
    ["unrecorded supersedes", { supersedesRevisionId: undefined }],
    ["invented durable revision", { revisionId: "revision:invented" }],
    ["invented durable Artifact", { artifactId: "artifact:invented" }],
  ] as const)("rejects initial-import binding mismatch: %s", (_, change) => {
    const command = historicalCommand();
    expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite({
      ...command, binding: { ...command.binding, ...change },
    }));
  });

  it("retains caller-supplied opaque keys and row IDs without allocating or inferring identity", () => {
    const command = historicalCommand();
    const binding = {
      ...command.binding, artifactKey: " opaque:'?;:[] ",
      stepId: "step:caller-supplied",
    };
    const resolution = { ...command.resolution, resolutionId: "resolution:caller-supplied" };
    const prepared = prepareHistoricalAmbiguityCompatibilityWrite({ ...command, binding, resolution });
    expect(prepared.command.binding).toEqual(binding);
    expect(prepared.command.resolution.resolutionId).toBe(resolution.resolutionId);
    expect(Object.keys(prepared.command.binding)).not.toContain("revisionId");
    expect(Object.keys(prepared.command.binding)).not.toContain("artifactId");
  });

  it("rejects sparse alternatives and accessors without executing caller code", () => {
    const command = historicalCommand();
    expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite({
      ...command, resolution: { ...command.resolution, historicalAlternatives: Array(1) },
    }));
    let calls = 0;
    const resolution = {
      ...command.resolution,
      get reason() { calls += 1; return command.resolution.reason; },
    };
    expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite({ ...command, resolution }));
    expect(calls).toBe(0);
  });
});

describe("prepared historical compatibility authority cannot be copied", () => {
  it.each([
    ["COMPAT-04: visible property copy", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) => ({
      scope: prepared.scope, command: prepared.command,
    })],
    ["COMPAT-05: TypeScript cast", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) =>
      ({ scope: prepared.scope, command: prepared.command } as PreparedHistoricalAmbiguityCompatibilityWrite)],
    ["object spread", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) => ({ ...prepared })],
    ["JSON round-trip", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) => JSON.parse(JSON.stringify(prepared))],
    ["Object.assign", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) => Object.assign({}, prepared)],
    ["prototype imitation", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) => Object.create(prepared)],
    ["all property descriptors", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) =>
      Object.create(Object.getPrototypeOf(prepared), Object.getOwnPropertyDescriptors(prepared))],
    ["frozen imitation", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) => Object.freeze({ ...prepared })],
    ["Proxy wrapper", (prepared: PreparedHistoricalAmbiguityCompatibilityWrite) => new Proxy(prepared, {})],
  ] as const)("rejects forged receipt: %s", (_, fabricate) => {
    const prepared = prepareHistoricalAmbiguityCompatibilityWrite(historicalCommand());
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(fabricate(prepared)),
      "Unauthorized prepared historical compatibility write object");
    expect(verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared)).toBe(prepared);
  });

  it.each([null, undefined, true, "MY", "HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY", {}, []])(
    "COMPAT-06: caller declaration alone does not establish authority: %j", (value) => {
      expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(value));
      expectValidationFailure(() => prepareHistoricalAmbiguityCompatibilityWrite(value));
    },
  );

  it("does not allow swapping payload/binding on a genuine receipt or borrowing its content as authority", () => {
    const prepared = prepareHistoricalAmbiguityCompatibilityWrite(historicalCommand());
    expect(Reflect.set(prepared, "command", historicalCommand())).toBe(false);
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared.command));
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite(prepared.command.resolution));
    expectValidationFailure(() => verifyPreparedHistoricalAmbiguityCompatibilityWrite({
      ...prepared, command: {
        ...prepared.command, binding: { ...prepared.command.binding, artifactKey: "other" },
      },
    }));
  });
});
