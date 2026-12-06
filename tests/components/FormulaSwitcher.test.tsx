/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FormulaSwitcher } from "../../src/features/formulaThemeChain/FormulaSwitcher.js";
import type { ThemeFormula } from "../../src/core/formulaThemeChain/index.js";

afterEach(cleanup);

const formulas: readonly ThemeFormula[] = [
  {
    id: "formula-a",
    expression: "N+A",
    title: "A",
    summary: "",
    sourceScopes: [],
    targetScopes: [],
    status: "active",
    projectIds: [],
  },
  {
    id: "formula-b",
    expression: "N+B",
    title: "B",
    summary: "",
    sourceScopes: [],
    targetScopes: [],
    status: "active",
    projectIds: [],
  },
  {
    id: "formula-c",
    expression: "N+C",
    title: "C",
    summary: "",
    sourceScopes: [],
    targetScopes: [],
    status: "active",
    projectIds: [],
  },
];

describe("FormulaSwitcher", () => {
  it("uses a roving tab stop and arrow/Home/End keyboard selection", () => {
    const onFormulaChange = vi.fn();
    render(
      <FormulaSwitcher
        formulas={formulas}
        activeFormulaId="formula-b"
        onFormulaChange={onFormulaChange}
      />,
    );

    const radios = screen.getAllByRole("radio");
    expect(radios[0]).toHaveAttribute("tabindex", "-1");
    expect(radios[1]).toHaveAttribute("tabindex", "0");
    expect(radios[2]).toHaveAttribute("tabindex", "-1");

    fireEvent.keyDown(radios[1], { key: "ArrowRight" });
    expect(onFormulaChange).toHaveBeenLastCalledWith("formula-c");
    expect(radios[2]).toHaveFocus();

    fireEvent.keyDown(radios[2], { key: "Home" });
    expect(onFormulaChange).toHaveBeenLastCalledWith("formula-a");
    expect(radios[0]).toHaveFocus();

    fireEvent.keyDown(radios[0], { key: "ArrowLeft" });
    expect(onFormulaChange).toHaveBeenLastCalledWith("formula-c");
    expect(radios[2]).toHaveFocus();

    fireEvent.keyDown(radios[2], { key: "End" });
    expect(onFormulaChange).toHaveBeenLastCalledWith("formula-c");
    expect(radios[2]).toHaveFocus();
  });

  it("gives the first radio the tab stop when nothing is selected", () => {
    render(
      <FormulaSwitcher
        formulas={formulas}
        activeFormulaId={null}
        onFormulaChange={vi.fn()}
      />,
    );
    const radios = screen.getAllByRole("radio");
    expect(radios[0]).toHaveAttribute("tabindex", "0");
    expect(radios[1]).toHaveAttribute("tabindex", "-1");
    expect(radios[2]).toHaveAttribute("tabindex", "-1");
  });

  it("blocks busy switching and safely renders an empty formula list", () => {
    const onFormulaChange = vi.fn();
    const busy = render(
      <FormulaSwitcher
        formulas={formulas}
        activeFormulaId="formula-a"
        busy
        onFormulaChange={onFormulaChange}
      />,
    );
    const radio = screen.getAllByRole("radio")[0]!;
    fireEvent.click(radio);
    fireEvent.keyDown(radio, { key: "ArrowRight" });
    expect(onFormulaChange).not.toHaveBeenCalled();

    busy.unmount();
    render(
      <FormulaSwitcher
        formulas={[]}
        activeFormulaId={null}
        onFormulaChange={onFormulaChange}
      />,
    );
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("暂无可用公式");
  });
});
