import type { L2ChapterEnvelope } from "../l2/l2ObservationTypes.js";

export const AEI_CONTRACT_VERSION = "brm.alignment.evidence.v0.1" as const;
export const AEI_PILOT_VERSION = "brm.aei.pilot.v0.1" as const;
export const L2_CONTRACT_VERSION = "brm.l2.observation.v0.2.1" as const;
export const L3_CONTRACT_VERSION = "brm.l3.relational.v0.6.2" as const;

export type AEIAdmissionStatus = "AEI_ADMITTED" | "AEI_REJECTED";
export type AEIFinalStatus =
  | "READY_FOR_COMPARISON"
  | "READY_WITH_REVIEW_ITEMS"
  | "INSUFFICIENT_EVIDENCE"
  | "FAIL";
export type AEIEvidenceStatus = "DIRECT" | "DERIVED_FROM_L3" | "MIXED" | "AMBIGUOUS" | "INSUFFICIENT";
export type AEIRelevanceStatus =
  | "INCLUDED"
  | "EXCLUDED_CURRENT_QUESTION"
  | "COUNTEREVIDENCE"
  | "BLOCKED";
export type AEIRelevanceDecisionLane = "MECHANICAL" | "CLEAR" | "INTERPRETIVE" | "BLOCKED";
export type AEIReviewRequirement = "NONE" | "RECOMMENDED" | "REQUIRED";
export type AEIStateRelationSourceType =
  | "L3_TRAIT"
  | "L3_SNAPSHOT"
  | "L3_TRAJECTORY"
  | "L3_SOURCE_EVALUATION"
  | "NONE";
export type AEIProjectionStatus = "AVAILABLE" | "PARTIAL" | "UNAVAILABLE" | "BLOCKED";
export type CounterevidenceComparisonImpact =
  | "NONE"
  | "REVIEW_REQUIRED"
  | "POTENTIALLY_BLOCKING"
  | "STRUCTURE_CHANGING";

export interface AlignmentAddress {
  readonly alignment_address_id: string;
  readonly address_type: "CHAPTER" | "CHAPTER_RANGE" | "PASSAGE" | "MAPPED_POSITION";
  readonly canonical_address: string;
  readonly source_rule_id: string | null;
  readonly source_rule_version: string | null;
  readonly fixed_before_evidence_scan: true;
  readonly notes: readonly string[];
}

export interface ApprovedChapterScope {
  readonly work_code: unknown;
  readonly book_code: unknown;
  readonly chapters: unknown;
  readonly address_type?: unknown;
  readonly book_codes?: unknown;
  readonly cross_book_scope?: unknown;
}

export type AEIAddressProjectionIssueCode =
  | "EMPTY_CHAPTER_SCOPE"
  | "NON_POSITIVE_CHAPTER"
  | "UNPARSEABLE_CHAPTER_IDENTITY"
  | "DUPLICATE_CHAPTER"
  | "NON_ASCENDING_CHAPTERS"
  | "NON_CONTIGUOUS_CHAPTERS"
  | "UNKNOWN_BOOK_CODE"
  | "AMBIGUOUS_BOOK_CODE"
  | "MISSING_STRUCTURED_SCOPE"
  | "CANONICAL_SCOPE_CONFLICT"
  | "UNSUPPORTED_CROSS_BOOK_SCOPE"
  | "UNSUPPORTED_ADDRESS_TYPE"
  | "UNSUPPORTED_WORK_CODE";

export type AEIAddressProjectionResult =
  | { readonly status: "PROJECTED"; readonly address: AlignmentAddress }
  | { readonly status: "REJECTED"; readonly code: AEIAddressProjectionIssueCode; readonly message: string };

export interface AlignmentQuestion {
  readonly question_id: string;
  readonly question_text: string;
  readonly question_domain: "SOURCE" | "CONNECTION" | "OBEDIENCE" | "SELF_GIVING" | "LIFE_OUTCOME" | "OWNERSHIP" | "CUSTOM";
  readonly question_scope: string;
  readonly fixed_before_evidence_scan: true;
  readonly allowed_observation_dimensions: readonly string[];
  readonly prohibited_expansions: readonly string[];
  readonly notes: readonly string[];
}

