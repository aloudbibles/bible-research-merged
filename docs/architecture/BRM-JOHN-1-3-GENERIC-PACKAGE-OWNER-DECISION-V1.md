# BRM John 1-3 Generic Package Owner Decision V1

## 1. Status

**DOCUMENT STATUS: OWNER_DECISION_REQUIRED**

The live repository contract and the approved John 1-3 evidence are verified.
The external proposal is not authoritative until a final owner decision records
the repository-compatible literals. This Slice A does not create a package,
browser assets, loader/registry entry, or production registration.

The exact package-identity value is syntactically compatible with the live
repository. The proposed generic contract version is not the repository-used
value and remains a substantive owner choice. Accordingly, no Slice B or
Slice C authorization is recorded.

## 2. Decision question

Should the repository finalize a CUVS / John / chapters 1-3 approved-analysis
package identity using:

- proposed `packageId`: `brm.analysis.cuvs.john.1-3`, or a separately approved
  repository-compatible correction;
- repository-used generic package `contractVersion`: `V1`, or a separately
  approved new generic contract literal;
- no production registration, native KJV package, or approved-source mutation?

The owner must explicitly approve the final literal values and boundaries.

## 3. Repository evidence reviewed

| Repository evidence | Exact path or symbol | Finding |
|---|---|---|
| Generic identity | `src/application/l2l3/approvedAnalysisPackage.ts` / `ApprovedAnalysisPackageIdentity` | Defines package ID, native source Work, OSIS Book, canonical book number, and contract version as strings/numbers; it is not a literal union or structured Work/range type |
| Step catalog | `src/application/l2l3/approvedAnalysisPackage.ts` / `createApprovedAnalysisStepCatalog` | Owns exact CUVS/OSIS/chapter/Step/range/L2-record entries and rejects duplicate addresses and conflicting record ranges |
| Registry | `src/application/l2l3/approvedAnalysisPackage.ts` / `createApprovedAnalysisPackageRegistry` | Lookups use `sourceWorkCode + osisBookCode`; it rejects duplicate applicability and duplicate or conflicting package IDs |
| Asset/loader boundary | `src/platform/browser/approvedAnalysisRuntime.ts` / `ApprovedAnalysisPackageAsset`, `ApprovedAnalysisPackageLoader` | Asset descriptors carry role, raw text, and expected SHA-256; the loader returns a package or null |
| Generic runtime architecture | `docs/architecture/BRM-GENERIC-APPROVED-ANALYSIS-PACKAGE-RUNTIME-V1.md` | Ruth is the sole production package and future approved Books require package registration |
| Ruth identity | `src/application/l2l3/ruthL2L3ReadModel.ts` / `APPROVED_RUTH_ANALYSIS_PACKAGE_IDENTITY` | Exact package ID `BRM-L2-L3-RUTH-1-4-PILOT-01`; CUVS / Ruth / book 8 / contract `V1` |
| Ruth capability/read model | `src/application/l2l3/ruthL2L3ReadModel.ts` / `createRuthL2L3PilotCapability` | Loads approved Ruth L2/L3 evidence, exact 16-Step catalog, exact L2 IDs, and approved-empty L3 behavior |
| Ruth browser assets | `assets/l2-l3-pilot/ruth-1-4/` | Four L2 artifacts, L2 manifest, L3 package, and L3 manifest are browser-safe and hash-pinned |
| Ruth browser runtime | `src/platform/browser/createBrowserRuthL2L3Pilot.ts` | Verifies bundled asset strings and projection-guide SHA-256, creates the package registry, and fails closed |
| Cross-Work adapter | `src/application/l2l3/crossWorkAnalysisAdapter.ts` / `selectAnalysisSource`, `createStepAnalysisAdapter`, `createAnalysisProjectionPolicy` | CUVS is native; KJV is projection-only; unknown targets and unprojectable ranges fail closed |
| Production composition | `src/main.tsx` | Registers `ruthL2L3PilotRuntime.registry` only |
| Generic package tests | `tests/application/l2l3/approvedAnalysisPackage.test.ts` | Tests catalog identity, duplicate addresses, conflicting record IDs, approved-empty L3, and registry collisions |
| Ruth read-model tests | `tests/application/l2l3/ruthL2L3ReadModel.test.ts` | Tests exact Ruth assets, record IDs, approved bindings, and fail-closed behavior |
| Cross-Work tests | `tests/application/l2l3/crossWorkAnalysisAdapter.test.ts` | Tests native CUVS, projected KJV, projection failures, and exact catalog application |
| Browser Ruth tests | `tests/platform/browser/createBrowserRuthL2L3Pilot.test.ts` | Tests one registered package, asset integrity, and KJV/native isolation |
| Readiness audit | `docs/pilots/active/l2-l3-john-1-3/BRM-JOHN-1-3-APPROVED-PACKAGE-READINESS-AUDIT-V1.md` | Finds upstream approval complete but generic package/asset/loader/registry/product readiness missing |

