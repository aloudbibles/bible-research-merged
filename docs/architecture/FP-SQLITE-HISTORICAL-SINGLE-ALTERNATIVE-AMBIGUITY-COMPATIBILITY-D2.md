# Historical Single-Alternative Ambiguity Compatibility D2

Record: FP-SQLITE-HISTORICAL-SINGLE-ALTERNATIVE-AMBIGUITY-COMPATIBILITY-D2

Adopted review verdict:
`ACCEPT_CLASS_BASED_VALIDATION_WITH_EXPLICIT_RECORD_AUTHORIZATION`.

Implementation entry: `master` at
`f61ecc5d5bc06f7b69a810753175f8d248ff0312`, clean worktree/index.
Status: IMPLEMENTED / INDEPENDENTLY ACCEPTED.
Accepted implementation checkpoint:
`70aac077711c973273e969e997aa03c7fbe011b4`.
Independent implementation review verdict: `ACCEPT_WITH_NONBLOCKING_FINDINGS`.
Blocking findings: 0. Non-blocking implementation findings: 0.
Informational findings: 1.

`D2-REV-INFO-001`: CLOSED BY DOCUMENTATION CLARIFICATION.
The pre-existing persistence-core opening status described the historical F-1
remediation checkpoint without clearly distinguishing its later acceptance.
The clarification preserves that checkpoint and records F-1's subsequent
independent acceptance and closure. This informational documentation ambiguity
does not reopen F-1, require implementation remediation, modify D1, alter the
schema, or weaken compatibility or ordinary modern validation boundaries.
This reconciliation consumes the completed review without repeating its audit
or modifying the accepted implementation.

## Authority and D1 treatment

[D1](FP-SQLITE-HISTORICAL-AMBIGUITY-COMPATIBILITY-D1.md) remains unchanged
as historical first-case provenance. Its deliberate MY S06 record-specific
design was a bounded first implementation, not a general class model.
D2 supersedes only D1's active record-specific expansion boundary: shared
class validation is reusable, while each privileged record still requires
explicit repository-controlled authorization.

