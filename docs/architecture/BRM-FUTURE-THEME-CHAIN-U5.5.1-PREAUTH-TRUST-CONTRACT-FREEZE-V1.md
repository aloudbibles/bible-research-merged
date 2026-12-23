# BRM Future Theme Chain U5.5.1 Pre-Authorization Trust Contract Freeze V1

## 1. Status

**UNIT-U5.5.1-PREAUTH-CONTRACT-FREEZE**

**CORRECTIVE CONTRACT CONSISTENCY UNIT**
**UNIT-U5.5.1-PREAUTH-CRYPTO-CONSISTENCY-FIX**
**UNIT-U5.5.1-PREAUTH-FINAL-BLOCKER-CLOSEOUT**

Task type:

```text
ARCHITECTURE CONTRACT FREEZE ONLY
```

Final verdict (post D03/D08/D12 documentation correction; independent acceptance pending):

```text
CONTRACT_FREEZE_PENDING_INDEPENDENT_ACCEPTANCE
IMPLEMENTATION_NOT_AUTHORIZED
FORMAL_PUBLICATION_AUTHORITY_NOT_PROVEN
PRODUCTION_INTEGRATION_NOT_AUTHORIZED
```

This document freezes the G01-G05 technical trust contracts that precede any
future U5.5.1 implementation entry. It creates no issuer, registry, key,
receipt, ledger record or current relationship. It does not publish an asset,
modify the reader, modify the ledger or current implementation, or authorize
formal publication.

This corrective revision resolves CFX-01 (ECDSA signature encoding),
CFX-02 (registry checkpoint hash/signature self-reference), CFX-03
(G02/G03/G04 cross-contract consistency), and CFX-04 (final freeze
reassessment). This closeout additionally resolves U551-FIND-001 through
U551-FIND-003: canonical Registry Snapshot fields and hashing, independent
Checkpoint ID generation, and the authenticated Lifecycle Evidence Envelope.
It does not implement U5.5.1.

Status meanings:

- `DECIDED`: established by a repository decision or current pure contract.
- `FROZEN_CONTRACT`: a pre-authorization technical rule is frozen here.
- `NOT_PROVEN`: formal or independent evidence is absent.
- `DEFERRED`: separate authorization or a future unit is required.
- `SYNTHETIC_ONLY`: disposable evidence, never formal authority.

## 2. Repository Baseline

Repository evidence is recorded as a lineage rather than a claim that the Git HEAD remains fixed for every subsequent revision:

- Historical freeze commit: `adc205416e9f5ab58f2ed9019fb46b75dcc0725b`.
- Contract closeout commit: `6b19bad2167aabcb53ec596d057fab97f5efaf1a`.
- Crypto consistency commit: `668cd0729e926677f8fd7536b838a8265f5339ea`.
- Final blocker closeout commit: `5acf8db74f6c1c10398af5071c5ae1aeb40f4c3d`.
- The independent D03/D08/D12 acceptance report observed branch `working/unit-u5-publication-authority`, HEAD `5acf8db74f6c1c10398af5071c5ae1aeb40f4c3d`, and a modified, unstaged target document after manual replacement.

