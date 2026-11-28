/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { StructureStepResearchCard } from "../../src/App.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../src/platform/browser/createBrowserRuthL2L3Pilot.js";
import type { StructureStepResearchResult } from "../../src/application/reviewedThemeChain/resolveStructureStepResearch.js";
import type { PassageFingerprintStep } from "../../src/application/fingerprint/getFingerprintsForPassage.js";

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
  render(<StructureStepResearchCard side="left" paneElement={pane} anchorElement={anchor}
    stepKey="step-1" stepOrder={1} result={result} fingerprintStep={fingerprintStep}
    chapterTheme="The theme" onClose={onClose} {...extra} />);
  return { onClose, pane, anchor };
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

  it("shows unavailable messages without empty field titles", () => {
    setup({
      kind: "UNAVAILABLE",
      reason: "THEME_CHAIN_READER_FAILURE",
      message: "Theme Chain read failed.",
    });
    expect(screen.getByRole("alert")).toHaveTextContent("Theme Chain read failed.");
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
