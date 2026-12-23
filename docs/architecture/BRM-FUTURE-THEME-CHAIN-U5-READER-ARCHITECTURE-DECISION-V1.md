# BRM Future Theme Chain U5 Reader Architecture Decision V1

## Status

**DECISION ONLY**

This document decides the minimum safe architecture for a future read-only
Future Product Reader. It does not implement the Reader, register a Future
asset, publish a Candidate, change the Formula Index, or authorize cutover.

Status labels:

- **DECIDED**: established by existing repository evidence or selected here.
- **PROPOSED**: recommended for a later implementation unit.
- **NOT_PROVEN**: supported only as feasibility or not established by evidence.
- **DEFERRED**: outside this decision.

## 1. Existing Architecture Evidence

### DECIDED

The repository currently contains the following separable Future Theme Chain
capabilities:

1. **UNIT-C Core input**
   - `src/core/futureThemeChain/FutureThemeChainInputV1.ts`
   - `src/core/futureThemeChain/validateFutureThemeChainInputV1.ts`
   - `src/core/futureThemeChain/normalizeFutureThemeChainInputV1.ts`
   - deterministic canonical serialization and deep-frozen normalized values
   - explicit Formula identity validation for `n+644` and `n+737`
   - rejection of `n+755`

2. **Future presentation adapter**
   - `src/application/themeChainPresentation/presentFutureThemeChain.ts`
   - `src/application/themeChainPresentation/ThemeChainPresentationModel.ts`
   - `src/application/themeChainPresentation/validateThemeChainPresentation.ts`
   - implemented and tested projection to an immutable presentation model
   - Future source kind, Future authority and Formula/Dataset/Revision binding
   - identity status limited to synthetic or unverified source data

3. **Future persistence contract**
   - `docs/architecture/BRM-FUTURE-THEME-CHAIN-PERSISTENCE-CONTRACT-V1.md`
   - defines validated UNIT-C input, DRAFT/VALIDATED/PUBLISHED lifecycle,
     immutable Revision pairs, a Manifest, and a formula-specific Current
     pointer
   - explicitly does not implement formal Reader, publication or cutover

4. **Publication Core and recovery model**
   - `src/core/futureThemeChainPublication/`
   - pure identity, uniqueness, Journal transition and recovery decisions
   - Node-only publication boundary declared
   - no browser or Formula Index mutation authority

5. **Ledger Core**
   - `src/core/futureThemeChainLedger/`
   - pure append-only record model, replay and derived-Current selection
   - no formal assets or product runtime

6. **Disposable Node prototypes**
   - `scripts/future-theme-chain/`
   - candidate creation and validation
   - Ledger, Journal and publication feasibility probes
   - process-crash and read-only recovery evidence collection

7. **Source-authority decisions**
   - [BRM-FUTURE-THEME-CHAIN-NOTE-SOURCE-AUTHORITY-DECISION-V1.md](BRM-FUTURE-THEME-CHAIN-NOTE-SOURCE-AUTHORITY-DECISION-V1.md)
     selects `notes` as canonical and `datasetNotes` only as a mutually exclusive
     compatibility alias
   - [BRM-FUTURE-THEME-CHAIN-PRESENTATION-IDENTITY-DECISION-V1.md](BRM-FUTURE-THEME-CHAIN-PRESENTATION-IDENTITY-DECISION-V1.md)
     separates Future presentation identity and provenance from Native and
     Reviewed sources

### NOT_PROVEN

- formal publication safety;
- independent exclusive-Writer proof;
- Windows power-loss-durable Journal behavior;
- durable atomic Current replacement;
- a formal Ledger as the product source;
- real Future product assets;
- verified historical authenticity;
- a source-verification receipt supporting `VERIFIED_SOURCE_DATA`.

### Capability Classification

| Capability | Classification |
|---|---|
| UNIT-C validation and normalization | Production-capable Core foundation; not by itself a Reader |
| Future presentation adapter and model | Implemented presentation foundation; no product source route |
| Presentation validator | Implemented strict derived-model foundation |
| Future persistence contract | Architectural contract; no product implementation |
| Future publication Core | Pure feasibility/architecture foundation |
| Disposable Ledger and Journal | Disposable feasibility implementation only |
| Recovery evidence collector | Read-only disposable evidence capability |
| Present Future asset or Reader | **Not implemented** |

