# BRM Unified Theme Chain Import and Presentation Specification V1

**Status:** Approved for phased implementation; Phase 0 frozen  
**Version:** 1.0  
**Repository:** `bible-research-merged`  
**Proposed path:** `docs/architecture/BRM-UNIFIED-THEME-CHAIN-IMPORT-PRESENTATION-SPEC-V1.md`  
**Normative language:** MUST, MUST NOT, SHOULD, SHOULD NOT, MAY  

---

## Document control

| Field | Value |
|---|---|
| Decision owner | Product and architecture review |
| Implementation status | Phase 0 frozen; bounded read-only Phase 1 implemented and independently accepted; no Phase 2/3 or UI cutover authorization |
| Supersedes | Product behavior that chooses materially different presentation templates solely from Theme Chain source kind |
| Does not supersede | Reviewed Theme Chain Excel–JSON parsing, normalization, publication, SQLite, manifest, and source-fidelity contracts |
| Primary outcome | Native and Reviewed Theme Chains use one presentation model and one shared research template without merging their authoritative domain identities |

### Implementation history reconciliation (non-normative)

The original Phase 1 authorization below was limited to the read-only
Presentation Model, validator, structured mapping errors, and adapter
foundations. Commit `9e4efbc9548651cc1554e15334f4f997e8d0915e` also completed
substantial Native and Reviewed mapping. The independent implementation audit
returned REJECTED; this scope-history discrepancy does not itself establish
semantic correctness. The historical [remediation decision](./BRM-UNIFIED-THEME-CHAIN-PHASE1-AUDIT-REMEDIATION-DECISION-001.md)
records the original REJECTED verdict and the required re-audit.

| Checkpoint | Commit |
|---|---|
| Phase 0 documentation freeze | `abe1d7ca65fdb3a9373c905435e083fea3dc2e3d` |
| Phase 1 implementation | `9e4efbc9548651cc1554e15334f4f997e8d0915e` |
| Bounded Phase 1 provenance remediation | `106da4bea6a6ec79195d4187aa6878a2d59e9ad8` |
| Nested provenance test fix | `33c53433ad0f1f7ed2f3fc711017234b820ec59e` |
| Final Error type assertion fix | `c07b6584abd937358989ff44a5bf60b792ca3988` |

Final controlled independent re-audit result: **UTC-P1-REAUD-001: CLOSED**.
Phase 1 is **IMPLEMENTED / INDEPENDENTLY ACCEPTED** at the final checkpoint
above. This status reconciliation does not repeat the re-audit, change
technical semantics, or authorize Phase 2, Phase 3, shared-component
implementation, or UI cutover.

### Normative language

- **MUST / MUST NOT** define mandatory acceptance boundaries.
- **SHOULD / SHOULD NOT** define expected behavior that requires a recorded exception if not followed.
- **MAY** defines an allowed implementation choice.
- Examples are informative unless explicitly marked normative.

---

# 1. Summary

## 1.1 Background

BRM currently supports more than one Theme Chain authority path:

1. Native Formula and Chapter Pair data, whose authority is `ThemeFormula`, `ThemeChainProject`, `PublishedThemeChainRevision`, `ThemeChainNode`, `ThemeChainBranch`, `ThemeChainParallelComparison`, Chapter Pair evaluation (`FormulaChapterPairEvaluation` / `FormulaChapterPairDetail`), and related native read models.
2. Reviewed Theme Chain data, whose authority is the prepared Reviewed dataset, Revision, Member, Chapter Theme, Step, Anchor, Scripture ranges, evidence judgments, notes, transitions, provenance, and publication artifacts.
3. Reviewed source files may arrive through Excel or JSON, but those file types are representations of the same Reviewed research model rather than separate product models.

The product already shares significant workspace infrastructure across Native and Reviewed Theme Chains, including a resizable three-column research layout, navigation, Step list, detail column, and right-side view tabs. Source-specific adapters and detail content still cause differences in visible fields and, historically, shifts between newer and legacy workspaces.

> **Audit correction (read-only verification pass):** `Member` and `Anchor` are Reviewed Theme Chain vocabulary (`ReviewedThemeMember`, `ReviewedThemeAnchor` in [ReviewedThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/reviewedThemeChain/ReviewedThemeChainTypes.ts)), not Native vocabulary. The original draft listed them under Native authority in error; they are now listed under Reviewed authority above. Native's selectable research unit is `ThemeChainNode`; see [FormulaThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/formulaThemeChain/FormulaThemeChainTypes.ts). See Appendix F, Finding F-1.
>
> **Audit note:** the current implementation already attaches an optional `reviewedThemeChain` projection (research status, research confidence, evidence strength, support assessment, boundary counterevidence, notes) onto `ThemeChainNode` for Formulas bound to a Reviewed dataset through [formulaReviewedThemeChainRegistry.ts](/C:/Projects/bible-research-merged/src/application/formulaThemeChain/formulaReviewedThemeChainRegistry.ts), and `FormulaChapterPairDetail.chapterDetail` is literally a `ReviewedChapterThemeDetail` (see [FormulaChapterPairCapability.ts](/C:/Projects/bible-research-merged/src/application/formulaThemeChain/FormulaChapterPairCapability.ts)). This existing bridging behavior is not described anywhere below and conflicts with §14.4 as originally drafted. See Appendix F, Finding F-2.

## 1.2 Problem statement

The product needs one stable answer to the following questions:

- Which import path owns each source format?
- Which model is authoritative after import?
- How are Native and Reviewed records mapped into a shared presentation?
- Which UI components are mandatory for all Theme Chains?
- What happens when one source lacks a field available in another source?
- How are loading, empty, unavailable, and error states shown without changing templates?
- Which identities, provenance, and research judgments must remain source-specific?
- Under what conditions may old presentation branches be removed?

Without a frozen specification, presentation consolidation risks either flattening meaningful research semantics or creating inferred Reviewed judgments from Native mechanical data.

## 1.3 Decision

BRM SHALL use the following architecture:

```text
Input representation
  -> source-specific parser and validator
  -> authoritative source-specific domain model
  -> source-specific presentation adapter
  -> ThemeChainPresentationModel
  -> one shared Theme Chain research template
```

The unified layer is the **presentation layer**, not a replacement authority model.

## 1.4 Expected result

After implementation:

- Reviewed Excel and Reviewed JSON that describe equivalent research produce equivalent Prepared Reviewed content and equivalent presentation output.
- Native and Reviewed Theme Chains use the same three-column layout, navigation pattern, Step card contract, detail-section contract, Scripture card contract, tabs, responsive rules, loading states, error states, and accessibility behavior.
- Source-specific fields remain visible only when authoritative source data provides them.
- Missing Reviewed judgments in Native data are hidden rather than inferred.
- Presentation state does not become a second persistent research model.

## 1.5 Non-goals

This specification does not:

- merge Native and Reviewed persistent identities;
- convert Native records into Reviewed research claims;
- replace the Reviewed Excel–JSON import contract;
- change Scripture canonical coordinates;
- grant the browser direct SQLite mutation authority;
- change History or Research-write semantics;
- define a remote download catalog;
- authorize publication of incomplete or invalid datasets.

---

# 2. Scope

## 2.1 In scope

- Reviewed Excel input.
- Reviewed JSON Research Batch input.
- compatible legacy Reviewed JSON input.
- Native Formula read models.
- Native Chapter Pair read models.
- source-kind routing.
- presentation adapters.
- shared Theme Chain research UI.
- migration from existing source-specific presentation branches.
- acceptance, regression, accessibility, and determinism tests.

## 2.2 Out of scope

- changing existing source research content;
- inventing missing research assessments;
- redefining canonical Bible structure;
- replacing repository persistence ports;
- changing import locking and atomic publication absent separate authorization;
- editing historical datasets merely to make them visually symmetrical.

---

# 3. Relationship to existing contracts

## 3.1 Reviewed Excel–JSON import contract

The existing Reviewed Theme Chain Excel–JSON contract remains authoritative for:

- supported Reviewed input representations;
- parsing and normalization into `PreparedReviewedThemeChain`;
- equivalent Excel and JSON semantics;
- validation of Dataset, Revision, Chapter Theme, Step, notes, enums, ranges, and provenance;
- canonical content hashing;
- SQLite writing;
- manifest generation;
- runtime registration;
- publication and acceptance.

This specification MUST reference that contract rather than duplicate or weaken it.

## 3.2 Native Formula and Chapter Pair contracts

