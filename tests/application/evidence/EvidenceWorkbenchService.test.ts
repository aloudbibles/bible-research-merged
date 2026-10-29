import { describe, expect, it } from "vitest";
import type { ResearchPersistencePort } from "../../../src/application/research/researchPersistence.js";
import type {
  EvidencePersistenceLoadResult,
  EvidencePersistencePort,
  EvidencePersistenceSaveResult,
} from "../../../src/application/evidence/evidencePersistence.js";
import { ResearchService } from "../../../src/application/research/ResearchService.js";
import { createEmptyEvidenceDataset } from "../../../src/core/evidence/index.js";
import type { ResearchState } from "../../../src/core/research/ResearchTypes.js";
import { EvidenceWorkbenchService } from "../../../src/application/evidence/EvidenceWorkbenchService.js";
import type { EvidenceWorkbenchCapability } from "../../../src/components/EvidenceWorkbench.js";

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const researchState: ResearchState = {
  runs: [{ id: "run-1" }],
  observations: [
    {
      id: "observation-1",
      researchRunId: "run-1",
      content: "Observed text",
      anchors: [],
    },
  ],
};

class ReadyResearchPersistence implements ResearchPersistencePort {
  async load() {
    return { status: "loaded-non-empty" as const, state: researchState };
  }

  async save() {
    return { status: "saved" as const };
  }
}

class TestEvidencePersistence implements EvidencePersistencePort {
  loadResult: EvidencePersistenceLoadResult = {
    status: "decoded",
    dataset: createEmptyEvidenceDataset(),
  };
  loadOperation: (() => Promise<EvidencePersistenceLoadResult>) | null = null;
  saveResults: EvidencePersistenceSaveResult[] = [];
  saveOperation: (() => Promise<EvidencePersistenceSaveResult>) | null = null;
  saveCalls: Array<{ dataset: unknown; researchState: ResearchState }> = [];

  async load(): Promise<EvidencePersistenceLoadResult> {
    return this.loadOperation ? this.loadOperation() : this.loadResult;
  }

  async save(
    dataset: unknown,
    state: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    this.saveCalls.push({ dataset, researchState: state });
    if (this.saveOperation) return this.saveOperation();
    return this.saveResults.shift() ?? { status: "acknowledged" };
  }
}

function createService(evidencePersistence = new TestEvidencePersistence()) {
  const researchService = new ResearchService(
    new ReadyResearchPersistence(),
    () => "unused",
  );
  const service = new EvidenceWorkbenchService(
    researchService,
    evidencePersistence,
  );
  return { service, evidencePersistence };
}

describe("EvidenceWorkbenchService", () => {
  it("satisfies the UI presentation capability contract without the UI importing application/evidence", async () => {
    const { service, evidencePersistence } = createService();
    // Type-level conformance: the composition root injects the service as
    // the narrow UI-facing capability, so this assignment must compile.
    const capability: EvidenceWorkbenchCapability = service;

    await capability.hydrate();
    const view = capability.getSnapshot();
    expect(view.startup.status).toBe("ready");
    expect(view.admission.status).toBe("ready");
    expect(view.operation).toBe("idle");
    expect(evidencePersistence.saveCalls).toHaveLength(0);
  });

  it("does not perform automatic admission during startup hydration", async () => {
    const { service, evidencePersistence } = createService();

    await service.hydrate();

    expect(evidencePersistence.saveCalls).toHaveLength(0);
    expect(service.getSnapshot().admission.status).toBe("ready");
  });

  it("keeps known non-commit pending proposal retryable and blocks competing admissions", async () => {
    const { service, evidencePersistence } = createService();
    evidencePersistence.saveResults.push(
      {
        status: "known-non-commit",
        kind: "write-failure",
        error: "not committed",
      },
      { status: "acknowledged" },
    );
    await service.hydrate();

    const first = await service.admit({
      decisionId: "decision-1",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "ACCEPTED",
      evidenceId: "evidence-1",
    });
    expect(first.status).toBe("known-non-commit");
    expect(service.getSnapshot().admission.status).toBe("pending-known-noncommit");

    const competing = await service.admit({
      decisionId: "decision-2",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "REJECTED",
    });
    expect(competing).toMatchObject({
      status: "blocked",
      reason: "pending-proposal",
    });

    const retry = await service.retryPending();
    expect(retry.status).toBe("acknowledged");
    expect(evidencePersistence.saveCalls).toHaveLength(2);
    expect(evidencePersistence.saveCalls[1]?.dataset).toBe(
      evidencePersistence.saveCalls[0]?.dataset,
    );
  });

  it("remains fail-closed on uncertain outcomes until explicit recovery reloads startup", async () => {
    const { service, evidencePersistence } = createService();
    evidencePersistence.saveResults.push({
      status: "uncertain-outcome",
      error: "commit unknown",
    });
    await service.hydrate();

    const uncertain = await service.admit({
      decisionId: "decision-1",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "ACCEPTED",
      evidenceId: "evidence-1",
    });
    expect(uncertain).toMatchObject({ status: "uncertain-outcome" });
    expect(service.getSnapshot().admission.status).toBe("recovery-required");

    const blocked = await service.admit({
      decisionId: "decision-2",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "REJECTED",
    });
    expect(blocked).toMatchObject({
      status: "blocked",
      reason: "recovery-required",
    });

    evidencePersistence.loadResult = {
      status: "decoded",
      dataset: createEmptyEvidenceDataset(),
    };
    const recovery = await service.recover();
    expect(recovery.status).toBe("ok");
    expect(service.getSnapshot().admission.status).toBe("ready");
  });

  it("keeps previously acknowledged missing distinct through startup path", async () => {
    const { service, evidencePersistence } = createService();
    evidencePersistence.loadResult = {
      status: "previously-acknowledged-but-missing",
    };

    await service.hydrate();

    expect(service.getSnapshot().startup).toMatchObject({
      status: "failed",
      stage: "evidence",
      reason: "persistence",
      outcome: "previously-acknowledged-but-missing",
    });
    const blocked = await service.admit({
      decisionId: "decision-1",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "REJECTED",
    });
    expect(blocked).toMatchObject({
      status: "blocked",
      reason: "not-ready",
    });
  });

  it("does not bypass Unit #4 freshness gate when stale startup READY publishes after acknowledgment", async () => {
    const { service, evidencePersistence } = createService();
    evidencePersistence.loadResult = { status: "never-created" };
    await service.hydrate();

    const staleLoad = deferred<EvidencePersistenceLoadResult>();
    const save = deferred<EvidencePersistenceSaveResult>();
    evidencePersistence.saveOperation = () => save.promise;

    const firstAdmission = service.admit({
      decisionId: "decision-1",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "ACCEPTED",
      evidenceId: "evidence-1",
    });

    evidencePersistence.loadOperation = () => staleLoad.promise;
    const staleHydration = service.hydrate();

    save.resolve({ status: "acknowledged" });
    const first = await firstAdmission;
    expect(first.status).toBe("acknowledged");

    staleLoad.resolve({
      status: "decoded",
      dataset: createEmptyEvidenceDataset(),
    });
    await staleHydration;

    const staleAdmission = await service.admit({
      decisionId: "decision-2",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "REJECTED",
    });
    expect(staleAdmission).toMatchObject({
      status: "blocked",
      reason: "startup-refresh-required",
    });
  });
});
