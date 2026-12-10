// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { validateThemeChainPresentation } from "../../../src/application/themeChainPresentation/index.js";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/index.js";
import {
  createThemeChainPresentationFixture,
} from "../../fixtures/themeChainPresentation/presentationFixtures.js";

afterEach(cleanup);

function renderReady(
  kind: "native-unbound" | "native-bound" | "reviewed" | "chapter-pair" = "reviewed",
  onSelectNavigationItem?: (id: string) => void,
  onSelectStep?: (id: string) => void,
) {
  const model = createThemeChainPresentationFixture(kind);
  render(
    <SharedThemeChainResearchView
      state={{ kind: "ready", model }}
      selectedNavigationItemId="navigation:fixture"
      selectedStepId="step:fixture"
      onSelectNavigationItem={onSelectNavigationItem}
      onSelectStep={onSelectStep}
    />,
  );
  return model;
}

describe("SharedThemeChainResearchView", () => {
  it.each([
    ["native-unbound", "Native Formula"],
    ["native-bound", "Native Formula"],
    ["reviewed", "Reviewed Theme Chain"],
    ["chapter-pair", "Reviewed Theme Chain"],
  ] as const)("renders %s through the same Presentation-only workspace", (kind, sourceLabel) => {
    const model = renderReady(kind);
    expect(screen.getByRole("heading", { name: `${kind} summary` })).toBeVisible();
    expect(screen.getByText(sourceLabel)).toBeVisible();
    expect(screen.getByRole("region", { name: "Theme Chain steps" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Selected Theme Chain detail" })).toBeVisible();
    expect(model.navigationItems[0]!.steps[0]!.id).toBe("step:fixture");
  });

  it("keeps Reviewed provenance distinct when entered through Native metadata", () => {
    const model = renderReady("native-bound");
    expect(screen.getByText("Native Formula entry")).toBeVisible();
    expect(model.summary.provenance.authority).toBe("REVIEWED");
    expect(model.summary.metadata.find((item) => item.label === "Native Formula entry")?.provenance.authority)
      .toBe("NATIVE");
    expect(screen.queryByText("Native Reviewed Theme Chain")).not.toBeInTheDocument();
  });

  it("renders typed assessment labels and values once without treating ordinary badges as assessments", () => {
    const model = renderReady("reviewed");
    const step = model.navigationItems[0]!.steps[0]!;

    expect(step.assessment?.evidenceStrength?.value).toBe("STRONG");
    expect(step.assessment?.supportAssessment?.value).toBe("SUPPORTED");
    expect(step.badges.map((badge) => badge.label)).toEqual(["Step badge"]);
    expect(screen.getAllByText("Step badge")).toHaveLength(2);
    expect(screen.getAllByText("Evidence Strength")).toHaveLength(1);
    expect(screen.getAllByText("Support Assessment")).toHaveLength(1);
    expect(screen.getAllByText("STRONG")).toHaveLength(1);
    expect(screen.getAllByText("SUPPORTED")).toHaveLength(1);

    cleanup();
    renderReady("native-unbound");
    expect(screen.queryByText("Evidence Strength")).not.toBeInTheDocument();
    expect(screen.queryByText("Support Assessment")).not.toBeInTheDocument();
    expect(screen.getAllByText("Step badge")).toHaveLength(2);
  });

  it("passes the Error retry action through once without changing the supplied state", () => {
    const state = Object.freeze({
      kind: "error" as const,
      message: "Theme Chain could not be loaded.",
    });
    const onRetry = vi.fn();
    render(
      <SharedThemeChainResearchView
        state={state}
        selectedNavigationItemId={null}
        selectedStepId={null}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(state.message);
    const retryButton = screen.getByRole("button", { name: "Retry" });
    expect(retryButton).toHaveAttribute("type", "button");
    fireEvent.click(retryButton);

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(state).toEqual({
      kind: "error",
      message: "Theme Chain could not be loaded.",
    });
  });

  it("shows each Badge and Metadata field's own provenance", () => {
    renderReady("native-bound");
    const summaryHeading = screen.getByRole("heading", { name: "native-bound summary" });
    const summary = summaryHeading.closest("header");
    if (!summary) throw new Error("Theme Chain summary header is missing.");

    const badgeProvenance = within(summary)
      .getByText("Badge provenance: Reviewed authority")
      .closest("details");
    if (!badgeProvenance) throw new Error("Badge provenance disclosure is missing.");
    fireEvent.click(within(badgeProvenance).getByText("Badge provenance: Reviewed authority"));
    expect(within(badgeProvenance).getByText("REVIEWED")).toBeVisible();

    const metadataProvenance = within(summary)
      .getByText("Metadata provenance: Native Formula entry")
      .closest("details");
    if (!metadataProvenance) throw new Error("Metadata provenance disclosure is missing.");
    fireEvent.click(within(metadataProvenance).getByText("Metadata provenance: Native Formula entry"));
    expect(within(metadataProvenance).getByText("NATIVE")).toBeVisible();
  });

  it("omits null Revision and Dataset values from a Native Badge provenance disclosure", () => {
    const base = createThemeChainPresentationFixture("chapter-pair");
    const nativeProvenance = base.disclosures.find(
      (disclosure) => disclosure.title === "Native Chapter Pair entry context",
    )?.provenance;
    if (!nativeProvenance) throw new Error("Native Chapter Pair provenance is missing.");

    const model = validateThemeChainPresentation({
      ...base,
      summary: {
        ...base.summary,
        badges: base.summary.badges.map((badge, index) => index === 0
          ? { ...badge, label: "Native badge", provenance: nativeProvenance }
          : badge),
      },
    });
    expect(nativeProvenance).toEqual({
      authority: "NATIVE",
      sourceId: "pair:fixture",
      revisionId: null,
      datasetId: null,
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );

    const disclosure = screen.getByText("Badge provenance: Native badge").closest("details");
    if (!disclosure) throw new Error("Native Badge provenance disclosure is missing.");
    fireEvent.click(within(disclosure).getByText("Badge provenance: Native badge"));
    expect(within(disclosure).getByText("NATIVE")).toBeVisible();
    expect(within(disclosure).getByText("pair:fixture")).toBeVisible();
    expect(within(disclosure).queryByText("Revision ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText("Dataset ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText(/^(null|undefined)$/i)).not.toBeInTheDocument();
  });

  it("omits null Revision and Dataset values from a Native Metadata provenance disclosure", () => {
    const base = createThemeChainPresentationFixture("chapter-pair");
    const nativeProvenance = base.disclosures.find(
      (disclosure) => disclosure.title === "Native Chapter Pair entry context",
    )?.provenance;
    if (!nativeProvenance) throw new Error("Native Chapter Pair provenance is missing.");

    const model = validateThemeChainPresentation({
      ...base,
      summary: {
        ...base.summary,
        metadata: base.summary.metadata.map((item, index) => index === 0
          ? {
              ...item,
              label: "Native metadata",
              value: "Native metadata value",
              provenance: nativeProvenance,
            }
          : item),
      },
    });
    expect(nativeProvenance).toEqual({
      authority: "NATIVE",
      sourceId: "pair:fixture",
      revisionId: null,
      datasetId: null,
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );

    const disclosure = screen.getByText("Metadata provenance: Native metadata").closest("details");
    if (!disclosure) throw new Error("Native Metadata provenance disclosure is missing.");
    fireEvent.click(within(disclosure).getByText("Metadata provenance: Native metadata"));
    expect(within(disclosure).getByText("NATIVE")).toBeVisible();
    expect(within(disclosure).getByText("pair:fixture")).toBeVisible();
    expect(within(disclosure).queryByText("Revision ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText("Dataset ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText(/^(null|undefined)$/i)).not.toBeInTheDocument();
  });

  it("uses stable navigation and Step IDs for selection callbacks", () => {
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();
    renderReady("reviewed", onSelectNavigationItem, onSelectStep);

    const navigationButton = screen.getByRole("button", { name: /Navigation title/ });
    expect(navigationButton).toHaveAttribute("data-navigation-item-id", "navigation:fixture");
    expect(navigationButton).toHaveAttribute("aria-current", "true");
    fireEvent.click(navigationButton);
    expect(onSelectNavigationItem).toHaveBeenCalledExactlyOnceWith("navigation:fixture");

    const stepButton = screen.getByRole("button", { name: /Step 1\. Step title/ });
    expect(stepButton).toHaveAttribute("data-step-id", "step:fixture");
    expect(stepButton).toHaveAttribute("aria-current", "true");
    fireEvent.click(stepButton);
    expect(onSelectStep).toHaveBeenCalledExactlyOnceWith("step:fixture");
  });

  it("renders non-interactive selection content when no callbacks are supplied", () => {
    renderReady();
    expect(screen.queryByRole("button", { name: /Navigation title/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Step 1\. Step title/ })).not.toBeInTheDocument();
    expect(screen.getByText(/Navigation title/).closest("[aria-current]")).toHaveAttribute("aria-current", "true");
  });

  it("renders structured comparison, member projection, transition, and detail content", () => {
    renderReady();
    const detailHeading = screen.getByRole("heading", { name: "Step 1. Step title" });
    const detail = detailHeading.closest("article");
    if (!detail) throw new Error("Selected Step detail article is missing.");
    expect(screen.getByRole("region", { name: "Structured comparison details" })).toBeVisible();
    expect(screen.getAllByText("Left subject")).toHaveLength(2);
    expect(screen.getAllByText("Right state change")).toHaveLength(2);
    expect(screen.getByText("Structured conclusion")).toBeVisible();
    expect(screen.getByRole("region", { name: "Member projections" })).toBeVisible();
    expect(screen.getByText("Left member content.")).toBeVisible();
    expect(screen.getByText("Right member content.")).toBeVisible();
    expect(screen.getByRole("region", { name: "Transitions" })).toBeVisible();
    expect(screen.getByText("Navigation authored detail.")).toBeVisible();
    expect(within(detail).queryByText("Comparison note")).toBeVisible();
  });

  it("renders a self-transition twice with direction-qualified React keys", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const incomingTransition = {
      ...base.navigationItems[0]!.incomingTransitions[0]!,
      id: "transition:self",
      label: "Incoming transition instance",
      explanation: "Incoming explanation",
    };
    const outgoingTransition = {
      ...incomingTransition,
      label: "Outgoing transition instance",
      explanation: "Outgoing explanation",
    };
    expect(incomingTransition.id).toBe(outgoingTransition.id);
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: base.navigationItems.map((item, index) => index === 0
        ? {
            ...item,
            incomingTransitions: [incomingTransition],
            outgoingTransitions: [outgoingTransition],
          }
        : item),
    });
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const { rerender } = render(
        <SharedThemeChainResearchView
          state={{ kind: "ready", model }}
          selectedNavigationItemId="navigation:fixture"
          selectedStepId="step:fixture"
        />,
      );

      const transitions = screen.getByRole("region", { name: "Transitions" });
      const items = within(transitions).getAllByRole("listitem");
      expect(items).toHaveLength(2);
      expect(items[0]).toHaveTextContent("Incoming transition instance");
      expect(items[1]).toHaveTextContent("Outgoing transition instance");
      expect(within(transitions).getByText(/Incoming transition instance/)).toBeVisible();
      expect(within(transitions).getByText(/Outgoing transition instance/)).toBeVisible();

      rerender(
        <SharedThemeChainResearchView
          state={{ kind: "ready", model }}
          selectedNavigationItemId="navigation:fixture"
          selectedStepId="step:fixture"
        />,
      );

      const rerenderedTransitions = screen.getByRole("region", { name: "Transitions" });
      const rerenderedItems = within(rerenderedTransitions).getAllByRole("listitem");
      expect(rerenderedItems).toHaveLength(2);
      expect(rerenderedItems[0]).toHaveTextContent("Incoming transition instance");
      expect(rerenderedItems[1]).toHaveTextContent("Outgoing transition instance");

      const duplicateKeyCalls = consoleError.mock.calls.filter((call) => {
        const message = call.map((value) => String(value)).join(" ");
        return message.includes("same key") || message.includes("Encountered two children");
      });
      expect(duplicateKeyCalls).toEqual([]);
    } finally {
      consoleError.mockRestore();
    }
  });

  it("preserves all Branch kinds and treats counterevidence as a warning, not an error", () => {
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();
    renderReady("native-unbound", onSelectNavigationItem, onSelectStep);
    const branches = screen.getByRole("region", { name: "Branches" });

    for (const kind of ["branch", "bridge", "counterevidence", "foreshadowing", "mirror"]) {
      expect(within(branches).getByText(new RegExp(`${kind} relationship$`))).toBeVisible();
    }
    expect(within(branches).getByText("Counterevidence")).toBeVisible();
    expect(within(branches).queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(within(branches).getByRole("button", { name: "Open navigation item navigation:fixture" }));
    fireEvent.click(within(branches).getByRole("button", { name: "Open step step:fixture" }));
    expect(onSelectNavigationItem).toHaveBeenCalledWith("navigation:fixture");
    expect(onSelectStep).toHaveBeenCalledWith("step:fixture");
    expect(within(branches).getAllByText(/relationship$/).length).toBe(5);
  });

  it("keeps Dataset Notes and provenance disclosures initially closed", () => {
    renderReady();
    for (const disclosure of screen.getAllByText(/Dataset Notes|Detailed Provenance|来源与Provenance/)) {
      expect(disclosure.closest("details")).not.toHaveAttribute("open");
    }
  });
});

