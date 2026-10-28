import {
  createEmptyEvidenceDataset,
  validateEvidenceDataset,
  validateEvidenceDatasetEvolution,
} from "../../core/evidence/index.js";
import type {
  Evidence,
  EvidenceAdmissionDecision,
  EvidenceDataset,
  EvidenceDecisionOutcome,
  EvidenceValidationResult,
} from "../../core/evidence/EvidenceTypes.js";
import type { ResearchState } from "../../core/research/ResearchTypes.js";
import type {
  EvidencePersistenceLoadResult,
  EvidencePersistencePort,
  EvidencePersistenceSaveResult,
} from "../../application/evidence/evidencePersistence.js";

const DATABASE_NAME = "bible-research-evidence";
const DATABASE_VERSION = 1;
const STORE_NAME = "evidence";
const DATASET_KEY = "active-dataset";
const ACKNOWLEDGMENT_KEY = "acknowledged";
const FORMAT_NAME = "BibleResearchEvidence";
const FORMAT_VERSION = 1;
const ACKNOWLEDGMENT_FORMAT = "BibleResearchEvidenceAcknowledgment";
const ACKNOWLEDGMENT_VERSION = 1;

interface EvidenceEnvelope {
  readonly format: typeof FORMAT_NAME;
  readonly version: typeof FORMAT_VERSION;
  readonly dataset: EvidenceDataset;
}

interface AcknowledgmentEnvelope {
  readonly format: typeof ACKNOWLEDGMENT_FORMAT;
  readonly version: typeof ACKNOWLEDGMENT_VERSION;
}

interface StoredValue {
  readonly exists: boolean;
  readonly value: unknown;
}

interface StoredEvidenceState {
  readonly dataset: StoredValue;
  readonly acknowledgment: StoredValue;
}

export type IndexedDbTransactionOutcome =
  | { readonly status: "committed" }
  | { readonly status: "aborted"; readonly error: string }
  | { readonly status: "uncertain"; readonly error: string };

export type IndexedDbTransactionOutcomeObserver = (
  transaction: IDBTransaction,
) => Promise<IndexedDbTransactionOutcome>;

export class IndexedDbEvidencePersistence implements EvidencePersistencePort {
  constructor(
    private readonly factory?: IDBFactory,
    private readonly observeTransaction: IndexedDbTransactionOutcomeObserver =
      observeIndexedDbTransaction,
  ) {}

  async load(): Promise<EvidencePersistenceLoadResult> {
    let database: IDBDatabase;
    try {
      database = await openDatabase(this.factory ?? getIndexedDbFactory());
    } catch (error) {
      return {
        status: "storage-unavailable",
        error: `Evidence storage is unavailable: ${errorMessage(error)}`,
      };
    }

    try {
      const state = await readStoredState(database, "readonly");
      return classifyStoredEvidence(state);
    } catch (error) {
      return {
        status: "read-failure",
        error: `Could not read Evidence storage: ${errorMessage(error)}`,
      };
    } finally {
      database.close();
    }
  }

  async save(
    dataset: unknown,
    researchState: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    const proposed = validateEvidenceDataset(dataset, researchState);
    if (!proposed.valid) {
      return {
        status: "known-non-commit",
        kind: "invalid-dataset",
        error: `Cannot save invalid Evidence: ${proposed.error}`,
      };
    }

    let database: IDBDatabase;
    try {
      database = await openDatabase(this.factory ?? getIndexedDbFactory());
    } catch (error) {
      return {
        status: "known-non-commit",
        kind: "storage-unavailable",
        error: `Evidence storage is unavailable: ${errorMessage(error)}`,
      };
    }

    try {
      return await this.writeCompleteSnapshot(
        database,
        proposed.value,
        researchState,
      );
    } finally {
      database.close();
    }
  }

