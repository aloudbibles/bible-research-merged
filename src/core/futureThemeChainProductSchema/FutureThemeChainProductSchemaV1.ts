export const FUTURE_THEME_CHAIN_PRODUCT_FORMAT = "BRMFutureThemeChainProductSQLite";
export const FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_VERSION = 1;
export const FUTURE_THEME_CHAIN_PRODUCT_APPLICATION_ID = 0x42544643;
export const FUTURE_THEME_CHAIN_PRODUCT_USER_VERSION = 1;

export const FUTURE_THEME_CHAIN_PRODUCT_TABLES = Object.freeze([
  "future_theme_formula",
  "future_theme_dataset",
  "future_theme_revision",
  "future_theme_member",
  "future_theme_chapter_member",
  "future_theme_chapter",
  "future_theme_step",
  "future_theme_step_member",
  "future_theme_anchor",
  "future_theme_transition",
  "future_theme_note",
  "future_theme_package_metadata",
] as const);

export const FUTURE_THEME_CHAIN_PRODUCT_INDEXES = Object.freeze([
  "idx_future_theme_member_revision_order",
  "idx_future_theme_chapter_revision_order",
  "idx_future_theme_step_chapter_order",
  "idx_future_theme_step_member_step",
  "idx_future_theme_anchor_step_order",
  "idx_future_theme_transition_revision",
  "idx_future_theme_note_revision_scope",
] as const);

export const FUTURE_THEME_CHAIN_PRODUCT_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE future_theme_formula (
  formula_id TEXT PRIMARY KEY NOT NULL,
  expression TEXT NOT NULL CHECK(expression IN ('n+644', 'n+737')),
  title TEXT,
  summary TEXT,
  formula_specific_json TEXT,
  expression_specific_json TEXT,
  CHECK(
    (formula_id = 'formula-translation-n-plus-644' AND expression = 'n+644') OR
    (formula_id = 'formula-translation-n-plus-737' AND expression = 'n+737')
  )
);

CREATE TABLE future_theme_dataset (
  dataset_id TEXT PRIMARY KEY NOT NULL,
  formula_id TEXT NOT NULL,
  dataset_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  dataset_specific_json TEXT,
  UNIQUE(dataset_id, formula_id),
  FOREIGN KEY(formula_id) REFERENCES future_theme_formula(formula_id)
);

CREATE TABLE future_theme_revision (
  revision_id TEXT PRIMARY KEY NOT NULL,
  dataset_id TEXT NOT NULL,
  revision_number INTEGER NOT NULL CHECK(revision_number > 0),
  parent_revision_id TEXT,
  supersedes_revision_id TEXT,
  publication_status TEXT NOT NULL CHECK(publication_status IN ('PUBLISHED', 'SUPERSEDED')),
  change_summary TEXT,
  revision_specific_json TEXT,
  UNIQUE(dataset_id, revision_number),
  UNIQUE(revision_id, dataset_id),
  FOREIGN KEY(dataset_id) REFERENCES future_theme_dataset(dataset_id),
  FOREIGN KEY(parent_revision_id, dataset_id)
    REFERENCES future_theme_revision(revision_id, dataset_id),
  FOREIGN KEY(supersedes_revision_id, dataset_id)
    REFERENCES future_theme_revision(revision_id, dataset_id)
);

