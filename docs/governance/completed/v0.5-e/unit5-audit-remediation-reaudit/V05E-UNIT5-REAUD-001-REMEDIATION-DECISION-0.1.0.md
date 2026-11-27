# V0.5-E Unit #5 REAUD-001 Remediation Decision (R-D)

Version: 0.1.0

Status: **REMEDIATION DECISION — AUTHORIZED SCOPE (NOT IMPLEMENTED)**

Gate: V0.5-E UNIT #5 AUDIT-FINDING REMEDIATION DECISION —
V05E-UNIT5-REAUD-001 (prompt V05E-UNIT5-REAUD001-REMEDIATION-DECISION-001,
single-use; 139 non-empty lines verified against the declared total of
139).

This decision defines remediation semantics, authority, surfaces, and
required evidence only. It does **not** implement R-D, does not rerun
any audit, does not close V05E-UNIT5-REAUD-001 or V05E-UNIT5-AUD-001,
and does not independently accept Unit #5.

## 1. Finding authority

- Controlled re-audit record:
  `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-CONTROLLED-INDEPENDENT-REAUDIT-001.md`
  (verdict FAIL; checkpoint `e0a5dbd292117e622b388edba2a3116ab8eb17db`).
- Primary finding: **V05E-UNIT5-REAUD-001 — MAJOR / ACCEPTANCE-BLOCKING**
  (AUD-001 class).
- Related dispositions at entry: V05E-UNIT5-AUD-001 NOT INDEPENDENTLY
  CLOSED (audited entry remediated by R-C; underlying violation
  reproducible via REAUD-001); V05E-UNIT5-AUD-002 PARTIAL;
  V05E-UNIT5-AUD-003 CLOSED; V05E-UNIT5-AUD-004 OBSERVATION.
- Prior decision/implementation records (unchanged, remain in force):
  `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-DECISION-0.1.0.md`
  (R-C) and
  `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-IMPLEMENTATION-001.md`;
  original audit
  `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-INDEPENDENT-IMPLEMENTATION-AUDIT-001.md`.
- Frozen authority: `docs/architecture/V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`
  Sections 20–22 and 28.2–28.4; INV-21, INV-22; AC-29–AC-34;
  Negative-38, Negative-40–43, Negative-51; AuditTarget-11;
  `docs/architecture/V0.5-E-PHASE-DEFINITION-0.1.0.md`;
  V05E-UNIT5-IMPL-TASK-001; accepted Unit #4 freshness contract
  (V05E-IMPL4-CREAUD3-001, CLOSED) and USER-APPROVED D8-KNF Model C.

## 2. Entry verification

- HEAD `e0a5dbd2…` on `master`; sole parent `eb50c69d…`; HEAD content
  exactly `AGENTS.md` + the controlled re-audit artifact; worktree,
  index, and untracked clean.
- `git diff --stat eb50c69d HEAD -- src tests package.json
  package-lock.json vite.config.ts tsconfig.json tsconfig.node.json`:
  empty. `src` OID `2d1466dd…`, `tests` OID `9a3b063b…` identical to
  `eb50c69d`. No remediation occurred after the re-audit.

## 3. Confirmed race (source verification at entry HEAD)

`src/application/evidence/EvidenceWorkbenchService.ts`:

- `recover()` (line 91): returns an in-flight operation promise if any;
  evaluates `#coordinatorReplacementUnsafeReason("before-hydration")`
  (unsafe: `saving`, `pending-known-noncommit`); runs
  `await this.#startup.hydrate()`; evaluates the predicate again at
  `"before-replacement"` (additionally unsafe:
  `acknowledged-needs-startup-refresh` with `startup.attempt <=
  startupAttemptAtAcknowledgment`); otherwise calls
  `#replaceAdmissionCoordinator()` (line 109), which constructs a new
  `EvidenceAdmissionCoordinator` from the **current startup snapshot**.
- The predicate returns `null` (safe) for admission status `ready`
  unconditionally (line 197). The service holds no record of whether an
  acknowledged mutation occurred between recovery start and replacement.
- `admit()` / `retryPending()` wrappers observe the mutation result only
  after `await this.#admission.admit(...)`, i.e., in a continuation that
  is **not** ordered before `recover()`'s post-hydration continuation.

