CREATE TABLE passage (
  passage_id TEXT PRIMARY KEY NOT NULL,
  book_code TEXT NOT NULL CHECK(length(trim(book_code)) > 0),
  start_chapter INTEGER NOT NULL CHECK(start_chapter > 0 AND typeof(start_chapter) = 'integer'),
  start_verse INTEGER NOT NULL CHECK(start_verse > 0 AND typeof(start_verse) = 'integer'),
  end_chapter INTEGER NOT NULL CHECK(end_chapter > 0 AND typeof(end_chapter) = 'integer'),
  end_verse INTEGER NOT NULL CHECK(end_verse > 0 AND typeof(end_verse) = 'integer'),
  canonical_label TEXT NOT NULL CHECK(length(trim(canonical_label)) > 0),
  created_at TEXT NOT NULL,
  CHECK(end_chapter > start_chapter OR (end_chapter = start_chapter AND end_verse >= start_verse)),
  UNIQUE(book_code, start_chapter, start_verse, end_chapter, end_verse)
);

CREATE TABLE textual_witness_ref (
  witness_ref_id TEXT PRIMARY KEY NOT NULL,
  passage_id TEXT NOT NULL REFERENCES passage(passage_id),
  work_code TEXT NOT NULL CHECK(length(trim(work_code)) > 0),
  language_code TEXT NOT NULL CHECK(length(trim(language_code)) > 0),
  source_version TEXT,
  content_hash TEXT,
  created_at TEXT NOT NULL
);
CREATE UNIQUE INDEX witness_identity ON textual_witness_ref (
  passage_id, work_code, language_code,
  (source_version IS NULL), coalesce(source_version, ''),
  (content_hash IS NULL), coalesce(content_hash, '')
);

CREATE TABLE vocabulary_snapshot (
  snapshot_id TEXT PRIMARY KEY NOT NULL,
  snapshot_code TEXT NOT NULL,
  snapshot_version TEXT NOT NULL,
  status TEXT NOT NULL CHECK(status = 'FROZEN'),
  definition_json TEXT NOT NULL CHECK(json_valid(definition_json)),
  content_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(snapshot_code, snapshot_version, content_hash)
);

CREATE TABLE fingerprint_artifact (
  artifact_id TEXT PRIMARY KEY NOT NULL,
  passage_id TEXT NOT NULL REFERENCES passage(passage_id),
  artifact_type TEXT NOT NULL CHECK(artifact_type = 'PASSAGE_FINGERPRINT'),
  artifact_key TEXT NOT NULL CHECK(length(trim(artifact_key)) > 0),
  created_at TEXT NOT NULL,
  UNIQUE(passage_id, artifact_type, artifact_key)
);

CREATE TABLE fingerprint_revision (
  revision_id TEXT PRIMARY KEY NOT NULL,
  artifact_id TEXT NOT NULL REFERENCES fingerprint_artifact(artifact_id),
  revision_number INTEGER NOT NULL CHECK(revision_number > 0 AND typeof(revision_number) = 'integer'),
  parent_revision_id TEXT,
  supersedes_revision_id TEXT,
  witness_ref_id TEXT NOT NULL REFERENCES textual_witness_ref(witness_ref_id),
  vocabulary_snapshot_id TEXT NOT NULL REFERENCES vocabulary_snapshot(snapshot_id),
  method_code TEXT NOT NULL,
  contract_version TEXT NOT NULL,
  generator_type TEXT NOT NULL CHECK(generator_type IN ('AI', 'HUMAN', 'SYSTEM', 'ARBITRATION')),
  generator_identity TEXT NOT NULL,
  generation_status TEXT NOT NULL,
  usability_judgment TEXT,
  raw_artifact_json TEXT NOT NULL CHECK(json_valid(raw_artifact_json)),
  content_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE(artifact_id, revision_number),
  UNIQUE(revision_id, artifact_id),
  FOREIGN KEY(parent_revision_id, artifact_id) REFERENCES fingerprint_revision(revision_id, artifact_id),
  FOREIGN KEY(supersedes_revision_id, artifact_id) REFERENCES fingerprint_revision(revision_id, artifact_id)
);

CREATE TABLE fingerprint_step (
  step_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES fingerprint_revision(revision_id),
  step_label TEXT NOT NULL,
  step_order INTEGER NOT NULL CHECK(step_order > 0 AND typeof(step_order) = 'integer'),
  source_range TEXT NOT NULL,
  source_summary TEXT NOT NULL,
  actor_observation TEXT NOT NULL,
  action_observation TEXT NOT NULL,
  target_observation TEXT NOT NULL,
  resulting_state_observation TEXT NOT NULL,
  relation_order_observation TEXT NOT NULL,
  uncertainty TEXT,
  multi_action_pressure INTEGER NOT NULL CHECK(multi_action_pressure IN (0, 1)),
  multi_participant_pressure INTEGER NOT NULL CHECK(multi_participant_pressure IN (0, 1)),
  granularity_pressure INTEGER NOT NULL CHECK(granularity_pressure IN (0, 1)),
  extension_json TEXT NOT NULL CHECK(json_valid(extension_json)),
  UNIQUE(revision_id, step_order),
  UNIQUE(revision_id, step_label),
  UNIQUE(step_id, revision_id)
);

