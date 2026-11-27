# V0.5-E Unit #5 AUD-001 Controlled Independent Re-Audit

Record ID: V05E-UNIT5-AUD-001-CONTROLLED-INDEPENDENT-REAUDIT-001

Gate: V0.5-E UNIT #5 AUD-001 CONTROLLED INDEPENDENT RE-AUDIT
(prompt V05E-UNIT5-AUD001-CONTROLLED-REAUDIT-001, single-use; 144
non-empty lines verified against the declared total of 144).

Role: independent controlled re-auditor. No production code, test,
configuration, frozen specification, policy, audit record, decision
artifact, or remediation record was modified. Temporary probe files and
a temporary detached worktree were created, executed, and removed
before this record was written.

## Verdict

**FAIL.**

The R-C remediation closes the audited entry of V05E-UNIT5-AUD-001
(`recover()` requested while the accepted coordinator is `saving`, from
the UI or programmatically) and the real-adapter wedge reproduced by the
original audit. It does **not** close the frozen violation underlying
AUD-001: a fresh adversarial probe (Section 5, P3) demonstrates that
`recover()` can still return `ok` and build the replacement
`EvidenceAdmissionCoordinator` on a hydration that began **before** the
relevant acknowledgment, publishing the hydration's pre-write S0 as
authoritative READY after S1 was acknowledged and allowing a competing
S2 derived from stale S0. This is recorded as new stable finding
**V05E-UNIT5-REAUD-001** (Section 12). AUD-001 is therefore **NOT
INDEPENDENTLY CLOSED**; Unit #5 remains **NOT INDEPENDENTLY ACCEPTED**.

## 1. Entry gate

| Check | Result |
|---|---|
| Repository root | `C:\Projects\bible-research-merged` |
| Branch | `master` |
| Entry HEAD | `eb50c69d36cc42931abbd86b36651e2a47d20412` (expected; matched) |
| HEAD sole parent | `00ffdb8e5a770804eb37ea63b6998cbf9121103c` (expected; matched) |
| HEAD paths (`git show --name-status`) | exactly the seven R-C paths: `AGENTS.md`, `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-AUD-001-REMEDIATION-IMPLEMENTATION-001.md` (A), `src/application/evidence/EvidenceWorkbenchService.ts`, `src/components/EvidenceWorkbench.tsx`, `tests/application/evidence/EvidenceWorkbenchService.test.ts`, `tests/application/evidence/EvidenceWorkbenchServiceIndexedDb.test.ts` (A), `tests/components/EvidenceWorkbench.test.tsx` |
| Worktree / index / untracked | clean (`git status --porcelain --untracked-files=all` empty) |
| Ancestry | `d70019af` (original audit), `00ffdb8e` (R-C decision), `eb50c69d` (R-C implementation): all ancestors of HEAD |
| Predecessor result (AGENTS.md) | R-C REMEDIATION IMPLEMENTED / PENDING CONTROLLED INDEPENDENT RE-AUDIT |
| Primary finding status (AGENTS.md) | V05E-UNIT5-AUD-001: REMEDIATION IMPLEMENTED / PENDING CONTROLLED INDEPENDENT RE-AUDIT |
| Unit #5 status (AGENTS.md) | IMPLEMENTED / INDEPENDENT AUDIT FAIL / PENDING RE-AUDIT / NOT INDEPENDENTLY ACCEPTED |
| Required artifacts | original audit (FAIL), R-C decision, R-C implementation record: present |
| Prior audit/decision/frozen docs modified by R-C | no (`git diff --stat d70019af HEAD -- <audit>`, `00ffdb8e HEAD -- <decision>`, `aac6f0c HEAD -- <policy>`, `d5a3e16 HEAD -- <R-A/R-B decision>`: all empty; `docs/architecture/V0.5-*.md` unchanged in the R-C range) |
| Tree identity | `src` OID `2d1466dd…`, `tests` OID `9a3b063b…` at HEAD; predecessor `ec35e0cb…` / `51f2fb74…` |

Documents read: `AGENTS.md` (Unit #5 status, task definition, Unit #4
freshness/Model C record); the original independent audit; the R-C
decision; the R-C implementation record; R-C production diff
(`git diff 00ffdb8e eb50c69d -- src/...`); full source of
`EvidenceWorkbenchService.ts`, `EvidenceAdmissionCoordinator.ts`,
`EvidenceStartupCoordinator.ts` (hydrate/publication order), the three
R-C test files, and the composition root `src/main.tsx`.

