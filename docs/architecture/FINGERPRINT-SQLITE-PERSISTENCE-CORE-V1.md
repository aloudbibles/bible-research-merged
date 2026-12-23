# Fingerprint SQLite Persistence Core V1

Status at the historical F-1 remediation checkpoint:
F-1 REMEDIATION IMPLEMENTED / PENDING INDEPENDENT RE-AUDIT.
The original implementation checkpoint
`10d9ba82985c1c863d2957dc8a1eefdac63cd533` received
`REJECT_PENDING_REMEDIATION`; implementation does not independently close F-1.
The governing decision is `FP-SQLITE-F1-REMEDIATION-DECISION-001`, supplied by
the researcher, with explicit authorization for this bounded implementation gate.
This separately authorized product persistence slice does not revise the frozen
research phases or FP-MVP-01. The remediation checkpoint is the commit updating
this document for F-1; its hash is reported after commit without a circular
self-reference. Historical calibration import remains unauthorized until
independent acceptance of F-1.

The opening narrative records that historical remediation checkpoint, not
current status. F-1 was subsequently CLOSED / REMEDIATED / INDEPENDENTLY ACCEPTED;
the current accepted persistence authority and later acceptance/status record
`FP-SQLITE-F1-ACCEPTANCE-RECONCILIATION-001` are recorded in
[AGENTS.md](../../AGENTS.md). `D2-REV-INFO-001` is CLOSED BY DOCUMENTATION
CLARIFICATION only; F-1 is not reopened and no implementation remediation
is required.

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
- `resolveArtifact(passageId, artifactKey, createdAt)` requires an explicit,
  non-empty caller-supplied key. `FingerprintRevisionDraft.artifactKey` selects
  the Artifact before `appendRevision` allocates its local revision number.
  Loaded revisions retain that key in `revision.artifact.artifactKey`.
- Calls on one repository are serialized, including hashing, export and reads.
  A complete revision (including newly resolved entities) is one transaction.
  Failure rolls back; a review is a separate bounded transaction.

## Separately authorized Prepared import acceptance boundary

The [pure Core projector](../../src/core/fingerprint/import/projectPreparedFingerprintImport.ts)
implements mapping contract `BRM_FP_PROVISIONING_IMPORT_V1`, not a Generator
generation contract. `FP_EFFICIENT_EXTRACTION`, parser name/version and any
supplied Guide metadata remain separate. It consumes existing Prepared bytes;
it never regenerates the package or infers missing Generator metadata.
Raw-byte Prepared/manifest/corpus hashes and ordered source identities, mapping,
pressure and observation-only vocabulary policies define a canonical,
timestamp-independent import identity. Step/resolution IDs are namespaced hashes
of import/Artifact/Passage/order/field identity. Repository-generated IDs and the
injected real import timestamp remain runtime metadata.

Each of the 117 chapters has one independent Artifact at Revision 1 with null
lineage. Each Step has exactly five UNRESOLVED_OBSERVATION fields, no selected
Concepts, alternatives or proposals. One shared snapshot
`BRM_FP_UNRESOLVED_OBSERVATION_ONLY` / `"1"` explicitly makes no claim about the
Generator's vocabulary. Witnesses are 117 Passage-bound references to one CUVS
Work/language/supplied-corpus tuple, not 117 Bible Works. The supplied corpus
hash is `a2dd8e57b358cf0a720441fb4174dacf67e799be67bf4660cda051324654682e`,
not the full CUVS legacy baseline hash.

The approved D12 correction retains the existing native booleans
`multiActionPressure`, `multiParticipantPressure`, `granularityPressure`.
False is only required storage encoding: every Step's
`extension.brmPreparedImport.pressureAssessment` retains status NOT_ASSESSED,
defaultBooleanEncoding false, source FP_PROVISIONING_IMPORT_V1, and all three
dimensions individually NOT_ASSESSED. Neither prose nor Step counts infer
pressure. `uncertainty` and `usabilityJudgment` are null. QC and BFC are retained
metadata, not generation outcomes or independent reviews.

Every Step nests its original extension, BFC, canonical range and source
coordinates under `extension.prepared`; importer metadata is separate under
`extension.brmPreparedImport`. Only S01 carries the chapter summary/QC/source,
Prepared/manifest/parser/corpus identities and relevant input anomalies.
Unknown JSON fields are retained, never flattened over importer fields.
Source TXT stays in an EXTERNAL HASH-BOUND EVIDENCE BUNDLE; no Base64 blob/table,
Scripture text duplication, schema change or compatibility bypass is added.

