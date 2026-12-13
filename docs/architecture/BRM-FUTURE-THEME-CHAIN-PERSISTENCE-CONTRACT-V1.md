# BRM Future Theme Chain Controlled Persistence Contract V1

## Status

This is the bounded UNIT-D1 architecture contract for the future theme chains
produced for formulas `n+644` and `n+737`. It defines persistence, revision,
publication and recovery behavior. It does not implement database writes,
asset publication, a Formula Index cutover, or a product reader.

## 1. Scope and non-goals

The Future Theme Chain input authority is UNIT-C:

- `src/core/futureThemeChain/FutureThemeChainInputV1.ts`
- `src/core/futureThemeChain/validateFutureThemeChainInputV1.ts`
- `src/core/futureThemeChain/normalizeFutureThemeChainInputV1.ts`
- `docs/architecture/BRM-FUTURE-THEME-CHAIN-INPUT-CONTRACT-V1.md`

The persistence contract must consume only validated and normalized UNIT-C
input. It must not infer a formula from a title or infer a dataset from a
source filename.

`n+755` is outside this contract and must remain rejected.

This contract explicitly excludes:

- browser SQLite mutation;
- automatic Preview publication;
- Formula Index database writes;
- automatic migration of historical Mark/Luke data;
- modification or replacement of existing reviewed-theme-chain v3 assets;
- UNIT-D2 implementation;
- R3-C implementation;
- formal asset cutover.

## 2. Responsibility boundary

The following responsibilities remain separate:

1. **INPUT** - UNIT-C V1 supplies formula, dataset, revision and content.
2. **VALIDATION** - pure Core validation verifies the normalized input.
3. **PERSISTENCE** - an explicitly authorized Node-only process writes a
   disposable candidate database.
4. **PUBLICATION** - an independently authorized lifecycle publishes immutable
   versioned assets and updates a single current pointer.
5. **PRODUCT** - browser and production code consume an already-published,
   hash-verified SQLite asset read-only.
6. **PRESENTATION** - Formula Index only consumes read models and never performs
   database mutation.

The browser must not import Node-only lifecycle code or obtain write access to
SQLite. A preview may produce a candidate for review, but it must never publish
it.

## 3. Existing implementation evidence

This contract is grounded in the following existing implementations:

- UNIT-C validation and normalization are in
  `src/core/futureThemeChain/validateFutureThemeChainInputV1.ts` and
  `src/core/futureThemeChain/normalizeFutureThemeChainInputV1.ts`.
- The existing reviewed theme chain v3 model is defined by
  `src/core/reviewedThemeChainV3/ReviewedThemeChainV3Types.ts`,
  `src/platform/sqlite/ReviewedThemeChainV3Schema.ts`, and
  `scripts/reviewed-theme-chain/reviewedThemeChainSchema.sql`.
- Existing v3 has only `DRAFT`, `PUBLISHED`, and `SUPERSEDED` database
  publication values. It has no `VALIDATED` or `REJECTED` value and no formula
  identity column in the dataset model. `VALIDATED` and `REJECTED` therefore
  remain lifecycle/journal outcomes for future implementation; they must not
  be silently added to the historical v3 schema.
- Existing v3 uses `DRAFT` for prepared research batches, `PUBLISHED` for a
  formal asset revision and `SUPERSEDED` for a prior publication. The existing
  appendix fields for source lock and provenance are not evidence of a future
  formula ownership model.
- Existing asset publication in
  `scripts/reviewed-theme-chain/importReviewedThemeChainWorkbook.ts` uses
  staged files, a checked pair, backups, replacement and rollback.
- Existing Node lifecycle infrastructure defines a narrow filesystem port,
  exclusive `wx` lock creation, synchronized writes, operation journals,
  checked replacement and cwd-independent sql.js initialization in
  `scripts/bible/bibleLibraryPort.ts`,
  `scripts/bible/nodeBibleLibraryPort.ts`,
  `scripts/bible/initializeNodeSqlJs.ts`, and
  `scripts/bible/bibleLibrary.ts`.