## 2. Reader Source Options

### Option A - normalize raw Future input in the browser

Reject. Raw input lacks publication confirmation and source authentication.
Browser normalization cannot establish that a Future snapshot is current,
immutable or independently published.

### Option B - read disposable Candidate SQLite directly

Reject. A Candidate is review/build state, not a product state. It may be
partial, rejected, changed or withdrawn. Candidate bytes must never bypass
Manifest and Published status checks.

### Option C - read a mutable Current JSON pointer and follow it

Reject as the primary source. The repository's Windows Current replacement
atomicity, independent Writer exclusion and pointer durability are not proven.
It must not become read authority merely because it is the current pointer
file.

### Option D - read immutable Published Revision pair

**Selected for U5.1 source direction.** A formula-specific immutable Revision
directory or pair contains:

- exact SQLite bytes;
- an exact JSON Manifest;
- immutable Formula/Dataset/Revision/source identity;
- exact `preparedContentSha256` and `sqliteSha256`.

The pair is opened only through a read-only asset capability. The Reader
may expose data only after both files are reopened, bound and verified.

### Option E - read Ledger-derived formula Current

**Selected as the intended future Current-selection authority, but not as the
Reader's only accepted mechanism.** A formal, separately proven Ledger may
derive the formula-specific Current by replay and verified publication
evidence. It cannot be used until Ledger, independent verification and formal
publication mechanisms are accepted.

For U5.1, a product asset registry or read capability may supply the selected
immutable pair only through an explicit, verified Publication/Revision
receipt. Ledger replay and disposable Ledger scripts remain outside U5.1.

## 3. Selected Reader Source Direction

**DECIDED**

The future product Reader SHALL be a read-only consumer of a **verified
Published immutable Revision snapshot**. It SHALL not consume:

- raw UNIT-C input;
- disposable Candidate SQLite;
- DRAFT or VALIDATED Candidates;
- an unverified journal or ledger state;
- historical Mark/Luke assets;
- synthetic fixtures as a product fallback;
- mutable product fallback data.

The minimum source tuple is:

```text
formulaId
+ datasetId
+ publicationId
+ revisionId
+ manifestSha256
+ sqliteSha256
```

The Manifest binds the same identities and exact hashes. Publication status
must be `PUBLISHED`. The Reader must reject a mismatch even if all data except
the mismatch is valid.

Before formal Ledger or asset cutover, no product Future source is registered.
Accordingly a real U5.1 composition MUST remain unavailable rather than invent
or point at a synthetic Future asset.

## 4. Candidate Versus Published Current

**DECIDED**

Three states remain distinct:

1. **Candidate**:
   - no product visibility;
   - may be structurally normalized or candidate-validated;
   - not Current;
   - never a Reader source.

2. **Published Revision**:
   - immutable SQLite/Manifest pair;
   - exact hashes and identities verified;
   - eligible only for explicit Revision-addressed reads.

3. **Published Current**:
   - formula-specific selection of one exact Published Revision;
   - may change only through a separately authorized Publication lifecycle;
   - must be derived from verified publication evidence rather than directory
     presence, Revision number, timestamp or filename.

The Reader may accept an explicit Revision tuple for an immutable read, and
may accept formula-specific Current selection only after independent
verification. Candidate or revision-number-only requests are not equivalent to
Current selection.

## 5. Formula, Dataset and Revision Identity Preservation

**DECIDED**

The Reader preserves three separate identity layers:

| Identity | Authority |
|---|---|
| Formula | exact UNIT-C Formula ID and expression mapping |
| Dataset | opaque `datasetId` plus stable `datasetCode` |
| Revision | opaque `revisionId`, display `revisionNumber`, parent/supersedes lineage |

The Presentation key is derived only from Formula ID + Dataset ID + Revision
ID. Formula expression and Revision number are display or validation data, not
identity substitutes.

The package Manifest and SQLite metadata must agree on Formula, Dataset,
Revision, source identity and Publication identity. Publication ID is opaque
and must not be inferred from the Revision ID.

