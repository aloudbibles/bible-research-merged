# BRM AEI v0.1 Address Compatibility Review

## Document status

- **Review type:** Normative contract-compatibility review
- **Scope:** AEI v0.1 address identity and upstream address interoperability
- **Implementation authorization:** None
- **AEI execution authorization:** None
- **Target Pilot:** BRM AEI Real-Evidence Pilot 01, CUVS John 1–3
- **Preparation commit under review:** `0cd4f528f8b46f3978d51b66a6a87d64a6cb5c0b`
- **Current preparation status:** `RETURN_FOR_CONTRACT_REVIEW`

## 1. Purpose

This review determines the normative address identity required by the frozen BRM Alignment Evidence Interface v0.1 and whether the following upstream and AEI address representations denote one contract scope or two distinct contract identities.

### Approved L3 passage address

```json
{
  "work_code": "CUVS",
  "book_code": "John",
  "chapters": [1, 2, 3]
}
```

### Prepared AEI alignment address

```json
{
  "alignment_address_id": "aei-address:john-1-3",
  "address_type": "CHAPTER_RANGE",
  "canonical_address": "John 1-3",
  "fixed_before_evidence_scan": true
}
```

The review must decide whether these are:

1. different serializations of one semantic and mechanical address identity; or
2. distinct contract identities that must not bind.

This review does not choose an implementation before resolving that normative question.

## 2. Trigger and preserved state

The real-evidence AEI preparation verified the approved upstream identities and then called the executable binding authority. Binding failed closed with:

```text
AEI_BINDING_ADMISSION:
AEI_REJECTED

FAILURE:
PASSAGE_ADDRESS_MISMATCH
```

The following state remains authoritative and must be preserved:

```text
L2_OWNER_APPROVAL:
PRESERVED

L3_OWNER_APPROVAL:
PRESERVED

L2_L3_ARTIFACT_IDENTITY:
PRESERVED

AEI_INPUT_PREPARATION:
RETURN_FOR_CONTRACT_REVIEW

AEI_EXECUTION:
NOT_AUTHORIZED

ALIGNMENT_EVIDENCE_BUNDLE:
NOT_CREATED

DIRECTION:
NOT_AUTHORIZED
```

The preparation commit records a genuine fail-closed result and must not be rolled back merely to remove the failure from history.

## 3. Normative and evidentiary inputs

The reviewer must inspect the repository versions of all applicable authorities, including:

```text
docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Complete.md
src/core/fingerprint/aei/aeiTypes.ts
src/core/fingerprint/aei/aeiPilot.ts
src/core/fingerprint/aei/index.ts

docs/pilots/active/l2-l3-john-1-3/aei-input-manifest.json
docs/pilots/active/l2-l3-john-1-3/aei-input-preparation-report.md
docs/pilots/active/l2-l3-john-1-3/l2-approval-manifest.json
docs/pilots/active/l2-l3-john-1-3/l3-approval-manifest.json
docs/pilots/active/l2-l3-john-1-3/l3-output/john-1-3.l3.json
```

The reviewer must distinguish:

- normative Contract text;
- executable frozen authority;
- governance/freeze records;
- approved upstream artifact shapes;
- Pilot-specific preparation records;
- architectural preference that is not yet a Contract rule.

No conclusion may be based only on the fact that the two representations appear intuitively equivalent.

## 4. Review restrictions

This review is read-only except for this review document.

```text
L2_ARTIFACT_CHANGES:
PROHIBITED

L3_ARTIFACT_CHANGES:
PROHIBITED

L3_APPROVAL_MANIFEST_CHANGES:
PROHIBITED

AEI_INPUT_MANIFEST_CORRECTION:
NOT_AUTHORIZED_IN_THIS_REVIEW

AEI_BINDING_BYPASS:
PROHIBITED

MANUAL_AEI_ADMISSION_OVERRIDE:
PROHIBITED

VALIDATOR_WEAKENING:
PROHIBITED

AEI_EXECUTION:
NOT_AUTHORIZED

DIRECTION:
NOT_AUTHORIZED
```

In particular, the reviewer must not add `canonical_address` to the approved `john-1-3.l3.json` package or otherwise regenerate the approved L3 artifact for downstream convenience.

