# V0.5-E Unit #5 AUD-001 Remediation Decision

Version: 0.1.0

Status: **REMEDIATION DECISION — AUTHORIZED SCOPE (NOT IMPLEMENTED)**

Gate: V0.5-E UNIT #5 AUDIT-FINDING REMEDIATION DECISION —
V05E-UNIT5-AUD-001 (prompt V05E-UNIT5-AUD001-REMEDIATION-DECISION-001).

This decision defines remediation boundaries only. It does not
implement the remediation, does not rerun the independent audit, does
not mark V05E-UNIT5-AUD-001 remediated, and does not independently
accept Unit #5.

## 1. Finding authority

- Independent audit record:
  `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-INDEPENDENT-IMPLEMENTATION-AUDIT-001.md`
  (verdict FAIL; checkpoint `d70019af93696c26740f878414c53ac63e6cea57`).
- Primary finding: **V05E-UNIT5-AUD-001 — BLOCKER** (demonstrated
  semantic defect).
- Related findings: V05E-UNIT5-AUD-002 (MAJOR, TEST-GAP),
  V05E-UNIT5-AUD-003 (MINOR, TEST-GAP), V05E-UNIT5-AUD-004
  (OBSERVATION).
- Frozen authority: `docs/architecture/V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`
  Sections 20–22 and 28.2–28.4; INV-21, INV-22; AC-29–AC-34;
  Negative-38, Negative-40–43, Negative-51; AuditTarget-11;
  `docs/architecture/V0.5-E-PHASE-DEFINITION-0.1.0.md`;
  V05E-UNIT5-IMPL-TASK-001; accepted Unit #4 freshness contract
  (V05E-IMPL4-CREAUD3-001, CLOSED) and USER-APPROVED D8-KNF Model C.

## 2. Confirmed race (source verification at entry HEAD)

Entry HEAD `d70019af…` (sole parent `83ad6195…`); `src`, `tests`, and
configuration are byte-identical to `83ad6195…` and to the audited
implementation checkpoint `8029b4ee…`. No remediation has occurred
since the audit.

`src/application/evidence/EvidenceWorkbenchService.ts`:

- `recover()` (line 91) returns the existing operation promise if one
  is in flight, returns `blocked` only when the admission snapshot is
  `pending-known-noncommit` (line 93), then runs
  `await this.#startup.hydrate()` followed unconditionally by
  `this.#replaceAdmissionCoordinator()` (lines 101–102).
- `#replaceAdmissionCoordinator()` (lines 160–167) unsubscribes from
  the current `EvidenceAdmissionCoordinator` and constructs a new
  instance from the current startup snapshot, discarding the previous
  instance's serialized-mutation ownership (`#activeMutationId`,
  `#activeOperation`) and its post-acknowledgment attempt record
  (`acknowledged-needs-startup-refresh.startupAttemptAtAcknowledgment`).
- `hydrate()` (lines 75–89) replaces the coordinator only when startup
  is READY and admission is `not-ready` or
  `previously-acknowledged-but-missing`; it does not replace during
  `saving`, `pending-known-noncommit`, `recovery-required`, `ready`, or
  `acknowledged-needs-startup-refresh`.
- `admit()` / `retryPending()` (lines 113–131) delegate to whichever
  coordinator instance `this.#admission` references at call time; a
  mutation started on a replaced instance continues to completion on
  that instance and its result is still returned to the caller.

`src/application/evidence/EvidenceAdmissionCoordinator.ts` (accepted,
unchanged): `admit()` is synchronous from `#beginMutation()` through
`#readyForAdmission()`, Core proposal/validation, and the `saving`
publication, up to `await this.#persistence.save(...)`; after the save
settles it synchronously publishes the terminal snapshot
(`ready`, `acknowledged-needs-startup-refresh`,
`pending-known-noncommit`, `previously-acknowledged-but-missing`,
`recovery-required`) before `#endMutation()`. Therefore the public
snapshot status `saving` is a complete indicator that the instance
owns an in-flight semantic mutation whose completion can affect
authoritative Evidence state.

