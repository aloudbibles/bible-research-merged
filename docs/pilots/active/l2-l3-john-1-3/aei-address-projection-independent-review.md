# AEI Address Boundary Projection Independent Review

## Review scope

- Reviewed implementation commit: `4bc14a5c5cb38fd6d7ddd62b6afb09d632601fdd`
- Review baseline HEAD: `4bc14a5c5cb38fd6d7ddd62b6afb09d632601fdd`
- Branch: `master`
- Worktree status before review: clean
- Required ancestor commits:
  - `0cd4f528f8b46f3978d51b66a6a87d64a6cb5c0b`
  - `6c251f280079a2d270753d25d9ff429bf905a9c5`
  - `4bc14a5c5cb38fd6d7ddd62b6afb09d632601fdd`

All three commits are ancestors of HEAD. HEAD is the implementation commit,
not a later descendant, so no implementation or protected-artifact changes
occurred after the commit under review.

## Owner authority match

The Owner decision establishes:

```text
OWNER_NORMATIVE_DECISION:
ADDRESS_REPRESENTATIONS_EQUIVALENT_WITHIN_SUPPORTED_CHAPTER_SCOPE

AEI_ADDRESS_AUTHORITY:
AlignmentAddress

WORK_IDENTITY:
VALIDATED_SEPARATELY_BY_WORKCODE_BINDING

COMPATIBILITY_OWNER:
AEI_INPUT_BOUNDARY

COMPATIBILITY_MECHANISM:
DETERMINISTIC_BOUNDARY_PROJECTION

VALIDATOR_NORMALIZATION:
NOT_AUTHORIZED

SEMANTIC_CHANGE:
NONE
```

The implementation preserves these rules in scope. The existing binding
validator remains the admission authority and retains independent WorkCode
checking. The implementation does not create an evidence bundle or execute
AEI evidence logic.

## Changed-file scope

The implementation commit changed exactly five files:

- `docs/architecture/BRM-AEI-V0.1-ADDRESS-INTEROPERABILITY-DECISION.md`
- `docs/pilots/active/l2-l3-john-1-3/aei-address-projection-implementation-report.md`
- `src/core/fingerprint/aei/aeiPilot.ts`
- `src/core/fingerprint/aei/aeiTypes.ts`
- `tests/core/fingerprint/aei/aeiPilot.test.ts`

The commit summary also names `src/core/fingerprint/aei/index.ts` as an
expected export surface, but its content was unchanged; the existing wildcard
exports expose the new named functions. No protected L2/L3 artifact or AEI
input manifest was changed by the implementation commit.

## Projection ownership

`projectApprovedChapterScopeToAlignmentAddress()` validates a structured
`ApprovedChapterScope`, creates a frozen `AlignmentAddress`, and does not
change the upstream scope. `projectAlignmentEvidenceInputForBinding()` creates
ephemeral top-level and `passage_address` views for binding.

The projection helpers return before `validateAlignmentPackageBinding()`.
They are not called by `runAEIPilot()` itself. Consequently, an existing
caller may still pass an unprojected input to `runAEIPilot()` or the binding
validator and receive the existing exact-address result. This implementation
does not weaken or bypass the validator; the projection remains an explicit
input-boundary helper for callers. The real-evidence test calls the projection
helper before actual binding admission.

## Mutation analysis

The projected helper copies `input` and `l3_packages`; it does not assign
fields on approved upstream objects. The structured package projection copies
`pkg.passage_address` into a new frozen object.

However, `projectL3PackageAddressForBoundary()` returns an existing package
unchanged when `passage_address.canonical_address` is already a string. It
does not validate the existing canonical string against `work_code`,
`book_code`, or `chapters`. This is an incomplete boundary projection rather
than an upstream mutation.

The implementation creates no `canonical_address` field in approved on-disk
L3 JSON.

## Projection success matrix

| Case | Independent result |
|---|---|
| CUVS / John / `[1]` | PASS; `John 1`; `CHAPTER` |
| CUVS / John / `[1,2,3]` | PASS; `John 1-3`; `CHAPTER_RANGE` |
| CUVS / John / `[1,3]` | PASS by rejection; `NON_CONTIGUOUS_CHAPTERS` |
| CUVS / John / `[1,2,4]` | PASS by rejection; `NON_CONTIGUOUS_CHAPTERS` |
| CUVS / John / `[1,3,2]` | PASS by rejection; `NON_ASCENDING_CHAPTERS` |
| CUVS / John / `[1,2,2,3]` | PASS by rejection; `DUPLICATE_CHAPTER` |

The helper does not sort or deduplicate Chapters. It emits no best-effort
address for any rejected scope.

## Fail-closed rejection matrix

