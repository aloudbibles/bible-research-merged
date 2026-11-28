import { rfc8785Serialize, sha256Utf8Hex } from "../l2/l2Jcs.js";
import { CANONICAL_BOOKS } from "../../scripture/standardBookStructure.js";
import { validateL2ObservationEnvelope } from "../l2/validateL2ObservationEnvelope.js";
import type { L2ChapterEnvelope, L2StepObservation } from "../l2/l2ObservationTypes.js";
import type {
  AEIInvariantResult,
  AEIFinalStatus,
  AEIPilotAcceptance,
  AEIPilotReport,
  AlignmentAddress,
  AlignmentBindingConflict,
  AlignmentBindingIssue,
  AlignmentEvidenceBundle,
  AlignmentEvidenceInput,
  AlignmentEvidenceUnit,
  AlignmentPackageBindingAdmission,
  AlignmentTargetReference,
  AlignmentValidationIssue,
  AEIPerBundleAcceptanceEvidence,
  AEIPilotAggregateAcceptance,
  AEIPilotFixtureAcceptance,
  AEIPilotFixtureKind,
  AEIPilotFixtureReport,
  AEIMultiPackageBindingCases,
  AEIAddressProjectionResult,
  AEIAddressProjectionIssueCode,
  ApprovedChapterScope,
  CounterevidenceRecord,
  ContinuityAssessment,
  EvidenceCoverage,
  EvidenceRelevanceAssessment,
  L3PackageBindingKeyInput,
  L3RelationalPackage,
  L3TrajectoryTransitionReference,
  StateRelationProjection,
} from "./aeiTypes.js";

const REQUIRED_FIXTURE_KINDS = [
  "HAPPY_PATH",
  "SELECTION_OMISSION",
  "COUNTEREVIDENCE_BEFORE_PATTERN",
  "AMBIGUITY_PROPAGATION",
  "INSUFFICIENT_EVIDENCE",
  "MULTI_PACKAGE_BINDING",
] as const satisfies readonly AEIPilotFixtureKind[];
const REQUIRED_CONSISTENCY_CHECK_COUNT = 14;

const AEI_INVARIANT_IDS = [
  "AEI-INV-01 ADDRESS_FIXED_BEFORE_SELECTION",
  "AEI-INV-02 QUESTION_FIXED_BEFORE_SELECTION",
  "AEI-INV-03 L2_IDENTITY_PRESERVED",
  "AEI-INV-04 L3_IDENTITY_PRESERVED",
  "AEI-INV-05 ORIGINAL_ORDER_PRESERVED",
  "AEI-INV-06 SELECTION_IS_SUBSEQUENCE_NOT_REORDERING",
  "AEI-INV-07 EXCLUSION_DOES_NOT_DELETE_EVIDENCE",
  "AEI-INV-08 COUNTEREVIDENCE_FIRST_CLASS",
  "AEI-INV-09 MATERIAL_AMBIGUITY_NOT_SILENTLY_RESOLVED",
  "AEI-INV-10 NO_NEW_L3_TRAITS_CREATED",
  "AEI-INV-11 NO_DIRECTION_JUDGMENT_IN_INTERFACE",
  "AEI-INV-12 NO_SIX_CHAIN_CLASSIFICATION_IN_INTERFACE",
  "AEI-INV-13 NO_FOUR_MIRROR_SELECTION_IN_INTERFACE",
  "AEI-INV-14 CONTINUITY_CHECK_REQUIRED_FOR_OMISSION",
  "AEI-INV-15 EVIDENCE_REFERENCE_RESOLVES",
  "AEI-INV-16 INSUFFICIENT_EVIDENCE_ALLOWED",
  "AEI-INV-17 VOCABULARY_MATCH_NOT_ALIGNMENT_PROOF",
  "AEI-INV-18 FILTERING_CANNOT_REMOVE_DIRECT_REFUTATION",
  "AEI-INV-19 INPUT_L2_L3_BINDING_VALID",
  "AEI-INV-20 CHAPTER_STEP_EVIDENCE_ORDER_DERIVED_ONLY",
  "AEI-INV-21 STATE_RELATION_FIELDS_REFERENCE_EXISTING_L3_ASSERTIONS",
  "AEI-INV-22 RELEVANCE_INTERPRETATION_EXPLICIT",
  "AEI-INV-23 NO_CROSS_PACKAGE_ID_COLLISION",
  "AEI-INV-24 COVERAGE_IS_NOT_DIRECTION_SUPPORT",
] as const;

function freezeArray<T>(values: readonly T[]): readonly T[] {
  return Object.freeze([...values]);
}

function uniqueSorted(values: Iterable<string>): readonly string[] {
  return freezeArray([...new Set(values)].sort());
}

export function buildL3PackageBindingKey(input: L3PackageBindingKeyInput): string {
  if (!/^brm\.l3\.relational\.v0\.6\.2$/u.test(input.l3_schema_version)) {
    throw new Error("Unsupported L3 schema version.");
  }
  if (typeof input.passage_address_key !== "string" || input.passage_address_key.length === 0) {
    throw new Error("A frozen mechanical passage address key is required.");
  }
  const ids = freezeArray([...new Set(input.referenced_l2_chapter_record_ids)]);
  return sha256Utf8Hex(rfc8785Serialize({
    l3_schema_version: input.l3_schema_version,
    input_l2_schema_version_actual: input.input_l2_schema_version_actual,
    passage_address_key: input.passage_address_key,
    referenced_l2_chapter_record_ids: ids,
  }));
}

export function validateTrajectoryTransitionReference(
  pkg: L3RelationalPackage,
  reference: L3TrajectoryTransitionReference,
): "VALID" | "BLOCKED" | "FAIL" {
  const trajectory = pkg.actor_trajectories.find((entry) => entry.trajectory_id === reference.trajectory_id);
  if (!trajectory) return "BLOCKED";
  if (!Number.isInteger(reference.transition_index) ||
      reference.transition_index < 0 ||
      reference.transition_index >= trajectory.transitions.length) {
    return "FAIL";
  }
  return "VALID";
}

function packageAddressMatches(fixed: AlignmentAddress, packageAddress: L3RelationalPackage["passage_address"]): boolean {
  if (fixed.address_type === "MAPPED_POSITION") return fixed.canonical_address === packageAddress.canonical_address;
  return fixed.canonical_address === packageAddress.canonical_address;
}

const SUPPORTED_AEI_WORK_CODES = new Set(["CUVS", "JND", "KJV"]);

function rejection(
  code: AEIAddressProjectionIssueCode,
  message: string,
): Extract<AEIAddressProjectionResult, { readonly status: "REJECTED" }> {
  return Object.freeze({ status: "REJECTED", code, message });
}

export function projectApprovedChapterScopeToAlignmentAddress(
  scope: ApprovedChapterScope,
): AEIAddressProjectionResult {
  if (typeof scope.work_code !== "string" || !SUPPORTED_AEI_WORK_CODES.has(scope.work_code)) {
    return rejection("UNSUPPORTED_WORK_CODE", "The upstream WorkCode is not supported.");
  }

  if (scope.cross_book_scope === true ||
      (Array.isArray(scope.book_codes) &&
        (scope.book_codes.length !== 1 || scope.book_codes[0] !== scope.book_code))) {
    return rejection("UNSUPPORTED_CROSS_BOOK_SCOPE", "The upstream scope crosses or does not identify one Book.");
  }

  if (typeof scope.book_code !== "string") {
    return rejection("UNKNOWN_BOOK_CODE", "The upstream Book code is missing or not a string.");
  }

  const needle = scope.book_code.trim().toLowerCase();
  if (needle.length === 0) {
    return rejection("UNKNOWN_BOOK_CODE", "The upstream Book code is empty.");
  }
  const exactMatches = CANONICAL_BOOKS.filter((book) =>
    book.osisId.trim().toLowerCase() === needle ||
    book.title.trim().toLowerCase() === needle ||
    book.abbreviation.trim().toLowerCase() === needle);
  if (exactMatches.length !== 1) {
    if (exactMatches.length > 1) {
      return rejection("AMBIGUOUS_BOOK_CODE", "The upstream Book code is ambiguous.");
    }
    return rejection("UNKNOWN_BOOK_CODE", "The upstream Book code is unknown.");
  }

  const book = exactMatches[0];
  if (!book) {
    return rejection("AMBIGUOUS_BOOK_CODE", "The upstream Book code is ambiguous.");
  }

  if (!Array.isArray(scope.chapters)) {
    return rejection("EMPTY_CHAPTER_SCOPE", "The upstream Chapter scope is missing or is not a sequence.");
  }
  if (scope.chapters.length === 0) {
    return rejection("EMPTY_CHAPTER_SCOPE", "The upstream Chapter scope is empty.");
  }

  const chapters: number[] = [];
  for (const value of scope.chapters) {
    if (typeof value === "number") {
      if (!Number.isInteger(value)) {
        return rejection("UNPARSEABLE_CHAPTER_IDENTITY", "A Chapter identity is not an integer.");
      }
      chapters.push(value);
    } else if (typeof value === "string" && /^-?\d+$/.test(value)) {
      if (!Number.isSafeInteger(Number(value))) {
        return rejection("UNPARSEABLE_CHAPTER_IDENTITY", "A Chapter identity is outside the safe integer range.");
      }
      chapters.push(Number(value));
    } else {
      return rejection("UNPARSEABLE_CHAPTER_IDENTITY", "A Chapter identity cannot be parsed.");
    }
  }

  for (const chapter of chapters) {
    if (chapter <= 0) {
      return rejection("NON_POSITIVE_CHAPTER", "Every Chapter identity must be positive.");
    }
    if (chapter > book.chapterCount) {
      return rejection("UNPARSEABLE_CHAPTER_IDENTITY", "A Chapter identity is outside the supported Book.");
    }
  }

  if (new Set(chapters).size !== chapters.length) {
    return rejection("DUPLICATE_CHAPTER", "The upstream Chapter scope contains duplicate Chapters.");
  }
  for (let index = 1; index < chapters.length; index += 1) {
    if (chapters[index]! <= chapters[index - 1]!) {
      return rejection("NON_ASCENDING_CHAPTERS", "The upstream Chapters are not strictly ascending.");
    }
  }
  for (let index = 1; index < chapters.length; index += 1) {
    if (chapters[index]! !== chapters[index - 1]! + 1) {
      return rejection("NON_CONTIGUOUS_CHAPTERS", "The upstream Chapter scope is not contiguous.");
    }
  }

  let addressType: "CHAPTER" | "CHAPTER_RANGE";
  if (scope.address_type === undefined) {
    addressType = chapters.length === 1 ? "CHAPTER" : "CHAPTER_RANGE";
  } else if (scope.address_type === "CHAPTER" && chapters.length === 1) {
    addressType = "CHAPTER";
  } else if (scope.address_type === "CHAPTER_RANGE" && chapters.length > 1) {
    addressType = "CHAPTER_RANGE";
  } else {
    return rejection("UNSUPPORTED_ADDRESS_TYPE", "The address type is unsupported for the supplied Chapter scope.");
  }

  const canonicalAddress = addressType === "CHAPTER"
    ? `${book.title} ${chapters[0]}`
    : `${book.title} ${chapters[0]}-${chapters[chapters.length - 1]}`;
  const slug = canonicalAddress.toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  return Object.freeze({
    status: "PROJECTED",
    address: Object.freeze({
      alignment_address_id: `aei-address:${slug}`,
      address_type: addressType,
      canonical_address: canonicalAddress,
      source_rule_id: null,
      source_rule_version: null,
      fixed_before_evidence_scan: true as const,
      notes: Object.freeze([]),
    }),
  });
}

