import type {
  FutureThemeChainJournalEvidenceV1,
  FutureThemeChainJournalStateV1,
  FutureThemeChainPublicationValidationResultV1,
  FutureThemeChainJournalEvidenceTrustV1,
} from "./FutureThemeChainPublicationV1.js";
import type { FutureThemeChainPublicationErrorV1 } from "./FutureThemeChainPublicationV1.js";

const REQUIRED_EVIDENCE: Readonly<Record<
  FutureThemeChainJournalStateV1,
  Readonly<Partial<Record<FutureThemeChainJournalStateV1, FutureThemeChainJournalEvidenceV1>>>
>> = {
  PREPARED: { STAGING: "PREPARATION_CONFIRMED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  STAGING: { STAGED: "CANDIDATE_LINK_CONFIRMED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  STAGED: { VERIFYING: "STAGING_CONFIRMED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  VERIFYING: { VERIFIED: "MANIFEST_AND_CANDIDATE_VERIFIED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  VERIFIED: { PUBLISHING: "PUBLISHING_AUTHORIZED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  PUBLISHING: { PUBLISHED: "PUBLICATION_CONFIRMED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  PUBLISHED: { CURRENT_SWITCH_PENDING: "CURRENT_SWITCH_AUTHORIZED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  CURRENT_SWITCH_PENDING: { CURRENT_SELECTED: "CURRENT_POINTER_CONFIRMED", RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  CURRENT_SELECTED: { RECOVERY_REQUIRED: "INTERRUPTION_RECORDED" },
  RECOVERY_REQUIRED: {},
};

export function validateFutureThemeChainJournalTransitionV1(
  from: FutureThemeChainJournalStateV1,
  to: FutureThemeChainJournalStateV1,
  evidence: FutureThemeChainJournalEvidenceV1,
): FutureThemeChainPublicationValidationResultV1 {
  const required = REQUIRED_EVIDENCE[from]?.[to];
  if (required !== evidence) {
    const issue: FutureThemeChainPublicationErrorV1 = Object.freeze({
      code: "INVALID_JOURNAL_TRANSITION",
      message: `Illegal Journal transition ${from} -> ${to} or missing required evidence.`,
      entityId: `${from}->${to}`,
      severity: "ERROR",
    });
    return { valid: false, errors: Object.freeze([issue]) };
  }
  return { valid: true };
}

export function listFutureThemeChainJournalNextStatesV1(
  state: FutureThemeChainJournalStateV1,
): readonly FutureThemeChainJournalStateV1[] {
  return Object.freeze(Object.keys(REQUIRED_EVIDENCE[state]) as FutureThemeChainJournalStateV1[]);
}

export function describeFutureThemeChainJournalEvidenceTrustV1(
  _evidence: FutureThemeChainJournalEvidenceV1,
): FutureThemeChainJournalEvidenceTrustV1 {
  return Object.freeze({
    evidenceSuppliedByCaller: true,
    durableJournalWriteProven: false,
    candidateExistsProven: false,
    publishedAssetAtomicPublicationProven: false,
    currentPointerStateProven: false,
  });
}
