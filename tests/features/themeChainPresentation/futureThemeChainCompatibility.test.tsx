// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { normalizeFutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/index.js";
import { presentFutureThemeChain } from "../../../src/application/themeChainPresentation/index.js";
import type {
  FutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/SharedThemeChainResearchView.js";

afterEach(cleanup);

function syntheticInput(): FutureThemeChainInputV1 {
  const chapters = ["chapter:alpha", "chapter:beta"] as const;
  const steps = chapters.flatMap((chapterThemeId, chapterIndex) => [
    {
      themeStepId: `step:${chapterThemeId}:first`,
      chapterThemeId,
      stepNo: 1,
      focus: `Focus ${chapterIndex + 1}.1 — synthetic`,
      correspondence: `Correspondence ${chapterIndex + 1}.1 — synthetic`,
      displayOrder: 20,
    },
    {
      themeStepId: `step:${chapterThemeId}:second`,
      chapterThemeId,
      stepNo: 2,
      focus: `Focus ${chapterIndex + 1}.2 — synthetic`,
      correspondence: `Correspondence ${chapterIndex + 1}.2 — synthetic`,
      displayOrder: 10,
    },
  ]);
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: { id: "formula-translation-n-plus-644", expression: "n+644" },
    dataset: {
      datasetId: "dataset:synthetic-u34-view",
      datasetCode: "SYNTHETIC_U34_VIEW",
      title: "Synthetic U3.4 Dataset",
    },
    revision: {
      revisionId: "revision:synthetic-u34-view:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
    },
    members: [],
    chapters: chapters.map((chapterThemeId, index) => ({
      chapterThemeId,
      sequenceNo: index + 1,
      parentChapterThemeId: null,
      themeName: `Synthetic Chapter ${index + 1}`,
      themeShortLabel: `Synthetic ${index + 1}`,
      commonQuestion: `Question ${index + 1}`,
      compactQuestion: null,
      boundaryCounterevidence: null,
      researchStatus: "DRAFT",
      researchConfidence: "UNCLASSIFIED",
      displayOrder: index + 1,
    })),
    steps,
  };
}

function FuturePresentationHarness() {
  const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
  const model = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
  const [selectedNavigationItemId, setSelectedNavigationItemId] = useState(
    model.navigationItems[0]?.id ?? null,
  );
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);

  return (
    <SharedThemeChainResearchView
      state={{ kind: "ready", model }}
      selectedNavigationItemId={selectedNavigationItemId}
      selectedStepId={selectedStepId}
      onSelectNavigationItem={(id) => {
        setSelectedNavigationItemId(id);
        setSelectedStepId(null);
      }}
      onSelectStep={setSelectedStepId}
    />
  );
}

describe("Future Chapter/Step compatibility with SharedThemeChainResearchView", () => {
  it("CASE-P18 renders Future chapters and Steps through the existing shared view", () => {
    render(<FuturePresentationHarness />);

    expect(screen.getByText("Future Theme Chain")).toBeVisible();
    const navigation = screen.getByRole("list", { name: "Theme Chain navigation" });
    expect(within(navigation).getAllByRole("button").map((button) => button.textContent))
      .toEqual(["1. Synthetic Chapter 1Synthetic 1", "2. Synthetic Chapter 2Synthetic 2"]);

    const stepsRegion = screen.getByRole("region", { name: "Theme Chain steps" });
    expect(within(stepsRegion).getByRole("button", {
      name: "Step 2. Focus 1.2 — synthetic",
    })).toBeVisible();
    expect(within(stepsRegion).getByRole("button", {
      name: "Step 1. Focus 1.1 — synthetic",
    })).toBeVisible();
    expect(screen.getByRole("region", { name: "Selected Theme Chain detail" })).toBeVisible();
  });

  it("CASE-P19 selects another Chapter and displays its owned Steps", () => {
    render(<FuturePresentationHarness />);

    fireEvent.click(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }));
    expect(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }))
      .toHaveAttribute("aria-current", "true");

    const stepsRegion = screen.getByRole("region", { name: "Theme Chain steps" });
    const stepButtons = within(stepsRegion).getAllByRole("button")
      .filter((button) => button.hasAttribute("data-step-id"));
    expect(stepButtons.map((button) => button.textContent)).toEqual([
      "Step 2. Focus 2.2 — synthetic",
      "Step 1. Focus 2.1 — synthetic",
    ]);

    fireEvent.click(stepButtons[0]!);
    expect(stepButtons[0]).toHaveAttribute("aria-current", "true");
    expect(within(screen.getByRole("region", { name: "Selected Theme Chain detail" }))
      .getByText("Correspondence 2.2 — synthetic")).toBeVisible();
  });
});
