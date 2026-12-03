/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  FormulaIndexReadError,
  type FormulaIndexCapability,
} from "../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import {
  createFormulaWorkspaceSession,
  type FormulaWorkspaceSession,
} from "../../src/application/formulaThemeChain/FormulaWorkspaceSession.js";
import { FormulaThemeChainWorkspace } from "../../src/features/formulaThemeChain/FormulaThemeChainWorkspace.js";
import type {
  PublishedThemeChainRevision,
  ThemeChainProject,
  ThemeFormula,
} from "../../src/core/formulaThemeChain/index.js";

const formula: ThemeFormula = {
  id: "formula-one",
  expression: "N+644",
  title: "N plus 644",
  summary: "A formula summary",
  sourceScopes: [{ workCode: "CUVS", bookNumbers: [1] }],
  targetScopes: [],
  status: "active",
  projectIds: ["project-one"],
};

const project: ThemeChainProject = {
  id: "project-one",
  formulaId: formula.id,
  title: "Genesis theme chain",
  summary: "A partial theme-chain project.",
  declaredScopes: [],
  coverage: {
    completeness: "partial",
    claims: [],
    coverageNote: "Partial coverage is recorded.",
  },
  publicationStatus: "published-partial",
  currentRevisionId: "revision-one",
};

const revision: PublishedThemeChainRevision = {
  id: "revision-one",
  projectId: project.id,
  revisionNumber: 1,
  detail: {
    projectId: project.id,
    title: project.title,
    summary: "Published revision summary.",
    nodes: [],
    branches: [],
    comparisons: [],
  },
  coverage: project.coverage,
  attribution: [{
    contributionId: "contribution-one",
    authorId: "author-one",
    displayName: "Public Contributor",
    creditedNodeIds: [],
    creditedBranchIds: [],
    creditedComparisonIds: [],
  }],
  review: {
    structuralReviewPassed: true,
    editorialReviewPassed: true,
    decision: "accepted-as-partial",
    note: "Accepted as partial.",
  },
  contentHash: "sha256:fixture",
};

afterEach(cleanup);

function Workspace({
  capability,
  initialSession,
}: {
  readonly capability?: FormulaIndexCapability;
  readonly initialSession?: FormulaWorkspaceSession;
}) {
  const [session, setSession] =
    useState<FormulaWorkspaceSession>(
      () => initialSession ?? createFormulaWorkspaceSession(),
    );
  return (
    <FormulaThemeChainWorkspace
      capability={capability}
      session={session}
      onSessionChange={setSession}
    />
  );
}

