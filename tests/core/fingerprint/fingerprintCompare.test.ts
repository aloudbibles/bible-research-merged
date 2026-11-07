import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import normalizationMap from "../../../src/core/fingerprint/normalization_map_v0.1.json";
import {
  FINGERPRINT_FIELDS,
  compareFingerprintRepresentations,
  compareFingerprintSteps,
  compareStateChangeSequences,
  normalizeFingerprintStep,
  normalizeFingerprintValue,
  validateFingerprintRepresentation,
} from "../../../src/core/fingerprint/fingerprintCompare";
import type {
  CandidateHeuristic,
  FingerprintField,
  RawFingerprintRepresentation,
  RawFingerprintStep,
} from "../../../src/core/fingerprint/fingerprintCompare";

function step(overrides: Partial<RawFingerprintStep> = {}): RawFingerprintStep {
  return {
    stepId: "S01",
    sourceRange: "Example 1:1",
    sourceSummary: "Source evidence",
    actorRole: "PERSON",
    action: "MOVE",
    target: "FATHER",
    stateChange: "SEPARATION",
    relationToPrevious: "START",
    normalizationRationale: "Coarse structural description",
    ...overrides,
  };
}

function representation(): RawFingerprintRepresentation {
  return {
    representationId: "example",
    passage: "Example 1:1-3",
    isPrimary: true,
    summary: "Three coarse steps",
    steps: [
      step(),
      step({ stepId: "S02", relationToPrevious: "THEN" }),
      step({ stepId: "S03", relationToPrevious: "RESPONSE" }),
    ],
  };
}

function profile(left: RawFingerprintStep, right: RawFingerprintStep) {
  return compareFingerprintSteps(normalizeFingerprintStep(left), normalizeFingerprintStep(right));
}

function fixture(name: string): RawFingerprintRepresentation {
  const value = JSON.parse(readFileSync(
    new URL(`./fixtures/${name}.json`, import.meta.url), "utf8",
  ));
  const result = validateFingerprintRepresentation(value.representations[0]);
  if (!result.valid) throw new Error(`${name}: ${result.error}`);
  return result.value;
}