Existing v3 must not be reused as a formula-neutral database by renaming or
adding a title-derived formula. Future `n+644` and `n+737` persistence require
a separately declared future schema/model and a formula-to-dataset ownership
contract. Adding that model remains a future implementation decision.

## 4. Dataset persistence contract

### 4.1 Dataset identity

Every future Dataset has these immutable identities:

- `datasetId`: opaque, unique and caller-supplied;
- `datasetCode`: stable, unique, human-meaningful code;
- `formulaId`: exactly
  `formula-translation-n-plus-644` or
  `formula-translation-n-plus-737`;
- `formulaCode`: exactly `n+644` or `n+737`;
- `sourceIdentity`: immutable source provenance supplied by the authorized
  preparation/normalization source;
- `createdIdentity`: an opaque creation-operation identity;
- `createdAt`: immutable technical creation timestamp, when publication
  provenance requires a timestamp;
- `creationMethod`: the exact contract and importer/normalizer version that
  created the Dataset.

Every formula field must be internally consistent:

```text
n+644 -> formula-translation-n-plus-644
n+737 -> formula-translation-n-plus-737
```

One Dataset belongs to exactly one Formula. A Dataset identity may never be
shared across formulas. Dataset code and title are not formula inference
authority. The Formula is selected only from the UNIT-C formula identity.

### 4.2 Mutable and immutable fields

Immutable after creation:

- `datasetId`;
- `datasetCode`;
- `formulaId`;
- `formulaCode`;
- `sourceIdentity`;
- `createdIdentity`;
- `createdAt`;
- `creationMethod`.

Allowed updates before a formal first publication or on an explicitly
controlled DRAFT Dataset:

- `title`;
- `datasetSpecific`;
- research metadata stored by Dataset scope;
- DRAFT-only source metadata not yet publication-frozen.

Once a Revision is PUBLISHED, Dataset immutable fields and the content of that
Published Revision cannot change. Any later change requires a new Dataset
Revision. It must not silently overwrite an existing Dataset.

Dataset duplicates are rejected by exact `datasetId`, exact
`datasetCode`, or formula+code conflicts according to a future schema unique
key. Reusing a historical identity or title is not implicit identity reuse.

## 5. Revision lifecycle

### 5.1 Logical lifecycle

The future lifecycle defines these states:

- `DRAFT`: normalized input exists, but not validated or published.
- `VALIDATED`: pure and persistence validation passed and a candidate database
  reopened successfully.
- `PUBLISHED`: asset publication was confirmed and product read eligibility
  was established.
- `SUPERSEDED`: an older Published Revision was replaced only by an explicitly
  linked successor.
- `REJECTED`: validation, integrity or publication eligibility failed.

Existing v3 database constraints support only
`DRAFT | PUBLISHED | SUPERSEDED`. The future implementation must not add
`VALIDATED` or `REJECTED` to existing v3 rows. It may introduce a future
publication journal or future schema table, but D2 must justify and freeze that
model before implementation.

Lifecycle meanings are separate:

1. **Input validation success** means UNIT-C input and source identity passed.
2. **Persistence success** means a complete candidate transaction committed,
   the candidate bytes passed a durable-file reopen and its
   integrity/foreign-key and business-record checks passed.
3. **Publication success** means immutable bytes and Manifest passed final
   identity checks and the current pointer, if used, was durably switched.

A revision may remain `DRAFT` after input validation. `VALIDATED` is not
publication. `PUBLISHED` is not inferred from a successful SQLite transaction.

### 5.2 Revision rules

1. Revision ID is globally unique within the future asset namespace.
2. A Revision belongs to exactly one Dataset.
3. Revision Number is a positive safe integer.
4. A non-first Revision has exactly one explicit Parent Revision.
5. A successor Publication that replaces a prior current Revision has exactly
   one explicit Supersedes Revision.
