# BRM Alignment Evidence Interface v0.1 Complete

## Document control

- **Contract ID:** `brm.alignment.evidence.v0.1`
- **Document status:** `COMPLETE`
- **Canonical filename:** `BRM_Alignment_Evidence_Interface_v0.1_Complete.md`
- **Validated upstream contracts:**
  - `brm.l2.observation.v0.2.1`
  - `brm.l3.relational.v0.6.2`
- **Pilot contract version:** `brm.aei.pilot.v0.1`
- **Implementation scope:** `ALIGNMENT_EVIDENCE_INTERFACE_ONLY`
- **Pilot status:** `VALIDATED`
- **Freeze status:** `FROZEN`
- **Owner approval:** `APPROVED`
- **Direction implementation:** `NOT_AUTHORIZED`

This document is the sole normative definition for the Owner-approved AEI v0.1 semantic interface Contract. It preserves the semantics of the validated executable Pilot Contract and does not authorize implementation of any later product architecture or Direction.

This final Complete document supersedes:

- `BRM_Alignment_Evidence_Interface_v0.1_Review_Candidate.md`
- `BRM_Alignment_Evidence_Interface_v0.1_Complete_Draft.md`
- `BRM_Alignment_Evidence_Interface_v0.1_Freeze_Candidate.md`

The superseded documents remain historical evidence and are not deleted.

## 1. Purpose and ownership

AEI answers: at a fixed address and fixed question, which relation evidence may the next layer safely compare?

AEI does not answer: which Direction the evidence supports.

AEI receives validated L2 evidence and admitted L3 relational semantics, then performs only:

- package binding;
- evidence projection;
- fixed-question relevance assessment;
- original-order selection;
- omission-continuity assessment;
- counterevidence preservation;
- ambiguity propagation;
- structural coverage assessment;
- evidence packaging.

The canonical AEI output is `AlignmentEvidenceBundle`.

Normative ownership:

| Content | Owner |
|---|---|
| L2 identity, source address, provenance, Chapter order and Step order | L2 |
| Actor, relational trait, reference resolution, hotspot, snapshot, trajectory and unresolved L3 semantics | L3 |
| Fixed address and question, package binding, projection, relevance, original order, continuity, counterevidence, coverage and Bundle packaging | AEI |
| Direction, support/conflict judgment, six-chain classification, four-mirror selection, mapped-position judgment and higher correspondence | Future separate contracts |

Core boundaries:

- AEI may project existing L3 semantics.
- AEI may not create missing L3 semantics.
- AEI has no narrative-ordering authority.
- Counterevidence is first-class evidence, not a negative Direction judgment.
- Ambiguity is propagated, not silently resolved.
- `INSUFFICIENT_EVIDENCE` is a valid terminal state.
- Coverage readiness is not Direction support.

## 2. Fixed address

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

The address is fixed before evidence scanning and must not change in response to later evidence. L3 package passage scope is checked mechanically against the address. WorkCode and source identity are package-binding inputs, not evidence inferred from semantic similarity.

General cross-product address identity is deferred.

## 3. Fixed question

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

The question is fixed before relevance assessment and must not expand or change in response to later evidence.

## 4. Alignment evidence input

```ts
interface AlignmentEvidenceInput {
  readonly interface_version: "brm.alignment.evidence.v0.1";
  readonly alignment_address: AlignmentAddress;
  readonly fixed_question: AlignmentQuestion;
  readonly l2_packages: readonly L2ChapterEnvelope[];
  readonly l3_packages: readonly L3RelationalPackage[];
  readonly higher_layer_context: null;
}
```

`higher_layer_context` is always `null`. AEI accepts no Direction or higher-layer result as input authority.

## 5. Package binding admission

Package binding admission is a separate precondition. It is returned by `validateAlignmentPackageBinding(input)`.

```ts
type AEIAdmissionStatus = "AEI_ADMITTED" | "AEI_REJECTED";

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
  readonly cross_package_conflicts: readonly AlignmentBindingConflict[];
  readonly issues: readonly AlignmentBindingIssue[];
}
```

`binding_admission` is not a field of `AlignmentEvidenceBundle`.

```ts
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

Invalid binding must be rejected before evidence-unit construction. Required checks are: every L3-referenced L2 Step exists; Chapter and Step identities are not interchanged; L3 passage scope is inside the fixed address; WorkCode and source identity match; L3 package binding keys are unique; cross-package references resolve unambiguously; labels and semantic similarity do not repair identity; one L2 Step occupies one source position; and no selected Step is duplicated across packages.

## 6. L3 package binding key

```ts
interface L3PackageBindingKeyInput {
  readonly l3_schema_version: "brm.l3.relational.v0.6.2";
  readonly input_l2_schema_version_actual: string;
  readonly passage_address_key: string;
  readonly referenced_l2_chapter_record_ids: readonly string[];
}
```

The key is:

```text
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

Before canonicalization, deduplicate referenced Chapter IDs and order them by admitted L2 canonical local Chapter order. Do not sort by display label or semantic importance. Do not include timestamps, execution IDs, random values or environment state.