## 5. Questions requiring a normative answer

### Q1. Address authority

Determine which contract object owns the normative AEI address identity.

The review must answer:

- Is `AlignmentAddress` the sole canonical identity at the AEI boundary?
- Is upstream `passage_address` an independently authoritative identity that AEI compares against?
- Which fields are identity-bearing rather than descriptive?
- Is `canonical_address` itself authoritative, or is it a serialization of structured address components?
- Does `alignment_address_id` participate in scope identity or only object identity?

**Required answer:**

```text
Q1_ADDRESS_AUTHORITY:
<finding>
```

### Q2. Representation equivalence

Determine whether:

```json
{
  "work_code": "CUVS",
  "book_code": "John",
  "chapters": [1, 2, 3]
}
```

and:

```json
{
  "canonical_address": "John 1-3"
}
```

are normatively defined as the same scope.

The review must identify the exact Contract or executable rule supporting one of these conclusions:

```text
EQUIVALENT
NOT_EQUIVALENT
AMBIGUOUS
```

Similarity of human-readable meaning is not sufficient evidence.

**Required answer:**

```text
Q2_REPRESENTATION_EQUIVALENCE:
<finding>
```

### Q3. Work identity ownership

The string `John 1-3` does not explicitly include `CUVS`.

Determine whether:

1. `canonical_address` intentionally excludes Work identity while a separate WorkCode compatibility check owns that invariant;
2. WorkCode must be embedded in the canonical address representation;
3. WorkCode is inherited from the bound packages under a documented rule; or
4. the Contract leaves ownership ambiguous.

The review must not infer equivalence merely because the real input happens to contain only CUVS packages.

**Required answer:**

```text
Q3_WORK_IDENTITY_OWNERSHIP:
<finding>
```

### Q4. Projection ownership

If Q2 concludes that the representations are equivalent, identify exactly one authority responsible for their deterministic interoperability.

Candidate mechanisms are:

#### Candidate A: input-boundary canonical projection

```text
Approved L3 passage_address
        ↓
deterministic AEI input projection
        ↓
AEI AlignmentAddress
        ↓
validateAlignmentPackageBinding()
```

The projection must be mechanical, fail-closed and semantics-preserving. It must not modify the approved L3 package.

#### Candidate B: narrow binding normalization

The binding validator deterministically normalizes supported address representations before comparison.

This option must define the exact supported representations and must not turn the validator into a permissive parser for arbitrary upstream formats.

#### Candidate C: no compatibility mechanism

If the representations are normatively distinct, the existing rejection remains correct.

Architectural preference for Candidate A is not itself normative evidence.

**Required answer:**

```text
Q4_PROJECTION_OWNERSHIP:
<finding>
```

### Q5. Fail-closed requirements

Regardless of the chosen mechanism, identify conditions that must remain rejected.

At minimum assess:

```text
different Work
different Book
different Chapter set or range
missing Chapter
extra Chapter
non-canonical Chapter order
duplicate Chapter
unparseable address
unsupported cross-book scope
unsupported address type
ambiguous book alias
```

The review must distinguish normalization from scope widening.

**Required answer:**

```text
Q5_FAIL_CLOSED_REQUIREMENTS:
<finding>
```

## 6. Required inspection of executable behavior

The reviewer must trace the actual binding path, including:

- construction of `AlignmentAddress`;
- extraction of upstream L2/L3 address identity;
- `packageAddressMatches` or its current equivalent;
- WorkCode compatibility checks;
- chapter/range comparison;
- generation of `PASSAGE_ADDRESS_MISMATCH`;
- aggregation into `AlignmentPackageBindingAdmission`;
- conditions producing `AEI_ADMITTED` and `AEI_REJECTED`.

The reviewer must document whether the real John 1–3 rejection is caused by:

```text
TRUE_SCOPE_MISMATCH
REPRESENTATION_MISMATCH
MISSING_REQUIRED_PROJECTION
UNSUPPORTED_UPSTREAM_SHAPE
PROBE_CONSTRUCTION_ERROR
CONTRACT_AMBIGUITY
OTHER
```

If the result cannot be established from existing authority, the correct conclusion is Contract ambiguity, not an inferred normalization rule.

### Completed executable behavior trace

