import { describe, expect, it } from "vitest";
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
import type {
  ResearchLoadResult,
  ResearchPersistencePort,
  ResearchSaveResult,
} from "../../../src/application/research/researchPersistence.js";
import type { EvidenceDataset } from "../../../src/core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../../src/core/research/ResearchTypes.js";

type Assert<T extends true> = T;
type HasOnlyReadCapability<T> =
  Exclude<keyof T, "load"> extends never ? true : false;
type CoordinatorPersistenceIsReadOnly = Assert<
  HasOnlyReadCapability<
    ConstructorParameters<typeof EvidenceStartupCoordinator>[1]
  >
>;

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

const validDataset: EvidenceDataset = {
  decisions: [
    {
      id: "decision-1",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "REJECTED",
    },
  ],
  evidence: [],
};

class TestResearchPersistence implements ResearchPersistencePort {
  loadResult: ResearchLoadResult = {
    status: "loaded-non-empty",
    state: researchState,
  };
  loadOperation: (() => Promise<ResearchLoadResult>) | null = null;
  loadCalls = 0;
  saveCalls = 0;

  async load(): Promise<ResearchLoadResult> {
    this.loadCalls += 1;
    return this.loadOperation ? this.loadOperation() : this.loadResult;
  }

  async save(_state: ResearchState): Promise<ResearchSaveResult> {
    this.saveCalls += 1;
    return { status: "saved" };
  }
}

class TestEvidencePersistence implements EvidencePersistencePort {
  loadResult: EvidencePersistenceLoadResult = {
    status: "decoded",
    dataset: validDataset,
  };
  loadOperation:
    | (() => Promise<EvidencePersistenceLoadResult>)
    | null = null;
  loadCalls = 0;
  saveCalls = 0;

  async load(): Promise<EvidencePersistenceLoadResult> {
    this.loadCalls += 1;
    return this.loadOperation ? this.loadOperation() : this.loadResult;
  }

  async save(
    _dataset: unknown,
    _state: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    this.saveCalls += 1;
    return { status: "acknowledged" };
  }
}

function createCoordinator(
  researchPersistence = new TestResearchPersistence(),
  evidencePersistence = new TestEvidencePersistence(),
): {
  readonly coordinator: EvidenceStartupCoordinator;
  readonly researchPersistence: TestResearchPersistence;
  readonly evidencePersistence: TestEvidencePersistence;
  readonly researchService: ResearchService;
} {
  const researchService = new ResearchService(researchPersistence, () => "unused");
  return {
    coordinator: new EvidenceStartupCoordinator(
      researchService,
      evidencePersistence,
    ),
    researchPersistence,
    evidencePersistence,
    researchService,
  };
}

function deferred<T>(): {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
  readonly reject: (error: unknown) => void;
} {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((resolvePromise, rejectPromise) => {
    resolve = resolvePromise;
    reject = rejectPromise;
  });
  return { promise, resolve, reject };
}

async function readyResearchService(
  persistence: TestResearchPersistence,
): Promise<ResearchService> {
  const service = new ResearchService(persistence, () => "unused");
  await service.hydrate();
  return service;
}