Existing Native Formula, Project, Revision, Member, Anchor, Chapter Pair, evaluation, and reader contracts remain authoritative. This specification defines only how those records are adapted for presentation.

## 3.3 Superseded product behavior

Once this specification is accepted and implemented, source kind MUST NOT select an entirely separate product template. It MAY select a source-specific presentation adapter and source-specific optional sections inside the shared template.

## 3.4 Preserved implementation boundaries

- Readers remain source-specific.
- Persistent schemas remain source-specific unless separately authorized.
- Presentation is derived and read-only.
- No UI component may become an authority for research content.

---

# 4. Terminology

## 4.1 Theme Chain

A navigable research structure containing one or more chapters or chapter pairs, Steps or members, Scripture references, metadata, and optional research judgments.

## 4.2 Native Theme Chain

A Theme Chain presentation derived from Native Formula, Project, Revision, Member, Anchor, Chapter Pair, or related native read models.

## 4.3 Reviewed Theme Chain

A Theme Chain presentation derived from an accepted Reviewed dataset and Revision prepared through the Reviewed import contract.

## 4.4 Input representation

The physical form supplied to an importer, such as Excel or JSON. Input representation is not the runtime product identity.

## 4.5 Authoritative domain model

The source-specific model that owns identities and semantics after validation and publication.

## 4.6 Presentation model

A deterministic, immutable, non-persistent projection used solely to render the shared Theme Chain research UI.

## 4.7 Presentation adapter

A pure or observationally pure transformation from an authoritative read model into `ThemeChainPresentationModel`.

## 4.8 Source kind

The registered authority category from which the runtime presentation is derived.

## 4.9 Missing field

A field for which the source model provides no authoritative value. A missing field MUST NOT be replaced with a fabricated default research judgment.

## 4.10 Empty value

An authoritative field whose valid value is intentionally empty. Empty and missing are distinct states.

---

# 5. Architectural principles

## 5.1 Preserve authority

Native and Reviewed models MUST retain separate identities and source semantics.

## 5.2 Unify presentation, not research truth

The shared template SHALL consume a common presentation model. It MUST NOT erase the distinction between Native and Reviewed authority.

## 5.3 No inferred research judgments

Presentation adapters MUST NOT infer evidence strength, support status, research confidence, conclusions, counterevidence, or limitations unless an authoritative source field explicitly supplies the value.

## 5.4 Determinism

Equivalent authoritative input MUST produce byte-equivalent canonical adapter fixtures where serialization is used, and structurally equivalent in-memory presentation output otherwise.

## 5.5 Derived-state containment

Presentation state MUST remain in memory or be recomputed from authoritative data. It MUST NOT be written into research SQLite tables as a second authority.

## 5.6 Stable template

Loading, empty, error, unavailable, and successful states MUST use the same shared workspace skeleton. The product MUST NOT fall back to a legacy template because one read is pending or failed.

---

# 6. Source classification

## 6.1 Source kinds

```ts
type ThemeChainSourceKind =
  | "NATIVE_FORMULA"
  | "REVIEWED_THEME_CHAIN";
```

These values preserve the existing Revision-level source semantics. Chapter Pair
is a presentation entry context, not a third source kind; it is represented
separately by `entryContext` in §12.1.

## 6.2 Runtime routing

Runtime routing MUST use registered source identity, not file extension, filename, display title, or UI label.

## 6.3 Reviewed source recognition

A successfully published Reviewed dataset MUST be registered with a Reviewed source identity and a stable dataset/Revision reference.

## 6.4 Native source recognition

Native Formula and Chapter Pair presentations MUST be routed from their authoritative native identities and readers.

## 6.5 Unknown source

An unknown source kind MUST produce an explicit unavailable or unsupported state. It MUST NOT be guessed from record shape.

---

# 7. Input formats

## 7.1 Reviewed Excel

Reviewed Excel MUST be parsed according to the existing Reviewed import contract. Workbook structure, required sheets, columns, enum values, ordering, notes, ranges, and provenance remain governed by that contract.

## 7.2 Reviewed JSON Research Batch

Reviewed JSON MUST use the accepted research-batch envelope and MUST normalize into the same Prepared Reviewed model as equivalent Excel research.

## 7.3 Legacy Reviewed JSON

Legacy Chapter Export arrays and explicitly supported legacy fields MAY be accepted only through documented compatibility normalization. Compatibility parsing MUST NOT create a second runtime model.

## 7.4 Native data

Native Formula and Chapter Pair data are not required to pass through the Reviewed file importer. They MUST be exposed through authoritative native readers and adapted at the presentation boundary.

## 7.5 Unsupported input

A syntactically valid but semantically unmappable input MUST fail normalization or validation. It MUST NOT be silently imported as another source kind.

---

# 8. Reviewed import pipeline

## 8.1 Pipeline

```text
Excel workbook ---------> Excel parser ---\
                                           -> normalizer
JSON Research Batch ----> JSON parser ----/      |
                                                  v
                                 PreparedReviewedThemeChain
                                                  |
                    validation -> canonicalization -> content hash
                                                  |
                           SQLite write -> manifest -> registration
```

## 8.2 Shared writing authority

Excel and JSON MUST NOT maintain separate SQLite-writing algorithms.

## 8.3 Revision identity

Authorial or delivery-bound Revision identity MUST be validated and preserved. Importer-generated technical provenance MUST NOT silently replace research Revision identity.

## 8.4 Publication

Publication MUST occur only after disposable validation succeeds. Incomplete batches MUST NOT be published.

## 8.5 Equivalent input

Equivalent Excel and JSON research SHOULD produce the same Prepared semantic content and canonical content hash, excluding representation-specific technical provenance explicitly defined by the import contract.

---

# 9. Native data pipeline

## 9.1 Pipeline

```text
Native Formula / Project / Revision
                |
Native Chapter Pair / Evaluation / Detail
                |
         authoritative native readers
                |
      Native presentation adapter
```

## 9.2 No Reviewed conversion requirement

Native records MUST NOT be serialized as fake Reviewed research batches merely to reach the shared UI.

## 9.3 Stable research workspace

After a Native Chapter Pair is selected, the shared three-column research workspace MUST remain the only content workspace for that selection. Pending, empty, unavailable, or failed detail reads MUST be rendered inside that workspace.

---

# 10. Validation

## 10.1 Common rules

All sources exposed to presentation MUST have:

- stable source identity;
- stable item identity;
- deterministic order;
- valid canonical Scripture coordinates when Scripture is referenced;
- explicit Revision identity or an explicit source-defined absence state;
- no duplicate ID with conflicting content.

## 10.2 Reviewed-only rules

Reviewed validation MUST include the fields and enums defined by the Reviewed import contract, including Dataset, Revision, Chapter Theme, Step, Scripture ranges, evidence fields, notes, and provenance.

## 10.3 Native-only rules

Native validation MUST include Formula identity, Chapter Pair identity, canonical left/right coordinates, Revision linkage where applicable, Member ordering, and Anchor validity.

## 10.4 No coercive repair

Conflicting identities, conflicting order, invalid ranges, or unmappable production enums MUST fail explicitly. The importer or adapter MUST NOT repair semantic conflicts by guessing.

---

# 11. Authoritative models

## 11.1 Reviewed authority

The Prepared Reviewed model owns Reviewed Dataset, Revision, Chapter Theme, Step, Scripture ranges, evidence judgments, notes, and provenance.

## 11.2 Native authority

Native read models own `ThemeFormula`, `ThemeChainProject`, `PublishedThemeChainRevision`, `ThemeChainNode`, `ThemeChainBranch`, `ThemeChainParallelComparison`, Chapter Pair evaluation, and related linkage. `Member` and `Anchor` are Reviewed-only identities (§11.1); see Appendix F, Finding F-1.

A Native Formula MAY be bound to a Reviewed Theme Chain Dataset and Revision through the Formula↔Reviewed registry. When a binding is valid, fields obtained from `ThemeChainNode.reviewedThemeChain` or `FormulaChapterPairDetail.chapterDetail` remain authoritative Reviewed content even when the user enters through a Native Formula or Chapter Pair. The entry route does not change field authority. The presentation MUST retain Reviewed provenance for those fields and MUST NOT relabel them as Native. A Native selection without a valid Reviewed binding MUST omit Reviewed-only fields and MUST NOT infer replacements. This resolves Appendix F, Finding F-2 and former Open decision 11.

## 11.3 Independence

Neither authority model is a subset of the other. Shared presentation MUST accommodate source-specific optional content.

---

# 12. Unified presentation model

## 12.1 Root interface

