# BRM AEI v0.1 Owner Normative Correction Authorization

## 0. Decision Status

```yaml
DOCUMENT_ROLE: OWNER_NORMATIVE_CORRECTION_AUTHORIZATION
TARGET_CONTRACT: BRM Alignment Evidence Interface v0.1
CURRENT_PHASE: CONTRACT_FREEZE_CLOSURE
CURRENT_FREEZE_RECOMMENDATION: RETURN_FOR_NORMATIVE_REVIEW
AEI_PILOT_VALIDATION: PRESERVED
FREEZE_CLOSURE: PAUSED
DOCUMENT_CORRECTION: AUTHORIZED
EXECUTABLE_BEHAVIOR_CHANGE: NOT_AUTHORIZED
DIRECTION_IMPLEMENTATION: NOT_AUTHORIZED
```

---

## 1. Owner Decision

Owner accepts the Code Agent stop decision.

The current issue is a Contract-document drift, not evidence that the validated AEI Pilot failed.

```yaml
CODE_AGENT_STOP: CORRECT
CAUSE: COMPLETE_DRAFT_TO_EXECUTABLE_BUNDLE_DRIFT
PILOT_INVALIDATED: NO
REQUIRED_ACTION: OWNER_AUTHORIZED_DOCUMENT_CORRECTION
CODE_CHANGE_REQUIRED: NO_UNLESS_SEPARATELY_AUTHORIZED
FREEZE_CLOSURE: PAUSED
```

The validated executable AEI Pilot Contract is authoritative for the **exact `AlignmentEvidenceBundle` field shape and exact supporting type names** wherever the Complete Draft introduced a provisional field, provisional type name, or inconsistent definition.

This decision authorizes **document-only normative correction**.

It does **not** authorize changes to validated executable AEI behavior.

---

## 2. Normative Questions to Resolve

At minimum, closure must resolve the following without guessing.

### NQ-1 Package binding admission representation

The Complete Draft currently describes `binding_admission` as a direct `AlignmentEvidenceBundle` field, while the validated executable Bundle must be treated as authority for whether that field actually exists there.

Owner decision:

> **Do not add `binding_admission` to `AlignmentEvidenceBundle` unless it already exists in the validated executable Bundle.**

The corrected document must record the actual validated location and role of package binding admission, whether it is:

- a precondition to Bundle construction;
- a separate Pilot/admission result;
- carried in another existing structure;
- or present in the Bundle under an already validated path.

No new field may be invented to make the document more self-contained.

### NQ-2 Execution summary type and final-status path

The Complete Draft uses `AEIExecutionSummary`, while the validated executable Contract must determine the exact existing type name and field set.

Owner decision:

> **Use the exact validated executable summary type name and exact validated fields.**

The existing validated final-status path must be preserved if confirmed by executable evidence:

```text
bundle.execution_summary.final_status
```

The correction must not create a new final-status field merely to simplify documentation.

---

## 3. Required Correction Principle

```text
Validated executable AEI Pilot semantics
        ↓
Exact Contract-document transcription
        ↓
Complete Draft corrected
```

Not:

```text
Provisional Complete Draft
        ↓
Rewrite validated executable behavior to match it
```

The governing rule is:

> **已经通过验证的实现不应为了匹配后来整理且含 provisional definitions 的文档而被反向改写。先把文档校准到已验证 Contract，再恢复 Freeze Closure。**

---

## 4. Authorized Correction Scope

Only the bounded correction required to remove validated Contract drift is authorized.

### Authorized

1. Extract the exact validated definitions of:
   - `AlignmentEvidenceBundle`;
   - the validated execution-summary type;
   - `AlignmentPackageBindingAdmission`;
   - every supporting type directly referenced by the Bundle definition.
2. Produce an exact field-level comparison between the executable Contract and the Complete Draft.
3. Correct `BRM_Alignment_Evidence_Interface_v0.1_Complete_Draft.md` so the normative Bundle contract records the validated executable Contract exactly.
4. Correct provisional type names to the exact validated type names.
5. Record the actual existing package-binding admission location/role.
6. Preserve the validated final-status path.
7. Update read-only Contract-consistency evidence where needed.
8. Record the correction as a distinct normative-correction change.

### Not authorized

- changing `aeiTypes.ts` merely to match the Draft;
- changing `aeiPilot.ts` behavior;
- changing fixture semantics;
- changing Pilot acceptance behavior;
- adding new AEI Bundle fields;
- renaming validated types unless the executable Contract already uses the new name;
- changing package binding behavior;
- changing projection behavior;
- changing final-status semantics;
- changing the 24 invariants;
- changing the 12 acceptance gates;
- changing six validated fixture kinds;
- changing Direction boundaries;
- implementing Direction, six-chain or four-mirror behavior;
- creating the Freeze Candidate in the same correction step.

---

## 5. Required Drift Matrix

Before correcting the Draft, produce a field/type drift matrix with at least:

```text
ITEM
EXECUTABLE_CONTRACT
COMPLETE_DRAFT
DRIFT_TYPE
OWNER_RESOLUTION
CORRECTED_DOCUMENT_TARGET
VALIDATION_EVIDENCE
```

