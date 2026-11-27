# BRM Alignment Evidence Interface v0.1 Complete Draft

## Document Control

- **Contract ID:** `brm.alignment.evidence.v0.1`
- **Document status:** `COMPLETE_DRAFT`
- **Canonical filename:** `BRM_Alignment_Evidence_Interface_v0.1_Complete_Draft.md`
- **Validated upstream contracts:**
  - `brm.l2.observation.v0.2.1`
  - `brm.l3.relational.v0.6.2`
- **Implementation scope:** `ALIGNMENT_EVIDENCE_INTERFACE_ONLY`
- **Pilot status:** `VALIDATED`
- **Freeze status:** `NOT_YET_FROZEN`
- **Direction implementation:** `NOT_AUTHORIZED`

---

## 0. Status and authority

This document is the integrated Complete Draft of:

```text
BRM Alignment Evidence Interface v0.1
```

It integrates:

- the original AEI v0.1 Draft;
- the Review Candidate revisions;
- the two Pre-Pilot seam decisions;
- the validated AEI-only Pilot behavior;
- the final fixture, invariant and acceptance rules.

This document contains one authoritative definition of each AEI type, field, status, invariant and validation rule.

No trailing revision block overrides an earlier definition.

The earlier Review Candidate remains historical validation evidence until this Complete Draft passes freeze review. It is not a second concurrent source of normative definitions.

```text
COMPLETE_DRAFT != FROZEN_COMPLETE
```

---

## 1. Purpose

AEI answers:

> 在固定地址和固定问题下，下一层可以安全比较哪些关系证据？

AEI does not answer:

> 这些证据朝什么方向？

AEI receives validated L2 evidence and admitted L3 relational semantics, then performs bounded:

- package binding;
- evidence projection;
- fixed-question relevance assessment;
- original-order selection;
- omission-continuity assessment;
- counterevidence preservation;
- ambiguity propagation;
- structural coverage assessment;
- evidence packaging.

The canonical semantic output of this interface is:

```text
AlignmentEvidenceBundle
```

Core boundary rules:

> **AEI may project existing L3 semantics. AEI may not create missing L3 semantics.**

> **AEI has no narrative-ordering authority.**

---

## 2. Architectural position

```text
SOURCE ARTIFACT
      ↓
NORMALIZATION
      ↓
L2 EVIDENCE PRESERVATION
      ↓
L2 STRUCTURAL READINESS
      ↓
L3 RELATIONAL SEMANTIC EXTRACTION
      ↓
AEI EVIDENCE PROJECTION AND SELECTION
      ↓
DIRECTION / CHAIN COMPARISON
      ↓
HIGHER CORRESPONDENCE
```

### 2.1 L2 owns

- raw-instance identity;
- Chapter and Step identity;
- Chapter and Step order;
- raw observations;
- `source_range_raw`;
- source and parser provenance;
- `transform.status`.

### 2.2 L3 owns

- `ActorRegistry`;
- `ReferenceResolution`;
- `RelationalTrait`;
- `InterpretiveHotspot`;
- `EntrustmentAnchor`;
- `SourceEvaluation`;
- `Snapshot`;
- `Trajectory`;
- `Contradiction`;
- UNKNOWN and unresolved semantic objects.

### 2.3 AEI owns

- L2/L3 package binding;
- fixed-address enforcement;
- fixed-question enforcement;
- evidence projection;
- typed target references;
- relevance assessment;
- original-order subsequence selection;
- continuity assessment;
- counterevidence packaging;
- ambiguity propagation;
- coverage readiness;
- `AlignmentEvidenceBundle`.

### 2.4 Direction owns

- action-chain comparison;
- support and conflict judgment;
- direction judgment;
- six-chain classification;
- four-mirror selection;
- mapped-position judgment;
- higher correspondence.

---

## 3. Normative dependencies

AEI normatively depends on:

- **BRM L2 Observation Contract:** `brm.l2.observation.v0.2.1`
- **BRM L3 Relational Semantic Contract:** `brm.l3.relational.v0.6.2`

AEI does not supersede either upstream contract.

### 3.1 Ownership matrix

| Content | Authoritative layer |
|---|---|
| L2 Record ID | L2 |
| L2 raw observations | L2 |
| L2 source address and provenance | L2 |
| Actor, Trait, Snapshot and Trajectory | L3 |
| L2/L3 package binding | AEI |
| Fixed address and question | AEI input contract |
| Relevance status | AEI |
| Original-order comparison sequence | AEI |
| Continuity assessment | AEI |
| Counterevidence packaging | AEI |
| Direction, support and conflict judgment | Future Direction Contract |
| Six-chain, four-mirror and higher correspondence | Separate higher-layer contracts |

---

## 4. Core principles

### AEI-PRINCIPLE-01 ADDRESS_BEFORE_SELECTION

`AlignmentAddress` must be fixed before evidence selection.

### AEI-PRINCIPLE-02 QUESTION_BEFORE_RELEVANCE

