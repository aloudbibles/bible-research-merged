# FP-MVP-02 — Canonical Fingerprint Knowledge Model

**Draft Version:** V0.2
**Document Status:** CONSOLIDATED DRAFT FOR INDEPENDENT RE-REVIEW
**Purpose:** Define the minimum durable semantic foundation for language-neutral Scripture fingerprints while explicitly deferring ontology-scale infrastructure until calibration demonstrates value.
**Predecessor:** FP-MVP-01 Fingerprint Comparison Core + FP-MVP-01-H1 Boundary Hardening
**Revision Basis:** Consolidates the V0.1 draft with two independent design reviews that both returned `ACCEPT WITH REQUIRED DESIGN CORRECTIONS`.

---

## 1. Decision Summary

FP-MVP-02 adopts the following core distinction:

```text
Canonical Semantic Identity
          │
          │ supported by
          ▼
Textual Witness Evidence
          │
          │ explained through
          ▼
Language Cues
```

A Canonical Fingerprint has **translation-independent semantic identity**.

However, generation and confirmation are always grounded in one or more **identified textual witnesses**, such as a specific Bible Work, passage mapping, language, and text snapshot/hash.

Reuse of a Canonical Fingerprint for another Bible Work or translation is permitted as structural guidance, but applicability to an unreviewed textual witness MUST NOT be represented as already verified.

This distinction preserves cross-language reuse without erasing textual evidence.

---

## 2. Product Direction

The project no longer treats verse-level syntax/SVO extraction as a mandatory foundation for passage/chapter comparison.

The intended high-level flow remains:

```text
Scripture Textual Witness
        ↓
AI coarse structural observation
        ↓
Controlled Concept resolution
        ↓
Canonical Fingerprint Candidate
        ↓
Human review / revision
        ↓
Confirmed Canonical Fingerprint
        ↓
Deterministic structural comparison
        ↓
Candidate structural correspondences
        ↓
Human review against Scripture
```

AI performs high-level semantic abstraction.

Software performs validation, durable identity, Concept resolution support, reproducible comparison, persistence, provenance, and audit.

Human review remains authoritative for accepting research judgments.

---

## 3. Canonical Identity Is Not Textual-Witness Identity

The following MUST remain separate.

### 3.1 Canonical semantic identity

Represents reusable high-level structure such as:

```text
ROLE_PARENT
ROLE_CHILD
ACT_RETURN
ACT_FORGIVE
STATE_RESTORED
```

These are machine-facing semantic identifiers, not English words.

### 3.2 Textual witness evidence

Represents the concrete text used to generate or review a structural claim.

A witness reference must be capable of identifying, directly or by reference to the Scripture layer:

```text
Bible Work identity
language
canonical passage mapping
text snapshot / content hash
retrieval or source identity where needed
```

### 3.3 Language Cue

Provides non-authoritative natural-language guidance for understanding or locating a Concept.

Example:

```text
ACT_RETURN

zh:
返回 / 回去 / 归回 / 回转

en:
return / go back / come back / turn back
```

A Language Cue:

- is language-specific;
- is not Bible-version-specific by default;
- need not occur verbatim in the reader's selected translation;
- does not establish cross-translation applicability;
- does not participate directly in structural comparison;
- exists to help AI and human readers recognize the Concept.

Bible-Work-specific cue exceptions MAY be added later if real failures require them. They are not part of the initial model.

---

## 4. Canonical Passage Identity

A Canonical Fingerprint attaches to a canonical Scripture passage identity, not directly to a Bible Work.

Conceptually:

```text
CanonicalPassage
- passageId
- canonical book identity
- canonical passage locator / range identity
```

Simple continuous chapter/verse ranges are sufficient for the current MVP examples, but the architecture MUST NOT permanently assume that every passage or evidence anchor can always be represented as one continuous range.

Versification and cross-work passage mapping remain Scripture-layer responsibilities.

The Fingerprint evidence layer must be able to reference the mapping used for a textual witness.

---

## 5. Current Fingerprint Shape Is an MVP Representation

The current Fingerprint representation uses an ordered coarse Step sequence.

