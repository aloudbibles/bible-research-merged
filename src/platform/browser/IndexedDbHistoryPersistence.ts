import type { HistoryTimelineState } from "../../core/comparison-history/HistoryTypes.js";
import {
  HistoryPersistenceError,
  migratePersistedHistoryV1,
  validatePersistedHistoryTimeline,
  type HistoryPersistenceLoadResult,
  type HistoryPersistencePort,
} from "../../application/comparison-history/historyPersistence.js";

const DATABASE_NAME = "bible-research-comparison-history";
const DATABASE_VERSION = 1;
const STORE_NAME = "history";
const HISTORY_KEY = "active-timeline";
const FORMAT_NAME = "ComparisonHistory";
const FORMAT_VERSION = 2;

interface HistoryEnvelope {
  readonly format: typeof FORMAT_NAME;
  readonly version: 1 | typeof FORMAT_VERSION;
  readonly timeline: unknown;
}

export class IndexedDbHistoryPersistence implements HistoryPersistencePort {
  #writeQueue: Promise<void> = Promise.resolve();

  constructor(private readonly factory?: IDBFactory) {}

  async load(): Promise<HistoryPersistenceLoadResult> {
    try {
      const value = await this.withStore("readonly", async (store) =>
        requestResult(store.get(HISTORY_KEY)),
      );
      if (value === undefined) {
        return { status: "missing" };
      }

      const envelope = parseEnvelope(value);
      const validation = envelope.version === 1
        ? migratePersistedHistoryV1(envelope.timeline)
        : validatePersistedHistoryTimeline(envelope.timeline);
      if (!validation.valid) {
        throw new HistoryPersistenceError(
          "malformed",
          `Persisted History is invalid: ${validation.error}`,
        );
      }
      return { status: "loaded", timeline: validation.timeline };
    } catch (error) {
      if (error instanceof HistoryPersistenceError) {
        throw error;
      }
      throw new HistoryPersistenceError(
        this.isUnavailable(error) ? "unavailable" : "read-failed",
        `Could not load comparison History: ${errorMessage(error)}`,
        { cause: error },
      );
    }
  }

  save(timeline: HistoryTimelineState): Promise<void> {
    const validation = validatePersistedHistoryTimeline(timeline);
    if (!validation.valid) {
      return Promise.reject(
        new HistoryPersistenceError(
          "malformed",
          `Cannot save invalid comparison History: ${validation.error}`,
        ),
      );
    }

    const operation = this.#writeQueue.then(() =>
      this.writeSnapshot(validation.timeline),
    );
    this.#writeQueue = operation.catch(() => undefined);
    return operation;
  }

  private async writeSnapshot(timeline: HistoryTimelineState): Promise<void> {
    try {
      const envelope: HistoryEnvelope = {
        format: FORMAT_NAME,
        version: FORMAT_VERSION,
        timeline: {
          entries: timeline.entries,
          cursor: timeline.cursor,
          nextSequence: timeline.nextSequence,
        },
      };
      const encoded = JSON.stringify(envelope);
      await this.withStore("readwrite", async (store) =>
        requestResult(store.put(encoded, HISTORY_KEY)),
      );
    } catch (error) {
      if (error instanceof HistoryPersistenceError) {
        throw error;
      }
      throw new HistoryPersistenceError(
        this.isUnavailable(error) ? "unavailable" : "write-failed",
        `Could not save comparison History: ${errorMessage(error)}`,
        { cause: error },
      );
    }
  }

  private async withStore<T>(
    mode: IDBTransactionMode,
    operation: (store: IDBObjectStore) => Promise<T>,
  ): Promise<T> {
    const database = await openDatabase(
      this.factory ?? getIndexedDbFactory(),
    );
    try {
      const transaction = database.transaction(STORE_NAME, mode);
      const transactionResult = new Promise<void>((resolve, reject) => {
        transaction.oncomplete = () => resolve();
        transaction.onerror = () =>
          reject(
            transaction.error ??
              new Error("IndexedDB History transaction failed."),
          );
        transaction.onabort = () =>
          reject(
            transaction.error ??
              new Error("IndexedDB History transaction was aborted."),
          );
      });
      try {
        const result = await operation(transaction.objectStore(STORE_NAME));
        await transactionResult;
        return result;
      } catch (error) {
        await transactionResult.catch(() => undefined);
        throw error;
      }
    } finally {
      database.close();
    }
  }

  private isUnavailable(error: unknown): boolean {
    return (
      error instanceof HistoryPersistenceError &&
      error.kind === "unavailable"
    ) || (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error.name === "SecurityError" ||
        error.name === "InvalidStateError" ||
        error.name === "NotSupportedError")
    );
  }
}

function parseEnvelope(value: unknown): HistoryEnvelope {
  if (typeof value !== "string") {
    throw new HistoryPersistenceError(
      "malformed",
      "Persisted History record must be a JSON string.",
    );
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch (error) {
    throw new HistoryPersistenceError(
      "malformed",
      `Persisted History is not valid JSON: ${errorMessage(error)}`,
      { cause: error },
    );
  }

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    Array.isArray(decoded) ||
    !Object.hasOwn(decoded, "format") ||
    !Object.hasOwn(decoded, "version") ||
    !Object.hasOwn(decoded, "timeline") ||
    Reflect.ownKeys(decoded).length !== 3
  ) {
    throw new HistoryPersistenceError(
      "malformed",
      "Persisted History envelope is malformed or unversioned.",
    );
  }

  const envelope = decoded as Record<string, unknown>;
  if (envelope.format !== FORMAT_NAME) {
    throw new HistoryPersistenceError(
      "malformed",
      "Persisted History format identifier is unsupported.",
    );
  }
  if (envelope.version !== 1 && envelope.version !== FORMAT_VERSION) {
    throw new HistoryPersistenceError(
      "unsupported-version",
      `Persisted History version ${String(envelope.version)} is not supported.`,
    );
  }
  return { format: FORMAT_NAME, version: envelope.version, timeline: envelope.timeline };
}

function getIndexedDbFactory(): IDBFactory {
  if (typeof indexedDB === "undefined") {
    throw new HistoryPersistenceError(
      "unavailable",
      "This browser does not support IndexedDB History persistence.",
    );
  }
  return indexedDB;
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(DATABASE_NAME, DATABASE_VERSION);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open History IndexedDB."));
    request.onblocked = () =>
      reject(
        new HistoryPersistenceError(
          "unavailable",
          "History IndexedDB storage is blocked.",
        ),
      );
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB History request failed."));
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
