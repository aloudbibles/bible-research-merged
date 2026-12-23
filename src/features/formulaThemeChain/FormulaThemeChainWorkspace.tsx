import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import {
  FormulaIndexFormulaNotFoundError,
  FormulaIndexInvalidDataError,
  FormulaIndexInvalidRequestError,
  FormulaIndexMissingRevisionError,
  FormulaIndexNoPublishedRevisionError,
  FormulaIndexProjectNotFoundError,
  FormulaIndexReadError,
  FormulaIndexRequestAbortedError,
  type FormulaIndexCapability,
  type FormulaDirectoryFilter,
} from "../../application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  FormulaWorkspaceSession,
  FormulaWorkspaceNarrowStep,
  ThemeResearchRightView,
} from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import {
  FormulaScripturePreviewBookNotFoundError,
  FormulaScripturePreviewChapterNotFoundError,
  FormulaScripturePreviewInvalidDataError,
  FormulaScripturePreviewInvalidReferenceError,
  FormulaScripturePreviewReadError,
  FormulaScripturePreviewRequestAbortedError,
  FormulaScripturePreviewUnsupportedWorkError,
  FormulaScripturePreviewWorkNotFoundError,
  type FormulaChapterPreview,
  type FormulaScripturePreviewCapability,
} from "../../application/formulaThemeChain/FormulaScripturePreviewCapability.js";
import type {
  FormulaChapterPairCapability,
  FormulaChapterPairCoverageSummary,
  FormulaChapterPairDetail,
  FormulaChapterPairEvaluation,
} from "../../application/formulaThemeChain/FormulaChapterPairCapability.js";
import { CANONICAL_BOOKS } from "../../core/scripture/standardBookStructure.js";
import type {
  PublishedThemeChainRevision,
  ThemeChainProject,
  ThemeFormula,
  ThemeChainNode,
  ThemeChainBranch,
  ThemeChainBranchKind,
  ThemeChainBranchStatus,
  ThemeChainEvidenceStatus,
  ThemeChainParallelComparison,
  ParallelAssessment,
  ParallelRelationship,
  ScriptureReference,
} from "../../core/formulaThemeChain/index.js";
import {
  getBranchesForParentNode,
  summarizeBranchStatuses,
} from "../../core/formulaThemeChain/index.js";
import { absoluteChapterToBookChapter } from "../../core/scripture/chapterCoordinates.js";
import type { ReviewedThemeChainReader } from "../../application/reviewedThemeChain/ReviewedThemeChainReader.js";
import type { BibleRepository } from "../../core/repository/BibleRepository.js";
import {
  ThemeResearchPane,
  type FormulaScriptureNavigationRequest,
  type ThemeChainNavigationItem,
} from "./ThemeResearchPane.js";
import { FormulaSwitcher } from "./FormulaSwitcher.js";
import { ReviewedThemeChainFormulaView } from "./ReviewedThemeChainFormulaView.js";
import {
  ThemeResearchDetailColumn,
  ThemeResearchNavigationColumn,
  ThemeResearchStepsColumn,
} from "./ThemeResearchColumns.js";
import {
  ResizableThemeResearchLayout,
  ThemeResearchLayoutStateProvider,
} from "./ResizableThemeResearchLayout.js";
import { SharedFormulaThemeChainWorkspaceView } from "./SharedFormulaThemeChainWorkspaceView.js";
import { findReviewedThemeDatasetIdForFormula } from "../../application/formulaThemeChain/formulaReviewedThemeChainRegistry.js";
import { useInterfaceLanguage } from "../../i18n/InterfaceLanguageProvider.js";
import type { FormulaImportCapability } from "../../application/themeChainExcel/FormulaImportCapability.js";

function NativeThemeResearchStatusWorkspace({
  chains,
  activeThemeChainId,
  onThemeChainChange,
  rightPanelView,
  onRightPanelViewChange,
  status,
  statusRole,
  openAction,
}: {
  readonly chains: readonly ThemeChainNavigationItem[];
  readonly activeThemeChainId: string | null;
  readonly onThemeChainChange: (id: string) => void;
  readonly rightPanelView: ThemeResearchRightView;
  readonly onRightPanelViewChange: (view: ThemeResearchRightView) => void;
  readonly status: ReactNode;
  readonly statusRole: "status" | "alert";
  readonly openAction?: ReactNode;
}) {
  const statusMessage = <p role={statusRole}>{status}</p>;
  return (
    <section className="theme-research-pane" aria-label="统一主题研究工作区">
      <ResizableThemeResearchLayout
        left={
          <ThemeResearchNavigationColumn
            chains={chains.map((chain) => ({
              id: chain.id,
              chainTitle: chain.title,
              chainMetadata: [chain.context, ...(chain.revisionId ? [`Revision：${chain.revisionId}`] : [])],
              interactiveChainHeader: {
                selected: activeThemeChainId === chain.id,
                onSelect: () => onThemeChainChange(chain.id),
              },
            }))}
            themes={[]}
            selectedThemeId={null}
            onThemeChange={() => undefined}
          />
        }
        center={
          <ThemeResearchStepsColumn
            theme={null}
            steps={[]}
            status={statusMessage}
          />
        }
        right={
          <ThemeResearchDetailColumn
            view={rightPanelView}
            onViewChange={onRightPanelViewChange}
            step={null}
            scriptureContent={null}
            comparisonContent={null}
            openAction={openAction}
          />
        }
      />
    </section>
  );
}

type CatalogState<T> =
  | { readonly requestKey: string | null; readonly status: "loading"; readonly items: readonly T[] }
  | { readonly requestKey: string | null; readonly status: "ready"; readonly items: readonly T[] }
  | { readonly requestKey: string | null; readonly status: "error"; readonly items: readonly T[]; readonly message: string }
  | { readonly requestKey: string | null; readonly status: "unavailable"; readonly items: readonly T[] };

type RevisionState =
  | { readonly projectId: null; readonly requestKey: null; readonly status: "idle" }
  | { readonly projectId: string; readonly requestKey: string; readonly status: "loading" }
  | { readonly projectId: string; readonly requestKey: string; readonly status: "unpublished" }
  | { readonly projectId: string; readonly requestKey: string; readonly status: "success"; readonly revision: PublishedThemeChainRevision }
  | { readonly projectId: string; readonly requestKey: string; readonly status: "error"; readonly message: string }
  | { readonly projectId: string; readonly requestKey: string; readonly status: "unavailable" };

type PreviewState =
  | { readonly status: "idle"; readonly requestKey: null }
  | { readonly status: "loading"; readonly requestKey: string }
  | { readonly status: "success"; readonly requestKey: string; readonly preview: FormulaChapterPreview }
  | { readonly status: "error"; readonly requestKey: string; readonly message: string }
  | { readonly status: "unavailable"; readonly requestKey: string };

type ChapterPairCatalogState =
  | { readonly formulaId: string | null; readonly status: "loading"; readonly items: readonly FormulaChapterPairEvaluation[] }
  | { readonly formulaId: string | null; readonly status: "ready"; readonly items: readonly FormulaChapterPairEvaluation[] }
  | { readonly formulaId: string | null; readonly status: "error"; readonly items: readonly FormulaChapterPairEvaluation[]; readonly message: string }
  | { readonly formulaId: string | null; readonly status: "unavailable"; readonly items: readonly FormulaChapterPairEvaluation[] };

type ChapterPairDetailState =
  | { readonly status: "idle"; readonly pairId: null }
  | { readonly status: "loading"; readonly pairId: string }
  | { readonly status: "ready"; readonly pairId: string; readonly detail: FormulaChapterPairDetail }
  | { readonly status: "error"; readonly pairId: string; readonly message: string }
  | { readonly status: "unavailable"; readonly pairId: string };

type ChapterPairSummaryState =
  | { readonly status: "idle" }
  | { readonly status: "loading" }
  | { readonly status: "ready"; readonly summary: FormulaChapterPairCoverageSummary }
  | { readonly status: "error"; readonly message: string }
  | { readonly status: "unavailable" };

type FormulaAvailabilityState =
  | { readonly status: "loading"; readonly availableIds: ReadonlySet<string>; readonly disabledIds: ReadonlySet<string>; readonly message: null }
  | { readonly status: "ready"; readonly availableIds: ReadonlySet<string>; readonly disabledIds: ReadonlySet<string>; readonly message: null }
  | { readonly status: "error"; readonly availableIds: ReadonlySet<string>; readonly disabledIds: ReadonlySet<string>; readonly message: string };

interface FormulaProjectCatalogEntry {
  readonly capability: FormulaIndexCapability;
  readonly requestKey: string;
  readonly items: readonly ThemeChainProject[];
}

interface FormulaChapterPairCatalogEntry {
  readonly capability: FormulaChapterPairCapability;
  readonly items: readonly FormulaChapterPairEvaluation[];
}

function isPublicationVisibleFormula(formula: ThemeFormula): boolean {
  const normalizedExpression = formula.expression.trim().toLowerCase().replace(/\s+/g, "");
  return normalizedExpression !== "n+447";
}

function isChapterPairFormula(expression: string): boolean {
  const normalizedExpression = expression.trim().toLowerCase().replace(/\s+/g, "");
  return normalizedExpression === "n+644" || normalizedExpression === "n+755";
}

interface FormulaThemeChainWorkspaceProps {
  readonly capability?: FormulaIndexCapability;
  readonly chapterPairCapability?: FormulaChapterPairCapability;
  readonly previewCapability?: FormulaScripturePreviewCapability;
  readonly formulaImportCapability?: FormulaImportCapability;
  readonly reviewedThemeChainReader?: ReviewedThemeChainReader;
  readonly repository?: BibleRepository;
  readonly session: FormulaWorkspaceSession;
  readonly onSessionChange: (session: FormulaWorkspaceSession) => void;
  readonly onOpenChapterPair?: (
    left: FormulaChapterPairEvaluation["left"],
    right: FormulaChapterPairEvaluation["right"],
  ) => void;
  readonly onOpenScriptureReference?: (
    side: "left" | "right",
    reference: ScriptureReference,
  ) => void;
  readonly onOpenReadingAndComparison?: (request: FormulaScriptureNavigationRequest) => void;
}

const publicationOptions = [
  ["all", "全部发布状态"],
  ["exploratory", "探索中"],
  ["published-partial", "已发布（部分）"],
  ["published-complete", "已发布（完整）"],
  ["inactive", "已停用"],
] as const;

const completenessOptions = [
  ["all", "全部覆盖程度"],
  ["exploratory", "探索中"],
  ["partial", "部分覆盖"],
  ["substantially-covered", "基本覆盖"],
  ["complete", "完整覆盖"],
] as const;

const chineseBookNames: Readonly<Record<number, string>> = Object.freeze({
  12: "列王记下",
  41: "马可福音",
});

function formatChapterPairBook(identity: FormulaChapterPairEvaluation["left"]): string {
  const localizedName = chineseBookNames[identity.bookNumber];
  const canonicalName = CANONICAL_BOOKS.find((book) => book.bookNumber === identity.bookNumber)?.title;
  return `${localizedName ?? canonicalName ?? `书卷 ${identity.bookNumber}`} ${identity.chapterNumber}`;
}

function formatLegacyProductDecision(status: unknown): string {
  switch (status) {
    case "effective":
      return "旧产品决定：effective";
    case "partial":
      return "旧产品决定：partial";
    case "no-link-observed":
      return "旧产品决定：no-link-observed";
    case "unexamined":
      return "旧产品决定：unexamined";
    case "contested":
      return "旧产品决定：contested";
    case null:
    case undefined:
    case "":
      return "旧产品决定：未提供";
    default:
      return `旧产品决定：${String(status)}`;
  }
}

function formatWorkCode(workCode: string): string {
  return workCode.trim().length > 0 ? workCode : "未指定译本";
}

const publicationLabels = {
  exploratory: "探索中",
  "published-partial": "已发布 · 部分",
  "published-complete": "已发布 · 完整",
  inactive: "已停用",
} as const;

const completenessLabels = {
  exploratory: "探索中",
  partial: "部分覆盖",
  "substantially-covered": "基本覆盖",
  complete: "完整覆盖",
} as const;

function safeErrorMessage(error: unknown): string {
  if (error instanceof FormulaIndexInvalidRequestError) {
    return "读取请求无效，请检查筛选条件后重试。";
  }
  if (error instanceof FormulaIndexInvalidDataError) {
    return "目录数据无效，无法显示。";
  }
  if (error instanceof FormulaIndexReadError) {
    return "读取失败，请重试。";
  }
  if (error instanceof FormulaIndexFormulaNotFoundError) {
    return "所选公式已不可用，请重新加载目录。";
  }
  if (error instanceof FormulaIndexProjectNotFoundError) {
    return "所选项目已不可用，请重新加载目录。";
  }
  if (error instanceof FormulaIndexNoPublishedRevisionError) {
    return "此项目尚无已发布 Revision。";
  }
  if (error instanceof FormulaIndexMissingRevisionError) {
    return "项目声明的已发布 Revision 不存在。";
  }
  return "读取失败，请重试。";
}

function initialProject(projects: readonly ThemeChainProject[]): ThemeChainProject | null {
  return projects.find((project) => project.publicationStatus !== "inactive") ??
    projects[0] ??
    null;
}

