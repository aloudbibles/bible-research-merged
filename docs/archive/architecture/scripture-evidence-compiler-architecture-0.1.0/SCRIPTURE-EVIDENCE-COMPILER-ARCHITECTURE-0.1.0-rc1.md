# Scripture Evidence Compiler Architecture

## 1. Document Status

| Field | Value |
|---|---|
| Architecture | `SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE` |
| Version | `0.1.0-rc1` |
| Status | `RELEASE CANDIDATE FOR FINAL ARCHITECTURE AUDIT` |
| Source checkpoint | `SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE-CHECKPOINT-2026-10-26` |
| Source | `SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE-0.1.0-draft` |
| Source audit | `ARCHITECTURE ADVERSARIAL AUDIT: PASS` |
| Implementation | `NOT AUTHORIZED` |
| Frozen | `NO` |
| Project phase | Unchanged |

This document formalizes the architecture direction recorded in the
source checkpoint. It is an architecture release candidate, not an
implementation plan, phase contract, schema, or authorization to begin
implementation.

The checkpoint remains authoritative for the architecture direction,
and the audited source draft is the direct basis for this RC1
promotion. Examples are non-normative unless this document identifies
the underlying rule as an architectural requirement.

## 2. Project Definition

Bible Research Workbench is not an automatic Bible interpretation
system. It is an auditable Scripture Evidence Compiler: it prepares an
auditable, replayable, comparable, and rejectable interpretation
environment.

AI may propose meaning. A proposed meaning does not become an accepted
research candidate until the applicable type, lineage, scope,
competition, and counter-evidence gates have been satisfied. A
candidate or promotion decision is not thereby declared true.

The governing principle is:

> REPRODUCIBILITY BEFORE PERSUASION

The first question is whether the research system can reconstruct how
an interpretation was derived. Persuasiveness is considered only after
that derivation can be audited.

## 3. Scope and Boundaries

This specification:

- formalizes the architecture principles and layer responsibilities
  recorded in the checkpoint;
- distinguishes architectural requirements from future implementation
  design;
- records unresolved decisions without choosing answers for them.

This specification does not:

- authorize implementation or change project phase;
- change `AGENTS.md`, the Version Ledger, or any frozen contract;
- change Scripture domain coordinates or the BibleRepository contract;
- change `MECHANICAL-FACT-RESEARCH-ISOLATION 1.0.0`;
- expand V0.6-A Keyword Concordance Core scope;
- define implementation phase numbers for the compiler architecture;
- define final IR schemas, storage formats, algorithms, scoring rules,
  or thresholds where the checkpoint leaves them unspecified.

If later design conflicts with a frozen contract, that conflict must be
resolved through the applicable approval process. This specification
does not silently revise a frozen contract.

## 4. Normative Language

In this specification, **MUST** and **MUST NOT** state architecture
requirements. Descriptive examples and candidate designs are
non-normative unless explicitly identified as requirements.

`UNSPECIFIED` means this specification deliberately provides no rule
for that decision. It is not permission to supply an implementation default or
to treat an example as a frozen rule.

## 5. Compiler Pipeline

The conceptual pipeline is:

```text
Authorized Sources
        ↓
Extraction
        ↓
L1 Lexical IR
        ↓
L2 Narrative / Event IR
        ↓
L2.5 Structural IR
        ↓
Frozen Evidence Package
        ↓
L3 Candidate Package
        ↓
Interpretation / Competition
        ↓
Ablation Gate
        ↓
Promotion Decision
```

Each layer has a bounded responsibility. A downstream interpretation
MUST NOT rewrite upstream source or mechanical facts to improve its
own fit.

The Frozen Evidence Package is a build artifact that fixes the evidence
available to a research run. It is not:

- an additional interpretation layer such as “L2.75”;
- a hidden place to inject interpretation;
- a substitute for L2.5 Structural IR.

It packages references and run-scoped evidence from the defined
upstream layers; it does not create new semantic authority.

## 6. SEC-1 — Evidence Is Immutable

Frozen evidence MUST NOT be rewritten to rescue, strengthen, or
otherwise accommodate a higher-level model.

If an authorized lower-level fact is legitimately corrected or new
evidence is validated, the change MUST produce a new Evidence Package
version. All downstream derivations and all competing candidates MUST
then be regenerated against that new package.

The versioned replacement process does not mutate the prior frozen
package or make its historical derivations appear to have used the new
evidence.

## 7. SEC-2 — Meaning Is Typed

The architecture MUST keep at least these meaning categories distinct:

- lexical meaning;
- proper-name etymology;
- narrative naming explanation;
- narrative function;
- structural function;
- L3 interpretation.

