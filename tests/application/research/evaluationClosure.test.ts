import { IDBFactory, IDBDatabase as FakeDatabase } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import { closeEvaluation, validateEvaluation } from "../../../src/core/research/index.js";
import type { Assessment, Evaluation, EvaluationFormalClosure, ResearchState } from "../../../src/core/research/index.js";
import {
  decodeEvaluationAssessmentDataset,
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDatasetEvolution,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistencePort,
  EvaluationAssessmentPersistenceSaveResult,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import { EvaluationClosureService } from "../../../src/application/research/EvaluationClosureService.js";
import { IndexedDbEvaluationAssessmentPersistence } from "../../../src/platform/browser/IndexedDbEvaluationAssessmentPersistence.js";

const context: ResearchState = { runs: [{ id: "run-1" }, { id: "run-2" }], observations: [] };
const databaseName = "bible-research-evaluation-assessment";
const storeName = "evaluation-assessment";

function evaluation(id = "evaluation-1"): Evaluation {
  return {
    id, researchRunId: "run-1",
    purpose: { statement: "  Examine material without assuming Target support.\n" },
    targetSet: { targets: [{ kind: "observation", id: "external-observation" }] },
    scope: { statement: "Original scope." },
    inputSet: { inputs: [{ reference: { kind: "assessment", id: "external-assessment" }, use: "comparison" }] },
    plan: { status: "planned", content: "P0: Original." },
    planAmendments: [{ content: "P1: First." }, { content: "P2: Second." }],
    executionRecord: { status: "incomplete", details: "Definitively ceased, with gaps retained." },
    executionHistory: {
      operations: [
        {
          kind: "transform-application", localId: "transform",
          definition: { id: "historical-transform", version: "0.1.0" },
          planning: { status: "planned" }, execution: { status: "executed", details: "Historical execution." },
        },
        {
          kind: "composition-application", localId: "composition",
          definition: { id: "historical-composition", version: "0.2.0" },
          planning: { status: "not-planned" }, execution: { status: "executed", details: "Historical composition." },
        },
        {
          kind: "researcher-operation", localId: "researcher", description: "Researcher judgment.",
          planning: { status: "planned" }, execution: { status: "executed", details: "Authored judgment." },
        },
        {
          kind: "transform-application", localId: "not-entered",
          definition: { id: "unused-rule", version: "1" },
          planning: { status: "planned" }, execution: { status: "planned-but-not-entered", details: "Missing prerequisite." },
        },
      ],
      results: [
        { kind: "transform-result", localId: "negative", producedBy: "transform", outcome: "contradiction", content: "Contradicts Target." },
        { kind: "relation-result", localId: "positive", producedBy: "transform", outcome: "positive", content: "Partial relation." },
        { kind: "relation-result", localId: "not-applicable", producedBy: "transform", outcome: "not-applicable", content: "Outside scope." },
        { kind: "derived-relation-result", localId: "derived", producedBy: "composition", derivedFrom: ["positive"], outcome: "unresolved", content: "Alternative with coverage gaps." },
        { kind: "researcher-judgment", localId: "judgment", producedBy: "researcher", outcome: "ambiguous", content: "Researcher judgment, not deterministic output." },
      ],
      ambiguities: [{ localId: "ambiguity", operationId: "transform", statement: "Open unresolved ambiguity." }],
      stops: [
        { kind: "blocked", localId: "blocked", operationId: "not-entered", statement: "Prerequisite unavailable." },
        { kind: "legal-stop", localId: "stop", operationId: null, statement: "Definitive legal stop." },
      ],
    },
    completion: { status: "incomplete" },
    outcomePackage: { outcomes: [
      { statement: "Contradictory and negative outcomes." },
      { statement: "Positive but unresolved relation." },
      { statement: "Ambiguity, not-applicable work, gaps, alternatives and stopped work retained." },
    ] },
  };
}

function declaration(record: Evaluation): EvaluationFormalClosure {
  const history = record.executionHistory;
  return {
    executionDisposition: "definitively-ceased", noFurtherExecution: true,
    materialHistory: {
      complete: true,
      localIds: [...history.operations, ...history.results, ...history.ambiguities, ...history.stops]
        .map((item) => item.localId),
      outcomeStatements: record.outcomePackage?.outcomes.map((outcome) => outcome.statement) ?? [],
    },
  };
}

function dataset(records = [evaluation()], assessments: readonly Assessment[] = []): EvaluationAssessmentDataset {
  return { format: EVALUATION_ASSESSMENT_FORMAT, version: EVALUATION_ASSESSMENT_VERSION, evaluations: records, assessments };
}

function closed(record = evaluation()): Evaluation {
  const result = closeEvaluation(record, declaration(record), context);
  if (!result.valid) throw new Error(result.error);
  return result.value;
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
      const transaction = database.transaction(storeName, write === undefined ? "readonly" : "readwrite");
      const store = transaction.objectStore(storeName);
      const request = write === undefined ? store.get("active-dataset") : store.put(write, "active-dataset");
      transaction.oncomplete = () => resolve(request.result);
      transaction.onabort = () => reject(transaction.error ?? new Error("Raw transaction aborted."));
    });
  } finally {
    database.close();
  }
}

