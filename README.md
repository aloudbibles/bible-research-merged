# Bible Research Workbench

VS Code-ready Vite + React + TypeScript prototype for scripture comparison.

## Start
1. Install a current supported Node.js version.
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open the Vite local URL in Edge/Chrome.

## Architecture rule
`src/core` stays UI/platform-independent. Capacitor-specific code belongs under `src/platform/capacitor`.

## Candidate chapter formulas

The Candidate chapter panel shows formula actions in compact, wrapping rows.
Use **添加路线** to add a custom formula; the inline help beside the input
describes the supported forms and limit. Use the top-right **×** to remove a
deletable custom formula. Fixed candidates have no delete control.

## DeepDelta integration
The reusable comparator lives in `src/core/deep-delta/`. Bible-domain modules may depend on DeepDelta, but DeepDelta must not import Scripture, Mapping, Evidence, or other Bible-domain modules.

Run `npm test` for comparator tests and `npm run check` for build + tests.

## Disposable multi-Work Bible merge pilot

The Node-only pilot under `scripts/bible/` validates the [V1 data model](docs/architecture/BRM-MULTI-WORK-BIBLE-LIBRARY-SPEC-V1.docx) against the fixed, read-only CUVS and KJV legacy roots. Run `npx vite-node --script scripts/bible/runDisposableMergePilot.ts <absolute-session-report-path>` only when both protected packages are available. Physical IDs and parent IDs are shifted once at installation using current per-table `MAX(_id)`, while `scripturePath` is a validated library-relative locator and Scripture bytes remain separate TXT files. Removing a trailing Work can safely reuse its freed range under the V1 current-MAX rule; a middle hole cannot be reused while a later Work remains.

The [Unit B lifecycle](docs/architecture/BRM-MULTI-WORK-BIBLE-LIBRARY-UNIT-B-LIFECYCLE-SPEC-V1.docx) adds a Node-only durable library at ignored `local-input/bible/`; it installs nothing by default. `npm run bible:library:accept-disposable` exercises the protected CUVS/KJV packages under a removable OS-temp root. `npm run bible:library -- verify` is read-only. `reconcile`, `bootstrap-cuvs`, `install-local <absolute-local-package-path>`, and `remove <WorkCode>` are explicit mutations of the permanent root; do not invoke them without authorization. If a simulated or actual interrupted mutation leaves a lock, inspect the library before explicitly invoking `reconcile --recover-lock`. SQLite Works and co-stored source identities govern installation; verified active TXT bytes and a rebuildable complete manifest accompany the database. The journal and lock coordinate recovery, not installed state. Catalog download and install/remove UI remain later work.

The browser's **Multi-Work Bible library** directory option opens an already-created, user-selected library root through read-only directory handles. It reads `bibles.sqlite` once per open runtime, validates installed Work ownership and each canonical `sources/<WorkCode>/<WorkCode>.txt` path, checks the complete derived `bibles.manifest.json` without repairing it, and verifies each installed Work's TXT bytes against its SQLite source identity through the existing Reader. Both Scripture panes share this runtime while selecting Works independently; closing the directory disposes it. A missing/stale manifest, active mutation lock or broken source requires explicit library maintenance outside the browser. The **Legacy Bible package** option keeps the earlier single-package flow and its database/manifest filenames. Browser access requires choosing a directory or reopening a remembered handle with read permission; it never creates the permanent root or installs files. With the protected packages available, run `$env:BRM_MULTI_WORK_REAL_ACCEPTANCE='1'; npx vitest run tests/platform/browser/multiWorkBibleLibraryReal.test.ts` in PowerShell for disposable real-package browser acceptance.

**Manage Bible Versions** in the comparison toolbar displays installed Scripture Works separately from the Left/Right selection-only controls. D2-A1 defines an injectable management capability and tests local install/remove with a fake transport; the browser currently shows installed Works but explicitly disables those mutations because no approved local mutation transport exists. Platform-specific lifecycle mutation transport requires separate authorization. Browser code does not import the Node library lifecycle. No remote catalog or download is implemented.

