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
const WITNESS_DATABASE_NAME = "bible-research-evidence-acknowledgment";
const WITNESS_STORE_NAME = "acknowledgment";
const WITNESS_KEY = "prior-acknowledgment";
const FORMAT_NAME = "BibleResearchEvidence";
const FORMAT_VERSION = 1;
const ACKNOWLEDGMENT_FORMAT = "BibleResearchEvidenceAcknowledgment";
const ACKNOWLEDGMENT_VERSION = 1;
const WITNESS_FORMAT = "BibleResearchEvidenceAcknowledgmentWitness";
const WITNESS_VERSION = 1;
const TRANSACTION_OUTCOME_TIMEOUT_MS = 30_000;

interface EvidenceEnvelope {
  readonly format: typeof FORMAT_NAME;
  readonly version: typeof FORMAT_VERSION;
  readonly dataset: EvidenceDataset;
}

interface AcknowledgmentEnvelope {
  readonly format: typeof ACKNOWLEDGMENT_FORMAT;
  readonly version: typeof ACKNOWLEDGMENT_VERSION;
}

interface AcknowledgmentWitnessEnvelope {
  readonly format: typeof WITNESS_FORMAT;
  readonly version: typeof WITNESS_VERSION;
}

interface StoredValue {
  readonly exists: boolean;
  readonly value: unknown;
}

interface StoredEvidenceState {
  readonly dataset: StoredValue;
  readonly acknowledgment: StoredValue;
}

type IndexedDbTransactionOutcome =
  | { readonly status: "committed" }
  | { readonly status: "aborted"; readonly error: string }
  | { readonly status: "uncertain"; readonly error: string };

interface EvidenceDatabases {
  readonly snapshot: IDBDatabase;
  readonly witness: IDBDatabase;

  close(): void;
}

export class IndexedDbEvidencePersistence implements EvidencePersistencePort {
  async load(): Promise<EvidencePersistenceLoadResult> {
    let databases: EvidenceDatabases;
    try {
      databases = await openEvidenceDatabases(getIndexedDbFactory());
    } catch (error) {
      return {
        status: "storage-unavailable",
        error: `Evidence storage is unavailable: ${errorMessage(error)}`,
      };
    }

    try {
      const [state, witness] = await Promise.all([
        readStoredState(databases.snapshot),
        readAcknowledgmentWitness(databases.witness),
      ]);
      const result = classifyStoredEvidence(state, witness);
      if (
        result.status === "decoded" &&
        !witness.exists &&
        state.acknowledgment.exists &&
        isValidAcknowledgment(state.acknowledgment.value)
      ) {
        const outcome = await writeAcknowledgmentWitness(databases.witness);
        if (outcome.status !== "committed") {
          return {
            status: "read-failure",
            error: `Could not establish the durable Evidence acknowledgment witness: ${outcome.error}`,
          };
        }
      }
      return result;
    } catch (error) {
      return {
        status: "read-failure",
        error: `Could not read Evidence storage: ${errorMessage(error)}`,
      };
    } finally {
      databases.close();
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

    let databases: EvidenceDatabases;
    try {
      databases = await openEvidenceDatabases(getIndexedDbFactory());
    } catch (error) {
      return {
        status: "known-non-commit",
        kind: "storage-unavailable",
        error: `Evidence storage is unavailable: ${errorMessage(error)}`,
      };
    }

    try {
      return await this.#writeCompleteSnapshot(
        databases.snapshot,
        databases.witness,
        proposed.value,
        researchState,
      );
    } finally {
      databases.close();
    }
  }

