# BRM Unified Theme Chain U3 Chapter/Step Presentation Feasibility V1

## Result

**UNIT-U3.4: CHAPTER_STEP_COMPATIBILITY_PASS — FEASIBILITY ONLY**

The validated synthetic `FutureThemeChainInputV1` was normalized, projected
through the existing `ThemeChainPresentationModel`, and rendered by
`SharedThemeChainResearchView` in an isolated test harness. The adapter is a
pure, read-only Application projection. It is not a production Future Reader
or a Formula Workspace integration.

## Projection

- Future identity binds `formula.id`, `dataset.datasetId`, and
  `revision.revisionId` using `createFutureThemeChainPresentationKey`.
- The model uses `FUTURE_THEME_CHAIN`, `FUTURE` provenance, and the explicit
  caller-supplied `SYNTHETIC_TEST_DATA` or `UNVERIFIED_SOURCE_DATA` status.
  Verified status is rejected.
- Chapter identity maps to navigation `id`; `sequenceNo` is navigation order,
  `themeName` is title, `themeShortLabel` is subtitle, and `displayOrder` is
  disclosed as metadata.
- Steps are grouped under their exact `chapterThemeId`, sorted by
  `displayOrder` with deterministic tie-breaks, and retain `themeStepId`,
  `stepNo`, `focus`, `correspondence`, and display-order metadata.
- The existing Presentation validator returns a detached, frozen model.

The probe makes no judgment, evidence-strength, Scripture interpretation,
publication, authenticity, lineage, or acceptance claim.

## Compatibility disclosure

| Classification | Fields |
|---|---|
| PROJECTED | Formula expression/identity; Dataset identity/code/title; Revision identity/number; Chapter ID/sequence/title/short label/display order; Step ID/Chapter ownership/number/display order/focus/correspondence; identity status |
| INTENTIONALLY_OUT_OF_SCOPE | Member and Member-content presentation, Chapter/Step Member presentation, Anchors, Transitions, and Notes |
| UNSUPPORTED | Revision and parent-Chapter relationships; Step-member source/observation/`ReferenceKind`; opaque `*Specific` and formula-specific payloads |
| SEMANTIC_CONFLICT | Research status/confidence, questions, counterevidence, and publication status are not projected as judgment, evidence strength, Scripture interpretation, or formal publication |

Unknown Step-member `ReferenceKind` strings are not projected or coerced to
`NONE`. The accepted Core validator leaves this value unclassified, so this
probe only establishes that it is preserved in normalized input and omitted
from the shared presentation.

This result does not establish full Future Theme Chain compatibility. In
particular, no claim is made for omitted field families, a real source, or
production source-selection behavior.

## Acceptance gates

| Gate | Result |
|---|---|
| GATE-P01 UNIT-C Fixture Validity | PASS |
| GATE-P02 Chapter Projection | PASS |
| GATE-P03 Step Projection | PASS |
| GATE-P04 Identity Preservation | PASS |
| GATE-P05 Ordering Determinism | PASS |
| GATE-P06 Future Source Fidelity | PASS |
| GATE-P07 Unsupported Field Disclosure | PASS |
| GATE-P08 Shared UI Rendering | PASS |
| GATE-P09 Reviewed Regression | PASS |
| GATE-P10 Asset Isolation | PASS |

## Validation boundary

The committed evidence is limited to the two new focused tests, existing
`presentationAdapters.test.ts`, and `npx tsc -b --pretty false`. No full
Vitest run, historical normalizer, Shadow Comparator, SQLite/manifest/ledger
generation, browser-wide UI test, or repository-wide asset hash was run.
Production UI wiring, Future Reader implementation, Formula Workspace
integration, formal Publication, cutover, and historical asset changes remain
out of scope and unauthorized by this feasibility probe.