The concrete-only `appendInitialRevisionsAtomically(inputs)` validates all drafts
and initial lineage before queuing one operation/BEGIN IMMEDIATE. It checks all
target histories and same-Work/language conflicting corpus witnesses before
resolving or creating anything. An existing history returns TARGET_HISTORY_EXISTS
with input-indexed complete history; no business rows are written. Corrected
evidence/content or conflicting witnesses take precedence over partial history.
Projection classification is FAIL_IF_ALREADY_IMPORTED: ALREADY_IMPORTED,
PARTIAL_TARGET_HISTORY_CONFLICT, or CORRECTED_IMPORT_REQUIRES_AUTHORIZATION.
It never skips, merges, upserts or appends Revision 2. Otherwise all inserts
reuse the existing private insertion implementation; complete internal read-back
of all inserted revisions precedes COMMIT. Any failure rolls back the batch.
The generic Core port and public single-revision behavior remain unchanged.

The [acceptance tool](../../scripts/validate-fingerprint-sqlite-import.ts) is
invoked with `npm run fingerprint:validate-sqlite-import`. It accepts no output
path overrides and exclusively creates the named ignored disposable database
under `local-output/fingerprint-provisioning/fp-provisioning-01/sqlite-validation/`.
Existing outputs always fail closed; `--fresh` does not delete or overwrite them.
Directory-link redirects are rejected. All semantic, rollback and reopen gates complete in
memory before publication. Unique temporary files are byte-verified and
exclusively hard-linked to the three formal targets, with the PASS report last.
The published bytes and database/report hash are verified before success.
Publication is not a cross-file atomic filesystem operation: failure removes
only the current attempt's created outputs and temporary files and reports any
cleanup failure, without replacing or deleting pre-existing targets.
Real import timestamps are recorded and
preserved through reopen, but excluded from cross-database semantic identity.
Comparison A explicitly projects semantic fields and canonically compares all
native/provenance content. Comparisons B/C preserve all IDs, timestamps,
rawArtifactJson/contentHash and complete relationships without exclusions.
The tool and focused tests verify 117/117/1/117/117/485/2425/0/0/0 domain-table
counts, real SQL failure during chapter 39, all three conflict cases with
unchanged complete business state, and two fresh-instance reopens.
New full-batch tests have local 30-second execution budgets; existing tests,
runner configuration and dependencies are unchanged.

This is disposable isolated acceptance only, not production import, automatic
provisioning or independent acceptance. No user database, IndexedDB/cloud, UI,
Concept adoption, review/adjudication or later provisioning project is authorized.
At implementation validation time, the required focused suite, full default
suite, production build and strict affected type-check passed. Exact run counts
and output hashes remain in ignored validation artifacts.
The real disposable acceptance returned PASS for
the exact table counts, rollback/conflict probes and both reopen comparisons;
its database and JSON/text reports remain ignored local operational outputs.
The subsequent bounded review hardened publication, typed batch read-back
errors and unknown Passage/witness provenance isolation.
Fresh disposable acceptance of the revised implementation is required;
the preserved earlier outputs are historical results, not that fresh execution.
The package command uses `vite-node --script` so its guarded entry point runs;
an earlier default-mode invocation was a no-op, not an acceptance execution.

## Identity, history and evidence

Passage identity is the exact `(bookCode, startChapter, startVerse, endChapter,
endVerse)` tuple. `bookCode` uses the existing Core OSIS catalog; chapter bounds
reuse that catalog. Verse availability and cross-versification are not inferred.
Overlapping/nested ranges remain distinct. Labels and timestamps are metadata;
resolving an existing entity returns its original metadata without rewriting it.

The witness references Work/language/source version and an optional hash, not
Scripture text. NULL and present-empty source identity remain distinct. One
Passage may reference multiple witnesses and multiple independent
`PASSAGE_FINGERPRINT` Artifacts. Artifact identity is exactly
`(passageId, artifactType, artifactKey)`. The repository generates `artifactId`;
the caller supplies the durable product/idempotent resolution key `artifactKey`.
Same tuple resolves the original Artifact without rewriting incidental metadata;
a different key resolves a different Artifact. Keys are opaque and retained
exactly: persistence neither parses nor trims, normalizes or interprets them.
Generator/analyst, method, witness, vocabulary, content/hash, timestamp, Step
structure and insertion order do not determine Artifact identity.

Parallel analyst outputs are not automatically revisions of one another. Two
independent Artifacts on Luke 15:11-32 may both own revision 1; a correction of
only one appends its revision 2 while the other remains revision 1. Insertion
order does not change this meaning. Parent/supersedes relationships are explicit
and may not cross Artifact boundaries, including within the same Passage.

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
`NEW_CONCEPT_PROPOSAL` resolution. Ordinary modern `AMBIGUOUS` resolutions have
no selected Concept and at least two alternatives. Resolution codes are retained references,
not proof of semantic adequacy or Concept lifecycle adoption.

