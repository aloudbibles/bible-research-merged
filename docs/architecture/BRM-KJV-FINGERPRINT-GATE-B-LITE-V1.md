# KJV Fingerprint Gate B-lite Repository Harness V1

## Purpose and boundary

This Node-only, bounded harness selects two mechanically matched controls for
each of three supplied real KJV pairs, builds opaque blind packets, validates
external JSON responses, recomputes scores without real/decoy identity, freezes
the packet/response/score bytes, and then unblinds the frozen result.

It does not perform semantic Assessment, call an LLM or network, inspect
Scripture text, infer a hidden formula, or implement an 1189-Chapter Assessment
pipeline. External Agents perform the semantic work. The harness has no
production runtime import and writes generated artifacts only under
`local-output/fingerprint-assessment/gate-b-lite-v1/`.

The read path checks the native asset manifest and byte length, then uses the
existing SQLite Fingerprint repository over an in-memory copy. It does not hash,
write, copy, regenerate, or import the native SQLite. The reviewed manifest
SHA-256 is recorded as identity metadata; it is not recomputed during routine
preparation or validation.

## Experiment and exclusions

The fixed real pairs are:

| Packet | Anchor | Real target |
|---|---|---|
| P1 | 1 Kings 4 | Job 12 |
| P2 | Proverbs 11 | Leviticus 14 |
| P3 | Ezekiel 12 | 2 Thessalonians 2 |

Every anchor and real target, every target from Assessments A001-A006, and any
missing/invalid native KJV chapter is excluded from all decoy pools. The
exclusion artifact records every known exclusion reason. Each packet has one
real candidate and two distinct decoys.

## Profiles and selection

One private mechanical profile is generated for each canonical KJV chapter.
Profiles record canonical coordinates, Step count, distinct represented Verse
count, canonical serialized Fingerprint byte size, source-range span summary,
non-empty counts, and densities for persisted fields
`sourceSummary`, `actorObservation`, `actionObservation`, `targetObservation`,
`resultingStateObservation`, `relationOrderObservation`, `uncertainty`,
resolutions, and available controlled `discourseMode` /
`temporalOrientation` metadata.

No free-text classifier is used. Resource-transfer, collective-target,
leadership/administration, conditional-discourse, speech/claim, and
interpretation/response profile dimensions are recorded as
`UNSUPPORTED_PROFILE_DIMENSION`; they are not inferred from observations.

Matching uses symmetric relative differences. Starting constraints are:

- Steps: absolute difference at most 1, or relative difference at most 25%;
- represented Verse count: at most 30%;
- serialized size: at most 30%;
- non-empty field count: at most 25%;
- each listed representation-density field: at most 40%.

Two explicit bounded relaxations raise the respective relative thresholds to
35/40/40/35/50 percent, then 50/50/50/45/65 percent. Failure after level 2 is
explicit. Both decoys must satisfy these hard constraints against the Real
Target profile, which is the candidate-difficulty baseline. `DECOY_A` selects
the eligible candidate with minimum Real Target structural distance.
`DECOY_B` first uses the same Real Target hard constraints, then minimizes the
sum of its difficulty distance from the Real Target and its separate
anchor-confound distance. The latter is the mean absolute density difference
on the packet's frozen emphasis fields, measured against the Anchor profile.
The selection artifact identifies both references, each distance, the combined
score, and the relaxation level. Candidate identity is never a matching
feature; no canonical distance, Chapter-number arithmetic, Scripture text,
vocabulary, title, embedding, or LLM is used. A stable SHA-256 tie key makes
equal-score selection deterministic. A different seed preserves the selected
coordinates but can change opaque ID assignment and candidate order.

Decoys are controls, not proven unrelated Chapters. Their selection does not
establish relationship probability.

## Blind packet