`src/components/EvidenceWorkbench.tsx`: the "Recover Evidence
readiness" button (line 223) is disabled only by
`evidence.operation !== "idle"`, so it is enabled while admission is
`saving`.

Conclusions:

1. `recover()` is currently callable while the admission coordinator
   is `saving` — both from the UI and programmatically.
2. `recover()` can replace coordinator identity while an operation
   from the old coordinator remains in flight.
3. A hydration that read storage before the in-flight write committed
   can publish stale S0 as READY after S1 acknowledgment, and the new
   coordinator will treat that stale S0 as authoritative, bypassing
   the accepted Unit #4 freshness protection. The audit reproduced
   this against a test double (competing S2 acknowledged) and against
   the accepted `IndexedDbEvidencePersistence` (S2 rejected at
   persistence; service wedged in `pending-known-noncommit` with a
   false authoritative S0, unretryable proposal, blocked `recover()`,
   and no `hydrate()` exit).

Current source does not contradict AUD-001.

## 3. Remediation unit R-C — recovery/mutation serialization

### 3.1 Authorized correction

A minimal Unit #5 orchestration-layer correction ensuring that
recovery cannot supersede, replace, or publish over an
`EvidenceAdmissionCoordinator` instance while that instance owns an
in-flight semantic mutation, and that no stale hydration can become
authoritative after an acknowledgment.

Unit #4 remains the sole serialized mutation and freshness authority.
Unit #5 MUST NOT duplicate the Unit #4 state machine; it MAY only
consult accepted public coordinator state to decide whether
coordinator replacement is safe.

### 3.2 Safe-to-recover rule

The implementation MUST use an explicit safe-to-recover predicate
derived from accepted public state (or an equivalently narrow
serialization mechanism that exposes no persistence authority to the
UI). The predicate MUST evaluate to **unsafe** at least when the
current admission snapshot status is:

- `saving` (in-flight persistence owned by the current instance);
- `pending-known-noncommit` (exact pending S1 must be retried first;
  existing behavior preserved).

When unsafe, `recover()` MUST fail closed with an explicit `blocked`
result (no hydration side effect is required, but any hydration that
does run MUST NOT lead to coordinator replacement) — regardless of UI
button state, i.e. correctness MUST hold for programmatic calls.

The predicate MUST be evaluated **both** before starting the recovery
hydration **and** again immediately before `#replaceAdmissionCoordinator()`
(after the hydration settles). If the predicate became unsafe in
between, recovery MUST NOT replace the coordinator and MUST return
`blocked`.

Coordinator identity MUST NOT be replaced until the previous instance
has no in-flight mutation whose completion can affect authoritative
Evidence state. Public `saving` is sufficient for this determination
under the accepted coordinator; if later implementation shows accepted
public state is insufficient, only the smallest application-layer
exposure of "replacement is safe" from accepted coordinator code is
authorized, with no change to Unit #4 semantics and with explicit
regression coverage.

Polling, arbitrary delays, time-based retry, and UI disabling as the
sole correctness mechanism are NOT authorized.

### 3.3 Post-acknowledgment freshness rule

After a mutation is acknowledged, any recovery or hydration used to
establish authoritative READY MUST satisfy the accepted Unit #4
freshness rule (CREAUD3-001): the READY snapshot MUST come from a
startup attempt strictly later than the attempt current at
acknowledgment. Concretely:

- `recover()` MUST NOT define success from, or build a replacement
  coordinator on, a hydration that began before the relevant
  acknowledgment.
- Because recovery is blocked while `saving`, a recovery hydration
  always begins after any acknowledgment on the current instance;
  additionally, if the current instance is in
  `acknowledged-needs-startup-refresh`, replacement MUST require
  `startup.attempt > startupAttemptAtAcknowledgment` for the READY
  snapshot used, or otherwise fail closed.
