# BRM John 1-3 UI Analysis State Acceptance V1

## 1. Baseline

- HEAD: `b0d9eacbccd13b88f36c1cdbcf59cf474997ad93`
- Initial worktree contained this report as the only relevant untracked file:
  [BRM-JOHN-1-3-UI-ANALYSIS-STATE-ACCEPTANCE-V1.md](BRM-JOHN-1-3-UI-ANALYSIS-STATE-ACCEPTANCE-V1.md)
- `git diff --name-status`: empty
- `git diff --cached --name-status`: empty
- No tracked file was changed during inspection or report finalization.

## 2. Screenshot observations

The live browser showed CUVS on the left and KJV on the right with John 1 open.
The visible markers were Fingerprint structure markers. Their visibility did not
establish that a John L2/L3 package was registered or loaded.

## 3. Production registration state

John 1-3 is not registered in normal production composition:

- [src/main.tsx](../../src/main.tsx) registers only the Ruth runtime.
- The John approved-analysis package manifest marks `not_production_registered: true`.
- The screenshot does not prove a John package failure.
- The screenshot does not prove an approved-empty runtime result.

## 4. Package verification

`npm run l2l3:john-slice-b:check` passed.

- packageId: `brm.analysis.cuvs.john.1-3`
- contractVersion: `V1`
- native scope: CUVS / John / chapters 1-3
- 16 total Steps
- chapter counts: 7 / 4 / 5
- 14 relational traits
- 1 interpretive hotspot
- 10 unique referenced L2 IDs
- 6 approved-empty L2 IDs
- unknown L3 references: 0
- invalid bindings: 0

The approved-empty set was recomputed directly from the three John L2 JSON
artifacts and the John L3 JSON, with the package manifest used as the exact
verification manifest. It matches the manifest exactly:

- `sha256:00468aff553b6c272863fdbcdf189945b4971180953dcb5a2578772ccde83ed9`
- `sha256:100491b92124cb2b8e9615af576d34b48cf37bf214674a874a6a58cc7feda9f4`
- `sha256:2985cf85356e9b7cb577939e62a1f1204f5d1e6cd90f8fe910d6cecc5b3915a5`
- `sha256:2bca25a8fe2445010700a5e7d5f5503869f3a014ebf32c432d283f009f847739`
- `sha256:665453b79946e9500b6c6d4b91f1a3ac917334e87ca0cffc0dc261e7a4656ff8`
- `sha256:c9eaf436ff582e1bc8300c0fdbc2a96ef2ed5d30fb640219970ee4d8f0860845`

## 5. Exact screenshot mappings

The visible Step numbers are one-based `stepOrder` values.

### CUVS left Step 2

- pane Work: CUVS
- Book: John
- Chapter: 1
- visible Step: 2
- internal `stepOrder`: 2
- canonical range: John 1:6-13
- L2 Record ID: `sha256:facc0ac4b90fb69b981043223c986528a23ba8bf85f7e9fb0a083a5f4bc3b6d7`
- L3-referenced: yes
- approved-empty: no
- live result: `PACKAGE_NOT_APPLICABLE`
- live card text: `Theme Chain is unavailable.`

This result exists because John is not registered in production. It is not
`APPROVED_EMPTY`, and it does not prove package failure.

### CUVS left Step 3

- pane Work: CUVS
- Book: John
- Chapter: 1
- visible Step: 3
- internal `stepOrder`: 3
- canonical range: John 1:14-18
- L2 Record ID: `sha256:2bca25a8fe2445010700a5e7d5f5503869f3a014ebf32c432d283f009f847739`
- L3-referenced: no
- approved-empty: yes within the approved John package
- live result: the production runtime must not claim approved-empty while John
  remains unregistered

### CUVS comparison Step

CUVS John 1 Step 1 is range 1-5 and Record ID
`sha256:e9ec2edfdf1182abce9208612157e92ab24e55e9a28a4ce6fbe47ebb56005c5d`.
It belongs to the L3-referenced set.

### KJV right Step 3

- pane Work: KJV
- Book: John
- Chapter: 1
- visible Step: 3
- internal KJV Fingerprint `stepOrder`: 3
- native KJV Fingerprint range: John 1:29-34
- native KJV Fingerprint: available
- native KJV John L2/L3 package: absent
- live CUVS Theme Chain projection: absent
- live classification: `PROJECTION_NOT_AVAILABLE`
- live card text: `Theme Chain is unavailable.`

## 6. CUVS classifications

The package implementation and read-model tests distinguish:

- native CUVS lookup
- package loading and failure
- L3 relationships
- approved-empty relationships
- unsupported Work, Book, chapter and unknown L2 identity

CUVS John 1 Step 2 is `PACKAGE_NOT_APPLICABLE` in the live production runtime,
not `APPROVED_EMPTY`. CUVS John 1 Step 3 is approved-empty in the package,
but an approved-empty runtime result is not proven because the package is not
registered.