CREATE TABLE concept_resolution (
  resolution_id TEXT PRIMARY KEY NOT NULL,
  step_id TEXT NOT NULL REFERENCES fingerprint_step(step_id),
  resolution_order INTEGER NOT NULL CHECK(resolution_order > 0 AND typeof(resolution_order) = 'integer'),
  field_code TEXT NOT NULL CHECK(field_code IN (
    'ACTOR_ROLE', 'ACTION', 'TARGET_ROLE', 'RESULTING_STATE', 'ORDERING', 'SEMANTIC_RELATION'
  )),
  resolution_outcome TEXT NOT NULL CHECK(resolution_outcome IN (
    'EXISTING_CONCEPT', 'AMBIGUOUS', 'NEW_CONCEPT_PROPOSAL', 'NOT_APPLICABLE', 'UNRESOLVED_OBSERVATION'
  )),
  selected_concept_code TEXT,
  reason TEXT,
  textual_anchor TEXT,
  information_lost TEXT,
  added_premise TEXT,
  forced_fit_warning TEXT,
  extension_json TEXT NOT NULL CHECK(json_valid(extension_json)),
  CHECK(
    (resolution_outcome = 'EXISTING_CONCEPT' AND selected_concept_code IS NOT NULL AND length(trim(selected_concept_code)) > 0)
    OR (resolution_outcome <> 'EXISTING_CONCEPT' AND selected_concept_code IS NULL)
  ),
  UNIQUE(step_id, field_code),
  UNIQUE(step_id, resolution_order),
  UNIQUE(resolution_id, step_id)
);

CREATE TABLE concept_resolution_alternative (
  resolution_id TEXT NOT NULL REFERENCES concept_resolution(resolution_id),
  concept_code TEXT NOT NULL CHECK(length(trim(concept_code)) > 0),
  alternative_order INTEGER NOT NULL CHECK(alternative_order > 0 AND typeof(alternative_order) = 'integer'),
  PRIMARY KEY(resolution_id, concept_code),
  UNIQUE(resolution_id, alternative_order)
);

CREATE TABLE concept_proposal (
  proposal_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES fingerprint_revision(revision_id),
  step_id TEXT NOT NULL,
  resolution_id TEXT NOT NULL UNIQUE,
  field_domain TEXT NOT NULL,
  proposed_canonical_code TEXT NOT NULL,
  proposed_definition TEXT NOT NULL,
  textual_anchor TEXT,
  observed_example TEXT,
  nearest_existing_concepts_json TEXT NOT NULL CHECK(json_valid(nearest_existing_concepts_json)),
  why_existing_insufficient TEXT,
  information_lost_if_forced TEXT,
  possible_boundary_example TEXT,
  proposer_identity TEXT NOT NULL,
  generation_method TEXT NOT NULL,
  second_passage_evidence_status TEXT NOT NULL CHECK(second_passage_evidence_status IN (
    'AVAILABLE', 'NOT_AVAILABLE', 'NOT_CHECKED'
  )),
  proposal_status TEXT NOT NULL CHECK(proposal_status IN ('PROPOSED', 'RETAINED_UNADOPTED', 'REJECTED')),
  created_at TEXT NOT NULL,
  FOREIGN KEY(step_id, revision_id) REFERENCES fingerprint_step(step_id, revision_id),
  FOREIGN KEY(resolution_id, step_id) REFERENCES concept_resolution(resolution_id, step_id)
);

CREATE TABLE review_decision (
  review_id TEXT PRIMARY KEY NOT NULL,
  revision_id TEXT NOT NULL REFERENCES fingerprint_revision(revision_id),
  reviewer_identity TEXT NOT NULL,
  review_type TEXT NOT NULL CHECK(review_type IN (
    'USER_REVIEW', 'CROSS_ANALYST_ARBITRATION', 'METHOD_ESCALATION_REVIEW'
  )),
  decision TEXT NOT NULL CHECK(decision IN ('ACCEPTED', 'ACCEPTED_WITH_FINDINGS', 'REJECTED', 'HOLD')),
  findings_json TEXT NOT NULL CHECK(json_valid(findings_json)),
  rationale TEXT,
  created_at TEXT NOT NULL
);

CREATE TRIGGER revision_context BEFORE INSERT ON fingerprint_revision
BEGIN
  SELECT CASE WHEN
    (SELECT passage_id FROM fingerprint_artifact WHERE artifact_id = NEW.artifact_id)
    <> (SELECT passage_id FROM textual_witness_ref WHERE witness_ref_id = NEW.witness_ref_id)
    THEN RAISE(ABORT, 'Revision witness Passage mismatch') END;
  SELECT CASE WHEN NEW.revision_number <>
    (SELECT coalesce(max(revision_number), 0) + 1 FROM fingerprint_revision WHERE artifact_id = NEW.artifact_id)
    THEN RAISE(ABORT, 'Revision number must append') END;
END;
