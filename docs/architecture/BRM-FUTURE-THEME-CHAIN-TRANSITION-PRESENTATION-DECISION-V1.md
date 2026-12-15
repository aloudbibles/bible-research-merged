# BRM Future Theme Chain Transition Presentation Decision V1

## 1. Purpose and Scope

This document decides the minimum truthful Transition presentation contract
needed for future Theme Chain transitions. It is a decision only.

It does not implement the contract, modify TypeScript, add UI behavior,
implement Note presentation, import or publish Future data, or authorize a
Future Product Reader.

Status labels:

- **DECIDED**: fixed by this document.
- **PROPOSED**: a future implementation recommendation, not an implemented API.
- **NOT_PROVEN**: source evidence does not establish the claim.
- **DEFERRED**: outside this decision.

## 2. Existing Contract Evidence

The Future Core input defines
`FutureThemeChainTransition` with `transitionId`,
`fromChapterThemeId`, `toChapterThemeId`, `transitionLabel`,
`explanation`, `strengthLabel`, and optional `transitionSpecific`
in [FutureThemeChainInputV1.ts](../../src/core/futureThemeChain/FutureThemeChainInputV1.ts).

The Future normalizer:

- normalizes and deep-freezes transitions;
- sorts transitions by `transitionId`;
- preserves optional `transitionSpecific` through canonical unknown-value
  handling.

See [normalizeFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/normalizeFutureThemeChainInputV1.ts).

The Future Core validator currently:

- validates Transition identity uniqueness;
- validates that both endpoint fields exist and refer to existing Chapters.

It does not currently validate Transition label, explanation, or strength
content. See [validateFutureThemeChainInputV1.ts](../../src/core/futureThemeChain/validateFutureThemeChainInputV1.ts).

The existing shared Presentation contract has:

- `ThemeChainTransitionPresentation.id`;
- display-only `fromLabel` and `toLabel`;
- `label`;
- nullable `explanation`;
- nullable `strengthLabel`;
- `provenance`.

It has no typed source Chapter identity or typed destination Chapter identity.
See [ThemeChainPresentationModel.ts](../../src/application/themeChainPresentation/ThemeChainPresentationModel.ts).

The Presentation validator currently:

- requires a unique Transition `id` within each incoming/outgoing collection;
- validates labels and nullable text;
- validates provenance;
- does not validate endpoint identity fields or cross-collection consistency.

See [validateThemeChainPresentation.ts](../../src/application/themeChainPresentation/validateThemeChainPresentation.ts).

The shared UI renders incoming and outgoing Transition lists, preserving the
object fields it receives. It does not navigate from Transition labels and
does not infer Chapter identity.
See [SharedThemeChainResearchView.tsx](../../src/features/themeChainPresentation/SharedThemeChainResearchView.tsx).

The Future adapter currently initializes both incoming and outgoing collections
as empty and explicitly discloses Transitions as
`INTENTIONALLY_OUT_OF_SCOPE`.
See [presentFutureThemeChain.ts](../../src/application/themeChainPresentation/presentFutureThemeChain.ts).

Existing Reviewed adapters use the same Transition presentation object and
map the existing source endpoint identities into display labels. The old
presentation contract therefore has enough information for its current
display behavior but not enough for typed identity/projection validation.

## 3. Transition Identity Decision

**DECIDED: Transition identity SHALL remain `ThemeChainTransitionPresentation.id`.**

The existing field already maps faithfully to
`FutureThemeChainTransition.transitionId` and the same source identity is
used by both incoming and outgoing projections.

The identity SHALL NOT be dropped, derived from labels, or replaced with
Chapter labels or array indexes.

**NOT_PROVEN: Existing source ordering may be authored ordering.** The source
ID is a stable identity, not evidence of display intent.

### Options considered

**OPTION-A: Preserve Transition ID in existing metadata or provenance**

Rejected as insufficient for the Presentation contract. Metadata could carry
the string for display, but it would not provide typed identity, uniqueness
enforcement, or consistent projection identity. Provenance is field authority,
not entity identity.

**OPTION-B: Add a typed Transition ID field**

Not selected. The existing `id` field already is the typed Presentation
identity. Adding another Transition ID field would duplicate identity and
increase validator/UI complexity.

**DECIDED: Use existing `id` for Transition identity.**

## 4. Endpoint Identity Decision

**DECIDED: Source and destination Chapter identities SHALL be explicit typed
fields on the existing Presentation Transition object.**

The proposed names are:

- `fromChapterThemeId`
- `toChapterThemeId`

These names mirror the authoritative Future and Reviewed domain fields.
Labels SHALL remain presentation text only; they SHALL NOT substitute for
identity.

The minimum faithful mapping is:

```text
FutureThemeChainTransition.transitionId
  -> ThemeChainTransitionPresentation.id

FutureThemeChainTransition.fromChapterThemeId
  -> ThemeChainTransitionPresentation.fromChapterThemeId

FutureThemeChainTransition.toChapterThemeId
  -> ThemeChainTransitionPresentation.toChapterThemeId
```

### Options considered

**OPTION-A: Existing metadata representation**

Rejected as incomplete. A metadata row or prose disclosure could mention
endpoint IDs, but that would not support typed validation or deterministic
incoming/outgoing attachment.

**OPTION-B: Typed endpoint identity fields**

**SELECTED:** Add optional typed fields to
`ThemeChainTransitionPresentation`, then require both fields for every Future
Transition. Existing Native/Reviewed objects remain source-compatible if the
fields are optional in the shared interface and validator.

A discriminated Future variant is potentially clearer but not necessary for
the minimum implementation. It would add variant and adapter complexity
before any Future source data requires stronger behavior than the existing
presentation shape.

## 5. Incoming/Outgoing Decision

**DECIDED:**

- An outgoing Transition belongs to its source Chapter:
  `chapter.id === transition.fromChapterThemeId`.
- An incoming Transition belongs to its destination Chapter:
  `chapter.id === transition.toChapterThemeId`.
- Incoming and outgoing arrays SHALL project the same underlying
  `ThemeChainTransitionPresentation` identity and content.
- A Transition SHALL not appear as outgoing or incoming on an unrelated
  Chapter.
- A Chapter SHALL not create, repair, or infer a Transition relationship
  from Chapter sequence.
- Future labels and explanation SHALL be the same object content in both
  projections.
- Future strength SHALL be the same nullable presentation value in both
  projections.

Acceptance requirements:

1. The source Chapter exists in `navigationItems`.
2. The destination Chapter exists in `navigationItems`.
3. The source and destination IDs match the authoritative Transition fields.
4. Outgoing projection attaches only by source Chapter ID.
5. Incoming projection attaches only by destination Chapter ID.
6. No cross-Chapter leakage.
7. No duplicate underlying Transition identity in a single Chapter category.
8. The same `id`, endpoint IDs, label, explanation, strength, and provenance
   are used at both endpoints.
9. Ordering is identical at both endpoints after each category is filtered.

Self-Transitions are **NOT_PROVEN** unless supplied and validated by the source.
If supplied, both incoming and outgoing ownership may legitimately refer to
the same Chapter, but the same single underlying identity SHALL remain
unique within each category.

## 6. Ordering Decision

**DECIDED: Existing Presentation output has no authored Transition display
order.**

The source contract has a `transitionId` and Chapter endpoint identities, but
no `displayOrder` field for Transitions.

**SELECTED:** Deterministic order:

1. canonical normalized Transition order by `transitionId`;
2. use the source endpoint IDs only as tie-free validation context;
3. filter the deterministic Transition list into incoming/outgoing
   collections;
4. do not renumber or synthesize author order.

The Future normalizer already sorts normalized Transitions by
`transitionId`, but a Future adapter SHALL independently sort projected
Transitions by `transitionId` and a defined endpoint tie-breaker if needed,
so presentation determinism does not depend on caller array order.

The selected semantics are **DETERMINISTIC_ORDER**, not
**AUTHOR_INTENDED_DISPLAY_ORDER**.

If a future source actually gains authored ordering, that requires a separately
versioned field and contract. It is not authorized here.

## 7. Content and Strength Decision

**DECIDED:**

- `transitionLabel` SHALL map to `ThemeChainTransitionPresentation.label`.
- `explanation` SHALL map to `explanation` as `string | null`.
- `strengthLabel` SHALL map to `strengthLabel` as `string | null`.
- Existing valid strings SHALL be preserved without conversion to another
  label, enum, score, or confidence.
- Missing explanation or strength SHALL remain `null`.
- Whitespace-only strings SHALL not become fabricated text.

For Future input:

- a non-empty label is required;
- explanation and strength are nullable;
- an empty string or whitespace-only optional value SHALL be classified
  consistently with existing Presentation validation rather than silently
  converted into a research judgment.

**NOT_PROVEN: `strengthLabel` is a standardized strength scale.** The Core
type does not prove an enum or confidence semantics.

**DECIDED:** Strength SHALL remain neutral source wording. It SHALL NOT be
mapped to evidence strength, support assessment, research confidence,
correctness, likelihood, or any other confidence judgment.

## 8. Provenance Decision

The existing Future Presentation identity and provenance SHALL remain:

- `sourceKind: "FUTURE_THEME_CHAIN"`;
- `authority: "FUTURE"`;
- Formula identity;
- Dataset identity;
- Revision identity;
- `identityStatus`.