6. A Published Revision is immutable.
7. A new Revision does not overwrite or rewrite an old Revision.
8. Exactly one Published Revision is current for a Dataset at any confirmed
   publication point.
9. Parent/Supersedes links must be acyclic and must refer to supplied Revisions
   in the same Dataset.
10. A failed or rejected Revision never becomes current.
11. Repeated requests for the exact same Revision and bytes are idempotent
    `ALREADY_IMPORTED` or `NO_OP` outcomes, not duplicate success writes.

The existing UNIT-C validator already checks positive Revision Numbers and
acyclic parent/supersedes relationships. Persistence validation must additionally
require a single lineage, same-Dataset parent/supersedes references, a valid
next Revision Number and one current Published Revision.

## 6. SQLite data-model boundary

The future contract must not silently extend or migrate `reviewed_theme_*`
v3 tables for formula datasets. Historical Mark/Luke data remains in its current
assets and schemas.

A future implementation may use either:

- a separate future SQLite schema/application ID for future formula data; or
- a carefully versioned extension with a separate formula ownership table,
  if a separately accepted schema decision permits it.

The contract does not authorize the second option. Until that decision exists,
the safest boundary is a separate future schema owned by a future asset, with:

- Dataset table;
- Formula table or fixed Formula registry;
- Revision table;
- Member/Chapter/Step/Member/Anchor/Transition/Note tables if they correspond
  to UNIT-C entities;
- provenance/source identity table;
- lifecycle/journal metadata outside product entity tables.

At minimum, each SQLite model must declare:

- exact Schema Version;
- exact application ID and user version;
- exact Formula identity for every Dataset;
- exact Dataset identity for every Revision;
- foreign-key ownership between Revision and Dataset;
- same-Dataset Revision parent/supersedes foreign-key constraints;
- exactly one current Published Revision invariant enforced by transaction
  validation;
- no title, filename or formula-specific top-level field as an identity
  source.

Schema verification must reject extra/unknown objects as unsupported unless a
future separately accepted contract explicitly allows them.

No SQL migration is part of UNIT-D1 or D2. D2 uses an isolated disposable
database.

## 7. SQLite transaction contract

The candidate lifecycle has three independent phases:

```text
SQLITE_TRANSACTION_ATOMICITY
CANDIDATE_FILE_DURABILITY
ASSET_PUBLICATION_ATOMICITY
```

`SQLITE_TRANSACTION_ATOMICITY` protects the in-memory transaction.
`CANDIDATE_FILE_DURABILITY` proves that the committed Candidate bytes survived
controlled durable persistence and reopened successfully in Disposable Root.
`ASSET_PUBLICATION_ATOMICITY` is the separate formal asset/Manifest/Current
publication lifecycle and is not included in UNIT-D1.

### PHASE A: IN-MEMORY TRANSACTION

1. Create an empty in-memory candidate database.
2. Set foreign-key enforcement on.
3. Execute `BEGIN` / `BEGIN IMMEDIATE` with exclusive writer intent.
4. Insert the Dataset and Revision identities.
5. Insert the Revision's business records and every UNIT-C entity only after
   formula/dataset/revision ownership validation.
6. Validate Formula/Dataset ownership.
7. Validate Revision relationships, including parent and supersedes references.
8. Validate Parent references and the complete in-transaction Dataset state.
9. Run `PRAGMA foreign_key_check`.
10. Run `PRAGMA integrity_check`.
11. Perform transaction-visible semantic checks, including complete business
    record read-back and the absence of a partial Revision.

If an insert or any transaction-visible check fails:

```text
ROLLBACK
Reject Candidate
```

No partial Revision may remain. A transaction failure does not enter Candidate
persistence or publication.

Only after every check in PHASE A passes:

```text
COMMIT
```

