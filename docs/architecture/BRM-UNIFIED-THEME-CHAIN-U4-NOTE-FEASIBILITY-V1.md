# BRM Unified Theme Chain U4 Note Presentation Feasibility V1

## Result

**UNIT-U4-C2: NOTE_COMPATIBILITY_PARTIAL - FEASIBILITY ONLY**

A synthetic Future Theme Chain fixture with Chapter-scoped and Dataset-scoped
Notes is projected through the existing `ThemeChainPresentationModel` and
rendered through `SharedThemeChainResearchView` in isolated focused tests.
The probe extends only the existing Future presentation adapter. It does not
implement a Future Reader, production UI wiring, Note editing or persistence.

## Synthetic fixture

- Formula: `n+644`
- Formula ID: `formula-translation-n-plus-644`
- Dataset ID: `dataset:synthetic-u34`
- Revision ID: `revision:synthetic-u34:1`
- Chapters: 2
- Steps: 4
- Members: 2
- Notes: 3
- Identity status: `SYNTHETIC_TEST_DATA`

The synthetic Notes are:

- `note:chapter-a`, Chapter Alpha, `METHOD`
- `note:chapter-b`, Chapter Beta, `DISPLAY_GUIDANCE`
- `note:dataset-c`, Dataset scope, `LIMITATION`

Input Note order is intentionally different from the deterministic presentation
order.

## Projection

- `noteId` is retained in the presentation disclosure identity and explicit
  `Note ID` metadata.
- `chapterThemeId === null` remains Dataset scope.
- A non-null `chapterThemeId` attaches only to the matching Chapter
  navigation item.
- `noteType`, `title`, `content` and `displayOrder` are preserved verbatim as
  presentation text.
- Notes are ordered by positive `displayOrder`, then `noteId` using
  byte-oriented string comparison. This is deterministic order, not proof of
  authored display intent.
- Dataset Notes are projected as root disclosures and remain visible during
  Chapter selection.
- Chapter Notes are projected as Chapter disclosures and do not leak across
  Chapter selection.
- `noteSpecific` remains opaque and is not rendered or interpreted.
- Unknown Chapters and duplicate Note IDs are rejected.
- Future provenance remains `FUTURE`, with the Formula, Dataset and Revision
  identities and `SYNTHETIC_TEST_DATA`.

## Existing contract reuse

The existing model already has:

- root `ThemeChainDisclosurePresentation[]`
- Chapter `ThemeChainDisclosurePresentation[]`
- explicit disclosure `id`, title, structured body and provenance

No change was made to `ThemeChainPresentationModel`,
`validateThemeChainPresentation`, or `SharedThemeChainResearchView`. Chapter
and Dataset scope remain distinct because Dataset Notes live in root
disclosures while Chapter Notes live in the matching navigation item
disclosures.

## Limitation

`datasetNotes` is treated by the existing normalizer as the fallback Notes
source when `notes` is absent. The UNIT-C fixture in this probe uses an
explicit `notes` array for mixed Chapter/Dataset ownership and uses
`datasetNotes` as a valid Dataset-only fallback. Existing normalizer behavior
does not merge both arrays when both are present; that is outside this bounded
unit and is not silently repaired.

This probe establishes presentation compatibility for the supported Note
fields, not authored provenance, publication status or full Future Theme Chain
compatibility.

## Unsupported disclosure

The Future compatibility disclosure now classifies Note coverage as
PROJECTED and limits Notes to:

- identity;
- scope;
- type;
- title;
- content;
- display order;
- existing Future provenance.

The following remain intentionally out of scope:

- Note editing;
- Note persistence;
- production Reader or Formula Workspace integration;
- publication or verification claims;
- interpretation of `noteSpecific`.
