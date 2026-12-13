export type FutureThemeChainFormulaCodeV1 = "n+644" | "n+737";

export type FutureThemeChainFormulaIdV1 =
  | "formula-translation-n-plus-644"
  | "formula-translation-n-plus-737";

export type FutureThemeChainPublicationStatusV1 =
  | "DRAFT"
  | "VALIDATED"
  | "STAGING"
  | "STAGED"
  | "REJECTED"
  | "PUBLISHED"
  | "SUPERSEDED"
  | "RECOVERY_REQUIRED";

export interface FutureThemeChainPublicationIdentityV1 {
  readonly publicationId: string;
  readonly formulaId: FutureThemeChainFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly candidateSha256: string;
  readonly schemaVersion: number;
  readonly sourceIdentity: string;
}

export interface FutureThemeChainPublicationManifestV1 {
  readonly manifestVersion: 1;
  readonly publicationId: string;
  readonly formulaId: FutureThemeChainFormulaIdV1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly schemaVersion: number;
  readonly sqliteSha256: string;
  readonly sourceIdentity: string;
  readonly createdAt: string;
  readonly publicationStatus: "DRAFT" | "VALIDATED" | "PUBLISHED" | "REJECTED";
}

export interface FutureThemeChainCurrentPointerV1 {
  readonly pointerVersion: 1;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly publicationId: string;
  readonly manifestSha256: string;
}

export type FutureThemeChainJournalStateV1 =
  | "PREPARED"
  | "STAGING"
  | "STAGED"
  | "VERIFYING"
  | "VERIFIED"
  | "PUBLISHING"
  | "PUBLISHED"
  | "CURRENT_SWITCH_PENDING"
  | "CURRENT_SELECTED"
  | "RECOVERY_REQUIRED";

export type FutureThemeChainJournalEvidenceV1 =
  | "PREPARATION_CONFIRMED"
  | "CANDIDATE_LINK_CONFIRMED"
  | "STAGING_CONFIRMED"
  | "MANIFEST_AND_CANDIDATE_VERIFIED"
  | "PUBLISHING_AUTHORIZED"
  | "PUBLICATION_CONFIRMED"
  | "CURRENT_SWITCH_AUTHORIZED"
  | "CURRENT_POINTER_CONFIRMED"
  | "INTERRUPTION_RECORDED";

export type FutureThemeChainRecoveryDecisionV1 =
  | "SAFE_TO_RETRY"
  | "KEEP_CURRENT"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION";

export type FutureThemeChainInterruptionCaseV1 =
  | "CASE-01"
  | "CASE-02"
  | "CASE-03"
  | "CASE-04"
  | "CASE-05"
  | "CASE-06"
  | "CASE-07"
  | "CASE-08"
  | "CASE-09";

export type FutureThemeChainEvidenceStatusV1 =
  | "UNKNOWN"
  | "ABSENT"
  | "PRESENT"
  | "VALID"
  | "INVALID"
  | "PUBLISHED"
  | "DRAFT"
  | "VALIDATED"
  | "REJECTED"
  | "STAGING"
  | "RECOVERY_REQUIRED";

export interface FutureThemeChainRecoveryInputV1 {
  readonly journalState: FutureThemeChainJournalStateV1;
  readonly candidateStatus: FutureThemeChainEvidenceStatusV1;
  readonly manifestStatus: FutureThemeChainEvidenceStatusV1;
  readonly publishedAssetStatus: FutureThemeChainEvidenceStatusV1;
  readonly currentPointerStatus: FutureThemeChainEvidenceStatusV1;
  readonly identityValidation: "VALID" | "INVALID" | "UNKNOWN";
  readonly hashValidation: "VALID" | "INVALID" | "UNKNOWN";
  readonly interruptionCase?: FutureThemeChainInterruptionCaseV1;
}

export interface FutureThemeChainSafePathIdentityV1 {
  readonly publicationRoot: "publication-root";
  readonly datasetKey: string;
  readonly revisionKey: string;
  readonly candidateRelativePath: readonly ["datasets", string, "revisions", string, "candidate.sqlite"];
  readonly manifestRelativePath: readonly ["datasets", string, "revisions", string, "manifest.json"];
}

export type FutureThemeChainPublicationErrorCodeV1 =
  | "INVALID_PUBLICATION_IDENTITY"
  | "INVALID_MANIFEST"
  | "HASH_MISMATCH"
  | "SCHEMA_MISMATCH"
  | "FORMULA_MISMATCH"
  | "DATASET_MISMATCH"
  | "REVISION_MISMATCH"
  | "INVALID_CURRENT_POINTER"
  | "INVALID_JOURNAL_TRANSITION"
  | "PUBLICATION_CONFLICT"
  | "LOCK_CONFLICT"
  | "RECOVERY_REQUIRED"
  | "MANUAL_INTERVENTION_REQUIRED";

export type FutureThemeChainPublicationErrorSeverityV1 =
  | "ERROR"
  | "CONFLICT"
  | "RECOVERY";

export interface FutureThemeChainPublicationErrorV1 {
  readonly code: FutureThemeChainPublicationErrorCodeV1;
  readonly message: string;
  readonly entityId: string;
  readonly severity: FutureThemeChainPublicationErrorSeverityV1;
}

export type FutureThemeChainPublicationValidationResultV1 =
  | { readonly valid: true }
  | { readonly valid: false; readonly errors: readonly FutureThemeChainPublicationErrorV1[] };

export type FutureThemeChainPublicationUniquenessStatusV1 =
  | "NEW_PUBLICATION_ID"
  | "IDEMPOTENT_SAME_IDENTITY"
  | "PUBLICATION_CONFLICT";

export type FutureThemeChainPublicationUniquenessResultV1 =
  | {
      readonly valid: true;
      readonly status:
        | "NEW_PUBLICATION_ID"
        | "IDEMPOTENT_SAME_IDENTITY";
    }
  | {
      readonly valid: false;
      readonly status: "PUBLICATION_CONFLICT";
      readonly errors: readonly FutureThemeChainPublicationErrorV1[];
    };

export type FutureThemeChainSafeRetryConstraintV1 =
  "REVALIDATION_REQUIRED_BEFORE_ACTION";

export interface FutureThemeChainRecoveryDecisionExplanationV1 {
  readonly decision: FutureThemeChainRecoveryDecisionV1;
  readonly revalidationRequired: boolean;
  readonly directPublicationAllowed: false;
  readonly automaticCurrentSwitchAllowed: false;
  readonly oldCandidateDeletionAllowed: false;
  readonly publishedAssetOverwriteAllowed: false;
  readonly constraint?: FutureThemeChainSafeRetryConstraintV1;
}

export interface FutureThemeChainJournalEvidenceTrustV1 {
  readonly evidenceSuppliedByCaller: true;
  readonly durableJournalWriteProven: false;
  readonly candidateExistsProven: false;
  readonly publishedAssetAtomicPublicationProven: false;
  readonly currentPointerStateProven: false;
}

export interface FutureThemeChainNodePublicationBoundaryV1 {
  readonly kind: "FUTURE_THEME_CHAIN_NODE_ONLY_PUBLICATION_BOUNDARY_V1";
  readonly runtime: "NODE_ONLY";
  readonly mutate: false;
}

export const FUTURE_THEME_CHAIN_NODE_PUBLICATION_BOUNDARY_V1: FutureThemeChainNodePublicationBoundaryV1 =
  Object.freeze({
    kind: "FUTURE_THEME_CHAIN_NODE_ONLY_PUBLICATION_BOUNDARY_V1",
    runtime: "NODE_ONLY",
    mutate: false,
  });
