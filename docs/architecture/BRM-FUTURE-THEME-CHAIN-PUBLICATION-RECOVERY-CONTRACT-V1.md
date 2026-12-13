# BRM Future Theme Chain Publication & Recovery Contract V1

## Status

This document specifies the UNIT-D3.1 pure Core publication foundation.

It does not implement asset publication, filesystem access, SQLite writes,
Formula Index cutover, Current Pointer writes, or Journal persistence.

## 1. Authority and formula ownership

The only publishable formulas are:

- `n+644` -> `formula-translation-n-plus-644`
- `n+737` -> `formula-translation-n-plus-737`

`n+755` is invalid. Formula ownership comes from the UNIT-C formula identity,
not from title or filename.

A Publication identity binds:

- `publicationId`
- `formulaId`
- `datasetId`
- `revisionId`
- `candidateSha256`
- `schemaVersion`
- `sourceIdentity`

The identity validator rejects empty fields, invalid SHA-256 values, formula
mismatches, schema mismatches, and cross-Dataset or cross-Revision binding.

Identity structure and Publication Registry uniqueness are separate
responsibilities. `validateFutureThemeChainPublicationIdentityV1` proves only
that one candidate Identity is structurally valid. It cannot know whether the
ID was used previously. `validateFutureThemeChainPublicationUniquenessV1`
accepts a candidate and an existing Identity set:

- a first use returns `NEW_PUBLICATION_ID`;
- the exact same complete identity returns `IDEMPOTENT_SAME_IDENTITY`;
- the same ID with another Dataset, Revision, Formula, SHA-256 or other
  identity field returns `PUBLICATION_CONFLICT`.

This pure uniqueness function does not create or imply a Registry database.
Completely identical repeat input is an idempotent result, not silent overwrite.

## 2. Publication manifest

A manifest is valid only for the matching Publication identity. It binds
`publicationId`, Formula, Dataset, Revision, schema version and source identity.
Its `sqliteSha256` must equal the candidate SHA-256 in the Publication identity.

The manifest is an immutable description of a candidate, not evidence that the
candidate was published. Valid publication statuses are DRAFT, VALIDATED,
PUBLISHED and REJECTED.

## 3. Current pointer

A Current Pointer may reference only a PUBLISHED manifest and must match its
Dataset, Revision and Publication IDs. An optional verified Manifest SHA-256
may be supplied to pure validation; it must match the pointer value.

Pointer validation does not infer the latest Revision or read modification
time. A pointer switch is an explicit authorized transition.

## 4. Journal

The Journal states are:

`PREPARED -> STAGING -> STAGED -> VERIFYING -> VERIFIED -> PUBLISHING ->
PUBLISHED -> CURRENT_SWITCH_PENDING -> CURRENT_SELECTED`

`RECOVERY_REQUIRED` is entered only with interruption evidence. It is not a
shortcut for skipping validation or publication.

Every transition requires the exact evidence listed by the pure transition
contract:

- preparation
- candidate link
- staging
- candidate/manifest verification
- publication authorization
- publication confirmation
- explicit Current switch authorization
- verified pointer confirmation
- interruption recording

## 5. Recovery decision

The pure recovery decision distinguishes insufficient evidence, identity
conflict, hash conflict and known interrupt evidence.

Unknown Published or Current state never returns SAFE_TO_RETRY or permits
automatic switching. Identity or hash invalidity uses MANUAL_INTERVENTION.
Insufficient evidence uses RECOVERY_REQUIRED. Known pre-publication interruption
may return SAFE_TO_RETRY only when the evidence is sufficiently complete.

`PRESENT` means only that a Candidate or Manifest may exist. It is not
`VALIDATED`. A valid recovery re-entry requires the `VALID` or confirmed
`PUBLISHED` evidence defined by each interruption case.

`SAFE_TO_RETRY` means only:

- re-enter the controlled verification process;
- revalidation is required before any action.

It does not authorize direct publication, automatic Current Pointer switching,
old Candidate deletion, or overwrite of an already Published asset.
`explainFutureThemeChainRecoveryDecisionV1` exposes this as typed
`REVALIDATION_REQUIRED_BEFORE_ACTION` and explicit false action permissions.

CASE-08 with a confirmed Published asset and Published Current Pointer returns
KEEP_CURRENT. CASE-09 and publication interruption remain recovery-required
until confirmation.

## 6. Safe path identity

Publication paths use opaque stable hash keys rather than raw Dataset or
Revision IDs:

```text
publication-root/datasets/<dataset-key>/revisions/<revision-key>/candidate.sqlite
publication-root/datasets/<dataset-key>/revisions/<revision-key>/manifest.json
```

The keys are NFC-normalized FNV-1a-64 deterministic encodings for Core
validation. They are path safety keys, not business identities. Verification
recomputes the keys and rejects a rebound identity or path.

Raw traversal, separators, NUL, absolute paths and empty identities are not
accepted. Hash keys prevent raw Unicode/case/path collision exposure.

## 7. Structured errors

Errors contain `code`, `message`, `entityId` and `severity`.

Required codes include invalid identity, invalid manifest, hash mismatch,
schema mismatch, Formula/Dataset/Revision mismatch, invalid pointer, illegal
Journal transition, publication conflict, lock conflict, recovery-required and
manual-intervention-required outcomes.

## 8. Node-only boundary

Future formal publication is Node-only. The Core module exposes only pure data,
validation, transition and recovery contracts. Core never imports Node modules,
opens SQLite, writes files or mutates a pointer.

Browser and Formula Index consumers remain read-only.

UNIT-D2 test hooks are explicitly not part of this publication API:

- `testAfterLockAcquired`
- `testBeforeCandidateLink`
- `testAfterCandidateLink`
- `testBeforeCandidateReopen`

## 9. Safety limitations

UNIT-D3.1 establishes no publication safety proof. It records only the
cooperative D2 safety limitation:

- `COOPERATIVE_WRITER_SAFETY_ONLY`
- exclusive Writer proof, durable Journal proof, immutable Publication proof,
  atomic pointer proof and interruption recovery proof remain required.

Formal publication is therefore a separate later unit and must not be inferred
from this contract.

## 10. Journal evidence boundary

`FutureThemeChainJournalEvidenceV1` values are caller-supplied transition
Evidence. The pure Core transition function validates that an Evidence Enum
matches a legal state transition. Core cannot prove that a Journal file was
durable-written, that a Candidate file really exists, that a Published asset
passed atomic publication, or that a Current Pointer has the claimed state.

This boundary is `DURABLE_EVIDENCE_NOT_PROVEN_BY_CORE`.

A future Node Adapter must independently prove:

- durable Journal write;
- Candidate and Manifest file identity;
- verified SHA-256 values;
- atomic Publication completion;
- verified Current Pointer state.
