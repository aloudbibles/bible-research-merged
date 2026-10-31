export interface ResearchRun {
  readonly id: string;
}

export interface ScriptureLocationResearchAnchor {
  readonly variant: "scripture-location";
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly verseNumber?: number;
  readonly endVerseNumber?: number;
}

export type ResearchAnchor = ScriptureLocationResearchAnchor;

export interface Observation {
  readonly id: string;
  readonly researchRunId: string;
  readonly content: string;
  readonly anchors: readonly ResearchAnchor[];
}

export interface ResearchSemanticReference {
  readonly kind: string;
  readonly id: string;
}

export interface EvaluationPurpose {
  readonly statement: string;
}

export interface EvaluationTargetSet {
  readonly targets: readonly ResearchSemanticReference[];
}

export interface EvaluationScope {
  readonly statement: string;
}

export interface EvaluationInputUse {
  readonly reference: ResearchSemanticReference;
  readonly use: string;
}

export interface EvaluationInputSet {
  readonly inputs: readonly EvaluationInputUse[];
}

export interface EvaluationPlan {
  readonly status: string;
  readonly content: string;
}

export interface EvaluationPlanAmendment {
  readonly content: string;
}

export interface EvaluationExecutionRecord {
  readonly status: string;
  readonly details: string;
}

export interface EvaluationCompletion {
  readonly status: string;
}

export interface EvaluationOutcome {
  readonly statement: string;
}

export interface OutcomePackage {
  readonly outcomes: readonly EvaluationOutcome[];
}

export interface DefinitionVersionReference {
  readonly id: string;
  readonly version: string;
}

export interface EvaluationOperationPlanning {
  readonly status: string;
}

export interface TransformApplication {
  readonly kind: "transform-application";
  readonly localId: string;
  readonly definition: DefinitionVersionReference;
  readonly planning: EvaluationOperationPlanning;
  readonly execution: EvaluationExecutionRecord;
}

export interface CompositionApplication {
  readonly kind: "composition-application";
  readonly localId: string;
  readonly definition: DefinitionVersionReference;
  readonly planning: EvaluationOperationPlanning;
  readonly execution: EvaluationExecutionRecord;
}

export interface ResearcherOperation {
  readonly kind: "researcher-operation";
  readonly localId: string;
  readonly description: string;
  readonly planning: EvaluationOperationPlanning;
  readonly execution: EvaluationExecutionRecord;
}

export type EvaluationOperation =
  | TransformApplication
  | CompositionApplication
  | ResearcherOperation;

export interface TransformResult {
  readonly kind: "transform-result";
  readonly localId: string;
  readonly producedBy: string;
  readonly outcome: string;
  readonly content: string;
}

export interface RelationResult {
  readonly kind: "relation-result";
  readonly localId: string;
  readonly producedBy: string;
  readonly outcome: string;
  readonly content: string;
}

export interface DerivedRelationResult {
  readonly kind: "derived-relation-result";
  readonly localId: string;
  readonly producedBy: string;
  readonly derivedFrom: readonly string[];
  readonly outcome: string;
  readonly content: string;
}

export interface ResearcherJudgment {
  readonly kind: "researcher-judgment";
  readonly localId: string;
  readonly producedBy: string;
  readonly outcome: string;
  readonly content: string;
}

export type EvaluationResult =
  | TransformResult
  | RelationResult
  | DerivedRelationResult
  | ResearcherJudgment;

export interface EvaluationAmbiguityRecord {
  readonly localId: string;
  readonly operationId: string | null;
  readonly statement: string;
}

export interface EvaluationStopRecord {
  readonly localId: string;
  readonly kind: "legal-stop" | "blocked";
  readonly operationId: string | null;
  readonly statement: string;
}

/**
 * Subordinate retained history owned by exactly one Evaluation. Every
 * localId is addressable only within its owning Evaluation and does not
 * create a global entity identity.
 */
export interface EvaluationExecutionHistory {
  readonly operations: readonly EvaluationOperation[];
  readonly results: readonly EvaluationResult[];
  readonly ambiguities: readonly EvaluationAmbiguityRecord[];
  readonly stops: readonly EvaluationStopRecord[];
}

export interface Evaluation {
  readonly id: string;
  readonly researchRunId: string;
  readonly purpose: EvaluationPurpose;
  readonly targetSet: EvaluationTargetSet;
  readonly scope: EvaluationScope;
  readonly inputSet: EvaluationInputSet;
  readonly plan: EvaluationPlan | null;
  readonly planAmendments: readonly EvaluationPlanAmendment[];
  readonly executionRecord: EvaluationExecutionRecord | null;
  readonly executionHistory: EvaluationExecutionHistory;
  readonly completion: EvaluationCompletion;
  readonly outcomePackage: OutcomePackage | null;
  readonly formalClosure?: EvaluationFormalClosure;
}

/**
 * Explicit closure act, not a Completion status. The declared inventory is
 * checked against retained material; completeness beyond recorded material
 * remains an auditable researcher obligation, not a validator inference.
 */
export interface EvaluationFormalClosure {
  readonly executionDisposition: "finished" | "definitively-ceased";
  readonly noFurtherExecution: true;
  readonly materialHistory: {
    readonly complete: true;
    readonly localIds: readonly string[];
    readonly outcomeStatements: readonly string[];
  };
}

export interface EvaluationReference {
  readonly evaluationId: string;
  readonly resultLocalIds?: readonly string[];
}

export interface Subject {
  readonly references: readonly ResearchSemanticReference[];
}

export interface EvaluationBasis {
  readonly evaluations: readonly EvaluationReference[];
}

export interface EpistemicStatement {
  readonly statement: string;
}

export interface BoundarySet {
  readonly kind: "boundary-set";
  readonly items: readonly string[];
}

export interface MaterialUnresolvedSet {
  readonly kind: "material-unresolved-set";
  readonly items: readonly string[];
}

export interface AssessmentCompletion {
  readonly status: "completed";
}

export interface Assessment {
  readonly id: string;
  readonly researchRunId: string;
  readonly subject: Subject;
  readonly evaluationBasis: EvaluationBasis;
  readonly epistemicStatement: EpistemicStatement;
  readonly boundarySet: BoundarySet;
  readonly materialUnresolvedSet: MaterialUnresolvedSet;
  readonly completion?: AssessmentCompletion;
  readonly reconsiders?: readonly string[];
}

export interface ResearchState {
  readonly runs: readonly ResearchRun[];
  readonly observations: readonly Observation[];
}

export type ResearchValidationResult<T> =
  | { readonly valid: true; readonly value: T }
  | { readonly valid: false; readonly error: string };
