import { describe, expect, it } from "vitest";
import {
  validateAssessment,
  validateAssessmentInResearchRunContext,
  validateEvaluation,
  validateEvaluationInResearchRunContext,
  validateObservation,
  validateResearchState,
} from "../../../src/core/research/index.js";
import type {
  Assessment,
  Evaluation,
  ResearchState,
} from "../../../src/core/research/index.js";

function evaluation(overrides: Record<string, unknown> = {}): Evaluation {
  return {
    id: "evaluation-1",
    researchRunId: "run-1",
    purpose: { statement: "Compare the selected material." },
    targetSet: { targets: [{ kind: "observation", id: "observation-9" }] },
    scope: { statement: "The declared scope." },
    inputSet: {
      inputs: [
        { reference: { kind: "evidence", id: "evidence-1" }, use: "input" },
      ],
    },
    plan: { status: "planned", content: "Original plan." },
    planAmendments: [{ content: "A later amendment." }],
    executionRecord: { status: "executed", details: "Execution record." },
    executionHistory: { operations: [], results: [], ambiguities: [], stops: [] },
    completion: { status: "completed" },
    outcomePackage: {
      outcomes: [{ statement: "The result contradicts the target." }],
    },
    ...overrides,
  } as Evaluation;
}

function assessment(overrides: Record<string, unknown> = {}): Assessment {
  return {
    id: "assessment-1",
    researchRunId: "run-2",
    subject: { references: [{ kind: "evaluation", id: "evaluation-1" }] },
    evaluationBasis: { evaluations: [{ evaluationId: "evaluation-1" }] },
    epistemicStatement: { statement: "A researcher-authored statement." },
    boundarySet: { kind: "boundary-set", items: ["A stated boundary."] },
    materialUnresolvedSet: {
      kind: "material-unresolved-set",
      items: ["A material unresolved matter."],
    },
    ...overrides,
  } as Assessment;
}

function researchState(
  runIds: readonly string[],
  observations: ResearchState["observations"] = [],
): ResearchState {
  return { runs: runIds.map((id) => ({ id })), observations };
}

const context = researchState(["run-1", "run-2"]);

const observationShape = {
  id: "observation-1",
  researchRunId: "run-1",
  content: "An observation.",
  anchors: [],
};
const evidenceShape = {
  id: "evidence-1",
  observationId: "observation-1",
  establishingDecisionId: "decision-1",
};

const whitespace = ["", " ", "\n\t", "\u00a0", "\ufeff"];

