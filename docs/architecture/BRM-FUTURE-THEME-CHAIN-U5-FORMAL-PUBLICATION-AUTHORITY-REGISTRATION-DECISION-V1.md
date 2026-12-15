# BRM Future Theme Chain U5 Formal Publication Authority & Product Asset Registration Decision V1

## 1. Purpose and Scope

**DECIDED**

This document defines the minimum safe architecture for formal Future Theme
Chain publication authority and immutable product asset registration. It is a
documentation-only decision boundary. It does not publish an asset, create a
registry, issue a production credential, implement cryptographic signing, add
reader behavior, modify Formula data or cut over the Formula Index.

The repository already has reusable non-production foundations:

- a pure Future Theme Chain publication identity and manifest model;
- a pure Publication receipt and synthetic issuer contract;
- append-only Ledger replay and derived-Current functions;
- disposable Journal and recovery evidence;
- a separate Future Theme Chain product schema;
- isolated in-memory product Snapshot verification;
- a read-only Reader boundary.

Those capabilities establish contracts and synthetic feasibility. They do not
collectively establish formal publication authority.

Status labels in this document have the same meaning as the governing U5
decisions:

- `DECIDED`: established by existing evidence or selected as the bounded
  architecture direction;
- `PROPOSED`: a later implementation contract or feasibility slice;
- `NOT_PROVEN`: not established as formal product authority;
- `DEFERRED`: outside this decision and requiring separate authorization.

## 2. Existing Repository Evidence

**DECIDED**

The governing evidence establishes the following boundaries.

- `BRM-FUTURE-THEME-CHAIN-PUBLICATION-ARCHITECTURE-DECISION-V1.md` recommends
  immutable revisions plus an append-only Ledger and derived Current, while
  classifying the current state as formal-publication NO-GO.
- `BRM-FUTURE-THEME-CHAIN-PUBLICATION-RECOVERY-CONTRACT-V1.md` separates
  Publication identity, Manifest, Journal evidence and recovery decisions.
  Core may validate transitions but cannot prove durable file or pointer state.
- `BRM-FUTURE-THEME-CHAIN-LEDGER-FEASIBILITY-V1.md` proves only a bounded
  disposable Ledger and logical replay/reopen model. Independent Writer safety,
  process-crash recovery and power-loss durability remain unproven.
- `BRM-FUTURE-THEME-CHAIN-LEDGER-CRASH-RECOVERY-V1.md` confirms process and
  power-loss limitations.
- `BRM-FUTURE-THEME-CHAIN-U5-PRODUCT-SCHEMA-PUBLICATION-TRUST-DECISION-V1.md`
  requires a formal independent Publication/registry boundary and a Receipt
  independent of Manifest and SQLite trust.
- `BRM-FUTURE-THEME-CHAIN-U5-READER-ARCHITECTURE-DECISION-V1.md` establishes
  exact immutable Revision-pair verification as the Reader source and rejects
  disposable sources as product fallback.
- `BRM-FUTURE-THEME-CHAIN-U5-PLATFORM-SNAPSHOT-PROVIDER-DECISION-V1.md`
  establishes an immutable-byte, read-only Snapshot Provider direction.
- The implemented synthetic `SYNTHETIC_ONLY` Receipt validates identity/hash/
  byte/schema bindings and isolated SQL.js read-back, but it is explicitly
  not a formal issuer.
- The actual Reader rejects a Provider `PUBLISHED_RECEIPT` source as
  non-independent evidence and retains no formal production READY path.

No repository component currently has exclusive, durable, independently
authenticated authority to register or publish a Future Revision.

## 3. Publication Authority Options

**NOT_PROVEN**

### OPTION-A: Controlled build-time publication

Advantages:

- simple, auditable pipeline;
- exact build inputs and exact output hashes;
- natural Manifest and Registry generation.

Disadvantages:

- build success is not independent authority;
- no demonstrated exclusive Writer or concurrent publication exclusion;
- no independently distributed issuer trust;
- no existing build-to-Registry publication lifecycle;
- crash and power-loss publication behavior remains unproven.

This is a plausible issuer host, not a complete authority.

### OPTION-B: Dedicated local publication service

Advantages:

- clear exclusive-Writer boundary;
- separate mutation lifecycle;
- possible independent credential and registry control.

