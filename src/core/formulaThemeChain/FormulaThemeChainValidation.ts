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
  ThemeChainScope,
  ThemeFormula,
  ThemeChainBranchStatus,
} from "./FormulaThemeChainTypes.js";

export type ThemeChainValidationResult =
  | { readonly valid: true }
  | {
      readonly valid: false;
      readonly reason: string;
      readonly entityId?: string;
    };

function invalid(reason: string, entityId?: string): ThemeChainValidationResult {
  return entityId === undefined
    ? { valid: false, reason }
    : { valid: false, reason, entityId };
}

function isNonEmpty(value: string): boolean {
  return value.trim().length > 0;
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
  if (!isNonEmpty(reference.workCode)) {
    return invalid("ScriptureReference workCode must be non-empty.", reference.workCode);
  }
  if (!isPositiveInteger(reference.bookNumber)) {
    return invalid("ScriptureReference bookNumber must be positive.");
  }
  if (!isPositiveInteger(reference.chapterNumber)) {
    return invalid("ScriptureReference chapterNumber must be positive.");
  }
  if (!isPositiveInteger(reference.absoluteChapterNumber)) {
    return invalid("ScriptureReference absoluteChapterNumber must be positive.");
  }
  if (!isPositiveInteger(reference.verseStart)) {
    return invalid("ScriptureReference verseStart must be positive.");
  }
  if (!isPositiveInteger(reference.verseEnd) || reference.verseEnd < reference.verseStart) {
    return invalid("ScriptureReference verseEnd must be at least verseStart.");
  }

  const absolute = bookChapterToAbsoluteChapter(
    reference.bookNumber,
    reference.chapterNumber,
  );
  if (!absolute.valid || absolute.value !== reference.absoluteChapterNumber) {
    return invalid("ScriptureReference canonical chapter coordinates do not agree.");
  }

  const located = absoluteChapterToBookChapter(reference.absoluteChapterNumber);
  if (
    !located.valid ||
    located.value.bookNumber !== reference.bookNumber ||
    located.value.chapterNumber !== reference.chapterNumber
  ) {
    return invalid("ScriptureReference is outside the canonical 66-book structure.");
  }

  return { valid: true };
}

export function validateThemeChainScope(
  scope: ThemeChainScope,
): ThemeChainValidationResult {
  if (!isNonEmpty(scope.workCode)) {
    return invalid("ThemeChainScope workCode must be non-empty.");
  }
  if (!isPositiveInteger(scope.bookNumber)) {
    return invalid("ThemeChainScope bookNumber must be positive.");
  }
  if (!isPositiveInteger(scope.chapterStart) || !isPositiveInteger(scope.chapterEnd)) {
    return invalid("ThemeChainScope chapter bounds must be positive integers.");
  }
  if (scope.chapterEnd < scope.chapterStart) {
    return invalid("ThemeChainScope chapterEnd must be at least chapterStart.");
  }

  for (const chapterNumber of [scope.chapterStart, scope.chapterEnd]) {
    const absolute = bookChapterToAbsoluteChapter(scope.bookNumber, chapterNumber);
    if (!absolute.valid) {
      return invalid("ThemeChainScope chapter is outside the canonical book.");
    }
  }

  return { valid: true };
}

export function validateFormulaBookScope(
  scope: FormulaBookScope,
): ThemeChainValidationResult {
  if (!isNonEmpty(scope.workCode)) {
    return invalid("FormulaBookScope workCode must be non-empty.");
  }
  if (scope.bookNumbers.length === 0) {
    return invalid("FormulaBookScope bookNumbers must not be empty.");
  }

  const seen = new Set<number>();
  for (const bookNumber of scope.bookNumbers) {
    if (!isPositiveInteger(bookNumber) || bookNumber > 66) {
      return invalid("FormulaBookScope contains an invalid bookNumber.");
    }
    if (seen.has(bookNumber)) {
      return invalid("FormulaBookScope contains duplicate bookNumbers.");
    }
    seen.add(bookNumber);
  }

  return { valid: true };
}

