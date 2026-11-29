# BRM John 4-6 Multi-Range Package Readiness V1

## 1. Classification

`BLOCKED_SOURCE_AUTHORITY`

The approved-analysis registry was also found to require a bounded generic
range applicability correction. The correction is implemented and validated,
but candidate generation remains blocked because no owner/reviewer authority
or candidate-generation authorization exists for John 4-6.

## 2. Baseline

- HEAD: `be4cbfb7d150464fc1da83790a9e9fbf1931773a`
- The readiness-pack files were supplied as untracked local-input files.
- John 1-3 closeout commit: `be4cbfb`
- John 1-3 production registration commit: `0627670`
- Exactly-once publication follow-up commit: `62c8fa0`
- `npm run l2l3:john-slice-b:check`: PASS

## 3. Frozen John 1-3 Status

Package ID `brm.analysis.cuvs.john.1-3` remains unchanged. The runtime package
applicability range is 1-3; no package asset, manifest, L2/L3 record, package
identity, or browser asset hash was changed.

Frozen browser asset identities:

- John 1 L2: `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae`
- John 2 L2: `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae`
- John 3 L2: `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3`
- L2 approval manifest: `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6`
- John 1-3 L3: `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d`
- L3 approval manifest: `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6`
- Approved package manifest: `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e`

The L3 manifest hash in the closeout record is the frozen identity used by the
application and browser asset pins.

## 4. Current Applicability Model

Before range applicability, registry uniqueness and lookup used only
`sourceWorkCode + osisBookCode`, so only one CUVS/John package could exist.

The generic correction adds an immutable optional
`ApprovedAnalysisChapterRange { startChapter, endChapter }` to package and
scope models. Package lookup now accepts an exact chapter and matches only the
range containing that chapter. Without a chapter, lookup remains deterministic
for a single package and does not infer a winner among ranged packages.

For scoped runtime status, an exact chapter-specific status key is checked
first. When the exact key is absent and the scope is unbounded, the generic
runtime falls back to the equivalent unbounded Work/Book status key. This
preserves native Work codes and projected target Work codes without hard-coded
Book or Work special cases.

John 1-3 and Ruth 1-4 both declare their existing ranges. Package IDs,
contract versions and content assets remain unchanged.

## 5. Exact Lookup Matrix

| Address | Result |
|---|---|
| CUVS / John / 1 | `brm.analysis.cuvs.john.1-3` |
| CUVS / John / 3 | `brm.analysis.cuvs.john.1-3` |
| CUVS / John / 4 | Synthetic proposed 4-6 fixture only |
| CUVS / John / 6 | Synthetic proposed 4-6 fixture only |
| CUVS / John / 7 | No package |

The synthetic 4-6 package is test-only. No approved asset or production
registry entry was created.

## 6. Collision Policy

The registry rejects:

- invalid or empty ranges;
- ranges whose catalog contains chapters outside the declared range;
- unbounded plus ranged applicability for the same Work and Book in either
  registration order;
- overlapping ranged packages for the same Work and Book;
- two unbounded packages for the same Work and Book;
- duplicate package IDs;
- ambiguous range matches.

Adjacent ranges are allowed. Ranged plus ranged applicability succeeds only
for disjoint ranges. Lookup and collision validation are independent of
registration order.

## 7. Lifecycle Isolation

Range status is represented by the existing scoped runtime status mechanism.
Loading or failure for 4-6 affects only chapters 4-6. Chapters 1-3 remain
available if 4-6 fails or is removed. Unknown chapters do not inherit another
range's status. Synthetic tests cover 1-3 READY plus 4-6 READY, 4-6 failure,
and removal. An unbounded scope retains native or projected chapter fallback:
a `LOADING` or `FAILED` unbounded status is visible for chapter queries,
while ranged scopes remain non-leaking outside their declared range.

## 8. Publication Behavior

Package-set publication remains identity-set driven. The existing
registration test proves one publication for Ruth, then John, exactly once
without a second relay. Range-aware synthetic tests prove one transition for
1-3 and one additional transition for 4-6.

## 9. Source-Authority Inventory

Existing repository source evidence:

- CUVS source: `local-input/bible/sources/CUVS/CUVS.txt`
- Source SHA-256: `55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3`
- CUVS manifest: `local-input/bible/bibles.manifest.json`
- Work/Book/coverage:
  - John 4: 54 verses, 1-54
  - John 5: 47 verses, 1-47
  - John 6: 71 verses, 1-71
- Coverage verification: local CUVS SQLite joined chapter/verse rows verified
  John 4-6 counts.
- Owner/reviewer: none recorded
- Authorization date: none
- Candidate generation: not authorized

The `约翰福音对齐方法.md` document is a methodology/navigation document, not
approved per-chapter John 4-6 evidence and does not authorize generation.
No independent L2/L3 John 4-6 approved package or candidate source was found.

The machine-readable inventory is in
`docs/architecture/BRM-JOHN-4-6-SOURCE-EVIDENCE-INVENTORY-V1.json`.

## 10. Test Evidence

Focused range/readiness suites: 50 tests passed across 5 files.
Coverage includes:

- adjacent range coexistence;
- exact chapter lookup;
- invalid range rejection;
- overlap rejection;
- symmetric unbounded/ranged collision rejection;
- registration-order independence;
- unbounded native/projected chapter status fallback;
- ranged status non-leakage outside its range;
- scoped failure/removal;
- package-set exactly-once publication;
- Ruth and John 1-3 frozen non-regression;
- KJV native John absence.

## 11. Validation

Final validation:

- Strict TypeScript: PASS
- Production build: PASS
- Full Vitest suite: 122 files passed, 4 skipped; 2584 tests passed, 27 skipped
- Focused L2/L3 suite: 5 files passed; 50 tests passed
- Frozen John Slice B check: PASS

## 12. Changed Files

- `src/application/l2l3/approvedAnalysisPackage.ts`
- `src/application/l2l3/analysisUiState.ts`
- `src/platform/browser/approvedAnalysisRuntime.ts`
- `src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.ts`
- `src/platform/browser/approved-analysis/ruthApprovedAnalysisPackage.ts`
- `src/platform/browser/createBrowserRuthL2L3Pilot.ts`
- `src/application/l2l3/ruthL2L3ReadModel.ts`
- `tests/application/l2l3/approvedAnalysisPackage.test.ts`
- `tests/application/l2l3/analysisUiState.test.ts`
- `tests/application/l2l3/johnProductionReadiness.test.ts`
- `docs/architecture/BRM-JOHN-4-6-MULTI-RANGE-PACKAGE-READINESS-V1.md`
- `docs/architecture/BRM-JOHN-4-6-SOURCE-EVIDENCE-INVENTORY-V1.json`

No John 1-3 asset or manifest file is changed.

## 13. Rollback

Rollback removes only the generic range fields and four range-aware test files.
It must not restore the original whole-Work duplicate applicability in a
package set that contains adjacent ranges.

## 14. Owner Decision

The next owner decision must supply:

- authoritative John 4-6 source reviewer/owner;
- source normalization policy;
- explicit L2 candidate-generation authorization;
- separate L2 approval;
- separate L3 candidate/approval authorization;
- package publication authorization;
- production registration authorization.

No native KJV John package or new projection rule is authorized.
