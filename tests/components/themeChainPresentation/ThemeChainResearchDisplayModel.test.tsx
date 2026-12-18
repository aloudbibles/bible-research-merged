// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, describe, expect, it } from "vitest";
import {
  toResearchDisplayItem,
  validateThemeChainPresentation,
} from "../../../src/application/themeChainPresentation/index.js";
import {
  ThemeChainResearchItemCard,
  ThemeChainResearchItemList,
} from "../../../src/features/themeChainPresentation/ThemeChainResearchItemList.js";
import { ThemeChainResearchDetail } from "../../../src/features/themeChainPresentation/ThemeChainResearchDetail.js";
import { createThemeChainPresentationFixture } from "../../fixtures/themeChainPresentation/presentationFixtures.js";

afterEach(cleanup);

function candidateFixture() {
  const base = createThemeChainPresentationFixture("reviewed");
  return {
    id: "candidate:n447:01:A01",
    candidateNumber: "A01",
    chapterThemeId: base.navigationItems[0]!.id,
    status: "候选（未确认）",
    candidateClass: "RESEARCH_CANDIDATE",
    formalStepClass: "NOT_A_FORMAL_STEP",
    sourceReference: "N447-1-A01",
    sourceRecordId: "N447-01",
    researchQuestion: "百姓是否真正认识自己的主？",
    scriptureAObservation: "百姓是否真正认识自己的主？",
    scriptureBObservation: "离乡、摩押生活、听闻耶和华赐粮",
    evidenceNature: "叙述者事实、人物言语、神的直接行动、研究者推论",
    scriptureGroups: [],
    evidenceStrength: "中",
    observations: ["观察 A", "观察 B"],
    counterevidence: ["反证甲"],
    limitations: ["待核查乙"],
    provenance: base.summary.provenance,
    extensionJson: {
      rawFields: {
        经文A: "赛1:2–3",
        经文B: "得1:1–6",
      },
    },
  };
}

