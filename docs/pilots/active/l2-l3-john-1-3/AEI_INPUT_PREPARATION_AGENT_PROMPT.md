# AEI Input Preparation Only

Repository: `C:\Projects\bible-research-merged`

## Objective

Prepare and bind the exact approved inputs for `BRM AEI Real-Evidence Pilot 01: CUVS John 1–3`, then stop before AEI execution.

## Fixed address

```text
work_code: CUVS
book: John
chapters: [1, 2, 3]
```

## Fixed question

```text
这些章节中的证据如何表明生命、话语、权柄或行动的来源，以及人物如何回应这一来源？
```

Do not rewrite, broaden, narrow or optimize the question after inspecting evidence.

## Required work

1. Establish HEAD, branch and worktree status.
2. Accept this preparation package as authorized untracked content.
3. Read `l2-approval-manifest.json` and `l3-approval-manifest.json`.
4. Verify both manifests and all recorded artifact hashes automatically.
5. Import the exact approved L2 artifact identities and approved L3 package identity into `aei-input-manifest.json`.
6. Resolve the repository's frozen AEI v0.1 authority and any executable `aeiTypes.ts`/schema authority. Record actual paths and SHA-256 values.
7. Preserve `L3-JOHN-REVIEW-001` exactly as an accepted non-blocking upstream finding. Do not repair, delete or upgrade it.
8. Record the baseline HEAD and complete all `AUTO_*` technical fields.
9. Create `aei-input-preparation-report.md` from the supplied template.
10. Set manifest status to `READY_FOR_AEI_OWNER_GATE` and stop.

## Prohibited

Do not create `AlignmentEvidenceBundle`. Do not assess relevance, include/exclude evidence, calculate coverage, assess continuity, classify counterevidence, or determine AEI final status. Do not modify L2/L3 artifacts. Do not acquire external evidence. Do not create Direction, source-chain, six-chain, four-mirror or higher-correspondence output.

## Validation

Validate JSON, paths, hashes, fixed-address equality, fixed-question immutability, supported package versions, unique IDs and exact binding counts. Run no unrelated tests or build.

## Commit

Commit only the preparation package, completed `aei-input-manifest.json`, and `aei-input-preparation-report.md`:

`pilot: prepare John 1-3 AEI input`

## Final status

Return `AEI_INPUT_PREPARATION_STATUS`, bound L2/L3 counts and identities, AEI Contract identity, fixed address/question, `AEI_EXECUTION_STARTED: NO`, `ALIGNMENT_EVIDENCE_BUNDLE_CREATED: NO`, commit and clean worktree status.