Meaning in one category MUST NOT be implicitly converted into meaning
in another category. For example:

```text
name gloss
≠ entity identity
≠ narrative action
≠ structural role
≠ L3 meaning
```

L3 claim strength MUST also be typed rather than left solely as
untyped prose. Possible strength labels such as `direct-text`,
`strong-structural`, `plausible-structural`, `speculative`, and
`unsupported` are examples only; this specification does not freeze
a final enum or its interpretation.

## 8. SEC-3 — Derivation Is Explicit

The architecture MUST support explicit reverse audit along this
lineage:

```text
L3 Claim
↓
L3 Candidate
↓
Structural Binding
↓
L2 Event
↓
L1 Lexical Record
↓
Scripture / Authorized Source
```

Every high-level assertion MUST be traceable through the applicable
derivation records to its Scripture or authorized source basis. A
broken or incomplete link does not automatically erase the claim, but
the claim MUST be downgraded or marked unsupported or unresolved as
appropriate.

Mandatory lineage is an architectural requirement. The exact lineage
fields, identifiers, and storage format remain future implementation
design and are `UNSPECIFIED`.

The checkpoint's JSON binding example is illustrative and
non-normative. It does not prescribe a schema.

## 9. SEC-4 — Blank Is Valid

These labels describe distinct architectural categories, not members
of one universal state enum:

- **Candidate evidence accounting:** `USED`, `UNUSED`, and
  `UNRESOLVED` describe a candidate's treatment of shared evidence.
  `UNUSED` means the record is understood but the candidate has no
  legitimate need for it. `UNRESOLVED` means it may be relevant to the
  candidate but its structural role cannot currently be established.
- **Scope validation:** `OUT_OF_SCOPE` records that evidence is outside
  the authorized scope for the candidate or evaluation.
- **Candidate evaluation:** `CONTRADICTING` identifies evidence that
  conflicts with a candidate; it is a candidate-relative evaluation
  finding and may also be reflected in that candidate's evidence
  accounting.
- **Promotion/result:** `REJECTED` describes a candidate or result that
  was rejected, not an evidence-record disposition.

These are architectural meanings and ownership boundaries only. They
do not define final implementation enums, schemas, transitions, or
whether any particular record can carry more than one accounting or
evaluation description.

`UNUSED` MUST NOT be treated as failure. The system MUST NOT require
every name, place, etymology, event, or lexical record to receive
symbolic meaning, and MUST NOT incentivize forced assignments merely
to increase apparent coverage.

## 10. SEC-5 — Models Compete on Identical Evidence

All competing candidates in one competition MUST consume the same
Frozen Evidence Package. Candidate-specific evidence injection is
forbidden.

When new evidence is accepted:

```text
new validated evidence
↓
new shared Evidence Package version
↓
regenerate every competing candidate package
```

No candidate may selectively retain the old package while another
candidate receives the new evidence.
Candidate-relative accounting or evaluation MUST NOT change the
contents of the shared Frozen Evidence Package. In particular,
candidate-specific `USED`, `UNUSED`, `UNRESOLVED`, or `CONTRADICTING`
classifications MUST NOT remove or add evidence, alter evidence content,
identity, or lineage, or give any candidate different frozen evidence.
All simultaneous competing candidates consume the same frozen evidence
records; a record may receive different candidate-relative
classifications for different candidates.

Possible model families in the checkpoint are non-normative examples,
not a required or exhaustive list.

## 11. SEC-6 — No New Evidence at L3

L3 has interpretation authority, not evidence-acquisition authority.
L3 may combine, compare, abstract, interpret, propose candidates,
identify conflicts, and conduct counter-analysis using its authorized
input package. L3 MUST NOT re-parse or re-interpret source-language
evidence, including Hebrew, or add new lexical meaning, proper-name
relations, cross-chapter connections, event facts, or unvalidated
source material to that package.

If L3 identifies potentially relevant new evidence or determines that
additional lexical/source-language analysis is required, it MUST
request that work through the upstream path:

```text
L3
↓
REQUEST-EVIDENCE
↓
L1 / L2 analysis and validation
↓
new Frozen Evidence Package
↓
freeze
↓
rerun Structural IR
↓
regenerate ALL competing L3 packages
```

The request state machine, assignment of a specific analysis to L1
versus L2, and validation workflow are not defined here.

## 12. IR Ownership

### 12.1 L1 Lexical IR

L1 owns factual lexical and source records. Possible content includes:

- Scripture coordinate;
- source token and surface form;
- lemma and morphology;
- proper-name record;
- conservative gloss;
- authorized lexicon reference and source attribution;
- entity reference;
- lexical confidence or status.

These are conceptual examples, not a final field list or schema. L1
MUST NOT own L3 interpretation.

### 12.2 L2 Narrative / Event IR

L2 owns narrative event records organized conceptually around:

```text
Actor
Action
Object
Relation
Result
```

L2 records MUST retain source linkage. L2 MUST NOT own symbolic
interpretation.

### 12.3 L2.5 Structural IR

L2.5 owns validated structural abstractions derived from L2 records.
It MUST be generated through an explicit template and binding-rule
contract.

The final template language, binding-rule language, and schemas are
`UNSPECIFIED`. Illustrative structural projections in the checkpoint
do not establish a final vocabulary or algorithm.

### 12.4 Frozen Evidence Package

The Frozen Evidence Package is a build artifact that freezes the
research run's shared permitted evidence and relevant
provenance/version references from upstream. It may include
references to L1 records, L2 events, L2.5 bindings, evidence radius,
and source versions.

It MUST NOT be treated as a new semantic layer, a hidden interpretation
channel, or a replacement for Structural IR.
It freezes the shared evidence universe, and all competing candidates
MUST receive the same frozen evidence records. The package MUST NOT
encode candidate-specific `USED`, `UNUSED`, `UNRESOLVED`, or
`CONTRADICTING` dispositions as intrinsic properties of an evidence
record. Those candidate-relative descriptions belong to candidate
assessment, including candidate evidence accounting or candidate
evaluation, and MUST NOT change the package's evidence contents,
identity, or lineage.

The checkpoint's phrase “unresolved / unused / contradicting records”
is retained conceptually only to identify shared records that may later
receive those candidate-relative dispositions. It does not assign those
dispositions to the Frozen Evidence Package itself. This reconciliation
does not posit a model-neutral evidence state; any such state would
require a future specification.

### 12.5 L3 Candidate Package

The L3 Candidate Package is the bounded input package for candidate
interpretation. Conceptually, it carries references to the shared
frozen evidence, structural bindings and lineage, that candidate's
unresolved/unused/contradicting accounting or evaluation, coverage
results, evidence radius, prohibited conversions/claims, and relevant
template/rule versions.

This conceptual responsibility does not freeze a package schema.
An L3 Candidate Package is not itself a final interpretation or
promotion decision.

## 13. Typed L3 Claims

L3 MUST NOT consist solely of untyped free-form prose. The architecture
MUST support, conceptually:

- claim content;
- typed claim strength;
- supporting bindings;
- contradicting records;
- unresolved records;
- status;
- an indication of cross-scope dependency;
- lineage.

This is a conceptual capability contract, not a field-by-field schema.
Candidate strength labels and claim status values shown in the
checkpoint remain examples unless separately approved. The final type
system, enum values, status transitions, and validation rules are
`UNSPECIFIED`.

## 14. Evidence Radius

The architecture records these conceptual evidence-radius levels:

| Radius | Concept |
|---|---|
| R0 | Current verse |
| R1 | Current narrative unit |
| R2 | Current book |
| R3 | Canonical or external cross-text |

Only the radius concept is established here.

```text
R1 boundary algorithm: UNSPECIFIED
Evidence-radius enforcement algorithm: UNSPECIFIED
Status: DESIGN REQUIRED
```

An AI-selected narrative unit could make an apparently mechanical R1
boundary encode an interpretation. R1 MUST NOT be left to an AI to
choose freely for each run. A boundary and enforcement method require
separate design, testing, audit, and approval before they can be
treated as defined behavior.

This specification defines no radius algorithm and makes no claim
that radius is mechanically enforced by the current system.

## 15. Model Competition

All competing candidates consume the same Frozen Evidence Package.
Competition may examine evidence and template coverage, explanation,
contradictions, unresolved critical evidence, exception burden,
dependence on weak etymology or cross-chapter evidence, and coverage
of terminal or anomalous nodes. These are comparison concepts, not a
scoring formula or exhaustive algorithm.

```text
Competition scoring formula: UNSPECIFIED
Thresholds: UNSPECIFIED
Status: DESIGN REQUIRED
```

Any future authoritative score must follow approved deterministic
rules. AI MUST NOT assign authoritative competition scores.

Model-family examples in the checkpoint are non-normative. This
architecture does not select a preferred family or rank models.

## 16. UNUSED and UNRESOLVED Discipline

`UNUSED` and `UNRESOLVED` are candidate-relative evidence-accounting
descriptions, not mutations to shared evidence and not universal
evidence-record states. Their meanings are distinct:

- **UNUSED:** the record is understood, but the current model has no
  legitimate need for it;
- **UNRESOLVED:** the record may be relevant, but its structural role
  cannot currently be established.

The architecture MUST permit a strong candidate to leave records
`UNUSED`. It MUST NOT force symbolic assignment to raise apparent
coverage.

This distinction does not define a scoring effect for either
description.

## 17. Coverage and Exception-Burden Concepts

The architecture records at least four distinct concepts:

- **Evidence Coverage:** important frozen records used by the model or
  accounted for through a permitted state such as `UNUSED`,
  `UNRESOLVED`, or `CONTRADICTING`.
- **Template Coverage:** required template slots that receive a legal
  binding.
- **Explanation Coverage:** frozen events or structural nodes that the
  candidate explains.
- **Exception Burden:** important facts treated as exceptions,
  irrelevant, unresolved, or handled through additional special rules
  for the candidate to hold.

```text
Concepts: RECORDED
Calculation rules: UNSPECIFIED
Weights: UNSPECIFIED
Thresholds: UNSPECIFIED
Status: DESIGN REQUIRED
```

These descriptions preserve the checkpoint's conceptual distinctions;
they do not define formulas, weights, denominators, or thresholds.
These concepts MUST NOT be combined using an invented default
calculation.

## 18. Ablation Gate

Ablation is an architectural promotion gate, not an optional appendix:

```text
L3 Candidate
↓
Competition
↓
Ablation
↓
Promotion Decision
```

The checkpoint's proposed ablation families are design candidates:

- A0 Full evidence;
- A1 Remove weak proper-name etymology;
- A2 Remove lexicon-only proper-name interpretations;
- A3 Current narrative unit only;
- A4 Remove cross-chapter associations;
- A5 Source-confirmed evidence only.

These candidates do not define final ablation procedures.

Possible future outcomes are `STABLE`, `DEGRADED`, `DEPENDENT`, and
`COLLAPSED`; these labels are not a frozen enum or classification
algorithm.

```text
Ablation thresholds: UNSPECIFIED
Classification algorithm: UNSPECIFIED
Status: DESIGN REQUIRED
```

A candidate that fails a required ablation MUST NOT be represented as
a strong promoted conclusion. This requirement does not specify which
ablations are required or how failure is determined.

## 19. Partially Expressible Interpretations

Limits on expressing an interpretation MUST NOT erase valid
provenance, evidence lineage, structural coverage, or the fact that a
candidate existed.

Where appropriate and permitted, a legal candidate-state record may
retain information such as candidate existence, allowed
domain/category, evidence support references, structural coverage,
unresolved evidence, contradictions, a safe abstract description,
whether detailed mapping is available, and why it is unavailable.
These are examples, not a required schema or mandatory field list.

The architecture MUST NOT require retention of prohibited detailed
content. Inability to expose a detailed mapping MUST NOT be treated as
proof that the candidate never existed.

## 20. Reproducibility Contract

The architecture MUST require sufficient metadata to support future
replay of a research derivation. Conceptually, replay metadata includes:

- Evidence Package identity, version, and hash;
- template identity and version;
- binding-rules identity and version;
- candidate identity and version;
- competition configuration;
- ablation configuration;
- result;
- unused evidence;
- unresolved evidence;
- contradictions;
- generation and review metadata.

This is a conceptual metadata requirement only. Hashing implementation,
storage schema, and serialization format remain `UNSPECIFIED`. This
specification defines no hash algorithm or persistent representation.

## 21. Promotion Boundary

Before a candidate can be promoted, the architecture requires checks
for:

- type;
- lineage;
- evidence radius;
- competition on identical evidence;
- contradictions;
- accounting of unresolved and unused records;
- the ablation gate;
- replay metadata.

The checks are architectural gates; their detailed algorithms,
thresholds, and schemas are not defined by this specification. A failed
gate MUST remain representable without forcing success. Non-promoted states
may include:

- `PROPOSED`;
- `WEAKENED`;
- `REJECTED`;
- `UNRESOLVED`;
- `OUT_OF_SCOPE`.

These labels belong to different conceptual owners: `UNRESOLVED`
above is candidate evidence accounting; `OUT_OF_SCOPE` is scope
validation; `CONTRADICTING` is a candidate evaluation finding;
`REJECTED` is a promotion/result outcome; and `PROPOSED` / `WEAKENED`
describe candidate or promotion results. They are examples, not a
universal enum, final status enum, transition system, or promotion
threshold.

## 22. Genesis 26 Acceptance Case

