PRAGMA foreign_keys = ON;

CREATE TABLE reviewed_theme_dataset (
  dataset_id TEXT PRIMARY KEY NOT NULL,
  dataset_code TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL
);

CREATE TABLE reviewed_theme_revision (
  revision_id TEXT PRIMARY KEY NOT NULL,
  dataset_id TEXT NOT NULL REFERENCES reviewed_theme_dataset(dataset_id),
  revision_number INTEGER NOT NULL CHECK(revision_number > 0),
  parent_revision_id TEXT,
  supersedes_revision_id TEXT,
  publication_status TEXT NOT NULL CHECK(publication_status IN ('DRAFT', 'PUBLISHED', 'SUPERSEDED')),
  source_lock_status TEXT NOT NULL CHECK(source_lock_status IN ('WORKING', 'FROZEN_FOR_DEVELOPMENT', 'SUPERSEDED')),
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

CREATE TABLE reviewed_theme_chapter (
  chapter_theme_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES reviewed_theme_revision(revision_id),
  sequence_no INTEGER NOT NULL CHECK(sequence_no > 0),
  theme_name TEXT NOT NULL,
  theme_short_label TEXT NOT NULL,
  common_question TEXT NOT NULL,
  compact_question TEXT,
  boundary_counterevidence TEXT,
  research_status TEXT NOT NULL CHECK(research_status IN ('DRAFT', 'NEEDS_REFINEMENT', 'CANDIDATE', 'STRONG_CANDIDATE', 'FROZEN_CANDIDATE', 'FROZEN')),
  research_confidence TEXT NOT NULL DEFAULT 'UNCLASSIFIED' CHECK(research_confidence IN ('HIGH', 'MODERATE', 'LOW', 'UNCLASSIFIED')),
  research_provenance_json TEXT,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  source_sheet TEXT NOT NULL,
  source_row INTEGER NOT NULL CHECK(source_row > 0),
  UNIQUE(revision_id, sequence_no),
  UNIQUE(revision_id, display_order)
);

CREATE TABLE reviewed_theme_chapter_member (
  chapter_member_id TEXT PRIMARY KEY NOT NULL,
  chapter_theme_id TEXT NOT NULL REFERENCES reviewed_theme_chapter(chapter_theme_id),
  member_id TEXT NOT NULL REFERENCES reviewed_theme_member(member_id),
  chapter_number INTEGER NOT NULL CHECK(chapter_number > 0),
  summary TEXT NOT NULL,
  action_chain TEXT,
  UNIQUE(chapter_theme_id, member_id)
);

CREATE TABLE reviewed_theme_step (
  theme_step_id TEXT PRIMARY KEY NOT NULL,
  chapter_theme_id TEXT NOT NULL REFERENCES reviewed_theme_chapter(chapter_theme_id),
  row_type TEXT NOT NULL CHECK(row_type IN ('BASELINE', 'STEP', 'ENHANCEMENT', 'COUNTEREVIDENCE', 'PROGRESSION', 'LIMITATION', 'BACKGROUND', 'FREEZE_CANDIDATE', 'FROZEN')),
  source_row_type TEXT NOT NULL,
  step_no INTEGER,
  focus TEXT NOT NULL,
  correspondence TEXT,
  strength_code TEXT,
  strength_label TEXT,
  evidence_strength TEXT NOT NULL DEFAULT 'UNCLASSIFIED' CHECK(evidence_strength IN ('EXTREME', 'STRONG', 'MEDIUM_STRONG', 'MODERATE', 'WEAK', 'UNCLASSIFIED')),
  support_assessment TEXT NOT NULL DEFAULT 'UNCLASSIFIED' CHECK(support_assessment IN ('SUPPORTED', 'PARTIAL_SUPPORT', 'CONFLICT', 'INSUFFICIENT_EVIDENCE', 'NON_MATCH', 'UNCLASSIFIED')),
  research_provenance_json TEXT,
  anomaly TEXT,
  interpretation TEXT,
  display_order INTEGER NOT NULL CHECK(display_order > 0),
  source_sheet TEXT NOT NULL,
  source_row INTEGER CHECK(source_row IS NULL OR source_row > 0),
  UNIQUE(chapter_theme_id, display_order)
);

CREATE TABLE reviewed_theme_step_member (
  step_member_id TEXT PRIMARY KEY NOT NULL,
  theme_step_id TEXT NOT NULL REFERENCES reviewed_theme_step(theme_step_id),
  member_id TEXT NOT NULL REFERENCES reviewed_theme_member(member_id),
  source_reference TEXT,
  observation TEXT,
  reference_kind TEXT NOT NULL CHECK(reference_kind IN ('VERSE', 'VERSE_RANGE', 'MULTI_RANGE', 'WHOLE_CHAPTER', 'NARRATIVE_SCOPE', 'NONE', 'UNPARSEABLE')),
  UNIQUE(theme_step_id, member_id)
);

CREATE TABLE reviewed_theme_anchor (
  anchor_id TEXT PRIMARY KEY NOT NULL,
  step_member_id TEXT NOT NULL REFERENCES reviewed_theme_step_member(step_member_id),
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

CREATE TABLE reviewed_theme_transition (
  transition_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES reviewed_theme_revision(revision_id),
  from_chapter_theme_id TEXT NOT NULL REFERENCES reviewed_theme_chapter(chapter_theme_id),
  to_chapter_theme_id TEXT NOT NULL REFERENCES reviewed_theme_chapter(chapter_theme_id),
  transition_label TEXT NOT NULL,
  explanation TEXT,
  strength_label TEXT,
  UNIQUE(revision_id, from_chapter_theme_id, to_chapter_theme_id)
);

CREATE TABLE reviewed_theme_note (
  note_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES reviewed_theme_revision(revision_id),
  chapter_theme_id TEXT REFERENCES reviewed_theme_chapter(chapter_theme_id),
  note_type TEXT NOT NULL CHECK(note_type IN ('METHOD', 'DISPLAY_GUIDANCE', 'FIELD_GUIDANCE', 'STEP_SUMMARY', 'LIMITATION', 'CROSS_CHAPTER_CHAIN', 'SOURCE', 'OTHER')),
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  display_order INTEGER NOT NULL CHECK(display_order > 0)
);