`AlignmentQuestion` must be fixed before relevance assessment.

### AEI-PRINCIPLE-03 PROJECTION_NOT_CREATION

AEI may project existing L3 semantics. AEI may not create missing L3 semantics.

### AEI-PRINCIPLE-04 ORIGINAL_ORDER

Filtering may produce an original-order subsequence. Filtering may not produce a new narrative ordering.

### AEI-PRINCIPLE-05 COUNTEREVIDENCE_FIRST_CLASS

Counterevidence must remain explicitly visible.

### AEI-PRINCIPLE-06 AMBIGUITY_PROPAGATES

Material L3 ambiguity must not be silently resolved by AEI.

### AEI-PRINCIPLE-07 INSUFFICIENT_EVIDENCE_ALLOWED

`INSUFFICIENT_EVIDENCE` is a valid terminal result.

### AEI-PRINCIPLE-08 COVERAGE_IS_NOT_SUPPORT

Comparison readiness is not Direction support.

---

## 5. Fixed AlignmentAddress contract

### 5.1 Type

```ts
interface AlignmentAddress {
  readonly alignment_address_id: string;
  readonly address_type:
    | "CHAPTER"
    | "CHAPTER_RANGE"
    | "PASSAGE"
    | "MAPPED_POSITION";
  readonly canonical_address: string;
  readonly source_rule_id: string | null;
  readonly source_rule_version: string | null;
  readonly fixed_before_evidence_scan: true;
  readonly notes: readonly string[];
}
```

### 5.2 Rules

- The address must be frozen before evidence scanning.
- The address must not be changed in response to later evidence.
- L3 package passage scope must be checked mechanically against the address.
- The address must bind WorkCode and source identity.
- Semantic similarity must not extend the address scope.

### 5.3 Address-key status

```text
PILOT_MECHANICAL_REPRESENTATION:
FROZEN_FOR_V0.1

GENERAL_CROSS_PRODUCT_ADDRESS_IDENTITY:
NOT_DEFINED_BY_THIS_CONTRACT
```

---

## 6. Fixed AlignmentQuestion contract

```ts
interface AlignmentQuestion {
  readonly question_id: string;
  readonly question_text: string;
  readonly question_domain:
    | "SOURCE"
    | "CONNECTION"
    | "OBEDIENCE"
    | "SELF_GIVING"
    | "LIFE_OUTCOME"
    | "OWNERSHIP"
    | "CUSTOM";
  readonly question_scope: string;
  readonly fixed_before_evidence_scan: true;
  readonly allowed_observation_dimensions: readonly string[];
  readonly prohibited_expansions: readonly string[];
  readonly notes: readonly string[];
}
```

Rules:

- The question must be frozen before relevance assessment.
- The question must not be rewritten merely to obtain sufficient evidence.
- Relevance must be assessed only against the fixed question.
- Insufficient evidence must terminate as `INSUFFICIENT_EVIDENCE`.
- AEI must not widen the question scope to enter Direction processing.

---

## 7. Input contract

```ts
interface AlignmentEvidenceInput {
  readonly alignment_address: AlignmentAddress;
  readonly fixed_question: AlignmentQuestion;
  readonly l2_packages: readonly L2ChapterEnvelope[];
  readonly l3_packages: readonly L3RelationalPackage[];
}
```

### 7.1 Required upstream validation

Inputs must already have passed:

- L2 Schema validation;
- L2 structural readiness;
- L3 `L2CompatibilityAdmission`;
- L3 package validation.

### 7.2 AEI fail-closed protection

AEI must independently validate:

- package references;
- supported versions;
- address scope;
- WorkCode compatibility;
- source identity compatibility;
- ID uniqueness;
- cross-package binding.

Semantic extractability must not be treated as structural readiness.

---

## 8. Package Binding Admission

### 8.1 Admission status

```ts
type AEIAdmissionStatus =
  | "AEI_ADMITTED"
  | "AEI_REJECTED";
```

### 8.2 Result

```ts
interface AlignmentPackageBindingAdmission {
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
  readonly cross_package_conflicts:
    readonly AlignmentBindingConflict[];
  readonly issues: readonly AlignmentBindingIssue[];
}

interface AlignmentBindingConflict {
  readonly code:
    | "WORK_CODE_MISMATCH"
    | "SOURCE_IDENTITY_MISMATCH"
    | "PASSAGE_ADDRESS_MISMATCH"
    | "CROSS_PACKAGE_REFERENCE_CONFLICT";
  readonly message: string;
  readonly l3_package_key: string | null;
  readonly l2_package_index: number | null;
}

interface AlignmentBindingIssue {
  readonly code: string;
  readonly message: string;
  readonly l3_package_key: string | null;
  readonly l2_record_id: string | null;
}
```

### 8.3 Required checks

