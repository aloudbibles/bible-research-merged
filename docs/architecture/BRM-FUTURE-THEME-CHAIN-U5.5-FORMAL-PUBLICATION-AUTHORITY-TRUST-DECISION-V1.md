# BRM Future Theme Chain U5.5 Formal Publication Authority and Independent Trust Anchor Decision V1

## 1. Status

**UNIT-U5.5 — ARCHITECTURE DECISION ONLY**

Verdict:

```text
ARCHITECTURE DIRECTION SELECTED
IMPLEMENTATION NOT AUTHORIZED
FORMAL PUBLICATION AUTHORITY NOT PROVEN
PRODUCTION INTEGRATION NOT AUTHORIZED
```

Status meanings:

- `DECIDED`: established by existing repository evidence or selected by this
  architecture decision.
- `PROPOSED`: a later feasibility or implementation contract that is not yet
  authorized.
- `NOT_PROVEN`: supported only by synthetic/disposable evidence or otherwise
  lacking formal evidence.
- `DEFERRED`: outside this decision and requiring separate authorization.

This document only decides the formal trust architecture. It does not create
an Issuer, key, certificate, Registry, product asset, Ledger record or Current
relationship. It does not modify production Reader behavior, the Formula
Index or any publication lifecycle implementation.

## 2. Baseline

Baseline evidence checked for this decision:

- Branch: `working/unit-u5-publication-authority`
- HEAD: `f372a3109e1714898899f404c09bde90f8c374a6`
- Initial worktree: clean
- The required U5.4.1 lineage is present:
  - `fa1ec00063eb50c7ddfb899666e96e6f788949f1`
  - `b6d49c31765d416396c71c88bcb5c3082ad530dd`
  - `600c3a141634df29c1d8775d440fae526b9eb2ed`
  - `f372a3109e1714898899f404c09bde90f8c374a6`

No reset or checkout was performed. Existing repository changes, if any,
remain outside this decision unless they are the sole added file in this unit.

## 3. Existing Evidence

### 3.1 Existing architecture documents

The following evidence is relevant:

- [U5 Platform Snapshot Provider decision](BRM-FUTURE-THEME-CHAIN-U5-PLATFORM-SNAPSHOT-PROVIDER-DECISION-V1.md)
- [U5 Product Schema and Publication Trust decision](BRM-FUTURE-THEME-CHAIN-U5-PRODUCT-SCHEMA-PUBLICATION-TRUST-DECISION-V1.md)
- [U5 Formal Publication Authority and Registration decision](BRM-FUTURE-THEME-CHAIN-U5-FORMAL-PUBLICATION-AUTHORITY-REGISTRATION-DECISION-V1.md)
- [U5.4.1 feasibility report](BRM-FUTURE-THEME-CHAIN-U5.4.1-PUBLICATION-AUTHORITY-REGISTRY-FEASIBILITY-V1.md)
- [U5.4.1 FIX hardening report](BRM-FUTURE-THEME-CHAIN-U5.4.1-FIX-SYNTHETIC-AUTHORITY-REGISTRY-HARDENING-V1.md)
- [U5.4.1 FIX-2 validation consistency report](BRM-FUTURE-THEME-CHAIN-U5.4.1-FIX-2-TRUST-CLASSIFICATION-VALIDATION-CONSISTENCY-V1.md)
- [U5.4.1 acceptance closeout](BRM-FUTURE-THEME-CHAIN-U5.4.1-ACCEPTANCE-CLOSEOUT-V1.md)
- [Publication Architecture decision](BRM-FUTURE-THEME-CHAIN-PUBLICATION-ARCHITECTURE-DECISION-V1.md)
- [Ledger feasibility](BRM-FUTURE-THEME-CHAIN-LEDGER-FEASIBILITY-V1.md)
- [Ledger crash recovery](BRM-FUTURE-THEME-CHAIN-LEDGER-CRASH-RECOVERY-V1.md)
- [Publication recovery contract](BRM-FUTURE-THEME-CHAIN-PUBLICATION-RECOVERY-CONTRACT-V1.md)

### 3.2 Existing synthetic source modules

