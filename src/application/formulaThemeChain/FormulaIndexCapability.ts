import {
  validatePublishedThemeChainRevision,
  validateThemeChainProject,
  validateThemeFormula,
  createFrozenPublishedRevision,
} from "../../core/formulaThemeChain/index.js";
import type {
  PublishedThemeChainRevision,
  ThemeChainProject,
  ThemeChainProjectId,
  ThemeFormula,
  ThemeFormulaId,
  ThemeChainPublicationStatus,
  ThemeChainCompleteness,
} from "../../core/formulaThemeChain/index.js";

export interface FormulaDirectoryFilter {
  readonly query: string;
  readonly publicationStatus: ThemeChainPublicationStatus | "all";
  readonly completeness: ThemeChainCompleteness | "all";
}

export interface FormulaIndexReader {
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

export type FormulaIndexError =
  | { readonly kind: "invalid-request"; readonly message: string }
  | { readonly kind: "invalid-data"; readonly message: string }
  | { readonly kind: "project-not-found"; readonly projectId: ThemeChainProjectId }
  | { readonly kind: "read-failure"; readonly message: string }
  | { readonly kind: "aborted"; readonly message: string };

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

  constructor(message: string) {
    super(message);
    this.name = "FormulaIndexInvalidDataError";
  }
}

export class FormulaIndexProjectNotFoundError extends Error {
  readonly kind = "project-not-found" as const;

  constructor(readonly projectId: ThemeChainProjectId) {
    super(`Theme chain project not found: ${projectId}`);
    this.name = "FormulaIndexProjectNotFoundError";
  }
}

export class FormulaIndexReadError extends Error {
  readonly kind = "read-failure" as const;

  constructor(message: string) {
    super(message);
    this.name = "FormulaIndexReadError";
  }
}

function assertSignalActive(signal?: AbortSignal): void {
  if (signal?.aborted) {
    throw new FormulaIndexRequestAbortedError();
  }
}

function freezeArray<T>(values: readonly T[]): readonly T[] {
  return Object.freeze([...values]);
}

function validationMessage(
  entity: string,
  result: { readonly valid: false; readonly issues: readonly { readonly message: string }[] },
): string {
  return `${entity} is invalid: ${result.issues.map((issue) => issue.message).join("; ")}`;
}

function filterKey(filter: FormulaDirectoryFilter): string {
  return JSON.stringify([
    filter.query,
    filter.publicationStatus,
    filter.completeness,
  ]);
}

