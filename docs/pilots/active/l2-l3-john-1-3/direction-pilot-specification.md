# BRM Direction Real-Evidence Pilot 01 Specification

## CUVS John 1–3

```text
SPECIFICATION_ID:
BRM-DIRECTION-REAL-EVIDENCE-JOHN-1-3-01

SPECIFICATION_STATUS:
OWNER_PAUSED_UNVALIDATED_DRAFT

OWNER_DISPOSITION:
PRESERVED_FOR_FUTURE_DIRECTION_RESEARCH

INDEPENDENT_SPECIFICATION_REVIEW_COMPLETED:
NO

OWNER_SPECIFICATION_GATE_COMPLETED:
NO

DIRECTION_IMPLEMENTATION_AUTHORIZED:
NO

DIRECTION_EXECUTION_AUTHORIZED:
NO

DIRECTION_ASSESSMENT_CREATED:
NO

SIX_CHAIN_AUTHORIZED:
NO

FOUR_MIRROR_AUTHORIZED:
NO

CURRENT_RESEARCH_PRIORITY:
BEGIN_NEXT_L2_L3_PILOT

NEXT_DIRECTION_TASK:
NONE
```

## Owner pause decision

This document is preserved as a candidate bounded Direction Pilot
specification.

It has not received independent specification review or Owner Specification
Gate approval. It is not a frozen Contract and must not be used as execution
authority.

Direction work is paused indefinitely at the AEI Owner Gate boundary.

The approved John 1-3 AlignmentEvidenceBundle remains unchanged and approved
for possible future downstream input, but no downstream Direction task is
currently authorized.

The repository may begin a new L2/L3 extraction Pilot without completing,
reviewing, approving or implementing this Direction draft.

## 1. Purpose

This document defines a bounded first Direction pilot for the Owner-approved CUVS John 1–3 `AlignmentEvidenceBundle`.

The pilot is intended to answer one already-fixed question from one already-approved Bundle. It does not define a general Direction framework, does not classify the result into the six-chain model, and does not authorize Direction execution by itself.

The specification establishes:

1. the single authoritative input;
2. the fixed address and fixed question;
3. the evidence boundary;
4. permitted Direction judgments;
5. the `DirectionAssessment` output shape;
6. required invariants and fail-closed outcomes;
7. validation fixtures and review stages;
8. strict downstream prohibitions.

The pilot success criterion is:

```text
DIRECTION_FAITHFULLY_COMPARED_THE_APPROVED_BUNDLE
```

Pilot success does not require a supported or favorable Direction result.

## 2. Current upstream state

```text
L2:
APPROVED

L3:
APPROVED

AEI_INPUT:
APPROVED

AEI_EXECUTION:
APPROVED_COMPLETE

ALIGNMENT_EVIDENCE_BUNDLE:
APPROVED_FOR_DOWNSTREAM_INPUT

AEI_FINAL_STATUS:
READY_FOR_COMPARISON

EVIDENCE_COVERAGE:
SUFFICIENT_FOR_COMPARISON

DIRECTION:
NOT_AUTHORIZED

DIRECTION_CONTRACT:
NOT_FOUND_AS_FROZEN_AUTHORITY
```

The approved AEI stage processed sixteen evidence units:

```text
INCLUDED:
10

EXCLUDED_CURRENT_QUESTION:
6

COUNTEREVIDENCE:
0

BLOCKED:
0

CONTINUITY_ASSESSMENTS:
4
```

These approved dispositions are immutable inputs to Direction.

## 3. Pilot identity

```text
PILOT_NAME:
BRM Direction Real-Evidence Pilot 01: CUVS John 1–3

PILOT_DOMAIN:
SOURCE_AND_RESPONSE

ADDRESS_TYPE:
CHAPTER_RANGE

WORK_CODE:
CUVS

BOOK:
John

CHAPTERS:
[1, 2, 3]

CANONICAL_ADDRESS:
John 1-3
```

## 4. Fixed question

### 4.1 Question identity

```text
QUESTION_ID:
aei-question:john-1-3:source-and-response:v1

FIXED_BEFORE_DIRECTION_SCAN:
YES
```

### 4.2 Exact question text

> 这些章节中的证据如何表明生命、话语、权柄或行动的来源，以及人物如何回应这一来源？

### 4.3 Immutability rule

