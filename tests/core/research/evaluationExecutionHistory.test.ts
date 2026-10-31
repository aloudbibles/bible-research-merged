import { describe, expect, it } from "vitest";
import {
  validateEvaluation,
  validateEvaluationInResearchRunContext,
} from "../../../src/core/research/index.js";
import type {
  CompositionApplication,
  DerivedRelationResult,
  Evaluation,
  EvaluationAmbiguityRecord,
  EvaluationExecutionHistory,
  EvaluationOperation,
  EvaluationResult,
  EvaluationStopRecord,
  RelationResult,
  ResearcherJudgment,
  ResearcherOperation,
  TransformApplication,
  TransformResult,
} from "../../../src/core/research/index.js";

type AssertFalse<Value extends false> = Value;
type IsAssignable<From, To> = [From] extends [To] ? true : false;
type AnyMemberHasKey<Union, Key extends PropertyKey> = Union extends unknown
  ? Key extends keyof Union
    ? true
    : false
  : never;
type ForbiddenSubordinateKey =
  | "id"
  | "researchRunId"
  | "evaluationId"
  | "qualified"
  | "qualification"
  | "governance"
  | "current"
  | "effective"
  | "supersedes";
type SubordinateRecord =
  | EvaluationExecutionHistory
  | EvaluationOperation
  | EvaluationResult
  | EvaluationAmbiguityRecord
  | EvaluationStopRecord;

type SubordinateRecordsHaveNoGlobalOrAuthorityKey = AssertFalse<
  AnyMemberHasKey<SubordinateRecord, ForbiddenSubordinateKey>
>;
type JudgmentIsNotTransformResult = AssertFalse<
  IsAssignable<ResearcherJudgment, TransformResult>
>;
type JudgmentIsNotRelationResult = AssertFalse<
  IsAssignable<ResearcherJudgment, RelationResult>
>;
type RelationResultIsNotJudgment = AssertFalse<
  IsAssignable<RelationResult, ResearcherJudgment>
>;
type TransformResultIsNotJudgment = AssertFalse<
  IsAssignable<TransformResult, ResearcherJudgment>
>;
type DerivedRelationIsNotRelationResult = AssertFalse<
  IsAssignable<DerivedRelationResult, RelationResult>
>;
type ResearcherOperationIsNotTransformApplication = AssertFalse<
  IsAssignable<ResearcherOperation, TransformApplication>
>;
type CompositionIsNotTransformApplication = AssertFalse<
  IsAssignable<CompositionApplication, TransformApplication>
>;

const transformApplication: TransformApplication = {
  kind: "transform-application",
  localId: "op-t1",
  definition: { id: "transform-definition-a", version: "1.0.0" },
  planning: { status: "planned" },
  execution: { status: "executed", details: "Applied to the declared inputs." },
};
const relationApplication: TransformApplication = {
  kind: "transform-application",
  localId: "op-r1",
  definition: { id: "relation-definition-b", version: "2" },
  planning: { status: "planned" },
  execution: { status: "executed", details: "Applied to both input pairs." },
};
const compositionApplication: CompositionApplication = {
  kind: "composition-application",
  localId: "op-c1",
  definition: { id: "composition-rule-c", version: "1" },
  planning: { status: "planned" },
  execution: { status: "executed", details: "Composed the retained relations." },
};
const researcherOperation: ResearcherOperation = {
  kind: "researcher-operation",
  localId: "op-j1",
  description: "Researcher comparison of the retained results.",
  planning: { status: "not-planned" },
  execution: { status: "executed", details: "Added during execution." },
};
const notEnteredApplication: TransformApplication = {
  kind: "transform-application",
  localId: "op-n1",
  definition: { id: "transform-definition-d", version: "3" },
  planning: { status: "planned" },
  execution: {
    status: "planned-but-not-entered",
    details: "The prerequisite input was unavailable.",
  },
};