Vocabulary definition JSON is frozen and SHA-256 identified together with its
code/version. A changed definition has a different identity even under the same
code/version. No Concept graph is implemented.

Reviews remain separate append-only records; they never rewrite generation
metadata or infer human confirmation from successful persistence. Review order
is stored `createdAt` text followed by `reviewId` as a deterministic tie-breaker.
Timestamps/actor labels are supplied metadata, not actor authentication.
`review_decision` attaches to exactly one Fingerprint revision. Even
`CROSS_ANALYST_ARBITRATION` and `METHOD_ESCALATION_REVIEW` rows are single-revision
reviews, not complete multi-input cross-analyst/cross-method calibration
assessments. Multi-input assessment persistence remains deferred.

## Historical ambiguity compatibility

Status at the Slice 3 implementation checkpoint:
IMPLEMENTED / INDEPENDENT IMPLEMENTATION AUDIT PENDING / NOT YET ACCEPTED.
Slice 1 (`f9e52f2a3314b0db35e58b11bf637b31428e7d20`) implements the bounded Core
contract; Slice 2 (`da255a2e7ef13ad5254915378ba731627e4e73c8`) implements SQLite
write/read support. The [Decision record](FP-SQLITE-HISTORICAL-AMBIGUITY-COMPATIBILITY-D1.md)
is preserved separately; these implementation facts do not rewrite its status.

Normal ConceptResolution semantics remain unchanged: ordinary modern `AMBIGUOUS`
with fewer than two alternatives is invalid. The explicit historical
compatibility representation is distinct from ordinary ConceptResolution.
At the D1 first-case checkpoint, `HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY`
was limited to FP-MVP-02A Passage A / Method B / MY / S06 Target Role: the recovered
historical `AMBIGUOUS`, selected `NONE`, and single `ROLE_CHILD` alternative with
its retained diagnostics. It is historically valid under its historical
contract, not valid as ordinary modern-generation `AMBIGUOUS`.

Write admission requires the bounded prepared compatibility contract, validated
against the recovered source mapping and bound to the actual Artifact key,
Step and Resolution. Neither a caller-controlled historical boolean nor ordinary
extension JSON activates compatibility. Preparation is field-scoped, not
whole-Artifact readiness or import authority. The compatible Revision must be
the Artifact's initial `revisionNumber = 1`, with `parentRevisionId = null` and
`supersedesRevisionId = null`; prior history causes rejection, not Revision 2.

Persisted canonical data explicitly retains the historical variant and source
context, cross-checked against its explicit relational storage envelope.
Canonical snapshot/hash includes compatibility semantics. Load reconstructs the
distinct variant only from that explicit representation, validating source,
ordering, relational/snapshot equality and supplied-artifact consistency.
Malformed or unmarked one-alternative `AMBIGUOUS` states fail closed as corruption;
ordinary extension keys never select the compatibility contract. The current
bounded capability required no SQLite schema change; `user_version = 2` remains
unchanged. This does not promise schema-free support for future compatibility cases.

Controlled tests demonstrate exact export/dispose/reopen/load round trips and
reviews attached to the compatible loaded Revision without rewriting it.
A review decision, including `ACCEPTED`, does not convert compatibility into
modern-generation validity. Source-equivalence validation does not authenticate
original raw-paste bytes, historical chats, analyst personal identity or
cryptographic historical provenance. No comparison integration or Concept
adoption is added.

Later Passage A status: preparation COMPLETE / INDEPENDENTLY REVIEWED;
bounded Persistence Acceptance Execution PASS. GROK/MY historical Artifacts,
including MY S06 compatibility, are ACCEPTED IN ISOLATED ACCEPTANCE through
export/dispose/new-instance reopen. The [current authority/status record](../../AGENTS.md)
records the completed acceptance without changing this capability or schema
version 2. Production historical import and automatic provisioning remain
NOT AUTHORIZED.

