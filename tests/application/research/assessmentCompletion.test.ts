import { IDBFactory, IDBDatabase as FakeDatabase } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  closeEvaluation,
  completeAssessment,
  validateAssessment,
  validateAssessmentInResearchRunContext,
} from "../../../src/core/research/index.js";
import type {
  Assessment,
  Evaluation,
  EvaluationFormalClosure,
  ResearchState,
} from "../../../src/core/research/index.js";
import {
  decodeEvaluationAssessmentDataset,
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDataset,
  validateEvaluationAssessmentDatasetEvolution,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistencePort,
  EvaluationAssessmentPersistenceSaveResult,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import { AssessmentCompletionService } from "../../../src/application/research/AssessmentCompletionService.js";
import { EvaluationClosureService } from "../../../src/application/research/EvaluationClosureService.js";
import { IndexedDbEvaluationAssessmentPersistence } from "../../../src/platform/browser/IndexedDbEvaluationAssessmentPersistence.js";

const context: ResearchState = {
  runs: [{ id: "run-1" }, { id: "run-2" }, { id: "run-3" }],
  observations: [],
};
const databaseName = "bible-research-evaluation-assessment";
const storeName = "evaluation-assessment";

function evaluation(id = "evaluation-1", researchRunId = "run-1"): Evaluation {
  return {
    id,
    researchRunId,
    purpose: { statement: "  Examine candidate relation without assuming support.\n" },
    targetSet: { targets: [{ kind: "observation", id: "external-observation" }] },
    scope: { statement: "Declared canonical scope." },
    inputSet: {
      inputs: [
        { reference: { kind: "evidence", id: "external-evidence" }, use: "input" },
      ],
    },
    plan: { status: "planned", content: "P0: Original plan." },
    planAmendments: [{ content: "P1: Runtime amendment." }],
    executionRecord: { status: "executed", details: "Executed with contrary and unresolved material retained." },
    executionHistory: {
      operations: [
        {
          kind: "transform-application",
          localId: "transform",
          definition: { id: "historical-transform", version: "0.1.0" },
          planning: { status: "planned" },
          execution: { status: "executed", details: "Historical transform execution." },
        },
        {
          kind: "composition-application",
          localId: "composition",
          definition: { id: "historical-composition", version: "0.2.0" },
          planning: { status: "not-planned" },
          execution: { status: "executed", details: "Historical composition execution." },
        },
        {
          kind: "researcher-operation",
          localId: "researcher",
          description: "Researcher analytical comparison.",
          planning: { status: "planned" },
          execution: { status: "executed", details: "Authored researcher operation." },
        },
      ],
      results: [
        {
          kind: "transform-result",
          localId: "negative",
          producedBy: "transform",
          outcome: "contradiction",
          content: "Contradicts the candidate target.",
        },
        {
          kind: "relation-result",
          localId: "positive",
          producedBy: "transform",
          outcome: "positive",
          content: "Partial structural correspondence.",
        },
        {
          kind: "derived-relation-result",
          localId: "derived",
          producedBy: "composition",
          derivedFrom: ["positive"],
          outcome: "unresolved",
          content: "Composed relation leaves coverage gap.",
        },
        {
          kind: "researcher-judgment",
          localId: "judgment",
          producedBy: "researcher",
          outcome: "ambiguous",
          content: "Researcher judgment on competing structures.",
        },
      ],
      ambiguities: [
        { localId: "ambiguity", operationId: "transform", statement: "Open structural ambiguity." },
      ],
      stops: [
        { kind: "legal-stop", localId: "stop", operationId: null, statement: "Legal stop on out-of-scope branch." },
      ],
    },
    completion: { status: "completed" },
    outcomePackage: {
      outcomes: [
        { statement: "Retained contradiction against global target." },
        { statement: "Local correspondence holds within bounded scope." },
      ],
    },
  };
}

function closureDeclaration(record: Evaluation): EvaluationFormalClosure {
  const history = record.executionHistory;
  return {
    executionDisposition: "finished",
    noFurtherExecution: true,
    materialHistory: {
      complete: true,
      localIds: [
        ...history.operations,
        ...history.results,
        ...history.ambiguities,
        ...history.stops,
      ].map((item) => item.localId),
      outcomeStatements:
        record.outcomePackage?.outcomes.map((outcome) => outcome.statement) ?? [],
    },
  };
}

function closedEvaluation(id = "evaluation-1", researchRunId = "run-1"): Evaluation {
  const record = evaluation(id, researchRunId);
  const result = closeEvaluation(record, closureDeclaration(record), context);
  if (!result.valid) throw new Error(result.error);
  return result.value;
}

function assessment(overrides: Partial<Assessment> = {}): Assessment {
  return {
    id: "assessment-1",
    researchRunId: "run-2",
    subject: {
      references: [{ kind: "scripture-location", id: "subject-target-1" }],
    },
    evaluationBasis: {
      evaluations: [
        {
          evaluationId: "evaluation-1",
          resultLocalIds: ["negative", "positive", "derived", "judgment"],
        },
      ],
    },
    epistemicStatement: {
      statement: "  Definite local correspondence is maintained only within the stated boundary.\n",
    },
    boundarySet: {
      kind: "boundary-set",
      items: ["Applies only to chapters 1..50.", "Excludes cross-work lexical claims."],
    },
    materialUnresolvedSet: {
      kind: "material-unresolved-set",
      items: ["Global target contradiction remains unresolved."],
    },
    ...overrides,
  };
}

function completedAssessment(
  candidate = assessment(),
  evaluations: readonly Evaluation[] = [closedEvaluation()],
  researchState = context,
): Assessment {
  const result = completeAssessment(candidate, evaluations, researchState);
  if (!result.valid) throw new Error(result.error);
  return result.value;
}

function dataset(
  evaluations: readonly Evaluation[] = [closedEvaluation()],
  assessments: readonly Assessment[] = [],
): EvaluationAssessmentDataset {
  return {
    format: EVALUATION_ASSESSMENT_FORMAT,
    version: EVALUATION_ASSESSMENT_VERSION,
    evaluations,
    assessments,
  };
}

async function rawAccess(factory: IDBFactory, write?: unknown): Promise<unknown> {
  const database = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = factory.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(
        storeName,
        write === undefined ? "readonly" : "readwrite",
      );
      const store = transaction.objectStore(storeName);
      const request =
        write === undefined
          ? store.get("active-dataset")
          : store.put(write, "active-dataset");
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () =>
        reject(transaction.error ?? new Error("Raw transaction aborted."));
    });
  } finally {
    database.close();
  }
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Explicit Assessment completion and material basis discipline", () => {
  it("completes a valid Assessment with exact identity, owner, and five-part payload while keeping uncompleted Assessments distinct", () => {
    const closed = closedEvaluation();
    const uncompleted = assessment({ id: " assessment-1 " });
    expect(validateAssessment(uncompleted)).toEqual({
      valid: true,
      value: uncompleted,
    });
    expect(uncompleted).not.toHaveProperty("completion");

    const completed = completedAssessment(uncompleted, [closed]);
    const { completion, ...retained } = completed;
    expect(retained).toEqual(uncompleted);
    expect(completion).toEqual({ status: "completed" });
    expect(completed.id).toBe(" assessment-1 ");
    expect(completed.researchRunId).toBe("run-2");
    expect(completed.epistemicStatement.statement).toBe(
      "  Definite local correspondence is maintained only within the stated boundary.\n",
    );
    expect(uncompleted).not.toHaveProperty("completion");
    expect(Object.isFrozen(completed)).toBe(true);
    expect(Object.isFrozen(completed.completion)).toBe(true);
    expect(Object.isFrozen(completed.evaluationBasis.evaluations)).toBe(true);
    expect(
      Object.isFrozen(completed.evaluationBasis.evaluations[0]?.resultLocalIds),
    ).toBe(true);
    expect(Object.isFrozen(completed.boundarySet.items)).toBe(true);
    expect(Object.isFrozen(completed.materialUnresolvedSet.items)).toBe(true);
  });

  it("does not infer Assessment completion from open strings or Evaluation status, and requires formally closed Evaluation basis", () => {
    const unclosed = {
      ...evaluation(),
      completion: { status: "formally-closed" },
    };
    expect(unclosed.formalClosure).toBeUndefined();
    expect(
      completeAssessment(assessment(), [unclosed], context),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/requires formally closed Evaluation/u),
    });

    const candidateWithCompletedText = assessment({
      epistemicStatement: { statement: "completed" },
      boundarySet: { kind: "boundary-set", items: ["completed"] },
      materialUnresolvedSet: {
        kind: "material-unresolved-set",
        items: ["completed"],
      },
    });
    const validated = validateAssessment(candidateWithCompletedText);
    expect(validated.valid).toBe(true);
    if (validated.valid) {
      expect(validated.value.completion).toBeUndefined();
    }

    for (const invalidCompletion of [
      undefined,
      null,
      "completed",
      {},
      { status: "incomplete" },
      { status: "accepted" },
      { status: "completed", current: true },
      { status: "completed", winner: true },
    ]) {
      expect(
        validateAssessment({ ...assessment(), completion: invalidCompletion })
          .valid,
      ).toBe(false);
    }
  });

  it("supports one formally closed Evaluation serving as basis for multiple Assessments and one Assessment referencing multiple Evaluations", () => {
    const eval1 = closedEvaluation("evaluation-1", "run-1");
    const eval2 = closedEvaluation("evaluation-2", "run-3");

    const first = completedAssessment(
      assessment({
        id: "assessment-1",
        researchRunId: "run-2",
        evaluationBasis: { evaluations: [{ evaluationId: "evaluation-1" }] },
      }),
      [eval1, eval2],
    );
    const second = completedAssessment(
      assessment({
        id: "assessment-2",
        researchRunId: "run-3",
        subject: { references: [{ kind: "observation", id: "obs-2" }] },
        evaluationBasis: {
          evaluations: [
            {
              evaluationId: "evaluation-1",
              resultLocalIds: ["negative", "positive", "derived", "judgment"],
            },
            {
              evaluationId: "evaluation-2",
              resultLocalIds: ["negative", "positive", "derived", "judgment"],
            },
          ],
        },
      }),
      [eval1, eval2],
    );

    expect(first.id).toBe("assessment-1");
    expect(second.id).toBe("assessment-2");
    expect(first.evaluationBasis.evaluations).toEqual([
      { evaluationId: "evaluation-1" },
    ]);
    expect(second.evaluationBasis.evaluations.map((item) => item.evaluationId)).toEqual([
      "evaluation-1",
      "evaluation-2",
    ]);
  });

  it("keeps multiple Assessments with the same Subject or identical payloads distinct without winner selection or reconsideration inference", () => {
    const closed = closedEvaluation();
    const a1 = completedAssessment(assessment({ id: "assessment-1" }), [closed]);
    const a2 = completedAssessment(
      assessment({
        id: "assessment-2",
        epistemicStatement: {
          statement: "Competing judgment: evidence remains insufficient to maintain correspondence.",
        },
      }),
      [closed],
    );
    const a3 = completedAssessment(assessment({ id: "assessment-3" }), [closed]);

    expect(a1.subject).toEqual(a2.subject);
    expect(a1.subject).toEqual(a3.subject);
    expect(a1.epistemicStatement).toEqual(a3.epistemicStatement);
    expect(new Set([a1.id, a2.id, a3.id]).size).toBe(3);
    for (const record of [a1, a2, a3]) {
      expect(record).not.toHaveProperty("winner");
      expect(record).not.toHaveProperty("current");
      expect(record).not.toHaveProperty("effective");
      expect(record).not.toHaveProperty("governance");
      expect(record).not.toHaveProperty("reconsiders");
      expect(record).not.toHaveProperty("supersedes");
    }
  });

  it("preserves strong/definite EpistemicStatement with non-empty BoundarySet and non-empty MaterialUnresolvedSet without converting unresolved material to rejection", () => {
    const closed = closedEvaluation();
    const strongWithOpenLimits = completedAssessment(
      assessment({
        epistemicStatement: {
          statement: "Definite local structural alignment is established for the examined pair.",
        },
        boundarySet: {
          kind: "boundary-set",
          items: ["Bounded to the canonical chapter pair.", "Does not extend to verse-level claims."],
        },
        materialUnresolvedSet: {
          kind: "material-unresolved-set",
          items: ["Whether the third candidate shares the same role remains unresolved."],
        },
      }),
      [closed],
    );

    expect(strongWithOpenLimits.completion).toEqual({ status: "completed" });
    expect(strongWithOpenLimits.boundarySet).toEqual({
      kind: "boundary-set",
      items: ["Bounded to the canonical chapter pair.", "Does not extend to verse-level claims."],
    });
    expect(strongWithOpenLimits.materialUnresolvedSet).toEqual({
      kind: "material-unresolved-set",
      items: ["Whether the third candidate shares the same role remains unresolved."],
    });

    const emptyUnresolvedAndBoundary = completedAssessment(
      assessment({
        id: "assessment-empty-sets",
        boundarySet: { kind: "boundary-set", items: [] },
        materialUnresolvedSet: { kind: "material-unresolved-set", items: [] },
      }),
      [closed],
    );
    expect(emptyUnresolvedAndBoundary.boundarySet.items).toEqual([]);
    expect(emptyUnresolvedAndBoundary.materialUnresolvedSet.items).toEqual([]);
  });

  it("prevents silent erasure of contrary Evaluation material from declared basis and rejects nonexistent, non-result, duplicate, or cross-Evaluation subordinate references", () => {
    const eval1 = closedEvaluation("evaluation-1", "run-1");
    const eval2Base = evaluation("evaluation-2", "run-1");
    const eval2Unclosed: Evaluation = {
      ...eval2Base,
      executionHistory: {
        ...eval2Base.executionHistory,
        results: [
          ...eval2Base.executionHistory.results,
          {
            kind: "relation-result",
            localId: "eval2-only",
            producedBy: "transform",
            outcome: "positive",
            content: "Result present only in evaluation-2.",
          },
        ],
      },
    };
    const eval2ClosedResult = closeEvaluation(
      eval2Unclosed,
      closureDeclaration(eval2Unclosed),
      context,
    );
    if (!eval2ClosedResult.valid) throw new Error(eval2ClosedResult.error);
    const eval2 = eval2ClosedResult.value;

    // Omitting contrary ("negative"), unresolved ("derived"), or ambiguous ("judgment") results fails.
    for (const badResultIds of [
      ["positive"],
      ["positive", "derived", "judgment"],
      ["negative", "positive", "derived"],
      ["positive", "negative", "derived", "judgment"],
      [],
    ]) {
      expect(
        completeAssessment(
          assessment({
            evaluationBasis: {
              evaluations: [
                { evaluationId: "evaluation-1", resultLocalIds: badResultIds },
              ],
            },
          }),
          [eval1, eval2],
          context,
        ),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/cannot omit or reorder retained Evaluation results/u),
      });
    }

    // Nonexistent Evaluation reference fails.
    expect(
      completeAssessment(
        assessment({
          evaluationBasis: { evaluations: [{ evaluationId: "missing-evaluation" }] },
        }),
        [eval1],
        context,
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/nonexistent Evaluation/u),
    });

    // Empty EvaluationBasis fails for completed Assessment.
    expect(
      completeAssessment(
        assessment({ evaluationBasis: { evaluations: [] } }),
        [eval1],
        context,
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/requires at least one Evaluation/u),
    });

    // Duplicate Evaluation references fail.
    expect(
      completeAssessment(
        assessment({
          evaluationBasis: {
            evaluations: [
              { evaluationId: "evaluation-1" },
              { evaluationId: "evaluation-1" },
            ],
          },
        }),
        [eval1],
        context,
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/duplicate Evaluation reference/u),
    });

    // Nonexistent or non-result subordinate localIds (e.g. operation, ambiguity, stop, or other Evaluation's result) fail.
    for (const invalidLocalId of [
      "nonexistent-result",
      "transform",
      "ambiguity",
      "stop",
      "eval2-only",
    ]) {
      expect(
        completeAssessment(
          assessment({
            evaluationBasis: {
              evaluations: [
                {
                  evaluationId: "evaluation-1",
                  resultLocalIds: ["negative", "positive", "derived", invalidLocalId],
                },
              ],
            },
          }),
          [eval1, eval2],
          context,
        ),
      ).toMatchObject({
        valid: false,
        error: expect.stringMatching(/nonexistent or non-result subordinate localId/u),
      });
    }

    // Duplicate subordinate result localIds fail.
    expect(
      completeAssessment(
        assessment({
          evaluationBasis: {
            evaluations: [
              {
                evaluationId: "evaluation-1",
                resultLocalIds: ["negative", "negative", "positive", "derived", "judgment"],
              },
            ],
          },
        }),
        [eval1],
        context,
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/duplicate subordinate result localId/u),
    });

    // Ambiguous unscoped resultLocalIds without evaluationId fails.
    expect(
      completeAssessment(
        assessment({
          evaluationBasis: {
            evaluations: [{ resultLocalIds: ["negative"] } as unknown as { evaluationId: string }],
          },
        }),
        [eval1],
        context,
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/EvaluationReference/u),
    });

    // Same localIds across two distinct Evaluations resolve deterministically per evaluationId.
    const combined = completedAssessment(
      assessment({
        id: "assessment-multi-eval-results",
        evaluationBasis: {
          evaluations: [
            {
              evaluationId: "evaluation-1",
              resultLocalIds: ["negative", "positive", "derived", "judgment"],
            },
            {
              evaluationId: "evaluation-2",
              resultLocalIds: [
                "negative",
                "positive",
                "derived",
                "judgment",
                "eval2-only",
              ],
            },
          ],
        },
      }),
      [eval1, eval2],
      context,
    );
    expect(combined.evaluationBasis.evaluations[0]?.resultLocalIds).toHaveLength(4);
    expect(combined.evaluationBasis.evaluations[1]?.resultLocalIds).toHaveLength(5);
  });

  it("preserves ResearchRun ownership across cross-Run references and rejects missing owners or invalid contexts", () => {
    const evalRun1 = closedEvaluation("evaluation-1", "run-1");
    const completedRun2 = completedAssessment(
      assessment({
        id: "assessment-cross-run",
        researchRunId: "run-2",
        subject: { references: [{ kind: "evaluation", id: "evaluation-1" }] },
        evaluationBasis: { evaluations: [{ evaluationId: "evaluation-1" }] },
      }),
      [evalRun1],
      context,
    );

    expect(evalRun1.researchRunId).toBe("run-1");
    expect(completedRun2.researchRunId).toBe("run-2");
    expect(completedRun2.evaluationBasis.evaluations[0]).not.toHaveProperty("researchRunId");

    expect(
      completeAssessment(
        assessment({ researchRunId: "missing-run" }),
        [evalRun1],
        context,
      ),
    ).toMatchObject({
      valid: false,
      error: expect.stringMatching(/does not belong to an existing ResearchRun/u),
    });
    expect(
      completeAssessment(assessment(), [evalRun1], { runs: [], observations: [] }).valid,
    ).toBe(false);
    expect(
       validateAssessmentInResearchRunContext(completedRun2, context),
    ).toEqual({ valid: true, value: completedRun2 });
  });

  it("requires the adopted minimum payload and rejects repeated completion, overwrite, append, reopening, and omission", () => {
    const closed = closedEvaluation();
    const completed = completedAssessment(assessment(), [closed]);

    // Repeated completion is rejected.
    expect(completeAssessment(completed, [closed], context)).toMatchObject({
      valid: false,
      error: expect.stringMatching(/already completed/u),
    });

    // Missing required payload fields are rejected.
    for (const key of [
      "id",
      "researchRunId",
      "subject",
      "evaluationBasis",
      "epistemicStatement",
      "boundarySet",
      "materialUnresolvedSet",
    ]) {
      const candidate: Record<string, unknown> = { ...assessment() };
      delete candidate[key];
      expect(completeAssessment(candidate, [closed], context).valid).toBe(false);
    }

    const original = dataset([closed], [completed]);
    const mutations: Assessment[] = [
      { ...completed, researchRunId: "run-1" },
      { ...completed, subject: { references: [] } },
      {
        ...completed,
        subject: {
          references: [
            ...completed.subject.references,
            { kind: "observation", id: "appended-subject" },
          ],
        },
      },
      {
        ...completed,
        evaluationBasis: { evaluations: [{ evaluationId: "evaluation-1" }] },
      },
      {
        ...completed,
        epistemicStatement: { statement: "Rewritten epistemic statement." },
      },
      {
        ...completed,
        boundarySet: {
          kind: "boundary-set",
          items: [...completed.boundarySet.items, "Appended boundary."],
        },
      },
      {
        ...completed,
        boundarySet: { kind: "boundary-set", items: [] },
      },
      {
        ...completed,
        materialUnresolvedSet: {
          kind: "material-unresolved-set",
          items: [...completed.materialUnresolvedSet.items, "Appended unresolved."],
        },
      },
      {
        ...completed,
        materialUnresolvedSet: { kind: "material-unresolved-set", items: [] },
      },
    ];
    const { completion: removedCompletion, ...reopened } = completed;
    expect(removedCompletion).toEqual({ status: "completed" });

    for (const mutated of [...mutations, reopened]) {
      expect(
        validateEvaluationAssessmentDatasetEvolution(
          original,
          dataset([closed], [mutated]),
          context,
        ).valid,
      ).toBe(false);
    }
    // Omitting a completed Assessment is rejected.
    expect(
      validateEvaluationAssessmentDatasetEvolution(
        original,
        dataset([closed], []),
        context,
      ).valid,
    ).toBe(false);

    // Adding a later completed Assessment with a new identity succeeds without mutating the prior one.
    const later = completedAssessment(
      assessment({
        id: "assessment-later",
        epistemicStatement: { statement: "Later independent epistemic judgment." },
      }),
      [closed],
    );
    const evolved = validateEvaluationAssessmentDatasetEvolution(
      original,
      dataset([closed], [completed, later]),
      context,
    );
    expect(evolved.valid).toBe(true);
    if (evolved.valid) {
      expect(evolved.value.assessments[0]).toEqual(completed);
      expect(evolved.value.assessments[1]).toEqual(later);
    }
  });

  it("reads input properties deterministically and rejects hostile getter accessors", () => {
    const closed = closedEvaluation();
    let reads = 0;
    const hostileCompletion = {};
    Object.defineProperty(hostileCompletion, "status", {
      enumerable: true,
      get() {
        reads += 1;
        return reads === 1 ? "completed" : "incomplete";
      },
    });
    const validated = validateAssessment({
      ...assessment(),
      completion: hostileCompletion,
    });
    expect(validated.valid).toBe(true);
    if (validated.valid) {
      expect(validated.value.completion).toEqual({ status: "completed" });
    }

    let basisReads = 0;
    const hostileCandidate = { ...assessment() };
    Object.defineProperty(hostileCandidate, "completion", {
      enumerable: true,
      get() {
        basisReads += 1;
        return basisReads === 1 ? undefined : { status: "completed" };
      },
    });
    expect(completeAssessment(hostileCandidate, [closed], context).valid).toBe(false);
  });
});

