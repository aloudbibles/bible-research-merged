import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import type { EvidenceDataset } from "../../../src/core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../../src/core/research/ResearchTypes.js";
import {
  IndexedDbEvidencePersistence,
  type IndexedDbTransactionOutcome,
} from "../../../src/platform/browser/IndexedDbEvidencePersistence.js";

const DATABASE_NAME = "bible-research-evidence";
const DATABASE_VERSION = 1;
const STORE_NAME = "evidence";
const DATASET_KEY = "active-dataset";
const ACKNOWLEDGMENT_KEY = "acknowledged";
const FORMAT_NAME = "BibleResearchEvidence";
const ACKNOWLEDGMENT_FORMAT = "BibleResearchEvidenceAcknowledgment";

const researchState: ResearchState = {
  runs: [{ id: "run-1" }],
  observations: [
    {
      id: "observation-1",
      researchRunId: "run-1",
      content: "Researcher-authored observation.",
      anchors: [],
    },
  ],
};

const acceptedDataset: EvidenceDataset = {
  decisions: [
    {
      id: "decision-accepted",
      observationId: "observation-1",
      actorAttribution: "researcher-1",
      outcome: "ACCEPTED",
    },
  ],
  evidence: [
    {
      id: "evidence-1",
      observationId: "observation-1",
      establishingDecisionId: "decision-accepted",
    },
  ],
};

const deAdmittedDataset: EvidenceDataset = {
  decisions: [
    ...acceptedDataset.decisions,
    {
      id: "decision-rejected",
      observationId: "observation-1",
      actorAttribution: "researcher-2",
      outcome: "REJECTED",
      supersedesDecisionId: "decision-accepted",
    },
  ],
  evidence: acceptedDataset.evidence,
};

async function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function storeRaw(
  factory: IDBFactory,
  datasetValue: unknown,
  acknowledgmentValue: unknown = acknowledgment(),
): Promise<void> {
  const database = await openDatabase(factory);
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const completed = transactionCompletion(transaction);
    const store = transaction.objectStore(STORE_NAME);
    store.put(datasetValue, DATASET_KEY);
    store.put(acknowledgmentValue, ACKNOWLEDGMENT_KEY);
    await completed;
  } finally {
    database.close();
  }
}

async function readRaw(
  factory: IDBFactory,
): Promise<{ readonly dataset: unknown; readonly acknowledgment: unknown }> {
  const database = await openDatabase(factory);
  try {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const completed = transactionCompletion(transaction);
    const store = transaction.objectStore(STORE_NAME);
    const [dataset, marker] = await Promise.all([
      requestResult(store.get(DATASET_KEY)),
      requestResult(store.get(ACKNOWLEDGMENT_KEY)),
    ]);
    await completed;
    return { dataset, acknowledgment: marker };
  } finally {
    database.close();
  }
}

async function removeRawKey(factory: IDBFactory, key: string): Promise<void> {
  const database = await openDatabase(factory);
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const completed = transactionCompletion(transaction);
    transaction.objectStore(STORE_NAME).delete(key);
    await completed;
  } finally {
    database.close();
  }
}

function envelope(dataset: unknown, version: unknown = 1): string {
  return JSON.stringify({
    format: FORMAT_NAME,
    version,
    dataset,
  });
}

function acknowledgment(): string {
  return JSON.stringify({
    format: ACKNOWLEDGMENT_FORMAT,
    version: 1,
  });
}

