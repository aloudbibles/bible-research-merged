# BRM John 4-6 L3 Candidate Evidence V1

## 1. Status

L3_CANDIDATE_STATUS:
READY_FOR_OWNER_REVIEW

## 1A. Candidate envelope contract

- Candidate envelope contract: `brm.l3.candidate-review.v1`
- Relational payload contract: `brm.l3.relational.v0.6.2`
- The generated artifact is a review envelope, not a formal `brm.l3.relational.v0.6.2` package.
- Complete candidate-envelope validation ran before `schemaValidationStatus: PASS`.

Candidate generation only. No L3 candidate is approved.

## 2. Owner authorization

OWNER_AUTHORIZATION:
AUTHORIZE_JOHN_4_6_L3_CANDIDATE_GENERATION

## 3. Explicit non-authorizations

- No approved John 4-6 L2 content or boundary was changed.
- No L3 relationship, hotspot or approved-empty candidate is approved.
- No L3 approval manifest was created.
- No approved-analysis package manifest was created.
- No production loader or registry entry was created.
- No `src/main.tsx`, production composition or browser exposure was changed.
- No KJV native John 4-6 package or CUVS-to-KJV projection rule was created.
- John 1-3 and Ruth remain unchanged.

## 4. Baseline

- HEAD: `e56c1a27ac33d4782c2fe819b4d2a9dc2667e401`
- L2 approval commit: `42ca1bb7c10ef3d839fac972eedcdac7f9c7e0ae`
- L2 freeze-check commit: `e56c1a27ac33d4782c2fe819b4d2a9dc2667e401`
- Tracked worktree and index were clean at baseline.
- Retained untracked Owner readiness pack:
  `local-input/john-4-6-readiness-pack/`

## 5. Frozen L2 input identities

| Artifact | Byte length | SHA-256 |
|---|---:|---|
| `john-4.l2.json` | 21692 | `57278df1d4e95c8518073b3dc7f34832681b30b402412e6b9d494954465dddcd` |
| `john-5.l2.json` | 18672 | `813bc89bc07db0397344b330e3c48ccd49316b4e64d5d7caa0f8069776dc977a` |
| `john-6.l2.json` | 28199 | `8f2c3bdb065f1cd71f33d7cbab2091e16dab9e6f1c40bfce579ad7f44a964f76` |
| `l2-approval-manifest.json` | 3645 | `80fb0c1fbe17e7e3c15a6970a98e0890a2ff7e9c840cad2512828ccdddba9d5e` |

## 6. Source identity

- `local-input/bible/sources/CUVS/CUVS.txt`
- Byte length: `3159350`
- SHA-256: `55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3`
- Source modified: NO

## 7. Accepted L3 method trace

The accepted method is `BRM L3 关系语义指纹 AI 执行协议 v0.6.2`:

- Contract: `docs/contracts/BRM_L3_v0.6.2_Complete.md`
- Schema: `brm.l3.relational.v0.6.2`
- L2 target: `brm.l2.observation.v0.2.1`
- John 1-3 approved package: `assets/l2-l3-pilot/john-1-3/john-1-3.l3.json`
- John 1-3 L3 approval: `assets/l2-l3-pilot/john-1-3/l3-approval-manifest.json`
- Ruth accepted package: `assets/l2-l3-pilot/ruth-1-4/ruth-1-4.l3.json`

Documented:

1. Relationship candidate schema: source Step, target Step, relationship type, direction, evidence rationale and NOT_APPROVED status.
2. Allowed relationship types: NARRATIVE_SEQUENCE, THEMATIC_CONTINUITY, CONTRAST, EXPLANATION, REPEATED_ACTOR_ACTION_STATE.
3. Direction: FORWARD from source Step to target Step.
4. Source/target roles: both are exact frozen approved L2 Step Record IDs.
5. Evidence/rationale fields: source-grounded canonical range references and non-theological rationales.
6. Hotspots: only material ambiguity or contested reading pressure; unresolved interpretation is preserved.
7. Approved-empty: a recommendation that no sufficiently supported relationship or hotspot was identified.
8. Record IDs: JCS canonical payload plus package, contract, category and source/target or hotspot/empty fields.
9. Canonical ordering: Chapter/Step order for dispositions; relationship/hotspot/empty arrays use deterministic source order.
10. Status: every candidate is NOT_APPROVED and PENDING.
11. Generation/check: repeated in-memory generation requires byte identity; check mode makes no writes.

