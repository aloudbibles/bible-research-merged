import {
  absoluteChapterToBookChapter,
  bookChapterToAbsoluteChapter,
} from "../scripture/chapterCoordinates.js";
import type {
  FormulaBookScope,
  PublishedThemeChainRevision,
  ScriptureReference,
  ThemeChainCoverageClaim,
  ThemeChainDetail,
  ThemeChainProject,
  ThemeChainPublishedBundle,
  ThemeChainScope,
  ThemeFormula,
  ThemeChainBranch,
  ThemeChainParallelComparison,
  ThemeChainResearchSubject,
} from "./FormulaThemeChainTypes.js";

export type ThemeChainEntityKind =
  | "formula"
  | "formula-scope"
  | "project"
  | "scope"
  | "coverage"
  | "coverage-claim"
  | "detail"
  | "node"
  | "branch"
  | "comparison"
  | "revision"
  | "review"
  | "attribution"
  | "scripture-reference"
  | "bundle";

export interface ThemeChainValidationIssue {
  readonly code: string;
  readonly message: string;
  readonly entityKind: ThemeChainEntityKind;
  readonly entityId?: string;
  readonly path?: string;
}

export type ThemeChainValidationResult =
  | { readonly valid: true; readonly issues: readonly [] }
  | { readonly valid: false; readonly issues: readonly ThemeChainValidationIssue[] };

const emptyIssues: readonly [] = Object.freeze([]);

class ValidationIssueCollector {
  private readonly mutableIssues: ThemeChainValidationIssue[] = [];
  private readonly seen = new Set<string>();

  add(issue: ThemeChainValidationIssue): void {
    const key = [
      issue.code,
      issue.entityKind,
      issue.entityId ?? "",
      issue.path ?? "",
    ].join("\u0000");
    if (this.seen.has(key)) {
      return;
    }
    this.seen.add(key);
    this.mutableIssues.push(issue);
  }

  result(): ThemeChainValidationResult {
    if (this.mutableIssues.length === 0) {
      return { valid: true, issues: emptyIssues };
    }
    return {
      valid: false,
      issues: Object.freeze([...this.mutableIssues]),
    };
  }
}

function issue(
  code: string,
  message: string,
  entityKind: ThemeChainEntityKind,
  path: string,
  entityId?: string,
): ThemeChainValidationIssue {
  const result = entityId === undefined
    ? { code, message, entityKind, path }
    : { code, message, entityKind, entityId, path };
  return Object.freeze(result);
}

function isNonEmpty(value: string): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

function isPositiveInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value >= 1;
}

function isOneOf<T extends string>(
  value: string,
  allowed: readonly T[],
): value is T {
  return allowed.includes(value as T);
}

const formulaStatuses = ["proposed", "active", "deprecated"] as const;
const publicationStatuses = [
  "exploratory",
  "published-partial",
  "published-complete",
  "inactive",
] as const;
const scopeAssessments = [
  "unexamined",
  "no-link-observed",
  "link-proposed",
  "partially-supported",
  "link-supported",
  "counterevidence-observed",
] as const;
const completenessValues = [
  "exploratory",
  "partial",
  "substantially-covered",
  "complete",
] as const;
const evidenceStatuses = [
  "observation",
  "supported",
  "contested",
  "unresolved",
] as const;
const relations = [
  "origin",
  "development",
  "contrast",
  "turning-point",
  "response",
  "fulfillment",
] as const;
const branchStatuses = [
  "attached",
  "partially-attached",
  "detached",
  "contested",
  "deferred",
] as const;
const branchKinds = [
  "branch",
  "bridge",
  "counterevidence",
  "foreshadowing",
  "mirror",
  "unclassified",
] as const;
const parallelRelationships = [
  "same-direction",
  "opposite-direction",
  "partial",
  "bridge",
  "counterexample",
  "unresolved",
] as const;
const parallelAssessments = [
  "supported",
  "partially-supported",
  "insufficient-evidence",
  "counterevidence",
  "unresolved",
] as const;
const publicationDecisions = [
  "pending",
  "accepted",
  "accepted-as-partial",
  "changes-requested",
  "rejected",
] as const;
export function validateScriptureReference(
  reference: ScriptureReference,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  const pathPrefix = "scripture";

  if (!isNonEmpty(reference.workCode)) {
    collector.add(issue("scripture.work.empty", "ScriptureReference workCode must be non-empty.", "scripture-reference", `${pathPrefix}.workCode`));
  }
  if (!isPositiveInteger(reference.bookNumber)) {
    collector.add(issue("scripture.book.invalid", "ScriptureReference bookNumber must be positive.", "scripture-reference", `${pathPrefix}.bookNumber`));
  }
  if (!isPositiveInteger(reference.chapterNumber)) {
    collector.add(issue("scripture.chapter.invalid", "ScriptureReference chapterNumber must be positive.", "scripture-reference", `${pathPrefix}.chapterNumber`));
  }
  if (!isPositiveInteger(reference.absoluteChapterNumber)) {
    collector.add(issue("scripture.absoluteChapter.invalid", "ScriptureReference absoluteChapterNumber must be positive.", "scripture-reference", `${pathPrefix}.absoluteChapterNumber`));
  }
  if (!isPositiveInteger(reference.verseStart)) {
    collector.add(issue("scripture.verseStart.invalid", "ScriptureReference verseStart must be positive.", "scripture-reference", `${pathPrefix}.verseStart`));
  }
  if (!isPositiveInteger(reference.verseEnd)) {
    collector.add(issue("scripture.verseEnd.invalid", "ScriptureReference verseEnd must be positive.", "scripture-reference", `${pathPrefix}.verseEnd`));
  } else if (isPositiveInteger(reference.verseStart) && reference.verseEnd < reference.verseStart) {
    collector.add(issue("scripture.range.reversed", "ScriptureReference verseEnd must be at least verseStart.", "scripture-reference", `${pathPrefix}.verseEnd`));
  }

  if (
    isPositiveInteger(reference.bookNumber) &&
    isPositiveInteger(reference.chapterNumber)
  ) {
    const absolute = bookChapterToAbsoluteChapter(
      reference.bookNumber,
      reference.chapterNumber,
    );
    if (!absolute.valid) {
      collector.add(issue("scripture.coordinates.outsideCanonical", "ScriptureReference is outside the canonical 66-book structure.", "scripture-reference", `${pathPrefix}.bookNumber`));
    } else if (
      isPositiveInteger(reference.absoluteChapterNumber) &&
      absolute.value !== reference.absoluteChapterNumber
    ) {
      collector.add(issue("scripture.coordinates.mismatch", "ScriptureReference canonical chapter coordinates do not agree.", "scripture-reference", `${pathPrefix}.absoluteChapterNumber`));
    }
  }

  if (isPositiveInteger(reference.absoluteChapterNumber)) {
    const located = absoluteChapterToBookChapter(reference.absoluteChapterNumber);
    if (
      !located.valid ||
      located.value.bookNumber !== reference.bookNumber ||
      located.value.chapterNumber !== reference.chapterNumber
    ) {
      if (!located.valid) {
        collector.add(issue("scripture.coordinates.outsideCanonical", "ScriptureReference absoluteChapterNumber is outside the canonical 66-book structure.", "scripture-reference", `${pathPrefix}.absoluteChapterNumber`));
      }
    }
  }

  return collector.result();
}