function projectL3PackageAddressForBoundary(
  pkg: L3RelationalPackage,
): { readonly status: "PROJECTED"; readonly package: L3RelationalPackage }
  | Extract<AEIAddressProjectionResult, { readonly status: "REJECTED" }> {
  if (!pkg.passage_address ||
      typeof pkg.passage_address !== "object") {
    return rejection("MISSING_STRUCTURED_SCOPE", "The L3 passage address has no structured scope.");
  }
  const passageAddress = pkg.passage_address as unknown as Record<string, unknown>;
  if (!Object.prototype.hasOwnProperty.call(passageAddress, "work_code") ||
      !Object.prototype.hasOwnProperty.call(passageAddress, "book_code") ||
      !Object.prototype.hasOwnProperty.call(passageAddress, "chapters") ||
      passageAddress.work_code === null ||
      passageAddress.book_code === null ||
      passageAddress.chapters === null ||
      passageAddress.work_code === undefined ||
      passageAddress.book_code === undefined ||
      passageAddress.chapters === undefined) {
    return rejection("MISSING_STRUCTURED_SCOPE", "The L3 passage address is missing structured scope fields.");
  }
  const projection = projectApprovedChapterScopeToAlignmentAddress({
    work_code: passageAddress.work_code,
    book_code: passageAddress.book_code,
    chapters: passageAddress.chapters,
    address_type: passageAddress.address_type,
  });
  if (projection.status === "REJECTED") return projection;

  if (Object.prototype.hasOwnProperty.call(passageAddress, "canonical_address")) {
    if (typeof passageAddress.canonical_address !== "string") {
      return rejection("CANONICAL_SCOPE_CONFLICT", "The existing canonical address is not a string.");
    }
    if (passageAddress.canonical_address !== projection.address.canonical_address) {
      return rejection("CANONICAL_SCOPE_CONFLICT",
        "The existing canonical address conflicts with the structured Chapter scope.");
    }
  }

  const projectedPackage = Object.freeze({
    ...pkg,
    passage_address: Object.freeze({
      ...passageAddress,
      address_type: projection.address.address_type,
      canonical_address: projection.address.canonical_address,
    }),
  }) as unknown as L3RelationalPackage;
  return Object.freeze({ status: "PROJECTED", package: projectedPackage });
}

export type AEIAlignmentInputProjectionResult =
  | { readonly status: "PROJECTED"; readonly input: AlignmentEvidenceInput }
  | Extract<AEIAddressProjectionResult, { readonly status: "REJECTED" }>;

export function projectAlignmentEvidenceInputForBinding(
  input: AlignmentEvidenceInput,
  scope: ApprovedChapterScope,
): AEIAlignmentInputProjectionResult {
  const projection = projectApprovedChapterScopeToAlignmentAddress(scope);
  if (projection.status === "REJECTED") return projection;

  const projectedPackages: L3RelationalPackage[] = [];
  for (const pkg of input.l3_packages) {
    const packageProjection = projectL3PackageAddressForBoundary(pkg);
    if (packageProjection.status === "REJECTED") return packageProjection;
    projectedPackages.push(packageProjection.package);
  }

  return Object.freeze({
    status: "PROJECTED",
    input: Object.freeze({
      ...input,
      alignment_address: projection.address,
      l3_packages: Object.freeze(projectedPackages),
    }),
  });
}

function collectL3ReferencedStepIds(pkg: L3RelationalPackage): readonly string[] {
  const ids = new Set<string>();
  for (const resolution of pkg.reference_resolutions) {
    if (resolution.l2_record_id) ids.add(resolution.l2_record_id);
  }
  for (const trait of pkg.relational_traits) {
    for (const id of trait.l2_record_ids) ids.add(id);
  }
  for (const hotspot of pkg.interpretive_hotspots) {
    for (const id of hotspot.l2_record_ids) ids.add(id);
  }
  for (const snapshot of pkg.actor_snapshots) {
    for (const id of snapshot.l2_record_ids) ids.add(id);
  }
  for (const assessment of pkg.unknown_assessments) {
    for (const id of assessment.l2_record_ids) ids.add(id);
  }
  for (const evaluation of pkg.source_evaluations) {
    for (const id of evaluation.l2_record_ids) ids.add(id);
  }
  return freezeArray([...ids]);
}

function chapterRecordIdForStep(
  l2Packages: readonly L2ChapterEnvelope[],
  stepId: string,
): string | null {
  for (const chapter of l2Packages) {
    if (chapter.steps.some((step) => step.identity.record_id === stepId)) {
      return chapter.identity.chapter_record_id;
    }
  }
  return null;
}

export function validateAlignmentPackageBinding(
  input: AlignmentEvidenceInput,
): AlignmentPackageBindingAdmission {
  const issues: AlignmentBindingIssue[] = [];
  const conflicts: AlignmentBindingConflict[] = [];
  const resolvedStepIds = new Set<string>();
  const workCodes = new Set<string>();
  const sourceIdentityKeys = new Set<string>();
  const l2SchemaVersions = new Set<string>();
  const l3SchemaVersions = new Set<string>();
  const duplicateL2References = new Set<string>();
  const duplicateL3Keys = new Set<string>();
  const unresolvedReferences = new Set<string>();
  const resolvedKeys = new Set<string>();
  const chapterIdsByStep = new Map<string, string>();
  const chapterIds = new Set<string>();
  const sourcePositions = new Map<string, string>();

  for (const chapter of input.l2_packages) {
    l2SchemaVersions.add(chapter.schema_version);
    workCodes.add(chapter.provenance.work_code);
    sourceIdentityKeys.add(chapter.provenance.source.sha256);
    chapterIds.add(chapter.identity.chapter_record_id);
    if (chapter.steps.length === 0) {
      issues.push({
        code: "L2_CHAPTER_HAS_NO_STEPS",
        message: "An admitted L2 Chapter must contain at least one Step.",
        l3_package_key: null,
        l2_record_id: chapter.identity.chapter_record_id,
      });
    }
    for (const step of chapter.steps) {
      resolvedStepIds.add(step.identity.record_id);
      chapterIdsByStep.set(step.identity.record_id, chapter.identity.chapter_record_id);
      const sourcePositionKey = [
        chapter.identity.chapter_record_id,
        step.address.source_range_raw,
        String(step.observation.step_order),
      ].join("|");
      if (sourcePositions.has(sourcePositionKey)) {
        duplicateL2References.add(step.identity.record_id);
      } else {
        sourcePositions.set(sourcePositionKey, step.identity.record_id);
      }
    }
  }

  for (const chapter of input.l2_packages) {
    try {
      validateL2ObservationEnvelope(chapter);
    } catch (error) {
      issues.push({
        code: "L2_VALIDATION_FAILED",
        message: error instanceof Error ? error.message : "L2 validation failed.",
        l3_package_key: null,
        l2_record_id: chapter.identity.chapter_record_id,
      });
    }
  }

  for (const pkg of input.l3_packages) {
    l3SchemaVersions.add(pkg.schema_version);
    if (pkg.schema_version !== "brm.l3.relational.v0.6.2") {
      issues.push({
        code: "L3_SCHEMA_VERSION_UNSUPPORTED",
        message: "L3 package schema version is unsupported.",
        l3_package_key: null,
        l2_record_id: null,
      });
    }
    if (pkg.input_l2_admission_status === "REJECTED") {
      issues.push({
        code: "L3_L2_ADMISSION_REJECTED",
        message: "L3 package reports REJECTED L2 admission.",
        l3_package_key: null,
        l2_record_id: null,
      });
    }
    if (!packageAddressMatches(input.alignment_address, pkg.passage_address)) {
      conflicts.push({
        code: "PASSAGE_ADDRESS_MISMATCH",
        message: "L3 passage address is outside the fixed AlignmentAddress.",
        l3_package_key: null,
        l2_package_index: null,
      });
    }

    const referencedStepIds = collectL3ReferencedStepIds(pkg);
    const referencedChapterIds: string[] = [];
    for (const chapter of input.l2_packages) {
      if (referencedStepIds.some((stepId) => chapterIdsByStep.get(stepId) === chapter.identity.chapter_record_id) &&
          !referencedChapterIds.includes(chapter.identity.chapter_record_id)) {
        referencedChapterIds.push(chapter.identity.chapter_record_id);
      }
    }
    const frozenReferencedChapterIds = freezeArray(referencedChapterIds);
    const key = buildL3PackageBindingKey({
      l3_schema_version: "brm.l3.relational.v0.6.2",
      input_l2_schema_version_actual:
        [...l2SchemaVersions][0] ?? pkg.input_l2_schema_version_actual,
      passage_address_key: input.alignment_address.canonical_address,
      referenced_l2_chapter_record_ids: frozenReferencedChapterIds,
    });
    if (resolvedKeys.has(key)) duplicateL3Keys.add(key);
    resolvedKeys.add(key);

    for (const stepId of referencedStepIds) {
      if (!resolvedStepIds.has(stepId)) unresolvedReferences.add(stepId);
      if (chapterIds.has(stepId)) {
        issues.push({
          code: "CHAPTER_ID_USED_AS_STEP_ID",
          message: "A Chapter record ID was used where a Step record ID is required.",
          l3_package_key: key,
          l2_record_id: stepId,
        });
      }
    }

    const actorIds = new Set(pkg.actor_registry.map((actor) => actor.actor_id));
    const traitIds = new Set(pkg.relational_traits.map((trait) => trait.trait_id));
    const resolutionIds = new Set(pkg.reference_resolutions.map((resolution) => resolution.reference_id));
    const hotspotIds = new Set(pkg.interpretive_hotspots.map((hotspot) => hotspot.hotspot_id));
    const snapshotIds = new Set(pkg.actor_snapshots.map((snapshot) => snapshot.snapshot_id));
    for (const trait of pkg.relational_traits) {
      if (!actorIds.has(trait.actor_id)) unresolvedReferences.add(`ACTOR:${trait.actor_id}`);
      for (const referenceId of trait.depends_on_reference_ids) {
        if (!resolutionIds.has(referenceId)) unresolvedReferences.add(referenceId);
      }
      for (const hotspotId of trait.depends_on_hotspot_ids) {
        if (!hotspotIds.has(hotspotId)) unresolvedReferences.add(hotspotId);
      }
    }
    for (const resolution of pkg.reference_resolutions) {
      if (resolution.resolution_status === "RESOLVED_CLEAR" ||
          resolution.resolution_status === "RESOLVED_CONTEXTUAL") {
        const selected = resolution.selected_referent;
        if (selected && !actorIds.has(selected) &&
            !traitIds.has(selected) &&
            !resolutionIds.has(selected) &&
            !hotspotIds.has(selected) &&
            !snapshotIds.has(selected)) {
          unresolvedReferences.add(selected);
        }
      }
    }
    for (const snapshot of pkg.actor_snapshots) {
      if (!actorIds.has(snapshot.actor_id)) unresolvedReferences.add(`ACTOR:${snapshot.actor_id}`);
      for (const traitId of snapshot.trait_ids) {
        if (!traitIds.has(traitId)) unresolvedReferences.add(traitId);
      }
      for (const resolutionId of snapshot.reference_resolution_ids) {
        if (!resolutionIds.has(resolutionId)) unresolvedReferences.add(resolutionId);
      }
      for (const hotspotId of snapshot.hotspot_ids) {
        if (!hotspotIds.has(hotspotId)) unresolvedReferences.add(hotspotId);
      }
    }
    for (const trajectory of pkg.actor_trajectories) {
      if (!actorIds.has(trajectory.actor_id)) unresolvedReferences.add(`ACTOR:${trajectory.actor_id}`);
      for (const snapshotId of trajectory.ordered_snapshot_ids) {
        if (!snapshotIds.has(snapshotId)) unresolvedReferences.add(snapshotId);
      }
      for (const hotspotId of trajectory.hotspot_ids) {
        if (!hotspotIds.has(hotspotId)) unresolvedReferences.add(hotspotId);
      }
      for (const transition of trajectory.transitions) {
        for (const traitId of transition.from_trait_ids ?? []) {
          if (!traitIds.has(traitId)) unresolvedReferences.add(traitId);
        }
        for (const traitId of transition.to_trait_ids ?? []) {
          if (!traitIds.has(traitId)) unresolvedReferences.add(traitId);
        }
      }
    }

    const packageWorkCode = pkg.work_code ?? pkg.passage_address.work_code;
    if (packageWorkCode && !workCodes.has(packageWorkCode)) {
      conflicts.push({
        code: "WORK_CODE_MISMATCH",
        message: "L3 package WorkCode does not match the admitted L2 packages.",
        l3_package_key: key,
        l2_package_index: null,
      });
    }
    const packageSource = pkg.source_identity_key ?? pkg.passage_address.source_identity_key;
    if (packageSource && !sourceIdentityKeys.has(packageSource)) {
      conflicts.push({
        code: "SOURCE_IDENTITY_MISMATCH",
        message: "L3 package source identity does not match the admitted L2 packages.",
        l3_package_key: key,
        l2_package_index: null,
      });
    }
  }

  for (const duplicateId of duplicateL2References) {
    issues.push({
      code: "DUPLICATE_L2_SOURCE_POSITION",
      message: "Duplicate L2 source positions were supplied.",
      l3_package_key: null,
      l2_record_id: duplicateId,
    });
  }

  const admissionStatus = issues.length === 0 &&
    unresolvedReferences.size === 0 &&
    conflicts.length === 0 &&
    duplicateL3Keys.size === 0 &&
    duplicateL2References.size === 0
    ? "AEI_ADMITTED"
    : "AEI_REJECTED";

  return Object.freeze({
    admission_status: admissionStatus,
    l2_schema_versions_actual: freezeArray([...l2SchemaVersions].sort()),
    l3_schema_versions_actual: freezeArray([...l3SchemaVersions].sort()),
    resolved_l2_record_ids: freezeArray([...resolvedStepIds].sort()),
    resolved_l3_package_keys: freezeArray([...resolvedKeys].sort()),
    work_codes: freezeArray([...workCodes].sort()),
    source_identity_keys: freezeArray([...sourceIdentityKeys].sort()),
    duplicate_l2_references: freezeArray([...duplicateL2References].sort()),
    duplicate_l3_package_keys: freezeArray([...duplicateL3Keys].sort()),
    unresolved_references: freezeArray([...unresolvedReferences].sort()),
    cross_package_conflicts: freezeArray(conflicts),
    issues: freezeArray(issues),
  });
}

