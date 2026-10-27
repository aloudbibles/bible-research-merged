# Bible Research Workbench

## Current Version

V0.5-A

Completed and frozen:

- V0.3 Scripture Domain Skeleton
- V0.3.1 Absolute Chapter Locator and Candidate Chapter Transforms
- V0.3.2 Full Candidate Chapter Panel
- V0.3.3 Transform Graph Core
- V0.4-A BibleRepository Contract
- V0.4-B Legacy Content SHA-256 Verification
- V0.4-C AloudBiblesReader
- V0.4-D AloudBiblesRepository
- V0.4-E Real Legacy SQLite / File Platform Adapter
- V0.4-F Repository UI Wiring
- V0.5-A Comparison History Core

---

# Goal

Build an offline-first Bible research workbench for:

- Scripture reading
- Parallel Scripture comparison
- Absolute chapter navigation
- Chapter and verse mapping
- Candidate chapter transforms
- Transform graph analysis
- Observation and evidence recording
- Blind research runs
- Ontology/entity research
- Mechanical and auditable comparison

Primary targets:

- Windows browser / PWA
- Android / iOS through Capacitor

---

# Architecture

Use this dependency direction:

UI
↓
Application / Research Services
↓
Domain Core
↓
Repository Interfaces
↓
Platform / Persistence Adapters

Never reverse this dependency direction.

Core may define ports/interfaces.

Platform implementations may depend on Core ports.

Core MUST NOT depend on Platform implementations.

Presentation components MUST NOT know physical Scripture storage
details.

---

# Project Structure

Preferred structure:

src/
├── core/
│   ├── scripture/
│   ├── repository/
│   ├── legacy/
│   ├── comparison-history/
│   ├── transform-graph/
│   ├── research/
│   └── deep-delta/
│
├── platform/
│   ├── aloudbibles/
│   ├── browser/
│   ├── crypto/
│   ├── encoding/
│   ├── files/
│   ├── sqlite/
│   ├── memory/
│   └── capacitor/
│
├── components/
│
├── App.tsx
└── main.tsx

tests/
├── core/
├── platform/
└── components/

---

# Scripture Core

Location:

src/core/scripture/

Canonical hierarchy:

BibleWork
└── Book
    └── Chapter
        ├── Section
        └── Verse

These domain objects MUST NOT depend on:

- React
- Capacitor
- SQLite
- SQL.js
- browser APIs
- Android APIs
- iOS APIs
- database cursors
- legacy byte offsets
- legacy character offsets
- filesystem handles
- SHA implementations

---

# Canonical Scripture Coordinate System

V0.x Scripture research mode supports only the standard:

- 66 books
- 1189 chapters
- absoluteChapterNumber = 1..1189

This is the only chapter coordinate system supported by the current
research model.

Non-standard book/chapter structures are unsupported.

Do not guess, normalize, remap, or silently repair incompatible
canonical structures.

The canonical coordinate system is independent of Bible translation
or textual Work.

---

# Book Coordinate Model

Book uses these distinct fields:

- storageId
- workCode
- bookNumber
- title
- abbreviation
- chaptersOffset
- chapterCount
- sectionCount
- verseCount

## storageId

Persistence identity only.

Legacy AloudBibles `_id` values start at 1.

storageId MUST NOT define Scripture coordinates.

## bookNumber

Canonical book number.

The standard order is:

Genesis = 1
Exodus = 2
...
Matthew = 40
John = 43
Revelation = 66

bookNumber is 1-based.

## chaptersOffset

The number of canonical chapters that occur before this Book.

chaptersOffset is 0-based.

Examples:

Genesis:
chaptersOffset = 0
chapterCount = 50

Exodus:
chaptersOffset = 50
chapterCount = 40

Leviticus:
chaptersOffset = 90
chapterCount = 27

Matthew:
chaptersOffset = 929
chapterCount = 28

John:
chaptersOffset = 997
chapterCount = 21

Revelation:
chaptersOffset = 1167
chapterCount = 22

chaptersOffset is a coordinate helper.

It is not:

- storageId
- bookNumber
- chapterNumber
- absoluteChapterNumber

---

# Chapter Coordinate Model

Chapter uses these distinct concepts:

- storageId
- bookNumber
- chapterNumber
- absoluteChapterNumber

## chapterNumber

Chapter number inside its Book.

chapterNumber is 1-based.

## absoluteChapterNumber

Continuous chapter number across the standard 66-book Bible.

Range:

1..1189

The ONLY canonical definition is:

absoluteChapterNumber =
book.chaptersOffset + chapterNumber

Examples:

Genesis 1:
0 + 1 = 1

Genesis 50:
0 + 50 = 50

Exodus 1:
50 + 1 = 51

Exodus 40:
50 + 40 = 90

Leviticus 1:
90 + 1 = 91

Matthew 1:
929 + 1 = 930

John 1:
997 + 1 = 998

John 21:
997 + 21 = 1018

Revelation 1:
1167 + 1 = 1168

Revelation 22:
1167 + 22 = 1189

Never derive absoluteChapterNumber from:

- storageId
- legacy `_id`
- array index
- versesOffset
- chapter row position

---

# Derived Book Chapter Bounds

Do not maintain separate mutable sources of truth for:

- firstAbsoluteChapter
- lastAbsoluteChapter

Derive them when necessary.

firstAbsoluteChapter:

chaptersOffset + 1

lastAbsoluteChapter:

chaptersOffset + chapterCount

chaptersOffset and chapterCount remain the structural values.

---

# Absolute Chapter Locator

Core supports both directions.

## Book + Chapter → Absolute Chapter

absoluteChapterNumber =
chaptersOffset + chapterNumber

## Absolute Chapter → Book + Chapter

The Book is the Book for which:

chaptersOffset < absoluteChapterNumber

and:

absoluteChapterNumber <= chaptersOffset + chapterCount

Then:

chapterNumber =
absoluteChapterNumber - chaptersOffset

This logic belongs in Core.

React UI MUST NOT contain its own canonical chapter lookup rules.

Repository implementations MUST NOT create an independent canonical
chapter lookup system.

---

# 1189 Chapter Transform Space

Candidate chapter transforms operate only on:

absoluteChapterNumber = 1..1189

Define:

TOTAL_CHAPTERS = 1189

Current candidate transform labels MUST be preserved exactly:

- 1176-n
- 1162-n
- 1190-n
- 1200-n
- 447+n

Do not rename these transforms.

Do not assign structural, theological, directional, mirror, or other
interpretation to these transforms unless explicitly approved.

They remain candidate transforms.

---

# Candidate Transform Formulas

For input absolute chapter n:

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

Preserve these mathematical forms when practical.

Do not silently replace displayed research formulas with another
equivalent expression.

---

# Modulo Boundary

JavaScript `% 1189` produces values in:

0..1188

Scripture absolute chapter coordinates use:

1..1189

Therefore:

0 represents absoluteChapterNumber 1189 when converting a transform
result back into the Scripture coordinate system.

Example normalization:

const result = value % 1189;

normalized =
  result === 0
    ? 1189
    : result;

This is a transform-coordinate normalization rule.

It has no relationship to SQLite `_id`.

---

# Chapter Transform Pipeline

The mechanical pipeline is:

Book + Chapter
↓
absoluteChapterNumber
↓
candidate transform
↓
mod 1189
↓
normalize 0 to 1189
↓
target absoluteChapterNumber
↓
Absolute Chapter Locator
↓
target Book + Chapter

Keep every step mechanically inspectable.

---

# Verse Propagation Across Chapter Transforms

Candidate transforms operate only on absoluteChapterNumber.

verseNumber MUST NOT participate in chapter transform mathematics.

When navigating from a base Scripture position:

Base Book : Chapter : Verse
↓
transform absoluteChapterNumber only
↓
Target Book : Chapter
+
original requestedVerseNumber

The requested verse number is propagated unchanged.

Do not:

- transform verseNumber
- clamp verseNumber
- silently substitute another verse
- infer verse availability from UI sample data