- [FutureThemeChainPublicationV1.ts](../../src/core/futureThemeChainPublication/FutureThemeChainPublicationV1.ts)
- [FutureThemeChainPublicationReceiptV1.ts](../../src/core/futureThemeChainPublicationReceipt/FutureThemeChainPublicationReceiptV1.ts)
- [FutureThemeChainPublicationAuthorityV1.ts](../../src/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.ts)
- [FutureThemeChainSyntheticRegistryV1.ts](../../src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts)
- [verifyFutureThemeChainPublicationAuthorityV1.ts](../../src/core/futureThemeChainPublicationAuthority/verifyFutureThemeChainPublicationAuthorityV1.ts)
- [FutureThemeChainLedgerV1.ts](../../src/core/futureThemeChainLedger/FutureThemeChainLedgerV1.ts)
- [replayFutureThemeChainLedgerV1.ts](../../src/core/futureThemeChainLedger/replayFutureThemeChainLedgerV1.ts)
- [deriveFutureThemeChainCurrentV1.ts](../../src/core/futureThemeChainLedger/deriveFutureThemeChainCurrentV1.ts)
- [FutureThemeChainProductSnapshotTypes.ts](../../src/platform/futureThemeChainProductSnapshot/FutureThemeChainProductSnapshotTypes.ts)
- [FutureThemeChainReaderTypes.ts](../../src/application/futureThemeChainReader/FutureThemeChainReaderTypes.ts)
- [readFutureThemeChainSnapshot.ts](../../src/application/futureThemeChainReader/readFutureThemeChainSnapshot.ts)

### 3.3 Existing evidence boundary

U5.4.1 proves only synthetic contract feasibility:

- exact Formula/Dataset/Revision/Publication lookup;
- duplicate/conflict registration without mutation;
- Receipt/Registry/Manifest/SQLite binding checks;
- real byte SHA-256 and byte-length negative controls;
- fail-closed revoked, superseded, stale and recovery states;
- no Ledger or Current mutation;
- no production Reader cutover.

U5.4.1 does not prove:

- a formal Issuer;
- a formal cryptographic signature;
- credential ownership or distribution;
- an independent formal Registry;
- an exclusive multi-Writer publication process;
- Windows power-loss durability;
- formal Ledger durability;
- immutable asset replacement exclusion;
- production asset publication;
- production Reader authorization.

The `SYNTHETIC_ONLY` issuer and synthetic SHA-256 providers are explicitly
quarantined evidence. They shall never become recognized formal issuers.

## 4. Problem Statement

Three trust facts are currently mixed or missing:

1. exact asset bytes can be structurally bound by SHA-256;
2. a valid synthetic Registry entry can group those bindings;
3. neither fact establishes who is authorized to publish or who owns the
   independent trust anchor.

A formal system therefore requires separable Authority, Issuer, Registry,
Asset, Ledger and Reader roles. A successful build, a successful replay, or
a direct `PUBLISHED` string cannot satisfy them.

## 5. Trust Boundaries

### 5.1 Formal Publication Authority

**PROPOSED**

The formal Publication Authority is a controlled publication process with:

- exclusive Writer acquisition;
- responsibility for input validation;
- responsibility for pre-publication verification;
- authority to request a Receipt;
- responsibility for immutable asset publication;
- responsibility for registry registration and ledger confirmation;
- no direct browser or UI mutation capability.

The Authority may not itself be used as the independent trust anchor.

### 5.2 Formal Issuer

**NOT_PROVEN**

The Issuer is an organization or service identity with a formally governed
signing credential. The Issuer signs a Publication Receipt only after the
Authority and independent verification boundaries have succeeded.

### 5.3 Independent Registry

**NOT_PROVEN**

The Registry is an independently authenticated catalog. It publishes exact
immutable Publication entries and revocation/supersession records. It does
not derive authority from a manifest, a mutable URL or a Provider response.

### 5.4 Ledger

**DECIDED**

The Ledger is append-only audit evidence and an optional formula-specific
selection history. Ledger replay is not an independent source of asset
publication trust.

The Ledger and Registry must agree on:

- Formula, Dataset, Revision and Publication identities;
- Manifest SHA-256;
- SQLite SHA-256;
- publication commit sequence;
- supersession and revocation facts.

### 5.5 Product Snapshot Provider

**DECIDED**

The Provider remains an immutable-byte transport. It may return bytes and a
snapshot receipt only after independent Registry and Reader verification.
Its own `PUBLISHED_RECEIPT` claim is not currently independent evidence.

### 5.6 Reader

**DECIDED**

The Reader currently has exact request and payload validation, but it rejects
a Provider `PUBLISHED_RECEIPT` as independent evidence. Formal production
READY requires a future separate Registry/Issuer integration.

## 6. Publication Authority Options

### OPTION-A — Controlled build-time publication

**REJECTED**

Advantages:

- deterministic build inputs;
- straightforward Manifest and hash generation;
- existing build/test integration.

Blocking limitations:

- build success does not authorize publication;
- no independent exclusive Writer is proved;
- no formal Issuer credential is owned or distributed;
- no formal Registry authentication exists;
- Windows crash and power-loss publication evidence is absent.

Build-time tooling may prepare an artifact, but it shall not be the formal
Authority.

### OPTION-B — Dedicated local publication service

**DEFERRED**

Advantages:

- explicit exclusive-Writer boundary;
- isolated credential ownership;
- potential platform-specific staging and recovery control.