The sequence for a persisted append remains:

```text
BEGIN
  read and validate existing current Published Revision
  supersede only the explicitly selected old Revision
  insert the new Revision
  insert or retain all entities atomically
  validate Formula/Dataset ownership
  validate Revision relationships and Parent references
  PRAGMA foreign_key_check
  PRAGMA integrity_check
  transaction-visible semantic checks
COMMIT
```

There is no persisted reopen or file export inside PHASE A. A `COMMIT` is
transaction success only; it is not formal publication and must not be
described as `ROLLBACK`-recoverable after it succeeds.

### PHASE B: CANDIDATE PERSISTENCE

After successful `COMMIT`:

1. Export the complete Candidate SQLite bytes.
2. Write the bytes only into a repository-external Disposable Root.
3. Use controlled file creation and a checked write.
4. Complete the necessary Durable Write, including required synchronization.
5. Close the write handle.
6. Reopen the persisted Candidate database by file path.

The Candidate must not be exported before COMMIT. The Candidate must not be
written to the formal asset directory. Exported bytes and the Disposable Root
are not publication, and `CANDIDATE_VALIDATED` is not `PUBLISHED`.

### PHASE C: DURABLE REOPEN VALIDATION

Reopen the persisted file and verify all of the following:

- SQLite file opens successfully;
- Schema Version is correct;
- `application_id` is correct;
- `user_version` is correct;
- Formula Identity is correct;
- Dataset Identity is correct;
- Revision Identity is correct;
- Foreign Keys pass `PRAGMA foreign_key_check`;
- `PRAGMA integrity_check` passes;
- Business Record count is correct;
- Parent relationships are correct;
- all research content is complete;
- no partial Revision exists;
- no unauthorized data modification exists.

Only if every check passes:

```text
CANDIDATE_VALIDATED
```

If reopen or any post-COMMIT validation fails:

- Reject the Candidate;
- prohibit publication;
- keep every formal Published asset unchanged;
- retain necessary diagnostics;
- safely discard the Candidate only when it is confirmed to belong to the
  Disposable Root and is not referenced by another process.

If post-COMMIT file state is uncertain:

```text
RECOVERY_REQUIRED
```

Post-COMMIT failure is not transaction rollback. The transaction already
committed; it must not be claimed that the committed transaction was rolled
back. A failed or uncertain Candidate must not enter ASSET_PUBLICATION_ATOMICITY.

## 8. Manifest and asset integrity

Every published version directory must contain a SQLite file and a JSON
Manifest.

The Manifest binds:

- `format`;
- `manifestVersion`;
- `schemaVersion`;
- `applicationId`;
- `userVersion`;
- `datasetId`;
- `datasetCode`;
- `formulaId`;
- `formulaCode`;
- `revisionId`;
- `revisionNumber`;
- `parentRevisionId`;
- `supersedesRevisionId`;
- `publicationIdentity`;
- `sourceIdentity`;
- `preparedContentSha256`;
- `sqliteSha256`;
- `publicationStatus`;
- `publishedAt` or an explicitly null non-published status;
- `importerVersion` / normalizer version.

`preparedContentSha256` binds the normalized/canonical prepared payload.
`sqliteSha256` binds the exact SQLite file bytes. Both hashes are SHA-256
lowercase 64-character hexadecimal strings.

Manifest binding rules:

1. The Manifest's `sqliteSha256` must equal the exact SQLite file bytes.
2. The SQLite metadata must equal all identity fields in the Manifest.
3. The Manifest must identify only a `PUBLISHED` asset after publication.
4. The schema/application/user versions must match the SQLite headers.
5. The current Published Revision must match the Manifest and the SQLite
   metadata.
6. A Manifest and SQLite pair is incompatible if either identity or hash
   differs.

Product loading must reject:

- corrupt or unreadable SQLite;
- unsupported manifest or schema versions;
- application/user-version mismatch;
- mismatched Dataset;
- mismatched Formula;
- mismatched Revision;
- mismatched source identity;
- mismatched or missing SHA-256;
- missing, duplicate or ambiguous current Published Revision;
- foreign-key or integrity failure;
- partial SQLite/Manifest publication.

Hash mismatch is a terminal load rejection; it must never be ignored or bypassed
by a presentation fallback.

## 9. Atomic publication

SQLite transaction atomicity and file publication atomicity are separate.

The preferred publication layout is an immutable version directory plus one
small Current pointer:

```text
assets/theme-chain/
  vN/
    <dataset>.sqlite
    <dataset>.manifest.json
  current/
    n+644.manifest.json
    n+737.manifest.json
```

Or an equivalent two-file-per-version layout with a pointer file. The exact
layout is implementation detail, but every publication must satisfy:

1. one immutable directory or pair per successful Revision;
2. no Published version file is overwritten;
3. one formula-specific Current pointer identifies the published identity;
4. formula-specific pointers are independent;
5. an interrupted pointer switch never makes an unconfirmed candidate visible.

Publication sequence:

1. **Candidate generation**: begin and complete the transaction, run
   transaction-visible checks, and `COMMIT` the in-memory candidate only after
   they pass.
2. **Candidate persistence**: export the complete Candidate bytes outside the
   Published area, perform the controlled Durable Write, and reopen the
   persisted file.
3. **Candidate validation**: repeat schema, identity, foreign-key, integrity and
   complete business-record/semantic checks on the reopened file.
4. **Durable staging**: fsync the validated candidate SQLite and Manifest into
   staging.
5. **Manifest generation**: bind exact candidate bytes and identities.
6. **File publication**: publish the versioned immutable files with exclusive
   creation or checked atomic replacement.
7. **Pointer switch**: atomically switch each formula's Current pointer only
   after the version directory is complete.
8. **Old Revision retention**: never delete or overwrite the old published
   version unless separately authorized and after explicit supersession.
9. **Publication confirmation**: reopen the published SQLite and Manifest,
   verify hashes and identities, and only then return `PUBLISHED`.

Two files cannot be made a native single atomic unit. Therefore, initial
Publication must not expose the SQLite until the Manifest and SQLite are both
present and hash-verified. Pointer switches must only target a fully verified
version. On a filesystem that cannot prove rename/replace exclusivity,
checked replacement or pointer atomicity, publication is `NO-GO -
EXCLUSIVE WRITE NOT PROVEN`.

Existing asset pairs may use exact backups and rollback as historical
implementations do, but future publication must prefer immutable version
directories to reduce pair ambiguity.

## 10. Lock, concurrency and repeated publication

The persistence transport must be Node-only and use one single-Writer lock per
future asset root.

Lock requirements:

- acquire with exclusive-create (`wx`) or an equivalent OS-proven exclusive
  primitive;
- write a durable lock record containing format, version, operation ID and
  publication target;
- use a lock timeout and return `LOCK_CONFLICT`, not wait indefinitely;
- acquire before any candidate write or publication mutation;
- release only after success, controlled failure or proven reconciliation;
- a process exception must leave journal evidence sufficient for later
  inspection;
- lock release must not itself delete or alter published assets;
- repeat publication of the exact same candidate is an idempotent no-op;
- competing versions or source identities are rejected, not merged.

A file existence check alone is not exclusive-write proof. The writer must use
the existing exclusive lifecycle pattern or an adapter that independently proves
the same guarantee.

If exclusive mutation, staging and pointer publication cannot be proved,
return `NO-GO - EXCLUSIVE WRITE NOT PROVEN` and perform no write.

## 11. Interruption and recovery

The operation journal must be durable, versioned and bound to:

- operation ID;
- formula/dataset/revision identity;
- candidate SHA-256;
- Manifest SHA-256;
- source identity;
- phase;
- selected publication target;
- previous pointer identity.