Actual verse availability is determined by BibleRepository using
authoritative Work data.

If the requested Verse does not exist in a valid target Chapter:

- preserve requestedVerseNumber;
- report verse-unavailable;
- do not select another Verse;
- do not clamp to the last Verse.

---

# Bible Work

A BibleWork represents one textual Bible version.

Examples may include different:

- languages
- translations
- versions
- titles
- abbreviations
- verse texts

The canonical chapter coordinate system is independent of translation
text.

A Work contains metadata such as:

- code
- name
- version
- charset
- locale
- bookCount
- chapterCount
- sectionCount
- verseCount
- compatibility

V0.x compatibility states are:

- 66/1189
- unsupported

Physical storage identity does not define canonical BibleWork
identity.

Do not use physical storage identity for:

- canonical coordinates
- Work selection
- transform calculations

Do not put legacy physical storage concerns into new Scripture domain
logic.

---

# Supported Work Structure

V0.x research mode supports standard 66-book / 1189-chapter Works.

A Work must be validated against the standard structure.

Do not accept a Work merely because:

bookCount == 66

and:

chapterCount == 1189

Also validate:

- canonical book order
- bookNumber
- per-book chapterCount
- chaptersOffset
- continuous chapter structure

A Work whose structure does not match the standard coordinate model
is unsupported by the current research mode.

Do not silently repair an incompatible Work.

---

# Multiple Bible Versions

Multiple Bible Works may share the same canonical chapter coordinate.

Example:

absoluteChapterNumber = 998

resolves structurally to:

bookNumber = 43
chapterNumber = 1

A standard Work may resolve that coordinate independently:

CUVS + book 43 + chapter 1
CUVT + book 43 + chapter 1
KJV + book 43 + chapter 1

The transform system works on canonical absolute chapter coordinates.

The selected Work determines which text is retrieved at that
coordinate.

Do not duplicate transform logic per translation.

Each UI pane owns an independent workCode.

---

# Scripture Availability

Missing Scripture content must be represented as absence.

Do NOT create fake empty Scripture records merely to fill coordinates.

Do not confuse:

- missing Scripture
- present Scripture with empty text
- Repository read failure

Repository availability states must remain explicit where the
BibleRepository contract defines them.

Infrastructure failures must not be converted into normal Scripture
absence.

---

# Section

The Scripture model supports:

Chapter
├── Section[]
└── Verse[]

Section is optional at the data level.

For a Work with no Sections:

sectionCount = 0
sections = []

Prefer an empty collection over an undefined collection.

Do not manufacture Section records when the source contains none.

---

# Verse

Verse contains Scripture text and its canonical local coordinate.

At minimum:

- storageId
- workCode
- bookNumber
- chapterNumber
- verseNumber
- reference
- text

verseNumber is 1-based inside a Chapter.

Do not use storageId as verseNumber.

Legacy physical text offsets do not belong in canonical Verse.

---

# ScriptureReference

ScriptureReference represents semantic Scripture coordinates.

It may contain:

- workCode
- bookNumber
- chapterNumber
- verseNumber
- absoluteChapterNumber when relevant

Do not store persistence-specific SQL information or legacy physical
offsets in ScriptureReference.

---

# Repository Boundary

Repository interfaces belong under:

src/core/repository/

BibleRepository is a Core abstraction.

Implementations belong below the Core boundary.

Current implementations/adapters include:

- InMemoryBibleRepository
- AloudBiblesRepository

Dependency direction:

Application / Scripture
↓
BibleRepository
↑ implemented by
Platform Repository Adapter
↓
Platform / Storage Source

BibleRepository MUST NOT depend on:

- concrete SQLite implementation
- AloudBiblesRepository
- SQL.js
- browser APIs
- File System Access API
- Capacitor APIs

UI components MUST NOT:

- execute SQL
- interpret legacy offsets
- instantiate AloudBiblesReader
- instantiate SQL.js
- calculate SHA-256
- inspect legacy records

Scripture domain objects MUST NOT know that SQLite exists.

---

# BibleRepository Read Contract

V0.4-A defines a read-only BibleRepository.

It supports retrieval of:

- Works
- Books
- Chapters
- Chapters by absolute chapter number
- Verses
- individual Verse
- VerseResolution

Do not add write/update/delete behavior unless explicitly approved in
a later phase.

VerseResolution distinguishes:

- available
- verse-unavailable
- chapter-unavailable
- work-unavailable
- invalid-request

Normal unavailable-content outcomes must not be collapsed into one
generic failure.

requestedVerseNumber must never be silently clamped.

Repository infrastructure failures remain distinct from normal
availability results.

---

# Persistence

SQLite remains the structured metadata/index technology for the
current legacy Scripture source.

The V0.4 architecture directly reuses:

SQLite metadata/index
+
continuous Scripture content file
+
content identity manifest

through Platform, Reader, and Repository boundaries.

Do NOT create a new materialized Scripture database unless explicitly
approved in a later phase.

SQLite-specific code belongs to Platform.

Do not expose SQL rows or database cursors directly as Scripture
domain objects.

---

# AloudBibles Legacy Model

The legacy AloudBibles Java project is an authoritative reference for
the existing Bible data model.

Legacy hierarchy:

Work
└── Book
    └── Chapter
        ├── Section
        └── Verse

Reuse domain concepts where useful.

Do not migrate legacy Android UI architecture into Core.

Do not migrate Android Cursor dependencies into Core.

---

# AloudBibles Legacy Storage

Legacy Scripture packages use:

SQLite metadata/indexes
+
continuous Bible content file

The SQLite database contains:

- works
- books
- chapters
- sections
- verses

The Work identifies:

- content file
- charset

For the approved CUVS baseline:

content = CUVS.txt
charset = utf-8

Verse records contain:

- byte offsets/ranges
- character offsets/ranges

These are legacy physical storage coordinates.

They are not canonical Scripture coordinates.

---

# Legacy Data Authority

The original AloudBibles SQLite database is the authoritative source
for legacy metadata.

Do not use exported CSV files as production data input.

CSV exports may have encoding/display problems even when source SQLite
Unicode values are correct.

Read authoritative metadata from the legacy source, including:

- Work metadata
- Book title
- Book abbreviation
- hierarchy
- structural indexes
- Verse storage indexes

Read Bible text from the Work content file using the declared charset.

Do not implement mojibake guessing or repair.

---

# Legacy Record Mapping

Legacy Work:

code
→ BibleWork.code

work
→ BibleWork.name

version
→ BibleWork.version

charset
→ BibleWork.charset

locale
→ BibleWork.locale

bookCount
→ BibleWork.bookCount

chapterCount
→ BibleWork.chapterCount

sectionCount
→ BibleWork.sectionCount

verseCount
→ BibleWork.verseCount

bLength
→ LegacyWorkRecord.byteLength

length
→ LegacyWorkRecord.characterLength

Legacy Book:

_id
→ storageId

workCode
→ workCode

book
→ bookNumber

title
→ title

abbreviation
→ abbreviation

chaptersOffset
→ chaptersOffset

chapterCount
→ chapterCount

sectionCount
→ sectionCount

verseCount
→ verseCount

bStart / bLength
→ legacy byte range

cStart / length
→ legacy character range

Legacy Chapter:

_id
→ storageId

bookId
→ legacy parent identity

chapter
→ chapterNumber

canonical absolute chapter
→ book.chaptersOffset + chapter

bStart / bLength
→ legacy byte range

cStart / length
→ legacy character range

Legacy Section:

_id
→ storageId

chapterId
→ legacy parent identity

section
→ sectionNumber

title
→ title

Section has no byte/character range in the confirmed legacy schema.

Legacy Verse:

_id
→ storageId

chapterId
→ legacy parent identity

verse
→ verseNumber

bStart / bLength
→ legacy byte range

cStart / length
→ legacy character range

AloudBiblesReader decoded result
→ Verse.text

Do not derive canonical Scripture coordinates from legacy `_id`.

Physical ranges remain below the BibleRepository boundary.

---

# V0.4-B Legacy Content Identity

