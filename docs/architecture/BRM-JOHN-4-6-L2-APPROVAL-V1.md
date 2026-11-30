# BRM John 4-6 L2 Approval V1

## 1. Status

L2_APPROVAL_STATUS:
APPROVED

## 2. Final Owner decision

OWNER_FINAL_DECISION:
APPROVE_REVISED_L2_BATCH

## 3. Reviewed commits

- Candidate generation:
  `78e20910182162637704698a6bd9a0e9e8e6a007`
- Strict identity follow-up:
  `5fe2a82b6a11fb0c8f5ccc90146f902efc4f5b02`
- Boundary revision / approval baseline:
  `7e085b62814c6deccfd87037e733baa2c188d6f5`

## 4. Source identity

- `local-input/bible/sources/CUVS/CUVS.txt`
- Byte length: `3159350`
- SHA-256:
  `55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3`
- Source modified: NO

## 5. Candidate artifact identities

- John 4: `c41b8ff42c86cb4e2cf48decd541c448a44f40f07743ab534d78eb78f039ebb4`
  (`john-4.l2.candidate.json`, 21948 bytes)
- John 5: `40a1b90370ba674b8044a521a7fe4a37aa9ec70bf4df4e22f405d4be5f40b930`
  (`john-5.l2.candidate.json`, 18895 bytes)
- John 6: `1680417ff211031c79b1462eb2769dca5eaf24f108a68cdb47a626ea8843c6d4`
  (`john-6.l2.candidate.json`, 28521 bytes)
- Candidate manifest:
  `f926af02ab6e9edab2f764479a929d17a588f26062d16c547064752dbe3b2f46`

## 6. Approved artifact identities

The exact identities are generated deterministically by
`npm run l2l3:john-4-6:l2-approve` and written to
`assets/l2-l3-pilot/john-4-6/`.

- John 4: `57278df1d4e95c8518073b3dc7f34832681b30b402412e6b9d494954465dddcd`
  (`john-4.l2.json`, 21692 bytes)
- John 5: `813bc89bc07db0397344b330e3c48ccd49316b4e64d5d7caa0f8069776dc977a`
  (`john-5.l2.json`, 18672 bytes)
- John 6: `8f2c3bdb065f1cd71f33d7cbab2091e16dab9e6f1c40bfce579ad7f44a964f76`
  (`john-6.l2.json`, 28199 bytes)
- Approval manifest:
  `80fb0c1fbe17e7e3c15a6970a98e0890a2ff7e9c840cad2512828ccdddba9d5e`
  (`l2-approval-manifest.json`, 3645 bytes)

## 7. Approved 19-Step matrix

- John 4: 1-3, 4-15, 16-26, 27-38, 39-42, 43-54
- John 5: 1-9, 10-15, 16-18, 19-30, 31-47
- John 6: 1-15, 16-21, 22-27, 28-40, 41-51, 52-59, 60-66, 67-71

## 8. Approved Record IDs

The approved artifact contains the 19 candidate Step Record IDs unchanged.
The approved manifest records them in deterministic chapter/Step order.

- `sha256:0f36e2b4cd4135186a86762250f6e34ed8fd7c8abaf87ab6edc75f5a77e82d25`
- `sha256:73aef9b8a39b017eb808117da811fe41fc85810bb68fe248a57dc3ec236fedb5`
- `sha256:68618de972788942cdb8e9293880ea7ccb0f278e712f7a8c7630c49fc683284b`
- `sha256:771b77126dfea4805fcaec02dc4c5885aecdb29d9d74b4eafe457e8d2469083d`
- `sha256:140f8fc6ffd7808746343454bb72166c2474f0d963752c2171c628d454da18a2`
- `sha256:56c82a70efc0225c321c27f314c753233994a52221810b6d108c7c9f129d99a8`
- `sha256:98c5a1d9fa37e1a676c94dd0eb908c67f828bda0601a6075a7c3e9728188659e`
- `sha256:e4c95a23179a265a7922f30afed136cdddd6d5f55f2afc70cc16cfe4a99d5ed3`
- `sha256:b509c3bd72b78e08105530852ef2ec33bb0ebe55454fc9588d8d8fc918eb5010`
- `sha256:43b20e16c8eb0dd3c1bf32653f05696d381e67abd8b08920ecfe2f8af6a20fba`
- `sha256:68676ea381865e78ac0348df3100459965e59c6eacc9af7b470bdcee5dfe073f`
- `sha256:ed0cb90a4224862e5c232f2785e57274502e7b4bc326445941c48fd3b080d7a6`
- `sha256:65687c987f39ae9be4f16f9b921789696fe8987e1c95c548c66563c6f3b12cce`
- `sha256:0c3aa8db032c436cf512a9c92b8b29f47ae26c9d47c89587c219fd452ddfe62b`
- `sha256:6c3b138135f35881fefa4c310791b63dc91c8a6c2c7be5686fb4a010346630f5`
- `sha256:ef8edba80dd7563ca7e250f333d60cb7a2bf4801323217850414158d4e95565f`
- `sha256:71fbef08fc194b99cb7e21dc7a265cce2d66716c5591fbe04662fb2d22c29984`
- `sha256:20c4a17aad2e476e34b854c0ab479526ede5118dbb0ba304bd071ead5fc9c2a1`
- `sha256:d24a1d2c2becaad461b7e1fec5b3d808c3020548ecf0a4235235aceffbee2e2f`