export function validateThemeFormula(formula: ThemeFormula): ThemeChainValidationResult {
  if (!isNonEmpty(formula.id)) {
    return invalid("Formula ID must be non-empty.", formula.id);
  }
  if (!isNonEmpty(formula.expression)) {
    return invalid("Formula expression must be non-empty.", formula.id);
  }
  if (!isNonEmpty(formula.title)) {
    return invalid("Formula title must be non-empty.", formula.id);
  }
  if (!isNonEmpty(formula.summary)) {
    return invalid("Formula summary must be non-empty.", formula.id);
  }
  if (!isOneOf(formula.status, formulaStatuses)) {
    return invalid("Formula status is invalid.", formula.id);
  }

  for (const scope of [...formula.sourceScopes, ...formula.targetScopes]) {
    const result = validateFormulaBookScope(scope);
    if (!result.valid) {
      return invalid(result.reason, formula.id);
    }
  }

  const projectIds = new Set<string>();
  for (const projectId of formula.projectIds) {
    if (!isNonEmpty(projectId)) {
      return invalid("Formula project ID must be non-empty.", formula.id);
    }
    if (projectIds.has(projectId)) {
      return invalid("Formula projectIds must be unique.", projectId);
    }
    projectIds.add(projectId);
  }

  return { valid: true };
}

export function validateThemeChainProject(
  project: ThemeChainProject,
): ThemeChainValidationResult {
  if (!isNonEmpty(project.id)) {
    return invalid("Project ID must be non-empty.", project.id);
  }
  if (!isNonEmpty(project.formulaId)) {
    return invalid("Project formulaId must be non-empty.", project.id);
  }
  if (!isNonEmpty(project.title)) {
    return invalid("Project title must be non-empty.", project.id);
  }
  if (!isNonEmpty(project.summary)) {
    return invalid("Project summary must be non-empty.", project.id);
  }
  if (!isOneOf(project.publicationStatus, publicationStatuses)) {
    return invalid("Project publicationStatus is invalid.", project.id);
  }
  if (!isOneOf(project.coverage.completeness, completenessValues)) {
    return invalid("Project completeness is invalid.", project.id);
  }
  if (project.currentRevisionId !== null && !isNonEmpty(project.currentRevisionId)) {
    return invalid("Project currentRevisionId must be non-empty or null.", project.id);
  }

  for (const scope of project.declaredScopes) {
    const result = validateThemeChainScope(scope);
    if (!result.valid) {
      return invalid(result.reason, project.id);
    }
  }

  const projectCoverageResult = validateCoverageClaims(project.coverage.claims);
  if (!projectCoverageResult.valid) {
    return invalid(projectCoverageResult.reason, project.id);
  }

  if (project.coverage.completeness === "complete") {
    for (const scope of project.declaredScopes) {
      const coveredRanges = project.coverage.claims
        .filter((claim) =>
          claim.assessment !== "unexamined" &&
          claim.scope.workCode === scope.workCode &&
          claim.scope.bookNumber === scope.bookNumber,
        )
        .map((claim) => claim.scope)
        .sort((left, right) => left.chapterStart - right.chapterStart);

      let coveredThrough = scope.chapterStart - 1;
      for (const claimScope of coveredRanges) {
        if (claimScope.chapterStart > coveredThrough + 1) {
          break;
        }
        if (claimScope.chapterEnd > coveredThrough) {
          coveredThrough = claimScope.chapterEnd;
        }
      }
      if (coveredThrough < scope.chapterEnd) {
        return invalid("A complete project cannot contain unexamined declared scope.", project.id);
      }
    }
  }

  return { valid: true };
}

export function validateCoverageClaim(
  claim: ThemeChainCoverageClaim,
): ThemeChainValidationResult {
  if (!isNonEmpty(claim.id)) {
    return invalid("Coverage claim ID must be non-empty.");
  }
  if (!isOneOf(claim.assessment, scopeAssessments)) {
    return invalid("Coverage claim assessment is invalid.", claim.id);
  }
  return validateThemeChainScope(claim.scope);
}

