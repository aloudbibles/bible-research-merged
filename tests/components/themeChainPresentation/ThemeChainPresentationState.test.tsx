// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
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
    render(
      <SharedThemeChainResearchView
        state={state}
        selectedNavigationItemId={null}
        selectedStepId={null}
      />,
    );

    expect(screen.getByRole("heading", { name: "Theme Chain research workspace" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Theme Chain steps" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Selected Theme Chain detail" })).toBeVisible();
    expect(screen.getByRole(role)).toHaveTextContent(message);
    expect(screen.queryByText(/C:\\|[A-Z]:\\/)).not.toBeInTheDocument();
  });

  it("redacts absolute local paths from error messages while retaining the reason", () => {
    render(
      <SharedThemeChainResearchView
        state={{
          kind: "error",
          message: "Failed to read C:\\private\\bible.sqlite and /private/data/index.sqlite: permission denied.",
        }}
        selectedNavigationItemId={null}
        selectedStepId={null}
      />,
    );

    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Failed to read [local path] and [local path]");
    expect(alert).toHaveTextContent("permission denied");
    expect(alert).not.toHaveTextContent(/C:\\private|\/private\/data/);
  });
});