export function validateThemeChainScope(
  scope: ThemeChainScope,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  if (!isNonEmpty(scope.workCode)) {
    collector.add(issue("scope.work.empty", "ThemeChainScope workCode must be non-empty.", "scope", "scope.workCode"));
  }
  if (!isPositiveInteger(scope.bookNumber) || scope.bookNumber > 66) {
    collector.add(issue("scope.book.invalid", "ThemeChainScope bookNumber must be valid.", "scope", "scope.bookNumber"));
  }
  if (!isPositiveInteger(scope.chapterStart)) {
    collector.add(issue("scope.chapterStart.invalid", "ThemeChainScope chapterStart must be positive.", "scope", "scope.chapterStart"));
  }
  if (!isPositiveInteger(scope.chapterEnd)) {
    collector.add(issue("scope.chapterEnd.invalid", "ThemeChainScope chapterEnd must be positive.", "scope", "scope.chapterEnd"));
  } else if (
    isPositiveInteger(scope.chapterStart) &&
    scope.chapterEnd < scope.chapterStart
  ) {
    collector.add(issue("scope.range.reversed", "ThemeChainScope chapterEnd must be at least chapterStart.", "scope", "scope.chapterEnd"));
  }

  for (const [field, chapterNumber] of [
    ["scope.chapterStart", scope.chapterStart],
    ["scope.chapterEnd", scope.chapterEnd],
  ] as const) {
    if (isPositiveInteger(chapterNumber) && isPositiveInteger(scope.bookNumber)) {
      const absolute = bookChapterToAbsoluteChapter(scope.bookNumber, chapterNumber);
      if (!absolute.valid) {
        collector.add(issue("scope.chapter.outsideCanonical", "ThemeChainScope chapter is outside the canonical book.", "scope", field));
      }
    }
  }

  return collector.result();
}

export function validateFormulaBookScope(
  scope: FormulaBookScope,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  if (!isNonEmpty(scope.workCode)) {
    collector.add(issue("formula.scope.work.empty", "FormulaBookScope workCode must be non-empty.", "formula-scope", "formulaScope.workCode"));
  }
  if (scope.bookNumbers.length === 0) {
    collector.add(issue("formula.scope.books.empty", "FormulaBookScope bookNumbers must not be empty.", "formula-scope", "formulaScope.bookNumbers"));
  }
  const seen = new Set<number>();
  scope.bookNumbers.forEach((bookNumber, index) => {
    if (!isPositiveInteger(bookNumber) || bookNumber > 66) {
      collector.add(issue("formula.scope.book.invalid", "FormulaBookScope contains an invalid bookNumber.", "formula-scope", `formulaScope.bookNumbers[${index}]`));
    } else if (seen.has(bookNumber)) {
      collector.add(issue("formula.scope.book.duplicate", "FormulaBookScope contains duplicate bookNumbers.", "formula-scope", `formulaScope.bookNumbers[${index}]`));
    }
    seen.add(bookNumber);
  });
  return collector.result();
}

export function validateThemeFormula(formula: ThemeFormula): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  const entityId = isNonEmpty(formula.id) ? formula.id : undefined;

  if (!isNonEmpty(formula.id)) {
    collector.add(issue("id.empty", "Formula ID must be non-empty.", "formula", "formula.id"));
  }
  if (!isNonEmpty(formula.expression)) {
    collector.add(issue("formula.expression.empty", "Formula expression must be non-empty.", "formula", "formula.expression", entityId));
  }
  if (!isNonEmpty(formula.title)) {
    collector.add(issue("formula.title.empty", "Formula title must be non-empty.", "formula", "formula.title", entityId));
  }
  if (!isNonEmpty(formula.summary)) {
    collector.add(issue("formula.summary.empty", "Formula summary must be non-empty.", "formula", "formula.summary", entityId));
  }
  if (!isOneOf(formula.status as string, formulaStatuses)) {
    collector.add(issue("enum.invalid", "Formula status is invalid.", "formula", "formula.status", entityId));
  }

  formula.sourceScopes.forEach((scope, scopeIndex) => {
    const result = validateFormulaBookScope(scope);
    for (const nested of result.valid ? [] : result.issues) {
      collector.add({
        ...nested,
        path: `formula.sourceScopes[${scopeIndex}].${nested.path?.replace("formulaScope.", "") ?? ""}`,
      });
    }
  });
  formula.targetScopes.forEach((scope, scopeIndex) => {
    const result = validateFormulaBookScope(scope);
    for (const nested of result.valid ? [] : result.issues) {
      collector.add({
        ...nested,
        path: `formula.targetScopes[${scopeIndex}].${nested.path?.replace("formulaScope.", "") ?? ""}`,
      });
    }
  });

  const projectIds = new Set<string>();
  formula.projectIds.forEach((projectId, index) => {
    if (!isNonEmpty(projectId)) {
      collector.add(issue("formula.projectId.empty", "Formula project ID must be non-empty.", "formula", `formula.projectIds[${index}]`, entityId));
    } else if (projectIds.has(projectId)) {
      collector.add(issue("formula.projectId.duplicate", "Formula projectIds must be unique.", "formula", `formula.projectIds[${index}]`, entityId));
    }
    if (isNonEmpty(projectId)) {
      projectIds.add(projectId);
    }
  });

  return collector.result();
}

