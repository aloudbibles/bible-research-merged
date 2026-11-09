# HISTORICAL CALIBRATION ARTIFACT IMPORT PREPARATION
# AND PERSISTENCE ACCEPTANCE DEFINITION

Record ID:
FP-HISTORICAL-IMPORT-PREP-ACCEPTANCE-001

Project:
Bible Research Workbench / bible-research-merged

Repository:
C:\Projects\bible-research-merged

Authoritative Starting Baseline:
4287fecdbabe8793e92adbb09159399cb0c32fad

Branch:
master

Predecessor Accepted Persistence Baseline:
7bf3b1851a7cf8a54313878d912671f967e68b1c

Fingerprint SQLite Persistence Core V1 Status:
IMPLEMENTED / INDEPENDENTLY ACCEPTED

Acceptance Blockers:
0

Gate Type:
DEFINITION / PREPARATION AUTHORIZATION

This gate defines:

- import eligibility;
- provenance requirements;
- Artifact / Revision mapping;
- artifactKey assignment rules;
- canonical Passage mapping;
- source-evidence preservation;
- persistence-acceptance criteria;
- round-trip acceptance behavior.

This gate does NOT yet authorize writing historical calibration records
into a production Fingerprint SQLite database.

Current bounded Passage A status (later reconciliation):
Field-level preparation: COMPLETE / INDEPENDENTLY REVIEWED.
Independent preparation review: ACCEPT_WITH_NONBLOCKING_FINDINGS.
Bounded Persistence Acceptance Execution: PASS
(PASSAGE_A_PERSISTENCE_ACCEPTANCE_PASS); committed A1-A18 and P19-P25: ALL PASS.
GROK/MY historical Artifact round-trip: ACCEPTED IN ISOLATED ACCEPTANCE.
Production historical import and automatic provisioning: NOT AUTHORIZED.
The [current authority/status record](../../AGENTS.md) records MY S06 fidelity,
proposal preservation and FP02A-PREP-AUD-001's validated comparison rule.
The definition/authorization statements below retain the adoption-gate history;
they do not supersede this later result or authorize production import.

Current D2 capability (not an import-preparation execution):
[Historical single-alternative ambiguity compatibility D2](FP-SQLITE-HISTORICAL-SINGLE-ALTERNATIVE-AMBIGUITY-COMPATIBILITY-D2.md)
implements reusable class validation plus explicit private A MY S06 TARGET_ROLE
and B MY B1 ACTION approval. D1 remains historical first-case provenance;
ordinary validation, accepted A evidence/acceptance, and schema version 2 remain
unchanged; no migration. Status: IMPLEMENTED / INDEPENDENTLY ACCEPTED.
Independent implementation review verdict: ACCEPT_WITH_NONBLOCKING_FINDINGS.
D2 acceptance itself created no B preparation directory or prepared wrapper
and performed no persistence acceptance or historical import. The later
completed Passage B result is reconciled below; D2 authorization is unchanged.

## Passage B historical persistence acceptance closure

Closure entry: `master` at `d8534dbe4d6a68e7caac076b773297e7ebdb3968`,
clean worktree/index. This documentation-only reconciliation consumes the
completed isolated acceptance; it repeats neither preparation review nor
SQLite acceptance.

| Status | Final disposition |
|---|---|
| Passage | 1 Samuel 24:1-22 |
| Historical SOURCE preservation | COMPLETE |
| Historical import preparation | COMPLETE / INDEPENDENTLY ACCEPTED |
| FP02A-B-PREP-AUD-001 | CLOSED |
| Isolated Persistence Acceptance | PASSAGE_B_PERSISTENCE_ACCEPTANCE_PASS |
| Committed assertions | 46; 46 passed / 0 failed |
| Negative acceptance probes | 30 / 30 PASS |
| Historical calibration persistence-validation | COMPLETE / ACCEPTED / CLOSED |

Export, dispose, fresh repository instance, reopen, complete semantic equality,
transactional failed-write isolation and temporary database cleanup all PASS
in the consumed acceptance. These facts are not a new execution log or test run.

Both historical Artifacts are ACCEPTED FOR HISTORICAL CALIBRATION PERSISTENCE
VALIDATION, not adopted as production Fingerprints:

| Analyst | Persistence path | Revision / parent / supersedes | Steps | Historical Resolutions | Proposals | Round-trip |
|---|---|---|---|---|---|---|
| GROK | ORDINARY | 1 / null / null | 5 | 25 typed | 0 | PASS |
| MY / M365 Copilot | Ordinary except exact B1 D2 compatibility | 1 / null / null | 5 | 25 typed + 3 extension-preserved = 28 | 2 | PASS |

