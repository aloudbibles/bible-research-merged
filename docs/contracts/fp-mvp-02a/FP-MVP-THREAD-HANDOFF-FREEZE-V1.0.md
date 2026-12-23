# Bible Research / FP-MVP — Authoritative Thread Handoff Freeze V1.0

**Status:** FROZEN THREAD-TRANSITION BASELINE
**Purpose:** Start the next conversation without reopening the completed Passage A work or relying on this long thread for routine continuity.
**Scope:** Product direction, implementation checkpoint status, FP-MVP-02 calibration baseline, Passage A findings, unresolved items, deferred items, artifact-handling rules, and the next authorized gate.

---

## 1. Authority and Evidence Hierarchy

This handoff is a navigation and continuity artifact. It does **not** replace underlying evidence.

When claims conflict, use this precedence:

1. Frozen raw analyst artifact.
2. Frozen cross-analyst assessment.
3. Frozen cross-method assessment.
4. Actual repository state and the relevant independent audit artifact for implementation claims.
5. This frozen handoff summary.
6. Conversation recollection.

A summary must never silently overwrite a frozen artifact.

It has not yet been established that every FP-MVP-02A frozen artifact exists as a durable downloadable file rather than only in chat history. Before a future task depends on an old artifact, confirm its availability. Do not rerun an analysis and present the rerun as the original frozen artifact.

---

## 2. Product Direction

The prior main route was stopped:

```text
Scripture
→ MACULA / syntax
→ verse-level SVO
→ event aggregation
→ passage/chapter action chain
→ cross-passage comparison
```

The reason was not that MACULA data lacked value. The product needs high-level passage/chapter structural movements, and moving from sentence-level syntax/SVO into event identity, grouping, compression, principal action, state change, and passage-level action chains still requires semantic judgment.

Current product direction:

```text
Scripture passage
→ AI coarse/high-level structural observation
→ Raw Fingerprint
→ controlled semantic normalization
→ deterministic structural comparison
→ candidate structural similarities / gaps / inversions
→ human review against identified textual witnesses
```

MACULA/SVO is **not** a required dependency of this route.

Do not rebuild another large prerequisite infrastructure layer through the Concept system before the high-level hypothesis is empirically proven useful.

---

## 3. FP-01 and FP-MVP-01 Baseline

FP-01 tested whether independently generated coarse Raw Fingerprints could become structurally comparable after a small transparent normalization layer.

Core conclusions retained:

- Raw wording agreement is not required.
- Transparent normalizability is required.
- Raw values remain authoritative input evidence.
- Normalized comparison views are derived and must not overwrite Raw values.
- FP-01 and FP-MVP-02A are different experiments and must not be conflated.

FP-01 normalization states:

```text
MAPPED
IDENTITY_FALLBACK
UNRESOLVED
MISSING
```

Important rule:

```text
unmapped ≠ automatically UNRESOLVED
```

An identical unmapped value can compare through `IDENTITY_FALLBACK`. `UNRESOLVED` is reserved for explicitly recorded semantic/scope conflicts.

FP-MVP-01 retained five comparison fields:

```text
actorRole
action
target
stateChange
relationToPrevious
```

It did not authorize a global numeric similarity score.

FP-MVP-02A does **not** supersede the FP-MVP-01 implementation and does not authorize replacing current TypeScript Raw string fields with Concept IDs.

---

## 4. Implementation Track

Last stated independently accepted FP-MVP-01 implementation commit:

```text
8532e273e7caa1f70fc20c25c3ea13d2c99c3262
```

H1 hardening commit:

```text
8bdc2ea496a40aba24f34c28fd3f68c50927d143
```

H1 status:

```text
IMPLEMENTED / COMMITTED / PENDING INDEPENDENT RE-AUDIT
```

Do **not** describe H1 as independently accepted unless a later actual audit artifact or repository record establishes that status.

H1 addressed:

- runtime FingerprintField validation;
- schema-only stable snapshots;
- single-read field extraction;
- first-Step diagnostic accuracy;
- explicit positional-pairing boundary;
- middle-insertion and reordering tests.

Reported H1 validation included focused Fingerprint tests, dependency-direction tests, full regression, and build/typecheck, but independent H1 acceptance remains pending.

Implementation track and calibration track are distinct:

- H1 independent re-audit is an implementation-track gate.
- Passage B selection is a research/calibration-track gate.
- One does not automatically authorize or modify the other.
- Passage B calibration does not authorize repository implementation changes.
- H1 re-audit does not authorize Seed Vocabulary changes.