## 6. Immutable Snapshot and Read Consistency

**DECIDED**

The Reader SHALL establish one immutable read snapshot per request:

1. resolve the exact formula/Dataset/Revision or formula Current;
2. read and verify the Manifest;
3. read exact SQLite bytes and verify `sqliteSha256`;
4. verify the Manifest hash against exact Manifest bytes;
5. reopen one isolated SQLite copy;
6. verify schema/application/user versions;
7. verify foreign keys and integrity;
8. verify complete Dataset/Formula/Revision/source metadata;
9. perform complete semantic read-back;
10. normalize and validate UNIT-C data or the persisted read model;
11. freeze the final presentation model and snapshot result.

A read starts and resolves against one snapshot only. The Reader must not
permit one half of a Manifest/SQLite pair to come from the old snapshot and
the other half from a new snapshot.

Hash mismatch or identity drift is terminal for that read. The Reader must not
retry with an older asset, a Candidate or historical data. Navigation within
the resolved snapshot may remain local, but a later read should re-resolve
and reverify the selected source rather than silently retaining stale bytes.

Concurrent publication or file replacement must not produce mixed pair reads.
The Platform read boundary may use isolated bytes or an atomic package receipt;
it must not expose live mutable database handles to presentation.

## 7. UNIT-C Validation and Normalization Pipeline

**DECIDED**

The read pipeline SHALL be:

```text
Published snapshot receipt
  -> Manifest verification
  -> exact SQLite reopen
  -> complete persistence read-back
  -> UNIT-C-compatible normalized payload validation
  -> deterministic normalization
  -> Future presentation projection
  -> frozen immutable presentation result
```

The repository currently has a reusable UNIT-C validator and normalizer and
`presentFutureThemeChain`. U5.1 should reuse these only after source verification
and persisted read-back establish a complete snapshot.

The Reader MUST NOT:

- infer Formula from title or expression;
- infer Dataset from filename or asset directory;
- infer Revision from number or modification time;
- merge or repair incompatible records;
- silently replace invalid arrays or unknown fields;
- accept `n+755`;
- treat structural normalization as publication evidence.

Validation issues and snapshot/source issues remain separate result classes.

## 8. Option C Note Source Authority

**DECIDED**

The reader pipeline consumes canonical normalized `notes` only.

The U5.1 snapshot validator must accept:

- `notes` alone;
- `datasetNotes` alone as a compatibility alias;
- neither property as canonical `notes = []`.

It must reject:

- simultaneous own-properties `notes` and `datasetNotes`;
- duplicate Note IDs;
- invalid Chapter scope;
- non-array selected Note collections;
- Presentation merge or fallback behavior.

The presentation adapter must not reintroduce `datasetNotes` and must preserve
Dataset versus Chapter Note scope. It must leave `noteSpecific` opaque.

## 9. Reader Result and Error Contract

**PROPOSED**

One capability should expose read outcomes rather than throwing only generic
exceptions:

- `READY`:
  - exact snapshot identity;
  - exact hashes;
  - publication status;
  - frozen presentation model;
- `UNINITIALIZED`:
  - no valid formula Current exists;
- `SELECTION_REQUIRED`:
  - no explicit Revision or formula selection was supplied;
- `NOT_FOUND`:
  - the requested formula/Dataset/Revision is absent;
- `INVALID_REQUEST`:
  - malformed or mismatched identity request;
- `INVALID_MANIFEST`:
  - malformed or unsupported Manifest;
- `HASH_MISMATCH`:
  - Manifest or SQLite exact-byte mismatch;
- `SCHEMA_MISMATCH`:
  - unsupported or mismatched schema/header;
- `IDENTITY_CONFLICT`:
  - Formula/Dataset/Revision/source/Publication disagreement;
- `CORRUPT_SNAPSHOT`:
  - unreadable SQLite, integrity/foreign-key or complete read-back failure;
- `RECOVERY_REQUIRED`:
  - interruption or ambiguous Current evidence;
- `MANUAL_INTERVENTION`:
  - ledger fork or conflicting Publication evidence;