The public packet contains the supplied KJV Step semantics and controlled
resolution observations needed for Assessment. Address-bearing `sourceRange`
metadata is replaced with opaque Step labels; persistence IDs, provenance
wrappers, chapter summaries/addresses, source filenames, extension payloads,
and Scripture text are not included. Candidate and Anchor Step IDs are opaque.
The packet validator searches the final serialized bytes for the private
chapter identity tokens and rejects a leak. Semantic fields are not rewritten
to conceal people, places, or within-chapter content.

The V1 candidate contract defines three primary families:

- `INV-CAND-001` —
  `STATE_OR_PERCEPTION_DISCRIMINATION_TO_DIVERGENT_OUTCOME`;
- `INV-CAND-002` —
  `RESOURCE_TRANSFER_OR_ALLOCATION_TO_MORAL_SOCIAL_OUTCOME`;
- `INV-CAND-003` —
  `HUMAN_CLAIM_OR_MISPERCEPTION_TO_AUTHORITATIVE_CORRECTION`.

Each has positive requirements and rejection conditions embedded in every
packet. `INV-CAND-004` and `INV-CAND-005` are secondary-only. Other
confound-prone findings must be classified `BACKGROUND_OR_CONFOUND_PRONE`.
Family-specific boolean checks are assessor attestations. The repository
validates their schema and exact Step references, but cannot independently
verify semantic truth from the finding prose.

Packets embed the same frozen response JSON Schema and Assessor prompt. The
prompt prohibits presumed relationships, identity inference, Scripture text,
formula reconstruction, history leakage, unequal methods, unsupported
evidence, and forced feature counts. The explicit default seed is
`gate-b-lite-v1-seed-001`; callers may supply `--seed=VALUE`.

## Response validation and scoring

Responses are strict JSON with exactly three candidate results, unique finding
IDs, packet/experiment identity, enumerated findings, non-empty structured
evidence, exact Anchor/Candidate Step IDs, integer reported counts and score,
an exact candidate ranking, and five boundary attestations. Unknown properties
including real/decoy labels are rejected.

The scorer accepts a packet, response, and response bytes only; it has no
private-map parameter or import. It preserves all finding content and
recomputes:

- one-sided: every finding whose dual-sided status is not `COMPLETE`;
- generic: every finding with `genericity = HIGH`;
- schema-common: every finding with `schemaCommonality = HIGH`;
- unsupported: every finding whose unsupported inference is not `NONE`;
- other counts: findings in their exact named classification/cost category;
- medium-specificity primary count: always zero in V1.

A primary must be a primary family, `PRIMARY_QUALIFYING`, HIGH specificity,
LOW/MEDIUM explanation cost, LOW genericity, LOW/MEDIUM schema commonality,
COMPLETE dual-sided status, no unsupported inference, exact non-empty evidence
on both sides, and all family-specific attestations true. A claimed primary
that fails is retained unchanged with exact downgrade reasons. At most two
qualifying findings per family per candidate contribute positive points,
selected by explanation cost, schema commonality, then stable `findingId`.

The score is exactly:

`4 * primary-high + 2 * primary-medium - 2 * one-sided - 2 * generic - 2 * schema-common - 3 * unsupported - high-explanation-cost`

The medium-primary term is mechanically zero. Reported counts, score, and
ranking are retained as differences and never trusted. Equal scores remain tied
in the recomputed ranking.

## Freeze and unblinding

Preparation writes a selection freeze binding the selection, exclusions,
private map, and all packets before any response exists. Conflicting existing
generated bytes are never overwritten. For each independent run set, response
validation and opaque scoring are Stage 1, score freeze is Stage 2, and
unblinding is Stage 3. Stages 1 and 2 have separate interfaces that cannot
read the private map. The Stage 2 manifest binds exactly the ordered packet
hashes, that run set's response hashes, scored-result hashes, runSetId, and
experimentId. Stage 3 requires successful validation, all three scored
artifacts, and a complete matching freeze before it reads the private map.
Unblinding verifies the unchanged mapping and selection before revealing
identities and does not rewrite Agent findings.

## Gate outcome