These are **historical observations**, not assertions about the HEAD or worktree at the time this revised file is later installed or committed. The installer/reviewer must record the actual branch, HEAD, staged/unstaged state and exact changed-file set independently. This document itself does not perform Git operations.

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
Algorithm: ECDSA
Curve: P-256 (secp256r1)
Hash: SHA-256
Signature Encoding: IEEE P1363 fixed-width r || s
Exact Signature Length: 64 bytes
r: unsigned big-endian integer in exactly 32 bytes
s: unsigned big-endian integer in exactly 32 bytes
Profile Version: BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-P1363-V1
```

P1363 fixed-width encoding is the sole canonical signature encoding for this
profile. WebCrypto P-256 ECDSA with `crypto.subtle.sign` / `verify` uses the
IEEE P1363 fixed-width `r || s` representation in the browsers/platform APIs
covered by this contract. It does not use ASN.1 DER as the canonical
envelope. DER signatures are therefore not accepted as P1363 input, and P1363
signatures are not parsed as DER.

For P-256:

1. `r` is the unsigned integer encoded as exactly 32 big-endian bytes.
2. `s` is the unsigned integer encoded as exactly 32 big-endian bytes.
3. Each integer shorter than 32 bytes in a mathematical encoding shall be
   left-padded with zero bytes.
4. The signature byte length shall be exactly 64 bytes.
5. Extra prefix bytes, trailing bytes, DER encodings, concatenated encodings
   and alternate curve encodings are rejected.
6. Format guessing, DER/P1363 probing and silent conversion are forbidden.
7. P-256, SHA-256 and P1363 shall be bound together by the
   `Signature Profile Version`; changing any component requires a new profile
   version and independent contract decision.

The repository's existing browser `WebCryptoSha256Provider` demonstrates
WebCrypto availability for SHA-256. It is not an ECDSA implementation and does
not prove formal key custody or formal verification. Ed25519 remains outside
this freeze. This profile is `SYNTHETIC_ONLY` and not a formal key or formal
Publication capability.

### 6.1.1 Synthetic Signature Encoding Contract V1

The synthetic future verification envelope shall use these exact properties:

| Property | Frozen value |
|---|---|
| Algorithm | `ECDSA` |
| Curve | P-256 / `secp256r1` |
| Hash | `SHA-256` |
| Signature Encoding | IEEE P1363 fixed-width `r || s` |
| Exact Signature Length | 64 bytes |
| Verification Input | Receipt domain separator + UINT32_BE length + canonical Receipt payload bytes |
| Profile Version | `BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-P1363-V1` |

The signature envelope contains the canonical signed payload and one exact
verification field outside that payload:

```text
signatureBytes
```

`signatureProfileVersion`, `issuerId` and `keyId` are exact fields within the
canonical Receipt payload and therefore are signed. They shall not appear only
as unsigned envelope metadata. The envelope shall contain no duplicate copies
of these fields.

These fields are verification metadata. They are not inferred from the
existing synthetic `issuerIdentity: "SYNTHETIC_ONLY"` field. The existing pure
[FutureThemeChainPublicationReceiptV1.ts](../../src/core/futureThemeChainPublicationReceipt/FutureThemeChainPublicationReceiptV1.ts)
contains no formal signature, formal Key ID or formal public-key binding and
remains synthetic. Future signed Receipt implementation shall add or wrap these
fields only under separate authorization; it shall not reinterpret the current
synthetic Receipt field as formal Issuer evidence.

Rejection conditions and classifications are frozen:

| Condition | Failure classification |
|---|---|
| Signature length not exactly 64 bytes | `SIGNATURE_LENGTH_INVALID` |
| DER, SPKI, PEM, ASN.1 or alternate encoding | `SIGNATURE_ENCODING_INVALID` |
| Prefix or trailing bytes | `SIGNATURE_ENCODING_INVALID` |
| Length correct but encoding or integer verification fails | `INVALID_SIGNATURE` |
| Unknown, duplicate or extra envelope field | `SCHEMA_MISMATCH` |
| Profile, curve or hash not exactly matched | `SIGNATURE_PROFILE_MISMATCH` |
| Different algorithm or curve | `SIGNATURE_ALGORITHM_MISMATCH` |

Cryptographic success is `VALID_SIGNATURE` only. It does not imply
`AUTHORIZED_ISSUER`, `ELIGIBLE_PUBLICATION`, Registry freshness or Reader
eligibility. Formal eligibility requires G02, G03, G04 and G05 to pass.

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

The exact Receipt profile is
`BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-P1363-V1`. The signed
`signatureProfileVersion` field shall select exactly ECDSA P-256, SHA-256 and
P1363 fixed-width encoding. The Receipt domain string
`BRM-FUTURE-THEME-CHAIN-RECEIPT-SIGNATURE-V1\0` is distinct from the Registry
domain. Neither domain may be used as the other's Signature Input.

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
   `BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-P1363-V1`; otherwise
   `SIGNATURE_PROFILE_MISMATCH`.
3. Verify canonical payload reconstruction and canonical bytes; otherwise
   `NONCANONICAL_SIGNED_PAYLOAD`.
4. Resolve `issuerId` only against the independently provisioned approved
   Issuer trust root; otherwise `UNKNOWN_ISSUER`.
5. Resolve `keyId` only against the selected Issuer and independently
   provisioned Key record; otherwise `UNKNOWN_KEY_ID`.
6. Verify the exact signature length (64 bytes), P-256 P1363 fixed-width
   encoding and absence of any prefix, suffix or DER wrapper; otherwise
   `SIGNATURE_LENGTH_INVALID`, `SIGNATURE_ENCODING_INVALID` or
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
| `SIGNATURE_LENGTH_INVALID` | Signature byte length is not exactly 64 |
| `SIGNATURE_ENCODING_INVALID` | DER or another encoding, prefix or trailing bytes were received |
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

### 7.1.1 Canonical Registry Snapshot V1

The Registry shall authenticate a complete, immutable snapshot rather than a
set of Provider-supplied rows or a timestamp-ranked view. The exact snapshot
object is `CanonicalRegistryEntrySnapshotV1`.

Every snapshot shall contain exactly these fields:

```text
snapshotFormat
snapshotVersion
registryId
checkpointSequence
entries
lifecycleEvidence
```

The exact values are:

- `snapshotFormat`: `BRMFutureThemeChainCanonicalRegistrySnapshot`
- `snapshotVersion`: integer `1`
- `registryId`: exact opaque Registry identity
- `checkpointSequence`: positive safe integer equal to the containing Checkpoint
- `entries`: ordered array of exact Registry Entry objects
- `lifecycleEvidence`: ordered array of exact Authenticated Lifecycle Evidence
  Envelope objects

An absent entry list or lifecycle list is represented by `[]`; neither field
may be null or omitted. Unknown fields, duplicate fields and extra fields are
rejected.

### 7.1.2 Registry Entry Fields

Each Registry Entry shall contain exactly:

```text
publicationId
receiptId
receiptCanonicalPayloadHash
formulaId
datasetId
revisionId
revisionNumber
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
publicationEvidenceMethod
publicationStatus
entryLifecycleState
publishedAt
```

All identity and evidence fields are non-empty NFC strings except:

- `revisionNumber`, `manifestByteLength`, `sqliteByteLength`, `schemaVersion`
  and `applicationId`, `userVersion`: positive safe integers where governed;
- `publishedAt`: RFC 3339 UTC display/evidence text; never freshness authority;
- `publicationStatus`: exactly `PUBLISHED`;
- `productSchemaId`: exactly `BRMFutureThemeChainProductSQLite`;
- `entryLifecycleState`: exactly `ACTIVE`, `SUPERSEDED` or `REVOKED`;
- `publicationEvidenceMethod`: exactly
  `ISOLATED_SQLJS_REOPEN_VERIFIED_V1` for the synthetic profile.

Any Registry Entry missing an exact field, using a duplicate field or
containing an unknown field is `SCHEMA_MISMATCH`. No row may omit asset hashes,
byte lengths, Product schema values or Lifecycle state.

### 7.1.3 Snapshot Deterministic Ordering

Snapshot arrays are sorted before canonical serialization:

1. sort `entries` by exact UTF-8 byte lexicographic tuple
   `(formulaId, datasetId, revisionId, revisionNumber, publicationId,
   receiptId, receiptCanonicalPayloadHash)`;
2. sort `lifecycleEvidence` by exact UTF-8 byte lexicographic tuple
   `(bindingCheckpointSequence, bindingCheckpointId,
   lifecycleEvidenceId, lifecycleEvidenceType, subjectType, subjectId)`;
3. compare UTF-8 bytes unsigned byte-by-byte; never compare locale, filenames,
   timestamps, Provider insertion order or JavaScript `localeCompare`;
4. duplicate tuple identities are forbidden:
   two entries with the same exact `publicationId` or receipt identity conflict;
   two lifecycle envelopes with the same `lifecycleEvidenceId` conflict;
5. output arrays contain no omitted, inferred or synthesized rows.

All snapshot strings are NFC. JSON strings use lowercase control escaping,
no leading/trailing whitespace and no insignificant whitespace. Integer fields
are JSON positive safe integers, and all 64-character SHA-256 fields are
lowercase hexadecimal ASCII.

### 7.1.4 Canonical Snapshot Bytes and Hash

The canonical Registry snapshot object uses the exact field names and array
order above, with field order in each Entry fixed to the 7.1.2 list and each
Lifecycle Envelope fixed to the G04 authenticated envelope list. It is encoded
as canonical UTF-8 JSON without BOM or formatting.

The exact snapshot hash is:

```text
registryEntrySnapshotHash =
SHA256(canonicalRegistrySnapshotBytes)
```

The snapshot hash range is exactly all `CanonicalRegistryEntrySnapshotV1`
bytes, including `snapshotFormat`, `snapshotVersion`, `registryId`,
`checkpointSequence`, every Entry object and every Lifecycle Envelope object.
It excludes no Entry field and excludes no Lifecycle field. It does not include
an external snapshot hash field, a timestamp chosen by the Provider, a
Checkpoint field or any signature. A byte/field/order/NFC/integer difference
changes the snapshot hash. Directory order and insertion order have no effect
only after the frozen deterministic sorts are applied.

This model is selected instead of "revision maxima" or provider timestamps
because only a trusted append chain provides rollback/fork evidence. Revision
numbers are not monotonic Registry state. Ledger replay is not consulted for
Registry freshness.

### 7.2 Checkpoint Identity V1

Every Registry checkpoint envelope contains exactly the following fields:

```text
checkpointFormat
checkpointProfileVersion
registryId
checkpointId
checkpointSequence
previousCheckpointId
registryEntrySnapshotHash
checkpointContentHash
authenticationEvidence
```

`checkpointFormat` shall be exactly
`BRMFutureThemeChainRegistryCheckpoint`; `checkpointProfileVersion` shall be
exactly `BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-P256-SHA256-P1363-V1`.
The profile binds ECDSA P-256, SHA-256 and P1363 fixed-width 64-byte
signatures. It shall never reuse the Receipt profile or domain.

#### 7.2.1 A. Checkpoint Core Payload

The exact fields participating in `checkpointContentHash` are:

```text
checkpointFormat
checkpointProfileVersion
registryId
checkpointId
checkpointSequence
previousCheckpointId
registryEntrySnapshotHash
```

This list is the **Checkpoint Core**. It excludes:

```text
checkpointContentHash
authenticationEvidence
```

`checkpointFormat` and `checkpointProfileVersion` are exact strings.
`registryId`, `checkpointId` and `previousCheckpointId` are opaque strings.
`checkpointSequence` is a positive safe integer. `previousCheckpointId` is
JSON `null` only for sequence 1 and shall be a non-empty exact checkpoint ID
for every later sequence. `registryEntrySnapshotHash` is exactly 64 lowercase
hexadecimal ASCII characters.

`checkpointId` is opaque and shall not be constructed from sequence or
timestamp. It shall not equal a Publication or Ledger identity.
`registryEntrySnapshotHash` seals the exact complete Registry entries
represented by the checkpoint.

`registryEntrySnapshotHash` shall equal SHA-256 over the exact canonical
Registry Snapshot bytes defined in 7.1.4. It shall not be a hash of
a Provider row subset, a Ledger replay, a file directory, a sorted filename
list or a timestamped output.

#### 7.2.2 B. Canonical Checkpoint Core Bytes

Canonical Checkpoint Core serialization shall use:

1. one JSON object;
2. exactly the seven field names above in the exact array order;
3. no leading/trailing whitespace, line break or insignificant whitespace;
4. UTF-8 bytes without BOM;
5. NFC-normalized Unicode strings with no surrogate or non-character;
6. JSON double-quote escaping only for `"` and `\`, with lowercase `\u` only
   for U+0000 through U+001F control characters;