Scripture content and its legacy structural index form one immutable
logical dataset.

Offset-based Scripture indexes are valid only for the exact content
bytes from which those indexes were generated.

V0.4-B uses one content identity layer:

- whole content file
- raw bytes
- SHA-256

LegacyContentIdentity contains:

- fileName
- byteLength
- hashAlgorithm = SHA-256
- sha256

SHA-256 is calculated over the exact raw Uint8Array.

Do not hash:

- decoded strings
- normalized Unicode
- normalized line endings
- trimmed content
- re-encoded content

Verification order:

identity validation
↓
byte length check
↓
SHA-256
↓
digest comparison

If byte length differs, hashing may be skipped and verification fails.

SHA-256 verification provides:

- byte-level content identity
- change detection
- protection against using stale offsets with modified content

SHA-256 does NOT provide:

- encryption
- DRM
- authorship proof
- copyright protection
- theological correctness

---

# Content Identity Manifest

The V0.4-E sidecar manifest uses the frozen format:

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

For each Work:

manifest works key
==
entry.fileName
==
LegacyWorkRecord.content

The manifest contains content identity only.

Do not put into the manifest:

- characterLength
- bookCount
- chapterCount
- verseCount
- canonical coordinates
- legacy offsets
- research metadata

Authority boundaries:

Legacy SQLite
= legacy metadata, hierarchy, counts, offsets,
  Work byteLength and characterLength

Manifest
= expected physical content identity

Content file
= actual raw content bytes

Before opening a Work require:

Legacy SQLite byteLength
==
manifest byteLength
==
actual content byteLength

followed by SHA-256 verification.

Do not silently repair a mismatch.

---

# V0.4-C AloudBiblesReader

AloudBiblesReader is the only Core component responsible for
interpreting legacy content offsets.

No Repository or UI component may duplicate this responsibility.

Required sequence:

verified raw content bytes
↓
strict charset decode
↓
byte-range Verse extraction
↓
character-range independent cross-check
↓
validated legacy text result

SHA-256 verification is a mandatory gate before offset-based reading.

Primary Verse extraction uses:

- byteStart
- byteLength

Character cross-check uses:

- characterStart
- characterLength

Byte-derived Verse text and character-derived Verse text must match.

If they differ:

offset-mismatch

Do not silently repair either range.

Reject:

- negative offsets
- negative lengths
- byte ranges outside verified content bytes
- character ranges outside decoded content
- malformed byte sequences
- unsupported charset

Strict charset decoding must not silently replace malformed input with
U+FFFD.

Decoder errors return an explicit decode-error result.

Do not silently fall back to UTF-8 or another charset.

Legacy Work structural validation must reuse the canonical standard
66/1189 structure.

Do not duplicate the canonical structure inside AloudBiblesReader.

---

# V0.4-D AloudBiblesRepository

AloudBiblesRepository is a Platform adapter implementing the frozen
BibleRepository Core contract.

It composes:

BibleRepository
↑
AloudBiblesRepository
↓
AloudBiblesReader
↓
LegacyContentVerifier / legacy read infrastructure

AloudBiblesRepository MUST NOT:

- interpret bStart/bLength itself
- interpret cStart/length itself
- decode legacy Scripture content itself
- reimplement SHA-256 verification
- duplicate canonical chapter mathematics

Before a Work is exposed through BibleRepository:

1. content identity must verify;
2. strict decoding requirements must pass when required;
3. legacy structure must validate;
4. canonical 66/1189 structure must validate.

A failed Work must not be partially exposed.

Failure of one Work must not corrupt or hide another valid Work.

Repository lifecycle:

source instance
↓
open / initialize
↓
verify Work once
↓
validate structure
↓
establish immutable verified Work state
↓
expose through BibleRepository

Do not re-hash the complete content file for every Verse read.

The verified state may be reused only while the corresponding source
instance and content identity are treated as immutable.

Books and Chapters may be mapped/cached after successful Work opening.

Verse text remains lazy and is extracted through AloudBiblesReader
when required.

getBooks returns canonical bookNumber order.

getVerses returns canonical verseNumber order.

getChapterByAbsoluteNumber uses the existing Core locator.

Repository implementations must not create a competing absolute
chapter map.

---

# V0.4-E Real Legacy SQLite / File Platform Adapter

V0.4-E is frozen.

The physical source chain is:

Physical SQLite
+
Physical content file
+
Content identity manifest
↓
SqliteAloudBiblesRepositorySource
↓
AloudBiblesRepository
↓
BibleRepository

SQL.js is used as the current browser-compatible SQLite engine.

SQL.js and WASM concerns remain in Platform.

Core must not import SQL.js.

RawByteFileReader provides exact Uint8Array data.

TXT/content reads MUST NOT:

- normalize line endings
- remove BOM
- trim content
- decode and re-encode content
- alter raw bytes before verification

The SQL adapter:

- maps physical rows to frozen Legacy record types;
- uses legacy `_id` only as storage identity;
- does not calculate canonical coordinates;
- does not decode Scripture;
- does not calculate transforms;
- does not repair source records.

Legacy `sectionCount`:

- integer values including 0 are accepted;
- NULL is rejected explicitly;
- NULL must not be silently converted to 0.

SQL.js database resources must be explicitly disposable by the owning
Platform lifecycle.

Production browser-targeted Platform source code MUST NOT import Node
filesystem modules.

Node filesystem access is test-only unless a later platform phase
explicitly approves otherwise.

---

# CUVS Legacy Baseline v1

The first approved real legacy dataset is:

CUVS Legacy Baseline v1

Local Windows application data location:

C:\Users\cruis\AppData\Local\BibleResearch\data\CUVS Legacy Baseline v1

This physical path is Platform/runtime configuration.

It MUST NOT appear in:

- Core
- Scripture domain objects
- transform logic
- React presentation components

The baseline directory contains:

- CUVS.db
- CUVS.txt
- bibles.json
- CUVS.manifest.json

CUVS.txt frozen content identity:

byteLength:

3159350

SHA-256:

55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3

Original immutable baseline archive SHA-256:

a26e6ed32330af7be15dca3e47381686fa5dd36bd59fc69e80c782bce16e7838

Observed and verified CUVS structure:

- 66 Books
- 1189 Chapters
- 0 Sections
- 31100 Verses

The baseline passed:

- schema mapping audit
- raw byte-length validation
- SHA-256 validation
- canonical Book order validation
- chaptersOffset validation
- strict Reader open
- byte/character extraction cross-checks
- physical Repository integration
- one-byte mutation rejection

This baseline is a project-approved content identity baseline.

It is not:

- an external digital signature
- proof of authorship
- DRM
- independent third-party textual certification

Do not modify the baseline files in place.

Mutation tests must operate only on temporary copies.

---

# V0.4 Scripture Data Access

The current architecture reuses verified legacy AloudBibles
SQLite-index + continuous-content-file data directly through the
BibleRepository boundary.

Pipeline:

Legacy AloudBibles Data
↓
LegacyContentVerifier
↓
AloudBiblesReader
↓
AloudBiblesRepository
↓
BibleRepository
↓
Application / UI

The Reader interprets legacy storage format.

The Repository maps verified legacy results into canonical Scripture
domain objects.

The UI and research layers operate only through canonical Scripture
and Repository abstractions.

Do not introduce:

- ImportedBible
- SQLiteImporter
- new materialized Scripture database

unless explicitly approved in a later phase.

---

# V0.4-F Repository UI Wiring

V0.4-F is frozen.

Its responsibility is:

BibleRepository
↓
Application state
↓
existing dual-pane Scripture UI

V0.4-F MUST NOT redesign the frozen Data, Reader, Repository, or
canonical-coordinate layers.

## Frozen V0.4-F Acceptance Invariants

A selected candidate relationship is live:

target = T(base)

When the base Chapter changes while a candidate transform is active,
the target follows the same transform automatically.

Manually navigating the target away from the selected candidate result
clears the active candidate relationship.

"Shown in target" may appear only when the actual target canonical
Chapter matches the selected candidate target.

