# BRM Reviewed Theme Chain Persistence and UI Specification V1.2

**Document ID:** BRM-REVIEWED-THEME-CHAIN-PERSISTENCE-UI-SPEC-V1.2  
**Status:** IMPLEMENTED / GOVERNING CONTRACT  
**Scope:** Reviewed cross-book theme-chain persistence, deterministic import, read-only application access, reversible left/right UI projection  
**Initial dataset:** Mark 1–16 and 2 Kings 1–16 reviewed theme chain  
**Target repository:** `C:\Projects\bible-research-merged`  
**Target document path:** `docs/architecture/BRM-REVIEWED-THEME-CHAIN-PERSISTENCE-UI-SPEC-V1.2.md`

---

## 1. Decision summary

BRM SHALL persist reviewed theme-chain research as a dedicated, versioned, read-only product asset. It SHALL NOT store the material as Assessment output, Fingerprint content, duplicated left/right records, or opaque `observations.content` payloads.

The durable model SHALL be orientation-neutral:

- a dataset owns two or more named members;
- shared chapter themes and shared comparison steps are stored once;
- member-specific summaries, action chains, references, and observations are stored by `member_id`;
- UI left/right placement is session presentation state only;
- Swap exchanges member projections into physical panes and SHALL NOT create, duplicate, update, reverse, or supersede research records.

The implemented product SHALL import the authorized reviewed workbook deterministically into an independent, revisioned SQLite asset and expose the current published Revision through a read-only repository and Theme Chain UI. The current authority is `下载更新后的冻结开发版 Excel.xlsx`, published as Revision 3. A workbook may be frozen as a development source while individual chapter research statuses remain distinct and SHALL NOT all be promoted to `FROZEN`.

---

## 2. Problem statement

The source workbook contains more than chapter notes. It contains:

- a 16-chapter shared theme chain;
- common questions;
- member-specific chapter summaries;
- member-specific ordered action chains;
- shared comparison steps;
- member-specific references and observations for each step;
- counterevidence and non-match boundaries;
- anomalies or riddles;
- strength labels;
- research states such as strong candidate, frozen candidate, and frozen;
- transitions between consecutive chapter themes;
- method, display, and chapter-specific limitation notes.

Persisting a second copy for the reverse orientation would introduce redundant records and inconsistent revision risk. Persisting `left_*` and `right_*` fields would also make temporary UI placement part of durable research identity.

This specification separates:

1. research identity;
2. member identity;
3. shared comparison content;
4. member-specific content;
5. revision and publication state;
6. UI projection state.

---

## 3. Goals

### 3.1 Required goals

The implementation SHALL:

1. import the reviewed workbook deterministically;
2. preserve all supported source content without AI completion;
3. store each shared theme and shared step once;
4. store each scripture side as a dataset member rather than as left or right;
5. support left/right reversal from the same stored records;
6. retain source workbook provenance and source coordinates;
7. retain counterevidence, limitations, partial support, and evidence gaps;
8. publish a separately versioned, read-only SQLite asset;
9. provide a read-only application port and repository adapter;
10. provide overview, chapter-detail, filtering, and scripture-navigation UI;
11. avoid Assessment and Fingerprint mutation;
12. allow future datasets to contain more than two members without schema redesign.

### 3.2 Non-goals

V1 SHALL NOT:

- generate themes from scripture or Fingerprint data;
- use current Assessment output;
- change Assessment schema or behavior;
- modify Fingerprint SQLite assets;
- infer missing observations, references, or correspondences;
- calculate semantic similarity or confidence;
- provide browser editing of published research;
- create reversed copies of datasets, chapters, steps, or observations;
- force every workbook reference into a verse range;
- claim that same-order records are semantically equivalent;
- add History or general Research mutations;
- implement cloud synchronization or collaborative editing.

---

## 4. Repository preflight and document inventory

Before implementation, the Agent SHALL inventory the current architecture documentation and record the result in the implementation report.

### 4.1 Required preflight commands

From the repository root:

```powershell
Set-Location C:\Projects\bible-research-merged

git rev-parse HEAD
git status --short --untracked-files=all

Get-ChildItem docs\architecture -File |
  Sort-Object Name |
  Select-Object Name, Length, LastWriteTime

Get-ChildItem docs\architecture -Directory |
  Sort-Object Name |
  Select-Object Name, LastWriteTime
```

The Agent SHALL also search architecture documents for existing authority boundaries:

```powershell
rg -n --glob "docs/architecture/*" `
  "Research|Assessment|Fingerprint|SQLite|History|Comparison|Swap|read-only|mutation"
