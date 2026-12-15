# BRM Future Theme Chain U5 Product Schema & Publication Trust Boundary Decision V1

## Status

UNIT-U5.3 architecture decision.

This document defines the future product SQLite schema and the independent
Publication trust boundary. It does not create a product schema, create or
publish assets, change a database, write a Manifest or Receipt, append a Ledger
record, change the Formula Index, modify the Reader implementation, or authorize
production cutover.

## Final verdict

**DECIDED**

The future product database SHALL use a separate, opaque-identity Future Theme
Chain product schema, not the existing historical `reviewed_theme_*` schema and
not the disposable candidate schema.

The Future Theme Chain product Reader SHALL consume only an exact immutable
Revision pair that is independently vouched for by a formal Publication Receipt.
A Manifest SHALL bind exact pair bytes and SQLite metadata, but a Manifest alone
SHALL NOT establish formal Publication trust.

**PROPOSED**

The minimum next implementation unit is U5.3.1: freeze one synthetic product
schema version and one synthetic/locally supplied Publication Receipt verifier,
with no real asset registration or UI cutover.

**NOT_PROVEN**

Formal asset publication, independent multi-Writer exclusion, append-only
Ledger durability, Windows power-loss or crash recovery, source authenticity,
cryptographic Publication Receipt authentication, and Formula Index cutover
remain unproven.

**DEFERRED**

Formal production asset publication, real Publication authority wiring,
Ledger-authorized Current switching, mutable or derived physical Current
pointers, migration of historical assets, native or local-host publication
adapters, Formula workspace integration, shared UI cutover, and source
authentication beyond the publication boundary remain deferred.

## 1. Evidence and governing contracts

This decision is bounded by the following existing architecture evidence:

- `BRM-FUTURE-THEME-CHAIN-INPUT-CONTRACT-V1.md`, including the frozen UNIT-C
  envelope and `n+644` / `n+737` authority.
- `BRM-FUTURE-THEME-CHAIN-PERSISTENCE-CONTRACT-V1.md`, including the separate
  schema boundary, immutable Revision rule and Manifest binding.
- `BRM-FUTURE-THEME-CHAIN-PUBLICATION-ARCHITECTURE-DECISION-V1.md`, including
  immutable Revision, append-only Ledger/derived Current direction and
  formal-publication NO-GO.
- `BRM-FUTURE-THEME-CHAIN-PUBLICATION-RECOVERY-CONTRACT-V1.md`, including
  Publication identity, Manifest, Journal evidence boundaries and recovery
  fail-closed behavior.
- `BRM-FUTURE-THEME-CHAIN-LEDGER-FEASIBILITY-V1.md`, including proposed versus
  independently verified Ledger evidence.
- `BRM-FUTURE-THEME-CHAIN-LEDGER-CRASH-RECOVERY-V1.md`, including process-crash
  evidence and the explicit power-loss NOT-PROVEN boundary.
- `BRM-FUTURE-THEME-CHAIN-U5-READER-ARCHITECTURE-DECISION-V1.md`.
- `BRM-FUTURE-THEME-CHAIN-U5-PLATFORM-SNAPSHOT-PROVIDER-DECISION-V1.md`.
- `disposableCandidateSchema.ts`, as disposable evidence only.

The historical Mark/Luke v3 asset and schema are not inputs to this product
schema decision. Their data remains isolated.

## 2. Product schema direction

### 2.1 Separate Future product schema

**DECIDED**

The Future Theme Chain product SHALL use a dedicated SQLite application with a
new application identity, separate from:

- historical `reviewed_theme_*` tables;
- disposable Candidate SQLite;
- the existing Fingerprint and Scripture databases;
- any formula-neutral reuse of the historical theme-chain asset.

The schema SHALL contain one complete persisted normalized UNIT-C snapshot per
selected Revision. It SHALL not merge formulas or Datasets into historical rows.

The selected product header identity is:

```text
format: BRMFutureThemeChainProductSQLite
schemaVersion: 1
applicationId: 0x42544643
userVersion: 1
```

`0x42544643` is the opaque product application ID `BTFC` and is intentionally
different from the disposable candidate application ID
`0x42544432` (`BTD2`). The disposable candidate values SHALL NOT be promoted
to product authority.