This is retained because FP-MVP-01 demonstrated that it can support useful deterministic comparison.

However:

> The ordered sequence is an MVP representation, not a claim that all Scripture structure is intrinsically linear.

Future passages may expose:

- simultaneous actions;
- embedded speech;
- repeated or cyclic movements;
- multiple actors or targets;
- conditional branches;
- discontinuous evidence;
- parallel rather than sequential units;
- states spanning multiple Steps.

FP-MVP-02 does NOT authorize a graph Fingerprint model now.

These possibilities are retained as design constraints against over-freezing the linear representation.

---

## 6. Canonical Step: Semantic Structure and Participant Identity

A Step should ultimately preserve both structural Concepts and participant continuity.

Conceptually:

```text
CanonicalStep
- stepId
- evidenceAnchor(s)
- actorParticipantRef
- actorRoleResolution
- actionResolution
- targetParticipantRef / targetResolution
- resultingStateResolution
- relation / ordering metadata
- structuralObservationRef
```

### Participant identity is not Role identity

A named or otherwise identified participant may instantiate different Roles in different Steps.

Example:

```text
participant: Joseph
Step A role: ROLE_CHILD
Step B role: ROLE_SERVANT
Step C role: ROLE_AUTHORITY
```

Therefore Role Concepts MUST NOT be used as a substitute for participant continuity.

FP-MVP-02 does not authorize construction of a comprehensive Bible Person ontology. It only preserves the architectural distinction.

---

## 7. Concept Clusters, Not Individual Words

A Concept represents a bounded structural semantic cluster rather than one lexical item or a bag of approximately related words.

A useful Concept should eventually demonstrate:

1. a stable semantic core;
2. explicit inclusion boundaries;
3. explicit exclusion boundaries;
4. reviewed examples;
5. identifiable nearest neighbours;
6. demonstrated usefulness in Fingerprint generation or comparison.

Example:

```text
ACT_RETURN
```

may include movement back toward a previous location, party, or structural position, but MUST NOT automatically imply:

```text
repentance
restoration
reconciliation
restored allegiance
return of possession
```

Those may be related in particular passages while remaining structurally distinct Concepts.

Concept selection is therefore a reviewable semantic decision, not a mechanically extracted fact.

---

## 8. Concept Domains

The current design retains four useful domains while reducing the operational vocabulary.

### 8.1 ROLE

Describes Step-relative structural role.

### 8.2 ACTION

Describes an occurrence attributed to an actor.

### 8.3 STATE

Describes a condition holding for a participant, object, relationship, or passage situation.

Where possible, resulting-state names SHOULD use state-oriented labels:

```text
ACT_FORGIVE  → STATE_FORGIVEN
ACT_RESTORE  → STATE_RESTORED
ACT_RECONCILE → STATE_RECONCILED
ACT_REJECT   → STATE_REJECTED
ACT_CONDEMN  → STATE_CONDEMNED
```

This avoids using process nouns as if they were achieved conditions.

### 8.4 RELATION / ORDERING

The design now distinguishes sequence metadata from stronger semantic relations.

`START` and simple ordering such as `THEN` MAY remain structural ordering metadata rather than Concept Vocabulary items.

Stronger relations such as `RESPONSE` or `CONTRAST` require semantic justification.

No separate TRANSITION Concept domain is introduced in FP-MVP-02.

If calibration repeatedly demonstrates that Action + State cannot represent important transitions cleanly, a later design gate may revisit this choice.

---

## 9. Concept Resolution Is Allowed to Abstain

A Step field MUST NOT be forced to carry one resolved Concept when the evidence does not support one.

Concept resolution must support at least:

```text
EXISTING_CONCEPT
AMBIGUOUS
NEW_CONCEPT_PROPOSAL
NOT_APPLICABLE
UNRESOLVED_OBSERVATION
```

For `AMBIGUOUS`, more than one candidate Concept may be retained.

For unresolved fields, the system must preserve the structural observation and candidate alternatives rather than fabricate a single canonical identity.

This rule is central to preventing the Seed Vocabulary from becoming a hidden ontology that controls observation.

