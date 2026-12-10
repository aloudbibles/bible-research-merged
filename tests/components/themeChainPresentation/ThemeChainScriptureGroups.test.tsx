// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it, vi } from "vitest";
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

  it("opens only supported structured references in the explicitly chosen pane", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    const group = model.navigationItems[0]!.steps[0]!.scriptureGroups[0]!;
    const onOpenScriptureReference = vi.fn();
    const groups = [{
      ...group,
      passages: group.passages.map((passage) => ({
        ...passage,
        displayReference: "Label that is not the navigation address",
      })),
    }];
    render(
      <ThemeChainScriptureGroups
        groups={groups}
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );

    const leftButton = screen.getByRole("button", {
      name: "Open Label that is not the navigation address in left Scripture pane",
    });
    expect(screen.getByText(
      "Navigation target: KJV, Book 40, Chapter 1, Verses 2–4",
    )).toBeVisible();
    expect(leftButton).toHaveAttribute("type", "button");
    leftButton.focus();
    expect(leftButton).toHaveFocus();
    fireEvent.click(leftButton);
    expect(leftButton).toHaveFocus();
    const firstFeedback = screen.getByRole("status");
    expect(firstFeedback).toHaveTextContent(
      "Sent Label that is not the navigation address to the left Scripture pane.",
    );
    expect(firstFeedback).not.toHaveTextContent(/successfully/i);
    fireEvent.click(leftButton);
    expect(screen.getByRole("status")).not.toBe(firstFeedback);
    fireEvent.click(screen.getByRole("button", {
      name: "Open Label that is not the navigation address in right Scripture pane",
    }));
    expect(screen.getAllByRole("status")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "Sent Label that is not the navigation address to the right Scripture pane.",
    );

    expect(onOpenScriptureReference).toHaveBeenNthCalledWith(1, "left", {
      workCode: "KJV",
      absoluteChapterNumber: 930,
      requestedVerseRange: { verseStart: 2, verseEnd: 4 },
    });
    expect(onOpenScriptureReference).toHaveBeenNthCalledWith(3, "right", {
      workCode: "KJV",
      absoluteChapterNumber: 930,
      requestedVerseRange: { verseStart: 2, verseEnd: 4 },
    });
  });

  it("allows chapter references and omits actions for unsupported open-ended ranges", () => {
    const model = createPassageWithoutVerseRangeFixture();
    const group = model.navigationItems[0]!.steps[0]!.scriptureGroups[0]!;
    const onOpenScriptureReference = vi.fn();
    render(
      <ThemeChainScriptureGroups
        groups={[group]}
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );

    fireEvent.click(screen.getByRole("button", {
      name: "Open Matt.1:2–4 (source wording) in left Scripture pane",
    }));
    expect(screen.getByText("Navigation target: KJV, Book 40, Chapter 1"))
      .toBeVisible();
    expect(onOpenScriptureReference).toHaveBeenCalledWith("left", {
      workCode: "KJV",
      absoluteChapterNumber: 930,
      requestedVerseRange: null,
    });

    const unsupported = {
      ...group,
      passages: group.passages.map((passage) => ({
        ...passage,
        verseStart: null,
        verseEnd: 4,
        displayReference: "Open-ended range remains visible",
        navigation: {
          kind: "unsupported" as const,
          reason: "incomplete-range" as const,
        },
      })),
    };
    cleanup();
    onOpenScriptureReference.mockClear();
    render(
      <ThemeChainScriptureGroups
        groups={[unsupported]}
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );
    expect(screen.getByText("Open-ended range remains visible")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Open-ended range remains visible/ }))
      .not.toBeInTheDocument();
    expect(screen.getByText(
      "This reference cannot be opened in Scripture because the Verse range is incomplete.",
    )).toBeVisible();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByText("Verse end")).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Passage provenance"));
    expect(onOpenScriptureReference).not.toHaveBeenCalled();
  });

  it("explains invalid ranges without exposing their values or offering navigation", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    const group = model.navigationItems[0]!.steps[0]!.scriptureGroups[0]!;
    const sourcePassage = group.passages[0]!;
    const invalidGroup = {
      ...group,
      passages: [
        {
          ...sourcePassage,
          id: "invalid-start",
          displayReference: "Invalid start source reference",
          verseStart: 0,
          verseEnd: 2,
          navigation: {
            kind: "unsupported" as const,
            reason: "invalid-range" as const,
          },
        },
        {
          ...sourcePassage,
          id: "reversed-range",
          displayReference: "Reversed source reference",
          verseStart: 4,
          verseEnd: 2,
          navigation: {
            kind: "unsupported" as const,
            reason: "invalid-range" as const,
          },
        },
      ],
    };
    const onOpenScriptureReference = vi.fn();
    render(
      <ThemeChainScriptureGroups
        groups={[invalidGroup]}
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );

    expect(screen.getByText("Invalid start source reference")).toBeVisible();
    expect(screen.getByText("Reversed source reference")).toBeVisible();
    expect(screen.getAllByText("This reference cannot be opened in Scripture."))
      .toHaveLength(2);
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onOpenScriptureReference).not.toHaveBeenCalled();
  });

  it("hides navigation controls without a host but distinguishes that from unsupported references", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    const groups = model.navigationItems[0]!.steps[0]!.scriptureGroups;
    render(<ThemeChainScriptureGroups groups={groups} />);

    expect(screen.getByText("Matt.1:2–4 (source wording)")).toBeVisible();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.queryByText(/cannot be opened in Scripture/)).not.toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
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

