# Independent Review Task: L2 Extraction for CUVS John 1–3

## Independence requirement

Run this review in a fresh execution context. Do not rely on the Extraction Agent's reasoning. Treat its artifacts and report as claims to be checked.

## Inputs

Read:

1. `docs/pilots/active/l2-l3-john-1-3/owner-task-manifest.json`
2. the repository-tracked frozen L2 Contract;
3. the exact authorized source artifact;
4. all L2 artifacts produced for John 1–3;
5. `l2-extraction-report.md`.

Verify the source artifact SHA-256 against the Owner manifest before review.

## Reviewer authority

The reviewer may inspect and report. The reviewer must not:

- edit the extracted L2 artifacts;
- repair records in place;
- approve on behalf of the Owner;
- start L3;
- introduce new observations or meanings;
- perform Direction, six-chain, four-mirror, or AEI analysis.

## Required review checks

Check:

- exact scope: CUVS John 1–3 only;
- schema conformity;
- record identities and deterministic serialization;
- Chapter and Step order;
- source-range traceability;
- raw-observation fidelity;
- provenance completeness;
- issue-code correctness;
- omissions and duplicate records;
- unreported source material;
- interpretation leakage;
- any L3-like relational or theological assertion;
- any use of evidence outside the approved source;
- any indication that the extraction crossed its stage boundary.

For every finding, identify:

```text
FINDING_ID
SEVERITY
CHAPTER
STEP_OR_RECORD_ID
FIELD
SOURCE_LOCATION
DESCRIPTION
REQUIRED_DISPOSITION
```

## Verdict

Return exactly one:

```text
PASS_FOR_OWNER_GATE
REVIEW_REQUIRED
FAIL_RETURN_TO_L2_EXTRACTION
```

`PASS_FOR_OWNER_GATE` does not itself authorize L3. Only the Owner's approval manifest can do that.

## Output

Create `l2-independent-review.md` from the supplied template.

Do not create or sign the approval manifest.

## Required final response

```text
L2_REVIEW_STATUS:
PASS_FOR_OWNER_GATE | REVIEW_REQUIRED | FAIL_RETURN_TO_L2_EXTRACTION

SOURCE_IDENTITY:
PASS | FAIL

SCHEMA:
PASS | FAIL

IDENTITY:
PASS | FAIL

ORDER:
PASS | FAIL

TRACEABILITY:
PASS | FAIL

RAW_OBSERVATION_FIDELITY:
PASS | REVIEW_REQUIRED | FAIL

PROVENANCE:
PASS | FAIL

INTERPRETATION_LEAKAGE_COUNT:
<number>

UNAPPROVED_EVIDENCE_COUNT:
<number>

OPEN_BLOCKERS:
<number>

OWNER_GATE_READY:
YES | NO

L3_STARTED:
NO
```