---

## 5. FP-MVP-02 Controlled Calibration Baseline

FP-MVP-02 V0.2 is the **adopted controlled baseline for calibration**.

It is not a final production ontology, persistence schema, or complete knowledge model.

Further open-ended redesign is out of scope during the current calibration sequence.

Key retained principles:

1. Canonical semantic identity is language- and translation-neutral.
2. Generation and confirmation evidence remain grounded in identified Bible-work textual witnesses.
3. Canonical Concept, Language Cue, and actual Bible-work wording are separate layers.
4. Language Cues are explanatory/recognition aids, not exact lexical alignment and not canonical comparison inputs.
5. Concept codes such as `ACT_RETURN` are semantic identifiers, not English words as ontology identity.
6. Vocabulary convergence is an empirical hypothesis, not a promised endpoint.
7. Participant identity is distinct from structural Role.
8. Ordered Steps are an MVP representation, not a claim that Scripture is intrinsically linear.
9. Historical data must not be silently rewritten when Concept definitions evolve.
10. Concept meanings eventually require revision/vocabulary-snapshot awareness for reproducibility.

The system must preserve genuine abstention and uncertainty through:

```text
EXISTING_CONCEPT
AMBIGUOUS
NEW_CONCEPT_PROPOSAL
NOT_APPLICABLE
UNRESOLVED_OBSERVATION
```

It must also preserve:

- information lost by abstraction;
- Added Premise risk;
- forced-fit pressure.

---

## 6. Concept Relations — Current Boundary

Do not treat previously discussed Concept relations as an operational graph.

Limited candidate taxonomic/lifecycle relation ideas such as `BROADER_THAN`, `MERGED_INTO`, and possibly `DISTINCT_FROM` remain subjects for later evaluation unless explicitly present in an adopted calibration artifact.

The following remain deferred from the active working set:

```text
RELATED_TO
OPPOSED_TO
POSSIBLE_REVERSAL_OF
MAY_LEAD_TO
numeric semantic relatedness
generalized Concept graph
```

No generalized Concept Graph is authorized.

---

## 7. FP-MVP-02A Experimental Purpose

Central empirical question:

> Can a small reusable Concept Vocabulary reduce representational drift without forcing Scripture into predefined semantic categories?

A negative result is allowed.

Two methods remain under calibration.

### Method A — Two-Pass

```text
Scripture
→ Pass A1: free structural observation without Seed Vocabulary
→ FREEZE
→ Pass A2: Concept Resolution against the frozen observation
```

A2 must not rewrite A1 Step count, boundaries, order, or observations.

### Method B — Controlled Single-Pass

```text
Scripture + Active Seed Vocabulary
→ observation-first structural analysis + Concept Resolution in one controlled run
```

Method B must still permit ambiguity, abstention, proposals, information-loss records, Added Premise risk, and forced-fit warnings.

---

## 8. Passage A Status

Passage A:

```text
Luke 15:11–32
```

Category:

```text
Movement / Return / Restoration
```

Textual witness:

```text
Chinese Scripture text supplied by the user
```

Status:

```text
PASSAGE A EXPERIMENTAL RUN CLOSED TO FURTHER ANALYSIS UNDER THE CURRENT PROTOCOL
```

Its artifacts are calibration evidence and must not be modified or regenerated as substitutes for the originals.

This does **not** mean:

- FP-MVP-02A is complete;
- Method A/B choice is closed;
- Seed Vocabulary is final;
- Concept candidates are adopted;
- production validation is complete.

Passage A has completed the planned Method A, Method B, within-method cross-analyst, and cross-method sequence **according to the current handoff record**.

---

## 9. Passage A — Method A Findings

Method A Seed snapshot:

```text
FP02A-A-LUKE15-SEED-V0.1
```

Independent A1 outputs used different Step granularity. The main divergence was segmentation, not a completely different passage skeleton.

Important observations:

- intention versus execution became structurally visible;
- the older son's final response remained unresolved;
- multi-action pressure occurred;
- multi-participant pressure occurred;
- granularity pressure occurred;
- stronger restoration / forgiveness / reconciliation readings were generally not forced.

One concrete Method-A problem was identified:

```text
GROK selected ACT_MOVE for a depletion/deprivation action.
```

This was assessed as a forced fit / resolution error.

That finding motivated a later experimental boundary clarification.

Method-A proposals included:

```text
STATE_ALLOCATED
ACT_DECIDE
STATE_INTENTION_FORMED
```

None was adopted.

Method-A Cross-Analyst result:

```text
METHOD_A_CONTINUE_WITH_VOCABULARY_REVIEW
```

---

## 10. V0.1B Boundary Clarification

Passage A Method B used:

```text
FP02A-A-LUKE15-SEED-V0.1B
```

V0.1B was a boundary-tightened experimental snapshot, not an automatic global vocabulary for future passages.

Key clarification:

```text
ACT_MOVE is a movement-domain fallback only.
```

It must not become a generic unknown Action bucket.

The same principle applies to neutral fallbacks generally: each fallback remains inside its semantic domain.

Method B did **not** receive Method-A proposals such as `ACT_DECIDE`, `STATE_INTENTION_FORMED`, or `STATE_ALLOCATED`.

Important confound:

The absence of the earlier ACT_MOVE failure under Method B is evidence that the clarified V0.1B boundary prevented or discouraged that failure under the changed instructions. It is **not** evidence that Method B itself is inherently safer.

The Seed snapshot for Passage B has **not** been decided. It may not silently inherit V0.1B or Passage-A proposals without an explicit calibration setup decision.

---

## 11. Passage A — Method B Findings

Method B independent outputs again differed mainly in Step segmentation/granularity.

Important observations:

- stable high-level passage core;
- open ending preserved;
- repeated multi-action pressure;
- repeated multi-participant pressure;
- repeated granularity pressure;
- stronger `ACT_RESTORE`, `ACT_FORGIVE`, `ACT_RECONCILE`, and `STATE_RESTORED` readings were not forced;
- no generic ACT_MOVE fallback failure was reported under V0.1B.

A major independent signal appeared around intention versus execution:

- one analyst preserved the gap through abstention/unresolved resolution;
- another proposed `ACT_RESOLVE_TO_ACT`.

Method-B Cross-Analyst result:

```text
METHOD_B_CONTINUE_WITH_NONBLOCKING_VOCABULARY_FINDINGS
```

---

## 12. Passage A — Intention / Execution Boundary

This is one of the most important findings to carry forward.

What is supported:

```text
INTENTION-TO-ACT ≠ EXECUTION-OF-ACTION
```

This semantic boundary pressure was reproduced across methods.

What is **not** supported:

```text
ACT_RESOLVE_TO_ACT is confirmed.
ACT_DECIDE is confirmed.
STATE_INTENTION_FORMED is confirmed.
```

Current status:

```text
Boundary pressure: cross-method reproduced.
Concept identity: unresolved.
Concept definition: unresolved.
Global adoption: NOT AUTHORIZED.
Second independent passage evidence: NOT CHECKED.
```

`ACT_RESOLVE_TO_ACT` is a single-analysis proposed label, not a cross-method confirmed Concept.

`ACT_DECIDE` is a Method-A proposal.

`STATE_INTENTION_FORMED` may be redundant with an Action-domain representation and remains deferred.

`STATE_ALLOCATED` was proposed but not strongly reproduced and remains deferred.

---

## 13. Passage A — Cross-Method Result

Cross-Method result:

```text
KEEP_BOTH_METHODS_FOR_FURTHER_CALIBRATION
```

Status:

```text
NO DEFAULT METHOD IS FROZEN
```

Passage A did not establish:

```text
METHOD_A_DEFAULT
METHOD_B_DEFAULT
METHOD_B_DEFAULT_METHOD_A_ESCALATION
```

Cross-method findings:

- structural core stability: no material difference;
- granularity preservation: mixed;
- vocabulary reuse comparison: insufficient for Method superiority;
- abstention/uncertainty: mixed, both preserved useful uncertainty;
- forced fit: mixed and confounded by V0.1 → V0.1B change;
- strong-Concept restraint: no material difference;
- intention/execution pressure: cross-method reproduced;
- multi-action / multi-participant pressure: reproduced across methods;
- open-ending preservation: no material difference;
- Method A yielded more detailed audit evidence;
- Method B appeared operationally lighter;
- Passage A did not show whether Method A's extra audit burden yields enough additional value to justify default use.

---

## 14. Step Model — Current Empirical Pressure

A recurring observation across Passage A is:

```text
A coarse Step may contain multiple actions and/or multiple active participants.
```

Therefore the project has **not** empirically demonstrated:

```text
Step = exactly one Actor + one Action + one Target
```

