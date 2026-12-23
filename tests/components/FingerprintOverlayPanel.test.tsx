/** @vitest-environment jsdom */
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import {
  FingerprintOverlayModeControls,
  FingerprintOverlayPanel,
} from "../../src/components/FingerprintOverlayPanel.js";
import { loadAbFingerprintOverlayPreview } from "../../src/dev/abFingerprintOverlayPreview.js";

afterEach(cleanup);
const preview = loadAbFingerprintOverlayPreview(true, "?fingerprintOverlay=ab")!;

describe("compact structure preview controls and details", () => {
  it("exposes native radio modes with accessible names and preserves immutable input", () => {
    const before = JSON.stringify(preview);
    const onModeChange = vi.fn();
    const controls = (mode: "OFF" | "SUBTLE" | "FOCUS") => (
      <FingerprintOverlayModeControls side="left" mode={mode} onModeChange={onModeChange} />
    );
    const { rerender } = render(controls("SUBTLE"));
    expect(screen.getByRole("group", { name: "结构" })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "left overlay SUBTLE" })).toBeChecked();
    for (const mode of ["OFF", "FOCUS", "SUBTLE"] as const) {
      const radio = screen.getByRole("radio", { name: `left overlay ${mode}` });
      radio.focus();
      expect(radio).toHaveFocus();
      fireEvent.click(radio);
      rerender(controls(mode));
    }
    expect(onModeChange.mock.calls).toEqual([["OFF"], ["FOCUS"], ["SUBTLE"]]);
    expect(JSON.stringify(preview)).toBe(before);
  });
  it.each(["SUBTLE", "FOCUS"] as const)("shows original selected Step details in %s without authority claims", (mode) => {
    const passage = preview.passages[1];
    render(<FingerprintOverlayPanel side="right" passage={passage} mode={mode}
      selectedStepId={passage.steps[2].stepId} provenance={preview.provenance} onModeChange={vi.fn()} />);
    const details = screen.getByRole("status");
    expect(details).toHaveTextContent(passage.steps[2].sourceSummary);
    expect(details).toHaveTextContent("B3 · 1 Samuel 24:8–15");
    expect(details).not.toHaveTextContent(preview.provenance);
    const help = screen.getByText("结构说明");
    expect(help.closest("details")).not.toHaveAttribute("open");
    expect(screen.getByText(preview.provenance)).not.toBeVisible();
    fireEvent.click(help);
    expect(screen.getByText(preview.provenance)).toBeVisible();
    expect(details.textContent).not.toMatch(/ACCEPTED|VERIFIED|CORRECT|confidence|consensus|score/i);
  });
  it("OFF hides all active details and provenance without changing the selection input", () => {
    render(
      <>
        <FingerprintOverlayModeControls side="left" mode="OFF" onModeChange={vi.fn()} />
        <FingerprintOverlayPanel side="left" passage={preview.passages[0]} mode="OFF"
          selectedStepId={preview.passages[0].steps[0].stepId} provenance={preview.provenance} />
      </>,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "left Fingerprint preview" })).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "left overlay OFF" })).toBeChecked();
  });
  it("explains unsupported chapter context instead of showing stale details", () => {
    render(<FingerprintOverlayPanel side="right" passage={undefined} mode="SUBTLE"
      selectedStepId={preview.passages[0].steps[0].stepId} provenance={preview.provenance} />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    const previewHelp = screen.getByText("结构说明");
    expect(previewHelp.closest("details")).not.toHaveAttribute("open");
    expect(screen.getByText("Preview is available for CUVS Luke 15 and 1 Samuel 24.")).not.toBeVisible();
    expect(screen.getByText(preview.provenance)).not.toBeVisible();
    fireEvent.click(previewHelp);
    expect(screen.getByText("Preview is available for CUVS Luke 15 and 1 Samuel 24.")).toBeVisible();
    expect(screen.getByText(preview.provenance)).toBeVisible();
    expect(screen.getByText(/independent visual fixtures, not a parallel pair/)).toBeVisible();
  });
});
