import type { HistoryPaneSnapshot } from "../../core/comparison-history/HistoryTypes.js";

export type ThemeChainSourceKind =
  | "NATIVE_FORMULA"
  | "REVIEWED_THEME_CHAIN"
  | "FUTURE_THEME_CHAIN";
export type ThemeChainPresentationAuthority = "NATIVE" | "REVIEWED" | "FUTURE";

export type FutureThemeChainIdentityStatus =
  | "SYNTHETIC_TEST_DATA"
  | "UNVERIFIED_SOURCE_DATA"
  | "VERIFIED_SOURCE_DATA";

export type ThemeChainPresentationEntryContext =
  | {
      readonly kind: "NATIVE_FORMULA";
      readonly formulaId: string;
      readonly projectId: string;
    }
  | {
      readonly kind: "NATIVE_CHAPTER_PAIR";
      readonly formulaId: string;
      readonly pairId: string;
    }
  | {
      readonly kind: "REVIEWED_THEME_CHAIN";
      readonly datasetId: string;
    }
  | {
      readonly kind: "FUTURE_THEME_CHAIN";
      readonly formulaId: string;
      readonly datasetId: string;
      readonly revisionId: string;
      readonly identityStatus: FutureThemeChainIdentityStatus;
    };

export interface ThemeChainFieldProvenance {
  readonly authority: ThemeChainPresentationAuthority;
  readonly sourceId: string;
  readonly revisionId: string | null;
  readonly datasetId: string | null;
}

export interface ThemeChainPresentationIdentity {
  readonly presentationKey: string;
  readonly sourceId: string;
  readonly revisionId: string | null;
  readonly datasetId: string | null;
}

export interface ThemeChainPresentationModel {
  readonly version: 1;
  readonly identity: ThemeChainPresentationIdentity;
  readonly sourceKind: ThemeChainSourceKind;
  readonly entryContext: ThemeChainPresentationEntryContext;
  readonly summary: ThemeChainSummaryPresentation;
  readonly navigationItems: readonly ThemeChainNavigationPresentation[];
  readonly disclosures: readonly ThemeChainDisclosurePresentation[];
  readonly researchCandidates?: readonly ThemeChainResearchCandidatePresentation[];
}

export interface ThemeChainResearchCandidatePresentation {
  readonly id: string;
  readonly candidateNumber: string;
  readonly chapterThemeId: string;
  readonly status: string;
  readonly candidateClass: string;
  readonly formalStepClass: string;
  readonly sourceReference: string | null;
  readonly researchQuestion?: string | null;
  readonly scriptureAObservation?: string | null;
  readonly scriptureBObservation?: string | null;
  readonly evidenceNature?: string | null;
  readonly sourceRecordId?: string | null;
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly evidenceStrength: string | null;
  readonly observations: readonly string[];
  readonly counterevidence: readonly string[];
  readonly limitations: readonly string[];
  readonly provenance: ThemeChainFieldProvenance;
  readonly extensionJson?: unknown;
}

