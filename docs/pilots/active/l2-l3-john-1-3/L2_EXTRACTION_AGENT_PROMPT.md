# Agent Task: L2 Extraction for CUVS John 1–3

## Authority

Read and obey:

1. `docs/pilots/active/l2-l3-john-1-3/owner-task-manifest.json`
2. The repository-tracked `BRM_L2_Observation_Contract_v0.2.1_Complete.md`

The Owner task manifest controls Work, Book, Chapters, source artifact, source SHA-256, and authorized stage.

## Required start checks

Record:

```text
git rev-parse HEAD
git branch --show-current
git status --short --untracked-files=all
```

Verify:

- the worktree has no unrelated changes;
- the authorized source artifact exists;
- its SHA-256 equals the manifest value;
- Work is CUVS;
- Book is John;
- scope is exactly Chapters 1–3;
- the frozen L2 Contract is present.

If any check fails, stop with `RETURN_FOR_INPUT_REVIEW`.

## Authorized work

Produce Contract-conformant L2 observations for John 1–3 only.

Preserve:

- Chapter identity;
- Step identity and canonical local order;
- source order;
- source ranges;
- raw observations;
- required provenance;
- Contract-defined unknown, empty, ambiguous, or issue states;
- deterministic identities and canonical serialization where required.

Do not silently repair malformed or ambiguous source data. Emit a typed issue or review item according to the Contract.

## Prohibited work

Do not produce or begin:

- L3 relational semantics;
- theological interpretation;
- source-chain analysis;
- fixed-question evidence selection;
- AEI relevance;
- Direction;
- six-chain;
- four-mirror;
- automatic approval;
- automatic L3 handoff.

Do not use evidence outside the authorized source artifact.

## Outputs

Choose repository-appropriate output locations without changing the Owner's scope or authority decisions.

Produce:

1. one Contract-conformant L2 result per Chapter, or the exact package form required by the Contract;
2. `l2-extraction-report.md`, based on the supplied template;
3. a clear issue list with exact Chapter, Step/record identity, field, reason, and severity where applicable.

Do not create `l2-approval-manifest.json`. Owner approval is a later human gate.

## Validation

Run only the L2-focused validators, schema checks, identity checks, canonicalization checks, or focused tests that actually apply to the generated L2 artifacts.

Do not run unrelated product test suites or a production build.

At minimum report:

```text
SOURCE_IDENTITY: PASS | FAIL
SCHEMA_VALIDATION: PASS | FAIL
RECORD_ID_VALIDATION: PASS | FAIL
CHAPTER_ORDER: PRESERVED | FAIL
STEP_ORDER: PRESERVED | FAIL
SOURCE_RANGE_TRACEABILITY: PASS | FAIL
RAW_OBSERVATION_FIDELITY: PASS | REVIEW_REQUIRED | FAIL
PROVENANCE: COMPLETE | INCOMPLETE
L3_SEMANTICS_CREATED: 0
DIRECTION_OUTPUT: 0
```

## Stop conditions

Stop without starting L3 if:

- source identity is uncertain;
- source hash differs;
- Chapter or Step cannot be resolved;
- source order is ambiguous and cannot be represented;
- extraction would require interpretation;
- validation fails;
- the Contract lacks a representation needed for the source.

## Required final response

```text
L2_EXTRACTION_STATUS:
READY_FOR_INDEPENDENT_REVIEW | RETURN_FOR_INPUT_REVIEW | RETURN_FOR_NORMATIVE_REVIEW

BASELINE_HEAD:
<hash>

INPUT_SOURCE:
<path>

SOURCE_SHA256:
<hash>

CHAPTERS_PROCESSED:
<list>

OUTPUT_FILES:
<list>

RECORD_COUNTS:
<per chapter and total>

VALIDATION_RESULT:
PASS | REVIEW_REQUIRED | FAIL

ISSUE_COUNT:
<number>

REVIEW_REQUIRED:
YES | NO

L3_STARTED:
NO

REMAINING_BLOCKERS:
<list or NONE>
```
