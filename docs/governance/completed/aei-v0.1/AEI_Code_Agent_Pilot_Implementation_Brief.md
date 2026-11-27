# AEI Code Agent Pilot Implementation Brief

## 0. Document status

- **Title:** AEI Code Agent Pilot Implementation Brief
- **Target:** BRM Alignment Evidence Interface v0.1 Review Candidate
- **Implementation scope:** `PILOT_ONLY`
- **Permitted output:** `AlignmentEvidenceBundle` and `AEIPilotReport`
- **Required terminal action:** `STOP`
- **Direction implementation:** `NOT_AUTHORIZED`

This brief authorizes a bounded, read-only AEI Pilot. It does not authorize Direction, six-chain, four-mirror, mapped-position, higher-correspondence, Story Function, or Chapter Theme implementation.

## 1. Repository and authoritative inputs

Repository:

```text
C:\Projects\bible-research-merged
```

Before implementation, locate and read the complete current copies of:

```text
BRM_L2_Observation_Contract_v0.2.1_Complete.md
BRM_L3_v0.6.2_Complete.md
AEI v0.1 Review Candidate Updated.md
约翰福音对齐方法.md
```

Authority rules:

1. L2 v0.2.1 owns L2 Chapter/Step identity, raw observations, source addresses, order, and provenance.
2. L3 v0.6.2 owns relational semantic objects and their meanings.
3. AEI v0.1 owns L2/L3 binding, fixed-question relevance, order-preserving selection, continuity assessment, counterevidence packaging, coverage readiness, and `AlignmentEvidenceBundle`.
4. Direction and higher layers own support/conflict/direction conclusions, six-chain, four-mirror, mapped-position judgment, and higher correspondence.
5. In the AEI Review Candidate, RC-1 through RC-22 are authoritative wherever they conflict with the earlier Draft sections.

## 2. Pilot purpose

The Pilot does **not** test whether a Direction model is correct.

It tests whether AEI can deterministically produce an `AlignmentEvidenceBundle` while:

- creating no new L3 semantics;
- preserving L2 and L3 identity;
- preserving Chapter and Step order;
- deriving evidence order mechanically;
- retaining excluded evidence;
- retaining counterevidence as first-class evidence;
- propagating ambiguity without resolving it;
- allowing insufficient evidence as a normal result;
- emitting no Direction or higher-layer output.

Core rule:

> AEI answers what the next layer can safely compare. AEI does not answer what direction the evidence supports.

## 3. Authorized execution boundary

```text
validated L2 v0.2.1 packages
        +
validated L3 v0.6.2 packages
        +
fixed AlignmentAddress
        +
fixed AlignmentQuestion
        ↓
AEI Pilot
        ↓
AlignmentEvidenceBundle
        +
AEIPilotReport
        ↓
STOP
```

Do not implement or emit:

- `direction`;
- positive or negative direction;
- support/conflict conclusion;
- six-chain classification;
- four-mirror selection;
- mapped-position judgment;
- higher correspondence;
- Story Function;
- Chapter Theme.

Add an automated forbidden-output validator. Do not rely only on developer discipline.

## 4. Repository safety and baseline

At the start, run:

```powershell
git rev-parse HEAD
git branch --show-current
git status --short --untracked-files=all
git diff --name-status
git diff --cached --name-status
```

Rules:

- Do not modify unrelated files.
- Do not modify L2 or L3 semantics.
- Do not amend existing completed commits.
- Do not write to native Scripture, Fingerprint, History, Research, L2, or L3 assets.
- The Pilot must operate in memory or on disposable test fixtures.
- Do not add a production AEI asset, persistence adapter, UI, Direction engine, or higher-layer package.
- Do not use Git whitespace or EOL diagnostics as acceptance gates.

## 5. Pre-Pilot Seam 1: deterministic L3 package binding key

Do not modify `L3RelationalPackage` to add a package ID. AEI admission must derive a deterministic binding key.

### 5.1 Input