## 4. Verified current contract

### Identity

`ApprovedAnalysisPackageIdentity` is a frozen object with a free, non-empty
`packageId`, a free, non-empty `sourceWorkCode`, an OSIS `osisBookCode`, a
canonical `bookNumber`, and a free, non-empty `contractVersion`.

The live implementation does not:

- define a literal union for package IDs;
- enforce a package-ID naming pattern;
- include chapter coverage in `ApprovedAnalysisPackageIdentity`;
- include package revision in package ID;
- define a package manifest parser or generic package manifest schema.

Chapters belong to the immutable Step catalog entries and are not a second
Core book/chapter coordinate truth. The catalog validates them against the
canonical 66-Book catalog.

### Package applicability and collisions

The registry key is exactly `sourceWorkCode + osisBookCode`.

- one package may apply to CUVS/Ruth;
- a second CUVS/Ruth package is rejected;
- a package ID used twice is rejected;
- a package ID with conflicting Work, OSIS Book, or contract version is
  rejected;
- exact repeated package identity is rejected rather than merged.

No live rule currently rejects an overlapping John chapter range at a finer
range level, but the only production registration rule exposed by the registry
is one package per native Work/OSIS Book. A future John package therefore
requires reconciliation with the absence of a multi-package CUVS/John
coexistence rule.

### Contract version

The exact generic package contract version field is `contractVersion`.
It is distinct from:

- L2 `brm.l2.observation.v0.2.1`;
- L3 `brm.l3.relational.v0.6.2`;
- generated browser asset bytes;
- product/runtime version.

Ruth supplies `contractVersion: "V1"` in `ApprovedAnalysisPackageIdentity`.
There is no repository-wide literal whitelist and no generic manifest field
for a distinct generic package contract version. `ApprovedAnalysisPackageAsset`
is an asset descriptor, not a generic package manifest.

## 5. packageId finding

**Classification: VERIFIED_AS_WRITTEN**

The proposed `packageId`,
`brm.analysis.cuvs.john.1-3`, is a non-empty free string accepted by the current
identity validator. It does not collide with Ruth:

- Ruth exact package ID:
  `BRM-L2-L3-RUTH-1-4-PILOT-01`;
- proposed John package ID:
  `brm.analysis.cuvs.john.1-3`;
- no equal or conflicting John/Ruth package ID exists.

The live convention favors the exact Ruth-style pilot identifier
`BRM-L2-L3-RUTH-1-4-PILOT-01`, while the proposed lower-dot value has no
format conflict because the implementation accepts free strings. Work, Book,
and chapter range are semantically meaningful in the proposed string, but the
current identity contract owns Work/OSIS/Book number separately and the Step
catalog owns chapter/range coverage. The proposed ID would therefore encode
scope redundantly with the catalog.

**Proposed value:** `brm.analysis.cuvs.john.1-3`

**Repository-compatible value:** `brm.analysis.cuvs.john.1-3`

**Repository normalization required:** none for type/syntax.

**Owner approval still required:** yes. The repository verifies the value as
syntactically compatible, but the owner has not explicitly approved it.

## 6. contractVersion finding

**Classification: VERIFIED_WITH_REPOSITORY_NORMALIZATION**

The proposed `approved-analysis-package/1` is not used anywhere in the live
repository. Ruth and the generic package tests use `V1`.

- proposed value: `approved-analysis-package/1`;
- repository-compatible value: `V1`;
- exact rule: `ApprovedAnalysisPackageIdentity.contractVersion` is a free
  non-empty string, and Ruth's concrete repository identity supplies `V1`;
- semantic/format classification: repository normalization is semantic because
  the proposal names a generic contract family, while the live implementation
  has no distinct generic contract manifest and currently uses `V1`;
- owner confirmation still required: yes.

The two upstream contract versions must remain distinct:

- L2: `brm.l2.observation.v0.2.1`;
- L3: `brm.l3.relational.v0.6.2`;
- generic package: unresolved by owner approval; repository reference value
  is `V1`.

