# BRM L3 Pilot: CUVS John 1–3

## Current stage

- L2 input: approved by `l2-approval-manifest.json`
- Authorized stage after Owner activation: `L3_EXTRACTION_ONLY`
- Input scope: CUVS John 1–3
- Expected approved L2 inputs: 3 Chapter artifacts, 16 Step records
- L3 contract: repository-tracked BRM L3 v0.6.1 Complete plus Revision 1 patch, if the patch is governing
- Independent L3 review: required after extraction
- AEI, Direction, source-chain, six-chain and four-mirror output: not authorized

## Workflow

1. Agent completes `l3-task-manifest.json` automatically from the approved L2 manifest and repository contract identity.
2. Agent executes `L3_EXTRACTION_AGENT_PROMPT.md` and stops.
3. A fresh-context reviewer executes `L3_INDEPENDENT_REVIEW_PROMPT.md`.
4. Owner reviews the L3 result before any later stage.

Technical paths, hashes, byte lengths and record IDs are computed by the Agent. The Owner is not expected to fill them manually.
