# Passage A SOURCE-to-PREPARED mapping

Status: PREPARATION_COMPLETE; not independently reviewed and not persistence acceptance.

The complete field matrix is [source-to-persistence-mapping.json](source-to-persistence-mapping.json).
Each row contains analyst, SOURCE location/value, fixture JSON Pointer/target value,
exact governing classification, transformation/mechanical basis, information
preserved/not represented, extension requirement and blocking status.

## Coverage

GROK: 573 rows, 7 Steps, 35 Resolutions, 0 proposals.
MY: 664 rows, 8 Steps, 40 Resolutions, 1 proposal.
Total: 1237 rows; blocking rows: 0; UNMAPPABLE: 0.

Classification vocabulary is exactly Preparation Definition section 27:
EXACT_COPY, MECHANICAL_FORMAT_CONVERSION, EXPLICITLY_ABSENT_IN_SOURCE,
OPTIONAL_NOT_APPLICABLE, UNMAPPABLE. Product identity authority and compatibility
classification are separate attributes, not new mapping categories.

## Mechanical rules and fidelity

- Markdown field delimiter/list separators are syntax. Observation/reason/loss/
  premise/warning content is copied without paraphrase; explicit NONE/NO strings
  remain strings except where the target is explicitly Boolean or no-selection.
- Normal empty/NONE selectedConcept maps to null; empty/NONE alternatives maps
  to []; authored lists remain ordered. Original field spelling/value is retained.
- YES/NO pressure maps to true/false, with the original diagnostics retained.
- GROK S03 ACT_RETURN (intended) and ACT_SPEAK (planned) yield code references
  ACT_RETURN / ACT_SPEAK; exact qualified tokens remain in resolution extension,
  alongside unchanged observation/reason. This does not assert executed actions.
- Historical secondaryConcepts has no ordinary Core property: retain it exactly
  in resolution.extension.historicalFields.secondaryConcepts, including blank,
  NONE, or authored ordered text. Do not merge it into selected/alternative codes.
- Each historical Relation / Ordering Resolution remains ONE resolution: selected
  START/THEN maps to ORDERING; selected REL_ code maps to SEMANTIC_RELATION.
  Original combined domain, alternative list and relation/order observation remain.
  No second resolution is inferred; source intra-Step relation meanings remain.
- Missing Resolution textualAnchor is null, not a copy of Step sourceRange.
  MY proposal textualAnchor is separately present and copied.
- Artifact-wide prose, lists, summaries, diagnostics, influence assessment and
  freeze declaration are retained exactly in first Step extension.artifactEvidence.
  Individual Analysis Identity fields, recovered wrapper fields, raw observation
  fields, resolution fields and Step pressure/notes have explicit matrix rows.
- contractVersion references the recovered historical parent protocol document,
  not modern Method B V1.0 or authenticated original prompt bytes.
- createdAt values are actual preparation timestamps, not recovered generation
  timestamps. The frozen vocabulary definition contains the exact recovered
  snapshot Markdown, including its provenance limitations; freeze is of this
  preparation dependency and does not establish original standalone-file identity.

## Witness provenance

Historical evidence: Chinese Scripture text supplied by the user.
workCode CUVS: COORDINATOR_ATTESTED, not recovered analyst evidence.
languageCode zh-Hans: PREPARATION_MAPPING_DECISION, not historical analyst metadata.
sourceVersion/contentHash: null. No original bytes, translation file or historical
authentication inferred. Historical witness disposition remains
PARTIALLY_CLOSED_NONBLOCKING.

## MY S06

The field alone uses HISTORICAL_AMBIGUOUS_CARDINALITY_COMPATIBILITY and
HISTORICAL_AMBIGUITY_COMPATIBILITY_RESOLUTION. It retains historicalOutcome
AMBIGUOUS, historicalSelectedConcept NONE, historicalAlternatives [ROLE_CHILD],
exact SOURCE reason/information loss/addedPremise NONE/forcedFitWarning NO.
Ordinary modern ConceptResolution cardinality remains unchanged.
The serializable command is a candidate for the Core preparation helper, not
itself a branded write receipt. Preparation helper/validation does no SQLite write.

## Proposal and identity

MY S03 ACTION owns one ACT_RESOLVE_TO_ACT proposal with exact recovered definition,
evidence/boundaries and NOT_CHECKED second-passage status. It remains PROPOSED,
outside the recovered vocabulary. GROK's corresponding unresolved observation
remains independent. artifactKeys and step:/resolution:/proposal: row IDs are
PREPARATION_ASSIGNED_IDENTITY, never claims of historical IDs. Artifact/revision,
Passage/witness/vocabulary IDs remain repository-owned and are not pre-generated.
