# BRM Future Theme Chain Note Source Authority Decision V1

## 1. Purpose and Scope

This document formalizes **Option C — mutually exclusive Note sources** for the
Future Theme Chain UNIT-C input contract.

It defines the selected authority contract only. It does not implement that
contract, add a Future Reader, change presentation code, migrate historical
assets, or modify the shared UI.

Status labels in this document distinguish:

- **DECIDED**: the selected source-authority decision.
- **PROPOSED**: behavior or implementation work recommended for a later
  authorized implementation slice.
- **NOT_PROVEN**: an impact that repository evidence does not establish.
- **DEFERRED**: a question outside this decision.

## 2. Existing Contract Evidence

The existing source contracts establish the following actual behavior:

- [FutureThemeChainInputV1.ts](../../src/core/futureThemeChain/FutureThemeChainInputV1.ts)
  defines optional `notes` and optional `datasetNotes`, both as collections of
  `FutureThemeChainNote`.
- [validateFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/validateFutureThemeChainInputV1.ts)
  currently selects `notes` first and falls back to `datasetNotes` when `notes`
  is not an array. It does not detect simultaneous own-property presence.
- [normalizeFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/normalizeFutureThemeChainInputV1.ts)
  also selects `notes` first and falls back to `datasetNotes`. The normalized
  output currently exposes one `notes` collection and does not retain
  `datasetNotes` as a second normalized authority.
- [presentFutureThemeChain.ts](../../src/application/themeChainPresentation/presentFutureThemeChain.ts)
  currently merges `input.notes ?? []` and `input.datasetNotes ?? []` in the
  Presentation Adapter. It may therefore process both arrays together even
  though Core normalization and validation do not define that combination as
  a source-authority contract.
- [ThemeChainPresentationModel.ts](../../src/application/themeChainPresentation/ThemeChainPresentationModel.ts)
  and [validateThemeChainPresentation.ts](../../src/application/themeChainPresentation/validateThemeChainPresentation.ts)
  receive presentation data rather than raw Future input authority. They do
  not themselves establish the UNIT-C input source rule.
- [FutureThemeChainInputV1.test.ts](../../tests/core/futureThemeChain/FutureThemeChainInputV1.test.ts)
  exercises mixed Dataset/Chapter Notes through `notes`, and retains separate
  Dataset/Chapter scope through `chapterThemeId`.
- [presentFutureThemeChain.test.ts](../../tests/application/themeChainPresentation/presentFutureThemeChain.test.ts)
  exercises a `datasetNotes`-only compatibility fixture and separately
  exercises mixed Chapter/Dataset ownership in `notes`.
- [BRM-FUTURE-THEME-CHAIN-INPUT-CONTRACT-V1.md](BRM-FUTURE-THEME-CHAIN-INPUT-CONTRACT-V1.md)
  identifies `notes: []` in the envelope example and requires Dataset or
  Chapter Note scope through `chapterThemeId`.
- [BRM-UNIFIED-THEME-CHAIN-U4-NOTE-FEASIBILITY-V1.md](BRM-UNIFIED-THEME-CHAIN-U4-NOTE-FEASIBILITY-V1.md)
  records that `datasetNotes` is a fallback Note source and that dual-array
  behavior is outside the bounded presentation probe.

The existing contract already represents both Note scopes in one Note domain
shape: `chapterThemeId === null` means Dataset scope, and a Chapter
`chapterThemeId` means Chapter scope. No separate persisted Chapter and Dataset
Note authority is present in the Future input contract.

## 3. Selected Option C

**DECIDED: Option C — mutually exclusive Note sources is selected.**

The input properties `notes` and `datasetNotes` identify two representations of
the same Note source authority, not two independent collections.

- `notes` is the canonical input collection.
- `datasetNotes` is a compatibility input alias.
- Both properties must not be own properties of the same input object.
- One selected collection may contain Dataset-scoped Notes, Chapter-scoped
  Notes, or both.

Implicit precedence, merging, content comparison and content-based source
selection are not permitted.

## 4. Canonical Note Authority

**DECIDED**

The canonical normalized collection is `notes`.

The normalized `FutureThemeChainInputV1` must expose Notes only through
`notes`. A future implementation must not retain `datasetNotes` as an
independent authoritative collection in normalized output.

Each canonical Note uses the existing `FutureThemeChainNote` shape:

- `noteId`
- `chapterThemeId`
- `noteType`
- `title`
- `content`
- `displayOrder`
- `noteSpecific`

Scope is determined by the existing UNIT-C field, not by the collection name:

- `chapterThemeId === null`: Dataset-scoped Note.
- `chapterThemeId` identifies an existing Chapter: Chapter-scoped Note.