Disadvantages:

- no existing service or product transport;
- platform compatibility and operator trust are undefined;
- it would add a new service/adapter beyond the repository evidence;
- crash recovery and publication transaction proof remain undefined.

This is not repository-supported authority today.

### OPTION-C: Ledger-backed formal publication authority

Advantages:

- append-only auditable Publication Commit history;
- immutable Revision and deterministic derived Current;
- strong separation of publication confirmation, Ledger record and current
  selection;
- explicit conflict and recovery evidence.

Disadvantages:

- Ledger replay proves only Ledger consistency;
- Ledger evidence remains subordinate to independently verified asset bytes;
- exclusive Writer, durable append, power-loss and crash guarantees remain
  unproven;
- the Ledger cannot by itself authenticate a Manifest or SQLite;
- no formal registry or issuer exists.

This is the minimum repository-aligned direction, but its formal authority
is not yet proven.

### OPTION-D: Another repository-supported authority

No existing Candidate, Manifest, Pointer, Provider, Journal, Ledger or
synthetic Receipt is an independent formal authority. An existing registry or
issuer also does not exist.

## 4. Selected Authority Direction

**PROPOSED**

The selected architecture direction is **OPTION-C: a separate, controlled
publication authority backed by immutable asset verification and an
append-only Ledger**.

The future authoritative process SHALL be owned by a formal Publication
authority boundary that performs, in order:

1. validate the complete Prepared Revision;
2. acquire an independently exclusive Writer lock;
3. create immutable Manifest and SQLite candidates;
4. verify exact candidate identities and bytes;
5. create or validate an independent Publication Receipt;
6. register the exact immutable asset pair and Receipt;
7. append a confirmed Publication Ledger record;
8. derive formula-specific Current from confirmed, replayable Ledger state;
9. publish final verification evidence.

The Publication authority, Receipt issuer, immutable asset registry and Reader
Provider must remain distinct trust roles. A Ledger record is confirmation
and selection evidence, not the issuer of the Receipt or evidence that the
asset appeared successfully.

**NOT_PROVEN**

No current component has this authority. The pure Core modules, synthetic
verifier and disposable scripts must not be interpreted as formal publication
authorization.

## 5. Receipt Issuer Contract

**DECIDED**

Formal Receipt issuance SHALL be owned by the formal Publication authority,
not by Manifest validation, SQLite verification, the Provider or the Reader.

`issuerIdentity` SHALL identify a distinct, recognized formal issuer.
`SYNTHETIC_ONLY` is synthetic evidence and SHALL never be accepted as a formal
issuer.

**PROPOSED**

A Receipt V1 SHALL contain at least:

- receipt format and version;
- Receipt identity;
- recognized issuer identity;
- Publication, Formula, Dataset and Revision identities;
- Revision number and lineage;
- source identity;
- exact prepared-content, Manifest and SQLite SHA-256 values;
- exact Manifest and SQLite byte lengths;
- Product Schema identity;
- immutable asset locator or registry reference;
- publication status;
- publication timestamp;
- formal evidence method and authority classification.

Issuance SHALL occur only after:

- the Prepared Revision is complete and validated;
- exact Manifest and SQLite bytes are verified;
- the Product SQLite passes schema, integrity, foreign-key and complete
  UNIT-C read-back checks;
- the Manifest and Receipt bind the same identities and hashes;
- the immutable asset registration is successful;
- recovery is not required;
- all mandatory publication and registry evidence is complete.

Receipt replacement is prohibited. A corrected or successor Revision SHALL
receive a new Publication and Receipt identity. Revocation or supersession
SHALL be represented as a separately authorized registry/Ledger lifecycle
action, never as silent Receipt replacement or byte mutation.

## 6. Independent Trust Anchor

**NOT_PROVEN**

The required future trust anchor SHALL be independent of:

- the Manifest;
- SQLite bytes;
- the Snapshot Provider;
- any mutable HTTP or filesystem pointer;
- Ledger replay alone;
- any Provider-controlled boolean.

The trusted anchor SHALL publish exact values for:

- recognized issuer authority;
- Publication identity;
- Formula, Dataset, Revision and Revision number;
- Manifest SHA-256 and byte length;
- SQLite SHA-256 and byte length;
- Product Schema and Product application identity;
- immutable asset locator or content address;
- receipt identity;
- Publication state.

