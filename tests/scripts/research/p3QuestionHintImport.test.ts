import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, expectTypeOf, it } from "vitest";
import {
  buildP3QuestionHintImport,
  canonicalJson,
  emptyP3QuestionHintDataset,
  P3_QUESTION_HINT_IDS,
  P3_RESEARCH_RUN_ID,
  P3_VALIDATED_RESULT_SHA256,
  validateBRMScriptureQuestionHint,
} from "../../../scripts/research/p3QuestionHintImport.js";
import type {
  P3QuestionHintImportInput,
  P3QuestionHintModel,
  P3QuestionHintSource,
  P3QuestionHintReviewInput,
} from "../../../scripts/research/p3QuestionHintImport.js";
import {
  validateValidatedResultIdentity,
} from "../../../scripts/research/p3QuestionHintSource.js";

const review: P3QuestionHintReviewInput = {
  format: "BRMP3QuestionHintImportReview",
  version: 1,
  sourceValidatedResultSha256: P3_VALIDATED_RESULT_SHA256,
  researchRunId: P3_RESEARCH_RUN_ID,
  evaluationId: "evaluation:p3-gca-db-v1:question-hints-v1",
  assessmentId: "assessment:p3-gca-db-v1:human-review-v1",
  review: {
    decision: "ACCEPT_AS_WRITTEN",
    readerUsefulness: "LOW",
    publicationDisposition: "RESEARCH_ONLY",
    note: "字面相关性成立，但目前看不出能够帮助经文读者解决实际阅读或解释困难的明显用途。",
  },
  expectedResultLocalIds: P3_QUESTION_HINT_IDS,
  authoritativeContentSource: "model-result.validated.json",
  productionPersistenceAuthorized: false,
};

