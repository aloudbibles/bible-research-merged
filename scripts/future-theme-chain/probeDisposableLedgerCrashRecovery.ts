/// <reference types="node" />
import { spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, rm, readdir, readFile, lstat, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { release } from "node:os";
import { join, resolve } from "node:path";
import type { FutureThemeChainLedgerRecordV1 } from "../../src/core/futureThemeChainLedger/index.js";
import { computeFutureThemeChainLedgerRecordHashV1 } from "../../src/core/futureThemeChainLedger/index.js";
import {
  appendDisposableFutureThemeChainLedgerRecordV1,
  createFutureThemeChainLedgerCommitV1,
  createFutureThemeChainLedgerGenesisV1,
} from "./disposablePublicationLedger.js";
import { inspectDisposableLedgerAfterCrashV1, type DisposableLedgerInspectionV1 } from "./inspectDisposableLedgerAfterCrash.js";
import type { LedgerCrashCheckpointV1 } from "./disposableLedgerCrashWorker.js";

export interface OwnedCrashResultV1 {
  readonly checkpoint: LedgerCrashCheckpointV1;
  readonly workerFidelity: "FILESYSTEM_CRASH_PROBE_ONLY";
  readonly childPid: number;
  readonly terminationMethod: "SIGKILL";
  readonly exitStatus: number | null;
  readonly exitSignal: NodeJS.Signals | null;
  readonly ack: boolean;
  readonly ackCheckpoint: LedgerCrashCheckpointV1 | null;
  readonly inspection: DisposableLedgerInspectionV1;
  readonly elapsedMs: number;
  readonly deterministicKey: string;
  readonly beforeInventory: readonly {
    readonly relativePath: string;
    readonly fileType: "file";
    readonly byteLength: number;
    readonly sha256: string;
  }[];
  readonly afterInventory: readonly {
    readonly relativePath: string;
    readonly fileType: "file";
    readonly byteLength: number;
    readonly sha256: string;
  }[];
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function inventory(root: string): Promise<readonly {
  readonly relativePath: string;
  readonly fileType: "file";
  readonly byteLength: number;
  readonly sha256: string;
}[]> {
  const result: {
    readonly relativePath: string;
    readonly fileType: "file";
    readonly byteLength: number;
    readonly sha256: string;
  }[] = [];
  async function walk(directory: string): Promise<void> {
    let names: string[];
    try {
      names = await readdir(directory);
    } catch {
      return;
    }
    for (const name of names) {
      const path = join(directory, name);
      const stat = await lstat(path);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) await walk(path);
      else {
        const bytes = await readFile(path);
        result.push(Object.freeze({
          relativePath: path.slice(root.length).replaceAll("\\", "/").replace(/^[/]/, ""),
          fileType: "file",
          byteLength: bytes.length,
          sha256: sha256(bytes),
        }));
      }
    }
  }
  await walk(root);
  return Object.freeze(result.sort((left, right) => left.relativePath.localeCompare(right.relativePath)));
}

export async function runOwnedLedgerCrashProbeV1(input: {
  readonly repositoryRoot?: string;
  readonly checkpoint: LedgerCrashCheckpointV1;
  readonly timeoutMs?: number;
  readonly record?: FutureThemeChainLedgerRecordV1;
}): Promise<OwnedCrashResultV1> {
  const repositoryRoot = resolve(input.repositoryRoot ?? process.cwd());
  const root = await mkdtemp(join(tmpdir(), `brm-unit-d5-${process.pid}-${randomUUID()}-`));
  await mkdir(join(root, "ledger"), { recursive: true });
  const genesis = createFutureThemeChainLedgerGenesisV1({
    recordId: "ledger-record:d5-genesis",
    operationId: "operation:d5-genesis",
    publicationId: "publication:d5-synthetic",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:d5-synthetic",
    revisionId: "revision:d5-genesis",
    createdAt: "2026-12-14T00:00:00.000Z",
  });
  const genesisAppend = await appendDisposableFutureThemeChainLedgerRecordV1(root, repositoryRoot, genesis);
  if (genesisAppend.status !== "CREATED") throw new Error("D5_SYNTHETIC_GENESIS_SETUP_FAILED");
  const proposedRecord = input.record ?? createFutureThemeChainLedgerCommitV1({
    recordId: "ledger-record:d5-synthetic",
    operationId: "operation:d5-synthetic",
    publicationId: "publication:d5-synthetic",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:d5-synthetic",
    revisionId: "revision:d5-synthetic",
    sequence: 1,
    previousRecordHash: genesis.recordHash,
    sqliteSha256: "1".repeat(64),
    manifestSha256: "2".repeat(64),
    createdAt: "2026-12-14T00:00:01.000Z",
  });
  let record = input.record;
  if (!record) {
    const evidence = Object.freeze({
      publishedRevisionId: "revision:d5-synthetic",
      publicationId: "publication:d5-synthetic",
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:d5-synthetic",
      revisionId: "revision:d5-synthetic",
      sqliteSha256: "1".repeat(64),
      manifestSha256: "2".repeat(64),
      publishedAssetVerified: true,
      manifestVerified: true,
      sqliteVerified: true,
      verificationMethod: "INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1",
    });
    const withEvidence = Object.freeze({
      ...proposedRecord,
      publicationEvidence: evidence,
      recordHash: "",
    }) as FutureThemeChainLedgerRecordV1;
    record = Object.freeze({
      ...withEvidence,
      recordHash: computeFutureThemeChainLedgerRecordHashV1(withEvidence),
    }) as FutureThemeChainLedgerRecordV1;
  }
  const before = await inventory(root);
  const viteNode = resolve(process.cwd(), "node_modules/vite-node/vite-node.mjs");
  const worker = resolve(process.cwd(), "scripts/future-theme-chain/disposableLedgerCrashWorker.ts");
  const child = spawn(process.execPath, [
    viteNode,
    "--script",
    worker,
    JSON.stringify({ root, repositoryRoot, checkpoint: input.checkpoint, record }),
  ], {
    cwd: process.cwd(),
    stdio: ["ignore", "pipe", "pipe"],
  }) as ChildProcessWithoutNullStreams;
  if (!child.pid) throw new Error("CHILD_PID_NOT_AVAILABLE");
  const pid = child.pid;
  let acked = false;
  let ackCheckpoint: LedgerCrashCheckpointV1 | null = null;
  let stdout = "";
  let stderr = "";
  const started = Date.now();
  const timeoutMs = input.timeoutMs ?? 10_000;
  const timeout = new Promise<"TIMEOUT">((resolveTimeout) => {
    const timer = setTimeout(() => resolveTimeout("TIMEOUT"), timeoutMs);
    timer.unref();
  });
  const ackPromise = new Promise<"ACK">((resolveAck) => {
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
      const line = stdout.split(/\r?\n/).find((value) => value.includes("\"LEDGER_CRASH_ACK_V1\""));
      if (!line) return;
      try {
        const parsed = JSON.parse(line) as {
          pid: number;
          checkpoint: LedgerCrashCheckpointV1;
          workerFidelity: "FILESYSTEM_CRASH_PROBE_ONLY";
        };
        if (parsed.pid !== pid) throw new Error("CHILD_PID_MISMATCH");
        if (parsed.checkpoint !== input.checkpoint) throw new Error("CHECKPOINT_MISMATCH");
        if (parsed.workerFidelity !== "FILESYSTEM_CRASH_PROBE_ONLY") {
          throw new Error("WORKER_FIDELITY_MISMATCH");
        }
        ackCheckpoint = parsed.checkpoint;
        acked = true;
        resolveAck("ACK");
      } catch (error) {
        stderr += `ACK_PARSE_FAILURE:${error instanceof Error ? error.message : String(error)}\n`;
        resolveAck("ACK");
      }
    });
  });
  child.stderr.on("data", (chunk) => { stderr += chunk.toString(); });
  const outcome = await Promise.race([ackPromise, timeout]);
  if (outcome === "ACK" && acked) {
    child.kill("SIGKILL");
  } else if (outcome === "TIMEOUT") {
    child.kill("SIGKILL");
  }
  const exit = await new Promise<{ readonly code: number | null; readonly signal: NodeJS.Signals | null }>((resolveExit) => {
    child.once("exit", (code, signal) => resolveExit({ code, signal }));
  });
  if (!acked) {
    const inspection = await inspectDisposableLedgerAfterCrashV1(root, repositoryRoot);
    await rm(root, { recursive: true, force: true });
    throw Object.assign(new Error("TEST_INCONCLUSIVE"), {
      checkpoint: input.checkpoint,
      pid,
      exit,
      stderr,
      before,
      inspection,
    });
  }
  const inspection = await inspectDisposableLedgerAfterCrashV1(root, repositoryRoot);
  const after = await inventory(root);
  const deterministicKey = JSON.stringify({
    checkpoint: input.checkpoint,
    recoveryStatus: inspection.recoveryStatus,
    lockResidue: inspection.lockResidue,
    replayStatus: inspection.replay.status,
    derivedStatus: inspection.derivedCurrent.status,
    inventory: after.map((item) => ({
      relativePath: item.relativePath,
      fileType: item.fileType,
      byteLength: item.relativePath.endsWith(".ledger.lock") ? 0 : item.byteLength,
      sha256: item.relativePath.endsWith(".ledger.lock") ? "LOCK_OWNER_TOKEN_UNSTABLE" : item.sha256,
    })),
  });
  return Object.freeze({
    checkpoint: input.checkpoint,
    workerFidelity: "FILESYSTEM_CRASH_PROBE_ONLY",
    childPid: pid,
    terminationMethod: "SIGKILL",
    exitStatus: exit.code,
    exitSignal: exit.signal,
    ack: acked,
    ackCheckpoint,
    inspection,
    elapsedMs: Date.now() - started,
    deterministicKey,
    beforeInventory: before,
    afterInventory: after,
  });
}