describe("Fingerprint Schema V0.1 validation", () => {
  it("accepts a valid primary Representation without rewriting Raw text", () => {
    const raw = representation();
    expect(validateFingerprintRepresentation(raw)).toEqual({ valid: true, value: raw });
    const result = validateFingerprintRepresentation({
      ...raw, summary: "  unchanged \n",
    });
    expect(result).toMatchObject({ valid: true, value: { summary: "  unchanged \n" } });
  });

  it.each([
    "stepId", "sourceRange", "sourceSummary", ...FINGERPRINT_FIELDS, "normalizationRationale",
  ])("rejects a missing required Step field: %s", (field) => {
    const incomplete: Record<string, unknown> = { ...step() };
    delete incomplete[field];
    expect(validateFingerprintRepresentation({
      ...representation(), steps: [incomplete, ...representation().steps.slice(1)],
    })).toMatchObject({ valid: false, error: expect.stringContaining(field) });
  });

  it.each([undefined, null, "", " \t\n", 42, {}, []])(
    "rejects malformed or empty Step values (%j)", (value) => {
      expect(validateFingerprintRepresentation({
        ...representation(),
        steps: [{ ...step(), target: value }, ...representation().steps.slice(1)],
      }).valid).toBe(false);
    },
  );

  it("rejects the first Step without START and duplicate Step identities", () => {
    expect(validateFingerprintRepresentation({
      ...representation(),
      steps: [step({ relationToPrevious: "THEN" }), ...representation().steps.slice(1)],
    })).toMatchObject({ valid: false, error: expect.stringContaining("START") });
    expect(validateFingerprintRepresentation({
      ...representation(), steps: [step(), step(), step()],
    })).toMatchObject({ valid: false, error: expect.stringContaining("Duplicate") });
  });

  it("describes the first array Step regardless of its id, without requiring sequential ids", () => {
    const raw = {
      ...representation(),
      steps: [
        step({ stepId: "opening" }),
        step({ stepId: "S99", relationToPrevious: "THEN" }),
        step({ stepId: "closing", relationToPrevious: "RESPONSE" }),
      ],
    };
    expect(validateFingerprintRepresentation(raw)).toEqual({ valid: true, value: raw });
    expect(validateFingerprintRepresentation({
      ...raw,
      steps: [{ ...raw.steps[0], relationToPrevious: "THEN" }, ...raw.steps.slice(1)],
    })).toEqual({
      valid: false, error: "The first Step's relationToPrevious must be START.",
    });
  });

  it("projects only schema fields into validation and comparison Raw snapshots", () => {
    const extra = { nested: { value: "caller-owned" } };
    const raw = {
      ...representation(), extra,
      steps: [{ ...step(), extra }, ...representation().steps.slice(1)],
    };
    Object.defineProperty(raw, "unknownAccessor", {
      enumerable: true, get() { throw new Error("Unknown Representation field was read."); },
    });
    Object.defineProperty(raw.steps[0], "unknownAccessor", {
      enumerable: true, get() { throw new Error("Unknown Step field was read."); },
    });
    const validated = validateFingerprintRepresentation(raw);
    if (!validated.valid) throw new Error(validated.error);
    const result = compareFingerprintRepresentations(raw, raw);
    if (!result.valid) throw new Error(result.error);
    extra.nested.value = "later edit";
    for (const snapshot of [validated.value, result.value.left.raw, result.value.right.raw]) {
      expect(snapshot).toEqual(representation());
      expect(Object.keys(snapshot)).toEqual([
        "representationId", "passage", "isPrimary", "summary", "steps",
      ]);
      expect(Object.keys(snapshot.steps[0])).toEqual(Object.keys(step()));
      expect(Object.isFrozen(snapshot)).toBe(true);
      expect(Object.isFrozen(snapshot.steps)).toBe(true);
      expect(Object.isFrozen(snapshot.steps[0])).toBe(true);
    }
    expect(result.value.left.steps[0].raw).toEqual(step());
    expect(result.value.right.steps[0].raw).toEqual(step());
    expect(Object.isFrozen(extra)).toBe(false);
    expect(Object.isFrozen(extra.nested)).toBe(false);
  });

  it("captures each authorized Representation and Step accessor once before validation", () => {
    const expected = representation();
    const stepReads = new Map<keyof RawFingerprintStep, number>();
    const accessorStep = { ...expected.steps[0] };
    for (const field of Object.keys(accessorStep) as (keyof RawFingerprintStep)[]) {
      Object.defineProperty(accessorStep, field, {
        enumerable: true,
        get() {
          const count = (stepReads.get(field) ?? 0) + 1;
          stepReads.set(field, count);
          return count === 1 ? expected.steps[0][field] : "later value";
        },
      });
    }
    const accessorRepresentation = { ...expected,
      steps: [accessorStep, ...expected.steps.slice(1)] };
    const representationReads = new Map<keyof RawFingerprintRepresentation, number>();
    for (const field of Object.keys(expected) as (keyof RawFingerprintRepresentation)[]) {
      const captured = accessorRepresentation[field];
      Object.defineProperty(accessorRepresentation, field, {
        enumerable: true,
        get() {
          const count = (representationReads.get(field) ?? 0) + 1;
          representationReads.set(field, count);
          return count === 1 ? captured : null;
        },
      });
    }
    const result = validateFingerprintRepresentation(accessorRepresentation);
    expect(result).toEqual({ valid: true, value: expected });
    expect([...stepReads.values()]).toEqual(Array(9).fill(1));
    expect([...representationReads.values()]).toEqual(Array(5).fill(1));
    accessorStep.target;
    accessorRepresentation.summary;
    expect(result).toEqual({ valid: true, value: expected });
  });

  it("rejects captured invalid getter values without accepting later valid values", () => {
    let reads = 0;
    const raw = { ...step() };
    Object.defineProperty(raw, "target", {
      enumerable: true,
      get() { return ++reads === 1 ? "" : "FATHER"; },
    });
    expect(validateFingerprintRepresentation({
      ...representation(), steps: [raw, ...representation().steps.slice(1)],
    })).toMatchObject({ valid: false, error: expect.stringContaining("target") });
    expect(reads).toBe(1);
  });

  it.each(["representationId", "passage", "summary", "isPrimary", "steps"])(
    "rejects a missing Representation field: %s", (field) => {
      const incomplete: Record<string, unknown> = { ...representation() };
      delete incomplete[field];
      expect(validateFingerprintRepresentation(incomplete).valid).toBe(false);
    },
  );

  it.each([null, [], 12, { ...representation(), isPrimary: false },
    { ...representation(), steps: [step()] },
    { ...representation(), steps: Array.from({ length: 11 }, () => step()) }])(
    "rejects invalid Representation shape, primary flag or Step count", (value) => {
      expect(validateFingerprintRepresentation(value).valid).toBe(false);
    },
  );

  it("returns explicit side-specific comparison errors", () => {
    expect(compareFingerprintRepresentations(null, representation()))
      .toMatchObject({ valid: false, error: expect.stringContaining("Left:") });
    expect(compareFingerprintRepresentations(representation(), null))
      .toMatchObject({ valid: false, error: expect.stringContaining("Right:") });
  });
});