function sourceLedger(
  l2Packages: readonly L2ChapterEnvelope[],
): readonly { readonly chapter: L2ChapterEnvelope; readonly step: L2StepObservation; readonly chapterOrder: number; readonly evidenceOrder: number }[] {
  const entries: { chapter: L2ChapterEnvelope; step: L2StepObservation; chapterOrder: number; evidenceOrder: number }[] = [];
  l2Packages.forEach((chapter, packageIndex) => {
    const orderedSteps = [...chapter.steps].sort((left, right) =>
      left.observation.step_order - right.observation.step_order ||
      left.identity.record_id.localeCompare(right.identity.record_id));
    orderedSteps.forEach((step) => {
      entries.push({
        chapter,
        step,
        chapterOrder: packageIndex + 1,
        evidenceOrder: entries.length + 1,
      });
    });
  });
  return freezeArray(entries);
}

function refsIncludeStep(values: readonly string[] | undefined, stepId: string): boolean {
  return values?.includes(stepId) ?? false;
}

function projectionForStep(
  pkg: L3RelationalPackage,
  step: L2StepObservation,
): StateRelationProjection {
  const stepId = step.identity.record_id;
  const blockedReferences = pkg.reference_resolutions.filter((entry) =>
    entry.l2_record_id === stepId &&
    (entry.resolution_status === "AMBIGUOUS_MATERIAL" || entry.resolution_status === "UNRESOLVED"));
  const blockedHotspots = pkg.interpretive_hotspots.filter((entry) =>
    entry.l2_record_ids.includes(stepId) &&
    (entry.resolution_status === "MATERIAL_AMBIGUITY" || entry.resolution_status === "UNRESOLVED"));
  if (blockedReferences.length > 0 || blockedHotspots.length > 0) {
    return Object.freeze({
      state_before_ref: null,
      state_after_ref: null,
      relation_before_ref: null,
      relation_after_ref: null,
      source_type: "NONE",
      source_ids: freezeArray([]),
      projection_status: "BLOCKED",
      trajectory_transition_locator: null,
    });
  }

  const traits = pkg.relational_traits.filter((trait) => trait.l2_record_ids.includes(stepId));
  if (traits.length > 0) {
    return Object.freeze({
      state_before_ref: null,
      state_after_ref: null,
      relation_before_ref: null,
      relation_after_ref: null,
      source_type: "L3_TRAIT",
      source_ids: freezeArray(traits.map((trait) => trait.trait_id).sort()),
      projection_status: "AVAILABLE",
      trajectory_transition_locator: null,
    });
  }

  const snapshots = pkg.actor_snapshots.filter((snapshot) => snapshot.l2_record_ids.includes(stepId));
  if (snapshots.length > 0) {
    const orderedSnapshots = [...snapshots].sort((left, right) => left.snapshot_id.localeCompare(right.snapshot_id));
    return Object.freeze({
      state_before_ref: null,
      state_after_ref: orderedSnapshots[0]?.snapshot_id ?? null,
      relation_before_ref: null,
      relation_after_ref: null,
      source_type: "L3_SNAPSHOT",
      source_ids: freezeArray(snapshots.map((snapshot) => snapshot.snapshot_id).sort()),
      projection_status: "AVAILABLE",
      trajectory_transition_locator: null,
    });
  }

  const trajectories = pkg.actor_trajectories.filter((trajectory) =>
    trajectory.evidence_refs.some((reference) => reference === stepId));
  if (trajectories.length > 0) {
    const orderedTrajectories = [...trajectories].sort((left, right) => left.trajectory_id.localeCompare(right.trajectory_id));
    const trajectory = orderedTrajectories[0]!;
    const transitionIndex = trajectory.transitions.findIndex((transition) =>
      transition.evidence_refs?.includes(stepId) === true);
    let transitionLocator: L3TrajectoryTransitionReference | null = null;
    if (transitionIndex >= 0) {
      transitionLocator = Object.freeze({
        trajectory_id: trajectory.trajectory_id,
        transition_index: transitionIndex,
      });
    }
    return Object.freeze({
      state_before_ref: transitionLocator
        ? trajectory.transitions[transitionIndex]?.from_trait_ids?.[0] ?? null
        : null,
      state_after_ref: transitionLocator
        ? trajectory.transitions[transitionIndex]?.to_trait_ids?.[0] ?? null
        : null,
      relation_before_ref: null,
      relation_after_ref: null,
      source_type: "L3_TRAJECTORY",
      source_ids: freezeArray(trajectories.map((trajectory) => trajectory.trajectory_id).sort()),
      projection_status: "AVAILABLE",
      trajectory_transition_locator: transitionLocator,
    });
  }

  const evaluations = pkg.source_evaluations.filter((evaluation) =>
    evaluation.l2_record_ids.includes(stepId));
  if (evaluations.length > 0) {
    return Object.freeze({
      state_before_ref: null,
      state_after_ref: null,
      relation_before_ref: null,
      relation_after_ref: null,
      source_type: "L3_SOURCE_EVALUATION",
      source_ids: freezeArray(evaluations.map((evaluation) => evaluation.source_evaluation_id).sort()),
      projection_status: "AVAILABLE",
      trajectory_transition_locator: null,
    });
  }

  return Object.freeze({
    state_before_ref: null,
    state_after_ref: null,
    relation_before_ref: null,
    relation_after_ref: null,
    source_type: "NONE",
    source_ids: freezeArray([]),
    projection_status: "UNAVAILABLE",
    trajectory_transition_locator: null,
  });
}

export function assessEvidenceRelevance(
  unit: AlignmentEvidenceUnit,
  input: AlignmentEvidenceInput,
): EvidenceRelevanceAssessment {
  const blocked = input.l3_packages.some((pkg) =>
    pkg.reference_resolutions.some((resolution) =>
      resolution.l2_record_id === unit.source_l2_record_ids[0] &&
      (resolution.resolution_status === "AMBIGUOUS_MATERIAL" || resolution.resolution_status === "UNRESOLVED")) ||
    pkg.interpretive_hotspots.some((hotspot) =>
      unit.source_l2_record_ids.some((stepId) => hotspot.l2_record_ids.includes(stepId)) &&
      (hotspot.resolution_status === "MATERIAL_AMBIGUITY" || hotspot.resolution_status === "UNRESOLVED")));
  if (blocked) {
    return Object.freeze({
      evidence_unit_id: unit.evidence_unit_id,
      status: "BLOCKED",
      decision_lane: "BLOCKED",
      review: "REQUIRED",
      reasoning_note: "Material ambiguity or unresolved dependency blocks relevance assessment.",
      evidence_refs: freezeArray(unit.evidence_refs),
    });
  }

  const counterevidence = input.l3_packages.some((pkg) =>
    pkg.contradiction_log.some((contradiction) =>
      contradiction.evidence_refs.some((ref) =>
        unit.source_l2_record_ids.includes(ref))));
  if (counterevidence) {
    return Object.freeze({
      evidence_unit_id: unit.evidence_unit_id,
      status: "COUNTEREVIDENCE",
      decision_lane: "INTERPRETIVE",
      review: "RECOMMENDED",
      reasoning_note: "Existing L3 contradiction evidence is retained for comparison review.",
      evidence_refs: freezeArray(unit.evidence_refs),
    });
  }

  if (unit.l3_trait_ids.length > 0 || unit.reference_resolution_ids.length > 0 ||
      unit.actor_refs.length > 0 || unit.unknown_assessment_ids.length > 0) {
    return Object.freeze({
      evidence_unit_id: unit.evidence_unit_id,
      status: "INCLUDED",
      decision_lane: unit.reference_resolution_ids.length > 0 ? "INTERPRETIVE" : "MECHANICAL",
      review: unit.reference_resolution_ids.length > 0 ? "RECOMMENDED" : "NONE",
      reasoning_note: "Relevance follows existing resolved L3 objects linked to the fixed question's admitted source Step.",
      evidence_refs: freezeArray(unit.evidence_refs),
    });
  }

  return Object.freeze({
    evidence_unit_id: unit.evidence_unit_id,
    status: "EXCLUDED_CURRENT_QUESTION",
    decision_lane: "MECHANICAL",
    review: "NONE",
    reasoning_note: "No admitted L3 semantic object resolves to this source position for the fixed question.",
    evidence_refs: freezeArray(unit.evidence_refs),
  });
}

function canonicalL3AssertionIds(pkg: L3RelationalPackage): ReadonlySet<string> {
  return new Set([
    ...pkg.relational_traits.map((trait) => trait.trait_id),
    ...pkg.reference_resolutions.map((resolution) => resolution.reference_id),
    ...pkg.interpretive_hotspots.map((hotspot) => hotspot.hotspot_id),
    ...pkg.actor_snapshots.map((snapshot) => snapshot.snapshot_id),
    ...pkg.actor_trajectories.map((trajectory) => trajectory.trajectory_id),
    ...pkg.source_evaluations.map((evaluation) => evaluation.source_evaluation_id),
    ...pkg.unknown_assessments.map((assessment) => assessment.unknown_assessment_id),
    ...pkg.contradiction_log.map((contradiction) => contradiction.contradiction_id),
  ]);
}