  async #writeCompleteSnapshot(
    database: IDBDatabase,
    witnessDatabase: IDBDatabase,
    proposed: EvidenceDataset,
    researchState: ResearchState,
  ): Promise<EvidencePersistenceSaveResult> {
    let witness: StoredValue;
    try {
      witness = await readAcknowledgmentWitness(witnessDatabase);
    } catch (error) {
      return {
        status: "known-non-commit",
        kind: "write-failure",
        error: `Could not validate Evidence acknowledgment witness: ${errorMessage(error)}`,
      };
    }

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
    const outcomePromise = observeIndexedDbTransaction(transaction);

    try {
      const store = transaction.objectStore(STORE_NAME);
      readStoredStateInTransaction(store, (state) => {
        const current = classifyStoredEvidence(state, witness);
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

    const witnessOutcome = await writeAcknowledgmentWitness(witnessDatabase);
    if (witnessOutcome.status !== "committed") {
      return {
        status: "uncertain-outcome",
        error: `The complete Evidence snapshot committed, but its durable acknowledgment witness could not be established: ${witnessOutcome.error}`,
      };
    }
    return { status: "acknowledged" };
  }
}

function classifyStoredEvidence(
  state: StoredEvidenceState,
  witness: StoredValue,
): EvidencePersistenceLoadResult {
  if (witness.exists) {
    const parsedWitness = parseAcknowledgmentWitness(witness.value);
    if (!parsedWitness.valid) return parsedWitness.failure;
  }
  if (state.acknowledgment.exists) {
    const acknowledgment = parseAcknowledgment(state.acknowledgment.value);
    if (!acknowledgment.valid) return acknowledgment.failure;
  }
  if (!state.dataset.exists) {
    return state.acknowledgment.exists || witness.exists
      ? { status: "previously-acknowledged-but-missing" }
      : { status: "never-created" };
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

function parseAcknowledgmentWitness(
  value: unknown,
):
  | { readonly valid: true; readonly value: AcknowledgmentWitnessEnvelope }
  | { readonly valid: false; readonly failure: EvidencePersistenceLoadResult } {
  if (typeof value !== "string") {
    return malformed("Evidence acknowledgment witness must be a JSON string.");
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(value);
  } catch (error) {
    return malformed(
      `Evidence acknowledgment witness is not valid JSON: ${errorMessage(error)}`,
    );
  }
  if (
    !isRecord(decoded) ||
    !hasExactKeys(decoded, ["format", "version"])
  ) {
    return malformed("Evidence acknowledgment witness is malformed.");
  }
  if (decoded.format !== WITNESS_FORMAT) {
    return unsupportedFormat(
      "Evidence acknowledgment witness format is unsupported.",
    );
  }
  if (!isSupportedVersionNumber(decoded.version)) {
    return malformed("Evidence acknowledgment witness version is malformed.");
  }
  if (decoded.version !== WITNESS_VERSION) {
    return unsupportedFormat(
      `Evidence acknowledgment witness version ${String(decoded.version)} is unsupported.`,
    );
  }
  return {
    valid: true,
    value: {
      format: WITNESS_FORMAT,
      version: WITNESS_VERSION,
    },
  };
}

function isValidAcknowledgment(value: unknown): boolean {
  return parseAcknowledgment(value).valid;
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

function readStoredState(database: IDBDatabase): Promise<StoredEvidenceState> {
  const transaction = database.transaction(STORE_NAME, "readonly");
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

function readAcknowledgmentWitness(database: IDBDatabase): Promise<StoredValue> {
  const transaction = database.transaction(WITNESS_STORE_NAME, "readonly");
  const completed = observeIndexedDbTransaction(transaction);
  const value = readStoredValue(
    transaction.objectStore(WITNESS_STORE_NAME),
    WITNESS_KEY,
  );
  return Promise.all([value, completed]).then(([witness, outcome]) => {
    if (outcome.status !== "committed") {
      throw new Error(
        outcome.status === "aborted"
          ? `Evidence acknowledgment witness read aborted: ${outcome.error}`
          : `Evidence acknowledgment witness read outcome is uncertain: ${outcome.error}`,
      );
    }
    return witness;
  });
}

function writeAcknowledgmentWitness(
  database: IDBDatabase,
): Promise<IndexedDbTransactionOutcome> {
  let transaction: IDBTransaction;
  try {
    transaction = database.transaction(WITNESS_STORE_NAME, "readwrite");
  } catch (error) {
    return Promise.resolve({
      status: "aborted",
      error: `Could not start acknowledgment witness transaction: ${errorMessage(error)}`,
    });
  }

  const outcome = observeIndexedDbTransaction(transaction);
  let writeError: string | undefined;
  try {
    const request = transaction.objectStore(WITNESS_STORE_NAME).put(
      JSON.stringify({
        format: WITNESS_FORMAT,
        version: WITNESS_VERSION,
      } satisfies AcknowledgmentWitnessEnvelope),
      WITNESS_KEY,
    );
    request.onerror = () => {
      writeError =
        request.error?.message ??
        "Could not persist Evidence acknowledgment witness.";
    };
  } catch (error) {
    writeError = `Could not queue Evidence acknowledgment witness: ${errorMessage(error)}`;
    abortTransaction(transaction);
  }

  return outcome.then((result) =>
    result.status === "committed" && writeError !== undefined
      ? {
          status: "uncertain",
          error: `Acknowledgment witness transaction completed after a write failure: ${writeError}`,
        }
      : result,
  );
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
    let settled = false;
    let transactionError: string | undefined;
    const settle = (outcome: IndexedDbTransactionOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      resolve(outcome);
    };
    const timeout = setTimeout(
      () =>
        settle({
          status: "uncertain",
          error: "IndexedDB transaction completion was not observed in time.",
        }),
      TRANSACTION_OUTCOME_TIMEOUT_MS,
    );
    transaction.addEventListener("complete", () => {
      settle(
        transactionError === undefined
          ? { status: "committed" }
          : { status: "uncertain", error: transactionError },
      );
    });
    transaction.addEventListener("abort", () =>
      settle({
        status: "aborted",
        error: errorMessage(
          transaction.error ?? new Error("IndexedDB transaction was aborted."),
        ),
      }),
    );
    transaction.addEventListener("error", () => {
      transactionError = errorMessage(
        transaction.error ?? new Error("IndexedDB transaction reported an error."),
      );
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

async function openEvidenceDatabases(
  factory: IDBFactory,
): Promise<EvidenceDatabases> {
  const snapshot = await openDatabase(factory, DATABASE_NAME, STORE_NAME);
  try {
    const witness = await openDatabase(
      factory,
      WITNESS_DATABASE_NAME,
      WITNESS_STORE_NAME,
    );
    return {
      snapshot,
      witness,
      close() {
        snapshot.close();
        witness.close();
      },
    };
  } catch (error) {
    snapshot.close();
    throw error;
  }
}

function openDatabase(
  factory: IDBFactory,
  databaseName: string,
  storeName: string,
): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(databaseName, DATABASE_VERSION);
    } catch (error) {
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(storeName)) {
        request.result.createObjectStore(storeName);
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