export interface ThemeChainSummaryPresentation {
  readonly title: string;
  readonly subtitle: string | null;
  readonly sourceLabel: string;
  readonly revisionLabel: string | null;
  readonly badges: readonly ThemeChainBadgePresentation[];
  readonly metadata: readonly ThemeChainMetadataPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainNavigationPresentation {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly subtitle: string | null;
  readonly badges: readonly ThemeChainBadgePresentation[];
  readonly metadata: readonly ThemeChainMetadataPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly disclosures: readonly ThemeChainDisclosurePresentation[];
  readonly incomingTransitions: readonly ThemeChainTransitionPresentation[];
  readonly outgoingTransitions: readonly ThemeChainTransitionPresentation[];
  readonly branches: readonly ThemeChainBranchPresentation[];
  readonly comparisons: readonly ThemeChainComparisonPresentation[];
  readonly memberProjections: readonly ThemeChainMemberProjectionPresentation[];
  readonly steps: readonly ThemeChainStepPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainTransitionPresentation {
  readonly id: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly label: string;
  readonly explanation: string | null;
  readonly strengthLabel: string | null;
  readonly provenance: ThemeChainFieldProvenance;
  readonly fromChapterThemeId?: string;
  readonly toChapterThemeId?: string;
}

export interface ThemeChainStepPresentation {
  readonly id: string;
  readonly number: number | null;
  readonly title: string;
  readonly typeLabel: string | null;
  readonly badges: readonly ThemeChainBadgePresentation[];
  readonly assessment?: ThemeChainStepAssessmentPresentation;
  readonly metadata: readonly ThemeChainMetadataPresentation[];
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly disclosures: readonly ThemeChainDisclosurePresentation[];
  readonly memberProjections: readonly ThemeChainMemberProjectionPresentation[];
  readonly branches: readonly ThemeChainBranchPresentation[];
  readonly comparison: ThemeChainComparisonPresentation | null;
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainStepAssessmentPresentation {
  readonly evidenceStrength?: ThemeChainLabeledValuePresentation;
  readonly supportAssessment?: ThemeChainLabeledValuePresentation;
}

export interface ThemeChainLabeledValuePresentation {
  readonly label: string;
  readonly value: string;
  readonly tone?: ThemeChainBadgeTone;
  readonly provenance?: ThemeChainFieldProvenance;
}

export interface ThemeChainMemberProjectionPresentation {
  readonly memberId: string;
  readonly memberLabel: string;
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainBadgePresentation {
  readonly id: string;
  readonly label: string;
  readonly tone: ThemeChainBadgeTone;
  readonly provenance: ThemeChainFieldProvenance;
}

export type ThemeChainBadgeTone = "neutral" | "positive" | "warning" | "critical";

export interface ThemeChainMetadataPresentation {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainScriptureGroupPresentation {
  readonly id: string;
  readonly label: string | null;
  readonly passages: readonly ThemeChainPassagePresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainPassagePresentation {
  readonly id: string;
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
  readonly verseStart: number | null;
  readonly verseEnd: number | null;
  readonly displayReference: string;
  readonly navigation:
    | {
        readonly kind: "supported";
        readonly target: HistoryPaneSnapshot;
      }
    | {
        readonly kind: "unsupported";
        readonly reason: "incomplete-range" | "invalid-range";
      };
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainDetailSectionPresentation {
  readonly id: string;
  readonly title: string;
  readonly tone: "default" | "positive" | "warning";
  readonly body: ThemeChainStructuredContent;
  readonly provenance: ThemeChainFieldProvenance;
}

export type ThemeChainStructuredContent =
  | { readonly kind: "paragraphs"; readonly paragraphs: readonly string[] }
  | { readonly kind: "items"; readonly items: readonly string[] }
  | { readonly kind: "metadata"; readonly items: readonly ThemeChainMetadataPresentation[] };

export interface ThemeChainDisclosurePresentation {
  readonly id: string;
  readonly title: string;
  readonly body: ThemeChainStructuredContent;
  readonly defaultOpen: boolean;
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainComparisonPresentation {
  readonly id: string;
  readonly subjectId: string;
  readonly kind: "native-parallel" | "reviewed-comparison";
  readonly groups: readonly ThemeChainScriptureGroupPresentation[];
  readonly structuredDetail: ThemeChainComparisonDetailPresentation | null;
  readonly notes: readonly string[];
  readonly provenance: ThemeChainFieldProvenance;
}

export interface ThemeChainComparisonDetailPresentation {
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
  readonly relationshipLabel: string;
  readonly assessmentLabel: string | null;
  readonly conclusion: string;
}

export type ThemeChainBranchKind =
  | "branch"
  | "bridge"
  | "counterevidence"
  | "foreshadowing"
  | "mirror";

export interface ThemeChainBranchPresentation {
  readonly id: string;
  readonly kind: ThemeChainBranchKind;
  readonly order: number;
  readonly title: string;
  readonly summary: string | null;
  readonly targetNavigationItemId: string | null;
  readonly targetStepId: string | null;
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}
