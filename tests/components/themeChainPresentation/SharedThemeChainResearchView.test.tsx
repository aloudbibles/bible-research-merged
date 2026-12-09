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

  it("keeps a self-transition visible in both its incoming and outgoing directions", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const navigation = base.navigationItems[0]!;
    const transition = {
      ...navigation.incomingTransitions[0]!,
      fromLabel: "Current",
      toLabel: "Current",
    };
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: [{
        ...navigation,
        incomingTransitions: [transition],
        outgoingTransitions: [transition],
      }],
    });

    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId={navigation.id}
        selectedStepId="step:fixture"
      />,
    );

    const incoming = screen.getByRole("region", { name: "Incoming transitions" });
    const outgoing = screen.getByRole("region", { name: "Outgoing transitions" });
    expect(within(incoming).getByText("Current → Current: Incoming transition")).toBeVisible();
    expect(within(outgoing).getByText("Current → Current: Incoming transition")).toBeVisible();
  });

  it("passes cross-navigation branch targets through without resolving them locally", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const first = base.navigationItems[0]!;
    const second = {
      ...first,
      id: "navigation:second",
      order: 2,
      title: "Second navigation",
      incomingTransitions: [],
      outgoingTransitions: [],
      branches: [],
      steps: first.steps.map((step) => ({
        ...step,
        id: "step:second",
        branches: [],
      })),
    };
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: [
        {
          ...first,
          branches: first.branches.map((branch, index) => index === 0
            ? {
                ...branch,
                targetNavigationItemId: second.id,
                targetStepId: second.steps[0]!.id,
              }
            : branch),
        },
        second,
      ],
    });
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();

    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId={first.id}
        selectedStepId="step:fixture"
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />,
    );

    const branches = screen.getByRole("region", { name: "Branches" });
    fireEvent.click(within(branches).getByRole("button", { name: "Open navigation item navigation:second" }));
    fireEvent.click(within(branches).getByRole("button", { name: "Open step step:second" }));
    expect(onSelectNavigationItem).toHaveBeenCalledExactlyOnceWith("navigation:second");
    expect(onSelectStep).toHaveBeenCalledExactlyOnceWith("step:second");
  });

  it("passes branch targets outside the model through to their consumers", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const first = base.navigationItems[0]!;
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: [{
        ...first,
        branches: first.branches.map((branch, index) => index === 0
          ? {
              ...branch,
              targetNavigationItemId: "navigation:not-in-model",
              targetStepId: "step:not-in-model",
            }
          : branch),
      }],
    });
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();

    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId={first.id}
        selectedStepId="step:fixture"
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />,
    );

    const branches = screen.getByRole("region", { name: "Branches" });
    fireEvent.click(within(branches).getByRole("button", { name: "Open navigation item navigation:not-in-model" }));
    fireEvent.click(within(branches).getByRole("button", { name: "Open step step:not-in-model" }));
    expect(onSelectNavigationItem).toHaveBeenCalledExactlyOnceWith("navigation:not-in-model");
    expect(onSelectStep).toHaveBeenCalledExactlyOnceWith("step:not-in-model");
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