## 2. Independence method

Re-audit questions were derived from the AUD-001/002/003 finding text,
the R-C decision's MUST clauses (Sections 3.2 and 3.3), and the accepted
Unit #4 freshness contract (CREAUD3-001) **before** the R-C
implementation record or its tests were treated as evidence. The R-C
tests were then read as claims to challenge. All probes below were
written fresh for this gate; none reuses the remediation gate's
temporary probes. Probes assert the frozen expectation so that a
failing probe demonstrates a defect. Predecessor behavior was measured
in a temporary detached worktree at `00ffdb8e` (node_modules
junctioned; removed with `git worktree remove --force` and
`git worktree prune`; the active worktree was never reset).

## 3. Audited range

R-C range: `00ffdb8e…eb50c69d` (one commit). Production change is
confined to `EvidenceWorkbenchService.recover()` plus a new private
predicate `#coordinatorReplacementUnsafeReason(point)`, and a UI
`disabled` reflection on the "Recover Evidence readiness" button.
`hydrate()`, `admit()`, `retryPending()`, `#runOperation()`, and
`#replaceAdmissionCoordinator()` are unchanged from the predecessor.

## 4. AUD-001 source audit (independent)

Predicate (`#coordinatorReplacementUnsafeReason`):

- Reads only the accepted public `EvidenceAdmissionCoordinator`
  snapshot and the public `EvidenceStartupCoordinator` snapshot. It does
  not duplicate or mutate Unit #4's state machine, operation ids, or
  freshness logic. PASS (decision 3.1/3.2).
- `saving` → unsafe at both evaluation points. `pending-known-noncommit`
  → unsafe at both points. PASS (decision 3.2 minimum).
- `before-replacement` only: `acknowledged-needs-startup-refresh` with
  startup `not-started` or `startup.attempt <=
  startupAttemptAtAcknowledgment` → unsafe. The strictly-later rule is
  applied through public state. PASS (decision 3.3, second bullet).

`recover()`:

- Returns an existing in-flight operation promise first (pre-existing).
- Evaluates the predicate before hydration; blocked without starting
  hydration when unsafe (verified by P1 and R1: zero `load()` calls, the
  `saving` snapshot object is unchanged, operation stays `idle`). PASS.
- After `await startup.hydrate()`, re-evaluates the predicate; replaces
  only when safe. The post-check is present and functions for the states
  it enumerates (verified by P2: a save that becomes in-flight during
  hydration yields `blocked` with no replacement).
- `EvidenceStartupCoordinator.hydrate()` publishes `loading` with a new
  attempt synchronously before its first `await`, so during a recovery
  hydration Unit #4 `#readyForAdmission()` blocks new admission
  (`not-ready`). Verified in source and by committed R-C test #2.