```ts
interface ThemeChainPresentationModel {
  readonly version: 1;
  readonly identity: ThemeChainPresentationIdentity;
  readonly sourceKind: ThemeChainSourceKind;
  readonly entryContext: ThemeChainPresentationEntryContext;
  readonly summary: ThemeChainSummaryPresentation;
  readonly navigationItems: readonly ThemeChainNavigationPresentation[];
  readonly disclosures: readonly ThemeChainDisclosurePresentation[];
}

type ThemeChainPresentationEntryContext =
  | {
      readonly kind: "NATIVE_FORMULA";
      readonly formulaId: string;
      readonly projectId: string;
    }
  | {
      readonly kind: "NATIVE_CHAPTER_PAIR";
      readonly formulaId: string;
      readonly pairId: string;
    }
  | {
      readonly kind: "REVIEWED_THEME_CHAIN";
      readonly datasetId: string;
    };
```

## 12.2 Identity

```ts
interface ThemeChainPresentationIdentity {
  readonly presentationKey: string;
  readonly sourceId: string;
  readonly revisionId: string | null;
  readonly datasetId: string | null;
}
```

`presentationKey` is derived and MUST NOT replace source identity.

### 12.2.1 Field and section provenance

```ts
type ThemeChainPresentationAuthority = "NATIVE" | "REVIEWED";

interface ThemeChainFieldProvenance {
  readonly authority: ThemeChainPresentationAuthority;
  readonly sourceId: string;
  readonly revisionId: string | null;
  readonly datasetId: string | null;
}
```

Presentation content whose authority may differ from the UI entry route MUST carry field-level or section-level equivalent provenance. In particular, Reviewed fields reached through a Native Formula↔Reviewed binding remain `REVIEWED` authority. Implementations MAY deduplicate repeated provenance in memory, but MUST preserve it in the presentation contract.

## 12.3 Summary

```ts
interface ThemeChainSummaryPresentation {
  readonly title: string;
  readonly subtitle: string | null;
  readonly sourceLabel: string;
  readonly revisionLabel: string | null;
  readonly badges: readonly ThemeChainBadgePresentation[];
  readonly metadata: readonly ThemeChainMetadataPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}
```

## 12.4 Navigation item

```ts
interface ThemeChainNavigationPresentation {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly subtitle: string | null;
  readonly badges: readonly ThemeChainBadgePresentation[];
  readonly metadata: readonly ThemeChainMetadataPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly disclosures: readonly ThemeChainDisclosurePresentation[];
  readonly incomingTransitions: readonly ThemeChainTransitionPresentation[];
  readonly outgoingTransitions: readonly ThemeChainTransitionPresentation[];
  readonly branches: readonly ThemeChainBranchPresentation[];
  readonly comparisons: readonly ThemeChainComparisonPresentation[];
  readonly memberProjections: readonly ThemeChainMemberProjectionPresentation[];
  readonly steps: readonly ThemeChainStepPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}
```

A Reviewed navigation item usually represents a Chapter Theme. A Native navigation item may represent a Chapter Pair or another source-defined research unit.

> **Audit correction:** the original draft's Navigation item had only `id`, `order`, `title`, `subtitle`, and `steps`. The authoritative Reviewed model carries chapter-scoped content that is not Step-scoped: `commonQuestion`, `compactQuestion`, `researchConfidence`, `boundaryCounterevidence`, chapter-scoped `ReviewedThemeNote` (`chapterThemeId` set), and `ReviewedThemeTransition` edges between chapter themes (see [ReviewedThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/reviewedThemeChain/ReviewedThemeChainTypes.ts) and the rendering in [ReviewedThemeChainChapterDetail.tsx](/C:/Projects/bible-research-merged/src/features/reviewedThemeChain/ReviewedThemeChainChapterDetail.tsx)). The original interface could not express any of this chapter-level content. `badges`, `metadata`, `detailSections`, and `disclosures` were added to reuse existing shared types; a new `ThemeChainTransitionPresentation` is defined below. See Appendix F, Finding F-3.

### 12.4.1 Transition

```ts
interface ThemeChainTransitionPresentation {
  readonly id: string;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly label: string;
  readonly explanation: string | null;
  readonly strengthLabel: string | null;
  readonly provenance: ThemeChainFieldProvenance;
}
```

Transitions MUST preserve source ordering and MUST NOT be invented for sources that do not define transitions.

## 12.5 Step

```ts
interface ThemeChainStepPresentation {
  readonly id: string;
  readonly number: number | null;
  readonly title: string;
  readonly typeLabel: string | null;
  readonly badges: readonly ThemeChainBadgePresentation[];
  readonly metadata: readonly ThemeChainMetadataPresentation[];
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly disclosures: readonly ThemeChainDisclosurePresentation[];
  readonly memberProjections: readonly ThemeChainMemberProjectionPresentation[];
  readonly branches: readonly ThemeChainBranchPresentation[];
  readonly comparison: ThemeChainComparisonPresentation | null;
  readonly provenance: ThemeChainFieldProvenance;
}
```

### 12.5.1 Member projection

```ts
interface ThemeChainMemberProjectionPresentation {
  readonly memberId: string;
  readonly memberLabel: string;
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}
```

`memberProjections` is empty for a single-authority Step. For a Reviewed Step, each entry carries that member's `sourceReference`, `observation`, and `anchors` (`ReviewedThemeStepMemberContent`), keyed by stable `memberId`, so physical left/right panes can reversibly project member content by identity rather than by position or label. `memberId` MUST be used for lookup; `memberLabel` is display-only and MUST NOT be used as identity (Invariant 4).

> **Audit correction:** the original draft had no way to express per-member Step content. The current Reviewed UI already keys Step content by `memberId` for independent left/right panes and supports Swap-style reversible projection (see [ReviewedThemeChainStepList.tsx](/C:/Projects/bible-research-merged/src/features/reviewedThemeChain/ReviewedThemeChainStepList.tsx) and [reviewedThemeChainPresentation.ts](/C:/Projects/bible-research-merged/src/features/reviewedThemeChain/reviewedThemeChainPresentation.ts)), and [BRM-REVIEWED-THEME-CHAIN-PERSISTENCE-UI-SPEC-V1.2.md](/C:/Projects/bible-research-merged/docs/architecture/BRM-REVIEWED-THEME-CHAIN-PERSISTENCE-UI-SPEC-V1.2.md) freezes that reversible per-member model as governing contract. Without `memberProjections`, the unified model could not represent this without misusing `scriptureGroups[].label` as an implicit member identity, which would itself violate Invariant 4. See Appendix F, Finding F-4.

## 12.6 Badge

```ts
interface ThemeChainBadgePresentation {
  readonly id: string;
  readonly label: string;
  readonly tone: "neutral" | "positive" | "warning" | "critical";
  readonly provenance: ThemeChainFieldProvenance;
}
```

## 12.7 Metadata

```ts
interface ThemeChainMetadataPresentation {
  readonly id: string;
  readonly label: string;
  readonly value: string;
  readonly provenance: ThemeChainFieldProvenance;
}
```

## 12.8 Scripture group

```ts
interface ThemeChainScriptureGroupPresentation {
  readonly id: string;
  readonly label: string | null;
  readonly passages: readonly ThemeChainPassagePresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}

interface ThemeChainPassagePresentation {
  readonly id: string;
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
  readonly verseStart: number | null;
  readonly verseEnd: number | null;
  readonly displayReference: string;
  readonly provenance: ThemeChainFieldProvenance;
}
```

## 12.9 Detail section

```ts
interface ThemeChainDetailSectionPresentation {
  readonly id: string;
  readonly title: string;
  readonly tone: "default" | "positive" | "warning";
  readonly body: ThemeChainStructuredContent;
  readonly provenance: ThemeChainFieldProvenance;
}
```

The domain-neutral model SHOULD use structured content rather than `ReactNode` so adapter tests remain independent of React.

## 12.10 Structured content

```ts
type ThemeChainStructuredContent =
  | { readonly kind: "paragraphs"; readonly paragraphs: readonly string[] }
  | { readonly kind: "items"; readonly items: readonly string[] }
  | { readonly kind: "metadata"; readonly items: readonly ThemeChainMetadataPresentation[] };
```

## 12.11 Disclosure

```ts
interface ThemeChainDisclosurePresentation {
  readonly id: string;
  readonly title: string;
  readonly body: ThemeChainStructuredContent;
  readonly defaultOpen: boolean;
  readonly provenance: ThemeChainFieldProvenance;
}
```