Missing evidence:

- no existing service or transport;
- no independently proven multi-Writer exclusion;
- no credential or key custody decision;
- no formal Registry protocol;
- no Windows lock, fsync, crash or power-loss proof;
- no authorized browser/Node publication bridge.

This option may become the Authority implementation, but it is not the minimum
repository-supported decision today.

### OPTION-C — Ledger-backed publication authority

**SELECTED ARCHITECTURE DIRECTION**

The minimum safe direction is:

```text
controlled Publication Authority
  -> verified immutable asset pair
  -> signed Publication Receipt
  -> independent append-only/immutable Registry entry
  -> confirmed append-only Ledger record
  -> derived formula-specific Current
  -> independently verified read-only Provider
  -> fail-closed Reader
```

The Ledger-backed direction reuses existing Core models and the exact
Revision/asset semantics without claiming that the Ledger, a build or the
current synthetic implementation has formal trust. It requires a separate
independent Registry and signing Issuer in a later feasibility unit.

### OPTION-D — Ledger as sole trust root

**REJECTED**

Ledger replay may prove record-chain consistency and derive selection, but it
cannot authenticate a Manifest, SQLite, Issuer or Registry entry.

## 7. Issuer and Receipt Trust Model

### 7.1 Issuer identity

**NOT_PROVEN**

The formal Issuer identity shall be a stable, governed identity independent
of a provider URL and independent of a single server hostname. It shall be
represented as an opaque approved Issuer ID and a registry-authenticated key
or trust bundle.

`SYNTHETIC_ONLY` is not a formal Issuer and shall be rejected by production
verification.

### 7.2 Credential ownership and distribution

**PROPOSED**

The formal signing private key shall be held only by the Issuer or by a
separately approved signing boundary. Publication automation shall request
signatures; it shall not possess unrestricted key export.

Issuer public trust material shall be obtained independently of the
publication asset and Provider. Distribution is out of scope and requires
separate registry/key-authority decision evidence.

### 7.3 Receipt

**PROPOSED**

A formal Receipt shall contain or canonically bind at least:

- Receipt format and version;
- opaque Receipt identity;
- Issuer identity;
- publication, Formula, Dataset, Revision and revision number;
- parent/supersession identities;
- source identity;
- prepared-content SHA-256;
- Manifest SHA-256 and byte length;
- SQLite SHA-256 and byte length;
- Product application/schema identity;
- immutable asset locator or content address;
- PUBLISHED status;
- publication timestamp;
- signed or authenticated publication evidence reference.

Exact Receipt replay must be recognized by Receipt ID and exact payload.
A changed payload under the same Receipt ID is an identity conflict.

### 7.4 Issuer authentication recommendation

**SELECTED**

Asymmetric digital signatures are recommended. They permit:

- independent public verification;
- private-key separation from the Registry and Provider;
- key rotation;
- revocation and trust changes;
- replayable signed evidence.

Symmetric key authentication is not independently trusted unless a formal
independent verifier is separately controlled and is able to authenticate
both the key holder and key scope. It remains unsuitable as the primary
model.

### 7.5 Independent Registry authentication

**PROPOSED**

The Registry shall expose authenticated append-only entries. Registry
authentication should use a separately governed signing or trust mechanism
and TLS only to protect transport; transport authentication shall not itself
prove Registry authority.

### 7.6 Revocation and rotation

**NOT_PROVEN**

Formal revocation shall use:

- an explicit signed or independently authenticated Revocation entry;
- the affected Publication/Receipt/Issuer identity;
- revocation time and reason classification;
- a superseding trust/key record where applicable.

Unknown or revoked Issuers shall be rejected. Old signed Receipts shall remain
valid only until an explicit, independently authenticated revocation or
supersession record makes them otherwise. Rotation shall define overlap and
sunset periods and shall never silently reuse or replace a Receipt.

### 7.7 Conflict handling

The same Publication or Receipt ID with different payloads is
`IDENTITY_CONFLICT`, not a retry or correction. A corrected Revision gets a
new opaque Revision and Publication ID and a new Receipt.

## 8. Independent Registry Trust Model

### 8.1 Registry authentication

**NOT_PROVEN**

The Registry shall publish a signed or independently authenticated identity
record, and the Reader shall trust only an approved Registry root or
independent trust-bundle entry. It shall not trust Registry fields merely
because they are delivered with assets.

### 8.2 Isolation

The Registry is independent of:

- provider return values;
- manifest presence;
- asset filenames;
- URL contents;
- Ledger replay;
- build success;
- filesystem directory enumeration.

### 8.3 Issuer relationship

The Registry shall authenticate accepted Issuer identities and Receipts.
Issuer keys shall be governed separately from Registry signing keys. A
Registry shall not accept arbitrary Issuer strings.

