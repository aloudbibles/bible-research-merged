# BRM John 1-3 Production Registration V1

## Status

PRODUCTION_REGISTRATION_STATUS: IMPLEMENTED_BROWSER_ACCEPTANCE_PASS

PACKAGE_ID: brm.analysis.cuvs.john.1-3

CONTRACT_VERSION: V1

NATIVE_SCOPE: CUVS / John / Chapters 1-3

RUTH_REGISTERED: YES

JOHN_REGISTERED: YES

INDEPENDENT_FAILURE_ISOLATION: VERIFIED

CUVS_JOHN_RELATIONSHIP_READY: VERIFIED

CUVS_JOHN_APPROVED_EMPTY: VERIFIED

KJV_NATIVE_JOHN_PACKAGE: NO

KJV_PROJECTION_BEHAVIOR: VERIFIED_NOT_AVAILABLE

RUTH_NON_REGRESSION: VERIFIED

SCRIPTURE_CONTINUITY_ON_ANALYSIS_FAILURE: VERIFIED

SLICE_B_INPUTS_UNCHANGED: YES

UI_STATE_TEXT_CORRECTION_PRESERVED: YES

ROLLBACK_BOUNDED: YES

AUTHORIZE_PRODUCTION_REGISTRATION: YES

NEXT_DECISION: REVIEW_JOHN_1_3_PRODUCTION_REGISTRATION_IMPLEMENTATION

## Owner authorization

Normal production registration was authorized for the existing approved
John 1-3 package. The implementation does not change package identity,
contract version, John Record IDs, approved assets or approval manifests.

## Governing approvals

- `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-OWNER-DECISION-V1.md`
- `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-SLICE-B-EVIDENCE-V1.md`
- `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-SLICE-C-EVIDENCE-V1.md`
- `docs/architecture/BRM-JOHN-1-3-PRODUCTION-REGISTRATION-READINESS-V1.md`
- `docs/architecture/BRM-JOHN-1-3-UI-ANALYSIS-STATE-ACCEPTANCE-V1.md`
- `docs/architecture/BRM-JOHN-1-3-UI-ANALYSIS-STATE-TEXT-CORRECTION-V1.md`

## Baseline

- Starting HEAD: `0b30c9c6df1febddcdc416e7cd0a6bde0195faeb`
- Starting worktree: clean
- Starting composition: Ruth-only production approved-analysis registry
- Normal composition did not instantiate or register the John loader

## Frozen input verification

`npm run l2l3:john-slice-b:check` returned `JOHN_SLICE_B_CHECK_PASS`.

The package identity and counts are unchanged:

- packageId: `brm.analysis.cuvs.john.1-3`
- contractVersion: `V1`
- native scope: CUVS / John / Chapters 1-3
- 16 total Steps
- chapter Step counts: 7 / 4 / 5
- 14 relational traits
- 1 interpretive hotspot
- 10 approved L3-referenced L2 IDs
- 6 approved-empty L2 IDs
- zero unknown L3 references
- zero invalid bindings

The seven browser asset hashes remained exact:

| Asset | SHA-256 |
|---|---|
| `john-1.l2.json` | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| `john-2.l2.json` | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| `john-3.l2.json` | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| `l2-approval-manifest.json` | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| `john-1-3.l3.json` | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| `l3-approval-manifest.json` | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| `approved-analysis-package.manifest.json` | `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e` |

## Previous production composition

Before registration, `src/main.tsx` created the Ruth-only browser pilot runtime
and supplied its capability, Step analysis and registry to `App`.

The previous generic runtime also represented one aggregate lifecycle and
could replace all packages. It did not provide a package-set publication
event distinct from aggregate lifecycle status.

## Final composition

`src/main.tsx` now creates one production approved-analysis owner with:

- the existing Ruth approved-analysis loader;
- the existing John approved-analysis loader.

The owner creates one stable registry and loads both packages independently.
Package-ready publication adds to the current package set; package failure
adds no package and records failure only for the loader's declared scopes.

The existing Ruth capability and Step analysis remain passed to App for Ruth
regression behavior. The combined production registry is passed for generic
package lookup and UI state resolution.