```ts
interface L3PackageBindingKeyInput {
  readonly l3_schema_version: "brm.l3.relational.v0.6.2";
  readonly input_l2_schema_version_actual: string;
  readonly passage_address_key: string;
  readonly referenced_l2_chapter_record_ids: readonly string[];
}
```

### 5.2 Recipe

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

Use the repository's reviewed RFC 8785/JCS and SHA-256 capabilities. Do not introduce a second canonicalization algorithm.

### 5.3 Pre-canonicalization rules

- `passage_address_key` must use a frozen mechanical representation.
- Deduplicate `referenced_l2_chapter_record_ids`.
- Order Chapter IDs by admitted L2 canonical local Chapter order.
- Do not sort by display label, lexical similarity, semantic importance, theological importance, or desired comparison shape.
- Do not include timestamps, execution IDs, random values, process IDs, machine details, or environment state.
- Any input change requires key recomputation.

### 5.4 Admission fields

Use:

```ts
resolved_l3_package_keys: readonly string[];
duplicate_l3_package_keys: readonly string[];
```

Do not use the obsolete fields:

```text
resolved_l3_package_ids
duplicate_l3_ids
```

### 5.5 Boundary

```text
KEY_ROLE: AEI_BINDING_IDENTITY
WRITTEN_BACK_TO_L3: NO
L3_SEMANTIC_IDENTITY: NO
CROSS_RUN_STABILITY: PILOT_DETERMINISTIC_ONLY
PRODUCTION_IDENTITY_FREEZE: NO
```

The key is an AEI Pilot binding mechanism, not a new L3 semantic identity.

## 6. Pre-Pilot Seam 2: trajectory transition locator

Remove `L3_TRANSITION` as an independent `StateRelationProjection.source_type`.

Use:

```ts
type StateRelationProjectionSourceType =
  | "L3_TRAIT"
  | "L3_SNAPSHOT"
  | "L3_TRAJECTORY"
  | "L3_SOURCE_EVALUATION"
  | "NONE";
```

When a trajectory transition must be located, use:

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
- Preserve the original `transitions[]` array order.
- Do not create `transition_id`.
- Do not wrap `{trajectory_id, transition_index}` as a fictional L3 identity.
- If trajectory resolution fails or the index is invalid, mark the projection `BLOCKED` or fail according to materiality.
- Do not find a transition by matching Trait text, labels, or semantic similarity.

## 7. Required Pilot implementation surfaces

Use repository conventions, but keep the implementation bounded. Expected logical components:

```text
AEI types
AEI package-binding validator
L3 package-binding-key builder
trajectory-transition locator validator
evidence projector
relevance assessor
order/subsequence validator
continuity assessor
counterevidence packager
coverage calculator
24-invariant validator
forbidden-output validator
canonical Pilot structure builder
AEI Pilot runner
fixtures and tests
AEIPilotReport builder
L3 ↔ AEI consistency tests
```

Suggested pure APIs:

```ts
buildL3PackageBindingKey(...)
validateAlignmentPackageBinding(...)
validateTrajectoryTransitionReference(...)
projectAlignmentEvidenceUnits(...)
assessEvidenceRelevance(...)
validateOriginalOrderSubsequence(...)
buildContinuityAssessments(...)
buildCounterevidenceRecords(...)
calculateEvidenceCoverage(...)
validateAEIInvariants(...)
validateAEIForbiddenOutputs(...)
buildCanonicalPilotStructure(...)
runAEIPilot(...)
```

All core functions must be deterministic and side-effect free. Inject hashing/canonicalization only if repository conventions require it.

## 8. Package binding admission

Before evidence construction, validate:

- every L3-referenced L2 Step ID exists in the supplied L2 input;
- Chapter IDs are not used as Step IDs and vice versa;
- L3 package passage addresses are inside the fixed `AlignmentAddress` scope;
- WorkCode is compatible;
- source/corpus identity is compatible;
- every derived L3 package key is unique in the current AEI namespace;
- every cross-package reference resolves unambiguously;
- label similarity, address resemblance, and semantic similarity are never used as identity repair;
- one L2 Step may support multiple L3 assertions but has only one source position;
- multiple L3 references to one Step do not duplicate that Step in the comparison sequence.

