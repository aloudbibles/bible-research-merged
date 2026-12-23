import type {
  FutureThemeChainLedgerDerivedCurrentV1,
  FutureThemeChainLedgerReplayResultV1,
  FutureThemeChainLedgerPublicationEvidenceV1,
} from "./FutureThemeChainLedgerV1.js";

export function deriveFutureThemeChainCurrentV1(
  replay: FutureThemeChainLedgerReplayResultV1,
  evidence: readonly FutureThemeChainLedgerPublicationEvidenceV1[],
): FutureThemeChainLedgerDerivedCurrentV1 {
  if (replay.status === "FORK_DETECTED") {
    return Object.freeze({
      status: "MANUAL_INTERVENTION",
      publicationId: null,
      formulaId: null,
      datasetId: null,
      revisionId: null,
      sequence: null,
      manifestSha256: null,
      sqliteSha256: null,
      reason: "LEDGER_FORK_REQUIRES_MANUAL_INTERVENTION",
    });
  }
  if (replay.status === "HASH_CHAIN_CONFLICT") {
    return Object.freeze({
      status: "RECOVERY_REQUIRED",
      publicationId: null,
      formulaId: null,
      datasetId: null,
      revisionId: null,
      sequence: null,
      manifestSha256: null,
      sqliteSha256: null,
      reason: "HASH_CHAIN_RECOVERY_REQUIRED",
    });
  }
  if (replay.status === "CORRUPT_RECORD" ||
      replay.status === "SEQUENCE_CONFLICT" ||
      replay.status === "INCOMPLETE_TAIL") {
    if (replay.status === "INCOMPLETE_TAIL" && replay.reason === "NO_LEDGER_RECORDS") {
      return Object.freeze({
        status: "UNINITIALIZED",
        publicationId: null,
        formulaId: null,
        datasetId: null,
        revisionId: null,
        sequence: null,
        manifestSha256: null,
        sqliteSha256: null,
        reason: "NO_LEDGER_RECORDS",
      });
    }
    return Object.freeze({
      status: "RECOVERY_REQUIRED",
      publicationId: null,
      formulaId: null,
      datasetId: null,
      revisionId: null,
      sequence: null,
      manifestSha256: null,
      sqliteSha256: null,
      reason: replay.status === "INCOMPLETE_TAIL"
        ? "INCOMPLETE_LEDGER_RECOVERY_REQUIRED"
        : "INVALID_LEDGER_RECOVERY_REQUIRED",
    });
  }

  const confirmed = replay.confirmedPublicationCommits;
  if (confirmed.length === 0) {
    return Object.freeze({
      status: "UNINITIALIZED",
      publicationId: null,
      formulaId: null,
      datasetId: null,
      revisionId: null,
      sequence: null,
      manifestSha256: null,
      sqliteSha256: null,
      reason: "NO_VALID_PUBLICATION_COMMIT",
    });
  }

  const selected = confirmed.at(-1)!;
  const matchingEvidence = evidence.find((item) =>
    item.publicationId === selected.record.publicationId &&
    item.revisionId === selected.record.revisionId,
  );
  if (!matchingEvidence) {
    return Object.freeze({
      status: "RECOVERY_REQUIRED",
      publicationId: null,
      formulaId: null,
      datasetId: null,
      revisionId: null,
      sequence: null,
      manifestSha256: null,
      sqliteSha256: null,
      reason: "VERIFIED_PUBLICATION_EVIDENCE_REQUIRED",
    });
  }
  if (matchingEvidence.publishedAssetVerified !== true ||
      matchingEvidence.manifestVerified !== true ||
      matchingEvidence.sqliteVerified !== true ||
      matchingEvidence.verificationMethod !== "INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1") {
    return Object.freeze({
      status: "RECOVERY_REQUIRED",
      publicationId: null,
      formulaId: null,
      datasetId: null,
      revisionId: null,
      sequence: null,
      manifestSha256: null,
      sqliteSha256: null,
      reason: "PUBLISHED_ASSET_EVIDENCE_NOT_VERIFIED",
    });
  }
  if (matchingEvidence.datasetId !== selected.record.datasetId ||
      matchingEvidence.formulaId !== selected.record.formulaId ||
      matchingEvidence.revisionId !== selected.record.revisionId ||
      matchingEvidence.sqliteSha256 !== selected.record.sqliteSha256 ||
      matchingEvidence.manifestSha256 !== selected.record.manifestSha256) {
    return Object.freeze({
      status: "MANUAL_INTERVENTION",
      publicationId: null,
      formulaId: null,
      datasetId: null,
      revisionId: null,
      sequence: null,
      manifestSha256: null,
      sqliteSha256: null,
      reason: "PUBLISHED_EVIDENCE_IDENTITY_CONFLICT",
    });
  }

  return Object.freeze({
    status: "CURRENT_SELECTED",
    publicationId: selected.record.publicationId,
    formulaId: selected.record.formulaId,
    datasetId: selected.record.datasetId,
    revisionId: selected.record.revisionId,
    sequence: selected.record.sequence,
    manifestSha256: selected.record.manifestSha256,
    sqliteSha256: selected.record.sqliteSha256,
    reason: "LATEST_CONFIRMED_LEDGER_SEQUENCE",
  });
}
