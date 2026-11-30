# BRM John 4-6 L2 Candidate Evidence V1

## 1. Status

The John 4-6 native CUVS L2 candidate batch is complete and ready for owner
review only. No candidate record is approved and no L3, production package or
browser registration is authorized.

## 2. Owner authorization

- SOURCE_OWNER: OWNER
- SOURCE_REVIEWER: OWNER
- SOURCE_REVIEW_SCOPE: source identity, chapter and verse coverage, and
  candidate-generation scope
- AUTHORIZATION: L2 candidate generation only
- NORMALIZATION_POLICY: READ_ONLY_NO_SOURCE_MODIFICATION
- L2_APPROVAL: NO
- L3_GENERATION: NO
- L3_APPROVAL: NO
- APPROVED_PACKAGE_PUBLICATION: NO
- PRODUCTION_REGISTRATION: NO
- KJV_NATIVE_PACKAGE: NO
- NEW_PROJECTION_RULES: NO

## 3. Explicit non-authorizations

No L2 approval, L3 relationship or hotspot, approved-analysis package,
production registration, default-registry entry, UI exposure, KJV native
package or CUVS-to-KJV rule is authorized by this task.

## 4. Baseline

- GENERATION_BASELINE_HEAD: `1e4611645bd7b5743b53398e2669b0c8df141405`
- CANDIDATE_GENERATION_COMMIT: `78e20910182162637704698a6bd9a0e9e8e6a007`
- This follow-up does not amend or regenerate semantic candidate boundaries.
- Tracked baseline: package and documentation worktree was clean
- Staged baseline: clean
- Retained untracked owner inputs:
  `local-input/john-4-6-readiness-pack/`

The recent history includes the accepted John 1-3 registration closeout,
exactly-once package publication follow-up, chapter-range package readiness
implementation and its contract follow-up.

## 5. Frozen John 1-3 verification

`npm run l2l3:john-slice-b:check` passed with
`JOHN_SLICE_B_CHECK_PASS`.

Frozen browser identities remain:

- john-1: `8e1bf6b66b1a77e8a539699eafd960f8e64ea1d02e5f03c013e366bd91fbc1ae`
- john-2: `f503fc93ce4080acf4088565b13ae8f81dc803d76f725d12429cbcbdaf78a9ae`
- john-3: `9d823e02a931ba8442a31e3bf0489ced591fbd75cd4cae83988786fd9f0b55c3`
- L2 approval manifest:
  `224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6`
- John 1-3 L3:
  `2c75fb366ed2d9d193d0c61a7ab13371685fc184d12bc980a1e3326eeb57bc5d`
- L3 approval manifest:
  `5b570a7b1314eeb0d9542aff3834b746f0e086ecba9d7dc2c39be27abe650bc6`
- approved package manifest:
  `72ae84fd5c422b325b0054bad38045bdc463dd267b043cc87dc8dbed2be0951e`

No frozen John 1-3 asset or manifest was modified.

## 6. Source authority

The source was traced through the development Bible-library manifest and
repository runtime:

- library manifest: `local-input/bible/bibles.manifest.json`
- library SQLite: `local-input/bible/bibles.sqlite`
- CUVS source directory: `local-input/bible/sources/CUVS/`
- repository source: `local-input/bible/sources/CUVS/CUVS.txt`
- model: `AloudBiblesRepository` with `SqliteAloudBiblesRepositorySource` and
  `AloudBiblesReader`

The CUVS work was loaded through the repository and all John 4-6 Verse rows
were read and byte/character offset cross-checked.

## 7. Source identity

- Work code: CUVS
- Work name: 圣经和合本
- OSIS book: John
- source path: `local-input/bible/sources/CUVS/CUVS.txt`
- byte length: 3159350
- SHA-256:
  `55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3`
- library SQLite byte length: 2580480
- library SQLite SHA-256:
  `a7019fe9d34cf8b61047be0d7808c4a3e30b7b4545cd07764f9b53209193416f`
- manifest identity SHA-256:
  `a4eaa6137b06483194fb3e58e69f6b6a7509061eb105d172670ec2dbc3ae2921`