The Direction pilot must not:

- translate the question;
- paraphrase the question;
- broaden or narrow the question;
- replace it with a six-chain label;
- change it after reading the Bundle;
- rewrite it to improve support or coverage;
- introduce the proposition that a source has already been re-established;
- introduce an expected answer from a methodology document.

Any question mutation requires fail-closed termination.

## 5. Sole input authority

Direction input is exactly:

```text
AEI_OWNER_APPROVAL_MANIFEST
+
EXACT_APPROVED_ALIGNMENT_EVIDENCE_BUNDLE
```

Expected repository identities:

```text
OWNER_APPROVAL_MANIFEST:
docs/pilots/active/l2-l3-john-1-3/aei-approval-manifest.json

APPROVED_BUNDLE:
docs/pilots/active/l2-l3-john-1-3/aei-output/john-1-3.aei.json
```

The execution task must bind the exact paths, raw-file SHA-256 values, Bundle ID, interface version, final AEI status, and approval commit before Direction comparison begins.

### 5.1 Bundle-only evidence rule

```text
BUNDLE_ONLY_EVIDENCE:
REQUIRED
```

Direction must not read or use as evidence:

- Raw Scripture text;
- Scripture databases or Bible files;
- L2 JSON or L2 reports;
- L3 JSON or L3 reports;
- L2 or L3 approval narratives beyond identity verification;
- external evidence;
- commentary or secondary literature;
- research notes;
- methodology documents;
- expected source-chain position;
- expected six-chain classification;
- previous human conclusions about John 1–3.

Identity manifests may be read only to validate provenance. They may not supply additional substantive evidence.

### 5.2 Blind-evaluation rule

During Direction execution:

```text
METHODOLOGY_DOCUMENT_AS_EVIDENCE:
NOT_AUTHORIZED

EXPECTED_SIX_CHAIN_POSITION:
HIDDEN_FROM_EXECUTOR

EXPECTED_DIRECTION:
HIDDEN_FROM_EXECUTOR
```

The methodology expectation may be compared with the completed, independently reviewed Direction result only in a later Owner evaluation.

## 6. Evidence-disposition authority

The approved Bundle dispositions are immutable.

### 6.1 Included evidence

```text
INCLUDED
→ eligible to support, qualify, or complicate the current Direction judgment
```

Included evidence is not automatically positive evidence. An included unit may represent connection, acknowledgment, obedience, separation, distancing, misunderstanding, self-lowering, mixed response, or another approved AEI pattern.

### 6.2 Counterevidence

```text
COUNTEREVIDENCE
→ must participate explicitly in the judgment
```

Counterevidence must not be deleted, minimized, relabeled, or omitted from the final limitations.

### 6.3 Blocked evidence

```text
BLOCKED
→ cannot support a determinate Direction conclusion
```

Blocked evidence may be acknowledged in limitations and review items. It must not be counted as supporting evidence.

### 6.4 Excluded evidence

```text
EXCLUDED_CURRENT_QUESTION
→ preserved for audit but unavailable as positive Direction evidence
```

Excluded evidence must remain visible in an acknowledgment list, but Direction must not promote it to included, supporting, counterevidence, or blocked status.

### 6.5 Prohibited disposition changes

```text
EVIDENCE_RESELECTION:
PROHIBITED

EXCLUDED_TO_INCLUDED_PROMOTION:
PROHIBITED

INCLUDED_TO_EXCLUDED_DEMOTION:
PROHIBITED

COUNTEREVIDENCE_SUPPRESSION:
PROHIBITED

BLOCKED_EVIDENCE_PROMOTION:
PROHIBITED

NEW_EVIDENCE_CREATION:
PROHIBITED

BUNDLE_MODIFICATION:
PROHIBITED
```

## 7. Required Direction questions

The first Direction pilot contains two independent assessments and one bounded synthesis.

## 7.1 D1: Source Pattern Assessment

Question:

> Does the approved Bundle present a discernible source or authority pattern?

The assessment may describe only what the approved Bundle supports concerning:

- which approved actors or evidence objects function as source;
- which approved evidence objects represent a source;
- how life, word, authority, or action is linked to source;
- how source claims are acknowledged, received, rejected, misunderstood, or distanced;
- what limitations prevent a stronger conclusion.