### 8.4 Append-only behavior

**PROPOSED**

The Registry shall not overwrite an entry at the same opaque identity.
Supersession and revocation shall append or establish a separate immutable
record. Exact duplicate publication with the exact same identity may be
idempotent. Conflicting payloads shall fail closed.

### 8.5 State

The Registry entry states used by a formal implementation shall be mapped
explicitly to existing lifecycle evidence. PUBLISHED is reader-eligible only
with a recognized Issuer, valid Receipt, exact asset binding and no active
revocation or recovery condition. SUPERSEDED and REVOKED are never eligible
for exact publication as an active asset.

### 8.6 Stale and conflicting state

The Reader or verification process shall detect stale Registry state through
fresh independent Registry retrieval or a separately authenticated freshness
mechanism. Revision-number maxima, timestamps and Ledger replay shall not
infer freshness.

Registry/Receipt conflicts, Registry/Ledger conflicts and Registry/asset
conflicts shall return `IDENTITY_CONFLICT` or `MANUAL_INTERVENTION`, never
a fallback or repair.

### 8.7 Current

Current shall be formula-specific derived state, not an independent
writable authority. It may be derived only from confirmed immutable
Publication entries and matching Ledger evidence.

### 8.8 Registry retrieval

**PROPOSED**

The Reader Provider shall obtain an authenticated exact Revision entry
independently of asset download and shall bind the entry to:

- exact requested identity;
- exact Receipt;
- Manifest SHA-256;
- SQLite SHA-256;
- byte lengths;
- Product schema;
- immutable asset locator.

### 8.9 Failure behavior

Registry missing or unavailable and conflicting Registry/Receipt state shall
fail closed. No historical asset, candidate, previous Current or fallback
URL shall be substituted.

## 9. Immutable Asset Publication Policy

### 9.1 Identity

Each formal Publication shall bind:

- opaque Revision identity;
- opaque Publication identity;
- Formula/Dataset identity;
- positive Revision number for display and validation;
- Product schema identity;
- source identity;
- prepared-content identity;
- exact Manifest bytes;
- exact SQLite bytes.

### 9.2 Storage comparison

| Mechanism | Guarantees | Limits |
|---|---|---|
| Content-addressed storage | Hash determines immutable asset identity; accidental replacement with different bytes has a different address | Does not itself establish Issuer authority or product eligibility |
| Immutable versioned storage | Stable Revision URL/path and append-only version retention | URL immutability must be authenticated; does not prove Receipt authenticity |
| Controlled append-only asset catalog | Bindings and identity lookup; can expose revocation/supersession | Catalog authenticity, governance and Writer exclusivity remain required |

The selected formal strategy is a controlled immutable catalog backed by
content-addressed storage or an equivalent immutable versioned pair. The
current synthetic `synthetic://immutable/` locator is not a formal asset
storage mechanism.

### 9.3 Manifest and SQLite binding

The Manifest SHA-256 and SQLite SHA-256 shall bind exact original bytes.
No reserialization, decoded text, normalized JSON or copied database shall
replace the bytes used for verification.

The Manifest and SQLite byte lengths shall be exact safe integers and shall
match the original bytes and Registry/Receipt claims.

### 9.4 Publication eligibility

Only assets that pass complete prepared-input validation, schema validation,
isolated SQL.js reopen, foreign-key/integrity verification and complete
UNIT-C read-back shall be eligible for formal PUBLISHED registration.

### 9.5 Supersession and revocation

Supersession and revocation shall append separate Registry/Ledger facts.
They shall not mutate or overwrite existing assets. A superseded exact
Revision shall not become unscoped fallback, and a revoked exact Publication
shall never enter Reader READY.

### 9.6 Interrupted publication

An interrupted operation shall enter `RECOVERY_REQUIRED` unless independent
evidence proves that no publication registration occurred and exact staging
can be safely revalidated. A lock without a confirming Journal/Registry/
Ledger/asset record shall not imply safe retry.

Power-loss durability, atomic asset publication and crash recovery remain
`NOT_PROVEN` until separately demonstrated.

## 10. Publication Lifecycle Decision

The existing lifecycle concepts shall remain reusable, but no new formal state
machine is implemented by this document.

| State | Formal registration | Reader eligible | Ledger/Registry record |
|---|---|---|---|
| DRAFT | No | No | Optional non-authoritative preparation evidence |
| VALIDATED | No | No | No formal Publication Commit |
| PREPARED | No | No | Staging evidence only |
| PUBLISHED | Yes, only after independent verification | Exact Revision only | Signed Receipt + Registry entry + Ledger commit |
| SUPERSEDED | Separate lifecycle record | No | Append-only supersession evidence |
| REVOKED | Separate lifecycle record | No | Append-only revocation evidence |
| RECOVERY_REQUIRED | No success registration | No | Required interruption/recovery evidence |