## FP-MVP-01: Fingerprint comparison
`src/core/fingerprint/fingerprintCompare.ts` is a pure TypeScript core API.
Fingerprint Schema V0.1 is a derived product representation, not MICRO,
FUNCTIONAL, MACRO, Blind Paragraph Analysis V2.1, or theological interpretation.
`compareFingerprintRepresentations(left, right)` accepts two Raw Representations
and returns `{ valid: true, value: report }` or `{ valid: false, error }`.
Validation requires primary Representations, 3-10 Steps, all schema/provenance
fields as non-empty strings, unique Step ids, and START on the first Step.

Normalization uses the unchanged reference Map V0.1 at runtime. Raw terminology
and provenance remain unchanged in separate immutable report snapshots:
- `MAPPED`: a known map entry, including canonical self-mappings.
- `IDENTITY_FALLBACK`: an unmapped value compares as its exact Raw string.
- `UNRESOLVED`: an explicitly documented conflict endpoint, retaining its Raw value and reason.
- `MISSING`: absent, null, empty or whitespace-only input; never a field match.

Profiles compare actorRole, action, target, stateChange and relationToPrevious
independently as MATCH, DIFFERENT, UNRESOLVED or MISSING. Distinct endpoints of
the two frozen conflicts remain UNRESOLVED; identical endpoints can MATCH,
as in the reference, without changing their normalization state.
Only MATCH counts: 5/5 VERY_STRONG_CANDIDATE, 4/5 STRONG_CANDIDATE,
3/5 CANDIDATE, otherwise NO_AUTOMATIC_STEP_CANDIDATE. These are temporary
calibration labels, not confidence, ranking, or a correct interpretation.

Reports include both Raw Representations, normalized values/states, per-field
profiles, unresolved fields, positional Step pairs, unpaired Step ids, and the
shared ordered normalized stateChange prefix. No missing values match in a prefix.
There is no inversion determination, semantic alignment, persistence, UI,
AI/API, embeddings, global score, multi-resolution, or MACULA/SVO dependency.
Human review against Scripture is still required.

Run `npm test -- tests/core/fingerprint/fingerprintCompare.test.ts`.
The six fixtures are byte-exact copies from `fp_mvp01_reference_package.zip`,
whose provenance is TRANSCRIBED_FROM_CONVERSATION_RAW, not a Grok sandbox export.
Fixture/map SHA256 checks and the six pairwise profiles lock the reference behavior.
Scoped Git attributes prevent line-ending conversion of those seven frozen JSON files.
The package's report runner has an incorrect root/import path and supplied no
generated reports; parity was checked by invoking its comparator directly.

## Fingerprint SQLite persistence core V1

The separately authorized [persistence slice](docs/architecture/FINGERPRINT-SQLITE-PERSISTENCE-CORE-V1.md)
adds typed product-domain records and a Platform `SqliteFingerprintRepository`
over the existing sql.js runtime. It uses canonical Passage ranges and witness
references without copying Scripture text. Revisions are append-only; raw
observations, controlled resolutions, unadopted proposals, frozen vocabulary
and independent reviews remain distinct. Complete relational reconstruction is
verified after SQLite export/disposal/reopen. Callers own durable storage of
exported bytes; this slice adds no browser storage wiring, AI, UI or comparison
persistence and leaves FP-MVP-01 comparison/normalization unchanged.

F-1 remediation adds explicit opaque `artifactKey` identity: one Passage may
own multiple independent Fingerprint Artifacts, each with its own revision
sequence. Parallel analyst outputs are not automatically revisions of one
another. Same Passage/type/key resolves the original Artifact; a different key
resolves a different Artifact. Revision lineage cannot cross Artifacts.
SQLite schema version 2 rejects V1 databases without migration.
`review_decision` reviews one revision only, including arbitration/escalation
review types; complete multi-input calibration assessments remain deferred.

Run `npm test -- tests/platform/sqlite/SqliteFingerprintRepository.test.ts tests/core/fingerprint/fingerprintCompare.test.ts`.
F-1 remediation is implemented / pending independent re-audit, not independently
accepted. The original verdict remains `REJECT_PENDING_REMEDIATION`; historical
calibration import is not authorized until independent F-1 acceptance.