function abortNextTransaction(
  factory: IDBFactory,
  mode: IDBTransactionMode,
  method: "get" | "put",
): IDBFactory {
  let shouldAbort = true;
  return {
    open(name: string, version?: number): IDBOpenDBRequest {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          if (property !== "result" || target.readyState !== "done") {
            return Reflect.get(target, property, target);
          }
          const database = target.result;
          return new Proxy(database, {
            get(databaseTarget, databaseProperty) {
              if (databaseProperty !== "transaction") {
                const member = Reflect.get(
                  databaseTarget,
                  databaseProperty,
                  databaseTarget,
                );
                return typeof member === "function"
                  ? member.bind(databaseTarget)
                  : member;
              }
              return (
                storeNames: string | string[],
                transactionMode?: IDBTransactionMode,
              ) => {
                const transaction = databaseTarget.transaction(
                  storeNames,
                  transactionMode,
                );
                if (transactionMode !== mode || !shouldAbort) {
                  return transaction;
                }
                return new Proxy(transaction, {
                  get(transactionTarget, propertyName) {
                    if (propertyName !== "objectStore") {
                      const member = Reflect.get(
                        transactionTarget,
                        propertyName,
                        transactionTarget,
                      );
                      return typeof member === "function"
                        ? member.bind(transactionTarget)
                        : member;
                    }
                    return (storeName: string) => {
                      const store =
                        transactionTarget.objectStore(storeName);
                      return new Proxy(store, {
                        get(storeTarget, storeProperty) {
                          if (storeProperty !== method) {
                            const member = Reflect.get(
                              storeTarget,
                              storeProperty,
                              storeTarget,
                            );
                            return typeof member === "function"
                              ? member.bind(storeTarget)
                              : member;
                          }
                          return (...args: unknown[]) => {
                            const result = Reflect.apply(
                              Reflect.get(storeTarget, method, storeTarget),
                              storeTarget,
                              args,
                            );
                            shouldAbort = false;
                            transactionTarget.abort();
                            return result;
                          };
                        },
                      });
                    };
                  },
                });
              };
            },
          });
        },
        set(target, property, value) {
          return Reflect.set(target, property, value, target);
        },
      });
    },
  } as IDBFactory;
}

function failTransaction(
  factory: IDBFactory,
  failedMode: IDBTransactionMode,
): IDBFactory {
  return {
    open(name: string, version?: number): IDBOpenDBRequest {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          if (property !== "result" || target.readyState !== "done") {
            return Reflect.get(target, property, target);
          }
          const database = target.result;
          return new Proxy(database, {
            get(databaseTarget, databaseProperty) {
              if (databaseProperty !== "transaction") {
                const member = Reflect.get(
                  databaseTarget,
                  databaseProperty,
                  databaseTarget,
                );
                return typeof member === "function"
                  ? member.bind(databaseTarget)
                  : member;
              }
              return (
                storeNames: string | string[],
                transactionMode?: IDBTransactionMode,
              ) => {
                if (transactionMode === failedMode) {
                  throw new DOMException(
                    "Transaction creation failed.",
                    "InvalidStateError",
                  );
                }
                return databaseTarget.transaction(
                  storeNames,
                  transactionMode,
                );
              };
            },
          });
        },
        set(target, property, value) {
          return Reflect.set(target, property, value, target);
        },
      });
    },
  } as IDBFactory;
}

function transactionCompletion(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(transaction.error ?? new Error("Transaction failed."));
    transaction.onabort = () =>
      reject(transaction.error ?? new Error("Transaction aborted."));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Request failed."));
  });
}

