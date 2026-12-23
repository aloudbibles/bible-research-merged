import { describe, expect, it } from "vitest";
import {
  ResearchService,
  type CreateObservationRequest,
} from "../../../src/application/research/ResearchService.js";
import type {
  ResearchLoadResult,
  ResearchPersistencePort,
  ResearchSaveResult,
} from "../../../src/application/research/researchPersistence.js";
import type { ResearchState } from "../../../src/core/research/index.js";

const anchor = {
  variant: "scripture-location" as const,
  workCode: "MISSING-WORK",
  bookNumber: 43,
  chapterNumber: 1,
  verseNumber: 3,
};

const observationRequest: CreateObservationRequest = {
  researchRunId: "run-1",
  content: "Researcher text",
  anchors: [anchor],
};

function populatedState(): ResearchState {
  return {
    runs: [{ id: "run-1" }],
    observations: [
      {
        id: "observation-1",
        researchRunId: "run-1",
        content: "Existing exact content\n",
        anchors: [anchor],
      },
    ],
  };
}

class TestResearchPersistence implements ResearchPersistencePort {
  loadCalls = 0;
  saveCalls: ResearchState[] = [];
  durable: ResearchState | null = null;
  nextLoad: ResearchLoadResult = { status: "no-data" };
  nextSave: ResearchSaveResult = { status: "saved" };
  loadOperation: (() => Promise<ResearchLoadResult>) | null = null;
  saveOperation:
    | ((state: ResearchState) => Promise<ResearchSaveResult>)
    | null = null;

  async load(): Promise<ResearchLoadResult> {
    this.loadCalls += 1;
    if (this.loadOperation) return this.loadOperation();
    if (this.durable !== null) {
      return this.durable.runs.length + this.durable.observations.length === 0
        ? { status: "loaded-empty", state: this.durable }
        : { status: "loaded-non-empty", state: this.durable };
    }
    return this.nextLoad;
  }

  async save(state: ResearchState): Promise<ResearchSaveResult> {
    this.saveCalls.push(state);
    if (this.saveOperation) {
      const result = await this.saveOperation(state);
      if (result.status === "saved") this.durable = state;
      return result;
    }
    if (this.nextSave.status === "saved") this.durable = state;
    return this.nextSave;
  }
}

function serviceWith(
  persistence: TestResearchPersistence,
  ids: readonly string[] = ["run-2", "observation-2"],
): ResearchService {
  let index = 0;
  return new ResearchService(persistence, () => {
    const id = ids[index];
    index += 1;
    if (id === undefined) throw new Error("No test identity remains.");
    return id;
  });
}

