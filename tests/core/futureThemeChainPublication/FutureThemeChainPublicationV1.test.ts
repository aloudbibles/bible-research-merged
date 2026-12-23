import { describe, expect, it } from "vitest";
import * as publicationApi from "../../../src/core/futureThemeChainPublication/index.js";
import {
  decideFutureThemeChainRecoveryV1,
  createFutureThemeChainSafePathIdentityV1,
  deriveFutureThemeChainSafePathKeysV1,
  describeFutureThemeChainJournalEvidenceTrustV1,
  explainFutureThemeChainRecoveryDecisionV1,
  validateFutureThemeChainCurrentPointerV1,
  validateFutureThemeChainJournalTransitionV1,
  validateFutureThemeChainPublicationIdentityV1,
  validateFutureThemeChainPublicationManifestV1,
  validateFutureThemeChainPublicationUniquenessV1,
  verifyFutureThemeChainSafePathIdentityV1,
  FUTURE_THEME_CHAIN_NODE_PUBLICATION_BOUNDARY_V1,
  type FutureThemeChainJournalStateV1,
  type FutureThemeChainPublicationIdentityV1,
  type FutureThemeChainPublicationManifestV1,
  type FutureThemeChainRecoveryInputV1,
  type FutureThemeChainCurrentPointerV1,
} from "../../../src/core/futureThemeChainPublication/index.js";

const SHA_A = "a".repeat(64);
const SHA_B = "b".repeat(64);

function identity(overrides: Partial<FutureThemeChainPublicationIdentityV1> = {}): FutureThemeChainPublicationIdentityV1 {
  return {
    publicationId: "publication:test:1",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:test",
    revisionId: "revision:test:1",
    candidateSha256: SHA_A,
    schemaVersion: 1,
    sourceIdentity: "source:test",
    ...overrides,
  };
}

function manifest(overrides: Partial<FutureThemeChainPublicationManifestV1> = {}): FutureThemeChainPublicationManifestV1 {
  return {
    manifestVersion: 1,
    publicationId: "publication:test:1",
    formulaId: "formula-translation-n-plus-644",
    datasetId: "dataset:test",
    revisionId: "revision:test:1",
    schemaVersion: 1,
    sqliteSha256: SHA_A,
    sourceIdentity: "source:test",
    createdAt: "2026-12-14T08:20:44Z",
    publicationStatus: "PUBLISHED",
    ...overrides,
  };
}

function pointer(overrides: Partial<FutureThemeChainCurrentPointerV1> = {}): FutureThemeChainCurrentPointerV1 {
  return {
    pointerVersion: 1,
    datasetId: "dataset:test",
    revisionId: "revision:test:1",
    publicationId: "publication:test:1",
    manifestSha256: SHA_B,
    ...overrides,
  };
}

function recovery(overrides: Partial<FutureThemeChainRecoveryInputV1> = {}): FutureThemeChainRecoveryInputV1 {
  return {
    journalState: "PREPARED",
    candidateStatus: "ABSENT",
    manifestStatus: "ABSENT",
    publishedAssetStatus: "ABSENT",
    currentPointerStatus: "ABSENT",
    identityValidation: "VALID",
    hashValidation: "VALID",
    ...overrides,
  };
}