Current D2 capability: IMPLEMENTED / INDEPENDENTLY ACCEPTED
under [D2](FP-SQLITE-HISTORICAL-SINGLE-ALTERNATIVE-AMBIGUITY-COMPATIBILITY-D2.md).
Independent implementation review verdict: ACCEPT_WITH_NONBLOCKING_FINDINGS.
Shared class eligibility is separate from private declarative record approval:
only A MY S06 TARGET_ROLE and B MY B1 ACTION are approved. The generalized
preparation API receives and binds the complete validated draft; the preserved
A command-only API binds the complete draft on first validated use and rejects B.
Both use runtime-recognized frozen receipts and the same separate transactional
compatibility append. Legacy A envelopes remain readable without byte rewriting;
B reuses that explicit envelope and complete relational/snapshot/suppliedArtifact
checks. Ordinary modern validation and schema version 2 are unchanged.
No caller approval registry, automatic fallback, modern exception, C/D authority,
new schema/migration or import execution is added.
Later Passage B status: historical SOURCE preservation COMPLETE; historical
import preparation COMPLETE / INDEPENDENTLY ACCEPTED; FP02A-B-PREP-AUD-001 CLOSED.
Isolated Persistence Acceptance PASS (`PASSAGE_B_PERSISTENCE_ACCEPTANCE_PASS`):
46 committed assertions, 46 passed / 0 failed; negative probes 30 / 30 PASS.
Historical calibration persistence-validation: COMPLETE / ACCEPTED / CLOSED.
GROK ordinary and MY ordinary/exact-B1-D2 persistence retain independent Artifacts
through export/dispose/fresh-instance reopen and complete semantic equality.
The [closure status](HISTORICAL-CALIBRATION-ARTIFACT-IMPORT-PREPARATION-ACCEPTANCE-001.md#passage-b-historical-persistence-acceptance-closure)
consumes that completed result without rerunning it or changing this capability.
Production historical import, production Fingerprint adoption, automatic
provisioning and Passage C/D imports remain NOT AUTHORIZED.

## Schema and corruption boundary

[fingerprintSchema.sql](../../src/platform/sqlite/fingerprintSchema.sql) defines
ten domain tables. The eleventh logical requirement, migration/version metadata,
uses SQLite `application_id` (`BRFP`) plus `user_version = 2`, rather than a
duplicate migration table/framework. Only an empty unversioned database is
bootstrapped; reopening verifies all required tables/indexes/trigger definitions,
SQLite integrity and foreign keys. Unknown/foreign/altered schemas fail closed.
F-1 adds the required `artifact_key` column and changes Artifact uniqueness to
`UNIQUE(passage_id, artifact_type, artifact_key)`, changing both physical and
semantic schema identity. Version 1 databases, including empty initialized V1
databases, are rejected, not migrated, rewritten or relabeled. No historical
calibration import was authorized under V1, and no migration engine is introduced.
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
The supplied draft's key, resolved Artifact's key and relational `artifact_key`
must agree; each participates in complete round-trip/corruption checks.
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
late SQL rollback, concurrent calls and fail-closed corruption. F1-01 through
F1-14 explicitly cover idempotency, parallel synthetic GROK/MY outputs (7/8
Steps), both insertion orders, Artifact-local numbering and corrections,
cross-Artifact lineage rejection at API/SQL boundaries, isolated revision lists,
complete export/dispose/reopen equality, multi-Artifact rollback and existing
single-Artifact history. Additional tests cover opaque exact keys, required
typed/structural key input, relational uniqueness, V1 rejection and key corruption.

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

Original implementation validation: focused tests 2 files / 232 PASS (52 persistence,
180 unchanged FP-MVP-01); default full suite 44 files / 942 PASS, including 15
architecture and 5 Platform dependency-direction checks; production type-check,
strict test type-check and build PASS. The first explicit test type-check command
failed because PowerShell converted unquoted `vite/client,node` into one
space-separated type name; quoting that argument as above passed without a
dependency or configuration change. No implementation test failed.
The first staged `git diff --cached --check` flagged CRLF as trailing whitespace
in newly authored files. Those files were normalized to the existing Git index's
LF convention; no Git configuration, frozen fixture or attributes were changed.

F-1 remediation validation: focused persistence/comparison tests 2 files /
254 PASS (74 persistence, including all F1-01 through F1-14; 180 unchanged
FP-MVP-01). Production and explicit strict test type-checks PASS; production
build PASS; repository-default full suite 44 files / 964 PASS, including
15 architecture and 5 Platform dependency-direction checks. Diff whitespace
checks PASS. No dependency, runner, timeout or configuration changes were made.

F-2's one-Artifact documentation is reconciled as a direct F-1 consequence,
pending independent adjudication. F-7's single-revision review limitation is
clarified only; multi-input assessments remain deferred. F-3 architecture-test
coverage, F-4 verse upper-bound/Work validation, F-5 non-AMBIGUOUS alternatives
and F-6 extra-schema-object handling remain NON-BLOCKING / RETAINED and unchanged.
No independent acceptance or finding closure is established by this gate.

Out of scope: comparison persistence/algorithms, AI/provider/generation
integration, UI, Concept adoption/graph, Scripture text duplication, external
database writes, MACULA/SVO dependencies, synchronization and subsequent units.
Successful implementation validation is not independent acceptance.
