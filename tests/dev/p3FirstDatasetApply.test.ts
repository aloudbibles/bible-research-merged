import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import {
  completeAssessment,
  closeEvaluation,
} from "../../src/core/research/index.js";
import type {
  Assessment,
  Evaluation,
  ResearchState,
} from "../../src/core/research/index.js";
import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
} from "../../src/application/research/evaluationAssessmentPersistence.js";
import { IndexedDbEvaluationAssessmentPersistence } from "../../src/platform/browser/IndexedDbEvaluationAssessmentPersistence.js";
import { IndexedDbResearchPersistence } from "../../src/platform/browser/IndexedDbResearchPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistenceLoadResult,
  EvaluationAssessmentPersistenceSaveResult,
} from "../../src/application/research/evaluationAssessmentPersistence.js";
import type {
  ResearchLoadResult,
  ResearchSaveResult,
} from "../../src/application/research/researchPersistence.js";
import {
  P3_ASSESSMENT_ID,
  P3_EVALUATION_ID,
  P3_OPERATION_ID,
  P3_QUESTION_HINT_IDS,
  P3_RESEARCH_RUN_ID,
  P3_VALIDATED_RESULT_SHA256,
  canonicalJson,
  p3QuestionHintOutcomeStatements,
} from "../../scripts/research/p3QuestionHintImport.js";
import {
  applyP3FirstDataset,
  validateP3FirstDatasetApplyInputs,
} from "../../src/dev/p3FirstDatasetApply.js";
import type {
  P3FirstDatasetApplyInputs,
} from "../../src/dev/p3FirstDatasetApply.js";

type ResearchWriteMode =
  | "acknowledged"
  | "known-non-commit"
  | "uncertain-committed"
  | "uncertain-uncommitted";
type DatasetWriteMode = ResearchWriteMode;

interface BackingStore {
  researchState?: ResearchState;
  dataset?: EvaluationAssessmentDataset;
  researchWriteMode: ResearchWriteMode;
  datasetWriteMode: DatasetWriteMode;
  researchWrites: number;
  datasetWrites: number;
}

const initialResearchState: ResearchState = {
  runs: [{ id: P3_RESEARCH_RUN_ID }],
  observations: [],
};
const emptyDataset: EvaluationAssessmentDataset = {
  format: EVALUATION_ASSESSMENT_FORMAT,
  version: EVALUATION_ASSESSMENT_VERSION,
  evaluations: [],
  assessments: [],
};