The comparison base belongs to a physical side:

- Left remains Left.
- Right remains Right.

Swap exchanges pane content but does not exchange baseSide. After swap,
candidate rows are calculated from the new content occupying the
physical base pane.

Selecting a Verse within the same loaded Chapter does not reload the
Chapter or Verse array. Verse selection within that Chapter preserves
the physical pane's scroll position.

Keep these concepts distinct:

- requestedVerseNumber
- selected available Verse

Candidate navigation propagates requestedVerseNumber unchanged.
Unavailable requested Verses are never clamped.

Repository-backed actual Verse data is the production Scripture source.

## Frozen V0.4-F Presentation Refinement

The approved V0.4-F presentation refinement is implemented.

Presentation semantics:

Warm visual treatment
=
physical Base / active research input

Cool visual treatment
=
physical Target / resolved comparison output

Green candidate indicator
=
selected candidate relationship currently matches the actual target

Scripture display uses reduced vertical spacing and a more compact
line-height while preserving readability.

Verse numbers remain visually secondary to Scripture text.

Base and Target selected Verses may use different presentation colors
to make comparison direction visually explicit.

Presentation styling MUST follow existing frozen state.

CSS MUST NOT create or infer:

- Base state;
- Target state;
- candidate relationship;
- Verse availability;
- Scripture coordinates.

Presentation changes MUST NOT alter:

- target = T(base);
- physical baseSide semantics;
- swap behavior;
- requestedVerseNumber;
- selected Verse;
- Repository reads;
- same-Chapter Verse selection behavior;
- scroll preservation;
- stale-request protection.

---

# Repository Injection

App receives BibleRepository by dependency injection.

Presentation components MUST NOT construct:

- SqliteAloudBiblesRepositorySource
- AloudBiblesRepository
- AloudBiblesReader
- LegacyContentVerifier
- SHA providers
- charset decoders
- SQL.js runtime

Concrete Platform composition belongs outside App presentation logic.

The browser composition helper must use a Work-neutral name such as:

createBrowserBibleRepositoryRuntime

Do not define the architecture around CUVS specifically.

CUVS Legacy Baseline v1 is the first real dataset, not the definition
of the Repository architecture.

---

# Browser Repository Composition

For the Browser/PWA target:

main.tsx
↓
browser startup/composition
↓
createBrowserBibleRepositoryRuntime
↓
BibleRepository
↓
App

Browser repository composition may depend on:

- browser directory/file handles
- RawByteFileReader implementation
- SqliteAloudBiblesRepositorySource
- AloudBiblesRepository
- AloudBiblesReader
- crypto implementation
- charset decoder implementation

React presentation components must not depend on these concrete
Platform components.

---

# Browser Local Data Access

A browser/PWA cannot assume arbitrary access to a Windows absolute
filesystem path.

Browser local package access must occur through an approved browser
Platform mechanism.

For V0.4-F:

- directory selection must be initiated by a user action;
- browser file access belongs under src/platform/browser/;
- selected files are read as raw bytes;
- presentation components do not interpret file handles;
- unsupported browser access produces an explicit startup error;
- do not silently fall back to demo Scripture;

## Frozen Browser Startup Refinement

The browser startup refinement is accepted and frozen.

The browser may remember the last successfully opened
FileSystemDirectoryHandle using browser Platform persistence such as
IndexedDB.

The persisted value represents:

"where the previously approved Scripture package can be accessed"

It does NOT represent:

"this Scripture package is permanently trusted"

Do not persist an absolute Windows filesystem path as the filesystem
access mechanism.

Startup sequence:

stored directory handle exists?
↓
no
→ require user-initiated directory selection

yes
↓
check current permission
↓
permission available
→ reopen package
→ repeat complete data-integrity validation

permission requires user activation
→ present explicit reopen action
→ request permission only from the user's action

permission denied / directory missing / inaccessible
→ present explicit recovery state
→ allow another directory to be selected

After every restoration from a remembered directory handle, repeat the
complete frozen validation pipeline:

directory handle
↓
physical SQLite
+
content file
+
identity manifest
↓
three-way byte-length validation
↓
SHA-256 verification
↓
strict Reader validation
↓
AloudBiblesRepository
↓
BibleRepository
↓
UI

A remembered directory handle MUST NOT bypass:

- physical file reading;
- byte-length validation;
- SHA-256 verification;
- Reader validation;
- Repository Work validation.

Never cache:

"verified forever"

If the content file changes after a successful session, the next
Repository open must detect the changed bytes and reject the Work.

After a newly selected directory successfully opens a verified
Repository, that directory handle may replace the previously remembered
handle.

A newly selected invalid directory MUST NOT silently become the trusted
remembered source.

Browser startup persistence belongs under Platform/browser.

React presentation and Core must not implement IndexedDB persistence
directly.

This refinement does not change the frozen V0.4-F pane, candidate,
Verse, swap, scroll, or canonical-coordinate state machine.

The currently approved Windows path remains useful to the user for
selecting the baseline directory, but it is not a React or Core
constant.

Future Capacitor file access is separate and must not be constrained by
the browser directory implementation.

---

# Legacy Content Mutation Rejection Acceptance

Real browser and physical-file mutation rejection has been accepted.

The approved CUVS baseline content identity remains:

fileName:

CUVS.txt

byteLength:

3159350

SHA-256:

55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3

A mutation acceptance test used an isolated temporary copy of the
approved package.

Test mutation:

- exactly one CUVS.txt byte was changed;
- total byte length remained 3159350;
- SQLite metadata was unchanged;
- manifest identity was unchanged.

The mutated content SHA-256 became:

f562b5e8783043019e182e4b04128de4d9daad1afbcdb3bfca143aebd84de4b7

Therefore:

SQLite works.bLength
==
manifest byteLength
==
actual content byteLength

still passed.

SHA-256 verification then detected the changed content and rejected the
Work.

Acceptance result:

MUTATION REJECTION ACCEPTANCE: PASS

Frozen behavior:

same length
+
different raw bytes
↓
SHA-256 mismatch
↓
content-verification failure
↓
Work MUST NOT be exposed
↓
Scripture MUST NOT open from that Work

The application MUST NOT:

- display Scripture from the rejected Work;
- use stale previously loaded Scripture as if it belonged to the
  rejected package;
- fall back to demo Scripture;
- regenerate the manifest automatically;
- update the expected digest automatically;
- rebuild offsets automatically;
- normalize or repair the changed text.

Recovery must remain available through selection or restoration of a
valid package.

After the mutation test, the approved permanent baseline was verified
again as:

byteLength:

3159350

SHA-256:

55221216e20800eb22c2f12d4f4eb0ef581788bbf4c6e1afe2cf78f33c4e66c3

The temporary mutated package was deleted after testing.

Mutation tests MUST always operate on temporary copies.

Never mutate the approved baseline in place.

This acceptance proves change detection relative to the frozen content
identity.

It does NOT provide:

- external textual certification;
- authorship proof;
- digital-signature authenticity;
- DRM.

---

# V0.5 Phase Boundaries and Comparison History Core API

V0.5 is history-first.

Comparison / Navigation History precedes Observation.

The approved V0.5 sequence is:

V0.5-A Comparison History Core
↓
FROZEN

V0.5-B Comparison History UI + Replay
↓
PLANNED

V0.5-C History Persistence
↓
PLANNED

V0.5-D ResearchRun + Observation
↓
PLANNED

V0.5-E Evidence Promotion + Audit
↓
PLANNED

Blind Run Isolation remains later and separately approved.

## V0.5-A Comparison History Core

Use:

src/core/comparison-history/

Do not use the generic src/core/history/ directory name.

V0.5-A implements Core only:

- History types;
- intrinsic HistoryEntry validation;
- candidate consistency validation;
- deterministic in-memory HistoryTimeline.

The public API is exported from
src/core/comparison-history/index.ts:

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

V0.5-A does NOT use BibleRepository for replay.

BibleRepository-based restore belongs to V0.5-B.

