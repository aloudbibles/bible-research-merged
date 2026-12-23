# Documentation lifecycle

## Current authority

- `docs/contracts/` contains current Contract authority.
- `docs/architecture/` contains current architecture and implementation specifications.

## Governance records

- `docs/governance/active/` contains active authorizations, gates and reviews.
- `docs/governance/completed/` contains completed governance evidence.

## Pilot records

- `docs/pilots/active/` contains active Pilot work.
- `docs/pilots/completed/` contains completed Pilot evidence.

## Historical non-authoritative material

- `docs/archive/` contains historical evidence only.

Moving a document to archive removes current-authority status but does not erase historical validity.

Current authority is established by status, version, supersession declaration and repository evidence, not by timestamp.

No file is delete-eligible merely because a final version exists. Deletion requires explicit Owner authorization.

Tests and Contracts must not depend on temporary user-profile or Copilot session-state paths.