1. **AlignmentAddress creation:** Preparation constructs `AlignmentAddress` with `alignment_address_id: "aei-address:john-1-3"`, `address_type: "CHAPTER_RANGE"`, `canonical_address: "John 1-3"`, and `fixed_before_evidence_scan: true`.
2. **Upstream package extraction:** The approved L3 package supplies `passage_address.work_code = "CUVS"`, `passage_address.book_code = "John"`, and `passage_address.chapters = [1, 2, 3]`; it supplies no `canonical_address`.
3. **Package comparison:** `packageAddressMatches(fixed, packageAddress)` receives the upstream object and, for a non-`MAPPED_POSITION` fixed type, compares `fixed.canonical_address === packageAddress.canonical_address`.
4. **Observed comparison:** `"John 1-3" === undefined` is false. The mismatch is `PASSAGE_ADDRESS_MISMATCH`, not a demonstrated Chapter-set mismatch.
5. **WorkCode check:** The validator derives `packageWorkCode` from `pkg.work_code ?? pkg.passage_address.work_code` and compares it with admitted L2 WorkCodes. It did not emit `WORK_CODE_MISMATCH` in the real evidence.
6. **Conflict creation:** `PASSAGE_ADDRESS_MISMATCH` is pushed to `cross_package_conflicts`.
7. **Binding aggregation:** `validateAlignmentPackageBinding()` combines issues and conflicts; any conflict makes `admission_status` become `AEI_REJECTED`.
8. **Pilot result:** `runAEIPilot()` does not project evidence units when binding is rejected.

### Authority conflicts

One material authority conflict/gap exists:

1. The executable frozen authority implements exact canonical-address string equality, while the approved upstream L3 identity is structured Work/Book/Chapter data and the frozen AEI authority supplies no rule establishing either representation equivalence or a supported projection.

This is recorded, not silently reconciled. The exact-string implementation is lower-precedence execution evidence for behavior, not authority for semantic equivalence.

**AUTHORITY_CONFLICT_COUNT: 1**

### Real failure classification

`REAL_FAILURE_CLASSIFICATION: CONTRACT_AMBIGUITY`

The real rejection is representation-sensitive and fail-closed. Existing authority does not prove a true scope mismatch, a missing implementation projection, or an unsupported upstream shape with normative equivalence. Therefore the only established result is Contract ambiguity.

## 7. Decision matrix

The final review must select exactly one result.

### Result A: EQUIVALENT_BOUNDARY_PROJECTION_REQUIRED

Use only if the existing authority establishes that the two representations denote one scope and the AEI input boundary owns conversion.

```text
ADDRESS_REPRESENTATIONS:
EQUIVALENT

COMPATIBILITY_MECHANISM:
DETERMINISTIC_BOUNDARY_PROJECTION

SEMANTIC_CHANGE:
NONE

L3_ARTIFACT_REGENERATION:
NO
```

### Result B: EQUIVALENT_VALIDATOR_NORMALIZATION_REQUIRED

Use only if equivalence is established and the binding validator is the documented owner of supported normalization.

```text
ADDRESS_REPRESENTATIONS:
EQUIVALENT

COMPATIBILITY_MECHANISM:
NARROW_BINDING_NORMALIZATION

SEMANTIC_CHANGE:
NONE

L3_ARTIFACT_REGENERATION:
NO
```

### Result C: NOT_EQUIVALENT_REJECTION_CORRECT

Use if the Contract defines distinct identities or requires information absent from the prepared AEI address.

```text
ADDRESS_REPRESENTATIONS:
NOT_EQUIVALENT

AEI_REJECTION:
CORRECT

REAL_EVIDENCE_PILOT:
BLOCKED_BY_ADDRESS_CONTRACT

NEXT_ACTION:
NEW_OWNER_DECISION_REQUIRED
```

### Result D: CONTRACT_AMBIGUOUS_OWNER_DECISION_REQUIRED

Use if existing frozen authority does not determine equivalence or projection ownership.

```text
ADDRESS_REPRESENTATIONS:
AMBIGUOUS

IMPLEMENTATION_CHANGE:
NOT_AUTHORIZED

NEXT_ACTION:
NORMATIVE_OWNER_DECISION_OR_CONTRACT_REVISION
```

