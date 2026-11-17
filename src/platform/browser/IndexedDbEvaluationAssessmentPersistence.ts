import {
  decodeEvaluationAssessmentDataset,
  EVALUATION_ASSESSMENT_FORMAT,
  EVALUATION_ASSESSMENT_VERSION,
  validateEvaluationAssessmentDataset,
  validateEvaluationAssessmentDatasetEvolution,
} from "../../application/research/evaluationAssessmentPersistence.js";
import type {
  EvaluationAssessmentDataset,
  EvaluationAssessmentPersistenceLoadResult,
  EvaluationAssessmentPersistencePort,
  EvaluationAssessmentPersistenceSaveResult,
} from "../../application/research/evaluationAssessmentPersistence.js";
import { validateResearchState } from "../../core/research/index.js";
import type { ResearchState } from "../../core/research/index.js";
import { openExistingIndexedDb } from "./openExistingIndexedDb.js";

const DATABASE_NAME = "bible-research-evaluation-assessment";
const STORE_NAME = "evaluation-assessment";
const DATASET_KEY = "active-dataset";
const OUTCOME_TIMEOUT_MS = 30_000;

type TransactionOutcome =
  | { readonly status: "committed" }
  | { readonly status: "aborted" | "uncertain"; readonly error: string };

export class IndexedDbEvaluationAssessmentPersistence implements EvaluationAssessmentPersistencePort {
  constructor(private readonly factory?: IDBFactory) {}

  async load(): Promise<EvaluationAssessmentPersistenceLoadResult> {
    let database: IDBDatabase;
    try {
      database = await openDatabase(this.factory);
    } catch (error) {
      return { status: "storage-unavailable", error: errorMessage(error) };
    }
    return readDataset(database);
  }

  async loadExistingOnly(): Promise<EvaluationAssessmentPersistenceLoadResult> {
    let database: IDBDatabase | null;
    try {
      const factory = this.factory ?? getIndexedDbFactory();
      database = await openExistingIndexedDb(factory, DATABASE_NAME, 1);
    } catch (error) {
      return { status: "storage-unavailable", error: errorMessage(error) };
    }
    return database === null ? { status: "no-data" } : readDataset(database);
  }

  async save(
    dataset: unknown,
    researchState: ResearchState,
  ): Promise<EvaluationAssessmentPersistenceSaveResult> {
    const context = validateResearchState(researchState);
    if (!context.valid) return nonCommit("invalid-dataset", context.error);
    const proposed = validateEvaluationAssessmentDataset(dataset, context.value);
    if (!proposed.valid) return nonCommit("invalid-dataset", proposed.error);
    let database: IDBDatabase;
    try {
      database = await openDatabase(this.factory);
    } catch (error) {
      return nonCommit("storage-unavailable", errorMessage(error));
    }
    try {
      return await writeCompleteDataset(database, proposed.value, context.value);
    } finally {
      database.close();
    }
  }
}

async function readDataset(
  database: IDBDatabase,
): Promise<EvaluationAssessmentPersistenceLoadResult> {
    try {
      const transaction = database.transaction(STORE_NAME, "readonly");
      const completion = observeTransaction(transaction);
      let result: EvaluationAssessmentPersistenceLoadResult | undefined;
      const request = transaction.objectStore(STORE_NAME).get(DATASET_KEY);
      request.onsuccess = () => { result = decodeStored(request.result); };
      const outcome = await completion;
      if (outcome.status !== "committed") {
        return { status: "read-failure", error: outcome.error };
      }
      return result ?? { status: "read-failure", error: "Dataset read completion was not observed." };
    } catch (error) {
      return { status: "read-failure", error: errorMessage(error) };
    } finally {
      database.close();
    }
}