- Every L3-referenced L2 Step ID must exist.
- Chapter IDs and Step IDs must not be interchanged.
- L3 passage scope must fall inside the fixed address.
- WorkCode must match.
- Source identity must match.
- L3 package binding keys must be unique.
- Cross-package references must resolve unambiguously.
- Labels and semantic similarity must not repair identity.
- One L2 Step must occupy one source position.
- Multiple L3 references must not duplicate the Step in the comparison sequence.

Invalid binding must be rejected before evidence-unit construction.

---

## 9. L3 package binding key

### 9.1 Input

```ts
interface L3PackageBindingKeyInput {
  readonly l3_schema_version:
    "brm.l3.relational.v0.6.2";
  readonly input_l2_schema_version_actual: string;
  readonly passage_address_key: string;
  readonly referenced_l2_chapter_record_ids: readonly string[];
}
```

### 9.2 Recipe

```text
l3_package_binding_key =
SHA-256(
  UTF8(
    RFC8785_JCS({
      l3_schema_version,
      input_l2_schema_version_actual,
      passage_address_key,
      referenced_l2_chapter_record_ids
    })
  )
)
```

Before canonicalization:

- deduplicate referenced Chapter IDs;
- order Chapter IDs by admitted L2 canonical local Chapter order;
- do not sort by display label or semantic importance;
- do not include timestamps, execution IDs, random values or environment state.

### 9.3 Boundary

```text
KEY_ROLE:
AEI_BINDING_IDENTITY

WRITTEN_BACK_TO_L3:
NO

L3_SEMANTIC_IDENTITY:
NO

BUNDLE_SEMANTIC_IDENTITY:
NO
```

The recipe is deterministic for binding validation. The resulting key is not a semantic identity.

---

## 10. Source-position ledger and order authority

```text
L2 canonical local Chapter order
        ↓
L2 step_order
        ↓
AEI evidence_order
        ↓
ordered_comparison_sequence
```

```ts
interface AEISourcePosition {
  readonly chapter_record_id: string;
  readonly chapter_order: number;
  readonly step_record_id: string;
  readonly step_order: number;
}
```

Rules:

- One L2 Step occupies exactly one source position.
- Multiple L3 objects may reference the same source position.
- Multiple L3 references must not duplicate a Step in the selected sequence.
- `evidence_order` must be derived mechanically.
- Same-position tie-breaking may use only a frozen stable ID.
- Semantic or theological importance must not affect order.
- AEI has no narrative-ordering authority.

---

## 11. Typed target references

```ts
type AlignmentTargetReference =
  | {
      readonly kind: "ACTOR";
      readonly actor_id: string;
    }
  | {
      readonly kind: "L3_ASSERTION";
      readonly assertion_id: string;
    }
  | {
      readonly kind: "RAW_TARGET";
      readonly l2_record_id: string;
      readonly raw_value: string;
    }
  | {
      readonly kind: "UNRESOLVED";
      readonly reference_resolution_id: string | null;
      readonly hotspot_id: string | null;
    };
```

Rules:

- `ACTOR` must resolve to `actor_registry`.
- `L3_ASSERTION` must resolve to an existing canonical L3 object.
- `RAW_TARGET` remains raw evidence and is not a resolved semantic identity.
- `UNRESOLVED` must remain unresolved and expose its dependencies.

---

## 12. State and relation projection

### 12.1 Source types

```ts
type StateRelationProjectionSourceType =
  | "L3_TRAIT"
  | "L3_SNAPSHOT"
  | "L3_TRAJECTORY"
  | "L3_SOURCE_EVALUATION"
  | "NONE";
```

`L3_TRANSITION` is not a legal independent source type.

### 12.2 Projection

```ts
interface StateRelationProjection {
  readonly state_before_ref: string | null;
  readonly state_after_ref: string | null;
  readonly relation_before_ref: string | null;
  readonly relation_after_ref: string | null;

  readonly source_type:
    StateRelationProjectionSourceType;

  readonly source_ids: readonly string[];

  readonly transition_locator:
    L3TrajectoryTransitionReference | null;

  readonly projection_status:
    | "AVAILABLE"
    | "PARTIAL"
    | "UNAVAILABLE"
    | "BLOCKED";
}
```

### 12.3 Rules

```text
L3 did not assert it
        ↓
AEI does not have it
```

- Every non-null ref must resolve to an existing L3 object.
- `source_type = NONE` requires null refs and empty `source_ids`.
- `UNAVAILABLE` means L3 did not supply the semantic object.
- `BLOCKED` must trace to an unresolved dependency.
- AEI must not reread L2 raw observations to invent before/after semantics.
- `SourceEvaluation` must not be converted into motive or Direction output.

---

## 13. Trajectory transition locator

```ts
interface L3TrajectoryTransitionReference {
  readonly trajectory_id: string;
  readonly transition_index: number;
}
```

Validation:

```text
trajectory_id resolves
AND transition_index is an integer
AND transition_index >= 0
AND transition_index < trajectory.transitions.length
```

Rules:

- `transition_index` is an array locator, not a semantic ID.
- The original transition-array order must be preserved.
- AEI must not create `transition_id`.
- The locator must not be wrapped as a fictional L3 identity.
- AEI must not locate transitions by semantic similarity.

---

## 14. AlignmentEvidenceUnit

```ts
interface AlignmentEvidenceUnit {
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

  readonly evidence_status:
    | "DIRECT"
    | "DERIVED_FROM_L3"
    | "MIXED"
    | "AMBIGUOUS"
    | "INSUFFICIENT";

  readonly relevance_status:
    | "INCLUDED"
    | "EXCLUDED_CURRENT_QUESTION"
    | "COUNTEREVIDENCE"
    | "BLOCKED";

  readonly relevance_reason_codes: readonly string[];
  readonly evidence_refs: readonly string[];
  readonly notes: readonly string[];
}
```

This is the only normative `AlignmentEvidenceUnit` definition in this document.

---

## 15. Relevance assessment

### 15.1 Relevance status

```ts
type AEIRelevanceStatus =
  | "INCLUDED"
  | "EXCLUDED_CURRENT_QUESTION"
  | "COUNTEREVIDENCE"
  | "BLOCKED";
```

### 15.2 Decision lane

```ts
type AEIRelevanceDecisionLane =
  | "MECHANICAL"
  | "CLEAR"
  | "INTERPRETIVE"
  | "BLOCKED";
```

### 15.3 Review requirement

```ts
type AEIReviewRequirement =
  | "NONE"
  | "RECOMMENDED"
  | "REQUIRED";
```

```ts
interface EvidenceRelevanceAssessment {
  readonly evidence_unit_id: string;
  readonly status: AEIRelevanceStatus;
  readonly decision_lane: AEIRelevanceDecisionLane;
  readonly review: AEIReviewRequirement;
  readonly reasoning_note: string;
  readonly evidence_refs: readonly string[];
}
```

Minimum mapping:

```text
MECHANICAL   → NONE
CLEAR        → NONE | RECOMMENDED
INTERPRETIVE → RECOMMENDED | REQUIRED
BLOCKED      → REQUIRED
```

Rules:

- `INTERPRETIVE` must cite evidence.
- Material ambiguity must not be labeled `CLEAR`.
- `BLOCKED` lane requires `relevance_status = BLOCKED`.
- An empty or generic “not relevant” statement is insufficient for exclusion.
- Hidden interpretation that materially changes selection is a layer violation.

---

## 16. Evidence-classification semantics

### 16.1 INCLUDED

Evidence selected for the current fixed question and eligible for the ordered comparison sequence.

### 16.2 EXCLUDED_CURRENT_QUESTION

Evidence not selected for the current question. Exclusion does not mean the evidence is wrong, valueless or permanently irrelevant. Excluded evidence remains in the Bundle.

### 16.3 COUNTEREVIDENCE

Counterevidence is first-class evidence. Counterevidence must not be absorbed into ordinary exclusion. Counterevidence may be identified before a candidate pattern exists. Counterevidence is not a negative Direction judgment.

### 16.4 BLOCKED

Evidence whose safe use is blocked by material ambiguity or an unresolved dependency. Local blocked evidence does not automatically fail the whole Bundle when sufficient unaffected structure remains.

---

## 17. Counterevidence record

```ts
type CounterevidenceComparisonImpact =
  | "NONE"
  | "REVIEW_REQUIRED"
  | "POTENTIALLY_BLOCKING"
  | "STRUCTURE_CHANGING";
```

```ts
interface CounterevidenceRecord {
  readonly counterevidence_id: string;
  readonly evidence_unit_ids: readonly string[];
  readonly candidate_pattern_id: string | null;
  readonly comparison_impact: CounterevidenceComparisonImpact;
  readonly l2_record_ids: readonly string[];
  readonly evidence_refs: readonly string[];
  readonly notes: readonly string[];
}
```

`blocks_direction_judgment` is not part of this Contract.

Rules:

- `candidate_pattern_id` may be null.
- AEI records comparison impact only.
- AEI must not decide whether a Direction is supported, contradicted, positive, negative or blocked.

---

## 18. Ordered comparison sequence

```text
ordered_comparison_sequence
=
INCLUDED + COUNTEREVIDENCE
in original mechanical order
```

The sequence must not:

- contain ordinary excluded evidence;
- contain blocked evidence;
- repeat the same underlying L2 source position;
- change the original order;
- sort by semantic importance.

---

## 19. Continuity assessment

```ts
interface ContinuityAssessment {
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
```

### 19.1 Trigger

A continuity assessment is required whenever selected adjacent evidence units omit evidence located between them in the underlying source order.

### 19.2 Exact-gap rule

```text
Underlying:
A → B → C → D → E

Selected:
A → C → E

Required:
A → C, omitted [B]
C → E, omitted [D]
```

The following is not an acceptable replacement:

```text
A → E, omitted [B,D]
```

### 19.3 Required dimensions

```text
action_continuity
target_continuity
state_continuity
relation_continuity
```

