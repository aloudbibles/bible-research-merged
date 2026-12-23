# AEI Executable Authority Identity Review

## Status

- Review type: read-only independent executable identity investigation
- Review baseline HEAD: `f1f90023fb04a25f72181a6ff3bb51df4b0776d8`
- AEI Input Owner Gate: `f1f90023fb04a25f72181a6ff3bb51df4b0776d8`
- AEI execution: NOT STARTED
- AlignmentEvidenceBundle: NOT CREATED
- Direction: NOT STARTED

## Baseline

- HEAD: `f1f90023fb04a25f72181a6ff3bb51df4b0776d8`
- Branch: `master`
- Worktree status: clean
- Required commit ancestry: PASS

All required commits are ancestors of HEAD:

| Commit | Ancestor |
|---|---|
| `0cd4f528f8b46f3978d51b66a6a87d64a6cb5c0b` | YES |
| `6c251f280079a2d270753d25d9ff429bf905a9c5` | YES |
| `4bc14a5c5cb38fd6d7ddd62b6afb09d632601fdd` | YES |
| `9e75bccac6f6331ac8d47b08b2eea822e8b0fdd5` | YES |
| `e25c0bd00c6aaf35bf8c57f4789a45ff50b46b59` | YES |
| `82c357c90cb1720039fde26e13476e27b60e40dd` | YES |
| `011550dd5ab7335efc6dae099bcb8df28d0fb4b3` | YES |
| `c8b20c664d26e578c01924a3620800c8eb4793f9` | YES |
| `f1f90023fb04a25f72181a6ff3bb51df4b0776d8` | YES |

## Recorded identity inventory

The approval-chain executable inventory contains exactly three recorded
SHA-256 values. They are all located in
`docs/pilots/active/l2-l3-john-1-3/aei-input-manifest.json`, under
`executable_authority`.

| Recorded hash | Source | Target path | Claimed commit / provenance | Documented method |
|---|---|---|---|---|
| `1c5a34a9bb2cbc4e211313b82b1d41188b7007c39f5a62f61e1f7dacaa41759f` | `aei-input-manifest.json` field `executable_authority.aeiTypes.sha256` | `src/core/fingerprint/aei/aeiTypes.ts` | No commit field. Preparation resumption is `c8b20c664d26e578c01924a3620800c8eb4793f9`; no method is documented. | Not documented |
| `33e70b3d5f50d6b4bf4bf3682d7f72750e5e9e6acbe6225b579800301e8f3dae` | `aei-input-manifest.json` field `executable_authority.aeiPilot.sha256` | `src/core/fingerprint/aei/aeiPilot.ts` | No commit field. Preparation resumption is `c8b20c664d26e578c01924a3620800c8eb4793f9`; no method is documented. | Not documented |
| `e2ae33fb42b2451291b00022ce0a0631ac42618585b872ec4cd3aa534896e2f8` | `aei-input-manifest.json` field `executable_authority.index.sha256` | `src/core/fingerprint/aei/index.ts` | No commit field. Preparation resumption is `c8b20c664d26e578c01924a3620800c8eb4793f9`; no method is documented. | Not documented |

No abbreviated or full value was found in the approval or review documents
for `b79fe410...` or `10739332...`; these are actual Gate-commit hashes
calculated in this review.

## Source of the recorded hashes

The recorded values are reproducible raw-content SHA-256 values for the
pre-compatibility executables at commits `0cd4f528...` and
`6c251f280...`:

| File | Pre-compatibility blob SHA-256 | Git blob OID | Commit |
|---|---|---|---|
| `aeiTypes.ts` | `1c5a34a9bb2cbc4e211313b82b1d41188b7007c39f5a62f61e1f7dacaa41759f` | `d412eb1184a532bb0203009432356512563a3586` | `0cd4f528...`, `6c251f280...` |
| `aeiPilot.ts` | `33e70b3d5f50d6b4bf4bf3682d7f72750e5e9e6acbe6225b579800301e8f3dae` | `05ae8906dbd32c8df1c6cb96d94a5bb194460551` | `0cd4f528...`, `6c251f280...` |
| `index.ts` | `e2ae33fb42b2451291b00022ce0a0631ac42618585b872ec4cd3aa534896e2f8` | `51a5705ba1571231dd766427226c20ffbf119f76` | `0cd4f528...`, `6c251f280...` |

The freeze closure separately identifies the pre-compatibility Git blob OIDs
at baseline `d4de374f`; the closure identifies:

- `aeiTypes.ts` blob OID `d412eb1184a532bb0203009432356512563a3586`
- `aeiPilot.ts` blob OID `05ae8906dbd32c8df1c6cb96d49a5bb194460551`
- `index.ts` blob OID `51a5705ba1571231dd766427226c20ffbf119f76`

The freeze closure's blob-identity evidence does not establish the later
compatibility implementation or any later executable correction.

## Canonical identity matrix

### `src/core/fingerprint/aei/aeiTypes.ts`

| Commit | Blob OID | Blob SHA-256 | Length | BOM | CRLF | LF-only | Final newline |
|---|---|---|---:|---|---:|---:|---|
| `0cd4f528...` | `d412eb1184a532bb0203009432356512563a3586` | `1c5a34a9bb2cbc4e211313b82b1d41188b7007c39f5a62f61e1f7dacaa41759f` | 20700 | NO | 491 | 0 | YES |
| `6c251f280...` | `d412eb1184a532bb0203009432356512563a3586` | same | 20700 | NO | 491 | 0 | YES |
| `4bc14a5c...` | `c09af00c302a3049815e481753410725c345b90e` | `822503b9012298ab9eb33218d1d1cf4b997bb1524b46847f4f9103067fb40cad` | 21630 | NO | 519 | 0 | YES |
| `9e75bccac...` | `c09af00c302a3049815e481753410725c345b90e` | same | 21630 | NO | 519 | 0 | YES |
| `e25c0bd...` | `35ad50e70904f96e8ccfd3e1e1b1278d7532381d` | `b79fe41091b03ca3e456a4347cba665823de9ebecc7081c60999fe3a495da71e` | 21694 | NO | 521 | 0 | YES |
| `82c357c...` | `35ad50e70904f96e8ccfd3e1e1b1278d7532381d` | same | 21694 | NO | 521 | 0 | YES |
| `011550dd...` | `35ad50e70904f96e8ccfd3e1e1b1278d7532381d` | same | 21694 | NO | 521 | 0 | YES |
| `c8b20c66...` | `35ad50e70904f96e8ccfd3e1e1b1278d7532381d` | same | 21694 | NO | 521 | 0 | YES |
| `f1f90023...` | `35ad50e70904f96e8ccfd3e1e1b1278d7532381d` | same | 21694 | NO | 521 | 0 | YES |

### `src/core/fingerprint/aei/aeiPilot.ts`

| Commit | Blob OID | Blob SHA-256 | Length | BOM | CRLF | LF-only | Final newline |
|---|---|---|---:|---|---:|---:|---|
| `0cd4f528...` | `05ae8906dbd32c8df1c6cb96d94a5bb194460551` | `33e70b3d5f50d6b4bf4bf3682d7f72750e5e9e6acbe6225b579800301e8f3dae` | 82398 | NO | 1783 | 0 | YES |
| `6c251f280...` | `05ae8906dbd32c8df1c6cb96d94a5bb194460551` | same | 82398 | NO | 1783 | 0 | YES |
| `4bc14a5c...` | `268bf8ee3dbd96c27c42a5373b8e5e7e803a0598` | `17617d961b14bec84a3c0976a301d79545c256d6d7897bb6aada07bc7e0129b2` | 89942 | NO | 1971 | 0 | YES |
| `9e75bccac...` | `268bf8ee3dbd96c27c42a5373b8e5e7e803a0598` | same | 89942 | NO | 1971 | 0 | YES |
| `e25c0bd...` | `cd447c50e122fdf864c52d470d0e120cf129274b` | `107393325a1784a9cbf466c690ef1db625ecefb39b0349bc3ebe81ecdb70b1cb` | 90867 | NO | 1988 | 0 | YES |
| `82c357c...` | `cd447c50e122fdf864c52d470d0e120cf129274b` | same | 90867 | NO | 1988 | 0 | YES |
| `011550dd...` | `cd447c50e122fdf864c52d470d0e120cf129274b` | same | 90867 | NO | 1988 | 0 | YES |
| `c8b20c66...` | `cd447c50e122fdf864c52d470d0e120cf129274b` | same | 90867 | NO | 1988 | 0 | YES |
| `f1f90023...` | `cd447c50e122fdf864c52d470d0e120cf129274b` | same | 90867 | NO | 1988 | 0 | YES |

### `src/core/fingerprint/aei/index.ts`