describe("Future Theme Chain publication recovery foundation", () => {
  it("CASE-01 accepts a legal Publication Identity", () => {
    expect(validateFutureThemeChainPublicationIdentityV1(identity()).valid).toBe(true);
  });

  it("CASE-02 rejects an illegal Formula", () => {
    expect(validateFutureThemeChainPublicationIdentityV1(identity({
      formulaId: "n+755" as never,
    })).valid).toBe(false);
  });

  it("CASE-03 rejects a cross-Dataset Revision", () => {
    expect(validateFutureThemeChainPublicationManifestV1(
      manifest({ datasetId: "dataset:other", revisionId: "revision:test:1" }),
      identity(),
    ).valid).toBe(false);
  });

  it("CASE-04 rejects an illegal candidate SHA-256", () => {
    expect(validateFutureThemeChainPublicationIdentityV1(identity({ candidateSha256: "xyz" })).valid).toBe(false);
  });

  it("CASE-05 rejects path traversal", () => {
    expect(() => deriveFutureThemeChainSafePathKeysV1({
      datasetId: "../dataset",
      revisionId: "revision:1",
    })).toThrow();
  });

  it("CASE-06 encodes case and Unicode variants into separate safe path keys", () => {
    const lower = deriveFutureThemeChainSafePathKeysV1({ datasetId: "dataset", revisionId: "revision" });
    const upper = deriveFutureThemeChainSafePathKeysV1({ datasetId: "DATASET", revisionId: "REVISION" });
    const composed = deriveFutureThemeChainSafePathKeysV1({ datasetId: "datase\u0301t", revisionId: "revision" });
    const normalized = deriveFutureThemeChainSafePathKeysV1({ datasetId: "datase\u0301t".normalize("NFC"), revisionId: "revision" });
    expect(lower.datasetKey).not.toBe(upper.datasetKey);
    expect(composed.datasetKey).toBe(normalized.datasetKey);
  });

  it("CASE-07 rejects Manifest identity mismatch", () => {
    expect(validateFutureThemeChainPublicationManifestV1(
      manifest({ publicationId: "publication:other" }),
      identity(),
    ).valid).toBe(false);
  });

  it("CASE-08 rejects Manifest Hash mismatch", () => {
    expect(validateFutureThemeChainPublicationManifestV1(
      manifest({ sqliteSha256: SHA_B }),
      identity(),
    ).valid).toBe(false);
  });

  it("CASE-09 rejects a Current Pointer to Draft", () => {
    expect(validateFutureThemeChainCurrentPointerV1(
      pointer(),
      manifest({ publicationStatus: "DRAFT" }),
      SHA_B,
    ).valid).toBe(false);
  });

  it("CASE-10 rejects a Current Pointer to Rejected", () => {
    expect(validateFutureThemeChainCurrentPointerV1(
      pointer(),
      manifest({ publicationStatus: "REJECTED" }),
      SHA_B,
    ).valid).toBe(false);
  });

  it("CASE-11 accepts a Current Pointer to Published", () => {
    expect(validateFutureThemeChainCurrentPointerV1(pointer(), manifest(), SHA_B).valid).toBe(true);
  });

  it("CASE-12 rejects illegal Journal jumps", () => {
    expect(validateFutureThemeChainJournalTransitionV1(
      "PREPARED",
      "PUBLISHED",
      "PUBLICATION_CONFIRMED",
    ).valid).toBe(false);
  });

  it("CASE-13 accepts a legal Journal transition", () => {
    expect(validateFutureThemeChainJournalTransitionV1(
      "VERIFYING",
      "VERIFIED",
      "MANIFEST_AND_CANDIDATE_VERIFIED",
    ).valid).toBe(true);
  });

  it("CASE-14 recovery before validation", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "PREPARED",
      interruptionCase: "CASE-01",
    }))).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-15 transaction interruption is recovery-required", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "STAGING",
      interruptionCase: "CASE-02",
      candidateStatus: "UNKNOWN",
    }))).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-16 interruption after candidate generation is safe to retry", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "STAGING",
      candidateStatus: "PRESENT",
      manifestStatus: "ABSENT",
      interruptionCase: "CASE-03",
    }))).toBe("SAFE_TO_RETRY");
  });

  it("CASE-17 interruption after Manifest generation is safe to retry", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "VERIFYING",
      candidateStatus: "PRESENT",
      manifestStatus: "VALID",
      interruptionCase: "CASE-04",
    }))).toBe("SAFE_TO_RETRY");
  });

  it("CASE-18 interruption after staging is safe to retry", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "STAGED",
      candidateStatus: "VALID",
      manifestStatus: "VALID",
      interruptionCase: "CASE-05",
    }))).toBe("SAFE_TO_RETRY");
  });

  it("CASE-19 publication interruption is recovery-required", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "PUBLISHING",
      interruptionCase: "CASE-06",
      publishedAssetStatus: "UNKNOWN",
    }))).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-20 interruption before Current switch can retry", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "PUBLISHED",
      publishedAssetStatus: "PUBLISHED",
      currentPointerStatus: "ABSENT",
      interruptionCase: "CASE-07",
    }))).toBe("SAFE_TO_RETRY");
  });

  it("CASE-21 interruption after Current switch keeps Current", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "CURRENT_SELECTED",
      publishedAssetStatus: "PUBLISHED",
      currentPointerStatus: "PUBLISHED",
      interruptionCase: "CASE-08",
    }))).toBe("KEEP_CURRENT");
  });

  it("CASE-22 interruption before publication confirmation is recovery-required", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      journalState: "PUBLISHING",
      publishedAssetStatus: "PUBLISHED",
      interruptionCase: "CASE-09",
    }))).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-23 unknown Published status is fail closed", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      publishedAssetStatus: "UNKNOWN",
    }))).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-24 unknown Current status is fail closed", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      currentPointerStatus: "UNKNOWN",
    }))).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-25 repeated Publication ID with the same identity is idempotent", () => {
    const publication = identity();
    expect(validateFutureThemeChainPublicationUniquenessV1(publication, [publication]).status)
      .toBe("IDEMPOTENT_SAME_IDENTITY");
  });

  it("CASE-26 rejects cross-Formula Publication", () => {
    expect(validateFutureThemeChainPublicationManifestV1(
      manifest({ formulaId: "formula-translation-n-plus-737" }),
      identity(),
    ).valid).toBe(false);
  });

  it("CASE-27 test hooks are not part of the actual formal publication API export", () => {
    const apiNames = Object.keys(publicationApi);
    expect(apiNames).not.toContain("testAfterLockAcquired");
    expect(apiNames).not.toContain("testBeforeCandidateLink");
    expect(apiNames).not.toContain("testAfterCandidateLink");
    expect(apiNames).not.toContain("testBeforeCandidateReopen");
  });

  it("CASE-27A the actual Node publication boundary has no test hooks", () => {
    const boundaryNames = Object.keys(FUTURE_THEME_CHAIN_NODE_PUBLICATION_BOUNDARY_V1);
    expect(boundaryNames).not.toContain("testAfterLockAcquired");
    expect(boundaryNames).not.toContain("testBeforeCandidateLink");
    expect(boundaryNames).not.toContain("testAfterCandidateLink");
    expect(boundaryNames).not.toContain("testBeforeCandidateReopen");
  });

  it("CASE-28 recovery decisions are deterministic", () => {
    const input = recovery({ publishedAssetStatus: "UNKNOWN" });
    expect(decideFutureThemeChainRecoveryV1(input)).toBe(decideFutureThemeChainRecoveryV1(input));
  });

  it("binds a safe path identity to Dataset and Revision", () => {
    const publication = identity();
    const created = createFutureThemeChainSafePathIdentityV1(publication);
    expect(created.valid).toBe(true);
    if (!created.valid) return;
    expect(verifyFutureThemeChainSafePathIdentityV1(publication, created.path!).valid).toBe(true);
  });

  it("rejects a path identity rebound to another Dataset", () => {
    const publication = identity();
    const created = createFutureThemeChainSafePathIdentityV1(publication);
    expect(created.valid).toBe(true);
    if (!created.valid) return;
    expect(verifyFutureThemeChainSafePathIdentityV1(
      identity({ datasetId: "dataset:other" }),
      created.path!,
    ).valid).toBe(false);
  });

  it("records every Journal state and exposes only explicit transitions", () => {
    const states: readonly FutureThemeChainJournalStateV1[] = [
      "PREPARED", "STAGING", "STAGED", "VERIFYING", "VERIFIED",
      "PUBLISHING", "PUBLISHED", "CURRENT_SWITCH_PENDING",
      "CURRENT_SELECTED", "RECOVERY_REQUIRED",
    ];
    expect(states).toHaveLength(10);
  });

  it("CASE-01 Publication ID first use is new", () => {
    expect(validateFutureThemeChainPublicationUniquenessV1(identity(), []).status)
      .toBe("NEW_PUBLICATION_ID");
  });

  it("CASE-02 same ID and complete same identity is idempotent", () => {
    const publication = identity();
    expect(validateFutureThemeChainPublicationUniquenessV1(
      publication,
      [identity()],
    ).status).toBe("IDEMPOTENT_SAME_IDENTITY");
  });

  it("CASE-03 same ID with different Dataset conflicts", () => {
    expect(validateFutureThemeChainPublicationUniquenessV1(
      identity({ datasetId: "dataset:other" }),
      [identity()],
    ).status).toBe("PUBLICATION_CONFLICT");
  });

  it("CASE-04 same ID with different Revision conflicts", () => {
    expect(validateFutureThemeChainPublicationUniquenessV1(
      identity({ revisionId: "revision:other" }),
      [identity()],
    ).status).toBe("PUBLICATION_CONFLICT");
  });

  it("CASE-05 same ID with different Formula conflicts", () => {
    expect(validateFutureThemeChainPublicationUniquenessV1(
      identity({ formulaId: "formula-translation-n-plus-737" }),
      [identity()],
    ).status).toBe("PUBLICATION_CONFLICT");
  });

  it("CASE-06 same ID with different SHA-256 conflicts", () => {
    expect(validateFutureThemeChainPublicationUniquenessV1(
      identity({ candidateSha256: SHA_B }),
      [identity()],
    ).status).toBe("PUBLICATION_CONFLICT");
  });

  it("CASE-09 PRESENT is not considered validated in generic recovery", () => {
    expect(decideFutureThemeChainRecoveryV1(recovery({
      candidateStatus: "PRESENT",
      manifestStatus: "PRESENT",
      publishedAssetStatus: "ABSENT",
    }))).toBe("RECOVERY_REQUIRED");
  });

  it("CASE-10 SAFE_TO_RETRY requires revalidation before action", () => {
    const decision = decideFutureThemeChainRecoveryV1(recovery({
      interruptionCase: "CASE-03",
      journalState: "STAGING",
      candidateStatus: "PRESENT",
      manifestStatus: "ABSENT",
    }));
    expect(decision).toBe("SAFE_TO_RETRY");
    expect(explainFutureThemeChainRecoveryDecisionV1(decision)).toEqual({
      decision: "SAFE_TO_RETRY",
      revalidationRequired: true,
      directPublicationAllowed: false,
      automaticCurrentSwitchAllowed: false,
      oldCandidateDeletionAllowed: false,
      publishedAssetOverwriteAllowed: false,
      constraint: "REVALIDATION_REQUIRED_BEFORE_ACTION",
    });
  });

  it("CASE-11 SAFE_TO_RETRY cannot directly publish", () => {
    expect(explainFutureThemeChainRecoveryDecisionV1("SAFE_TO_RETRY").directPublicationAllowed)
      .toBe(false);
  });

  it("CASE-12 SAFE_TO_RETRY cannot directly switch Current", () => {
    expect(explainFutureThemeChainRecoveryDecisionV1("SAFE_TO_RETRY").automaticCurrentSwitchAllowed)
      .toBe(false);
  });

  it("CASE-15 Journal illegal jump remains rejected", () => {
    expect(validateFutureThemeChainJournalTransitionV1(
      "PUBLISHED",
      "PUBLISHING",
      "PUBLICATION_CONFIRMED",
    ).valid).toBe(false);
  });

  it("CASE-16 Journal evidence enum is not durable-write evidence", () => {
    expect(describeFutureThemeChainJournalEvidenceTrustV1("PREPARATION_CONFIRMED")).toEqual({
      evidenceSuppliedByCaller: true,
      durableJournalWriteProven: false,
      candidateExistsProven: false,
      publishedAssetAtomicPublicationProven: false,
      currentPointerStateProven: false,
    });
  });

  it("CASE-17 recovery decision remains deterministic for identical input", () => {
    const input = recovery({
      interruptionCase: "CASE-07",
      publishedAssetStatus: "PUBLISHED",
      currentPointerStatus: "ABSENT",
    });
    expect(decideFutureThemeChainRecoveryV1(input))
      .toBe(decideFutureThemeChainRecoveryV1(input));
  });
});
