# Fingerprint SQLite Persistence Core V1

Status: IMPLEMENTED / PENDING INDEPENDENT REVIEW. This separately authorized
product persistence slice does not revise the frozen research phases or FP-MVP-01.
The implementation checkpoint is the commit introducing this document; resolve
its exact hash with `git log -1 --format=%H -- docs/architecture/FINGERPRINT-SQLITE-PERSISTENCE-CORE-V1.md`.
The final execution report records that hash after commit, avoiding a circular
self-referential commit hash inside the committed document.

## Boundary and API

- [Core types/port](../../src/core/fingerprint/FingerprintPersistence.ts) and
  [validation](../../src/core/fingerprint/fingerprintPersistenceValidation.ts)
  remain Platform/UI-independent.
- [SqliteFingerprintRepository](../../src/platform/sqlite/SqliteFingerprintRepository.ts)
  reuses the existing `initializeSqlJs` and `WebCryptoSha256Provider`. SQLite stays
  in Platform; there are no Node-only production imports.
- `open({ databaseBytes?, wasmBinary? })` creates or reopens an independently
  owned Fingerprint database. `exportDatabase()` returns SQLite bytes; `dispose()`
  closes the owned resource. The caller must durably store exported bytes. A
  SQL transaction alone does not claim browser/file durability.
- The public operations resolve Passage, witness, frozen vocabulary and artifact;
  append/load/list revisions; and append/list independent review decisions.
  There is no content-update, deletion, SQL-access or generation API.
- Calls on one repository are serialized, including hashing, export and reads.
  A complete revision (including newly resolved entities) is one transaction.
  Failure rolls back; a review is a separate bounded transaction.

## Identity, history and evidence

Passage identity is the exact `(bookCode, startChapter, startVerse, endChapter,
endVerse)` tuple. `bookCode` uses the existing Core OSIS catalog; chapter bounds
reuse that catalog. Verse availability and cross-versification are not inferred.
Overlapping/nested ranges remain distinct. Labels and timestamps are metadata;
resolving an existing entity returns its original metadata without rewriting it.

The witness references Work/language/source version and an optional hash, not
Scripture text. NULL and present-empty source identity remain distinct. One
Passage may reference multiple witnesses. V1 deliberately has one
`PASSAGE_FINGERPRINT` artifact per Passage, independent of Work and method;
any future artifact category/discriminator needs a separately authorized change.

Repository-generated IDs are kind-prefixed UUID text. Step/resolution/proposal
IDs are application-supplied durable text, not local Step labels; callers must
supply `step:`, `resolution:` and `proposal:` namespaced, globally unique row
identities for each new revision. Duplicate
identities fail atomically. Revision numbers append contiguously per artifact.
Parent/supersedes links must refer to earlier revisions of the same artifact.
Old revisions, witnesses and vocabulary remain loadable.

Raw observations are separate from the six closed resolution fields.
FP-MVP-01's actorRole/action/target/stateChange/relationToPrevious comparison
types are not reused or altered: they do not represent observations versus
controlled resolutions, diagnostic pressure, revisions or review decisions.
There is no automatic conversion/normalization or comparison integration.
Steps use positive contiguous explicit orders; resolutions retain their supplied
local order; alternatives remain relational and ordered. Gaps/corruption are
rejected, not repaired. Optional evidence preserves empty text versus NULL.

Each proposal belongs to its revision/Step/resolution, remains unadopted, and
cannot change a vocabulary snapshot. V1 supports exactly one proposal on a
`NEW_CONCEPT_PROPOSAL` resolution. Ambiguous resolutions have no selected
Concept and at least two alternatives. Resolution codes are retained references,
not proof of semantic adequacy or Concept lifecycle adoption.

Vocabulary definition JSON is frozen and SHA-256 identified together with its
code/version. A changed definition has a different identity even under the same
code/version. No Concept graph is implemented.