`PASS` requires at least two real first-place ranks, no real last-place rank,
two positive real-vs-best-decoy margins, primary findings for at least two
real pairs, no win based only on secondary/background findings, plausible
non-rejected resolved findings for each decoy, preserved UNRESOLVED handling,
all boundary attestations true, and valid frozen inputs.

`CONDITIONAL_PASS` is limited to exactly one real first-place rank when every
other explicit PASS condition holds. `FAIL_UNDERDETECTION` means fewer than
two real pairs have mechanically qualifying primary findings.
`FAIL_TRIVIAL_DECOYS` means a decoy has no non-rejected resolved finding;
such content is non-trivial analyzable content, not evidence of a plausible
relationship.
`FAIL_NO_DISCRIMINATION` means all three real-vs-best-decoy margins are exactly
zero. `CONDITIONAL_PASS` requires exactly one real pairwise `WIN`, two `TIE`s,
zero `LOSS`es, no real pair ranked last, mechanically qualifying primary
findings in at least two real pairs, and all other non-conflicting PASS checks
to hold; tied first-place ranks are not counted as outright wins. A declared
failed boundary attestation yields `FAIL_RUBRIC_LEAKAGE`. Other outcomes not
determined by the available mechanical evidence, including overgeneration,
yield `REVIEW_REQUIRED` with exact reasons rather than an invented failure
rule. `INVALID` represents an incomplete unblinded set.

## Limitations

Gate B-lite does not validate the hidden formula or establish relationship
probability. It uses no Scripture text. Repository code does not call an LLM;
external Agents perform semantic Assessment. The family-specific attestations
are not machine-verifiable semantic judgments. The harness does not scale to
1189 Chapter Assessments. Fingerprint or experiment failure has no effect on
Scripture runtime.

## Commands and validation

```text
npm run fingerprint:gate-b-lite:prepare
npm run fingerprint:gate-b-lite:prepare -- --seed=another-explicit-seed
npm run fingerprint:gate-b-lite:validate -- --run-set copilot
npm run fingerprint:gate-b-lite:score -- --run-set copilot
npm run fingerprint:gate-b-lite:freeze -- --run-set copilot
npm run fingerprint:gate-b-lite:unblind -- --run-set copilot
npm run fingerprint:gate-b-lite:validate -- --run-set grok
npm run fingerprint:gate-b-lite:score -- --run-set grok
npm run fingerprint:gate-b-lite:freeze -- --run-set grok
npm run fingerprint:gate-b-lite:unblind -- --run-set grok
npm run fingerprint:gate-b-lite:compare -- --runs copilot,grok
```

Preparation is idempotent for identical bytes and fails rather than overwrite
different generated or user-supplied artifacts. `validate`, `score`, `freeze`,
and `unblind` require an explicit run set. The run-set `validate` and `score`
commands use only public packet and response bytes. `score --run-set` reports
three supplied responses validated and false private-map-read flags, then
writes only the validation report and opaque scores. `freeze --run-set`
separately verifies and writes the aggregate freeze, reporting
`privateMappingReadForFreeze: false`.

Independent Copilot and Grok responses use the immutable filenames
`responses/copilot-p1.json` through `copilot-p3.json` and
`responses/grok-p1.json` through `grok-p3.json`. Run-set validation checks each
response against its corresponding public packet without reading the private
map. Scoring writes each run under `runs/<run-set>/` and does not create any
freeze. The independent freeze command rereads and verifies the validation,
packet, response, and scored bytes before writing
`runs/<run-set>/freeze/freeze-manifest.json`. Unblinding verifies the complete
run-set freeze before reading the private mapping. Conflicting existing run
artifacts are preserved and rejected rather than overwritten.

The comparison command reads only the two completed unblinded run results. It
reports packet-level agreement and disagreement without merging findings or producing a combined score or Gate
outcome. Generated score, freeze, unblind, and comparison files are disposable
outputs under `local-output/fingerprint-assessment/gate-b-lite-v1/runs/` and
`local-output/fingerprint-assessment/gate-b-lite-v1/comparison/`; they are not
source responses.