export interface L3TrajectoryTransitionReference {
  readonly trajectory_id: string;
  readonly transition_index: number;
}

export interface L3ActorRegistryEntry {
  readonly actor_id: string;
  readonly label: string;
  readonly actor_type: "PERSON" | "GROUP" | "ROLE" | "NARRATOR" | "OTHER";
  readonly identity_status: "DISTINCT" | "CONTEXTUAL" | "AMBIGUOUS" | "UNRESOLVED";
  readonly evidence_refs: readonly string[];
  readonly notes: readonly string[];
}

export interface L3ReferenceResolution {
  readonly reference_id: string;
  readonly l2_record_id: string;
  readonly source_range: string;
  readonly expression: string;
  readonly resolution_status: "RESOLVED_CLEAR" | "RESOLVED_CONTEXTUAL" | "AMBIGUOUS_MATERIAL" | "UNRESOLVED";
  readonly selected_referent: string | null;
  readonly semantic_impact: "NONE" | "LOW" | "MATERIAL" | "STRUCTURE_CHANGING";
  readonly decision_lane: "CLEAR" | "INTERPRETIVE" | "UNCERTAIN";
  readonly review: "NONE" | "RECOMMENDED" | "REQUIRED";
  readonly evidence_refs: readonly string[];
  readonly reasoning_note: string;
}

export interface L3InterpretiveHotspot {
  readonly hotspot_id: string;
  readonly l2_record_ids: readonly string[];
  readonly step_orders: readonly number[];
  readonly hotspot_type: string;
  readonly expression: string | null;
  readonly resolution_status: "CLEAR" | "CONTEXTUAL" | "MATERIAL_AMBIGUITY" | "UNRESOLVED";
  readonly semantic_impact: "NONE" | "LOW" | "MATERIAL" | "STRUCTURE_CHANGING";
  readonly blocked_assertion_ids: readonly string[];
  readonly review_priority: "LOW" | "MEDIUM" | "HIGH";
  readonly notes: readonly string[];
}

export interface L3RelationalTrait {
  readonly trait_id: string;
  readonly actor_id: string;
  readonly dimension: string;
  readonly value: string;
  readonly polarity: "POSITIVE" | "NEGATIVE" | "MIXED" | "CONTEXT_DEPENDENT" | "UNKNOWN";
  readonly evidence_level: "E3_EXPLICIT" | "E2_BEHAVIOR_SUPPORTED" | "E1_CONTEXTUAL_INFERENCE" | "E0_INSUFFICIENT";
  readonly confidence: "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
  readonly assertion_basis: "ACTOR_ACTION" | "ACTOR_SPEECH" | "NARRATOR_STATEMENT" | "SOURCE_EVALUATION" | "QUOTED_EVALUATION" | "L2_OBSERVATION" | "SCRIPTURE_DISAMBIGUATION" | "INFERRED" | "NONE";
  readonly provenance_class: "DIRECT" | "RULE_DERIVED" | "SEMANTIC_CLEAR" | "SEMANTIC_INFERRED" | "UNRESOLVED";
  readonly decision_lane: "CLEAR" | "INTERPRETIVE" | "UNCERTAIN";
  readonly review: "NONE" | "RECOMMENDED" | "REQUIRED";
  readonly l2_record_ids: readonly string[];
  readonly source_range: string;
  readonly evidence_refs: readonly string[];
  readonly source_evaluation_id: string | null;
  readonly depends_on_reference_ids: readonly string[];
  readonly depends_on_hotspot_ids: readonly string[];
  readonly entrustment_anchor_id: string | null;
  readonly update_operation: "ADD" | "STRENGTHEN" | "WEAKEN" | "TRANSITION" | "CONTRADICT" | "CLOSE" | "NO_UPDATE";
  readonly temporal_scope: "CURRENT_EVENT" | "CURRENT_STEP" | "CURRENT_STORY" | "CURRENT_PASSAGE";
  readonly reasoning_note: string;
}