async function writeCompleteDataset(
  database: IDBDatabase,
  proposed: EvaluationAssessmentDataset,
  context: ResearchState,
): Promise<EvaluationAssessmentPersistenceSaveResult> {
  let transaction: IDBTransaction;
  try {
    transaction = database.transaction(STORE_NAME, "readwrite");
  } catch (error) {
    return nonCommit("storage-unavailable", errorMessage(error));
  }
  const completion = observeTransaction(transaction);
  let failure: EvaluationAssessmentPersistenceSaveResult | undefined;
  let writeQueued = false;
  const reject = (
    kind: "invalid-dataset" | "invalid-stored-state" | "write-failure",
    error: string,
  ) => {
    failure = nonCommit(kind, error);
    try {
      transaction.abort();
    } catch (abortError) {
      failure = { status: "uncertain-outcome", error: `Abort was not confirmed: ${errorMessage(abortError)}` };
    }
  };
  try {
    const store = transaction.objectStore(STORE_NAME);
    const request = store.get(DATASET_KEY);
    request.onsuccess = () => {
      try {
        const current = decodeStored(request.result);
        if (current.status !== "decoded" && current.status !== "no-data") {
          reject("invalid-stored-state", current.error);
          return;
        }
        const previous = current.status === "decoded" ? current.dataset : {
          format: EVALUATION_ASSESSMENT_FORMAT,
          version: EVALUATION_ASSESSMENT_VERSION,
          evaluations: [],
          assessments: [],
        };
        const retained = validateEvaluationAssessmentDataset(previous, context);
        if (!retained.valid) {
          reject("invalid-stored-state", retained.error);
          return;
        }
        const evolution = validateEvaluationAssessmentDatasetEvolution(retained.value, proposed, context);
        if (!evolution.valid) {
          reject("invalid-dataset", evolution.error);
          return;
        }
        store.put(JSON.stringify(evolution.value), DATASET_KEY);
        writeQueued = true;
      } catch (error) {
        reject("write-failure", errorMessage(error));
      }
    };
  } catch (error) {
    reject("write-failure", errorMessage(error));
  }
  const outcome = await completion;
  if (outcome.status === "uncertain") {
    return { status: "uncertain-outcome", error: outcome.error };
  }
  if (outcome.status === "aborted") {
    return failure?.status === "known-non-commit"
      ? failure : nonCommit("write-failure", outcome.error);
  }
  if (failure !== undefined || !writeQueued) {
    return { status: "uncertain-outcome", error: "Transaction completed without confirmed complete dataset write." };
  }
  return { status: "acknowledged" };
}

function decodeStored(value: unknown): EvaluationAssessmentPersistenceLoadResult {
  if (value === undefined) return { status: "no-data" };
  if (typeof value !== "string") {
    return { status: "malformed-or-invalid", error: "Stored dataset must be a versioned JSON string." };
  }
  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch (error) {
    return { status: "malformed-or-invalid", error: `Invalid dataset JSON: ${errorMessage(error)}` };
  }
  if (
    typeof decoded === "object" && decoded !== null &&
    "format" in decoded && "version" in decoded &&
    decoded.format === EVALUATION_ASSESSMENT_FORMAT &&
    typeof decoded.version === "number" && Number.isSafeInteger(decoded.version) &&
    decoded.version > 0 && decoded.version !== 1 &&
    decoded.version !== EVALUATION_ASSESSMENT_VERSION
  ) {
    return { status: "unsupported-format", error: `Dataset version ${decoded.version} is unsupported.` };
  }
  const result = decodeEvaluationAssessmentDataset(decoded);
  return result.valid
    ? { status: "decoded", dataset: result.value }
    : { status: "malformed-or-invalid", error: result.error };
}

function nonCommit(
  kind: Extract<EvaluationAssessmentPersistenceSaveResult, { status: "known-non-commit" }>["kind"],
  error: string,
): EvaluationAssessmentPersistenceSaveResult {
  return { status: "known-non-commit", kind, error };
}

function openDatabase(factory?: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const selected = factory ?? (typeof indexedDB === "undefined" ? undefined : indexedDB);
    if (selected === undefined) {
      reject(new Error("This browser does not support IndexedDB."));
      return;
    }
    const request = selected.open(DATABASE_NAME, 1);
    let settled = false;
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => {
      if (settled) { request.result.close(); return; }
      settled = true;
      resolve(request.result);
    };
    request.onerror = () => {
      settled = true;
      reject(request.error ?? new Error("Could not open Evaluation storage."));
    };
    request.onblocked = () => {
      settled = true;
      reject(new Error("Evaluation storage opening is blocked."));
    };
  });
}

function getIndexedDbFactory(): IDBFactory {
  if (typeof indexedDB === "undefined") {
    throw new Error("This browser does not support IndexedDB.");
  }
  return indexedDB;
}

function observeTransaction(transaction: IDBTransaction): Promise<TransactionOutcome> {
  return new Promise((resolve) => {
    let settled = false;
    let transactionError: string | undefined;
    const settle = (outcome: TransactionOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(outcome);
    };
    const timeout = setTimeout(() => settle({
      status: "uncertain", error: "IndexedDB transaction completion was not observed in time.",
    }), OUTCOME_TIMEOUT_MS);
    transaction.addEventListener("complete", () => settle(transactionError === undefined
      ? { status: "committed" } : { status: "uncertain", error: transactionError }));
    transaction.addEventListener("abort", () => settle({
      status: "aborted", error: errorMessage(transaction.error ?? new Error("IndexedDB transaction aborted.")),
    }));
    transaction.addEventListener("error", () => {
      transactionError = errorMessage(transaction.error ?? new Error("IndexedDB transaction reported an error."));
    });
  });
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
