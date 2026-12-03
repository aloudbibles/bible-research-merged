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
import type {
  PublishedThemeChainRevision,
  ThemeChainProject,
  ThemeFormula,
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

interface FormulaThemeChainWorkspaceProps {
  readonly capability?: FormulaIndexCapability;
  readonly session: FormulaWorkspaceSession;
  readonly onSessionChange: (session: FormulaWorkspaceSession) => void;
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
    case "success":
      return "当前：已加载项目研究结构，尚未选择主节点";
  }
}

export function FormulaThemeChainWorkspace({
  capability,
  session,
  onSessionChange,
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
  const [mobileStep, setMobileStep] = useState<WorkspaceStep>("formula");
  const formulaDirectoryRef = useRef<HTMLElement | null>(null);
  const projectDirectoryRef = useRef<HTMLElement | null>(null);
  const formulaRequestGeneration = useRef(0);
  const projectRequestGeneration = useRef(0);
  const revisionRequestGeneration = useRef(0);
  const scriptureTabRef = useRef<HTMLButtonElement | null>(null);
  const comparisonTabRef = useRef<HTMLButtonElement | null>(null);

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
        selectedSubject: null,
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
    return (
      <>
        <p>已发布 Revision {currentRevision.revision.revisionNumber}</p>
        <p>贡献者：{contributors.length > 0 ? contributors.join("、") : "未提供"}</p>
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
        {revisionEvidenceStatusText(selectedProject, currentRevision)}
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
        <div className="formula-workspace-detail-placeholder" role="status">
          主节点和枝子详情将在后续工作区切片中显示。
        </div>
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
          <p className="formula-workspace-empty">
            {selectedProject
              ? "选择主节点或枝子后，此处显示经文与比较内容。"
              : "选择主题链项目后，此处显示经文与比较内容。"}
          </p>
        </div>
      </section>
    </section>
  );
}