Reviews remain separate append-only records; they never rewrite generation
metadata or infer human confirmation from successful persistence. Review order
is stored `createdAt` text followed by `reviewId` as a deterministic tie-breaker.
Timestamps/actor labels are supplied metadata, not actor authentication.

## Schema and corruption boundary

[fingerprintSchema.sql](../../src/platform/sqlite/fingerprintSchema.sql) defines
ten domain tables. The eleventh logical requirement, migration/version metadata,
uses SQLite `application_id` (`BRFP`) plus `user_version = 1`, rather than a
duplicate migration table/framework. Only an empty unversioned database is
bootstrapped; reopening verifies all required tables/indexes/trigger definitions,
SQLite integrity and foreign keys. Unknown/foreign/altered schemas fail closed.
The old unwired `schema.sql`, Scripture databases and all IndexedDB stores are
unchanged. No WAL assumption is made.

Foreign keys are enabled/checked on open and each operation, and restored after
`sql.js` export resets connection PRAGMAs. Cross-context proposal ownership and
lineage are constrained relationally; witness-Passage and sequential revision
insertion also have a database trigger. APIs, not access control over arbitrary
external SQLite editors, enforce semantic append-only operation.

Each revision stores canonical sorted-key JSON containing both the complete
supplied artifact and its resolved product revision. This preserves supplied
metadata even when canonical identity resolution returns earlier metadata.
SHA-256 is computed from those exact persisted bytes. Load reconstructs the
supported object from relational rows, then validates ordering, vocabulary hash,
snapshot hash, complete projection equality and supplied-artifact consistency.
The snapshot is a cross-check, never a replacement for relational persistence.
Unknown extensions are lossless JSON; unknown top-level/domain fields and
non-JSON values are rejected. There are no silently dropped supported fields.
These hashes detect accidental corruption, not maliciously recomputed hashes or
authenticated review edits. No secrets belong in supplied JSON or actor labels.

Structured errors distinguish schema initialization, validation, conflict,
missing reference, corrupt data, transaction/rollback failure and disposal.
An absent revision is `null`; corrupt data is never an empty success result.

## Verification and exclusions

The [synthetic fixture](../../tests/platform/sqlite/fingerprintFixture.ts) contains
three Steps, all six field codes, all five outcomes, ordered alternatives,
an unadopted proposal, all pressure flags, information-loss/added-premise/forced-fit
findings, extensions and an independent review. It contains no copied Bible text.
Tests export bytes, dispose the original connection, open a new `sql.js`
database, and deep-compare every supported field, snapshot/hash and review.
They also cover identity, history, schema preservation, constraints, ordering,
late SQL rollback, concurrent calls and fail-closed corruption.

Validation commands:

```text
npm test -- tests/platform/sqlite/SqliteFingerprintRepository.test.ts tests/core/fingerprint/fingerprintCompare.test.ts
npx tsc --noEmit
npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck --types 'vite/client,node' tests/platform/sqlite/SqliteFingerprintRepository.test.ts
npm run build
npm test
git diff --check
```

There is no configured lint script. The complete suite includes existing
dependency-direction checks. No dependencies/configuration are added.

Final implementation validation: focused tests 2 files / 232 PASS (52 persistence,
180 unchanged FP-MVP-01); default full suite 44 files / 942 PASS, including 15
architecture and 5 Platform dependency-direction checks; production type-check,
strict test type-check and build PASS. The first explicit test type-check command
failed because PowerShell converted unquoted `vite/client,node` into one
space-separated type name; quoting that argument as above passed without a
dependency or configuration change. No implementation test failed.
The first staged `git diff --cached --check` flagged CRLF as trailing whitespace
in newly authored files. Those files were normalized to the existing Git index's
LF convention; no Git configuration, frozen fixture or attributes were changed.

Out of scope: comparison persistence/algorithms, AI/provider/generation
integration, UI, Concept adoption/graph, Scripture text duplication, external
database writes, MACULA/SVO dependencies, synchronization and subsequent units.
Successful implementation validation is not independent acceptance.
