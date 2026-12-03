import { describe, expect, it, vi } from "vitest";
import {
  createFormulaIndexCapability,
  FormulaIndexFormulaNotFoundError,
  FormulaIndexInvalidDataError,
  FormulaIndexInvalidRequestError,
  FormulaIndexMissingRevisionError,
  FormulaIndexNoPublishedRevisionError,
  FormulaIndexProjectNotFoundError,
  FormulaIndexReadError,
  FormulaIndexRequestAbortedError,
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

function createReader(overrides: {
  readonly formulas?: readonly ThemeFormula[];
  readonly projects?: Readonly<Record<string, readonly ThemeChainProject[]>>;
  readonly revisions?: Readonly<Record<string, PublishedThemeChainRevision | null>>;
  readonly listFormulas?: () => Promise<readonly ThemeFormula[]>;
  readonly listProjects?: (formulaId: string) => Promise<readonly ThemeChainProject[]>;
  readonly getPublishedRevision?: (projectId: string) => Promise<PublishedThemeChainRevision | null>;
} = {}) {
  return {
    listFormulas: overrides.listFormulas ??
      vi.fn(async () => overrides.formulas ?? [formula]),
    listProjects: overrides.listProjects ??
      vi.fn(async (formulaId: string) =>
        overrides.projects?.[formulaId] ??
        (formulaId === formula.id ? (overrides.projects?.[formulaId] ?? [project]) : []),
      ),
    getPublishedRevision: overrides.getPublishedRevision ??
      vi.fn(async (projectId: string) =>
        overrides.revisions?.[projectId] ??
        (projectId === project.id ? revision : null),
      ),
  };
}

describe("FormulaIndexCapability trust boundary", () => {
  it("uses raw Source data and applies publication and completeness filters in the Capability", async () => {
    const reader = createReader();
    const capability = createFormulaIndexCapability(reader);

    await expect(capability.listFormulas(allFilter))
      .resolves.toEqual([formula]);
    await expect(capability.listFormulas({
      query: "",
      publicationStatus: "published-partial",
      completeness: "partial",
    })).resolves.toEqual([formula]);
    await expect(capability.listFormulas({
      query: "",
      publicationStatus: "published-complete",
      completeness: "complete",
    })).resolves.toEqual([]);
  });

  it("normalizes query and filter cache keys", async () => {
    const reader = createReader();
    const capability = createFormulaIndexCapability(reader);

    await capability.listFormulas(allFilter);
    await capability.listFormulas({
      query: "   ",
      publicationStatus: "all",
      completeness: "all",
    });
    await expect(capability.listFormulas({
      ...allFilter,
      query: "N+644",
    })).resolves.toEqual([formula]);
    expect(reader.listFormulas).toHaveBeenCalledTimes(1);
  });

  it("orders formulas and projects deterministically", async () => {
    const secondFormula = {
      ...formula,
      id: "formula-n-737",
      expression: "N+737",
      title: "N plus 737",
      projectIds: ["project-z", "project-a"],
    };
    const projectA = { ...project, id: "project-a", formulaId: secondFormula.id, title: "Alpha" };
    const projectZ = { ...project, id: "project-z", formulaId: secondFormula.id, title: "Zulu" };
    const reader = createReader({
      formulas: [secondFormula, formula],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [projectZ, projectA],
      },
    });
    const capability = createFormulaIndexCapability(reader);

    await expect(capability.listFormulas(allFilter)).resolves.toEqual([formula, secondFormula]);
    await expect(capability.listProjects(secondFormula.id)).resolves.toEqual([projectA, projectZ]);
  });

  it("distinguishes unknown Formula, Formula with no Projects, and unknown Project", async () => {
    const emptyFormula = { ...formula, id: "empty-formula", projectIds: [] };
    const reader = createReader({
      formulas: [formula, emptyFormula],
      projects: { [formula.id]: [project], [emptyFormula.id]: [] },
    });
    const capability = createFormulaIndexCapability(reader);

    await expect(capability.listProjects("missing")).rejects.toBeInstanceOf(
      FormulaIndexFormulaNotFoundError,
    );
    await expect(capability.listProjects(emptyFormula.id)).resolves.toEqual([]);
    await expect(capability.getPublishedRevision("missing-project")).rejects.toBeInstanceOf(
      FormulaIndexProjectNotFoundError,
    );
  });

  it("distinguishes no published Revision and a declared missing Revision", async () => {
    const noRevisionFormula = {
      ...formula,
      id: "no-revision-formula",
      projectIds: ["no-revision"],
    };
    const missingRevisionFormula = {
      ...formula,
      id: "missing-revision-formula",
      projectIds: ["missing-revision"],
    };
    const noRevisionProject = {
      ...project,
      id: "no-revision",
      formulaId: noRevisionFormula.id,
      currentRevisionId: null,
    };
    const missingRevisionProject = {
      ...project,
      id: "missing-revision",
      formulaId: missingRevisionFormula.id,
      currentRevisionId: "missing-revision-id",
    };
    const reader = createReader({
      formulas: [noRevisionFormula, missingRevisionFormula],
      projects: {
        [noRevisionFormula.id]: [noRevisionProject],
        [missingRevisionFormula.id]: [missingRevisionProject],
      },
      revisions: {},
    });
    const capability = createFormulaIndexCapability(reader);

    await expect(capability.getPublishedRevision(noRevisionProject.id)).rejects.toBeInstanceOf(
      FormulaIndexNoPublishedRevisionError,
    );
    await expect(capability.getPublishedRevision(missingRevisionProject.id)).rejects.toBeInstanceOf(
      FormulaIndexMissingRevisionError,
    );
  });

  it("validates a complete Formula/Project/Revision Bundle before returning", async () => {
    const mismatchRevision = {
      ...revision,
      projectId: "different-project",
      detail: { ...revision.detail, projectId: "different-project" },
    };
    const capability = createFormulaIndexCapability(createReader({
      revisions: { [project.id]: mismatchRevision },
    }));

    await expect(capability.getPublishedRevision(project.id)).rejects.toBeInstanceOf(
      FormulaIndexInvalidDataError,
    );
  });

  it("preserves structured Core validation issues in invalid-data failures", async () => {
    const invalidRevision = {
      ...revision,
      detail: {
        ...revision.detail,
        nodes: [{
          ...revision.detail.nodes[0],
          order: 0,
        }],
      },
    };
    const capability = createFormulaIndexCapability(createReader({
      revisions: { [project.id]: invalidRevision },
    }));

    try {
      await capability.getPublishedRevision(project.id);
      throw new Error("Expected invalid-data failure.");
    } catch (error) {
      expect(error).toBeInstanceOf(FormulaIndexInvalidDataError);
      expect((error as FormulaIndexInvalidDataError).issues.length).toBeGreaterThan(0);
      expect((error as FormulaIndexInvalidDataError).issues[0]).toHaveProperty("code");
      expect(Object.isFrozen((error as FormulaIndexInvalidDataError).issues)).toBe(true);
    }
  });

  it("validates complete Formula and Project directory consistency", async () => {
    const inconsistentFormula = { ...formula, projectIds: ["different-project"] };
    const capability = createFormulaIndexCapability(createReader({
      formulas: [inconsistentFormula],
      projects: { [inconsistentFormula.id]: [project] },
    }));

    await expect(capability.listProjects(inconsistentFormula.id)).rejects.toBeInstanceOf(
      FormulaIndexInvalidDataError,
    );
  });

  it("deduplicates in-flight reads per key and caches successful formula reads", async () => {
    let resolve!: (value: readonly ThemeFormula[]) => void;
    const listFormulas = vi.fn(() =>
      new Promise<readonly ThemeFormula[]>((promiseResolve) => { resolve = promiseResolve; }),
    );
    const capability = createFormulaIndexCapability(createReader({ listFormulas }));

    const first = capability.listFormulas(allFilter);
    const second = capability.listFormulas(allFilter);
    expect(listFormulas).toHaveBeenCalledTimes(1);
    resolve([formula]);
    await expect(first).resolves.toEqual([formula]);
    await expect(second).resolves.toEqual([formula]);
    await capability.listFormulas(allFilter);
    expect(listFormulas).toHaveBeenCalledTimes(1);
  });

  it("does not cache failed or invalid reads", async () => {
    const failedReader = createReader({
      listFormulas: vi.fn(async () => { throw new Error("secret storage detail"); }),
    });
    const failedCapability = createFormulaIndexCapability(failedReader);
    await expect(failedCapability.listFormulas(allFilter)).rejects.toBeInstanceOf(
      FormulaIndexReadError,
    );
    try {
      await failedCapability.listFormulas(allFilter);
    } catch (error) {
      expect(error).toBeInstanceOf(FormulaIndexReadError);
      expect((error as Error).message).toBe("Formula index data could not be read.");
      expect((error as Error).message).not.toContain("secret");
    }

    const invalidReader = createReader({ formulas: [{ ...formula, id: "" }] });
    const invalidCapability = createFormulaIndexCapability(invalidReader);
    await expect(invalidCapability.listFormulas(allFilter)).rejects.toBeInstanceOf(
      FormulaIndexInvalidDataError,
    );
    await expect(invalidCapability.listFormulas(allFilter)).rejects.toBeInstanceOf(
      FormulaIndexInvalidDataError,
    );
  });

  it("aborts promptly and does not populate caches", async () => {
    let resolve!: (value: readonly ThemeFormula[]) => void;
    const reader = createReader({
      listFormulas: vi.fn(() => new Promise<readonly ThemeFormula[]>((promiseResolve) => {
        resolve = promiseResolve;
      })),
    });
    const capability = createFormulaIndexCapability(reader);
    const controller = new AbortController();
    const pending = capability.listFormulas(allFilter, controller.signal);
    controller.abort();
    resolve([formula]);
    await expect(pending).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
  });

  it("rejects invalid requests and Source exceptions without public Source details", async () => {
    const capability = createFormulaIndexCapability(createReader({
      listProjects: vi.fn(async () => { throw new Error("DATABASE_PASSWORD=secret"); }),
    }));
    await expect(capability.listProjects("")).rejects.toBeInstanceOf(
      FormulaIndexInvalidRequestError,
    );
    await expect(capability.listProjects(formula.id)).rejects.toBeInstanceOf(
      FormulaIndexReadError,
    );
  });

  it("keeps all returned Formula, Project and Revision values immutable", async () => {
    const capability = createFormulaIndexCapability(createReader());
    const formulas = await capability.listFormulas(allFilter);
    const projects = await capability.listProjects(formula.id);
    const loadedRevision = await capability.getPublishedRevision(project.id);

    expect(Object.isFrozen(formulas)).toBe(true);
    expect(Object.isFrozen(formulas[0])).toBe(true);
    expect(Object.isFrozen(projects)).toBe(true);
    expect(Object.isFrozen(projects[0])).toBe(true);
    expect(Object.isFrozen(loadedRevision)).toBe(true);
    expect(Object.isFrozen(loadedRevision?.detail.nodes)).toBe(true);
  });

  it("owns cache state locally per capability instance", async () => {
    const reader = createReader();
    const first = createFormulaIndexCapability(reader);
    const second = createFormulaIndexCapability(reader);

    await first.listFormulas(allFilter);
    await second.listFormulas(allFilter);
    expect(reader.listFormulas).toHaveBeenCalledTimes(2);
  });

  it("does not expose Scripture preview capability", () => {
    expect(createFormulaIndexCapability(createReader())).not.toHaveProperty("loadChapter");
  });
});