export interface L3ActorRelationalSnapshot {
  readonly snapshot_id: string;
  readonly actor_id: string;
  readonly source_range: string;
  readonly l2_record_ids: readonly string[];
  readonly step_orders: readonly number[];
  readonly trait_ids: readonly string[];
  readonly reference_resolution_ids: readonly string[];
  readonly hotspot_ids: readonly string[];
  readonly snapshot_status: "COMPLETE" | "PARTIAL" | "NEEDS_REVIEW" | "INSUFFICIENT_EVIDENCE";
}

export interface L3TraitTransition {
  readonly transition_index?: number;
  readonly from_trait_ids?: readonly string[];
  readonly to_trait_ids?: readonly string[];
  readonly evidence_refs?: readonly string[];
  readonly reasoning_note?: string;
  readonly [key: string]: unknown;
}

export interface L3ActorTrajectory {
  readonly trajectory_id: string;
  readonly actor_id: string;
  readonly ordered_snapshot_ids: readonly string[];
  readonly transitions: readonly L3TraitTransition[];
  readonly trajectory_type: "POSITIVE" | "NEGATIVE" | "MIXED" | "RESTORATIVE" | "DEGENERATIVE" | "UNRESOLVED" | "INSUFFICIENT_EVIDENCE";
  readonly confidence: "HIGH" | "MEDIUM" | "LOW" | "UNKNOWN";
  readonly decision_lane: "CLEAR" | "INTERPRETIVE" | "UNCERTAIN";
  readonly review: "NONE" | "RECOMMENDED" | "REQUIRED";
  readonly evidence_refs: readonly string[];
  readonly hotspot_ids: readonly string[];
  readonly reasoning_note: string;
}

export interface L3SourceEvaluation {
  readonly source_evaluation_id: string;
  readonly actor_id: string;
  readonly l2_record_ids: readonly string[];
  readonly derived_trait_ids: readonly string[];
  readonly [key: string]: unknown;
}

export interface L3UnknownAssessment {
  readonly unknown_assessment_id: string;
  readonly l2_record_ids: readonly string[];
  readonly [key: string]: unknown;
}

export interface L3TraitContradiction {
  readonly contradiction_id: string;
  readonly actor_id: string;
  readonly earlier_trait_ids: readonly string[];
  readonly later_trait_ids: readonly string[];
  readonly contradiction_type: "TEMPORAL_CHANGE" | "SAME_SCOPE_CONFLICT" | "ANNOTATION_CONFLICT" | "OTHER";
  readonly evidence_refs: readonly string[];
  readonly interpretation: string;
  readonly resolution: "PRESERVE_BOTH" | "TRANSITION" | "NEEDS_REVIEW";
}

export interface L3PassageAddress {
  readonly address_type?: "CHAPTER" | "CHAPTER_RANGE" | "PASSAGE" | "MAPPED_POSITION";
  readonly canonical_address?: string;
  readonly work_code?: string;
  readonly book_code?: string;
  readonly chapters?: readonly unknown[];
  readonly source_identity_key?: string;
  readonly [key: string]: unknown;
}

export interface L3RelationalPackage {
  readonly schema_version: "brm.l3.relational.v0.6.2";
  readonly input_l2_schema_version_actual: string;
  readonly input_l2_admission_status: "ADMITTED_EXACT" | "ADMITTED_COMPATIBLE" | "REVIEW_REQUIRED" | "REJECTED";
  readonly passage_address: L3PassageAddress;
  readonly actor_registry: readonly L3ActorRegistryEntry[];
  readonly relational_traits: readonly L3RelationalTrait[];
  readonly reference_resolutions: readonly L3ReferenceResolution[];
  readonly interpretive_hotspots: readonly L3InterpretiveHotspot[];
  readonly entrustment_anchors: readonly Record<string, unknown>[];
  readonly actor_snapshots: readonly L3ActorRelationalSnapshot[];
  readonly actor_trajectories: readonly L3ActorTrajectory[];
  readonly source_evaluations: readonly L3SourceEvaluation[];
  readonly unknown_assessments: readonly L3UnknownAssessment[];
  readonly unresolved_candidates: readonly Record<string, unknown>[];
  readonly contradiction_log: readonly L3TraitContradiction[];
  readonly scripture_lookup_log: readonly Record<string, unknown>[];
  readonly validation_log: readonly Record<string, unknown>[];
  readonly protocol_issues: readonly Record<string, unknown>[];
  readonly execution_summary: Record<string, unknown>;
  readonly work_code?: string;
  readonly source_identity_key?: string;
}

