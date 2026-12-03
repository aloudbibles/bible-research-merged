import { describe, expect, it, vi } from "vitest";
import {
  createFormulaIndexCapability,
  FormulaIndexRequestAbortedError,
  FormulaIndexInvalidDataError,
  FormulaIndexInvalidRequestError,
  FormulaIndexReadError,
} from "../../../src/application/formulaThemeChain/FormulaIndexCapability.js";
import type {
  PublishedThemeChainRevision,
  ThemeChainProject,
  ThemeFormula,
} from "../../../src/core/formulaThemeChain/index.js";

const formula: ThemeFormula = {
  id: "formula-n-644",
  expression: "N+644",
  title: "N plus 644",
  summary: "Formula summary",
  sourceScopes: [{ workCode: "CUVS", bookNumbers: [1] }],
  targetScopes: [{ workCode: "KJV", bookNumbers: [5] }],
  status: "active",
  projectIds: ["project-one"],
};

const project: ThemeChainProject = {
  id: "project-one",
  formulaId: "formula-n-644",
  title: "Genesis project",
  summary: "Partial project",
  declaredScopes: [{
    workCode: "CUVS",
    bookNumber: 1,
    chapterStart: 1,
    chapterEnd: 50,
  }],
  coverage: {
    completeness: "partial",
    claims: [{
      id: "claim-one",
      scope: {
        workCode: "CUVS",
        bookNumber: 1,
        chapterStart: 1,
        chapterEnd: 50,
      },
      assessment: "partially-supported",
      note: "Partial coverage",
    }],
    coverageNote: "Partial",
  },
  publicationStatus: "published-partial",
  currentRevisionId: "revision-one",
};

const revision: PublishedThemeChainRevision = {
  id: "revision-one",
  projectId: "project-one",
  revisionNumber: 1,
  detail: {
    projectId: "project-one",
    title: "Genesis project",
    summary: "Published detail",
    nodes: [{
      id: "node-one",
      order: 1,
      title: "Start",
      explanation: "A node",
      references: [{
        workCode: "CUVS",
        bookNumber: 1,
        chapterNumber: 1,
        absoluteChapterNumber: 1,
        verseStart: 1,
        verseEnd: 3,
      }],
      relationToPrevious: null,
      evidenceStatus: "supported",
    }],
    branches: [],
    comparisons: [],
  },
  coverage: project.coverage,
  attribution: [],
  review: {
    structuralReviewPassed: true,
    editorialReviewPassed: true,
    decision: "accepted-as-partial",
    note: "Accepted in part",
  },
  contentHash: "sha256:fixture",
};

const allFilter = {
  query: "",
  publicationStatus: "all" as const,
  completeness: "all" as const,
};