Future Transition provenance SHALL identify the same Formula/Dataset/Revision
as the model. No separate provenance authority is created.

The Future model SHALL preserve:

- Formula ID;
- Dataset ID;
- Revision ID;
- Transition ID;
- Source Chapter ID;
- Destination Chapter ID.

A synthetic fixture SHALL retain
`identityStatus: "SYNTHETIC_TEST_DATA"` and SHALL NOT be presented as
verified or historical.

**NOT_PROVEN / NOT AUTHORIZED:**

- `VERIFIED_SOURCE_DATA`;
- historical authenticity;
- formal Publication;
- approved Formula binding;
- formal acceptance or source authentication.

The existing `UNVERIFIED_SOURCE_DATA` status remains non-authenticating.
The existing `VERIFIED_SOURCE_DATA` status is not to be used until separately
authorized and proven.

## 9. Presentation Contract Options

### OPTION-A: Existing Transition Presentation structures and metadata

Pros:

- no interface change;
- zero immediate validator change;
- existing UI can render labels and text.

Cons:

- source/destination Chapter IDs are not faithful typed identities;
- endpoint validation cannot be enforced by the model;
- metadata/provenance would not be the same contract as a typed relationship;
- identity-based incoming/outgoing consistency remains ambiguous.

**Rejected** because it cannot satisfy this task's identity requirements.

### OPTION-B: Minimally extend the existing Transition Presentation type

Pros:

- reuses the existing shared model and UI;
- adds no new persisted domain model;
- preserves existing Native/Reviewed Transition behavior;
- allows optional endpoint fields for existing sources;
- lets Future projection require endpoint fields.

Cons:

- shared interface and validator must be updated deliberately;
- existing adapters may not initially supply endpoint fields;
- future migration requires exact compatibility tests.

**PROPOSED and SELECTED:** Option B.

### OPTION-C: Separate Future-specific Transition Presentation structure

Pros:

- can model Future endpoint IDs strongly;
- separates Future ordering/provenance semantics.

Cons:

- duplicates or branches the presentation contract;
- splits shared UI consumption;
- increases maintenance and adapter cost;
- risks creating a third persisted or presentation-only Theme Chain model.

**Rejected** as disproportionate and contrary to the unified presentation
direction.

## 10. Selected Direction

**DECIDED:**

Select **OPTION-B: minimal typed extension of the existing
`ThemeChainTransitionPresentation` contract**.

The proposed fields SHALL be typed
`fromChapterThemeId?: string` and `toChapterThemeId?: string`.
They are optional for backward-compatible existing source objects and
required for Future Transition projections.

Future implementation must preserve `id`, display labels, nullable content,
strength wording, provenance, and Chapter attachment. It must not create a
Future-only renderer or a second persisted model.

Compatibility impact:

- existing Native/Reviewed output remains valid if the fields are optional;
- existing exact-key validation must permit the fields only when they are
  present;
- Future output supplies both fields;
- shared UI output remains unchanged unless a separately authorized unit
  chooses to add endpoint-aware rendering.

## 11. Validator Requirements

The following requirements are **PROPOSED** implementation gates, not currently
implemented:

### Future input validation

The Future Core validator SHALL additionally:

- require `transitionLabel` to be non-empty text;
- require `explanation` to be `string | null`;
- require `strengthLabel` to be `string | null`;
- reject duplicate `transitionId`;
- require both endpoints to identify existing Chapters;
- reject unknown/unsupported Transition content types rather than coercing.

The existing identity and endpoint checks SHALL remain.

### Presentation validation

The Presentation validator SHALL:

- preserve exact-key checks for existing fields;
- optionally permit typed endpoint fields for existing sources;
- require typed endpoint fields for every Future Transition;
- reject empty/unsupported endpoint IDs;
- verify endpoint IDs exist in the model's `navigationItems`;
- verify incoming projection source/destination ownership;
- verify outgoing projection source/destination ownership;
- reject cross-Chapter leakage;
- reject duplicate underlying Transition identity within incoming/outgoing
  collections;
- reject duplicate/conflicting projections of the same `id`;
- reject conflicting `id`, endpoint, label, explanation, strength, or
  provenance across incoming/outgoing projection copies;
- validate deterministic list ordering;
- preserve existing Native/Reviewed exact compatibility rules;
- preserve unknown source-kind rejection.

Global identity uniqueness should be checked across the complete model:
one underlying Transition ID SHALL not gain conflicting content at any
Chapter endpoint.

The existing validator SHALL not be weakened.

## 12. Shared UI Boundary

**DECIDED:** The existing shared UI can consume this contract without
modifying its component when the Future adapter supplies the existing fields
`id`, `fromLabel`, `toLabel`, `label`, `explanation`, `strengthLabel`, and
`provenance`.

