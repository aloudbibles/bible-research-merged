# BRM Future Theme Chain Presentation Identity Decision V1

## Status

**DECIDED — CONTRACT DIRECTION ONLY**

This is a documentation-only decision. It does not implement a Future
presentation adapter, change the existing presentation model, authorize
projection of Future Chapters or Steps, or authorize production UI integration.
The next implementation slice described below remains **PROPOSED** and requires
its own implementation entry.

## 1. Purpose and Scope

Decide the minimum truthful identity contract for representing a Future Theme
Chain through the existing `ThemeChainPresentationModel` boundary. The decision
preserves Native and Reviewed authority, makes Future authority distinct, and
does not create another persistent or domain model.

The existing Future input contract is a Core-only validated input model. Its
presence does not imply a Reader, publication, source verification, or
presentation adapter. No source data or historical asset is changed here.

## 2. Existing Contract Evidence

**DECIDED — verified repository facts**

- `ThemeChainPresentationModel.ts` defines a strict two-value
  `ThemeChainSourceKind`, `NATIVE_FORMULA | REVIEWED_THEME_CHAIN`; provenance
  authority is `NATIVE | REVIEWED`. The identity has `sourceId`, nullable
  `revisionId`, and nullable `datasetId`. Entry context has Native Formula,
  Native Chapter Pair, and Reviewed Theme Chain variants.
- `validateThemeChainPresentation.ts` rejects unknown source kinds and entry
  contexts with structured errors. It requires Reviewed source identity and
  provenance to agree, and validates Native Formula and Chapter Pair
  provenance against their entry contexts. Dataset presence currently
  participates in choosing Native versus Reviewed summary authority.
- `presentNativeThemeChain.ts` consumes Native Formula or Chapter Pair
  read-model shapes, validates Native and Reviewed bindings, and preserves
  existing entry-route behavior. Its source-kind checks reject values outside
  the two currently supported kinds. `presentReviewedThemeChain.ts` accepts a
  Reviewed read model and constructs Reviewed output; it does not accept a
  caller-supplied source kind.
- `FutureThemeChainInputV1.ts` carries explicit `formula.id`,
  `dataset.datasetId`, `revision.revisionId`, and `revision.revisionNumber`.
  The input envelope itself has no presentation source kind, provenance
  authority, publication proof, or source-verification receipt.
- The Future input contract requires explicit identities, validates Formula
  identity against its expression and validates relationships; deterministic
  normalization is not source-authentication evidence.
- `SharedThemeChainResearchView` reads the ready model's summary label,
  revision label, metadata, and generic presentation content. It does not branch
  on `sourceKind` or `entryContext`. The shared metadata and provenance
  components render those values using semantic HTML and a native disclosure.
  Presentation state remains `ready | loading | empty | unavailable | error`.
- Existing Native `ThemeChainProject` and `PublishedThemeChainRevision` source
  kind fields remain restricted to Native and Reviewed in
  `FormulaThemeChainTypes.ts`. Future input is a separate Core contract and
  must not be added to those Native/Reviewed source-kind fields.

## 3. Source Kind Decision

**DECIDED**

The presentation source-kind union SHALL add the exact value
`FUTURE_THEME_CHAIN`. The existing values and meanings remain unchanged:

- `NATIVE_FORMULA`
- `REVIEWED_THEME_CHAIN`
- `FUTURE_THEME_CHAIN`

This is an additive presentation-contract value, not a change to the Future
input envelope, Native Formula/Revision enums, persistence, or source data.
Existing Native and Reviewed presentation values and derived identities remain
byte-for-byte/structurally unchanged.

The `ThemeChainPresentationModel` version remains 1 for this additive enum
extension. Presentations are derived, read-only models, not persisted research
records. A consumer that has not been updated to recognize the new value MUST
fail explicitly as unsupported; it MUST NOT guess another source kind.
Unknown strings remain rejected. No unrestricted string type is permitted.

## 4. Provenance Authority Decision

**DECIDED**

Presentation provenance SHALL add a distinct `FUTURE` authority. `FUTURE`
means the field was supplied by the Future Theme Chain source contract. It does
not mean the source is published, authenticated, historically verified, or
accepted. It MUST NOT be collapsed into `NATIVE` or `REVIEWED`.