`src/application/evidence/EvidenceStartupCoordinator.ts` (accepted,
unchanged): `hydrate()` increments `#attempt` and publishes `loading`
synchronously before its first `await`; READY is published
synchronously inside `loadEvidence()` before `hydrate()` resolves.

`src/application/evidence/EvidenceAdmissionCoordinator.ts` (accepted,
unchanged): `#readyForAdmission()` synchronizes a `ready` coordinator to
the current startup READY snapshot; `#saveProposal()` publishes
`saving` synchronously, awaits persistence, then synchronously publishes
`ready` (startup object unchanged) or `acknowledged-needs-startup-refresh`
(startup object changed) **before** returning `{ status: "acknowledged" }`.
Every publication is delivered synchronously to subscribers. The only
transitions out of `saving` into `ready` or
`acknowledged-needs-startup-refresh` are acknowledgment outcomes; `ready`
is also published (from non-`saving` states) by synchronization in
`#readyForAdmission()`, which is not an acknowledgment.

Exact P3 sequence (public behavior; reproduced by the re-audit on HEAD
and on the R-C predecessor):

1. Startup READY (attempt 1, dataset S0); admission `ready`.
2. `recover()`: pre-hydration check safe; `startup.hydrate()` publishes
   `loading` (attempt 2); the load captures S0.
3. Unit #3 publishes READY (attempt 2, S0) synchronously; the service
   republishes; a synchronous subscriber calls `service.admit(S1)`.
4. The current coordinator synchronizes to the attempt-2 READY,
   proposes S1 from S0, publishes `saving`, awaits persistence.
5. Persistence settles `acknowledged` within the same microtask drain;
   the coordinator publishes `ready` S1 (startup object unchanged) —
   before `recover()`'s continuation runs.
6. `recover()` continues: post-check sees `ready` → safe →
   `#replaceAdmissionCoordinator()` builds a new coordinator from the
   startup snapshot (attempt 2, **S0**). `recover()` returns `ok`.
   Authoritative READY now shows S0 while durable is S1.
7. `admit(S2)` proposes from S0; with a permissive persistence S2 is
   acknowledged without S1's records (durable loses them); with the
   accepted adapter S2 is rejected at persistence and the service wedges
   around a false authoritative S0.

The accepted `IndexedDbEvidencePersistence` currently avoids step 5
only because its write spans macrotasks, so the post-check observes
`saving`. That is latency, not a correctness mechanism; the R-C decision
(3.2) already forbids timing as the correctness basis. **Current source
does not contradict REAUD-001.**

## 4. Remediation unit R-D — recovery attempt freshness witness

### 4.1 Authorized correction

Exactly one new remediation unit, R-D, at the Unit #5 orchestration
boundary: `recover()` MUST be able to determine causally — not from a
single-instant state check — whether any acknowledged semantic mutation
occurred after the recovery attempt's authoritative load began and
before coordinator replacement, and MUST fail closed if so.

### 4.2 Witness semantics

- The **acknowledgment witness** is a monotonic, strictly increasing
  generation (counter/epoch) owned by the Unit #5 orchestration
  lifetime (the `EvidenceWorkbenchService` instance).
- It advances by exactly one on **every acknowledged semantic
  mutation** of the Evidence dataset: a successful first admission, a
  successful superseding admission, and a successful exact retry — i.e.,
  each time the accepted coordinator publishes an acknowledgment outcome
  (`ready` or `acknowledged-needs-startup-refresh` reached from
  `saving`, the publication that accompanies a `status: "acknowledged"`
  mutation result).
- It MUST NOT advance on `known-non-commit`, `uncertain-outcome`,
  `rejected` (proposal-invalid / evolution-invalid), any `blocked`
  result, `previously-acknowledged-but-missing`, read-only hydration,
  READY synchronization inside `#readyForAdmission()`, startup
  transitions, or coordinator replacement.
