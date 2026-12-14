# BRM Future Theme Chain Append-only Ledger Feasibility V1

## Status

UNIT-D4 is an authorized disposable feasibility prototype. It implements
append-only Ledger records, pure replay and derived Current selection only.
It does not publish formal assets, change the Formula Index, write a mutable
Current Pointer, migrate historical data or authorize cutover.

## Ledger model

The pure Core model is under `src/core/futureThemeChainLedger/`.

Every Ledger belongs to one Dataset and Formula. A Ledger record is immutable
and frozen after construction. The canonical record content is sorted-key JSON
and excludes only the record's own `recordHash`. The hash is SHA-256 lowercase
hexadecimal of that canonical content.

`GENESIS` is sequence 0 and binds a zero previous hash. The first
`PUBLICATION_COMMITTED` record is sequence 1. Later sequences are monotonic
and each record binds the actual previous canonical record hash.

PUBLICATION_COMMITTED is not completed publication without verified evidence.
Evidence must independently verify the Published Revision, Manifest, SQLite
bytes, Publication identity and Dataset/Formula/Revision bindings.

UNIT-D4.1 separates record construction from independent verification.
`createFutureThemeChainLedgerCommitV1` creates only a proposed record with
`publicationEvidence: null`; it grants no verification authority and sets no
true verification flags. A caller-supplied evidence object is also insufficient
unless it carries the independent disposable asset-reopen verification method
and the Node boundary has independently reopened the real Published pair.

The Node boundary reopens the Published candidate and Manifest, verifies exact
SQLite and Manifest hashes, validates Manifest and SQLite Formula/Dataset/
Revision identities, and only then binds verified evidence to a confirmed
Ledger record. Missing or mismatched published evidence leaves the proposed
record unconfirmed and prevents derived Current selection.

Before a new record is created, the Node adapter replays every persisted record
under the existing Core replay implementation. Corrupt, incomplete, sequence,
hash-chain or forked prefixes fail closed. The adapter uses exact canonical
persisted bytes for idempotency and never uses a SHA-256 self-comparison.

Derived Current reports no records or a Genesis-only Ledger as UNINITIALIZED.
Corrupt, incomplete, sequence-conflicted or hash-conflicted Ledger state
requires recovery; fork state requires manual intervention.

## Replay

`replayFutureThemeChainLedgerV1` validates record shape, canonical record hash,
sequence, previous hash, Dataset/Formula ownership, Publication ID uniqueness
and Operation ID identity. It returns a valid prefix or one of the explicit
fail-closed outcomes:

- `VALID_PREFIX`
- `INCOMPLETE_TAIL`
- `CORRUPT_RECORD`
- `SEQUENCE_CONFLICT`
- `HASH_CHAIN_CONFLICT`
- `FORK_DETECTED`

Replay never uses filename order, modification time or maximum Revision number
to select a result.

`deriveFutureThemeChainCurrentV1` derives one of:

- `CURRENT_SELECTED`
- `UNINITIALIZED`
- `RECOVERY_REQUIRED`
- `MANUAL_INTERVENTION`

It selects the latest complete validated publication only by Ledger sequence
and verified evidence. It writes no Current Pointer.

## Node disposable adapter

`scripts/future-theme-chain/disposablePublicationLedger.ts` operates only in
an OS temporary root. Its layout is:

- `ledger/datasets/<dataset-key>/records/<sequence>-<record-key>.json`
- `ledger/datasets/<dataset-key>.ledger.lock`

Dataset and Revision identities reuse the existing D3 safe-path key model.
The adapter rejects repository/protected/symlink roots and traversal.

Record append:

1. acquire a disposable exclusive lock;
2. scan the same sequence namespace for an existing immutable record;
3. create the exact sequence record with exclusive `wx`;
4. synchronize the file handle;
5. close and reopen;
6. compare reopened bytes exactly;
7. retain the existing bytes on every conflict.

A lock is cooperative process evidence, not a claim of independent platform
lock safety. Exclusive record creation and exact reopen verification are also
bounded logical proof only.

## Windows and durability boundary

The bounded probe records Windows version, Node version, filesystem operations,
logical consistency, process-crash status and power-loss status.

- Logical JSON/reopen consistency: bounded probe pass.
- Process-crash recovery: not proven.
- Power-loss durability: `NOT_PROVEN`.
- Independent Writer safety: demonstrated only for the disposable Node root
  with an exclusive lock plus exclusive record creation.
- Formal Publication: `NOT_AUTHORIZED`.

The implementation does not infer power-loss safety from `fsync`, successful
reopen or a completed directory operation.

## Interruption classification

The adapter classifies interruption phases as:

- `SAFE_TO_REVALIDATE` before or during uncommitted record publication;
- `RECOVERY_REQUIRED` after exclusive publication or before reopen;
- `MANUAL_INTERVENTION` after reopen uncertainty.

An interrupted record is never automatically deleted or automatically followed
by publication.

## Test boundary

The focused synthetic tests cover Genesis, sequence/hash integrity, forks,
cross-Dataset and cross-Formula links, Publication and Operation identity,
immutable existing bytes, concurrent writers, corrupt/truncated records,
evidence mismatch, derived Current, interrupted reopen and formal-asset
isolation.

No formal asset, package, journal, pointer or historical Mark/Luke target is
used by this unit.