describe("Unified Theme Chain research display model", () => {
  it("DISPLAY-01 maps a formal Step to the unified Display Item", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    const step = model.navigationItems[0]!.steps[0]!;
    const item = toResearchDisplayItem(step);
    expect(item.kind).toBe("step");
    expect(item.id).toBe(step.id);
    expect(item.source).toEqual({ kind: "step", step });
  });

  it("DISPLAY-02 maps a Candidate to the unified Display Item", () => {
    const candidate = candidateFixture();
    const item = toResearchDisplayItem(candidate);
    expect(item.kind).toBe("candidate");
    expect(item.id).toBe(candidate.id);
    expect(item.source).toEqual({ kind: "candidate", candidate });
  });

  it("DISPLAY-03 uses one card component and one card JSX for Step and Candidate", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    const step = toResearchDisplayItem(model.navigationItems[0]!.steps[0]!);
    const candidate = toResearchDisplayItem(candidateFixture());
    const onStep = () => undefined;
    const onCandidate = () => undefined;
    const { rerender } = render(
      <ThemeChainResearchItemCard item={step} selected={false} onSelect={onStep} />,
    );
    expect(screen.getByText("Step 1.")).toBeVisible();
    rerender(
      <ThemeChainResearchItemCard item={candidate} selected={false} onSelect={onCandidate} />,
    );
    expect(screen.getByText("A01")).toBeVisible();
    expect(screen.getByText("研究状态：候选")).toBeVisible();
  });

  it("DISPLAY-04 uses one detail article and fixed section order for both kinds", () => {
    const model = createThemeChainPresentationFixture("reviewed");
    const step = model.navigationItems[0]!.steps[0]!;
    const candidate = candidateFixture();
    const { rerender } = render(
      <ThemeChainResearchDetail item={toResearchDisplayItem(step)} />,
    );
    expect(screen.getByRole("article")).toHaveAttribute("data-research-kind", "step");
    rerender(
      <ThemeChainResearchDetail item={toResearchDisplayItem(candidate)} />,
    );
    const article = screen.getByRole("article");
    expect(article).toHaveAttribute("data-research-kind", "candidate");
    expect(within(article).getByRole("heading", { name: "A01" })).toBeVisible();
    expect(within(article).getByRole("heading", { name: "研究焦点/问题" })).toBeVisible();
    expect(within(article).getAllByText("百姓是否真正认识自己的主？")).toHaveLength(1);
  });

  it("DISPLAY-05 and DISPLAY-06 preserve Candidate identity without upgrading it", () => {
    const candidate = candidateFixture();
    const item = toResearchDisplayItem(candidate);
    expect(item.kind).toBe("candidate");
    expect(item.source.candidate.candidateClass).toBe("RESEARCH_CANDIDATE");
    expect(item.source.candidate.formalStepClass).toBe("NOT_A_FORMAL_STEP");
  });

  it("DISPLAY-07 through DISPLAY-10 preserve Scripture summary, observations, evidence and limitations", () => {
    const candidate = candidateFixture();
    const item = toResearchDisplayItem(candidate);
    expect(item.scriptureSummary).toBe("经文A：赛1:2–3；经文B：得1:1–6");
    expect(item.observations).toContain("观察 A");
    expect(item.observations).not.toContain("离乡、摩押生活、听闻耶和华赐粮");
    expect(item.scriptureBObservation).toBe("离乡、摩押生活、听闻耶和华赐粮");
    expect(item.evidenceStrength).toBe("中");
    expect(item.evidenceNature).toContain("人物言语");
    expect(item.counterevidence).toEqual(["反证甲"]);
    expect(item.limitations).toEqual(["待核查乙"]);
  });

  it("DISPLAY-07A places Candidate A/B observations beneath their matching Scripture groups", () => {
    const candidate = candidateFixture();
    candidate.scriptureGroups = [
      {
        id: "candidate:n447:01:A01:a",
        label: "经文A",
        provenance: candidate.provenance,
        passages: [],
      },
      {
        id: "candidate:n447:01:A01:b",
        label: "经文B",
        provenance: candidate.provenance,
        passages: [],
      },
    ];
    render(<ThemeChainResearchDetail item={toResearchDisplayItem(candidate)} />);
    const article = screen.getByRole("article");
    expect(within(article).getAllByText("百姓是否真正认识自己的主？")).toHaveLength(1);
    expect(within(article).getByText("离乡、摩押生活、听闻耶和华赐粮")).toBeVisible();
  });

  it("DISPLAY-11 keeps ordinary source and navigation metadata collapsed", () => {
    const candidate = candidateFixture();
    render(<ThemeChainResearchDetail item={toResearchDisplayItem(candidate)} />);
    const article = screen.getByRole("article");
    const metadata = within(article).getByText("来源元数据").closest("details");
    expect(metadata).not.toBeNull();
    expect(metadata).not.toHaveAttribute("open");
  });

  it("DISPLAY-12 renders N+644 formal Steps through the shared list", () => {
    const model = createThemeChainPresentationFixture("chapter-pair");
    render(
      <ThemeChainResearchItemList
        steps={model.navigationItems[0]!.steps}
        candidates={[]}
        selectedStepId={model.navigationItems[0]!.steps[0]!.id}
        selectedCandidateId={null}
      />,
    );
    expect(screen.getByText("Step 1.")).toBeVisible();
  });

  it("DISPLAY-13 and DISPLAY-14 preserve N+737 and N+447 list identities", () => {
    const base = createThemeChainPresentationFixture("reviewed");
    const candidate = candidateFixture();
    const n737Model = validateThemeChainPresentation({
      ...base,
      researchCandidates: [],
    });
    render(
      <ThemeChainResearchItemList
        steps={n737Model.navigationItems.flatMap((item) => item.steps)}
        candidates={[candidate]}
        selectedStepId={n737Model.navigationItems[0]!.steps[0]!.id}
        selectedCandidateId={candidate.id}
      />,
    );
    expect(screen.getByText("A01")).toBeVisible();
  });
});
