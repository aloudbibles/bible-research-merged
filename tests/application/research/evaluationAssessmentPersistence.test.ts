import { describe, expect, expectTypeOf, it } from "vitest";
import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDataset,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistenceLoadResult,
  EvaluationAssessmentPersistencePort,
  EvaluationAssessmentPersistenceSaveResult,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import {
  validateAssessment,
  validateEvaluation,
} from "../../../src/core/research/index.js";
import type {
  Assessment,
  Evaluation,
  ResearchState,
} from "../../../src/core/research/index.js";

const context: ResearchState = {
  runs: [{ id: "run-1" }, { id: "run-2" }],
  observations: [],
};

function evaluation(overrides: Partial<Evaluation> = {}): Evaluation {
  return {
    id: "evaluation-1",
    researchRunId: "run-1",
    purpose: { statement: "  Examine the target without assuming support.\n" },
    targetSet: { targets: [{ kind: "observation", id: "observation-external" }] },
    scope: { statement: "Declared scope only." },
    inputSet: {
      inputs: [
        { reference: { kind: "assessment", id: "assessment-external" }, use: "comparison" },
        { reference: { kind: "evidence", id: "evidence-external" }, use: "input" },
      ],
    },
    plan: { status: "planned", content: "P0: Original plan." },
    planAmendments: [{ content: "P1: First amendment." }, { content: "P2: Second amendment." }],
    executionRecord: { status: "executed", details: "Retained execution summary." },
    executionHistory: {
      operations: [
        {
          kind: "transform-application",
          localId: "transform",
          definition: { id: "historical-transform", version: "0.1.0" },
          planning: { status: "planned" },
          execution: { status: "executed", details: "Historical deterministic execution." },
        },
        {
          kind: "composition-application",
          localId: "composition",
          definition: { id: "historical-composition", version: "0.2.0" },
          planning: { status: "not planned" },
          execution: { status: "executed", details: "Retained composition execution." },
        },
        {
          kind: "researcher-operation",
          localId: "judgment-operation",
          description: "Researcher examination, not a deterministic Transform.",
          planning: { status: "planned" },
          execution: { status: "executed", details: "Authored judgment." },
        },
      ],
      results: [
        { kind: "transform-result", localId: "negative", producedBy: "transform", outcome: "negative", content: "Mismatch." },
        { kind: "relation-result", localId: "relation", producedBy: "transform", outcome: "contradictory", content: "Contradicts the target." },
        { kind: "derived-relation-result", localId: "derived", producedBy: "composition", derivedFrom: ["relation"], outcome: "unresolved", content: "Retained alternative and coverage gap." },
        { kind: "researcher-judgment", localId: "judgment", producedBy: "judgment-operation", outcome: "unresolved", content: "Researcher-specific judgment." },
      ],
      ambiguities: [{ localId: "ambiguity", operationId: "transform", statement: "Material ambiguity." }],
      stops: [
        { localId: "stop", kind: "legal-stop", operationId: "composition", statement: "Legal stop, not Target rejection." },
        { localId: "blocked", kind: "blocked", operationId: null, statement: "Blocked prerequisite." },
      ],
    },
    completion: { status: "completed" },
    outcomePackage: {
      outcomes: [
        { statement: "The results strongly contradict the Target." },
        { statement: "Not applicable within an open Boundary." },
        { statement: "Unresolved alternatives and coverage gaps remain." },
      ],
    },
    ...overrides,
  };
}

function assessment(overrides: Partial<Assessment> = {}): Assessment {
  return {
    id: "assessment-1",
    researchRunId: "run-2",
    subject: { references: [{ kind: "assessment", id: "assessment-external" }] },
    evaluationBasis: { evaluations: [{ evaluationId: "evaluation-1" }] },
    epistemicStatement: { statement: "  Strong statement with unresolved limits.\n" },
    boundarySet: { kind: "boundary-set", items: ["Open Boundary."] },
    materialUnresolvedSet: { kind: "material-unresolved-set", items: ["Unresolved, not rejected."] },
    ...overrides,
  };
}

function dataset(
  evaluations: readonly Evaluation[] = [evaluation()],
  assessments: readonly Assessment[] = [assessment()],
): EvaluationAssessmentDataset {
  return {
    format: EVALUATION_ASSESSMENT_FORMAT,
    version: EVALUATION_ASSESSMENT_VERSION,
    evaluations,
    assessments,
  };
}

function expectInvalid(value: unknown, researchState = context): void {
  const result = validateEvaluationAssessmentDataset(value, researchState);
  expect(result.valid).toBe(false);
  if (!result.valid) {
    expect(result.error.trim().length).toBeGreaterThan(0);
    expect(result).not.toHaveProperty("value");
  }
}

