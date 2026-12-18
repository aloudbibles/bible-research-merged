// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { validateThemeChainPresentation } from "../../../src/application/themeChainPresentation/index.js";
import { SharedThemeChainResearchView } from "../../../src/features/themeChainPresentation/index.js";
import { ThemeChainNavigationList } from "../../../src/features/themeChainPresentation/ThemeChainNavigationList.js";
import { ThemeChainStepList } from "../../../src/features/themeChainPresentation/ThemeChainStepList.js";
import type { ThemeChainStepPresentation } from "../../../src/application/themeChainPresentation/ThemeChainPresentationModel.js";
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

function updateFixtureStep(
  update: (step: ThemeChainStepPresentation) => ThemeChainStepPresentation,
  kind: "native-unbound" | "native-bound" | "reviewed" | "chapter-pair" = "reviewed",
) {
  const base = createThemeChainPresentationFixture(kind);
  return validateThemeChainPresentation({
    ...base,
    navigationItems: base.navigationItems.map((item, itemIndex) => itemIndex === 0
      ? {
          ...item,
          steps: item.steps.map((step, stepIndex) => stepIndex === 0 ? update(step) : step),
        }
      : item),
  });
}

describe("SharedThemeChainResearchView", () => {
  it("FINAL-UI-01/03/04 renders N+447 as a three-line introduction without source metadata", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const model = {
      ...base,
      identity: {
        presentationKey: "presentation:n447",
        sourceId: "dataset:n447",
        revisionId: "revision:n447",
        datasetId: "dataset:n447",
      },
      sourceKind: "FUTURE_THEME_CHAIN" as const,
      entryContext: {
        kind: "FUTURE_THEME_CHAIN" as const,
        formulaId: "formula:n447",
        datasetId: "dataset:n447",
        revisionId: "revision:n447",
        identityStatus: "VERIFIED_SOURCE_DATA" as const,
      },
    };
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    const summary = screen.getByRole("region", { name: "Theme Chain summary and navigation" }).querySelector("header");
    expect(summary).not.toBeNull();
    expect(within(summary as HTMLElement).getByText("Theme Chain")).toBeVisible();
    expect(within(summary as HTMLElement).getByText("路得记1（绝对章233） ↔ 以赛亚书1（绝对章680）")).toBeVisible();
    expect(within(summary as HTMLElement).getByText("至 路得记4 ↔ 以赛亚书4 · 共4章")).toBeVisible();
    expect(within(summary as HTMLElement).queryByText("来源与元数据")).not.toBeInTheDocument();
  });

  it("FINAL-UI-05/06/07/09/10 renders N+447 Candidate scripture and comparison with open action", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const chapter = base.navigationItems[0]!;
    const passage = (id: string, label: string, bookNumber: number, chapterNumber: number, workCode: string) => ({
      id,
      workCode,
      bookNumber,
      chapterNumber,
      absoluteChapterNumber: bookNumber === 23 ? 680 : 233,
      verseStart: 1,
      verseEnd: 3,
      displayReference: label,
      navigation: {
        kind: "supported" as const,
        target: {
          workCode,
          absoluteChapterNumber: bookNumber === 23 ? 680 : 233,
          requestedVerseRange: { verseStart: 1, verseEnd: 3 },
        },
      },
      provenance: base.summary.provenance,
    });
    const candidate = {
      id: "candidate:n447:01:A01",
      candidateNumber: "A01",
      chapterThemeId: chapter.id,
      status: "候选（未确认）",
      candidateClass: "RESEARCH_CANDIDATE",
      formalStepClass: "NOT_CONFIRMED_STEP",
      sourceReference: "N447-01",
      scriptureGroups: [
        {
          id: "scripture-a",
          label: "经文A",
          passages: [passage("isaiah", "以赛亚书1:1–3", 23, 1, "CUVS")],
          provenance: base.summary.provenance,
        },
        {
          id: "scripture-b",
          label: "经文B",
          passages: [passage("ruth", "路得记1:1–3", 8, 1, "KJV")],
          provenance: base.summary.provenance,
        },
      ],
      evidenceStrength: "中",
      observations: ["观察"],
      counterevidence: ["反证"],
      limitations: ["限制"],
      provenance: base.summary.provenance,
    };
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: base.navigationItems.map((item) => ({ ...item, steps: [] })),
      researchCandidates: [candidate],
    });
    const onOpen = vi.fn();
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId={chapter.id}
        selectedStepId={null}
        selectedCandidateId={candidate.id}
        onOpenReadingAndComparison={onOpen}
      />,
    );
    fireEvent.click(screen.getByRole("tab", { name: "经文" }));
    expect(screen.getByRole("button", { name: "在阅读与比较中打开" })).toBeVisible();
    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(screen.getByRole("heading", { name: "经文A ↔ 经文B" })).toBeVisible();
    expect(screen.getByRole("region", { name: "以赛亚书经文" })).toBeVisible();
    expect(screen.getByRole("region", { name: "路得记经文" })).toBeVisible();
    expect(screen.getByRole("status")).toHaveTextContent("未确认研究 Candidate");
    fireEvent.click(screen.getByRole("button", { name: "在阅读与比较中打开" }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({
      left: expect.objectContaining({ workCode: "CUVS", absoluteChapterNumber: 680 }),
      right: expect.objectContaining({ workCode: "KJV", absoluteChapterNumber: 233 }),
    }));
  });
  it("LAYOUT-01/02 removes the visible title while preserving the workspace accessible name", () => {
    renderReady("reviewed");
    expect(screen.queryByRole("heading", { name: "Theme Chain research workspace" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Theme Chain research workspace" })).toBeVisible();
  });

  it("LAYOUT-03/04 gives the three columns independent viewport-height scrolling", () => {
    renderReady("reviewed");
    const columns = document.querySelector(".theme-chain-presentation-columns");
    expect(columns).not.toBeNull();
    expect(columns?.children).toHaveLength(3);
    const css = readFileSync(
      "src/features/themeChainPresentation/themeChainPresentation.css",
      "utf8",
    );
    expect(css).not.toContain("height: min(42rem");
    expect(css).not.toContain("min-height: 34rem");
    expect(css).toContain("grid-template-rows: minmax(0, 1fr)");
    expect(css).toContain("overflow-y: auto");
  });

  it("renders formal-Step-free Candidate data in the shared three-column workspace", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const chapter = base.navigationItems[0]!;
    const candidate = {
      id: "candidate:n447:01:A01",
      candidateNumber: "A01",
      chapterThemeId: chapter.id,
      status: "候选（未确认）",
      candidateClass: "RESEARCH_CANDIDATE",
      formalStepClass: "NOT_CONFIRMED_STEP",
      sourceReference: "N447-1-A01",
      researchQuestion: "百姓是否真正认识自己的主？",
      scriptureAObservation: "百姓是否真正认识自己的主？",
      scriptureBObservation: "离乡、摩押生活、听闻耶和华赐粮",
      evidenceNature: "叙述者事实、人物言语、神的直接行动、研究者推论",
      sourceRecordId: "N447-01",
      scriptureGroups: [],
      evidenceStrength: "中",
      observations: ["观察 A"],
      counterevidence: ["反证"],
      limitations: ["待核查"],
      provenance: {
        authority: base.summary.provenance.authority,
        sourceId: base.summary.provenance.sourceId,
        revisionId: base.summary.provenance.revisionId,
        datasetId: base.summary.provenance.datasetId,
      },
      extensionJson: {
        rawFields: {
          经文A: "赛1:2–3",
          经文B: "得1:1–6",
        },
      },
    };
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: base.navigationItems.map((item) => ({ ...item, steps: [] })),
      researchCandidates: [candidate],
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId={chapter.id}
        selectedStepId={null}
      />,
    );
    expect(screen.queryByText("No steps are available.")).not.toBeInTheDocument();
    expect(screen.queryByText("Select a step to view its details.")).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Research Candidates" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: /A01/u }));
    const detail = screen.getByRole("region", { name: "Selected Theme Chain detail" });
    expect(within(detail).getAllByText("百姓是否真正认识自己的主？").length).toBeGreaterThan(0);
    expect(within(detail).getByText(/赛1:2–3/u)).toBeVisible();
    expect(within(detail).getByText(/得1:1–6/u)).toBeVisible();
    expect(within(detail).getByText("离乡、摩押生活、听闻耶和华赐粮")).toBeVisible();
    expect(within(detail).getByText(/叙述者事实、人物言语、神的直接行动、研究者推论/u)).toBeVisible();
    expect(within(detail).getByText(/中/u)).toBeVisible();
    fireEvent.click(within(detail).getByText("来源元数据"));
    expect(within(detail).getByText("Candidate ID")).toBeVisible();
    expect(within(detail).getByText("来源记录ID")).toBeVisible();
    expect(within(detail).getByText("Candidate Class")).toBeVisible();
    expect(within(detail).getByText("Formal Step Class")).toBeVisible();
  });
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

  it("uses one local navigation status across Step, member, branch, and comparison references", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const navigation = base.navigationItems[0]!;
    const sourceGroup = navigation.steps[0]!.scriptureGroups[0]!;
    const makeGroup = (id: string, displayReference: string) => ({
      ...sourceGroup,
      id,
      label: displayReference,
      passages: sourceGroup.passages.map((passage) => ({
        ...passage,
        id: `${id}:passage`,
        displayReference,
      })),
    });
    const referenceGroups = {
      step: makeGroup("f3-step", "Step source label"),
      member: makeGroup("f3-member", "Member source label"),
      branch: makeGroup("f3-branch", "Branch source label"),
      comparison: makeGroup("f3-comparison", "Comparison source label"),
    };
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: base.navigationItems.map((item, index) => index !== 0
        ? item
        : {
            ...item,
            memberProjections: item.memberProjections.map((projection, projectionIndex) =>
              projectionIndex === 0
                ? { ...projection, scriptureGroups: [referenceGroups.member] }
                : projection),
            branches: item.branches.map((branch, branchIndex) =>
              branchIndex === 0
                ? { ...branch, scriptureGroups: [referenceGroups.branch] }
                : branch),
            steps: item.steps.map((step, stepIndex) => stepIndex !== 0
              ? step
              : {
                  ...step,
                  scriptureGroups: [referenceGroups.step],
                  comparison: step.comparison && {
                    ...step.comparison,
                    groups: [referenceGroups.comparison],
                  },
                }),
          }),
    });
    const onOpenScriptureReference = vi.fn();
    const { rerender } = render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );

    for (const displayReference of [
      "Step source label",
      "Member source label",
      "Branch source label",
      "Comparison source label",
    ]) {
      fireEvent.click(screen.getByRole("button", {
        name: `Open ${displayReference} in left Scripture pane`,
      }));
      expect(screen.getAllByRole("status")).toHaveLength(1);
      expect(screen.getByRole("status")).toHaveTextContent(
        `Sent ${displayReference} to the left Scripture pane.`,
      );
    }

    expect(onOpenScriptureReference).toHaveBeenCalledTimes(4);

    rerender(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId={null}
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();

    rerender(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:other"
        selectedStepId={null}
        onOpenScriptureReference={onOpenScriptureReference}
      />,
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("keeps Reviewed provenance distinct when entered through Native metadata", () => {
    const model = renderReady("native-bound");
    const summaryHeading = screen.getByRole("heading", { name: "native-bound summary" });
    const summary = summaryHeading.closest("header");
    if (!summary) throw new Error("Theme Chain summary header is missing.");
    fireEvent.click(within(summary).getByText("来源与元数据"));
    expect(screen.getByText("Native Formula entry")).toBeVisible();
    expect(model.summary.provenance.authority).toBe("REVIEWED");
    expect(model.summary.metadata.find((item) => item.label === "Native Formula entry")?.provenance.authority)
      .toBe("NATIVE");
    expect(screen.queryByText("Native Reviewed Theme Chain")).not.toBeInTheDocument();
  });

  it("renders typed assessment labels and values once without treating ordinary badges as assessments", () => {
    const model = renderReady("reviewed");
    const step = model.navigationItems[0]!.steps[0]!;

    expect(step.assessment?.evidenceStrength?.value).toBe("STRONG");
    expect(step.assessment?.supportAssessment?.value).toBe("SUPPORTED");
    expect(step.badges.map((badge) => badge.label)).toEqual(["Step badge"]);
    expect(screen.getAllByText("Step badge")).toHaveLength(1);
    expect(screen.getAllByText("Evidence Strength")).toHaveLength(1);
    expect(screen.getAllByText("Support Assessment")).toHaveLength(1);
    expect(screen.getAllByText("STRONG")).toHaveLength(1);
    expect(screen.getAllByText("SUPPORTED")).toHaveLength(1);

    cleanup();
    renderReady("native-unbound");
    expect(screen.queryByText("Evidence Strength")).not.toBeInTheDocument();
    expect(screen.queryByText("Support Assessment")).not.toBeInTheDocument();
    expect(screen.getAllByText("Step badge")).toHaveLength(1);
  });

  it("uses each typed assessment field's own Presentation label and value", () => {
    const model = updateFixtureStep((step) => ({
      ...step,
      assessment: {
        evidenceStrength: {
          label: "Evidence Strength (provided)",
          value: "WEAK",
        },
        supportAssessment: {
          label: "Support Assessment (provided)",
          value: "UNSUPPORTED",
        },
      },
    }));
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    const detail = screen.getByRole("region", { name: "Selected Theme Chain detail" });
    const evidenceLabel = within(detail).getByText("Evidence Strength (provided)");
    const supportLabel = within(detail).getByText("Support Assessment (provided)");
    const evidenceRow = evidenceLabel.closest("div");
    const supportRow = supportLabel.closest("div");
    if (!evidenceRow || !supportRow) throw new Error("Assessment field row is missing.");

    expect(within(evidenceRow).getByText("WEAK")).toBeVisible();
    expect(within(evidenceRow).queryByText("UNSUPPORTED")).not.toBeInTheDocument();
    expect(within(supportRow).getByText("UNSUPPORTED")).toBeVisible();
    expect(within(supportRow).queryByText("WEAK")).not.toBeInTheDocument();
  });

  it("shows explicit unassessed values and omits absent assessment rows", () => {
    const model = updateFixtureStep((step) => ({
      ...step,
      assessment: {
        supportAssessment: {
          label: "Support Assessment",
          value: "NOT_ASSESSED",
        },
      },
    }));
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    expect(screen.queryByText("Evidence Strength")).not.toBeInTheDocument();
    expect(screen.getByText("Support Assessment")).toBeVisible();
    expect(screen.getByText("NOT_ASSESSED")).toBeVisible();
  });

  it("omits the assessment list when both typed fields are absent", () => {
    const model = updateFixtureStep((step) => {
      const { assessment: _assessment, ...withoutAssessment } = step;
      return withoutAssessment;
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    expect(screen.queryByText("Evidence Strength")).not.toBeInTheDocument();
    expect(screen.queryByText("Support Assessment")).not.toBeInTheDocument();
    expect(document.querySelector(".theme-chain-presentation-assessment")).not.toBeInTheDocument();
  });

  it("renders warning detail as structured content, not an application error", () => {
    const withAnomaly = updateFixtureStep((step) => ({
      ...step,
      detailSections: [{
        ...step.detailSections[0]!,
        id: "step:anomaly",
        title: "Anomaly / limitation",
        tone: "warning",
        body: { kind: "paragraphs", paragraphs: ["A retained limitation."] },
      }],
    }));
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model: withAnomaly }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    const anomaly = screen.getByText("A retained limitation.");
    expect(anomaly.closest("section")).toHaveAttribute("data-tone", "warning");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();

    cleanup();
    const withoutAnomaly = updateFixtureStep((step) => ({
      ...step,
      detailSections: [],
    }));
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model: withoutAnomaly }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    expect(screen.queryByText("A retained limitation.")).not.toBeInTheDocument();
  });

  it("preserves metadata order and keeps field provenance auxiliary and field-specific", () => {
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();
    const model = updateFixtureStep((step) => ({
      ...step,
      assessment: {
        evidenceStrength: {
          label: "Evidence Strength",
          value: "STRONG",
          provenance: step.provenance,
        },
        supportAssessment: {
          label: "Support Assessment",
          value: "NOT_ASSESSED",
        },
      },
      metadata: [
        { ...step.metadata[0]!, id: "metadata:first", label: "First metadata" },
        { ...step.metadata[0]!, id: "metadata:second", label: "Second metadata" },
      ],
    }));
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />,
    );

    const detail = screen.getByRole("region", { name: "Selected Theme Chain detail" });
    const metadataLabels = Array.from(detail.querySelectorAll("dt"))
      .map((label) => label.textContent)
      .filter((label) => label === "First metadata" || label === "Second metadata");
    expect(metadataLabels).toEqual(["First metadata", "Second metadata"]);

    const evidenceLabel = within(detail).getByText("Evidence Strength");
    const evidenceRow = evidenceLabel.closest("div");
    const supportRow = within(detail).getByText("Support Assessment").closest("div");
    if (!evidenceRow || !supportRow) throw new Error("Assessment field row is missing.");
    const provenance = within(evidenceRow).getByText("Evidence Strength provenance").closest("details");
    if (!provenance) throw new Error("Field provenance disclosure is missing.");
    expect(within(supportRow).queryByRole("group")).not.toBeInTheDocument();
    expect(within(supportRow).queryByText(/provenance/i)).not.toBeInTheDocument();

    const summary = within(provenance).getByText("Evidence Strength provenance");
    summary.focus();
    expect(summary).toHaveFocus();
    fireEvent.click(summary);
    expect(within(provenance).getByText("REVIEWED")).toBeVisible();
    expect(provenance).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: /Navigation title/ })).toHaveAttribute("aria-current", "true");
    expect(screen.getByRole("button", { name: /Step 1\. Step title/ })).toHaveAttribute("aria-current", "true");
    expect(onSelectNavigationItem).not.toHaveBeenCalled();
    expect(onSelectStep).not.toHaveBeenCalled();
    fireEvent.click(summary);
    expect(provenance).not.toHaveAttribute("open");
    expect(summary).toHaveFocus();
  });

  it("keeps F2-A Previous/Next controls working and clears stale Step detail after navigation changes", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const firstNavigation = base.navigationItems[0]!;
    const firstStep = firstNavigation.steps[0]!;
    const secondStep: ThemeChainStepPresentation = {
      ...firstStep,
      id: "step:second",
      number: 2,
      title: "Second step",
      badges: [],
      metadata: [],
      scriptureGroups: [],
      detailSections: [],
      disclosures: [],
      memberProjections: [],
      branches: [],
      comparison: null,
    };
    const secondNavigation = {
      ...firstNavigation,
      id: "navigation:second",
      order: 2,
      title: "Next navigation",
      subtitle: null,
      badges: [],
      metadata: [],
      detailSections: [],
      disclosures: [],
      incomingTransitions: [],
      outgoingTransitions: [],
      branches: [],
      comparisons: [],
      memberProjections: [],
      steps: [],
    };
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: [
        { ...firstNavigation, steps: [firstStep, secondStep] },
        secondNavigation,
      ],
    });
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();
    const { rerender } = render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />,
    );

    const secondStepCard = screen.getByRole("button", { name: /Second step/u });
    fireEvent.click(secondStepCard);
    expect(onSelectStep).toHaveBeenCalledExactlyOnceWith("step:second");
    rerender(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:second"
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />,
    );
    const firstStepCard = screen.getByRole("button", { name: /Step 1\./u });
    fireEvent.click(firstStepCard);
    expect(onSelectStep).toHaveBeenCalledTimes(2);
    expect(onSelectStep).toHaveBeenLastCalledWith("step:fixture");
    rerender(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />,
    );
    const secondNavigationCard = screen.getByRole("button", { name: /Next navigation/u });
    fireEvent.click(secondNavigationCard);
    expect(onSelectNavigationItem).toHaveBeenCalledExactlyOnceWith("navigation:second");
    expect(onSelectStep).toHaveBeenCalledTimes(2);

    rerender(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:second"
        selectedStepId="step:second"
        onSelectNavigationItem={onSelectNavigationItem}
        onSelectStep={onSelectStep}
      />,
    );
    expect(screen.getByText("Select a step to view its details.")).toBeVisible();
    expect(screen.queryByRole("heading", { name: "Step 2. Second step" })).not.toBeInTheDocument();
  });

  it("keeps Navigation and Step controls focusable and exposes selection separately from focus", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const firstNavigation = base.navigationItems[0]!;
    const sourceStep = firstNavigation.steps[0]!;
    const unselectedStep = {
      ...sourceStep,
      id: "step:unselected",
      title: "Unselected step",
      badges: [],
      metadata: [],
      scriptureGroups: [],
      detailSections: [],
      disclosures: [],
      memberProjections: [],
      branches: [],
      comparison: null,
    };
    const selectedStep = {
      ...unselectedStep,
      id: "step:selected",
      title: "Selected step",
    };
    const secondNavigation = {
      ...firstNavigation,
      id: "navigation:second",
      order: 2,
      title: "Second navigation",
      badges: [],
      metadata: [],
      detailSections: [],
      disclosures: [],
      incomingTransitions: [],
      outgoingTransitions: [],
      branches: [],
      comparisons: [],
      memberProjections: [],
      steps: [unselectedStep, selectedStep],
    };
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: [
        { ...firstNavigation, steps: [] },
        secondNavigation,
      ],
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:second"
        selectedStepId="step:selected"
        onSelectNavigationItem={vi.fn()}
        onSelectStep={vi.fn()}
      />,
    );

    const unselectedNavigation = screen.getByRole("button", { name: /Navigation title/ });
    const selectedNavigation = screen.getByRole("button", { name: /Second navigation/ });
    unselectedNavigation.focus();
    expect(unselectedNavigation).toHaveFocus();
    expect(unselectedNavigation).not.toHaveAttribute("aria-current");
    expect(selectedNavigation).toHaveAttribute("aria-current", "true");

    const unselectedStepButton = screen.getByRole("button", { name: /Unselected step/ });
    const selectedStepButton = screen.getByRole("button", { name: /Selected step/ });
    unselectedStepButton.focus();
    expect(unselectedStepButton).toHaveFocus();
    expect(unselectedStepButton).not.toHaveAttribute("aria-current");
    expect(selectedStepButton).toHaveAttribute("aria-current", "true");
  });

  it("renders Research Candidates separately from formal Steps", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const provenance = base.summary.provenance;
    const model = validateThemeChainPresentation({
      ...base,
      researchCandidates: [{
        id: "candidate:n447:01:A01",
        candidateNumber: "A01",
        chapterThemeId: "chapter:fixture",
        status: "候选（未确认）",
        candidateClass: "RESEARCH_CANDIDATE",
        formalStepClass: "NOT_CONFIRMED_STEP",
        sourceReference: "N447-01",
        scriptureGroups: [],
        evidenceStrength: "中",
        observations: ["候选观察"],
        counterevidence: ["候选反证"],
        limitations: ["候选限制"],
        provenance,
      }],
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    const candidates = screen.getByRole("region", { name: "Research Candidates" });
    expect(within(candidates).getByText("A01")).toBeVisible();
    expect(within(candidates).getByText("经文摘要未提供")).toBeVisible();
    expect(within(candidates).getByText("证据强度：中")).toBeVisible();
    expect(within(candidates).getByText("经文摘要未提供").closest("[data-candidate-id]")).toHaveAttribute(
      "data-candidate-id",
      "candidate:n447:01:A01",
    );
  });

  it("announces empty Navigation and Step lists as status", () => {
    render(
      <>
        <ThemeChainNavigationList items={[]} selectedId={null} />
        <ThemeChainStepList steps={[]} selectedId={null} />
      </>,
    );

    const statuses = screen.getAllByRole("status");
    expect(statuses[0]).toHaveTextContent("No navigation items are available.");
    expect(statuses[1]).toHaveTextContent("No steps are available.");
  });

  it("passes the Error retry action through once without changing the supplied state", () => {
    const state = Object.freeze({
      kind: "error" as const,
      message: "Theme Chain could not be loaded.",
    });
    const onRetry = vi.fn();
    const { rerender } = render(
      <SharedThemeChainResearchView
        state={state}
        selectedNavigationItemId={null}
        selectedStepId={null}
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(state.message);
    const retryButton = screen.getByRole("button", { name: "Retry" });
    expect(retryButton).toHaveAttribute("type", "button");
    retryButton.focus();
    fireEvent.click(retryButton);

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("heading", { name: "Theme Chain research workspace" })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Theme Chain research workspace" })).toBeVisible();
    expect(retryButton).toHaveFocus();
    rerender(
      <SharedThemeChainResearchView
        state={{ kind: "loading", message: "Retrying…" }}
        selectedNavigationItemId={null}
        selectedStepId={null}
        onRetry={onRetry}
      />,
    );
    expect(screen.queryByRole("heading", { name: "Theme Chain research workspace" })).not.toBeInTheDocument();
    expect(state).toEqual({
      kind: "error",
      message: "Theme Chain could not be loaded.",
    });
  });

  it.each([
    ["loading", "Loading presentation…"],
    ["empty", "No presentation is available."],
    ["unavailable", "Presentation is unavailable."],
  ] as const)("preserves the %s state", (kind, message) => {
    render(
      <SharedThemeChainResearchView
        state={{ kind, message }}
        selectedNavigationItemId={null}
        selectedStepId={null}
      />,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("data-state", kind);
    expect(status).toHaveTextContent(message);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Retry" })).not.toBeInTheDocument();
  });

  it("shows each Badge and Metadata field's own provenance", () => {
    renderReady("native-bound");
    const summaryHeading = screen.getByRole("heading", { name: "native-bound summary" });
    const summary = summaryHeading.closest("header");
    if (!summary) throw new Error("Theme Chain summary header is missing.");
    fireEvent.click(within(summary).getByText("来源与元数据"));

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

  it("omits null Revision and Dataset values from a Native Badge provenance disclosure", () => {
    const base = createThemeChainPresentationFixture("chapter-pair");
    const nativeProvenance = base.disclosures.find(
      (disclosure) => disclosure.title === "Native Chapter Pair entry context",
    )?.provenance;
    if (!nativeProvenance) throw new Error("Native Chapter Pair provenance is missing.");

    const model = validateThemeChainPresentation({
      ...base,
      summary: {
        ...base.summary,
        badges: base.summary.badges.map((badge, index) => index === 0
          ? { ...badge, label: "Native badge", provenance: nativeProvenance }
          : badge),
      },
    });
    expect(nativeProvenance).toEqual({
      authority: "NATIVE",
      sourceId: "pair:fixture",
      revisionId: null,
      datasetId: null,
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );

    const disclosure = screen.getByText("Badge provenance: Native badge").closest("details");
    if (!disclosure) throw new Error("Native Badge provenance disclosure is missing.");
    fireEvent.click(within(disclosure).getByText("Badge provenance: Native badge"));
    expect(within(disclosure).getByText("NATIVE")).toBeVisible();
    expect(within(disclosure).getByText("pair:fixture")).toBeVisible();
    expect(within(disclosure).queryByText("Revision ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText("Dataset ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText(/^(null|undefined)$/i)).not.toBeInTheDocument();
  });

  it("omits null Revision and Dataset values from a Native Metadata provenance disclosure", () => {
    const base = createThemeChainPresentationFixture("chapter-pair");
    const nativeProvenance = base.disclosures.find(
      (disclosure) => disclosure.title === "Native Chapter Pair entry context",
    )?.provenance;
    if (!nativeProvenance) throw new Error("Native Chapter Pair provenance is missing.");

    const model = validateThemeChainPresentation({
      ...base,
      summary: {
        ...base.summary,
        metadata: base.summary.metadata.map((item, index) => index === 0
          ? {
              ...item,
              label: "Native metadata",
              value: "Native metadata value",
              provenance: nativeProvenance,
            }
          : item),
      },
    });
    expect(nativeProvenance).toEqual({
      authority: "NATIVE",
      sourceId: "pair:fixture",
      revisionId: null,
      datasetId: null,
    });
    render(
      <SharedThemeChainResearchView
        state={{ kind: "ready", model }}
        selectedNavigationItemId="navigation:fixture"
        selectedStepId="step:fixture"
      />,
    );
    fireEvent.click(screen.getByText("来源与元数据"));

    const disclosure = screen.getByText("Metadata provenance: Native metadata").closest("details");
    if (!disclosure) throw new Error("Native Metadata provenance disclosure is missing.");
    fireEvent.click(within(disclosure).getByText("Metadata provenance: Native metadata"));
    expect(within(disclosure).getByText("NATIVE")).toBeVisible();
    expect(within(disclosure).getByText("pair:fixture")).toBeVisible();
    expect(within(disclosure).queryByText("Revision ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText("Dataset ID")).not.toBeInTheDocument();
    expect(within(disclosure).queryByText(/^(null|undefined)$/i)).not.toBeInTheDocument();
  });

  it("uses stable navigation and Step IDs for selection callbacks", () => {
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();
    renderReady("reviewed", onSelectNavigationItem, onSelectStep);

    const navigationButton = screen.getByRole("button", { name: /Navigation title/ });
    expect(navigationButton).toHaveAttribute("data-navigation-item-id", "navigation:fixture");
    expect(navigationButton).toHaveAttribute("aria-current", "true");
    navigationButton.focus();
    expect(navigationButton).toHaveFocus();
    fireEvent.click(navigationButton);
    expect(navigationButton).toHaveFocus();
    expect(onSelectNavigationItem).toHaveBeenCalledExactlyOnceWith("navigation:fixture");

    const stepButton = screen.getByRole("button", { name: /Step 1\. Step title/ });
    expect(stepButton).toHaveAttribute("data-step-id", "step:fixture");
    expect(stepButton).toHaveAttribute("aria-current", "true");
    stepButton.focus();
    expect(stepButton).toHaveFocus();
    fireEvent.click(stepButton);
    expect(stepButton).toHaveFocus();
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
    fireEvent.click(screen.getByText("章节研究说明与结构"));
    fireEvent.click(screen.getByRole("tab", { name: "比较" }));
    expect(screen.getByRole("region", { name: "Structured comparison details" })).toBeVisible();
    expect(screen.getAllByText("Left subject")).toHaveLength(4);
    expect(screen.getAllByText("Right state change")).toHaveLength(4);
    expect(screen.getAllByText("Structured conclusion").length).toBeGreaterThan(0);
    expect(screen.getByRole("region", { name: "Member projections" })).toBeVisible();
    expect(screen.getByText("Left member content.")).toBeVisible();
    expect(screen.getByText("Right member content.")).toBeVisible();
    expect(screen.getByRole("region", { name: "Transitions" })).toBeVisible();
    expect(screen.getByText("Navigation authored detail.")).toBeVisible();
    expect(within(detail).queryByText("Comparison note")).not.toBeNull();
  });

  it("renders a self-transition twice with direction-qualified React keys", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const incomingTransition = {
      ...base.navigationItems[0]!.incomingTransitions[0]!,
      id: "transition:self",
      label: "Incoming transition instance",
      explanation: "Incoming explanation",
    };
    const outgoingTransition = {
      ...incomingTransition,
      label: "Outgoing transition instance",
      explanation: "Outgoing explanation",
    };
    expect(incomingTransition.id).toBe(outgoingTransition.id);
    const model = validateThemeChainPresentation({
      ...base,
      navigationItems: base.navigationItems.map((item, index) => index === 0
        ? {
            ...item,
            incomingTransitions: [incomingTransition],
            outgoingTransitions: [outgoingTransition],
          }
        : item),
    });
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});

    try {
      const { rerender } = render(
        <SharedThemeChainResearchView
          state={{ kind: "ready", model }}
          selectedNavigationItemId="navigation:fixture"
          selectedStepId="step:fixture"
        />,
      );
      fireEvent.click(screen.getByText("章节研究说明与结构"));

      const transitions = screen.getByRole("region", { name: "Transitions" });
      const items = within(transitions).getAllByRole("listitem");
      expect(items).toHaveLength(2);
      expect(items[0]).toHaveTextContent("Incoming transition instance");
      expect(items[1]).toHaveTextContent("Outgoing transition instance");
      expect(within(transitions).getByText(/Incoming transition instance/)).toBeVisible();
      expect(within(transitions).getByText(/Outgoing transition instance/)).toBeVisible();

      rerender(
        <SharedThemeChainResearchView
          state={{ kind: "ready", model }}
          selectedNavigationItemId="navigation:fixture"
          selectedStepId="step:fixture"
        />,
      );

      const rerenderedTransitions = screen.getByRole("region", { name: "Transitions" });
      const rerenderedItems = within(rerenderedTransitions).getAllByRole("listitem");
      expect(rerenderedItems).toHaveLength(2);
      expect(rerenderedItems[0]).toHaveTextContent("Incoming transition instance");
      expect(rerenderedItems[1]).toHaveTextContent("Outgoing transition instance");

      const duplicateKeyCalls = consoleError.mock.calls.filter((call) => {
        const message = call.map((value) => String(value)).join(" ");
        return message.includes("same key") || message.includes("Encountered two children");
      });
      expect(duplicateKeyCalls).toEqual([]);
    } finally {
      consoleError.mockRestore();
    }
  });

  it("preserves all Branch kinds and treats counterevidence as a warning, not an error", () => {
    const onSelectNavigationItem = vi.fn();
    const onSelectStep = vi.fn();
    renderReady("native-unbound", onSelectNavigationItem, onSelectStep);
    fireEvent.click(screen.getByText("章节研究说明与结构"));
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