- The witness MUST be observed **synchronously at publication time**
  (e.g., through the service's existing subscription to the accepted
  coordinator's public snapshot transitions), not from the awaited
  result of `admit()` / `retryPending()`, because that continuation is
  not ordered before the recover continuation (Section 3).
- Ordinary READY never proves the hydrated view is current; only an
  unchanged witness across the recovery attempt does.
- An implementation MAY additionally capture the coordinator context
  (instance identity and snapshot object) at recovery start and require
  compatibility at commit; this supplements, and does not replace, the
  witness.

### 4.3 Lifetime and update rule

- Witness lifetime spans at least the full `EvidenceWorkbenchService`
  instance, across every `#replaceAdmissionCoordinator()`.
- Coordinator replacement MUST preserve the witness history: a new
  coordinator is not a fresh epoch. Subscriptions used to observe
  acknowledgment MUST be re-established on each replacement so that
  acknowledgments on the new instance continue to advance the same
  witness.
- The witness MUST never reset, regress, or become incomparable within
  the service lifetime. If an implementation cannot prove the witness
  current (e.g., observation gap during replacement), recovery MUST
  treat it as changed.
- If accepted public snapshot transitions prove insufficient to observe
  acknowledgment reliably, the **only** additional exposure authorized
  is the smallest read-only application-layer signal from
  `EvidenceAdmissionCoordinator` (for example a monotonically increasing
  acknowledged-mutation count on the public snapshot, or a read-only
  acknowledgment notification), preserving every accepted transition,
  identity, and freshness semantic and covered by committed regressions.
  No new Unit #4 state machine is authorized.

### 4.4 Recovery start/commit rule

Before hydration, `recover()` MUST:

1. return any in-flight operation promise (unchanged);
2. satisfy the R-C pre-hydration safe-to-recover rule (`saving` and
   `pending-known-noncommit` → `blocked`, no hydration);
3. capture the current acknowledgment witness value and the current
   coordinator context.

After `startup.hydrate()` resolves, `recover()` MUST, in order:

4. re-evaluate the R-C post-hydration safe-state rule (including the
   `acknowledged-needs-startup-refresh` strictly-later attempt rule);
5. compare the current witness to the captured value and the current
   coordinator context to the captured context;
6. replace the coordinator **only if** the R-C checks pass, the witness
   is unchanged, the context is compatible, and accepted freshness
   requirements are satisfied — so the loaded data remains eligible to
   establish authoritative READY;
7. otherwise return `{ status: "blocked", error }` with a distinct
   reason, leave the current coordinator and its authoritative state
   intact, and publish nothing as newly authoritative.

A failed recovery MUST NOT publish empty state, stale state, a merged
state, or a regenerated proposal. A later `recover()` whose hydration
begins after the latest acknowledgment and whose witness remains
unchanged MUST succeed under the accepted freshness rules (safe recovery
after settlement is preserved).

### 4.5 Authority model

- Unit #4 remains the sole serialized mutation and freshness authority
  for admission attempts, persistence outcomes, pending exact retry,
  and post-acknowledgment startup freshness.
- R-D observes accepted public state/events and maintains minimal
  orchestration metadata; it MUST NOT decide persistence outcomes,
  recreate or duplicate Unit #4 transitions, or alter Unit #4 state.
- Safety MUST NOT be inferred from timing, database latency, microtask
  order, UI state, or the absence of `saving` at a single instant.
- NOT authorized: cancellation, abandonment, rollback, proposal
  regeneration, last-write-wins, stale merge, inferred persistence
  success, or any mutation suppression beyond fail-closed recovery
  replacement.
- The witness MUST NOT reset or regress when coordinator identity
  changes.

### 4.6 Interaction with R-C

- R-C pre-hydration rejection for `saving` / `pending-known-noncommit`
  is preserved verbatim.
- R-C post-hydration safe-state recheck and the
  `acknowledged-needs-startup-refresh` strictly-later attempt rule are
  preserved verbatim.
- R-D supplements R-C with causal freshness; it does not replace,
  reorder, or weaken either R-C check. The witness covers acknowledgments
  that return the coordinator to ordinary `ready` as well as those that
  pass through `acknowledged-needs-startup-refresh` and back to READY
  before the recover continuation.
- `hydrate()`'s existing replacement rule (replace only from `not-ready`
  / `previously-acknowledged-but-missing`) was analyzed as not exposed to
  the P3 race because a fast acknowledgment leaves the coordinator
  `ready`, which `hydrate()` never replaces. Applying the same witness
  comparison to that path is permitted as defensive hardening without
  semantic change, but is not required by R-D.

## 5. V05E-UNIT5-REAUD-001 — required committed regressions

All at the Unit #5 public surface (`hydrate`, `recover`, `admit`,
`retryPending`, `subscribe`, `getSnapshot`), with the real
`ResearchService`, real `EvidenceWorkbenchService`, and accepted
coordinators; no private-field mutation.

