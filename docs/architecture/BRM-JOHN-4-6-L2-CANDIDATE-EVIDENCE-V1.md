# BRM John 4-6 L2 Candidate Evidence V1

## 1. Status

The John 4-6 native CUVS L2 candidate batch has been revised according to the
Owner `REQUEST_REVISIONS` decision. All output is candidate-only and awaits final
Owner review. No candidate is production-approved.

## 2. Owner authorization and review state

- SOURCE_OWNER: OWNER
- SOURCE_REVIEWER: OWNER
- SOURCE_REVIEW_SCOPE: source identity, exact chapter/Verse coverage, boundary
  revisions and candidate Record IDs
- AUTHORIZATION: L2 candidate generation and bounded revision only
- OWNER_DECISION: REQUEST_REVISIONS
- OWNER_REVIEW_STATUS: REVISIONS_APPLIED_AWAITING_FINAL_REVIEW
- L2_APPROVAL: NO
- L3_GENERATION: NO
- L3_APPROVAL: NO
- APPROVED_PACKAGE_PUBLICATION: NO
- PRODUCTION_REGISTRATION: NO

## 3. Explicit non-authorizations

No final L2 approval, L3 relationship or hotspot, approved-analysis package,
production registration, default-registry entry, UI exposure, KJV native
package or CUVS-to-KJV rule is authorized.

## 4. Baseline

- Candidate-generation commit: `78e20910182162637704698a6bd9a0e9e8e6a007`
- Strict candidate-identity follow-up:
  `5fe2a82b6a11fb0c8f5ccc90146f902efc4f5b02`
- Revision work begins from HEAD:
  `5fe2a82b6a11fb0c8f5ccc90146f902efc4f5b02`
- Source bytes and frozen John 1-3 assets are unchanged.
- The Owner-supplied
  `local-input/john-4-6-readiness-pack/` is preserved untracked.

## 5. Source authority

- Work code: CUVS
- OSIS book: John
- Source path: `local-input/bible/sources/CUVS/CUVS.txt`
- Source SHA-256:
  `55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3`
- Source byte length: 3159350
- Source bytes modified: NO
- John 4: 54 verses
- John 5: 47 verses
- John 6: 71 verses

## 6. Revised boundary matrix

### John 4: 6 Steps

1. 1-3
2. 4-15
3. 16-26
4. 27-38
5. 39-42
6. 43-54

### John 5: 5 Steps

1. 1-9
2. 10-15
3. 16-18
4. 19-30
5. 31-47

### John 6: 8 Steps

1. 1-15
2. 16-21
3. 22-27
4. 28-40
5. 41-51
6. 52-59
7. 60-66
8. 67-71

Exact coverage is contiguous, non-overlapping and complete. The revised total
is 19 Steps.

## 7. Observation changes

Accepted unchanged boundaries preserve their existing source summaries and
relation observations.

- John 4:39-42 is isolated as Samaritan belief arising from the woman's
  testimony and direct hearing of Jesus.
- John 4:43-54 is isolated as the Galilee return, official son's request,
  belief in Jesus' word, restored son and household belief.
- John 5:1-9 ends after the explicit Sabbath notice and covers the Bethesda
  setting, question, healing and walking only.
- John 5:10-15 covers the Sabbath carrying dispute, identity question, later
  temple encounter, sin warning and identification of Jesus.
- John 6:28-40 ends at the will of the Father and resurrection promise.
- John 6:41-51 covers the dispute over heavenly origin, Father's drawing and
  teaching, eternal life and life of the world.
- John 6:52-59 covers eating flesh and blood, abiding and eternal life, and
  ends with the synagogue location.
- John 6:60-66 covers difficult teaching, offense, Spirit and life,
  unbelief and disciples turning back.
- John 6:67-71 covers Peter's confession and Judas's identification without
  further split.

## 8. Candidate artifact hashes

- `john-4.l2.candidate.json`: SHA-256
  `c41b8ff42c86cb4e2cf48decd541c448a44f40f07743ab534d78eb78f039ebb4`,
  21948 bytes
- `john-5.l2.candidate.json`: SHA-256
  `40a1b90370ba674b8044a521a7fe4a37aa9ec70bf4df4e22f405d4be5f40b930`,
  18895 bytes
- `john-6.l2.candidate.json`: SHA-256
  `1680417ff211031c79b1462eb2769dca5eaf24f108a68cdb47a626ea8843c6d4`,
  28521 bytes
- `l2-candidate-manifest.json`: SHA-256
  `f926af02ab6e9edab2f764479a929d17a588f26062d16c547064752dbe3b2f46`,
  3405 bytes

## 9. Record-ID mapping

For accepted unchanged ranges, accepted candidate observations and Record IDs
remain unchanged.