## Production Fingerprint SQLite importer V1

The Node-only importer supports explicitly selected FP01 and FP02 packages,
always ordered FP01 then FP02. It reuses the existing Core projector, Artifact
keys and schema-v2 repository. It does not wire database writes into the app.
Use a current Node.js with `node:sqlite` support for the read-only FP02 evidence
adapter. Set `BRM_CUVS_EVIDENCE_DIRECTORY` to the authorized frozen evidence
directory; it is protected from use as a target for either project.

PowerShell dry-run (also the default when neither mode flag is supplied):

```powershell
npm.cmd run fingerprint:import-sqlite -- --database "C:\path\fingerprints.sqlite" --project fp01 --project fp02 --dry-run
```

Only a separately authorized execution may add `--execute` instead:

```powershell
npm.cmd run fingerprint:import-sqlite -- --database "C:\path\fingerprints.sqlite" --project fp01 --project fp02 --execute
```

On Windows, `npm.cmd` avoids PowerShell shim argument forwarding differences.
Programmatic callers can invoke `node scripts/run-fingerprint-sqlite-import.mjs`
with an argument array. Do not include literal enclosing quotes in the
`--database` value: nested `cmd.exe` quoting can forward those characters
unchanged, correctly triggering `DATABASE_PATH_REJECTED`.

At least one project and an explicit filesystem target are required. Unknown
projects, duplicate arguments and combined mode flags fail. No directory
enumeration chooses packages. Frozen Prepared, manifest, current source,
Inventory and Scripture authority checks run before import.

Dry-run validates inputs, inspects existing history, simulates all appends in
memory and verifies complete read-back/export/reopen semantics. It creates no
target directory, file, backup or lock. JSON reports contain identities, derived
counts, classifications and verification results, not Scripture text or payloads.
`APPENDED` in dry-run describes the simulation, not a physical write.

Close other database clients before executing. The importer refuses SQLite
journal/WAL/SHM sidecars and coordinates its own publications using an exclusive
sibling `.brm-import.lock` (a stale lock requires explicit operator inspection,
never automatic deletion). It rechecks exact original bytes and file identity
before publication. New targets are installed exclusively from a verified,
fsynced sibling; existing targets require a compatible Fingerprint database and
receive an exclusive sibling backup containing the exact original bytes.
Same-directory atomic replacement has no delete/copy fallback. Unsupported
filesystems fail closed. Backups remain after successful installed reopen.
Final-verification failures restore the original (or remove this attempt's new
target); a later external mutation is preserved and reported with the backup
location instead of being overwritten during recovery. Stop all competing
writers: this offline file importer is not a live SQLite concurrency protocol.

Both packages must pass before any physical target change. Partial or corrected
history fails the whole run; no merge, skip-with-warning, migration, correction
or Revision 2 is performed. Complete identical history is ALREADY_IMPORTED and
leaves target bytes unchanged, without backup creation. Existing unrelated
history/reviews/proposals are preserved. Evidence, provisioning sources,
Prepared/Inventory files, disposable acceptance names, links and URL targets
are rejected.

### Published CUVS asset

[`assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite`](assets/fingerprint/cuvs/brm-fingerprint-cuvs.sqlite)
contains FP01 through FP06 (whole Bible, 66 books / 1,189 chapters): 1,189 Artifacts
with 1,189 unique keys, 1,189 initial revisions (all Revision 1), 5,588 Steps and
27,940 Resolutions; proposals and reviews are zero. FP03-FP06 are imported from the
Grok provisioning artifacts via Prepared packages
(`npm run fingerprint:prepare:grok`, then `npm run fingerprint:import-sqlite` with
`--project fp01` ... `--project fp06`). Whole-Bible coverage can be re-verified with
`npx vite-node --script scripts/fingerprint/verifyWholeBibleCoverage.ts -- <sqlite>`.
Its exact byte length is 289,927,168; SHA-256:
`cfa51a982789f14477f7f35ff69951d32a6aae55b414015f9875ebf6be36627f`.