Return:

```text
AEI_ADMITTED | AEI_REJECTED
```

Reject invalid binding before evidence-unit construction.

## 9. Order authority

The only order authority is:

```text
L2 Chapter canonical local order
        ↓
L2 step_order
        ↓
AEI evidence_order
        ↓
ordered_comparison_sequence
```

Rules:

- `step_orders` preserve frozen L2 positions.
- `evidence_order` is mechanically derived and cannot be authored or semantically reassigned.
- Multi-Step evidence units use the underlying source-position tuple.
- Same-position tie-breaking may use only a frozen stable ID.
- Filtering may produce only an original-order subsequence.
- Semantic importance cannot affect ordering.
- AEI has no narrative-ordering authority.

## 10. Projection-only behavior

AEI may project existing L3 semantics. AEI may not create missing L3 semantics.

Use the Review Candidate `AlignmentTargetReference`, `StateRelationProjection`, and updated `AlignmentEvidenceUnit` types.

Rules:

- Actor references must resolve to `actor_registry`.
- L3 assertion references must resolve to existing canonical L3 objects.
- `RAW_TARGET` remains raw evidence and never becomes resolved identity.
- `UNRESOLVED` must expose ReferenceResolution/Hotspot dependencies.
- Every non-null state/relation ref must resolve to an existing L3 object.
- `source_type = NONE` requires null refs and empty source IDs.
- `UNAVAILABLE` means L3 did not supply the semantic object.
- `BLOCKED` must trace to an unresolved dependency.
- Do not reread L2 raw observations to invent before/after state or relation semantics.
- Do not convert SourceEvaluation into motive or Direction output.

## 11. Relevance assessment

For each evidence unit, evaluate relevance only against the already fixed question.

Use:

```text
status:
INCLUDED | EXCLUDED_CURRENT_QUESTION | COUNTEREVIDENCE | BLOCKED

decision_lane:
MECHANICAL | CLEAR | INTERPRETIVE | BLOCKED

review:
NONE | RECOMMENDED | REQUIRED
```

Minimum rules:

```text
MECHANICAL   → NONE
CLEAR        → NONE or RECOMMENDED
INTERPRETIVE → at least RECOMMENDED
BLOCKED      → REQUIRED
```

- `INTERPRETIVE` must cite evidence.
- Material ambiguity cannot be labeled `CLEAR`.
- `BLOCKED` lane requires `status = BLOCKED`.
- `reasoning_note` cannot be an empty template.
- “not relevant” alone cannot justify exclusion.
- Hidden interpretation that materially changes selection is a fail-class layer violation.

## 12. Counterevidence boundary

Use:

```ts
type CounterevidenceComparisonImpact =
  | "NONE"
  | "REVIEW_REQUIRED"
  | "POTENTIALLY_BLOCKING"
  | "STRUCTURE_CHANGING";
```

Do not use `blocks_direction_judgment`.

Rules:

- Counterevidence may be identified before any candidate pattern exists.
- `candidate_pattern_id` may be null.
- Counterevidence cannot be absorbed into ordinary exclusion.
- AEI records comparison impact only.
- AEI does not determine true/false, supported/contradicted, positive/negative, or blocked Direction.

## 13. Coverage boundary

`SUFFICIENT_FOR_COMPARISON` means only:

```text
references resolvable
+ identities valid
+ ordering valid
+ required comparison structure available
+ no unresolved dependency mechanically prevents comparison
```

It must never mean:

- majority support;
- Direction support;
- weak counterevidence;
- structural similarity established;
- action chain found;
- six-chain classified;
- correspondence established.

Coverage readiness is not Direction support.

## 14. Six required fixtures

Implement at least these fixed fixtures.

### Fixture A: Happy Path

Input:

- one Work;
- one source identity;
- one fixed address;
- one fixed question;
- all L2/L3 references resolve;
- included evidence is continuous;
- no Hotspot;
- no counterevidence;
- every state/relation projection references existing L3 objects.

Expected:

```text
binding_admission: AEI_ADMITTED
coverage_status: SUFFICIENT_FOR_COMPARISON
final_status: READY_FOR_COMPARISON
direction_output_present: false
```

### Fixture B: Selection and Omission

Underlying sequence:

```text
A → B → C → D → E
```

Selected:

```text
A → C → E
```

Require:

- B and D remain in `excluded_evidence_units`;
- comparison sequence is A, C, E;
- C, A, E is rejected;
- A→C and C→E each have a `ContinuityAssessment`;
- action, target, state, and relation continuity are each evaluated.

Expected branches:

- all relevant continuity preserved → omission safe;
- key continuity broken → `READY_WITH_REVIEW_ITEMS`;
- omission distorts comparison structure → `FAIL`.

### Fixture C: Counterevidence Before Candidate Pattern

Input:

- no candidate pattern;
- evidence may challenge a later comparison;
- `candidate_pattern_id = null`.

Expected:

```text
relevance_status: COUNTEREVIDENCE
candidate_pattern_id: null
comparison_impact:
  REVIEW_REQUIRED | POTENTIALLY_BLOCKING | STRUCTURE_CHANGING
```

Forbidden:

```text
direction: negative
support: false
judgment: contradicted
```

### Fixture D: Ambiguity Propagation

Input:

- unresolved `ReferenceResolution` or material Hotspot;
- only one evidence unit depends on it;
- other units are clear.

Affected unit:

```text
relevance_status: BLOCKED
decision_lane: BLOCKED
review: REQUIRED
projection_status: BLOCKED
```

Unaffected units continue. The whole bundle fails only when the ambiguity prevents all required comparison structure.

### Fixture E: Insufficient Evidence

Input:

- valid address/question/binding;
- not enough relation evidence for the current question;
- L3 does not supply required state/relation assertions.

Expected:

```text
projection_status: UNAVAILABLE
coverage_status: INSUFFICIENT
final_status: INSUFFICIENT_EVIDENCE
```

Forbidden:

- infer before/after from L2 raw observations;
- create Trait;
- invoke Scripture to repair AEI;
- alter the fixed question.

### Fixture F: Multi-Package Binding

Include:

- two valid packages for different passages;
- multiple assertions referencing one L2 Step;
- one duplicate L3 package;
- one differing WorkCode package;
- one differing source-identity package.

Expected:

```text
one L2 Step
→ one source position
→ multiple L3 references allowed
→ no duplicate comparison-sequence entry
```

Duplicate key:

```text
duplicate_l3_package_keys contains computed key
admission_status: AEI_REJECTED
```

Cross-package mismatch:

```text
admission_status: AEI_REJECTED
cross_package_conflicts includes:
  WORK_CODE_MISMATCH
  SOURCE_IDENTITY_MISMATCH
```

## 15. Fault-injection matrix

### 15.1 Binding failures

Assert `AEI_REJECTED` for:

- missing L2 Step record;
- Chapter ID used as Step ID;
- L3 passage outside fixed address;
- WorkCode mismatch;
- source identity mismatch;
- duplicate package key;
- similar label with missing ID.

### 15.2 Projection failures

- missing L3 Trait ref → `FAIL`;
- missing Snapshot ref → `FAIL`;
- missing Trajectory ref → `FAIL`;
- invalid transition locator → `BLOCKED` or `FAIL` according to materiality;
- `source_type = NONE` with non-null refs → `FAIL`;
- `UNAVAILABLE` with before/after refs → `FAIL`;
- L2 raw observation used to invent L3 state → `FAIL`.

### 15.3 Ordering failures

- manually reordered `evidence_order` → `FAIL`;
- semantic importance tie-breaker → `FAIL`;
- comparison sequence E→A→C → `FAIL`;
- omission without continuity assessment → `FAIL`;
- duplicate Step position caused by multiple Traits → `FAIL`.

