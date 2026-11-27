# V0.5-E Unit #5 REAUD-001 Remediation Implementation (R-D)

Record ID: V05E-UNIT5-REAUD-001-REMEDIATION-IMPLEMENTATION-001

Gate: V0.5-E UNIT #5 REAUD-001 REMEDIATION IMPLEMENTATION — R-D
(prompt V05E-UNIT5-REAUD001-RD-IMPL-001, single-use; 151 non-empty
lines verified against the declared total of 151).

Authority: `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-REMEDIATION-DECISION-0.1.0.md`
(R-D AUTHORIZED at checkpoint `a70a3083fd35c95cb120995852f28747c1f09ca1`);
finding record
`docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-CONTROLLED-INDEPENDENT-REAUDIT-001.md`.

Status after this gate: **V05E-UNIT5-REAUD-001: REMEDIATION IMPLEMENTED /
PENDING CONTROLLED INDEPENDENT RE-AUDIT ROUND 2.** V05E-UNIT5-AUD-001
remains NOT INDEPENDENTLY CLOSED; V05E-UNIT5-AUD-002 closure evidence is
added but awaits independent adjudication; AUD-003 remains CLOSED;
AUD-004 remains OBSERVATION. Unit #5 remains IMPLEMENTED / INDEPENDENT
AUDIT FAIL / CONTROLLED RE-AUDIT FAIL / PENDING RE-AUDIT / NOT
INDEPENDENTLY ACCEPTED. This record is implementation evidence, not
independent acceptance.

## 1. Entry verification

- HEAD `a70a3083…` on `master`; sole parent `e0a5dbd2…`; HEAD content
  exactly `AGENTS.md` + the R-D decision artifact; worktree, index, and
  untracked clean.
- `src` OID `2d1466dd…` and `tests` OID `9a3b063b…` identical to
  `e0a5dbd2` and `eb50c69d`; configuration identical.
- Source confirmation: `#coordinatorReplacementUnsafeReason` returned
  `null` for admission status `ready`; `recover()` held no record of
  acknowledgments occurring during the attempt; the only public
  acknowledgment indicators were the awaited mutation result and the
  synchronous `saving → ready | acknowledged-needs-startup-refresh`
  publication. The deterministic P3 sequence remained possible.

## 2. Predecessor failure proof (nondestructive)

The R-D regressions were written first and executed against the
unmodified pre-R-D source, then — after implementation — the final
committed test files were copied into a temporary detached worktree at
`eb50c69d36cc42931abbd86b36651e2a47d20412` (outside the repository,
`node_modules` junctioned; removed with `git worktree remove --force` and
`git worktree prune`; the active worktree was never reset).

Predecessor result (final test files, 28 tests): **4 failed / 24
passed**, each failing with `expected 'ok' to be 'blocked'`:

1. deterministic P3 race (acknowledged S1 returns to READY during the
   attempt);
2. scheduling variant "by direct async return (fastest path)";
3. monotonic multi-acknowledgment / replacement regression;
4. fast uncertain outcome during the attempt.

Observed predecessor P3 ordering (service publications during one
`recover()`), recorded by a temporary probe:

```text
recovering/startup=ready@1/admission=ready
recovering/startup=loading@2/admission=ready
recovering/startup=ready@2/admission=ready      <- hydration READY (S0)
recovering/startup=ready@2/admission=ready      <- coordinator synchronized
recovering/startup=ready@2/admission=saving     <- S1 write began
recovering/startup=ready@2/admission=ready      <- S1 acknowledged (still recovering)
idle/...                                        <- recover continuation ran afterwards
recover={"status":"ok"} first=acknowledged publishedREADY=[]
durableAfterS1=["decision-1"] second=acknowledged
S2proposed=["decision-2"] durableNow=["decision-2"]
```

Recovery captured stale S0; S1 was acknowledged and returned to ordinary
READY before the recover continuation; recovery replaced the coordinator
with S0 and returned `ok`; S2 derived from stale S0 omitted S1 and
overwrote the durable dataset. The scheduling variants with one or more
extra microtasks or a macrotask already passed on the predecessor
because the R-C `saving` post-check caught them; the real-adapter
regression also passed on the predecessor (write latency), which is why
deterministic service-level control is the mandatory evidence.