---

## 10. Concept Definitions Are Versioned Knowledge

A durable `conceptId` alone is insufficient for historical reproducibility if its definition changes over time.

Concept definitions, inclusion boundaries, and exclusion boundaries MUST NOT be silently overwritten.

The architectural model therefore requires one of the following equivalent mechanisms:

```text
ConceptDefinitionRevision
```

or:

```text
immutable vocabulary snapshot/version
```

A historical Concept resolution must be able to identify the meaning boundary used when the resolution occurred.

Concept definition history may include:

```text
conceptId
conceptDefinitionRevisionId
canonicalCode
conceptType
definition
inclusionNotes
exclusionNotes
status
createdAt
supersedes
```

The physical schema remains deferred.

---

## 11. Concept Lifecycle

The minimal conceptual lifecycle remains:

```text
SEED
CONFIRMED
DEPRECATED
```

A new candidate is handled through a proposal workflow:

```text
PROPOSED
```

`PROPOSED` is a proposal state, not necessarily a permanent Concept lifecycle value.

Meaning:

- **SEED** — recommended starting vocabulary, explicitly non-authoritative;
- **CONFIRMED** — reviewed and sufficiently stable for reuse within its declared scope;
- **DEPRECATED** — historical identity retained but no longer recommended for new resolution;
- **PROPOSED** — candidate awaiting review and not automatically available as confirmed vocabulary.

Possible future states such as suspended/under-review remain deferred until actual cases require them.

---

## 12. Seed Vocabulary Principle

FP-MVP-02 retains a Seed Concept Vocabulary but changes its role substantially.

The V0.1 draft's long lists are now treated as a **candidate pool**, not as the operational preferred vocabulary.

The active Seed Vocabulary for any calibration MUST be deliberately small and selected to match the calibration passages.

Its purpose is to answer one empirical question:

> Can a small reusable Concept vocabulary reduce representational drift without forcing Scripture into preselected categories?

The project does not yet assume the answer is yes.

---

## 13. Minimal Candidate Seed Set for FP-MVP-02A

The exact active list MUST be frozen only after the calibration passages are selected.

The following is a **candidate minimal pool**, not an adopted ontology.

### 13.1 ROLE candidate pool

```text
ROLE_AGENT
ROLE_SPEAKER
ROLE_AUDIENCE
ROLE_PARENT
ROLE_CHILD
ROLE_AUTHORITY
ROLE_SERVANT
ROLE_MESSENGER
ROLE_OPPONENT
ROLE_OFFENDER
ROLE_HARMED_PARTY
ROLE_RECIPIENT
```

Deferred unless calibration requires them:

```text
ROLE_RULER
ROLE_FOLLOWER
ROLE_INTERCESSOR
ROLE_COMMUNITY
ROLE_OUTSIDER
ROLE_WITNESS
```

Notes:

- `ROLE_RULER` may initially resolve to `ROLE_AUTHORITY` unless evidence demonstrates comparison value in distinguishing them.
- `ROLE_HARMED_PARTY` replaces the narrower-sounding `ROLE_INJURED_PARTY`.
- Named participant identity remains outside Role Concepts.

### 13.2 ACTION candidate pool

Neutral/fallback actions:

```text
ACT_SPEAK
ACT_MOVE
```

Movement:

```text
ACT_DEPART
ACT_APPROACH
ACT_RETURN
ACT_WITHDRAW
```

Transfer / possession:

```text
ACT_GIVE
ACT_RECEIVE
ACT_TAKE
ACT_WITHHOLD
ACT_RESTORE
```

Response / conflict / restoration:

```text
ACT_REFUSE
ACT_ATTACK
ACT_RESIST
ACT_RETALIATE
ACT_PROTECT
ACT_RESCUE
ACT_ACCUSE
ACT_CONDEMN
ACT_FORGIVE
ACT_RECONCILE
ACT_INTERCEDE
```

Speech / dialogue:

```text
ACT_COMMAND
ACT_WARN
ACT_PROMISE
ACT_QUESTION
ACT_ANSWER
ACT_REQUEST
```

