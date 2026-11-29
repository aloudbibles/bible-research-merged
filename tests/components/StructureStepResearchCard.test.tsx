/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StructureStepResearchCard } from "../../src/App.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../src/platform/browser/createBrowserRuthL2L3Pilot.js";
import type { StructureStepResearchResult } from "../../src/application/reviewedThemeChain/resolveStructureStepResearch.js";
import type { PassageFingerprintStep } from "../../src/application/fingerprint/getFingerprintsForPassage.js";
import { createApprovedAnalysisPackageRegistry } from "../../src/application/l2l3/approvedAnalysisPackage.js";
import { resolveAnalysisUiState } from "../../src/application/l2l3/analysisUiState.js";
import { createBrowserJohnApprovedAnalysisPackage } from "../../src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.js";

afterEach(cleanup);

const revision = {
  revisionId: "revision-1",
  revisionNumber: 2,
  publicationStatus: "PUBLISHED" as const,
  sourceLockStatus: "FROZEN_FOR_DEVELOPMENT" as const,
  sourceFileName: "theme-chain.xlsx",
  sourceFileHash: "source-hash",
  sourceProvider: "reviewed",
  importerVersion: "1",
  contentHash: "content-hash",
  parentRevisionId: null,
  supersedesRevisionId: null,
};

function setup(
  result: StructureStepResearchResult,
  fingerprintStep: PassageFingerprintStep | null = null,
  extra: Partial<ComponentProps<typeof StructureStepResearchCard>> = {},
  anchorRect?: { top: number; left: number; bottom: number; right: number; width: number; height: number; x: number; y: number; toJSON(): unknown },
) {
  const pane = document.createElement("div");
  pane.setAttribute("data-testid", "pane");
  Object.defineProperty(pane, "getBoundingClientRect", {
    value: () => ({ top: 100, left: 20, bottom: 500, right: 420, width: 400, height: 400, x: 20, y: 100, toJSON() {} }),
  });
  document.body.appendChild(pane);
  const anchor = document.createElement("button");
  Object.defineProperty(anchor, "getBoundingClientRect", {
    value: () => anchorRect ?? ({ top: 180, left: 40, bottom: 210, right: 100, width: 60, height: 30, x: 40, y: 180, toJSON() {} }),
  });
  pane.appendChild(anchor);
  const onClose = vi.fn();
  const props: ComponentProps<typeof StructureStepResearchCard> = {
    side: "left",
    paneElement: pane,
    anchorElement: anchor,
    stepKey: "step-1",
    stepOrder: 1,
    result,
    fingerprintStep,
    chapterTheme: "The theme",
    onClose,
    ...extra,
  };
  const view = render(<StructureStepResearchCard
    side="left" paneElement={pane} anchorElement={anchor}
    stepKey="step-1" stepOrder={1} result={result} fingerprintStep={fingerprintStep}
    chapterTheme="The theme" onClose={onClose} {...extra} />);
  return {
    onClose,
    pane,
    anchor,
    rerenderAnalysisState(next: ComponentProps<typeof StructureStepResearchCard>["analysisState"]) {
      view.rerender(<StructureStepResearchCard {...props} analysisState={next} />);
    },
  };
}

