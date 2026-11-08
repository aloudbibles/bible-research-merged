import { describe, expect, it } from "vitest";
import { FingerprintPersistenceError } from "../../../src/core/fingerprint/FingerprintPersistence.js";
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
} from "../../../src/core/fingerprint/fingerprintPersistenceValidation.js";
import { fingerprintFixture } from "../../platform/sqlite/fingerprintFixture.js";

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
