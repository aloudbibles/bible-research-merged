# BRM Future Theme Chain U5.4.1 Publication Authority and Registry Feasibility V1

## 1. Scope

UNIT-U5.4.1 validates the minimum synthetic contract for Future Theme Chain
Publication authority, immutable Registry identity, Receipt verification,
immutable asset binding and exact Revision selection.

This unit is bounded feasibility only. It does not publish an asset, mutate a
formal registry or Ledger, switch a Current pointer, create credentials, add
Reader trust, or enable production integration.

## 2. Baseline

- Branch: `working/unit-u5-publication-authority`
- HEAD at implementation start: `4288a4e499789ba4aae32c2550d97babfeb1cfbd`
- Initial worktree: clean
- Existing U5 architecture documents:
  - `BRM-FUTURE-THEME-CHAIN-U5-PLATFORM-SNAPSHOT-PROVIDER-DECISION-V1.md`
  - `BRM-FUTURE-THEME-CHAIN-U5-PRODUCT-SCHEMA-PUBLICATION-TRUST-DECISION-V1.md`
  - `BRM-FUTURE-THEME-CHAIN-U5-FORMAL-PUBLICATION-AUTHORITY-REGISTRATION-DECISION-V1.md`

## 3. Existing Architecture Reuse

The implementation reuses:

- `FutureThemeChainPublicationReceiptV1`
- `validateFutureThemeChainPublicationReceiptV1`
- `validateFutureThemeChainProductManifestV1`
- the frozen U5.3 product schema constants
- `buildSyntheticFutureThemeChainProductPackage`
- `verifyFutureThemeChainProductSnapshot`
- `readFutureThemeChainSnapshot`
- the existing synthetic issuer `SYNTHETIC_ONLY`

No production Reader, Provider or snapshot trust policy was changed.

## 4. Implemented Contracts

The isolated implementation is under
`src/core/futureThemeChainPublicationAuthority/`.

It provides:

- explicit synthetic issuer and authority classification;
- exact Formula/Dataset/Revision/Publication request identities;
- an in-memory synthetic Registry;
- duplicate, conflict and exact-identity lookup;
- explicit supersession and Current relationship fields;
- synthetic stale, revoked and recovery states;
- Receipt-to-Registry-to-Manifest-to-SQLite binding;
- actual raw-byte SHA-256 and byte-length verification;
- fail-closed failure codes and explicit non-production success.

The success result identifies synthetic contract feasibility. It explicitly
states `formalAuthorityProven=false` and `productionReady=false`.

## 5. Synthetic Authority Model

The only recognized synthetic issuer is `SYNTHETIC_ONLY`.
An unknown issuer or formal-looking issuer is rejected.
The synthetic issuer is not a formal trust anchor and does not cause the
production Reader to enter READY.

## 6. Synthetic Registry Model

Registry entries bind explicit formula, dataset, revision, publication,
product schema, asset hashes, lengths, Receipt identity, authority
classification, immutable synthetic locator, publication state,
supersession and explicit Current relationship.

Identity lookup requires all four exact request identities. It never uses
revision-number ordering, insertion order, timestamps or directory order.
The synthetic Registry rejects duplicate/conflicting entries and does not
overwrite existing entries.

## 7. Receipt Verification Model

Verification requires:

- known synthetic issuer;
- exact Receipt identity;
- exact identities and Revision number;
- exact product schema;
- `PUBLISHED` Receipt and Registry state;
- Receipt/Manifest/Registry hash consistency;
- Receipt/Manifest/Registry byte-length consistency;
- actual Manifest and SQLite byte verification;
- no mixed or replaced asset pair.

No Provider or Receipt-only assertion is treated as formal independent trust.

## 8. Immutable Asset Binding

The verifier parses the explicitly supplied Manifest bytes as strict UTF-8
JSON and computes SHA-256 over the exact supplied Manifest and SQLite byte
sequences. It compares:

- actual Manifest SHA-256 to Receipt and Registry;
- actual SQLite SHA-256 to Manifest, Receipt and Registry;
- actual Manifest byte length to Receipt and Registry;
- actual SQLite byte length to Manifest, Receipt and Registry;
- Formula/Dataset/Revision/Publication identities across all bindings.

No JSON reserialization substitutes for original asset bytes.

## 9. Revision Selection Rules

Selection is exact only:

1. Formula ID
2. Dataset ID
3. Revision ID
4. Publication ID

Missing, ambiguous, stale, superseded or conflicting Registry entries fail
closed. Current status is explicit metadata and is never inferred from
insertion or revision number.

## 10. Fail-Closed Negative Controls

The implementation and tests cover unknown issuers, missing/conflicting
Receipts, missing/duplicate/conflicting Registry entries, unsupported schema,
Manifest/SQLite hash mismatch, publication identity conflict, mixed Revision
assets, stale registry, superseded/revoked/recovery-required states,
missing immutable assets and no fallback.

Verified failure behavior includes:

- explicit failure status and code;
- `formalAuthorityProven=false`;
- `productionReady=false`;
- no fallback to another Registry entry;
- no asset replacement;
- no Ledger write;
- no Current modification.

## 11. A01-A12 Synthetic Evidence Matrix

| Acceptance group | Test evidence | Result |
|---|---|---|
| A01 Publication Authority Identity | Known synthetic issuer success; unknown issuer rejection | PASS |
| A02 Issuer Contract | Receipt identity and issuer consistency; mismatch rejection | PASS |
| A03 Independent Trust Anchor | Synthetic Registry and Receipt are separate inputs; formal authority remains false | PASS |
| A04 Receipt Identity | Missing/conflicting receipt identity rejection | PASS |
| A05 Registry Entry Identity | Exact lookup, missing entry, duplicate entry and conflict rejection | PASS |
| A06 Immutable Asset Binding | Real bytes, hashes and lengths; replacement/mixed-pair rejection | PASS |
| A07 Revision Selection | Exact selection; missing/stale/supersession/unknown-Current rejection | PASS |
| A08 Publication Eligibility | Revoked and recovery-required states rejected | PASS |
| A09 Ledger Boundary | No Ledger or Current mutation API or result | PASS |
| A10 Recovery Boundary | Recovery-required state fails closed | PASS |
| A11 Reader Fail-Closed Integration | Existing Reader rejects Provider `PUBLISHED_RECEIPT` as independent evidence | PASS |
| A12 Historical Asset Isolation | Synthetic package bytes remain unchanged; no historical file touched | PASS |

The test file for the above matrix is:
`tests/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.test.ts`.

### 11.1 U5.4.1-FIX Reassessment

The corrected implementation and 25-test focused evidence are recorded in
`BRM-FUTURE-THEME-CHAIN-U5.4.1-FIX-SYNTHETIC-AUTHORITY-REGISTRY-HARDENING-V1.md`.

The reassessment retains synthetic-only status for all A01-A12 groups:

- A01-A02, A04-A08 and A10 remain synthetic contract passes.
- A03 and A06 are not formal authority proof; the SHA-256 boundary is explicit.
- A09 has no Ledger or Current mutation entry point.
- A11 retains the existing production Reader fail-closed policy.
- A12 has no historical asset or package mutation.

## 12. Test Results

Substantive validation will include:

- the new 17-test synthetic feasibility suite;
- existing Future Theme Chain publication Receipt tests;
- existing product Snapshot tests;
- existing Future Theme Chain Reader tests;
- strict/affected TypeScript build;
- production build;
- repository status/diff scope checks.

The new suite passed in the implementation session:

- `npx vitest run tests/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.test.ts`
- 17 tests passed.

The combined affected U5 suite passed:

- 4 test files;
- 76 tests passed.

The production build passed:

- `npm run build`
- TypeScript and Vite build completed successfully.

The repository-default complete suite was also executed:

- 169 files passed;
- 4 files skipped;
- 8 files failed;
- 3620 tests passed;
- 76 tests skipped;
- 19 tests failed.

The complete-suite failures include missing local
`reviewed-theme-chain-v3` candidate manifests, existing suite timeouts, and
dependency/asset-direction assertions outside the changed-file set. The
U5.4.1 suite and all affected U5.3.1/Reader/Receipt suites passed.

## 13. Changed Files

Implementation:

- `src/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.ts`
- `src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts`
- `src/core/futureThemeChainPublicationAuthority/verifyFutureThemeChainPublicationAuthorityV1.ts`
- `src/core/futureThemeChainPublicationAuthority/index.ts`

Tests:

- `tests/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.test.ts`

Documentation:

- `docs/architecture/BRM-FUTURE-THEME-CHAIN-U5.4.1-PUBLICATION-AUTHORITY-REGISTRY-FEASIBILITY-V1.md`

No existing U5.3.1 implementation file was modified.

## 14. Frozen Asset Verification

This unit contains no mutation, publication or asset-registration entry point.
The synthetic verifier reads supplied in-memory bytes and a synthetic
in-memory Registry only.

Historical assets, historical schemas, Formula Index, native/reviewed
adapters, Scripture, History and Research remain outside the changed-file set.

## 15. NOT_PROVEN Items

- formal Publication authority;
- independent cryptographic issuer authentication;
- formal Registry authority;
- exclusive multi-Writer publication;
- Ledger durability and power-loss proof;
- production asset publication;
- production Reader trust cutover;
- formal Formula Index Current switching;
- formal `PUBLISHED_RECEIPT` acceptance.

## 16. DEFERRED Items

- formal registry database or ledger;
- real issuer credentials/signing;
- remote publication service;
- download or mutation capability;
- production asset installation;
- Formula Workspace integration;
- UI cutover;
- historical asset migration.

## 17. Final Verdict

If synthetic tests and all substantive affected gates pass:

```text
UNIT-U5.4.1
SYNTHETIC CONTRACT FEASIBILITY PASS
FORMAL PUBLICATION AUTHORITY NOT PROVEN
PRODUCTION INTEGRATION NOT AUTHORIZED
```