(Historical FP01 + FP02 asset note, superseded by the FP03-FP06 publication above:)
An authorized `--execute` rerun against the earlier 187-Artifact asset returned PASS with
both projects `ALREADY_IMPORTED`, `productionWritePerformed: false` and
`backupPath: null`. Direct before/after byte comparison passed; no sidecars,
backup or other directory entries were created. Independent fresh reopen
verified schema v2, integrity/foreign keys, complete projected semantic equality,
all 187 repository histories and Genesis/Numbers reads.

The FP01 and FP02 disposable commands remain separate:
`npm run fingerprint:validate-sqlite-import` and
`npm run fingerprint:validate-sqlite-import:fp02`.
Their fixed existing outputs are never overwritten. Real-input regression tests
are opt-in through `BRM_CUVS_EVIDENCE_DIRECTORY` and replay those commands'
unchanged runners against OS-temp output roots, preserving canonical acceptance
outputs and external evidence.

The asset publication above was separately authorized from importer implementation
validation. Further production/user-database execution still requires an explicit
target and separate execution authorization.

## Grok provisioning artifact parser (FP03–FP06)

`src/core/fingerprint/preparation/grokProvisioningParser.ts` is the single pure
parser for the Grok V0.5 / V0.5R provisioning artifacts (header, `### CHAPTER`
bodies with single-line Step fields, and the final gate). It accepts a BOM/CRLF,
inline or next-line header values, suffixed Step labels, bare or explained
`BOUNDED_FIDELITY_CHECK` values and wrapped tail records. V0.5R is signalled
only by `CORRECTION_V05R`. It cross-checks ordinals, headings, Step order,
verse coverage and terminal counts; any ERROR diagnostic makes the result
invalid. `grokProvisioningNormalizer.ts` maps a valid parse to existing
`NormalizedFingerprintChapter` values with the Chinese book aliases and
PROJECT_LOCAL ordinals; pressure stays NOT_ASSESSED and content is verbatim.
`npm run fingerprint:parse-grok -- parse <artifact.txt> [--json]` is a read-only
diagnostic. Real artifacts are ignored local input; their test is skipped when
absent. No import, SQLite write or schema change is performed.

## UI-01: Passage Fingerprint read model

[`getFingerprintsForPassage(reader, { workCode, passage })`](src/application/fingerprint/getFingerprintsForPassage.ts)
is a read-only Application query over the Core `FingerprintPassageReader`.
`passage` contains `bookCode` (canonical OSIS), `startChapter`, `startVerse`,
`endChapter` and `endVerse`, using the existing single-book Passage coordinates.
Equal endpoints request one verse. Matching is inclusive numeric range
intersection and exact, case-sensitive Revision-witness WorkCode equality.
Validation retains the persistence boundary's canonical chapter bounds and
positive safe-integer verses; it does not establish Work-specific verse existence.

`PassageFingerprintReadModel` retains the validated request and `fingerprints`.
Each Fingerprint exposes Artifact ID/key/type, its stored Passage coordinates
and label, and **all matching Revisions**, not an inferred current or winner.
Revisions retain ID/number, method/generator/status, witness and vocabulary
references, and ordered Steps with source ranges, summaries, observations,
uncertainty and typed Resolutions. Resolution diagnostics, ordered alternatives
and proposal IDs remain distinct from observations; the historical compatibility
variant is preserved explicitly. Import extensions, hashes, clocks and pressure
storage flags are not projected.

Ordering is Passage start/end, then code-unit Artifact key/ID; Revisions use
ascending `revisionNumber`, Steps use `stepOrder`, and Resolutions retain their
authored/persisted order. Results are immutable detached projections. A valid
uncovered query succeeds with `fingerprints: []`; invalid queries reject with
`FingerprintPersistenceError` kind `validation`, and persistence/integrity errors
propagate, never becoming empty success.

