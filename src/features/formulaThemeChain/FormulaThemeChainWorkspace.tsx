import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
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
  PublishedThemeChainRevision,
  ThemeChainProject,
  ThemeFormula,
  ThemeChainNode,
  ThemeChainBranch,
  ThemeChainBranchKind,
  ThemeChainBranchStatus,
  ThemeChainEvidenceStatus,
  ScriptureReference,
} from "../../core/formulaThemeChain/index.js";
import {
  getBranchesForParentNode,
  summarizeBranchStatuses,
} from "../../core/formulaThemeChain/index.js";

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

type WorkspaceStep = "formula" | "project" | "evidence";

type PreviewState =
  | { readonly status: "idle"; readonly requestKey: null }
  | { readonly status: "loading"; readonly requestKey: string }
  | { readonly status: "success"; readonly requestKey: string; readonly preview: FormulaChapterPreview }
  | { readonly status: "error"; readonly requestKey: string; readonly message: string }
  | { readonly status: "unavailable"; readonly requestKey: string };

interface FormulaThemeChainWorkspaceProps {
  readonly capability?: FormulaIndexCapability;
  readonly previewCapability?: FormulaScripturePreviewCapability;
  readonly session: FormulaWorkspaceSession;
  readonly onSessionChange: (session: FormulaWorkspaceSession) => void;
  readonly onOpenScriptureReference?: (
    side: "left" | "right",
    reference: ScriptureReference,
  ) => void;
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
): string {
  if (!selectedProject) return "当前：尚未选择主题链项目";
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
      if (preview.status === "loading") return "当前：主节点 · 正在读取经文";
      if (preview.status === "success") return "当前：主节点 · 经文已加载";
      if (preview.status === "error") return "当前：主节点 · 经文读取失败";
      if (preview.status === "unavailable") return "当前：主节点 · 经文预览能力尚未配置";
      return "当前：主节点";
    }
  }
}

