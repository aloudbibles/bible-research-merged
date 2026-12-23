# BRM John 1-3 Generic Package Slice C Evidence V1

## Status

SLICE_C_STATUS:
READY_FOR_OWNER_REVIEW

NEXT_DECISION:
REVIEW_JOHN_1_3_SLICE_C_LOADER_READ_MODEL_EVIDENCE

## Governing owner decision

This implementation follows:

- `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-OWNER-DECISION-V1.md`
- `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-SLICE-B-EVIDENCE-V1.md`

## Approved Slice B inputs

The approved browser asset directory remains:

- `assets/l2-l3-pilot/john-1-3/`

Pre-change and post-change `npm run l2l3:john-slice-b:check` returned
`JOHN_SLICE_B_CHECK_PASS`.

Final asset identities:

| Asset | Byte size | SHA-256 |
|---|---:|---|
| `john-1.l2.json` | 30986 | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| `john-2.l2.json` | 20503 | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| `john-3.l2.json` | 24325 | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| `l2-approval-manifest.json` | 3691 | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| `john-1-3.l3.json` | 18958 | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| `l3-approval-manifest.json` | 4579 | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| `approved-analysis-package.manifest.json` | 11382 | `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e` |

The authoritative source and browser asset hashes remained unchanged.

## Baseline

Starting HEAD:

- `1f813573cb323a2e19cdd707d5ce7a9a3aab3839`

The starting worktree was clean. The baseline matched the requested HEAD.

## Authorized scope

Slice C added a browser-safe John package definition, loader/read-model
integration, isolated registry tests, and this evidence document. Slice C did
not register John in production startup.

Explicit non-authorizations remained unchanged:

- no production registration;
- no default runtime wiring;
- no `src/main.tsx` wiring;
- no user-facing UI exposure;
- no native KJV package;
- no approved-source mutation;
- no Slice B asset mutation;
- no runtime refactor;
- no remote loading, download, install or update.

## Files changed

- `src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.ts`
- `tests/application/l2l3/johnL2L3ReadModel.test.ts`
- `tests/platform/browser/createBrowserJohnL2L3Pilot.test.ts`
- `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-SLICE-C-EVIDENCE-V1.md`

No existing Ruth implementation or generic package implementation required a
source change.

## Generic architecture

The implementation reuses:

- `createApprovedAnalysisStepCatalog`;
- `createApprovedAnalysisPackage`;
- `createApprovedAnalysisPackageRegistry`;
- `L2ObservationReadRepository`;
- `L3RelationshipReadRepository`;
- the browser raw-asset and `WebCryptoSha256Provider` conventions;
- the existing cross-Work adapter and CUVS-to-KJV projection policy.

No broad Ruth renaming or new John-only domain type hierarchy was added. The
John module is bounded to approved package construction and browser-safe asset
verification.

## John package loader

The package identity is:

- package ID: `brm.analysis.cuvs.john.1-3`;
- contract version: `V1`;
- source Work: `CUVS`;
- OSIS Book: `John`;
- canonical Book number: `43`;
- chapters: `1, 2, 3`.

The loader imports the seven committed browser raw assets, verifies all raw
SHA-256 values before parsing, validates package/manifest status and identity,
validates source-authority and browser-asset entries, chapter counts, L2/L3
catalog evidence, approved-empty identity set, CUVS/KJV boundary, package
registry applicability and ordered catalog identity.

Failure boundaries include missing or malformed assets, hash mismatch, wrong
manifest identity/count/authorization, unexpected browser paths, duplicate L2
IDs or canonical addresses, unknown or invalid L3 bindings, unresolved
transforms and unsupported CUVS/John scope.

## Package construction

The constructed package retains:

- 16 unique L2 Record IDs;
- 7 / 4 / 5 Step counts for John 1 / 2 / 3;
- exact canonical verse ranges;
- 14 relational traits;
- 1 interpretive hotspot;
- 10 unique referenced L2 IDs;
- 6 approved-empty L2 IDs;
- zero unknown L3 Record references;
- zero invalid L3 bindings.

The approved-empty set is represented by successful L3 reads with
`relationships: []` and `hotspots: []`. It is not treated as a loader failure.

## Read-model behavior

The read model resolves exact CUVS / John / Chapter / Step and exact canonical
range addresses, exposes L2 observations and associated L3 relationships,
hotspots and approved-empty results, and does not mutate catalog/package state
across repeated reads.

Unsupported chapter, different Book and unknown Work queries return no package
or no Step. KJV is not a native John package.

## Registry coexistence

An isolated registry test proves:

- CUVS/Ruth resolves Ruth;
- CUVS/John resolves John;
- package IDs are unique;
- duplicate package IDs are rejected;
- duplicate Work/OSIS applicability is rejected;
- unknown applicability returns no package;
- Ruth-first and John-first registration do not change exact lookup behavior.

## Cross-Work boundary

The implementation did not create a native KJV package. KJV is absent from the
John package registry. Existing CUVS-to-KJV same-canonical-range projection
policy may represent CUVS as a source for KJV where the existing guide proves
the mapping; no John-specific guide entry or product projection rule was
added.

## Validation

Commands:

- `npm run l2l3:john-slice-b:check`
- `npx vitest run tests/application/l2l3/johnL2L3ReadModel.test.ts tests/platform/browser/createBrowserJohnL2L3Pilot.test.ts tests/scripts/johnSliceB.test.ts tests/application/l2l3/approvedAnalysisPackage.test.ts tests/application/l2l3/ruthL2L3ReadModel.test.ts tests/application/l2l3/crossWorkAnalysisAdapter.test.ts tests/platform/browser/createBrowserRuthL2L3Pilot.test.ts`
- `npx tsc -p tsconfig.json --noEmit`
- `npm run build`

Results:

- Slice B check-only: PASS;
- affected test files: 7 passed;
- affected test count: 88 passed;
- negative tests for changed bytes, malformed JSON, identity/manifest
  authorization, unsupported scope, duplicate IDs/bindings and registry
  collisions: PASS;
- strict TypeScript: PASS;
- production build: PASS.

## Production non-integration proof

Production source search found the John package only inside its isolated
approved-analysis module and test references. It found no John package import
or asset reference in `src/main.tsx`, `src/App.tsx`, UI components or normal
application startup composition.

No production registry constant/factory changed. No UI path was added. No native
KJV package was created. No remote loading or package mutation mechanism was
added.

## Scope and immutability

Final substantive source changes are limited to the authorized categories:

- one John package definition/loader module;
- two focused test files;
- one Slice C evidence document.

No approved source JSON, Slice B asset, manifest candidate, Ruth asset,
`src/main.tsx`, `src/App.tsx`, UI, package script, Scripture, History,
Research, Fingerprint or mutation code was changed.

## Remaining blockers

None in the bounded Slice C implementation scope.

## Commit

Committed only after final Slice C gates pass.
