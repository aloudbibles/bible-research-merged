# BRM Future Theme Chain U5.4.1 Fix: Synthetic Authority and Registry Hardening V1

## 1. Baseline

- Branch: `working/unit-u5-publication-authority`
- Initial HEAD: `fa1ec00063eb50c7ddfb899666e96e6f788949f1`
- Initial worktree: clean
- Baseline: U5.4.1 implementation commit is the current HEAD.
- Scope: Core synthetic Publication Authority, synthetic in-memory Registry and
  the U5.4.1 focused test file plus this acceptance report.

## 2. Review Findings

The implementation audit identified the following substantive defects:

1. Duplicate registration appended a second entry.
2. Asset identity, Registry record identity and operational state were
   conflated.
3. `SHA-256` provider outputs were not explicitly classified.
4. Custom Registry lookups were not revalidated.
5. Successful verification copied only the outer result and not all evidence.
6. Supersession and Current state combinations lacked explicit consistency
   enforcement.
7. A01-A12 evidence needed correction for the hardened behavior.

## 3. Root Cause Analysis

P1-01 was a mutation-order defect: duplicate and conflict paths could reach
`this.entries.push(frozen)` or return a conflicting identity before all state
conditions were compared.

P1-02 had one ambiguous `sameAssetIdentity()` function covering immutable
asset fields, supersession fields and operational state. It omitted
`assetAvailability` and `registryStatus`.

P1-03 made the provider a plain injected function. This preserved test
flexibility but did not expose whether the hash computation was synthetic or
controlled, and therefore could be misread as independent trust evidence.

P2-01 trusted `findExact()` output without re-running the Registry entry
validator.

P2-02 used outer `Object.freeze()` only. Evidence objects and nested structures
were not defensively copied and deeply frozen.

P2-03 treated supersession fields and Current relationships as independent
facts without sufficient explicit conflict rules.

## 4. Implemented Fixes

### 4.1 Registry mutation safety

[FutureThemeChainSyntheticRegistryV1.ts](/C:/Projects/bible-research-merged/src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts)
now separates:

- immutable asset identity;
- Registry record identity;
- Registry operational state;
- complete Registry record equality.

Conflict checks run before append. Duplicate registration returns the original
frozen entry and does not append. Conflict registration does not append,
replace or delete an existing entry.

The registration suite now proves list length, exact lookup, original entry
identity and successful post-conflict verification.

### 4.2 State consistency

The explicit registry state fields are now compared as separate operational
state. The implementation rejects invalid self-supersession and rechecks
`PUBLISHED`, `SUPERSEDED`, `REVOKED`, `RECOVERY_REQUIRED`, and
`CURRENT`/`NOT_CURRENT`/`UNKNOWN` combinations during verification. It does
not implement a formal lifecycle or mutation API.

PUBLISHED may have `CURRENT` or `NOT_CURRENT`; PUBLISHED cannot have UNKNOWN
Current or superseded-by data. SUPERSEDED exact entries are not eligible.
REVOKED and RECOVERY_REQUIRED remain fail-closed. Current is not inferred from
revision number or insertion order.

### 4.3 SHA-256 trust boundary

[FutureThemeChainPublicationAuthorityV1.ts](/C:/Projects/bible-research-merged/src/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.ts)
now exposes explicit injected-synthetic and controlled-computation provider
classifications. Plain functions remain supported for synthetic tests and are
classified as injected synthetic providers. Success evidence reports
`sha256ProviderClassification` while retaining
`formalAuthorityProven=false` and `productionReady=false`.

No Node-only crypto module was added to the Core-to-browser boundary.

### 4.4 Registry input revalidation

[verifyFutureThemeChainPublicationAuthorityV1.ts](/C:/Projects/bible-research-merged/src/core/futureThemeChainPublicationAuthority/verifyFutureThemeChainPublicationAuthorityV1.ts)
now revalidates `FOUND` entries with
`validateSyntheticRegistryEntryV1()`. Lookup exceptions, malformed lookup
statuses and malformed entries return structured failures. No fallback lookup
or alternative Revision selection occurs.

### 4.5 Verification evidence immutability

Successful entry, Receipt and parsed Manifest evidence are defensively copied
and deeply frozen. Nested plain objects and arrays are frozen. Binary inputs
are copied separately before provider use. The result is deeply frozen.

## 5. Negative Test Evidence

The focused suite expanded from 17 to 25 tests.

