import { describe, expect, it } from "vitest";
import type {
  Assessment,
  BoundarySet,
  Evaluation,
  EvaluationBasis,
  EvaluationReference,
  MaterialUnresolvedSet,
  ResearchSemanticReference,
} from "../../../src/core/research/index.js";
import type { Observation } from "../../../src/core/research/index.js";
import type { Evidence } from "../../../src/core/evidence/index.js";

type AssertFalse<Value extends false> = Value;
type IsAssignable<From, To> = [From] extends [To] ? true : false;
type HasKey<Value, Key extends PropertyKey> = Key extends keyof Value
  ? true
  : false;

type EvaluationIsNotObservation = AssertFalse<
  IsAssignable<Evaluation, Observation>
>;
type EvaluationIsNotEvidence = AssertFalse<IsAssignable<Evaluation, Evidence>>;
type AssessmentIsNotEvaluation = AssertFalse<
  IsAssignable<Assessment, Evaluation>
>;
type AssessmentIsNotObservation = AssertFalse<
  IsAssignable<Assessment, Observation>
>;
type AssessmentIsNotEvidence = AssertFalse<
  IsAssignable<Assessment, Evidence>
>;
type BoundarySetIsDistinct = AssertFalse<
  IsAssignable<BoundarySet, MaterialUnresolvedSet>
>;
type AssessmentHasNoGovernanceField = AssertFalse<
  HasKey<Assessment, "governance">
>;
type AssessmentHasNoCurrentOrEffectiveField = AssertFalse<
  HasKey<Assessment, "current" | "effective">
>;
type AssessmentHasNoQualificationField = AssertFalse<
  HasKey<Assessment, "qualification" | "epistemicState">
>;
type EvaluationReferenceHasNoOwner = AssertFalse<
  HasKey<EvaluationReference, "researchRunId">
>;
type SemanticReferenceHasNoOwner = AssertFalse<
  HasKey<ResearchSemanticReference, "researchRunId">
>;
type EvaluationHasNoAssessmentField = AssertFalse<
  HasKey<Evaluation, "assessment">
>;

const target = { kind: "scripture-location", id: "target-1" } as const;
const evaluationReference = { evaluationId: "evaluation-1" } as const;

const evaluation: Evaluation = {
  id: "evaluation-1",
  researchRunId: "run-1",
  purpose: { statement: "Compare the selected material." },
  targetSet: { targets: [target] },
  scope: { statement: "The declared scope." },
  inputSet: {
    inputs: [
      {
        reference: { kind: "evidence", id: "evidence-1" },
        use: "input",
      },
    ],
  },
  plan: { status: "planned", content: "Original plan." },
  planAmendments: [{ content: "A later plan amendment." }],
  executionRecord: { status: "executed", details: "Execution record." },
  executionHistory: { operations: [], results: [], ambiguities: [], stops: [] },
  completion: { status: "completed" },
  outcomePackage: {
    outcomes: [{ statement: "The result contradicts the target." }],
  },
};

const assessment: Assessment = {
  id: "assessment-1",
  researchRunId: "run-2",
  subject: { references: [target] },
  evaluationBasis: { evaluations: [evaluationReference] },
  epistemicStatement: { statement: "A researcher-authored statement." },
  boundarySet: { kind: "boundary-set", items: ["A stated boundary."] },
  materialUnresolvedSet: {
    kind: "material-unresolved-set",
    items: ["A material unresolved matter."],
  },
};
const sameMeaningDifferentAssessmentId: Assessment = {
  ...assessment,
  id: "assessment-2",
};

const secondAssessmentBasis: EvaluationBasis = {
  evaluations: [evaluationReference, { evaluationId: "evaluation-2" }],
};
const plannedButNotEntered: Evaluation = {
  ...evaluation,
  id: "evaluation-2",
  plan: { status: "planned-but-not-entered", content: "Deferred plan." },
  executionRecord: null,
  completion: { status: "incomplete" },
  outcomePackage: null,
};
const notPlanned: Evaluation["plan"] = null;
const blockedPlan = { status: "blocked", content: "Not entered." };
const legallyStoppedPlan = { status: "legally-stopped", content: "Stopped." };
const notApplicablePlan = { status: "not-applicable", content: "N/A." };
const incompleteCompletion = { status: "incomplete" };
const sameMeaningDifferentId: Evaluation = {
  ...evaluation,
  id: "evaluation-2",
};

