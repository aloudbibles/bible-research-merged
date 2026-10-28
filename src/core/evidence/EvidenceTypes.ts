export type EvidenceDecisionOutcome = "ACCEPTED" | "REJECTED";

export interface EvidenceAdmissionDecision {
  readonly id: string;
  readonly observationId: string;
  readonly actorAttribution: string;
  readonly outcome: EvidenceDecisionOutcome;
  readonly supersedesDecisionId?: string;
}

export interface Evidence {
  readonly id: string;
  readonly observationId: string;
  readonly establishingDecisionId: string;
}

export interface EvidenceDataset {
  readonly decisions: readonly EvidenceAdmissionDecision[];
  readonly evidence: readonly Evidence[];
}

export type EvidenceValidationResult<T> =
  | { readonly valid: true; readonly value: T }
  | { readonly valid: false; readonly error: string };

export interface EvidenceAdmissionJudgment {
  readonly decisionId: string;
  readonly observationId: string;
  readonly actorAttribution: string;
  readonly outcome: EvidenceDecisionOutcome;
  readonly evidenceId?: string;
}