MY B1 ACTION retains historical outcome AMBIGUOUS, selected NONE / null and
exactly one ACT_ATTACK alternative. The ordinary path was REJECTED AS REQUIRED;
D2 compatibility was ACCEPTED and round-trip PASS. D2 privilege outside B1:
NONE within this Passage B acceptance; existing Passage A authorization is
unchanged. No class or record authorization is broadened.

MY's multi-ACTION round-trip is lossless: B2 ACT_WITHHOLD typed plus ACT_PROTECT
extension-preserved; B3 ACT_SPEAK typed plus ACT_WITHHOLD extension-preserved;
B4 ACT_REQUEST proposal typed plus ACT_SPEAK acknowledgment extension-preserved.
SOURCE order and complete payloads are PRESERVED; historical information loss
is NONE. The representation is unchanged.

ACT_REQUEST and ACT_PROMISE each remain NEW_CONCEPT_PROPOSAL, PROPOSED,
NOT ADOPTED; proposal persistence round-trip PASS. Active Seed adoption: NO.

All committed witness-provenance acceptance assertions PASS. CUVS remains
COORDINATOR_ATTESTED; zh-Hans remains PREPARATION_MAPPING_DECISION; historical
analyst metadata is false. sourceVersion and contentHash remain null /
NOT_ESTABLISHED; original witness-byte identity and historical witness-byte
authentication remain NOT_ESTABLISHED. Round-trip preserves those exact
boundaries, without upgrading any unknown into a historical fact.

GROK and MY retain distinct Artifact and Revision identities, with analyst-scoped,
distinct Step / Resolution identities. Cross-analyst lineage: NONE. Third
arbitration Artifact: NONE. Shared Passage/witness semantics create no shared
analyst persistence identity.

The [preservation package](../contracts/fp-mvp-02b/README.md) and
[preparation package](../contracts/fp-mvp-02b/passage-b-import-preparation/README.md),
including both hash-bound READMEs, manifests, fixtures and assertion definitions,
remain byte-unchanged checkpoint evidence. Their pending/not-executed statuses
describe their earlier preservation/preparation checkpoints, not current status;
this section and [AGENTS.md](../../AGENTS.md) record the later accepted result.
No fixtures or manifests are resealed merely for closure.

The acceptance proves that BRM Fingerprint Persistence faithfully preserves
these two historical calibration Artifacts. Production historical import,
production Fingerprint adoption and automatic provisioning remain NOT AUTHORIZED.
Neither analyst becomes the canonical production Fingerprint; arbitration does
not become a third Fingerprint, and neither proposal becomes an adopted Concept.
Passage C/D imports remain NOT AUTHORIZED.

Passage B historical calibration Persistence work is CLOSED. No SQLite execution,
production import, user database write, SOURCE or preparation semantic change,
Core, D2 or schema change occurs in this closure. Do not begin another Passage
automatically; the closure commit is the checkpoint for the next separately
authorized unit. The adoption-gate definition below remains historical authority,
not a reversal of this bounded acceptance or new production-import permission.

============================================================
1. PURPOSE
============================================================

The purpose of this gate is to prepare selected historical calibration
Fingerprint artifacts for a later real-data persistence acceptance test.

The project now has an independently accepted persistence model capable
of representing:

Passage
    ↓
Fingerprint Artifact 1..N
    ↓
Fingerprint Revision 1..N

The next question is therefore no longer:

Can the synthetic persistence fixture survive SQLite?

That question has already been answered.

The next question is:

Can the accepted persistence model faithfully preserve actual
Fingerprint research artifacts that were produced before the
persistence database existed?

This gate defines how that question shall be tested.

============================================================
2. HISTORICAL EVIDENCE PRINCIPLE
============================================================

Historical calibration data must be preserved according to what
actually existed.

Do not regenerate an old Fingerprint merely to make it easier to import.

Do not silently fill missing historical fields.

Do not merge competing analyst outputs merely because they concern the
same Passage.

Do not convert one analyst's Fingerprint into a revision of another
analyst's Fingerprint.

Do not rewrite early calibration results using later product decisions.

Do not replace unresolved historical values with later vocabulary.

Do not automatically adopt historical New Concept Proposals.

Do not normalize away historical disagreements.

