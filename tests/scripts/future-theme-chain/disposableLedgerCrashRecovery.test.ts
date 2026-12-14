/// <reference types="node" />
import { mkdtemp, mkdir, rm, readFile, readdir, writeFile, lstat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  appendDisposableFutureThemeChainLedgerRecordV1,
  createFutureThemeChainLedgerCommitV1,
  createFutureThemeChainLedgerGenesisV1,
} from "../../../scripts/future-theme-chain/disposablePublicationLedger.js";
import type { LedgerCrashCheckpointV1 } from "../../../scripts/future-theme-chain/disposableLedgerCrashWorker.js";
import { runOwnedLedgerCrashProbeV1, runDisposableLedgerCrashRecoveryWindowsProbeV1 } from "../../../scripts/future-theme-chain/probeDisposableLedgerCrashRecovery.js";
import { inspectDisposableLedgerAfterCrashV1 } from "../../../scripts/future-theme-chain/inspectDisposableLedgerAfterCrash.js";
import { deriveFutureThemeChainSafePathKeysV1 } from "../../../src/core/futureThemeChainPublication/index.js";
import { computeFutureThemeChainLedgerRecordHashV1 } from "../../../src/core/futureThemeChainLedger/index.js";

const repositoryRoot = resolve(process.cwd());
const roots: string[] = [];

async function root(prefix = "brm-unit-d5-"): Promise<string> {
  const value = await mkdtemp(join(tmpdir(), prefix));
  roots.push(value);
  return value;
}

function genesis(recordId = "ledger-record:d5-genesis") {
  return createFutureThemeChainLedgerGenesisV1({
    recordId,
    operationId: "operation:d5-genesis",
    publicationId: "publication:d5-synthetic",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:d5-synthetic",
    revisionId: "revision:d5-genesis",
    createdAt: "2026-12-14T00:00:00.000Z",
  });
}

function commit(sequence = 1, recordId = "ledger-record:d5-synthetic") {
  const g = genesis();
  const proposed = createFutureThemeChainLedgerCommitV1({
    recordId,
    operationId: "operation:d5-synthetic",
    publicationId: "publication:d5-synthetic",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:d5-synthetic",
    revisionId: "revision:d5-synthetic",
    sequence,
    previousRecordHash: g.recordHash,
    sqliteSha256: "1".repeat(64),
    manifestSha256: "2".repeat(64),
    createdAt: "2026-12-14T00:00:01.000Z",
  });
  const evidence = Object.freeze({
    publishedRevisionId: "revision:d5-synthetic",
    publicationId: "publication:d5-synthetic",
    formulaId: "formula-translation-n-plus-644" as const,
    datasetId: "dataset:d5-synthetic",
    revisionId: "revision:d5-synthetic",
    sqliteSha256: "1".repeat(64),
    manifestSha256: "2".repeat(64),
    publishedAssetVerified: true,
    manifestVerified: true,
    sqliteVerified: true,
    verificationMethod: "INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1" as const,
  });
  const withEvidence = Object.freeze({
    ...proposed,
    publicationEvidence: evidence,
    recordHash: "",
  });
  return Object.freeze({
    ...withEvidence,
    recordHash: computeFutureThemeChainLedgerRecordHashV1(withEvidence),
  });
}

async function recordDirectory(disposable: string): Promise<string> {
  const keys = deriveFutureThemeChainSafePathKeysV1({
    datasetId: "dataset:d5-synthetic",
    revisionId: "revision:d5-synthetic",
  });
  const directory = join(disposable, "ledger", "datasets", keys.datasetKey, "records");
  await mkdir(directory, { recursive: true });
  return directory;
}

