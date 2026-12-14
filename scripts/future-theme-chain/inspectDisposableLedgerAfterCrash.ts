/// <reference types="node" />
import { createHash } from "node:crypto";
import { lstat, readFile, readdir } from "node:fs/promises";
import { basename, join, resolve, sep } from "node:path";
import {
  deriveFutureThemeChainCurrentV1,
  replayFutureThemeChainLedgerV1,
  type FutureThemeChainLedgerDerivedCurrentV1,
  type FutureThemeChainLedgerPublicationEvidenceV1,
  type FutureThemeChainLedgerRecordV1,
  type FutureThemeChainLedgerReplayResultV1,
} from "../../src/core/futureThemeChainLedger/index.js";
import { verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1 } from "./disposablePublicationLedger.js";

export type LedgerFileStatusV1 = "FILE_ABSENT" | "FILE_PRESENT_UNVERIFIED" | "FILE_VALID" | "FILE_INVALID" | "FILE_UNKNOWN";
export type LedgerRecoveryStatusV1 =
  | "VALID_PREFIX"
  | "INCOMPLETE_TAIL"
  | "CORRUPT_RECORD"
  | "SEQUENCE_CONFLICT"
  | "HASH_CHAIN_CONFLICT"
  | "FORK_DETECTED"
  | "LOCK_RESIDUE"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION";

export interface LedgerRecordInventoryV1 {
  readonly relativePath: string;
  readonly fileType: "LEDGER_RECORD" | "WRITER_LOCK" | "PUBLICATION_EVIDENCE";
  readonly status: LedgerFileStatusV1;
  readonly byteLength: number;
  readonly sha256: string;
  readonly recordSequence: number | null;
  readonly recordHash: string | null;
  readonly previousRecordHash: string | null;
  readonly error: string | null;
}

export interface DisposableLedgerInspectionV1 {
  readonly kind: "DISPOSABLE_LEDGER_CRASH_INSPECTION_V1";
  readonly root: string;
  readonly recoveryStatus: LedgerRecoveryStatusV1;
  readonly replay: FutureThemeChainLedgerReplayResultV1;
  readonly derivedCurrent: FutureThemeChainLedgerDerivedCurrentV1;
  readonly inventory: readonly LedgerRecordInventoryV1[];
  readonly lockResidue: boolean;
  readonly publishedEvidenceStatus: "NOT_APPLICABLE" | "VALID" | "MISMATCH" | "UNKNOWN";
  readonly reason: string;
  readonly processCrashRecovery: "PROVEN_FOR_BOUNDED_PROCESS_CRASH" | "NOT_PROVEN";
  readonly powerLossDurability: "NOT_PROVEN";
}

