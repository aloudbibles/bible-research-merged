/// <reference types="node" />
import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, open, readdir, readFile, rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import {
  computeFutureThemeChainLedgerRecordHashV1,
  validateFutureThemeChainLedgerRecordV1,
  replayFutureThemeChainLedgerV1,
  type FutureThemeChainLedgerRecordV1,
  type FutureThemeChainLedgerFormulaIdV1,
  type FutureThemeChainLedgerPublicationEvidenceV1,
} from "../../src/core/futureThemeChainLedger/index.js";
import {
  deriveFutureThemeChainSafePathKeysV1,
  validateFutureThemeChainPublicationIdentityV1,
  type FutureThemeChainPublicationIdentityV1,
  type FutureThemeChainPublicationManifestV1,
} from "../../src/core/futureThemeChainPublication/index.js";
import {
  assertDisposableRoot,
  assertNoSymlinksBelow,
  ensureRealDirectory,
  isExists,
  isMissing,
  optionalBytes,
} from "./disposablePublicationFilesystem.js";
import { initializeNodeSqlJs } from "../bible/initializeNodeSqlJs.js";

export type DisposableLedgerAppendStatusV1 =
  | "CREATED"
  | "ALREADY_IMPORTED"
  | "WRITER_CONFLICT"
  | "EXISTING_RECORD_CONFLICT"
  | "PUBLICATION_EVIDENCE_NOT_VERIFIED"
  | "REOPEN_FAILED";

export interface DisposableLedgerAppendResultV1 {
  readonly status: DisposableLedgerAppendStatusV1;
  readonly recordPath: string | null;
  readonly recordHash: string;
  readonly sequence: number;
  readonly bytesPreserved: boolean;
  readonly reason: string;
}

export type DisposableLedgerInterruptionPhaseV1 =
  | "BEFORE_RECORD_CREATION"
  | "DURING_TEMPORARY_WRITE"
  | "BEFORE_EXCLUSIVE_PUBLICATION"
  | "AFTER_EXCLUSIVE_PUBLICATION"
  | "BEFORE_REOPEN"
  | "AFTER_REOPEN"
  | "DURING_COMPETING_WRITER_CREATION";

export type DisposableLedgerInterruptionClassV1 =
  | "SAFE_TO_REVALIDATE"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION";

export function classifyDisposableLedgerInterruptionV1(
  phase: DisposableLedgerInterruptionPhaseV1,
): DisposableLedgerInterruptionClassV1 {
  if (phase === "BEFORE_RECORD_CREATION" ||
      phase === "DURING_TEMPORARY_WRITE") {
    return "SAFE_TO_REVALIDATE";
  }
  if (phase === "BEFORE_EXCLUSIVE_PUBLICATION" ||
      phase === "DURING_COMPETING_WRITER_CREATION") {
    return "SAFE_TO_REVALIDATE";
  }
  if (phase === "AFTER_EXCLUSIVE_PUBLICATION" ||
      phase === "BEFORE_REOPEN") {
    return "RECOVERY_REQUIRED";
  }
  return "MANUAL_INTERVENTION";
}