## 8. Acceptance requirements for any future correction

If a later Owner Gate approves a compatibility correction, that correction must be separately authorized and independently reviewed.

The minimum focused acceptance matrix is:

| Case | Expected result |
|---|---|
| Same Work, Book and Chapters | `AEI_ADMITTED` |
| Different Work | `AEI_REJECTED` |
| Different Book | `AEI_REJECTED` |
| Missing Chapter | `AEI_REJECTED` |
| Extra Chapter | `AEI_REJECTED` |
| Different Chapter range | `AEI_REJECTED` |
| Non-canonical Chapter order | `AEI_REJECTED` |
| Duplicate Chapter | `AEI_REJECTED` |
| Unparseable address | `AEI_REJECTED` |
| Unsupported cross-book scope | `AEI_REJECTED` |

The existing CUVS John 1–3 real-evidence case must become a regression fixture only if the review establishes equivalence. A fixture must not dictate the normative answer merely because the Pilot is intended to proceed.

## 9. Required review evidence

For each major conclusion, record:

```text
EVIDENCE_ID
SOURCE_PATH
SOURCE_SECTION_OR_SYMBOL
NORMATIVE_WEIGHT
OBSERVATION
IMPLICATION
```

`NORMATIVE_WEIGHT` must be one of:

```text
FROZEN_CONTRACT
EXECUTABLE_FROZEN_AUTHORITY
GOVERNANCE_FREEZE_RECORD
APPROVED_UPSTREAM_ARTIFACT
PILOT_EXECUTION_EVIDENCE
ARCHITECTURAL_PREFERENCE_ONLY
```

Conflicting authorities must be reported explicitly rather than silently reconciled.

### Completed evidence table

| EVIDENCE_ID | SOURCE_PATH | SOURCE_SECTION_OR_SYMBOL | NORMATIVE_WEIGHT | OBSERVATION | IMPLICATION |
|---|---|---|---|---|---|
| AEI-AR-01 | `docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Complete.md` | Section 2, Fixed address | `FROZEN_CONTRACT` | `AlignmentAddress` is the fixed AEI evidence scope and must be fixed before evidence scanning. | AEI owns the fixed address object at the AEI boundary. |
| AEI-AR-02 | `docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Complete.md` | Section 5, Package binding admission | `FROZEN_CONTRACT` | Binding admission mechanically checks L3 passage scope inside the fixed address and requires WorkCode/source identity matching. | Scope identity and WorkCode/source binding are distinct contract concerns. |
| AEI-AR-03 | `docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Complete.md` | Section 1, ownership table | `FROZEN_CONTRACT` | L2 owns L2 identity/source address and L3 owns relational semantics; AEI owns fixed address, package binding, projection and packaging. | The upstream passage scope remains upstream-owned data that AEI must compare, while `AlignmentAddress` remains the AEI fixed-boundary object. |
| AEI-AR-04 | `src/core/fingerprint/aei/aeiTypes.ts` | `AlignmentAddress`; `L3PassageAddress` | `EXECUTABLE_FROZEN_AUTHORITY` | `AlignmentAddress.canonical_address` is the fixed scope string. The executable L3 passage type also declares `canonical_address` and optional `work_code`/`source_identity_key`, although it does not define a transformation rule. | The executable type has no normative mapping from structured upstream fields to `canonical_address`. |
| AEI-AR-05 | `src/core/fingerprint/aei/aeiPilot.ts` | `packageAddressMatches()` | `EXECUTABLE_FROZEN_AUTHORITY` | For every non-`MAPPED_POSITION` address, package scope matches only exact `canonical_address === canonical_address`. | The implementation currently enforces exact serialization equality, not semantic range equivalence. |
| AEI-AR-06 | `src/core/fingerprint/aei/aeiPilot.ts` | `validateAlignmentPackageBinding()` | `EXECUTABLE_FROZEN_AUTHORITY` | The validator creates `PASSAGE_ADDRESS_MISMATCH` before later binding checks, and independently checks package `work_code` against admitted L2 WorkCodes. | The real rejection is representation-sensitive; WorkCode is a separate executable binding check. |
| AEI-AR-07 | `docs/governance/completed/aei-v0.1/BRM-AEI-V0.1-CONTRACT-FREEZE-CLOSURE.md` | F1/F2/F4 freeze closure | `GOVERNANCE_FREEZE_RECORD` | The freeze declares exact type consistency and records no open normative questions or new AEI capabilities. | The freeze record does not supply a missing address projection rule. |
| AEI-AR-08 | `docs/pilots/active/l2-l3-john-1-3/l3-approval-manifest.json`; `docs/pilots/active/l2-l3-john-1-3/l3-output/john-1-3.l3.json` | L3 approved scope | `APPROVED_UPSTREAM_ARTIFACT` | The approved identity is CUVS / John / chapters `[1, 2, 3]`, with no approved `canonical_address` field in the upstream package. | This structured scope is an approved upstream identity, but it has no frozen AEI mapping authority. |
| AEI-AR-09 | `docs/pilots/active/l2-l3-john-1-3/aei-input-manifest.json` | Fixed address; executable authority hashes | `PILOT_EXECUTION_EVIDENCE` | The prepared AEI address is `aei-address:john-1-3`, `CHAPTER_RANGE`, `John 1-3`, fixed before evidence scan. | This is the evidence of the mismatch only, not normative proof that the representations are equivalent or distinct. |
| AEI-AR-10 | `docs/pilots/active/l2-l3-john-1-3/aei-input-preparation-report.md` | Validation and final status | `PILOT_EXECUTION_EVIDENCE` | Paths and hashes match, WorkCode compatibility passes, but direct executable binding reports `PASSAGE_ADDRESS_MISMATCH`. | It confirms a representation-sensitive fail-closed result, with no inference about the intended compatibility mechanism. |

