# BRM Future Theme Chain U5.5.1 Pre-Authorization Trust Contract Freeze V1

## 1. Status

**UNIT-U5.5.1-PREAUTH-CONTRACT-FREEZE**

Task type:

```text
ARCHITECTURE CONTRACT FREEZE ONLY
```

Final verdict:

```text
CONTRACT_FROZEN
IMPLEMENTATION_NOT_AUTHORIZED
FORMAL_PUBLICATION_AUTHORITY_NOT_PROVEN
PRODUCTION_INTEGRATION_NOT_AUTHORIZED
```

This document freezes the G01-G05 technical trust contracts that precede any
future U5.5.1 implementation entry. It creates no issuer, registry, key,
receipt, ledger record or current relationship. It does not publish an asset,
modify the reader, modify the ledger or current implementation, or authorize
formal publication.

Status meanings:

- `DECIDED`: established by a repository decision or current pure contract.
- `FROZEN_CONTRACT`: a pre-authorization technical rule is frozen here.
- `NOT_PROVEN`: formal or independent evidence is absent.
- `DEFERRED`: separate authorization or a future unit is required.
- `SYNTHETIC_ONLY`: disposable evidence, never formal authority.

## 2. Repository Baseline

The contract-freeze baseline was checked without repository mutation:

- Branch: `working/unit-u5-publication-authority`
- HEAD: `e079c8194f66d670c68c005490e4fd1074a0d1d3`
- Initial worktree: clean
- Initial tracked and untracked status: no entries
- Initial staged and unstaged name status: no entries

No reset or checkout was performed. This freeze is added as the sole
authorized changed file.

## 3. Governing Decisions and Existing Contracts

The governing evidence is:

1. [BRM-FUTURE-THEME-CHAIN-U5.5-FORMAL-PUBLICATION-AUTHORITY-TRUST-DECISION-V1.md](BRM-FUTURE-THEME-CHAIN-U5.5-FORMAL-PUBLICATION-AUTHORITY-TRUST-DECISION-V1.md)
2. [BRM-FUTURE-THEME-CHAIN-U5.5.1-AUTHORIZATION-READINESS-V1.md](BRM-FUTURE-THEME-CHAIN-U5.5.1-AUTHORIZATION-READINESS-V1.md)
3. [BRM-FUTURE-THEME-CHAIN-U5-FORMAL-PUBLICATION-AUTHORITY-REGISTRATION-DECISION-V1.md](BRM-FUTURE-THEME-CHAIN-U5-FORMAL-PUBLICATION-AUTHORITY-REGISTRATION-DECISION-V1.md)
4. [BRM-FUTURE-THEME-CHAIN-U5-PRODUCT-SCHEMA-PUBLICATION-TRUST-DECISION-V1.md](BRM-FUTURE-THEME-CHAIN-U5-PRODUCT-SCHEMA-PUBLICATION-TRUST-DECISION-V1.md)
5. [BRM-FUTURE-THEME-CHAIN-U5-READER-ARCHITECTURE-DECISION-V1.md](BRM-FUTURE-THEME-CHAIN-U5-READER-ARCHITECTURE-DECISION-V1.md)

Existing implementation evidence includes the pure synthetic publication,
receipt, authority, registry, ledger, current and reader contracts:

