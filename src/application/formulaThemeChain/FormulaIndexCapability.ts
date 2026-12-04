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
  readonly preserveAuthoredFormulaOrder?: boolean;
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

interface SharedRead<T> {
  readonly promise: Promise<T>;
  readonly controller: AbortController;
  consumers: number;
  settled: boolean;
}

function subscribeToSharedRead<T>(
  shared: SharedRead<T>,
  signal?: AbortSignal,
): Promise<T> {
  assertSignalActive(signal);
  shared.consumers += 1;
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    shared.consumers -= 1;
    if (shared.consumers === 0 && !shared.settled) {
      shared.controller.abort();
    }
  };

  return new Promise<T>((resolve, reject) => {
    let completed = false;
    const cleanup = () => signal?.removeEventListener("abort", onAbort);
    const finish = () => {
      if (completed) return false;
      completed = true;
      cleanup();
      release();
      return true;
    };
    const onAbort = () => {
      if (finish()) {
        reject(new FormulaIndexRequestAbortedError());
      }
    };

    signal?.addEventListener("abort", onAbort, { once: true });
    if (signal?.aborted) {
      onAbort();
      return;
    }

    shared.promise.then(
      (value) => {
        if (signal?.aborted) {
          onAbort();
        } else if (finish()) {
          resolve(value);
        }
      },
      (error: unknown) => {
        if (finish()) {
          reject(
            signal?.aborted
              ? new FormulaIndexRequestAbortedError()
              : error,
          );
        }
      },
    );
  });
}