**PROPOSED**

An authenticated immutable Publication catalog/registry is the preferred trust
anchor. Independently obtainable registry state SHALL be verifiable against
the formal Receipt and exact asset bytes. The catalog SHALL be immutable or
append-only; a revision of an entry SHALL not overwrite an earlier entry.

The repository cannot presently demonstrate cryptographic signer authority,
independent key distribution or registry authentication. Therefore no formal
receipt issuer or independent trust anchor is proven.

## 7. Product Asset Registry

**PROPOSED**

A future registry entry SHALL bind:

- Formula ID;
- Dataset ID;
- Revision ID;
- Revision number;
- Publication ID;
- Product Schema ID;
- Product Schema version;
- Manifest SHA-256;
- SQLite SHA-256;
- Manifest byte length;
- SQLite byte length;
- Receipt identity;
- Receipt authority classification;
- immutable asset locator;
- Publication state;
- supersession/current relationship as explicitly recorded, not inferred.

The entry SHALL not derive identity from URL, filename, directory enumeration,
file modification time, highest Revision number or registration insertion
order.

This document creates no actual registry and requires no registry implementation
now.

## 8. Immutable Asset Policy

**DECIDED**

The Manifest and SQLite SHALL be stored as an immutable Revision pair. Exact
bytes SHALL be identified by lowercase SHA-256 values and exact byte lengths.
Content-addressed storage or equivalently strong immutable locators are
preferred.

**PROPOSED**

The future policy SHALL require:

- no overwrite of an existing Publication ID or immutable byte pair;
- exact content verification before release;
- exact reopening and complete read-back before registration completion;
- stale cache rejection when locator or registry identity does not match exact
  expected hashes;
- fail-closed rejection of mixed Manifest/SQLite revisions;
- explicit identification of superseded assets;
- explicit missing-asset failure;
- atomic or non-destructive publication only after all relevant gates prove
  it safe.

Immutable HTTP URLs alone do not prove issuer authority or legal/operational
Publication. They are insufficient without independent registry and Receipt
trust.

## 9. Publication State Eligibility

**DECIDED**

Actual repository state names shall remain distinct:

- `Candidate`: raw or generated candidate bytes;
- `VALIDATED` / `Validated Candidate`: complete identity and content validation;
- `Prepared Revision`: normalized, persisted revision payload ready for
  future packaging;
- `PUBLISHED`: asset pair and formal Publication evidence are accepted;
- `SUPERSEDED`: an older Published Revision has an explicit successor;
- `Current`: the selected formula-specific Published Revision;
- `Recovered Current`: Current retained or re-established only after successful
  separate recovery authorization.

Eligibility SHALL follow these boundaries:

- a valid Candidate is not Published;
- a Validated Candidate is not Published;
- a Prepared Revision is not Published;
- a Ledger record is not automatically Published or Current;
- successful synthetic verification is not formal Publication;
- a synthetic `SYNTHETIC_ONLY` Receipt is not formal issuer evidence;
- a `PUBLISHED` Manifest or SQLite row alone is not formal authority.

**NOT_PROVEN**

Formal eligibility for product registration remains unproven until the future
authority, issuer, registry and asset durability gates pass.

## 10. Revision Selection

**DECIDED**

Future Revision selection SHALL be exact:

```text
Formula ID
+ Dataset ID
+ Revision ID
+ Publication ID
+ registry/Receipt identity
+ exact Manifest and SQLite hashes
```

Selection SHALL not use:

- highest Revision number;
- directory or Ledger record filename order;
- modification time;
- mutable pointer guesses;
- provider source booleans;
- fallback to another Publication after verification failure.

**PROPOSED**

The formula-specific Current view SHALL be derived only from confirmed Ledger
sequence and independently verified immutable asset evidence. A stale registry
entry, conflicting Current, missing Receipt, missing Revision or recovery
state SHALL fail closed.

The Reader shall not choose a different Revision after exact verification
fails.

## 11. Ledger Boundary

**DECIDED**

The Ledger can establish:

- append-only record ordering;
- record and previous-hash identity;
- Dataset/Formula/Operation/Publication binding;
- replay validity;
- deterministic latest-confirmed sequence selection;
- an explicit derived-Current result;
- conflict and replay failure classification.

The Ledger cannot establish:

- formal issuer authority;
- external asset authenticity;
- durable filesystem state;
- atomic file publication;
- power-loss or process-crash authority;
- a formal immutable registry;
- automatic formal Publication.

Ledger-derived Current SHALL remain subordinate to independently verified
Manifest, SQLite and Publication assets.

## 12. Recovery Boundary

**NOT_PROVEN**

The existing pure recovery model can classify interruption evidence and can
distinguish `SAFE_TO_RETRY`, `KEEP_CURRENT`, `RECOVERY_REQUIRED` and
`MANUAL_INTERVENTION`. Core cannot prove the underlying durable files or
pointer state.

Recovery guarantees are classified as follows:

- Identity and hash validation model: `PROVEN` as pure validation;
- Ledger logical replay: `PROVEN` only for the bounded disposable model;
- independent asset reopen: `PROVEN` only in synthetic/disposable verification;
- exclusive Writer: `NOT_PROVEN` for a formal platform;
- immutable asset replacement prevention: `NOT_PROVEN`;
- atomic Current replacement: `NOT_PROVEN`;
- power-loss durability: `NOT_PROVEN`;
- formal process-crash recovery: `NOT_PROVEN`;
- formal Publication authority: `NOT_PROVEN`;
- production recovery: `DEFERRED`.

Reader code SHALL remain read-only. It SHALL not repair publication, append
Ledger records or replace Current. Recovery SHALL require a separately
authorized recovery authority that revalidates exact evidence before any action.

## 13. Reader Trust Integration

**DECIDED**

The existing `FutureThemeChainSnapshotProvider`,
`readFutureThemeChainSnapshot` and product Snapshot verifier establish a
read-only integration boundary, but not formal authority.

The future conditions for accepting a formal `PUBLISHED_RECEIPT` are:

- independent issuer and registry trust;
- exact Formula/Dataset/Revision/Publication request binding;
- exact expected Manifest hash and byte length;
- exact expected SQLite hash and byte length;
- exact Manifest/Receipt/SQLite identity agreement;
- frozen Product Schema identity and complete table/column/index validation;
- isolated SQLite reopening;
- integrity and foreign-key verification;
- complete UNIT-C read-back;
- prepared-content hash agreement;
- Publication state eligibility;
- confirmed registry entry;
- no stale, mixed or conflicting asset pair;
- no Ledger conflict or recovery-required state.

**NOT_PROVEN**

The current Reader deliberately rejects Provider `PUBLISHED_RECEIPT` as
independent verification evidence. The synthetic Provider result remains
`TEST_SYNTHETIC` and `SYNTHETIC_RECEIPT_VALID`; production `READY` remains
disabled.

## 14. Failure Contract

**DECIDED**

The future formal system SHALL fail closed. At minimum:

| Failure | Required outcome |
|---|---|
| Unknown issuer | `MANUAL_INTERVENTION` or Reader identity conflict |
| Untrusted Receipt | `SOURCE_UNAVAILABLE` or `MANUAL_INTERVENTION` |
| Missing registry entry | `NOT_FOUND`/`UNINITIALIZED` |
| Unsupported schema | `SCHEMA_MISMATCH` |
| Manifest hash mismatch | `HASH_MISMATCH` |
| SQLite hash mismatch | `HASH_MISMATCH` |
| Publication identity conflict | `IDENTITY_CONFLICT` |
| Mixed Revision pair | `IDENTITY_CONFLICT`/`CORRUPT_SNAPSHOT` |
| Stale Current | `RECOVERY_REQUIRED` or `MANUAL_INTERVENTION` |
| Ledger conflict | `RECOVERY_REQUIRED` or `MANUAL_INTERVENTION` |
| Recovery required | `RECOVERY_REQUIRED` |
| Revoked Publication | `MANUAL_INTERVENTION` |
| Missing immutable asset | `NOT_FOUND`/`SOURCE_UNAVAILABLE` |

No fallback is allowed to another Candidate, Revision, file, Registry entry,
Ledger state or Snapshot Provider result.

## 15. Historical Asset Isolation

**DECIDED**

