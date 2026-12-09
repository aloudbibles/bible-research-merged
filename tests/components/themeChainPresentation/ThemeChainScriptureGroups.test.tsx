// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { ThemeChainScriptureGroups } from "../../../src/features/themeChainPresentation/index.js";
import {
  createPassageWithoutVerseRangeFixture,
  createThemeChainPresentationFixture,
} from "../../fixtures/themeChainPresentation/presentationFixtures.js";

afterEach(cleanup);

describe("ThemeChainScriptureGroups", () => {
  it("renders displayReference verbatim and shows only model-provided coordinates", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    const groups = model.navigationItems[0]!.steps[0]!.scriptureGroups;
    render(<ThemeChainScriptureGroups groups={groups} />);

    expect(screen.getByText("Matt.1:2–4 (source wording)")).toBeVisible();
    expect(screen.getByText("KJV")).toBeVisible();
    expect(screen.getByText("Book")).toBeVisible();
    expect(screen.getByText("40")).toBeVisible();
    expect(screen.getByText("Chapter")).toBeVisible();
    expect(screen.getByText("1")).toBeVisible();
    expect(screen.getByText("Verse start")).toBeVisible();
    expect(screen.getByText("2")).toBeVisible();
    expect(screen.getByText("Verse end")).toBeVisible();
    expect(screen.getByText("4")).toBeVisible();
  });

  it("omits an absent group label and absent Verse boundaries without empty sections", () => {
    const model = createPassageWithoutVerseRangeFixture();
    const groups = model.navigationItems[0]!.steps[0]!.scriptureGroups;
    render(<ThemeChainScriptureGroups groups={groups} />);

    expect(screen.getByText("Matt.1:2–4 (source wording)")).toBeVisible();
    expect(screen.queryByText("Verse start")).not.toBeInTheDocument();
    expect(screen.queryByText("Verse end")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Scripture group" })).toBeVisible();
    expect(screen.queryByRole("heading", { name: "" })).not.toBeInTheDocument();
  });

  it("shows Scripture provenance only in a collapsed, read-only disclosure", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    render(<ThemeChainScriptureGroups groups={model.navigationItems[0]!.steps[0]!.scriptureGroups} />);
    const passageRegion = screen.getByRole("region", { name: "Step references" });
    const disclosure = within(passageRegion).getByText("来源与Provenance").closest("details");

    expect(disclosure).not.toBeNull();
    expect(disclosure).not.toHaveAttribute("open");
    expect(within(disclosure!).getByText("REVIEWED")).not.toBeVisible();
    expect(within(passageRegion).queryByText(/^Role:/)).not.toBeInTheDocument();
    expect(within(passageRegion).queryByText(/^Passage note:/)).not.toBeInTheDocument();
  });

  it.each(["native-unbound", "native-bound", "reviewed", "chapter-pair"] as const)(
    "renders %s Scripture through the same read-only component",
    (kind) => {
      const model = createThemeChainPresentationFixture(kind);
      render(<ThemeChainScriptureGroups groups={model.navigationItems[0]!.steps[0]!.scriptureGroups} />);
      expect(screen.getByText("Matt.1:2–4 (source wording)")).toBeVisible();
      expect(screen.queryByText(/Verse body text/)).not.toBeInTheDocument();
    },
  );

  it("omits an empty Scripture group collection", () => {
    const { container } = render(<ThemeChainScriptureGroups groups={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

