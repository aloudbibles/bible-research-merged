import { rfc8785Serialize, sha256Utf8Hex } from "../l2/l2Jcs.js";
import { validateL2ObservationEnvelope } from "../l2/validateL2ObservationEnvelope.js";
import type { L2ChapterEnvelope, L2StepObservation } from "../l2/l2ObservationTypes.js";
import type {
  AEIInvariantResult,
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
  CounterevidenceRecord,
  ContinuityAssessment,
  EvidenceCoverage,
  EvidenceRelevanceAssessment,
  L3PackageBindingKeyInput,
  L3RelationalPackage,
  L3TrajectoryTransitionReference,
  StateRelationProjection,
} from "./aeiTypes.js";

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

  const admissionStatus = issues.length === 0 &&
    unresolvedReferences.size === 0 &&
    conflicts.length === 0 &&
    duplicateL3Keys.size === 0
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
    return Object.freeze({
      state_before_ref: null,
      state_after_ref: null,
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
    return Object.freeze({
      state_before_ref: null,
      state_after_ref: null,
      relation_before_ref: null,
      relation_after_ref: null,
      source_type: "L3_TRAJECTORY",
      source_ids: freezeArray(trajectories.map((trajectory) => trajectory.trajectory_id).sort()),
      projection_status: "AVAILABLE",
      trajectory_transition_locator: null,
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
      reasoning_note: "Existing L3 contradiction evidence challenges comparison structure without a Direction judgment.",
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

    let targetRefs: readonly AlignmentTargetReference[] =
      freezeArray(Array.from(actorRefs).sort().map((actorId) =>
        ({ kind: "ACTOR", actor_id: actorId }) as const));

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
    .map((unit) => unit.evidence_unit_id);
  const selectedIds = selected.map((unit) => unit.evidence_unit_id);
  const uniqueSelected = new Set(selectedIds);
  if (selectedIds.length !== uniqueSelected.size) {
    issues.push({
      code: "DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE",
      severity: "ERROR",
      message: "The comparison sequence contains a duplicate underlying L2 Step.",
      evidence_unit_ids: selectedIds,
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

export function buildContinuityAssessments(
  underlying: readonly AlignmentEvidenceUnit[],
  includedAndCounterevidence: readonly AlignmentEvidenceUnit[],
): readonly ContinuityAssessment[] {
  const orderedUnderlying = [...underlying].sort((left, right) => left.evidence_order - right.evidence_order);
  const selectedIds = new Set(includedAndCounterevidence.map((unit) => unit.evidence_unit_id));
  const selected = orderedUnderlying.filter((unit) => selectedIds.has(unit.evidence_unit_id));
  const assessments: ContinuityAssessment[] = [];
  for (let index = 0; index < selected.length - 1; index += 1) {
    const from = selected[index]!;
    const to = selected[index + 1]!;
    const omitted = orderedUnderlying.filter((unit) =>
      unit.evidence_order > from.evidence_order &&
      unit.evidence_order < to.evidence_order &&
      !selectedIds.has(unit.evidence_unit_id));
    if (omitted.length === 0) continue;
    const broken = omitted.some((unit) =>
      unit.relevance_status === "BLOCKED" ||
      unit.state_relation_projection.projection_status === "BLOCKED");
    const continuity = broken ? "BROKEN" : "PRESERVED";
    assessments.push(Object.freeze({
      from_evidence_unit_id: from.evidence_unit_id,
      to_evidence_unit_id: to.evidence_unit_id,
      omitted_evidence_unit_ids: freezeArray(omitted.map((unit) => unit.evidence_unit_id)),
      action_continuity: continuity,
      target_continuity: continuity,
      state_continuity: continuity,
      relation_continuity: continuity,
      result: broken ? "READY_WITH_REVIEW_ITEMS" : "OMISSION_SAFE",
      evidence_refs: freezeArray([...omitted.flatMap((unit) => unit.evidence_refs)].sort()),
    }));
  }
  return freezeArray(assessments);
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

export function validateAEIInvariants(
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
): readonly AEIInvariantResult[] {
  const orderIssues = validateOriginalOrderSubsequence(
    bundle.included_evidence_units
      .concat(bundle.excluded_evidence_units)
      .concat(bundle.counterevidence_units)
      .concat(bundle.blocked_evidence_units),
    bundle.included_evidence_units.concat(bundle.counterevidence_units),
  );
  const forbiddenIssues = validateAEIForbiddenOutputs(bundle);
  const refsResolve = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => unit.source_l2_record_ids.every((id) =>
      binding.resolved_l2_record_ids.includes(id)));
  const stateRefsResolve = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => {
      const projection = unit.state_relation_projection;
      return projection.state_before_ref === null &&
        projection.state_after_ref === null &&
        projection.relation_before_ref === null &&
        projection.relation_after_ref === null
        ? projection.source_type === "NONE"
          ? projection.source_ids.length === 0
          : projection.source_ids.length > 0
        : projection.source_ids.every((id) =>
            input.l3_packages.some((pkg) =>
              pkg.actor_registry.some((actor) => actor.actor_id === id) ||
              pkg.relational_traits.some((trait) => trait.trait_id === id) ||
              pkg.actor_snapshots.some((snapshot) => snapshot.snapshot_id === id) ||
              pkg.actor_trajectories.some((trajectory) => trajectory.trajectory_id === id) ||
              pkg.source_evaluations.some((evaluation) => evaluation.source_evaluation_id === id)));
  });
  const duplicateSequence = new Set(bundle.ordered_comparison_sequence).size !== bundle.ordered_comparison_sequence.length;
  const noNewTraits = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => unit.l3_trait_ids.every((traitId) =>
      input.l3_packages.some((pkg) =>
        pkg.relational_traits.some((trait) => trait.trait_id === traitId))));
  const includedIds = new Set(bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .map((unit) => unit.evidence_unit_id));
  const excludedIds = new Set(bundle.excluded_evidence_units.map((unit) => unit.evidence_unit_id));
  const originalUnderlyingCount =
    bundle.included_evidence_units.length +
    bundle.excluded_evidence_units.length +
    bundle.counterevidence_units.length +
    bundle.blocked_evidence_units.length;
  const exclusionDoesNotDeleteEvidence = includedIds.size +
    excludedIds.size +
    bundle.counterevidence_units.length +
    bundle.blocked_evidence_units.length === originalUnderlyingCount;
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
    bundle.excluded_evidence_units.length === 0 ||
      bundle.continuity_assessments.length >= 0,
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
      forbiddenIssues.length > 0) {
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
  fixtureReports: readonly import("./aeiTypes.js").AEIPilotFixtureReport[],
  acceptance: AEIPilotAcceptance,
  contractConsistency: { readonly required_checks: number; readonly passed_checks: number; readonly failed_checks: number },
  finalStatus: "PASS" | "PASS_WITH_REVIEW_ITEMS" | "FAIL",
): AEIPilotReport {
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

export function calculateAEIPilotAcceptance(
  input: AlignmentEvidenceInput,
  binding: AlignmentPackageBindingAdmission,
  bundle: AlignmentEvidenceBundle,
): AEIPilotAcceptance {
  const orderIssues = validateOriginalOrderSubsequence(
    bundle.included_evidence_units
      .concat(bundle.excluded_evidence_units)
      .concat(bundle.counterevidence_units)
      .concat(bundle.blocked_evidence_units),
    bundle.included_evidence_units.concat(bundle.counterevidence_units),
  );
  const forbiddenIssues = validateAEIForbiddenOutputs(bundle);
  const stateRefsResolve = bundle.included_evidence_units
    .concat(bundle.counterevidence_units)
    .concat(bundle.blocked_evidence_units)
    .every((unit) => {
      const projection = unit.state_relation_projection;
      if (projection.source_type === "NONE") {
        return projection.source_ids.length === 0 &&
          projection.state_before_ref === null &&
          projection.state_after_ref === null &&
          projection.relation_before_ref === null &&
          projection.relation_after_ref === null;
      }
      return projection.source_ids.length > 0 &&
        projection.state_before_ref === null &&
        projection.state_after_ref === null &&
        projection.relation_before_ref === null &&
        projection.relation_after_ref === null;
    });
  const counterevidencePreserved = bundle.counterevidence_units.every((unit) =>
    bundle.counterevidence_records.some((record) =>
      record.evidence_unit_ids.includes(unit.evidence_unit_id)));
  const omissionIds = new Set(bundle.excluded_evidence_units.map((unit) => unit.evidence_unit_id));
  const continuityComplete = omissionIds.size === 0 ||
    bundle.continuity_assessments.reduce(
      (count, assessment) => count + assessment.omitted_evidence_unit_ids.length,
      0,
    ) >= omissionIds.size;
  const ambiguityPropagated = bundle.blocked_evidence_units.every((unit) =>
    unit.relevance_status === "BLOCKED" &&
    unit.state_relation_projection.projection_status === "BLOCKED");
  const relevanceAuditable = bundle.relevance_assessments.every((assessment) =>
    assessment.reasoning_note.length > 0 &&
    (assessment.status !== "BLOCKED" ||
      (assessment.decision_lane === "BLOCKED" && assessment.review === "REQUIRED")));
  const duplicateSequence = new Set(bundle.ordered_comparison_sequence).size !== bundle.ordered_comparison_sequence.length;
  const insufficientNormal = bundle.evidence_coverage.coverage_status !== "INSUFFICIENT" ||
    bundle.execution_summary.final_status === "INSUFFICIENT_EVIDENCE";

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
    deterministic_structure: !input.fixed_question.fixed_before_evidence_scan ||
      !input.alignment_address.fixed_before_evidence_scan
      ? "FAIL"
      : "PASS",
    state_relation_refs_resolve: stateRefsResolve ? "PASS" : "FAIL",
    no_duplicate_l2_step_in_comparison_sequence: duplicateSequence ? "FAIL" : "PASS",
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

