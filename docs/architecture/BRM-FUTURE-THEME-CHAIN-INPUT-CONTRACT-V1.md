# BRM Future Theme Chain Unified Input Contract V1

## Status

Core-only implementation contract for future formulas `n+644` and `n+737`.
This contract does not add UI, persistence, readers, import execution, schema
changes, or governance behavior.

## Envelope

```json
{
  "format": "BRMFutureThemeChainInput",
  "version": 1,
  "formula": {
    "id": "formula-translation-n-plus-644",
    "expression": "n+644",
    "title": "Optional title",
    "summary": "Optional summary",
    "formulaSpecific": {}
  },
  "dataset": {
    "datasetId": "dataset:example",
    "datasetCode": "EXAMPLE",
    "title": "Example"
  },
  "revision": {
    "revisionId": "revision:example:1",
    "revisionNumber": 1,
    "parentRevisionId": null,
    "supersedesRevisionId": null
  },
  "members": [],
  "chapterMembers": [],
  "chapters": [],
  "steps": [],
  "stepMembers": [],
  "anchors": [],
  "transitions": [],
  "notes": [],
  "nPlus644": {}
}
```

`n+755` is not authorized and must be rejected.
`n+755` must not use `nPlus755` or any other formula-specific extension.
`n+755` must not use `formula-translation-n-plus-755`.
`n+755` may not appear in a valid JSON example or as an authorized Formula ID.
`n+755` is prohibited in validation, while `nPlus755` is also prohibited.
`n+644` uses `formula-translation-n-plus-644` and may use `nPlus644`.
`n+737` uses `formula-translation-n-plus-737` and may use `nPlus737`.
Formula-specific fields are preserved under
`formulaSpecific`, `nPlus644`, `nPlus737`, and entity-level `*Specific` fields
where present.

## Validation

The validator returns structured issues with `code`, `message`, `entityKind`,
`entityId`, and `path`. Identity fields must be present and unique. Formula
identity must match its expression. Members, Chapters, Steps, Step Members,
Anchors, Transitions, and Notes must have valid parent references.

Revision and Chapter parent relationships must be acyclic. Cross-Revision
links must refer to a supplied Revision. A dataset or Chapter Note is retained:
a null `chapterThemeId` is dataset scope; a Chapter ID is Chapter scope.

Anchors require canonical Work/Book/Chapter coordinates. `bookCode` must name
a canonical Bible book and Chapter numbers must be within that book. Reversed
Chapter or Verse ranges are invalid.

The existing nested Prepared-model shape is accepted: Chapter `memberContent`
and `steps`, Step `memberContent`, and Step Member `anchors` may supply
relationships. The normalizer adds their parent IDs into the unified flat
representation.

## Determinism

`normalizeFutureThemeChainInputV1` validates first, then freezes and orders
the model deterministically. `serializeCanonicalFutureThemeChainInputV1`
canonicalizes object keys and arrays and returns stable JSON suitable for
byte comparison.