- [FutureThemeChainPublicationReceiptV1.ts](../../src/core/futureThemeChainPublicationReceipt/FutureThemeChainPublicationReceiptV1.ts)
- [validateFutureThemeChainPublicationReceiptV1.ts](../../src/core/futureThemeChainPublicationReceipt/validateFutureThemeChainPublicationReceiptV1.ts)
- [FutureThemeChainPublicationAuthorityV1.ts](../../src/core/futureThemeChainPublicationAuthority/FutureThemeChainPublicationAuthorityV1.ts)
- [FutureThemeChainSyntheticRegistryV1.ts](../../src/core/futureThemeChainPublicationAuthority/FutureThemeChainSyntheticRegistryV1.ts)
- [verifyFutureThemeChainPublicationAuthorityV1.ts](../../src/core/futureThemeChainPublicationAuthority/verifyFutureThemeChainPublicationAuthorityV1.ts)
- [FutureThemeChainLedgerV1.ts](../../src/core/futureThemeChainLedger/FutureThemeChainLedgerV1.ts)
- [replayFutureThemeChainLedgerV1.ts](../../src/core/futureThemeChainLedger/replayFutureThemeChainLedgerV1.ts)
- [deriveFutureThemeChainCurrentV1.ts](../../src/core/futureThemeChainLedger/deriveFutureThemeChainCurrentV1.ts)
- [FutureThemeChainReaderTypes.ts](../../src/application/futureThemeChainReader/FutureThemeChainReaderTypes.ts)
- [readFutureThemeChainSnapshot.ts](../../src/application/futureThemeChainReader/readFutureThemeChainSnapshot.ts)

Those modules establish synthetic feasibility, exact binding and fail-closed
test contracts only. They do not establish formal issuer identity, formal
registry authentication, formal key custody or production publication.

## 4. Shared Identity and Failure Invariants

The G01-G05 contracts share these frozen invariants:

1. Exact opaque identities are mandatory for Formula, Dataset, Revision,
   Publication and Receipt. Formula expression, Revision number, filename,
   timestamp, directory order and insertion order are display or audit values,
   not identity substitutes.
2. Issuer trust, Registry trust, asset bytes and Ledger evidence are separate
   trust sources. No one source may bootstrap or authenticate another.
3. The exact product binding includes Manifest SHA-256 and byte length,
   SQLite SHA-256 and byte length, prepared-content SHA-256, product schema
   version, application identity and user version.
4. Existing source states remain distinct: Candidate, VALIDATED, PREPARED,
   PUBLISHED, SUPERSEDED, REVOKED and RECOVERY_REQUIRED.
5. A valid signed payload does not prove Registry freshness or publication
   eligibility. A valid Registry entry does not prove asset bytes. A valid
   Ledger replay does not prove issuer authority or product publication.
6. Any payload conflict, identity conflict, stale state, missing exact state,
   mixed asset pair or ambiguous final state is terminal. No fallback,
   repair, winner selection or directory/timestamp/Revision-number substitution
   is permitted.
7. Synthetic success returns only synthetic feasibility and is never a formal
   publication or Reader READY result.

## 5. G01 - Issuer / Registry Trust Boundary

**Status:** `FROZEN_CONTRACT` / `NOT_PROVEN`

### 5.1 Role boundary

The following role separation is frozen:

| Role | Authority | Forbidden control |
|---|---|---|
| Publication Authority | Validates prepared input, coordinates exclusive publication operations and requests signed evidence | It is not the independent Receipt trust root or Registry trust root |
| Formal Issuer | Governs recognized signing credentials and creates, rotates or revokes authorized Receipt signatures | It does not authenticate Registry checkpoints as the Registry trust root |
| Independent Registry | Authenticates and appends exact immutable publication entries, revocations and supersessions | It does not derive Receipt or Issuer trust from Provider delivery or Ledger replay |
| Ledger | Replays append-only audit evidence and derives formula-specific selection only after independent evidence | It does not authenticate Issuer, Registry or asset bytes |
| Asset Storage | Supplies exact immutable Manifest/SQLite bytes | It does not establish Issuer or Registry authority |
| Provider | Returns one isolated package or exact lookup result | It cannot introduce fallback, mixed pairs or independent `PUBLISHED` claims |
| Reader | Independently verifies exact request, trust evidence and package bytes before READY | It cannot sign, register, append Ledger records or mutate publication state |

### 5.2 Credential ownership

The contract requires:

- separate opaque formal Issuer identity and formal Registry identity;
- independent private signing-key custody for Issuer and Registry;
- independently obtainable public trust material;
- no private key in the Reader, Provider, Ledger or asset package;
- no `SYNTHETIC_ONLY` identity in a formal trust root;
- no self-issued trust-root bootstrap from Provider, Ledger or asset metadata.

### 5.3 Trust-root bootstrap

