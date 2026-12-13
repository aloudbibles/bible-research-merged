import type {
  FutureThemeChainInterruptionCaseV1,
  FutureThemeChainRecoveryInputV1,
} from "../../src/core/futureThemeChainPublication/index.js";
import { decideFutureThemeChainRecoveryV1, explainFutureThemeChainRecoveryDecisionV1 } from "../../src/core/futureThemeChainPublication/index.js";

export interface DisposablePublicationRecoveryResultV1 {
  readonly decision: ReturnType<typeof decideFutureThemeChainRecoveryV1>;
  readonly explanation: ReturnType<typeof explainFutureThemeChainRecoveryDecisionV1>;
  readonly interruptionCase: FutureThemeChainInterruptionCaseV1;
  readonly evidence: FutureThemeChainRecoveryInputV1;
}

export function decideDisposablePublicationRecoveryV1(
  interruptionCase: FutureThemeChainInterruptionCaseV1,
  evidence: Omit<FutureThemeChainRecoveryInputV1, "interruptionCase">,
): DisposablePublicationRecoveryResultV1 {
  const input: FutureThemeChainRecoveryInputV1 = Object.freeze({ ...evidence, interruptionCase });
  const decision = decideFutureThemeChainRecoveryV1(input);
  return Object.freeze({
    decision,
    explanation: explainFutureThemeChainRecoveryDecisionV1(decision),
    interruptionCase,
    evidence: input,
  });
}
