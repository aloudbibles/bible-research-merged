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
- HEAD: `adc205416e9f5ab58f2ed9019fb46b75dcc0725b`
- Initial worktree: clean
- Initial tracked and untracked status: no entries
- Initial staged and unstaged name status: no entries

Contract-freeze lineage is present in the current HEAD:

- `e079c8194f66d670c68c005490e4fd1074a0d1d3`
- `adc205416e9f5ab58f2ed9019fb46b75dcc0725b`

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

### 6.1 Synthetic Signature Profile V1

The selected minimum synthetic and future-browser-verifiable profile is:

```text
algorithm: ECDSA
curve: P-256
hash: SHA-256
encoding: raw DER ECDSA signature is not the canonical envelope
profileVersion: BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-V1
```

The repository already provides browser `WebCrypto` SHA-256 and no additional
Ed25519 package is required for P-256. P-256 is selected for portable
`crypto.subtle` verification and because it requires no dependency migration.
Ed25519 remains outside this freeze. This profile is a contract selection,
not a formal key or formal Publication.

Signature bytes are the exact algorithm result returned by P-256 ECDSA
verification over the Signature Input. The profile requires ASN.1 DER ECDSA
signatures for the synthetic fixture representation. Raw-R/S signatures are
rejected. The profile name and exact domain separator prevent an ECDSA
signature over one contract from being accepted over another.

### 6.2 Canonical Signed Payload Contract V1

The canonical signed payload is a UTF-8 byte sequence produced from exactly
the following fields in this array order:

```text
receiptId
issuerId
keyId
signatureProfileVersion
receiptFormat
receiptVersion
formulaId
formulaExpression
datasetId
revisionId
revisionNumber
publicationId
parentRevisionId
supersedesRevisionId
sourceIdentity
preparedContentSha256
manifestSha256
sqliteSha256
manifestByteLength
sqliteByteLength
productSchemaId
schemaVersion
applicationId
userVersion
publicationStatus
publicationEvidenceMethod
publishedAt
```

Encoding rules:

1. Serialize the object as a JSON object with no leading or trailing whitespace,
   no line breaks and no insignificant whitespace.
2. Emit the field names and fields in the exact order above. RFC 8785/JCS-like
   lexicographic key sorting is not used; the signed format is the exact named
   order above.
3. Encode with UTF-8 without BOM.
4. String values shall be normalized to Unicode NFC before serialization.
   The canonical form shall not contain a UTF-16 surrogate.