## 9. L2 approval manifest

`assets/l2-l3-pilot/john-4-6/l2-approval-manifest.json` records the Owner
decision, approved package candidate identity, source and artifact identities,
chapter counts, ordered approved Record IDs, equality status and L3/product
authorization flags.

The retained candidate `project_id`, transformer version, ruleset version and
historical generator self-check text are intentionally preserved as generation
provenance. They do not replace the signed approval state. The authoritative
approval state is `l2-approval-manifest.json` together with
`candidateStatus: APPROVED_AS_L2`, `ownerReviewStatus/reviewStatus: APPROVED`,
and `l2Approved: true`. The candidate artifacts and their historical
provenance fields are not rewritten for naming cleanup.

## 10. Schema validation

SCHEMA_VALIDATION:
PASS

All three approved Chapter envelopes validate through
`validateL2ObservationEnvelope`.

## 11. Deterministic generation/check

CANDIDATE_TO_APPROVED_SEMANTIC_EQUALITY:
PASS

REPEAT_RUN_IDENTITY:
PASS

The approval generator performs no source or candidate regeneration. It copies
the frozen candidate semantics and changes only approval-state metadata.

## 12. Frozen verification

JOHN_1_3_FROZEN_INPUTS_UNCHANGED:
YES

`npm run l2l3:john-slice-b:check` remains the authority for the frozen John
1-3 assets. The approved John 4-6 set has no Record-ID collision with John
1-3.

## 13. Ruth and KJV non-regression

Ruth assets remain unchanged. No KJV native package or CUVS-to-KJV projection
rule was changed.

## 14. Production non-registration

No approved-analysis package, production registry entry, loader or
`src/main.tsx` change was added for John 4-6.

## 15. Tests and commands

Focused approval tests cover matrix, coverage, schema, ID preservation,
manifest identities, repeat runs and mutation/missing-file rejection.

## 16. Remaining limitations

This gate approves native CUVS L2 observations only. It does not generate or
approve L3 relationships, register a product package or expose a production
loader.

## 17. Next decision

NEXT_DECISION:
OWNER_AUTHORIZE_JOHN_4_6_L3_CANDIDATE_GENERATION

L2_APPROVAL_STATUS:
APPROVED

OWNER_FINAL_DECISION:
APPROVE_REVISED_L2_BATCH

PACKAGE_CANDIDATE_ID:
brm.analysis.cuvs.john.4-6

CONTRACT_VERSION:
V1

NATIVE_SCOPE:
CUVS / John / Chapters 4-6

APPROVED_STEP_COUNT:
19

JOHN_4_APPROVED_STEP_COUNT:
6

JOHN_5_APPROVED_STEP_COUNT:
5

JOHN_6_APPROVED_STEP_COUNT:
8

SOURCE_MODIFIED:
NO

CANDIDATE_TO_APPROVED_SEMANTIC_EQUALITY:
PASS

SCHEMA_VALIDATION:
PASS

REPEAT_RUN_IDENTITY:
PASS

JOHN_1_3_FROZEN_INPUTS_UNCHANGED:
YES

L2_APPROVED:
YES

L3_GENERATION_AUTHORIZED:
NO

PRODUCTION_REGISTRATION_AUTHORIZED:
NO