Potentially useful but not initially preferred without passage need:

```text
ACT_CALL
ACT_ACCEPT
ACT_FOLLOW
ACT_PUNISH
ACT_JUDGE
ACT_OBEY
ACT_DISOBEY
ACT_REPENT
ACT_DECEIVE
ACT_REVEAL
ACT_CONCEAL
```

The active set for calibration SHOULD be smaller than this candidate pool.

### 13.3 STATE candidate pool

Neutral location/presence:

```text
STATE_PRESENT
STATE_ABSENT
```

Coarse structural conditions:

```text
STATE_SEPARATION
STATE_CONFLICT
STATE_CAPTIVITY
STATE_DEPRIVATION
STATE_LOSS
```

Resulting conditions:

```text
STATE_RESTORED
STATE_RECONCILED
STATE_FREED
STATE_PROTECTED
STATE_PEACE
STATE_REJECTED
STATE_ACCEPTED
STATE_CONDEMNED
STATE_FORGIVEN
```

Deferred unless calibration requires them:

```text
STATE_ALIENATION
STATE_THREAT
STATE_UNITY
STATE_OBEDIENCE
STATE_REBELLION
```

Removed from state vocabulary:

```text
STATE_UNRESOLVED
STATE_RETURN
STATE_CONFLICT_ESCALATION
```

Rationale:

- analytical uncertainty is not a Scripture state;
- return is normally represented first as action/transition;
- escalation is more naturally tested as a relation/transition than a stable condition.

### 13.4 RELATION / ordering candidate pool

Ordering metadata:

```text
START
THEN
```

Very small semantic relation pool:

```text
REL_NONE
REL_CONTINUATION
REL_RESPONSE
REL_CONTRAST
```

Calibration-only if explicitly supported:

```text
REL_CAUSE
REL_RESULT
REL_ESCALATION
REL_INTERRUPTION
```

Deferred:

```text
REL_REVERSAL
REL_RESOLUTION
REL_PARALLEL
```

Removed:

```text
REL_UNRESOLVED
```

Uncertainty belongs to review/resolution state, not to the semantic relation itself.

---

## 14. New Concept Proposal

AI or a human reviewer may propose a new Concept when the active vocabulary is insufficient.

A proposal should contain:

```text
proposed canonical code
Concept domain
concise definition
observed example
textual witness anchor
nearest existing Concepts
why existing Concepts are insufficient
information lost if forced into the nearest Concept
possible boundary examples
provenance
```

A proposal does not become `CONFIRMED` automatically.

Possible review outcomes include:

```text
CONFIRM_FOR_REUSE
MERGE_INTO_EXISTING
KEEP_UNRESOLVED
REJECT
```

FP-MVP-02 does NOT freeze an arbitrary minimum passage count for confirmation.

Calibration should determine the evidence burden appropriate to different Concept types.

At minimum, confirmation should consider:

1. a reviewed positive example;
2. boundary comparison with the nearest existing Concept;
3. whether merging would distort a real comparison use case;
4. an exclusion/counterexample where practical;
5. whether the distinction is genuinely semantic rather than lexical, translation-induced, contextual, or merely a granularity preference;
6. whether the Concept appears reusable outside one passage.

---

## 15. Concept Relationship Families Are Separated

The V0.1 draft mixed taxonomic, lifecycle, and contextual relations. V0.2 separates them.

### 15.1 Minimal taxonomic relations

Potentially operational after calibration demonstrates need:

```text
EQUIVALENT_TO
BROADER_THAN
```

`NARROWER_THAN` may be derived as the inverse of `BROADER_THAN` rather than independently authored.

`EQUIVALENT_TO` must mean scoped semantic interchangeability, not approximate similarity.

A future `DISTINCT_FROM` relation may be useful for reviewed near-neighbour boundaries, for example:

```text
ACT_FORGIVE
DISTINCT_FROM
ACT_RECONCILE
```

It remains optional until a real calibration case requires it.

### 15.2 Lifecycle relations

```text
MERGED_INTO
```

