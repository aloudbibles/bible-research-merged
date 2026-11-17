import {
  validateResearchState,
} from "../../core/research/index.js";
import type { ResearchState } from "../../core/research/index.js";
import type {
  ResearchLoadResult,
  ResearchPersistencePort,
  ResearchSaveResult,
} from "../../application/research/researchPersistence.js";
import { openExistingIndexedDb } from "./openExistingIndexedDb.js";

const DATABASE_NAME = "bible-research-research";
const DATABASE_VERSION = 1;
const STORE_NAME = "research";
const RESEARCH_KEY = "active-dataset";
const FORMAT_NAME = "BibleResearchResearch";
const FORMAT_VERSION = 1;

interface ResearchEnvelope {
  readonly format: typeof FORMAT_NAME;
  readonly version: typeof FORMAT_VERSION;
  readonly state: unknown;
}

export class IndexedDbResearchPersistence implements ResearchPersistencePort {
  constructor(private readonly factory?: IDBFactory) {}

  async load(): Promise<ResearchLoadResult> {
    let database: IDBDatabase;
    try {
      database = await openDatabase(this.factory ?? getIndexedDbFactory());
    } catch (error) {
      return {
        status: "storage-unavailable",
        error: `Research storage is unavailable: ${errorMessage(error)}`,
      };
    }
    return readResearchState(database);
  }

  async loadExistingOnly(): Promise<ResearchLoadResult> {
    let database: IDBDatabase | null;
    try {
      database = await openExistingIndexedDb(
        this.factory ?? getIndexedDbFactory(),
        DATABASE_NAME,
        DATABASE_VERSION,
      );
    } catch (error) {
      return {
        status: "storage-unavailable",
        error: `Research storage is unavailable: ${errorMessage(error)}`,
      };
    }
    return database === null ? { status: "no-data" } : readResearchState(database);
  }

  async save(state: ResearchState): Promise<ResearchSaveResult> {
    const validation = validateResearchState(state);
    if (!validation.valid) {
      return {
        status: "failed",
        certainty: "not-committed",
        kind: "write-failure",
        error: `Cannot save invalid Research: ${validation.error}`,
      };
    }

    let encoded: string;
    try {
      const envelope: ResearchEnvelope = {
        format: FORMAT_NAME,
        version: FORMAT_VERSION,
        state: validation.value,
      };
      encoded = JSON.stringify(envelope);
    } catch (error) {
      return {
        status: "failed",
        certainty: "not-committed",
        kind: "write-failure",
        error: `Could not encode Research: ${errorMessage(error)}`,
      };
    }

    let database: IDBDatabase;
    try {
      database = await openDatabase(this.factory ?? getIndexedDbFactory());
    } catch (error) {
      return {
        status: "failed",
        certainty: "not-committed",
        kind: "storage-unavailable",
        error: `Research storage is unavailable: ${errorMessage(error)}`,
      };
    }

    try {
      const transaction = database.transaction(STORE_NAME, "readwrite");
      const completed = transactionCompletion(transaction);
      await Promise.all([
        requestResult(
          transaction.objectStore(STORE_NAME).put(encoded, RESEARCH_KEY),
        ),
        completed,
      ]);
      return { status: "saved" };
    } catch (error) {
      return {
        status: "failed",
        certainty: "not-committed",
        kind: "write-failure",
        error: `Could not save complete Research: ${errorMessage(error)}`,
      };
    } finally {
      database.close();
    }
  }
}

async function readResearchState(database: IDBDatabase): Promise<ResearchLoadResult> {
    let value: unknown;
    let readAttempted = false;
    try {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const completed = transactionCompletion(transaction);
      const request = transaction.objectStore(STORE_NAME).get(RESEARCH_KEY);
      readAttempted = true;
      [value] = await Promise.all([requestResult(request), completed]);
    } catch (error) {
      return {
        status: readAttempted ? "read-failure" : "storage-unavailable",
        error: `Could not read Research storage: ${errorMessage(error)}`,
      };
    } finally {
      database.close();
    }

    if (value === undefined) return { status: "no-data" };

    const envelopeResult = parseEnvelope(value);
    if (!envelopeResult.valid) return envelopeResult.failure;

    const validation = validateResearchState(envelopeResult.envelope.state);
    if (!validation.valid) {
      return {
        status: "malformed-or-invalid",
        error: `Persisted Research is invalid: ${validation.error}`,
      };
    }

    return validation.value.runs.length === 0 &&
      validation.value.observations.length === 0
      ? { status: "loaded-empty", state: validation.value }
      : { status: "loaded-non-empty", state: validation.value };
}

function parseEnvelope(
  value: unknown,
):
  | { readonly valid: true; readonly envelope: ResearchEnvelope }
  | { readonly valid: false; readonly failure: ResearchLoadResult } {
  if (typeof value !== "string") {
    return {
      valid: false,
      failure: {
        status: "malformed-or-invalid",
        error: "Persisted Research must be a versioned JSON string.",
      },
    };
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch (error) {
    return {
      valid: false,
      failure: {
        status: "malformed-or-invalid",
        error: `Persisted Research is not valid JSON: ${errorMessage(error)}`,
      },
    };
  }

  if (
    typeof decoded !== "object" ||
    decoded === null ||
    Array.isArray(decoded) ||
    Reflect.ownKeys(decoded).length !== 3 ||
    !Object.hasOwn(decoded, "format") ||
    !Object.hasOwn(decoded, "version") ||
    !Object.hasOwn(decoded, "state")
  ) {
    return {
      valid: false,
      failure: {
        status: "malformed-or-invalid",
        error: "Persisted Research envelope is malformed or unversioned.",
      },
    };
  }

  const record = decoded as Record<string, unknown>;
  if (record.format !== FORMAT_NAME) {
    return {
      valid: false,
      failure: {
        status: "malformed-or-invalid",
        error: "Persisted Research format identifier is invalid.",
      },
    };
  }
  if (!Number.isSafeInteger(record.version) || (record.version as number) < 1) {
    return {
      valid: false,
      failure: {
        status: "malformed-or-invalid",
        error: "Persisted Research format version is invalid.",
      },
    };
  }
  if (record.version !== FORMAT_VERSION) {
    return {
      valid: false,
      failure: {
        status: "unsupported-format",
        error: `Persisted Research version ${String(record.version)} is not supported.`,
      },
    };
  }
  return {
    valid: true,
    envelope: record as unknown as ResearchEnvelope,
  };
}

function getIndexedDbFactory(): IDBFactory {
  if (typeof indexedDB === "undefined") {
    throw new Error("This browser does not support IndexedDB.");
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

    let settled = false;
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => {
      if (settled) {
        request.result.close();
        return;
      }
      settled = true;
      resolve(request.result);
    };
    request.onerror = () => {
      if (settled) return;
      settled = true;
      reject(request.error ?? new Error("Could not open Research IndexedDB."));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error("Research IndexedDB opening is blocked."));
    };
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB Research request failed."));
  });
}

function transactionCompletion(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onerror = () =>
      reject(
        transaction.error ??
          new Error("IndexedDB Research transaction failed."),
      );
    transaction.onabort = () =>
      reject(
        transaction.error ??
          new Error("IndexedDB Research transaction was aborted."),
      );
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
