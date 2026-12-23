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

  describe("R-C recovery/mutation serialization (V05E-UNIT5-AUD-001 / AUD-002)", () => {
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

    it("fails closed on programmatic recover() while a save is in flight and never publishes stale S0 after S1 acknowledgment", async () => {
      const { service, evidencePersistence } = createService();
      evidencePersistence.loadResult = { status: "never-created" };
      await service.hydrate();

      const save = deferred<EvidencePersistenceSaveResult>();
      evidencePersistence.saveOperation = () => save.promise;
      const firstAdmission = service.admit(acceptDecision1);
      await Promise.resolve();
      expect(service.getSnapshot().admission.status).toBe("saving");

      // A stale load that would return pre-write S0 is available, but
      // recovery must refuse to start hydration at the unsafe boundary.
      let loadCalls = 0;
      evidencePersistence.loadOperation = async () => {
        loadCalls += 1;
        return { status: "decoded", dataset: createEmptyEvidenceDataset() };
      };
      const recovery = await service.recover();
      expect(recovery).toMatchObject({ status: "blocked" });
      expect(loadCalls).toBe(0);
      expect(service.getSnapshot().operation).toBe("idle");
      expect(service.getSnapshot().admission.status).toBe("saving");

      save.resolve({ status: "acknowledged" });
      const first = await firstAdmission;
      expect(first.status).toBe("acknowledged");
      const afterAck = service.getSnapshot().admission;
      expect(afterAck.status).toBe("ready");
      if (afterAck.status === "ready") {
        expect(afterAck.evidenceDataset.decisions.map((d) => d.id)).toEqual([
          "decision-1",
        ]);
      }

      // A competing proposal from the pre-write state is impossible: the
      // next admission is derived from acknowledged S1 and supersedes it.
      evidencePersistence.saveOperation = null;
      const second = await service.admit(rejectDecision2);
      expect(second.status).toBe("acknowledged");
      const proposed = evidencePersistence.saveCalls[1]?.dataset as {
        decisions: Array<{ id: string; supersedesDecisionId?: string }>;
      };
      expect(proposed.decisions.map((d) => d.id)).toEqual([
        "decision-1",
        "decision-2",
      ]);
      expect(proposed.decisions[1]?.supersedesDecisionId).toBe("decision-1");
    });

    it("does not replace the coordinator when it becomes unsafe while recovery hydration is in flight", async () => {
      const { service, evidencePersistence } = createService();
      evidencePersistence.loadResult = { status: "never-created" };
      await service.hydrate();

      const staleLoad = deferred<EvidencePersistenceLoadResult>();
      evidencePersistence.loadOperation = () => staleLoad.promise;
      const recovery = service.recover();
      expect(service.getSnapshot().operation).toBe("recovering");

      // While startup is loading, Unit #4 blocks new admission; the
      // coordinator cannot acquire an in-flight save behind recovery's back.
      const duringHydration = await service.admit(acceptDecision1);
      expect(duringHydration).toMatchObject({
        status: "blocked",
        reason: "not-ready",
      });
      expect(evidencePersistence.saveCalls).toHaveLength(0);

      staleLoad.resolve({
        status: "decoded",
        dataset: createEmptyEvidenceDataset(),
      });
      expect((await recovery).status).toBe("ok");
      expect(service.getSnapshot().admission.status).toBe("ready");
    });

    it("blocks recovery replacement from a hydration that is not strictly later than the acknowledgment attempt, then recovers on a later attempt", async () => {
      const { service, evidencePersistence } = createService();
      evidencePersistence.loadResult = { status: "never-created" };
      await service.hydrate();

      const staleLoad = deferred<EvidencePersistenceLoadResult>();
      const save = deferred<EvidencePersistenceSaveResult>();
      evidencePersistence.saveOperation = () => save.promise;
      const firstAdmission = service.admit(acceptDecision1);
      await Promise.resolve();
      expect(service.getSnapshot().admission.status).toBe("saving");

      // A read-only hydration (attempt 2) starts before acknowledgment.
      evidencePersistence.loadOperation = () => staleLoad.promise;
      const staleHydration = service.hydrate();
      // recover() while saving returns the in-flight operation promise
      // rather than starting a competing recovery hydration.
      const recoveryDuringSave = service.recover();

      save.resolve({ status: "acknowledged" });
      expect((await firstAdmission).status).toBe("acknowledged");
      expect(service.getSnapshot().admission.status).toBe(
        "acknowledged-needs-startup-refresh",
      );

      staleLoad.resolve({
        status: "decoded",
        dataset: createEmptyEvidenceDataset(),
      });
      await staleHydration;
      await recoveryDuringSave;
      // The stale attempt-2 READY did not replace the coordinator.
      expect(service.getSnapshot().admission.status).toBe(
        "acknowledged-needs-startup-refresh",
      );
      expect(service.getSnapshot().startup).toMatchObject({
        status: "ready",
        attempt: 2,
      });

      // Recovery now hydrates attempt 3 (strictly later) with durable S1.
      evidencePersistence.loadOperation = null;
      evidencePersistence.loadResult = {
        status: "decoded",
        dataset: (evidencePersistence.saveCalls[0]?.dataset as never),
      };
      const recovery = await service.recover();
      expect(recovery.status).toBe("ok");
      const admission = service.getSnapshot().admission;
      expect(admission.status).toBe("ready");
      if (admission.status === "ready") {
        expect(admission.startupSnapshot.attempt).toBe(3);
        expect(admission.evidenceDataset.decisions.map((d) => d.id)).toEqual([
          "decision-1",
        ]);
      }
      evidencePersistence.saveOperation = null;
      const second = await service.admit(rejectDecision2);
      expect(second.status).toBe("acknowledged");
    });

    it("allows recovery once the in-flight save settles as uncertain", async () => {
      const { service, evidencePersistence } = createService();
      await service.hydrate();
      const save = deferred<EvidencePersistenceSaveResult>();
      evidencePersistence.saveOperation = () => save.promise;
      const admission = service.admit(acceptDecision1);
      await Promise.resolve();
      expect((await service.recover()).status).toBe("blocked");

      save.resolve({ status: "uncertain-outcome", error: "commit unknown" });
      expect((await admission).status).toBe("uncertain-outcome");
      expect(service.getSnapshot().admission.status).toBe("recovery-required");

      evidencePersistence.saveOperation = null;
      const recovery = await service.recover();
      expect(recovery.status).toBe("ok");
      expect(service.getSnapshot().admission.status).toBe("ready");
    });
  });

  describe("bounded AUD-003 regressions", () => {
    const acceptDecision1 = {
      decisionId: "decision-1",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "ACCEPTED" as const,
      evidenceId: "evidence-1",
    };

    it("preserves the exact pending S1 across read-only hydrate(), blocks recover(), then retries the identical proposal", async () => {
      const { service, evidencePersistence } = createService();
      evidencePersistence.saveResults.push(
        { status: "known-non-commit", kind: "write-failure", error: "nc" },
        { status: "acknowledged" },
      );
      await service.hydrate();
      expect((await service.admit(acceptDecision1)).status).toBe(
        "known-non-commit",
      );
      const pendingBefore = service.getSnapshot().admission;
      expect(pendingBefore.status).toBe("pending-known-noncommit");

      expect((await service.hydrate()).status).toBe("ok");
      const pendingAfter = service.getSnapshot().admission;
      expect(pendingAfter.status).toBe("pending-known-noncommit");
      if (
        pendingBefore.status === "pending-known-noncommit" &&
        pendingAfter.status === "pending-known-noncommit"
      ) {
        expect(pendingAfter.pendingDataset).toBe(pendingBefore.pendingDataset);
      }
      expect((await service.recover()).status).toBe("blocked");
      expect(service.getSnapshot().admission.status).toBe(
        "pending-known-noncommit",
      );

      const retry = await service.retryPending();
      expect(retry.status).toBe("acknowledged");
      expect(evidencePersistence.saveCalls).toHaveLength(2);
      expect(evidencePersistence.saveCalls[1]?.dataset).toBe(
        evidencePersistence.saveCalls[0]?.dataset,
      );
    });

    it("blocks exact retry while recovery-required and recovers to the loaded dataset rather than the uncertain proposal", async () => {
      const { service, evidencePersistence } = createService();
      evidencePersistence.saveResults.push({
        status: "uncertain-outcome",
        error: "commit unknown",
      });
      await service.hydrate();
      expect((await service.admit(acceptDecision1)).status).toBe(
        "uncertain-outcome",
      );
      expect(await service.retryPending()).toMatchObject({
        status: "blocked",
        reason: "recovery-required",
      });
      expect((await service.hydrate()).status).toBe("ok");
      expect(service.getSnapshot().admission.status).toBe("recovery-required");

      const loaded = createEmptyEvidenceDataset();
      evidencePersistence.loadResult = { status: "decoded", dataset: loaded };
      expect((await service.recover()).status).toBe("ok");
      const admission = service.getSnapshot().admission;
      expect(admission.status).toBe("ready");
      if (admission.status === "ready") {
        expect(admission.evidenceDataset.decisions).toEqual([]);
        expect(admission.evidenceDataset.evidence).toEqual([]);
      }
    });

    it("keeps the service non-ready without empty substitution when the recovery load fails", async () => {
      const { service, evidencePersistence } = createService();
      evidencePersistence.saveResults.push({
        status: "uncertain-outcome",
        error: "commit unknown",
      });
      await service.hydrate();
      expect((await service.admit(acceptDecision1)).status).toBe(
        "uncertain-outcome",
      );

      evidencePersistence.loadResult = {
        status: "read-failure",
        error: "storage offline",
      };
      const recovery = await service.recover();
      expect(recovery.status).toBe("blocked");
      expect(service.getSnapshot().startup).toMatchObject({
        status: "failed",
        stage: "evidence",
      });
      expect(service.getSnapshot().admission.status).toBe("not-ready");
      expect(await service.admit(acceptDecision1)).toMatchObject({
        status: "blocked",
        reason: "not-ready",
      });
    });

    it("surfaces a save-path previously-acknowledged-but-missing report as distinct and mutation-blocked", async () => {
      const { service, evidencePersistence } = createService();
      evidencePersistence.saveResults.push({
        status: "known-non-commit",
        kind: "previously-acknowledged-but-missing",
        error: "snapshot missing after acknowledgment",
      });
      await service.hydrate();
      expect(await service.admit(acceptDecision1)).toMatchObject({
        status: "blocked",
        reason: "previously-acknowledged-but-missing",
      });
      expect(service.getSnapshot().admission.status).toBe(
        "previously-acknowledged-but-missing",
      );
      expect(await service.retryPending()).toMatchObject({
        status: "blocked",
        reason: "previously-acknowledged-but-missing",
      });
      expect(await service.admit(acceptDecision1)).toMatchObject({
        status: "blocked",
        reason: "previously-acknowledged-but-missing",
      });
    });
  });

  describe("R-D recovery attempt freshness witness (V05E-UNIT5-REAUD-001 / AUD-002)", () => {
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
    const acceptDecision3 = {
      decisionId: "decision-3",
      observationId: "observation-1",
      actorAttribution: "researcher",
      outcome: "ACCEPTED" as const,
    };
    const WITNESS_REASON = /acknowledged while recovery was loading/;
    const WRITE_BEGAN_REASON = /persistence write began while recovery was loading/;
    const SAVE_IN_FLIGHT_REASON = /save is in flight/;
    const PENDING_REASON = /Retry the exact pending Evidence proposal/;

    type Service = ReturnType<typeof createService>["service"];
    type Judgment = Parameters<Service["admit"]>[0];

    function ids(dataset: { decisions: ReadonlyArray<{ id: string }> }) {
      return dataset.decisions.map((decision) => decision.id);
    }

    /**
     * Arms a synchronous subscriber that admits `judgment` exactly once, at
     * the moment the recovery hydration's READY snapshot for `attempt` is
     * published. This is the only window in which Unit #4 can accept a
     * mutation while a recovery attempt is in flight.
     */
    function admitOnRecoveryReady(
      service: Service,
      attempt: number,
      judgment: Judgment,
    ): { readonly result: () => Promise<Awaited<ReturnType<Service["admit"]>>> | null } {
      let admission: Promise<Awaited<ReturnType<Service["admit"]>>> | null = null;
      const unsubscribe = service.subscribe(() => {
        const snapshot = service.getSnapshot();
        if (
          admission === null &&
          snapshot.operation === "recovering" &&
          snapshot.startup.status === "ready" &&
          snapshot.startup.attempt === attempt
        ) {
          admission = service.admit(judgment);
          unsubscribe();
        }
      });
      return { result: () => admission };
    }

    async function readyService() {
      const { service, evidencePersistence } = createService();
      evidencePersistence.loadResult = { status: "never-created" };
      await service.hydrate();
      expect(service.getSnapshot().admission.status).toBe("ready");
      return { service, evidencePersistence };
    }

    it("fails closed when S1 is acknowledged and returns to READY during the recovery attempt, keeps S1 authoritative, and derives S2 from S1", async () => {
      const { service, evidencePersistence } = await readyService();
      const armed = admitOnRecoveryReady(service, 2, acceptDecision1);

      const recovery = await service.recover();
      const admission = armed.result();
      expect(admission).not.toBeNull();
      expect(recovery.status).toBe("blocked");
      if (recovery.status === "blocked") {
        expect(recovery.error).toMatch(WITNESS_REASON);
      }
      expect(service.getSnapshot().operation).toBe("idle");

      const first = await admission!;
      expect(first.status).toBe("acknowledged");
      const afterRecovery = service.getSnapshot().admission;
      expect(afterRecovery.status).toBe("ready");
      if (afterRecovery.status === "ready" && first.status === "acknowledged") {
        // The coordinator was not replaced: the published READY is the exact
        // acknowledged S1 object, synchronized to the attempt-2 startup.
        expect(afterRecovery.evidenceDataset).toBe(first.evidenceDataset);
        expect(ids(afterRecovery.evidenceDataset)).toEqual(["decision-1"]);
        expect(afterRecovery.startupSnapshot.attempt).toBe(2);
      }
      expect(evidencePersistence.saveCalls).toHaveLength(1);

      const second = await service.admit(rejectDecision2);
      expect(second.status).toBe("acknowledged");
      const proposed = evidencePersistence.saveCalls[1]?.dataset as {
        decisions: Array<{ id: string; supersedesDecisionId?: string }>;
        evidence: Array<{ id: string }>;
      };
      expect(ids(proposed)).toEqual(["decision-1", "decision-2"]);
      expect(proposed.decisions[1]?.supersedesDecisionId).toBe("decision-1");
      expect(proposed.evidence.map((artifact) => artifact.id)).toEqual([
        "evidence-1",
      ]);
      if (first.status === "acknowledged") {
        expect(proposed.decisions[0]).toEqual(first.evidenceDataset.decisions[0]);
      }
    });

    const schedules: Array<
      [string, (() => Promise<EvidencePersistenceSaveResult>) | null]
    > = [
      ["by direct async return (fastest path)", null],
      ["as an adopted already-resolved promise", async () => ({ status: "acknowledged" })],
      [
        "after one microtask",
        async () => {
          await Promise.resolve();
          return { status: "acknowledged" };
        },
      ],
      [
        "after three microtasks",
        async () => {
          await Promise.resolve();
          await Promise.resolve();
          await Promise.resolve();
          return { status: "acknowledged" };
        },
      ],
      [
        "after a macrotask",
        () =>
          new Promise<EvidencePersistenceSaveResult>((resolve) =>
            setTimeout(() => resolve({ status: "acknowledged" }), 0),
          ),
      ],
    ];

    it.each(schedules)(
      "never replaces the coordinator from a recovery load that raced an acknowledgment settling %s",
      async (_label, saveOperation) => {
        const { service, evidencePersistence } = await readyService();
        evidencePersistence.saveOperation = saveOperation;
        const armed = admitOnRecoveryReady(service, 2, acceptDecision1);

        const recovery = await service.recover();
        expect(armed.result()).not.toBeNull();
        expect(recovery.status).toBe("blocked");
        if (recovery.status === "blocked") {
          expect(
            WITNESS_REASON.test(recovery.error) ||
              SAVE_IN_FLIGHT_REASON.test(recovery.error),
          ).toBe(true);
        }

        const first = await armed.result()!;
        expect(first.status).toBe("acknowledged");
        const admission = service.getSnapshot().admission;
        expect(admission.status).toBe("ready");
        if (admission.status === "ready") {
          expect(ids(admission.evidenceDataset)).toEqual(["decision-1"]);
          expect(admission.startupSnapshot.attempt).toBe(2);
        }

        evidencePersistence.saveOperation = null;
        const second = await service.admit(rejectDecision2);
        expect(second.status).toBe("acknowledged");
        expect(
          ids(evidencePersistence.saveCalls[1]?.dataset as { decisions: Array<{ id: string }> }),
        ).toEqual(["decision-1", "decision-2"]);
      },
    );

    it("advances monotonically across acknowledgments and coordinator replacement, invalidating every recovery that began before an acknowledgment", async () => {
      const { service, evidencePersistence } = await readyService();
      const latestDurable = () =>
        evidencePersistence.saveCalls.at(-1)?.dataset as never;

      // Attempt 1 races the first acknowledgment.
      const firstArmed = admitOnRecoveryReady(service, 2, acceptDecision1);
      const firstRecovery = await service.recover();
      expect(firstRecovery.status).toBe("blocked");
      if (firstRecovery.status === "blocked") {
        expect(firstRecovery.error).toMatch(WITNESS_REASON);
      }
      expect((await firstArmed.result()!).status).toBe("acknowledged");

      // A second ordinary acknowledgment advances the witness again.
      expect((await service.admit(rejectDecision2)).status).toBe("acknowledged");

      // A clean recovery (attempt 3) succeeds from the durable dataset and
      // replaces the coordinator.
      evidencePersistence.loadResult = { status: "decoded", dataset: latestDurable() };
      const cleanRecovery = await service.recover();
      expect(cleanRecovery.status).toBe("ok");
      const replaced = service.getSnapshot().admission;
      expect(replaced.status).toBe("ready");
      if (replaced.status === "ready") {
        expect(replaced.startupSnapshot.attempt).toBe(3);
        expect(ids(replaced.evidenceDataset)).toEqual(["decision-1", "decision-2"]);
      }

      // The witness did not reset with the new coordinator: an
      // acknowledgment on the replaced coordinator still invalidates a
      // recovery attempt (attempt 4) that began before it.
      const thirdArmed = admitOnRecoveryReady(service, 4, acceptDecision3);
      const racedRecovery = await service.recover();
      expect(racedRecovery.status).toBe("blocked");
      if (racedRecovery.status === "blocked") {
        expect(racedRecovery.error).toMatch(WITNESS_REASON);
      }
      const third = await thirdArmed.result()!;
      expect(third.status).toBe("acknowledged");
      const afterThird = service.getSnapshot().admission;
      expect(afterThird.status).toBe("ready");
      if (afterThird.status === "ready") {
        expect(ids(afterThird.evidenceDataset)).toEqual([
          "decision-1",
          "decision-2",
          "decision-3",
        ]);
        expect(afterThird.evidenceDataset.decisions[2]?.supersedesDecisionId).toBe(
          "decision-2",
        );
      }

      // Safe recovery after the latest acknowledgment still succeeds.
      evidencePersistence.loadResult = { status: "decoded", dataset: latestDurable() };
      expect((await service.recover()).status).toBe("ok");
      const finalAdmission = service.getSnapshot().admission;
      expect(finalAdmission.status).toBe("ready");
      if (finalAdmission.status === "ready") {
        expect(finalAdmission.startupSnapshot.attempt).toBe(5);
        expect(ids(finalAdmission.evidenceDataset)).toEqual([
          "decision-1",
          "decision-2",
          "decision-3",
        ]);
      }
    });

    it("does not treat a fast known-non-commit as acknowledgment: recovery is blocked by the pending-proposal rule and exact retry remains first", async () => {
      const { service, evidencePersistence } = await readyService();
      evidencePersistence.saveResults.push({
        status: "known-non-commit",
        kind: "write-failure",
        error: "nc",
      });
      const armed = admitOnRecoveryReady(service, 2, acceptDecision1);
      const recovery = await service.recover();
      expect(recovery.status).toBe("blocked");
      if (recovery.status === "blocked") {
        expect(recovery.error).toMatch(PENDING_REASON);
        expect(recovery.error).not.toMatch(WITNESS_REASON);
      }
      expect((await armed.result()!).status).toBe("known-non-commit");
      const pending = service.getSnapshot().admission;
      expect(pending.status).toBe("pending-known-noncommit");
      expect(await service.admit(rejectDecision2)).toMatchObject({
        status: "blocked",
        reason: "pending-proposal",
      });
      expect((await service.recover()).status).toBe("blocked");

      const retry = await service.retryPending();
      expect(retry.status).toBe("acknowledged");
      expect(evidencePersistence.saveCalls[1]?.dataset).toBe(
        evidencePersistence.saveCalls[0]?.dataset,
      );
      if (pending.status === "pending-known-noncommit") {
        expect(evidencePersistence.saveCalls[1]?.dataset).toBe(pending.pendingDataset);
      }
      evidencePersistence.loadResult = {
        status: "decoded",
        dataset: evidencePersistence.saveCalls[1]?.dataset as never,
      };
      expect((await service.recover()).status).toBe("ok");
      const admission = service.getSnapshot().admission;
      expect(admission.status).toBe("ready");
      if (admission.status === "ready") {
        expect(ids(admission.evidenceDataset)).toEqual(["decision-1"]);
      }
    });

    it("does not treat a fast uncertain outcome as acknowledgment, yet refuses to prove the raced load fresh; a later recovery succeeds", async () => {
      const { service, evidencePersistence } = await readyService();
      evidencePersistence.saveResults.push({
        status: "uncertain-outcome",
        error: "commit unknown",
      });
      const armed = admitOnRecoveryReady(service, 2, acceptDecision1);
      const recovery = await service.recover();
      expect(recovery.status).toBe("blocked");
      if (recovery.status === "blocked") {
        expect(recovery.error).toMatch(WRITE_BEGAN_REASON);
        expect(recovery.error).not.toMatch(WITNESS_REASON);
      }
      expect((await armed.result()!).status).toBe("uncertain-outcome");
      expect(service.getSnapshot().admission.status).toBe("recovery-required");
      expect(await service.admit(rejectDecision2)).toMatchObject({
        status: "blocked",
        reason: "recovery-required",
      });
      expect(await service.retryPending()).toMatchObject({
        status: "blocked",
        reason: "recovery-required",
      });

      const loaded = createEmptyEvidenceDataset();
      evidencePersistence.loadResult = { status: "decoded", dataset: loaded };
      expect((await service.recover()).status).toBe("ok");
      const admission = service.getSnapshot().admission;
      expect(admission.status).toBe("ready");
      if (admission.status === "ready") {
        expect(admission.evidenceDataset.decisions).toEqual([]);
        expect(admission.startupSnapshot.attempt).toBe(3);
      }
    });

    it("does not advance the witness for rejected or blocked mutation attempts during the recovery attempt", async () => {
      const { service, evidencePersistence } = await readyService();
      const invalidJudgment = { ...acceptDecision1, observationId: "missing" };
      let rejected: Promise<unknown> | null = null;
      let blockedDuringLoading: Promise<unknown> | null = null;
      const unsubscribe = service.subscribe(() => {
        const snapshot = service.getSnapshot();
        if (snapshot.operation !== "recovering") return;
        if (blockedDuringLoading === null && snapshot.startup.status === "loading") {
          blockedDuringLoading = service.admit(acceptDecision1);
        }
        if (
          rejected === null &&
          snapshot.startup.status === "ready" &&
          snapshot.startup.attempt === 2
        ) {
          rejected = service.admit(invalidJudgment);
          unsubscribe();
        }
      });
      const recovery = await service.recover();
      expect(await blockedDuringLoading!).toMatchObject({
        status: "blocked",
        reason: "not-ready",
      });
      expect(await rejected!).toMatchObject({
        status: "rejected",
        reason: "proposal-invalid",
      });
      expect(evidencePersistence.saveCalls).toHaveLength(0);
      expect(recovery.status).toBe("ok");
      const admission = service.getSnapshot().admission;
      expect(admission.status).toBe("ready");
      if (admission.status === "ready") {
        expect(admission.startupSnapshot.attempt).toBe(2);
      }
    });

    it("AUD-002: R-C post-hydration guard reaches an actually unsafe state when a slow save begins during the recovery attempt", async () => {
      const { service, evidencePersistence } = await readyService();
      const save = deferred<EvidencePersistenceSaveResult>();
      evidencePersistence.saveOperation = () => save.promise;
      const armed = admitOnRecoveryReady(service, 2, acceptDecision1);

      const recovery = await service.recover();
      expect(armed.result()).not.toBeNull();
      expect(recovery.status).toBe("blocked");
      if (recovery.status === "blocked") {
        expect(recovery.error).toMatch(SAVE_IN_FLIGHT_REASON);
      }
      expect(service.getSnapshot().admission.status).toBe("saving");
      expect(service.getSnapshot().operation).toBe("idle");

      save.resolve({ status: "acknowledged" });
      expect((await armed.result()!).status).toBe("acknowledged");
      const admission = service.getSnapshot().admission;
      expect(admission.status).toBe("ready");
      if (admission.status === "ready") {
        expect(ids(admission.evidenceDataset)).toEqual(["decision-1"]);
        expect(admission.startupSnapshot.attempt).toBe(2);
      }

      evidencePersistence.saveOperation = null;
      evidencePersistence.loadResult = {
        status: "decoded",
        dataset: evidencePersistence.saveCalls[0]?.dataset as never,
      };
      expect((await service.recover()).status).toBe("ok");
      const recovered = service.getSnapshot().admission;
      expect(recovered.status).toBe("ready");
      if (recovered.status === "ready") {
        expect(recovered.startupSnapshot.attempt).toBe(3);
        expect(ids(recovered.evidenceDataset)).toEqual(["decision-1"]);
      }
    });

    it("AUD-002: R-C pre-hydration guard rejects programmatic recover() during saving without any hydration", async () => {
      const { service, evidencePersistence } = await readyService();
      const save = deferred<EvidencePersistenceSaveResult>();
      evidencePersistence.saveOperation = () => save.promise;
      const admission = service.admit(acceptDecision1);
      await Promise.resolve();
      const savingSnapshot = service.getSnapshot().admission;
      expect(savingSnapshot.status).toBe("saving");

      let loadCalls = 0;
      evidencePersistence.loadOperation = async () => {
        loadCalls += 1;
        return { status: "never-created" };
      };
      const recovery = await service.recover();
      expect(recovery.status).toBe("blocked");
      if (recovery.status === "blocked") {
        expect(recovery.error).toMatch(SAVE_IN_FLIGHT_REASON);
      }
      expect(loadCalls).toBe(0);
      expect(service.getSnapshot().admission).toBe(savingSnapshot);
      expect(service.getSnapshot().startup).toMatchObject({
        status: "ready",
        attempt: 1,
      });

      save.resolve({ status: "acknowledged" });
      expect((await admission).status).toBe("acknowledged");
    });
  });
});