const transformResult: TransformResult = {
  kind: "transform-result",
  localId: "res-t1",
  producedBy: "op-t1",
  outcome: "contradiction",
  content: "The mapped chapter differs from the Target.",
};
const positiveRelation: RelationResult = {
  kind: "relation-result",
  localId: "res-r1",
  producedBy: "op-r1",
  outcome: "positive",
  content: "The relation holds for input pair 1.",
};
const negativeRelation: RelationResult = {
  kind: "relation-result",
  localId: "res-r2",
  producedBy: "op-r1",
  outcome: "negative",
  content: "The relation does not hold for input pair 2.",
};
const derivedRelation: DerivedRelationResult = {
  kind: "derived-relation-result",
  localId: "res-d1",
  producedBy: "op-c1",
  derivedFrom: ["res-r1", "res-r2"],
  outcome: "unresolved",
  content: "The composed relation remains unresolved.",
};
const researcherJudgment: ResearcherJudgment = {
  kind: "researcher-judgment",
  localId: "res-j1",
  producedBy: "op-j1",
  outcome: "ambiguous",
  content: "The researcher judges both readings plausible.",
};

const fullHistory: EvaluationExecutionHistory = {
  operations: [
    transformApplication,
    relationApplication,
    compositionApplication,
    researcherOperation,
    notEnteredApplication,
  ],
  results: [
    transformResult,
    positiveRelation,
    negativeRelation,
    derivedRelation,
    researcherJudgment,
  ],
  ambiguities: [
    { localId: "amb-1", operationId: "op-j1", statement: "Two readings remain open." },
  ],
  stops: [
    {
      localId: "stop-1",
      kind: "blocked",
      operationId: "op-n1",
      statement: "A required input is unavailable.",
    },
    {
      localId: "stop-2",
      kind: "legal-stop",
      operationId: null,
      statement: "The remaining planned steps are not applicable.",
    },
  ],
};

function evaluation(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: "evaluation-1",
    researchRunId: "run-1",
    purpose: { statement: "Test the candidate mapping." },
    targetSet: { targets: [{ kind: "observation", id: "observation-1" }] },
    scope: { statement: "The declared scope." },
    inputSet: {
      inputs: [{ reference: { kind: "evidence", id: "evidence-1" }, use: "input" }],
    },
    plan: { status: "planned", content: "P0: original plan." },
    planAmendments: [{ content: "P1: runtime amendment." }],
    executionRecord: { status: "executed", details: "Execution record." },
    executionHistory: fullHistory,
    completion: { status: "completed" },
    outcomePackage: {
      outcomes: [{ statement: "The result contradicts the Target." }],
    },
    ...overrides,
  };
}

function withHistory(overrides: Partial<Record<keyof EvaluationExecutionHistory, unknown>>) {
  return evaluation({ executionHistory: { ...fullHistory, ...overrides } });
}

function validHistory(value: unknown): EvaluationExecutionHistory {
  const result = validateEvaluation(value);
  expect(result.valid).toBe(true);
  if (!result.valid) throw new Error(result.error);
  return result.value.executionHistory;
}

function roundTrip(value: Evaluation): Evaluation {
  const result = validateEvaluation(JSON.parse(JSON.stringify(value)));
  if (!result.valid) throw new Error(result.error);
  return result.value;
}

function expectInvalid(value: unknown, pattern: RegExp): void {
  expect(validateEvaluation(value)).toMatchObject({
    valid: false,
    error: expect.stringMatching(pattern),
  });
}

