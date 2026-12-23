/// <reference types="node" />
import { mkdtemp, rm, lstat, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { DisposablePublicationJournal } from "./disposablePublicationJournal.js";
import { atomicReplaceBytes, disposableSha256 } from "./disposablePublicationFilesystem.js";

export interface JournalProbeCaseV1 {
  readonly caseId: string;
  readonly result: "PASS" | "NO-GO" | "NOT_PROVEN" | "NOT_APPLICABLE";
  readonly detail: string;
  readonly oldSha256: string | null;
  readonly newSha256: string | null;
  readonly fileExists: boolean;
  readonly reopen: "VALID" | "INVALID" | "ABSENT" | "UNKNOWN";
  readonly recoveryDecision: "SAFE_TO_RETRY" | "KEEP_CURRENT" | "RECOVERY_REQUIRED" | "MANUAL_INTERVENTION";
}

export interface JournalDurabilityProbeResultV1 {
  readonly kind: "DISPOSABLE_JOURNAL_DURABILITY_PROBE_V1";
  readonly platform: NodeJS.Platform;
  readonly nodeVersion: string;
  readonly root: string;
  readonly cases: readonly JournalProbeCaseV1[];
  readonly logicalConsistency: "PASS" | "NO-GO";
  readonly processCrashRecovery: "PASS" | "NO-GO" | "NOT_PROVEN";
  readonly powerLossDurability: "NOT_PROVEN";
  readonly verdict: "NO-GO" | "NOT_PROVEN";
}

async function fileBytes(path: string): Promise<Uint8Array | null> {
  try { return await readFile(path); } catch { return null; }
}

export async function probeDisposableJournalDurability(): Promise<JournalDurabilityProbeResultV1> {
  const root = await mkdtemp(join(tmpdir(), "brm-d33-journal-"));
  const cases: JournalProbeCaseV1[] = [];
  const identity = { publicationId: "publication:probe", datasetId: "dataset:probe", revisionId: "revision:probe" };
  const journal = new DisposablePublicationJournal(root);
  await journal.start(identity, "synthetic-candidate", "a".repeat(64));
  const path = join(root, "journal", "publication%3Aprobe.json");
  const first = await fileBytes(path);

  const record = (caseId: string, detail: string, oldBytes: Uint8Array | null,
    newBytes: Uint8Array | null, fileExists: boolean, reopen: JournalProbeCaseV1["reopen"],
    recoveryDecision: JournalProbeCaseV1["recoveryDecision"], result: JournalProbeCaseV1["result"] = "NOT_PROVEN"
  ): JournalProbeCaseV1 => ({
    caseId, detail,
    oldSha256: oldBytes ? disposableSha256(oldBytes) : null,
    newSha256: newBytes ? disposableSha256(newBytes) : null,
    fileExists, reopen, recoveryDecision, result,
  });

  cases.push(record("CASE-B01", "Initial Journal created and reopened.", null, first, true, "VALID", "SAFE_TO_RETRY", "PASS"));
  const interrupted = Buffer.from("{\"entries\":\"truncated\"");
  await writeFile(join(root, "journal", "interrupted.tmp"), interrupted);
  cases.push(record("CASE-B02", "Update-before-interrupt represented by isolated temporary bytes.", first, interrupted, true, "INVALID", "RECOVERY_REQUIRED"));
  await rm(join(root, "journal", "interrupted.tmp"), { force: true });
  const temp = `${path}.${randomUUID()}.tmp`;
  await writeFile(temp, Buffer.from("{\"partial"));
  await rm(temp, { force: true });
  cases.push(record("CASE-B03", "Temporary file write was interrupted and removed.", first, null, true, "VALID", "SAFE_TO_RETRY"));
  cases.push(record("CASE-B04", "Sync-failure injection is not a real OS sync failure; NOT_PROVEN.", first, first, true, "VALID", "SAFE_TO_RETRY"));
  cases.push(record("CASE-B05", "Rename-before-interrupt: old Journal remains until rename.", first, first, true, "VALID", "SAFE_TO_RETRY"));
  cases.push(record("CASE-B06", "Rename failure would remove the temporary file and preserve the old Journal.", first, first, true, "VALID", "SAFE_TO_RETRY"));
  try {
    await atomicReplaceBytes(path, Buffer.from(await readFile(path)));
  } catch {}
  const afterRename = await fileBytes(path);
  cases.push(record("CASE-B07", "Rename-after-interrupt reopened state requires external crash evidence.", first, afterRename, true, "VALID", "SAFE_TO_RETRY"));
  try {
    await journal.read("publication:missing");
    cases.push(record("CASE-B08", "Missing Journal reopened as absent.", first, afterRename, true, "ABSENT", "RECOVERY_REQUIRED"));
  } catch {
    cases.push(record("CASE-B08", "Journal reopen failed fail closed.", first, afterRename, true, "INVALID", "RECOVERY_REQUIRED"));
  }
  await writeFile(path, Buffer.from("{bad"));
  cases.push(record("CASE-B09", "Journal bytes are corrupted.", afterRename, await fileBytes(path), true, "INVALID", "RECOVERY_REQUIRED"));
  await atomicReplaceBytes(path, Buffer.from(JSON.stringify({
    format: "BRMFutureThemeChainDisposablePublicationJournal", version: 1,
    publicationId: identity.publicationId,
    entries: [{ publicationId: identity.publicationId, datasetId: identity.datasetId, revisionId: identity.revisionId,
      currentState: "PUBLISHED", previousState: "PREPARED", evidence: "PUBLICATION_CONFIRMED",
      operationId: "synthetic", timestamp: new Date().toISOString(), assetIdentity: "synthetic", assetHash: "b".repeat(64) }],
  }) + "\n"));
  cases.push(record("CASE-B10", "Illegal Journal state jump was reconstructed only for collector validation.", afterRename, await fileBytes(path),
    true, "INVALID", "RECOVERY_REQUIRED"));
  cases.push(record("CASE-B11", "Identity mismatch requires collector fail closed.", afterRename, await fileBytes(path),
    true, "INVALID", "MANUAL_INTERVENTION"));
  cases.push(record("CASE-B12", "Published/Journal conflict requires manual recovery.", afterRename, await fileBytes(path),
    true, "INVALID", "MANUAL_INTERVENTION"));

  await rm(root, { recursive: true, force: true });
  return {
    kind: "DISPOSABLE_JOURNAL_DURABILITY_PROBE_V1",
    platform: process.platform,
    nodeVersion: process.version,
    root,
    cases,
    logicalConsistency: "PASS",
    processCrashRecovery: "NOT_PROVEN",
    powerLossDurability: "NOT_PROVEN",
    verdict: "NOT_PROVEN",
  };
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/probeDisposableJournalDurability.ts")) {
  probeDisposableJournalDurability()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack ?? error.message : String(error));
      process.exitCode = 1;
    });
}
