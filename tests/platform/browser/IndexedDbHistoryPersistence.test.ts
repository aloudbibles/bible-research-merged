import { IDBFactory } from "fake-indexeddb";
import { describe, expect, it, vi } from "vitest";
import {
  createHistoryTimeline,
  type HistoryEntryDraft,
  type HistoryTimelineState,
} from "../../../src/core/comparison-history/index.js";
import {
  HistoryPersistenceError,
  validatePersistedHistoryTimeline,
} from "../../../src/application/comparison-history/historyPersistence.js";
import { IndexedDbHistoryPersistence } from "../../../src/platform/browser/IndexedDbHistoryPersistence.js";

const DATABASE_NAME = "bible-research-comparison-history";
const DATABASE_VERSION = 1;
const STORE_NAME = "history";
const HISTORY_KEY = "active-timeline";

function draft(id: string, chapter: number): HistoryEntryDraft {
  return {
    id,
    left: {
      workCode: "KJV",
      absoluteChapterNumber: chapter,
      requestedVerseRange: null,
    },
    right: {
      workCode: "CUVS",
      absoluteChapterNumber: chapter,
      requestedVerseRange: null,
    },
    baseSide: "left",
    candidate: { status: "none" },
    cause:
      id === "s0"
        ? { type: "initial" }
        : { type: "navigation", side: "left", source: "absolute-chapter" },
    createdAt: `2026-01-01T00:00:0${id.length}.000Z`,
  };
}

function timelineWithBranch(): HistoryTimelineState {
  let timeline = createHistoryTimeline();
  for (const [index, id] of ["s0", "s1", "s2"].entries()) {
    const result = timeline.push(draft(id, 998 + index));
    if (!result.valid) throw new Error(result.error);
    timeline = result.timeline;
  }
  const branch = draft("s3", 1001);
  const afterBranch = timeline.back().push({
    ...branch, left: { ...branch.left, requestedVerseRange: { verseStart: 2, verseEnd: 5 } },
  });
  if (!afterBranch.valid) throw new Error(afterBranch.error);
  return afterBranch.timeline;
}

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
    const completion = new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);
    });
    transaction.objectStore(STORE_NAME).put(value, HISTORY_KEY);
    await completion;
  } finally {
    database.close();
  }
}

async function readRaw(factory: IDBFactory): Promise<unknown> {
  const database = await openDatabase(factory);
  try {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).get(HISTORY_KEY);
    return await new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  } finally {
    database.close();
  }
}