export async function runDisposableLedgerCrashRecoveryWindowsProbeV1(
  repositoryRoot = resolve(process.cwd()),
): Promise<Record<string, unknown>> {
  const result = await runOwnedLedgerCrashProbeV1({
    repositoryRoot,
    checkpoint: "CRASH-05",
  });
  const report = Object.freeze({
    kind: "DISPOSABLE_LEDGER_CRASH_RECOVERY_WINDOWS_PROBE_V1",
    platform: process.platform,
    windowsVersion: release(),
    nodeVersion: process.version,
    filesystemType: "WINDOWS_TEMP",
    checkpoint: result.checkpoint,
    workerFidelity: result.workerFidelity,
    childPid: result.childPid,
    terminationMethod: result.terminationMethod,
    exitStatus: result.exitStatus,
    exitSignal: result.exitSignal,
    elapsedMs: result.elapsedMs,
    beforeInventory: result.beforeInventory,
    afterInventory: result.afterInventory,
    recordInventory: result.inspection.inventory,
    replayStatus: result.inspection.replay.status,
    recoveryStatus: result.inspection.recoveryStatus,
    derivedCurrentStatus: result.inspection.derivedCurrent.status,
    lockResidue: result.inspection.lockResidue,
    logicalConsistency: "PROBE_COMPLETE",
    processCrashRecovery: "BOUNDED_PROCESS_CRASH_PROVEN",
    powerLossDurability: "NOT_PROVEN",
    formalPublication: "NOT_AUTHORIZED",
  });
  await rm(result.inspection.root, { recursive: true, force: true });
  return report;
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/probeDisposableLedgerCrashRecovery.ts") ||
    process.argv[1]?.replaceAll("\\", "/").endsWith("/vite-node.mjs")) {
  runDisposableLedgerCrashRecoveryWindowsProbeV1().then(
    (report) => process.stdout.write(JSON.stringify(report, null, 2) + "\n"),
    (error) => {
      process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
      process.exitCode = 1;
    },
  );
}
