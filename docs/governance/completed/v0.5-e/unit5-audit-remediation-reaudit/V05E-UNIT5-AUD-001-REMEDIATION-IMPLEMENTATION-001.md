# V0.5-E Unit #5 AUD-001 Remediation Implementation (R-C)

Record ID: V05E-UNIT5-AUD-001-REMEDIATION-IMPLEMENTATION-001

Gate: V0.5-E UNIT #5 AUD-001 REMEDIATION IMPLEMENTATION — R-C
(prompt V05E-UNIT5-AUD001-RC-IMPL-001).

Authority: `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-DECISION-0.1.0.md`
(R-C AUTHORIZED at checkpoint `00ffdb8e5a770804eb37ea63b6998cbf9121103c`);
finding record `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-INDEPENDENT-IMPLEMENTATION-AUDIT-001.md`.

Status after this gate: **V05E-UNIT5-AUD-001: REMEDIATION IMPLEMENTED /
PENDING CONTROLLED INDEPENDENT RE-AUDIT.** Unit #5 remains
IMPLEMENTED / INDEPENDENT AUDIT FAIL / PENDING RE-AUDIT / NOT
INDEPENDENTLY ACCEPTED. This record is implementation evidence, not
independent acceptance.

## 1. Entry verification

- Prompt: 132 non-empty lines (declared 132).
- HEAD `00ffdb8e…` on `master`; sole parent `d70019af…`; HEAD content
  exactly `AGENTS.md` + the R-C decision artifact; worktree, index,
  and untracked clean.
- `src` OID `ec35e0cb…` and `tests` OID `51f2fb74…` identical to
  `d70019af` and `83ad6195` (and to audited `8029b4ee`).
- Source confirmation: `recover()` guarded only
  `pending-known-noncommit` and replaced the coordinator after
  asynchronous hydration; the Recover control was enabled during
  `saving`. Structural conditions of AUD-001 present.

## 2. Predecessor failure proof

Temporary detached worktree at `00ffdb8e…` (outside the repository,
`node_modules` junctioned), running the audit reproducer as a
temporary test file; removed afterwards (`git worktree remove`,
`git worktree prune`; active worktree never modified or reset).

- Test double: `admit()` held in `saving`; `recover()` began stale
  hydration during saving (`operation === "recovering"`); after S1
  acknowledgment the stale empty S0 load settled; `recover()` returned
  `{ status: "ok" }`, admission `ready` with stale S0, and a competing
  `decision-2` admission was **acknowledged** from the stale state.
- Real `IndexedDbEvidencePersistence` (fake-indexeddb, delivery-gated
  wrapper, adapter semantics unchanged): `recover()` returned `ok`,
  competing S2 → `known-non-commit` (`Acknowledged Decision
  "decision-1" was removed or changed`), admission
  `pending-known-noncommit`, retry → `known-non-commit`, `recover()` →
  blocked, durable dataset = `["decision-1"]`. The audited wedge was
  reproduced.
- Additionally, the committed regressions of this gate were executed
  against the predecessor source in a second temporary worktree: 4
  failed (programmatic recover-during-save; recovery after uncertain
  settlement pre-check; real-adapter integration; component Recover
  reflection) and 15 passed; all 19 pass with R-C.

## 3. R-C implementation

Primary surface: `src/application/evidence/EvidenceWorkbenchService.ts`.

Safe-to-recover predicate
`#coordinatorReplacementUnsafeReason(point)`, derived solely from the
accepted public `EvidenceAdmissionCoordinator` snapshot and the public
`EvidenceStartupCoordinator` snapshot:

- `saving` → unsafe (in-flight persistence owned by the current
  instance).
- `pending-known-noncommit` → unsafe (exact pending S1 must be retried
  first; pre-existing guard retained).
- At `before-replacement` only: `acknowledged-needs-startup-refresh`
  with `startup.status === "not-started"` or
  `startup.attempt <= startupAttemptAtAcknowledgment` → unsafe (the
  hydrated READY is not strictly later than the attempt current at
  acknowledgment; Unit #4 CREAUD3-001 freshness rule applied through
  public state, not duplicated). The rule is not applied
  `before-hydration` because a stale READY equal to the acknowledgment
  attempt is exactly the state recovery must be allowed to leave by
  starting a strictly later attempt.

`recover()`:

1. If an operation is already in flight, return its promise
   (unchanged).
2. Evaluate the predicate **before hydration**; if unsafe, return
   `{ status: "blocked", error }` without starting hydration.
3. Run the recovery hydration (`startup.hydrate()`, which publishes
   `loading` with a new attempt synchronously, so Unit #4 blocks any
   new admission for the duration).
4. Evaluate the predicate again **immediately before replacement**; if
   unsafe, return `blocked` without replacing the coordinator.
5. Replace the coordinator and report READY / not-READY as before.

No cancellation, abandonment, proposal regeneration, last-write-wins,
stale-load overwrite, inferred persistence success, polling, delay, or
timeout was introduced. `hydrate()`, `admit()`, `retryPending()`, and
`#replaceAdmissionCoordinator()` are unchanged. AUD-004
(`acknowledged-needs-startup-refresh` resynchronization via
`hydrate()`) was not implemented; no frozen requirement violation was
exposed that required it.

Coordinator contract exposure: **none**. Existing public state
(`saving`, `pending-known-noncommit`,
`acknowledged-needs-startup-refresh.startupAttemptAtAcknowledgment`,
startup `attempt`) was sufficient. `EvidenceAdmissionCoordinator.ts`,
`EvidenceStartupCoordinator.ts`, `evidencePersistence.ts`, Core, and
the persistence adapter are byte-identical to entry HEAD.

UI reflection (`src/components/EvidenceWorkbench.tsx`): the "Recover
Evidence readiness" button is additionally disabled while admission is
`saving` or `pending-known-noncommit`. This mirrors the service guard
and is not the correctness mechanism; the component test asserts that
programmatic `recover()` fails closed in both states regardless of the
button.

## 4. Changed paths

| Path | Classification |
|---|---|
| `src/application/evidence/EvidenceWorkbenchService.ts` | R-C production correction |
| `src/components/EvidenceWorkbench.tsx` | R-C UI reflection (non-guard) |
| `tests/application/evidence/EvidenceWorkbenchService.test.ts` | AUD-002 regressions (4) + bounded AUD-003 regressions (4) |
| `tests/application/evidence/EvidenceWorkbenchServiceIndexedDb.test.ts` (new) | AUD-002 real-adapter integration regression |
| `tests/components/EvidenceWorkbench.test.tsx` | AUD-002 UI-reflection + programmatic fail-closed regression |
| `AGENTS.md` | finding-status documentation |
| `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-IMPLEMENTATION-001.md` (new) | evidence record |

## 5. Regressions added

AUD-002 (service, `describe("R-C recovery/mutation serialization …")`):

1. `fails closed on programmatic recover() while a save is in flight
   and never publishes stale S0 after S1 acknowledgment` — save held;
   stale load available; `recover()` → `blocked`, zero load calls,
   operation idle, admission still `saving`; after acknowledgment
   admission `ready` with `["decision-1"]`; subsequent `decision-2`
   proposal is derived from S1 and supersedes `decision-1` (no
   competing S2 from stale state).
2. `does not replace the coordinator when it becomes unsafe while
   recovery hydration is in flight` — admission attempted during the
   recovery hydration is blocked `not-ready` by Unit #4 (no save can
   get behind recovery), recovery then completes normally.
3. `blocks recovery replacement from a hydration that is not strictly
   later than the acknowledgment attempt, then recovers on a later
   attempt` — read-only hydrate (attempt 2) begins before
   acknowledgment; admission becomes
   `acknowledged-needs-startup-refresh`; stale attempt-2 READY does not
   replace the coordinator; `recover()` (attempt 3) loads durable S1,
   READY `startupSnapshot.attempt === 3`, and a valid admission
   follows.
4. `allows recovery once the in-flight save settles as uncertain` —
   recovery blocked during saving; after `uncertain-outcome`
   (`recovery-required`), `recover()` succeeds.

AUD-002 (integration, new file): `refuses recovery while a real save
is in flight and continues from durable S1 afterwards` — real
`IndexedDbEvidencePersistence` under fake-indexeddb with a
delivery-gated wrapper; `recover()` blocked with no load call; after
acknowledgment `recover()` → READY with `decision-1`/`evidence-1`;
`decision-2` acknowledged as a superseding Decision; durable store
holds `["decision-1","decision-2"]` with `supersedesDecisionId ===
"decision-1"`. No wedge.