It covers duplicate/conflict registration without mutation, operational-state
conflicts, custom invalid Registry entries, lookup exceptions, hash-provider
exceptions and malformed hashes, changed Manifest and SQLite bytes,
nested-result mutation attempts and original-input isolation.

## 6. A01-A12 Reassessment

| Group | Reassessment |
|---|---|
| A01 Publication Authority Identity | `SYNTHETIC_PASS`; unknown issuer remains rejected |
| A02 Issuer Contract | `SYNTHETIC_PASS`; no formal issuer created |
| A03 Independent Trust Anchor | `NOT_PROVEN`; separate Registry and Receipt inputs are not a formal trust anchor |
| A04 Receipt Identity | `SYNTHETIC_PASS` |
| A05 Registry Entry Identity | `SYNTHETIC_PASS` with duplicate/conflict and lookup revalidation |
| A06 Immutable Asset Binding | `SYNTHETIC_PASS`; real byte hash and length negative controls pass |
| A07 Revision Selection | `SYNTHETIC_PASS`; exact selection/no-fallback remains |
| A08 Publication Eligibility | `SYNTHETIC_PASS`; revoked/recovery/superseded states fail closed |
| A09 Ledger Boundary | `PASS_WITH_NO_MUTATION`; no Ledger or Current mutation exists |
| A10 Recovery Boundary | `SYNTHETIC_PASS`; recovery-required Registry states fail closed |
| A11 Reader Fail-Closed Integration | `PASS`; existing production Reader still rejects independent PUBLISHED_RECEIPT evidence |
| A12 Historical Asset Isolation | `PASS`; no historical asset or package byte was modified |

## 7. Regression Test Results

Actual results:

- U5.4.1 focused suite: 25/25 passed.
- Affected U5 suite (Authority, Receipt, Product Snapshot, Reader):
  84/84 passed across 4 files.
- Production build: `npm run build` passed; TypeScript and Vite build completed.

Full repository suite:

- Test files: 168 passed, 9 failed, 4 skipped.
- Tests: 3674 passed, 22 failed, 27 skipped.

At this point the 22 failures are not claimed as passing. No U5.4.1 Authority,
Receipt, Product Snapshot or Reader test failed.

## 8. Full Suite Failure Attribution

The observed failures were categorized as follows:

1. Missing local reviewed candidate manifests:
   3 presentation tests and 3 John 4-6 approval tests reported missing files
   under `local-input`.
2. Windows/process crash probe timeouts:
   9 CASE probes plus the bounded probe exceeded the configured 5-second test
   timeout. These failures are not U5.4.1 authority assertions.
3. Existing architecture/dependency-direction assertions:
   3 or more failures report React/App or concrete-storage dependency violations
   outside the authorized changed file set.
4. Component/application failures:
   Formula workspace, Fingerprint overlay and prepared-package coordination
   failures require separate baseline/file evidence; they are retained as
   not-yet-determined rather than attributed to this unit.

No full-suite failure was found in the changed U5.4.1 implementation or focused
affected suites.

## 9. Changed Files

Implementation:

- `src/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.ts`
- `src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts`
- `src/core/futureThemeChainPublicationAuthority/verifyFutureThemeChainPublicationAuthorityV1.ts`

Tests:

- `tests/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.test.ts`

Documentation:

- `docs/architecture/BRM-FUTURE-THEME-CHAIN-U5.4.1-FIX-SYNTHETIC-AUTHORITY-REGISTRY-HARDENING-V1.md`

## 10. Production Boundary Verification

No production Reader trust policy, Provider wiring, formal lifecycle, formal
Registry, Ledger, Current pointer, recovery mutation, UI, Formula Workspace,
Formula Index, native/reviewed adapter, historical Mark/Luke asset, Scripture,
History or Research file was changed.

No formal signature, formal issuer credential, production Registry service,
remote download or asset-install capability was added.

## 11. NOT_PROVEN and DEFERRED

NOT_PROVEN:

- formal Publication Authority;
- independent formal SHA-256 trust anchor;
- formal production Registry authority;
- production Reader trust.

DEFERRED:

- formal Registry lifecycle migration;
- formal Current pointer mutation;
- production asset installation;
- U5.4.2 and any later integration.

## 12. Final Verdict

UNIT-U5.4.1-FIX: SYNTHETIC AUTHORITY HARDENING PASS

REGISTRY MUTATION SAFETY PASS

FAIL-CLOSED CONTRACT PASS

FORMAL PUBLICATION AUTHORITY NOT PROVEN

PRODUCTION INTEGRATION NOT AUTHORIZED