## Independent lifecycle model

The model tracks Ruth and John independently:

- Ruth READY / John READY: both packages are published
- Ruth READY / John FAILED: Ruth remains published
- Ruth FAILED / John READY: John remains published
- both FAILED: neither package is published
- Ruth LOADING: only Ruth native/projected scopes load
- John LOADING: only John native scope loads
- unknown Work/Book: no applicability and no unrelated failure

The registry publishes package-set changes through `subscribePackages`.
The existing runtime status subscription remains available for aggregate and
applicable status transitions.

## Failure-isolation matrix

Focused tests verify:

- Ruth READY with John FAILED preserves Ruth
- Ruth FAILED with John READY preserves John
- both FAILED report independent failed scopes
- loading is scoped to the active package
- unknown scopes receive no package failure
- one package publication does not erase another
- John failure does not block Scripture
- Ruth failure does not remove John

## Package publication behavior

Publication reuses the existing John and Ruth loaders and package factories.
No parsing or hashing logic was duplicated.

## Package-set publication follow-up

The stable approved-analysis registry is the sole package-set publication
authority. The production runtime owns independent loader state and the union
of successfully loaded packages, then calls the registry once for each actual
union transition. The registry notifies `subscribePackages` once and suppresses
identity-identical replacement as no transition. The production runtime has no
package-listener relay.

App remains reactive to every registry package publication independently of
aggregate runtime status. A later John publication therefore updates App
without requiring an aggregate status transition.

Each loader retains raw SHA-256 verification, manifest validation,
source-authority validation, exact applicability, catalog validation,
approved-empty exact-set validation, unknown-reference rejection and
collision rejection before package publication.

## CUVS John relationship-ready result

CUVS John 1 Step 2 resolves the exact John package, exact Step and relationship
content. Browser acceptance observed the relationship tab with:

- John: source stance / representing source
- 世人／世界: relationship separation
- 接待／信的人: relationship connection

The UI state remains `READY_WITH_RELATIONSHIPS`.

## CUVS John approved-empty result

CUVS John 1 Step 3 resolves `APPROVED_EMPTY` and renders:

`No approved Theme Chain relationships for this Step.`

Browser acceptance verified that text and the approved Step observation.

## Unsupported chapter result

CUVS John chapter 4 has no package Step. It resolves `STEP_NOT_FOUND` through
the existing exact UI semantics, not package integrity failure. Browser
acceptance navigated CUVS John 1 to chapter 4 and observed no stale John 1-3
relationship card or package data.

## KJV boundary

No native KJV John package is registered.

John applicability is native CUVS/John only. No John projected target
applicability is declared. KJV John resolves
`PROJECTION_NOT_AVAILABLE` and renders:

`No CUVS-sourced Theme Chain projection is available for this KJV Step.`

The browser also showed the native KJV Fingerprint source and retained native
KJV Fingerprint attribution. No CUVS package was claimed as native KJV.

## Ruth non-regression

Ruth remains registered in the combined production registry. Its native
Ruth behavior, CUVS-to-KJV projection policy, relationship rendering,
approved-empty behavior and source attribution remain unchanged.

## UI and accessibility

The generic approved package marker seam now recognizes exact CUVS John
catalog entries. The existing native card provides:

- observation/relationship tabs;
- relationship-ready and approved-empty text;
- close control;
- Escape handling inherited from the existing card;
- focus restored through the existing Step-marker mechanism.

Switching no stale Step was tested at the card lifecycle level.

## Browser acceptance

Browser/runtime:

- URL: `http://localhost:5173/`
- user agent: `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.148.0 Chrome/150.0.7871.250 Electron/43.8.10 Safari/537.36`
- viewport: `1310 x 1250`
- device pixel ratio: `1`

Acceptance observations:

- CUVS John 1 Step 2 opened approved relationship content
- CUVS John 1 Step 3 rendered approved-empty text
- CUVS John chapter 4 remained unsupported and showed no stale approved data
- KJV John 1 retained native KJV Fingerprint source attribution
- KJV John 1 Step 3 rendered projection-not-available text
- closing the cards restored the Step markers
- no registration-caused console error was observed
- the interaction did not create History or Research writes

