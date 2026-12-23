export type ReviewedThemeResearchStatus =
  | "DRAFT"
  | "NEEDS_REFINEMENT"
  | "CANDIDATE"
  | "STRONG_CANDIDATE"
  | "FROZEN_CANDIDATE"
  | "FROZEN";

export type ReviewedThemeStepRowType =
  | "BASELINE"
  | "STEP"
  | "ENHANCEMENT"
  | "COUNTEREVIDENCE"
  | "PROGRESSION"
  | "LIMITATION"
  | "BACKGROUND"
  | "FREEZE_CANDIDATE"
  | "FROZEN";

export type ReviewedThemeReferenceKind =
  | "VERSE"
  | "VERSE_RANGE"
  | "MULTI_RANGE"
  | "WHOLE_CHAPTER"
  | "NARRATIVE_SCOPE"
  | "NONE"
  | "UNPARSEABLE";

export type ReviewedThemeStrengthCode =
  | "EXTREME"
  | "STRONG"
  | "MEDIUM_STRONG"
  | "PARTIAL_SUPPORT"
  | "NON_MATCH"
  | "INSUFFICIENT_EVIDENCE"
  | "UNCLASSIFIED";

export type ReviewedThemeNoteType =
  | "METHOD"
  | "DISPLAY_GUIDANCE"
  | "FIELD_GUIDANCE"
  | "STEP_SUMMARY"
  | "LIMITATION"
  | "CROSS_CHAPTER_CHAIN"
  | "SOURCE"
  | "OTHER";

export type ReviewedThemeResearchConfidence = "HIGH" | "MODERATE" | "LOW" | "UNCLASSIFIED";
export type ReviewedThemeEvidenceStrength = "EXTREME" | "STRONG" | "MEDIUM_STRONG" | "MODERATE" | "WEAK" | "UNCLASSIFIED";
export type ReviewedThemeSupportAssessment = "SUPPORTED" | "PARTIAL_SUPPORT" | "CONFLICT" | "INSUFFICIENT_EVIDENCE" | "NON_MATCH" | "UNCLASSIFIED";

export interface ReviewedThemeDatasetSummary {
  readonly datasetId: string;
  readonly datasetCode: string;
  readonly title: string;
  readonly currentRevision: ReviewedThemeRevisionSummary;
}

export interface ReviewedThemeRevisionSummary {
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly publicationStatus: "PUBLISHED";
  readonly sourceLockStatus: "WORKING" | "FROZEN_FOR_DEVELOPMENT" | "SUPERSEDED";
  readonly sourceFileName: string;
  readonly sourceFileHash: string;
  readonly sourceProvider: string;
  readonly importerVersion: string;
  readonly contentHash: string;
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
}

export interface ReviewedThemeMember {
  readonly memberId: string;
  readonly memberKey: string;
  readonly workCode: string | null;
  readonly bookCode: string;
  readonly bookLabel: string;
  readonly startChapter: number;
  readonly endChapter: number;
  readonly canonicalOrder: number;
}

export interface ReviewedChapterMemberContent {
  readonly memberId: string;
  readonly chapterMemberId: string;
  readonly chapterNumber: number;
  readonly summary: string;
  readonly actionChain: string | null;
}

export interface ReviewedChapterThemeSummary {
  readonly chapterThemeId: string;
  readonly sequenceNo: number;
  readonly themeName: string;
  readonly themeShortLabel: string;
  readonly commonQuestion: string;
  readonly compactQuestion: string | null;
  readonly boundaryCounterevidence: string | null;
  readonly researchStatus: ReviewedThemeResearchStatus;
  readonly researchConfidence: ReviewedThemeResearchConfidence;
  readonly memberContent: readonly ReviewedChapterMemberContent[];
}

export interface ReviewedThemeAnchor {
  readonly anchorId: string;
  readonly anchorOrder: number;
  readonly workCode: string | null;
  readonly bookCode: string;
  readonly startChapter: number;
  readonly startVerse: number | null;
  readonly endChapter: number;
  readonly endVerse: number | null;
  readonly sourceReference: string;
}

export interface ReviewedThemeStepMemberContent {
  readonly stepMemberId: string;
  readonly memberId: string;
  readonly sourceReference: string | null;
  readonly observation: string | null;
  readonly referenceKind: ReviewedThemeReferenceKind;
  readonly anchors: readonly ReviewedThemeAnchor[];
}

export interface ReviewedThemeStep {
  readonly themeStepId: string;
  readonly rowType: ReviewedThemeStepRowType;
  readonly sourceRowType: string;
  readonly stepNo: number | null;
  readonly focus: string;
  readonly correspondence: string | null;
  readonly strengthCode: ReviewedThemeStrengthCode | null;
  readonly strengthLabel: string | null;
  readonly evidenceStrength: ReviewedThemeEvidenceStrength;
  readonly supportAssessment: ReviewedThemeSupportAssessment;
  readonly anomaly: string | null;
  readonly interpretation: string | null;
  readonly displayOrder: number;
  readonly memberContent: readonly ReviewedThemeStepMemberContent[];
}

export interface ReviewedThemeTransition {
  readonly transitionId: string;
  readonly fromChapterThemeId: string;
  readonly toChapterThemeId: string;
  readonly fromSequenceNo: number;
  readonly toSequenceNo: number;
  readonly transitionLabel: string;
  readonly explanation: string | null;
  readonly strengthLabel: string | null;
}

export interface ReviewedThemeNote {
  readonly noteId: string;
  readonly chapterThemeId: string | null;
  readonly noteType: ReviewedThemeNoteType;
  readonly title: string;
  readonly content: string;
  readonly displayOrder: number;
}

export interface ReviewedThemeChainOverview {
  readonly dataset: ReviewedThemeDatasetSummary;
  readonly members: readonly ReviewedThemeMember[];
  readonly chapters: readonly ReviewedChapterThemeSummary[];
  readonly transitions: readonly ReviewedThemeTransition[];
}

export interface ReviewedChapterThemeDetail extends ReviewedChapterThemeSummary {
  readonly displayOrder: number;
  readonly sourceSheet: string;
  readonly sourceRow: number;
  readonly steps: readonly ReviewedThemeStep[];
  readonly notes: readonly ReviewedThemeNote[];
  readonly incomingTransitions: readonly ReviewedThemeTransition[];
  readonly outgoingTransitions: readonly ReviewedThemeTransition[];
}