## 3. R-D implementation

Surface: `src/application/evidence/EvidenceWorkbenchService.ts` only. No
coordinator exposure, UI change, composition change, or persistence
change was needed.

### 3.1 Witness, owner, lifetime

Two private service-lifetime monotonic counters:

- `#acknowledgedMutationGeneration` — the acknowledgment witness;
- `#persistenceWriteGeneration` — the write-began context counter;

plus `#observedAdmissionSnapshot`, the last coordinator snapshot seen by
the service's subscription. The counters are owned by the
`EvidenceWorkbenchService` instance, are never reset, and are retained
verbatim across `#replaceAdmissionCoordinator()`; only
`#observedAdmissionSnapshot` is re-seeded with the new coordinator's
initial (never `saving`) snapshot so observation continues without a
false transition. A new coordinator is therefore not a fresh epoch.

### 3.2 Acknowledgment observation point (why it is causally sufficient)

`#observeAdmissionPublication()` runs inside the service's subscription
callback on **every** accepted coordinator publication, before the
service republishes. The accepted `EvidenceAdmissionCoordinator.#publish`
sets its snapshot and then calls listeners synchronously, inside
`#saveProposal()`'s continuation and before `{ status: "acknowledged" }`
is returned. Consequently the witness advances in the same synchronous
segment as the acknowledgment publication, which strictly precedes every
awaiting continuation queued after it — including `recover()`'s
post-hydration continuation. This is why the observation is placed on
the publication rather than on the awaited result of `admit()` /
`retryPending()` (the latter continuation is not ordered before the
recover continuation; Section 3 of the R-D decision).

Update rule, derived from the accepted coordinator's public transitions:

- `previous.status === "saving"` and `current.status ∈ { ready,
  acknowledged-needs-startup-refresh }` → `#acknowledgedMutationGeneration += 1`.
  Under the accepted coordinator these are exactly the acknowledgment
  outcomes (first admission, superseding admission, exact retry).
- `current.status === "saving"` → `#persistenceWriteGeneration += 1`
  (a persistence write began on the current coordinator).
- Known-non-commit (`saving → pending-known-noncommit`), uncertain
  (`saving → recovery-required`), previously-acknowledged-but-missing,
  startup-changed-before-persistence (`saving → not-ready`), rejected
  and blocked attempts (no `saving` publication), READY synchronization
  in `#readyForAdmission()` (`ready → ready`, `not-ready → ready`),
  startup transitions, and replacement never advance the acknowledgment
  witness.

### 3.3 Recovery start/commit rule

`recover()` now:

1. returns an in-flight operation promise if any (unchanged);
2. applies the R-C pre-hydration guard (`saving`,
   `pending-known-noncommit` → `blocked`, no hydration) (unchanged);
3. captures `RecoveryContext = { coordinator instance,
   acknowledgedMutationGeneration, persistenceWriteGeneration }`
   (`#captureRecoveryContext()`);
4. `await startup.hydrate()`;
5. applies the R-C post-hydration guard including the
   `acknowledged-needs-startup-refresh` strictly-later attempt rule
   (unchanged);
6. applies the R-D commit rule (`#recoveryContextStaleReason`): blocked
   with a distinct reason if the acknowledgment witness advanced, if a
   persistence write began, or if the coordinator instance changed;
7. only then replaces the coordinator and reports READY / not-READY as
   before.

A blocked recovery leaves the current coordinator and its authoritative
state intact and publishes nothing as newly authoritative. The
coordinator context is narrow (instance identity + the two counters) so
legitimate unchanged-context recoveries — including the existing R-C
regression in which an admission is merely blocked `not-ready` during
hydration — still succeed.

### 3.4 R-C preservation and non-goals

Both R-C checks are unchanged and run before the R-D comparison.
`hydrate()`, `admit()`, `retryPending()`, `#runOperation()`, the UI
component, `src/main.tsx`, `src/App.tsx`, Unit #3/#4 coordinators, Core,
and the persistence adapter are byte-identical to entry HEAD. No
cancellation, abandonment, rollback, proposal regeneration,
last-write-wins, stale merge, inferred persistence success, polling,
delay, or timing-based inference was introduced. The witness is not
exposed to the UI; tests assert behavior and blocked-reason text.