function previewErrorMessage(error: unknown): string {
  if (error instanceof FormulaScripturePreviewInvalidReferenceError) {
    return "所选主节点的经文引用无法通过验证。";
  }
  if (error instanceof FormulaScripturePreviewWorkNotFoundError ||
      error instanceof FormulaScripturePreviewUnsupportedWorkError) {
    return "所选经文版本当前不可用。";
  }
  if (error instanceof FormulaScripturePreviewBookNotFoundError) {
    return "所选书卷当前不可用。";
  }
  if (error instanceof FormulaScripturePreviewChapterNotFoundError) {
    return "所选章节当前不可用。";
  }
  if (error instanceof FormulaScripturePreviewInvalidDataError) {
    return "经文数据无法通过验证。";
  }
  if (error instanceof FormulaScripturePreviewReadError) {
    return "经文暂时无法读取。";
  }
  return "经文暂时无法读取。";
}

function neutralReferenceLabel(reference: ScriptureReference): string {
  return `${reference.workCode} · 书卷 ${reference.bookNumber} · ${reference.chapterNumber}:${reference.verseStart}–${reference.verseEnd}`;
}

type ComparisonResolution =
  | { readonly status: "no-subject" }
  | { readonly status: "no-comparison"; readonly subjectLabel: string; readonly branch: ThemeChainBranch | null }
  | { readonly status: "error" }
  | { readonly status: "success"; readonly comparison: ThemeChainParallelComparison };

function isComparisonStructurallyUsable(comparison: ThemeChainParallelComparison): boolean {
  const detail = comparison.detail;
  return (
    comparison.id.trim().length > 0 &&
    comparison.left.label.trim().length > 0 &&
    comparison.right.label.trim().length > 0 &&
    comparison.left.references.length > 0 &&
    comparison.right.references.length > 0 &&
    detail.sharedQuestion.trim().length > 0 &&
    detail.leftSubject.trim().length > 0 &&
    detail.rightSubject.trim().length > 0 &&
    detail.leftAction.trim().length > 0 &&
    detail.rightAction.trim().length > 0 &&
    detail.leftObject.trim().length > 0 &&
    detail.rightObject.trim().length > 0 &&
    detail.leftStateChange.trim().length > 0 &&
    detail.rightStateChange.trim().length > 0 &&
    detail.conclusion.trim().length > 0
  );
}

function resolveSelectedComparison(
  revision: PublishedThemeChainRevision | null,
  selectedNode: ThemeChainNode | null,
  selectedBranch: ThemeChainBranch | null,
): ComparisonResolution {
  if (!revision) return { status: "no-subject" };
  if (!selectedNode && !selectedBranch) return { status: "no-subject" };

  if (selectedNode) {
    const matches = revision.detail.comparisons.filter((comparison) =>
      comparison.subject.kind === "node" &&
      comparison.subject.nodeId === selectedNode.id
    );
    if (matches.length === 0) {
      return {
        status: "no-comparison",
        subjectLabel: "当前主节点没有已发布比较。",
        branch: null,
      };
    }
    if (matches.length !== 1) return { status: "error" };
    return isComparisonStructurallyUsable(matches[0]!)
      ? { status: "success", comparison: matches[0]! }
      : { status: "error" };
  }

  if (!selectedBranch) return { status: "no-subject" };
  if (selectedBranch.comparisonId === null) {
    return {
      status: "no-comparison",
      subjectLabel: "当前枝子没有已发布比较。",
      branch: selectedBranch,
    };
  }
  const matches = revision.detail.comparisons.filter((comparison) =>
    comparison.id === selectedBranch.comparisonId
  );
  if (matches.length !== 1) return { status: "error" };
  const comparison = matches[0]!;
  if (
    comparison.subject.kind !== "branch" ||
    comparison.subject.branchId !== selectedBranch.id
  ) {
    return { status: "error" };
  }
  return isComparisonStructurallyUsable(comparison)
    ? { status: "success", comparison }
    : { status: "error" };
}

function comparisonReferenceLabels(
  passage: { readonly label: string; readonly references: readonly ScriptureReference[] },
  preview: PreviewState,
): string[] {
  return passage.references.length > 0
    ? passage.references.map((reference) => {
      if (preview.status === "success") {
        const loaded = preview.preview;
        if (
          loaded.key.workCode === reference.workCode &&
          loaded.key.bookNumber === reference.bookNumber &&
          loaded.key.chapterNumber === reference.chapterNumber &&
          loaded.requestedVerseRange.verseStart === reference.verseStart &&
          loaded.requestedVerseRange.verseEnd === reference.verseEnd
        ) {
          return `${loaded.work.name} · ${loaded.book.title} · ${loaded.chapter.chapterNumber}:${reference.verseStart}–${reference.verseEnd}`;
        }
      }
      return neutralReferenceLabel(reference);
    })
    : [passage.label];
}

function unattachedComparisonReason(
  branch: ThemeChainBranch,
  comparison: ThemeChainParallelComparison | null,
): string {
  if (branch.kind === "counterevidence") {
    return branch.attachmentNote?.trim() ||
      "反证分支尚未发布结构化比较；未发布进一步说明。";
  }
  if (comparison !== null) {
    const conclusion = comparison.detail.conclusion.trim();
    if (conclusion) return conclusion;
  }
  if (branch.attachmentNote?.trim()) return branch.attachmentNote;
  const fallback: Record<ThemeChainBranchStatus, string | null> = {
    attached: null,
    "partially-attached": "此枝子目前仅部分接入；尚未发布进一步说明。",
    detached: "此枝子已经研究，当前未接入主链；尚未发布进一步原因。",
    deferred: "此枝子已暂缓处理；尚未发布进一步说明。",
    contested: "此枝子目前存在争议；尚未发布进一步说明。",
  };
  return fallback[branch.status] ??
    comparison?.detail.conclusion.trim() ??
    "未发布";
}

const branchKindLabels: Record<ThemeChainBranchKind, string> = {
  branch: "枝子",
  bridge: "桥接",
  counterevidence: "反证",
  foreshadowing: "预示",
  mirror: "镜像",
  unclassified: "未分类",
};

const branchStatusLabels: Record<ThemeChainBranchStatus, string> = {
  attached: "已接入",
  "partially-attached": "部分接入",
  detached: "当前未接入",
  contested: "有争议",
  deferred: "已暂缓",
};

const branchEvidenceLabels: Record<ThemeChainEvidenceStatus, string> = {
  observation: "观察",
  supported: "已支持",
  contested: "有争议",
  unresolved: "未解决",
};

const relationshipLabels: Record<ParallelRelationship, string> = {
  "same-direction": "同向",
  "opposite-direction": "反向",
  partial: "部分对应",
  bridge: "桥接",
  counterexample: "反例",
  unresolved: "未解决",
};

const assessmentLabels: Record<ParallelAssessment, string> = {
  supported: "已支持",
  "partially-supported": "部分支持",
  "insufficient-evidence": "证据不足",
  counterevidence: "反证",
  unresolved: "未解决",
};

const evidenceStatusLabels: Record<ThemeChainEvidenceStatus, string> = {
  observation: "观察",
  supported: "已支持",
  contested: "有争议",
  unresolved: "未解决",
};

function branchResearchSummary(branches: readonly ThemeChainBranch[]): string {
  if (branches.length === 0) return "研究细节：暂无枝子";
  const summary = summarizeBranchStatuses(branches);
  const parts: string[] = [];
  if (summary.attached > 0) parts.push(`${summary.attached} 已接`);
  if (summary.partiallyAttached > 0) parts.push(`${summary.partiallyAttached} 部分`);
  if (summary.detached > 0) parts.push(`${summary.detached} 未接`);
  if (summary.deferred > 0) parts.push(`${summary.deferred} 暂缓`);
  if (summary.contested > 0) parts.push(`${summary.contested} 争议`);
  if (summary.counterevidence > 0) parts.push(`${summary.counterevidence} 反证`);
  return `研究细节：${parts.join(" · ")}`;
}

function formulaBookSummary(formula: ThemeFormula): string {
  const booksByWork = new Map<string, Set<number>>();
  for (const scope of [...formula.sourceScopes, ...formula.targetScopes]) {
    let books = booksByWork.get(scope.workCode);
    if (!books) {
      books = new Set<number>();
      booksByWork.set(scope.workCode, books);
    }
    for (const bookNumber of scope.bookNumbers) {
      books.add(bookNumber);
    }
  }
  return booksByWork.size > 0
    ? `涉及书卷：${[...booksByWork]
      .sort(([left], [right]) => left < right ? -1 : left > right ? 1 : 0)
      .map(([workCode, bookNumbers]) =>
        `${workCode} 书卷 ${[...bookNumbers].sort((left, right) => left - right).join("、")}`,
      )
      .join("；")}`
    : "未指定书卷范围";
}

function revisionEvidenceStatusText(
  selectedProject: ThemeChainProject | null,
  revision: RevisionState,
  selectedNode: ThemeChainNode | null,
  selectedBranch: ThemeChainBranch | null,
  preview: PreviewState,
  selectedFormula: ThemeFormula | null,
  projectStatus: "loading" | "ready" | "error" | "unavailable",
  projectCount: number,
): string {
  if (!selectedProject) {
    if (
      selectedFormula &&
      projectStatus === "ready" &&
      projectCount === 0
    ) {
      return "当前：此公式尚无已发布的结构化研究项目";
    }
    return "当前：尚未选择主题链项目";
  }
  switch (revision.status) {
    case "idle":
      return "当前：等待读取项目研究结构";
    case "loading":
      return "当前：正在读取已发布 Revision";
    case "unpublished":
      return "当前：项目尚无已发布 Revision";
    case "error":
      return "当前：已发布 Revision 读取失败";
    case "unavailable":
      return "当前：Revision 读取能力尚未配置";
    case "success": {
      if (!selectedNode && !selectedBranch) {
        return revision.revision.detail.nodes.length === 0
          ? "当前：此 Revision 暂无主节点"
          : "当前：已加载项目研究结构，尚未选择主节点";
      }
      if (selectedBranch) {
        const subject = `枝子 · ${branchKindLabels[selectedBranch.kind]} · ${branchStatusLabels[selectedBranch.status]}`;
        if (selectedBranch.references.length === 0) return `当前：${subject} · 无经文引用`;
        if (preview.status === "loading") return `当前：${subject} · 正在读取经文`;
        if (preview.status === "success") return `当前：${subject} · 经文已加载`;
        if (preview.status === "error") return `当前：${subject} · 经文读取失败`;
        if (preview.status === "unavailable") return `当前：${subject} · 经文预览能力尚未配置`;
        return `当前：${subject}`;
      }
      if (!selectedNode) return "当前：主节点";
      const nodeLabel = `主节点 · ${selectedNode.title} · ${branchEvidenceLabels[selectedNode.evidenceStatus]}`;
      if (preview.status === "loading") return `当前：${nodeLabel} · 正在读取经文`;
      if (preview.status === "success") return `当前：${nodeLabel} · 经文已加载`;
      if (preview.status === "error") return `当前：${nodeLabel} · 经文读取失败`;
      if (preview.status === "unavailable") return `当前：${nodeLabel} · 经文预览能力尚未配置`;
      return `当前：${nodeLabel}`;
    }
  }
}