This exists to preserve historical identity and MUST NOT be confused with ordinary semantic similarity.

### 15.3 Contextual / passage-structural relations

The following are NOT part of the initially operational Concept graph:

```text
RELATED_TO
OPPOSED_TO
POSSIBLE_REVERSAL_OF
MAY_LEAD_TO
```

Such observations may be recorded against particular passage/Step comparisons during research, but FP-MVP-02 does not authorize them as universal context-free Concept relations.

### 15.4 Uncertainty is not a semantic edge

`UNRESOLVED_RELATION` is removed as a substantive Concept relation type.

Uncertainty belongs to proposal/review state.

---

## 16. Fuzzy Matching Scope Is Reduced

FP-MVP-02 no longer treats a broad Concept graph as the immediate mechanism for fuzzy matching.

Near-term comparison may consider only:

```text
same Concept
broader/narrower candidate, where calibrated
same field configuration
ordered coarse skeleton
actor/target role correspondence
explicit missing/additional Steps
```

Future structural similarity may involve:

- different Step order;
- repeated patterns;
- actor/target reversal;
- one-to-many correspondence;
- omitted intermediate Steps;
- shared beginning with divergent resolution;
- same state reached through different actions;
- branches, cycles, or nested substructures.

These are acknowledged but explicitly deferred.

No embeddings, vector similarity, general fuzzy matcher, or numeric semantic score is authorized.

---

## 17. Convergence Is an Empirical Hypothesis

V0.1 stated or implied that the Concept Vocabulary was expected to converge.

V0.2 corrects this.

> Convergence is an empirical question, not a design guarantee.

Repeated Scripture analysis may reveal:

- a stable reusable core;
- domain-specific sub-vocabularies;
- permanent context-sensitive distinctions;
- multiple useful granularities;
- stable unresolved boundary regions;
- merge/split pressure that never disappears completely.

Evidence suggesting convergence may include trends such as:

```text
reuse of confirmed Concepts ↑
new proposals per passage ↓
ambiguity ↓ without forced-fit findings ↑
merge/split frequency ↓
independent definition-consistent reuse ↑
passage-specific Concepts ↓
```

A declining proposal rate by itself is NOT sufficient evidence of convergence because it may reflect increased forced fitting.

The system must preserve measurements of:

```text
reuse
proposal
ambiguity
forced fit
merge
split
definition consistency
```

without requiring a final single ontology.

---

## 18. AI Analysis Strategy Is Experimental

V0.2 does not mandate one generation strategy before calibration.

Two candidate methods should be tested.

### Method A — Two-pass

```text
Pass 1:
free coarse structural observation + textual basis + uncertainty

Pass 2:
resolve observation against reduced Concept Vocabulary
```

Resolution should preserve:

```text
selected Concept or abstention
alternatives considered
reason for selection
textual anchor
information lost by abstraction
whether resolution adds a premise beyond Pass 1
forced-fit warning
```

### Method B — Controlled single-pass

```text
Scripture
+
small Seed Vocabulary
+
explicit permission for:
AMBIGUOUS
NEW_CONCEPT_PROPOSAL
NOT_APPLICABLE
UNRESOLVED_OBSERVATION
```

FP-MVP-02A should compare the two methods empirically rather than resolving the disagreement by design preference.

No additional AI passes are authorized now.

---

## 19. Concept Resolution May Add Interpretation

Concept resolution is not always equivalent to lexical normalization.

The system should distinguish:

```text
observation preserved with little semantic loss
```

from:

```text
resolution adds an interpretive premise
```

A future resolution record should be able to preserve at least:

```text
source observation
selected Concept / alternatives
textual anchor
information lost by abstraction
added premise indicator / note
resolution provenance
review status
```

This protects against treating semantic categorization as if it were a purely mechanical normalization step.

---

## 20. Compatibility with FP-MVP-01

FP-MVP-01 remains valid as the current implemented comparison MVP.

Current behavior:

```text
Raw strings
→ Normalization Map V0.1
→ canonical labels
→ deterministic field comparison
```

Future direction:

```text
Structural observation
→ Concept resolution
→ Concept identity + definition revision
→ deterministic / narrowly typed structural comparison
```