- Stale-load overwrite, last-write-wins, inferred persistence success,
  cancellation, abandonment, and silent proposal regeneration are NOT
  authorized.

### 3.4 Preserved behavior (must not regress)

- Known non-commit: exact pending S1 identity and content retained;
  retry-first; competing semantic mutation blocked (INV-22, AC-29–31,
  Negative-38, Negative-51).
- Uncertain outcome: `recovery-required` fail-closed until explicit
  recovery (AC-32–34, Negative-40–42).
- `startup-refresh-required` freshness behavior of Unit #4.
- `previously-acknowledged-but-missing` remains distinct and
  mutation-blocked (AC-22, AC-38, INV-17, Negative-52).
- Explicit user action remains the only admission path (AC-36).
- Recovery remains possible through the authorized path once the
  unsafe in-flight state has resolved and freshness is satisfied.

## 4. V05E-UNIT5-AUD-002 — required closure (regression evidence)

AUD-002 is included in the R-C scope as mandatory evidence for
AUD-001. Required committed tests:

1. **Service-level race test**: `recover()` starts while a save is in
   flight; the recovery load obtains/prepares stale S0 before S1
   acknowledgment; S1 is then acknowledged; the stale load settles.
   The test MUST prove: `recover()` fails closed (or does not replace
   the coordinator); stale S0 does not become authoritative after S1
   acknowledgment; no competing S2 mutation derived from stale S0 is
   acknowledged; the published authoritative dataset after settlement
   matches the acknowledged S1 (or the coordinator is in
   `acknowledged-needs-startup-refresh` pending a strictly later
   READY).
2. **Programmatic unsafe-state test**: `recover()` invoked directly
   (not via UI) during `saving` returns `blocked` and performs no
   coordinator replacement.
3. **Safe recovery after settlement test**: after the save settles,
   a subsequent `recover()` (or the authorized path) re-establishes
   READY from a strictly later attempt and permits a valid subsequent
   admission.
