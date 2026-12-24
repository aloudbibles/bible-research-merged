// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { normalizeFutureThemeChainInputV1 } from "../../../src/core/futureThemeChain/index.js";
import { presentFutureThemeChain } from "../../../src/application/themeChainPresentation/index.js";
import type {
  FutureThemeChainInputV1,
} from "../../../src/core/futureThemeChain/FutureThemeChainInputV1.js";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/SharedThemeChainResearchView.js";

afterEach(cleanup);

const stepsRegionName = "研究步骤与来源记录";
const chapterDetailsSummary = "章节研究说明与结构";
const sourceMetadataSummary = "来源与元数据";

function selectFirstStep() {
  const stepsRegion = screen.getByRole("region", { name: stepsRegionName });
  fireEvent.click(within(stepsRegion).getAllByRole("button", { name: /^Step/u })[0]!);
}

function openChapterDetails() {
  fireEvent.click(screen.getByText(chapterDetailsSummary));
}

function syntheticInput(): FutureThemeChainInputV1 {
  const chapters = ["chapter:alpha", "chapter:beta"] as const;
  const steps = chapters.flatMap((chapterThemeId, chapterIndex) => [
    {
      themeStepId: `step:${chapterThemeId}:first`,
      chapterThemeId,
      stepNo: 1,
      focus: `Focus ${chapterIndex + 1}.1 — synthetic`,
      correspondence: `Correspondence ${chapterIndex + 1}.1 — synthetic`,
      displayOrder: 20,
    },
    {
      themeStepId: `step:${chapterThemeId}:second`,
      chapterThemeId,
      stepNo: 2,
      focus: `Focus ${chapterIndex + 1}.2 — synthetic`,
      correspondence: `Correspondence ${chapterIndex + 1}.2 — synthetic`,
      displayOrder: 10,
    },
  ]);
  const members = [
    {
      memberId: "member:synthetic-alpha",
      memberKey: "SYNTHETIC_ALPHA",
      workCode: "SYNTHETIC",
      bookCode: "Gen",
      bookLabel: "Synthetic Member Alpha",
      startChapter: 1,
      endChapter: 1,
      canonicalOrder: 1,
      parentDatasetId: "dataset:synthetic-u34-view",
    },
    {
      memberId: "member:synthetic-beta",
      memberKey: "SYNTHETIC_BETA",
      workCode: "SYNTHETIC",
      bookCode: "Exo",
      bookLabel: "Synthetic Member Beta",
      startChapter: 2,
      endChapter: 2,
      canonicalOrder: 2,
      parentDatasetId: "dataset:synthetic-u34-view",
    },
  ];
  return {
    format: "BRMFutureThemeChainInput",
    version: 1,
    formula: { id: "formula-translation-n-plus-644", expression: "n+644" },
    dataset: {
      datasetId: "dataset:synthetic-u34-view",
      datasetCode: "SYNTHETIC_U34_VIEW",
      title: "Synthetic U3.4 Dataset",
    },
    revision: {
      revisionId: "revision:synthetic-u34-view:1",
      revisionNumber: 1,
      parentRevisionId: null,
      supersedesRevisionId: null,
    },
    members,
    chapters: chapters.map((chapterThemeId, index) => ({
      chapterThemeId,
      sequenceNo: index + 1,
      parentChapterThemeId: null,
      themeName: `Synthetic Chapter ${index + 1}`,
      themeShortLabel: `Synthetic ${index + 1}`,
      commonQuestion: `Question ${index + 1}`,
      compactQuestion: null,
      boundaryCounterevidence: null,
      researchStatus: "DRAFT",
      researchConfidence: "UNCLASSIFIED",
      displayOrder: index + 1,
    })),
    steps,
    chapterMembers: chapters.flatMap((chapterThemeId, chapterIndex) =>
      members.map((member, memberIndex) => ({
        chapterMemberId: `chapter-member:${chapterIndex + 1}:${memberIndex + 1}`,
        chapterThemeId,
        memberId: member.memberId,
        chapterNumber: chapterIndex + 1,
        summary: `Member summary ${chapterIndex + 1}.${memberIndex + 1} — synthetic`,
        actionChain: `Action chain ${chapterIndex + 1}.${memberIndex + 1} — synthetic`,
      })),
    ),
    stepMembers: steps.flatMap((step, stepIndex) =>
      members.map((member, memberIndex) => {
        const stepMemberId = `step-member:${stepIndex + 1}:${memberIndex + 1}`;
        if (stepIndex === 0 && memberIndex === 0) {
          return {
            stepMemberId,
            stepThemeId: step.themeStepId,
            memberId: member.memberId,
            sourceReference: "Genesis 1:1-3",
            observation: `Observation ${stepIndex + 1}.${memberIndex + 1} — synthetic`,
            referenceKind: "VERSE_RANGE" as const,
            anchors: [],
          };
        }
        return {
          stepMemberId,
          stepThemeId: step.themeStepId,
          memberId: member.memberId,
          sourceReference: null,
          observation: `Observation ${stepIndex + 1}.${memberIndex + 1} — synthetic`,
          referenceKind: "NONE" as const,
          anchors: [],
        };
      }),
    ),
    anchors: [
      {
        anchorId: "anchor:synthetic-u34-view:1",
        anchorOrder: 1,
        workCode: "CUVS",
        bookCode: "Gen",
        startChapter: 1,
        startVerse: 1,
        endChapter: 1,
        endVerse: 3,
        sourceReference: "Genesis 1:1-3",
        parentStepMemberId: "step-member:1:1",
      },
    ],
    transitions: [
      {
        transitionId: "transition:a-alpha-to-beta",
        fromChapterThemeId: "chapter:alpha",
        toChapterThemeId: "chapter:beta",
        transitionLabel: "Alpha advances to Beta",
        explanation: "Synthetic outgoing/incoming transition.",
        strengthLabel: "Moderate",
      },
      {
        transitionId: "transition:b-beta-to-alpha",
        fromChapterThemeId: "chapter:beta",
        toChapterThemeId: "chapter:alpha",
        transitionLabel: "Beta returns to Alpha",
        explanation: null,
        strengthLabel: null,
      },
    ],
    notes: [
      {
        noteId: "note:dataset-c",
        chapterThemeId: null,
        noteType: "LIMITATION",
        title: "Dataset synthetic limitation",
        content: "Dataset Note C — verbatim synthetic content.",
        displayOrder: 30,
        noteSpecific: { opaqueExample: "do not interpret" },
      },
      {
        noteId: "note:chapter-b",
        chapterThemeId: "chapter:beta",
        noteType: "DISPLAY_GUIDANCE",
        title: "Beta chapter display guidance",
        content: "Chapter Note B — verbatim synthetic content.",
        displayOrder: 20,
        noteSpecific: { opaqueExample: "do not interpret" },
      },
      {
        noteId: "note:chapter-a",
        chapterThemeId: "chapter:alpha",
        noteType: "METHOD",
        title: "Alpha chapter method",
        content: "Chapter Note A — verbatim synthetic content.",
        displayOrder: 10,
        noteSpecific: { opaqueExample: "do not interpret" },
      },
    ],
  };
}