The migration is evolutionary.

Normalization Map V0.1 MUST NOT be deleted or rewritten merely because the Concept model exists.

However, V0.2 adds an important migration caution:

> String normalization and semantic Concept resolution are not the same operation.

Each existing Normalization Map canonical output should eventually be reviewed as one of:

```text
direct Seed Concept candidate
alias of a Seed Concept
ambiguous mapping
obsolete normalization convenience
requires split by domain/context
```

No existing normalized label becomes a confirmed Concept automatically.

---

## 21. Durable Evidence and Review Identity

The semantic model must eventually preserve enough identity to reproduce how a Fingerprint was generated and accepted.

Minimum conceptual package:

```text
Canonical passage identity
Canonical Fingerprint identity
Fingerprint revision identity
ordered Step identities
Concept identities used
Concept definition revision / vocabulary snapshot
source structural observations
textual witness identity
Bible Work identity
text snapshot / hash
generation configuration
Concept resolution provenance
review decision
review evidence scope
```

### Review decision is a durable record

A Fingerprint revision being current does not by itself encode the complete review history.

A durable review decision should be able to identify:

```text
revision reviewed
review outcome
review authority / reviewer identity as appropriate
textual witness(es) considered
ordering/time identity
optional rationale
supersession if review later changes
```

The physical record design is deferred.

---

## 22. Status Dimensions Remain Orthogonal

Do not use one overloaded status enum.

The following remain independent questions:

1. Does a canonical Fingerprint exist?
2. What generated or authored the current revision?
3. Has that revision been reviewed?
4. Which textual witnesses support the review?
5. Is reuse against another Bible Work reviewed or merely unverified?
6. Is a mechanical comparison current or stale?
7. Has a human confirmed a structural parallel?

For example:

```text
Fingerprint:
PRESENT
AI_GENERATED
USER_CONFIRMED

Evidence:
CONFIRMED_AGAINST_CUVS
UNREVIEWED_AGAINST_KJV

Comparison A↔B:
COMPLETED
USER_CONFIRMED_PARTIAL
```

Exact enum names are not frozen by this design example.

---

## 23. Candidate Durable Semantic Areas

V0.2 deliberately stops short of freezing a final database schema.

The following are semantic **areas**, not approved table boundaries.

### Canonical structure

```text
canonical passage identity
canonical fingerprint identity
fingerprint revision
step identity
participant reference
```

### Textual witness evidence

```text
Bible Work / Scripture source reference
passage mapping reference
text snapshot/hash
review evidence scope
```

### Concept vocabulary

```text
Concept identity
Concept definition revision
Language Cue
Concept proposal
minimal taxonomy/lifecycle relation
```

### Generation / resolution provenance

```text
generation record
structural observation
Concept resolution record
```

### Comparison / human judgment

```text
comparison result
candidate correspondence
human review
parallel judgment
```

The following V0.1 names are therefore NOT frozen as final persistence entities:

```text
fingerprint_comparison
step_correspondence
parallel_review
step_parallel_review
concept_relation
```

They remain conceptual responsibilities until product behavior establishes useful invariants.

---

## 24. Language Cue Scope

Language Cues are explanatory/search aids, not guaranteed translation coverage.

One Chinese or English cue set may help readers across many translations, but failures are expected in cases such as:

- archaic wording;
- paraphrastic renderings;
- regional lexical preferences;
- different senses of the same expression;
- explicit versus implicit participants;
- source-text ambiguities resolved differently;
- translation choices that change which action/state is explicit.

Such failures should initially create review notes or exceptions, not per-translation Fingerprint duplication.

---

## 25. What Is Operational in the Next Phase

FP-MVP-02 approval authorizes only a calibration design, not a knowledge-system implementation.

The next phase may operationalize:

1. a small frozen passage set;
2. coarse structural observations;
3. a reduced passage-specific Seed Vocabulary;
4. Concept definitions with inclusion/exclusion boundaries;
5. `EXISTING_CONCEPT`, `AMBIGUOUS`, `NEW_CONCEPT_PROPOSAL`, `NOT_APPLICABLE`, and unresolved outcomes;
6. raw observation and resolution provenance;
7. exact Concept comparison;
8. limited broader/narrower testing only where examples require it;
9. human identification of forced fits, ambiguity, information loss, and missed distinctions;
10. empirical comparison of two-pass and controlled single-pass generation.

---

## 26. What Remains Deferred

The following are explicitly outside FP-MVP-02 adoption and FP-MVP-02A calibration:

- comprehensive biblical ontology;
- large fixed Seed Vocabulary;
- full multilingual Language Cue coverage;
- per-translation fingerprint projections;
- automatic proof of cross-translation applicability;
- generalized Concept graph;
- context-free opposition/reversal graph;
- causal Concept graph;
- `RELATED_TO` as a catch-all relationship;
- generalized fuzzy matching;
- numeric similarity scores;
- embeddings and vector search;
- automatic clustering;
- automatic merge/split decisions;
- generalized Step alignment;
- many-to-many correspondence implementation;
- graph Fingerprints;
- final physical database technology;
- final comparison persistence schema;
- final human-review persistence schema;
- automatic Concept retrieval;
- UI implementation;
- AI provider integration;
- automatic cross-corpus scanning;
- source-language lexical alignment;
- MACULA/SVO product dependency;
- multi-resolution Fingerprints;
- final opaque Concept ID migration;
- comprehensive participant/person ontology;
- comprehensive transition ontology.

---

## 27. FP-MVP-02A — Minimal Seed Vocabulary Calibration

The next recommended gate is a deliberately small experiment.

### 27.1 Passage set

Select four structurally varied passages:

1. movement / return / restoration;
2. conflict / retaliation / forgiveness;
3. dialogue containing request, question, answer, or refusal;
4. a non-narrative sequence where ordering does not necessarily imply cause or progression.

The passage identities should be frozen before generation begins.

### 27.2 Independent generation

Use at least two independent generation runs/models/analysts where practical.

Do not expose one generator's output to another.

### 27.3 Generation methods

Compare:

```text
Method A:
Two-pass observation → Concept resolution
```

against:

```text
Method B:
Controlled single-pass with reduced vocabulary and abstention/proposal escape hatches
```

### 27.4 Preserve for each resolution

```text
Pass 1 observation where applicable
textual anchor / witness
selected Concept
alternatives
ambiguity
new proposal
information lost by abstraction
added premise
forced-fit warning
nearest existing Concept when proposing a new one
```

### 27.5 Measure

Do not use majority voting as truth.

Record:

```text
exact Concept reuse
definition-consistent reuse
ambiguity rate
forced-fit rate
new proposal rate
vocabulary-caused disagreement
observation-level disagreement
Concepts never used
Concepts repeatedly confused
merge/split pressure
cross-passage reuse
```

### 27.6 Calibration outcome

The experiment should end with:

```text
Seed Concepts confirmed for reuse
Seed Concepts removed or deferred
boundary corrections
ambiguous regions
new Concept proposals
forced-fit findings
Method A vs Method B comparison
observed evidence for or against convergence
next minimal vocabulary
```

It must NOT end with automatic ontology expansion or database implementation.

---

## 28. Adoption Questions for Independent Re-Review

Before V0.2 becomes an accepted design baseline, reviewers should answer:

### Semantic identity

- Is translation-independent semantic identity now correctly separated from textual-witness evidence?
- Is cross-work reuse prevented from masquerading as cross-work verification?

### Concepts

- Are Concept definitions explicitly versioned/revision-aware?
- Can Concept resolution preserve ambiguity and abstention?
- Is the active Seed Vocabulary sufficiently reduced?
- Are neutral fallback Concepts useful without becoming dumping grounds?

### Structure

- Is participant identity correctly separated from Role?
- Does the draft avoid over-freezing a linear-only Scripture ontology?
- Is Action vs resulting State clearer than V0.1?

### Relations

- Are taxonomic, lifecycle, and contextual relationships now separated?
- Has the initial operational relation scope been reduced enough?

### Evidence and history