| Commit | Blob OID | Blob SHA-256 | Length | BOM | CRLF | LF-only | Final newline |
|---|---|---|---:|---|---:|---:|---|
| `0cd4f528...` | `51a5705ba1571231dd766427226c20ffbf119f76` | `e2ae33fb42b2451291b00022ce0a0631ac42618585b872ec4cd3aa534896e2f8` | 64 | NO | 2 | 0 | YES |
| `4bc14a5c...` | same | same | 64 | NO | 2 | 0 | YES |
| `e25c0bd...` | same | same | 64 | NO | 2 | 0 | YES |
| `82c357c...` | same | same | 64 | NO | 2 | 0 | YES |
| `011550dd...` | same | same | 64 | NO | 2 | 0 | YES |
| `c8b20c66...` | same | same | 64 | NO | 2 | 0 | YES |
| `f1f90023...` | same | same | 64 | NO | 2 | 0 | YES |

## Working tree versus Gate blob

PowerShell and Node raw-file SHA-256 methods agree for all three files.

| File | PowerShell SHA-256 | Node SHA-256 | HEAD blob SHA-256 | Worktree equals HEAD blob |
|---|---|---|---|---|
| `aeiTypes.ts` | `b79fe41091b03ca3e456a4347cba665823de9ebecc7081c60999fe3a495da71e` | same | `b79fe41091b03ca3e456a4347cba665823de9ebecc7081c60999fe3a495da71e` | YES |
| `aeiPilot.ts` | `107393325a1784a9cbf466c690ef1db625ecefb39b0349bc3ebe81ecdb70b1cb` | same | `107393325a1784a9cbf466c690ef1db625ecefb39b0349bc3ebe81ecdb70b1cb` | YES |
| `index.ts` | `e2ae33fb42b2451291b00022ce0a0631ac42618585b872ec4cd3aa534896e2f8` | same | `e2ae33fb42b2451291b00022ce0a0631ac42618585b872ec4cd3aa534896e2f8` | YES |

The working tree and HEAD blob have identical bytes. No CRLF-to-LF or
LF-to-CRLF difference exists. There is no UTF-8 BOM. Text re-encoding,
PowerShell redirection, and working-tree hash disagreement are not causes.
Temporary transformation reproduction was not needed because the
worktree is byte-identical to the HEAD blob.

## Modification history and substantive approval identity

`aeiTypes.ts`:

- Original freeze/pre-compatibility identity: commit `0cd4f528...`
- Last modifying commit before passing re-review: `e25c0bd00c6aaf35bf8c57f4789a45ff50b46b59`
- Changed in original implementation `4bc14a5c...`: YES
- Changed in correction `e25c0bd...`: YES
- Changed between correction and passing re-review `82c357c...`: NO
- Changed between passing re-review and compatibility approval `011550dd...`: NO
- Changed between compatibility approval and AEI Input Owner Gate `f1f90023...`: NO
- Passing re-review blob identity: `35ad50e70904f96e8ccfd3e1e1b1278d7532381d`
- Compatibility and Input Owner Gate blob identity: same

`aeiPilot.ts`:

- Original freeze/pre-compatibility identity: commit `0cd4f528...`
- Last modifying commit before passing re-review: `e25c0bd00c6aaf35bf8c57f4789a45ff50b46b59`
- Changed in original implementation `4bc14a5c...`: YES
- Changed in correction `e25c0bd...`: YES
- Changed between correction and passing re-review: NO
- Changed between passing re-review and compatibility approval: NO
- Changed between compatibility approval and AEI Input Owner Gate: NO
- Passing re-review blob identity: `cd447c50e122fdf864c52d470d0e120cf129274b`
- Compatibility and Input Owner Gate blob identity: same

`index.ts`:

- Last modifying commit: `dd6740731ef5cae7824130ce273c88ca784f35f2`
- Changed in original implementation `4bc14a5c...`: NO
- Changed in correction `e25c0bd...`: NO
- Passing re-review, compatibility approval, and both Owner Gates: same blob
- Blob identity: `51a5705ba1571231dd766427226c20ffbf119f76`

The passing compatibility re-review at `82c357c...` reviewed the corrected
bytes at `e25c0bd...`. The compatibility Owner approval at `011550dd...`
records the passing re-review and names both corrected production files.
The resumed preparation at `c8b20c664...` and the AEI Input Owner Gate at
`f1f90023...` contain the corrected executable bytes unchanged.

Final substantive result:

```text
REVIEWED_EXECUTABLE_EQUALS_GATE_EXECUTABLE: YES
```

## Test and review provenance

No-cache Vitest rerun:

```text
npx vitest run --no-cache tests/core/fingerprint/aei/aeiPilot.test.ts tests/core/fingerprint/aei/aeiContractConsistency.test.ts
```

Result:

- 2 test files passed
- 55 tests passed
- 0 failures

Strict touched-module validation passed for the three executable/type paths
and both focused AEI test files.

Vitest resolved the source files from the current repository worktree. The
worktree was byte-identical to the Gate blobs, and the no-cache rerun
exercised:

| File | Tested identity |
|---|---|
| `aeiTypes.ts` | `b79fe41091b03ca3e456a4347cba665823de9ebecc7081c60999fe3a495da71e` |
| `aeiPilot.ts` | `107393325a1784a9cbf466c690ef1db625ecefb39b0349bc3ebe81ecdb70b1cb` |
| `index.ts` | `e2ae33fb42b2451291b00022ce0a0631ac42618585b872ec4cd3aa534896e2f8` |

```text
TESTED_EXECUTABLE_EQUALS_GATE_BLOB: YES
CONTRACT_CONSISTENCY_TEST_SCOPE:
  tests/core/fingerprint/aei/aeiContractConsistency.test.ts
  7 consistency tests
```

No cache clearing or repository file mutation was required.

## Findings

### AEI-EXEC-ID-001

- Severity: BLOCKER
- Source: `docs/pilots/active/l2-l3-john-1-3/aei-input-manifest.json`
- Description: The three executable SHA-256 values in the approved AEI input
  manifest identify the pre-compatibility executable baseline, not the
  corrected executable bytes approved at `011550dd...` and present unchanged
  at the `f1f90023...` AEI Input Owner Gate.
- Hash evidence:
  - recorded `aeiTypes.ts`: `1c5a34a9...`
  - Gate `aeiTypes.ts`: `b79fe41091...`
  - recorded `aeiPilot.ts`: `33e70b3d...`
  - Gate `aeiPilot.ts`: `107393325a...`
  - `index.ts` matches at both baseline and Gate.
- Impact: The mismatch is stale approval identity metadata. It blocked real
  AEI execution because exact executable identity could not be established
  from the recorded manifest as initially read.
- Required disposition: Correct only the executable SHA-256 metadata in a
  separately authorized metadata task; do not alter executables or approvals
  in this review.

### AEI-EXEC-ID-002

- Severity: OBSERVATION
- Source: `aei-input-manifest.json`, executable-authority records
- Description: The executable records do not document whether the SHA-256
  method hashes Git blob bytes or working-tree bytes and contain no target
  commit field.
- Hash evidence: The two raw-file and Git-blob methods agree for the current
  clean Gate tree; therefore the ambiguity is not present at the corrected
  Gate baseline, but stale provenance was not explicit at preparation time.
- Impact: Prevented an immediate mechanical proof until commit and blob
  history were independently examined.
- Required disposition: Define a canonical executable hash method and require
  target commit/path fields in future identity records. This review does not
  modify identity metadata.

## Final conclusion

```text
PRIMARY_MISMATCH_CLASSIFICATION: STALE_APPROVAL_METADATA
IMPACT_CLASSIFICATION: METADATA_ONLY
REVIEWED_EXECUTABLE_EQUALS_GATE_EXECUTABLE: YES
REQUIRED_CORRECTION_LAYER: A. CORRECT_IDENTITY_METADATA_ONLY
AEI_EXECUTION_RESUMPTION_DECISION:
  AEI_EXECUTION_MAY_RESUME_AFTER_METADATA_CORRECTION
IMPLEMENTATION_MODIFICATION_AUTHORIZED: NO
APPROVAL_METADATA_MODIFICATION_AUTHORIZED: NO
AEI_EXECUTION_STARTED: NO
ALIGNMENT_EVIDENCE_BUNDLE_CREATED: NO
DIRECTION_STARTED: NO
```

The substantive executable behavior reviewed and approved through the
compatibility re-review equals the executable behavior present at the AEI
Input Owner Gate. The mismatch is caused by stale executable SHA-256 metadata
copied from the pre-compatibility baseline for `aeiTypes.ts` and `aeiPilot.ts`.
There is no BOM or line-ending transformation, no text re-encoding, no
working-tree blob difference, no path-selection defect, and no proven
executable-authority drift.