## 12.12 Comparison

```ts
interface ThemeChainComparisonPresentation {
  readonly id: string;
  readonly subjectId: string;
  readonly kind: "native-parallel" | "reviewed-comparison";
  readonly groups: readonly ThemeChainScriptureGroupPresentation[];
  readonly structuredDetail: ThemeChainComparisonDetailPresentation | null;
  readonly notes: readonly string[];
  readonly provenance: ThemeChainFieldProvenance;
}

interface ThemeChainComparisonDetailPresentation {
  readonly sharedQuestion: string;
  readonly leftSubject: string;
  readonly rightSubject: string;
  readonly leftAction: string;
  readonly rightAction: string;
  readonly leftObject: string;
  readonly rightObject: string;
  readonly leftStateChange: string;
  readonly rightStateChange: string;
  readonly leftGodRelationshipChange: string | null;
  readonly rightGodRelationshipChange: string | null;
  readonly relationshipLabel: string;
  readonly assessmentLabel: string | null;
  readonly conclusion: string;
}
```

`structuredDetail` is `null` for a Reviewed comparison or a Native comparison without structured parallel-passage content. It is populated only when the authoritative source supplies a structured subject/action/object/state-change comparison (`ParallelComparisonDetail`).

> **Audit correction:** the original draft's Comparison only had `groups` (Scripture) and free-text `notes`. The existing Native `ThemeChainParallelComparison` / `ParallelComparisonDetail` model (see [FormulaThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/formulaThemeChain/FormulaThemeChainTypes.ts)) stores a structured subject/action/object/state-change/God-relationship-change comparison plus a typed `relationship` and `conclusion`, none of which fit into free-text `notes` without losing structure and translatable labels. `structuredDetail` was added to preserve that fidelity. See Appendix F, Finding F-5.
>

### 12.12.1 Branch relationship

`ThemeChainBranch` is a first-class structured relationship. It MUST NOT be flattened into an untyped paragraph, automatically converted into a Step, or used to infer research confidence.

```ts
type ThemeChainBranchKind =
  | "branch"
  | "bridge"
  | "counterevidence"
  | "foreshadowing"
  | "mirror";

interface ThemeChainBranchPresentation {
  readonly id: string;
  readonly kind: ThemeChainBranchKind;
  readonly order: number;
  readonly title: string;
  readonly summary: string | null;
  readonly targetNavigationItemId: string | null;
  readonly targetStepId: string | null;
  readonly scriptureGroups: readonly ThemeChainScriptureGroupPresentation[];
  readonly detailSections: readonly ThemeChainDetailSectionPresentation[];
  readonly provenance: ThemeChainFieldProvenance;
}
```

A Branch MUST be owned by exactly one presentation parent: a navigation item for a chapter-level relationship or a Step for a Step-level relationship. It MUST preserve authoritative kind, identity, order, Scripture, details, and provenance. If an authoritative target identity exists, internal navigation MUST use stable IDs rather than title matching. If no target identity exists, target IDs remain `null` and the UI MUST NOT guess a target. A `counterevidence` Branch uses warning presentation semantics but is not an application error and MUST NOT use Branch count or kind to calculate confidence. Unknown production Branch kinds MUST fail mapping explicitly rather than silently map to `branch`. This resolves Appendix F, Finding F-6 and former Open decision 12.

---

# 13. Presentation invariants

1. Presentation output MUST be immutable.
2. Adapters MUST NOT mutate source objects.
3. Source ordering MUST be preserved unless a source contract explicitly defines another canonical order.
4. Display labels MUST NOT be used as stable identity.
5. Missing optional fields MUST omit the associated component.
6. Empty mandatory fields MUST fail adapter validation or produce an explicit unsupported state.
7. The same authoritative read model MUST produce the same presentation output.
8. Presentation output MUST NOT contain importer-only secrets, local filesystem paths, or credentials.
9. Presentation output MUST identify source kind and Revision without relabeling Native data as Reviewed.
10. Presentation output MUST NOT include inferred research judgments.

---

# 14. Native presentation adapter

## 14.1 Entry point

```ts
function presentNativeThemeChain(
  input: NativeThemeChainReadModel,
): ThemeChainPresentationModel;
```

## 14.2 Mapping

- Formula or project title maps to summary title.
- Native Revision maps to summary Revision metadata.
- Chapter Pair maps to a navigation item.
- `ThemeChainNode` maps to a Step only according to the final node-to-Step rule in §40.
- Node relation maps to `typeLabel` or a neutral badge.
- Native source metadata maps to detail sections.
- Left and right canonical chapters map to Scripture groups.
- Existing parallel-passage data maps to comparison content.
- `ThemeChainBranch` maps to `ThemeChainBranchPresentation` under its authoritative parent.

## 14.3 Native-only disclosures

Native provenance, Formula parameters, Project identity, Revision identity, and mechanical Chapter Pair calculation MAY appear in metadata or a disclosure. Mechanical calculation MUST NOT be described as research evidence.

## 14.4 Native selections without a Reviewed binding

Native presentation without a valid Reviewed binding MUST omit, not invent:

- evidence strength;
- support assessment;
- research confidence;
- Reviewed conclusion;
- boundary counterevidence;
- limitations;
- Reviewed Dataset or Chapter Notes.

No value may be inferred from Formula arithmetic, Chapter Pair coordinates, Step count, visual structure, member order, Branch count, comparison output, or labels.

## 14.5 Native selections with a valid Reviewed binding

When a Native Formula, `ThemeChainNode`, or Chapter Pair has a validated binding to an authoritative Reviewed Dataset and Revision, the presentation MUST display the bound Reviewed fields that are present in that authority. Those fields remain Reviewed-authority data and MUST carry `ThemeChainFieldProvenance` identifying the bound Dataset and Revision.

The binding is usable only when the registry returns an explicit binding, the referenced Dataset and Revision exist, the Reader returns matching identities, the selection is within the binding scope, and no stale response supersedes a newer selection. A missing, invalid, stale, or unreadable binding produces a local unavailable or error state. It MUST NOT cause inferred Native replacements.

The presentation MUST NOT duplicate the same Reviewed field once as Native and again as Reviewed. Native identity and navigation context MAY remain visible as entry context, while the field provenance discloses the Reviewed authority.

## 14.6 Bound-field acceptance

Tests MUST prove that an unbound Native selection omits Reviewed-only fields; a valid binding shows the same authoritative Reviewed values as direct Reviewed selection; provenance identifies Dataset and Revision; switching entry routes does not duplicate or rewrite content; broken or stale bindings do not infer replacements; and presentation actions create no History, Research, or SQLite writes.

---

# 15. Reviewed presentation adapter

## 15.1 Entry point

```ts
function presentReviewedThemeChain(
  input: ReviewedThemeChainReadModel,
): ThemeChainPresentationModel;
```

## 15.2 Mapping

- Dataset title maps to summary title.
- Reviewed Revision maps to summary Revision.
- Chapter Theme maps to a navigation item.
- Reviewed Step maps to a Step.
- Step type maps to `typeLabel`.
- evidence strength and support status map to badges.
- research confidence maps to a detail section or metadata according to the accepted UI contract.
- counterevidence and limitations map to warning-toned detail sections.
- passage ranges map to Scripture groups.
- Dataset Notes map to disclosures.

## 15.3 Fidelity

The adapter MUST preserve authored meaning and ordering. It MUST NOT summarize or rewrite research prose unless the source contract explicitly stores a separate display summary.

---

# 16. Field mapping matrix

