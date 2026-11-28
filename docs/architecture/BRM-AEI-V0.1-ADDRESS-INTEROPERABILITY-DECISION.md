# BRM AEI v0.1 Address Interoperability Normative Decision

## Decision status

- **Decision type:** Owner normative decision
- **Decision status:** APPROVED
- **Scope:** AEI v0.1 address interoperability for supported single-Work, single-Book Chapter scopes
- **Related preparation commit:** `0cd4f528f8b46f3978d51b66a6a87d64a6cb5c0b`
- **Related compatibility-review commit:** `6c251f280079a2d270753d25d9ff429bf905a9c5`
- **Implementation authorized by this decision:** NO
- **AEI execution authorized:** NO
- **Direction authorized:** NO

## 1. Context

The John 1-3 real-evidence AEI input preparation preserved all approved L2 and L3 artifact identities but failed closed during executable package binding:

```text
AEI_INPUT_PREPARATION:
RETURN_FOR_CONTRACT_REVIEW

AEI_BINDING_ADMISSION:
AEI_REJECTED

FAILURE:
PASSAGE_ADDRESS_MISMATCH
```

The compatibility review established that the current executable comparison is representation-sensitive. The prepared AEI address contains:

```json
{
  "alignment_address_id": "aei-address:john-1-3",
  "address_type": "CHAPTER_RANGE",
  "canonical_address": "John 1-3",
  "fixed_before_evidence_scan": true
}
```

The approved L3 package retains its own structured passage identity:

```json
{
  "work_code": "CUVS",
  "book_code": "John",
  "chapters": [1, 2, 3]
}
```

The observed address comparison was effectively:

```text
"John 1-3" === undefined
```

WorkCode was checked independently and did not produce `WORK_CODE_MISMATCH`. The review therefore concluded that the frozen authority did not determine representation equivalence or projection ownership and returned:

```text
CONTRACT_AMBIGUOUS_OWNER_DECISION_REQUIRED
```

The Owner accepts that review and resolves the ambiguity through this decision.

## 2. Normative Owner decision

```text
OWNER_NORMATIVE_DECISION:
ADDRESS_REPRESENTATIONS_EQUIVALENT_WITHIN_SUPPORTED_CHAPTER_SCOPE

AEI_ADDRESS_AUTHORITY:
AlignmentAddress

UPSTREAM_SCOPE_AUTHORITY:
APPROVED_L2_L3_IDENTITIES_REMAIN_AUTHORITATIVE_AND_UNCHANGED

WORK_IDENTITY:
VALIDATED_SEPARATELY_BY_WORKCODE_BINDING

COMPATIBILITY_OWNER:
AEI_INPUT_BOUNDARY

COMPATIBILITY_MECHANISM:
DETERMINISTIC_BOUNDARY_PROJECTION

VALIDATOR_NORMALIZATION:
NOT_AUTHORIZED

L2_ARTIFACT_MODIFICATION:
NOT_AUTHORIZED

L3_ARTIFACT_MODIFICATION:
NOT_AUTHORIZED

MANUAL_ADMISSION_OVERRIDE:
NOT_AUTHORIZED

SEMANTIC_CHANGE:
NONE

IMPLEMENTATION_AUTHORIZED_BY_THIS_DECISION:
NO

AEI_EXECUTION:
NOT_AUTHORIZED

DIRECTION:
NOT_AUTHORIZED
```

## 3. Narrow equivalence rule

This decision does not declare arbitrary Scripture-address strings equivalent.

Equivalence is approved only when the upstream identity is an already approved structured scope satisfying every condition below:

```text
one Work
one Book
one nonempty Chapter sequence
strictly ascending Chapters
contiguous Chapters
supported Book identity
supported AEI address type
parseable positive integer Chapter identities
```

Within that supported scope, the structured upstream identity and the resulting AEI `AlignmentAddress.canonical_address` are two representations of the same approved Chapter scope.

The equivalence is mechanical only. It adds no evidence, no Chapter, no interpretation and no theological or relational semantics.

## 4. Address and Work identity ownership

### 4.1 AEI address authority

`AlignmentAddress` owns the fixed address representation used at the AEI boundary.

The deterministic projection must complete before:

```text
evidence scan
relevance assessment
inclusion or exclusion
counterevidence analysis
continuity assessment
coverage calculation
AEI final-status aggregation
```

The projection must not depend on which evidence appears relevant or useful.

### 4.2 Upstream scope authority

Approved L2 and L3 identities remain authoritative and unchanged.

This decision does not redefine the L3 `passage_address` shape and does not require the approved L3 package to contain `canonical_address`.

### 4.3 Work identity

Work identity is not embedded in the projected `canonical_address` string.

Work identity remains mandatory and is validated separately through WorkCode binding. A successful address projection must never compensate for, hide or override a WorkCode mismatch.

## 5. Deterministic boundary-projection rule

### 5.1 Preconditions

The input must provide:

```text
work_code
book_code
chapters
```

The projection is permitted only when:

1. `work_code` identifies exactly one supported Work;
2. `book_code` identifies exactly one supported Book;
3. `chapters` is nonempty;
4. every Chapter is a parseable positive integer;
5. Chapters are unique;
6. Chapters are strictly ascending;
7. Chapters are contiguous, so each Chapter after the first equals the prior Chapter plus one;
8. the scope does not cross Books;
9. the target AEI address type supports a Chapter or Chapter-range projection.

Failure of any precondition must return a typed rejection. It must not produce a best-effort address.

### 5.2 Single-Chapter projection

For one Chapter:

```text
book_code = John
chapters = [1]
```

produce:

```text
canonical_address = "John 1"
```

The form `John 1-1` is not canonical for this rule.

### 5.3 Contiguous multi-Chapter projection

For a contiguous sequence:

```text
book_code = John
chapters = [1, 2, 3]
```

produce:

```text
canonical_address = "John 1-3"
```

The canonical form is:

```text
<book_code> <first_chapter>-<last_chapter>
```

### 5.4 Scope-preservation requirement

Projection must preserve the exact approved Chapter set.

For example:

```text
book_code = John
chapters = [1, 3]
```

must be rejected. It must not be transformed into `John 1-3`, because that would add Chapter 2 and enlarge the approved scope.

## 6. Projection ownership and validator boundary

The authorized architecture is:

```text
approved upstream identity
        ↓
AEI input boundary
        ↓
validate supported structured scope
        ↓
deterministic canonical projection
        ↓
AEI AlignmentAddress
        ↓
existing binding validator
```

The AEI input boundary owns this projection.

The existing binding validator continues to validate the AEI binding representation it receives. The validator is not authorized by this decision to infer or normalize arbitrary upstream address models.

Accordingly:

```text
BOUNDARY_PROJECTION:
REQUIRED

VALIDATOR_NORMALIZATION:
NOT_AUTHORIZED

VALIDATOR_BYPASS:
NOT_AUTHORIZED

MANUAL_ADMISSION_OVERRIDE:
NOT_AUTHORIZED
```

## 7. Mandatory fail-closed cases

The following conditions remain rejection cases:

| Condition | Required result |
|---|---|
| Different Work | `REJECT` |
| Different Book | `REJECT` |
| Missing Chapter | `REJECT` |
| Extra Chapter | `REJECT` |
| Non-contiguous Chapters, such as `[1, 3]` | `REJECT` |
| Gapped Chapters, such as `[1, 2, 4]` | `REJECT` |
| Non-ascending Chapters, such as `[1, 3, 2]` | `REJECT` |
| Duplicate Chapters, such as `[1, 2, 2, 3]` | `REJECT` |
| Empty Chapter sequence | `REJECT` |
| Cross-Book scope | `REJECT` |
| Unknown or ambiguous Book identity | `REJECT` |
| Unparseable Chapter identity | `REJECT` |
| Non-positive Chapter identity | `REJECT` |
| Unsupported address type | `REJECT` |
| WorkCode incompatibility after projection | `AEI_REJECTED` |

Normalization of formatting must not become normalization of scope.

## 8. Required focused acceptance matrix for a later implementation

Any separately authorized compatibility implementation must provide focused, deterministic tests covering at least:

| Input or condition | Expected outcome |
|---|---|
| `CUVS / John / [1,2,3]` | project to `John 1-3`; binding may reach `AEI_ADMITTED` when every other invariant passes |
| `CUVS / John / [1]` | project to `John 1` |
| Same canonical scope but different Work | `AEI_REJECTED` |
| Different Book | `REJECT` |
| Missing Chapter | `REJECT` |
| Extra Chapter | `REJECT` |
| `[1,3]` | `REJECT` |
| `[1,2,4]` | `REJECT` |
| `[1,3,2]` | `REJECT` |
| `[1,2,2,3]` | `REJECT` |
| `[]` | `REJECT` |
| Unparseable Chapter | `REJECT` |
| Unknown or ambiguous Book | `REJECT` |
| Cross-Book scope | `REJECT` |
| Unsupported address type | `REJECT` |

The existing John 1-3 real-evidence failure must become a focused regression case for the approved projection seam. Passing that fixture does not authorize weakening any other binding invariant.

## 9. Preserved artifact and authorization boundaries

This decision preserves:

```text
L2_OWNER_APPROVAL:
VALID_AND_UNCHANGED

L3_OWNER_APPROVAL:
VALID_AND_UNCHANGED

L2_L3_ARTIFACT_IDENTITY:
UNCHANGED

AEI_INPUT_PREPARATION_COMMIT:
PRESERVED

ADDRESS_COMPATIBILITY_REVIEW_COMMIT:
PRESERVED
```

This decision does not authorize:

```text
modifying approved L2 artifacts
modifying approved L3 artifacts
adding canonical_address to john-1-3.l3.json
regenerating the approved L3 package
changing L3 approval hashes
bypassing validateAlignmentPackageBinding
manually returning AEI_ADMITTED
running AEI evidence selection
creating AlignmentEvidenceBundle
starting Direction
creating source-chain conclusions
creating six-chain or four-mirror classifications
acquiring external evidence
```

## 10. Procedural note

The compatibility review ran a prohibited Git whitespace diagnostic. That procedural deviation is recorded but does not invalidate the substantive review because it did not alter a file, trigger a rollback, create a new rejection, change the review result or expand task scope.

Future tasks must not run or rely on:

```text
git diff --check
git diff --cached --check
git -c core.whitespace=... diff --check
or equivalent whitespace/EOL gating
```

Functional scope, protected identities, deterministic outputs and focused tests remain the substantive gates.

## 11. Implementation authorization boundary

This normative decision resolves Contract ownership and the permitted compatibility mechanism. It does not itself authorize source-code implementation.

The next Owner Slice must be separately authorized as:

```text
AEI v0.1 Address Boundary Projection Compatibility Slice
```

That bounded slice may be authorized to:

1. implement the deterministic projection at the AEI input boundary;
2. add typed fail-closed outcomes;
3. add focused unit and real-evidence regression tests;
4. preserve the existing binding validator's responsibility;
5. preserve all approved L2/L3 artifact bytes and identities;
6. stop before AEI execution.

After implementation, the required sequence is:

```text
bounded implementation
        ↓
fresh independent compatibility review
        ↓
Owner compatibility gate
        ↓
resume the existing AEI input preparation
        ↓
separate AEI execution authorization
```

## 12. Final decision record

```text
ADDRESS_COMPATIBILITY_REVIEW:
ACCEPTED

CONTRACT_AMBIGUITY:
RESOLVED_BY_OWNER

ADDRESS_REPRESENTATION_EQUIVALENCE:
APPROVED_WITHIN_SUPPORTED_CHAPTER_SCOPE

COMPATIBILITY_OWNER:
AEI_INPUT_BOUNDARY

COMPATIBILITY_MECHANISM:
DETERMINISTIC_BOUNDARY_PROJECTION

VALIDATOR_NORMALIZATION:
NOT_AUTHORIZED

SEMANTIC_CHANGE:
NONE

L2_L3_ARTIFACT_IDENTITY:
PRESERVED

AEI_COMPATIBILITY_IMPLEMENTATION:
REQUIRES_SEPARATE_BOUNDED_AUTHORIZATION

AEI_INPUT_PREPARATION:
PAUSED_PENDING_COMPATIBILITY_IMPLEMENTATION

AEI_EXECUTION:
NOT_AUTHORIZED

ALIGNMENT_EVIDENCE_BUNDLE:
NOT_CREATED

DIRECTION:
NOT_AUTHORIZED
```