### 19.4 Validity

Every assessment must satisfy:

- from/to IDs resolve;
- from precedes to;
- from/to are adjacent in the selected sequence;
- omitted IDs exactly match the actual gap;
- omitted IDs preserve source order;
- there are no missing, additional or duplicate omitted IDs;
- all four continuity dimensions are present;
- evidence refs are traceable.

---

## 20. Ambiguity propagation

AEI preserves and propagates unresolved dependencies from:

- `ReferenceResolution`;
- `InterpretiveHotspot`;
- other admitted L3 unresolved objects.

Rules:

- Only affected evidence units are blocked.
- Unaffected evidence units may continue.
- AEI must not silently choose a referent.
- Model understanding must not substitute for structural admission.
- If all required comparison structure is blocked, the Bundle must not claim comparison readiness.

---

## 21. Evidence coverage

```ts
interface EvidenceCoverage {
  readonly selected_count: number;
  readonly counterevidence_count: number;
  readonly blocked_count: number;
  readonly excluded_current_question_count: number;
  readonly has_material_counterevidence: boolean;
  readonly has_structure_changing_ambiguity: boolean;
  readonly coverage_status:
    | "SUFFICIENT_FOR_COMPARISON"
    | "PARTIAL"
    | "INSUFFICIENT";
}
```

`SUFFICIENT_FOR_COMPARISON` means only:

- references resolve;
- identities are valid;
- ordering is valid;
- required comparison structure is available;
- no unresolved dependency mechanically prevents comparison.

It does not mean:

- majority support;
- Direction support;
- weak counterevidence;
- structural similarity established;
- action chain found;
- six-chain classified;
- correspondence established.

---

## 22. AlignmentEvidenceBundle

```ts
interface AlignmentEvidenceBundle {
  readonly bundle_id: string;
  readonly interface_version: "brm.alignment.evidence.v0.1";

  readonly alignment_address: AlignmentAddress;
  readonly fixed_question: AlignmentQuestion;

  readonly included_evidence_units:
    readonly AlignmentEvidenceUnit[];

  readonly excluded_evidence_units:
    readonly AlignmentEvidenceUnit[];

  readonly counterevidence_units:
    readonly AlignmentEvidenceUnit[];

  readonly blocked_evidence_units:
    readonly AlignmentEvidenceUnit[];

  readonly relevance_assessments:
    readonly EvidenceRelevanceAssessment[];

  readonly continuity_assessments:
    readonly ContinuityAssessment[];

  readonly counterevidence_records:
    readonly CounterevidenceRecord[];

  readonly unresolved_dependencies:
    readonly string[];

  readonly ordered_comparison_sequence:
    readonly string[];

  readonly evidence_coverage: EvidenceCoverage;

  readonly validation_log: readonly AlignmentValidationIssue[];

  readonly execution_summary: AlignmentEvidenceSummary;
}
```

All arrays required by the Contract remain present even when empty. Explicit contract-required null values remain present.

Package binding admission is a separate precondition/admission result. `validateAlignmentPackageBinding(input)` returns `AlignmentPackageBindingAdmission`; admission must be completed before Bundle construction. Admission is not a field of `AlignmentEvidenceBundle`.

---

## 23. Final status aggregation

The final status is read only from the validated Bundle path:

```text
bundle.execution_summary.final_status
```

```ts
interface AlignmentEvidenceSummary {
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

interface AlignmentValidationIssue {
  readonly code: string;
  readonly severity: "INFO" | "WARNING" | "ERROR";
  readonly message: string;
  readonly evidence_unit_ids: readonly string[];
}
```

```ts
type AEIFinalStatus =
  | "READY_FOR_COMPARISON"
  | "READY_WITH_REVIEW_ITEMS"
  | "INSUFFICIENT_EVIDENCE"
  | "FAIL";
```

### 23.1 READY_FOR_COMPARISON

- Binding is admitted.
- Required evidence is available.
- No material review item remains.
- No invariant fails.

### 23.2 READY_WITH_REVIEW_ITEMS

- The structure remains usable for comparison.
- Counterevidence, interpretive relevance or local ambiguity requires explicit downstream review.
- This status does not mean the AEI Pilot failed.

### 23.3 INSUFFICIENT_EVIDENCE

- Address, question and binding are valid.
- The fixed question lacks sufficient comparable relational evidence.
- AEI must not invent missing semantics.

### 23.4 FAIL

Applicable when:

- binding is rejected;
- identity, order or references are invalid;
- an invariant fails;
- forbidden output appears;
- a layer violation occurs;
- selection distorts the evidence structure.

---

## 24. AEI invariants

### Admission invariants

```text
AEI-INV-01 ADDRESS_FIXED_BEFORE_SELECTION
AEI-INV-02 QUESTION_FIXED_BEFORE_SELECTION
AEI-INV-03 L2_IDENTITY_PRESERVED
AEI-INV-04 L3_IDENTITY_PRESERVED
AEI-INV-15 EVIDENCE_REFERENCE_RESOLVES
AEI-INV-19 INPUT_L2_L3_BINDING_VALID
AEI-INV-23 NO_CROSS_PACKAGE_ID_COLLISION
```