## Bundle and startup

Readiness baseline:

- baseline relevant production JS: `765663` bytes
- baseline build warning: chunk larger than 500 kB

Final build:

- `dist/assets/index-CRDJ2Jmr.js`: `911016` bytes
- gzip: `215184` bytes
- SHA-256: `e8c815d3cd152a41e83ed0ef11264bf790b89f81d50802551a369eaf5f71537c`
- raw change from the `765663`-byte readiness baseline: `+145353` bytes
- raw change from the original registration build: `+368` bytes
- package assets are eager in the production module graph and their loaders
  verify once asynchronously
- no product startup SLA or package-verification SLA was invented
- startup timing and verification timing were not used as acceptance thresholds

The final build emitted the existing large-chunk warning and one unchanged
application bundle-size warning.

## Security and integrity

The existing browser loader still:

- verifies exact raw asset SHA-256 values before parsing
- validates package and L2/L3 manifests
- validates CUVS/John identity and chapter scope
- rejects duplicate or conflicting applicability
- rejects unknown L3 references and invalid bindings
- rejects wrong approved-empty sets
- uses no network, remote package loading or package mutation transport

Optional package failure does not alter the Bible Repository runtime or
Scripture reading state.

## Rollback

Rollback is bounded to production composition:

1. remove `createProductionApprovedAnalysisRuntime()` from `src/main.tsx`
2. restore direct Ruth runtime registry wiring
3. rebuild and rerun the Ruth and John focused suites
4. retain all John assets and evidence unchanged
5. do not migrate Bible, History, Research or Fingerprint data

The direct composition proof is the existing Ruth/John isolation test and
the production readiness test that confirms Ruth and John exact lookups.

## Tests

Final required focused suites passed:

- John UI/card and production readiness suites
- 13 requested/affected test files: 222 tests passed in the focused run
- John Script test rerun isolated: 8 tests passed
- generic component rerun: 18 tests passed
- complete suite: 122 test files passed, 4 skipped
- complete suite tests: 2575 passed, 27 skipped

The complete suite rerun passed without any timeout failures.

## Type-check and build

- `npx tsc -p tsconfig.json --noEmit`: PASS
- `npm run build`: PASS
- final production JS: `index-CRDJ2Jmr.js`
- build warning: existing large application chunk

## Frozen asset verification

Post-implementation and post-build Slice B checks returned
`JOHN_SLICE_B_CHECK_PASS`.

No source, approval manifest or browser asset under
`assets/l2-l3-pilot/john-1-3/` was changed.

## Changed-file list

Production composition and lifecycle:

- `src/main.tsx`
- `src/platform/browser/createProductionApprovedAnalysisRuntime.ts`
- `src/platform/browser/approvedAnalysisRuntime.ts`
- `src/application/l2l3/approvedAnalysisPackage.ts`
- `src/application/l2l3/analysisUiState.ts`

John/Ruth UI integration:

- `src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.ts`
- `src/platform/browser/approved-analysis/ruthApprovedAnalysisPackage.ts`
- `src/platform/browser/createBrowserRuthL2L3Pilot.ts`
- `src/components/StepObservationRelationshipPanel.tsx`
- `src/App.tsx`

Focused tests and evidence:

- `tests/application/l2l3/analysisUiState.test.ts`
- `tests/application/l2l3/johnProductionReadiness.test.ts`
- `tests/components/StructureStepResearchCard.test.tsx`
- `docs/architecture/BRM-JOHN-1-3-PRODUCTION-REGISTRATION-V1.md`

## Findings

- Independent package lifecycle is implemented
- Package-set publication notifies App even while aggregate status stays READY
- Ruth and John package lookup remains exact and collision-safe
- KJV John is not native and no projection applicability is declared
- CUVS John chapter 4 is outside package scope
- Scripture remains independent of analysis failure

## Remaining blockers

None.

## Recommendation

Implement the committed bounded production registration and keep the approved
John package assets frozen.
