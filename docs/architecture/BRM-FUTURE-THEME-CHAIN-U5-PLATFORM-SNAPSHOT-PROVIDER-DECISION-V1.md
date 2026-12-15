# BRM Future Theme Chain U5 Platform Snapshot Provider Decision V1

## Status

**UNIT-U5.2 ARCHITECTURE DECISION**

Verdict:

```text
MINIMUM SAFE PLATFORM DIRECTION SELECTED
IMPLEMENTATION NOT AUTHORIZED
```

This document decides the minimum safe Platform boundary for supplying
Future Theme Chain snapshots to the existing U5 Reader. It does not
implement a Provider, register a Future asset, publish or republish
anything, switch a Current pointer, add a browser-to-Node mutation
transport, or authorize Formula Index cutover.

Status labels:

- **DECIDED**: established by existing repository evidence or by this
  decision.
- **PROPOSED**: minimum implementation scope for a separately authorized
  U5.2.1 unit.
- **NOT_PROVEN**: supported only by disposable evidence or not established
  as a product mechanism.
- **DEFERRED**: outside this decision and requiring separate authorization.

## 1. Fixed baseline

The baseline and Git scope were verified before this decision:

| Item | Verified value |
|---|---|
| Branch | `working/unit-u5-platform-snapshot` |
| HEAD | `7df4f693eaf3f54675415d3934eacf2bc321dbea` |
| master | `master` at the same HEAD |
| Worktree | clean |
| Index | empty |

The governing evidence is:

- `BRM-FUTURE-THEME-CHAIN-U5-READER-ARCHITECTURE-DECISION-V1.md`
- `BRM-FUTURE-THEME-CHAIN-PERSISTENCE-CONTRACT-V1.md`
- `BRM-FUTURE-THEME-CHAIN-PUBLICATION-ARCHITECTURE-DECISION-V1.md`
- `BRM-FUTURE-THEME-CHAIN-PUBLICATION-RECOVERY-CONTRACT-V1.md`
- `BRM-FUTURE-THEME-CHAIN-LEDGER-FEASIBILITY-V1.md`
- `BRM-FUTURE-THEME-CHAIN-LEDGER-CRASH-RECOVERY-V1.md`
- `BRM-BIBLE-VERSION-MANAGER-D2A2-WINDOWS-HOST-CONTRACT-V1.md`
- `src/application/futureThemeChainReader/`
- `scripts/future-theme-chain/`
- `src/platform/sqlite/initializeSqlJs.ts`

This is a documentation-only architecture decision. It grants no Reader
implementation or Provider implementation authority.

## 2. Existing Reader contract

The existing U5 Reader architecture has already established the following
boundaries:

1. The Reader requires exact Formula, Dataset, Revision and Publication
   identities.
2. The Reader source tuple includes `manifestSha256` and `sqliteSha256`.
3. The Reader consumes a
   `FutureThemeChainSnapshotProvider.readSnapshot(request)` capability.
4. `SNAPSHOT` receipts contain one Manifest, one SQLite payload, exact byte
   lengths and a complete identity.
5. The Reader validates the Manifest, exact request/identity binding, UNIT-C
   payload, normalization and presentation model.
6. `PUBLISHED_RECEIPT` is currently not accepted as independent Platform
   verification evidence and must not bypass Platform verification.
7. The Reader and Application layers must not access filesystem or SQL.js
   internals directly.

A Provider therefore supplies bytes and an atomic package receipt. It does
not supply a normalized theme model, conceal mismatches, or present a
success status based on a filename or directory lookup.

## 3. Provider design options

### Option A - browser mutable directory or mutable URL package

**Reject.**

A browser mutable directory, mutable HTTP URL, candidate directory or
direct package handle cannot prove that one request observed one
immutable pair. The existing direct PWA mutation feasibility decision
also found no race-safe checked replacement or move primitive. A read
provider must not rely on unchecked package replacement.

### Option B - Node filesystem provider

**Reject as the primary product Provider.**

The existing Node scripts can stage, hash and reopen disposable candidates,
but they remain disposable feasibility implementations. Node filesystem
access is proven for bounded review work, not as formal product asset
publication, power-loss durability or independent exclusive-Writer
authority.

