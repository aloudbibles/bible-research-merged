# BRM John 1-3 Production Registration Closeout V1

## 1. Status

Production registration closeout is accepted. The required substantive
gates passed and the closeout changes only evidence documentation.

## 2. Owner authorization

The closeout is authorized for verification and formal documentation only.
It does not extend John, add assets or packages, change package identity,
change UI behavior, or mutate Bible, History, Research or Fingerprint data.

## 3. Registration commit

`0627670e055594c78e4de29697940e6fbbb975d7`
`feat: register John 1-3 approved analysis in production`

## 4. Exactly-once follow-up commit

`62c8fa0d4f40b44a67cd2693a19ef37f490a2c08`
`fix: publish approved package sets once`

## 5. Baseline

- current HEAD: `62c8fa0d4f40b44a67cd2693a19ef37f490a2c08`
- initial worktree: clean
- recent history contained both required commits
- no intervening work existed beyond the exactly-once follow-up HEAD

## 6. Combined changed-file review

The registration commit changed production composition, lifecycle,
package/runtime adapters, UI state, the generic Step card and focused tests.
The follow-up changed the registry/runtime publication authority, App
package publication reaction, and focused tests. The combined set contains
no prohibited Bible/Fingerprint asset, no source or approval-manifest binary,
and no data migration. The only main composition entry is
`src/main.tsx` and its change instantiates the Ruth plus John production
loaders.

## 7. Frozen identities

Both pre/post frozen checks passed `JOHN_SLICE_B_CHECK_PASS`.

- packageId: `brm.analysis.cuvs.john.1-3`
- contractVersion: `V1`
- native Work: CUVS
- Book: John
- chapters: 1-3
- 16 total Steps
- chapter counts: 7 / 4 / 5
- relational traits: 14
- interpretive hotspots: 1
- referenced IDs: 10
- approved-empty IDs: 6
- unknown references: 0
- invalid bindings: 0

Frozen hashes remain:

| Asset | SHA-256 |
|---|---|
| `john-1.l2.json` | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| `john-2.l2.json` | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| `john-3.l2.json` | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| `l2-approval-manifest.json` | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| `john-1-3.l3.json` | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| `l3-approval-manifest.json` | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| `approved-analysis-package.manifest.json` | `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e` |

## 8. Final production composition

Normal startup in `src/main.tsx` creates
`createProductionApprovedAnalysisRuntime()`, starts its independent loaders,
and passes the stable combined registry to `App`. The composition owner
instantiates the Ruth and John loaders. The registry remains stable, Ruth and
John load independently, and both native CUVS packages use the generic Step
analysis and package contracts.

## 9. Package publication authority

The authority chain is:

successful loader union
→ `registry.replacePackages(nextSet)`
→ `subscribePackages` notification
→ App package-publication rerender

The production runtime has no second package-listener relay. Replacement
with an identity-identical set is suppressed.

## 10. Exactly-once transition proof

Focused tests prove:

- one `[Ruth]` transition after Ruth publication;
- one `[Ruth, John]` transition after later John publication;
- deterministic package identity order;
- identity-identical replacement produces no extra transition;
- failed loading does not republish an unchanged set;
- App reacts to package publication while aggregate status remains READY.

The exact test names are `publishes Ruth then John exactly once and in
deterministic identity order` in John production readiness tests,
`publishes one transition for an identical package set replacement` in
approved package tests, and `reacts to an App package publication while
runtime status remains READY` in App tests.

## 11. Failure-isolation matrix

| Case | Registry/result |
|---|---|
| Ruth READY / John READY | Both packages |
| Ruth READY / John FAILED | Ruth only |
| Ruth FAILED / John READY | John only |
| Ruth FAILED / John FAILED | Neither package |
| Ruth LOADING | Ruth loading only |
| John LOADING | John loading only |
| Unknown Work/Book | Not applicable; no unrelated failure |
| One success / one failure | Successful package retained |

Scripture repository startup and reads remain independent of approved
analysis package lifecycle; isolation is package-scope and not inferred
only from aggregate status.

## 12. CUVS John relationship-ready result

Browser acceptance opened CUVS John 1 Step 2 and observed
`READY_WITH_RELATIONSHIPS` with relationship content for source stance,
relationship separation and relationship connection.

## 13. CUVS John approved-empty result

Browser acceptance opened CUVS John 1 Step 3 and observed the exact text:

`No approved Theme Chain relationships for this Step.`

## 14. Unsupported chapter result

CUVS John chapter 4 resolves unsupported without stale John 1-3 data.
Browser acceptance showed no approved relationship card and the exact
unsupported `No approved Theme Chain Step matches this location.` result.

## 15. KJV boundary

No native KJV John L2/L3 package is registered. CUVS John applicability is
native CUVS only; KJV John 1 retains native KJV Fingerprint attribution.
The CUVS-to-KJV projection state remains not available for John and does
not claim a native KJV John package.

## 16. Ruth non-regression

Ruth remains registered and usable. Browser acceptance navigated CUVS Ruth
1 and retained native Ruth Fingerprint and Ruth Step analysis.

## 17. UI interaction and accessibility

The Step card opens for an exact Step, Close restores the Step/marker
interaction state, Escape handling remains available, and switching the
CUVS John chapter or Work leaves no stale approved card. Presentation-only
interaction did not create History or Research writes.

## 18. Browser closeout acceptance

