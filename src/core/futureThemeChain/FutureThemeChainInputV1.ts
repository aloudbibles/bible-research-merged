export type FutureThemeChainFormulaCode = "n+644" | "n+737";

export interface FutureThemeChainFormula {
  readonly id: string;
  readonly expression: FutureThemeChainFormulaCode;
  readonly title?: string;
  readonly summary?: string;
  readonly formulaSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainDataset {
  readonly datasetId: string;
  readonly datasetCode: string;
  readonly title: string;
  readonly datasetSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainRevision {
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly parentRevisionId: string | null;
  readonly supersedesRevisionId: string | null;
  readonly publicationStatus?: "DRAFT" | "PUBLISHED" | "SUPERSEDED";
  readonly changeSummary?: string | null;
  readonly revisionSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainMember {
  readonly memberId: string;
  readonly memberKey: string;
  readonly workCode: string;
  readonly bookCode: string;
  readonly bookLabel: string;
  readonly startChapter: number;
  readonly endChapter: number;
  readonly canonicalOrder: number;
  readonly parentDatasetId: string;
  readonly memberSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainChapterMember {
  readonly chapterMemberId: string;
  readonly chapterThemeId: string;
  readonly memberId: string;
  readonly chapterNumber: number;
  readonly summary: string;
  readonly actionChain: string | null;
  readonly memberSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainAnchor {
  readonly anchorId: string;
  readonly anchorOrder: number;
  readonly workCode: string;
  readonly bookCode: string;
  readonly startChapter: number;
  readonly startVerse: number | null;
  readonly endChapter: number;
  readonly endVerse: number | null;
  readonly sourceReference: string;
  readonly parentStepMemberId: string;
  readonly anchorSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainStepMember {
  readonly stepMemberId: string;
  readonly stepThemeId: string;
  readonly memberId: string;
  readonly sourceReference: string | null;
  readonly observation: string | null;
  readonly referenceKind: "VERSE" | "VERSE_RANGE" | "MULTI_RANGE" | "WHOLE_CHAPTER" | "NARRATIVE_SCOPE" | "NONE";
  readonly anchors: readonly FutureThemeChainAnchor[];
  readonly memberSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainStep {
  readonly themeStepId: string;
  readonly chapterThemeId: string;
  readonly stepNo: number | null;
  readonly focus: string;
  readonly correspondence: string | null;
  readonly displayOrder: number;
  readonly stepSpecific?: Readonly<Record<string, unknown>>;
  readonly memberContent?: readonly FutureThemeChainStepMember[];
}

export interface FutureThemeChainChapter {
  readonly chapterThemeId: string;
  readonly sequenceNo: number;
  readonly parentChapterThemeId: string | null;
  readonly themeName: string;
  readonly themeShortLabel: string;
  readonly commonQuestion: string;
  readonly compactQuestion: string | null;
  readonly boundaryCounterevidence: string | null;
  readonly researchStatus: "DRAFT" | "NEEDS_REFINEMENT" | "CANDIDATE" | "STRONG_CANDIDATE" | "FROZEN_CANDIDATE" | "FROZEN";
  readonly researchConfidence: "HIGH" | "MODERATE" | "LOW" | "UNCLASSIFIED";
  readonly displayOrder: number;
  readonly chapterSpecific?: Readonly<Record<string, unknown>>;
  readonly memberContent?: readonly FutureThemeChainChapterMember[];
  readonly steps?: readonly FutureThemeChainStep[];
}

export interface FutureThemeChainTransition {
  readonly transitionId: string;
  readonly fromChapterThemeId: string;
  readonly toChapterThemeId: string;
  readonly transitionLabel: string;
  readonly explanation: string | null;
  readonly strengthLabel: string | null;
  readonly transitionSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainNote {
  readonly noteId: string;
  readonly chapterThemeId: string | null;
  readonly noteType: "METHOD" | "DISPLAY_GUIDANCE" | "FIELD_GUIDANCE" | "STEP_SUMMARY" | "LIMITATION" | "CROSS_CHAPTER_CHAIN" | "SOURCE" | "OTHER";
  readonly title: string;
  readonly content: string;
  readonly displayOrder: number;
  readonly noteSpecific?: Readonly<Record<string, unknown>>;
}

export interface FutureThemeChainInputV1 {
  readonly format: "BRMFutureThemeChainInput";
  readonly version: 1;
  readonly formula: FutureThemeChainFormula;
  readonly dataset: FutureThemeChainDataset;
  readonly revision: FutureThemeChainRevision;
  readonly revisions?: readonly FutureThemeChainRevision[];
  readonly members: readonly FutureThemeChainMember[];
  readonly chapterMembers?: readonly FutureThemeChainChapterMember[];
  readonly chapters: readonly FutureThemeChainChapter[];
  readonly steps?: readonly FutureThemeChainStep[];
  readonly stepMembers?: readonly FutureThemeChainStepMember[];
  readonly anchors?: readonly FutureThemeChainAnchor[];
  readonly transitions?: readonly FutureThemeChainTransition[];
  readonly notes?: readonly FutureThemeChainNote[];
  readonly datasetNotes?: readonly FutureThemeChainNote[];
  readonly revisionSpecific?: Readonly<Record<string, unknown>>;
  readonly nPlus644?: Readonly<Record<string, unknown>>;
  readonly nPlus737?: Readonly<Record<string, unknown>>;
}