1. **Deterministic P3 race**: recovery hydration captures S0; a
   synchronous subscriber admits S1 when the hydration READY publishes;
   persistence settles `acknowledged` before the recover continuation;
   the test MUST prove `recover()` returns `blocked` with the R-D reason,
   no coordinator replacement occurs, authoritative READY is S1 (same
   dataset identity the coordinator published), and the durable dataset
   is S1. The test MUST then attempt S2 and prove it is never acknowledged
   from stale S0: any acknowledged S2 derives from current S1 and
   preserves supersession/lineage (`supersedesDecisionId`), or S2 is
   blocked.
2. **Scheduling-varied fast acknowledgment race**: the same interleaving
   with persistence settlement varied across at least three schedules
   (immediately-resolved promise, one or more chained microtasks, and a
   macrotask such as `setTimeout(0)`), proving that in every schedule the
   outcome is one of: R-C post-check `blocked` (save still in flight), R-D
   witness `blocked` (acknowledged during the attempt), and never a
   replacement that publishes S0 after S1. Correctness MUST NOT depend on
   a specific persistence delay.
3. **Monotonic invalidation**: multiple acknowledged mutations (first
   admission, superseding admission, exact retry after known-non-commit)
   each advance the witness; a recovery attempt started before any of
   them fails closed; a recovery started after the latest acknowledgment
   succeeds with the durable dataset.
4. **Non-advancing outcomes**: known-non-commit, uncertain-outcome,
   proposal/evolution rejection, and blocked admissions do not advance
   the witness; a recovery that is otherwise safe (e.g., after
   `recovery-required`) still succeeds, and the uncertain path remains
   fail-closed until explicit recovery.
5. **Witness across replacement**: after a successful recovery replaces
   the coordinator, an acknowledgment on the new coordinator still
   advances the same witness and still invalidates a recovery attempt
   that began earlier; the witness never regresses.
6. **Three separate observable guard cases**: (a) R-C pre-hydration
   guard (`recover()` during `saving` → blocked, zero loads); (b) R-C
   post-hydration guard in an **actually unsafe** state (admission
   admitted during the hydration READY with a slow save → post-check
   `blocked` with the save-in-flight reason, no replacement, S1 READY
   after settlement); (c) R-D witness invalidation (case 1). Each case
   MUST be distinguishable by result reason.
7. **Safe recovery preserved**: R-C's safe-recovery-after-settlement
   tests and the real-adapter integration regression continue to pass
   unchanged.

## 6. V05E-UNIT5-AUD-002 — closure requirements

AUD-002 remains PARTIAL until all of the following are committed:

- Case 1 of Section 5 (deterministic P3 race) with **nondestructive
  predecessor-failure proof**: the regression MUST fail at `eb50c69d`
  (temporary detached worktree outside the repository, node_modules
  junctioned, removed afterwards; active worktree never reset) and pass
  only after R-D.
- Direct, separate coverage for the pre-hydration R-C guard, the
  post-hydration R-C guard in an actually unsafe state, and R-D witness
  invalidation (Section 5, case 6).
- Real `IndexedDbEvidencePersistence` coverage of the P3 interleaving
  where practical (existing `fake-indexeddb` infrastructure, adapter and
  schema untouched), recording the observed guard reason; the real
  adapter's slower timing is NOT accepted as proof of correctness —
  deterministic service-level control (cases 1–2) is mandatory.

## 7. V05E-UNIT5-AUD-003 and V05E-UNIT5-AUD-004

- AUD-003: CLOSED by the controlled re-audit; NOT reopened. If R-D
  changes alter any behavior covered by the AUD-003 regressions, those
  regressions MUST continue to pass unchanged; otherwise STOP and report.
- AUD-004: OBSERVATION; NOT promoted. `acknowledged-needs-startup-refresh`
  resynchronization via `hydrate()` MUST NOT be implemented solely for
  AUD-004.
- If R-D implementation exposes a concrete frozen requirement violation
  beyond REAUD-001, the implementation gate MUST STOP for separate
  authorization rather than expand scope.

## 8. Authorized implementation surfaces

- Primary: `src/application/evidence/EvidenceWorkbenchService.ts` and
  `tests/application/evidence/EvidenceWorkbenchService.test.ts`
  (plus `tests/application/evidence/EvidenceWorkbenchServiceIndexedDb.test.ts`
  for real-adapter coverage).
