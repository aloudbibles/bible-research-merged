# BRM Unified Theme Chain U4 Reference & Anchor Presentation Feasibility V1

## Result

**UNIT-U4-B: REFERENCE_ANCHOR_COMPATIBILITY_PARTIAL - FEASIBILITY ONLY**

The synthetic Future Theme Chain fixture is projected through the existing
`ThemeChainPresentationModel` and rendered through
`SharedThemeChainResearchView` in an isolated test harness. The adapter is a
pure, read-only Application projection. It does not implement a Future Reader,
production UI wiring, or Formula Workspace integration.

## Synthetic fixture

- Formula: `n+644`
- Dataset: `dataset:synthetic-u34`
- Revision: `revision:synthetic-u34:1`
- Chapters: 2
- Steps: 4
- Members: 2
- Identity status: `SYNTHETIC_TEST_DATA`
- Representative ReferenceKinds: `VERSE_RANGE`, `WHOLE_CHAPTER`,
  `MULTI_RANGE`, `NARRATIVE_SCOPE`, `NONE`, plus synthetic
  `UNPARSEABLE`
- Ordered synthetic Anchors: 5

## Projection

- Step-Member `sourceReference` text is preserved as a neutral detail.
- Supported `ReferenceKind` values are disclosed without reinterpretation.
- Unknown `ReferenceKind` values are disclosed verbatim and are not coerced to
  `NONE`.
- Anchor identity, order, Work, canonical Book, Chapter, Verse, Source
  Reference and parent Step-Member identity are retained in existing
  metadata/detail structures.
- Same-Chapter, complete Verse ranges and whole-Chapter Anchors project into
  existing Scripture passage navigation.
- A one-sided Verse range remains explicitly unsupported as
  `incomplete-range`.
- Cross-Chapter Anchors remain visible through their preserved metadata and
  are explicitly disclosed as unsupported; no Scripture passage or misleading
  navigation is generated.
- Anchor reassignment is accepted when the parent Step-Member exists.
  Duplicate Anchor identity and unknown parent identity remain rejected.

## Limitation

The existing `ThemeChainPassagePresentation` carries one Chapter identity.
It cannot faithfully represent the full start/end Chapter structure of a
cross-Chapter Anchor. Cross-Chapter representation is therefore
PARTIAL/LIMITED in this probe, not silently flattened or navigated.

No model or UNIT-C contract change was made.

## Acceptance gates

| Gate | Result |
|---|---|
| GATE-R01 ReferenceKind Fidelity | PASS |
| GATE-R02 Source Reference Fidelity | PASS |
| GATE-R03 Anchor Identity | PASS |
| GATE-R04 Anchor Ordering | PASS |
| GATE-R05 Scripture Coordinate Fidelity | PASS_WITH_LIMITATION |
| GATE-R06 Anchor Ownership | PASS |
| GATE-R07 Future Provenance | PASS |
| GATE-R08 Unsupported Reference Handling | PASS |
| GATE-R09 Shared UI Rendering | PASS |
| GATE-R10 U3/U4-A Regression | PASS |
| GATE-R11 TypeScript | PASS |
| GATE-R12 Asset Isolation | PASS |

## Validation boundary

Focused application/UI/adapter tests pass. Strict TypeScript project build
passes. No production UI wiring, production Future Reader, Formula Workspace
cutover, historical asset change, full Vitest run, normalizer run, Shadow
Comparator run, SQLite generation, manifest generation or ledger generation was
performed.