However:

```text
NO STEP-SCHEMA REDESIGN IS AUTHORIZED.
```

The current representation remains usable because it can retain:

- natural-language observations;
- primary/secondary Concepts where applicable;
- ambiguity;
- information loss;
- multi-action pressure;
- multi-participant pressure;
- granularity pressure.

Future passages should determine whether the pressure repeats in other genres.

Participant continuity also remains distinct from Role, but no participant-identity model is yet designed or authorized.

---

## 15. Artifact Integrity and Handoff Rules

Multi-artifact assessment now uses staged input by default:

1. initialize assessor;
2. assessor requests artifact A;
3. provide A;
4. assessor validates/registers/freeze A;
5. assessor requests artifact B;
6. provide B;
7. assessor validates/registers/freezes B;
8. input completeness gate passes;
9. only then send comparison instructions.

Do not manually reconstruct a frozen artifact from summaries where the original should exist.

Human-readable titles do not carry enough machine identity.

Future artifacts should begin with an explicit identity header such as:

```text
ArtifactType:
Experiment:
Passage:
Method:
SeedVocabularySnapshot:
Status:
```

Use structured JSON or durable downloadable artifacts when practical to reduce copy/paste corruption.

---

## 16. Durable Storage / Product Design Status

Do not begin database implementation from this handoff.

Long-term design still distinguishes:

```text
canonical structure
textual-witness evidence
language cues
```

JSON remains useful for:

- AI interchange;
- frozen fixtures;
- export;
- audit.

Physical persistence remains unresolved:

```text
SQLite
IndexedDB
other
```

No final production persistence schema is frozen.

Concept revision/lifecycle persistence requires revision awareness in principle, but its concrete schema is not frozen.

No Concept-management UI is authorized.

---

## 17. Explicitly Unresolved

The fresh thread must preserve these as unresolved/deferred:

1. Default Method A vs Method B vs escalation rule.
2. Whether Method A's additional audit burden is worth its cost.
3. Effect of V0.1 vs V0.1B confound on fallback comparisons.
4. Final Concept identity for intention-versus-execution pressure.
5. Whether `STATE_INTENTION_FORMED` is redundant.
6. Whether `STATE_ALLOCATED` merits preservation.
7. Preferred Step granularity; no normative Step count exists.
8. Whether repeated multi-action/multi-participant pressure eventually requires schema change.
9. Participant identity representation.
10. Concept-definition revision/lifecycle persistence details.
11. Operational Concept relations.
12. Physical database technology and final persistence schema.
13. Passage B exact reference.
14. Passage B textual witness.
15. Passage B Seed Vocabulary snapshot.
16. H1 independent re-audit.
17. Availability of every Passage-A frozen artifact as a durable file.

---

## 18. Explicitly Deferred / Out of Active Scope

Keep out of the active next-thread work unless separately authorized:

- comprehensive biblical ontology;
- generalized Concept graph;
- `RELATED_TO` as an operational catch-all;
- `OPPOSED_TO` operational graph;
- `POSSIBLE_REVERSAL_OF` operational graph;
- `MAY_LEAD_TO` Concept graph;
- numeric semantic similarity;
- embeddings;
- vector search;
- automatic clustering;
- automatic Concept merge/split;
- semantic Step alignment;
- graph-based Fingerprint redesign;
- multi-resolution Fingerprints;
- source-language lexical alignment;
- per-translation Fingerprint duplication;
- cross-corpus automatic scanning;
- final database technology;
- final persistence schema;
- UI implementation;
- AI-provider integration;
- MACULA/SVO dependency restoration.

Also keep separate from the active FP-MVP authority chain the unrelated “方向状态机方法论” document family unless a later task explicitly concerns it.

---

## 19. What to Drop from the Fresh Thread's Active Context

Do not carry into the active working prompt:

- the full raw Passage-A Step-by-Step outputs;
- any preferred Step count such as 6, 7, or 8;
- obsolete pre-V0.2 design drafts;
- the earlier large Concept-relation set;
- detailed MACULA implementation history;
- Passage-A regeneration instructions;
- claims that vocabulary must converge;
- claims that Step is theoretically one actor/action/target.

Detailed evidence remains in frozen artifacts/history; it should not clutter the next active working context.

---

## 20. Next Gate

Research/calibration track next gate:

```text
SELECT PASSAGE B
```

Target category:

```text
Conflict / Retaliation / Forgiveness pressure
```

Current Passage B state:

```text
Category: selected in principle.
Exact passage: NOT SELECTED.
Textual witness: NOT SELECTED / NOT PROVIDED.
Active Seed snapshot: NOT DECIDED.
Analyst sessions: NOT STARTED.
Calibration prompt: NOT FROZEN.
Analysis run: NOT AUTHORIZED YET.
```

Do not begin Passage B analysis during the selection step.

Passage B should preferably:

- differ materially from Luke 15;
- expose conflict/response pressure;
- test boundaries among retaliation, forgiveness, refusal, resistance, reconciliation, or neighboring meanings;
- not have been repeatedly used in earlier Fingerprint calibration;
- remain short enough for controlled A/B analysis;
- not require new infrastructure.

No Passage-A proposal may be silently inserted into the Passage-B Seed snapshot.

---

## 21. Fresh-Thread Starting Block

```text
BIBLE RESEARCH / FP-MVP — FRESH THREAD STARTING STATE

PRODUCT DIRECTION
Scripture passage
→ AI coarse structural observation
→ Raw Fingerprint
→ controlled semantic normalization
→ deterministic structural comparison
→ candidate structural similarities/gaps/inversions
→ human review against identified textual witnesses

MACULA/SVO is not a required dependency.

IMPLEMENTATION TRACK
FP-MVP-01 last stated independently accepted implementation:
8532e273e7caa1f70fc20c25c3ea13d2c99c3262

H1 hardening commit:
8bdc2ea496a40aba24f34c28fd3f68c50927d143

H1 status:
IMPLEMENTED / COMMITTED / PENDING INDEPENDENT RE-AUDIT

Do not call H1 independently accepted without later audit evidence.

CALIBRATION BASELINE
FP-MVP-02 V0.2 is the adopted controlled calibration baseline, not a final production ontology or persistence schema.

Preserve:
EXISTING_CONCEPT
AMBIGUOUS
NEW_CONCEPT_PROPOSAL
NOT_APPLICABLE
UNRESOLVED_OBSERVATION
information loss
Added Premise risk
forced-fit pressure

PASSAGE A
Luke 15:11–32 experimental run is CLOSED TO FURTHER ANALYSIS under the current protocol.
Its frozen artifacts must not be modified or regenerated as replacements.

Passage A established:
- stable shared high-level structure;
- persistent granularity differences;
- repeated multi-action and multi-participant pressure;
- cross-method intention-versus-execution boundary pressure;
- strong-Concept restraint;
- older son's open ending preserved.

Passage A did NOT establish:
- a default Method A/B strategy;
- adoption of ACT_RESOLVE_TO_ACT, ACT_DECIDE, STATE_INTENTION_FORMED, or STATE_ALLOCATED;
- Step-schema redesign;
- global Seed update;
- production Concept lifecycle;
- database technology.

METHOD STATUS
KEEP_BOTH_METHODS_FOR_FURTHER_CALIBRATION.

Method B used V0.1B with tightened neutral-fallback semantics.
The lack of Method A's ACT_MOVE failure in Method B cannot be attributed to method choice alone.

CONCEPT STATUS
The intention-versus-execution semantic boundary is cross-method reproduced.
No Concept label/definition is confirmed or adopted.
Second independent passage evidence has not been checked.

OPERATING RULES
Use staged artifact input for multi-artifact assessment.
Artifact identity must be explicit.
Handoff summaries are navigation, not replacements for frozen evidence.
No frozen Passage-A artifact is to be rerun as a substitute for missing evidence.

NEXT RESEARCH GATE
SELECT PASSAGE B ONLY.
Category: Conflict / Retaliation / Forgiveness pressure.

Not selected yet:
- exact passage;
- textual witness;
- Seed snapshot;
- analyst sessions;
- calibration prompt.

Do not begin Passage B analysis during selection.
Do not modify Seed Vocabulary.
Do not implement code.
Do not choose a database.
Do not expand ontology.

IMPLEMENTATION GATE STILL OPEN
H1 independent re-audit remains pending and is separate from Passage B selection.
```

---

## 22. Freeze Declaration

```text
THREAD HANDOFF FREEZE V1.0

GROK continuity review incorporated.
MY continuity review incorporated.

Passage A experiment artifacts are not reopened.
No Passage-A Concept proposal is adopted.
No Method default is selected.
FP-MVP-02A remains active.
Next research gate is Passage B selection only.
H1 independent re-audit remains a separate pending implementation gate.
```
