# Bible Research Workbench

## KJV native Fingerprint asset

The independently supplied KJV Gate B corpus is imported deterministically as a
separate native schema-v2 Fingerprint asset at
`assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite` (66 Books, 1,189 Chapters,
5,361 Steps). Browser Fingerprint reads select exact WorkCode: KJV uses native
KJV, CUVS retains native CUVS, and unknown Works have no native asset. The
CUVS-to-KJV projection guide remains experimental rather than default or
automatic failure fallback. The read-only asset and English KJV observations
do not alter Scripture, History or Research. Source identities and acceptance
are recorded in `docs/architecture/BRM-KJV-NATIVE-FINGERPRINT-ASSET-V1.md`.

## Development-only KJV-to-JND Fingerprint projection

The reviewed development-only guide at
`assets/fingerprint-projection/kjv-to-jnd/KJV-TO-JND-FINGERPRINT-PROJECTION-GUIDE-V1.json`
projects native KJV Fingerprint observations onto quarantined JND Scripture for
display only. Only reviewed identity or explicit mapping decisions are eligible;
cross-Chapter, empty-target, semantic-alignment-required, unresolved and unknown
Step decisions are suppressed per Step without hiding JND Scripture. The runtime
requires KJV-native source and JND target identities, preserves the KJV source
attribution, and does not create or ship native JND Fingerprint data. The guide
is not included in production builds.
John 1 is a reviewed identity Chapter: its five KJV Steps project to JND verses
1–51, while the unmatched JND verse 52 remains visible and uncolored. In
Proverbs 31, the empty-target Step and other ineligible Steps remain uncolored;
the source-empty JND verse 10 remains visible.

## CUVS-to-KJV Fingerprint structure projection UI-01

KJV Scripture uses the reviewed CUVS Fingerprint guide for display-only
structure coloring: same canonical Chapter and Verse by default, with three
reviewed explicit Verse mappings (Deuteronomy 13, Psalm 116 and 3 John 1).
Cross-Chapter projection is disabled; unmatched KJV Verses remain visible and
uncolored. The read model and Analysis identify CUVS as the Fingerprint source,
not a native KJV Fingerprint. CUVS native reads remain unchanged, and no native
KJV Fingerprint asset was published. The guide is the versioned product asset
under `assets/fingerprint-projection/cuvs-to-kjv/`.

## MULTI-WORK-SCRIPTURE-UI-01 development default

`npm run dev` opens the repository-relative `local-input/bible` read-only
through a development-only Vite file bridge and the existing browser multi-Work
Repository runtime. The development library contains CUVS and KJV, and may
include JND for review. JND remains `QUARANTINED_FOR_REVIEW`,
`productEligible=false`, and `developmentDisplayEligible=true`; its exact
`source-quality.json` issue report is retained and the UI identifies it as
development-only. Work selector options come from runtime Work enumeration,
and fresh physical panes prefer CUVS (left) and KJV (right) when both are
installed. Book labels use each Work's source title and abbreviation while
preserving the existing title-only CUVS/KJV labels. Missing or invalid
development files are explicit startup failures with the existing manual
directory selection available for recovery. Production builds do not include
the development bridge or local Bible files and retain their separate
user-authorized library selection. No install, remove, or download capability
is added.

## Bible Version Manager D2-A1

The toolbar's Manage Bible Versions dialog lists installed Scripture Works;
Left/Right Work selectors remain selection-only. The Application management
capability models inspect, verify, opaque local-package selection, install,
remove, refresh and read-runtime reopen, including distinct lifecycle outcomes.
Fake capability tests exercise mutations and deterministic pane fallback;
production uses read-only inspection with explicit transport-unavailable status
and disabled mutation controls. No approved browser-to-Node mutation transport
exists, and browser production must not import `scripts/bible` or Node mutation
APIs. This slice does not implement remote catalog/download, Fingerprint
installation, or History/Research mutation. The supplied D2-A specification
is `docs/architecture/BRM-BIBLE-VERSION-MANAGER-D2A-SPEC-V1.docx`.

The D2-A2 transport decision is
`docs/architecture/BRM-BIBLE-VERSION-MANAGER-D2A2-TRANSPORT-DECISION-V1.md`.
It selects one Unit B lifecycle with a narrow filesystem/runtime port and
platform-specific adapters, starting with a behavior-preserving Node extraction.
The existing Node CLI is the only available mutation transport: the browser
remains read-only and Capacitor has no filesystem bridge. Each future platform
adapter must independently prove exclusive mutation, publication and
interruption recovery before product mutation can be enabled. D2-A2.1 extracts
the Unit B filesystem/runtime operations into `scripts/bible/bibleLibraryPort.ts`
and the behavior-preserving Node adapter in `scripts/bible/nodeBibleLibraryPort.ts`.
The lifecycle still owns its journal phases, result codes and recovery rules;
the Node adapter retains root/source guards, exclusive synced writes, checked
replacement and cwd-independent sql.js initialization. No browser or Capacitor
mutation adapter or production mutation wiring is implemented.
`scripts/bible/mergedLibrary.ts` retains Node hash, path and pilot-only
publication helpers for existing callers; the lifecycle injects hashing,
source-path resolution and SQL.js initialization instead of using those helpers
directly. The SQLite row/manifest algorithms remain single-authority.

D2-A2.2 tested the direct Windows PWA filesystem transport in Microsoft Edge
157.0.4341.46 on Windows 11 Pro. The bounded disposable probe found that
`getFileHandle({create:true})` gave both lock contenders success in 20/20 races,
and directory handles exposed no move primitive for staging/sources/trash.
Checked replacement was not proved race-safe. The decision is NO-GO for a
direct browser `BibleLibraryPort` adapter in the tested environment; see
`docs/architecture/BRM-BIBLE-VERSION-MANAGER-D2A2-WINDOWS-PWA-FEASIBILITY-V1.md`.
Production Manager mutation remains transport-unavailable. A different
transport requires a separate product decision and authorization.

The separately authorized D2-A2.3 Windows native/local-host foundation selects
a development-only Node host as that transport's first read-only boundary.
It exposes health, inspect and verify over an origin-restricted, session-token
protected loopback protocol and invokes the existing Unit B lifecycle directly.
The host owns its explicitly configured root; the browser supplies no library
path. The standalone development probe is independent of ordinary startup.
Production Manager install/remove remains transport-unavailable; package
selection, mutation, reconciliation, downloads and Windows packaging are
deferred to separately authorized slices. The bounded contract is
`docs/architecture/BRM-BIBLE-VERSION-MANAGER-D2A2-WINDOWS-HOST-CONTRACT-V1.md`.

## Node Bible library sql.js initialization

The Node-only Bible library lifecycle uses `scripts/bible/initializeNodeSqlJs.ts`
to load the installed sql.js WASM relative to the installed package, independent
of the working directory. Durable reopen, candidate validation, initial
creation, and the disposable pilot share this loader. The browser Platform
initializer retains its Vite asset URL and does not import Node modules.
An interrupted operation with a lock but no journal is not automatically
recoverable; recovery requires separate proof that no publication occurred.

## Disposable multi-Work Bible merge pilot

The V1 specification in `docs/architecture/BRM-MULTI-WORK-BIBLE-LIBRARY-SPEC-V1.docx` governs a bounded Node-only pilot in `scripts/bible/`. It validates read-only CUVS/KJV source packages and a temporary merged metadata SQLite, materializes physical and parent IDs at install from actual per-table MAX(_id), and routes whole TXT bytes by a safe Work-specific relative `scripturePath`. Deletion does not renumber survivors. A deleted trailing range can be reused by the current-MAX rule; a middle hole below a surviving later Work cannot. The pilot does not publish `local-input/bible`, change the production/browser runtime, store Scripture text in SQLite, implement UI/downloads, or change Fingerprint/History data. Permanent library lifecycle and locking belong to a later authorization.

## UI Compact Controls Pass

The desktop landscape Version toolbar groups the separate left/right Work
selectors and Manage Bible Versions. The shared comparison action bar appears
above the Scripture panes and contains physical Comparison base, History, Swap,
shared Structure, shared Fingerprint analysis, and Theme Chain controls. The
chapter region has one shared session-only Structure preference (ON by default)
and one shared Fingerprint analysis control (OFF by default). Each pane puts compact Book, Chapter and absolute
chapter controls after its heading; its development-only structure mode control
sits below the chapter-copy action, with source and range guidance in a collapsed
disclosure after the locator. The Candidate panel does not own Base. Analysis ON
implies Structure ON; Structure OFF closes both analyses.
Each pane retains its own Fingerprint read/result and active Step interaction;
a Step marker opens shared Analysis at that pane's exact Step without selecting
a Verse. Closing Analysis clears transient interaction and restores focus to
the shared control. Presentation toggles never write History or Research. This
pass does not add phone support, floating Fingerprint details, persistence or
Fingerprint semantic changes.
The historical per-pane preference descriptions below record earlier baselines
and are superseded for visible controls by this pass.

## Unified Theme Chain Presentation — Phase 0 frozen / Phase 1 accepted

`docs/architecture/BRM-UNIFIED-THEME-CHAIN-IMPORT-PRESENTATION-SPEC-V1.md`
is approved for phased implementation. Phase 1 adds only an immutable,
read-only Application Presentation Model, validator, structured mapping errors,
and pure Native/Reviewed adapter foundations. Revision source kinds and
authority remain unchanged; `NATIVE_CHAPTER_PAIR` is presentation entry
context only. No UI cutover, persistence/schema, importer, Reader, research
asset, History, or Research mutation is included. Existing renderers remain
until later separately bounded cutover slices pass their regressions.

Unified Theme Chain Phase 1 is **IMPLEMENTED / INDEPENDENTLY ACCEPTED** at
`c07b6584abd937358989ff44a5bf60b792ca3988`. The original independent
implementation audit's **REJECTED** verdict remains historical; the final
controlled independent re-audit closed **UTC-P1-REAUD-001** after bounded
remediation. The governing specification's implementation history records
the exact checkpoints.

No Phase 2, Phase 3, shared-component implementation, or UI cutover is
authorized by this acceptance or status reconciliation.

### W1 Development-only Reviewed presentation preview

The bounded W1 wiring is a development-only preview enabled at startup only
with the exact query `?themeChainPresentation=shared-reviewed`. The existing
Theme Chain entry routes exclusively to either the Reviewed panel or
`SharedThemeChainResearchView`; the default and production paths remain on the
existing Reviewed panel. The preview reuses the already-loaded authoritative
Reviewed Overview/Dataset and its Reader, loads the corresponding chapter
details and notes, and builds its model through `presentReviewedThemeChain`
and `validateThemeChainPresentation`.

Loading, Ready, Empty, Unavailable, and Error remain distinct; Retry is
available only for Error. Monotonic request generations reject stale loads.
Navigation and Step selection are preview-local. W1 does not perform Reviewed
or Native cutover, change shared Presentation internals or Reader/model/
validator/asset contracts, render both presentations, or write History or
Research. This preview does not authorize Phase 2, Phase 3, or product UI
cutover.

## Functional acceptance and Git hygiene policy

Functional correctness and bounded acceptance take precedence over cosmetic
Git whitespace and line-ending hygiene.

Git whitespace / EOL checks are NOT implementation or acceptance gates.

Agents MUST NOT run, require, or rely on:

- `git diff --check`
- `git diff --cached --check`
- `git -c core.whitespace=... diff --check`
- equivalent Git whitespace, CRLF, LF, or EOL hygiene validation

Such checks MUST NOT be used as:

- a stop condition
- a rollback trigger
- a prerequisite for commit
- grounds to delay an otherwise accepted implementation
- grounds to rewrite files whose functional content is valid

Do not modify `.gitattributes`, `core.whitespace`, `core.autocrlf`, repository
Git configuration, or established file line endings merely to satisfy
whitespace/EOL diagnostics.

Do not normalize CRLF to LF, or LF to CRLF, solely for Git hygiene.

Required repository-scope checks remain:

- expected HEAD/baseline
- `git status --short --untracked-files=all`
- staged versus unstaged state
- `git diff --name-status`
- exact authorized changed-file set
- relevant frozen byte identities
- deterministic generated-output identities

Commit policy:

When all explicitly authorized substantive functional gates pass, the Agent
SHOULD COMMIT the bounded implementation promptly rather than keeping a large
validated worktree uncommitted.

Do not invent additional hygiene gates after the substantive gates are green.

Substantive failures such as parser/validator failures, test failures, build
failures, frozen-identity regressions, unexpected database writes, incorrect
scope changes, or nondeterministic canonical output remain valid stop
conditions.

A later defect may be corrected by a later bounded commit. Commit history is
allowed to evolve; a working and validated implementation should not be held
indefinitely for nonfunctional perfection.

This policy supersedes earlier whitespace/EOL gate requirements in this file.
Earlier validation and stop reports remain historical evidence, not current
instructions to repeat those checks.

## Separately authorized FP-UI-DEFAULT-STRUCTURE-01

The adopted product authority is
`docs/architecture/FP-UI-DEFAULT-STRUCTURE-01-Product-Decision.docx`.
Its separately authorized implementation keeps Structure ON by default in each
physical Scripture pane, with Analysis CLOSED and no active Step. The existing
`PassageFingerprintPanel` wrapper remains the sole per-pane read owner; Structure
and Analysis share its exact current validated result and projection. Neither
disclosure nor Structure preference gates the read lifecycle or creates a second
query authority. Scripture startup remains nonblocking.

Structure preference is session-only physical-pane presentation state, separate
from Scripture content, History and Research. ON persists across uncovered
passages and reappears on covered passages; OFF persists across navigation.
Swap exchanges Scripture content, not physical preferences. Analysis OPEN
implies Structure ON. Close clears active/focus/hover interaction, restores
opener focus without scrolling, and retains neutral Structure. Explicit OFF
closes Analysis and removes all production decoration. A Step-start marker opens
Analysis at that exact Step without changing Verse selection. Existing complete
request identities reject obsolete results; invalid projections retain factual
Analysis while disabling unsafe decoration without selecting a winner.

Ordinary `npm run dev` needs neither a special URL nor an evidence environment.
Historical A/B decoration is suspended per pane only while production Structure
is effectively visible, independently of Analysis. No presentation-only
History/Research/Fingerprint writes or cross-restart preference persistence are
implemented. The protected DOCX files and production SQLite remain byte-identical
with no asset sidecars, schema/importer/Core/Application/Platform changes or FP03.
Local validation passed 352 focused tests, architecture/Node-import and importer
regressions, build, strict affected-test TypeScript, and the default suite
(74 files / 1,992 passed / 1 existing skip). Normal-URL Edge checks covered real
Genesis/Numbers, uncovered John, marker/close/OFF behavior, keyboard controls,
physical Swap/History/candidates, zero presentation-only IndexedDB write
transactions, 400px layout and actual forced-colors rendering.
This is implementation/local validation, not independent acceptance or
authorization of a subsequent unit.

## Separately authorized UI-03 Fingerprint Scripture structure overlay

This section records the accepted historical UI-03 baseline. Its independent
audit at `c074a78a27d03a64d3c3fbedf03b52d4d8476595` returned ACCEPT with zero
findings; panel-open visibility and close-removes-overlay were intentional PASS
behavior, not defects. FP-UI-DEFAULT-STRUCTURE-01 above supersedes only that
visibility/interaction ownership and is not UI-03 remediation.

The bounded production overlay follows the unchanged supplied
`docs/architecture/UI-03-Fingerprint-Scripture-Structure-Overlay-Visual-Spec.docx`.
Ordinary `npm run dev` needs no special URL or evidence environment. UI-02's
lazy, hash-verified read capability and single request lifecycle remain the
asynchronous authority; presentation has no SQLite or persistence capability.

`src/application/fingerprint/projectPassageFingerprintStructure.ts` validates
stored Step sourceRange strings using the existing canonical Core preparation
parser, extracted unchanged into `fingerprintSourceRange.ts` with its previous
export preserved. It validates containing Passage, Work, Step order/identity and
non-overlap before returning canonical inclusive ranges. The real asset's 187
chapter Artifacts / 984 Steps have no overlapping ranges. Invalid or overlapping
results explicitly disable decoration while retaining all factual panel data;
no winner or future overlap-resolution policy is inferred.

Presentation assigns four pale tokens by `(stepOrder - 1) % 4`, solely positional,
not theological, epistemic, confidence, correctness or correspondence semantics.
Each physical pane independently owns panel, loaded result and focused/active
Step. Summary focus/hover and activation synchronize with separate Scripture
Step-start buttons; repeated activation retains selection. Verse buttons and
accessible names stay unchanged. Overlay interaction performs no Scripture
reload/selection, History capture or Research mutation. At that baseline, close clears decoration
and active state, restores opener focus and preserves Scripture scroll; reopen
starts unselected. Navigation, Work/Verse queries, Swap, replay, replacement,
unmount and empty/failure results invalidate obsolete decoration immediately.

Step label/range/stored summary are primary; structural observations and
technical/Resolution facts remain expandable. Textual starts, rules, native
keyboard controls, aria-current and visible focus supplement color. Forced-colors
retains boundaries and active/focus outlines; narrow content wraps without
shrinking Scripture text. Normal-URL Edge checks covered real Genesis 1 and
Numbers 1 (six Steps each), uncovered John 1, independent panes, exact close
scroll/Verse retention, History/Swap/candidates, 400px and forced-colors emulation.
Focused, architecture/Node-import, UI-01/UI-02, historical preview, importer,
build and strict affected-test checks passed; the default suite passed
74 files / 1,988 tests with one existing skip.

At that baseline, the development-only historical A/B preview was unchanged
except that its decoration was suspended while the production panel was open.
The SQLite asset and supplied DOCX remain byte-identical; no sidecar, database
write, schema/migration, importer/provisioning change, UI-04 or FP03 is included.
The evidence-directory variable is test-only. Implementation/local validation
does not establish independent acceptance or authorize another unit.

## Separately authorized UI-02 Passage Fingerprint panel

Ordinary `npm run dev` exposes an independent inline Fingerprint analysis
disclosure in each physical Scripture pane, without a URL flag or
`BRM_CUVS_EVIDENCE_DIRECTORY`. Scripture still opens through the existing
user-approved package flow. `src/main.tsx` composes one lazy shared
`createBrowserPassageFingerprintRuntime`; only Platform imports the published
asset URL, fetches and verifies its exact byte length/SHA-256, then opens an
isolated in-memory sql.js copy. Presentation receives only
`getForPassage(input): Promise<PassageFingerprintReadModel>`, delegating to the
unchanged Application `getFingerprintsForPassage` query.

Each pane uses its exact WorkCode and Core canonical OSIS chapter. A requested
Verse remains exact in Scripture. Fingerprint queries use that Verse only if
it exists in the loaded chapter; otherwise they use the minimum and maximum
loaded Verse identities (or issue no query if there are none). Loading,
populated, valid empty, unavailable capability, selection-needed, invalid-input and read/initialization failure
states remain distinct, with explicit retry for failures. All matching
Artifacts/Revisions and ordered Steps are displayed without inferred lifecycle,
winner or acceptance. Stored observations and neutral UNRESOLVED_OBSERVATION
outcomes remain separate. Native buttons/disclosures, labelled regions and
status/error announcements support keyboard access; closing restores opener
focus without Scripture navigation.

Pane request/resolution generations and replay state invalidate displayed
results immediately; effect cleanup and capability identity reject late results.
Panel state belongs to the physical pane, not History, Research or an active-pane
concept. Local validation passed focused tests, architecture/Node-import checks,
UI-01 and real-asset composition, importer regressions, build, strict affected
TypeScript and the default suite (72 files / 1,966 passed / 1 existing skip).
Normal-URL Edge checks verified real Genesis and Numbers, valid empty, navigation,
History, Swap and candidate behavior, with no observed console errors.

The UI-02 unit itself included no asset change, sidecar, source-database write,
schema/migration, import execution, historical overlay repurposing, UI-03 or FP03.
Implementation/local validation does not establish independent acceptance or
authorize another unit.

## Separately authorized UI-01 Passage Fingerprint read model

`src/application/fingerprint/getFingerprintsForPassage.ts` exposes the read-only
`getFingerprintsForPassage(reader, { workCode, passage })` boundary. Core
`FingerprintPassageReader` is implemented by the existing SQLite repository
with a passage SELECT and complete integrity-checked Revision reconstruction.
The general persistence port and schema v2 are unchanged. Application imports
only Core, never SQL, Platform implementations, file access or the asset path.

Passage uses existing single-book canonical OSIS chapter/verse coordinates,
with inclusive numeric interval intersection. WorkCode is exact, case-sensitive
and belongs to each Revision's witness, not the Artifact. All matching Revisions
are exposed in ascending revisionNumber; no current/accepted/winner is inferred.
Fingerprints sort by range start/end then code-unit Artifact key/ID; Steps by
stepOrder; Resolutions retain authored/persisted order and their explicit
ordinary/historical variants. The frozen detached projection includes stable
identities and domain content, not import extensions, hashes, clocks or pressure
storage flags. Existing verse upper-bound/Work-validation limitations remain.
Valid uncovered queries return fingerprints: []; invalid input throws typed
validation errors; persistence/integrity errors propagate without empty fallback.

Synthetic Application/SQLite tests cover isolation, ordering, intersection and
read-only behavior. The always-on real-asset integration test traverses Genesis
and Numbers through the Application query and verifies exact before/after asset
bytes, SHA-256 and directory entries. The repository receives only an isolated
in-memory sql.js byte copy. UI consumes this Application model, not SQLite.
The UI-01 unit itself included no asset change, schema/migration, visible UI,
UI-02, FP03, caching, import execution or production composition wiring.
Implementation validation does not establish independent acceptance.

## Separately authorized Grok provisioning artifact parser (FP03–FP06)

One pure parser, `src/core/fingerprint/preparation/grokProvisioningParser.ts`,
reads the Grok V0.5 / V0.5R artifacts (V0.5R only via `CORRECTION_V05R`) with
fail-closed ERROR diagnostics and terminal-count cross-checks; a separate
normalizer maps a valid parse to existing prepared chapters (Chinese book
aliases, PROJECT_LOCAL ordinals, pressure NOT_ASSESSED, verbatim content).
Real parse: 249/1163, 243/941, 250/1148 and 260/1352 chapters/Steps
(1,002 / 4,604). `npm run fingerprint:parse-grok` is read-only. No import,
SQLite write, schema change, UI change or Prepared publication is included; the
production asset and source TXT files remain byte-identical. This grants no
import or later-unit authority.

## Separately authorized Production Fingerprint SQLite importer V1

Production Fingerprint SQLite importer V1 is implemented for explicit FP01 /
FP02 selection, ordered FP01 first. `npm run fingerprint:import-sqlite` requires
`--database` and at least one `--project fp01` / `--project fp02`. Default is
dry-run; physical writes require `--execute`. Configure the protected read-only
evidence directory through `BRM_CUVS_EVIDENCE_DIRECTORY`.

The pure Application coordinator projects all selected inputs and preflights
all histories before any append. The existing SQLite repository exposes its
unchanged batch history inspection as a read-only capability and retains its
atomic initial-revision append. Node-only input loading and file publication
remain under `scripts/`, outside browser production code. Both disposable
acceptance commands reuse the same frozen/current input identity checks.

Whole-run file atomicity uses an isolated in-memory database, complete semantic
read-back/reopen verification, verified fsynced sibling bytes, exclusive-create
installation for new files and atomic replacement for existing compatible
schema-v2 files. Existing targets receive an exact-byte, exclusive-create sibling
backup. Concurrent target changes fail closed; installed-verification failures
restore the verified original, without overwriting later external changes.
An exclusive importer lock coordinates publication; other database clients must
be closed. Evidence/source/Prepared/Inventory/disposable paths, links, active
SQLite sidecars and incompatible/corrupt databases are rejected.

No schema migration, conflict merge, automatic correction or Revision 2 is
supported. All package effects remain in memory until the whole selected run
passes. Exact reruns are ALREADY_IMPORTED with no file/backup write. Original
importer implementation write tests used OS-temp disposable targets only;
the separately authorized production asset publication is recorded below.
Further user-database execution requires an explicit target and authorization.

Implementation validation with authorized read-only evidence: strict affected
TypeScript and production build PASS; ordinary `npm test` PASS (68 files,
1,906 passed, one pre-existing inventory test skipped). Real FP01 and FP02
projections retain 117/485/2,425 and 70/499/2,495 Artifacts/Steps/Resolutions;
the combined 187 initial revisions retain 984 Steps and 4,920 Resolutions.
OS-temp installed reopen, exact no-op rerun and both unchanged disposable
acceptance runners PASS. External evidence hashes, saved Prepared packages and
canonical acceptance databases remain unchanged. This establishes implementation
validation, not independent acceptance or user-database execution authority.

### Published production CUVS asset

The separately authorized production asset is
`assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite`: FP01 through FP06 (whole Bible,
66 books / 1,189 chapters), 1,189 Artifacts with unique keys, 1,189 initial revisions
(all Revision 1), 5,588 Steps and 27,940 UNRESOLVED_OBSERVATION Resolutions; zero
proposals/reviews. Byte length: 289927168. SHA-256:
`cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f`.
FP03-FP06 were published from Grok Prepared packages by the separately authorized
batch import (previous FP01 + FP02 asset: 42876928 bytes, SHA-256
`e33492a4678ad7d58d31573684818db88f121cdee16659735fbb10e28aba08b5`). Whole-Bible
coverage verification (`scripts/fingerprint/verifyWholeBibleCoverage.ts`): PASS.

Existing-asset execute idempotency is verified: PASS, FP01/FP02 both
ALREADY_IMPORTED, productionWritePerformed false, backupPath null, direct
byte-for-byte equality and unchanged directory contents with no sidecars.
Independent fresh reopen verified complete projected semantic equality,
schema v2, integrity/foreign keys, all 187 repository histories and
Genesis/Numbers reads.

The earlier DATABASE_PATH_REJECTED was reproduced as literal enclosing quotes
forwarded by a nested cmd.exe invocation, not an existing-file rejection.
The unchanged validator accepts legitimate new/existing files and rejects the
malformed Windows path at its colon guard. No path-safety rule was weakened;
links, protected paths, shared targets and sidecars remain rejected.
Validation: importer/path/application/real-input tests 3 files / 55 PASS;
TypeScript production check and build PASS; default full suite with authorized
evidence 68 files / 1906 PASS / 1 existing inventory test skipped.
All 20 snapshotted evidence/source/authority/disposable-file identities remained
unchanged. This publication grants no further import or generation authority.