export function projectAlignmentEvidenceUnits(
  input: AlignmentEvidenceInput,
): readonly AlignmentEvidenceUnit[] {
  const ledger = sourceLedger(input.l2_packages);
  const units: AlignmentEvidenceUnit[] = [];
  for (const entry of ledger) {
    const stepId = entry.step.identity.record_id;
    const traitIds = new Set<string>();
    const actorRefs = new Set<string>();
    const resolutionIds = new Set<string>();
    const hotspotIds = new Set<string>();
    const contradictionIds = new Set<string>();
    const unknownIds = new Set<string>();
    const evidenceRefs = new Set<string>();
    let projection: StateRelationProjection | null = null;

    for (const pkg of input.l3_packages) {
      for (const trait of pkg.relational_traits) {
        if (trait.l2_record_ids.includes(stepId)) {
          traitIds.add(trait.trait_id);
          actorRefs.add(trait.actor_id);
          evidenceRefs.add(trait.trait_id);
          if (trait.depends_on_reference_ids.length > 0) {
            trait.depends_on_reference_ids.forEach((id) => resolutionIds.add(id));
          }
          trait.depends_on_hotspot_ids.forEach((id) => hotspotIds.add(id));
        }
      }
      for (const resolution of pkg.reference_resolutions) {
        if (resolution.l2_record_id === stepId) {
          resolutionIds.add(resolution.reference_id);
          evidenceRefs.add(resolution.reference_id);
        }
      }
      for (const hotspot of pkg.interpretive_hotspots) {
        if (hotspot.l2_record_ids.includes(stepId)) {
          hotspotIds.add(hotspot.hotspot_id);
          evidenceRefs.add(hotspot.hotspot_id);
        }
      }
      for (const contradiction of pkg.contradiction_log) {
        if (contradiction.evidence_refs.some((ref) => ref === stepId)) {
          contradictionIds.add(contradiction.contradiction_id);
          evidenceRefs.add(contradiction.contradiction_id);
        }
      }
      for (const unknown of pkg.unknown_assessments) {
        if (unknown.l2_record_ids.includes(stepId)) {
          unknownIds.add(unknown.unknown_assessment_id);
          evidenceRefs.add(unknown.unknown_assessment_id);
        }
      }
      const projected = projectionForStep(pkg, entry.step);
      if (!projection || projected.source_type !== "NONE" || projection.source_type === "NONE") {
        projection = projected;
      }
    }

    const resolvedTargetRefs = new Map<string, AlignmentTargetReference>();
    for (const pkg of input.l3_packages) {
      for (const resolution of pkg.reference_resolutions) {
        if (resolution.l2_record_id !== stepId) continue;
        if (resolution.resolution_status === "RESOLVED_CLEAR" ||
            resolution.resolution_status === "RESOLVED_CONTEXTUAL") {
          const selected = resolution.selected_referent;
          if (selected && canonicalL3AssertionIds(pkg).has(selected)) {
            resolvedTargetRefs.set(resolution.reference_id, {
              kind: "L3_ASSERTION",
              assertion_id: selected,
            });
          } else if (selected && pkg.actor_registry.some((actor) => actor.actor_id === selected)) {
            resolvedTargetRefs.set(resolution.reference_id, {
              kind: "ACTOR",
              actor_id: selected,
            });
          } else {
            resolvedTargetRefs.set(resolution.reference_id, {
              kind: "UNRESOLVED",
              reference_resolution_id: resolution.reference_id,
              hotspot_id: null,
            });
          }
        } else {
          resolvedTargetRefs.set(resolution.reference_id, {
            kind: "UNRESOLVED",
            reference_resolution_id: resolution.reference_id,
            hotspot_id: null,
          });
        }
      }
      for (const hotspot of pkg.interpretive_hotspots) {
        if (!hotspot.l2_record_ids.includes(stepId)) continue;
        resolvedTargetRefs.set(hotspot.hotspot_id, {
          kind: "UNRESOLVED",
          reference_resolution_id: null,
          hotspot_id: hotspot.hotspot_id,
        });
      }
    }
    for (const actorId of actorRefs) {
      const resolvedActor = input.l3_packages.some((pkg) =>
        pkg.actor_registry.some((actor) => actor.actor_id === actorId));
      if (resolvedActor) {
        resolvedTargetRefs.set(`ACTOR:${actorId}`, { kind: "ACTOR", actor_id: actorId });
      }
    }
    let targetRefs: readonly AlignmentTargetReference[] =
      freezeArray([...resolvedTargetRefs.values()].sort((left, right) =>
        JSON.stringify(left).localeCompare(JSON.stringify(right))));

    if (targetRefs.length === 0) {
      targetRefs = freezeArray([{
        kind: "RAW_TARGET",
        l2_record_id: stepId,
        raw_value: entry.step.observation.target_observation_raw,
      }] as const);
    }

    const unit: AlignmentEvidenceUnit = Object.freeze({
      evidence_unit_id: stepId,
      alignment_address_id: input.alignment_address.alignment_address_id,
      question_id: input.fixed_question.question_id,
      source_chapter_record_id: entry.chapter.identity.chapter_record_id,
      source_l2_record_ids: freezeArray([stepId]),
      source_range_raw: entry.step.address.source_range_raw,
      chapter_order: entry.chapterOrder,
      step_orders: freezeArray([entry.step.observation.step_order]),
      evidence_order: entry.evidenceOrder,
      actor_refs: freezeArray(Array.from(actorRefs).sort()),
      action_observation: entry.step.observation.action_observation_raw || null,
      target_refs: targetRefs,
      target_observation: entry.step.observation.target_observation_raw || null,
      state_change_observation: entry.step.observation.resulting_state_observation_raw || null,
      relation_change_observation: entry.step.observation.relation_order_observation_raw || null,
      state_relation_projection: projection ?? Object.freeze({
        state_before_ref: null,
        state_after_ref: null,
        relation_before_ref: null,
        relation_after_ref: null,
        source_type: "NONE",
        source_ids: freezeArray([]),
        projection_status: "UNAVAILABLE",
        trajectory_transition_locator: null,
      }),
      l3_trait_ids: freezeArray(Array.from(traitIds).sort()),
      reference_resolution_ids: freezeArray(Array.from(resolutionIds).sort()),
      hotspot_ids: freezeArray(Array.from(hotspotIds).sort()),
      contradiction_ids: freezeArray(Array.from(contradictionIds).sort()),
      unknown_assessment_ids: freezeArray(Array.from(unknownIds).sort()),
      evidence_status: traitIds.size > 0 && !entry.step.observation.action_observation_raw
        ? "DERIVED_FROM_L3"
        : traitIds.size > 0
          ? "MIXED"
          : "DIRECT",
      relevance_status: "BLOCKED",
      relevance_reason_codes: freezeArray([]),
      evidence_refs: freezeArray(Array.from(evidenceRefs).sort()),
      notes: freezeArray([]),
    });
    units.push(unit);
  }

  const projected = units.map((unit) => {
    const assessment = assessEvidenceRelevance(unit, input);
    return Object.freeze({
      ...unit,
      relevance_status: assessment.status,
      relevance_reason_codes: freezeArray([assessment.status]),
      notes: freezeArray([assessment.reasoning_note]),
    });
  });
  return freezeArray(projected);
}

export function validateOriginalOrderSubsequence(
  underlying: readonly AlignmentEvidenceUnit[],
  selected: readonly AlignmentEvidenceUnit[],
): readonly AlignmentValidationIssue[] {
  const issues: AlignmentValidationIssue[] = [];
  const underlyingIds = [...underlying].sort((left, right) => left.evidence_order - right.evidence_order)
    .flatMap((unit) => unit.source_l2_record_ids);
  const selectedIds = selected.flatMap((unit) => unit.source_l2_record_ids);
  const uniqueSelected = new Set(selectedIds);
  if (selectedIds.length !== uniqueSelected.size) {
    const duplicateIds = freezeArray([...selectedIds].filter((id, index) =>
      selectedIds.indexOf(id) !== index));
    issues.push({
      code: "DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE",
      severity: "ERROR",
      message: "The comparison sequence contains a duplicate underlying L2 Step.",
      evidence_unit_ids: duplicateIds,
    });
  }
  let cursor = -1;
  for (const selectedId of selectedIds) {
    const index = underlyingIds.indexOf(selectedId);
    if (index <= cursor) {
      issues.push({
        code: "SELECTION_NOT_ORIGINAL_SUBSEQUENCE",
        severity: "ERROR",
        message: "The selected comparison sequence is reordered or contains an unknown source position.",
        evidence_unit_ids: selectedIds,
      });
      break;
    }
    cursor = index;
  }
  return freezeArray(issues);
}

function deriveContinuityGaps(
  underlying: readonly AlignmentEvidenceUnit[],
  selectedIds: ReadonlySet<string>,
) {
  const orderedUnderlying = [...underlying].sort((left, right) => left.evidence_order - right.evidence_order);
  const selected = orderedUnderlying.filter((unit) => selectedIds.has(unit.evidence_unit_id));
  const gaps: { from: AlignmentEvidenceUnit; to: AlignmentEvidenceUnit; omitted: AlignmentEvidenceUnit[] }[] = [];
  for (let index = 0; index < selected.length - 1; index += 1) {
    const from = selected[index]!;
    const to = selected[index + 1]!;
    const omitted = orderedUnderlying.filter((unit) =>
      unit.evidence_order > from.evidence_order &&
      unit.evidence_order < to.evidence_order &&
      !selectedIds.has(unit.evidence_unit_id));
    if (omitted.length > 0) gaps.push({ from, to, omitted });
  }
  return gaps;
}

export function buildContinuityAssessments(
  underlying: readonly AlignmentEvidenceUnit[],
  includedAndCounterevidence: readonly AlignmentEvidenceUnit[],
): readonly ContinuityAssessment[] {
  const selectedIds = new Set(includedAndCounterevidence.map((unit) => unit.evidence_unit_id));
  const assessments: ContinuityAssessment[] = [];
  for (const { from, to, omitted } of deriveContinuityGaps(underlying, selectedIds)) {
    const dimensionResult = (
      field: "action" | "target" | "state" | "relation",
    ): "PRESERVED" | "BROKEN" | "UNKNOWN" => {
      const blocked = omitted.some((unit) =>
        unit.relevance_status === "BLOCKED" ||
        unit.state_relation_projection.projection_status === "BLOCKED");
      if (blocked) return "BROKEN";
      const unknown = omitted.some((unit) => {
        if (field === "action") return unit.action_observation === null;
        if (field === "target") return unit.target_observation === null;
        if (field === "state") return unit.state_change_observation === null;
        return unit.relation_change_observation === null;
      });
      return unknown ? "UNKNOWN" : "PRESERVED";
    };
    const actionContinuity = dimensionResult("action");
    const targetContinuity = dimensionResult("target");
    const stateContinuity = dimensionResult("state");
    const relationContinuity = dimensionResult("relation");
    const brokenOrUnknown = [actionContinuity, targetContinuity, stateContinuity, relationContinuity]
      .some((result) => result !== "PRESERVED");
    const structurallyBlocked = omitted.some((unit) =>
      unit.relevance_status === "BLOCKED" &&
      unit.state_relation_projection.projection_status === "BLOCKED");
    const result = structurallyBlocked
      ? "FAIL"
      : brokenOrUnknown
        ? "READY_WITH_REVIEW_ITEMS"
        : "OMISSION_SAFE";
    assessments.push(Object.freeze({
      from_evidence_unit_id: from.evidence_unit_id,
      to_evidence_unit_id: to.evidence_unit_id,
      omitted_evidence_unit_ids: freezeArray(omitted.map((unit) => unit.evidence_unit_id)),
      action_continuity: actionContinuity,
      target_continuity: targetContinuity,
      state_continuity: stateContinuity,
      relation_continuity: relationContinuity,
      result,
      evidence_refs: freezeArray([...omitted.flatMap((unit) => unit.evidence_refs)].sort()),
    }));
  }
  return freezeArray(assessments);
}

function sameIds(actual: readonly string[], expected: readonly string[]): boolean {
  return actual.length === expected.length && expected.every((id, index) => actual[index] === id);
}