function sha256Bytes(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function walkFiles(root: string, directory: string, output: string[]): Promise<void> {
  let names: string[];
  try {
    names = await readdir(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
    throw error;
  }
  for (const name of names) {
    const path = join(directory, name);
    const stat = await lstat(path);
    if (stat.isSymbolicLink()) continue;
    if (stat.isDirectory()) await walkFiles(root, path, output);
    else if (stat.isFile()) output.push(path);
  }
}

function inventoryStatusFromReplay(replay: FutureThemeChainLedgerReplayResultV1): LedgerRecoveryStatusV1 {
  if (replay.status === "VALID_PREFIX") return "VALID_PREFIX";
  if (replay.status === "INCOMPLETE_TAIL") return "INCOMPLETE_TAIL";
  if (replay.status === "CORRUPT_RECORD") return "CORRUPT_RECORD";
  if (replay.status === "SEQUENCE_CONFLICT") return "SEQUENCE_CONFLICT";
  if (replay.status === "HASH_CHAIN_CONFLICT") return "HASH_CHAIN_CONFLICT";
  return "FORK_DETECTED";
}

export async function inspectDisposableLedgerAfterCrashV1(
  disposableRootInput: string,
  repositoryRootInput: string,
): Promise<DisposableLedgerInspectionV1> {
  const root = resolve(disposableRootInput);
  const repositoryRoot = resolve(repositoryRootInput);
  if (root === repositoryRoot || root.startsWith(repositoryRoot + sep)) {
    throw new Error("INSPECTOR_REPOSITORY_ROOT_REJECTED");
  }
  const ledgerDirectory = join(root, "ledger");
  const paths: string[] = [];
  await walkFiles(root, ledgerDirectory, paths);

  const inventory: LedgerRecordInventoryV1[] = [];
  const records: { readonly path: string; readonly record: FutureThemeChainLedgerRecordV1 }[] = [];
  let lockResidue = false;
  let corruptTail = false;

  for (const path of paths.sort((left, right) => left.localeCompare(right))) {
    const relativePath = path.slice(root.length).replaceAll("\\", "/").replace(/^[/]/, "");
    const stat = await lstat(path);
    const bytes = await readFile(path);
    const sha256 = sha256Bytes(bytes);
    const isLock = basename(path) === ".ledger.lock";
    if (isLock) {
      lockResidue = true;
      let pid: number | null = null;
      try {
        const parsed = JSON.parse(Buffer.from(bytes).toString("utf8")) as { pid?: unknown };
        pid = typeof parsed.pid === "number" ? parsed.pid : null;
      } catch {
        pid = null;
      }
      inventory.push(Object.freeze({
        relativePath,
        fileType: "WRITER_LOCK",
        status: "FILE_PRESENT_UNVERIFIED",
        byteLength: stat.size,
        sha256,
        recordSequence: null,
        recordHash: null,
        previousRecordHash: null,
        error: pid === null ? "LOCK_OWNER_UNVERIFIED" : `LOCK_OWNER_PID_${pid}`,
      }));
      continue;
    }
    if (!path.endsWith(".json")) continue;
    let record: FutureThemeChainLedgerRecordV1 | null = null;
    let parseError: string | null = null;
    try {
      record = JSON.parse(Buffer.from(bytes).toString("utf8")) as FutureThemeChainLedgerRecordV1;
      records.push({ path, record });
    } catch {
      corruptTail = true;
      parseError = "JSON_PARSE_FAILURE";
    }
    inventory.push(Object.freeze({
      relativePath,
      fileType: "LEDGER_RECORD",
      status: record ? "FILE_PRESENT_UNVERIFIED" : "FILE_INVALID",
      byteLength: stat.size,
      sha256,
      recordSequence: record?.sequence ?? null,
      recordHash: record?.recordHash ?? null,
      previousRecordHash: record?.previousRecordHash ?? null,
      error: parseError,
    }));
  }

  const ordered = records
    .sort((left, right) => {
      const sequenceDifference = (left.record.sequence ?? -1) - (right.record.sequence ?? -1);
      if (sequenceDifference !== 0) return sequenceDifference;
      return left.path.localeCompare(right.path);
    })
    .map((item) => item.record);
  const replay = replayFutureThemeChainLedgerV1(ordered);

  const verifiedEvidence: FutureThemeChainLedgerPublicationEvidenceV1[] = [];
  for (const commit of replay.validPrefix.filter((record) => record.recordType === "PUBLICATION_COMMITTED")) {
    const verified = await verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(root, repositoryRoot, commit);
    if (verified) verifiedEvidence.push(verified.evidence);
  }
  const derivedCurrent = replay.status === "VALID_PREFIX"
    ? deriveFutureThemeChainCurrentV1(replay, verifiedEvidence)
    : deriveFutureThemeChainCurrentV1(replay, []);

  let publishedEvidenceStatus: DisposableLedgerInspectionV1["publishedEvidenceStatus"] = "NOT_APPLICABLE";
  if (replay.validPrefix.some((record) => record.recordType === "PUBLICATION_COMMITTED")) {
    const commits = replay.validPrefix.filter((record) => record.recordType === "PUBLICATION_COMMITTED");
    publishedEvidenceStatus = commits.length === verifiedEvidence.length ? "VALID" : "MISMATCH";
  }
  const finalInventory = inventory.map((item) => {
    if (item.fileType !== "LEDGER_RECORD" || item.status === "FILE_INVALID") return item;
    const validRecord = replay.validPrefix.some((record) => record.recordHash === item.recordHash);
    return Object.freeze({
      ...item,
      status: validRecord ? "FILE_VALID" as const : "FILE_INVALID" as const,
    });
  });

  let recoveryStatus: LedgerRecoveryStatusV1 = inventoryStatusFromReplay(replay);
  let reason = replay.reason;
  if (replay.status === "FORK_DETECTED") {
    recoveryStatus = "FORK_DETECTED";
    reason = replay.reason;
  } else if (replay.status === "CORRUPT_RECORD") {
    recoveryStatus = "RECOVERY_REQUIRED";
    reason = "CORRUPT_LEDGER_RECORD_RECOVERY_REQUIRED";
  } else if (replay.status === "SEQUENCE_CONFLICT") {
    recoveryStatus = "SEQUENCE_CONFLICT";
    reason = replay.reason;
  } else if (replay.status === "HASH_CHAIN_CONFLICT") {
    recoveryStatus = "HASH_CHAIN_CONFLICT";
    reason = replay.reason;
  } else if (replay.status === "INCOMPLETE_TAIL") {
    if (replay.reason === "NO_LEDGER_RECORDS") {
      recoveryStatus = "INCOMPLETE_TAIL";
      reason = replay.reason;
    } else {
      recoveryStatus = "RECOVERY_REQUIRED";
      reason = "INCOMPLETE_LEDGER_RECOVERY_REQUIRED";
    }
  } else if (corruptTail) {
    recoveryStatus = "RECOVERY_REQUIRED";
    reason = "PARTIAL_OR_CORRUPT_RECORD_FILE_RECOVERY_REQUIRED";
  } else if (replay.status === "VALID_PREFIX" && lockResidue) {
    recoveryStatus = "LOCK_RESIDUE";
    reason = "WRITER_LOCK_RESIDUE_REQUIRES_MANUAL_RECOVERY";
  } else if (derivedCurrent.status === "RECOVERY_REQUIRED") {
    recoveryStatus = "RECOVERY_REQUIRED";
    reason = derivedCurrent.reason;
  } else if (derivedCurrent.status === "MANUAL_INTERVENTION") {
    recoveryStatus = "MANUAL_INTERVENTION";
    reason = derivedCurrent.reason;
  }
  if ((publishedEvidenceStatus === "MISMATCH" || publishedEvidenceStatus === "UNKNOWN") &&
      replay.status !== "FORK_DETECTED" &&
      derivedCurrent.status !== "MANUAL_INTERVENTION") {
    recoveryStatus = "RECOVERY_REQUIRED";
    reason = "PUBLISHED_EVIDENCE_UNKNOWN_OR_MISMATCH";
  }

  return Object.freeze({
    kind: "DISPOSABLE_LEDGER_CRASH_INSPECTION_V1",
    root,
    recoveryStatus,
    replay,
    derivedCurrent,
    inventory: Object.freeze(finalInventory),
    lockResidue,
    publishedEvidenceStatus,
    reason,
    processCrashRecovery: "NOT_PROVEN",
    powerLossDurability: "NOT_PROVEN",
  });
}