A future Node adapter may implement the same read-only Provider interface,
but only for an explicitly authorized local-host or development boundary.
It must not grant mutation, package selection, publication or pointer
authority to the browser.

### Option C - Windows native/local-host provider

**Defer.**

The D2-A2.3 host contract establishes origin restriction and session-token
authorization for read-only library inspection and verification. It does
not establish an immutable Theme Chain snapshot protocol or a Future
Snapshot Provider. No host route, filesystem root, package path or mutation
capability may be added to the Reader in this unit.

Native/local-host access may become one Platform adapter after separate
authorization and independent proof. It is not the minimum route for an
immutable byte snapshot.

### Option D - immutable-byte Platform package receipt

**Select.**

The Provider SHALL resolve an exact, Publication-bound immutable package
and return:

- exact Manifest bytes;
- exact SQLite bytes;
- exact Manifest and SQLite SHA-256 values;
- exact Manifest and SQLite byte lengths;
- Formula, Dataset, Revision and Publication identity;
- `PUBLISHED` status evidence;
- a copy suitable for isolated SQLite reopening.

The package pair may be delivered by same-origin static assets, a separately
verified local-host read capability or a future native adapter, but every
adapter must satisfy the same atomic receipt contract. No adapter may return
live mutable database handles.

The package identity is opaque and hash-bound. Package filenames, directory
names, revision-number maxima, modification times and directory existence
are not identity or publication authority.

## 4. Minimum Manifest trust authority

The exact Manifest is the identity and SQLite-hash authority for the
selected Revision pair. It is not by itself sufficient proof that a
candidate was published.

The Provider must also obtain an independent verified Publication receipt
that binds at least:

- Formula ID;
- Dataset ID;
- Revision ID;
- Revision number;
- Publication ID;
- exact source identity;
- exact Manifest SHA-256;
- exact SQLite SHA-256;
- schema version;
- confirmed `PUBLISHED` status.

At minimum, the receipt must be supplied by the separately authorized
Publication or formal asset registry mechanism. Directory presence,
Manifest `PUBLISHED` text without independent verification, a disposable
Ledger record without reopened asset evidence, or a synthetic fixture is
not sufficient.

For a Browser production Provider, the minimum safe trust composition is:

```text
build/product registry entry
  -> exact immutable Manifest URL
  -> exact immutable SQLite URL
  -> exact byte verification
  -> isolated SQL.js reopen
  -> complete semantic read-back
  -> published snapshot receipt
```

The registry entry and exact URLs must be hash-keyed or otherwise
immutable. A normal deployment URL may be treated as immutable only when
the Registry binds the exact Manifest and SQLite hashes and replacement
does not reuse the same URL/identity.

Manifest trust requires all of the following:

1. exact Manifest bytes are read once;
2. the manifest SHA-256 is computed from those exact bytes;
3. the computed value equals the requested and trusted receipt
   `manifestSha256`;
4. JSON parsing succeeds without normalization or content re-encoding;
5. `manifestVersion` is supported;
6. `publicationStatus` is exactly `PUBLISHED`;
7. Formula, Dataset, Revision, Publication, source identity and schema
   version all match the request and receipt;
8. `sqliteSha256` is one lowercase 64-character SHA-256 value;
9. no unknown or conflicting duplicate identity may be accepted.

The same invariant applies to a formal Ledger-derived Current: the Ledger
may supply selection evidence only after independent replay and exact
Published Revision pair reopening. Ledger replay is not a substitute for
Provider byte verification.

## 5. Actual SQLite verification requirements

The Provider may read only a byte copy. It must not open a live Platform
database file as the returned source.

Before the Reader receives `SNAPSHOT`, the Platform boundary must:

1. read the exact SQLite byte sequence;
2. compute a SHA-256 over the exact bytes with no decoding or
   re-encoding;
3. compare the value to both the trusted receipt and the Manifest
   `sqliteSha256`;
4. copy the bytes into an isolated in-memory SQL.js database;
5. verify that the database opens successfully;
6. set query-only or read-only behavior before semantic reads;
7. verify `PRAGMA application_id`;
8. verify `PRAGMA user_version`;
9. run `PRAGMA integrity_check` and require exactly `ok`;
10. run `PRAGMA foreign_key_check` and require zero violations;
11. verify the future schema's complete declared table, column, key,
    index and relationship surface;
