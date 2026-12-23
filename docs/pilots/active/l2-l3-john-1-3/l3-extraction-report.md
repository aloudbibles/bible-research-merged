# L3 Extraction Report: CUVS John 1–3

## Run identity

- Baseline HEAD: 10b3a238afb1472959b6824e1f2de0d6851a9e30
- L2 approval manifest: docs/pilots/active/l2-l3-john-1-3/l2-approval-manifest.json
- L2 approval manifest SHA-256: 224593e195a19e8123f5cf258b09f71639e342711a87990ac4f10db53fc817d6
- L3 contract: docs/contracts/BRM_L3_v0.6.2_Complete.md
- L3 contract SHA-256: 62d828045d459f02e18c4f15e8bf29d90f0b1c661538b2611fe65cb162ef4e4b

## Input verification

- Approved L2 artifact count: 3
- Approved L2 record count: 16
- All approved L2 hashes match: YES
- L2 artifacts modified: NO

## Output inventory

| Output file | Chapter / scope | Record count | Validation |
|---|---|---:|---|
| l3-output/john-1-3.l3.json | CUVS John 1-3 | 14 traits; 16 L2 steps | PASS |
| l3-output/batch-qa-summary.md | CUVS John 1-3 | 1 summary | PASS |
| l3-output/hotspot-review-queue.md | CUVS John 1-3 | 1 hotspot | PASS |

## Validation

- Contract/schema: PASS
- Required fields: PASS
- Enums/relation types: PASS
- Semantic identity: PASS
- L2 traceability: PASS
- Duplicate detection: PASS
- Omission detection: PASS

## Boundary compliance

- External evidence acquired: 0
- AEI output created: 0
- Direction output created: 0
- Source-chain output created: 0
- Six-chain output created: 0
- Four-mirror output created: 0

## Issues

| Issue ID | Severity | L3 record | Supporting L2 record(s) | Description | Required disposition |
|---|---|---|---|---|---|
| HOTSPOT-hotspot:j3s1-nicodemus-reference | REVIEW | hotspot:j3s1-nicodemus-reference | sha256:035eb63f0a226ea0a7fb1dd73bacabba2c4e1c4a3d47d7e53098407442514cac | Nicodemus's literal interpretation is preserved as a low-impact actor-reference hotspot. | Independent review only |

## Final status

`READY_FOR_INDEPENDENT_REVIEW`
