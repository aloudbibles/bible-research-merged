import type { BrowserDirectoryHandle } from "./BrowserDirectoryRawByteFileReader.js";

export interface RememberedBibleDirectory {
  readonly handle: BrowserDirectoryHandle;
  readonly databaseFileName: string;
  readonly manifestFileName: string;
  readonly kind?: "legacy" | "library";
}

export interface BibleDirectoryStore {
  get(): Promise<RememberedBibleDirectory | null>;
  set(directory: RememberedBibleDirectory): Promise<void>;
  clear(): Promise<void>;
}

const DATABASE_NAME = "bible-research-browser-startup";
const DATABASE_VERSION = 1;
const STORE_NAME = "startup";
const DIRECTORY_KEY = "last-successful-directory";

export class IndexedDbBibleDirectoryStore implements BibleDirectoryStore {
  constructor(private readonly factory?: IDBFactory) {}

  async get(): Promise<RememberedBibleDirectory | null> {
    const storedValue: unknown = await this.withStore("readonly", (store) =>
      requestResult(store.get(DIRECTORY_KEY)),
    );
    if (storedValue === undefined) {
      return null;
    }
    if (!isRememberedBibleDirectory(storedValue)) {
      throw new Error("The remembered Bible directory record is invalid.");
    }
    return storedValue;
  }

  async set(directory: RememberedBibleDirectory): Promise<void> {
    if (!isRememberedBibleDirectory(directory)) {
      throw new Error("Cannot remember an invalid Bible directory record.");
    }
    await this.withStore("readwrite", (store) =>
      requestResult(store.put(directory, DIRECTORY_KEY)),
    );
  }

  async clear(): Promise<void> {
    await this.withStore("readwrite", (store) =>
      requestResult(store.delete(DIRECTORY_KEY)),
    );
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
              new Error("IndexedDB directory transaction failed."),
          );
        transaction.onabort = () =>
          reject(
            transaction.error ??
              new Error("IndexedDB directory transaction was aborted."),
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
}

function isRememberedBibleDirectory(
  value: unknown,
): value is RememberedBibleDirectory {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Partial<RememberedBibleDirectory>;
  const handle = record.handle as
    | Partial<RememberedBibleDirectory["handle"]>
    | undefined;
  return (
    typeof record.databaseFileName === "string" &&
    record.databaseFileName.length > 0 &&
    typeof record.manifestFileName === "string" &&
    record.manifestFileName.length > 0 &&
    (record.kind === undefined || record.kind === "legacy" || record.kind === "library") &&
    typeof handle?.getFileHandle === "function" &&
    typeof handle.queryPermission === "function" &&
    typeof handle.requestPermission === "function"
  );
}

function getIndexedDbFactory(): IDBFactory {
  if (typeof indexedDB === "undefined") {
    throw new Error("This browser does not support IndexedDB.");
  }
  return indexedDB;
}

function openDatabase(factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = factory.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("Could not open IndexedDB."));
    request.onblocked = () =>
      reject(new Error("IndexedDB directory storage is blocked."));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed."));
  });
}