- Permitted only if necessary (Section 4.3): the smallest read-only
  `EvidenceAdmissionCoordinator` exposure or callback to observe
  acknowledged mutation advancement, with no change to accepted
  transition semantics, plus regressions in
  `tests/application/evidence/EvidenceAdmissionCoordinator.test.ts`
  proving existing behavior is unchanged.
- Permitted only to reflect status: `src/components/EvidenceWorkbench.tsx`
  and `tests/components/EvidenceWorkbench.test.tsx`. The UI MUST NOT own
  or compute the witness and MUST NOT be a correctness mechanism.
- NOT authorized: platform persistence or schema changes;
  `src/App.tsx` / `src/main.tsx` composition changes unless a minimal
  lifetime owner is strictly necessary — in which case the implementation
  record MUST document why the service-instance lifetime is insufficient.

## 9. Protected boundaries

Not to be modified: frozen Evidence identity, outcome, supersession,
cardinality, ResearchRun ownership, Model C (D8-KNF), persistence
outcomes, retry identity, and freshness semantics;
`src/core/evidence/**`, `src/platform/browser/IndexedDbEvidencePersistence.ts`,
`src/application/evidence/EvidenceStartupCoordinator.ts`,
`src/application/evidence/evidencePersistence.ts`; accepted Unit #1–#4
tests; the baseline-resource validation policy and the closed
V05E-VALBASE-OOM-001 history; the original independent audit, R-C
decision and implementation records, and the controlled re-audit
artifact; frozen documents under `docs/architecture/V0.5-E-*.md`. No
automatic admission, V0.5-F/V0.6/Claim/Compiler behavior,
cancellation/abandonment, or unrelated UI redesign. R-A scanner
protections and R-B composition rules MUST NOT be weakened.

## 10. Required implementation acceptance evidence

- Nondestructive predecessor-failure proof for the deterministic P3
  regression (Section 6).
- Committed REAUD-001 regressions (Section 5) and AUD-002 closure
  regressions (Section 6).
- Proof that the R-C original races remain blocked (programmatic and
  UI-mirrored recover during `saving`; real-adapter wedge) and that safe
  recovery after settlement remains functional.
- Proof of exact pending identity, retry-first behavior,
  competing-mutation blocking, uncertainty fail-closed,
  previously-acknowledged-missing distinction (startup and save paths),
  and Unit #4 stale-freshness non-regression.
- Focused Unit #5 tests; Unit #3 `EvidenceStartupCoordinator` and
  Unit #4 `EvidenceAdmissionCoordinator` suites; Evidence persistence
  and real-adapter integration; architecture/dependency tests
  (`tests/architecture/researchDependencyDirection.test.ts`,
  `tests/platform/aloudbibles/dependencyDirection.test.ts`); strict
  TypeScript (`npx tsc -p tsconfig.json --noEmit` and a strict check of
  touched test files); `npm run build`; `git diff --check`; and the
  complete current corpus (`npm test`). If default execution regresses
  into a non-assertion resource failure, apply
  `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`
  without redesign.
- Byte-identity proof for protected paths (Section 9) against this
  checkpoint.

## 11. Next gate

On success of this decision checkpoint, the next gate is exactly:

**V0.5-E UNIT #5 REAUD-001 REMEDIATION IMPLEMENTATION — R-D**

That gate may implement only R-D as authorized here. After R-D
implementation, a separate controlled independent re-audit is required;
implementation tests are not independent acceptance.

Status at this checkpoint: V05E-UNIT5-REAUD-001 OPEN (R-D AUTHORIZED /
NOT IMPLEMENTED); V05E-UNIT5-AUD-001 NOT INDEPENDENTLY CLOSED;
V05E-UNIT5-AUD-002 PARTIAL; V05E-UNIT5-AUD-003 CLOSED;
V05E-UNIT5-AUD-004 OBSERVATION. Unit #5 remains IMPLEMENTED /
INDEPENDENT AUDIT FAIL / CONTROLLED RE-AUDIT FAIL / PENDING REMEDIATION
/ NOT INDEPENDENTLY ACCEPTED. Units #1–#4 remain independently accepted.
V0.5-E remains IN PROGRESS; V0.6-A and Scripture Evidence Compiler
remain NOT AUTHORIZED.
