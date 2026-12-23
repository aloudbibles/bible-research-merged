/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createHistoryTimeline } from "../../src/core/comparison-history/index.js";
import { ComparisonHistoryControls } from "../../src/components/ComparisonHistoryControls.js";
import { InterfaceLanguageProvider } from "../../src/i18n/InterfaceLanguageProvider.js";

function timelineWithTwoEntries() {
  const first = createHistoryTimeline().push({
    id: "initial",
    left: {
      workCode: "ONE",
      absoluteChapterNumber: 998,
      requestedVerseRange: null,
    },
    right: {
      workCode: "ONE",
      absoluteChapterNumber: 998,
      requestedVerseRange: null,
    },
    baseSide: "left",
    candidate: { status: "none" },
    cause: { type: "initial" },
    createdAt: "first",
  });
  if (!first.valid) throw new Error(first.error);
  const second = first.timeline.push({
    id: "next",
    left: {
      workCode: "ONE",
      absoluteChapterNumber: 1000,
      requestedVerseRange: null,
    },
    right: {
      workCode: "ONE",
      absoluteChapterNumber: 998,
      requestedVerseRange: null,
    },
    baseSide: "left",
    candidate: { status: "none" },
    cause: {
      type: "navigation",
      side: "left",
      source: "absolute-chapter",
    },
    createdAt: "second",
  });
  if (!second.valid) throw new Error(second.error);
  return second.timeline;
}

describe("ComparisonHistoryControls", () => {
  it("exposes accessible Back/Forward state and keyboard-operable current entries", () => {
    const timeline = timelineWithTwoEntries();
    const onBack = vi.fn();
    const onForward = vi.fn();
    const onSelect = vi.fn();
    window.localStorage.setItem("brm.interface-language", "en");
    render(
      <InterfaceLanguageProvider>
        <ComparisonHistoryControls
          timeline={timeline}
          labels={["Initial comparison", "John 3 comparison"]}
          replaying={false}
          disabled={false}
          onBack={onBack}
          onForward={onForward}
          onSelect={onSelect}
        />
      </InterfaceLanguageProvider>,
    );

    const back = screen.getByRole("button", {
      name: "Back in comparison history",
    });
    const forward = screen.getByRole("button", {
      name: "Forward in comparison history",
    });
    expect(back).toBeEnabled();
    expect(forward).toBeDisabled();
    fireEvent.click(back);
    expect(onBack).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: "History" }));
    const list = screen.getByRole("group", {
      name: "Comparison history entries",
    });
    const current = within(list).getByRole("button", {
      name: "History entry 2: John 3 comparison, current",
    });
    expect(current.tagName).toBe("BUTTON");
    current.focus();
    expect(document.activeElement).toBe(current);
    expect(current).toHaveAttribute("aria-current", "true");
    fireEvent.click(
      within(list).getByRole("button", {
        name: "History entry 1: Initial comparison",
      }),
    );
    expect(onSelect).toHaveBeenCalledWith(0);
    expect(
      screen.queryByRole("group", { name: "Comparison history entries" }),
    ).toBeNull();
  });
});
