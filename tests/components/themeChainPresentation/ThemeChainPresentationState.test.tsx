// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/index.js";

afterEach(cleanup);

describe("ThemeChainPresentationState", () => {
  it.each([
    ["loading", "Loading source data…", "status"],
    ["empty", "No Theme Chain is available.", "status"],
    ["unavailable", "Theme Chain reading is unavailable.", "status"],
    ["error", "Theme Chain could not be loaded.", "alert"],
  ] as const)("renders %s inside the shared workspace skeleton", (kind, message, role) => {
    const state = kind === "loading"
      ? { kind, message }
      : { kind, message };
    const onRetry = vi.fn();
    render(
      <SharedThemeChainResearchView
        state={state}
        selectedNavigationItemId={null}
        selectedStepId={null}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("heading", { name: "Theme Chain research workspace" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Theme Chain steps" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Selected Theme Chain detail" })).toBeVisible();
    expect(screen.getByRole(role)).toHaveTextContent(message);
    expect(screen.queryByText(/C:\\|[A-Z]:\\/)).not.toBeInTheDocument();
    if (kind !== "error") {
      expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    }
  });

  it("does not render a Retry action when none is provided", () => {
    render(
      <SharedThemeChainResearchView
        state={{ kind: "error", message: "Theme Chain could not be loaded." }}
        selectedNavigationItemId={null}
        selectedStepId={null}
      />,
    );

    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });
});

