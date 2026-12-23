import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import { AssessmentCompletionService } from "../../../src/application/research/AssessmentCompletionService.js";
import { ResearchHistoryReadService } from "../../../src/application/research/ResearchHistoryReadService.js";
import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import { closeEvaluation, completeAssessment } from "../../../src/core/research/index.js";
import type {
  Assessment,
  Evaluation,
  ResearchState,
} from "../../../src/core/research/index.js";
import { IndexedDbEvaluationAssessmentPersistence } from "../../../src/platform/browser/IndexedDbEvaluationAssessmentPersistence.js";

const context: ResearchState = {
  runs: [{ id: "run-a" }, { id: "run-b" }],
  observations: [],
};

function openEvaluation(id: string): Evaluation {
  return {
    id,
    researchRunId: "run-a",
    purpose: { statement: "Evaluate bounded correspondence." },
    targetSet: { targets: [{ kind: "observation", id: "external-observation" }] },
    scope: { statement: "Declared scope." },
    inputSet: { inputs: [] },
    plan: { status: "planned", content: "Original plan." },
    planAmendments: [{ content: "Amendment retained." }],
    executionRecord: { status: "executed", details: "Recorded execution." },
    executionHistory: {
      operations: [
        {
          kind: "researcher-operation",
          localId: "operation",
          description: "Retained researcher operation.",
          planning: { status: "planned" },
          execution: { status: "executed", details: "Retained." },
        },
      ],
      results: [
        {
          kind: "researcher-judgment",
          localId: "judgment",
          producedBy: "operation",
          outcome: "retained",
          content: "Contrary material retained.",
        },
      ],
      ambiguities: [],
      stops: [],
    },
    completion: { status: "incomplete" },
    outcomePackage: {
      outcomes: [{ statement: "Unresolved within the boundary." }],
    },
  };
}

function closedEvaluation(id: string): Evaluation {
  const closed = closeEvaluation(
    openEvaluation(id),
    {
      executionDisposition: "definitively-ceased",
      noFurtherExecution: true,
      materialHistory: {
        complete: true,
        localIds: ["operation", "judgment"],
        outcomeStatements: ["Unresolved within the boundary."],
      },
    },
    context,
  );
  if (!closed.valid) throw new Error(closed.error);
  return closed.value;
}

function completedAssessment(
  id: string,
  evaluationId: string,
  overrides: Partial<Assessment> = {},
): Assessment {
  const result = completeAssessment(
    assessment(id, evaluationId, overrides),
    [closedEvaluation(evaluationId)],
    context,
  );
  if (!result.valid) throw new Error(result.error);
  return result.value;
}

function assessment(
  id: string,
  evaluationId: string,
  overrides: Partial<Assessment> = {},
): Assessment {
  return {
    id,
    researchRunId: "run-b",
    subject: { references: [{ kind: "subject", id: "shared-subject" }] },
    evaluationBasis: {
      evaluations: [
        { evaluationId, resultLocalIds: ["judgment"] },
      ],
    },
    epistemicStatement: { statement: "Bounded judgment retained." },
    boundarySet: { kind: "boundary-set", items: ["Restricted scope."] },
    materialUnresolvedSet: {
      kind: "material-unresolved-set",
      items: ["Open ambiguity."],
    },
    ...overrides,
  };
}