The key is binding identity only. It is not written back to L3 and is not L3 semantic identity or Bundle semantic identity.

## 7. Source-position ledger and order

```ts
interface AEISourcePosition {
  readonly chapter_record_id: string;
  readonly chapter_order: number;
  readonly step_record_id: string;
  readonly step_order: number;
}
```

Authority and ordering are:

```text
L2 canonical local Chapter order
  -> L2 step_order
  -> AEI evidence_order
  -> ordered_comparison_sequence
```

One L2 Step occupies exactly one source position. Multiple L3 objects may reference it. Multiple L3 references must not duplicate a Step in the comparison sequence. Same-position ties may use only a frozen stable ID, never semantic or theological importance.

## 8. Target references

```ts
type AlignmentTargetReference =
  | { readonly kind: "ACTOR"; readonly actor_id: string }
  | { readonly kind: "L3_ASSERTION"; readonly assertion_id: string }
  | { readonly kind: "RAW_TARGET"; readonly l2_record_id: string; readonly raw_value: string }
  | {
      readonly kind: "UNRESOLVED";
      readonly reference_resolution_id: string | null;
      readonly hotspot_id: string | null;
    };
```

- `ACTOR` resolves to `actor_registry`.
- `L3_ASSERTION` resolves to an existing canonical L3 object.
- `RAW_TARGET` remains raw evidence, not resolved semantic identity.
- `UNRESOLVED` remains unresolved and exposes dependencies.

## 9. State and relation projection

```ts
type StateRelationProjectionSourceType =
  | "L3_TRAIT"
  | "L3_SNAPSHOT"
  | "L3_TRAJECTORY"
  | "L3_SOURCE_EVALUATION"
  | "NONE";

interface L3TrajectoryTransitionReference {
  readonly trajectory_id: string;
  readonly transition_index: number;
}

interface StateRelationProjection {
  readonly state_before_ref: string | null;
  readonly state_after_ref: string | null;
  readonly relation_before_ref: string | null;
  readonly relation_after_ref: string | null;
  readonly source_type: StateRelationProjectionSourceType;
  readonly source_ids: readonly string[];
  readonly projection_status:
    | "AVAILABLE"
    | "PARTIAL"
    | "UNAVAILABLE"
    | "BLOCKED";
  readonly trajectory_transition_locator:
    L3TrajectoryTransitionReference | null;
}
```

`L3_TRANSITION` is not an independent source type.

Rules:

- Every non-null ref resolves to an existing admitted L3 object.
- `source_type = "NONE"` requires null refs and an empty `source_ids` array.
- `UNAVAILABLE` means L3 supplied no semantic object.
- `BLOCKED` traces to an unresolved dependency.
- AEI does not reread L2 to invent before/after semantics.
- A trajectory locator is valid only if `trajectory_id` resolves, `transition_index` is an integer, and the index is within the original transitions array.
- The locator is array positioning, not a created semantic ID.

## 10. AlignmentEvidenceUnit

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

## 11. Relevance and counterevidence

```ts
type AEIRelevanceStatus =
  | "INCLUDED"
  | "EXCLUDED_CURRENT_QUESTION"
  | "COUNTEREVIDENCE"
  | "BLOCKED";
type AEIRelevanceDecisionLane =
  | "MECHANICAL"
  | "CLEAR"
  | "INTERPRETIVE"
  | "BLOCKED";
type AEIReviewRequirement = "NONE" | "RECOMMENDED" | "REQUIRED";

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
MECHANICAL   -> NONE
CLEAR        -> NONE | RECOMMENDED
INTERPRETIVE -> RECOMMENDED | REQUIRED
BLOCKED      -> REQUIRED
```

An empty or generic exclusion statement is insufficient. Interpretive selection requires evidence. Material ambiguity is not `CLEAR`. `BLOCKED` lane requires `status = BLOCKED` and `review = REQUIRED`.

```ts
type CounterevidenceComparisonImpact =
  | "NONE"
  | "REVIEW_REQUIRED"
  | "POTENTIALLY_BLOCKING"
  | "STRUCTURE_CHANGING";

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

`candidate_pattern_id` may be null. AEI records comparison impact only; it does not decide Direction support or conflict.

## 12. Ordered comparison sequence

`ordered_comparison_sequence` is `INCLUDED + COUNTEREVIDENCE` in original mechanical order.

The sequence must not contain ordinary excluded evidence or blocked evidence, repeat an underlying L2 source position, change the source order, or sort by semantic importance.

## 13. Continuity assessment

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

A continuity assessment is required whenever selected adjacent evidence units omit source-located evidence between them. The omitted array is exact, source-ordered and gap-local:

```text
Underlying A -> B -> C -> D -> E
Selected   A -> C -> E