## 10. Completed Q1 through Q5 findings

```text
Q1_ADDRESS_AUTHORITY:
AlignmentAddress owns the fixed AEI boundary scope object: alignment_address_id names the object,
canonical_address is the fixed scope serialization, address_type is the address-kind discriminator,
and fixed_before_evidence_scan fixes it before evidence selection. alignment_address_id is not
established by the Contract as separate Scripture-scope identity. Upstream passage_address is also
an independently approved L3 package scope that AEI must compare mechanically. The Contract does
not establish a structured-to-string projection, but it does establish AlignmentAddress as the
fixed AEI address against which L3 passage scope is checked.
Evidence: AEI-AR-01, AEI-AR-03, AEI-AR-04.

Q2_REPRESENTATION_EQUIVALENCE:
AMBIGUOUS

The two forms are not proven equivalent by frozen authority. The Contract requires mechanical
scope checking but supplies no deterministic mapping that converts work_code/book_code/chapters
into canonical_address or treats them as alternate serializations. The executable authority
implements exact string equality and therefore does not establish equivalence. Human-readable
meaning that both describe John 1-3 is insufficient.
Evidence: AEI-AR-01, AEI-AR-04, AEI-AR-05, AEI-AR-07, AEI-AR-08.

Q3_WORK_IDENTITY_OWNERSHIP:
WORK_CODE_IS_A_SEPARATE_BINDING_INVARIANT

canonical_address intentionally need not embed CUVS. The frozen Contract says WorkCode and source
identity are package-binding inputs, and the executable validator checks package WorkCode and
source identity against admitted L2 packages separately from passage-address comparison.
Evidence: AEI-AR-02, AEI-AR-03, AEI-AR-06.

Q4_PROJECTION_OWNERSHIP:
OWNERSHIP_AMBIGUOUS

Equivalence is not established, so no projection or normalization ownership can be selected.
There is no frozen Contract rule assigning deterministic interoperability to the AEI input
boundary or binding validator. The exact-match implementation is present, but it is executable
behavior, not authority for representation equivalence or projection ownership.
Evidence: AEI-AR-04, AEI-AR-05, AEI-AR-07.

Q5_FAIL_CLOSED_REQUIREMENTS:
The current and future behavior matrix is:

| Case | CONTRACT_BASIS | CURRENT_EXECUTABLE_BEHAVIOR | REQUIRED_FUTURE_BEHAVIOR |
|---|---|---|---|
| Different Work | Frozen package binding requires WorkCode/source identity match. | `WORK_CODE_MISMATCH` conflict is emitted when the L3 package WorkCode differs from admitted L2 WorkCodes. | Reject. |
| Different Book | Frozen binding requires L3 passage scope inside fixed address; no mapping rule is frozen. | Exact fixed/package canonical_address string equality may produce `PASSAGE_ADDRESS_MISMATCH`. | Reject by a supported semantic comparison or preserve exact rejection until equivalence/shape authority is decided. |
| Different Chapter set/range | Same mechanical passage-scope requirement. | Exact canonical_address string equality. | Reject exact scope differences and never widen the fixed address. |
| Missing Chapter | Mechanical scope must remain inside fixed address. | Exact string mismatch may reject; no parsed range set logic exists. | Reject. |
| Extra Chapter | Same. | Exact string mismatch may reject; no parsed range set logic exists. | Reject. |
| Non-canonical Chapter order | Canonical local Chapter order and identity authority apply. | No address-order parser exists. | Reject or leave unsupported unless a future frozen rule explicitly defines it. |
| Duplicate Chapters | Binding scope and identity invariants prohibit identity repair/collision. | No address duplicate parser exists. | Reject. |
| Unparseable address | Labels do not repair identity; binding must fail closed. | Exact string comparison may reject or pass only when strings are exactly equal. | Reject if parsing or supported canonicalization is required. |
| Unsupported cross-book scope | General cross-product address identity is deferred. | No cross-book parser or projection exists. | Reject. |
| Unsupported address type | Address types are closed: CHAPTER, CHAPTER_RANGE, PASSAGE, MAPPED_POSITION. | `MAPPED_POSITION` compares exact canonical_address; all others currently compare exact canonical_address too. | Reject unsupported types and do not invent cross-type normalization. |
| Ambiguous Book alias | `canonical_address` and upstream identity must not be repaired by labels or semantic similarity. | Exact string comparison only; no alias resolver. | Reject ambiguous aliases. |

Evidence: AEI-AR-02, AEI-AR-05, AEI-AR-06, AEI-AR-07.
```

