import { describe, expect, it, vi } from "vitest";
import {
  createFormulaIndexCapability,
  FormulaIndexFormulaNotFoundError,
  FormulaIndexInvalidDataError,
  FormulaIndexInvalidRequestError,
  FormulaIndexMissingRevisionError,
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

  it("requires publication and completeness filters to match one Project", async () => {
    const anotherProject = {
      ...project,
      id: "project-two",
      title: "Complete exploratory project",
      currentRevisionId: null,
      publicationStatus: "exploratory" as const,
      coverage: {
        ...project.coverage,
        completeness: "complete" as const,
      },
    };
    const formulaWithTwoProjects = {
      ...formula,
      projectIds: [project.id, anotherProject.id],
    };
    const capability = createFormulaIndexCapability(createReader({
      formulas: [formulaWithTwoProjects],
      projects: {
        [formulaWithTwoProjects.id]: [project, anotherProject],
      },
    }));

    await expect(capability.listFormulas({
      query: "",
      publicationStatus: "published-partial",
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
      expression: "N+10",
      title: "N plus 10",
      projectIds: ["project-z", "project-a"],
    };
    const thirdFormula = {
      ...formula,
      id: "formula-n-2",
      expression: "N+2",
      title: "N plus 2",
      projectIds: [],
    };
    const projectA = { ...project, id: "project-a", formulaId: secondFormula.id, title: "Alpha" };
    const projectZ = { ...project, id: "project-z", formulaId: secondFormula.id, title: "Zulu" };
    const reader = createReader({
      formulas: [secondFormula, formula, thirdFormula],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [projectZ, projectA],
        [thirdFormula.id]: [],
      },
    });
    const capability = createFormulaIndexCapability(reader);

    await expect(capability.listFormulas(allFilter)).resolves.toEqual([
      thirdFormula,
      secondFormula,
      formula,
    ]);
    await expect(capability.listProjects(secondFormula.id)).resolves.toEqual([projectZ, projectA]);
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

    await expect(capability.getPublishedRevision(noRevisionProject.id)).resolves.toBeNull();
    expect(reader.getPublishedRevision).not.toHaveBeenCalled();
    await expect(capability.getPublishedRevision(missingRevisionProject.id)).rejects.toBeInstanceOf(
      FormulaIndexMissingRevisionError,
    );
  });

  it("reports Revision ID, Revision Project ID, and Detail Project ID mismatches separately", async () => {
    const mismatchCases = [
      {
        revision: { ...revision, id: "other-revision" },
        code: "revision.idMismatch",
        path: "revision.id",
      },
      {
        revision: { ...revision, projectId: "other-project" },
        code: "revision.projectMismatch",
        path: "revision.projectId",
      },
      {
        revision: {
          ...revision,
          detail: { ...revision.detail, projectId: "other-project" },
        },
        code: "revision.detailProjectMismatch",
        path: "revision.detail.projectId",
      },
    ] as const;

    for (const mismatchCase of mismatchCases) {
      const capability = createFormulaIndexCapability(createReader({
        revisions: { [project.id]: mismatchCase.revision },
      }));
      await expect(capability.getPublishedRevision(project.id)).rejects.toMatchObject({
        kind: "invalid-data",
        issues: [expect.objectContaining({
          code: mismatchCase.code,
          path: mismatchCase.path,
        })],
      });
    }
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

  it("keeps same-key Project reads shared and deterministic", async () => {
    let resolve!: (value: readonly ThemeChainProject[]) => void;
    let markStarted!: () => void;
    const started = new Promise<void>((done) => { markStarted = done; });
    const listProjects = vi.fn(() => new Promise<readonly ThemeChainProject[]>((done) => {
      resolve = done;
      markStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({ listProjects }));

    const first = capability.listProjects(formula.id);
    const second = capability.listProjects(formula.id);
    await started;
    expect(listProjects).toHaveBeenCalledTimes(1);
    resolve([project]);
    const [firstResult, secondResult] = await Promise.all([first, second]);
    expect(firstResult).toEqual([project]);
    expect(secondResult).toEqual(firstResult);
    await capability.listProjects(formula.id);
    expect(listProjects).toHaveBeenCalledTimes(1);
  });

  it("shares same-key published Revision reads and caches only the validated result", async () => {
    let resolve!: (value: PublishedThemeChainRevision) => void;
    let markStarted!: () => void;
    const started = new Promise<void>((done) => { markStarted = done; });
    const getPublishedRevision = vi.fn(() =>
      new Promise<PublishedThemeChainRevision>((done) => {
        resolve = done;
        markStarted();
      }),
    );
    const capability = createFormulaIndexCapability(createReader({
      getPublishedRevision,
    }));

    const first = capability.getPublishedRevision(project.id);
    const second = capability.getPublishedRevision(project.id);
    await started;
    expect(getPublishedRevision).toHaveBeenCalledTimes(1);
    resolve(revision);
    const [firstResult, secondResult] = await Promise.all([first, second]);
    expect(firstResult).toEqual(revision);
    expect(secondResult).toEqual(firstResult);
    await capability.getPublishedRevision(project.id);
    expect(getPublishedRevision).toHaveBeenCalledTimes(1);
  });

  it("runs distinct Formula and Project keys concurrently without superseding results", async () => {
    const secondFormula: ThemeFormula = {
      ...formula,
      id: "formula-two",
      expression: "N+2",
      projectIds: ["project-two"],
    };
    const secondProject: ThemeChainProject = {
      ...project,
      id: "project-two",
      formulaId: secondFormula.id,
      title: "Second project",
      currentRevisionId: "revision-two",
    };
    const pending = new Map<string, (projects: readonly ThemeChainProject[]) => void>();
    let markBothStarted!: () => void;
    const bothStarted = new Promise<void>((done) => { markBothStarted = done; });
    const listProjects = vi.fn((formulaId: string) =>
      new Promise<readonly ThemeChainProject[]>((resolve) => {
        pending.set(formulaId, resolve);
        if (pending.size === 2) markBothStarted();
      }),
    );
    const capability = createFormulaIndexCapability(createReader({
      formulas: [formula, secondFormula],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [secondProject],
      },
      listProjects,
    }));

    const first = capability.listProjects(formula.id);
    const second = capability.listProjects(secondFormula.id);
    await bothStarted;
    expect(listProjects).toHaveBeenCalledTimes(2);
    pending.get(secondFormula.id)?.([secondProject]);
    pending.get(formula.id)?.([project]);
    await expect(Promise.all([first, second])).resolves.toEqual([
      [project],
      [secondProject],
    ]);

    let resolveRevisionOne!: (value: PublishedThemeChainRevision) => void;
    let resolveRevisionTwo!: (value: PublishedThemeChainRevision) => void;
    let markBothRevisionsStarted!: () => void;
    const bothRevisionsStarted = new Promise<void>((done) => {
      markBothRevisionsStarted = done;
    });
    const revisionCalls = new Set<string>();
    const secondRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-two",
      projectId: secondProject.id,
      detail: { ...revision.detail, projectId: secondProject.id },
      coverage: secondProject.coverage,
    };
    const getPublishedRevision = vi.fn((projectId: string) =>
      new Promise<PublishedThemeChainRevision>((resolve) => {
        if (projectId === project.id) resolveRevisionOne = resolve;
        if (projectId === secondProject.id) resolveRevisionTwo = resolve;
        revisionCalls.add(projectId);
        if (revisionCalls.size === 2) markBothRevisionsStarted();
      }),
    );
    const revisionCapability = createFormulaIndexCapability(createReader({
      formulas: [formula, secondFormula],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [secondProject],
      },
      revisions: {
        [project.id]: revision,
        [secondProject.id]: secondRevision,
      },
      listProjects: vi.fn(async (formulaId) =>
        formulaId === formula.id ? [project] : [secondProject],
      ),
      getPublishedRevision,
    }));
    const firstRevision = revisionCapability.getPublishedRevision(project.id);
    const secondRevisionRead = revisionCapability.getPublishedRevision(secondProject.id);
    await bothRevisionsStarted;
    resolveRevisionTwo(secondRevision);
    resolveRevisionOne(revision);
    await expect(Promise.all([firstRevision, secondRevisionRead])).resolves.toEqual([
      revision,
      secondRevision,
    ]);
  });

  it("does not cache failed or invalid reads", async () => {
    const failingListFormulas = vi.fn()
      .mockRejectedValueOnce(new Error("secret storage detail"))
      .mockResolvedValue([formula]);
    const failedReader = createReader({ listFormulas: failingListFormulas });
    const failedCapability = createFormulaIndexCapability(failedReader);
    await expect(failedCapability.listFormulas(allFilter)).rejects.toMatchObject({
      kind: "read-failure",
      message: "Formula index data could not be read.",
    });
    await expect(failedCapability.listFormulas(allFilter)).resolves.toEqual([formula]);
    expect(failingListFormulas).toHaveBeenCalledTimes(2);

    const invalidListFormulas = vi.fn()
      .mockResolvedValueOnce([{ ...formula, id: "" }])
      .mockResolvedValue([formula]);
    const invalidReader = createReader({ listFormulas: invalidListFormulas });
    const invalidCapability = createFormulaIndexCapability(invalidReader);
    await expect(invalidCapability.listFormulas(allFilter)).rejects.toBeInstanceOf(
      FormulaIndexInvalidDataError,
    );
    await expect(invalidCapability.listFormulas(allFilter)).resolves.toEqual([formula]);
    expect(invalidListFormulas).toHaveBeenCalledTimes(2);

    const invalidProjects = vi.fn()
      .mockResolvedValueOnce([{ ...project, formulaId: "another-formula" }])
      .mockResolvedValue([project]);
    const projectCapability = createFormulaIndexCapability(createReader({
      listProjects: invalidProjects,
    }));
    await expect(projectCapability.listProjects(formula.id)).rejects.toBeInstanceOf(
      FormulaIndexInvalidDataError,
    );
    await expect(projectCapability.listProjects(formula.id)).resolves.toEqual([project]);
    expect(invalidProjects).toHaveBeenCalledTimes(2);
  });

  it("passes the caller signal to Source, aborts promptly, and retries uncached reads", async () => {
    let resolveProjects!: (value: readonly ThemeChainProject[]) => void;
    let started!: () => void;
    const sourceStarted = new Promise<void>((done) => { started = done; });
    const listProjects = vi.fn((
      _formulaId: string,
      _signal?: AbortSignal,
    ) => new Promise<readonly ThemeChainProject[]>((resolve) => {
      resolveProjects = resolve;
      started();
    }));
    const controller = new AbortController();
    const reader = createReader({
      listProjects: vi.fn()
        .mockImplementationOnce(listProjects)
        .mockResolvedValue([project]),
    });
    const capability = createFormulaIndexCapability(reader);

    const pending = capability.listProjects(formula.id, controller.signal);
    await sourceStarted;
    expect(listProjects).toHaveBeenCalledWith(formula.id, controller.signal);
    controller.abort();
    await expect(pending).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    await expect(capability.listProjects(formula.id)).resolves.toEqual([project]);
    expect(reader.listProjects).toHaveBeenCalledTimes(2);
  });

  it("passes the caller AbortSignal to every Source read", async () => {
    const reader = createReader();
    const capability = createFormulaIndexCapability(reader);
    const controller = new AbortController();

    await capability.listFormulas(allFilter, controller.signal);
    await capability.getPublishedRevision(project.id, controller.signal);

    expect(reader.listFormulas).toHaveBeenCalledWith(controller.signal);
    expect(reader.listProjects).toHaveBeenCalledWith(formula.id, controller.signal);
    expect(reader.getPublishedRevision).toHaveBeenCalledWith(
      project.id,
      controller.signal,
    );
  });

  it("does not cache an invalid published Revision", async () => {
    const mismatch = { ...revision, id: "wrong-revision-id" };
    const getPublishedRevision = vi.fn()
      .mockResolvedValueOnce(mismatch)
      .mockResolvedValue(revision);
    const capability = createFormulaIndexCapability(createReader({
      getPublishedRevision,
    }));

    await expect(capability.getPublishedRevision(project.id)).rejects.toBeInstanceOf(
      FormulaIndexInvalidDataError,
    );
    await expect(capability.getPublishedRevision(project.id)).resolves.toEqual(revision);
    expect(getPublishedRevision).toHaveBeenCalledTimes(2);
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
