# BRM Future Theme Chain Publication Architecture Decision V1

## Status

UNIT-D3 architecture decision gate.

Verdict:

```text
ARCHITECTURE DIRECTION SELECTED
IMPLEMENTATION MECHANISM PENDING PROOF

FORMAL_PUBLICATION_NO_GO
```

This document selects an architecture direction and a limited next task.
It does not approve formal asset publication, implement UNIT-D4, change
the publication code, publish a `current` pointer or journal, or authorize
a Formula Index cutover.

## 1. Frozen baseline evidence

The working branch and baseline were verified before this decision:

- branch: `working/unit-d3`
- HEAD: `051c4361b7e7c49fe4de12952e20ca6f2679775e`
- master: `43359e82a853bfcfb5703a77bf8ab820a1c2a6fd`
- worktree: clean
- index: empty

The governing evidence remains:

- `GATE-A = NO-GO / CURRENT_ATOMICITY_NOT_PROVEN`
- `GATE-B = NOT_PROVEN / POWER_LOSS_DURABILITY_NOT_PROVEN`
- `GATE-C = ACCEPTED / READ_ONLY_RECOVERY_EVIDENCE`

GATE-C only proves bounded evidence collection and recovery classification.
It does not prove GATE-A or GATE-B. Existing focused tests and disposable
prototype evidence do not prove formal publication safety.

## 2. Decisions

### DECISION-01 - Node file publication model

The existing Node file model remains the **only current implementation and
feasibility transport** for controlled disposable work. It is not selected
as the final formal publication mechanism.

The Node implementation may stage and validate bytes, but it must not
become formal publication authority while:

- Windows `Current` replacement is unproven;
- independent Writer exclusion is unproven;
- Journal power-loss durability is unproven;
- interruption recovery is not independently proven.

Conclusion: **retain Node only as the adapter boundary candidate; reject
the current mutable-file model as formal publication approval**.

### DECISION-02 - immutable revisions

Immutable Revision directories/pairs are retained as a required invariant.

Once a Revision is confirmed published, its SQLite bytes and Manifest
must not be overwritten or replaced. Exact reruns are no-op/idempotent
cases. A different candidate or identity must produce a conflict rather
than repair or rewrite the existing Revision.

Conclusion: **APPROVED as an invariant, not yet as formal implementation
proof**.

### DECISION-03 - Current Pointer mechanism

The recommended long-term mechanism is:

```text
Immutable Revision
+ Append-only Publication Ledger
+ Derived Current
```

The mutable `current/*.json` file is rejected as the final authority.
It may remain only as a disposable prototype or as a derived cache that
is never itself the publication source of truth.

For the derived model, the authoritative state must be rebuilt only from
complete and validated ledger records. The implementation must define:

- opaque Publication identity;
- opaque or explicitly governed Revision identity;
- monotonic publication sequence under one Writer;
- a deterministic record-selection rule based on ledger sequence and
  confirmed publication evidence;
- explicit conflict handling for duplicate or competing Writer records;
- a single-Writer/reconciliation protocol;
- complete record validation and hash binding;
- crash-replay and ledger-corruption rules;
- behavior with zero valid publication records;
- no fallback based on revision-number maximum, modification time or
  directory existence.

There is no valid record: the derived `Current` must report uninitialized
or unavailable. Directory presence alone must never mean published.

Conclusion: **OPTION-B direction selected; mutable Current is deferred,
and mechanism proof remains pending**.

### DECISION-04 - Journal model

The existing mutable JSON Journal is retained only for the disposable
prototype and only as diagnostic/cooperative process evidence.

The recommended direction is an append-only Journal/Ledger with immutable
Publication Records. It must make the following explicit:

- operation identity;
- prior/next sequence;
- phase/commit evidence;
- exact Revision/Manifest/SQLite identities;
- durable Commit evidence;
- idempotence and replay rules;
- malformed, partial and conflicting record behavior;
- Journal versus Published asset conflict handling;
- current reconstruction inputs;
- power-loss and process-crash limitations.

Logical JSON readability or a successful reopen is not power-loss
durability proof. A lock without a Journal, or a Journal without real
file and hash evidence, is not sufficient for recovery.

Conclusion: **reject existing mutable JSON as final durable authority;
require immutable append-only records or a separately proven equivalent**.

### DECISION-05 - Windows Native Adapter

No Windows Native Adapter is selected in this gate.

The Node adapter remains sufficient for inspectable disposable
development. It is not sufficient to claim formal exclusive Writer,
atomic `Current`, durable Journal or crash-recovery properties.

Native may be reconsidered only in a separate, bounded Windows Native
Publication Adapter feasibility task after the ledger or publication
mechanism proves that it needs platform-specific primitives.

Conclusion: **DEFER Native Adapter**.

### DECISION-06 - Recovery Evidence Collector

The read-only `collectDisposablePublicationEvidence` boundary is retained
and remains the required front edge of recovery.

Formal recovery must:

1. read real files;
2. verify identity;
3. verify hashes;
4. verify the Manifest;
5. verify the Published asset;
6. verify `Current`;
7. generate Recovery Evidence;
8. call the pure Core recovery decision.

Permitted outcomes remain:

- `SAFE_TO_RETRY`: revalidation only;
- `KEEP_CURRENT`: retain a confirmed complete current state;
- `RECOVERY_REQUIRED`: stop automatic operation;
- `MANUAL_INTERVENTION`: require explicit human/platform remediation.

`SAFE_TO_RETRY` grants no direct write, pointer switch, candidate deletion
or old-asset overwrite.

Conclusion: **required for all future formal recovery work**.

### DECISION-07 - disposable prototype

The existing disposable prototype and feasibility tools may be retained
as **NON-PRODUCTION FOUNDATION**.

