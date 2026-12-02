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

  for (const scope of project.declaredScopes) {
    const result = validateThemeChainScope(scope);
    if (!result.valid) {
      return invalid(result.reason, project.id);
    }
  }

  for (const claim of project.coverage.claims) {
    const result = validateCoverageClaim(claim);
    if (!result.valid) {
      return invalid(result.reason, claim.id);
    }
  }

  if (
    project.coverage.completeness === "complete" &&
    project.declaredScopes.some((scope) =>
      project.coverage.claims.some(
        (claim) =>
          claim.assessment === "unexamined" &&
          themeChainScopesOverlap(claim.scope, scope),
      ),
    )
  ) {
    return invalid("A complete project cannot contain unexamined declared scope.", project.id);
  }

  return { valid: true };
}

export function validateCoverageClaim(
  claim: ThemeChainCoverageClaim,
): ThemeChainValidationResult {
  if (!isNonEmpty(claim.id)) {
    return invalid("Coverage claim ID must be non-empty.");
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

  const nodeIds = new Set(revision.detail.nodes.map((node) => node.id));
  const branchIds = new Set(revision.detail.branches.map((branch) => branch.id));
  const comparisonIds = new Set(revision.detail.comparisons.map((comparison) => comparison.id));
  for (const credit of revision.attribution) {
    if (!isNonEmpty(credit.contributionId)) {
      return invalid("Contribution credit contributionId must be non-empty.");
    }
    if (!isNonEmpty(credit.authorId)) {
      return invalid("Contribution credit authorId must be non-empty.");
    }
    if (!isNonEmpty(credit.displayName)) {
      return invalid("Contribution credit displayName must be non-empty.");
    }
    for (const nodeId of credit.creditedNodeIds) {
      if (!nodeIds.has(nodeId)) {
        return invalid("Contribution credit references an unknown node.", nodeId);
      }
    }
    for (const branchId of credit.creditedBranchIds) {
      if (!branchIds.has(branchId)) {
        return invalid("Contribution credit references an unknown branch.", branchId);
      }
    }
    for (const comparisonId of credit.creditedComparisonIds) {
      if (!comparisonIds.has(comparisonId)) {
        return invalid(
          "Contribution credit references an unknown comparison.",
          comparisonId,
        );
      }
    }
  }

  if (!isNonEmpty(revision.contentHash)) {
    return invalid("Revision contentHash must be non-empty.", revision.id);
  }

  return { valid: true };
}
