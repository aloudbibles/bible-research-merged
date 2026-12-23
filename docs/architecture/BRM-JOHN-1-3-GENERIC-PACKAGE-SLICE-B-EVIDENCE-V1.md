# BRM John 1-3 Generic Package Slice B Evidence V1

## 1. Status

**SLICE_B_STATUS: PREPARED_FOR_OWNER_REVIEW**

**NEXT_DECISION: REVIEW_JOHN_1_3_SLICE_B_MANIFEST_AND_ASSET_EVIDENCE**

This Slice prepares a manifest candidate and exact-byte browser assets only.
It does not register or expose a package.

## 2. Governing owner decision

- Owner decision:
  `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-OWNER-DECISION-V1.md`
- Package ID: `brm.analysis.cuvs.john.1-3`
- Contract version: `V1`
- Native scope: CUVS / John / Chapters 1-3
- Slice B: authorized
- Slice C: not authorized
- Development/test registry wiring: not authorized
- Production registration: not authorized
- User-facing exposure: not authorized
- Native KJV package: not authorized
- Approved-source mutation: not authorized

## 3. Baseline

- Starting Slice B HEAD: `b412209d5014bb638993ed994939018d901a0ab3`
- Documentation correction commit:
  `d7dcff3affba5b01645a21d29facf941e454f9c5`
- The correction commit is historical evidence that
  `EXPECTED_INVENTORY_MISMATCH` was corrected before Slice B resumed.

## 4. Authorized scope

Slice B includes only:

- one manifest-candidate JSON;
- exact-byte browser copies of six approved JSON artifacts;
- one bounded Node/Vite generation and check tool;
- one focused Vitest test file;
- package command registration;
- this evidence document.

## 5. Explicit non-authorizations

- No loader or read-model implementation
- No application registry implementation
- No `src/main.tsx` change
- No production registration
- No user-facing package exposure
- No native KJV package or assets
- No approved-source mutation

## 6. Final package identity

- Package ID: `brm.analysis.cuvs.john.1-3`
- Contract version: `V1`
- Native Work: CUVS
- Canonical OSIS Book: John
- Canonical book number: 43
- Included chapters: 1, 2, 3
- Manifest status: `SLICE_B_PREPARED`
- Manifest candidate status: `CANDIDATE_NOT_REGISTERED`

## 7. Authoritative input inventory

