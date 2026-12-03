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
import type { FormulaIndexCapability } from "../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import {
  createFormulaWorkspaceSession,
  type FormulaWorkspaceSession,
} from "../../src/application/formulaThemeChain/FormulaWorkspaceSession.js";
import { FormulaThemeChainWorkspace } from "../../src/features/formulaThemeChain/FormulaThemeChainWorkspace.js";
import type {
  ThemeChainProject,
  ThemeFormula,
} from "../../src/core/formulaThemeChain/index.js";

const formula: ThemeFormula = {
  id: "formula-one",
  expression: "N+644",
  title: "N plus 644",
  summary: "A formula summary",
  sourceScopes: [],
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
  currentRevisionId: null,
};

afterEach(cleanup);

function Workspace({
  capability,
}: {
  readonly capability?: FormulaIndexCapability;
}) {
  const [session, setSession] =
    useState<FormulaWorkspaceSession>(createFormulaWorkspaceSession);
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

    expect(await screen.findByText("没有符合条件的公式。")).toBeInTheDocument();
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
    expect(screen.getByText("未覆盖或空白范围表示尚未研究/尚未发布，不表示没有关系。"))
      .toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(screen.getByRole("tab", { name: "比较" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveAccessibleName("比较");
  });
});