7. positive safe-integer JSON number for `checkpointSequence`;
8. JSON `null` only for `previousCheckpointId` at sequence 1;
9. unknown or duplicate fields rejected before decoding;
10. no filename, timestamp, directory order or insertion-order substitution.

The exact canonical bytes are `canonicalCheckpointCoreBytes`.

#### 7.2.2.1 Checkpoint ID Generation V1

Checkpoint ID generation is independent of Checkpoint content and signature:

1. generate 32 cryptographically random bytes from an independently approved
   CSPRNG;
2. encode the bytes as lowercase RFC 4648 Base32 with no padding and no hidden
   separator;
3. set `checkpointId` to exactly
   `BRM-RC1-` + the 52-character lowercase alphabet string;
4. `checkpointId` shall not equal or be derived from `checkpointContentHash`,
   `registryEntrySnapshotHash`, canonical Checkpoint Core bytes, signature bytes,
   `previousCheckpointId`, `publishedAt`, `checkpointSequence`, a timestamp,
   filename or Ledger/Publication/Receipt identity;
5. the CSPRNG output, but no replayed hash or signature, is the sole entropy
   source for initial ID generation;
6. a generated collision with an existing `checkpointId` in the same
   `registryId` is `REGISTRY_FORK_CONFLICT`; do not truncate, rewrite or retry
   a request with the colliding ID;
7. Checkpoint ID construction shall not use any function whose input includes
   Checkpoint Hash or Authentication Evidence.

The independent ID rule eliminates the hash/signature self-reference: `checkpointId`
is chosen before content hashing, but is not computed from content, and neither
the Checkpoint Core Hash nor Signature Input may feed ID generation. Replacing
the snapshot or signature requires a new independently random Checkpoint ID
only as a distinct checkpoint; it shall not mutate or re-use an existing ID.

#### 7.2.3 C. Checkpoint Content Hash

```text
checkpointContentHash =
SHA256(canonicalCheckpointCoreBytes)
```

The result is exactly 64 lowercase hexadecimal ASCII characters. It shall not
contain or require `checkpointContentHash`, `authenticationEvidence`,
`signature` or any other non-Core field. A different encoded object, unknown
field, duplicate field or noncanonical integer/string/Unicode representation
shall fail as `NONCANONICAL_CHECKPOINT_PAYLOAD`.

#### 7.2.4 D. Checkpoint Signature Input

The exact signature input is:

```text
ASCII("BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-SIGNATURE-V1\0")
+ UINT32_BE(canonicalCheckpointCoreByteLength)
+ canonicalCheckpointCoreBytes
+ UINT32_BE(checkpointContentHashByteLength)
+ ASCII(checkpointContentHash)
```

`canonicalCheckpointCoreByteLength` is unsigned 32-bit big-endian and shall
fit 0xFFFFFFFF. `checkpointContentHashByteLength` is 64 because the
ASCII SHA-256 hex string is exactly 64 bytes in the signed layout. It is
explicitly length-prefixed; no full checkpoint object or
`authenticationEvidence` is signed. This layout eliminates hash/signature
self-reference.

#### 7.2.5 E. Authentication Evidence

`authenticationEvidence` shall contain exactly:

```text
registryKeyId
signatureProfileVersion
signatureBytes
registryTrustRootId
```

It binds only the independently provisioned Registry trust root. The
`registryKeyId` shall resolve only in that root and shall never be an Issuer
Key ID. `signatureProfileVersion` shall exactly equal
`BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-P256-SHA256-P1363-V1`.
`signatureBytes` shall be exactly 64 P1363 bytes; DER is rejected.
`registryTrustRootId` shall identify the independent Registry trust root used
for verification.

Authentication Evidence is not signed as a field and shall not participate in
Core Hash or Signature Input. A signature in Authentication Evidence may be
verified only by the Registry trust root and cannot verify an Issuer Receipt.

#### 7.2.6 Checkpoint Verification Order

Every Registry checkpoint verifier shall execute and classify in this order:

1. Parse the Checkpoint envelope and reject unknown or duplicate fields.
2. Validate the exact Checkpoint field set and types.
3. Validate canonical Core encoding and reject noncanonical bytes.
4. Recompute `SHA256(canonicalCheckpointCoreBytes)`.
5. Compare the recomputed value with `checkpointContentHash`.
6. Resolve `registryId` and `registryTrustRootId` only in the independent
   Registry trust root.
7. Resolve `registryKeyId` in that exact root and reject an Issuer Key ID.
8. Validate P1363 signature length and encoding exactly.
9. Verify the P-256 ECDSA/SHA-256 signature over the exact Signature Input.
10. Validate checkpoint sequence and `previousCheckpointId` against the exact
    chain.
11. Verify freshness against an independently authenticated source.
12. Verify the Registry Entry snapshot and exact Receipt/asset binding.

Any failure is fail closed. No fallback to an older checkpoint, Ledger replay,
Provider assertion or historical local cache is permitted. Ledger replay cannot
replace Registry authentication or freshness.

Frozen additional Registry failures:

| Code | Meaning |
|---|---|
| `NONCANONICAL_CHECKPOINT_PAYLOAD` | Field set or canonical Core bytes are invalid |
| `CHECKPOINT_HASH_MISMATCH` | Recomputed Core hash differs |
| `CHECKPOINT_SELF_REFERENCE` | Core Hash or Signature Input includes prohibited fields |
| `SIGNATURE_LENGTH_INVALID` | Registry signature is not exactly 64 bytes |
| `SIGNATURE_ENCODING_INVALID` | Registry signature is DER or otherwise non-P1363 |
| `REGISTRY_KEY_MISMATCH` | Registry Key ID or trust root is wrong |
| `INVALID_SIGNATURE` | Registry cryptographic signature verification failed |

### 7.2.7 D03/D12 Deterministic Binding Resolution and Failure Precedence V1

**Status: FROZEN_CONTRACT (documentation-only; not implemented or independently accepted).**
This contract applies to Lifecycle `bindingCheckpointId` / `bindingCheckpointSequence` and the exact `registryId`. A verifier shall evaluate each ordered step below and **return the first failing code**. It shall not continue to a lower-priority code, choose a different checkpoint, or infer a missing binding. The authenticated chain and its trusted lower bound must be obtained independently of the Lifecycle Envelope.