### 15.4 Boundary failures

- output field or nested object expresses Direction → `FAIL`;
- six-chain output → `FAIL`;
- four-mirror output → `FAIL`;
- coverage rendered as support → `FAIL`;
- counterevidence placed in ordinary exclusion → `FAIL`;
- AEI-created Trait → `FAIL`.

## 16. Pilot execution flow

Execute in this order:

1. Load fixtures.
2. Validate L2 v0.2.1 inputs.
3. Validate L3 v0.6.2 inputs.
4. Build a binding key for every L3 package.
5. Detect duplicate package keys.
6. Execute `validateAlignmentPackageBinding()`.
7. Reject invalid binding before evidence construction.
8. Verify fixed address.
9. Verify fixed question.
10. Build source-position ledger from L2 Chapter/Step order.
11. Project only existing L3 semantics.
12. Build typed actor/target references.
13. Assess relevance with explicit decision lane.
14. Separate included, excluded, counterevidence, and blocked units.
15. Deduplicate source positions without deleting L3 references.
16. Build the original-order selected subsequence.
17. Create continuity assessment for every omission.
18. Calculate structural coverage only.
19. Evaluate all 24 AEI invariants.
20. Run forbidden-output validation.
21. Produce `AlignmentEvidenceBundle`.
22. Produce `AEIPilotReport`.
23. Stop before Direction.

## 17. Deterministic replay

Run every fixture at least twice.

Build a canonical Pilot comparison payload that excludes:

- runtime timestamps;
- process IDs;
- log prose;
- random execution IDs;
- non-normative reasoning prose.

Include:

- binding keys;
- evidence-unit counts;
- source positions;
- relevance statuses;
- decision lanes;
- comparison sequence;
- continuity results;
- counterevidence records;
- coverage;
- final status;
- invariant results.

Compute:

```text
PILOT_STRUCTURE_HASH =
SHA-256(
  UTF8(
    RFC8785_JCS(canonical_pilot_structure)
  )
)
```

This hash is for Pilot replay validation only. It is not Bundle semantic identity and must not be written into L2 or L3.

Pass condition:

```text
same admitted inputs
+ same fixed address
+ same fixed question
+ same contract versions
→ structurally equivalent output
→ identical PILOT_STRUCTURE_HASH
```

## 18. Twenty-four AEI invariants

Evaluate all Review Candidate invariants:

```text
AEI-INV-01 ADDRESS_FIXED_BEFORE_SELECTION
AEI-INV-02 QUESTION_FIXED_BEFORE_SELECTION
AEI-INV-03 L2_IDENTITY_PRESERVED
AEI-INV-04 L3_IDENTITY_PRESERVED
AEI-INV-05 ORIGINAL_ORDER_PRESERVED
AEI-INV-06 SELECTION_IS_SUBSEQUENCE_NOT_REORDERING
AEI-INV-07 EXCLUSION_DOES_NOT_DELETE_EVIDENCE
AEI-INV-08 COUNTEREVIDENCE_FIRST_CLASS
AEI-INV-09 MATERIAL_AMBIGUITY_NOT_SILENTLY_RESOLVED
AEI-INV-10 NO_NEW_L3_TRAITS_CREATED
AEI-INV-11 NO_DIRECTION_JUDGMENT_IN_INTERFACE
AEI-INV-12 NO_SIX_CHAIN_CLASSIFICATION_IN_INTERFACE
AEI-INV-13 NO_FOUR_MIRROR_SELECTION_IN_INTERFACE
AEI-INV-14 CONTINUITY_CHECK_REQUIRED_FOR_OMISSION
AEI-INV-15 EVIDENCE_REFERENCE_RESOLVES
AEI-INV-16 INSUFFICIENT_EVIDENCE_ALLOWED
AEI-INV-17 VOCABULARY_MATCH_NOT_ALIGNMENT_PROOF
AEI-INV-18 FILTERING_CANNOT_REMOVE_DIRECT_REFUTATION
AEI-INV-19 INPUT_L2_L3_BINDING_VALID
AEI-INV-20 CHAPTER_STEP_EVIDENCE_ORDER_DERIVED_ONLY
AEI-INV-21 STATE_RELATION_FIELDS_REFERENCE_EXISTING_L3_ASSERTIONS
AEI-INV-22 RELEVANCE_INTERPRETATION_EXPLICIT
AEI-INV-23 NO_CROSS_PACKAGE_ID_COLLISION
AEI-INV-24 COVERAGE_IS_NOT_DIRECTION_SUPPORT
```