export interface L3PackageBindingKeyInput {
  readonly l3_schema_version: "brm.l3.relational.v0.6.2";
  readonly input_l2_schema_version_actual: string;
  readonly passage_address_key: string;
  readonly referenced_l2_chapter_record_ids: readonly string[];
}

export interface AlignmentEvidenceInput {
  readonly interface_version: "brm.alignment.evidence.v0.1";
  readonly alignment_address: AlignmentAddress;
  readonly fixed_question: AlignmentQuestion;
  readonly l2_packages: readonly L2ChapterEnvelope[];
  readonly l3_packages: readonly L3RelationalPackage[];
  readonly higher_layer_context: null;
}

export type AlignmentTargetReference =
  | { readonly kind: "ACTOR"; readonly actor_id: string }
  | { readonly kind: "L3_ASSERTION"; readonly assertion_id: string }
  | { readonly kind: "RAW_TARGET"; readonly l2_record_id: string; readonly raw_value: string }
  | { readonly kind: "UNRESOLVED"; readonly reference_resolution_id: string | null; readonly hotspot_id: string | null };

export interface StateRelationProjection {
  readonly state_before_ref: string | null;
  readonly state_after_ref: string | null;
  readonly relation_before_ref: string | null;
  readonly relation_after_ref: string | null;
  readonly source_type: AEIStateRelationSourceType;
  readonly source_ids: readonly string[];
  readonly projection_status: AEIProjectionStatus;
  readonly trajectory_transition_locator: L3TrajectoryTransitionReference | null;
}

export interface AlignmentEvidenceUnit {
  readonly evidence_unit_id: string;
  readonly alignment_address_id: string;
  readonly question_id: string;
  readonly source_chapter_record_id: string;
  readonly source_l2_record_ids: readonly string[];
  readonly source_range_raw: string;
  readonly chapter_order: number;
  readonly step_orders: readonly number[];
  readonly evidence_order: number;
  readonly actor_refs: readonly string[];
  readonly action_observation: string | null;
  readonly target_refs: readonly AlignmentTargetReference[];
  readonly target_observation: string | null;
  readonly state_change_observation: string | null;
  readonly relation_change_observation: string | null;
  readonly state_relation_projection: StateRelationProjection;
  readonly l3_trait_ids: readonly string[];
  readonly reference_resolution_ids: readonly string[];
  readonly hotspot_ids: readonly string[];
  readonly contradiction_ids: readonly string[];
  readonly unknown_assessment_ids: readonly string[];
  readonly evidence_status: AEIEvidenceStatus;
  readonly relevance_status: AEIRelevanceStatus;
  readonly relevance_reason_codes: readonly string[];
  readonly evidence_refs: readonly string[];
  readonly notes: readonly string[];
}

export interface EvidenceRelevanceAssessment {
  readonly evidence_unit_id: string;
  readonly status: AEIRelevanceStatus;
  readonly decision_lane: AEIRelevanceDecisionLane;
  readonly review: AEIReviewRequirement;
  readonly reasoning_note: string;
  readonly evidence_refs: readonly string[];
}

export interface ContinuityAssessment {
  readonly from_evidence_unit_id: string;
  readonly to_evidence_unit_id: string;
  readonly omitted_evidence_unit_ids: readonly string[];
  readonly action_continuity: "PRESERVED" | "BROKEN" | "UNKNOWN";
  readonly target_continuity: "PRESERVED" | "BROKEN" | "UNKNOWN";
  readonly state_continuity: "PRESERVED" | "BROKEN" | "UNKNOWN";
  readonly relation_continuity: "PRESERVED" | "BROKEN" | "UNKNOWN";
  readonly result: "OMISSION_SAFE" | "READY_WITH_REVIEW_ITEMS" | "FAIL";
  readonly evidence_refs: readonly string[];
}

export interface CounterevidenceRecord {
  readonly counterevidence_id: string;
  readonly evidence_unit_ids: readonly string[];
  readonly candidate_pattern_id: string | null;
  readonly comparison_impact: CounterevidenceComparisonImpact;
  readonly l2_record_ids: readonly string[];
  readonly evidence_refs: readonly string[];
  readonly notes: readonly string[];
}

