import type {
  FutureThemeChainLedgerRecordV1,
  FutureThemeChainLedgerReplayResultV1,
  FutureThemeChainLedgerPublicationEvidenceV1,
} from "./FutureThemeChainLedgerV1.js";
import { validateFutureThemeChainLedgerRecordV1 } from "./validateFutureThemeChainLedgerV1.js";
import { computeFutureThemeChainLedgerRecordHashV1 } from "./FutureThemeChainLedgerV1.js";

function replay(
  status: FutureThemeChainLedgerReplayResultV1["status"],
  validPrefix: readonly FutureThemeChainLedgerRecordV1[],
  confirmed: FutureThemeChainLedgerReplayResultV1["confirmedPublicationCommits"],
  reason: string,
): FutureThemeChainLedgerReplayResultV1 {
  return Object.freeze({
    status,
    validPrefix: Object.freeze([...validPrefix]),
    lastRecordHash: validPrefix.at(-1)?.recordHash ?? null,
    confirmedPublicationCommits: Object.freeze([...confirmed]),
    reason,
  });
}

export function replayFutureThemeChainLedgerV1(
  records: readonly FutureThemeChainLedgerRecordV1[],
): FutureThemeChainLedgerReplayResultV1 {
  if (records.length === 0) {
    return replay("INCOMPLETE_TAIL", [], [], "NO_LEDGER_RECORDS");
  }

  const validPrefix: FutureThemeChainLedgerRecordV1[] = [];
  const confirmed: {
    readonly record: FutureThemeChainLedgerRecordV1;
    readonly evidence: FutureThemeChainLedgerPublicationEvidenceV1;
  }[] = [];
  let datasetId: string | null = null;
  let formulaId: string | null = null;
  const publicationIds = new Map<string, FutureThemeChainLedgerRecordV1>();
  const operationIds = new Map<string, FutureThemeChainLedgerRecordV1>();

  for (let index = 0; index < records.length; index += 1) {
    const record = records[index]!;
    const expectedSequence = index === 0 ? 0 : index;
    if (!validateFutureThemeChainLedgerRecordV1(record).valid) {
      return replay("CORRUPT_RECORD", validPrefix, confirmed, "LEDGER_RECORD_VALIDATION_FAILED");
    }
    if (computeFutureThemeChainLedgerRecordHashV1(record) !== record.recordHash) {
      return replay("CORRUPT_RECORD", validPrefix, confirmed, "LEDGER_RECORD_HASH_MISMATCH");
    }
    if (datasetId === null) datasetId = record.datasetId;
    if (formulaId === null) formulaId = record.formulaId;
    if (record.datasetId !== datasetId || record.formulaId !== formulaId) {
      return replay("FORK_DETECTED", validPrefix, confirmed, "CROSS_DATASET_OR_FORMULA_LINK");
    }

    if (record.sequence !== expectedSequence) {
      const sameSequence = records.slice(0, index).some((prior) => prior.sequence === record.sequence);
      const conflictingSameSequence = sameSequence && records.slice(0, index).some((prior) =>
        prior.sequence === record.sequence &&
        (prior.recordHash !== record.recordHash ||
         prior.recordId !== record.recordId ||
         prior.publicationId !== record.publicationId),
      );
      return replay(
        conflictingSameSequence ? "FORK_DETECTED" : "SEQUENCE_CONFLICT",
        validPrefix,
        confirmed,
        conflictingSameSequence ? "DUPLICATE_SEQUENCE_FORK" : "SEQUENCE_GAP_OR_DUPLICATE",
      );
    }
    if (index === 0) {
      if (record.recordType !== "GENESIS") {
        return replay("CORRUPT_RECORD", [], confirmed, "LEDGER_MUST_START_WITH_GENESIS");
      }
    } else {
      const previous = validPrefix.at(-1)!;
      if (record.previousRecordHash !== previous.recordHash) {
        return replay("HASH_CHAIN_CONFLICT", validPrefix, confirmed, "PREVIOUS_RECORD_HASH_MISMATCH");
      }
    }

    if (record.recordType === "PUBLICATION_COMMITTED") {
      const priorPublication = publicationIds.get(record.publicationId);
      if (priorPublication && (
        priorPublication.datasetId !== record.datasetId ||
        priorPublication.formulaId !== record.formulaId ||
        priorPublication.revisionId !== record.revisionId ||
        priorPublication.sqliteSha256 !== record.sqliteSha256 ||
        priorPublication.manifestSha256 !== record.manifestSha256
      )) {
        return replay("FORK_DETECTED", validPrefix, confirmed, "DUPLICATE_PUBLICATION_ID_CONFLICT");
      }
      publicationIds.set(record.publicationId, record);

      const priorOperation = operationIds.get(record.operationId);
      if (priorOperation) {
        if (computeFutureThemeChainLedgerRecordHashV1(priorOperation) !== computeFutureThemeChainLedgerRecordHashV1(record) ||
            priorOperation.recordHash !== record.recordHash) {
          return replay("FORK_DETECTED", validPrefix, confirmed, "SAME_OPERATION_DIFFERENT_IDENTITY");
        }
      } else {
        operationIds.set(record.operationId, record);
      }
    }

    if (record.recordType === "PUBLICATION_COMMITTED" && record.publicationEvidence) {
      confirmed.push(Object.freeze({
        record,
        evidence: record.publicationEvidence,
      }));
    }
    validPrefix.push(record);
  }
  return replay("VALID_PREFIX", validPrefix, confirmed, "VALID_DETERMINISTIC_PREFIX");
}