## 8. Output paths

- `assets/l2-l3-pilot/john-4-6-l3-candidate/john-4-6.l3.candidate.json`
- `assets/l2-l3-pilot/john-4-6-l3-candidate/l3-candidate-manifest.json`
- Generator: `scripts/l2l3/generateJohn46L3Candidates.ts`
- Evidence: `docs/architecture/BRM-JOHN-4-6-L3-CANDIDATE-EVIDENCE-V1.md`

## 9. Relationship candidate inventory

| ID | Source | Target | Type | Rationale |
|---|---|---|---|---|
| `sha256:354f9b4c3ff5c56dd88417486240affcf3e448f1dbc48555621704be35980ca7` | John 4:1-3 | John 4:4-15 | NARRATIVE_SEQUENCE | Movement into Samaritan dialogue follows the preceding departure. |
| `sha256:d4e66a736587f5232e3a3dec4cfa4e6d21cd14809d087ee47ceb4e6a1bc26b39` | John 4:4-15 | John 4:27-38 | EXPLANATION | The living-water dialogue continues into teaching on the harvest and witness. |
| `sha256:03d02fccc955abc1cff1b207406c5166f4a106541ac83d54fa136b33d2c94d40` | John 4:27-38 | John 4:39-42 | NARRATIVE_SEQUENCE | The Samaritan witness and belief follow the harvest and testimony sequence. |
| `sha256:1b70a85a3c692a89a90bea2c8bcd9f5b602eec28e714a0a26218e142a8199075` | John 4:39-42 | John 4:43-54 | NARRATIVE_SEQUENCE | Leaving and the Galilean healing follow the Samaritan belief result. |
| `sha256:e09ac1f1ad18d19e8d762ec8207b95aa0aa674c31cd9495268ce2ca690e8674a` | John 4:43-54 | John 5:1-9 | REPEATED_ACTOR_ACTION_STATE | Both Steps preserve Jesus acting to heal and the recipient moving from illness to restoration. |
| `sha256:85dd7c5d3c59ea71e4e368af08993adde16e28c9adf04521441b0c7adb2fa996` | John 5:1-9 | John 5:10-15 | CONTRAST | Restoration immediately enters Sabbath carrying and questioning. |
| `sha256:5eb23c241cf83d69b32e2c31e9673fa5b9f60f5b16f3de69a7b8a3bf88f20cc6` | John 5:10-15 | John 5:19-30 | EXPLANATION | Sabbath conflict is followed by Jesus teaching the father/son, life and judgment relation. |
| `sha256:8f256b889f05d573b44fa1ae6f410fee4f55b065fe4ba549f73ebe563a1d843e` | John 5:19-30 | John 5:31-47 | EXPLANATION | The source claims about the Son's life and judgment authority are followed by John, witness works, the Father, Scripture and Moses as testimony or evidentiary material. |
| `sha256:ae0b78d931b4ff79d0e56e9855bb18c6c26d256348e1df810b93eb2efa07c7e4` | John 6:1-15 | John 6:16-21 | NARRATIVE_SEQUENCE | The crowd-feeding narrative is followed by the disciples' night crossing. |
| `sha256:a05f18f95e8c3e81bd5dfb044dd27321bf4dc7fad7490fdcbf1332858b93ebb3` | John 6:16-21 | John 6:22-27 | NARRATIVE_SEQUENCE | Reaching the other shore follows the night crossing and leads to the crowd's search. |
| `sha256:dbc109daa4e1ba71366512b2e50d0ae27fbf5c94a1dc4a4f2c2c9cf495fcf74a` | John 6:22-27 | John 6:28-40 | EXPLANATION | The search for enduring food is explained through belief and everlasting life. |
| `sha256:3bc5903c5a5cc787b1d4b327bb1d2b88480c7f9bbc5b6378eba23a1f280a86fd` | John 6:28-40 | John 6:41-51 | THEMATIC_CONTINUITY | The life-grain and belief theme continues into the father's drawing and bread from heaven. |
| `sha256:d078e792afbc79e8d6b20ac56aa62756d84c1b40a69e0d6eb7c009a1c473383b` | John 6:41-51 | John 6:60-66 | CONTRAST | The life-grain teaching is followed by many disciples rejecting the teaching and departing. Peter is outside the target range and is not used in this rationale. |
| `sha256:1dd7968674e8c7840ee6b853f23489f1c788044ad8239d2a47afb311611395ac` | John 6:60-66 | John 6:67-71 | CONTRAST | The source Step's departing disciples are contrasted with the target Step's remaining response. Peter's confession belongs to the target Step; Judas is not resolved automatically. |