**Gap found (source, confirmed by P3):** the predicate treats admission
status `ready` as replacement-safe unconditionally. `ready` can be
*produced during* the recovery hydration: when the hydration's READY
snapshot is published, the service republishes synchronously, and a
synchronous subscriber may call `admit()` on the still-current
coordinator. That coordinator synchronizes to the hydration's READY
(attempt N+1, dataset S0), proposes S1, publishes `saving`, and awaits
persistence. If persistence settles before `recover()`'s continuation
after `await hydrate()` runs (true for any persistence whose `save`
resolves within the same microtask drain, e.g. the committed test
double), the coordinator publishes `ready` S1 (startup unchanged) before
the post-check runs. The post-check then sees `ready`, deems replacement
safe, and `#replaceAdmissionCoordinator()` constructs a new coordinator
from the **startup snapshot**, which still carries the hydration's
pre-write S0. The acknowledged S1 is discarded from the authoritative
view and `recover()` returns `{ status: "ok" }`. This violates decision
3.3 ("`recover()` MUST NOT define success from, or build a replacement
coordinator on, a hydration that began before the relevant
acknowledgment") and the frozen requirements cited by AUD-001
(Specification Section 20/22/28.4; INV-21; Unit #4 CREAUD3-001 class).
Under the accepted `IndexedDbEvidencePersistence` the same interleaving
is blocked because the IDB write spans macrotasks, so the post-check
observes `saving`; the protection there is incidental timing, not the
predicate. The decision forbids timing as a correctness mechanism
(3.2).

Unit #4 remains the sole serialized mutation/freshness authority; no
cancellation, abandonment, inferred success, proposal regeneration, or
last-write-wins semantics were introduced by R-C. The defect is a
missing fail-closed condition in Unit #5, not a Unit #4 change.

## 5. Fresh AUD-001 adversarial race probes

Temporary file `tests/application/evidence/__reaudit_probe_aud001.test.ts`
(removed). Real `ResearchService`, real `EvidenceWorkbenchService`,
accepted coordinators; a minimal durable double that records the last
acknowledged dataset and can hold `load`/`save` settlement. Public
application surfaces only (`hydrate`, `recover`, `admit`,
`retryPending`, `subscribe`, `getSnapshot`); no private-field mutation.

| Probe | Interleaving | HEAD result | Predecessor (`00ffdb8e`) |
|---|---|---|---|
| P1 | `admit` held in `saving`; programmatic `recover()` | **blocked**; 0 load calls; admission snapshot object identical; startup attempt unchanged; after release S1 acknowledged, READY `["decision-1"]` | FAIL (recover ran) |
| P2 | `recover()` from READY; synchronous subscriber calls `admit()` when hydration READY (attempt 2) publishes; save **held** | `recover()` → **blocked** ("save is in flight"); no replacement; after release READY S1; next admission derived from S1 (`["decision-1","decision-2"]`) | FAIL |
| **P3** | as P2 but save **settles immediately** | **DEFECT**: `recover()` → `ok`; first admission `acknowledged`; durable `["decision-1"]`; published READY dataset `[]`; subsequent `admit(decision-2)` → `acknowledged` with proposed `["decision-2"]`; durable becomes `["decision-2"]` (S1 records lost) | FAIL (same) |
| P4 | read-only `hydrate()` during save (stale S0 read); S1 acknowledged → `acknowledged-needs-startup-refresh`; stale attempt-2 READY publishes | `admit` blocked `startup-refresh-required`; `recover()` → attempt 3 loads durable S1; READY `attempt 3`, `["decision-1"]`; valid S2 then acknowledged and durable `["decision-1","decision-2"]` | PASS |
| P5 | `recover()` while a read-only `hydrate()` is in flight and a save is `saving` | returns the shared hydrate result; no second hydration; coordinator not replaced; `acknowledged-needs-startup-refresh` retained | PASS |
| P6 | uncertain → `recovery-required`; failed recovery load; then successful recovery | `admit`/`retryPending` blocked; failed recovery → `blocked`, startup `failed`, admission `not-ready`, no empty substitution; successful recovery READY equals durable `["decision-1"]`, not the uncertain proposal | PASS |
| P7 | known-non-commit; read-only hydrate; recover; exact retry | identical `pendingDataset` object across hydrate; `recover()` blocked; competing `admit` blocked `pending-proposal`; retry re-saves the same object | PASS |

Two early probe iterations failed for fixture reasons unrelated to the
implementation (comparing promise identity across `async` wrappers;
capturing a load counter before the second hydrate reached `load()`);
both were corrected and are not findings.

## 6. Real persistence probe

Temporary file `tests/application/evidence/__reaudit_probe_idb.test.ts`
(removed). Accepted `IndexedDbEvidencePersistence` under the existing
`fake-indexeddb` infrastructure through a pass-through wrapper that only
delays delivery of results; adapter and schema untouched.

- R1 (audited wedge path): save held after the real IDB commit (durable
  already `decoded` mid-flight); `recover()` → **blocked**, no load call,
  admission still `saving`; after delivery S1 acknowledged, READY
  `["decision-1"]`; `recover()` → `ok`; `admit(decision-2)` →
  `acknowledged`; durable `["decision-1","decision-2"]` with
  `supersedesDecisionId === "decision-1"`. **The prior wedge (false
  authoritative S0, unretryable pending proposal, blocked recover) is
  not reproducible.**
- R2/R3 (P3 interleaving against the real adapter): `recover()` →
  **blocked** ("save is in flight"); first admission `acknowledged`;
  READY `["decision-1"]`; `admit(decision-2)` → `acknowledged`; durable
  `["decision-1","decision-2"]`; `retryPending()` → `no-pending-proposal`;
  `recover()` → `ok`. Not reproducible with the real adapter because the
  IDB write outlasts the recover continuation (see Section 4).

Durable accepted state reflected only acknowledged decisions and the
expected supersession in every real-adapter run.

## 7. Safe-recovery probe

P6 and R1 (Sections 5–6): recovery remains possible after the unsafe
mutation settles (acknowledged or uncertain) and freshness is met; the
recovered authoritative dataset equals the durable acknowledged dataset
(not empty, regenerated, merged, or the uncertain proposal); a failed
recovery load leaves the service non-ready with no empty substitution.
PASS.

## 8. AUD-002 verdict — **PARTIAL**

Committed coverage independently assessed (and executed against the
predecessor in the temporary worktree):

| Required coverage | Committed test | Fails on predecessor? |
|---|---|---|
| Programmatic recover-during-save | service R-C #1; component R-C test; IDB integration | yes (3 files) |
| Stale-load-after-ack | service R-C #3 (read-only hydrate path) and pre-R-C freshness test | no (hydrate path was already correct) |
| No stale S2 acknowledgment | service R-C #1 (S2 derived from S1); IDB integration | yes |
| Safe recovery after settlement | service R-C #4 (uncertain); IDB integration (acknowledged) | yes |
| Real persistence wedge path | `EvidenceWorkbenchServiceIndexedDb.test.ts` | yes |

Predecessor run: 7 of 26 executed tests failed — the four R-C
regressions R-C reported (service #1 and #4, IDB integration, component)
plus fresh P1, P2, P3; R-C tests #2 and #3 and the AUD-003 tests passed
on the predecessor.

Insufficiencies:

- The post-hydration re-check is never exercised in an actually unsafe
  state by any committed test. R-C test #2 ("becomes unsafe while
  recovery hydration is in flight") only shows Unit #4 blocking an
  admission during hydration and then asserts recovery `ok`; the
  coordinator never becomes unsafe. In R-C test #3 the `recover()` issued
  during the save returns the in-flight read-only hydrate's promise, and
  the later `recover()` is already strictly later, so the
  `acknowledged-needs-startup-refresh` branch of the predicate is not
  reached. Both tests pass on the predecessor.
- No committed test covers the REAUD-001 interleaving (Section 5, P3).

## 9. AUD-003 bounded verdict — **CLOSED**

Direct Unit #5 public-surface coverage exists for every authorized item:

- pending-known-noncommit hydrate/recover blocking with exact pending
  identity (service "preserves the exact pending S1 across read-only
  hydrate(), blocks recover(), then retries the identical proposal";
  component "requires retry of pending known non-commit before
  competing admission");
- recovery-required/uncertain mutation blocking and recovered-content
  equality (service "blocks exact retry while recovery-required and
  recovers to the loaded dataset rather than the uncertain proposal");
- failed-recovery non-empty substitution prevention (service "keeps the
  service non-ready without empty substitution when the recovery load
  fails");
- explicit-user-action-only admission (component "admits Evidence only
  through explicit user action"; service "does not perform automatic
  admission during startup hydration");
- previously-acknowledged-missing distinction on both startup and save
  paths (service tests; component test).

Assertions were read and match their titles; fresh P6/P7 corroborate.

## 10. AUD-004 verdict — **OBSERVATION (unchanged)**

No semantic implementation was added for AUD-004; `hydrate()` is
byte-identical to the predecessor. No frozen requirement violation is
demonstrated in the `acknowledged-needs-startup-refresh` resynchronization
path (P4 shows mutation blocked until a strictly later READY and recovery
succeeding from it).

Additional non-finding observation (pre-existing, not introduced by R-C):
`recover()` called while a read-only `hydrate()` is in flight returns
that hydrate's `{ status: "ok" }` even when no coordinator replacement
occurred and admission remains `recovery-required` or
`acknowledged-needs-startup-refresh` (P5). Mutation stays blocked, so no
frozen requirement is violated; the UI disables Recover while an
operation is in flight. Recorded for awareness only.

## 11. Composition / authority regression audit

- `src/main.tsx` is the sole constructor of `IndexedDbEvidencePersistence`
  and `EvidenceWorkbenchService`; App and `EvidenceWorkbench` receive the
  narrow `evidenceCapability` prop. `src/App.tsx` and `src/components/**`
  import no `application/evidence/` or `core/evidence/` path (the only
  Evidence-adjacent UI import is `import type { ResearchService }`).
  PASS (R-B intact).
- Recover UI guard: `disabled` additionally mirrors `saving` /
  `pending-known-noncommit`; the component test and P1/R1 show the
  service fails closed programmatically regardless of the button. The
  UI is not required for correctness. PASS.
- Bypass search over `src` (`import(`, `globalThis`, `window.__`,
  `export * from`, `require(`): only pre-existing Core/Platform index
  barrels and `globalThis.crypto` in the SHA provider; no tsconfig
  `paths`/vite `alias`. PASS.
- `EvidenceStartupCoordinator.ts`, `EvidenceAdmissionCoordinator.ts`,
  `evidencePersistence.ts`, `src/core/evidence/**`, and
  `IndexedDbEvidencePersistence.ts` are byte-identical to the Unit #4
  acceptance checkpoint `b1be6b3` (`git diff --stat` empty). PASS.

## 12. Findings

### V05E-UNIT5-REAUD-001 — MAJOR (acceptance-blocking; AUD-001 class)

Frozen requirements: R-C decision Section 3.3 (recover MUST NOT define
success from, or build a replacement coordinator on, a hydration that
began before the relevant acknowledgment) and Section 3.2 (correctness
MUST hold for programmatic calls; timing is not an authorized
mechanism); specification Section 20 (mutation starts from the currently
acknowledged complete dataset S0), Sections 22/28.4 (recovery
establishes authority only from a fresh complete load), INV-21; accepted
Unit #4 freshness contract (CREAUD3-001 class).

Reproducer (public surfaces only; fails on HEAD and predecessor):

1. `hydrate()` to READY (attempt 1, empty S0).
2. `subscribe` a synchronous listener that, once per test, calls
   `admit(ACCEPTED decision-1 / evidence-1)` when the snapshot shows
   `operation === "recovering"` and `startup.status === "ready"` with
   `startup.attempt === 2`.
3. `await recover()` with a persistence whose `save` resolves
   `acknowledged` without leaving the current microtask drain (the
   committed test double behaves this way).

Observed on HEAD: `recover()` → `{ status: "ok" }`; the first admission
→ `acknowledged`; durable dataset `["decision-1"]`; published
authoritative READY `evidenceDataset.decisions` = `[]`; a subsequent
`admit(REJECTED decision-2)` → `acknowledged` with proposed
`["decision-2"]`; durable becomes `["decision-2"]` (S1 records removed).
With the accepted `IndexedDbEvidencePersistence` the same interleaving
yields `blocked` only because the IDB write outlasts the recover
continuation.

Severity rationale: programmatic/synchronous-subscriber reachable
(React's `useSyncExternalStore` listener does not admit synchronously
and the production adapter is multi-macrotask), consistent with the
MAJOR classification of CREAUD3-001; nevertheless it is a demonstrated
violation of the authorized remediation's MUST clauses in the exact
scope of AUD-001 and therefore blocks AUD-001 closure and Unit #5
acceptance.

Remediation boundary: Unit #5 only —
`src/application/evidence/EvidenceWorkbenchService.ts` `recover()` /
`#coordinatorReplacementUnsafeReason("before-replacement")` and
committed Unit #5 tests. The post-hydration check must fail closed when
the current coordinator's state changed during the recovery hydration
(for example, by requiring the admission snapshot current at recovery
start to be unchanged at replacement, or by refusing to replace a
coordinator whose `ready` snapshot is already synchronized to the
current startup snapshot), without polling, delays, or reliance on
persistence timing. Must not alter `EvidenceAdmissionCoordinator`,
`EvidenceStartupCoordinator`, Core, or the persistence adapter. Must add
a committed regression reproducing this interleaving with a
fast-settling persistence, with predecessor-failure proof.

### V05E-UNIT5-AUD-001 — NOT INDEPENDENTLY CLOSED

Audited entry (recover during `saving`; UI and programmatic) and the
real-adapter wedge: remediated and independently verified. Underlying
frozen violation: still reproducible via V05E-UNIT5-REAUD-001.
Disposition: PARTIALLY REMEDIATED / OPEN (tracked through REAUD-001).

### V05E-UNIT5-AUD-002 — PARTIAL (Section 8)

### V05E-UNIT5-AUD-003 — CLOSED (Section 9)

### V05E-UNIT5-AUD-004 — OBSERVATION (Section 10)

## 13. Validation evidence

All commands run at HEAD `eb50c69d` after probe removal; no heap,
worker, timeout, committed-test, configuration, or package-script
change.

| Command | Result |
|---|---|
| Fresh probes (2 temporary files, 10 tests) | 9 passed, **P3 failed (defect)**; files removed |
| Predecessor worktree (`00ffdb8e`): R-C test files + fresh probes (26 tests) | 7 failed (R-C #1, #4, IDB, component; P1, P2, P3), 19 passed; worktree removed |
| Focused A: `npx vitest run EvidenceWorkbenchService EvidenceWorkbenchServiceIndexedDb EvidenceStartupCoordinator EvidenceAdmissionCoordinator core/evidence/evidenceValidation platform/browser/IndexedDbEvidencePersistence application/research/ResearchService platform/aloudbibles/dependencyDirection architecture/researchDependencyDirection` | PASS — 9 files, 187 tests |
| Focused B: `npx vitest run components/EvidenceWorkbench components/App components/ResearchWorkbench components/RepositoryStartup components/ComparisonHistoryControls` | PASS — 5 files, 54 tests |
| Architecture assertions (`tests/architecture/researchDependencyDirection.test.ts`, `tests/platform/aloudbibles/dependencyDirection.test.ts`) | PASS — 15 + 5 |
| `npx tsc -p tsconfig.json --noEmit` | PASS |
| `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck --jsx react-jsx` on the three R-C test files | PASS |
| `npm run build` | PASS (built in 1.11 s) |
| `npm test` (repository default, complete corpus) | **PASS — 34 files, 552 tests; 19.11 s; no resource failure**; `npx vitest list --filesOnly` manifest = 34 files; frozen partition policy not required |
| `git diff --check` / `git diff --cached --check` | PASS |

## 14. Protected-scope review

`git diff --stat 00ffdb8e HEAD` over `src/core`, `src/platform`,
`EvidenceStartupCoordinator.ts`, `EvidenceAdmissionCoordinator.ts`,
`evidencePersistence.ts`, `src/application/research`,
`src/application/comparison-history`, `src/App.tsx`, `src/main.tsx`,
`package.json`, `package-lock.json`, `vite.config.ts`, `tsconfig*.json`,
`src/platform/sqlite/schema.sql`, `tests/core`, `tests/platform`,
`tests/architecture`, `tests/application/research`, accepted Unit #3/#4
test files, `tests/application/comparison-history`,
`docs/architecture/V0.5-*.md`, the validation policy, OOM blocker
history/evidence, R-A/R-B decision, original independent audit, and R-C
decision: **empty**. The seven R-C paths map only to the authorized
production correction, UI mirror, AUD-002/AUD-003 regressions, status,
and remediation evidence. No schema, package, configuration,
future-phase, cancellation, abandonment, or unrelated UI work entered
the range. Final worktree after probe and worktree removal: clean.

## 15. Status and next gate

- V05E-UNIT5-AUD-001: NOT INDEPENDENTLY CLOSED (PARTIALLY REMEDIATED /
  OPEN via REAUD-001).
- V05E-UNIT5-REAUD-001: OPEN (MAJOR, acceptance-blocking).
- V05E-UNIT5-AUD-002: PARTIAL.
- V05E-UNIT5-AUD-003: CLOSED.
- V05E-UNIT5-AUD-004: OBSERVATION.
- Unit #5: IMPLEMENTED / INDEPENDENT AUDIT FAIL / CONTROLLED RE-AUDIT
  FAIL / PENDING REMEDIATION / NOT INDEPENDENTLY ACCEPTED.
- Units #1–#4 remain independently accepted and unchanged. V0.5-E
  remains IN PROGRESS. V0.6-A and Scripture Evidence Compiler remain
  NOT AUTHORIZED.

Next gate (exact): **V0.5-E UNIT #5 AUDIT-FINDING REMEDIATION DECISION
— V05E-UNIT5-REAUD-001** (narrowly scoped remediation decision for the
remaining stable findings REAUD-001 and AUD-002 PARTIAL; bounded to the
Unit #5 service post-hydration safety check and its committed
regressions; must not reopen Unit #1–#4 or frozen V0.5-E documents).