V0.5-A MUST NOT implement:

- UI, Back/Forward buttons, or History panel;
- persistence or database schema;
- Observation, Evidence, or ResearchRun;
- Blind Mode.

History is:

automatic
mechanical
replayable

History is NOT:

Observation
Evidence
Hypothesis
Conclusion

Future relationship:

Comparison UI state
↓ automatic
HistoryEntry
↓ explicit user action
Observation
↓ explicit promotion
Evidence

History is not an Observation or Evidence record. Candidate selection
MUST NOT automatically create an Observation. "Shown in target" MUST
NOT create Evidence. Do not add researchRunId to HistoryEntry in
V0.5-A.

## History Pane Snapshot

HistoryPaneSide is:

left | right

Equivalent TypeScript contract:

type HistoryPaneSide = "left" | "right";

HistoryPaneSnapshot contains only:

- workCode;
- absoluteChapterNumber;
- requestedVerseNumber, which may be null.

Equivalent TypeScript contract:

interface HistoryPaneSnapshot {
  workCode: string;
  absoluteChapterNumber: number;
  requestedVerseNumber: number | null;
}

Do not store:

- Book title;
- bookNumber as a second coordinate truth;
- chapterNumber as a second coordinate truth;
- Verse text;
- scrollTop;
- loading state;
- UI error state;
- storageId;
- legacy _id;
- byte/character offsets;
- SHA;
- filesystem path;
- directory handle.

Canonical Book/Chapter is derived through existing Core coordinates.
History records the requested Verse, not cached Verse text or an
assumption that the requested Verse is available.

## History Candidate Snapshot

Candidate state is exactly one of:

- none;
- in-place;
- transform with an exact CandidateTransformLabel.

Equivalent TypeScript contract:

type HistoryCandidateSnapshot =
  | { status: "none" }
  | { status: "in-place" }
  | { status: "transform"; transform: CandidateTransformLabel };

原位 is NOT CandidateTransformLabel.

For candidate status none, Left and Right pane snapshots are
independent historical states.

For candidate status in-place, require:

target absoluteChapterNumber
=
base absoluteChapterNumber

AND:

target requestedVerseNumber
=
base requestedVerseNumber

including null/null.

For candidate status transform, use the existing Core candidate
transform against the physical base absoluteChapterNumber. Require:

target absoluteChapterNumber
=
candidate(base absoluteChapterNumber)

AND:

target requestedVerseNumber
=
base requestedVerseNumber

including null/null.

If either active candidate condition does not match, return
candidate-mismatch. Do not silently repair historical state or
duplicate transform formulas.

## History Entry and Cause

HistoryEntry contains:

- id;
- sequence;
- left HistoryPaneSnapshot;
- right HistoryPaneSnapshot;
- physical baseSide;
- candidate snapshot;
- cause;
- createdAt.

Equivalent TypeScript contract:

interface HistoryEntry {
  id: string;
  sequence: number;
  left: HistoryPaneSnapshot;
  right: HistoryPaneSnapshot;
  baseSide: HistoryPaneSide;
  candidate: HistoryCandidateSnapshot;
  cause: HistoryCause;
  createdAt: string;
}

HistoryCause is provenance only. It MUST NOT participate in restoration
or canonical mathematics.

Approved causes are:

- initial;
- navigation(side, source);
- work-change(side);
- verse-selection(side);
- candidate-navigation(candidate);
- manual-target-override(side);
- base-side-change;
- swap.

HistoryCause uses discriminated variants for the approved causes;
navigation stores side and source (book, chapter, or absolute
chapter), work-change / verse-selection / manual-target-override store
side, candidate-navigation stores the selected candidate, and the
remaining causes store no additional state.

Navigation source distinguishes Book, Chapter, and absolute Chapter
navigation. Candidate navigation distinguishes in-place from an exact
CandidateTransformLabel.

createdAt is audit metadata and MUST NOT define timeline order.
sequence defines timeline order. The initial entry receives the first
sequence; subsequent sequence values remain monotonic, including after
branching. Do not reuse a removed entry's sequence.

Intrinsic validation rejects malformed entries, including an
empty workCode, an absoluteChapterNumber outside 1..1189 or not an
integer, and a requestedVerseNumber that is neither null nor a
positive integer. It also validates the entry identity, sequence,
physical side, cause, and exact candidate label. Validation does not
test current Work/Verse availability; V0.5-B restore handles that
through BibleRepository. Invalid coordinates are rejected, never
clamped or normalized.

validateHistoryEntry(value) accepts unknown input and returns
HistoryEntryValidationResult. Its valid variant contains the validated
entry; invalid input returns reason invalid-entry, while a validly
shaped entry whose active candidate relationship disagrees with its
panes returns reason candidate-mismatch.

Runtime validation requires exact own fields for entries, pane
snapshots, candidate snapshots, and causes. Extra persistence, Scripture,
or UI fields are rejected rather than ignored. createdAt and id must be
non-empty strings; createdAt is not parsed and never affects sequence
ordering.

validateCandidateConsistency(entry) checks only the physical base /
target relationship and returns CandidateConsistencyResult. Candidate
status none imposes no relationship. The validation function does not
repair or normalize an entry.

## History Timeline

HistoryTimeline contains:

- entries;
- cursor;
- nextSequence.

Empty timeline:

entries = []
cursor = -1
nextSequence = 1

Core operations:

- current;
- canGoBack;
- canGoForward;
- push;
- back;
- forward.

createHistoryTimeline() returns an empty HistoryTimeline. The class
constructor is private; its state is exposed through readonly entries,
cursor, and nextSequence. Timeline operations are immutable: push,
back, and forward return a new timeline when they change state. Back or
Forward at a boundary returns the unchanged timeline.

current is null when the timeline is empty. canGoBack and
canGoForward reflect whether a previous or next entry exists; Back or
Forward at a boundary leaves the timeline unchanged. The cursor is
-1 only for an empty timeline and otherwise indexes an existing entry.

Back and Forward move only the cursor. They MUST NOT create
HistoryEntry objects.

push assigns the entry the current nextSequence, increments
nextSequence, appends the entry, and moves the cursor to it. Entries
remain in increasing sequence order, and nextSequence is greater than
all retained sequence values. push accepts a HistoryEntryDraft, which
contains every HistoryEntry field except sequence. Its result explicitly
contains either the assigned entry and new timeline or a validation
failure with reason invalid-entry / candidate-mismatch.

When pushing after Back, remove all entries after the current cursor
from the active in-memory timeline, append the new entry, and advance
the cursor. For:

S0 → S1 → S2 → S3

Back to S2, then push S4:

S0 → S1 → S2 → S4

S3 is removed from the V0.5-A active timeline. Sequence numbers remain
monotonic; nextSequence is not rewound.

V0.5-A is in-memory and has no Observation references. Before
persistent History and Observation references are combined, define
retention so an Observation cannot reference a deleted entry.

## History Entry Creation Policy

Later phases create one HistoryEntry for each completed stable
semantic state change:

- initial Repository-backed stable comparison state;
- Work change;
- Book navigation;
- Chapter navigation;
- absolute Chapter navigation;
- Verse selection;
- candidate navigation;
- manual target override;
- physical baseSide change;
- swap.

Do not record:

- scrolling;
- hover;
- loading intermediary states;
- Repository errors;
- textarea typing;
- presentation-only changes.

Do not perform Verse-selection coalescing in V0.5-A.

## Future History Restore Semantics

Restore is not implemented in V0.5-A. V0.5-B restore uses
BibleRepository to retrieve current Scripture; History never caches
Scripture content.

A syntactically and canonically valid HistoryEntry may restore even
when current Scripture availability differs. Normal Work, Chapter, or
Verse unavailability is state availability, not necessarily invalid
History.

Future restore results distinguish:

- restored with per-pane availability;
- invalid-entry;
- candidate-mismatch;
- Repository/infrastructure error.

Do not silently clamp or normalize invalid historical coordinates.
Repository infrastructure failure remains distinct from normal Work,
Chapter, or Verse unavailability.