Do not treat later arbitration as proof that earlier raw artifacts were
incorrect.

The database must preserve the historical research state.

Historical evidence must not be rewritten to fit the database.

============================================================
3. EVIDENCE PRIORITY
============================================================

When preparing an import artifact, source authority is:

PRIORITY 1
Exact frozen original structured analyst artifact

PRIORITY 2
Exact frozen analyst output preserved in historical conversation

PRIORITY 3
Byte-preserved or otherwise verified historical fixture

PRIORITY 4
Frozen structured cross-analyst assessment that explicitly reproduces
the underlying fields

PRIORITY 5
Historical recovery index or summary

A lower-priority source must never overwrite a higher-priority source.

A historical summary may establish provenance or status.

A summary must not be used to invent missing Step or Resolution content
for a supposedly complete Fingerprint Revision.

============================================================
4. IMPORT ELIGIBILITY CLASSES
============================================================

Every candidate historical item must receive exactly one preparation
classification:

IMPORT_READY_COMPLETE

IMPORT_READY_WITH_EXPLICIT_OPTIONAL_GAPS

HISTORICAL_EVIDENCE_ONLY

NOT_RECOVERABLE

IMPORT_READY_COMPLETE means:

the historical evidence contains sufficient structured information to
construct the supported Fingerprint persistence object without
inventing semantic content.

IMPORT_READY_WITH_EXPLICIT_OPTIONAL_GAPS means:

required persistence semantics are complete, while some optional
metadata was historically absent and remains explicitly absent.

HISTORICAL_EVIDENCE_ONLY means:

the item remains valuable research provenance but is not a complete
Fingerprint Revision under the accepted persistence contract.

NOT_RECOVERABLE means:

available evidence is insufficient even for a trustworthy structured
historical representation.

No item may be promoted to a stronger class for convenience.

============================================================
5. FIRST ACCEPTANCE DATASET
============================================================

The initial real-data persistence acceptance package should remain
small.

Its primary purpose is to exercise the accepted persistence semantics,
not to migrate all historical research.

The preferred initial package consists of:

A.
Passage A Method B / GROK frozen Fingerprint

B.
Passage A Method B / MY frozen Fingerprint

C.
Selected complete later Method B Fingerprint artifacts from Passages
B, C and D, but only where exact final structured source evidence can
be recovered and independently classified IMPORT_READY.

Passage A is the mandatory first real-data case because its two
independent Method B outputs directly exercise the accepted F-1
Artifact identity boundary.

Passages B/C/D are acceptance extensions, not a reason to weaken
Passage A source-integrity requirements.

============================================================
6. PASSAGE A IMPORT PREPARATION
============================================================

Passage A:

Luke 15:11–32

Experiment:

FP-MVP-02A

The recovered historical record states that two complete Method B
analyst artifacts are available:

Artifact candidate A:

Method:
B — Controlled Single-Pass

Analyst:
GROK

Step count:
7

Historical status:
FROZEN independent analyst output

Preparation classification:
IMPORT_READY_COMPLETE

Artifact candidate B:

Method:
B — Controlled Single-Pass

Analyst:
MY / M365 Copilot

Step count:
8

Historical status:
FROZEN independent analyst output

Preparation classification:
IMPORT_READY_COMPLETE

These two outputs must remain separate Fingerprint Artifacts.

They must not become Revision 1 and Revision 2 of one Artifact.

============================================================
7. PASSAGE A METHOD A BOUNDARY
============================================================

Recovered Method A analyst artifacts for Passage A are incomplete.

Therefore the Method A / GROK and Method A / MY raw analyst artifacts
must not be imported as complete Fingerprint Revisions unless the
complete historical structured originals are later recovered.

Current preparation disposition:

Method A / GROK:
HISTORICAL_EVIDENCE_ONLY

Method A / MY:
HISTORICAL_EVIDENCE_ONLY

Their recoverable Step counts, proposals, forced-fit findings and other
historical observations may remain external provenance.

They must not be converted into synthetic Fingerprint Revisions.

============================================================
8. PASSAGE A ASSESSMENT BOUNDARY
============================================================

The following historical Passage A material remains valuable:

Method A Cross-Analyst Assessment

Method B Cross-Analyst Assessment

Cross-Method A/B Assessment

Passage A closure/status evidence

However, these are not ordinary single-revision review records.

Current Fingerprint persistence provides:

review_decision
    ↓
one revision

It does not provide a general multi-input calibration-assessment store.