export function validateCoverageClaim(
  claim: ThemeChainCoverageClaim,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  if (!isNonEmpty(claim.id)) {
    collector.add(issue("coverage.claimId.empty", "Coverage claim ID must be non-empty.", "coverage-claim", "coverageClaim.id"));
  }
  if (!isOneOf(claim.assessment as string, scopeAssessments)) {
    collector.add(issue("enum.invalid", "Coverage claim assessment is invalid.", "coverage-claim", "coverageClaim.assessment", isNonEmpty(claim.id) ? claim.id : undefined));
  }
  const scopeResult = validateThemeChainScope(claim.scope);
  for (const nested of scopeResult.valid ? [] : scopeResult.issues) {
    collector.add({
      ...nested,
      path: `coverageClaim.scope.${nested.path?.replace("scope.", "") ?? ""}`,
      entityId: isNonEmpty(claim.id) ? claim.id : nested.entityId,
    });
  }
  return collector.result();
}

export function validateCoverageClaims(
  claims: readonly ThemeChainCoverageClaim[],
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  const seen = new Set<string>();
  claims.forEach((claim, claimIndex) => {
    if (!isNonEmpty(claim.id)) {
      collector.add(issue("coverage.claimId.empty", "Coverage claim ID must be non-empty.", "coverage-claim", `coverage.claims[${claimIndex}].id`));
    } else if (seen.has(claim.id)) {
      collector.add(issue("coverage.claimId.duplicate", "Coverage claim IDs must be unique.", "coverage-claim", `coverage.claims[${claimIndex}].id`, claim.id));
    }
    if (isNonEmpty(claim.id)) {
      seen.add(claim.id);
    }
    const result = validateCoverageClaim(claim);
    for (const nested of result.valid ? [] : result.issues) {
      const nestedPath = nested.path ?? "";
      const relative = nestedPath.startsWith("coverageClaim.scope.")
        ? nestedPath.replace("coverageClaim.scope.", "scope.")
        : nestedPath.replace("coverageClaim.", "");
      collector.add({
        ...nested,
        path: `coverage.claims[${claimIndex}].${relative}`,
      });
    }
  });
  return collector.result();
}