function makeInputs(): P3FirstDatasetApplyInputs {
  const questionHints = P3_QUESTION_HINT_IDS.map((id, index) => ({
    format: "BRMScriptureQuestionHint",
    version: 1,
    id,
    assessmentId: P3_ASSESSMENT_ID,
    source: {
      workCode: "KJV",
      bookCode: "Ezek",
      chapterNumber: 12,
      ranges: [`Ezekiel 12:${index + 1}`],
      stepIds: [`source-step-${index + 1}`],
    },
    question: `Question ${index + 1}.`,
    correspondence: {
      workCode: "KJV",
      bookCode: "2Thess",
      chapterNumber: 2,
      ranges: [`2 Thessalonians 2:${index + 1}`],
      stepIds: [`target-step-${index + 1}`],
    },
    hint: `Hint ${index + 1}.`,
    interpretationLimit: `Limit ${index + 1}.`,
    review: {
      decision: "ACCEPT_AS_WRITTEN",
      readerUsefulness: "LOW",
      publicationDisposition: "RESEARCH_ONLY",
    },
    provenance: {
      evaluationId: P3_EVALUATION_ID,
      sourceValidatedResultSha256: P3_VALIDATED_RESULT_SHA256,
      clusterId: `cluster-${index + 1}`,
      canonicalCandidateIds: [`candidate-${index + 1}`],
    },
  }));
  const outcomes = p3QuestionHintOutcomeStatements();
  const openEvaluation: Evaluation = {
    id: P3_EVALUATION_ID,
    researchRunId: P3_RESEARCH_RUN_ID,
    purpose: { statement: "Retain the two bounded P3 Question–Hint results." },
    targetSet: { targets: [] },
    scope: { statement: "Research-only scope." },
    inputSet: { inputs: [] },
    plan: { status: "executed", content: "Deterministic P3 import." },
    planAmendments: [],
    executionRecord: { status: "finished", details: "No model execution." },
    executionHistory: {
      operations: [{
        kind: "researcher-operation",
        localId: P3_OPERATION_ID,
        description: "Retain validated P3 results.",
        planning: { status: "planned" },
        execution: { status: "finished", details: "Projected without model execution." },
      }],
      results: questionHints.map((hint) => ({
        kind: "researcher-judgment" as const,
        localId: hint.id,
        producedBy: P3_OPERATION_ID,
        outcome: "retained-research-only",
        content: canonicalJson(hint),
      })),
      ambiguities: [],
      stops: [],
    },
    completion: { status: "completed" },
    outcomePackage: { outcomes: outcomes.map((statement) => ({ statement })) },
  };
  const closed = closeEvaluation(
    openEvaluation,
    {
      executionDisposition: "finished",
      noFurtherExecution: true,
      materialHistory: {
        complete: true,
        localIds: [P3_OPERATION_ID, ...P3_QUESTION_HINT_IDS],
        outcomeStatements: outcomes,
      },
    },
    initialResearchState,
  );
  if (!closed.valid) throw new Error(closed.error);

  const candidateAssessment: Assessment = {
    id: P3_ASSESSMENT_ID,
    researchRunId: P3_RESEARCH_RUN_ID,
    subject: { references: [{ kind: "evaluation", id: P3_EVALUATION_ID }] },
    evaluationBasis: {
      evaluations: [{
        evaluationId: P3_EVALUATION_ID,
        resultLocalIds: P3_QUESTION_HINT_IDS,
      }],
    },
    epistemicStatement: {
      statement: "ACCEPT_AS_WRITTEN; reader usefulness LOW; RESEARCH_ONLY.",
    },
    boundarySet: { kind: "boundary-set", items: ["Synthetic boundary."] },
    materialUnresolvedSet: {
      kind: "material-unresolved-set",
      items: ["Synthetic unresolved item."],
    },
  };
  const completed = completeAssessment(candidateAssessment, [closed.value], initialResearchState);
  if (!completed.valid) throw new Error(completed.error);

  return {
    researchStateInitial: initialResearchState,
    evaluationAssessmentInitial: emptyDataset,
    bootstrapProof: {
      format: "BRMP3ResearchBootstrapProof",
      version: 1,
      readonlyDiagnostics: {
        researchLoadOutcome: "no-data",
        evaluationAssessmentLoadOutcome: "no-data",
      },
      initialResearchState: {
        runCount: 1,
        observationCount: 0,
        runIds: [P3_RESEARCH_RUN_ID],
        validationStatus: "PASS",
      },
      initialEvaluationAssessmentDataset: {
        format: EVALUATION_ASSESSMENT_FORMAT,
        version: EVALUATION_ASSESSMENT_VERSION,
        evaluationCount: 0,
        assessmentCount: 0,
        validationStatus: "PASS",
      },
      productionPersistenceWritten: false,
      indexedDbSaveCalled: false,
      result: "P3_FIRST_DATASET_BOOTSTRAP_CANDIDATE_READY",
    },
    evaluationAssessmentCandidate: {
      format: EVALUATION_ASSESSMENT_FORMAT,
      version: EVALUATION_ASSESSMENT_VERSION,
      evaluations: [closed.value],
      assessments: [completed.value],
    },
    questionHints,
    importProof: {
      format: "BRMP3QuestionHintImportProof",
      version: 1,
      sourceValidatedResultSha256: P3_VALIDATED_RESULT_SHA256,
      sourceRawResultSha256: "b3b47ed7fa73ea7c08a8b7995a1266cf56956ab3da4a8765dd6ee561ef7ee1e1",
      sourceHashesVerified: true,
      sourceEvidenceVerified: true,
      existingDatasetFormat: EVALUATION_ASSESSMENT_FORMAT,
      existingDatasetVersion: EVALUATION_ASSESSMENT_VERSION,
      existingEvaluationCount: 0,
      existingAssessmentCount: 0,
      candidateEvaluationCount: 1,
      candidateAssessmentCount: 1,
      newEvaluationCount: 1,
      newAssessmentCount: 1,
      newResultCount: 2,
      questionHintSchemaValid: true,
      resultLocalIdsComplete: true,
      existingDatasetPreserved: true,
      existingEvaluationsPreserved: true,
      existingAssessmentsPreserved: true,
      existingArrayOrderPreserved: true,
      formalClosureInventoryComplete: true,
      evaluationBasisResolves: true,
      assessmentCompleted: true,
      idempotencyStatus: "candidate",
      idempotencyCheck: "PASS",
      deterministicSecondRun: true,
      productionPersistenceWritten: false,
      result: "P3_QUESTION_HINT_IMPORT_DRY_RUN_READY",
    },
    importSummary: [
      "# P3 Question–Hint import dry run",
      "- Result: P3_QUESTION_HINT_IMPORT_DRY_RUN_READY",
      `- Source validated-result SHA-256: ${P3_VALIDATED_RESULT_SHA256}`,
      "- Existing dataset: BibleResearchEvaluationAssessment v2 (0 Evaluations, 0 Assessments)",
      "- Candidate dataset: 1 Evaluations, 1 Assessments",
      "- Added: 1 Evaluation, 1 Assessment, 2 results",
      `- Question–Hint IDs: ${P3_QUESTION_HINT_IDS.join(", ")}`,
      `- Evaluation ID: ${P3_EVALUATION_ID}`,
      `- Assessment ID: ${P3_ASSESSMENT_ID}`,
      "- Formal closure and completed Assessment: validated",
      "- Existing records and order: preserved",
      "- Production persistence / IndexedDB write: none",
      "- Model execution: none",
      "- UI and P1/P2 import: not included",
    ].join("\n"),
    sliceCAcceptance: {
      format: "BRMP3SliceCAcceptance",
      version: 1,
      status: "P3_DB_PILOT_SLICE_C_COMPLETE_WITH_CONTRACT_PATCH",
      rawResultSha256: "b3b47ed7fa73ea7c08a8b7995a1266cf56956ab3da4a8765dd6ee561ef7ee1e1",
      patchedResultSha256: P3_VALIDATED_RESULT_SHA256,
      validatedResultSha256: P3_VALIDATED_RESULT_SHA256,
      patchedResultValidated: true,
      resultValidated: true,
      sourceDatabasesUnchanged: true,
    },
  };
}