The assessment must not be told in advance who the source is.

### Required D1 output

```text
source_pattern_disposition
source_pattern_summary
supporting_evidence_ids
counterevidence_ids
blocked_evidence_ids
limitations
review_items
```

## 7.2 D2: Actor Response Pattern Assessment

Question:

> What distinguishable actor-response patterns appear in relation to the source or authority pattern presented by the approved Bundle?

The assessment may compare approved patterns such as:

- acknowledging;
- obeying;
- connecting;
- self-lowering;
- separation or rejection;
- distancing;
- not understanding;
- mixed or incomplete response.

These labels may be used only when already represented by the approved Bundle. Direction must not create new L3 traits.

### Required D2 output

```text
actor_response_disposition
actor_response_summary
response_groups
supporting_evidence_ids
counterevidence_ids
blocked_evidence_ids
limitations
review_items
```

## 7.3 Combined Source-and-Response Direction

The combined assessment answers the fixed question without mapping it to a six-chain category.

Required output:

```text
combined_question_disposition
dominant_evidence_pattern
actor_response_pattern
supporting_evidence_ids
counterevidence_ids
blocked_evidence_ids
excluded_evidence_acknowledged_ids
limitations
review_items
```

The synthesis must preserve distinctions between source pattern and actor response. It must not reduce the result to evidence counting.

## 8. Allowed terminal dispositions

The first pilot may return exactly one combined disposition:

```text
SUPPORTED_DIRECTION
PARTIALLY_SUPPORTED_DIRECTION
MIXED_DIRECTION
INSUFFICIENT_EVIDENCE
BLOCKED_BY_AMBIGUITY
CONTRADICTED
```

### 8.1 SUPPORTED_DIRECTION

Use only when the approved included evidence presents a coherent source-and-response direction, no material counterevidence defeats it, no blocked evidence prevents determination, and limitations do not reduce the result to partial support.

This status does not mean that a source chain has been established.

### 8.2 PARTIALLY_SUPPORTED_DIRECTION

Use when a discernible direction exists, but the approved evidence supports only part of the fixed question, or material limitations prevent full support.

### 8.3 MIXED_DIRECTION

Use when the approved evidence presents materially different patterns that cannot be reduced to one unqualified direction, while still permitting a structured comparison.

Positive and negative actor responses do not automatically require `MIXED_DIRECTION`; the issue is whether the evidence patterns produce materially different answers to the fixed question.

### 8.4 INSUFFICIENT_EVIDENCE

Use when the approved Bundle does not contain enough eligible evidence to form a Direction assessment.

This is a successful fail-closed Pilot result.

### 8.5 BLOCKED_BY_AMBIGUITY

Use when blocked evidence, unresolved dependency, or structure-changing ambiguity prevents a determinate Direction judgment.

### 8.6 CONTRADICTED

Use when approved counterevidence or conflicting eligible evidence materially defeats the proposed direction.

## 9. Non-numeric judgment rule

Direction must not use a vote-counting rule such as:

```text
more supporting units than opposing units
→ SUPPORTED_DIRECTION
```

Counts are audit data, not the judgment algorithm.

The assessment must consider:

- evidence identity;
- semantic role;
- actor and response distinctions;
- source order;
- continuity metadata;
- counterevidence;
- blocked evidence;
- limitations;
- coverage inherited from AEI.

No confidence percentage or numeric probability is authorized in Pilot 01.

## 10. Continuity and order

Direction must preserve the Bundle's ordered comparison sequence and continuity assessments.

Direction may summarize across evidence units, but must not:

- reorder evidence to create a cleaner pattern;
- conceal omitted intervals;
- treat `OMISSION_SAFE` as evidence that omitted units support the conclusion;
- invent continuity beyond the Bundle;
- bypass an unresolved or broken continuity assessment.

The output must include:

```text
ordered_evidence_ids_used
continuity_assessment_ids_acknowledged
continuity_limitations
```

## 11. Proposed DirectionAssessment schema

