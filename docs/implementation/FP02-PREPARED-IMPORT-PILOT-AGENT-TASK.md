# FP02 Prepared Import Pilot — Implementation Agent Task

## Mission
Implement the strictly bounded FP-PROVISIONING-02 Prepared Import Pilot in:

C:\Projects\bible-research-merged

Frozen baseline:

d90da34017a15bc7a34dbef0684c72a62f1d0002
feat: add prepared import generalization core v1 unit 1

Do not broaden scope. Reuse the existing Generalization Core V1 Unit 1. Do not redesign it.

## Frozen FP02 input facts

Project ID:
fp-provisioning-02

Selected source:
fp-provisioning-02/artifacts/FP-PROVISIONING-02-GROK-GENERATION-NUM001-DEU034-V05.txt

Local source path:
local-input/fingerprint-provisioning/fp-provisioning-02/artifacts/FP-PROVISIONING-02-GROK-GENERATION-NUM001-DEU034-V05.txt

Format family:
V05

Selected artifact count:
1

Source byte length:
411498

Source SHA-256:
e9b26b4effba285eadcfe460d7af5230c1f94c7b2a6b332ae0bb1a4dc2031222

Range:
CUVS:Num:1 through CUVS:Deut:34

Chapter count:
70

Step count:
499

All 70 chapters are owned by the same selected source.

## Frozen Inventory V1

Inventory path:
local-output/fingerprint-provisioning/whole-bible-inventory/WHOLE-BIBLE-PROVISIONING-INVENTORY-V1.json

Inventory SHA-256:
974e5a6dfe904778e1dd5556f4b5a16bdb9d16f7e9461ea35bdd72f0ec7e1c01

Validation path:
local-output/fingerprint-provisioning/whole-bible-inventory/WHOLE-BIBLE-PROVISIONING-VALIDATION-V1.json

Validation SHA-256:
df9a06b615032fd21896f2560de1ae11caf5fe2c02a726312ff209c0deec275f

Inventory validation status must be PASS before preparation.

Do not rebuild or mutate Inventory V1 as part of FP02.

## Authoritative external CUVS evidence

Read the directory from BRM_CUVS_EVIDENCE_DIRECTORY.
The authorized local value for this pilot is:

C:\BibleResearch\data\CUVS Legacy Baseline v1

Reuse scripts/scripture/CuvsLegacySqliteEvidence.ts.
Do not copy CUVS evidence into the repository.
Do not put the absolute evidence path into selection identity, Prepared bytes, packageIdentity, contentHash input, or artifact keys.

The existing adapter validates these external files:
CUVS.txt
CUVS.db
CUVS.manifest.json
bibles.json

CUVS.xlsx is not required and must not become a runtime input.

## Existing APIs to reuse

Reuse, do not duplicate:

- CuvsLegacySqliteEvidence.open(...)
- prepareFingerprintProject(...)
- validatePreparedFingerprintProject(...)
- serializePreparedFingerprintProject(...)
- existing WORK_AWARE_ARTIFACT_KEY_V1 behavior
- existing V05 parser/normalizer
- existing PreparationSourceSelection V1 validation

Do not modify Generalization Core unless execution exposes a reproducible Core defect. If that occurs, STOP and report the defect instead of patching it inside this FP02 task.

## First implementation action: determine ordinalMode

Before creating the selection, inspect the real V05 source CHAPTER headers.
Determine whether the artifact uses CANONICAL or PROJECT_LOCAL ordinal mode from the actual headers and existing Core semantics.
Do not guess.

Record the evidence for the determination in the implementation report/test.

## Required selection behavior

Construct a BRMPreparationSourceSelection version 1 from verified facts.
Do not hand-maintain 70 chapter records if they can be projected from the frozen Inventory.

The selection must bind:
- workCode CUVS
- canonical catalog identity from existing Core
- exact raw Inventory identity
- CUVS evidence.identity
- projectId fp-provisioning-02
- parser family V05
- the determined ordinalMode
- exactly one selected source
- exact source byteLength and SHA-256
- exactly the Inventory-owned 70 chapters in canonical order

Artifact selection must be explicit. Do not select a source by directory enumeration, filename ranking, “first TXT”, or fallback logic.

## Recommended implementation surface

Prefer this bounded diff:

A scripts/run-fp02-prepared-import-pilot.ts
A tests/platform/fingerprint/fp02PreparedImportPilot.test.ts
M package.json
M AGENTS.md

Do not modify:

scripts/prepare-fingerprint-provisioning.ts
src/core/fingerprint/import/*
src/core/fingerprint/preparation/*
scripts/scripture/CuvsLegacySqliteEvidence.ts

unless a separately reported Core defect makes continuation impossible.

If package.json is changed, add a distinct FP02 command. Do not repoint or alter the existing fingerprint:prepare command because that is the existing FP01 path.

## Runner behavior

The FP02 runner must:

1. Fail unless HEAD descends from / is based on the authorized implementation baseline as required by project policy; do not mutate Git state.
2. Read the existing frozen Inventory bytes.
3. Verify its exact SHA-256 and PASS validation artifact before use.
4. Resolve the explicit fp-provisioning-02 artifact fact from Inventory.
5. Require exactly one project artifact and one selected artifact.
6. Verify V05, source byte length, source SHA-256, 70 chapters, 499 Steps, Num.1 first, Deut.34 last, and one chapter source.
7. Require BRM_CUVS_EVIDENCE_DIRECTORY and open CuvsLegacySqliteEvidence read-only.
8. Construct the PreparationSourceSelection V1 from verified Inventory/evidence facts.
9. Read exactly the explicitly selected source bytes.
10. Call prepareFingerprintProject.
11. Apply FP02 bounded assertions.
12. Call validatePreparedFingerprintProject against the same verified inputs.
13. Call serializePreparedFingerprintProject.
14. Create exactly one normative Prepared project JSON artifact.
15. Read the written artifact back and confirm exact byte equality and SHA-256.
16. Produce validation/review evidence separately from the normative Prepared artifact.
17. Fail closed on existing partial/conflicting outputs rather than silently overwriting them.

## FP02 Prepared assertions

Require:

- format = BRMPreparedFingerprintProject
- version = 1
- workCode = CUVS
- projectId = fp-provisioning-02
- preparationProfile = BRM_PREPARED_PROJECT_V1
- parser family = V05
- sourceAuthority.sources.length = 1
- orderedChapterIdentities.length = 70
- chapters.length = 70
- first chapter = Num 1
- last chapter = Deut 34
- sum(chapter.steps.length) = 499
- distinct chapter sourceIds = 1
- distinct chapter artifact keys = 70
- every chapter uses WORK_AWARE_ARTIFACT_KEY_V1
- every chapter has workCode CUVS
- every chapter has projectId fp-provisioning-02
- diagnostics.length = 0

Do not reinterpret “single selected artifact” as one chapter artifact key. There is one selected source/project package, while the existing Core generates chapter-level artifact keys.

## Output layout

Use the existing local output convention. Preferred output directory:

local-output/fingerprint-provisioning/fp-provisioning-02/prepared/

Normative artifact:
FP-PROVISIONING-02-BRM-PREPARED-PROJECT-V1.json

Review evidence may include:
FP-PROVISIONING-02-BRM-PREPARED-VALIDATION-V1.json
FP-PROVISIONING-02-BRM-PREPARED-SUMMARY-V1.txt

Only the Prepared project JSON is the normative Prepared package.

Do not generate a Whole-Bible Prepared Index.

## Deterministic rerun acceptance

Perform two clean, isolated real runs from the same verified inputs.
Compare at least:

- Prepared bytes
- serialized contentHash
- packageIdentity
- 70 chapter artifact keys
- normative output filename

The normative Prepared bytes must be byte-identical.
Do not permit timestamps, absolute runtime paths, temp directories, machine names, usernames, random IDs, or clocks to enter normative output.

## SQLite prohibition

FP02 must not write SQLite.
Do not invoke FP01 import/projector/persistence paths.
Do not invoke projectPreparedFingerprintImport as part of FP02 generation.
Do not invoke the Whole-Bible Prepared Index.

The CUVS adapter must remain read-only.
Verify authoritative external evidence is unchanged before/after the pilot and that the run introduces no DB journal/WAL/SHM side effects.

## FP01 non-regression

FP01 legacy behavior must remain unchanged.
Frozen FP01 Prepared SHA-256:

1de50265fe321ddf2e068edaf12120231b9fdb5a6a6655b50a3d3525c78f51c2

Run the existing relevant FP01 regression/acceptance checks. Do not update snapshots/hashes to make failures pass.

## Scope exclusions

Do not implement:
- FP03, FP04, FP05, FP06
- Whole-Bible Prepared Index generation
- SQLite import
- SQLite migration
- multi-artifact FP02 selection
- generalized CLI redesign
- dependency upgrades
- repository-wide formatting/refactoring
- a new Scripture reader
- a new V05 parser
- a new serializer
- a new artifact-key scheme

## Validation

Run targeted tests first, including:
- preparation Core regression tests
- CUVS external evidence acceptance with BRM_CUVS_EVIDENCE_DIRECTORY set
- new FP02 real-pilot acceptance test

Then run the repository’s existing build/test/check path as appropriate.

Preserve the FP01 SHA-256 acceptance.

## Independent review evidence

At completion report:

1. git diff --name-status from baseline
2. exact files changed
3. ordinalMode and evidence used to determine it
4. Inventory SHA-256 used
5. source SHA-256 used
6. external evidence identity result
7. Prepared normative filename
8. Prepared byte length
9. Prepared SHA-256/contentHash
10. packageIdentity
11. chapter count
12. Step count
13. first/last passage
14. selected source count
15. chapter artifact key count/uniqueness
16. run-A vs run-B byte comparison
17. SQLite-write/sidecar check
18. FP01 frozen SHA-256 regression result
19. targeted test results
20. full build/test/check result
21. final git status

## Stop conditions

STOP rather than improvising if any of these fail:

- Inventory hash/status differs
- FP02 artifact identity differs
- selected artifact count != 1
- format family != V05
- chapter count != 70
- Step count != 499
- boundaries differ from Num.1 / Deut.34
- source bytes differ from Inventory
- CUVS frozen external evidence fails
- ordinalMode cannot be established unambiguously
- existing Core rejects the real artifact due to a reproducible Core defect
- FP01 bytes/hash regress
- deterministic rerun differs
- any SQLite write is required

Do not conceal or “fix around” a failed gate.