| Condition | Test present | Actual/implementation result | Owner match |
|---|---|---|---|
| Empty Chapters | YES | `EMPTY_CHAPTER_SCOPE` | YES |
| Zero Chapter | YES | `NON_POSITIVE_CHAPTER` | YES |
| Negative Chapter | YES | `NON_POSITIVE_CHAPTER` | YES |
| Non-integer Chapter | NO direct helper case | `UNPARSEABLE_CHAPTER_IDENTITY` | YES |
| Unparseable Chapter string | NO direct helper case | `UNPARSEABLE_CHAPTER_IDENTITY` | YES |
| Duplicate Chapters | YES | `DUPLICATE_CHAPTER` | YES |
| Non-ascending Chapters | YES | `NON_ASCENDING_CHAPTERS` | YES |
| Non-contiguous Chapters | YES | `NON_CONTIGUOUS_CHAPTERS` | YES |
| Unknown Book | YES | `UNKNOWN_BOOK_CODE` | YES |
| Ambiguous Book alias | YES for `Tim`; partial fallback remains | `AMBIGUOUS_BOOK_CODE` for `Tim` | PARTIAL |
| Empty Book | NO direct helper case | `UNKNOWN_BOOK_CODE` | YES |
| Cross-Book scope | YES | `UNSUPPORTED_CROSS_BOOK_SCOPE` | YES |
| Unsupported address type | YES | `UNSUPPORTED_ADDRESS_TYPE` | YES |
| Unsupported Work | NO direct helper case | `UNSUPPORTED_WORK_CODE` | YES |
| Different Work | YES in projected input binding test | Existing binding remains `AEI_REJECTED` | YES |
| Different Book | NO direct projected binding case | Package/Address mismatch remains rejectable | PARTIAL |
| Missing Chapter | NO direct package/binding case | Existing package mismatch should reject exact address, but canonical-address preexisting bypass is possible | NO |
| Extra Chapter | NO direct package/binding case | Existing package mismatch should reject exact address, but canonical-address preexisting bypass is possible | NO |

## Typed rejection design

The `AEIAddressProjectionIssueCode` union is stable and nonempty. Rejections
are returned as typed objects rather than thrown exceptions for normal
invalid input. The rejection object includes the code and a human-readable
message. No rejection path produces an address.

New issue codes:

- `EMPTY_CHAPTER_SCOPE`: Chapters missing or not a sequence, or sequence empty
- `NON_POSITIVE_CHAPTER`: any parsed Chapter is zero or negative
- `UNPARSEABLE_CHAPTER_IDENTITY`: non-integer/non-string chapter, malformed
  string, or Chapter outside canonical Book
- `DUPLICATE_CHAPTER`: repeated Chapter identities
- `NON_ASCENDING_CHAPTERS`: Chapter sequence is not strictly ascending
- `NON_CONTIGUOUS_CHAPTERS`: a Chapter differs from the previous plus one
- `UNKNOWN_BOOK_CODE`: missing, unknown, or unrecognized Book identity
- `AMBIGUOUS_BOOK_CODE`: exact or partial resolution matches multiple Books
- `UNSUPPORTED_CROSS_BOOK_SCOPE`: explicit cross-book scope or conflicting
  `book_codes`
- `UNSUPPORTED_ADDRESS_TYPE`: address type is not valid for Chapter count
- `UNSUPPORTED_WORK_CODE`: WorkCode is missing or outside CUVS/JND/KJV

Existing binding issue meanings were not changed.

## Validator preservation

`packageAddressMatches()` was unchanged. `validateAlignmentPackageBinding()`
still performs exact canonical-address comparison, independent WorkCode/source
binding checks, and conflict aggregation. No caller-authored `AEI_ADMITTED`
override was found. No missing-address wildcard or passage mismatch suppression
was found. No work-code weakening was found.

`runAEIPilot()` still gates evidence-unit creation on existing binding
admission and does not call either projection helper. The projection helper
does not set admission status; `validateAlignmentPackageBinding()` retains
responsibility.

## WorkCode binding

The projected canonical address excludes WorkCode. WorkCode remains in the
structured scope and package binding remains a separate invariant. The
different-Work test projects CUVS scope and JND package text, then verifies
binding is rejected with `WORK_CODE_MISMATCH`.

## Real-evidence regression

The real-evidence test reads the three approved L2 JSON files and the approved
John 1-3 L3 JSON. It projects CUVS / John / `[1,2,3]` to `John 1-3`, creates
an ephemeral input view, and calls `validateAlignmentPackageBinding()` against
that view. The test reaches `AEI_ADMITTED` only through the existing binding
validator.

This is a real-evidence binding regression, not helper-only acceptance. It
does not special-case John or CUVS in production code, match fixtures by
filename, modify L3 JSON, or manually set admission status.

## Evidence-execution boundary

No implementation change creates evidence units, relevance decisions,
counterevidence, continuity assessments, coverage results, or final-status
aggregation. `runAEIPilot()` was not called beyond the binding-only
regression.

No AlignmentEvidenceBundle was created. No Direction, source-chain,
six-chain, or four-mirror work was started.

## Independent validation