describe("Production research-history read seam", () => {
  it("loads durable closed Evaluation and reconsidering Assessment history through a fresh production service", async () => {
    const factory = new IDBFactory();
    const closed = closedEvaluation("evaluation-closed");
    const open = openEvaluation("evaluation-open");
    const prior = completedAssessment("assessment-prior", closed.id);
    const uncompleted = assessment("assessment-open", closed.id, {
      epistemicStatement: { statement: "Not a completion." },
    });
    const persistence = new IndexedDbEvaluationAssessmentPersistence(factory);
    const seeded = await persistence.save(
      {
        format: EVALUATION_ASSESSMENT_FORMAT,
        version: EVALUATION_ASSESSMENT_VERSION,
        evaluations: [closed, open],
        assessments: [prior, uncompleted],
      },
      context,
    );
    expect(seeded).toEqual({ status: "acknowledged" });
    const writer = new AssessmentCompletionService(
      new IndexedDbEvaluationAssessmentPersistence(factory),
    );
    expect((await writer.reload(context)).status).toBe("loaded");
    const completedLater = await writer.complete(
      assessment("assessment-later", closed.id, {
        reconsiders: ["assessment-prior"],
        epistemicStatement: { statement: "Later bounded judgment." },
      }),
      context,
    );
    expect(completedLater.status).toBe("completed");
    if (completedLater.status !== "completed") throw new Error(completedLater.error);
    const later = completedLater.assessment;

    const reader = new ResearchHistoryReadService(
      new IndexedDbEvaluationAssessmentPersistence(factory),
    );
    const loaded = await reader.reload(context);
    expect(loaded.status).toBe("loaded");
    if (loaded.status !== "loaded") throw new Error(loaded.error);

    const exposedClosed = loaded.dataset.evaluations.find(
      (record) => record.id === "evaluation-closed",
    );
    const exposedOpen = loaded.dataset.evaluations.find(
      (record) => record.id === "evaluation-open",
    );
    expect(exposedClosed).toEqual(closed);
    expect(exposedClosed?.formalClosure).toBeDefined();
    expect(exposedOpen?.formalClosure).toBeUndefined();
    expect(exposedClosed?.researchRunId).toBe("run-a");
    expect(exposedClosed?.outcomePackage).toEqual(closed.outcomePackage);
    expect(exposedClosed?.executionHistory).toEqual(closed.executionHistory);

    const exposedPrior = loaded.dataset.assessments.find(
      (record) => record.id === "assessment-prior",
    );
    const exposedLater = loaded.dataset.assessments.find(
      (record) => record.id === "assessment-later",
    );
    const exposedUncompleted = loaded.dataset.assessments.find(
      (record) => record.id === "assessment-open",
    );
    expect(exposedPrior?.completion).toEqual({ status: "completed" });
    expect(exposedUncompleted?.completion).toBeUndefined();
    expect(exposedLater?.completion).toEqual({ status: "completed" });
    expect(exposedLater?.researchRunId).toBe("run-b");
    expect(exposedLater?.evaluationBasis).toEqual(later.evaluationBasis);
    expect(exposedLater?.boundarySet.items).toEqual(["Restricted scope."]);
    expect(exposedLater?.materialUnresolvedSet.items).toEqual([
      "Open ambiguity.",
    ]);
    expect(exposedLater?.epistemicStatement.statement).toBe(
      "Later bounded judgment.",
    );
    expect(exposedLater?.reconsiders).toEqual(["assessment-prior"]);
    expect(exposedPrior?.reconsiders).toBeUndefined();
    expect(exposedLater?.subject).toEqual(exposedPrior?.subject);
    expect(loaded.dataset.assessments.some((record) => record.id === "current")).toBe(
      false,
    );

    const authoritative = structuredClone(loaded.dataset);
    const mutable = loaded.dataset.evaluations[0] as {
      researchRunId: string;
    };
    expect(() => {
      mutable.researchRunId = "rewritten";
    }).toThrow(TypeError);
    expect(loaded.dataset).toEqual(authoritative);

    const reconstructed = new ResearchHistoryReadService(
      new IndexedDbEvaluationAssessmentPersistence(factory),
    );
    const reloaded = await reconstructed.reload(context);
    expect(reloaded.status).toBe("loaded");
    if (reloaded.status !== "loaded") throw new Error(reloaded.error);
    expect(reloaded.dataset).toEqual(loaded.dataset);
    expect(reloaded.dataset).not.toBe(loaded.dataset);
  });

  it("keeps malformed durable state distinct from an empty successful load", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbEvaluationAssessmentPersistence(factory);
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("bible-research-evaluation-assessment", 1);
      request.onupgradeneeded = () => {
        request.result.createObjectStore("evaluation-assessment");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(
        "evaluation-assessment",
        "readwrite",
      );
      transaction.objectStore("evaluation-assessment").put(
        { format: EVALUATION_ASSESSMENT_FORMAT, version: 2 },
        "active-dataset",
      );
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
    });
    database.close();

    const reader = new ResearchHistoryReadService(persistence);
    const result = await reader.reload(context);
    expect(result.status).toBe("malformed-or-invalid");
    expect(reader.getSnapshot().status).toBe("failed");
    expect(reader.getSnapshot().evaluations).toEqual([]);
    expect(reader.getSnapshot().outcome).toBe("malformed-or-invalid");
  });
});