| Presentation field | Native source | Reviewed source | Missing behavior |
|---|---|---|---|
| Summary title | Formula, Project, or Chapter Pair title | Dataset title | Required |
| Revision | Native Revision | Reviewed Revision | Explicit absence or failure per source contract |
| Navigation item | Chapter Pair or research unit (`ThemeChainNode`) | Chapter Theme | Required when workspace is usable |
| Step title | Node / Member title | Reviewed Step title | Required |
| Type | Node relation / Member Type | Step Type | Omit if absent |
| Evidence strength | No reliable equivalent, unless bound to a Reviewed dataset (§14.4) | Reviewed strength | Hide for unbound Native |
| Support status | No reliable equivalent, unless bound to a Reviewed dataset (§14.4) | Reviewed support status | Hide for unbound Native |
| Research confidence | No reliable equivalent, unless bound to a Reviewed dataset (§14.4); chapter-scoped, not Step-scoped, in Reviewed source | Reviewed confidence (chapter-scoped) | Hide for unbound Native |
| Counterevidence | No reliable equivalent, unless bound to a Reviewed dataset (§14.4) | Reviewed `boundaryCounterevidence` (chapter-scoped) plus `COUNTEREVIDENCE`/`LIMITATION` rowType Steps | Hide for unbound Native |
| Limitations | No reliable equivalent, unless bound to a Reviewed dataset (§14.4) | Reviewed limitations (Step `rowType = LIMITATION`) | Hide for unbound Native |
| Scripture | Anchor or Chapter Pair coordinates | Passage ranges | Adapt source truth |
| Member-keyed Step content | Not applicable (no multi-member concept) | `ThemeChainMemberProjectionPresentation` per `memberId` (§12.5.1) | Omit for Native |
| Transitions | Not applicable | `ThemeChainTransitionPresentation` (§12.4.1), chapter-scoped | Omit when source defines none |
| Branches | `ThemeChainBranchPresentation` under its authoritative parent | Reviewed Branch when supplied by authoritative source | Preserve structured kind, identity, order, target, Scripture, details, and provenance; omit when none |
| Comparison | Parallel Passage data, optionally `structuredDetail` (§12.12) | Reviewed comparison data | Shared tab, source-specific body |
| Dataset Notes | None, unless bound to a Reviewed dataset (§14.4) | Reviewed Dataset Notes (`chapterThemeId = null`) and chapter-scoped notes (`chapterThemeId` set) | Hide for unbound Native |
| Provenance | Native source and Revision | Dataset, Revision, importer provenance | Always preserve accurately |

> **Audit and decision update:** rows above reflect the Formula↔Reviewed binding case (§14.5), the chapter-scoped granularity of `researchConfidence` and `boundaryCounterevidence`, member-keyed Step content, Transitions, and the approved structured Branch mapping (§12.12.1). Findings F-2 and F-6 are resolved by Decisions 11 and 12.

---

# 17. Shared UI template

## 17.1 Required structure

```text
Formula switcher
Shared Theme Chain research workspace
  Left: summary and navigation
  Center: Step list
  Right: current Step detail
    Scripture tab
    Comparison tab
```

## 17.2 Shared components

Native and Reviewed paths MUST share the functional equivalents of:

- resizable research layout;
- navigation column;
- Step list column;
- detail column;
- right-view tabs;
- Step card;
- badge;
- metadata list;
- detail section;
- Scripture card;
- loading, empty, unavailable, and error state components.

## 17.3 Source-specific content

Source kind MAY affect adapter output and optional sections. It MUST NOT replace the shared workspace with a source-specific page template.

## 17.4 No empty cards

If a source lacks a field, the related card or section MUST not render. The UI MUST NOT show empty headings solely to preserve symmetry.

## 17.5 Disclosure

The summary MUST expose accurate source type and Revision. Detailed provenance MAY be behind a native disclosure when it remains keyboard accessible.

---

# 18. Workspace routing and state

## 18.1 Formula selection

The Formula switcher remains available when a research view is active.

## 18.2 Native Chapter Pair selection

After a Native Chapter Pair is selected, the shared research workspace replaces the legacy Formula/Project/Evidence content area.

## 18.3 Reviewed selection

A Reviewed Revision opens the same shared research template using the Reviewed adapter.

## 18.4 Loading and failure

Loading, failure, unavailable capability, and empty detail MUST remain inside the shared template.

## 18.5 State preservation

The workspace SHOULD preserve during source switching within the session:

- resized column widths;
- right-side tab;
- source-specific active navigation item where still valid;
- source-specific active Step where still valid.

Invalid selection MUST be repaired deterministically without selecting by display text.

## 18.6 Persistence boundary

These presentation choices are session state unless separately authorized. They MUST NOT create Research or History records.

---

# 19. Loading, empty, unavailable, and error states

## 19.1 State model

Each reader boundary SHOULD expose explicit states:

```ts
type ReadState<T> =
  | { readonly status: "idle" }
  | { readonly status: "loading"; readonly previous?: T }
  | { readonly status: "ready"; readonly value: T }
  | { readonly status: "empty" }
  | { readonly status: "unavailable"; readonly message: string }
  | { readonly status: "error"; readonly message: string };
```

## 19.2 Stable skeleton

The shared three-column skeleton MUST remain mounted when a selected source enters loading, empty, unavailable, or error state.

## 19.3 Locality

A local Step Scripture failure MUST NOT replace successfully loaded navigation or Step content.

## 19.4 Announcements

- loading uses an appropriate status announcement;
- errors use an alert;
- retries are explicit buttons;
- repeated background refreshes SHOULD avoid duplicate noisy announcements.

## 19.5 Stale responses

Superseded async responses MUST NOT replace a newer selection.

---

# 20. Scripture integration

1. Scripture requests MUST use canonical WorkCode, Book, Chapter, absolute chapter, and Verse range identities.
2. Presentation adapters MUST NOT duplicate canonical Bible lookup algorithms.
3. Reviewed passage ranges and Native anchors MUST map to the same Scripture card contract.
4. Missing Work or passage data MUST produce a local explicit state.
5. “Open in Reading and Comparison” MUST use source coordinates, not parsed display labels.
6. Scripture text is read-only in the Theme Chain presentation.

---

# 21. Comparison integration

## 21.1 Shared tab

Both source kinds use the shared Comparison tab.

## 21.2 Native comparison

Native parallel-passage content is adapted without being relabeled as Reviewed evidence.

## 21.3 Reviewed comparison

Reviewed comparison content preserves Reviewed source wording and evidence fields.

## 21.4 No comparison data

The shared tab MAY be disabled or show an explicit empty state. Behavior MUST be consistent across source kinds.

---

# 22. Provenance

## 22.1 Minimum provenance

Presentation MUST retain:

- source kind;
- source identity;
- Revision identity when defined;
- Dataset identity for Reviewed data;
- Work and canonical passage identity for Scripture content.

## 22.2 Technical provenance

Importer version, content hash, source-file hash, manifest identity, and publication timestamp MAY appear in an expanded provenance disclosure when authoritative.

## 22.3 No provenance fabrication

The adapter MUST NOT produce technical provenance values that were not generated by the authoritative import or registration process.

---

# 23. Persistence and publication boundaries

1. Reviewed Excel and JSON share the existing Prepared model and writing authority.
2. Native data continues to use its existing authority and readers.
3. `ThemeChainPresentationModel` is not persisted as research truth.
4. UI code MUST NOT write SQLite directly.
5. No second Reviewed writer may be added for convenience.
6. Publication remains atomic and validated according to the source contract.
7. Rollback of the shared UI MUST not mutate or roll back authoritative research data.

---

# 24. Revision and lifecycle

## 24.1 Identity preservation

Revision IDs and numbers MUST remain unchanged through presentation adaptation.

## 24.2 Lifecycle display

The UI MAY display source-provided lifecycle states such as published status. It MUST NOT infer accepted, current, winner, or superseded status without an authoritative field or selection policy.

## 24.3 Multiple revisions

Multiple revisions MUST be ordered according to their source contract. Presentation selection MUST not merge Steps from different revisions.

---

# 25. Accessibility

The shared template MUST provide:

- one clear workspace landmark;
- consistent heading hierarchy;
- labelled navigation, Step list, detail, Scripture, and Comparison regions;
- native buttons, radios, tabs, and disclosures;
- keyboard-operable column separators;
- stable accessible names across source kinds;
- visible focus indicators;
- focus restoration after closing overlays or disclosures where applicable;
- appropriate status and alert announcements;
- no reliance on color alone for evidence or status.

The same semantic roles MUST be used for equivalent Native and Reviewed elements.

---

# 26. Responsive behavior

## 26.1 Desktop

The interface uses the resizable three-column layout. A selected research view is the sole content workspace.

## 26.2 Medium width

Columns MAY become constrained or use product-defined responsive proportions, but source kind MUST not change the layout contract.

## 26.3 Narrow width

The shared template MAY use stacked or stepped navigation. Native and Reviewed MUST use the same narrow-mode rules.

## 26.4 Overflow

The page MUST not create unintended horizontal document overflow at supported widths. Long titles, metadata, badges, and Scripture text MUST wrap or use bounded scrolling.

---

# 27. Performance

1. Presentation adapters SHOULD be pure and memoizable.
2. Adapters MUST not initiate Scripture reads.
3. Scripture and comparison content MAY load lazily after Step selection.
4. Switching tabs SHOULD not repeat completed reads without invalidation.
5. Large Step lists MAY use measured virtualization only after performance evidence demonstrates need.
6. Loading states MUST not clear successfully loaded unrelated columns.

