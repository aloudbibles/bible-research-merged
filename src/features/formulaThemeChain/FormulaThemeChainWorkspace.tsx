import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type {
  FormulaIndexCapability,
  FormulaDirectoryFilter,
} from "../../application/formulaThemeChain/FormulaIndexCapability.js";
import type { FormulaWorkspaceSession } from "../../application/formulaThemeChain/FormulaWorkspaceSession.js";
import type {
  ThemeChainProject,
  ThemeFormula,
} from "../../core/formulaThemeChain/index.js";

type CatalogState<T> =
  | { readonly status: "loading"; readonly items: readonly T[] }
  | { readonly status: "ready"; readonly items: readonly T[] }
  | { readonly status: "error"; readonly items: readonly T[]; readonly message: string }
  | { readonly status: "unavailable"; readonly items: readonly T[] };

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

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function initialProject(projects: readonly ThemeChainProject[]): ThemeChainProject | null {
  return projects.find((project) => project.publicationStatus !== "inactive") ??
    projects[0] ??
    null;
}

export function FormulaThemeChainWorkspace({
  capability,
  session,
  onSessionChange,
}: FormulaThemeChainWorkspaceProps) {
  const [formulas, setFormulas] = useState<CatalogState<ThemeFormula>>({
    status: capability ? "loading" : "unavailable",
    items: [],
  });
  const [projects, setProjects] = useState<CatalogState<ThemeChainProject>>({
    status: "ready",
    items: [],
  });
  const [mobileStep, setMobileStep] = useState<WorkspaceStep>("formula");
  const formulaDirectoryRef = useRef<HTMLElement | null>(null);
  const projectDirectoryRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!capability) {
      setFormulas({ status: "unavailable", items: [] });
      return;
    }

    const controller = new AbortController();
    const filter: FormulaDirectoryFilter = {
      query: session.directoryQuery,
      publicationStatus: session.publicationFilter,
      completeness: session.completenessFilter,
    };
    setFormulas({ status: "loading", items: [] });
    void capability.listFormulas(filter, controller.signal).then(
      (items) => setFormulas({ status: "ready", items }),
      (error: unknown) => {
        if (!controller.signal.aborted) {
          setFormulas({
            status: "error",
            items: [],
            message: errorMessage(error),
          });
        }
      },
    );
    return () => controller.abort();
  }, [
    capability,
    session.completenessFilter,
    session.directoryQuery,
    session.publicationFilter,
  ]);

  const selectedFormula =
    formulas.items.find((formula) => formula.id === session.selectedFormulaId) ?? null;

  useEffect(() => {
    if (formulas.status !== "ready") return;
    const nextFormulaId = selectedFormula?.id ?? formulas.items[0]?.id ?? null;
    if (nextFormulaId !== session.selectedFormulaId) {
      onSessionChange({
        ...session,
        selectedFormulaId: nextFormulaId,
        selectedProjectId: null,
        selectedSubject: null,
      });
    }
  }, [formulas, onSessionChange, selectedFormula, session]);

  useEffect(() => {
    if (!capability || !selectedFormula) {
      setProjects({ status: "ready", items: [] });
      return;
    }

    let active = true;
    setProjects({ status: "loading", items: [] });
    void capability.listProjects(selectedFormula.id).then(
      (items) => {
        if (active) setProjects({ status: "ready", items });
      },
      (error: unknown) => {
        if (active) {
          setProjects({
            status: "error",
            items: [],
            message: errorMessage(error),
          });
        }
      },
    );
    return () => {
      active = false;
    };
  }, [capability, selectedFormula?.id]);

  const selectedProject =
    projects.items.find((project) => project.id === session.selectedProjectId) ?? null;

  useEffect(() => {
    if (projects.status !== "ready") return;
    const nextProjectId =
      selectedProject?.id ?? initialProject(projects.items)?.id ?? null;
    if (nextProjectId !== session.selectedProjectId) {
      onSessionChange({
        ...session,
        selectedProjectId: nextProjectId,
        selectedSubject: null,
      });
    }
  }, [onSessionChange, projects, selectedProject, session]);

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

  const formulaContent = () => {
    if (formulas.status === "loading") {
      return <p role="status">正在读取公式目录…</p>;
    }
    if (formulas.status === "error") {
      return <p className="formula-workspace-error" role="alert">公式目录读取失败：{formulas.message}</p>;
    }
    if (formulas.status === "unavailable") {
      return <p className="formula-workspace-empty" role="status">公式目录读取能力尚未配置。</p>;
    }
    if (formulas.items.length === 0) {
      return <p className="formula-workspace-empty" role="status">没有符合条件的公式。</p>;
    }
    return formulas.items.map((formula) => (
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
      </button>
    ));
  };

  const projectContent = () => {
    if (!selectedFormula) {
      return <p className="formula-workspace-empty">选择公式以查看项目。</p>;
    }
    if (projects.status === "loading") {
      return <p role="status">正在读取项目目录…</p>;
    }
    if (projects.status === "error") {
      return <p className="formula-workspace-error" role="alert">项目目录读取失败：{projects.message}</p>;
    }
    if (projects.items.length === 0) {
      return <p className="formula-workspace-empty" role="status">此公式下暂无主题链项目。</p>;
    }
    return projects.items.map((project) => (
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
      </button>
    ));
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
        <div className="formula-workspace-detail-placeholder" role="status">
          主节点和枝子详情将在后续工作区切片中显示。
        </div>
      </section>

      <section
        className={`formula-workspace-column formula-workspace-evidence${mobileStep === "evidence" ? " mobile-active" : ""}`}
        aria-label="经文与比较"
      >
        <div className="formula-workspace-tabs" role="tablist" aria-label="证据视图">
          <button
            type="button"
            role="tab"
            id="formula-scripture-tab"
            aria-selected={session.rightPaneTab === "scripture"}
            aria-controls="formula-evidence-panel"
            onClick={() => onSessionChange({ ...session, rightPaneTab: "scripture" })}
          >
            经文
          </button>
          <button
            type="button"
            role="tab"
            id="formula-comparison-tab"
            aria-selected={session.rightPaneTab === "comparison"}
            aria-controls="formula-evidence-panel"
            onClick={() => onSessionChange({ ...session, rightPaneTab: "comparison" })}
          >
            比较
          </button>
        </div>
        <div
          id="formula-evidence-panel"
          className="formula-workspace-evidence-panel"
          role="tabpanel"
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