## Separately authorized FP02 disposable SQLite acceptance

FP02 disposable SQLite import PASS. Run
`npm run fingerprint:validate-sqlite-import:fp02` with
`BRM_CUVS_EVIDENCE_DIRECTORY` for read-only validation of the saved Prepared
package. The existing projector now normalizes both the unchanged FP01 input
and validated `BRMPreparedFingerprintProject` V1 into one persistence path.
SQLite schema/version 2, persistence contracts and Artifact keys are unchanged.
No source, Inventory or Prepared output is regenerated or rewritten.

Prepared: 10405292 bytes; SHA-256
`05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921`;
packageIdentity
`07140c2cca1b3328c59148dc4cb4b19ffd016c2100a4ba46125c1e3e9fa56bde`.
Actual relational counts: `passage` 70, `textual_witness_ref` 70,
`vocabulary_snapshot` 1, `fingerprint_artifact` 70,
`fingerprint_revision` 70 (initial revisions only), `fingerprint_step` 499,
and `concept_resolution` 2495, derived by the projector.
`concept_resolution_alternative`, `concept_proposal` and `review_decision`: 0.
All 70 Artifact keys are unique and exactly match Prepared; WorkCode is CUVS,
with ordered coverage Num.1 through Deut.34.

Saved-file close/reopen with a fresh repository and complete semantic read-back:
PASS. Same-package re-projection/re-import on the reopened database:
ALREADY_IMPORTED, with unchanged SQLite bytes and semantic data.
One isolated-copy conflict: CORRECTED_IMPORT_REQUIRES_AUTHORIZATION, with
zero business writes and unchanged bytes. No Revision 2 or review was created.
The exclusive-create database and reports remain ignored operational evidence:
`local-output/fingerprint-provisioning/fp-provisioning-02/sqlite-validation/FP-PROVISIONING-02-BRM-IMPORT-TEST.sqlite`.
Existing outputs are preserved; no arbitrary database target is accepted.

This is disposable SQLite acceptance. Production/user database import has NOT
yet occurred and is not authorized by this result.
Validation: focused projector/import/SQLite suites 7 files / 181 tests PASS
(including FP01 regressions); strict affected TypeScript and build PASS;
default `npm test` 64 files PASS / 1 opt-in file skipped, 1840 tests PASS /
10 existing opt-in tests skipped (including FP06).

## Separately authorized FP02 Prepared package publication

`npm run fingerprint:prepare:fp02` uses the fixed corrected FP02 source and
matching Inventory V1, with `BRM_CUVS_EVIDENCE_DIRECTORY` for the existing
read-only evidence adapter. It reuses Core preparation, validation and
serialization; ownership comes from Inventory, not a copied chapter list.
Publication verifies a temporary sibling and installs it atomically without
replacement (hard link followed by temporary-name removal); identical existing
bytes are accepted and conflicting bytes are preserved. Saved JSON is parsed
and compared with the validated project, then compared byte-exactly against one
independently re-read source/Inventory/evidence preparation.

This authorization supersedes only the earlier in-memory-only FP02 publication
restriction below. No source correction, parser/Inventory change, Whole-Bible
Prepared Index, FP01 migration, production wiring or SQLite import is included.
Prepared package publication does NOT itself write SQLite.

Real FP02 Prepared package produced and saved-versus-rerun verified:
`local-output/fingerprint-provisioning/fp-provisioning-02/prepared/FP-PROVISIONING-02-BRM-PREPARED-PROJECT-V1.json`.
It retains 70 chapters / 499 Steps and 70 unique Artifact keys, with no diagnostics.
Package identity:
`07140c2cca1b3328c59148dc4cb4b19ffd016c2100a4ba46125c1e3e9fa56bde`.
Content hash / SHA-256:
`05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921`;
byteLength: 10405292. The generated JSON remains ignored local operational data.
Focused preparation regressions: 6 files / 468 tests PASS; strict affected
TypeScript and production build PASS; full suite: 64 files / 1844 passed /
1 existing opt-in skipped. FP01 and all external evidence remain byte-identical.

## Separately authorized FP02 corrected input finalization

This bounded finalization preserves the existing V05 terminal audit-field
ownership fix and its synthetic regressions. Only after an existing terminal
footer heading, plain uppercase underscore-separated audit names with safe
non-negative integer values may remain provenance-only despite a required-field
prefix. Complete required-field spellings, malformed/wrapped lookalikes and
lookalikes outside the terminal footer still fail closed. FP01_LEGACY behavior
and the frozen TXT parser remain unchanged.

The only authorized source edits are the S01 `relationToPrevious` values in
CUVS Num.14 (`RESPONSE` to `START`) and Deut.34
(`EXECUTION_OF_COMMAND` to `START`). All other source bytes remain unchanged.
The unchanged Whole-Bible Inventory runner regenerates only its three named
reports after the previous trio is preserved outside its canonical location.
The matching corrected source and fresh Inventory are retained after successful
functional validation; they remain ignored local inputs/outputs, not Git content.

Real FP02 preparation, validation and independent deterministic serialization
are authorized in memory only. This narrowly supersedes the earlier
Generalization/Inventory restrictions on those two source values, regeneration
of the named Inventory trio and in-memory replay, not any other boundary.
No FP02 Prepared publication, source-selection publication, Whole-Bible Prepared
Index, persistence/import execution, database write, external evidence change,
FP01 migration, production wiring or next unit is authorized.

Finalization substantive replay: PASS; corrected local source/Inventory retained.
The source is 411480 bytes, SHA-256
`8cc55f4cbdc35613800f526e300f96c50ae21a284680223d5069422fabb7b324`.
Fresh Inventory SHA-256:
`f69cb75d7dbe3b5673bffeda58a36dce0cd9967177e26531c062ad5ed104a879`.
Validation and Summary retain, respectively:
`df9a06b615032fd21896f2560de1ae11caf5fe2c02a726312ff209c0deec275f`
and `ffccc24940c4f42fe4df0773afe42ca2be1bde94a3d95cca36763a868fb12fd4`.
The original source/trio are preserved in session-local backups; no successful
corrected input is rolled back for hygiene.

Real preparation and validation passed twice from independently re-read inputs.
Both exact in-memory serializations are 10405292 bytes, with packageIdentity
`07140c2cca1b3328c59148dc4cb4b19ffd016c2100a4ba46125c1e3e9fa56bde`
and contentHash / byte SHA-256
`05b49681016f2e60d3dfc3971966c63f9cbabbae2212c421dd7cd5a852ba9921`.
Checks confirmed 70 ordered chapters, 499 Steps/sourceRange values, all 70 S01
START relations, complete 2246-verse coverage, 47 verbatim terminal footer
fields, four required-prefix collisions confined to provenance, 70 unique
artifact keys and empty diagnostics. FP01 Prepared remains byte-identical:
`1de50265fe321ddf2e068edaf12120231b9fdb5a6a6655b50a3d3525c78f51c2`.
External CUVS evidence, the other eight selected sources and unrelated local
outputs remain unchanged. No Prepared bytes or Prepared Index were saved.

Fresh substantive validation: preparation, preparation architecture, external
CUVS acceptance and legacy import regressions passed together (4 files /
457 tests); strict affected TypeScript and production build passed; default
`npm test` passed (63 files / 1840 passed / 1 skipped). No whitespace/EOL gate
was run. These are local functional results, not independent acceptance or
authority for publication or a later unit. Finalization ends at its bounded
Core/test/policy commit.

## Separately authorized Prepared Import Generalization Core V1

The bounded Unit 1 implementation lives in
`src/core/fingerprint/preparation/` and the Node-only
`scripts/scripture/CuvsLegacySqliteEvidence.ts`. It establishes pure
preparation contracts and validators using synthetic preparation inputs,
plus separately authorized read-only external CUVS evidence acceptance.
Implementation/local validation does not establish independent acceptance
or authorize a later unit.

`ScriptureEvidence` separates present text, present-empty text and explicit
missing lookup diagnostics. Its identity binds profile/version, WorkCode,
raw content/index/manifest/catalog identities and canonical mapping.
The CUVS adapter verifies all four frozen external files before use, opens
native SQLite with `readOnly: true`, executes SELECTs only, closes it, and
reuses the existing legacy verifier, strict decoder and Reader. Canonical
ownership, contiguous non-overlapping byte/character partitions, complete
chapter reconstruction and the 69 present-empty identities are checked.
Chapter content hashes bind exact raw UTF-8 slices, not normalized text.
Physical addressing and filesystem paths remain outside preparation Core.
The verified catalog's UTF-8 BOM is removed only for JSON parsing, after
raw-byte hash verification; content bytes are never normalized.
The adapter is a library with no executable entry point or CLI. It resides
outside production `src/` because the existing production Platform boundary
forbids Node filesystem imports throughout that tree. Strict affected-test
type-checking includes this Node-only library; no production import is added
and no existing architecture assertion is weakened.

Preparation authority distinguishes explicit reviewed selection, validated
Inventory V1 facts and currently re-hashed source bytes. Inventory identity
is its exact raw JSON SHA-256. No directory enumeration or filename ranking
selects sources. Ordered ownership, parser profile, evidence and selection
identities are bound together. FP01_LEGACY delegates to the unchanged frozen
parser and preserves its results, diagnostics and spans. V05 composes that
lexer with canonical PASSAGE validation, explicit aliases, canonical/local
CHAPTER ordinal metadata and optional/movement/correction/footer provenance.
Required semantic fields fail closed. Inventory-selected and parsed spans
remain separate; all three pressure dimensions remain NOT_ASSESSED.

The new WORK_AWARE_ARTIFACT_KEY_V1 uses a domain-separated canonical hash of
WorkCode, PASSAGE_FINGERPRINT type and canonical book/chapter identity.
It identifies a whole chapter independently of its current verse count,
source corrections, project/package identity, hashes, clocks or paths.
It does not migrate or replace existing FP01 Prepared Artifact keys.
Prepared-project identities bind the complete normalized/provenance payload
and authority, excluding themselves. Serialized-byte contentHash is separate.
The whole-Bible index model/validator requires complete ordered 1,189-chapter
ownership and verified ordered project packages, not totals alone. Index
construction in tests is synthetic and in memory; no publication is supplied.
Inventory V1's existing CUVS restriction remains unchanged.

External adapter tests are opt-in through `BRM_CUVS_EVIDENCE_DIRECTORY`;
without it they are explicitly skipped, not reported as acceptance. For the
authorized external directory, run `npx vitest run tests/platform/scripture`
with that environment variable set. Mutation probes use disposable OS-temp
copies only, never repository corpus copies or the original baseline.
Core preparation tests are always synthetic. No CLI, real FP02-FP06 Prepared
package, real whole-Bible index/output, persistence projection or SQLite
acceptance execution, database write, schema/migration, production/browser
wiring, UI, Concept adoption, review import or FP01 migration is authorized.
The frozen import/persistence/parser files, provisioning artifacts,
`local-input/`, `local-output/` and external evidence remain unchanged.

## Separately authorized Whole-Bible Fingerprint provisioning inventory V1

The bounded read-only Inventory V1 uses only the six operational projects'
top-level `artifacts/*.txt` under `local-input/fingerprint-provisioning/`.
FP01 selection remains exclusively governed by its unchanged source-selection
manifest, including raw hashes and the 117-chapter scope. FP02-FP06 require
exactly one top-level TXT each; no filename ranking or inferred winner exists.
The pure Core inventory under `src/core/fingerprint/inventory/` reuses the
Scripture canonical 66-book catalog, FP01 manifest validation and frozen TXT
field/Step parser. It uses PASSAGE blocks, not filenames, for identities;
the frozen parser's FP01-only semantic QC diagnostics are not whole-Bible
inventory policy. Inventory checks only chapter identity, STATUS and Step
sequence, not semantic correctness, usability or independent review.

`npx vite-node --script scripts/inventory-fingerprint-provisioning.ts` performs the
artifacts-only scan and injects raw-byte SHA-256 before decoding. WorkCode
precedence is manifest witness, explicit artifact declaration, then CUVS;
conflicts and selected non-CUVS sources fail closed. Expected-versus-actual
ordered identity equality, duplicates, project ownership, missing chapters
and structural diagnostics gate PASS, never chapter count alone.
Normalized UTF-8/CRLF line coordinates start at each PASSAGE and end at the
last parsed chapter/Step field, excluding trailing headers and run footers.
Source identity always uses the untouched whole-file bytes.

Only the three named deterministic JSON/TXT reports under ignored
`local-output/fingerprint-provisioning/whole-bible-inventory/` are published.
Identical reruns verify saved bytes; changed or partial outputs fail closed
and remain preserved. Links and arbitrary CLI paths are rejected. No source
artifact, SQLite database, Prepared Import, production/app, UI or frozen
persistence contract is modified. This unit neither replaces FP01's
117-chapter/485-Step acceptance profile nor authorizes source-selection
publication, parser generalization, import or any subsequent product unit.
The local read-only acceptance proved 6 projects, 9 selected artifacts,
66 books and 1,189 unique chapters from Gen.1 to Rev.22, with all hard-gate
issue counts zero and 5,588 selected Steps. FP01 remains 117 chapters and
485 Steps. Implementation validation is not independent acceptance.

## Separately authorized BRM Prepared SQLite acceptance import V1

The bounded `BRM_FP_PROVISIONING_IMPORT_V1` persistence projection consumes the
unchanged FP-PROVISIONING-01 Prepared Import bytes, manifest and externally
hash-verified four-source evidence bundle and supplied three-book CUVS corpus.
Core `src/core/fingerprint/import/projectPreparedFingerprintImport.ts` performs
no filesystem or concrete Platform work; hash and clock are injected. It
projects 117 chapter Artifacts/initial revisions, 485 Steps and 2,425 explicit
UNRESOLVED_OBSERVATION resolutions using the Prepared artifact keys and one
shared observation-only vocabulary snapshot. QC/BFC remain provenance, not
review decisions or usability judgments; no Concepts/proposals are created.
The approved D12 correction uses only the existing multiActionPressure,
multiParticipantPressure and granularityPressure booleans. All are false storage
encodings with NOT_ASSESSED provenance for each dimension, never assessed
negative findings. Unknown Prepared fields remain nested in provenance.

The concrete SQLite repository adds only `appendInitialRevisionsAtomically`;
one queued operation/BEGIN IMMEDIATE checks every target before writes, reuses
the private single-revision insertion logic and validates complete read-back
before COMMIT. Existing history or conflicting corpus witnesses cause zero
business writes. The projection classifies identical, partial and corrected
history as ALREADY_IMPORTED, PARTIAL_TARGET_HISTORY_CONFLICT and
CORRECTED_IMPORT_REQUIRES_AUTHORIZATION, with no skip/merge/Revision 2.
The general Core persistence port, ordinary validation semantics and schema
version 2 remain unchanged; no historical ambiguity compatibility is used.

`npm run fingerprint:validate-sqlite-import` is an ACCEPTANCE VALIDATION TOOL,
NOT PRODUCTION IMPORTER. Its only database target is the named disposable
`local-output/fingerprint-provisioning/fp-provisioning-01/sqlite-validation/`
`FP-PROVISIONING-01-BRM-IMPORT-TEST.sqlite`; existing files fail closed, even
with `--fresh`. Output-directory links and arbitrary target paths are rejected.
The tool checks frozen input hashes/counts, a real chapter-39 SQL rollback,
three zero-write conflict cases, exact relational counts, Prepared/persisted
semantic equality, and complete saved-file and re-export/new-instance equality.
Original TXT remains an external hash-bound bundle, not embedded source blobs.
Only ignored disposable acceptance outputs may be written. Production/app,
IndexedDB/cloud, UI/overlay, schema/migration, Concept adoption, review import
and FP-PROVISIONING-02 through 06 remain unauthorized. Implementation and local
acceptance validation do not confer independent acceptance or later authority.
At implementation validation time, the required focused suite, full default
suite, production build and strict affected type-check passed. Exact run counts
and output hashes remain in ignored validation artifacts.
The real 117-chapter disposable acceptance returned
SQLITE_IMPORT_ACCEPTANCE PASS with exact counts, chapter-39 rollback, three
zero-write conflict cases and both complete reopen comparisons. No automatic
commit, production/app, IndexedDB or cloud database write was performed.
The bounded review subsequently hardened exclusive three-file publication,
typed batch read-back errors and unknown Passage/witness provenance isolation.
All semantic, rollback and reopen gates precede publication; verified
temporary bytes are published without overwrites, with the PASS report last.
Publication failure removes only this attempt's temporary/published files.
These changes require fresh disposable acceptance; earlier outputs remain
preserved and do not establish acceptance of the revised implementation.

## Separately authorized A/B Fingerprint Scripture overlay preview

The bounded read-only presentation preview is enabled only in Vite development
with `?fingerprintOverlay=ab`. Normal development startup and production do not
load the historical A/B prepared fixtures. `src/dev/abFingerprintOverlayPreview.ts`
projects only display fields from the unchanged MY fixtures; the presentation
model validates single-chapter canonical ranges and complete ordered coverage.
CUVS Luke 15:11-32 has eight Steps; CUVS 1 Samuel 24:1-22 has five independent
Steps. Each physical pane owns OFF / SUBTLE / FOCUS and Step-detail selection
separately from Scripture selection, navigation and History. The existing aside
hosts compact original-summary details; colors are temporary presentation tokens,
not theology or cross-passage correspondence. No persistence, production import,
generation, Concept, D2 or frozen-phase semantic change is authorized by this
preview. Its implementation does not confer independent acceptance or next-unit
authority.

## Separately authorized Fingerprint SQLite persistence core V1

