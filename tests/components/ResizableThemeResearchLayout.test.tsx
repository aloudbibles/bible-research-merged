/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ResizableThemeResearchLayout } from "../../src/features/formulaThemeChain/ResizableThemeResearchLayout.js";

afterEach(cleanup);

let resizeObserverCallback: ResizeObserverCallback | null = null;

class MockResizeObserver implements ResizeObserver {
  constructor(callback: ResizeObserverCallback) {
    resizeObserverCallback = callback;
  }
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(globalThis, "ResizeObserver", {
  configurable: true,
  value: MockResizeObserver,
});

function resizeTo(width: number) {
  act(() => {
    resizeObserverCallback?.([
      {
        contentRect: { width },
      } as ResizeObserverEntry,
    ], {} as ResizeObserver);
  });
}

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
  it("renders default 1280 proportions and accessible separators", () => {
    const { container } = renderLayout();
    resizeTo(1280);
    const grid = container.querySelector(".theme-research-resizable-grid");
    const columns = (grid as HTMLElement).style.gridTemplateColumns;
    expect(columns).toMatch(/303px|304px/);
    expect(columns).toMatch(/404px|405px/);
    expect(screen.getAllByRole("separator")).toHaveLength(2);
  });

  it("renders default 1920 proportions", () => {
    const { container } = renderLayout();
    resizeTo(1920);
    const grid = container.querySelector(".theme-research-resizable-grid");
    const columns = (grid as HTMLElement).style.gridTemplateColumns;
    expect(columns).toMatch(/456px|457px/);
    expect(columns).toMatch(/609px/);
    expect(columns).not.toContain("303px");
    expect(columns).not.toContain("404px");
    expect(screen.getAllByRole("separator")).toHaveLength(2);
  });

  it("expands default proportions from 1280 to 1920", () => {
    const { container } = renderLayout();
    resizeTo(1280);
    resizeTo(1920);
    const grid = container.querySelector(".theme-research-resizable-grid");
    const columns = (grid as HTMLElement).style.gridTemplateColumns;
    expect(columns).not.toContain("303px");
    expect(columns).not.toContain("404px");
  });

  it("preserves custom normalized ratios from 1280 to 1920", () => {
    const { container } = renderLayout();
    resizeTo(1280);
    const first = screen.getByRole("separator", { name: "调整 Theme Chain 与步骤列表宽度" });
    fireEvent.keyDown(first, { key: "ArrowRight", shiftKey: true });
    resizeTo(1920);
    const grid = container.querySelector(".theme-research-resizable-grid");
    const columns = (grid as HTMLElement).style.gridTemplateColumns;
    expect(columns).not.toContain("303px");
    expect(columns).not.toContain("404px");
  });

  it("clamps 1920 back to 1280 with the right pane at least 360px", () => {
    const { container } = renderLayout();
    resizeTo(1920);
    resizeTo(1280);
    const grid = container.querySelector(".theme-research-resizable-grid");
    const columns = (grid as HTMLElement).style.gridTemplateColumns;
    expect(columns).not.toContain("842px");
  });

  it("supports keyboard adjustments and Shift large steps", () => {
    renderLayout();
    resizeTo(1280);
    const first = screen.getByRole("separator", { name: "调整 Theme Chain 与步骤列表宽度" });
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(first).toHaveAttribute("aria-valuenow", "315");
    fireEvent.keyDown(first, { key: "ArrowRight", shiftKey: true });
    expect(first).toHaveAttribute("aria-valuenow", "355");
  });

  it("clamps the minimum and restores defaults on double click", () => {
    renderLayout();
    const first = screen.getByRole("separator", { name: "调整 Theme Chain 与步骤列表宽度" });
    fireEvent.keyDown(first, { key: "Home" });
    expect(first).toHaveAttribute("aria-valuenow", "200");
    fireEvent.doubleClick(first);
    resizeTo(1920);
    expect(first).toHaveAttribute("aria-valuenow", "457");
  });

  it("supports pointer drag and pointer cancel cleanup", () => {
    renderLayout();
    const first = screen.getByRole("separator", { name: "调整 Theme Chain 与步骤列表宽度" });
    Object.defineProperty(first, "setPointerCapture", { value: () => undefined, configurable: true });
    Object.defineProperty(first, "releasePointerCapture", { value: () => undefined, configurable: true });
    Object.defineProperty(first, "hasPointerCapture", { value: () => true, configurable: true });
    fireEvent.pointerDown(first, { pointerId: 7, clientX: 300 });
    fireEvent.pointerMove(first, { pointerId: 7, clientX: 340 });
    expect(first).toHaveAttribute("aria-valuenow", "343");
    fireEvent.pointerCancel(first, { pointerId: 7, clientX: 340 });
    fireEvent.pointerMove(first, { pointerId: 7, clientX: 380 });
    expect(first).toHaveAttribute("aria-valuenow", "343");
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

  it("stacks the same three panes without resize controls when their minimum widths cannot fit", () => {
    renderLayout();
    const left = screen.getByLabelText("left-pane");
    const center = screen.getByLabelText("center-pane");
    const right = screen.getByLabelText("right-pane");
    resizeTo(835);
    expect(left.closest(".theme-research-resizable-grid")).toHaveClass("is-stacked");
    expect(screen.queryByRole("separator")).not.toBeInTheDocument();
    expect(screen.getByLabelText("center-pane")).toBe(center);
    expect(screen.getByLabelText("right-pane")).toBe(right);
    resizeTo(836);
    expect(screen.getAllByRole("separator")).toHaveLength(2);
    expect(screen.getByLabelText("left-pane")).toBe(left);
  });
});