AUD-002 (component): `reflects recovery unavailability while a save
is in flight and while a proposal is pending, mirroring the service
guard` — Recover disabled during `saving` and `pending-known-noncommit`;
programmatic `recover()` returns `blocked` in both states.

Bounded AUD-003 (service, `describe("bounded AUD-003 regressions")`):

1. Exact pending S1 preserved (same object) across read-only
   `hydrate()`; `recover()` blocked; exact retry re-saves the identical
   dataset (AC-31, Negative-38, Negative-51 at the service surface).
2. `retryPending()` blocked `recovery-required`; `hydrate()` leaves
   `recovery-required`; recovered READY dataset equals the loaded
   dataset, not the uncertain proposal (Negative-40, Negative-41/42,
   AC-33).
3. Failed recovery load (`read-failure`) → `recover()` blocked, startup
   `failed/evidence`, admission `not-ready`, mutation blocked; no empty
   substitution (Negative-43).
4. Save-path `previously-acknowledged-but-missing` → distinct admission
   status; `admit` and `retryPending` blocked with that reason (AC-22,
   AC-38, Negative-52).

AUD-004: unchanged OBSERVATION; not implemented.

## 6. Validation (R-C tree, before checkpoint)

| Command | Result |
|---|---|
| New Unit #5 regressions (`EvidenceWorkbenchService.test.ts`, `EvidenceWorkbenchServiceIndexedDb.test.ts`, `EvidenceWorkbench.test.tsx`) | 3 files, 19 tests PASS |
| Focused A: `npm test -- EvidenceWorkbenchService, EvidenceWorkbenchServiceIndexedDb, EvidenceStartupCoordinator, EvidenceAdmissionCoordinator, core/evidence/evidenceValidation, platform/browser/IndexedDbEvidencePersistence, application/research/ResearchService, platform/aloudbibles/dependencyDirection, architecture/researchDependencyDirection` | 9 files, 187 tests PASS |
| Focused B: `npm test -- components/EvidenceWorkbench, components/App, components/ResearchWorkbench, components/RepositoryStartup, components/ComparisonHistoryControls` | 5 files, 54 tests PASS |
| `npm test -- tests/architecture/researchDependencyDirection.test.ts` | 15/15 actual assertions PASS |
| `npx tsc -p tsconfig.json --noEmit` | PASS |
| `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck --jsx react-jsx` on the three touched/new test files | PASS |
| `npm run build` | PASS |
| `npm test` (repository default, complete corpus) | **34 files, 552 tests PASS; 20.6 s; no resource failure** — manifest `npx vitest list --filesOnly` = 34 files (prior 33 + new integration file); partition policy not required |
| `git diff --check` | PASS |

No heap, worker, timeout, runner, package, or script change.

## 7. Protected scope

`git diff --stat HEAD --` over `src/core`, `src/platform`,
`EvidenceStartupCoordinator.ts`, `EvidenceAdmissionCoordinator.ts`,
`evidencePersistence.ts`, `src/application/research`,
`src/application/comparison-history`, `src/App.tsx`, `src/main.tsx`,
`package.json`, `package-lock.json`, `vite.config.ts`,
`tsconfig*.json`, `docs/` (all frozen V0.5-E documents, validation
policy, OOM blocker history/evidence, R-A/R-B decision, independent
audit artifact, R-C decision artifact), accepted Unit #1–#4 test files,
`tests/core`, `tests/platform`, `tests/architecture`: **empty**. All
temporary worktrees, junctions, probes, and logs were removed; no
temporary artifact is staged or committed.

## 8. Residual findings and next gate

- V05E-UNIT5-AUD-001: REMEDIATION IMPLEMENTED / PENDING CONTROLLED
  INDEPENDENT RE-AUDIT (not independently closed).
- V05E-UNIT5-AUD-002: remediation evidence added (pending re-audit).
- V05E-UNIT5-AUD-003: bounded regressions added (pending re-audit).
- V05E-UNIT5-AUD-004: unchanged OBSERVATION.

Next gate (exact): **V0.5-E UNIT #5 AUD-001 CONTROLLED INDEPENDENT
RE-AUDIT**. It must independently verify AUD-001, AUD-002, bounded
AUD-003, regression adequacy, and protected scope, and must not inherit
acceptance from this implementation gate.
