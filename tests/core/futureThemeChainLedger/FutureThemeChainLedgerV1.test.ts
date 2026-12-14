import { describe, expect, it } from "vitest";
import {
  computeFutureThemeChainLedgerRecordHashV1,
  type FutureThemeChainLedgerRecordV1,
} from "../../../src/core/futureThemeChainLedger/FutureThemeChainLedgerV1.js";
import { validateFutureThemeChainLedgerRecordV1 } from "../../../src/core/futureThemeChainLedger/validateFutureThemeChainLedgerV1.js";
import { replayFutureThemeChainLedgerV1 } from "../../../src/core/futureThemeChainLedger/replayFutureThemeChainLedgerV1.js";
import { deriveFutureThemeChainCurrentV1 } from "../../../src/core/futureThemeChainLedger/deriveFutureThemeChainCurrentV1.js";
import {
  createFutureThemeChainLedgerGenesisV1,
  createFutureThemeChainLedgerCommitV1,
} from "../../../scripts/future-theme-chain/disposablePublicationLedger.js";

const ZERO = "0".repeat(64);
const ONE = "1".repeat(64);
const TWO = "2".repeat(64);

function genesis(recordId = "ledger:0"): FutureThemeChainLedgerRecordV1 {
  return createFutureThemeChainLedgerGenesisV1({
    recordId,
    operationId: "operation:0",
    publicationId: "publication:1",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:a",
    revisionId: "revision:1",
    createdAt: "2026-12-14T00:00:00.000Z",
  });
}

function commit(sequence = 1, recordId = `ledger:${sequence}`, publicationId = "publication:1",
  revisionId = "revision:1", previous = ZERO): FutureThemeChainLedgerRecordV1 {
  const proposed = createFutureThemeChainLedgerCommitV1({
    recordId,
    operationId: `operation:${sequence}`,
    publicationId,
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:a",
    revisionId,
    sequence,
    previousRecordHash: previous,
    sqliteSha256: ONE,
    manifestSha256: TWO,
    createdAt: `2026-12-14T00:00:${sequence.toString().padStart(2, "0")}.000Z`,
  });
  const evidence = Object.freeze({
    publishedRevisionId: revisionId,
    publicationId,
    formulaId: "formula-translation-n-plus-644" as const,
    datasetId: "dataset:a",
    revisionId,
    sqliteSha256: ONE,
    manifestSha256: TWO,
    publishedAssetVerified: true,
    manifestVerified: true,
    sqliteVerified: true,
    verificationMethod: "INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1" as const,
  });
  const withEvidence = Object.freeze({
    ...proposed,
    publicationEvidence: evidence,
    recordHash: "",
  }) as FutureThemeChainLedgerRecordV1;
  return Object.freeze({
    ...withEvidence,
    recordHash: computeFutureThemeChainLedgerRecordHashV1(withEvidence),
  });
}