export function FormulaThemeChainWorkspace({
  capability,
  chapterPairCapability,
  previewCapability,
  formulaImportCapability: _formulaImportCapability,
  reviewedThemeChainReader,
  repository,
  session,
  onSessionChange,
  onOpenChapterPair,
  onOpenScriptureReference,
  onOpenReadingAndComparison,
}: FormulaThemeChainWorkspaceProps) {
  const { t } = useInterfaceLanguage();
  const [formulaRetry, setFormulaRetry] = useState(0);
  const [projectRetry, setProjectRetry] = useState(0);
  const [revisionRetry, setRevisionRetry] = useState(0);
  const [formulas, setFormulas] = useState<CatalogState<ThemeFormula>>({
    requestKey: null,
    status: capability ? "loading" : "unavailable",
    items: [],
  });
  const [projects, setProjects] = useState<CatalogState<ThemeChainProject>>({
    requestKey: null,
    status: "ready",
    items: [],
  });
  const [revision, setRevision] = useState<RevisionState>({
    projectId: null,
    requestKey: null,
    status: "idle",
  });
  const [preview, setPreview] = useState<PreviewState>({
    status: "idle",
    requestKey: null,
  });
  const [chapterPairs, setChapterPairs] = useState<ChapterPairCatalogState>({
    formulaId: null,
    status: chapterPairCapability ? "loading" : "unavailable",
    items: [],
  });
  const [chapterPairSummary, setChapterPairSummary] = useState<ChapterPairSummaryState>({
    status: chapterPairCapability ? "loading" : "unavailable",
  });
  const [chapterPairDetail, setChapterPairDetail] = useState<ChapterPairDetailState>({
    status: "idle",
    pairId: null,
  });
  const [chapterPairDetailRetry, setChapterPairDetailRetry] = useState(0);
  const [selectedPairStepId, setSelectedPairStepId] = useState<string | null>(null);
  const [formulaAvailability, setFormulaAvailability] = useState<FormulaAvailabilityState>({
    status: "loading",
    availableIds: new Set(),
    disabledIds: new Set(),
    message: null,
  });
  const [formulaProjectCatalog, setFormulaProjectCatalog] = useState<
    ReadonlyMap<string, FormulaProjectCatalogEntry>
  >(new Map());
  const [formulaChapterPairCatalog, setFormulaChapterPairCatalog] = useState<
    ReadonlyMap<string, FormulaChapterPairCatalogEntry>
  >(new Map());
  const [previewRetry, setPreviewRetry] = useState(0);
  const [branchPreviewOverride, setBranchPreviewOverride] = useState<{
    readonly branchId: string;
    readonly reference: ScriptureReference;
  } | null>(null);
  const [isNarrow, setIsNarrow] = useState(false);
  const mobileStep: FormulaWorkspaceNarrowStep =
    session.narrowActiveStep ?? "formula";
  const formulaDirectoryRef = useRef<HTMLElement | null>(null);
  const projectDirectoryRef = useRef<HTMLElement | null>(null);
  const formulaStepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const projectStepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const evidenceStepHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const formulaRequestGeneration = useRef(0);
  const projectRequestGeneration = useRef(0);
  const revisionRequestGeneration = useRef(0);
  const chapterPairRequestGeneration = useRef(0);
  const chapterPairDetailRequestGeneration = useRef(0);
  const scriptureTabRef = useRef<HTMLButtonElement | null>(null);
  const comparisonTabRef = useRef<HTMLButtonElement | null>(null);
  const previousSuccessfulBranchParentsRef = useRef<Map<string, string> | null>(null);
  const currentSuccessfulBranchParentsRef = useRef<Map<string, string> | null>(null);
  const reconciledRevisionKeyRef = useRef<string | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const updateSessionFromLatest = useCallback(
    (transform: (current: FormulaWorkspaceSession) => FormulaWorkspaceSession) => {
      const current = sessionRef.current;
      const next = transform(current);
      if (next !== current) {
        sessionRef.current = next;
        onSessionChange(next);
      }
    },
    [onSessionChange],
  );

  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia("(max-width: 900px)");
    const update = () => setIsNarrow(media.matches);
    update();
    if (typeof media.addEventListener === "function") {
      media.addEventListener("change", update);
      return () => media.removeEventListener("change", update);
    }
    media.addListener(update);
    return () => media.removeListener(update);
  }, []);

  const formulaFilter: FormulaDirectoryFilter = {
    query: session.directoryQuery,
    publicationStatus: session.publicationFilter,
    completeness: session.completenessFilter,
  };
  const formulaRequestKey = JSON.stringify([formulaFilter, formulaRetry]);
  const currentFormulas: CatalogState<ThemeFormula> =
    formulas.requestKey === formulaRequestKey
      ? formulas
      : { requestKey: formulaRequestKey, status: capability ? "loading" : "unavailable", items: [] };
  const visibleFormulas =
    currentFormulas.status === "ready"
      ? currentFormulas.items.filter(isPublicationVisibleFormula)
      : [];

  useEffect(() => {
    const requestGeneration = ++formulaRequestGeneration.current;
    if (!capability) {
      setFormulas({ requestKey: formulaRequestKey, status: "unavailable", items: [] });
      return;
    }

    const controller = new AbortController();
    const isCurrent = () =>
      !controller.signal.aborted &&
      requestGeneration === formulaRequestGeneration.current;
    setFormulas({ requestKey: formulaRequestKey, status: "loading", items: [] });
    void capability.listFormulas(formulaFilter, controller.signal).then(
      (items) => {
        if (isCurrent()) {
          setFormulas({ requestKey: formulaRequestKey, status: "ready", items });
        }
      },
      (error: unknown) => {
        if (isCurrent()) {
          if (error instanceof FormulaIndexRequestAbortedError) return;
          setFormulas({
            requestKey: formulaRequestKey,
            status: "error",
            items: [],
            message: safeErrorMessage(error),
          });
        }
      },
    );
    return () => controller.abort();
  }, [capability, formulaFilter.completeness, formulaFilter.publicationStatus, formulaFilter.query, formulaRequestKey]);

  const selectedFormula =
    visibleFormulas.find((formula) => formula.id === session.selectedFormulaId) ?? null;
  useEffect(() => {
    if (currentFormulas.status !== "ready") return;
    if (formulaAvailability.status !== "ready") return;
    const selectedIsAvailable =
      selectedFormula !== null &&
      formulaAvailability.availableIds.has(selectedFormula.id);
    const nextFormulaId = selectedIsAvailable
      ? selectedFormula.id
      : visibleFormulas.find((formula) => formulaAvailability.availableIds.has(formula.id))?.id ?? null;
    if (nextFormulaId !== session.selectedFormulaId) {
      onSessionChange({
        ...session,
        selectedFormulaId: nextFormulaId,
        selectedProjectId: null,
        selectedChapterPairId: null,
        activeThemeChainId: null,
        activeThemeId: null,
        activeStepId: null,
        rightPanelView: "step-detail",
        selectedSubject: null,
      });
    }
  }, [currentFormulas, formulaAvailability, onSessionChange, selectedFormula, session]);

  const projectRequestKey = selectedFormula
    ? JSON.stringify([selectedFormula.id, projectRetry])
    : null;
  const currentProjects: CatalogState<ThemeChainProject> =
    projects.requestKey === projectRequestKey
      ? projects
      : {
        requestKey: projectRequestKey,
        status: selectedFormula ? "loading" : "ready",
        items: [],
      };
  useEffect(() => {
    const requestGeneration = ++projectRequestGeneration.current;
    if (!capability || !selectedFormula) {
      setProjects((current) =>
        current.requestKey === null &&
        current.status === "ready" &&
        current.items.length === 0
          ? current
          : { requestKey: null, status: "ready", items: [] });
      return;
    }

    const requestKey = JSON.stringify([selectedFormula.id, projectRetry]);
    const controller = new AbortController();
    const cachedProjects = formulaProjectCatalog.get(selectedFormula.id);
    if (
      cachedProjects?.capability === capability &&
      cachedProjects.requestKey === requestKey
    ) {
      setProjects({ requestKey, status: "ready", items: cachedProjects.items });
      return;
    }
    const isCurrent = () =>
      !controller.signal.aborted &&
      requestGeneration === projectRequestGeneration.current;
    setProjects({ requestKey, status: "loading", items: [] });
    void capability.listProjects(selectedFormula.id, controller.signal).then(
      (items) => {
        if (isCurrent()) {
          setProjects({ requestKey, status: "ready", items });
          setFormulaProjectCatalog((current) => new Map(current).set(selectedFormula.id, {
            capability,
            requestKey,
            items,
          }));
        }
      },
      (error: unknown) => {
        if (isCurrent()) {
          setProjects({
            requestKey,
            status: "error",
            items: [],
            message: safeErrorMessage(error),
          });
        }
      },
    );
    return () => controller.abort();
  }, [
    capability,
    formulaProjectCatalog,
    projectRetry,
    selectedFormula?.id,
  ]);

  useEffect(() => {
    const requestGeneration = ++chapterPairRequestGeneration.current;
    if (!chapterPairCapability || !selectedFormula) {
      setChapterPairs({
        formulaId: selectedFormula?.id ?? null,
        status: chapterPairCapability ? "ready" : "unavailable",
        items: [],
      });
      return;
    }
    const cachedPairs = formulaChapterPairCatalog.get(selectedFormula.id);
    if (cachedPairs?.capability === chapterPairCapability) {
      setChapterPairs({
        formulaId: selectedFormula.id,
        status: "ready",
        items: cachedPairs.items,
      });
      return;
    }
    const controller = new AbortController();
    setChapterPairs({ formulaId: selectedFormula.id, status: "loading", items: [] });
    void chapterPairCapability.listEvaluations(selectedFormula.id, controller.signal).then(
      (items) => {
        if (!controller.signal.aborted && requestGeneration === chapterPairRequestGeneration.current) {
          setChapterPairs({ formulaId: selectedFormula.id, status: "ready", items });
          setFormulaChapterPairCatalog((current) => new Map(current).set(selectedFormula.id, {
            capability: chapterPairCapability,
            items,
          }));
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted && requestGeneration === chapterPairRequestGeneration.current) {
          setChapterPairs({
            formulaId: selectedFormula.id,
            status: "error",
            items: [],
            message: error instanceof Error ? error.message : "章节对目录读取失败。",
          });
        }
      },
    );
    return () => controller.abort();
  }, [chapterPairCapability, formulaChapterPairCatalog, selectedFormula?.id]);

  const currentChapterPairs: ChapterPairCatalogState =
    chapterPairs.formulaId === (selectedFormula?.id ?? null)
      ? chapterPairs
      : {
        formulaId: selectedFormula?.id ?? null,
        status: selectedFormula && chapterPairCapability ? "loading" : "unavailable",
        items: [],
      };

  useEffect(() => {
    if (currentFormulas.status !== "ready") {
      if (currentFormulas.status === "loading") {
        setFormulaAvailability({
          status: "loading",
          availableIds: new Set(),
          disabledIds: new Set(),
          message: null,
        });
      }
      return;
    }
    if (!capability) {
      setFormulaAvailability({
        status: "error",
        availableIds: new Set(),
        disabledIds: new Set(visibleFormulas.map((formula) => formula.id)),
        message: "公式目录读取能力尚未配置。",
      });
      return;
    }

    const selectedExpression = selectedFormula?.expression.trim().toLowerCase().replace(/\s+/g, "");
    const selectedUsesReviewedChain =
      selectedExpression !== undefined &&
      reviewedThemeChainReader !== undefined &&
      findReviewedThemeDatasetIdForFormula(selectedExpression) !== null;
    const selectedUsesChapterPairs =
      selectedFormula !== null &&
      chapterPairCapability !== undefined &&
      isChapterPairFormula(selectedFormula.expression);
    const selectedUsesProjects =
      selectedFormula !== null &&
      !selectedUsesReviewedChain &&
      !selectedUsesChapterPairs;

    if (
      (selectedUsesProjects && currentProjects.status === "loading") ||
      (selectedUsesChapterPairs && currentChapterPairs.status === "loading")
    ) {
      setFormulaAvailability({
        status: "loading",
        availableIds: new Set(),
        disabledIds: new Set(),
        message: null,
      });
      return;
    }
    if (
      (selectedUsesProjects && currentProjects.status === "error") ||
      (selectedUsesChapterPairs && currentChapterPairs.status === "error")
    ) {
      setFormulaAvailability({
        status: "error",
        availableIds: new Set(),
        disabledIds: new Set(visibleFormulas.map((formula) => formula.id)),
        message: selectedUsesProjects && currentProjects.status === "error"
          ? currentProjects.message
          : currentChapterPairs.status === "error"
            ? currentChapterPairs.message
            : "公式主题链读取失败。",
      });
      return;
    }

    const controller = new AbortController();
    setFormulaAvailability({
      status: "loading",
      availableIds: new Set(),
      disabledIds: new Set(),
      message: null,
    });

    void Promise.all(visibleFormulas.map(async (formula) => {
      const normalizedExpression = formula.expression.trim().toLowerCase().replace(/\s+/g, "");
      const reviewedDatasetId = findReviewedThemeDatasetIdForFormula(normalizedExpression);
      if (reviewedDatasetId && reviewedThemeChainReader) {
        const overview = await reviewedThemeChainReader.loadOverview(reviewedDatasetId);
        return [formula.id, overview !== null] as const;
      }
      if (chapterPairCapability && isChapterPairFormula(normalizedExpression)) {
        let pairs: readonly FormulaChapterPairEvaluation[];
        if (selectedUsesChapterPairs && formula.id === selectedFormula?.id) {
          pairs = currentChapterPairs.status === "ready"
            ? currentChapterPairs.items
            : [];
        } else {
          const cached = formulaChapterPairCatalog.get(formula.id);
          if (cached?.capability === chapterPairCapability) {
            pairs = cached.items;
          } else {
            pairs = await chapterPairCapability.listEvaluations(formula.id, controller.signal);
            if (!controller.signal.aborted) {
              setFormulaChapterPairCatalog((current) => new Map(current).set(formula.id, {
                capability: chapterPairCapability,
                items: pairs,
              }));
            }
          }
        }
        return [formula.id, pairs.length > 0] as const;
      }

      let projectsForFormula: readonly ThemeChainProject[];
      if (formula.id === selectedFormula?.id) {
        projectsForFormula = currentProjects.items;
      } else {
        const requestKey = JSON.stringify([formula.id, projectRetry]);
        const cached = formulaProjectCatalog.get(formula.id);
        if (cached?.capability === capability && cached.requestKey === requestKey) {
          projectsForFormula = cached.items;
        } else {
          projectsForFormula = await capability.listProjects(formula.id, controller.signal);
          if (!controller.signal.aborted) {
            setFormulaProjectCatalog((current) => new Map(current).set(formula.id, {
              capability,
              requestKey,
              items: projectsForFormula,
            }));
          }
        }
      }
      return [
        formula.id,
        projectsForFormula.some((project) =>
          project.formulaId === formula.id
          && project.publicationStatus.startsWith("published")
          && project.currentRevisionId !== null),
      ] as const;
    })).then((results) => {
      if (controller.signal.aborted) return;
      const availableIds = new Set<string>();
      for (const [formulaId, available] of results) {
        if (available) availableIds.add(formulaId);
      }
      setFormulaAvailability({
        status: "ready",
        availableIds,
        disabledIds: new Set(
          visibleFormulas
            .map((formula) => formula.id)
            .filter((formulaId) => !availableIds.has(formulaId)),
        ),
        message: null,
      });
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      setFormulaAvailability({
        status: "error",
        availableIds: new Set(),
        disabledIds: new Set(visibleFormulas.map((formula) => formula.id)),
        message: safeErrorMessage(error),
      });
    });

    return () => controller.abort();
  }, [
    capability,
    chapterPairCapability,
    currentChapterPairs.formulaId,
    currentChapterPairs.status,
    currentChapterPairs.status === "ready" ? currentChapterPairs.items : null,
    currentChapterPairs.status === "error" ? currentChapterPairs.message : null,
    currentFormulas.status,
    currentFormulas.status === "ready" ? currentFormulas.items : null,
    currentProjects.requestKey,
    currentProjects.status,
    currentProjects.status === "ready" ? currentProjects.items : null,
    currentProjects.status === "error" ? currentProjects.message : null,
    projectRetry,
    reviewedThemeChainReader,
    selectedFormula?.expression,
    selectedFormula?.id,
  ]);

  useEffect(() => {
    if (!chapterPairCapability || !selectedFormula) {
      setChapterPairSummary({
        status: chapterPairCapability ? "idle" : "unavailable",
      });
      return;
    }
    const controller = new AbortController();
    setChapterPairSummary({ status: "loading" });
    void chapterPairCapability.getCoverageSummary(selectedFormula.id, controller.signal).then(
      (summary) => {
        if (!controller.signal.aborted) {
          setChapterPairSummary({ status: "ready", summary });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setChapterPairSummary({
            status: "error",
            message: error instanceof Error ? error.message : "章节对评估统计读取失败。",
          });
        }
      },
    );
    return () => controller.abort();
  }, [chapterPairCapability, selectedFormula?.id]);

  const selectedChapterPair =
    currentChapterPairs.status === "ready"
      ? currentChapterPairs.items.find((pair) => pair.id === session.selectedChapterPairId) ??
        currentChapterPairs.items[0] ??
        null
      : null;

  useEffect(() => {
    setSelectedPairStepId(null);
  }, [selectedChapterPair?.id]);

  useEffect(() => {
    const requestGeneration = ++chapterPairDetailRequestGeneration.current;
    if (!chapterPairCapability || !selectedChapterPair) {
      setChapterPairDetail({
        status: selectedChapterPair ? "unavailable" : "idle",
        pairId: selectedChapterPair?.id ?? null,
      } as ChapterPairDetailState);
      return;
    }
    const controller = new AbortController();
    setChapterPairDetail({ status: "loading", pairId: selectedChapterPair.id });
    void chapterPairCapability.getPairDetail(selectedChapterPair.id, controller.signal).then(
      (detail) => {
        if (!controller.signal.aborted && requestGeneration === chapterPairDetailRequestGeneration.current) {
          setChapterPairDetail(detail
            ? { status: "ready", pairId: selectedChapterPair.id, detail }
            : { status: "idle", pairId: null });
        }
      },
      (error: unknown) => {
        if (!controller.signal.aborted && requestGeneration === chapterPairDetailRequestGeneration.current) {
          setChapterPairDetail({
            status: "error",
            pairId: selectedChapterPair.id,
            message: error instanceof Error ? error.message : "章节对证据读取失败。",
          });
        }
      },
    );
    return () => controller.abort();
  }, [chapterPairCapability, selectedChapterPair?.id, chapterPairDetailRetry]);

  const selectedProject = currentProjects.items.find(
    (project) => project.id === session.selectedProjectId,
  ) ?? null;

  useEffect(() => {
    if (!selectedFormula || currentProjects.status !== "ready") return;
    if (
      formulaAvailability.status !== "ready" ||
      !formulaAvailability.availableIds.has(selectedFormula.id)
    ) return;
    if (currentChapterPairs.status === "loading") return;

    const availableProjects = currentProjects.items;
    const availablePairs = currentChapterPairs.status === "ready" ? currentChapterPairs.items : [];
    const explicitlySelectedProject = selectedProject?.id
      ? selectedProject
      : null;
    const explicitlySelectedPair = currentChapterPairs.status === "ready"
      ? currentChapterPairs.items.find((pair) => pair.id === session.selectedChapterPairId) ?? null
      : null;

    let nextProjectId: string | null = null;
    let nextPairId: string | null = null;

    if (explicitlySelectedProject) {
      nextProjectId = explicitlySelectedProject.id;
    } else if (explicitlySelectedPair) {
      nextPairId = explicitlySelectedPair.id;
    } else if (availableProjects.length > 0) {
      nextProjectId = initialProject(availableProjects)?.id ?? null;
    } else if (availablePairs.length > 0) {
      nextPairId = availablePairs[0]!.id;
    }

    const nextThemeChainId = nextProjectId ?? nextPairId;

    if (
      nextProjectId === session.selectedProjectId &&
      nextPairId === session.selectedChapterPairId &&
      nextThemeChainId === session.activeThemeChainId
    ) {
      return;
    }

    onSessionChange({
      ...session,
      selectedProjectId: nextProjectId,
      selectedChapterPairId: nextPairId,
      activeThemeChainId: nextThemeChainId,
      activeThemeId: null,
      activeStepId: null,
      rightPanelView: session.rightPanelView ?? "step-detail",
      selectedSubject: null,
      previewKey: null,
    });
  }, [
    currentChapterPairs,
    currentProjects,
    formulaAvailability,
    onSessionChange,
    selectedFormula,
    selectedProject,
    session,
  ]);

  const revisionRequestKey = selectedProject
    ? JSON.stringify([selectedProject.id, revisionRetry])
    : null;
  const currentRevision: RevisionState = selectedProject
    ? !capability
      ? { projectId: selectedProject.id, requestKey: revisionRequestKey!, status: "unavailable" }
      : revision.requestKey === revisionRequestKey
        ? revision
        : { projectId: selectedProject.id, requestKey: revisionRequestKey!, status: "loading" }
    : { projectId: null, requestKey: null, status: "idle" };
  useEffect(() => {
    const requestGeneration = ++revisionRequestGeneration.current;
    if (!capability || !selectedProject) {
      setRevision({ projectId: null, requestKey: null, status: "idle" });
      return;
    }

    const controller = new AbortController();
    const projectId = selectedProject.id;
    const requestKey = JSON.stringify([projectId, revisionRetry]);
    const isCurrent = () =>
      !controller.signal.aborted &&
      requestGeneration === revisionRequestGeneration.current;
    setRevision({ projectId, requestKey, status: "loading" });
    void capability.getPublishedRevision(projectId, controller.signal).then(
      (loadedRevision) => {
        if (!isCurrent()) return;
        if (loadedRevision && loadedRevision.projectId !== projectId) {
          setRevision({
            projectId,
            requestKey,
            status: "error",
            message: "目录数据无效，无法显示。",
          });
          return;
        }
        setRevision(loadedRevision
          ? { projectId, requestKey, status: "success", revision: loadedRevision }
          : { projectId, requestKey, status: "unpublished" });
      },
      (error: unknown) => {
        if (isCurrent()) {
          if (error instanceof FormulaIndexRequestAbortedError) return;
          setRevision({ projectId, requestKey, status: "error", message: safeErrorMessage(error) });
        }
      },
    );
    return () => controller.abort();
  }, [capability, revisionRetry, selectedProject?.id]);

  const selectedRevision =
    currentRevision.status === "success" ? currentRevision.revision : null;
  const nodes = selectedRevision?.detail.nodes ?? [];
  const branches = selectedRevision?.detail.branches ?? [];
  const selectedNode =
    session.selectedSubject?.kind === "node"
      ? nodes.find((node) => node.id === session.selectedSubject?.id) ?? null
      : null;
  const selectedBranch =
    session.selectedSubject?.kind === "branch"
      ? branches.find((branch) => branch.id === session.selectedSubject?.id) ?? null
      : null;
  const comparisonResolution = resolveSelectedComparison(
    selectedRevision,
    selectedNode,
    selectedBranch,
  );

  useEffect(() => {
    if (currentRevision.status === "idle" ||
        currentRevision.status === "loading" ||
        currentRevision.status === "error" ||
        currentRevision.status === "unavailable") {
      return;
    }
    const startedFormulaId = sessionRef.current.selectedFormulaId;
    const startedProjectId = sessionRef.current.selectedProjectId;
    const startedChapterPairId = sessionRef.current.selectedChapterPairId;
    const startedThemeChainId = sessionRef.current.activeThemeChainId;
    const startedRevisionId =
      currentRevision.status === "success" ? currentRevision.revision.id : null;
    const isCurrentIdentity = () => {
      const current = sessionRef.current;
      return current.selectedFormulaId === startedFormulaId &&
        current.selectedProjectId === startedProjectId &&
        current.selectedChapterPairId === startedChapterPairId &&
        current.activeThemeChainId === startedThemeChainId &&
        (startedRevisionId === null ||
          (currentRevision.status === "success" &&
            currentRevision.revision.id === startedRevisionId));
    };
    if (currentRevision.status === "unpublished") {
      updateSessionFromLatest((current) => {
        if (!isCurrentIdentity()) return current;
        if (current.selectedSubject === null && current.previewKey === null) return current;
        return { ...current, selectedSubject: null, previewKey: null };
      });
      return;
    }
    const revision = currentRevision.revision;
    const revisionNodes = revision.detail.nodes;
    const revisionBranches = revision.detail.branches;
    const revisionKey = JSON.stringify([
      revision.id,
      revision.revisionNumber,
      revision.contentHash,
      revisionBranches.map((branch) => [branch.id, branch.parentNodeId]),
    ]);
    if (reconciledRevisionKeyRef.current !== revisionKey) {
      previousSuccessfulBranchParentsRef.current =
        currentSuccessfulBranchParentsRef.current === null
          ? null
          : new Map(currentSuccessfulBranchParentsRef.current);
      currentSuccessfulBranchParentsRef.current = new Map(
        revisionBranches.map((branch) => [branch.id, branch.parentNodeId]),
      );
      reconciledRevisionKeyRef.current = revisionKey;
    }
    if (revisionNodes.length === 0) {
      updateSessionFromLatest((current) => {
        if (!isCurrentIdentity()) return current;
        if (current.selectedSubject === null && current.previewKey === null) return current;
        return { ...current, selectedSubject: null, previewKey: null };
      });
      return;
    }
    updateSessionFromLatest((current) => {
      if (!isCurrentIdentity()) return current;
      if (current.selectedSubject?.kind === "branch") {
        const retainedBranch = revisionBranches.find(
          (branch) => branch.id === current.selectedSubject?.id,
        );
        if (retainedBranch) return current;
        const parentNodeId =
          previousSuccessfulBranchParentsRef.current?.get(
            current.selectedSubject.id,
          );
        const removedParent = parentNodeId
          ? revisionNodes.find((node) => node.id === parentNodeId)
          : null;
        if (removedParent) {
          return {
            ...current,
            selectedSubject: { kind: "node", id: removedParent.id },
            previewKey: null,
          };
        }
      }
      const retainedNode = current.selectedSubject?.kind === "node"
        ? revisionNodes.find((node) => node.id === current.selectedSubject?.id)
        : null;
      if (!retainedNode) {
        return {
          ...current,
          selectedSubject: { kind: "node", id: revisionNodes[0]!.id },
          previewKey: null,
        };
      }
      return current;
    });
  }, [
    currentRevision,
    onSessionChange,
    selectedFormula?.id,
    selectedProject?.id,
    selectedChapterPair?.id,
    session.activeThemeChainId,
    updateSessionFromLatest,
  ]);

  const selectedReference =
    selectedBranch &&
    branchPreviewOverride?.branchId === selectedBranch.id
      ? branchPreviewOverride.reference
      : selectedBranch?.references[0] ?? selectedNode?.references[0] ?? null;
  const previewRequestKey = selectedReference
    ? JSON.stringify([
      selectedReference.workCode,
      selectedReference.bookNumber,
      selectedReference.chapterNumber,
      selectedReference.absoluteChapterNumber,
      selectedReference.verseStart,
      selectedReference.verseEnd,
    ])
    : null;
  const previewRequestGeneration = useRef(0);
  const previewContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const requestGeneration = ++previewRequestGeneration.current;
    if (!selectedReference) {
      setPreview({ status: "idle", requestKey: null });
      if (sessionRef.current.previewKey !== null) {
        onSessionChange({ ...sessionRef.current, previewKey: null });
      }
      return;
    }
    if (!previewCapability) {
      setPreview({ status: "unavailable", requestKey: previewRequestKey! });
      return;
    }

    const controller = new AbortController();
    const isCurrent = () =>
      !controller.signal.aborted &&
      requestGeneration === previewRequestGeneration.current;
    setPreview({ status: "loading", requestKey: previewRequestKey! });
    void previewCapability.loadChapter(selectedReference, controller.signal).then(
      (loadedPreview) => {
        if (!isCurrent()) return;
        setPreview({
          status: "success",
          requestKey: previewRequestKey!,
          preview: loadedPreview,
        });
        onSessionChange({
          ...sessionRef.current,
          previewKey: loadedPreview.key,
        });
      },
      (error: unknown) => {
        if (!isCurrent() || error instanceof FormulaScripturePreviewRequestAbortedError) return;
        const message = previewErrorMessage(error);
        setPreview({
          status: "error",
          requestKey: previewRequestKey!,
          message,
        });
      },
    );
    return () => controller.abort();
  }, [
    previewCapability,
    previewRetry,
    previewRequestKey,
    onSessionChange,
    selectedReference?.workCode,
    selectedReference?.bookNumber,
    selectedReference?.chapterNumber,
    selectedReference?.absoluteChapterNumber,
    selectedReference?.verseStart,
    selectedReference?.verseEnd,
  ]);

  useLayoutEffect(() => {
    if (formulaDirectoryRef.current) {
      formulaDirectoryRef.current.scrollTop =
        session.scroll.formulaDirectoryScrollTop;
    }
    if (projectDirectoryRef.current) {
      projectDirectoryRef.current.scrollTop =
        session.scroll.projectDirectoryScrollTop;
    }
  }, [session.scroll.formulaDirectoryScrollTop, session.scroll.projectDirectoryScrollTop]);

  useLayoutEffect(() => {
    if (preview.status !== "success") return;
    if (previewContainerRef.current) {
      previewContainerRef.current.scrollTop = session.scroll.previewScrollTop;
    }
    const range = preview.preview.requestedVerseRange;
    const verse = preview.preview.verses.find((item) =>
      item.verseNumber >= range.verseStart &&
      item.verseNumber <= range.verseEnd,
    );
    if (!verse) return;
    const verseElement = previewContainerRef.current?.querySelector(
      `[data-preview-verse="${verse.verseNumber}"]`,
    );
    if (verseElement instanceof HTMLElement) {
      if (typeof verseElement.scrollIntoView === "function") {
        verseElement.scrollIntoView({
          block: "start",
          behavior: "smooth",
        });
      }
    }
  }, [preview]);

  const changeDirectoryFilter = (
    update: Partial<Pick<
      FormulaWorkspaceSession,
      "directoryQuery" | "publicationFilter" | "completenessFilter"
    >>,
  ) => onSessionChange({
    ...session,
    ...update,
    selectedFormulaId: null,
    selectedProjectId: null,
    selectedChapterPairId: null,
    selectedSubject: null,
  });

  const updateScroll = (
    key: "formulaDirectoryScrollTop" | "projectDirectoryScrollTop",
    value: number,
  ) => {
    if (session.scroll[key] === value) return;
    onSessionChange({
      ...session,
      scroll: { ...session.scroll, [key]: value },
    });
  };

  const selectTab = (tab: FormulaWorkspaceSession["rightPaneTab"]) => {
    onSessionChange({ ...session, rightPaneTab: tab });
    (tab === "scripture" ? scriptureTabRef : comparisonTabRef).current?.focus();
  };

  const selectMobileStep = (
    step: FormulaWorkspaceNarrowStep,
    moveHeadingFocus = false,
  ) => {
    if (session.narrowActiveStep === step) {
      if (moveHeadingFocus) {
        const heading = step === "formula"
          ? formulaStepHeadingRef
          : step === "project"
            ? projectStepHeadingRef
            : evidenceStepHeadingRef;
        heading.current?.focus();
      }
      return;
    }
    onSessionChange({ ...session, narrowActiveStep: step });
    if (moveHeadingFocus) {
      window.requestAnimationFrame(() => {
        const heading = step === "formula"
          ? formulaStepHeadingRef
          : step === "project"
            ? projectStepHeadingRef
            : evidenceStepHeadingRef;
        heading.current?.focus();
      });
    }
  };

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const currentTab = event.currentTarget.dataset.tab;
    let nextTab: FormulaWorkspaceSession["rightPaneTab"] | null = null;
    if (event.key === "ArrowRight") {
      nextTab = currentTab === "scripture" ? "comparison" : "scripture";
    } else if (event.key === "ArrowLeft") {
      nextTab = currentTab === "scripture" ? "comparison" : "scripture";
    } else if (event.key === "Home") {
      nextTab = "scripture";
    } else if (event.key === "End") {
      nextTab = "comparison";
    }
    if (nextTab) {
      event.preventDefault();
      selectTab(nextTab);
    }
  };

  const formulaContent = () => {
    if (currentFormulas.status === "loading") {
      return <p role="status">正在读取公式目录…</p>;
    }
    if (currentFormulas.status === "error") {
      return (
        <div className="formula-workspace-error" role="alert">
          <p>公式目录读取失败：{currentFormulas.message}</p>
          <button type="button" onClick={() => setFormulaRetry((attempt) => attempt + 1)}>
            重试公式目录
          </button>
        </div>
      );
    }
    if (currentFormulas.status === "unavailable") {
      return <p className="formula-workspace-empty" role="status">公式目录读取能力尚未配置。</p>;
    }
    if (visibleFormulas.length === 0) {
      return <p className="formula-workspace-empty" role="status">没有符合条件的公式。</p>;
    }
    return visibleFormulas.map((formula) => (
      <button
        key={formula.id}
        type="button"
        className="formula-workspace-item"
        aria-label={`${formula.expression} ${formula.title}`}
        aria-current={formula.id === selectedFormula?.id ? "true" : undefined}
        disabled={
          formulaAvailability.status === "loading" ||
          formulaAvailability.status === "error" ||
          (formulaAvailability.status === "ready" &&
            !formulaAvailability.availableIds.has(formula.id))
        }
        onClick={() => onSessionChange({
          ...session,
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedChapterPairId: null,
          activeThemeChainId: null,
          activeThemeId: null,
          activeStepId: null,
          rightPanelView: session.rightPanelView ?? "step-detail",
          selectedSubject: null,
          previewKey: null,
        })}
      >
        <strong>{formula.expression}</strong>
        <span>候选生成规则</span>
        <span>{formulaBookSummary(formula)}</span>
        <span>数学定位非释经证据</span>
        <span>数值对应只确定比较地址。主题关系和研究结论必须由经文证据独立支持。</span>
      </button>
    ));
  };

  const projectContent = () => {
    if (!selectedFormula) {
      return <p className="formula-workspace-empty">选择公式以查看项目。</p>;
    }
    if (currentChapterPairs.status === "loading") {
      return <p role="status">正在读取章节对目录…</p>;
    }
    if (currentChapterPairs.status === "error") {
      return (
        <div className="formula-workspace-error" role="alert">
          <p>章节对目录读取失败：{currentChapterPairs.message}</p>
        </div>
      );
    }
    if (currentChapterPairs.status === "ready" && currentChapterPairs.items.length > 0) {
      if (chapterPairSummary.status === "loading") {
        return <p role="status">正在读取章节对评估统计…</p>;
      }
      if (chapterPairSummary.status === "error") {
        return (
          <p className="formula-workspace-error" role="alert">
            章节对评估统计读取失败：{chapterPairSummary.message}
          </p>
        );
      }
      if (chapterPairSummary.status !== "ready") {
        return <p role="status">章节对评估统计尚未加载。</p>;
      }
      const { summary } = chapterPairSummary;
      return (
        <>
          <div className="formula-workspace-chapter-pair-summary" role="region" aria-label="已登记记录概况">
            <h3>已登记记录概况</h3>
            <small>以下统计仅针对当前已登记记录集，不代表全部数学候选、全部章节对或全部圣经研究覆盖率。</small>
            <span>已登记记录：{summary.registeredPairs}</span>
            <span>已有评估数据：{summary.evaluatedPairs}</span>
            <span>旧产品决定 effective：{summary.effectivePairs}</span>
            <span>旧产品决定 partial：{summary.partialPairs}</span>
            <span>旧产品决定 no-link-observed：{summary.noLinkObservedPairs}</span>
            <span>旧产品决定 unexamined：{summary.unexaminedPairs}</span>
            <span>旧产品决定 contested：{summary.contestedPairs}</span>
          </div>
          {currentChapterPairs.items.map((pair) => (
            <button
              key={pair.id}
              type="button"
              className="formula-workspace-item formula-workspace-chapter-pair"
              aria-current={pair.id === selectedChapterPair?.id ? "true" : undefined}
              onClick={() => onSessionChange({
                ...session,
                selectedChapterPairId: pair.id,
                selectedProjectId: null,
                activeThemeChainId: pair.id,
                activeThemeId: null,
                activeStepId: null,
                rightPanelView: "step-detail",
                selectedSubject: null,
                previewKey: null,
              })}
            >
              <strong>{formatChapterPairBook(pair.left)} ↔ {formatChapterPairBook(pair.right)}</strong>
              <span>候选章节对</span>
              <span>系统候选 · 已记录初步主题观察 · 证据不足</span>
              <span>译本：{formatWorkCode(pair.left.workCode)} ↔ {formatWorkCode(pair.right.workCode)}</span>
              <span>待检查的主题关系主张：{pair.sharedThemeCount || "加载中"}</span>
            </button>
          ))}
        </>
      );
    }
    if (currentProjects.status === "loading") {
      return <p role="status">正在读取项目目录…</p>;
    }
    if (currentProjects.status === "error") {
      if (currentProjects.message.includes("主题链资产加载失败")) {
        return (
          <div className="formula-workspace-error" role="alert">
            <p>{currentProjects.message}</p>
            <button type="button" onClick={() => setProjectRetry((attempt) => attempt + 1)}>
              重试主题链资产
            </button>
          </div>
        );
      }
      return (
        <div className="formula-workspace-error" role="alert">
          <p>项目目录读取失败：{currentProjects.message}</p>
          <button type="button" onClick={() => setProjectRetry((attempt) => attempt + 1)}>
            重试项目目录
          </button>
        </div>
      );
    }
    if (currentProjects.items.length === 0) {
      return <p className="formula-workspace-empty" role="status">此公式尚无已发布的结构化研究项目。</p>;
    }
    return currentProjects.items.map((project) => (
      <button
        key={project.id}
        type="button"
        className="formula-workspace-item"
        aria-current={project.id === selectedProject?.id ? "true" : undefined}
        onClick={() => onSessionChange({
          ...session,
          selectedProjectId: project.id,
          selectedChapterPairId: null,
          activeThemeChainId: project.id,
          activeThemeId: null,
          activeStepId: null,
          rightPanelView: "step-detail",
          selectedSubject: null,
          previewKey: null,
        })}
      >
        <strong>{project.title}</strong>
        <span>{publicationLabels[project.publicationStatus]}</span>
        <span>{completenessLabels[project.coverage.completeness]}</span>
        <span>{project.summary}</span>
      </button>
    ));
  };

  const revisionContent = () => {
    if (currentRevision.status === "loading") {
      return <p role="status">正在读取已发布 Revision…</p>;
    }
    if (currentRevision.status === "unpublished") {
      return <p className="formula-workspace-empty" role="status">此项目尚无已发布 Revision。</p>;
    }
    if (currentRevision.status === "error") {
      return (
        <div className="formula-workspace-error" role="alert">
          <p>已发布 Revision 读取失败：{currentRevision.message}</p>
          <button type="button" onClick={() => setRevisionRetry((attempt) => attempt + 1)}>
            重试 Revision
          </button>
        </div>
      );
    }
    if (currentRevision.status === "unavailable") {
      return <p className="formula-workspace-empty" role="status">Revision 读取能力尚未配置。</p>;
    }
    if (currentRevision.status !== "success") return null;
    const contributors = [...new Set(
      currentRevision.revision.attribution.map((credit) => credit.displayName),
    )];
    const revisionNodes = currentRevision.revision.detail.nodes;
    const revisionBranches = currentRevision.revision.detail.branches;
    const nodeIds = new Set(revisionNodes.map((node) => node.id));
    const unassociatedBranches = revisionBranches.filter(
      (branch) => !nodeIds.has(branch.parentNodeId),
    );
    return (
      <>
        <p>已发布 Revision {currentRevision.revision.revisionNumber}</p>
        {currentRevision.revision.sourceKind === "REVIEWED_THEME_CHAIN" && (
          <p role="status">
            来源：已发布 Reviewed Theme Chain
            {currentRevision.revision.reviewedThemeDatasetId
              ? ` · ${currentRevision.revision.reviewedThemeDatasetId}`
              : ""}
          </p>
        )}
        <p>贡献者：{contributors.length > 0 ? contributors.join("、") : "未提供"}</p>
        {unassociatedBranches.length > 0 && (
          <div className="formula-workspace-error" role="alert">
            <p>部分枝子的父主节点不存在，已保留为未关联数据：</p>
            {unassociatedBranches.map((branch) => (
              <p key={branch.id}>{branch.title}</p>
            ))}
          </div>
        )}
        {revisionNodes.length === 0 ? (
          <p className="formula-workspace-empty" role="status">
            此已发布 Revision 暂无主节点。
          </p>
        ) : (
          <ul className="formula-workspace-node-list" aria-label="主节点">
            {revisionNodes.map((node) => {
              const reference = node.references[0] ?? null;
              const ownedBranches = getBranchesForParentNode(revisionBranches, node.id);
              const isExpanded = session.expandedNodeIds.includes(node.id);
              const isSelected =
                session.selectedSubject?.kind === "node" &&
                session.selectedSubject.id === node.id;
              return (
                <li key={node.id}>
                  <article
                    className="formula-workspace-node"
                    aria-current={isSelected ? "true" : undefined}
                  >
                    <h4>
                      <button
                        type="button"
                        className="formula-workspace-node-select"
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => {
                          setBranchPreviewOverride(null);
                          onSessionChange({
                            ...session,
                            selectedSubject: { kind: "node", id: node.id },
                            previewKey: null,
                          });
                        }}
                      >
                        {node.order} · {node.title}
                      </button>
                    </h4>
                    {reference && (
                      <p>{isSelected && preview.status === "success"
                        ? `${preview.preview.work.name} · ${preview.preview.book.title} · ${preview.preview.chapter.chapterNumber}:${preview.preview.requestedVerseRange.verseStart}–${preview.preview.requestedVerseRange.verseEnd}`
                        : neutralReferenceLabel(reference)}</p>
                    )}
                    {node.explanation && <p>{node.explanation}</p>}
                    {node.reviewedThemeChain && (
                      <div className="formula-workspace-reviewed-badges">
                        <span>研究状态：{node.reviewedThemeChain.researchStatus}</span>
                        <span>研究置信度：{node.reviewedThemeChain.researchConfidence}</span>
                        {node.reviewedThemeChain.transitionLabel && (
                          <span>
                            推进：{node.reviewedThemeChain.transitionLabel}
                            {node.reviewedThemeChain.transitionStrengthLabel
                              ? ` · ${node.reviewedThemeChain.transitionStrengthLabel}`
                              : ""}
                          </span>
                        )}
                      </div>
                    )}
                    {node.reviewedThemeChain?.transitionExplanation && (
                      <p>{node.reviewedThemeChain.transitionExplanation}</p>
                    )}
                    {node.reviewedThemeChain?.boundaryCounterevidence && (
                      <p className="formula-workspace-counterevidence">
                        边界反证：{node.reviewedThemeChain.boundaryCounterevidence}
                      </p>
                    )}
                    {node.reviewedThemeChain?.steps.some((step) =>
                      step.supportAssessment !== "SUPPORTED"
                    ) && (
                      <ul className="formula-workspace-reviewed-judgments" aria-label="Step研究判断">
                        {node.reviewedThemeChain.steps
                          .filter((step) =>
                            step.supportAssessment !== "SUPPORTED" ||
                            step.rowType === "COUNTEREVIDENCE",
                          )
                          .map((step) => (
                            <li key={step.themeStepId}>
                              {step.rowType === "COUNTEREVIDENCE" ? "反证" : "部分或未分类"}
                              {" · "}
                              {step.supportAssessment}
                              {" · "}
                              {step.evidenceStrength}
                              {" · "}
                              {step.focus}
                            </li>
                          ))}
                      </ul>
                    )}
                    {node.reviewedThemeChain?.notes &&
                      node.reviewedThemeChain.notes.length > 0 && (
                      <details className="formula-workspace-reviewed-notes">
                        <summary>章节注释</summary>
                        {node.reviewedThemeChain!.notes.map((note, noteIndex) => (
                          <p key={`${note.noteType}:${note.title}:${noteIndex}`}>
                            <strong>{note.title}</strong> · {note.noteType}<br />
                            {note.content}
                          </p>
                        ))}
                      </details>
                    )}
                    <button
                      type="button"
                      className="formula-workspace-research-toggle"
                      aria-expanded={isExpanded}
                      onClick={() => updateSessionFromLatest((current) => {
                        const isCurrentlyExpanded =
                          current.expandedNodeIds.includes(node.id);
                        return {
                          ...current,
                          expandedNodeIds: isCurrentlyExpanded
                            ? current.expandedNodeIds.filter((id) => id !== node.id)
                            : [...current.expandedNodeIds, node.id],
                        };
                      })}
                    >
                      {branchResearchSummary(ownedBranches)}
                    </button>
                    <div className="formula-workspace-node-actions">
                      <button
                        type="button"
                        aria-current={isSelected ? "true" : undefined}
                        onClick={() => {
                          setBranchPreviewOverride(null);
                          onSessionChange({
                            ...session,
                            selectedSubject: { kind: "node", id: node.id },
                            previewKey: null,
                            rightPaneTab: "scripture",
                          });
                          selectMobileStep("evidence");
                        }}
                      >
                        预览
                      </button>
                      {reference && (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenScriptureReference?.("left", reference)}
                          >
                            在左侧打开
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenScriptureReference?.("right", reference)}
                          >
                            在右侧打开
                          </button>
                        </>
                      )}
                    </div>
                    {isExpanded && (
                      ownedBranches.length === 0 ? (
                        <p className="formula-workspace-empty">此主节点暂无枝子。</p>
                      ) : (
                        <ul className="formula-workspace-branch-list" aria-label={`${node.title}的枝子`}>
                          {ownedBranches.map((branch) => {
                            const isBranchSelected =
                              session.selectedSubject?.kind === "branch" &&
                              session.selectedSubject.id === branch.id;
                            return (
                              <li key={branch.id}>
                                <article
                                  className="formula-workspace-branch"
                                  aria-current={isBranchSelected ? "true" : undefined}
                                >
                                  <h5>
                                    <button
                                      type="button"
                                      className="formula-workspace-branch-select"
                                      aria-current={isBranchSelected ? "true" : undefined}
                                      onClick={() => {
                                        setBranchPreviewOverride(null);
                                        onSessionChange({
                                          ...session,
                                          selectedSubject: { kind: "branch", id: branch.id },
                                          previewKey: null,
                                        });
                                      }}
                                    >
                                      {branch.title}
                                    </button>
                                  </h5>
                                  <p className="formula-workspace-branch-badges">
                                    <span>{branchKindLabels[branch.kind]}</span>
                                    <span>{branchStatusLabels[branch.status]}</span>
                                    <span>{branchEvidenceLabels[branch.evidenceStatus]}</span>
                                  </p>
                                  <p>{branch.observation}</p>
                                  {branch.attachmentNote !== null && (
                                    <p>附加说明：{branch.attachmentNote}</p>
                                  )}
                                  {branch.references.length === 0 ? (
                                    <p className="formula-workspace-no-reference" role="status">
                                      无经文引用
                                    </p>
                                  ) : (
                                    branch.references.map((branchReference, referenceIndex) => (
                                      <div
                                        className="formula-workspace-branch-reference"
                                        key={`${branchReference.workCode}:${branchReference.bookNumber}:${branchReference.chapterNumber}:${branchReference.verseStart}:${branchReference.verseEnd}:${referenceIndex}`}
                                      >
                                        <p>{neutralReferenceLabel(branchReference)}</p>
                                        <div className="formula-workspace-node-actions">
                                          <button
                                            type="button"
                                            aria-label={`预览：${neutralReferenceLabel(branchReference)}`}
                                            onClick={() => {
                                              setBranchPreviewOverride({
                                                branchId: branch.id,
                                                reference: branchReference,
                                              });
                                              onSessionChange({
                                                ...session,
                                                selectedSubject: { kind: "branch", id: branch.id },
                                                previewKey: null,
                                                rightPaneTab: "scripture",
                                              });
                                              selectMobileStep("evidence");
                                            }}
                                          >
                                            预览
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={`在左侧打开：${neutralReferenceLabel(branchReference)}`}
                                            onClick={() => onOpenScriptureReference?.("left", branchReference)}
                                          >
                                            在左侧打开
                                          </button>
                                          <button
                                            type="button"
                                            aria-label={`在右侧打开：${neutralReferenceLabel(branchReference)}`}
                                            onClick={() => onOpenScriptureReference?.("right", branchReference)}
                                          >
                                            在右侧打开
                                          </button>
                                        </div>
                                      </div>
                                    ))
                                  )}
                                  {branch.references.length === 0 && (
                                    <div className="formula-workspace-node-actions">
                                      <button type="button" disabled>预览</button>
                                      <button type="button" disabled>在左侧打开</button>
                                      <button type="button" disabled>在右侧打开</button>
                                    </div>
                                  )}
                                </article>
                              </li>
                            );
                          })}
                        </ul>
                      )
                    )}
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
  };

  const revisionEvidenceStatus = () => {
    return (
      <div
        className="formula-workspace-detail-placeholder"
        role="status"
        aria-label="当前研究状态"
      >
        {revisionEvidenceStatusText(
          selectedProject,
          currentRevision,
          selectedNode,
          selectedBranch,
          preview,
          selectedFormula,
          currentProjects.status,
          currentProjects.items.length,
        )}
      </div>
    );
  };

  const comparisonContent = () => {
    if (comparisonResolution.status === "no-subject") {
      return (
        <p className="formula-workspace-empty">
          选择主节点或枝子后，将在此显示结构化比较。
        </p>
      );
    }
    if (comparisonResolution.status === "no-comparison") {
      const branch = comparisonResolution.branch;
      if (branch) {
        if (branch.kind === "counterevidence") {
          return (
            <div>
              <div className="formula-workspace-comparison-object" role="status" aria-label="当前枝子状态">
                <span>{branchKindLabels[branch.kind]}</span>
                <span>{branchStatusLabels[branch.status]}</span>
                <span>{branchEvidenceLabels[branch.evidenceStatus]}</span>
              </div>
              <p className="formula-workspace-empty" role="status">
                {comparisonResolution.subjectLabel}
              </p>
              <p className="formula-workspace-empty" role="status">
                {unattachedComparisonReason(branch, null)}
              </p>
            </div>
          );
        }
        return (
          <div>
            <div className="formula-workspace-comparison-object" role="status" aria-label="当前枝子状态">
              <span>{branchKindLabels[branch.kind]}</span>
              <span>{branchStatusLabels[branch.status]}</span>
              <span>{branchEvidenceLabels[branch.evidenceStatus]}</span>
            </div>
            <p className="formula-workspace-empty" role="status">
              {comparisonResolution.subjectLabel}
            </p>
            <p className="formula-workspace-empty" role="status">
              {unattachedComparisonReason(branch, null)}
            </p>
          </div>
        );
      }
      return (
        <p className="formula-workspace-empty" role="status">
          {comparisonResolution.subjectLabel}
        </p>
      );
    }
    if (comparisonResolution.status === "error") {
      return (
        <p className="formula-workspace-comparison-error" role="alert">
          当前比较数据无法通过验证。
        </p>
      );
    }

    const comparison = comparisonResolution.comparison;
    const detail = comparison.detail;
    const leftReferences = comparisonReferenceLabels(comparison.left, preview);
    const rightReferences = comparisonReferenceLabels(comparison.right, preview);
    const unattachedBranch =
      selectedBranch &&
      (selectedBranch.status === "detached" ||
        selectedBranch.status === "partially-attached" ||
        selectedBranch.status === "deferred" ||
        selectedBranch.status === "contested");
    const finalReason = unattachedBranch
      ? unattachedComparisonReason(selectedBranch, comparison)
      : detail.conclusion.trim() || "未发布";

    return (
      <article
        className="formula-workspace-comparison"
        aria-label={selectedBranch ? "枝子结构化比较" : "主节点结构化比较"}
      >
        {selectedBranch && (
          <div
            className="formula-workspace-comparison-object"
            role="status"
            aria-label="当前枝子状态"
          >
            <span>{branchKindLabels[selectedBranch.kind]}</span>
            <span>{branchStatusLabels[selectedBranch.status]}</span>
            <span>{branchEvidenceLabels[selectedBranch.evidenceStatus]}</span>
          </div>
        )}
        {selectedNode && (
          <p
            className="formula-workspace-comparison-object"
            role="status"
            aria-label="当前主节点状态"
          >
            主节点 · {selectedNode.title} · {branchEvidenceLabels[selectedNode.evidenceStatus]}
          </p>
        )}

        <dl className="formula-workspace-comparison-fixed">
          <div>
            <dt>共同问题</dt>
            <dd>{detail.sharedQuestion}</dd>
          </div>
          <div>
            <dt>左侧经文范围</dt>
            <dd>
              <p className="formula-workspace-comparison-passage-label">{comparison.left.label}</p>
              <ul>
                {leftReferences.map((label, index) => (
                  <li key={`left-${index}`}>{label}</li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>

        <section
          className="formula-workspace-comparison-observations formula-workspace-comparison-left"
          aria-label="左侧结构化观察"
        >
          <h4>左侧主体、行动与对象</h4>
          <dl>
            <div><dt>主体 / 行动者</dt><dd>{detail.leftSubject || "未发布"}</dd></div>
            <div><dt>行动</dt><dd>{detail.leftAction || "未发布"}</dd></div>
            <div><dt>对象 / 目标</dt><dd>{detail.leftObject || "未发布"}</dd></div>
          </dl>
        </section>

        <dl className="formula-workspace-comparison-fixed">
          <div>
            <dt>右侧经文范围</dt>
            <dd>
              <p className="formula-workspace-comparison-passage-label">{comparison.right.label}</p>
              <ul>
                {rightReferences.map((label, index) => (
                  <li key={`right-${index}`}>{label}</li>
                ))}
              </ul>
            </dd>
          </div>
        </dl>

        <section
          className="formula-workspace-comparison-observations formula-workspace-comparison-right"
          aria-label="右侧结构化观察"
        >
          <h4>右侧主体、行动与对象</h4>
          <dl>
            <div><dt>主体 / 行动者</dt><dd>{detail.rightSubject || "未发布"}</dd></div>
            <div><dt>行动</dt><dd>{detail.rightAction || "未发布"}</dd></div>
            <div><dt>对象 / 目标</dt><dd>{detail.rightObject || "未发布"}</dd></div>
          </dl>
        </section>

        <dl className="formula-workspace-comparison-fixed">
          <div>
            <dt>两侧状态变化</dt>
            <dd>
              <p><strong>左侧：</strong>{detail.leftStateChange}</p>
              <p><strong>右侧：</strong>{detail.rightStateChange}</p>
            </dd>
          </div>
          {(detail.leftGodRelationshipChange !== null ||
            detail.rightGodRelationshipChange !== null) && (
            <div>
              <dt>与神关系变化</dt>
              <dd>
                {detail.leftGodRelationshipChange !== null && (
                  <p><strong>左侧：</strong>{detail.leftGodRelationshipChange}</p>
                )}
                {detail.rightGodRelationshipChange !== null && (
                  <p><strong>右侧：</strong>{detail.rightGodRelationshipChange}</p>
                )}
              </dd>
            </div>
          )}
          <div>
            <dt>关系</dt>
            <dd><span className="formula-workspace-comparison-badge">{relationshipLabels[detail.relationship]}</span></dd>
          </div>
          <div>
            <dt>评估</dt>
            <dd><span className="formula-workspace-comparison-badge">{assessmentLabels[comparison.assessment]}</span></dd>
          </div>
          <div>
            <dt>证据状态</dt>
            <dd><span className="formula-workspace-comparison-badge">{evidenceStatusLabels[comparison.evidenceStatus]}</span></dd>
          </div>
          <div>
            <dt>{unattachedBranch ? "未接入原因或说明" : "作者结论"}</dt>
            <dd>{finalReason}</dd>
          </div>
        </dl>
      </article>
    );
  };

  const handleFormulaChange = useCallback((formulaId: string) => {
    if (formulaId === session.selectedFormulaId) return;
    if (formulaAvailability.status === "ready" &&
      !formulaAvailability.availableIds.has(formulaId)) {
      return;
    }
    if (formulaAvailability.status === "loading" ||
      formulaAvailability.status === "error") {
      return;
    }
    onSessionChange({
      ...session,
      selectedFormulaId: formulaId,
      selectedProjectId: null,
      selectedChapterPairId: null,
      activeThemeChainId: null,
      activeThemeId: null,
      activeStepId: null,
      selectedSubject: null,
      previewKey: null,
    });
  }, [formulaAvailability, onSessionChange, session]);

  const handleThemeChainChange = useCallback((themeChainId: string) => {
    const project = currentProjects.status === "ready"
      ? currentProjects.items.find((item) => item.id === themeChainId)
      : null;
    if (project) {
      onSessionChange({
        ...session,
        selectedProjectId: project.id,
        selectedChapterPairId: null,
        activeThemeChainId: project.id,
        activeThemeId: null,
        activeStepId: null,
        rightPanelView: "step-detail",
        selectedSubject: null,
        previewKey: null,
      });
      return;
    }
    const pair = currentChapterPairs.status === "ready"
      ? currentChapterPairs.items.find((item) => item.id === themeChainId)
      : null;
    if (pair && (pair.id !== session.selectedChapterPairId || session.selectedProjectId !== null)) {
      onSessionChange({
        ...session,
        selectedChapterPairId: pair.id,
        selectedProjectId: null,
        activeThemeChainId: pair.id,
        activeThemeId: null,
        activeStepId: null,
        rightPanelView: "step-detail",
        selectedSubject: null,
        previewKey: null,
      });
    }
  }, [currentChapterPairs, currentProjects, onSessionChange, session]);

  const handleThemeChange = useCallback((chapterThemeId: string) => {
    onSessionChange({
      ...session,
      activeThemeId: chapterThemeId,
      activeStepId: null,
    });
  }, [onSessionChange, session]);

  const handleStepChange = useCallback((themeStepId: string | null) => {
    onSessionChange({
      ...session,
      activeStepId: themeStepId,
    });
  }, [onSessionChange, session]);

  const isReviewedThemeChain = selectedRevision?.sourceKind === "REVIEWED_THEME_CHAIN";
  const normalizedFormulaExpression = selectedFormula?.expression.trim().toLowerCase();
  const unifiedThemeChainExpression =
    reviewedThemeChainReader
      ? selectedFormula?.id === "formula-translation-n-plus755" &&
        normalizedFormulaExpression === "n+755"
        ? "n+755"
        : selectedFormula?.id === "formula-translation-n-plus-737" &&
          normalizedFormulaExpression === "n+737"
          ? "n+737"
          : null
      : null;
  const nativeSelectedChapterPair = currentChapterPairs.status === "ready" && session.selectedChapterPairId
    ? currentChapterPairs.items.find((pair) => pair.id === session.selectedChapterPairId) ?? null
    : null;
  const reviewedDatasetId =
    unifiedThemeChainExpression === "n+737"
      ? findReviewedThemeDatasetIdForFormula(normalizedFormulaExpression ?? "")
      : isReviewedThemeChain
        ? selectedRevision.reviewedThemeDatasetId
        : null;
  const showNativeResearchWorkspace =
    unifiedThemeChainExpression === null &&
    !isReviewedThemeChain &&
    session.selectedProjectId === null &&
    session.selectedChapterPairId !== null;
  const nativeReadyPairDetail =
    (showNativeResearchWorkspace || unifiedThemeChainExpression === "n+755") &&
    nativeSelectedChapterPair?.formulaId === session.selectedFormulaId &&
    chapterPairDetail.status === "ready" &&
    chapterPairDetail.pairId === nativeSelectedChapterPair.id
      ? chapterPairDetail.detail
      : null;
  const showLegacyWorkspace =
    unifiedThemeChainExpression === null &&
    !isReviewedThemeChain &&
    !showNativeResearchWorkspace;
  const nativeThemeChains: readonly ThemeChainNavigationItem[] =
    currentChapterPairs.status === "ready"
      ? currentChapterPairs.items
        .filter((pair) => pair.formulaId === session.selectedFormulaId)
        .map((pair) => ({
          id: pair.id,
          title: `${formatChapterPairBook(pair.left)} ↔ ${formatChapterPairBook(pair.right)}`,
          context: `绝对章 ${pair.left.absoluteChapterNumber} ↔ ${pair.right.absoluteChapterNumber} · ${pair.left.workCode} ↔ ${pair.right.workCode}`,
          revisionId: pair.sourceThemeChainRevisionId,
        }))
      : [];
  const nativeResearchStatus = !reviewedThemeChainReader
    ? { role: "alert" as const, message: "Reviewed Theme Chain读取能力尚不可用。" }
    : currentChapterPairs.status === "loading"
      ? { role: "status" as const, message: "正在读取所选章节对目录…" }
      : currentChapterPairs.status === "error"
        ? { role: "alert" as const, message: `章节对目录读取失败：${currentChapterPairs.message}` }
        : currentChapterPairs.status === "unavailable"
          ? { role: "alert" as const, message: "章节对目录读取能力尚不可用。" }
          : !nativeSelectedChapterPair ||
              nativeSelectedChapterPair.formulaId !== session.selectedFormulaId
            ? { role: "status" as const, message: "所选章节对不存在或当前没有可用章节对。" }
            : chapterPairDetail.status === "loading" ||
                (chapterPairDetail.status !== "idle" &&
                  chapterPairDetail.pairId !== nativeSelectedChapterPair.id)
              ? { role: "status" as const, message: "正在读取所选章节对的主题详情…" }
              : chapterPairDetail.status === "error"
                ? { role: "alert" as const, message: `章节对主题详情读取失败：${chapterPairDetail.message}` }
                : chapterPairDetail.status === "unavailable"
                  ? { role: "alert" as const, message: "章节对主题详情读取能力尚不可用。" }
                  : { role: "status" as const, message: "所选章节对暂无可用主题详情。" };
  const openActionPair = session.selectedChapterPairId === null
    ? selectedChapterPair
    : nativeSelectedChapterPair;
  const openChapterPairButton = openActionPair && (
    <button
      type="button"
      className="formula-workspace-open-scripture"
      onClick={() => {
        if (onOpenReadingAndComparison) {
          onOpenReadingAndComparison({
            left: {
              workCode: openActionPair.left.workCode,
              absoluteChapterNumber: openActionPair.left.absoluteChapterNumber,
              requestedVerseRange: null,
            },
            right: {
              workCode: openActionPair.right.workCode,
              absoluteChapterNumber: openActionPair.right.absoluteChapterNumber,
              requestedVerseRange: null,
            },
          });
        } else {
          onOpenChapterPair?.(openActionPair.left, openActionPair.right);
        }
      }}
    >
      {t("themeChain.openComparison")}
    </button>
  );
  const selectedAvailabilityErrorIsShownInPanel =
    (currentProjects.status === "error") ||
    (isChapterPairFormula(selectedFormula?.expression ?? "") &&
      currentChapterPairs.status === "error");

  return (
    <section className="formula-theme-chain-workspace" aria-label={t("formula.workspaceAria")}>
      <div className="formula-workspace-switcher-row">
        <FormulaSwitcher
          formulas={visibleFormulas}
          activeFormulaId={session.selectedFormulaId}
          busy={currentFormulas.status === "loading" || formulaAvailability.status === "loading"}
          disabledFormulaIds={formulaAvailability.status === "ready"
            ? formulaAvailability.disabledIds
            : formulaAvailability.status === "error"
              ? formulaAvailability.disabledIds
              : new Set<string>()}
          onFormulaChange={handleFormulaChange}
        />
      </div>
      {formulaAvailability.status === "loading" && currentFormulas.status === "ready" && (
        <p role="status">正在确定公式主题链可用性…</p>
      )}
      {formulaAvailability.status === "error" && !selectedAvailabilityErrorIsShownInPanel && (
        <div className="formula-workspace-error" role="alert">
          <p>主题链可用性读取失败：{formulaAvailability.message}</p>
          <button type="button" onClick={() => setProjectRetry((attempt) => attempt + 1)}>
            重试主题链可用性
          </button>
        </div>
      )}
      {formulaAvailability.status === "ready" &&
        visibleFormulas.length > 0 &&
        formulaAvailability.availableIds.size === 0 && (
          <p className="formula-workspace-empty" role="status">当前没有可用主题链公式。</p>
        )}
      <p className="formula-workspace-page-subtitle">{t("formula.subtitle")}</p>
      {showLegacyWorkspace && <nav className="formula-workspace-mobile-steps" aria-label={t("formula.mobileStepsAria")}>
        {([
          ["formula", t("formula.mobileFormula")],
          ["project", t("formula.mobileProject")],
          ["evidence", t("formula.mobileEvidence")],
        ] as const).map(([step, label]) => (
          <button
            key={step}
            type="button"
            aria-current={mobileStep === step ? "step" : undefined}
            onClick={() => selectMobileStep(step)}
          >
            {label}
          </button>
        ))}
      </nav>}

      <ThemeResearchLayoutStateProvider
        rightPanelView={session.rightPanelView ?? "step-detail"}
        onRightPanelViewChange={(rightPanelView) =>
          onSessionChange({ ...session, rightPanelView })}
      >
      {unifiedThemeChainExpression && reviewedThemeChainReader && (
        <SharedFormulaThemeChainWorkspaceView
          key={`${unifiedThemeChainExpression}:${unifiedThemeChainExpression === "n+755" ? nativeSelectedChapterPair?.id ?? "none" : reviewedDatasetId ?? "none"}`}
          formulaExpression={unifiedThemeChainExpression}
          reader={reviewedThemeChainReader}
          reviewedDatasetId={reviewedDatasetId}
          pairDetail={nativeReadyPairDetail}
          pairDetailStatus={
            unifiedThemeChainExpression === "n+755"
              ? chapterPairDetail.status
              : "idle"
          }
          pairDetailError={
            chapterPairDetail.status === "error"
              ? chapterPairDetail.message
              : undefined
          }
          repository={repository}
          onRetryLoad={() => setChapterPairDetailRetry((value) => value + 1)}
          onOpenScriptureReference={
            onOpenReadingAndComparison
              ? (_side, reference) => onOpenReadingAndComparison({
                  left: reference.workCode === selectedChapterPair?.left.workCode
                    ? {
                        workCode: reference.workCode,
                        absoluteChapterNumber: reference.absoluteChapterNumber,
                        requestedVerseRange: reference.requestedVerseRange,
                      }
                    : {
                        workCode: selectedChapterPair?.left.workCode ?? reference.workCode,
                        absoluteChapterNumber: selectedChapterPair?.left.absoluteChapterNumber ?? reference.absoluteChapterNumber,
                        requestedVerseRange: null,
                      },
                  right: {
                    workCode: selectedChapterPair?.right.workCode ?? reference.workCode,
                    absoluteChapterNumber: selectedChapterPair?.right.absoluteChapterNumber ?? reference.absoluteChapterNumber,
                    requestedVerseRange: null,
                  },
                })
              : onOpenScriptureReference
                ? (side, target) => {
                    const location = absoluteChapterToBookChapter(target.absoluteChapterNumber);
                    if (!location.valid) return;
                    const requestedRange = target.requestedVerseRange;
                    onOpenScriptureReference(
                      side,
                      {
                        workCode: target.workCode,
                        bookNumber: location.value.bookNumber,
                        chapterNumber: location.value.chapterNumber,
                        absoluteChapterNumber: target.absoluteChapterNumber,
                        verseStart: requestedRange?.verseStart ?? 1,
                        verseEnd: requestedRange?.verseEnd ?? 1,
                        ...(requestedRange === null ? { wholeChapter: true as const } : {}),
                      },
                    );
                  }
                : undefined
          }
        />
      )}
      {unifiedThemeChainExpression && !reviewedThemeChainReader && (
        <p className="formula-workspace-error" role="alert">统一主题链读取能力不可用。</p>
      )}
      {isReviewedThemeChain && unifiedThemeChainExpression === null && (reviewedDatasetId && reviewedThemeChainReader ? (
        <ReviewedThemeChainFormulaView
          key={`${selectedFormula?.id ?? "formula"}:${reviewedDatasetId}:${selectedRevision?.id ?? "revision"}`}
          datasetId={reviewedDatasetId}
          reader={reviewedThemeChainReader}
          repository={repository}
          leftWorkCode={selectedChapterPair?.left.workCode ?? null}
          rightWorkCode={selectedChapterPair?.right.workCode ?? null}
          onOpenReadingAndComparison={onOpenReadingAndComparison}
        />
      ) : (
        <p className="formula-workspace-error" role="alert">Reviewed Theme Chain 数据集或读取能力不可用。</p>
      ))}
      {showNativeResearchWorkspace && (
        nativeReadyPairDetail && reviewedThemeChainReader ? (
            <ThemeResearchPane
              key={nativeReadyPairDetail.evaluation.formulaId}
              pair={nativeReadyPairDetail}
              reviewedThemeChainReader={reviewedThemeChainReader}
              repository={repository}
              themeChains={nativeThemeChains}
              activeThemeChainId={session.activeThemeChainId ?? session.selectedProjectId ?? session.selectedChapterPairId}
              activeThemeId={session.activeThemeId}
              activeStepId={session.activeStepId}
              rightPanelView={session.rightPanelView ?? "step-detail"}
              onThemeChainChange={handleThemeChainChange}
              onThemeChange={handleThemeChange}
              onStepChange={handleStepChange}
              openAction={openChapterPairButton}
            />
        ) : (
          <NativeThemeResearchStatusWorkspace
            chains={nativeThemeChains}
            activeThemeChainId={session.activeThemeChainId ?? session.selectedChapterPairId}
            onThemeChainChange={handleThemeChainChange}
            rightPanelView={session.rightPanelView ?? "step-detail"}
            onRightPanelViewChange={(rightPanelView) =>
              onSessionChange({ ...session, rightPanelView })}
            status={nativeResearchStatus.message}
            statusRole={nativeResearchStatus.role}
            openAction={openChapterPairButton}
          />
        )
      )}

      {showLegacyWorkspace && (
        <div className="formula-workspace-navigation-region" aria-label="公式与章节对导航">
        <section
          className={`formula-workspace-column formula-workspace-directory${mobileStep === "formula" ? " mobile-active" : ""}`}
          aria-label="公式与项目目录"
          hidden={isNarrow && mobileStep !== "formula"}
        >
          <header className="formula-workspace-column-header">
            <h2 ref={formulaStepHeadingRef} tabIndex={-1}>公式与项目目录</h2>
          </header>
          {isNarrow && (
            <div className="formula-workspace-step-actions" aria-label="公式步骤操作">
              <span>公式目录</span>
              <button type="button" onClick={() => selectMobileStep("project", true)}>
                继续到主题链
              </button>
            </div>
          )}
          <div className="formula-workspace-filters">
            <label>
              搜索公式、书卷或项目
              <input
                type="search"
                value={session.directoryQuery}
                onChange={(event) => changeDirectoryFilter({
                  directoryQuery: event.currentTarget.value,
                })}
              />
            </label>
            <label>
              发布状态
              <select
                value={session.publicationFilter}
                onChange={(event) => changeDirectoryFilter({
                  publicationFilter: event.currentTarget.value as FormulaWorkspaceSession["publicationFilter"],
                })}
              >
                {publicationOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
            <label>
              覆盖完成度
              <select
                value={session.completenessFilter}
                onChange={(event) => changeDirectoryFilter({
                  completenessFilter: event.currentTarget.value as FormulaWorkspaceSession["completenessFilter"],
                })}
              >
                {completenessOptions.map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </label>
          </div>
          <section
            ref={formulaDirectoryRef}
            className="formula-workspace-list"
            aria-label="公式列表"
            aria-busy={currentFormulas.status === "loading"}
            onScroll={(event) => updateScroll(
              "formulaDirectoryScrollTop",
              event.currentTarget.scrollTop,
            )}
          >
            {formulaContent()}
          </section>
          <section
            ref={projectDirectoryRef}
            className="formula-workspace-project-list"
            aria-label="主题链项目列表"
            aria-busy={selectedFormula !== null && currentProjects.status === "loading"}
            onScroll={(event) => updateScroll(
              "projectDirectoryScrollTop",
              event.currentTarget.scrollTop,
            )}
          >
            <h3>{currentChapterPairs.status === "ready" && currentChapterPairs.items.length > 0
              ? "章节对评估"
              : "主题链项目"}</h3>
            {projectContent()}
          </section>
        </section>

        <section
          className={`formula-workspace-column formula-workspace-structure${mobileStep === "project" ? " mobile-active" : ""}`}
          aria-label="项目与研究结构"
          hidden={isNarrow && mobileStep !== "project"}
        >
        <header className="formula-workspace-column-header">
          <h2 ref={projectStepHeadingRef} tabIndex={-1}>项目与研究结构</h2>
        </header>
        {isNarrow && (
          <div className="formula-workspace-step-actions" aria-label="主题链步骤操作">
            <button type="button" onClick={() => selectMobileStep("formula", true)}>
              返回公式
            </button>
            <button
              type="button"
              disabled={!selectedProject && !selectedChapterPair}
              onClick={() => selectMobileStep("evidence", true)}
            >
              前往证据
            </button>
          </div>
        )}
        {selectedChapterPair ? (
          <div className="formula-workspace-chapter-pair-detail">
            <p className="formula-workspace-candidate-label">候选章节对</p>
            <h3>{formatChapterPairBook(selectedChapterPair.left)} ↔ {formatChapterPairBook(selectedChapterPair.right)}</h3>
            <dl className="formula-workspace-research-status">
              <div>
                <dt>候选性质</dt>
                <dd>系统候选</dd>
              </div>
              <div>
                <dt>研究进度</dt>
                <dd>已记录初步主题观察</dd>
              </div>
              <div>
                <dt>证据判断</dt>
                <dd>证据不足以确认互文或正典结构</dd>
              </div>
            </dl>
            <p>
              译本： <span>左：{formatWorkCode(selectedChapterPair.left.workCode)}</span>{" "}
              <span>右：{formatWorkCode(selectedChapterPair.right.workCode)}</span>
            </p>
            <p>待检查的主题关系主张：{selectedChapterPair.sharedThemeCount}</p>
            <details>
              <summary>技术详情</summary>
              <p>绝对章  {selectedChapterPair.left.absoluteChapterNumber} ↔ {selectedChapterPair.right.absoluteChapterNumber}</p>
              <p>章节地址规则：{selectedFormula?.expression ?? "未显示"}</p>
              <p>{formatLegacyProductDecision(selectedChapterPair.evaluationStatus)}</p>
              <p>原始来源状态：{selectedChapterPair.sourceThemeChainStatus}</p>
              <p>说明：旧产品决定来自现有章节对登记数据，仅用于说明历史产品分类，不代表当前研究结论、证据强度或人工复核结果。</p>
            </details>
            {chapterPairDetail.status === "loading" && <p role="status">正在读取待检查主题主张…</p>}
            {chapterPairDetail.status === "error" && (
              <p className="formula-workspace-error" role="alert">{chapterPairDetail.message}</p>
            )}
            {chapterPairDetail.status === "ready" && (
              <section aria-label="候选主题关系">
                <h4>候选主题关系</h4>
                <p>以下项目是待检查的比较主张。项目标题和摘要不代表已通过人工复核。</p>
                <ol className="formula-workspace-theme-steps" aria-label="待检查主题关系主张">
                {[...chapterPairDetail.detail.chapterDetail.steps]
                  .sort((left, right) => left.displayOrder - right.displayOrder)
                  .map((step) => (
                    <li key={step.themeStepId}>
                      <button
                        type="button"
                        aria-current={selectedPairStepId === step.themeStepId ? "true" : undefined}
                        onClick={() => setSelectedPairStepId(step.themeStepId)}
                      >
                        <strong>{step.focus}</strong>
                        <span>待检查主张</span>
                        {step.correspondence && <span>{step.correspondence}</span>}
                      </button>
                    </li>
                  ))}
                </ol>
              </section>
            )}
          </div>
        ) : selectedProject ? (
          <div className="formula-workspace-project-summary">
            <h3>{selectedProject.title}</h3>
            <p>{selectedFormula?.expression} · {publicationLabels[selectedProject.publicationStatus]}</p>
            <p>{selectedProject.summary}</p>
            <p>
              覆盖：{completenessLabels[selectedProject.coverage.completeness]}
              {" · "}{selectedProject.coverage.coverageNote || "未提供覆盖说明"}
            </p>
            <p className="formula-workspace-boundary">
              未覆盖或空白范围表示尚未研究/尚未发布，不表示没有关系。
            </p>
          </div>
        ) : (
          <p className="formula-workspace-empty">
            {selectedFormula
              ? currentProjects.status === "ready" && currentProjects.items.length === 0
                ? "此公式尚无已发布的结构化研究项目。"
                : "选择主题链项目以查看研究结构。"
              : "选择公式以查看项目与研究结构。"}
          </p>
        )}
        {selectedProject && (
          <section
            className="formula-workspace-detail-placeholder"
            aria-label="已发布 Revision 内容"
            aria-busy={currentRevision.status === "loading"}
          >
            {revisionContent()}
          </section>
        )}
        </section>
        </div>
      )}

      {showLegacyWorkspace && (
      <section
        className={`formula-workspace-column formula-workspace-evidence${mobileStep === "evidence" ? " mobile-active" : ""}`}
        aria-label="经文与比较"
        hidden={isNarrow && mobileStep !== "evidence"}
      >
        {isNarrow && (
          <header className="formula-workspace-column-header formula-workspace-evidence-heading">
            <h2 ref={evidenceStepHeadingRef} tabIndex={-1}>经文与比较</h2>
            <button type="button" onClick={() => selectMobileStep("project", true)}>
              返回主题链
            </button>
          </header>
        )}
        {openChapterPairButton}
        {selectedChapterPair ? (
          <div className="formula-workspace-chapter-pair-evidence" aria-label="章节对主题证据">
            {chapterPairDetail.status === "loading" && <p role="status">正在读取主题证据…</p>}
            {chapterPairDetail.status === "error" && (
              <p className="formula-workspace-error" role="alert">{chapterPairDetail.message}</p>
            )}
            {chapterPairDetail.status !== "loading" && chapterPairDetail.status !== "error" && (
              <p className="formula-workspace-empty">已登记章节主题研究数据以统一主题研究工作区显示。</p>
            )}
          </div>
        ) : (
          <>
        {revisionEvidenceStatus()}
        <div
          className="formula-workspace-tabs"
          role="tablist"
          aria-label="证据视图"
          aria-orientation="horizontal"
        >
          <button
            ref={scriptureTabRef}
            type="button"
            role="tab"
            id="formula-scripture-tab"
            data-tab="scripture"
            tabIndex={session.rightPaneTab === "scripture" ? 0 : -1}
            aria-selected={session.rightPaneTab === "scripture"}
            aria-controls="formula-evidence-panel"
            onClick={() => selectTab("scripture")}
            onKeyDown={handleTabKeyDown}
          >
            经文
          </button>
          <button
            ref={comparisonTabRef}
            type="button"
            role="tab"
            id="formula-comparison-tab"
            data-tab="comparison"
            tabIndex={session.rightPaneTab === "comparison" ? 0 : -1}
            aria-selected={session.rightPaneTab === "comparison"}
            aria-controls="formula-evidence-panel"
            onClick={() => selectTab("comparison")}
            onKeyDown={handleTabKeyDown}
          >
            比较
          </button>
        </div>
        <div
          id="formula-evidence-panel"
          className="formula-workspace-evidence-panel"
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={session.rightPaneTab === "scripture"
            ? "formula-scripture-tab"
            : "formula-comparison-tab"}
        >
          {session.rightPaneTab === "scripture" ? (
            <div className="formula-workspace-scripture-preview">
              {!selectedNode && !selectedBranch ? (
                <p className="formula-workspace-empty">
                  {nodes.length === 0
                    ? "此已发布 Revision 暂无主节点。"
                    : "选择主节点或枝子后，将在此预览完整章节。"}
                </p>
              ) : selectedBranch && selectedBranch.references.length === 0 ? (
                <p className="formula-workspace-empty" role="status">
                  当前枝子没有经文引用，无法预览经文。
                </p>
              ) : !previewCapability ? (
                <p className="formula-workspace-empty" role="status">
                  经文预览能力尚未配置。
                </p>
              ) : preview.status === "loading" ? (
                <p role="status">正在读取完整章节…</p>
              ) : preview.status === "error" ? (
                <div className="formula-workspace-error" role="alert">
                  <p>{preview.message}</p>
                  <button
                    type="button"
                    onClick={() => setPreviewRetry((attempt) => attempt + 1)}
                  >
                    重试经文预览
                  </button>
                </div>
              ) : preview.status === "success" ? (
                <>
                  <h3>
                    {preview.preview.work.name} · {preview.preview.book.title}
                    {" "}· {preview.preview.chapter.chapterNumber}
                  </h3>
                  <div
                    ref={previewContainerRef}
                    className="formula-workspace-preview-verses"
                    onScroll={(event) => {
                      if (session.scroll.previewScrollTop === event.currentTarget.scrollTop) return;
                      onSessionChange({
                        ...session,
                        scroll: {
                          ...session.scroll,
                          previewScrollTop: event.currentTarget.scrollTop,
                        },
                      });
                    }}
                  >
                    {preview.preview.verses.map((verse) => {
                      const highlighted =
                        verse.verseNumber >= preview.preview.requestedVerseRange.verseStart &&
                        verse.verseNumber <= preview.preview.requestedVerseRange.verseEnd;
                      return (
                        <p
                          key={verse.verseNumber}
                          data-preview-verse={verse.verseNumber}
                          className={highlighted
                            ? "formula-workspace-preview-verse highlighted"
                            : "formula-workspace-preview-verse"}
                          aria-current={highlighted ? "true" : undefined}
                        >
                          <span className="formula-workspace-verse-number">
                            {verse.verseNumber}
                          </span>
                          {highlighted && (
                            <span className="formula-workspace-current-reference">
                              当前引用
                            </span>
                          )}
                          <span>{verse.text}</span>
                        </p>
                      );
                    })}
                  </div>
                </>
              ) : (
                <p className="formula-workspace-empty">
                  {selectedNode || selectedBranch
                    ? "经文预览尚未读取。"
                    : "选择主节点或枝子后，将在此预览完整章节。"}
                </p>
              )}
            </div>
          ) : (
            <div className="formula-workspace-comparison-panel">
              {comparisonContent()}
            </div>
          )}
        </div>
          </>
        )}
      </section>
      )}
      </ThemeResearchLayoutStateProvider>
    </section>
  );
}