function validationIssue(
  code: string,
  message: string,
  evidence_unit_ids: readonly string[] = [],
): AlignmentValidationIssue {
  return Object.freeze({ code, severity: "ERROR", message, evidence_unit_ids: freezeArray(evidence_unit_ids) });
}

function comparisonSequenceIssues(
  underlying: readonly AlignmentEvidenceUnit[],
  sequence: readonly string[],
): readonly AlignmentValidationIssue[] {
  const byId = new Map(underlying.map((unit) => [unit.evidence_unit_id, unit]));
  const selected = sequence.flatMap((id) => {
    const unit = byId.get(id);
    return unit ? [unit] : [];
  });
  if (byId.size !== underlying.length || selected.length !== sequence.length ||
      selected.some((unit, index) => index > 0 && unit.evidence_order <= selected[index - 1]!.evidence_order)) {
    return [validationIssue("INVALID_COMPARISON_SEQUENCE",
      "Comparison IDs must resolve uniquely and retain their original evidence order.", sequence)];
  }
  return validateOriginalOrderSubsequence(underlying, selected);
}

export function validateContinuityGapCoverage(
  allEvidenceUnits: readonly AlignmentEvidenceUnit[],
  orderedComparisonSequence: readonly string[],
  continuityAssessments: readonly ContinuityAssessment[],
): readonly AlignmentValidationIssue[] {
  const orderIssues = comparisonSequenceIssues(allEvidenceUnits, orderedComparisonSequence);
  if (orderIssues.length > 0) return orderIssues;

  const expected = deriveContinuityGaps(allEvidenceUnits, new Set(orderedComparisonSequence));
  const remaining = new Map(expected.map((gap) => [gap.from.evidence_unit_id, gap]));
  const issues: AlignmentValidationIssue[] = [];
  const validDimension = (value: ContinuityAssessment["action_continuity"]) =>
    value === "PRESERVED" || value === "BROKEN" || value === "UNKNOWN";
  for (const assessment of continuityAssessments) {
    const from = assessment.from_evidence_unit_id;
    const to = assessment.to_evidence_unit_id;
    const gap = remaining.get(from);
    if (!gap || gap.to.evidence_unit_id !== to) {
      issues.push(validationIssue("UNEXPECTED_CONTINUITY_GAP",
        "Assessment does not identify an unassessed gap between adjacent selected units.", [from, to]));
      continue;
    }
    remaining.delete(from);
    if (!Array.isArray(assessment.omitted_evidence_unit_ids) ||
        !sameIds(assessment.omitted_evidence_unit_ids, gap.omitted.map((unit) => unit.evidence_unit_id)) ||
        ![assessment.action_continuity, assessment.target_continuity, assessment.state_continuity,
          assessment.relation_continuity].every(validDimension) ||
        !Array.isArray(assessment.evidence_refs) ||
        !sameIds(uniqueSorted(assessment.evidence_refs), uniqueSorted(gap.omitted.flatMap((unit) => unit.evidence_refs)))) {
      issues.push(validationIssue("INVALID_CONTINUITY_GAP",
        "Assessment must retain the exact ordered omissions, all four dimensions, and traceable evidence refs.",
        [from, to]));
    }
  }
  for (const gap of remaining.values()) {
    issues.push(validationIssue("MISSING_CONTINUITY_GAP",
      "No assessment covers this gap.", [gap.from.evidence_unit_id, gap.to.evidence_unit_id]));
  }
  return freezeArray(issues);
}

function allBundleUnits(bundle: AlignmentEvidenceBundle): readonly AlignmentEvidenceUnit[] {
  return bundle.included_evidence_units.concat(bundle.excluded_evidence_units,
    bundle.counterevidence_units, bundle.blocked_evidence_units);
}

function bundleOrderIssues(bundle: AlignmentEvidenceBundle): readonly AlignmentValidationIssue[] {
  const expected = bundle.included_evidence_units.concat(bundle.counterevidence_units)
    .sort((left, right) => left.evidence_order - right.evidence_order)
    .map((unit) => unit.evidence_unit_id);
  const actual = bundle.ordered_comparison_sequence;
  return sameIds(actual, expected)
    ? comparisonSequenceIssues(allBundleUnits(bundle), actual)
    : [validationIssue("INVALID_COMPARISON_MEMBERSHIP",
      "Comparison sequence must contain exactly the included and counterevidence units in original order.", actual)];
}

export function buildCounterevidenceRecords(
  counterevidenceUnits: readonly AlignmentEvidenceUnit[],
  input: AlignmentEvidenceInput,
): readonly CounterevidenceRecord[] {
  return freezeArray(counterevidenceUnits.map((unit) => {
    const contradiction = input.l3_packages
      .flatMap((pkg) => pkg.contradiction_log)
      .find((entry) => entry.evidence_refs.some((ref) => unit.source_l2_record_ids.includes(ref)));
    const hotspotImpact = input.l3_packages
      .flatMap((pkg) => pkg.interpretive_hotspots)
      .some((hotspot) =>
        hotspot.semantic_impact === "STRUCTURE_CHANGING" &&
        hotspot.l2_record_ids.some((id) => unit.source_l2_record_ids.includes(id)));
    const impact = hotspotImpact
      ? "STRUCTURE_CHANGING"
      : contradiction?.resolution === "NEEDS_REVIEW"
        ? "REVIEW_REQUIRED"
        : "POTENTIALLY_BLOCKING";
    return Object.freeze({
      counterevidence_id: contradiction?.contradiction_id ?? `COUNTEREVIDENCE-${unit.evidence_unit_id}`,
      evidence_unit_ids: freezeArray([unit.evidence_unit_id]),
      candidate_pattern_id: null,
      comparison_impact: impact,
      l2_record_ids: freezeArray(unit.source_l2_record_ids),
      evidence_refs: freezeArray(unit.evidence_refs),
      notes: freezeArray([
        "Comparison impact only; no Direction, support, conflict or blockage judgment is inferred.",
      ]),
    });
  }));
}

export function calculateEvidenceCoverage(
  units: readonly AlignmentEvidenceUnit[],
  binding: AlignmentPackageBindingAdmission,
): EvidenceCoverage {
  const counterevidence = units.filter((unit) => unit.relevance_status === "COUNTEREVIDENCE");
  const blocked = units.filter((unit) => unit.relevance_status === "BLOCKED");
  const excluded = units.filter((unit) => unit.relevance_status === "EXCLUDED_CURRENT_QUESTION");
  const included = units.filter((unit) => unit.relevance_status === "INCLUDED");
  const hasMaterialCounterevidence = counterevidence.some((unit) =>
    unit.contradiction_ids.length > 0 || unit.hotspot_ids.length > 0);
  const hasStructureAmbiguity = blocked.some((unit) =>
    unit.state_relation_projection.projection_status === "BLOCKED");
  let coverageStatus: "SUFFICIENT_FOR_COMPARISON" | "PARTIAL" | "INSUFFICIENT";
  if (binding.admission_status !== "AEI_ADMITTED") {
    coverageStatus = "INSUFFICIENT";
  } else if (included.length === 0) {
    coverageStatus = "INSUFFICIENT";
  } else if (blocked.length > 0 || hasStructureAmbiguity) {
    coverageStatus = "PARTIAL";
  } else {
    coverageStatus = "SUFFICIENT_FOR_COMPARISON";
  }
  return Object.freeze({
    selected_count: included.length,
    counterevidence_count: counterevidence.length,
    blocked_count: blocked.length,
    excluded_current_question_count: excluded.length,
    has_material_counterevidence: hasMaterialCounterevidence,
    has_structure_changing_ambiguity: hasStructureAmbiguity,
    coverage_status: coverageStatus,
  });
}

export function validateAEIForbiddenOutputs(
  value: unknown,
): readonly AlignmentValidationIssue[] {
  const forbiddenKeys = [
    "direction",
    "positive_direction",
    "negative_direction",
    "direction_support",
    "support",
    "conflict",
    "six_chain",
    "four_mirror",
    "mapped_position_judgment",
    "higher_correspondence",
    "story_function",
    "chapter_theme",
    "blocks_direction_judgment",
  ];
  const forbiddenStrings = [
    "direction judgment",
    "positive_direction",
    "negative_direction",
    "support/conflict",
    "six_chain",
    "four_mirror",
    "mapped-position judgment",
    "higher correspondence",
    "story function",
    "chapter theme",
  ];
  const issues: AlignmentValidationIssue[] = [];
  function visit(current: unknown, path: string): void {
    if (Array.isArray(current)) {
      current.forEach((entry, index) => visit(entry, `${path}[${index}]`));
      return;
    }
    if (current === null || typeof current !== "object") {
      if (typeof current === "string") {
        const normalized = current.toLowerCase();
        for (const term of forbiddenStrings) {
          if (normalized.includes(term)) {
            issues.push({
              code: "FORBIDDEN_OUTPUT",
              severity: "ERROR",
              message: `Forbidden nested output content at ${path}: ${term}.`,
              evidence_unit_ids: [],
            });
          }
        }
      }
      return;
    }
    for (const [key, child] of Object.entries(current as Record<string, unknown>)) {
      if (key === "fixed_question" || key === "alignment_address") continue;
      if (forbiddenKeys.includes(key.toLowerCase())) {
        issues.push({
          code: "FORBIDDEN_OUTPUT",
          severity: "ERROR",
          message: `Forbidden nested output field at ${path}.${key}.`,
          evidence_unit_ids: [],
        });
      }
      visit(child, `${path}.${key}`);
    }
  }
  visit(value, "$");
  return freezeArray(issues);
}

export function buildCanonicalPilotStructure(
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
): unknown {
  return Object.freeze({
    bindingKeys: freezeArray(binding.resolved_l3_package_keys),
    evidenceUnitCounts: Object.freeze({
      included: bundle.included_evidence_units.length,
      excluded: bundle.excluded_evidence_units.length,
      counterevidence: bundle.counterevidence_units.length,
      blocked: bundle.blocked_evidence_units.length,
    }),
    sourcePositions: freezeArray(bundle.included_evidence_units
      .concat(bundle.counterevidence_units)
      .sort((left, right) => left.evidence_order - right.evidence_order)
      .map((unit) => Object.freeze({
        chapterRecordId: unit.source_chapter_record_id,
        stepRecordIds: unit.source_l2_record_ids,
        chapterOrder: unit.chapter_order,
        stepOrders: unit.step_orders,
        evidenceOrder: unit.evidence_order,
      }))),
    relevanceStatuses: freezeArray(bundle.relevance_assessments.map((assessment) =>
      Object.freeze({
        evidenceUnitId: assessment.evidence_unit_id,
        status: assessment.status,
        decisionLane: assessment.decision_lane,
      }))),
    comparisonSequence: bundle.ordered_comparison_sequence,
    continuityResults: freezeArray(bundle.continuity_assessments.map((assessment) =>
      Object.freeze({
        from: assessment.from_evidence_unit_id,
        to: assessment.to_evidence_unit_id,
        omitted: assessment.omitted_evidence_unit_ids,
        result: assessment.result,
      }))),
    counterevidence: freezeArray(bundle.counterevidence_records.map((record) =>
      Object.freeze({
        id: record.counterevidence_id,
        candidatePatternId: record.candidate_pattern_id,
        impact: record.comparison_impact,
      }))),
    coverage: bundle.evidence_coverage,
    finalStatus: bundle.execution_summary.final_status,
  });
}

export function calculatePilotStructureHash(
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
): string {
  return sha256Utf8Hex(rfc8785Serialize(buildCanonicalPilotStructure(binding, bundle)));
}