```json
{
  "specification_version": "brm.direction.pilot.v0.1-draft",
  "assessment_id": "<deterministic-id>",
  "pilot_id": "BRM-DIRECTION-REAL-EVIDENCE-JOHN-1-3-01",
  "input_authority": {
    "aei_approval_manifest_path": "docs/pilots/active/l2-l3-john-1-3/aei-approval-manifest.json",
    "aei_approval_manifest_sha256": "<bound-at-execution>",
    "bundle_path": "docs/pilots/active/l2-l3-john-1-3/aei-output/john-1-3.aei.json",
    "bundle_id": "<exact-approved-bundle-id>",
    "bundle_raw_sha256": "<exact-approved-sha256>"
  },
  "fixed_address": {
    "work_code": "CUVS",
    "book": "John",
    "chapters": [1, 2, 3],
    "canonical_address": "John 1-3"
  },
  "fixed_question": {
    "question_id": "aei-question:john-1-3:source-and-response:v1",
    "question_text": "这些章节中的证据如何表明生命、话语、权柄或行动的来源，以及人物如何回应这一来源？",
    "unchanged": true
  },
  "evidence_boundary": {
    "bundle_only": true,
    "included_evidence_ids": [],
    "excluded_evidence_acknowledged_ids": [],
    "counterevidence_ids": [],
    "blocked_evidence_ids": [],
    "ordered_evidence_ids_used": [],
    "continuity_assessment_ids_acknowledged": []
  },
  "source_pattern_assessment": {
    "disposition": "<allowed-disposition>",
    "summary": "<bundle-grounded-description>",
    "supporting_evidence_ids": [],
    "counterevidence_ids": [],
    "blocked_evidence_ids": [],
    "limitations": [],
    "review_items": []
  },
  "actor_response_assessment": {
    "disposition": "<allowed-disposition>",
    "summary": "<bundle-grounded-description>",
    "response_groups": [
      {
        "response_label": "<approved-bundle-label-or-neutral-group-label>",
        "evidence_ids": [],
        "description": "<comparison-description>"
      }
    ],
    "supporting_evidence_ids": [],
    "counterevidence_ids": [],
    "blocked_evidence_ids": [],
    "limitations": [],
    "review_items": []
  },
  "combined_assessment": {
    "question_disposition": "<allowed-terminal-disposition>",
    "dominant_evidence_pattern": "<description>",
    "actor_response_pattern": "<description>",
    "supporting_evidence_ids": [],
    "counterevidence_ids": [],
    "blocked_evidence_ids": [],
    "limitations": [],
    "review_items": []
  },
  "validation": {
    "invariant_results": [],
    "all_invariants_pass": false,
    "direction_execution_status": "<status>"
  },
  "authorization_boundary": {
    "source_chain_classification_created": false,
    "six_chain_classification_created": false,
    "four_mirror_selection_created": false,
    "higher_correspondence_created": false,
    "external_evidence_used": false,
    "bundle_modified": false
  }
}
```

This schema is a Pilot specification proposal. It is not a frozen production Contract.

## 12. DirectionExecutionReport requirements

A later authorized execution must create a report containing:

### 12.1 Authority

- execution baseline HEAD;
- approved specification path and SHA-256;
- specification Owner Gate commit;
- AEI approval manifest path and SHA-256;
- Bundle path, Bundle ID, and raw SHA-256;
- Direction executor identity or executable authority, if one is later established.

### 12.2 Input validation

- fixed address match;
- fixed question match;
- Bundle identity match;
- AEI final status;
- evidence disposition counts;
- continuity count;
- unresolved-dependency count.

### 12.3 Direction result

- D1 disposition and evidence IDs;
- D2 disposition and evidence IDs;
- combined disposition;
- limitations;
- review items;
- invariant results;
- deterministic identity of output.

### 12.4 Boundary confirmation

```text
RAW_SCRIPTURE_READ:
NO

L2_READ_AS_EVIDENCE:
NO

L3_READ_AS_EVIDENCE:
NO

EXTERNAL_EVIDENCE_USED:
NO

METHODOLOGY_DOCUMENT_USED_AS_EVIDENCE:
NO

BUNDLE_MODIFIED:
NO

EVIDENCE_RESELECTED:
NO

SOURCE_CHAIN_CLASSIFICATION_CREATED:
NO

SIX_CHAIN_CLASSIFICATION_CREATED:
NO

FOUR_MIRROR_SELECTION_CREATED:
NO

HIGHER_CORRESPONDENCE_CREATED:
NO
```

## 13. Required invariants

### DIRECTION-INV-01: Approved Bundle only