function readShared<T, K>(
  inFlight: Map<K, SharedRead<T>>,
  key: K,
  signal: AbortSignal | undefined,
  operation: (signal: AbortSignal) => Promise<T>,
): Promise<T> {
  assertSignalActive(signal);
  let shared = inFlight.get(key);
  if (shared === undefined) {
    const controller = new AbortController();
    const created: SharedRead<T> = {
      controller,
      consumers: 0,
      settled: false,
      promise: Promise.resolve().then(() => operation(controller.signal)),
    };
    shared = created;
    inFlight.set(key, created);
    const removeFlight = () => {
      created.settled = true;
      if (inFlight.get(key) === created) {
        inFlight.delete(key);
      }
    };
    void created.promise.then(removeFlight, removeFlight);
  }
  return subscribeToSharedRead(shared, signal);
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

function awaitWithAbort<T>(
  promise: Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  if (signal === undefined) {
    return promise;
  }
  assertSignalActive(signal);
  return new Promise<T>((resolve, reject) => {
    const cleanup = () => signal.removeEventListener("abort", onAbort);
    const onAbort = () => {
      cleanup();
      reject(new FormulaIndexRequestAbortedError());
    };
    signal.addEventListener("abort", onAbort, { once: true });
    promise.then(
      (value) => {
        cleanup();
        try {
          assertSignalActive(signal);
          resolve(value);
        } catch (error) {
          reject(error);
        }
      },
      (error: unknown) => {
        cleanup();
        reject(signal.aborted ? new FormulaIndexRequestAbortedError() : error);
      },
    );
  });
}

async function readSource<T>(
  read: (signal?: AbortSignal) => Promise<T>,
  signal?: AbortSignal,
): Promise<T> {
  assertSignalActive(signal);
  try {
    return await awaitWithAbort(Promise.resolve(read(signal)), signal);
  } catch (error: unknown) {
    if (signal?.aborted) {
      throw new FormulaIndexRequestAbortedError();
    }
    if (
      error instanceof FormulaIndexInvalidDataError ||
      error instanceof FormulaIndexInvalidRequestError ||
      error instanceof FormulaIndexFormulaNotFoundError ||
      error instanceof FormulaIndexProjectNotFoundError ||
      error instanceof FormulaIndexNoPublishedRevisionError ||
      error instanceof FormulaIndexMissingRevisionError
    ) {
      throw error;
    }
    throw new FormulaIndexReadError();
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

const formulaExpressionCollator = new Intl.Collator("en-US", {
  numeric: true,
  sensitivity: "variant",
});

function compareFormulas(left: ThemeFormula, right: ThemeFormula): number {
  return formulaExpressionCollator.compare(left.expression, right.expression) ||
    compareText(left.title, right.title) ||
    compareText(left.id, right.id);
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
    new Map<string, SharedRead<readonly ThemeFormula[]>>();
  const formulaListCache =
    new Map<string, readonly ThemeFormula[]>();
  const formulaListInFlight =
    new Map<string, SharedRead<readonly ThemeFormula[]>>();
  const projectCache =
    new Map<ThemeFormulaId, readonly ThemeChainProject[]>();
  const projectInFlight =
    new Map<ThemeFormulaId, SharedRead<readonly ThemeChainProject[]>>();
  const revisionCache =
    new Map<ThemeChainProjectId, PublishedThemeChainRevision | null>();
  const revisionInFlight =
    new Map<ThemeChainProjectId, SharedRead<PublishedThemeChainRevision | null>>();

  const loadRawFormulaList = async (
    signal?: AbortSignal,
  ): Promise<readonly ThemeFormula[]> => {
    assertSignalActive(signal);
    if (rawFormulaList !== null) {
      assertSignalActive(signal);
      return rawFormulaList;
    }

    return readShared(
      rawFormulaListInFlight,
      "raw-formula-list",
      signal,
      async (sharedSignal) => {
        const raw = await readSource(
          (sourceSignal) => reader.listFormulas(sourceSignal),
          sharedSignal,
        );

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
        }
        if (!reader.preserveAuthoredFormulaOrder) {
          normalized.sort(compareFormulas);
        }
        const result = freezeArray(normalized);
        assertSignalActive(sharedSignal);
        for (const formula of result) {
          rawFormulaCache.set(formula.id, formula);
        }
        rawFormulaList = result;
        return result;
      },
    );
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

    return readShared(
      projectInFlight,
      formulaId,
      signal,
      async (sharedSignal) => {
        const raw = await readSource(
          (sourceSignal) => reader.listProjects(formulaId, sourceSignal),
          sharedSignal,
        );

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
        const formula = rawFormulaCache.get(formulaId);
        if (formula === undefined) {
          throw new FormulaIndexFormulaNotFoundError(formulaId);
        }
        const actualIds = normalized.map((project) => project.id).sort(compareText);
        const expectedIds = [...formula.projectIds].sort(compareText);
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
        const projectsById = new Map(normalized.map((project) => [project.id, project]));
        const result = freezeArray(
          formula.projectIds.map((id) => projectsById.get(id)!),
        );
        assertSignalActive(sharedSignal);
        projectCache.set(formulaId, result);
        return result;
      },
    );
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

      return readShared(
        formulaListInFlight,
        key,
        signal,
        async (sharedSignal) => {
          const rawFormulas = await loadRawFormulaList(sharedSignal);
          const query = normalizeQuery(filter.query);
          const selected: ThemeFormula[] = [];

          for (const formula of rawFormulas) {
            const projects = await loadProjects(formula.id, sharedSignal);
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
            const projectMatches =
              projects.length === 0
                ? filter.publicationStatus === "all" &&
                  filter.completeness === "all"
                : projects.some((project) =>
                    (filter.publicationStatus === "all" ||
                      project.publicationStatus === filter.publicationStatus) &&
                    (filter.completeness === "all" ||
                      project.coverage.completeness === filter.completeness),
                  );

            if (
              (formulaTextMatches || projectTextMatches) &&
              projectMatches
            ) {
              selected.push(formula);
            }
          }
          if (!reader.preserveAuthoredFormulaOrder) {
            selected.sort(compareFormulas);
          }
          const result = freezeArray(selected);
          assertSignalActive(sharedSignal);
          formulaListCache.set(key, result);
          return result;
        },
      );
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

      return readShared(
        revisionInFlight,
        projectId,
        signal,
        async (sharedSignal) => {
          const { formula, project } = await findProject(projectId, sharedSignal);
          if (project.currentRevisionId === null) {
            assertSignalActive(sharedSignal);
            revisionCache.set(projectId, null);
            return null;
          }

          const revision = await readSource(
            (sourceSignal) => reader.getPublishedRevision(projectId, sourceSignal),
            sharedSignal,
          );
          if (revision === null) {
            throw new FormulaIndexMissingRevisionError(
              projectId,
              project.currentRevisionId,
            );
          }
          const identityIssues: ThemeChainValidationIssue[] = [];
          if (revision.id !== project.currentRevisionId) {
            identityIssues.push({
              code: "revision.idMismatch",
              message: "Revision ID must match the Project currentRevisionId.",
              entityKind: "revision",
              entityId: revision.id,
              path: "revision.id",
            });
          }
          if (revision.projectId !== project.id) {
            identityIssues.push({
              code: "revision.projectMismatch",
              message: "Revision projectId must match the Project ID.",
              entityKind: "revision",
              entityId: revision.id,
              path: "revision.projectId",
            });
          }
          if (revision.detail.projectId !== project.id) {
            identityIssues.push({
              code: "revision.detailProjectMismatch",
              message: "Revision detail projectId must match the Project ID.",
              entityKind: "detail",
              entityId: revision.id,
              path: "revision.detail.projectId",
            });
          }
          if (identityIssues.length > 0) {
            throw new FormulaIndexInvalidDataError(
              "Published Revision is inconsistent with its Project.",
              identityIssues,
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
          assertSignalActive(sharedSignal);
          revisionCache.set(projectId, frozen);
          return frozen;
        },
      );
    },
  };
}
