/// <reference types="node" />
import { createHash, randomUUID } from "node:crypto";
import { lstat, mkdir, open, rm, stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { FutureThemeChainLedgerRecordV1 } from "../../src/core/futureThemeChainLedger/index.js";
import { deriveFutureThemeChainSafePathKeysV1 } from "../../src/core/futureThemeChainPublication/index.js";

export type LedgerCrashCheckpointV1 =
  | "CRASH-01"
  | "CRASH-02"
  | "CRASH-03"
  | "CRASH-04"
  | "CRASH-05"
  | "CRASH-06"
  | "CRASH-07"
  | "CRASH-08"
  | "CRASH-09"
  | "CRASH-10";

export interface LedgerCrashWorkerInputV1 {
  readonly root: string;
  readonly repositoryRoot: string;
  readonly checkpoint: LedgerCrashCheckpointV1;
  readonly record: FutureThemeChainLedgerRecordV1;
}

interface WorkerAckV1 {
  readonly kind: "LEDGER_CRASH_ACK_V1";
  readonly checkpoint: LedgerCrashCheckpointV1;
  readonly workerFidelity: "FILESYSTEM_CRASH_PROBE_ONLY";
  readonly pid: number;
  readonly lockAcquired: boolean;
  readonly recordCreated: boolean;
  readonly recordSynced: boolean;
  readonly recordReopened: boolean;
  readonly lockReleased: boolean;
  readonly error: string | null;
}

function ack(input: LedgerCrashWorkerInputV1, state: {
  readonly lockAcquired: boolean;
  readonly recordCreated: boolean;
  readonly recordSynced: boolean;
  readonly recordReopened: boolean;
  readonly lockReleased: boolean;
  readonly error?: string;
}): void {
  const result: WorkerAckV1 = Object.freeze({
    kind: "LEDGER_CRASH_ACK_V1",
    checkpoint: input.checkpoint,
    workerFidelity: "FILESYSTEM_CRASH_PROBE_ONLY",
    pid: process.pid,
    lockAcquired: state.lockAcquired,
    recordCreated: state.recordCreated,
    recordSynced: state.recordSynced,
    recordReopened: state.recordReopened,
    lockReleased: state.lockReleased,
    error: state.error ?? null,
  });
  process.stdout.write(JSON.stringify(result) + "\n");
}

async function isDisposableRoot(root: string, repositoryRoot: string): Promise<void> {
  const resolvedRoot = resolve(root);
  const resolvedRepository = resolve(repositoryRoot);
  if (resolvedRoot === resolvedRepository || resolvedRoot.startsWith(resolvedRepository + "\\")) {
    throw new Error("WORKER_REPOSITORY_ROOT_REJECTED");
  }
  const value = await lstat(resolvedRoot);
  if (value.isSymbolicLink() || !value.isDirectory()) throw new Error("WORKER_DISPOSABLE_ROOT_INVALID");
}

async function acquireWorkerLock(lockPath: string): Promise<boolean> {
  const ownerToken = randomUUID();
  try {
    const handle = await open(lockPath, "wx");
    try {
      await handle.writeFile(Buffer.from(JSON.stringify({
        format: "BRMFutureThemeChainDisposableLedgerLock",
        version: 1,
        ownerToken,
        pid: process.pid,
      }) + "\n"));
      await handle.sync();
    } finally {
      await handle.close();
    }
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw error;
  }
}

async function releaseWorkerLock(lockPath: string): Promise<boolean> {
  try {
    await rm(lockPath, { force: true });
    return true;
  } catch {
    return false;
  }
}

async function run(input: LedgerCrashWorkerInputV1): Promise<void> {
  await isDisposableRoot(input.root, input.repositoryRoot);
  const keys = deriveFutureThemeChatSafeKeys(input.record);
  const datasetDirectory = join(input.root, "ledger", "datasets", keys.datasetKey);
  const recordsDirectory = join(datasetDirectory, "records");
  await mkdir(recordsDirectory, { recursive: true });
  const lockPath = join(datasetDirectory, ".ledger.lock");
  const sequence = input.record.sequence.toString().padStart(6, "0");
  const recordKey = `r-${createHash("sha256").update(input.record.recordId, "utf8").digest("hex").slice(0, 16)}`;
  const target = join(recordsDirectory, `${sequence}-${recordKey}.json`);

  if (input.checkpoint === "CRASH-01") {
    ack(input, { lockAcquired: false, recordCreated: false, recordSynced: false, recordReopened: false, lockReleased: false });
  } else {
    const lockAcquired = await acquireWorkerLock(lockPath);
    if (!lockAcquired) {
      ack(input, { lockAcquired: false, recordCreated: false, recordSynced: false, recordReopened: false, lockReleased: false, error: "WRITER_LOCK_CONFLICT" });
    } else if (input.checkpoint === "CRASH-02") {
      ack(input, { lockAcquired: true, recordCreated: false, recordSynced: false, recordReopened: false, lockReleased: false });
    } else if (input.checkpoint === "CRASH-03") {
      ack(input, { lockAcquired: true, recordCreated: false, recordSynced: false, recordReopened: false, lockReleased: false });
    } else {
      const canonical = Buffer.from(JSON.stringify(input.record, null, 2) + "\n");
      if (input.checkpoint === "CRASH-04") {
        const handle = await open(target, "wx");
        await handle.close();
        ack(input, { lockAcquired: true, recordCreated: true, recordSynced: false, recordReopened: false, lockReleased: false });
      } else if (input.checkpoint === "CRASH-05") {
        const handle = await open(target, "wx");
        try {
          await handle.write(canonical.subarray(0, Math.max(1, Math.floor(canonical.length / 3))));
          await handle.sync();
        } finally {
          await handle.close();
        }
        ack(input, { lockAcquired: true, recordCreated: true, recordSynced: true, recordReopened: false, lockReleased: false });
      } else {
        const handle = await open(target, "wx");
        let recordCreated = true;
        try {
          await handle.writeFile(canonical);
          if (input.checkpoint === "CRASH-06" ||
                     input.checkpoint === "CRASH-07" ||
                     input.checkpoint === "CRASH-08" ||
                     input.checkpoint === "CRASH-09" ||
                     input.checkpoint === "CRASH-10") {
            await handle.sync();
          }
        } finally {
          await handle.close();
        }

        let recordSynced = input.checkpoint !== "CRASH-04";
        let recordReopened = false;
        if (input.checkpoint === "CRASH-07") {
          recordSynced = true;
          ack(input, { lockAcquired: true, recordCreated, recordSynced, recordReopened, lockReleased: false });
        } else if (input.checkpoint === "CRASH-08") {
          const reopened = await stat(target);
          recordReopened = reopened.isFile();
          ack(input, { lockAcquired: true, recordCreated, recordSynced, recordReopened, lockReleased: false });
        } else if (input.checkpoint === "CRASH-09") {
          ack(input, { lockAcquired: true, recordCreated, recordSynced, recordReopened, lockReleased: false });
        } else if (input.checkpoint === "CRASH-10") {
          const lockReleased = await releaseWorkerLock(lockPath);
          ack(input, { lockAcquired: true, recordCreated, recordSynced, recordReopened, lockReleased });
        } else {
          ack(input, { lockAcquired: true, recordCreated, recordSynced, recordReopened, lockReleased: false });
        }
      }
    }
  }

  setInterval(() => {}, 1000);
}

function deriveFutureThemeChatSafeKeys(record: FutureThemeChainLedgerRecordV1): { datasetKey: string } {
  return deriveFutureThemeChainSafePathKeysV1({
    datasetId: record.datasetId,
    revisionId: record.revisionId,
  });
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/disposableLedgerCrashWorker.ts") ||
    process.argv[1]?.replaceAll("\\", "/").endsWith("/vite-node.mjs")) {
  const raw = process.argv.at(-1);
  try {
    if (!raw) throw new Error("WORKER_INPUT_REQUIRED");
    const input = JSON.parse(raw) as LedgerCrashWorkerInputV1;
    void run(input).catch((error) => {
      process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
      process.exitCode = 1;
    });
  } catch (error) {
    process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
    process.exitCode = 1;
  }
}
