# Bible Research Workbench

## 1. Project Status

Latest frozen version:

V0.5-A

Current phase:

None

Next planned phase:

V0.5-B Comparison History UI + Replay

The workbench is an offline-first application for Scripture reading,
parallel comparison, canonical chapter navigation, candidate
transforms, mechanical analysis, and auditable research. Planned
capabilities include research observations, evidence, blind runs, and
ontology/entity research; these are not all implemented.

Primary targets:

- Windows browser / PWA;
- Android and iOS through Capacitor.

Persistent History UI, Observation, Evidence, Blind isolation, and
ontology research are not implemented. Do not infer implementation
from goals, planned phases, or UI placeholders.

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

V0.5-A Comparison History Core is frozen. Core History is automatic,
mechanical, and replayable. It is not Observation, Evidence,
Hypothesis, or Conclusion.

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

HistoryPaneSide is "left" | "right". HistoryPaneSnapshot contains
only:

- workCode;
- absoluteChapterNumber;
- requestedVerseNumber | null.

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
Before persistent History references are combined with Observation,
define retention so an Observation cannot reference a deleted entry.

### H. Research and Analysis Boundary

Research records are separate from immutable Scripture source data and
BibleRepository. Do not write research conclusions into Scripture
records.

The existing research table declarations in
src/platform/sqlite/schema.sql are historical/unwired and are NOT the
frozen Research contract. Before Research persistence:

- audit schema ownership, migration, and coordinate consistency;
- define structured semantic Scripture references;
- define run association explicitly;
- preserve Scripture/research separation;
- do not infer Blind isolation from run_kind;
- do not write research data into immutable Scripture packages.

Use one canonical future base table/concept: research_runs. Do not
create comparison_runs or blind_runs base tables. The current schema
uses run_kind; reconcile it with a future domain kind property rather
than assuming they are already identical.

The current UI Observation list and Blind ON/OFF control are not
durable Research or Blind-isolation implementations. Blind Run
Isolation is later and separately approved. Blind runs must ultimately
be able to hide prior mappings, conclusions, and interpretations; a
blind run_kind value alone does not provide isolation.

The current research schema has nullable run associations for
observations and mappings, free-text content/reference fields, and no
semantic reference constraints or observation promotion/audit
behavior. Later Research persistence must explicitly review those
limitations. Scripture schema columns that persist first/last absolute
chapter or duplicate chapter coordinates must be reconciled with the
canonical derived-coordinate rule.
Its run_kind CHECK currently allows only comparison and blind; that
enumeration is neither the complete future ResearchRun contract nor an
implementation of Blind isolation.

---

## 4. Next Planned Phase Contract

### V0.5-B Comparison History UI + Replay

Status: PLANNED. It is NOT CURRENT and NOT IMPLEMENTED. Do not begin
this phase until separately authorized.

Planned direction:

HistoryEntry
↓
application replay service
↓
BibleRepository
↓
current availability
↓
dual-pane UI

Replay restores current Scripture through BibleRepository; History
does not cache Scripture content. A syntactically and canonically
valid HistoryEntry may refer to a Work, Chapter, or Verse that is
currently unavailable. Normal availability does not automatically
make the entry invalid.

Restore must distinguish successful state restoration with per-pane
availability from invalid-entry, candidate-mismatch, and
Repository/infrastructure failure. Do not clamp or silently repair
historical coordinates or Verse requests.

Back and Forward UI must use frozen HistoryTimeline cursor semantics
and MUST NOT create HistoryEntry objects. Preserve frozen V0.4-F pane,
candidate, Verse, swap, async, and scroll behavior.

No persistent History UI or V0.5-B implementation is authorized by this
planned contract.

### Later planned research phases

- V0.5-C History Persistence;
- V0.5-D ResearchRun + Observation;
- V0.5-E Evidence Promotion + Audit.

Blind Run Isolation remains later and separately approved. These
phases are planned only; do not implement them without explicit
authorization.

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
| V0.5-B | PLANNED |
| V0.5-C | PLANNED |
| V0.5-D | PLANNED |
| V0.5-E | PLANNED |

No phase is currently in progress. Do not infer a CURRENT phase from
the latest frozen version or the next planned phase.