The formal PUBLISHED state requires independent Registry confirmation. A
Ledger commit and a PUBLISHED asset may not be inferred from each other.

## 11. Ledger and Current Boundaries

### 11.1 Ledger responsibilities

**DECIDED**

The Ledger owns:

- append-only audit evidence;
- publication operation and commit confirmation;
- recovery evidence references;
- conflict detection;
- formula-specific deterministic selection history.

### 11.2 Ledger trust limitation

**DECIDED**

The Ledger is not the trust root for asset bytes or Receipt authenticity.
Ledger replay cannot promote an invalid hash, unknown Issuer or missing
Registry entry to formal publication.

### 11.3 Current responsibilities

**DECIDED**

Current is formula-specific derived selection. It shall contain only:

- Formula/Dataset/Revision/Publication identity;
- exact Manifest and SQLite SHA-256;
- independently confirmed selection evidence.

It shall not be accepted as independent Reader authority.

### 11.4 Inconsistency and stale state

If Ledger and Registry disagree, or Registry or Ledger conflicts with the
Receipt/Manifest/SQLite, formal publication verification fails closed.

A stale Current Record shall not replace an exact independent Registry
record. Exact Revision requests remain exact and shall not silently consult
the latest Revision.

### 11.5 Current switching

Current switching is deferred. If later implemented, it shall occur only
after:

1. exact asset publication verification;
2. signed or independently authenticated Receipt registration;
3. authenticated Registry entry confirmation;
4. append-only Ledger commit;
5. formula-specific derived state verification.

### 11.6 Two-phase coordination

**PROPOSED**

A formal implementation shall use a two-phase publication and commit
protocol:

1. prepare and verify exact assets and a draft authorized Receipt;
2. publish immutable assets;
3. register the signed Receipt and Registry entry;
4. append a Ledger publication commit;
5. derive and verify Current;
6. expose only the independently confirmed PUBLISHED entry.

Crash/recovery rules shall preserve ambiguity rather than guess success.
An interrupted operation shall use `RECOVERY_REQUIRED` until independent
asset and Registry evidence resolves it.

## 12. Reader Trust Integration

Formal Reader READY shall require all of the following:

1. exact Formula/Dataset/Revision/Publication request;
2. recognized Issuer;
3. independently verified and authenticated Receipt;
4. independently authenticated Registry entry;
5. exact Publication identity;
6. exact Product Schema identity;
7. exact Manifest SHA-256 and byte length;
8. exact SQLite SHA-256 and byte length;
9. isolated SQLite integrity and foreign-key verification;
10. complete UNIT-C read-back;
11. manifest/Receipt/Registry/Ledger identity consistency;
12. PUBLISHED and non-revoked/superseded eligibility;
13. no stale Registry state;
14. no conflicting Ledger state;
15. no recovery-required state;
16. no mixed Revision pair;
17. no fallback or historical asset substitution;
18. explicit future production authorization.

The existing [Reader](../../src/application/futureThemeChainReader/readFutureThemeChainSnapshot.ts)
continues to reject a Provider `PUBLISHED_RECEIPT` as independent evidence.
No formal Registry or Production Provider is currently wired.

## 13. Failure Contract

Formal failures shall map to existing Reader or Authority result semantics
where possible:

| Formal condition | Reader or existing semantic | Rule |
|---|---|---|
| UNKNOWN_ISSUER | `MANUAL_INTERVENTION` or `CORRUPT_SNAPSHOT` | Fail closed; never infer a trusted issuer |
| UNTRUSTED_RECEIPT | `MANUAL_INTERVENTION` | Fail closed |
| REGISTRY_NOT_FOUND | `NOT_FOUND` | No fallback |
| REGISTRY_UNAVAILABLE | `SOURCE_UNAVAILABLE` | No stale cache |
| REGISTRY_IDENTITY_CONFLICT | `IDENTITY_CONFLICT` | No repair |
| UNSUPPORTED_SCHEMA | `SCHEMA_MISMATCH` | No migration or fallback |
| MANIFEST_HASH_MISMATCH | `HASH_MISMATCH` | No manifest reinterpretation |
| SQLITE_HASH_MISMATCH | `HASH_MISMATCH` | No database fallback |
| BYTE_LENGTH_MISMATCH | `CORRUPT_SNAPSHOT` | No content acceptance |
| MIXED_REVISION_PAIR | `IDENTITY_CONFLICT` | No mixed read |
| STALE_CURRENT | `SELECTION_REQUIRED` or `RECOVERY_REQUIRED` | No latest inference |
| LEDGER_CONFLICT | `RECOVERY_REQUIRED` | Manual or separately authorized recovery |
| RECOVERY_REQUIRED | `RECOVERY_REQUIRED` | No automatic retry |
| REVOKED_PUBLICATION | `MANUAL_INTERVENTION` | No Reader readiness |
| MISSING_IMMUTABLE_ASSET | `SOURCE_UNAVAILABLE` | No candidate or old asset fallback |