Therefore these Passage A assessments shall remain:

HISTORICAL_EVIDENCE_ONLY

for the present acceptance exercise.

Do not duplicate one assessment onto several Revisions merely to fit
the current schema.

Do not collapse a multi-input assessment into one revision's
review_decision.

Do not add assessment persistence in this gate.

============================================================
9. CANONICAL PASSAGE MAPPING
============================================================

Every IMPORT_READY Fingerprint artifact must resolve to one canonical
Passage identity.

The persistence Passage identity remains:

bookCode
startChapter
startVerse
endChapter
endVerse

It remains independent of:

language
Bible Work
analyst
Method
experiment
artifactKey
revision
Step segmentation
vocabulary snapshot

For Passage A, the canonical identity is the range corresponding to:

Luke 15:11–32

The import preparation must not copy the complete Scripture text into
the Passage record.

============================================================
10. TEXTUAL WITNESS MAPPING
============================================================

Historical generation evidence must identify the textual witness only
to the degree supported by the original evidence.

A textual witness reference is evidence about the text used to produce
the Fingerprint.

It is not canonical Passage identity.

The preparation package must record, when historically established:

workCode
languageCode
sourceVersion or source identity, where available
optional contentHash, where genuinely available

No witness value may be invented merely to satisfy expected metadata.

If the exact Bible Work identity is not historically established but
the persistence contract permits an explicitly limited witness
representation, the gap must be recorded.

Do not substitute a currently installed Bible Work for the historical
one without evidence.

============================================================
11. ARTIFACT KEY ASSIGNMENT PRINCIPLE
============================================================

Every IMPORT_READY Fingerprint receives an explicit artifactKey.

artifactKey is an opaque durable product identity.

It must not derive semantic authority from its text.

The assignment procedure may create readable keys for auditability,
but persistence must treat them as opaque.

Example shape:

historical:fp-mvp-02a:passage-a:method-b:grok
historical:fp-mvp-02a:passage-a:method-b:my

These are examples only.

Final keys must be frozen in the import manifest before the persistence
acceptance execution begins.

The parser must never infer:

analyst
Method
experiment
status
authority

from artifactKey syntax.

============================================================
12. ARTIFACT KEY STABILITY
============================================================

Once an artifactKey is frozen in the import manifest:

the key identifies exactly one historical Fingerprint Artifact history.

The key must not change merely because:

a later review is attached;
a vocabulary definition changes;
an export is reopened;
a display label changes;
the database produces a different physical row order;
another Artifact for the same Passage is imported;
a later Revision of that Artifact is persisted.

Changing artifactKey means selecting a different Artifact identity.

Therefore artifactKey assignment must be complete before real import.

============================================================
13. ARTIFACT VERSUS REVISION RULE
============================================================

Historical outputs are separate Artifacts when the historical evidence
establishes that they were independently generated products rather than
later states of one product.

They are Revisions of one Artifact only when historical evidence
establishes an actual same-Artifact evolution relationship.

Do not infer same-Artifact revision history merely because two outputs:

use the same Passage;
use the same Method;
use the same analyst;
use the same vocabulary;
use the same textual witness;
were generated near each other;
look structurally similar.

Revision relationships require historical evidence.

============================================================
14. PASSAGE A REQUIRED MAPPING
============================================================

The import preparation for Passage A must produce:

Canonical Passage:
Luke 15:11–32

Artifact A:
opaque artifactKey A
historical analyst attribution: GROK
Method: METHOD_B
Revision 1
7 ordered Steps

Artifact B:
opaque artifactKey B
historical analyst attribution: MY / M365 Copilot
Method: METHOD_B
Revision 1
8 ordered Steps

Required lineage:

NONE between Artifact A and Artifact B.

Required result:

Artifact A revision 1
Artifact B revision 1

Not:

one Artifact revision 1 and revision 2.

============================================================
15. RAW ARTIFACT PRESERVATION
============================================================

The import preparation must distinguish:

A.
exact recovered historical source artifact

from:

B.
typed persistence input constructed from that artifact.

The historical source is evidence.

The typed persistence input is a projection into the accepted
Persistence Core contract.

The projection must be mechanically explainable field by field.

It must not reinterpret Scripture.

It must not rerun AI analysis.

It must not improve wording.

It must not standardize vocabulary beyond what the persistence contract
requires to represent the already-frozen historical values.

============================================================
16. IMPORT MANIFEST
============================================================

Before any database write, prepare a deterministic import manifest.

