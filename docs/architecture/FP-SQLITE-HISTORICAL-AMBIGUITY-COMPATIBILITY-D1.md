# Fingerprint SQLite Persistence — Historical Ambiguity Compatibility Decision D1

**Document ID:** `FP-SQLITE-HISTORICAL-AMBIGUITY-COMPATIBILITY-D1`
**Project:** Bible Research Workbench / `bible-research-merged`
**Decision Type:** Persistence boundary / historical semantic compatibility
**Status:** PROPOSED DECISION — REQUIRES INDEPENDENT REVIEW
**Authoritative Starting Baseline:** `e43f261442648ed04e64bcf5596cb080862fd0e3`
**Affected Product Area:** Fingerprint SQLite Persistence Core V1
**Triggering Case:** FP-MVP-02A Passage A / Method B / MY / S06 Target Role Resolution
**Implementation Authority:** NONE
**Passage A Preparation:** HOLD

This record defines a proposed compatibility boundary. It does not authorize code changes, schema changes, validation changes, historical-source edits, or Passage A persistence execution.

---

## 1. Purpose

This Decision addresses a compatibility condition discovered while preparing historical FP-MVP-02A calibration evidence for the modern Fingerprint Persistence Core.

The affected historical resolution is valid evidence under the experimental contract that produced it, but it does not satisfy the later modern semantic invariant for `AMBIGUOUS`.

The Decision question is intentionally narrow:

> How should the Persistence Core preserve a historically valid resolution whose source records `AMBIGUOUS` with fewer than two existing Concept alternatives, while neither rewriting the historical source nor weakening the modern `AMBIGUOUS >= 2 alternatives` invariant for newly generated Fingerprints?

---

## 2. Established Triggering Facts

The triggering historical source is FP-MVP-02A Passage A, Method B, MY, S06, Target Role Resolution.

The recovered historical source records:

```text
resolutionOutcome:
AMBIGUOUS

selectedConcept:
NONE

alternativeConcepts:
ROLE_CHILD

reason:
The father's urging targets the older son, while the older son's refusal
principally concerns entering/participating rather than acting upon a participant.

informationLostByAbstraction:
The difference between refusing participation and being the recipient
of the father's appeal.

addedPremise:
NONE

forcedFitWarning:
NO
```

The historical result must remain unchanged.

The modern accepted product model requires an `AMBIGUOUS` typed Resolution to contain at least two alternative Concept codes.

The current Persistence Core rejects the historical representation before persistence.

The relational SQLite schema does not by itself establish the minimum-alternative cardinality; the modern semantic/runtime validation does.

---

## 3. Investigation Findings

A dedicated read-only repository investigation established:

1. The historical FP-MVP-02A protocol did not expose an explicit `AMBIGUOUS >= 2 Concept alternatives` cardinality requirement.
2. The historical MY S06 value is therefore treated as valid historical evidence under its own calibration context.
3. The later Method B Generation Contract defines `AMBIGUOUS` more strictly as a choice among two or more existing Concepts with reasonable explanatory power.
4. The modern Persistence validator operationalizes that later invariant by rejecting `AMBIGUOUS` with fewer than two alternatives.
5. Existing raw/supplied-artifact and extension representations can preserve additional source evidence, but they do not make an invalid modern typed Resolution valid.
6. A mechanical Preparation mapping cannot solve the incompatibility without either changing the historical outcome or inventing additional historical evidence.
7. The conflict is therefore a semantic-version compatibility boundary, not a paste-format issue, parser issue, or Scripture-analysis issue.

Investigation verdict:

```text
NEW_PERSISTENCE_DECISION_REQUIRED
```

---

## 4. Independent Adversarial Review

An independent review agreed with qualification.

Review verdict:

```text
AGREE_WITH_QUALIFICATION
```

The review confirmed the historical state is semantically coherent in its original anti-forcing calibration context, while also affirming that the modern `AMBIGUOUS >= 2` rule is sound for normal newly generated Fingerprints.

The review characterized the historical pressure as closer to:

```text
Concept-vs-NonApplicable / partial applicability
```

than to modern:

```text
Concept-vs-Concept ambiguity
```

The review also identified the change from a T1-valid historical semantic contract to a stricter T2 modern semantic contract as a legitimate general legacy semantic-version compatibility category.

This independent review does not itself decide how Persistence Core should represent the historical state.