function makeSource(): P3QuestionHintSource {
  const matrix = [
    ["M-A1-B3-AB", "A_TO_B", "A1", "B3", "Ezek 12:1-4", "2 Thess 2:8-10", "DC-A1-B3"],
    ["M-A2-B3-AB", "A_TO_B", "A2", "B3", "Ezek 12:5-7", "2 Thess 2:8-10", "DC-A2-B3"],
    ["M-B3-A1-BA", "B_TO_A", "B3", "A1", "2 Thess 2:8-10", "Ezek 12:1-4", "DC-B3-A1"],
    ["M-B3-A2-BA", "B_TO_A", "B3", "A2", "2 Thess 2:8-10", "Ezek 12:5-7", "DC-B3-A2"],
    ["M-A4-B1-AB", "A_TO_B", "A4", "B1", "Ezek 12:11-12", "2 Thess 2:1-3", "DC-A4-B1"],
    ["M-A5-B1-AB", "A_TO_B", "A5", "B1", "Ezek 12:13-16", "2 Thess 2:1-3", "DC-A5-B1"],
    ["M-B1-A4-BA", "B_TO_A", "B1", "A4", "2 Thess 2:1-3", "Ezek 12:11-12", "DC-B1-A4"],
    ["M-B1-A5-BA", "B_TO_A", "B1", "A5", "2 Thess 2:1-3", "Ezek 12:13-16", "DC-B1-A5"],
  ] as const;
  const directions = matrix.map(([matrixId, , , , , , directionId]) => ({
    directionalCandidateId: directionId,
    matrixId,
    sourceSpecificElement: `${matrixId} source`,
    targetSpecificElement: `${matrixId} target`,
    question: `${matrixId} question`,
  }));
  const model: P3QuestionHintModel = {
    extraction: {
      chapterAStepIds: ["A1", "A2", "A3", "A4", "A5"],
      chapterBStepIds: ["B1", "B2", "B3", "B4"],
    },
    directedMatrix: matrix.map(([matrixId, direction, sourceStepId, targetStepId, sourceRange, targetRange]) => ({
      matrixId,
      direction,
      sourceStepId,
      targetStepId,
      sourceRange,
      targetRange,
      interfaceRetention: "RETAIN",
    })),
    directionalCandidates: directions,
    canonicalCandidatesFrozen: {
      candidates: [
        {
          canonicalCandidateId: "CC-SIGN-WONDERS",
          memberDirectionalCandidateIds: ["DC-A1-B3", "DC-A2-B3", "DC-B3-A1", "DC-B3-A2"],
          canonicalQuestion: "How do the enacted sign and lying wonders function?",
          canonicalAnswerFunction: "The sign and wonders are presented with different functions.",
          whatItDoesNotShow: "It does not establish a shared event.",
        },
        {
          canonicalCandidateId: "CC-TIMING-CLAIMS",
          memberDirectionalCandidateIds: ["DC-A4-B1", "DC-A5-B1", "DC-B1-A4", "DC-B1-A5"],
          canonicalQuestion: "How do the proverb and warning frame timing?",
          canonicalAnswerFunction: "The passages present distinct timing claims.",
          whatItDoesNotShow: "It does not establish a common chronology.",
        },
      ],
    },
    textReviewDecisions: {
      decisions: [
        {
          canonicalCandidateId: "CC-SIGN-WONDERS",
          postTextClaim: "Compare how the enacted sign and lying wonders are assigned different sources and functions.",
          textualFinding: "The statements differ in their stated sources.",
          limitingText: [{ chapter: "A", verse: 12, quote: "A limiting quotation." }],
          missingExpectedText: ["No shared event statement."],
        },
        {
          canonicalCandidateId: "CC-TIMING-CLAIMS",
          postTextClaim: "Compare how the proverb and warning frame timing.",
          textualFinding: "The claims have different scopes.",
          limitingText: [{ chapter: "B", verse: 2, quote: "A second limiting quotation." }],
          missingExpectedText: ["No common timetable."],
        },
      ],
    },
    semanticClusters: [
      {
        clusterId: "SC-SIGN-WONDERS",
        primaryCanonicalCandidateIds: ["CC-SIGN-WONDERS"],
        secondaryCanonicalCandidateIds: [],
        coreQuestion: "How do these sources and functions differ?",
        answerFunction: "The stated sources and functions differ.",
        independentFinding: true,
        whatItShows: "A bounded textual contrast.",
        whatItDoesNotShow: "A shared event or fulfilment.",
      },
      {
        clusterId: "SC-TIMING-CLAIMS",
        primaryCanonicalCandidateIds: ["CC-TIMING-CLAIMS"],
        secondaryCanonicalCandidateIds: [],
        coreQuestion: "How do these timing claims differ?",
        answerFunction: "The passages frame timing differently.",
        independentFinding: true,
        whatItShows: "A bounded contrast in claims about timing.",
        whatItDoesNotShow: "A shared chronology.",
      },
    ],
    counts: { independentProductFindingCount: 2 },
  };
  return {
    model,
    chapterASteps: [
      { stepId: "A1", sourceRange: "Ezek 12:1-4" },
      { stepId: "A2", sourceRange: "Ezek 12:5-7" },
      { stepId: "A3", sourceRange: "Ezek 12:8-10" },
      { stepId: "A4", sourceRange: "Ezek 12:11-12" },
      { stepId: "A5", sourceRange: "Ezek 12:13-16" },
    ],
    chapterBSteps: [
      { stepId: "B1", sourceRange: "2 Thess 2:1-3" },
      { stepId: "B2", sourceRange: "2 Thess 2:4-7" },
      { stepId: "B3", sourceRange: "2 Thess 2:8-10" },
      { stepId: "B4", sourceRange: "2 Thess 2:11-12" },
    ],
    sourceValidatedResultSha256: P3_VALIDATED_RESULT_SHA256,
  };
}

function makeInput(overrides: Partial<P3QuestionHintImportInput> = {}): P3QuestionHintImportInput {
  return {
    source: makeSource(),
    review,
    existingDataset: emptyP3QuestionHintDataset(),
    researchState: {
      runs: [{ id: P3_RESEARCH_RUN_ID }],
      observations: [],
    },
    ...overrides,
  };
}