The compatibility alias must not cause a Dataset-scoped Note to acquire
Chapter ownership, and must not change `noteSpecific`.

## 5. `datasetNotes` Compatibility

**DECIDED**

When `notes` is absent and `datasetNotes` is present:

- the normalizer may map `datasetNotes` into canonical `notes`;
- `noteId`, scope, type, title, content, display order and `noteSpecific`
  must be preserved;
- Dataset scope remains `chapterThemeId === null`;
- Chapter scope remains a matching non-null `chapterThemeId`;
- `noteSpecific` remains opaque;
- `noteSpecific` must not be interpreted, normalized semantically or copied
  into a different field.

`datasetNotes` is therefore an input compatibility alias, not a second
canonical or persisted Note authority.

## 6. Mutual Exclusion

**DECIDED**

Mutual exclusion uses own-property presence. It is not based on array length,
array identity or Note content.

The following combinations are rejected when both properties exist:

- `notes: []` and `datasetNotes: []`
- `notes: []` and `datasetNotes: [ ... ]`
- `notes: [ ... ]` and `datasetNotes: []`
- `notes: [ ... ]` and `datasetNotes: [ ... ]`

The presence check must use `Object.prototype.hasOwnProperty.call(...)` or
`Object.hasOwn(...)`. An inherited property is not the input property
presence for this contract.

The validator must:

1. detect both own properties first;
2. add one explicit source-authority issue;
3. reject the input;
4. not merge the arrays;
5. not select one array based on content or length.

Identical content across both arrays does not make the combination valid.

## 7. Absence and Empty Arrays

**DECIDED**

### CASE-A: Neither property present

This case is permitted by the existing Future validator and normalizer:

- the canonical normalized `notes` collection is `[]`.
- no source collection is explicitly provided.

The existing envelope and Core contract permit an empty Note collection.

### CASE-B: Only `notes` is present

- `notes` must be an array.
- `notes: []` is a valid explicitly empty canonical collection.
- `notes: [ ... ]` is the canonical selected collection.

### CASE-C: Only `datasetNotes` is present

- `datasetNotes` must be an array.
- `datasetNotes: []` is a valid explicitly empty compatibility collection.
- the normalizer maps it to canonical `notes = []`.
- `datasetNotes: [ ... ]` maps to canonical `notes` without changing scope.

### CASE-D: Both properties present

- both arrays empty: **reject**.
- one array empty and the other nonempty: **reject**.
- both arrays nonempty: **reject**.

An empty array is presence, not absence.

### CASE-E: One property present with a non-array value

The selected collection is invalid. A future implementation must reject it
with a collection-type issue and must not silently treat it as absent.

## 8. Duplicate Note Identity

**DECIDED**

Within the selected Note collection, every `noteId` must be unique.

Validation must reject duplicate IDs regardless of:

- matching title;
- matching content;
- matching type;
- matching display order;
- matching scope.

Duplicate IDs must not be silently deduplicated.

Mutual exclusion is the first source-authority check. Across `notes` and
`datasetNotes`, mutual exclusion rejects the input before duplicate collection
processing. Duplicate detection must not be used as a substitute for
mutual-exclusion validation.

Existing duplicate-ID convention: **PROPOSED** to reuse the existing
`id.duplicate` issue code and add the correct collection path.

## 9. Validator Requirements

**PROPOSED**

A future implementation of
[validateFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/validateFutureThemeChainInputV1.ts)
must:

1. detect own-property presence for `notes` and `datasetNotes`;
2. reject simultaneous presence before collection selection;
3. validate only the selected collection:
   - canonical `notes`, or
   - compatibility `datasetNotes` mapped into the same validation selection;
4. preserve existing Note field rules and the existing validation issue
   convention: structured `{ code, message, entityKind, entityId?, path }`;
5. require every `noteId` to be unique;
6. reject invalid Chapter references;
7. preserve Dataset scope for `chapterThemeId === null`;
8. return explicit issues rather than generic exceptions;
9. preserve all unrelated existing UNIT-C validation behavior.

Recommended issue conventions:

- simultaneous source presence:
  - code: `note.source.mutuallyExclusive`
  - entityKind: `input`
  - path: `$` or `notes/datasetNotes`
  - message: both source properties must not be present.
- `notes` is present but not an array:
  - code: `note.collection.type`
  - entityKind: `note`
  - path: `notes`
- `datasetNotes` is present but not an array:
  - code: `note.collection.type`
  - entityKind: `note`
  - path: `datasetNotes`
- duplicate selected Note ID:
  - code: `id.duplicate`
  - entityKind: `note`
  - path: `notes[n].noteId` or `datasetNotes[n].noteId`
