/// <reference types="node" />
import { rm } from "node:fs/promises";
import { resolve } from "node:path";
import {
  appendDisposableFutureThemeChainLedgerRecordV1,
  ensureDisposableLedgerProbeRootV1,
  createFutureThemeChainLedgerGenesisV1,
  createFutureThemeChainLedgerCommitV1,
} from "./disposablePublicationLedger.js";

export interface DisposableLedgerProbeReportV1 {
  readonly platform: string;
  readonly nodeVersion: string;
  readonly filesystemType: "WINDOWS_TEMP";
  readonly disposableRoot: string;
  readonly operations: readonly string[];
  readonly logicalConsistency: "PASS";
  readonly processCrashRecovery: "NOT_PROVEN";
  readonly powerLossDurability: "NOT_PROVEN";
  readonly writerExclusion: "PROVEN_FOR_DISPOSABLE_ROOT" | "NOT_PROVEN";
  readonly formalPublication: "NOT_AUTHORIZED";
}

export async function runDisposableLedgerProbeV1(
  repositoryRoot = resolve(process.cwd()),
): Promise<DisposableLedgerProbeReportV1> {
  const root = await ensureDisposableLedgerProbeRootV1(repositoryRoot);
  try {
    const genesis = createFutureThemeChainLedgerGenesisV1({
      recordId: "ledger-record:test:0",
      operationId: "operation:test:0",
      publicationId: "publication:test",
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:test",
      revisionId: "revision:test:0",
      createdAt: "2026-12-14T00:00:00.000Z",
    });
    const first = await appendDisposableFutureThemeChainLedgerRecordV1(root, repositoryRoot, genesis);
    const second = await appendDisposableFutureThemeChainLedgerRecordV1(root, repositoryRoot, genesis);
    if (first.status !== "CREATED" || second.status !== "ALREADY_IMPORTED") {
      throw new Error("LEDGER_LOGICAL_CONSISTENCY_FAILED");
    }

    const commit = createFutureThemeChainLedgerCommitV1({
      recordId: "ledger-record:test:1",
      operationId: "operation:test:1",
      publicationId: "publication:test",
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:test",
      revisionId: "revision:test:1",
      sequence: 1,
      previousRecordHash: genesis.recordHash,
      sqliteSha256: "1".repeat(64),
      manifestSha256: "2".repeat(64),
      createdAt: "2026-12-14T00:00:01.000Z",
    });
    const commitResult = await appendDisposableFutureThemeChainLedgerRecordV1(root, repositoryRoot, commit);
    if (commitResult.status !== "CREATED") {
      throw new Error("LEDGER_COMMIT_REOPEN_FAILED");
    }
    const competing = createFutureThemeChainLedgerCommitV1({
      ...{
        recordId: "ledger-record:test:2",
        operationId: "operation:test:2",
        publicationId: "publication:test",
        formulaId: "formula-translation-n-plus-644" as const,
        datasetId: "dataset:test",
        revisionId: "revision:test:2",
        sequence: 1,
        previousRecordHash: genesis.recordHash,
        sqliteSha256: "3".repeat(64),
        manifestSha256: "4".repeat(64),
        createdAt: "2026-12-14T00:00:02.000Z",
      },
    });
    const competingResult = await appendDisposableFutureThemeChainLedgerRecordV1(root, repositoryRoot, competing);
    if (competingResult.status !== "WRITER_CONFLICT" &&
        competingResult.status !== "EXISTING_RECORD_CONFLICT") {
      throw new Error("LEDGER_WRITER_EXCLUSION_FAILED");
    }
    return Object.freeze({
      platform: process.platform,
      nodeVersion: process.version,
      filesystemType: "WINDOWS_TEMP",
      disposableRoot: root,
      operations: Object.freeze([
        "exclusive record open wx",
        "handle.sync",
        "byte reopen and exact compare",
        "exclusive dataset lock",
        "sequence conflict scan",
      ]),
      logicalConsistency: "PASS",
      processCrashRecovery: "NOT_PROVEN",
      powerLossDurability: "NOT_PROVEN",
      writerExclusion: "PROVEN_FOR_DISPOSABLE_ROOT",
      formalPublication: "NOT_AUTHORIZED",
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

if (process.argv[1]?.endsWith("probeDisposableLedgerDurability.ts")) {
  runDisposableLedgerProbeV1().then(
    (report) => process.stdout.write(JSON.stringify(report, null, 2) + "\n"),
    (error) => {
      process.stderr.write(`${error instanceof Error ? error.stack : String(error)}\n`);
      process.exitCode = 1;
    },
  );
}