---

## 5. Historical Source Is Immutable

The following transformations are prohibited:

```text
AMBIGUOUS
→ UNRESOLVED_OBSERVATION
```

```text
AMBIGUOUS
→ NOT_APPLICABLE
```

```text
selectedConcept: NONE
→ selectedConcept: ROLE_CHILD
```

```text
alternativeConcepts: [ROLE_CHILD]
→ [ROLE_CHILD, <inferred second Concept>]
```

No modern validation rule may be projected backward by rewriting the historical artifact.

The historical source is evidence of what the analyst actually produced under the historical calibration contract.

---

## 6. Modern Invariant Is Also Preserved

For normal newly generated Fingerprints, the modern invariant remains:

```text
AMBIGUOUS
→ at least two existing Concept alternatives
```

This Decision does not propose weakening that normal-generation semantic rule.

The modern rule provides a useful discipline: `AMBIGUOUS` must not become a generic uncertainty, partial-fit, or unknown bucket.

Any historical compatibility mechanism must be additive and explicitly scoped.

---

## 7. Semantic Distinction Exposed by the Historical Case

The historical case reveals a distinction between:

### 7.1 Concept-vs-Concept Ambiguity

Two or more existing Concepts are materially plausible within the same resolution domain, and choosing one would overstate the evidence.

This is the modern `AMBIGUOUS` category.

### 7.2 Concept-vs-NonApplicable / Partial Applicability

One existing Concept is faithful to one structurally active aspect of a coarse Step, while another materially relevant reading means that no Concept in that domain applies, or that no single Concept can represent the mixed target structure.

MY S06 exhibits this pressure:

- the father's urging has a participant target represented by `ROLE_CHILD`;
- the older son's refusal concerns entering or participating rather than acting upon a participant.

The historical analyst used `AMBIGUOUS` to preserve the mixed structure rather than force one target interpretation.

The modern typed Resolution model does not currently have an explicit first-class category for this historical condition.

This Decision must not silently redefine modern `AMBIGUOUS` to include it.

---

## 8. Product Principle

The product must preserve both truths simultaneously:

```text
HISTORICAL SOURCE TRUTH
```

and:

```text
MODERN SEMANTIC INVARIANT
```

Neither may be falsified to satisfy the other.

Therefore:

- historical evidence must not be rewritten to pass a modern validator;
- modern generated records must not receive weaker semantics merely to accommodate historical evidence;
- compatibility status must remain explicit and auditable;
- historical compatibility must not become a generic validation bypass.

---

## 9. Decision Alternatives

This Decision compares three mutually exclusive product outcomes for normalized typed persistence.

### Option A — Historical Evidence Only

Keep the historical MY artifact or affected Resolution outside normalized typed Fingerprint persistence.

The historical source remains preserved as durable research evidence, but the incompatible Resolution does not participate as a normal typed Resolution.

Conceptually:

```text
Historical source:
PRESERVED

Modern typed persistence:
NOT REPRESENTED

Compatibility status:
HISTORICAL_EVIDENCE_ONLY
```

#### Strengths

- preserves modern validation unchanged;
- requires no historical semantic reinterpretation;
- minimizes Persistence Core complexity;
- creates no historical validation exception.

#### Risks

- historically valid calibration evidence cannot participate fully in the same revision, review, persistence, reopen, and comparison workflows as typed Fingerprints;
- creates a durable boundary between research evidence and product persistence;
- future pressure may reappear when other T1-valid/T2-invalid artifacts are recovered.

#### Failure mode to avoid

Treating non-persistability as evidence that the historical source was invalid.

Historical validity and modern importability are separate questions.

---

### Option B — Explicit Historical-Compatibility Representation

Introduce an explicit representation for historical semantic states that are valid under their historical contract but not valid as ordinary modern generated Resolution states.

The representation must preserve, at minimum, the equivalent of:

```text
historicalOutcome:
AMBIGUOUS

historicalAlternativeConceptCodes:
[ROLE_CHILD]

historicalCompatibilityStatus:
explicitly marked
```

The exact type names, schema shape, enums, and storage layout are NOT frozen by this Decision.

The representation must not falsely claim that the historical value satisfies modern-generation `AMBIGUOUS` semantics.

#### Strengths

