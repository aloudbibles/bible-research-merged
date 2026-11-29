# BRM John 1-3 Production Registration Readiness Audit V1

## 1. Status

**AUDIT_STATUS: COMPLETE**

**READINESS_STATUS: PRODUCTION_REGISTRATION_READY**

**AUTHORIZE_PRODUCTION_REGISTRATION: NO**

**NEXT_DECISION: OWNER_DECIDE_JOHN_1_3_PRODUCTION_REGISTRATION**

**RESULT: READY_FOR_OWNER_DECISION; AUDIT_READY DOES NOT AUTHORIZE PRODUCTION REGISTRATION**

This audit measures the existing Slice C implementation as a registration
candidate. It adds no production registration, exposes no package to users,
and changes no source, Slice B asset, UI, or `src/main.tsx` composition.

## 2. Starting baseline

- Repository: `C:\Projects\bible-research-merged`
- Starting HEAD: `1f948937dd378a80b807eb2af0b8391527c7e2fc`
- Pre-edit worktree: clean
- P3 paths and P3 behavior: not inspected or implemented
- Authoritative package ID:
  `brm.analysis.cuvs.john.1-3`
- Native work: CUVS
- Canonical book: John
- Chapters: 1, 2, 3
- Contract: V1

## 3. Frozen input verification

The six upstream source files and six browser copies have the exact identities
recorded by Slice B evidence.

| Asset | Bytes | SHA-256 |
|---|---:|---|
| `john-1.l2.json` | 30986 | `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae` |
| `john-2.l2.json` | 20503 | `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae` |
| `john-3.l2.json` | 24325 | `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3` |
| `l2-approval-manifest.json` | 3691 | `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6` |
| `john-1-3.l3.json` | 18958 | `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d` |
| `l3-approval-manifest.json` | 4579 | `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6` |
| package manifest | 11382 | `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e` |

The browser and upstream identities matched. No approved source or approval
manifest was modified.

## 4. Production composition trace

Normal composition creates and registers Ruth only:

- `src/main.tsx` creates `createBrowserRuthL2L3PilotRuntime()`.
- `src/main.tsx` passes Ruth capability, step analysis and registry to `App`.
- `src/main.tsx` does not import or instantiate the John runtime.
- John assets are not referenced by normal production composition.
- No default or development registry composition contains John.
- The baseline build contains no John package module/registration path.

The generic registry and `createStepAnalysisAdapter` already support a
work/book-specific package registry. Ruth and John can coexist under distinct
keys (`CUVS|Ruth` and `CUVS|John`) without duplicate applicability.

## 5. Registration-model comparison

Baseline:

- Ruth registry entry remains CUVS/Ruth.
- John is absent.
- Normal startup is unchanged.

Candidate model:

- Load John and Ruth independently.
- Build combined registries containing Ruth and John in both orders.
- Direct readiness assertions verify duplicate package IDs and duplicate
  CUVS/John applicability are rejected.
- Preserve John CUVS-native and KJV package-native closure.

The bounded readiness test directly verifies isolated loading, exact lookups in
both registration orders, duplicate package ID rejection, duplicate
CUVS/John applicability rejection, and KJV-closing behavior.

## 6. Baseline and candidate bundle measurement

Baseline production build:

- `index-Dt5ghVqp.js`: 765663 bytes, SHA-256
  `A11BE7BDC2F373488DD53D242C45CA8F738447AF5EE744C13078E1BAA42E6141`
- `index-DWlgEDnl.css`: 26498 bytes
- `SqliteFingerprintRepository-Dv-HXUzh.js`: 27057 bytes
- `sql-wasm-B-9ndiyM.wasm`: 685235 bytes
- baseline build emitted 2024 modules.

The standalone candidate entry, containing John and Ruth readiness loading,
bundled to:

- `johnCandidateEntry-NZKBfZZP.js`: 404367 bytes
- gzip: 69450 bytes
- SHA-256:
  `11544461603EA57409070A17721A8DA5D703173044299329D48EE61DA63BD120`
- Vite transformed 33 modules.

This is an isolated candidate-entry measurement, not a claim of exact whole-app
delta. It is bounded by the exact candidate entry and must not be used as a
production bundle size forecast without a full candidate composition build.

The standalone candidate entry and its Vite config and output were removed
after measurement.

## 7. Startup and failure isolation

The John runtime:

- verifies exact asset hashes;
- validates package and catalog counts;
- initializes immutable package state once;
- returns `FAILED` and an empty registry on malformed or mismatched assets;
- returns no L2 or L3 result after failure;
- does not mutate Ruth state.

The probe verified malformed L2 JSON causes John failure while a Ruth runtime
remains ready.

## 8. Ruth/John coexistence

The combined registry probe passed in both forward and reverse registration
order:

- CUVS/Ruth resolves only to the Ruth package.
- CUVS/John resolves only to the John package.
- duplicate package ID throws.
- duplicate CUVS/John package applicability throws.
- repeated John reads retain 16 catalog entries and frozen catalog state.

## 9. UI readiness

Existing `App`/structure code supports registry-driven approved package markers
and `StepAnalysisAdapter` reads. The readiness audit found no requirement to
change UI for read-model readiness: registration would activate existing
package lookup and marker/card paths. No UI file was modified.

At a future authorized registration gate, independent UI review must still
verify:

- markers appear only on exact John 1-3 addresses;
- repeated marker activation remains stable;
- closing/reopening clears transient state;
- Ruth behavior remains unchanged;
- no exposure appears in normal/default composition before separate approval.

## 10. CUVS/KJV attribution

- John package source work is CUVS.
- KJV package lookup is null.
- John package identity cannot be treated as native KJV.
- KJV user display remains governed by the existing CUVS-to-KJV projection
  guide only if and when explicitly combined with a CUVS source package.
- No native KJV package or asset was added.

## 11. Security and integrity

The runtime enforces exact raw-text SHA-256 values before package construction.
The package manifest rejects:

- wrong identity or contract;
- wrong status or registration authorization;
- wrong asset or source inventory;
- duplicate canonical addresses;
- duplicate L2 IDs;
- unknown L3 references;
- invalid L3 bindings;
- incorrect chapter, Step or relationship counts.

No network, remote fetch, package download or mutation transport is used.

## 12. Performance and memory

The candidate entry is 404367 bytes and 69450 bytes gzip. The John browser
assets total 131042 bytes for the six exact browser inputs plus 11382 bytes
for the package manifest.

The runtime validates once per package instance and exposes a frozen catalog.
Repeated-read probing performed 20 CUVS/John reads and retained exactly 16
entries with no catalog growth.

No independent heap, startup timing or mobile-memory measurement was attempted
as a substitute for browser acceptance. A future registration gate should run
real Chromium and Capacitor startup measurements.

## 13. Rollback

No production rollback is required because no production file was changed.

The temporary candidate probe was removed. For a later authorized registration:

1. stop the candidate registration by removing its runtime import and
   composition injection;
2. restore `src/main.tsx` byte-identically;
3. rebuild and verify the baseline package set;
4. retain no John assets in user-facing registry composition;
5. do not mutate or replace any approved John L2/L3 asset;
6. rerun the readiness test and normal production build.

## 14. Tests and builds

Baseline:

- production build: PASS
- John/Slice B/Ruth/registry focused suite: 6 files, 82 tests, PASS

Readiness probe:

- `tests/application/l2l3/johnProductionReadiness.test.ts`: 6 tests, PASS

Required final validation:

- focused John/Ruth/registry suite;
- strict TypeScript;
- default test suite;
- production build;
- exact worktree/status/diff checks;
- no P3 files or P3 behavior included.

Final aggregate-suite stability validation:

- exact failing test: `reviewed theme chain Slice B > publishes revised
  workbook provenance as Revision 3 and proves exact NO_OP and provider
  conflicts`, in `tests/scripts/reviewedThemeChain.test.ts`.
- isolated test repeats: 5/5 PASS; measured test durations were 1.94-2.65 s.
- reviewed-theme-chain file alone: 12 passed / 2 skipped, PASS.
- reviewed-theme-chain file with John readiness: 19 passed / 2 skipped, PASS.
- reviewed-theme-chain file with SQLite-heavy reader/repository tests:
  166 passed / 2 skipped, PASS.
- complete suite before correction: 120 passed / 1 failed / 4 skipped;
  2543 passed / 1 failed / 27 skipped. The exact test reported 5516 ms and
  timed out at 5000 ms under aggregate worker load.
- complete suite post-correction run 1: 121 passed / 4 skipped;
  2544 passed / 27 skipped, PASS.
- the exact test measured 6048 ms under that aggregate run and passed with
  a new narrow 10-second bound.
- complete suite post-correction run 2: 121 passed / 4 skipped;
  2544 passed / 27 skipped, PASS.
- the exact test measured 5843 ms under that aggregate run and passed.
- readiness-only probe: 1 file, 7 tests, PASS.
- John Slice B check: PASS.
- strict TypeScript: PASS.
- production build: PASS.

Root-cause classification: `WORKER_CONCURRENCY_CONTENTION`. The test uses
deterministic, unique temporary paths and awaited SQLite/database and
temporary-directory cleanup; no test resource leak, shared temporary path,
SQLite lifecycle defect, or test-order dependency was reproduced. The exact
workload was stable in isolation and when combined with the John and
SQLite-heavy tests, while aggregate suite duration increased it above 5000 ms
twice under full-worker load.

Correction: the one evidence-heavy Revision 3 test now has a 10-second
test-local bound. The default suite timeout is unchanged. The bound is
evidence-based because the measured aggregate runtime is 5516-6048 ms; no
assertions or frozen workbook/SQLite integrity checks were weakened.

The aggregate timeout condition is resolved by the repeated passing suite
runs. This audit readiness change does not authorize registration.

## 15. Changed-file set

Expected substantive changes:

- `docs/architecture/BRM-JOHN-1-3-PRODUCTION-REGISTRATION-READINESS-V1.md`
- `tests/scripts/reviewedThemeChain.test.ts`
- `tests/application/l2l3/johnProductionReadiness.test.ts`

No production registration or UI implementation is authorized or included.

## 16. Final decision

**READINESS_AUDIT: PRODUCTION_REGISTRATION_READY**

**PRODUCTION_REGISTRATION_DECISION: OWNER_DECISION_REQUIRED**

The bounded audit is ready for the owner's registration decision. Repeated
aggregate-suite stability and all required John, TypeScript, build and Slice B
gates pass. This result does not constitute production registration
authorization and does not authorize source mutation, UI changes, native KJV
package creation or P3 work.