function createQuotaFailingFactory(
  factory: IDBFactory,
  onWriteAttempt: () => void,
): IDBFactory {
  let failNextWrite = false;
  const quotaError = new DOMException(
    "Injected IndexedDB capacity failure.",
    "QuotaExceededError",
  );
  const wrappedFactory = {
    open(name: string, version?: number): IDBOpenDBRequest {
      const request = factory.open(name, version);
      return new Proxy(request, {
        get(target, property) {
          const value = Reflect.get(target, property, target);
          if (property !== "result" || target.readyState !== "done") {
            return value;
          }
          return new Proxy(value as IDBDatabase, {
            get(database, databaseProperty) {
              const databaseValue = Reflect.get(
                database,
                databaseProperty,
                database,
              );
              if (databaseProperty !== "transaction") {
                return databaseValue;
              }
              return (
                storeNames: string | string[],
                mode?: IDBTransactionMode,
              ) => {
                const transaction = database.transaction(
                  storeNames,
                  mode,
                );
                if (mode !== "readwrite") {
                  return transaction;
                }
                return new Proxy(transaction, {
                  get(transactionTarget, transactionProperty) {
                    const transactionValue = Reflect.get(
                      transactionTarget,
                      transactionProperty,
                      transactionTarget,
                    );
                    if (transactionProperty !== "objectStore") {
                      return transactionValue;
                    }
                    return (storeName: string) => {
                      const objectStore =
                        transactionTarget.objectStore(storeName);
                      return new Proxy(objectStore, {
                        get(storeTarget, storeProperty) {
                          const storeValue = Reflect.get(
                            storeTarget,
                            storeProperty,
                            storeTarget,
                          );
                          if (storeProperty !== "put") {
                            return storeValue;
                          }
                          return (...args: Parameters<IDBObjectStore["put"]>) => {
                            onWriteAttempt();
                            const writeRequest = storeTarget.put(...args);
                            if (!failNextWrite) return writeRequest;

                            failNextWrite = false;
                            transactionTarget.abort();
                            return new Proxy(writeRequest, {
                              get(requestTarget, requestProperty) {
                                return requestProperty === "error"
                                  ? quotaError
                                  : Reflect.get(
                                      requestTarget,
                                      requestProperty,
                                      requestTarget,
                                    );
                              },
                              set(requestTarget, requestProperty, value) {
                                return Reflect.set(
                                  requestTarget,
                                  requestProperty,
                                  value,
                                  requestTarget,
                                );
                              },
                            });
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

  Object.defineProperty(wrappedFactory, "failNextWrite", {
    get: () => failNextWrite,
    set: (value: boolean) => {
      failNextWrite = value;
    },
  });
  return wrappedFactory;
}

function envelope(timeline: unknown, version = 2) {
  return { format: "ComparisonHistory", version, timeline };
}

describe("IndexedDB Comparison History persistence", () => {
  it("distinguishes no record from a valid persisted empty timeline", async () => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);

    await expect(store.load()).resolves.toEqual({ status: "missing" });
    await store.save(createHistoryTimeline());
    const loaded = await store.load();
    expect(loaded.status).toBe("loaded");
    if (loaded.status === "loaded") {
      expect(loaded.timeline.entries).toEqual([]);
      expect(loaded.timeline.cursor).toBe(-1);
      expect(loaded.timeline.nextSequence).toBe(1);
    }
  });

  it("preserves complete ordered timeline state and is idempotent across reloads", async () => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    const timeline = timelineWithBranch();

    await store.save(timeline);
    const firstLoad = await new IndexedDbHistoryPersistence(factory).load();
    expect(firstLoad.status).toBe("loaded");
    if (firstLoad.status !== "loaded") return;
    expect(firstLoad.timeline.entries.map(({ id, sequence }) => [id, sequence]))
      .toEqual([["s0", 1], ["s1", 2], ["s3", 4]]);
    expect(firstLoad.timeline.cursor).toBe(2);
    expect(firstLoad.timeline.nextSequence).toBe(5);

    const serialized = await readRaw(factory);
    expect(serialized).toContain('"version":2');
    expect(serialized).not.toContain("requestedVerseNumber");
    expect(serialized).not.toContain('"text"');
    expect(serialized).not.toContain("scrollTop");

    await store.save(firstLoad.timeline);
    const secondLoad = await store.load();
    expect(secondLoad.status).toBe("loaded");
    if (secondLoad.status === "loaded") {
      expect(secondLoad.timeline.entries).toEqual(firstLoad.timeline.entries);
      expect(secondLoad.timeline.cursor).toBe(firstLoad.timeline.cursor);
      expect(secondLoad.timeline.nextSequence).toBe(
        firstLoad.timeline.nextSequence,
      );
    }
  });

  it.each([
    ["unversioned representation", "{}"],
    ["corrupt JSON", "{bad json"],
  ])("rejects %s instead of treating it as empty", async (_label, raw) => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    await store.load();
    await storeRaw(factory, raw);

    await expect(store.load()).rejects.toMatchObject({
      kind: "malformed",
    });
  });

  it("rejects unsupported versions without overwriting stored data", async () => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    await store.load();
    const raw = JSON.stringify(envelope({ entries: [], cursor: -1, nextSequence: 1 }, 3));
    await storeRaw(factory, raw);

    await expect(store.load()).rejects.toMatchObject({
      kind: "unsupported-version",
    });
    expect(await readRaw(factory)).toBe(raw);
  });

  it("migrates the whole v1 timeline in memory without modifying its durable bytes", async () => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    const entries = timelineWithBranch().entries.map((entry, index) => {
      const { workCode, absoluteChapterNumber } = entry.left;
      return {
        ...entry,
        left: { workCode, absoluteChapterNumber, requestedVerseNumber: index === 1 ? 2 : null },
        right: {
          workCode: entry.right.workCode,
          absoluteChapterNumber: entry.right.absoluteChapterNumber,
          requestedVerseNumber: null,
        },
      };
    });
    const raw = JSON.stringify(envelope({ entries, cursor: 1, nextSequence: 6 }, 1));
    await storeRaw(factory, raw);
    const loaded = await store.load();
    expect(loaded.status).toBe("loaded");
    if (loaded.status !== "loaded") throw new Error("Missing migrated timeline.");
    expect(loaded.timeline.entries).toEqual(entries.map(({ left, right, ...entry }) => ({
      ...entry,
      left: {
        workCode: left.workCode, absoluteChapterNumber: left.absoluteChapterNumber,
        requestedVerseRange: left.requestedVerseNumber === 2 ? { verseStart: 2, verseEnd: 2 } : null,
      },
      right: {
        workCode: right.workCode, absoluteChapterNumber: right.absoluteChapterNumber,
        requestedVerseRange: null,
      },
    })));
    expect(loaded.timeline.cursor).toBe(1);
    expect(loaded.timeline.nextSequence).toBe(6);
    expect(await readRaw(factory)).toBe(raw);
  });

  it.each([
    ["447+n", 448],
    ["644+n", 645],
  ] as const)("LEGACY-01/02/03 loads %s and leaves the v2 bytes unchanged", async (transform, target) => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    const entry = {
      id: `legacy-${transform}`,
      sequence: 1,
      left: {
        workCode: "KJV",
        absoluteChapterNumber: 1,
        requestedVerseRange: null,
      },
      right: {
        workCode: "CUVS",
        absoluteChapterNumber: target,
        requestedVerseRange: null,
      },
      baseSide: "left",
      candidate: { status: "transform", transform },
      cause: {
        type: "candidate-navigation",
        candidate: { status: "transform", transform },
      },
      createdAt: "2026-01-01T00:00:00.000Z",
    };
    const raw = JSON.stringify(envelope({
      entries: [entry],
      cursor: 0,
      nextSequence: 2,
    }));
    await storeRaw(factory, raw);

    const loaded = await store.load();
    expect(loaded.status).toBe("loaded");
    if (loaded.status !== "loaded") throw new Error("Missing legacy timeline.");
    expect(loaded.timeline.entries).toHaveLength(1);
    expect(loaded.timeline.entries[0].id).toBe(`legacy-${transform}`);
    expect(loaded.timeline.entries[0].candidate).toEqual({
      status: "transform",
      transform,
    });
    expect(loaded.timeline.entries[0].cause).toEqual({
      type: "candidate-navigation",
      candidate: { status: "transform", transform },
    });
    expect(await readRaw(factory)).toBe(raw);
  });

  it.each([
    { version: 1, target: { requestedVerseNumber: -1 } },
    { version: 1, target: { requestedVerseRange: null } },
    { version: 2, target: { requestedVerseNumber: 1 } },
    { version: 2, target: { requestedVerseRange: { verseStart: 3, verseEnd: 2 } } },
  ])("rejects a malformed v$version pane without rewriting it", async ({ version, target }) => {
    const factory = new IDBFactory();
    const entry = timelineWithBranch().entries[0];
    const raw = JSON.stringify(envelope({
      entries: [{
        ...entry,
        left: { workCode: "KJV", absoluteChapterNumber: 998, ...target },
      }],
      cursor: 0,
      nextSequence: 2,
    }, version));
    await storeRaw(factory, raw);
    await expect(new IndexedDbHistoryPersistence(factory).load()).rejects.toMatchObject({ kind: "malformed" });
    expect(await readRaw(factory)).toBe(raw);
  });

  it("rejects invalid entries, inconsistent candidates, and invalid timeline ordering", async () => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    await store.load();
    const valid = timelineWithBranch();
    const invalidEntry = {
      ...valid,
      entries: valid.entries.map((entry, index) =>
        index === 1 ? { ...entry, sequence: 0 } : entry,
      ),
    };
    const invalidCandidate = {
      ...valid.entries[0],
      right: {
        ...valid.entries[0].right,
        absoluteChapterNumber: 997,
      },
      candidate: { status: "in-place" },
    };

    expect(validatePersistedHistoryTimeline(invalidEntry).valid).toBe(false);
    await storeRaw(factory, JSON.stringify(envelope(invalidEntry)));
    await expect(store.load()).rejects.toMatchObject({ kind: "malformed" });

    await storeRaw(
      factory,
      JSON.stringify(
        envelope({
          entries: [{ ...valid.entries[0], ...invalidCandidate }],
          cursor: 0,
          nextSequence: 2,
        }),
      ),
    );
    await expect(store.load()).rejects.toMatchObject({ kind: "malformed" });
  });

  it.each(["same-content", "different-content"] as const)(
    "rejects duplicate IDs across the entire timeline (%s)",
    async (duplicateKind) => {
      const factory = new IDBFactory();
      const store = new IndexedDbHistoryPersistence(factory);
      await store.load();
      const timeline = timelineWithBranch();
      const duplicated = {
        entries: [
          timeline.entries[0],
          duplicateKind === "same-content"
            ? timeline.entries[0]
            : { ...timeline.entries[1], id: timeline.entries[0].id },
          timeline.entries[2],
        ],
        cursor: 2,
        nextSequence: 5,
      };

      await storeRaw(factory, JSON.stringify(envelope(duplicated)));
      await expect(store.load()).rejects.toMatchObject({ kind: "malformed" });
      await expect(store.save(duplicated as unknown as HistoryTimelineState))
        .rejects.toMatchObject({ kind: "malformed" });
      expect(await readRaw(factory)).toContain('"version":2');
    },
  );

  it("serializes concurrent complete-snapshot writes so the later request remains durable", async () => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    let older = createHistoryTimeline();
    const first = older.push(draft("older", 998));
    if (!first.valid) throw new Error(first.error);
    older = first.timeline;
    const next = older.push(draft("newer", 999));
    if (!next.valid) throw new Error(next.error);

    await Promise.all([store.save(older), store.save(next.timeline)]);
    const loaded = await store.load();
    expect(loaded.status).toBe("loaded");
    if (loaded.status === "loaded") {
      expect(loaded.timeline.entries.map((entry) => entry.id)).toEqual([
        "older",
        "newer",
      ]);
    }
  });

  it("preserves the prior durable snapshot after a quota failure and retries the complete current snapshot", async () => {
    const factory = new IDBFactory();
    let writeAttempts = 0;
    const failingFactory = createQuotaFailingFactory(factory, () => {
      writeAttempts += 1;
    }) as IDBFactory & { failNextWrite: boolean };
    const store = new IndexedDbHistoryPersistence(failingFactory);
    const snapshotS1 = timelineWithBranch();
    const pushedS2 = snapshotS1.push(draft("s4", 1002));
    if (!pushedS2.valid) throw new Error(pushedS2.error);
    const snapshotS2 = pushedS2.timeline;

    await store.save(snapshotS1);
    const durableS1 = await store.load();
    expect(durableS1.status).toBe("loaded");
    if (durableS1.status !== "loaded") return;
    expect(durableS1.timeline).toMatchObject({
      entries: snapshotS1.entries,
      cursor: snapshotS1.cursor,
      nextSequence: snapshotS1.nextSequence,
    });
    const encodedS1 = await readRaw(factory);

    failingFactory.failNextWrite = true;
    const failedSave = store.save(snapshotS2);
    await expect(failedSave).rejects.toMatchObject({
      name: "HistoryPersistenceError",
      kind: "write-failed",
    });

    expect(await readRaw(factory)).toBe(encodedS1);
    const afterFailure = await store.load();
    expect(afterFailure).toEqual(durableS1);
    expect(snapshotS2.entries).toHaveLength(snapshotS1.entries.length + 1);
    expect(writeAttempts).toBe(2);

    await store.save(snapshotS2);
    const durableS2 = await store.load();
    expect(durableS2.status).toBe("loaded");
    if (durableS2.status !== "loaded") return;
    expect(durableS2.timeline).toMatchObject({
      entries: snapshotS2.entries,
      cursor: snapshotS2.cursor,
      nextSequence: snapshotS2.nextSequence,
    });
    expect(writeAttempts).toBe(3);
  });

  it("does not prune a large valid timeline", async () => {
    const factory = new IDBFactory();
    const store = new IndexedDbHistoryPersistence(factory);
    let timeline = createHistoryTimeline();
    for (let index = 0; index < 600; index += 1) {
      const result = timeline.push(
        draft(index === 0 ? "s0" : `s${index}`, 1 + (index % 1189)),
      );
      if (!result.valid) throw new Error(result.error);
      timeline = result.timeline;
    }

    await store.save(timeline);
    const loaded = await store.load();
    expect(loaded.status).toBe("loaded");
    if (loaded.status === "loaded") {
      expect(loaded.timeline.entries).toHaveLength(600);
    }
  });

  it("reports unavailable storage explicitly", async () => {
    const factory = {
      open: vi.fn(() => {
        throw new DOMException("Storage denied.", "SecurityError");
      }),
    } as unknown as IDBFactory;
    const store = new IndexedDbHistoryPersistence(factory);

    await expect(store.load()).rejects.toMatchObject({
      kind: "unavailable",
    });
    await expect(store.save(createHistoryTimeline())).rejects.toMatchObject({
      kind: "unavailable",
    });
    expect(new HistoryPersistenceError("unavailable", "Unavailable").kind)
      .toBe("unavailable");
  });
});