For a Future presentation, each source-derived field's provenance SHALL use
`authority: "FUTURE"` and the same Formula, Dataset, and Revision identities
bound by the presentation root. A Future adapter MUST NOT emit Native or
Reviewed provenance as a substitute for missing Future authority. Native and
Reviewed provenance validation and their existing mapping behavior remain
unchanged.

Source verification status is a separate classification, not a provenance
authority:

- `SYNTHETIC_TEST_DATA` identifies test-only synthetic content. It makes no
  historical source or publication claim and MUST NOT be accepted by a
  production source-selection path.
- `UNVERIFIED_SOURCE_DATA` is the truthful status for structurally validated
  Future input when source-authenticating evidence has not been established.
- `VERIFIED_SOURCE_DATA` is **NOT_PROVEN** by the available Future input
  contract. It MUST NOT be assigned from structural validation, a hash-shaped
  string, filename, title, status label, or caller assertion alone. Supporting
  it requires a separately authorized, explicit verification-evidence
  contract and a trusted producer for that classification.

The Future entry context SHALL carry one of these status labels so synthetic
and unverified identities cannot be mistaken for verified provenance. Until a
verification contract is adopted, production Future identity is unverified;
synthetic status is test-only; verified status is reserved and rejected by the
Future presentation validator unless that separately authorized evidence
contract is introduced.

## 5. Entry Context Decision

**DECIDED — proposed contract shape, not implemented**

Add a Future-specific entry-context variant, using the existing union's
`kind` discriminant:

```ts
type FutureThemeChainIdentityStatus =
  | "SYNTHETIC_TEST_DATA"
  | "UNVERIFIED_SOURCE_DATA"
  | "VERIFIED_SOURCE_DATA";

interface FutureThemeChainEntryContextV1 {
  readonly kind: "FUTURE_THEME_CHAIN";
  readonly formulaId: string;
  readonly datasetId: string;
  readonly revisionId: string;
  readonly identityStatus: FutureThemeChainIdentityStatus;
}
```

The top-level `sourceKind` MUST equal this context's `kind`. A second
`sourceKind` property inside the context is unnecessary and risks disagreement.
The `identityStatus` field is an explicit classification, not proof of
verification. Under the current evidence boundary, the validator accepts
`SYNTHETIC_TEST_DATA` for test fixtures and `UNVERIFIED_SOURCE_DATA` for
unverified input; it rejects `VERIFIED_SOURCE_DATA` until verification
requirements are separately adopted.

Formula expression is required by the Future input's own validation and
Formula-ID consistency rules, but it is not an identity substitute. Dataset
code/title and Formula expression/title are display attributes, not identity.
Revision number may be displayed and validated according to the Future input
contract, but it does not replace `revisionId` and is not part of the stable
identity tuple. Synthetic fixture IDs are permitted only with
`SYNTHETIC_TEST_DATA`.

## 6. Identity Binding Rules

**DECIDED — proposed validator invariants**

The Future presentation root SHALL bind identity as follows:

| Presentation identity field | Future input identity |
|---|---|
| `identity.sourceId` | `formula.id` |
| `identity.datasetId` | `dataset.datasetId` |
| `identity.revisionId` | `revision.revisionId` |
| `entryContext.formulaId` | `formula.id` |
| `entryContext.datasetId` | `dataset.datasetId` |
| `entryContext.revisionId` | `revision.revisionId` |

All six values MUST be explicit, non-empty, and exactly equal by their
corresponding identity. No value may be inferred from display text, filenames,
Revision numbers, Formula expressions, or source shape. The Future adapter
MUST establish Formula-ID/expression consistency using the Future input
contract before producing presentation output.

The Future `presentationKey` SHALL be deterministic and source-kind
namespaced, derived from the exact Formula ID, Dataset ID, and Revision ID.
It is a presentation identity only; it MUST NOT imply publication, source
authentication, lineage, or persistence identity. Different tuples MUST NOT
collide by concatenation ambiguity. Existing Native and Reviewed key
derivations are unchanged.

Future source provenance SHALL match all three bound IDs:
`sourceId === formulaId`, `datasetId === entryContext.datasetId`, and
`revisionId === entryContext.revisionId`. The root `identity` and
`entryContext` MUST agree. The Future adapter MUST NOT fill absent IDs with
synthetic or historical values.