Genesis 26 is a non-normative reference and future acceptance case. It
does not define the architecture, and the architecture MUST NOT be
designed solely to fit this chapter.

The case should be capable of preserving distinctions such as:

- Isaac ≠ a related lexical action;
- well ≠ water ≠ living water;
- Ahuzzath ≠ companion/friend;
- Esau ≠ Edom ≠ Seir;
- narrative description ≠ name etymology;
- same-day adjacency ≠ causation;
- name gloss ≠ entity identity;
- cross-chapter association ≠ current-chapter fact.

These examples do not assert a symbolic interpretation or establish
new lexical, narrative, or historical facts.

## 23. Open Design Questions

The following remain intentionally unresolved and require separate
design:

- R1 narrative-unit boundary algorithm;
- evidence-radius enforcement algorithm;
- final IR schemas;
- entity identity and alias contract;
- template schema;
- slot-binding rule language;
- lineage storage format;
- Evidence Package hashing and versioning;
- coverage formulas;
- exception-burden formula;
- competition configuration;
- ablation thresholds;
- promotion thresholds;
- AI extraction authorization and review workflow;
- `REQUEST-EVIDENCE` state machine;
- implementation milestones and phase numbers.

Their unresolved status is intentional; none is silently filled by an
example or implementation default in this specification.

## 24. Frozen-Architecture Compatibility Audit

This specification was checked against the frozen
`MECHANICAL-FACT-RESEARCH-ISOLATION 1.0.0` contract and the
2026-10-26 architecture checkpoint. The alignment table classifies
each checkpoint principle as preserved, formalized, or intentionally
left unspecified. No conflict was identified.

| Checkpoint principle | Classification |
|---|---|
| Long-term Scripture Evidence Compiler definition and reproducibility before persuasion | FORMALIZED |
| Authorized Sources through Extraction and the compiler pipeline | FORMALIZED |
| No implementation authorization or project-phase transition | PRESERVED |
| SEC-1 Evidence Is Immutable | FORMALIZED |
| SEC-2 Meaning Is Typed | FORMALIZED |
| SEC-3 Derivation Is Explicit | FORMALIZED |
| SEC-4 Blank Is Valid | FORMALIZED |
| SEC-5 Models Compete on Identical Evidence | FORMALIZED |
| SEC-6 No New Evidence at L3 | FORMALIZED |
| L1, L2, L2.5, Frozen Evidence Package, and L3 responsibilities | FORMALIZED |
| Mandatory lineage with storage format unresolved | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Typed L3 claims without final schema or enum | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Evidence-radius concepts and algorithms | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Competition concepts, formula, and thresholds | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Coverage and exception-burden concepts and calculations | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Ablation gate, candidate families, thresholds, and classification | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Partially expressible candidates without forced detail retention | FORMALIZED |
| Reproducibility metadata without hash/storage/serialization choices | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Promotion checks and non-promoted outcomes | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Genesis 26 as non-normative acceptance case | PRESERVED |
| Adversarial checks for evidence injection, type conversion, radius crossing, template slot completion, ablation failure, fact mutation, `UNUSED`, hidden interpretation, and broken lineage | FORMALIZED / LEFT UNSPECIFIED AS REQUIRED |
| Open design questions and implementation milestones | LEFT UNSPECIFIED AS REQUIRED |
| Draft completion followed by independent adversarial audit | PRESERVED |

### 24.1 Mechanical Fact / Research Isolation

This specification does not change or reinterpret the frozen
`MECHANICAL-FACT-RESEARCH-ISOLATION 1.0.0` specification. In
particular, it does not:

- establish a second Scripture coordinate authority;
- add durable provenance to mechanical Concordance occurrences;
- make Concordance depend on Research;
- allow Research to mutate mechanical facts;
- add automatic classification or Alignment to frozen layers;
- authorize V0.6-A or any other implementation.

Scripture coordinate ownership and the frozen Concordance contract
remain unchanged. This specification makes no new claim about current
implementation behavior.

## 25. Release-Candidate Status and Next Boundary

```text
Version:
0.1.0-rc1

Status:
RELEASE CANDIDATE FOR FINAL ARCHITECTURE AUDIT

Architecture:
ARCHITECTURE CANDIDATE

Implementation:
NOT AUTHORIZED

Frozen:
NO

Source:
SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE-0.1.0-draft

Source audit:
ARCHITECTURE ADVERSARIAL AUDIT: PASS

AGENTS.md:
UNCHANGED
```

This release candidate is not frozen or an implementation
authorization. The next review step is a final architecture audit.
After creating RC1, stop and await that review; do not implement the
architecture or change project phase.