describe("EvidenceStartupCoordinator", () => {
  it("loads Evidence only after Research hydration reaches validated ready", async () => {
    const researchLoad = deferred<ResearchLoadResult>();
    const researchPersistence = new TestResearchPersistence();
    researchPersistence.loadOperation = () => researchLoad.promise;
    const evidencePersistence = new TestEvidencePersistence();
    const researchService = new ResearchService(researchPersistence, () => "unused");
    const coordinator = new EvidenceStartupCoordinator(
      researchService,
      evidencePersistence,
    );

    const startup = coordinator.hydrate();
    expect(coordinator.getSnapshot()).toMatchObject({ status: "loading" });
    expect(evidencePersistence.loadCalls).toBe(0);

    researchLoad.resolve({ status: "loaded-non-empty", state: researchState });
    await researchService.hydrate();
    await Promise.resolve();
    expect(researchService.getSnapshot().status).toBe("ready");
    expect(evidencePersistence.loadCalls).toBe(1);

    await startup;
    expect(coordinator.getSnapshot()).toMatchObject({ status: "ready" });
  });

  it("preserves Research failure and never loads Evidence", async () => {
    const researchPersistence = new TestResearchPersistence();
    researchPersistence.loadResult = {
      status: "read-failure",
      error: "Research storage read failed",
    };
    const { coordinator, evidencePersistence } =
      createCoordinator(researchPersistence);

    await coordinator.hydrate();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      stage: "research",
      reason: "research-failure",
      outcome: "read-failure",
    });
    expect(evidencePersistence.loadCalls).toBe(0);
  });

  it("rejects invalid Research ownership before loading Evidence", async () => {
    const researchPersistence = new TestResearchPersistence();
    researchPersistence.loadResult = {
      status: "loaded-non-empty",
      state: {
        runs: [{ id: "run-1" }],
        observations: [
          {
            id: "observation-1",
            researchRunId: "missing-run",
            content: "Research observation",
            anchors: [],
          },
        ],
      },
    };
    const { coordinator, evidencePersistence } =
      createCoordinator(researchPersistence);

    await coordinator.hydrate();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      stage: "research",
      reason: "research-failure",
      outcome: "malformed-or-invalid",
    });
    expect(evidencePersistence.loadCalls).toBe(0);
  });

  it("does not load Evidence when Research hydration rejects", async () => {
    const researchPersistence = new TestResearchPersistence();
    researchPersistence.loadOperation = async () => {
      throw new Error("Research hydration rejected");
    };
    const { coordinator, evidencePersistence } =
      createCoordinator(researchPersistence);

    await coordinator.hydrate();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      stage: "research",
      reason: "research-failure",
      outcome: "read-failure",
    });
    expect(evidencePersistence.loadCalls).toBe(0);
  });

  it("publishes only a validated decoded Evidence and Research pair", async () => {
    const { coordinator } = createCoordinator();

    await coordinator.hydrate();

    const snapshot = coordinator.getSnapshot();
    expect(snapshot).toMatchObject({
      status: "ready",
      evidenceSource: "decoded",
      researchState,
      evidenceDataset: validDataset,
    });
  });

  it("rejects decoded Evidence with a missing source without repairing it", async () => {
    const evidencePersistence = new TestEvidencePersistence();
    const invalidDataset: EvidenceDataset = {
      decisions: [
        {
          id: "decision-1",
          observationId: "missing-observation",
          actorAttribution: "researcher",
          outcome: "REJECTED",
        },
      ],
      evidence: [],
    };
    evidencePersistence.loadResult = {
      status: "decoded",
      dataset: invalidDataset,
    };
    const { coordinator } = createCoordinator(
      new TestResearchPersistence(),
      evidencePersistence,
    );

    await coordinator.hydrate();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      stage: "evidence",
      reason: "validation-failed",
    });
    expect(evidencePersistence.loadResult).toEqual({
      status: "decoded",
      dataset: invalidDataset,
    });
  });

  it("rejects malformed Evidence semantics through Unit 1 validation", async () => {
    const evidencePersistence = new TestEvidencePersistence();
    evidencePersistence.loadResult = {
      status: "decoded",
      dataset: {
        decisions: [
          {
            id: "decision-1",
            observationId: "observation-1",
            actorAttribution: "researcher",
            outcome: "REJECTED",
            supersedesDecisionId: "missing-predecessor",
          },
        ],
        evidence: [],
      },
    };
    const { coordinator } = createCoordinator(
      new TestResearchPersistence(),
      evidencePersistence,
    );

    await coordinator.hydrate();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      stage: "evidence",
      reason: "validation-failed",
    });
  });

  it("accepts genuine first-run absence only after validating an in-memory empty dataset", async () => {
    const evidencePersistence = new TestEvidencePersistence();
    evidencePersistence.loadResult = { status: "never-created" };
    const { coordinator } = createCoordinator(
      new TestResearchPersistence(),
      evidencePersistence,
    );

    await coordinator.hydrate();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      evidenceSource: "never-created",
      evidenceDataset: { decisions: [], evidence: [] },
    });
    expect(evidencePersistence.saveCalls).toBe(0);
  });

  it("accepts a load-only Evidence persistence dependency", async () => {
    const researchService = new ResearchService(
      new TestResearchPersistence(),
      () => "unused",
    );
    const persistence = {
      async load(): Promise<EvidencePersistenceLoadResult> {
        return { status: "decoded", dataset: validDataset };
      },
    };
    const coordinator = new EvidenceStartupCoordinator(
      researchService,
      persistence,
    );

    await coordinator.hydrate();

    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      evidenceSource: "decoded",
    });
  });

  it("projects writable persistence to a receiver-safe load-only runtime capability", async () => {
    const researchService = new ResearchService(
      new TestResearchPersistence(),
      () => "unused",
    );
    const writablePersistence: EvidencePersistencePort & {
      loadCalls: number;
      saveCalls: number;
    } = {
      loadCalls: 0,
      saveCalls: 0,
      async load(): Promise<EvidencePersistenceLoadResult> {
        this.loadCalls += 1;
        return { status: "decoded", dataset: validDataset };
      },
      async save(): Promise<EvidencePersistenceSaveResult> {
        this.saveCalls += 1;
        return { status: "acknowledged" };
      },
    };
    const coordinator = new EvidenceStartupCoordinator(
      researchService,
      writablePersistence,
    );
    const retainedPersistence = Reflect.get(
      coordinator,
      "evidencePersistence",
    ) as {
      readonly load: () => Promise<EvidencePersistenceLoadResult>;
    };

    expect(retainedPersistence).not.toBe(writablePersistence);
    expect(Object.keys(retainedPersistence)).toEqual(["load"]);
    expect("save" in retainedPersistence).toBe(false);

    await coordinator.hydrate();

    expect(writablePersistence.loadCalls).toBe(1);
    expect(writablePersistence.saveCalls).toBe(0);
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      evidenceSource: "decoded",
    });
  });

  it.each([
    ["previously-acknowledged-but-missing", undefined],
    ["malformed", "bad envelope"],
    ["unsupported-format", "new format"],
    ["storage-unavailable", "storage offline"],
    ["read-failure", "read failed"],
  ] as const)(
    "keeps persistence outcome %s distinct and non-ready",
    async (status, error) => {
      const evidencePersistence = new TestEvidencePersistence();
      evidencePersistence.loadResult =
        status === "previously-acknowledged-but-missing"
          ? { status }
          : { status, error: error! };
      const { coordinator } = createCoordinator(
        new TestResearchPersistence(),
        evidencePersistence,
      );

      await coordinator.hydrate();

      expect(coordinator.getSnapshot()).toMatchObject({
        status: "failed",
        stage: "evidence",
        reason: "persistence",
        outcome: status,
      });
    },
  );

  it("converts an unexpected persistence rejection into an explicit non-ready result", async () => {
    const evidencePersistence = new TestEvidencePersistence();
    evidencePersistence.loadOperation = async () => {
      throw new Error("unexpected adapter rejection");
    };
    const { coordinator } = createCoordinator(
      new TestResearchPersistence(),
      evidencePersistence,
    );

    await expect(coordinator.hydrate()).resolves.toBeUndefined();
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      stage: "evidence",
      reason: "load-rejected",
    });
  });

  it("does not allow an older hydration invocation to overwrite a newer result", async () => {
    const firstLoad = deferred<EvidencePersistenceLoadResult>();
    const secondLoad = deferred<EvidencePersistenceLoadResult>();
    const evidencePersistence = new TestEvidencePersistence();
    evidencePersistence.loadOperation = () =>
      evidencePersistence.loadCalls === 1
        ? firstLoad.promise
        : secondLoad.promise;
    const researchPersistence = new TestResearchPersistence();
    const researchService = await readyResearchService(researchPersistence);
    const coordinator = new EvidenceStartupCoordinator(
      researchService,
      evidencePersistence,
    );

    const older = coordinator.hydrate();
    await Promise.resolve();
    expect(evidencePersistence.loadCalls).toBe(1);
    const newer = coordinator.hydrate();
    await Promise.resolve();
    expect(evidencePersistence.loadCalls).toBe(2);
    secondLoad.resolve({ status: "decoded", dataset: validDataset });
    await newer;
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      evidenceSource: "decoded",
    });

    firstLoad.resolve({ status: "read-failure", error: "stale failure" });
    await older;
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "ready",
      evidenceSource: "decoded",
    });
  });

  it("does not publish READY when Research changes while Evidence load is pending", async () => {
    const evidenceLoad = deferred<EvidencePersistenceLoadResult>();
    const evidencePersistence = new TestEvidencePersistence();
    evidencePersistence.loadOperation = () => evidenceLoad.promise;
    const researchPersistence = new TestResearchPersistence();
    const researchService = await readyResearchService(researchPersistence);
    const coordinator = new EvidenceStartupCoordinator(
      researchService,
      evidencePersistence,
    );

    const startup = coordinator.hydrate();
    await researchService.hydrate();
    await Promise.resolve();
    expect(evidencePersistence.loadCalls).toBe(1);

    researchPersistence.loadResult = {
      status: "loaded-non-empty",
      state: {
        runs: [{ id: "run-2" }],
        observations: [],
      },
    };
    await researchService.recover();
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      stage: "research",
      reason: "changed-during-evidence-load",
    });

    evidenceLoad.resolve({ status: "decoded", dataset: validDataset });
    await startup;
    expect(coordinator.getSnapshot()).toMatchObject({
      status: "failed",
      reason: "changed-during-evidence-load",
    });
  });

  it("never invokes Evidence save or exposes mutation, retry, or recovery operations", async () => {
    const evidencePersistence = new TestEvidencePersistence();
    const { coordinator } = createCoordinator(
      new TestResearchPersistence(),
      evidencePersistence,
    );

    await coordinator.hydrate();

    expect(evidencePersistence.saveCalls).toBe(0);
    expect("save" in coordinator).toBe(false);
    expect("retry" in coordinator).toBe(false);
    expect("recover" in coordinator).toBe(false);
    expect("proposeAdmission" in coordinator).toBe(false);
  });

  it("publishes each startup snapshot to subscribers", async () => {
    const { coordinator } = createCoordinator();
    const statuses: EvidenceStartupSnapshot["status"][] = [];
    coordinator.subscribe(() => statuses.push(coordinator.getSnapshot().status));

    await coordinator.hydrate();

    expect(statuses).toEqual(["loading", "ready"]);
  });
});
