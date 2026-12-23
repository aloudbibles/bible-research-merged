# BRM Unified Theme Chain U4 Member Shared Presentation Feasibility V1

## Result

**UNIT-U4-A: MEMBER_COMPATIBILITY_PASS_WITH_LIMITATION - FEASIBILITY ONLY**

The synthetic Future Theme Chain fixture is projected through the existing
`ThemeChainPresentationModel` and rendered through
`SharedThemeChainResearchView` in an isolated test harness. This unit extends
the existing Future adapter only; it does not introduce a Future Product Reader,
modify the shared UI component, or perform production UI wiring.

## Synthetic fixture

- Formula: `n+644`
- Formula ID: `formula-translation-n-plus-644`
- Dataset ID: `dataset:synthetic-u34`
- Revision ID: `revision:synthetic-u34:1`
- Chapters: 2
- Steps: 4
- Members: 2
- Identity status: `SYNTHETIC_TEST_DATA`

## Projection

- Member identity uses the existing `memberId`.
- Member display label uses the existing `bookLabel`; no display-name field is
  inferred or synthesized.
- Member key, canonical display order, Work, Book and chapter range are
  represented in existing member detail metadata.
- Chapter-Member relationships are filtered to their exact Chapter and projected
  with Chapter number, summary and action chain.
- Step-Member relationships are filtered to their exact Step and project
  observation text.
- Source reference and `ReferenceKind` remain out of the presentation
  projection. Unknown `ReferenceKind` values are not coerced to `NONE`.
- Unknown Member references and duplicate Chapter/Step Member identities are
  rejected.
- Existing-Chapter/Existing-Step reassignment is accepted when it preserves
  exactly one Member projection per target Chapter/Step. UNIT-C defines no
  stronger cross-Chapter or cross-Step ownership rule, so this review does not
  add or claim such a rule.

## Provenance

The existing Future identity and provenance remain:

- `sourceKind`: `FUTURE_THEME_CHAIN`
- `authority`: `FUTURE`
- `identityStatus`: `SYNTHETIC_TEST_DATA`

No verification, historical authenticity, formal publication or approved
Formula binding is claimed.

## Validation boundary

Validated by the Member Future adapter tests, the existing U3 compatibility
test, the presentation adapter regression, and strict TypeScript project build.
No full Vitest run, historical normalizer, Shadow Comparator, SQLite or
manifest generation, browser-wide UI test or repository-wide asset hash was
run.