describe("Retained Evaluation execution history", () => {
  it("retains subordinate history as a frozen canonical copy without mutating the input", () => {
    const input = evaluation();
    const snapshot = JSON.parse(JSON.stringify(input));
    const history = validHistory(input);

    expect(history).toEqual(fullHistory);
    expect(input).toEqual(snapshot);
    expect(history.operations[0]).not.toBe(fullHistory.operations[0]);
    for (const frozen of [
      history,
      history.operations,
      history.results,
      history.ambiguities,
      history.stops,
      history.operations[0],
      (history.operations[0] as TransformApplication).definition,
      history.operations[0]?.planning,
      history.operations[0]?.execution,
      history.results[3],
      (history.results[3] as DerivedRelationResult).derivedFrom,
      history.ambiguities[0],
      history.stops[0],
    ]) {
      expect(Object.isFrozen(frozen)).toBe(true);
    }
  });

  it("permits an empty history for a zero-Transform Evaluation", () => {
    const empty = { operations: [], results: [], ambiguities: [], stops: [] };
    expect(validHistory(evaluation({ executionHistory: empty }))).toEqual(empty);
  });

  it("keeps per-operation planning and execution distinctions open and unrelated (PC-1)", () => {
    const statuses = [
      ["planned", "executed"],
      ["not-planned", "executed"],
      ["planned", "planned-but-not-entered"],
      ["planned", "blocked"],
      ["planned", "legally-stopped"],
      ["not-applicable", "not-applicable"],
      ["researcher-defined-planning", "researcher-defined-execution"],
    ] as const;
    const operations = statuses.map(([planning, execution], index) => ({
      ...transformApplication,
      localId: `op-${index}`,
      planning: { status: planning },
      execution: { status: execution, details: `Why operation ${index} ran or did not run.` },
    }));
    const history = validHistory(
      withHistory({ operations, results: [], ambiguities: [], stops: [] }),
    );

    expect(
      history.operations.map((operation) => [
        operation.planning.status,
        operation.execution.status,
      ]),
    ).toEqual(statuses.map((pair) => [...pair]));
    expect(history.operations[2]?.execution.details).toBe(
      "Why operation 2 ran or did not run.",
    );
    for (const status of ["completed", "incomplete"]) {
      const result = validateEvaluation({
        ...withHistory({ operations, results: [], ambiguities: [], stops: [] }),
        completion: { status },
      });
      expect(result.valid && result.value.completion.status).toBe(status);
    }
  });

  it("keeps a completed Evaluation compatible with retained contradicting results (Pressure Case 1)", () => {
    const result = validateEvaluation(evaluation());
    expect(result.valid).toBe(true);
    if (!result.valid) return;
    expect(result.value.completion).toEqual({ status: "completed" });
    expect(result.value.executionHistory.results[0]).toMatchObject({
      outcome: "contradiction",
    });
    expect(result.value.executionHistory.results.map((item) => item.outcome)).toEqual([
      "contradiction",
      "positive",
      "negative",
      "unresolved",
      "ambiguous",
    ]);
  });

  it("retains legal stops and blocked prerequisites without rejection or contradiction (Pressure Cases 2-3)", () => {
    const legallyStopped = validHistory(
      evaluation({
        executionHistory: {
          operations: [],
          results: [],
          ambiguities: [],
          stops: [
            { localId: "stop-1", kind: "legal-stop", operationId: null, statement: "Not applicable." },
          ],
        },
        completion: { status: "completed" },
      }),
    );
    expect(legallyStopped.stops).toEqual([
      { localId: "stop-1", kind: "legal-stop", operationId: null, statement: "Not applicable." },
    ]);
    expect(legallyStopped.results).toEqual([]);

    const blocked = validHistory(
      withHistory({
        operations: [notEnteredApplication],
        results: [],
        ambiguities: [],
        stops: [fullHistory.stops[0]],
      }),
    );
    expect(blocked.stops[0]?.kind).toBe("blocked");
    expect(blocked.results).toEqual([]);

    for (const kind of ["rejected", "failed", "contradiction", "stopped", ""]) {
      expectInvalid(
        withHistory({ stops: [{ ...fullHistory.stops[0], kind }] }),
        /"legal-stop" or "blocked"/u,
      );
    }
  });

  it("preserves the original Plan separately from appended amendments across a plain-data round trip (Pressure Case 17)", () => {
    const first = validateEvaluation(
      evaluation({
        planAmendments: [{ content: "P1: first amendment." }, { content: "P2: second." }],
      }),
    );
    expect(first.valid).toBe(true);
    if (!first.valid) return;
    const reloaded = roundTrip(first.value);

    expect(reloaded.plan).toEqual({ status: "planned", content: "P0: original plan." });
    expect(reloaded.planAmendments).toEqual([
      { content: "P1: first amendment." },
      { content: "P2: second." },
    ]);
    expect(reloaded.executionHistory).toEqual(fullHistory);
  });

  it("keeps researcher judgment and deterministic results distinct and rejects both collapses (Pressure Case 18)", () => {
    const history = validHistory(evaluation());
    const reloaded = roundTrip(evaluation() as unknown as Evaluation);
    expect(history.results.find((item) => item.localId === "res-j1")?.kind).toBe(
      "researcher-judgment",
    );
    expect(reloaded.executionHistory.results.map((item) => item.kind)).toEqual([
      "transform-result",
      "relation-result",
      "relation-result",
      "derived-relation-result",
      "researcher-judgment",
    ]);

    for (const kind of ["transform-result", "relation-result"]) {
      expectInvalid(
        withHistory({ results: [{ ...researcherJudgment, kind }] }),
        /cannot be produced by ResearcherOperation "op-j1"/u,
      );
    }
    expectInvalid(
      withHistory({ results: [{ ...positiveRelation, kind: "researcher-judgment" }] }),
      /ResearcherJudgment "res-r1" cannot be produced by TransformApplication "op-r1"/u,
    );
    expectInvalid(
      withHistory({ results: [{ ...researcherJudgment, producedBy: "op-c1" }] }),
      /cannot be produced by CompositionApplication/u,
    );
    expectInvalid(
      withHistory({ results: [{ ...positiveRelation, producedBy: "op-c1" }] }),
      /RelationResult "res-r1" cannot be produced by CompositionApplication/u,
    );
    expectInvalid(
      withHistory({
        results: [positiveRelation, negativeRelation, { ...derivedRelation, producedBy: "op-r1" }],
      }),
      /DerivedRelationResult "res-d1" cannot be produced by TransformApplication/u,
    );
  });

  it("retains the definition identity and version actually used without recomputation (AC-P13)", () => {
    const secondVersion: TransformApplication = {
      ...transformApplication,
      localId: "op-t2",
      definition: { id: "transform-definition-a", version: "1.1.0" },
    };
    const laterResult: TransformResult = {
      ...transformResult,
      localId: "res-t2",
      producedBy: "op-t2",
      outcome: "positive",
      content: "The later definition maps to the Target.",
    };
    const validated = validateEvaluation(
      withHistory({
        operations: [transformApplication, secondVersion],
        results: [transformResult, laterResult],
        ambiguities: [],
        stops: [],
      }),
    );
    if (!validated.valid) throw new Error(validated.error);
    const history = validated.value.executionHistory;
    const reloaded = roundTrip(validated.value);

    for (const retained of [history, reloaded.executionHistory]) {
      expect(
        retained.operations.map((operation) =>
          operation.kind === "researcher-operation" ? null : operation.definition,
        ),
      ).toEqual([
        { id: "transform-definition-a", version: "1.0.0" },
        { id: "transform-definition-a", version: "1.1.0" },
      ]);
      expect(retained.results).toEqual([transformResult, laterResult]);
    }

    for (const definition of [
      { id: "transform-definition-a" },
      { id: "transform-definition-a", version: " " },
      { id: "", version: "1" },
      { id: "transform-definition-a", version: "1", qualified: true },
      "transform-definition-a@1",
      null,
    ]) {
      expectInvalid(
        withHistory({ operations: [{ ...transformApplication, definition }], results: [], ambiguities: [], stops: [] }),
        /definition must contain exactly a non-whitespace id and version/u,
      );
    }
  });

  it("traces derived relations to their input relations and composition rule (D5-RC)", () => {
    const chained: DerivedRelationResult = {
      ...derivedRelation,
      localId: "res-d2",
      derivedFrom: ["res-d1", "res-r1"],
    };
    const history = validHistory(
      withHistory({ results: [...fullHistory.results, chained] }),
    );
    expect(history.results.at(-1)).toEqual(chained);
    const producer = history.operations.find(
      (operation) => operation.localId === derivedRelation.producedBy,
    );
    expect(producer).toEqual(compositionApplication);

    const base = [transformResult, positiveRelation, negativeRelation, researcherJudgment];
    const cases: readonly [unknown, RegExp][] = [
      [{ ...derivedRelation, derivedFrom: [] }, /non-empty array/u],
      [{ ...derivedRelation, derivedFrom: "res-r1" }, /non-empty array/u],
      [{ ...derivedRelation, derivedFrom: [" "] }, /non-empty array/u],
      [{ ...derivedRelation, derivedFrom: ["missing"] }, /RelationResult or DerivedRelationResult/u],
      [{ ...derivedRelation, derivedFrom: ["res-t1"] }, /RelationResult or DerivedRelationResult/u],
      [{ ...derivedRelation, derivedFrom: ["res-j1"] }, /RelationResult or DerivedRelationResult/u],
      [{ ...derivedRelation, derivedFrom: ["op-r1"] }, /RelationResult or DerivedRelationResult/u],
      [{ ...derivedRelation, derivedFrom: ["res-d1"] }, /cannot be derived from itself/u],
    ];
    for (const [derived, pattern] of cases) {
      expectInvalid(withHistory({ results: [...base, derived] }), pattern);
    }
    expectInvalid(
      withHistory({
        results: [
          ...base,
          { ...derivedRelation, derivedFrom: ["res-d2"] },
          { ...chained, derivedFrom: ["res-d1"] },
        ],
      }),
      /must not form a derivation cycle/u,
    );
    expectInvalid(
      withHistory({ results: [...base, { ...positiveRelation, localId: "res-x", derivedFrom: ["res-r2"] }] }),
      /RelationResult must contain exactly the RelationResult fields/u,
    );
  });

  it("validates a wide derived child reached through another derived result without an argument-limit failure (AUD-001)", () => {
    // Well above typical engine spread-argument limits; no exact threshold is assumed.
    const width = 500_000;
    const leaf: RelationResult = { ...positiveRelation, localId: "leaf" };
    const wide: DerivedRelationResult = {
      ...derivedRelation,
      localId: "wide",
      derivedFrom: new Array<string>(width).fill("leaf"),
    };
    const top: DerivedRelationResult = {
      ...derivedRelation,
      localId: "top",
      derivedFrom: ["wide"],
    };
    const wideHistory = (results: readonly unknown[]) =>
      evaluation({
        executionHistory: {
          operations: [relationApplication, compositionApplication],
          results,
          ambiguities: [],
          stops: [],
        },
      });

    const result = validateEvaluation(wideHistory([leaf, wide, top]));
    expect(result.valid).toBe(true);
    if (!result.valid) throw new Error(result.error);
    const retained = result.value.executionHistory.results;
    expect(retained.map((item) => item.localId)).toEqual(["leaf", "wide", "top"]);
    const retainedWide = retained[1] as DerivedRelationResult;
    expect(retainedWide.derivedFrom).not.toBe(wide.derivedFrom);
    expect(Object.isFrozen(retainedWide.derivedFrom)).toBe(true);
    expect(retainedWide.derivedFrom.length).toBe(width);
    expect(retainedWide.derivedFrom.every((source) => source === "leaf")).toBe(true);
    expect((retained[2] as DerivedRelationResult).derivedFrom).toEqual(["wide"]);

    const cyclicWide = { ...wide, derivedFrom: [...wide.derivedFrom, "top"] };
    expectInvalid(
      wideHistory([leaf, top, cyclicWide]),
      /DerivedRelationResult "top" derivedFrom must not form a derivation cycle/u,
    );
  });

  it("requires unique Evaluation-local ids and resolves references only within the same history", () => {
    expectInvalid(
      withHistory({ operations: [transformApplication, { ...relationApplication, localId: "op-t1" }] }),
      /localId "op-t1" must be unique/u,
    );
    expectInvalid(
      withHistory({ results: [{ ...transformResult, localId: "op-t1" }] }),
      /localId "op-t1" must be unique/u,
    );
    expectInvalid(
      withHistory({ stops: [{ ...fullHistory.stops[0], localId: "res-j1" }] }),
      /localId "res-j1" must be unique/u,
    );
    expectInvalid(
      withHistory({ ambiguities: [{ localId: "stop-1", operationId: null, statement: "s" }] }),
      /localId "stop-1" must be unique/u,
    );
    expectInvalid(
      withHistory({ results: [{ ...transformResult, producedBy: "op-missing" }] }),
      /producedBy must reference an operation in the same Evaluation/u,
    );
    expectInvalid(
      withHistory({ results: [{ ...transformResult, producedBy: "res-r1" }] }),
      /producedBy must reference an operation in the same Evaluation/u,
    );
    expectInvalid(
      withHistory({ ambiguities: [{ localId: "amb-1", operationId: "res-j1", statement: "s" }] }),
      /Record "amb-1" operationId must reference an operation/u,
    );
    expectInvalid(
      withHistory({ stops: [{ ...fullHistory.stops[0], operationId: "op-elsewhere" }] }),
      /Record "stop-1" operationId must reference an operation/u,
    );

    const first = validHistory(evaluation());
    const second = validHistory(evaluation({ id: "evaluation-2" }));
    expect(second.results.map((item) => item.localId)).toEqual(
      first.results.map((item) => item.localId),
    );
  });

  it("rejects global identity, ownership, qualification, and Governance fields on subordinate records (D9-C, AC-P14, AC-P15)", () => {
    const forbidden = {
      id: "global-1",
      researchRunId: "run-1",
      evaluationId: "evaluation-1",
      qualified: true,
      qualification: "QUALIFIED_RESEARCH_TRANSFORM",
      governance: "frozen",
      current: true,
      effective: true,
      supersedes: "res-r1",
    };
    for (const [key, extra] of Object.entries(forbidden)) {
      const patch = { [key]: extra };
      for (const value of [
        withHistory({ operations: [{ ...transformApplication, ...patch }, ...fullHistory.operations.slice(1)] }),
        withHistory({ operations: [...fullHistory.operations.slice(0, 3), { ...researcherOperation, ...patch }, notEnteredApplication] }),
        withHistory({ results: [{ ...transformResult, ...patch }, ...fullHistory.results.slice(1)] }),
        withHistory({ results: [...fullHistory.results.slice(0, 3), { ...derivedRelation, ...patch }, researcherJudgment] }),
        withHistory({ ambiguities: [{ ...fullHistory.ambiguities[0], ...patch }] }),
        withHistory({ stops: [{ ...fullHistory.stops[0], ...patch }] }),
        evaluation({ executionHistory: { ...fullHistory, ...patch } }),
      ]) {
        expectInvalid(value, /must contain exactly/u);
      }
    }
  });

  it("rejects malformed history shapes", () => {
    const malformedHistories: readonly unknown[] = [
      null,
      undefined,
      [],
      "history",
      { operations: [], results: [], ambiguities: [] },
      { operations: null, results: [], ambiguities: [], stops: [] },
      { operations: [], results: {}, ambiguities: [], stops: [] },
    ];
    for (const executionHistory of malformedHistories) {
      expectInvalid(evaluation({ executionHistory }), /EvaluationExecutionHistory must contain exactly/u);
    }

    const malformedOperations: readonly [unknown, RegExp][] = [
      [null, /must be a TransformApplication, CompositionApplication, or ResearcherOperation/u],
      [{ ...transformApplication, kind: "relation-application" }, /must be a TransformApplication/u],
      [{ ...transformApplication, kind: undefined }, /must be a TransformApplication/u],
      [{ ...transformApplication, kind: { toString: () => "transform-application" } }, /must be a TransformApplication/u],
      [{ ...transformApplication, kind: "toString" }, /must be a TransformApplication/u],
      [{ ...transformApplication, description: "d" }, /TransformApplication must contain exactly/u],
      [{ ...researcherOperation, definition: transformApplication.definition }, /ResearcherOperation must contain exactly/u],
      [{ ...transformApplication, localId: " " }, /TransformApplication requires a non-whitespace localId/u],
      [{ ...researcherOperation, description: "" }, /ResearcherOperation requires a non-whitespace description/u],
      [{ ...transformApplication, planning: null }, /planning must contain exactly one non-whitespace status/u],
      [{ ...transformApplication, planning: { status: "planned", reason: "r" } }, /planning must contain exactly/u],
      [{ ...compositionApplication, execution: null }, /CompositionApplication execution must contain exactly/u],
      [{ ...transformApplication, execution: { status: "executed" } }, /execution must contain exactly/u],
      [{ ...transformApplication, execution: { status: " ", details: "d" } }, /execution must contain exactly/u],
    ];
    for (const [operation, pattern] of malformedOperations) {
      expectInvalid(withHistory({ operations: [operation], results: [], ambiguities: [], stops: [] }), pattern);
    }

    const malformedResults: readonly [unknown, RegExp][] = [
      [null, /must be a TransformResult, RelationResult, DerivedRelationResult, or ResearcherJudgment/u],
      [{ ...transformResult, kind: "judgment" }, /must be a TransformResult/u],
      [{ ...transformResult, kind: ["transform-result"] }, /must be a TransformResult/u],
      [{ ...transformResult, localId: "" }, /TransformResult requires a non-whitespace localId/u],
      [{ ...transformResult, producedBy: null }, /requires a non-whitespace producedBy/u],
      [{ ...transformResult, outcome: " " }, /requires a non-whitespace outcome and content/u],
      [{ ...transformResult, content: 4 }, /requires a non-whitespace outcome and content/u],
      [{ kind: "transform-result", localId: "res-t1", producedBy: "op-t1", outcome: "o" }, /TransformResult must contain exactly/u],
      [{ ...derivedRelation, derivedFrom: undefined }, /derivedFrom must be a non-empty array/u],
      [
        {
          kind: "derived-relation-result",
          localId: "res-d1",
          producedBy: "op-c1",
          outcome: "o",
          content: "c",
        },
        /DerivedRelationResult must contain exactly/u,
      ],
    ];
    for (const [result, pattern] of malformedResults) {
      expectInvalid(withHistory({ results: [result] }), pattern);
    }

    const malformedRecords: readonly [Partial<Record<keyof EvaluationExecutionHistory, unknown>>, RegExp][] = [
      [{ ambiguities: [null] }, /EvaluationAmbiguityRecord must contain exactly/u],
      [{ ambiguities: [{ localId: "amb-1", statement: "s" }] }, /EvaluationAmbiguityRecord must contain exactly/u],
      [{ ambiguities: [{ localId: "amb-1", operationId: null, statement: " " }] }, /non-whitespace localId and statement/u],
      [{ ambiguities: [{ localId: "amb-1", operationId: 7, statement: "s" }] }, /operationId must be null or a non-whitespace localId/u],
      [{ stops: [{ localId: "stop-1", kind: "blocked", statement: "s" }] }, /EvaluationStopRecord must contain exactly/u],
      [{ stops: [{ ...fullHistory.stops[0], localId: " " }] }, /non-whitespace localId and statement/u],
      [{ stops: [{ ...fullHistory.stops[0], operationId: "" }] }, /operationId must be null or a non-whitespace localId/u],
    ];
    for (const [patch, pattern] of malformedRecords) {
      expectInvalid(withHistory(patch), pattern);
    }
  });

  it("keeps owner resolution separate from Evaluation-local history references", () => {
    const state = { runs: [{ id: "run-1" }], observations: [] };
    const owned = validateEvaluationInResearchRunContext(evaluation(), state);
    expect(owned.valid).toBe(true);
    if (owned.valid) expect(owned.value.executionHistory).toEqual(fullHistory);

    expect(
      validateEvaluationInResearchRunContext(evaluation({ researchRunId: "run-2" }), state),
    ).toMatchObject({ valid: false, error: expect.stringMatching(/existing ResearchRun/u) });
    expect(
      validateEvaluationInResearchRunContext(
        withHistory({ results: [{ ...transformResult, producedBy: "op-missing" }] }),
        state,
      ),
    ).toMatchObject({ valid: false, error: expect.stringMatching(/same Evaluation/u) });
  });
});
