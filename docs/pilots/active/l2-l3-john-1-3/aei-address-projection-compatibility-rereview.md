# AEI Address Projection Compatibility Re-Review

## Status

`PASS_FOR_OWNER_COMPATIBILITY_GATE`

## Reviewed correction commit

- Correction commit: `e25c0bd00c6aaf35bf8c57f4789a45ff50b46b59`
- Review baseline HEAD: `e25c0bd00c6aaf35bf8c57f4789a45ff50b46b59`
- Branch: `master`
- Worktree status before review: clean
- Worktree status after review: clean

## Required ancestry

All required commits are ancestors of HEAD:

- `0cd4f528f8b46f3978d51b66a6a87d64a6cb5c0b`
- `6c251f280079a2d270753d25d9ff429bf905a9c5`
- `4bc14a5c5cb38fd6d7ddd62b6afb09d632601fdd`
- `9e75bccac6f6331ac8d47b08b2eea822e8b0fdd5`
- `e25c0bd00c6aaf35bf8c57f4789a45ff50b46b59`

HEAD is the correction commit. No later commit exists between the correction
and the reviewed baseline.

## Prior finding dispositions

### AEI-ADDR-REVIEW-001

`PASS`

`projectApprovedChapterScopeToAlignmentAddress()` resolves only exact,
trimmed, case-folded matches against canonical OSIS ID, canonical title or
canonical abbreviation. It contains no `includes`, `startsWith`, `endsWith`,
substring, prefix, suffix, fuzzy, edit-distance or unique-partial matching.
Unsupported partial values are rejected as `UNKNOWN_BOOK_CODE`. Exact catalog
matches that resolve to more than one canonical Book are
`AMBIGUOUS_BOOK_CODE`.

The exact ambiguity test temporarily extends the shared canonical catalog,
asserts `AMBIGUOUS_BOOK_CODE`, and restores the catalog in `finally`. Its
temporary entries are removed deterministically and cannot leak from the test.

### AEI-ADDR-REVIEW-002

`PASS`

`projectL3PackageAddressForBoundary()` validates the presence and non-null
value of `work_code`, `book_code` and `chapters` before projection. It then
uses deterministic Chapter projection and creates a projected ephemeral
package view. An existing `canonical_address` is only a consistency assertion.
It must be a string and must exactly equal the projected canonical address.

Missing fields return `MISSING_STRUCTURED_SCOPE`; invalid or conflicting
canonical values return `CANONICAL_SCOPE_CONFLICT`. No canonical string
bypasses structured-scope authority.

### AEI-ADDR-REVIEW-003

`PASS`

The focused suite includes direct tests for exact canonical identities,
partial rejection, empty and whitespace-only Book rejection, exact ambiguity,
non-integer and malformed Chapter strings, zero and negative Chapters,
unsupported Work, different-Work binding, consistent canonical assertions,
missing and extra Chapter scope, missing structured Work/Book/Chapters,
different-Book conflict and the approved John 1-3 real-evidence regression.

## Direct test-coverage matrix

| Input or condition | Direct coverage | Result |
|---|---|---|
| Exact OSIS/canonical title/canonical abbreviation | YES | PROJECTED |
| `Joh` | YES | `UNKNOWN_BOOK_CODE` |
| `oh` | YES | `UNKNOWN_BOOK_CODE` |
| `Tim` | YES | `UNKNOWN_BOOK_CODE` |
| Empty/whitespace-only Book | YES | `UNKNOWN_BOOK_CODE` |
| Exact ambiguity | YES | `AMBIGUOUS_BOOK_CODE` |
| Non-integer Chapter | YES | `UNPARSEABLE_CHAPTER_IDENTITY` |
| Malformed Chapter string | YES | `UNPARSEABLE_CHAPTER_IDENTITY` |
| Zero Chapter | YES | `NON_POSITIVE_CHAPTER` |
| Negative Chapter | YES | `NON_POSITIVE_CHAPTER` |
| Unsupported Work | YES | `UNSUPPORTED_WORK_CODE` |
| Different Work binding | YES | `AEI_REJECTED` / `WORK_CODE_MISMATCH` |
| Consistent canonical assertion | YES | PROJECTED |
| Missing Chapter scope | YES | `CANONICAL_SCOPE_CONFLICT` |
| Extra Chapter scope | YES | `CANONICAL_SCOPE_CONFLICT` |
| Missing structured Work | YES | `MISSING_STRUCTURED_SCOPE` |
| Missing structured Book | YES | `MISSING_STRUCTURED_SCOPE` |
| Missing structured Chapters | YES | `MISSING_STRUCTURED_SCOPE` |
| Null structured fields | Implemented fail-closed in boundary code | `MISSING_STRUCTURED_SCOPE` |
| Different Book conflict | YES | `CANONICAL_SCOPE_CONFLICT` |
| Non-string canonical address | Implemented fail-closed in boundary code | `CANONICAL_SCOPE_CONFLICT` |
| John 1-3 real-evidence regression | YES | `AEI_ADMITTED` |

