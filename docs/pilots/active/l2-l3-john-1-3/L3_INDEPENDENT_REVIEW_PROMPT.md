# Independent L3 Review: CUVS John 1–3

Run in a fresh execution context.

## Inputs

Read the L3 task manifest, approved L2 manifest, all approved L2 artifacts, governing L3 contract and patch, all generated L3 artifacts, and `l3-extraction-report.md`.

## Review

Independently verify:

- approved L2 identity and immutability;
- exact John 1–3 scope;
- L3 schema and required fields;
- legal enums and relation types;
- semantic identity rules;
- every L3 claim is supported by cited L2 record IDs;
- no omitted or duplicated records unless the contract explicitly permits aggregation;
- no external evidence;
- no Direction, source-chain, six-chain, four-mirror or AEI leakage;
- extraction report accuracy.

Do not edit L2 or L3 artifacts. Record findings only in `l3-independent-review.md` using the supplied template.

Verdict must be exactly one:

- `PASS_FOR_OWNER_GATE`
- `REVIEW_REQUIRED`
- `FAIL_RETURN_TO_L3_EXTRACTION`

A pass does not authorize AEI, Direction or any later stage.

Run only directly relevant focused L3 checks. Commit only the review report:

`review: independently verify John 1-3 L3 extraction`