- highest direct fidelity between historical source and persisted product data;
- preserves historical evidence inside durable persistence workflows;
- explicitly represents the T1-valid/T2-invalid status rather than hiding it;
- generalizes to semantic-version compatibility without redefining normal generation.

#### Risks

- adds a durable compatibility concept to Persistence Core;
- tooling must distinguish compatibility states from ordinary typed Resolution states;
- comparison and review code may need explicit rules for compatibility records;
- careless consumers could treat the historical outcome as modern-valid unless the boundary is enforced.

#### Failure mode to avoid

Creating an unmarked parallel Resolution that looks identical to a normal modern Resolution.

---

### Option C — Provenance-Gated Historical Exception

Permit the historical source shape through the existing Resolution representation only when strong, explicit historical provenance authorizes the compatibility exception.

Normal new Fingerprints continue to require:

```text
AMBIGUOUS >= 2 alternatives
```

An authorized historical record could preserve the smaller source set only under a tightly scoped historical provenance contract.

#### Strengths

- may preserve a more unified typed representation;
- modern generation remains strict in principle;
- historical evidence can participate in normal persistence workflows.

#### Risks

- creates an exception in or adjacent to a core validator;
- a caller-controlled historical flag could become a generic validation bypass;
- write-time and read-time validation must remain symmetrical;
- corruption semantics become more complex;
- future historical imports may accumulate special-case pressure.

#### Failure mode to avoid

```text
historical = true
→ skip semantic validation
```

Any provenance-gated path must remain narrow, authoritative, and independently testable.

---

## 10. Rejected Alternative — Rewrite the Historical Outcome

REJECTED.

Changing MY S06 to modern:

```text
UNRESOLVED_OBSERVATION
```

or:

```text
NOT_APPLICABLE
```

would produce a new interpretation rather than preserve the historical Artifact.

The fact that either label might seem conceptually attractive today does not authorize retrospective rewriting.

---

## 11. Rejected Alternative — Invent a Second Concept

REJECTED.

The historical reason describes two semantic target readings, but only one is mapped to an existing Role Concept.

No second historical Concept may be inferred merely to satisfy modern cardinality validation.

This would fabricate historical evidence.

---

## 12. Rejected Alternative — Globally Relax Modern AMBIGUOUS

REJECTED.

The modern `>= 2` invariant is useful and should remain the default semantic rule for newly generated normal Fingerprints.

Historical compatibility is not evidence that the modern definition is wrong.

---

## 13. Rejected Alternative — Hide the Conflict in Extension Data

REJECTED as a complete solution.

Raw artifact and extension fields may preserve additional source evidence, but they must not be used to claim that an invalid modern typed Resolution is valid.

An extension may support provenance and fidelity, but it cannot silently override a core semantic invariant.

---

## 14. Decision Criteria

The accepted option must satisfy all of the following:

### C1. Historical Fidelity

No historical outcome, Concept alternative, reason, information-loss finding, added premise, or forced-fit finding may be invented or altered.

### C2. Modern Generation Integrity

Normal newly generated records continue to enforce modern `AMBIGUOUS >= 2` semantics.

### C3. No Generic Validation Bypass

Historical compatibility must require explicit authority and must not be obtainable through an arbitrary caller-controlled boolean.

### C4. Fail-Closed Behavior

Unsupported or contradictory compatibility states must fail closed.

### C5. Round-Trip Fidelity

If historical compatibility data enters Persistence Core, save/export/reopen/load must preserve its exact compatibility meaning.

### C6. Corruption Distinction

An explicitly authorized historical compatibility state must remain distinguishable from malformed or corrupt modern data.

### C7. Auditability

The persisted representation must identify that its semantic contract differs from normal modern generation semantics.

### C8. Scope Control

The solution must address historical semantic-version compatibility without becoming a general-purpose incomplete-data mechanism.

### C9. Comparison Safety

No comparison operation may silently treat a historical compatibility state as an ordinary modern `AMBIGUOUS` Resolution unless that operation explicitly supports the compatibility semantics.

### C10. Artifact Identity Stability

Compatibility handling must not change the historical Artifact's identity merely because its semantic representation differs from modern generation.

---

## 15. Raw Historical Source Remains Primary Evidence

Regardless of the accepted persistence option, the mechanically repaired MY source remains a representation of the recovered historical evidence.

The Persistence representation does not replace the source.

For any disagreement between:

```text
historical recovered source
```

and:

```text
prepared or persisted compatibility representation
```

the preparation/import process must stop and investigate rather than silently normalize the difference.

---

## 16. Compatibility Does Not Mean Re-Generation Validity

A historical compatibility record, if accepted, must not claim that the historical artifact could be newly generated under the current Method B contract.

Correct meaning:

```text
historically valid under historical contract
+
faithfully preserved today
+
not a valid normal output under current generation semantics
```

This distinction is essential.

---

## 17. Compatibility Does Not Mean Concept Adoption

This Decision does not adopt any new Concept.

Specifically it does not adopt:

```text
ACT_RESOLVE_TO_ACT
ACT_DECIDE
STATE_INTENTION_FORMED
STATE_ALLOCATED
```

The MY `ACT_RESOLVE_TO_ACT` entry remains a historical `NEW_CONCEPT_PROPOSAL` and is independent of the S06 Target Role compatibility issue.

---

## 18. Passage A Scope

At the current evidence baseline, the demonstrated incompatibility is narrow:

```text
MY
S06
Target Role Resolution
```

This Decision must not assume undiscovered conflicts elsewhere.

GROK must undergo its own field-level source-equivalence check before final import readiness is claimed.

Passage A preparation remains on HOLD until the compatibility decision is accepted and any required implementation is independently completed and validated.

---

## 19. General Legacy Semantic-Version Category

The triggering case illustrates a general category:

```text
T1 semantic contract permits state X
↓
historical output freezes X
↓
T2 semantic contract defines X more strictly
↓
historical X remains immutable
↓
modern persistence must decide whether/how to preserve T1-valid/T2-invalid evidence
```

Recognizing this category does not authorize a general migration framework.

Only the narrow `AMBIGUOUS` compatibility boundary is under decision here.

---

## 20. Relationship to Vocabulary Provenance D1

A separate untracked proposal exists:

```text
FP-SQLITE-LEGACY-VOCABULARY-PROVENANCE-D1.md
```

That proposal concerns a different historical dependency condition and is not authority for this Decision.

It remains:

```text
UNTRACKED / EXCLUDED / HOLD
```

This Decision must not adopt, delete, modify, review, or depend upon that separate proposal.

---

## 21. Relationship to Historical Import Preparation Definition

The Historical Calibration Artifact Import Preparation definition correctly requires import mapping to stop rather than invent missing alternatives or silently rewrite source semantics.

Its earlier high-level MY readiness classification does not authorize violating field-level source equivalence.

No change to that definition is authorized by this Decision draft.

If a later accepted compatibility solution changes preparation status terminology, documentation reconciliation must occur in a separate authorized work unit.

---

## 22. Relationship to Modern Method B Generation Contract

The modern Method B Generation Contract remains authoritative for newly generated normal Method B Fingerprints.

This Decision does not redefine modern `AMBIGUOUS`.

A historical compatibility state, if accepted, must be explicitly distinguishable from a normal result generated under the current contract.

---

## 23. Relationship to Persistence Core V1

Persistence Core V1 remains accepted for records satisfying its current contract.

Discovery of a historically valid but modern-incompatible record does not retroactively invalidate existing persisted data or accepted normal-record behavior.

If the chosen Decision option requires new compatibility capability, that capability is additive and requires separate implementation design, implementation, tests, and independent audit.

---

## 24. Schema Version Is Not Decided Here

This Decision does not decide whether compatibility requires:

```text
schema v2 unchanged
```

or:

```text
a later schema version
```

That depends on the selected product direction and subsequent implementation design.

Do not infer schema-change authorization from acceptance of this Decision.

---

## 25. Hashing Is Not Decided Here

If a compatibility representation enters persisted canonical snapshots, its hashing semantics must be defined so round-trip and corruption checks remain deterministic.

This Decision does not define the physical canonical JSON, hash input, or compatibility-field ordering.

Those belong to implementation design after the product direction is accepted.

---

## 26. Comparison Behavior Is Not Decided Here

This Decision does not redesign Fingerprint comparison.

It establishes only that comparison must not silently interpret historical compatibility data as ordinary modern `AMBIGUOUS` semantics.

Operations that do not support compatibility semantics must fail closed, hold, or exclude the incompatible typed field according to a separately accepted comparison rule.

---

## 27. Proposed Decision

