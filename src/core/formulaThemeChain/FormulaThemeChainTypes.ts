export type ThemeFormulaId = string;
export type ThemeChainProjectId = string;
export type ThemeChainRevisionId = string;
export type ThemeChainNodeId = string;
export type ThemeChainBranchId = string;
export type ThemeChainComparisonId = string;
export type ContributionId = string;
export type ContributorId = string;

export interface ScriptureReference {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
  readonly verseStart: number;
  readonly verseEnd: number;
  readonly wholeChapter?: true;
}

export type ThemeFormulaStatus = "proposed" | "active" | "deprecated";

export interface FormulaBookScope {
  readonly workCode: string;
  readonly bookNumbers: readonly number[];
}

export interface ThemeFormula {
  readonly id: ThemeFormulaId;
  readonly expression: string;
  readonly title: string;
  readonly summary: string;
  readonly sourceScopes: readonly FormulaBookScope[];
  readonly targetScopes: readonly FormulaBookScope[];
  readonly status: ThemeFormulaStatus;
  readonly projectIds: readonly ThemeChainProjectId[];
}

export type ThemeChainPublicationStatus =
  | "exploratory"
  | "published-partial"
  | "published-complete"
  | "inactive";

export interface ThemeChainScope {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterStart: number;
  readonly chapterEnd: number;
}

export type ScopeAssessment =
  | "unexamined"
  | "no-link-observed"
  | "link-proposed"
  | "partially-supported"
  | "link-supported"
  | "counterevidence-observed";

export interface ThemeChainCoverageClaim {
  readonly id: string;
  readonly scope: ThemeChainScope;
  readonly assessment: ScopeAssessment;
  readonly note: string;
}

export type ThemeChainCompleteness =
  | "exploratory"
  | "partial"
  | "substantially-covered"
  | "complete";

export interface ThemeChainCoverage {
  readonly completeness: ThemeChainCompleteness;
  readonly claims: readonly ThemeChainCoverageClaim[];
  readonly coverageNote: string;
}

export interface ThemeChainProject {
  readonly id: ThemeChainProjectId;
  readonly formulaId: ThemeFormulaId;
  readonly title: string;
  readonly summary: string;
  readonly declaredScopes: readonly ThemeChainScope[];
  readonly coverage: ThemeChainCoverage;
  readonly publicationStatus: ThemeChainPublicationStatus;
  readonly currentRevisionId: ThemeChainRevisionId | null;
  readonly sourceKind?: "NATIVE_FORMULA" | "REVIEWED_THEME_CHAIN";
}

export type ThemeChainEvidenceStatus =
  | "observation"
  | "supported"
  | "contested"
  | "unresolved";

export type ThemeChainRelation =
  | "origin"
  | "development"
  | "contrast"
  | "turning-point"
  | "response"
  | "fulfillment";

export interface ThemeChainNode {
  readonly id: ThemeChainNodeId;
  readonly order: number;
  readonly title: string;
  readonly explanation: string;
  readonly references: readonly ScriptureReference[];
  readonly relationToPrevious: ThemeChainRelation | null;
  readonly evidenceStatus: ThemeChainEvidenceStatus;
  readonly reviewedThemeChain?: Readonly<{
    readonly sequenceNo: number;
    readonly researchStatus: string;
    readonly researchConfidence: string;
    readonly boundaryCounterevidence: string | null;
    readonly transitionLabel: string | null;
    readonly transitionExplanation: string | null;
    readonly transitionStrengthLabel: string | null;
    readonly memberContent: readonly Readonly<{
      readonly memberId: string;
      readonly chapterMemberId: string;
      readonly chapterNumber: number;
      readonly summary: string;
      readonly actionChain: string | null;
    }>[];
    readonly steps: readonly Readonly<{
      readonly themeStepId: string;
      readonly rowType: string;
      readonly focus: string;
      readonly correspondence: string | null;
      readonly evidenceStrength: string;
      readonly supportAssessment: string;
      readonly anomaly: string | null;
      readonly interpretation: string | null;
    }>[];
    readonly notes: readonly Readonly<{
      readonly noteType: string;
      readonly title: string;
      readonly content: string;
    }>[];
  }>;
}

export type ThemeChainBranchStatus =
  | "attached"
  | "partially-attached"
  | "detached"
  | "contested"
  | "deferred";