describe("UNIT-D4 future theme chain ledger Core", () => {
  it("CASE-E01 proposed Publication Commit has no verified evidence", () => {
    const proposed = createFutureThemeChainLedgerCommitV1({
      recordId: "ledger:proposed",
      operationId: "operation:proposed",
      publicationId: "publication:proposed",
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:a",
      revisionId: "revision:1",
      sequence: 1,
      previousRecordHash: genesis().recordHash,
      sqliteSha256: ONE,
      manifestSha256: TWO,
      createdAt: "2026-12-14T00:00:01.000Z",
    });
    expect(proposed.publicationEvidence).toBeNull();
  });

  it("CASE-E02 caller true flags without independent verification do not confirm", () => {
    const proposed = createFutureThemeChainLedgerCommitV1({
      recordId: "ledger:proposed",
      operationId: "operation:proposed",
      publicationId: "publication:proposed",
      formulaId: "formula-translation-n-plus-644",
      datasetId: "dataset:a",
      revisionId: "revision:1",
      sequence: 1,
      previousRecordHash: genesis().recordHash,
      sqliteSha256: ONE,
      manifestSha256: TWO,
      createdAt: "2026-12-14T00:00:01.000Z",
    });
    const falselyVerified = {
      publishedRevisionId: proposed.revisionId,
      publicationId: proposed.publicationId,
      formulaId: proposed.formulaId,
      datasetId: proposed.datasetId,
      revisionId: proposed.revisionId,
      sqliteSha256: proposed.sqliteSha256,
      manifestSha256: proposed.manifestSha256,
      publishedAssetVerified: true,
      manifestVerified: true,
      sqliteVerified: true,
      verificationMethod: "PROPOSED",
    } as const;
    const record = { ...proposed, publicationEvidence: falselyVerified };
    expect(validateFutureThemeChainLedgerRecordV1(record).valid).toBe(false);
  });

  it("CASE-01 valid Genesis replay", () => {
    expect(replayFutureThemeChainLedgerV1([genesis()]).status).toBe("VALID_PREFIX");
  });

  it("CASE-02 valid sequence replay", () => {
    const g = genesis();
    expect(replayFutureThemeChainLedgerV1([g, commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash)]).status).toBe("VALID_PREFIX");
  });

  it("CASE-03 correct previous hash", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    expect(c.previousRecordHash).toBe(g.recordHash);
  });

  it("CASE-04 incorrect previous hash", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", ONE);
    expect(replayFutureThemeChainLedgerV1([g, c]).status).toBe("HASH_CHAIN_CONFLICT");
  });

  it("CASE-05 duplicate sequence", () => {
    const g = genesis();
    const c1 = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const c2 = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    expect(replayFutureThemeChainLedgerV1([g, c1, c2]).status).toBe("SEQUENCE_CONFLICT");
  });

  it("CASE-06 sequence gap", () => {
    const g = genesis();
    const c = commit(2, "ledger:2", "publication:1", "revision:1", g.recordHash);
    expect(replayFutureThemeChainLedgerV1([g, c]).status).toBe("SEQUENCE_CONFLICT");
  });

  it("CASE-07 ledger fork", () => {
    const g = genesis();
    const c1 = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const c2 = commit(1, "ledger:2", "publication:2", "revision:2", g.recordHash);
    expect(replayFutureThemeChainLedgerV1([g, c1, c2]).status).toBe("FORK_DETECTED");
  });

  it("CASE-08 cross-Dataset link", () => {
    const g = genesis();
    const original = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const c = {
      ...original,
      datasetId: "dataset:b",
      publicationEvidence: original.publicationEvidence ? { ...original.publicationEvidence, datasetId: "dataset:b" } : null,
      recordHash: "",
    };
    c.recordHash = computeFutureThemeChainLedgerRecordHashV1(c as FutureThemeChainLedgerRecordV1);
    expect(replayFutureThemeChainLedgerV1([g, c as FutureThemeChainLedgerRecordV1]).status).toBe("FORK_DETECTED");
  });

  it("CASE-09 duplicate Publication ID with conflicting identity", () => {
    const g = genesis();
    const c1 = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const c2 = commit(2, "ledger:2", "publication:1", "revision:2", c1.recordHash);
    expect(replayFutureThemeChainLedgerV1([g, c1, c2]).status).toBe("FORK_DETECTED");
  });

  it("CASE-10 same Operation ID idempotency", () => {
    const g = genesis();
    const c1 = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    expect(replayFutureThemeChainLedgerV1([g, c1, { ...c1 }]).status).toBe("SEQUENCE_CONFLICT");
  });

  it("CASE-11 different identity conflict", () => {
    const g = genesis();
    const c1 = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const c2 = { ...commit(2, "ledger:2", "publication:1", "revision:2", c1.recordHash), operationId: c1.operationId };
    c2.recordHash = computeFutureThemeChainLedgerRecordHashV1(c2);
    expect(replayFutureThemeChainLedgerV1([g, c1, c2]).status).toBe("FORK_DETECTED");
  });

  it("CASE-12 record no-replace is structurally immutable", () => {
    const c = commit();
    expect(Object.isFrozen(c)).toBe(true);
  });

  it("CASE-14 corrupt record hash", () => {
    const g = genesis();
    const c = { ...commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash), recordHash: ONE };
    expect(replayFutureThemeChainLedgerV1([g, c]).status).toBe("CORRUPT_RECORD");
  });

  it("CASE-15 truncated record shape", () => {
    const g = genesis();
    const malformed = { ...g, createdAt: "" };
    expect(validateFutureThemeChainLedgerRecordV1(malformed).valid).toBe(false);
  });

  it("CASE-16 incomplete tail", () => {
    expect(replayFutureThemeChainLedgerV1([]).status).toBe("INCOMPLETE_TAIL");
  });

  it("CASE-17 manifest hash mismatch evidence", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const evidence = { ...c.publicationEvidence!, manifestSha256: ONE };
    expect(validateFutureThemeChainLedgerRecordV1({ ...c, publicationEvidence: evidence }).valid).toBe(false);
  });

  it("CASE-18 SQLite hash mismatch evidence", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const evidence = { ...c.publicationEvidence!, sqliteSha256: TWO };
    expect(validateFutureThemeChainLedgerRecordV1({ ...c, publicationEvidence: evidence }).valid).toBe(false);
  });

  it("CASE-19 published asset missing evidence", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const replay = replayFutureThemeChainLedgerV1([g, c]);
    const evidence = { ...c.publicationEvidence!, publishedAssetVerified: false } as unknown as typeof c.publicationEvidence;
    expect(deriveFutureThemeChainCurrentV1(replay, evidence ? [evidence!] : []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-20 deterministic derived current", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const replay = replayFutureThemeChainLedgerV1([g, c]);
    expect(deriveFutureThemeChainCurrentV1(replay, [c.publicationEvidence!]).status).toBe("CURRENT_SELECTED");
  });

  it("CASE-21 no valid publication", () => {
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([genesis()]), []).status).toBe("UNINITIALIZED");
  });

  it("CASE-R01 no Ledger records is explicitly uninitialized", () => {
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([]), []).status).toBe("UNINITIALIZED");
  });

  it("CASE-R02 valid Genesis only is uninitialized", () => {
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([genesis()]), []).status).toBe("UNINITIALIZED");
  });

  it("CASE-R03 corrupt Genesis requires recovery", () => {
    const malformed = { ...genesis(), createdAt: "" };
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([malformed]), []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-R04 incomplete first record requires recovery", () => {
    const incomplete = { ...genesis(), recordId: "" };
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([incomplete]), []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-R05 sequence conflict before first Commit requires recovery", () => {
    const replay = replayFutureThemeChainLedgerV1([genesis(), commit(2, "ledger:2", "publication:1", "revision:1", ONE)]);
    expect(deriveFutureThemeChainCurrentV1(replay, []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-R06 hash-chain conflict requires recovery", () => {
    const g = genesis();
    const replay = replayFutureThemeChainLedgerV1([g, commit(1, "ledger:1", "publication:1", "revision:1", ONE)]);
    expect(deriveFutureThemeChainCurrentV1(replay, []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-R07 fork requires manual intervention", () => {
    const g = genesis();
    const c1 = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const c2 = commit(1, "ledger:2", "publication:2", "revision:2", g.recordHash);
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([g, c1, c2]), []).status).toBe("MANUAL_INTERVENTION");
  });

  it("CASE-R08 invalid tail after valid Commit requires recovery", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const invalidTail = { ...commit(2, "ledger:2", "publication:2", "revision:2", c.recordHash), recordHash: ONE };
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([g, c, invalidTail]), []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-R09 invalid Ledger never becomes Current", () => {
    const g = genesis();
    const invalid = { ...commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash), recordHash: ONE };
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([g, invalid]), []).status).not.toBe("CURRENT_SELECTED");
  });

  it("CASE-22 invalid record cannot become current", () => {
    const g = genesis();
    const c = { ...commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash), recordHash: ONE };
    const replay = replayFutureThemeChainLedgerV1([g, c]);
    expect(deriveFutureThemeChainCurrentV1(replay, []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-23 insufficient recovery evidence", () => {
    const g = genesis();
    const c = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    expect(deriveFutureThemeChainCurrentV1(replayFutureThemeChainLedgerV1([g, c]), []).status).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-26 cross-Formula conflict", () => {
    const g = genesis();
    const original = commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash);
    const c = {
      ...original,
      formulaId: "formula-translation-n-plus-737",
      publicationEvidence: original.publicationEvidence ? {
        ...original.publicationEvidence,
        formulaId: "formula-translation-n-plus-737",
      } : null,
      recordHash: "",
    } as FutureThemeChainLedgerRecordV1;
    c.recordHash = computeFutureThemeChainLedgerRecordHashV1(c);
    expect(replayFutureThemeChainLedgerV1([g, c]).status).toBe("FORK_DETECTED");
  });

  it("CASE-27 formal assets remain out of ledger scope", () => {
    const g = genesis();
    expect(replayFutureThemeChainLedgerV1([g, commit(1, "ledger:1", "publication:1", "revision:1", g.recordHash)]).status).toBe("VALID_PREFIX");
  });

  it("CASE-28 formal publication remains unauthorized", () => {
    expect(genesis().publicationEvidence).toBeNull();
  });
});