The formal Issuer trust root and formal Registry trust root shall be
independently provisioned and versioned. A valid Registry entry may authenticate
publication content only after its own Registry trust root is authenticated.
Receipt signature verification may use only the approved Issuer trust root,
not a key or identity embedded in the package, Provider response or Ledger.

The following forbidden paths are frozen:

```text
Provider -> asserted Issuer -> package trusted
Ledger -> trusted Receipt -> asset trusted
Registry -> bootstrap Issuer public key -> Registry trusted
Asset package -> Registry entry -> formal publication trusted
```

### 5.4 Circular trust

The Registry shall not supply the public key that authenticates its own
checkpoint. The Issuer shall not supply Registry authority merely because it
is the same organization or server. The Ledger shall not establish receipt
authenticity or Registry identity. The Reader shall not accept Provider
metadata as the trust root.

**NOT_PROVEN:** formal role ownership, credential custody, independent trust
roots and enforceable privilege boundaries.

**DEFERRED:** formal service deployment, key generation, certificate issuance,
native/local-host authority adapter and formal operator provisioning.

## 6. G02 - Signature & Key Governance

**Status:** `FROZEN_CONTRACT` / `NOT_PROVEN`

### 6.1 Verification profile

A future formal profile shall bind an opaque Issuer identity, opaque Key ID,
canonical signed bytes and a signature. The exact algorithm and encoding may
be selected only by a later separately authorized implementation contract,
but this freeze requires:

- canonicalized, deterministic signed payload bytes;
- exact Issuer ID and Key ID fields;
- signature verification over the complete canonical payload;
- public-key binding separate from Issuer display text;
- no package, Provider or Ledger-derived signing key;
- no signature field that omits signed payload identities or exact asset hashes.

### 6.2 Canonical Receipt payload

The canonical signed Receipt payload shall bind at least:

```text
receiptId
issuerId
keyId
publicationId
formulaId
datasetId
revisionId
revisionNumber
parentRevisionId
supersedesRevisionId
sourceIdentity
preparedContentSha256
manifestSha256
sqliteSha256
manifestByteLength
sqliteByteLength
schemaVersion
applicationId
userVersion
publicationStatus
publicationEvidenceReference
publishedAt
```

The existing V1 Receipt shape remains compatible at the contract level, with
the formal Key ID and cryptographic evidence fields added in a later
authorized representation. `SYNTHETIC_ONLY` remains synthetic-only and shall
never validate in a formal profile.

### 6.3 Key lifecycle

Frozen outcomes:

| State | Signature verification | Publication eligibility |
|---|---|---|
| Known active Key ID | Valid signature may proceed to independent Registry/asset checks | Eligible only after all remaining checks pass |
| Unknown Issuer | Reject | Ineligible |
| Unknown Key ID | Reject | Ineligible |
| Key expired or outside authorized window | Reject | Ineligible |
| Key revoked | Reject even if cryptographic verification previously passed | Ineligible |
| Issuer revoked | Reject all associated active Receipts | Ineligible |
| Rotation overlap | Only the explicitly active key may verify | Old-key Receipts are not silently reissued or rewritten |
| Rotation after sunset | Old key rejected | Ineligible unless a distinct future rule authorizes it |

Signature validity is necessary but not sufficient. It does not replace
Registry freshness, asset verification or publication revocation checks.

**NOT_PROVEN:** cryptographic algorithm profile, key distribution, canonical
encoding, formal key custody, formal revocation precedence and formal rotation
windows.

**DEFERRED:** key generation, certificate issuance and formal trust-store
operations.

## 7. G03 - Registry Authentication & Freshness

**Status:** `FROZEN_CONTRACT` / `NOT_PROVEN`

### 7.1 Independent Registry record

Every exact formal Registry lookup shall return one independently
authenticated state checkpoint and one exact immutable entry for the requested
Formula, Dataset, Revision and Publication. The entry shall bind Receipt,
Manifest, SQLite and exact asset identity.

Registry authentication shall cover both:

- the identity and signature of the Registry;
- the Registry state/checkpoint and entry payload.

TLS or transport encryption alone does not authenticate Registry authority.