Historical Mark/Luke SQLite assets, the historical `reviewed_theme_*` schema,
the Formula Index and any Native/Reviewed adapters are outside this registry.

They shall not:

- serve as Future Theme Chain publication assets;
- migrate under Future identities;
- replace or alter the Future product schema;
- be registered through this proposed registry;
- trigger historical-to-Future asset mapping;
- change existing Reader or Platform behavior.

## 16. Rejected Alternatives

**DECIDED**

The following are rejected for formal authority:

- synthetic Receipt as formal authority;
- Manifest as its own trust anchor;
- SQLite as its own trust anchor;
- Provider boolean or source class as authority;
- a valid Candidate or Prepared Revision as Published Current;
- Ledger replay without independently verified asset evidence;
- an unverified mutable Current pointer;
- unrestricted or user-supplied mutable asset paths;
- filename, insertion order or modification-time Revision selection;
- Reader-triggered Publication or Ledger mutation;
- Reader-triggered recovery or pointer replacement;
- historical SQLite mapping;
- production UI cutover;
- automatic formal Formula Index integration.

## 17. Remaining Risks

**NOT_PROVEN**

The remaining risks are:

- formal issuer identity and cryptographic credential authority;
- independent registry authentication and key distribution;
- Receipt revocation and supersession semantics;
- exclusive Writer proof;
- immutable asset publication and replacement prevention;
- ledger append and reopen durability;
- atomic formula-specific Current selection;
- Windows and power-loss durability;
- process-crash interruption recovery;
- stale cache and mixed-pair prevention;
- Provider-to-registry trust integration;
- current state consistency across independent trust systems.

## 18. Minimal U5.4.1 Slice

**PROPOSED**

The minimum next feasibility unit SHALL be
`UNIT-U5.4.1 — Publication Authority & Registry Contract Feasibility`.

Proposed scope:

- synthetic issuer contract;
- synthetic immutable registry entry;
- synthetic Receipt verification;
- exact Manifest/SQLite hash and byte binding;
- Revision/Publication identity consistency;
- exact selection and stale registry controls;
- fail-closed negative controls;
- no formal issuer credentials;
- no real product registration;
- no Publication mutation;
- no Ledger writes;
- no recovery mutation;
- no Formula Workspace integration.

It SHALL not implement formal authority or product assets.

## 19. Future Acceptance Gates

**PROPOSED**

The future gates are:

- A01 — Publication Authority Identity;
- A02 — Issuer Contract;
- A03 — Independent Trust Anchor;
- A04 — Receipt Identity;
- A05 — Registry Entry Identity;
- A06 — Immutable Asset Binding;
- A07 — Revision Selection;
- A08 — Publication Eligibility;
- A09 — Ledger Boundary;
- A10 — Recovery Boundary;
- A11 — Reader Fail-Closed Integration;
- A12 — Historical Asset Isolation.

These gates are unverified by this decision and SHALL not be reported PASS
until separate evidence.

## 20. Explicit Non-Authorization

**DEFERRED**

This decision authorizes no:

- formal Publication;
- asset registration;
- Receipt issuing credentials;
- cryptographic signing;
- Ledger mutation;
- Current pointer mutation;
- immutable asset publication;
- Recovery implementation;
- Reader cutover;
- production Provider;
- Formula Index cutover;
- UI cutover;
- historical asset migration;
- source database changes;
- source or Product schema changes.

## 21. Final Decision

**DECIDED**

The minimum safe architecture direction is a **separate formal Publication
authority using a controlled immutable asset lifecycle, a recognized independent
Receipt issuer, an authenticated immutable registry, and an append-only Ledger
as subordinate confirmation and derived-Current evidence**.

**NOT_PROVEN**

Formal authority is unresolved. A real issuer, registry, exclusive Writer,
immutable replacement policy, durable Ledger, atomic Current and power-loss
proof do not exist. Synthetic Receipt/Platform/Reader/Recovery capabilities
remain feasibility evidence only.

**DEFERRED**

Formal Publication and product registration require a separately authorized
acceptability slice that proves the A01-A12 gates. Until then, no
`PUBLISHED_RECEIPT` SHALL be treated as formal trust, no product asset SHALL be
registered and no production Reader cutover SHALL occur.