1. **Trust root and Registry namespace:** if the declared `registryId` does not match the independently selected approved Registry identity, return `REGISTRY_KEY_MISMATCH`. A cryptographically invalid checkpoint is rejected by the earlier §7.2.6 signature checks, not by binding classification.
2. **Authenticated fork evidence:** if two authenticated checkpoints conflict at the same `(registryId, checkpointSequence)` or one checkpoint identity has conflicting authenticated content, return `REGISTRY_FORK_CONFLICT`. This check precedes ordinary missing-ID or sequence errors when the conflicting evidence is available.
3. **Binding ID lookup:** if a complete independently authenticated chain is available but `bindingCheckpointId` is absent from it, return `REGISTRY_CHAIN_CONFLICT`. If the chain cannot be obtained or its completeness cannot be authenticated, return `FRESHNESS_UNPROVABLE`; absence must not be inferred from a partial response.
4. **Binding sequence:** if the resolved checkpoint's sequence differs from `bindingCheckpointSequence`, return `REGISTRY_CHAIN_CONFLICT`. A mismatch is not a fork unless independent conflicting checkpoint evidence satisfies step 2.
5. **Predecessor and chain:** if the checkpoint is not on the exact authenticated predecessor chain or a required previous reference is broken, return `REGISTRY_CHAIN_CONFLICT`.
6. **Checkpoint/snapshot integrity:** if the canonical snapshot bytes do not match the authenticated `registryEntrySnapshotHash`, return `CHECKPOINT_HASH_MISMATCH`; if the hash matches but the exact Lifecycle Envelope is absent or its binding fields differ from the authenticated snapshot member, return `MISSING_ENTRY`. No row may be synthesized or repaired.
7. **Proven rollback:** if the authenticated checkpoint sequence is below the independently retained trusted lower bound, return `STALE_STATE`.
8. **Freshness unproven:** if no independently authenticated latest-state or explicitly authorized pinning evidence establishes freshness, return `FRESHNESS_UNPROVABLE`. Do not call this `STALE_STATE` without proof of a lower-than-required sequence.
9. **Lifecycle eligibility:** only after steps 1-8 pass may G04 revocation, sunset, overlap and Receipt eligibility be evaluated. Any lifecycle failure returns its applicable G04 code; successful binding alone never yields formal READY.

The **first-failure rule** applies when multiple defects coexist. A trusted fork detected in step 2 outranks a broken chain, a known sequence mismatch outranks later freshness uncertainty, and a proven rollback outranks an unproven-current-state classification only after integrity and membership have passed. A missing independent Registry source is `REGISTRY_UNAVAILABLE` at source acquisition; if a source responds but cannot establish an authenticated complete chain, the binding result is `FRESHNESS_UNPROVABLE`. No fallback to Provider, Ledger, cached state, timestamps or Revision maxima is allowed.

| Scenario | Exact condition | Required code | Retry / no fallback |
|---|---|---|---|
| D03-A | Complete authenticated chain proves binding ID absent | `REGISTRY_CHAIN_CONFLICT` | Only new independent complete evidence; no inferred ID |
| D03-B | ID cannot be established as member of trusted chain | `REGISTRY_CHAIN_CONFLICT` if complete chain disproves membership; otherwise `FRESHNESS_UNPROVABLE` | Classification depends on explicit completeness proof, never guessing |
| D03-C | Resolved ID's sequence differs from binding sequence, no proven fork | `REGISTRY_CHAIN_CONFLICT` | No sequence-based replacement |
| D03-D | Authenticated checkpoint below retained trusted lower bound | `STALE_STATE` | No rewind |
| D03-E | Valid checkpoint but independent latest proof missing | `FRESHNESS_UNPROVABLE` | No offline old-checkpoint eligibility |
| D03-F | Authenticated same-sequence or identity fork | `REGISTRY_FORK_CONFLICT` | Manual intervention; no winner |
| D12-A | Correct ID, incorrect sequence | `REGISTRY_CHAIN_CONFLICT` | No ID replacement |
| D12-B | Correct sequence, wrong ID, no proven fork | `REGISTRY_CHAIN_CONFLICT` | No alternate ID selection |
| D12-C | Binding points to another Registry namespace | `REGISTRY_KEY_MISMATCH` | No cross-root key substitution |
| D12-D | Snapshot hash invalid; or hash valid but exact member absent | `CHECKPOINT_HASH_MISMATCH` in first case; `MISSING_ENTRY` in second | Hash validation precedes membership; no row repair |
| D12-E | Proven below lower bound | `STALE_STATE` | No cached fallback |
| D12-F | Proven fork | `REGISTRY_FORK_CONFLICT` | No fork winner |
| D12-G | Previous checkpoint reference broken without proven fork | `REGISTRY_CHAIN_CONFLICT` | No Ledger-based chain repair |

This section is the specific classification rule for D03 and D12. The broader alternatives in §§7.4-7.5, §8.1.4 and S31 remain descriptions of distinct conditions and **shall not override this ordered rule**.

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

### 8.1.1 Authenticated Lifecycle Evidence Envelope V1

Every Key activation, Key sunset, Key revocation, Issuer revocation,
Publication revocation and rotation-overlap assertion shall use one exact
authenticated envelope:

```text
lifecycleEnvelopeFormat
lifecycleEnvelopeVersion
lifecycleEvidenceId
lifecycleEvidenceType
subjectType
subjectId
issuerId
keyId
registryId
bindingCheckpointId
bindingCheckpointSequence
previousLifecycleEvidenceId
lifecycleState
effectiveAtCheckpointId
effectiveAtCheckpointSequence
sunsetAtCheckpointId
sunsetAtCheckpointSequence
revocationEvidenceId
rotationOverlapEvidenceId
lifecycleEvidencePayloadHash
authenticationEvidence
```

The exact formats and values are:

- `lifecycleEnvelopeFormat`: `BRMFutureThemeChainAuthenticatedLifecycleEvidence`
- `lifecycleEnvelopeVersion`: integer `1`
- `lifecycleEvidenceId`: opaque, non-empty, exact independent evidence identity
- `lifecycleEvidenceType`: exactly `KEY_ACTIVATION`, `KEY_SUNSET`,
  `KEY_REVOCATION`, `ISSUER_REVOCATION`, `PUBLICATION_REVOCATION` or
  `ROTATION_OVERLAP`
- `subjectType`: exactly `ISSUER`, `ISSUER_KEY`, `REGISTRY`, `REGISTRY_KEY`
  or `PUBLICATION`
- `subjectId`: exact opaque identity of the lifecycle subject
- `issuerId`: exact Issuer identity or `null` for Registry-only lifecycle
- `keyId`: exact Key ID or `null` only for Issuer/Publication revocation
- `registryId`: exact Registry identity
- `bindingCheckpointId`: exact authenticated Registry Checkpoint that records
  this lifecycle state
- `bindingCheckpointSequence`: exact positive safe integer of that Checkpoint
- `previousLifecycleEvidenceId`: exact prior envelope ID or `null` for the
  first evidence of the exact subject
- `lifecycleState`: exactly `ACTIVE`, `SUNSET`, `REVOKED`, `OVERLAP` or
  `NOT_PROVEN`
- `effectiveAtCheckpointId` / `effectiveAtCheckpointSequence`: exact start
  binding or `null` pair for unknown/not-yet-active evidence