describe("Evaluation and Assessment semantic type boundary", () => {
  it("represents separate identities and one ResearchRun owner per record", () => {
    expect(evaluation.id).not.toBe(assessment.id);
    expect(sameMeaningDifferentId.id).not.toBe(evaluation.id);
    expect(sameMeaningDifferentId.inputSet).toEqual(evaluation.inputSet);
    expect(sameMeaningDifferentId.plan).toEqual(evaluation.plan);
    expect(sameMeaningDifferentAssessmentId.id).not.toBe(assessment.id);
    expect(sameMeaningDifferentAssessmentId.evaluationBasis).toEqual(
      assessment.evaluationBasis,
    );
    expect(evaluation.researchRunId).toBe("run-1");
    expect(assessment.researchRunId).toBe("run-2");
    expect(Object.keys(evaluation).filter((key) => key === "researchRunId"))
      .toHaveLength(1);
    expect(Object.keys(assessment).filter((key) => key === "researchRunId"))
      .toHaveLength(1);
  });

  it("represents Evaluation inputs, plan history, execution, completion, and outcomes independently", () => {
    expect(evaluation.inputSet.inputs).toHaveLength(1);
    expect(evaluation.plan?.status).toBe("planned");
    expect(evaluation.planAmendments).toHaveLength(1);
    expect(evaluation.executionRecord?.status).toBe("executed");
    expect(evaluation.outcomePackage?.outcomes[0]?.statement).toContain(
      "contradicts",
    );
    expect(evaluation.completion.status).toBe("completed");
  });

  it("represents adopted planning, execution, and completion distinctions without a closed status enum", () => {
    expect(notPlanned).toBeNull();
    expect(plannedButNotEntered.plan?.status).toBe("planned-but-not-entered");
    expect(plannedButNotEntered.executionRecord).toBeNull();
    expect(blockedPlan.status).toBe("blocked");
    expect(legallyStoppedPlan.status).toBe("legally-stopped");
    expect(notApplicablePlan.status).toBe("not-applicable");
    expect(incompleteCompletion.status).toBe("incomplete");
    expect(evaluation.executionRecord?.status).toBe("executed");
  });

  it("allows EvaluationBasis cardinality to vary without coupling Assessment identity", () => {
    expect(assessment.evaluationBasis.evaluations).toHaveLength(1);
    expect(secondAssessmentBasis.evaluations).toHaveLength(2);
    expect(secondAssessmentBasis.evaluations[0]).toEqual(evaluationReference);
  });

  it("keeps Assessment statements, boundaries, and unresolved matters separate", () => {
    expect(assessment.epistemicStatement.statement).toBeTruthy();
    expect(assessment.boundarySet.kind).toBe("boundary-set");
    expect(assessment.materialUnresolvedSet.kind).toBe(
      "material-unresolved-set",
    );
    expect(assessment).not.toHaveProperty("governance");
    expect(assessment).not.toHaveProperty("current");
    expect(assessment).not.toHaveProperty("effective");
    expect(assessment).not.toHaveProperty("qualification");
    expect(assessment).not.toHaveProperty("epistemicState");
  });

  it("keeps references separate from ownership and input use", () => {
    const input = evaluation.inputSet.inputs[0];
    expect(input?.reference).toEqual({ kind: "evidence", id: "evidence-1" });
    expect(input?.use).toBe("input");
    expect(input?.reference).not.toHaveProperty("researchRunId");
    expect(assessment.researchRunId).not.toBe("run-1");
  });

  it("does not nest or automatically construct an Assessment from Evaluation", () => {
    expect(evaluation).not.toHaveProperty("assessment");
    expect(assessment.evaluationBasis.evaluations[0]?.evaluationId).toBe(
      evaluation.id,
    );
  });
});