## V0.5-A Test Gate

Required Core tests:

- empty timeline;
- initial push;
- current;
- canGoBack / canGoForward;
- push;
- Back;
- Forward;
- Back/Forward creates no Entry;
- branching truncates the forward path;
- sequence remains monotonic after branching;
- Left/Right snapshots remain independent;
- physical baseSide preserved;
- requestedVerseNumber preserved;
- null requestedVerseNumber preserved;
- transform candidate Chapter relation validated through existing
  Core;
- active candidate requestedVerseNumber equality validated;
- in-place Chapter relation validated;
- in-place requestedVerseNumber equality validated;
- candidate mismatch rejected without repair;
- manual target override candidate none;
- Swap post-state and physical base semantics;
- invalid coordinates rejected without clamp;
- createdAt does not control ordering;
- History contains no Scripture text;
- History contains no legacy storage coordinates;
- History has no dependency on Observation/Evidence;
- DeepDelta independence preserved.

## V0.5-A Implementation Acceptance

V0.5-A Comparison History Core is implemented and approved frozen.
V0.5-B Comparison History UI + Replay is planned; no phase is currently
in progress.

Accepted implementation behavior:

- Back and Forward retain the same HistoryEntry objects and alter only
  the cursor.
- Branching removes entries after the cursor from the active timeline;
  nextSequence is not rewound, so branch replacement never reuses a
  sequence.
- HistoryTimeline instances and accepted entry snapshots are immutable
  at runtime.
- Invalid runtime fields are rejected; Scripture availability is not
  checked by Core History.
- Active candidate mismatch is explicitly returned without repairing
  the supplied entry.

Validation results:

- V0.5-A focused tests: 33 passed in 1 test file.
- Complete suite: 266 passed in 19 test files, including all 233
  pre-existing tests.
- TypeScript / production build: PASS.
- Dependency-direction audit: PASS. Comparison History imports only
  Scripture Core transform and canonical chapter-count definitions; it
  has no UI, Repository, Platform, research, Transform Graph, or
  DeepDelta dependency. DeepDelta has no Comparison History dependency.
- git diff --check: PASS.

No frozen V0.3 / V0.4 behavior was changed. The full existing regression
suite passed.

---

# Repository UI Lifecycle

UI/application Repository lifecycle states include:

- loading
- ready
- failed
- no-compatible-work

Repository initialization failures must not render as:

- empty Scripture
- empty Verse array
- verse-unavailable
- chapter-unavailable

Infrastructure/read failure remains distinct from normal content
availability.

Repository lifecycle/disposal remains owned by the composition root.

Do not add lifecycle methods to BibleRepository merely for UI
convenience.

---

# Work Selection UI

Each physical pane owns an independent workCode.

Example:

Left:
workCode = CUVS

Right:
workCode = CUVS

or, later:

Left:
workCode = CUVS

Right:
workCode = another compatible Work

Canonical Scripture coordinates remain independent of Work.

Changing a Work should preserve when possible:

- absoluteChapterNumber
- bookNumber
- chapterNumber
- requestedVerseNumber

Do not reset to Genesis merely because the Work changes.

Do not silently substitute another Work when a selected Work is
unavailable.

When only one compatible Work exists, both panes may initially select
that Work returned by BibleRepository.

Do not hard-code CUVS as Scripture content in React.

---

# Repository-backed Book Selection

Book selectors load Books through:

BibleRepository.getBooks(workCode)

Book UI data comes from returned Book objects.

React MUST NOT maintain a duplicate Book title or abbreviation table
for Repository-backed display.

Book selection remains canonical by bookNumber.

---

# Repository-backed Chapter Selection

Canonical navigation remains:

Book + Chapter
⇄
absoluteChapterNumber

Core coordinate helpers remain authoritative.

After canonical navigation, obtain Work-specific Chapter data through
BibleRepository.

UI MUST NOT use:

- storageId
- SQLite row position
- legacy chapter IDs

for canonical navigation.

---

# Repository-backed Verse Rendering

The production UI MUST NOT use fixed/sample Scripture Verse data.

For the selected pane:

workCode
+
bookNumber
+
chapterNumber
↓
BibleRepository.getVerses(...)
↓
actual Verse[]

Render only actual Verse objects returned by BibleRepository.

Do not:

- manufacture Verse rows
- assume five Verses per Chapter
- infer verseCount from demo fixtures
- use SAMPLE_VERSES as production fallback

Synthetic Verse data remains acceptable only inside tests.

---

# Requested Verse vs Available Selected Verse

Keep these concepts distinct:

requestedVerseNumber

and:

actual available selected Verse

When a user selects an available Verse:

requestedVerseNumber
=
selected Verse number

When candidate navigation propagates a Verse request:

requestedVerseNumber remains unchanged.

If the requested Verse is unavailable:

- preserve requestedVerseNumber;
- do not select another Verse;
- do not clamp;
- display explicit unavailable state.

---

# VerseResolution UI Integration

Authoritative Verse availability comes from BibleRepository.

For a target request:

BibleRepository.resolveVerse({
  workCode,
  absoluteChapterNumber,
  requestedVerseNumber
})

Handle states explicitly.

## available

- display Chapter;
- render actual Verses;
- highlight/select the exact requested Verse.

## verse-unavailable

- display the actual Chapter and available Verses;
- preserve requestedVerseNumber;
- display explicit unavailable notification;
- highlight no substitute Verse.

## chapter-unavailable

- display explicit Chapter-unavailable state;
- do not convert it into an empty successful Chapter.

## work-unavailable

- display explicit Work-unavailable state;
- do not automatically substitute another Work.

## invalid-request

- display validation feedback;
- do not clamp coordinates or Verse numbers.

Repository/read exceptions:

- display an infrastructure/read failure;
- do not convert the failure into a normal availability status.

---

# Candidate Navigation with Real Scripture

Candidate Panel order remains exactly:

- 原位
- 1176-n
- 1162-n
- 1190-n
- 1200-n
- 447+n

Candidate generation depends only on:

- physical base side
- base canonical absoluteChapterNumber

Candidate generation does not depend on:

- target Work
- target Verse availability
- legacy storage

When a candidate is selected:

base canonical absolute chapter
↓
existing Core transform
↓
target canonical absolute chapter
↓
existing Core locator
↓
target Book + Chapter
↓
target pane's workCode
↓
BibleRepository
↓
actual Scripture

The base requestedVerseNumber propagates unchanged to the target pane.

Required example:

Base:
John 13:3
absoluteChapterNumber = 1010

Select:

1200-n

Target canonical Chapter:

Joshua 3
absoluteChapterNumber = 190

Target requestedVerseNumber:

3

BibleRepository determines whether Verse 3 exists in the target Work.

---

# Dual Pane State

Each physical pane independently owns:

- workCode
- bookNumber
- chapterNumber
- absoluteChapterNumber
- editable absolute chapter input state
- requestedVerseNumber
- actual selected Verse when available
- loaded Books
- loaded Chapter metadata
- loaded Verses
- loading state
- availability state
- validation state
- infrastructure/read error state

One pane must not overwrite the other pane's Repository state.

Candidate navigation intentionally changes only the target pane's
canonical position and propagated requested Verse.

---

# Base Side Semantics

Base remains the physical side:

- Left
- Right

Candidate selection does not change the base side.

Changing the target pane manually does not change the candidate list.

Swap behavior must preserve physical-side base semantics.

After swap-triggered state changes, pending stale asynchronous results
must not overwrite the newly swapped state.

---

# Asynchronous Loading and Stale Results

Each physical pane must protect against stale asynchronous Repository
results.

Use a small deterministic mechanism such as a monotonically increasing
request/version token per pane.

Example:

request Chapter 10
↓
request Chapter 11
↓
request Chapter 12

If Chapter 10 or 11 completes after Chapter 12 was requested:

discard stale result

Only the latest request may update that physical pane.

Changing Work, Chapter, absolute Chapter, or performing a relevant swap
must invalidate obsolete requests.