  private async writeCompleteSnapshot(
    database: IDBDatabase,
    proposed: EvidenceDataset,
    researchState: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    let transaction: IDBTransaction;
    try {
      transaction = database.transaction(STORE_NAME, "readwrite");
    } catch (error) {
      return {
        status: "known-non-commit",
        kind: "storage-unavailable",
        error: `Could not start Evidence transaction: ${errorMessage(error)}`,
      };
    }

    let writeResult: EvidencePersistenceSaveResult | undefined;
    let writesQueued = false;
    let outcomePromise: Promise<IndexedDbTransactionOutcome>;
    try {
      outcomePromise = Promise.resolve(this.observeTransaction(transaction)).catch(
        (error): IndexedDbTransactionOutcome => ({
          status: "uncertain",
          error: `Could not establish Evidence transaction outcome: ${errorMessage(error)}`,
        }),
      );
    } catch (error) {
      outcomePromise = Promise.resolve({
        status: "uncertain",
        error: `Could not establish Evidence transaction outcome: ${errorMessage(error)}`,
      });
    }

    try {
      const store = transaction.objectStore(STORE_NAME);
      readStoredStateInTransaction(store, (state) => {
        const current = classifyStoredEvidence(state);
        if (current.status === "previously-acknowledged-but-missing") {
          writeResult = {
            status: "known-non-commit",
            kind: "previously-acknowledged-but-missing",
            error:
              "Previously acknowledged Evidence is missing; it will not be recreated automatically.",
          };
          abortTransaction(transaction);
          return;
        }
        if (current.status === "malformed" || current.status === "unsupported-format") {
          writeResult = {
            status: "known-non-commit",
            kind: "invalid-stored-state",
            error: `Existing Evidence storage is invalid: ${current.error}`,
          };
          abortTransaction(transaction);
          return;
        }
        if (
          current.status === "storage-unavailable" ||
          current.status === "read-failure"
        ) {
          writeResult = {
            status: "known-non-commit",
            kind: "write-failure",
            error: `Could not validate existing Evidence storage: ${current.error}`,
          };
          abortTransaction(transaction);
          return;
        }

        const previous =
          current.status === "decoded"
            ? current.dataset
            : createEmptyEvidenceDataset();
        const validation = validateEvidenceDatasetEvolution(
          previous,
          proposed,
          researchState,
        );
        if (!validation.valid) {
          writeResult = {
            status: "known-non-commit",
            kind: "invalid-dataset",
            error: `Cannot persist Evidence snapshot: ${validation.error}`,
          };
          abortTransaction(transaction);
          return;
        }

        try {
          const envelope: EvidenceEnvelope = {
            format: FORMAT_NAME,
            version: FORMAT_VERSION,
            dataset: validation.value,
          };
          const datasetRequest = store.put(
            JSON.stringify(envelope),
            DATASET_KEY,
          );
          writesQueued = true;
          datasetRequest.onerror = () => {
            writeResult = {
              status: "known-non-commit",
              kind: "write-failure",
              error:
                datasetRequest.error?.message ??
                "Could not persist complete Evidence snapshot.",
            };
          };
          const acknowledgmentRequest = store.put(
            JSON.stringify({
              format: ACKNOWLEDGMENT_FORMAT,
              version: ACKNOWLEDGMENT_VERSION,
            } satisfies AcknowledgmentEnvelope),
            ACKNOWLEDGMENT_KEY,
          );
          writesQueued = true;
          acknowledgmentRequest.onerror = () => {
            writeResult = {
              status: "known-non-commit",
              kind: "write-failure",
              error:
                acknowledgmentRequest.error?.message ??
                "Could not persist Evidence acknowledgment.",
            };
          };
        } catch (error) {
          writeResult = {
            status: "known-non-commit",
            kind: "write-failure",
            error: `Could not queue complete Evidence snapshot: ${errorMessage(error)}`,
          };
          abortTransaction(transaction);
        }
      });
    } catch (error) {
      writeResult = {
        status: "known-non-commit",
        kind: "write-failure",
        error: `Could not prepare complete Evidence snapshot: ${errorMessage(error)}`,
      };
      abortTransaction(transaction);
    }

    const outcome = await outcomePromise;
    if (outcome.status === "uncertain") {
      return { status: "uncertain-outcome", error: outcome.error };
    }
    if (outcome.status === "aborted") {
      return (
        writeResult ?? {
          status: "known-non-commit",
          kind: "write-failure",
          error: `Evidence transaction did not commit: ${outcome.error}`,
        }
      );
    }
    if (writeResult !== undefined) {
      return writesQueued
        ? {
            status: "uncertain-outcome",
            error:
              "The Evidence transaction completed after a snapshot write failed.",
          }
        : writeResult;
    }
    return { status: "acknowledged" };
  }
}