**PROPOSED PRODUCT DIRECTION: OPTION B — EXPLICIT HISTORICAL-COMPATIBILITY REPRESENTATION.**

Rationale:

1. Option A is safe but permanently excludes historically valid calibration evidence from normalized persistence workflows.
2. Option C keeps a superficially unified model but creates the greatest risk of turning historical provenance into a validation bypass.
3. An explicit compatibility representation most clearly preserves both truths: the exact historical semantic state and the stricter modern-generation invariant.
4. The compatibility state can be made visible to persistence, audit, corruption checking, and future tooling without pretending that the historical record is a valid normal Method B Resolution today.
5. The representation can be narrowly scoped to historical semantic-version compatibility rather than weakening `AMBIGUOUS` itself.

This proposed direction remains subject to independent review.

---

## 28. What Option B Must Mean

If Option B is independently accepted, the later implementation design must preserve the equivalent of:

```text
historical source outcome:
AMBIGUOUS

historical Concept alternatives:
[ROLE_CHILD]

modern semantic compatibility:
NONCONFORMING_TO_CURRENT_AMBIGUOUS_CARDINALITY

historical contract/provenance:
explicit and reviewable
```

These names are conceptual only.

This Decision does not freeze enum names, table names, JSON property names, or TypeScript types.

---

## 29. What Option B Must Not Mean

It must not mean:

```text
AMBIGUOUS is now allowed to have one alternative
```

for ordinary new records.

It must not mean:

```text
skip validation for historical data
```

It must not mean:

```text
raw extension replaces normalized semantics
```

It must not mean:

```text
historical record is corrupt
```

It must not mean:

```text
historical record satisfies the modern generation contract
```

---

## 30. Authority for Historical Compatibility

Normal product generation must not be able to self-declare a compatibility exception.

If Option B is implemented, compatibility classification must arise from an explicitly authorized historical preparation/import path with auditable provenance.

The exact authority representation is deferred to implementation design.

---

## 31. Validation Boundary

If Option B is implemented, validation must distinguish at least conceptually between:

```text
NORMAL MODERN RESOLUTION
```

and:

```text
AUTHORIZED HISTORICAL COMPATIBILITY RESOLUTION
```

Normal modern Resolution validation remains unchanged.

Historical compatibility validation must validate the historical compatibility contract rather than bypass validation.

---

## 32. Read-Time Boundary

A valid explicitly marked compatibility state must not be reclassified as corruption merely because it does not satisfy normal-generation cardinality.

Conversely, an unmarked `AMBIGUOUS + one alternative` state must continue to fail closed.

This distinction is essential to corruption integrity.

---

## 33. Write-Time Boundary

The normal `appendRevision` path for ordinary newly generated drafts must continue to reject `AMBIGUOUS` with fewer than two alternatives.

If historical compatibility is implemented, the authorized import/preparation path must not simply disable that validator.

It must enter through an explicit compatibility-aware contract whose input provenance is validated.

Exact API design is deferred.

---

## 34. Test Requirements if Implemented

A later implementation must prove at minimum:

### Normal accepted case

```text
AMBIGUOUS + >= 2 alternatives
→ accepted
```

### Normal rejected case

```text
AMBIGUOUS + 1 alternative
→ rejected
```

### Historical compatibility accepted case

```text
explicitly authorized historical compatibility
+
historical outcome AMBIGUOUS
+
[ROLE_CHILD]
→ preserved faithfully
```

### Unauthorized compatibility case

```text
caller attempts historical-compatible shape without authoritative provenance
→ rejected
```

### Round-trip

```text
save → export → dispose → reopen → load
```

preserves historical compatibility semantics exactly.

### Corruption case

unmarked or contradictory compatibility state fails closed.

### Source-equivalence case

persisted/prepared historical compatibility data remains traceable to the historical recovered source without invented alternatives or outcome relabeling.

---

## 35. Passage A Acceptance Case

If Option B is implemented, MY S06 Target Role should be the primary real-data acceptance case because it exercises the exact discovered boundary.

Acceptance must prove:

```text
historical outcome preserved:
AMBIGUOUS

historical alternative preserved:
ROLE_CHILD

second alternative invented:
NO

historical outcome relabeled:
NO

modern normal-generation invariant weakened:
NO
```

The rest of MY and GROK must still undergo normal field-level import preparation checks.

