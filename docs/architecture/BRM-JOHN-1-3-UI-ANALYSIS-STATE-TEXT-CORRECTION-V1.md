# BRM John 1-3 UI Analysis State Text Correction V1

## 1. Status

Implementation and automated validation are complete. Live browser acceptance
was completed at normal `npm run dev` startup with the repository-relative
`local-input/bible` development library available.

## 2. Governing acceptance report

`docs/architecture/BRM-JOHN-1-3-UI-ANALYSIS-STATE-ACCEPTANCE-V1.md`

## 3. Baseline

- HEAD: `4c10ffb817ae45a1fdbdda1cb220799a8eb951bd`
- Initial worktree: clean
- Initial staged diff: empty

## 4. Authorized scope

The implementation adds a typed UI Analysis state model, application-level
classification, card text mapping, and focused unit/component/App coverage.

## 5. Explicit non-authorizations

No John production registration, default production package composition,
Slice B asset change, manifest change, new projection mapping rule,
History write, Research write, or P3 change was made.

## 6. Root cause

The existing card used a generic unavailable result and universal text even when
the package was not applicable, loading, failed, missing, empty, or projected.

## 7. Previous collapsed state

The universal string `Theme Chain is unavailable.` was removed from the
Structure Step card paths and sidebar fallback.

## 8. New typed state model

The UI-facing union distinguishes:

- `READY_WITH_RELATIONSHIPS`
- `APPROVED_EMPTY`
- `PACKAGE_NOT_APPLICABLE`
- `PACKAGE_LOADING`
- `PACKAGE_FAILED`
- `STEP_NOT_FOUND`
- `PROJECTION_NOT_AVAILABLE`

## 9. State precedence

Runtime failure and loading are checked only after an address matches the
registry runtime's declared native or projected applicability scope. CUVS John
and KJV John therefore remain unaffected by Ruth runtime lifecycle transitions.
Missing native or projected packages precede Step lookup; exact approved-empty
entries precede relationship-ready rendering.

Open cards derive their classification during render from the selected Step
address, live registry status, registry packages and projection lookup. They
do not retain a stale derived-state cache.

## 10. Final text table

| State | Text |
|---|---|
| READY_WITH_RELATIONSHIPS | Existing relationship/hotspot content |
| APPROVED_EMPTY | No approved Theme Chain relationships for this Step. |
| PACKAGE_NOT_APPLICABLE | No approved Theme Chain analysis is available for this location. |
| PACKAGE_LOADING | Loading approved Theme Chain analysis... |
| PACKAGE_FAILED | Approved Theme Chain analysis could not be loaded. |
| STEP_NOT_FOUND | No approved Theme Chain Step matches this location. |
| PROJECTION_NOT_AVAILABLE | No CUVS-sourced Theme Chain projection is available for this KJV Step. |

## 11. Source attribution

Native Fingerprint source text remains unchanged. CUVS packages remain CUVS
source; KJV absent projection remains a projection-not-available state and does
not create native John identity.

## 12. CUVS John live behavior

The resolver maps CUVS John in a registry that has no John package to
`PACKAGE_NOT_APPLICABLE`.

## 13. KJV John live behavior

The resolver maps KJV John with no native package and no CUVS package/projection
to `PROJECTION_NOT_AVAILABLE`.

## 14. Isolated approved-empty behavior

Approved-empty is an explicit catalog-record identity check, not an empty-array
inference. The John 1 Step 3 Record ID is in the approved-empty set and maps to
`APPROVED_EMPTY`.

## 15. Isolated relationship-ready behavior

John 1 Step 2 remains relationship-ready in the isolated approved package.
Ruth relationship rendering is preserved.

## 16. Interaction/focus regression

No interaction or focus implementation was changed. Existing card close/focus
and pane switching behavior remain covered by component/App tests.

## 17. Accessibility

State text is normal text. Failure uses `role="alert"`; loading and other
classified states use `role="status"` where rendered.

## 18. Browser evidence

The browser environment completed normal acceptance at `http://localhost:5173/`
with the repository-relative `local-input/bible` library bridge. CUVS and KJV
John 1 loaded. Live text and card behavior are recorded in Browser acceptance
evidence above. Reload observed the existing development lock-resource 404.

