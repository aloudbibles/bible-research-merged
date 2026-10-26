# Bible Research Workbench

## Current Version

V0.4-E

Completed and frozen:

- V0.3 Scripture Domain Skeleton
- V0.3.1 Absolute Chapter Locator and Candidate Chapter Transforms
- V0.3.2 Full Candidate Chapter Panel
- V0.3.3 Transform Graph Core
- V0.4-A BibleRepository Contract
- V0.4-B Legacy Content SHA-256 Verification
- V0.4-C AloudBiblesReader

Current phase:

- V0.4-D AloudBiblesRepository

Planned next phases:

- V0.4-E Real Legacy SQLite / File Platform Adapter
- V0.4-F Repository UI Wiring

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

---

# Project Structure

Preferred structure:

src/
├── core/
│   ├── scripture/
│   ├── repository/
│   ├── legacy/
│   ├── transform-graph/
│   ├── research/
│   └── deep-delta/
│
├── platform/
│   ├── aloudbibles/
│   ├── crypto/
│   ├── encoding/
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
- browser APIs
- Android APIs
- iOS APIs
- database cursors
- legacy byte offsets
- legacy character offsets

---

# Canonical Scripture Coordinate System

V0.x Scripture research mode supports only the standard:

- 66 books
- 1189 chapters
- absoluteChapterNumber = 1..1189

This is the only chapter coordinate system supported by the
current research model.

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
- chapters row position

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

Actual verse availability is determined by BibleRepository from
authoritative Work data.

If the requested verse does not exist in a valid target Chapter,
preserve the requested verse number and report verse-unavailable.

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

Physical storage identity does not belong in BibleWork.

Do not put:

- SHA-256
- legacy byte offsets
- legacy character offsets
- physical file handles
- SQL cursors

into BibleWork.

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
KJV  + book 43 + chapter 1

The transform system works on canonical absolute chapter coordinates.

The selected Work determines which text is retrieved at that
coordinate.

Do not duplicate transform logic per translation.

---

# Scripture Availability

Missing Scripture content must be represented as absence.

Do NOT create fake empty Scripture records merely to fill coordinates.

Do not confuse:

- missing Scripture
- present Scripture with empty text

Repository availability states must remain explicit where the
BibleRepository contract defines them.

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

Current implementations/adapters may include:

- InMemoryBibleRepository
- AloudBiblesRepository

Future implementations may include other persistence adapters.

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
- browser APIs
- Capacitor APIs

UI components MUST NOT execute SQL or interpret legacy offsets.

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

VerseResolution must distinguish normal availability states such as:

- available
- verse-unavailable
- chapter-unavailable
- work-unavailable
- invalid-request

Normal unavailable-content outcomes must not be collapsed into one
generic failure.

requestedVerseNumber must never be silently clamped.

---

# Persistence

SQLite remains the primary structured metadata/index persistence
technology for the current legacy Scripture source.

The current V0.4 path directly reuses the legacy:

SQLite metadata/index
+
continuous Scripture content file

through Repository and Reader boundaries.

Do NOT create a new materialized Scripture SQLite database during
V0.4-D unless explicitly approved.

SQLite-specific code belongs to Platform.

Future research persistence may also use SQLite behind repository or
persistence boundaries.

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

The Work identifies the associated:

- content file
- charset

For CUVS:

content = CUVS.txt
charset = utf-8

Verse records contain both:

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

Legacy Chapter:

_id
→ storageId

bookId
→ legacy parent identity

chapter
→ chapterNumber

canonical absolute chapter
→ book.chaptersOffset + chapter

Legacy Section:

_id
→ storageId

chapterId
→ legacy parent identity

section
→ sectionNumber

title
→ title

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

Repository lifecycle for V0.4-D:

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

Verse text should remain lazy and be extracted through
AloudBiblesReader when required.

getBooks must return canonical bookNumber order.

getVerses must return canonical verseNumber order.

getChapterByAbsoluteNumber must use the existing Core locator.

Repository implementations must not create a competing absolute
chapter map.

---

# V0.4 Scripture Data Access

The current V0.4 architecture reuses the verified legacy AloudBibles
SQLite-index + continuous-content-file model directly through the
BibleRepository boundary.

Current pipeline:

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

A future materialized SQLite import pipeline may be added if required,
but it is not part of the current V0.4-D path.

Do not introduce:

- ImportedBible
- SQLiteImporter
- new materialized Scripture database

unless explicitly approved in a later phase.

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

# Platform Rules

Windows target:

Browser / PWA

Mobile targets:

Capacitor
├── Android
└── iOS

Platform-specific code belongs under:

src/platform/

Capacitor-specific code belongs under:

src/platform/capacitor/

Core must run without Capacitor.

Platform adapters may implement Core ports.

Core MUST NOT import Platform adapters.

---

# UI Rules

Existing dual-pane Scripture comparison UI must be preserved unless a
task explicitly changes it.

UI may display:

- Work selector
- Book selector
- Chapter selector
- absolute chapter input
- candidate chapter panel

UI must delegate coordinate calculations to Core.

UI MUST NOT contain independent copies of:

- chapter offset tables
- transform formulas
- canonical lookup logic
- SQL queries
- legacy byte/character offset logic

---

# Absolute Chapter UI

Each comparison pane may expose:

Absolute Chapter:
[n]

Changing absolute chapter synchronizes:

- selected Book
- selected Chapter

Changing Book or Chapter synchronizes:

- absoluteChapterNumber

Invalid absolute chapter input must produce validation feedback.

Do not silently clamp invalid values.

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

The base refers to the physical pane.

Changing only the target pane does not alter the candidate list.

Candidate calculations must reuse Core.

React must not duplicate transform formulas or canonical lookup
logic.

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
Platform work.

---

# Repository and Legacy Regression Gates

Changes to V0.4-D or later phases must preserve tests for:

- V0.3.1 chapter locator/transforms
- V0.3.2 candidate panel
- V0.3.3 Transform Graph
- V0.4-A BibleRepository
- V0.4-B content verification
- V0.4-C AloudBiblesReader
- DeepDelta

Repository-specific tests must include:

- verified Work exposure
- failed Work isolation
- canonical Book ordering
- canonical Chapter coordinates
- lazy Verse retrieval
- Verse ordering
- VerseResolution states
- no requestedVerseNumber clamping
- verification before Work exposure
- no repeated full-content hash per Verse
- dependency-direction audit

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
4. Report changed files.
5. Report build result.
6. Report test totals.
7. Report regressions by frozen phase when relevant.
8. Report unresolved TODOs.
9. Do not declare completion when build or required tests fail.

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
↓
CURRENT

V0.4-F
Repository UI Wiring
↓
PLANNED

Do not start a later phase before the current phase passes its:

- build gate
- test gate
- regression gate
- dependency-direction gate