Recovery cases:

### CASE-01: interruption before validation

- Durable Evidence: lock and/or journal may exist; no candidate is confirmed.
- Visible Published Version: none changed.
- Recovery: discard candidate if no complete byte set exists.
- Automatic recovery: allowed for cleanup only.
- Human intervention: required if lock/journal identities are inconsistent.

### CASE-02: interruption during SQLite transaction

- Durable Evidence: in-memory or candidate database may be partial.
- Visible Published Version: none changed.
- Recovery: a transaction must be rolled back or a disposable candidate removed.
- Automatic recovery: allowed for disposable candidates.
- Human intervention: required if a formal candidate or existing database may
  have been externally modified.

### CASE-03: interruption after candidate generation

- Durable Evidence: committed candidate SQLite SHA-256 and candidate journal.
- Visible Published Version: none changed.
- Recovery: if COMMIT is confirmed, perform Candidate export/Durable Write,
  reopen and complete validation; complete the Manifest or discard only after
  Candidate validation, or leave uncertain state as `RECOVERY_REQUIRED`.
- Automatic recovery: allowed only from complete, identity-matched evidence.
- Human intervention: required if candidate integrity or source identity is
  ambiguous.

### CASE-04: interruption after Manifest generation

- Durable Evidence: candidate SQLite and Manifest hashes.
- Visible Published Version: none changed.
- Recovery: recompute and compare both; continue only if the pair matches.
- Automatic recovery: allowed for exact pair verification.
- Human intervention: required on mismatch or missing component.

### CASE-05: interruption after staging
- Durable Evidence: complete staged SQLite, Manifest and journal.
- Visible Published Version: none changed unless external mutation occurred.
- Recovery: reopen the persisted Candidate, repeat identity/schema/foreign-key/
  integrity/business-record checks, then continue publication or discard.
- Automatic recovery: allowed only if the writer can prove target state
  unchanged.
- Human intervention: required on concurrent target change or backup ambiguity.

### CASE-06: interruption during file publication

- Durable Evidence: staged files, optional backups and journal.
- Visible Published Version: one or both target files may be transitional.
- Recovery: restore exact originals from verified backups, or finish only if
  the immutable version is complete and verified.
- Automatic recovery: allowed only with exclusive recovery lock and proof of
  ownership.
- Human intervention: required for missing backups or divergent external files.

### CASE-07: interruption before Current pointer switch

- Durable Evidence: complete immutable version files and Manifest.
- Visible Published Version: old pointer remains current.
- Recovery: verify version, then resume pointer switch or leave old pointer
  with `RECOVERY_REQUIRED`.
- Automatic recovery: permitted for an exact, unchanged candidate.
- Human intervention: required for formula pointer mismatch or concurrent write.

### CASE-08: interruption after Current pointer switch

- Durable Evidence: new pointer and complete version files.
- Visible Published Version: new pointer may already identify the new version.
- Recovery: reopen and verify new SQLite/Manifest pair and journal identity.
- Automatic recovery: allowed only after complete verification.
- Human intervention: required if confirmation, hash or identity is ambiguous.

### CASE-09: interruption before publication confirmation

- Durable Evidence: pointer and version files may be complete.
- Visible Published Version: product visibility depends on whether the pointer
  was switched.
- Recovery: do not infer success; run exact reopen/hash/read checks.
- Automatic recovery: allowed to confirm and finalize only; it must never
  publish based on journal inference alone.
- Human intervention: required on `PUBLICATION_INTERRUPTED`,
  `RECOVERY_REQUIRED`, or failed confirmation.

An uncertain state must never be promoted to PUBLISHED. A lock with no journal
is not automatically recoverable. Existing lifecycle evidence requires separate
proof that no publication occurred.

## 12. Error model

Every diagnostic must include a stable code, human-readable message and relevant
identity. It must not return only `false` or `Unknown error`.

