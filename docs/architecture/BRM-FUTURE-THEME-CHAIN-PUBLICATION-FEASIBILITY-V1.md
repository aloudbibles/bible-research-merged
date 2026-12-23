# BRM Future Theme Chain Publication Feasibility V1

## Status

UNIT-D3.3 is bounded feasibility evidence only. It is not formal asset
publication authorization. No Formula Index cutover, Current Pointer
publication, Journal publication, historical Mark/Luke migration or formal
asset write is authorized by this report.

## Implementation boundary

The Node-only feasibility surface consists of:

- `scripts/future-theme-chain/collectDisposablePublicationEvidence.ts`
- `scripts/future-theme-chain/probeDisposableCurrentAtomicity.ts`
- `scripts/future-theme-chain/probeDisposableJournalDurability.ts`
- `tests/scripts/future-theme-chain/publicationFeasibility.test.ts`

The probes operate only under OS-temp disposable roots. The collector rejects
repository, protected and symlinked roots and reads no formal asset.

## Recorded environment

- Platform: Windows;
- Node: `v22.16.0`;
- Disposable probe roots: OS temporary directories;
- CASE-A05: cooperating replacement returned `EPERM`;
- The EPERM result is NO-GO evidence, not rename success.

## Gate A: Windows Current Pointer atomicity

The disposable probe observes first creation, existing replacement, reopen,
temporary interruption setup, cooperating rename calls, external replacement,
old/new synthetic hashes and unsupported-operation boundaries.

This evidence does not prove:

- replacement is invisible as a partial file under concurrent writers;
- one Writer owner excludes independent external writers;
- parent-directory metadata is durably synced;
- process or power-loss recovery;
- a power-loss-safe rename primitive.

Therefore GATE-A is **NOT_PROVEN** / `NO-GO` for durable atomic replacement.
No formal Current Pointer replacement implementation is based on this probe.

## Gate B: Durable Journal

The existing Journal implementation writes an exclusive synchronized temporary
file and renames it, then reopens and byte-compares it. It has no Windows
directory fsync: `durableSyncDirectory()` deliberately returns on Windows.

The probe covers initial creation, pre-update interruption, temporary write
interruption, sync-failure boundaries, rename-before/after/while states,
reopen, malformed JSON, illegal state jumps and identity/conflict cases.

Logical JSON/reopen consistency is separately distinguishable from crash
recovery. Process-crash evidence is not power-loss evidence.

GATE-B is **NOT_PROVEN**; power-loss directory durability is explicitly
`POWER_LOSS_DURABILITY_NOT_PROVEN`. The implementation is not advertised as a
fully durable Journal.

## Gate C: Read-only evidence collector

The collector reads only the configured disposable root and refuses repository,
protected, symlink and traversal paths. It validates Candidate formula,
Dataset and Revision identities, SQLite integrity, Journal structure and
transitions, Manifest identity and hash, Published Revision identity, and
Current Pointer identity.

It produces raw file evidence, normalized Core recovery evidence and a single
pure `decideFutureThemeChainRecoveryV1` decision. It performs no write.
`SAFE_TO_RETRY` carries revalidation-required semantics and permits no direct
publication or Pointer switch.

## UNIT-D3.3.1 Collector acceptance

The accepted collector distinguishes:

- `ENOENT` / missing files: `ABSENT`;
- directories and other abnormal non-regular file types: `INVALID`;
- symlinks: rejected rather than classified as evidence;
- read faults such as `EACCES` / `EPERM`: `UNKNOWN`;
- read and permission failures: fail closed.

Published Revision paths are derived from Dataset and Revision identities and
the D3.1 safe-path rules. Candidate bytes are not a path identity input. A
missing or corrupted staging Candidate does not silently replace the Published
Revision path; the Manifest and Journal remain independently checked.

CASE-C16B permission behavior is a controlled fault-injection result:
`FAULT_INJECTION_ONLY`. It does not claim real Windows permission behavior.

CASE-C19 records and compares complete relative-path, file type, size and
SHA-256 inventories before and after collection. The collector performs no
write and complete byte inventories remain unchanged.
