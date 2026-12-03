import {
  createFrozenPublishedRevision,
  validateThemeChainProject,
  validateThemeChainPublishedBundle,
  validateThemeFormula,
} from "../../core/formulaThemeChain/index.js";
import type {
  PublishedThemeChainRevision,
  ThemeChainCompleteness,
  ThemeChainProject,
  ThemeChainProjectId,
  ThemeChainPublicationStatus,
  ThemeChainValidationIssue,
  ThemeFormula,
  ThemeFormulaId,
} from "../../core/formulaThemeChain/index.js";

export interface FormulaDirectoryFilter {
  readonly query: string;
  readonly publicationStatus: ThemeChainPublicationStatus | "all";
  readonly completeness: ThemeChainCompleteness | "all";
}

export interface FormulaIndexReader {
  listFormulas(signal?: AbortSignal): Promise<readonly ThemeFormula[]>;
  listProjects(
    formulaId: ThemeFormulaId,
    signal?: AbortSignal,
  ): Promise<readonly ThemeChainProject[]>;
  getPublishedRevision(
    projectId: ThemeChainProjectId,
    signal?: AbortSignal,
  ): Promise<PublishedThemeChainRevision | null>;
}

export class FormulaIndexRequestAbortedError extends Error {
  readonly kind = "aborted" as const;

  constructor(message = "Formula index request aborted.") {
    super(message);
    this.name = "FormulaIndexRequestAbortedError";
  }
}

export class FormulaIndexInvalidRequestError extends Error {
  readonly kind = "invalid-request" as const;

  constructor(message: string) {
    super(message);
    this.name = "FormulaIndexInvalidRequestError";
  }
}

export class FormulaIndexInvalidDataError extends Error {
  readonly kind = "invalid-data" as const;
  readonly issues: readonly ThemeChainValidationIssue[];

  constructor(
    message: string,
    issues: readonly ThemeChainValidationIssue[] = [],
  ) {
    super(message);
    this.name = "FormulaIndexInvalidDataError";
    this.issues = Object.freeze(
      issues.map((item) => Object.freeze({ ...item })),
    );
  }
}

export class FormulaIndexReadError extends Error {
  readonly kind = "read-failure" as const;

  constructor(message = "Formula index data could not be read.") {
    super(message);
    this.name = "FormulaIndexReadError";
  }
}

export class FormulaIndexFormulaNotFoundError extends Error {
  readonly kind = "formula-not-found" as const;

  constructor(readonly formulaId: ThemeFormulaId) {
    super(`Formula not found.`);
    this.name = "FormulaIndexFormulaNotFoundError";
  }
}

export class FormulaIndexProjectNotFoundError extends Error {
  readonly kind = "project-not-found" as const;

  constructor(readonly projectId: ThemeChainProjectId) {
    super("Theme chain project not found.");
    this.name = "FormulaIndexProjectNotFoundError";
  }
}

export class FormulaIndexNoPublishedRevisionError extends Error {
  readonly kind = "no-published-revision" as const;

  constructor(readonly projectId: ThemeChainProjectId) {
    super("Theme chain project has no published Revision.");
    this.name = "FormulaIndexNoPublishedRevisionError";
  }
}

export class FormulaIndexMissingRevisionError extends Error {
  readonly kind = "missing-revision" as const;

  constructor(
    readonly projectId: ThemeChainProjectId,
    readonly revisionId: string,
  ) {
    super("Theme chain project declares a missing published Revision.");
    this.name = "FormulaIndexMissingRevisionError";
  }
}

export type FormulaIndexError =
  | FormulaIndexRequestAbortedError
  | FormulaIndexInvalidRequestError
  | FormulaIndexInvalidDataError
  | FormulaIndexReadError
  | FormulaIndexFormulaNotFoundError
  | FormulaIndexProjectNotFoundError
  | FormulaIndexNoPublishedRevisionError
  | FormulaIndexMissingRevisionError;