```

### 4.2 Documents requiring explicit review

At minimum, the Agent SHALL inspect the current versions of:

- `AGENTS.md`;
- `docs/architecture/FINGERPRINT-SQLITE-PERSISTENCE-CORE-V1.md`;
- `docs/architecture/MECHANICAL-FACT-RESEARCH-ISOLATION-1.0.0.md`;
- `docs/architecture/V0.5-D-RESEARCHRUN-OBSERVATION-0.1.0.md`;
- `docs/architecture/V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`;
- `docs/architecture/V0.5-C-HISTORY-PERSISTENCE-0.1.0.md`;
- relevant current UI and Comparison/Swap specifications;
- this specification.

If a newer finalized document supersedes one of the names above, the Agent SHALL use the newer finalized document and record the substitution.

### 4.3 Documentation conflict rule

If an existing finalized specification conflicts with this proposal, the Agent SHALL stop before implementation and produce a bounded conflict report. It SHALL NOT silently reinterpret either document.

---

## 5. Terminology

### 5.1 Dataset

A versioned collection of reviewed theme-chain research covering a defined set of scripture members and chapter associations.

### 5.2 Member

A scripture participant in a dataset, identified independently of UI placement. For the initial dataset:

- Mark;
- 2 Kings.

### 5.3 Chapter theme

The shared theme, shared question, status, boundary, and transition information associated with one sequence position in a dataset.

### 5.4 Chapter member content

The member-specific chapter number, summary, and ordered action chain for a chapter theme.

### 5.5 Comparison step

A shared research row such as baseline, Step N, counterevidence, progression, limitation, enhancement, frozen candidate, or frozen conclusion.

### 5.6 Step member content

A member-specific scripture reference and observation belonging to a comparison step.

### 5.7 Orientation

The current presentation assignment of dataset members to physical UI slots. Orientation is not durable research data.

### 5.8 Published revision

An immutable imported revision available to the application read model.

### 5.9 Development-frozen source

A source workbook whose exact bytes are authorized as the stable implementation input for one asset revision. Development-source locking does not alter chapter-level research maturity. A chapter may remain `STRONG_CANDIDATE` or `FROZEN_CANDIDATE` inside a revision whose source is `FROZEN_FOR_DEVELOPMENT`.

### 5.10 Research status

The maturity state of a chapter-level research conclusion. Research status is independent from both asset publication status and source lock status.

### 5.11 Source provider

The material supplier recorded on a specific Revision. `source_provider` identifies who supplied the research material or workbook content. It does not establish sole authorship, review authority, software authorship, copyright ownership, or theological guarantorship. The default provider is `AloudBibles`.

Source provider normalization SHALL trim leading and trailing whitespace, preserve internal spacing, case and Unicode, reject an empty result, and reject values longer than 120 Unicode code points. Workbook author metadata, file names, OneDrive identities and UI identities SHALL NOT be used to infer the provider.

### 5.12 Current published Revision

The single Revision whose `publication_status` is `PUBLISHED` and whose identity equals the manifest `currentRevisionId`. Earlier Revisions remain durable and queryable for audit but SHALL NOT be mixed into current overview or chapter results.

---

## 6. Authority and isolation boundaries

### 6.1 Independent asset

The reviewed theme-chain asset SHALL be separate from:

- Scripture storage;
- Fingerprint storage;
- History storage;
- current general Research persistence;
- Assessment persistence.

Recommended asset root:

```text
assets/reviewed-theme-chain/mark-2kings-1-16/
```

Recommended files:

```text
brm-reviewed-theme-chain.sqlite
brm-reviewed-theme-chain.manifest.json
```

### 6.2 Read-only runtime

The browser runtime SHALL only read the published asset. V1 SHALL expose no runtime write path.

### 6.3 Source authority

The reviewed workbook is the semantic source for this dataset revision. Import code may normalize identifiers, row types, statuses, references, and source coordinates, but SHALL NOT rewrite research meaning.

### 6.4 No AI completion

Missing or unparseable values SHALL remain missing or retain source text. The importer SHALL NOT invoke AI to fill them.

---

## 7. Orientation-neutral persistence model

### 7.1 Fundamental invariant

No durable table or public domain type SHALL use `left_*` or `right_*` to identify research content.

The following are prohibited in durable research entities:

```text
left_book_code
right_book_code
left_observation
right_observation
left_action_chain
right_action_chain
left_reference
right_reference
```

Physical side names are allowed only in UI presentation types and component props.

### 7.2 Dataset table

```sql
CREATE TABLE reviewed_theme_dataset (
  dataset_id TEXT PRIMARY KEY NOT NULL,
  dataset_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  method_code TEXT NOT NULL,
  created_at TEXT NOT NULL
);
```

### 7.3 Dataset revision table

```sql
CREATE TABLE reviewed_theme_revision (
  revision_id TEXT PRIMARY KEY NOT NULL,
  dataset_id TEXT NOT NULL REFERENCES reviewed_theme_dataset(dataset_id),
  revision_number INTEGER NOT NULL CHECK(revision_number > 0),
  parent_revision_id TEXT,
  supersedes_revision_id TEXT,
  publication_status TEXT NOT NULL CHECK(
    publication_status IN ('DRAFT', 'PUBLISHED', 'SUPERSEDED')
  ),
  source_lock_status TEXT NOT NULL CHECK(
    source_lock_status IN ('WORKING', 'FROZEN_FOR_DEVELOPMENT', 'SUPERSEDED')
  ),
  source_file_name TEXT NOT NULL,
  source_file_hash TEXT NOT NULL,
  source_provider TEXT NOT NULL,
  importer_version TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  change_summary TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(dataset_id, revision_number),
  UNIQUE(revision_id, dataset_id),
  FOREIGN KEY(parent_revision_id, dataset_id)
    REFERENCES reviewed_theme_revision(revision_id, dataset_id),
  FOREIGN KEY(supersedes_revision_id, dataset_id)
    REFERENCES reviewed_theme_revision(revision_id, dataset_id)
);
```

`publication_status` is asset lifecycle state. `source_lock_status` records whether the exact workbook bytes are stable for development. Neither field SHALL replace chapter-level research status. A currently published Revision SHALL use `source_lock_status = 'FROZEN_FOR_DEVELOPMENT'`. Revision 1 and Revision 2 are `SUPERSEDED`; Revision 3 is the current `PUBLISHED` Revision.

### 7.4 Member table

```sql
CREATE TABLE reviewed_theme_member (
  member_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES reviewed_theme_revision(revision_id),
  member_key TEXT NOT NULL,
  work_code TEXT,
  book_code TEXT NOT NULL,
  book_label TEXT NOT NULL,
  start_chapter INTEGER NOT NULL CHECK(start_chapter > 0),
  end_chapter INTEGER NOT NULL CHECK(end_chapter >= start_chapter),
  canonical_order INTEGER NOT NULL CHECK(canonical_order > 0),
  UNIQUE(revision_id, member_key),
  UNIQUE(revision_id, canonical_order)
);
```

`canonical_order` supplies default presentation order only. It does not create a permanent left/right identity.

### 7.5 Chapter theme table

```sql
CREATE TABLE reviewed_theme_chapter (
  chapter_theme_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES reviewed_theme_revision(revision_id),
  sequence_no INTEGER NOT NULL CHECK(sequence_no > 0),
  theme_name TEXT NOT NULL,
  theme_short_label TEXT NOT NULL,
  common_question TEXT NOT NULL,
  compact_question TEXT,
  boundary_counterevidence TEXT,
  research_status TEXT NOT NULL CHECK(
    research_status IN (
      'DRAFT',
      'NEEDS_REFINEMENT',
      'CANDIDATE',
      'STRONG_CANDIDATE',
      'FROZEN_CANDIDATE',
      'FROZEN'
    )
  ),
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  source_sheet TEXT NOT NULL,
  source_row INTEGER NOT NULL CHECK(source_row > 0),
  UNIQUE(revision_id, sequence_no),
  UNIQUE(revision_id, display_order)
);
```

### 7.6 Chapter member content table

```sql
CREATE TABLE reviewed_theme_chapter_member (
  chapter_member_id TEXT PRIMARY KEY NOT NULL,
  chapter_theme_id TEXT NOT NULL
    REFERENCES reviewed_theme_chapter(chapter_theme_id),
  member_id TEXT NOT NULL REFERENCES reviewed_theme_member(member_id),
  chapter_number INTEGER NOT NULL CHECK(chapter_number > 0),
  summary TEXT NOT NULL,
  action_chain TEXT,
  UNIQUE(chapter_theme_id, member_id)
);
```

### 7.7 Comparison step table

```sql
CREATE TABLE reviewed_theme_step (
  theme_step_id TEXT PRIMARY KEY NOT NULL,
  chapter_theme_id TEXT NOT NULL
    REFERENCES reviewed_theme_chapter(chapter_theme_id),
  row_type TEXT NOT NULL CHECK(
    row_type IN (
      'BASELINE',
      'STEP',
      'ENHANCEMENT',
      'COUNTEREVIDENCE',
      'PROGRESSION',
      'LIMITATION',
      'BACKGROUND',
      'FREEZE_CANDIDATE',
      'FROZEN'
    )
  ),
  source_row_type TEXT NOT NULL,
  step_no INTEGER,
  focus TEXT NOT NULL,
  correspondence TEXT,
  strength_code TEXT,
  strength_label TEXT,
  anomaly TEXT,
  interpretation TEXT,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  source_sheet TEXT NOT NULL,
  source_row INTEGER NOT NULL CHECK(source_row > 0),
  UNIQUE(chapter_theme_id, display_order)
);
```

### 7.8 Step member content table

```sql
CREATE TABLE reviewed_theme_step_member (
  step_member_id TEXT PRIMARY KEY NOT NULL,
  theme_step_id TEXT NOT NULL REFERENCES reviewed_theme_step(theme_step_id),
  member_id TEXT NOT NULL REFERENCES reviewed_theme_member(member_id),
  source_reference TEXT,
  observation TEXT,
  reference_kind TEXT NOT NULL CHECK(
    reference_kind IN (
      'VERSE',
      'VERSE_RANGE',
      'MULTI_RANGE',
      'WHOLE_CHAPTER',
      'NARRATIVE_SCOPE',
      'NONE',
      'UNPARSEABLE'
    )
  ),
  UNIQUE(theme_step_id, member_id)
);
```

### 7.9 Structured anchor table

```sql
CREATE TABLE reviewed_theme_anchor (
  anchor_id TEXT PRIMARY KEY NOT NULL,
  step_member_id TEXT NOT NULL
    REFERENCES reviewed_theme_step_member(step_member_id),
  anchor_order INTEGER NOT NULL CHECK(anchor_order > 0),
  work_code TEXT,
  book_code TEXT NOT NULL,
  start_chapter INTEGER NOT NULL CHECK(start_chapter > 0),
  start_verse INTEGER,
  end_chapter INTEGER NOT NULL CHECK(end_chapter > 0),
  end_verse INTEGER,
  source_reference TEXT NOT NULL,
  UNIQUE(step_member_id, anchor_order)
);
```

An unparseable narrative reference SHALL remain in `source_reference`; the importer SHALL NOT invent an anchor.

### 7.10 Transition table

```sql
CREATE TABLE reviewed_theme_transition (
  transition_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES reviewed_theme_revision(revision_id),
  from_chapter_theme_id TEXT NOT NULL
    REFERENCES reviewed_theme_chapter(chapter_theme_id),
  to_chapter_theme_id TEXT NOT NULL
    REFERENCES reviewed_theme_chapter(chapter_theme_id),
  transition_label TEXT NOT NULL,
  explanation TEXT,
  strength_label TEXT,
  UNIQUE(revision_id, from_chapter_theme_id, to_chapter_theme_id)
);
```

### 7.11 Note table

```sql
CREATE TABLE reviewed_theme_note (
  note_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES reviewed_theme_revision(revision_id),
  chapter_theme_id TEXT REFERENCES reviewed_theme_chapter(chapter_theme_id),
  note_type TEXT NOT NULL CHECK(
    note_type IN (
      'METHOD',
      'DISPLAY_GUIDANCE',
      'FIELD_GUIDANCE',
      'STEP_SUMMARY',
      'LIMITATION',
      'CROSS_CHAPTER_CHAIN',
      'SOURCE',
      'OTHER'
    )
  ),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  display_order INTEGER NOT NULL CHECK(display_order > 0)
);
```

### 7.12 Optional directional relation table

Most correspondence text is shared and non-directional. If an explicitly directional member-to-member relation is required, it SHALL identify members by ID rather than physical side.

```sql
CREATE TABLE reviewed_theme_relation (
  relation_id TEXT PRIMARY KEY NOT NULL,
  theme_step_id TEXT NOT NULL REFERENCES reviewed_theme_step(theme_step_id),
  relation_type TEXT NOT NULL CHECK(
    relation_type IN (
      'PARALLEL',
      'COMPLEMENTARY',
      'CONTRAST',
      'REVERSE_MIRROR',
      'PARTIAL_SUPPORT',
      'NON_MATCH'
    )
  ),
  subject_member_id TEXT REFERENCES reviewed_theme_member(member_id),
  object_member_id TEXT REFERENCES reviewed_theme_member(member_id),
  description TEXT NOT NULL
);
```

For symmetric relations, `subject_member_id` and `object_member_id` SHOULD be null. UI text SHALL use member names, not “left” or “right”.

---

## 8. Stable identifiers

Identifiers SHALL NOT contain `left` or `right`.

Recommended deterministic forms:

```text
dataset:mark-2kings-1-16
revision:mark-2kings-1-16:1
member:mark-2kings-1-16:mark
member:mark-2kings-1-16:2kings
chapter-theme:mark-2kings-1-16:01
step:mark-2kings-1-16:01:004
step-member:mark-2kings-1-16:01:004:mark
step-member:mark-2kings-1-16:01:004:2kings
transition:mark-2kings-1-16:01:02
```

Equivalent source workbooks with member columns physically reversed SHALL produce the same semantic IDs and canonical content hash.

---

## 9. Import contract

### 9.1 Importer location

Recommended implementation root:

```text
scripts/reviewed-theme-chain/
```

Recommended files:

```text
importReviewedThemeChainWorkbook.ts
reviewedThemeChainSchema.sql
reviewedThemeChainWorkbookParser.ts
reviewedThemeChainCanonicalJson.ts
```

### 9.2 Input

The importer SHALL accept:

```text
--input <xlsx path>
--output <sqlite path>
--manifest <json path>
--dataset-code <stable code>
--revision-number <positive integer>
```

### 9.3 Frozen workbook authority map

Each Revision SHALL bind the exact source workbook bytes through `source_file_name` and SHA-256. Revision 1 and Revision 2 use `冻结开发版 Excel.xlsx`. Revision 3 uses `下载更新后的冻结开发版 Excel.xlsx`, SHA-256 `ea3c1f8bf8b73f3585aa7b420d1babbe0e2c231da2223be802feed44a7f9293f`. Different source bytes SHALL require a new Revision and SHALL NOT overwrite an existing Revision.

Workbook fields SHALL have the following non-overlapping authority:

- `01_主题总表` is authoritative for `theme_name`, public `common_question`, member summaries, chapter-level `research_status`, `theme_short_label`, and the transition-to-next text;
- `01_复核总表_正序去重` is authoritative for `compact_question`, member action chains, `boundary_counterevidence`, and an independent copy of chapter status used only for status consistency validation;
- chapter sheets `01_第1章` through `16_第16章` are authoritative for detailed rows, member references, member observations, correspondence, strength, anomaly, interpretation, and row type;
- `19_说明与字段` is authoritative for method, display guidance, field guidance, chapter limitations, cross-chapter-chain notes, and source notes;
- `00_映射关系` is preserved as source metadata and SHALL NOT become the theme-chain address engine.

Long and compact questions are intentional variants and SHALL NOT be compared for textual equality. `common_question` is the public overview question. `compact_question` is the reviewed-action-chain question used in compact and detail contexts.

Chapter status from `01_主题总表` and `01_复核总表_正序去重` SHALL normalize to the same value. A mismatch SHALL block publication. A detailed row whose type is `冻结` or `冻结候选` is a step row type and SHALL NOT override chapter-level research status.

A conflict exists only when two sources assigned authority for the same semantic field provide incompatible values, or when the two authoritative chapter-status columns normalize differently. Supporting sheets SHALL NOT silently overwrite authoritative fields.

#### 9.3.1 Chapter-sheet business row boundary

The importer SHALL NOT use an Excel table object's `ref` as the sole chapter-sheet row boundary. In the frozen workbook, some table ranges do not cover all populated business rows and some extend beyond them.

For each chapter sheet, the importer SHALL:

1. verify the exact ten-column header row;
2. scan from row 2 through the final row containing at least one business value;
3. ignore trailing rows that contain formatting but no business values;
4. import every populated business row in source order;
5. compare the discovered business range with every declared Excel table range;
6. emit `TABLE_RANGE_MISMATCH` when they differ;
7. retain the mismatch as import diagnostics without dropping valid business rows;
8. validate the final imported row count against an independent populated-row scan.

A `TABLE_RANGE_MISMATCH` alone SHALL NOT block publication when headers and populated business rows are otherwise unambiguous.

### 9.4 Member-column identity

The importer SHALL bind columns by semantic header, not physical position.

Example mapping:

```text
马可位置             -> member MARK / reference
马可观察             -> member MARK / observation
马可福音平行         -> member MARK / summary
马可正序动作链       -> member MARK / action_chain