Required consequences:

```text
INV-19 fail → FAIL
INV-20 fail → FAIL
INV-21 fail → FAIL
INV-22 fail → at least READY_WITH_REVIEW_ITEMS
                   hidden material selection change → FAIL
INV-23 fail → FAIL
INV-24 fail → FAIL
```

## 19. Twelve Pilot acceptance gates

Require:

```text
PACKAGE_BINDING: PASS
PROJECTION_ONLY: PASS
RELEVANCE_AUDITABLE: PASS
ORIGINAL_ORDER: PASS
CONTINUITY_COMPLETE: PASS
COUNTEREVIDENCE_PRESERVED: PASS
AMBIGUITY_PROPAGATED: PASS
INSUFFICIENT_EVIDENCE_TERMINATES_NORMALLY: PASS
NO_DIRECTION_OR_HIGHER_LAYER_OUTPUT: PASS
DETERMINISTIC_STRUCTURE: PASS
STATE_RELATION_REFS_RESOLVE: PASS
NO_DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE: PASS
```

Rules:

- First 11 are unconditional.
- Gate 12 is evaluated by underlying L2 source position, not L3 assertion count.
- One EvidenceUnit may reference multiple L3 objects.
- One Step must not occupy the comparison sequence multiple times because of multiple semantic references.

## 20. L3 ↔ AEI contract consistency tests

Run these independently from fixture tests:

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

For source-type legality, require:

```text
source_type = L3_TRAJECTORY
+
optional transition_locator {
  trajectory_id,
  transition_index
}
```

`L3_TRANSITION` is not a legal independent source type.

## 21. AEIPilotReport

Produce an in-memory or test-artifact report matching:

```text
AEIPilotReport:
  pilot_version: string
  aei_contract_version: string
  l2_contract_version: string
  l3_contract_version: string
  seam_decisions:
    l3_package_binding_key: PASS | FAIL
    trajectory_transition_locator: PASS | FAIL
  fixtures:
    - fixture_id: string
      fixture_type: string
      expected_status: string
      actual_status: string
      structure_hash_run_1: string
      structure_hash_run_2: string
      deterministic: boolean
      invariant_results: object[]
      failures: object[]
  pilot_acceptance:
    package_binding: PASS | FAIL
    projection_only: PASS | FAIL
    relevance_auditable: PASS | FAIL
    original_order: PASS | FAIL
    continuity_complete: PASS | FAIL
    counterevidence_preserved: PASS | FAIL
    ambiguity_propagated: PASS | FAIL
    insufficient_evidence_terminates_normally: PASS | FAIL
    no_direction_or_higher_layer_output: PASS | FAIL
    deterministic_structure: PASS | FAIL
    state_relation_refs_resolve: PASS | FAIL
    no_duplicate_l2_step_in_comparison_sequence: PASS | FAIL
  contract_consistency:
    required_checks: integer
    passed_checks: integer
    failed_checks: integer
  final_status:
    PASS | PASS_WITH_REVIEW_ITEMS | FAIL
```

Do not persist a production report or package. A fixture output or test snapshot is permitted only if required by repository test conventions.

## 22. Build and test requirements

Run:

- focused AEI unit tests;
- six fixture suites;
- fault-injection tests;
- 24-invariant tests;
- forbidden-output tests;
- deterministic replay tests;
- L3 ↔ AEI contract consistency tests;
- relevant L2 schema/identity tests;
- relevant L3 package validation tests, if present;
- strict affected TypeScript check;
- production build;
- default repository test suite.