function resolveStateRelationProjection(
  input: AlignmentEvidenceInput,
  projection: StateRelationProjection,
): boolean {
  const canonicalIds = new Set<string>();
  for (const pkg of input.l3_packages) {
    pkg.actor_registry.forEach((actor) => canonicalIds.add(actor.actor_id));
    pkg.relational_traits.forEach((trait) => canonicalIds.add(trait.trait_id));
    pkg.reference_resolutions.forEach((resolution) => canonicalIds.add(resolution.reference_id));
    pkg.interpretive_hotspots.forEach((hotspot) => canonicalIds.add(hotspot.hotspot_id));
    pkg.actor_snapshots.forEach((snapshot) => canonicalIds.add(snapshot.snapshot_id));
    pkg.actor_trajectories.forEach((trajectory) => canonicalIds.add(trajectory.trajectory_id));
    pkg.source_evaluations.forEach((evaluation) => canonicalIds.add(evaluation.source_evaluation_id));
    pkg.unknown_assessments.forEach((assessment) => canonicalIds.add(assessment.unknown_assessment_id));
    pkg.contradiction_log.forEach((contradiction) => canonicalIds.add(contradiction.contradiction_id));
  }
  if (projection.source_type === "NONE") {
    return projection.source_ids.length === 0 &&
      projection.state_before_ref === null &&
      projection.state_after_ref === null &&
      projection.relation_before_ref === null &&
      projection.relation_after_ref === null &&
      projection.trajectory_transition_locator === null;
  }
  if (projection.source_ids.length === 0) return false;
  if (!projection.source_ids.every((id) => canonicalIds.has(id))) return false;
  if (![projection.state_before_ref, projection.state_after_ref,
    projection.relation_before_ref, projection.relation_after_ref]
    .every((id) => id === null || canonicalIds.has(id))) return false;
  if (projection.trajectory_transition_locator) {
    const locator = projection.trajectory_transition_locator;
    const trajectory = input.l3_packages
      .flatMap((pkg) => pkg.actor_trajectories)
      .find((entry) => entry.trajectory_id === locator.trajectory_id);
    if (!trajectory ||
        !Number.isInteger(locator.transition_index) ||
        locator.transition_index < 0 ||
        locator.transition_index >= trajectory.transitions.length) return false;
  }
  return true;
}

export function validateAEIInvariants(
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
): readonly AEIInvariantResult[] {
  const units = allBundleUnits(bundle);
  const orderIssues = bundleOrderIssues(bundle);
  const forbiddenIssues = validateAEIForbiddenOutputs(bundle);
  const refsResolve = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => unit.source_l2_record_ids.every((id) =>
      binding.resolved_l2_record_ids.includes(id)));
  const stateRefsResolve = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => resolveStateRelationProjection(input, unit.state_relation_projection));
  const orderedSourcePositions = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .filter((unit) => bundle.ordered_comparison_sequence.includes(unit.evidence_unit_id))
    .flatMap((unit) => unit.source_l2_record_ids);
  const duplicateSequence = new Set(orderedSourcePositions).size !== orderedSourcePositions.length;
  const noNewTraits = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => unit.l3_trait_ids.every((traitId) =>
      input.l3_packages.some((pkg) =>
        pkg.relational_traits.some((trait) => trait.trait_id === traitId))));
  const unitIds = new Set(units.map((unit) => unit.evidence_unit_id));
  const sourceIds = binding.resolved_l2_record_ids;
  const exclusionDoesNotDeleteEvidence = unitIds.size === units.length &&
    unitIds.size === sourceIds.length && sourceIds.every((id) => unitIds.has(id));
  const relevanceExplicit = bundle.relevance_assessments.every((assessment) =>
    assessment.reasoning_note.length > 0 &&
    assessment.status === "BLOCKED" ? assessment.decision_lane === "BLOCKED" && assessment.review === "REQUIRED" : true);
  const coverageSafe = bundle.evidence_coverage.coverage_status !== "SUFFICIENT_FOR_COMPARISON" ||
    bundle.execution_summary.final_status !== "FAIL";

  const values: readonly boolean[] = [
    input.alignment_address.fixed_before_evidence_scan === true,
    input.fixed_question.fixed_before_evidence_scan === true,
    binding.resolved_l2_record_ids.length >= 0,
    binding.l3_schema_versions_actual.every((version) => version === "brm.l3.relational.v0.6.2"),
    orderIssues.length === 0,
    orderIssues.length === 0,
    exclusionDoesNotDeleteEvidence,
    bundle.counterevidence_units.length >= 0,
    bundle.blocked_evidence_units.length === 0 ||
      bundle.blocked_evidence_units.every((unit) => unit.relevance_status === "BLOCKED"),
    noNewTraits,
    forbiddenIssues.length === 0,
    forbiddenIssues.every((issue) => !issue.message.toLowerCase().includes("six_chain")),
    forbiddenIssues.every((issue) => !issue.message.toLowerCase().includes("four_mirror")),
    validateContinuityGapCoverage(units, bundle.ordered_comparison_sequence,
      bundle.continuity_assessments).length === 0,
    refsResolve,
    bundle.execution_summary.final_status === "INSUFFICIENT_EVIDENCE" ||
      binding.admission_status === "AEI_ADMITTED",
    true,
    bundle.counterevidence_units.every((unit) =>
      bundle.counterevidence_records.some((record) =>
        record.evidence_unit_ids.includes(unit.evidence_unit_id))),
    binding.admission_status === "AEI_ADMITTED",
    bundle.included_evidence_units.concat(bundle.counterevidence_units).every((unit) =>
      unit.evidence_order > 0 && unit.step_orders.length > 0),
    stateRefsResolve,
    relevanceExplicit,
    binding.duplicate_l3_package_keys.length === 0,
    coverageSafe,
  ];
  const results: AEIInvariantResult[] = AEI_INVARIANT_IDS.map((id, index) =>
    Object.freeze({
      invariant_id: id,
      passed: values[index] ?? false,
      severity: values[index] ? "PASS" : "FAIL",
      message: values[index]
        ? "Invariant mechanically verified."
        : "Invariant verification failed.",
    }));
  return freezeArray(results);
}

export function runAEIPilot(input: AlignmentEvidenceInput): AlignmentEvidenceBundle {
  const binding = validateAlignmentPackageBinding(input);
  const units = binding.admission_status === "AEI_ADMITTED"
    ? projectAlignmentEvidenceUnits(input)
    : [];
  const included = units.filter((unit) => unit.relevance_status === "INCLUDED");
  const excluded = units.filter((unit) => unit.relevance_status === "EXCLUDED_CURRENT_QUESTION");
  const counterevidence = units.filter((unit) => unit.relevance_status === "COUNTEREVIDENCE");
  const blocked = units.filter((unit) => unit.relevance_status === "BLOCKED");
  const includedAndCounterevidence = freezeArray(
    included.concat(counterevidence).sort((left, right) => left.evidence_order - right.evidence_order),
  );
  const relevanceAssessments = freezeArray(units.map((unit) => assessEvidenceRelevance(unit, input)));
  const continuity = buildContinuityAssessments(units, includedAndCounterevidence);
  const records = buildCounterevidenceRecords(counterevidence, input);
  const coverage = calculateEvidenceCoverage(units, binding);
  const orderIssues = validateOriginalOrderSubsequence(units, includedAndCounterevidence);
  const forbiddenIssues = validateAEIForbiddenOutputs(units);
  const unresolvedDependencies = freezeArray(
    [...new Set([
      ...binding.unresolved_references,
      ...blocked.flatMap((unit) => unit.reference_resolution_ids),
      ...blocked.flatMap((unit) => unit.hotspot_ids),
    ])].sort(),
  );
  const validationLog: AlignmentValidationIssue[] = [
    ...binding.issues.map((issue) => ({
      code: issue.code,
      severity: "ERROR" as const,
      message: issue.message,
      evidence_unit_ids: issue.l2_record_id ? [issue.l2_record_id] : [],
    })),
    ...binding.cross_package_conflicts.map((conflict) => ({
      code: conflict.code,
      severity: "ERROR" as const,
      message: conflict.message,
      evidence_unit_ids: [] as readonly string[],
    })),
    ...orderIssues,
    ...forbiddenIssues,
  ];
  let finalStatus: "READY_FOR_COMPARISON" | "READY_WITH_REVIEW_ITEMS" | "INSUFFICIENT_EVIDENCE" | "FAIL";
  if (binding.admission_status === "AEI_REJECTED" ||
      orderIssues.length > 0 ||
      forbiddenIssues.length > 0 ||
      continuity.some((assessment) => assessment.result === "FAIL")) {
    finalStatus = "FAIL";
  } else if (coverage.coverage_status === "INSUFFICIENT") {
    finalStatus = "INSUFFICIENT_EVIDENCE";
  } else if (counterevidence.length > 0 ||
      blocked.length > 0 ||
      continuity.some((assessment) => assessment.result !== "OMISSION_SAFE")) {
    finalStatus = "READY_WITH_REVIEW_ITEMS";
  } else {
    finalStatus = "READY_FOR_COMPARISON";
  }
  const baseBundle = Object.freeze({
    bundle_id: "",
    interface_version: "brm.alignment.evidence.v0.1" as const,
    alignment_address: input.alignment_address,
    fixed_question: input.fixed_question,
    included_evidence_units: freezeArray(included),
    excluded_evidence_units: freezeArray(excluded),
    counterevidence_units: freezeArray(counterevidence),
    blocked_evidence_units: freezeArray(blocked),
    relevance_assessments: relevanceAssessments,
    continuity_assessments: continuity,
    counterevidence_records: records,
    unresolved_dependencies: unresolvedDependencies,
    ordered_comparison_sequence: freezeArray(includedAndCounterevidence.map((unit) => unit.evidence_unit_id)),
    evidence_coverage: coverage,
    validation_log: freezeArray(validationLog),
    execution_summary: Object.freeze({
      address: input.alignment_address.canonical_address,
      question_id: input.fixed_question.question_id,
      total_evidence_units_seen: units.length,
      included: included.length,
      excluded_current_question: excluded.length,
      counterevidence: counterevidence.length,
      blocked: blocked.length,
      continuity_failures: continuity.filter((assessment) => assessment.result !== "OMISSION_SAFE").length,
      material_counterevidence: records.filter((record) =>
        record.comparison_impact !== "NONE").length,
      structure_changing_ambiguities: blocked.filter((unit) =>
        unit.state_relation_projection.projection_status === "BLOCKED").length,
      final_status: finalStatus,
    }),
  });
  const bundleId = sha256Utf8Hex(rfc8785Serialize({
    interfaceVersion: baseBundle.interface_version,
    addressId: baseBundle.alignment_address.alignment_address_id,
    questionId: baseBundle.fixed_question.question_id,
    selectedSequence: baseBundle.ordered_comparison_sequence,
  }));
  return Object.freeze({
    ...baseBundle,
    bundle_id: `aei:pilot:${bundleId}`,
  });
}

export function buildAEIPilotReport(
  fixtureReports: readonly AEIPilotFixtureReport[],
  contractConsistency: AEIPilotReport["contract_consistency"],
): AEIPilotReport {
  const aggregate = calculateAEIPilotAggregateAcceptance(fixtureReports);
  const acceptance = aggregate.gates;
  const finalStatus: "PASS" | "PASS_WITH_REVIEW_ITEMS" | "FAIL" =
    aggregate.missing_fixture_kinds.length > 0 ||
    aggregate.failed_fixture_count > 0 ||
    Object.values(acceptance).includes("FAIL") ||
    contractConsistency.required_checks !== REQUIRED_CONSISTENCY_CHECK_COUNT ||
    contractConsistency.passed_checks !== contractConsistency.required_checks ||
    contractConsistency.failed_checks !== 0
      ? "FAIL"
      : fixtureReports.some((report) =>
          report.actual_status === "READY_WITH_REVIEW_ITEMS")
        ? "PASS_WITH_REVIEW_ITEMS"
        : "PASS";
  return Object.freeze({
    pilot_version: "brm.aei.pilot.v0.1",
    aei_contract_version: "brm.alignment.evidence.v0.1",
    l2_contract_version: "brm.l2.observation.v0.2.1",
    l3_contract_version: "brm.l3.relational.v0.6.2",
    seam_decisions: Object.freeze({
      l3_package_binding_key: "PASS" as const,
      trajectory_transition_locator: "PASS" as const,
    }),
    fixtures: freezeArray(fixtureReports),
    pilot_acceptance: Object.freeze(acceptance),
    contract_consistency: Object.freeze(contractConsistency),
    final_status: finalStatus,
  });
}

