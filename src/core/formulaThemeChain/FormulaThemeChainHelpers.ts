import type {
  ScriptureReference,
  ThemeChainBranch,
  ThemeChainBranchStatus,
  ThemeChainCoverage,
  ThemeChainNode,
  ThemeChainParallelComparison,
  ThemeChainProject,
  ThemeChainScope,
  ThemeChainDetail,
  ThemeChainResearchSubject,
  ThemeFormula,
} from "./FormulaThemeChainTypes.js";

export interface BranchStatusSummary {
  readonly total: number;
  readonly attached: number;
  readonly partiallyAttached: number;
  readonly detached: number;
  readonly contested: number;
  readonly deferred: number;
  readonly counterevidence: number;
}

export function findEntityById<T extends { readonly id: string }>(
  entities: readonly T[],
  id: string,
): T | null {
  return entities.find((entity) => entity.id === id) ?? null;
}

export function findFormulaById(
  formulas: readonly ThemeFormula[],
  id: string,
): ThemeFormula | null {
  return findEntityById(formulas, id);
}

export function findProjectById(
  projects: readonly ThemeChainProject[],
  id: string,
): ThemeChainProject | null {
  return findEntityById(projects, id);
}

export function findNodeById(
  detail: ThemeChainDetail,
  id: string,
): ThemeChainNode | null {
  return findEntityById(detail.nodes, id);
}

export function findBranchById(
  detail: ThemeChainDetail,
  id: string,
): ThemeChainBranch | null {
  return findEntityById(detail.branches, id);
}

export function findComparisonById(
  detail: ThemeChainDetail,
  id: string,
): ThemeChainParallelComparison | null {
  return findEntityById(detail.comparisons, id);
}

export function themeChainScopesOverlap(
  left: ThemeChainScope,
  right: ThemeChainScope,
): boolean {
  return (
    left.workCode === right.workCode &&
    left.bookNumber === right.bookNumber &&
    left.chapterStart <= right.chapterEnd &&
    right.chapterStart <= left.chapterEnd
  );
}

class ReadonlyMapView<K, V> implements ReadonlyMap<K, V> {
  constructor(private readonly source: ReadonlyMap<K, V>) {}

  get size(): number {
    return this.source.size;
  }

  get(key: K): V | undefined {
    return this.source.get(key);
  }

  has(key: K): boolean {
    return this.source.has(key);
  }

  forEach(
    callbackfn: (value: V, key: K, map: ReadonlyMap<K, V>) => void,
    thisArg?: unknown,
  ): void {
    this.source.forEach((value, key) => {
      callbackfn.call(thisArg, value, key, this);
    });
  }

  entries(): IterableIterator<[K, V]> {
    return this.source.entries();
  }

  keys(): IterableIterator<K> {
    return this.source.keys();
  }

  values(): IterableIterator<V> {
    return this.source.values();
  }

  [Symbol.iterator](): IterableIterator<[K, V]> {
    return this.source[Symbol.iterator]();
  }
}

export function isThemeChainScopeExamined(
  scope: ThemeChainScope,
  coverage: ThemeChainCoverage,
): boolean {
  return coverage.claims.some(
    (claim) =>
      claim.assessment !== "unexamined" &&
      themeChainScopesOverlap(claim.scope, scope),
  );
}

export function scriptureReferenceOverlapsScope(
  reference: ScriptureReference,
  scope: ThemeChainScope,
): boolean {
  return (
    reference.workCode === scope.workCode &&
    reference.bookNumber === scope.bookNumber &&
    reference.chapterNumber >= scope.chapterStart &&
    reference.chapterNumber <= scope.chapterEnd
  );
}

export function groupBranchesByParentNode(
  branches: readonly ThemeChainBranch[],
): ReadonlyMap<ThemeChainNode["id"], readonly ThemeChainBranch[]> {
  const mutable = new Map<ThemeChainNode["id"], ThemeChainBranch[]>();
  for (const branch of branches) {
    const existing = mutable.get(branch.parentNodeId) ?? [];
    existing.push(branch);
    mutable.set(branch.parentNodeId, existing);
  }
  const grouped = new Map<ThemeChainNode["id"], readonly ThemeChainBranch[]>();
  for (const [nodeId, nodeBranches] of mutable) {
    grouped.set(nodeId, Object.freeze([...nodeBranches]));
  }
  return Object.freeze(new ReadonlyMapView(grouped));
}

export function getBranchesForParentNode(
  branches: readonly ThemeChainBranch[],
  parentNodeId: ThemeChainNode["id"],
): readonly ThemeChainBranch[] {
  return Object.freeze(
    branches.filter((branch) => branch.parentNodeId === parentNodeId),
  );
}

export function locateComparisonForSubject(
  detail: ThemeChainDetail,
  subject: ThemeChainResearchSubject,
): ThemeChainParallelComparison | null {
  return (
    detail.comparisons.find((comparison) => {
      if (subject.kind === "node" && comparison.subject.kind === "node") {
        return comparison.subject.nodeId === subject.nodeId;
      }
      if (subject.kind === "branch" && comparison.subject.kind === "branch") {
        return comparison.subject.branchId === subject.branchId;
      }
      return false;
    }) ?? null
  );
}

export function locateComparisonForNode(
  detail: ThemeChainDetail,
  nodeId: ThemeChainNode["id"],
): ThemeChainParallelComparison | null {
  return locateComparisonForSubject(detail, { kind: "node", nodeId });
}

export function locateComparisonForBranch(
  detail: ThemeChainDetail,
  branchId: ThemeChainBranch["id"],
): ThemeChainParallelComparison | null {
  return locateComparisonForSubject(detail, { kind: "branch", branchId });
}

export function summarizeBranchStatuses(
  branches: readonly ThemeChainBranch[],
): BranchStatusSummary {
  const counts: Record<ThemeChainBranchStatus, number> = {
    attached: 0,
    "partially-attached": 0,
    detached: 0,
    contested: 0,
    deferred: 0,
  };
  let counterevidence = 0;
  for (const branch of branches) {
    counts[branch.status] += 1;
    if (branch.kind === "counterevidence") {
      counterevidence += 1;
    }
  }

  return Object.freeze({
    total: branches.length,
    attached: counts.attached,
    partiallyAttached: counts["partially-attached"],
    detached: counts.detached,
    contested: counts.contested,
    deferred: counts.deferred,
    counterevidence,
  });
}

export function freezeImmutableValue<T>(value: T): T {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(value)) {
    const copied = value.map((item) => freezeImmutableValue(item));
    return Object.freeze(copied) as T;
  }

  const copy: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as object)) {
    copy[key] = freezeImmutableValue(item);
  }
  return Object.freeze(copy) as T;
}

export function createFrozenPublishedRevision(
  revision: import("./FormulaThemeChainTypes.js").PublishedThemeChainRevision,
): import("./FormulaThemeChainTypes.js").PublishedThemeChainRevision {
  return freezeImmutableValue(revision);
}
