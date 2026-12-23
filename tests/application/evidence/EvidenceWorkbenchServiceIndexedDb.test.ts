/**
 * V05E-UNIT5-AUD-001 / AUD-002 integration regression.
 *
 * Reproduces the audited wedge path against the accepted production
 * IndexedDbEvidencePersistence adapter under fake-indexeddb: recovery
 * requested while an admission save is in flight must fail closed, so a
 * stale pre-write read can never become authoritative READY after S1 is
 * acknowledged, and the service must never end up in
 * pending-known-noncommit around a non-durable "authoritative" S0.
 */
import { IDBFactory } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ResearchPersistencePort } from "../../../src/application/research/researchPersistence.js";
import type {
  EvidencePersistenceLoadResult,
  EvidencePersistencePort,
  EvidencePersistenceSaveResult,
} from "../../../src/application/evidence/evidencePersistence.js";
import { ResearchService } from "../../../src/application/research/ResearchService.js";
import type { EvidenceDataset } from "../../../src/core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../../src/core/research/ResearchTypes.js";
import { EvidenceWorkbenchService } from "../../../src/application/evidence/EvidenceWorkbenchService.js";
import { IndexedDbEvidencePersistence } from "../../../src/platform/browser/IndexedDbEvidencePersistence.js";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((res) => {
    resolve = res;
  });
  return { promise, resolve };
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

/**
 * Delays delivery of the real adapter's results to the application without
 * altering adapter semantics, so the test controls when the service learns
 * that a write has been acknowledged.
 */
class DeliveryGatedPersistence implements EvidencePersistencePort {
  holdSaveDelivery: Promise<void> | null = null;
  loadCalls = 0;

  constructor(private readonly inner: IndexedDbEvidencePersistence) {}

  async load(): Promise<EvidencePersistenceLoadResult> {
    this.loadCalls += 1;
    return this.inner.load();
  }

  async save(
    dataset: EvidenceDataset,
    state: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    const result = await this.inner.save(dataset, state);
    if (this.holdSaveDelivery) await this.holdSaveDelivery;
    return result;
  }
}

const acceptDecision1 = {
  decisionId: "decision-1",
  observationId: "observation-1",
  actorAttribution: "researcher",
  outcome: "ACCEPTED" as const,
  evidenceId: "evidence-1",
};
const rejectDecision2 = {
  decisionId: "decision-2",
  observationId: "observation-1",
  actorAttribution: "researcher",
  outcome: "REJECTED" as const,
};

describe("EvidenceWorkbenchService with IndexedDbEvidencePersistence (R-C)", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refuses recovery while a real save is in flight and continues from durable S1 afterwards", async () => {
    vi.stubGlobal("indexedDB", new IDBFactory());
    const adapter = new IndexedDbEvidencePersistence();
    const persistence = new DeliveryGatedPersistence(adapter);
    const service = new EvidenceWorkbenchService(
      new ResearchService(new ReadyResearchPersistence(), () => "unused"),
      persistence,
    );
    await service.hydrate();
    expect(service.getSnapshot().admission.status).toBe("ready");

    const release = deferred();
    persistence.holdSaveDelivery = release.promise;
    const firstAdmission = service.admit(acceptDecision1);
    await Promise.resolve();
    expect(service.getSnapshot().admission.status).toBe("saving");

    const loadsBefore = persistence.loadCalls;
    const recoveryDuringSave = await service.recover();
    expect(recoveryDuringSave).toMatchObject({ status: "blocked" });
    expect(persistence.loadCalls).toBe(loadsBefore);
    expect(service.getSnapshot().admission.status).toBe("saving");

    release.resolve();
    expect((await firstAdmission).status).toBe("acknowledged");
    expect(service.getSnapshot().admission.status).toBe("ready");

    persistence.holdSaveDelivery = null;
    const recovery = await service.recover();
    expect(recovery.status).toBe("ok");
    const recovered = service.getSnapshot().admission;
    expect(recovered.status).toBe("ready");
    if (recovered.status === "ready") {
      expect(recovered.evidenceDataset.decisions.map((d) => d.id)).toEqual([
        "decision-1",
      ]);
      expect(recovered.evidenceDataset.evidence.map((e) => e.id)).toEqual([
        "evidence-1",
      ]);
    }

    const second = await service.admit(rejectDecision2);
    expect(second.status).toBe("acknowledged");
    expect(service.getSnapshot().admission.status).toBe("ready");

    const durable = await adapter.load();
    expect(durable.status).toBe("decoded");
    if (durable.status === "decoded") {
      expect(durable.dataset.decisions.map((d) => d.id)).toEqual([
        "decision-1",
        "decision-2",
      ]);
      expect(durable.dataset.decisions[1]?.supersedesDecisionId).toBe(
        "decision-1",
      );
      expect(durable.dataset.evidence.map((e) => e.id)).toEqual(["evidence-1"]);
    }
  });

  it("R-D: never establishes authoritative READY from a recovery load that raced a real acknowledgment, and continues from durable S1", async () => {
    vi.stubGlobal("indexedDB", new IDBFactory());
    const adapter = new IndexedDbEvidencePersistence();
    const persistence = new DeliveryGatedPersistence(adapter);
    const service = new EvidenceWorkbenchService(
      new ResearchService(new ReadyResearchPersistence(), () => "unused"),
      persistence,
    );
    await service.hydrate();
    expect(service.getSnapshot().admission.status).toBe("ready");

    let admission: ReturnType<typeof service.admit> | null = null;
    const unsubscribe = service.subscribe(() => {
      const snapshot = service.getSnapshot();
      if (
        admission === null &&
        snapshot.operation === "recovering" &&
        snapshot.startup.status === "ready" &&
        snapshot.startup.attempt === 2
      ) {
        admission = service.admit(acceptDecision1);
        unsubscribe();
      }
    });

    // The real adapter's write latency is not relied upon: whichever guard
    // fires, recovery must fail closed and S1 must remain authoritative.
    const racedRecovery = await service.recover();
    expect(admission).not.toBeNull();
    expect(racedRecovery.status).toBe("blocked");
    if (racedRecovery.status === "blocked") {
      expect(
        /save is in flight|acknowledged while recovery was loading/.test(
          racedRecovery.error,
        ),
      ).toBe(true);
    }
    expect((await admission!).status).toBe("acknowledged");
    const afterRace = service.getSnapshot().admission;
    expect(afterRace.status).toBe("ready");
    if (afterRace.status === "ready") {
      expect(afterRace.evidenceDataset.decisions.map((d) => d.id)).toEqual([
        "decision-1",
      ]);
      expect(afterRace.startupSnapshot.attempt).toBe(2);
    }

    const second = await service.admit(rejectDecision2);
    expect(second.status).toBe("acknowledged");

    const recovery = await service.recover();
    expect(recovery.status).toBe("ok");
    const recovered = service.getSnapshot().admission;
    expect(recovered.status).toBe("ready");
    if (recovered.status === "ready") {
      expect(recovered.startupSnapshot.attempt).toBe(3);
      expect(recovered.evidenceDataset.decisions.map((d) => d.id)).toEqual([
        "decision-1",
        "decision-2",
      ]);
    }

    const durable = await adapter.load();
    expect(durable.status).toBe("decoded");
    if (durable.status === "decoded") {
      expect(durable.dataset.decisions.map((d) => d.id)).toEqual([
        "decision-1",
        "decision-2",
      ]);
      expect(durable.dataset.decisions[1]?.supersedesDecisionId).toBe(
        "decision-1",
      );
      expect(durable.dataset.evidence.map((e) => e.id)).toEqual(["evidence-1"]);
    }
  });
});