## Typed rejection review

`PASS`

`MISSING_STRUCTURED_SCOPE` means one or more required structured scope fields
are absent or null. `CANONICAL_SCOPE_CONFLICT` means an existing canonical
address is invalid or disagrees with deterministic structured projection.
Normal invalid input is returned through typed projection results; no
rejection path produces a successful projected address.

## Projection and validator boundary

`PASS`

`projectApprovedChapterScopeToAlignmentAddress()` and
`projectAlignmentEvidenceInputForBinding()` remain explicit AEI input-boundary
helpers. They project before `validateAlignmentPackageBinding()`.
`validateAlignmentPackageBinding()` continues to perform exact canonical
address, WorkCode and source binding validation.

Preserved invariants:

- `VALIDATOR_NORMALIZATION_ADDED: NO`
- `MANUAL_AEI_ADMISSION_OVERRIDE: NO`
- `PASSAGE_ADDRESS_MISMATCH_SUPPRESSED: NO`
- `WORKCODE_CHECK_WEAKENED: NO`
- `MISSING_ADDRESS_WILDCARD: NO`
- `RUN_AEI_PILOT_SEMANTICS_CHANGED: NO`

## Mutation review

`UPSTREAM_INPUT_MUTATION: 0`

Projection creates a new top-level input object and new package/passage
objects where required. The original L3 package, its `passage_address`,
`chapters` array, alignment input and package arrays are preserved.

The consistent canonical-address regression verifies a copied ephemeral
projection while the original package remains unchanged. It does not use a
preexisting canonical value as authority or merely prove that the original
already contained the expected string.

`EPHEMERAL_PROJECTION_ONLY: YES`

## Real-evidence regression

`PASS`

- Upstream: CUVS / John / `[1,2,3]`
- Projection: John 1-3
- WorkCode: CUVS
- Binding authority: `validateAlignmentPackageBinding()`
- Actual binding: `AEI_ADMITTED`

The regression reads approved L2/L3 evidence and creates an ephemeral projected
view. It contains no fixture-specific production branch, manual admission,
conflict deletion, L3 JSON mutation or wildcard address matching.

## Focused validation

Command:

```text
npx vitest run tests/core/fingerprint/aei/aeiPilot.test.ts
```

- Exit code: 0
- Test files: 1 passed
- Tests: 48 passed
- Failures: 0

Strict touched-module command:

```text
npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck src/core/fingerprint/aei/aeiTypes.ts src/core/fingerprint/aei/aeiPilot.ts tests/core/fingerprint/aei/aeiPilot.test.ts
```

- Exit code: 0
- Result: PASS

## Protected identity verification

| Artifact | SHA-256 | Result |
|---|---|---|
| L2 approval manifest | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` | UNCHANGED |
| L3 approval manifest | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` | UNCHANGED |
| John 1 L2 | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` | UNCHANGED |
| John 2 L2 | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` | UNCHANGED |
| John 3 L2 | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` | UNCHANGED |
| John 1-3 L3 | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` | UNCHANGED |
| AEI input manifest | `34de05794e1972c2d20dcce6b5ed8f003b0538490db273b12cd0f447bfa6455f` | UNCHANGED |

- `L2_ARTIFACTS_UNCHANGED: YES`
- `L3_ARTIFACTS_UNCHANGED: YES`
- `AEI_INPUT_MANIFEST_UNCHANGED: YES`

## Correction-report consistency

The material statements in `aei-address-projection-correction-report.md`
agree with the independent implementation and validation review:

- Baseline and corrected commit;
- Reviewed findings;
- Corrected file set;
- Exact normalized Book identity rule;
- Structured-scope authority;
- Canonical consistency assertion;
- Issue codes;
- Direct test coverage;
- 48-test focused result;
- Strict TypeScript PASS;
- Protected hashes;
- Validator boundaries;
- No evidence execution, bundle creation or Direction start.

No material mismatch was found.

## Exact correction scope

The correction commit changed exactly:

- `src/core/fingerprint/aei/aeiPilot.ts`
- `src/core/fingerprint/aei/aeiTypes.ts`
- `tests/core/fingerprint/aei/aeiPilot.test.ts`
- `docs/pilots/active/l2-l3-john-1-3/aei-address-projection-correction-report.md`

No protected artifact or prior report was changed by the correction commit.

## Findings

No `BLOCKER`, `MAJOR`, `MINOR`, or `OBSERVATION` finding remains.

- `FINDINGS: 0`
- `OPEN_BLOCKERS: 0`

## Final verdict

`PASS_FOR_OWNER_COMPATIBILITY_GATE`

All three prior findings are resolved, focused tests and strict touched-module
checking pass, protected identities remain unchanged, and no blocking or major
finding remains.

Downstream boundary statement:

- AEI execution was not started.
- AlignmentEvidenceBundle was not created.
- Direction was not started.
- No source-chain, six-chain, four-mirror or external-evidence stage was
  started.
- The Owner compatibility gate is ready, but remains to be performed separately.