function makeFactory(backing: BackingStore) {
  return () => ({
    research: {
      load: () => loadResearch(backing),
      loadExistingOnly: () => loadResearch(backing),
      save: async (state: ResearchState): Promise<ResearchSaveResult> => {
        backing.researchWrites += 1;
        if (backing.researchWriteMode === "known-non-commit") {
          return {
            status: "failed",
            certainty: "not-committed",
            kind: "write-failure",
            error: "Synthetic known non-commit.",
          };
        }
        if (backing.researchWriteMode !== "uncertain-uncommitted") {
          backing.researchState = structuredClone(state);
        }
        if (backing.researchWriteMode.startsWith("uncertain-")) {
          return {
            status: "failed",
            certainty: "unknown",
            kind: "write-outcome-unknown",
            error: "Synthetic uncertain outcome.",
          };
        }
        return { status: "saved" };
      },
    },
    evaluationAssessment: {
      load: () => loadDataset(backing),
      loadExistingOnly: () => loadDataset(backing),
      save: async (
        dataset: unknown,
      ): Promise<EvaluationAssessmentPersistenceSaveResult> => {
        backing.datasetWrites += 1;
        if (backing.datasetWriteMode === "known-non-commit") {
          return {
            status: "known-non-commit",
            kind: "write-failure",
            error: "Synthetic known non-commit.",
          };
        }
        if (backing.datasetWriteMode !== "uncertain-uncommitted") {
          backing.dataset = structuredClone(dataset) as EvaluationAssessmentDataset;
        }
        if (backing.datasetWriteMode.startsWith("uncertain-")) {
          return { status: "uncertain-outcome", error: "Synthetic uncertain outcome." };
        }
        return { status: "acknowledged" };
      },
    },
  });
}

function loadResearch(backing: BackingStore): Promise<ResearchLoadResult> {
  return Promise.resolve(
    backing.researchState === undefined
      ? { status: "no-data" }
      : { status: "loaded-non-empty", state: structuredClone(backing.researchState) },
  );
}

function loadDataset(backing: BackingStore): Promise<EvaluationAssessmentPersistenceLoadResult> {
  return Promise.resolve(
    backing.dataset === undefined
      ? { status: "no-data" }
      : { status: "decoded", dataset: structuredClone(backing.dataset) },
  );
}