export interface EvidenceCoverage {
  readonly selected_count: number;
  readonly counterevidence_count: number;
  readonly blocked_count: number;
  readonly excluded_current_question_count: number;
  readonly has_material_counterevidence: boolean;
  readonly has_structure_changing_ambiguity: boolean;
  readonly coverage_status: "SUFFICIENT_FOR_COMPARISON" | "PARTIAL" | "INSUFFICIENT";
}

export interface AlignmentEvidenceSummary {
  readonly address: string;
  readonly question_id: string;
  readonly total_evidence_units_seen: number;
  readonly included: number;
  readonly excluded_current_question: number;
  readonly counterevidence: number;
  readonly blocked: number;
  readonly continuity_failures: number;
  readonly material_counterevidence: number;
  readonly structure_changing_ambiguities: number;
  readonly final_status: AEIFinalStatus;
}

export interface AlignmentValidationIssue {
  readonly code: string;
  readonly severity: "INFO" | "WARNING" | "ERROR";
  readonly message: string;
  readonly evidence_unit_ids: readonly string[];
}

export interface AlignmentEvidenceBundle {
  readonly bundle_id: string;
  readonly interface_version: "brm.alignment.evidence.v0.1";
  readonly alignment_address: AlignmentAddress;
  readonly fixed_question: AlignmentQuestion;
  readonly included_evidence_units: readonly AlignmentEvidenceUnit[];
  readonly excluded_evidence_units: readonly AlignmentEvidenceUnit[];
  readonly counterevidence_units: readonly AlignmentEvidenceUnit[];
  readonly blocked_evidence_units: readonly AlignmentEvidenceUnit[];
  readonly relevance_assessments: readonly EvidenceRelevanceAssessment[];
  readonly continuity_assessments: readonly ContinuityAssessment[];
  readonly counterevidence_records: readonly CounterevidenceRecord[];
  readonly unresolved_dependencies: readonly string[];
  readonly ordered_comparison_sequence: readonly string[];
  readonly evidence_coverage: EvidenceCoverage;
  readonly validation_log: readonly AlignmentValidationIssue[];
  readonly execution_summary: AlignmentEvidenceSummary;
}

export interface AlignmentBindingConflict {
  readonly code: "WORK_CODE_MISMATCH" | "SOURCE_IDENTITY_MISMATCH" | "PASSAGE_ADDRESS_MISMATCH" | "CROSS_PACKAGE_REFERENCE_CONFLICT";
  readonly message: string;
  readonly l3_package_key: string | null;
  readonly l2_package_index: number | null;
}

export interface AlignmentBindingIssue {
  readonly code: string;
  readonly message: string;
  readonly l3_package_key: string | null;
  readonly l2_record_id: string | null;
}

export interface AlignmentPackageBindingAdmission {
  readonly admission_status: AEIAdmissionStatus;
  readonly l2_schema_versions_actual: readonly string[];
  readonly l3_schema_versions_actual: readonly string[];
  readonly resolved_l2_record_ids: readonly string[];
  readonly resolved_l3_package_keys: readonly string[];
  readonly work_codes: readonly string[];
  readonly source_identity_keys: readonly string[];
  readonly duplicate_l2_references: readonly string[];
  readonly duplicate_l3_package_keys: readonly string[];
  readonly unresolved_references: readonly string[];
  readonly cross_package_conflicts: readonly AlignmentBindingConflict[];
  readonly issues: readonly AlignmentBindingIssue[];
}

export interface AEIInvariantResult {
  readonly invariant_id: string;
  readonly passed: boolean;
  readonly severity: "FAIL" | "REVIEW" | "PASS";
  readonly message: string;
}