describe("Evaluation/Assessment durability repository boundary", () => {
  it("preserves the complete accepted semantic payload without filtering or flattening", () => {
    const source = dataset();
    const result = validateEvaluationAssessmentDataset(source, context);
    expect(result).toEqual({ valid: true, value: source });
    if (!result.valid) throw new Error(result.error);
    expect(result.value).not.toBe(source);
    expect(result.value.evaluations[0]).not.toBe(source.evaluations[0]);
    expect(result.value.evaluations[0]?.executionHistory).toEqual(source.evaluations[0]?.executionHistory);
    expect(result.value.evaluations[0]?.plan?.content).toBe("P0: Original plan.");
    expect(result.value.evaluations[0]?.planAmendments.map((amendment) => amendment.content)).toEqual([
      "P1: First amendment.", "P2: Second amendment.",
    ]);
    expect(result.value.evaluations[0]?.inputSet.inputs[0]?.reference.kind).toBe("assessment");
    expect(result.value.assessments[0]?.researchRunId).toBe("run-2");
    expect(result.value.assessments[0]?.evaluationBasis.evaluations).toEqual([{ evaluationId: "evaluation-1" }]);
    expect(Object.isFrozen(result.value)).toBe(true);
    expect(Object.isFrozen(result.value.evaluations)).toBe(true);
    expect(Object.isFrozen(result.value.assessments)).toBe(true);
    expect(Object.isFrozen(result.value.evaluations[0]?.executionHistory.results)).toBe(true);
    expect(Object.isFrozen(result.value.assessments[0]?.boundarySet.items)).toBe(true);
    expect(Object.isFrozen(source)).toBe(false);
  });

  it("carries retained history through the decoded load-result representation without claiming reload proof", () => {
    const decoded: EvaluationAssessmentPersistenceLoadResult = { status: "decoded", dataset: dataset() };
    const result = validateEvaluationAssessmentDataset(decoded.dataset, context);
    expect(result).toEqual({ valid: true, value: decoded.dataset });
    if (!result.valid) throw new Error(result.error);
    expect(result.value.evaluations[0]?.executionHistory.operations[0]).toMatchObject({
      localId: "transform",
      definition: { id: "historical-transform", version: "0.1.0" },
    });
    expect(result.value.evaluations[0]?.executionHistory.results.map((record) => record.kind)).toEqual([
      "transform-result", "relation-result", "derived-relation-result", "researcher-judgment",
    ]);
    expect(result.value.evaluations[0]?.executionHistory.results[2]).toMatchObject({ derivedFrom: ["relation"] });
  });

  it("supports an empty dataset and Evaluation without any Assessment", () => {
    expect(validateEvaluationAssessmentDataset(dataset([], []), context).valid).toBe(true);
    expect(validateEvaluationAssessmentDataset(dataset([evaluation()], []), context).valid).toBe(true);
  });

  it("preserves distinct occurrences and Evaluation-local history identities", () => {
    const source = dataset(
      [evaluation(), evaluation({ id: "evaluation-2", researchRunId: "run-2" })],
      [assessment(), assessment({ id: "assessment-2" })],
    );
    expect(validateEvaluationAssessmentDataset(source, context)).toEqual({ valid: true, value: source });
  });

  it("preserves zero, one, and multiple EvaluationBasis references without new target lookup", () => {
    for (const evaluations of [[], [{ evaluationId: "evaluation-1" }], [
      { evaluationId: "evaluation-1" }, { evaluationId: "external-evaluation" },
    ]]) {
      const source = dataset([], [assessment({ evaluationBasis: { evaluations } })]);
      expect(validateEvaluationAssessmentDataset(source, context)).toEqual({ valid: true, value: source });
    }
  });

  it.each([
    "planned", "not planned", "executed", "planned but not entered", "blocked",
    "legally stopped", "not applicable", "completed", "incomplete", "researcher-defined-status",
  ])("preserves open status %s without closure or support inference", (status) => {
    const source = dataset([evaluation({
      plan: { status, content: "P0" },
      executionRecord: { status, details: "Retained record." },
      completion: { status },
    })], []);
    expect(validateEvaluationAssessmentDataset(source, context)).toEqual({ valid: true, value: source });
  });

  it("preserves null plan, execution, and outcome independently of completion", () => {
    const source = dataset([evaluation({
      plan: null, planAmendments: [], executionRecord: null, outcomePackage: null,
    })], []);
    expect(validateEvaluationAssessmentDataset(source, context)).toEqual({ valid: true, value: source });
  });

  it.each(["evaluations", "assessments"] as const)("rejects duplicate %s identities without salvaging", (key) => {
    const source = dataset();
    expectInvalid({ ...source, [key]: [...source[key], ...source[key]] });
  });

  it.each(["evaluation", "assessment"] as const)("resolves %s ownership only in the complete supplied context", (kind) => {
    const orphan = kind === "evaluation"
      ? dataset([evaluation({ researchRunId: "missing-run" })], [])
      : dataset([], [assessment({ researchRunId: "missing-run" })]);
    expectInvalid(orphan);
    expectInvalid(kind === "evaluation" ? dataset([evaluation()], []) : dataset([], [assessment()]), {
      runs: [], observations: [],
    });
  });

  it("rejects invalid contexts even for an empty dataset", () => {
    expectInvalid(dataset([], []), { runs: [{ id: "run-1" }, { id: "run-1" }], observations: [] });
    expectInvalid(dataset([], []), {
      runs: [], observations: [{ id: "observation", researchRunId: "missing", content: "Observed.", anchors: [] }],
    });
  });

  it("rejects malformed shapes, unsupported versions, and extra fields", () => {
    const source = dataset();
    for (const value of [
      null, undefined, [], "encoded", {}, { ...source, format: "Other" },
      { ...source, version: 2 }, { ...source, version: "1" },
      { ...source, evaluations: null }, { ...source, assessments: {} },
      { ...source, observations: [] }, { ...source, [Symbol("hidden")]: true },
    ]) expectInvalid(value);
    for (const key of Object.keys(source)) {
      expectInvalid(Object.fromEntries(Object.entries(source).filter(([field]) => field !== key)));
    }
  });

  it("rejects every missing Evaluation and Assessment field rather than defaulting it", () => {
    const source = dataset();
    for (const key of Object.keys(evaluation())) {
      const incomplete = Object.fromEntries(Object.entries(evaluation()).filter(([field]) => field !== key));
      expectInvalid({ ...source, evaluations: [incomplete] });
    }
    for (const key of Object.keys(assessment())) {
      const incomplete = Object.fromEntries(Object.entries(assessment()).filter(([field]) => field !== key));
      expectInvalid({ ...source, assessments: [incomplete] });
    }
  });

  it("reuses accepted validation for retained history, typed references, and judgment separation", () => {
    const original = evaluation();
    const malformed = [
      { ...original, inputSet: { inputs: [{ reference: { id: "untyped" }, use: "input" }] } },
      { ...original, executionHistory: { ...original.executionHistory, results: [
        ...original.executionHistory.results,
        { kind: "researcher-judgment", localId: "false-judgment", producedBy: "transform", outcome: "positive", content: "Wrong producer." },
      ] } },
      { ...original, executionHistory: { ...original.executionHistory, results: [
        { kind: "relation-result", localId: "false-result", producedBy: "judgment-operation", outcome: "positive", content: "Wrong producer." },
      ] } },
      { ...original, executionHistory: { ...original.executionHistory, results: [
        { kind: "derived-relation-result", localId: "derived", producedBy: "composition", derivedFrom: ["missing"], outcome: "unresolved", content: "Dangling relation." },
      ] } },
      { ...original, executionHistory: { ...original.executionHistory, operations: [
        { ...original.executionHistory.operations[0], definition: { id: "historical-transform" } },
      ] } },
    ];
    for (const record of malformed) {
      const core = validateEvaluation(record);
      expect(core.valid).toBe(false);
      expect(validateEvaluationAssessmentDataset({ ...dataset(), evaluations: [record] }, context)).toEqual(core);
    }
    const wrongAssessment = { ...assessment(), boundarySet: { kind: "material-unresolved-set", items: [] } };
    expect(validateEvaluationAssessmentDataset({ ...dataset(), assessments: [wrongAssessment] }, context))
      .toEqual(validateAssessment(wrongAssessment));
    expectInvalid({ ...dataset(), evaluations: [assessment()] });
    expectInvalid({ ...dataset(), assessments: [evaluation()] });
  });

  it("exposes only load/save with mechanical, explicit outcomes and no closure API", () => {
    expectTypeOf<keyof EvaluationAssessmentPersistencePort>().toEqualTypeOf<"load" | "save">();
    expectTypeOf<Parameters<EvaluationAssessmentPersistencePort["save"]>>().toEqualTypeOf<
      [unknown, ResearchState]
    >();
    expectTypeOf<ReturnType<EvaluationAssessmentPersistencePort["load"]>>().toEqualTypeOf<
      Promise<EvaluationAssessmentPersistenceLoadResult>
    >();
    expectTypeOf<ReturnType<EvaluationAssessmentPersistencePort["save"]>>().toEqualTypeOf<
      Promise<EvaluationAssessmentPersistenceSaveResult>
    >();
    const loadFailures: EvaluationAssessmentPersistenceLoadResult[] = [
      { status: "no-data" },
      { status: "malformed-or-invalid", error: "Invalid retained content." },
      { status: "unsupported-format", error: "Unsupported version." },
      { status: "storage-unavailable", error: "Unavailable." },
      { status: "read-failure", error: "Read failed." },
    ];
    expect(loadFailures.map((result) => result.status)).toEqual([
      "no-data", "malformed-or-invalid", "unsupported-format", "storage-unavailable", "read-failure",
    ]);
    const writeResults: EvaluationAssessmentPersistenceSaveResult[] = [
      { status: "acknowledged" },
      { status: "known-non-commit", kind: "invalid-dataset", error: "Invalid proposal." },
      { status: "known-non-commit", kind: "invalid-stored-state", error: "Invalid predecessor." },
      { status: "known-non-commit", kind: "storage-unavailable", error: "Unavailable." },
      { status: "known-non-commit", kind: "write-failure", error: "Not committed." },
      { status: "uncertain-outcome", error: "Completion not observed." },
    ];
    expect(writeResults.map((result) => result.status)).toEqual([
      "acknowledged", "known-non-commit", "known-non-commit", "known-non-commit", "known-non-commit", "uncertain-outcome",
    ]);
  });
});
