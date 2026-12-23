import { IDBFactory } from "fake-indexeddb";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { EvidenceDataset } from "../../../src/core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../../src/core/research/ResearchTypes.js";
import { IndexedDbEvidencePersistence } from "../../../src/platform/browser/IndexedDbEvidencePersistence.js";

const DATABASE_NAME = "bible-research-evidence";
const DATABASE_VERSION = 1;
const STORE_NAME = "evidence";
const DATASET_KEY = "active-dataset";
const ACKNOWLEDGMENT_KEY = "acknowledged";
const FORMAT_NAME = "BibleResearchEvidence";
const ACKNOWLEDGMENT_FORMAT = "BibleResearchEvidenceAcknowledgment";
const WITNESS_DATABASE_NAME = "bible-research-evidence-acknowledgment";
const WITNESS_STORE_NAME = "acknowledgment";
const WITNESS_KEY = "prior-acknowledgment";
const WITNESS_FORMAT = "BibleResearchEvidenceAcknowledgmentWitness";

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

function persistenceFor(factory: IDBFactory): IndexedDbEvidencePersistence {
  vi.stubGlobal("indexedDB", factory);
  return new IndexedDbEvidencePersistence();
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

async function openDatabase(
  factory: IDBFactory,
  databaseName = DATABASE_NAME,
  storeName = STORE_NAME,
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(databaseName, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) {
        request.result.createObjectStore(storeName);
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

async function storeWitness(factory: IDBFactory, value = witness()): Promise<void> {
  const database = await openDatabase(
    factory,
    WITNESS_DATABASE_NAME,
    WITNESS_STORE_NAME,
  );
  try {
    const transaction = database.transaction(WITNESS_STORE_NAME, "readwrite");
    const completed = transactionCompletion(transaction);
    transaction.objectStore(WITNESS_STORE_NAME).put(value, WITNESS_KEY);
    await completed;
  } finally {
    database.close();
  }
}

async function readWitness(factory: IDBFactory): Promise<unknown> {
  const database = await openDatabase(
    factory,
    WITNESS_DATABASE_NAME,
    WITNESS_STORE_NAME,
  );
  try {
    const transaction = database.transaction(WITNESS_STORE_NAME, "readonly");
    const completed = transactionCompletion(transaction);
    const value = await requestResult(
      transaction.objectStore(WITNESS_STORE_NAME).get(WITNESS_KEY),
    );
    await completed;
    return value;
  } finally {
    database.close();
  }
}

async function deleteDatabase(
  factory: IDBFactory,
  databaseName: string,
): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const request = factory.deleteDatabase(databaseName);
    request.onsuccess = () => resolve();
    request.onerror = () =>
      reject(request.error ?? new Error("Database deletion failed."));
    request.onblocked = () => reject(new Error("Database deletion is blocked."));
  });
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

function witness(): string {
  return JSON.stringify({
    format: WITNESS_FORMAT,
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
  databaseName?: string,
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
          if (databaseName !== undefined && database.name !== databaseName) {
            return database;
          }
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

function failAcknowledgmentPut(factory: IDBFactory): IDBFactory {
  return {
    open(name: string, version?: number): IDBOpenDBRequest {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          if (property !== "result" || target.readyState !== "done") {
            return Reflect.get(target, property, target);
          }
          const database = target.result;
          if (database.name !== DATABASE_NAME) return database;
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
                if (transactionMode !== "readwrite") return transaction;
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
                          if (storeProperty !== "put") {
                            const member = Reflect.get(
                              storeTarget,
                              storeProperty,
                              storeTarget,
                            );
                            return typeof member === "function"
                              ? member.bind(storeTarget)
                              : member;
                          }
                          return (value: unknown, key: IDBValidKey) => {
                            const result = storeTarget.put(value, key);
                            if (key === ACKNOWLEDGMENT_KEY) {
                              storeTarget.add(value, key);
                            }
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

function delayTransactionCompletion(
  factory: IDBFactory,
  databaseName: string,
  mode: IDBTransactionMode,
): {
  readonly factory: IDBFactory;
  readonly requestSucceeded: Promise<void>;
  readonly completed: Promise<void>;
  release(): void;
} {
  let deferredListener:
    | { readonly listener: EventListenerOrEventListenerObject; readonly event: Event; readonly target: IDBTransaction }
    | undefined;
  let signalCompletion: (() => void) | undefined;
  const completed = new Promise<void>((resolve) => {
    signalCompletion = resolve;
  });
  let signalRequestSuccess: (() => void) | undefined;
  const requestSucceeded = new Promise<void>((resolve) => {
    signalRequestSuccess = resolve;
  });
  const wrappedFactory = {
    open(name: string, version?: number): IDBOpenDBRequest {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          if (property !== "result" || target.readyState !== "done") {
            return Reflect.get(target, property, target);
          }
          const database = target.result;
          if (database.name !== databaseName) return database;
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
                if (transactionMode !== mode) return transaction;
                let transactionProxy: IDBTransaction;
                transactionProxy = new Proxy(transaction, {
                  get(transactionTarget, propertyName) {
                    if (propertyName === "objectStore") {
                      return (storeName: string) => {
                        const store =
                          transactionTarget.objectStore(storeName);
                        return new Proxy(store, {
                          get(storeTarget, storeProperty) {
                            if (storeProperty !== "put") {
                              const member = Reflect.get(
                                storeTarget,
                                storeProperty,
                                storeTarget,
                              );
                              return typeof member === "function"
                                ? member.bind(storeTarget)
                                : member;
                            }
                            return (
                              value: unknown,
                              key?: IDBValidKey,
                            ) => {
                              const request = storeTarget.put(value, key);
                              request.addEventListener(
                                "success",
                                () => signalRequestSuccess?.(),
                                { once: true },
                              );
                              return request;
                            };
                          },
                        });
                      };
                    }
                    if (propertyName !== "addEventListener") {
                      const member = Reflect.get(
                        transactionTarget,
                        propertyName,
                        transactionTarget,
                      );
                      return typeof member === "function"
                        ? member.bind(transactionTarget)
                        : member;
                    }
                    return (
                      type: string,
                      listener: EventListenerOrEventListenerObject | null,
                      options?: boolean | AddEventListenerOptions,
                    ) => {
                      if (type !== "complete" || listener === null) {
                        transactionTarget.addEventListener(
                          type,
                          listener,
                          options,
                        );
                        return;
                      }
                      transactionTarget.addEventListener(
                        "complete",
                        (event) => {
                          deferredListener = {
                            listener,
                            event,
                            target: transactionProxy,
                          };
                          signalCompletion?.();
                        },
                        { once: true },
                      );
                    };
                  },
                });
                return transactionProxy;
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

  return {
    factory: wrappedFactory,
    requestSucceeded,
    completed,
    release() {
      const pending = deferredListener;
      if (!pending) throw new Error("No real transaction completion to release.");
      if (typeof pending.listener === "function") {
        pending.listener.call(pending.target, pending.event);
      } else {
        pending.listener.handleEvent(pending.event);
      }
    },
  };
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
  it("does not expose a public transaction-outcome injection parameter", () => {
    expect(IndexedDbEvidencePersistence.length).toBe(0);
    expect(
      Object.getOwnPropertyNames(IndexedDbEvidencePersistence.prototype),
    ).toEqual(["constructor", "load", "save"]);
  });

  it("distinguishes never-created storage from previously acknowledged data that is missing", async () => {
    const factory = new IDBFactory();
    const persistence = persistenceFor(factory);

    await expect(persistence.load()).resolves.toEqual({
      status: "never-created",
    });
    expect(await readWitness(factory)).toBeUndefined();
    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });
    expect(await readWitness(factory)).toBe(witness());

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

  it("keeps the prior-acknowledgment distinction after deleting the complete snapshot database", async () => {
    const factory = new IDBFactory();
    const persistence = persistenceFor(factory);

    await expect(persistence.load()).resolves.toEqual({
      status: "never-created",
    });
    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });

    await deleteDatabase(factory, DATABASE_NAME);

    await expect(persistence.load()).resolves.toEqual({
      status: "previously-acknowledged-but-missing",
    });
    expect(await readWitness(factory)).toBe(witness());
    await expect(persistence.save(acceptedDataset, researchState)).resolves
      .toMatchObject({
        status: "known-non-commit",
        kind: "previously-acknowledged-but-missing",
      });
  });

  it("does not establish an acknowledgment witness by opening or creating storage", async () => {
    const factory = new IDBFactory();
    await expect(persistenceFor(factory).load()).resolves.toEqual({
      status: "never-created",
    });
    expect(await readWitness(factory)).toBeUndefined();
  });

  it("does not classify a witness-only store as empty or never-created", async () => {
    const factory = new IDBFactory();
    await storeWitness(factory);

    await expect(persistenceFor(factory).load()).resolves.toEqual({
      status: "previously-acknowledged-but-missing",
    });
    expect(await readRaw(factory)).toEqual({
      dataset: undefined,
      acknowledgment: undefined,
    });
  });

  it("rejects a malformed witness instead of inferring never-created", async () => {
    const factory = new IDBFactory();
    await storeWitness(factory, "{");

    await expect(persistenceFor(factory).load()).resolves.toMatchObject({
      status: "malformed",
    });
  });

  it("migrates a valid co-stored acknowledgment into the durable external witness", async () => {
    const factory = new IDBFactory();
    await storeRaw(factory, envelope(acceptedDataset));

    await expect(persistenceFor(factory).load()).resolves.toEqual({
      status: "decoded",
      dataset: acceptedDataset,
    });
    expect(await readWitness(factory)).toBe(witness());
    expect(await readRaw(factory)).toEqual({
      dataset: envelope(acceptedDataset),
      acknowledgment: acknowledgment(),
    });
  });

  it("round-trips the complete dataset without changing semantic identities or retained records", async () => {
    const factory = new IDBFactory();
    const persistence = persistenceFor(factory);

    await expect(
      persistence.save(acceptedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });
    await expect(
      persistence.save(deAdmittedDataset, researchState),
    ).resolves.toEqual({ status: "acknowledged" });

    const result = await persistenceFor(factory).load();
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
    const persistence = persistenceFor(factory);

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
    const persistence = persistenceFor(factory);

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
      persistenceFor(snapshotOnlyFactory).load(),
    ).resolves.toMatchObject({ status: "malformed" });

    const markerOnlyFactory = new IDBFactory();
    await storeRaw(markerOnlyFactory, undefined, acknowledgment());
    await removeRawKey(markerOnlyFactory, DATASET_KEY);
    await expect(
      persistenceFor(markerOnlyFactory).load(),
    ).resolves.toEqual({
      status: "previously-acknowledged-but-missing",
    });
    expect(await readWitness(markerOnlyFactory)).toBeUndefined();

    const malformedMarkerFactory = new IDBFactory();
    await storeRaw(malformedMarkerFactory, envelope(acceptedDataset), "{");
    await expect(
      persistenceFor(malformedMarkerFactory).load(),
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
    ["null snapshot", null],
    ["null dataset", envelope(null)],
    [
      "partial dataset",
      envelope({ decisions: [], evidence: [], extra: true }),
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
  ])(
    "rejects %s without rewriting it, returning an empty dataset, or bootstrapping a witness",
    async (label, value) => {
      const factory = new IDBFactory();
      await storeRaw(factory, value);

      const result = await persistenceFor(factory).load();
      expect(result.status).toBe(
        label.startsWith("unsupported") ? "unsupported-format" : "malformed",
      );
      expect(await readRaw(factory)).toEqual({
        dataset: value,
        acknowledgment: acknowledgment(),
      });
      expect(await readWitness(factory)).toBeUndefined();
    },
  );

  it("does not bootstrap a witness when reading the snapshot fails", async () => {
    const factory = new IDBFactory();
    await storeRaw(factory, envelope(acceptedDataset));

    await expect(
      persistenceFor(
        failTransaction(factory, "readonly", DATABASE_NAME),
      ).load(),
    ).resolves.toMatchObject({ status: "read-failure" });
    expect(await readWitness(factory)).toBeUndefined();
  });

  it("does not claim witness establishment when its write fails after decoding", async () => {
    const factory = new IDBFactory();
    await storeRaw(factory, envelope(acceptedDataset));

    await expect(
      persistenceFor(
        failTransaction(factory, "readwrite", WITNESS_DATABASE_NAME),
      ).load(),
    ).resolves.toMatchObject({ status: "read-failure" });
    expect(await readRaw(factory)).toEqual({
      dataset: envelope(acceptedDataset),
      acknowledgment: acknowledgment(),
    });
    expect(await readWitness(factory)).toBeUndefined();
  });

  it("does not accept an invalid admission snapshot or write either semantic record", async () => {
    const factory = new IDBFactory();
    const persistence = persistenceFor(factory);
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
    expect(await readWitness(factory)).toBeUndefined();
  });

  it("rejects removal of previously acknowledged Decisions and Evidence", async () => {
    const factory = new IDBFactory();
    const persistence = persistenceFor(factory);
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
    const persistence = persistenceFor(factory);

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
    const initial = persistenceFor(factory);
    await initial.save(acceptedDataset, researchState);

    const result = await persistenceFor(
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

  it("does not establish the first acknowledgment witness after a confirmed snapshot abort", async () => {
    const factory = new IDBFactory();
    const result = await persistenceFor(
      abortNextTransaction(factory, "readwrite", "put"),
    ).save(acceptedDataset, researchState);

    expect(result).toMatchObject({
      status: "known-non-commit",
      kind: "write-failure",
    });
    expect(await readRaw(factory)).toEqual({
      dataset: undefined,
      acknowledgment: undefined,
    });
    expect(await readWitness(factory)).toBeUndefined();
    await expect(persistenceFor(factory).load()).resolves.toEqual({
      status: "never-created",
    });
  });

  it("does not acknowledge success until the real transaction complete event is observed", async () => {
    const factory = new IDBFactory();
    const delayed = delayTransactionCompletion(
      factory,
      DATABASE_NAME,
      "readwrite",
    );
    const result = persistenceFor(delayed.factory).save(
      acceptedDataset,
      researchState,
    );
    await delayed.requestSucceeded;

    let resolved = false;
    void result.then(() => {
      resolved = true;
    });
    await Promise.resolve();
    expect(resolved).toBe(false);

    await delayed.completed;
    delayed.release();
    await expect(result).resolves.toEqual({ status: "acknowledged" });
  });

  it("does not acknowledge until the separate witness transaction completes", async () => {
    const factory = new IDBFactory();
    const delayed = delayTransactionCompletion(
      factory,
      WITNESS_DATABASE_NAME,
      "readwrite",
    );
    const result = persistenceFor(delayed.factory).save(
      acceptedDataset,
      researchState,
    );
    await delayed.completed;

    let resolved = false;
    void result.then(() => {
      resolved = true;
    });
    await Promise.resolve();
    expect(resolved).toBe(false);
    expect(await readRaw(factory)).toEqual({
      dataset: envelope(acceptedDataset),
      acknowledgment: acknowledgment(),
    });
    expect(await readWitness(factory)).toBe(witness());

    delayed.release();
    await expect(result).resolves.toEqual({ status: "acknowledged" });
  });

  it("returns an uncertain outcome when a real completion signal is not observed", async () => {
    const factory = new IDBFactory();
    const delayed = delayTransactionCompletion(
      factory,
      DATABASE_NAME,
      "readwrite",
    );
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });

    const save = persistenceFor(delayed.factory).save(
      acceptedDataset,
      researchState,
    );
    await delayed.completed;
    await vi.advanceTimersByTimeAsync(30_000);
    const result = await save;

    expect(result.status).toBe("uncertain-outcome");
    expect(await readWitness(factory)).toBeUndefined();
  });

  it("does not acknowledge a transaction error and does not establish a witness", async () => {
    const factory = new IDBFactory();
    const result = await persistenceFor(
      failAcknowledgmentPut(factory),
    ).save(acceptedDataset, researchState);

    expect(result.status).toBe("known-non-commit");
    expect(await readWitness(factory)).toBeUndefined();
    await expect(persistenceFor(factory).load()).resolves.toEqual({
      status: "never-created",
    });
  });

  it("does not report success when the witness transaction cannot be established", async () => {
    const factory = new IDBFactory();
    const result = await persistenceFor(
      failTransaction(factory, "readwrite", WITNESS_DATABASE_NAME),
    ).save(acceptedDataset, researchState);

    expect(result.status).toBe("uncertain-outcome");
    expect(await readRaw(factory)).toEqual({
      dataset: envelope(acceptedDataset),
      acknowledgment: acknowledgment(),
    });
    expect(await readWitness(factory)).toBeUndefined();

    await expect(persistenceFor(factory).load()).resolves.toEqual({
      status: "decoded",
      dataset: acceptedDataset,
    });
    expect(await readWitness(factory)).toBe(witness());
  });

  it("does not classify a missing witness as never-created when reading it fails", async () => {
    const factory = new IDBFactory();
    const persistence = persistenceFor(factory);
    await persistence.save(acceptedDataset, researchState);

    await expect(
      persistenceFor(
        failTransaction(factory, "readonly", WITNESS_DATABASE_NAME),
      ).load(),
    ).resolves.toMatchObject({ status: "read-failure" });
  });

  it("does not classify unavailable snapshot or witness storage as never-created", async () => {
    const factory = new IDBFactory();
    const snapshotUnavailable = {
      open(name: string, version?: number): IDBOpenDBRequest {
        if (name === DATABASE_NAME) {
          throw new DOMException("snapshot unavailable", "SecurityError");
        }
        return factory.open(name, version);
      },
    } as IDBFactory;
    await expect(
      persistenceFor(snapshotUnavailable).load(),
    ).resolves.toMatchObject({ status: "storage-unavailable" });

    const witnessUnavailable = {
      open(name: string, version?: number): IDBOpenDBRequest {
        if (name === WITNESS_DATABASE_NAME) {
          throw new DOMException("witness unavailable", "SecurityError");
        }
        return factory.open(name, version);
      },
    } as IDBFactory;
    await expect(
      persistenceFor(witnessUnavailable).load(),
    ).resolves.toMatchObject({ status: "storage-unavailable" });

    const bothUnavailable = {
      open(): IDBOpenDBRequest {
        throw new DOMException("storage unavailable", "SecurityError");
      },
    } as IDBFactory;
    await expect(
      persistenceFor(bothUnavailable).load(),
    ).resolves.toMatchObject({ status: "storage-unavailable" });
  });

  it("distinguishes unavailable storage from a failed read", async () => {
    const unavailableFactory = {
      open: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    } as IDBFactory;
    await expect(
      persistenceFor(unavailableFactory).load(),
    ).resolves.toMatchObject({ status: "storage-unavailable" });

    const factory = new IDBFactory();
    await persistenceFor(factory).save(
      acceptedDataset,
      researchState,
    );
    await expect(
      persistenceFor(
        failTransaction(factory, "readonly"),
      ).load(),
    ).resolves.toMatchObject({ status: "read-failure" });
  });
});
