/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ResizableThemeResearchLayout } from "../../src/features/formulaThemeChain/ResizableThemeResearchLayout.js";

afterEach(cleanup);

function renderLayout() {
  return render(
    <ResizableThemeResearchLayout
      left={<aside aria-label="left-pane">left</aside>}
      center={<section aria-label="center-pane">center</section>}
      right={<aside aria-label="right-pane">right</aside>}
    />,
  );
}

describe("ResizableThemeResearchLayout", () => {
  it("renders default proportions and accessible separators", () => {
    const { container } = renderLayout();
    const grid = container.querySelector(".theme-research-resizable-grid");
    expect(grid).toHaveStyle({
      gridTemplateColumns: "307px 8px 410px 8px minmax(360px, 1fr)",
    });
    expect(screen.getAllByRole("separator")).toHaveLength(2);
  });

  it("supports keyboard adjustments and Shift large steps", () => {
    renderLayout();
    const first = screen.getByRole("separator", { name: "调整 Theme Chain 与步骤列表宽度" });
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(first).toHaveAttribute("aria-valuenow", "319");
    fireEvent.keyDown(first, { key: "ArrowRight", shiftKey: true });
    expect(first).toHaveAttribute("aria-valuenow", "359");
  });

  it("clamps the minimum and restores defaults on double click", () => {
    renderLayout();
    const first = screen.getByRole("separator", { name: "调整 Theme Chain 与步骤列表宽度" });
    fireEvent.keyDown(first, { key: "Home" });
    expect(first).toHaveAttribute("aria-valuenow", "200");
    fireEvent.doubleClick(first);
    expect(first).toHaveAttribute("aria-valuenow", "307");
  });

  it("supports pointer drag and pointer cancel cleanup", () => {
    renderLayout();
    const first = screen.getByRole("separator", { name: "调整 Theme Chain 与步骤列表宽度" });
    Object.defineProperty(first, "setPointerCapture", { value: () => undefined, configurable: true });
    Object.defineProperty(first, "releasePointerCapture", { value: () => undefined, configurable: true });
    Object.defineProperty(first, "hasPointerCapture", { value: () => true, configurable: true });
    fireEvent.pointerDown(first, { pointerId: 7, clientX: 300 });
    fireEvent.pointerMove(first, { pointerId: 7, clientX: 340 });
    expect(first).toHaveAttribute("aria-valuenow", "347");
    fireEvent.pointerCancel(first, { pointerId: 7, clientX: 340 });
    fireEvent.pointerMove(first, { pointerId: 7, clientX: 380 });
    expect(first).toHaveAttribute("aria-valuenow", "347");
  });

  it("does not change pane children while resizing", () => {
    renderLayout();
    fireEvent.keyDown(
      screen.getByRole("separator", { name: "调整步骤列表与研究详情宽度" }),
      { key: "ArrowRight" },
    );
    expect(screen.getByLabelText("left-pane")).toHaveTextContent("left");
    expect(screen.getByLabelText("center-pane")).toHaveTextContent("center");
    expect(screen.getByLabelText("right-pane")).toHaveTextContent("right");
  });
});