export interface AEIPilotAcceptance {
  readonly package_binding: "PASS" | "FAIL";
  readonly projection_only: "PASS" | "FAIL";
  readonly relevance_auditable: "PASS" | "FAIL";
  readonly original_order: "PASS" | "FAIL";
  readonly continuity_complete: "PASS" | "FAIL";
  readonly counterevidence_preserved: "PASS" | "FAIL";
  readonly ambiguity_propagated: "PASS" | "FAIL";
  readonly insufficient_evidence_terminates_normally: "PASS" | "FAIL";
  readonly no_direction_or_higher_layer_output: "PASS" | "FAIL";
  readonly deterministic_structure: "PASS" | "FAIL";
  readonly state_relation_refs_resolve: "PASS" | "FAIL";
  readonly no_duplicate_l2_step_in_comparison_sequence: "PASS" | "FAIL";
}

export interface AEIPerBundleAcceptanceEvidence {
  readonly bundle_id: string;
  readonly actual_status: AEIFinalStatus;
  readonly gates: AEIPilotAcceptance;
  readonly invariant_results: readonly AEIInvariantResult[];
  readonly failures: readonly AlignmentValidationIssue[];
}

export type AEIPilotFixtureKind =
  | "HAPPY_PATH"
  | "SELECTION_OMISSION"
  | "COUNTEREVIDENCE_BEFORE_PATTERN"
  | "AMBIGUITY_PROPAGATION"
  | "INSUFFICIENT_EVIDENCE"
  | "MULTI_PACKAGE_BINDING";

export interface AEIMultiPackageBindingCases {
  readonly duplicate: AlignmentEvidenceInput;
  readonly work_code_mismatch: AlignmentEvidenceInput;
  readonly source_identity_mismatch: AlignmentEvidenceInput;
}

interface AEIPilotFixtureEvidence extends AEIPerBundleAcceptanceEvidence {
  readonly fixture_kind: AEIPilotFixtureKind;
  readonly bundle_structure_hash: string;
}

export interface AEIPilotFixtureAcceptance {
  readonly fixture_id: string;
  readonly fixture_kind: AEIPilotFixtureKind;
  readonly description?: string;
  readonly expected_status: AEIFinalStatus;
  readonly actual_status: AEIFinalStatus;
  readonly bundle_evidence: AEIPilotFixtureEvidence;
  readonly structure_hash_run_1: string;
  readonly structure_hash_run_2: string;
  readonly deterministic: boolean;
}

export interface AEIPilotAggregateAcceptance {
  readonly gates: AEIPilotAcceptance;
  readonly fixture_count: number;
  readonly failed_fixture_count: number;
  readonly failed_gate_ids: readonly (keyof AEIPilotAcceptance)[];
  readonly missing_fixture_kinds: readonly AEIPilotFixtureKind[];
  readonly duplicate_fixture_kinds: readonly AEIPilotFixtureKind[];
  readonly invalid_fixture_ids: readonly string[];
}

export type AEIBundleAcceptanceEvidence = AEIPerBundleAcceptanceEvidence;
export type AEIFixtureAcceptanceResult = AEIPilotFixtureAcceptance;
export type AEIPilotAggregateResult = AEIPilotAggregateAcceptance;

export interface AEIPilotFixtureReport {
  readonly fixture_id: string;
  readonly fixture_kind: AEIPilotFixtureKind;
  readonly description?: string;
  readonly expected_status: AEIFinalStatus;
  readonly actual_status: AEIFinalStatus;
  readonly structure_hash_run_1: string;
  readonly structure_hash_run_2: string;
  readonly deterministic: boolean;
  readonly invariant_results: readonly AEIInvariantResult[];
  readonly failures: readonly AlignmentValidationIssue[];
  readonly bundle_acceptance: AEIPilotFixtureEvidence;
}

export interface AEIPilotReport {
  readonly pilot_version: string;
  readonly aei_contract_version: string;
  readonly l2_contract_version: string;
  readonly l3_contract_version: string;
  readonly seam_decisions: {
    readonly l3_package_binding_key: "PASS" | "FAIL";
    readonly trajectory_transition_locator: "PASS" | "FAIL";
  };
  readonly fixtures: readonly AEIPilotFixtureReport[];
  readonly pilot_acceptance: AEIPilotAcceptance;
  readonly contract_consistency: {
    readonly required_checks: number;
    readonly passed_checks: number;
    readonly failed_checks: number;
  };
  readonly final_status: "PASS" | "PASS_WITH_REVIEW_ITEMS" | "FAIL";
}
