import{a as e,c as t,d as n,f as r,h as i,i as a,l as o,m as s,n as c,o as l,p as u,r as d,s as f,t as p,u as m}from"./index-zomOF-W3.js";var h=`CREATE TABLE passage (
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
`,g=1112688208,_=new Set([`definition`,`extension`,`findings`,`nearestExistingConcepts`]),v=new Set([`multiActionPressure`,`multiParticipantPressure`,`granularityPressure`]);function y(e,t,n=[]){let r=e.prepare(t);try{r.bind([...n]);let e=[];for(;r.step();)e.push(r.getAsObject());return e}finally{r.free()}}function b(e){throw new i(`corrupt-data`,e)}function x(e){return{resolutionId:e.resolutionId,fieldCode:e.fieldCode,resolutionOutcome:e.historicalOutcome,selectedConceptCode:null,alternatives:e.historicalAlternatives,reason:e.reason,textualAnchor:e.textualAnchor,informationLost:e.informationLost,addedPremise:e.addedPremise,forcedFitWarning:e.forcedFitWarning,proposal:null,extension:a({kind:`HISTORICAL_AMBIGUITY_COMPATIBILITY_STORAGE`,resolution:e})}}function S(e){try{return e()}catch(e){throw e instanceof i&&e.kind===`corrupt-data`?e:new i(`corrupt-data`,`Invalid persisted Fingerprint entity.`,{cause:e})}}function C(e,t){return typeof e==`string`&&/\S/u.test(e)||b(`Invalid persisted ${t}.`),e}function w(e,t){return(typeof e!=`number`||!Number.isSafeInteger(e)||e<=0)&&b(`Invalid persisted ${t}.`),e}function T(e){let t={};for(let[n,r]of Object.entries(e)){let e=n.replace(/_([a-z])/g,(e,t)=>t.toUpperCase());if(e.endsWith(`Json`)&&_.has(e.slice(0,-4))){e=e.slice(0,-4),typeof r!=`string`&&b(`Invalid persisted ${n}.`);let i=JSON.parse(r);t[e]=a(i)}else v.has(e)?(r!==0&&r!==1&&b(`Invalid persisted ${n}.`),t[e]=r===1):t[e]=r}return t}function E(e){return`${e}:${globalThis.crypto.randomUUID()}`}function D(e){if(e.run(`PRAGMA foreign_keys = ON`),y(e,`PRAGMA foreign_keys`)[0]?.foreign_keys!==1)throw new i(`schema-initialization`,`SQLite foreign-key enforcement is unavailable.`)}function O(e){return y(e,`SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' ORDER BY type, name`)}function k(e,t){D(e);let n=y(e,`PRAGMA user_version`)[0]?.user_version,r=y(e,`PRAGMA application_id`)[0]?.application_id;if(n===0&&r===0&&O(e).length===0){e.run(`BEGIN IMMEDIATE`);try{e.run(h),e.run(`PRAGMA application_id = ${g}; PRAGMA user_version = 2`),e.run(`COMMIT`)}catch(t){try{e.run(`ROLLBACK`)}catch(e){throw new i(`schema-initialization`,`Schema initialization and rollback failed.`,{cause:AggregateError([t,e])})}throw t}}else if(r!==g)throw new i(`schema-initialization`,`SCHEMA_APPLICATION_ID_MISMATCH: Foreign Fingerprint database.`);else if(n!==2)throw new i(`schema-initialization`,`SCHEMA_USER_VERSION_MISMATCH: Unsupported Fingerprint database version.`);let a=new t.Database;try{a.run(h);let t=O(e);for(let e of O(a))if(!t.some(t=>t.type===e.type&&t.name===e.name&&t.sql===e.sql))throw new i(`schema-initialization`,`Fingerprint schema is missing or altered.`)}finally{a.close()}(y(e,`PRAGMA quick_check`).some(e=>e.quick_check!==`ok`)||y(e,`PRAGMA foreign_key_check`).length!==0)&&b(`SQLite integrity or foreign-key validation failed.`)}var A=class h{#e=Promise.resolve();#t=!1;#n=!1;#r=new p;#i;constructor(e){this.#i=e}static async open(e={}){let t,n=e.databaseBytes?new Uint8Array(e.databaseBytes):void 0;try{let r=await c(e.wasmBinary);return t=new r.Database(n),k(t,r),new h(t)}catch(e){throw t?.close(),e instanceof i?e:new i(`schema-initialization`,`Could not initialize the Fingerprint database.`,{cause:e})}}#a(e){if(this.#t)return Promise.reject(new i(`disposed`,`Fingerprint repository is disposing or disposed.`));let t=this.#e.then(()=>{if(this.#n)throw new i(`disposed`,`Fingerprint repository has been disposed.`);return D(this.#i),e()});return this.#e=t.then(()=>void 0,()=>void 0),t}async#o(e){let t=!1;try{this.#i.run(`BEGIN IMMEDIATE`),t=!0;let n=await e();return this.#i.run(`COMMIT`),n}catch(e){if(t)try{this.#i.run(`ROLLBACK`)}catch(t){throw new i(`transaction`,`Fingerprint transaction and rollback failed.`,{cause:AggregateError([e,t])})}if(e instanceof i)throw e;let n=e instanceof Error?e.message:``,r=n.includes(`UNIQUE constraint failed`)?`conflict`:n.includes(`FOREIGN KEY constraint failed`)?`missing-reference`:n.includes(`CHECK constraint failed`)?`validation`:`transaction`;throw new i(r,`Fingerprint transaction failed; no write was committed.`,{cause:e})}}async#s(e){try{return await e()}catch(e){throw e instanceof i&&(e.kind===`corrupt-data`||e.kind===`missing-reference`)?e:new i(`corrupt-data`,`Persisted Fingerprint data is invalid.`,{cause:e})}}#c(e,t){let n=[],r=[];for(let[e,a]of Object.entries(t)){let t=e.replace(/[A-Z]/g,e=>`_${e.toLowerCase()}`);if(n.push(_.has(e)?`${t}_json`:t),_.has(e))r.push(d(a));else if(typeof a==`boolean`)r.push(+!!a);else if(a===null||typeof a==`string`||typeof a==`number`)r.push(a);else throw new i(`validation`,`Unsupported persistence field.`)}this.#i.run(`INSERT INTO ${e} (${n.join(`,`)}) VALUES (${r.map(()=>`?`).join(`,`)})`,r)}#l(e,t,n){let r=y(this.#i,`SELECT * FROM ${e} WHERE ${t} = ?`,[n]);if(r.length!==1)throw new i(`missing-reference`,`Referenced ${e} entity does not exist.`);return r[0]}#u(e){let{passageId:t,...r}=T(e);return Object.freeze({...S(()=>n(r)),passageId:C(t,`passageId`)})}#d(e){let{witnessRefId:t,passageId:n,...r}=T(e);return Object.freeze({...S(()=>s(r)),witnessRefId:C(t,`witnessRefId`),passageId:C(n,`passageId`)})}async#f(e){let{snapshotId:t,contentHash:n,...r}=T(e),i=S(()=>u(r)),a=await this.#r.digest(new TextEncoder().encode(d(i.definition)));return n!==a&&b(`Vocabulary snapshot content hash mismatch.`),Object.freeze({...i,snapshotId:C(t,`snapshotId`),contentHash:a})}#p(e){let t=T(e);return(Object.keys(t).length!==5||t.artifactType!==`PASSAGE_FINGERPRINT`)&&b(`Invalid Fingerprint artifact.`),Object.freeze({artifactId:C(t.artifactId,`artifactId`),passageId:C(t.passageId,`passageId`),artifactType:`PASSAGE_FINGERPRINT`,artifactKey:C(t.artifactKey,`artifactKey`),createdAt:C(t.createdAt,`createdAt`)})}#m(e){let t=y(this.#i,`SELECT * FROM passage WHERE book_code = ? AND
      start_chapter = ? AND start_verse = ? AND end_chapter = ? AND end_verse = ?`,[e.bookCode,e.startChapter,e.startVerse,e.endChapter,e.endVerse]);if(t.length)return this.#u(t[0]);let n=Object.freeze({...e,passageId:E(`passage`)});return this.#c(`passage`,{...n}),n}#h(e,t){this.#u(this.#l(`passage`,`passage_id`,e));let n=y(this.#i,`SELECT * FROM textual_witness_ref WHERE
      passage_id = ? AND work_code = ? AND language_code = ? AND source_version IS ? AND content_hash IS ?`,[e,t.workCode,t.languageCode,t.sourceVersion,t.contentHash]);if(n.length)return this.#d(n[0]);let r=Object.freeze({...t,passageId:e,witnessRefId:E(`witness`)});return this.#c(`textual_witness_ref`,{...r}),r}async#g(e){let t=await this.#r.digest(new TextEncoder().encode(d(e.definition))),n=y(this.#i,`SELECT * FROM vocabulary_snapshot WHERE
      snapshot_code = ? AND snapshot_version = ? AND content_hash = ?`,[e.snapshotCode,e.snapshotVersion,t]);if(n.length){let t=await this.#f(n[0]);return d(t.definition)!==d(e.definition)&&b(`Vocabulary snapshot identity collision.`),t}let r=Object.freeze({...e,contentHash:t,snapshotId:E(`vocabulary`)});return this.#c(`vocabulary_snapshot`,{...r}),r}#_(e,t,n){this.#u(this.#l(`passage`,`passage_id`,e));let r=y(this.#i,`SELECT * FROM fingerprint_artifact WHERE
      passage_id = ? AND artifact_type = 'PASSAGE_FINGERPRINT' AND artifact_key = ?`,[e,t]);if(r.length)return this.#p(r[0]);let i=Object.freeze({artifactId:E(`artifact`),passageId:e,artifactType:`PASSAGE_FINGERPRINT`,artifactKey:t,createdAt:n});return this.#c(`fingerprint_artifact`,{...i}),i}async resolvePassage(e){let t=n(e);return this.#a(()=>this.#o(()=>this.#m(t)))}async resolveWitness(t,n){e(t,`passageId`);let r=s(n);return this.#a(()=>this.#o(()=>this.#h(t,r)))}async resolveVocabularySnapshot(e){let t=u(e);return this.#a(()=>this.#o(()=>this.#g(t)))}async resolveArtifact(t,n,r){return e(t,`passageId`),e(n,`artifactKey`),e(r,`createdAt`),this.#a(()=>this.#o(()=>this.#_(t,n,r)))}#v(e){let t=y(this.#i,`SELECT revision_number FROM fingerprint_revision WHERE artifact_id = ? ORDER BY revision_number`,[e]).map(e=>w(e.revision_number,`revisionNumber`));return t.some((e,t)=>e!==t+1)&&b(`Revision ordering is incomplete or corrupt.`),t}#y(e,t,n){for(let r of[e.parentRevisionId,e.supersedesRevisionId]){if(r===null)continue;let e=this.#l(`fingerprint_revision`,`revision_id`,r);if(e.artifact_id!==t||w(e.revision_number,`revisionNumber`)>=n)throw new i(`conflict`,`Revision lineage must reference an earlier revision of the same artifact.`)}}async appendRevision(e){let t=o(e),n=a(e);return this.#x(t,n,!1)}async inspectInitialTargets(e){let t=e.map(e=>o(e));return this.#a(()=>this.#s(()=>this.#b(t)))}async#b(e){let t=[];for(let[n,r]of e.entries()){let e=r.passage,i=y(this.#i,`SELECT * FROM passage WHERE
        book_code = ? AND start_chapter = ? AND start_verse = ? AND end_chapter = ? AND end_verse = ?`,[e.bookCode,e.startChapter,e.startVerse,e.endChapter,e.endVerse]);if(!i.length)continue;let a=this.#u(i[0]),o=r.witness,s=y(this.#i,`SELECT witness_ref_id FROM textual_witness_ref
        WHERE passage_id = ? AND work_code = ? AND language_code = ?
        AND (source_version IS NOT ? OR content_hash IS NOT ?)`,[a.passageId,o.workCode,o.languageCode,o.sourceVersion,o.contentHash]).length!==0,c=y(this.#i,`SELECT * FROM fingerprint_artifact
        WHERE passage_id = ? AND artifact_type = 'PASSAGE_FINGERPRINT' AND artifact_key = ?`,[a.passageId,r.artifactKey]),l=[];if(c.length){let e=this.#p(c[0]);this.#v(e.artifactId);for(let t of y(this.#i,`SELECT revision_id FROM fingerprint_revision
          WHERE artifact_id = ? ORDER BY revision_number`,[e.artifactId])){let e=await this.#s(()=>this.#w(C(t.revision_id,`revisionId`)));e||b(`Initial batch target history is missing.`),l.push(e)}}(l.length||s)&&t.push(Object.freeze({inputIndex:n,revisions:Object.freeze(l),witnessConflict:s}))}return Object.freeze(t)}async appendInitialRevisionsAtomically(e){if(!Array.isArray(e)||e.length===0)throw new i(`validation`,`Initial batch requires at least one draft.`);let t=e.map(e=>({draft:o(e),suppliedArtifact:a(e)})),n=new Set,r=new Set;for(let{draft:e}of t){if(e.parentRevisionId!==null||e.supersedesRevisionId!==null)throw new i(`validation`,`Initial batch requires null lineage.`);let t=e.passage,a=d([t.bookCode,t.startChapter,t.startVerse,t.endChapter,t.endVerse,e.artifactKey]);if(n.has(a))throw new i(`validation`,`Duplicate initial batch target.`);n.add(a);for(let t of e.steps.flatMap(e=>[e.stepId,...e.resolutions.flatMap(e=>[e.resolutionId,...e.proposal?[e.proposal.proposalId]:[]])])){if(r.has(t))throw new i(`validation`,`Duplicate initial batch row identity.`);r.add(t)}}return this.#a(async()=>{try{return await this.#o(async()=>{let e=await this.#b(t.map(({draft:e})=>e));if(e.length)return Object.freeze({status:`TARGET_HISTORY_EXISTS`,existing:Object.freeze(e)});let n=[];for(let{draft:e,suppliedArtifact:r}of t)n.push(await this.#S(e,r,!0));let r=[];for(let e of n){let t=await this.#s(()=>this.#w(e.revision.revisionId));t&&d(t)===d(e)||b(`Initial batch read-back differs from the inserted revision.`),r.push(t)}return Object.freeze({status:`APPENDED`,revisions:Object.freeze(r)})})}catch(e){let t=e instanceof Error&&e.message.includes(`rollback failed`);throw new i(`transaction`,t?`BATCH_ROLLBACK_FAILED: Initial batch rollback failed.`:`BATCH_TRANSACTION_FAILED: Initial batch was not committed.`,{cause:e})}})}async appendHistoricalAmbiguityCompatibilityRevision(e,t){return this.appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(e,t)}async appendHistoricalSingleAlternativeAmbiguityCompatibilityRevision(e,t){let n=m(e,t),r=a(t);return this.#x(n,r,!0)}#x(e,t,n){return this.#a(()=>this.#o(()=>this.#S(e,t,n)))}async#S(e,t,n){let r=this.#m(e.passage),a=this.#h(r.passageId,e.witness),o=await this.#g(e.vocabulary),s=this.#_(r.passageId,e.artifactKey,e.createdAt),c=this.#v(s.artifactId).length+1;if(n&&c!==1)throw new i(`conflict`,`Historical compatibility requires an Artifact with no prior revisions.`);this.#y(e,s.artifactId,c);let{artifactKey:u,passage:f,witness:p,vocabulary:m,steps:h,...g}=e,_=Object.freeze({...g,steps:h,passage:r,witness:a,vocabulary:o,artifact:s,revisionId:E(`revision`),revisionNumber:c}),v=d({suppliedArtifact:t,revision:_}),y=await this.#r.digest(new TextEncoder().encode(v));this.#c(`fingerprint_revision`,{...g,revisionId:_.revisionId,artifactId:s.artifactId,revisionNumber:c,witnessRefId:a.witnessRefId,vocabularySnapshotId:o.snapshotId,rawArtifactJson:v,contentHash:y});for(let e of h){let{resolutions:t,...n}=e;this.#c(`fingerprint_step`,{...n,revisionId:_.revisionId});for(let[n,r]of t.entries()){let t=l(r)?x(r):r,{alternatives:i,proposal:a,...o}=t;this.#c(`concept_resolution`,{...o,stepId:e.stepId,resolutionOrder:n+1});for(let[e,n]of i.entries())this.#c(`concept_resolution_alternative`,{resolutionId:t.resolutionId,conceptCode:n,alternativeOrder:e+1});a&&this.#c(`concept_proposal`,{...a,revisionId:_.revisionId,stepId:e.stepId,resolutionId:t.resolutionId})}}return Object.freeze({revision:_,rawArtifactJson:v,contentHash:y})}#C(e,t){let n=new Map(t.steps.flatMap(e=>e.resolutions.filter(l).map(e=>[e.resolutionId,e])));return y(this.#i,`SELECT * FROM fingerprint_step WHERE revision_id = ? ORDER BY step_order`,[e]).map(t=>{let{revisionId:r,...i}=T(t);r!==e&&b(`Step revision mismatch.`);let a=C(i.stepId,`stepId`),o=y(this.#i,`SELECT * FROM concept_resolution WHERE step_id = ? ORDER BY resolution_order`,[a]).map((t,r)=>{let{stepId:i,resolutionOrder:o,...s}=T(t);(i!==a||o!==r+1)&&b(`Resolution ordering or Step mismatch.`);let c=C(s.resolutionId,`resolutionId`),l=y(this.#i,`SELECT * FROM concept_resolution_alternative
            WHERE resolution_id = ? ORDER BY alternative_order`,[c]).map((e,t)=>(e.alternative_order!==t+1&&b(`Alternative ordering is incomplete or corrupt.`),C(e.concept_code,`conceptCode`))),u=y(this.#i,`SELECT * FROM concept_proposal WHERE resolution_id = ?`,[c]),f=null;if(u.length>1&&b(`Duplicate resolution proposal.`),u.length){let{revisionId:t,stepId:n,resolutionId:r,...i}=T(u[0]);(t!==e||n!==a||r!==c)&&b(`Proposal ownership mismatch.`),f=i}let p={...s,alternatives:l,proposal:f},m=n.get(c);if(!m)return p;d(p)!==d(x(m))&&b(`Historical compatibility envelope, relational projection and snapshot disagree.`);let h=s.extension;return typeof h==`object`&&h&&`resolution`in h||b(`Missing historical compatibility storage envelope.`),h.resolution});return{...i,resolutions:o}})}async#w(e){let n=y(this.#i,`SELECT * FROM fingerprint_revision WHERE revision_id = ?`,[e]);if(n.length===0)return null;let{revisionId:r,revisionNumber:i,artifactId:a,witnessRefId:o,vocabularySnapshotId:s,rawArtifactJson:c,contentHash:u,...f}=T(n[0]),p=w(i,`revisionNumber`);r!==e&&b(`Revision identity mismatch.`);let m=this.#p(this.#l(`fingerprint_artifact`,`artifact_id`,C(a,`artifactId`)));this.#v(m.artifactId);let h=this.#u(this.#l(`passage`,`passage_id`,m.passageId)),g=this.#d(this.#l(`textual_witness_ref`,`witness_ref_id`,C(o,`witnessRefId`))),_=await this.#f(this.#l(`vocabulary_snapshot`,`snapshot_id`,C(s,`vocabularySnapshotId`)));g.passageId!==h.passageId&&b(`Revision witness Passage mismatch.`);let{passageId:v,...x}=h,{witnessRefId:S,passageId:E,...D}=g,{snapshotId:O,contentHash:k,...A}=_,j=C(c,`rawArtifactJson`),M=C(u,`contentHash`);M!==await this.#r.digest(new TextEncoder().encode(j))&&b(`Fingerprint snapshot content hash mismatch.`);let N=JSON.parse(j);typeof N==`object`&&N&&!Array.isArray(N)&&Object.keys(N).length===2&&`revision`in N&&`suppliedArtifact`in N&&d(N)===j&&typeof N.revision==`object`&&N.revision!==null&&`steps`in N.revision||b(`Invalid complete canonical Fingerprint snapshot.`);let P={...f,artifactKey:m.artifactKey,passage:x,witness:D,vocabulary:A},F=t({...P,steps:N.revision.steps});p!==1&&F.steps.some(e=>e.resolutions.some(l))&&b(`Historical compatibility cannot be a later revision.`);let I=t({...P,steps:this.#C(e,F)});this.#y(I,m.artifactId,p);let{artifactKey:L,...R}=I,z=Object.freeze({...R,revisionId:e,revisionNumber:p,artifact:m,passage:h,witness:g,vocabulary:_});d(N.revision)!==d(z)&&b(`Relational Fingerprint does not match its complete canonical snapshot.`);let B=t(N.suppliedArtifact),V=B.passage;return(V.bookCode!==h.bookCode||V.startChapter!==h.startChapter||V.startVerse!==h.startVerse||V.endChapter!==h.endChapter||V.endVerse!==h.endVerse||d({...B.witness,createdAt:g.createdAt})!==d(D)||d({...B.vocabulary,createdAt:_.createdAt})!==d(A)||d({...B,passage:x,witness:D,vocabulary:A})!==d(I))&&b(`Supplied artifact and relational projection are inconsistent.`),Object.freeze({revision:z,rawArtifactJson:j,contentHash:M})}async loadRevision(t){return e(t,`revisionId`),this.#a(()=>this.#s(()=>this.#w(t)))}async listRevisions(t){return e(t,`artifactId`),this.#a(()=>this.#s(async()=>{this.#p(this.#l(`fingerprint_artifact`,`artifact_id`,t)),this.#v(t);let e=[];for(let n of y(this.#i,`SELECT revision_id FROM fingerprint_revision WHERE artifact_id = ? ORDER BY revision_number`,[t])){let t=await this.#w(C(n.revision_id,`revisionId`));t||b(`Listed Fingerprint revision is missing.`),e.push(t.revision)}return Object.freeze(e)}))}async listRevisionsForPassage(e){let{workCode:t,passage:n}=f(e);return this.#a(()=>this.#s(async()=>{let e=y(this.#i,`SELECT r.revision_id FROM fingerprint_revision r
        JOIN fingerprint_artifact a ON a.artifact_id = r.artifact_id
        JOIN passage p ON p.passage_id = a.passage_id
        JOIN textual_witness_ref w ON w.witness_ref_id = r.witness_ref_id
        WHERE w.work_code = ? AND p.book_code = ?
          AND (p.start_chapter < ? OR (p.start_chapter = ? AND p.start_verse <= ?))
          AND (p.end_chapter > ? OR (p.end_chapter = ? AND p.end_verse >= ?))
        ORDER BY p.start_chapter, p.start_verse, p.end_chapter, p.end_verse,
          a.artifact_key COLLATE BINARY, a.artifact_id COLLATE BINARY, r.revision_number`,[t,n.bookCode,n.endChapter,n.endChapter,n.endVerse,n.startChapter,n.startChapter,n.startVerse]),r=[];for(let t of e){let e=await this.#w(C(t.revision_id,`revisionId`));e||b(`Listed Fingerprint revision is missing.`),r.push(e.revision)}return Object.freeze(r)}))}async appendReviewDecision(t,n){e(t,`revisionId`);let a=r(n);return this.#a(()=>this.#o(async()=>{if(!await this.#s(()=>this.#w(t)))throw new i(`missing-reference`,`Review revision does not exist.`);let e=Object.freeze({...a,reviewId:E(`review`),revisionId:t});return this.#c(`review_decision`,{...e}),e}))}async listReviewDecisions(t){return e(t,`revisionId`),this.#a(()=>this.#s(async()=>{if(!await this.#w(t))throw new i(`missing-reference`,`Review revision does not exist.`);return Object.freeze(y(this.#i,`SELECT * FROM review_decision
        WHERE revision_id = ? ORDER BY created_at, review_id`,[t]).map(e=>{let{reviewId:n,revisionId:i,...a}=T(e);return i!==t&&b(`Review revision mismatch.`),Object.freeze({...r(a),reviewId:C(n,`reviewId`),revisionId:t})}))}))}async exportDatabase(){return this.#a(()=>this.#s(()=>{try{return new Uint8Array(this.#i.export())}finally{D(this.#i)}}))}async dispose(){this.#t=!0,await this.#e,this.#n||(this.#n=!0,this.#i.close())}};export{A as SqliteFingerprintRepository};