| Chapter | Old range / ID | New range / ID | Reason |
|---|---|---|---|
| 4 | 39-54 / `sha256:847a769fe1419923e71814fd0316296a0acdcb553fa887932b579b68dbb4e8ec` | 39-42 / `sha256:140f8fc6ffd7808746343454bb72166c2474f0d963752c2171c628d454da18a2` | OWNER_BOUNDARY_REVISION |
| 4 | 39-54 / `sha256:847a769fe1419923e71814fd0316296a0acdcb553fa887932b579b68dbb4e8ec` | 43-54 / `sha256:56c82a70efc0225c321c27f314c753233994a52221810b6d108c7c9f129d99a8` | OWNER_BOUNDARY_REVISION |
| 5 | 1-15 / `sha256:c24a72bc1b1795ede527c041c0f7a240169509ec6f9df53801d4aad97ddb5def` | 1-9 / `sha256:98c5a1d9fa37e1a676c94dd0eb908c67f828bda0601a6075a7c3e9728188659e` | OWNER_BOUNDARY_REVISION |
| 5 | 1-15 / `sha256:c24a72bc1b1795ede527c041c0f7a240169509ec6f9df53801d4aad97ddb5def` | 10-15 / `sha256:e4c95a23179a265a7922f30afed136cdddd6d5f55f2afc70cc16cfe4a99d5ed3` | OWNER_BOUNDARY_REVISION |
| 5 | 16-18 / `sha256:b49f7730f22b5e2b9dda29df2d2f04074a78ee08250bcfba2096a29c3f8f2151` | 16-18 / `sha256:b509c3bd72b78e08105530852ef2ec33bb0ebe55454fc9588d8d8fc918eb5010` | OWNER_RENUMBERING_AFTER_BOUNDARY_SPLIT |
| 5 | 19-30 / `sha256:1d3176080daa06efa3a563c19ae73a3637b80eb6b3040b0b7116c06cf3cf7477` | 19-30 / `sha256:43b20e16c8eb0dd3c1bf32653f05696d381e67abd8b08920ecfe2f8af6a20fba` | OWNER_RENUMBERING_AFTER_BOUNDARY_SPLIT |
| 5 | 31-47 / `sha256:1b8380dd126d96cc442b32b9155637a826fbcb4d32245b24887d16b90c5e271b` | 31-47 / `sha256:68676ea381865e78ac0348df3100459965e59c6eacc9af7b470bdcee5dfe073f` | OWNER_RENUMBERING_AFTER_BOUNDARY_SPLIT |
| 6 | 28-59 / `sha256:8b90bf8f84f00ed50a5d240825d8c6e674ccf5068e3ccca7823ea9c3a65841f0` | 28-40 / `sha256:6c3b138135f35881fefa4c310791b63dc91c8a6c2c7be5686fb4a010346630f5` | OWNER_BOUNDARY_REVISION |
| 6 | 28-59 / `sha256:8b90bf8f84f00ed50a5d240825d8c6e674ccf5068e3ccca7823ea9c3a65841f0` | 41-51 / `sha256:ef8edba80dd7563ca7e250f333d60cb7a2bf4801323217850414158d4e95565f` | OWNER_BOUNDARY_REVISION |
| 6 | 28-59 / `sha256:8b90bf8f84f00ed50a5d240825d8c6e674ccf5068e3ccca7823ea9c3a65841f0` | 52-59 / `sha256:71fbef08fc194b99cb7e21dc7a265cce2d66716c5591fbe04662fb2d22c29984` | OWNER_BOUNDARY_REVISION |
| 6 | 60-71 / `sha256:b017d695c09af8b343048e1a0acdcec64000f1ab53db17611c82706699793271` | 60-66 / `sha256:20c4a17aad2e476e34b854c0ab479526ede5118dbb0ba304bd071ead5fc9c2a1` | OWNER_BOUNDARY_REVISION |
| 6 | 60-71 / `sha256:b017d695c09af8b343048e1a0acdcec64000f1ab53db17611c82706699793271` | 67-71 / `sha256:d24a1d2c2becaad461b7e1fec5b3d808c3020548ecf0a4235235aceffbee2e2f` | OWNER_BOUNDARY_REVISION |

All 19 candidate Step IDs are unique. Frozen John 1-3 IDs are not collided.

## 10. Schema and deterministic validation

All three candidate envelopes pass `validateL2ObservationEnvelope`.
Repeat generation is byte-identical and saved-output strict checking passes.
The manifest matches regenerated artifact bytes and hashes.

## 11. Frozen John 1-3 and Ruth/KJV non-regression

The frozen John 1-3 assets and their seven check identities remain unchanged.
Ruth candidate/read paths and KJV boundaries remain unchanged. No KJV native
candidate or CUVS-to-KJV projection-rule change was created.

## 12. Production non-registration

The candidate manifest declares:

- `candidateStatus: NOT_APPROVED`
- `productionRegistrationAuthorized: false`
- `l3GenerationAuthorized: false`
- `userFacingProductExposureAuthorized: false`
- `ownerReviewStatus: PENDING_FINAL_OWNER_REVIEW`

No `src/main.tsx`, approved package, production registry or runtime composition
file was changed.

## 13. Findings

- Revised boundaries match the Owner's exact matrix.
- All revised observations are grounded in the exact CUVS Verse ranges.
- Record IDs changed deterministically where range or Step order changed.
- No stale revised range ID is preserved.
- No final L2 approval or later production state is implied.

## 14. Validation

- Required focused suite: 8 files, 79 tests passed.
- Candidate generator suite: 10 tests passed.
- Strict TypeScript: PASS.
- Production build: PASS.
- Complete suite rerun: 123 files passed, 4 skipped; 2594 tests passed,
  27 skipped.

## 15. Next decision

`OWNER_FINAL_REVIEW_JOHN_4_6_L2_REVISED_CANDIDATES`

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

NEXT_DECISION:
OWNER_FINAL_REVIEW_JOHN_4_6_L2_REVISED_CANDIDATES
