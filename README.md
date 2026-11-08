# Bible Research Workbench

VS Code-ready Vite + React + TypeScript prototype for scripture comparison.

## Start
1. Install a current supported Node.js version.
2. In this folder run `npm install`.
3. Run `npm run dev`.
4. Open the Vite local URL in Edge/Chrome.

## Architecture rule
`src/core` stays UI/platform-independent. Capacitor-specific code belongs under `src/platform/capacitor`.

## DeepDelta integration
The reusable comparator lives in `src/core/deep-delta/`. Bible-domain modules may depend on DeepDelta, but DeepDelta must not import Scripture, Mapping, Evidence, or other Bible-domain modules.

Run `npm test` for comparator tests and `npm run check` for build + tests.

## FP-MVP-01: Fingerprint comparison
`src/core/fingerprint/fingerprintCompare.ts` is a pure TypeScript core API.
Fingerprint Schema V0.1 is a derived product representation, not MICRO,
FUNCTIONAL, MACRO, Blind Paragraph Analysis V2.1, or theological interpretation.
`compareFingerprintRepresentations(left, right)` accepts two Raw Representations
and returns `{ valid: true, value: report }` or `{ valid: false, error }`.
Validation requires primary Representations, 3-10 Steps, all schema/provenance
fields as non-empty strings, unique Step ids, and START on the first Step.

Normalization uses the unchanged reference Map V0.1 at runtime. Raw terminology
and provenance remain unchanged in separate immutable report snapshots:
- `MAPPED`: a known map entry, including canonical self-mappings.
- `IDENTITY_FALLBACK`: an unmapped value compares as its exact Raw string.
- `UNRESOLVED`: an explicitly documented conflict endpoint, retaining its Raw value and reason.
- `MISSING`: absent, null, empty or whitespace-only input; never a field match.

Profiles compare actorRole, action, target, stateChange and relationToPrevious
independently as MATCH, DIFFERENT, UNRESOLVED or MISSING. Distinct endpoints of
the two frozen conflicts remain UNRESOLVED; identical endpoints can MATCH,
as in the reference, without changing their normalization state.
Only MATCH counts: 5/5 VERY_STRONG_CANDIDATE, 4/5 STRONG_CANDIDATE,
3/5 CANDIDATE, otherwise NO_AUTOMATIC_STEP_CANDIDATE. These are temporary
calibration labels, not confidence, ranking, or a correct interpretation.

Reports include both Raw Representations, normalized values/states, per-field
profiles, unresolved fields, positional Step pairs, unpaired Step ids, and the
shared ordered normalized stateChange prefix. No missing values match in a prefix.
There is no inversion determination, semantic alignment, persistence, UI,
AI/API, embeddings, global score, multi-resolution, or MACULA/SVO dependency.
Human review against Scripture is still required.

Run `npm test -- tests/core/fingerprint/fingerprintCompare.test.ts`.
The six fixtures are byte-exact copies from `fp_mvp01_reference_package.zip`,
whose provenance is TRANSCRIBED_FROM_CONVERSATION_RAW, not a Grok sandbox export.
Fixture/map SHA256 checks and the six pairwise profiles lock the reference behavior.
Scoped Git attributes prevent line-ending conversion of those seven frozen JSON files.
The package's report runner has an incorrect root/import path and supplied no
generated reports; parity was checked by invoking its comparator directly.

## Fingerprint SQLite persistence core V1

The separately authorized [persistence slice](docs/architecture/FINGERPRINT-SQLITE-PERSISTENCE-CORE-V1.md)
adds typed product-domain records and a Platform `SqliteFingerprintRepository`
over the existing sql.js runtime. It uses canonical Passage ranges and witness
references without copying Scripture text. Revisions are append-only; raw
observations, controlled resolutions, unadopted proposals, frozen vocabulary
and independent reviews remain distinct. Complete relational reconstruction is
verified after SQLite export/disposal/reopen. Callers own durable storage of
exported bytes; this slice adds no browser storage wiring, AI, UI or comparison
persistence and leaves FP-MVP-01 comparison/normalization unchanged.

F-1 remediation adds explicit opaque `artifactKey` identity: one Passage may
own multiple independent Fingerprint Artifacts, each with its own revision
sequence. Parallel analyst outputs are not automatically revisions of one
another. Same Passage/type/key resolves the original Artifact; a different key
resolves a different Artifact. Revision lineage cannot cross Artifacts.
SQLite schema version 2 rejects V1 databases without migration.
`review_decision` reviews one revision only, including arbitration/escalation
review types; complete multi-input calibration assessments remain deferred.

Run `npm test -- tests/platform/sqlite/SqliteFingerprintRepository.test.ts tests/core/fingerprint/fingerprintCompare.test.ts`.
F-1 remediation is implemented / pending independent re-audit, not independently
accepted. The original verdict remains `REJECT_PENDING_REMEDIATION`; historical
calibration import is not authorized until independent F-1 acceptance.