The synthetic Authority failure codes are an in-memory contract and remain
distinct from formal production codes until separately accepted.

All formal failures shall be fail-closed. No fallback to directory order,
revision maximum, modification time, a previous publication, a candidate
database or a different product asset is allowed.

## 14. A01-A12 Formal Acceptance Gates

### A01 Publication Authority Identity

- Requirement: one governed formal Authority owns exclusive publication
  operations and is cryptographically or independently attributable.
- Existing synthetic evidence: synthetic known issuer and exact synthetic
  identity checks pass.
- Missing formal evidence: formal operator/service identity, exclusive Writer,
  credential custody and Windows/adaptor proof.
- Proposed verification: disposable controlled Authority with independent
  signing and two contenders in a concurrent publication race.
- Failure conditions: unknown Authority, dual-writer success or unmatched
  operation identity.
- Acceptance owner: separate formal security/product acceptance gate.
- Status: `NOT_PROVEN`

### A02 Issuer Contract

- Requirement: recognized formal Issuer, controlled signing key, Receipt
  signature, receipt replay/conflict and revocation behavior.
- Existing synthetic evidence: structured `SYNTHETIC_ONLY` Receipt validation.
- Missing formal evidence: real key, signature, trust distribution and
  revocation.
- Proposed verification: independently verify valid, unknown, revoked and
  rotated Issuer Receipts.
- Failure conditions: unsigned, unknown, revoked or conflicting Receipt.
- Acceptance owner: formal Issuer and Registry trust owner.
- Status: `NOT_PROVEN`

### A03 Independent Trust Anchor

- Requirement: independently authenticated Registry entry independent of
  Provider, Manifest and Ledger.
- Existing synthetic evidence: separate in-memory Registry and Receipt inputs.
- Missing formal evidence: Registry authentication, governance, append-only
  persistence and independent delivery.
- Proposed verification: independent fresh-read Registry probes plus signed
  entry verification and conflict/replay controls.
- Failure conditions: provider-only state, mutable lookup or Registry conflict.
- Acceptance owner: Registry trust and publication security gate.
- Status: `NOT_PROVEN`

### A04 Receipt Identity

- Requirement: opaque unique Receipt ID and exact signed payload binding.
- Existing synthetic evidence: exact identity and conflict checks pass.
- Missing formal evidence: formal signature and replay identity authority.
- Proposed verification: duplicate exact replay, changed payload, missing
  issuer and unknown issuer probes.
- Failure conditions: same ID/different payload or unsigned replay.
- Acceptance owner: Issuer/Registry verifier.
- Status: `NOT_PROVEN`

### A05 Registry Entry Identity

- Requirement: exact Formula/Dataset/Revision/Publication entry uniqueness.
- Existing synthetic evidence: exact lookup, duplicate and conflict tests pass.
- Missing formal evidence: formal persisted append-only Registry.
- Proposed verification: duplicate/conflict registration and independent
  reread/restart.
- Failure conditions: overwrite, duplicate accepted entry or latest inference.
- Acceptance owner: Registry implementation acceptance.
- Status: `NOT_PROVEN`

### A06 Immutable Asset Binding

- Requirement: Manifest, SQLite, Receipt and Registry bind exact bytes and
  lengths.
- Existing synthetic evidence: real-byte hash/length checks and
  mixed-pair rejection pass.
- Missing formal evidence: formal immutable storage and replacement exclusion.
- Proposed verification: immutable storage race, replaced bytes and mixed
  revision pairs.
- Failure conditions: hash/length mismatch or replacement success.
- Acceptance owner: Platform publication and asset integrity owner.
- Status: `NOT_PROVEN`

### A07 Revision Selection

- Requirement: exact requested Revision and no latest/fallback inference.
- Existing synthetic evidence: exact lookup and stale/superseded rejection
  pass synthetically.
- Missing formal evidence: formal Registry and stale-state authentication.
- Proposed verification: exact-read and stale/superseded registry probes.
- Failure conditions: directory, timestamp or revision-number fallback.
- Acceptance owner: Reader/Provider acceptance gate.
- Status: `NOT_PROVEN`

### A08 Publication Eligibility

- Requirement: only independently verified PUBLISHED assets are eligible.
- Existing synthetic evidence: revoked/recovery/superseded states fail closed.
- Missing formal evidence: formal lifecycle confirmation and independent
  Registry state.