## 10. Cross-chapter candidates

- John 4:43-54 -> John 5:1-9: repeated Jesus healing/action/restoration candidate.

## 11. Backward John 1-3 candidates

None. The generated relationship candidates remain within John 4-6; no backward reference was created.

## 12. Hotspot candidate inventory

| ID | Step | Range | Type | Owner question |
|---|---|---|---|---|
| `sha256:783701fb23ff4a7e88166d32f2564dbc77ff47231f4b93486ac69f4bd9a959ab` | John 4 S03 | 4:16-26 | STATE_TRANSITION | How the present man's relationship state is to be described alongside the five previous husbands. |
| `sha256:ee4a279800435c96a7bbb651bd0dae89ff15a53c64b18f1655081e4e17ef1a61` | John 5 S03 | 5:16-18 | AUTHORITY_SOURCE | Which authority-source interpretation remains reviewable without pre-resolution. |
| `sha256:9e0e82bdf4dba78d38994dd46e0440f2ffc01f8f95df92a8378a94ad1a00d351` | John 6 S06 | 6:52-59 | SEMANTIC_SCOPE | Whether eating and drinking is to be scoped literally, figuratively or another source-supported reading. |

No separate Judas hotspot is added for John 6:67-71: the corrected candidate
focuses on departing disciples versus the remaining response, and Judas is not
resolved automatically.

## 13. Approved-empty recommendations

The approved-empty candidate list is empty.

The former John 5:31-47 approved-empty recommendation was removed. It is now
the target of a new `John 5:19-30 -> John 5:31-47` `EXPLANATION` candidate.

## 14. Owner-review-required items

All 19 Steps remain PENDING for Owner review. No item is marked ACCEPT.

## 15. Complete 19-Step disposition matrix