describe("Formula Theme Chain workspace shell", () => {
  it("shows a clear unavailable state and all three empty workspace columns", () => {
    render(<Workspace />);

    expect(screen.getByRole("region", { name: "公式索引工作区" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "公式与项目目录" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "项目与研究结构" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "经文与比较" })).toBeInTheDocument();
    expect(screen.getByText("公式目录读取能力尚未配置。")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "经文" })).toHaveAttribute("aria-selected", "true");
  });

  it("renders a genuine empty directory distinctly when the capability returns no formulas", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => []),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);

    expect(screen.getByRole("region", { name: "公式列表" })).toHaveAttribute("aria-busy", "true");
    expect(await screen.findByText("没有符合条件的公式。")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "公式列表" })).toHaveAttribute("aria-busy", "false");
    expect(capability.listFormulas).toHaveBeenCalledWith({
      query: "",
      publicationStatus: "all",
      completeness: "all",
    }, expect.any(AbortSignal));
  });

  it("selects the first formula and project, and retains the right-pane tab in the session", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);

    const formulaButton = await screen.findByRole("button", { name: /N\+644/ });
    await waitFor(() => expect(formulaButton).toHaveAttribute("aria-current", "true"));
    await waitFor(() =>
      expect(screen.getByRole("button", { name: /Genesis theme chain/ }))
        .toHaveAttribute("aria-current", "true"),
    );
    expect(screen.getByText("涉及书卷：CUVS Genesis")).toBeInTheDocument();
    expect(screen.getByText("A formula summary")).toBeInTheDocument();
    expect(screen.getAllByText("部分覆盖").length).toBeGreaterThan(0);
    expect(screen.getAllByText("A partial theme-chain project.")).toHaveLength(2);
    expect(await screen.findByText("此项目尚无已发布 Revision。")).toBeInTheDocument();
    expect(screen.getByText("未覆盖或空白范围表示尚未研究/尚未发布，不表示没有关系。"))
      .toBeInTheDocument();
    expect(capability.listProjects).toHaveBeenCalledWith(
      formula.id,
      expect.any(AbortSignal),
    );
    expect(capability.getPublishedRevision).toHaveBeenCalledWith(
      project.id,
      expect.any(AbortSignal),
    );

    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "经文" })).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName("比较");
  });

  it("shows a loaded published Revision without exposing its node or comparison content", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };

    render(<Workspace capability={capability} />);

    expect(await screen.findByText("已发布 Revision 1")).toBeInTheDocument();
    expect(screen.getByText("贡献者：Public Contributor")).toBeInTheDocument();
    expect(screen.queryByText("Published revision summary.")).not.toBeInTheDocument();
    expect(screen.queryByText("Start")).not.toBeInTheDocument();
  });

  it("uses safe fixed errors and retries Formula, Project, and Revision reads", async () => {
    const listFormulas = vi.fn<FormulaIndexCapability["listFormulas"]>()
      .mockRejectedValueOnce(new FormulaIndexReadError("C:\\private\\path"))
      .mockResolvedValue([formula]);
    const listProjects = vi.fn<FormulaIndexCapability["listProjects"]>()
      .mockRejectedValueOnce(new FormulaIndexReadError("private project details"))
      .mockResolvedValue([project]);
    const getPublishedRevision = vi.fn<FormulaIndexCapability["getPublishedRevision"]>()
      .mockRejectedValueOnce(new FormulaIndexReadError("private revision details"))
      .mockResolvedValue(revision);
    const capability: FormulaIndexCapability = {
      listFormulas,
      listProjects,
      getPublishedRevision,
    };

    render(<Workspace capability={capability} />);

    expect(await screen.findByRole("alert")).toHaveTextContent("读取失败，请重试。");
    expect(screen.queryByText("C:\\private\\path")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试公式目录" }));
    fireEvent.click(await screen.findByRole("button", { name: /N\+644/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("项目目录读取失败：读取失败，请重试。");
    expect(screen.queryByText("private project details")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试项目目录" }));
    fireEvent.click(await screen.findByRole("button", { name: /Genesis theme chain/ }));

    expect(await screen.findByRole("alert")).toHaveTextContent("已发布 Revision 读取失败：读取失败，请重试。");
    expect(screen.queryByText("private revision details")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "重试 Revision" }));
    expect(await screen.findByText("已发布 Revision 1")).toBeInTheDocument();
    expect(listFormulas).toHaveBeenCalledTimes(2);
    expect(listProjects).toHaveBeenCalledTimes(2);
    expect(getPublishedRevision).toHaveBeenCalledTimes(2);
  });

  it("aborts and ignores stale Formula results", async () => {
    const staleFormula: ThemeFormula = {
      ...formula,
      id: "formula-stale",
      expression: "N+999",
      title: "Stale formula",
    };
    let resolveOldFormulas!: (items: readonly ThemeFormula[]) => void;
    const oldFormulas = new Promise<readonly ThemeFormula[]>((resolve) => {
      resolveOldFormulas = resolve;
    });
    const listFormulas = vi.fn<FormulaIndexCapability["listFormulas"]>()
      .mockReturnValueOnce(oldFormulas)
      .mockResolvedValue([formula]);
    const capability: FormulaIndexCapability = {
      listFormulas,
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "new" } });
    expect(await screen.findByRole("button", { name: /N\+644/ })).toBeInTheDocument();
    expect(listFormulas.mock.calls[0]?.[1]?.aborted).toBe(true);
    resolveOldFormulas([staleFormula]);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /N\+999/ })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /N\+644/ })).toBeInTheDocument();
    });
  });

  it("aborts and ignores stale Project results", async () => {
    const secondFormula: ThemeFormula = {
      ...formula,
      id: "formula-two",
      expression: "N+737",
      title: "N plus 737",
      projectIds: ["project-two"],
    };
    const secondProject: ThemeChainProject = {
      ...project,
      id: "project-two",
      formulaId: secondFormula.id,
      title: "Second project",
    };
    let resolveOldProjects!: (items: readonly ThemeChainProject[]) => void;
    const oldProjects = new Promise<readonly ThemeChainProject[]>((resolve) => {
      resolveOldProjects = resolve;
    });
    const listProjects = vi.fn<FormulaIndexCapability["listProjects"]>()
      .mockReturnValueOnce(oldProjects)
      .mockResolvedValue([secondProject]);
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula, secondFormula]),
      listProjects,
      getPublishedRevision: vi.fn(async () => null),
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);
    await waitFor(() => expect(listProjects).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole("button", { name: /N\+737/ }));
    expect(await screen.findByRole("button", { name: /Second project/ })).toBeInTheDocument();
    expect(listProjects.mock.calls[0]?.[1]?.aborted).toBe(true);

    resolveOldProjects([project]);
    await waitFor(() => {
      expect(screen.queryByRole("button", { name: /Genesis theme chain/ })).not.toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Second project/ })).toBeInTheDocument();
    });
  });

  it("aborts and ignores stale Revision results", async () => {
    const secondProject: ThemeChainProject = {
      ...project,
      id: "project-two",
      title: "Second project",
      currentRevisionId: "revision-two",
    };
    const secondRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-two",
      projectId: secondProject.id,
      revisionNumber: 2,
      detail: { ...revision.detail, projectId: secondProject.id },
    };
    let resolveOldRevision!: (value: PublishedThemeChainRevision) => void;
    const oldRevision = new Promise<PublishedThemeChainRevision>((resolve) => {
      resolveOldRevision = resolve;
    });
    const getPublishedRevision = vi.fn<FormulaIndexCapability["getPublishedRevision"]>()
      .mockReturnValueOnce(oldRevision)
      .mockResolvedValue(secondRevision);
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project, secondProject]),
      getPublishedRevision,
    };
    const initialSession = {
      ...createFormulaWorkspaceSession(),
      selectedFormulaId: formula.id,
      selectedProjectId: project.id,
    };

    render(<Workspace capability={capability} initialSession={initialSession} />);
    expect(await screen.findByText("正在读取已发布 Revision…")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "已发布 Revision 状态" }))
      .toHaveAttribute("aria-busy", "true");
    await waitFor(() => expect(getPublishedRevision).toHaveBeenCalledTimes(1));
    fireEvent.click(await screen.findByRole("button", { name: /Second project/ }));

    expect(await screen.findByText("已发布 Revision 2")).toBeInTheDocument();
    expect(getPublishedRevision.mock.calls[0]?.[1]?.aborted).toBe(true);
    resolveOldRevision(revision);
    await waitFor(() => {
      expect(screen.queryByText("已发布 Revision 1")).not.toBeInTheDocument();
      expect(screen.getByText("已发布 Revision 2")).toBeInTheDocument();
    });
  });

  it("uses arrow keys to move focus and selection through the tabs", async () => {
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => []),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);
    const scriptureTab = screen.getByRole("tab", { name: "经文" });
    scriptureTab.focus();
    fireEvent.keyDown(scriptureTab, { key: "ArrowRight" });

    expect(screen.getByRole("tab", { name: "比较" })).toHaveFocus();
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
  });

  it("does not read or write workspace state through localStorage", async () => {
    const getItem = vi.spyOn(window.localStorage, "getItem");
    const setItem = vi.spyOn(window.localStorage, "setItem");
    const removeItem = vi.spyOn(window.localStorage, "removeItem");
    const capability: FormulaIndexCapability = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => null),
    };

    render(<Workspace capability={capability} />);
    await screen.findByText("此项目尚无已发布 Revision。");

    expect(getItem).not.toHaveBeenCalled();
    expect(setItem).not.toHaveBeenCalled();
    expect(removeItem).not.toHaveBeenCalled();
  });
});
