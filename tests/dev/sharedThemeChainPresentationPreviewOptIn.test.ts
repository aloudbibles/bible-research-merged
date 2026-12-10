import { describe, expect, it } from "vitest";
import { isSharedThemeChainPresentationPreviewEnabled } from "../../src/dev/sharedThemeChainPresentationPreviewOptIn.js";

describe("Shared Theme Chain Presentation preview URL opt-in", () => {
  it("enables only the exact development query", () => {
    expect(isSharedThemeChainPresentationPreviewEnabled(
      true,
      "?themeChainPresentation=shared-reviewed",
    )).toBe(true);
    expect(isSharedThemeChainPresentationPreviewEnabled(
      false,
      "?themeChainPresentation=shared-reviewed",
    )).toBe(false);
    for (const search of [
      "",
      "?themeChainPresentation=shared-reviewed&other=1",
      "?themeChainPresentation=other",
      "?themeChainPresentation=shared-reviewed&themeChainPresentation=shared-reviewed",
      "?themechainpresentation=shared-reviewed",
    ]) {
      expect(isSharedThemeChainPresentationPreviewEnabled(true, search)).toBe(false);
    }
  });
});