afterEach(() => { vi.restoreAllMocks(); vi.useRealTimers(); });

describe("Explicit Evaluation formal closure", () => {
  it("does not infer closure from Completion, validation, or serialization", () => {
    const complete = { ...evaluation(), completion: { status: "completed" } };
    expect(validateEvaluation(complete)).toEqual({ valid: true, value: complete });
    expect(decodeEvaluationAssessmentDataset(JSON.parse(JSON.stringify(dataset([complete])))))
      .toEqual({ valid: true, value: dataset([complete]) });
    expect(complete).not.toHaveProperty("formalClosure");
    expect(closeEvaluation(complete, undefined, context).valid).toBe(false);
  });

  it("explicitly closes the same identity/owner and complete adverse/incomplete history without Assessment", () => {
    const record = evaluation();
    const result = closed(record);
    const { formalClosure, ...retained } = result;
    expect(retained).toEqual(record);
    expect(formalClosure).toEqual(declaration(record));
    expect(record).not.toHaveProperty("formalClosure");
    expect(Object.isFrozen(record)).toBe(false);
    expect(Object.isFrozen(result.formalClosure?.materialHistory.localIds)).toBe(true);
    expect(Object.isFrozen(result.planAmendments)).toBe(true);
  });

  it.each(["finished", "definitively-ceased"] as const)("allows explicit %s without interpreting open execution status", (executionDisposition) => {
    const record = evaluation();
    expect(closeEvaluation(record, { ...declaration(record), executionDisposition }, context).valid).toBe(true);
  });

  it("rejects paused, absent or unconfirmed material declarations", () => {
    const record = evaluation();
    const act = declaration(record);
    for (const invalid of [
      null, {}, { ...act, executionDisposition: "paused" }, { ...act, noFurtherExecution: false },
      { ...act, materialHistory: { ...act.materialHistory, complete: false } },
      { ...act, materialHistory: { ...act.materialHistory, localIds: [] } },
      { ...act, materialHistory: { ...act.materialHistory, localIds: [...act.materialHistory.localIds, "omitted-material"] } },
      { ...act, materialHistory: { ...act.materialHistory, outcomeStatements: ["missing required outcome"] } },
    ]) expect(closeEvaluation(record, invalid, context).valid).toBe(false);
  });

  it("rejects absent outcomes, invalid local references, missing owner and invalid complete context", () => {
    const record = evaluation();
    expect(closeEvaluation({ ...record, outcomePackage: null }, declaration(record), context).valid).toBe(false);
    expect(closeEvaluation({ ...record, researchRunId: "missing" }, declaration(record), context).valid).toBe(false);
    expect(closeEvaluation(record, declaration(record), { runs: [], observations: [] }).valid).toBe(false);
    expect(closeEvaluation(record, declaration(record), { runs: [{ id: "run-1" }, { id: "run-1" }], observations: [] }).valid).toBe(false);
    expect(closeEvaluation({ ...record, executionHistory: {
      ...record.executionHistory, results: [{ ...record.executionHistory.results[0], producedBy: "missing" }],
    } }, declaration(record), context).valid).toBe(false);
  });

  it("does not invent a minimum outcome/result cardinality or require an original Plan", () => {
    const record = { ...evaluation(), plan: null, planAmendments: [], outcomePackage: { outcomes: [] },
      executionHistory: { operations: [], results: [], ambiguities: [], stops: [] } };
    expect(closeEvaluation(record, declaration(record), context).valid).toBe(true);
  });

  it("rejects repeated closure and a stored closure with missing material", () => {
    const record = closed();
    expect(closeEvaluation(record, declaration(record), context).valid).toBe(false);
    expect(validateEvaluation({ ...record, outcomePackage: null }).valid).toBe(false);
    expect(validateEvaluation({ ...record, formalClosure: undefined }).valid).toBe(false);
  });

  it("protects every closed field from same-ID reconstruction/append/removal, but permits distinct later research", () => {
    const historical = closed();
    const original = dataset([historical]);
    const changes: Evaluation[] = [
      { ...historical, researchRunId: "run-2" },
      { ...historical, purpose: { statement: "New purpose." } },
      { ...historical, targetSet: { targets: [] } },
      { ...historical, scope: { statement: "New scope." } },
      { ...historical, inputSet: { inputs: [] } },
      { ...historical, plan: { status: "planned", content: "Rewritten P0." } },
      { ...historical, planAmendments: [...historical.planAmendments, { content: "Post-closure append." }] },
      { ...historical, planAmendments: [...historical.planAmendments].reverse() },
      { ...historical, executionRecord: { status: "executed", details: "Changed." } },
      { ...historical, completion: { status: "completed" } },
      { ...historical, outcomePackage: { outcomes: [{ statement: "New outcome." }] } },
      { ...historical, formalClosure: { ...historical.formalClosure!, executionDisposition: "finished" } },
      { ...historical, executionHistory: { ...historical.executionHistory, operations: [] } },
      { ...historical, executionHistory: { ...historical.executionHistory, ambiguities: [] } },
      { ...historical, executionHistory: { ...historical.executionHistory, stops: [] } },
    ];
    const { formalClosure: removed, ...reopened } = historical;
    expect(removed).toBeDefined();
    for (const next of [...changes, reopened]) {
      expect(validateEvaluationAssessmentDatasetEvolution(original, dataset([next]), context).valid).toBe(false);
    }
    expect(validateEvaluationAssessmentDatasetEvolution(original, dataset([]), context).valid).toBe(false);
    expect(validateEvaluationAssessmentDatasetEvolution(original, dataset([historical, evaluation("later")]), context).valid).toBe(true);
  });
});

