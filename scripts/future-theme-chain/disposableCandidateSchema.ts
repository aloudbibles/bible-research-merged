/// <reference types="node" />

export const FUTURE_THEME_CHAIN_CANDIDATE_APPLICATION_ID = 0x42544432;
export const FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_VERSION = 1;

export const FUTURE_THEME_CHAIN_CANDIDATE_SCHEMA_SQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE candidate_manifest (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE future_theme_formula (
  formula_id TEXT PRIMARY KEY NOT NULL,
  expression TEXT NOT NULL CHECK(expression IN ('n+644', 'n+737')),
  title TEXT,
  summary TEXT,
  formula_specific_json TEXT NOT NULL,
  expression_specific_json TEXT NOT NULL
);

CREATE TABLE future_theme_dataset (
  dataset_id TEXT PRIMARY KEY NOT NULL,
  formula_id TEXT NOT NULL REFERENCES future_theme_formula(formula_id),
  dataset_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  dataset_specific_json TEXT NOT NULL,
  UNIQUE(dataset_id, formula_id)
);

CREATE TABLE future_theme_revision (
  revision_id TEXT PRIMARY KEY NOT NULL,
  dataset_id TEXT NOT NULL,
  revision_number INTEGER NOT NULL CHECK(revision_number > 0),
  parent_revision_id TEXT,
  supersedes_revision_id TEXT,
  publication_status TEXT CHECK(publication_status IN ('DRAFT', 'PUBLISHED', 'SUPERSEDED')),
  change_summary TEXT,
  revision_specific_json TEXT NOT NULL,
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
  revision_id TEXT NOT NULL REFERENCES future_theme_revision(revision_id),
  member_key TEXT NOT NULL,
  work_code TEXT NOT NULL,
  book_code TEXT NOT NULL,
  book_label TEXT NOT NULL,
  start_chapter INTEGER NOT NULL CHECK(start_chapter > 0),
  end_chapter INTEGER NOT NULL CHECK(end_chapter >= start_chapter),
  canonical_order INTEGER NOT NULL CHECK(canonical_order > 0),
  member_specific_json TEXT NOT NULL,
  UNIQUE(revision_id, member_key),
  UNIQUE(revision_id, canonical_order),
  UNIQUE(member_id, revision_id)
);

CREATE TABLE future_theme_chapter (
  chapter_theme_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES future_theme_revision(revision_id),
  sequence_no INTEGER NOT NULL CHECK(sequence_no > 0),
  parent_chapter_theme_id TEXT,
  theme_name TEXT NOT NULL,
  theme_short_label TEXT NOT NULL,
  common_question TEXT NOT NULL,
  compact_question TEXT,
  boundary_counterevidence TEXT,
  research_status TEXT NOT NULL,
  research_confidence TEXT NOT NULL,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  chapter_specific_json TEXT NOT NULL,
  UNIQUE(revision_id, sequence_no),
  UNIQUE(revision_id, display_order),
  UNIQUE(chapter_theme_id, revision_id),
  FOREIGN KEY(parent_chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id)
);

CREATE TABLE future_theme_chapter_member (
  chapter_member_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  chapter_theme_id TEXT NOT NULL,
  member_id TEXT NOT NULL,
  chapter_number INTEGER NOT NULL CHECK(chapter_number > 0),
  summary TEXT NOT NULL,
  action_chain TEXT,
  member_specific_json TEXT NOT NULL,
  UNIQUE(chapter_theme_id, member_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id),
  FOREIGN KEY(member_id, revision_id)
    REFERENCES future_theme_member(member_id, revision_id)
);

CREATE TABLE future_theme_step (
  theme_step_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL,
  chapter_theme_id TEXT NOT NULL,
  step_no INTEGER,
  focus TEXT NOT NULL,
  correspondence TEXT,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  step_specific_json TEXT NOT NULL,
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
  reference_kind TEXT NOT NULL,
  member_specific_json TEXT NOT NULL,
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
  start_verse INTEGER,
  end_chapter INTEGER NOT NULL CHECK(end_chapter > 0),
  end_verse INTEGER,
  source_reference TEXT NOT NULL,
  anchor_specific_json TEXT NOT NULL,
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
  transition_specific_json TEXT NOT NULL,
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
  note_type TEXT NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  note_specific_json TEXT NOT NULL,
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id),
  FOREIGN KEY(chapter_theme_id, revision_id)
    REFERENCES future_theme_chapter(chapter_theme_id, revision_id)
);

CREATE TABLE future_theme_research_metadata (
  scope TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  revision_id TEXT,
  metadata_json TEXT NOT NULL,
  PRIMARY KEY(scope, entity_id),
  FOREIGN KEY(revision_id) REFERENCES future_theme_revision(revision_id)
);
`;
