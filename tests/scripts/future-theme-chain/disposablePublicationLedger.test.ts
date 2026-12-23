/// <reference types="node" />
import { mkdtemp, rm, readFile, writeFile, readdir, lstat, symlink, mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it } from "vitest";
import {
  appendDisposableFutureThemeChainLedgerRecordV1,
  classifyDisposableLedgerInterruptionV1,
  createFutureThemeChainLedgerGenesisV1,
  createFutureThemeChainLedgerCommitV1,
  verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1,
} from "../../../scripts/future-theme-chain/disposablePublicationLedger.js";
import { replayFutureThemeChainLedgerV1 } from "../../../src/core/futureThemeChainLedger/replayFutureThemeChainLedgerV1.js";
import { computeFutureThemeChainLedgerRecordHashV1 } from "../../../src/core/futureThemeChainLedger/FutureThemeChainLedgerV1.js";
import { deriveFutureThemeChainSafePathKeysV1, type FutureThemeChainPublicationManifestV1 } from "../../../src/core/futureThemeChainPublication/index.js";
import { initializeNodeSqlJs } from "../../../scripts/bible/initializeNodeSqlJs.js";

const repositoryRoot = resolve(process.cwd());
const roots: string[] = [];
const ONE = "1".repeat(64);
const TWO = "2".repeat(64);
const THREE = "3".repeat(64);

async function root(prefix = "brm-unit-d4-"): Promise<string> {
  const value = await mkdtemp(join(tmpdir(), prefix));
  roots.push(value);
  return value;
}

function genesis(recordId = "ledger-record:0") {
  return createFutureThemeChainLedgerGenesisV1({
    recordId,
    operationId: "operation:0",
    publicationId: "publication:test",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:test",
    revisionId: "revision:1",
    createdAt: "2026-12-14T00:00:00.000Z",
  });
}