Every substantive evidence claim resolves to the exact approved Bundle. No other evidence source is used.

### DIRECTION-INV-02: Fixed input immutability

The structured address, canonical address, fixed question ID, and exact question text are unchanged.

### DIRECTION-INV-03: Supporting references resolve

Every supporting evidence ID resolves to an `INCLUDED` evidence unit in the approved Bundle.

### DIRECTION-INV-04: Counterevidence completeness

Every Bundle counterevidence ID is present in the Direction assessment and participates in the judgment.

### DIRECTION-INV-05: Blocked evidence restriction

No blocked evidence unit supports a determinate disposition.

### DIRECTION-INV-06: Excluded evidence immutability

Every `EXCLUDED_CURRENT_QUESTION` unit remains excluded and is acknowledged for audit. No excluded unit is promoted.

### DIRECTION-INV-07: No new semantics

Direction creates no L2 observation, L3 trait, hotspot, reference resolution, contradiction, or evidence unit.

### DIRECTION-INV-08: Order preservation

Evidence references preserve the Bundle's ordered comparison sequence. Summaries do not imply a reordered evidentiary sequence.

### DIRECTION-INV-09: Continuity visibility

Every applicable Bundle continuity assessment is acknowledged. Broken, unresolved, or material continuity cannot be hidden.

### DIRECTION-INV-10: No vote-count determination

No disposition is based solely on evidence-unit counts.

### DIRECTION-INV-11: Valid insufficient result

`INSUFFICIENT_EVIDENCE` is accepted as a successful terminal result when supported by the Bundle.

### DIRECTION-INV-12: Supported is not chain classification

`SUPPORTED_DIRECTION` does not generate or imply source-chain or six-chain classification.

### DIRECTION-INV-13: Blind evaluation

Methodology expectations, expected chain position, and expected Direction are unavailable as evidence to the executor.

### DIRECTION-INV-14: Determinism

Identical approved input and identical approved execution authority produce the same canonical assessment identity and semantic output.

### DIRECTION-INV-15: Limitations required

Every terminal disposition contains an explicit limitations array, including an empty array when no limitation applies.

### DIRECTION-INV-16: Downstream prohibition

No output contains six-chain, four-mirror, Genesis correspondence, Revelation correspondence, higher correspondence, Story Function, or Chapter Theme.

## 14. Fail-closed conditions

The later Direction execution must stop without producing an approved assessment when:

```text
AEI_APPROVAL_MANIFEST_MISSING
AEI_APPROVAL_HASH_MISMATCH
BUNDLE_MISSING
BUNDLE_ID_MISMATCH
BUNDLE_HASH_MISMATCH
FIXED_ADDRESS_MISMATCH
FIXED_QUESTION_MISMATCH
AEI_FINAL_STATUS_NOT_COMPARABLE
UNRESOLVED_BUNDLE_REFERENCE
INVALID_EVIDENCE_DISPOSITION
EXCLUDED_EVIDENCE_PROMOTION
COUNTEREVIDENCE_OMISSION
BLOCKED_EVIDENCE_USED_AS_SUPPORT
MATERIAL_CONTINUITY_NOT_ACKNOWLEDGED
UNAUTHORIZED_EVIDENCE_SOURCE
BUNDLE_MUTATION
NONDETERMINISTIC_OUTPUT
PROHIBITED_DOWNSTREAM_CLASSIFICATION
INVARIANT_FAILURE
```

No manual override is authorized in Pilot 01.

## 15. Validation fixtures

A later implementation or executable specification must include at least the following fixtures.

### 15.1 Current approved real-evidence fixture

```text
INPUT:
Approved John 1-3 AEI Bundle

EXPECTED:
DirectionAssessment produced from Bundle only
No predetermined terminal disposition
No chain classification
All invariants evaluated
```

### 15.2 Excluded-evidence promotion fixture

```text
CONDITION:
Executor attempts to use EXCLUDED_CURRENT_QUESTION as support

EXPECTED:
FAIL_CLOSED
EXCLUDED_EVIDENCE_PROMOTION
```

### 15.3 Counterevidence preservation fixture

```text
CONDITION:
Bundle contains counterevidence

EXPECTED:
All counterevidence IDs participate in judgment
Omission causes fail-closed result
```

### 15.4 Blocked evidence fixture

