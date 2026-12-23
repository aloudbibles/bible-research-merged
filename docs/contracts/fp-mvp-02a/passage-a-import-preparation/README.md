# Passage A historical import preparation

Package: FP-MVP-02A-PASSAGE-A-METHOD-B-IMPORT-PREPARATION-001
Starting authorized HEAD: 0e190c8dd6253e2836c18be1d32827863109a132
Status: PASSAGE_A_PREPARATION_COMPLETE / PENDING INDEPENDENT PREPARATION REVIEW.
Execution/production import: NOT AUTHORIZED.

## Authority and representations

The [Preparation Definition](../../../architecture/HISTORICAL-CALIBRATION-ARTIFACT-IMPORT-PREPARATION-ACCEPTANCE-001.md)
governs this SOURCE-to-PREPARED projection. Current
[Core types](../../../../src/core/fingerprint/FingerprintPersistence.ts) and
[validation](../../../../src/core/fingerprint/fingerprintPersistenceValidation.ts)
define the target; the modern Method B Generation Contract is not used to
rewrite historical Passage A analysis.

SOURCE remains the two unchanged recovered analyst documents one directory up.
PREPARED is the two JSON candidate wrappers here. PERSISTED does not exist in
this gate. source-preservation records contain preparation provenance, not
SOURCE edits or historical authentication.

## Files

- [import-manifest.json](import-manifest.json): identities, dependency/source/
  prepared references and hashes, optional gaps, frozen keys, explicit exclusions.
- [grok.source-preservation.json](grok.source-preservation.json) and
  [my.source-preservation.json](my.source-preservation.json): one protection/
  provenance record per candidate.
- [grok.prepared.json](grok.prepared.json) and [my.prepared.json](my.prepared.json):
  draft wrappers. Only draft is Core input; intendedRevisionNumber is an
  expectation, not a fabricated repository revisionId or draft property.
- [source-to-persistence-mapping.json](source-to-persistence-mapping.json):
  complete field-level matrix; [mapping report](source-to-persistence-mapping.md)
  explains mechanical rules and no-loss preservation.
- [excluded-evidence.md](excluded-evidence.md) and
  [unresolved-preparation.md](unresolved-preparation.md): scope and explicit gaps.
- [expected-acceptance-assertions.json](expected-acceptance-assertions.json):
  A1-A18 and additional fidelity/compatibility assertions, NOT EXECUTED.

## Validation performed

JSON syntax, all SOURCE-backed exact-copy/format-conversion rows, reference/hash
integrity, every historical named-field coverage, unique namespaced row IDs,
Step and Resolution order, distinct keys, exact protected hashes and no-schema/
implementation/test changes were checked. Current Core validator was bundled
in memory with the repository's existing esbuild dependency (no dependency or
configuration change); no Platform SQLite module was imported.

GROK: validateFingerprintRevisionDraft(draft).
MY: validateHistoricalAmbiguityCompatibilityCommand(command), then
prepareHistoricalAmbiguityCompatibilityWrite(command), then
validateHistoricalAmbiguityCompatibilityWriteDraft(receipt, draft).
These are Core-only checks, not database writes. A serialized receipt is not
valid authority. Ordinary one-alternative AMBIGUOUS rejection and accepted
multi-alternative behavior were checked without SQLite.

## Later comparison procedure

For sourceLocations of the form file:line, read the referenced SOURCE field;
strip Markdown delimiter syntax only. Compare literal sourceValue with the
retained rawEvidenceTarget (or exact target for EXACT_COPY). Independently apply
the documented conversion and compare targetValue. Section rows compare exact
line-bounded Markdown. Attestations/machine mappings/identity/preparation-time
rows use their separate authority; never attribute them to historical SOURCE.

Later authorized persistence compares draft to the complete loaded revision
while accounting only for repository-generated entities/IDs/hashes. Map
draft.artifactKey to revision.artifact.artifactKey; preserve all Steps, ordered
resolutions/proposals/extensions and supplied rawArtifact snapshot. Then repeat
after export/dispose/new-instance reopen and apply SOURCE-equivalence checks.
No database counts/size/hash or successful persistence are claimed here.

## Witness and freeze boundaries

CUVS is COORDINATOR_ATTESTED; zh-Hans is PREPARATION_MAPPING_DECISION.
sourceVersion/contentHash are null. Historical SOURCE only establishes the
supplied Chinese Scripture description. No current file metadata inferred.
Keys and caller-owned row identities are frozen within this preparation package,
not claims that those identities existed historically. Timestamp metadata refers
to preparation, not historical generation. No cross-Artifact lineage.

Stop after the preparation checkpoint. Independent preparation review and
historical persistence execution require separate gates.
