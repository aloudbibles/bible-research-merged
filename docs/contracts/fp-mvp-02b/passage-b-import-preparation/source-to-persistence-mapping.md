# Passage B SOURCE-to-PREPARED mapping

The complete [matrix](source-to-persistence-mapping.json) uses only the governing
classifications: EXACT_COPY, MECHANICAL_FORMAT_CONVERSION,
EXPLICITLY_ABSENT_IN_SOURCE, OPTIONAL_NOT_APPLICABLE and UNMAPPABLE.
Identity/provenance/compatibility attributes are separate, not extra categories.

## Coverage

| Analyst | Matrix rows | Steps | Historical Resolutions | Typed Resolutions | Extension Resolutions | Proposals |
|---|---:|---:|---:|---:|---:|---:|
| GROK | 791 | 5 | 25 | 25 | 0 | 0 |
| MY | 927 | 5 | 28 | 25 | 3 | 2 |
| Total | 1718 | 10 | 53 | 50 | 3 | 2 |

| Classification | Rows |
|---|---:|
| EXACT_COPY | 1157 |
| MECHANICAL_FORMAT_CONVERSION | 489 |
| EXPLICITLY_ABSENT_IN_SOURCE | 20 |
| OPTIONAL_NOT_APPLICABLE | 52 |
| UNMAPPABLE | 0 |

Blocking rows: 0. Required unmappable fields: NONE. Historical information loss: NONE.
The SOURCE inventory has 329 GROK and 386 MY entries, including named fields,
Resolution domains, historical headings, complete section prose and document
bindings. An independent whole-SOURCE label scan checks all explicit named-field
occurrences, including recovery metadata, summaries and escalation diagnostics.

## Mechanical conversion rules

- Field values are direct SOURCE slices. Only surrounding Markdown/list delimiters
  and boundary whitespace are removed when extracting ordinary field values;
  internal wording, punctuation, case and Unicode are not normalized.
- Every row gives the SOURCE path, line, exact literal value, and an end-exclusive
  UTF16_CODE_UNIT span in UTF-8-decoded SOURCE text. These are text offsets, not
  claims about raw-byte offset identity. File identity remains raw-byte SHA-256.
- Each fixture target is a JSON Pointer with its exact expected value. Every
  prepared field is covered by a direct or explicitly documented aggregate row.
- `none` and `(none)` selections become null, while exact original tokens remain
  in `resolution.extension.historicalFields`. D2's historical no-selection token
  is NONE. No selected Concept is invented.
- Authored comma-separated alternative lists become ordered arrays. GROK's
  `(none in seed closer than seeking-to-harm)` becomes an empty alternative list;
  its entire qualifying phrase remains in historicalFields, not discarded.
- YES/NO pressure becomes true/false; unchanged pressure strings remain separately
  available. Diagnostic NO/none strings remain strings, not absent values.
- Historical Relation remains one Resolution. START/THEN selects ORDERING;
  a REL_ selection selects SEMANTIC_RELATION. Original domain wording and
  alternatives remain, without inventing another Relation/Ordering record.
- Human Passage wording becomes Core OSIS `1Sam` with the exact chapter/verse
  tuple. Original display label and every analyst-specific Step range remain.
- Snapshot identity is split mechanically into code and version. The complete
  recovered Seed Markdown is copied exactly, including provenance limitations.
- Namespaced caller identities and preparation timestamps have explicit
  preparation authority. Original Step/proposal IDs remain in historical fields;
  timestamps do not claim historical generation time.
- Historical Artifact identity, summary lists, findings, usability, escalation
  diagnostics and recovery metadata remain explicit fields/sections in the first
  Step's `extension.artifactEvidence`, including exact complete recovered SOURCE.

## MY multiplicity reconstruction

Follow `step.extension.historicalResolutionOrder` in sourceOrder. Resolve each
identity from typed `step.resolutions` or from the complete records in
`extension.additionalHistoricalResolutions`. Compare complete Resolution payloads,
historical domain labels, all original fields and source ordinals.

| Step | SOURCE ACTION ordinals | Typed slot | Extension preservation |
|---|---|---|---|
| B2 | 2: ACT_WITHHOLD; 3: ACT_PROTECT | ordinal 2 | complete ordinal 3 |
| B3 | 2: ACT_SPEAK; 3: ACT_WITHHOLD | ordinal 2 | complete ordinal 3 |
| B4 | 2: ACT_SPEAK acknowledgment; 3: ACT_REQUEST proposal | ordinal 3 | complete ordinal 2 |

B4's typed placement retains normal proposal persistence; it establishes no
historical primary ACTION, semantic superiority or arbitration preference.
The explicit [coordinator representation decision](README.md#same-field-historical-multiplicity)
is separate from historical analyst evidence. All three additional records are
ordinary-valid; none receives D2 or escapes required proposal/typed contracts.
Their payload and reconstruction metadata must survive later persistence/reopen
as complete supported extension content, not extra relational Resolution rows.

## D2 and non-SOURCE provenance

MY B1 uses only the exact accepted D2 approval. Its reason, observations, summary,
range, uncertainty, textual anchor, loss, Added Premise, forced-fit warning and
pressure values are SOURCE-bound. The compatibility command mirrors that actual
candidate; the command itself confers no receipt authority.

CUVS comes from the current coordinator attestation. zh-Hans is a preparation
mapping decision. Neither is attributed to GROK/MY SOURCE. Version/hash are
explicitly unknown. The [witness record](README.md#witness-attestation-and-mapping)
claims no original bytes or historical witness authentication.

The AUD-001 remediation adds 13 leaf mappings per analyst (26 total) for
`/draft/steps/0/extension/witnessProvenance`, increasing the original 1692 rows to
1718 without changing any earlier row or historical named-field inventory.
Work/language values, authority, basis and false analyst-metadata flags use
MECHANICAL_FORMAT_CONVERSION with separate COORDINATOR_ATTESTED or
PREPARATION_MAPPING_DECISION authority, never EXACT_COPY from analyst SOURCE.
Null version/hash and explicit NOT_ESTABLISHED historical/byte/authentication
statuses use EXPLICITLY_ABSENT_IN_SOURCE with EXPLICIT_UNKNOWN authority.
Every new leaf has its exact target value and non-SOURCE provenance disposition.

ACT_REQUEST and ACT_PROMISE remain complete PROPOSED, unadopted proposals with
their original analyst association and evidence. No arbitration output replaces
either analyst or supplies a third Artifact.

## Later comparison

Check every literal SOURCE span against sourceValue, then apply its conversionRule
and compare the fixture target and any rawEvidenceTarget. Check preparation
authority rows separately, never as recovered historical values.

Future isolated acceptance compares canonical Core-validated drafts with the
complete `suppliedArtifact`; compares resolved shared entities by semantic
identity and all supported content/extensions; and compares the complete loaded
resolved representation before export against its fresh-instance reopened value.
The [46 assertions](expected-acceptance-assertions.json) retain exact B2/B3/B4
ACTION multiplicity and source order across both load and reopen, and add
WITNESS-PROV-01 through 08 with literal authority/absence payloads and precise
per-analyst prepared/supplied/resolved/fresh-instance comparison procedures.
Those assertions have NOT been executed.