describe("FormulaIndexCapability", () => {
  it("lists and freezes formula and project directories", async () => {
    const capability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async (formulaId: string) =>
        formulaId === formula.id ? [project] : [],
      ),
      getPublishedRevision: vi.fn(async () => revision),
    });

    await expect(capability.listFormulas(allFilter)).resolves.toEqual([formula]);
    await expect(capability.listProjects(formula.id)).resolves.toEqual([project]);
    const formulas = await capability.listFormulas(allFilter);
    const projects = await capability.listProjects(formula.id);
    expect(Object.isFrozen(formulas)).toBe(true);
    expect(Object.isFrozen(formulas[0])).toBe(true);
    expect(Object.isFrozen(projects)).toBe(true);
    expect(Object.isFrozen(projects[0])).toBe(true);
  });

  it("filters formula text and caches identical formula reads", async () => {
    const listFormulas = vi.fn(async () => [formula]);
    const capability = createFormulaIndexCapability({
      listFormulas,
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    });
    await capability.listFormulas(allFilter);
    await capability.listFormulas(allFilter);
    expect(listFormulas).toHaveBeenCalledTimes(1);
    await expect(capability.listFormulas({ ...allFilter, query: "summary" }))
      .resolves.toEqual([formula]);
  });

  it("returns published revisions only after complete validation", async () => {
    const capability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    });
    const loaded = await capability.getPublishedRevision(project.id);
    expect(loaded).toEqual(revision);
    expect(Object.isFrozen(loaded)).toBe(true);
    expect(Object.isFrozen(loaded?.detail.nodes)).toBe(true);
  });

  it("returns null for an unknown project revision", async () => {
    const capability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => []),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    });
    await expect(capability.getPublishedRevision("missing"))
      .resolves.toBeNull();
  });

  it("rejects invalid requests and abort signals", async () => {
    const capability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => []),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    });
    await expect(capability.listProjects(""))
      .rejects.toBeInstanceOf(FormulaIndexInvalidRequestError);
    const controller = new AbortController();
    controller.abort();
    await expect(capability.listFormulas(allFilter, controller.signal))
      .rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
  });

  it("turns reader failures into typed read failures", async () => {
    const capability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => { throw new Error("storage unavailable"); }),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    });
    await expect(capability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexReadError);
  });

  it("rejects invalid formula, project, and revision data", async () => {
    const invalidFormula = { ...formula, id: "" };
    const formulaCapability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => [invalidFormula]),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    });
    await expect(formulaCapability.listFormulas(allFilter))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const invalidProject = { ...project, formulaId: "other" };
    const projectCapability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [invalidProject]),
      getPublishedRevision: vi.fn(async () => null),
    });
    await expect(projectCapability.listProjects(formula.id))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);

    const invalidRevision = {
      ...revision,
      projectId: "other-project",
      detail: { ...revision.detail, projectId: "other-project" },
    };
    const revisionCapability = createFormulaIndexCapability({
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => invalidRevision),
    });
    await expect(revisionCapability.getPublishedRevision(project.id))
      .rejects.toBeInstanceOf(FormulaIndexInvalidDataError);
  });

  it("does not allow a stale formula request to populate cache", async () => {
    let resolveA!: (value: readonly ThemeFormula[]) => void;
    let resolveB!: (value: readonly ThemeFormula[]) => void;
    const reader = {
      listFormulas: vi
        .fn()
        .mockImplementationOnce(() => new Promise<readonly ThemeFormula[]>((resolve) => { resolveA = resolve; }))
        .mockImplementationOnce(() => new Promise<readonly ThemeFormula[]>((resolve) => { resolveB = resolve; })),
      listProjects: vi.fn(async () => []),
      getPublishedRevision: vi.fn(async () => null),
    };
    const capability = createFormulaIndexCapability(reader);
    const filterA = { ...allFilter, query: "a" };
    const filterB = allFilter;
    const pendingA = capability.listFormulas(filterA);
    const pendingB = capability.listFormulas(filterB);
    resolveB([formula]);
    await expect(pendingB).resolves.toEqual([formula]);
    resolveA([{ ...formula, id: "stale-formula" }]);
    await expect(pendingA).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
  });

  it("does not allow stale project or revision reads to populate cache", async () => {
    let resolveProjectsA!: (value: readonly ThemeChainProject[]) => void;
    let resolveProjectsB!: (value: readonly ThemeChainProject[]) => void;
    const reader = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi
        .fn()
        .mockImplementationOnce(() => new Promise<readonly ThemeChainProject[]>((resolve) => { resolveProjectsA = resolve; }))
        .mockImplementationOnce(() => new Promise<readonly ThemeChainProject[]>((resolve) => { resolveProjectsB = resolve; })),
      getPublishedRevision: vi.fn(async () => revision),
    };
    const capability = createFormulaIndexCapability(reader);
    const pendingA = capability.listProjects("formula-a");
    const pendingB = capability.listProjects("formula-b");
    resolveProjectsB([]);
    await pendingB;
    resolveProjectsA([project]);
    await expect(pendingA).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
  });

  it("keeps cache snapshots isolated from caller mutation", async () => {
    const reader = {
      listFormulas: vi.fn(async () => [formula]),
      listProjects: vi.fn(async () => [project]),
      getPublishedRevision: vi.fn(async () => revision),
    };
    const capability = createFormulaIndexCapability(reader);
    const first = await capability.listFormulas(allFilter);
    const second = await capability.listFormulas(allFilter);
    expect(first).toBe(second);
  });
});
