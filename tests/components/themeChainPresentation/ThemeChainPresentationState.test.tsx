// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/index.js";
import {
  InterfaceLanguageProvider,
  INTERFACE_LANGUAGE_STORAGE_KEY,
} from "../../../src/i18n/InterfaceLanguageProvider.js";

afterEach(() => {
  cleanup();
  window.localStorage.removeItem(INTERFACE_LANGUAGE_STORAGE_KEY);
});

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
    window.localStorage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, "en");
    render(
      <InterfaceLanguageProvider>
        <SharedThemeChainResearchView
          state={state}
          selectedNavigationItemId={null}
          selectedStepId={null}
          onRetry={onRetry}
        />
      </InterfaceLanguageProvider>,
    );

    expect(screen.getByRole("region", { name: "Theme Chain research workspace" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Theme Chain steps" })).toBeVisible();
    expect(screen.getByRole("region", { name: "Selected Theme Chain detail" })).toBeVisible();
    expect(screen.getByRole(role)).toHaveTextContent(message);
    if (kind !== "error") {
      expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
    }
  });

  it("does not render a Retry action when none is provided", () => {
    window.localStorage.setItem(INTERFACE_LANGUAGE_STORAGE_KEY, "en");
    render(
      <InterfaceLanguageProvider>
        <SharedThemeChainResearchView
          state={{ kind: "error", message: "Theme Chain could not be loaded." }}
          selectedNavigationItemId={null}
          selectedStepId={null}
        />
      </InterfaceLanguageProvider>,
    );

    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });
});

