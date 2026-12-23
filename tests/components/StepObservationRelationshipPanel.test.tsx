/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  L2_UNAVAILABLE_MESSAGE,
  L3_EMPTY_MESSAGE,
  L3_UNAVAILABLE_MESSAGE,
  StepObservationRelationshipPanel,
} from "../../src/components/StepObservationRelationshipPanel.js";
import type {
  L3StepRelationshipReadModel,
  PilotStepAddress,
  RuthL2L3PilotCapability,
} from "../../src/application/l2l3/ruthL2L3ReadModel.js";
import { createBrowserRuthL2L3PilotRuntime } from "../../src/platform/browser/createBrowserRuthL2L3Pilot.js";

afterEach(cleanup);
const address: PilotStepAddress = {
  workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, startVerse: 1, endVerse: 5,
};
const l2Model = {
  workCode: "CUVS", bookCode: "Ruth", chapter: 1, stepOrder: 1, stepLabel: "S01", sourceRange: "Ruth 1:1-5",
  startVerse: 1, endVerse: 5, recordId: "sha256:abc", summary: "饥荒", actor: "以利米勒", action: "往摩押",
  target: "摩押地", resultingState: "寄居", relationOrder: "SEQUENCE", hasReviewIssues: false,
};
function fake(l3: L3StepRelationshipReadModel | null, l2 = true): RuthL2L3PilotCapability {
  return {
    appliesTo: () => true,
    l2: { readStep: async () => (l2 ? l2Model : null) },
    l3: {
      readForL2Record: async (input) =>
        l3 ?? { supportingL2RecordId: input.l2RecordId, hasApprovedPackage: false, relationships: [], hotspots: [] },
    },
  };
}

describe("StepObservationRelationshipPanel", () => {
  it("shows the real approved Step 1 data: 观察 by default, then 关系", async () => {
    render(<StepObservationRelationshipPanel capability={createBrowserRuthL2L3PilotRuntime().capability} address={address} />);
    expect(screen.getByRole("tab", { name: "观察" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel", { name: "观察" })).toHaveClass("step-l2l3-tabpanel");
    expect(await screen.findByText(/Ruth 1:1-5/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "关系" }));
    expect(screen.getByRole("tab", { name: "关系" })).toHaveAttribute("aria-selected", "true");
    expect(await screen.findByText("拿俄米", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("技术详情")).toBeInTheDocument();
  });

  it("shows explicit unavailable messages and never a fabricated record", async () => {
    render(<StepObservationRelationshipPanel capability={fake(null, false)} address={address} />);
    expect(await screen.findByText(L2_UNAVAILABLE_MESSAGE)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "关系" }));
    expect(screen.getByText(L3_UNAVAILABLE_MESSAGE)).toBeInTheDocument();
  });

  it("distinguishes an approved package with no relationships from an unavailable one", async () => {
    render(<StepObservationRelationshipPanel
      capability={fake({ supportingL2RecordId: "sha256:abc", hasApprovedPackage: true, relationships: [], hotspots: [] })}
      address={address} />);
    await screen.findByText("饥荒");
    fireEvent.click(screen.getByRole("tab", { name: "关系" }));
    expect(await screen.findByText(L3_EMPTY_MESSAGE)).toBeInTheDocument();
  });

  it("shows native CUVS and projected KJV source attribution", async () => {
    const runtime = createBrowserRuthL2L3PilotRuntime();
    const { rerender } = render(<StepObservationRelationshipPanel
      capability={runtime.capability} address={address} stepAnalysis={runtime.stepAnalysis} />);
    expect(await screen.findByTestId("step-l2l3-source")).toHaveTextContent("当前经文：CUVS");
    expect(screen.getByTestId("step-l2l3-source")).toHaveTextContent("分析来源：CUVS");

    rerender(<StepObservationRelationshipPanel
      capability={runtime.capability}
      address={{ ...address, workCode: "KJV" }}
      stepAnalysis={runtime.stepAnalysis} />);
    expect(await screen.findByTestId("step-l2l3-source")).toHaveTextContent("当前经文：KJV");
    expect(screen.getByTestId("step-l2l3-source")).toHaveTextContent("分析来源：CUVS");
    expect(screen.getByTestId("step-l2l3-source")).toHaveTextContent("同规范章节目");
  });
});