describe("Runtime normalization and field comparison", () => {
  it.each(FINGERPRINT_FIELDS)("accepts the supported runtime field %s", (field) => {
    expect(normalizeFingerprintValue(field, "UNMAPPED_VALUE")).toEqual({
      raw: "UNMAPPED_VALUE", normalized: "UNMAPPED_VALUE",
      state: "IDENTITY_FALLBACK", reason: null,
    });
  });

  it.each(["version", "derivedFrom", "unresolved", "nope", "constructor", "toString", "__proto__"])(
    "rejects the unsupported runtime field %s before consulting the map", (field) => {
      for (const raw of ["VALUE", null, undefined, ""]) {
        const normalize = () => normalizeFingerprintValue(field as FingerprintField, raw);
        expect(normalize).toThrow(TypeError);
        expect(normalize).toThrow(/unsupported.*field/i);
      }
    },
  );

  it("preserves and snapshots Raw Steps including provenance", () => {
    const raw = { ...step(), action: "RETURN_TO_FATHER" };
    const before = structuredClone(raw);
    const normalized = normalizeFingerprintStep(raw);
    expect(raw).toEqual(before);
    expect(normalized.raw).toEqual(before);
    expect(normalized.fields.action).toMatchObject({
      raw: "RETURN_TO_FATHER", normalized: "RETURN", state: "MAPPED",
    });
    raw.action = "later edit";
    expect(normalized.raw).toEqual(before);
    expect(Object.isFrozen(normalized.raw)).toBe(true);
  });

  it("ignores unknown Step properties during direct normalization", () => {
    const extra = { nested: { value: "caller-owned" } };
    const raw = { ...step(), extra };
    Object.defineProperty(raw, "unknownAccessor", {
      enumerable: true, get() { throw new Error("Unknown Step field was read."); },
    });
    const normalized = normalizeFingerprintStep(raw);
    extra.nested.value = "later edit";
    expect(normalized.raw).toEqual(step());
    expect(Object.keys(normalized.raw)).toEqual(Object.keys(step()));
    expect(Object.isFrozen(extra)).toBe(false);
  });

  it("uses one captured value for each Step accessor in Raw and normalized fields", () => {
    const expected = step();
    const raw = { ...expected };
    const reads = new Map<keyof RawFingerprintStep, number>();
    for (const field of Object.keys(expected) as (keyof RawFingerprintStep)[]) {
      Object.defineProperty(raw, field, {
        enumerable: true,
        get() {
          const count = (reads.get(field) ?? 0) + 1;
          reads.set(field, count);
          return count === 1 ? expected[field] : "later value";
        },
      });
    }
    const normalized = normalizeFingerprintStep(raw);
    expect(normalized).toEqual(normalizeFingerprintStep(expected));
    expect([...reads.values()]).toEqual(Array(9).fill(1));
    raw.target;
    expect(normalized.raw).toEqual(expected);
    expect(normalized.fields.target.raw).toBe(expected.target);
  });

  for (const field of FINGERPRINT_FIELDS) {
    it.each(Object.entries(normalizationMap[field]))(
      `maps the frozen ${field} alias %s to %s`, (raw, normalized) => {
        expect(normalizeFingerprintValue(field, raw)).toEqual({
          raw, normalized, state: "MAPPED", reason: null,
        });
      },
    );
  }

  it("matches unmapped identical FATHER targets through IDENTITY_FALLBACK", () => {
    expect(normalizeFingerprintValue("target", "FATHER")).toEqual({
      raw: "FATHER", normalized: "FATHER", state: "IDENTITY_FALLBACK", reason: null,
    });
    expect(profile(step(), step()).fields.target).toBe("MATCH");
    expect(profile(step(), step()).unresolvedFields).toEqual([]);
  });

  it.each(["toString", "constructor", "__proto__", " FATHER "])(
    "preserves unmapped strings exactly, including object-key names: %s", (raw) => {
      expect(normalizeFingerprintValue("target", raw)).toMatchObject({
        raw, normalized: raw, state: "IDENTITY_FALLBACK",
      });
    },
  );

  it.each([
    ["target", "FATHER_HOME", "DISTANT_PLACE"],
    ["stateChange", "DISPUTE_ADDRESSED", "NO_MAJOR_CHANGE"],
  ] satisfies [FingerprintField, string, string][])(
    "preserves explicit %s disagreement in both directions", (field, a, b) => {
      for (const [left, right] of [[a, b], [b, a]]) {
        const normalized = normalizeFingerprintValue(field, left);
        expect(normalized).toMatchObject({
          raw: left, normalized: left, state: "UNRESOLVED", reason: expect.any(String),
        });
        const result = profile(step({ [field]: left }), step({ [field]: right }));
        expect(result.fields[field]).toBe("UNRESOLVED");
        expect(result.matchCount).toBe(4);
        expect(result.heuristic).toBe("STRONG_CANDIDATE");
        expect(result.unresolvedFields).toEqual([field]);
      }
    },
  );

  it("does not treat identical conflict endpoints as disagreement (reference behavior)", () => {
    expect(profile(
      step({ target: "FATHER_HOME", stateChange: "DISPUTE_ADDRESSED" }),
      step({ target: "FATHER_HOME", stateChange: "DISPUTE_ADDRESSED" }),
    ).matchCount).toBe(5);
    expect(profile(step({ target: "FATHER_HOME" }), step({ target: "OTHER" })).fields.target)
      .toBe("DIFFERENT");
  });

  it("excludes both unresolved fields from the heuristic without suppressing other matches", () => {
    const result = profile(
      step({ target: "FATHER_HOME", stateChange: "DISPUTE_ADDRESSED" }),
      step({ target: "DISTANT_PLACE", stateChange: "NO_MAJOR_CHANGE" }),
    );
    expect(result.matchCount).toBe(3);
    expect(result.heuristic).toBe("CANDIDATE");
    expect(result.unresolvedFields).toEqual(["target", "stateChange"]);
  });

  it.each([undefined, null, "", " \t\n"])(
    "reports absent/empty values as MISSING without matching (%j)", (raw) => {
      expect(normalizeFingerprintValue("target", raw)).toEqual({
        raw, normalized: null, state: "MISSING", reason: null,
      });
      const empty = normalizeFingerprintStep(step({ target: "" }));
      expect(compareFingerprintSteps(empty, normalizeFingerprintStep(step())).fields.target)
        .toBe("MISSING");
      expect(compareFingerprintSteps(empty, empty).matchCount).toBe(4);
    },
  );

  it.each([
    [5, "VERY_STRONG_CANDIDATE"],
    [4, "STRONG_CANDIDATE"],
    [3, "CANDIDATE"],
    [2, "NO_AUTOMATIC_STEP_CANDIDATE"],
    [1, "NO_AUTOMATIC_STEP_CANDIDATE"],
    [0, "NO_AUTOMATIC_STEP_CANDIDATE"],
  ] satisfies [number, CandidateHeuristic][])(
    "uses exactly %i/5 matching fields for %s", (matches, heuristic) => {
      const other = { ...step() };
      for (const field of FINGERPRINT_FIELDS.slice(matches)) other[field] = "DIFFERENT_VALUE";
      const result = profile(step(), other);
      expect(result.matchCount).toBe(matches);
      expect(result.heuristic).toBe(heuristic);
      expect(Object.keys(result.fields)).toEqual(FINGERPRINT_FIELDS);
    },
  );
});