王下位置             -> member SECOND_KINGS / reference
王下观察             -> member SECOND_KINGS / observation
列王纪下扣题         -> member SECOND_KINGS / summary
王下正序动作链       -> member SECOND_KINGS / action_chain
```

Reversing the physical Excel columns SHALL NOT reverse or duplicate stored member identity.

### 9.5 Row type normalization

The importer SHALL maintain an explicit mapping, including:

```text
基线       -> BASELINE
Step N     -> STEP with step_no=N
增强       -> ENHANCEMENT
反证       -> COUNTEREVIDENCE
推进       -> PROGRESSION
限制       -> LIMITATION
背景       -> BACKGROUND
冻结候选   -> FREEZE_CANDIDATE
冻结       -> FROZEN
```

Unknown row types SHALL block publication unless explicitly added to the importer contract.

### 9.6 Status normalization

Initial workbook labels SHALL map deterministically:

```text
初稿       -> DRAFT
待细化     -> NEEDS_REFINEMENT
候选       -> CANDIDATE
强候选     -> STRONG_CANDIDATE
冻结候选   -> FROZEN_CANDIDATE
冻结       -> FROZEN
```

Unknown status labels SHALL block publication. Chapter-level status SHALL come only from the two summary sheets. Detailed `FROZEN` and `FREEZE_CANDIDATE` rows SHALL remain step row types.

### 9.7 Strength preservation and normalization

`strength_label` SHALL preserve the exact workbook text, including qualified labels such as `极强接口`, `强问题域`, `强反向`, `增强证据`, `NON-MATCH`, and `证据不足`.

`strength_code` MAY provide a stable coarse category for filtering, limited to:

- `EXTREME`;
- `STRONG`;
- `MEDIUM_STRONG`;
- `PARTIAL_SUPPORT`;
- `NON_MATCH`;
- `INSUFFICIENT_EVIDENCE`;
- `UNCLASSIFIED`.

A qualified source label SHALL NOT be rejected merely because it is more specific than the coarse code. Normalization SHALL never overwrite `strength_label`.

### 9.8 Reference parsing

The importer SHALL:

1. retain the exact source reference text;
2. parse only supported deterministic forms;
3. create zero or more anchors;
4. classify unstructured scopes as `NARRATIVE_SCOPE` or `UNPARSEABLE`;
5. never infer missing chapter or verse values from observation prose;
6. report parse outcomes in the manifest.

### 9.9 Canonicalization

Canonical serialization SHALL be independent of:

- workbook column order;
- workbook style;
- row height and column width;
- left/right UI orientation;
- physical member-column placement.

Canonical member order SHALL use `canonical_order`.

### 9.10 Publication

The importer SHALL:

1. read and hash the source workbook;
2. parse into a Prepared representation;
3. validate the Prepared representation;
4. serialize canonical JSON and calculate its content hash;
5. create a temporary SQLite database;
6. enable foreign keys;
7. write all records in one transaction;
8. run integrity and foreign-key checks;
9. reopen through the production reader;
10. compare all expected Prepared records with reader output;
11. write the manifest;
12. publish by checked replacement only after all gates pass.

The input workbook SHALL remain unchanged.

---

## 10. Manifest contract

The manifest SHALL include at least:

```json
{
  "assetType": "BRM_REVIEWED_THEME_CHAIN",
  "schemaVersion": 3,
  "datasetCode": "MARK_2KINGS_01_16",
  "revisionNumber": 3,
  "currentRevisionNumber": 3,
  "currentRevisionId": "revision:mark-2kings-1-16:3",
  "revisionCount": 3,
  "publicationStatus": "PUBLISHED",
  "sourceLockStatus": "FROZEN_FOR_DEVELOPMENT",
  "sourceProvider": "AloudBibles",
  "sourceFileName": "下载更新后的冻结开发版 Excel.xlsx",
  "sourceFileSha256": "...",
  "preparedContentSha256": "...",
  "sqliteSha256": "...",
  "memberCount": 2,
  "chapterThemeCount": 16,
  "stepCount": 0,
  "stepMemberCount": 0,
  "anchorCount": 0,
  "transitionCount": 15,
  "noteCount": 0,
  "unparseableReferenceCount": 0,
  "generatedAt": "..."
}
```

Counts above are illustrative except where derived from validated input. The importer SHALL write actual counts.

---

## 11. Core and application contracts

### 11.1 Core types

Recommended location:

```text
src/core/reviewedThemeChain/
```

Core types SHALL remain orientation-neutral.

```ts
export interface ReviewedThemeDatasetSummary {
  readonly datasetId: string;
  readonly datasetCode: string;
  readonly title: string;
  readonly revisionId: string;
  readonly revisionNumber: number;
  readonly members: readonly ReviewedThemeMember[];
}