- John 4: 54 verses, first 1, final 54
- John 5: 47 verses, first 1, final 47
- John 6: 71 verses, first 1, final 71
- source bytes modified: NO

## 8. Method and generator trace

The accepted method is
[约翰福音对齐方法.md](../methods/约翰福音对齐方法.md). It requires fixed
address and question, source-ordered observations, continuity and counterevidence
review, and no invented theological relation.

The implementation reuses:

- L2 contract `brm.l2.observation.v0.2.1`
- raw L2 identity recipes
- RFC 8785/JCS identity serialization
- SHA-256 Record-ID calculation
- `validateL2ObservationEnvelope`
- canonical 1-based Step order
- complete/NOT_ASSESSED pressure representation

Generator:

- path: `scripts/l2l3/generateJohn46Candidates.ts`
- version: `BRM-JOHN-4-6-CANDIDATE-V1`

## 9. Candidate output paths

- `assets/l2-l3-pilot/john-4-6-candidate/john-4.l2.candidate.json`
- `assets/l2-l3-pilot/john-4-6-candidate/john-5.l2.candidate.json`
- `assets/l2-l3-pilot/john-4-6-candidate/john-6.l2.candidate.json`
- `assets/l2-l3-pilot/john-4-6-candidate/l2-candidate-manifest.json`

## 10. Chapter 4 source coverage

Chapter 4 covers verses 1-54 exactly once.

- Step 1: 1-3
- Step 2: 4-15
- Step 3: 16-26
- Step 4: 27-38
- Step 5: 39-54

## 11. Chapter 5 source coverage

Chapter 5 covers verses 1-47 exactly once.

- Step 1: 1-15
- Step 2: 16-18
- Step 3: 19-30
- Step 4: 31-47

## 12. Chapter 6 source coverage

Chapter 6 covers verses 1-71 exactly once.

- Step 1: 1-15
- Step 2: 16-21
- Step 3: 22-27
- Step 4: 28-59
- Step 5: 60-71

## 13. Step inventory by chapter

| Chapter | Step | Verse range | Short observation summary |
|---|---:|---|---|
| 4 | 1 | 1-3 | Jesus departs Judea; the text limits the baptizing to disciples |
| 4 | 2 | 4-15 | Well-side encounter introduces living water |
| 4 | 3 | 16-26 | Marriage facts, worship and Messiah identity are discussed |
| 4 | 4 | 27-38 | The woman's witness and Jesus' food/harvest teaching follow |
| 4 | 5 | 39-54 | Samaritan belief and the official son's healing conclude the chapter |
| 5 | 1 | 1-15 | The Bethesda invalid is healed and Sabbath carrying begins dispute |
| 5 | 2 | 16-18 | Sabbath action and Jesus' Father language intensify opposition |
| 5 | 3 | 19-30 | The Son's life-giving and judgment authority is declared |
| 5 | 4 | 31-47 | Witnesses and Moses' testimony are placed against unbelief |
| 6 | 1 | 1-15 | Bread is multiplied and the crowd seeks to make Jesus king |
| 6 | 2 | 16-21 | The disciples encounter Jesus on the sea |
| 6 | 3 | 22-27 | The crowd seeks Jesus and is directed toward enduring food |
| 6 | 4 | 28-59 | Jesus teaches belief and life through the bread of life |
| 6 | 5 | 60-71 | Some disciples depart; Peter remains and Judas is identified |

## 14. Candidate Record IDs

All 14 Step Record IDs are listed in the candidate manifest and are also
embedded in the chapter artifacts. Chapter totals are 5/4/5.