## 7. Validator Requirements

**DECIDED — minimum requirements for a later implementation**

The existing validator SHALL retain all current structural, inert-data,
identity, coordinate, and provenance checks. The additive Future branch must:

1. Accept only the exact new source-kind value; continue rejecting unknown
   strings with the existing explicit unsupported-source error family.
2. Require the Future context variant and reject Native or Reviewed contexts
   paired with Future source kind.
3. Require explicit, non-empty Formula, Dataset, and Revision identities and
   enforce the root/context equalities in §6.
4. Require `FUTURE` authority on Future source-derived provenance and require
   all provenance identity fields to match the bound Future tuple.
5. Reject Native or Reviewed authority in a Future presentation; reject Future
   authority in Native or Reviewed presentations. Preserve the existing
   Native-bound-Reviewed behavior, where that binding is explicitly
   authoritative and field provenance remains Reviewed.
6. Accept `SYNTHETIC_TEST_DATA` only as test identity classification and
   `UNVERIFIED_SOURCE_DATA` as unverified classification. Reject
   `VERIFIED_SOURCE_DATA` until a verification-evidence contract and trusted
   producer are separately authorized.
7. Preserve exact-key validation and immutable detached output. It MUST NOT
   weaken or bypass validation to admit Future data.

Unknown source strings, unsupported contexts, mismatched identities, and
unsupported verification claims MUST fail explicitly. A known Future source
passed to an existing Native or Reviewed adapter MUST NOT be silently
converted.

## 8. Adapter Authority Boundary

**DECIDED**

- The existing Native Formula and Chapter Pair entry adapter retains its
  current input contract, Native/Reviewed binding checks, and output behavior.
  Its native Formula output remains `NATIVE_FORMULA`; its existing
  Reviewed-bound and Chapter Pair behavior is not reclassified by this
  decision. It MUST reject a runtime Future identity as unsupported. Existing
  valid bound Reviewed fields remain Reviewed-provenance fields.
- The existing Reviewed adapter remains the adapter for Reviewed read models
  and emits `REVIEWED_THEME_CHAIN`. It MUST NOT be used as a Future adapter.
- A separately implemented Future adapter would accept only validated
  `FutureThemeChainInputV1` plus explicitly established identity status and
  produce only `FUTURE_THEME_CHAIN` / `FUTURE` presentation authority.
- No adapter may relabel input to pass another adapter's validation. Shared
  pure low-level helpers may be considered later only where they preserve
  source identity and provenance; this decision authorizes no extraction or
  mapping reuse.

The Future adapter does not exist and is **NOT IMPLEMENTED**.

## 9. Shared UI Boundary

**DECIDED**

The current shared view displays `summary.sourceLabel`,
`summary.revisionLabel`, summary metadata, and the generic provenance
disclosure. The disclosure displays authority, Source ID, Revision ID, and
Dataset ID; the view does not inspect `sourceKind` or `entryContext`.

Therefore the Future identity tuple can be presented without changing the
shared component: the Future adapter can provide an accurate Future source
label, an appropriate Revision label, and the identity/status in summary
metadata and generic provenance. The visible label and metadata MUST distinguish
Future from Native and Reviewed. The Future source ID is the Formula ID under
the binding in §6.

No Chapter/Step projection, Future-specific interaction, feature route, source
selector, new component, or UI state is authorized. Any requirement to render
Future identity outside the existing summary/metadata/provenance affordances
is a separate UI implementation dependency and requires separate
authorization.

## 10. Backward Compatibility

**DECIDED — acceptance gates for the later implementation**

- Native and Reviewed source-kind strings, identities, entry contexts, labels,
  metadata, ordering, and output remain unchanged.
- Existing Native-bound-Reviewed provenance behavior remains unchanged.
- Existing Native and Reviewed adapter regression fixtures remain equal to
  their prior output.
- Existing navigation callbacks and accessible roles/names remain unchanged.
- Existing consumers continue rejecting unrecognized source kinds explicitly.
- New consumers accept the Future value only through its Future context and
  Future provenance contract.