---

# 28. Security and integrity

- Imported text MUST be treated as untrusted content and escaped by the renderer.
- JSON and Excel parsing MUST enforce bounded schemas and accepted enums.
- Local paths MUST not be exposed in UI diagnostics.
- Content hashes and manifests MUST be verified according to the source contract.
- SQLite publication MUST use the approved transaction and replacement strategy.
- Presentation adapters MUST not execute source content.

---

# 29. Compatibility

## 29.1 Existing Native data

Existing Native records need not be rewritten. A Native adapter supplies the unified presentation.

## 29.2 Existing Reviewed data

Existing accepted Reviewed datasets remain valid. A Reviewed adapter supplies the unified presentation.

## 29.3 Existing sessions

Session repair MUST tolerate old sessions that lack newly introduced presentation fields.

## 29.4 Existing tests

Tests that locate hidden legacy controls MUST migrate to stable Formula, Theme Chain, Step, tab, and action semantics.

## 29.5 No forced database migration

This specification does not require a persistence migration solely to unify presentation.

---

# 30. Migration plan

## Phase 0: specification freeze

Phase 0 is frozen by the decisions in §40. It does not change persistence,
source authority, Scripture coordinates, Reviewed import, or Reader contracts.

## Phase 1: introduce presentation model

- add the immutable version-1 model, structured validation and stable mapping errors;
- add pure Native and Reviewed adapter skeletons with representative real-domain fixtures;
- retain source-specific identity and field provenance, including bound Reviewed fields;
- do not switch product UI or remove existing renderers.

## Phase 2: complete Native adapter mapping

- complete Native Formula and Chapter Pair mapping against accepted source fixtures;
- compare adapter output with current Native visible semantics;
- prove no History, Research, or SQLite writes.

## Phase 3: complete Reviewed adapter mapping

- complete Reviewed Dataset, Revision, Chapter, Step, Member, Anchor, Note, and Transition mapping;
- prove source wording, ordering, evidence, and provenance fidelity.

The Phase 2 and Phase 3 descriptions above are the original roadmap, not
current implementation authority. Existing Phase 1 work already includes
Native and Reviewed mapping; future work must not duplicate those adapters and
requires a separately bounded definition for additional completion,
orchestration, or shared-component work. This clarification does not change
their technical requirements or authorize a later phase.

## Phase 4: shared presentation components

- introduce shared Step card, badges, metadata, details, Scripture, comparison states;
- preserve accessible names and navigation behavior.

## Phase 5: Native cutover

- render Native through the unified presentation;
- retain old renderer only behind a test/development comparison mechanism if needed.

## Phase 6: Reviewed cutover

- render Reviewed through the same shared components.

## Phase 7: remove legacy presentation branches

- remove only after both source matrices pass;
- keep readers and domain models unless separately superseded.

## Phase 8: final acceptance

- run full build, focused suites, complete suite, browser accessibility, responsive, and real-data acceptance.

---

# 31. Dual-path comparison

During migration, tests MAY construct both old and new presentation outputs. Product UI MUST NOT show both simultaneously.

Comparison MUST cover:

- identity;
- navigation order;
- Step order;
- visible labels;
- Scripture requests;
- comparison requests;
- Revision and provenance;
- optional section presence;
- loading, empty, and error behavior.

Allowed differences MUST be documented. Undocumented semantic differences block cutover.

---

# 32. Deprecation and removal

A legacy presentation component may be deleted only when:

1. all supported source kinds render through the shared template;
2. adapter tests cover real representative fixtures;
3. UI regression tests cover Native, Reviewed, loading, empty, unavailable, and error states;
4. accessible names and keyboard flows are accepted;
5. no product route still references the legacy component;
6. rollback no longer depends on the legacy component or an explicit rollback plan exists.

---

# 33. Testing strategy

## 33.1 Import tests

- Excel parser;
- JSON parser;
- legacy compatibility parser;
- normalization;
- enum rejection;
- range validation;
- duplicate identity conflicts;
- Excel/JSON semantic equivalence;
- canonical content hash;
- SQLite and manifest publication.

## 33.2 Adapter tests

For each source kind:

- identity preservation;
- deterministic ordering;
- no input mutation;
- source-specific field mapping;
- missing-field omission;
- no fabricated research judgments;
- Scripture-coordinate fidelity;
- comparison mapping;
- provenance fidelity;
- bound Reviewed fields preserve Reviewed authority when entered through Native selection;
- Branch kind, identity, order, target, Scripture, details, and provenance;
- unknown Branch kinds fail explicitly.

## 33.3 Component tests

- summary;
- navigation;
- Step card;
- badges;
- metadata;
- detail sections;
- Scripture tab;
- Comparison tab;
- loading, empty, unavailable, error;
- keyboard navigation;
- focus behavior;
- column resize.

## 33.4 Integration tests

- Formula to Native research;
- Formula to Reviewed research;
- Native to Reviewed to Native round trip;
- preserved widths and tab state;
- invalid selection repair;
- “Open in Reading and Comparison”;
- no History or Research writes from presentation actions.

## 33.5 Responsive matrix

At minimum, test representative narrow, medium, short-height desktop, and wide desktop viewports. Acceptance is behavioral rather than pixel-identical.

---

# 34. Mandatory acceptance matrix

| Source | Input | Authority | Adapter | Template |
|---|---|---|---|---|
| Reviewed | Excel | Prepared Reviewed model | Reviewed adapter | Shared |
| Reviewed | Research Batch JSON | Prepared Reviewed model | Reviewed adapter | Shared |
| Reviewed | supported legacy JSON | Prepared Reviewed model after normalization | Reviewed adapter | Shared |
| Native | Formula/Project/Revision | Native read model | Native adapter | Shared |
| Native | Chapter Pair/Evaluation/Detail | Native read model | Native adapter | Shared |

Every row MUST pass successful, loading, empty where meaningful, unavailable, and error scenarios.

---

# 35. Acceptance criteria

The specification is implemented only when:

1. Excel and equivalent JSON converge through the accepted Reviewed Prepared model.
2. Runtime template choice no longer depends on file extension.
3. Native and Reviewed render through one shared template.
4. Source-specific adapters are separately tested.
5. Native does not display fabricated Reviewed judgments.
6. Missing optional content produces no empty card.
7. Scriptural coordinates remain canonical and source-faithful.
8. Loading and errors do not restore a legacy workspace.
9. resized width and right-tab state survive supported source switching in-session.
10. presentation actions create no unauthorized persistence writes.
11. accessibility and responsive acceptance pass.
12. old presentation branches are removed only after full coverage.
13. Native selections with valid Reviewed bindings preserve and disclose bound Reviewed fields.
14. Native selections without bindings do not show or infer Reviewed-only fields.
15. Branches preserve kind and target identity and do not alter confidence mechanically.

---

# 36. Release and rollback

## 36.1 Release

Implementation SHOULD be delivered in bounded commits corresponding to specification, model, adapters, components, source cutovers, and cleanup.

## 36.2 Feature flag

A temporary development or acceptance flag MAY be used to compare old and new renderers. The flag MUST NOT create a second persisted product preference unless separately authorized.

## 36.3 Rollback

UI rollback MUST be possible without changing authoritative imported data. Rollback MUST NOT rewrite Dataset, Revision, Formula, Chapter Pair, or Scripture content.

---

# 37. Implementation slices

1. `docs(theme-chain): define unified import and presentation specification`
2. `refactor(theme-chain): add unified presentation model`
3. `refactor(theme-chain): add native presentation adapter`
4. `refactor(theme-chain): add reviewed presentation adapter`
5. `refactor(theme-chain): share step presentation components`
6. `refactor(theme-chain): share detail presentation components`
7. `refactor(theme-chain): render native theme chains through shared presentation`
8. `refactor(theme-chain): render reviewed theme chains through shared presentation`
9. `refactor(theme-chain): remove legacy presentation branches`

Each slice MUST pass its focused substantive gates before commit.

---

# 38. Risks and mitigations

| Risk | Mitigation |
|---|---|
| Research semantics flattened | Keep source-specific authority and adapters |
| Native fields treated as Reviewed judgments | Explicit mapping matrix and prohibition tests |
| Revision identity lost | Preserve source Revision in identity and provenance |
| Ordering changes | Deterministic adapter tests |
| Duplicate Scripture reads | Separate adapter from async reader orchestration |
| UI looks shared but behaves differently | Shared components and integration matrix |
| Errors switch to legacy UI | Stable shared skeleton invariant |
| Old data requires destructive migration | Adapter-based compatibility; no forced migration |
| Presentation becomes persistent authority | Explicit non-persistence rule and write tests |