12. verify complete Formula, Dataset and exact Revision metadata;
13. verify that only the requested Revision is selected for the returned
    snapshot;
14. perform complete semantic read-back instead of trusting
    `candidate_manifest` or display fields alone;
15. verify canonical UNIT-C identities and publication state;
16. close/dispose the database copy after read-back or keep it only as
    disposable receipt-owned memory.

For the currently defined disposable Future candidate, the evidence
identities are:

- application ID `0x42544432`;
- user/schema version `1`;
- exact future candidate table and relationship surface in
  `disposableCandidateSchema.ts`;
- `candidate_manifest` normalized input hash and status
  `COMMITTED_NOT_PUBLISHED`.

Those candidate values do **not** establish a formal Published Future
schema or formal asset. They are synthetic/disposable evidence only.
A future U5.2.1 or later schema unit must freeze the product schema and
product application/user IDs before real asset verification is enabled.
The Provider must not silently promote candidate or disposable schema
identity into product authority.

The Platform must not use SQLite `quick_check` as a replacement for
`integrity_check`, or foreign-key enforcement as a replacement for
`foreign_key_check`. A database that is readable but has a schema, identity,
integrity or semantic mismatch is terminal for that read.

## 6. Snapshot identity and consistency

One Provider call SHALL establish one immutable package receipt.

The Provider must resolve the exact request without selecting:

- a highest Revision number;
- a latest modification time;
- a directory entry;
- a filename;
- a Manifest encountered by enumeration;
- an existing mutable `current` pointer.

The package receipt is the consistency unit:

```text
Formula/Dataset/Revision/Publication request
  -> trusted exact identity receipt
  -> exact immutable Manifest URL/path
  -> exact immutable SQLite URL/path
  -> exact byte hashes
  -> one isolated SQL.js copy
  -> complete read-back
  -> frozen Snapshot receipt
```

The Provider must not combine:

- a new Manifest with old SQLite bytes;
- an old Manifest with new SQLite bytes;
- an exact SQLite hash with a Manifest from another publication;
- a Ledger record with unavailable or mismatched assets;
- a candidate database with a Published manifest.

Concurrent replacement or a changed URL is fail-closed. The Provider may
retry the same immutable receipt; it must not silently retry a different
asset or an older snapshot after mismatch.

Later navigation within one successfully resolved snapshot may remain
local. A later Provider call must re-resolve and reverify the selected
snapshot. It must not cache `PUBLISHED` success indefinitely without
checking the still-resolved immutable package identity.

## 7. Failure handling

The Provider and Reader must preserve these distinct outcomes:

| Outcome | Meaning |
|---|---|
| `SNAPSHOT` | Exact pair passed byte, identity, schema and complete read-back verification |
| `UNINITIALIZED` | No formal Formula/Dataset/Revision/Publication source is registered |
| `NOT_FOUND` | Exact immutable source identity is absent |
| `SOURCE_UNAVAILABLE` | Provider capability or exact package bytes are inaccessible |
| `RECOVERY_REQUIRED` | Pair, Ledger or publication evidence is ambiguous or interrupted |
| `INVALID_REQUEST` | Exact Reader request is malformed |
| `INVALID_MANIFEST` | Manifest malformed or unsupported |
| `HASH_MISMATCH` | Exact bytes differ from Manifest or trusted receipt |
| `SCHEMA_MISMATCH` | SQLite header, application ID, user version or schema mismatch |
| `IDENTITY_CONFLICT` | Formula, Dataset, Revision, source or Publication disagreement |
| `CORRUPT_SNAPSHOT` | SQLite, integrity, foreign key or read-back failure |
| `MANUAL_INTERVENTION` | Independent evidence conflicts; do not retry silently |

All mismatches are terminal for that read. The Provider must not fall back
to:

- a Candidate;
- a disposable or synthetic snapshot;
- historical Mark/Luke or Reviewed data;
- a mutable Current pointer;
- an older package;
- a revision-number maximum;
- a guessed formula or dataset.

Uninitialized and source unavailable are not indistinguishable from a
valid empty package.

## 8. Read-only guarantees

A snapshot Provider is read-only. It SHALL NOT:

- create or modify a SQLite database;
- repair or migrate a database;
- write a Manifest or publication receipt;
- append a Ledger record;
- write a Journal;
- switch or derive a mutable physical `current`;
- delete or replace a Published revision;
- create a Candidate;
- mutate package bytes;
- expose SQL.js write handles;
- expose mutable live filesystem handles;
- change the Formula Index;
- persist the presentation model;
- infer a formula, winner or Current.

Browser Platform code may fetch exact immutable bytes and open isolated
in-memory copies. Node or native adapters may read exact package bytes,
but mutation remains outside this Provider interface and separate
publication authorization.

## 9. Reader compatibility

The existing U5 Reader remains the only semantic authority between the
Provider receipt and presentation.

The Provider supplies:

```text
exact request identity
+ exact immutable Manifest
+ exact immutable SQLite bytes
+ independent publication receipt
+ byte and schema verification
```

The Reader supplies:

```text
request validation
+ Manifest/receipt validation
+ payload validation
+ UNIT-C normalization
+ presentation validation
+ frozen result
```

The Provider must return a complete snapshot receipt, not a partially
opened database. The Reader must continue to reject
`PUBLISHED_RECEIPT` as independent Platform evidence. A future unit that
allows it must define and implement a genuinely independent Platform
verification receipt and change the Reader contract only through separate
authorization.

The existing synthetic source class remains test-only.
`TEST_SYNTHETIC` must not be selectable by product composition. A real
Provider result must remain `PUBLISHED_RECEIPT` or an equivalent newly
approved source class with independent verification evidence.

## 10. Platform approach comparison

| Approach | Result | Reason |
|---|---|---|
| Browser static immutable package | **Minimum selected direction** | Exact same-origin bytes can be fetched and isolated in sql.js; no Node or native filesystem authority is needed |
| Browser mutable directory or direct PWA file handle | **Reject** | Pair consistency and race-safe replacement are not proven |
| Node disposable filesystem script | **Retain as feasibility only** | Existing evidence supports bounded staging and reopen, not formal product publication |
| Windows local-host read-only route | **Deferred adapter candidate** | Existing host is read-only and origin/token protected, but has no Future snapshot protocol |
| Windows native product filesystem bridge | **Not selected** | No separate mutation or snapshot transport authorization exists |
| Ledger as direct browser source | **Deferred** | Ledger replay and formal asset publication remain unproved for product use |
| Candidate or mutable Current direct read | **Reject** | Not Published, not immutable and unsafe as product source |

The browser static immutable package is selected only as the minimum
Provider mechanism. It does not by itself prove formal publication,
Ledger authority or Future source authenticity.

## 11. Snapshot Provider API shape

The existing Provider shape should remain:

```text
readSnapshot(FutureThemeChainReaderRequest)
  -> Snapshot
  -> UNINITIALIZED
  -> NOT_FOUND
  -> SOURCE_UNAVAILABLE
  -> RECOVERY_REQUIRED
```

The snapshot receipt should remain frozen and contain:

- source class;
- exact formula/dataset/revision/publication identity;
- exact Manifest object;
- exact complete payload;
- exact Manifest byte length;
- exact SQLite byte length;
- exact Manifest hash;
- exact SQLite hash.

The receipt must not expose:

- a live database object;
- a filesystem path or handle;
- a mutable URL object;
- raw SQL;
- an import or migration capability;
- a Ledger writer;
- a publication writer.

The API may add a package locator, but only as an internal Platform value.
It must not become an identity substitute or leak to the Reader request.

## 12. Minimum U5.2.1 implementation scope

A separately authorized U5.2.1 unit should implement only:

1. a fake or synthetic read-only Provider test boundary;
2. one in-memory package receipt implementation for synthetic tests;
3. exact fake Manifest and SQLite byte-hash verification;
4. isolated sql.js reopening;
5. declared application ID and user version validation;
6. integrity and foreign-key verification;
7. complete synthetic payload read-back;
8. the existing Reader's exact identity and failure mapping;
9. stale/mixed-pair and mismatch regression tests;
10. no real asset URL;
11. no real asset registry;
12. no UI, Formula Index or composition-root cutover;
13. no Ledger, Journal or publication code;
14. no filesystem mutation or browser package selection;
15. no historical asset fallback.