Do not add a large state-management dependency solely for this.

---

# UI Error and Loading States

Keep these presentation states distinct:

- Repository startup/loading
- Repository startup failure
- no compatible Work
- Work loading
- Work unavailable
- Chapter loading
- Chapter unavailable
- Verse unavailable
- Scripture read/infrastructure failure
- invalid canonical input
- ready Scripture

Do not represent infrastructure error as:

[]

Do not represent absent Verse as infrastructure failure.

Do not represent unavailable requested Verse as another selected Verse.

---

# Full Candidate Chapter Panel

One physical pane is the active comparison base:

- Left
- Right

The selected base pane supplies absoluteChapterNumber n.

The panel displays in stable order:

- 原位
- 1176-n
- 1162-n
- 1190-n
- 1200-n
- 447+n

原位 is a UI comparison option only.

It is not:

- CandidateTransformLabel
- a Transform Graph edge
- a mathematical transform formula

When the base side is Left, candidate selection navigates Right.

When the base side is Right, candidate selection navigates Left.

Candidate selection must not automatically change the base side.

Candidate calculations must reuse Core.

React must not duplicate transform formulas or canonical lookup logic.

Candidate controls must remain keyboard accessible.

---

# Transform Graph Core

Transform Graph represents repeated mechanical application of the
frozen candidate chapter transforms.

Node identity is determined by:

absoluteChapterNumber

Edge identity contains:

- source node
- exact transform label
- target node

Graph logic must reuse the existing frozen candidate transform
implementation.

Do not copy transform formulas into Transform Graph.

Graph analysis may identify:

- paths
- cycles
- convergences
- repeated nodes
- frontier nodes

Graph analysis is bounded by configured limits such as:

- maxDepth
- maxPaths

A bounded analysis result is not a claim of global mathematical
completeness.

Transform Graph must not contain theological interpretation.

Nested Transform Hypothesis remains:

Status: CANDIDATE

Do not label cycles or convergences as:

- wheel
- wheel within wheel
- direction
- judgment

unless explicitly approved after independent evidence.

---

# Research Persistence

Research data remains separate from Scripture source data.

Potential research persistence tables include:

- research_runs
- observations
- evidence
- annotations
- mappings
- entities
- relations
- rule_sets

Search/index tables also belong to persistence.

Do not mix research conclusions into legacy or canonical Scripture
records.

## Existing Schema Audit (Future Research Design)

src/platform/sqlite/schema.sql declares Scripture tables (works, books,
chapters, sections, verses) and research tables (research_runs,
observations, evidence, mappings). The schema is not wired to
application persistence. Its declarations are not deployed research
behavior and are not requirements for V0.5-A.

The current research declarations provide:

- research_runs: storage_id primary key; required run_kind, status, and
  created_at; run_kind is constrained to comparison or blind;
- observations: storage_id primary key; nullable run_storage_id foreign
  key; required content and created_at;
- evidence: storage_id primary key; required observation_storage_id
  foreign key; required content and created_at;
- mappings: storage_id primary key; nullable run_storage_id foreign
  key; required source_reference, target_reference, and status.

SQLite foreign-key enforcement is enabled. These declarations do not
define structured semantic Scripture-reference constraints,
observation audit/promotion behavior, status checks, or blind
isolation. The Scripture tables also persist first_absolute_chapter
and last_absolute_chapter on books and book_number /
absolute_chapter_number on chapters; later schema work must reconcile
these persisted coordinate values with the frozen rule to derive
absolute bounds from canonical structural values.

For later persistence design, review rather than assume this schema:

- the ResearchRun contract uses the canonical kind concept while this
  SQL declaration names the column run_kind; reconcile the mapping in
  V0.5-D rather than changing it during History work;
- nullable Observation/Mapping run associations may not satisfy a
  future run-scoped contract;
- free-text content and reference columns do not provide structured
  semantic Scripture references;
- the blind run_kind value does not implement hiding previous mappings,
  conclusions, or interpretations;
- no History table or persistence lifecycle is defined here;
- research persistence must remain separate from the immutable
  Scripture package and BibleRepository.

The current App Observation list is ephemeral local UI state without
durable run association or semantic reference objects. Its Blind
ON/OFF control does not implement blind isolation. These are future
research-layer concerns; V0.5-A must not implement or redesign them.

Transform Graph and DeepDelta are existing Core capabilities. Preserve
their frozen mechanical and Bible-independent boundaries; V0.5-A does
not extend them or attach research interpretation to their results.

---

# Research Runs

Use one canonical base table:

research_runs

Do NOT create separate database base tables named:

- comparison_runs
- blind_runs

Use `kind` to distinguish research run types.

Potential run kinds include:

- comparison
- blind
- audit
- holdout
- validation

Do not expand the implemented enum beyond the current task without
explicit approval.

---

# Research Layer

Scripture source data and research data MUST remain separate.

Research objects include:

- Annotation
- Observation
- Evidence
- Mapping
- ResearchRun
- BlindRun behavior
- Entity
- Relation
- RuleSet

Do not write research conclusions directly into:

- BibleWork
- Book
- Chapter
- Section
- Verse

Scripture remains source data.

Research remains derived research data.

---

# Evidence Discipline

Keep these states conceptually distinct:

Observed
↓
Evidence
↓
Hypothesis
↓
Tested
↓
Frozen / Rejected

Do not silently convert:

Observation → Evidence

or:

Hypothesis → Conclusion

Preserve evidence boundaries.

---

# Blind Mode

Blind runs must be capable of hiding:

- previous mappings
- previous conclusions
- previous interpretations

A blind run records observations independently.

Results become comparable only after the appropriate freeze/unblind
stage.

Do not leak prior conclusions into a blind run.

---

# DeepDelta

Location:

src/core/deep-delta/

DeepDelta is a generic comparison engine.

Allowed dependency direction:

comparison → deep-delta
mapping → deep-delta
ontology → deep-delta
blind → deep-delta

Forbidden dependency direction:

deep-delta → scripture
deep-delta → mapping
deep-delta → ontology
deep-delta → React
deep-delta → Capacitor
deep-delta → SQLite
deep-delta → BibleRepository implementations

DeepDelta should produce structured differences.

Do not introduce Bible-specific rules into DeepDelta.

---

# Platform Rules

Windows target:

Browser / PWA

Mobile targets:

Capacitor
├── Android
└── iOS

Platform-specific code belongs under:

src/platform/

Browser-specific code belongs under:

src/platform/browser/

Capacitor-specific code belongs under:

src/platform/capacitor/

Core must run without Browser or Capacitor APIs.

Platform adapters may implement Core ports.

Core MUST NOT import Platform adapters.

Production browser Platform code MUST NOT depend on Node filesystem
modules.

---

# UI Rules

Existing dual-pane Scripture comparison UI must be preserved unless a
task explicitly changes it.

UI may display:

- Work selector
- Book selector
- Chapter selector
- absolute chapter input
- actual Verses
- candidate chapter panel
- availability/error status

UI must delegate coordinate calculations to Core.

UI MUST NOT contain independent copies of:

- chapter offset tables
- transform formulas
- canonical lookup logic
- SQL queries
- legacy byte/character offset logic
- SHA-256 logic
- charset decoding
- SQL.js initialization

---

# Testing Rules

Domain invariants require tests.

At minimum, absolute chapter tests include:

1 → Genesis 1
50 → Genesis 50
51 → Exodus 1
90 → Exodus 40
91 → Leviticus 1

929 → Malachi 4
930 → Matthew 1

997 → Luke 24
998 → John 1
1018 → John 21

1167 → Jude 1
1168 → Revelation 1
1189 → Revelation 22

Also test:

Book + Chapter → absoluteChapterNumber

and:

absoluteChapterNumber → Book + Chapter

Round-trip must preserve coordinates.

---

# Transform Tests

Every candidate transform requires unit tests.

Also test modulo boundaries where the raw modulo result is 0.

Candidate transforms:

- 1176-n
- 1162-n
- 1190-n
- 1200-n
- 447+n