describe("Minimal ordered stateChange comparison", () => {
  function sequence(values: readonly string[]) {
    return values.map((stateChange) => normalizeFingerprintStep(step({ stateChange })));
  }

  it.each([
    [["SEVERE_DEPRIVATION", "RETURN"], ["DEPRIVATION", "RETURN_INITIATED"], ["DEPRIVATION", "RETURN"]],
    [["RETURN", "CONFLICT"], ["RETURN", "SEPARATION"], ["RETURN"]],
    [["RETURN"], ["CONFLICT"], []],
    [["RETURN", "CONFLICT"], ["RETURN"], ["RETURN"]],
    [[], ["RETURN"], []],
    [["RETURN"], [], []],
    [["", "RETURN"], ["", "RETURN"], []],
    [["DISPUTE_ADDRESSED"], ["NO_MAJOR_CHANGE"], []],
    [["DISPUTE_ADDRESSED"], ["DISPUTE_ADDRESSED"], ["DISPUTE_ADDRESSED"]],
  ])("reports the exact shared prefix of %j and %j", (a, b, expected) => {
    const result = compareStateChangeSequences(sequence(a), sequence(b));
    expect(result.sharedOrderedPrefix).toEqual(expected);
    expect(result.left).toHaveLength(a.length);
    expect(result.right).toHaveLength(b.length);
    expect(result.inversionDetermination).toBe("NOT_DETERMINED");
  });

  it("preserves unpaired Steps and both identities instead of silently truncating", () => {
    const left = representation();
    const right = { ...representation(), representationId: "other",
      steps: [...representation().steps, step({ stepId: "other-S04", relationToPrevious: "THEN" })] };
    const result = compareFingerprintRepresentations(left, right);
    if (!result.valid) throw new Error(result.error);
    expect(result.value.stepCorrespondences).toHaveLength(3);
    expect(result.value.unpairedLeftStepIds).toEqual([]);
    expect(result.value.unpairedRightStepIds).toEqual(["other-S04"]);
    expect(result.value.right.raw.steps).toHaveLength(4);
    expect(result.value.left.raw).toEqual(left);
    expect(result.value.right.raw).toEqual(right);
    expect(JSON.parse(JSON.stringify(result.value)).left.steps[0].fields.target)
      .toEqual({ raw: "FATHER", normalized: "FATHER", state: "IDENTITY_FALLBACK", reason: null });
  });

  function positionalRepresentation(ids: readonly string[]): RawFingerprintRepresentation {
    return {
      ...representation(),
      steps: ids.map((stepId, index) => step({
        stepId, action: stepId, stateChange: stepId,
        relationToPrevious: index === 0 ? "START" : "THEN",
      })),
    };
  }

  it("keeps a middle insertion positional instead of recovering semantic correspondences", () => {
    const result = compareFingerprintRepresentations(
      positionalRepresentation(["A", "B", "C"]),
      positionalRepresentation(["A", "X", "B", "C"]),
    );
    if (!result.valid) throw new Error(result.error);
    expect(result.value.stepCorrespondences.map((pair) => [pair.leftStepId, pair.rightStepId]))
      .toEqual([["A", "A"], ["B", "X"], ["C", "B"]]);
    expect(result.value.stepCorrespondences.map((pair) => pair.profile.fields.action))
      .toEqual(["MATCH", "DIFFERENT", "DIFFERENT"]);
    expect(result.value.unpairedLeftStepIds).toEqual([]);
    expect(result.value.unpairedRightStepIds).toEqual(["C"]);
    expect(result.value.sequence.sharedOrderedPrefix).toEqual(["A"]);
    expect(result.value.sequence.inversionDetermination).toBe("NOT_DETERMINED");
  });

  it("keeps reordering positional and stops the stateChange prefix at the first difference", () => {
    const result = compareFingerprintRepresentations(
      positionalRepresentation(["A", "B", "C"]),
      positionalRepresentation(["B", "A", "C"]),
    );
    if (!result.valid) throw new Error(result.error);
    expect(result.value.stepCorrespondences.map((pair) => [pair.leftStepId, pair.rightStepId]))
      .toEqual([["A", "B"], ["B", "A"], ["C", "C"]]);
    expect(result.value.stepCorrespondences.map((pair) => pair.profile.fields.action))
      .toEqual(["DIFFERENT", "DIFFERENT", "MATCH"]);
    expect(result.value.unpairedLeftStepIds).toEqual([]);
    expect(result.value.unpairedRightStepIds).toEqual([]);
    expect(result.value.sequence.sharedOrderedPrefix).toEqual([]);
    expect(result.value.sequence.inversionDetermination).toBe("NOT_DETERMINED");
  });
});

