# BRM Future Theme Chain U5.4.1 Acceptance Closeout V1

## 1. Git Baseline

- Branch: `working/unit-u5-publication-authority`
- HEAD: `600c3a141634df29c1d8775d440fae526b9eb2ed`
- Required FIX-2 lineage confirmed:
  - `fa1ec00063eb50c7ddfb899666e96e6f788949f1` is contained in HEAD
  - `b6d49c31765d416396c71c88bcb5c3082ad530dd` is contained in HEAD
  - `600c3a141634df29c1d8775d440fae526b9eb2ed` is the current HEAD
- Initial state before this closeout was clean.
- Existing work was not overwritten or reset.

## 2. AC-01 Test Correction

The Registry conflict loop in
`tests/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.test.ts`
no longer catches `expect()` assertions.

The loop now validates each candidate first:

- structurally legal identity conflicts assert
  `status === "IDENTITY_CONFLICT"`;
- structurally illegal entries assert
  `INVALID_SYNTHETIC_REGISTRY_ENTRY`.

Conflict and invalid registration are both verified to leave the Registry list
at exactly one original entry, preserve the original entry object and snapshot,
and retain a successful `findExact()` result.

The synthetic Registry implementation had one actual binary-copy defect:
`freezeValue()` converted nested TypedArray values into ordinary objects. It now
copies `Uint8Array` and other ArrayBuffer views in
`src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts`.
This changes only the synthetic Registry; no formal Registry or production
Registry logic was changed.

## 3. AC-02 TypedArray Contract

`deepFreezeValue()` copies `Uint8Array` and other ArrayBuffer views instead of
attempting to freeze or return their backing storage. Plain objects and arrays
remain deeply copied and frozen.

Observed contract:

- returned nested TypedArrays are mutable defensive copies;
- mutation does not change the original Manifest or Receipt bytes;
- mutation does not change the original SQLite bytes;
- mutation does not change synthetic Registry entries;
- mutation does not change Receipt or Registry identities;
- mutation does not change validated SHA-256 values or subsequent verification;
- no mutable reference reaches authoritative verification state;
- no strict deep immutability is claimed for returned binary values.

Classification:

`DEFENSIVE_COPY_WITH_MUTABLE_RETURN_BYTES`

The Manifest and SQLite input bytes are copied before provider use and remain
unchanged. Hash providers receive owned copies.

## 4. AC-03 Full Suite Attribution

Actual full-suite result:

- 13 failed files
- 164 passed files
- 4 skipped files
- 31 failed tests
- 3654 passed tests
- 40 skipped tests

Focused authority result:

- 27/27 passed.

Affected U5 result:

- Authority 27/27 passed
- Receipt 8/8 passed
- Product Snapshot 32/32 passed
- Reader 19/19 passed
- Combined affected U5 86/86 passed

Production build passed.

### Baseline worktree comparison

An independent detached worktree was created at the required HEAD
`600c3a141634df29c1d8775d440fae526b9eb2ed`. The representative failed subset
returned 6 failed files and 7 passed files, with 15 failed tests, 129 passed
tests and 15 skipped tests.

Baseline failures reproduced the missing reviewed-candidate and L2/L3 assets,
plus existing dependency-direction assertions.

### Failure attribution

- `BASELINE_FAILURE`
  - `tests/architecture/fingerprintImportDependencyDirection.test.ts`
  - `tests/architecture/researchDependencyDirection.test.ts`
  - `tests/platform/aloudbibles/dependencyDirection.test.ts`
  - `tests/application/themeChainPresentation/presentationV3RealCandidate.test.ts`
  - Baseline missing John 4-6 / reviewed-candidate assets in the L2/L3 and
    approval tests.

- `ENVIRONMENT_FAILURE`
  - Process-crash probe and other 5-second/10-second/20-second/30-second
    suite-load timeouts.
  - The following files passed in isolated reruns:
    - `tests/scripts/john46L3CandidateGenerator.test.ts`
    - `tests/scripts/john46L2Approval.test.ts`
    - `tests/scripts/reviewedThemeChain.test.ts`
    - `tests/scripts/reviewed-theme-chain/reviewedThemeChainNormalizationPilot.test.ts`
    - `tests/scripts/future-theme-chain/disposableLedgerCrashRecovery.test.ts`
    - `tests/scripts/future-theme-chain/publicationFeasibility.test.ts`
    - `tests/application/fingerprint/importFingerprintPreparedPackages.test.ts`
    - `tests/platform/sqlite/preparedFingerprintImport.test.ts`
    - `tests/platform/sqlite/preparedFingerprintProjectImport.test.ts`

  Isolated script/reviewed-suite rerun: 40 passed, 2 skipped.
  Isolated crash/publication/Fingerprint rerun: 90 passed.