| Chapter | Step | Range | Disposition | Step Record ID |
|---:|---:|---|---|---|
| 4 | 1 | 4:1-3 | HAS_RELATIONSHIP_CANDIDATES | `sha256:0f36e2b4cd4135186a86762250f6e34ed8fd7c8abaf87ab6edc75f5a77e82d25` |
| 4 | 2 | 4:4-15 | HAS_RELATIONSHIP_CANDIDATES | `sha256:73aef9b8a39b017eb808117da811fe41fc85810bb68fe248a57dc3ec236fedb5` |
| 4 | 3 | 4:16-26 | HAS_HOTSPOT_CANDIDATE | `sha256:68618de972788942cdb8e9293880ea7ccb0f278e712f7a8c7630c49fc683284b` |
| 4 | 4 | 4:27-38 | HAS_RELATIONSHIP_CANDIDATES | `sha256:771b77126dfea4805fcaec02dc4c5885aecdb29d9d74b4eafe457e8d2469083d` |
| 4 | 5 | 4:39-42 | HAS_RELATIONSHIP_CANDIDATES | `sha256:140f8fc6ffd7808746343454bb72166c2474f0d963752c2171c628d454da18a2` |
| 4 | 6 | 4:43-54 | HAS_RELATIONSHIP_CANDIDATES | `sha256:56c82a70efc0225c321c27f314c753233994a52221810b6d108c7c9f129d99a8` |
| 5 | 1 | 5:1-9 | HAS_RELATIONSHIP_CANDIDATES | `sha256:98c5a1d9fa37e1a676c94dd0eb908c67f828bda0601a6075a7c3e9728188659e` |
| 5 | 2 | 5:10-15 | HAS_RELATIONSHIP_CANDIDATES | `sha256:e4c95a23179a265a7922f30afed136cdddd6d5f55f2afc70cc16cfe4a99d5ed3` |
| 5 | 3 | 5:16-18 | HAS_HOTSPOT_CANDIDATE | `sha256:b509c3bd72b78e08105530852ef2ec33bb0ebe55454fc9588d8d8fc918eb5010` |
| 5 | 4 | 5:19-30 | HAS_RELATIONSHIP_CANDIDATES | `sha256:43b20e16c8eb0dd3c1bf32653f05696d381e67abd8b08920ecfe2f8af6a20fba` |
| 5 | 5 | 5:31-47 | HAS_RELATIONSHIP_CANDIDATES | `sha256:68676ea381865e78ac0348df3100459965e59c6eacc9af7b470bdcee5dfe073f` |
| 6 | 1 | 6:1-15 | HAS_RELATIONSHIP_CANDIDATES | `sha256:ed0cb90a4224862e5c232f2785e57274502e7b4bc326445941c48fd3b080d7a6` |
| 6 | 2 | 6:16-21 | HAS_RELATIONSHIP_CANDIDATES | `sha256:65687c987f39ae9be4f16f9b921789696fe8987e1c95c548c66563c6f3b12cce` |
| 6 | 3 | 6:22-27 | HAS_RELATIONSHIP_CANDIDATES | `sha256:0c3aa8db032c436cf512a9c92b8b29f47ae26c9d47c89587c219fd452ddfe62b` |
| 6 | 4 | 6:28-40 | HAS_RELATIONSHIP_CANDIDATES | `sha256:6c3b138135f35881fefa4c310791b63dc91c8a6c2c7be5686fb4a010346630f5` |
| 6 | 5 | 6:41-51 | HAS_RELATIONSHIP_CANDIDATES | `sha256:ef8edba80dd7563ca7e250f333d60cb7a2bf4801323217850414158d4e95565f` |
| 6 | 6 | 6:52-59 | HAS_HOTSPOT_CANDIDATE | `sha256:71fbef08fc194b99cb7e21dc7a265cce2d66716c5591fbe04662fb2d22c29984` |
| 6 | 7 | 6:60-66 | HAS_RELATIONSHIP_CANDIDATES | `sha256:20c4a17aad2e476e34b854c0ab479526ede5118dbb0ba304bd071ead5fc9c2a1` |
| 6 | 8 | 6:67-71 | HAS_RELATIONSHIP_CANDIDATES | `sha256:d24a1d2c2becaad461b7e1fec5b3d808c3020548ecf0a4235235aceffbee2e2f` |

## 16. Candidate Record IDs

The complete IDs are listed in the relationship, hotspot and approved-empty inventories above.

### Old-to-new candidate mapping

| Change | Old candidate ID | New candidate ID |
|---|---|---|
| Existing 13 relationship candidates | Existing IDs retained by unchanged source/target/type payloads | Same ID |
| John 5:19-30 -> John 5:31-47 | None; candidate did not exist | `sha256:8f256b889f05d573b44fa1ae6f410fee4f55b065fe4ba549f73ebe563a1d843e` |
| Former John 5:31-47 approved-empty | `sha256:4e2ef5248fc1892d98ec2b18b14723058b85b9726bffefadacfbe94bf84d2972` | Removed |

## 17. Referenced L2 IDs

All 19 approved L2 Step IDs are represented in the disposition matrix. Unknown references: 0.

## 18. Unknown-reference and duplicate validation

- Unknown L2 references: `0`
- Duplicate relationship tuples: `0`
- Duplicate candidate IDs: `0`
- Self-relations: `0`

## 19. Schema validation

SCHEMA_VALIDATION:
PASS

COMPLETE_CANDIDATE_VALIDATION:
PASS

RELATIONAL_PAYLOAD_VALIDATION:
NOT_APPLICABLE_NO_FORMAL_RELATIONAL_PAYLOAD

## 20. Deterministic repeat-run

REPEAT_RUN_BYTE_IDENTITY:
PASS

## 21. Strict saved-output checks

- Missing output: rejected
- Truncated output: rejected
- Appended bytes: rejected
- Middle-byte mutation: rejected
- Manifest drift: check mode compares exact generated bytes

