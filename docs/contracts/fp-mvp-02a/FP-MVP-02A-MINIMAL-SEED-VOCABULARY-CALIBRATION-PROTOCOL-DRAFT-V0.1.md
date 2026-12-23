# FP-MVP-02A — Minimal Seed Vocabulary Calibration Protocol

**Protocol Version:** Draft V0.1
**Status:** DRAFT FOR REVIEW / NOT YET EXECUTED
**Parent Design Baseline:** FP-MVP-02 Canonical Fingerprint Knowledge Model V0.2
**Purpose:** Empirically test whether a deliberately small, language-neutral Seed Concept Vocabulary improves Fingerprint consistency without forcing Scripture into preselected categories.
**Primary Output:** Calibration evidence and a minimal recommended Seed Vocabulary, not ontology expansion or product implementation.

---

## 1. Calibration Question

FP-MVP-02A answers one primary question:

> Can a small reusable Concept Vocabulary reduce representational drift in high-level Scripture Fingerprints without increasing forced-fit interpretation?

It also answers two secondary questions:

1. Does a two-pass process (free observation → Concept resolution) materially outperform a controlled single-pass process?
2. Which Concepts, if any, demonstrate enough cross-passage reuse and boundary stability to remain recommended for the next product stage?

The experiment MUST be capable of producing a negative result.

A valid conclusion may be:

```text
Seed Vocabulary does not yet improve reliability enough to justify adoption.
```

The protocol MUST NOT assume that Concept reuse, convergence, or two-pass generation will succeed.

---

## 2. What This Calibration Does Not Test

FP-MVP-02A does NOT test or authorize:

- a comprehensive biblical ontology;
- final Concept storage schema;
- SQLite, IndexedDB, or another physical database;
- production AI-provider integration;
- product UI;
- embeddings or vector search;
- numeric semantic similarity;
- automatic clustering;
- automatic Concept merge/split;
- generalized fuzzy matching;
- semantic Step alignment;
- graph Fingerprints;
- multi-resolution Fingerprints;
- automatic cross-corpus scanning;
- source-language lexical alignment;
- per-translation Fingerprint projection;
- MACULA/SVO dependency;
- generalized Concept relationship graph;
- theological correctness.

Any finding that points toward these capabilities is recorded as a future question, not implemented during this calibration.

---

## 3. Experimental Principles

### 3.1 Observation before system-building

The protocol tests the Concept hypothesis before building persistence or ontology infrastructure.

### 3.2 Real abstention

AI must be free to return:

```text
EXISTING_CONCEPT
AMBIGUOUS
NEW_CONCEPT_PROPOSAL
NOT_APPLICABLE
UNRESOLVED_OBSERVATION
```

A high abstention rate is evidence, not failure.

### 3.3 No majority voting

Agreement among multiple generators or reviewers does not automatically establish correctness.

The experiment records:

- shared observations;
- shared Concept resolutions;
- true semantic disagreements;
- granularity disagreements;
- schema/vocabulary-induced disagreements;
- unresolved cases.

### 3.4 Preserve weaker evidence

A later Concept resolution MUST NOT erase the earlier structural observation.

### 3.5 No retroactive vocabulary repair

Once a calibration run begins, the Active Seed Set is frozen for that run.

Do not add a Concept halfway through and silently rerun only the failures.

New Concept proposals are recorded and reviewed after the frozen run.

---

## 4. Calibration Passage Set

Use exactly four passage categories in the first calibration.

The final references MUST be frozen before generation begins.

### Passage A — Movement / Return / Restoration

Recommended anchor:

```text
Luke 15:11–32
```

Reason for inclusion:

- return/restoration structure is central to current Fingerprint experience;
- prior FP-01 work already supplies historical comparison evidence;
- it provides a bridge between Normalization Map V0.1 and Concept-based resolution.

The previous FP-01 outputs MUST NOT be shown to the new generators before their own outputs are frozen.

### Passage B — Conflict / Retaliation / Forgiveness

