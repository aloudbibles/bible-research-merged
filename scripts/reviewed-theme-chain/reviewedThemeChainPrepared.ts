import { normalizeSourceProvider } from "./reviewedThemeChainValidation.js";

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

export type ReviewedThemeResearchConfidence =
  | "HIGH"
  | "MODERATE"
  | "LOW"
  | "UNCLASSIFIED";

export type ReviewedThemeEvidenceStrength =
  | "EXTREME"
  | "STRONG"
  | "MEDIUM_STRONG"
  | "MODERATE"
  | "WEAK"
  | "UNCLASSIFIED";

export type ReviewedThemeSupportAssessment =
  | "SUPPORTED"
  | "PARTIAL_SUPPORT"
  | "CONFLICT"
  | "INSUFFICIENT_EVIDENCE"
  | "NON_MATCH"
  | "UNCLASSIFIED";

export type ReviewedThemeStrengthCode =
  | "EXTREME"
  | "STRONG"
  | "MEDIUM_STRONG"
  | "PARTIAL_SUPPORT"
  | "NON_MATCH"
  | "INSUFFICIENT_EVIDENCE"
  | "UNCLASSIFIED";

export interface PreparedReviewedThemeDataset {
  readonly datasetId: string;
  readonly datasetCode: string;
  readonly title: string;
}

export interface PreparedReviewedThemeRevision {
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly publicationStatus: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
  readonly sourceLockStatus: "WORKING" | "FROZEN_FOR_DEVELOPMENT" | "SUPERSEDED";
  readonly sourceFileName: string;
  readonly sourceFileHash: string;
  readonly sourceProvider: string;
  readonly importerVersion: string;
  readonly contentHash: string;
  readonly createdAt: string | null;
  readonly changeSummary: string | null;
  readonly sourceIdentities?: readonly ReviewedThemeSourceIdentity[];
}

export interface ReviewedThemeSourceIdentity {
  readonly sourceFileName: string;
  readonly sourceFileHash: string;
}

export function prepareReviewedThemeRevision(
  metadata: Omit<PreparedReviewedThemeRevision, "contentHash" | "createdAt" | "changeSummary"> & Partial<Pick<PreparedReviewedThemeRevision, "createdAt" | "changeSummary">>,
): PreparedReviewedThemeRevision {
  return {
    ...metadata,
    sourceProvider: normalizeSourceProvider(metadata.sourceProvider),
    contentHash: "",
    createdAt: metadata.createdAt ?? null,
    changeSummary: metadata.changeSummary ?? null,
  };
}

export interface PreparedReviewedThemeMember {
  readonly memberId: string;
  readonly memberKey: string;
  readonly workCode: string;
  readonly bookCode: string;
  readonly bookLabel: string;
  readonly startChapter: number;
  readonly endChapter: number;
  readonly canonicalOrder: number;
}

export interface PreparedReviewedThemeChapterMember {
  readonly chapterMemberId: string;
  readonly memberId: string;
  readonly chapterNumber: number;
  readonly summary: string;
  readonly actionChain: string | null;
}

export interface PreparedReviewedThemeStepMember {
  readonly stepMemberId: string;
  readonly memberId: string;
  readonly sourceReference: string | null;
  readonly observation: string | null;
  readonly referenceKind: ReviewedThemeReferenceKind;
  readonly anchors: readonly PreparedReviewedThemeAnchor[];
}

export interface PreparedReviewedThemeAnchor {
  readonly anchorId: string;
  readonly anchorOrder: number;
  readonly workCode: string;
  readonly bookCode: string;
  readonly startChapter: number;
  readonly startVerse: number | null;
  readonly endChapter: number;
  readonly endVerse: number | null;
  readonly sourceReference: string;
}

export interface PreparedReviewedThemeStep {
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
  readonly sourceSheet: string;
  readonly sourceRow: number | null;
  readonly memberContent: readonly PreparedReviewedThemeStepMember[];
  readonly researchProvenance?: Record<string, unknown>;
}

export interface PreparedReviewedThemeChapter {
  readonly chapterThemeId: string;
  readonly sequenceNo: number;
  readonly themeName: string;
  readonly themeShortLabel: string;
  readonly commonQuestion: string;
  readonly compactQuestion: string | null;
  readonly boundaryCounterevidence: string | null;
  readonly researchStatus: ReviewedThemeResearchStatus;
  readonly researchConfidence: ReviewedThemeResearchConfidence;
  readonly displayOrder: number;
  readonly sourceSheet: string;
  readonly sourceRow: number;
  readonly memberContent: readonly PreparedReviewedThemeChapterMember[];
  readonly steps: readonly PreparedReviewedThemeStep[];
  readonly incomingTransitionIds: readonly string[];
  readonly outgoingTransitionIds: readonly string[];
  readonly researchProvenance?: Record<string, unknown>;
}

export interface PreparedReviewedThemeTransition {
  readonly transitionId: string;
  readonly fromChapterThemeId: string;
  readonly toChapterThemeId: string;
  readonly fromSequenceNo: number;
  readonly toSequenceNo: number;
  readonly transitionLabel: string;
  readonly explanation: string | null;
  readonly strengthLabel: string | null;
}

export interface PreparedReviewedThemeNote {
  readonly noteId: string;
  readonly chapterThemeId: string | null;
  readonly noteType: "METHOD" | "DISPLAY_GUIDANCE" | "FIELD_GUIDANCE" | "STEP_SUMMARY" | "LIMITATION" | "CROSS_CHAPTER_CHAIN" | "SOURCE" | "OTHER";
  readonly title: string;
  readonly content: string;
  readonly displayOrder: number;
}

export type ReviewedThemeNoteType =
  | "METHOD"
  | "DISPLAY_GUIDANCE"
  | "FIELD_GUIDANCE"
  | "STEP_SUMMARY"
  | "LIMITATION"
  | "CROSS_CHAPTER_CHAIN"
  | "SOURCE"
  | "OTHER";

export interface PreparedReviewedThemeDatasetModel {
  readonly canonicalVersion?: "V1_RESEARCH_BATCH";
  readonly dataset: PreparedReviewedThemeDataset;
  readonly revision: PreparedReviewedThemeRevision;
  readonly members: readonly PreparedReviewedThemeMember[];
  readonly chapters: readonly PreparedReviewedThemeChapter[];
  readonly transitions: readonly PreparedReviewedThemeTransition[];
  readonly notes: readonly PreparedReviewedThemeNote[];
}