### 7.2 Freshness

The contract freezes a two-part freshness rule:

1. the Reader or verifier shall require an independently authenticated
   Registry checkpoint or freshness evidence that is newer than or equal to
   the evidence needed for this exact request;
2. valid cryptographic signature of an old or stale checkpoint shall not make
   that checkpoint fresh.

Revision number, timestamp, insertion order and Provider source state shall not
be freshness evidence.

### 7.3 Required outcomes

| Registry condition | Frozen outcome |
|---|---|
| Exact active entry, authenticated fresh checkpoint, exact binding | Verification may continue |
| Missing exact entry | `NOT_FOUND` or `MISSING_ENTRY`; no fallback |
| Registry unavailable | `SOURCE_UNAVAILABLE` or `REGISTRY_UNAVAILABLE`; no fallback |
| Stale checkpoint or stale entry | `STALE_STATE` or `RECOVERY_REQUIRED`; no fallback |
| Rollback checkpoint lower than a known state | `STALE_STATE`; no state rewind |
| Fork or divergent checkpoints | `IDENTITY_CONFLICT` or `MANUAL_INTERVENTION` |
| Duplicate exact entry with exact payload | Idempotent exact replay only |
| Duplicate identity with changed payload | `IDENTITY_CONFLICT`; no overwrite or winner |
| Superseded exact publication | `SUPERSEDED_PUBLICATION`; not eligible |
| Revoked exact publication | `REVOKED_PUBLICATION`; not eligible |
| Registry/Ledger mismatch | `REGISTRY_LEDGER_MISMATCH` or `RECOVERY_REQUIRED` |

### 7.4 Reader eligibility

Formal Reader READY requires independent fresh Registry evidence, exact
Receipt verification, exact asset verification and no revocation, supersession,
recovery or conflict state.

**NOT_PROVEN:** formal Registry authentication, checkpoint persistence,
rollback/fork detection, freshness authority and independent delivery.

**DEFERRED:** registry database/service implementation and formal endpoint
authentication.

## 8. G04 - Receipt Replay / Revocation / Rotation

**Status:** `FROZEN_CONTRACT` / `NOT_PROVEN`

### 8.1 Exact replay

Replay recognition uses the exact pair:

```text
Receipt ID + canonical Receipt payload hash
```

Exact replay of the same Receipt and exact payload is idempotent and performs
no business mutation. Any changed Formula, Dataset, Revision, Publication,
asset, Issuer, Key, signature or signed lifecycle field under the same Receipt
ID is `IDENTITY_CONFLICT`.

The same Publication or Revision corrected after verification gets a new
opaque Revision and Publication identity and a new Receipt. Receipt replacement
is not a correction mechanism.

### 8.2 Lifecycle precedence

The frozen precedence, from strongest reader rejection to verification
continuation, is:

1. active explicit revocation;
2. supersession or replacement for exact old publication;
3. Issuer revocation;
4. Key revocation or rotation outside the active window;
5. unknown Issuer or unknown Key;
6. exact payload and signature valid;
7. fresh independent Registry and exact asset checks.

A valid old signature never overrides active revocation or supersession.
Revocation and supersession append separate lifecycle evidence; they do not
mutate or overwrite an earlier Receipt or asset.

### 8.3 Lifecycle matrix

| Receipt/Registry state | Key state | Exact replay | Reader eligibility |
|---|---|---|---|
| PUBLISHED, active, fresh | active | Exact replay accepted idempotently | Eligible only with exact asset/Registry checks |
| PUBLISHED | unknown key | Reject | Ineligible |
| PUBLISHED | expired key | Reject | Ineligible |
| PUBLISHED | revoked key | Reject | Ineligible |
| PUBLISHED | old key in overlap window | Signature may verify | Eligible only under frozen overlap and active lifecycle rules |
| PUBLISHED | old key after sunset | Reject | Ineligible |
| Publication revoked | active or old key | Reject | Ineligible |
| Issuer revoked | any key | Reject | Ineligible |
| SUPERSEDED by a new exact Revision | active old key | Reject exact old publication | Ineligible |
| Same Receipt ID, changed payload | same or changed key | `IDENTITY_CONFLICT` | Ineligible |
| Unknown Issuer | active or synthetic key | `UNKNOWN_ISSUER` | Ineligible |