- URL: `http://localhost:5173/`
- viewport: `1310 x 1250`
- runtime: integrated VS Code browser / Electron
- user agent:
  `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36
  (KHTML, like Gecko) Code/1.148.0 Chrome/150.0.7871.250 Electron/43.8.10
  Safari/537.36`
- exact sequence:
  1. open CUVS John 1 / KJV John 1
  2. open CUVS Step 2 and relationships
  3. close Step 2
  4. open CUVS Step 3 and verify approved-empty text
  5. close Step 3
  6. navigate CUVS John to chapter 4 and open Step 1
  7. verify unsupported/no stale card
  8. navigate CUVS Ruth 1 and verify Ruth analysis
- console: the reload check observed only the development Bible-library lock
  404 and no registration/approved-analysis application error
- failed resource: development bridge
  `http://localhost:5173/__brm_dev_bible/.brm-bible-library.lock`
- no registration-caused console error was observed
- no History or Research write occurred

## 19. Tests and commands

Pre/post Slice B:

- both returned `JOHN_SLICE_B_CHECK_PASS`

Focused suites:

- 13 files
- 222 tests passed
- 0 failed

Full suite:

- 122 files passed
- 4 files skipped
- 2575 tests passed
- 27 tests skipped

## 20. Type-check and build

- `npx tsc -p tsconfig.json --noEmit`: PASS
- `npm run build`: PASS
- build warning: existing application chunk over 500 kB

## 21. Bundle reconciliation

Fresh closeout build:

- main JS: `dist/assets/index-CRDJ2Jmr.js`
- bytes: `911016`
- gzip bytes: `215184`
- SHA-256: `e8c815d3cd152a41e83ed0ef11264bf790b89f81d50802551a369eaf5f71537c`

Registration evidence measurement:

- `dist/assets/index-CwWilnzT.js`
- bytes: `910648`
- gzip: `215075`
- SHA-256: `92418b81a2ad677d8f3535cf6841fa61984431e195add25949b5e26e4a3d0715`

Readiness baseline: `765663` bytes. The current closeout build is `368`
bytes larger than the registration build and `145353` bytes larger than the
readiness baseline. The difference is consistent with the exactly-once
follow-up and normal deterministic chunk naming/content; no unexplained
material bundle change is identified.

## 22. Security and integrity

Loaders retain exact raw asset SHA-256 verification, manifest validation,
source identity, exact applicability, catalog validation and invalid binding
rejection. No network, remote loading or package mutation transport was
introduced. Optional package failure does not alter Bible Repository state.

## 23. Rollback

Exact rollback target:

- remove the John loader argument/composition entry from
  `createProductionApprovedAnalysisRuntime()`;
- remove the John loader factory import and instantiation from normal
  `src/main.tsx` composition;
- retain Ruth's direct loader and combined registry/runtime improvements;
- retain all John assets and implementation files;
- rebuild and rerun Ruth/John production readiness and package publication
  suites.

No History, Research, Scripture, Fingerprint or Bible library migration is
required. The Ruth-only composition remains constructible through existing
tests and production runtime injection.

## 24. Remaining limitations

- no native KJV John L2/L3 package;
- John 4-21 remains unsupported;
- no remote package loading or mutation;
- no production mutation/download path;
- no independent acceptance of a future John slice.

## 25. Final changed-file list

Closeout is documentation-only:

- `docs/architecture/BRM-JOHN-1-3-PRODUCTION-REGISTRATION-V1.md`
- `docs/architecture/BRM-JOHN-1-3-PRODUCTION-REGISTRATION-CLOSEOUT-V1.md`

No functional production or test file was changed during closeout.

## 26. Findings

- no frozen identity mismatch;
- no prohibited asset change;
- no exactly-once publication defect;
- no independent failure-isolation defect;
- no browser KJV boundary defect;
- no deterministic full-suite or build failure;
- no closeout functional code defect.

## 27. Final decision

The John 1-3 production registration closeout is accepted.

CLOSEOUT_STATUS:
ACCEPTED

REGISTRATION_COMMIT:
0627670e055594c78e4de29697940e6fbbb975d7

EXACTLY_ONCE_FOLLOW_UP_COMMIT:
62c8fa0d4f40b44a67cd2693a19ef37f490a2c08

PACKAGE_ID:
brm.analysis.cuvs.john.1-3

CONTRACT_VERSION:
V1

NATIVE_SCOPE:
CUVS / John / Chapters 1-3

RUTH_REGISTERED:
YES

JOHN_REGISTERED:
YES

PACKAGE_PUBLICATION:
EXACTLY_ONCE_VERIFIED

INDEPENDENT_FAILURE_ISOLATION:
VERIFIED

CUVS_JOHN_RELATIONSHIP_READY:
VERIFIED

CUVS_JOHN_APPROVED_EMPTY:
VERIFIED

KJV_NATIVE_JOHN_PACKAGE:
NO

RUTH_NON_REGRESSION:
VERIFIED

SCRIPTURE_CONTINUITY:
VERIFIED

SLICE_B_INPUTS_UNCHANGED:
YES

ROLLBACK:
BOUNDED_AND_DOCUMENTED

FINAL_WORKTREE:
CLEAN

NEXT_DECISION:
OWNER_SELECT_POST_REGISTRATION_SLICE

## 28. Next authorized decision

The owner may select a subsequent, separately authorized post-registration
slice. This closeout grants no implementation authority for John 4-21,
native KJV John L2/L3, projection rules or any unrelated P3 work.