| Chapter | Step | Verse range | Candidate Record ID | Review result | Reviewer note |
|---|---:|---|---|---|---|
| 4 | 1 | 1-3 | sha256:0f36e2b4cd4135186a86762250f6e34ed8fd7c8abaf87ab6edc75f5a77e82d25 | PENDING | |
| 4 | 2 | 4-15 | sha256:73aef9b8a39b017eb808117da811fe41fc85810bb68fe248a57dc3ec236fedb5 | PENDING | |
| 4 | 3 | 16-26 | sha256:68618de972788942cdb8e9293880ea7ccb0f278e712f7a8c7630c49fc683284b | PENDING | |
| 4 | 4 | 27-38 | sha256:771b77126dfea4805fcaec02dc4c5885aecdb29d9d74b4eafe457e8d2469083d | PENDING | |
| 4 | 5 | 39-54 | sha256:847a769fe1419923e71814fd0316296a0acdcb553fa887932b579b68dbb4e8ec | PENDING | Samaritan belief and official's son boundary requires review |
| 5 | 1 | 1-15 | sha256:c24a72bc1b1795ede527c041c0f7a240169509ec6f9df53801d4aad97ddb5def | PENDING | Healing, Sabbath dispute and later encounter requires review |
| 5 | 2 | 16-18 | sha256:b49f7730f22b5e2b9dda29df2d2f04074a78ee08250bcfba2096a29c3f8f2151 | PENDING | |
| 5 | 3 | 19-30 | sha256:1d3176080daa06efa3a563c19ae73a3637b80eb6b3040b0b7116c06cf3cf7477 | PENDING | |
| 5 | 4 | 31-47 | sha256:1b8380dd126d96cc442b32b9155637a826fbcb4d32245b24887d16b90c5e271b | PENDING | |
| 6 | 1 | 1-15 | sha256:ed0cb90a4224862e5c232f2785e57274502e7b4bc326445941c48fd3b080d7a6 | PENDING | |
| 6 | 2 | 16-21 | sha256:65687c987f39ae9be4f16f9b921789696fe8987e1c95c548c66563c6f3b12cce | PENDING | |
| 6 | 3 | 22-27 | sha256:0c3aa8db032c436cf512a9c92b8b29f47ae26c9d47c89587c219fd452ddfe62b | PENDING | |
| 6 | 4 | 28-59 | sha256:8b90bf8f84f00ed50a5d240825d8c6e674ccf5068e3ccca7823ea9c3a65841f0 | PENDING | Boundary granularity requires review |
| 6 | 5 | 60-71 | sha256:b017d695c09af8b343048e1a0acdcec64000f1ab53db17611c82706699793271 | PENDING | Retreat/confession/Judas boundary requires review |

Four ranges are deliberately marked for owner attention:

- John 4:39-54: Samaritan belief and the official's son's healing are combined
- John 5:1-15: healing, Sabbath dispute and the later encounter are combined
- John 6:28-59: whether this long discourse should be subdivided
- John 6:60-71: whether retreat, Peter's confession and Judas' identity should
  be separately subdivided

## 15. Observations requiring owner attention

The candidate set explicitly records no theological conclusion beyond
source-observable actions and states. Owners should review boundary choices,
especially the John 4:39-54, John 5:1-15, John 6:28-59 and John 6:60-71 ranges.

## 16. Ambiguities or unresolved findings

No authoritative source ambiguity was found. Narrative-boundary granularity
remains a review decision. No unverified L2 claim is represented as approved.

## 17. Schema validation

All three candidate envelopes pass
`validateL2ObservationEnvelope`; candidate JSON files use L2 contract
`brm.l2.observation.v0.2.1`.

## 18. Deterministic repeat-run proof

The candidate generator was run twice, and candidate artifacts were also
checked separately against saved bytes.

- The pre-follow-up candidate-generation artifact hashes are retained below as
  historical baseline evidence:
  John 4 `0d77a81c8d1f73b6a0f52db0e12b724d2cefdd2dfa919abb3797d6dd49bb03d7`;
  manifest `d83ab6a13e7129f77e777fb801ca46dabe30b437f05225ec51fc908fb22320e3`.

The exact artifact hashes after the authorized owner-attention metadata correction are:

- John 4: `2421415ea60e595bb543ab1bc873a2678c42fb47f0d78dc87a93d667a3f607e0`
- John 5: `711c7515e0654de8363ed51973c726ad4daf41111efe4680092431185c84ed98`
- John 6: `512206a4c0145702adab4620fe79dc4247d2cf7aef62158ef9028f6a2f001f51`
- manifest: `f02928b4961f92641acc6aabf8ab92b90c4cfdec2453ce9557c710ddba8e5a5f`

