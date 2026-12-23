import { describe, expect, it, vi } from "vitest";
import {
  EvidenceAdmissionCoordinator,
  type EvidenceAdmissionCoordinatorSnapshot,
} from "../../../src/application/evidence/EvidenceAdmissionCoordinator.js";
import {
  EvidenceStartupCoordinator,
  type EvidenceStartupSnapshot,
} from "../../../src/application/evidence/EvidenceStartupCoordinator.js";
import type {
  EvidencePersistenceLoadResult,
  EvidencePersistencePort,
  EvidencePersistenceSaveResult,
} from "../../../src/application/evidence/evidencePersistence.js";
import { ResearchService } from "../../../src/application/research/ResearchService.js";
import type { ResearchPersistencePort } from "../../../src/application/research/researchPersistence.js";
import { createEmptyEvidenceDataset } from "../../../src/core/evidence/index.js";
import type {
  EvidenceAdmissionJudgment,
  EvidenceDataset,
} from "../../../src/core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../../src/core/research/ResearchTypes.js";

type ReadySnapshot = Extract<EvidenceStartupSnapshot, { status: "ready" }>;

const researchState: ResearchState = {
  runs: [{ id: "run-1" }],
  observations: [
    {
      id: "observation-1",
      researchRunId: "run-1",
      content: "Research observation",
      anchors: [],
    },
  ],
};

function readySnapshot(
  evidenceDataset: EvidenceDataset = createEmptyEvidenceDataset(),
  attempt = 1,
  state = researchState,
): ReadySnapshot {
  return {
    status: "ready",
    attempt,
    researchState: state,
    evidenceDataset,
    evidenceSource: "never-created",
  };
}

class MutableStartupReader {
  snapshot: EvidenceStartupSnapshot;

  constructor(snapshot: EvidenceStartupSnapshot) {
    this.snapshot = snapshot;
  }

  getSnapshot = (): EvidenceStartupSnapshot => this.snapshot;
}

interface SaveCall {
  readonly dataset: unknown;
  readonly researchState: ResearchState;
}

class TestEvidenceWriter implements Pick<EvidencePersistencePort, "save"> {
  readonly calls: SaveCall[] = [];
  readonly results: EvidencePersistenceSaveResult[] = [];
  loadResult: EvidencePersistenceLoadResult = {
    status: "decoded",
    dataset: createEmptyEvidenceDataset(),
  };
  loadOperation: (() => Promise<EvidencePersistenceLoadResult>) | null = null;
  loadCalls = 0;
  operation:
    | (() => Promise<EvidencePersistenceSaveResult>)
    | null = null;

  async load(): Promise<EvidencePersistenceLoadResult> {
    this.loadCalls += 1;
    return this.loadOperation
      ? this.loadOperation()
      : this.loadResult;
  }

  async save(
    dataset: unknown,
    state: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    this.calls.push({ dataset, researchState: state });
    if (this.operation) return this.operation();
    return (
      this.results.shift() ?? {
        status: "acknowledged",
      }
    );
  }
}

function createCoordinator(
  startupSnapshot: EvidenceStartupSnapshot = readySnapshot(),
  writer = new TestEvidenceWriter(),
): {
  readonly coordinator: EvidenceAdmissionCoordinator;
  readonly startup: MutableStartupReader;
  readonly writer: TestEvidenceWriter;
} {
  const startup = new MutableStartupReader(startupSnapshot);
  return {
    coordinator: new EvidenceAdmissionCoordinator(startup, writer),
    startup,
    writer,
  };
}

function acceptedJudgment(
  overrides: Partial<EvidenceAdmissionJudgment> = {},
): EvidenceAdmissionJudgment {
  const { evidenceId: overrideEvidenceId, ...otherOverrides } = overrides;
  const evidenceId = Object.hasOwn(overrides, "evidenceId")
    ? overrideEvidenceId
    : "evidence-1";
  return {
    decisionId: "decision-1",
    observationId: "observation-1",
    actorAttribution: "researcher",
    outcome: "ACCEPTED",
    ...otherOverrides,
    ...(evidenceId === undefined ? {} : { evidenceId }),
  };
}