The values above are the U5.3 decision for product-schema identity. They become
operationally effective only in an expressly authorized U5.3.1 implementation
and must be frozen by the implementation's schema, receipt and Reader
acceptance gates.

### 2.2 Schema versioning

**DECIDED**

Product SQLite identity has two distinct versions:

- `schemaVersion`: the product publication/package contract version;
- `PRAGMA user_version`: the SQLite schema implementation version.

For product schema V1 both values SHALL be `1`. The SQLite `application_id`
SHALL be `0x42544643`.

The package Manifest SHALL carry the same `schemaVersion`, `applicationId` and
`userVersion`. The Receipt SHALL carry the same values. Reader/Provider
verification SHALL require exact agreement.

Schema changes require a new explicitly frozen application identity or a future
accepted schema-version contract. U5.3.1 SHALL implement no migration and SHALL
not silently alter an existing candidate or historical database.

### 2.3 Complete UNIT-C mapping

**DECIDED**

The product read model SHALL be a complete persistence representation of the
validated and normalized UNIT-C V1 entities. The minimum table and ownership
mapping is:

| UNIT-C entity or field | Product representation |
|---|---|
| Formula | `future_theme_formula` |
| Dataset | `future_theme_dataset` |
| Revision | `future_theme_revision` |
| Member | `future_theme_member` |
| ChapterMember | `future_theme_chapter_member` |
| Chapter | `future_theme_chapter` |
| Step | `future_theme_step` |
| StepMember | `future_theme_step_member` |
| Anchor | `future_theme_anchor` |
| Transition | `future_theme_transition` |
| Note | `future_theme_note` |
| `formulaSpecific`, `nPlus644`, `nPlus737` and entity `*Specific` fields | frozen JSON text or typed governed JSON columns, normalized deterministically |
| `datasetSpecific`, `revisionSpecific` | Dataset or Revision JSON text |
| `sourceIdentity`, prepared content identity and publication metadata | dedicated immutable metadata tables or metadata records |

The formula table SHALL contain only the exact Formula ID and expression mapping
from UNIT-C:

```text
n+644 -> formula-translation-n-plus-644
n+737 -> formula-translation-n-plus-737
```

`n+755` SHALL have no table, row, column or accepted package representation.

The following ownership relationships are mandatory:

- exactly one Formula owns each Dataset;
- exactly one Dataset owns each Revision;
- each Member, Chapter, Step, StepMember, Anchor, Transition and Note belongs
  to exactly one selected Revision;
- Chapter and ChapterMember ownership belongs to the same Revision;
- Step and StepMember ownership belongs to the same Revision and Chapter;
- Anchor ownership belongs to the same Revision and StepMember;
- Transition endpoints belong to the same Revision;
- Dataset-scoped Notes have `chapterThemeId = NULL`;
- Chapter-scoped Notes have a valid Chapter identity in the same Revision;
- parent Revision, Supersedes and Chapter relationships are acyclic and
  same-Dataset/same-Revision where required.

The schema SHALL preserve display and normalized identity separately:

- opaque IDs establish identity;
- Formula expression and Revision number are display/validation values, not
  identity substitutes;
- Dataset code and title are not formula or identity inference;
- filenames, paths, modification times and directory names are not metadata
  authority;
- `*Specific` fields remain opaque only where UNIT-C defines them; they do not
  add identity inference.

No read model may be considered complete unless complete persisted rows are
read back and reconstructed into the exact normalized UNIT-C payload, preserving
canonical order and mutual exclusion of `notes` and `datasetNotes`.

### 2.4 Schema table and object surface

**DECIDED**

U5.3.1 may prototype only one explicitly frozen product schema V1. It SHALL
declare and verify the complete table, column, key, index and foreign-key
surface. Unknown extra tables, views, triggers or indexes SHALL be rejected
unless a later separately accepted schema contract expressly allows them.

The product schema SHALL NOT reuse or extend `reviewed_theme_*` tables and SHALL
NOT add formula data to historical assets.

