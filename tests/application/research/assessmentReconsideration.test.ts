import { IDBFactory, IDBDatabase as FakeDatabase } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  closeEvaluation,
  completeAssessment,
  validateAssessment,
  validateAssessmentReconsiderationGraph,
} from "../../../src/core/research/index.js";
import type { Assessment, Evaluation, ResearchState } from "../../../src/core/research/index.js";
import {
  decodeEvaluationAssessmentDataset,
  EVALUATION_ASSESSMENT_FORMAT,
  validateEvaluationAssessmentDataset,
  validateEvaluationAssessmentDatasetEvolution,
} from "../../../src/application/research/evaluationAssessmentPersistence.js";
import type { EvaluationAssessmentDataset } from "../../../src/application/research/evaluationAssessmentPersistence.js";
import { AssessmentCompletionService } from "../../../src/application/research/AssessmentCompletionService.js";
import { EvaluationClosureService } from "../../../src/application/research/EvaluationClosureService.js";
import { IndexedDbEvaluationAssessmentPersistence } from "../../../src/platform/browser/IndexedDbEvaluationAssessmentPersistence.js";

const context: ResearchState = {
  runs: [{ id: "run-a" }, { id: "run-b" }],
  observations: [],
};

function closedEvaluation(id = "evaluation"): Evaluation {
  const record: Evaluation = {
    id,
    researchRunId: "run-a",
    purpose: { statement: "Evaluate bounded correspondence." },
    targetSet: { targets: [] },
    scope: { statement: "Declared scope." },
    inputSet: { inputs: [] },
    plan: null,
    planAmendments: [],
    executionRecord: { status: "legally-stopped", details: "Unentered work retained." },
    executionHistory: { operations: [], results: [], ambiguities: [], stops: [] },
    completion: { status: "incomplete" },
    outcomePackage: { outcomes: [{ statement: "Unresolved within the boundary." }] },
  };
  const closed = closeEvaluation(record, {
    executionDisposition: "definitively-ceased",
    noFurtherExecution: true,
    materialHistory: {
      complete: true, localIds: [], outcomeStatements: ["Unresolved within the boundary."],
    },
  }, context);
  if (!closed.valid) throw new Error(closed.error);
  return closed.value;
}

function draft(id: string, overrides: Partial<Assessment> = {}): Assessment {
  return {
    id,
    researchRunId: "run-a",
    subject: { references: [{ kind: "subject", id: "shared" }] },
    evaluationBasis: { evaluations: [{ evaluationId: "evaluation" }] },
    epistemicStatement: { statement: "  Bounded judgment.\n" },
    boundarySet: { kind: "boundary-set", items: ["Restricted scope."] },
    materialUnresolvedSet: { kind: "material-unresolved-set", items: ["Open ambiguity."] },
    ...overrides,
  };
}

function completed(id: string, overrides: Partial<Assessment> = {}): Assessment {
  const result = completeAssessment(draft(id, overrides), [closedEvaluation()], context);
  if (!result.valid) throw new Error(result.error);
  return result.value;
}

function dataset(assessments: readonly Assessment[] = []): EvaluationAssessmentDataset {
  return {
    format: EVALUATION_ASSESSMENT_FORMAT,
    version: 2,
    evaluations: [closedEvaluation()],
    assessments,
  };
}