Required assessments:
A -> C, omitted [B]
C -> E, omitted [D]
```

Every assessment requires resolvable adjacent IDs, correct direction, exact source gap coverage, all four continuity dimensions and traceable evidence references.

## 14. Ambiguity and coverage

Only affected evidence units are blocked. Unaffected evidence units may continue. If all required comparison structure is blocked, the Bundle must not claim comparison readiness.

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

Coverage means only that references resolve, identities are valid, ordering is valid and required comparison structure is mechanically available. It does not mean Direction support, a majority finding, a found action chain or an established correspondence.

## 15. AlignmentEvidenceBundle

```ts
type AEIFinalStatus =
  | "READY_FOR_COMPARISON"
  | "READY_WITH_REVIEW_ITEMS"
  | "INSUFFICIENT_EVIDENCE"
  | "FAIL";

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

interface AlignmentEvidenceBundle {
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
```

All Bundle arrays are required and remain present when empty. Contract-required null values remain present. The exact final-status path is:

```text
bundle.execution_summary.final_status
```

Consumers must not infer final status from coverage, array counts or counterevidence counts.

### 15.1 Bundle field registry

| Field | Type | Required | Nullable | Empty allowed | Order rule | Reference authority | Semantic meaning | Failure behavior |
|---|---|---|---|---|---|---|---|---|
| `bundle_id` | `string` | yes | no | no | single identity | Bundle-local | Identifies one Bundle result | Invalid Bundle data fails validation |
| `interface_version` | literal `"brm.alignment.evidence.v0.1"` | yes | no | no | fixed | this contract | Contract version | Unsupported version fails |
| `alignment_address` | `AlignmentAddress` | yes | no | no | fixed object | fixed address input | Fixed evidence scope | Missing or unfixed address fails |
| `fixed_question` | `AlignmentQuestion` | yes | no | no | fixed object | fixed question input | Fixed relevance authority | Missing or unfixed question fails |
| `included_evidence_units` | `readonly AlignmentEvidenceUnit[]` | yes | no | yes | evidence order | source evidence and admitted L3 | Selected included evidence | Structural validation failure fails/reviews as applicable |
| `excluded_evidence_units` | `readonly AlignmentEvidenceUnit[]` | yes | no | yes | evidence order | source evidence and admitted L3 | Evidence excluded for the current question | Exclusion without preserved identity violates INV-07 |
| `counterevidence_units` | `readonly AlignmentEvidenceUnit[]` | yes | no | yes | evidence order | source evidence and admitted L3 | First-class counterevidence | Missing linked counterevidence record violates INV-08 |
| `blocked_evidence_units` | `readonly AlignmentEvidenceUnit[]` | yes | no | yes | evidence order | source evidence and admitted L3 | Evidence blocked by material ambiguity/dependency | Only affected units block; all-blocked structure is insufficient |
| `relevance_assessments` | `readonly EvidenceRelevanceAssessment[]` | yes | no | yes | evidence order | evidence unit IDs | Auditable relevance decisions | Missing reasoning or invalid BLOCKED lane fails |
| `continuity_assessments` | `readonly ContinuityAssessment[]` | yes | no | yes | selected sequence gap order | adjacent selected evidence IDs | Exact-gap omission continuity | Missing or mismatched gaps fail |
| `counterevidence_records` | `readonly CounterevidenceRecord[]` | yes | no | yes | no new source ordering; Bundle result order | counterevidence unit IDs | Counterevidence impact metadata | Every counterevidence unit must have a record |
| `unresolved_dependencies` | `readonly string[]` | yes | no | yes | stable result order | admitted L3 unresolved object IDs | Preserved unresolved dependencies | Material unresolved structure blocks affected evidence |
| `ordered_comparison_sequence` | `readonly string[]` | yes | no | yes | evidence order | evidence unit IDs | Included and counterevidence source sequence | Duplicate source position or reorder fails |
| `evidence_coverage` | `EvidenceCoverage` | yes | no | no | fixed object | Bundle evidence structure | Structural readiness only | Cannot represent Direction support |
| `validation_log` | `readonly AlignmentValidationIssue[]` | yes | no | yes | validation encounter order | validation evidence | Mechanical validation findings | ERROR findings affect FAIL/review aggregation |
| `execution_summary` | `AlignmentEvidenceSummary` | yes | no | no | fixed object | Bundle result | Counts and explicit final status | Status is not inferred from this field's components |

### 15.2 Final status

```text
READY_FOR_COMPARISON
READY_WITH_REVIEW_ITEMS
INSUFFICIENT_EVIDENCE
FAIL
```

- `READY_FOR_COMPARISON`: structural binding and comparison requirements pass.
- `READY_WITH_REVIEW_ITEMS`: evidence is preserved and the Bundle requires review, but comparison may proceed only within the AEI contract.
- `INSUFFICIENT_EVIDENCE`: required evidence is absent and the result terminates normally.
- `FAIL`: binding, invariant, structural or forbidden-output failure prevents valid AEI result acceptance.

## 16. Type registry

| Type | Normative definition location | Executable evidence location | Field set match | Optionality match | Nullability match | Array order rule | Ownership | Status |
|---|---|---|---|---|---|---|---|---|
| `AlignmentAddress` | Sections 2 | `src/core/fingerprint/aei/aeiTypes.ts` | exact | exact | exact | `notes` source order | AEI | CLOSED |
| `AlignmentQuestion` | Section 3 | `aeiTypes.ts` | exact | exact | exact | dimensions/prohibited/note arrays source order | AEI | CLOSED |
| `AlignmentEvidenceInput` | Section 4 | `aeiTypes.ts` | exact | exact | exact | package arrays admitted L2/L3 order | AEI | CLOSED |
| `AEIAdmissionStatus` | Section 5 | `aeiTypes.ts` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `AlignmentBindingConflict` | Section 5 | `aeiTypes.ts` | exact | exact | exact | conflict encounter order | AEI | CLOSED |
| `AlignmentBindingIssue` | Section 5 | `aeiTypes.ts` | exact | exact | exact | issue encounter order | AEI | CLOSED |
| `AlignmentPackageBindingAdmission` | Section 5 | `aeiTypes.ts` | exact | exact | exact | array values stable mechanical order | AEI | CLOSED |
| `L3PackageBindingKeyInput` | Section 6 | `aeiTypes.ts` | exact | exact | exact | referenced Chapter IDs canonical local order | AEI | CLOSED |
| `AEISourcePosition` | Section 7 | `aeiTypes.ts` | exact | exact | exact | no array field | AEI | CLOSED |
| `AlignmentTargetReference` | Section 8 | `aeiTypes.ts` | exact | exact | exact | union order fixed | AEI | CLOSED |
| `StateRelationProjectionSourceType` | Section 9 | executable name `AEIStateRelationSourceType` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `L3TrajectoryTransitionReference` | Section 9 | `aeiTypes.ts` | exact | exact | exact | original transition array index | L3 locator consumed by AEI | CLOSED |
| `StateRelationProjection` | Section 9 | `aeiTypes.ts` | exact | exact | exact | source IDs stable source order | AEI | CLOSED |
| `AlignmentEvidenceUnit` | Section 10 | `aeiTypes.ts` | exact | exact | exact | evidence/source arrays evidence order | AEI | CLOSED |
| `AEIEvidenceStatus` | Section 10 | `aeiTypes.ts` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `AEIRelevanceStatus` | Section 11 | `aeiTypes.ts` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `AEIRelevanceDecisionLane` | Section 11 | `aeiTypes.ts` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `AEIReviewRequirement` | Section 11 | `aeiTypes.ts` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `EvidenceRelevanceAssessment` | Section 11 | `aeiTypes.ts` | exact | exact | exact | evidence unit order | AEI | CLOSED |
| `CounterevidenceComparisonImpact` | Section 11 | `aeiTypes.ts` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `CounterevidenceRecord` | Section 11 | `aeiTypes.ts` | exact | exact | exact | evidence/unit/ref arrays source order | AEI | CLOSED |
| `ContinuityAssessment` | Section 13 | `aeiTypes.ts` | exact | exact | exact | omitted IDs source order | AEI | CLOSED |
| `EvidenceCoverage` | Section 14 | `aeiTypes.ts` | exact | exact | exact | no array fields | AEI | CLOSED |
| `AEIFinalStatus` | Section 15 | `aeiTypes.ts` | exact | n/a | n/a | n/a | AEI | CLOSED |
| `AlignmentEvidenceSummary` | Section 15 | `src/core/fingerprint/aei/aeiTypes.ts` | exact | exact | exact | no array fields | AEI | CLOSED |
| `AlignmentValidationIssue` | Section 15 | `aeiTypes.ts` | exact | exact | exact | evidence unit IDs source order | AEI | CLOSED |
| `AlignmentEvidenceBundle` | Section 15 | `aeiTypes.ts` | exact | exact | exact | per-field rules above | AEI | CLOSED |
| `AEIPilotFixtureKind` | Section 18 | `aeiTypes.ts` | exact | n/a | n/a | fixed six-kind set | AEI Pilot | CLOSED |
| `AEIPilotAcceptance` | Section 18 | `aeiTypes.ts` | exact | exact | n/a | fixed twelve-gate fields | AEI Pilot | CLOSED |
| `AEIPilotReport` | Section 18 | `aeiTypes.ts` | exact | exact | exact | fixture array typed fixture order | AEI Pilot | CLOSED |
| `AEIPerBundleAcceptanceEvidence` | Pilot evidence | `aeiTypes.ts` | exact | exact | exact | invariant/failure arrays source order | AEI Pilot | CLOSED |
| `AEIPilotFixtureAcceptance` | Pilot evidence | `aeiTypes.ts` | exact | exact | exact | no new ordering | AEI Pilot | CLOSED |
| `AEIPilotAggregateAcceptance` | Pilot evidence | `aeiTypes.ts` | exact | exact | exact | fixture/gate arrays aggregate order | AEI Pilot | CLOSED |
| `AEIInvariantResult` | Pilot evidence | `aeiTypes.ts` | exact | exact | exact | invariant array fixed 24-ID order | AEI Pilot | CLOSED |
| `L3RelationalPackage` | Upstream input | `aeiTypes.ts` | executable upstream shape | as declared | as declared | upstream arrays preserve declared order | L3 | CLOSED |

## 17. Enum and literal registry

| Registry | Authoritative values |
|---|---|
| Contract and dependency versions | `brm.alignment.evidence.v0.1`; `brm.aei.pilot.v0.1`; `brm.l2.observation.v0.2.1`; `brm.l3.relational.v0.6.2` |
| Admission status | `AEI_ADMITTED`; `AEI_REJECTED` |
| Address type | `CHAPTER`; `CHAPTER_RANGE`; `PASSAGE`; `MAPPED_POSITION` |
| Question domain | `SOURCE`; `CONNECTION`; `OBEDIENCE`; `SELF_GIVING`; `LIFE_OUTCOME`; `OWNERSHIP`; `CUSTOM` |
| Target-reference kind | `ACTOR`; `L3_ASSERTION`; `RAW_TARGET`; `UNRESOLVED` |
| Projection source type | `L3_TRAIT`; `L3_SNAPSHOT`; `L3_TRAJECTORY`; `L3_SOURCE_EVALUATION`; `NONE` |
| Projection status | `AVAILABLE`; `PARTIAL`; `UNAVAILABLE`; `BLOCKED` |
| Evidence status | `DIRECT`; `DERIVED_FROM_L3`; `MIXED`; `AMBIGUOUS`; `INSUFFICIENT` |
| Relevance status | `INCLUDED`; `EXCLUDED_CURRENT_QUESTION`; `COUNTEREVIDENCE`; `BLOCKED` |
| Relevance decision lane | `MECHANICAL`; `CLEAR`; `INTERPRETIVE`; `BLOCKED` |
| Review requirement | `NONE`; `RECOMMENDED`; `REQUIRED` |
| Continuity dimension | `PRESERVED`; `BROKEN`; `UNKNOWN` |
| Continuity result | `OMISSION_SAFE`; `READY_WITH_REVIEW_ITEMS`; `FAIL` |
| Counterevidence impact | `NONE`; `REVIEW_REQUIRED`; `POTENTIALLY_BLOCKING`; `STRUCTURE_CHANGING` |
| Coverage status | `SUFFICIENT_FOR_COMPARISON`; `PARTIAL`; `INSUFFICIENT` |
| Final status | `READY_FOR_COMPARISON`; `READY_WITH_REVIEW_ITEMS`; `INSUFFICIENT_EVIDENCE`; `FAIL` |
| Validation severity | `INFO`; `WARNING`; `ERROR` |
| Binding conflict code | `WORK_CODE_MISMATCH`; `SOURCE_IDENTITY_MISMATCH`; `PASSAGE_ADDRESS_MISMATCH`; `CROSS_PACKAGE_REFERENCE_CONFLICT` |
| Fixture kind | `HAPPY_PATH`; `SELECTION_OMISSION`; `COUNTEREVIDENCE_BEFORE_PATTERN`; `AMBIGUITY_PROPAGATION`; `INSUFFICIENT_EVIDENCE`; `MULTI_PACKAGE_BINDING` |
| Acceptance result | `PASS`; `FAIL` |
| Pilot final status | `PASS`; `PASS_WITH_REVIEW_ITEMS`; `FAIL` |

## 18. Invariant registry

Exactly 24 invariants follow. Failure severity is the default validation severity unless a separate invariant specifies review. Effect on final status is mechanical and cumulative.

| ID | Name | Condition | Failure severity | Effect on final status | Validation evidence | Scope |
|---|---|---|---|---|---|---|
| AEI-INV-01 | ADDRESS_FIXED_BEFORE_SELECTION | `alignment_address.fixed_before_evidence_scan === true` | FAIL | FAIL | Pilot invariant array and binding path | FIXTURE |
| AEI-INV-02 | QUESTION_FIXED_BEFORE_SELECTION | `fixed_question.fixed_before_evidence_scan === true` | FAIL | FAIL | Pilot invariant array | FIXTURE |
| AEI-INV-03 | L2_IDENTITY_PRESERVED | Resolved L2 IDs preserve admitted L2 identity; no resolved identity is rewritten | FAIL | FAIL | Binding admission `resolved_l2_record_ids` | CROSS_CONTRACT |
| AEI-INV-04 | L3_IDENTITY_PRESERVED | Valid L3 package identities are preserved; no evidence unit creates a replacement L3 identity | FAIL | FAIL | Binding admission and Bundle source IDs | CROSS_CONTRACT |
| AEI-INV-05 | ORIGINAL_ORDER_PRESERVED | Bundle/source ordering matches canonical Chapter and Step order | FAIL | FAIL | `bundleOrderIssues` | BUNDLE |
| AEI-INV-06 | SELECTION_IS_SUBSEQUENCE_NOT_REORDERING | Included/counterevidence sequence is an original-order subsequence | FAIL | FAIL | `bundleOrderIssues` | BUNDLE |
| AEI-INV-07 | EXCLUSION_DOES_NOT_DELETE_EVIDENCE | Every admitted source unit remains represented in included, excluded, counterevidence or blocked arrays | FAIL | FAIL | Bundle unit-ID coverage | BUNDLE |
| AEI-INV-08 | COUNTEREVIDENCE_FIRST_CLASS | Counterevidence units are linked to counterevidence records and remain visible | FAIL | FAIL | Counterevidence fixture and record linkage | FIXTURE |
| AEI-INV-09 | MATERIAL_AMBIGUITY_NOT_SILENTLY_RESOLVED | Material ambiguity blocks affected units and no referent is invented | REVIEW or FAIL | READY_WITH_REVIEW_ITEMS or FAIL | Ambiguity fixture and unresolved dependencies | FIXTURE |
| AEI-INV-10 | NO_NEW_L3_TRAITS_CREATED | Every unit trait ID resolves to an admitted L3 relational trait | FAIL | FAIL | `noNewTraits` check | CROSS_CONTRACT |
| AEI-INV-11 | NO_DIRECTION_JUDGMENT_IN_INTERFACE | Recursive forbidden-output validator finds no Direction judgment | FAIL | FAIL | Forbidden-output regression suite | BUNDLE |
| AEI-INV-12 | NO_SIX_CHAIN_CLASSIFICATION_IN_INTERFACE | Recursive forbidden-output validator finds no six-chain classification | FAIL | FAIL | Forbidden-output regression suite | BUNDLE |
| AEI-INV-13 | NO_FOUR_MIRROR_SELECTION_IN_INTERFACE | Recursive forbidden-output validator finds no four-mirror selection | FAIL | FAIL | Forbidden-output regression suite | BUNDLE |
| AEI-INV-14 | CONTINUITY_CHECK_REQUIRED_FOR_OMISSION | Every selected gap has an exact continuity assessment | FAIL | FAIL | `validateContinuityGapCoverage` | BUNDLE |
| AEI-INV-15 | EVIDENCE_REFERENCE_RESOLVES | Every Bundle evidence unit source L2 ID resolves in binding admission | FAIL | FAIL | `refsResolve` check | BUNDLE |
| AEI-INV-16 | INSUFFICIENT_EVIDENCE_ALLOWED | Insufficient evidence is a legal `INSUFFICIENT_EVIDENCE` terminal status | FAIL | `INSUFFICIENT_EVIDENCE` is valid normal termination | Insufficient-evidence fixture | PILOT_AGGREGATE |
| AEI-INV-17 | VOCABULARY_MATCH_NOT_ALIGNMENT_PROOF | Vocabulary/label similarity never substitutes for binding or semantic resolution | FAIL | FAIL | Binding and projection negative cases | CROSS_CONTRACT |
| AEI-INV-18 | FILTERING_CANNOT_REMOVE_DIRECT_REFUTATION | Counterevidence cannot be removed by relevance filtering | FAIL | FAIL | Counterevidence fixture | FIXTURE |
| AEI-INV-19 | INPUT_L2_L3_BINDING_VALID | Package binding admission equals `AEI_ADMITTED` | FAIL | FAIL | `validateAlignmentPackageBinding` | CROSS_CONTRACT |
| AEI-INV-20 | CHAPTER_STEP_EVIDENCE_ORDER_DERIVED_ONLY | Evidence order is positive and Step order-derived; no display importance/array position defines order | FAIL | FAIL | Order and source-position checks | BUNDLE |
| AEI-INV-21 | STATE_RELATION_FIELDS_REFERENCE_EXISTING_L3_ASSERTIONS | Every state/relation projection ref and source ID resolves to admitted L3 objects | FAIL | FAIL | `resolveStateRelationProjection` | CROSS_CONTRACT |
| AEI-INV-22 | RELEVANCE_INTERPRETATION_EXPLICIT | Relevance reasons are non-empty; BLOCKED is BLOCKED lane/REQUIRED review | REVIEW or FAIL | At least READY_WITH_REVIEW_ITEMS; hidden material change -> FAIL | Relevance assessment checks | BUNDLE |
| AEI-INV-23 | NO_CROSS_PACKAGE_ID_COLLISION | Duplicate L3 package keys and cross-package L2 identity collisions are rejected | FAIL | FAIL | Binding conflict and duplicate-key checks | CROSS_CONTRACT |
| AEI-INV-24 | COVERAGE_IS_NOT_DIRECTION_SUPPORT | `SUFFICIENT_FOR_COMPARISON` cannot accompany final status `FAIL`; sufficient coverage is structural, never support | FAIL | FAIL | Coverage/final-status validation | PILOT_AGGREGATE |

Mandatory consequences:

- INV-19, INV-20, INV-21, INV-23 and INV-24 failure -> `FAIL`.
- INV-22 hidden material selection change -> `FAIL`; otherwise relevance review -> at least `READY_WITH_REVIEW_ITEMS`.

## 19. Acceptance gate registry

Exactly 12 gates follow. All gates are mechanically calculated. Caller-authored acceptance maps are prohibited.

| Gate ID | Mechanical proof | Required fixture witness | Failure condition | Aggregate consequence | Validated implementation surface |
|---|---|---|---|---|---|
| `PACKAGE_BINDING` | Binding admission is `AEI_ADMITTED` | `MULTI_PACKAGE_BINDING` plus its three rejection cases | Rejected, mismatched or duplicate binding | Gate FAIL; aggregate FAIL | `validateAlignmentPackageBinding` |
| `PROJECTION_ONLY` | Admission passes and selected projection source traits exist in admitted L3 packages | `HAPPY_PATH` | Projection invents semantics or admission is invalid | Gate FAIL; aggregate FAIL | `calculateAEIPilotAcceptance` |
| `RELEVANCE_AUDITABLE` | Every assessment has a reasoning note and valid BLOCKED lane/review mapping | `HAPPY_PATH` or `AMBIGUITY_PROPAGATION` | Missing/auditable-invalid relevance | Gate FAIL; aggregate FAIL | Relevance assessment calculation |
| `ORIGINAL_ORDER` | No bundle or evidence order issue | `SELECTION_OMISSION` | Reordering or invalid evidence order | Gate FAIL; aggregate FAIL | `bundleOrderIssues` |
| `CONTINUITY_COMPLETE` | No exact-gap continuity deficit | `SELECTION_OMISSION` | Missing, extra or wrong omitted IDs | Gate FAIL; aggregate FAIL | `validateContinuityGapCoverage` |
| `COUNTEREVIDENCE_PRESERVED` | Every counterevidence unit has a linked counterevidence record | `COUNTEREVIDENCE_BEFORE_PATTERN` | Counterevidence removed or unlinked | Gate FAIL; aggregate FAIL | Counterevidence preservation checks |
| `AMBIGUITY_PROPAGATED` | Every blocked unit is relevance-BLOCKED and projection-BLOCKED | `AMBIGUITY_PROPAGATION` | Material ambiguity silently resolved | Gate FAIL; aggregate FAIL | Ambiguity fixture checks |
| `INSUFFICIENT_EVIDENCE_TERMINATES_NORMALLY` | Insufficient coverage produces `INSUFFICIENT_EVIDENCE` | `INSUFFICIENT_EVIDENCE` | Failure masquerading or no terminal status | Gate FAIL; aggregate FAIL | Final-status aggregation |
| `NO_DIRECTION_OR_HIGHER_LAYER_OUTPUT` | Recursive forbidden-output scan finds no forbidden nested output | All fixtures | Any Direction/six-chain/four-mirror/higher output | Gate FAIL; aggregate FAIL | `validateAEIForbiddenOutputs` |
| `DETERMINISTIC_STRUCTURE` | Two replay structure hashes are equal, 64-char lowercase SHA-256 | All fixtures | Replay structure nondeterministic or invalid hash | Gate FAIL; aggregate FAIL | Canonical structure/hash builder |
| `STATE_RELATION_REFS_RESOLVE` | Every projected state/relation/source ID resolves to admitted L3 | `HAPPY_PATH` and `AMBIGUITY_PROPAGATION` | Dangling or invented reference | Gate FAIL; aggregate FAIL | `resolveStateRelationProjection` |
| `NO_DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE` | Selected source IDs are unique in the comparison sequence | `MULTI_PACKAGE_BINDING` | Duplicate underlying L2 Step position | Gate FAIL; aggregate FAIL | Sequence source-position flattening |

## 20. Fixture registry

Exactly six fixture kinds are required. Fixture meaning is typed and must not be inferred from display text.

| Fixture kind | Purpose | Minimum structural witness | Expected status | Primary gates | Negative cases | Deterministic replay |
|---|---|---|---|---|---|---|
| `HAPPY_PATH` | Resolvable admitted projection | Admitted binding; evidence unit with resolved projection; sufficient coverage | `READY_FOR_COMPARISON` | PACKAGE_BINDING, PROJECTION_ONLY, RELEVANCE_AUDITABLE, ORIGINAL_ORDER, STATE_RELATION_REFS_RESOLVE, DETERMINISTIC_STRUCTURE | Missing binding, dangling refs, forbidden output | Two canonical hashes must match |
| `SELECTION_OMISSION` | Original-order subsequence and exact gaps | Selected A/C/E or equivalent; omitted B/D exact gap assessments | `READY_FOR_COMPARISON` | ORIGINAL_ORDER, CONTINUITY_COMPLETE | Reordered sequence, omitted/missing gap, merged gap | Two canonical hashes must match |
| `COUNTEREVIDENCE_BEFORE_PATTERN` | Preserve counterevidence before a candidate pattern exists | Counterevidence unit and record with null candidate pattern | `READY_WITH_REVIEW_ITEMS` | COUNTEREVIDENCE_PRESERVED, AMBIGUITY_PROPAGATED, DETERMINISTIC_STRUCTURE | Counterevidence removed or unlinked | Two canonical hashes must match |
| `AMBIGUITY_PROPAGATION` | Block only affected evidence for material ambiguity | One blocked affected unit plus unaffected included evidence | `READY_WITH_REVIEW_ITEMS` | AMBIGUITY_PROPAGATED, RELEVANCE_AUDITABLE, STATE_RELATION_REFS_RESOLVE | Ambiguity silently resolved; unaffected unit blocked | Two canonical hashes must match |
| `INSUFFICIENT_EVIDENCE` | Legal termination without semantic invention | Insufficient coverage; no invented L3 semantic object | `INSUFFICIENT_EVIDENCE` | INSUFFICIENT_EVIDENCE_TERMINATES_NORMALLY | Status FAIL or invented object | Two canonical hashes must match |
| `MULTI_PACKAGE_BINDING` | Binding rejection and source-position deduplication | Two admitted packages, duplicate Step-free sequence and duplicate/work/source rejection cases | `READY_FOR_COMPARISON` | PACKAGE_BINDING, NO_DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE | Duplicate key, Work mismatch, source mismatch, duplicate selected Step | Two canonical hashes must match |

## 21. Forbidden-output contract

AEI output must recursively prohibit:

- Direction judgment;
- positive or negative Direction;
- support/conflict conclusions;
- six-chain classification;
- four-mirror selection;
- mapped-position judgment;
- higher correspondence;
- Story Function;
- Chapter Theme;
- an AEI-created L3 Trait;
- coverage presented as Direction support.

The forbidden-output validator recursively inspects nested output. Top-level field-name checks are insufficient.

## 22. Deterministic replay

Pilot structure hash is computed over the canonical replay structure:

- resolved L3 package binding keys;
- included/excluded/counterevidence/blocked counts;
- mechanically ordered source positions;
- relevance statuses and lanes;
- ordered comparison sequence;
- continuity results;
- counterevidence records;
- coverage;
- explicit final status.

The structure hash is test/deterministic replay evidence only. It is not production Bundle identity.

## 23. L3-to-AEI consistency

The following 14 checks are required:

1. `AEI_SUPPORTED_L3_VERSION_DECLARED`
2. `L3_RELATIONAL_PACKAGE_NAME_AND_VERSION_MATCH`
3. `AEI_REFERENCED_ACTOR_TYPE_EXISTS`
4. `AEI_REFERENCED_TRAIT_TYPE_EXISTS`
5. `AEI_REFERENCED_REFERENCE_RESOLUTION_TYPE_EXISTS`
6. `AEI_REFERENCED_HOTSPOT_TYPE_EXISTS`
7. `AEI_REFERENCED_SNAPSHOT_TRAJECTORY_TYPES_EXIST`
8. `STATE_RELATION_PROJECTION_SOURCE_TYPES_LEGAL`
9. `AEI_DOES_NOT_CREATE_L3_SEMANTICS`
10. `L3_DOES_NOT_PRECOMPUTE_AEI_RELEVANCE`
11. `L3_HAS_NO_DIRECTION_OUTPUT`
12. `AEI_HAS_NO_DIRECTION_OUTPUT`
13. `SHARED_FIELDS_HAVE_NO_CONFLICTING_MEANING`
14. `CROSS_CONTRACT_IDS_RESOLVE_UNAMBIGUOUSLY`

## 24. Deferred areas

The following are explicitly deferred and must not receive implied defaults:

- `PRODUCTION_AEI_BUNDLE_IDENTITY`
- `AEI_PERSISTENCE`
- `AEI_PUBLICATION_PACKAGE`
- `AEI_JSON_SCHEMA`
- `AEI_UI`
- `CACHE`
- `CHECKPOINT`
- `DISTRIBUTION`
- `VERSION_MIGRATION`

Freezing this semantic interface does not freeze AEI production-system architecture.

## 25. Non-authorization

This candidate does not authorize:

- Direction design or implementation;
- positive or negative Direction judgments;
- support/conflict conclusions;
- six-chain implementation;
- four-mirror implementation;
- mapped-position judgment;
- Story Function;
- Chapter Theme;
- higher correspondence;
- AEI feature expansion;
- production AEI identity, persistence, publication, JSON schema or UI.

## 26. Approved freeze closure

All freeze closure gates have passed:

```text
F1_TYPE_AND_ENUM_CLOSURE: PASS
F2_INVARIANT_ACCEPTANCE_FIXTURE_CLOSURE: PASS
F3_BUNDLE_CONTRACT_CLOSURE: PASS
F4_CONTRACT_CONSISTENCY: PASS
F5_HISTORICAL_CLEANUP: PASS
OPEN_NORMATIVE_QUESTIONS: 0
SEMANTIC_CHANGES_FROM_VALIDATED_PILOT: 0
NEW_AEI_CAPABILITIES: 0
DIRECTION_CAPABILITIES: 0
```

Owner approval freezes this semantic interface Contract. This approval does not authorize Direction design or implementation, production-system architecture, or later AEI capabilities.