export interface FormulaIndexCapability {
  listFormulas(
    filter: FormulaDirectoryFilter,
    signal?: AbortSignal,
  ): Promise<readonly ThemeFormula[]>;
  listProjects(
    formulaId: ThemeFormulaId,
    signal?: AbortSignal,
  ): Promise<readonly ThemeChainProject[]>;
  getPublishedRevision(
    projectId: ThemeChainProjectId,
    signal?: AbortSignal,
  ): Promise<PublishedThemeChainRevision | null>;
}

const publicationStatuses: readonly ThemeChainPublicationStatus[] =
  ["exploratory", "published-partial", "published-complete", "inactive"];
const completenessValues: readonly ThemeChainCompleteness[] =
  ["exploratory", "partial", "substantially-covered", "complete"];

function assertSignalActive(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new FormulaIndexRequestAbortedError();
  }
}

function freezeArray<T>(values: readonly T[]): readonly T[] {
  return Object.freeze([...values]);
}

function compareText(left: string, right: string): number {
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function normalizeQuery(query: string): string {
  return query.trim().toLocaleLowerCase("en-US");
}

function formulaFilterKey(filter: FormulaDirectoryFilter): string {
  return JSON.stringify([
    normalizeQuery(filter.query),
    filter.publicationStatus,
    filter.completeness,
  ]);
}

function createFrozenFormula(formula: ThemeFormula): ThemeFormula {
  return Object.freeze({
    ...formula,
    sourceScopes: Object.freeze(formula.sourceScopes.map((scope) =>
      Object.freeze({
        ...scope,
        bookNumbers: Object.freeze([...scope.bookNumbers]),
      }),
    )),
    targetScopes: Object.freeze(formula.targetScopes.map((scope) =>
      Object.freeze({
        ...scope,
        bookNumbers: Object.freeze([...scope.bookNumbers]),
      }),
    )),
    projectIds: Object.freeze([...formula.projectIds]),
  });
}

function createFrozenProject(project: ThemeChainProject): ThemeChainProject {
  return Object.freeze({
    ...project,
    declaredScopes: Object.freeze(project.declaredScopes.map((scope) =>
      Object.freeze({ ...scope }),
    )),
    coverage: Object.freeze({
      ...project.coverage,
      claims: Object.freeze(project.coverage.claims.map((claim) =>
        Object.freeze({
          ...claim,
          scope: Object.freeze({ ...claim.scope }),
        }),
      )),
    }),
  });
}

function invalidData(
  message: string,
  result: { readonly valid: false; readonly issues: readonly ThemeChainValidationIssue[] },
): FormulaIndexInvalidDataError {
  return new FormulaIndexInvalidDataError(message, result.issues);
}

function validateFilter(filter: FormulaDirectoryFilter): void {
  if (
    typeof filter !== "object" ||
    filter === null ||
    typeof filter.query !== "string" ||
    (filter.publicationStatus !== "all" &&
      !publicationStatuses.includes(filter.publicationStatus)) ||
    (filter.completeness !== "all" &&
      !completenessValues.includes(filter.completeness))
  ) {
    throw new FormulaIndexInvalidRequestError("Formula directory filter is invalid.");
  }
}

export function createFormulaIndexCapability(
  reader: FormulaIndexReader,
): FormulaIndexCapability {
  const rawFormulaCache =
    new Map<ThemeFormulaId, ThemeFormula>();
  let rawFormulaList:
    | readonly ThemeFormula[]
    | null = null;
  const rawFormulaListInFlight =
    new Map<string, Promise<readonly ThemeFormula[]>>();
  const formulaListCache =
    new Map<string, readonly ThemeFormula[]>();
  const formulaListInFlight =
    new Map<string, Promise<readonly ThemeFormula[]>>();
  const projectCache =
    new Map<ThemeFormulaId, readonly ThemeChainProject[]>();
  const projectInFlight =
    new Map<ThemeFormulaId, Promise<readonly ThemeChainProject[]>>();
  const revisionCache =
    new Map<ThemeChainProjectId, PublishedThemeChainRevision>();
  const revisionInFlight =
    new Map<ThemeChainProjectId, Promise<PublishedThemeChainRevision | null>>();

  const loadRawFormulaList = async (
    signal?: AbortSignal,
  ): Promise<readonly ThemeFormula[]> => {
    assertSignalActive(signal);
    if (rawFormulaList !== null) {
      assertSignalActive(signal);
      return rawFormulaList;
    }

    const key = "raw-formula-list";
    const existing = rawFormulaListInFlight.get(key);
    if (existing) {
      const result = await existing;
      assertSignalActive(signal);
      return result;
    }

    const pending = (async () => {
      let raw: readonly ThemeFormula[];
      try {
        raw = await reader.listFormulas();
      } catch {
        throw new FormulaIndexReadError();
      }

      const normalized: ThemeFormula[] = [];
      const ids = new Set<string>();
      for (const formula of raw) {
        const validation = validateThemeFormula(formula);
        if (!validation.valid) {
          throw invalidData("Formula directory contains invalid Formula data.", validation);
        }
        if (ids.has(formula.id)) {
          throw new FormulaIndexInvalidDataError(
            "Formula directory contains duplicate Formula IDs.",
            [{
              code: "formula.id.duplicate",
              message: "Formula IDs must be unique.",
              entityKind: "formula",
              entityId: formula.id,
              path: "formula.id",
            }],
          );
        }
        ids.add(formula.id);
        const frozen = createFrozenFormula(formula);
        normalized.push(frozen);
        rawFormulaCache.set(formula.id, frozen);
      }
      normalized.sort((left, right) =>
        compareText(left.expression, right.expression) ||
        compareText(left.id, right.id),
      );
      const result = freezeArray(normalized);
      rawFormulaList = result;
      return result;
    })();

    rawFormulaListInFlight.set(key, pending);
    try {
      return await pending;
    } finally {
      rawFormulaListInFlight.delete(key);
    }
  };

  const loadProjects = async (
    formulaId: ThemeFormulaId,
    signal?: AbortSignal,
  ): Promise<readonly ThemeChainProject[]> => {
    assertSignalActive(signal);
    if (projectCache.has(formulaId)) {
      assertSignalActive(signal);
      return projectCache.get(formulaId)!;
    }

    const existing = projectInFlight.get(formulaId);
    if (existing) {
      const result = await existing;
      assertSignalActive(signal);
      return result;
    }

    const pending = (async () => {
      let raw: readonly ThemeChainProject[];
      try {
        raw = await reader.listProjects(formulaId);
      } catch {
        throw new FormulaIndexReadError();
      }

      const normalized: ThemeChainProject[] = [];
      const ids = new Set<string>();
      for (const project of raw) {
        const validation = validateThemeChainProject(project);
        if (!validation.valid) {
          throw invalidData("Project directory contains invalid Project data.", validation);
        }
        if (project.formulaId !== formulaId) {
          throw new FormulaIndexInvalidDataError(
            "Project directory contains a Project belonging to another Formula.",
            [{
              code: "project.formulaMismatch",
              message: "Project formulaId must match the requested Formula.",
              entityKind: "project",
              entityId: project.id,
              path: "project.formulaId",
            }],
          );
        }
        if (ids.has(project.id)) {
          throw new FormulaIndexInvalidDataError(
            "Project directory contains duplicate Project IDs.",
            [{
              code: "project.id.duplicate",
              message: "Project IDs must be unique.",
              entityKind: "project",
              entityId: project.id,
              path: "project.id",
            }],
          );
        }
        ids.add(project.id);
        normalized.push(createFrozenProject(project));
      }
      normalized.sort((left, right) =>
        compareText(left.title, right.title) ||
        compareText(left.id, right.id),
      );
      const result = freezeArray(normalized);
      projectCache.set(formulaId, result);
      return result;
    })();

    projectInFlight.set(formulaId, pending);
    try {
      return await pending;
    } finally {
      projectInFlight.delete(formulaId);
    }
  };

  const findFormula = async (
    formulaId: ThemeFormulaId,
    signal?: AbortSignal,
  ): Promise<ThemeFormula> => {
    const formulas = await loadRawFormulaList(signal);
    const formula = formulas.find((item) => item.id === formulaId) ?? null;
    if (formula === null) {
      throw new FormulaIndexFormulaNotFoundError(formulaId);
    }
    return formula;
  };

  const findProject = async (
    projectId: ThemeChainProjectId,
    signal?: AbortSignal,
  ): Promise<{ readonly formula: ThemeFormula; readonly project: ThemeChainProject }> => {
    const formulas = await loadRawFormulaList(signal);
    for (const formula of formulas) {
      const projects = await loadProjects(formula.id, signal);
      const project = projects.find((item) => item.id === projectId) ?? null;
      if (project !== null) {
        if (!formula.projectIds.includes(project.id)) {
          throw new FormulaIndexInvalidDataError(
            "Formula and Project directory IDs are inconsistent.",
            [{
              code: "directory.formulaProjectMissing",
              message: "Formula projectIds must include the Project ID.",
              entityKind: "bundle",
              entityId: formula.id,
              path: "formula.projectIds",
            }],
          );
        }
        if (project.formulaId !== formula.id) {
          throw new FormulaIndexInvalidDataError(
            "Formula and Project directory IDs are inconsistent.",
            [{
              code: "directory.formulaProjectMismatch",
              message: "Project formulaId must match Formula ID.",
              entityKind: "bundle",
              entityId: project.id,
              path: "project.formulaId",
            }],
          );
        }
        return { formula, project };
      }
    }
    throw new FormulaIndexProjectNotFoundError(projectId);
  };

  return {
    async listFormulas(filter, signal) {
      validateFilter(filter);
      assertSignalActive(signal);
      const key = formulaFilterKey(filter);
      if (formulaListCache.has(key)) {
        assertSignalActive(signal);
        return formulaListCache.get(key)!;
      }

      const existing = formulaListInFlight.get(key);
      if (existing) {
        const result = await existing;
        assertSignalActive(signal);
        return result;
      }

      const pending = (async () => {
        const rawFormulas = await loadRawFormulaList(signal);
        const query = normalizeQuery(filter.query);
        const selected: ThemeFormula[] = [];

        for (const formula of rawFormulas) {
          const projects = await loadProjects(formula.id, signal);
          const expectedIds = [...formula.projectIds].sort(compareText);
          const actualIds = projects.map((project) => project.id).sort(compareText);
          if (
            expectedIds.length !== actualIds.length ||
            expectedIds.some((id, index) => id !== actualIds[index])
          ) {
            throw new FormulaIndexInvalidDataError(
              "Formula and Project directory IDs are inconsistent.",
              [{
                code: "directory.formulaProjectsMismatch",
                message: "Formula projectIds must exactly match its Project directory.",
                entityKind: "bundle",
                entityId: formula.id,
                path: "formula.projectIds",
              }],
            );
          }
          const formulaTextMatches =
            query === "" ||
            normalizeQuery(formula.expression).includes(query) ||
            normalizeQuery(formula.title).includes(query) ||
            normalizeQuery(formula.summary).includes(query);
          const projectTextMatches =
            query !== "" &&
            projects.some((project) =>
              normalizeQuery(project.title).includes(query) ||
              normalizeQuery(project.summary).includes(query),
            );
          const publicationMatches =
            filter.publicationStatus === "all" ||
            projects.some((project) =>
              project.publicationStatus === filter.publicationStatus,
            );
          const completenessMatches =
            filter.completeness === "all" ||
            projects.some((project) =>
              project.coverage.completeness === filter.completeness,
            );

          if (
            (formulaTextMatches || projectTextMatches) &&
            publicationMatches &&
            completenessMatches
          ) {
            selected.push(formula);
          }
        }
        selected.sort((left, right) =>
          compareText(left.expression, right.expression) ||
          compareText(left.id, right.id),
        );
        const result = freezeArray(selected);
        formulaListCache.set(key, result);
        return result;
      })();

      formulaListInFlight.set(key, pending);
      try {
        const result = await pending;
        assertSignalActive(signal);
        return result;
      } finally {
        formulaListInFlight.delete(key);
      }
    },

    async listProjects(formulaId, signal) {
      assertSignalActive(signal);
      if (typeof formulaId !== "string" || formulaId.trim() === "") {
        throw new FormulaIndexInvalidRequestError("Formula ID must be non-empty.");
      }

      await findFormula(formulaId, signal);
      const formula = rawFormulaCache.get(formulaId);
      if (formula === undefined) {
        throw new FormulaIndexFormulaNotFoundError(formulaId);
      }
      const projects = await loadProjects(formulaId, signal);
      const expectedIds = [...formula.projectIds].sort(compareText);
      const actualIds = projects.map((project) => project.id).sort(compareText);
      if (
        expectedIds.length !== actualIds.length ||
        expectedIds.some((id, index) => id !== actualIds[index])
      ) {
        throw new FormulaIndexInvalidDataError(
          "Formula and Project directory IDs are inconsistent.",
          [{
            code: "directory.formulaProjectsMismatch",
            message: "Formula projectIds must exactly match its Project directory.",
            entityKind: "bundle",
            entityId: formula.id,
            path: "formula.projectIds",
          }],
        );
      }
      return projects;
    },

    async getPublishedRevision(projectId, signal) {
      assertSignalActive(signal);
      if (typeof projectId !== "string" || projectId.trim() === "") {
        throw new FormulaIndexInvalidRequestError("Project ID must be non-empty.");
      }

      if (revisionCache.has(projectId)) {
        assertSignalActive(signal);
        return revisionCache.get(projectId)!;
      }

      const existing = revisionInFlight.get(projectId);
      if (existing) {
        const result = await existing;
        assertSignalActive(signal);
        return result;
      }

      const pending = (async () => {
        const { formula, project } = await findProject(projectId, signal);
        if (project.currentRevisionId === null) {
          throw new FormulaIndexNoPublishedRevisionError(projectId);
        }

        let revision: PublishedThemeChainRevision | null;
        try {
          revision = await reader.getPublishedRevision(projectId);
        } catch {
          throw new FormulaIndexReadError();
        }
        if (revision === null) {
          throw new FormulaIndexMissingRevisionError(
            projectId,
            project.currentRevisionId,
          );
        }
        if (
          revision.projectId !== project.id ||
          revision.detail.projectId !== project.id ||
          revision.id !== project.currentRevisionId
        ) {
          throw new FormulaIndexInvalidDataError(
            "Published Revision is inconsistent with its Project.",
            [{
              code: "revision.projectMismatch",
              message: "Revision IDs must match the Project and its declared currentRevisionId.",
              entityKind: "revision",
              entityId: revision.id,
              path: "revision.projectId",
            }],
          );
        }
        const validation = validateThemeChainPublishedBundle({
          formula,
          project,
          revision,
        });
        if (!validation.valid) {
          throw invalidData(
            "Published Formula/Project/Revision Bundle is invalid.",
            validation,
          );
        }

        const frozen = createFrozenPublishedRevision(revision);
        revisionCache.set(projectId, frozen);
        return frozen;
      })();

      revisionInFlight.set(projectId, pending);
      try {
        const result = await pending;
        assertSignalActive(signal);
        return result;
      } finally {
        revisionInFlight.delete(projectId);
      }
    },
  };
}
