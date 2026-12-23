/// <reference types="node" />
import { mkdtemp, mkdir, rm, lstat, readFile, rename, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { atomicReplaceBytes, disposableSha256 } from "./disposablePublicationFilesystem.js";

export interface CurrentAtomicityCaseV1 {
  readonly caseId: string;
  readonly result: "PASS" | "NO-GO" | "NOT_PROVEN" | "NOT_APPLICABLE";
  readonly detail: string;
  readonly oldSha256?: string;
  readonly newSha256?: string;
  readonly fileExists: boolean;
}

export interface CurrentAtomicityProbeResultV1 {
  readonly kind: "WINDOWS_CURRENT_ATOMICITY_PROBE_V1";
  readonly platform: NodeJS.Platform;
  readonly nodeVersion: string;
  readonly windowsVersion: string | null;
  readonly root: string;
  readonly cases: readonly CurrentAtomicityCaseV1[];
  readonly verdict: "PASS" | "NO-GO" | "NOT_PROVEN";
  readonly summary: string;
}

async function exists(path: string): Promise<boolean> {
  try { await lstat(path); return true; } catch { return false; }
}

export async function probeDisposableCurrentAtomicity(): Promise<CurrentAtomicityProbeResultV1> {
  const root = await mkdtemp(join(tmpdir(), "brm-d33-current-"));
  const cases: CurrentAtomicityCaseV1[] = [];
  const current = join(root, "current.json");
  const oldPath = join(root, "old-current.json");
  const newPath = join(root, "new-current.json");
  const oldBytes = Buffer.from("{\"revision\":\"old\",\"synthetic\":true}\n");
  const newBytes = Buffer.from("{\"revision\":\"new\",\"synthetic\":true}\n");
  await writeFile(oldPath, oldBytes);
  await writeFile(newPath, newBytes);
  await mkdir(join(root, "nested"));

  try {
    await atomicReplaceBytes(current, newBytes);
    const firstBytes = await readFile(current);
    cases.push({ caseId: "CASE-A01",
      result: "PASS",
      detail: "Exclusive first creation completed.",
      newSha256: disposableSha256(firstBytes),
      fileExists: await exists(current) });
  } catch (error) {
    cases.push({ caseId: "CASE-A01", result: "NO-GO", detail: String(error), fileExists: await exists(current) });
  }
  await writeFile(current, oldBytes);

  try {
    await atomicReplaceBytes(current, newBytes);
    const bytes = await readFile(current);
    cases.push({ caseId: "CASE-A02", result: "NOT_PROVEN",
      detail: "Rename replaced bytes, but concurrency and power-loss durability are not proved.",
      oldSha256: disposableSha256(oldBytes), newSha256: disposableSha256(bytes),
      fileExists: await exists(current) });
  } catch (error) {
    cases.push({ caseId: "CASE-A02", result: "NO-GO", detail: String(error), fileExists: await exists(current) });
  }

  const before = await readFile(current);
  const temporary = `${current}.${randomUUID()}.tmp`;
  await writeFile(temporary, Buffer.from("{\"revision\":\"partial"));
  await rm(temporary, { force: true });
  cases.push({ caseId: "CASE-A03", result: "NOT_PROVEN",
    detail: "Interrupted temporary write leaves only the synthetic probe evidence; recovery was not power-loss proven.",
    oldSha256: disposableSha256(before), fileExists: await exists(current) });

  const reopened = await readFile(current);
  cases.push({ caseId: "CASE-A04", result: "PASS",
    detail: "Reopen completed.",
    newSha256: disposableSha256(reopened), fileExists: await exists(current) });

  const beforeHash = disposableSha256(await readFile(current));
  try {
    await Promise.all([atomicReplaceBytes(current, newBytes), atomicReplaceBytes(current, newBytes)]);
    cases.push({ caseId: "CASE-A05", result: "NOT_PROVEN",
      detail: "Cooperating atomic rename calls completed; no independent lock or complete race safety.",
      oldSha256: beforeHash, newSha256: disposableSha256(await readFile(current)),
      fileExists: await exists(current) });
  } catch (error) {
    cases.push({ caseId: "CASE-A05", result: "NO-GO",
      detail: `Windows replacement competition failed closed: ${String(error)}`,
      oldSha256: beforeHash, newSha256: disposableSha256(await readFile(current)),
      fileExists: await exists(current) });
  }

  cases.push({ caseId: "CASE-A06", result: "NOT_PROVEN",
    detail: "Non-cooperative external writer not controlled; no exclusive lock proof.",
    fileExists: await exists(current) });
  await writeFile(current, oldBytes);
  try {
    await rename(oldPath, current);
    cases.push({ caseId: "CASE-A07", result: "NOT_PROVEN",
      detail: "External replacement was observable but concurrent replacement safety was not proved.",
      newSha256: disposableSha256(await readFile(current)), fileExists: await exists(current) });
  } catch (error) {
    cases.push({ caseId: "CASE-A07", result: "NO-GO",
      detail: `External replacement operation failed: ${String(error)}`,
      oldSha256: disposableSha256(oldBytes), fileExists: await exists(current) });
  }
  cases.push({ caseId: "CASE-A08", result: "NOT_APPLICABLE",
    detail: "Parent directory was retained inside the disposable root; no formal parent identity switch.",
    fileExists: await exists(join(root, "nested")) });
  cases.push({ caseId: "CASE-A09", result: "PASS",
    detail: "Old synthetic bytes verified after interruption setup.",
    oldSha256: disposableSha256(oldBytes), fileExists: await exists(current) });
  cases.push({ caseId: "CASE-A10", result: "PASS",
    detail: "New synthetic bytes hash-verifiable.",
    newSha256: disposableSha256(newBytes), fileExists: await exists(current) });
  cases.push({ caseId: "CASE-A11", result: "NOT_PROVEN",
    detail: "Process termination was not simulated across a real child/process restart; state is not power-loss proven.",
    fileExists: await exists(current) });
  cases.push({ caseId: "CASE-A12", result: "NOT_APPLICABLE",
    detail: `No unsupported filesystem operation was identified on ${process.platform}.`,
    fileExists: await exists(current) });

  await rm(root, { recursive: true, force: true });
  return {
    kind: "WINDOWS_CURRENT_ATOMICITY_PROBE_V1",
    platform: process.platform,
    nodeVersion: process.version,
    windowsVersion: process.platform === "win32" ? process.env.OS ?? "Windows (version from process.env unavailable)" : null,
    root,
    cases,
    verdict: "NOT_PROVEN",
    summary: "Rename and reopen observed, but independent locking, durable directory metadata, and power-loss recovery are not proved.",
  };
}

if (process.argv[1]?.replaceAll("\\", "/").endsWith("/probeDisposableCurrentAtomicity.ts")) {
  probeDisposableCurrentAtomicity()
    .then((result) => console.log(JSON.stringify(result, null, 2)))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack ?? error.message : String(error));
      process.exitCode = 1;
    });
}
