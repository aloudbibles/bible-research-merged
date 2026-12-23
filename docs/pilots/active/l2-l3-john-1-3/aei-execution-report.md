# BRM AEI v0.1 Execution Report: CUVS John 1-3

## Authority

- Execution baseline HEAD: `62c40770cf970bdf39492a272ec2ab7a4705e5e6`
- Execution branch: `master`
- Metadata Owner Re-approval commit: `62c40770cf970bdf39492a272ec2ab7a4705e5e6`
- Metadata re-approval manifest: `docs/pilots/active/l2-l3-john-1-3/aei-executable-authority-metadata-reapproval-manifest.json`
- Metadata re-approval manifest SHA-256: `f7ec520daf846837ac31c1d252e3e7c4e54b902e874aa2fc4617b3c9deb2a5cf`
- Metadata verification path: `docs/pilots/active/l2-l3-john-1-3/aei-executable-authority-metadata-verification.md`
- Metadata verification SHA-256: `455e351aea5c1ffd1340ce683078c9d6d852dfea3b3eff691ab21cfe02f8bacf`
- AEI Input Owner Gate commit: `f1f90023fb04a25f72181a6ff3bb51df4b0776d8`
- Input approval manifest: `docs/pilots/active/l2-l3-john-1-3/aei-input-approval-manifest.json`
- Input approval manifest SHA-256: `bb2b00af61a9adff29b3f5c7d68278669b841a3e99b77f83489386f5f165dd40`
- Corrected input manifest: `docs/pilots/active/l2-l3-john-1-3/aei-input-manifest.json`
- Corrected input manifest SHA-256: `26e3fc8aad0be9503480f44ab294d370f6ca8cd0d3d312f7f6174edc3d955fc4`
- Preparation report: `docs/pilots/active/l2-l3-john-1-3/aei-input-preparation-report.md`
- Preparation report SHA-256: `e64ca20c456e6506701f845c40bba23176f0546c8dcb42e2a4164a417cdd485f`
- Corrected executable identity method: `SHA256_OF_RAW_GIT_BLOB_BYTES`
- Target executable commit: `e25c0bd00c6aaf35bf8c57f4789a45ff50b46b59`
- `aeiTypes.ts` Git blob OID / SHA-256: `35ad50e70904f96e8ccfd3e1e1b1278d7532381d` / `b79fe41091b03ca3e456a4347cba665823de9ebecc7081c60999fe3a495da71e`
- `aeiPilot.ts` Git blob OID / SHA-256: `cd447c50e122fdf864c52d470d0e120cf129274b` / `107393325a1784a9cbf466c690ef1db625ecefb39b0349bc3ebe81ecdb70b1cb`
- `index.ts` Git blob OID / SHA-256: `51a5705ba1571231dd766427226c20ffbf119f76` / `e2ae33fb42b2451291b00022ce0a0631ac42618585b872ec4cd3aa534896e2f8`
- Frozen AEI Contract: `docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Complete.md`
- Frozen AEI Contract SHA-256: `4d78715e166513a1cd79767ec9b5e55fc39b83135fbbdc6ad3a00a8ddda63b78`
- Executable entry point: `runAEIPilot(...)`

## Fixed input

- Fixed address: `CUVS / John / [1,2,3]`
- Projected canonical address: `John 1-3`
- WorkCode: `CUVS`
- Address projection owner: `AEI_INPUT_BOUNDARY`
- Address projection mechanism: `DETERMINISTIC_BOUNDARY_PROJECTION`
- Fixed question ID: `aei-question:john-1-3:source-and-response:v1`
- Exact fixed question text: `这些章节中的证据如何表明生命、话语、权柄或行动的来源，以及人物如何回应这一来源？`
- Fixed before evidence scan: `true`
- Approved L2 artifacts: 3
- Approved L2 records: 16
- Approved L3 package: 1
- Approved L3 actors: 13
- Approved L3 relational traits: 14
- Approved L3 hotspots: 1
- Accepted minor finding: `L3-JOHN-REVIEW-001` preserved as `ACCEPTED_NON_BLOCKING_FOLLOW_UP`

## Binding

- Admission status: `AEI_ADMITTED`
- Resolved L2 record count: 16
- Resolved L3 package count: 1
- Duplicate L2 reference count: 0
- Duplicate L3 package key count: 0
- Unresolved reference count: 0
- Cross-package conflict count: 0
- Binding issue count: 0

## Execution results

- Bundle ID: `aei:pilot:f5fcbc706af7c751fa163ca2d9b9b7922b6d66deec9eb3527fffcbc8c3c6d936`
- Bundle SHA-256: `94eb82a785d00f7e3df84a59f508ec29dae8b4c844a002bb41aed85358b45102`
- Included evidence count: 10
- Excluded evidence count: 6
- Counterevidence count: 0
- Blocked evidence count: 0
- Relevance assessment count: 16
- Continuity assessment count: 4
- Counterevidence record count: 0
- Unresolved dependency count: 0
- Ordered sequence count: 10
- Evidence coverage:
  - selected_count: 10
  - counterevidence_count: 0
  - blocked_count: 0
  - excluded_current_question_count: 6
  - has_material_counterevidence: false
  - has_structure_changing_ambiguity: false
  - coverage_status: `SUFFICIENT_FOR_COMPARISON`
- Final AEI status: `READY_FOR_COMPARISON`
- Review item count: 0
- Contract invariants: `PASS`
- All 24 AEI invariant results: PASS
- `L3-JOHN-REVIEW-001` preserved: YES
- Original evidence order preserved: YES
- Excluded evidence preserved: YES
- Counterevidence preserved: YES
- Continuity requirements satisfied: YES

## Focused validation

- Focused test files: 2
- Focused tests: 55 PASS
- Strict TypeScript: PASS
- Bundle invariants: PASS
- Deterministic rerun bundle ID: unchanged
- Deterministic rerun bundle SHA-256: unchanged

## Boundary confirmation

- EXECUTABLE_FILES_MODIFIED: NO
- AEI_TESTS_MODIFIED: NO
- AEI_CONTRACT_MODIFIED: NO
- L2_ARTIFACTS_MODIFIED: NO
- L3_ARTIFACTS_MODIFIED: NO
- AEI_INPUT_MODIFIED: NO
- FIXED_ADDRESS_MODIFIED: NO
- FIXED_QUESTION_MODIFIED: NO
- EXTERNAL_EVIDENCE_ACQUIRED: NO
- DIRECTION_STARTED: NO
- SOURCE_CHAIN_OUTPUT_CREATED: NO
- SIX_CHAIN_OUTPUT_CREATED: NO
- FOUR_MIRROR_OUTPUT_CREATED: NO

## Final execution status

`READY_FOR_INDEPENDENT_AEI_REVIEW`