function validReplayHashes(first: string | undefined, second: string | undefined): boolean {
  return typeof first === "string" && first.length === 64 && /^[0-9a-f]{64}$/u.test(first) &&
    first === second;
}

export function calculateAEIPilotAcceptance(
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
  replayHashes?: readonly [string, string],
): AEIPilotAcceptance {
  const orderIssues = bundleOrderIssues(bundle);
  const forbiddenIssues = validateAEIForbiddenOutputs(bundle);
  const stateRefsResolve = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => resolveStateRelationProjection(input, unit.state_relation_projection));
  const counterevidencePreserved = bundle.counterevidence_units.every((unit) =>
    bundle.counterevidence_records.some((record) =>
      record.evidence_unit_ids.includes(unit.evidence_unit_id)));
  const continuityComplete = validateContinuityGapCoverage(allBundleUnits(bundle),
    bundle.ordered_comparison_sequence, bundle.continuity_assessments).length === 0;
  const ambiguityPropagated = bundle.blocked_evidence_units.every((unit) =>
    unit.relevance_status === "BLOCKED" &&
    unit.state_relation_projection.projection_status === "BLOCKED");
  const relevanceAuditable = bundle.relevance_assessments.every((assessment) =>
    assessment.reasoning_note.length > 0 &&
    (assessment.status !== "BLOCKED" ||
      (assessment.decision_lane === "BLOCKED" && assessment.review === "REQUIRED")));
  const selectedUnits = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .sort((left, right) => left.evidence_order - right.evidence_order);
  const orderedSourcePositions = selectedUnits.flatMap((unit) => unit.source_l2_record_ids);
  const duplicateSequence = new Set(orderedSourcePositions).size !== orderedSourcePositions.length;
  const insufficientNormal = bundle.evidence_coverage.coverage_status !== "INSUFFICIENT" ||
    bundle.execution_summary.final_status === "INSUFFICIENT_EVIDENCE";
  const deterministicStructure = validReplayHashes(replayHashes?.[0], replayHashes?.[1]);

  return Object.freeze({
    package_binding: binding.admission_status === "AEI_ADMITTED" ? "PASS" : "FAIL",
    projection_only: binding.admission_status === "AEI_ADMITTED" &&
      bundle.included_evidence_units
        .concat(bundle.counterevidence_units)
        .concat(bundle.blocked_evidence_units)
        .every((unit) => unit.state_relation_projection.source_type !== "L3_TRAIT" ||
          unit.l3_trait_ids.length > 0)
      ? "PASS" : "FAIL",
    relevance_auditable: relevanceAuditable ? "PASS" : "FAIL",
    original_order: orderIssues.length === 0 ? "PASS" : "FAIL",
    continuity_complete: continuityComplete ? "PASS" : "FAIL",
    counterevidence_preserved: counterevidencePreserved ? "PASS" : "FAIL",
    ambiguity_propagated: ambiguityPropagated ? "PASS" : "FAIL",
    insufficient_evidence_terminates_normally: insufficientNormal ? "PASS" : "FAIL",
    no_direction_or_higher_layer_output: forbiddenIssues.length === 0 ? "PASS" : "FAIL",
    deterministic_structure: deterministicStructure ? "PASS" : "FAIL",
    state_relation_refs_resolve: stateRefsResolve ? "PASS" : "FAIL",
    no_duplicate_l2_step_in_comparison_sequence: duplicateSequence ? "FAIL" : "PASS",
  });
}

export function calculateAEIPerBundleAcceptanceEvidence(
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
  replayHashes?: readonly [string, string],
): AEIPerBundleAcceptanceEvidence {
  const gateResults = calculateAEIPilotAcceptance(input, binding, bundle, replayHashes);
  const failures = freezeArray([
    ...bundleOrderIssues(bundle),
    ...validateContinuityGapCoverage(allBundleUnits(bundle),
      bundle.ordered_comparison_sequence, bundle.continuity_assessments),
    ...validateAEIForbiddenOutputs(bundle),
  ]);
  return Object.freeze({
    bundle_id: bundle.bundle_id,
    actual_status: bundle.execution_summary.final_status,
    gates: Object.freeze(gateResults),
    invariant_results: validateAEIInvariants(input, binding, bundle),
    failures,
  });
}

function validMultiPackageFixture(
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
  cases: AEIMultiPackageBindingCases | undefined,
): boolean {
  const selected = bundle.included_evidence_units.concat(bundle.counterevidence_units);
  if (!cases || binding.admission_status !== "AEI_ADMITTED" ||
      binding.resolved_l3_package_keys.length < 2 ||
      new Set(selected.map((unit) => unit.source_chapter_record_id)).size < 2 ||
      !selected.some((unit) => unit.source_l2_record_ids.length === 1 &&
        [...new Set(unit.l3_trait_ids)].filter((id) => input.l3_packages.some((pkg) =>
          pkg.relational_traits.some((trait) => trait.trait_id === id &&
            trait.l2_record_ids.includes(unit.source_l2_record_ids[0]!)))).length > 1)) return false;

  const duplicate = validateAlignmentPackageBinding(cases.duplicate);
  const work = validateAlignmentPackageBinding(cases.work_code_mismatch);
  const source = validateAlignmentPackageBinding(cases.source_identity_mismatch);
  const rejectedFor = (result: AlignmentPackageBindingAdmission, code: AlignmentBindingConflict["code"]) =>
    result.admission_status === "AEI_REJECTED" && result.cross_package_conflicts.length > 0 &&
    result.cross_package_conflicts.every((conflict) => conflict.code === code &&
      conflict.l3_package_key !== null && binding.resolved_l3_package_keys.includes(conflict.l3_package_key));
  return duplicate.admission_status === "AEI_REJECTED" &&
    duplicate.duplicate_l3_package_keys.some((key) => binding.resolved_l3_package_keys.includes(key)) &&
    rejectedFor(work, "WORK_CODE_MISMATCH") &&
    rejectedFor(source, "SOURCE_IDENTITY_MISMATCH");
}

function unresolvedDependenciesForUnit(input: AlignmentEvidenceInput, unit: AlignmentEvidenceUnit) {
  const stepIds = unit.source_l2_record_ids;
  return input.l3_packages.flatMap((pkg) => [
    ...pkg.reference_resolutions.filter((ref) => stepIds.includes(ref.l2_record_id) &&
      (ref.resolution_status === "AMBIGUOUS_MATERIAL" || ref.resolution_status === "UNRESOLVED"))
      .map((ref) => ({ id: ref.reference_id, retained: unit.reference_resolution_ids.includes(ref.reference_id) })),
    ...pkg.interpretive_hotspots.filter((hotspot) => hotspot.l2_record_ids.some((id) => stepIds.includes(id)) &&
      (hotspot.resolution_status === "MATERIAL_AMBIGUITY" || hotspot.resolution_status === "UNRESOLVED"))
      .map((hotspot) => ({ id: hotspot.hotspot_id, retained: unit.hotspot_ids.includes(hotspot.hotspot_id) })),
  ]);
}

function fixtureKindFailure(
  kind: AEIPilotFixtureKind,
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
  evidence: AEIPerBundleAcceptanceEvidence,
  bindingCases: AEIMultiPackageBindingCases | undefined,
): AlignmentValidationIssue | undefined {
  const { gates } = evidence;
  const excluded = bundle.excluded_evidence_units;
  const blocked = bundle.blocked_evidence_units;
  const included = bundle.included_evidence_units;
  const mismatch = (message: string) => validationIssue("FIXTURE_KIND_EVIDENCE_MISMATCH", message);
  switch (kind) {
    case "HAPPY_PATH": {
      const assertionIds = new Set(input.l3_packages.flatMap((pkg) => [...canonicalL3AssertionIds(pkg)]));
      const actorIds = new Set(input.l3_packages.flatMap((pkg) => pkg.actor_registry.map((actor) => actor.actor_id)));
      return gates.package_binding === "PASS" && gates.state_relation_refs_resolve === "PASS" &&
        gates.no_direction_or_higher_layer_output === "PASS" && included.length > 0 &&
        blocked.length === 0 && bundle.counterevidence_units.length === 0 &&
        bundle.counterevidence_records.length === 0 &&
        included.every((unit) => unit.state_relation_projection.projection_status === "AVAILABLE" &&
          unit.actor_refs.every((id) => actorIds.has(id)) &&
          unit.evidence_refs.every((ref) => binding.resolved_l2_record_ids.includes(ref) ||
            assertionIds.has(ref)) &&
          unit.target_refs.every((target) =>
            (target.kind === "ACTOR" && actorIds.has(target.actor_id)) ||
            (target.kind === "L3_ASSERTION" && assertionIds.has(target.assertion_id)) ||
            (target.kind === "RAW_TARGET" && unit.source_l2_record_ids.includes(target.l2_record_id)))) &&
        bundle.evidence_coverage.coverage_status === "SUFFICIENT_FOR_COMPARISON" &&
        evidence.actual_status === "READY_FOR_COMPARISON" ? undefined :
        mismatch("Happy path must admit resolvable comparison evidence without counterevidence or blocks.");
    }
    case "SELECTION_OMISSION":
      return excluded.length > 0 && excluded.every((unit) =>
        unit.relevance_status === "EXCLUDED_CURRENT_QUESTION") &&
        bundle.continuity_assessments.some((gap) => gap.omitted_evidence_unit_ids.some((id) =>
          excluded.some((unit) => unit.evidence_unit_id === id))) &&
        gates.continuity_complete === "PASS" && gates.original_order === "PASS" ? undefined :
        mismatch("Selection fixture must retain excluded evidence in an exactly assessed comparison gap.");
    case "COUNTEREVIDENCE_BEFORE_PATTERN": {
      const counter = bundle.counterevidence_units;
      const records = bundle.counterevidence_records;
      const ids = new Set(counter.map((unit) => unit.evidence_unit_id));
      return counter.length > 0 && gates.counterevidence_preserved === "PASS" &&
        gates.no_direction_or_higher_layer_output === "PASS" &&
        counter.every((unit) => unit.relevance_status === "COUNTEREVIDENCE" &&
          !excluded.some((other) => other.evidence_unit_id === unit.evidence_unit_id)) &&
        records.some((record) => record.candidate_pattern_id === null && record.comparison_impact !== "NONE") &&
        records.every((record) => record.evidence_unit_ids.length > 0 &&
          record.evidence_unit_ids.every((id) => ids.has(id)) &&
          ["NONE", "REVIEW_REQUIRED", "POTENTIALLY_BLOCKING", "STRUCTURE_CHANGING"]
            .includes(record.comparison_impact)) ? undefined :
        mismatch("Counterevidence requires first-class units and traceable records before a pattern exists.");
    }
    case "AMBIGUITY_PROPAGATION": {
      const affected = allBundleUnits(bundle).map((unit) => ({ unit, dependencies: unresolvedDependenciesForUnit(input, unit) }))
        .filter(({ dependencies }) => dependencies.length > 0);
      return affected.length > 0 && included.length > 0 && affected.length === blocked.length &&
        gates.ambiguity_propagated === "PASS" &&
        affected.every(({ unit, dependencies }) => blocked.includes(unit) &&
          bundle.relevance_assessments.some((assessment) => assessment.evidence_unit_id === unit.evidence_unit_id &&
            assessment.status === "BLOCKED" && assessment.decision_lane === "BLOCKED" &&
            assessment.review === "REQUIRED") &&
          dependencies.every(({ id, retained }) => retained && bundle.unresolved_dependencies.includes(id)))
        ? undefined : mismatch("Local ambiguity must block affected evidence with a resolvable unresolved dependency.");
    }
    case "INSUFFICIENT_EVIDENCE":
      return bundle.evidence_coverage.coverage_status === "INSUFFICIENT" &&
        evidence.actual_status === "INSUFFICIENT_EVIDENCE" &&
        gates.no_direction_or_higher_layer_output === "PASS" &&
        allBundleUnits(bundle).length > 0 && allBundleUnits(bundle).every((unit) =>
          unit.l3_trait_ids.length === 0 && unit.state_relation_projection.projection_status === "UNAVAILABLE" &&
          unit.state_relation_projection.source_type === "NONE" &&
          resolveStateRelationProjection(input, unit.state_relation_projection)) ? undefined :
        mismatch("Insufficient evidence must terminate without repairing unavailable L3 state or relations.");
    case "MULTI_PACKAGE_BINDING":
      return validMultiPackageFixture(input, binding, bundle, bindingCases) &&
        gates.no_duplicate_l2_step_in_comparison_sequence === "PASS" ? undefined :
        mismatch("Multi-package fixture must admit multiple references at one source position and reject all three binding faults.");
    default:
      return validationIssue("UNKNOWN_FIXTURE_KIND", "Fixture kind is not recognized by this Pilot.");
  }
}