## 7. KJV native Fingerprint and Theme Chain

The live KJV panel identifies `Structure source: native KJV Fingerprint`.
The native KJV range model remains separate from the approved CUVS Theme Chain
package. KJV John 1 has no native John L2/L3 package and no registered CUVS
sourced projection; therefore KJV John 1 Step 3 is
`PROJECTION_NOT_AVAILABLE`.

## 8. UI state pipeline

The marker interaction passes exact pane Work, Book, Chapter, range and
`stepOrder` values into the Step card path. The live code distinguishes native
Fingerprint fallback and Ruth package behavior, but the generic
`THEME_CHAIN_READER_NO_DATA` result is used for John and maps directly to
`Theme Chain is unavailable.`

The exact fallback is emitted in [src/App.tsx](../../src/App.tsx). It does not
currently represent a package state union covering approved-empty,
not-applicable, loading, failure, missing Step or projection-not-available.

## 9. Interaction and focus

Verified accepted behavior:

- Step marker activation opens the exact selected Step card.
- Switching Step or pane changes the active card without stale duplication.
- Close removes the intended card.
- Close restores focus to the triggering Step control with `preventScroll: true`.
- CUVS and KJV source attribution remains visually separated.
- Independent pane scrolling and selection were not corrupted.
- Cards did not permanently cover selected Scripture content.
- No presentation interaction was observed to create a History or Research write.

## 10. Wording assessment

The current generic fallback collapses distinct semantic states:

- `APPROVED_EMPTY`
- `PACKAGE_NOT_APPLICABLE`
- `PACKAGE_LOADING`
- `PACKAGE_FAILED`
- `STEP_NOT_FOUND`
- `PROJECTION_NOT_AVAILABLE`

The existing text is therefore state-mapping ambiguous for CUVS and KJV
John 1. The interaction model itself is accepted, but the state text requires
correction.

The following are proposed future wording only. They are not implemented in
this task:

- APPROVED_EMPTY: `No approved Theme Chain relationships for this Step.`
- PACKAGE_NOT_APPLICABLE or unsupported location:
  `No approved Theme Chain analysis is available for this location.`
- PACKAGE_LOADING: `Loading approved Theme Chain analysis...`
- PACKAGE_FAILED: `Approved Theme Chain analysis could not be loaded.`
- PROJECTION_NOT_AVAILABLE:
  `No CUVS-sourced Theme Chain projection is available for this KJV Step.`

## 11. Browser evidence

- Environment: Electron/Chromium
- User agent:
  `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Code/1.148.0 Chrome/150.0.7871.250 Electron/43.8.10 Safari/537.36`
- Tested URL: `http://127.0.0.1:5178/`
- Viewport: 1310 x 1250
- CUVS Step 2 interaction: opened `Theme Chain is unavailable.` in the left card
- KJV Step 3 interaction: opened `Theme Chain is unavailable.` in the right card
- Closing both cards removed the cards and returned focus to their Step markers
- One HTTP 404 resource request was observed; it did not affect the tested
  Scripture, Fingerprint or card behavior
- Browser screenshots were captured in the active inspection session. No
  repository image reference was available for this report.

## 12. Automated tests

Completed results:

- Slice B check: PASS
- focused tests: 8 files / 128 tests PASS
- full suite: 121 files passed / 4 skipped
- 2544 tests passed / 27 skipped
- production build: PASS
- strict TypeScript production check: PASS

## 13. Required correction

Add explicit UI state mapping and text for each semantic state. No UI text,
package asset, registry, test or production code was changed for this report.

## 14. Final acceptance status

The interaction and source-attribution behavior is accepted. The generic card
text remains a state-mapping defect and requires a separately authorized UI
correction.

UI_ACCEPTANCE_STATUS:
UI_ACCEPTED_WITH_STATE_MAPPING_CORRECTION_REQUIRED

JOHN_PRODUCTION_REGISTERED:
NO

CUVS_STEP_2_CLASSIFICATION:
PACKAGE_NOT_APPLICABLE

CUVS_APPROVED_EMPTY_RUNTIME_PROVEN:
NO

KJV_FINGERPRINT_SOURCE:
NATIVE_KJV

KJV_NATIVE_JOHN_L2_L3_PACKAGE:
NO

KJV_THEME_CHAIN_CLASSIFICATION:
PROJECTION_NOT_AVAILABLE

INTERACTION_AND_FOCUS:
ACCEPTED

UI_STATE_TEXT_CORRECTION_REQUIRED:
YES

AUTHORIZE_UI_CHANGE:
NO

NEXT_DECISION:
AUTHORIZE_JOHN_UI_ANALYSIS_STATE_TEXT_CORRECTION