Each candidate item should record at least:

manifestEntryId
sourceArtifactId or source evidence reference
experimentId
passage identity
historical method
historical analyst attribution
artifactKey
intended revisionNumber
historical status
vocabulary snapshot identity
textual witness identity
Step count
Concept Proposal count where determinable
source completeness classification
import eligibility classification
known missing optional fields
known excluded evidence
source-provenance note
expected semantic-hash or canonical fixture hash if such hashing is
available without rewriting the evidence

The manifest is preparation evidence.

It must not become semantic authority over the original artifact.

============================================================
17. NO SILENT ARTIFACT RECONSTRUCTION
============================================================

If a candidate artifact cannot be mapped without inventing:

Steps
Step boundaries
raw observations
resolution outcomes
selected Concepts
alternatives
proposal content
witness identity
vocabulary identity
or lineage,

the preparation process must STOP for that artifact.

Mark it:

HISTORICAL_EVIDENCE_ONLY

or:

NOT_RECOVERABLE

as appropriate.

Continue processing other independently eligible artifacts.

One incomplete artifact must not invalidate the entire preparation
package.

============================================================
18. NEW CONCEPT PROPOSAL PRESERVATION
============================================================

Historical New Concept Proposals remain proposals.

For example, where a frozen artifact contains a proposal such as:

ACT_RESOLVE_TO_ACT

the imported persistence object must preserve:

NEW_CONCEPT_PROPOSAL

rather than converting it into:

EXISTING_CONCEPT

unless historical evidence establishes that adoption had already
occurred at that exact artifact state.

Later project acceptance of a concept must not retroactively rewrite
the historical artifact.

============================================================
19. AMBIGUITY AND UNRESOLVED PRESERVATION
============================================================

Historical outcomes such as:

AMBIGUOUS
UNRESOLVED_OBSERVATION
NOT_APPLICABLE

must remain as recorded.

Import preparation must not convert them into selected Concepts merely
because later calibration offers a plausible resolution.

Alternatives must preserve historical ordering where the source
records ordering.

Missing ordering must not be invented unless the input contract
requires deterministic storage and a mechanical source-preserving rule
can be stated explicitly.

============================================================
20. PRESSURE AND DIAGNOSTIC PRESERVATION
============================================================

Where historically present, preserve:

multiActionPressure
multiParticipantPressure
granularityPressure
informationLost
addedPremise
forcedFitWarning
uncertainty

These are historical analysis evidence.

They must not be recalculated from current project rules.

Absence of a historical field is not equivalent to false unless the
original schema explicitly defined absence that way.

============================================================
21. ANALYST ATTRIBUTION
============================================================

Preserve authoritative historical attribution separately from Artifact
identity.

Analyst identity must not determine artifactKey automatically.

If both raw historical attribution and later authoritative attribution
are available because an old header was incorrect, preserve that
distinction in preparation provenance where possible.

Do not silently rewrite the source artifact.

The typed persistence representation should use the authoritative
generator attribution where that attribution has been historically
resolved.

The source package should retain the raw evidence.

============================================================
22. PASSAGE B/C/D PREPARATION
============================================================

Passages B, C and D may enter the first acceptance package only after
their exact final structured Fingerprint evidence is recovered and
classified.

Do not rely only on a narrative summary stating that an arbitration
occurred.

For each passage determine independently:

- canonical Passage range;
- number of raw analyst artifacts available;
- whether each raw artifact is complete;
- whether a later accepted/arbitrated Fingerprint exists as a complete
  structured artifact;
- whether that later Fingerprint is a new independent Artifact or a
  Revision of an existing Artifact;
- vocabulary snapshot;
- witness evidence;
- proposal status;
- review provenance.

If any relationship is uncertain:

do not infer it.

Report it as unresolved preparation metadata.

============================================================
23. ARBITRATION OUTPUT RULE
============================================================

An arbitration result does not automatically become:

a revision of analyst A;
a revision of analyst B;
or a replacement for both.

Its Artifact / Revision identity must follow the historical process that
actually produced it.

If the arbitration created a new combined or accepted Fingerprint
product, it should normally be prepared as a distinct Artifact unless
historical evidence explicitly says it revised one existing Artifact.

If arbitration merely selected one existing frozen Artifact without
changing its content, do not duplicate that Artifact solely to encode
the selection.

Selection/review evidence and Artifact identity remain distinct.

============================================================
24. FIRST ACCEPTANCE EXECUTION TARGET
============================================================