## 7. Canonical package scope

- native Work: CUVS;
- canonical OSIS Book: John;
- canonical book number: 43;
- chapters: 1, 2, and 3 inclusive;
- approved L2 Steps: 16;
- Chapter 1 Steps: 7;
- Chapter 2 Steps: 4;
- Chapter 3 Steps: 5;
- unique L2 Record IDs: 16;
- relational traits: 14;
- interpretive hotspots: 1;
- unique approved L2 IDs referenced by L3 traits/hotspots: 10;
- approved-empty L2 IDs: 6.

The package identity supplies Work/OSIS/book number. Chapter and range coverage
is derived by exact catalog entries from the approved L2 artifacts. The
package must not derive a second canonical book/chapter truth from storage IDs,
array positions, localized names, or legacy offsets.

### Approved-empty IDs

The following 6 approved L2 IDs have no L3 relationship or hotspot reference
and must remain a successful approved-empty result:

1. `sha256:2bca25a8fe2445010700a5e7d5f5503869f3a014ebf32c432d283f009f847739`
2. `sha256:665453b79946e9500b6c6d4b91f1a3ac917334e87ca0cffc0dc261e7a4656ff8`
3. `sha256:00468aff553b6c272863fdbcdf189945b4971180953dcb5a2578772ccde83ed9`
4. `sha256:100491b92124cb2b8e9615af576d34b48cf37bf214674a874a6a58cc7feda9f4`
5. `sha256:c9eaf436ff582e1bc8300c0fdbc2a96ef2ed5d30fb640219970ee4d8f0860845`
6. `sha256:2985cf85356e9b7cb577939e62a1f1204f5d1e6cd90f8fe910d6cecc5b3915a5`

## 8. Authoritative source artifacts

The authoritative upstream artifacts are:

| Artifact | Path | Raw SHA-256 |
|---|---|---|
| John 1 L2 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-1.l2.json` | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| John 2 L2 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-2.l2.json` | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| John 3 L2 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-3.l2.json` | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| L2 approval manifest | `docs/pilots/active/l2-l3-john-1-3/l2-approval-manifest.json` | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| John 1-3 L3 package | `docs/pilots/active/l2-l3-john-1-3/l3-output/john-1-3.l3.json` | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| L3 approval manifest | `docs/pilots/active/l2-l3-john-1-3/l3-approval-manifest.json` | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| L2 governing contract | `docs/contracts/BRM_L2_Observation_Contract_v0.2.1_Complete.md` | `f600d3b375709908ba8306ec744f4e06234cc95494f6ea0147c7968d4a993b48` |
| L3 governing contract | `docs/contracts/BRM_L3_v0.6.2_Complete.md` | `62d828045d459f02e18c4f15e8bf29d90f0b1c661538b2611fe65cb162ef4e4b` |
| Authorized source TXT | `local-input/fingerprint-provisioning/fp-provisioning-06/artifacts/FP-PROVISIONING-06-GROK-GENERATION-MAT001-REV022-V05R.txt` | `07d7dbf819dc59581147600d62bf248b6a1cfdb89b1d4ae2f61502ee9ee2ad81` |

The L2 approval manifest approves the L2 artifacts for later L3 input only.
The L3 approval manifest approves the reviewed L3 package only. The AEI
bundle and AEI approval manifests are downstream evidence and do not add
generic package or registration authority. L2/L3 extraction prompts, review
reports, templates, and pilot drafts are not package authority unless bound
by an approval manifest.

## 9. Manifest/hash boundary

The current repository has no dedicated generic approved-analysis package
manifest type or parser. The live runtime surfaces:

### A. Required by the current contract

- `packageId`;
- `sourceWorkCode`;
- `osisBookCode`;
- `bookNumber`;
- `contractVersion`;
- exact Step catalog entries:
  `sourceWorkCode`, `osisBookCode`, `chapter`, `stepOrder`, `startVerse`,
  `endVerse`, and `l2RecordId`;
- L2 and L3 repository implementations for exact record lookup;
- asset hash verification for browser-loaded Ruth assets.

### B. Supported but optional or external

- `ApprovedAnalysisPackageAsset.role`;
- `ApprovedAnalysisPackageAsset.raw`;
- `ApprovedAnalysisPackageAsset.expectedSha256`;
- upstream L2/L3 approval manifests;
- the cross-Work projection guide.

### C. Proposed for a future schema

The external proposal suggests source artifact hashes, upstream approval
manifest hashes, ordered Record-ID inventory, L3 relationship inventory,
approved-empty inventory, generated browser asset hashes, generator identity,
approval state, authorization state, and provenance. These are not fields of
the current generic package contract and must not be added by this Slice A.

### D. Duplicate authorities that must not be added

- localized names or physical storage IDs;
- a second canonical Book/chapter model;
- recalculated or reserialized source hashes for exact raw bytes;
- a native KJV Record-ID or Step identity;
- upstream approval text repeated without the exact manifest hash;
- an approval state derived solely from successful parsing.

Browser publication requires a separately defined manifest candidate and
owner-reviewed schema decision. It must not silently promote the existing
John approval manifests into generic package manifests.

## 10. CUVS/KJV boundary

The reviewed guide is
`assets/fingerprint-projection/cuvs-to-kjv/CUVS-TO-KJV-FINGERPRINT-PROJECTION-GUIDE-V1.json`,
with raw SHA-256
`00ab2ca97b6342e34009107b5c77c4b6acf5391a9bee1e10c1d0120aa6e535db`.

- John 1-3 has no explicit guide mapping;
- John 1-3 would use same-canonical-chapter/same-verse projection if a package
  were separately registered and the reviewed guide remained valid;
- KJV remains a display-only projection source;
- CUVS remains the source identity;
- John 1-3 projection is not implemented or authorized by Slice A;
- cross-Chapter projection remains prohibited;
- unmatched ranges remain uncolored or unprojectable according to the live
  adapter;
- no native KJV John L2/L3 package identity is established.

The guide contains no John 1-3 explicit mapping entries and John 1-3 does not
require a reviewed explicit Verse mapping. That fact may support a future
display projection but does not create native KJV evidence approval.

## 11. Authorization matrix

| Row | Status | Exact result |
|---|---|---|
| Decision-document finalization | AUTHORIZED_NOW | This file may record repository-verified facts and unresolved owner choices |
| Package manifest candidate | REQUIRES_SEPARATE_OWNER_APPROVAL | No generic manifest is created in Slice A; final contract identity and schema authority remain unresolved |
| Deterministic browser-safe asset generation | AUTHORIZED_IN_LATER_REVIEWED_SLICE | Allowed only after owner confirms final identity/version and a later bounded slice |
| Package validator work | AUTHORIZED_IN_LATER_REVIEWED_SLICE | Identity/hash/address/binding validators may follow only after manifest schema authority is resolved |
| Loader/read-model implementation | AUTHORIZED_IN_LATER_REVIEWED_SLICE | Proposal support exists, but this task does not authorize implementation |
| Focused tests | AUTHORIZED_IN_LATER_REVIEWED_SLICE | Tests may accompany Slice B/C only after the relevant implementation is authorized |
| Development/test registry wiring | REQUIRES_SEPARATE_OWNER_APPROVAL | No development wiring is created by this task |
| Production registry wiring | REQUIRES_SEPARATE_OWNER_APPROVAL | Explicitly prohibited now |
| User-facing product exposure | REQUIRES_SEPARATE_OWNER_APPROVAL | No exposure is authorized now |
| CUVS-to-KJV projection usage | AUTHORIZED_IN_LATER_REVIEWED_SLICE | Only display projection if separately implemented and owner-authorized; no Slice A change |
| Native KJV evidence/package creation | PROHIBITED | No KJV extraction, package identity, assets, or registration |
| Upstream approved-evidence mutation | PROHIBITED | John L2/L3 artifacts and approval manifests remain unchanged |
| Unrelated refactoring | PROHIBITED | No loader, registry, asset, source, or test refactoring |

## 12. Explicit non-authorizations

This Slice A does not authorize:

- browser asset publication;
- a generic John package manifest;
- loader or read-model implementation;
- registry or production wiring;
- package defaults or user-facing exposure;
- native KJV evidence or KJV package identity;
- mutation or regeneration of approved John L2/L3 evidence;
- mutation of upstream approval manifests or governing contracts;
- source-chain, AEI, Direction, six-chain, or four-mirror work;
- remote package download, installation, or update;
- changes to Scripture, History, Research, Fingerprint, Bible library, or AEI
  behavior.

## 13. Required implementation slices

### Slice B: Manifest and deterministic asset preparation

Requires separate owner approval after final identity and generic manifest
schema decisions. It would create browser-safe assets and prove deterministic
regeneration without registering or loading them.

### Slice C: Loader/read-model integration

Requires separate reviewed Slice B completion and owner approval. It would
implement or extend the generic loader/read model and tests without production
registration.

### Slice D: Product-registration decision

Requires a separate owner decision after final manifest, asset, loader, tests,
KJV boundary, and changed-file evidence pass independent review.

## 14. Acceptance gates for Slice B

Before a future Slice B implementation may proceed:

1. the owner approves the exact package ID;
2. the owner approves the exact generic `contractVersion`, or approves a
   repository-defined manifest change;
3. the generic manifest schema is explicitly accepted;
4. all L2/L3 and approval-manifest hashes are byte-bound;
5. the 16 Record IDs and 6 approved-empty IDs are preserved exactly;
6. the 14 L3 relationships and 1 hotspot bind exactly to the approved L2 IDs;
7. generated assets are deterministic and fail closed on mismatch;
8. no approved L2/L3/source artifact is rewritten;
9. no production or development registry file is changed;
10. CUVS/KJV behavior remains source/projection only.

## 15. Owner decision

The repository-compatible proposed decisions are:

- package ID: `brm.analysis.cuvs.john.1-3`;
- generic contract version: normalize the proposed
  `approved-analysis-package/1` to repository-used `V1`, subject to explicit
  owner approval;
- native scope: CUVS / John / Chapters 1-3;
- no production registration;
- no native KJV package;
- no approved-source mutation.

The owner must choose whether to approve these exact values or return a
literal correction. This document does not record that approval.

## 16. Next decision

**NEXT_DECISION: OWNER_CONFIRM_PACKAGE_ID_AND_GENERIC_CONTRACT_VERSION**

The next owner decision must explicitly confirm:

1. `brm.analysis.cuvs.john.1-3` or a replacement package ID;
2. `V1` or a replacement generic `contractVersion`;
3. whether a generic package manifest schema is now authorized.

Until those choices are recorded, Slice B, Slice C, development registry
wiring, and production registration remain unauthorized.

## 17. Verification commands and results

- `git rev-parse HEAD` returned `af67246c92db18672322a3cfe1758403e502eab1`.
- `git status --short --untracked-files=all` returned no entries.
- `git diff --name-status` returned no entries.
- `git diff --cached --name-status` returned no entries.
- Recent relevant commits were inspected for the John audit, generic runtime,
  Ruth package, and cross-Work adapter.
- Raw SHA-256 verification recomputed the John L2/L3 artifacts, manifests,
  governing contracts, projection guide, and authorized John source TXT.
- Static count verification recomputed 16 L2 Steps, 16 unique L2 IDs,
  14 relational traits, 1 interpretive hotspot, 10 unique L2 IDs referenced by
  L3, and 6 approved-empty L2 IDs.
- The exact John 1-3 range matrix was checked for 7/4/5 Steps per chapter.
- The CUVS-to-KJV guide was checked for explicit John 1-3 mappings: none.
- Repository path and symbol verification confirmed the documented types,
  runtime composition, Ruth assets, Ruth identity, registry, tests, and
  readiness audit.
- Focused tests were not run because this Slice A changes documentation only;
  static/hash/count/contract verification was used.

## Required machine-readable decision block

DECISION_STATUS: OWNER_DECISION_REQUIRED
PACKAGE_ID_PROPOSED: brm.analysis.cuvs.john.1-3
PACKAGE_ID_REPOSITORY_COMPATIBLE: brm.analysis.cuvs.john.1-3
PACKAGE_ID_OWNER_APPROVED: NOT_YET_APPROVED
GENERIC_CONTRACT_VERSION_PROPOSED: approved-analysis-package/1
GENERIC_CONTRACT_VERSION_REPOSITORY_COMPATIBLE: V1
GENERIC_CONTRACT_VERSION_OWNER_APPROVED: NOT_YET_APPROVED
NATIVE_SCOPE: CUVS / John / Chapters 1-3
AUTHORIZE_SLICE_B_MANIFEST_AND_ASSET_PREPARATION: NO
AUTHORIZE_SLICE_C_LOADER_READ_MODEL: NO
AUTHORIZE_DEVELOPMENT_TEST_REGISTRY_WIRING: NO
AUTHORIZE_PRODUCTION_REGISTRATION: NO
AUTHORIZE_NATIVE_KJV_PACKAGE: NO
AUTHORIZE_APPROVED_SOURCE_MUTATION: NO
NEXT_DECISION: OWNER_CONFIRM_PACKAGE_ID_AND_GENERIC_CONTRACT_VERSION