If U5.2.1 needs a Browser concrete adapter, it may load a synthetic package
only in a test or opt-in disposable environment. It must not register real
Future assets or use production composition.

If U5.2.1 needs a Node concrete adapter, it should be read-only, disposable
and OS-temp-only. It must not reuse or call publication, Candidate, Ledger or
pointer mutation APIs.

## 13. U5.2.1 acceptance gates

U5.2.1, if later authorized, must pass:

- exact Formula/Dataset/Revision/Publication request binding;
- exact trusted receipt identity binding;
- exact Manifest byte SHA-256 verification;
- exact SQLite byte SHA-256 verification;
- exact byte-length verification;
- Manifest and SQLite hash agreement;
- no mixed Manifest/SQLite pair;
- no fallback after mismatch;
- isolated in-memory SQLite reopening;
- application ID and user version checks;
- `integrity_check = ok`;
- no foreign-key violations;
- complete schema and semantic read-back;
- canonical UNIT-C validation and normalization;
- frozen and deterministic same-snapshot output;
- distinct uninitialized, missing, unavailable, recovery and intervention
  outcomes;
- no synthetic or historical source in product composition;
- no Candidate or DRAFT exposure;
- no direct live database handle to the Reader;
- no Provider write, migration or repair behavior;
- no Ledger append or Journal write;
- no pointer switch or pointer derivation;
- no Formula Index or UI cutover;
- no historical asset modification;
- Platform dependency-direction proof;
- no source identity inferred from filename or display text.

## 14. Consistency, crash and recovery boundary

The Provider owns only read-time byte consistency. It does not prove formal
Publication or crash recovery.

Formal recovery remains governed separately:

- D3 publication identity and immutable pair;
- D4 append-only Ledger;
- D5 process-crash evidence;
- independent exclusive-Writer proof;
- power-loss durability;
- atomic or separately proven Current replacement;
- formal package publication.

Until those gates pass, the Provider result must remain
`UNINITIALIZED` or `SOURCE_UNAVAILABLE` for real product assets. A
successful synthetic read or disposable reopen is not Publication
evidence.

An incomplete or mismatched pair is not a valid snapshot. The Provider
must return `RECOVERY_REQUIRED` or `MANUAL_INTERVENTION` only according
to the evidence it actually has. It must not report `SNAPSHOT`.

## 15. Remaining risks

- **NOT_PROVEN**: formal Future asset publication and cutover.
- **NOT_PROVEN**: independent formal Ledger and Publication trust.
- **NOT_PROVEN**: power-loss durability for Manifest, SQLite and Ledger
  records.
- **NOT_PROVEN**: product Future schema freeze independent of the
  disposable candidate schema.
- **NOT_PROVEN**: a real source-authentication receipt that supports
  `VERIFIED_SOURCE_DATA`.
- **RISK**: browser HTTP caching or package replacement could expose a
  mixed pair unless immutable URLs and trusted receipt identities are
  both enforced.
- **RISK**: a Manifest-only hash check can prove exact package bytes
  without proving formal publication.
- **RISK**: exact SQLite byte validation alone does not prove complete
  UNIT-C semantic identity; complete read-back remains mandatory.
- **RISK**: stale registry entries could appear Current unless they are
  replaced only through separate publication evidence.
- **RISK**: local-host or Node adapters could be mistaken for mutation
  or publication authority unless their read-only boundary is explicit.

## 16. Final decision

**DECIDED**

The minimum safe Platform Provider is a read-only, immutable-byte Snapshot
Provider that returns an exact verified pair:

```text
verified Publication receipt
+ exact Manifest bytes
+ exact SQLite bytes
+ exact Manifest/SQLite hashes
+ isolated SQL.js verification
+ complete semantic read-back
```

The Browser static immutable package is the minimum product adapter
direction. Node remains a feasibility adapter and Windows local-host or
native adapters are deferred. A mutable directory, mutable HTTP package,
Candidate, disposable Ledger, Journal, direct PWA file handle or physical
Current pointer is not an accepted product Snapshot Provider source.

**PROPOSED**

The minimum next implementation unit, U5.2.1, is a synthetic-only
read-only Platform Provider boundary with exact byte verification,
isolated SQLite reopening and complete failure mapping. It must require
no real asset registration, UI cutover or mutation.