- Proposed verification: lifecycle, revocation and recovery race tests.
- Failure conditions: DRAFT/VALIDATED/PREPARED acceptance or active revoked read.
- Acceptance owner: formal publication authority.
- Status: `NOT_PROVEN`

### A09 Ledger Boundary

- Requirement: Ledger is append-only audit evidence and derived selection
  history, never independent asset trust.
- Existing synthetic evidence: no mutation API and bounded replay/derivation.
- Missing formal evidence: durable append, power-loss proof and Registry
  reconciliation.
- Proposed verification: crash/power-loss ledger probes and mismatch
  reconciliation.
- Failure conditions: ledger-only publication, stale replay or hidden fork.
- Acceptance owner: Ledger durability and audit owner.
- Status: `NOT_PROVEN`

### A10 Recovery Boundary

- Requirement: ambiguous or interrupted publication remains fail-closed.
- Existing synthetic evidence: recovery-required states and reusable journal
  decisions.
- Missing formal evidence: independently observed Registry/asset/Ledger final
  state and recovery mutation proof.
- Proposed verification: crash stages and confirmation/missing/inconsistent
  evidence matrix.
- Failure conditions: guessed PUBLISHED success or automatic pointer switch.
- Acceptance owner: recovery and operations owner.
- Status: `NOT_PROVEN`

### A11 Reader Fail-Closed Integration

- Requirement: formal Registry/Receipt/asset verification before production
  READY.
- Existing synthetic evidence: existing Reader rejects
  Provider `PUBLISHED_RECEIPT`.
- Missing formal evidence: formal Provider, Registry and Issuer integration.
- Proposed verification: exact valid/invalid pair matrix through Reader.
- Failure conditions: one-sided PUBLISHED receipt, mixed pair or fallback READY.
- Acceptance owner: Reader production acceptance gate.
- Status: `NOT_PROVEN`

### A12 Historical Asset Isolation

- Requirement: no historical asset or package substitution.
- Existing synthetic evidence: U5.4.1 synthetic bytes remain isolated.
- Missing formal evidence: formal production publication evidence cannot alter
  or alias historical assets.
- Proposed verification: exact package identity and filesystem/directory probes
  across historical and formal sources.
- Failure conditions: aliasing, historical fallback or migration without
  authorization.
- Acceptance owner: product asset and Reader owners.
- Status: `NOT_PROVEN`

## 15. Options Comparison Matrix

| Dimension | A: Build-Time Authority | B: Local Publication Service | C: Ledger-Backed Authority |
|---|---|---|---|
| Trust independence | Low: build identity is often Provider-controlled | Medium: service can isolate credentials | High if Registry and Issuer are independent |
| Exclusive Writer | Not proven | Potential, requires proof | Potential, backed by formal lock/reconciliation |
| Immutable asset safety | Build pipeline may stage safely | Platform-dependent | Best fit with content-addressed assets and Registry |
| Receipt authenticity | Weak: build-issued assertions | Medium if separately signed | Strong if signed by independent formal Issuer |
| Registry authentication | Missing | Missing unless separately governed | Required and independently authenticated |
| Ledger durability | None | Separate service concern | Required; Core replay alone is insufficient |
| Current consistency | Derived manually | Service-owned mutable risk | Derived only from confirmed Ledger/Registry state |
| Recovery complexity | High/implicit | Medium-to-high platform-specific | High but bounded and auditable |
| Windows feasibility | Unknown | Unknown; no adapter proof | Reuses Node/Windows feasibility concerns only as adapter evidence |
| Reader compatibility | Requires formal Provider/Registry cutover | Requires formal Provider/Registry cutover | Reuses exact request, Manifest, Receipt and snapshot contracts |
| Existing code reuse | Partial | Low | High |
| Security risk | Build compromise becomes publication authority | Credential and service trust concentration | Multi-role separation mitigates, but registry/governance required |
| Implementation cost | Lower initially | Medium/high | High, but bounded |
| Testability | Good build tests, weak authority proof | Requires platform integration | Synthetic + independent registry/receipt/ledger tests |
| Verdict | `REJECTED` | `DEFERRED` | `SELECTED` |

## 16. Selected Architecture Direction

**SELECTED — OPTION-C**

This is the minimum safe repository-compatible direction because it reuses:

- exact opaque identity;
- immutable Revision/Manifest/SQLite pairs;
- existing Publication/Receipt and Registry validation concepts;
- append-only Ledger replay;
- exact snapshot and Reader request boundaries.

It is not selected as implemented capability. Formal publication remains
unproven until A01-A12 receives formal, independently verifiable evidence.

## 17. Rejected Alternatives

- Build-time authority is rejected as the formal trust root because build
  success, a build identity or a deployment pipeline does not prove exclusive
  publication authority or independent Receipt authentication.
- A mutable file Ledger/Current is rejected as Reader or publication
  authority.