The lifecycle term is normalized to `SUPERSEDED` in
external outcomes.

**NOT_PROVEN:** formal replay authority, formal signature revocation,
issuer/key revocation records and overlap/sunset evidence.

**DEFERRED:** formal revocation service, rotation operations and old-key
sunset policy deployment.

## 9. G05 - Registry / Ledger Partial Commit

**Status:** `FROZEN_CONTRACT` / `NOT_PROVEN`

### 9.1 Coordination model

Registry registration and Ledger confirmation are separate operations. There
is no proved atomic two-phase commit. The contract freezes outcome
classification only; it does not implement coordination or mutation.

### 9.2 Outcome matrix

| Asset state | Registry state | Ledger state | Frozen outcome | Reader eligibility | Current |
|---|---|---|---|---|---|
| Exact staged verified pair | Success | Success | PUBLISHED confirmation may proceed | Exact Revision only after independent final verification | Derived only from confirmed evidence |
| Exact staged verified pair | Success | Failure | `RECOVERY_REQUIRED` | Ineligible | No change |
| Exact pair missing or not confirmed | Failure | Success | `RECOVERY_REQUIRED` | Ineligible | No change |
| Exact pair missing or not confirmed | Failure | Failure | `RECOVERY_REQUIRED` or `READ_FAILURE` | Ineligible | No change |
| Both success | Stale Registry | Current Ledger | `STALE_STATE` or `RECOVERY_REQUIRED` | Ineligible | No change |
| Both success | Fresh Registry | Stale Ledger | `REGISTRY_LEDGER_MISMATCH` or `RECOVERY_REQUIRED` | Ineligible | No change |
| Immutable pair replaced or mixed | Any | Any | `IDENTITY_CONFLICT` or `MIXED_PAIR` | Ineligible | No change |
| Registry success after process crash | Unconfirmed restart state | Missing or incomplete | `RECOVERY_REQUIRED` | Ineligible | No change |
| Power-loss ambiguity | Unobserved | Unobserved | `RECOVERY_REQUIRED` | Ineligible | No change |
| Concurrent two-Writer success | Conflict or duplicate | Any | `CONCURRENT_WRITER_CONFLICT` or `IDENTITY_CONFLICT` | Ineligible | No change |
| Independent Registry, Ledger and asset evidence agree | Active, not revoked | Confirmed | Formal PUBLISHED may be recognized | Eligible through exact formal verification | Formula-specific Current may be derived |

The first row describes a possible final success only after formal independent
evidence, not after Registry or Ledger operation completion alone.

### 9.3 Recovery rules

An interrupted operation remains `RECOVERY_REQUIRED` unless independent
evidence proves all of:

- no publication registration occurred; or
- exact immutable assets exist and are complete;
- Registry final state is independently authenticated;
- Ledger final state is independently replayable;
- no stale, conflicting or mixed evidence remains;
- no concurrent Writer remains active.

A lock, process exit, Journal row or missing Ledger record alone is not proof
of no publication or of safe retry. A lock without confirming independent
Registry/Ledger/asset evidence cannot be treated as safe to retry.

No automatic pointer switch, no automatic asset fallback and no automatic
retry may occur when final state is ambiguous.

### 9.4 Partial-commit authority

The Ledger shall not promote a missing or mismatched asset to PUBLISHED.
The Registry shall not promote a Ledger-only or asset-less entry to PUBLISHED.
The Reader shall not derive READY from either partial side.

**NOT_PROVEN:** exclusive Writer exclusion, atomic asset/Registry/Ledger
coordination, crash/power-loss recovery, independent reconciliation and formal
final-state observation.

**DEFERRED:** crash-recovery implementation, Ledger mutation, Current mutation,
publication adapter and formal coordination implementation.

## 10. Cross-Contract Consistency Matrix