describe("Evaluation structural validation", () => {
  it("accepts a valid Evaluation and returns a frozen copy preserving exact authored content", () => {
    const value = evaluation({
      id: " evaluation-1 ",
      purpose: { statement: "  exact purpose \n" },
    });
    const result = validateEvaluation(value);
    expect(result).toEqual({ valid: true, value });
    if (result.valid) {
      expect(result.value).not.toBe(value);
      expect(Object.isFrozen(value)).toBe(false);
      expect(result.value.id).toBe(" evaluation-1 ");
      expect(result.value.purpose.statement).toBe("  exact purpose \n");
      expect(Object.isFrozen(result.value)).toBe(true);
      expect(Object.isFrozen(result.value.targetSet.targets)).toBe(true);
      expect(Object.isFrozen(result.value.inputSet.inputs)).toBe(true);
      expect(Object.isFrozen(result.value.inputSet.inputs[0]?.reference)).toBe(
        true,
      );
      expect(Object.isFrozen(result.value.planAmendments)).toBe(true);
      expect(Object.isFrozen(result.value.outcomePackage?.outcomes)).toBe(true);
    }
  });

  it("accepts a completed Evaluation whose outcome contradicts its Target", () => {
    const result = validateEvaluation(evaluation());
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value.completion.status).toBe("completed");
      expect(result.value.outcomePackage?.outcomes[0]?.statement).toContain(
        "contradicts",
      );
    }
  });

  it("keeps status strings open and preserves PC-1 distinctions", () => {
    const cases: readonly Record<string, unknown>[] = [
      {
        plan: null,
        executionRecord: null,
        completion: { status: "incomplete" },
        outcomePackage: null,
      },
      {
        plan: { status: "planned-but-not-entered", content: "p" },
        executionRecord: null,
        outcomePackage: null,
      },
      { plan: { status: "blocked", content: "p" } },
      { plan: { status: "legally-stopped", content: "p" } },
      { plan: { status: "not-applicable", content: "p" } },
      { executionRecord: { status: "researcher-defined-status", details: "d" } },
      { completion: { status: "some-future-completion-state" } },
      { planAmendments: [] },
      { targetSet: { targets: [] }, inputSet: { inputs: [] } },
    ];
    for (const overrides of cases) {
      const value = evaluation(overrides);
      expect(validateEvaluation(value)).toEqual({ valid: true, value });
    }
  });

  it("represents not-planned and planned-but-not-entered as distinct valid records", () => {
    const notPlanned = validateEvaluation(
      evaluation({ plan: null, executionRecord: null }),
    );
    const notEntered = validateEvaluation(
      evaluation({
        plan: { status: "planned-but-not-entered", content: "p" },
        executionRecord: null,
      }),
    );
    expect(notPlanned.valid && notPlanned.value.plan).toBeNull();
    expect(notEntered.valid && notEntered.value.plan?.status).toBe(
      "planned-but-not-entered",
    );
    expect(notEntered.valid && notEntered.value.executionRecord).toBeNull();
  });

  it("validates plan, execution, completion, and outcome as separate representations", () => {
    const cases: readonly Record<string, unknown>[] = [
      { plan: null, executionRecord: { status: "executed", details: "d" } },
      { completion: { status: "completed" }, outcomePackage: null },
      { completion: { status: "completed" }, outcomePackage: { outcomes: [] } },
      {
        completion: { status: "incomplete" },
        outcomePackage: { outcomes: [{ statement: "Partial outcome." }] },
      },
      { executionRecord: null, completion: { status: "completed" } },
    ];
    for (const overrides of cases) {
      const value = evaluation(overrides);
      expect(validateEvaluation(value)).toEqual({ valid: true, value });
    }
  });

  it("preserves the original Plan separately from ordered amendments", () => {
    const value = evaluation({
      plan: { status: "planned", content: "Original plan." },
      planAmendments: [{ content: "First amendment." }, { content: "Second." }],
    });
    const result = validateEvaluation(value);
    expect(result.valid).toBe(true);
    if (result.valid) {
      expect(result.value.plan).toEqual({
        status: "planned",
        content: "Original plan.",
      });
      expect(result.value.planAmendments).toEqual([
        { content: "First amendment." },
        { content: "Second." },
      ]);
    }
  });

  it("rejects non-record values", () => {
    for (const value of [null, undefined, "evaluation", 1, []]) {
      expect(validateEvaluation(value).valid).toBe(false);
    }
  });

  it("rejects empty or whitespace Evaluation identity and owner", () => {
    for (const blank of whitespace) {
      expect(validateEvaluation(evaluation({ id: blank }))).toMatchObject({
        valid: false,
        error: expect.stringMatching(/non-whitespace id/u),
      });
      expect(
        validateEvaluation(evaluation({ researchRunId: blank })),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/owning researchRunId/u),
      });
    }
    expect(validateEvaluation(evaluation({ id: 7 })).valid).toBe(false);
    expect(validateEvaluation(evaluation({ researchRunId: null })).valid).toBe(
      false,
    );
  });

  it("rejects missing required payload components", () => {
    for (const key of [
      "id",
      "researchRunId",
      "purpose",
      "targetSet",
      "scope",
      "inputSet",
      "plan",
      "planAmendments",
      "executionRecord",
      "executionHistory",
      "completion",
      "outcomePackage",
    ]) {
      const value: Record<string, unknown> = { ...evaluation() };
      delete value[key];
      expect(validateEvaluation(value).valid).toBe(false);
    }
  });

  it("rejects malformed nested Evaluation payloads", () => {
    const malformed: readonly Record<string, unknown>[] = [
      { purpose: { statement: " " } },
      { purpose: "purpose" },
      { purpose: { statement: "p", extra: true } },
      { targetSet: { targets: "target" } },
      { targetSet: { targets: [], extra: [] } },
      { targetSet: [] },
      { scope: { statement: "" } },
      { scope: null },
      { inputSet: { inputs: null } },
      { inputSet: [] },
      { plan: undefined },
      { plan: { status: "planned" } },
      { plan: { status: " ", content: "p" } },
      { plan: { status: "planned", content: "" } },
      { plan: { status: "planned", content: "p", executed: true } },
      { planAmendments: null },
      { planAmendments: [{ content: "" }] },
      { planAmendments: [{ content: "a", replaces: 0 }] },
      { executionRecord: undefined },
      { executionRecord: { status: "executed" } },
      { executionRecord: { status: "", details: "d" } },
      { completion: null },
      { completion: { status: "" } },
      { completion: { status: "completed", supportsTarget: true } },
      { outcomePackage: undefined },
      { outcomePackage: { outcomes: [{ statement: "" }] } },
      { outcomePackage: { outcomes: "outcome" } },
      { outcomePackage: { outcomes: [], qualification: "qualified" } },
    ];
    for (const overrides of malformed) {
      expect(validateEvaluation(evaluation(overrides)).valid).toBe(false);
    }
  });

  it("rejects malformed semantic references", () => {
    const references: readonly unknown[] = [
      null,
      "evidence-1",
      { kind: "evidence" },
      { id: "evidence-1" },
      { kind: " ", id: "evidence-1" },
      { kind: "evidence", id: "" },
      { kind: "evidence", id: "evidence-1", researchRunId: "run-1" },
    ];
    for (const reference of references) {
      expect(
        validateEvaluation(evaluation({ targetSet: { targets: [reference] } })),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/ResearchSemanticReference/u),
      });
      expect(
        validateEvaluation(
          evaluation({ inputSet: { inputs: [{ reference, use: "input" }] } }),
        ),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/ResearchSemanticReference/u),
      });
    }
  });

  it("rejects malformed InputUse while keeping reference identity distinct from use", () => {
    const inputs: readonly unknown[] = [
      { kind: "evidence", id: "evidence-1" },
      { reference: { kind: "evidence", id: "evidence-1" } },
      { reference: { kind: "evidence", id: "evidence-1" }, use: " " },
      {
        reference: { kind: "evidence", id: "evidence-1" },
        use: "input",
        researchRunId: "run-1",
      },
    ];
    for (const input of inputs) {
      expect(
        validateEvaluation(evaluation({ inputSet: { inputs: [input] } })),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/EvaluationInputUse/u),
      });
    }
  });

  it("accepts open reference kinds and repeated references with different uses", () => {
    const value = evaluation({
      targetSet: { targets: [{ kind: "relation-result", id: "relation-1" }] },
      inputSet: {
        inputs: [
          { reference: { kind: "evidence", id: "evidence-1" }, use: "input" },
          { reference: { kind: "evidence", id: "evidence-1" }, use: "control" },
        ],
      },
    });
    expect(validateEvaluation(value)).toEqual({ valid: true, value });
  });

  it("rejects unauthorized extra fields", () => {
    for (const field of [
      "assessment",
      "governance",
      "evidence",
      "current",
      "supportsTarget",
    ]) {
      expect(
        validateEvaluation({ ...evaluation(), [field]: "value" }),
      ).toMatchObject({
        valid: false,
        error: "Evaluation must contain exactly the Evaluation fields.",
      });
    }
    expect(
      validateEvaluation({ ...evaluation(), [Symbol("hidden")]: true }).valid,
    ).toBe(false);
  });
});