5. String values shall use JSON double quotes. Escape only `"` and `\` with
   backslash and control characters U+0000 through U+001F using lowercase
   `\u` hexadecimal. Do not emit a literal BOM or non-character.
6. Opaque IDs and Evidence fields shall be non-empty strings after NFC.
   Whitespace shall not be trimmed as a content transformation. An all-space
   string is invalid; surrounding whitespace remains part of the value and is
   invalid unless separately governed.
7. SHA-256 fields shall be exactly 64 lowercase hexadecimal ASCII characters.
8. Integer fields (`revisionNumber`, `manifestByteLength`,
   `sqliteByteLength`, `schemaVersion`, `applicationId`, `userVersion`) shall
   be JSON numbers, positive where the governing contract requires positivity,
   and safe integers exactly representable in JavaScript. Never emit decimal
   points, exponents, `-0`, strings or `null`.
9. `parentRevisionId`, `supersedesRevisionId` and `formulaExpression` are the
   nullable fields. A null relationship or absent expression is encoded as JSON
   `null`; an identified relationship or present expression is a non-empty NFC
   string.
10. `publicationStatus` shall be exactly `PUBLISHED`. `productSchemaId` shall
    be exactly `BRMFutureThemeChainProductSQLite`.
11. `receiptFormat` shall be exactly
    `BRMFutureThemeChainPublicationReceipt`; `receiptVersion` shall be the
    integer `1`.
12. `formulaExpression` is nullable. It shall encode JSON `null` when absent
    and, when present, the exact opaque formula expression string from the
    existing two accepted Formula IDs. Unknown or new expression text is
    `SCHEMA_MISMATCH`.
13. `publicationEvidenceMethod` shall be exactly
    `ISOLATED_SQLJS_REOPEN_VERIFIED_V1` for the existing synthetic profile.
    Formal implementation requires a separately approved formal evidence
    method and shall not silently reuse this synthetic value.
14. `publishedAt` is a display/evidence value, encoded as an RFC 3339 UTC
    timestamp with exact `Z` suffix only in signed payload fixtures. It is not
    a freshness authority and system time is never used to establish lifecycle
    eligibility.

Unknown fields are rejected rather than ignored. Duplicate JSON object member
names are rejected before decoding, including duplicate names that differ only
by escaped spelling. Escaped Unicode spellings that decode to an otherwise
allowed character are accepted only if the decoded canonical serialization
would reproduce NFC direct JSON characters. A field's numeric type and exact
name are required. Input not equal to the canonical byte representation is
`NONCANONICAL_SIGNED_PAYLOAD`.

### 6.3 Signature Domain Separation and Signature Input

The Signature Input is:

```text
ASCII("BRM-FUTURE-THEME-CHAIN-RECEIPT-SIGNATURE-V1\0")
+ UINT32_BE(canonicalPayloadByteLength)
+ canonicalPayloadBytes
```

The length is the exact byte length of the canonical UTF-8 payload, represented
as an unsigned four-byte big-endian integer. Payload lengths above 0xFFFFFFFF
are invalid. No asset Manifest or SQLite bytes are appended outside the signed
payload hashes and lengths.

The Signature Input version is the same string as
`BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-V1`. The Receipt
`signatureProfileVersion` is signed as a field and is also used to select the
algorithm, curve, hash and input domain.

### 6.4 Key Identity and Issuer Binding Contract V1

The formal Key ID is an opaque profile-qualified string:

```text
P256-SPKI-SHA256-<64 lowercase hexadecimal characters>
```

The 64-character suffix is SHA-256 over the exact DER SubjectPublicKeyInfo
bytes for the P-256 public key. DER encoding is not canonicalized by semantic
key conversion; the verifier shall use the independently provisioned trust
bundle value and reject key text embedded in Receipt, Manifest, Provider,
Ledger or asset bytes.

An Issuer record binds exactly:

```text
issuerId
keyId
publicKeySpkiDer
keyState
keyActivationEvidence
keySunsetEvidence
keyRevocationEvidence
issuerState
issuerRevocationEvidence
```

The Issuer ID and Key ID are exact opaque identities. A Key ID belongs to
exactly one Issuer in the independently provisioned Issuer trust root.
Cross-Issuer Key-ID reuse is `ISSUER_KEY_CONFLICT`. `issuerId` in the signed
payload shall equal the Issuer record selected by exact ID, and `keyId` shall
be present in that same Issuer record.

### 6.5 Verification Order

Every verifier shall execute and classify in this order:

1. Parse the received Receipt envelope and reject unknown or duplicate fields.
2. Verify `signatureProfileVersion` exactly
   `BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-V1`; otherwise
   `SIGNATURE_PROFILE_MISMATCH`.
3. Verify canonical payload reconstruction and canonical bytes; otherwise
   `NONCANONICAL_SIGNED_PAYLOAD`.
4. Resolve `issuerId` only against the independently provisioned approved
   Issuer trust root; otherwise `UNKNOWN_ISSUER`.
5. Resolve `keyId` only against the selected Issuer and independently
   provisioned Key record; otherwise `UNKNOWN_KEY_ID`.
6. Verify the algorithm, P-256 curve and DER signature form; otherwise
   `SIGNATURE_ALGORITHM_MISMATCH`.
7. Verify the P-256 ECDSA/SHA-256 signature over the exact Signature Input;
   otherwise `INVALID_SIGNATURE`.
8. Check issuer/key lifecycle and revocation evidence under G04; then execute
   independent Registry freshness and exact asset binding checks.

The classifications are distinct:

- `VALID_SIGNATURE`: cryptographic signature verification passed.
- `AUTHORIZED_ISSUER`: the Receipt Issuer and Key resolved to an independently
  approved, currently usable trust record.
- `ELIGIBLE_PUBLICATION`: all G02, G04, G03 and G05 gates passed and the exact
  publication may continue to the formal Reader eligibility decision.

None of `VALID_SIGNATURE`, `AUTHORIZED_ISSUER` or `ELIGIBLE_PUBLICATION`
implies another. `VALID_SIGNATURE` alone cannot bypass lifecycle or Registry
checks. `AUTHORIZED_ISSUER` alone cannot bypass freshness or revocation.
`ELIGIBLE_PUBLICATION` alone cannot be produced by synthetic evidence.

Frozen additional failure codes:

| Code | Meaning |
|---|---|
| `UNKNOWN_ISSUER` | Issuer ID absent from the approved independent trust root |
| `UNKNOWN_KEY_ID` | Key ID absent or not bound to the exact Issuer |
| `SIGNATURE_PROFILE_MISMATCH` | Receipt profile/version is unsupported |
| `SIGNATURE_ALGORITHM_MISMATCH` | Algorithm, curve or signature encoding differs |
| `NONCANONICAL_SIGNED_PAYLOAD` | Payload fields or bytes are non-canonical |
| `INVALID_SIGNATURE` | Cryptographic signature verification failed |
| `ISSUER_KEY_CONFLICT` | Key ID is bound to more than one Issuer |

**NOT_PROVEN:** formal key custody, formal trust-root distribution, formal
revocation evidence and formal P-256 acceptance by an approved external issuer.

**DEFERRED:** key generation, formal Issuer provisioning and formal trust
bundle deployment.

## 7. G03 - Registry Authentication & Freshness

**Status:** `FROZEN_CONTRACT` / `NOT_PROVEN`

### 7.1 Registry Freshness Model V1

The selected synthetic and pre-authorization freshness model is
`AUTHENTICATED_APPEND_ONLY_STATE_CHAIN`:

1. a formal Registry instance has one opaque `registryId`;
2. each state transition creates one signed checkpoint;
3. each checkpoint points to the exact previous checkpoint;
4. each checkpoint seals a complete exact content hash and sequence;
5. sequence numbers are positive safe integers and advance one per approved
   append;
6. the same Registry key must authenticate the checkpoint signature;
7. the independent Registry trust root supplies the approved `registryId`,
   checkpoint-signing Key ID and public trust material;
8. `previousCheckpointId` for sequence 1 is null; every later sequence is the
   exact preceding opaque `checkpointId`.

This model is selected instead of "revision maxima" or provider timestamps
because only a trusted append chain provides rollback/fork evidence. Revision
numbers are not monotonic Registry state. Ledger replay is not consulted for
Registry freshness.

### 7.2 Checkpoint Identity V1

Every Registry checkpoint contains exactly:

```text
checkpointFormat
checkpointProfileVersion
registryId
checkpointId
checkpointSequence
checkpointContentHash
previousCheckpointId
authenticationEvidence
registryEntrySnapshotHash
```

`checkpointFormat` shall be exactly
`BRMFutureThemeChainRegistryCheckpoint`; `checkpointProfileVersion` shall be
exactly `BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-P256-SHA256-V1`.

`checkpointContentHash` is lowercase SHA-256 over the canonical UTF-8 checkpoint
payload in exact field order, with no unknown or duplicate fields.
`authenticationEvidence` binds the Registry Key ID and P-256 signature or an
independently authorized equivalent key profile. `checkpointId` is opaque and
shall not be constructed from sequence or timestamp. It shall not equal a
Publication or Ledger identity. `registryEntrySnapshotHash` seals the exact
complete Registry entries represented by the checkpoint.

Registry checkpoint payload bytes use the same UTF-8, NFC, exact-field-order,
no-whitespace, integer, null, unknown-field and duplicate-field rules as G02,
except the field names above replace the Receipt field names. The domain
separator is:

```text
BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-V1\0
```

A Registry checkpoint signature shall use a P-256 Key ID bound in an
independently provisioned Registry trust root. It shall not use an Issuer Key
ID or trust material as the Registry signing key.

### 7.3 Checkpoint Ordering Contract

Checkpoints are compared only as follows:

1. exact equal `(registryId, checkpointId, checkpointSequence,
   checkpointContentHash, previousCheckpointId)` means exact replay;
2. exact equal sequence and exact same content hash but different
   `checkpointId` is a fork conflict;
3. exact same sequence and different content hash is `REGISTRY_FORK_CONFLICT`;
4. lower sequence than the independently retained trusted sequence lower bound
   is `STALE_STATE`;
5. greater sequence than an adjacent retained checkpoint is accepted only if
   every gap has an authenticated predecessor chain ending at the trusted
   lower bound;
6. a missing predecessor, broken previous reference or different previous
   checkpoint content hash is `REGISTRY_CHAIN_CONFLICT`;
7. sequence `n+1` with a previous reference to a checkpoint not established
   as the exact sequence `n` checkpoint is `REGISTRY_CHAIN_CONFLICT`.

No URL, Provider insertion position, Revision number, publication timestamp,
file modification time or Ledger sequence determines ordering.

### 7.4 Trusted Lower Bound and Latest State

The Reader/verifier obtains a trusted lower bound only from:

- an independently provisioned and authenticated Registry trust anchor;
- a separately authenticated prior checkpoint pinned by the application
  trust policy;
- or an immediately authenticated full current checkpoint chain whose state
  is verifiable without fallback.

The trusted lower bound is never the asset package, Provider response, Ledger
replay or the highest unverified sequence seen locally.

The latest trusted Checkpoint source is an independently authenticated
Registry response containing a complete chain to the trusted lower bound. A
direct "latest" boolean or provider-provided timestamp is not freshness
evidence. If the Reader has only one valid old signed checkpoint and cannot
independently confirm that no active newer checkpoint or revocation is
missing, it shall return `STALE_STATE` or `FRESHNESS_UNPROVABLE`, never READY.

### 7.5 Rollback, Fork and Offline Matrix

| Condition | Frozen outcome | Reader eligible | Retry/no-fallback |
|---|---|---|---|
| Exact active entry, authenticated fresh checkpoint, exact binding | Continue verification | Only after G02/G04/G05 pass | No fallback |
| Same sequence and exact content replay | `NONE` for exact idempotent replay | Eligible only if checkpoint also fresh | No mutation |
| Same sequence, same content, different checkpoint ID | `REGISTRY_FORK_CONFLICT` | Ineligible | No winner |
| Same sequence, different content | `REGISTRY_FORK_CONFLICT` | Ineligible | No winner |
| Lower than trusted sequence | `STALE_STATE` | Ineligible | No rewind |
| Higher sequence with complete authenticated chain | Continue; then apply entry/lifecycle checks | Only if exact entry and all gates pass | No skip |
| Missing exact entry in a trusted checkpoint | `MISSING_ENTRY` | Ineligible | No historical fallback |
| Registry unavailable | `REGISTRY_UNAVAILABLE` | Ineligible | Retry only a fresh independent source |
| Trusted checkpoint unavailable but cached old checkpoint valid | `FRESHNESS_UNPROVABLE` | Ineligible | No offline eligibility |
| Forked checkpoints from the same Registry ID | `REGISTRY_FORK_CONFLICT` | Ineligible | Manual intervention |
| Rollback to lower chain with valid signature | `STALE_STATE` | Ineligible | No state rewind |
| Registry/Ledger mismatch | `REGISTRY_LEDGER_MISMATCH` | Ineligible | Recovery required |
| Superseded exact publication | `SUPERSEDED_PUBLICATION` | Ineligible | No fallback |
| Revoked exact publication | `REVOKED_PUBLICATION` | Ineligible | No fallback |

Additional frozen failure codes:

| Code | Meaning |
|---|---|
| `FRESHNESS_UNPROVABLE` | A valid old checkpoint cannot prove current state |
| `REGISTRY_FORK_CONFLICT` | Same sequence or chain identity contains divergent content |
| `REGISTRY_CHAIN_CONFLICT` | Previous reference or sequence chain is missing or conflicting |
| `REGISTRY_UNAVAILABLE` | No independent authenticated source is reachable |
| `REGISTRY_KEY_MISMATCH` | Checkpoint signature profile/key is not the Registry trust root |

Offline operation is not a bypass: it may validate exact asset bytes and
complete syntax already loaded, but formal Receipt or publication eligibility
requires a sufficiently fresh independently authenticated checkpoint obtained
from the trust-approved source or a policy explicitly pinning the exact
checkpoint and proving no revocation/supersession interval is omitted. Mere
offline cache age, an old valid signature or a user claim that the state is
current is insufficient.

**NOT_PROVEN:** formal Registry authentication, checkpoint signing-key custody,
independently maintained trusted lower bounds, complete chain durability and
formal offline pinning policy.

**DEFERRED:** Registry database/service implementation, formal endpoint
authentication and formal offline trust policy deployment.

## 8. G04 - Receipt Replay / Revocation / Rotation

**Status:** `FROZEN_CONTRACT` / `NOT_PROVEN`

### 8.1 Lifecycle State Sources

Lifecycle evidence shall come only from independently authenticated Issuer
trust, Key lifecycle, Issuer revocation and Registry lifecycle records.
The following evidence values are mandatory before a lifecycle decision:

```text
issuerId
keyId
lifecycleStateVersion
keyActivatedAtCheckpoint
keySunsetAtCheckpoint
keyRevocationEvidence
issuerRevocationEvidence
publicationRevocationEvidence
rotationOverlapEvidence
```

State activation is based on an authenticated checkpoint or an independently
signed lifecycle record, never `publishedAt`, system wall clock, file
modification time or a Provider claim. A publication's signing-time relation
is checked against authenticated key activation/sunset evidence; it does not
cause key activation or revocation.

No system clock is trusted as self-proving evidence. Time may be used only as
a display field or as an ordering hint after an independently authenticated
sequence establishes both evidence order and applicability. If no active
authentic lifecycle checkpoint proves the required state, classify
`LIFECYCLE_STATE_UNPROVABLE`.

### 8.2 Lifecycle Definitions

- **Key Activation:** key is absent from unknown state and is placed into
  `ACTIVE` by an independently signed issuer/key lifecycle record and Registry-
  authenticated checkpoint.
- **Key Rotation:** a new Key ID is activated under the same Issuer. It does
  not rewrite or re-sign an existing Receipt.
- **Rotation Overlap:** overlap exists only if an authenticated Key lifecycle
  record explicitly gives both old and new keys an active interval with
  non-empty intersection. Within overlap, a new signature may use either active
  key for a distinct new Receipt only; old exact Receipt replay remains
  governed by its original key and publication lifecycle.
- **Key Sunset:** sunset starts only at the authenticated lifecycle sequence
  declared for the old Key ID. At sunset, no new or replayed old-key receipt
  is eligible for formal publication unless the separately authenticated
  policy explicitly excludes it.
- **Key Revocation:** an authenticated lifecycle record supersedes activation
  and overlap; revoked key evidence takes precedence over valid cryptography.
- **Issuer Revocation:** an authenticated issuer revocation applies to every
  associated key and Publication Receipt. It cannot be overridden by a new
  key or old checkpoint.
- **Publication Revocation:** an authenticated Registry record revokes the
  exact Publication/Receipt binding. It takes precedence over key/issuer state.
- **Historical Receipt:** a Receipt may be cryptographically valid and stable
  in an archive, but it is eligible only when an authenticated Registry state
  remains active and fresh and no applicable revocation, supersession or
  sunset rule rejects it.
- **Registry Conflict:** conflicting lifecycle or freshness evidence is
  terminal `IDENTITY_CONFLICT`, `REGISTRY_FORK_CONFLICT` or
  `RECOVERY_REQUIRED`.
- **Unknown Lifecycle State:** no proof of active, revoked or expired state is
  present: `LIFECYCLE_STATE_UNPROVABLE`.

### 8.3 Lifecycle Precedence

The precedence, from strongest rejection to verification continuation, is:

1. conflicting authenticated lifecycle evidence;
2. publication revocation;
3. issuer revocation;
4. key revocation;
5. key expired/sunset;
6. unknown key or unknown issuer;
7. unknown lifecycle state;
8. signature and canonical payload valid;
9. fresh independent Registry and exact asset checks.

A valid old signature never overrides revocation, supersession or sunset.

### 8.4 Exact Replay and Rotation

Replay identity is the exact pair `(receiptId, canonicalReceiptPayloadHash)`.
Exact replay is idempotent and performs no business mutation. Same
`receiptId` with a different payload, key, issuer, signed lifecycle field,
Formula, Dataset, Revision, Publication or asset field is
`IDENTITY_CONFLICT`.

The same corrected Publication or Revision shall receive a new opaque Revision
and Publication identity and a new Receipt. Key rotation shall not rewrite a
Receipt, and sunset shall not turn the old Key or old Receipt into a new active
authorization.

### 8.5 R01-R15 Receipt Lifecycle Matrix

| Scenario | Input | Required Evidence | Expected Decision | Failure Classification | Retry Policy | Reader Eligibility | No-Fallback Rule |
|---|---|---|---|---|---|---|---|
| R01 Active Key / Valid Receipt | Recognized Issuer, active Key, canonical valid Receipt, exact asset | Approved Issuer/Key trust, authenticated key activation, fresh exact Registry, exact Manifest/SQLite | Continue through Registry/asset gates | `NONE` only if all gates pass | Safe retry may re-read a fresh checkpoint | Eligible only if G02/G03/G05 and no revocation pass | No fallback to old key or asset |
| R02 Unknown Key | Valid Receipt with unknown or unbound Key ID | Independent Issuer/Key trust root | Reject | `UNKNOWN_KEY_ID` | Retry only after trust data is independently corrected | Ineligible | No key lookup by Provider or Ledger |
| R03 Expired Key | Receipt Key after authenticated sunset | Signed key lifecycle with activation and sunset | Reject replay or new use | `KEY_SUNSET` | Retry only with a distinct active-key Receipt | Ineligible | No `publishedAt` grace period |
| R04 Revoked Key | Key explicitly revoked; old Receipt otherwise valid | Independently authenticated Key revocation | Reject | `KEY_REVOKED` | No automatic retry | Ineligible | Revocation cannot be overridden by old Registry |
| R05 Revoked Issuer | Issuer revoked with associated active or old keys | Independently authenticated Issuer revocation | Reject every associated Receipt | `ISSUER_REVOKED` | No automatic retry | Ineligible | No new key implicit issuer clearance |
| R06 Revoked Publication | Exact Publication/Receipt has authenticated revocation | Publication revocation record plus Receipt/Registry identity | Reject | `REVOKED_PUBLICATION` | No exact replay eligibility retry | Ineligible | No current/old asset fallback |
| R07 Rotation Overlap | Old/new Key both explicitly active by authenticated overlap evidence | Exact overlap interval and active lifecycle records | Verify old/new only within explicit overlapping window | `ROTATION_CONFLICT` if evidence conflicts | Retry after authoritative lifecycle proof | Eligible only for exact Receipt and exact remaining gates | No implicit overlap or key rewrite |
| R08 Rotation Sunset | Old Key sunset record, new Key active | Authenticated sunset and active-key evidence | Reject old key for future use; no re-signing | `KEY_SUNSET` | Old Receipt may be checked only under R09; otherwise no retry | Ineligible for active publication | No reuse of old key |
| R09 Historical Receipt | Old cryptographically valid Receipt; exact historical assets | Complete historical Receipt, Registry/lifecycle state and revocation/supersession checks | Allow historical verification only, never present active eligibility | `NONE` for cryptographic/archive verification; active eligibility is separate | Re-read independent lifecycle state if unverified | Not Reader-ready merely by history; present active eligibility only after G03/G04/G05 | No historical asset in Current/READY |
| R10 Same Receipt Replay | Exact `(receiptId,payloadHash)` repeated | Exact Receipt, key, Registry and asset evidence | Idempotent exact replay | `NONE` | Safe exact re-read | Eligible only if all current gates pass | No mutation or alternate payload |
| R11 Same Receipt ID / Different Payload | Same Receipt ID with changed field | Both payload hashes and exact conflict evidence | Reject identity conflict | `IDENTITY_CONFLICT` | No correction retry | Ineligible | No repair/winner |
| R12 Registry State Newer Than Receipt | Fresh checkpoint includes supersession/revocation newer than Receipt | Authenticated registry chain, lifecycle entry and exact Receipt | Newer lifecycle supersedes historical Receipt | `SUPERSEDED_PUBLICATION` or `REVOKED_PUBLICATION` | Retry only exact successor after independent eligibility | Ineligible | No older receipt override |
| R13 Registry State Older Than Receipt | Only old checkpoint/old lifecycle evidence; alleged newer state absent | Complete authenticated chain or pinned freshness proof | Fail freshness closed | `STALE_STATE` or `FRESHNESS_UNPROVABLE` | Retry with independent fresh state | Ineligible | No Receipt to prove freshness |
| R14 Unknown Revocation State | Revocation source unavailable or unverifiable | Independent revocation evidence and Registry freshness | Fail closed | `LIFECYCLE_STATE_UNPROVABLE` | Retry after independent revocation state arrives | Ineligible | No assume-not-revoked |
| R15 Conflicting Key Lifecycle Evidence | Key active and revoked/sunset evidence conflict or Key bound to two Issuers | Complete independent lifecycle records and Issuer trust | Reject conflict | `IDENTITY_CONFLICT` or `ISSUER_KEY_CONFLICT` | Manual intervention only | Ineligible | No latest timestamp/winner fallback |

Additional frozen lifecycle failure codes:

| Code | Meaning |
|---|---|
| `KEY_SUNSET` | Key is outside its authenticated active interval |
| `KEY_REVOKED` | Key is covered by an authenticated revocation |
| `ISSUER_REVOKED` | Issuer is covered by an authenticated revocation |
| `ROTATION_CONFLICT` | Overlap or rotation evidence is missing or contradictory |
| `LIFECYCLE_STATE_UNPROVABLE` | Required active/revoked/sunset state cannot be proven |
| `KEY_EXPIRED` | Alias for a verifiably expired key with no separate sunset evidence |

### 8.6 Replay and Revocation Precedence

Registry state newer than a Receipt cannot be overridden by its old signature.
An old signed Receipt remains exact evidence but does not prove current
Publication eligibility. A valid historical signature is separate from active
Registry state and Reader eligibility. Key rotation never implicitly rewrites
old Receipt identity or payload.

**NOT_PROVEN:** formal replay authority, formal signature revocation,
Issuer/Key revocation records and overlap/sunset evidence.

**DEFERRED:** formal revocation service, rotation operations and old-Key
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
7. Issuer and Registry trust roots shall remain independently provisioned.
   A Receipt shall not introduce a Registry key, and a Registry checkpoint
   shall not introduce an Issuer key.
8. The signed Receipt field set and canonical byte rules shall be identical
   for all verifiers. The Receipt identity shall be the exact opaque
   `receiptId` plus canonical payload hash, not a filename or timestamp.
9. Registry checkpoint authentication shall select only the approved Registry
   trust root and Key ID. It shall not validate Issuer/Receipt lifecycle.
10. Registry freshness shall be proved before publication eligibility even if
    the Receipt signature is valid. Ledger replay shall not freshen a stale or
    unavailable Registry checkpoint.
11. A revocation or supersession in a newer authenticated Registry state shall
    reject any older Receipt. An old Receipt shall not overwrite a newer
    Registry lifecycle state.
12. Key rotation shall add or activate a governed new Key ID and shall never
    rewrite an old Receipt or implicitly authorize a new Payload.
13. Partial Registry/Ledger success shall not create READY, derived Current or
    formal PUBLISHED recognition.
14. No G01 or G05 contract change is required. G01 and G05 retain their prior
    frozen conclusions. No G01/G05 conflict was found that requires masking or
    expanding the G02-G04 correction.

Cross-contract findings:

```text
FINDING: NONE
G01/G05 MODIFIED: NO
G02-G04 CONTRACT CONFLICT: NONE
G02-G04 CAPABILITY CLAIM: SYNTHETIC_ONLY_CONTRACT
```

## 11. NOT_PROVEN Register

The following remain NOT_PROVEN by this freeze:

- formal Publication Authority identity;
- formal exclusive Writer;
- formal Issuer credential and key custody;
- formal cryptographic Receipt verification evidence;
- formal P-256 trust-root distribution and Registry signing-key custody;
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

| Gate | Contract verdict | Formal evidence verdict |
|---|---|---|
| G01 Issuer / Registry Trust Boundary | `FROZEN_CONTRACT` | `NOT_PROVEN` |
| G02 Signature & Key Governance | `FROZEN_CONTRACT` | `NOT_PROVEN` |
| G03 Registry Authentication & Freshness | `FROZEN_CONTRACT` | `NOT_PROVEN` |
| G04 Receipt Lifecycle | `FROZEN_CONTRACT` | `NOT_PROVEN` |
| G05 Registry / Ledger Partial Commit | `FROZEN_CONTRACT` | `NOT_PROVEN` |

The overall freeze is permitted because G02-G04 now provide deterministic
technical contracts and no contradiction with G01 or G05 was found. Formal
implementation, formal key custody, formal Registry provisioning, formal
revocation evidence and formal publication remain unproven.

```text
CONTRACT_FROZEN
IMPLEMENTATION_NOT_AUTHORIZED
FORMAL_PUBLICATION_AUTHORITY_NOT_PROVEN
PRODUCTION_INTEGRATION_NOT_AUTHORIZED
```
