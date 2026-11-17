export async function openExistingIndexedDb(
  factory: IDBFactory,
  databaseName: string,
  expectedVersion: number,
): Promise<IDBDatabase | null> {
  const listingApi = factory as IDBFactory & {
    databases?: () => Promise<IDBDatabaseInfo[]>;
  };
  if (typeof listingApi.databases !== "function") {
    throw new Error("This browser cannot safely verify that the IndexedDB database already exists.");
  }
  const databases = await listingApi.databases.call(factory);
  const existing = databases.find((database) => database.name === databaseName);
  if (!existing) return null;
  if (existing.version !== expectedVersion) {
    throw new Error(
      `IndexedDB database "${databaseName}" has unsupported schema version ${String(existing.version)}.`,
    );
  }

  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(databaseName);
    } catch (error) {
      reject(error);
      return;
    }

    let settled = false;
    request.onupgradeneeded = () => {
      settled = true;
      try {
        request.transaction?.abort();
      } finally {
        request.result.close();
      }
      reject(new Error("IndexedDB changed during the read-only preflight; upgrade was prevented."));
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      if (request.result.version !== expectedVersion) {
        request.result.close();
        reject(new Error("IndexedDB schema changed during the read-only preflight."));
        return;
      }
      resolve(request.result);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(request.error ?? new Error(`Could not open existing IndexedDB "${databaseName}".`));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error(`Opening existing IndexedDB "${databaseName}" is blocked.`));
    };
  });
}