function generatedHints() {
  const result = buildP3QuestionHintImport(makeInput());
  if (result.status !== "ready") throw new Error("Expected candidate generation to be ready.");
  return result.questionHints;
}

describe("P3 Question–Hint dry-run import", () => {
  it("accepts the frozen validated-result identity and schema version", () => {
    expect(() => validateValidatedResultIdentity({ format: "BRMP3ModelResult", version: 1 })).not.toThrow();
    expect(() => buildP3QuestionHintImport(makeInput())).not.toThrow();
  });

  it.each([
    ["format", { format: "OtherFormat", version: 1 }],
    ["version", { format: "BRMP3ModelResult", version: 2 }],
  ])("rejects an unsupported source %s", (_label, value) => {
    expect(() => validateValidatedResultIdentity(value)).toThrow(/format\/version is unsupported/u);
  });

  it("rejects a validated-result hash that differs from the frozen source", () => {
    expect(() => buildP3QuestionHintImport(makeInput({
      source: { ...makeSource(), sourceValidatedResultSha256: "0".repeat(64) },
    }))).toThrow(/SHA-256 does not match/u);
  });

  it("selects exactly the two reviewed independent clusters", () => {
    const result = buildP3QuestionHintImport(makeInput());
    expect(result.status).toBe("ready");
    if (result.status !== "ready") return;
    expect(result.questionHints.map((hint) => hint.id)).toEqual(P3_QUESTION_HINT_IDS);
    expect(result.questionHints.map((hint) => hint.provenance.clusterId)).toEqual([
      "SC-SIGN-WONDERS",
      "SC-TIMING-CLAIMS",
    ]);
  });

  it("rejects a missing independent cluster", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        model: { ...source.model, semanticClusters: source.model.semanticClusters.slice(0, 1) },
      },
    }))).toThrow(/count does not equal/u);
  });

  it("rejects a broken cluster-to-canonical-candidate reference", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        model: {
          ...source.model,
          semanticClusters: source.model.semanticClusters.map((cluster) =>
            cluster.clusterId === "SC-SIGN-WONDERS"
              ? { ...cluster, primaryCanonicalCandidateIds: ["missing-candidate"] }
              : cluster,
          ),
        },
      },
    }))).toThrow(/Cluster-to-canonical-candidate relation/u);
  });

  it("rejects a broken canonical-candidate-to-matrix reference", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        model: {
          ...source.model,
          directionalCandidates: source.model.directionalCandidates.map((direction) =>
            direction.directionalCandidateId === "DC-A1-B3"
              ? { ...direction, matrixId: "missing-matrix" }
              : direction,
          ),
        },
      },
    }))).toThrow(/Matrix row .* is missing/u);
  });

  it("rejects duplicate matrix identities", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        model: {
          ...source.model,
          directedMatrix: [
            ...source.model.directedMatrix,
            source.model.directedMatrix[0]!,
          ],
        },
      },
    }))).toThrow(/directed matrix contains a missing or duplicate identity/u);
  });

  it("rejects a linked matrix row marked REJECT", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        model: {
          ...source.model,
          directedMatrix: source.model.directedMatrix.map((row) =>
            row.matrixId === "M-A1-B3-AB" ? { ...row, interfaceRetention: "REJECT" } : row,
          ),
        },
      },
    }))).toThrow(/Rejected matrix row/u);
  });

  it("rejects an unknown Step identity in linked matrix evidence", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        model: {
          ...source.model,
          directedMatrix: source.model.directedMatrix.map((row) =>
            row.matrixId === "M-A1-B3-AB" ? { ...row, sourceStepId: "missing-step" } : row,
          ),
        },
      },
    }))).toThrow(/Step identities or ranges disagree/u);
  });

  it("rejects a matrix range that disagrees with the source Step", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        chapterASteps: source.chapterASteps.map((step) =>
          step.stepId === "A1" ? { ...step, sourceRange: "Ezek 12:1-3" } : step,
        ),
      },
    }))).toThrow(/Step identities or ranges disagree/u);
  });

  it("requires reciprocal matrix links for selected evidence", () => {
    const source = makeSource();
    expect(() => buildP3QuestionHintImport(makeInput({
      source: {
        ...source,
        model: {
          ...source.model,
          canonicalCandidatesFrozen: {
            candidates: source.model.canonicalCandidatesFrozen.candidates.map((candidate) =>
              candidate.canonicalCandidateId === "CC-SIGN-WONDERS"
                ? {
                    ...candidate,
                    memberDirectionalCandidateIds: candidate.memberDirectionalCandidateIds.filter(
                      (id) => id !== "DC-B3-A1",
                    ),
                  }
                : candidate,
            ),
          },
        },
      },
    }))).toThrow(/unverified reciprocal matrix evidence/u);
  });

  it("validates the generated Question–Hint schema", () => {
    for (const hint of generatedHints()) {
      expect(validateBRMScriptureQuestionHint(hint).valid).toBe(true);
    }
  });

  it.each([
    ["unknown top-level field", (hint: Record<string, unknown>) => ({ ...hint, extra: true })],
    ["empty question", (hint: Record<string, unknown>) => ({ ...hint, question: "" })],
    ["empty hint", (hint: Record<string, unknown>) => ({ ...hint, hint: "  " })],
    ["empty interpretation limit", (hint: Record<string, unknown>) => ({ ...hint, interpretationLimit: "" })],
    [
      "duplicate range",
      (hint: Record<string, unknown>) => ({
        ...hint,
        source: { ...(hint.source as object), ranges: ["Ezek 12:1-4", "Ezek 12:1-4"] },
      }),
    ],
    [
      "duplicate Step ID",
      (hint: Record<string, unknown>) => ({
        ...hint,
        correspondence: { ...(hint.correspondence as object), stepIds: ["B3", "B3"] },
      }),
    ],
  ])("rejects schema edge case: %s", (_label, mutate) => {
    const [hint] = generatedHints();
    expect(validateBRMScriptureQuestionHint(mutate(hint as unknown as Record<string, unknown>)).valid).toBe(false);
  });

  it("retains a formally closed Evaluation with exactly two ordered results", () => {
    const result = buildP3QuestionHintImport(makeInput());
    if (result.status !== "ready") throw new Error("Expected candidate generation to be ready.");
    expect(result.evaluation.formalClosure?.executionDisposition).toBe("finished");
    expect(result.evaluation.formalClosure?.noFurtherExecution).toBe(true);
    expect(result.evaluation.executionHistory.results.map((item) => item.localId)).toEqual(P3_QUESTION_HINT_IDS);
    expect(result.evaluation.executionHistory.results).toHaveLength(2);
  });

  it("stores the complete outcome package and closure inventory", () => {
    const result = buildP3QuestionHintImport(makeInput());
    if (result.status !== "ready") throw new Error("Expected candidate generation to be ready.");
    const outcomes = result.evaluation.outcomePackage?.outcomes.map((item) => item.statement);
    expect(outcomes).toHaveLength(3);
    expect(result.evaluation.formalClosure?.materialHistory.localIds).toEqual([
      "operation:p3-question-hint-import-v1",
      ...P3_QUESTION_HINT_IDS,
    ]);
    expect(result.evaluation.formalClosure?.materialHistory.outcomeStatements).toEqual(outcomes);
  });

  it("completes the Assessment and references both resultLocalIds in order", () => {
    const result = buildP3QuestionHintImport(makeInput());
    if (result.status !== "ready") throw new Error("Expected candidate generation to be ready.");
    expect(result.assessment.completion).toEqual({ status: "completed" });
    expect(result.assessment.evaluationBasis.evaluations).toEqual([{
      evaluationId: result.evaluation.id,
      resultLocalIds: P3_QUESTION_HINT_IDS,
    }]);
  });

  it("preserves completed assessments and explicit reconsideration arrays", () => {
    const initial = buildP3QuestionHintImport(makeInput());
    if (initial.status !== "ready") throw new Error("Expected candidate generation to be ready.");
    const oldEvaluation = {
      ...initial.evaluation,
      id: "evaluation:existing-history",
      researchRunId: "research-run:existing-history",
    };
    const oldAssessment = {
      ...initial.assessment,
      id: "assessment:existing-history-1",
      researchRunId: "research-run:existing-history",
      subject: {
        references: initial.assessment.subject.references.map((reference) =>
          reference.kind === "evaluation"
            ? { ...reference, id: oldEvaluation.id }
            : reference,
        ),
      },
      evaluationBasis: {
        evaluations: initial.assessment.evaluationBasis.evaluations.map((basis) => ({
          ...basis,
          evaluationId: oldEvaluation.id,
        })),
      },
    };
    const reconsideringAssessment = {
      ...oldAssessment,
      id: "assessment:existing-history-2",
      reconsiders: [oldAssessment.id],
    };
    const existingDataset = {
      ...emptyP3QuestionHintDataset(),
      evaluations: [oldEvaluation],
      assessments: [oldAssessment, reconsideringAssessment],
    };
    const input = makeInput({
      existingDataset,
      researchState: {
        runs: [
          { id: P3_RESEARCH_RUN_ID },
          { id: "research-run:existing-history" },
        ],
        observations: [],
      },
    });
    const result = buildP3QuestionHintImport(input);
    if (result.status !== "ready") throw new Error("Expected candidate generation to be ready.");
    expect(result.dataset.evaluations.slice(0, 1)).toEqual([oldEvaluation]);
    expect(result.dataset.assessments.slice(0, 2)).toEqual([oldAssessment, reconsideringAssessment]);
    expect(result.dataset.assessments[1]?.reconsiders).toEqual([oldAssessment.id]);
  });

  it("reports already-imported without changing the saved candidate", () => {
    const first = buildP3QuestionHintImport(makeInput());
    if (first.status !== "ready") throw new Error("Expected first candidate generation to be ready.");
    const repeated = buildP3QuestionHintImport(makeInput({ existingDataset: first.dataset }));
    expect(repeated.status).toBe("already-imported");
    if (repeated.status !== "already-imported") return;
    expect(canonicalJson(repeated.dataset)).toBe(canonicalJson(first.dataset));
    expect(repeated.newEvaluationCount + repeated.newAssessmentCount + repeated.newResultCount).toBe(0);
  });

  it("returns identity-collision when a stable identity contains different content", () => {
    const first = buildP3QuestionHintImport(makeInput());
    if (first.status !== "ready") throw new Error("Expected candidate generation to be ready.");
    const collision = buildP3QuestionHintImport(makeInput({
      existingDataset: {
        ...emptyP3QuestionHintDataset(),
        evaluations: [{
          ...first.evaluation,
          purpose: { statement: "Different content under the same identity." },
        }],
      },
    }));
    expect(collision.status).toBe("identity-collision");
  });

  it("generates byte-stable canonical candidates for identical inputs", () => {
    const first = buildP3QuestionHintImport(makeInput());
    const second = buildP3QuestionHintImport(makeInput());
    expect(canonicalJson(first)).toBe(canonicalJson(second));
  });

  it("exposes only read snapshots and pure candidate inputs, never a persistence port", () => {
    expectTypeOf<keyof P3QuestionHintImportInput>().toEqualTypeOf<
      "source" | "review" | "existingDataset" | "researchState"
    >();
  });

  it("keeps the CLI disconnected from persistence adapters and write methods", async () => {
    const root = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
    const cli = await readFile(resolve(root, "scripts/research/importP3QuestionHints.ts"), "utf8");
    expect(cli).not.toMatch(/from\s+["'][^"']*(?:IndexedDb|platform\/browser)/u);
    expect(cli).not.toMatch(/\.\s*save\s*\(/u);
  });
});
