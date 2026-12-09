// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import { validateThemeChainPresentation } from "../../../src/application/themeChainPresentation/index.js";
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
    const disclosure = within(passageRegion).getByText("Scripture group provenance").closest("details");

    expect(disclosure).not.toBeNull();
    expect(disclosure).not.toHaveAttribute("open");
    expect(within(disclosure!).getByText("REVIEWED")).not.toBeVisible();
    const passageDisclosure = within(passageRegion).getByText("Passage provenance").closest("details");
    expect(passageDisclosure).not.toBeNull();
    expect(passageDisclosure).not.toHaveAttribute("open");
    expect(within(passageRegion).queryByText(/^Role:/)).not.toBeInTheDocument();
    expect(within(passageRegion).queryByText(/^Passage note:/)).not.toBeInTheDocument();
  });

  it("distinguishes Passage provenance from its Scripture group's provenance", () => {
    const base = createThemeChainPresentationFixture("native-bound");
    const nativeFieldProvenance = base.summary.metadata[0]!.provenance;
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: base.navigationItems.map((item, index) => index !== 0
        ? item
        : {
            ...item,
            steps: item.steps.map((step, stepIndex) => stepIndex !== 0
              ? step
              : {
                  ...step,
                  scriptureGroups: step.scriptureGroups.map((group) => ({
                    ...group,
                    provenance: base.summary.provenance,
                    passages: group.passages.map((passage) => ({
                      ...passage,
                      provenance: nativeFieldProvenance,
                    })),
                  })),
                }),
          }),
    });
    render(
      <ThemeChainScriptureGroups
        groups={model.navigationItems[0]!.steps[0]!.scriptureGroups}
      />,
    );

    const group = screen.getByRole("region", { name: "Step references" });
    const passageDetails = within(group).getByText("Passage provenance").closest("details");
    const groupDetails = within(group).getByText("Scripture group provenance").closest("details");
    if (!passageDetails || !groupDetails) throw new Error("Field-level provenance disclosures are missing.");
    fireEvent.click(within(passageDetails).getByText("Passage provenance"));
    fireEvent.click(within(groupDetails).getByText("Scripture group provenance"));

    expect(within(passageDetails).getByText("NATIVE")).toBeVisible();
    expect(within(groupDetails).getByText("REVIEWED")).toBeVisible();
  });

  it("omits null Revision and Dataset values from Native Passage provenance only", () => {
    const base = createThemeChainPresentationFixture("chapter-pair");
    const nativeProvenance = base.disclosures.find(
      (disclosure) => disclosure.title === "Native Chapter Pair entry context",
    )?.provenance;
    if (!nativeProvenance) throw new Error("Native Chapter Pair provenance is missing.");

    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: base.navigationItems.map((item, index) => index !== 0
        ? item
        : {
            ...item,
            steps: item.steps.map((step, stepIndex) => stepIndex !== 0
              ? step
              : {
                  ...step,
                  scriptureGroups: step.scriptureGroups.map((group) => ({
                    ...group,
                    passages: group.passages.map((passage, passageIndex) => passageIndex !== 0
                      ? passage
                      : { ...passage, provenance: nativeProvenance }),
                  })),
                }),
          }),
    });
    expect(nativeProvenance).toEqual({
      authority: "NATIVE",
      sourceId: "pair:fixture",
      revisionId: null,
      datasetId: null,
    });
    render(
      <ThemeChainScriptureGroups
        groups={model.navigationItems[0]!.steps[0]!.scriptureGroups}
      />,
    );

    const group = screen.getByRole("region", { name: "Step references" });
    const passage = screen.getByText("Matt.1:2–4 (source wording)").closest("li");
    if (!passage) throw new Error("Native Passage container is missing.");
    const passageDisclosure = within(passage).getByText("Passage provenance").closest("details");
    const groupDisclosure = within(group).getByText("Scripture group provenance").closest("details");
    if (!passageDisclosure || !groupDisclosure) {
      throw new Error("Passage or Scripture group provenance disclosure is missing.");
    }
    expect(passageDisclosure).not.toBe(groupDisclosure);
    fireEvent.click(within(passageDisclosure).getByText("Passage provenance"));
    expect(within(passageDisclosure).getByText("NATIVE")).toBeVisible();
    expect(within(passageDisclosure).getByText("pair:fixture")).toBeVisible();
    expect(within(passageDisclosure).queryByText("Revision ID")).not.toBeInTheDocument();
    expect(within(passageDisclosure).queryByText("Dataset ID")).not.toBeInTheDocument();
    expect(within(passageDisclosure).queryByText(/^(null|undefined)$/i)).not.toBeInTheDocument();

    fireEvent.click(within(groupDisclosure).getByText("Scripture group provenance"));
    expect(within(groupDisclosure).getByText("REVIEWED")).toBeVisible();
    expect(within(groupDisclosure).getByText("revision:fixture:1")).toBeVisible();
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

