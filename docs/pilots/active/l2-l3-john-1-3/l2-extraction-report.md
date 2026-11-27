# L2 Extraction Report: CUVS John 1–3

## Run identity

- Pilot ID: BRM-L2-L3-JOHN-1-3-PILOT-01
- Baseline HEAD: 9dff3a4db9ba9256e6de66de2734cd4f57960848
- Branch: master
- Run date/time: 2026-11-27T14:05:44.655Z
- Extraction context identifier: Copilot SDK extraction execution

## Authority

- Owner task manifest: `owner-task-manifest.json`
- L2 Contract: `brm.l2.observation.v0.2.1`
- Contract version: `brm.l2.observation.v0.2.1`
- Authorized stage: L2_EXTRACTION_ONLY

## Input validation

- Work code: CUVS
- Book: John
- Chapters: 1–3
- Source artifact: `local-input/fingerprint-provisioning/fp-provisioning-06/artifacts/FP-PROVISIONING-06-GROK-GENERATION-MAT001-REV022-V05R.txt`
- Expected SHA-256: 07d7dbf819dc59581147600d62bf248b6a1cfdb89b1d4ae2f61502ee9ee2ad81
- Actual SHA-256: 07d7dbf819dc59581147600d62bf248b6a1cfdb89b1d4ae2f61502ee9ee2ad81
- Source identity result: PASS

## Output inventory

| Chapter | Output file | Record count | Validation |
|---|---|---:|---|
| 1 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-1.l2.json` | 7 | PASS |
| 2 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-2.l2.json` | 4 | PASS |
| 3 | `docs/pilots/active/l2-l3-john-1-3/l2-output/john-3.l2.json` | 5 | PASS |

**Total records:** 16

## Validation summary

- Schema validation: PASS
- Record ID validation: PASS
- Canonical serialization: PASS
- Chapter order: PRESERVED
- Step order: PRESERVED
- Source-range traceability: PASS
- Raw-observation fidelity: PASS
- Provenance completeness: PASS
- Duplicate detection: PASS
- Omission detection: PASS

## Boundary compliance

- L3 semantics created: 0
- External evidence acquired: 0
- AEI relevance created: 0
- Direction output: 0
- Six-chain output: 0
- Four-mirror output: 0
- L3 started: NO

## Issue log

| Issue ID | Severity | Chapter | Step / Record ID | Field | Source location | Description | Required review |
|---|---|---:|---|---|---|---|---|
| None | - | - | - | - | - | - | - |

## Review-required items

- Independent L2 review required; no Owner approval is recorded.

## Final status

```text
L2_EXTRACTION_STATUS:
READY_FOR_INDEPENDENT_REVIEW

VALIDATION_RESULT:
PASS

ISSUE_COUNT:
0

REMAINING_BLOCKERS:
NONE
```