export function FormulaThemeChainWorkspace({
  capability,
  previewCapability,
  session,
  onSessionChange,
  onOpenScriptureReference,
}: FormulaThemeChainWorkspaceProps) {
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
  const [previewRetry, setPreviewRetry] = useState(0);
  const [branchPreviewOverride, setBranchPreviewOverride] = useState<{
    readonly branchId: string;
    readonly reference: ScriptureReference;
  } | null>(null);
  const [mobileStep, setMobileStep] = useState<WorkspaceStep>("formula");
  const formulaDirectoryRef = useRef<HTMLElement | null>(null);
  const projectDirectoryRef = useRef<HTMLElement | null>(null);
  const formulaRequestGeneration = useRef(0);
  const projectRequestGeneration = useRef(0);
  const revisionRequestGeneration = useRef(0);
  const scriptureTabRef = useRef<HTMLButtonElement | null>(null);
  const comparisonTabRef = useRef<HTMLButtonElement | null>(null);
  const previousSuccessfulBranchParentsRef = useRef<Map<string, string> | null>(null);
  const currentSuccessfulBranchParentsRef = useRef<Map<string, string> | null>(null);
  const reconciledRevisionKeyRef = useRef<string | null>(null);
  const sessionRef = useRef(session);
  sessionRef.current = session;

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
    currentFormulas.items.find((formula) => formula.id === session.selectedFormulaId) ?? null;
  useEffect(() => {
    if (currentFormulas.status !== "ready") return;
    const nextFormulaId = selectedFormula?.id ?? currentFormulas.items[0]?.id ?? null;
    if (nextFormulaId !== session.selectedFormulaId) {
      onSessionChange({
        ...session,
        selectedFormulaId: nextFormulaId,
        selectedProjectId: null,
        selectedSubject: null,
      });
    }
  }, [currentFormulas, onSessionChange, selectedFormula, session]);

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
      setProjects({ requestKey: null, status: "ready", items: [] });
      return;
    }

    const controller = new AbortController();
    const requestKey = JSON.stringify([selectedFormula.id, projectRetry]);
    const isCurrent = () =>
      !controller.signal.aborted &&
      requestGeneration === projectRequestGeneration.current;
    setProjects({ requestKey, status: "loading", items: [] });
    void capability.listProjects(selectedFormula.id, controller.signal).then(
      (items) => {
        if (isCurrent()) setProjects({ requestKey, status: "ready", items });
      },
      (error: unknown) => {
        if (isCurrent()) {
          if (error instanceof FormulaIndexRequestAbortedError) return;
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
  }, [capability, projectRetry, selectedFormula?.id]);

  const selectedProject = currentProjects.items.find(
    (project) => project.id === session.selectedProjectId,
  ) ?? null;

  useEffect(() => {
    if (!selectedFormula || currentProjects.status !== "ready") return;
    const nextProjectId =
      selectedProject?.id ?? initialProject(currentProjects.items)?.id ?? null;
    if (nextProjectId !== session.selectedProjectId) {
      onSessionChange({
        ...session,
        selectedProjectId: nextProjectId,
      });
    }
  }, [currentProjects, onSessionChange, selectedProject, session]);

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

  useEffect(() => {
    if (currentRevision.status === "idle" ||
        currentRevision.status === "loading" ||
        currentRevision.status === "error" ||
        currentRevision.status === "unavailable") {
      return;
    }
    if (currentRevision.status === "unpublished") {
      if (session.selectedSubject !== null || session.previewKey !== null) {
        onSessionChange({ ...session, selectedSubject: null, previewKey: null });
      }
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
      if (session.selectedSubject !== null || session.previewKey !== null) {
        onSessionChange({ ...session, selectedSubject: null, previewKey: null });
      }
      return;
    }
    if (session.selectedSubject?.kind === "branch") {
      const retainedBranch = revisionBranches.find(
        (branch) => branch.id === session.selectedSubject?.id,
      );
      if (retainedBranch) return;
      const parentNodeId =
        previousSuccessfulBranchParentsRef.current?.get(session.selectedSubject.id);
      const removedParent = parentNodeId
        ? revisionNodes.find((node) => node.id === parentNodeId)
        : null;
      if (removedParent) {
        onSessionChange({
          ...session,
          selectedSubject: { kind: "node", id: removedParent.id },
          previewKey: null,
        });
        return;
      }
    }
    const retainedNode = session.selectedSubject?.kind === "node"
      ? revisionNodes.find((node) => node.id === session.selectedSubject?.id)
      : null;
    if (!retainedNode) {
      onSessionChange({
        ...session,
        selectedSubject: { kind: "node", id: revisionNodes[0]!.id },
        previewKey: null,
      });
    }
  }, [currentRevision, onSessionChange, session]);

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
    if (currentFormulas.items.length === 0) {
      return <p className="formula-workspace-empty" role="status">没有符合条件的公式。</p>;
    }
    return currentFormulas.items.map((formula) => (
      <button
        key={formula.id}
        type="button"
        className="formula-workspace-item"
        aria-current={formula.id === selectedFormula?.id ? "true" : undefined}
        onClick={() => onSessionChange({
          ...session,
          selectedFormulaId: formula.id,
          selectedProjectId: null,
          selectedSubject: null,
        })}
      >
        <strong>{formula.expression}</strong>
        <span>{formula.title}</span>
        <span>{formulaBookSummary(formula)}</span>
        <span>{formula.summary}</span>
      </button>
    ));
  };

  const projectContent = () => {
    if (!selectedFormula) {
      return <p className="formula-workspace-empty">选择公式以查看项目。</p>;
    }
    if (currentProjects.status === "loading") {
      return <p role="status">正在读取项目目录…</p>;
    }
    if (currentProjects.status === "error") {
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
      return <p className="formula-workspace-empty" role="status">此公式下暂无主题链项目。</p>;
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
          selectedSubject: null,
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
                    <button
                      type="button"
                      className="formula-workspace-research-toggle"
                      aria-expanded={isExpanded}
                      onClick={() => onSessionChange({
                        ...session,
                        expandedNodeIds: isExpanded
                          ? session.expandedNodeIds.filter((id) => id !== node.id)
                          : [...session.expandedNodeIds, node.id],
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
                          setMobileStep("evidence");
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
                                          rightPaneTab: "scripture",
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
                                              setMobileStep("evidence");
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
        )}
      </div>
    );
  };

  return (
    <section className="formula-theme-chain-workspace" aria-label="公式索引工作区">
      <nav className="formula-workspace-mobile-steps" aria-label="公式索引步骤">
        {([
          ["formula", "公式"],
          ["project", "主题链"],
          ["evidence", "证据"],
        ] as const).map(([step, label]) => (
          <button
            key={step}
            type="button"
            aria-current={mobileStep === step ? "step" : undefined}
            onClick={() => setMobileStep(step)}
          >
            {label}
          </button>
        ))}
      </nav>

      <section
        className={`formula-workspace-column formula-workspace-directory${mobileStep === "formula" ? " mobile-active" : ""}`}
        aria-label="公式与项目目录"
      >
        <header className="formula-workspace-column-header">
          <h2>公式与项目目录</h2>
        </header>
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
          <h3>主题链项目</h3>
          {projectContent()}
        </section>
      </section>

      <section
        className={`formula-workspace-column formula-workspace-structure${mobileStep === "project" ? " mobile-active" : ""}`}
        aria-label="项目与研究结构"
      >
        <header className="formula-workspace-column-header">
          <h2>项目与研究结构</h2>
        </header>
        {selectedProject ? (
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
            {selectedFormula ? "选择主题链项目以查看研究结构。" : "选择公式以查看项目与研究结构。"}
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

      <section
        className={`formula-workspace-column formula-workspace-evidence${mobileStep === "evidence" ? " mobile-active" : ""}`}
        aria-label="经文与比较"
      >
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
            onClick={() => onSessionChange({ ...session, rightPaneTab: "scripture" })}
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
            onClick={() => onSessionChange({ ...session, rightPaneTab: "comparison" })}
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
            <p className="formula-workspace-empty">
              {selectedBranch
                ? "当前枝子的结构化比较将在后续切片接入。"
                : "当前主节点的结构化比较将在后续切片接入。"}
            </p>
          )}
        </div>
      </section>
    </section>
  );
}