### Projection and ordering invariants

```text
AEI-INV-05 ORIGINAL_ORDER_PRESERVED
AEI-INV-06 SELECTION_IS_SUBSEQUENCE_NOT_REORDERING
AEI-INV-07 EXCLUSION_DOES_NOT_DELETE_EVIDENCE
AEI-INV-09 MATERIAL_AMBIGUITY_NOT_SILENTLY_RESOLVED
AEI-INV-10 NO_NEW_L3_TRAITS_CREATED
AEI-INV-14 CONTINUITY_CHECK_REQUIRED_FOR_OMISSION
AEI-INV-20 CHAPTER_STEP_EVIDENCE_ORDER_DERIVED_ONLY
AEI-INV-21 STATE_RELATION_FIELDS_REFERENCE_EXISTING_L3_ASSERTIONS
AEI-INV-22 RELEVANCE_INTERPRETATION_EXPLICIT
```

### Layer-boundary invariants

```text
AEI-INV-08 COUNTEREVIDENCE_FIRST_CLASS
AEI-INV-11 NO_DIRECTION_JUDGMENT_IN_INTERFACE
AEI-INV-12 NO_SIX_CHAIN_CLASSIFICATION_IN_INTERFACE
AEI-INV-13 NO_FOUR_MIRROR_SELECTION_IN_INTERFACE
AEI-INV-16 INSUFFICIENT_EVIDENCE_ALLOWED
AEI-INV-17 VOCABULARY_MATCH_NOT_ALIGNMENT_PROOF
AEI-INV-18 FILTERING_CANNOT_REMOVE_DIRECT_REFUTATION
AEI-INV-24 COVERAGE_IS_NOT_DIRECTION_SUPPORT
```

### 24.1 Mandatory consequences

```text
INV-19 fail → FAIL
INV-20 fail → FAIL
INV-21 fail → FAIL
INV-22 fail → at least READY_WITH_REVIEW_ITEMS
                   hidden material selection change → FAIL
INV-23 fail → FAIL
INV-24 fail → FAIL
```

Before freeze, each invariant must be expanded into:

```text
ID
Name
Condition
Failure severity
Effect on final status
Validation evidence
```

---

## 25. Forbidden-output contract

AEI output must not express, directly or indirectly:

- Direction judgment;
- positive or negative Direction;
- support or conflict conclusion;
- six-chain classification;
- four-mirror selection;
- mapped-position judgment;
- higher correspondence;
- Story Function;
- Chapter Theme;
- an AEI-created L3 Trait;
- coverage presented as Direction support.

The forbidden-output validator must recursively inspect nested output. A top-level field-name check is insufficient.

---

## 26. Fixture model

```ts
type AEIPilotFixtureKind =
  | "HAPPY_PATH"
  | "SELECTION_OMISSION"
  | "COUNTEREVIDENCE_BEFORE_PATTERN"
  | "AMBIGUITY_PROPAGATION"
  | "INSUFFICIENT_EVIDENCE"
  | "MULTI_PACKAGE_BINDING";
```

Each fixture kind must provide its own structural witness. Fixture meaning must not be inferred from display names or string matching.

| Fixture kind | Primary proof |
|---|---|
| `HAPPY_PATH` | Resolvable admitted projection |
| `SELECTION_OMISSION` | Original-order subsequence and exact gap checks |
| `COUNTEREVIDENCE_BEFORE_PATTERN` | Counterevidence survives before a hypothesis |
| `AMBIGUITY_PROPAGATION` | Local ambiguity blocks only affected evidence |
| `INSUFFICIENT_EVIDENCE` | Legal termination without semantic invention |
| `MULTI_PACKAGE_BINDING` | Binding rejection and source-position deduplication |

---

## 27. Pilot acceptance gates

```text
PACKAGE_BINDING
PROJECTION_ONLY
RELEVANCE_AUDITABLE
ORIGINAL_ORDER
CONTINUITY_COMPLETE
COUNTEREVIDENCE_PRESERVED
AMBIGUITY_PROPAGATED
INSUFFICIENT_EVIDENCE_TERMINATES_NORMALLY
NO_DIRECTION_OR_HIGHER_LAYER_OUTPUT
DETERMINISTIC_STRUCTURE
STATE_RELATION_REFS_RESOLVE
NO_DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE
```

Rules:

- All 12 gates must pass for freeze recommendation.
- Gates must be mechanically calculated.
- Caller-authored PASS maps are prohibited.
- Fixture-specific gates require typed fixture witnesses.
- One Happy Path fixture cannot prove all gates.
- Gate 12 is evaluated by underlying L2 source position, not L3 assertion count.

---

## 28. Deterministic replay

```text
PILOT_STRUCTURE_HASH =
SHA-256(
  UTF8(
    RFC8785_JCS(canonical_pilot_structure)
  )
)
```

