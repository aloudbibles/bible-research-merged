# L3 Extraction Report: CUVS Ruth 1-4

## 25.1 Baseline and authority

- Baseline HEAD: d47161cd98750258cd32b0055eb29db19e4bba89
- Branch: master
- L2 Owner approval commit: d47161cd98750258cd32b0055eb29db19e4bba89
- L2 approval manifest: docs/pilots/active/l2-l3-ruth-1-4/l2-approval-manifest.json
- L2 approval manifest SHA-256: 18c40d528a9bba22ee7ddb488eba18548255fe06438b2421fd3a6aab6038eec5
- Ruth 1 L2: docs/pilots/active/l2-l3-ruth-1-4/l2-output/ruth-1.l2.json
- Ruth 1 L2 SHA-256: d03d95fd1753f91c0c7dcf3e42927476a6aff34605e50013e97d6f2a1ef5c306
- Ruth 1 Chapter Record ID: sha256:7b6adf1c79bb0058bf78395bd000f98c8dd780447017be9b3bdbacb1400ff8cf
- Ruth 2 L2: docs/pilots/active/l2-l3-ruth-1-4/l2-output/ruth-2.l2.json
- Ruth 2 L2 SHA-256: 89c760e233f7473cf3c97ba5f27bb3a8c54c229a11e6f4d66ef2c62869833c4b
- Ruth 2 Chapter Record ID: sha256:5ceefb1eb7b5e78b656eef80d96063424ef611fc10151cdc6cfab5c13ee8011e
- Ruth 3 L2: docs/pilots/active/l2-l3-ruth-1-4/l2-output/ruth-3.l2.json
- Ruth 3 L2 SHA-256: c0893026b576cc0b37dd5380f66cc787f6def4875281315b9bbb86a1c1fd86fd
- Ruth 3 Chapter Record ID: sha256:6fd83e1abc6ed4424d1c3bc2e11d730a9dab40122331444d35f9df460c999818
- Ruth 4 L2: docs/pilots/active/l2-l3-ruth-1-4/l2-output/ruth-4.l2.json
- Ruth 4 L2 SHA-256: 90cf3eea9ed620e9d433644742dad748a988cb62c83e85d933d2f6f8c8d807e1
- Ruth 4 Chapter Record ID: sha256:8f100244602a538916f3e93835016b2fdaedccda5a46edddbeacd3e3d66af5e7
- L3 Contract: docs/contracts/BRM_L3_v0.6.2_Complete.md
- L3 Contract version: brm.l3.relational.v0.6.2
- L3 Contract SHA-256: 62d828045d459f02e18c4f15e8bf29d90f0b1c661538b2611fe65cb162ef4e4b
- L3 Schema path: contract-embedded v0.6.2 package template; no separate repository L3 JSON Schema exists
- L3 Schema version: brm.l3.relational.v0.6.2
- L3 Schema SHA-256: 62d828045d459f02e18c4f15e8bf29d90f0b1c661538b2611fe65cb162ef4e4b
- L3 executable or construction: temporary JCS identity-checked deterministic JSON construction; no permanent executable implementation introduced
- L3 identity method: RFC8785 SHA-256 binding key over l3_schema_version, input_l2_schema_version_actual, passage_address_key, and the ordered Chapter Record IDs

## 25.2 Input validation

APPROVED_L2_INPUT: PASS
L2_ARTIFACT_COUNT: 4
L2_RECORD_COUNT: 16
WORK_CODE: CUVS
BOOK: Ruth
CHAPTERS: [1, 2, 3, 4]

## 25.3 Package summary

- Package path: docs/pilots/active/l2-l3-ruth-1-4/l3-output/ruth-1-4.l3.json
- Package ID: 7caee5c97bb6393923cd1ddf3e7a70ccc975e09667d0df676edea6f639e8e80c
- Raw SHA-256: 22ae4ba57030c546e8202d5333090cf1d746b586cae16741ffd80a7ecebe8125
- Canonical identity: 7caee5c97bb6393923cd1ddf3e7a70ccc975e09667d0df676edea6f639e8e80c
- Actor count: 14
- Relational-trait count: 15
- Reference-resolution count: 0
- Hotspot count: 1
- Unknown-assessment count: 0
- Contradiction count: 0
- Unresolved-reference count: 0
- Review-item count: 1

## 25.4 Validation

JSON: VALID
L3_SCHEMA: PASS
ALL_L2_REFERENCES_RESOLVE: YES
ACTOR_IDS_UNIQUE: YES
TRAIT_IDS_UNIQUE: YES
REFERENCE_RESOLUTIONS_VALID: YES
HOTSPOTS_VALID: YES
UNKNOWN_ASSESSMENTS_VALID: YES
CONTRADICTION_LOG_VALID: YES
CANONICAL_SERIALIZATION: PASS
DETERMINISTIC_RERUN: PASS

## 25.5 Boundary confirmation

L2_ARTIFACTS_MODIFIED: NO
L2_APPROVAL_MANIFEST_MODIFIED: NO
L3_CONTRACT_MODIFIED: NO
L3_SCHEMA_MODIFIED: NO
L3_EXECUTABLE_MODIFIED: NO
L3_TESTS_MODIFIED: NO
RAW_SCRIPTURE_USED_AS_L3_EVIDENCE: NO
EXTERNAL_EVIDENCE_USED: NO
AEI_STARTED: NO
DIRECTION_STARTED: NO
SIX_CHAIN_STARTED: NO
FOUR_MIRROR_STARTED: NO

## 25.6 Findings

- OBSERVATION: The individual identity of the unnamed nearer redeemer remains unresolved in the approved L2 package; the package preserves this as one low-impact interpretive hotspot.

## 25.7 Final status

READY_FOR_INDEPENDENT_L3_REVIEW
