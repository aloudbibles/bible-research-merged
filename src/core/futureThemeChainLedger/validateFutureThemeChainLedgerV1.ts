import type {
  FutureThemeChainLedgerPublicationEvidenceV1,
  FutureThemeChainLedgerRecordV1,
} from "./FutureThemeChainLedgerV1.js";

const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const ZERO_HASH = "0".repeat(64);

export interface FutureThemeChainLedgerValidationResultV1 {
  readonly valid: boolean;
  readonly reason: string;
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

export function isFutureThemeChainLedgerSha256(value: unknown): value is string {
  return typeof value === "string" && SHA256_PATTERN.test(value);
}

function evidenceIdentityMatchesRecord(
  evidence: FutureThemeChainLedgerPublicationEvidenceV1,
  record: FutureThemeChainLedgerRecordV1,
): boolean {
  return evidence.publicationId === record.publicationId &&
    evidence.formulaId === record.formulaId &&
    evidence.datasetId === record.datasetId &&
    evidence.revisionId === record.revisionId &&
    evidence.publishedRevisionId === record.revisionId &&
    evidence.sqliteSha256 === record.sqliteSha256 &&
    evidence.manifestSha256 === record.manifestSha256 &&
    evidence.publishedAssetVerified === true &&
    evidence.manifestVerified === true &&
    evidence.sqliteVerified === true &&
    evidence.verificationMethod === "INDEPENDENT_DISPOSABLE_ASSET_REOPEN_V1";
}

export function validateFutureThemeChainLedgerEvidenceV1(
  evidence: FutureThemeChainLedgerPublicationEvidenceV1,
  record: FutureThemeChainLedgerRecordV1,
): FutureThemeChainLedgerValidationResultV1 {
  if (!isFutureThemeChainLedgerSha256(evidence.sqliteSha256) ||
      !isFutureThemeChainLedgerSha256(evidence.manifestSha256)) {
    return { valid: false, reason: "PUBLICATION_EVIDENCE_HASH_INVALID" };
  }
  if (!evidenceIdentityMatchesRecord(evidence, record)) {
    return { valid: false, reason: "PUBLICATION_EVIDENCE_CONFLICT" };
  }
  return { valid: true, reason: "VALID" };
}

export function validateFutureThemeChainLedgerRecordV1(
  record: FutureThemeChainLedgerRecordV1,
): FutureThemeChainLedgerValidationResultV1 {
  if (record.ledgerVersion !== 1) {
    return { valid: false, reason: "LEDGER_VERSION_INVALID" };
  }
  if (!isNonEmpty(record.recordId) ||
      !isNonEmpty(record.operationId) ||
      !isNonEmpty(record.publicationId) ||
      !isNonEmpty(record.datasetId) ||
      !isNonEmpty(record.revisionId) ||
      !isNonEmpty(record.createdAt)) {
    return { valid: false, reason: "LEDGER_FIELD_INVALID" };
  }
  if (record.formulaId !== "formula-translation-n-plus-644" &&
      record.formulaId !== "formula-translation-n-plus-737") {
    return { valid: false, reason: "FORMULA_CONFLICT" };
  }
  if (!Number.isSafeInteger(record.sequence) || record.sequence < 0) {
    return { valid: false, reason: "SEQUENCE_INVALID" };
  }
  if (!isFutureThemeChainLedgerSha256(record.previousRecordHash) ||
      !isFutureThemeChainLedgerSha256(record.sqliteSha256) ||
      !isFutureThemeChainLedgerSha256(record.manifestSha256) ||
      !isFutureThemeChainLedgerSha256(record.recordHash)) {
    return { valid: false, reason: "LEDGER_HASH_INVALID" };
  }
  if (record.recordType === "GENESIS") {
    if (record.sequence !== 0 ||
        record.previousRecordHash !== ZERO_HASH ||
        record.publicationEvidence !== null) {
      return { valid: false, reason: "GENESIS_INVALID" };
    }
  } else if (record.recordType === "PUBLICATION_COMMITTED") {
    if (record.sequence < 1 ||
        record.publicationEvidence === null ||
        !validateFutureThemeChainLedgerEvidenceV1(record.publicationEvidence, record).valid) {
      return { valid: false, reason: "PUBLICATION_COMMIT_INVALID" };
    }
  } else {
    return { valid: false, reason: "RECORD_TYPE_INVALID" };
  }
  return { valid: true, reason: "VALID" };
}