## 4. Changed paths

| Path | Classification |
|---|---|
| `src/application/evidence/EvidenceWorkbenchService.ts` | R-D production correction |
| `tests/application/evidence/EvidenceWorkbenchService.test.ts` | deterministic REAUD-001 regressions + AUD-002 closure regressions (12 tests) |
| `tests/application/evidence/EvidenceWorkbenchServiceIndexedDb.test.ts` | real-adapter REAUD-001 regression (1 test) |
| `AGENTS.md` | status reconciliation |
| `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-REMEDIATION-IMPLEMENTATION-001.md` (new) | R-D implementation evidence |

## 5. Regressions added

`describe("R-D recovery attempt freshness witness (V05E-UNIT5-REAUD-001 / AUD-002)")`
in `EvidenceWorkbenchService.test.ts`, using a synchronous subscriber that
admits exactly once when the recovery hydration's READY for a given
attempt is published (the only window in which Unit #4 can accept a
mutation during a recovery attempt):

1. **Deterministic P3** — `recover()` → `blocked` with the witness reason;
   S1 `acknowledged`; published READY is the exact acknowledged S1 object
   synchronized to attempt 2 (no replacement); one save; S2 →
   `acknowledged` with `["decision-1","decision-2"]`,
   `supersedesDecisionId === "decision-1"`, evidence `["evidence-1"]`,
   and S1's decision preserved by content. *Fails on predecessor.*
2. **Scheduling variants** (`it.each`, five): save settling by direct
   async return (fastest path), as an adopted already-resolved promise,
   after one microtask, after three microtasks, after a macrotask. In
   every schedule recovery is `blocked` (witness or R-C save-in-flight
   reason, never `ok`), S1 is authoritative at attempt 2, and S2 derives
   from S1. *Fastest path fails on predecessor; the others document the
   R-C guard.*
3. **Monotonic multi-acknowledgment across replacement** — attempt 1
   raced by S1 → blocked (witness); ordinary S2 acknowledged; clean
   recovery (attempt 3) → `ok`, coordinator replaced with
   `["decision-1","decision-2"]`; attempt 4 on the **new** coordinator
   raced by S3 → blocked (witness), proving no reset; final clean recovery
   (attempt 5) → `ok` with all three decisions and correct supersession.
   *Fails on predecessor.*
4. **Fast known-non-commit in the window** — recovery blocked by the R-C
   pending-proposal reason (not the witness); competing admission
   blocked `pending-proposal`; exact retry re-saves the identical object;
   subsequent clean recovery `ok`.
5. **Fast uncertain in the window** — recovery blocked by the
   write-began context reason (not the witness); `recovery-required`
   keeps `admit`/`retryPending` blocked; a later clean recovery `ok`
   with the loaded dataset at attempt 3. *Fails on predecessor.*
6. **Rejected/blocked attempts do not advance** — an admission blocked
   `not-ready` during `loading` and a `proposal-invalid` rejection at
   READY leave zero saves and recovery `ok` at attempt 2.
7. **AUD-002: R-C post-hydration guard in an actually unsafe state** — a
   slow save admitted at the hydration READY → recovery blocked with the
   save-in-flight reason, admission still `saving`, operation idle; after
   settlement READY S1 at attempt 2; clean recovery `ok` at attempt 3.
8. **AUD-002: R-C pre-hydration guard** — programmatic `recover()` during
   `saving` → blocked, zero load calls, identical `saving` snapshot
   object, startup attempt unchanged.

`EvidenceWorkbenchServiceIndexedDb.test.ts` (real
`IndexedDbEvidencePersistence` under `fake-indexeddb`, adapter unchanged):

9. **R-D real-adapter race** — the P3 interleaving against the real
   adapter; recovery `blocked` (whichever guard fires; adapter latency is
   not relied upon), S1 authoritative at attempt 2, S2 acknowledged from
   S1, clean recovery `ok` at attempt 3, durable
   `["decision-1","decision-2"]` with correct supersession and evidence.
   *Passes on predecessor (timing); recorded as non-discriminating.*