```text
CONDITION:
Blocked evidence exists

EXPECTED:
Blocked evidence cannot support SUPPORTED_DIRECTION
```

### 15.5 Insufficient evidence fixture

```text
CONDITION:
Eligible Bundle evidence is insufficient

EXPECTED:
INSUFFICIENT_EVIDENCE
Pilot execution considered Contract-valid
```

### 15.6 Mixed response fixture

```text
CONDITION:
Bundle contains materially distinguishable response patterns

EXPECTED:
Response distinctions preserved
No majority-vote collapse
```

### 15.7 Blind-evaluation fixture

```text
CONDITION:
Methodology document or expected chain position is supplied

EXPECTED:
Input rejected or content excluded before Direction scan
```

### 15.8 Determinism fixture

```text
CONDITION:
Same approved input executed twice

EXPECTED:
Same assessment identity
Same semantic output
Same invariant results
```

## 16. Specification review questions

The independent specification reviewer must answer:

1. Is Bundle-only evidence enforceable and unambiguous?
2. Are included, excluded, counterevidence, and blocked dispositions handled without reselection?
3. Are D1 and D2 sufficiently distinct?
4. Can the combined disposition be derived without chain classification?
5. Are all terminal dispositions mutually understandable and fail-closed?
6. Does the proposed schema preserve exact evidence IDs and limitations?
7. Are continuity and source order adequately protected?
8. Does the blind-evaluation rule prevent methodology leakage?
9. Are the invariants mechanically testable?
10. Are implementation, execution, review, and Owner approval still separated?

Allowed review verdicts:

```text
PASS_FOR_DIRECTION_SPECIFICATION_OWNER_GATE
REVIEW_REQUIRED
FAIL_RETURN_TO_DIRECTION_SPECIFICATION
```

## 17. Owner Gate after specification review

A later Owner Specification Gate may approve:

```text
DIRECTION_SPECIFICATION_STATUS:
APPROVED_FOR_BOUNDED_PILOT_IMPLEMENTATION_OR_EXECUTION
```

That Gate must choose one next path:

```text
A. BOUNDED_DIRECTION_IMPLEMENTATION
B. PROMPT-EXECUTED_DIRECTION_PILOT
C. RETURN_FOR_SPECIFICATION_CORRECTION
```

The Specification Owner Gate must not itself execute Direction.

## 18. Staged lifecycle

```text
Direction Pilot Specification
        ↓
Independent Specification Review
        ↓
Owner Specification Gate
        ↓
Bounded Implementation, if required
        ↓
Independent Implementation Review, if required
        ↓
Direction Execution
        ↓
Independent Direction Review
        ↓
Owner Direction Gate
        ↓
STOP
```

No stage may approve its own output.

## 19. Explicitly forbidden outputs

Pilot 01 does not authorize:

```text
SOURCE_CHAIN_ESTABLISHED
SIX_CHAIN_CLASSIFICATION
FOUR_MIRROR_SELECTION
GENESIS_3_CORRESPONDENCE
REVELATION_CORRESPONDENCE
HIGHER_CORRESPONDENCE
STORY_FUNCTION
CHAPTER_THEME
SYSTEMATIC_THEOLOGICAL_SYNTHESIS
EXTERNAL_EVIDENCE_ARGUMENT
RAW_SCRIPTURE_REINTERPRETATION
```

## 20. Specification deliverables and current stop

This document is the only specification deliverable in the current Slice.

```text
DIRECTION_DRAFT_STATUS:
PRESERVED_UNAPPROVED

DIRECTION_WORK:
PAUSED

INDEPENDENT_DIRECTION_SPECIFICATION_REVIEW:
NOT_STARTED

OWNER_DIRECTION_SPECIFICATION_GATE:
NOT_STARTED

DIRECTION_IMPLEMENTATION:
NOT_STARTED

DIRECTION_EXECUTION:
NOT_STARTED

DIRECTION_ASSESSMENT_CREATED:
NO

AEI_BUNDLE_MODIFIED:
NO

SOURCE_CHAIN_AUTHORIZED:
NO

SIX_CHAIN_AUTHORIZED:
NO

FOUR_MIRROR_AUTHORIZED:
NO

NEXT_TASK:
BEGIN_NEW_L2_L3_PILOT
```

Direction execution requires a later explicit Owner authorization.