async function fullInventory(root: string): Promise<readonly {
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
    for (const name of await readdir(directory)) {
      const path = join(directory, name);
      const stat = await lstat(path);
      if (stat.isSymbolicLink()) continue;
      if (stat.isDirectory()) await walk(path);
      else if (stat.isFile()) {
        const bytes = await readFile(path);
        result.push(Object.freeze({
          relativePath: path.slice(root.length).replaceAll("\\", "/").replace(/^[/]/, ""),
          fileType: "file",
          byteLength: bytes.length,
          sha256: createHash("sha256").update(bytes).digest("hex"),
        }));
      }
    }
  }
  await walk(root);
  return Object.freeze(result.sort((left, right) => left.relativePath.localeCompare(right.relativePath)));
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((value) => rm(value, { recursive: true, force: true })));
});

describe("UNIT-D5 ledger process-crash recovery feasibility", () => {
  const checkpoints: readonly LedgerCrashCheckpointV1[] = [
    "CRASH-01", "CRASH-02", "CRASH-03", "CRASH-04",
    "CRASH-05", "CRASH-06", "CRASH-07", "CRASH-08",
    "CRASH-09", "CRASH-10",
  ];

  for (const checkpoint of checkpoints) {
    it(`CASE-${checkpoint.slice(-2)} owns one child and reaches ${checkpoint}`, async () => {
      const result = await runOwnedLedgerCrashProbeV1({
        repositoryRoot,
        checkpoint,
        record: commit(),
      });
      roots.push(result.inspection.root);
      expect(result.ack).toBe(true);
      expect(result.ackCheckpoint).toBe(checkpoint);
      expect(result.childPid).toBeGreaterThan(0);
      expect(result.workerFidelity).toBe("FILESYSTEM_CRASH_PROBE_ONLY");
      expect(result.workerFidelity).not.toBe("REAL_D4_DISPOSABLE_LEDGER_ADAPTER");
      expect(result.exitStatus).toBeNull();
      expect(result.exitSignal).toBe("SIGKILL");
      expect(result.afterInventory.length).toBeGreaterThanOrEqual(result.beforeInventory.length);
    });
  }

  it("CASE-11 valid existing prefix is preserved", async () => {
    const disposable = await root();
    const g = genesis();
    expect((await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g)).status).toBe("CREATED");
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.replay.status).toBe("VALID_PREFIX");
    expect(inspection.derivedCurrent.status).toBe("UNINITIALIZED");
  });

  it("CASE-12 partial record is rejected", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const directory = await recordDirectory(disposable);
    await writeFile(join(directory, "000001-partial.json"), "{truncated");
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.recoveryStatus).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-13 corrupt record is rejected", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const directory = await recordDirectory(disposable);
    const c = { ...commit(), recordHash: "f".repeat(64) };
    await writeFile(join(directory, "000001-corrupt.json"), JSON.stringify(c, null, 2) + "\n");
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.recoveryStatus).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-14 lock residue is retained", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const keys = deriveFutureThemeChainSafePathKeysV1({
      datasetId: "dataset:d5-synthetic",
      revisionId: "revision:d5-synthetic",
    });
    const datasetDirectory = join(disposable, "ledger", "datasets", keys.datasetKey);
    await mkdir(datasetDirectory, { recursive: true });
    await writeFile(join(datasetDirectory, ".ledger.lock"), JSON.stringify({
      format: "BRMFutureThemeChainDisposableLedgerLock",
      version: 1,
      ownerToken: "synthetic-residue",
      pid: 999999,
    }) + "\n");
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.lockResidue).toBe(true);
    expect(inspection.recoveryStatus).toBe("LOCK_RESIDUE");
  });

  it("CASE-15 unknown evidence fails closed", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const directory = await recordDirectory(disposable);
    await writeFile(join(directory, "000001-unknown.json"), JSON.stringify(commit(), null, 2) + "\n");
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.publishedEvidenceStatus).toBe("MISMATCH");
    expect(inspection.derivedCurrent.status).toBe("RECOVERY_REQUIRED");
    expect(inspection.derivedCurrent.reason).toBe("VERIFIED_PUBLICATION_EVIDENCE_REQUIRED");
    expect(inspection.recoveryStatus).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-15 synthetic evidence cannot authorize Derived Current", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const c = commit();
    expect(c.publicationEvidence?.publishedAssetVerified).toBe(true);
    expect(c.publicationEvidence?.verificationMethod).toBe("INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1");
    const directory = await recordDirectory(disposable);
    await writeFile(join(directory, "000001-synthetic.json"), JSON.stringify(c, null, 2) + "\n");
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.publishedEvidenceStatus).toBe("MISMATCH");
    expect(inspection.derivedCurrent.status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-16 published evidence mismatch fails closed", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const directory = await recordDirectory(disposable);
    const c = commit();
    await writeFile(join(directory, "000001-mismatch.json"), JSON.stringify(c, null, 2) + "\n");
    const keys = deriveFutureThemeChainSafePathKeysV1({
      datasetId: "dataset:d5-synthetic",
      revisionId: "revision:d5-synthetic",
    });
    const revisionDirectory = join(disposable, "publications", "datasets", keys.datasetKey, "revisions", keys.revisionKey);
    await mkdir(revisionDirectory, { recursive: true });
    await writeFile(join(revisionDirectory, "candidate.sqlite"), Buffer.from("different-synthetic-sqlite"));
    await writeFile(join(revisionDirectory, "manifest.json"), Buffer.from("{\"different\":true}\n"));
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.recoveryStatus).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-17 incomplete Ledger never derives Current", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.derivedCurrent.status).toBe("UNINITIALIZED");

    const corrupt = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(corrupt, repositoryRoot, genesis());
    const directory = await recordDirectory(corrupt);
    await writeFile(join(directory, "000001-corrupt.json"), JSON.stringify({
      ...commit(),
      recordHash: "f".repeat(64),
    }, null, 2) + "\n");
    const corruptInspection = await inspectDisposableLedgerAfterCrashV1(corrupt, repositoryRoot);
    expect(corruptInspection.replay.status).toBe("CORRUPT_RECORD");
    expect(corruptInspection.recoveryStatus).toBe("RECOVERY_REQUIRED");
    expect(corruptInspection.derivedCurrent.status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-18 Ledger fork requires manual intervention", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const directory = await recordDirectory(disposable);
    await writeFile(join(directory, "000001-fork-a.json"), JSON.stringify(commit(1, "ledger-record:fork-a"), null, 2) + "\n");
    await writeFile(join(directory, "000001-fork-b.json"), JSON.stringify(commit(1, "ledger-record:fork-b"), null, 2) + "\n");
    const inspection = await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(inspection.replay.status).toBe("FORK_DETECTED");
    expect(inspection.recoveryStatus).toBe("FORK_DETECTED");
    expect(inspection.derivedCurrent.status).toBe("MANUAL_INTERVENTION");
  });

  it("CASE-19 inspector performs no writes", async () => {
    const disposable = await root();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis());
    const before = await fullInventory(disposable);
    await inspectDisposableLedgerAfterCrashV1(disposable, repositoryRoot);
    expect(await fullInventory(disposable)).toEqual(before);
  });

  it("CASE-20 same checkpoint replay is deterministic", async () => {
    const first = await runOwnedLedgerCrashProbeV1({ repositoryRoot, checkpoint: "CRASH-06", record: commit() });
    roots.push(first.inspection.root);
    const second = await runOwnedLedgerCrashProbeV1({ repositoryRoot, checkpoint: "CRASH-06", record: commit() });
    roots.push(second.inspection.root);
    expect(first.deterministicKey).toBe(second.deterministicKey);
  }, 15_000);

  it("bounded Windows crash probe completes and remains non-production", async () => {
    const report = await runDisposableLedgerCrashRecoveryWindowsProbeV1(repositoryRoot);
    expect(report.kind).toBe("DISPOSABLE_LEDGER_CRASH_RECOVERY_WINDOWS_PROBE_V1");
    expect(report.checkpoint).toBe("CRASH-05");
    expect(report.processCrashRecovery).toBe("BOUNDED_PROCESS_CRASH_PROVEN");
    expect(report.powerLossDurability).toBe("NOT_PROVEN");
    expect(report.formalPublication).toBe("NOT_AUTHORIZED");
  });
});