The schema SHALL expose no publication, Ledger or mutable `current` authority
inside product business tables. If lifecycle metadata is persisted, it SHALL be
package/read metadata outside entity tables and SHALL remain subordinate to the
independent Publication Receipt.

### 2.5 Complete read-back requirements

**DECIDED**

Every product package read SHALL verify:

1. exact SQLite byte SHA-256;
2. exact SQLite byte length;
3. `application_id`;
4. `user_version`;
5. complete declared schema surface;
6. `PRAGMA integrity_check = ok`;
7. zero `PRAGMA foreign_key_check` violations;
8. exact Formula/Dataset/Revision/Publication/source metadata;
9. exactly one requested immutable Revision;
10. complete UNIT-C entity counts and relationships;
11. canonical normalized payload reconstruction;
12. canonical UNIT-C validation and deterministic normalization;
13. no Candidate, DRAFT or VALIDATED-only row accepted as product PUBLISHED.

Schema or business read-back failure is terminal for that read.

## 3. Independent Publication trust boundary

### 3.1 Trust-anchor ownership

**DECIDED**

The independent trust anchor SHALL be owned by the formal Publication
authority/registry, not by:

- the SQLite file;
- the Manifest;
- the Reader;
- presentation;
- the browser package URL;
- a Ledger record by itself;
- a file name or directory;
- revision-number ordering;
- modification time.

The Publication authority SHALL issue a `Publication Receipt` only after
independently reopening the exact final pair. The Reader SHALL accept a formal
Publication Receipt only as evidence supplied by the trusted registry/authority
boundary.

The Manifest and SQLite are integrity artifacts. The Receipt independently
binds those artifacts to a formal Publication identity.

The cryptographic or deployment authentication mechanism for a registry/receipt
issuer is **NOT_PROVEN**. U5.3.1 SHALL not claim real issuer authentication or
source authentication until an independently accepted mechanism exists.

### 3.2 Publication Receipt contract

**DECIDED**

The minimum `BRMFutureThemeChainPublicationReceiptV1` SHALL carry:

```text
receiptFormat
receiptVersion
receiptId
issuerIdentity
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
publicationEvidenceMethod
publishedAt
```

Required invariants:

- `receiptVersion` is `1`;
- Formula is exactly `n+644` or `n+737`;
- Dataset, Revision and Publication IDs are opaque and non-empty;
- exact normalized prepared-payload and SQLite hash values are lowercase
  64-character SHA-256 values;
- Manifest and SQLite byte lengths agree with the exact package bytes;
- `publicationStatus` is exactly `PUBLISHED`;
- `publicationEvidenceMethod` proves independent asset reopen and verification,
  not caller assertion;
- Formula, Dataset, Revision, source, schema and bytes are internally
  consistent;
- a Receipt and pair from different publications are a conflict.

The Receipt SHALL distinguish:

- exact receipt identity;
- exact package identity;
- exact content identity;
- formal published status;
- independent verification evidence.

The Receipt SHALL not infer a new Current. Formula-specific Current selection
remains a separate publication-lifecycle result derived only from confirmed
verified publications.

### 3.3 Immutable Manifest/SQLite binding

**DECIDED**

The package SHALL consist of one immutable Manifest and one exact SQLite byte
payload. The binding is:

```text
Publication Receipt
  -> Formula/Dataset/Revision/Publication identity
  -> exact Manifest SHA-256
  -> exact SQLite SHA-256
  -> exact SQLite application_id/user_version
  -> preparedContentSha256
```

The exact Manifest SHALL also bind:

- publication ID;
- Formula, Dataset and Revision IDs;
- Revision number;
- source identity;
- schema, application and user versions;
- exact SQLite SHA-256 and byte length;
- prepared/canonical payload SHA-256;
- `PUBLISHED` status.

The exact SQLite SHALL contain matching metadata. A mismatch between:

- Receipt and Manifest;
- Receipt and SQLite;
- Manifest and SQLite;
- prepared content hash and persisted normalized payload;
- schema header and package metadata;
- requested identity and selected Revision;

is terminal for the read.

The exact Manifest bytes SHALL be hashed, not parsed text. The exact SQLite
bytes SHALL be hashed before isolated reopening. Re-encoding, Unicode
normalization, line-ending normalization or text-only reread SHALL not alter
the compared identity.

