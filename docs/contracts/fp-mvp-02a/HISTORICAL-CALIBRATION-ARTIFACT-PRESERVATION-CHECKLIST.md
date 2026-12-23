# Historical Calibration Artifact Preservation Checklist

Use this checklist for every future calibration unit before an analysis begins.

## Before execution

- Freeze the governing protocol.
- Freeze the canonical design baseline.
- Freeze the exact textual witness, workCode, languageCode, source/version, and content hash where available.
- Save the Active Seed Vocabulary as a standalone file.
- Save the Concept Definition Packet as a standalone file.
- Save the exact generation prompt as a standalone file.
- Assign stable artifact IDs and statuses.
- Compute byte size and SHA-256 for every input.
- Commit all frozen inputs before running analysts.

## During execution

- Use independent analyst sessions.
- Prevent cross-analyst visibility before freeze.
- Save each raw analyst response immediately as a standalone file.
- Do not rely on clipboard-only or chat-only preservation.
- Record analyst identity, method, snapshot ID, passage, witness, and timestamp/order.

## After execution

- Compute byte size and SHA-256 for each raw output.
- Commit each independent work unit promptly.
- Save cross-analyst and cross-method assessments as standalone artifacts.
- Record exact input hashes in every assessment manifest.
- Preserve proposed Concepts as proposals, not silent vocabulary updates.
- Create a handoff/freeze document only after lower-level evidence is durably stored.

## Storage principle

OneDrive/chat links are access paths, not durable identity.
Repository path + Git commit + SHA-256 is the durable package identity.