export function validateCoverageClaims(
  claims: readonly ThemeChainCoverageClaim[],
): ThemeChainValidationResult {
  const seen = new Set<string>();
  for (const claim of claims) {
    if (seen.has(claim.id)) {
      return invalid("Coverage claim IDs must be unique.", claim.id);
    }
    seen.add(claim.id);
    const result = validateCoverageClaim(claim);
    if (!result.valid) {
      return invalid(result.reason, claim.id);
    }
  }
  return { valid: true };
}

function themeChainScopesOverlap(left: ThemeChainScope, right: ThemeChainScope): boolean {
  return (
    left.workCode === right.workCode &&
    left.bookNumber === right.bookNumber &&
    left.chapterStart <= right.chapterEnd &&
    right.chapterStart <= left.chapterEnd
  );
}

export function validatePublishedThemeChainDetail(
  detail: ThemeChainDetail,
): ThemeChainValidationResult {
  if (!isNonEmpty(detail.projectId)) {
    return invalid("Detail projectId must be non-empty.");
  }
  if (!isNonEmpty(detail.title) || !isNonEmpty(detail.summary)) {
    return invalid("Detail title and summary must be non-empty.");
  }

  const nodeIds = new Set<string>();
  let previousOrder: number | null = null;
  for (const node of detail.nodes) {
    if (!isNonEmpty(node.id)) {
      return invalid("Node ID must be non-empty.", node.id);
    }
    if (nodeIds.has(node.id)) {
      return invalid("Node IDs must be unique.", node.id);
    }
    nodeIds.add(node.id);

    if (!isPositiveInteger(node.order)) {
      return invalid("Node order must be a positive integer.", node.id);
    }
    if (!isNonEmpty(node.title)) {
      return invalid("Node title must be non-empty.", node.id);
    }
    if (!isNonEmpty(node.explanation)) {
      return invalid("Node explanation must be non-empty.", node.id);
    }
    if (!isOneOf(node.evidenceStatus, evidenceStatuses)) {
      return invalid("Node evidenceStatus is invalid.", node.id);
    }
    if (node.relationToPrevious !== null &&
      !isOneOf(node.relationToPrevious, relations)) {
      return invalid("Node relationToPrevious is invalid.", node.id);
    }
    if (previousOrder !== null && node.order <= previousOrder) {
      return invalid("Node order must be strictly increasing.", node.id);
    }
    previousOrder = node.order;

    for (const reference of node.references) {
      const result = validateScriptureReference(reference);
      if (!result.valid) {
        return invalid(result.reason, node.id);
      }
    }
  }

  const branchIds = new Set<string>();
  for (const branch of detail.branches) {
    if (!isNonEmpty(branch.id)) {
      return invalid("Branch ID must be non-empty.", branch.id);
    }
    if (branchIds.has(branch.id)) {
      return invalid("Branch IDs must be unique.", branch.id);
    }
    branchIds.add(branch.id);
    if (!isNonEmpty(branch.title) || !isNonEmpty(branch.observation)) {
      return invalid("Branch title and observation must be non-empty.", branch.id);
    }
    if (!isOneOf(branch.status, branchStatuses)) {
      return invalid("Branch status is invalid.", branch.id);
    }
    if (!isOneOf(branch.kind, branchKinds)) {
      return invalid("Branch kind is invalid.", branch.id);
    }
    if (!isOneOf(branch.evidenceStatus, evidenceStatuses)) {
      return invalid("Branch evidenceStatus is invalid.", branch.id);
    }
    if (branch.attachmentNote !== null && !isNonEmpty(branch.attachmentNote)) {
      return invalid("Branch attachmentNote must be non-empty or null.", branch.id);
    }

    if (!nodeIds.has(branch.parentNodeId)) {
      return invalid("Branch parentNodeId must refer to an existing node.", branch.id);
    }
    if (branch.targetNodeId !== null && !nodeIds.has(branch.targetNodeId)) {
      return invalid("Branch targetNodeId must refer to an existing node.", branch.id);
    }

    for (const reference of branch.references) {
      const result = validateScriptureReference(reference);
      if (!result.valid) {
        return invalid(result.reason, branch.id);
      }
    }

    if (
      branch.kind === "counterevidence" &&
      branch.status === "detached" &&
      (branch.attachmentNote === null || !isNonEmpty(branch.attachmentNote))
    ) {
      return invalid(
        "Detached counterevidence branches must retain a non-empty attachment note.",
        branch.id,
      );
    }
  }

  const comparisonIds = new Set<string>();
  for (const comparison of detail.comparisons) {
    if (!isNonEmpty(comparison.id)) {
      return invalid("Comparison ID must be non-empty.", comparison.id);
    }
    if (comparisonIds.has(comparison.id)) {
      return invalid("Comparison IDs must be unique.", comparison.id);
    }
    comparisonIds.add(comparison.id);
    if (!isNonEmpty(comparison.left.label) || !isNonEmpty(comparison.right.label)) {
      return invalid("Comparison passage labels must be non-empty.", comparison.id);
    }
    if (!isOneOf(comparison.assessment, parallelAssessments)) {
      return invalid("Comparison assessment is invalid.", comparison.id);
    }
    if (!isOneOf(comparison.evidenceStatus, evidenceStatuses)) {
      return invalid("Comparison evidenceStatus is invalid.", comparison.id);
    }
    if (!isOneOf(comparison.detail.relationship, parallelRelationships)) {
      return invalid("Comparison relationship is invalid.", comparison.id);
    }
    for (const detailValue of [
      comparison.detail.sharedQuestion,
      comparison.detail.leftSubject,
      comparison.detail.rightSubject,
      comparison.detail.leftAction,
      comparison.detail.rightAction,
      comparison.detail.leftObject,
      comparison.detail.rightObject,
      comparison.detail.leftStateChange,
      comparison.detail.rightStateChange,
      comparison.detail.conclusion,
    ]) {
      if (!isNonEmpty(detailValue)) {
        return invalid("Comparison detail fields must be non-empty.", comparison.id);
      }
    }

    if (comparison.subject.kind === "node") {
      if (!nodeIds.has(comparison.subject.nodeId)) {
        return invalid("Comparison node subject must exist.", comparison.id);
      }
    } else if (!branchIds.has(comparison.subject.branchId)) {
      return invalid("Comparison branch subject must exist.", comparison.id);
    }

    if (comparison.left.references.length === 0 || comparison.right.references.length === 0) {
      return invalid("Comparison must contain left and right references.", comparison.id);
    }

    for (const passage of [comparison.left, comparison.right]) {
      for (const reference of passage.references) {
        const result = validateScriptureReference(reference);
        if (!result.valid) {
          return invalid(result.reason, comparison.id);
        }
      }
    }
  }

  for (const branch of detail.branches) {
    if (
      branch.comparisonId !== null &&
      !comparisonIds.has(branch.comparisonId)
    ) {
      return invalid(
        "Branch comparisonId must refer to an existing comparison.",
        branch.id,
      );
    }
    if (branch.comparisonId !== null) {
      const comparison = detail.comparisons.find(
        (candidate) => candidate.id === branch.comparisonId,
      );
      if (
        comparison?.subject.kind !== "branch" ||
        comparison.subject.branchId !== branch.id
      ) {
        return invalid(
          "Branch comparisonId must refer to a comparison whose subject is that branch.",
          branch.id,
        );
      }
    }
  }

  return { valid: true };
}

