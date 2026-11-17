import { createHash } from "node:crypto";
import { IDBDatabase as FakeDatabase, IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import type {
  Assessment,
  Evaluation,
  ResearchState,
} from "../../src/core/research/index.js";
import {
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
} from "../../src/application/research/evaluationAssessmentPersistence.js";
import type { EvaluationAssessmentDataset } from "../../src/application/research/evaluationAssessmentPersistence.js";
import { IndexedDbEvaluationAssessmentPersistence } from "../../src/platform/browser/IndexedDbEvaluationAssessmentPersistence.js";
import { IndexedDbResearchPersistence } from "../../src/platform/browser/IndexedDbResearchPersistence.js";
import {
  exportAndPublishResearchSnapshot,
  exportResearchSnapshot,
  RESEARCH_SNAPSHOT_FILES,
  RESEARCH_SNAPSHOT_SOURCES,
} from "../../src/dev/researchSnapshotExport.js";

const state: ResearchState = {
  runs: [{ id: "run-2" }, { id: "run-1" }],
  observations: [
    { id: "observation-2", researchRunId: "run-2", content: "Second", anchors: [] },
    { id: "observation-1", researchRunId: "run-1", content: "First", anchors: [] },
  ],
};

function evaluation(id: string, researchRunId: string): Evaluation {
  return {
    id,
    researchRunId,
    purpose: { statement: `Purpose ${id}.` },
    targetSet: { targets: [] },
    scope: { statement: `Scope ${id}.` },
    inputSet: { inputs: [] },
    plan: null,
    planAmendments: [],
    executionRecord: null,
    executionHistory: { operations: [], results: [], ambiguities: [], stops: [] },
    completion: { status: "incomplete" },
    outcomePackage: null,
  };
}

function assessment(id: string, researchRunId: string): Assessment {
  return {
    id,
    researchRunId,
    subject: { references: [{ kind: "observation", id: `subject-${id}` }] },
    evaluationBasis: { evaluations: [{ evaluationId: `basis-${id}` }] },
    epistemicStatement: { statement: `Statement ${id}.` },
    boundarySet: { kind: "boundary-set", items: [] },
    materialUnresolvedSet: { kind: "material-unresolved-set", items: [] },
  };
}

function dataset(version = 2): unknown {
  return {
    format: EVALUATION_ASSESSMENT_FORMAT,
    version,
    evaluations: [evaluation("evaluation-2", "run-2"), evaluation("evaluation-1", "run-1")],
    assessments: [assessment("assessment-2", "run-2"), assessment("assessment-1", "run-1")],
  };
}

async function openFixtureDatabase(
  factory: IDBFactory,
  databaseName: string,
  storeName: string,
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(databaseName, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(storeName);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function seed(
  factory: IDBFactory,
  databaseName: string,
  storeName: string,
  value: unknown,
): Promise<void> {
  const database = await openFixtureDatabase(factory, databaseName, storeName);
  try {
    const transaction = database.transaction(storeName, "readwrite");
    const done = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.onerror = () => reject(transaction.error);
    });
    transaction.objectStore(storeName).put(value, "active-dataset");
    await done;
  } finally {
    database.close();
  }
}

async function seedValidSources(factory: IDBFactory): Promise<void> {
  await seed(
    factory,
    RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.databaseName,
    RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.storeName,
    JSON.stringify(dataset()),
  );
  await seed(
    factory,
    RESEARCH_SNAPSHOT_SOURCES.researchState.databaseName,
    RESEARCH_SNAPSHOT_SOURCES.researchState.storeName,
    JSON.stringify({ format: "BibleResearchResearch", version: 1, state }),
  );
}

function readers(factory: IDBFactory) {
  return {
    evaluationAssessment: new IndexedDbEvaluationAssessmentPersistence(factory),
    research: new IndexedDbResearchPersistence(factory),
  };
}

const sha256 = async (bytes: Uint8Array) =>
  createHash("sha256").update(bytes).digest("hex");

describe("development research snapshot export", () => {
  it("exports the complete version-2 dataset and only validated Research state in source order", async () => {
    const factory = new IDBFactory();
    await seedValidSources(factory);
    const databasesBefore = await factory.databases();
    const databaseNamesBefore = databasesBefore.map((database) => database.name).sort();
    const openSpy = vi.spyOn(factory, "open");
    const transactionSpy = vi.spyOn(FakeDatabase.prototype, "transaction");
    const createStoreSpy = vi.spyOn(FakeDatabase.prototype, "createObjectStore");
    const publish = vi.fn(async () => {});

    const result = await exportAndPublishResearchSnapshot(
      readers(factory),
      publish,
      sha256,
    );

    expect(result.status).toBe("ready");
    if (result.status !== "ready") throw new Error("Expected a complete export.");
    expect(result.evaluationCount).toBe(2);
    expect(result.assessmentCount).toBe(2);
    expect(result.researchRunCount).toBe(2);
    expect(result.observationCount).toBe(2);
    expect(publish).toHaveBeenCalledTimes(1);
    expect(transactionSpy.mock.calls.map((call) => call[1])).toEqual([
      "readonly", "readonly", "readonly", "readonly",
    ]);
    expect(openSpy.mock.calls.map((call) => call[1])).toEqual([
      undefined, undefined, undefined, undefined,
    ]);
    expect(createStoreSpy).not.toHaveBeenCalled();
    expect((await factory.databases()).map((database) => ({
      name: database.name,
      version: database.version,
    })).sort((left, right) => String(left.name).localeCompare(String(right.name))))
      .toEqual(databasesBefore.map((database) => ({
        name: database.name,
        version: database.version,
      })).sort((left, right) => String(left.name).localeCompare(String(right.name))));
    expect((await factory.databases()).map((database) => database.name).sort())
      .toEqual(databaseNamesBefore);
    expect(transactionSpy).toHaveBeenCalledTimes(4);
    openSpy.mockRestore();
    transactionSpy.mockRestore();
    createStoreSpy.mockRestore();

    const savedDataset = JSON.parse(
      new TextDecoder().decode(result.files[RESEARCH_SNAPSHOT_FILES.evaluationAssessment]),
    ) as { format: string; version: number; evaluations: Evaluation[]; assessments: Assessment[] };
    expect(savedDataset).toEqual(dataset());
    expect(savedDataset.format).toBe("BibleResearchEvaluationAssessment");
    expect(savedDataset.version).toBe(2);
    expect(savedDataset.evaluations.map((record) => record.id))
      .toEqual(["evaluation-2", "evaluation-1"]);
    expect(savedDataset.assessments.map((record) => record.id))
      .toEqual(["assessment-2", "assessment-1"]);

    const savedResearch = JSON.parse(
      new TextDecoder().decode(result.files[RESEARCH_SNAPSHOT_FILES.researchState]),
    ) as ResearchState;
    expect(Object.keys(savedResearch).sort()).toEqual(["observations", "runs"]);
    expect(savedResearch).toEqual(state);
    expect(savedResearch.runs.map((run) => run.id)).toEqual(["run-2", "run-1"]);
    expect(savedResearch.observations.map((record) => record.id))
      .toEqual(["observation-2", "observation-1"]);

    const proof = JSON.parse(
      new TextDecoder().decode(result.files[RESEARCH_SNAPSHOT_FILES.proof]),
    ) as Record<string, unknown>;
    expect(proof).toMatchObject({
      format: "BRMResearchSnapshotProof",
      version: 1,
      transactions: {
        evaluationAssessmentMode: "readonly",
        researchMode: "readonly",
      },
      writesPerformed: false,
      databaseUpgradePerformed: false,
      objectStoreCreated: false,
      result: "RESEARCH_SNAPSHOT_EXPORT_READY",
    });
    expect(JSON.stringify(proof)).not.toMatch(/timestamp|username|machine|absolutePath|profilePath/i);
    expect(result.evaluationAssessmentSha256).toBe(
      await sha256(result.files[RESEARCH_SNAPSHOT_FILES.evaluationAssessment]!),
    );
    expect(result.researchStateSha256).toBe(
      await sha256(result.files[RESEARCH_SNAPSHOT_FILES.researchState]!),
    );
  });

  it("does not create missing databases and blocks export when either source is empty", async () => {
    const factory = new IDBFactory();
    await seed(
      factory,
      RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.databaseName,
      RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.storeName,
      JSON.stringify(dataset()),
    );
    const before = await factory.databases();
    const publish = vi.fn(async () => {});

    const result = await exportAndPublishResearchSnapshot(readers(factory), publish, sha256);

    expect(result).toEqual({
      status: "source-empty",
      emptyStores: ["research"],
    });
    expect(publish).not.toHaveBeenCalled();
    expect((await factory.databases()).map((database) => database.name))
      .toEqual(before.map((database) => database.name));

    const emptyRecordFactory = new IDBFactory();
    await openFixtureDatabase(
      emptyRecordFactory,
      RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.databaseName,
      RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.storeName,
    ).then((database) => database.close());
    await seed(
      emptyRecordFactory,
      RESEARCH_SNAPSHOT_SOURCES.researchState.databaseName,
      RESEARCH_SNAPSHOT_SOURCES.researchState.storeName,
      JSON.stringify({ format: "BibleResearchResearch", version: 1, state }),
    );
    const emptyRecordResult = await exportAndPublishResearchSnapshot(
      readers(emptyRecordFactory),
      publish,
      sha256,
    );
    expect(emptyRecordResult).toEqual({
      status: "source-empty",
      emptyStores: ["evaluation-assessment"],
    });
    expect(publish).not.toHaveBeenCalled();
  });

  it("blocks malformed and unsupported sources without publishing", async () => {
    for (const [rawValue, expectedOutcome] of [
      ["not json", "malformed-or-invalid"],
      [JSON.stringify(dataset(3)), "unsupported-format"],
    ] as const) {
      const factory = new IDBFactory();
      await seed(
        factory,
        RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.databaseName,
        RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.storeName,
        rawValue,
      );
      await seed(
        factory,
        RESEARCH_SNAPSHOT_SOURCES.researchState.databaseName,
        RESEARCH_SNAPSHOT_SOURCES.researchState.storeName,
        JSON.stringify({ format: "BibleResearchResearch", version: 1, state }),
      );
      const publish = vi.fn(async () => {});

      const result = await exportAndPublishResearchSnapshot(readers(factory), publish, sha256);

      expect(result).toMatchObject({
        status: "failed",
        source: "evaluation-assessment",
        outcome: expectedOutcome,
      });
      expect(publish).not.toHaveBeenCalled();
    }
  });

  it("preserves malformed and unsupported Research envelope outcomes", async () => {
    for (const [envelope, expectedOutcome] of [
      ["not json", "malformed-or-invalid"],
      [JSON.stringify({ format: "BibleResearchResearch", version: 2, state }), "unsupported-format"],
    ] as const) {
      const factory = new IDBFactory();
      await seed(
        factory,
        RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.databaseName,
        RESEARCH_SNAPSHOT_SOURCES.evaluationAssessment.storeName,
        JSON.stringify(dataset()),
      );
      await seed(
        factory,
        RESEARCH_SNAPSHOT_SOURCES.researchState.databaseName,
        RESEARCH_SNAPSHOT_SOURCES.researchState.storeName,
        envelope,
      );
      const publish = vi.fn(async () => {});

      const result = await exportAndPublishResearchSnapshot(readers(factory), publish, sha256);

      expect(result).toMatchObject({
        status: "failed",
        source: "research",
        outcome: expectedOutcome,
      });
      expect(publish).not.toHaveBeenCalled();
    }
  });

  it("preserves source failure outcomes and never publishes partial files", async () => {
    const publish = vi.fn(async () => {});
    const reader = {
      evaluationAssessment: {
        loadExistingOnly: vi.fn(async () => ({
          status: "decoded" as const,
          dataset: dataset() as never,
        })),
        save: vi.fn(),
      },
      research: {
        loadExistingOnly: vi.fn(async () => ({
          status: "storage-unavailable" as const,
          error: "Research database unavailable.",
        })),
        save: vi.fn(),
      },
    };

    const result = await exportAndPublishResearchSnapshot(reader, publish, sha256);

    expect(result).toMatchObject({
      status: "failed",
      source: "research",
      outcome: "storage-unavailable",
      error: "Research database unavailable.",
    });
    expect(reader.evaluationAssessment.loadExistingOnly).toHaveBeenCalledTimes(1);
    expect(reader.research.loadExistingOnly).toHaveBeenCalledTimes(1);
    expect(reader.evaluationAssessment.save).not.toHaveBeenCalled();
    expect(reader.research.save).not.toHaveBeenCalled();
    expect(publish).not.toHaveBeenCalled();
  });

  it("compares all three files across two complete readonly generations", async () => {
    const factory = new IDBFactory();
    await seedValidSources(factory);
    const first = await exportResearchSnapshot(readers(factory), sha256);
    const second = await exportResearchSnapshot(readers(factory), sha256);

    expect(first.status).toBe("ready");
    expect(second.status).toBe("ready");
    if (first.status !== "ready" || second.status !== "ready") {
      throw new Error("Expected both deterministic exports to succeed.");
    }
    for (const name of Object.values(RESEARCH_SNAPSHOT_FILES)) {
      expect(second.files[name]).toEqual(first.files[name]);
    }
  });

  it("does not publish when the two source reads produce different generations", async () => {
    const validDataset = dataset() as EvaluationAssessmentDataset;
    let researchReads = 0;
    const publish = vi.fn(async () => {});
    const reader = {
      evaluationAssessment: {
        loadExistingOnly: async () => ({ status: "decoded" as const, dataset: validDataset }),
      },
      research: {
        loadExistingOnly: async () => {
          researchReads += 1;
          return {
            status: "loaded-non-empty" as const,
            state: researchReads === 1 ? state : { ...state, runs: [...state.runs].reverse() },
          };
        },
      },
    };

    const result = await exportAndPublishResearchSnapshot(reader, publish, sha256);

    expect(result).toMatchObject({
      status: "failed",
      source: "repeat-read",
      outcome: "read-failure",
    });
    expect(publish).not.toHaveBeenCalled();
  });
});
