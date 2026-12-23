import type {
  FutureThemeChainRecoveryDecisionV1,
  FutureThemeChainRecoveryInputV1,
  FutureThemeChainRecoveryDecisionExplanationV1,
} from "./FutureThemeChainPublicationV1.js";

function knownValidated(status: string): boolean {
  return status === "VALID";
}

export function decideFutureThemeChainRecoveryV1(
  input: FutureThemeChainRecoveryInputV1,
): FutureThemeChainRecoveryDecisionV1 {
  if (input.identityValidation === "INVALID" || input.hashValidation === "INVALID") {
    return "MANUAL_INTERVENTION";
  }
  if (input.identityValidation === "UNKNOWN" || input.hashValidation === "UNKNOWN") {
    return "RECOVERY_REQUIRED";
  }

  if (input.candidateStatus === "UNKNOWN" ||
      input.manifestStatus === "UNKNOWN" ||
      input.publishedAssetStatus === "UNKNOWN" ||
      input.currentPointerStatus === "UNKNOWN") {
    return "RECOVERY_REQUIRED";
  }

  if (input.interruptionCase === "CASE-08") {
    if (input.currentPointerStatus === "PUBLISHED" &&
        input.publishedAssetStatus === "PUBLISHED" &&
        input.identityValidation === "VALID" &&
        input.hashValidation === "VALID") {
      return "KEEP_CURRENT";
    }
    return "RECOVERY_REQUIRED";
  }
  if (input.interruptionCase === "CASE-09") {
    return "RECOVERY_REQUIRED";
  }
  if (input.interruptionCase === "CASE-06") {
    return "RECOVERY_REQUIRED";
  }

  if (input.interruptionCase === "CASE-01" ||
      input.interruptionCase === "CASE-02") {
    return "RECOVERY_REQUIRED";
  }

  if (input.interruptionCase === "CASE-03" ||
      input.interruptionCase === "CASE-04" ||
      input.interruptionCase === "CASE-05") {
    if ((input.candidateStatus === "VALID" ||
         ((input.interruptionCase === "CASE-03" ||
           input.interruptionCase === "CASE-04") &&
          input.candidateStatus === "PRESENT")) &&
        input.publishedAssetStatus === "ABSENT" &&
        input.currentPointerStatus === "ABSENT" &&
        (input.interruptionCase === "CASE-03"
          ? input.manifestStatus === "ABSENT"
          : knownValidated(input.manifestStatus))) {
      return "SAFE_TO_RETRY";
    }
    return "RECOVERY_REQUIRED";
  }

  if (input.interruptionCase === "CASE-07") {
    if (input.publishedAssetStatus === "PUBLISHED" &&
        input.currentPointerStatus === "ABSENT") {
      return "SAFE_TO_RETRY";
    }
    return "RECOVERY_REQUIRED";
  }

  if (input.journalState === "RECOVERY_REQUIRED") return "RECOVERY_REQUIRED";
  if (input.currentPointerStatus === "PUBLISHED" &&
      input.publishedAssetStatus === "PUBLISHED") {
    return "KEEP_CURRENT";
  }
  if (input.publishedAssetStatus === "ABSENT" &&
      input.candidateStatus === "VALID" &&
      input.manifestStatus === "VALID") {
    return "SAFE_TO_RETRY";
  }
  return "RECOVERY_REQUIRED";
}

export function explainFutureThemeChainRecoveryDecisionV1(
  decision: FutureThemeChainRecoveryDecisionV1,
): FutureThemeChainRecoveryDecisionExplanationV1 {
  if (decision === "SAFE_TO_RETRY") {
    return Object.freeze({
      decision,
      revalidationRequired: true,
      directPublicationAllowed: false,
      automaticCurrentSwitchAllowed: false,
      oldCandidateDeletionAllowed: false,
      publishedAssetOverwriteAllowed: false,
      constraint: "REVALIDATION_REQUIRED_BEFORE_ACTION",
    });
  }
  return Object.freeze({
    decision,
    revalidationRequired: decision !== "KEEP_CURRENT",
    directPublicationAllowed: false,
    automaticCurrentSwitchAllowed: false,
    oldCandidateDeletionAllowed: false,
    publishedAssetOverwriteAllowed: false,
  });
}