The canonical Pilot structure includes:

- package binding keys;
- evidence-unit counts;
- source positions;
- relevance statuses;
- decision lanes;
- ordered comparison sequence;
- continuity results;
- counterevidence records;
- coverage;
- final status;
- invariant results.

It excludes:

- runtime timestamps;
- process IDs;
- random execution IDs;
- log prose;
- non-normative reasoning prose.

Boundary:

```text
PILOT_STRUCTURE_HASH:
REPLAY_VALIDATION_ONLY

BUNDLE_SEMANTIC_IDENTITY:
NO

PRODUCTION_IDENTITY:
NO
```

Two independent executions are required. Self-comparison does not prove determinism.

---

## 29. L3 ↔ AEI consistency requirements

```text
AEI_SUPPORTED_L3_VERSION_DECLARED
L3_RELATIONAL_PACKAGE_NAME_AND_VERSION_MATCH
AEI_REFERENCED_ACTOR_TYPE_EXISTS
AEI_REFERENCED_TRAIT_TYPE_EXISTS
AEI_REFERENCED_REFERENCE_RESOLUTION_TYPE_EXISTS
AEI_REFERENCED_HOTSPOT_TYPE_EXISTS
AEI_REFERENCED_SNAPSHOT_TRAJECTORY_TYPES_EXIST
STATE_RELATION_PROJECTION_SOURCE_TYPES_LEGAL
AEI_DOES_NOT_CREATE_L3_SEMANTICS
L3_DOES_NOT_PRECOMPUTE_AEI_RELEVANCE
L3_HAS_NO_DIRECTION_OUTPUT
AEI_HAS_NO_DIRECTION_OUTPUT
SHARED_FIELDS_HAVE_NO_CONFLICTING_MEANING
CROSS_CONTRACT_IDS_RESOLVE_UNAMBIGUOUSLY
```

All 14 requirements must pass before freeze recommendation.

---

## 30. Pilot validation record

```text
PILOT IMPLEMENTATION COMMIT:
bfea0c7105a4f0899bcb1294411615462952c123

REQUIRED FIXTURES:
6/6 PASS

FOCUSED AEI TESTS:
38 PASS

AEI INVARIANTS:
24/24 PASS

PILOT ACCEPTANCE:
12/12 PASS

L3 ↔ AEI CONSISTENCY:
14/14 PASS

FORBIDDEN OUTPUT:
PASS

DETERMINISTIC REPLAY:
PASS

STRICT TYPESCRIPT:
PASS

PRODUCTION BUILD:
PASS

PILOT REPORT STATUS:
PASS_WITH_REVIEW_ITEMS
```

`PASS_WITH_REVIEW_ITEMS` does not negate Pilot acceptance. Preserved counterevidence and material ambiguity are required evidence-preservation behavior.

---

## 31. Deferred and non-frozen areas

```text
PRODUCTION AEI BUNDLE IDENTITY:
NOT_FROZEN

AEI PERSISTENCE:
NOT_IMPLEMENTED

AEI PUBLICATION PACKAGE:
NOT_DEFINED

AEI JSON SCHEMA:
NOT_YET_FROZEN

AEI UI:
NOT_AUTHORIZED

DIRECTION CONTRACT:
NOT_DEFINED_BY_THIS DOCUMENT

SIX-CHAIN:
OUT_OF_SCOPE

FOUR-MIRROR:
OUT_OF_SCOPE

HIGHER CORRESPONDENCE:
OUT_OF_SCOPE
```

---

## 32. Implementation conformance

Current executable surfaces:

```text
src/core/fingerprint/aei/aeiTypes.ts
src/core/fingerprint/aei/aeiPilot.ts
src/core/fingerprint/aei/index.ts
tests/core/fingerprint/aei/aeiPilot.test.ts
```

Requirements:

- Complete Draft types and executable types must remain aligned.
- Test helpers do not define new Contract semantics.
- Future schema or semantic changes require an explicit version decision.
- The Complete Draft must not be altered merely to match an accidental implementation detail.

---

## 33. Freeze gates

```text
SINGLE_AUTHORITY_DOCUMENT:
REQUIRED

RC_OVERRIDE_BLOCKS:
0

OBSOLETE_FIELDS:
0

TYPE_CONSISTENCY:
PASS REQUIRED

ENUM_CONSISTENCY:
PASS REQUIRED

AEI INVARIANTS:
24

PILOT GATES:
12

REQUIRED FIXTURES:
6

L3 ↔ AEI CONSISTENCY:
14/14 PASS REQUIRED

DETERMINISTIC REPLAY:
PASS REQUIRED

FORBIDDEN OUTPUT:
PASS REQUIRED

OPEN NORMATIVE QUESTIONS:
0 REQUIRED FOR FREEZE
```

---

## 34. Non-authorization

This Complete Draft does not authorize implementation of:

- Direction judgment;
- positive or negative Direction;
- support or conflict conclusions;
- six-chain classification;
- four-mirror selection;
- mapped-position judgment;
- higher correspondence;
- Story Function;
- Chapter Theme.

Passing the AEI Pilot authorizes only preparation and review of an AEI v0.1 freeze candidate.

```text
DIRECTION_IMPLEMENTATION:
NOT_AUTHORIZED
```

---

## 35. Final document status

```text
DOCUMENT_STATUS:
COMPLETE_DRAFT

SOURCE_REVIEW_CANDIDATE:
INTEGRATED

RC_OVERRIDE_BLOCKS_REMAINING:
0

OBSOLETE_DEFINITIONS_REMAINING:
0

SEAM_DECISIONS:
2/2 INTEGRATED

AEI_INVARIANTS:
24

PILOT_ACCEPTANCE_GATES:
12

REQUIRED_FIXTURES:
6

PILOT_VALIDATION:
PASS

FREEZE_RECOMMENDATION:
READY_FOR_V0.1_FREEZE_REVIEW

PRODUCTION_AEI_IDENTITY:
NOT_FROZEN

DIRECTION_IMPLEMENTATION:
NOT_AUTHORIZED
```

---

# Appendix A. Normative TypeScript registry

Before freeze, this appendix must contain the complete, deduplicated normative TypeScript definitions for:

- `AlignmentAddress`;
- `AlignmentQuestion`;
- `AlignmentEvidenceInput`;
- `AlignmentPackageBindingAdmission`;
- `L3PackageBindingKeyInput`;
- `AEISourcePosition`;
- `AlignmentTargetReference`;
- `StateRelationProjection`;
- `L3TrajectoryTransitionReference`;
- `AlignmentEvidenceUnit`;
- `EvidenceRelevanceAssessment`;
- `ContinuityAssessment`;
- `CounterevidenceRecord`;
- `EvidenceCoverage`;
- `AlignmentEvidenceSummary`;
- `AlignmentEvidenceBundle`;
- `AEIPilotFixtureKind`;
- `AEIPilotReport`.

Each type must appear once.

---

# Appendix B. Enum registry

The final registry must list the exact values for:

- Contract and dependency versions;
- binding admission status;
- target-reference kind;
- projection source type;
- projection status;
- evidence status;
- relevance status;
- relevance decision lane;
- review requirement;
- counterevidence comparison impact;
- coverage status;
- final status;
- fixture kind;
- acceptance result.

---

# Appendix C. Invariant registry

The final registry must expand all 24 invariants using:

```text
ID
Name
Condition
Failure severity
Effect on final status
Validation evidence
```

---

# Appendix D. Acceptance-gate registry

For each of the 12 Pilot gates, record:

```text
Gate ID
Mechanical proof
Required fixture witness
Failure condition
Aggregate consequence
```

---

# Appendix E. Fixture witness matrix

| Fixture | Required evidence | Primary gates |
|---|---|---|
| Happy Path | Admitted, resolvable projection | Binding, projection, references |
| Selection/Omission | Exclusion plus exact continuity gaps | Order, continuity |
| Counterevidence | Actual counterevidence before pattern | Counterevidence preservation |
| Ambiguity | Actual blocked dependency with unaffected evidence continuing | Ambiguity propagation |
| Insufficient | Actual insufficient coverage and terminal status | Insufficient evidence |
| Multi-package | Duplicate/mismatch failures and valid multi-reference deduplication | Binding and no duplicate Step |

---

# Appendix F. Pilot validation evidence

Store only stable validation facts:

- implementation commit;
- fixture count and result;
- focused test result;
- invariant result;
- Pilot gate result;
- consistency result;
- forbidden-output result;
- deterministic replay result;
- build result.

Do not make transient timings, temporary paths or full logs normative.

---

# Appendix G. Supersession plan

Before freeze:

```text
Review Candidate:
HISTORICAL_VALIDATION_INPUT

Complete Draft:
CURRENT_FREEZE_REVIEW_CANDIDATE
```

After successful freeze review:

```text
Review Candidate:
SUPERSEDED_BY BRM Alignment Evidence Interface v0.1 Complete

Complete Draft:
SUPERSEDED_BY BRM Alignment Evidence Interface v0.1 Complete
```

Do not mark either earlier document superseded before the final Complete contract is accepted.

---

# Drafting quality gate

The Complete Draft must satisfy:

```text
ONE TYPE → ONE DEFINITION
ONE FIELD → ONE MEANING
ONE ENUM → ONE REGISTRY
ONE INVARIANT → ONE NORMATIVE RULE
```

The Complete Draft must not retain:

- “RC overrides earlier Draft” dependencies;
- obsolete package-ID fields;
- `L3_TRANSITION` as an independent source type;
- `blocks_direction_judgment`;
- free semantic derivation of state or relation;
- 18-item obsolete invariant lists;
- caller-authored acceptance maps;
- Pilot replay hashes represented as production identity;
- coverage represented as Direction support.