describe("IndexedDB Evidence persistence", () => {
  it("distinguishes never-created storage from previously acknowledged data that is missing", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbEvidencePersistence(factory);

    await expect(persistence.load()).resolves.toEqual({
      status: "never-created",
    });
    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });

    await removeRawKey(factory, DATASET_KEY);
    await expect(persistence.load()).resolves.toEqual({
      status: "previously-acknowledged-but-missing",
    });
    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toMatchObject({
      status: "known-non-commit",
      kind: "previously-acknowledged-but-missing",
    });
  });

  it("round-trips the complete dataset without changing semantic identities or retained records", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbEvidencePersistence(factory);

    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });
    await expect(
      persistence.save(deAdmittedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });

    const result = await new IndexedDbEvidencePersistence(factory).load();
    expect(result).toEqual({
      status: "decoded",
      dataset: deAdmittedDataset,
    });
    if (result.status === "decoded") {
      expect(result.dataset.decisions).toEqual(deAdmittedDataset.decisions);
      expect(result.dataset.evidence).toEqual(deAdmittedDataset.evidence);
      expect(result.dataset.evidence[0]?.establishingDecisionId).toBe(
        "decision-accepted",
      );
    }
  });

  it("persists a first ACCEPTED Decision and its Evidence in one acknowledged envelope", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbEvidencePersistence(factory);

    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });

    const raw = await readRaw(factory);
    expect(JSON.parse(raw.dataset as string)).toEqual({
      format: FORMAT_NAME,
      version: 1,
      dataset: acceptedDataset,
    });
    expect(JSON.parse(raw.acknowledgment as string)).toEqual({
      format: ACKNOWLEDGMENT_FORMAT,
      version: 1,
    });
  });

  it("durably persists a REJECTED Decision without creating Evidence", async () => {
    const factory = new IDBFactory();
    const rejectedDataset: EvidenceDataset = {
      decisions: [
        {
          id: "decision-rejected",
          observationId: "observation-1",
          actorAttribution: "researcher-1",
          outcome: "REJECTED",
        },
      ],
      evidence: [],
    };
    const persistence = new IndexedDbEvidencePersistence(factory);

    await expect(
      persistence.save(rejectedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });
    await expect(persistence.load()).resolves.toEqual({
      status: "decoded",
      dataset: rejectedDataset,
    });
  });

  it("rejects orphaned snapshots and malformed acknowledgment metadata", async () => {
    const snapshotOnlyFactory = new IDBFactory();
    await storeRaw(snapshotOnlyFactory, envelope(acceptedDataset));
    await removeRawKey(snapshotOnlyFactory, ACKNOWLEDGMENT_KEY);
    await expect(
      new IndexedDbEvidencePersistence(snapshotOnlyFactory).load(),
    ).resolves.toMatchObject({ status: "malformed" });

    const markerOnlyFactory = new IDBFactory();
    await storeRaw(markerOnlyFactory, undefined, acknowledgment());
    await removeRawKey(markerOnlyFactory, DATASET_KEY);
    await expect(
      new IndexedDbEvidencePersistence(markerOnlyFactory).load(),
    ).resolves.toEqual({
      status: "previously-acknowledged-but-missing",
    });

    const malformedMarkerFactory = new IDBFactory();
    await storeRaw(malformedMarkerFactory, envelope(acceptedDataset), "{");
    await expect(
      new IndexedDbEvidencePersistence(malformedMarkerFactory).load(),
    ).resolves.toMatchObject({ status: "malformed" });
  });

  it.each([
    ["invalid JSON", "{"],
    [
      "missing version",
      JSON.stringify({ format: FORMAT_NAME, dataset: acceptedDataset }),
    ],
    ["malformed version", envelope(acceptedDataset, "1")],
    ["unsupported version", envelope(acceptedDataset, 2)],
    [
      "unsupported format",
      JSON.stringify({
        format: "OtherEvidenceFormat",
        version: 1,
        dataset: acceptedDataset,
      }),
    ],
    [
      "malformed envelope",
      JSON.stringify({
        format: FORMAT_NAME,
        version: 1,
        dataset: acceptedDataset,
        extra: true,
      }),
    ],
    [
      "malformed Decision record",
      envelope({
        decisions: [{ id: "incomplete" }],
        evidence: [],
      }),
    ],
    [
      "malformed Evidence record",
      envelope({
        decisions: [],
        evidence: [{ id: "incomplete" }],
      }),
    ],
  ])("rejects %s without rewriting it or returning an empty dataset", async (
    label,
    value,
  ) => {
    const factory = new IDBFactory();
    await storeRaw(factory, value);

    const result = await new IndexedDbEvidencePersistence(factory).load();
    expect(result.status).toBe(
      label.startsWith("unsupported") ? "unsupported-format" : "malformed",
    );
    expect(await readRaw(factory)).toEqual({
      dataset: value,
      acknowledgment: acknowledgment(),
    });
  });

  it("does not accept an invalid admission snapshot or write either semantic record", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbEvidencePersistence(factory);
    const invalidSnapshots: readonly unknown[] = [
      {
        decisions: [
          {
            id: "decision-accepted",
            observationId: "observation-1",
            actorAttribution: "researcher-1",
            outcome: "ACCEPTED",
          },
        ],
        evidence: [],
      },
      {
        decisions: [],
        evidence: [
          {
            id: "evidence-1",
            observationId: "observation-1",
            establishingDecisionId: "decision-missing",
          },
        ],
      },
      {
        decisions: [
          {
            id: "decision-rejected",
            observationId: "observation-1",
            actorAttribution: "researcher-1",
            outcome: "REJECTED",
          },
        ],
        evidence: [
          {
            id: "evidence-1",
            observationId: "observation-1",
            establishingDecisionId: "decision-rejected",
          },
        ],
      },
    ];

    for (const invalidSnapshot of invalidSnapshots) {
      await expect(
        persistence.save(invalidSnapshot, researchState),
      ).resolves.toMatchObject({
        status: "known-non-commit",
        kind: "invalid-dataset",
      });
      expect(await readRaw(factory)).toEqual({
        dataset: undefined,
        acknowledgment: undefined,
      });
    }
    await expect(persistence.load()).resolves.toEqual({
      status: "never-created",
    });
  });

  it("rejects removal of previously acknowledged Decisions and Evidence", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbEvidencePersistence(factory);
    await persistence.save(deAdmittedDataset, researchState);

    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toMatchObject({
      status: "known-non-commit",
      kind: "invalid-dataset",
    });
    await expect(persistence.load()).resolves.toEqual({
      status: "decoded",
      dataset: deAdmittedDataset,
    });
  });

  it("retains a complete long Decision chain without pruning records", async () => {
    const factory = new IDBFactory();
    const decisions = [...acceptedDataset.decisions];
    for (let index = 1; index < 100; index += 1) {
      const previous = decisions[index - 1];
      if (!previous) throw new Error("Expected predecessor Decision.");
      decisions.push({
        id: `decision-${index}`,
        observationId: "observation-1",
        actorAttribution: "researcher-1",
        outcome: "REJECTED",
        supersedesDecisionId: previous.id,
      });
    }
    const fullDataset: EvidenceDataset = {
      decisions,
      evidence: acceptedDataset.evidence,
    };
    const persistence = new IndexedDbEvidencePersistence(factory);

    await expect(
      persistence.save(fullDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });
    const result = await persistence.load();
    expect(result.status).toBe("decoded");
    if (result.status === "decoded") {
      expect(result.dataset.decisions).toEqual(decisions);
      expect(result.dataset.evidence).toEqual(acceptedDataset.evidence);
    }
  });

  it("reports known non-commit on an aborted transaction and preserves the prior complete snapshot", async () => {
    const factory = new IDBFactory();
    const initial = new IndexedDbEvidencePersistence(factory);
    await initial.save(acceptedDataset, researchState);

    const result = await new IndexedDbEvidencePersistence(
      abortNextTransaction(factory, "readwrite", "put"),
    ).save(deAdmittedDataset, researchState);

    expect(result).toMatchObject({
      status: "known-non-commit",
      kind: "write-failure",
    });
    await expect(initial.load()).resolves.toEqual({
      status: "decoded",
      dataset: acceptedDataset,
    });
  });

  it("does not acknowledge success until transaction completion is confirmed", async () => {
    const factory = new IDBFactory();
    let completed = false;
    let signalCompletion: (() => void) | undefined;
    let acknowledgeCompletion:
      | ((outcome: IndexedDbTransactionOutcome) => void)
      | undefined;
    const transactionCompleted = new Promise<void>((resolve) => {
      signalCompletion = resolve;
    });
    const observeTransaction = (
      transaction: IDBTransaction,
    ): Promise<IndexedDbTransactionOutcome> =>
      new Promise((resolve) => {
        transaction.oncomplete = () => {
          completed = true;
          acknowledgeCompletion = resolve;
          signalCompletion?.();
        };
        transaction.onabort = () =>
          resolve({
            status: "aborted",
            error: transaction.error?.message ?? "aborted",
          });
      });

    const result = new IndexedDbEvidencePersistence(
      factory,
      observeTransaction,
    ).save(acceptedDataset, researchState);

    await transactionCompleted;
    expect(completed).toBe(true);
    let resolved = false;
    void result.then(() => {
      resolved = true;
    });
    await Promise.resolve();
    expect(resolved).toBe(false);
    acknowledgeCompletion?.({ status: "committed" });
    await expect(result).resolves.toEqual({ status: "acknowledged" });
  });

  it("surfaces an injected indeterminate transaction confirmation without resolving recovery", async () => {
    const factory = new IDBFactory();
    const observeUncertainOutcome = async (): Promise<IndexedDbTransactionOutcome> => ({
      status: "uncertain",
      error: "The transaction completion signal was lost.",
    });
    const result = await new IndexedDbEvidencePersistence(
      factory,
      observeUncertainOutcome,
    ).save(acceptedDataset, researchState);

    expect(result).toEqual({
      status: "uncertain-outcome",
      error: "The transaction completion signal was lost.",
    });
  });

  it("distinguishes unavailable storage from a failed read", async () => {
    const unavailableFactory = {
      open: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    } as IDBFactory;
    await expect(
      new IndexedDbEvidencePersistence(unavailableFactory).load(),
    ).resolves.toMatchObject({ status: "storage-unavailable" });

    const factory = new IDBFactory();
    await new IndexedDbEvidencePersistence(factory).save(
      acceptedDataset,
      researchState,
    );
    await expect(
      new IndexedDbEvidencePersistence(
        failTransaction(factory, "readonly"),
      ).load(),
    ).resolves.toMatchObject({ status: "read-failure" });
  });
});