Minimum required entries:

```text
AlignmentEvidenceBundle field set
binding_admission
execution_summary
execution summary type name
execution summary field set
final_status path
all directly referenced Bundle supporting types
```

Example resolution pattern:

```text
ITEM: binding_admission
EXECUTABLE_CONTRACT: <actual validated shape>
COMPLETE_DRAFT: required Bundle field
OWNER_RESOLUTION: use executable Contract exactly; remove document-only Bundle field if absent
```

```text
ITEM: execution_summary
EXECUTABLE_CONTRACT: <exact validated type>
COMPLETE_DRAFT: AEIExecutionSummary
OWNER_RESOLUTION: use exact executable type name and field set
```

---

## 6. Correction Acceptance Gate

The correction slice is accepted only if:

```yaml
BUNDLE_FIELD_DIFF: 0
EXECUTION_SUMMARY_TYPE_DIFF: 0
EXECUTION_SUMMARY_FIELD_DIFF: 0
FINAL_STATUS_PATH: EXPLICIT_AND_MATCHED
DOCUMENT_ONLY_BUNDLE_FIELDS: 0
UNDECLARED_EXECUTABLE_BUNDLE_FIELDS: 0
SUPPORTING_TYPE_NAME_DRIFT: 0
SEMANTIC_CHANGE_FROM_VALIDATED_PILOT: NONE
EXECUTABLE_AEI_BEHAVIOR_CHANGE: 0
NEW_AEI_CAPABILITIES: 0
DIRECTION_CAPABILITIES: 0
```

If any difference cannot be resolved without changing validated executable semantics:

```yaml
CORRECTION_STATUS: STOP
FREEZE_RECOMMENDATION: RETURN_FOR_NORMATIVE_REVIEW
```

Do not invent a default.

---

## 7. Freeze Closure Resume Rule

The existing F1–F5 Contract Freeze Closure remains paused until the correction acceptance gate passes.

After the document-only correction is complete:

```text
Correct Complete Draft
        ↓
Verify zero Bundle/type drift
        ↓
Resume full F1–F5 Contract Freeze Closure
```

The correction itself does **not** authorize creation of the Freeze Candidate.

The Freeze Candidate may only be prepared after the resumed F1–F5 closure independently passes all Owner gates.

---

## 8. Owner Governance Boundary

```yaml
AEI_PILOT: VALIDATED
AEI_INTERFACE_VALIDITY: PRESERVED
AEI_CONTRACT_DOCUMENT: REQUIRES_NORMATIVE_CORRECTION
AEI_CONTRACT_FREEZE_CLOSURE: PAUSED
DOCUMENT_ONLY_CORRECTION: AUTHORIZED
EXECUTABLE_SEMANTIC_CHANGE: PROHIBITED
PRODUCTION_SYSTEM_FREEZE: NOT_AUTHORIZED
DIRECTION_DESIGN: NOT_AUTHORIZED_BY_THIS_DECISION
DIRECTION_IMPLEMENTATION: NOT_AUTHORIZED
SIX_CHAIN_IMPLEMENTATION: NOT_AUTHORIZED
FOUR_MIRROR_IMPLEMENTATION: NOT_AUTHORIZED
```

This decision does not change the method-layer boundary that address/question/evidence preparation precede Direction judgment.

---

## 9. Required Development Return

Development should return only one of:

```text
DOCUMENT_CORRECTION_COMPLETE
RETURN_FOR_NORMATIVE_REVIEW
```

Required response body:

```text
CORRECTION_STATUS:
DOCUMENT_CORRECTION_COMPLETE | RETURN_FOR_NORMATIVE_REVIEW

FILES_CHANGED:
<exact repository-relative paths>

COMMITS:
<commit IDs>

DRIFT_MATRIX:
<evidence location>

BUNDLE_FIELD_DIFF:
0 | <count>

EXECUTION_SUMMARY_TYPE_DIFF:
0 | <count>

EXECUTION_SUMMARY_FIELD_DIFF:
0 | <count>

FINAL_STATUS_PATH:
<exact validated path> | UNRESOLVED

DOCUMENT_ONLY_BUNDLE_FIELDS:
0 | <count>

UNDECLARED_EXECUTABLE_BUNDLE_FIELDS:
0 | <count>

SUPPORTING_TYPE_NAME_DRIFT:
0 | <count>

SEMANTIC_CHANGE_FROM_VALIDATED_PILOT:
NONE | DETECTED

EXECUTABLE_AEI_BEHAVIOR_CHANGE:
0 | <count>

FREEZE_CLOSURE_RESUME_RECOMMENDATION:
AUTHORIZED | NOT_AUTHORIZED

DIRECTION_IMPLEMENTATION:
NOT_AUTHORIZED

REMAINING_NORMATIVE_QUESTIONS:
NONE | <list>
```

Only when all correction gates pass may development recommend:

```text
FREEZE_CLOSURE_RESUME_RECOMMENDATION: AUTHORIZED
```

The existing Owner Freeze Closure authorization then resumes at F1–F5. No additional AEI capability is authorized.