Required categories:

### Input errors

- `INVALID_INPUT`
- `INVALID_FORMULA`
- `INVALID_DATASET`
- `INVALID_REVISION`
- `INVALID_SCRIPTURE_IDENTITY`

### Database errors

- `DUPLICATE_ID`
- `UNKNOWN_PARENT`
- `CROSS_REVISION_REFERENCE`
- `SQLITE_VALIDATION_FAILED`
- `UNSUPPORTED_SCHEMA`

### Publication errors

- `MANIFEST_MISMATCH`
- `HASH_MISMATCH`
- `LOCK_CONFLICT`
- `PUBLICATION_INTERRUPTED`

### Recovery errors

- `RECOVERY_REQUIRED`

Additional existing-style implementation codes may provide detail, but they
must map to one of these categories and must identify the failed entity or file.
Input errors must distinguish bad UNIT-C data from source identity mismatch.
Database errors must distinguish transaction, foreign-key and reopen failures.
Publication errors must distinguish staging, backup, replacement and pointer
failures. Recovery errors must distinguish proven safe recovery from uncertain
state requiring a human.

No error may silently reinterpret an unknown, partial or interrupted
publication as success.

## 13. Historical Mark/Luke relationship

Historical Mark/Luke assets and data remain unchanged:

- no migration;
- no overwrite;
- no rewrite;
- no regeneration;
- no Manifest change;
- no Revision change;
- no source identity change.

Future chains use UNIT-C input. Historical data may be read by a later adapter,
but historical v3 is not a prerequisite for future formula persistence.

Future Formula data must not alter historical v3 publication status or current
revision.

## 14. UNIT-D2 minimal implementation proposal

UNIT-D1 does not authorize D2. The minimum future D2 unit should be:

- Node-only;
- disposable output root;
- one Formula;
- one Dataset;
- one DRAFT to VALIDATED candidate Revision;
- no formal publication;
- no product assets or Manifest cutover;
- no Formula Index wiring;
- no historical asset write;
- no full multi-revision or pointer lifecycle.

D2 should prove:

1. UNIT-C input validation for one accepted formula;
2. formula/dataset identity consistency;
3. SQLite candidate creation inside `BEGIN`/`COMMIT`, with transaction-visible
   checks before `COMMIT`;
4. foreign-key and integrity checks before `COMMIT`;
5. post-`COMMIT` export, Disposable Root Durable Write and persisted candidate
   reopen;
6. complete candidate semantic read-back from the reopened file;
7. rejection of invalid formula, Dataset, Revision, cross-Revision and Scripture
   identity;
8. rollback with no partial Revision on a business-table failure.

Suggested future implementation files, only if separately authorized:

- a future Core persistence model/validator under
  `src/core/futureThemeChain/persistence/`;
- a Node-only candidate lifecycle under
  `scripts/future-theme-chain/`;
- focused synthetic tests under `tests/core/futureThemeChain/` and
  `tests/platform/sqlite/`;
- a Node-only integration test using an OS-temporary disposable root.

D2 must stop conditions:

- unsupported schema or no new schema decision;
- exclusive-write proof unavailable;
- no clean candidate rollback;
- failed reopen or integrity verification;
- partial Revision write;
- formula/Dataset lineage conflict;
- any attempt to publish or expose the candidate as product.

Required D2 tests should include:

- valid `n+644` and `n+737` synthetic candidates;
- rejected `n+755`;
- formula/Dataset mismatch;
- duplicate IDs;
- unknown parent;
- cross-Dataset Revision reference;
- cyclic Revision and Chapter relationships;
- transaction rollback for each business-table failure;
- reopened SQLite equality;
- foreign-key failure;
- integrity failure;
- invalid Scripture identity;
- repeated exact candidate no-op behavior;
- no writes to historical assets.

UNIT-D2 is NOT AUTHORIZED by this contract.