The SQLite adapter adds only the passage SELECT capability and reuses complete
validated Revision reconstruction; schema v2 and the asset are unchanged.
The always-on production-asset test proves Genesis 1:1 and Numbers 1:1 each
resolve to their real chapter Artifact / initial Revision / 6 Steps / 30
Resolutions, with exact before/after bytes, hash and directory equality.
sql.js receives an isolated in-memory byte copy, never a writable source handle.
UI must consume this Application read model rather than query SQLite.
The UI-01 unit itself added no visible UI, UI-02, FP03, caching or production composition.

Run `npm test -- tests/application/fingerprint/getFingerprintsForPassage.test.ts tests/platform/sqlite/passageFingerprintProductionAsset.test.ts`.

## UI-02: Passage Fingerprint panel

Start with ordinary `npm run dev`, open the local URL and use the existing
Scripture package opening flow. No special URL parameter, importer execution or
`BRM_CUVS_EVIDENCE_DIRECTORY` is required for product startup.

The comparison toolbar has one shared **Fingerprint analysis** control, while
each physical Scripture pane retains its own analysis result and Step interaction.
It queries that pane's exact WorkCode and canonical OSIS chapter using the
requested Verse unchanged; without a Verse request it uses the actual loaded
chapter's minimum/maximum Verse numbers. It never substitutes another Work or
clamps an unavailable Verse.

The browser composition in [`src/main.tsx`](src/main.tsx) injects only
`getForPassage(input): Promise<PassageFingerprintReadModel>`. The shared lazy
[Platform runtime](src/platform/browser/createBrowserPassageFingerprintRuntime.ts)
loads the published asset through a Vite URL, verifies its exact length and
SHA-256, and opens an isolated in-memory sql.js copy. It delegates queries to
`getFingerprintsForPassage`; React does not load or query SQLite directly.

The compact panel distinguishes loading, populated results, valid empty,
selection-needed/unavailable capability and explicit invalid/read failure
states, with retry for failures. It shows every matching Artifact and Revision,
ordered Step summaries and expandable stored observations/Resolution outcomes.
No current, accepted or winning Revision is inferred.
`UNRESOLVED_OBSERVATION` is a neutral stored outcome, not an application error.
Native controls, labelled regions, loading/error announcements and close-focus
restoration support keyboard access.

Navigation, Work/Verse changes, Swap and History replay invalidate obsolete
requests; late results cannot replace a newer pane selection. Opening, closing
and expanding the panel do not navigate or create History/Research records.
Genesis 1:1 and Numbers 1:1 each display their real chapter Fingerprint with
Revision 1, six Steps and 30 Resolutions. Uncovered passages display
**No Fingerprint available for this Work and passage.**

The UI-02 unit itself included no asset mutation, schema change, import,
historical-overlay replacement, UI-03 or FP03.

## UI-03: Fingerprint structure over Scripture

The accepted UI-03 baseline showed production structural overlays while a pane's
Fingerprint panel was open and populated. That intentional PASS behavior is
historical, not a remediation target; the default-visible product unit below
supersedes visibility ownership. The detailed visual authority remains the
unchanged [UI-03 visual specification](docs/architecture/UI-03-Fingerprint-Scripture-Structure-Overlay-Visual-Spec.docx).
Four pale tokens cycle by authoritative Step order: `(stepOrder - 1) % 4`.
Colors mean position and interaction only, never theology, correctness,
confidence, Resolution status or correspondence between passages.

The [Application projection](src/application/fingerprint/projectPassageFingerprintStructure.ts)
validates stored `sourceRange` strings with the existing Core preparation range
parser before presentation maps their canonical inclusive ranges onto actual
Verse rows. Discovery and the production-asset test cover all 187 chapter
Artifacts and 984 Steps; no overlaps were found. Invalid, out-of-passage or
overlapping ranges produce an explicit overlay-unavailable message without
hiding the factual panel results or choosing an Artifact/Revision winner.

Step labels, ranges and stored summaries are primary; observations and technical
metadata remain expandable. Focusing/hovering a Step emphasizes its Scripture
range; activating a summary or separate Scripture Step-start button selects it.
Repeated activation keeps the Step active. Each physical pane owns this state
independently. These actions neither select a Verse nor reload Scripture or
create History/Research records. At the UI-03 baseline, closing removed decoration
and selection, restored opener focus and preserved Scripture scroll; reopening
had no active Step. Existing request identities reject obsolete overlays after navigation,
Work/Verse changes, Swap, replay, capability replacement and failed/empty loads.