describe("ResearchService hydration and durable operations", () => {
  it("blocks creation before successful initial hydration without attempting a save", async () => {
    const persistence = new TestResearchPersistence();
    const service = serviceWith(persistence);

    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "not-ready",
    });
    await expect(service.createObservation(observationRequest)).resolves.toMatchObject({
      status: "not-ready",
    });
    expect(persistence.saveCalls).toHaveLength(0);
  });

  it.each([
    ["no-data", { status: "no-data" }],
    ["loaded-empty", { status: "loaded-empty", state: { runs: [], observations: [] } }],
    [
      "loaded-non-empty",
      {
        status: "loaded-non-empty",
        state: populatedState(),
      },
    ],
  ] as const)("distinguishes successful hydration outcome %s", async (status, load) => {
    const persistence = new TestResearchPersistence();
    persistence.nextLoad = load;
    const service = serviceWith(persistence);

    await service.hydrate();

    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      outcome: status,
    });
  });

  it.each([
    "storage-unavailable",
    "read-failure",
    "malformed-or-invalid",
    "unsupported-format",
  ] as const)("keeps %s failed and non-writable", async (status) => {
    const persistence = new TestResearchPersistence();
    persistence.nextLoad = { status, error: "injected load failure" };
    const service = serviceWith(persistence);

    await service.hydrate();

    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: status,
      recoveryRequired: false,
    });
    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "not-ready",
    });
    await expect(service.createObservation(observationRequest)).resolves.toMatchObject({
      status: "not-ready",
    });
    expect(persistence.saveCalls).toHaveLength(0);
  });

  it("recovers only from a new complete successful validated load", async () => {
    const persistence = new TestResearchPersistence();
    persistence.nextLoad = { status: "read-failure", error: "offline" };
    const service = serviceWith(persistence);

    await service.hydrate();
    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "not-ready",
    });

    persistence.nextLoad = { status: "loaded-non-empty", state: populatedState() };
    await service.recover();

    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      outcome: "loaded-non-empty",
      state: populatedState(),
    });
    expect(persistence.loadCalls).toBe(2);
    expect(persistence.saveCalls).toHaveLength(0);
  });

  it("rejects malformed or contradictory data from any persistence port", async () => {
    const persistence = new TestResearchPersistence();
    persistence.nextLoad = {
      status: "loaded-non-empty",
      state: {
        runs: [{ id: "run-1" }],
        observations: [
          {
            id: "orphan",
            researchRunId: "missing",
            content: "text",
            anchors: [],
          },
        ],
      },
    };
    const service = serviceWith(persistence);

    await service.hydrate();

    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: "malformed-or-invalid",
    });
    expect(persistence.saveCalls).toHaveLength(0);
  });

  it.each([
    null,
    {},
    { status: "unexpected" },
    { status: "read-failure" },
    { status: "loaded-empty" },
  ])("rejects malformed load-port outcomes %#", async (result) => {
    const persistence = new TestResearchPersistence();
    persistence.loadOperation = async () =>
      result as unknown as ResearchLoadResult;
    const service = serviceWith(persistence);

    await service.hydrate();

    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: "read-failure",
    });
    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "not-ready",
    });
    expect(persistence.saveCalls).toHaveLength(0);
  });

  it("rejects a persistence adapter that reports a mismatched empty outcome", async () => {
    const persistence = new TestResearchPersistence();
    persistence.nextLoad = {
      status: "loaded-empty",
      state: { runs: [{ id: "run-1" }], observations: [] },
    };
    const service = serviceWith(persistence);

    await service.hydrate();

    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: "malformed-or-invalid",
    });
  });

  it("durably creates an empty ResearchRun and restores identity after restart", async () => {
    const persistence = new TestResearchPersistence();
    const first = serviceWith(persistence, ["run-stable"]);
    await first.hydrate();

    const result = await first.createResearchRun();
    expect(result).toEqual({ status: "created", value: { id: "run-stable" } });
    expect(persistence.durable).toEqual({
      runs: [{ id: "run-stable" }],
      observations: [],
    });

    const restarted = serviceWith(persistence);
    await restarted.hydrate();
    expect(restarted.getSnapshot()).toMatchObject({
      status: "ready",
      outcome: "loaded-non-empty",
      state: persistence.durable,
    });
  });

  it("durably creates an explicitly requested Observation with exact content and owner", async () => {
    const persistence = new TestResearchPersistence();
    persistence.durable = { runs: [{ id: "run-1" }], observations: [] };
    const service = serviceWith(persistence, ["observation-stable"]);
    await service.hydrate();
    const content = "  Keep spacing and line breaks.\n";

    const result = await service.createObservation({
      researchRunId: "run-1",
      content,
      anchors: [anchor],
    });

    expect(result).toMatchObject({
      status: "created",
      value: {
        id: "observation-stable",
        researchRunId: "run-1",
        content,
        anchors: [anchor],
      },
    });
    expect(persistence.durable?.observations[0]?.content).toBe(content);
  });

  it("rejects invalid explicit Observation requests without persisting or rewriting content", async () => {
    const persistence = new TestResearchPersistence();
    persistence.durable = { runs: [{ id: "run-1" }], observations: [] };
    const service = serviceWith(persistence);
    await service.hydrate();

    for (const content of ["", " \t\n"]) {
      await expect(
        service.createObservation({ ...observationRequest, content }),
      ).resolves.toMatchObject({ status: "invalid" });
    }
    await expect(
      service.createObservation({
        ...observationRequest,
        researchRunId: "missing",
      }),
    ).resolves.toMatchObject({ status: "invalid" });
    await expect(
      service.createObservation({
        ...observationRequest,
        anchors: [{ ...anchor, verseNumber: 3, endVerseNumber: 3 }],
      }),
    ).resolves.toMatchObject({ status: "invalid" });
    expect(persistence.saveCalls).toHaveLength(0);
    expect(persistence.durable?.observations).toHaveLength(0);
  });

  it("rejects generated semantic identity collisions instead of silently regenerating", async () => {
    const persistence = new TestResearchPersistence();
    persistence.durable = { runs: [{ id: "already-used" }], observations: [] };
    const service = serviceWith(persistence, ["already-used"]);
    await service.hydrate();

    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "invalid",
      error: expect.stringContaining("duplicate ResearchRun"),
    });
    expect(persistence.saveCalls).toHaveLength(0);
  });

  it("keeps a known failed proposal separate from accepted in-memory and durable state", async () => {
    const persistence = new TestResearchPersistence();
    persistence.nextSave = {
      status: "failed",
      certainty: "not-committed",
      kind: "write-failure",
      error: "capacity reached",
    };
    const service = serviceWith(persistence, ["retryable-run", "unused-id"]);
    await service.hydrate();

    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "write-failed",
      certainty: "not-committed",
    });
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      state: { runs: [], observations: [] },
      writeStatus: "unsaved",
      retryAvailable: true,
    });
    expect(persistence.durable).toBeNull();
    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "busy",
    });

    persistence.nextSave = { status: "saved" };
    await expect(service.retryPendingWrite()).resolves.toEqual({
      status: "created",
      value: { id: "retryable-run" },
    });
    expect(persistence.saveCalls.at(-1)?.runs).toEqual([
      { id: "retryable-run" },
    ]);
  });

  it("preserves a known failed proposal through rejected recovery and retries the same dataset", async () => {
    const persistence = new TestResearchPersistence();
    persistence.durable = { runs: [{ id: "run-1" }], observations: [] };
    persistence.nextSave = {
      status: "failed",
      certainty: "not-committed",
      kind: "write-failure",
      error: "capacity reached",
    };
    const service = serviceWith(
      persistence,
      ["retryable-observation", "unused-id"],
    );
    await service.hydrate();
    const content = "  Keep exact authored content.\n";
    const request = {
      researchRunId: "run-1",
      content,
      anchors: [anchor],
    };

    await expect(service.createObservation(request)).resolves.toMatchObject({
      status: "write-failed",
      certainty: "not-committed",
    });
    const proposedState = {
      runs: [{ id: "run-1" }],
      observations: [
        {
          id: "retryable-observation",
          researchRunId: "run-1",
          content,
          anchors: [anchor],
        },
      ],
    };
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      state: { runs: [{ id: "run-1" }], observations: [] },
      writeStatus: "unsaved",
      retryAvailable: true,
    });
    expect(persistence.durable).toEqual({
      runs: [{ id: "run-1" }],
      observations: [],
    });
    expect(persistence.saveCalls).toEqual([proposedState]);

    await expect(service.recover()).rejects.toThrow(
      "Cannot recover while a known non-commit Research proposal is pending",
    );
    await expect(service.recover()).rejects.toThrow(
      "Cannot recover while a known non-commit Research proposal is pending",
    );
    expect(persistence.loadCalls).toBe(1);
    expect(persistence.saveCalls).toEqual([proposedState]);
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      state: { runs: [{ id: "run-1" }], observations: [] },
      writeStatus: "unsaved",
      retryAvailable: true,
    });

    persistence.nextSave = { status: "saved" };
    await expect(service.retryPendingWrite()).resolves.toEqual({
      status: "created",
      value: {
        id: "retryable-observation",
        researchRunId: "run-1",
        content,
        anchors: [anchor],
      },
    });

    expect(persistence.loadCalls).toBe(1);
    expect(persistence.saveCalls).toEqual([proposedState, proposedState]);
    expect(persistence.durable).toEqual(proposedState);
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      state: proposedState,
      writeStatus: "saved",
      retryAvailable: false,
    });
    expect(
      service.getSnapshot().status === "ready"
        ? service
            .getSnapshot()
            .state.observations.filter(
              (observation) => observation.id === "retryable-observation",
            )
        : [],
    ).toHaveLength(1);
  });

  it("does not accept an Observation until its complete dataset is acknowledged", async () => {
    const persistence = new TestResearchPersistence();
    persistence.durable = { runs: [{ id: "run-1" }], observations: [] };
    persistence.nextSave = {
      status: "failed",
      certainty: "not-committed",
      kind: "write-failure",
      error: "quota",
    };
    const service = serviceWith(persistence, ["pending-observation"]);
    await service.hydrate();

    await expect(
      service.createObservation(observationRequest),
    ).resolves.toMatchObject({
      status: "write-failed",
      certainty: "not-committed",
    });
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      state: { runs: [{ id: "run-1" }], observations: [] },
      writeStatus: "unsaved",
    });
    expect(persistence.durable?.observations).toHaveLength(0);

    persistence.nextSave = { status: "saved" };
    await expect(service.retryPendingWrite()).resolves.toMatchObject({
      status: "created",
      value: { id: "pending-observation" },
    });
    expect(persistence.durable?.observations).toHaveLength(1);
  });

  it("requires a fresh load after an uncertain write and does not merge its proposal", async () => {
    const persistence = new TestResearchPersistence();
    const service = serviceWith(persistence, ["uncertain-run"]);
    await service.hydrate();
    persistence.nextSave = {
      status: "failed",
      certainty: "unknown",
      kind: "write-outcome-unknown",
      error: "commit result lost",
    };

    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "recovery-required",
    });
    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      recoveryRequired: true,
    });
    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "not-ready",
    });
    expect(persistence.saveCalls).toHaveLength(1);

    persistence.nextLoad = { status: "no-data" };
    await service.recover();
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      outcome: "no-data",
      state: { runs: [], observations: [] },
    });
  });

  it("accepts either complete outcome of an uncertain write without duplication", async () => {
    const persistence = new TestResearchPersistence();
    const service = serviceWith(persistence, ["committed-run"]);
    await service.hydrate();
    persistence.nextSave = {
      status: "failed",
      certainty: "unknown",
      kind: "write-outcome-unknown",
      error: "response interrupted",
    };
    await service.createResearchRun();

    persistence.durable = {
      runs: [{ id: "committed-run" }],
      observations: [],
    };
    await service.recover();
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      outcome: "loaded-non-empty",
      state: { runs: [{ id: "committed-run" }], observations: [] },
    });
    expect(persistence.saveCalls).toHaveLength(1);
  });

  it("treats an unexpected save exception as uncertain and blocks mutation", async () => {
    const persistence = new TestResearchPersistence();
    const service = serviceWith(persistence);
    await service.hydrate();
    persistence.saveOperation = async () => {
      throw new Error("connection interrupted");
    };

    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "recovery-required",
    });
    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: "write-outcome-unknown",
    });
    expect(await service.createResearchRun()).toMatchObject({
      status: "not-ready",
    });
  });

  it("treats an invalid save-port outcome as uncertain and requires reload", async () => {
    const persistence = new TestResearchPersistence();
    const service = serviceWith(persistence);
    await service.hydrate();
    persistence.saveOperation = async () =>
      ({
        status: "failed",
        certainty: "not-committed",
        kind: "unexpected",
        error: "malformed result",
      }) as unknown as ResearchSaveResult;

    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "recovery-required",
    });
    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: "write-outcome-unknown",
      recoveryRequired: true,
    });
    expect(await service.createResearchRun()).toMatchObject({
      status: "not-ready",
    });
  });

  it("blocks overlapping saves so an older snapshot cannot replace a newer one", async () => {
    const persistence = new TestResearchPersistence();
    const service = serviceWith(persistence, ["run-first", "run-second"]);
    await service.hydrate();
    let finish!: (result: ResearchSaveResult) => void;
    persistence.saveOperation = () =>
      new Promise((resolve) => {
        finish = resolve;
      });

    const pending = service.createResearchRun();
    await expect(service.createResearchRun()).resolves.toMatchObject({
      status: "busy",
    });
    finish({ status: "saved" });
    await expect(pending).resolves.toMatchObject({ status: "created" });
    expect(persistence.saveCalls).toHaveLength(1);
  });

  it("defers repeated recovery requests until an active write completes", async () => {
    const persistence = new TestResearchPersistence();
    persistence.durable = { runs: [{ id: "run-1" }], observations: [] };
    const service = serviceWith(persistence, ["run-created"]);
    await service.hydrate();
    const loadCallsAfterHydration = persistence.loadCalls;

    let finishWrite!: (result: ResearchSaveResult) => void;
    persistence.saveOperation = () =>
      new Promise((resolve) => {
        finishWrite = resolve;
      });

    const creation = service.createResearchRun();
    const firstRecovery = service.recover();
    const repeatedRecovery = service.recover();
    const repeatedHydration = service.hydrate();
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      writeStatus: "saving",
      state: { runs: [{ id: "run-1" }] },
    });
    expect(persistence.loadCalls).toBe(loadCallsAfterHydration);

    finishWrite({ status: "saved" });
    await expect(creation).resolves.toEqual({
      status: "created",
      value: { id: "run-created" },
    });
    await Promise.all([firstRecovery, repeatedRecovery, repeatedHydration]);

    expect(persistence.loadCalls).toBe(loadCallsAfterHydration);
    expect(service.getSnapshot()).toMatchObject({
      status: "ready",
      writeStatus: "saved",
      state: { runs: [{ id: "run-1" }, { id: "run-created" }] },
    });
    expect(persistence.durable).toEqual({
      runs: [{ id: "run-1" }, { id: "run-created" }],
      observations: [],
    });
    expect(
      service.getSnapshot().status === "ready"
        ? service.getSnapshot().state.runs.filter(
            (run) => run.id === "run-created",
          )
        : [],
    ).toHaveLength(1);
  });

  it.each([
    [
      "known non-commit",
      {
        status: "failed",
        certainty: "not-committed",
        kind: "write-failure",
        error: "capacity reached",
      },
      1,
      true,
    ],
    [
      "uncertain outcome",
      {
        status: "failed",
        certainty: "unknown",
        kind: "write-outcome-unknown",
        error: "commit interrupted",
      },
      2,
      false,
    ],
  ] as const)(
    "applies recovery after an active write's %s outcome",
    async (_label, writeResult, expectedLoadCalls, retryAvailable) => {
      const persistence = new TestResearchPersistence();
      persistence.durable = { runs: [{ id: "run-1" }], observations: [] };
      persistence.loadOperation = async () => ({
        status: "loaded-non-empty",
        state: persistence.durable!,
      });
      const service = serviceWith(persistence, ["run-proposal"]);
      await service.hydrate();

      let finishWrite!: (result: ResearchSaveResult) => void;
      persistence.saveOperation = () =>
        new Promise((resolve) => {
          finishWrite = resolve;
        });

      const creation = service.createResearchRun();
      const recovery = service.recover();
      expect(persistence.loadCalls).toBe(1);
      finishWrite(writeResult);
      await creation;
      await recovery;

      expect(persistence.loadCalls).toBe(expectedLoadCalls);
      expect(service.getSnapshot()).toMatchObject({
        status: "ready",
        state: { runs: [{ id: "run-1" }] },
        retryAvailable,
      });
      expect(persistence.durable).toEqual({
        runs: [{ id: "run-1" }],
        observations: [],
      });
    },
  );

  it("keeps load failures distinct when the persistence port rejects", async () => {
    const persistence = new TestResearchPersistence();
    persistence.loadOperation = async () => {
      throw new Error("read rejected");
    };
    const service = serviceWith(persistence);

    await service.hydrate();

    expect(service.getSnapshot()).toMatchObject({
      status: "failed",
      outcome: "read-failure",
    });
    expect(persistence.saveCalls).toHaveLength(0);
  });
});