4. **Real-adapter integration regression**: the audited wedge path
   against `IndexedDbEvidencePersistence` under the existing
   `fake-indexeddb` infrastructure (as the audit's Probe B did), proving
   the service is not left in `pending-known-noncommit` with a false
   authoritative S0. If this proves impractical under existing test
   infrastructure, an equivalent public-path test plus explicit written
   justification is required, and the subsequent independent re-audit
   MUST cover the real-adapter path.
5. **Predecessor-failure proof**: the race regression(s) MUST be shown
   to fail against the pre-R-C implementation (nondestructive temporary
   worktree at `8029b4ee…`/`d70019af…`, or the durable reproducer
   recorded in the independent audit) and pass after R-C.

## 5. V05E-UNIT5-AUD-003 — bounded follow-up

Closure is authorized only for already-frozen Unit #5 negative
behaviors addable as small public-surface regressions without new
semantics. Prioritized items:

- `pending-known-noncommit`: `hydrate()` preserves the pending
  coordinator and exact S1; `recover()` remains blocked; exact retry
  afterwards re-saves the identical S1 (AC-31, Negative-38 at the
  service surface).
- `recovery-required`/uncertain blocks `admit` and `retryPending`
  until explicit recovery; recovered READY dataset equals the loaded
  dataset, not the uncertain proposal (Negative-40, AC-33).
- Failed recovery load leaves the service non-ready with no empty
  substitution (Negative-43).
- Explicit user action remains required (component-level, existing
  coverage may be referenced).
- `previously-acknowledged-but-missing` remains distinct on the save
  path (component alert) in addition to the startup path.

Not authorized: exhaustive UI testing, reopening requirements already
independently proven by accepted Unit #1–#4 tests, or any new
semantics.

## 6. V05E-UNIT5-AUD-004 — disposition

OBSERVATION only; NOT promoted to required remediation.
`acknowledged-needs-startup-refresh` resynchronization via `hydrate()`
is out of R-C scope. If implementing R-C demonstrates a concrete frozen
requirement violation in that path, the implementation gate MUST STOP
for separate authorization rather than expand scope.

## 7. Protected boundaries

Not to be modified: frozen V0.5-E semantics; Evidence identity,
outcome, supersession, and cardinality; ResearchRun ownership; Model C
(D8-KNF) semantics; persistence schema; accepted Unit #1–#4 behavior
(`src/core/evidence/**`,
`src/platform/browser/IndexedDbEvidencePersistence.ts`,
`src/application/evidence/EvidenceStartupCoordinator.ts`,
`src/application/evidence/EvidenceAdmissionCoordinator.ts`,
`src/application/evidence/evidencePersistence.ts`, and their accepted
tests); the baseline-resource validation policy; the closed
V05E-VALBASE-OOM-001 history; the independent audit artifact; frozen
documents under `docs/architecture/V0.5-E-*.md`. No automatic
admission, V0.5-F/V0.6/Claim/Compiler behavior,
cancellation/abandonment, or unrelated UI redesign. Architecture
dependency rules and the R-A scanner protections MUST NOT be weakened.

## 8. Authorized implementation surfaces

- Primary: `src/application/evidence/EvidenceWorkbenchService.ts` and
  `tests/application/evidence/EvidenceWorkbenchService.test.ts`.
- Permitted when needed to accurately expose recovery availability or
  status: `src/components/EvidenceWorkbench.tsx` (presentation
  capability/view) and `tests/components/EvidenceWorkbench.test.tsx`.
  UI changes MUST NOT be the sole correctness fix.
- Permitted only if strictly required for the safe-to-recover
  predicate without semantic duplication: the smallest
  application-layer interface/state exposure from accepted coordinator
  code, preserving existing behavior, with explicit regression
  coverage. (Under the current accepted coordinator this is not
  expected to be necessary.)
- New test files for the real-adapter integration regression are
  permitted under `tests/application/evidence/` or
  `tests/platform/browser/` using existing infrastructure.
- NOT authorized: platform persistence changes. If implementation
  proves the finding cannot be corrected above the persistence
  boundary, STOP.

## 9. Required remediation acceptance evidence

- Predecessor-failure proof for AUD-001 (Section 4, item 5).
- Committed regressions for the recover-during-save race and the
  stale-load-after-acknowledgment hazard (Section 4, items 1–4).
- Proof that programmatic `recover()` during an unsafe state fails
  closed independent of UI button state.
- Proof that safe recovery after mutation settlement remains
  functional.
- Proof that known-noncommit exact retry, competing-mutation blocking,
  uncertainty fail-closed, previously-acknowledged-missing distinction,
  and the Unit #4 stale-freshness regressions remain intact.
- Focused Unit #5 tests; Unit #3 `EvidenceStartupCoordinator` and
  Unit #4 `EvidenceAdmissionCoordinator` non-regression suites;
  Evidence persistence integration; architecture tests
  (`tests/architecture/researchDependencyDirection.test.ts`,
  `tests/platform/aloudbibles/dependencyDirection.test.ts`); strict
  TypeScript (`npx tsc -p tsconfig.json --noEmit` and strict check of
  touched test files); `npm run build`; `git diff --check`.
- The ordinary complete test corpus under repository rules
  (`npm test`). If default execution regresses into a non-assertion
  resource failure, apply the frozen
  `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`
  without redesigning it.

## 10. Next gate

On success of this decision checkpoint, the next gate is exactly:

**V0.5-E UNIT #5 AUD-001 REMEDIATION IMPLEMENTATION — R-C**

That gate may implement only the authorized R-C correction and the
bounded regression additions defined here. After remediation
implementation, a separate independent controlled re-audit is
required; remediation tests are not independent acceptance.

Unit #5 status at this checkpoint: IMPLEMENTED / INDEPENDENT
IMPLEMENTATION AUDIT FAIL / PENDING REMEDIATION / NOT INDEPENDENTLY
ACCEPTED. V05E-UNIT5-AUD-001 remains OPEN.