The endpoint identity fields are presentation-validation data and do not
require a new clickable link.

No Transition label SHALL be treated as a Chapter navigation target unless a
separate navigation contract supplies that behavior. This decision does not
authorize endpoint navigation.

If future implementation changes render structure or accessibility behavior,
that requires a separate UI authorization and exact files/tests.

## 13. Backward Compatibility

Acceptance gates:

1. Existing Native Transition output remains unchanged.
2. Existing Reviewed Transition output remains unchanged.
3. Existing Transition labels remain unchanged.
4. Existing strength presentation remains unchanged.
5. Existing Chapter navigation remains unchanged.
6. Existing shared UI behavior remains unchanged.
7. Existing accessibility behavior remains unchanged.
8. Unknown source kinds remain rejected.
9. No historical assets are modified.
10. No production Formula Workspace integration is added.
11. Existing validators continue to reject unknown or malformed fields.

Typed endpoint fields SHOULD be:

- optional for existing Native/Reviewed adapter output;
- required for Future source transitions;
- represented by a discriminated variant only if a later implementation needs
  source-specific requiredness; not required for this minimum contract.

## 14. Rejected Alternatives

- **A. Inferring Chapter IDs from labels:** Rejected. Labels are display text,
  not identity.
- **B. Inventing Transition `displayOrder`:** Rejected. No source field proves
  authored order.
- **C. Treating deterministic order as author-intended order:** Rejected.
  They are distinct concepts.
- **D. Converting strength into confidence:** Rejected. No source contract
  defines that equivalence.
- **E. Dropping Transition identity:** Rejected. It destroys stable
  incoming/outgoing identity.
- **F. Replacing the Presentation Model:** Rejected. The existing unified
  model remains authoritative for presentation.
- **G. Creating a new persisted/domain model:** Rejected. The presentation
  contract is derived and read-only.
- **H. Modifying historical SQLite:** Rejected. It is outside scope.
- **I. Implementing Transition and Note together:** Rejected. Notes belong
  only to `UNIT-U4-C2`.

## 15. Remaining Risks

1. The Future Core validator does not yet validate Transition label,
   explanation, or strength types.
2. The existing Reviewed mapping may not expose endpoint IDs in its
   Presentation Transition object.
3. The Future source's `transitionSpecific` remains opaque and unsupported.
4. The source contract does not prove whether `transitionId` or normalized
   order represents author intent.
5. `strengthLabel` semantic precision is not proven.
6. Existing adapters may have source-specific ordering behavior that differs
   from Future normalized `transitionId` order.
7. UI rendering currently combines incoming then outgoing and does not expose
   endpoint IDs visually.

These risks require explicit implementation decisions or tests but do not
authorize implementation by this document.

## 16. Minimal Implementation Slice

A future authorized implementation would be limited to:

1. Add optional `fromChapterThemeId` and `toChapterThemeId` fields to
   `ThemeChainTransitionPresentation`.
2. Add endpoint-aware validation to
   `validateThemeChainPresentation.ts`.
3. Add Future Transition projection in
   `presentFutureThemeChain.ts`.
4. Add Future Transition content and endpoint validation to
   `validateFutureThemeChainInputV1.ts` only if the separate implementation
   unit authorizes it.
5. Add focused adapter/validator/shared-UI regression tests.

The shared component may remain unchanged because it already renders the
existing fields.

No persistence, importer, Formula Workspace, Reader, history, research, asset,
or Note change is in this slice.

## 17. Explicit Non-Authorization

This decision does **NOT** authorize:

- Transition implementation;
- Note implementation;
- Chapter or Dataset Note presentation;
- Future Product Reader implementation;
- production UI cutout or cutover;
- production Formula Workspace integration;
- Future data import or publication;
- historical SQLite modification;
- model persistence;
- strength-to-confidence conversion;
- verification or formal publication claims;
- Future Chapter navigation behavior;
- a new persisted Theme Chain domain model.

## 18. Final Decision

**DECIDED:**

- Preserve `transitionId` through existing Presentation `id`.
- Add optional typed `fromChapterThemeId` and `toChapterThemeId` fields,
  requiring both for Future Transitions.
- Project outgoing by source Chapter ID and incoming by destination Chapter
  ID.
- Require both endpoint Chapters to exist and reject leakage or conflicting
  duplicate projections.
- Use normalized `transitionId` ordering as deterministic order only.
- Preserve label, nullable explanation, nullable strength text, and
  FUTURE/source provenance.
- Keep strength neutral; do not infer confidence or research judgment.
- Keep the existing shared UI component contract-compatible without new
  Transition navigation.

**SELECTED:** OPTION-B: minimally extend the existing
`ThemeChainTransitionPresentation` type.