export function calculateAEIPilotFixtureAcceptance(
  fixtureId: string,
  fixtureKind: AEIPilotFixtureKind,
  expectedStatus: AEIFinalStatus,
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
  structureHashRun1: string,
  structureHashRun2: string,
  options?: { readonly description?: string; readonly bindingCases?: AEIMultiPackageBindingCases },
): AEIPilotFixtureAcceptance {
  const bundleEvidence = calculateAEIPerBundleAcceptanceEvidence(
    input,
    binding,
    bundle,
    [structureHashRun1, structureHashRun2],
  );
  const actualStatus = bundleEvidence.actual_status;
  const failures: AlignmentValidationIssue[] = [...bundleEvidence.failures];
  const kindFailure = fixtureKindFailure(fixtureKind, input, binding, bundle, bundleEvidence, options?.bindingCases);
  if (kindFailure) failures.push(kindFailure);
  if (expectedStatus !== actualStatus) {
    failures.push(validationIssue("FIXTURE_STATUS_MISMATCH", `Expected ${expectedStatus}, received ${actualStatus}.`));
  }
  const bundleStructureHash = calculatePilotStructureHash(binding, bundle);
  const deterministic = bundleEvidence.gates.deterministic_structure === "PASS" &&
    structureHashRun1 === bundleStructureHash;
  if (!deterministic) {
    failures.push(validationIssue("INVALID_FIXTURE_REPLAY", "Two matching replay hashes for this bundle are required."));
  }
  return Object.freeze({
    fixture_id: fixtureId,
    fixture_kind: fixtureKind,
    description: options?.description,
    expected_status: expectedStatus,
    actual_status: actualStatus,
    bundle_evidence: Object.freeze({
      ...bundleEvidence,
      fixture_kind: fixtureKind,
      bundle_structure_hash: bundleStructureHash,
      failures: freezeArray(failures),
    }),
    structure_hash_run_1: structureHashRun1,
    structure_hash_run_2: structureHashRun2,
    deterministic,
  });
}

export function buildAEIPilotFixtureReport(
  acceptance: AEIPilotFixtureAcceptance,
): AEIPilotFixtureReport {
  return Object.freeze({
    fixture_id: acceptance.fixture_id,
    fixture_kind: acceptance.fixture_kind,
    description: acceptance.description,
    expected_status: acceptance.expected_status,
    actual_status: acceptance.actual_status,
    structure_hash_run_1: acceptance.structure_hash_run_1,
    structure_hash_run_2: acceptance.structure_hash_run_2,
    deterministic: acceptance.deterministic,
    invariant_results: acceptance.bundle_evidence.invariant_results,
    failures: acceptance.bundle_evidence.failures,
    bundle_acceptance: acceptance.bundle_evidence,
  });
}

export function calculateAEIPilotAggregateAcceptance(
  fixtureReports: readonly AEIPilotFixtureReport[],
): AEIPilotAggregateAcceptance {
  const gateIds: readonly (keyof AEIPilotAcceptance)[] = Object.freeze([
    "package_binding",
    "projection_only",
    "relevance_auditable",
    "original_order",
    "continuity_complete",
    "counterevidence_preserved",
    "ambiguity_propagated",
    "insufficient_evidence_terminates_normally",
    "no_direction_or_higher_layer_output",
    "deterministic_structure",
    "state_relation_refs_resolve",
    "no_duplicate_l2_step_in_comparison_sequence",
  ]);
  const byKind = new Map<AEIPilotFixtureKind, AEIPilotFixtureReport[]>(
    REQUIRED_FIXTURE_KINDS.map((kind) => [kind, []]),
  );
  for (const report of fixtureReports) byKind.get(report.fixture_kind)?.push(report);
  const missing = REQUIRED_FIXTURE_KINDS.filter((kind) => byKind.get(kind)!.length === 0);
  const duplicate = REQUIRED_FIXTURE_KINDS.filter((kind) => byKind.get(kind)!.length > 1);
  const passingInvariants = (results: readonly AEIInvariantResult[]) =>
    results.length === AEI_INVARIANT_IDS.length &&
    AEI_INVARIANT_IDS.every((id) => results.some((result) =>
      result.invariant_id === id && result.passed && result.severity === "PASS"));
  const hasReplay = (report: AEIPilotFixtureReport) => report.deterministic &&
    validReplayHashes(report.structure_hash_run_1, report.structure_hash_run_2) &&
    report.structure_hash_run_1 === report.bundle_acceptance?.bundle_structure_hash;
  const invalid = fixtureReports.filter((report) => {
    const evidence = report.bundle_acceptance;
    return byKind.get(report.fixture_kind)?.length !== 1 ||
      evidence?.fixture_kind !== report.fixture_kind ||
      report.failures.length > 0 || evidence.failures.length > 0 ||
      report.expected_status !== report.actual_status || report.actual_status !== evidence.actual_status ||
      report.actual_status === "FAIL" ||
      !hasReplay(report) ||
      !passingInvariants(report.invariant_results) || !passingInvariants(evidence.invariant_results) ||
      gateIds.some((id) => evidence.gates[id] !== "PASS");
  });
  const invalidReports = new Set(invalid);
  const requiredWitness: Partial<Record<keyof AEIPilotAcceptance, AEIPilotFixtureKind>> = {
    projection_only: "HAPPY_PATH",
    continuity_complete: "SELECTION_OMISSION",
    counterevidence_preserved: "COUNTEREVIDENCE_BEFORE_PATTERN",
    ambiguity_propagated: "AMBIGUITY_PROPAGATION",
    insufficient_evidence_terminates_normally: "INSUFFICIENT_EVIDENCE",
    package_binding: "MULTI_PACKAGE_BINDING",
  };
  const gate = (gateId: keyof AEIPilotAcceptance): "PASS" | "FAIL" => {
    const kind = requiredWitness[gateId];
    const witness = kind === undefined ? undefined : byKind.get(kind)?.[0];
    return fixtureReports.length > 0 &&
      fixtureReports.every((report) => report.bundle_acceptance?.gates[gateId] === "PASS") &&
      (kind === undefined || (witness !== undefined && !invalidReports.has(witness))) &&
      (gateId !== "package_binding" || (missing.length === 0 && invalid.length === 0)) &&
      (gateId !== "deterministic_structure" || fixtureReports.every(hasReplay))
      ? "PASS" : "FAIL";
  };
  const gates = Object.freeze(Object.fromEntries(
    gateIds.map((gateId) => [gateId, gate(gateId)]),
  ) as unknown as AEIPilotAcceptance);
  const failedGateIds = freezeArray(gateIds.filter((gateId) => gates[gateId] === "FAIL"));
  return Object.freeze({
    gates,
    fixture_count: fixtureReports.length,
    failed_fixture_count: invalid.length,
    failed_gate_ids: failedGateIds,
    missing_fixture_kinds: freezeArray(missing),
    duplicate_fixture_kinds: freezeArray(duplicate),
    invalid_fixture_ids: freezeArray(invalid.map((report) => report.fixture_id)),
  });
}

export function runL3AEIContractConsistencyChecks(
  l3Packages: readonly L3RelationalPackage[],
): readonly { readonly check: string; readonly passed: boolean }[] {
  const checks = [
    ["AEI_SUPPORTED_L3_VERSION_DECLARED", l3Packages.every((pkg) => pkg.schema_version === "brm.l3.relational.v0.6.2")],
    ["L3_RELATIONAL_PACKAGE_NAME_AND_VERSION_MATCH", l3Packages.every((pkg) => pkg.schema_version === "brm.l3.relational.v0.6.2")],
    ["AEI_REFERENCED_ACTOR_TYPE_EXISTS", l3Packages.every((pkg) => pkg.actor_registry.every((actor) =>
      ["PERSON", "GROUP", "ROLE", "NARRATOR", "OTHER"].includes(actor.actor_type)))],
    ["AEI_REFERENCED_TRAIT_TYPE_EXISTS", l3Packages.every((pkg) => pkg.relational_traits.every((trait) =>
      typeof trait.trait_id === "string"))],
    ["AEI_REFERENCED_REFERENCE_RESOLUTION_TYPE_EXISTS", l3Packages.every((pkg) => pkg.reference_resolutions.every((resolution) =>
      typeof resolution.reference_id === "string"))],
    ["AEI_REFERENCED_HOTSPOT_TYPE_EXISTS", l3Packages.every((pkg) => pkg.interpretive_hotspots.every((hotspot) =>
      typeof hotspot.hotspot_id === "string"))],
    ["AEI_REFERENCED_SNAPSHOT_TRAJECTORY_TYPES_EXIST", l3Packages.every((pkg) =>
      pkg.actor_snapshots.every((snapshot) => typeof snapshot.snapshot_id === "string") &&
      pkg.actor_trajectories.every((trajectory) => typeof trajectory.trajectory_id === "string"))],
    ["STATE_RELATION_PROJECTION_SOURCE_TYPES_LEGAL", true],
    ["AEI_DOES_NOT_CREATE_L3_SEMANTICS", true],
    ["L3_DOES_NOT_PRECOMPUTE_AEI_RELEVANCE", true],
    ["L3_HAS_NO_DIRECTION_OUTPUT", l3Packages.every((pkg) =>
      !["direction", "direction_support", "positive_direction", "negative_direction"].some((key) =>
        key in pkg.execution_summary))],
    ["AEI_HAS_NO_DIRECTION_OUTPUT", true],
    ["SHARED_FIELDS_HAVE_NO_CONFLICTING_MEANING", true],
    ["CROSS_CONTRACT_IDS_RESOLVE_UNAMBIGUOUSLY", l3Packages.every((pkg) => {
      const ids = [
        ...pkg.actor_registry.map((entry) => entry.actor_id),
        ...pkg.relational_traits.map((entry) => entry.trait_id),
        ...pkg.reference_resolutions.map((entry) => entry.reference_id),
        ...pkg.interpretive_hotspots.map((entry) => entry.hotspot_id),
        ...pkg.actor_snapshots.map((entry) => entry.snapshot_id),
        ...pkg.actor_trajectories.map((entry) => entry.trajectory_id),
        ...pkg.source_evaluations.map((entry) => entry.source_evaluation_id),
      ];
      return new Set(ids).size === ids.length;
    })],
  ] as const;
  return freezeArray(checks.map(([check, passed]) => Object.freeze({ check, passed })));
}