function classifyStoredEvidence(
  state: StoredEvidenceState,
): EvidencePersistenceLoadResult {
  if (!state.dataset.exists && !state.acknowledgment.exists) {
    return { status: "never-created" };
  }
  if (state.acknowledgment.exists) {
    const acknowledgment = parseAcknowledgment(state.acknowledgment.value);
    if (!acknowledgment.valid) return acknowledgment.failure;
  }
  if (!state.dataset.exists) {
    return { status: "previously-acknowledged-but-missing" };
  }
  if (!state.acknowledgment.exists) {
    return {
      status: "malformed",
      error:
        "Evidence snapshot exists without its atomic acknowledgment marker.",
    };
  }

  const parsed = parseEnvelope(state.dataset.value);
  return parsed.valid
    ? { status: "decoded", dataset: parsed.dataset }
    : parsed.failure;
}

function parseAcknowledgment(
  value: unknown,
):
  | { readonly valid: true; readonly value: AcknowledgmentEnvelope }
  | { readonly valid: false; readonly failure: EvidencePersistenceLoadResult } {
  if (typeof value !== "string") {
    return malformed("Evidence acknowledgment marker must be a JSON string.");
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch (error) {
    return malformed(
      `Evidence acknowledgment marker is not valid JSON: ${errorMessage(error)}`,
    );
  }
  if (
    !isRecord(decoded) ||
    !hasExactKeys(decoded, ["format", "version"])
  ) {
    return malformed("Evidence acknowledgment marker is malformed.");
  }
  if (decoded.format !== ACKNOWLEDGMENT_FORMAT) {
    return unsupportedFormat("Evidence acknowledgment format is unsupported.");
  }
  if (!isSupportedVersionNumber(decoded.version)) {
    return malformed("Evidence acknowledgment version is malformed.");
  }
  if (decoded.version !== ACKNOWLEDGMENT_VERSION) {
    return unsupportedFormat(
      `Evidence acknowledgment version ${String(decoded.version)} is unsupported.`,
    );
  }
  return {
    valid: true,
    value: {
      format: ACKNOWLEDGMENT_FORMAT,
      version: ACKNOWLEDGMENT_VERSION,
    },
  };
}

function parseEnvelope(
  value: unknown,
):
  | { readonly valid: true; readonly dataset: EvidenceDataset }
  | { readonly valid: false; readonly failure: EvidencePersistenceLoadResult } {
  if (typeof value !== "string") {
    return malformed("Persisted Evidence must be a JSON string.");
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch (error) {
    return malformed(
      `Persisted Evidence is not valid JSON: ${errorMessage(error)}`,
    );
  }
  if (
    !isRecord(decoded) ||
    !hasExactKeys(decoded, ["format", "version", "dataset"])
  ) {
    return malformed(
      "Persisted Evidence envelope is malformed or unversioned.",
    );
  }
  if (decoded.format !== FORMAT_NAME) {
    return unsupportedFormat("Persisted Evidence format is unsupported.");
  }
  if (!isSupportedVersionNumber(decoded.version)) {
    return malformed("Persisted Evidence version is malformed.");
  }
  if (decoded.version !== FORMAT_VERSION) {
    return unsupportedFormat(
      `Persisted Evidence version ${String(decoded.version)} is unsupported.`,
    );
  }

  const dataset = parseDatasetShape(decoded.dataset);
  return dataset.valid
    ? { valid: true, dataset: dataset.value }
    : malformed(dataset.error);
}

function parseDatasetShape(
  value: unknown,
): EvidenceValidationResult<EvidenceDataset> {
  if (
    !isRecord(value) ||
    !hasExactKeys(value, ["decisions", "evidence"]) ||
    !Array.isArray(value.decisions) ||
    !Array.isArray(value.evidence)
  ) {
    return { valid: false, error: "Evidence dataset shape is malformed." };
  }

  const decisions: EvidenceAdmissionDecision[] = [];
  for (const candidate of value.decisions) {
    const supersedesDecisionId = isRecord(candidate)
      ? candidate.supersedesDecisionId
      : undefined;
    if (
      !isRecord(candidate) ||
      !hasExactKeys(
        candidate,
        ["id", "observationId", "actorAttribution", "outcome"],
        ["supersedesDecisionId"],
      ) ||
      !hasNonWhitespace(candidate.id) ||
      !hasNonWhitespace(candidate.observationId) ||
      !hasNonWhitespace(candidate.actorAttribution) ||
      !isEvidenceOutcome(candidate.outcome) ||
      (Object.hasOwn(candidate, "supersedesDecisionId") &&
        !hasNonWhitespace(supersedesDecisionId))
    ) {
      return {
        valid: false,
        error: "Persisted Evidence contains a malformed Decision record.",
      };
    }
    decisions.push(
      Object.freeze({
        id: candidate.id,
        observationId: candidate.observationId,
        actorAttribution: candidate.actorAttribution,
        outcome: candidate.outcome,
        ...(hasNonWhitespace(supersedesDecisionId)
          ? { supersedesDecisionId }
          : {}),
      }),
    );
  }

  const evidence: Evidence[] = [];
  for (const candidate of value.evidence) {
    if (
      !isRecord(candidate) ||
      !hasExactKeys(candidate, [
        "id",
        "observationId",
        "establishingDecisionId",
      ]) ||
      !hasNonWhitespace(candidate.id) ||
      !hasNonWhitespace(candidate.observationId) ||
      !hasNonWhitespace(candidate.establishingDecisionId)
    ) {
      return {
        valid: false,
        error: "Persisted Evidence contains a malformed Evidence record.",
      };
    }
    evidence.push(
      Object.freeze({
        id: candidate.id,
        observationId: candidate.observationId,
        establishingDecisionId: candidate.establishingDecisionId,
      }),
    );
  }

  return {
    valid: true,
    value: Object.freeze({
      decisions: Object.freeze(decisions),
      evidence: Object.freeze(evidence),
    }),
  };
}

function readStoredState(
  database: IDBDatabase,
  mode: IDBTransactionMode,
): Promise<StoredEvidenceState> {
  const transaction = database.transaction(STORE_NAME, mode);
  const completed = observeIndexedDbTransaction(transaction);
  const store = transaction.objectStore(STORE_NAME);
  return Promise.all([
    readStoredValue(store, DATASET_KEY),
    readStoredValue(store, ACKNOWLEDGMENT_KEY),
    completed,
  ]).then(([dataset, acknowledgment, outcome]) => {
    if (outcome.status !== "committed") {
      throw new Error(
        outcome.status === "aborted"
          ? `IndexedDB read transaction aborted: ${outcome.error}`
          : `IndexedDB read outcome is uncertain: ${outcome.error}`,
      );
    }
    return { dataset, acknowledgment };
  });
}

function readStoredStateInTransaction(
  store: IDBObjectStore,
  onComplete: (state: StoredEvidenceState) => void,
): void {
  const state: {
    dataset?: StoredValue;
    acknowledgment?: StoredValue;
  } = {};
  let remaining = 2;
  const accept = (
    key: "dataset" | "acknowledgment",
    value: StoredValue,
  ) => {
    state[key] = value;
    remaining -= 1;
    if (remaining === 0 && state.dataset && state.acknowledgment) {
      onComplete({
        dataset: state.dataset,
        acknowledgment: state.acknowledgment,
      });
    }
  };
  requestStoredValue(store, DATASET_KEY, (value) => accept("dataset", value));
  requestStoredValue(store, ACKNOWLEDGMENT_KEY, (value) =>
    accept("acknowledgment", value),
  );
}

function readStoredValue(
  store: IDBObjectStore,
  key: string,
): Promise<StoredValue> {
  return Promise.all([
    requestResult(store.get(key)),
    requestResult(store.getKey(key)),
  ]).then(([value, primaryKey]) => ({
    exists: primaryKey !== undefined,
    value,
  }));
}

function requestStoredValue(
  store: IDBObjectStore,
  key: string,
  onResult: (value: StoredValue) => void,
): void {
  const valueRequest = store.get(key);
  const keyRequest = store.getKey(key);
  let value: unknown;
  let primaryKey: IDBValidKey | undefined;
  let remaining = 2;
  const complete = () => {
    remaining -= 1;
    if (remaining === 0) {
      onResult({ exists: primaryKey !== undefined, value });
    }
  };
  valueRequest.onsuccess = () => {
    value = valueRequest.result;
    complete();
  };
  valueRequest.onerror = () => undefined;
  keyRequest.onsuccess = () => {
    primaryKey = keyRequest.result;
    complete();
  };
  keyRequest.onerror = () => undefined;
}

function observeIndexedDbTransaction(
  transaction: IDBTransaction,
): Promise<IndexedDbTransactionOutcome> {
  return new Promise((resolve) => {
    transaction.oncomplete = () => resolve({ status: "committed" });
    transaction.onabort = () =>
      resolve({
        status: "aborted",
        error: errorMessage(
          transaction.error ?? new Error("IndexedDB transaction was aborted."),
        ),
      });
  });
}

function abortTransaction(transaction: IDBTransaction): void {
  try {
    transaction.abort();
  } catch {
    // The transaction's terminal event still determines whether it committed.
    return;
  }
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
    let settled = false;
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
      reject(request.error ?? new Error("Could not open Evidence IndexedDB."));
    };
    request.onblocked = () => {
      if (settled) return;
      settled = true;
      reject(new Error("Evidence IndexedDB opening is blocked."));
    };
  });
}