The owner-attention metadata changes bytes only in John 4 and John 5. It does
not change any Step boundary or any Chapter/Step Record ID.

## 19. Candidate manifest

The manifest is
`assets/l2-l3-pilot/john-4-6-candidate/l2-candidate-manifest.json`.

It declares `ownerReviewStatus: PENDING`, `candidateStatus: NOT_APPROVED`,
`l3GenerationAuthorized: false`,
`productionRegistrationAuthorized: false`, and
`userFacingProductExposureAuthorized: false`.

## 20. John 1-3 collision check

The 14 candidate Step IDs are unique and none collides with the 16 frozen
John 1-3 Step IDs.

## 21. Ruth non-regression

The focused suite passed the existing Ruth browser pilot test and the existing
Ruth read-model tests remained in the full suite.

## 22. KJV boundary

No native KJV John package or candidate was created. No CUVS-to-John projection
rule was added or modified.

## 23. Tests and commands

The exact affected suite passed 8 test files / 74 tests.

Additional:

- candidate generator test: 1 file / 5 tests
- final complete suite: 123 files passed / 4 skipped; 2589 tests passed /
  27 skipped
- strict TypeScript: PASS
- production build: PASS
- candidate command: PASS
- frozen John command: PASS

## 24. Changed-file list

Authorized substantive changes:

- `scripts/l2l3/generateJohn46Candidates.ts`
- `tests/scripts/john46CandidateGenerator.test.ts`
- `package.json`
- `assets/l2-l3-pilot/john-4-6-candidate/john-4.l2.candidate.json`
- `assets/l2-l3-pilot/john-4-6-candidate/john-5.l2.candidate.json`
- `assets/l2-l3-pilot/john-4-6-candidate/john-6.l2.candidate.json`
- `assets/l2-l3-pilot/john-4-6-candidate/l2-candidate-manifest.json`
- `docs/architecture/BRM-JOHN-4-6-SOURCE-EVIDENCE-INVENTORY-V1.json`
- `docs/architecture/BRM-JOHN-4-6-L2-CANDIDATE-EVIDENCE-V1.md`

No `src/main.tsx`, production registry, approved John 1-3 asset, KJV asset or
projection guide was changed.

## 25. Rollback

Rollback the bounded implementation by removing only the five candidate
artifact/script/test/package additions and reverting the two documentation
updates. Do not alter John 1-3 assets or owner readiness-pack inputs.

## 26. Findings

- Candidate-only output is complete for chapters 4-6.
- All source verses 4:1-54, 5:1-47 and 6:1-71 are covered by contiguous ranges.
- Schema validation, repeat-run identity and collision checks pass.
- John 6:28-59 and John 6:60-71 are owner-review boundaries.
- No candidate is represented as approved.

## 27. Owner review instructions

Review every Step in order. Mark each result PENDING / ACCEPT / REVISE / REJECT
without changing the candidate files. Owner review decisions do not occur in
this task.

## 28. Next decision

The next owner decision is:

`OWNER_REVIEW_JOHN_4_6_L2_CANDIDATES`

L2_CANDIDATE_STATUS:
READY_FOR_OWNER_REVIEW

PACKAGE_CANDIDATE_ID:
brm.analysis.cuvs.john.4-6

CONTRACT_VERSION:
V1

NATIVE_SCOPE:
CUVS / John / Chapters 4-6

SOURCE_AUTHORITY:
OWNER_AUTHORIZED_FOR_CANDIDATE_GENERATION

SOURCE_MODIFIED:
NO

JOHN_1_3_FROZEN_INPUTS_UNCHANGED:
YES

CHAPTER_4_CANDIDATE_GENERATED:
YES

CHAPTER_5_CANDIDATE_GENERATED:
YES

CHAPTER_6_CANDIDATE_GENERATED:
YES

SCHEMA_VALIDATION:
PASS

REPEAT_RUN_BYTE_IDENTITY:
PASS

L2_APPROVED:
NO

L3_GENERATION_AUTHORIZED:
NO

PRODUCTION_REGISTRATION_AUTHORIZED:
NO

NEXT_DECISION:
OWNER_REVIEW_JOHN_4_6_L2_CANDIDATES