CREATE TABLE future_theme_member (
  member_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  parent_dataset_id TEXT NOT NULL,
  member_key TEXT NOT NULL,
  work_code TEXT NOT NULL,
  book_code TEXT NOT NULL,
  book_label TEXT NOT NULL,
  start_chapter INTEGER NOT NULL CHECK(start_chapter > 0),
  end_chapter INTEGER NOT NULL CHECK(end_chapter >= start_chapter),
  canonical_order INTEGER NOT NULL CHECK(canonical_order > 0),
  member_specific_json TEXT,
  UNIQUE(revision_id, member_key),
  UNIQUE(revision_id, canonical_order),
  UNIQUE(member_id, revision_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(parent_dataset_id) REFERENCES future_theme_dataset(dataset_id)
);

CREATE TABLE future_theme_chapter_member (
  chapter_member_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  chapter_theme_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  chapter_number INTEGER NOT NULL CHECK(chapter_number > 0),
  summary TEXT NOT NULL,
  action_chain TEXT,
  member_specific_json TEXT,
  UNIQUE(chapter_theme_id, member_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id),
  FOREIGN KEY(member_id, revision_id)
    REFERENCES future_theme_member(member_id, revision_id)
);

CREATE TABLE future_theme_chapter (
  chapter_theme_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  sequence_no INTEGER NOT NULL CHECK(sequence_no > 0),
  parent_chapter_theme_id TEXT,
  theme_name TEXT NOT NULL,
  theme_short_label TEXT NOT NULL,
  common_question TEXT NOT NULL,
  compact_question TEXT,
  boundary_counterevidence TEXT,
  research_status TEXT NOT NULL CHECK(research_status IN ('DRAFT', 'NEEDS_REFINEMENT', 'CANDIDATE', 'STRONG_CANDIDATE', 'FROZEN_CANDIDATE', 'FROZEN')),
  research_confidence TEXT NOT NULL CHECK(research_confidence IN ('HIGH', 'MODERATE', 'LOW', 'UNCLASSIFIED')),
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  chapter_specific_json TEXT,
  UNIQUE(revision_id, sequence_no),
  UNIQUE(revision_id, display_order),
  UNIQUE(chapter_theme_id, revision_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(parent_chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id)
);

CREATE TABLE future_theme_step (
  theme_step_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  chapter_theme_id TEXT NOT NULL,
  step_no INTEGER CHECK(step_no IS NULL OR step_no > 0),
  focus TEXT NOT NULL,
  correspondence TEXT,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  step_specific_json TEXT,
  UNIQUE(chapter_theme_id, display_order),
  UNIQUE(theme_step_id, revision_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id)
);

CREATE TABLE future_theme_step_member (
  step_member_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  theme_step_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  source_reference TEXT,
  observation TEXT,
  reference_kind TEXT NOT NULL CHECK(reference_kind IN ('VERSE', 'VERSE_RANGE', 'MULTI_RANGE', 'WHOLE_CHAPTER', 'NARRATIVE_SCOPE', 'NONE')),
  member_specific_json TEXT,
  UNIQUE(theme_step_id, member_id),
  UNIQUE(step_member_id, revision_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(theme_step_id, revision_id)
    REFERENCES future_theme_step(theme_step_id, revision_id),
  FOREIGN KEY(member_id, revision_id)
    REFERENCES future_theme_member(member_id, revision_id)
);

CREATE TABLE future_theme_anchor (
  anchor_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  step_member_id TEXT NOT NULL,
  anchor_order INTEGER NOT NULL CHECK(anchor_order > 0),
  work_code TEXT NOT NULL,
  book_code TEXT NOT NULL,
  start_chapter INTEGER NOT NULL CHECK(start_chapter > 0),
  start_verse INTEGER CHECK(start_verse IS NULL OR start_verse > 0),
  end_chapter INTEGER NOT NULL CHECK(end_chapter >= start_chapter),
  end_verse INTEGER CHECK(
    end_verse IS NULL OR
    (end_verse > 0 AND (
      start_chapter < end_chapter OR
      start_verse IS NULL OR
      end_verse >= start_verse
    ))
  ),
  source_reference TEXT NOT NULL,
  anchor_specific_json TEXT,
  UNIQUE(step_member_id, anchor_order),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(step_member_id, revision_id)
    REFERENCES future_theme_step_member(step_member_id, revision_id)
);

CREATE TABLE future_theme_transition (
  transition_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  from_chapter_theme_id TEXT NOT NULL,
  to_chapter_theme_id TEXT NOT NULL,
  transition_label TEXT NOT NULL,
  explanation TEXT,
  strength_label TEXT,
  transition_specific_json TEXT,
  UNIQUE(revision_id, from_chapter_theme_id, to_chapter_theme_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(from_chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id),
  FOREIGN KEY(to_chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id)
);

CREATE TABLE future_theme_note (
  note_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  chapter_theme_id TEXT,
  note_type TEXT NOT NULL CHECK(note_type IN ('METHOD', 'DISPLAY_GUIDANCE', 'FIELD_GUIDANCE', 'STEP_SUMMARY', 'LIMITATION', 'CROSS_CHAPTER_CHAIN', 'SOURCE', 'OTHER')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  note_specific_json TEXT,
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id)
);

CREATE TABLE future_theme_package_metadata (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE INDEX idx_future_theme_member_revision_order
  ON future_theme_member(revision_id, canonical_order, member_id);
CREATE INDEX idx_future_theme_chapter_revision_order
  ON future_theme_chapter(revision_id, sequence_no, display_order, chapter_theme_id);
CREATE INDEX idx_future_theme_step_chapter_order
  ON future_theme_step(chapter_theme_id, display_order, theme_step_id);
CREATE INDEX idx_future_theme_step_member_step
  ON future_theme_step_member(theme_step_id, member_id, step_member_id);
CREATE INDEX idx_future_theme_anchor_step_order
  ON future_theme_anchor(step_member_id, anchor_order, anchor_id);
CREATE INDEX idx_future_theme_transition_revision
  ON future_theme_transition(revision_id, transition_id);
CREATE INDEX idx_future_theme_note_revision_scope
  ON future_theme_note(revision_id, chapter_theme_id, display_order, note_id);
`;