| Role | Repository-relative path | Bytes | Raw SHA-256 |
|---|---|---:|---|
| John 1 L2 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-1.l2.json` | 30986 | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| John 2 L2 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-2.l2.json` | 20503 | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| John 3 L2 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-3.l2.json` | 24325 | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| L2 approval | `docs/pilots/active/l2-l3-john-1-3/l2-approval-manifest.json` | 3691 | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| John 1-3 L3 | `docs/pilots/active/l2-l3-john-1-3/l3-output/john-1-3.l3.json` | 18958 | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| L3 approval | `docs/pilots/active/l2-l3-john-1-3/l3-approval-manifest.json` | 4579 | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |

The frozen source identities matched. The approved source artifacts were not
modified.

## 8. Generated browser asset inventory

| Browser asset | Source | Mode | Bytes | Raw SHA-256 |
|---|---|---|---:|---|
| `assets/l2-l3-pilot/john-1-3/john-1.l2.json` | John 1 L2 | exact byte copy | 30986 | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| `assets/l2-l3-pilot/john-1-3/john-2.l2.json` | John 2 L2 | exact byte copy | 20503 | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| `assets/l2-l3-pilot/john-1-3/john-3.l2.json` | John 3 L2 | exact byte copy | 24325 | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| `assets/l2-l3-pilot/john-1-3/l2-approval-manifest.json` | L2 approval | exact byte copy | 3691 | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| `assets/l2-l3-pilot/john-1-3/john-1-3.l3.json` | John 1-3 L3 | exact byte copy | 18958 | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| `assets/l2-l3-pilot/john-1-3/l3-approval-manifest.json` | L3 approval | exact byte copy | 4579 | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| `assets/l2-l3-pilot/john-1-3/approved-analysis-package.manifest.json` | deterministic generator | canonical JSON | 11382 | `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e` |

## 9. Manifest candidate schema summary

Manifest schema:

- Identifier: `BRM_L2_L3_JOHN_SLICE_B_MANIFEST`
- Version: `1`
- Status: `SLICE_B_PREPARED`
- Scope: John-specific candidate only
- It is not a generic runtime manifest parser or live package manifest.

The manifest records package identity, six source authorities, six browser assets,
ordered L2 catalog evidence, L3 binding evidence, deterministic generator
identity, authorization state, and CUVS/KJV boundaries.

## 10. L2 catalog verification

- Chapter Step counts: 7 / 4 / 5
- Total Steps: 16
- Unique L2 Record IDs: 16
- Duplicate Record IDs: 0
- Duplicate canonical addresses: 0
- Unresolved transform issues: 0

The ordered inventory includes the complete John 3 Step 3 Record ID:

`sha256:2985cf85356e9b7cb577939e62a1f1204f5d1e6cd90f8fe910d6cecc5b3915a5`

## 11. L3 binding verification

- Relational traits: 14
- Interpretive hotspots: 1
- Unique L2 IDs referenced by L3: 10
- Approved-empty L2 IDs: 6
- Unknown L2 IDs referenced by L3: 0
- Invalid L3 bindings: 0

Approved-empty inventory:

1. `sha256:2bca25a8fe2445010700a5e7d5f5503869f3a014ebf32c432d283f009f847739`
2. `sha256:665453b79946e9500b6c6d4b91f1a3ac917334e87ca0cffc0dc261e7a4656ff8`
3. `sha256:00468aff553b6c272863fdbcdf189945b4971180953dcb5a2578772ccde83ed9`
4. `sha256:100491b92124cb2b8e9615af576d34b48cf37bf214674a874a6a58cc7feda9f4`
5. `sha256:c9eaf436ff582e1bc8300c0fdbc2a96ef2ed5d30fb640219970ee4d8f0860845`
6. `sha256:2985cf85356e9b7cb577939e62a1f1204f5d1e6cd90f8fe910d6cecc5b3915a5`

## 12. Determinism proof

The focused test creates clean temporary source and asset directories, generates
twice after deleting the first published directory, compares complete file lists
and raw output SHA-256 values, and then runs check-only validation.

Commands:

- `npm run l2l3:john-slice-b`
- `npm run l2l3:john-slice-b:check`
- `npx vitest run tests/scripts/johnSliceB.test.ts`

The focused test passed two-generation byte comparison and canonical manifest
comparison. Direct and npm check-only runs returned
`JOHN_SLICE_B_CHECK_PASS`.

## 13. Tests and commands

Focused and regression command:

`npx vitest run tests/scripts/johnSliceB.test.ts tests/application/l2l3/approvedAnalysisPackage.test.ts tests/application/l2l3/ruthL2L3ReadModel.test.ts tests/application/l2l3/crossWorkAnalysisAdapter.test.ts tests/platform/browser/createBrowserRuthL2L3Pilot.test.ts`

Result:

- 5 test files passed
- 71 tests passed
- 0 failed

Additional validation:

- `npx tsc -p tsconfig.json --noEmit`: PASS
- `npm run build`: PASS
- Check-only: PASS
- Determinism test: PASS

## 14. Source immutability

All six authoritative source hashes were recomputed and matched their frozen
values before publication and remained unchanged after publication.

## 15. Registry and loader non-integration proof

- No loader/read-model module was implemented.
- No registry composition was changed.
- `src/main.tsx` was unchanged.
- No production or user-facing package exposure was added.
- No native KJV package or asset was added.
- No approved source or approval manifest was modified.

## 16. Remaining blockers

None for Slice B preparation.

Slice C, development registry wiring, production registration, and user-facing
exposure require separate authorization.

## 17. Changed-file list

Expected Slice B substantive changes are limited to:

- `docs/architecture/BRM-JOHN-1-3-GENERIC-PACKAGE-SLICE-B-EVIDENCE-V1.md`
- `scripts/l2l3/prepareJohnSliceB.ts`
- `tests/scripts/johnSliceB.test.ts`
- `package.json`
- `assets/l2-l3-pilot/john-1-3/`