Only Passage A MY S06 TARGET_ROLE and Passage B MY B1 ACTION are authorized.
The D2 capability gate authorizes no Passage C/D entry, future record, automatic
fallback, modern-generation exception, historical import or production provisioning.
Passage A's independently accepted isolated acceptance remains unchanged.
Later Passage B status: historical SOURCE preservation COMPLETE; historical
import preparation COMPLETE / INDEPENDENTLY ACCEPTED; FP02A-B-PREP-AUD-001 CLOSED.
Isolated Persistence Acceptance PASS (`PASSAGE_B_PERSISTENCE_ACCEPTANCE_PASS`):
46 committed assertions, 46 passed / 0 failed; negative probes 30 / 30 PASS.
Historical calibration persistence-validation: COMPLETE / ACCEPTED / CLOSED.
MY B1 ACTION retained AMBIGUOUS, NONE / null selection and exactly one ACT_ATTACK
alternative: ordinary path REJECTED AS REQUIRED, D2 ACCEPTED, round-trip PASS.
No other Passage B field gained D2 privilege. The [closure status](HISTORICAL-CALIBRATION-ARTIFACT-IMPORT-PREPARATION-ACCEPTANCE-001.md#passage-b-historical-persistence-acceptance-closure)
consumes the completed acceptance without changing D2 authorization or design.
Production historical import, production Fingerprint adoption, automatic
provisioning and Passage C/D imports remain NOT AUTHORIZED.

## Class eligibility is not record authorization

The explicit historical representation must retain:

- kind `HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION`;
- classification `HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY`;
- historical outcome `AMBIGUOUS`, historical selected concept `NONE`;
- exactly one non-empty/non-whitespace alternative;
- a non-empty/non-whitespace reason and retained historical diagnostics;
- a non-empty relevant raw observation, preserved separately from resolution;
- resolvable approved provenance and no proposal.

The source's lowercase `none` for B1 means no selected concept; the existing
historical persistence representation uses `NONE`, projected to SQL NULL.
No reason, observation, diagnostic, alternative, or source-range rewriting
is performed by the validator.

The shared shape supports the actual field enum: ACTOR_ROLE, ACTION,
TARGET_ROLE, RESULTING_STATE, ORDERING, SEMANTIC_RELATION. There is no
RELATION_OR_ORDERING enum. Supporting a field shape grants no record authority.

Ordinary modern ConceptResolution validation is semantically unchanged:
AMBIGUOUS with a null selection and zero/one alternatives remains invalid;
at least two distinct non-empty alternatives remains valid. Compatibility
cannot rescue an unrelated invalid Step, Resolution, proposal, or draft.
The ordinary persistence port and ordinary generation contract are unchanged.

## Private declarative record authorization

`APPROVED_HISTORICAL_AMBIGUITIES` in
[the Core validator](../../src/core/fingerprint/fingerprintPersistenceValidation.ts)
is a private, deeply frozen declarative array, not a caller-provided registry.
Shared validation looks up its exact internal context identifier and checks
the entry's experiment, canonical Passage tuple, analyst, AI generator identity,
Method, Step label/order/range, field, classification, outcome, no-selection,
alternative, reason, textual anchor, information loss, added premise and
forced-fit warning. It also checks the source-bound Step summary, all five raw
observations, uncertainty and three pressure flags.

Entries retain a repository source/preparation reference. These references
are provenance pointers, not runtime filesystem approval reads. Caller booleans,
hashes, copied approval objects, environment variables, registry additions,
unknown identifiers and same-shaped unapproved records cannot confer authority.
Opaque artifactKey is caller-controlled Artifact identity only, never approval.

| Record | Approved provenance and exact identity |
|---|---|
| A | FP-MVP-02A / MY / METHOD_B / Luke 15:11-32 / S06, order 6, sourceRange `Luke 15:28` / TARGET_ROLE / ROLE_CHILD |
| B | FP-MVP-02A / MY / METHOD_B / 1Sam 24:1-22 / B1, order 1, exact SOURCE range / ACTION / ACT_ATTACK |

A internal context:
`FP-MVP-02A:MY:S06:TARGET_ROLE:HISTORICAL_PROTOCOL_CONTEXT`.
A evidence:
`FP-MVP-02A-PASSAGE-A-METHOD-B-MY-RECOVERED-SOURCE`.
Generator: AI / MY. Authority includes the unchanged
[A prepared record](../contracts/fp-mvp-02a/passage-a-import-preparation/my.prepared.json)
and [A SOURCE](../contracts/fp-mvp-02a/FP-MVP-02A-PASSAGE-A-METHOD-B-MY-RECOVERED-SOURCE.md).

B internal context:
`FP-MVP-02A:MY:B1:ACTION:HISTORICAL_PROTOCOL_CONTEXT`.
B evidence:
`FP-MVP-02A-PASSAGE-B-METHOD-B-MY-RECOVERED-SOURCE`.
Generator: AI / MY / M365 Copilot. The exact Chinese reason, raw observations,
uncertainty, EN DASH source range and historical diagnostics come from
[MY B SOURCE](../contracts/fp-mvp-02b/FP-MVP-02A-PASSAGE-B-METHOD-B-MY-RECOVERED-SOURCE.md),
not an arbitration summary. Its preserved SHA-256 is
`d830beee7bef6ee198f0ebace59e6dc9f84ab0fc575ac3c9a9e85584366a9834`.
This digest identifies preserved evidence; it is not an API approval credential.

## API and runtime receipts

The generalized types use HistoricalSingleAlternativeAmbiguityCompatibility
names; existing HistoricalAmbiguityCompatibility type names remain aliases.

`validateHistoricalSingleAlternativeAmbiguityCompatibilityClass` checks
structural eligibility and relevant observation presence, not write authority.
`prepareHistoricalSingleAlternativeAmbiguityCompatibilityWrite(command, draft)`
validates the complete actual draft and approved record before issuing a receipt.
The receipt is deeply frozen and runtime-recognized in a private WeakMap.
Copied, serialized, cast, spread, descriptor-cloned and proxied receipts are
not recognized.

The new receipt retains a private canonical signature of the complete validated
draft, including artifactKey, null initial lineage, Step/Resolution identities,
observations, diagnostics, source context and surrounding witness/vocabulary/
metadata. Changes to any bound semantic content reject use. Normal canonical
Step ordering remains supported; it is not mutation authority.

Legacy `prepareHistoricalAmbiguityCompatibilityWrite(command)` remains callable
only for the existing A approval and retains `MY_S06_TARGET_ROLE_ONLY`.
Because that call never received a draft, it issues a provisional command receipt:
its first successful actual-draft validation binds the complete canonical draft.
Before that first binding it cannot bypass source, observation, generator or
whole-draft checks; after binding it cannot be reused for changed content.
It cannot prepare B or an unknown record.

`appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(receipt, draft)`
is the separate compatibility operation. Legacy
`appendHistoricalAmbiguityCompatibilityRevision` delegates to it. Ordinary
`appendRevision` does not recognize compatibility. The existing queue and
transaction path reject any compatibility write after Artifact history exists.
Only Revision 1, null parent/supersedes, and exactly one privileged Resolution
are permitted. Payloads are validated/copied before asynchronous storage work.

## Storage, legacy reads and rollback

NO SCHEMA CHANGE. NO MIGRATION. SQLite application_id and user_version 2 remain
unchanged; [fingerprintSchema.sql](../../src/platform/sqlite/fingerprintSchema.sql)
is byte-unchanged.

The existing D1 storage discriminator/envelope is retained for A and reused for B:
`HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE` with its complete historical
resolution. Relational rows retain AMBIGUOUS, SQL NULL selection, one ordered
alternative and exact diagnostics. Canonical snapshots retain the explicit
variant and original suppliedArtifact; complete hashes/equality checks remain.

Load accepts the authorized legacy D1 A representation without rewriting its
stored bytes or upgrading it. It cross-checks approved provenance and raw
observations, relational rows, envelope, snapshot and suppliedArtifact.
Malformed, unmarked, mismatching or coherently substituted unapproved
representations fail closed, including recomputed snapshot hashes.
The existing transaction rolls back Passage, witness, vocabulary, Artifact,
Revision, Step, Resolution, alternative and proposal insertions on failure.
Read-valid content is not a runtime receipt or new import authority.

## Tests and validation

Core tests cover class/approval separation, exact preserved A/B evidence,
ordinary rejection, all real fields, unknown/wrong provenance and Passage,
Step/binding/diagnostic/observation near-misses, caller approval attempts,
forged/frozen/serialized receipts, complete-draft mutation, legacy first-use
binding, non-initial lineage and unrelated invalid records.

SQLite tests cover exact B1 diagnostics/null/singleton rows, complete
save/load/export/dispose/new-instance reopen equality, initial-history rejection,
rollback, coherent source/observation/diagnostic corruption, envelope/snapshot/
suppliedArtifact/unmarked/selection/alternative corruption, and unchanged D1 A
read bytes. Existing A and persistence regressions remain.

Controlled B tests use only exact B1 with minimal valid surrounding scaffolding;
they are not B import preparation. GROK B1 ACT_ATTACK remains ordinary; MY
multi-alternative AMBIGUOUS remains ordinary. ACT_REQUEST and ACT_PROMISE remain
PROPOSED NEW_CONCEPT_PROPOSAL, not adopted Active Seed members.
No frozen vocabulary or preservation package is edited.

Final validation:

| Gate | Result |
|---|---|
| Focused Core | PASS: 171 tests |
| Focused SQLite | PASS: 131 tests; combined 2 files / 302 tests |
| Production strict `npx tsc --noEmit` | PASS |
| Explicit strict focused-test type-check | PASS |
| Production `npm run build` | PASS |
| Default `npm test` | PASS: 45 files / 1192 tests, twice |
| Existing dependency/architecture checks | PASS: 15 research + 5 Platform checks in the default suite |
| Whitespace/diff checks | PASS |
| Protected bytes | PASS: 32 protected files byte-identical to entry Git blobs |
| B manifest | PASS: all 9 preserved byte lengths and SHA-256 values |
| B preparation directory | ABSENT |

The explicit test check used the existing TypeScript runner with
`--ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler
--module ESNext --skipLibCheck --types 'vite/client,node'` and the focused Core
and SQLite test paths. No dependency, configuration, worker or timeout changes
were made. Initial focused attempts exposed new test-scaffolding errors that
were corrected; final focused, strict and full gates passed. Neither full-suite
run failed, so individual full-suite failure reruns were unnecessary.

A separate temporary controlled check compiled the predecessor implementation
directly from the entry Git objects, wrote the minimal approved A fixture only
to an in-memory predecessor database, and reopened its exported bytes with D2.
Complete loaded equality and byte-identical post-read export passed. This
verifies actual predecessor-produced D1 storage, not only a new D2 write in D1
shape. It used no baseline substitution, repository source mutation, persistent
database, full historical import or acceptance execution. Its temporary script
was removed; this check is not the independent implementation review.

## Next gate at the D2 acceptance checkpoint (historical)

FP-MVP-02A PASSAGE B HISTORICAL IMPORT PREPARATION — RESUMPTION.

The acceptance/status reconciliation commit is the authoritative starting
checkpoint for that separate resumption. Do not begin automatically.
This gate creates no Passage B preparation package and executes no persistence
acceptance or historical import. Frozen phases, retained findings, deferred
multi-input assessment and all other exclusions remain unchanged.

That resumption and the later isolated acceptance are now complete as recorded
in the closure status above. Passage B historical calibration Persistence work
is CLOSED; no next Passage or production import is automatically authorized.
