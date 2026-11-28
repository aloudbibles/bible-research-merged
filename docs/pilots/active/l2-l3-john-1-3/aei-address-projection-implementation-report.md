# AEI Address Boundary Projection Implementation Report

## Status

`READY_FOR_INDEPENDENT_COMPATIBILITY_REVIEW`

## Baseline

- Implementation baseline HEAD: `6c251f280079a2d270753d25d9ff429bf905a9c5`
- Branch: `master`
- Compatibility-review commit: `6c251f280079a2d270753d25d9ff429bf905a9c5`
- Owner decision: `docs/architecture/BRM-AEI-V0.1-ADDRESS-INTEROPERABILITY-DECISION.md`
- Owner decision status: `MATCH`

## Implementation boundary

Projection owner: `AEI_INPUT_BOUNDARY`

The implementation exports:

- `projectApprovedChapterScopeToAlignmentAddress(...)`
- `projectAlignmentEvidenceInputForBinding(...)`

These functions project an approved structured upstream Chapter scope into an
ephemeral `AlignmentAddress` and an ephemeral projected AEI input view. They do
not modify approved upstream artifacts or L3 packages.

The existing `validateAlignmentPackageBinding()` remains responsible for exact
binding comparison and independent WorkCode/source binding validation.

## Supported scope

The projection supports:

- one supported Work;
- one exact canonical Book identity;
- nonempty Chapter sequences;
- positive parseable integer Chapters;
- unique Chapters;
- strictly ascending Chapters;
- contiguous Chapters;
- canonical `CHAPTER` and `CHAPTER_RANGE` address types.

Supported Work identities are `CUVS`, `JND`, and `KJV`. Work identity remains
separate from canonical address text and from binding validation.

## Canonicalization examples

- `CUVS / John / [1]` -> `John 1`
- `CUVS / John / [1, 2, 3]` -> `John 1-3`

The scope `[1, 3]` is rejected and is never projected to `John 1-3`.

## Typed rejection outcomes

The projection result exposes:

- `EMPTY_CHAPTER_SCOPE`
- `NON_POSITIVE_CHAPTER`
- `UNPARSEABLE_CHAPTER_IDENTITY`
- `DUPLICATE_CHAPTER`
- `NON_ASCENDING_CHAPTERS`
- `NON_CONTIGUOUS_CHAPTERS`
- `UNKNOWN_BOOK_CODE`
- `AMBIGUOUS_BOOK_CODE`
- `UNSUPPORTED_CROSS_BOOK_SCOPE`
- `UNSUPPORTED_ADDRESS_TYPE`
- `UNSUPPORTED_WORK_CODE`

There is no best-effort canonical address for a rejected scope.

## Touched production files

- `src/core/fingerprint/aei/aeiTypes.ts`
- `src/core/fingerprint/aei/aeiPilot.ts`
- `src/core/fingerprint/aei/index.ts` (no content change; existing wildcard
  exports expose the functions)

## Touched test files

- `tests/core/fingerprint/aei/aeiPilot.test.ts`

## Focused validation

Command:

```text
npx vitest run tests/core/fingerprint/aei/aeiPilot.test.ts
```

Result:

```text
42 tests passed
```

## Protected artifact hashes

The following hashes were recorded before implementation and confirmed unchanged
after implementation:

```text
224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6  docs/pilots/active/l2-l3-john-1-3/l2-approval-manifest.json
5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6  docs/pilots/active/l2-l3-john-1-3/l3-approval-manifest.json
8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae  docs/pilots/active/l2-l3-john-1-3/l2-output/john-1.l2.json
f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae  docs/pilots/active/l2-l3-john-1-3/l2-output/john-2.l2.json
9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3  docs/pilots/active/l2-l3-john-1-3/l2-output/john-3.l2.json
2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d  docs/pilots/active/l2-l3-john-1-3/l3-output/john-1-3.l3.json
34de05794e1972c2d20dcce6b5ed8f003b0538490db273b12cd0f447bfa6455f  docs/pilots/active/l2-l3-john-1-3/aei-input-manifest.json
```

## Validation gates

- `OWNER_DECISION_MATCH`: YES
- `SINGLE_CHAPTER_PROJECTION`: PASS
- `CONTIGUOUS_RANGE_PROJECTION`: PASS
- `NON_CONTIGUOUS_REJECTION`: PASS
- `NON_ASCENDING_REJECTION`: PASS
- `DUPLICATE_CHAPTER_REJECTION`: PASS
- `EMPTY_CHAPTER_REJECTION`: PASS
- `DIFFERENT_WORK_REJECTION`: PASS
- `DIFFERENT_BOOK_REJECTION`: PASS
- `REAL_EVIDENCE_JOHN_1_3`: PASS
- `VALIDATOR_NORMALIZATION_ADDED`: NO
- `MANUAL_ADMISSION_OVERRIDE_ADDED`: NO
- `L2_ARTIFACTS_MODIFIED`: NO
- `L3_ARTIFACTS_MODIFIED`: NO
- `AEI_INPUT_MANIFEST_MODIFIED`: NO
- `AEI_EXECUTION_STARTED`: NO
- `ALIGNMENT_EVIDENCE_BUNDLE_CREATED`: NO
- `DIRECTION_STARTED`: NO