function getIndexedDbFactory(): IDBFactory {
  if (typeof indexedDB === "undefined") {
    throw new Error("This browser does not support IndexedDB.");
  }
  return indexedDB;
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new Error("IndexedDB request failed."));
  });
}

function malformed(error: string): {
  readonly valid: false;
  readonly failure: EvidencePersistenceLoadResult;
} {
  return {
    valid: false,
    failure: { status: "malformed", error },
  };
}

function unsupportedFormat(error: string): {
  readonly valid: false;
  readonly failure: EvidencePersistenceLoadResult;
} {
  return {
    valid: false,
    failure: { status: "unsupported-format", error },
  };
}

function isRecord(value: unknown): value is Record<PropertyKey, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<PropertyKey, unknown>,
  requiredKeys: readonly string[],
  optionalKeys: readonly string[] = [],
): boolean {
  const keys = Reflect.ownKeys(value);
  return (
    requiredKeys.every((key) => Object.hasOwn(value, key)) &&
    keys.length >= requiredKeys.length &&
    keys.every(
      (key) =>
        typeof key === "string" &&
        (requiredKeys.includes(key) || optionalKeys.includes(key)),
    )
  );
}

function hasNonWhitespace(value: unknown): value is string {
  return typeof value === "string" && /\S/u.test(value);
}

function isEvidenceOutcome(value: unknown): value is EvidenceDecisionOutcome {
  return value === "ACCEPTED" || value === "REJECTED";
}

function isSupportedVersionNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 1;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