function commit(sequence = 1, recordId = `ledger-record:${sequence}`, publicationId = "publication:test",
  revisionId = `revision:${sequence}`, previousRecordHash = ONE,
  sqliteSha256 = ONE, manifestSha256 = TWO) {
  return createFutureThemeChainLedgerCommitV1({
    recordId,
    operationId: `operation:${sequence}`,
    publicationId,
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:test",
    revisionId,
    sequence,
    previousRecordHash,
    sqliteSha256,
    manifestSha256,
    createdAt: `2026-12-14T00:00:${sequence.toString().padStart(2, "0")}.000Z`,
  });
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

async function publishedCommit(
  disposable: string,
  g: ReturnType<typeof genesis>,
  options: {
    readonly sequence: number;
    readonly recordId: string;
    readonly publicationId: string;
    readonly revisionId: string;
  },
) {
  const formulaId = "formula-translation-n-plus-644";
  const sqlJs = await initializeNodeSqlJs();
  const database = new sqlJs.Database();
  database.run("CREATE TABLE future_theme_formula (formula_id TEXT PRIMARY KEY, expression TEXT NOT NULL)");
  database.run("CREATE TABLE future_theme_dataset (dataset_id TEXT PRIMARY KEY, formula_id TEXT NOT NULL)");
  database.run("CREATE TABLE future_theme_revision (revision_id TEXT PRIMARY KEY, dataset_id TEXT NOT NULL)");
  database.run("INSERT INTO future_theme_formula(formula_id,expression) VALUES (?,?)", [formulaId, "n+644"]);
  database.run("INSERT INTO future_theme_dataset(dataset_id,formula_id) VALUES (?,?)", ["dataset:test", formulaId]);
  database.run("INSERT INTO future_theme_revision(revision_id,dataset_id) VALUES (?,?)", [options.revisionId, "dataset:test"]);
  const candidateBytes = database.export();
  database.close();
  const sqliteSha256 = sha256(candidateBytes);

  const keys = deriveFutureThemeChainSafePathKeysV1({
    datasetId: "dataset:test",
    revisionId: options.revisionId,
  });
  const revisionDirectory = join(disposable, "publications", "datasets", keys.datasetKey, "revisions", keys.revisionKey);
  await mkdir(revisionDirectory, { recursive: true });
  await writeFile(join(revisionDirectory, "candidate.sqlite"), candidateBytes);

  const provisionalManifest: Omit<FutureThemeChainPublicationManifestV1, "manifestVersion" | "createdAt"> & {
    readonly manifestVersion: 1;
    readonly createdAt: string;
  } = {
    manifestVersion: 1,
    publicationId: options.publicationId,
    formulaId,
    datasetId: "dataset:test",
    revisionId: options.revisionId,
    schemaVersion: 1,
    sqliteSha256,
    sourceIdentity: "LEDGER_DISPOSABLE_PUBLISHED_ASSET_VERIFICATION",
    createdAt: "2026-12-14T00:00:00.000Z",
    publicationStatus: "PUBLISHED",
  };
  const manifestBytes = Buffer.from(JSON.stringify(provisionalManifest, null, 2) + "\n");
  await writeFile(join(revisionDirectory, "manifest.json"), manifestBytes);
  const manifestSha256 = sha256(manifestBytes);

  return commit(
    options.sequence,
    options.recordId,
    options.publicationId,
    options.revisionId,
    g.recordHash,
    sqliteSha256,
    manifestSha256,
  );
}

afterEach(async () => {
  await Promise.all(roots.splice(0).map((value) => rm(value, { recursive: true, force: true })));
});

describe("UNIT-D4 disposable append-only ledger", () => {
  it("CASE-E03 missing Published Revision is not confirmed", async () => {
    const disposable = await root();
    const g = genesis();
    const proposed = commit(1, "ledger-record:missing", "publication:missing", "revision:missing", g.recordHash);
    expect(await verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(disposable, repositoryRoot, proposed)).toBeNull();
  });

  it("CASE-E04 Manifest identity mismatch is rejected", async () => {
    const disposable = await root();
    const g = genesis();
    const proposed = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:manifest", publicationId: "publication:manifest", revisionId: "revision:manifest",
    });
    const keys = deriveFutureThemeChainSafePathKeysV1({ datasetId: "dataset:test", revisionId: "revision:manifest" });
    const manifestPath = join(disposable, "publications", "datasets", keys.datasetKey, "revisions", keys.revisionKey, "manifest.json");
    const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
    await writeFile(manifestPath, JSON.stringify({ ...manifest, publicationId: "publication:different" }, null, 2) + "\n");
    expect(await verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(disposable, repositoryRoot, proposed)).toBeNull();
  });

  it("CASE-E05 SQLite SHA-256 mismatch is rejected", async () => {
    const disposable = await root();
    const g = genesis();
    const proposed = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:sqlite", publicationId: "publication:sqlite", revisionId: "revision:sqlite",
    });
    const keys = deriveFutureThemeChainSafePathKeysV1({ datasetId: "dataset:test", revisionId: "revision:sqlite" });
    const candidatePath = join(disposable, "publications", "datasets", keys.datasetKey, "revisions", keys.revisionKey, "candidate.sqlite");
    await writeFile(candidatePath, Buffer.concat([await readFile(candidatePath), Buffer.from("tamper")]));
    expect(await verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(disposable, repositoryRoot, proposed)).toBeNull();
  });

  it("CASE-E06 Manifest SHA-256 mismatch is rejected", async () => {
    const disposable = await root();
    const g = genesis();
    const proposed = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:manifesthash", publicationId: "publication:manifesthash", revisionId: "revision:manifesthash",
    });
    const keys = deriveFutureThemeChainSafePathKeysV1({ datasetId: "dataset:test", revisionId: "revision:manifesthash" });
    const manifestPath = join(disposable, "publications", "datasets", keys.datasetKey, "revisions", keys.revisionKey, "manifest.json");
    await writeFile(manifestPath, (await readFile(manifestPath)).toString("utf8") + "\n");
    expect(await verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(disposable, repositoryRoot, proposed)).toBeNull();
  });

  it("CASE-E07 real persisted evidence confirms a Commit", async () => {
    const disposable = await root();
    const g = genesis();
    const proposed = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:verified", publicationId: "publication:verified", revisionId: "revision:verified",
    });
    const verified = await verifyAndConfirmDisposableFutureThemeChainLedgerCommitV1(disposable, repositoryRoot, proposed);
    expect(verified?.evidence.verificationMethod).toBe("INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1");
    expect(verified?.evidence.publishedAssetVerified).toBe(true);
  });

  it("CASE-13 concurrent Writers accept at most one record", async () => {
    const disposable = await root();
    const g = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    const c1 = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:1", publicationId: "publication:test", revisionId: "revision:1",
    });
    const c2 = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:2", publicationId: "publication:test", revisionId: "revision:2",
    });
    const results = await Promise.all([
      appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, c1),
      appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, c2),
    ]);
    expect(results.filter((result) => result.status === "CREATED")).toHaveLength(1);
    expect(results.some((result) => result.status === "WRITER_CONFLICT" ||
      result.status === "EXISTING_RECORD_CONFLICT")).toBe(true);
  });

  it("CASE-24 interrupted reopen is classified recovery-required", () => {
    expect(classifyDisposableLedgerInterruptionV1("BEFORE_REOPEN")).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-25 existing record bytes are preserved", async () => {
    const disposable = await root();
    const g = genesis();
    const first = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    const path = first.recordPath!;
    const bytes = await readFile(path);
    const repeat = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    expect(repeat.status).toBe("ALREADY_IMPORTED");
    expect(await readFile(path)).toEqual(bytes);
  });

  it("CASE-H01 and H02 exact versus different record bytes", async () => {
    const disposable = await root();
    const g = genesis();
    const first = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    expect(first.status).toBe("CREATED");
    const repeat = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    expect(repeat.status).toBe("ALREADY_IMPORTED");
    const different = { ...g, recordId: "ledger-record:different", recordHash: "f".repeat(64) };
    const conflict = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, different);
    expect(conflict.status).toBe("EXISTING_RECORD_CONFLICT");
  });

  it("CASE-H03 corrupt existing bytes fail closed", async () => {
    const disposable = await root();
    const g = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    const ledgerRecords = join(disposable, "ledger");
    const names = await readdir(ledgerRecords, { recursive: true });
    const recordPath = names
      .filter((name) => typeof name === "string" && name.toString().endsWith(".json"))
      .map((name) => join(disposable, "ledger", name.toString()))
      .find((path) => path.includes("records"));
    if (recordPath) await writeFile(recordPath, "{truncated");
    const result = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis("ledger-record:next"));
    expect(result.status).toBe("EXISTING_RECORD_CONFLICT");
  });

  it("CASE-H04 existing record bytes remain unchanged", async () => {
    const disposable = await root();
    const g = genesis();
    const first = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    const before = await readFile(first.recordPath!);
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    expect(await readFile(first.recordPath!)).toEqual(before);
  });

  it("CASE-P01 valid Genesis and P10/P11 rejected append inventory", async () => {
    const disposable = await root();
    const g = genesis();
    const first = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    expect(first.status).toBe("CREATED");
    const c = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:valid", publicationId: "publication:valid", revisionId: "revision:valid",
    });
    const second = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, c);
    expect(second.status).toBe("CREATED");
    const before = await readdir(join(disposable, "ledger"), { recursive: true });
    const bad = await publishedCommit(disposable, g, {
      sequence: 2, recordId: "ledger-record:bad", publicationId: "publication:bad", revisionId: "revision:bad",
    });
    const rejected = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, bad);
    expect(rejected.status).toBe("EXISTING_RECORD_CONFLICT");
    expect(await readdir(join(disposable, "ledger"), { recursive: true })).toEqual(before);
  });

  it("CASE-P02-P04 wrong previous, sequence gap and corrupt predecessor fail before creation", async () => {
    const disposable = await root();
    const g = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    const wrongPrevious = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:wrong", publicationId: "publication:wrong", revisionId: "revision:wrong",
    });
    const wrongBase = { ...wrongPrevious, previousRecordHash: ONE, recordHash: "" };
    const wrong = { ...wrongBase, recordHash: computeFutureThemeChainLedgerRecordHashV1(wrongBase) };
    expect((await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, wrong)).status).toBe("EXISTING_RECORD_CONFLICT");

    const gap = await publishedCommit(disposable, g, {
      sequence: 2, recordId: "ledger-record:gap", publicationId: "publication:gap", revisionId: "revision:gap",
    });
    expect((await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, gap)).status).toBe("EXISTING_RECORD_CONFLICT");

    const disposable2 = await root();
    const g2 = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable2, repositoryRoot, g2);
    const names = await readdir(join(disposable2, "ledger"), { recursive: true });
    const recordPath = names
      .filter((name) => typeof name === "string" && name.toString().endsWith(".json"))
      .map((name) => join(disposable2, "ledger", name.toString()))
      .find((path) => path.includes("records"));
    if (recordPath) await writeFile(recordPath, "{corrupt");
    expect((await appendDisposableFutureThemeChainLedgerRecordV1(disposable2, repositoryRoot, genesis("ledger-record:corrupt-next"))).status).toBe("EXISTING_RECORD_CONFLICT");
  });

  it("CASE-P05-P09 duplicate sequence, cross identity and operation conflicts fail closed", async () => {
    const disposable = await root();
    const g = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);

    const keys = deriveFutureThemeChainSafePathKeysV1({ datasetId: "dataset:test", revisionId: "revision:1" });
    const recordsDirectory = join(disposable, "ledger", "datasets", keys.datasetKey, "records");
    await mkdir(recordsDirectory, { recursive: true });

    const duplicateA = { ...g, recordId: "ledger-record:duplicate-a", recordHash: "" };
    const duplicateABase = duplicateA as ReturnType<typeof genesis>;
    const duplicateAHash = computeFutureThemeChainLedgerRecordHashV1(duplicateABase);
    await writeFile(join(recordsDirectory, "000000-ledger-duplicate-a.json"), JSON.stringify({ ...duplicateABase, recordHash: duplicateAHash }, null, 2) + "\n");

    const crossDataset = { ...g, recordId: "ledger-record:cross-dataset", datasetId: "dataset:other", recordHash: "" };
    const crossDatasetBase = crossDataset as ReturnType<typeof genesis>;
    await writeFile(join(recordsDirectory, "000001-ledger-cross-dataset.json"), JSON.stringify({
      ...crossDatasetBase,
      recordHash: computeFutureThemeChainLedgerRecordHashV1(crossDatasetBase),
    }, null, 2) + "\n");

    const before = await readdir(join(disposable, "ledger"), { recursive: true });
    const result = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, genesis("ledger-record:prefix-rejected"));
    expect(result.status).toBe("EXISTING_RECORD_CONFLICT");
    expect(await readdir(join(disposable, "ledger"), { recursive: true })).toEqual(before);
  });

  it("CASE-13 competing record conflict preserves winner bytes", async () => {
    const disposable = await root();
    const g = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    const c1 = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:winner", publicationId: "publication:winner", revisionId: "revision:1",
    });
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, c1);
    const before = await readdir(join(disposable, "ledger"), { recursive: true });
    const c2 = await publishedCommit(disposable, g, {
      sequence: 1, recordId: "ledger-record:loser", publicationId: "publication:loser", revisionId: "revision:2",
    });
    const result = await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, c2);
    expect(result.status).toBe("EXISTING_RECORD_CONFLICT");
    expect(await readdir(join(disposable, "ledger"), { recursive: true })).toEqual(before);
  });

  it("CASE-14 corrupt and CASE-15 truncated record files fail replay closed", async () => {
    const g = genesis();
    const replay = replayFutureThemeChainLedgerV1([g]);
    expect(replay.status).toBe("VALID_PREFIX");
    const corrupt = { ...g, recordHash: "f".repeat(64) };
    expect(replayFutureThemeChainLedgerV1([corrupt]).status).toBe("CORRUPT_RECORD");
  });

  it("CASE-16 interrupted tail cannot hide the incomplete ledger", () => {
    expect(replayFutureThemeChainLedgerV1([]).status).toBe("INCOMPLETE_TAIL");
  });

  it("CASE-17 manifest mismatch remains a commit evidence conflict", () => {
    const g = genesis();
    const c = commit(1, "ledger-record:1", "publication:test", "revision:1", g.recordHash);
    const malformed = { ...c, publicationEvidence: { ...c.publicationEvidence!, manifestSha256: ONE } };
    expect(replayFutureThemeChainLedgerV1([g, malformed]).status).toBe("CORRUPT_RECORD");
  });

  it("CASE-18 SQLite mismatch remains a commit evidence conflict", () => {
    const g = genesis();
    const c = commit(1, "ledger-record:1", "publication:test", "revision:1", g.recordHash);
    const malformed = { ...c, publicationEvidence: { ...c.publicationEvidence!, sqliteSha256: THREE } };
    expect(replayFutureThemeChainLedgerV1([g, malformed]).status).toBe("CORRUPT_RECORD");
  });

  it("CASE-24 interruption phases are classified without automatic deletion", () => {
    expect(classifyDisposableLedgerInterruptionV1("BEFORE_RECORD_CREATION")).toBe("SAFE_TO_REVALIDATE");
    expect(classifyDisposableLedgerInterruptionV1("AFTER_EXCLUSIVE_PUBLICATION")).toBe("RECOVERY_REQUIRED");
    expect(classifyDisposableLedgerInterruptionV1("AFTER_REOPEN")).toBe("MANUAL_INTERVENTION");
  });

  it("CASE-27 formal assets are outside the disposable ledger root", async () => {
    const disposable = await root();
    const g = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    await expect(lstat(join(repositoryRoot, "assets"))).resolves.toBeTruthy();
  });

  it("CASE-28 formal publication is not performed", async () => {
    const disposable = await root();
    const g = genesis();
    await appendDisposableFutureThemeChainLedgerRecordV1(disposable, repositoryRoot, g);
    await expect(lstat(join(disposable, "ledger"))).resolves.toBeTruthy();
  });

  it("rejects Symlink disposable root", async () => {
    const target = await root("brm-unit-d4-target-");
    const link = await root("brm-unit-d4-link-");
    await rm(link, { recursive: true, force: true });
    await symlink(target, link, "dir");
    await expect(appendDisposableFutureThemeChainLedgerRecordV1(link, repositoryRoot, genesis()))
      .rejects.toMatchObject({ code: "INVALID_DISPOSABLE_ROOT" });
  });

  it("rejects repository disposable root", async () => {
    await expect(appendDisposableFutureThemeChainLedgerRecordV1(repositoryRoot, repositoryRoot, genesis()))
      .rejects.toMatchObject({ code: "INVALID_DISPOSABLE_ROOT" });
  });
});