async function openService(factory: IDBFactory): Promise<AssessmentCompletionService> {
  const service = new AssessmentCompletionService(new IndexedDbEvaluationAssessmentPersistence(factory));
  expect((await service.reload(context)).status).toBe("loaded");
  return service;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("Explicit Assessment reconsideration representation and graph", () => {
  it("retains absent versus explicitly empty relations without inferring edges from identical Subject or payload", () => {
    const first = completed("first");
    const second = completed("second");
    const empty = completed("empty", { reconsiders: [] });
    const validated = validateEvaluationAssessmentDataset(dataset([second, empty, first]), context);
    expect(validated.valid).toBe(true);
    if (!validated.valid) throw new Error(validated.error);
    expect(validated.value.assessments[0]).not.toHaveProperty("reconsiders");
    expect(validated.value.assessments[1]?.reconsiders).toEqual([]);
    expect(first.subject).toEqual(second.subject);
    expect(first.epistemicStatement).toEqual(second.epistemicStatement);
  });

  it("accepts explicit same/cross-Run chains, branches and merges with independent payload and unchanged prior ownership", () => {
    const prior = completed("prior");
    const left = completed("left", { reconsiders: ["prior"] });
    const right = completed("right", {
      researchRunId: "run-b", reconsiders: ["prior"],
      subject: { references: [{ kind: "subject", id: "different-subject" }] },
      epistemicStatement: { statement: "A differing bounded judgment." },
    });
    const merge = completed("merge", {
      reconsiders: ["right", "left"], researchRunId: "run-b",
    });
    const records = [merge, right, prior, left];
    expect(validateAssessmentReconsiderationGraph(records)).toEqual({ valid: true, value: records });
    expect(validateEvaluationAssessmentDataset(dataset(records), context).valid).toBe(true);
    expect(validateEvaluationAssessmentDataset(dataset([...records].reverse()), context).valid).toBe(true);
    expect(prior).toEqual(completed("prior"));
    expect(left.id).not.toBe(prior.id);
    expect(right.researchRunId).toBe("run-b");
    expect(prior.researchRunId).toBe("run-a");
    for (const record of records) {
      for (const forbidden of ["supersedes", "current", "effective", "winner", "governance"]) {
        expect(record).not.toHaveProperty(forbidden);
      }
    }
  });

  it.each([
    undefined, null, "prior", {}, [""], [" \n"], [1], [{ id: "prior" }], ["prior", "prior"],
  ])("rejects malformed identities or duplicate edges: %j", (reconsiders) => {
    expect(validateAssessment({ ...draft("later"), reconsiders }).valid).toBe(false);
  });

  it("rejects a self-loop, missing target and uncompleted target without completing or fabricating it", () => {
    expect(validateAssessment({ ...draft("self"), reconsiders: ["self"] })).toMatchObject({
      valid: false, error: expect.stringMatching(/itself/u),
    });
    const later = completed("later", { reconsiders: ["prior"] });
    for (const records of [[later], [later, draft("prior")]]) {
      expect(validateEvaluationAssessmentDataset(dataset(records), context)).toMatchObject({
        valid: false, error: expect.stringMatching(/missing or uncompleted/u),
      });
    }
    expect(draft("prior")).not.toHaveProperty("completion");
  });

  it.each([2, 4])("rejects a %i-node cycle within or across Runs independent of array order", (length) => {
    for (const crossRun of [false, true]) {
      const records = Array.from({ length }, (_, index) => completed(`a-${index}`, {
        researchRunId: crossRun && index % 2 !== 0 ? "run-b" : "run-a",
        reconsiders: [`a-${(index + 1) % length}`],
      }));
      for (const ordered of [records, [...records].reverse()]) {
        expect(decodeEvaluationAssessmentDataset(dataset(ordered))).toMatchObject({
          valid: false, error: expect.stringMatching(/cycle/u),
        });
      }
    }
  });

  it("validates a deep DAG iteratively without using lexical or dataset order as historical direction", () => {
    const base = completed("base");
    const records: Assessment[] = Array.from({ length: 12_000 }, (_, index) => ({
      ...base,
      id: `node-${index}`,
      ...(index === 0 ? {} : { reconsiders: [`node-${index - 1}`] }),
    }));
    expect(validateAssessmentReconsiderationGraph(records.reverse()).valid).toBe(true);
  });

  it("preserves legacy version readability without migration, inference, or a version bump", () => {
    const { formalClosure: _closure, ...unclosed } = closedEvaluation();
    const legacy = { ...dataset([draft("legacy")]), evaluations: [unclosed], version: 1 };
    expect(decodeEvaluationAssessmentDataset(legacy)).toEqual({ valid: true, value: legacy });
    expect(decodeEvaluationAssessmentDataset({
      ...legacy, assessments: [draft("legacy", { reconsiders: [] })],
    }).valid).toBe(false);
    expect(decodeEvaluationAssessmentDataset({ ...dataset(), version: 3 }).valid).toBe(false);
    const historical = completed("prior");
    const evolution = validateEvaluationAssessmentDatasetEvolution(
      dataset([historical]), dataset([historical, completed("later", { reconsiders: ["prior"] })]), context,
    );
    expect(evolution.valid).toBe(true);
    if (evolution.valid) expect(evolution.value.version).toBe(2);
  });
});

describe("Authoritative predecessor existence and history preservation", () => {
  it("rejects candidate-only historical targets even when ordered first or completed in that write", () => {
    const prior = completed("prior");
    const later = completed("later", { reconsiders: ["prior"] });
    for (const records of [[prior, later], [later, prior]]) {
      expect(validateEvaluationAssessmentDatasetEvolution(dataset(), dataset(records), context)).toMatchObject({
        valid: false, error: expect.stringMatching(/already-existing completed historical/u),
      });
    }
    expect(validateEvaluationAssessmentDatasetEvolution(
      dataset([draft("prior")]), dataset([prior, later]), context,
    ).valid).toBe(false);
    expect(validateEvaluationAssessmentDatasetEvolution(
      dataset([prior]), dataset([later, prior]), context,
    ).valid).toBe(true);
  });

  it("rejects omission and every rewrite, addition, deletion or reorder of completed reconsideration history", () => {
    const prior = completed("prior");
    const other = completed("other");
    const later = completed("later", { reconsiders: ["prior", "other"] });
    const before = dataset([prior, other, later]);
    const { reconsiders: _relations, ...withoutRelations } = later;
    const { completion: _completion, ...reopened } = later;
    const changes: Assessment[] = [
      { ...later, reconsiders: [] },
      { ...later, reconsiders: ["prior"] },
      { ...later, reconsiders: ["other", "prior"] },
      { ...later, reconsiders: ["prior", "other", "third"] },
      withoutRelations, reopened,
      { ...later, researchRunId: "run-b" },
      { ...later, subject: { references: [] } },
      { ...later, evaluationBasis: { evaluations: [{ evaluationId: "another-evaluation" }] } },
      { ...later, epistemicStatement: { statement: "Rewritten judgment." } },
      { ...later, boundarySet: { kind: "boundary-set", items: [] } },
      { ...later, materialUnresolvedSet: { kind: "material-unresolved-set", items: [] } },
    ];
    for (const next of changes) {
      expect(validateEvaluationAssessmentDatasetEvolution(
        before, { ...dataset([prior, other, next, completed("third")]), evaluations: [closedEvaluation(), closedEvaluation("another-evaluation")] }, context,
      ).valid).toBe(false);
    }
    expect(validateEvaluationAssessmentDatasetEvolution(before, dataset([prior, other]), context).valid).toBe(false);
    expect(validateEvaluationAssessmentDatasetEvolution(
      dataset([prior]), dataset([{ ...prior, reconsiders: ["other"] }, other]), context,
    ).valid).toBe(false);
    expect(validateEvaluationAssessmentDatasetEvolution(
      before, dataset([later, other, prior, completed("next", { reconsiders: ["later"] })]), context,
    ).valid).toBe(true);
  });

  it("retains Unit 6 owner, formal-basis and independent payload requirements for a reconsidering Assessment", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(dataset([completed("prior")]), context);
    const service = await openService(factory);
    for (const change of [
      { researchRunId: "missing-owner" },
      { evaluationBasis: { evaluations: [] } },
      { evaluationBasis: { evaluations: [{ evaluationId: "missing-evaluation" }] } },
      { boundarySet: { kind: "material-unresolved-set", items: [] } },
      { completion: { status: "completed" } },
    ]) {
      expect((await service.complete({
        ...draft("later", { reconsiders: ["prior"] }), ...change,
      }, context)).status).toBe("invalid");
    }
    expect((await service.complete(draft("prior", { reconsiders: ["prior"] }), context)).status).toBe("invalid");
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: dataset([completed("prior")]) });
  });
});