describe("Assessment structural validation", () => {
  it("accepts a valid Assessment with separate boundary and unresolved sets", () => {
    const value = assessment();
    const result = validateAssessment(value);
    expect(result).toEqual({ valid: true, value });
    if (result.valid) {
      expect(result.value).not.toBe(value);
      expect(result.value.boundarySet.kind).toBe("boundary-set");
      expect(result.value.materialUnresolvedSet.kind).toBe(
        "material-unresolved-set",
      );
      expect(Object.isFrozen(result.value)).toBe(true);
      expect(Object.isFrozen(result.value.subject.references)).toBe(true);
      expect(Object.isFrozen(result.value.evaluationBasis.evaluations)).toBe(
        true,
      );
      expect(Object.isFrozen(result.value.boundarySet.items)).toBe(true);
      expect(Object.isFrozen(result.value.materialUnresolvedSet.items)).toBe(
        true,
      );
    }
  });

  it("permits variable EvaluationBasis cardinality and independent identities", () => {
    for (const evaluations of [
      [],
      [{ evaluationId: "evaluation-1" }],
      [{ evaluationId: "evaluation-1" }, { evaluationId: "evaluation-2" }],
    ]) {
      const value = assessment({ evaluationBasis: { evaluations } });
      expect(validateAssessment(value)).toEqual({ valid: true, value });
    }
    const first = validateAssessment(assessment({ id: "assessment-1" }));
    const second = validateAssessment(assessment({ id: "assessment-2" }));
    expect(first.valid && second.valid).toBe(true);
    if (first.valid && second.valid) {
      expect(first.value.id).not.toBe(second.value.id);
      expect(first.value.evaluationBasis).toEqual(second.value.evaluationBasis);
    }
    expect(
      validateAssessment(
        assessment({ boundarySet: { kind: "boundary-set", items: [] } }),
      ).valid,
    ).toBe(true);
  });

  it("rejects empty or whitespace Assessment identity and owner", () => {
    for (const blank of whitespace) {
      expect(validateAssessment(assessment({ id: blank }))).toMatchObject({
        valid: false,
        error: expect.stringMatching(/non-whitespace id/u),
      });
      expect(
        validateAssessment(assessment({ researchRunId: blank })),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/owning researchRunId/u),
      });
    }
  });

  it("rejects missing or malformed required payload components", () => {
    for (const key of [
      "id",
      "researchRunId",
      "subject",
      "evaluationBasis",
      "epistemicStatement",
      "boundarySet",
      "materialUnresolvedSet",
    ]) {
      const value: Record<string, unknown> = { ...assessment() };
      delete value[key];
      expect(validateAssessment(value).valid).toBe(false);
    }
    const malformed: readonly Record<string, unknown>[] = [
      { subject: null },
      { subject: { references: null } },
      { subject: { references: [{ kind: "evaluation" }] } },
      { evaluationBasis: null },
      { evaluationBasis: { evaluations: "evaluation-1" } },
      { evaluationBasis: { evaluations: [], current: true } },
      { epistemicStatement: { statement: " " } },
      { epistemicStatement: { statement: "s", epistemicState: "settled" } },
    ];
    for (const overrides of malformed) {
      expect(validateAssessment(assessment(overrides)).valid).toBe(false);
    }
  });

  it("rejects malformed EvaluationReference", () => {
    for (const reference of [
      "evaluation-1",
      {},
      { evaluationId: " " },
      { evaluationId: "evaluation-1", researchRunId: "run-1" },
      { evaluationId: "evaluation-1", assessmentId: "assessment-1" },
    ]) {
      expect(
        validateAssessment(
          assessment({ evaluationBasis: { evaluations: [reference] } }),
        ),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/EvaluationReference/u),
      });
    }
  });

  it("rejects malformed BoundarySet and MaterialUnresolvedSet discriminators", () => {
    const boundaries: readonly unknown[] = [
      { kind: "material-unresolved-set", items: [] },
      { kind: "boundary", items: [] },
      { items: [] },
      { kind: "boundary-set" },
      { kind: "boundary-set", items: [" "] },
      { kind: "boundary-set", items: [], extra: true },
    ];
    for (const boundarySet of boundaries) {
      expect(validateAssessment(assessment({ boundarySet }))).toMatchObject({
        valid: false,
        error: expect.stringMatching(/BoundarySet/u),
      });
    }
    const unresolved: readonly unknown[] = [
      { kind: "boundary-set", items: [] },
      { kind: "unresolved", items: [] },
      { kind: "material-unresolved-set", items: [""] },
    ];
    for (const materialUnresolvedSet of unresolved) {
      expect(
        validateAssessment(assessment({ materialUnresolvedSet })),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/MaterialUnresolvedSet/u),
      });
    }
  });

  it("rejects Governance, current/effective, qualification, and supersession fields", () => {
    for (const field of [
      "governance",
      "current",
      "effective",
      "qualification",
      "epistemicState",
      "supersedes",
      "reconsiders",
      "evaluation",
    ]) {
      expect(
        validateAssessment({ ...assessment(), [field]: "value" }),
      ).toMatchObject({
        valid: false,
        error: "Assessment must contain exactly the Assessment fields.",
      });
    }
  });
});