## 19. Tests and commands

- Focused required set: 10 files / 155 tests passed
- `npx tsc -p tsconfig.json --noEmit`: passed
- `npm run build`: passed
- `npm test`: 122 files passed / 4 skipped; 2566 passed / 27 skipped
- `npm run l2l3:john-slice-b:check`: passed twice

## 20. Slice B immutability

All seven reported John Slice B hashes remained unchanged:

- `john-1.l2.json`: `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae`
- `john-2.l2.json`: `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae`
- `john-3.l2.json`: `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3`
- `l2-approval-manifest.json`: `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6`
- `john-1-3.l3.json`: `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d`
- `l3-approval-manifest.json`: `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6`
- `approved-analysis-package.manifest.json`: `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e`

## 21. Production non-registration proof

`src/main.tsx` was not modified. No John runtime or registry was added to normal
production composition.

## 22. Changed-file list

- `src/App.tsx`
- `src/application/l2l3/analysisUiState.ts`
- `src/application/l2l3/approvedAnalysisPackage.ts`
- `src/application/l2l3/ruthL2L3ReadModel.ts`
- `src/platform/browser/approved-analysis/johnApprovedAnalysisPackage.ts`
- `src/platform/browser/createBrowserRuthL2L3Pilot.ts`
- `tests/application/l2l3/analysisUiState.test.ts`
- `tests/components/StructureStepResearchCard.test.tsx`
- `tests/components/App.test.tsx`
- `tests/platform/browser/createBrowserRuthL2L3Pilot.test.ts`
- `docs/architecture/BRM-JOHN-1-3-UI-ANALYSIS-STATE-TEXT-CORRECTION-V1.md`

## 23. Findings

The automated correction is complete and package data remains unchanged. Live
browser acceptance passed for the normal development CUVS/KJV library.

## 24. Browser acceptance evidence

- Normal `npm run dev` startup opened the repository development library through
  `/__brm_dev_bible/`; CUVS and KJV John 1 loaded normally.
- CUVS John 1 Step 2 displayed:
  `No approved Theme Chain analysis is available for this location.`
- KJV John 1 Step 3 displayed:
  `No CUVS-sourced Theme Chain projection is available for this KJV Step.`
- Close restored focus to the respective Step marker and removed the card.
- Switching from the CUVS Step 2 card to the KJV Step 3 card left no stale
  CUVS card behind; closing the KJV card left no research card open.
- KJV John 1 native source text remained visible and unchanged.
- Reload produced only the existing development lock-resource 404
  (`/__brm_dev_bible/.brm-bible-library.lock`); no correction-caused application
  console error was observed.
- No Step interaction performed a History or Research write.

The Ruth approved-analysis runtime registry now exposes live
`LOADING`/`READY`/`FAILED` lifecycle status and subscribes App to changes.
The App resolves LOADING and FAILED through that registry; `src/main.tsx` remains
unchanged and John remains unregistered.

## 25. Remaining blockers

- None for this UI correction's implementation/browser acceptance scope.

## 26. Next decision

UI_CORRECTION_STATUS:
IMPLEMENTED_BROWSER_ACCEPTANCE_PASS

JOHN_PRODUCTION_REGISTERED:
NO

CUVS_STEP_2_TEXT_VERIFIED:
YES

KJV_STEP_3_TEXT_VERIFIED:
YES

APPROVED_EMPTY_TEXT_VERIFIED:
YES

PACKAGE_LOADING_RUNTIME_WIRING_VERIFIED:
YES

PACKAGE_FAILED_RUNTIME_WIRING_VERIFIED:
YES

RUNTIME_STATUS_SCOPE_ISOLATION_VERIFIED:
YES

OPEN_CARD_RUNTIME_TRANSITION_VERIFIED:
YES

FOCUS_RESTORATION_VERIFIED:
YES

KJV_NATIVE_JOHN_L2_L3_PACKAGE:
NO

SLICE_B_INPUTS_UNCHANGED:
YES

AUTHORIZE_PRODUCTION_REGISTRATION:
NO

NEXT_DECISION:
REVIEW_JOHN_UI_ANALYSIS_STATE_TEXT_CORRECTION