The first persistence acceptance execution should begin with the
smallest high-value real-data set.

Mandatory:

Passage A Method B / GROK
Passage A Method B / MY

Optional after complete preparation:

eligible Passage B artifact(s)
eligible Passage C artifact(s)
eligible Passage D artifact(s)

Do not require B/C/D merely to prove the already accepted parallel
Artifact model.

Passage A alone is sufficient to exercise the central F-1 real-data
case.

B/C/D expand coverage after their source packages are trustworthy.

============================================================
25. PERSISTENCE ACCEPTANCE PIPELINE
============================================================

For each authorized IMPORT_READY item, the later execution gate must
exercise:

Frozen historical source
    ↓
Prepared typed persistence input
    ↓
Validate
    ↓
Save to fresh Fingerprint SQLite database
    ↓
Load immediately
    ↓
Compare against prepared semantic object
    ↓
Export SQLite bytes
    ↓
Dispose original repository/database instance
    ↓
Open new repository from exported bytes
    ↓
Reload Artifact / Revision
    ↓
Compare semantic object
    ↓
Verify artifact identity and lineage
    ↓
Verify source provenance
    ↓
PASS / FAIL

The reopen requirement is mandatory.

An in-memory save followed by load from the same database instance is
not sufficient persistence acceptance.

============================================================
26. SEMANTIC EQUALITY
============================================================

Acceptance equality is semantic, not pointer identity.

At minimum compare all supported persisted fields:

Passage canonical identity
Artifact identity
artifactKey
artifactId stability after reopen
revisionId
revisionNumber
lineage
textual witness reference
vocabulary snapshot identity
method
generator type
generator identity
generation status
usability judgment
ordered Steps
raw observations
resolution fields
resolution outcomes
selected Concepts
alternatives and their order
proposal fields
pressure flags
uncertainty
information-loss findings
added-premise findings
forced-fit findings
extension JSON
rawArtifact snapshot
review data only where legitimately part of this acceptance item

No field may silently disappear merely because the database reload was
successful.

============================================================
27. SOURCE-EQUIVALENCE CHECK
============================================================

Persistence semantic equality is necessary but not sufficient.

The acceptance execution must also verify that the prepared typed
artifact remains faithful to the frozen historical source.

For each mapped field classify:

EXACT_COPY
MECHANICAL_FORMAT_CONVERSION
EXPLICITLY_ABSENT_IN_SOURCE
OPTIONAL_NOT_APPLICABLE
UNMAPPABLE

Any semantic field classified:

UNMAPPABLE

blocks IMPORT_READY_COMPLETE status unless the field is optional under
the accepted persistence contract.

No theological or structural reinterpretation is allowed during
mapping.

============================================================
28. PASSAGE A ACCEPTANCE ASSERTIONS
============================================================

The later execution gate must explicitly prove for Passage A:

A1.
Exactly one canonical Passage identity represents Luke 15:11–32.

A2.
Two distinct Fingerprint Artifacts exist under that Passage.

A3.
The GROK Artifact and MY Artifact have different artifactKey values.

A4.
The GROK Artifact and MY Artifact have different artifactId values.

A5.
Both historical initial Artifacts have revisionNumber = 1.

A6.
The GROK Artifact preserves 7 Steps.

A7.
The MY Artifact preserves 8 Steps.

A8.
No parentRevisionId connects the two.

A9.
No supersedesRevisionId connects the two.

A10.
The shared Passage does not cause Artifact merging.

A11.
Shared Method does not cause Artifact merging.

A12.
Shared vocabulary snapshot, where historically applicable, does not
cause Artifact merging.

A13.
Shared witness, where historically applicable, does not cause Artifact
merging.

A14.
Export / dispose / reopen preserves both distinct histories.

A15.
listRevisions on each Artifact returns only that Artifact's history.

A16.
MY's historical ACT_RESOLVE_TO_ACT proposal remains a proposal and is
not automatically adopted.

A17.
GROK's corresponding unresolved/abstention behavior remains distinct
where present in the frozen source.

A18.
The different 7-Step / 8-Step segmentation remains intact.

============================================================
29. DATABASE-SIZE DISCIPLINE
============================================================

Historical import must not turn the Fingerprint database into a second
Scripture database.

Do not duplicate full Scripture passages merely because historical
source artifacts included Scripture during analysis.

Persist:

canonical range identity
witness reference
sourceRange
sourceSummary
Fingerprint structure
analysis metadata