---

## 36. Current Readiness

At the current baseline:

```text
GROK:
SOURCE_READY
field-level preparation still required

MY:
SOURCE_READY
blocked from normal typed persistence at S06 Target Role

Vocabulary blocker:
CLOSED

Witness blocker:
PARTIALLY_CLOSED_NONBLOCKING

Passage A Preparation:
HOLD
```

This Decision draft does not change those statuses.

---

## 37. Non-Goals

This Decision does not authorize:

- Scripture reanalysis;
- historical artifact repair;
- new Concept creation;
- `ACT_RESOLVE_TO_ACT` adoption;
- general ontology expansion;
- comparison redesign;
- generalized schema migration;
- generic incomplete-data support;
- arbitrary legacy validation bypass;
- Passage B/C/D changes;
- database import;
- production import;
- UI changes.

---

## 38. Independent Review Questions

Before implementation authorization, an independent reviewer must evaluate at least:

1. Is Option B genuinely preferable to keeping MY as `HISTORICAL_EVIDENCE_ONLY`?
2. Does Option B preserve the modern `AMBIGUOUS >= 2` invariant strongly enough?
3. Can compatibility authority be made non-caller-arbitrary?
4. Does explicit compatibility create a parallel semantic model that is too costly for the demonstrated need?
5. Can write-time/read-time validation remain symmetric and fail-closed?
6. Can corruption detection distinguish an authorized compatibility record from malformed modern data?
7. Is the T1-valid/T2-invalid semantic-version category sufficiently general to justify persistence support without creating a generic migration framework?
8. Does the proposal preserve Artifact identity and source fidelity?
9. Should Option A remain the safer product choice given the currently demonstrated single historical case?
10. Does Option C offer any concrete advantage that outweighs its validation-bypass risk?

The reviewer must not implement the Decision.

---

## 39. Review Verdicts

Independent review must return one of:

```text
ACCEPT_OPTION_B
ACCEPT_OPTION_A_INSTEAD
ACCEPT_OPTION_C_INSTEAD
REVISE_DECISION
REJECT_COMPATIBILITY_FEATURE
```

A favorable verdict authorizes only a later implementation-design gate.

It does not authorize implementation.

---

## 40. Relationship to Current Untracked D1

The existing untracked vocabulary-provenance D1 remains untouched.

If this historical-ambiguity Decision is later adopted, the repository must still make an explicit separate disposition decision for the vocabulary-provenance D1.

Do not combine the two Decisions merely because both were triggered during Passage A historical preparation.

---

## 41. Decision Status

```text
Decision:
PROPOSE OPTION B — EXPLICIT HISTORICAL-COMPATIBILITY REPRESENTATION

Independent review:
NOT YET PERFORMED

Implementation:
NOT AUTHORIZED

Schema change:
NOT AUTHORIZED

Validation change:
NOT AUTHORIZED

Passage A preparation resumption:
NOT AUTHORIZED

Persistence execution:
NOT AUTHORIZED
```

---

## 42. Next Gate

If this document is adopted as a committed PROPOSED Decision, the next gate is:

```text
INDEPENDENT HISTORICAL AMBIGUITY COMPATIBILITY DECISION REVIEW
```

The Decision must be reviewed from a committed authoritative baseline before implementation design begins.

---

## 43. Final Proposed Decision

The project should preserve the modern `AMBIGUOUS >= 2` invariant for normal Fingerprint generation and persistence.

Historical FP-MVP-02A evidence that was valid under an earlier semantic contract but cannot satisfy that modern invariant must not be rewritten, expanded with invented alternatives, or silently treated as modern-valid.

For the demonstrated MY S06 case, this Decision proposes an explicit historical-compatibility representation as the preferred direction, subject to independent review against the simpler `HISTORICAL_EVIDENCE_ONLY` alternative and the higher-risk provenance-gated exception alternative.

No implementation authority is granted by this document.

```text
STATUS:
PROPOSED / NOT YET ACCEPTED

IMPLEMENTATION AUTHORITY:
NONE

PASSAGE A PREPARATION:
HOLD

NEXT GATE:
INDEPENDENT HISTORICAL AMBIGUITY COMPATIBILITY DECISION REVIEW
```

END OF FP-SQLITE-HISTORICAL-AMBIGUITY-COMPATIBILITY-D1.