- `CURRENT_REGRESSION`: none observed.
- `UNDETERMINED`: no substantive failure remained after isolated reruns and
  baseline worktree comparison.

## 5. A01-A12 Evidence

| ID | Conclusion | Evidence |
|---|---|---|
| A01 Publication Authority Identity | `SYNTHETIC_PASS` | Known synthetic issuer and exact synthetic identity verified; formal authority not claimed. |
| A02 Issuer Contract | `SYNTHETIC_PASS` | Only explicit synthetic issuer and synthetic-only provider contracts pass. |
| A03 Independent Trust Anchor | `NOT_PROVEN` | No independent formal trust anchor or controlled provider anchor exists. |
| A04 Receipt Identity | `SYNTHETIC_PASS` | Receipt identities bind to request and Registry under synthetic contracts. |
| A05 Registry Entry Identity | `SYNTHETIC_PASS` | Exact lookup, duplicate/conflict behavior and no-mutation side effects pass. |
| A06 Immutable Asset Binding | `SYNTHETIC_PASS` | Manifest/SQLite hashes and byte lengths remain fail-closed. |
| A07 Revision Selection | `SYNTHETIC_PASS` | Exact Revision lookup only; no latest fallback or inference. |
| A08 Publication Eligibility | `SYNTHETIC_PASS` | Revoked, superseded, recovery and unknown states fail closed. |
| A09 Ledger Boundary | `PASS_WITH_NO_MUTATION` | Ledger and Current state were not mutated. |
| A10 Recovery Boundary | `SYNTHETIC_PASS` | Recovery-required synthetic states remain blocked. |
| A11 Reader Fail-Closed Integration | `PASS` | Independent PUBLISHED receipt evidence remains rejected by production Reader boundaries. |
| A12 Historical Asset Isolation | `PASS` | No historical asset, package, corpus or approved asset bytes were changed. |

## 6. Production Boundary Verification

No production Reader, Provider, formal Registry, Ledger, Current state,
historical asset, UI, schema, or persistence integration was changed.

The only implementation change is the synthetic binary-copy implementation in
the synthetic Registry. The test correction is in the synthetic Authority test
suite.

The production build passed with Vite 8.3.5.

## 7. Changed Files

- `src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts`
- `tests/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.test.ts`
- `docs/architecture/BRM-FUTURE-THEME-CHAIN-U5.4.1-ACCEPTANCE-CLOSEOUT-V1.md`

## 8. Test Results

- Authority: 27/27 passed
- Receipt: 8/8 passed
- Product Snapshot: 32/32 passed
- Reader: 19/19 passed
- Combined affected U5: 86/86 passed
- Production build: passed
- Full suite: 3654 passed, 31 failed, 40 skipped; no isolated or baseline
  evidence shows a current regression
- Baseline worktree isolated representative subset: 129 passed, 15 failed,
  15 skipped
- Isolated script/reviewed rerun: 40 passed, 2 skipped
- Isolated crash/publication/Fingerprint rerun: 90 passed

## 9. Remaining Risks

- Formal publication authority remains unproven.
- No independent trust anchor for production SHA-256 or issuer authority exists.
- Formal Registry and formal Product publication remain outside scope.
- Some full-suite failures reproduce existing asset absence or existing
  dependency-direction debt.
- Full-suite aggregate timeouts are environment/load-sensitive; isolated reruns
  pass for the timeout files.

## 10. Final Verdict

UNIT-U5.4.1

FINAL SYNTHETIC ACCEPTANCE PASS

FORMAL PUBLICATION AUTHORITY NOT PROVEN

PRODUCTION INTEGRATION NOT AUTHORIZED

This closeout establishes synthetic contract feasibility only. It does not
authorize formal Publication, formal Registry publication, Ledger mutation,
Current mutation, Recovery mutation, product integration, or U5.4.2.