function themeChainScopesOverlap(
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

function intervalCovered(
  scope: ThemeChainScope,
  claims: readonly ThemeChainCoverageClaim[],
): boolean {
  const ranges = claims
    .filter((claim) =>
      claim.assessment !== "unexamined" &&
      claim.scope.workCode === scope.workCode &&
      claim.scope.bookNumber === scope.bookNumber,
    )
    .map((claim) => claim.scope)
    .sort((left, right) => left.chapterStart - right.chapterStart);
  let coveredThrough = scope.chapterStart - 1;
  for (const range of ranges) {
    if (range.chapterStart > coveredThrough + 1) break;
    if (range.chapterEnd > coveredThrough) coveredThrough = range.chapterEnd;
  }
  return coveredThrough >= scope.chapterEnd;
}

export function validateThemeChainProject(
  project: ThemeChainProject,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  const entityId = isNonEmpty(project.id) ? project.id : undefined;

  if (!isNonEmpty(project.id)) collector.add(issue("id.empty", "Project ID must be non-empty.", "project", "project.id"));
  if (!isNonEmpty(project.formulaId)) collector.add(issue("project.formulaId.empty", "Project formulaId must be non-empty.", "project", "project.formulaId", entityId));
  if (!isNonEmpty(project.title)) collector.add(issue("project.title.empty", "Project title must be non-empty.", "project", "project.title", entityId));
  if (!isNonEmpty(project.summary)) collector.add(issue("project.summary.empty", "Project summary must be non-empty.", "project", "project.summary", entityId));
  if (!isOneOf(project.publicationStatus as string, publicationStatuses)) collector.add(issue("enum.invalid", "Project publicationStatus is invalid.", "project", "project.publicationStatus", entityId));
  if (!isOneOf(project.coverage.completeness as string, completenessValues)) collector.add(issue("enum.invalid", "Project completeness is invalid.", "coverage", "project.coverage.completeness", entityId));
  if (project.currentRevisionId !== null && !isNonEmpty(project.currentRevisionId)) {
    collector.add(issue("project.currentRevisionId.empty", "Project currentRevisionId must be non-empty or null.", "project", "project.currentRevisionId", entityId));
  }

  project.declaredScopes.forEach((scope, index) => {
    const result = validateThemeChainScope(scope);
    for (const nested of result.valid ? [] : result.issues) {
      collector.add({ ...nested, path: `project.declaredScopes[${index}].${nested.path?.replace("scope.", "") ?? ""}`, entityId });
    }
  });

  const coverageResult = validateCoverageClaims(project.coverage.claims);
  for (const nested of coverageResult.valid ? [] : coverageResult.issues) {
    collector.add({ ...nested, path: `project.${nested.path}` });
  }

  project.coverage.claims.forEach((claim, index) => {
    if (
      project.coverage.completeness === "complete" &&
      claim.assessment === "unexamined" &&
      project.declaredScopes.some((scope) => themeChainScopesOverlap(claim.scope, scope))
    ) {
      collector.add(issue("coverage.complete.unexamined", "Complete coverage cannot contain an unexamined claim.", "coverage-claim", `project.coverage.claims[${index}].assessment`, isNonEmpty(claim.id) ? claim.id : undefined));
    }
  });

  if (project.publicationStatus === "published-complete" && project.coverage.completeness !== "complete") {
    collector.add(issue("project.publishedComplete.requiresComplete", "Published-complete projects require complete coverage.", "project", "project.publicationStatus", entityId));
  }
  if (project.publicationStatus === "published-partial" && project.coverage.completeness === "complete") {
    collector.add(issue("project.publishedPartial.cannotBeComplete", "Published-partial projects cannot use complete coverage.", "project", "project.publicationStatus", entityId));
  }
  if (project.publicationStatus === "published-partial" && !isNonEmpty(project.coverage.coverageNote)) {
    collector.add(issue("project.publishedPartial.noteRequired", "Published-partial projects require a non-empty coverage note.", "coverage", "project.coverage.coverageNote", entityId));
  }

  if (project.coverage.completeness === "complete") {
    project.declaredScopes.forEach((scope, index) => {
      if (!intervalCovered(scope, project.coverage.claims)) {
        collector.add(issue("coverage.complete.gap", "A complete project cannot contain a gap in a declared scope.", "coverage", `project.declaredScopes[${index}]`, entityId));
      }
    });
  }

  return collector.result();
}

function validateDetailNodes(detail: ThemeChainDetail, collector: ValidationIssueCollector): Set<string> {
  const nodeIds = new Set<string>();
  let previousOrder: number | null = null;
  const seenOrders = new Set<number>();
  detail.nodes.forEach((nodeValue, index) => {
    const entityId = isNonEmpty(nodeValue.id) ? nodeValue.id : undefined;
    if (!isNonEmpty(nodeValue.id)) {
      collector.add(issue("id.empty", "Node ID must be non-empty.", "node", `revision.detail.nodes[${index}].id`));
    } else if (nodeIds.has(nodeValue.id)) {
      collector.add(issue("id.duplicate", "Node IDs must be unique.", "node", `revision.detail.nodes[${index}].id`, nodeValue.id));
    } else {
      nodeIds.add(nodeValue.id);
    }
    if (!isPositiveInteger(nodeValue.order)) {
      collector.add(issue("node.order.invalid", "Node order must be a positive integer.", "node", `revision.detail.nodes[${index}].order`, entityId));
    } else if (seenOrders.has(nodeValue.order)) {
      collector.add(issue("node.order.duplicate", "Node order must be unique.", "node", `revision.detail.nodes[${index}].order`, entityId));
    } else {
      seenOrders.add(nodeValue.order);
    }
    if (!isNonEmpty(nodeValue.title)) {
      collector.add(issue("node.title.empty", "Node title must be non-empty.", "node", `revision.detail.nodes[${index}].title`, entityId));
    }
    if (!isNonEmpty(nodeValue.explanation)) {
      collector.add(issue("node.explanation.empty", "Node explanation must be non-empty.", "node", `revision.detail.nodes[${index}].explanation`, entityId));
    }
    if (!isOneOf(nodeValue.evidenceStatus as string, evidenceStatuses)) {
      collector.add(issue("enum.invalid", "Node evidenceStatus is invalid.", "node", `revision.detail.nodes[${index}].evidenceStatus`, entityId));
    }
    if (nodeValue.relationToPrevious !== null && !isOneOf(nodeValue.relationToPrevious as string, relations)) {
      collector.add(issue("enum.invalid", "Node relationToPrevious is invalid.", "node", `revision.detail.nodes[${index}].relationToPrevious`, entityId));
    }
    if (previousOrder !== null && nodeValue.order <= previousOrder) {
      collector.add(issue("node.order.notAscending", "Node order must be strictly increasing.", "node", `revision.detail.nodes[${index}].order`, entityId));
    }
    if (isPositiveInteger(nodeValue.order)) previousOrder = nodeValue.order;
    if (nodeValue.references.length === 0) {
      collector.add(issue("node.references.empty", "Node must contain at least one ScriptureReference.", "node", `revision.detail.nodes[${index}].references`, entityId));
    }
    nodeValue.references.forEach((reference, referenceIndex) => {
      const result = validateScriptureReference(reference);
      for (const nested of result.valid ? [] : result.issues) {
        collector.add({ ...nested, path: `revision.detail.nodes[${index}].references[${referenceIndex}].${nested.path?.replace("scripture.", "") ?? ""}`, entityId });
      }
    });
  });
  return nodeIds;
}

function validateDetailBranches(
  detail: ThemeChainDetail,
  nodeIds: ReadonlySet<string>,
  collector: ValidationIssueCollector,
): Set<string> {
  const branchIds = new Set<string>();
  detail.branches.forEach((branchValue: ThemeChainBranch, index) => {
    const entityId = isNonEmpty(branchValue.id) ? branchValue.id : undefined;
    if (!isNonEmpty(branchValue.id)) {
      collector.add(issue("id.empty", "Branch ID must be non-empty.", "branch", `revision.detail.branches[${index}].id`));
    } else if (branchIds.has(branchValue.id)) {
      collector.add(issue("id.duplicate", "Branch IDs must be unique.", "branch", `revision.detail.branches[${index}].id`, branchValue.id));
    } else {
      branchIds.add(branchValue.id);
    }
    if (!isNonEmpty(branchValue.title)) {
      collector.add(issue("branch.title.empty", "Branch title must be non-empty.", "branch", `revision.detail.branches[${index}].title`, entityId));
    }
    if (!isNonEmpty(branchValue.observation)) {
      collector.add(issue("branch.observation.empty", "Branch observation must be non-empty.", "branch", `revision.detail.branches[${index}].observation`, entityId));
    }
    if (!isOneOf(branchValue.status as string, branchStatuses)) {
      collector.add(issue("enum.invalid", "Branch status is invalid.", "branch", `revision.detail.branches[${index}].status`, entityId));
    }
    if (!isOneOf(branchValue.kind as string, branchKinds)) {
      collector.add(issue("enum.invalid", "Branch kind is invalid.", "branch", `revision.detail.branches[${index}].kind`, entityId));
    }
    if (!isOneOf(branchValue.evidenceStatus as string, evidenceStatuses)) {
      collector.add(issue("enum.invalid", "Branch evidenceStatus is invalid.", "branch", `revision.detail.branches[${index}].evidenceStatus`, entityId));
    }
    if (branchValue.attachmentNote !== null && !isNonEmpty(branchValue.attachmentNote)) {
      collector.add(issue("branch.attachmentNote.empty", "Branch attachmentNote must be non-empty or null.", "branch", `revision.detail.branches[${index}].attachmentNote`, entityId));
    }

    if (!isNonEmpty(branchValue.parentNodeId)) {
      collector.add(issue("branch.parentId.empty", "Branch parentNodeId must be non-empty.", "branch", `revision.detail.branches[${index}].parentNodeId`, entityId));
    } else if (!nodeIds.has(branchValue.parentNodeId)) {
      collector.add(issue("branch.parent.missing", "Branch parentNodeId must refer to an existing node.", "branch", `revision.detail.branches[${index}].parentNodeId`, entityId));
    }

    if (branchValue.targetNodeId !== null) {
      if (!isNonEmpty(branchValue.targetNodeId)) {
        collector.add(issue("branch.target.empty", "Branch targetNodeId must be non-empty or null.", "branch", `revision.detail.branches[${index}].targetNodeId`, entityId));
      } else if (!nodeIds.has(branchValue.targetNodeId)) {
        collector.add(issue("branch.target.missing", "Branch targetNodeId must refer to an existing node.", "branch", `revision.detail.branches[${index}].targetNodeId`, entityId));
      }
    }

    if (branchValue.comparisonId !== null && !isNonEmpty(branchValue.comparisonId)) {
      collector.add(issue("branch.comparison.empty", "Branch comparisonId must be non-empty or null.", "branch", `revision.detail.branches[${index}].comparisonId`, entityId));
    }

    if (branchValue.references.length === 0) {
      collector.add(issue("branch.references.empty", "Branch must contain at least one ScriptureReference.", "branch", `revision.detail.branches[${index}].references`, entityId));
    }
    branchValue.references.forEach((reference, referenceIndex) => {
      const result = validateScriptureReference(reference);
      for (const nested of result.valid ? [] : result.issues) {
        collector.add({ ...nested, path: `revision.detail.branches[${index}].references[${referenceIndex}].${nested.path?.replace("scripture.", "") ?? ""}`, entityId });
      }
    });
  });
  return branchIds;
}

function validateDetailComparisons(
  detail: ThemeChainDetail,
  nodeIds: ReadonlySet<string>,
  branchIds: ReadonlySet<string>,
  collector: ValidationIssueCollector,
): Map<string, ThemeChainParallelComparison> {
  const comparisons = new Map<string, ThemeChainParallelComparison>();
  detail.comparisons.forEach((comparisonValue: ThemeChainParallelComparison, index) => {
    const entityId = isNonEmpty(comparisonValue.id) ? comparisonValue.id : undefined;
    if (!isNonEmpty(comparisonValue.id)) {
      collector.add(issue("id.empty", "Comparison ID must be non-empty.", "comparison", `revision.detail.comparisons[${index}].id`));
    } else if (comparisons.has(comparisonValue.id)) {
      collector.add(issue("id.duplicate", "Comparison IDs must be unique.", "comparison", `revision.detail.comparisons[${index}].id`, comparisonValue.id));
    } else {
      comparisons.set(comparisonValue.id, comparisonValue);
    }

    if (!isNonEmpty(comparisonValue.left.label)) {
      collector.add(issue("comparison.left.label.empty", "Comparison left passage label must be non-empty.", "comparison", `revision.detail.comparisons[${index}].left.label`, entityId));
    }
    if (!isNonEmpty(comparisonValue.right.label)) {
      collector.add(issue("comparison.right.label.empty", "Comparison right passage label must be non-empty.", "comparison", `revision.detail.comparisons[${index}].right.label`, entityId));
    }
    if (comparisonValue.left.references.length === 0) {
      collector.add(issue("comparison.left.references.empty", "Comparison must contain left references.", "comparison", `revision.detail.comparisons[${index}].left.references`, entityId));
    }
    if (comparisonValue.right.references.length === 0) {
      collector.add(issue("comparison.right.references.empty", "Comparison must contain right references.", "comparison", `revision.detail.comparisons[${index}].right.references`, entityId));
    }

    const detailFields: ReadonlyArray<readonly [string, string, string]> = [
      ["sharedQuestion", comparisonValue.detail.sharedQuestion, "comparison.sharedQuestion.empty"],
      ["leftSubject", comparisonValue.detail.leftSubject, "comparison.leftSubject.empty"],
      ["rightSubject", comparisonValue.detail.rightSubject, "comparison.rightSubject.empty"],
      ["leftAction", comparisonValue.detail.leftAction, "comparison.leftAction.empty"],
      ["rightAction", comparisonValue.detail.rightAction, "comparison.rightAction.empty"],
      ["leftObject", comparisonValue.detail.leftObject, "comparison.leftObject.empty"],
      ["rightObject", comparisonValue.detail.rightObject, "comparison.rightObject.empty"],
      ["leftStateChange", comparisonValue.detail.leftStateChange, "comparison.leftStateChange.empty"],
      ["rightStateChange", comparisonValue.detail.rightStateChange, "comparison.rightStateChange.empty"],
      ["conclusion", comparisonValue.detail.conclusion, "comparison.conclusion.empty"],
    ];
    detailFields.forEach(([field, value, code]) => {
      if (!isNonEmpty(value)) {
        collector.add(issue(code, "Comparison detail field must be non-empty.", "comparison", `revision.detail.comparisons[${index}].detail.${field}`, entityId));
      }
    });

    if (!isOneOf(comparisonValue.detail.relationship as string, parallelRelationships)) {
      collector.add(issue("enum.invalid", "Comparison relationship is invalid.", "comparison", `revision.detail.comparisons[${index}].detail.relationship`, entityId));
    }
    if (!isOneOf(comparisonValue.assessment as string, parallelAssessments)) {
      collector.add(issue("enum.invalid", "Comparison assessment is invalid.", "comparison", `revision.detail.comparisons[${index}].assessment`, entityId));
    }
    if (!isOneOf(comparisonValue.evidenceStatus as string, evidenceStatuses)) {
      collector.add(issue("enum.invalid", "Comparison evidenceStatus is invalid.", "comparison", `revision.detail.comparisons[${index}].evidenceStatus`, entityId));
    }
    if (
      comparisonValue.detail.leftGodRelationshipChange !== null &&
      !isNonEmpty(comparisonValue.detail.leftGodRelationshipChange)
    ) {
      collector.add(issue("comparison.leftGodRelationshipChange.empty", "Comparison left God relationship change must be non-empty or null.", "comparison", `revision.detail.comparisons[${index}].detail.leftGodRelationshipChange`, entityId));
    }
    if (
      comparisonValue.detail.rightGodRelationshipChange !== null &&
      !isNonEmpty(comparisonValue.detail.rightGodRelationshipChange)
    ) {
      collector.add(issue("comparison.rightGodRelationshipChange.empty", "Comparison right God relationship change must be non-empty or null.", "comparison", `revision.detail.comparisons[${index}].detail.rightGodRelationshipChange`, entityId));
    }

    const subject: ThemeChainResearchSubject = comparisonValue.subject;
    switch (subject.kind) {
      case "node":
        if (!isNonEmpty(subject.nodeId)) {
          collector.add(issue("comparison.subject.missing", "Comparison node subject must be non-empty.", "comparison", `revision.detail.comparisons[${index}].subject.nodeId`, entityId));
        } else if (!nodeIds.has(subject.nodeId)) {
          collector.add(issue("comparison.subject.missing", "Comparison node subject must exist.", "comparison", `revision.detail.comparisons[${index}].subject.nodeId`, entityId));
        }
        break;
      case "branch":
        if (!isNonEmpty(subject.branchId)) {
          collector.add(issue("comparison.subject.missing", "Comparison branch subject must be non-empty.", "comparison", `revision.detail.comparisons[${index}].subject.branchId`, entityId));
        } else if (!branchIds.has(subject.branchId)) {
          collector.add(issue("comparison.subject.missing", "Comparison branch subject must exist.", "comparison", `revision.detail.comparisons[${index}].subject.branchId`, entityId));
        }
        break;
      default:
        collector.add(issue("comparison.subject.kind.invalid", "Comparison subject kind is invalid.", "comparison", `revision.detail.comparisons[${index}].subject.kind`, entityId));
        break;
    }

    comparisonValue.left.references.forEach((reference, referenceIndex) => {
      const result = validateScriptureReference(reference);
      for (const nested of result.valid ? [] : result.issues) {
        collector.add({ ...nested, path: `revision.detail.comparisons[${index}].left.references[${referenceIndex}].${nested.path?.replace("scripture.", "") ?? ""}`, entityId });
      }
    });
    comparisonValue.right.references.forEach((reference, referenceIndex) => {
      const result = validateScriptureReference(reference);
      for (const nested of result.valid ? [] : result.issues) {
        collector.add({ ...nested, path: `revision.detail.comparisons[${index}].right.references[${referenceIndex}].${nested.path?.replace("scripture.", "") ?? ""}`, entityId });
      }
    });
  });
  return comparisons;
}

export function validatePublishedThemeChainDetail(
  detail: ThemeChainDetail,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  if (!isNonEmpty(detail.projectId)) collector.add(issue("detail.projectId.empty", "Detail projectId must be non-empty.", "detail", "detail.projectId"));
  if (!isNonEmpty(detail.title)) collector.add(issue("detail.title.empty", "Detail title must be non-empty.", "detail", "detail.title"));
  if (!isNonEmpty(detail.summary)) collector.add(issue("detail.summary.empty", "Detail summary must be non-empty.", "detail", "detail.summary"));

  const nodeIds = validateDetailNodes(detail, collector);
  const branchIds = validateDetailBranches(detail, nodeIds, collector);
  const comparisons = validateDetailComparisons(detail, nodeIds, branchIds, collector);

  detail.branches.forEach((branchValue, index) => {
    if (branchValue.comparisonId !== null && isNonEmpty(branchValue.comparisonId)) {
      const comparison = comparisons.get(branchValue.comparisonId);
      if (!comparison) {
        collector.add(issue("branch.comparison.missing", "Branch comparisonId must refer to an existing comparison.", "branch", `revision.detail.branches[${index}].comparisonId`, isNonEmpty(branchValue.id) ? branchValue.id : undefined));
      } else if (
        comparison.subject.kind !== "branch" ||
        comparison.subject.branchId !== branchValue.id
      ) {
        collector.add(issue("branch.comparison.subjectMismatch", "Branch comparisonId must refer to a comparison whose subject is that branch.", "branch", `revision.detail.branches[${index}].comparisonId`, isNonEmpty(branchValue.id) ? branchValue.id : undefined));
      }
    }
  });

  return collector.result();
}

export function validatePublishedThemeChainRevision(
  revision: PublishedThemeChainRevision,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();
  const revisionId = isNonEmpty(revision.id) ? revision.id : undefined;

  if (!isNonEmpty(revision.id)) {
    collector.add(issue("id.empty", "Revision ID must be non-empty.", "revision", "revision.id"));
  }
  if (!isPositiveInteger(revision.revisionNumber)) {
    collector.add(issue("revision.number.invalid", "Revision number must be positive.", "revision", "revision.revisionNumber", revisionId));
  }
  if (!isNonEmpty(revision.projectId)) {
    collector.add(issue("id.empty", "Project ID must be non-empty.", "revision", "revision.projectId", revisionId));
  }
  if (!isNonEmpty(revision.detail.projectId)) {
    collector.add(issue("detail.projectId.empty", "Detail projectId must be non-empty.", "detail", "revision.detail.projectId", revisionId));
  }
  if (
    isNonEmpty(revision.projectId) &&
    isNonEmpty(revision.detail.projectId) &&
    revision.detail.projectId !== revision.projectId
  ) {
    collector.add(issue("revision.projectMismatch", "Revision projectId and detail projectId must match.", "revision", "revision.detail.projectId", revisionId));
  }

  const detailResult = validatePublishedThemeChainDetail(revision.detail);
  for (const nested of detailResult.valid ? [] : detailResult.issues) {
    collector.add(nested);
  }

  if (!isOneOf(revision.coverage.completeness as string, completenessValues)) {
    collector.add(issue("enum.invalid", "Revision coverage completeness is invalid.", "coverage", "revision.coverage.completeness", revisionId));
  }
  const coverageResult = validateCoverageClaims(revision.coverage.claims);
  for (const nested of coverageResult.valid ? [] : coverageResult.issues) {
    collector.add({
      ...nested,
      path: nested.path?.startsWith("coverage.")
        ? `revision.${nested.path}`
        : `revision.coverage.${nested.path?.replace("coverageClaim.", "") ?? ""}`,
    });
  }
  revision.coverage.claims.forEach((claim, index) => {
    if (
      revision.coverage.completeness === "complete" &&
      claim.assessment === "unexamined"
    ) {
      collector.add(issue("coverage.complete.unexamined", "A complete published revision cannot contain unexamined coverage.", "coverage-claim", `revision.coverage.claims[${index}].assessment`, isNonEmpty(claim.id) ? claim.id : undefined));
    }
  });
  if (
    revision.review.decision === "accepted-as-partial" &&
    revision.coverage.completeness === "complete"
  ) {
    collector.add(issue("revision.acceptedPartial.requiresPartialCoverage", "Accepted-as-partial revisions require partial coverage.", "revision", "revision.coverage.completeness", revisionId));
  }
  if (
    revision.review.decision === "accepted-as-partial" &&
    !isNonEmpty(revision.coverage.coverageNote)
  ) {
    collector.add(issue("revision.acceptedPartial.noteRequired", "Accepted-as-partial revisions require a non-empty coverage note.", "revision", "revision.coverage.coverageNote", revisionId));
  }

  if (!isOneOf(revision.review.decision as string, publicationDecisions)) {
    collector.add(issue("enum.invalid", "Revision review decision is invalid.", "review", "revision.review.decision", revisionId));
  }
  if (typeof revision.review.structuralReviewPassed !== "boolean") {
    collector.add(issue("review.structuralReviewPassed.invalid", "Structural review passed must be a boolean.", "review", "revision.review.structuralReviewPassed", revisionId));
  }
  if (typeof revision.review.editorialReviewPassed !== "boolean") {
    collector.add(issue("review.editorialReviewPassed.invalid", "Editorial review passed must be a boolean.", "review", "revision.review.editorialReviewPassed", revisionId));
  }
  if (
    revision.review.decision === "accepted" ||
    revision.review.decision === "accepted-as-partial"
  ) {
    if (
      typeof revision.review.structuralReviewPassed === "boolean" &&
      !revision.review.structuralReviewPassed
    ) {
      collector.add(issue("review.accepted.requiresStructural", "Accepted revisions require structural review.", "review", "revision.review.structuralReviewPassed", revisionId));
    }
    if (
      typeof revision.review.editorialReviewPassed === "boolean" &&
      !revision.review.editorialReviewPassed
    ) {
      collector.add(issue("review.accepted.requiresEditorial", "Accepted revisions require editorial review.", "review", "revision.review.editorialReviewPassed", revisionId));
    }
  }

  const nodeIds = new Set(revision.detail.nodes.map((nodeValue) => nodeValue.id));
  const branchIds = new Set(revision.detail.branches.map((branchValue) => branchValue.id));
  const comparisonIds = new Set(revision.detail.comparisons.map((comparisonValue) => comparisonValue.id));
  const contributionIds = new Set<string>();
  revision.attribution.forEach((credit, creditIndex) => {
    if (!isNonEmpty(credit.contributionId)) {
      collector.add(issue("attribution.contributionId.empty", "Contribution credit contributionId must be non-empty.", "attribution", `revision.attribution[${creditIndex}].contributionId`));
    } else if (contributionIds.has(credit.contributionId)) {
      collector.add(issue("attribution.contributionId.duplicate", "Contribution credit IDs must be unique.", "attribution", `revision.attribution[${creditIndex}].contributionId`, credit.contributionId));
    } else {
      contributionIds.add(credit.contributionId);
    }
    if (!isNonEmpty(credit.authorId)) {
      collector.add(issue("attribution.authorId.empty", "Contribution credit authorId must be non-empty.", "attribution", `revision.attribution[${creditIndex}].authorId`));
    }
    if (!isNonEmpty(credit.displayName)) {
      collector.add(issue("attribution.displayName.empty", "Contribution credit displayName must be non-empty.", "attribution", `revision.attribution[${creditIndex}].displayName`));
    }
    const creditedNodes = new Set<string>();
    credit.creditedNodeIds.forEach((nodeId, index) => {
      if (creditedNodes.has(nodeId)) {
        collector.add(issue("attribution.node.duplicate", "Contribution credit node IDs must be unique.", "attribution", `revision.attribution[${creditIndex}].creditedNodeIds[${index}]`, nodeId));
      } else {
        creditedNodes.add(nodeId);
      }
      if (!nodeIds.has(nodeId)) {
        collector.add(issue("attribution.node.missing", "Contribution credit references an unknown node.", "attribution", `revision.attribution[${creditIndex}].creditedNodeIds[${index}]`, nodeId));
      }
    });

    const creditedBranches = new Set<string>();
    credit.creditedBranchIds.forEach((branchId, index) => {
      if (creditedBranches.has(branchId)) {
        collector.add(issue("attribution.branch.duplicate", "Contribution credit branch IDs must be unique.", "attribution", `revision.attribution[${creditIndex}].creditedBranchIds[${index}]`, branchId));
      } else {
        creditedBranches.add(branchId);
      }
      if (!branchIds.has(branchId)) {
        collector.add(issue("attribution.branch.missing", "Contribution credit references an unknown branch.", "attribution", `revision.attribution[${creditIndex}].creditedBranchIds[${index}]`, branchId));
      }
    });

    const creditedComparisons = new Set<string>();
    credit.creditedComparisonIds.forEach((comparisonId, index) => {
      if (creditedComparisons.has(comparisonId)) {
        collector.add(issue("attribution.comparison.duplicate", "Contribution credit comparison IDs must be unique.", "attribution", `revision.attribution[${creditIndex}].creditedComparisonIds[${index}]`, comparisonId));
      } else {
        creditedComparisons.add(comparisonId);
      }
      if (!comparisonIds.has(comparisonId)) {
        collector.add(issue("attribution.comparison.missing", "Contribution credit references an unknown comparison.", "attribution", `revision.attribution[${creditIndex}].creditedComparisonIds[${index}]`, comparisonId));
      }
    });
  });

  if (!isNonEmpty(revision.contentHash)) {
    collector.add(issue("revision.contentHash.empty", "Revision contentHash must be non-empty.", "revision", "revision.contentHash", revisionId));
  }

  return collector.result();
}

export function validateThemeChainPublishedBundle(
  bundle: ThemeChainPublishedBundle,
): ThemeChainValidationResult {
  const collector = new ValidationIssueCollector();

  const formulaResult = validateThemeFormula(bundle.formula);
  for (const nested of formulaResult.valid ? [] : formulaResult.issues) {
    const relative = nested.path?.startsWith("formula.")
      ? nested.path.replace("formula.", "")
      : nested.path ?? "";
    collector.add({
      ...nested,
      path: `bundle.formula.${relative}`,
    });
  }
  const projectResult = validateThemeChainProject(bundle.project);
  for (const nested of projectResult.valid ? [] : projectResult.issues) {
    const relative = nested.path?.startsWith("project.")
      ? nested.path
      : `project.${nested.path ?? ""}`;
    collector.add({ ...nested, path: `bundle.${relative}` });
  }
  const revisionResult = validatePublishedThemeChainRevision(bundle.revision);
  for (const nested of revisionResult.valid ? [] : revisionResult.issues) {
    collector.add({
      ...nested,
      path: nested.path?.startsWith("revision.")
        ? `bundle.${nested.path}`
        : `bundle.revision.${nested.path ?? ""}`,
    });
  }

  if (bundle.project.formulaId !== bundle.formula.id) {
    collector.add(issue("bundle.formulaProjectMismatch", "Project formulaId must match the bundle formula.", "bundle", "bundle.project.formulaId"));
  }
  if (!bundle.formula.projectIds.includes(bundle.project.id)) {
    collector.add(issue("bundle.formulaProjectMissing", "Formula projectIds must include the bundle project.", "bundle", "bundle.formula.projectIds"));
  }
  if (
    bundle.project.currentRevisionId !== null &&
    bundle.project.currentRevisionId !== bundle.revision.id
  ) {
    collector.add(issue("bundle.currentRevisionMismatch", "Project currentRevisionId must match the bundle revision.", "bundle", "bundle.project.currentRevisionId"));
  }
  if (bundle.revision.projectId !== bundle.project.id) {
    collector.add(issue("bundle.revisionProjectMismatch", "Revision projectId must match the bundle project.", "bundle", "bundle.revision.projectId"));
  }
  if (bundle.revision.detail.projectId !== bundle.project.id) {
    collector.add(issue("bundle.detailProjectMismatch", "Revision detail projectId must match the bundle project.", "bundle", "bundle.revision.detail.projectId"));
  }

  if (bundle.project.publicationStatus === "published-complete") {
    if (bundle.project.coverage.completeness !== "complete") {
      collector.add(issue("bundle.publicationCoverageMismatch", "Published-complete project coverage must be complete.", "bundle", "bundle.project.coverage.completeness"));
    }
    if (bundle.revision.coverage.completeness !== "complete") {
      collector.add(issue("bundle.publicationCoverageMismatch", "Published-complete revision coverage must be complete.", "bundle", "bundle.revision.coverage.completeness"));
    }
    if (bundle.revision.review.decision !== "accepted") {
      collector.add(issue("bundle.reviewCoverageMismatch", "Published-complete revision requires accepted review.", "bundle", "bundle.revision.review.decision"));
    }
  }
  if (bundle.project.publicationStatus === "published-partial") {
    if (bundle.project.coverage.completeness === "complete") {
      collector.add(issue("bundle.publicationCoverageMismatch", "Published-partial project coverage cannot be complete.", "bundle", "bundle.project.coverage.completeness"));
    }
    if (!isNonEmpty(bundle.project.coverage.coverageNote)) {
      collector.add(issue("bundle.reviewCoverageMismatch", "Published-partial project requires a coverage note.", "bundle", "bundle.project.coverage.coverageNote"));
    }
    if (bundle.revision.review.decision !== "accepted-as-partial") {
      collector.add(issue("bundle.reviewCoverageMismatch", "Published-partial revision requires accepted-as-partial review.", "bundle", "bundle.revision.review.decision"));
    }
  }
  if (
    bundle.revision.review.decision === "accepted-as-partial" &&
    bundle.revision.coverage.completeness === "complete"
  ) {
    collector.add(issue("bundle.reviewCoverageMismatch", "Accepted-as-partial revision coverage cannot be complete.", "bundle", "bundle.revision.coverage.completeness"));
  }

  return collector.result();
}
