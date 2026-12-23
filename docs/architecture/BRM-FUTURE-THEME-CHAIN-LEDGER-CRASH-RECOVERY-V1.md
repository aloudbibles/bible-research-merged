# BRM Future Theme Chain Ledger Crash-Recovery Feasibility V1

## Status

UNIT-D5 is a bounded disposable feasibility probe. It proves process-crash
behavior only for synthetic Ledger records in an OS temporary root. It does
not implement formal Publication, modify the Formula Index, publish assets,
write a mutable Current Pointer or authorize cutover.

## Scope

The D5 implementation adds:

- an independent Node child-process Writer;
- deterministic checkpoints `CRASH-01` through `CRASH-10`;
- a parent PID-owned termination boundary;
- a read-only persisted Ledger inspector;
- replay and derived-Current fail-safe checks;
- synthetic record and lock-byte inventories.

It reuses the existing UNIT-D4 Ledger Core and disposable Ledger adapter APIs.
No UNIT-D4 Ledger Core model or adapter API is changed.

## Process and crash boundary

The parent process creates one child, verifies the child PID and waits for an
exact checkpoint acknowledgement. It terminates only that child with
`SIGKILL`, waits for exit and then performs read-only inspection.

The child runs outside the repository under an OS temporary root and uses only
synthetic records. Child startup, acknowledgment or checkpoint mismatch is
reported as `TEST_INCONCLUSIVE`; it is not fabricated as crash evidence.
Every child acknowledgement explicitly identifies the implementation class as
`FILESYSTEM_CRASH_PROBE_ONLY`. The Worker performs direct disposable filesystem
operations and is not represented as an invocation of the real D4 disposable
Ledger adapter. Any later claim of real-Adapter fidelity requires separate
proof and an explicitly authorized scope expansion.

Timeouts are bounded hang protection only. Checkpoints use explicit child
acknowledgements, not sleep-based timing.

## Recovery outcomes

The inspector calls the existing replay and derived-Current functions and
distinguishes file absence, unverified presence, valid, invalid and unknown
states. It reports replay conflicts, fork or recovery outcomes and residual
writer locks explicitly.

Residual lock evidence is never deleted or released automatically. The
inspector does not append records, repair files, remove uncertain tails or
modify Published assets.
A corrupted or incomplete tail after an existing Ledger prefix is reported as
`RECOVERY_REQUIRED`; it is never collapsed into an allowed valid-prefix
selection.

## Evidence and replay

Published evidence is re-opened from the disposable root when available.
SQLite and Manifest bytes, identities and hashes must independently verify
before derived Current can select a record. Unknown or mismatched evidence
returns `RECOVERY_REQUIRED`.

Derived Current is a prototype result only. No formal Publication or
publication asset is changed.

## Durability limitations

The implementation separates:

- `LOGICAL_CONSISTENCY`;
- `PROCESS_CRASH_RECOVERY`;
- `POWER_LOSS_DURABILITY`.

Successful bounded process-crash checkpoints do not prove power-loss
durability. Power-loss remains `NOT_PROVEN`.