### Focused Vitest suite

Command:

```text
npx vitest run tests/core/fingerprint/aei/aeiPilot.test.ts
```

Exit code: `0`

Result:

- 1 test file passed
- 42 tests passed
- 0 tests failed

### Strict touched-module TypeScript check

Command:

```text
npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck src/core/fingerprint/aei/aeiTypes.ts src/core/fingerprint/aei/aeiPilot.ts tests/core/fingerprint/aei/aeiPilot.test.ts
```

Exit code: `0`

No strict type-check errors were returned.

## Protected-artifact identity verification

Recalculated SHA-256 values match the approval manifests, AEI input manifest,
and implementation report exactly:

| Artifact | SHA-256 |
|---|---|
| L2 approval manifest | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| L3 approval manifest | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| John 1 L2 | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| John 2 L2 | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| John 3 L2 | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| John 1-3 L3 | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| AEI input manifest | `34de05794e1972c2d20dcce6b5ed8f003b0538490db273b12cd0f447bfa6455f` |

No approved L2, L3, or AEI input artifact changed.

## Implementation-report consistency

Material implementation-report claims agree with the commit and independent
validation:

- baseline and compatibility-review commit;
- touched production/test files;
- projection API names;
- CUVS John 1 and John 1-3 examples;
- rejection code list;
- 42-test focused result;
- protected hashes;
- no validator normalization;
- no manual admission override;
- no evidence execution, bundle creation, or Direction start.

One report claim is now incomplete rather than false: the report describes
supported Book identity as exact canonical identity, but the implementation
also contains a partial substring fallback.

## Findings

### AEI-ADDR-REVIEW-001

- Severity: MAJOR
- File or symbol: `src/core/fingerprint/aei/aeiPilot.ts`,
  `projectApprovedChapterScopeToAlignmentAddress()`
- Owner decision rule: supported exact canonical Book identity; unknown or
  ambiguous Book identity; no alias guessing
- Description: the fallback resolves any unmatched Book code through substring
  matching. This can infer a canonical Book from a partial string such as
  `oh`, rather than requiring an exact canonical OSIS, title, or abbreviation
  identity.
- Evidence: the fallback searches `title`, `osisId`, and `abbreviation` with
  `includes(needle)` and accepts a sole partial match.
- Required disposition: remove substring alias guessing. Accept only one exact
  canonical OSIS ID, exact canonical title, or exact canonical abbreviation;
  otherwise return `UNKNOWN_BOOK_CODE` or `AMBIGUOUS_BOOK_CODE` as appropriate.

### AEI-ADDR-REVIEW-002

- Severity: MAJOR
- File or symbol: `src/core/fingerprint/aei/aeiPilot.ts`,
  `projectL3PackageAddressForBoundary()`
- Owner decision rule: exact upstream structured scope; no missing/extra
  Chapter; no canonical address bypass
- Description: if an L3 `passage_address` already contains
  `canonical_address`, the package is returned unchanged without validating
  structured `work_code`, `book_code`, or `chapters`, and without checking that
  the canonical string equals the projected result. This permits a preexisting
  canonical string to bypass the structured-scope projection, including
  missing and extra Chapter scope cases.
- Evidence: `projectL3PackageAddressForBoundary()` immediately returns the
  package when `canonical_address` is a string; it performs no structured
  scope validation or canonical/result equality check in that branch.
- Required disposition: never treat an existing canonical string as authority
  for a structured upstream scope. Validate structured Work/Book/Chapters
  first, project the canonical address, and reject a canonical-string conflict
  or missing structured fields.

### AEI-ADDR-REVIEW-003

- Severity: MINOR
- File or symbol: `tests/core/fingerprint/aei/aeiPilot.test.ts`
- Owner decision rule: focused fail-closed acceptance matrix
- Description: the focused suite does not directly test non-integer Chapter,
  unparseable Chapter string, unsupported Work, missing structured Chapter,
  extra structured Chapter, or different-Book projection/binding in separate
  regressions.
- Evidence: the direct new-scope matrix at the end of the test file covers
  empty, zero, negative, non-contiguous, non-ascending, duplicate, unknown
  Book, ambiguous `Tim`, unsupported address type, and cross-Book only.
- Required disposition: add direct focused cases for every omitted matrix row
  and assert stable rejection/admission results.

## Final verdict

`FAIL_RETURN_TO_COMPATIBILITY_IMPLEMENTATION`

The implementation has correct direction, no protected-artifact mutation,
preserved validator responsibility, and a passing real-evidence binding
regression. It is not sufficient for the Owner compatibility gate because
partial alias inference and preexisting canonical-address bypass remain
fail-closed defects.

Downstream boundary statement:

- AEI execution was not started.
- AlignmentEvidenceBundle was not created.
- Direction was not started.
- No source-chain, six-chain, four-mirror, or external-evidence stage was
  started.
- AEI input manifest and approved L2/L3 artifacts remain unchanged.