---

# 39. Approved product decisions

The following decisions are normative for V1:

1. Native and Reviewed retain independent authoritative identities.
2. The unified boundary is Presentation Model and template.
3. Reviewed Excel and JSON continue to share one Prepared model and publication path.
4. Runtime does not select a template from file extension.
5. Native selections without a valid Reviewed binding omit Reviewed-only fields.
6. Research judgments are never mechanically inferred for visual symmetry.
7. Import failure does not downgrade to another source kind.
8. Existing data is not forcibly migrated solely for UI consolidation.
9. A selected Native Chapter Pair uses the shared research workspace as the sole content area.
10. Loading, empty, unavailable, and error states remain inside the shared workspace.
11. A Native selection with a valid Reviewed binding displays the bound Reviewed research fields with Reviewed authority and provenance. Entry route does not change field authority.
12. `ThemeChainBranch` is a first-class structured relationship with preserved kind, identity, order, targets, Scripture, details, and provenance. It is not flattened, converted into a Step, or used to derive confidence.

---

# 40. Phase 0 decisions — frozen

The following compatibility-first decisions are normative for the phased V1
implementation. They close the former Open decisions 1–10. Decisions 11 and 12
were already adopted in §39 and remain normative as clarified below.

1. The public model name is `ThemeChainPresentationModel`.
2. `sourceKind` preserves the existing Revision-level values
   `NATIVE_FORMULA` and `REVIEWED_THEME_CHAIN`. `NATIVE_CHAPTER_PAIR` is only a
   Presentation entry/routing context; it MUST NOT be added to persistent
   Revision enums or SQLite schema.
3. A Native `ThemeChainNode` maps to a Step only when it is independently
   selectable in the current product, has a non-empty stable ID, and contains
   authored research content. Eligibility MUST NOT be inferred from its
   display label. A `ThemeChainBranch` never becomes a Step.
4. Native source contracts permit no current Revision (`currentRevisionId` may
   be null). In that case the Presentation identity retains `revisionId: null`
   and exposes an explicit “Revision not provided” state; no ID or number is
   fabricated. A supplied but conflicting Revision fails with a structured
   mapping error.
5. Dataset Notes and detailed provenance are represented as keyboard-accessible,
   initially closed disclosures. Empty disclosures are omitted.
6. The summary always exposes an accessible source label and source disclosure.
   Compact styling is allowed; color alone is not.
7. Adapters and model validation live in the independent
   `src/application/themeChainPresentation/` module. This module has no React,
   Feature, SQLite, or Importer dependency. Feature components consume only the
   model in a later UI slice.
8. No product cutover flag or persisted user preference is introduced. Any
   future old/new comparison switch is restricted to tests or development and
   MUST NOT render both templates simultaneously in product UI.
9. Existing Native and Reviewed renderers remain until both source paths have
   completed cutover and the required regressions pass.
10. The Presentation contract and test fixtures use `version: 1`. This version
    is not a research persistence version.
11. A Native entry route does not change field authority. Valid bound Reviewed
    fields remain `REVIEWED` and retain `sourceId`, `revisionId`, and
    `datasetId`; unbound Native output omits Reviewed-only judgments. Invalid,
    stale, or mismatched bindings fail explicitly and never produce Native
    substitute judgments. The same Reviewed authority must map identically via
    direct Reviewed and valid Native-bound entry.
12. `ThemeChainBranch` is a first-class structured relationship, owned by
    exactly one Navigation Item or Step. Preserve kind, ID, source order,
    title, summary, authoritative target IDs, Scripture, details, and
    provenance. Do not turn Branches into Steps or derive confidence from them.
    Counterevidence has warning presentation semantics, not application-error
    semantics. Unknown production kinds fail explicitly.

These decisions do not alter the Reviewed Excel–JSON import contract, Reader
return types, research assets, authority identities, or SQLite schema.

---

# 41. Prohibited implementations

The following are explicitly prohibited:

- using CSS alone to make two separate templates look similar;
- selecting runtime templates by `.xlsx` or `.json` extension;
- manufacturing confidence, support, counterevidence, or conclusions for Native data;
- persisting presentation output as research truth;
- adding a second Reviewed SQLite writer;
- falling back from invalid Reviewed input to Native import;
- showing old and new workspaces together in product UI;
- using display labels as authoritative IDs;
- silently changing Revision identity;
- deriving confidence from Step count or visual density;
- changing Scripture, History, or Research data from a presentation toggle.

---

# 42. Worked presentation examples

## 42.1 Native Step

```json
{
  "id": "member:example:1",
  "number": 1,
  "title": "God's sovereignty",
  "typeLabel": "BASELINE",
  "badges": [],
  "metadata": [
    { "id": "revision", "label": "Revision", "value": "3" }
  ],
  "scriptureGroups": [],
  "detailSections": [
    {
      "id": "source",
      "title": "Source and member",
      "tone": "default",
      "body": { "kind": "paragraphs", "paragraphs": ["Authoritative Native member description."] }
    }
  ],
  "comparison": null
}
```

The example intentionally contains no evidence-strength, support-status, confidence, counterevidence, or limitation fields.

## 42.2 Reviewed Step

```json
{
  "id": "step:example:1",
  "number": 1,
  "title": "Source of life",
  "typeLabel": "STEP",
  "badges": [
    { "id": "strength", "label": "STRONG", "tone": "positive" },
    { "id": "support", "label": "SUPPORTED", "tone": "positive" }
  ],
  "metadata": [],
  "scriptureGroups": [],
  "detailSections": [
    {
      "id": "confidence",
      "title": "Research confidence",
      "tone": "default",
      "body": { "kind": "paragraphs", "paragraphs": ["HIGH"] }
    },
    {
      "id": "limitations",
      "title": "Counterevidence and limitations",
      "tone": "warning",
      "body": { "kind": "paragraphs", "paragraphs": ["Authoritative Reviewed text."] }
    }
  ],
  "comparison": null
}
```

---

# Appendix A. Suggested TypeScript module layout

```text
src/application/themeChainPresentation/
  ThemeChainPresentationModel.ts
  ThemeChainPresentationError.ts
  presentNativeThemeChain.ts
  presentReviewedThemeChain.ts
  validateThemeChainPresentation.ts

src/features/formulaThemeChain/presentation/
  SharedThemeChainResearchView.tsx
  ThemeChainSummaryCard.tsx
  ThemeChainStepCard.tsx
  ThemeChainBadge.tsx
  ThemeChainMetadataList.tsx
  ThemeChainDetailSection.tsx
  ThemeChainScriptureView.tsx
  ThemeChainComparisonView.tsx
  ThemeChainReadState.tsx
```

Application adapters SHOULD NOT import React. Feature components SHOULD NOT import importer or SQLite modules.

---

# Appendix B. Suggested error families

```text
THEME_CHAIN_INPUT_UNRECOGNIZED
THEME_CHAIN_PARSE_FAILED
THEME_CHAIN_NORMALIZATION_FAILED
THEME_CHAIN_VALIDATION_FAILED
THEME_CHAIN_IDENTITY_CONFLICT
THEME_CHAIN_REVISION_CONFLICT
THEME_CHAIN_SCRIPTURE_RANGE_INVALID
THEME_CHAIN_PUBLICATION_FAILED
THEME_CHAIN_MANIFEST_INVALID
THEME_CHAIN_RUNTIME_REGISTRATION_FAILED
THEME_CHAIN_PRESENTATION_MAPPING_FAILED
THEME_CHAIN_SOURCE_UNSUPPORTED
```

Errors SHOULD include a stable code, safe message, source-relative location when available, and structured validation details. Errors MUST NOT disclose credentials or unsafe absolute paths in product UI.

---

# Appendix C. Traceability template

| Requirement | Code | Tests | Acceptance evidence |
|---|---|---|---|
| Source identity preserved | TBD | TBD | TBD |
| No inferred Native judgments | TBD | TBD | TBD |
| Excel/JSON equivalent semantics | Existing Reviewed importer | Existing and new equivalence tests | TBD |
| Shared workspace for Native and Reviewed | TBD | TBD | TBD |
| Stable loading/error skeleton | TBD | TBD | TBD |
| Presentation does not persist | TBD | TBD | TBD |
| Bound Reviewed authority preserved through Native entry | TBD | Binding/no-binding/stale-binding adapter and integration tests | TBD |
| Structured Branch mapping | TBD | Branch kind/order/target/provenance/component tests | TBD |