On Step selection, approved Theme Chain content and valid CUVS-sourced KJV
projections retain their existing presentation. A successful lookup with no
approved content adds no Theme Chain card or message; Fingerprint Analysis
remains available. Loading and read failures remain distinct from that absence.
This does not change the separate Theme Chain workspace.

In the Formula Index, n+644 and n+737 share the resizable three-column layout
and the same navigation, single-column Step list, and detail tabs. Columns
scroll independently and stack when their minimum widths cannot fit. Resized
widths are local to the open formula. Reviewed chapter summaries follow the
Step list, and Reviewed judgments are folded in the Step summary. Both formulas
place the reading-and-comparison action in the detail column; the Reviewed
action is disabled until navigation from Step anchors is supported. The two
research flows still load their own data.

Textual Step starts, boundary rules, native keyboard controls, `aria-current`
and visible focus do not rely on color. Forced-colors uses system boundaries
and active/focus outlines; narrow layouts wrap without reducing Scripture text.
Normal-URL Edge acceptance verified real Genesis 1 and Numbers 1 (six Steps
each), uncovered John 1, pane independence, selection/scroll preservation,
History/Swap/candidates, a 400px viewport and forced-colors emulation.

The historical `?fingerprintOverlay=ab` preview remains separate: its decoration
is now suspended only while production Structure is effectively visible in that
physical pane, independently of Analysis visibility. No special
URL or evidence environment is needed normally; `BRM_CUVS_EVIDENCE_DIRECTORY`
remains test-only. The production SQLite asset is byte-identical with no
sidecars, schema/import changes or writes. UI-04 and FP03 were not started.

## FP-UI-DEFAULT-STRUCTURE-01: Structure visible by default

The adopted [Product Decision](docs/architecture/FP-UI-DEFAULT-STRUCTURE-01-Product-Decision.docx)
governs the separately authorized default-visible Structure implementation.
Start with ordinary `npm run dev` and the existing browser-authorized Scripture
package flow; no special URL or evidence environment is required.

The desktop comparison toolbar starts with shared **Structure ON** and
**Analysis CLOSED**; each pane starts with no active Step. Covered passages show neutral Structure after the
shared read resolves, without blocking Scripture startup. The existing per-pane
panel wrapper owns one current read result/projection for both Structure and
Analysis; opening or closing either presentation creates no duplicate query.
Uncovered passages show no production decoration, preserving the ON preference
so Structure automatically reappears on covered passages.

Closing Analysis clears active/focus/hover state and restores opener focus while
preserving neutral Structure, Verse selection and Scripture scroll. A separate
Step-start marker opens Analysis at the exact Step without selecting a Verse.
**Structure OFF** removes production decoration, closes Analysis and clears
interaction. Opening Analysis from OFF sets Structure ON; closing it retains ON.

The shared presentation preference is session-only and does not travel with
swapped Scripture content. ON/OFF survives navigation and History replay.
The toolbar also owns independent left/right Work selectors and the physical
Comparison base choice; each pane keeps Book, Chapter and absolute chapter
controls. This pass targets desktop landscape with two side-by-side panes,
not phone/narrow layouts or floating Fingerprint details.
No cross-restart setting or presentation-only
History/Research/Fingerprint write is implemented. Existing request/capability
identities reject obsolete results, and unsafe projections retain complete
factual Analysis without decoration or a chosen winner.

Local validation passed focused/regression and architecture/Node-import tests,
importer regressions, build, strict affected-test TypeScript, the default suite
(74 files / 1,992 passed / 1 existing skip), and normal-URL Edge checks of real
Genesis/Numbers, uncovered John, keyboard interaction, physical Swap/History,
400px layout and forced-colors rendering. The protected DOCX/SQLite bytes remain
unchanged, with no sidecars, persistence/schema/importer changes or FP03.
Implementation/local validation does not establish independent acceptance or
authorize another unit.
