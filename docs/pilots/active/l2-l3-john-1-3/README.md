# BRM L2 → L3 Staged Extraction Pilot: John 1–3

## Pilot status

- **Work:** CUVS
- **Book:** John
- **Chapters:** 1–3
- **Current authorized stage:** `L2_EXTRACTION`
- **L2 independent review:** mandatory
- **Owner Gate 1:** `APPROVED_FOR_L3_INPUT`
- **Automatic L2 → L3 handoff:** not authorized
- **L3 extraction:** not yet authorized
- **AEI execution:** not yet authorized
- **Direction / six-chain / four-mirror:** not authorized

## Governing inputs

The Owner task and source identity are defined by:

- `owner-task-manifest.json` (already prepared separately)
- `BRM_L2_Observation_Contract_v0.2.1_Complete.md` in its repository-tracked location

The task manifest is authoritative for Work, Book, Chapters, source artifact, source hash, and authorized stage.

## Required staged workflow

1. Run the L2 Extraction Agent using `L2_EXTRACTION_AGENT_PROMPT.md`.
2. The Extraction Agent produces L2 artifacts and an extraction report, then stops.
3. Start a fresh execution context.
4. Run the independent reviewer using `L2_INDEPENDENT_REVIEW_PROMPT.md`.
5. The reviewer produces `l2-independent-review.md` and does not edit the extracted artifacts.
6. Owner reviews the report.
7. Only after approval, instantiate `l2-approval-manifest.template.json` as the signed approval manifest.
8. L3 remains prohibited until the approval manifest status is `APPROVED_FOR_L3_INPUT`.

## L2 boundary

For this Pilot, L2 may preserve and structure observations, identities, source ranges, order, provenance, and explicit issues permitted by the L2 Contract.

L2 must not produce:

- relational semantics;
- theological interpretation;
- “source chain” analysis;
- AEI relevance;
- Direction;
- six-chain classification;
- four-mirror classification;
- L3 objects or conclusions.

John 1–3 is only the Owner-selected passage scope at L2.

## Evidence acquisition

- Only the source artifact authorized by `owner-task-manifest.json` may be used.
- External evidence acquisition is prohibited.
- A source mismatch, missing source, or SHA-256 mismatch is a stop condition.
- Anything requiring interpretation rather than Contract-authorized observation must be preserved as an issue or review item, not silently completed.

## Files in this folder

- `owner-task-manifest.json` — Owner scope and input authority, already prepared.
- `L2_EXTRACTION_AGENT_PROMPT.md` — extraction execution instructions.
- `L2_INDEPENDENT_REVIEW_PROMPT.md` — fresh-context review instructions.
- `l2-extraction-report-template.md` — extraction report template.
- `l2-independent-review-template.md` — independent review template.
- `l2-approval-manifest.template.json` — Owner Gate 1 template; not an approval by itself.

## Success condition for the current stage

The Extraction Agent must end with:

```text
L2_EXTRACTION_STATUS: READY_FOR_INDEPENDENT_REVIEW
L3_STARTED: NO
```
