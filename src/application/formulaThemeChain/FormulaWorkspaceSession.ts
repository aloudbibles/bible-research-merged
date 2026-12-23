import type {
  ThemeChainBranchId,
  ThemeChainCompleteness,
  ThemeChainNodeId,
  ThemeChainProjectId,
  ThemeChainPublicationStatus,
  ThemeFormulaId,
} from "../../core/formulaThemeChain/index.js";
import type { FormulaChapterKey } from "./FormulaScripturePreviewCapability.js";

export type SelectedResearchSubject =
  | { readonly kind: "node"; readonly id: ThemeChainNodeId }
  | { readonly kind: "branch"; readonly id: ThemeChainBranchId };

export interface FormulaWorkspaceScrollState {
  readonly formulaDirectoryScrollTop: number;
  readonly projectDirectoryScrollTop: number;
  readonly nodeListScrollTop: number;
  readonly previewScrollTop: number;
}

export type FormulaWorkspaceNarrowStep = "formula" | "project" | "evidence";

export type ThemeResearchRightView = "step-detail" | "parallel-passage";

export interface FormulaWorkspaceSession {
  readonly directoryQuery: string;
  readonly publicationFilter: ThemeChainPublicationStatus | "all";
  readonly completenessFilter: ThemeChainCompleteness | "all";
  readonly selectedFormulaId: ThemeFormulaId | null;
  readonly selectedProjectId: ThemeChainProjectId | null;
  readonly selectedChapterPairId: string | null;
  readonly activeThemeChainId: string | null;
  readonly activeThemeId: string | null;
  readonly activeStepId: string | null;
  readonly rightPanelView?: ThemeResearchRightView;
  readonly selectedSubject: SelectedResearchSubject | null;
  readonly expandedNodeIds: readonly ThemeChainNodeId[];
  readonly rightPaneTab: "scripture" | "comparison";
  readonly narrowActiveStep?: FormulaWorkspaceNarrowStep;
  readonly previewKey: FormulaChapterKey | null;
  readonly scroll: FormulaWorkspaceScrollState;
}

export function createFormulaWorkspaceSession(): FormulaWorkspaceSession {
  return {
    directoryQuery: "",
    publicationFilter: "all",
    completenessFilter: "all",
    selectedFormulaId: null,
    selectedProjectId: null,
    selectedChapterPairId: null,
    activeThemeChainId: null,
    activeThemeId: null,
    activeStepId: null,
    rightPanelView: "step-detail",
    selectedSubject: null,
    expandedNodeIds: [],
    rightPaneTab: "scripture",
    narrowActiveStep: "formula",
    previewKey: null,
    scroll: {
      formulaDirectoryScrollTop: 0,
      projectDirectoryScrollTop: 0,
      nodeListScrollTop: 0,
      previewScrollTop: 0,
    },
  };
}