## 10. Review verdict

Complete all fields below.

```text
REVIEW_STATUS:
COMPLETE

Q1_ADDRESS_AUTHORITY:
AlignmentAddress owns the fixed AEI boundary scope object; upstream passage_address is separately approved L3 scope that AEI mechanically compares. canonical_address is the fixed scope string; alignment_address_id names the object and is not proven to be separate Scripture-scope identity.

Q2_REPRESENTATION_EQUIVALENCE:
AMBIGUOUS

Q3_WORK_IDENTITY_OWNERSHIP:
WORK_CODE_IS_A_SEPARATE_BINDING_INVARIANT

Q4_PROJECTION_OWNERSHIP:
OWNERSHIP_AMBIGUOUS

Q5_FAIL_CLOSED_REQUIREMENTS:
Different Work/Book/scope, missing/extra/non-canonical/duplicate/unparseable/unsupported/cross-book/aliased or unsupported-type address cases remain rejected or unsupported until a future frozen rule authorizes a supported comparison.

REAL_FAILURE_CLASSIFICATION:
CONTRACT_AMBIGUITY

FINAL_RESULT:
CONTRACT_AMBIGUOUS_OWNER_DECISION_REQUIRED

IMPLEMENTATION_AUTHORIZED:
NO

L2_ARTIFACTS_MODIFIED:
NO

L3_ARTIFACTS_MODIFIED:
NO

AEI_INPUT_MANIFEST_MODIFIED:
NO

AEI_BINDING_BYPASSED:
NO

AEI_EXECUTION_STARTED:
NO

ALIGNMENT_EVIDENCE_BUNDLE_CREATED:
NO

DIRECTION_STARTED:
NO
```

## 11. Recommended next staged action

After this review:

1. Owner accepts or rejects the review conclusion.
2. If a correction is authorized, a separate bounded compatibility task implements only the approved mechanism.
3. A fresh-context independent review verifies the correction and the rejection matrix.
4. Owner approves the compatibility seam.
5. The existing AEI input preparation resumes from the committed `aei-input-manifest.json`.
6. AEI execution still requires separate authorization.

This review must not combine normative interpretation, implementation, independent review and Owner approval into one task.