## 22. Candidate manifest

- `candidateStatus: NOT_APPROVED`
- `ownerReviewStatus: PENDING`
- Artifact: `john-4-6.l3.candidate.json`
- Artifact byte length: `26694`
- Artifact SHA-256: `7c92883fa5b83263ba179fd3d9ed523ec4ba8b5a2b1201ec8a8658b9e3d5728a`
- Manifest: `l3-candidate-manifest.json`
- Manifest byte length: `4088`
- Manifest SHA-256: `f4f70ae86902c9c0baf10aa35bf5a14724c2a3693352b956582db6491b4f28cc`
- Relationship candidates: 14
- Hotspot candidates: 3
- Approved-empty recommendations: 0
- Owner-review-required Steps: 19

## 23. John 1-3 non-regression

John 1-3 assets, package and approval state remain unchanged.

## 24. Ruth and KJV non-regression

Ruth assets remain unchanged. No native KJV John 4-6 package or CUVS-to-KJV projection rule was created.

## 25. Production non-registration

No production registration or browser exposure was created.

## 26. Tests and commands

Executed validations:

- Revised L3 candidate and frozen-L2/production focused suites: PASS.
- Full-suite timeout stabilization uses one immutable `beforeAll` candidate construction
  cache, one prepared byte cache for strict saved-output mutations, and no repeated
  real-repository production scan in candidate/negative tests. The real repository
  boundary remains exercised once through candidate construction.
- Identified prior full-suite timeout surfaces: the L3 strict-byte mutation test,
  the L2 approval truncation/appended/middle-byte test under suite load, and two
  unrelated prepared-package importer tests at 5 seconds. No global Vitest timeout
  was changed; only unavoidable L3 filesystem tests use a test-level timeout.
- Stabilized complete suite result: 125 files passed, 4 skipped; 2616 tests passed,
  27 skipped.
- Isolated timeout regression rerun: 3 files / 31 tests PASS.
- Full suite reruns showed suite-load timeout instability; the revised candidate,
  L2 approval and isolated importer timeout cases passed when rerun in isolation.
- `npx tsc -p tsconfig.json --noEmit`: PASS.
- `npm run build`: PASS.
- `npm test`: complete stabilized run: 125 passed files / 4 skipped;
  2616 passed tests / 27 skipped; exit 0.
- all four final check commands: PASS.

## 27. Changed files

Changed-file scope is limited to:

- `scripts/l2l3/generateJohn46L3Candidates.ts`
- `scripts/l2l3/productionNonRegistration.ts`
- `scripts/l2l3/approveJohn46L2.ts`
- `tests/scripts/john46L3CandidateGenerator.test.ts`
- `assets/l2-l3-pilot/john-4-6-l3-candidate/john-4-6.l3.candidate.json`
- `assets/l2-l3-pilot/john-4-6-l3-candidate/l3-candidate-manifest.json`
- `docs/architecture/BRM-JOHN-4-6-L3-CANDIDATE-EVIDENCE-V1.md`

## 28. Findings

No source mismatch or unknown L2 reference was found. Candidate-only status is preserved.

## 29. Owner review instructions

Review only the candidate artifact and manifest. Mark no candidate ACCEPT in this repository state.

## 30. Candidate status

PACKAGE_CANDIDATE_ID:
brm.analysis.cuvs.john.4-6

CONTRACT_VERSION:
V1

NATIVE_SCOPE:
CUVS / John / Chapters 4-6

APPROVED_L2_INPUT_STEP_COUNT:
19

L2_INPUT_IDENTITY_VERIFIED:
YES

SCHEMA_VALIDATION:
PASS

UNKNOWN_L2_REFERENCES:
0

DUPLICATE_RELATIONSHIPS:
0

REPEAT_RUN_BYTE_IDENTITY:
PASS

L3_APPROVED:
NO

APPROVED_EMPTY_SET_APPROVED:
NO

PACKAGE_PUBLICATION_AUTHORIZED:
NO

PRODUCTION_REGISTRATION_AUTHORIZED:
NO

## 31. Next decision

NEXT_DECISION:
OWNER_REVIEW_JOHN_4_6_L3_CANDIDATES