describe("Structure Step research card", () => {
  it("shows match fields and keeps the card inside the pane", () => {
    const match: StructureStepResearchResult = {
      kind: "THEME_CHAIN_MATCH",
      step: {
        themeStepId: "theme-step-1",
        stepNo: 1,
        rowType: "STEP",
        focus: "Focused action",
        correspondence: "Corresponded role",
        strengthLabel: "Strong",
        interpretation: "Reviewed interpretation",
        memberAnchors: [],
        incomingTransitions: [],
        outgoingTransitions: [],
        matchBasis: "EXACT_VERSE_RANGE",
        revision,
      },
    };
    setup(match);
    expect(screen.getByRole("region", { name: "left Step 1 research details" })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "left Step 1 research details" }))
      .toHaveTextContent("当前章主题：The theme");
    expect(screen.getByRole("region", { name: "left Step 1 research details" }))
      .toHaveTextContent("焦点：Focused action");
    expect(screen.getByRole("region", { name: "left Step 1 research details" }))
      .toHaveTextContent("Correspondence：Corresponded role");
    expect(screen.getByRole("region", { name: "left Step 1 research details" }))
      .toHaveTextContent("强度：Strong");
    expect(screen.getByRole("region", { name: "left Step 1 research details" }))
      .toHaveTextContent("解释：Reviewed interpretation");
  });

  it("keeps a bottom Step card close and uses the pane width", () => {
    const match: StructureStepResearchResult = {
      kind: "THEME_CHAIN_MATCH",
      step: {
        themeStepId: "theme-step-4",
        stepNo: 4,
        rowType: "STEP",
        focus: "Bottom-step focus",
        memberAnchors: [],
        incomingTransitions: [],
        outgoingTransitions: [],
        matchBasis: "EXACT_VERSE_RANGE",
        revision,
      },
    };
    setup(match, null, { stepOrder: 4 }, {
      top: 450,
      left: 40,
      bottom: 480,
      right: 100,
      width: 60,
      height: 30,
      x: 40,
      y: 450,
      toJSON() {},
    });
    const card = screen.getByRole("region", { name: "left Step 4 research details" });
    expect(card).toHaveStyle({ width: "384px" });
    expect(Number.parseFloat(card.style.top)).toBeLessThan(140);
    expect(Number.parseFloat(card.style.top)).toBeGreaterThanOrEqual(8);
    expect(Number.parseFloat(card.style.maxHeight)).toBeGreaterThanOrEqual(120);
  });

  it("shows ambiguity without selecting a candidate", () => {
    setup({
      kind: "THEME_CHAIN_AMBIGUOUS",
      candidates: [
        { themeStepId: "a", stepNo: 1, matchBasis: "EXACT_VERSE_RANGE" },
        { themeStepId: "b", stepNo: 2, matchBasis: "EXACT_VERSE_RANGE" },
      ],
      reason: "MULTIPLE_EQUIVALENT_VERSE_RANGES",
      revision,
    });
    expect(screen.getByText("存在多个研究步骤候选；尚未自动选择。")).toBeInTheDocument();
    expect(screen.queryByText(/已选择本次显示候选/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Step 2" }));
    expect(screen.getByText(/已选择本次显示候选/)).toHaveTextContent("Step 2");
  });

  it("labels Fingerprint fallback and Escape closes with callback", () => {
    const fingerprintStep: PassageFingerprintStep = {
      stepId: "fp-step", stepLabel: "Fallback", stepOrder: 1, sourceRange: "John 1:1",
      sourceSummary: "Fingerprint source summary", actorObservation: "Actor",
      actionObservation: "Action", targetObservation: "Target",
      resultingStateObservation: "Result", relationOrderObservation: "Relation",
      uncertainty: null, resolutions: [],
    };
    const { onClose } = setup({
      kind: "FINGERPRINT_FALLBACK",
      reason: "NO_SAFE_THEME_CHAIN_STEP",
      revision,
    }, fingerprintStep);
    expect(screen.getByRole("status")).toHaveTextContent("来源：Fingerprint");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });

  it("renders approved-empty state text", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, { analysisState: { kind: "APPROVED_EMPTY" } });
    expect(screen.getByRole("status")).toHaveTextContent("No approved Theme Chain relationships for this Step.");
  });

  it("renders package-not-applicable state text", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, { analysisState: { kind: "PACKAGE_NOT_APPLICABLE" } });
    expect(screen.getByRole("status")).toHaveTextContent("No approved Theme Chain analysis is available for this location.");
  });

  it("renders neutral text when no registry or analysisState exists", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "Approved Theme Chain analysis could not be loaded.",
    });
    expect(screen.getByRole("status")).toHaveTextContent("No approved Theme Chain analysis is available for this location.");
    expect(screen.queryByText("Approved Theme Chain analysis could not be loaded.")).not.toBeInTheDocument();
  });

  it("renders loading state text", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, { analysisState: { kind: "PACKAGE_LOADING" } });
    expect(screen.getByRole("status")).toHaveTextContent("Loading approved Theme Chain analysis...");
  });

  it("renders failed state text", () => {
    const registry = createApprovedAnalysisPackageRegistry([], {
      getStatus: () => "FAILED",
      applicabilityScope: {
        native: [{ sourceWorkCode: "CUVS", osisBookCode: "Ruth" }],
        projected: [],
      },
    });
    const analysisState = resolveAnalysisUiState({
      address: {
        workCode: "CUVS",
        bookCode: "Ruth",
        chapter: 1,
        stepOrder: 1,
        startVerse: 1,
        endVerse: 5,
      },
      registry,
    });
    expect(analysisState.kind).toBe("PACKAGE_FAILED");
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, { analysisState });
    expect(screen.getByRole("alert")).toHaveTextContent("Approved Theme Chain analysis could not be loaded.");
  });

  it("updates an already-open loading card to failed", () => {
    const { rerenderAnalysisState } = setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, { analysisState: { kind: "PACKAGE_LOADING" } });
    expect(screen.getByRole("status")).toHaveTextContent("Loading approved Theme Chain analysis...");
    rerenderAnalysisState({ kind: "PACKAGE_FAILED" });
    expect(screen.queryByText("Loading approved Theme Chain analysis...")).not.toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("Approved Theme Chain analysis could not be loaded.");
  });

  it("updates an already-open loading card to ready package states", () => {
    const unavailable = {
      kind: "UNAVAILABLE" as const,
      reason: "THEME_CHAIN_READER_NO_DATA" as const,
      message: "raw fallback",
    };
    const first = setup(unavailable, null, { analysisState: { kind: "PACKAGE_LOADING" } });
    first.rerenderAnalysisState({ kind: "APPROVED_EMPTY", sourceWorkCode: "CUVS" });
    expect(screen.getByRole("status")).toHaveTextContent("No approved Theme Chain relationships for this Step.");
    first.rerenderAnalysisState({ kind: "READY_WITH_RELATIONSHIPS", sourceWorkCode: "CUVS" });
    expect(screen.queryByText("No approved Theme Chain relationships for this Step.")).not.toBeInTheDocument();
  });

  it("keeps a closed card closed across lifecycle transitions and switches no stale Step", () => {
    function CardHarness({ status, stepOrder }: {
      status: ComponentProps<typeof StructureStepResearchCard>["analysisState"];
      stepOrder: number;
    }) {
      const [open, setOpen] = useState(true);
      const pane = document.querySelector<HTMLElement>("[data-testid='pane']")!;
      const anchor = document.querySelector<HTMLElement>("[data-testid='anchor']")!;
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>Open Step</button>
          {open && (
            <StructureStepResearchCard
              side="left"
              paneElement={pane as HTMLDivElement}
              anchorElement={anchor}
              stepKey={`step-${stepOrder}`}
              stepOrder={stepOrder}
              result={{ kind: "UNAVAILABLE", reason: "THEME_CHAIN_READER_NO_DATA", message: "raw fallback" }}
              fingerprintStep={null}
              chapterTheme={null}
              analysisState={status}
              onClose={() => setOpen(false)}
            />
          )}
        </>
      );
    }
    const pane = document.createElement("div");
    pane.dataset.testid = "pane";
    document.body.appendChild(pane);
    const anchor = document.createElement("button");
    anchor.dataset.testid = "anchor";
    pane.appendChild(anchor);
    const view = {
      rerender: null as null | ((status: ComponentProps<typeof StructureStepResearchCard>["analysisState"], stepOrder: number) => void),
    };
    const renderHarness = (status: ComponentProps<typeof StructureStepResearchCard>["analysisState"], stepOrder: number) =>
      <CardHarness status={status} stepOrder={stepOrder} />;
    const rendered = render(renderHarness({ kind: "PACKAGE_LOADING" }, 1));
    view.rerender = (status, stepOrder) => rendered.rerender(renderHarness(status, stepOrder));
    fireEvent.click(screen.getByRole("button", { name: "Close Step 1 research card" }));
    expect(screen.queryByRole("region", { name: "left Step 1 research details" })).not.toBeInTheDocument();
    view.rerender?.({ kind: "PACKAGE_FAILED" }, 2);
    expect(screen.queryByRole("region", { name: "left Step 2 research details" })).not.toBeInTheDocument();
  });

  it("renders registered John relationship content through the generic approved registry", async () => {
    const john = createBrowserJohnApprovedAnalysisPackage();
    await john.capability.l2.readStep({
      workCode: "CUVS", bookCode: "John", chapter: 1, stepOrder: 2,
    });
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, {
      analysisState: { kind: "READY_WITH_RELATIONSHIPS", sourceWorkCode: "CUVS" },
      approvedAnalysisRegistry: john.registry,
      pilotAddress: {
        workCode: "CUVS",
        bookCode: "John",
        chapter: 1,
        stepOrder: 2,
        startVerse: 6,
        endVerse: 13,
      },
      stepOrder: 2,
    });
    expect((await screen.findAllByText(/赐权柄/u)).length).toBeGreaterThan(0);
  });

  it("renders missing-Step state text", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, { analysisState: { kind: "STEP_NOT_FOUND" } });
    expect(screen.getByRole("status")).toHaveTextContent("No approved Theme Chain Step matches this location.");
  });

  it("renders KJV projection-not-available state text", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_NO_DATA",
      message: "raw fallback",
    }, null, { analysisState: { kind: "PROJECTION_NOT_AVAILABLE" } });
    expect(screen.getByRole("status")).toHaveTextContent("No CUVS-sourced Theme Chain projection is available for this KJV Step.");
  });

  it("shows neutral fallback text instead of raw unavailable messages", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_FAILURE",
      message: "Theme Chain read failed.",
    });
    expect(screen.getByRole("status")).toHaveTextContent("No approved Theme Chain analysis is available for this location.");
    expect(screen.queryByText("Theme Chain read failed.")).not.toBeInTheDocument();
  });

  describe("Ruth L2/L3 pilot", () => {
    const fingerprintStep: PassageFingerprintStep = {
      stepId: "fp-step", stepLabel: "Fallback", stepOrder: 1, sourceRange: "Ruth 1:1-5",
      sourceSummary: "Fingerprint source summary", actorObservation: "Actor",
      actionObservation: "Action", targetObservation: "Target",
      resultingStateObservation: "Result", relationOrderObservation: "Relation",
      uncertainty: null, resolutions: [],
    };
    const fallback: StructureStepResearchResult = {
      kind: "FINGERPRINT_FALLBACK", reason: "NO_SAFE_THEME_CHAIN_STEP", revision,
    };
    const pilotAddress = {
      workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5,
    };
    const l2l3Pilot = createBrowserRuthL2L3PilotRuntime().capability;

    it("shows 观察/关系 for the pinned Step and suppresses the legacy fallback", async () => {
      setup(fallback, fingerprintStep, { l2l3Pilot, pilotAddress });
      expect(screen.getByTestId("step-l2l3-panel")).toBeInTheDocument();
      expect(await screen.findByText(/Ruth 1:1-5/)).toBeInTheDocument();
      expect(screen.queryByText("来源：Fingerprint")).not.toBeInTheDocument();
    });

    it("keeps legacy behavior for any other address", () => {
      setup(fallback, fingerprintStep, { l2l3Pilot, pilotAddress: { ...pilotAddress, stepOrder: 2 } });
      expect(screen.queryByTestId("step-l2l3-panel")).not.toBeInTheDocument();
      expect(screen.getByRole("status")).toHaveTextContent("来源：Fingerprint");
    });
  });
});