describe("Actual IndexedDB Assessment completion, durability, and reload", () => {
  it("completes, persists, and reloads a completed Assessment through fresh adapter and service instances", async () => {
    const factory = new IDBFactory();
    const eval1 = closedEvaluation("evaluation-1", "run-1");
    const eval2 = closedEvaluation("evaluation-2", "run-3");
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    expect(await adapter.save(dataset([eval1, eval2], []), context)).toEqual({
      status: "acknowledged",
    });

    const service = new AssessmentCompletionService(adapter);
    expect((await service.reload(context)).status).toBe("loaded");

    const candidate = assessment({
      id: "assessment-durable-1",
      researchRunId: "run-2",
      evaluationBasis: {
        evaluations: [
          {
            evaluationId: "evaluation-1",
            resultLocalIds: ["negative", "positive", "derived", "judgment"],
          },
          { evaluationId: "evaluation-2" },
        ],
      },
    });
    const result = await service.complete(candidate, context);
    expect(result).toEqual({
      status: "completed",
      assessment: completedAssessment(candidate, [eval1, eval2]),
    });

    const freshAdapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const freshService = new AssessmentCompletionService(freshAdapter);
    const reloaded = await freshService.reload(context);
    const expectedDataset = dataset(
      [eval1, eval2],
      [completedAssessment(candidate, [eval1, eval2])],
    );
    expect(reloaded).toEqual({ status: "loaded", dataset: expectedDataset });

    if (reloaded.status !== "loaded") throw new Error("Expected loaded dataset.");
    const reloadedAssessment = reloaded.dataset.assessments[0]!;
    expect(reloadedAssessment.id).toBe("assessment-durable-1");
    expect(reloadedAssessment.researchRunId).toBe("run-2");
    expect(reloadedAssessment.subject).toEqual(candidate.subject);
    expect(reloadedAssessment.evaluationBasis).toEqual(candidate.evaluationBasis);
    expect(reloadedAssessment.epistemicStatement).toEqual(candidate.epistemicStatement);
    expect(reloadedAssessment.boundarySet).toEqual(candidate.boundarySet);
    expect(reloadedAssessment.materialUnresolvedSet).toEqual(
      candidate.materialUnresolvedSet,
    );
    expect(reloadedAssessment.completion).toEqual({ status: "completed" });
    expect(reloaded.dataset.evaluations[0]?.researchRunId).toBe("run-1");
    expect(reloaded.dataset.evaluations[1]?.researchRunId).toBe("run-3");

    // Repeated completion of the same identity after reload is rejected.
    expect((await freshService.complete("assessment-durable-1", context)).status).toBe(
      "invalid",
    );
    expect((await freshService.complete(candidate, context)).status).toBe("invalid");

    // EvaluationClosureService also reloads the combined dataset cleanly.
    const closureService = new EvaluationClosureService(
      new IndexedDbEvaluationAssessmentPersistence(factory),
    );
    expect(await closureService.reload(context)).toEqual({
      status: "loaded",
      dataset: expectedDataset,
    });
  });

  it("supports completing an existing uncompleted Assessment in the loaded dataset by id without rewriting its content", async () => {
    const factory = new IDBFactory();
    const closed = closedEvaluation();
    const uncompleted = assessment({ id: "assessment-preloaded" });
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    expect(await adapter.save(dataset([closed], [uncompleted]), context)).toEqual({
      status: "acknowledged",
    });

    const service = new AssessmentCompletionService(adapter);
    await service.reload(context);

    // Attempting to complete with modified content under the same ID fails.
    expect(
      (
        await service.complete(
          {
            ...uncompleted,
            epistemicStatement: { statement: "Changed before completion." },
          },
          context,
        )
      ).status,
    ).toBe("invalid");

    // Completing the existing uncompleted Assessment by ID succeeds.
    const completed = await service.complete("assessment-preloaded", context);
    expect(completed).toEqual({
      status: "completed",
      assessment: completedAssessment(uncompleted, [closed]),
    });

    const reloaded = await new AssessmentCompletionService(
      new IndexedDbEvaluationAssessmentPersistence(factory),
    ).reload(context);
    expect(reloaded).toEqual({
      status: "loaded",
      dataset: dataset([closed], [completedAssessment(uncompleted, [closed])]),
    });
  });

  it("isolates completed Assessment history from caller-owned reference mutations and freezes reloaded values", async () => {
    const factory = new IDBFactory();
    const closed = closedEvaluation();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(dataset([closed], []), context);

    const subjectRefs = [{ kind: "scripture-location", id: "subject-target-1" }];
    const resultIds = ["negative", "positive", "derived", "judgment"];
    const basisEvaluations = [
      { evaluationId: "evaluation-1", resultLocalIds: resultIds },
    ];
    const boundaryItems = ["Boundary 1."];
    const unresolvedItems = ["Unresolved 1."];
    const mutableCandidate = {
      id: "assessment-isolated",
      researchRunId: "run-2",
      subject: { references: subjectRefs },
      evaluationBasis: { evaluations: basisEvaluations },
      epistemicStatement: { statement: "Original epistemic statement." },
      boundarySet: { kind: "boundary-set" as const, items: boundaryItems },
      materialUnresolvedSet: {
        kind: "material-unresolved-set" as const,
        items: unresolvedItems,
      },
    };

    const expected = completedAssessment(mutableCandidate, [closed]);
    const service = new AssessmentCompletionService(adapter);
    await service.reload(context);
    const completionResult = await service.complete(mutableCandidate, context);
    expect(completionResult).toEqual({ status: "completed", assessment: expected });

    // Mutate all caller-owned references and arrays after completion.
    subjectRefs[0]!.id = "mutated-subject";
    subjectRefs.push({ kind: "observation", id: "injected" });
    resultIds[0] = "mutated-result";
    resultIds.push("injected-result");
    basisEvaluations[0]!.evaluationId = "mutated-eval";
    basisEvaluations.push({ evaluationId: "injected-eval", resultLocalIds: [] });
    mutableCandidate.epistemicStatement.statement = "Mutated statement.";
    boundaryItems[0] = "Mutated boundary.";
    boundaryItems.push("Injected boundary.");
    unresolvedItems[0] = "Mutated unresolved.";
    unresolvedItems.push("Injected unresolved.");

    const load = await new IndexedDbEvaluationAssessmentPersistence(factory).load();
    expect(load).toEqual({ status: "decoded", dataset: dataset([closed], [expected]) });
    if (load.status !== "decoded") throw new Error("Expected decoded dataset.");
    const loadedAssessment = load.dataset.assessments[0]!;
    expect(
      Reflect.set(loadedAssessment, "epistemicStatement", { statement: "Rewrite." }),
    ).toBe(false);
    expect(
      Reflect.set(loadedAssessment.boundarySet, "items", []),
    ).toBe(false);
    expect(
      Reflect.set(loadedAssessment.materialUnresolvedSet, "items", []),
    ).toBe(false);
    expect(
      Reflect.set(loadedAssessment.evaluationBasis, "evaluations", []),
    ).toBe(false);
    expect(
      Reflect.set(loadedAssessment.completion!, "status", "incomplete"),
    ).toBe(false);
  });

  it("preserves version-1 uncompleted Assessments without load-time rewrite and rejects completed Assessments in version 1", async () => {
    const factory = new IDBFactory();
    const unclosed = evaluation();
    const uncompleted = assessment({
      evaluationBasis: { evaluations: [{ evaluationId: "evaluation-1" }] },
    });
    const legacy = {
      format: EVALUATION_ASSESSMENT_FORMAT,
      version: 1 as const,
      evaluations: [unclosed],
      assessments: [uncompleted],
    };
    const raw = JSON.stringify(legacy);
    await rawAccess(factory, raw);

    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: legacy });
    expect(await rawAccess(factory)).toBe(raw);

    const closed = closedEvaluation();
    const completed = completedAssessment(uncompleted, [closed]);
    expect(
      decodeEvaluationAssessmentDataset({
        ...dataset([closed], [completed]),
        version: 1,
      }).valid,
    ).toBe(false);
    expect(
      validateEvaluationAssessmentDataset(
        {
          ...dataset([closed], [completed]),
          version: 1,
        },
        context,
      ).valid,
    ).toBe(false);
  });

  it("preserves acknowledged durable history on known non-commit (including real transaction abort)", async () => {
    const factory = new IDBFactory();
    const closed = closedEvaluation();
    const initial = dataset([closed], []);
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(initial, context);

    const service = new AssessmentCompletionService(adapter);
    await service.reload(context);

    const originalTransaction = FakeDatabase.prototype.transaction;
    let writeObserved = false;
    vi.spyOn(FakeDatabase.prototype, "transaction").mockImplementation(function (
      this: IDBDatabase,
      ...args
    ) {
      const transaction = originalTransaction.apply(this, args);
      if (args[1] === "readwrite") {
        const store = transaction.objectStore(storeName);
        const put = store.put.bind(store);
        vi.spyOn(store, "put").mockImplementation((value, key) => {
          const request = put(value, key);
          request.addEventListener("success", () => {
            writeObserved = true;
            transaction.abort();
          });
          return request;
        });
      }
      return transaction;
    });

    expect(await service.complete(assessment(), context)).toMatchObject({
      status: "known-non-commit",
      kind: "write-failure",
    });
    expect(writeObserved).toBe(true);
    expect(service.getSnapshot()).toEqual({ status: "ready", dataset: initial });
    vi.restoreAllMocks();
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: initial });
  });

  it("does not publish a newly durable completed Assessment on uncertain outcome and requires reload recovery", async () => {
    const factory = new IDBFactory();
    const closed = closedEvaluation();
    const initial = dataset([closed], []);
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(initial, context);

    const service = new AssessmentCompletionService(adapter);
    await service.reload(context);

    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let committed!: () => void;
    const commitObserved = new Promise<void>((resolve) => {
      committed = resolve;
    });
    const originalTransaction = FakeDatabase.prototype.transaction;
    vi.spyOn(FakeDatabase.prototype, "transaction").mockImplementation(function (
      this: IDBDatabase,
      ...args
    ) {
      const transaction = originalTransaction.apply(this, args);
      if (args[1] === "readwrite") {
        const add = transaction.addEventListener.bind(transaction);
        add("complete", committed);
        vi.spyOn(transaction, "addEventListener").mockImplementation(
          (type, listener, options) => {
            if (type !== "complete") add(type, listener, options);
          },
        );
      }
      return transaction;
    });

    const completing = service.complete(assessment(), context);
    await commitObserved;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await completing).toMatchObject({ status: "uncertain-outcome" });
    expect(service.getSnapshot()).toMatchObject({ status: "recovery-required" });
    expect((await service.complete(assessment({ id: "assessment-2" }), context)).status).toBe(
      "not-ready",
    );

    vi.restoreAllMocks();
    vi.useRealTimers();
    const expected = dataset([closed], [completedAssessment(assessment(), [closed])]);
    expect(await service.reload(context)).toEqual({
      status: "loaded",
      dataset: expected,
    });
  });

  it("serializes completion and reload operations and handles unexpected save exceptions as uncertain-outcome", async () => {
    const closed = closedEvaluation();
    let finish!: (value: EvaluationAssessmentPersistenceSaveResult) => void;
    const save = vi.fn(
      () =>
        new Promise<EvaluationAssessmentPersistenceSaveResult>((resolve) => {
          finish = resolve;
        }),
    );
    const port: EvaluationAssessmentPersistencePort = {
      load: async () => ({ status: "decoded", dataset: dataset([closed], []) }),
      save,
    };
    const service = new AssessmentCompletionService(port);
    expect((await service.complete(assessment(), context)).status).toBe("not-ready");
    await service.reload(context);

    const inFlight = service.complete(assessment(), context);
    expect(service.getSnapshot()).toEqual({
      status: "saving",
      dataset: dataset([closed], []),
    });
    expect((await service.reload(context)).status).toBe("busy");
    expect((await service.complete(assessment({ id: "other" }), context)).status).toBe(
      "busy",
    );
    finish({ status: "known-non-commit", kind: "write-failure", error: "Aborted." });
    expect((await inFlight).status).toBe("known-non-commit");

    save.mockImplementation(async () => {
      throw new Error("Unexpected adapter crash.");
    });
    expect((await service.complete(assessment(), context)).status).toBe(
      "uncertain-outcome",
    );
    expect(service.getSnapshot()).toMatchObject({ status: "recovery-required" });
  });

  it("rejects competing stale snapshots that omit or overwrite already-acknowledged completed Assessments", async () => {
    const factory = new IDBFactory();
    const closed = closedEvaluation();
    const first = new IndexedDbEvaluationAssessmentPersistence(factory);
    const second = new IndexedDbEvaluationAssessmentPersistence(factory);
    await first.save(dataset([closed], []), context);

    const a1 = completedAssessment(assessment({ id: "assessment-a" }), [closed]);
    const a2 = completedAssessment(assessment({ id: "assessment-b" }), [closed]);

    const attempts = await Promise.all([
      first.save(dataset([closed], [a1]), context),
      second.save(dataset([closed], [a2]), context),
    ]);
    expect(attempts.map((item) => item.status).sort()).toEqual([
      "acknowledged",
      "known-non-commit",
    ]);

    const loaded = await first.load();
    expect(loaded.status).toBe("decoded");
    if (loaded.status !== "decoded") throw new Error("Expected decoded dataset.");
    expect(loaded.dataset.assessments).toHaveLength(1);
    expect(loaded.dataset.assessments[0]?.completion).toEqual({ status: "completed" });
  });
});
