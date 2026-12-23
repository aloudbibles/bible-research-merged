# AEI Address Projection Compatibility Correction Report

## Status

`READY_FOR_COMPATIBILITY_RE_REVIEW`

## Baseline

- Repository: `C:\Projects\bible-research-merged`
- Baseline HEAD: `9e75bccac6f6331ac8d47b08b2eea822e8b0fdd5`
- Branch: `master`
- Worktree before correction: clean
- Reviewed implementation commit: `4bc14a5c5cb38fd6d7ddd62b6afb09d632601fdd`
- Independent review commit: `9e75bccac6f6331ac8d47b08b2eea822e8b0fdd5`

Required ancestors were confirmed present:

- `0cd4f528f8b46f3978d51b66a6a87d64a6cb5c0b`
- `6c251f280079a2d270753d25d9ff429bf905a9c5`
- `4bc14a5c5cb38fd6d7ddd62b6afb09d632601fdd`
- `9e75bccac6f6331ac8d47b08b2eea822e8b0fdd5`

## Reviewed Findings

- `AEI-ADDR-REVIEW-001`: resolved. Book resolution no longer uses substring,
  prefix, suffix, fuzzy or partial matching.
- `AEI-ADDR-REVIEW-002`: resolved. Structured L3 scope is always validated
  before projection, and an existing canonical address is only a consistency
  assertion.
- `AEI-ADDR-REVIEW-003`: resolved. Direct projection and structured-scope
  regressions cover Book, Chapter, Work and canonical consistency cases.

## Corrected Files and Symbols

- `src/core/fingerprint/aei/aeiTypes.ts`
  - Added `MISSING_STRUCTURED_SCOPE`.
  - Added `CANONICAL_SCOPE_CONFLICT`.
- `src/core/fingerprint/aei/aeiPilot.ts`
  - `projectApprovedChapterScopeToAlignmentAddress(...)` now performs exact
    normalized Book identity resolution.
  - `projectL3PackageAddressForBoundary(...)` now requires structured Work,
    Book and Chapters fields, projects an ephemeral view, and compares an
    optional existing canonical address with the projected canonical address.
- `tests/core/fingerprint/aei/aeiPilot.test.ts`
  - Added direct exact-identity, malformed-Chapter, signed-Chapter,
    unsupported-Work, structured-consistency and missing-scope regressions.

## Exact Book Identity Rule

The projection resolves only exact canonical OSIS ID, canonical title or
canonical abbreviation identities. Mechanical matching uses surrounding
whitespace removal and case folding only. It does not infer aliases and does
not use substring, prefix, suffix, fuzzy, edit-distance or unique-partial
matching.

`Joh`, `oh`, `Tim`, empty strings and unsupported partial strings are
`UNKNOWN_BOOK_CODE`. Exact resolution that maps to more than one canonical
catalog Book is `AMBIGUOUS_BOOK_CODE`.

## Structured-Scope Authority Rule

`projectL3PackageAddressForBoundary(...)` never returns an upstream package
unchanged as an authority shortcut. It requires structured `work_code`,
`book_code` and `chapters`, runs the approved deterministic Chapter projection,
creates an ephemeral package view and preserves the original package object
unchanged.

An existing `canonical_address` is optional and is asserted only against the
projected canonical address. Missing or conflicting structured fields fail
typed and do not produce a successful projected address.

## Canonical Consistency Rule

- `John / [1,2,3]` with existing `John 1-3`: `ACCEPT CONSISTENT` / projected
  ephemeral view.
- `John / [1,2]` with existing `John 1-3`:
  `CANONICAL_SCOPE_CONFLICT`.
- `John / [1,2,3,4]` with existing `John 1-3`:
  `CANONICAL_SCOPE_CONFLICT`.
- Missing structured Work, Book or Chapters:
  `MISSING_STRUCTURED_SCOPE`.
- A different Book with the same existing canonical string:
  `CANONICAL_SCOPE_CONFLICT`.

## New Issue Codes

- `MISSING_STRUCTURED_SCOPE`
- `CANONICAL_SCOPE_CONFLICT`

## Added Test Cases

Direct tests cover:

- exact OSIS, canonical title and canonical abbreviation identities;
- exact ambiguity behavior and `Tim`/partial rejection;
- empty Book;
- non-integer and malformed Chapters;
- zero and negative Chapters;
- unsupported Work;
- different Work binding rejection;
- consistent existing canonical address;
- missing/extra structured Chapters;
- missing structured Work/Book/Chapters;
- different-Book canonical conflict;
- approved CUVS John 1-3 real-evidence regression.

## Focused Validation

Command:

```text
npx vitest run tests/core/fingerprint/aei/aeiPilot.test.ts
```

Result:

- 1 test file passed;
- 48 tests passed;
- 0 tests failed.

## Strict TypeScript Validation

Command:

```text
npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck src/core/fingerprint/aei/aeiTypes.ts src/core/fingerprint/aei/aeiPilot.ts tests/core/fingerprint/aei/aeiPilot.test.ts
```

Result: PASS.

## Protected-Artifact Hash Verification

| Artifact | SHA-256 |
|---|---|
| L2 approval manifest | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| L3 approval manifest | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| John 1 L2 | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| John 2 L2 | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| John 3 L2 | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| John 1-3 L3 | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| AEI input manifest | `34de05794e1972c2d20dcce6b5ed8f003b0538490db273b12cd0f447bfa6455f` |

All recalculated hashes match their prior approved identities.

## Validator and Authorization Preservation

- `packageAddressMatches()` responsibility unchanged.
- `validateAlignmentPackageBinding()` responsibility unchanged.
- `runAEIPilot()` responsibility unchanged.
- `VALIDATOR_NORMALIZATION_ADDED`: NO
- `MANUAL_AEI_ADMISSION_OVERRIDE`: NO
- `PASSAGE_ADDRESS_MISMATCH_SUPPRESSED`: NO
- `WORKCODE_CHECK_WEAKENED`: NO
- `MISSING_ADDRESS_WILDCARD`: NO
- AEI execution: NO
- AlignmentEvidenceBundle creation: NO
- Direction: NO