### 3.4 Ledger relationship

**DECIDED**

The append-only Ledger and derived formula-specific Current remain
publication-selection evidence. They SHALL not replace the independent
Publication Receipt or package byte verification.

For a Ledger-derived Current, the order SHALL be:

```text
Ledger replay
  -> confirmed unique verified Publication commit
  -> independent Receipt lookup
  -> exact Manifest + SQLite lookup
  -> exact byte/schema/integrity/semantic verification
  -> Reader snapshot
```

A Ledger commit SHALL remain a proposed or unconfirmed commit until independent
evidence reopens the asset pair. Directory presence, record count, highest
sequence, Revision number or modification time SHALL not confirm Publication.

Forked, corrupt, incomplete or conflicting Ledger evidence SHALL produce
`RECOVERY_REQUIRED` or `MANUAL_INTERVENTION`; it SHALL not silently select a
different asset.

## 4. Reader trust integration

**DECIDED**

The Reader SHALL follow this trust pipeline:

```text
exact formula/dataset/revision/publication request
  -> trusted Publication Receipt lookup
  -> exact immutable Manifest resolution
  -> exact immutable SQLite resolution
  -> exact byte hash and length verification
  -> Manifest/Receipt/SQLite identity binding
  -> isolated SQL.js reopen
  -> header, integrity and foreign-key verification
  -> complete schema and semantic read-back
  -> UNIT-C validation and normalization
  -> Theme Chain presentation validation
  -> frozen immutable snapshot result
```

The Platform SHALL own asset location, exact receipt/Manifest/SQLite reads,
hash calculation, isolated reopening and read-only SQL.js lifecycle.

Application SHALL own request validation, trust orchestration, result
classification and presentation. Core SHALL define data contracts and pure
validation but SHALL not import filesystem or SQL APIs.

The Reader SHALL distinguish at least:

- `UNINITIALIZED`;
- `SELECTION_REQUIRED`;
- `NOT_FOUND`;
- `INVALID_REQUEST`;
- `INVALID_MANIFEST`;
- `HASH_MISMATCH`;
- `SCHEMA_MISMATCH`;
- `IDENTITY_CONFLICT`;
- `CORRUPT_SNAPSHOT`;
- `SOURCE_UNAVAILABLE`;
- `RECOVERY_REQUIRED`;
- `MANUAL_INTERVENTION`.

Candidate, DRAFT, VALIDATED, disposable, historical and synthetic-only sources
remain excluded from formal product reads.

One Platform Provider call SHALL establish one package receipt. It SHALL not
combine old and new Manifest/SQLite pairs or expose live mutable database
handles to presentation.

## 5. Minimum U5.3.1 implementation scope

**PROPOSED**

U5.3.1 SHALL be a bounded synthetic schema-and-trust implementation unit only.
It SHALL add no real asset, real Publication authority, UI cutover or mutation
capability.

### 5.1 Required implementation

U5.3.1 SHALL:

1. Freeze one product SQL schema V1 under a dedicated implementation file,
   with:
   - application ID `0x42544643`;
   - user/schema version `1`;
   - the complete UNIT-C mapping in Section 2;
   - exact foreign keys and ownership constraints;
   - strict schema-object verification.
2. Add one synthetic product package builder that:
   - consumes validated and normalized UNIT-C V1 input;
   - writes only to a disposable OS-temporary root;
   - creates complete candidate rows in one transaction;
   - verifies rollback for business-table failures;
   - exports and reopens exact isolated SQLite bytes.
3. Add a frozen synthetic `BRMFutureThemeChainPublicationReceiptV1` model and
   validator.
4. Add a read-only synthetic Snapshot Provider that accepts exact
   Formula/Dataset/Revision/Publication identities and returns one complete
   byte-verified package receipt.
5. Bind exact Manifest bytes, exact SQLite bytes, Receipt identities and hashes
   before isolated SQL.js reopening.
6. Reuse existing UNIT-C validation/normalization and presentation projection
   after complete read-back.
7. Expose the existing structured Reader outcomes without fallback.