Select a passage where the relevant structural pressure is explicit enough to test boundaries among concepts such as:

```text
ACT_RETALIATE
ACT_FORGIVE
ACT_RECONCILE
ACT_WITHHOLD
ACT_RESIST
```

Selection criteria:

- avoid a passage already repeatedly fingerprinted during FP-01;
- prefer a passage with observable response-to-harm structure;
- avoid choosing a text solely because it neatly fits the candidate vocabulary.

### Passage C — Dialogue / Request / Refusal / Answer

Select a passage containing at least several clearly observable speech turns that can test:

```text
ACT_SPEAK
ACT_REQUEST
ACT_QUESTION
ACT_ANSWER
ACT_REFUSE
```

The passage should expose whether broad speech fallback Concepts are preferable to prematurely classifying every speech act.

### Passage D — Non-Narrative Ordered Structure

Select a non-narrative or strongly instructional passage where textual ordering does not automatically prove cause, result, or progression.

Purpose:

- test the difference between ordering metadata and semantic relation;
- test `START`, `THEN`, `REL_NONE`, `REL_RESPONSE`, and `REL_CONTRAST` boundaries;
- expose whether the current coarse Step representation can remain honest outside narrative.

### 4.1 Passage selection freeze record

Before any generation, record for each passage:

```text
calibrationPassageId
canonical passage reference
passage category
selection rationale
selected textual witness
Bible Work identity
language
text snapshot/hash where available
selection timestamp/order
```

No passage substitution after generation begins without terminating and versioning the calibration run.

---

## 5. Textual Witness Policy

Canonical semantic identity is translation-independent, but calibration evidence is witness-specific.

For each passage, freeze the concrete Bible Work/text supplied to the generators.

The first calibration SHOULD use one textual witness per passage unless cross-work behavior itself becomes the explicit experiment.

Do not mix Bible Works within one passage run and then interpret disagreement as Concept disagreement.

If another translation is later tested, treat it as a separately identified witness run.

Cross-work reuse does not equal cross-work verification.

---

## 6. Independent Generators

Use at least two independent generators/analysts where practical.

Recommended available set:

```text
JK
MY
GROK
```

No generator may see another generator's current calibration output before submitting its own frozen result.

Historical knowledge of Scripture cannot be eliminated and is not treated as protocol contamination.

Sharing another calibration answer is contamination.

### 6.1 Independence rule

For each passage × method combination:

```text
Generator A output → freeze
Generator B output → freeze
Generator C output → freeze, if used
```

Only after freeze may cross-generator assessment begin.

---

## 7. Experimental Arms

FP-MVP-02A compares two generation methods.

## 7.1 Method A — Two-Pass

### Pass A1 — Free Structural Observation

The generator receives:

- the frozen Scripture textual witness;
- the Fingerprint coarse-Step objective;
- no Active Seed Vocabulary.

The generator produces a coarse observation without assigning Concept IDs.

For each proposed Step preserve:

```text
stepId
sourceRange / textual anchor
sourceSummary
actor observation
action observation
target observation
resulting-state observation
relation/order observation
uncertainty
```

Pass A1 MUST be frozen before Pass A2.

### Pass A2 — Concept Resolution

The resolver receives:

- frozen Pass A1 observation;
- the same Active Seed Vocabulary used by all Method A resolvers;
- Concept definitions and exclusion boundaries;
- permission to abstain or propose.

For each Concept-bearing field record:

```text
resolutionOutcome
selectedConceptId, if any
alternativeConceptIds
reason
textualAnchor
informationLostByAbstraction
addedPremise
forcedFitWarning
newConceptProposal, if any
```

The resolver MUST NOT modify the frozen Pass A1 observation to make Concept selection easier.

---

## 7.2 Method B — Controlled Single-Pass

The generator receives:

- the frozen Scripture witness;
- the same coarse Fingerprint objective;
- the Active Seed Vocabulary and boundaries;
- explicit permission for abstention/proposal.

For each Step it produces both observation and resolution while still preserving:

```text
source observation
textual anchor
selected Concept / alternatives
information loss
added premise
forced fit warning
```

The prompt MUST state:

```text
Prefer an existing Concept only when it faithfully preserves the observed
coarse structural meaning.

Do not use an existing Concept merely because it is the nearest available
label.

If no active Concept is sufficiently faithful, return AMBIGUOUS,
NEW_CONCEPT_PROPOSAL, NOT_APPLICABLE, or UNRESOLVED_OBSERVATION as appropriate.
```

---

## 8. Active Seed Vocabulary Construction

The V0.2 Candidate Pool is not automatically the Active Seed Vocabulary.

For each calibration passage category:

1. identify only the candidate Concepts plausibly relevant to that passage category;
2. include necessary neutral fallback Concepts;
3. exclude speculative distinctions not required to test the passage;
4. freeze the per-category Active Seed Set before generation;
5. use the same set for every generator within the same passage/method comparison.

### 8.1 Minimality rule

The Active Seed Set should be small enough that a generator can meaningfully consider the supplied alternatives.

Do not add Concepts simply to make the vocabulary look comprehensive.

### 8.2 Neutral fallback policy

Candidate neutral fallbacks include:

```text
ROLE_AGENT
ROLE_SPEAKER
ROLE_AUDIENCE
ACT_SPEAK
ACT_MOVE
REL_NONE
```

Fallbacks are safety valves, not dumping grounds.

Record repeated fallback use because it may indicate:

- healthy abstention from over-specific classification;
- missing useful Concepts;
- excessively broad passage Steps;
- insufficient Concept definitions.

---

## 9. Concept Definition Packet

Every Active Seed Concept supplied to a resolver should include, at minimum:

```text
conceptId
Concept domain
short definition
inclusion notes
exclusion notes
one concise example where available
nearest boundary Concept(s) where relevant
```

Do not supply large theological or cross-corpus explanations.

The packet should define the structural distinction necessary for calibration, not persuade the model to select the Concept.

### 9.1 Vocabulary snapshot

Every frozen run must identify the exact Active Seed Vocabulary snapshot/version used.

This may initially be a calibration artifact identifier rather than a production database revision.

---

## 10. Calibration-Specific Candidate Seed Families

The exact lists are frozen only after passage selection.

The following are starting families, not mandatory complete sets.

### Passage A candidates

Likely useful:

```text
ROLE_PARENT
ROLE_CHILD
ROLE_AGENT
ACT_DEPART
ACT_RETURN
ACT_RESTORE
ACT_REFUSE
ACT_SPEAK
STATE_SEPARATION
STATE_DEPRIVATION
STATE_RESTORED
STATE_CONFLICT
STATE_REJECTED
START
THEN
REL_RESPONSE
REL_CONTRAST
REL_NONE
```

### Passage B candidates

Likely useful:

```text
ROLE_AGENT
ROLE_OPPONENT
ROLE_OFFENDER
ROLE_HARMED_PARTY
ROLE_RECIPIENT
ACT_ATTACK
ACT_RESIST
ACT_RETALIATE
ACT_WITHHOLD
ACT_FORGIVE
ACT_RECONCILE
ACT_PROTECT
STATE_CONFLICT
STATE_RECONCILED
STATE_FORGIVEN
STATE_PEACE
START
THEN
REL_RESPONSE
REL_CONTRAST
REL_NONE
```

### Passage C candidates

Likely useful:

```text
ROLE_AGENT
ROLE_SPEAKER
ROLE_AUDIENCE
ROLE_RECIPIENT
ACT_SPEAK
ACT_REQUEST
ACT_QUESTION
ACT_ANSWER
ACT_REFUSE
ACT_WARN
ACT_COMMAND
ACT_PROMISE
START
THEN
REL_RESPONSE
REL_CONTRAST
REL_NONE
```

### Passage D candidates

The active set should be especially conservative.

Likely useful:

```text
ROLE_AGENT
ROLE_RECIPIENT
ACT_SPEAK
ACT_COMMAND
ACT_WARN
ACT_GIVE
ACT_WITHHOLD
START
THEN
REL_NONE
REL_CONTINUATION
REL_CONTRAST
```

`REL_CAUSE` and `REL_RESULT` should be added only if passage selection explicitly requires testing causal interpretation.

These are planning examples and MUST be trimmed when the actual passages are frozen.

---

## 11. New Concept Proposal Record

For every `NEW_CONCEPT_PROPOSAL`, record:

```text
proposalId
passageId
stepId
field/domain
proposedCanonicalCode
proposedDefinition
textualAnchor
observedExample
nearestExistingConcepts
whyExistingConceptsAreInsufficient
informationLostIfForcedIntoNearest
possibleBoundaryExample
proposer
generationMethod
```

Also record:

```text
secondIndependentPassageEvidence:
AVAILABLE | NOT_AVAILABLE | NOT_CHECKED
```

If available, reference it.

The second-passage field is evidence, not a hard confirmation gate in FP-MVP-02A.

Do not search the whole Bible merely to manufacture a second example during the calibration run.

---

## 12. Proposal Review

After all frozen generation outputs are complete, review proposals.

Possible outcomes:

```text
CONFIRM_FOR_REUSE
MERGE_INTO_EXISTING
RETAIN_AS_PROPOSED
KEEP_UNRESOLVED
REJECT
```

Before `CONFIRM_FOR_REUSE`, consider:

1. reviewed positive example;
2. nearest-Concept boundary comparison;
3. whether merging would distort an actual structural comparison;
4. counterexample/exclusion evidence where available;
5. whether difference is semantic rather than lexical, translation-induced, contextual, or only granularity;
6. evidence of reuse beyond one passage, if available;
7. whether another independent passage example was available.

No fixed count automatically proves a Concept reusable.

---

## 13. Comparison Framework

Do not compare only final Concept IDs.

Assessment has three layers.

### Layer 1 — Observation agreement

Compare generators before Concept resolution where Method A permits.

Ask:

```text
Did they identify similar coarse Steps?
Did they select comparable textual anchors?
Did they identify similar actors/actions/targets/states?
Where is the first true structural disagreement?
```

### Layer 2 — Resolution agreement

Ask:

```text
Did similar observations resolve to the same Concept?
Did different observations collapse into the same Concept?
Did identical Concept IDs reflect definition-consistent use?
Did the vocabulary create disagreement that was not present in observation?
```

### Layer 3 — Product usefulness

Ask:

```text
Does the resolved Fingerprint make deterministic comparison more stable?
Did the Concept remove only superficial wording variation?
Did it erase structurally important differences?
Would a human reader find the Concept useful when returning to Scripture?
```

---

## 14. Calibration Metrics

FP-MVP-02A records descriptive metrics. No minimum threshold is predeclared as success.

### 14.1 Exact Concept reuse

For comparable observations, how often did independent resolvers select the same Concept?

### 14.2 Definition-consistent reuse

Where the same Concept was selected, did the observed meaning actually fit the same definition and exclusion boundaries?

This is more important than label reuse alone.

### 14.3 Ambiguity rate

How often was `AMBIGUOUS` needed?

### 14.4 Forced-fit rate

How often did review conclude that an existing Concept distorted the observation?

### 14.5 New proposal rate

How often did the active vocabulary appear insufficient?

### 14.6 Fallback rate

How often were neutral fallback Concepts selected?

### 14.7 Vocabulary-caused disagreement

How often did Concept selection create disagreement not already present in the structural observation?

### 14.8 Observation-level disagreement

How often did generators disagree before Concept resolution?

### 14.9 Information-loss incidence

How often did useful structural information disappear when resolving an observation to a Concept?

### 14.10 Added-premise incidence

How often did Concept resolution introduce a premise not present in the frozen observation?

### 14.11 Concept confusion pairs

Which Concept pairs were repeatedly confused?

Examples might include:

```text
ACT_FORGIVE / ACT_RECONCILE
ACT_DEPART / ACT_WITHDRAW
ACT_GIVE / ACT_RECEIVE
```

Do not assume these particular pairs will fail.

### 14.12 Unused Concepts

Which supplied Seed Concepts were never used?

Unused does not automatically mean invalid, but it is evidence against including them in a minimal active vocabulary.

### 14.13 Merge/split pressure

Did calibration repeatedly suggest that Concepts should be merged, split, or have their boundaries rewritten?

### 14.14 Cross-passage reuse

Did any Concept demonstrate definition-consistent reuse across structurally different passages?

### 14.15 Convergence signals

Record, but do not over-interpret:

```text
reuse pressure
proposal pressure
ambiguity pressure
forced-fit pressure
merge/split pressure
```

One calibration round cannot prove long-term convergence.

---

## 15. Method A vs Method B Assessment

Compare Two-Pass and Controlled Single-Pass on:

```text
observation fidelity
Concept reuse
definition consistency
ambiguity
new proposals
forced fits
information loss
added premises
review burden
output complexity
```

Possible outcomes include:

```text
METHOD_A_PREFERRED
METHOD_B_PREFERRED
NO_MEANINGFUL_DIFFERENCE
MIXED_BY_PASSAGE_TYPE
INSUFFICIENT_EVIDENCE
```

Do not declare Two-Pass superior merely because it produces more fields or evidence.

Do not declare Single-Pass superior merely because it is cheaper or shorter.

---

## 16. Calibration Artifact Format

For this experiment, durable product persistence is not required.

A calibration artifact may use JSON or another reviewable structured format.

Each artifact must preserve enough data to reproduce the assessment:

```text
calibrationRunId
protocolVersion
passageFreezeRecord
textualWitnessIdentity
method
generatorIdentity
seedVocabularySnapshotId
raw observation
resolution records
new Concept proposals
review findings
metrics inputs
```

The experiment artifact is evidence, not the final production database model.

---

## 17. Blindness and Information-Control Rules

Before submission freeze, generators/resolvers MUST NOT receive:

- another participant's current output;
- current consensus statistics;
- which Concepts previous generators preferred;
- which method currently appears better;
- post-hoc vocabulary corrections from another run.

They MAY receive:

- the frozen protocol;
- the frozen passage witness;
- the frozen Active Seed Set appropriate to their method;
- Concept definition packet;
- required output schema.

Historical published Scripture knowledge is not controllable and is not treated as contamination.

---

## 18. Review Discipline

Reviewers must distinguish:

```text
TEXTUAL OBSERVATION
CONCEPT RESOLUTION
ADDED PREMISE
UNCERTAINTY
PRODUCT JUDGMENT
```

A reviewer should not reject an observation merely because a different Concept would have been preferred if the underlying observation remains textually defensible.

Conversely, Concept agreement does not cure an observation that already added unsupported meaning.

---

## 19. Stop Conditions

Pause or terminate the calibration if:

1. the passage witness changes after generation begins;
2. the Active Seed Set changes inside a frozen comparison run;
3. one generator sees another generator's unreviewed output before freeze;
4. the output schema is changed in a way that makes runs non-comparable;
5. the calibration begins requiring a large ontology or database implementation merely to continue;
6. a passage selection proves unusable for its intended calibration category before meaningful results are produced.

If a run is restarted, assign a new calibrationRunId and preserve the abandoned run as diagnostic evidence where practical.

---

## 20. Success / Continue / Stop Decision

FP-MVP-02A does not use one numerical pass threshold.

### CONTINUE toward Concept-based product generation when evidence shows:

- repeated definition-consistent Concept reuse;
- Seed Vocabulary removes superficial naming drift;
- forced fits remain identifiable and avoidable through abstention;
- useful distinctions survive resolution;
- at least some Concepts transfer across passages;
- the review burden remains proportionate to product value.

### REVISE AND RECALIBRATE when evidence shows:

- Concept definitions are useful but boundaries are unstable;
- Active Seed Set is too large or too small;
- neutral fallbacks dominate unexpectedly;
- Method A/B prompts introduce avoidable bias;
- a few Concept pairs account for most confusion.

### STOP / RETHINK the Concept strategy when evidence shows:

- stable Concept IDs merely hide inconsistent meanings;
- forced fitting is common even with abstention;
- observations are consistently more useful than resolved Concepts;
- Concept resolution discards the distinctions needed for comparison;
- calibration overhead approaches the complexity of the abandoned low-level route without producing clearer product value.

A STOP result is a successful experimental outcome if it prevents unnecessary infrastructure.

---

## 21. Required Final Calibration Report

The final report should use this structure:

```text
# FP-MVP-02A Calibration Report

## 1. Calibration Status
COMPLETE / PARTIAL / STOPPED

## 2. Frozen Inputs
- protocol version
- four passages
- textual witnesses
- Active Seed Vocabulary snapshots
- generators
- methods

## 3. Observation Results
- shared observations
- major divergences
- first divergence points

## 4. Concept Resolution Results
- exact reuse
- definition-consistent reuse
- ambiguity
- forced fits
- fallbacks
- new proposals
- information loss
- added premises

## 5. Method A vs Method B
- evidence
- trade-offs
- preferred method or unresolved result

## 6. Concept Findings
- KEEP FOR REUSE
- REDEFINE
- MERGE CANDIDATE
- SPLIT CANDIDATE
- DEFER
- REJECT

## 7. New Concept Proposals
- proposal
- nearest Concept
- boundary reason
- second independent passage evidence status
- disposition

## 8. Convergence Evidence
- evidence for
- evidence against
- unresolved

## 9. Product Value Assessment
Does Concept resolution improve the Fingerprint enough to justify continuation?

## 10. Recommendation
CONTINUE / REVISE_AND_RECALIBRATE / STOP_AND_RETHINK

## 11. Next Authorized Gate
Recommendation only. Do not implement automatically.
```

---

## 22. Governance of Results

FP-MVP-02A calibration results do not automatically modify:

- FP-MVP-01 implementation;
- Normalization Map V0.1;
- FP-MVP-02 Design Baseline;
- existing frozen FP-01 fixtures;
- product database schema;
- application UI.

Any adoption of findings requires a separate explicit design/implementation gate.

---

## 23. Proposed Protocol Status After Review

If independently accepted, this protocol should be frozen as:

```text
FP-MVP-02A
Minimal Seed Vocabulary Calibration Protocol

STATUS:
CALIBRATION PROTOCOL ACCEPTED / FROZEN

PARENT DESIGN:
FP-MVP-02 CANONICAL FINGERPRINT KNOWLEDGE MODEL V0.2

PRIMARY QUESTION:
DOES A SMALL SEED VOCABULARY REDUCE REPRESENTATIONAL DRIFT
WITHOUT INCREASING FORCED FIT?

PASSAGES:
4 FROZEN STRUCTURALLY VARIED PASSAGES

METHODS:
TWO-PASS
CONTROLLED SINGLE-PASS

GENERATORS:
INDEPENDENT
BLIND UNTIL OUTPUT FREEZE

CONCEPT RESOLUTION:
ABSTENTION ALLOWED
AMBIGUITY ALLOWED
NEW PROPOSALS ALLOWED

CONVERGENCE:
MEASURED AS HYPOTHESIS
NOT ASSUMED

DATABASE:
NOT REQUIRED

ONTOLOGY EXPANSION:
NOT AUTHORIZED

FINAL OUTPUT:
CALIBRATION REPORT + MINIMAL NEXT VOCABULARY RECOMMENDATION
```

---

## 24. Recommended Immediate Next Action

Before execution:

1. independently review this protocol for experimental bias and unnecessary complexity;
2. freeze the four actual passage references;
3. create the reduced Active Seed Set for each passage category;
4. create the Method A and Method B prompt templates;
5. freeze the output schema;
6. only then run the blind calibration.

Do not begin database or product implementation before the calibration evidence is reviewed.