The bounded product persistence slice is IMPLEMENTED / INDEPENDENTLY ACCEPTED
(ACCEPT_WITH_NONBLOCKING_FINDINGS; record
`FP-SQLITE-F1-ACCEPTANCE-RECONCILIATION-001`), separately from FP-MVP-01 and
the frozen research phases below. The accepted baseline is
`7bf3b1851a7cf8a54313878d912671f967e68b1c`; future persistence-core work begins
from it or a later explicitly accepted descendant. The original implementation
checkpoint `10d9ba82985c1c863d2957dc8a1eefdac63cd533` (original review verdict
REJECT_PENDING_REMEDIATION) remains historical evidence of the F-1 defect, not
the current baseline. F-1 is CLOSED / REMEDIATED / INDEPENDENTLY ACCEPTED, with
predecessor-failure proof at `10d9ba8`; F-2 is CLOSED; the F-7 documentation
portion is CLOSED. Acceptance blockers: 0.
Its active boundary is
`docs/architecture/FINGERPRINT-SQLITE-PERSISTENCE-CORE-V1.md`.
Core types/validation live in `src/core/fingerprint/FingerprintPersistence.ts`
and `fingerprintPersistenceValidation.ts`; the Platform-owned
`src/platform/sqlite/SqliteFingerprintRepository.ts` reuses existing sql.js
initialization and SHA-256, with its separate `fingerprintSchema.sql`.
The version boundary is SQLite application_id/user_version (schema version 2), not the old
unwired schema or any frozen IndexedDB dataset. Passage uses exact canonical
OSIS ranges; witnesses reference Scripture rather than copying text.
Revisions and independent reviews are append-only through the product API;
raw observations, controlled resolutions, unadopted proposals and frozen
vocabulary snapshots stay distinct. Export/reopen durability, complete
relational/snapshot equality and transaction rollback are tested with synthetic
fixtures under `tests/platform/sqlite/`.
Under the separately supplied/adopted `FP-SQLITE-F1-REMEDIATION-DECISION-001`
and explicit F-1 implementation authorization, Artifacts use opaque, non-empty,
caller-supplied `artifactKey` alongside repository-generated `artifactId`.
One canonical Passage may own multiple independent PASSAGE_FINGERPRINT
Artifacts, uniquely resolved by Passage/type/key without metadata rewriting
or identity inference from generator, method, witness, vocabulary or content.
Revision drafts explicitly supply the key; numbering and earlier-revision
parent/supersedes lineage are local to one Artifact. Parallel analyst outputs
are not automatically revisions of one another. Complete relational/snapshot
checks retain the key. Version 1 databases are rejected without migration.
`review_decision` remains a single-revision review, including arbitration and
method-escalation types; multi-input calibration assessments remain deferred.
F1-01 through F1-14 use synthetic representatives only. F-7's multi-input
calibration assessment persistence remains DEFERRED-SCOPE / NOT IMPLEMENTED;
historical cross-analyst/cross-method assessments are not forced into
`review_decision`. Retained, unremediated findings: F-3 (architecture-test
coverage gap), F-4 (Verse upper-bound / Bible Work validation boundary), F-5
(alternatives on non-ambiguous resolutions) and F-6 (schema verification does
not reject all extra SQLite objects) are NON-BLOCKING / RETAINED; N-1 (SQLite
`trim()` vs application whitespace for tab-only artifact keys) is
INFORMATIONAL / RETAINED; N-2 (committed tests do not cover every re-audit
adversarial path) is a NON-BLOCKING TEST-GAP / RETAINED. None is authorized for
remediation by acceptance.
BRM Method B Fingerprint Generation: governing contract
`docs/architecture/BRM-METHOD-B-FINGERPRINT-GENERATION-CONTRACT-V1.0.md`
(FROZEN PRODUCT GENERATION CONTRACT; default generation method METHOD_B;
METHOD_A ESCALATION ONLY). It governs how new Method B Fingerprints are
generated, not historical import, and does not define the database schema.
Historical Calibration Artifact Import Preparation: governing definition
`docs/architecture/HISTORICAL-CALIBRATION-ARTIFACT-IMPORT-PREPARATION-ACCEPTANCE-001.md`
(record `FP-HISTORICAL-IMPORT-PREP-ACCEPTANCE-001`; DEFINED / AUTHORIZED FOR
PREPARATION at adoption; starting baseline
`4287fecdbabe8793e92adbb09159399cb0c32fad`).
Document adoption itself executes no preparation, writes no Passage A/B/C/D data
to any Fingerprint database, and freezes no artifactKey values. Multi-input
calibration-assessment persistence remains deferred.
Historical ambiguity compatibility (D1 first-case implementation): IMPLEMENTED,
bounded to MY S06 Target Role.
Implementation commits: Slice 1 =
`f9e52f2a3314b0db35e58b11bf637b31428e7d20`; Slice 2 =
`da255a2e7ef13ad5254915378ba731627e4e73c8`.
The explicit historical compatibility representation and prepared write contract
are distinct from ordinary ConceptResolution; normal modern AMBIGUOUS requires
at least two alternatives, UNCHANGED. SQLite write/read and controlled
export/dispose/reopen support are implemented; schema version 2 is UNCHANGED
by this capability. The preserved Decision is
`docs/architecture/FP-SQLITE-HISTORICAL-AMBIGUITY-COMPATIBILITY-D1.md`.
D2 class-based historical single-alternative ambiguity compatibility:
IMPLEMENTED / INDEPENDENTLY ACCEPTED, under
`docs/architecture/FP-SQLITE-HISTORICAL-SINGLE-ALTERNATIVE-AMBIGUITY-COMPATIBILITY-D2.md`
and adopted verdict
ACCEPT_CLASS_BASED_VALIDATION_WITH_EXPLICIT_RECORD_AUTHORIZATION.
Independent implementation review: ACCEPT_WITH_NONBLOCKING_FINDINGS;
0 BLOCKING / 0 NON-BLOCKING implementation findings / 1 INFORMATIONAL finding.
D2-REV-INFO-001: CLOSED BY DOCUMENTATION CLARIFICATION of historical F-1
checkpoint wording; F-1 is not reopened and no implementation remediation
is required.
D1 remains unchanged as deliberate record-specific first-case provenance;
D2 supersedes only its active record-specific expansion boundary.
A private declarative Core registry authorizes only Passage A MY S06 TARGET_ROLE
and Passage B MY B1 ACTION. Reusable class shape is not record authorization;
caller flags, hashes, copied approval objects and unknown records confer none.
The generalized preparation API binds a runtime-recognized, deeply frozen
receipt to the complete validated actual draft. The legacy A command-only
receipt remains supported, binding its complete draft on first validated use;
it cannot prepare B. Compatibility remains a separate append operation,
Revision 1 only, null parent/supersedes, one privileged field, and no prior
Artifact history. Legacy D1 envelopes remain readable without rewriting.
Ordinary modern validation, SQLite schema/version 2 and frozen evidence remain
unchanged; no migration. C/D authorization: NONE. The D2 capability gate itself
performed no production or historical import; automatic provisioning remains
NOT AUTHORIZED.
Passage B historical SOURCE preservation: COMPLETE.
D2 compatibility capability: INDEPENDENTLY ACCEPTED.
Passage B historical import preparation: COMPLETE / INDEPENDENTLY ACCEPTED.
FP02A-B-PREP-AUD-001: CLOSED.
Passage B isolated Persistence Acceptance: PASS
(`PASSAGE_B_PERSISTENCE_ACCEPTANCE_PASS`); 46 committed assertions,
46 passed / 0 failed; negative probes 30 / 30 PASS.
Historical calibration persistence-validation: COMPLETE / ACCEPTED / CLOSED.
The [Passage B closure status](docs/architecture/HISTORICAL-CALIBRATION-ARTIFACT-IMPORT-PREPARATION-ACCEPTANCE-001.md#passage-b-historical-persistence-acceptance-closure)
consumes the completed isolated result for 1 Samuel 24:1-22 without rerunning it.
Two independent GROK and MY / M365 Copilot Artifacts each retain Revision 1,
null parent/supersedes and five Steps. GROK's 25 Resolutions use ordinary
persistence; MY retains 25 typed plus three extension-preserved historical
Resolutions and two unadopted proposals. Only MY B1 ACTION uses D2, retaining
AMBIGUOUS, null selection and exactly one ACT_ATTACK alternative; ordinary
rejection remains required. Export/dispose/fresh-instance reopen, complete
semantic equality, analyst isolation, witness provenance, failed-write isolation
and temporary database cleanup: PASS in the consumed acceptance.
The hash-bound preservation/preparation packages retain their earlier checkpoint
statuses as historical evidence, not current work authorization.
Production historical import and production Fingerprint adoption: NOT AUTHORIZED.
No canonical analyst winner, third arbitration Artifact, Concept adoption,
automatic provisioning or Passage C/D import is authorized. This documentation
closure performs no SQLite execution, production import or user database write
and grants no next-unit authority.
Passage A historical field-level preparation: COMPLETE / INDEPENDENTLY REVIEWED;
independent preparation review: ACCEPT_WITH_NONBLOCKING_FINDINGS.
Passage A bounded Persistence Acceptance Execution: PASS
(`PASSAGE_A_PERSISTENCE_ACCEPTANCE_PASS`); committed acceptance assertions
A1-A18 and P19-P25: ALL PASS in the final corrected fresh run.
Historical GROK/MY Artifacts: ACCEPTED IN ISOLATED ACCEPTANCE. That run proved
GROK ordinary persistence/load, MY bounded compatibility persistence/load,
independent Artifact histories (each Revision 1, null parent/supersedes lineage),
historical SOURCE fidelity, MY S06 fidelity, proposal preservation, shared
Passage/witness/vocabulary behavior, export, dispose, new-instance reopen and
exact equality of the complete reopened resolved representations.
MY S06 historical ambiguity compatibility: accepted through that round trip;
normal modern AMBIGUOUS invariant and its regression controls: UNCHANGED.
SQLite schema: UNCHANGED / version 2. ACT_RESOLVE_TO_ACT remains an unadopted
PROPOSED NEW_CONCEPT_PROPOSAL; no Concept adoption occurred.
FP02A-PREP-AUD-001: VALIDATED DURING PERSISTENCE ACCEPTANCE EXECUTION.
Candidate-specific caller input was checked in `suppliedArtifact`; resolved
shared Passage/witness/vocabulary were checked by shared semantic identity;
reopen equality compared complete loaded resolved representations. The original
preparation finding remains historical evidence, not erased or rewritten.
Production historical import: NOT AUTHORIZED. Automatic provisioning:
NOT AUTHORIZED. This isolated acceptance establishes neither production import
authority, historical source authentication nor comparison integration, and
does not authorize another Passage.
F-1 validation: focused 2 files / 254 tests PASS (74 persistence, 180 unchanged
FP-MVP-01); production and strict test type-checks and build PASS; default full
suite 44 files / 964 tests PASS, including existing architecture/Platform
dependency checks. No dependency, configuration or runner changes were made.
No UI/composition wiring, AI integration, comparison persistence/normalization
change, Concept adoption, MACULA/SVO dependency, external database write,
general SQLite migration, multi-input assessment persistence,
browser persistence wiring, cloud synchronization or new dependency adoption
is authorized.
Acceptance rests on the independent F-1 re-audit and authorizes no later
product unit. Historical phase statuses/findings are unchanged.

## Separately authorized FP-MVP-01 slice

FP-MVP-01 adds only the UI/platform-independent TypeScript fingerprint API in
`src/core/fingerprint/fingerprintCompare.ts`, its unchanged Map V0.1, six
byte-preserved conversation Raw fixtures, scoped no-conversion Git attributes,
focused Vitest tests and the README
API/limitation note. It is not a new Blind Paragraph Analysis protocol or a
revision of any frozen research phase below. Raw evidence and provenance stay
separate from runtime normalization; profiles use five unweighted field outcomes,
temporary candidate labels and a minimal ordered stateChange prefix.
This implementation does not confer independent acceptance. No database, UI,
AI/API, semantic alignment, global score, multi-resolution, MACULA/SVO dependency
or later Fingerprint phase is authorized by this slice.

## 1. Project Status

Latest frozen implementation phase:

V0.5-E Evidence Promotion + Audit

Current implementation phase:

NONE

V0.5-E phase status:

COMPLETE / ACCEPTED / FROZEN

V0.5-E phase definition:

0.1.0 FROZEN

V0.5-E decision-integration audit:

V0.5-E DECISION-INTEGRATION AUDIT:
READY FOR PHASE-DEFINITION FINALIZATION

V0.5-E blocking user decisions:

0

V0.5-E normative specification:

0.1.0 FROZEN

V0.5-E implementation authorization:

AUTHORIZED (historical; the authorized implementation is complete)

V0.5-E implementation:

COMPLETE / ACCEPTED / FROZEN

V0.5-E final freeze and status reconciliation:

V0.5-E FINAL FREEZE AND STATUS RECONCILIATION: COMPLETE
(`docs/governance/completed/v0.5-e/final-freeze/V05E-FINAL-FREEZE-STATUS-RECONCILIATION-001.md`;
frozen implementation tree identical to phase-audit checkpoint
d8ac0ed365749aa6c170f4be040a80188c69e898: `src`
80e3f62ddcc192c29c6782e61ad6a6f698dcc140, `tests`
c4f6714d550e84275bcc9454531850765090744d). Units #1–#5 are
INDEPENDENTLY ACCEPTED; the frozen contract matrix is 133 / 133
VERIFIED (22 INV, 38 AC, 52 Negative, 21 AuditTargets); remaining
implementation units: 0; acceptance blockers: 0. The freeze performed
no implementation, remediation, backlog closure, or new semantic
decision.

Post-V0.5-E non-blocking backlog (preserved with existing IDs and
dispositions; not closed by the freeze):

- V05E-UNIT5-REAUD2-001: MINOR / NON-BLOCKING / OPEN.
- V05E-UNIT5-AUD-004: OBSERVATION.
- V05E-IMPL1-AUD-001: TEST-GAP / NON-BLOCKING.

Post-V0.5-E Roadmap authority: D1-D11 are ADOPTED with AC-1 and AC-2.
Transform candidates remain non-disqualified until a concrete
versioned contract passes D4 Q1-Q7. Assessment reconsideration is
explicitly LaterAssessment RECONSIDERS PriorAssessment; it does not
mean supersession, current/effective status, or Governance. Evaluation
and Assessment are independent durable identities. Subordinate
Evaluation records do not become globally first-class solely through
stable addressability. Ownership, reference, and input use remain
distinct; cross-Run Assessment reference/use does not transfer
ownership or convert Assessment into Evidence.

Frozen V0.5-E lower semantics remain unchanged: only an existing
durable V0.5-D Observation is an eligible Evidence source;
EvidenceAdmissionDecision and Evidence remain distinct; outcomes are
ACCEPTED / REJECTED; one Observation has zero or one Evidence and each
Evidence has exactly one source Observation; Evidence identity survives
reacceptance; Decisions retain linear supersession and source
ResearchRun scope; complete-dataset validation, persistence,
atomicity, and known-non-commit behavior remain frozen.

Adopted phase: Post-Evidence Evaluation + Assessment Foundation.
Its phase definition is ADOPTED WITH PC-1 / PC-2. Units 1-9 are phase
boundaries, not blanket implementation authorization. AC-P1-P15 are
adopted. AC-P3 as corrected by PC-1 preserves planned, not planned,
executed, planned-but-not-entered, blocked, legally stopped, not
applicable, completed, and incomplete distinctions, and preserves the
original Plan separately from append-only amendments after reload.
Pressure Cases 1-18 are adopted; Cases 17-18 are Plan Amendment Reload
Integrity and Researcher Judgment Type Separation, respectively, as
added by PC-2.
Adoption records: `POST-V05E-RESEARCH-WORKFLOW-ROADMAP-ADOPTION-DECISION.md`,
`POST-V05E-PHASE-DEFINITION-ADOPTION-DECISION.md`, and
`POST-V05E-INDEPENDENT-PHASE-DEFINITION-AUDIT-REPORT.md`.

Post-Evidence Evaluation + Assessment Foundation implementation phase:
COMPLETE / INDEPENDENTLY ACCEPTED / CLOSED.
Units 1-8: IMPLEMENTED / INDEPENDENTLY ACCEPTED.
Unit 9: PHASE-COMPLETION INDEPENDENT AUDIT / ACCEPT
(`POST-V05E-UNIT9-PHASE-COMPLETION-INDEPENDENT-AUDIT-001`).
Phase-completion audit target:
5a9aa51f3db8c48e48cd97b423f200d1862679ef.
Acceptance criteria: AC-P1-P15 PASS.
Remaining foundation implementation Units: 0.
Foundation blocking findings: 0; new NON-BLOCKING: 0; INFORMATIONAL: 3.
This lightweight status reconciliation records closure only, not a
Freeze or new Governance authority. It repeats no technical audit,
performs no remediation, and changes no product semantics.

Retained debt keeps its existing dispositions and is not closed here:
Unit 1 shared-Evaluation-reference proof gap
(POST-V05E-UNIT1-AUD-001 NON-BLOCKING / RETAINED);
Unit 5 direct-Core hostile-accessor edge
(POST-V05E-UNIT5-AUD-001 NON-BLOCKING / RETAINED);
Unit 6 resultLocalIds expressiveness restriction
(POST-V05E-UNIT6-AUD-001 NON-BLOCKING / DEFERRED);
Unit 8 busy-reload/retry limitation and test-hardening gaps.
Unit 9 POST-V05E-UNIT9-AUD-001 (read display lacks result-level detail),
POST-V05E-UNIT9-AUD-002 (no production authoring route), and
POST-V05E-UNIT9-AUD-003 (carry-forward debt) remain INFORMATIONAL;
none is converted into required remediation by closure.

NEXT PHASE: NOT YET DEFINED / NOT AUTHORIZED.
No further foundation Unit is required or authorized; there is no
automatic Unit 10. Future work must begin from a separately defined
product/workflow phase based on product/workflow priorities.
All deferred exclusions remain unchanged.

Unit 1 is bounded to the Core semantic type boundary for Evaluation
and Assessment: their identities and single ResearchRun ownership;
Evaluation Purpose, TargetSet, Scope, typed InputSet, EvaluationPlan,
plan amendments, planned/executed distinction, ExecutionRecord,
completion semantics, and OutcomePackage; and Assessment Subject,
EvaluationBasis, EpistemicStatement, BoundarySet, and
MaterialUnresolvedSet. Unit 1 does not authorize validation work
assigned to Unit 2, persistence/schema/API/UI design, or broader
Governance or Compiler types.

Unit 1 of the Post-Evidence Evaluation + Assessment Foundation phase is
INDEPENDENTLY ACCEPTED. Its independent audit disposition is PASS WITH
NON-BLOCKING FINDINGS. POST-V05E-UNIT1-AUD-001 remains
NON-BLOCKING / RETAINED; its direct shared-Evaluation-reference proof
gap is not an implementation blocker and is not Unit 2 scope.

Unit 2 — Validation and ownership invariants — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED at implementation checkpoint
089e3efe83c5ee7723d55959651156cb5d9c333f, by independent audit
POST-V05E-UNIT2-INDEPENDENT-AUDIT-001: ACCEPT, with 0 blocking findings
and 2 retained non-blocking observations (unchanged SQLite test timeout
on the first full-suite attempt; audit sequencing deviation). These
observations do not authorize remediation here. Unit 2 remains
limited to structural validation of the accepted Evaluation and
Assessment representations and ownership checks against a supplied
complete ResearchRun context. Individual-record validation must remain
distinct from context-level owner resolution; do not extend the frozen
V0.5-D ResearchState or define a persistence dataset. Validate typed
reference/InputUse shape without adding target lookup or cross-Run
authority. Preserve open status strings and PC-1 distinctions; validate
plan, execution, completion, and outcome as separate representations,
without inferring Target support from completion or inventing lifecycle
enums, closure transitions, or plan-amendment append enforcement.
Preserve independent identities, variable EvaluationBasis
cardinality, and the distinctions among Evaluation, Assessment,
Observation, Evidence, TransformResult / RelationResult, and
Governance. Unit 2 authorizes no persistence, repository, schema, API,
service, UI, closure/reload, Assessment creation, reconsideration,
Transform, Governance, or other Unit 3-9 behavior.

Unit 3 — Retained Evaluation history model — was AUTHORIZED FOR
IMPLEMENTATION ENTRY by POST-V05E-UNIT3-AUTHORIZATION-GOVERNANCE-001,
following Unit 2 acceptance/governance closure at
06a8a423cd643253cb194f4a2a3ba9610506cc46. Its adopted boundary is to
represent Plan, amendments, execution records, material results,
ambiguity/stops, and definition/version references as durable
subordinate Evaluation history. Preserve D9-C: Evaluation-local stable
addressability does not itself promote subordinate records into global
top-level entities. Preserve PC-1 original Plan/amendment and
execution/completion distinctions and PC-2 researcher judgment versus
qualified deterministic result separation. This is a retained-history
representation boundary, not authorization of Unit 4 durability
repository contracts, persistence technology/schema, Unit 5
closure/reload behavior, or Unit 6-9 behavior. Frozen lower semantics,
D4 qualification requirements, and all deferred exclusions remain
unchanged.

Unit 3 is IMPLEMENTED / INDEPENDENTLY ACCEPTED by governance closure
POST-V05E-UNIT3-ACCEPTANCE-GOVERNANCE-001. Its implementation was sealed
by POST-V05E-UNIT3-IMPLEMENTATION-001 at checkpoint
9bd8eab6526b89a4b93ab1bb8df83f14111dbef7. `Evaluation` gains one required
`executionHistory` (`EvaluationExecutionHistory`) of subordinate
records addressed only by Evaluation-local `localId`s in one shared
namespace: operations (`TransformApplication` and
`CompositionApplication`, each with a `DefinitionVersionReference`
id/version, and `ResearcherOperation`), each with separate open
planning and execution status strings and execution details; results
(`TransformResult`, `RelationResult`, `DerivedRelationResult`,
`ResearcherJudgment`) with open outcome strings and a `producedBy`
local operation reference, where a derived relation also carries a
non-empty, acyclic `derivedFrom` list of local Relation or
DerivedRelation results; ambiguity records; and `legal-stop` /
`blocked` stop records with optional local operation references.
`validateEvaluation` structurally validates this history and resolves
its references only within the same Evaluation. Producer compatibility
keeps deterministic Transform/Relation results, Composition-derived
relations, and researcher judgment distinct (PC-2). Plan and
planAmendments remain the unchanged Unit 1 fields. No subordinate
record carries a global id, owner, qualification, or Governance field;
no lifecycle enum, append enforcement, closure, persistence,
repository, schema, API, service, or UI was added. This representation
boundary and its acceptance do not authorize Unit 4.

The original POST-V05E-UNIT3-INDEPENDENT-AUDIT-001 verdict remains
REJECT at the implementation checkpoint, with one BLOCKING finding,
POST-V05E-UNIT3-AUD-001, and one INFORMATIONAL finding,
POST-V05E-UNIT3-AUD-002. AUD-001 was remediated in the sole remediation
checkpoint 3cc013c00d0fed16e81e1df096519b4dc3785e27, whose sole parent
is 9bd8eab6526b89a4b93ab1bb8df83f14111dbef7. The independent
POST-V05E-UNIT3-AUD001-INDEPENDENT-REAUDIT-001 verdict is ACCEPT:
AUD-001 REMEDIATION INDEPENDENTLY ACCEPTED; 0 BLOCKING / 0 NON-BLOCKING /
0 INFORMATIONAL new findings. POST-V05E-UNIT3-AUD-001 is now
REMEDIATED / INDEPENDENTLY ACCEPTED; POST-V05E-UNIT3-AUD-002 remains
INFORMATIONAL / RETAINED, unchanged and not remediated. No unresolved
Unit 3 blocking finding remains. This governance closure changes no
implementation, repeats no technical audit, and grants no later-unit
or deferred-work authorization. Unit 4 requires a separate
authorization/entry decision.

Unit 4 — Durability repository boundary — was AUTHORIZED FOR
IMPLEMENTATION ENTRY by POST-V05E-UNIT4-AUTHORIZATION-GOVERNANCE-001,
following Unit 3 acceptance/governance closure at
18c6845b6e4d3519646368590d53361d8382fabf. At that entry checkpoint,
Unit 4 was NOT IMPLEMENTED / NOT INDEPENDENTLY ACCEPTED. Its adopted
boundary is to define the
minimum persistence/reload contract required for formally closed
Evaluation and completed Assessment, without prescribing technology
beyond what the existing codebase requires. The contract covers the
accepted Unit 1-3 Evaluation and Assessment representations, so that
later reload can preserve Evaluation and Assessment identity and single
owning ResearchRun, original Plan versus amendments, retained execution
history, material outcomes, EvaluationBasis, EpistemicStatement,
BoundarySet, MaterialUnresolvedSet, and historical definition/version
references. Unit 4 follows the existing application-layer persistence
port pattern: a separate, versioned, complete dataset whose validation
uses the accepted Unit 1-3 validators and owner resolution against a
supplied complete ResearchState, with explicit load and write outcomes.
It must not extend the frozen V0.5-D ResearchState or alter the frozen
History, Research, or Evidence datasets, ports, adapters, or
known-non-commit semantics, and it must not introduce a new persistence
technology, framework, database, or migration strategy. Unit 4 is a
contract/boundary unit. It does not authorize Unit 5 Evaluation
closure and reload: closure semantics or eligibility, formal-closure
gating, no-history-rewrite enforcement, complete closed-Evaluation
save/reload behavior, restart/reload acceptance proof, concrete
production adapter or composition-root wiring, or service, UI, or
application exposure. It also does not authorize Assessment creation,
reconsideration, current/effective Assessment, Governance, Transform
qualification, automatic planning or generation, cross-Run Evidence
authority or re-admission, global identity for subordinate Evaluation
history, provenance/lineage ontology, or Compiler/Claim semantics. If
the Unit 4 contract cannot be defined without one of these decisions or
without changing a frozen lower-layer contract, implementation must
stop for separate authorization.
At its implementation checkpoint, Unit 4 was IMPLEMENTED / NOT YET
INDEPENDENTLY ACCEPTED by
POST-V05E-UNIT4-IMPLEMENTATION-001. The application-layer
`src/application/research/evaluationAssessmentPersistence.ts` defines
`EvaluationAssessmentDataset` with format
`BibleResearchEvaluationAssessment`, version 1, and complete
`evaluations` / `assessments` arrays using the accepted Core types.
`validateEvaluationAssessmentDataset` rejects malformed/extra fields,
unsupported format/version, invalid complete ResearchState context,
invalid records, unresolved owners, and duplicate identities within
each record type. It delegates record and ownership validation to the
accepted Unit 1-3 validators, returns frozen copies, and preserves
exact authored content, array order, original Plan/amendment separation,
retained local history, historical definition/version references, and
all material outcomes without filtering. Typed references and
EvaluationBasis remain shape-validated, not target-resolved; persistence
does not infer or transfer ownership or promote semantic types.
`EvaluationAssessmentPersistencePort` exposes only `load()` and
`save(dataset, researchState)`. Load distinguishes no-data, decoded,
malformed-or-invalid, unsupported-format, storage-unavailable, and
read-failure; decoded content does not establish owner resolution or
application readiness. Write outcomes are acknowledged,
known-non-commit (invalid-dataset, invalid-stored-state,
storage-unavailable, write-failure), and uncertain-outcome. The contract
requires whole-dataset validation/write, preservation of acknowledged
data on known non-commit, and no success inference from uncertainty.
No adapter, serialization/reload workflow, closure/completion
eligibility, history-rewrite enforcement, service, UI, schema,
composition wiring, or storage technology is implemented by Unit 4.
Its 25 focused boundary tests passed; affected Core/application and
frozen persistence/architecture regressions passed (10 files / 235
tests), strict TypeScript and production build passed, and the default
complete suite passed (38 files / 643 tests). Independent Unit 4 audit
remained a separate gate; implementation did not establish acceptance.

Unit 4 is IMPLEMENTED / INDEPENDENTLY ACCEPTED by governance closure
POST-V05E-UNIT4-ACCEPTANCE-GOVERNANCE-001. Its implementation was sealed
by POST-V05E-UNIT4-IMPLEMENTATION-001 at checkpoint
c3f0423d248c5c75cbe79a8bbfa935e4be08180f, whose sole parent is the
authorization checkpoint 0bc59083bc120de2376d1addf790af05425bedb3. The
independent POST-V05E-UNIT4-INDEPENDENT-AUDIT-001 audited that exact
checkpoint and returned ACCEPT with 0 BLOCKING / 0 NON-BLOCKING /
1 INFORMATIONAL findings. POST-V05E-UNIT4-AUD-001 (evidence-package
authority excerpt selection; not an implementation defect or acceptance
blocker) is INFORMATIONAL / RETAINED and not remediated. No unresolved
Unit 4 blocking finding remains. This governance closure changes no
implementation, repeats no technical audit, and does not authorize
Unit 5 Evaluation closure and reload or any later-unit or deferred
work. Unit 5 required a separate authorization/entry decision.
At that Unit 4 governance checkpoint, Units 5-9 remained UNAUTHORIZED.

Evaluation formal-closure semantic decision:
POST-V05E-EVALUATION-FORMAL-CLOSURE-SEMANTIC-DECISION-001 —
ADOPT FC-A WITH PRECISION CORRECTIONS.

POST-V05E-UNIT5-AUTHORIZATION-GOVERNANCE-001 returned NOT AUTHORIZED
at predecessor 8e4572131d719159cce36989ca3491bc5d9b2617 because
authoritative formal-closure eligibility and its establishing act were
undefined. This decision supplies only those missing semantics; it
does not rerun that consumed gate or reopen accepted Units 1-4.

An Evaluation is eligible for formal closure when its accepted semantic
payload and Evaluation-local history are structurally valid, its stable
identity has exactly one resolved ResearchRun owner in a valid complete
ResearchRun context, Completion is retained, a non-null OutcomePackage
retains the Evaluation outcome, and all contract-required material
history, results, limitations, and historical definition/version
references are retained. Original Plan (including a represented absence)
and ordered amendments remain distinct. Structural validity alone does
not prove that material history has not been omitted.

Execution must be explicitly finished or definitively ceased for this
Evaluation identity. The closure act must expressly record that no
further execution will occur under that identity; remaining incomplete,
non-entered, blocked, legally stopped, or not-applicable work and its
material reasons/outcomes remain represented, not relabeled completed
or discarded. A merely paused execution intended to continue under the
same identity is not closure-eligible. This is a closure-specific
cessation rule, not a new general editing/execution lifecycle or a
mapping of any existing open status string to a terminal enum.

Formal closure is established only by an explicit closure act on that
eligible Evaluation, recording an intrinsic, irreversible semantic
closure fact associated with the same Evaluation identity and its
complete historical content. The fact records the explicit cessation
declaration separately from execution Completion; it is not an
independent first-class closure decision/entity. Completion alone,
serialization, load decoding, or a persistence acknowledgment alone
does not establish closure. An Evaluation may be complete but not
formally closed. Durable closure requires retaining the closure fact
together with the complete closed semantic content so reload can
identify closure without inferring it from status strings. Existing
whole-write acknowledgment, known-non-commit, and uncertainty
distinctions remain unchanged; an unacknowledged or uncertain write is
not proof of durable closure. No representation or dataset change is
implemented or authorized by that semantic-decision gate.

Once closed, the closure fact and the entire Evaluation semantic
historical record are non-rewritable: identity, owner, Purpose,
TargetSet, Scope, typed InputSet, original Plan, ordered amendments,
ExecutionRecord, retained execution history and local references,
Completion, OutcomePackage, material outcomes, ambiguity/stops,
subordinate history, and applicable historical definition/version
references. Neither replacement nor post-closure append may change that
record. This concerns semantic content, not physical object/row
identity, storage encoding, schema, or serialization bytes. Closure
preserves the already-required original Plan and append-auditable
amendment history; it adds no pre-closure mutation protocol or
append-enforcement implementation to accepted Units 1-3.

Closure is outcome-neutral. Contradictory, ambiguous, unresolved,
negative, blocked, legally stopped, not-applicable, coverage-gap, and
alternative outcomes may remain in a closed Evaluation. It does not
assert Target support/rejection, Assessment completion, Evidence
promotion, Claim, interpretation, or Governance acceptance. No
Assessment is required. Researcher judgment remains distinct from
deterministic Transform/Relation results; D4 qualification is unchanged.

Later research needing changed inputs, scope, execution, reasoning, or
outcomes uses a distinct Evaluation identity and leaves the closed
Evaluation unchanged. Closure itself creates no new Evaluation identity,
transfers no owner, creates no second owner, and converts neither
reference nor InputUse into ownership. Identical payloads do not merge
distinct Evaluations. Later reload must preserve the same semantic owner.

Explicitly deferred: actor/attribution authority, timestamps, concrete
closure field/schema/encoding, storage technology/adapters, UI,
correction/reopening, supersession, replacement/deletion/archival
lifecycle, current/effective or winner status, multi-user concurrency,
distributed synchronization, Assessment workflows, and Governance.
Closure establishes no Freeze, consensus, acceptance, promotion, or
authoritative epistemic state. At that semantic-decision checkpoint,
Unit 5 remained UNAUTHORIZED pending a separate implementation entry;
Units 6-9 and all other deferred work remained UNAUTHORIZED.

Unit 5 — Evaluation closure and reload — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED at checkpoint
bba10cf4e45a467f98561d04827baeeecf832aeb (implemented under
POST-V05E-UNIT5-IMPLEMENTATION-002; accepted by independent audit
POST-V05E-UNIT5-INDEPENDENT-AUDIT-001: ACCEPT, 0 BLOCKING findings,
POST-V05E-UNIT5-AUD-001 NON-BLOCKING / RETAINED).
`Evaluation.formalClosure` is an optional intrinsic
`EvaluationFormalClosure`: explicit `finished` / `definitively-ceased`
execution disposition, `noFurtherExecution: true`, and an explicitly
confirmed complete material-history inventory of retained localIds and
OutcomePackage statements. Absence remains unclosed; no open Completion
or operation status establishes closure. `closeEvaluation` validates
accepted content and owner context, requires non-null OutcomePackage,
and checks every declared material item against the complete retained
history/outcomes before returning a frozen closed copy under the same
identity and owner. Missing/unconfirmed/mismatching inventories and
repeated closure are rejected. This is an explicit researcher
declaration with mechanical inventory checking, not proof that unknown
external material was never omitted; that remains an independent
auditable retention obligation. No favorable outcome, Assessment, or
minimum result/outcome cardinality is required.

Unit 5 extends the accepted application dataset to version 2. Version 1
remains readable and unclosed and cannot carry formalClosure; load does
not rewrite or fabricate closure. `EvaluationClosureService` exposes
only complete reload and explicit closure of a loaded existing identity.
`IndexedDbEvaluationAssessmentPersistence` stores the complete versioned
dataset, closure facts and history together in a separate IndexedDB
database. Current stored-state validation, preservation checks and
whole-dataset replacement share one readwrite transaction. A closed
same-ID record must remain semantically identical after canonical
validation, including closure and all ordered content; overwrite,
append, reopening, owner change, or omission is rejected. Closing an
existing record also cannot rewrite its pre-closure history. Existing
Evaluation identities and Assessment records cannot be silently omitted;
existing Assessment content is preserved unchanged. These are
whole-dataset preservation checks, not Assessment workflow behavior.

Closure/reload operations are serialized without UI/listener authority.
Only observed transaction completion acknowledges a complete write;
abort is known non-commit and unobserved completion is uncertain.
Known non-commit preserves the authoritative pre-closure dataset;
uncertainty blocks closure until fresh complete reload/validation.
Explicit load failures remain distinct. Frozen reconstructed values
isolate caller references; fresh-adapter/service IndexedDB tests prove
exact closed-history reload, including original Plan/amendment order,
local history/version references, adverse/incomplete material and zero
Assessments. No frozen lower-layer persistence contract, production
composition root, UI, Assessment creation/reconsideration, reopening,
supersession, or Governance behavior changed.

Unit 5 validation: 20 new behavior tests; focused accepted Core,
ownership, persistence and architecture regression 12 files / 269
tests PASS; strict TypeScript PASS; production build PASS; default
complete suite 39 files / 663 tests PASS; diff hygiene PASS.

Unit 6 — Assessment completion, durable history, and reload — is
IMPLEMENTED / INDEPENDENTLY ACCEPTED under
POST-V05E-UNIT6-IMPLEMENTATION-001. `Assessment.completion` is an
optional intrinsic `AssessmentCompletion` (`{ status: "completed" }`),
and `EvaluationReference` supports optional subordinate result
`resultLocalIds` scoped to its `evaluationId`. `completeAssessment` and
dataset validation require a completed Assessment to retain a non-empty,
non-duplicate `EvaluationBasis` whose referenced `Evaluation` records
exist and are formally closed (`formalClosure` present), and require any
explicitly declared `resultLocalIds` to resolve to and retain the
referenced Evaluation's complete retained results in order without
omitting contrary, negative, unresolved, or ambiguous results.
`AssessmentCompletionService` coordinates serialized reload and explicit
Assessment completion through the shared version-2
`EvaluationAssessmentDataset` and `IndexedDbEvaluationAssessmentPersistence`
boundary, preserving completed-Assessment immutability, caller-reference
isolation, v1/v2 compatibility, and acknowledged / known-non-commit /
uncertain outcome handling. Assessment reconsideration remains Unit 7 and
is not implemented in Unit 6. Unit 6 validation: 17 new tests; focused
suite 15 files / 277 tests PASS; strict TypeScript PASS; production build
PASS; default complete suite 40 files / 680 tests PASS; diff hygiene
PASS. Its completed independent audit returned ACCEPT with 0 BLOCKING
findings; POST-V05E-UNIT6-AUD-001 remains NON-BLOCKING / DEFERRED.

Unit 7 — Assessment reconsideration — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED under POST-V05E-UNIT7-IMPLEMENTATION-001.
Optional ordered `Assessment.reconsiders` retains explicit later-to-prior
Assessment identities; absence establishes no relation. References must
be unique, non-self, resolve to completed Assessments, and form a DAG,
validated iteratively without timestamp or dataset-order authority.
New outgoing relations require targets already completed in the
authoritative durable predecessor dataset, enforced by the shared
IndexedDB write transaction's evolution validation. Completed history,
including outgoing reference order, is immutable. Branching, merging,
same-Run and cross-Run references preserve independent payloads and
owners without supersession, current/effective status or Governance.
The existing `AssessmentCompletionService.complete` accepts explicit
new reconsidering payloads; no separate creation service or side store
is added. Shared dataset version 2 is retained; version 1 remains readable
without completion or reconsideration, and load never infers relations.
Reload validates the DAG and preserves known records while permitting
multiple intervening durable writes; it does not treat a stale caller's
view as the durable predecessor for newly loaded history. Validated
records, relation arrays and returned service snapshots are frozen.
Unit 7 validation: 26 new tests; focused Core, completion, closure,
shared persistence and architecture regressions 10 files / 197 tests
PASS; strict TypeScript, production build, default full suite
(41 files / 706 tests) and diff hygiene PASS.

Unit 8 — Focused integration / read exposure — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED under POST-V05E-UNIT8-IMPLEMENTATION-001,
with acceptance confirmed by the Unit 9 phase-completion audit.
The production seam is the existing browser composition root in
`src/main.tsx`: it constructs `ResearchHistoryReadService` over the
accepted `IndexedDbEvaluationAssessmentPersistence` and injects that
read capability into `App` / `ResearchWorkbench`. The service reloads
the shared complete Evaluation/Assessment dataset against the current
ResearchRun context and exposes retained Evaluation identity, owner,
formal-closure distinction, retained history, and OutcomePackage, plus
Assessment identity, owner, Subject, EvaluationBasis,
EpistemicStatement, BoundarySet, MaterialUnresolvedSet, completion, and
explicit reconsideration references. It does not close, complete,
reconsider, rank, or select a current Assessment, and it adds no second
store. Malformed, unsupported, unavailable, and read-failure loads
remain distinct from empty success. Returned validated records stay
frozen. Unit 9 phase-completion independent audit is ACCEPT;
all deferred work remains UNAUTHORIZED.

Deferred: full Transform/Relation/Composition engines and catalogs;
SequenceReversal, RoleCorrespondence, PivotRelation, and
PatternIsomorphism; automatic Evaluation planning or Assessment
generation; authoritative Qualification/EpistemicState,
current/effective Assessment, and linear Assessment supersession;
Governance lifecycle, Freeze, consensus, and promotion; automatic
Observation promotion; cross-Run Evidence authority, re-admission, and
local reuse; provenance/lineage ontology; Scripture Evidence
Compiler/IR; Claim/Interpretation; multi-user/actor authority and
general concurrency; and general UI/graph visualization.

V0.6-A, ResearchClaim, Scripture Evidence Compiler, interpretation,
and Blind Run Isolation remain NOT AUTHORIZED.

V0.5-E implementation progress (historical record of the unit
checkpoints; status lines inside the unit narratives below describe
the checkpoint they belong to and are superseded by the freeze status
above):

Unit #1—storage-independent Core Evidence semantics, complete-dataset
validation, predecessor preservation, and pure admission-decision
proposals—is implemented at checkpoint
2328ec1c1a5aef8214a4daf6c6626d51ef569f27 and independently accepted.
Its audit passed with 0 blockers and 0 major findings. The two
non-blocking findings are:

- V05E-IMPL1-AUD-001: TEST-GAP; no direct self-supersession regression
  test exists, although the implementation contains an explicit
  guard.
- V05E-IMPL1-AUD-002: MAPPING-ERROR, not an implementation defect;
  AuditTarget-10 is a Unit #2 candidate, not implemented by Unit #1.

Unit #2—versioned complete Evidence persistence and atomic snapshot
acknowledgment—was initially implemented at baseline checkpoint
e6eb4839b8292965322f16a5413f46b2fc84f030. Original findings
V05E-IMPL2-AUD-001 and V05E-IMPL2-AUD-002 were CLOSED by the checkpoint
titled `fix: remediate V0.5-E evidence persistence audit blockers`.
The later finding V05E-IMPL2-REAUD-001 was remediated by the Round 2
checkpoint `fix: restrict V0.5-E acknowledgment witness bootstrap` and
subsequently CLOSED by the final independent re-audit recorded below.

The IndexedDB snapshot database continues to commit one complete,
versioned EvidenceDataset and its local acknowledgment marker in one
transaction. A separate IndexedDB database stores only a minimal
historical acknowledgment witness. The adapter writes that witness
only after observing snapshot transaction completion and does not
return `acknowledged` until the witness transaction also completes.
Existing co-stored markers are migrated only after they are read and
validated. The external witness has no Evidence semantics and does not
establish readiness or authorize writes. If the snapshot database is
deleted while the witness remains readable, loads report
previously-acknowledged-but-missing; witness read failures remain
explicit failures and never become never-created. A legacy co-stored
acknowledgment marker can establish the witness only when the current
snapshot is successfully classified as a decoded snapshot.

The production adapter no longer exposes a transaction-outcome
observer or injectable IndexedDB factory. It classifies transaction
results from actual completion, abort, and error events; an unobserved
completion times out as uncertain. Loads reject malformed or
unsupported representations without rewriting the snapshot and return
decoded data without claiming semantic validation or application
readiness. Writes validate against the supplied ResearchState, preserve
acknowledged records, and distinguish acknowledged, known-non-commit,
and uncertain outcomes.

Original Unit #2 blocker-remediation validation passed: focused
Evidence, Research, persistence, and architecture tests (6 files, 149
tests); complete suite (29 files, 466 tests); production build and
`git diff --check`. The browser Evidence adapter has no Node-only
imports. Unit #1 remains independently accepted and unchanged.

Round 2 remediation validation passed: focused IndexedDB Evidence
persistence tests (1 file, 37 tests); focused Evidence, Research Core,
ResearchService, Research persistence, and architecture tests (5 files,
117 tests); complete suite (29 files, 471 tests); production build;
and `git diff --check`. The load-path regressions verify that malformed,
unsupported, absent, null, partial, structurally invalid, or unreadable
snapshots do not establish the witness, while a valid decoded snapshot
with its valid co-stored marker still does. Witness write failure
remains an explicit read failure and does not change the snapshot. No
Node-only import or public transaction-outcome observer is present in
the browser Evidence adapter.

V05E-IMPL2-AUD-001: CLOSED
V05E-IMPL2-AUD-002: CLOSED
V05E-IMPL2-REAUD-001: CLOSED
AuditTarget-10: PASS
New blockers: 0
New major findings: 0
Unit #1: INDEPENDENTLY ACCEPTED
Unit #2: INDEPENDENTLY ACCEPTED
Unit #2 final independent re-audit: PASS
Final re-audited checkpoint:
9f40ccf6efa68521d5b18f3c20dba79982b63d43
Current implementation phase: V0.5-E
V0.5-E implementation: IN PROGRESS
Unit #3: INDEPENDENTLY ACCEPTED
Unit #3 final independent re-audit: PASS
V05E-IMPL3-AUD-001: CLOSED
New blockers: 0
New major findings: 0
Final audited implementation checkpoint:
7c10d506b1dcc20ad683c26430209851141465a1
Final audit gate checkpoint:
ec13567573b32ee6cd8384bba5c1cc84366fdf78
Unit #4: INDEPENDENTLY ACCEPTED
Unit #5: INDEPENDENTLY ACCEPTED (after independent implementation
audit FAIL, R-C, controlled re-audit FAIL, R-D, and controlled
independent re-audit Round 2 PASS)
V05E-VALBASE-OOM-001: CLOSED — ALTERNATIVE REVALIDATION PASS AFTER
R-A + R-B
V0.5-E UNIT #5 INDEPENDENT IMPLEMENTATION AUDIT: FAIL
(`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-INDEPENDENT-IMPLEMENTATION-AUDIT-001.md`)
V0.5-E UNIT #5 AUD-001 REMEDIATION DECISION: R-C AUTHORIZED
(`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-DECISION-0.1.0.md`)
V0.5-E UNIT #5 AUD-001 REMEDIATION IMPLEMENTATION — R-C: IMPLEMENTED
(`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-IMPLEMENTATION-001.md`)
V0.5-E UNIT #5 AUD-001 CONTROLLED INDEPENDENT RE-AUDIT: FAIL
(`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-CONTROLLED-INDEPENDENT-REAUDIT-001.md`)
V05E-UNIT5-AUD-001: CLOSED (independently, Round 2) — audited entry
(recover during saving) and real-adapter wedge remediated by R-C;
underlying frozen violation closed via V05E-UNIT5-REAUD-001
V05E-UNIT5-REAUD-001: CLOSED (independently, Round 2) — recover()
post-hydration check treated `ready` as replacement-safe, so a save
admitted by a synchronous subscriber at the hydration READY publication
and settled before the recover continuation let the hydration's
pre-write S0 replace acknowledged S1 as authoritative; R-D fails such
recovery closed through a service-lifetime acknowledgment witness,
causally verified by fresh Round 2 probes with predecessor-failure proof
V05E-UNIT5-AUD-002: CLOSED (Round 2)
V05E-UNIT5-AUD-003: CLOSED
V05E-UNIT5-AUD-004: OBSERVATION (unchanged)
V05E-UNIT5-REAUD2-001: MINOR / NON-ACCEPTANCE-BLOCKING / OPEN —
`hydrate()` (unchanged since the Unit #5 checkpoint; outside R-D scope)
replaces a coordinator that received a fast save-path
previously-acknowledged-but-missing report during the hydration READY
window; unreachable with the accepted adapter; no data loss, false
acknowledgment, or wedge; routed to the next gate
V0.5-E UNIT #5 REAUD-001 REMEDIATION DECISION: R-D AUTHORIZED
(`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-REMEDIATION-DECISION-0.1.0.md`)
V0.5-E UNIT #5 REAUD-001 REMEDIATION IMPLEMENTATION — R-D: IMPLEMENTED
(`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-REMEDIATION-IMPLEMENTATION-001.md`)
V0.5-E UNIT #5 REAUD-001 CONTROLLED INDEPENDENT RE-AUDIT — ROUND 2: PASS
(`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-CONTROLLED-INDEPENDENT-REAUDIT-ROUND2.md`;
checkpoint 157556c13154cf868ecaa4c92b165918b7a51c81)
V0.5-E UNIT #5 FINAL AUDIT STATUS RECONCILIATION / REMAINING-UNITS
ROADMAP REVIEW: COMPLETE
(`docs/governance/completed/v0.5-e/phase-completion/V05E-REMAINING-UNITS-ROADMAP-REVIEW-001.md`)
V05E-UNIT5-REAUD2-001 disposition: DEFERRED NON-BLOCKING BACKLOG ITEM
(MINOR / NON-BLOCKING / OPEN; `hydrate()` hardening permitted by the
R-D decision Section 4.6, not required; mandatory input to the
phase-completion audit; not closed, implemented, or escalated here)
Remaining V0.5-E implementation units: 0 (mechanically derived:
133 / 133 frozen requirement items — 22 INV, 38 AC, 52 Negative,
21 AuditTargets — satisfied by independently accepted Units #1–#5;
no repository authority names a later unit)
Phase-completion assessment: ALL PLANNED IMPLEMENTATION UNITS
INDEPENDENTLY ACCEPTED; NO REMAINING IMPLEMENTATION UNITS; PHASE NOT
YET DECLARED COMPLETE — administrative closure gates remain (phase-
level independent acceptance audit, then freeze reconciliation)
Historical lines below reading `Unit #5: TASK-DEFINED / NOT
IMPLEMENTED / NOT INDEPENDENTLY ACCEPTED`, `Current implementation
phase: V0.5-E`, `V0.5-E implementation: IN PROGRESS`, and `V0.5-E
remains IN PROGRESS` record status at the Unit #2/#3/#4 checkpoints
they describe and are superseded by this block and by the final freeze
status at the top of this section.
V0.5-E PHASE-COMPLETION INDEPENDENT IMPLEMENTATION ACCEPTANCE AUDIT:
PASS
(`docs/governance/completed/v0.5-e/phase-completion/V05E-PHASE-COMPLETION-INDEPENDENT-IMPLEMENTATION-ACCEPTANCE-AUDIT-001.md`;
audited tree identical to `9cb1904a22f6219875719e200140440d9ee77336`
and `157556c13154cf868ecaa4c92b165918b7a51c81`)
Independently counted frozen contract matrix: 133 / 133 VERIFIED
(22 INV, 38 AC, 52 Negative, 21 AuditTargets); 0 EVIDENCE-GAP;
0 VIOLATED; 0 DEFERRED; 0 OUT-OF-SCOPE. Fresh adversarial probes:
11 / 11 passed against the real IndexedDB Evidence adapter and the
Core/service surfaces; probes removed. Repository-default `npm test`:
34 files, 565 tests passed; architecture 20 / 20; focused 180 + 155;
strict TypeScript, build, `git diff --check` PASS. New
acceptance-blocking findings: 0.
V05E-UNIT5-REAUD2-001: MINOR / NON-BLOCKING / OPEN (confirmed at phase
level; backlog; hardening permitted, not required)
V05E-UNIT5-AUD-004: OBSERVATION (confirmed)
V05E-IMPL1-AUD-001: TEST-GAP, non-blocking (confirmed; guard exercised
by a fresh probe)
Phase-audit observations (non-findings): V05E-PHASE-AUD-OBS-001
(multi-instance stale-S0 liveness is the fail-closed consequence of the
frozen no-abandonment rule), V05E-PHASE-AUD-OBS-002 (destruction of
both snapshot and witness stores is indistinguishable from never-created
by the accepted Unit #2 mechanism), V05E-PHASE-AUD-OBS-003 (Research
additions after composite READY require an explicit Evidence startup
reload before admission).
At the phase-audit checkpoint d8ac0ed365749aa6c170f4be040a80188c69e898
V0.5-E implementation was recorded as INDEPENDENTLY ACCEPTED / PENDING
FINAL FREEZE AND STATUS RECONCILIATION (not FROZEN or COMPLETE by that
gate), with next gate V0.5-E FINAL FREEZE AND STATUS RECONCILIATION.
That gate has since completed
(`docs/governance/completed/v0.5-e/final-freeze/V05E-FINAL-FREEZE-STATUS-RECONCILIATION-001.md`):
V0.5-E is COMPLETE / ACCEPTED / FROZEN, and the next boundary is
NEXT PHASE: UNAUTHORIZED / ROADMAP DECISION REQUIRED.
The earlier next-gate line below (`V0.5-E PHASE-COMPLETION INDEPENDENT
IMPLEMENTATION ACCEPTANCE AUDIT`) is the roadmap-review record of the
gate that the phase audit completed.
Next gate (historical, roadmap-review record): V0.5-E PHASE-COMPLETION
INDEPENDENT IMPLEMENTATION ACCEPTANCE AUDIT

Unit #3 implements read-only Evidence startup hydration and composite
readiness coordination. It hydrates and validates Research through
ResearchService before loading Evidence, validates decoded or genuine
first-run empty Evidence through the accepted Evidence Core validator,
and publishes READY only for the current validated Research/Evidence
pair. Persistence failures, including previously-acknowledged-but-
missing, remain distinct non-ready outcomes. Unit #3 does not implement
admission mutation, persistence saves, pending S1, retry, uncertain
write recovery, missing-data recovery, UI integration, or composition
root wiring. At the Unit #3 acceptance checkpoint, Unit #4 and later
V0.5-E work had not started.

Unit #3 validation:

- Focused Evidence, Research, and architecture tests: 7 files,
  173 tests passed.
- Complete suite: 30 files, 490 tests passed.
- Production build: PASS.
- `git diff --check`: PASS before checkpoint.

Unit #3 minimal remediation:

At the Round 1 remediation checkpoint, the original finding
V05E-IMPL3-AUD-001 (MAJOR) was recorded as REMEDIATED / PENDING
INDEPENDENT RE-AUDIT. The final independent re-audit later CLOSED the
finding, as recorded below.
EvidenceStartupCoordinator now depends on a load-only
EvidencePersistenceReader; EvidencePersistencePort and the browser
adapter remain unchanged. A type-level assertion and runtime test
verify that the coordinator accepts only the read capability.

Remediation validation:

- Focused Evidence, Research, and architecture tests: 7 files,
  174 tests passed.
- `npx tsc --ignoreConfig --noEmit --strict --target ES2022
  --moduleResolution Bundler --module ESNext --skipLibCheck
  tests/application/evidence/EvidenceStartupCoordinator.test.ts`: PASS.
- Complete suite: 30 files, 491 tests passed.
- Production build: PASS.
- `git diff --check`: PASS before checkpoint.

Unit #3 Round 2 minimal remediation:

The Round 1 independent re-audit determined the remediation was partial:
although the declared dependency was load-only, the TypeScript-private
parameter property still retained the original writable Evidence
persistence object at runtime. The finding remained open pending this
Round 2 remediation. The coordinator now stores a frozen projection
with only a `load()` member, delegating through the incoming object's
receiver. A runtime reflection regression verifies that this retained
capability is a different object, exposes no `save()`, preserves
receiver-dependent `load()` behavior, and never invokes the sentinel
save operation. The Round 1 load-only constructor test, type-level
assertion, and save non-use regression remain.

Round 2 validation:

- Focused Evidence, Research, and architecture tests: 7 files,
  175 tests passed.
- `npx tsc --ignoreConfig --noEmit --strict --target ES2022
  --moduleResolution Bundler --module ESNext --skipLibCheck
  tests/application/evidence/EvidenceStartupCoordinator.test.ts`: PASS.
- Production build: PASS.
- First ordinary `npm test`: 4 files failed with 7 component-test
  timeouts; 485 tests passed.
- Isolated aggregate-failure diagnostics: RepositoryStartup,
  ComparisonHistoryControls, and ResearchWorkbench: 3 files, 9 tests
  passed; App: 1 file, 41 tests passed.
- Rerun ordinary `npm test`: 30 files, 492 tests passed.
- `git diff --check`: PASS before checkpoint.

Unit #3 final independent re-audit:

V0.5-E UNIT #3 FINAL INDEPENDENT RE-AUDIT: PASS

- V05E-IMPL3-AUD-001: CLOSED.
- New blockers: 0.
- New major findings: 0.
- Focused Unit #3 and prerequisite validation: 7 files, 175 tests
  passed.
- Explicit capability type-check: PASS.
- Production build: PASS.
- Ordinary `npm test`: 30 files, 492 tests passed.
- Temporary stale-success diagnostic: 1 test passed; the temporary
  audit test was removed.
- `git diff --check` across Unit #3 and both remediation commits: PASS.
- Final audited implementation checkpoint:
  7c10d506b1dcc20ad683c26430209851141465a1.
- Empty audit gate checkpoint:
  ec13567573b32ee6cd8384bba5c1cc84366fdf78.

Unit #1: INDEPENDENTLY ACCEPTED
Unit #2: INDEPENDENTLY ACCEPTED
Unit #3: INDEPENDENTLY ACCEPTED
Unit #3 final independent re-audit: PASS
V05E-IMPL3-AUD-001: CLOSED
New blockers: 0
New major findings: 0
Current implementation phase: V0.5-E
V0.5-E implementation: IN PROGRESS
Unit #4: INDEPENDENTLY ACCEPTED
Unit #5: TASK-DEFINED / NOT IMPLEMENTED / NOT INDEPENDENTLY ACCEPTED
V0.6-A and Scripture Evidence Compiler implementation remain NOT
AUTHORIZED.

Unit #4 implements Evidence admission mutation coordination with exact
pending-proposal retry. It admits only from current Unit #3 composite
READY, constructs and validates proposals through accepted Evidence
Core APIs, and publishes S1 only after acknowledged persistence.
Known non-commit preserves authoritative S0 and the exact pending S1,
blocks competing semantic mutation, and permits explicit retry of the
same S1. A persistence report that previously acknowledged data is
missing blocks mutation and retry without recreating the dataset. An
uncertain outcome enters a distinct mutation-blocked recovery-required
state without asserting either dataset as newly durable authority.

Unit #4 does not implement full uncertain-write recovery,
previously-acknowledged-missing recovery, cancellation, abandonment,
replacement, UI, composition-root wiring, Unit #5, V0.6-A,
ResearchClaim, Scripture Evidence Compiler, provenance/lineage
expansion, or interpretation. Units #1, #2, and #3 remain
independently accepted. V0.5-E remains IN PROGRESS.

Unit #4 validation:

- Focused Unit #4, Unit #3 startup, Unit #1 Evidence Core, Unit #2
  Evidence persistence, V0.5-D Research Core/Application/persistence,
  and architecture tests: 8 files, 200 tests passed.
- Explicit strict Unit #4 TypeScript check: PASS.
- Production build: PASS.
- First ordinary `npm test`: 5 existing tests timed out under load;
  512 passed. No timeout or worker settings were changed.
- Rerun ordinary `npm test`: 31 files, 517 tests passed.
- `git diff --check`: PASS before checkpoint.

Unit #4 controlled re-audit remediation:

The controlled independent re-audit found
V05E-IMPL4-CREAUD-001 (BLOCKER): synchronous READY-snapshot
notification could reenter admission before the outer operation had
established mutation exclusivity. The directly related proof gap,
V05E-IMPL4-CREAUD-002 (TEST-GAP), identified missing regression
coverage for READY reentry, retry-in-flight competition, and stale
known-noncommit/uncertain completion after startup changes.

The coordinator now acquires one operation identity before READY
synchronization or any synchronous listener notification. Competing
admit/retry calls are blocked until the owning operation reaches a
terminal result; the same identity guards its save completion. READY
revalidation, stale-startup checks, exact pending S1 retry, and
uncertainty/missing-data distinctions remain in force.

Remediation tests cover synchronous READY reentry with exactly one
proposal/save, competing admission during an exact retry held in
flight, known-noncommit retry completion after startup changes, and
uncertain retry completion after startup changes. The uncertain case
remains recovery-required because the current save outcome is
unresolved; it publishes neither S0 nor S1 as authoritative.

V05E-IMPL4-CREAUD-001: REMEDIATED / PENDING CONTROLLED INDEPENDENT
RE-AUDIT
V05E-IMPL4-CREAUD-002: REMEDIATED / PENDING CONTROLLED INDEPENDENT
RE-AUDIT
Unit #4: INDEPENDENTLY ACCEPTED
Unit #5: TASK-DEFINED / NOT IMPLEMENTED / NOT INDEPENDENTLY ACCEPTED
Units #1, #2, and #3 remain independently accepted.
V0.5-E remains IN PROGRESS; no later phase is authorized.

Remediation validation:

- Focused Unit #4 and prerequisite regression: 8 files,
  204 tests passed.
- Explicit strict Unit #4 TypeScript capability check: PASS.
- Production build: PASS.
- First ordinary `npm test`: 1 pre-existing App test timed out under
  suite load; 520 tests passed. No timeout or worker settings changed.
- Isolated `tests/components/App.test.tsx`: 41 tests passed.
- Rerun ordinary `npm test`: 31 files, 521 tests passed.
- `git diff --check`: PASS before checkpoint.

Unit #4 Round 2 minimal remediation:

The controlled re-audit identified V05E-IMPL4-CREAUD2-001 (MAJOR):
a synchronous subscriber exception during `saving` publication could
interrupt the operation before persistence began and leave a false
permanent save-in-flight state. Unit #4 publication now isolates each
subscriber exception, reports it through `console.error`, and
continues notifying later subscribers. Persistence outcome and
coordinator lifecycle remain independent of observer failures.
Focused regressions cover READY synchronization, saving, acknowledged,
known-noncommit, uncertain, previously-acknowledged-but-missing, and
not-ready publication failures, including later listener delivery,
truthful terminal snapshots, and subsequent mutation availability.

The remaining stale-completion portion of
V05E-IMPL4-CREAUD-002 is mapping-corrected: the frozen Unit #4
coordinator serializes semantic mutations and holds ownership through
each save completion. Unit #3 startup transitions do not supersede or
cancel that Unit #4 operation. The applicable contract instead
requires an acknowledged completion after startup changes to publish
`acknowledged-needs-startup-refresh`, a known non-commit to preserve S0
and exact pending S1, and an uncertain result to enter
`recovery-required`. Existing deferred-persistence tests exercise
these startup-change cases. There is no authorized operation that can
make such a save completion stale or select a newer Unit #4 state.

V05E-IMPL4-CREAUD-001: CLOSED
V05E-IMPL4-CREAUD-002: MAPPING-CORRECTED / PENDING CONTROLLED
INDEPENDENT RE-AUDIT
V05E-IMPL4-CREAUD2-001: REMEDIATED / PENDING CONTROLLED INDEPENDENT
RE-AUDIT
Unit #4: INDEPENDENTLY ACCEPTED
Unit #5: TASK-DEFINED / NOT IMPLEMENTED / NOT INDEPENDENTLY ACCEPTED
Units #1, #2, and #3 remain independently accepted.
V0.5-E remains IN PROGRESS; no later phase is authorized.

Round 2 validation:

- Focused Unit #4 and prerequisite regression: 8 files,
  211 tests passed.
- Explicit strict Unit #4 TypeScript capability check: PASS.
- Production build: PASS.
- Ordinary `npm test`: 31 files, 528 tests passed.
- `git diff --check`: PASS before checkpoint.

Unit #4 Round 3 minimal remediation:

The controlled Round 2 re-audit reproduced
V05E-IMPL4-CREAUD3-001 (MAJOR): a Unit #3 hydration started before Unit
#4 save acknowledgment could publish stale READY afterward, allowing
Unit #4 to propose a competing mutation from stale S0. Unit #4 now
records the Unit #3 startup attempt current at acknowledgment and
requires a READY snapshot from a strictly later attempt before
subsequent admission. Pre-acknowledgment hydration completion remains
read-only and cannot replace acknowledged S1 as the mutation base.
Known-noncommit exact-S1 retry, uncertain fail-closed behavior,
serialized mutation ownership, and listener isolation are unchanged.

A permanent public-coordinator regression uses deferred persistence to
start Unit #3 hydration before acknowledgment, complete its stale S0
load after acknowledgment, verify that it cannot persist S2, then
verify that a later post-acknowledgment hydration loads S1 and permits
a valid subsequent admission. The regression failed against the
predecessor implementation and passed after remediation.

V05E-IMPL4-CREAUD3-001: CLOSED
Unit #4: INDEPENDENTLY ACCEPTED
Unit #5: TASK-DEFINED / NOT IMPLEMENTED / NOT INDEPENDENTLY ACCEPTED
Units #1, #2, and #3 remain independently accepted.
V0.5-E remains IN PROGRESS; no later phase is authorized.

Round 3 validation:

- Focused Unit #4 and prerequisite regression: 8 files,
  212 tests passed.
- Explicit strict Unit #4 TypeScript check: PASS.
- Production build: PASS.
- First ordinary `npm test`: 4 component files failed with 21 test
  timeouts under suite load; 508 tests passed.
- Isolated timed-out component files: 4 files, 50 tests passed.
- Rerun ordinary `npm test`: 31 files, 529 tests passed.
- `git diff --check`: PASS before checkpoint.

Unit #4 controlled independent re-audit after Round 3:

V0.5-E UNIT #4 CONTROLLED INDEPENDENT RE-AUDIT AFTER ROUND 3
REMEDIATION: PASS

- Audit-success checkpoint: b1be6b396f8a04183af2007e1636ab740fe5b2d9
  (empty checkpoint; tree-identical to
  71dd1cd1ba774cbb9741a5788a4acbba4c4bd0c5).
- V05E-IMPL4-CREAUD-001: CLOSED (non-regressed).
- V05E-IMPL4-CREAUD-002: MAPPING-CORRECTED / MAPPING-CORRECTED
  (non-regressed).
- V05E-IMPL4-CREAUD2-001: REMEDIATED (non-regressed).
- V05E-IMPL4-CREAUD3-001: CLOSED.
- Unit #4: INDEPENDENTLY ACCEPTED.

V0.5-E Unit #5 task definition:

Task identifier:
V05E-UNIT5-IMPL-TASK-001

Task title:
V0.5-E Unit #5 — Evidence admission recovery and UI/composition
integration

Authority sources:

- docs/architecture/V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md
- docs/architecture/V0.5-E-PHASE-DEFINITION-0.1.0.md
- Accepted Unit #1 through Unit #4 checkpoints recorded in this file

Objective:

Implement only the remaining frozen V0.5-E responsibilities not already
independently accepted in Units #1 through #4 by wiring accepted
Evidence startup/admission/persistence behavior into application/UI
surfaces and by implementing the missing recovery orchestration required
to satisfy uncertain and missing-after-acknowledgment paths without
altering frozen semantics.

In-scope implementation responsibilities:

1. Add a bounded application orchestration surface that composes accepted
   Unit #3 startup and accepted Unit #4 admission behavior without
   redefining either contract.
2. Implement recovery orchestration for recovery-required states so that
   mutation remains blocked until a fresh complete load/validation
   re-establishes READY (AC-32, AC-33, AC-34; INV-21).
3. Preserve and surface the distinct previously-acknowledged-dataset-
   missing condition as non-ready/mutation-blocked through the
   application/UI path (AC-22, AC-38; INV-17; Negative-52;
   AuditTarget-21).
4. Wire explicit, user-initiated admission actions (ACCEPTED/REJECTED)
   through the accepted Unit #4 contract; no automatic admission.
5. Expose known non-commit pending-proposal behavior through public
   application/UI behavior, including exact retry and competing-mutation
   blocking (AC-29, AC-30, AC-31; INV-22; Negative-38, Negative-51;
   AuditTarget-11).
6. Preserve frozen isolation boundaries in UI/composition behavior:
   History isolation, Mechanical Fact isolation, and
   Claim/Compiler-isolation non-regression (AC-35, AC-36, AC-37).

Explicit non-goals / forbidden scope:

- No changes to frozen V0.5-E semantics, requirement IDs, or wording.
- No Unit #1 Core semantic redesign or identity model change.
- No Unit #2 persistence-schema or durability-contract redesign.
- No Unit #3 startup capability expansion beyond load/readiness.
- No Unit #4 mutation semantics redesign, cancellation, abandonment,
  or proposal replacement.
- No implementation of ResearchClaim, Compiler/provenance/lineage,
  V0.6-A, or future-phase workflow/authorization machinery.
- No unauthorized package/configuration/schema/UI-phase expansion.

Accepted dependencies:

- Unit #1 accepted Evidence Core semantics and validators.
- Unit #2 accepted persistence outcomes and durability boundaries.
- Unit #3 accepted startup/readiness hydration contract.
- Unit #4 accepted admission/known-noncommit/freshness/serialized
  mutation contract.

Protected boundaries:

- `src/core/evidence/`: preserve accepted semantics and identities.
- `src/platform/browser/IndexedDbEvidencePersistence.ts`: preserve
  accepted durability and missing-after-acknowledgment behavior.
- `src/application/evidence/EvidenceStartupCoordinator.ts`: remains
  load-only startup/readiness coordination.
- `src/application/evidence/EvidenceAdmissionCoordinator.ts`: remains
  the accepted mutation coordinator; Unit #5 consumes it.
- Frozen docs under `docs/architecture/V0.5-E-*.md` are immutable.

Minimum required implementation evidence:

1. Public-behavior tests for Unit #5 orchestration/UI paths covering:
   uncertain recovery gating/recovery, missing-after-acknowledgment
   gating, explicit admission-only behavior, known non-commit pending
   preservation, exact retry, and competing-mutation blocking.
2. Negative tests for forbidden transitions relevant to Unit #5:
   Negative-07/08/09/10, Negative-38, Negative-40/41/42/43,
   Negative-51, and Negative-52.
3. Non-regression coverage for accepted Unit #1 through Unit #4
   contracts wherever Unit #5 touches their surfaces.
4. Focused validation suite plus strict TypeScript check, production
   build, ordinary `npm test`, dependency-direction checks, and
   `git diff --check`.

Task completion boundary:

Unit #5 task completion means implementation and committed tests satisfy
this bounded task definition with a clean validation gate. Independent
acceptance still requires a separate controlled Unit #5 audit gate.

Current status:

Unit #5: INDEPENDENTLY ACCEPTED after the controlled independent
re-audit Round 2 PASS recorded in the status block above; the history
below is preserved. At the independent implementation audit it was
IMPLEMENTED / INDEPENDENT IMPLEMENTATION AUDIT FAIL / PENDING
REMEDIATION / NOT INDEPENDENTLY ACCEPTED. The provenance-verified
implementation attempt
was excluded from the blocker documentation, validation-policy,
alternative-validation, and remediation-decision checkpoints and was
first committed, together with the authorized R-A/R-B remediation, in
the remediation checkpoint recorded below. Required default
architecture and full-suite validation are blocked by reproducible
Node/V8 heap exhaustion; this does not identify a specific root cause
or establish acceptance or rejection. The first validation-policy
attempt (V05E-VALBASE-OOM-POLICY-001) ABORTED with no repository
mutation and no checkpoint. The replacement single-use gate
(V05E-VALBASE-OOM-POLICY-002) completed the V0.5-E VALIDATION POLICY
DECISION and defined the narrow fail-closed BASELINE-EQUIVALENCE +
COMPLETE BOUNDED-PARTITION policy in
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`.
The authorized alternative-validation gate
(V05E-VALBASE-OOM-ALTVAL-001) then executed the frozen policy and
returned ALTERNATIVE VALIDATION FAIL, recorded in
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-VALIDATION.md`:
32 of 33 manifest files passed in bounded partitions (526 tests, 0
failures) and the clean-baseline bounded architecture run passed
11/11, but the candidate's architecture run is non-terminating —
candidate-introduced reachability makes the committed architecture
test scan a committed file on which its token loop never reaches EOF —
and the candidate's direct UI-layer import of `application/evidence/…`
is a forbidden reference under the committed architecture test. No
actual candidate architecture assertion result exists. Default
validation remains DEFAULT VALIDATION INCOMPLETE / BASELINE-BLOCKED.
The V0.5-E UNIT #5 ARCHITECTURE BLOCKER REMEDIATION DECISION gate
(V05E-UNIT5-ARCHBLOCK-DECISION-001) has authorized exactly two
remediation units in
`docs/governance/completed/v0.5-e/architecture-blocker/V05E-UNIT5-ARCHITECTURE-BLOCKER-REMEDIATION-DECISION-0.1.0.md`:
R-A, a minimal scanner progress-invariant repair in the committed
architecture test with committed positive/negative regressions and no
weakening of assertions, roots, scope, or forbidden patterns; and R-B,
the minimum Unit #5 composition-boundary correction removing direct
UI-layer imports of `application/evidence` capabilities while
preserving explicit-admission-only, startup/recovery, exact retry,
competing-mutation blocking, uncertainty fail-closed, and Unit #4
freshness behavior. The V0.5-E UNIT #5 ARCHITECTURE BLOCKER REMEDIATION
IMPLEMENTATION gate (V05E-UNIT5-ARCHBLOCK-IMPL-001) then implemented
R-A and R-B and committed them together with the inherited Unit #5
candidate in one remediation checkpoint. R-A: the architecture test's
token loop now tracks template substitutions and rescans `}` as
template text, and enforces a progress invariant that raises an
explicit diagnostic rather than stalling; four committed regressions
cover template `#` termination, continued prohibited-identifier
detection, the explicit stall diagnostic, and rejection of UI-layer
`application/evidence/` and `core/evidence/` dependencies. R-B: a
narrow `EvidenceWorkbenchCapability` presentation interface is defined
in `src/components/EvidenceWorkbench.tsx` with no Evidence-path
imports; `src/App.tsx` consumes only that type; `src/main.tsx` remains
the sole constructor of `EvidenceWorkbenchService` and
`IndexedDbEvidencePersistence` and injects the service structurally.
Focused validation: corrected architecture test 15/15 actual PASS on
the remediated candidate and on the clean baseline tree; R-A alone
against the pre-R-B candidate produced 1 actual FAIL on the forbidden
UI dependency; focused Unit #5 9 PASS; Unit #3/#4, Evidence Core,
Evidence persistence, ResearchService, platform dependency-direction
157 PASS; touched component tests 50 PASS; formerly-OOM five-file
grouping 75 PASS; strict TypeScript, build, `git diff --check` PASS.
The remediation checkpoint is not the Unit #5 implementation
checkpoint-completion commit. The V0.5-E VALIDATION BASELINE BLOCKER
AUTHORIZED ALTERNATIVE REVALIDATION gate
(V05E-VALBASE-OOM-ALTREVAL-RARB-001) then re-executed the frozen policy
against the remediated candidate at
8029b4eef7ad97f3898ff0257505aae230690d09 and returned ALTERNATIVE
REVALIDATION PASS, recorded in
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-REVALIDATION-AFTER-R-A-R-B.md`:
all 33 manifest files passed in 7 bounded partitions (542 tests, 0
failures, no subdivision; reconciliation 33 assigned / 0 duplicate /
0 missing / 0 extraneous); the corrected architecture test produced
15/15 actual assertions standalone under the default runner on the
candidate and 15/15 on a temporary clean baseline worktree; R-B
dependency inspection found no UI-layer `application/evidence` or
`core/evidence` import and no alias, dynamic-import, re-export,
service-locator, global-state, or folder-renaming bypass; focused
Unit #5 (9), Unit #3/#4 and related non-regression (178 + 53 across
two focused groups), strict TypeScript, build, `git diff --check`, and
frozen/protected-scope checks passed; the candidate-specific
architecture non-termination is resolved without heap, worker, or
timeout changes. Default validation remains historically DEFAULT
VALIDATION INCOMPLETE / BASELINE-BLOCKED. Blocker V05E-VALBASE-OOM-001
is CLOSED — ALTERNATIVE REVALIDATION PASS AFTER R-A + R-B. See
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001.md`. The V0.5-E UNIT #5
IMPLEMENTATION CHECKPOINT COMPLETION gate
(V05E-UNIT5-CHECKPOINT-COMPLETION-001) then verified, without any
implementation change, that the Unit #5 implementation content entered
history at remediation checkpoint
8029b4eef7ad97f3898ff0257505aae230690d09 (sole parent
d5a3e16b3fc341cf32094a5c9bb94eac85bfb24c; nine paths), that the
revalidation checkpoint 9c3928019393dcc24c4df5b7589188b99159b812
changed documentation only, that the current `src/` and `tests/` trees
are byte-identical to the tree that received ALTERNATIVE REVALIDATION
PASS, that the blocker is CLOSED with complete evidence, that frozen
V0.5-E documents, the validation policy, the ALTVAL-001 record, the
remediation decision, the revalidation evidence, package/lockfile/
runner/schema files, and accepted Unit #1–#4 semantic files are
unchanged, and that no acceptance-critical Unit #5 requirement is
recorded as unresolved or PARTIAL. The V0.5-E UNIT #5 INDEPENDENT
IMPLEMENTATION AUDIT gate (V05E-UNIT5-INDEPENDENT-AUDIT-001) then
audited the complete range b980f3d..8029b4e independently and returned
**FAIL**, recorded in
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-INDEPENDENT-IMPLEMENTATION-AUDIT-001.md`.
Composition boundaries, the R-A scanner, protected scope, and every
validation command passed (repository-default `npm test` completed in
the audit environment: 33 files, 542 tests; architecture 15/15;
focused 178 + 53; strict TypeScript; build; `git diff --check`), but
an adversarial probe demonstrated V05E-UNIT5-AUD-001 (BLOCKER):
`EvidenceWorkbenchService.recover()` guards only
`pending-known-noncommit` and otherwise replaces the accepted Unit #4
admission coordinator, including while a save is in flight; a startup
hydration that read storage before the write committed then publishes
stale S0 as authoritative READY after S1 acknowledgment, bypassing the
Unit #4 freshness protection. With a permissive persistence a
competing S2 from stale S0 is acknowledged; with the accepted
IndexedDB adapter S2 is rejected at persistence but the service is
left in `pending-known-noncommit` with a false authoritative S0, an
unretryable proposal, blocked `recover()`, and no `hydrate()` exit.
The "Recover Evidence readiness" control is enabled during `saving`,
so the path is user-reachable. Related findings: V05E-UNIT5-AUD-002
(MAJOR, TEST-GAP: no committed regression for `recover()` racing a
save), V05E-UNIT5-AUD-003 (MINOR, TEST-GAP: Negative-43, Negative-40/
AC-33 content, AC-31/Negative-38 hydrate-while-pending, save-path
missing alert, Negative-07/08 covered only transitively), and
V05E-UNIT5-AUD-004 (OBSERVATION: `hydrate()` does not resynchronize
`acknowledged-needs-startup-refresh`; usability only). Unit #5 is
IMPLEMENTED / INDEPENDENT IMPLEMENTATION AUDIT FAIL / PENDING
REMEDIATION and is NOT INDEPENDENTLY ACCEPTED. Units #1–#4 remain
independently accepted and unchanged. Historical default validation
remains DEFAULT VALIDATION INCOMPLETE / BASELINE-BLOCKED; blocker
V05E-VALBASE-OOM-001 remains CLOSED by alternative revalidation. The
V0.5-E UNIT #5 AUDIT-FINDING REMEDIATION DECISION gate
(V05E-UNIT5-AUD001-REMEDIATION-DECISION-001) then re-verified AUD-001
against the unchanged source and authorized exactly one remediation
unit, R-C, in
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-DECISION-0.1.0.md`:
a minimal Unit #5 orchestration-layer correction in which `recover()`
uses an explicit safe-to-recover predicate derived from accepted public
coordinator state, fails closed (programmatically, not merely via UI
disabling) at least while admission is `saving` or
`pending-known-noncommit`, re-evaluates the predicate immediately
before any coordinator replacement, never replaces coordinator
identity while the previous instance owns an in-flight mutation, and
never builds authoritative READY from a hydration that began before
the relevant acknowledgment (Unit #4 CREAUD3-001 attempt/freshness
rule preserved; `startup.attempt > startupAttemptAtAcknowledgment`
required when the instance is `acknowledged-needs-startup-refresh`).
Unit #4 remains the sole serialized mutation/freshness authority; no
cancellation, abandonment, proposal regeneration, last-write-wins,
stale-load overwrite, or inferred persistence success is authorized.
AUD-002 is included as required closure: committed service-level
recover-during-save/stale-load-after-acknowledgment race regressions,
a programmatic unsafe-state fail-closed test, a safe-recovery-after-
settlement test, a real `IndexedDbEvidencePersistence` wedge-path
regression under existing `fake-indexeddb` infrastructure (or an
equivalent public-path test with written justification and re-audit
coverage), and predecessor-failure proof. AUD-003 is bounded to small
public-surface regressions of already-frozen Unit #5 negative
behaviors (hydrate-while-pending/exact retry, recovery-required
blocking and recovered-content equality, failed-recovery non-empty,
explicit action, save-path missing distinction). AUD-004 remains an
OBSERVATION and is out of scope unless R-C implementation demonstrates
a concrete frozen violation, in which case the implementation gate
must STOP for separate authorization. Authorized surfaces:
`EvidenceWorkbenchService` and its tests primarily;
`EvidenceWorkbench` capability/component only to expose recovery
availability (never as the sole fix); the smallest application-layer
exposure from accepted coordinator code only if strictly required; no
platform persistence changes. Unit #1–#4 files, frozen V0.5-E
documents, the validation policy, blocker history, and the independent
audit artifact remain unmodified. This decision does not implement
the remediation and does not accept Unit #5. Unit #5 remains
IMPLEMENTED / INDEPENDENT IMPLEMENTATION AUDIT FAIL / PENDING
REMEDIATION / NOT INDEPENDENTLY ACCEPTED; V05E-UNIT5-AUD-001 remains
OPEN. Next gate: V0.5-E UNIT #5 AUD-001 REMEDIATION IMPLEMENTATION —
R-C, followed by a separate independent controlled re-audit. The
V0.5-E UNIT #5 AUD-001 REMEDIATION IMPLEMENTATION — R-C gate
(V05E-UNIT5-AUD001-RC-IMPL-001) then implemented R-C, recorded in
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-IMPLEMENTATION-001.md`.
Predecessor failure was proven in a temporary worktree against both a
test double and the real `IndexedDbEvidencePersistence` wedge path
before implementation. `EvidenceWorkbenchService.recover()` now
evaluates one explicit safe-to-recover predicate over accepted public
coordinator state before starting hydration and again immediately
before coordinator replacement: `saving` and
`pending-known-noncommit` are unsafe at both points; at the
replacement point `acknowledged-needs-startup-refresh` additionally
requires the hydrated startup attempt to be strictly later than
`startupAttemptAtAcknowledgment`. Programmatic `recover()` fails
closed in unsafe states without starting hydration; no coordinator is
replaced while it owns an in-flight mutation; no stale hydration can
become authoritative after acknowledgment. No coordinator contract
exposure was needed; Unit #3/#4 coordinators, Core, the persistence
adapter, frozen documents, policy, blocker history, and prior audit/
decision artifacts are byte-identical. The "Recover Evidence
readiness" control additionally reflects `saving`/pending as disabled;
this mirrors the service and is not the guard. Regressions added:
four AUD-002 service race/freshness/settlement tests, one real
`IndexedDbEvidencePersistence` integration regression
(`tests/application/evidence/EvidenceWorkbenchServiceIndexedDb.test.ts`),
one component reflection/programmatic fail-closed test, and four
bounded AUD-003 service regressions (pending S1 preserved across
read-only hydrate with blocked recover and identical exact retry;
recovery-required retry blocking and recovered-content equality;
failed recovery load without empty substitution; save-path
previously-acknowledged-but-missing distinction). Four of the
committed regressions fail against the predecessor source and all
pass with R-C. Validation: new regressions 3 files/19 tests; focused
9 files/187 and 5 files/54; architecture 15/15; strict TypeScript;
build; repository-default `npm test` 34 files/552 tests PASS with no
resource failure (manifest 34; partition policy not required);
`git diff --check` PASS. AUD-004 remains an OBSERVATION and was not
implemented. At that checkpoint V05E-UNIT5-AUD-001 was REMEDIATION
IMPLEMENTED / PENDING CONTROLLED INDEPENDENT RE-AUDIT and not
independently closed. The V0.5-E UNIT #5 AUD-001 CONTROLLED
INDEPENDENT RE-AUDIT gate (V05E-UNIT5-AUD001-CONTROLLED-REAUDIT-001)
then returned FAIL, recorded in
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-CONTROLLED-INDEPENDENT-REAUDIT-001.md`.
Fresh probes confirmed that programmatic and UI `recover()` during
`saving` fails closed without hydration, that the real
`IndexedDbEvidencePersistence` wedge is no longer reproducible, that
safe recovery after settlement restores the durable acknowledged
dataset, and that bounded AUD-003 coverage is direct (AUD-003 CLOSED).
However, a fresh race demonstrated new finding V05E-UNIT5-REAUD-001
(MAJOR, acceptance-blocking, AUD-001 class): the post-hydration
predicate treats admission `ready` as replacement-safe, so when a
synchronous subscriber admits at the moment the recovery hydration's
READY publishes and persistence settles before the recover
continuation, `recover()` returns `ok` and rebuilds the coordinator on
the hydration's pre-write S0 after S1 was acknowledged; a competing S2
is then acknowledged from stale S0 with a permissive persistence. With
the accepted adapter the interleaving is blocked only by IDB timing.
The same probe fails on the predecessor; R-C did not remediate it.
AUD-002 is PARTIAL because no committed test exercises the
post-hydration check in an actually unsafe state and committed R-C
tests #2/#3 pass on the predecessor. AUD-004 remains an OBSERVATION.
Validation at the re-audit: focused 9 files/187 and 5 files/54;
strict TypeScript; build; repository-default `npm test` 34 files/552
PASS; `git diff --check` PASS; protected scope and Unit #1–#4
byte-identity intact. V05E-UNIT5-AUD-001 is NOT INDEPENDENTLY CLOSED;
Unit #5 remains IMPLEMENTED / INDEPENDENT AUDIT FAIL / CONTROLLED
RE-AUDIT FAIL / PENDING REMEDIATION / NOT INDEPENDENTLY ACCEPTED. The
V0.5-E UNIT #5 AUDIT-FINDING REMEDIATION DECISION —
V05E-UNIT5-REAUD-001 gate (V05E-UNIT5-REAUD001-REMEDIATION-DECISION-001)
then re-confirmed the P3 race in source and authorized exactly one
remediation unit, R-D, in
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-REMEDIATION-DECISION-0.1.0.md`:
a monotonic acknowledgment witness owned by the
`EvidenceWorkbenchService` lifetime, advanced synchronously at every
acknowledged semantic mutation publication (never by known-non-commit,
uncertain, rejected, blocked, synchronization, or replacement),
preserved across coordinator replacement, captured by `recover()`
before hydration together with the coordinator context, and compared
immediately before replacement after the R-C checks; any advancement
or incomparability fails recovery closed without replacing the
coordinator or publishing hydrated S0. R-D supplements R-C and leaves
Unit #4 the sole mutation/freshness authority; timing, latency,
microtask order, and UI state are not correctness mechanisms; the
smallest read-only coordinator exposure is permitted only if public
snapshot transitions cannot observe acknowledgment reliably. Required
evidence: a deterministic P3 service race with predecessor-failure
proof at `eb50c69d`, a scheduling-varied fast-acknowledgment race,
monotonic multi-acknowledgment invalidation, non-advancing outcomes,
witness survival across replacement, three separately observable guard
cases (R-C pre-hydration, R-C post-hydration in an actually unsafe
state, R-D witness), real-adapter coverage where practical, and the
full validation gate. AUD-003 is not reopened; AUD-004 remains an
OBSERVATION. This decision does not implement R-D, does not close
REAUD-001 or AUD-001, and does not accept Unit #5. The V0.5-E UNIT #5
REAUD-001 REMEDIATION IMPLEMENTATION — R-D gate
(V05E-UNIT5-REAUD001-RD-IMPL-001) then implemented R-D, recorded in
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-REMEDIATION-IMPLEMENTATION-001.md`.
Predecessor failure was proven nondestructively: the deterministic P3
regression, the fastest-path scheduling variant, the monotonic
multi-acknowledgment regression, and the fast-uncertain regression all
fail at `eb50c69d` with `recover()` returning `ok` after stale
replacement, and pass with R-D. `EvidenceWorkbenchService` now owns two
service-lifetime monotonic counters that survive coordinator
replacement: an acknowledgment witness advanced synchronously inside
the accepted coordinator's own publication whenever `saving`
transitions to `ready` or `acknowledged-needs-startup-refresh`, and a
write-began counter advanced on every `saving` publication; neither
advances on known-non-commit, uncertain, rejected, blocked,
synchronization, or replacement. `recover()` captures both counters and
the coordinator instance before hydration and, after both unchanged
R-C checks, fails closed with a distinct reason if the witness
advanced, a write began, or the coordinator changed, leaving the
current coordinator and authoritative state intact. No coordinator
exposure, UI, composition, persistence, or schema change was needed.
Regressions added: deterministic P3 race with S1 identity and S2
lineage assertions; five scheduling variants; monotonic
multi-acknowledgment across replacement; fast known-non-commit, fast
uncertain, and rejected/blocked non-advancement; separate AUD-002
pre-hydration and actually-unsafe post-hydration R-C guard cases; and a
real `IndexedDbEvidencePersistence` race regression. Validation:
service + integration 2 files/28; focused 9 files/200 and 5 files/54;
architecture 15 + 5; strict TypeScript; build; repository-default
`npm test` 34 files/565 PASS with no resource failure (manifest 34);
`git diff --check` PASS; protected scope and Unit #1–#4 byte-identity
intact. V05E-UNIT5-REAUD-001 is REMEDIATION IMPLEMENTED / PENDING
CONTROLLED INDEPENDENT RE-AUDIT ROUND 2; AUD-001 remains NOT
INDEPENDENTLY CLOSED; AUD-002 closure evidence awaits independent
adjudication; AUD-003 remains CLOSED; AUD-004 remains an OBSERVATION.
Unit #5 remains IMPLEMENTED / INDEPENDENT AUDIT FAIL / CONTROLLED
RE-AUDIT FAIL / PENDING RE-AUDIT / NOT INDEPENDENTLY ACCEPTED. Next
gate: V0.5-E UNIT #5 REAUD-001 CONTROLLED INDEPENDENT RE-AUDIT — ROUND
2, which must not inherit acceptance from this implementation gate.
The V0.5-E UNIT #5 REAUD-001 CONTROLLED INDEPENDENT RE-AUDIT — ROUND 2
gate (V05E-UNIT5-REAUD001-ROUND2-001) then returned PASS, recorded in
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-CONTROLLED-INDEPENDENT-REAUDIT-ROUND2.md`.
Fresh independent probes (an independent ledger persistence double with
tick-controlled settlement and a publication tracer) reproduced the P3
race and seven settlement schedules: synchronous and one-hop
acknowledgments are blocked by the witness, two or more hops and
macrotasks by the R-C save-in-flight guard, and `recover()` never
returned `ok`; acknowledged S1 remained the exact authoritative object,
S2 derived from S1 with correct supersession, and durable state matched.
Nine fresh probes and the four committed R-D discriminators fail on the
pre-R-D predecessor `eb50c69d` with `recover()` returning `ok`. Fast
known-non-commit, uncertain, previously-acknowledged-but-missing,
rejected, and blocked outcomes never advanced the witness; the
write-began rule also closes the fast previously-acknowledged-but-missing
case that R-C did not enumerate; liveness is preserved after every
unsafe outcome settles. Multiple acknowledgments across coordinator
replacement keep invalidating earlier attempts. Both R-C guards remain
reachable and decisive; R-B composition is intact; Unit #1–#4 files are
unchanged since Unit #4 acceptance. Real-adapter probes with
`IndexedDbEvidencePersistence` showed only R-C guard outcomes and exact
durable state; adapter latency was not treated as proof. Validation:
focused 9 files/200 and 5 files/54; architecture 20; strict TypeScript;
build; repository-default `npm test` 34 files/565 PASS with no resource
failure; `git diff --check` PASS. V05E-UNIT5-REAUD-001 and
V05E-UNIT5-AUD-001 are CLOSED independently; AUD-002 is CLOSED; AUD-003
remains CLOSED; AUD-004 remains an OBSERVATION. One new MINOR,
non-acceptance-blocking finding, V05E-UNIT5-REAUD2-001, records that the
unchanged `hydrate()` path replaces a coordinator that received a fast
save-path previously-acknowledged-but-missing report during the
hydration READY window (unreachable with the accepted adapter; no data
loss, false acknowledgment, or wedge; outside R-D scope); it is routed
to the next gate. Unit #5 is INDEPENDENTLY ACCEPTED. The V0.5-E UNIT
#5 FINAL AUDIT STATUS RECONCILIATION / REMAINING-UNITS ROADMAP REVIEW
gate (V05E-UNIT5-FINAL-STATUS-ROADMAP-001) then verified Round 2 PASS
and Unit #5 acceptance independently from the Round 2 artifact,
disposed V05E-UNIT5-REAUD2-001 as a DEFERRED NON-BLOCKING BACKLOG ITEM
(hardening permitted, not required; mandatory input to the phase-
completion audit), and mechanically derived from the frozen
specification, the frozen phase definition, and the accepted Unit
#1–#5 records that every one of the 133 frozen requirement items
(22 INV, 38 AC, 52 Negative, 21 AuditTargets) is satisfied by an
independently accepted unit and that no repository authority names a
later implementation unit. Remaining V0.5-E implementation units: 0.
V0.5-E is not declared complete or frozen by that review: repository
precedent (V0.5-C, V0.5-D) requires a phase-level independent
implementation acceptance audit over the integrated accepted units
against the complete frozen acceptance contract, followed by AGENTS.md
freeze reconciliation. The review is recorded in
`docs/governance/completed/v0.5-e/phase-completion/V05E-REMAINING-UNITS-ROADMAP-REVIEW-001.md`; it
performed no implementation and granted no new implementation
authority. Next gate at that checkpoint: V0.5-E PHASE-COMPLETION
INDEPENDENT IMPLEMENTATION ACCEPTANCE AUDIT, which subsequently passed
(checkpoint d8ac0ed365749aa6c170f4be040a80188c69e898) and was followed
by the completed final freeze recorded at the top of this section.

The task-definition gate did not authorize Unit #5 implementation.

Unit #2 does not implement Evidence hydration coordination, composite
admission mutation coordination, pending-proposal ownership, retry
orchestration, uncertain-write recovery, missing-data recovery, or UI
integration. V0.5-E remained IN PROGRESS at the Unit #2 checkpoint
(historical; V0.5-E is now COMPLETE / ACCEPTED / FROZEN, see the top
of this section).
V0.6-A and Scripture Evidence Compiler implementation remain NOT
AUTHORIZED.

V0.5-E implementation-entry audit:

PASS

V0.5-E specification audit:

COMPLETED / READY FOR FREEZE

V0.5-E specification re-audit:

READY FOR SPECIFICATION FREEZE

V0.5-E specification findings:

V05E-SPEC-AUD-001: CLOSED
V05E-SPEC-AUD-002: CLOSED

V0.5-D implementation status:

ACCEPTED / FROZEN

V0.5-D governing implementation specification:

docs/architecture/V0.5-D-RESEARCHRUN-OBSERVATION-0.1.0.md

V0.5-D specification:
0.1.0 FROZEN

V0.5-D specification implementation blockers:

0

V0.5-D implementation acceptance contract:

36 acceptance criteria
53 negative acceptance tests
22 adversarial audit targets

V0.5-D final independent implementation acceptance:

V0.5-D IMPLEMENTATION ACCEPTANCE FINAL RE-AUDIT:
ACCEPTED — READY FOR IMPLEMENTATION FREEZE

Prior implementation findings:
4 / 4 CLOSED

Accepted validation:

AC: 36 / 36 PASS
Negative tests: 53 / 53 PASS
Audit targets: 22 / 22 PASS
AuditTarget-13: PASS
Targeted ResearchService: 1 file / 32 tests PASS
ResearchService + architecture: 2 files / 38 tests PASS
Focused: 6 files / 134 tests PASS
Full: 27 files / 404 tests PASS
Production build: PASS

V0.5-D implementation-entry audit result before reconciliation:

PRE-AUTHORIZATION RECONCILIATION REQUIRED

Implementation-entry gate:
A-Z PASS

Implementation-entry blockers:
0

Pre-authorization reconciliation:
RESOLVED by this authorization checkpoint after the AGENTS.md
contradiction audit passes.

V0.5-E Evidence Promotion + Audit is the latest frozen implementation
phase; there is no current implementation phase. V0.5-C remains frozen
for the bounded scope in its frozen specification. V0.5-D is accepted
and frozen under its governing 0.1.0 specification. V0.5-E is COMPLETE
/ ACCEPTED / FROZEN under its frozen phase definition and normative
specification; its accepted implementation tree is the authoritative
completed V0.5-E baseline. This does not authorize V0.6-A, Scripture
Evidence Compiler implementation, ResearchClaim implementation, Keyword
Concordance, Hebrew/L1/L2 persistence, or cloud/multi-device
synchronization. V0.6-A and Scripture Evidence Compiler implementation
remain NOT AUTHORIZED. The adopted post-V0.5-E phase and its bounded
Unit 2 acceptance are recorded in Section 1 above; Unit 2 is
IMPLEMENTED / INDEPENDENTLY ACCEPTED. Unit 3 is IMPLEMENTED /
INDEPENDENTLY ACCEPTED, as bounded in Section 1. Unit 4 is IMPLEMENTED /
INDEPENDENTLY ACCEPTED, as bounded in Section 1.
Unit 5 is IMPLEMENTED / INDEPENDENTLY ACCEPTED, as bounded in
Section 1. Unit 6 is IMPLEMENTED / INDEPENDENTLY ACCEPTED, as
bounded in Section 1. Unit 7 is IMPLEMENTED / INDEPENDENTLY ACCEPTED, as bounded in
Section 1. Unit 8 is IMPLEMENTED / INDEPENDENTLY ACCEPTED,
as bounded in Section 1. Unit 9 phase-completion independent audit
is ACCEPT. The foundation phase is COMPLETE / INDEPENDENTLY ACCEPTED /
CLOSED; the next phase is NOT YET DEFINED / NOT AUTHORIZED.
All deferred work remains unauthorized.

The workbench is an offline-first application for Scripture reading,
parallel comparison, canonical chapter navigation, candidate
transforms, mechanical analysis, and auditable research.

V0.5-C implements and freezes persistent History. V0.5-D
ResearchRun + Observation is accepted and frozen. V0.5-E Evidence
Promotion + Audit is complete, accepted, and frozen. Other research
capabilities, including Blind isolation, Keyword Concordance,
ResearchClaim, Scripture Evidence Compiler, and ontology/entity
research, are not authorized and are not implemented.

Primary targets:

- Windows browser / PWA;
- Android and iOS through Capacitor.

The former in-memory Observation prototype has been replaced by the
V0.5-D ResearchWorkbench and durable Research persistence. The
implementation is accepted and frozen. Evidence, Blind isolation,
Keyword Concordance, and ontology research are not implemented by this
phase.

V0.5-B implements the Comparison History UI and Replay. V0.5-C adds
durable History persistence and is FROZEN after acceptance.

Do not infer implementation from goals, planned phases, UI
placeholders, or future-design candidates.

---

## 2. Permanent Architecture Invariants

### Dependency direction

UI
↓
Application / Research Services
↓
Domain Core
↓
Repository Interfaces
↓
Platform / Persistence Adapters

Core may define ports/interfaces. Platform implementations may depend
on Core ports. Core MUST NOT import Platform implementations or depend
on Browser, Capacitor, SQLite, SQL.js, or other platform APIs.

Presentation MUST NOT know physical Scripture storage details.
Presentation delegates canonical coordinates and Scripture retrieval
to Core and BibleRepository abstractions.

Scripture source data and research data MUST remain separate. Research
conclusions MUST NOT be written into BibleWork, Book, Chapter, Section,
or Verse records.

DeepDelta is a generic comparison engine. It MUST NOT depend on
Scripture, mapping, ontology, React, Capacitor, Platform, SQLite,
BibleRepository implementations, or Comparison History. Comparison,
mapping, ontology, or blind analysis may depend on DeepDelta.

### Illustrative project layout

The current layout illustrates separation; it is not an immutable
directory contract beyond the explicit boundaries elsewhere in this
document.

src/
├── core/
│   ├── scripture/
│   ├── repository/
│   ├── legacy/
│   ├── comparison-history/
│   ├── transform-graph/
│   ├── research/
│   └── deep-delta/
├── platform/
│   ├── aloudbibles/
│   ├── browser/
│   ├── crypto/
│   ├── encoding/
│   ├── files/
│   ├── sqlite/
│   ├── memory/
│   └── capacitor/
├── components/
├── App.tsx
└── main.tsx

tests/ follows the corresponding core, platform, and component
boundaries.

### Scripture domain and canonical coordinates

The canonical hierarchy is:

BibleWork
└── Book
    └── Chapter
        ├── Section
        └── Verse

Scripture domain objects MUST NOT depend on React, Capacitor, SQLite,
SQL.js, browser/mobile APIs, database cursors, legacy offsets,
filesystem handles, or SHA implementations.

The only supported canonical structure is 66 books and 1189 chapters.
Canonical absoluteChapterNumber is an integer in 1..1189. The
coordinate system is independent of Work or translation.

Book coordinates:

- bookNumber is 1-based canonical order;
- chaptersOffset is the number of canonical chapters before the Book
  and is 0-based;
- chapterCount is the number of chapters in the Book.

Chapter coordinates:

- chapterNumber is 1-based within its Book;
- absoluteChapterNumber is canonical across all Books.

The ONLY canonical definition is:

absoluteChapterNumber =
book.chaptersOffset + chapterNumber

storageId and legacy `_id` are persistence identities only and MUST
NOT define Scripture coordinates. Never derive coordinates from
storage identity, array position, versesOffset, or row position.

Book bounds are derived, not separate mutable truths:

firstAbsoluteChapter = chaptersOffset + 1
lastAbsoluteChapter = chaptersOffset + chapterCount

Core owns both directions of canonical lookup:

- Book + chapter → absolute Chapter;
- absolute Chapter → Book + chapter, using
  chaptersOffset < absoluteChapterNumber <=
  chaptersOffset + chapterCount.

UI and Repository implementations MUST NOT duplicate canonical lookup
mathematics. Reject non-standard Work structures; do not guess,
normalize, remap, or silently repair them. Validate canonical Book
order, bookNumber, per-Book chapterCount, chaptersOffset, and
continuous structure, not only total counts.

Canonical boundary examples:

| Absolute | Canonical location |
|---:|---|
| 1 | Genesis 1 |
| 50 | Genesis 50 |
| 51 | Exodus 1 |
| 90 | Exodus 40 |
| 91 | Leviticus 1 |
| 929 | Malachi 4 |
| 930 | Matthew 1 |
| 997 | Luke 24 |
| 998 | John 1 |
| 1018 | John 21 |
| 1167 | Jude 1 |
| 1168 | Revelation 1 |
| 1189 | Revelation 22 |

### Candidate chapter transforms

Transforms operate only on absoluteChapterNumber in 1..1189. Preserve
these exact labels and formulas:

1176-n:

(1189 + 1176 - n) % 1189

1162-n:

(1189 + 1162 - n) % 1189

1190-n:

(1189 + 1190 - n) % 1189

1200-n:

(1189 + 1200 - n) % 1189

447+n:

(1189 + 447 + n) % 1189

JavaScript modulo results are 0..1188. When converting a result back
to Scripture coordinates, 0 means absoluteChapterNumber 1189. This
normalization is unrelated to storage identity. Do not rename labels or
assign structural, theological, directional, mirror, or other
interpretation without explicit approval.

Keep the mechanical pipeline inspectable:

Book + chapter
↓
absoluteChapterNumber
↓
candidate transform
↓
modulo 1189
↓
normalize 0 to 1189
↓
target absoluteChapterNumber
↓
Core absolute chapter locator
↓
target Book + chapter

### Verse propagation and availability

Verse number MUST NOT participate in chapter transform mathematics.
When navigating by a candidate, propagate requestedVerseNumber
unchanged.

Do not transform, clamp, substitute, or infer requested Verse
availability from UI sample data. If a requested Verse is unavailable,
preserve the request, report unavailability explicitly, and select no
substitute.

Missing Scripture is absence; it is not a manufactured empty record.
Present Verse text that is empty is distinct from missing Scripture.
Repository/infrastructure failure is distinct from normal Work,
Chapter, or Verse unavailability.

### Research evidence discipline

Keep these states distinct:

Observed
↓
Evidence
↓
Hypothesis
↓
Tested
↓
Frozen / Rejected

Do not silently promote Observation to Evidence or Hypothesis to
Conclusion.

---

## 3. Frozen System Contracts

### A. Scripture Domain and Repository

BibleWork represents a textual Bible Work and may contain metadata
such as code, name, version, charset, locale, structural counts, and
compatibility. Physical storage identity MUST NOT define Work identity,
canonical coordinates, Work selection, or transform calculations.
V0.x compatibility is 66/1189 or unsupported; multiple compatible
Works may share the same canonical coordinate.

Book contains persistence storageId, workCode, canonical bookNumber,
title, abbreviation, chaptersOffset, chapterCount, sectionCount, and
verseCount. Chapter contains persistence storageId, parent identity,
bookNumber, chapterNumber, and canonical absoluteChapterNumber.
Section is optional; when absent use sectionCount = 0 and sections =
[]. Do not manufacture Sections.

Verse contains storageId, workCode, bookNumber, chapterNumber,
verseNumber, reference, and text. verseNumber is 1-based and MUST NOT
be derived from storageId. Legacy offsets do not belong in canonical
Verse. ScriptureReference contains semantic Scripture coordinates,
not SQL or physical storage information.

BibleRepository is a read-only Core abstraction under
src/core/repository/. It retrieves Works, Books, Chapters, Chapters by
absolute coordinate, Verses, individual Verses, and VerseResolution.
Implementations belong below the Core boundary. Do not add
write/update/delete behavior without explicit approval.

VerseResolution distinguishes:

- available;
- verse-unavailable;
- chapter-unavailable;
- work-unavailable;
- invalid-request.

Do not collapse normal availability results into one generic outcome.
Infrastructure/read exceptions remain distinct. requestedVerseNumber
is never silently clamped.

Repository implementations use the existing Core locator and
canonical mathematics. They MUST NOT create a competing absolute
chapter map. Canonical Scripture domain objects and BibleRepository
MUST NOT depend on concrete SQLite, AloudBiblesRepository, SQL.js,
browser, File System Access API, or Capacitor implementations.

React MUST NOT execute SQL, inspect legacy records, interpret legacy
offsets, instantiate storage/reader/verifier/SQL.js implementations,
calculate SHA-256, or decode legacy content. The UI obtains Scripture
only through BibleRepository.

Do not create a new materialized Scripture database or importer unless
explicitly approved. SQLite metadata/index remains part of the current
legacy source; SQLite-specific code belongs to Platform.

### B. Verified Legacy Scripture Pipeline

The physical source chain is:

Physical SQLite metadata/index
+
raw content file
+
content identity manifest
↓
metadata/manifest/actual byte-length agreement
↓
raw-byte SHA-256 verification
↓
strict declared-charset decode
↓
AloudBiblesReader extraction and cross-check
↓
AloudBiblesRepository
↓
BibleRepository
↓
Application / UI

SQLite is authoritative for legacy Work metadata, hierarchy, counts,
indexes, and offsets, including Work byteLength and characterLength.
Bible text comes from the Work content file using its declared
charset. Do not use exported CSV as production metadata input or
guess/repair mojibake.

Legacy mapping remains below the Repository boundary:

- Work code/work/version/charset/locale/counts map to BibleWork
  metadata; legacy bLength maps to byteLength and length maps to
  characterLength.
- Book `_id` maps to storageId; `book` maps to canonical bookNumber.
  Preserve workCode, title, abbreviation, chaptersOffset, counts, and
  physical byte/character ranges as legacy record data.
- Chapter `_id` maps to storageId; `bookId` is legacy parent identity;
  `chapter` maps to chapterNumber. Canonical absoluteChapterNumber is
  derived only from Book chaptersOffset + chapterNumber. Preserve
  physical ranges only in legacy records.
- Section `_id` and `chapterId` are persistence/parent identities;
  `section` and `title` map to sectionNumber and title. The confirmed
  legacy Section schema has no byte/character range.
- Verse `_id` and `chapterId` are persistence/parent identities;
  `verse` maps to verseNumber. Physical ranges stay in legacy records;
  AloudBiblesReader supplies decoded text.

Never derive Scripture coordinates from a legacy `_id`.

Content identity is the exact whole-file raw bytes, byteLength, and
SHA-256. Hash the exact Uint8Array bytes, never decoded text, normalized
Unicode/line endings, trimmed text, or re-encoded content. Before
opening a Work, require:

SQLite Work byteLength
==
manifest byteLength
==
actual content byteLength

Then verify SHA-256. A byte-length mismatch fails; hashing may be
skipped. A same-length byte mutation must be detected by SHA-256 and
the Work MUST NOT be exposed.

The sidecar manifest format is:

{
  "format": "AloudBiblesContentIdentity",
  "version": 1,
  "works": {
    "<content-file-name>": {
      "fileName": "<content-file-name>",
      "byteLength": 0,
      "hashAlgorithm": "SHA-256",
      "sha256": "<64 lowercase hexadecimal characters>"
    }
  }
}

For each Work, manifest key == entry.fileName == SQLite
LegacyWorkRecord.content. The manifest contains content identity only;
do not place metadata counts, canonical coordinates, offsets, or
research metadata in it.

AloudBiblesReader is the only component that interprets legacy byte
and character ranges. Its required sequence is verified raw bytes,
strict declared-charset decode, byte-range Verse extraction,
independent character-range cross-check, and validated legacy text.
Byte-derived and character-derived Verse text MUST match; mismatch is
an explicit offset-mismatch. Reject negative or out-of-range byte and
character ranges, malformed byte sequences, and unsupported charsets.
Malformed bytes produce an explicit decode-error; range disagreement
produces offset-mismatch. Strict decoding MUST NOT replace malformed
bytes silently. Do not silently fall back to another charset or repair
offsets/content. Legacy structure validation reuses the canonical
66/1189 structure; do not duplicate that structure in the Reader.

AloudBiblesRepository maps verified legacy records into canonical
Scripture domain objects. It MUST NOT interpret byte/character
offsets, decode Scripture, reimplement SHA verification, or duplicate
canonical chapter mathematics. Validate a Work fully before exposing
it; one failed Work MUST NOT partially expose or corrupt/hide another
valid Work. Verify/open once per immutable source state; do not hash
the whole file for every Verse read. Books and Chapters may be mapped
or cached after Work opening; Verse text remains lazy and is read
through AloudBiblesReader. Return Books in bookNumber order and Verses
in verseNumber order.

The physical adapter maps SQLite rows to frozen legacy record types,
uses legacy `_id` only as storage identity, and does not calculate
canonical coordinates, decode text, calculate transforms, or repair
records. Legacy sectionCount accepts integer values including zero;
NULL is rejected, not converted to zero. SQL.js resources are
explicitly disposable by their owning Platform lifecycle.

SQL.js/WASM, physical file access, SHA providers, charset decoders, and
SQLite adapters belong to Platform. Raw content reads MUST NOT
normalize line endings, remove BOM, trim, decode/re-encode, or
otherwise alter bytes before verification. Production browser Platform
source MUST NOT import Node filesystem modules; Node filesystem access
is test-only unless separately approved.

### C. CUVS Legacy Baseline v1

CUVS Legacy Baseline v1 is the first approved dataset, not the
definition of Work-neutral Repository architecture.

Structure:

- 66 Books;
- 1189 Chapters;
- 0 Sections;
- 31100 Verses.

CUVS.txt content identity:

- byteLength: 3159350;
- SHA-256: 55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3.

Original immutable baseline archive SHA-256:

a26e6ed32330af7be15dca3e47381686fa5dd36bd59fc69e80c782bce16e7838

The archive hash is distinct from the CUVS.txt content hash. The
baseline identity is approved project content identity; it is not
authorship proof, external textual certification, DRM, or
digital-signature authenticity.

Mutation invariant:

same byte length
+
changed raw bytes
↓
SHA-256 mismatch
↓
Work not exposed

Never mutate approved baseline files in place; mutation tests MUST use
temporary copies. Do not display stale or demo Scripture, rewrite the
manifest, update the expected digest, rebuild offsets, normalize, or
silently repair changed content. Recovery remains possible by opening
a valid package.

Physical baseline location is Platform/runtime configuration and is
not part of baseline identity. Runtime paths MUST NOT appear in Core,
transform logic, or presentation.

### D. Frozen Dual-Pane Repository UI

V0.4-F is frozen. Preserve the existing dual-pane Scripture comparison
UI and its state machine.

For Slice 4N only, the [range amendment](docs/architecture/BRM-COMPARISON-HISTORY-RANGE-CONTRACT-4NC-V1.md)
supersedes the single-Verse pane navigation, propagation and replay
rules in this document. The single-Verse wording below records the
pre-4N runtime; BibleRepository request and resolution contracts are unchanged.

Each physical pane independently owns:

- workCode;
- canonical position and absoluteChapterNumber;
- requestedVerseNumber, distinct from an available selected Verse;
- Repository-loaded Books, Chapter metadata, and actual Verses;
- loading, availability, validation, and infrastructure-error state.

Each pane has an independent Work selection. Work changes preserve
canonical position and requestedVerseNumber when possible; do not
reset to Genesis or silently substitute another Work. When initializing
with only one compatible Work, both panes may use that Repository
Work.

Book selectors and display metadata come from
BibleRepository.getBooks(workCode), in canonical bookNumber order.
Chapter navigation reuses Core Book/chapter ↔ absoluteChapter
coordinates and then obtains Work-specific data through
BibleRepository. UI MUST NOT use storageId, SQLite row position, or
legacy chapter IDs for navigation.

Production Scripture is actual Verse[] returned by
BibleRepository.getVerses(...). Do not manufacture Verse rows, use
sample Scripture as fallback, assume a fixed Verse count, or infer
availability from fixtures. Synthetic Verse data is test-only.

Handle Repository outcomes explicitly:

- available: render the Chapter and actual Verses; select/highlight only
  the exact requested Verse;
- verse-unavailable: render the actual Chapter and available Verses,
  preserve the request, select no substitute, and state unavailability;
- chapter-unavailable: show explicit Chapter-unavailable state, not an
  empty successful Chapter;
- work-unavailable: show explicit Work-unavailable state and do not
  substitute another Work;
- invalid-request: show validation feedback; do not clamp;
- read/infrastructure failure: show explicit failure, not a normal
  availability result or empty Scripture.

Startup loading, startup failure, no-compatible-Work, Work loading or
unavailability, Chapter loading or unavailability, Verse
unavailability, invalid input, and Scripture read failure remain
distinct UI states. Do not represent infrastructure failure as [] or
absent Verse as infrastructure failure.

Candidate navigation uses physical baseSide and base
absoluteChapterNumber only; it is independent of target Work, Verse
availability, and legacy storage. When a candidate relationship is
active:

target.absoluteChapterNumber
=
T(base.absoluteChapterNumber)

AND:

target.requestedVerseNumber
=
base.requestedVerseNumber

When the base Chapter changes, the active candidate target follows the
same transform. A manual target navigation away from the selected
candidate result clears the active candidate relationship. “Shown in
target” may appear only if the actual target canonical Chapter matches
the selected candidate target.

The candidate panel order is exactly:

- 原位
- 1176-n
- 1162-n
- 1190-n
- 1200-n
- 447+n

原位 is a UI comparison option only, not CandidateTransformLabel, a
Transform Graph edge, or a mathematical transform. Candidate
calculations reuse Core; UI MUST NOT copy formulas or canonical lookup
logic. Candidate controls remain keyboard accessible.

baseSide is a physical side: left remains left and right remains right.
Swap exchanges pane content/state but MUST NOT exchange baseSide. After
Swap, candidate calculations use the new content in the physical base
pane. Pending obsolete async reads MUST be invalidated so they cannot
overwrite the swapped state.

Selecting a Verse within the same loaded Chapter MUST NOT reload
Chapter metadata or the Verse array and MUST preserve that physical
pane’s scroll position. This does not relax requestedVerseNumber
preservation or no-clamp behavior.

Stale asynchronous Repository results MUST NOT overwrite newer
navigation, Work selection, candidate navigation, or relevant swapped
state. Use a small deterministic per-pane request/version mechanism;
only the latest request may update that pane.

Presentation follows existing state. CSS MUST NOT create or infer base
or target state, candidate relationship, Verse availability, or
Scripture coordinates, and MUST NOT alter Repository reads, pane
semantics, Verse selection, or scroll behavior.

App receives BibleRepository by dependency injection. Concrete
Platform composition belongs outside presentation. Use a Work-neutral
browser composition name such as createBrowserBibleRepositoryRuntime;
do not define Repository architecture around CUVS.

### E. Browser Startup and Revalidation

Browser/PWA access to a local Scripture package is user-approved
Platform behavior; the browser MUST NOT assume arbitrary access to an
absolute Windows filesystem path. Directory selection begins from a
user action. Selected files are read as raw bytes. Unsupported access
must produce an explicit startup error, never a demo Scripture
fallback.

Platform/browser may remember the last successfully opened
FileSystemDirectoryHandle using browser persistence such as IndexedDB.
A remembered handle identifies where a package can be accessed; it is
not permanent content trust. Do not persist an absolute path as the
browser access mechanism.

Every automatic or user-initiated reopen repeats:

restore or select directory handle
↓
check current permission
↓
read SQLite, content file, and manifest
↓
verify three-way byte-length agreement
↓
verify raw-byte SHA-256
↓
strict Reader and Work structure validation
↓
AloudBiblesRepository
↓
BibleRepository
↓
UI

Request permission requiring user activation only after the user
chooses the explicit reopen action. Permission denial, missing
directory, or inaccessible files produce explicit recovery. A newly
selected package replaces the remembered handle only after successful
Repository opening; an invalid package MUST NOT silently replace a
previously remembered valid source.

Remembering a handle MUST NOT bypass file reads, length or SHA
verification, Reader validation, or Repository Work validation. Never
cache “verified forever.” React and Core MUST NOT implement IndexedDB
or direct browser file-handle persistence. Capacitor file access is a
separate Platform concern.

### F. Transform Graph Core

Transform Graph represents repeated mechanical application of the
frozen candidate transforms.

- Node identity is absoluteChapterNumber.
- Edge identity includes source node, exact transform label, and target
  node.
- Graph reuses the frozen Core transform implementation and MUST NOT
  copy formulas.
- Analysis is bounded by limits such as maxDepth and maxPaths.
- A bounded result is not a claim of global mathematical completeness.
- Analysis may identify paths, cycles, convergences, repeated nodes,
  and frontier nodes.
- Graph MUST NOT contain theological interpretation.

Nested Transform Hypothesis remains CANDIDATE. Do not label cycles or
convergences as “wheel,” “wheel within wheel,” direction, or judgment
unless explicitly approved after independent evidence.

### G. Comparison History Core

V0.5-A Comparison History Core is frozen except for the bounded
requested-Verse migration approved by the
[Slice 4N-C amendment](docs/architecture/BRM-COMPARISON-HISTORY-RANGE-CONTRACT-4NC-V1.md).
Core History remains automatic, mechanical, and replayable. It is not
Observation, Evidence, Hypothesis, or Conclusion.

The module is under src/core/comparison-history/. Its public API is
exported from index.ts:

- HistoryPaneSide;
- HistoryPaneSnapshot;
- HistoryCandidateSnapshot;
- HistoryCause;
- HistoryEntry;
- HistoryEntryDraft;
- HistoryTimelineState;
- HistoryEntryValidationResult;
- CandidateConsistencyResult;
- HistoryTimelinePushResult;
- HistoryTimeline;
- createHistoryTimeline;
- validateHistoryEntry;
- validateCandidateConsistency.

HistoryPaneSide is "left" | "right". The v1 baseline snapshot contains only:

- workCode;
- absoluteChapterNumber;
- requestedVerseNumber | null.

In the amended contract for Slice 4N, `requestedVerseRange | null`
replaces `requestedVerseNumber | null`; there is no second requested
coordinate. The single-Verse validation and equality descriptions in
this section describe the baseline, not the amended schema.

Do not add a second bookNumber/chapterNumber coordinate truth.
History MUST NOT store Scripture text or title, storageId, legacy _id,
byte/character offsets, hashes, filesystem path/handle, scroll,
loading, or UI error state.

HistoryCandidateSnapshot is exactly:

- { status: "none" };
- { status: "in-place" };
- { status: "transform"; transform: CandidateTransformLabel }.

The transform label is one of the exact frozen Core labels. 原位 is
not a CandidateTransformLabel.

HistoryEntry contains id, sequence, left, right, physical baseSide,
candidate, cause, and createdAt. HistoryCause variants are:

- initial;
- navigation(side, source: book | chapter | absolute-chapter);
- work-change(side);
- verse-selection(side);
- candidate-navigation(candidate: in-place | exact transform);
- manual-target-override(side);
- base-side-change;
- swap.

Cause is provenance only; it MUST NOT affect restore mathematics or
candidate validation. createdAt is audit metadata only and MUST NOT
determine timeline order.

Intrinsic validation rejects malformed entries, unsupported extra
fields, empty identifiers/workCode/timestamps, sequence values that
are not positive safe integers, requested Verse values that are not
positive safe integers or null, and absolute chapter coordinates
outside 1..1189. Invalid coordinates are rejected, never clamped or
normalized. Validation does not parse createdAt or check current
Scripture availability.

Candidate consistency is validated against physical baseSide:

- none: left and right are independent states;
- in-place: target Chapter equals base Chapter AND requested Verse
  equals base requested Verse;
- transform: target Chapter equals existing Core T(base Chapter) AND
  requested Verse equals base requested Verse.

Both active candidate forms require equality including null/null.
Mismatch returns candidate-mismatch and MUST NOT repair the entry.

HistoryTimeline is immutable and contains entries, cursor, and
nextSequence. Empty state is entries = [], cursor = -1,
nextSequence = 1. Its operations are current, canGoBack,
canGoForward, push, back, and forward. current is null when empty.
Back/Forward at a boundary leave the timeline unchanged.

Back and Forward move only the cursor; they MUST NOT create entries.
push accepts HistoryEntryDraft (HistoryEntry without sequence),
validates it, assigns nextSequence, appends it, advances the cursor,
and increments nextSequence. Invalid input returns explicit
invalid-entry or candidate-mismatch; it is not silently discarded.

Pushing after Back removes entries after the cursor from the active
in-memory timeline:

S0 → S1 → S2 → S3
Back to S2, then push S4:
S0 → S1 → S2 → S4

nextSequence is never rewound and removed sequence values are never
reused. History does not reference BibleRepository or persist Scripture
content.

Future History entries represent completed stable semantic changes:
initial Repository-backed state; Work/Book/Chapter/absolute Chapter
navigation; Verse selection; candidate navigation; manual target
override; physical baseSide change; and Swap. Do not record scroll,
hover, loading intermediates, Repository errors, textarea typing, or
presentation-only changes. Do not coalesce Verse selections in
V0.5-A.

History MUST remain distinct from Observation and Evidence. Candidate
selection MUST NOT automatically create Observation; “Shown in target”
MUST NOT create Evidence. Do not add researchRunId to HistoryEntry.
V0.5-C persistent History is unbounded by policy. V0.5-D ResearchAnchor
does not reference HistoryEntry or the History timeline; do not change
History retention or semantics to support Research.

### H. Research and Analysis Boundary

Research records are separate from immutable Scripture source data and
BibleRepository. Do not write research conclusions into Scripture
records.

#### Future Research Requirement: Keyword Concordance

Status: FUTURE DESIGN CANDIDATE. Keyword concordance is a recognized
research requirement, but it is not part of V0.5-B.

The intended mechanical pipeline is:

SearchTerm
↓
exact textual occurrences
↓
structured Scripture coordinates
↓
absoluteChapterNumber
↓
future positional/pattern analysis

An occurrence is source-derived mechanical data. It MUST NOT
automatically become an Observation, Evidence, Hypothesis, Conclusion,
or ontology Concept.

SearchTerm and Concept are distinct. Do not silently treat synonyms,
morphological variants, related words, or normalized forms as the same
research concept.

Future design must explicitly decide:

- exact substring versus token semantics;
- Unicode matching semantics;
- overlapping matches;
- Verse-boundary behavior;
- Work scope;
- result ordering;
- canonical coordinate projection;
- occurrence representation;
- indexing/performance strategy;
- relationship to future ontology Concepts.

Do not choose or freeze FTS/index/tokenizer technology before search
semantics are approved. Positional patterns discovered from
occurrences may be independently examined by a researcher.
Occurrences MUST NOT automatically create Observations or other
Research records, and the search layer MUST NOT interpret them as
Evidence or Conclusions.

### V0.5-D ResearchRun + Observation

Status:

ACCEPTED / FROZEN

The sole normative V0.5-D implementation specification is
`docs/architecture/V0.5-D-RESEARCHRUN-OBSERVATION-0.1.0.md`
(version 0.1.0, FROZEN SPECIFICATION). Its implementation acceptance
contract is 36 acceptance criteria, 53 negative acceptance tests, and
22 adversarial audit targets. The specification defines semantics;
implementation is independently accepted and frozen.

V0.5-D is limited to durable ResearchRun contexts, explicitly
researcher-created durable Observations, and the specified
ResearchAnchor / canonical Scripture-location behavior. Each
Observation has exactly one ResearchRun owner. The ResearchRun
semantic record has a stable identity; a ResearchRun `kind` property
is NOT required. Legacy SQLite `run_kind` is not Research semantic
authority and MUST NOT be promoted into a required Core property.

The only V0.5-D ResearchAnchor variant is `scripture-location`, using
canonical Scripture coordinates validated by Scripture Core
authority. ResearchRun and Observation persistence semantics,
ownership, startup hydration, and History decoupling are defined by
the governing specification. Physical storage technology is not
selected. Research remains separate from Scripture storage and does
not copy Scripture text. The final independent implementation
acceptance re-audit accepted the implementation for freeze; all 36
acceptance criteria, 53 negative acceptance tests, and 22 audit targets
passed.

ResearchRun is not a History timeline or Compiler run. Observation is
not a mechanical fact, Evidence, or ResearchClaim. ResearchAnchor is
not HistoryEntry, provenance, or lineage. Mechanical facts do not
automatically create Observations. V0.5-D does not implement Evidence,
ResearchClaim, Evidence promotion, Blind isolation, V0.6-A, or
Scripture Evidence Compiler functionality.

The `research_runs`, `observations`, and related declarations in
`src/platform/sqlite/schema.sql` are UNWIRED and NON-AUTHORITATIVE.
They are potentially reusable only after adaptation to the frozen
V0.5-D specification. Their existing columns MUST NOT define
ResearchRun or Observation identity, ownership, ResearchAnchor,
ResearchRun kind, cascade semantics, or Research lifecycle. If legacy
SQLite declarations are selected for an adapter, they must be reviewed
and adapted for full specification conformance; this rule does not
select SQLite or authorize schema changes.

The former App Observation prototype's in-memory storage, trimming,
pair strings, and deletion behavior did not define V0.5-D semantics.
It has been replaced by the V0.5-D ResearchWorkbench and a separate
Research persistence path. This implementation is ACCEPTED and FROZEN.

---

## 4. Frozen and Planned Phase Contracts

### V0.5-B Comparison History UI + Replay

Status:

FROZEN

The V0.5-B capture, replay, candidate and scroll descriptions in this
document are preserved as the single-Verse baseline. For Slice 4N,
the [range amendment](docs/architecture/BRM-COMPARISON-HISTORY-RANGE-CONTRACT-4NC-V1.md)
governs those rules where they depend on the requested Verse representation.

V0.5-B integrates the frozen V0.5-A Comparison History Core with the
existing Repository-backed dual-pane UI.

Its responsibility is:

stable comparison state
↓
HistoryEntry capture
↓
frozen HistoryTimeline
↓
Back / Forward / History selection
↓
application replay preparation
↓
BibleRepository
↓
atomic dual-pane restore

History remains in-memory in V0.5-B.

Refresh may discard the History timeline.

Persistent History belongs to V0.5-C.

### V0.5-C History Persistence

Status:

FROZEN

The sole format exception is the
[Slice 4N-C amendment](docs/architecture/BRM-COMPARISON-HISTORY-RANGE-CONTRACT-4NC-V1.md):
strict v1 reads migrate in memory, strict v2 reads preserve the complete
range, and Slice 4N writes only v2. Complete-snapshot durability remains
frozen. Slice 4N-C itself does not change the runtime or enable Formula Slice 4.

V0.5-C implements durable persistence for the existing frozen
Comparison History timeline. It does not create another History model,
change replay semantics, or persist Scripture or Research data.

The browser composition root supplies the application
`HistoryPersistencePort` implementation. The browser Platform adapter
uses IndexedDB; Core remains independent of IndexedDB and application
coordination remains independent of React.

The adapter persists a versioned complete timeline snapshot, including
the existing entries, order, cursor, and `nextSequence`. It validates
the complete timeline and rejects duplicate entry IDs without repairing
or salvaging it. Startup hydration gates History interaction and saving;
load failures remain explicit and do not become writable empty History.

History is unbounded by policy. The adapter does not prune, expire,
evict, compact, or substitute entries. A failed complete-snapshot write
leaves the acknowledged durable snapshot intact while the current valid
in-memory timeline is reported unsaved. Retrying may durably save the
current complete snapshot. Writes are serialized, and IndexedDB
transactions preserve whole-snapshot consistency.

Acceptance result:

V0.5-C ACCEPTANCE RE-AUDIT:
IMPLEMENTATION READY FOR FREEZE

### V0.5-D ResearchRun + Observation

V0.5-D is a frozen implementation phase; V0.5-E Evidence Promotion +
Audit is the latest frozen implementation phase, and there is no current
implementation phase. Implementation was AUTHORIZED only under
`docs/architecture/V0.5-D-RESEARCHRUN-OBSERVATION-0.1.0.md`.
Implementation is ACCEPTED and FROZEN.

The frozen specification is the sole normative V0.5-D implementation
contract. Conformance requires all 36 acceptance criteria, 53 negative
acceptance tests, and 22 adversarial audit targets. The final
independent implementation acceptance re-audit passed all of them.
Audit targets V05D-IMPL-AUD-001, V05D-IMPL-AUD-002,
V05D-IMPL-REAUD-001, and V05D-IMPL-REAUD-002 are CLOSED.

The implementation-entry audit reported A-Z PASS and 0
implementation blockers. Pre-authorization reconciliation was
completed by the authorization checkpoint. The final implementation
acceptance and freeze status are recorded above.

### V0.5-D implementation facts

- Research Core defines ResearchRun, Observation, and the sole
  `scripture-location` ResearchAnchor variant. It validates complete
  datasets, exact authored content, ownership, anchor tuples, and
  canonical Book/Chapter coordinates through Scripture Core.
- `src/application/research/ResearchService.ts` coordinates complete
  dataset hydration, explicit creation, durable acknowledgment,
  known-failure retry, and reload after uncertain writes.
- `src/platform/browser/IndexedDbResearchPersistence.ts` stores a
  versioned complete Research dataset in a separate IndexedDB database.
  It does not use or alter the V0.5-C History adapter or legacy SQLite
  Research declarations.
- `src/components/ResearchWorkbench.tsx` provides explicit
  ResearchRun and Observation creation, selection, and coordinate-only
  anchor capture. Research hydration is independent of Scripture
  Repository startup; History, Scripture display, and presentation
  state do not create Research records.
- Core, application, persistence, UI, architecture-boundary, and
  History/App regression tests are present. The complete test suite
  passes: 27 files, 404 tests. The focused V0.5-D and regression suite
  passes: 6 files, 134 tests. `npm run build` passes.
- The final independent acceptance also passed 36/36 acceptance
  criteria, 53/53 negative acceptance tests, and 22/22 adversarial
  audit targets, including AuditTarget-13. V0.5-D is ACCEPTED and
  FROZEN.

Implementation is bounded to the frozen V0.5-D specification. It MUST
preserve the frozen V0.5-C History implementation, Scripture Core and
BibleRepository authority, Mechanical Fact / Research isolation,
Evidence and Compiler boundaries, and V0.6-A's NOT AUTHORIZED status.
Physical Research storage remains an implementation choice. If legacy
SQLite declarations are selected, they MUST be reviewed and adapted
for conformance; their existing schema is not semantic authority.

### Architecture Boundary

V0.5-B may introduce a narrow application layer for Comparison History
coordination.

Approved location:

src/application/comparison-history/

This layer may depend on:

- frozen Comparison History Core;
- frozen Scripture Core;
- BibleRepository interface.

It MUST NOT depend on concrete Platform Repository implementations.

Comparison History Core remains frozen and MUST NOT gain:

- BibleRepository;
- React/UI;
- Platform;
- persistence;
- Observation;
- Evidence;
- ResearchRun dependencies.

BibleRepository remains frozen and MUST NOT gain History-specific
methods.

Do not create a general Application framework merely for this phase.

### Stable Comparison State

History records completed stable semantic comparison states.

A stable state requires:

- Repository startup complete;
- both pane requests settled;
- no pending partial comparison transition;
- no infrastructure/read failure;
- valid canonical pane requests;
- internally consistent candidate state.

Normal explicit availability such as:

- work-unavailable;
- chapter-unavailable;
- verse-unavailable

may still represent a stable requested state.

Do not create History entries for:

- Repository startup;
- partial loading;
- Repository exceptions;
- invalid intermediate state;
- scroll;
- hover;
- textarea typing;
- presentation-only changes.

### Initial History State

Create the initial S0 entry exactly once and only after both
Repository-backed panes and the whole comparison state are stable.

Do not create S0 from:

- browser startup;
- Work enumeration alone;
- one completed pane while the other is pending;
- partial Repository loading;
- Repository failure.

### History Capture

Capture projects the existing stable comparison state into the frozen
HistoryEntry contract.

Capture only:

left:
- workCode;
- absoluteChapterNumber;
- requestedVerseNumber.

right:
- workCode;
- absoluteChapterNumber;
- requestedVerseNumber.

plus:

- physical baseSide;
- candidate state;
- HistoryCause.

Do not capture:

- Scripture text;
- Book objects;
- Chapter objects;
- Verse objects;
- Verse arrays;
- scroll position;
- loading/error state;
- storageId;
- legacy physical data;
- Repository implementations.

History MUST NOT become a second authoritative copy of pane state.

### Entry Creation

Completed user semantic transitions may create one History entry:

- Work change;
- Book navigation;
- Chapter navigation;
- absolute-Chapter navigation;
- Verse selection;
- candidate navigation;
- manual target override;
- physical baseSide change;
- Swap.

One user semantic action MUST produce at most one final stable History
state.

Coupled transitions such as:

base navigation
↓
active candidate follows
↓
target settles

produce one History entry only after the whole resulting comparison is
stable.

Semantic no-ops MUST NOT create History entries.

Examples:

current Verse 14
→ select Verse 14 again
→ no History

current absolute Chapter 998
→ navigate to 998 again
→ no History

V0.5-B does not coalesce rapid Verse selections.

### Transition Origin

V0.5-B MUST explicitly distinguish:

user transition

from:

history replay

User transitions may create History entries after stable completion.

History replay MUST NOT create a HistoryEntry.

Do not infer replay origin by comparing resulting state after the fact.

### Physical Base-Side Change

Changing physical baseSide preserves both pane locations and requested
Verse states.

If an explicit active candidate existed before the change, validate
that same candidate against the new physical base using frozen V0.5-A
candidate consistency rules. Preserve it only when both the Chapter
relation and requested Verse equality remain valid:

target.absoluteChapterNumber
=
candidate(newBase.absoluteChapterNumber)

AND:

target.requestedVerseNumber
=
newBase.requestedVerseNumber

For in-place, require:

target.absoluteChapterNumber
=
newBase.absoluteChapterNumber

AND:

target.requestedVerseNumber
=
newBase.requestedVerseNumber

If either condition fails, set candidate = none. Preserve both pane
states and do not navigate or retarget either pane because baseSide
changed. Do not infer a candidate from coincidentally matching pane
coordinates, introduce inverse-transform logic, or assume transforms
are reversible. "Shown in target" remains derived from the resulting
mechanically valid candidate relation.

The resulting stable state may be recorded with:

HistoryCause.base-side-change

### Candidate Capture

An explicitly selected candidate label alone does not prove that an
active candidate relationship is valid.

An active transform candidate must satisfy:

target.absoluteChapterNumber
=
T(base.absoluteChapterNumber)

AND:

target.requestedVerseNumber
=
base.requestedVerseNumber

An active in-place candidate must satisfy:

target.absoluteChapterNumber
=
base.absoluteChapterNumber

AND:

target.requestedVerseNumber
=
base.requestedVerseNumber

Candidate capture MUST reuse frozen Core validation.

Capture MUST NOT silently repair an inconsistent candidate state.

Manual target override that breaks the relationship clears candidate
before History capture.

### Swap

History records the stable post-Swap comparison snapshot.

Replay restores that recorded post-Swap snapshot.

Replay MUST NOT execute swap() merely because:

HistoryCause = swap

HistoryCause is provenance only.

baseSide remains the physical side according to the frozen V0.4-F
contract.

### Replay Preparation

Replay uses frozen V0.5-A validation before Repository preparation:

HistoryEntry
↓
validateHistoryEntry
↓
validateCandidateConsistency
↓
prepare Left
↓
prepare Right
↓
ready comparison result

Replay preparation MUST NOT mutate visible pane state.

Current Scripture content and availability are resolved through
BibleRepository.

History MUST NOT supply cached Scripture content.

### Replay Availability

A syntactically and canonically valid HistoryEntry may refer to
Scripture that is currently unavailable.

Normal availability MUST remain distinct from malformed History.

Replay preparation distinguishes per-pane states such as:

- available;
- work-unavailable;
- chapter-unavailable;
- verse-unavailable.

For verse-unavailable:

- preserve requestedVerseNumber;
- select no substitute Verse;
- do not clamp.

Do not silently repair historical coordinates or Verse requests.

Repository/read exceptions remain infrastructure errors.

### Atomic Replay

Replay is a pair-level transaction.

Required sequence:

prepare Left
+
prepare Right
↓
both preparations complete
↓
commit one comparison state

Never expose a partial pair such as:

Left restored
+
Right failed or still pending

If Replay fails because of:

- invalid History;
- candidate mismatch;
- Repository/infrastructure failure

then:

- visible Left state remains unchanged;
- visible Right state remains unchanged;
- baseSide remains unchanged;
- candidate remains unchanged;
- History cursor remains unchanged.

### Back

Back uses frozen HistoryTimeline semantics:

current timeline
↓
tentative back timeline
↓
destination HistoryEntry
↓
prepare replay
↓
successful atomic UI commit
↓
commit tentative timeline

Back MUST NOT create HistoryEntry.

A failed Replay MUST NOT commit tentative cursor movement.

### Forward

Forward uses the same prepare-before-commit rule.

Forward MUST NOT create HistoryEntry.

A failed Replay MUST NOT commit tentative cursor movement.

### Direct History Selection

Selecting an existing History entry replays that existing state.

The timeline position moves only after successful Replay.

Direct History selection MUST NOT create a new HistoryEntry.

V0.5-B may use the existing immutable HistoryTimeline operations to
construct a tentative destination.

Do not reopen frozen V0.5-A merely to add a convenience goTo API.

### Branching

After Back, a new user semantic transition uses the frozen
HistoryTimeline.push behavior.

Example:

S0 → S1 → S2 → S3

Back to S2, then new user state S4:

S0 → S1 → S2 → S4

V0.5-B MUST NOT duplicate:

- forward-branch truncation;
- monotonic sequence allocation.

Those remain frozen HistoryTimeline responsibilities.

### Replay Concurrency

Preserve existing per-pane stale-request protection.

V0.5-B additionally requires a comparison-level Replay generation or
equivalent deterministic mechanism.

A Replay may commit only if it remains the latest valid
whole-comparison Replay.

Any newer semantic user transition MUST invalidate an older pending
Replay.

A newer Replay MUST invalidate an older Replay.

Swap MUST invalidate obsolete pending Replay work.

A stale Replay result MUST NOT overwrite newer user state.

### Verse Resolution Staleness

Any new semantic Verse request MUST invalidate older pending Verse
resolution for that physical pane.

Pane navigation MUST invalidate obsolete:

- pane loading;
- Verse resolution.

Rejected absolute-chapter drafts do not invalidate Scripture state or
in-flight requests.

Before accepting a Verse-resolution result, verify that it still
belongs to the current:

- Work;
- Chapter;
- requested Verse.

This safety correction MUST NOT change frozen Verse availability,
propagation, or no-clamp semantics.

### Active Candidate Authority

A stored candidate label alone does not prove an active candidate
relationship.

The active relationship requires:

explicit candidate state
+
valid Chapter relationship
+
valid requested-Verse relationship

using frozen Core Comparison History validation.

The UI itself should remain internally consistent.

History capture MUST NOT hide or repair inconsistent UI candidate
state.

### Shown in Target

"Shown in target" remains derived presentation state.

It MUST NOT be stored in HistoryEntry.

It means:

active candidate relationship is valid
+
actual Repository-backed target Chapter reached the candidate target
+
no relevant infrastructure/read failure

Verse availability is distinct from candidate target state.

Therefore:

target Chapter correct
+
requested Verse relationship correct
+
target requested Verse unavailable

may still be:

Shown in target

"Shown in target" MUST NOT imply that the requested Verse exists.

### Replay Scroll Policy

History stores semantic comparison state.

History MUST NOT store historical scrollTop.

Normal same-Chapter Verse selection keeps the frozen V0.4-F behavior:

- no Chapter/Verse reload;
- no scroll reset.

Same-Chapter History Replay:

- do not reload the Chapter merely to change requested Verse;
- if the restored requested Verse is available, ensure the Verse is
  visible if necessary.

Different-Chapter History Replay:

- load the requested Chapter;
- if the requested Verse is available, ensure it is visible;
- if requestedVerseNumber is null, position at the Chapter top;
- if the requested Verse is unavailable, select no substitute and
  position at the Chapter top.

Replay restores semantic Scripture position, not a historical viewport
snapshot.

### History UI

V0.5-B adds a compact in-memory History control surface.

Do not introduce a permanent fourth column.

Initial control model:

Back
Forward
History

Back is disabled when canGoBack is false.

Forward is disabled when canGoForward is false.

These are application Comparison History controls. Browser-native
Back/Forward navigation is not integrated.

History opens a lightweight list/popover of the active in-memory
timeline.

History items MUST be keyboard operable.

The current item must be exposed accessibly.

Opening or closing the History control MUST NOT:

- create History;
- alter comparison state.

Human-readable History labels may be derived from current Repository
Book metadata.

Do not add:

- Book title;
- abbreviation;
- Scripture text

to HistoryEntry merely for display.

If current display metadata is unavailable, fall back to mechanical
Work and absolute-Chapter coordinates.

### Absolute-Chapter Input

Each physical pane keeps its absolute-chapter draft in presentation state.
Typing does not navigate. Enter and blur share a commit boundary: only a
valid changed canonical destination navigates, and invalid input restores
the committed value with an accessible inline error. External pane
navigation synchronizes the draft with the committed coordinate.

A valid canonical change may create History only after the resulting
comparison becomes stable.

Entering the already-current semantic coordinate is a no-op and MUST
NOT create History.

V0.5-B does not add input debounce or History coalescing.

### Integration File Boundary

V0.5-B may add:

src/application/comparison-history/

for narrow Application orchestration.

Expected responsibilities include:

- History replay preparation;
- stable state capture helpers where appropriate;
- BibleRepository-based current availability preparation.

Do not create a general application framework.

UI integration may add a focused History controls component.

Expected implementation scope may include:

- src/application/comparison-history/
- src/components/ComparisonHistoryControls.tsx
- src/App.tsx
- src/styles.css
- focused application tests
- focused component tests

Frozen V0.5-A Comparison History Core and BibleRepository SHOULD remain
unchanged.

If implementation discovers a genuine blocker requiring a frozen-Core
change, stop and report it before modifying that contract.

### V0.5-B Non-Goals

V0.5-B does NOT implement:

- History persistence;
- restart/refresh History restoration;
- History search;
- History filtering;
- retained detached branches;
- branch-tree UI;
- ResearchRun;
- Observation;
- Evidence;
- Blind isolation;
- Keyword Concordance;
- FTS/index/tokenizer work;
- History scrollTop snapshot;
- new Scripture persistence;
- new candidate transform;
- History-specific BibleRepository methods.

Keyword Concordance remains:

FUTURE DESIGN CANDIDATE

### V0.5-B Acceptance Record

The focused implementation coverage includes:

- one stable initial S0;
- no S0 during partial loading or failure;
- Work/change and canonical-navigation capture;
- Verse-selection capture;
- candidate-navigation capture;
- manual-target-override capture;
- baseSide-change capture, preserving only a still-valid explicit
  candidate and otherwise recording candidate none;
- Swap final-state capture;
- semantic no-op suppression;
- one entry per coupled semantic action;
- Back;
- Forward;
- direct History selection;
- Replay creates no History;
- branch-after-Back;
- invalid History rejection;
- candidate mismatch rejection;
- Work unavailable;
- Chapter unavailable;
- Verse unavailable with unchanged request and no clamp;
- null requested Verse;
- Repository exceptions;
- atomic two-pane preparation and commit;
- no partial Replay;
- newer user transition invalidates stale Replay;
- newer Replay invalidates older Replay;
- Swap invalidates stale Replay;
- newer Verse request invalidates stale Verse resolution;
- invalid absolute-chapter input leaves committed navigation state intact;
- transform candidate restoration;
- in-place candidate restoration;
- candidate none restoration without inference;
- physical baseSide restoration;
- Shown-in-target derivation;
- verse-unavailable target may still be Shown in target;
- existing same-Chapter normal Verse scroll behavior;
- Replay scroll policy;
- Back/Forward disabled state;
- accessible current History item;
- keyboard-operable History selection;
- full frozen regression suite;
- dependency-direction audit.

Final automated acceptance:

- production build: PASS;
- focused V0.5-B tests: 47 passed across 3 files (10 Application
  replay, 36 dual-pane App, and 1 History controls test);
- complete regression suite: 294 passed across 21 files;
- dependency-direction audit: PASS (5 checks);
- `git diff --check`: PASS.

The previously reported focused total of 44 covered 10 Application
replay tests and 34 dual-pane App tests. The final focused run also
includes the dedicated History controls test and two
Shown-in-target regressions, bringing the total to 47.

Real-browser acceptance:

| Behavior | Result |
|---|---|
| History capture | PASS |
| Back | PASS |
| Forward | PASS |
| Direct History selection | PASS |
| Replay creates no History entry | PASS |
| Branch after Back | PASS |
| Forward-branch truncation | PASS |
| Monotonic sequence | PASS |
| Removed sequence reuse | NONE |
| Candidate replay | PASS |
| Candidate-none replay | PASS |
| Requested-Verse replay | PASS |
| Swap replay | PASS |
| Physical baseSide replay | PASS |
| Conditional candidate preservation on base-side change | PASS |
| General stale Replay behavior | PASS |
| In-memory History UI | PASS |

No blocking real-browser issue remains identified.

The final audit additionally corrected “Shown in target” so it requires
the selected candidate relationship, matching requested Verse, a
settled target without a read error, and the actual Repository Chapter
at the candidate target. Unselected coordinate coincidences and target
read failures do not display the marker; a valid
verse-unavailable target may still do so.

### V0.5-B Implemented Behavior

The narrow Application API is implemented in
`src/application/comparison-history/historyReplay.ts`:

- `historyCandidateFromLabel` and `historyCandidateToLabel` map the UI
  label `原位` to `in-place`, never to a transform label;
- `candidateAfterBaseSideChange` revalidates the same explicit candidate
  against the new physical base using frozen V0.5-A consistency rules,
  returning `none` on mismatch and never inferring another candidate;
- `captureHistoryEntryDraft` projects settled physical panes into the
  frozen HistoryEntry shape and rejects invalid or candidate-inconsistent
  states;
- `hasSameHistoryState` suppresses semantic no-ops without treating
  `cause`, `id`, or `createdAt` as ordering/state;
- `prepareHistoryReplay` validates historical state before Repository
  reads, prepares both panes from current BibleRepository data, and
  returns ready, invalid-entry, candidate-mismatch, or
  repository-error distinctly.

Same-Work, same-Chapter replay reuses already-loaded Chapter and Verse
data and calls `resolveVerse` only when a Verse request exists. Other
replay requests load the current Work, Books, Chapter, and Verses through
BibleRepository, then call `resolveVerse` only for a non-null requested
Verse. Availability remains per-pane state; infrastructure failures
remain errors.

`App.tsx` owns one comparison state containing both panes, physical
`baseSide`, selected candidate, immutable HistoryTimeline, replay
status, and History error. Stable user transitions are captured after
both panes settle; pending Verse resolutions also delay capture.
History replay uses a comparison-level generation, prepares both panes
before committing one comparison state, and commits the tentative
timeline cursor only on success. A newer user transition, Replay, or
Swap invalidates older pending Replay work. Replay does not create
History entries.

`ComparisonHistoryControls.tsx` provides native-button Back, Forward,
and active-timeline selection controls. It exposes the current item
with `aria-current` and uses Work name plus absolute Chapter coordinates
for labels, falling back to Work code when current metadata is missing.
History navigation controls are disabled during pane loading or pending
Verse resolution; a running Replay remains supersedable by a newer
semantic user transition or another Replay.

Same-Chapter replay preserves scroll and ensures an available requested
Verse is visible if needed. Different-Chapter replay loads the Chapter,
ensures an available requested Verse is visible, or moves to the
Chapter top when no Verse is selected or the request is unavailable.
Neither replay nor History stores `scrollTop`.

Target Verse selection that breaks the active candidate's requested
Verse relation clears that candidate. On physical base-side change, the
same explicit candidate is retained only if frozen V0.5-A validation
confirms both the candidate Chapter relation and requested Verse
equality against the new physical base; otherwise candidate becomes
none. This does not infer a different candidate, apply inverse
transforms, or retarget either pane. Swap continues to use the frozen
physical-side semantics and records the settled post-Swap panes.

Focused coverage verifies valid preservation and Back/Forward replay
for `1190-n`, rejection of the invalid reversed `447+n` relationship,
requested-Verse mismatch rejection, unchanged panes, and no inferred
candidate after base-side change.

Focused Application, History component, and dual-pane integration tests
are located under `tests/application/comparison-history/` and
`tests/components/`. V0.5-B is frozen with the implementation and
acceptance results recorded above.

### Non-Blocking History Label Presentation Backlog

History labels may make mechanically different states appear visually
similar. A future presentation-only refinement may derive and display
Book abbreviation, requested Verse, physical baseSide, and candidate
label, for example:

约3:3 ↔ 书3:3
Base: Left · 1190-n

Do not add display-only metadata to HistoryEntry. This backlog does not
block the V0.5-B freeze and is not implemented.

### Current and Later Planned Phases

V0.5-C History Persistence:
FROZEN

V0.5-D ResearchRun + Observation:
ACCEPTED / FROZEN

Latest frozen implementation phase:
V0.5-E Evidence Promotion + Audit

V0.5-E implementation:
COMPLETE / ACCEPTED / FROZEN

Current implementation phase:
NONE

V0.5-E:
Evidence Promotion + Audit

V0.5-E implementation-entry audit:
PASS

V0.5-E implementation authorization:

AUTHORIZED (historical; implementation complete)

V0.5-E final freeze and status reconciliation:

COMPLETE
(`docs/governance/completed/v0.5-e/final-freeze/V05E-FINAL-FREEZE-STATUS-RECONCILIATION-001.md`;
Units #1–#5 INDEPENDENTLY ACCEPTED; remaining implementation units: 0;
phase-completion independent implementation acceptance audit PASS —
`docs/governance/completed/v0.5-e/phase-completion/V05E-PHASE-COMPLETION-INDEPENDENT-IMPLEMENTATION-ACCEPTANCE-AUDIT-001.md`,
133 / 133 frozen requirement items VERIFIED; roadmap review —
`docs/governance/completed/v0.5-e/phase-completion/V05E-REMAINING-UNITS-ROADMAP-REVIEW-001.md`)

Post-V0.5-E non-blocking backlog (preserved; not closed by the freeze):
V05E-UNIT5-REAUD2-001 MINOR / NON-BLOCKING / OPEN;
V05E-UNIT5-AUD-004 OBSERVATION;
V05E-IMPL1-AUD-001 TEST-GAP / NON-BLOCKING.

Post-V0.5-E phase:
Post-Evidence Evaluation + Assessment Foundation
COMPLETE / INDEPENDENTLY ACCEPTED / CLOSED
PHASE DEFINITION ADOPTED WITH PC-1 / PC-2

Unit 1 is INDEPENDENTLY ACCEPTED with audit disposition PASS WITH
NON-BLOCKING FINDINGS; POST-V05E-UNIT1-AUD-001 remains
NON-BLOCKING / RETAINED. The earlier implementation-entry governance
checkpoint authorized only the separate Unit 2 implementation entry
and did not implement Unit 2. Unit 2 is now IMPLEMENTED /
INDEPENDENTLY ACCEPTED, bounded to Validation and ownership invariants
as defined in Section 1 above. Unit 3 — Retained Evaluation history
model — is IMPLEMENTED / INDEPENDENTLY ACCEPTED, as bounded in
Section 1. Unit 4 — Durability repository boundary — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED,
as bounded in Section 1.
Unit 5 — Evaluation closure and reload — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED at checkpoint
bba10cf4e45a467f98561d04827baeeecf832aeb, as bounded in Section 1.
Unit 6 — Assessment completion, durable history, and reload — is
IMPLEMENTED / INDEPENDENTLY ACCEPTED under
POST-V05E-UNIT6-IMPLEMENTATION-001, as bounded in Section 1.
Unit 7 — Assessment reconsideration — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED under POST-V05E-UNIT7-IMPLEMENTATION-001.
Unit 8 — Focused integration / read exposure — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED under POST-V05E-UNIT8-IMPLEMENTATION-001.
Unit 9: PHASE-COMPLETION INDEPENDENT AUDIT / ACCEPT; AC-P1-P15 PASS.
Remaining foundation implementation Units: 0; blocking findings: 0.
Retained debt remains open with unchanged dispositions (Section 1).
NEXT PHASE: NOT YET DEFINED / NOT AUTHORIZED; no automatic Unit 10.
All deferred exclusions are unchanged.

V0.5-E phase definition:
0.1.0 FROZEN

V0.5-E blocking user decisions:
0

V0.5-E decision-integration audit:
V0.5-E DECISION-INTEGRATION AUDIT:
READY FOR PHASE-DEFINITION FINALIZATION

V0.5-E normative specification:
0.1.0 FROZEN

V0.5-E specification audit:
COMPLETED / READY FOR FREEZE

V0.5-E specification re-audit:
READY FOR SPECIFICATION FREEZE

V0.5-E specification findings:
V05E-SPEC-AUD-001: CLOSED
V05E-SPEC-AUD-002: CLOSED

V0.5-E implementation was authorized within the frozen V0.5-E
specification and is now COMPLETE / ACCEPTED / FROZEN. Blind Run
Isolation remains later and NOT AUTHORIZED. V0.6-A, ResearchClaim,
Scripture Evidence Compiler, and interpretation implementation remain
NOT AUTHORIZED.

---

## 5. Development and Testing Workflow

Git is the archive. AGENTS.md is the current authoritative project
contract. Implementation reality replaces stale design wording.

For each phase:

Design
↓
Approve
↓
Update AGENTS.md
↓
Remove stale/conflicting rules
↓
Implement
↓
Focused tests
↓
Full regression
↓
Dependency audit
↓
Reconcile actual behavior into AGENTS.md
↓
Remove stale design wording
↓
Freeze after explicit acceptance
↓
Checkpoint commit
↓
Only then design the next phase

Before structural changes:

- read AGENTS.md completely;
- inspect existing implementation and tests;
- identify conflicts with frozen contracts;
- report intended changed files and dependency direction;
- keep scope bounded and do not implement before the design is
  internally consistent and approved.

After implementation:

- run the TypeScript production build;
- run focused tests and the complete test suite;
- run dependency-direction checks when boundaries change;
- run browser production Node-import checks when Browser Platform
  code changes;
- reconcile actual API/behavior into AGENTS.md and remove stale design
  wording;
- report changed files, build/test results, regression status, and
  unresolved TODOs;
- do not declare completion when required gates fail.

Testing principles:

- canonical absolute chapter lookup and Book/chapter round trips remain
  tested at boundaries;
- every candidate transform and modulo-zero normalization remain
  tested;
- preserve regression coverage for Scripture domain, Repository,
  integrity verification, Reader, physical adapter, UI, Transform
  Graph, Comparison History, and DeepDelta;
- test same-length raw-byte mutation rejection using temporary copies;
- normal UI tests use synthetic/test BibleRepository implementations;
- do not weaken existing tests to pass current work;
- historical numerical suite totals are not permanent requirements.

---

## 6. Version Ledger

This ledger is the single phase-status authority. It records status
only; contracts live in the sections above.

| Version | Status |
|---|---|
| V0.3 | FROZEN |
| V0.3.1 | FROZEN |
| V0.3.2 | FROZEN |
| V0.3.3 | FROZEN |
| V0.4-A | FROZEN |
| V0.4-B | FROZEN |
| V0.4-C | FROZEN |
| V0.4-D | FROZEN |
| V0.4-E | FROZEN |
| V0.4-F | FROZEN |
| V0.5-A | FROZEN |
| V0.5-B | FROZEN |
| V0.5-C | FROZEN |
| V0.5-D | ACCEPTED / FROZEN |
| V0.5-E | COMPLETE / ACCEPTED / FROZEN |
| Post-Evidence Evaluation + Assessment Foundation | COMPLETE / INDEPENDENTLY ACCEPTED / CLOSED |

V0.5-C History Persistence is FROZEN under
`docs/architecture/V0.5-C-HISTORY-PERSISTENCE-0.1.0.md` (version 0.1.0,
FROZEN SPECIFICATION). Implementation acceptance:
`V0.5-C ACCEPTANCE RE-AUDIT: IMPLEMENTATION READY FOR FREEZE`.
V0.5-D implementation was AUTHORIZED only under
`docs/architecture/V0.5-D-RESEARCHRUN-OBSERVATION-0.1.0.md` (version
0.1.0, FROZEN SPECIFICATION); implementation is ACCEPTED and FROZEN
after `V0.5-D IMPLEMENTATION ACCEPTANCE FINAL RE-AUDIT: ACCEPTED —
READY FOR IMPLEMENTATION FREEZE`. V0.5-E Evidence Promotion + Audit is
the latest frozen implementation phase and is COMPLETE / ACCEPTED /
FROZEN: Units #1–#5 are INDEPENDENTLY ACCEPTED, the roadmap review in
`docs/governance/completed/v0.5-e/phase-completion/V05E-REMAINING-UNITS-ROADMAP-REVIEW-001.md` derived
zero remaining implementation units, the phase-completion independent
implementation acceptance audit in
`docs/governance/completed/v0.5-e/phase-completion/V05E-PHASE-COMPLETION-INDEPENDENT-IMPLEMENTATION-ACCEPTANCE-AUDIT-001.md`
returned PASS (133 / 133 frozen requirement items VERIFIED), and the
final freeze and status reconciliation is recorded in
`docs/governance/completed/v0.5-e/final-freeze/V05E-FINAL-FREEZE-STATUS-RECONCILIATION-001.md`.
The current implementation phase is NONE. The post-V0.5-E non-blocking
backlog items V05E-UNIT5-REAUD2-001 (MINOR / NON-BLOCKING / OPEN),
V05E-UNIT5-AUD-004 (OBSERVATION), and V05E-IMPL1-AUD-001 (TEST-GAP /
NON-BLOCKING) are preserved and not closed by the freeze.
The Post-Evidence Evaluation + Assessment Foundation phase definition
is ADOPTED WITH PC-1 / PC-2: Units 1-9 are phase boundaries, AC-P1-P15
are adopted (AC-P3 as corrected by PC-1), and Pressure Cases 1-18 are
adopted. Its implementation phase is COMPLETE / INDEPENDENTLY ACCEPTED /
CLOSED. Units 1-8 are IMPLEMENTED / INDEPENDENTLY ACCEPTED.
Unit 9 phase-completion independent audit
POST-V05E-UNIT9-PHASE-COMPLETION-INDEPENDENT-AUDIT-001 is ACCEPT at
target 5a9aa51f3db8c48e48cd97b423f200d1862679ef; AC-P1-P15 PASS.
Remaining foundation implementation Units: 0; blocking findings: 0.
Retained non-blocking debt and the 3 Unit 9 INFORMATIONAL observations
keep their existing dispositions and are not closed or remediated here.
NEXT PHASE: NOT YET DEFINED / NOT AUTHORIZED; no automatic Unit 10.
Future work requires a separate product/workflow phase definition.
Unit 2 is IMPLEMENTED / INDEPENDENTLY ACCEPTED, bounded to
Validation and ownership invariants as defined in Section 1 above.
Unit 3 — Retained Evaluation history model — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED, bounded as defined in Section 1, following
POST-V05E-UNIT3-ACCEPTANCE-GOVERNANCE-001. AUD-001 is REMEDIATED /
INDEPENDENTLY ACCEPTED; AUD-002 is INFORMATIONAL / RETAINED.
Unit 4 — Durability repository boundary — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED,
bounded as defined in Section 1, following
POST-V05E-UNIT4-ACCEPTANCE-GOVERNANCE-001 (implementation
POST-V05E-UNIT4-IMPLEMENTATION-001 under the historical
POST-V05E-UNIT4-AUTHORIZATION-GOVERNANCE-001 entry). AUD-001 is
INFORMATIONAL / RETAINED. That Unit 4 closure did not authorize Unit 5.
Unit 5 — Evaluation closure and reload — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED at checkpoint
bba10cf4e45a467f98561d04827baeeecf832aeb, bounded as defined in
Section 1. Unit 6 — Assessment completion, durable history, and reload —
is IMPLEMENTED / INDEPENDENTLY ACCEPTED under
POST-V05E-UNIT6-IMPLEMENTATION-001, bounded as defined in Section 1;
POST-V05E-UNIT6-AUD-001 remains NON-BLOCKING / DEFERRED.
Unit 7 — Assessment reconsideration — is IMPLEMENTED /
INDEPENDENTLY ACCEPTED under POST-V05E-UNIT7-IMPLEMENTATION-001,
bounded as defined in Section 1. Unit 8 — Focused integration /
read exposure — is IMPLEMENTED / INDEPENDENTLY ACCEPTED
under POST-V05E-UNIT8-IMPLEMENTATION-001, bounded as defined in
Section 1. Unit 9 phase-completion independent audit is ACCEPT;
all deferred work remains UNAUTHORIZED.
V0.6-A and Scripture Evidence Compiler
implementation remain NOT AUTHORIZED.

The V0.5-E phase definition is FROZEN at version 0.1.0 in
`docs/architecture/V0.5-E-PHASE-DEFINITION-0.1.0.md`, following
`V0.5-E DECISION-INTEGRATION AUDIT: READY FOR PHASE-DEFINITION
FINALIZATION`. Blocking user decisions: 0. The normative specification
is FROZEN at version 0.1.0 in
`docs/architecture/V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`. The
independent specification audit and re-audit are complete;
V05E-SPEC-AUD-001 and V05E-SPEC-AUD-002 are CLOSED. The
implementation-entry audit passed with no blockers. V0.5-E
implementation was AUTHORIZED only within the frozen V0.5-E phase
definition and normative specification and is now COMPLETE / ACCEPTED
/ FROZEN. V0.6-A and Scripture Evidence Compiler implementation remain
NOT AUTHORIZED.

### P3 database pilot — Slice A only

The bounded Slice A implementation is a Node-only, read-only dry-run
input builder in `scripts/fingerprint-analysis/`. Run it with
`npm run fingerprint:p3-db-pilot -- --manifest <manifest-path>`.
It validates the fixed P3 KJV chapter identities, mapping and explicit
Revision-selection policy, reads Fingerprint data through the existing
Application passage query and Scripture through the existing
`BibleRepository`, and writes deterministic JSON inputs plus input
hashes under ignored `local-output/fingerprint-analysis/p3-gca-db-v1/`.
The KJV Fingerprint asset is opened from an isolated in-memory copy.
Before-and-after file size, modification time and SHA-256 snapshots for
the Fingerprint and Scripture SQLite sources are retained in
`database-proof.json`; output publication occurs only after both source
identities verify unchanged.

This Slice A implementation does not run a model, create an Agent prompt or
process model results. Slices B, C and D were out of scope at Slice A
completion; Slice B is implemented below, while Slices C and D remain
unauthorized. It does not modify production UI, schema v2, Scripture, History,
Research or Fingerprint assets.

### P3 database pilot — Slice B

Slice B adds offline, deterministic `model-prompt.md` generation from the
verified Slice A package, strict TypeScript model-result types and runtime
validation, future metrics validation, and synthetic valid/invalid fixtures.
Use `npm run fingerprint:p3-db-pilot -- --prepare-prompt` and
`npm run fingerprint:p3-db-pilot -- --validate-result <result-path>`; neither
mode executes a model or accesses a network. Slice C and Slice D remain
unauthorized. Production UI, schema, Scripture, History, Research and
Fingerprint data remain unchanged.