- `SOURCE_UNAVAILABLE`:
  - asset capability, file or Platform read failure.

Error objects SHALL preserve a stable code and identity context. They SHALL not
contain hidden fallback data or silently report `READY` after partial read.

No error may reinterpret a Candidate, synthetic fixture or historical asset as
a valid Current.

## 10. Read-Only Guarantees

**DECIDED**

The Reader:

- performs no SQLite write;
- creates no Candidate;
- changes no Dataset or Revision;
- does not append Ledger records;
- does not write a Journal;
- does not replace a Manifest or SQLite file;
- does not switch or derive a physical Current pointer;
- does not change the Formula Index;
- does not persist presentation models;
- does not mutate History or Research;
- does not mutate source or publication data.

Candidate validation remains an upstream Node-only process. Presentation and
UI remain pure consumers of a read capability.

## 11. Platform Boundary

**DECIDED**

Dependency direction:

```text
Presentation
  -> Application read capability
  -> Core source/validation contracts
  -> Platform read-only asset port
```

Core must not import filesystem, SQLite or browser APIs. Platform owns:

- asset location/configuration;
- exact byte reads;
- hash verification;
- isolated SQL.js/database reopening;
- Manifest parsing and source registry access;
- read failures and permission outcomes.

Application owns read orchestration and result classification. Presentation
receives only a validated immutable read model or structured error.

Production browser Platform must not import Node lifecycle modules or
`scripts/future-theme-chain/`. Development-only injection may use synthetic
fixtures, but it must not make synthetic data eligible as product or historical
data.

## 12. Presentation Adapter Integration

**PROPOSED**

Reuse `presentFutureThemeChain` after the snapshot pipeline has produced
one validated, normalized Future input payload and one verified identity
receipt.

The reuse boundary is:

```text
verified snapshot
  -> normalized FutureThemeChainInputV1
  -> presentFutureThemeChain(input, identityStatus)
  -> validateThemeChainPresentation(model)
  -> frozen ThemeChainPresentationModel
```

The identity status remains `UNVERIFIED_SOURCE_DATA` unless a separately
authorized and trusted verification contract exists. Publication verification
and historical/source verification are separate:

- Publication verification proves asset/Manifest/Revision integrity.
- Source verification would be required for `VERIFIED_SOURCE_DATA`.

The existing `SYNTHETIC_TEST_DATA` status remains test-only. The Reader must
reject it for production source selection.

The shared presentation component may render the resulting generic model. No
Future-specific UI route or shared-component cutover is required for U5.1.

## 13. Historical Data Isolation

**DECIDED**

Future Reader reads are isolated from existing Native and Reviewed data:

- no historical Mark/Luke asset fallback;
- no reuse of historical v3 publication status;
- no migration or rewriting;
- no sharing of a Future formula-neutral database with historical v3;
- no automatic projection of Future Chapters or Steps into historical assets;
- no selection of a historical Revision from a Future identity collision.

Native and Reviewed presentation branches remain unchanged.

## 14. Rejected Alternatives

| Alternative | Decision |
|---|---|
| Browser raw-UNIT-C normalization | Reject as product source |
| Direct disposable Candidate read | Reject |
| Mutable Current pointer as sole authority | Reject until separately proven |
| Ledger only without asset verification | Reject |
| Revision number as Current authority | Reject |
| Directory presence or modification time | Reject |
| Silent fallback to another formula, Revision or asset | Reject |
| Merge `notes` and `datasetNotes` | Reject |
| Claim verified source because structure validates | Reject |
| Reuse historical v3 schema as Future-neutral storage | Reject |
| Browser/Node mutation or publication wiring | Reject |
| Direct UI SQLite access | Reject |

## 15. Remaining Risks

- **NOT_PROVEN**: formal asset publication and Formula Index cutover.
- **NOT_PROVEN**: Ledger-to-Product trust and independent multi-Writer safety.
- **NOT_PROVEN**: power-loss-durable Journal/Manifest/SQLite/Current behavior.
- **NOT_PROVEN**: real product source verification and
  `VERIFIED_SOURCE_DATA`.
- **NOT_PROVEN**: real product caller impact of the `datasetNotes` compatibility
  alias.