function sha256Bytes(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function createFutureThemeChainLedgerGenesisV1(input: {
  readonly recordId: string;
  readonly operationId: string;
  readonly publicationId: string;
  readonly formulaId: FutureThemeChainLedgerFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly createdAt: string;
}): FutureThemeChainLedgerRecordV1 {
  const base: Omit<FutureThemeChainLedgerRecordV1, "recordHash"> = Object.freeze({
    ledgerVersion: 1,
    recordId: input.recordId,
    operationId: input.operationId,
    publicationId: input.publicationId,
    formulaId: input.formulaId,
    datasetId: input.datasetId,
    revisionId: input.revisionId,
    sequence: 0,
    previousRecordHash: "0".repeat(64),
    sqliteSha256: "0".repeat(64),
    manifestSha256: "0".repeat(64),
    publicationEvidence: null,
    recordType: "GENESIS",
    createdAt: input.createdAt,
  });
  const record = Object.freeze({
    ...base,
    recordHash: "",
  }) as FutureThemeChainLedgerRecordV1;
  return Object.freeze({
    ...record,
    recordHash: computeFutureThemeChainLedgerRecordHashV1(record),
  });
}

export function createFutureThemeChainLedgerCommitV1(input: {
  readonly recordId: string;
  readonly operationId: string;
  readonly publicationId: string;
  readonly formulaId: FutureThemeChainLedgerFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly sequence: number;
  readonly previousRecordHash: string;
  readonly sqliteSha256: string;
  readonly manifestSha256: string;
  readonly createdAt: string;
}): FutureThemeChainLedgerRecordV1 {
  const base: Omit<FutureThemeChainLedgerRecordV1, "recordHash" | "publicationEvidence"> = Object.freeze({
    ledgerVersion: 1,
    recordId: input.recordId,
    operationId: input.operationId,
    publicationId: input.publicationId,
    formulaId: input.formulaId,
    datasetId: input.datasetId,
    revisionId: input.revisionId,
    sequence: input.sequence,
    previousRecordHash: input.previousRecordHash,
    sqliteSha256: input.sqliteSha256,
    manifestSha256: input.manifestSha256,
    recordType: "PUBLICATION_COMMITTED",
    createdAt: input.createdAt,
  });
  const temporary = Object.freeze({
    ...base,
    publicationEvidence: null,
    recordHash: "",
  }) as FutureThemeChainLedgerRecordV1;
  const recordHash = computeFutureThemeChainLedgerRecordHashV1(temporary);
  const record = Object.freeze({
    ...base,
    publicationEvidence: null,
    recordHash,
  });
  return record;
}

export interface VerifiedDisposableLedgerCommitResultV1 {
  readonly confirmedRecord: FutureThemeChainLedgerRecordV1;
  readonly evidence: FutureThemeChainLedgerPublicationEvidenceV1;
  readonly sqliteSha256: string;
  readonly manifestSha256: string;
}

export async function verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(
  disposableRoot: string,
  repositoryRoot: string,
  proposedRecord: FutureThemeChainLedgerRecordV1,
): Promise<VerifiedDisposableLedgerCommitResultV1 | null> {
  if (proposedRecord.recordType !== "PUBLICATION_COMMITTED") return null;
  const root = await assertDisposableRoot(resolve(disposableRoot), resolve(repositoryRoot));
  const identity: FutureThemeChainPublicationIdentityV1 = {
    publicationId: proposedRecord.publicationId,
    formulaId: proposedRecord.formulaId,
    datasetId: proposedRecord.datasetId,
    revisionId: proposedRecord.revisionId,
    candidateSha256: proposedRecord.sqliteSha256,
    schemaVersion: 1,
    sourceIdentity: "LEDGER_DISPOSABLE_PUBLISHED_ASSET_VERIFICATION",
  };
  const identityValidation = validateFutureThemeChainPublicationIdentityV1(identity);
  if (!identityValidation.valid) return null;
  const safeKeys = deriveFutureThemeChainSafePathKeysV1(identity);
  const revisionDirectory = join(
    root,
    "publications",
    "datasets",
    safeKeys.datasetKey,
    "revisions",
    safeKeys.revisionKey,
  );
  const candidatePath = join(revisionDirectory, "candidate.sqlite");
  const manifestPath = join(revisionDirectory, "manifest.json");
  try {
    await assertNoSymlinksBelow(root, candidatePath);
    await assertNoSymlinksBelow(root, manifestPath);
  } catch {
    return null;
  }

  let candidateBytes: Uint8Array;
  let manifestBytes: Uint8Array;
  try {
    const candidateStat = await lstat(candidatePath);
    const manifestStat = await lstat(manifestPath);
    if (!candidateStat.isFile() || candidateStat.isSymbolicLink() ||
        !manifestStat.isFile() || manifestStat.isSymbolicLink()) {
      return null;
    }
    candidateBytes = await readFile(candidatePath);
    manifestBytes = await readFile(manifestPath);
  } catch (error) {
    if (isMissing(error)) return null;
    return null;
  }

  const sqliteSha256 = sha256Bytes(candidateBytes);
  const manifestSha256 = sha256Bytes(manifestBytes);
  if (sqliteSha256 !== proposedRecord.sqliteSha256 ||
      manifestSha256 !== proposedRecord.manifestSha256) {
    return null;
  }

  let manifest: FutureThemeChainPublicationManifestV1;
  try {
    manifest = JSON.parse(Buffer.from(manifestBytes).toString("utf8")) as FutureThemeChainPublicationManifestV1;
  } catch {
    return null;
  }
  if (manifest.manifestVersion !== 1 ||
      manifest.publicationStatus !== "PUBLISHED" ||
      manifest.publicationId !== proposedRecord.publicationId ||
      manifest.formulaId !== proposedRecord.formulaId ||
      manifest.datasetId !== proposedRecord.datasetId ||
      manifest.revisionId !== proposedRecord.revisionId ||
      manifest.schemaVersion !== 1 ||
      manifest.sqliteSha256 !== sqliteSha256 ||
      manifest.sourceIdentity !== "LEDGER_DISPOSABLE_PUBLISHED_ASSET_VERIFICATION") {
    return null;
  }

  try {
    const sqlJs = await initializeNodeSqlJs();
    const database = new sqlJs.Database(candidateBytes);
    try {
      const integrity = database.exec("PRAGMA integrity_check")[0]?.values[0]?.[0];
      const foreignKeys = database.exec("PRAGMA foreign_key_check")[0]?.values.length ?? 0;
      const formula = database.exec("SELECT formula_id,expression FROM future_theme_formula")[0]?.values ?? [];
      const dataset = database.exec("SELECT dataset_id,formula_id FROM future_theme_dataset")[0]?.values ?? [];
      const revision = database.exec("SELECT revision_id,dataset_id FROM future_theme_revision")[0]?.values ?? [];
      const formulaCode = proposedRecord.formulaId === "formula-translation-n-plus-644" ? "n+644" : "n+737";
      if (integrity !== "ok" || foreignKeys !== 0 ||
          formula.length !== 1 ||
          formula[0]?.[0] !== proposedRecord.formulaId ||
          formula[0]?.[1] !== formulaCode ||
          dataset.length !== 1 ||
          dataset[0]?.[0] !== proposedRecord.datasetId ||
          dataset[0]?.[1] !== proposedRecord.formulaId ||
          revision.length !== 1 ||
          revision[0]?.[0] !== proposedRecord.revisionId ||
          revision[0]?.[1] !== proposedRecord.datasetId) {
        return null;
      }
    } finally {
      database.close();
    }
  } catch {
    return null;
  }

  const evidence: FutureThemeChainLedgerPublicationEvidenceV1 = Object.freeze({
    publishedRevisionId: proposedRecord.revisionId,
    publicationId: proposedRecord.publicationId,
    formulaId: proposedRecord.formulaId,
    datasetId: proposedRecord.datasetId,
    revisionId: proposedRecord.revisionId,
    sqliteSha256,
    manifestSha256,
    publishedAssetVerified: true,
    manifestVerified: true,
    sqliteVerified: true,
    verificationMethod: "INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1",
  });
  const confirmedRecord = Object.freeze({
    ...proposedRecord,
    publicationEvidence: evidence,
    recordHash: "",
  }) as FutureThemeChainLedgerRecordV1;
  const confirmed = Object.freeze({
    ...confirmedRecord,
    recordHash: computeFutureThemeChainLedgerRecordHashV1(confirmedRecord),
  });
  if (!validateFutureThemeChainLedgerRecordV1(confirmed).valid) return null;
  return Object.freeze({
    confirmedRecord: confirmed,
    evidence,
    sqliteSha256,
    manifestSha256,
  });
}

interface DisposableLedgerLockV1 {
  readonly path: string;
  readonly ownerToken: string;
  readonly release: () => Promise<void>;
}

async function acquireLedgerLock(datasetDirectory: string): Promise<DisposableLedgerLockV1> {
  await ensureRealDirectory(datasetDirectory);
  const path = join(datasetDirectory, ".ledger.lock");
  const ownerToken = randomUUID();
  const bytes = Buffer.from(JSON.stringify({
    format: "BRMFutureThemeChainDisposableLedgerLock",
    version: 1,
    ownerToken,
    pid: process.pid,
  }) + "\n");
  try {
    const handle = await open(path, "wx");
    try {
      await handle.writeFile(bytes);
      await handle.sync();
    } finally {
      await handle.close();
    }
  } catch (error) {
    if (isExists(error)) {
      throw Object.assign(new Error("WRITER_CONFLICT"), { code: "WRITER_CONFLICT", lockPath: path });
    }
    throw error;
  }
  return {
    path,
    ownerToken,
    release: async () => {
      const bytes = await optionalBytes(path);
      if (!bytes) return;
      try {
        const value = JSON.parse(Buffer.from(bytes).toString("utf8")) as { ownerToken?: string };
        if (value.ownerToken === ownerToken) await rm(path, { force: true });
      } catch {
        // Never remove an unverified lock.
      }
    },
  };
}

function recordKey(recordId: string): string {
  return `r-${createHash("sha256").update(recordId, "utf8").digest("hex").slice(0, 16)}`;
}

async function findExistingSequence(recordsDirectory: string, sequence: number): Promise<string[]> {
  let names: string[];
  try {
    names = await readdir(recordsDirectory);
  } catch (error) {
    if (isMissing(error)) return [];
    throw error;
  }
  return names
    .filter((name) => name.startsWith(`${sequence.toString().padStart(6, "0")}-`) && name.endsWith(".json"))
    .map((name) => join(recordsDirectory, name));
}

async function readPersistedLedgerPrefixV1(
  recordsDirectory: string,
): Promise<{ readonly status: "READ" | "PARSE_FAILURE"; readonly records: readonly FutureThemeChainLedgerRecordV1[] }> {
  let names: string[];
  try {
    names = await readdir(recordsDirectory);
  } catch (error) {
    if (isMissing(error)) return { status: "READ", records: Object.freeze([]) };
    throw error;
  }
  const files = names
    .filter((name) => name.endsWith(".json"))
    .sort((left, right) => left.localeCompare(right));
  const records: FutureThemeChainLedgerRecordV1[] = [];
  for (const name of files) {
    const path = join(recordsDirectory, name);
    const stat = await lstat(path);
    if (stat.isSymbolicLink() || !stat.isFile()) {
      return { status: "PARSE_FAILURE", records: Object.freeze([]) };
    }
    try {
      const bytes = await readFile(path);
      records.push(JSON.parse(Buffer.from(bytes).toString("utf8")) as FutureThemeChainLedgerRecordV1);
    } catch {
      return { status: "PARSE_FAILURE", records: Object.freeze([]) };
    }
  }
  return { status: "READ", records: Object.freeze(records) };
}

export async function appendDisposableFutureThemeChainLedgerRecordV1(
  disposableRoot: string,
  repositoryRoot: string,
  record: FutureThemeChainLedgerRecordV1,
): Promise<DisposableLedgerAppendResultV1> {
  const root = await assertDisposableRoot(resolve(disposableRoot), resolve(repositoryRoot));
  let recordToAppend = record;
  if (record.recordType === "PUBLICATION_COMMITTED") {
    const verified = await verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(
      root,
      resolve(repositoryRoot),
      record,
    );
    if (!verified) {
      return {
        status: "PUBLICATION_EVIDENCE_NOT_VERIFIED",
        recordPath: null,
        recordHash: record.recordHash,
        sequence: record.sequence,
        bytesPreserved: true,
        reason: "PUBLICATION_EVIDENCE_NOT_VERIFIED",
      };
    }
    recordToAppend = verified.confirmedRecord;
  }
  const ledgerRoot = join(root, "ledger");
  await ensureRealDirectory(ledgerRoot);
  await ensureRealDirectory(join(ledgerRoot, "datasets"));

  const identity: FutureThemeChainPublicationIdentityV1 = {
    publicationId: recordToAppend.publicationId,
    formulaId: recordToAppend.formulaId,
    datasetId: recordToAppend.datasetId,
    revisionId: recordToAppend.revisionId,
    candidateSha256: recordToAppend.sqliteSha256,
    schemaVersion: 1,
    sourceIdentity: "LEDGER_DISPOSABLE_FEASIBILITY",
  };
  const identityValidation = validateFutureThemeChainPublicationIdentityV1(identity);
  if (!identityValidation.valid) {
    throw new Error("LEDGER_RECORD_IDENTITY_INVALID");
  }
  const safeKeys = deriveFutureThemeChainSafePathKeysV1(identity);
  const datasetDirectory = join(ledgerRoot, "datasets", safeKeys.datasetKey);
  await ensureRealDirectory(datasetDirectory);
  await assertNoSymlinksBelow(root, datasetDirectory);
  const recordsDirectory = join(datasetDirectory, "records");
  await ensureRealDirectory(recordsDirectory);
  await assertNoSymlinksBelow(root, recordsDirectory);

  let lock: DisposableLedgerLockV1;
  try {
    lock = await acquireLedgerLock(datasetDirectory);
  } catch (error) {
    if ((error as { code?: string }).code === "WRITER_CONFLICT") {
      return {
        status: "WRITER_CONFLICT",
        recordPath: null,
        recordHash: recordToAppend.recordHash,
        sequence: recordToAppend.sequence,
        bytesPreserved: true,
        reason: "INDEPENDENT_WRITER_LOCK_CONFLICT",
      };
    }
    throw error;
  }

  try {
    if (!validateFutureThemeChainLedgerRecordV1(recordToAppend).valid) {
      return {
        status: "EXISTING_RECORD_CONFLICT",
        recordPath: null,
        recordHash: recordToAppend.recordHash,
        sequence: recordToAppend.sequence,
        bytesPreserved: true,
        reason: "NEW_RECORD_VALIDATION_FAILED",
      };
    }

    const prefixRead = await readPersistedLedgerPrefixV1(recordsDirectory);
    if (prefixRead.status === "PARSE_FAILURE") {
      return {
        status: "EXISTING_RECORD_CONFLICT",
        recordPath: null,
        recordHash: recordToAppend.recordHash,
        sequence: recordToAppend.sequence,
        bytesPreserved: true,
        reason: "PERSISTED_LEDGER_CORRUPT",
      };
    }
    const prefixReplay = prefixRead.records.length === 0
      ? null
      : replayFutureThemeChainLedgerV1(prefixRead.records);
    if (prefixReplay && prefixReplay.status !== "VALID_PREFIX") {
      return {
        status: "EXISTING_RECORD_CONFLICT",
        recordPath: null,
        recordHash: recordToAppend.recordHash,
        sequence: recordToAppend.sequence,
        bytesPreserved: true,
        reason: `PERSISTED_LEDGER_${prefixReplay.status}`,
      };
    }
    const existingBeforeCombined = await findExistingSequence(recordsDirectory, recordToAppend.sequence);
    if (existingBeforeCombined.length > 0) {
      const canonicalBeforeCombined = Buffer.from(JSON.stringify(recordToAppend, null, 2) + "\n");
      for (const existingPath of existingBeforeCombined) {
        let existingBytes: Uint8Array;
        try {
          existingBytes = await readFile(existingPath);
        } catch {
          return {
            status: "EXISTING_RECORD_CONFLICT",
            recordPath: existingPath,
            recordHash: recordToAppend.recordHash,
            sequence: recordToAppend.sequence,
            bytesPreserved: true,
            reason: "EXISTING_RECORD_READ_FAILED",
          };
        }
        if (Buffer.compare(Buffer.from(existingBytes), canonicalBeforeCombined) === 0) {
          return {
            status: "ALREADY_IMPORTED",
            recordPath: existingPath,
            recordHash: recordToAppend.recordHash,
            sequence: recordToAppend.sequence,
            bytesPreserved: true,
            reason: "EXACT_EXISTING_RECORD",
          };
        }
        return {
          status: "EXISTING_RECORD_CONFLICT",
          recordPath: existingPath,
          recordHash: recordToAppend.recordHash,
          sequence: recordToAppend.sequence,
          bytesPreserved: true,
          reason: "SEQUENCE_ALREADY_HAS_DIFFERENT_RECORD",
        };
      }
    }
    const combinedReplay = replayFutureThemeChainLedgerV1([
      ...prefixRead.records,
      recordToAppend,
    ]);
    if (combinedReplay.status !== "VALID_PREFIX") {
      return {
        status: "EXISTING_RECORD_CONFLICT",
        recordPath: null,
        recordHash: recordToAppend.recordHash,
        sequence: recordToAppend.sequence,
        bytesPreserved: true,
        reason: `NEW_RECORD_${combinedReplay.status}`,
      };
    }

    const sequencePrefix = recordToAppend.sequence.toString().padStart(6, "0");
    const target = join(recordsDirectory, `${sequencePrefix}-${recordKey(recordToAppend.recordId)}.json`);
    const existingAtSequence = await findExistingSequence(recordsDirectory, recordToAppend.sequence);

    if (existingAtSequence.length > 0) {
      for (const existingPath of existingAtSequence) {
        const existingBytes = await readFile(existingPath);
        let existing: FutureThemeChainLedgerRecordV1;
        try {
          existing = JSON.parse(Buffer.from(existingBytes).toString("utf8")) as FutureThemeChainLedgerRecordV1;
        } catch {
          return {
            status: "EXISTING_RECORD_CONFLICT",
            recordPath: existingPath,
            recordHash: recordToAppend.recordHash,
            sequence: recordToAppend.sequence,
            bytesPreserved: true,
            reason: "EXISTING_RECORD_CORRUPT",
          };
        }
        if (existing.recordHash === recordToAppend.recordHash &&
            existing.recordId === recordToAppend.recordId &&
            existing.operationId === recordToAppend.operationId) {
          const canonicalBytes = Buffer.from(JSON.stringify(recordToAppend, null, 2) + "\n");
          if (Buffer.compare(existingBytes, canonicalBytes) === 0) {
            return {
              status: "ALREADY_IMPORTED",
              recordPath: existingPath,
              recordHash: recordToAppend.recordHash,
              sequence: recordToAppend.sequence,
              bytesPreserved: true,
              reason: "EXACT_EXISTING_RECORD",
            };
          }
        }
        return {
          status: "EXISTING_RECORD_CONFLICT",
          recordPath: existingPath,
          recordHash: recordToAppend.recordHash,
          sequence: recordToAppend.sequence,
          bytesPreserved: true,
          reason: "SEQUENCE_ALREADY_HAS_DIFFERENT_RECORD",
        };
      }
    }

    const canonicalBytes = Buffer.from(JSON.stringify(recordToAppend, null, 2) + "\n");
    try {
      await open(target, "wx").then(async (handle) => {
        try {
          await handle.writeFile(canonicalBytes);
          await handle.sync();
        } finally {
          await handle.close();
        }
      });
    } catch (error) {
      if (isExists(error)) {
        return {
          status: "WRITER_CONFLICT",
          recordPath: target,
          recordHash: recordToAppend.recordHash,
          sequence: recordToAppend.sequence,
          bytesPreserved: true,
          reason: "EXCLUSIVE_RECORD_CREATION_CONFLICT",
        };
      }
      throw error;
    }

    await assertNoSymlinksBelow(root, target);
    const reopened = await readFile(target);
    if (!Buffer.from(reopened).equals(canonicalBytes)) {
      return {
        status: "REOPEN_FAILED",
        recordPath: target,
        recordHash: recordToAppend.recordHash,
        sequence: recordToAppend.sequence,
        bytesPreserved: false,
        reason: "REOPEN_BYTES_DIFFER",
      };
    }
    return {
      status: "CREATED",
      recordPath: target,
      recordHash: recordToAppend.recordHash,
      sequence: recordToAppend.sequence,
      bytesPreserved: true,
      reason: "EXCLUSIVE_SYNC_REOPEN_VERIFIED",
    };
  } finally {
    await lock.release();
  }
}

export function createDisposableLedgerTemporaryRootNameV1(): string {
  return join(tmpdir(), `brm-unit-d4-${process.pid}-${randomUUID()}`);
}

export async function ensureDisposableLedgerProbeRootV1(
  repositoryRoot: string,
  prefix = "brm-unit-d4-",
): Promise<string> {
  const { mkdtemp } = await import("node:fs/promises");
  const root = await mkdtemp(join(tmpdir(), prefix));
  await lstat(root);
  await mkdir(join(root, "ledger"), { recursive: true });
  await assertDisposableRoot(root, repositoryRoot);
  return root;
}