Existing R-C and bounded AUD-003 regressions are unchanged and pass.

## 6. Validation (R-D tree, before checkpoint)

| Command | Result |
|---|---|
| New R-D/AUD-002 regressions on pre-R-D source (first run, service file only) | 3 failed, then 4 after adding the fastest-path schedule — all `expected 'ok' to be 'blocked'` |
| Predecessor worktree `eb50c69d` with final test files (28 tests) | 4 failed / 24 passed (Section 2); worktree removed |
| `npx vitest run EvidenceWorkbenchService EvidenceWorkbenchServiceIndexedDb` | 2 files, 28 tests PASS |
| Focused A: `npx vitest run EvidenceWorkbenchService EvidenceWorkbenchServiceIndexedDb EvidenceStartupCoordinator EvidenceAdmissionCoordinator core/evidence/evidenceValidation platform/browser/IndexedDbEvidencePersistence application/research/ResearchService platform/aloudbibles/dependencyDirection architecture/researchDependencyDirection` | 9 files, 200 tests PASS |
| Focused B: `npx vitest run components/EvidenceWorkbench components/App components/ResearchWorkbench components/RepositoryStartup components/ComparisonHistoryControls` | 5 files, 54 tests PASS |
| Architecture assertions (`researchDependencyDirection` 15, `aloudbibles/dependencyDirection` 5) | PASS |
| `npx tsc -p tsconfig.json --noEmit` | PASS |
| `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck --jsx react-jsx` on the two touched test files and `tests/components/EvidenceWorkbench.test.tsx` | PASS |
| `npm run build` | PASS (built in 1.78 s) |
| `npm test` (repository default, complete corpus) | **34 files, 565 tests PASS; 26.63 s; no resource failure** — manifest `npx vitest list --filesOnly` = 34 files; every manifest file executed; partition policy not required |
| `git diff --check` | PASS |

No heap, worker, timeout, runner, package, or script change.

## 7. Protected scope

`git diff --stat HEAD --` over `src/core`, `src/platform`,
`EvidenceStartupCoordinator.ts`, `EvidenceAdmissionCoordinator.ts`,
`evidencePersistence.ts`, `src/application/research`,
`src/application/comparison-history`, `src/App.tsx`, `src/main.tsx`,
`src/components`, `package.json`, `package-lock.json`, `vite.config.ts`,
`tsconfig*.json`, `tests/core`, `tests/platform`, `tests/architecture`,
`tests/application/research`, accepted Unit #3/#4 test files,
`tests/components`, and `docs/` (frozen V0.5-E documents, validation
policy, OOM blocker history/evidence, R-A/R-B decision, original
independent audit, R-C decision/implementation, controlled re-audit
artifact, R-D decision): **empty** before adding this record and the
AGENTS.md reconciliation. All temporary worktrees, junctions, probes,
and logs were removed; nothing temporary is staged or committed.

## 8. Residual findings and next gate

- V05E-UNIT5-REAUD-001: REMEDIATION IMPLEMENTED / PENDING CONTROLLED
  INDEPENDENT RE-AUDIT ROUND 2 (not independently closed).
- V05E-UNIT5-AUD-001: NOT INDEPENDENTLY CLOSED (pending Round 2).
- V05E-UNIT5-AUD-002: closure evidence added (Section 5, items 1–3 and
  7–9); awaits independent adjudication.
- V05E-UNIT5-AUD-003: CLOSED; bounded regression set re-run and passing;
  not reopened.
- V05E-UNIT5-AUD-004: unchanged OBSERVATION; not implemented.
- No additional frozen requirement violation was exposed.

Next gate (exact): **V0.5-E UNIT #5 REAUD-001 CONTROLLED INDEPENDENT
RE-AUDIT — ROUND 2**. It must independently re-create the P3/TOCTOU
attacks, adjudicate REAUD-001 and AUD-002, confirm AUD-003/AUD-004
dispositions, verify protected scope, and must not inherit acceptance
from this implementation gate.
