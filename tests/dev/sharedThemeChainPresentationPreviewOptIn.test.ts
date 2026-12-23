import { describe, expect, it } from "vitest";
import { isSharedThemeChainPresentationPreviewEnabled } from "../../src/dev/sharedThemeChainPresentationPreviewOptIn.js";

describe("Shared Theme Chain Presentation preview URL opt-in", () => {
  it("allows unrelated parameters but requires one exact development opt-in", () => {
    expect(isSharedThemeChainPresentationPreviewEnabled(
      true,
      "?themeChainPresentation=shared-reviewed",
    )).toBe(true);
    expect(isSharedThemeChainPresentationPreviewEnabled(
      true,
      "?foo=bar&themeChainPresentation=shared-reviewed",
    )).toBe(true);
    expect(isSharedThemeChainPresentationPreviewEnabled(
      true,
      "?themeChainPresentation=shared-reviewed&foo=bar",
    )).toBe(true);

    expect(isSharedThemeChainPresentationPreviewEnabled(
      false,
      "?themeChainPresentation=shared-reviewed",
    )).toBe(false);

    for (const search of [
      "",
      "?themeChainPresentation=other",
      "?themeChainPresentation=shared-reviewed&themeChainPresentation=shared-reviewed",
      "?themeChainPresentation=shared-reviewed&themeChainPresentation=other",
      "?themechainpresentation=shared-reviewed",
      "?themeChainPresentation=SHARED-REVIEWED",
      "?themeChainPresentation=%20shared-reviewed",
      "?themeChainPresentation=shared-reviewed%20",
    ]) {
      expect(isSharedThemeChainPresentationPreviewEnabled(true, search)).toBe(false);
    }
  });
});