- invalid Chapter scope:
  - reuse existing code `note.parent.missing`
  - path in the selected collection.

The exact issue strings and dual-array path representation should remain
consistent with existing validators. These codes are recommendations for the
future implementation; they are not current implemented behavior.

Preserve existing field expectations:

- Note type must be one of the existing Future Note type values;
- display order must be a positive integer;
- title and content must be non-empty;
- a non-null Chapter reference must name an existing Chapter;
- `noteSpecific` remains opaque.

## 10. Normalizer Requirements

**PROPOSED**

A future implementation of
[normalizeFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/normalizeFutureThemeChainInputV1.ts)
must:

1. validate first;
2. reject simultaneous source presence before normalization;
3. normalize a `notes`-only input as the canonical Note collection;
4. normalize a `datasetNotes`-only input by copying its Note objects into
   canonical `notes`;
5. produce one canonical `notes` collection;
6. not emit a second authoritative `datasetNotes` collection;
7. not merge conflicting arrays;
8. not silently discard an explicitly provided collection;
9. preserve deterministic ordering;
10. preserve original Note content and opaque fields;
11. freeze and deep-copy normalized data consistently with existing behavior.

The existing normalizer deterministically sorts Notes by Chapter scope,
display order and Note ID, while the existing Presentation Adapter groups
Dataset and Chapter scope and orders each group deterministically by display
order and Note ID. A future implementation may preserve those existing
ordering rules, but must not introduce a third or caller-dependent ordering
policy.

## 11. Presentation Adapter Boundary

**PROPOSED**

A future implementation of
[presentFutureThemeChain.ts](../../src/application/themeChainPresentation/presentFutureThemeChain.ts)
must:

1. consume canonical normalized `notes` only;
2. not merge `input.notes` and `input.datasetNotes`;
3. not reintroduce source data that the normalizer discarded;
4. not bypass UNIT-C validation;
5. preserve Chapter and Dataset scope;
6. preserve Note identity, type, title, content and display order;
7. preserve Future provenance;
8. leave `noteSpecific` opaque and uninterpreted.

Presentation may project Notes to root Dataset disclosures and matching
Chapter disclosures, but source authority remains upstream in Core validation
and normalization.

## 12. Backward Compatibility

**DECIDED**

Accepted existing representations:

- existing `notes`-only input remains accepted;
- existing `datasetNotes`-only input remains accepted;
- existing empty `notes: []` remains accepted;
- existing empty `datasetNotes: []` remains accepted;
- existing Dataset and Chapter scope remains accepted through
  `chapterThemeId`;
- existing Note normalization, identity, opacity and presentation behavior
  remain the compatibility baseline.

Explicit tightening:

- previously accepted dual-array inputs are rejected;
- the existing Core fallback and Presentation merge behavior are not
  backward-compatibility guarantees;
- U3/U4-A/U4-B behavior remains unchanged only for inputs that use one
  source or neither source.

Existing dual-array evidence:

- Core and Presentation source code contain dual-source merge/fallback paths;
- the feasibility fixture separately uses `datasetNotes`-only and `notes`-
  only inputs;
- no repository fixture or product caller was established by this review as
  supplying both properties simultaneously.

**NOT_PROVEN: DUAL_ARRAY_CALLER_IMPACT**

This review does not establish a real product caller or historical fixture
that depends on accepting two simultaneous arrays. Existing source code
therefore proves the former dual-array behavior existed in implementation
paths, but it does not prove actual caller impact.

## 13. Required Acceptance Controls

The implementation slice must test the following controls. Issue codes and
paths must be asserted explicitly, not only through generic exceptions.

| ID | Required control |
|---|---|
| S01 | `notes` only is accepted. |
| S02 | `datasetNotes` only is accepted and normalized to `notes`. |
| S03 | Neither collection is present; canonical `notes` is `[]`. |
| S04 | `notes: []` is accepted as explicitly empty canonical Notes. |
| S05 | `datasetNotes: []` is accepted and normalized to `[]`. |
| S06 | Both arrays nonempty: reject `note.source.mutuallyExclusive`. |
| S07 | `notes: []`, `datasetNotes: [ ... ]`: reject mutual exclusion. |
| S08 | `notes: [ ... ]`, `datasetNotes: []`: reject mutual exclusion. |
| S09 | Both arrays empty: reject mutual exclusion. |
| S10 | Duplicate `noteId` in `notes`: reject `id.duplicate`. |
| S11 | Duplicate `noteId` in `datasetNotes`: reject `id.duplicate`. |
| S12 | Identical duplicate content across both arrays: reject mutual exclusion first. |
| S13 | Conflicting duplicate content across both arrays: reject mutual exclusion first. |
| S14 | Invalid Chapter parent in the selected collection: reject `note.parent.missing`. |
| S15 | Chapter Note scope is preserved after canonical normalization. |
| S16 | Dataset Note scope is preserved after compatibility normalization. |
| S17 | Canonical normalization is deterministic and byte-stable. |
| S18 | Presentation consumes canonical `notes` only. |
| S19 | No Note loss occurs for valid one-source inputs. |
| S20 | Existing Transition, Native/Reviewed and presentation regressions pass. |

