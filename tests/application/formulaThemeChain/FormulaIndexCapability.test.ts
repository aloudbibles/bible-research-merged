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
      title: "Alpha",
      projectIds: [],
    };
    const fourthFormula = {
      ...formula,
      id: "formula-n-2-b",
      expression: "N+2",
      title: "Alpha",
      projectIds: [],
    };
    const fifthFormula = {
      ...formula,
      id: "formula-n-2-a-title",
      expression: "N+2",
      title: "Beta",
      projectIds: [],
    };
    const projectA = { ...project, id: "project-a", formulaId: secondFormula.id, title: "Alpha" };
    const projectZ = { ...project, id: "project-z", formulaId: secondFormula.id, title: "Zulu" };
    const reader = createReader({
      formulas: [
        secondFormula,
        formula,
        thirdFormula,
        fourthFormula,
        fifthFormula,
      ],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [projectZ, projectA],
        [thirdFormula.id]: [],
        [fourthFormula.id]: [],
        [fifthFormula.id]: [],
      },
    });
    const capability = createFormulaIndexCapability(reader);

    await expect(capability.listFormulas(allFilter)).resolves.toEqual([
      thirdFormula,
      fourthFormula,
      fifthFormula,
      secondFormula,
      formula,
    ]);
    await expect(capability.listProjects(secondFormula.id)).resolves.toEqual([projectZ, projectA]);
  });

  it("orders Formula expression, title, and ID explicitly in visible fields", async () => {
    const formulas: readonly ThemeFormula[] = [
      { ...formula, id: "formula-title-z", expression: "N+2", title: "Zulu", projectIds: [] },
      { ...formula, id: "formula-z", expression: "N+2", title: "Alpha", projectIds: [] },
      { ...formula, id: "formula-ten", expression: "N+10", title: "Alpha", projectIds: [] },
      { ...formula, id: "formula-a", expression: "N+2", title: "Alpha", projectIds: [] },
    ];
    const capability = createFormulaIndexCapability(createReader({
      formulas,
      listProjects: async () => [],
    }));

    const result = await capability.listFormulas(allFilter);

    expect(result.map(({ expression, title, id }) => ({ expression, title, id }))).toEqual([
      { expression: "N+2", title: "Alpha", id: "formula-a" },
      { expression: "N+2", title: "Alpha", id: "formula-z" },
      { expression: "N+2", title: "Zulu", id: "formula-title-z" },
      { expression: "N+10", title: "Alpha", id: "formula-ten" },
    ]);
  });

  it("preserves deterministic Formula order after filtering", async () => {
    const formulas: readonly ThemeFormula[] = [
      { ...formula, id: "formula-ten", expression: "N+10", title: "Alpha", projectIds: [] },
      { ...formula, id: "formula-title-z", expression: "N+2", title: "Zulu", projectIds: [] },
      { ...formula, id: "formula-z", expression: "N+2", title: "Alpha", projectIds: [] },
      { ...formula, id: "formula-a", expression: "N+2", title: "Alpha", projectIds: [] },
      { ...formula, id: "formula-excluded", expression: "A+1", title: "Unrelated", summary: "Other", projectIds: [] },
    ];
    const capability = createFormulaIndexCapability(createReader({
      formulas,
      listProjects: async () => [],
    }));

    const result = await capability.listFormulas({
      ...allFilter,
      query: "N+",
    });

    expect(result.map(({ id }) => id)).toEqual([
      "formula-a",
      "formula-z",
      "formula-title-z",
      "formula-ten",
    ]);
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
    await expect(capability.getPublishedRevision(noRevisionProject.id)).resolves.toBeNull();
    expect(reader.listProjects).toHaveBeenCalledTimes(2);
    expect(reader.getPublishedRevision).not.toHaveBeenCalled();
    await expect(capability.getPublishedRevision(missingRevisionProject.id)).rejects.toBeInstanceOf(
      FormulaIndexMissingRevisionError,
    );
  });

  it("caches a null Revision without repeating the Project read", async () => {
    const noRevisionFormula = {
      ...formula,
      id: "no-revision-formula",
      projectIds: ["no-revision"],
    };
    const noRevisionProject = {
      ...project,
      id: "no-revision",
      formulaId: noRevisionFormula.id,
      currentRevisionId: null,
    };
    const reader = createReader({
      formulas: [noRevisionFormula],
      projects: { [noRevisionFormula.id]: [noRevisionProject] },
    });
    const capability = createFormulaIndexCapability(reader);

    await expect(capability.getPublishedRevision(noRevisionProject.id)).resolves.toBeNull();
    await expect(capability.getPublishedRevision(noRevisionProject.id)).resolves.toBeNull();

    expect(reader.listFormulas).toHaveBeenCalledTimes(1);
    expect(reader.listProjects).toHaveBeenCalledTimes(1);
    expect(reader.getPublishedRevision).not.toHaveBeenCalled();
  });

  it("reports Revision ID, Revision Project ID, and Detail Project ID mismatches separately", async () => {
    const mismatchCases = [
      {
        revision: { ...revision, id: "other-revision" },
        code: "revision.idMismatch",
        path: "revision.id",
        entityKind: "revision",
      },
      {
        revision: { ...revision, projectId: "other-project" },
        code: "revision.projectMismatch",
        path: "revision.projectId",
        entityKind: "revision",
      },
      {
        revision: {
          ...revision,
          detail: { ...revision.detail, projectId: "other-project" },
        },
        code: "revision.detailProjectMismatch",
        path: "revision.detail.projectId",
        entityKind: "detail",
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
          entityKind: mismatchCase.entityKind,
        })],
      });
    }

    const aggregateCapability = createFormulaIndexCapability(createReader({
      revisions: {
        [project.id]: {
          ...revision,
          id: "wrong-revision",
          projectId: "wrong-project",
          detail: { ...revision.detail, projectId: "wrong-detail-project" },
        },
      },
    }));
    await expect(aggregateCapability.getPublishedRevision(project.id)).rejects.toMatchObject({
      kind: "invalid-data",
      issues: [
        expect.objectContaining({
          code: "revision.idMismatch",
          entityKind: "revision",
          path: "revision.id",
        }),
        expect.objectContaining({
          code: "revision.projectMismatch",
          entityKind: "revision",
          path: "revision.projectId",
        }),
        expect.objectContaining({
          code: "revision.detailProjectMismatch",
          entityKind: "detail",
          path: "revision.detail.projectId",
        }),
      ],
    });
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
    let markStarted!: () => void;
    const started = new Promise<void>((done) => { markStarted = done; });
    const listFormulas = vi.fn(() => new Promise<readonly ThemeFormula[]>((promiseResolve) => {
      resolve = promiseResolve;
      markStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({ listFormulas }));

    const first = capability.listFormulas(allFilter);
    const second = capability.listFormulas(allFilter);
    await started;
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

  it("isolates cancellation between consumers of a same-key shared read", async () => {
    let resolveProjects!: (value: readonly ThemeChainProject[]) => void;
    let markStarted!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const started = new Promise<void>((done) => { markStarted = done; });
    const listProjects = vi.fn((
      _formulaId: string,
      signal?: AbortSignal,
    ) => new Promise<readonly ThemeChainProject[]>((resolve) => {
      sourceSignal = signal;
      resolveProjects = resolve;
      markStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({ listProjects }));
    const firstController = new AbortController();
    const secondController = new AbortController();

    const first = capability.listProjects(formula.id, firstController.signal);
    const second = capability.listProjects(formula.id, secondController.signal);
    await started;
    expect(listProjects).toHaveBeenCalledTimes(1);

    firstController.abort();
    await expect(first).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(false);
    resolveProjects([project]);
    await expect(second).resolves.toEqual([project]);
    await expect(capability.listProjects(formula.id)).resolves.toEqual([project]);
    expect(listProjects).toHaveBeenCalledTimes(1);
  });

  it("isolates Formula Catalog cancellation between same-key consumers", async () => {
    const catalogFormula = { ...formula, projectIds: [] };
    let resolveCatalog!: (value: readonly ThemeFormula[]) => void;
    let markStarted!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const started = new Promise<void>((done) => { markStarted = done; });
    const listFormulas = vi.fn((_signal?: AbortSignal) =>
      new Promise<readonly ThemeFormula[]>((resolve) => {
        sourceSignal = _signal;
        resolveCatalog = resolve;
        markStarted();
      }),
    );
    const capability = createFormulaIndexCapability(createReader({
      formulas: [catalogFormula],
      listFormulas,
      listProjects: async () => [],
    }));
    const firstController = new AbortController();
    const secondController = new AbortController();

    const first = capability.listFormulas(allFilter, firstController.signal);
    const second = capability.listFormulas(allFilter, secondController.signal);
    await started;
    expect(listFormulas).toHaveBeenCalledTimes(1);

    firstController.abort();
    await expect(first).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(false);
    resolveCatalog([catalogFormula]);
    await expect(second).resolves.toEqual([catalogFormula]);
    expect(listFormulas).toHaveBeenCalledTimes(1);
  });

  it("isolates Formula Catalog cancellation when the later consumer aborts", async () => {
    const catalogFormula = { ...formula, projectIds: [] };
    let resolveCatalog!: (value: readonly ThemeFormula[]) => void;
    let markStarted!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const started = new Promise<void>((done) => { markStarted = done; });
    const listFormulas = vi.fn((_signal?: AbortSignal) =>
      new Promise<readonly ThemeFormula[]>((resolve) => {
        sourceSignal = _signal;
        resolveCatalog = resolve;
        markStarted();
      }),
    );
    const capability = createFormulaIndexCapability(createReader({
      formulas: [catalogFormula],
      listFormulas,
      listProjects: async () => [],
    }));
    const secondController = new AbortController();

    const first = capability.listFormulas(allFilter);
    const second = capability.listFormulas(allFilter, secondController.signal);
    await started;
    expect(listFormulas).toHaveBeenCalledTimes(1);

    secondController.abort();
    await expect(second).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(false);
    resolveCatalog([catalogFormula]);
    await expect(first).resolves.toEqual([catalogFormula]);
    expect(listFormulas).toHaveBeenCalledTimes(1);
  });

  it("isolates same-key cancellation when the later Project consumer aborts", async () => {
    let resolveProjects!: (value: readonly ThemeChainProject[]) => void;
    let markStarted!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const started = new Promise<void>((done) => { markStarted = done; });
    const listProjects = vi.fn((
      _formulaId: string,
      signal?: AbortSignal,
    ) => new Promise<readonly ThemeChainProject[]>((resolve) => {
      sourceSignal = signal;
      resolveProjects = resolve;
      markStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({ listProjects }));
    const secondController = new AbortController();

    const first = capability.listProjects(formula.id);
    const second = capability.listProjects(formula.id, secondController.signal);
    await started;

    secondController.abort();
    await expect(second).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(false);
    resolveProjects([project]);
    await expect(first).resolves.toEqual([project]);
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

  it("isolates cancellation between consumers of a same-key Revision read", async () => {
    let resolveRevision!: (value: PublishedThemeChainRevision) => void;
    let markStarted!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const started = new Promise<void>((done) => { markStarted = done; });
    const getPublishedRevision = vi.fn((
      _projectId: string,
      signal?: AbortSignal,
    ) => new Promise<PublishedThemeChainRevision>((resolve) => {
      sourceSignal = signal;
      resolveRevision = resolve;
      markStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({
      getPublishedRevision,
    }));
    const firstController = new AbortController();
    const secondController = new AbortController();

    const first = capability.getPublishedRevision(project.id, firstController.signal);
    const second = capability.getPublishedRevision(project.id, secondController.signal);
    await started;
    expect(getPublishedRevision).toHaveBeenCalledTimes(1);

    firstController.abort();
    await expect(first).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(false);
    resolveRevision(revision);
    await expect(second).resolves.toEqual(revision);
    await expect(capability.getPublishedRevision(project.id)).resolves.toEqual(revision);
    expect(getPublishedRevision).toHaveBeenCalledTimes(1);
  });

  it("isolates same-key Revision cancellation when the later consumer aborts", async () => {
    let resolveRevision!: (value: PublishedThemeChainRevision) => void;
    let markStarted!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const started = new Promise<void>((done) => { markStarted = done; });
    const getPublishedRevision = vi.fn((
      _projectId: string,
      signal?: AbortSignal,
    ) => new Promise<PublishedThemeChainRevision>((resolve) => {
      sourceSignal = signal;
      resolveRevision = resolve;
      markStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({
      getPublishedRevision,
    }));
    const secondController = new AbortController();

    const first = capability.getPublishedRevision(project.id);
    const second = capability.getPublishedRevision(project.id, secondController.signal);
    await started;
    expect(getPublishedRevision).toHaveBeenCalledTimes(1);

    secondController.abort();
    await expect(second).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(false);
    resolveRevision(revision);
    await expect(first).resolves.toEqual(revision);
    await expect(capability.getPublishedRevision(project.id)).resolves.toEqual(revision);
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

  it("isolates failures between different Project keys", async () => {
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
    };
    const settle = new Map<string, {
      readonly reject: (error: Error) => void;
      readonly resolve: (value: readonly ThemeChainProject[]) => void;
    }>();
    let markBothStarted!: () => void;
    const bothStarted = new Promise<void>((done) => { markBothStarted = done; });
    const listProjects = vi.fn((formulaId: string) =>
      new Promise<readonly ThemeChainProject[]>((resolve, reject) => {
        settle.set(formulaId, { resolve, reject });
        if (settle.size === 2) markBothStarted();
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

    const failed = capability.listProjects(formula.id);
    const successful = capability.listProjects(secondFormula.id);
    await bothStarted;
    settle.get(formula.id)?.reject(new Error("source failure"));
    settle.get(secondFormula.id)?.resolve([secondProject]);
    const results = await Promise.allSettled([failed, successful]);

    expect(results[0]).toMatchObject({
      status: "rejected",
      reason: { kind: "read-failure" },
    });
    expect(results[1]).toEqual({
      status: "fulfilled",
      value: [secondProject],
    });
  });

  it("isolates cancellation between different Project keys", async () => {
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
    };
    const pending = new Map<string, {
      readonly resolve: (value: readonly ThemeChainProject[]) => void;
      readonly signal?: AbortSignal;
    }>();
    let markBothStarted!: () => void;
    const bothStarted = new Promise<void>((done) => { markBothStarted = done; });
    const listProjects = vi.fn((
      formulaId: string,
      signal?: AbortSignal,
    ) => new Promise<readonly ThemeChainProject[]>((resolve) => {
      pending.set(formulaId, { resolve, signal });
      if (pending.size === 2) markBothStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({
      formulas: [formula, secondFormula],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [secondProject],
      },
      listProjects,
    }));
    const firstController = new AbortController();
    const first = capability.listProjects(formula.id, firstController.signal);
    const second = capability.listProjects(secondFormula.id);
    await bothStarted;

    firstController.abort();
    await expect(first).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(pending.get(formula.id)?.signal?.aborted).toBe(true);
    expect(pending.get(secondFormula.id)?.signal?.aborted).toBe(false);
    pending.get(secondFormula.id)?.resolve([secondProject]);
    await expect(second).resolves.toEqual([secondProject]);
  });

  it("isolates failures between different Revision keys", async () => {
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
      currentRevisionId: "revision-two",
    };
    const secondRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-two",
      projectId: secondProject.id,
      detail: { ...revision.detail, projectId: secondProject.id },
      coverage: secondProject.coverage,
    };
    const settle = new Map<string, {
      readonly reject: (error: Error) => void;
      readonly resolve: (value: PublishedThemeChainRevision) => void;
    }>();
    let markBothStarted!: () => void;
    const bothStarted = new Promise<void>((done) => { markBothStarted = done; });
    const getPublishedRevision = vi.fn((projectId: string) =>
      new Promise<PublishedThemeChainRevision>((resolve, reject) => {
        settle.set(projectId, { resolve, reject });
        if (settle.size === 2) markBothStarted();
      }),
    );
    const capability = createFormulaIndexCapability(createReader({
      formulas: [formula, secondFormula],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [secondProject],
      },
      getPublishedRevision,
    }));

    const failed = capability.getPublishedRevision(project.id);
    const successful = capability.getPublishedRevision(secondProject.id);
    await bothStarted;
    settle.get(project.id)?.reject(new Error("source failure"));
    settle.get(secondProject.id)?.resolve(secondRevision);
    const results = await Promise.allSettled([failed, successful]);

    expect(results[0]).toMatchObject({
      status: "rejected",
      reason: { kind: "read-failure" },
    });
    expect(results[1]).toEqual({
      status: "fulfilled",
      value: secondRevision,
    });
  });

  it("isolates cancellation between different Revision keys", async () => {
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
      currentRevisionId: "revision-two",
    };
    const secondRevision: PublishedThemeChainRevision = {
      ...revision,
      id: "revision-two",
      projectId: secondProject.id,
      detail: { ...revision.detail, projectId: secondProject.id },
      coverage: secondProject.coverage,
    };
    const pending = new Map<string, {
      readonly resolve: (value: PublishedThemeChainRevision) => void;
      readonly signal?: AbortSignal;
    }>();
    let markBothStarted!: () => void;
    const bothStarted = new Promise<void>((done) => { markBothStarted = done; });
    const getPublishedRevision = vi.fn((
      projectId: string,
      signal?: AbortSignal,
    ) => new Promise<PublishedThemeChainRevision>((resolve) => {
      pending.set(projectId, { resolve, signal });
      if (pending.size === 2) markBothStarted();
    }));
    const capability = createFormulaIndexCapability(createReader({
      formulas: [formula, secondFormula],
      projects: {
        [formula.id]: [project],
        [secondFormula.id]: [secondProject],
      },
      getPublishedRevision,
    }));
    const firstController = new AbortController();
    const first = capability.getPublishedRevision(project.id, firstController.signal);
    const second = capability.getPublishedRevision(secondProject.id);
    await bothStarted;

    firstController.abort();
    await expect(first).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(pending.get(project.id)?.signal?.aborted).toBe(true);
    expect(pending.get(secondProject.id)?.signal?.aborted).toBe(false);
    pending.get(secondProject.id)?.resolve(secondRevision);
    await expect(second).resolves.toEqual(secondRevision);
  });

  it("does not cache a late Revision resolution after all consumers abort", async () => {
    let resolveLateRevision!: (value: PublishedThemeChainRevision) => void;
    let markStarted!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const started = new Promise<void>((done) => { markStarted = done; });
    const getPublishedRevision = vi.fn((
      _projectId: string,
      signal?: AbortSignal,
    ) => new Promise<PublishedThemeChainRevision>((resolve) => {
      sourceSignal = signal;
      resolveLateRevision = resolve;
      markStarted();
    }).then(
      (value) => value,
    ));
    const reader = createReader({
      getPublishedRevision: vi.fn()
        .mockImplementationOnce(getPublishedRevision)
        .mockResolvedValue(revision),
    });
    const capability = createFormulaIndexCapability(reader);
    const firstController = new AbortController();
    const secondController = new AbortController();

    const first = capability.getPublishedRevision(project.id, firstController.signal);
    const second = capability.getPublishedRevision(project.id, secondController.signal);
    await started;

    firstController.abort();
    await expect(first).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(false);

    secondController.abort();
    await expect(second).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(true);

    resolveLateRevision(revision);
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    await expect(capability.getPublishedRevision(project.id)).resolves.toEqual(revision);
    expect(reader.getPublishedRevision).toHaveBeenCalledTimes(2);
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

  it("aborts promptly and retries uncached Source reads", async () => {
    let resolveProjects!: (value: readonly ThemeChainProject[]) => void;
    let started!: () => void;
    let sourceSignal: AbortSignal | undefined;
    const sourceStarted = new Promise<void>((done) => { started = done; });
    const listProjects = vi.fn((
      _formulaId: string,
      signal?: AbortSignal,
    ) => new Promise<readonly ThemeChainProject[]>((resolve) => {
      sourceSignal = signal;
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
    expect(sourceSignal).toBeInstanceOf(AbortSignal);
    expect(sourceSignal).not.toBe(controller.signal);
    controller.abort();
    await expect(pending).rejects.toBeInstanceOf(FormulaIndexRequestAbortedError);
    expect(sourceSignal?.aborted).toBe(true);
    await expect(capability.listProjects(formula.id)).resolves.toEqual([project]);
    expect(reader.listProjects).toHaveBeenCalledTimes(2);
  });

  it("passes shared-operation AbortSignals to every Source read", async () => {
    const reader = {
      listFormulas: vi.fn(async (_signal?: AbortSignal) => [formula]),
      listProjects: vi.fn(async (_formulaId: string, _signal?: AbortSignal) => [project]),
      getPublishedRevision: vi.fn(async (
        _projectId: string,
        _signal?: AbortSignal,
      ) => revision),
    };
    const capability = createFormulaIndexCapability(reader);
    const controller = new AbortController();

    await capability.listFormulas(allFilter, controller.signal);
    await capability.getPublishedRevision(project.id, controller.signal);

    const formulaSignal = reader.listFormulas.mock.calls[0]?.[0];
    const projectSignal = reader.listProjects.mock.calls[0]?.[1];
    expect(formulaSignal).toBeInstanceOf(AbortSignal);
    expect(projectSignal).toBeInstanceOf(AbortSignal);
    expect(formulaSignal).not.toBe(controller.signal);
    expect(projectSignal).not.toBe(controller.signal);
    expect(reader.getPublishedRevision).toHaveBeenCalledWith(
      project.id,
      expect.any(AbortSignal),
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

  it("does not cache a bundle-validation failure", async () => {
    const completeCoverage = {
      ...project.coverage,
      completeness: "complete" as const,
      coverageNote: "Complete coverage",
    };
    const completeProject = {
      ...project,
      publicationStatus: "published-complete" as const,
      coverage: completeCoverage,
    };
    const completeRevision: PublishedThemeChainRevision = {
      ...revision,
      coverage: completeCoverage,
      review: {
        ...revision.review,
        decision: "accepted",
      },
    };
    const getPublishedRevision = vi.fn()
      .mockResolvedValueOnce(revision)
      .mockResolvedValue(completeRevision);
    const capability = createFormulaIndexCapability(createReader({
      projects: { [formula.id]: [completeProject] },
      getPublishedRevision,
    }));

    await expect(capability.getPublishedRevision(project.id)).rejects.toMatchObject({
      kind: "invalid-data",
    });
    await expect(capability.getPublishedRevision(project.id)).resolves.toEqual(
      completeRevision,
    );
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