describe("Real IndexedDB reconsideration durability and service behavior", () => {
  it("reloads exact chain, branch and merge history through fresh adapters and both service paths", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const prior = completed("prior");
    await adapter.save(dataset([prior]), context);
    const staleCompletion = await openService(factory);
    const staleClosure = new EvaluationClosureService(adapter);
    await staleClosure.reload(context);
    const service = await openService(factory);
    const left = draft("left", { reconsiders: ["prior"] });
    const right = draft("right", {
      reconsiders: ["prior"], researchRunId: "run-b",
      subject: { references: [{ kind: "subject", id: "distinct" }] },
      evaluationBasis: { evaluations: [{ evaluationId: "evaluation", resultLocalIds: [] }] },
      epistemicStatement: { statement: "Independent contrary statement." },
    });
    const merge = draft("merge", { reconsiders: ["right", "left"], researchRunId: "run-b" });
    for (const candidate of [left, right, merge]) {
      expect((await service.complete(candidate, context)).status).toBe("completed");
    }
    const expected = dataset([prior, completed("left", left), completed("right", right), completed("merge", merge)]);
    const load = await new IndexedDbEvaluationAssessmentPersistence(factory).load();
    expect(load).toEqual({ status: "decoded", dataset: expected });
    expect(await (await openService(factory)).reload(context)).toEqual({ status: "loaded", dataset: expected });
    // A legitimate reload can contain several intervening writes, not one candidate write.
    expect(await staleCompletion.reload(context)).toEqual({ status: "loaded", dataset: expected });
    expect(await staleClosure.reload(context)).toEqual({ status: "loaded", dataset: expected });
    expect(Reflect.set(staleClosure.getSnapshot(), "dataset", dataset())).toBe(false);
    expect(validateEvaluationAssessmentDatasetEvolution(dataset([prior]), expected, context).valid).toBe(false);
    expect(await adapter.save({ ...expected, assessments: [...expected.assessments].reverse() }, context)).toEqual({ status: "acknowledged" });
    const reordered = await new IndexedDbEvaluationAssessmentPersistence(factory).load();
    expect(reordered).toEqual({ status: "decoded", dataset: { ...expected, assessments: [...expected.assessments].reverse() } });
    if (reordered.status !== "decoded") throw new Error("Expected decoded DAG.");
    expect(validateAssessmentReconsiderationGraph(reordered.dataset.assessments).valid).toBe(true);
    expect(reordered.dataset.assessments.find((record) => record.id === "prior")).toEqual(prior);
    expect((await service.complete(merge, context)).status).toBe("invalid");
  });

  it("enforces predecessor existence at the real transaction boundary, not just the caller service", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const prior = completed("prior");
    const later = completed("later", { reconsiders: ["prior"] });
    expect(await adapter.save(dataset([prior, later]), context)).toMatchObject({
      status: "known-non-commit", kind: "invalid-dataset", error: expect.stringMatching(/already-existing/u),
    });
    expect(await adapter.load()).toEqual({ status: "no-data" });
    await adapter.save(dataset([draft("prior")]), context);
    expect((await adapter.save(dataset([prior, later]), context)).status).toBe("known-non-commit");
    expect((await adapter.save(dataset([prior]), context)).status).toBe("acknowledged");
    expect((await adapter.save(dataset([prior, later]), context)).status).toBe("acknowledged");
    for (const changed of [
      dataset([prior]),
      dataset([prior, { ...later, reconsiders: [] }]),
      dataset([{ ...prior, reconsiders: ["later"] }, later]),
    ]) {
      expect((await adapter.save(changed, context)).status).toBe("known-non-commit");
    }
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: dataset([prior, later]) });
  });

  it("isolates original inputs, relation arrays, nested payloads, loaded data and service snapshots", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(dataset([completed("prior")]), context);
    const service = await openService(factory);
    const relations = ["prior"];
    const candidate = {
      ...draft("later"), reconsiders: relations,
      epistemicStatement: { statement: "Retained statement." },
    };
    const expected = completed("later", candidate);
    const writing = service.complete(candidate, context);
    candidate.id = "mutated";
    relations[0] = "nonexistent";
    relations.push("injected");
    candidate.epistemicStatement.statement = "Changed.";
    expect((await writing).status).toBe("completed");
    const snapshot = service.getSnapshot();
    expect(Reflect.set(snapshot, "dataset", dataset())).toBe(false);
    if (snapshot.status !== "ready") throw new Error("Expected ready.");
    const retained = snapshot.dataset.assessments[1]!;
    expect(Reflect.set(retained, "reconsiders", [])).toBe(false);
    expect(Reflect.set(retained.reconsiders!, "0", "injected")).toBe(false);
    expect(Reflect.set(retained.epistemicStatement, "statement", "Changed.")).toBe(false);
    const fresh = await openService(factory);
    const loaded = await fresh.reload(context);
    expect(loaded).toEqual({ status: "loaded", dataset: dataset([completed("prior"), expected]) });
    if (loaded.status !== "loaded") throw new Error("Expected loaded.");
    expect(Reflect.set(loaded.dataset.assessments, "1", completed("replacement"))).toBe(false);
    expect(Reflect.set(loaded.dataset.assessments[1]!.reconsiders!, "length", 0)).toBe(false);
  });

  it("does not establish reconsideration on real transaction abort and retains exact prior history", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const initial = dataset([completed("prior")]);
    await adapter.save(initial, context);
    const service = await openService(factory);
    const original = FakeDatabase.prototype.transaction;
    let writeObserved = false;
    vi.spyOn(FakeDatabase.prototype, "transaction").mockImplementation(function (this: IDBDatabase, ...args) {
      const transaction = original.apply(this, args);
      if (args[1] === "readwrite") {
        const store = transaction.objectStore("evaluation-assessment");
        const put = store.put.bind(store);
        vi.spyOn(store, "put").mockImplementation((value, key) => {
          const request = put(value, key);
          request.addEventListener("success", () => { writeObserved = true; transaction.abort(); });
          return request;
        });
      }
      return transaction;
    });
    expect((await service.complete(draft("later", { reconsiders: ["prior"] }), context)).status).toBe("known-non-commit");
    expect(writeObserved).toBe(true);
    expect(service.getSnapshot()).toEqual({ status: "ready", dataset: initial });
    vi.restoreAllMocks();
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: initial });
    expect((await service.complete(draft("later", { reconsiders: ["prior"] }), context)).status).toBe("completed");
  });

  it("blocks uncertain reconsideration until real reload establishes what actually committed", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const prior = completed("prior");
    await adapter.save(dataset([prior]), context);
    const service = await openService(factory);
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    let committed!: () => void;
    const commitObserved = new Promise<void>((resolve) => { committed = resolve; });
    const original = FakeDatabase.prototype.transaction;
    vi.spyOn(FakeDatabase.prototype, "transaction").mockImplementation(function (this: IDBDatabase, ...args) {
      const transaction = original.apply(this, args);
      if (args[1] === "readwrite") {
        const add = transaction.addEventListener.bind(transaction);
        add("complete", committed);
        vi.spyOn(transaction, "addEventListener").mockImplementation((type, listener, options) => {
          if (type !== "complete") add(type, listener, options);
        });
      }
      return transaction;
    });
    const candidate = draft("later", { reconsiders: ["prior"] });
    const pending = service.complete(candidate, context);
    expect(service.getSnapshot()).toEqual({ status: "saving", dataset: dataset([prior]) });
    expect((await service.reload(context)).status).toBe("busy");
    expect((await service.complete(draft("competing"), context)).status).toBe("busy");
    await commitObserved;
    await vi.advanceTimersByTimeAsync(30_000);
    expect((await pending).status).toBe("uncertain-outcome");
    expect(service.getSnapshot()).toMatchObject({ status: "recovery-required" });
    expect(service.getSnapshot()).not.toHaveProperty("dataset");
    expect((await service.complete(draft("next", { reconsiders: ["later"] }), context)).status).toBe("not-ready");
    vi.restoreAllMocks();
    vi.useRealTimers();
    expect(await service.reload(context)).toEqual({
      status: "loaded", dataset: dataset([prior, completed("later", candidate)]),
    });
  });

  it("rejects stale writers that would erase acknowledged reconsideration, then permits a fresh branch", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    const prior = completed("prior");
    await adapter.save(dataset([prior]), context);
    const first = await openService(factory);
    const stale = await openService(factory);
    const later = draft("later", { reconsiders: ["prior"] });
    expect((await first.complete(later, context)).status).toBe("completed");
    expect((await stale.complete(draft("branch", { reconsiders: ["prior"] }), context)).status).toBe("known-non-commit");
    expect(await adapter.load()).toEqual({ status: "decoded", dataset: dataset([prior, completed("later", later)]) });
    await stale.reload(context);
    expect((await stale.complete(draft("branch", { reconsiders: ["prior"] }), context)).status).toBe("completed");
    const snapshot = stale.getSnapshot();
    if (snapshot.status !== "ready") throw new Error("Expected ready.");
    expect(snapshot.dataset.assessments.map((record) => record.id)).toEqual(["prior", "later", "branch"]);
  });

  it("rejects cyclic stored history through fresh real load paths without rewriting or publishing readiness", async () => {
    const factory = new IDBFactory();
    const adapter = new IndexedDbEvaluationAssessmentPersistence(factory);
    await adapter.save(dataset([completed("prior")]), context);
    const invalid = JSON.stringify(dataset([
      completed("prior", { reconsiders: ["later"] }),
      completed("later", { reconsiders: ["prior"] }),
    ]));
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = factory.open("bible-research-evaluation-assessment", 1);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      await new Promise<void>((resolve, reject) => {
        const transaction = database.transaction("evaluation-assessment", "readwrite");
        transaction.objectStore("evaluation-assessment").put(invalid, "active-dataset");
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error ?? new Error("Raw write aborted."));
      });
      expect(await new IndexedDbEvaluationAssessmentPersistence(factory).load()).toMatchObject({
        status: "malformed-or-invalid", error: expect.stringMatching(/cycle/u),
      });
      const service = new AssessmentCompletionService(new IndexedDbEvaluationAssessmentPersistence(factory));
      expect((await service.reload(context)).status).toBe("malformed-or-invalid");
      expect(service.getSnapshot().status).toBe("failed");
      expect((await service.complete(draft("next"), context)).status).toBe("not-ready");
      const retained = await new Promise<unknown>((resolve, reject) => {
        const transaction = database.transaction("evaluation-assessment", "readonly");
        const request = transaction.objectStore("evaluation-assessment").get("active-dataset");
        transaction.oncomplete = () => resolve(request.result);
        transaction.onabort = () => reject(transaction.error ?? new Error("Raw read aborted."));
      });
      expect(retained).toBe(invalid);
    } finally {
      database.close();
    }
  });
});
