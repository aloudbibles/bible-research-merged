import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it } from "vitest";
import type { ResearchState } from "../../../src/core/research/index.js";
import { IndexedDbResearchPersistence } from "../../../src/platform/browser/IndexedDbResearchPersistence.js";

const DATABASE_NAME = "bible-research-research";
const DATABASE_VERSION = 1;
const STORE_NAME = "research";
const RESEARCH_KEY = "active-dataset";
const observationState: ResearchState = {
  runs: [{ id: "run-1" }],
  observations: [
    {
      id: "observation-1",
      researchRunId: "run-1",
      content: "Researcher text",
      anchors: [
        {
          variant: "scripture-location",
          workCode: "WORK",
          bookNumber: 43,
          chapterNumber: 1,
          verseNumber: 3,
          endVerseNumber: 5,
        },
      ],
    },
  ],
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

async function storeRaw(factory: IDBFactory, value: unknown): Promise<void> {
  const database = await openDatabase(factory);
  try {
    const transaction = database.transaction(STORE_NAME, "readwrite");
    const completed = transactionCompletion(transaction);
    transaction.objectStore(STORE_NAME).put(value, RESEARCH_KEY);
    await completed;
  } finally {
    database.close();
  }
}

async function readRaw(factory: IDBFactory): Promise<unknown> {
  const database = await openDatabase(factory);
  try {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const completed = transactionCompletion(transaction);
    const value = await requestResult(
      transaction.objectStore(STORE_NAME).get(RESEARCH_KEY),
    );
    await completed;
    return value;
  } finally {
    database.close();
  }
}

function envelope(state: unknown, version = 1): string {
  return JSON.stringify({
    format: "BibleResearchResearch",
    version,
    state,
  });
}

function abortNextTransaction(
  factory: IDBFactory,
  mode: IDBTransactionMode,
): IDBFactory {
  let shouldAbort = true;
  const wrapped = {
    open(name: string, version?: number): IDBOpenDBRequest {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          const value = Reflect.get(target, property, target);
          if (property !== "result" || target.readyState !== "done") {
            return value;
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
                          const isTargetOperation =
                            (mode === "readonly" && storeProperty === "get") ||
                            (mode === "readwrite" && storeProperty === "put");
                          if (!isTargetOperation) {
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
                            ...args: Parameters<
                              IDBObjectStore[typeof storeProperty & "get"]
                            >
                          ) => {
                            const operation =
                              storeTarget[storeProperty as "get" | "put"];
                            const result = operation.apply(
                              storeTarget,
                              args as [IDBValidKey | IDBKeyRange] &
                                [IDBValidKey, unknown],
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
  };
  return wrapped as IDBFactory;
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

describe("IndexedDB Research persistence", () => {
  it("distinguishes no data from a persisted empty dataset", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbResearchPersistence(factory);

    await expect(persistence.load()).resolves.toEqual({ status: "no-data" });
    await expect(
      persistence.save({ runs: [], observations: [] }),
    ).resolves.toEqual({ status: "saved" });
    await expect(persistence.load()).resolves.toMatchObject({
      status: "loaded-empty",
      state: { runs: [], observations: [] },
    });
  });

  it("restores a complete dataset through a new adapter instance", async () => {
    const factory = new IDBFactory();
    const first = new IndexedDbResearchPersistence(factory);
    await expect(first.save(observationState)).resolves.toEqual({
      status: "saved",
    });

    const restarted = new IndexedDbResearchPersistence(factory);
    await expect(restarted.load()).resolves.toEqual({
      status: "loaded-non-empty",
      state: observationState,
    });
  });

  it("uses an explicit versioned envelope and stores no Scripture text", async () => {
    const factory = new IDBFactory();
    const persistence = new IndexedDbResearchPersistence(factory);
    await persistence.save(observationState);
    const raw = await readRaw(factory);

    expect(typeof raw).toBe("string");
    const decoded = JSON.parse(raw as string) as Record<string, unknown>;
    expect(decoded).toEqual({
      format: "BibleResearchResearch",
      version: 1,
      state: observationState,
    });
    expect(raw).not.toContain('"text"');
    expect(raw).not.toContain("Verse text");
  });

  it.each([
    ["invalid JSON", "{"],
    ["unversioned", JSON.stringify({ state: { runs: [], observations: [] } })],
    ["wrong format", JSON.stringify({ format: "Other", version: 1, state: {} })],
    [
      "malformed state",
      envelope({ runs: [{ id: "run-1" }], observations: [{ id: "orphan" }] }),
    ],
    [
      "duplicate identities",
      envelope({
        runs: [{ id: "run-1" }, { id: "run-1" }],
        observations: [],
      }),
    ],
    [
      "duplicate equivalent anchors",
      envelope({
        runs: [{ id: "run-1" }],
        observations: [
          {
            id: "observation-1",
            researchRunId: "run-1",
            content: "text",
            anchors: [
              observationState.observations[0]!.anchors[0],
              {
                chapterNumber: 1,
                bookNumber: 43,
                workCode: "WORK",
                variant: "scripture-location",
                verseNumber: 3,
                endVerseNumber: 5,
              },
            ],
          },
        ],
      }),
    ],
  ])("rejects %s without accepting an empty fallback", async (_label, value) => {
    const factory = new IDBFactory();
    await storeRaw(factory, value);

    await expect(new IndexedDbResearchPersistence(factory).load()).resolves.toMatchObject({
      status: "malformed-or-invalid",
    });
  });

  it("distinguishes an unsupported version and leaves it untouched", async () => {
    const factory = new IDBFactory();
    const unsupported = envelope(observationState, 2);
    await storeRaw(factory, unsupported);
    const persistence = new IndexedDbResearchPersistence(factory);

    await expect(persistence.load()).resolves.toMatchObject({
      status: "unsupported-format",
    });
    expect(await readRaw(factory)).toBe(unsupported);
  });

  it("reports unavailable storage separately from an attempted read failure", async () => {
    const unavailableFactory = {
      open: () => {
        throw new DOMException("blocked", "SecurityError");
      },
    } as IDBFactory;
    await expect(
      new IndexedDbResearchPersistence(unavailableFactory).load(),
    ).resolves.toMatchObject({ status: "storage-unavailable" });

    const readFactory = new IDBFactory();
    const setup = new IndexedDbResearchPersistence(readFactory);
    await setup.save(observationState);
    await expect(
      new IndexedDbResearchPersistence(
        abortNextTransaction(readFactory, "readonly"),
      ).load(),
    ).resolves.toMatchObject({ status: "read-failure" });
  });

  it("keeps the previous complete dataset after an aborted capacity-like write", async () => {
    const factory = new IDBFactory();
    const initial = new IndexedDbResearchPersistence(factory);
    await initial.save(observationState);
    const nextState: ResearchState = {
      runs: [{ id: "run-1" }, { id: "run-2" }],
      observations: observationState.observations,
    };

    const result = await new IndexedDbResearchPersistence(
      abortNextTransaction(factory, "readwrite"),
    ).save(nextState);

    expect(result).toMatchObject({
      status: "failed",
      certainty: "not-committed",
    });
    await expect(initial.load()).resolves.toEqual({
      status: "loaded-non-empty",
      state: observationState,
    });
  });

  it("does not prune a large complete dataset to fit", async () => {
    const factory = new IDBFactory();
    const runs = Array.from({ length: 250 }, (_, index) => ({
      id: `run-${index}`,
    }));
    const state: ResearchState = { runs, observations: [] };
    const persistence = new IndexedDbResearchPersistence(factory);

    await expect(persistence.save(state)).resolves.toEqual({ status: "saved" });
    const result = await persistence.load();
    expect(result).toMatchObject({
      status: "loaded-non-empty",
      state: { runs },
    });
  });
});