function deferred<T>(): {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
} {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

describe("EvidenceAdmissionCoordinator", () => {
  it.each<EvidenceStartupSnapshot>([
    { status: "not-started" },
    { status: "loading", attempt: 1 },
    {
      status: "failed",
      attempt: 1,
      stage: "research",
      reason: "not-ready",
      error: "Research is not ready.",
    },
    {
      status: "failed",
      attempt: 1,
      stage: "evidence",
      reason: "persistence",
      outcome: "previously-acknowledged-but-missing",
      error: "Previously acknowledged Evidence is missing.",
    },
  ])("blocks mutation unless Unit #3 is READY (%o)", async (snapshot) => {
    const { coordinator, writer } = createCoordinator(snapshot);

    const result = await coordinator.admit(acceptedJudgment());

    expect(result).toMatchObject({ status: "blocked", reason: "not-ready" });
    expect(writer.calls).toHaveLength(0);
    expect(coordinator.getSnapshot().status).toBe("not-ready");
  });

  it("uses only minimal projected capabilities", () => {
    const { coordinator } = createCoordinator();

    expect(Reflect.ownKeys(coordinator)).not.toContain("save");
    expect(Reflect.ownKeys(coordinator)).not.toContain("load");
    expect(coordinator.getSnapshot()).not.toHaveProperty("save");
    expect(coordinator.getSnapshot()).not.toHaveProperty("load");
  });

  it("rejects an invalid Core proposal without calling save", async () => {
    const { coordinator, writer } = createCoordinator();

    const result = await coordinator.admit(
      acceptedJudgment({ evidenceId: undefined }),
    );

    expect(result).toMatchObject({
      status: "rejected",
      reason: "proposal-invalid",
    });
    expect(writer.calls).toHaveLength(0);
    expect(coordinator.getSnapshot().status).toBe("ready");
  });

  it("does not use a cached READY snapshot after Unit #3 changes state", async () => {
    const { coordinator, startup, writer } = createCoordinator();
    startup.snapshot = { status: "loading", attempt: 2 };

    const result = await coordinator.admit(acceptedJudgment());

    expect(result).toMatchObject({ status: "blocked", reason: "not-ready" });
    expect(writer.calls).toHaveLength(0);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "not-ready",
      startupSnapshot: startup.snapshot,
    });
  });

  it("rechecks READY after publishing the in-flight state before saving", async () => {
    const { coordinator, startup, writer } = createCoordinator();
    coordinator.subscribe(() => {
      if (coordinator.getSnapshot().status === "saving") {
        startup.snapshot = { status: "loading", attempt: 2 };
      }
    });

    const result = await coordinator.admit(acceptedJudgment());

    expect(result).toMatchObject({ status: "blocked", reason: "not-ready" });
    expect(writer.calls).toHaveLength(0);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "not-ready",
      startupSnapshot: startup.snapshot,
    });
  });

  it("blocks reentrant admission during READY synchronization before proposing or saving", async () => {
    const { coordinator, startup, writer } = createCoordinator();
    const initialSnapshot = startup.snapshot;
    startup.snapshot = readySnapshot(createEmptyEvidenceDataset(), 2);
    let nestedResult: Promise<unknown> | null = null;
    coordinator.subscribe(() => {
      const snapshot = coordinator.getSnapshot();
      if (
        snapshot.status === "ready" &&
        snapshot.startupSnapshot !== initialSnapshot &&
        nestedResult === null
      ) {
        nestedResult = coordinator.admit(
          acceptedJudgment({
            decisionId: "decision-nested",
            evidenceId: undefined,
            outcome: "REJECTED",
          }),
        );
      }
    });

    const outerResult = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-outer",
        evidenceId: undefined,
        outcome: "REJECTED",
      }),
    );
    const reentrantResult = await nestedResult;

    expect(reentrantResult).toMatchObject({
      status: "blocked",
      reason: "mutation-in-progress",
    });
    expect(outerResult.status).toBe("acknowledged");
    expect(writer.calls).toHaveLength(1);
    expect(writer.calls[0]?.dataset).toMatchObject({
      decisions: [{ id: "decision-outer" }],
      evidence: [],
    });
  });

  it("isolates READY synchronization listener failures and continues later listeners", async () => {
    const { coordinator, startup, writer } = createCoordinator();
    const initialSnapshot = startup.snapshot;
    startup.snapshot = readySnapshot(createEmptyEvidenceDataset(), 2);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    let laterListenerCalls = 0;
    coordinator.subscribe(() => {
      const snapshot = coordinator.getSnapshot();
      if (
        snapshot.status === "ready" &&
        snapshot.startupSnapshot !== initialSnapshot
      ) {
        throw new Error("READY subscriber failed.");
      }
    });
    coordinator.subscribe(() => {
      const snapshot = coordinator.getSnapshot();
      if (
        snapshot.status === "ready" &&
        snapshot.startupSnapshot !== initialSnapshot
      ) {
        laterListenerCalls += 1;
      }
    });

    try {
      const result = await coordinator.admit(
        acceptedJudgment({ evidenceId: undefined, outcome: "REJECTED" }),
      );

      expect(result.status).toBe("acknowledged");
      expect(writer.calls).toHaveLength(1);
      expect(writer.calls[0]?.dataset).toMatchObject({
        decisions: [{ id: "decision-1" }],
        evidence: [],
      });
      expect(laterListenerCalls).toBeGreaterThan(0);
      expect(consoleError).toHaveBeenCalledWith(
        "Evidence admission coordinator subscriber failed.",
        expect.any(Error),
      );
    } finally {
      consoleError.mockRestore();
    }
  });

  it("isolates saving listener failures without exposing unacknowledged S1", async () => {
    const save = deferred<EvidencePersistenceSaveResult>();
    const writer = new TestEvidenceWriter();
    writer.operation = () => save.promise;
    const { coordinator } = createCoordinator(readySnapshot(), writer);
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    let laterSavingListenerCalls = 0;
    coordinator.subscribe(() => {
      if (coordinator.getSnapshot().status === "saving") {
        throw new Error("Saving subscriber failed.");
      }
    });
    coordinator.subscribe(() => {
      if (coordinator.getSnapshot().status === "saving") {
        laterSavingListenerCalls += 1;
      }
    });

    try {
      const mutation = coordinator.admit(acceptedJudgment());

      expect(coordinator.getSnapshot().status).toBe("saving");
      expect(writer.calls).toHaveLength(1);
      expect(laterSavingListenerCalls).toBe(1);
      expect(consoleError).toHaveBeenCalledTimes(1);
      expect(coordinator.getSnapshot()).not.toHaveProperty("evidenceDataset");

      save.resolve({ status: "acknowledged" });
      const result = await mutation;
      expect(result.status).toBe("acknowledged");
      if (result.status !== "acknowledged") {
        throw new Error("Expected acknowledged mutation.");
      }
      expect(coordinator.getSnapshot()).toMatchObject({
        status: "ready",
        evidenceDataset: result.evidenceDataset,
      });
      expect(writer.calls).toHaveLength(1);
    } finally {
      consoleError.mockRestore();
    }
  });

  it.each([
    {
      label: "acknowledged",
      saveResult: { status: "acknowledged" } satisfies EvidencePersistenceSaveResult,
      expectedStatus: "ready",
    },
    {
      label: "known non-commit",
      saveResult: {
        status: "known-non-commit",
        kind: "write-failure",
        error: "Write did not commit.",
      } satisfies EvidencePersistenceSaveResult,
      expectedStatus: "pending-known-noncommit",
    },
    {
      label: "uncertain",
      saveResult: {
        status: "uncertain-outcome",
        error: "Commit status is unknown.",
      } satisfies EvidencePersistenceSaveResult,
      expectedStatus: "recovery-required",
    },
    {
      label: "previously acknowledged but missing",
      saveResult: {
        status: "known-non-commit",
        kind: "previously-acknowledged-but-missing",
        error: "Previously acknowledged dataset is missing.",
      } satisfies EvidencePersistenceSaveResult,
      expectedStatus: "previously-acknowledged-but-missing",
    },
  ])(
    "keeps the $label outcome truthful when a terminal listener fails",
    async ({ saveResult, expectedStatus }) => {
      const writer = new TestEvidenceWriter();
      writer.results.push(saveResult);
      const { coordinator } = createCoordinator(readySnapshot(), writer);
      const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
      coordinator.subscribe(() => {
        const snapshot = coordinator.getSnapshot();
        if (snapshot.status === expectedStatus) {
          throw new Error("Terminal subscriber failed.");
        }
      });
      let laterTerminalListenerCalls = 0;
      coordinator.subscribe(() => {
        if (coordinator.getSnapshot().status === expectedStatus) {
          laterTerminalListenerCalls += 1;
        }
      });

      try {
        const result = await coordinator.admit(acceptedJudgment());

        expect(coordinator.getSnapshot().status).toBe(expectedStatus);
        expect(laterTerminalListenerCalls).toBe(1);
        expect(consoleError).toHaveBeenCalledTimes(1);
        expect(writer.calls).toHaveLength(1);
        if (expectedStatus === "ready") {
          expect(result).toMatchObject({ status: "acknowledged" });
        } else if (expectedStatus === "pending-known-noncommit") {
          expect(result).toMatchObject({ status: "known-non-commit" });
          expect(coordinator.getSnapshot()).not.toHaveProperty("evidenceDataset");
        } else if (expectedStatus === "recovery-required") {
          expect(result).toMatchObject({ status: "uncertain-outcome" });
          expect(coordinator.getSnapshot()).not.toHaveProperty("evidenceDataset");
          expect(coordinator.getSnapshot()).not.toHaveProperty("pendingDataset");
        } else {
          expect(result).toMatchObject({
            status: "blocked",
            reason: "previously-acknowledged-but-missing",
          });
        }
      } finally {
        consoleError.mockRestore();
      }
    },
  );

  it("allows a later admission after non-ready publication listener failure", async () => {
    const { coordinator, startup, writer } = createCoordinator();
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    startup.snapshot = { status: "loading", attempt: 2 };
    coordinator.subscribe(() => {
      if (coordinator.getSnapshot().status === "not-ready") {
        throw new Error("Non-ready subscriber failed.");
      }
    });

    try {
      expect(await coordinator.admit(acceptedJudgment())).toMatchObject({
        status: "blocked",
        reason: "not-ready",
      });
      expect(coordinator.getSnapshot()).toMatchObject({
        status: "not-ready",
        startupSnapshot: startup.snapshot,
      });
      expect(writer.calls).toHaveLength(0);

      startup.snapshot = readySnapshot(createEmptyEvidenceDataset(), 3);
      const result = await coordinator.admit(
        acceptedJudgment({ evidenceId: undefined, outcome: "REJECTED" }),
      );

      expect(result.status).toBe("acknowledged");
      expect(writer.calls).toHaveLength(1);
    } finally {
      consoleError.mockRestore();
    }
  });

  it("does not retry when no known-noncommit proposal exists", async () => {
    const { coordinator, writer } = createCoordinator();

    const result = await coordinator.retryPending();

    expect(result).toMatchObject({
      status: "blocked",
      reason: "no-pending-proposal",
    });
    expect(writer.calls).toHaveLength(0);
  });

  it("publishes the complete S1 only after acknowledged save", async () => {
    const save = deferred<EvidencePersistenceSaveResult>();
    const writer = new TestEvidenceWriter();
    writer.operation = () => save.promise;
    const { coordinator } = createCoordinator(readySnapshot(), writer);

    const mutation = coordinator.admit(acceptedJudgment());
    const saving = coordinator.getSnapshot();
    expect(saving.status).toBe("saving");
    if (saving.status !== "saving") throw new Error("Expected saving state.");
    expect(saving.proposedDataset).not.toBe(saving.authoritativeDataset);
    expect(writer.calls).toHaveLength(1);
    expect(writer.calls[0]?.dataset).toBe(saving.proposedDataset);
    expect(writer.calls[0]?.researchState).toBe(researchState);

    const competingMutation = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-2",
        evidenceId: undefined,
      }),
    );
    expect(competingMutation).toMatchObject({
      status: "blocked",
      reason: "save-in-flight",
    });

    save.resolve({ status: "acknowledged" });
    const result = await mutation;

    expect(result.status).toBe("acknowledged");
    if (result.status !== "acknowledged") {
      throw new Error("Expected acknowledged mutation.");
    }
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      evidenceDataset: result.evidenceDataset,
    });
    expect(writer.calls).toHaveLength(1);
  });

  it("retains S0 and exact S1 after known non-commit and retries that S1", async () => {
    const s0 = createEmptyEvidenceDataset();
    const writer = new TestEvidenceWriter();
    writer.results.push(
      {
        status: "known-non-commit",
        kind: "write-failure",
        error: "Write did not commit.",
      },
      { status: "acknowledged" },
    );
    const { coordinator, startup } = createCoordinator(
      readySnapshot(s0),
      writer,
    );

    const firstResult = await coordinator.admit(acceptedJudgment());
    expect(firstResult.status).toBe("known-non-commit");
    if (firstResult.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }
    const s1 = firstResult.pendingDataset;
    expect(firstResult.authoritativeDataset).toEqual(s0);
    expect(writer.calls[0]?.dataset).toBe(s1);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "pending-known-noncommit",
      authoritativeDataset: s0,
      pendingDataset: s1,
    });

    const competingMutation = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-2",
        evidenceId: undefined,
      }),
    );
    expect(competingMutation).toMatchObject({
      status: "blocked",
      reason: "pending-proposal",
    });

    startup.snapshot = readySnapshot(s0, 2);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "pending-known-noncommit",
      authoritativeDataset: s0,
      pendingDataset: s1,
    });

    const retryResult = await coordinator.retryPending();

    expect(retryResult.status).toBe("acknowledged");
    expect(writer.calls).toHaveLength(2);
    expect(writer.calls[1]?.dataset).toBe(s1);
    expect(writer.calls[1]?.researchState).toBe(researchState);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      startupSnapshot: startup.snapshot,
      evidenceDataset: s1,
    });
  });

  it("preserves exact pending S1 through repeated known non-commit retries", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push(
      {
        status: "known-non-commit",
        kind: "storage-unavailable",
        error: "Storage unavailable.",
      },
      {
        status: "known-non-commit",
        kind: "write-failure",
        error: "Still not committed.",
      },
    );
    const { coordinator, startup } = createCoordinator(
      readySnapshot(),
      writer,
    );

    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }
    const s1 = first.pendingDataset;
    startup.snapshot = readySnapshot(first.authoritativeDataset, 2);

    const retry = await coordinator.retryPending();

    expect(retry.status).toBe("known-non-commit");
    if (retry.status !== "known-non-commit") {
      throw new Error("Expected repeated known non-commit.");
    }
    expect(retry.authoritativeDataset).toBe(first.authoritativeDataset);
    expect(retry.pendingDataset).toBe(s1);
    expect(writer.calls[0]?.dataset).toBe(s1);
    expect(writer.calls[1]?.dataset).toBe(s1);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "pending-known-noncommit",
      authoritativeDataset: first.authoritativeDataset,
      pendingDataset: s1,
    });
  });

  it("blocks a competing admission while an exact pending retry is in flight", async () => {
    const save = deferred<EvidencePersistenceSaveResult>();
    const writer = new TestEvidenceWriter();
    writer.results.push({
      status: "known-non-commit",
      kind: "write-failure",
      error: "Write did not commit.",
    });
    const { coordinator, startup } = createCoordinator(readySnapshot(), writer);
    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }
    const exactS1 = first.pendingDataset;
    startup.snapshot = readySnapshot(first.authoritativeDataset, 2);
    writer.operation = () => save.promise;

    const retry = coordinator.retryPending();
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "saving",
      operation: "retry",
      proposedDataset: exactS1,
    });
    expect(writer.calls).toHaveLength(2);
    expect(writer.calls[1]?.dataset).toBe(exactS1);

    const competingMutation = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-competing",
        evidenceId: undefined,
        outcome: "REJECTED",
      }),
    );
    expect(competingMutation).toMatchObject({
      status: "blocked",
      reason: "save-in-flight",
    });
    const competingRetry = await coordinator.retryPending();
    expect(competingRetry).toMatchObject({
      status: "blocked",
      reason: "save-in-flight",
    });
    expect(writer.calls).toHaveLength(2);
    expect(writer.calls[1]?.dataset).toBe(exactS1);

    save.resolve({ status: "acknowledged" });
    const retryResult = await retry;
    expect(retryResult).toMatchObject({
      status: "acknowledged",
      evidenceDataset: exactS1,
    });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      evidenceDataset: exactS1,
    });
    expect(writer.calls).toHaveLength(2);
  });

  it("keeps pending S1 when Unit #3 is temporarily non-ready and blocks retry", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push({
      status: "known-non-commit",
      kind: "write-failure",
      error: "Write did not commit.",
    });
    const { coordinator, startup } = createCoordinator(
      readySnapshot(),
      writer,
    );
    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }

    startup.snapshot = { status: "loading", attempt: 2 };
    const result = await coordinator.retryPending();

    expect(result).toMatchObject({ status: "blocked", reason: "not-ready" });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "pending-known-noncommit",
      authoritativeDataset: first.authoritativeDataset,
      pendingDataset: first.pendingDataset,
    });
    expect(writer.calls).toHaveLength(1);
  });

  it("preserves exact pending S1 through an actual Unit #3 read-only hydrate", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push(
      {
        status: "known-non-commit",
        kind: "write-failure",
        error: "Write did not commit.",
      },
      { status: "acknowledged" },
    );
    const researchPersistence: ResearchPersistencePort = {
      load: async () => ({
        status: "loaded-non-empty",
        state: researchState,
      }),
      save: async () => ({ status: "saved" }),
    };
    const researchService = new ResearchService(
      researchPersistence,
      () => "unused",
    );
    const startup = new EvidenceStartupCoordinator(researchService, writer);
    await startup.hydrate();
    const coordinator = new EvidenceAdmissionCoordinator(startup, writer);

    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }
    const exactS1 = first.pendingDataset;
    writer.loadResult = {
      status: "decoded",
      dataset: first.authoritativeDataset,
    };
    await startup.hydrate();

    expect(startup.getSnapshot().status).toBe("ready");
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "pending-known-noncommit",
      authoritativeDataset: first.authoritativeDataset,
      pendingDataset: exactS1,
    });

    const retry = await coordinator.retryPending();

    expect(retry.status).toBe("acknowledged");
    expect(writer.calls).toHaveLength(2);
    expect(writer.calls[0]?.dataset).toBe(exactS1);
    expect(writer.calls[1]?.dataset).toBe(exactS1);
    expect(writer.loadCalls).toBe(2);
  });

  it("rejects retry if current READY S0 differs, without discarding S1", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push({
      status: "known-non-commit",
      kind: "write-failure",
      error: "Write did not commit.",
    });
    const { coordinator, startup } = createCoordinator(
      readySnapshot(),
      writer,
    );
    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }

    const differentS0: EvidenceDataset = {
      decisions: [
        {
          id: "decision-existing",
          observationId: "observation-1",
          actorAttribution: "researcher",
          outcome: "REJECTED",
        },
      ],
      evidence: [],
    };
    startup.snapshot = readySnapshot(differentS0, 2);
    const result = await coordinator.retryPending();

    expect(result).toMatchObject({
      status: "blocked",
      reason: "authoritative-state-changed",
    });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "pending-known-noncommit",
      pendingDataset: first.pendingDataset,
    });
    expect(writer.calls).toHaveLength(1);
  });

  it("enters distinct recovery-required state for uncertain initial writes", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push({
      status: "uncertain-outcome",
      error: "Commit status could not be determined.",
    });
    const { coordinator } = createCoordinator(readySnapshot(), writer);

    const result = await coordinator.admit(acceptedJudgment());

    expect(result).toMatchObject({ status: "uncertain-outcome" });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "recovery-required",
      reason: "uncertain-outcome",
    });
    expect(coordinator.getSnapshot()).not.toHaveProperty("evidenceDataset");
    expect(coordinator.getSnapshot()).not.toHaveProperty("pendingDataset");
    expect(
      await coordinator.admit(
        acceptedJudgment({ decisionId: "decision-2" }),
      ),
    ).toMatchObject({ status: "blocked", reason: "recovery-required" });
    expect(await coordinator.retryPending()).toMatchObject({
      status: "blocked",
      reason: "recovery-required",
    });
    expect(writer.calls).toHaveLength(1);
  });

  it("does not recreate a previously acknowledged but missing dataset", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push({
      status: "known-non-commit",
      kind: "previously-acknowledged-but-missing",
      error: "Previously acknowledged dataset is missing.",
    });
    const { coordinator } = createCoordinator(readySnapshot(), writer);

    const result = await coordinator.admit(acceptedJudgment());

    expect(result).toMatchObject({
      status: "blocked",
      reason: "previously-acknowledged-but-missing",
    });
    const state = coordinator.getSnapshot();
    expect(state).toMatchObject({
      status: "previously-acknowledged-but-missing",
    });
    if (state.status !== "previously-acknowledged-but-missing") {
      throw new Error("Expected missing acknowledged dataset state.");
    }
    expect(state).not.toHaveProperty("authoritativeDataset");
    expect(state.pendingDataset).toBe(writer.calls[0]?.dataset);
    expect(await coordinator.retryPending()).toMatchObject({
      status: "blocked",
      reason: "previously-acknowledged-but-missing",
    });
    expect(
      await coordinator.admit(
        acceptedJudgment({ decisionId: "decision-2" }),
      ),
    ).toMatchObject({
      status: "blocked",
      reason: "previously-acknowledged-but-missing",
    });
    expect(writer.calls).toHaveLength(1);
  });

  it("blocks retry if a pending S1 encounters previously acknowledged missing data", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push(
      {
        status: "known-non-commit",
        kind: "write-failure",
        error: "Write did not commit.",
      },
      {
        status: "known-non-commit",
        kind: "previously-acknowledged-but-missing",
        error: "Previously acknowledged dataset is missing.",
      },
    );
    const { coordinator, startup } = createCoordinator(readySnapshot(), writer);
    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected initial known non-commit.");
    }
    startup.snapshot = readySnapshot(first.authoritativeDataset, 2);

    const retry = await coordinator.retryPending();

    expect(retry).toMatchObject({
      status: "blocked",
      reason: "previously-acknowledged-but-missing",
    });
    const state = coordinator.getSnapshot();
    expect(state).toMatchObject({
      status: "previously-acknowledged-but-missing",
    });
    if (state.status !== "previously-acknowledged-but-missing") {
      throw new Error("Expected missing acknowledged dataset state.");
    }
    expect(state.pendingDataset).toBe(first.pendingDataset);
    expect(state).not.toHaveProperty("authoritativeDataset");
    expect(writer.calls).toHaveLength(2);
    expect(writer.calls[1]?.dataset).toBe(first.pendingDataset);
  });

  it("treats a rejected save promise as uncertain and blocks retry", async () => {
    const writer = new TestEvidenceWriter();
    writer.operation = async () => {
      throw new Error("Unknown write outcome.");
    };
    const { coordinator } = createCoordinator(readySnapshot(), writer);

    const result = await coordinator.admit(acceptedJudgment());

    expect(result).toMatchObject({ status: "uncertain-outcome" });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "recovery-required",
      reason: "uncertain-outcome",
    });
  });

  it("treats malformed persistence results as uncertain", async () => {
    const writer = new TestEvidenceWriter();
    writer.operation = async () =>
      ({ status: "unknown" }) as unknown as EvidencePersistenceSaveResult;
    const { coordinator } = createCoordinator(readySnapshot(), writer);

    const result = await coordinator.admit(acceptedJudgment());

    expect(result).toMatchObject({ status: "uncertain-outcome" });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "recovery-required",
    });
  });

  it("does not overwrite a newer startup state when save acknowledgment is stale", async () => {
    const save = deferred<EvidencePersistenceSaveResult>();
    const writer = new TestEvidenceWriter();
    writer.operation = () => save.promise;
    const { coordinator, startup } = createCoordinator(
      readySnapshot(),
      writer,
    );

    const mutation = coordinator.admit(acceptedJudgment());
    startup.snapshot = { status: "loading", attempt: 2 };
    save.resolve({ status: "acknowledged" });
    const result = await mutation;

    expect(result.status).toBe("acknowledged");
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "acknowledged-needs-startup-refresh",
      startupSnapshotAtAcknowledgment: startup.snapshot,
    });
    expect(
      await coordinator.admit(
        acceptedJudgment({ decisionId: "decision-2" }),
      ),
    ).toMatchObject({
      status: "blocked",
      reason: "startup-refresh-required",
    });
  });

  it("does not admit against a pre-acknowledgment hydration that publishes stale READY late", async () => {
    const staleLoad = deferred<EvidencePersistenceLoadResult>();
    const save = deferred<EvidencePersistenceSaveResult>();
    const writer = new TestEvidenceWriter();
    writer.loadResult = { status: "never-created" };
    writer.operation = () => save.promise;
    const researchPersistence: ResearchPersistencePort = {
      load: async () => ({
        status: "loaded-non-empty",
        state: researchState,
      }),
      save: async () => ({ status: "saved" }),
    };
    const researchService = new ResearchService(
      researchPersistence,
      () => "unused",
    );
    const startup = new EvidenceStartupCoordinator(researchService, writer);
    await startup.hydrate();
    const coordinator = new EvidenceAdmissionCoordinator(startup, writer);

    const firstAdmission = coordinator.admit(acceptedJudgment());
    expect(coordinator.getSnapshot().status).toBe("saving");
    expect(writer.calls).toHaveLength(1);

    writer.loadOperation = () => staleLoad.promise;
    const staleHydration = startup.hydrate();
    expect(startup.getSnapshot()).toMatchObject({
      status: "loading",
      attempt: 2,
    });
    await Promise.resolve();
    expect(writer.loadCalls).toBe(2);

    save.resolve({ status: "acknowledged" });
    const firstResult = await firstAdmission;
    expect(firstResult.status).toBe("acknowledged");
    if (firstResult.status !== "acknowledged") {
      throw new Error("Expected first admission to be acknowledged.");
    }

    staleLoad.resolve({
      status: "decoded",
      dataset: createEmptyEvidenceDataset(),
    });
    await staleHydration;
    expect(startup.getSnapshot()).toMatchObject({
      status: "ready",
      attempt: 2,
      evidenceDataset: { decisions: [], evidence: [] },
    });

    const staleAdmission = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-stale",
        evidenceId: undefined,
        outcome: "REJECTED",
      }),
    );
    expect(staleAdmission).toMatchObject({
      status: "blocked",
      reason: "startup-refresh-required",
    });
    expect(writer.calls).toHaveLength(1);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "acknowledged-needs-startup-refresh",
      evidenceDataset: firstResult.evidenceDataset,
    });

    writer.loadOperation = null;
    writer.loadResult = {
      status: "decoded",
      dataset: firstResult.evidenceDataset,
    };
    await startup.hydrate();
    expect(startup.getSnapshot()).toMatchObject({
      status: "ready",
      attempt: 3,
      evidenceDataset: firstResult.evidenceDataset,
    });

    const freshAdmission = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-fresh",
        evidenceId: undefined,
        outcome: "REJECTED",
      }),
    );
    expect(freshAdmission.status).toBe("acknowledged");
    expect(writer.calls).toHaveLength(2);
    expect(writer.calls[1]?.dataset).toMatchObject({
      decisions: [
        { id: "decision-1", outcome: "ACCEPTED" },
        { id: "decision-fresh", supersedesDecisionId: "decision-1" },
      ],
    });
  });

  it("preserves the exact pending proposal when a retry becomes known non-commit after startup changes", async () => {
    const save = deferred<EvidencePersistenceSaveResult>();
    const writer = new TestEvidenceWriter();
    writer.results.push({
      status: "known-non-commit",
      kind: "write-failure",
      error: "Initial write did not commit.",
    });
    const { coordinator, startup } = createCoordinator(readySnapshot(), writer);
    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }
    const exactS1 = first.pendingDataset;
    startup.snapshot = readySnapshot(first.authoritativeDataset, 2);
    writer.operation = () => save.promise;

    const retry = coordinator.retryPending();
    startup.snapshot = { status: "loading", attempt: 3 };
    save.resolve({
      status: "known-non-commit",
      kind: "write-failure",
      error: "Retry did not commit.",
    });
    const retryResult = await retry;

    expect(retryResult).toMatchObject({
      status: "known-non-commit",
      authoritativeDataset: first.authoritativeDataset,
      pendingDataset: exactS1,
    });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "pending-known-noncommit",
      authoritativeDataset: first.authoritativeDataset,
      pendingDataset: exactS1,
    });
    expect(writer.calls[1]?.dataset).toBe(exactS1);
    expect(await coordinator.retryPending()).toMatchObject({
      status: "blocked",
      reason: "not-ready",
    });
    expect(writer.calls).toHaveLength(2);
  });

  it("keeps an uncertain retry fail-closed when startup changes before completion", async () => {
    const save = deferred<EvidencePersistenceSaveResult>();
    const writer = new TestEvidenceWriter();
    writer.results.push({
      status: "known-non-commit",
      kind: "write-failure",
      error: "Initial write did not commit.",
    });
    const { coordinator, startup } = createCoordinator(readySnapshot(), writer);
    const first = await coordinator.admit(acceptedJudgment());
    if (first.status !== "known-non-commit") {
      throw new Error("Expected known non-commit.");
    }
    const exactS1 = first.pendingDataset;
    startup.snapshot = readySnapshot(first.authoritativeDataset, 2);
    writer.operation = () => save.promise;

    const retry = coordinator.retryPending();
    startup.snapshot = { status: "loading", attempt: 3 };
    save.resolve({
      status: "uncertain-outcome",
      error: "Retry outcome is unknown.",
    });
    const retryResult = await retry;

    expect(retryResult).toMatchObject({ status: "uncertain-outcome" });
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "recovery-required",
      reason: "uncertain-outcome",
    });
    expect(coordinator.getSnapshot()).not.toHaveProperty("evidenceDataset");
    expect(coordinator.getSnapshot()).not.toHaveProperty("pendingDataset");
    expect(writer.calls[1]?.dataset).toBe(exactS1);
    expect(await coordinator.retryPending()).toMatchObject({
      status: "blocked",
      reason: "recovery-required",
    });
    expect(writer.calls).toHaveLength(2);
  });

  it("preserves Core identity and supersession semantics across admissions", async () => {
    const writer = new TestEvidenceWriter();
    writer.results.push(
      { status: "acknowledged" },
      { status: "acknowledged" },
    );
    const { coordinator } = createCoordinator(readySnapshot(), writer);

    const first = await coordinator.admit(acceptedJudgment());
    expect(first.status).toBe("acknowledged");
    const second = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-2",
        evidenceId: undefined,
        outcome: "REJECTED",
      }),
    );

    expect(second.status).toBe("acknowledged");
    if (second.status !== "acknowledged") {
      throw new Error("Expected acknowledged second admission.");
    }
    expect(second.evidenceDataset.decisions).toEqual([
      expect.objectContaining({ id: "decision-1", outcome: "ACCEPTED" }),
      expect.objectContaining({
        id: "decision-2",
        outcome: "REJECTED",
        supersedesDecisionId: "decision-1",
      }),
    ]);
    expect(second.evidenceDataset.evidence).toEqual([
      {
        id: "evidence-1",
        observationId: "observation-1",
        establishingDecisionId: "decision-1",
      },
    ]);
  });

  it("does not overwrite existing Decisions or Evidence", async () => {
    const s0: EvidenceDataset = {
      decisions: [
        {
          id: "decision-old",
          observationId: "observation-1",
          actorAttribution: "researcher",
          outcome: "ACCEPTED",
        },
      ],
      evidence: [
        {
          id: "evidence-old",
          observationId: "observation-1",
          establishingDecisionId: "decision-old",
        },
      ],
    };
    const { coordinator } = createCoordinator(readySnapshot(s0));

    const result = await coordinator.admit(
      acceptedJudgment({
        decisionId: "decision-next",
        evidenceId: undefined,
        outcome: "REJECTED",
      }),
    );

    expect(result.status).toBe("acknowledged");
    if (result.status !== "acknowledged") {
      throw new Error("Expected acknowledged admission.");
    }
    expect(result.evidenceDataset.decisions[0]).toEqual(s0.decisions[0]);
    expect(result.evidenceDataset.evidence[0]).toEqual(s0.evidence[0]);
    expect(result.evidenceDataset.decisions[1]).toMatchObject({
      id: "decision-next",
      supersedesDecisionId: "decision-old",
      outcome: "REJECTED",
    });
  });

  it("allows explicit rejected judgments without creating Evidence", async () => {
    const { coordinator, writer } = createCoordinator();

    const result = await coordinator.admit(
      acceptedJudgment({
        outcome: "REJECTED",
        evidenceId: undefined,
      }),
    );

    expect(result.status).toBe("acknowledged");
    if (result.status !== "acknowledged") {
      throw new Error("Expected acknowledged rejection.");
    }
    expect(result.evidenceDataset.decisions).toHaveLength(1);
    expect(result.evidenceDataset.evidence).toEqual([]);
    expect(writer.calls).toHaveLength(1);
  });

  it("does not expose startup or persistence capabilities in runtime snapshots", () => {
    const { coordinator } = createCoordinator();
    const snapshot: EvidenceAdmissionCoordinatorSnapshot =
      coordinator.getSnapshot();

    expect(snapshot).not.toHaveProperty("save");
    expect(snapshot).not.toHaveProperty("load");
    expect(snapshot).not.toHaveProperty("persistence");
  });
});