describe("Frozen FP-01 conversation fixtures and Python reference parity", () => {
  const hashes = {
    lev_grok: "686fced9b5b4e8f2cd88865257c4ba8e524ea251eeb1440d25a1a48c7afe1af4",
    lev_jk: "e91cccfb17f36b4067953afccddb6707ad61dc71c66e32ac0ab108d6eacdd015",
    lev_my: "18312b4edb85798223fe9e72795eadb39e29c08768f72e7b85a90b5623d8248e",
    luke_grok: "e7229512f87cf1d808c9ef3b0cf8fb30f8739b4d9c5bf8136bbddd4e8b42300e",
    luke_jk: "ecebe9e4e08df5dec27de5d152ef3d82f8e04e55e319bb901b67133b3c98fda9",
    luke_my: "4d030126cfdd89b4318b015b1cd7c66635b2ed3dd6cf50ee1f5e6878dd204295",
  };
  it.each(Object.entries(hashes))("preserves exact frozen bytes and RAW provenance: %s", (name, hash) => {
    const bytes = readFileSync(new URL(`./fixtures/${name}.json`, import.meta.url));
    expect(createHash("sha256").update(bytes).digest("hex")).toBe(hash);
    expect(JSON.parse(bytes.toString("utf8"))).toMatchObject({
      experiment: "FP-01", schemaVersion: "Fingerprint V0.1",
      submissionType: "RAW", normalizationApplied: false,
    });
  });

  it("preserves the exact Normalization Map V0.1 bytes", () => {
    const bytes = readFileSync(new URL(
      "../../../src/core/fingerprint/normalization_map_v0.1.json", import.meta.url,
    ));
    expect(createHash("sha256").update(bytes).digest("hex"))
      .toBe("54e1da8fe035d43623ae643b45632d5c43c74e14418655e0b2d0f1ca14f00d3f");
  });

  it.each([
    ["luke_jk", "luke_my", [5, 5, 5, 5, 5, 5], 6],
    ["luke_jk", "luke_grok", [4, 5, 5, 5, 5, 4], 5],
    ["luke_my", "luke_grok", [4, 5, 5, 5, 5, 4], 5],
    ["lev_jk", "lev_my", [5, 5, 5, 5, 5], 5],
    ["lev_jk", "lev_grok", [5, 5, 5, 5, 4], 5],
    ["lev_my", "lev_grok", [5, 5, 5, 5, 4], 5],
  ] satisfies [string, string, number[], number][])(
    "reproduces the frozen reference: %s vs %s", (leftName, rightName, counts, prefixLength) => {
      const left = fixture(leftName);
      const right = fixture(rightName);
      const before = structuredClone([left, right]);
      const result = compareFingerprintRepresentations(left, right);
      if (!result.valid) throw new Error(result.error);
      const report = result.value;
      expect([left, right]).toEqual(before);
      expect(report.left.raw).toEqual(left);
      expect(report.right.raw).toEqual(right);
      expect(report.stepCorrespondences.map((pair) => pair.profile.matchCount)).toEqual(counts);
      expect(report.unpairedLeftStepIds).toEqual([]);
      expect(report.unpairedRightStepIds).toEqual([]);
      for (const [index, pair] of report.stepCorrespondences.entries()) {
        for (const field of FINGERPRINT_FIELDS) {
          const expected = counts[index] === 5 ? "MATCH" :
            leftName.startsWith("luke") && index === 0 && field === "target" ? "UNRESOLVED" :
            leftName.startsWith("luke") && index === 5 && field === "stateChange" ? "UNRESOLVED" :
            leftName.startsWith("lev") && index === 4 && field === "target" ? "DIFFERENT" : "MATCH";
          expect(pair.profile.fields[field]).toBe(expected);
        }
        expect(pair.profile.heuristic).toBe(
          counts[index] === 5 ? "VERY_STRONG_CANDIDATE" : "STRONG_CANDIDATE",
        );
      }
      const expectedSequence = leftName.startsWith("luke")
        ? ["SEPARATION", "DEPRIVATION", "RETURN", "RESTORATION", "CONFLICT", "DISPUTE_ADDRESSED"]
        : ["RESOURCES_RESERVED", "DISHONESTY_RESTRAINED", "VULNERABLE_HARM_RESTRAINED",
          "JUST_TREATMENT_REQUIRED", "HOSTILITY_REPLACED"];
      expect(report.sequence.sharedOrderedPrefix).toEqual(expectedSequence.slice(0, prefixLength));
    },
  );
});