Do not persist the entire Scripture passage text unless a separately
authorized unsupported-source case explicitly requires inline witness
preservation.

The acceptance package must report whether any full Scripture text
would be written.

Expected standard-path result:

NONE

============================================================
30. DATABASE FRESHNESS
============================================================

The first real-data persistence acceptance must write to a fresh test /
acceptance Fingerprint SQLite database.

Do not use a user's existing persistence database as the first target.

Do not overwrite an existing V1 or V2 database.

Do not execute schema migration.

Do not mutate Scripture databases.

Do not mutate MACULA databases.

Do not write to external Bible Work stores.

The Fingerprint acceptance database is a disposable acceptance
artifact until the execution gate is independently accepted.

============================================================
31. ACCEPTANCE DATABASE PROVENANCE
============================================================

The later execution report must identify:

accepted code baseline
schema version
import manifest identity
prepared fixture/package identity
database byte length after save
database content hash if the existing project tooling permits exact
byte hashing
Artifact count
Revision count
Passage count
witness-reference count
vocabulary snapshot count
proposal count
review count

These counts must come from the actual acceptance execution.

Do not predeclare them in preparation.

============================================================
32. FAILURE POLICY
============================================================

Any of the following is an acceptance failure:

structured historical source cannot be mapped faithfully;
Artifact identity collapses;
revision number changes across reopen;
parallel Artifact histories merge;
Step order changes;
Step is lost;
Resolution outcome changes;
alternative is lost or reordered unexpectedly;
proposal becomes an adopted Concept;
raw observation is replaced by normalized Concept;
lineage is inferred where none existed;
snapshot differs semantically;
load succeeds while required historical information is absent;
export/reopen changes persisted semantics;
Scripture text is duplicated contrary to boundary;
an import writes into an external Scripture or MACULA database.

On failure:

retain evidence;
report exact stage;
do not repair historical input silently;
do not continue by weakening equality checks.

============================================================
33. NO COMPARISON ACCEPTANCE IN THIS GATE
============================================================

This persistence acceptance concerns durability and historical fidelity.

It does not test whether two Fingerprints are structurally similar.

Do not run deterministic comparison merely to decide import success.

Do not promote comparison matches.

Do not generate parallel candidates.

Do not infer theological similarity.

Comparison remains a separate product operation.

============================================================
34. NO HISTORICAL REANALYSIS
============================================================

The preparation process must not ask AI to regenerate A/B/C/D for the
purpose of replacing missing data.

If historical material is incomplete:

preserve the incompleteness.

A new modern reanalysis would be a new Artifact.

It would not be restoration of the historical Artifact.

============================================================
35. PREPARATION OUTPUT PACKAGE
============================================================

The preparation gate should ultimately produce a version-controlled
or otherwise byte-stable acceptance package containing:

1. import-manifest.json

2. one source-preservation record per candidate Artifact

3. one prepared persistence fixture per IMPORT_READY Artifact

4. source-to-persistence mapping report

5. excluded-evidence report

6. unresolved-preparation report

7. expected acceptance assertions

8. package README / provenance note

Do not include:

database credentials
account identifiers
cookies
tokens
MFA data
unrelated chat exports
unrelated repository evidence
full Scripture text unless separately justified.

============================================================
36. PACKAGE SEPARATION
============================================================

Keep three representations distinct:

SOURCE
historical evidence exactly as recovered

PREPARED
typed / structured import fixture mapped from SOURCE

PERSISTED
database-loaded result produced during the later execution gate

Acceptance compares:

SOURCE
↔
PREPARED

and:

PREPARED
↔
PERSISTED

These are different checks.

Do not collapse them into one generated JSON file and call that
historical preservation.

============================================================
37. PREPARATION REVIEW REQUIREMENT
============================================================

Before persistence execution, independently review the prepared
acceptance package.

The preparation review must confirm:

- only eligible artifacts are marked IMPORT_READY;
- no missing semantic fields were invented;
- Artifact/Revision classification is historically justified;
- artifactKey values are unique and stable;
- SOURCE and PREPARED remain distinguishable;
- historical ambiguity remains present;
- proposals remain proposals;
- no multi-input assessment was forced into review_decision;
- no full Scripture text duplication is planned;
- every expected acceptance assertion is mechanically testable.

The preparing Agent must not self-authorize database import.

============================================================
38. IMPLEMENTATION-SCOPE CONSEQUENCE
============================================================

If the accepted Persistence Core can already consume the prepared
fixtures without source changes, the historical-import acceptance gate
should prefer:

test fixture/package additions
acceptance harness or focused tests
minimal documentation

over:

production persistence redesign.

A production schema or persistence-code change discovered during real
data acceptance is not automatically authorized.

If real data exposes another persistence-model defect:

STOP.

Record the failure.

Return to a separate remediation decision.

Do not repair the database model inside historical import.

============================================================
39. GIT GOVERNANCE
============================================================

All preparation and later execution work begins from:

4287fecdbabe8793e92adbb09159399cb0c32fad

or from a later explicitly authorized descendant.

Before any repository modification, verify:

Repository:
C:\Projects\bible-research-merged

Branch:
master

HEAD:
expected authorized checkpoint

Worktree:
CLEAN

Staged changes:
NONE

Each independent work unit ends with its own commit.

The resulting commit HASH becomes the next authoritative baseline.

Preparation and persistence execution should normally remain separate
commits/gates.

============================================================
40. CURRENT AUTHORIZATION
============================================================

This definition authorizes:

HISTORICAL CALIBRATION ARTIFACT IMPORT PREPARATION

It authorizes:

- historical evidence recovery/verification;
- classification;
- source package preparation;
- prepared fixture construction;
- artifactKey proposal and freeze within the preparation package;
- source-to-persistence mapping;
- expected persistence-acceptance assertion definition;
- preparation review.

It does NOT yet authorize:

writing those historical artifacts into the production Fingerprint
database;

declaring persistence acceptance;

changing production schema;

changing Fingerprint persistence semantics;

changing comparison semantics;

AI regeneration of missing history;

multi-input assessment persistence.

============================================================
41. PREPARATION ENTRY PRIORITY
============================================================

Preparation should proceed in this order:

PRIORITY 1:
Passage A Method B / GROK

PRIORITY 2:
Passage A Method B / MY

PRIORITY 3:
recover and classify Passage B final structured artifacts

PRIORITY 4:
recover and classify Passage C final structured artifacts

PRIORITY 5:
recover and classify Passage D final structured artifacts

PRIORITY 6:
catalog assessment evidence as HISTORICAL_EVIDENCE_ONLY where the
current persistence contract does not faithfully represent it.

Do not delay completion of Passage A preparation merely because B/C/D
source recovery takes longer.

============================================================
42. PREPARATION SUCCESS CONDITION
============================================================

The preparation gate succeeds when:

1. Passage A GROK Method B source is verified complete;

2. Passage A MY Method B source is verified complete;

3. both have faithful prepared persistence fixtures;

4. each has a different frozen artifactKey;

5. both map to the same canonical Passage;

6. both map to revisionNumber 1 in distinct Artifacts;

7. vocabulary/witness evidence is explicitly mapped;

8. historical resolution differences remain preserved;

9. ACT_RESOLVE_TO_ACT remains a proposal where historically recorded;

10. source-to-prepared mapping contains no invented semantic field;

11. B/C/D are individually classified without guessing;

12. excluded assessment evidence is catalogued but not forced into the
database model;

13. the package defines the later save/export/dispose/reopen acceptance
assertions;

14. no database import has yet occurred.

============================================================
43. FOLLOWING GATE
============================================================

After preparation and independent preparation review succeed, the next
separately authorized gate may be:

HISTORICAL CALIBRATION PERSISTENCE ACCEPTANCE EXECUTION

That future gate may write the prepared fixtures into a fresh
acceptance Fingerprint SQLite database and execute the defined
round-trip acceptance pipeline.

This definition does not itself authorize that execution.

============================================================
44. FINAL DEFINITION STATUS
============================================================

Starting authoritative baseline:

4287fecdbabe8793e92adbb09159399cb0c32fad

Fingerprint SQLite Persistence Core V1:

IMPLEMENTED
INDEPENDENTLY ACCEPTED

Historical Calibration Artifact Import Preparation:

DEFINED
AUTHORIZED FOR PREPARATION

Historical Calibration Persistence Acceptance Execution:

NOT YET AUTHORIZED

Historical production import:

NOT AUTHORIZED

Production schema remediation:

NOT AUTHORIZED

Multi-input calibration assessment persistence:

DEFERRED-SCOPE

Primary first real-data acceptance case:

FP-MVP-02A Passage A
Method B / GROK
+
Method B / MY

END OF HISTORICAL CALIBRATION ARTIFACT IMPORT PREPARATION /
PERSISTENCE ACCEPTANCE DEFINITION.