function backingStore(
  overrides: Partial<BackingStore> = {},
): BackingStore {
  return {
    researchWriteMode: "acknowledged",
    datasetWriteMode: "acknowledged",
    researchWrites: 0,
    datasetWrites: 0,
    ...overrides,
  };
}

describe("P3 first-dataset apply", () => {
  it("validates all fixed inputs before writing and applies CASE A with a full zero-write rerun", async () => {
    const inputs = makeInputs();
    expect(() => validateP3FirstDatasetApplyInputs(inputs)).not.toThrow();

    const invalid = { ...inputs, bootstrapProof: {} };
    const invalidStore = backingStore();
    const rejected = await applyP3FirstDataset(invalid, makeFactory(invalidStore));
    expect(rejected.status).toBe("blocked");
    if (rejected.status !== "blocked") throw new Error("Expected prewrite rejection.");
    expect(rejected.code).toBe("P3_FIRST_DATASET_PREWRITE_VALIDATION_FAILED");
    expect(invalidStore.researchWrites + invalidStore.datasetWrites).toBe(0);

    const store = backingStore();
    const result = await applyP3FirstDataset(inputs, makeFactory(store));
    expect(result.status).toBe("complete");
    if (result.status !== "complete") throw new Error(result.error);
    expect(result.proof.startingState).toBe("CASE_A");
    expect(result.proof.researchWrite).toMatchObject({ attempted: true, acknowledged: true });
    expect(result.proof.evaluationAssessmentWrite).toMatchObject({ attempted: true, acknowledged: true });
    expect(result.proof.reopen).toEqual({
      researchValid: true,
      researchExact: true,
      evaluationAssessmentValid: true,
      evaluationAssessmentExact: true,
      readServiceValid: true,
    });
    expect(result.proof.secondExecution).toEqual({
      result: "P3_FIRST_DATASET_ALREADY_APPLIED",
      writesPerformed: 0,
    });
    expect(store.researchWrites).toBe(1);
    expect(store.datasetWrites).toBe(1);

    const repeated = await applyP3FirstDataset(inputs, makeFactory(store), false);
    expect(repeated.status).toBe("complete");
    if (repeated.status !== "complete") throw new Error(repeated.error);
    expect(repeated.result).toBe("P3_FIRST_DATASET_ALREADY_APPLIED");
    expect(repeated.proof.researchWrite.attempted).toBe(false);
    expect(repeated.proof.evaluationAssessmentWrite.attempted).toBe(false);
    expect(store.researchWrites).toBe(1);
    expect(store.datasetWrites).toBe(1);
  });

  it("accepts CASE B without rewriting the existing ResearchState", async () => {
    const store = backingStore({ researchState: initialResearchState });
    const result = await applyP3FirstDataset(makeInputs(), makeFactory(store));
    expect(result.status).toBe("complete");
    if (result.status !== "complete") throw new Error(result.error);
    expect(result.proof.startingState).toBe("CASE_B");
    expect(store.researchWrites).toBe(0);
    expect(store.datasetWrites).toBe(1);
  });

  it("classifies CASE C as an already-applied zero-write execution", async () => {
    const inputs = makeInputs();
    const validated = validateP3FirstDatasetApplyInputs(inputs);
    const store = backingStore({
      researchState: initialResearchState,
      dataset: validated.candidateDataset,
    });
    const result = await applyP3FirstDataset(inputs, makeFactory(store), false);
    expect(result.status).toBe("complete");
    if (result.status !== "complete") throw new Error(result.error);
    expect(result.result).toBe("P3_FIRST_DATASET_ALREADY_APPLIED");
    expect(result.proof.startingState).toBe("CASE_C");
    expect(store.researchWrites + store.datasetWrites).toBe(0);
  });

  it("fails closed on a conflicting initial state", async () => {
    const store = backingStore({
      researchState: {
        runs: [{ id: P3_RESEARCH_RUN_ID }, { id: "unrelated-run" }],
        observations: [],
      },
    });
    const result = await applyP3FirstDataset(makeInputs(), makeFactory(store));
    expect(result.status).toBe("blocked");
    if (result.status !== "blocked") throw new Error("Expected a conflict.");
    expect(result.code).toBe("P3_FIRST_DATASET_APPLY_CONFLICT");
    expect(store.researchWrites + store.datasetWrites).toBe(0);
  });

  it("does not advance after a known Research non-commit", async () => {
    const store = backingStore({ researchWriteMode: "known-non-commit" });
    const result = await applyP3FirstDataset(makeInputs(), makeFactory(store));
    expect(result.status).toBe("blocked");
    if (result.status !== "blocked") throw new Error("Expected a known non-commit.");
    expect(result.code).toBe("P3_RESEARCH_WRITE_NOT_COMMITTED");
    expect(store.researchWrites).toBe(1);
    expect(store.datasetWrites).toBe(0);
  });

  it("does not create the missing Research database while classifying a conflict", async () => {
    const indexedDb = new IDBFactory();
    const inputs = makeInputs();
    const candidate = validateP3FirstDatasetApplyInputs(inputs).candidateDataset;
    const evaluationAssessment = new IndexedDbEvaluationAssessmentPersistence(indexedDb);
    expect(await evaluationAssessment.save(candidate, initialResearchState)).toEqual({
      status: "acknowledged",
    });
    const databasesBefore = (await indexedDb.databases()).map((entry) => entry.name).sort();

    const result = await applyP3FirstDataset(inputs, () => ({
      research: new IndexedDbResearchPersistence(indexedDb),
      evaluationAssessment: new IndexedDbEvaluationAssessmentPersistence(indexedDb),
    }));

    expect(result.status).toBe("blocked");
    if (result.status !== "blocked") throw new Error("Expected an inconsistent initial state.");
    expect(result.code).toBe("P3_FIRST_DATASET_APPLY_CONFLICT");
    expect((await indexedDb.databases()).map((entry) => entry.name).sort())
      .toEqual(databasesBefore);
    expect(databasesBefore).toEqual(["bible-research-evaluation-assessment"]);
  });

  it("uses the existing IndexedDB adapters for writes and fresh-instance reopen", async () => {
    const indexedDb = new IDBFactory();
    const inputs = makeInputs();
    const result = await applyP3FirstDataset(inputs, () => ({
      research: new IndexedDbResearchPersistence(indexedDb),
      evaluationAssessment: new IndexedDbEvaluationAssessmentPersistence(indexedDb),
    }));

    expect(result.status).toBe("complete");
    if (result.status !== "complete") throw new Error(result.error);
    expect(result.proof.startingState).toBe("CASE_A");
    expect(result.proof.reopen.readServiceValid).toBe(true);
    expect((await indexedDb.databases()).map((entry) => entry.name).sort()).toEqual([
      "bible-research-evaluation-assessment",
      "bible-research-research",
    ]);
  });

  it("does not continue after a known Evaluation/Assessment non-commit", async () => {
    const store = backingStore({
      researchState: initialResearchState,
      datasetWriteMode: "known-non-commit",
    });
    const result = await applyP3FirstDataset(makeInputs(), makeFactory(store));
    expect(result.status).toBe("blocked");
    if (result.status !== "blocked") throw new Error("Expected a known non-commit.");
    expect(result.code).toBe("P3_EVALUATION_ASSESSMENT_WRITE_NOT_COMMITTED");
    expect(store.researchWrites).toBe(0);
    expect(store.datasetWrites).toBe(1);
  });

  it.each([
    ["Research", "uncertain-committed", "complete"],
    ["Research", "uncertain-uncommitted", "blocked"],
    ["Evaluation/Assessment", "uncertain-committed", "complete"],
    ["Evaluation/Assessment", "uncertain-uncommitted", "blocked"],
  ] as const)(
    "resolves uncertain %s writes only from exact fresh reload (%s)",
    async (boundary, mode, expected) => {
      const store = backingStore();
      if (boundary === "Research") {
        store.researchWriteMode = mode;
      } else {
        store.datasetWriteMode = mode;
      }
      const result = await applyP3FirstDataset(makeInputs(), makeFactory(store));
      expect(result.status).toBe(expected);
      if (result.status === "complete") {
        expect(result.proof.researchWrite.uncertainResolvedByReload).toBe(boundary === "Research");
        expect(result.proof.evaluationAssessmentWrite.uncertainResolvedByReload)
          .toBe(boundary === "Evaluation/Assessment");
      } else {
        expect(result.code).toMatch(/WRITE_UNCERTAIN/u);
      }
    },
  );
});