- `sunsetAtCheckpointId` / `sunsetAtCheckpointSequence`: exact sunset binding
  or `null` pair
- `revocationEvidenceId`: exact opaque evidence identity or `null`
- `rotationOverlapEvidenceId`: exact opaque evidence identity or `null`
- `lifecycleEvidencePayloadHash`: exactly SHA-256 over canonical Lifecycle Core
- `authenticationEvidence`: exact authentication object defined below

No field may be omitted. A `null` pair is allowed only for a field that has no
start/sunset binding. Null is not an alternative to a required opaque evidence
identity for `KEY_REVOCATION`, `ISSUER_REVOCATION` or
`PUBLICATION_REVOCATION`. Unknown fields and duplicate fields are rejected.

### 8.1.2 Lifecycle Core and Canonical Bytes

The Lifecycle Core excludes `lifecycleEvidencePayloadHash` and
`authenticationEvidence`. It is exactly:

```text
lifecycleEnvelopeFormat
lifecycleEnvelopeVersion
lifecycleEvidenceId
lifecycleEvidenceType
subjectType
subjectId
issuerId
keyId
registryId
bindingCheckpointId
bindingCheckpointSequence
previousLifecycleEvidenceId
lifecycleState
effectiveAtCheckpointId
effectiveAtCheckpointSequence
sunsetAtCheckpointId
sunsetAtCheckpointSequence
revocationEvidenceId
rotationOverlapEvidenceId
```

Canonical Lifecycle bytes shall use exact named field order, canonical UTF-8,
no BOM or whitespace, NFC strings, exact JSON escaping, 64 lowercase SHA
fields where present, positive safe integers and null only as frozen above.
Unknown, duplicate, reordered and noncanonical input is
`NONCANONICAL_LIFECYCLE_PAYLOAD`.

The exact Lifecycle Payload Hash is:

```text
lifecycleEvidencePayloadHash =
SHA256(canonicalLifecycleCoreBytes)
```

It shall be exactly 64 lowercase hexadecimal ASCII characters. It binds the
Core fields but excludes its own hash field and Authentication Evidence.

### 8.1.3 Lifecycle Authentication Evidence

`authenticationEvidence` shall contain exactly:

```text
signerTrustRootId
signerId
signerKeyId
signatureProfileVersion
signatureBytes
```

- `signerTrustRootId`: exact independently provisioned Issuer or Registry trust
  root identity;
- `signerId`: exact Issuer or Registry identity bound to that trust root;
- `signerKeyId`: exact active or overlap-authorized signing Key ID in that root;
- `signatureProfileVersion`: exactly
  `BRM-FUTURE-THEME-CHAIN-SIGNATURE-P256-SHA256-P1363-V1` for Issuer lifecycle
  or `BRM-FUTURE-THEME-CHAIN-REGISTRY-CHECKPOINT-P256-SHA256-P1363-V1` for
  Registry lifecycle;
- `signatureBytes`: exactly 64 P1363 bytes.

Issuer lifecycle revocation shall be signed under the approved Issuer root.
Registry publication revocation and supersession shall be signed under the
approved Registry root and shall bind the exact `bindingCheckpointId`.
Authentication Evidence is not signed as an object field and shall not
participate in the Lifecycle Core or Payload Hash.

The Lifecycle Signature Input is:

```text
ASCII("BRM-FUTURE-THEME-CHAIN-LIFECYCLE-EVIDENCE-SIGNATURE-V1\0")
+ UINT32_BE(canonicalLifecycleCoreByteLength)
+ canonicalLifecycleCoreBytes
+ UINT32_BE(lifecycleEvidencePayloadHashByteLength)
+ ASCII(lifecycleEvidencePayloadHash)
```

The Payload Hash length is 64. No Lifecycle Envelope signature may sign or
recompute `bindingCheckpointId` from its own Signature or Payload Hash.

### 8.1.4 Lifecycle Verification and Binding Rules

Every verifier shall:

1. reject unknown or duplicate Lifecycle Envelope fields;
2. validate canonical Lifecycle Core bytes and recompute the Payload Hash;
3. verify the exact trust root and signer identity/key binding;
4. verify P1363 length/encoding and the Lifecycle Signature Input;
5. independently verify the exact `bindingCheckpointId` and sequence;
6. verify that the Registry snapshot contains this exact envelope and Lifecycle
   Event identity;
7. verify `previousLifecycleEvidenceId` against the exact predecessor for the
   subject, without timestamp or insertion-order substitution;
8. verify effective/sunset checkpoint ordering and exact overlap intervals;
9. apply lifecycle precedence in 8.3.

Lifecycle evidence shall be valid only for the exact authenticated Checkpoint
that binds it. If the binding Checkpoint is stale, absent, forked or cannot be
replayed, apply the exact ordered classification in §7.2.7 (D03/D12),
not a discretionary choice between `FRESHNESS_UNPROVABLE` and
`REGISTRY_CHAIN_CONFLICT`.
No wall clock, publishedAt, file time or Provider timestamp establishes
activation or revocation.

### 8.1.5 D08 Registry Checkpoint Construction Epoch and Key-State Revalidation V1

**Status: FROZEN_CONTRACT (documentation-only; formal Writer exclusion and durable confirmation NOT_PROVEN).**
A construction epoch is an isolated, non-reusable attempt identified by `constructionEpochId` (opaque, independently generated). It binds exactly one `registryId`, `registryTrustRootId`, `checkpointId`, `checkpointSequence`, `previousCheckpointId`, `registryKeyId` and authenticated `keyStateVersion`. These are frozen at construction start. The epoch is a future coordination contract, **not** a new field in the already frozen Checkpoint Core or Lifecycle Envelope and not a claim that the repository implements an exclusive lock.

Three authenticated observations are mandatory:

1. **START:** before constructing the snapshot, capture the exact Registry key identity, key-state version, active/overlap/sunset/revocation status, trusted checkpoint lower bound and independent freshness evidence as `constructionStartKeySnapshot`. Failure to obtain authoritative evidence is `LIFECYCLE_STATE_UNPROVABLE`; an unavailable independent Registry source is `REGISTRY_UNAVAILABLE`.
2. **SIGN:** immediately before signing, obtain a fresh `signingKeySnapshot` from the same independent trust source and compare its `registryId`, root, Key ID and key-state version with START. The signer cannot silently change. An explicitly authenticated overlap may permit the *same originally selected key* only while it remains active and unrevoked. A changed version or uncertain overlap requires stopping and independently revalidating the epoch; it never authorizes switching keys within the same checkpoint. Sunset is `KEY_SUNSET`; key revocation is `KEY_REVOKED`; contradictory overlap is `ROTATION_CONFLICT`.
3. **FINAL:** immediately before final Registry/Ledger/asset confirmation, obtain `finalConfirmationKeySnapshot` and independently revalidate the selected key, checkpoint identity, lifecycle chain, current revocation/sunset state and the exclusive Writer/final-state evidence. A revocation that became applicable after signing rejects confirmation (`KEY_REVOKED`); a sunset rejects (`KEY_SUNSET`). An unprovable current state returns `LIFECYCLE_STATE_UNPROVABLE`; source unavailable returns `REGISTRY_UNAVAILABLE`. A partial or ambiguous publication/Writer outcome returns `RECOVERY_REQUIRED` under G05. No successful signature can override FINAL.