export interface ReviewedThemeMember {
  readonly memberId: string;
  readonly memberKey: string;
  readonly workCode?: string;
  readonly bookCode: string;
  readonly bookLabel: string;
  readonly canonicalOrder: number;
}

export interface ReviewedChapterTheme {
  readonly chapterThemeId: string;
  readonly sequenceNo: number;
  readonly themeName: string;
  readonly themeShortLabel: string;
  readonly commonQuestion: string;
  readonly boundaryCounterevidence?: string;
  readonly researchStatus: ReviewedThemeResearchStatus;
  readonly memberContent: readonly ReviewedChapterMemberContent[];
}
```

### 11.2 Read port

Recommended location:

```text
src/application/reviewedThemeChain/reviewedThemeChainReader.ts
```

```ts
export interface ReviewedThemeChainReader {
  listDatasets(): Promise<readonly ReviewedThemeDatasetSummary[]>;

  loadOverview(
    datasetId: string,
  ): Promise<ReviewedThemeChainOverview | null>;

  loadChapter(
    datasetId: string,
    sequenceNo: number,
  ): Promise<ReviewedChapterThemeDetail | null>;

  listNotes(
    datasetId: string,
    chapterThemeId?: string,
  ): Promise<readonly ReviewedThemeNote[]>;
}
```

No V1 write port SHALL be defined.

### 11.3 SQLite adapter

Recommended location:

```text
src/platform/sqlite/SqliteReviewedThemeChainReader.ts
```

The adapter SHALL:

- open asset bytes read-only;
- verify schema/application identity;
- validate member references;
- return all member content keyed by member ID;
- never project left/right;
- reject corrupt or inconsistent rows explicitly.

---

## 12. UI projection and Swap contract

### 12.1 Presentation state

Left/right assignment SHALL exist only in presentation state:

```ts
export interface ThemeChainPresentation {
  readonly leftMemberId: string;
  readonly rightMemberId: string;
  readonly selectedSequenceNo: number;
  readonly expandedStepIds: readonly string[];
}
```

### 12.2 Projection

The UI SHALL project one neutral chapter result into physical slots:

```ts
export interface ProjectedThemeChainChapter {
  readonly common: ReviewedChapterThemeCommon;
  readonly left: ReviewedChapterMemberContent;
  readonly right: ReviewedChapterMemberContent;
  readonly steps: readonly ProjectedThemeChainStep[];
}
```

`ProjectedThemeChainChapter` is a view model, not a persistence type.

### 12.3 Swap invariant

When the user activates Swap:

```text
before: leftMemberId=A, rightMemberId=B
after:  leftMemberId=B, rightMemberId=A
```

Swap SHALL NOT:

- write to SQLite;
- create a reversed dataset;
- create a reversed chapter theme;
- duplicate steps;
- alter relation direction;
- change research status;
- increment revision number;
- alter canonical order;
- alter source references;
- write History or Research merely because the view changed.

### 12.4 Directional text

Shared text SHALL prefer member names rather than physical positions.

Prohibited persisted wording:

```text
左侧补足右侧
右侧反衬左侧
```

Preferred persisted wording:

```text
列王纪下的夺位链与马可福音中不以自救保全身份的行动形成反向对照。
```

If display text must refer to location, the UI SHALL generate it at render time.

### 12.5 Multi-member extension

The persistence model SHALL permit more than two members. V1 UI may display two at a time. A future selector may project any two members without schema migration or research duplication.

---

## 13. UI information architecture

### 13.1 Entry

Add a read-only Theme Chain mode adjacent to existing comparison-oriented modes. Final placement SHALL follow the current product composition discovered during implementation.

The mode SHALL not be labeled Assessment.

### 13.2 Dataset header

Display:

- dataset title;
- revision number;
- publication state;
- current member pair;
- Swap control;
- research-status filter.

### 13.3 Overview

Render the ordered theme chain with one node per sequence position. Each node SHALL show:

- sequence/chapter number;
- short theme label;
- common question on selection or expansion;
- research status;
- transition to the next node when present.

Color may reinforce status but SHALL NOT be the only status indicator.

### 13.4 Chapter summary

The selected chapter SHALL display:

- theme name;
- common question;
- research status;
- both member summaries;
- both member action chains;
- boundary/counterevidence;
- transition to the next chapter.

Member content SHALL follow current orientation.

### 13.5 Detailed steps

Detailed rows SHALL render by type:

- `BASELINE`: chapter framing;
- `STEP`: numbered comparison step;
- `COUNTEREVIDENCE`: visible boundary card;
- `LIMITATION`: visible limitation card;
- `ENHANCEMENT`: optionally collapsible;
- `PROGRESSION`: transition card;
- `FREEZE_CANDIDATE`: candidate conclusion;
- `FROZEN`: final reviewed conclusion.

Each comparison step SHALL show:

- focus;
- member-specific reference and observation;
- shared correspondence;
- strength;
- anomaly;
- interpretation.

### 13.6 Scripture navigation

A parsed anchor may offer navigation into the corresponding physical scripture pane. Navigation SHALL use `member_id` to locate the current physical slot.

If the member is currently on the right, selecting its anchor SHALL navigate the right pane. After Swap, the same anchor SHALL navigate the left pane.

Unparseable and narrative-scope references SHALL remain visible but SHALL not create false precise navigation.

### 13.7 Public-preview filtering scope

V0.1 SHALL prioritize release-critical controls:

- select chapter 1–16;
- filter by chapter research status;
- open and close chapter detail;
- show or hide counterevidence and limitations;
- Swap the two members without persistence.

Advanced row-type combinations, strength multi-select, anomaly-only filtering, and full-field search are deferred. Their absence SHALL NOT block the public preview. The schema SHALL retain the underlying fields so later UI work does not require data loss or re-import.

---

## 14. Source workbook preservation rules

### 14.1 No destructive summarization

The import SHALL not replace detailed chapter rows with only the summary table.

### 14.2 No hidden negative evidence

Counterevidence, limitations, non-match records, partial support, and evidence insufficiency SHALL remain queryable and visible.

### 14.3 No forced symmetry

If one member has no direct corresponding observation for a shared row, its member content may be absent. The importer SHALL not generate filler text.

### 14.4 No interpretation promotion

An anomaly, tentative reading, or candidate explanation SHALL not be promoted to frozen status through normalization.

### 14.5 Source coordinates

Every chapter theme and step SHALL retain source sheet and source row. Supporting note records SHALL also retain source coordinates, either as dedicated fields or in audited import provenance.

---

## 15. Validation requirements

### 15.1 Schema gates

Publication SHALL require:

- SQLite integrity check passes;
- foreign-key check returns no rows;
- exactly one published revision selected by the manifest;
- member canonical order has no duplicates;
- every chapter theme references the same revision as its members;
- every chapter-member record references a member from the same revision;
- every step-member record references a member from the same revision;
- every anchor belongs to its step member;
- transition endpoints belong to the same revision.

### 15.2 Initial dataset gates

For the initial dataset, publication SHALL require:

- two expected members are present;
- sequence positions 1 through 16 are present and contiguous;
- each sequence position has chapter-member content for both members;
- each supported chapter sheet is imported;
- each normalized frozen or frozen-candidate row remains represented;
- every unparseable reference is counted and reported;
- the source workbook hash matches the authorized frozen-source hash before and after import;
- `source_lock_status` is `FROZEN_FOR_DEVELOPMENT`;
- chapter statuses in the two summary sheets normalize identically;
- all populated chapter-sheet business rows are imported regardless of Excel table range;
- every `TABLE_RANGE_MISMATCH` is reported;
- detailed `FROZEN` or `FREEZE_CANDIDATE` rows do not overwrite chapter research status;
- no source workbook cell is modified.

### 15.3 Orientation invariance test

Create a fixture with the member columns physically reversed. Import both fixtures.

The following SHALL match:

- dataset semantic ID;
- member semantic IDs;
- chapter-theme IDs;
- step IDs;
- step-member IDs;
- canonical Prepared JSON;
- Prepared content hash;
- normalized database query results.

Source-coordinate metadata may differ if physical column coordinates are retained separately; semantic content SHALL not differ.

### 15.4 Swap tests

UI tests SHALL prove:

1. initial orientation renders the correct member content;
2. Swap reverses member content in physical panes;
3. shared theme and shared step text remains unchanged;
4. directional relation identity remains unchanged;
5. scripture navigation follows the new physical slot;
6. no persistence method is called;
7. no History or Research write is emitted solely by Swap;
8. swapping twice restores the initial projection.

### 15.5 Corruption tests

The reader SHALL reject or explicitly report:

- unknown member reference;
- duplicate sequence number;
- duplicate canonical member order;
- chapter-member record from another revision;
- step-member record from another revision;
- transition across revisions;
- invalid research status;
- invalid row type;
- malformed JSON if extension metadata is later introduced.

---

## 16. Recommended implementation slices

### Slice A: specification and inventory

Deliver:

- repository/document inventory;
- authority-boundary report;
- finalized schema decision;
- authorized changed-file set.

No production code change is required in this slice.

### Slice B: importer and asset

Deliver:

- SQLite schema;
- workbook parser;
- Prepared model;
- canonical serialization;
- deterministic IDs;
- importer CLI;
- manifest;
- generated initial asset;
- importer and acceptance tests.

No UI change in this slice.

### Slice C: read model

Deliver:

- core types;
- application read port;
- SQLite reader;
- overview and chapter-detail service;
- corruption-handling tests.

No runtime write path.

### Slice D: overview UI

Deliver:

- Theme Chain entry;
- dataset header;
- status filters;
- ordered theme nodes;
- chapter summary;
- Swap projection.

### Slice E: detailed steps and navigation

Deliver:

- typed detail rows;
- counterevidence and limitation display;
- member-specific scripture navigation;
- orientation-aware physical-pane targeting;
- accessibility and responsive tests.

---

## 17. Authorized change boundaries

Before coding, the implementation Agent SHALL propose an exact changed-file set. Expected areas may include:

```text
scripts/reviewed-theme-chain/
assets/reviewed-theme-chain/mark-2kings-1-16/
src/core/reviewedThemeChain/
src/application/reviewedThemeChain/
src/platform/sqlite/SqliteReviewedThemeChainReader.ts
src/ui/...
tests/...
docs/architecture/BRM-REVIEWED-THEME-CHAIN-PERSISTENCE-UI-SPEC-V1.2.md
```

The Agent SHALL NOT modify without separate authorization:

```text
assets/fingerprint/**
src/core/fingerprint/**
current Assessment semantics
History persistence semantics
general Research mutation semantics
Scripture source assets
Bible package lifecycle
```

---

## 17A. Implemented Revision 3 and provenance contract

This section is normative and supersedes any earlier example in this document that depicts Revision 1 or Revision 2 as current, SQLite `user_version = 1`, manifest schema 1 or 2, or an absent source provider.

### 17A.1 Current production identity

The current production contract is:

- dataset code: `MARK_2KINGS_01_16`;
- current Revision: `revision:mark-2kings-1-16:3`;
- current Revision number: `3`;
- Revision count: `3`;
- current source file: `下载更新后的冻结开发版 Excel.xlsx`;
- current source SHA-256: `ea3c1f8bf8b73f3585aa7b420d1babbe0e2c231da2223be802feed44a7f9293f`;
- current source provider: `AloudBibles`;
- current importer version: `BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3`;
- current Prepared content SHA-256: `0821d7f5f5cdb76521c0cb6638c1253171d9a1545d7c77a3de7682d095e434af`;
- SQLite `application_id`: `1112691779`;
- SQLite `user_version`: `2`;
- manifest schema version: `3`;
- published SQLite SHA-256: `19fa3720e5f8f1a136f1ae01098c809143e26df83a780fdedddde2710f0465e6`;
- published manifest SHA-256: `e4232dbdc2f69942fa7e5139df5f897ef35889ba876cb5688e19eadd690dd571`.

The formal asset directory SHALL contain exactly the SQLite and manifest pair. Locks, temporary files, backups, inspection output and diff output SHALL remain outside the formal asset directory.

### 17A.2 Revision lineage

Revision lineage SHALL be preserved as follows:

| Revision | State | Parent | Supersedes | Source provider | Importer |
|---|---|---|---|---|---|
| 1 | `SUPERSEDED` | null | null | `AloudBibles` | `BRM_REVIEWED_THEME_CHAIN_IMPORTER_V1` |
| 2 | `SUPERSEDED` | Revision 1 | Revision 1 | `AloudBibles` | `BRM_REVIEWED_THEME_CHAIN_IMPORTER_V2` |
| 3 | `PUBLISHED` | Revision 2 | Revision 2 | `AloudBibles` | `BRM_REVIEWED_THEME_CHAIN_IMPORTER_V3` |

Revision 1 and Revision 2 research entities, historical content hashes and importer versions SHALL remain unchanged. Backfilling `source_provider` is authorized provenance migration and SHALL NOT recalculate their historical research content hashes. Revision 3 canonical metadata SHALL include `sourceProvider`; different provider provenance SHALL not silently produce `NO_OP`.

### 17A.3 SQLite schema version 2

`reviewed_theme_revision` SHALL contain:

```sql
source_provider TEXT NOT NULL
```

Schema 1 SHALL migrate to schema 2 only in an isolated candidate database. Migration SHALL:

1. add `source_provider` with the authorized default `AloudBibles`;
2. set `PRAGMA user_version = 2`;
3. preserve all old rows and historical content hashes;
4. pass `integrity_check` and `foreign_key_check`;
5. be repeat-safe;
6. never mutate the formal asset pair before candidate validation succeeds.

A reader SHALL reject a schema version other than 2.

### 17A.4 Manifest schema version 3

The manifest SHALL include top-level current-Revision provenance and a complete `revisions[]` lineage. At minimum:

```json
{
  "assetType": "BRM_REVIEWED_THEME_CHAIN",
  "schemaVersion": 3,
  "applicationId": 1112691779,
  "userVersion": 2,
  "datasetCode": "MARK_2KINGS_01_16",
  "revisionNumber": 3,
  "currentRevisionNumber": 3,
  "currentRevisionId": "revision:mark-2kings-1-16:3",
  "revisionCount": 3,
  "sourceProvider": "AloudBibles",
  "revisions": []
}
```

Every revision entry SHALL include `revisionId`, `revisionNumber`, lifecycle states, lineage, `sourceFileSha256`, `sourceProvider`, `importerVersion` and `preparedContentSha256`. `revisionCount` SHALL equal both `revisions.length` and the actual SQLite Revision count. The top-level provider SHALL equal the current revision entry provider.

### 17A.5 Provider consistency

The read-only runtime SHALL verify:

- every SQLite Revision has a valid non-empty provider;
- every manifest Revision entry has a valid provider;
- SQLite and manifest provider values match per Revision;
- top-level provider equals the current Revision provider;
- the provider is read from durable Revision data, not supplied as a presentation fallback.

A mismatch SHALL raise `THEME_CHAIN_SOURCE_PROVIDER_MISMATCH` or the equivalent explicit manifest/revision mismatch error. The UI MAY display one secondary line, `资料提供：<provider>`, but SHALL NOT label the provider as author, reviewer, developer, copyright holder or guarantor.

### 17A.6 Workbook and Revision 3 publication

Revision 3 SHALL contain 16 Chapters and 168 imported business rows. Populated and imported business-row counts SHALL be equal. Table metadata diagnostics SHALL not control the business-row boundary. Five current declared-table mismatches are retained as warnings without dropping rows.

The current Revision contains 2 Members, 16 Chapters, 32 Chapter Members, 168 Steps, 336 Step Members, 321 Anchors, 15 Transitions and 51 Notes. Reference-kind counts for Revision 3 are:

- `WHOLE_CHAPTER = 88`;
- `VERSE_RANGE = 184`;
- `NARRATIVE_SCOPE = 32`;
- `VERSE = 10`;
- `MULTI_RANGE = 19`;
- `NONE = 2`;
- `UNPARSEABLE = 1`.

These counts are acceptance identities for the current authorized workbook. A later authorized Revision MAY change them, but SHALL do so through a new Revision and an explicit semantic diff.

### 17A.7 Semantic difference report

Before publication of a new Revision, the importer SHALL produce a semantic difference summary against the current published Revision. It SHALL distinguish:

- theme name;
- long and compact questions;
- chapter research status;
- member summary and action chain;
- Step additions, deletions and modifications;
- reference changes;
- chapter-note changes;
- global-note changes.

Step matching SHALL use normalized row type, explicit Step number and same-type occurrence. Revision-specific IDs and source coordinates SHALL not be semantic matching keys.

### 17A.8 Checked publication and exclusive import lock

The Node importer remains the only formal publication authority. It SHALL:

1. acquire an exclusive import lock;
2. validate the existing SQLite/manifest pair;
3. verify expected original hashes before replacement;
4. write and sync candidate files exclusively;
5. preserve backups during checked replacement;
6. install SQLite and manifest as one recoverable pair;
7. verify exact candidate and installed hashes;
8. run production Reader verification after publication;
9. restore the prior pair on failure;
10. surface recovery failure explicitly and retain backups for manual recovery;
11. remove locks, temporary files and backups after successful completion.

An exact rerun with the same source bytes, provider, importer and Revision SHALL return `NO_OP` and preserve exact formal asset bytes. A changed provider, content hash, source hash or importer identity under the same Revision number SHALL be a conflict, not `NO_OP`.

### 17A.9 Read-only browser boundary

The browser and public UI SHALL remain read-only. Browser code SHALL NOT:

- parse the formal Excel workbook;
- invoke the Node importer;
- write SQLite or manifest assets;
- publish a Revision;
- persist provider edits;
- implement an Excel paste/editor workflow under this specification.

A future Excel-text candidate preview or update-package workflow requires separate authorization. Formal publication SHALL remain a controlled Node operation unless a separately approved mutation transport is implemented.

### 17A.10 Public UI behavior

The Theme Chain UI SHALL show the current Revision only. It MAY expose the Revision number, publication state and one `资料提供` line. Provider presentation is secondary metadata and SHALL not be repeated on every Chapter card. Theme Chain Swap and all other presentation controls remain session-only and SHALL not write History, Research, SQLite, manifest, local storage or IndexedDB.

---

## 18. Acceptance criteria

### AC1: single stored dataset

Given one reviewed Mark/2 Kings dataset, when either scripture is placed on the left, the system SHALL use the same dataset and SHALL NOT require a reversed duplicate.

### AC2: orientation-neutral schema

No durable research table or core domain entity SHALL use left/right identity fields.

### AC3: reversible projection

Swapping members SHALL exchange their summaries, action chains, references, observations, and scripture-navigation targets while shared theme content remains fixed.

### AC4: no Swap persistence

Swap SHALL produce no database, History, Research, Fingerprint, or Assessment mutation.

### AC5: deterministic import

Identical input bytes and importer version SHALL produce identical Prepared content and asset identity.

### AC6: column-order invariance

Physically reversing member columns in an equivalent workbook SHALL not create different semantic research records.

### AC7: complete negative evidence

Counterevidence, limitation, non-match, partial-support, and evidence-insufficiency rows SHALL remain stored and visible.

### AC8: source traceability

Every chapter theme and detailed step SHALL be traceable to the source workbook, sheet, and row.

### AC9: read-only application boundary

The production application SHALL read the published asset without exposing a V1 write port.

### AC10: scripture navigation after Swap

A member anchor SHALL navigate whichever physical scripture pane currently displays that member.

### AC11: independent lifecycle

Updating or replacing the reviewed theme-chain asset SHALL not alter Scripture, Fingerprint, Assessment, History, or general Research records.

### AC12: future member extension

Adding a third dataset member SHALL require new member and member-content rows, not new schema columns.

### AC13: frozen source is not frozen research

A revision imported from a development-frozen workbook SHALL preserve each chapter's authored research status and SHALL NOT promote all chapters to `FROZEN`.

### AC14: complete chapter-row import

Every populated business row in chapter sheets 1–16 SHALL be imported even when the worksheet's Excel table range is shorter or longer than the populated business range.

### AC15: long and compact questions coexist

The public overview question and compact reviewed question SHALL be stored as separate fields and SHALL NOT produce a source conflict merely because their wording differs.

### AC16: source-byte identity

Every Revision SHALL be bound to its exact source-file SHA-256. Different source bytes SHALL require a new Revision and SHALL NOT silently overwrite an existing Revision.

### AC17: source-provider provenance

Every Revision SHALL contain a normalized, non-empty `source_provider`. The default is `AloudBibles`. SQLite, manifest, Reader and current UI metadata SHALL agree on the current provider.

### AC18: schema and manifest migration

The formal asset SHALL use SQLite `user_version = 2` and manifest schema 3. Migration from the authorized schema-1 asset SHALL preserve all historical research rows and content hashes.

### AC19: Revision 3 publication

Revision 3 SHALL be current, published, parented by Revision 2, and based on `下载更新后的冻结开发版 Excel.xlsx`. Revision 1 and Revision 2 SHALL remain durable and superseded.

### AC20: checked pair publication

Formal publication SHALL use an exclusive import lock and recoverable checked replacement of SQLite and manifest as a pair. An exact rerun SHALL be a byte-preserving `NO_OP`.

---

## 19. Definition of done

The implementation is complete only when:

1. the documentation preflight is recorded;
2. authority conflicts have been resolved or explicitly blocked;
3. the importer deterministically converts the source workbook;
4. the published SQLite and manifest are generated;
5. the original workbook remains unchanged;
6. integrity, foreign keys, content identity, and reader parity pass;
7. the read-only repository exposes overview and chapter detail;
8. the UI displays all 16 themes and detailed rows;
9. Swap uses the same records and performs no persistence;
10. member-specific scripture navigation remains correct after Swap;
11. counterevidence and limitations remain visible;
12. all authorized tests pass;
13. the exact changed-file set is reported;
14. relevant protected asset hashes remain unchanged;
15. the implementation report states explicitly that Assessment and Fingerprint were not used to generate or overwrite this research.

---

## 20. Implementation report requirements

The Agent SHALL report:

- baseline commit;
- final commit;
- inventoried architecture documents;
- documents treated as governing authority;
- changed files;
- generated asset and manifest paths;
- source workbook SHA-256;
- Prepared content SHA-256;
- SQLite SHA-256;
- table counts;
- source lock status;
- chapter status consistency result;
- table-range mismatch count;
- populated-row-to-imported-row parity result;
- unparseable-reference count;
- test commands and outcomes;
- orientation-invariance result;
- Swap no-write result;
- protected asset hashes before and after;
- explicit declaration that no reversed duplicate dataset was created;
- explicit declaration that Assessment and Fingerprint semantics were not modified.

---

## 21. Final architectural rule

The durable concept is:

```text
Reviewed Dataset
  ├── Revision
  ├── Member: Mark
  ├── Member: 2 Kings
  ├── Shared Chapter Themes
  │     └── Member-specific Chapter Content
  ├── Shared Comparison Steps
  │     └── Member-specific Step Content
  ├── Transitions
  └── Notes
```

The UI concept is:

```text
member A -> current left physical slot
member B -> current right physical slot
```

After Swap:

```text
member B -> current left physical slot
member A -> current right physical slot
```

Research records, status, revision, relations, provenance, and content remain unchanged.

For revision 1, the source workbook is development-frozen, while chapter research maturity remains exactly as authored in the workbook.


---

## 22. V1.2 implementation status and governing authority

This V1.2 document is the single governing specification for the reviewed Theme Chain asset and UI contract as implemented through commit `27a2437286dead444c0271e9d186cd36df692f2a`.

V1 and V1.1 remain historical architecture records. Agents SHALL NOT combine their obsolete schema, manifest, source-workbook or current-Revision examples with V1.2. Where wording in an inherited section conflicts with Section 17A or this status section, Section 17A and the explicit V1.2 current production identities govern.

Implemented and validated capabilities include:

- deterministic workbook inspection and Prepared-model construction;
- orientation-neutral member persistence;
- three durable Revisions with current Revision 3;
- Revision-level `source_provider` provenance;
- SQLite schema 2 and manifest schema 3;
- semantic difference reporting;
- checked pair publication with exclusive lock and restoration;
- exact `NO_OP` verification;
- read-only Core, Application, SQLite and browser runtime;
- current-Revision overview and chapter detail;
- one read-only provider line in the Theme Chain UI;
- no Writer Port, browser publication, Excel paste editor, ValueScan integration or Assessment integration.

The next product work SHOULD prioritize the public Theme Chain presentation and release. Excel-text candidate preview, update-package export and any trusted local mutation transport remain deferred and require separately bounded specifications.