describe("Actual IndexedDB Evaluation closure and reload", () => {
  it("acknowledges and reloads the exact complete closed history through a fresh adapter and service", async () => {
    const factory = new IDBFactory();
    const source = evaluation();
    const initial = dataset([source, evaluation("evaluation-2")]);
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    expect(await adapter.save(initial, context)).toEqual({ status: "acknowledged" });
    const service = new EvaluationClosureService(adapter);
    expect((await service.reload(context)).status).toBe("loaded");
    const result = await service.close(source.id, declaration(source), context);
    expect(result.status).toBe("closed");
    const restarted = new EvaluationClosureService(new IndexedDbEvaluationAssessmentPersistence(factory));
    const reloaded = await restarted.reload(context);
    expect(reloaded).toEqual({ status: "loaded", dataset: dataset([closed(source), initial.evaluations[1]!]) });
    expect((await restarted.close(source.id, declaration(source), context)).status).toBe("invalid");
    const raw = await rawAccess(factory);
    expect(JSON.parse(String(raw))).toEqual(dataset([closed(source), initial.evaluations[1]!]));
  });

  it("isolates every nested caller reference from durable history and freezes reload values", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const source = evaluation();
    const act = declaration(source);
    const expected = closed(source);
    await adapter.save(dataset([source]), context);
    const service = new EvaluationClosureService(adapter);
    await service.reload(context);
    await service.close(source.id, act, context);
    Reflect.set(source.planAmendments, "0", { content: "Changed amendment." });
    Reflect.set(source, "purpose", { statement: "Changed purpose." });
    Reflect.set(source.plan!, "content", "Changed plan.");
    Reflect.set(source.executionHistory.operations[0]!, "definition", { id: "latest", version: "99" });
    Reflect.set(source.executionHistory.results[0]!, "content", "Changed result.");
    Reflect.set(source.executionHistory.results[3]!, "derivedFrom", ["changed"]);
    Reflect.set(source.executionHistory.ambiguities[0]!, "statement", "Changed ambiguity.");
    Reflect.set(source.executionHistory.stops[0]!, "statement", "Changed stop.");
    Reflect.set(source.outcomePackage!.outcomes[0]!, "statement", "Changed outcome.");
    Reflect.set(act, "executionDisposition", "finished");
    const load = await new IndexedDbEvaluationAssessmentPersistence(factory).load();
    expect(load).toEqual({ status: "decoded", dataset: dataset([expected]) });
    if (load.status !== "decoded") throw new Error("Expected decoded history.");
    expect(Reflect.set(load.dataset.evaluations[0]!, "scope", { statement: "Rewritten." })).toBe(false);
    expect(Reflect.set(load.dataset.evaluations[0]!.formalClosure!, "noFurtherExecution", false)).toBe(false);
  });

  it("rejects reconstructed same-ID writes atomically, including stale omission, and retains unrelated Assessments", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const existingAssessment: Assessment = {
      id: "assessment", researchRunId: "run-2", subject: { references: [] },
      evaluationBasis: { evaluations: [] }, epistemicStatement: { statement: "Retained, not created by closure." },
      boundarySet: { kind: "boundary-set", items: [] },
      materialUnresolvedSet: { kind: "material-unresolved-set", items: [] },
    };
    const original = dataset([closed(), evaluation("other")], [existingAssessment]);
    await adapter.save(original, context);
    for (const next of [
      dataset([{ ...original.evaluations[0]!, scope: { statement: "Rewritten." } }, evaluation("other")], [existingAssessment]),
      dataset([original.evaluations[0]!], [existingAssessment]),
      dataset([...original.evaluations], []),
    ]) expect(await adapter.save(next, context)).toMatchObject({ status: "known-non-commit", kind: "invalid-dataset" });
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: original });
  });

  it("retains version-1 data as unclosed without load-time rewrite, then explicitly closes into version 2", async () => {
    const factory = new IDBFactory();
    const legacy = { ...dataset(), version: 1 };
    const raw = JSON.stringify(legacy);
    await rawAccess(factory, raw);
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: legacy });
    expect(await rawAccess(factory)).toBe(raw);
    const service = new EvaluationClosureService(adapter);
    await service.reload(context);
    expect((await service.close("evaluation-1", declaration(evaluation()), context)).status).toBe("closed");
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: dataset([closed()]) });
    expect(decodeEvaluationAssessmentDataset({ ...dataset([closed()]), version: 1 }).valid).toBe(false);
  });

  it("distinguishes missing, malformed, unsupported and invalid-semantic storage without rewriting it", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    expect(await adapter.load()).toEqual({ status: "no-data" });
    for (const [raw, status] of [
      ["invalid JSON", "malformed-or-invalid"],
      [JSON.stringify({ ...dataset(), version: 99 }), "unsupported-format"],
      [JSON.stringify({ ...dataset(), evaluations: [{}] }), "malformed-or-invalid"],
      [JSON.stringify({ ...dataset(), version: 1, evaluations: [closed()] }), "malformed-or-invalid"],
    ]) {
      await rawAccess(factory, raw);
      expect(await adapter.load()).toMatchObject({ status });
      expect(await adapter.save(dataset(), context)).toMatchObject({ status: "known-non-commit", kind: "invalid-stored-state" });
      expect(await rawAccess(factory)).toBe(raw);
    }
  });

  it("preserves acknowledged unclosed history after an actual write transaction abort", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const original = dataset();
    await adapter.save(original, context);
    const service = new EvaluationClosureService(adapter);
    await service.reload(context);
    const originalTransaction = FakeDatabase.prototype.transaction;
    let writeObserved = false;
    vi.spyOn(FakeDatabase.prototype, "transaction").mockImplementation(function (this: IDBDatabase, ...args) {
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
    expect(await service.close("evaluation-1", declaration(evaluation()), context)).toMatchObject({
      status: "known-non-commit", kind: "write-failure",
    });
    expect(writeObserved).toBe(true);
    expect(service.getSnapshot()).toEqual({ status: "ready", dataset: original });
    vi.restoreAllMocks();
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: original });
  });

  it("does not claim durable closure when actual transaction completion is unobserved; a fresh load resolves uncertainty", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(dataset(), context);
    const service = new EvaluationClosureService(adapter);
    await service.reload(context);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let committed!: () => void;
    const commitObservedByTest = new Promise<void>((resolve) => { committed = resolve; });
    const originalTransaction = FakeDatabase.prototype.transaction;
    vi.spyOn(FakeDatabase.prototype, "transaction").mockImplementation(function (this: IDBDatabase, ...args) {
      const transaction = originalTransaction.apply(this, args);
      if (args[1] === "readwrite") {
        const add = transaction.addEventListener.bind(transaction);
        add("complete", committed);
        vi.spyOn(transaction, "addEventListener").mockImplementation((type, listener, options) => {
          if (type !== "complete") add(type, listener, options);
        });
      }
      return transaction;
    });
    const closing = service.close("evaluation-1", declaration(evaluation()), context);
    await commitObservedByTest;
    await vi.advanceTimersByTimeAsync(30_000);
    expect(await closing).toMatchObject({ status: "uncertain-outcome" });
    expect(service.getSnapshot()).toMatchObject({ status: "recovery-required" });
    expect((await service.close("evaluation-1", declaration(evaluation()), context)).status).toBe("not-ready");
    vi.restoreAllMocks();
    vi.useRealTimers();
    expect(await service.reload(context)).toEqual({ status: "loaded", dataset: dataset([closed()]) });
  });

  it("blocks closure/reload competition and unexpected write exceptions without success-shaped fallback", async () => {
    let finish!: (value: EvaluationAssessmentPersistenceSaveResult) => void;
    const save = vi.fn(() => new Promise<EvaluationAssessmentPersistenceSaveResult>((resolve) => { finish = resolve; }));
    const port: EvaluationAssessmentPersistencePort = {
      load: async () => ({ status: "decoded", dataset: dataset() }), save,
    };
    const service = new EvaluationClosureService(port);
    expect((await service.close("evaluation-1", declaration(evaluation()), context)).status).toBe("not-ready");
    await service.reload(context);
    const inFlight = service.close("evaluation-1", declaration(evaluation()), context);
    expect((await service.reload(context)).status).toBe("busy");
    expect((await service.close("evaluation-1", declaration(evaluation()), context)).status).toBe("busy");
    finish({ status: "known-non-commit", kind: "write-failure", error: "Not committed." });
    expect((await inFlight).status).toBe("known-non-commit");
    save.mockImplementation(async () => { throw new Error("Unknown adapter failure."); });
    expect((await service.close("evaluation-1", declaration(evaluation()), context)).status).toBe("uncertain-outcome");
  });

  it("fails reload closed for unresolved owner, read failure, or missing acknowledged history", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(dataset([closed()]), context);
    const service = new EvaluationClosureService(adapter);
    expect((await service.reload({ runs: [], observations: [] })).status).toBe("malformed-or-invalid");
    expect((await service.reload(context)).status).toBe("loaded");
    await rawAccess(factory, JSON.stringify(dataset([])));
    expect((await service.reload(context)).status).toBe("malformed-or-invalid");
    expect(service.getSnapshot()).toMatchObject({ status: "failed" });
    vi.spyOn(FakeDatabase.prototype, "transaction").mockImplementation(() => { throw new Error("Read unavailable."); });
    expect(await adapter.load()).toEqual({ status: "read-failure", error: "Read unavailable." });
  });

  it("preserves explicit unavailable/unsupported load outcomes through the application boundary", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await rawAccess(factory, JSON.stringify({ ...dataset(), version: 99 }));
    const service = new EvaluationClosureService(adapter);
    expect(await service.reload(context)).toMatchObject({ status: "unsupported-format" });
    vi.spyOn(factory, "open").mockImplementation(() => { throw new Error("Storage unavailable."); });
    expect(await adapter.load()).toEqual({ status: "storage-unavailable", error: "Storage unavailable." });
    expect(await service.reload(context)).toEqual({ status: "storage-unavailable", error: "Storage unavailable." });
    expect(await adapter.save(dataset(), context)).toEqual({
      status: "known-non-commit", kind: "storage-unavailable", error: "Storage unavailable.",
    });
  });

  it("checks the current stored predecessor in the same transaction and rejects competing stale snapshots", async () => {
    const factory = new IDBFactory();
    const first = new IndexedDbEvaluationAssessmentPersistence(factory);
    const second = new IndexedDbEvaluationAssessmentPersistence(factory);
    const a = evaluation("a");
    const b = evaluation("b");
    await first.save(dataset([a, b]), context);
    const attempts = await Promise.all([
      first.save(dataset([closed(a), b]), context),
      second.save(dataset([a, closed(b)]), context),
    ]);
    expect(attempts.map((result) => result.status).sort()).toEqual(["acknowledged", "known-non-commit"]);
    const result = await first.load();
    expect(result.status).toBe("decoded");
    if (result.status !== "decoded") throw new Error("Expected dataset.");
    expect(result.dataset.evaluations.filter((record) => record.formalClosure !== undefined)).toHaveLength(1);
  });
});