export function createFormulaIndexCapability(
  reader: FormulaIndexReader,
): FormulaIndexCapability {
  let formulaGeneration = 0;
  let projectGeneration = 0;
  let revisionGeneration = 0;
  const formulaCache = new Map<string, readonly ThemeFormula[]>();
  const projectCache = new Map<ThemeFormulaId, readonly ThemeChainProject[]>();
  const revisionCache = new Map<ThemeChainProjectId, PublishedThemeChainRevision | null>();

  return {
    async listFormulas(filter, signal) {
      assertSignalActive(signal);
      if (
        typeof filter?.query !== "string" ||
        (filter.publicationStatus !== "all" &&
          !["exploratory", "published-partial", "published-complete", "inactive"].includes(filter.publicationStatus)) ||
        (filter.completeness !== "all" &&
          !["exploratory", "partial", "substantially-covered", "complete"].includes(filter.completeness))
      ) {
        throw new FormulaIndexInvalidRequestError("Formula directory filter is invalid.");
      }

      const key = filterKey(filter);
      if (formulaCache.has(key)) {
        assertSignalActive(signal);
        return formulaCache.get(key)!;
      }

      const generation = ++formulaGeneration;
      let formulas: readonly ThemeFormula[];
      try {
        formulas = await reader.listFormulas(filter, signal);
      } catch (error) {
        assertSignalActive(signal);
        throw new FormulaIndexReadError(
          error instanceof Error ? error.message : String(error),
        );
      }
      assertSignalActive(signal);
      if (generation !== formulaGeneration) {
        throw new FormulaIndexRequestAbortedError("A newer formula directory request superseded this request.");
      }

      const normalized: ThemeFormula[] = [];
      for (const formula of formulas) {
        const validation = validateThemeFormula(formula);
        if (!validation.valid) {
          throw new FormulaIndexInvalidDataError(
            validationMessage("Theme formula", validation),
          );
        }
        normalized.push(createFrozenFormula(formula));
      }

      const query = filter.query.trim().toLowerCase();
      const filtered = query === ""
        ? normalized
        : normalized.filter((formula) =>
            formula.expression.toLowerCase().includes(query) ||
            formula.title.toLowerCase().includes(query) ||
            formula.summary.toLowerCase().includes(query),
          );
      const result = freezeArray(filtered);
      formulaCache.set(key, result);
      return result;
    },

    async listProjects(formulaId, signal) {
      assertSignalActive(signal);
      if (typeof formulaId !== "string" || formulaId.trim() === "") {
        throw new FormulaIndexInvalidRequestError("Formula ID must be non-empty.");
      }

      if (projectCache.has(formulaId)) {
        assertSignalActive(signal);
        return projectCache.get(formulaId)!;
      }

      const generation = ++projectGeneration;
      let projects: readonly ThemeChainProject[];
      try {
        projects = await reader.listProjects(formulaId, signal);
      } catch (error) {
        assertSignalActive(signal);
        throw new FormulaIndexReadError(
          error instanceof Error ? error.message : String(error),
        );
      }
      assertSignalActive(signal);
      if (generation !== projectGeneration) {
        throw new FormulaIndexRequestAbortedError("A newer project directory request superseded this request.");
      }

      const normalized: ThemeChainProject[] = [];
      for (const project of projects) {
        const validation = validateThemeChainProject(project);
        if (!validation.valid) {
          throw new FormulaIndexInvalidDataError(
            validationMessage("Theme chain project", validation),
          );
        }
        if (project.formulaId !== formulaId) {
          throw new FormulaIndexInvalidDataError(
            `Theme chain project ${project.id} belongs to formula ${project.formulaId}, not ${formulaId}.`,
          );
        }
        normalized.push(createFrozenProject(project));
      }
      const result = freezeArray(normalized);
      projectCache.set(formulaId, result);
      return result;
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

      const generation = ++revisionGeneration;
      let revision: PublishedThemeChainRevision | null;
      try {
        revision = await reader.getPublishedRevision(projectId, signal);
      } catch (error) {
        assertSignalActive(signal);
        throw new FormulaIndexReadError(
          error instanceof Error ? error.message : String(error),
        );
      }
      assertSignalActive(signal);
      if (generation !== revisionGeneration) {
        throw new FormulaIndexRequestAbortedError("A newer published revision request superseded this request.");
      }

      if (revision === null) {
        revisionCache.set(projectId, null);
        return null;
      }
      if (revision.projectId !== projectId) {
        throw new FormulaIndexInvalidDataError(
          `Published revision ${revision.id} belongs to project ${revision.projectId}, not ${projectId}.`,
        );
      }
      const validation = validatePublishedThemeChainRevision(revision);
      if (!validation.valid) {
        throw new FormulaIndexInvalidDataError(
          validationMessage("Published theme chain revision", validation),
        );
      }
      const frozen = createFrozenPublishedRevision(revision);
      revisionCache.set(projectId, frozen);
      return frozen;
    },
  };
}

function createFrozenFormula(formula: ThemeFormula): ThemeFormula {
  return Object.freeze({
    ...formula,
    sourceScopes: Object.freeze(formula.sourceScopes.map((scope) =>
      Object.freeze({ ...scope, bookNumbers: Object.freeze([...scope.bookNumbers]) }),
    )),
    targetScopes: Object.freeze(formula.targetScopes.map((scope) =>
      Object.freeze({ ...scope, bookNumbers: Object.freeze([...scope.bookNumbers]) }),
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
        Object.freeze({ ...claim, scope: Object.freeze({ ...claim.scope }) }),
      )),
    }),
  });
}