describe("Semantic record distinctions", () => {
  it("does not accept one semantic record shape as another", () => {
    expect(validateEvaluation(assessment()).valid).toBe(false);
    expect(validateAssessment(evaluation()).valid).toBe(false);
    for (const shape of [observationShape, evidenceShape]) {
      expect(validateEvaluation(shape).valid).toBe(false);
      expect(validateAssessment(shape).valid).toBe(false);
    }
    expect(validateObservation(evaluation()).valid).toBe(false);
    expect(validateObservation(assessment()).valid).toBe(false);
  });

  it("does not nest an Assessment in an Evaluation or an Evaluation in an Assessment", () => {
    expect(
      validateEvaluation({ ...evaluation(), assessment: assessment() }).valid,
    ).toBe(false);
    expect(
      validateAssessment({
        ...assessment(),
        evaluationBasis: { evaluations: [evaluation()] },
      }).valid,
    ).toBe(false);
  });
});

describe("ResearchRun ownership-context validation", () => {
  it("accepts records whose distinct owners exist in the supplied context", () => {
    expect(
      validateEvaluationInResearchRunContext(evaluation(), context),
    ).toEqual({ valid: true, value: evaluation() });
    expect(
      validateAssessmentInResearchRunContext(assessment(), context),
    ).toEqual({ valid: true, value: assessment() });
  });

  it("accepts an Evaluation with no Assessment relationship", () => {
    expect(
      validateEvaluationInResearchRunContext(
        evaluation({ id: "evaluation-unassessed" }),
        researchState(["run-1"]),
      ).valid,
    ).toBe(true);
  });

  it("does not resolve Target, Input, Subject, or EvaluationBasis references", () => {
    expect(
      validateEvaluationInResearchRunContext(
        evaluation({
          targetSet: { targets: [{ kind: "unknown-kind", id: "unknown" }] },
          inputSet: {
            inputs: [
              { reference: { kind: "evidence", id: "missing" }, use: "input" },
            ],
          },
        }),
        context,
      ).valid,
    ).toBe(true);
    expect(
      validateAssessmentInResearchRunContext(
        assessment({
          evaluationBasis: { evaluations: [{ evaluationId: "unknown" }] },
          subject: { references: [{ kind: "unknown-kind", id: "unknown" }] },
        }),
        context,
      ).valid,
    ).toBe(true);
  });

  it("rejects records whose owner is missing from the supplied context", () => {
    expect(
      validateEvaluationInResearchRunContext(
        evaluation(),
        researchState(["run-2"]),
      ),
    ).toEqual({
      valid: false,
      error:
        'Evaluation "evaluation-1" does not belong to an existing ResearchRun in the supplied context.',
    });
    expect(
      validateAssessmentInResearchRunContext(assessment(), researchState([])),
    ).toEqual({
      valid: false,
      error:
        'Assessment "assessment-1" does not belong to an existing ResearchRun in the supplied context.',
    });
    expect(
      validateEvaluationInResearchRunContext(
        evaluation({ researchRunId: " run-1 " }),
        context,
      ).valid,
    ).toBe(false);
  });

  it("never infers ownership from references or input use", () => {
    const owners = researchState(["run-referenced"]);
    expect(
      validateEvaluationInResearchRunContext(
        evaluation({
          researchRunId: "run-missing",
          targetSet: {
            targets: [{ kind: "research-run", id: "run-referenced" }],
          },
          inputSet: {
            inputs: [
              {
                reference: { kind: "research-run", id: "run-referenced" },
                use: "owner",
              },
            ],
          },
        }),
        owners,
      ).valid,
    ).toBe(false);
    expect(
      validateAssessmentInResearchRunContext(
        assessment({
          researchRunId: "run-missing",
          subject: {
            references: [{ kind: "research-run", id: "run-referenced" }],
          },
        }),
        owners,
      ).valid,
    ).toBe(false);
  });

  it("permits cross-Run references without transferring ownership", () => {
    const evaluationResult = validateEvaluationInResearchRunContext(
      evaluation({
        researchRunId: "run-1",
        inputSet: {
          inputs: [
            {
              reference: { kind: "assessment", id: "assessment-of-run-2" },
              use: "input",
            },
          ],
        },
      }),
      context,
    );
    expect(evaluationResult.valid && evaluationResult.value.researchRunId).toBe(
      "run-1",
    );
    const assessmentResult = validateAssessmentInResearchRunContext(
      assessment({
        researchRunId: "run-2",
        evaluationBasis: { evaluations: [{ evaluationId: "evaluation-1" }] },
      }),
      context,
    );
    expect(assessmentResult.valid && assessmentResult.value.researchRunId).toBe(
      "run-2",
    );
  });

  it("reports structural invalidity before owner resolution", () => {
    expect(
      validateEvaluationInResearchRunContext(
        evaluation({ id: " " }),
        researchState([]),
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/non-whitespace id/u),
    });
    expect(
      validateAssessmentInResearchRunContext(
        assessment({ boundarySet: null }),
        researchState([]),
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/BoundarySet/u),
    });
  });

  it("requires a complete valid ResearchState context without extending it", () => {
    const contexts: readonly unknown[] = [
      null,
      { runs: [{ id: "run-1" }] },
      { runs: null, observations: [] },
      { runs: [{ id: " " }], observations: [] },
      { runs: [{ id: "run-1" }, { id: "run-1" }], observations: [] },
      { runs: [{ id: "run-1" }], observations: [], evaluations: [] },
      { runs: [{ id: "run-1" }], observations: [], assessments: [] },
      {
        runs: [{ id: "run-1" }],
        observations: [{ ...observationShape, researchRunId: "run-missing" }],
      },
    ];
    for (const candidate of contexts) {
      expect(
        validateEvaluationInResearchRunContext(
          evaluation(),
          candidate as ResearchState,
        ),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/^ResearchRun context is invalid: /u),
      });
      expect(
        validateAssessmentInResearchRunContext(
          assessment({ researchRunId: "run-1" }),
          candidate as ResearchState,
        ).valid,
      ).toBe(false);
    }
    expect(
      validateEvaluationInResearchRunContext(
        evaluation(),
        researchState(["run-1"], [observationShape]),
      ).valid,
    ).toBe(true);
  });

  it("leaves frozen ResearchState and Observation validation unchanged", () => {
    expect(
      validateResearchState({
        runs: [{ id: "run-1" }],
        observations: [],
        evaluations: [],
      }).valid,
    ).toBe(false);
    expect(
      validateResearchState({
        runs: [{ id: "run-1" }],
        observations: [],
        assessments: [],
      }).valid,
    ).toBe(false);
    expect(validateResearchState(context)).toEqual({
      valid: true,
      value: context,
    });
  });
});