- A dedicated local service is deferred because no formal exclusive Writer,
  credential custody or independent Registry service evidence exists.
- `SYNTHETIC_ONLY` Receipt or injected SHA-256 providers are rejected for
  formal use.
- `PUBLISHED_RECEIPT` returned directly by a Provider is rejected as
  independent evidence.
- Ledger replay alone is rejected as a trust or publication proof.
- Candidate directories, latest Revision numbers, timestamps and filenames are
  rejected as publication or Current authority.

## 18. NOT_PROVEN

- Formal Publication Authority identity;
- formal exclusive Writer;
- formal Issuer;
- real signing credential and key distribution;
- independent formal Registry;
- Registry append-only/power-loss proof;
- immutable asset replacement exclusion;
- Ledger and power-loss durability;
- two-phase publication commit;
- formal Registry/Ledger reconciliation;
- formal revocation and rotation;
- formal production asset publication;
- production Reader READY;
- Formula Index Current cutover.

## 19. DEFERRED

- formal service implementation;
- native/local-host publication adapter;
- real key generation or certificate issuance;
- real Registry database or service;
- remote catalog/downloading;
- asset installation;
- Ledger mutation;
- Current mutation;
- crash-recovery implementation;
- Formula Workspace integration;
- UI cutover;
- Formula Index cutover.

## 20. Minimal U5.5.1 Proposal

**PROPOSED UNIT-U5.5.1 — Issuer and Independent Registry Trust Feasibility**

### Minimum target

Establish whether an independently verifiable Issuer and Registry can be
represented over the existing U5.4.1 Receipt/Registry/Reader contracts,
without publishing product assets or enabling production.

### Allowed scope

- synthetic or disposable cryptographic signatures;
- disposable Issuer trust material;
- a disposable independent Registry;
- exact Receipt/Registry/asset binding tests;
- unknown/forged/revoked/rotated Issuer tests;
- Registry append/replay/conflict tests;
- concurrent registration and exact duplicate tests;
- crash-stage and read-failure probes;
- new documentation and focused tests.

### Forbidden scope

- real product key custody;
- formal certificate or real Issuer;
- real Registry service;
- formal Publication of repository assets;
- Ledger or Current mutation;
- Production Reader cutover;
- UI/Formula Workspace/Index changes;
- downloadable or installable assets;
- historical asset changes.

### Reuse required from U5.4.1

- exact Formula/Dataset/Revision/Publication lookup;
- exact SHA-256 and byte-length binding;
- synthetic failure classification;
- duplicate/conflict no-mutation behavior;
- exact supersession and Current consistency rules;
- existing Reader rejection of Provider-only
  `PUBLISHED_RECEIPT`;
- complete UNIT-C and Product Schema verification surfaces.

### Required test evidence

- valid recognized-signature Receipt;
- unknown Issuer;
- forged/invalid signature;
- revoked Issuer;
- key rotation with no Receipt reuse;
- exact replay versus payload conflict;
- independent Registry entry with exact asset hashes;
- stale, missing and unavailable Registry;
- duplicate exact entry and conflicting entry;
- asset replacement/mixed pair;
- revocation/supersession;
- Ledger/Registry mismatch;
- crash interruption and recovery-required behavior;
- no fallback to an old or historical asset.

### Exit conditions

U5.5.1 may exit synthetic feasibility only if all formal trust evidence,
delivery, key custody and Registry governance remain independently
documented. It shall not infer formal authority from test success.

Any formal implementation or authorization gate requires separate review.

## 21. Explicit Non-Authorization

This decision grants no authority to:

- implement a formal Issuer or signing service;
- generate production keys;
- create a formal Registry;
- register a product asset;
- execute Publication;
- mutate Ledger or Current;
- execute recovery mutation;
- modify Product Schema;
- change Reader trust policy;
- add a production Provider;
- enable Formula Workspace or Formula Index;
- modify historical or native/reviewed assets;
- modify Scripture, History or Research.

## 22. Final Decision

The selected architecture direction is a Ledger-backed formal publication
authority in which a controlled Authority owns the exclusive publication
process, a separate formal Issuer authenticates Receipts, an independent
Registry authenticates exact immutable entries, and the Ledger provides
append-only confirmation and derived formula-specific Current evidence.

The Ledger is subordinate audit/selection evidence, not the trust root.
The Registry and signed Receipt are the formal asset trust boundary.
Content-addressed or immutable-versioned storage alone is not sufficient.

UNIT-U5.5 conclusion:

```text
ARCHITECTURE DIRECTION SELECTED
IMPLEMENTATION NOT AUTHORIZED
FORMAL PUBLICATION AUTHORITY NOT PROVEN
PRODUCTION INTEGRATION NOT AUTHORIZED
```