- Can historical Fingerprints retain the Concept meaning boundary used at creation/review time?
- Is actual Bible Work evidence preserved without making the Canonical Fingerprint translation-specific?

### Calibration

- Does FP-MVP-02A test the central hypothesis rather than implement the future knowledge system?
- Are convergence and two-pass generation now empirical questions rather than assumed truths?

### Scope

- Is final database technology still deferred?
- Are Concept graph, generalized fuzzy matching, UI, AI integration, and ontology expansion still explicitly out of scope?

---

## 29. Proposed Status if V0.2 Is Accepted

```text
FP-MVP-02
Canonical Fingerprint Knowledge Model

STATUS:
DESIGN BASELINE ACCEPTED

CANONICAL SEMANTIC IDENTITY:
LANGUAGE-NEUTRAL
TRANSLATION-INDEPENDENT

TEXTUAL EVIDENCE:
BIBLE-WORK-SPECIFIC
DURABLY REFERENCED

CROSS-WORK REUSE:
ALLOWED AS STRUCTURAL GUIDANCE
NOT AUTOMATICALLY VERIFIED

CONCEPTS:
BOUNDED SEMANTIC CLUSTERS
DEFINITION-REVISION-AWARE

CONCEPT RESOLUTION:
MAY ABSTAIN
MAY REMAIN AMBIGUOUS
MAY PROPOSE NEW CONCEPT

SEED VOCABULARY:
SMALL
CALIBRATION-SPECIFIC
NON-AUTHORITATIVE

LANGUAGE CUES:
LANGUAGE-SPECIFIC
NOT TRANSLATION-SPECIFIC BY DEFAULT
NON-AUTHORITATIVE
NOT EXACT ALIGNMENT

CONVERGENCE:
EMPIRICAL HYPOTHESIS
NOT REQUIRED OUTCOME

CONCEPT RELATIONS:
MINIMAL TAXONOMIC/LIFECYCLE CORE ONLY
CONTEXTUAL GRAPH DEFERRED

CURRENT STEP SEQUENCE:
MVP REPRESENTATION
NOT UNIVERSAL LINEAR ONTOLOGY

NORMALIZATION MAP V0.1:
RETAINED AS CURRENT MVP COMPATIBILITY MECHANISM

PHYSICAL DATABASE:
NOT YET FROZEN

NEXT GATE:
FP-MVP-02A MINIMAL SEED VOCABULARY CALIBRATION

IMPLEMENTATION BEYOND CALIBRATION:
NOT AUTHORIZED
```

---

## 30. Revision Notes from V0.1

V0.2 intentionally changes the original draft in the following ways:

1. qualifies translation independence by adding durable textual-witness evidence and cross-work applicability scope;
2. changes Concept convergence from an expected outcome to an empirical hypothesis;
3. reduces the Seed Vocabulary from a broad proposed ontology to a calibration-specific active subset drawn from a candidate pool;
4. requires Concept-definition revision or vocabulary-snapshot identity for reproducibility;
5. explicitly permits unresolved and multi-candidate Concept resolution;
6. separates participant identity from Role Concept identity;
7. reframes the ordered Step sequence as an MVP representation rather than a universal statement about Scripture structure;
8. separates ordering metadata from stronger semantic Step relations;
9. reduces Concept relations to a minimal taxonomic/lifecycle core and defers contextual relations;
10. removes `UNRESOLVED` as a Scripture State or semantic relation;
11. shifts State naming toward resulting conditions such as `STATE_RESTORED` and `STATE_FORGIVEN`;
12. adds neutral fallback candidates such as `ROLE_AGENT`, `ACT_SPEAK`, `ACT_MOVE`, `STATE_PRESENT`, `STATE_ABSENT`, and `REL_NONE`;
13. makes two-pass generation experimental and defines controlled single-pass as an explicit calibration alternative;
14. adds information-loss, added-premise, and forced-fit recording to Concept resolution;
15. stops treating the previously listed persistence names as approved final tables/entities;
16. narrows FP-MVP-02A to hypothesis testing rather than product persistence or ontology implementation.