Minimum assertion locations:

- mutual exclusion: `notes` and `datasetNotes` own-property paths;
- collection type: `notes` or `datasetNotes`;
- duplicate ID: `notes[n].noteId` or `datasetNotes[n].noteId`;
- invalid Chapter: `notes[n].chapterThemeId` or
  `datasetNotes[n].chapterThemeId`.

## 14. Rejected Alternatives

**DECIDED**

### Option A — implicit precedence

Rejected. Selecting `notes` first and ignoring `datasetNotes` because one array
is present cannot detect conflicting sources and silently discards authored
input.

### Option B — merge both arrays

Rejected. Merging both arrays would create a third effective source selection
policy, combine independent compatibility representations and hide duplicate
or contradictory input.

The following behaviors are also rejected:

- silent fallback when both properties exist;
- silent deduplication;
- content-based source selection;
- treating an empty array as absent;
- Presentation-specific merge rules;
- changing Note scope based on collection name;
- creating a third Note domain model;
- migrating or rewriting historical SQLite.

## 15. Remaining Risks

- **NOT_PROVEN: dual-array caller impact**. No real caller dependence was
  established for simultaneous `notes` and `datasetNotes`.
- Existing scripts may merge both arrays even though the future contract will
  prohibit that input. The future implementation must update those direct
  Future-Input consumers, but this decision does not authorize those changes.
- Existing field validation is partly enforced by the Core validator and partly
  by the Presentation Adapter. The implementation slice must make the selected
  collection fully use the existing Core rules.
- Presentation ordering differs slightly by scope grouping; canonical
  normalization must not change Note content while preserving its deterministic
  rules.
- `noteSpecific` remains opaque; this decision does not define its schema or
  interpretation.
- Compatibility aliases do not imply a migration, publication or Reader.

## 16. Minimal Implementation Slice

**PROPOSED**

The next implementation slice should be:

**UNIT-U4-C2.3 — Note Source Authority Contract Implementation**

Recommended implementation files:

- [validateFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/validateFutureThemeChainInputV1.ts)
- [normalizeFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/normalizeFutureThemeChainInputV1.ts)
- [presentFutureThemeChain.ts](../../src/application/themeChainPresentation/presentFutureThemeChain.ts)

Focused tests:

- [FutureThemeChainInputV1.test.ts](../../tests/core/futureThemeChain/FutureThemeChainInputV1.test.ts)
- [presentFutureThemeChain.test.ts](../../tests/application/themeChainPresentation/presentFutureThemeChain.test.ts)

Relevant shared UI and existing Future presentation regressions should verify
that no shared UI or Presentation Model behavior changes.

This slice is recommended only; it is not authorized here.

## 17. Explicit Non-Authorization

This decision performs no implementation and authorizes no subsequent
implementation by itself.

It does not authorize:

- modification of UNIT-C;
- modification of the Presentation Model;
- modification of shared UI;
- modification of existing architecture documents;
- a Future Reader;
- Future product cutover;
- historical SQLite migration or rewrite;
- historical asset changes;
- publication or persistence;
- dataset or Chapter Note schema changes;
- interpreting `noteSpecific`;
- importing or validating real product data.

## 18. Final Decision

**DECIDED**

- Canonical normalized collection: `notes`.
- Compatibility input alias: `datasetNotes`.
- Mutual exclusion: `notes` and `datasetNotes` must not both exist as own
  properties.
- Empty arrays are explicit values and count as presence.
- Neither property present produces canonical `notes = []`.
- Duplicate IDs are rejected within the selected collection.
- Dataset scope remains `chapterThemeId === null`.
- Chapter scope remains a valid non-null Chapter reference.
- Dual arrays are an explicit contract tightening.
- No real dual-array caller impact is proven.
- Option C is selected.

**PROPOSED**

- exact future issue-code/classification details remain to be implemented;
- UNIT-U4-C2.3 is the next implementation slice.

**NOT_PROVEN**

- real-product caller or fixture dependence on simultaneous dual arrays.

**DEFERRED**

- schema migration;
- persistence or import;
- product Reader/cutover;
- historical SQLite changes;
- `noteSpecific` interpretation.
