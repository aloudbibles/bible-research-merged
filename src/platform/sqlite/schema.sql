PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS works (
  storage_id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS books (
  storage_id TEXT PRIMARY KEY,
  work_id TEXT NOT NULL REFERENCES works(work_id),
  book_number INTEGER NOT NULL,
  osis_id TEXT NOT NULL,
  title TEXT NOT NULL,
  abbreviation TEXT NOT NULL,
  chapter_count INTEGER NOT NULL,
  first_absolute_chapter INTEGER NOT NULL,
  last_absolute_chapter INTEGER NOT NULL,
  UNIQUE (work_id, book_number),
  UNIQUE (work_id, osis_id)
);

CREATE TABLE IF NOT EXISTS chapters (
  storage_id TEXT PRIMARY KEY,
  book_storage_id TEXT NOT NULL REFERENCES books(storage_id),
  book_number INTEGER NOT NULL,
  chapter_number INTEGER NOT NULL,
  absolute_chapter_number INTEGER NOT NULL,
  section_count INTEGER NOT NULL,
  verse_count INTEGER NOT NULL,
  UNIQUE (book_storage_id, chapter_number)
);

CREATE TABLE IF NOT EXISTS sections (
  storage_id TEXT PRIMARY KEY,
  chapter_storage_id TEXT NOT NULL REFERENCES chapters(storage_id),
  section_number INTEGER NOT NULL,
  title TEXT,
  start_verse_number INTEGER NOT NULL,
  end_verse_number INTEGER NOT NULL,
  UNIQUE (chapter_storage_id, section_number)
);

CREATE TABLE IF NOT EXISTS verses (
  storage_id TEXT PRIMARY KEY,
  chapter_storage_id TEXT NOT NULL REFERENCES chapters(storage_id),
  verse_number INTEGER NOT NULL,
  text TEXT NOT NULL,
  UNIQUE (chapter_storage_id, verse_number)
);

CREATE TABLE IF NOT EXISTS research_runs (
  storage_id TEXT PRIMARY KEY,
  run_kind TEXT NOT NULL CHECK (run_kind IN ('comparison', 'blind')),
  status TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS observations (
  storage_id TEXT PRIMARY KEY,
  run_storage_id TEXT REFERENCES research_runs(storage_id),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS evidence (
  storage_id TEXT PRIMARY KEY,
  observation_storage_id TEXT NOT NULL REFERENCES observations(storage_id),
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mappings (
  storage_id TEXT PRIMARY KEY,
  run_storage_id TEXT REFERENCES research_runs(storage_id),
  source_reference TEXT NOT NULL,
  target_reference TEXT NOT NULL,
  status TEXT NOT NULL
);
