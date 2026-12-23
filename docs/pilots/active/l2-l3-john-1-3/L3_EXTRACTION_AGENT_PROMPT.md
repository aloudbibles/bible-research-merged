# BRM L3 Extraction: CUVS John 1–3

## Objective

Use only the Owner-approved L2 artifacts to produce Contract-conformant L3 relational-semantic artifacts for John 1–3.

## Start checks

1. Require a clean worktree.
2. Read and verify `l2-approval-manifest.json`.
3. Confirm `status = APPROVED_FOR_L3_INPUT`, 3 artifacts and 16 records.
4. Recalculate all approved L2 hashes automatically.
5. Resolve the repository-tracked BRM L3 v0.6.1 Complete contract and applicable Revision 1 patch.
6. Fill the actual approval-manifest and L3-contract hashes into `l3-task-manifest.json`, save it, reopen it and continue without asking the Owner to calculate values.

Stop if an approved L2 hash differs or if the governing L3 contract cannot be identified uniquely.

## Authorized interpretation boundary

L3 may derive only the relational-semantic fields permitted by the governing L3 contract, grounded in the approved L2 records.

For every L3 assertion, preserve explicit traceability to the supporting L2 Chapter/Step record ID.

Do not create:

- Direction judgments;
- source-chain conclusions;
- six-chain or four-mirror classifications;
- AEI relevance or scoring;
- external-evidence claims;
- theological conclusions outside the L3 contract;
- modifications to L2 artifacts.

Do not import expectations from `约翰福音对齐方法.md` or other downstream methodology documents.

## Outputs

Create a clear `l3-output/` directory under this Pilot folder. Use the exact artifact structure required by the repository L3 contract. Also create `l3-extraction-report.md` from the supplied template.

## Validation

Run only directly applicable L3 schema/contract, enum, required-field, identity, traceability and focused L3 checks. Do not run the full product test suite or production build.

## Commit and stop

Commit only the L3 task manifest updates, L3 outputs and extraction report:

`pilot: complete John 1-3 L3 extraction`

Then stop. Do not perform the independent review in the same context and do not begin AEI or Direction work.

## Final status

Return:

- L3_EXTRACTION_STATUS
- APPROVED_L2_INPUT_VERIFIED
- L3_CONTRACT
- OUTPUT_FILES
- OUTPUT_RECORD_COUNTS
- L2_TRACEABILITY
- VALIDATION_RESULT
- ISSUE_COUNT
- L2_ARTIFACTS_MODIFIED
- AEI_STARTED
- DIRECTION_OUTPUT_CREATED
- COMMIT
- WORKTREE_STATUS