export function validatePublishedThemeChainRevision(
  revision: PublishedThemeChainRevision,
): ThemeChainValidationResult {
  if (!isNonEmpty(revision.id)) {
    return invalid("Revision ID must be non-empty.", revision.id);
  }
  if (!isPositiveInteger(revision.revisionNumber)) {
    return invalid("Revision number must be positive.", revision.id);
  }
  if (!isNonEmpty(revision.projectId)) {
    return invalid("Project ID must be non-empty.", revision.projectId);
  }
  if (!isNonEmpty(revision.detail.projectId)) {
    return invalid("Detail projectId must be non-empty.", revision.detail.projectId);
  }
  if (revision.detail.projectId !== revision.projectId) {
    return invalid("Revision projectId and detail projectId must match.", revision.projectId);
  }

  const detailResult = validatePublishedThemeChainDetail(revision.detail);
  if (!detailResult.valid) {
    return detailResult;
  }

  const coverageIds = new Set<string>();
  for (const claim of revision.coverage.claims) {
    if (!isNonEmpty(claim.id)) {
      return invalid("Coverage claim ID must be non-empty.");
    }
    if (coverageIds.has(claim.id)) {
      return invalid("Coverage claim IDs must be unique.", claim.id);
    }
    coverageIds.add(claim.id);
    const result = validateCoverageClaim(claim);
    if (!result.valid) {
      return invalid(result.reason, claim.id);
    }
  }

  if (
    revision.coverage.completeness === "complete" &&
    revision.coverage.claims.some((claim) => claim.assessment === "unexamined")
  ) {
    return invalid("A complete published revision cannot contain unexamined coverage.");
  }

  if (
    revision.review.decision === "accepted-as-partial" &&
    !isNonEmpty(revision.coverage.coverageNote)
  ) {
    return invalid("Accepted-as-partial revisions require a non-empty coverage note.");
  }
  if (!isOneOf(revision.review.decision, publicationDecisions)) {
    return invalid("Revision review decision is invalid.", revision.id);
  }
  if (
    revision.review.decision === "accepted" ||
    revision.review.decision === "accepted-as-partial"
  ) {
    if (
      !revision.review.structuralReviewPassed ||
      !revision.review.editorialReviewPassed
    ) {
      return invalid("Accepted revisions require structural and editorial review.", revision.id);
    }
  }

  const nodeIds = new Set(revision.detail.nodes.map((node) => node.id));
  const branchIds = new Set(revision.detail.branches.map((branch) => branch.id));
  const comparisonIds = new Set(revision.detail.comparisons.map((comparison) => comparison.id));
  const contributionIds = new Set<string>();
  for (const credit of revision.attribution) {
    if (!isNonEmpty(credit.contributionId)) {
      return invalid("Contribution credit contributionId must be non-empty.");
    }
    if (contributionIds.has(credit.contributionId)) {
      return invalid("Contribution credit IDs must be unique.", credit.contributionId);
    }
    contributionIds.add(credit.contributionId);
    if (!isNonEmpty(credit.authorId)) {
      return invalid("Contribution credit authorId must be non-empty.");
    }
    if (!isNonEmpty(credit.displayName)) {
      return invalid("Contribution credit displayName must be non-empty.");
    }
    const creditedNodeSet = new Set<string>();
    for (const nodeId of credit.creditedNodeIds) {
      if (!nodeIds.has(nodeId)) {
        return invalid("Contribution credit references an unknown node.", nodeId);
      }
      if (creditedNodeSet.has(nodeId)) {
        return invalid("Contribution credit node IDs must be unique.", nodeId);
      }
      creditedNodeSet.add(nodeId);
    }
    const creditedBranchSet = new Set<string>();
    for (const branchId of credit.creditedBranchIds) {
      if (!branchIds.has(branchId)) {
        return invalid("Contribution credit references an unknown branch.", branchId);
      }
      if (creditedBranchSet.has(branchId)) {
        return invalid("Contribution credit branch IDs must be unique.", branchId);
      }
      creditedBranchSet.add(branchId);
    }
    const creditedComparisonSet = new Set<string>();
    for (const comparisonId of credit.creditedComparisonIds) {
      if (!comparisonIds.has(comparisonId)) {
        return invalid(
          "Contribution credit references an unknown comparison.",
          comparisonId,
        );
      }
      if (creditedComparisonSet.has(comparisonId)) {
        return invalid("Contribution credit comparison IDs must be unique.", comparisonId);
      }
      creditedComparisonSet.add(comparisonId);
    }
  }

  if (!isNonEmpty(revision.contentHash)) {
    return invalid("Revision contentHash must be non-empty.", revision.id);
  }

  return { valid: true };
}