---

# Appendix D. Review checklist

## Architecture

- [ ] Source authorities remain separate.
- [ ] Presentation is derived and non-persistent.
- [ ] Adapter placement obeys dependency direction.
- [ ] Runtime routing uses source identity.

## Research fidelity

- [ ] Native data is not described as Reviewed.
- [ ] Reviewed prose is preserved.
- [ ] Missing judgments are omitted.
- [ ] Revision and provenance are accurate.

## Import

- [ ] Reviewed Excel and JSON share normalization and writing.
- [ ] Invalid inputs fail explicitly.
- [ ] No fallback source-type coercion exists.

## UI

- [ ] One shared template is used.
- [ ] No empty optional cards render.
- [ ] Loading and errors stay in the shared skeleton.
- [ ] Keyboard and responsive behavior match across sources.

## Acceptance

- [ ] Focused tests pass.
- [ ] Build passes.
- [ ] Full regression status is recorded.
- [ ] Exact changed-file scope is verified.
- [ ] Migration and rollback evidence is recorded.

---

# Appendix E. Change history

| Version | Status | Summary |
|---|---|---|
| 1.0-draft | Draft | Initial unified import coordination, presentation model, shared-template, migration, and acceptance specification |
| 1.0-draft (audit pass) | Draft | Read-only verification pass: corrected Native/Reviewed terminology, added Appendix F audit findings, expanded the presentation model for chapter-scoped fields, member-keyed Step content, Transitions, and structured comparison detail, flagged the Formula↔Reviewed registry binding gap, flagged the unresolved Branch mapping, corrected the `BRM.md` repository reference, and added Open decisions 11–12. No product code, tests, data, or existing contracts were changed. |
| 1.0-draft (Decision 11–12 update) | Audited draft | Approved bound Reviewed authority with field provenance for Native entry routes and approved first-class structured `ThemeChainBranch` presentation; removed former Open decisions 11–12. No product implementation is authorized by this document update. |
| 1.0 | Approved for phased implementation | Froze Phase 0: resolved former Open decisions 1–10 compatibly, retained Decisions 11–12, and authorized Phase 1's read-only Presentation Model and pure adapter skeletons only. Product UI cutover remains out of scope. |
| 1.0 implementation history reconciliation | Status coordination only | Records the actual Phase 1A/1B/1C delivery at `9e4efbc`, the independent REJECTED audit, and bounded remediation pending controlled independent re-audit. No technical semantics or Decision 11/12 are reopened; no UI cutover is authorized. |
| 1.0 Phase 1 acceptance reconciliation | Status coordination only | Records independent acceptance at `c07b6584` and `UTC-P1-REAUD-001: CLOSED`. The original REJECTED verdict is preserved as history. No later phase, shared component, or UI cutover is authorized. |

---

# Appendix F. Read-only verification audit findings

This appendix records a read-only, item-by-item verification pass against the current repository implementation, existing architecture documents, and tests. It resolves editorial issues directly in the sections above and records product decisions in §40. The Phase 0 freeze authorizes only the phased boundary stated in Document control; it does not authorize later UI cutover.

| ID | Finding | Evidence | Disposition |
|---|---|---|---|
| F-1 | §1.1/§11.2 misattributed `Member` and `Anchor` to Native authority; both are Reviewed-only identities. | `ReviewedThemeMember`, `ReviewedThemeAnchor` in [ReviewedThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/reviewedThemeChain/ReviewedThemeChainTypes.ts); Native's actual unit is `ThemeChainNode` in [FormulaThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/formulaThemeChain/FormulaThemeChainTypes.ts) | Corrected in §1.1 and §11.2. |
| F-2 | §14.4 and §16 originally hid Reviewed fields for all Native selections, despite the Formula↔Reviewed registry already sourcing them for bound selections. | [formulaReviewedThemeChainRegistry.ts](/C:/Projects/bible-research-merged/src/application/formulaThemeChain/formulaReviewedThemeChainRegistry.ts); [FormulaChapterPairCapability.ts](/C:/Projects/bible-research-merged/src/application/formulaThemeChain/FormulaChapterPairCapability.ts); [FormulaThemeChainWorkspace.tsx](/C:/Projects/bible-research-merged/src/features/formulaThemeChain/FormulaThemeChainWorkspace.tsx:1581) | Resolved by Decision 11: bound fields remain Reviewed authority with provenance; unbound Native omits them. See §§11.2 and 14.4–14.6. |
| F-3 | §12.4 Navigation item could not express chapter-scoped Reviewed content (`commonQuestion`, `compactQuestion`, chapter-scoped `researchConfidence`/`boundaryCounterevidence`, chapter-scoped Notes) or Transitions between chapter themes. | [ReviewedThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/reviewedThemeChain/ReviewedThemeChainTypes.ts); rendering in [ReviewedThemeChainChapterDetail.tsx](/C:/Projects/bible-research-merged/src/features/reviewedThemeChain/ReviewedThemeChainChapterDetail.tsx) | Interface expanded in §12.4; `ThemeChainTransitionPresentation` added in §12.4.1. |
| F-4 | §12.5 Step had no way to express per-member (`memberId`-keyed) Scripture/detail content, breaking the frozen reversible left/right Swap model. | `ReviewedThemeStepMemberContent`, `memberContentFor`/`stepContentFor` in [reviewedThemeChainPresentation.ts](/C:/Projects/bible-research-merged/src/features/reviewedThemeChain/reviewedThemeChainPresentation.ts); [ReviewedThemeChainStepList.tsx](/C:/Projects/bible-research-merged/src/features/reviewedThemeChain/ReviewedThemeChainStepList.tsx); governing contract [BRM-REVIEWED-THEME-CHAIN-PERSISTENCE-UI-SPEC-V1.2.md](/C:/Projects/bible-research-merged/docs/architecture/BRM-REVIEWED-THEME-CHAIN-PERSISTENCE-UI-SPEC-V1.2.md) | `ThemeChainMemberProjectionPresentation` added in §12.5.1. |
| F-5 | §12.12 Comparison could only hold Scripture groups and free-text notes, losing the structured subject/action/object/state-change comparison (`ParallelComparisonDetail`) that Native data already stores. | `ParallelComparisonDetail`, `ThemeChainParallelComparison` in [FormulaThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/formulaThemeChain/FormulaThemeChainTypes.ts) | `ThemeChainComparisonDetailPresentation` added in §12.12. |
| F-6 | `ThemeChainBranch` had no presentation-model equivalent. | `ThemeChainBranch` in [FormulaThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/formulaThemeChain/FormulaThemeChainTypes.ts); rendered via `unassociatedBranches`/`getBranchesForParentNode` in [FormulaThemeChainWorkspace.tsx](/C:/Projects/bible-research-merged/src/features/formulaThemeChain/FormulaThemeChainWorkspace.tsx) | Resolved by Decision 12: first-class structured Branch with kind, identity, order, target, Scripture, details, and provenance. See §12.12.1. |
| F-7 | §6.1 presented a three-value `ThemeChainSourceKind` union as a settled code block, while §40 (unchanged item 2) separately lists "final source-kind enum names" as still open, and the existing `sourceKind` union in code is only two-valued (`"NATIVE_FORMULA" \| "REVIEWED_THEME_CHAIN"`); "Chapter Pair" is currently a selection mode, not a third Revision-level value. | `ThemeChainProject.sourceKind`, `PublishedThemeChainRevision.sourceKind` in [FormulaThemeChainTypes.ts](/C:/Projects/bible-research-merged/src/core/formulaThemeChain/FormulaThemeChainTypes.ts) | Marked illustrative/non-normative in §6.1; Open decision 2 expanded. |
| F-8 | The "Source references" footer cited `BRM.md`, which does not exist in this repository (the project's living contract file is `AGENTS.md`). | Repository root listing; no `BRM.md` present, `AGENTS.md` present | Corrected in "Source references" below. |

No finding in this table required changing product code, tests, databases, assets, or any other existing frozen contract. Findings F-2 and F-6 were resolved by Decisions 11 and 12. Former Open decisions 1–10 are closed by §40; no Open decision remains for Phase 0.

---

# Source references

This specification is drafted from the repository architecture and policy material in `AGENTS.md`, the established Reviewed Theme Chain Excel–JSON import contract, and the current Native/Reviewed shared-research-layout direction. The specification intentionally preserves existing authoritative import and persistence contracts while defining a new unifying presentation boundary.
