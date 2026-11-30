# BRM John 4-6 L2 Owner Review V1

## 1. Review status

OWNER_REVIEW_STATUS:
REVISIONS_APPLIED_AWAITING_FINAL_REVIEW

## 2. Owner decision

OWNER_DECISION:
REQUEST_REVISIONS

The revised candidate batch preserves accepted boundaries and observations,
applies the four requested revisions, and remains candidate-only.

## 3. Reviewed candidate commits

- Candidate generation: `78e20910182162637704698a6bd9a0e9e8e6a007`
- Strict candidate identity follow-up:
  `5fe2a82b6a11fb0c8f5ccc90146f902efc4f5b02`

## 4. Accepted methodology

The existing John L2 candidate method is accepted. Candidate output uses the
native CUVS repository model, existing L2 observation envelope, deterministic
RFC 8785 identity serialization and SHA-256 Record IDs.

## 5. Accepted source identity

- `local-input/bible/sources/CUVS/CUVS.txt`
- SHA-256:
  `55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3`
- Byte length: 3159350

## 6. Original 14-Step matrix

- John 4: 1-3, 4-15, 16-26, 27-38, 39-54
- John 5: 1-15, 16-18, 19-30, 31-47
- John 6: 1-15, 16-21, 22-27, 28-59, 60-71

## 7. Accepted original Steps

Accepted unchanged:

- John 4: 1-3, 4-15, 16-26, 27-38
- John 5: 16-18, 19-30, 31-47
- John 6: 1-15, 16-21, 22-27

Their Verse boundaries and observation content are preserved. John 5 Steps
16-18, 19-30 and 31-47 change step order metadata and therefore deterministic
Record IDs after the first boundary split.

## 8. Four requested revisions

- John 4:39-54 replaced by 39-42 and 43-54
- John 5:1-15 replaced by 1-9 and 10-15
- John 6:28-59 replaced by 28-40, 41-51 and 52-59
- John 6:60-71 replaced by 60-66 and 67-71

## 9. Revised 19-Step matrix

- John 4:
  1-3, 4-15, 16-26, 27-38, 39-42, 43-54
- John 5:
  1-9, 10-15, 16-18, 19-30, 31-47
- John 6:
  1-15, 16-21, 22-27, 28-40, 41-51, 52-59, 60-66, 67-71

## 10. Observation summaries

- John 4:39-42 closes Samaritan belief; 43-54 separately closes the official
  son's narrative and household belief.
- John 5:1-9 ends at the explicit Sabbath notice after Bethesda healing;
  10-15 covers the Sabbath dispute and later encounter.
- John 6:28-40 covers the God's-work question and bread of life through
  resurrection promise.
- John 6:41-51 covers heavenly-origin dispute, Father's drawing and teaching,
  eternal life and the bread given for the world.
- John 6:52-59 covers eating flesh and blood through the synagogue statement.
- John 6:60-66 covers difficult teaching and turning back.
- John 6:67-71 covers Peter's confession and Judas's identification.

## 11. Old-to-new Record-ID mapping

| Old range / ID | New range / ID | Reason |
|---|---|---|
| John 4 39-54 / `sha256:847a769fe1419923e71814fd0316296a0acdcb553fa887932b579b68dbb4e8ec` | 39-42 / `sha256:140f8fc6ffd7808746343454bb72166c2474f0d963752c2171c628d454da18a2` | OWNER_BOUNDARY_REVISION |
| John 4 39-54 / `sha256:847a769fe1419923e71814fd0316296a0acdcb553fa887932b579b68dbb4e8ec` | 43-54 / `sha256:56c82a70efc0225c321c27f314c753233994a52221810b6d108c7c9f129d99a8` | OWNER_BOUNDARY_REVISION |
| John 5 1-15 / `sha256:c24a72bc1b1795ede527c041c0f7a240169509ec6f9df53801d4aad97ddb5def` | 1-9 / `sha256:98c5a1d9fa37e1a676c94dd0eb908c67f828bda0601a6075a7c3e9728188659e` | OWNER_BOUNDARY_REVISION |
| John 5 1-15 / `sha256:c24a72bc1b1795ede527c041c0f7a240169509ec6f9df53801d4aad97ddb5def` | 10-15 / `sha256:e4c95a23179a265a7922f30afed136cdddd6d5f55f2afc70cc16cfe4a99d5ed3` | OWNER_BOUNDARY_REVISION |
| John 5 16-18 / `sha256:b49f7730f22b5e2b9dda29df2d2f04074a78ee08250bcfba2096a29c3f8f2151` | 16-18 / `sha256:b509c3bd72b78e08105530852ef2ec33bb0ebe55454fc9588d8d8fc918eb5010` | OWNER_RENUMBERING_AFTER_BOUNDARY_SPLIT |
| John 5 19-30 / `sha256:1d3176080daa06efa3a563c19ae73a3637b80eb6b3040b0b7116c06cf3cf7477` | 19-30 / `sha256:43b20e16c8eb0dd3c1bf32653f05696d381e67abd8b08920ecfe2f8af6a20fba` | OWNER_RENUMBERING_AFTER_BOUNDARY_SPLIT |
| John 5 31-47 / `sha256:1b8380dd126d96cc442b32b9155637a826fbcb4d32245b24887d16b90c5e271b` | 31-47 / `sha256:68676ea381865e78ac0348df3100459965e59c6eacc9af7b470bdcee5dfe073f` | OWNER_RENUMBERING_AFTER_BOUNDARY_SPLIT |
| John 6 28-59 / `sha256:8b90bf8f84f00ed50a5d240825d8c6e674ccf5068e3ccca7823ea9c3a65841f0` | 28-40 / `sha256:6c3b138135f35881fefa4c310791b63dc91c8a6c2c7be5686fb4a010346630f5` | OWNER_BOUNDARY_REVISION |
| John 6 28-59 / `sha256:8b90bf8f84f00ed50a5d240825d8c6e674ccf5068e3ccca7823ea9c3a65841f0` | 41-51 / `sha256:ef8edba80dd7563ca7e250f333d60cb7a2bf4801323217850414158d4e95565f` | OWNER_BOUNDARY_REVISION |
| John 6 28-59 / `sha256:8b90bf8f84f00ed50a5d240825d8c6e674ccf5068e3ccca7823ea9c3a65841f0` | 52-59 / `sha256:71fbef08fc194b99cb7e21dc7a265cce2d66716c5591fbe04662fb2d22c29984` | OWNER_BOUNDARY_REVISION |
| John 6 60-71 / `sha256:b017d695c09af8b343048e1a0acdcec64000f1ab53db17611c82706699793271` | 60-66 / `sha256:20c4a17aad2e476e34b854c0ab479526ede5118dbb0ba304bd071ead5fc9c2a1` | OWNER_BOUNDARY_REVISION |
| John 6 60-71 / `sha256:b017d695c09af8b343048e1a0acdcec64000f1ab53db17611c82706699793271` | 67-71 / `sha256:d24a1d2c2becaad461b7e1fec5b3d808c3020548ecf0a4235235aceffbee2e2f` | OWNER_BOUNDARY_REVISION |