### 5.2 Required tests

U5.3.1 SHALL include focused synthetic tests for:

- valid `n+644` and `n+737`;
- rejected `n+755`;
- product application ID and user/schema version;
- formula/Dataset/Revision mismatch;
- disposable candidate application ID rejection;
- historical `reviewed_theme_*` schema rejection;
- complete UNIT-C entity and relationship read-back;
- Manifest/SQLite hash mismatch;
- Receipt/Manifest mismatch;
- Receipt/SQLite mismatch;
- mixed package pair rejection;
- missing, duplicate and ambiguous requested Revision;
- foreign-key and integrity failure;
- extra schema objects;
- rollback for every business-table failure;
- exact reopened SQLite semantic equality;
- no Candidate, DRAFT or VALIDATED source exposure;
- no fallback after identity, hash or schema failure;
- source and publication authority separation;
- immutable snapshot output.

### 5.3 Acceptance gates

U5.3.1 SHALL pass only if:

- the product schema identity is exact and distinct from the candidate schema;
- every UNIT-C entity is mapped without loss or inferred identity;
- exact pair hashes and lengths pass;
- Receipt, Manifest and SQLite identities agree;
- the isolated reopened database passes all header, integrity and foreign-key
  checks;
- complete semantic read-back equals the normalized UNIT-C payload;
- no extra unknown schema object is accepted;
- no real asset or formal Publication lifecycle is written;
- no historical data is changed;
- no formal Ledger, Current, Formula Index or UI cutover is enabled.

The implementation SHALL stop for separate authorization if formal publication,
real issuer authentication, real asset registration, Ledger cutover or a native
or local-host provider is required.

## 6. Explicit not-proven and deferred risks

### NOT_PROVEN

- formal asset Publication safety;
- independent exclusive Writer exclusion outside the tested Node root;
- published Revision immutability under interruption;
- append-only Ledger power-loss durability;
- deterministic formal Ledger/Current selection under real platform semantics;
- process-crash to formal power-loss equivalence;
- cryptographic Receipt issuer/authentication;
- source authenticity or `VERIFIED_SOURCE_DATA`;
- real Formula Index cutover;
- browser production replacement behavior for immutable package URLs;
- real package transport and cache consistency.

### DEFERRED

- formal asset or product database publication;
- real Publication Receipt issuance and registry;
- Ledger-to-Product cutover;
- mutable or derived physical Current pointer;
- Windows Native or local-host adapter;
- real source import;
- Formula workspace integration;
- UI or presentation cutover;
- historical migration;
- source-attestation integration;
- formula or schema migration tooling.

### Remaining risks

- A Manifest-only design can prove exact bytes without proving formal
  Publication.
- A trusted Receipt lookup can become stale or disagree with package replacement
  unless exact hashes and immutable package URLs/paths are both enforced.
- A complete SQLite read may still differ from the original source if
  `preparedContentSha256` is not reconstructed and compared.
- A product schema that is byte or semantically distinct from the disposed
  candidate must remain isolated even when entity names match.
- Schema strictness can reject a valid future migration that was never
  separately authorized; such a migration is deferred, not repaired silently.
- `0x42544643` is a decision identity, not evidence of external asset
  registration or deployed compatibility.

## 7. Decision summary

| Topic | Decision |
|---|---|
| Product schema | DECIDED: separate future product SQLite |
| Product application ID | DECIDED: `0x42544643` |
| Product user/schema version | DECIDED: `1` |
| Candidate schema reuse | REJECTED |
| Historical v3 reuse | REJECTED |
| Complete UNIT-C mapping | DECIDED |
| Publication authority | DECIDED: formal independent Publication/registry boundary |
| Receipt | DECIDED: required independent structure and exact identity/hash binding |
| Manifest/SQLite binding | DECIDED: exact bidirectional package identity |
| Reader source | DECIDED: verified immutable Published pair plus trusted Receipt |
| Ledger role | DECIDED: selection evidence only, subordinate to asset verification |
| Formal publication | NOT_PROVEN; NO-GO |
| U5.3.1 scope | PROPOSED: synthetic-only schema and Receipt verification |
| UI / cutover | DEFERRED |