- **NOT_PROVEN**: a browser asset transport that remains exact and atomic
  across package replacement.
- **RISK**: a stale formula-specific selection can appear Current unless each
  read binds to one complete and verified snapshot.
- **RISK**: external package mutation between Manifest and SQLite reads could
  create mixed state unless the Platform returns one immutable package receipt.
- **RISK**: persisted fields may differ from the original normalized payload
  unless complete semantic read-back is enforced.

## 16. Minimal U5.1 Implementation Proposal

**PROPOSED**

U5.1 should add only a read-only Application/Platform capability:

1. define a narrow read-only `FutureThemeChainReaderPort`;
2. add one Core request/result model for exact snapshot selection;
3. add Platform-local publication receipt and Manifest/SQLite verification;
4. add an isolated reopened-SQLite read path;
5. reuse UNIT-C validation/normalization and
   `presentFutureThemeChain` only after verified read-back;
6. expose structured `READY` and failure outcomes;
7. keep candidate, publication and Ledger mutation code outside U5.1;
8. add synthetic and fake-capability tests with no real product assets;
9. require no UI cutover or real asset registration.

A suggested implementation surface is:

- `src/application/futureThemeChain/`:
  read orchestration and immutable result types;
- `src/platform/`:
  read-only asset and isolated SQLite adapter;
- existing `src/core/futureThemeChain/`:
  unchanged validation and normalization;
- existing `src/application/themeChainPresentation/`:
  reuse only `presentFutureThemeChain` and strict validation.

No package/layout decision changes unless a later unit separately authorizes
the source registry.

## 17. U5.1 Acceptance Gates

**PROPOSED**

U5.1 must pass:

- exact Formula/Dataset/Revision/Publication binding;
- exact Manifest and SQLite SHA-256 verification;
- schema/application/user/header verification;
- foreign-key and integrity verification;
- complete snapshot read-back before presentation;
- no Candidate or DRAFT exposure;
- no synthetic or historical fallback;
- no mixed Manifest/SQLite snapshot;
- no fallback after hash or identity mismatch;
- canonical `notes` authority and mutual exclusion;
- `n+755` rejection;
- frozen presentation output;
- deterministic same-snapshot result;
- explicit unavailable/recovery/error outcomes;
- Platform dependency-direction proof;
- no write, Ledger append, Journal, pointer switch or asset mutation;
- no UI/Formula Index cutover;
- no historical asset modification;
- no formula or source identity inferred from display text.

## 18. Explicit Non-Authorization

**DECIDED**

This decision does not authorize:

- Reader implementation;
- Future source registration;
- real asset publication;
- a mutable or derived Current pointer implementation;
- a formal Ledger cutover;
- Formula/Dataset/Revision database schema changes;
- Candidate persistence implementation;
- Publication/Recovery implementation;
- Formula Index cutover;
- formula Workspace integration;
- shared UI or presentation cutover;
- historical SQLite migration or mapping;
- a native publication adapter;
- `VERIFIED_SOURCE_DATA` status;
- Formula/Member/Step semantic changes;
- Modification of historical data or assets;
- Formula or revision winner inference.

## 19. Final Architecture Decision

**DECIDED**

The minimum safe Future Product Reader source is a **verified immutable
Published Revision pair**: exact Manifest plus exact isolated SQLite bytes,
bound to Formula, Dataset, Publication and Revision identities.

The formal formula-specific Current remains a derived publication view, not a
mutable read file or a sufficient authority without independent publication
evidence. Disposable Candidate, Ledger, Journal and publication code is
feasibility-only and must not provide product read fallback.

**PROPOSED**

U5.1 is a read-only snapshot Reader boundary that reuses UNIT-C validation,
normalization and `presentFutureThemeChain`, with strict Platform verification
and structured failures. No UI cutover or real source registration is included.

**NOT_PROVEN**

Formal publication, Ledger, atomic Current, power-loss durability, real asset
availability and source authenticity remain unproven.

**DEFERRED**

Formal publication, Ledger cutover, source verification, Formula Index
integration, historical mapping and shared UI implementation require later
separate authorization.