- Future source is never a fallback for Native/Reviewed read failure, nor is
  invalid Future input routed to another adapter.
- No Formula workspace cutover, historical asset edit, database write, schema
  migration, or persistence of presentation output occurs.

Adding the value is not forward-compatible with an old strict validator:
old consumers may reject a Future presentation as unsupported. This is the
intended fail-closed behavior; it is not permission to coerce it. Existing
Native and Reviewed outputs do not change.

## 11. Rejected Alternatives

**DECIDED**

| Alternative | Decision and reason |
|---|---|
| A. Relabel Future as Native Formula | Reject. It falsifies authority and could pass Native identity/provenance checks with the wrong source. |
| B. Relabel Future as Reviewed Theme Chain | Reject. Future input is not a Reviewed prepared dataset and does not carry Reviewed authority or provenance. |
| C. Make `sourceKind` an unrestricted string | Reject. Unknown values would bypass explicit routing and fail-closed validation. |
| D. Bypass Presentation validation | Reject. It removes identity, provenance, structural, and inert-data guarantees. |
| E. Create a separate Future UI | Reject for this boundary. It duplicates the shared presentation architecture; no evidence requires a separate template. Any future UI requirement needs a distinct decision. |
| F. Replace the existing Presentation Model | Reject. The existing model can carry the identity tuple and generic content; it needs a bounded additive extension, not replacement. |
| G. Introduce a third persisted domain model | Reject. The Future input is already the source-specific Core model; presentation remains derived and non-persistent. |

## 12. Remaining Risks

**NOT_PROVEN**

- The existing Future input contract establishes structurally valid identities,
  not historical source authenticity or formal publication.
- No accepted verification evidence or policy currently justifies
  `VERIFIED_SOURCE_DATA`; that status remains unavailable until separately
  authorized.
- No Future adapter, real Future presentation output, source registration, or
  production selection route exists.
- Shared UI identity display is supported by existing generic affordances, but
  Future-specific visual and accessibility acceptance has not been run.
- Compatibility with external consumers that validate Presentation version 1
  is not established; such consumers must reject the new source kind until
  updated.

## 13. Minimal Implementation Slice

**PROPOSED — UNIT-U3.3 Future Presentation Identity Contract Implementation**

Bounded implementation scope:

- Add `FUTURE_THEME_CHAIN` to the presentation source-kind union.
- Add `FUTURE` to presentation provenance authority.
- Add the Future entry-context variant and identity-status classification.
- Coordinate the Presentation validator with Future identity binding and
  fail-closed status handling.
- Add focused Future identity tests and Native/Reviewed regression tests.
- Prove old Native and Reviewed adapter outputs remain unchanged.

This slice does not include Chapter or Step projection, a Future Reader,
production Formula Workspace integration, SQLite migration, historical data
mapping, formal publication, a Future source verifier, or shared UI cutover.
Implementation requires a separate explicit authorization. The current
Future model and input contract remain unchanged unless a distinct decision
authorizes otherwise.

## 14. Explicit Non-Authorization

**DECIDED**

This decision authorizes documentation only. It does not authorize:

- implementation of the proposed source-kind, authority, context, or validator
  changes;
- implementation of a Future presentation adapter or Reader;
- Chapter/Step/member/anchor projection;
- a Future production route, selector, or Formula Workspace integration;
- publication, source authentication, a claim of `VERIFIED_SOURCE_DATA`, or
  formal Publication identity;
- changes to Native, Reviewed, or Future Core models, persistence, SQLite,
  historical assets, importers, schemas, History, or Research;
- changes to shared UI or cutover.

## 15. Final Decision

**DECIDED**

Future presentation requires a distinct `FUTURE_THEME_CHAIN` source kind,
distinct `FUTURE` field authority, and an explicit Future entry context binding
Formula, Dataset, and Revision IDs. A separate identity-status classification
prevents synthetic and unverified input from being presented as verified
historical provenance. Existing generic shared UI affordances can display the
identity without a component change. Unknown kinds and mismatched or
unsupported identities remain explicit failures.

This is a contract decision, not an implementation or acceptance result.
UNIT-U3.3 remains **PROPOSED**. The Future adapter, Chapter/Step probe, formal
publication, and UI cutover remain **NOT AUTHORIZED**.
