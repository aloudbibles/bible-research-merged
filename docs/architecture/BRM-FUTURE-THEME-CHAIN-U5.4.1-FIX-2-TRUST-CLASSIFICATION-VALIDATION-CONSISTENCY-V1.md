# BRM Future Theme Chain U5.4.1 FIX-2: Trust Classification and Validation Consistency V1

## 1. Git Baseline

- Branch: `working/unit-u5-publication-authority`
- Baseline HEAD: `b6d49c31765d416396c71c88bcb5c3082ad530dd`
- Initial worktree: clean
- Initial baseline: the focused U5.4.1 suite passed 25/25.

## 2. Root Causes and Fixes

- SHA-256 trust classification accepted `CONTROLLED_SHA256_COMPUTATION`-looking
  objects as if they were controlled by an internal trust mechanism.
- Synthetic Registry validation did not reject every required state combination
  before registration.
- A negative test data array was declared but not validated.
- Deep evidence freezing attempted to freeze non-empty `Uint8Array` and other
  TypedArray values, risking freezing exceptions and evidence leakage.

The implementation now classifies only ordinary functions and exact
`INJECTED_SYNTHETIC_SHA256_PROVIDER_ONLY` objects as injected synthetic
providers. Unknown provider objects fail closed. The public provider types and
provider classification no longer expose controlled-computation trust.

Registry registration now rejects:

- `PUBLISHED + UNKNOWN` Current relationship;
- `PUBLISHED + supersededByRevisionId`;
- `SUPERSEDED + CURRENT`;
- `SUPERSEDED` without successor identity;
- `REVOKED + CURRENT`;
- `RECOVERY_REQUIRED + CURRENT`;
- Revision self-supersession;
- equal predecessor/successor identities.

Other state records remain fail-closed during verification. A custom
Registry lookup is revalidated before use. Exact identity selection remains
unchanged and does not infer insertion order or revision-number Current state.

Deep freezing copies `Uint8Array` and other ArrayBuffer views instead of
freezing binary storage. Plain objects and arrays remain deeply copied and
frozen. Hash providers receive owned byte copies.

## 3. Test Evidence

Final focused authority suite:

- 27/27 tests passed.

Affected U5 suite:

- 86/86 tests passed across Authority, Receipt, Product Snapshot and Reader.
- Production build passed with `npm run build`.

New and corrected coverage includes forged controlled-provider objects,
malformed and throwing providers, PUBLISHED/UNKNOWN registration rejection,
SUPERSEDED missing-successor rejection, supersession identity conflicts,
registration duplicate/conflict no-mutation behavior, non-empty TypedArray
copying, input isolation and repeated verification consistency.

## 4. A01-A12 Reassessment

| Group | Reassessment |
|---|---|
| A01 Publication Authority Identity | `SYNTHETIC_PASS`; formal authority remains not proven |
| A02 Issuer Contract | `SYNTHETIC_PASS`; synthetic issuer only |
| A03 Independent Trust Anchor | `NOT_PROVEN`; no formal trust anchor |
| A04 Receipt Identity | `SYNTHETIC_PASS` |
| A05 Registry Entry Identity | `SYNTHETIC_PASS`; structural and lookup revalidation |
| A06 Immutable Asset Binding | `SYNTHETIC_PASS`; byte hashes and lengths remain fail-closed |
| A07 Exact Revision Selection | `SYNTHETIC_PASS`; no fallback or inference |
| A08 Publication Eligibility | `SYNTHETIC_PASS`; revoked, superseded and recovery states fail closed |
| A09 Ledger/Current Mutation | `PASS_WITH_NO_MUTATION` |
| A10 Recovery Boundary | `SYNTHETIC_PASS` |
| A11 Production Reader Boundary | `PASS`; independent PUBLISHED_RECEIPT evidence remains rejected |
| A12 Historical Asset Isolation | `PASS`; no historical asset bytes changed |

## 5. Full Suite Failure Attribution

The full suite result was 171 passed files, 4 skipped files, 6 failed files;
3683 passed tests, 27 skipped tests and 13 failed tests.

The 13 failures are outside the authorized U5.4.1 changed-file set:

- 6 disposable Ledger Windows process-crash probes exceeded their 5-second
  timeout;
- 3 Theme Chain real-candidate presentation tests lacked reviewed local
  candidate assets;
- 1 John 4-6 approved-asset integrity test reported missing approved asset
  integrity state;
- 1 architecture assertion found an existing prohibited dependency in
  Fingerprint panel/App integration;
- 1 architecture assertion found an existing prohibited dependency in the
  AloudBibles React boundary;
- 1 architecture assertion found an existing prohibited dependency in the
  Research Evidence browser/UI boundary.

No failure occurred in the four affected U5 Authority/Receipt/Snapshot/Reader
test files.

## 6. Changed Files

- `src/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.ts`
- `src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts`
- `src/core/futureThemeChainPublicationAuthority/verifyFutureThemeChainPublicationAuthorityV1.ts`
- `tests/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.test.ts`
- `docs/architecture/BRM-FUTURE-THEME-CHAIN-U5.4.1-FIX-2-TRUST-CLASSIFICATION-VALIDATION-CONSISTENCY-V1.md`

## 7. Production and Deferred Boundaries

No production Reader trust policy, formal lifecycle, Ledger mutation, formal
Registry service, formal issuer credential, production asset, UI composition,
historical asset or package bytes were changed.

NOT_PROVEN:

- formal Publication Authority;
- controlled SHA-256 trust anchor;
- formal production Registry;
- production Reader trust integration.

DEFERRED:

- formal lifecycle migration;
- formal Current mutation;
- production asset installation;
- U5.4.2 and later integration.

## 8. Final Verdict

UNIT-U5.4.1-FIX-2

TRUST CLASSIFICATION HARDENING PASS

REGISTRY VALIDATION CONSISTENCY PASS

NEGATIVE TEST COVERAGE PASS

IMMUTABLE EVIDENCE SAFETY PASS

SYNTHETIC CONTRACT FEASIBILITY PASS

FORMAL PUBLICATION AUTHORITY NOT PROVEN

PRODUCTION INTEGRATION NOT AUTHORIZED