**Single precedence authority:** §8.3 governs all lifecycle failure classification, including a construction epoch. There is no separate D08 precedence list. First classify **conflicting authenticated lifecycle evidence** as `ROTATION_CONFLICT` when it concerns rotation/overlap or as `IDENTITY_CONFLICT` for another contradictory subject identity; this takes precedence over publication, issuer and key revocation when contradictory authenticated evidence actually exists. Otherwise apply §8.3 in order: publication revocation (`REVOKED_PUBLICATION`), issuer revocation (`ISSUER_REVOKED`), key revocation (`KEY_REVOKED`), key sunset (`KEY_SUNSET`), unknown identity, then unprovable state (`LIFECYCLE_STATE_UNPROVABLE`). An unreachable Registry source is `REGISTRY_UNAVAILABLE` at acquisition; an unresolved Writer or partial final-publication state is `RECOVERY_REQUIRED` under G05 after the lifecycle classification. Return the **first applicable code** in this ordered evaluation. A valid authenticated revocation is not treated as a conflict merely because an older ACTIVE record exists; the newer applicable revocation supersedes the old state. No timestamp-based tie-break or discretionary code choice is allowed.

A key-state version change that is fully authenticated and still proves the *same selected key* active and eligible at SIGN and FINAL may continue **only** if independent authenticated policy explicitly authorizes the applicable rotation-overlap interval. If the key-state version changes but the same key remains ACTIVE and there is **no explicit overlap authorization**, abort the epoch with exactly `ROTATION_CONFLICT` (unless an earlier §8.3 condition applies). If the changed version cannot be independently authenticated, return `LIFECYCLE_STATE_UNPROVABLE` instead; if the source is unreachable, return `REGISTRY_UNAVAILABLE`. This rule applies at SIGN and FINAL and prohibits a discretionary generic abort without a failure code. No automatic retry, silent re-sign, new-key substitution, re-use of the same `checkpointId`, or pointer switch is permitted. A restart uses a new `constructionEpochId` and a newly generated independent Checkpoint ID; previously observed partial publication must first be independently reconciled. Concurrent Writers or unverifiable exclusive ownership require `CONCURRENT_WRITER_CONFLICT` when conflict is proved or `RECOVERY_REQUIRED` when final state is ambiguous.

| Scenario | Decision / exact code | Retry and no-fallback |
|---|---|---|
| D08-A Same key ACTIVE at START/SIGN/FINAL, all fresh | Continue (`NONE` at this gate only) | Other gates still required |
| D08-B Authenticated rotation overlap before SIGN | Continue only if original key explicitly remains active throughout and overlap policy is authenticated; otherwise `ROTATION_CONFLICT` (subject to §8.3 higher priority) | No automatic key substitution |
| D08-C Original key sunset before SIGN | Reject `KEY_SUNSET` | New epoch, new ID, separately authorized key |
| D08-D Original key revoked before SIGN | Reject `KEY_REVOKED` | No exact replay/re-sign |
| D08-E Key revoked after SIGN but before FINAL | Reject `KEY_REVOKED` | No publication confirmation |
| D08-F Contradictory authenticated rotation and checkpoint lifecycle | Reject `ROTATION_CONFLICT` as the §8.3 conflicting-evidence priority | Manual authoritative reconciliation |
| D08-G Fresh key lifecycle unavailable | `REGISTRY_UNAVAILABLE` if source unreachable; otherwise `LIFECYCLE_STATE_UNPROVABLE` if state not provable | No assume-active; new independent evidence required |
| D08-H Attempt to switch keys within same checkpoint | Reject `IDENTITY_CONFLICT` | Start a distinct epoch/checkpoint only after reconciliation |

**Additional D08 version-change acceptance case:** START version `v1`, SIGN or FINAL version `v2`, same Key ID still ACTIVE, no authenticated overlap permission: `ROTATION_CONFLICT`, abort and require a new epoch/Checkpoint ID only after independent reconciliation. If the same input also contains contradictory authenticated lifecycle evidence, the §8.3 conflict classification is evaluated first. If a newer valid revocation simply supersedes an older ACTIVE state without contradictory evidence, use the applicable revocation code instead. These cases are future contract acceptance specifications, not executed tests.

These classifications govern the construction boundary only. They do not grant production mutation, formal exclusive Writer capability, or atomic Registry/Ledger publication.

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

Issuer Key lifecycle and Registry Key lifecycle are independent:

- Issuer rotation activates/revokes/sunsets `issuerId` / Issuer `keyId` values
  and applies to Receipt signatures.
- Registry rotation activates/revokes/sunsets `registryId` /
  Registry `registryKeyId` values and applies to Checkpoint signatures.
- The two lifecycles may have overlap but are not interchangeable.
- An Issuer revocation cannot be canceled by an old Registry checkpoint.
- A valid old Receipt does not bypass a newer authenticated revocation or
  supersession state.
- Receipt replay must recheck the independent latest Registry and lifecycle
  evidence; cryptographic replay and an old signature cannot bypass it.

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
15. Receipt and Checkpoint signatures have separate profiles and separate domain
    separators: Receipt `...RECEIPT-SIGNATURE-V1\0`, Registry
    `...REGISTRY-CHECKPOINT-SIGNATURE-V1\0`.
16. Both profiles use P-256/SHA-256/P1363, but the P1363 encoding is not
    interchangeable with DER and neither profile accepts the other's signature.
17. Issuer and Registry trust roots are independent. A Registry Key ID may not
    replace an Issuer Key ID, and an Issuer Key ID may not authenticate a
    Checkpoint.
18. Receipt replay shall recheck Registry freshness and revocation; replay shall
    not carry forward an old lifecycle or old Registry winner.
19. Registry rotation is constrained to authenticated Checkpoint and Key
    lifecycle evidence; it does not revoke Issuer Keys or Receipts without an
    independent Issuer/Publication revocation record.
20. Registry freshness shall require an independent latest source or
    authenticated pinning policy. A timestamp, Ledger replay or cache age cannot
    prove freshness.
21. Issuer revocation or publication revocation shall take precedence over
    cryptographically valid old Receipt/Registry evidence.
22. Registry/Ledger partial commit, stale evidence or replay ambiguity shall
    remain fail closed. The synthetic Reader shall never infer production READY.

Cross-contract findings:

```text
FINDING: U551-FIND-001/U551-FIND-002/U551-FIND-003 CLOSED
G01/G05 MODIFIED: NO
G02-G04 CONTRACT CONFLICT: NONE
G01-G05 CONTRACT CAPABILITY: FROZEN_PREAUTHORIZATION_CONTRACT
G01-G05 CAPABILITY CLAIM: SYNTHETIC_ONLY_CONTRACT
```

### 10.1 CFX-03 Cross-Contract Findings

The 12 required cross-contract checks are resolved as follows:

| ID | Finding |
|---|---|
| CFX03-01 | Receipt and Registry domains differ and the canonical payload/range differs; neither is reused. |
| CFX03-02 | Issuer and Registry trust roots are independently provisioned and verified. |
| CFX03-03 | The signed Issuer profile and Registry checkpoint profile carry independent profile versions and encoding rules. |
| CFX03-04 | `issuerKeyId` and `registryKeyId` are separate namespaces/bindings; substitution is rejected. |
| CFX03-05 | `checkpointContentHash` hashes only Core and excludes itself, Authentication Evidence and Signature. |
| CFX03-06 | Registry Signature Input excludes Authentication Evidence and Signature and is not a hash/signature cycle. |
| CFX03-07 | Freshness requires independent authenticated current-chain or trust-policy evidence. |
| CFX03-08 | Key rotation replaces/activates governed Key IDs only inside the matching Issuer or Registry lifecycle. |
| CFX03-09 | Issuer or publication revocation is separate and takes precedence over old signatures/checkpoints. |
| CFX03-10 | Receipt replay re-verifies current Registry/lifecycle/asset gates and cannot bypass revocation. |
| CFX03-11 | Registry/Ledger partial commit remains `RECOVERY_REQUIRED` or a rejection; no fallback or winner. |
| CFX03-12 | Synthetic verification cannot produce formal Reader READY or formal publication eligibility. |

### 10.1.1 U551-FIND-001 through U551-FIND-003 Closeout

The three synthetic closeout blockers are resolved in contract-only evidence:

| Finding | Required closeout | Frozen resolution |
|---|---|---|
| `U551-FIND-001` | Complete Canonical Registry Snapshot fields, deterministic sort, canonical bytes and SHA-256 range | 7.1.1 through 7.1.4 freeze the exact snapshot, Entry and Lifecycle arrays, UTF-8 byte sort, canonical JSON and exact snapshot-hash input. |
| `U551-FIND-002` | Independent Checkpoint ID generation without Hash/signature self-reference | 7.2.2.1 freezes a 32-byte CSPRNG ID with lowercase 52-character Base32 and forbids ID derivation from any Checkpoint, Snapshot, Hash or Signature value. |
| `U551-FIND-003` | Authenticated Lifecycle Evidence Envelope, canonical fields, signature, Checkpoint binding and revocation/rotation states | 8.1.1 through 8.1.4 freeze the exact envelope/core, P-256 P1363 signature input, independent trust-root authentication, exact Checkpoint binding and activation/sunset/revocation precedence. |

The closeout has no implementation, issuer, registry, key, publication or
formal evidence outcome. It changes only technical contract completeness.

### 10.2 S01-S18 Future Synthetic Negative Acceptance Matrix

These scenarios are future synthetic validation specifications. They have not
been executed and do not establish implementation or formal capability.

| ID | Input | Expected Result | Failure Classification | Required Evidence | No-Fallback Rule |
|---|---|---|---|---|---|
| S01 | Valid P1363 P-256 receipt, exact canonical payload and active key | Continue to independent Issuer/Registry/asset/lifecycle gates | `VALID_SIGNATURE` only; final eligibility separate | Profile, canonical payload bytes, 64-byte signature and trusted Key record | Signature success cannot bypass other gates |
| S02 | DER Receipt signature | Reject envelope before cryptographic verification | `SIGNATURE_ENCODING_INVALID` | Exact DER bytes and expected P1363 rejection evidence | No DER/P1363 conversion or probing |
| S03 | P1363 signature of length 63 or 65 bytes | Reject | `SIGNATURE_LENGTH_INVALID` | Exact received length and 64-byte requirement | No padding/trimming or format guess |
| S04 | P-384 or ECDSA signature/Key on P-256 profile | Reject curve mismatch | `SIGNATURE_ALGORITHM_MISMATCH` | Profile, Key, curve and signature metadata | No semantic curve substitution |
| S05 | Valid P-256 signature produced with SHA-384 or an incorrect hash profile | Reject | `SIGNATURE_PROFILE_MISMATCH` | Profile and actual hash result evidence | No hash selection fallback |
| S06 | Unsupported signature profile string | Reject | `SIGNATURE_PROFILE_MISMATCH` | Exact profile comparison evidence | No older profile acceptance |
| S07 | Valid signature over noncanonical bytes or reordered/escaped payload | Reject | `NONCANONICAL_SIGNED_PAYLOAD` | Canonical and received byte hashes | No canonicalization before comparing input |
| S08 | Checkpoint Core recomputation differs from `checkpointContentHash` | Reject | `CHECKPOINT_HASH_MISMATCH` | Canonical Core bytes and both hash values | No old hash or ledger fallback |
| S09 | `checkpointContentHash` or Signature depends on `authenticationEvidence`/itself | Reject | `CHECKPOINT_SELF_REFERENCE` | Core and Signature Input byte traces | No self-hash/signature cycle |
| S10 | Valid Core/Hash but signature mismatch or wrong signature | Reject | `INVALID_SIGNATURE` | 64-byte signature and exact Signature Input trace | No signature reuse across domains |
| S11 | Checkpoint signed with unknown/wrong Registry Key ID | Reject | `UNKNOWN_KEY_ID` or `REGISTRY_KEY_MISMATCH` | Independent Registry trust-root lookup | No Issuer Key lookup fallback |
| S12 | Valid Receipt signature submitted as a Registry signature | Reject | `INVALID_SIGNATURE` or `REGISTRY_KEY_MISMATCH` | Profile/domain/key mismatch evidence | No domain or key substitution |
| S13 | Valid Registry signature submitted as a Receipt signature | Reject | `INVALID_SIGNATURE` or `UNKNOWN_KEY_ID` | Receipt profile/domain/key mismatch evidence | No cross-purpose signature reuse |
| S14 | Conflicting `previousCheckpointId`, sequence or forked checkpoint | Reject | `REGISTRY_CHAIN_CONFLICT` or `REGISTRY_FORK_CONFLICT` | Exact chain and checkpoint identities | No winner, timestamp or revision fallback |
| S15 | Fully valid old checkpoint with no independent newer-state proof | Reject fresh eligibility | `STALE_STATE` or `FRESHNESS_UNPROVABLE` | Trusted bound and independent freshness source | No offline cache or old checkpoint fallback |
| S16 | Revoked Issuer and cryptographically valid old Receipt | Reject current eligibility | `ISSUER_REVOKED` or `REVOKED_PUBLICATION` | Independent revocation/lifecycle and Registry evidence | No valid signature or old asset bypass |
| S17 | Registry success and Ledger failure, or equivalent partial commit | Reject; keep recovery state | `RECOVERY_REQUIRED` or `MIXED_PAIR` | Independent Registry/Ledger/asset observations | No retry, pointer switch or synthetic READY |
| S18 | Any synthetic fixture or synthetic signature passes | No formal READY or formal publication | `SYNTHETIC_ONLY` / no eligible formal state | Synthetic classification and evidence boundary | No Reader/Production/ formal authority cutover |

### 10.2.1 S19-S34 Future Synthetic Closeout Matrix

These scenarios validate only the future synthetic contracts. They have not
been executed and do not establish formal, implementation or publication
authority.