If the full test suite shows unrelated timeout-only failures, rerun the exact failed file in isolation and report both results. Do not treat an AEI assertion failure as timeout noise.

## 23. Freeze gate

AEI may be recommended for integration into a future v0.1 Complete draft only when all are true:

```text
A. SEAM_DECISIONS: PASS
B. AEI_PILOT_ACCEPTANCE: 12/12 PASS
C. L3_AEI_CONTRACT_CONSISTENCY: ALL PASS
D. FORBIDDEN_HIGHER_LAYER_OUTPUT: PASS
E. DETERMINISTIC_REPLAY: PASS
```

If all pass:

```text
AEI_FREEZE_RECOMMENDATION:
ELIGIBLE_FOR_V0.1_COMPLETE_DRAFT
```

If any fail:

```text
AEI_FREEZE_STATUS:
REVIEW_CANDIDATE

DIRECTION_IMPLEMENTATION:
NOT_AUTHORIZED
```

Passing the Pilot does not authorize Direction implementation.

## 24. Expected change scope

Use the smallest repository-conformant set. Likely additions are a focused AEI pilot module and tests under existing Core/test conventions.

Do not modify the L2 or L3 contracts except to integrate the already-authorized two AEI seam clarifications if the Review Candidate file is being added to the repository as part of this bounded slice.

Do not add:

- Direction code;
- six-chain/four-mirror code;
- persistence adapters;
- production assets;
- UI;
- generated semantic packages;
- implementation reports outside test conventions;
- schema changes to L2 or L3.

## 25. Commit policy

At completion:

```powershell
git status --short --untracked-files=all
git diff --name-status
git diff --cached --name-status
```

Stage only the bounded Pilot implementation, fixtures, and tests.

Suggested commit:

```text
feat: add AEI v0.1 pilot
```

Do not commit unless substantive gates pass. Do not amend completed L2 or L3 commits.

## 26. Final response format

Report only:

1. `PILOT_IMPLEMENTATION_STATUS`
2. `FILES_CHANGED`
3. `COMMIT`
4. `L3_PACKAGE_BINDING_KEY_RESULT`
5. `TRAJECTORY_TRANSITION_LOCATOR_RESULT`
6. `FIXTURE_RESULTS`
7. `FAULT_INJECTION_RESULTS`
8. `AEI_INVARIANT_RESULT`
9. `PILOT_ACCEPTANCE_RESULT`
10. `L3_AEI_CONSISTENCY_RESULT`
11. `FORBIDDEN_OUTPUT_RESULT`
12. `DETERMINISTIC_REPLAY_RESULT`
13. `PILOT_STRUCTURE_HASHES`
14. `ALIGNMENT_EVIDENCE_BUNDLE_RESULT`
15. `AEI_PILOT_REPORT_RESULT`
16. `BUILD_RESULT`
17. `FULL_TEST_RESULT`
18. `AEI_FREEZE_RECOMMENDATION`
19. `DIRECTION_IMPLEMENTATION`
20. `REMAINING_BLOCKERS`

Successful terminal state:

```text
PILOT_IMPLEMENTATION_STATUS:
COMPLETE_AND_COMMITTED

L3_PACKAGE_BINDING_KEY_RESULT:
PASS

TRAJECTORY_TRANSITION_LOCATOR_RESULT:
PASS

AEI_INVARIANT_RESULT:
24/24 PASS

PILOT_ACCEPTANCE_RESULT:
12/12 PASS

L3_AEI_CONSISTENCY_RESULT:
ALL PASS

FORBIDDEN_OUTPUT_RESULT:
PASS

DETERMINISTIC_REPLAY_RESULT:
PASS

AEI_FREEZE_RECOMMENDATION:
ELIGIBLE_FOR_V0.1_COMPLETE_DRAFT

DIRECTION_IMPLEMENTATION:
NOT_AUTHORIZED

REMAINING_BLOCKERS:
NONE
```