export type ThemeChainBranchKind =
  | "branch"
  | "bridge"
  | "counterevidence"
  | "foreshadowing"
  | "mirror"
  | "unclassified";

export interface ThemeChainBranch {
  readonly id: ThemeChainBranchId;
  readonly parentNodeId: ThemeChainNodeId;
  readonly title: string;
  readonly references: readonly ScriptureReference[];
  readonly kind: ThemeChainBranchKind;
  readonly status: ThemeChainBranchStatus;
  readonly observation: string;
  readonly attachmentNote: string | null;
  readonly targetNodeId: ThemeChainNodeId | null;
  readonly evidenceStatus: ThemeChainEvidenceStatus;
  readonly comparisonId: ThemeChainComparisonId | null;
}

export type ThemeChainResearchSubject =
  | { readonly kind: "node"; readonly nodeId: ThemeChainNodeId }
  | { readonly kind: "branch"; readonly branchId: ThemeChainBranchId };

export interface ParallelPassage {
  readonly label: string;
  readonly references: readonly ScriptureReference[];
}

export type ParallelRelationship =
  | "same-direction"
  | "opposite-direction"
  | "partial"
  | "bridge"
  | "counterexample"
  | "unresolved";

export interface ParallelComparisonDetail {
  readonly sharedQuestion: string;
  readonly leftSubject: string;
  readonly rightSubject: string;
  readonly leftAction: string;
  readonly rightAction: string;
  readonly leftObject: string;
  readonly rightObject: string;
  readonly leftStateChange: string;
  readonly rightStateChange: string;
  readonly leftGodRelationshipChange: string | null;
  readonly rightGodRelationshipChange: string | null;
  readonly relationship: ParallelRelationship;
  readonly conclusion: string;
}

export type ParallelAssessment =
  | "supported"
  | "partially-supported"
  | "insufficient-evidence"
  | "counterevidence"
  | "unresolved";

export interface ThemeChainParallelComparison {
  readonly id: ThemeChainComparisonId;
  readonly subject: ThemeChainResearchSubject;
  readonly left: ParallelPassage;
  readonly right: ParallelPassage;
  readonly detail: ParallelComparisonDetail;
  readonly assessment: ParallelAssessment;
  readonly evidenceStatus: ThemeChainEvidenceStatus;
}

export interface ThemeChainDetail {
  readonly projectId: ThemeChainProjectId;
  readonly title: string;
  readonly summary: string;
  readonly nodes: readonly ThemeChainNode[];
  readonly branches: readonly ThemeChainBranch[];
  readonly comparisons: readonly ThemeChainParallelComparison[];
}

export interface PublicAuthorIdentity {
  readonly kind: "github" | "verified-email-alias" | "local-anonymous";
  readonly handle: string;
}

export interface ContributionAuthor {
  readonly id: ContributorId;
  readonly displayName: string;
  readonly publicIdentity: PublicAuthorIdentity;
}

export interface RevisionContributionCredit {
  readonly contributionId: ContributionId;
  readonly authorId: ContributorId;
  readonly displayName: string;
  readonly creditedNodeIds: readonly ThemeChainNodeId[];
  readonly creditedBranchIds: readonly ThemeChainBranchId[];
  readonly creditedComparisonIds: readonly ThemeChainComparisonId[];
}

export type PublicationDecision =
  | "pending"
  | "accepted"
  | "accepted-as-partial"
  | "changes-requested"
  | "rejected";

export interface ThemeChainReviewRecord {
  readonly structuralReviewPassed: boolean;
  readonly editorialReviewPassed: boolean;
  readonly decision: PublicationDecision;
  readonly note: string;
}

export interface PublishedThemeChainRevision {
  readonly id: ThemeChainRevisionId;
  readonly projectId: ThemeChainProjectId;
  readonly revisionNumber: number;
  readonly detail: ThemeChainDetail;
  readonly coverage: ThemeChainCoverage;
  readonly attribution: readonly RevisionContributionCredit[];
  readonly review: ThemeChainReviewRecord;
  readonly contentHash: string;
  readonly sourceKind?: "NATIVE_FORMULA" | "REVIEWED_THEME_CHAIN";
  readonly reviewedThemeDatasetId?: string;
}

export interface ThemeChainPublishedBundle {
  readonly formula: ThemeFormula;
  readonly project: ThemeChainProject;
  readonly revision: PublishedThemeChainRevision;
}