Every normalized result must remain in:

1..1189

Do not weaken existing transform tests while implementing Repository or
UI work.

---

# V0.4-F UI Test Gates

V0.4-F tests must cover:

1. Repository startup loading.
2. Repository startup ready.
3. Repository startup failure.
4. No-compatible-Work state.
5. Work list from BibleRepository.
6. Books loaded from BibleRepository.
7. Absolute 998 resolves and loads John 1.
8. Actual Repository Verses render.
9. Selecting an available Verse updates requestedVerseNumber.
10. 1010 + 1200-n navigates target to absolute 190.
11. requested Verse 3 propagates unchanged.
12. Available target Verse 3 is selected.
13. Unavailable requested Verse is reported without clamping.
14. Unavailable requested Verse does not select a substitute.
15. Work changes preserve canonical position when possible.
16. Work changes preserve requestedVerseNumber.
17. Left and Right Work selection remain independent.
18. Stale Chapter load results cannot overwrite newer state.
19. Repository read failure does not become empty Scripture.
20. Candidate order remains frozen.
21. Physical-side base behavior remains frozen.
22. Swap does not change base-side identity.
23. UI contains no production SAMPLE_VERSES fallback.
24. React/UI contains no SQL.js or legacy-offset interpretation.

Normal component tests should use synthetic/test BibleRepository
implementations.

Do not require the permanent CUVS baseline for every UI unit test.

Real-baseline smoke/integration tests remain separate.

---

# Repository and Legacy Regression Gates

Changes to V0.4-F or later phases must preserve:

- V0.3.1 chapter locator/transforms
- V0.3.2 candidate panel
- V0.3.3 Transform Graph
- V0.4-A BibleRepository
- V0.4-B content verification
- V0.4-C AloudBiblesReader
- V0.4-D AloudBiblesRepository
- V0.4-E physical SQLite/file adapter
- CUVS baseline validation where explicitly exercised
- DeepDelta

Do not weaken old tests to make new UI behavior pass.

---

# Development Rules

- Use TypeScript strict mode.
- Prefer explicit domain types.
- Avoid `any`.
- Keep files small and single-purpose.
- Preserve frozen terminology exactly.
- Add tests for domain invariants.
- Run build and tests after structural changes.
- Do not broaden scope without explicit approval.
- Do not silently introduce new interpretation.
- Do not silently loosen validation.
- Do not rename version labels.
- Do not rename candidate transform labels.
- Fix only failures related to the current task unless explicitly asked otherwise.
- Do not duplicate an existing frozen rule in another layer.
- Prefer composition of frozen components over reimplementation.
- Keep presentation independent of physical Scripture storage.

---

# Agent Working Method

Before making structural changes:

1. Read this AGENTS.md completely.
2. Inspect the existing implementation.
3. Identify conflicts between the task and frozen rules.
4. Report proposed changed files.
5. Report dependency direction.
6. Keep the requested scope bounded.
7. Do not implement until the design is internally consistent.

After implementation:

1. Run the TypeScript build.
2. Run all tests.
3. Run dependency-direction checks when architectural boundaries were changed.
4. Run browser production Node-import checks when Browser Platform code changed.
5. Report changed files.
6. Report build result.
7. Report test totals.
8. Report regressions by frozen phase when relevant.
9. Report unresolved TODOs.
10. Do not declare completion when build or required tests fail.

---

# Frozen Decisions Summary

## Canonical Coordinates

Standard:

66 books
1189 chapters

Book structural coordinate:

chaptersOffset

Chapter local coordinate:

chapterNumber

Absolute chapter:

absoluteChapterNumber =
chaptersOffset + chapterNumber

Absolute chapter range:

1..1189

storageId / legacy `_id`:

persistence identity only

Persistence identity MUST NOT define Scripture coordinates.

## Candidate Chapter Transforms

Frozen labels:

- 1176-n
- 1162-n
- 1190-n
- 1200-n
- 447+n

Transform space:

mod 1189

Modulo result 0 maps to:

absoluteChapterNumber = 1189

## Verse Propagation

Chapter transforms do not transform verseNumber.

requestedVerseNumber is propagated unchanged.

Missing target Verse is reported as unavailable.

Do not clamp.

## Legacy Content

Legacy content identity:

raw bytes + byteLength + SHA-256

Legacy offset interpretation:

AloudBiblesReader only

Charset decoding:

strict

Malformed bytes:

decode-error

Byte/character mismatch:

offset-mismatch

## Repository

BibleRepository:

Core read abstraction

AloudBiblesRepository:

Platform implementation

Repository does not interpret legacy offsets.

Repository does not duplicate canonical coordinate mathematics.

## Physical Legacy Data

Physical legacy source:

SQLite + raw content file + identity manifest

Physical SQL mapping:

Platform only

SQL engine:

SQL.js

Node filesystem:

test-only unless separately approved

## UI

Production Scripture presentation:

BibleRepository only

Fixed/sample Scripture:

test-only

Work selection:

independent per physical pane

Candidate navigation:

canonical Chapter transform + unchanged requestedVerseNumber

Verse availability:

BibleRepository / VerseResolution

## Browser Startup

Remembered Scripture source:

FileSystemDirectoryHandle

Persistence:

Platform/browser only

Absolute Windows path:

not the browser access identity

Refresh behavior:

restore handle
↓
check permission
↓
reread package
↓
rerun integrity validation
↓
open Repository

Remembering a directory MUST NOT mean remembering permanent trust.

## Content Mutation

Same-length byte mutation:

must be detected by SHA-256

Changed content:

must not expose its Work

Manifest:

must not be automatically rewritten to accept changed content

Recovery:

valid baseline may be reopened after rejection

CUVS real mutation rejection acceptance:

PASS

## Research

Research records remain separate from Scripture source records.

DeepDelta remains generic and Bible-independent.

Transform Graph remains mechanical and non-interpretive.

Nested Transform Hypothesis remains CANDIDATE.

---

# Current Development Sequence

V0.3
Scripture Domain Skeleton
↓
FROZEN

V0.3.1
Absolute Chapter Locator
+
Candidate Chapter Transforms
↓
FROZEN

V0.3.2
Full Candidate Chapter Panel
↓
FROZEN

V0.3.3
Transform Graph Core
↓
FROZEN

V0.4-A
BibleRepository Contract
+
InMemoryBibleRepository
+
VerseResolution
↓
FROZEN

V0.4-B
Legacy Scripture Content Identity
+
Raw-byte SHA-256 Verification
↓
FROZEN

V0.4-C
AloudBiblesReader
+
Strict Charset Decoding
+
Byte-range Extraction
+
Character-range Cross-check
+
66/1189 Structural Validation
↓
FROZEN

V0.4-D
AloudBiblesRepository
implements BibleRepository
↓
FROZEN

V0.4-E
Real Legacy SQLite / File Platform Adapter
+
SQL.js
+
Raw-byte File Boundary
+
Content Identity Manifest
+
Physical Integration
↓
FROZEN

V0.4-F
Repository UI Wiring
+
Browser Repository Composition
+
Actual Verse Rendering
+
Authoritative Verse Availability
↓
FROZEN

Post-freeze acceptance:
- real CUVS browser UI: PASS
- live candidate relationship: PASS
- manual target override: PASS
- swap physical-base semantics: PASS
- same-Chapter Verse scroll preservation: PASS
- browser directory-handle restoration: PASS
- refresh automatic Repository reload: PASS
- one-byte same-length mutation rejection: PASS
- valid-baseline recovery after rejection: PASS

V0.5-A
Comparison History Core
↓
FROZEN

V0.5-B
Comparison History UI + Replay
↓
PLANNED

V0.5-C
History Persistence
↓
PLANNED

V0.5-D
ResearchRun + Observation
↓
PLANNED

V0.5-E
Evidence Promotion + Audit
↓
PLANNED

Blind Run Isolation remains later and separately approved.

Do not start a later phase before it passes its:

- build gate
- test gate
- regression gate
- dependency-direction gate
- browser production dependency gate when applicable