function FuturePresentationHarness() {
  const normalized = normalizeFutureThemeChainInputV1(syntheticInput());
  const model = presentFutureThemeChain(normalized, "SYNTHETIC_TEST_DATA");
  const [selectedNavigationItemId, setSelectedNavigationItemId] = useState(
    model.navigationItems[0]?.id ?? null,
  );
  const [selectedStepId, setSelectedStepId] = useState<string | null>(null);

  return (
    <SharedThemeChainResearchView
      state={{ kind: "ready", model }}
      selectedNavigationItemId={selectedNavigationItemId}
      selectedStepId={selectedStepId}
      onSelectNavigationItem={(id) => {
        setSelectedNavigationItemId(id);
        setSelectedStepId(null);
      }}
      onSelectStep={setSelectedStepId}
    />
  );
}

describe("Future Chapter/Step compatibility with SharedThemeChainResearchView", () => {
  it("CASE-P18 renders Future chapters and Steps through the existing shared view", () => {
    render(<FuturePresentationHarness />);

    expect(screen.getByText("Future Theme Chain")).toBeVisible();
    const navigation = screen.getByRole("list", { name: "Theme Chain navigation" });
    expect(within(navigation).getAllByRole("button").map((button) => button.textContent))
      .toEqual(["1. Synthetic Chapter 1Synthetic 1", "2. Synthetic Chapter 2Synthetic 2"]);

    const stepsRegion = screen.getByRole("region", { name: stepsRegionName });
    expect(within(stepsRegion).getByRole("button", {
      name: "Step 2. Focus 1.2 — synthetic",
    })).toBeVisible();
    expect(within(stepsRegion).getByRole("button", {
      name: "Step 1. Focus 1.1 — synthetic",
    })).toBeVisible();
    expect(screen.getByRole("region", { name: "Selected Theme Chain detail" })).toBeVisible();
  });

  it("CASE-P19 selects another Chapter and displays its owned Steps", () => {
    render(<FuturePresentationHarness />);

    fireEvent.click(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }));
    expect(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }))
      .toHaveAttribute("aria-current", "true");

    const stepsRegion = screen.getByRole("region", { name: stepsRegionName });
    const stepButtons = within(stepsRegion).getAllByRole("button")
      .filter((button) => button.hasAttribute("data-step-id"));
    expect(stepButtons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "Step 2. Focus 2.2 — synthetic",
      "Step 1. Focus 2.1 — synthetic",
    ]);

    fireEvent.click(stepButtons[0]!);
    expect(stepButtons[0]).toHaveAttribute("aria-current", "true");
    expect(within(screen.getByRole("region", { name: "Selected Theme Chain detail" }))
      .getByText("Correspondence 2.2 — synthetic")).toBeVisible();
  });

  it("CASE-M16 renders Member labels through the shared view", () => {
    render(<FuturePresentationHarness />);
    selectFirstStep();
    openChapterDetails();
    expect(screen.getByRole("heading", { level: 4, name: "Synthetic Member Alpha" }))
      .toBeVisible();
    expect(screen.getByRole("heading", { level: 4, name: "Synthetic Member Beta" }))
      .toBeVisible();
  });

  it("CASE-M17 updates visible Member content on Chapter selection", () => {
    render(<FuturePresentationHarness />);
    selectFirstStep();
    openChapterDetails();
    expect(screen.getByText("Member summary 1.1 — synthetic")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }));
    selectFirstStep();
    openChapterDetails();
    expect(screen.getByText("Member summary 2.1 — synthetic")).toBeVisible();
  });

  it("CASE-M18 retains the correct Step Member content after Step selection", () => {
    render(<FuturePresentationHarness />);
    const stepsRegion = screen.getByRole("region", { name: stepsRegionName });
    const stepButtons = within(stepsRegion).getAllByRole("button")
      .filter((button) => button.hasAttribute("data-step-id"));
    fireEvent.click(stepButtons[0]!);
    expect(screen.getByText("Observation 2.1 — synthetic")).toBeVisible();
  });

  it("CASE-R20 renders Reference text, kind and ordered Anchor information", () => {
    render(<FuturePresentationHarness />);
    const stepsRegion = screen.getByRole("region", { name: stepsRegionName });
    fireEvent.click(within(stepsRegion).getByRole("button", {
      name: "Step 1. Focus 1.1 — synthetic",
    }));
    expect(screen.getAllByText("Genesis 1:1-3").length).toBeGreaterThan(0);
    expect(screen.getByText("VERSE_RANGE")).toBeVisible();
    expect(screen.getByText("anchor:synthetic-u34-view:1")).toBeVisible();
    expect(screen.getAllByText("CUVS").length).toBeGreaterThan(0);
  });

  it("CASE-T26-T27 renders outgoing/incoming Transitions and updates on Chapter selection", () => {
    render(<FuturePresentationHarness />);
    selectFirstStep();
    openChapterDetails();

    expect(screen.getByText("Synthetic Chapter 1 → Synthetic Chapter 2: Alpha advances to Beta"))
      .toBeVisible();
    expect(screen.getByText("Synthetic outgoing/incoming transition.")).toBeVisible();
    expect(screen.getByText("Moderate")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }));
    selectFirstStep();
    openChapterDetails();
    expect(screen.getByText("Synthetic Chapter 2 → Synthetic Chapter 1: Beta returns to Alpha"))
      .toBeVisible();
  });

  it("CASE-N17 renders the Chapter Note and updates it on Chapter selection", () => {
    render(<FuturePresentationHarness />);
    selectFirstStep();
    openChapterDetails();

    expect(screen.getByText("Note: Alpha chapter method")).toBeVisible();
    expect(screen.getByText("Content: Chapter Note A — verbatim synthetic content.")).toBeVisible();
    expect(screen.getByText("Note type: METHOD")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }));
    selectFirstStep();
    openChapterDetails();
    expect(screen.queryByText("Chapter Note A — verbatim synthetic content.")).not.toBeInTheDocument();
    expect(screen.getByText("Note: Beta chapter display guidance")).toBeVisible();
    expect(screen.getByText("Content: Chapter Note B — verbatim synthetic content.")).toBeVisible();
  });

  it("CASE-N18 renders the Dataset Note at Dataset scope and retains it on selection", () => {
    render(<FuturePresentationHarness />);
    fireEvent.click(screen.getByText(sourceMetadataSummary));

    expect(screen.getByText("Note: Dataset synthetic limitation")).toBeVisible();
    expect(screen.getByText("Scope: DATASET")).toBeVisible();
    expect(screen.getByText("Content: Dataset Note C — verbatim synthetic content.")).toBeVisible();

    fireEvent.click(screen.getByRole("button", { name: /^2\. Synthetic Chapter 2/ }));
    expect(screen.getByText("Content: Dataset Note C — verbatim synthetic content.")).toBeVisible();
  });
});