| Contract | Issuer | Registry | Receipt | Ledger | Current | Reader |
|---|---|---|---|---|---|---|
| G01 role separation | Owns formal signing trust | Owns independent publication entry | Binds signer and publication | Audit and formula selection history only | Derived only | Verifies, never mutates |
| G02 key governance | Controls recognized Key IDs and revocation | Must accept only governed Issuer/Key evidence | Payload includes Issuer/Key evidence | No key authority | No key authority | Rejects unknown/expired/revoked |
| G03 freshness | No effect on checkpoint freshness | Supplies authenticated fresh state | Replay cannot override stale Registry | Cannot freshen stale evidence | No stale derivation | Fails closed |
| G04 replay/lifecycle | Revokes/rotates Issuer and Key | Appends supersession/revocation | Exact ID/payload replay; conflict otherwise | Records confirmed lifecycle evidence | Does not infer lifecycle | Rejects revoked/superseded |
| G05 partial commit | Signs only after confirmed evidence | May succeed or fail independently | Cannot establish success alone | May succeed or fail independently | No success or switch on ambiguity | No READY on ambiguity |

Required consistency rules:

1. The Receipt, Registry, Manifest and SQLite shall agree on Formula, Dataset,
   Revision, Publication, source, hashes, lengths and product schema.
2. The Ledger shall agree on Formula, Dataset, Revision, Publication,
   Manifest and SQLite identities where it contains a publication commit.
3. Current shall be derived only from a confirmed Ledger sequence that is
   independently matched to the exact verified Receipt/Registry/asset evidence.
4. Current shall never be an independent writer, mutable pointer authority or
   fallback source.
5. The Reader shall not report READY from synthetic evidence, a Manifest-only
   assertion, a Ledger-only commit, a Provider PUBLISHED_RECEIPT or stale
   Registry evidence.
6. The pure existing contracts may be reused only under a separate authorized
   synthetic or formal implementation boundary. Reuse does not convert them
   into formal authority.

## 11. NOT_PROVEN Register

The following remain NOT_PROVEN by this freeze:

- formal Publication Authority identity;
- formal exclusive Writer;
- formal Issuer credential and key custody;
- cryptographic Receipt signature verification profile;
- independent formal Registry trust;
- Registry authentication and append-only durability;
- Registry freshness and rollback/fork authority;
- formal revocation and key rotation;
- immutable asset replacement exclusion;
- formal two-phase or atomic partial-commit coordination;
- Ledger and power-loss durability;
- independently observed crash/final-state recovery;
- formal production asset publication;
- production Reader formal READY;
- Formula Index and physical Current cutover.

## 12. DEFERRED Register

The following remain DEFERRED and require separate authorization:

- formal service or native/local-host publication adapter;
- real key generation or certificate issuance;
- real Registry database or service;
- formal asset publication;
- formal Ledger mutation;
- formal Current mutation;
- crash-recovery implementation;
- production Reader integration;
- Formula Workspace integration;
- UI cutover;
- remote catalog or download capability;
- asset installation;
- formal independent review and implementation authorization.

## 13. Scope Boundary and Stop Conditions

This contract freeze modifies no source or test and authorizes no implementation
entry.

It shall stop or fail closed if a future unit:

- creates an issuer or registry;
- generates or imports a key;
- publishes or registers a formal asset;
- mutates Ledger or Current;
- modifies the production Reader;
- enables the Formula Workspace or UI;
- changes the existing synthetic Issuer or synthetic SHA-256 classification;
- executes formal Publication;
- performs P3/Fingerprint work;
- claims formal authority from synthetic or test success.

The freeze itself permits no formal implementation, formal publication,
production integration or P3 execution.

## 14. Final Freeze Conclusion

G01-G05 are now frozen as technical pre-authorization contracts. Their
proposed future implementation and formal acceptance evidence remain unresolved
and are recorded above.

```text
CONTRACT_FROZEN
IMPLEMENTATION_NOT_AUTHORIZED
FORMAL_PUBLICATION_AUTHORITY_NOT_PROVEN
PRODUCTION_INTEGRATION_NOT_AUTHORIZED
```