They may continue to provide:

- Core Publication Model;
- isolated candidate validation;
- disposable Node publication feasibility;
- Journal/current probes;
- read-only Recovery Evidence Collector;
- architecture evidence.

Their test hooks must remain test/disposable-only:

- `testAfterLockAcquired`
- `testBeforeCandidateLink`
- `testAfterCandidateLink`
- `testBeforeCandidateReopen`
- Collector `testReadFault`

These hooks must not be added to a future formal Publication API.

Conclusion: **retain, clearly quarantined as disposable/local review
evidence**.

### DECISION-08 - master merge

The current UNIT-D3 implementation and prototype must not be merged into
`master` as a formal or product publication capability.

A stage of the accepted architecture decision document may only be handled
by normal repository governance after this gate. It does not itself
enable publication code or runtime wiring.

Conclusion: **NO automatic master merge. The restricted local review
conclusion is `READY_FOR_LOCAL_REVIEW_WITH_LIMITATIONS`**.

### DECISION-09 - formal publication authorization

Formal asset publication remains prohibited until every P01-P10 gate below
passes through separately authorized acceptance evidence.

Conclusion: **FORMAL_PUBLICATION_NO_GO**.

## 3. Four-option comparison

| Option | Decision |
|---|---|
| A - continue mutable Node file publication model | **Rejected as final mechanism**. It may remain disposable. |
| B - immutable revisions + append-only ledger + derived current | **Recommended direction**. Mechanism pending proof. |
| C - Windows Native Publication Adapter | **Deferred**; separate feasibility required. |
| D - postpone formal publication | **Selected for current implementation state**. Unit-D3 remains read-only/non-production foundation. |

The distinction is:

- **Direction:** OPTION-B append-only ledger and derived Current.
- **Current phase:** OPTION-D formal publication remains postponed.

## 4. Current, Journal and recovery invariants

### Current Pointer

The future ledger must record publication identity and confirmed complete
publication evidence. The Current view must be:

```text
Publication Ledger
  -> validate records
  -> select confirmed single current Publication
  -> derive formula-specific Current
```

Selection must use ledger sequence and complete record validity. It must not
use:

- maximum Revision number;
- file modification time;
- Revision directory existence;
- any valid-looking single mutable JSON pointer.

Conflicting records, duplicated sequence values, invalid hashes and
ledger/disk inconsistency must fail closed.

### Journal

No Journal enum or local JSON readability may itself prove publication.
Recovery must reconcile:

- real Candidate and Published files;
- Manifest identity and SHA-256;
- SQLite identity and integrity;
- ledger record completeness;
- derived Current validity;
- interruption evidence.

The frozen Core recovery model is unchanged and remains a pure decision
layer over verified evidence.

## 5. Formal publication gate

Formal publication may proceed only after independent proof of:

| Gate | Required proof |
|---|---|
| GATE-P01 | Exclusive Writer / independent multi-Writer exclusion |
| GATE-P02 | Published Revision is immutable and cannot be overwritten |
| GATE-P03 | Manifest, SQLite, formula, dataset and revision are bound |
| GATE-P04 | Publication/Ledger Commit record is durable and replayable |
| GATE-P05 | Derived/selected Current is deterministic and conflict-safe |
| GATE-P06 | Crash interruption reopens to an unambiguous recovery state |
| GATE-P07 | Windows power-loss/directory durability evidence |
| GATE-P08 | Recovery Evidence fail-closes before any mutation |
| GATE-P09 | Historical assets and Review/Mark/Luke isolation are preserved |
| GATE-P10 | Future formal API excludes disposable test hooks |

Development test passage is not formal gate evidence.

## 6. UNIT-D3 stage conclusion

The UNIT-D3 deliverables may be classified as:

- Core Publication Model: **usable non-production foundation**;
- Disposable Prototype: **usable bounded feasibility implementation**;
- Feasibility Probes: **evidence only**;
- Recovery Evidence Collector: **accepted read-only evidence capability**;
- Architecture Decision: **committed working-branch decision**;
- Product Runtime: **unchanged and read-only**;
- Formal Formula Index cutover: **not authorized**.

Local review readiness:

```text
READY_FOR_LOCAL_REVIEW_WITH_LIMITATIONS

Formal publication: NO-GO
Current atomicity: NOT PROVEN
Journal durability: NOT PROVEN
Recovery evidence: ACCEPTED
Formula Index: UNCHANGED
Historical Mark/Luke: PRESERVED
Cutover: NOT AUTHORIZED
```

## 7. Next task

The only recommended next task is:

```text
UNIT-D4 - Append-only Publication Ledger Feasibility
```

Scope:

- prove ledger record identity and sequence semantics;
- prove one-Writer exclusivity in an OS-temp disposable root;
- prove append/reopen/replay and corruption behavior;
- prove deterministic derived Current selection;
- prove ledger and published asset consistency checks;
- prove crash/recovery state classification;
- keep formal assets, the product runtime, Formula Index and Historical
  Mark/Luke data untouched;
- do not implement a Windows Native Adapter;
- do not run formal publication.

Required proof:

- unique/duplicate/conflicting Publication identities;
- monotonic sequence validation;
- complete record integrity;
- replay from partial or interrupted record sets;
- ledger corruption and hash conflict fail closed;
- no valid record means no Current;
- exact replay yields one deterministic Current;
- no `maximum revision`, no modification-time, no directory-presence inference;
- immutable Revision remains unchanged after exact rerun;
- Recovery Evidence precedes every mutation.

Stop conditions:

- any unproved Writer/exclusive mechanism;
- any ambiguous ledger replay;
- any ledger/asset identity conflict;
- any inability to prove power-loss or crash recovery;
- any required formal cutover or asset mutation.