## 12. Artifact hash changes

- John 4: `2421415ea60e595bb543ab1bc873a2678c42fb47f0d78dc87a93d667a3f607e0` -> `c41b8ff42c86cb4e2cf48decd541c448a44f40f07743ab534d78eb78f039ebb4`
- John 5: `711c7515e0654de8363ed51973c726ad4daf41111efe4680092431185c84ed98` -> `40a1b90370ba674b8044a521a7fe4a37aa9ec70bf4df4e22f405d4be5f40b930`
- John 6: `512206a4c0145702adab4620fe79dc4247d2cf7aef62158ef9028f6a2f001f51` -> `1680417ff211031c79b1462eb2769dca5eaf24f108a68cdb47a626ea8843c6d4`

## 13. Manifest hash change

Before revision:
`f02928b4961f92641acc6aabf8ab92b90c4cfdec2453ce9557c710ddba8e5a5f`

Revised manifest:
`f926af02ab6e9edab2f764479a929d17a588f26062d16c547064752dbe3b2f46`

## 14. Schema validation

All three revised L2 envelopes pass `validateL2ObservationEnvelope`.

## 15. Repeat-run proof

Repeated generation and strict saved-output checking produce byte-identical
candidate artifacts and a matching manifest.

## 16. Frozen John 1-3 proof

`npm run l2l3:john-slice-b:check` remains the frozen John 1-3 gate.

## 17. Ruth and KJV non-regression

Ruth remains unchanged. No KJV native asset or CUVS-to-KJV projection rule was
changed.

## 18. Production non-registration

No approved package, registry, production browser composition or
`src/main.tsx` change was made.

## 19. Findings

- The complete revised matrix is exact and contiguous.
- All 19 Record IDs are unique and collision-free with John 1-3.
- Candidate-only status and review state remain explicit.

## 20. Validation

- Required focused suite: 8 files, 79 tests passed.
- Strict TypeScript: PASS.
- Production build: PASS.
- Complete suite rerun: 123 files passed, 4 skipped; 2594 tests passed,
  27 skipped.

## 21. Remaining Owner decisions

The remaining decision is whether to give final L2 batch approval.

## 22. Next decision

NEXT_DECISION:
OWNER_FINAL_REVIEW_JOHN_4_6_L2_REVISED_CANDIDATES

OWNER_REVIEW_STATUS:
REVISIONS_APPLIED_AWAITING_FINAL_REVIEW

OWNER_DECISION:
REQUEST_REVISIONS

ORIGINAL_CANDIDATE_STEP_COUNT:
14

REVISED_CANDIDATE_STEP_COUNT:
19

JOHN_4_REVISED_STEP_COUNT:
6

JOHN_5_REVISED_STEP_COUNT:
5

JOHN_6_REVISED_STEP_COUNT:
8

L2_APPROVED:
NO

L3_GENERATION_AUTHORIZED:
NO

PRODUCTION_REGISTRATION_AUTHORIZED:
NO

## 23. Final Owner decision

OWNER_REVIEW_STATUS:
APPROVED

OWNER_DECISION:
APPROVE_REVISED_L2_BATCH

OWNER_FINAL_DECISION:
APPROVE_REVISED_L2_BATCH

The final Owner approves the complete revised 19-Step native CUVS John 4-6
L2 batch. The approved Step boundaries and observation content are frozen
exactly as reviewed; no boundary or semantic revision is authorized by this
approval.

L2_APPROVED:
YES

L3_GENERATION_AUTHORIZED:
NO

PRODUCTION_REGISTRATION_AUTHORIZED:
NO

USER_FACING_PRODUCT_EXPOSURE_AUTHORIZED:
NO

NEXT_DECISION:
OWNER_AUTHORIZE_JOHN_4_6_L3_CANDIDATE_GENERATION