| ID | Input | Expected Result | Failure Classification | Required Evidence | No-Fallback Rule |
|---|---|---|---|---|---|
| S19 | Canonical Registry Snapshot with every frozen Entry and Lifecycle field | Snapshot canonicalization succeeds | `VALID_SNAPSHOT` only; formal eligibility separate | Exact snapshot bytes, Entry tuple order and Lifecycle tuple order | No inferred/omitted fields |
| S20 | Registry Snapshot missing one exact Entry field or Lifecycle field | Reject snapshot | `SCHEMA_MISMATCH` | Missing/unknown/duplicate field trace | No defaulting or repair |
| S21 | Identical snapshot entries reordered by Provider insertion or filename order | Canonical sort reproduces identical bytes and hash | `VALID_SNAPSHOT` / exact replay | Frozen byte sort and canonical snapshot bytes | Provider order never identity |
| S22 | Snapshot Entry tuple differs only by NFC/NFD, escaped character or integer encoding | Reject noncanonical input | `NONCANONICAL_SNAPSHOT` or `SCHEMA_MISMATCH` | Received and NFC canonical byte hashes | No Unicode/number normalization after signature |
| S23 | Snapshot hash changed because Entry, Lifecycle or field ordering changed | Checkpoint snapshot mismatch | `CHECKPOINT_HASH_MISMATCH` | Old/new canonical snapshot hashes and exact Checkpoint | No old snapshot fallback |
| S24 | Snapshot omits a revocation or supersession row | Reject exact registry state | `MISSING_ENTRY` or `REGISTRY_CHAIN_CONFLICT` | Complete snapshot and authenticated checkpoint chain | No Ledger/Provider row completion |
| S25 | Checkpoint ID equals or is SHA-256 of Checkpoint Core, snapshot or signature | Reject | `CHECKPOINT_SELF_REFERENCE` | Independent random-ID proof trace | No reconstructed or derived ID |
| S26 | Checkpoint ID has wrong prefix/length/Base32 alphabet or padding | Reject | `SCHEMA_MISMATCH` or `NONCANONICAL_CHECKPOINT_PAYLOAD` | Exact received ID bytes | No format guessing or padding |
| S27 | Same Checkpoint content is replayed with a new random Checkpoint ID | Fork conflict | `REGISTRY_FORK_CONFLICT` | Same sequence/core replay with divergent ID | No ID replacement winner |
| S28 | Two Lifecycle Events share one `lifecycleEvidenceId` with differing payload | Reject identity conflict | `IDENTITY_CONFLICT` | Exact envelope IDs and canonical payload hashes | No winner or timestamp fallback |
| S29 | Lifecycle Envelope omits signature, trust root, Checkpoint binding or canonical Payload Hash | Reject | `SCHEMA_MISMATCH` or `LIFECYCLE_STATE_UNPROVABLE` | Complete envelope field set | No partial lifecycle eligibility |
| S30 | Lifecycle DER signature or wrong Signature Profile/Key trust root | Reject authentication | `SIGNATURE_ENCODING_INVALID`, `SIGNATURE_PROFILE_MISMATCH` or `REGISTRY_KEY_MISMATCH` | 64-byte P1363 trace and trust-root lookup | No cross-domain/key substitution |
| S31 | Lifecycle Envelope is validly signed but bound to stale, absent or forked Checkpoint | Reject current eligibility | `STALE_STATE`, `FRESHNESS_UNPROVABLE` or `REGISTRY_FORK_CONFLICT` | Independent checkpoint chain and exact binding pair | No signed-envelope freshness override |
| S32 | Key activation, rotation overlap and new active Key evidence conflict | Reject | `ROTATION_CONFLICT` or `IDENTITY_CONFLICT` | Complete signed lifecycle chain and exact overlap interval | No implicit overlap or latest-time winner |
| S33 | Publication, Issuer or Key revocation conflicts with active valid Receipt/Checkpoint | Reject all affected current eligibility | `REVOKED_PUBLICATION`, `ISSUER_REVOKED` or `KEY_REVOKED` | Independent revocation envelope and fresh binding Checkpoint | Revocation/sunset precedence cannot be overridden |
| S34 | All snapshot, checkpoint, lifecycle, receipt, Registry, Ledger and asset evidence agree synthetically | Synthetic contract validation may pass | `SYNTHETIC_ONLY_VALIDATION_PASS` only | Complete synthetic evidence bundle | No formal Reader READY or formal publication authority |

### 10.3 D03/D08/D12 Deterministic Dependency Closeout (proposed, awaiting independent acceptance)

The ordered D03/D12 binding decision contract is §7.2.7; the D08 construction-epoch contract is §8.1.5. These additions resolve the previously reported missing decision rules at the **documentation design** level only. Independent acceptance of their completeness remains pending. No new implementation or formal authorization is implied.

## 11. NOT_PROVEN Register

The following remain NOT_PROVEN by this freeze:

- formal Publication Authority identity;
- formal exclusive Writer;
- formal Issuer credential and key custody;
- formal cryptographic Receipt verification evidence;
- formal P-256 trust-root distribution and Registry signing-key custody;
- formal P1363 interoperability, external verification and exact signature
  acceptance evidence;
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

CFX-04 reassesses the complete G01-G05 freeze after CFX-01, CFX-02 and CFX-03:

1. ECDSA P-256/SHA-256/P1363 encoding is unambiguous and 64 bytes exact.
2. Receipt and Registry signature domains are separate.
3. Checkpoint Core Hash excludes `checkpointContentHash`,
   `authenticationEvidence` and Signature.
4. Checkpoint Signature Input binds Core and Core Hash without a
   hash/signature cycle.
5. Canonical field order, UTF-8, NFC, integer and null rules are defined.
6. Proposed D03/D12 binding verification and D08 construction classifications are defined in §§7.2.7 and 8.1.5, pending independent acceptance.
7. G02/G03/G04 have no conflicting key lifecycle or profile rules.
8. G01/G05 role boundaries and partial-commit conclusions are unchanged.
9. S01-S18 are specified as future synthetic scenarios only and are not claims
   that tests have executed.
10. U551-FIND-001 freezes the full Canonical Registry Snapshot field set,
    sort, canonical bytes and SHA-256 range.
11. U551-FIND-002 freezes an independently CSPRNG-generated Checkpoint ID
    and rejects every Hash/signature-derived or timestamp-derived substitution.
12. U551-FIND-003 freezes the exact Authenticated Lifecycle Evidence Envelope,
    signature, Checkpoint binding and revocation/rotation precedence.

G01, G02 and G05 retain their prior contract-frozen findings. G03 and G04 now
contain proposed D03/D08/D12 deterministic closeout rules pending independent
acceptance. Their proposed future implementation and formal acceptance evidence remain unresolved
and are recorded above. S19-S34 are future synthetic closeout scenarios and
are not formal or independently executed evidence.

| Gate | Contract verdict | Formal evidence verdict |
|---|---|---|
| G01 Issuer / Registry Trust Boundary | `FROZEN_CONTRACT` | `NOT_PROVEN` |
| G02 Signature & Key Governance | `FROZEN_CONTRACT` | `NOT_PROVEN` |
| G03 Registry Authentication & Freshness | `PENDING_INDEPENDENT_ACCEPTANCE` | `NOT_PROVEN` |
| G04 Receipt Lifecycle | `PENDING_INDEPENDENT_ACCEPTANCE` | `NOT_PROVEN` |
| G05 Registry / Ledger Partial Commit | `FROZEN_CONTRACT` | `NOT_PROVEN` |

The original G01-G05 freeze was documented after U551-FIND-001 through U551-FIND-003. Subsequent independent dependency review identified D03, D08 and D12 decision-rule gaps. Sections 7.2.7 and 8.1.5 now propose exact rules for those gaps; their independent closeout has not yet been established.
Formal implementation, formal key custody, formal Registry provisioning,
formal revocation evidence and formal publication remain unproven.

```text
CONTRACT_FREEZE_PENDING_INDEPENDENT_ACCEPTANCE
IMPLEMENTATION_NOT_AUTHORIZED
FORMAL_PUBLICATION_AUTHORITY_NOT_PROVEN
PRODUCTION_INTEGRATION_NOT_AUTHORIZED
```
