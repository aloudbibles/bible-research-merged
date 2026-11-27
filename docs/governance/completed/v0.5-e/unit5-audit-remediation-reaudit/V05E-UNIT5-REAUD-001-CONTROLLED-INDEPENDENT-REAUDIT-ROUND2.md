# V0.5-E Unit #5 REAUD-001 Controlled Independent Re-Audit — Round 2

Record ID: V05E-UNIT5-REAUD-001-CONTROLLED-INDEPENDENT-REAUDIT-ROUND2

Gate: V0.5-E UNIT #5 REAUD-001 CONTROLLED INDEPENDENT RE-AUDIT — ROUND 2
(prompt V05E-UNIT5-REAUD001-ROUND2-001, single-use; 156 non-empty lines
verified against the declared total of 156).

Role: independent adversarial re-auditor only. No production code,
committed test, configuration, frozen specification, policy, audit
history, decision artifact, or remediation record was modified. Two
temporary probe files and one temporary detached worktree were created,
executed, and removed before this record was written. Nothing was
inherited from the R-D implementation record or its tests; both were
treated as claims to attack.

## Verdict

**PASS.**

R-D causally closes V05E-UNIT5-REAUD-001 and the remaining AUD-001 race
class. Fresh adversarial probes written for this gate reproduce the
Round 1 P3 race and seven further settlement schedules; every one fails
closed at HEAD and nine of them fail (`recover()` → `ok` after stale
replacement) on the pre-R-D predecessor `eb50c69d`. AUD-002 now has
direct, discriminating, separately observable evidence for the three
guard cases. AUD-003 remains CLOSED (its regressions are untouched by
R-D). AUD-004 remains an OBSERVATION. R-C and R-B are intact. Validation
passes on the repository default corpus. One new **MINOR,
non-acceptance-blocking** finding is recorded on the unchanged
`hydrate()` path (Section 12, V05E-UNIT5-REAUD2-001); it is outside the
R-D authorized correction, pre-existing since the Unit #5 checkpoint,
unreachable with the accepted adapter, and causes no durable damage,
false acknowledgment, or wedge. Unit #5 is **INDEPENDENTLY ACCEPTED**.

## 1. Entry gate

| Check | Result |
|---|---|
| Repository root / branch | `C:\Projects\bible-research-merged` / `master` |
| Entry HEAD | `09bf6355b08deab4acd15c969707aa60aeb8ce33` (expected; matched) |
| HEAD sole parent | `a70a3083fd35c95cb120995852f28747c1f09ca1` (matched) |
| HEAD paths | exactly five: `AGENTS.md` (M), `docs/governance/completed/v0.5-e/unit5-audit-remediation-reaudit/V05E-UNIT5-REAUD-001-REMEDIATION-IMPLEMENTATION-001.md` (A), `src/application/evidence/EvidenceWorkbenchService.ts` (M), `tests/application/evidence/EvidenceWorkbenchService.test.ts` (M), `tests/application/evidence/EvidenceWorkbenchServiceIndexedDb.test.ts` (M) |
| Worktree / index / untracked | clean |
| Ancestry | `d70019af`, `eb50c69d`, `e0a5dbd2`, `a70a3083`, `09bf6355` all ancestors of HEAD |
| Predecessor result (AGENTS.md) | R-D REMEDIATION IMPLEMENTED / PENDING CONTROLLED INDEPENDENT RE-AUDIT ROUND 2 |
| Finding dispositions at entry | REAUD-001 REMEDIATION IMPLEMENTED / NOT YET INDEPENDENTLY CLOSED; AUD-001 NOT INDEPENDENTLY CLOSED; AUD-002 PARTIAL / awaiting adjudication; AUD-003 CLOSED; AUD-004 OBSERVATION |
| Unit #5 status at entry | IMPLEMENTED / INDEPENDENT AUDIT FAIL / CONTROLLED RE-AUDIT FAIL / PENDING RE-AUDIT / NOT INDEPENDENTLY ACCEPTED |
| Prior artifacts modified by R-D | none: `git diff --stat` from each artifact's own checkpoint to HEAD is empty for the original audit (`d70019af`), R-C decision (`00ffdb8e`), R-C implementation (`eb50c69d`), Round 1 re-audit (`e0a5dbd2`), R-D decision (`a70a3083`), validation policy (`aac6f0c`), R-A/R-B decision (`d5a3e16`), OOM history/evidence (`9c39280`), and `docs/architecture/V0.5-*.md` |
| Tree identity | `src` OID `80e3f62d…`, `tests` OID `c4f6714d…` at HEAD; predecessor (`a70a3083` = `eb50c69d`) `2d1466dd…` / `9a3b063b…` — the only differences are the three R-D source/test paths |

Documents read: AGENTS.md (Unit #5 status, task definition, Unit #4
freshness/Model C record), the original independent audit, R-C decision
and implementation, Round 1 controlled re-audit, R-D decision and
implementation record, full source of `EvidenceWorkbenchService.ts`,
`EvidenceAdmissionCoordinator.ts`, `EvidenceStartupCoordinator.ts`, the
two R-D test files, `src/main.tsx`, and `src/components/EvidenceWorkbench.tsx`.

## 2. Independence method

Attack cases were derived from the REAUD-001 reproducer, the AUD-001 /
AUD-002 finding text, the R-D decision's MUST clauses (Sections 4.2–4.6),
the accepted Unit #4 publication semantics read directly from source,
and the frozen requirements (Specification 20/22/28.4; INV-17, INV-21,
INV-22; AC-22, AC-29–AC-34, AC-38; Negative-38/40–43/51/52) **before**
the R-D tests were read as claims. All probes used independent fixtures
(a durable "ledger" persistence double with tick-controlled settlement
— synchronous value, `n` chained microtask hops, macrotask, or external
gate — distinct from the committed `TestEvidencePersistence`), different
identifiers (`run-A`/`obs-A`/`D1`–`D4`/`E1`), and a publication tracer
subscribed to the service to prove causal ordering. Predecessor behavior
was measured in a temporary detached worktree at `eb50c69d` outside the
repository (`node_modules` junctioned; removed with `git worktree remove
--force`, `git worktree prune`, junction and directory deleted; the
active worktree was never reset). Temporary probe files
`tests/application/evidence/__r2_probe_service.test.ts` and
`__r2_probe_idb.test.ts` were deleted before validation and before this
record was written.

## 3. R-D source audit

`src/application/evidence/EvidenceWorkbenchService.ts` (R-D diff
`a70a3083..HEAD`, confined to this file):

- **Witness fields.** `#acknowledgedMutationGeneration` and
  `#persistenceWriteGeneration` are private, initialised to `0` in the
  field initialiser (service construction), only ever incremented, and
  never assigned elsewhere. `#replaceAdmissionCoordinator()` re-seeds only
  `#observedAdmissionSnapshot` with the new coordinator's initial snapshot
  (never `saving`); the counters are untouched. Both counters are
  therefore service-instance-lifetime monotonic and cannot regress or
  reset on replacement. PASS (decision 4.2, 4.3, 4.5).
- **Observation point.** `#subscribeAdmission()` installs a listener that
  calls `#observeAdmissionPublication()` **before** `#publish()`. The
  accepted coordinator's `#publish` sets its snapshot then calls listeners
  synchronously inside `#saveProposal()`'s continuation, before
  `{ status: "acknowledged" }` is returned. The witness therefore advances
  in the same synchronous segment as the acknowledgment publication,
  strictly before any continuation queued afterwards, including the
  recover continuation. Verified causally by probes S1/S3 (Section 5).
  PASS (decision 4.2 bullet 4).
- **Update rule.** `previous.status === "saving"` and `current.status ∈
  {ready, acknowledged-needs-startup-refresh}` → witness `+1`;
  `current.status === "saving"` → write-began `+1`. Reading the accepted
  coordinator: the only publications that leave `saving` for `ready` or
  `acknowledged-needs-startup-refresh` are the two acknowledgment branches
  at the end of `#saveProposal()`; `saving` → `pending-known-noncommit`,
  `recovery-required`, `previously-acknowledged-but-missing`, and
  `not-ready` are non-acknowledgments and do not match; `ready`
  publications from `#readyForAdmission()` synchronisation are from
  `ready`/`not-ready`/`acknowledged-needs-startup-refresh`, never from
  `saving`; rejected/blocked attempts publish no `saving`. The
  `current === previous` identity guard cannot suppress a genuine
  transition because every coordinator publication freezes a new object,
  and cannot double-count because one publication yields one callback.
  Exactly-once per acknowledgment publication holds by construction. PASS.
- **Subscription replacement.** `#replaceAdmissionCoordinator()`
  unsubscribes the old coordinator, constructs the new one, re-seeds the
  observed snapshot, then subscribes. The old coordinator can never
  publish again because replacement is reachable only when its status is
  not `saving` / `pending-known-noncommit` (R-C) and the accepted
  `admit()`/`retryPending()` are synchronous up to the `saving`
  publication, so no in-flight mutation can exist on an idle coordinator.
  The new coordinator's first publication is observed (probe S7, attempt
  4). No historical double count, no missed first publication. PASS.
- **Capture/compare.** `recover()` captures `{coordinator instance,
  witness, write-began}` synchronously after the R-C pre-hydration check
  and before `#runOperation`; after `await hydrate()` it evaluates the
  R-C post-check first, then `#recoveryContextStaleReason()` (witness,
  then write-began, then identity), each with a distinct reason, then
  replaces. No await separates the comparison from the replacement. PASS
  (decision 4.4 steps 1–7).
- **Authority.** The service infers no persistence outcome, duplicates no
  Unit #4 transition, and exposes neither counter on the public snapshot
  or to the UI (`EvidenceWorkbench.tsx` contains no witness/generation
  logic; it only mirrors `operation` and admission status for `disabled`).
  PASS (decision 4.5, 8).
- **Observability limits (recorded for test adequacy, Section 10).**
  Within the public surface and the service's operation lock, a recovery
  context can only be alive from `recover()` entry to its post-hydration
  continuation, and Unit #4 admits only from the hydration READY
  publication onward. Consequently (a) an acknowledgment that passes
  through `acknowledged-needs-startup-refresh` can never occur while a
  recovery context is alive (startup cannot change under the lock), and
  (b) an exact-retry acknowledgment cannot precede the recover
  continuation (probe S8: the known-non-commit settles at microtask 1,
  the earliest legal retry begins at microtask 2 where the continuation
  also runs, and the retry acknowledges at microtask 3). These branches
  of the update rule are therefore defensive and are supported by source
  inspection; their correctness has no observable consequence that a
  public test could discriminate.

## 4. Counter classification attacks (fresh; public surfaces only)

| Case | Probe | Observed | Classification |
|---|---|---|---|
| saving → ready (first admission) during attempt | S1, S2-immediate, S2-hops0, S3 | `recover()` → `blocked`, witness reason; S1 retained | counted |
| saving → ready (superseding admission) during attempt | S7 (D2 after D1), S17 (D2, D3 on later attempts) | witness reason; lineage preserved | counted |
| saving → acknowledged-needs-startup-refresh | unreachable while a recovery context is alive (Section 3) | S12: ack during read-only hydrate → `acknowledged-needs-startup-refresh`; later `recover()` → `ok` at attempt 3 with S1; no false block | source-inspection; no false positive/negative observable |
| saving → pending-known-noncommit (fast) | S4 | `blocked` by R-C pending reason, **not** witness; exact retry re-saves identical object; later `recover()` → `ok` | not counted as ack |
| saving → recovery-required (fast uncertain) | S5 | `blocked` by write-began reason, **not** witness; `admit`/`retryPending` blocked `recovery-required`; later `recover()` → `ok` (attempt 3, loaded dataset); next admission acknowledged | not counted as ack; invalidates attempt |
| saving → previously-acknowledged-but-missing (fast) | S6 | `blocked` by write-began reason (R-C does not enumerate this status; **fails on predecessor** with `ok`); then startup load reporting missing → `recover()` `blocked`, startup `failed`/`previously-acknowledged-but-missing`, admission `not-ready`, no empty substitution; after restoration `recover()` → `ok` | not counted as ack; invalidates attempt |
| validation rejection before saving | S9 | `rejected`/`proposal-invalid`; zero saves; `recover()` → `ok` at attempt 2 | no counter |
| blocked `not-ready` during loading; `retryPending` with no pending | S9 | `blocked`; zero saves; `recover()` → `ok` | no counter |
| retry acknowledgment | S8 | retry begins in the continuation's tick; `recover()` `blocked` (pending/save-in-flight), never `ok`; retry acknowledged with the identical pending object; `retryPending` afterwards → `no-pending-proposal` | source-inspection for the increment; behaviour correct |
| coordinator replacement between acknowledgments | S7 | clean recovery (attempt 3) replaces; raced attempt 4 on the **new** coordinator → witness reason; final clean attempt 5 → `ok` with D1–D3 | history survives replacement |

No missed increment, false increment, or failure to invalidate was
observed in any case. Double increments are unobservable and excluded
by construction (Section 3).

## 5. P3 / TOCTOU attack family (fresh schedules)

Publication tracer output for S1 (immediate settlement):

```text
recovering/ready@1/ready
recovering/loading@2/ready
recovering/ready@2/ready        <- hydration READY (stale S0)
recovering/ready@2/saving       <- S1 write began (synchronous subscriber)
recovering/ready@2/ready        <- S1 acknowledged, still recovering
idle/ready@2/ready              <- recover continuation ran afterwards -> blocked
```

| Schedule (persistence `save` settlement) | HEAD reason | Predecessor `eb50c69d` |
|---|---|---|
| synchronous value in an already-resolved promise ("immediate") | witness | **FAIL** (`ok`) |
| resolved after 1 microtask hop (`hops0`; acknowledgment lands in the **same tick** as the recover continuation, immediately before it) | witness | **FAIL** (`ok`) |
| after 2 hops (`hops1`) | R-C save-in-flight | pass |
| after 3 hops (`hops2`) | R-C save-in-flight | pass |
| after 4 hops (`hops3`) | R-C save-in-flight | pass |
| after 6 hops (`hops5`) | R-C save-in-flight | pass |
| macrotask (`setTimeout 0`) | R-C save-in-flight | pass |

In every schedule: `recover()` never returned `ok`; the first admission
acknowledged; published authoritative READY was the exact acknowledged
S1 dataset object synchronised to attempt 2 (no replacement); durable
ledger was S1; `operation` returned to `idle` with `operationError`
carrying the blocking reason; a subsequent `admit(D2)` acknowledged a
proposal `["D1","D2"]` with `supersedesDecisionId === "D1"`, evidence
`["E1"]`, and `decisions[0]` equal to S1's record; the durable ledger
became that exact S2 object; a clean `recover()` afterwards → `ok` at
attempt 3 with `["D1","D2"]`. The boundary between the witness and the
R-C guard is deterministic (two microtask hops) and both sides fail
closed; correctness does not depend on persistence delay.

Additional races:

- **S7 (ack + new write in window):** D1 acknowledged at microtask 1; a
  synchronous `admit(D2)` issued *inside* the acknowledgment publication
  is correctly blocked `mutation-in-progress` by Unit #4 (owning
  operation not yet released); the earliest legal D2 (from the service's
  `lastMutation` publication) began `saving` in the continuation's tick.
  `recover()` → witness reason; D2 acknowledged with correct supersession.
- **S15 (throwing service listener during the acknowledgment
  publication):** the witness advanced before the listener ran
  (`#observeAdmissionPublication` precedes `#publish`); the coordinator
  isolated the exception; `recover()` → witness reason; S1 acknowledged
  and authoritative.
- **S17 (three consecutive raced attempts):** attempts 2, 3, 4 each
  raced by D1, D2, D3 → each `blocked` by the witness; durable
  `["D1","D2","D3"]`; clean attempt 5 → `ok` with all three.
- **S16 (recovery load failure):** `blocked` "did not reach READY";
  startup `failed`/`evidence`; admission `not-ready`; no empty
  substitution; later `recover()` → `ok`.

## 6. Multiple-acknowledgment attack

S7 and S17 (Section 5) prove: each acknowledgment within an attempt
contributes invalidation; a blocked attempt is terminal and cannot
become valid after replacement, later READY publication, or further
hydration (its promise has settled `blocked`); a new attempt begun after
the latest acknowledgment succeeds when R-C freshness holds; the witness
is preserved across a successful replacement followed by another
acknowledged mutation (attempt 4 raced on the replaced coordinator →
witness). Within a single attempt at most one acknowledgment can
strictly precede the continuation (Unit #4 serialisation plus the fixed
two-microtask distance between the hydration READY publication and the
continuation); additional mutations are caught as in-flight writes.

## 7. Non-acknowledged / false-positive and liveness attack

S4, S5, S6, S9 (Section 4): known-non-commit, uncertain,
previously-acknowledged-but-missing, rejected, blocked, and read-failure
(S16) never produced the witness reason. The write-began counter
intentionally invalidates an in-flight attempt even when no
acknowledgment occurs (S5, S6); this conservatism is required because
the hydrated snapshot cannot be proven current once a write began, and it
preserves liveness: after the unsafe outcome settled through the
authorised path (exact retry in S4; explicit recovery in S5; startup
re-report then restoration in S6), a fresh `recover()` succeeded. S17
shows repeated raced attempts do not accumulate denial. No permanent or
cyclic denial of recovery was found.

## 8. R-C guard regression audit

- **Pre-hydration (S10, I2):** programmatic `recover()` during `saving`
  → `blocked` save-in-flight; zero load calls; the `saving` snapshot
  object is identical before/after; `operation` idle; after settlement
  READY S1; `recover()` → `ok`.
- **Post-hydration in an actually unsafe state (S11):** slow save
  admitted at the hydration READY → one load performed; `recover()` →
  `blocked` save-in-flight (not the witness); admission still `saving`;
  after settlement READY S1 at attempt 2; clean `recover()` → `ok` at
  attempt 3 with S1. The R-C post-check, not the R-D comparison, blocked.
- **Strictly-later rule (S12, I4):** acknowledgment during a read-only
  hydrate → `acknowledged-needs-startup-refresh` (attempt at
  acknowledgment 2); stale attempt-2 READY publishes; `admit` →
  `startup-refresh-required`; `recover()` → attempt 3 loads durable S1 →
  `ok`; S2 then acknowledged from S1. `recover()` issued during the
  in-flight read-only hydrate shares that operation (pre-existing P5
  behaviour, unchanged).
- R-D did not bypass or make either R-C guard unreachable: both run
  before the R-D comparison, and S4/S10/S11 reach them with distinct
  reasons.

## 9. Real persistence attack (`IndexedDbEvidencePersistence`, fake-indexeddb)

| Probe | Result |
|---|---|
| I1 P3 interleaving | `recover()` → `blocked` save-in-flight (adapter write spans macrotasks); S1 acknowledged, READY `["D1"]` attempt 2; `admit(D2)` acknowledged `["D1","D2"]` with `supersedesDecisionId "D1"`; `retryPending` → `no-pending-proposal`; clean `recover()` → `ok` attempt 3; a **fresh adapter instance** load returned `decoded` `["D1","D2"]`, supersession `D1`, evidence `["E1"]` |
| I2 wedge family (write committed durably, delivery held) | mid-flight fresh load already `decoded`; `recover()` → `blocked`, no load; `admit`/`retryPending` → `save-in-flight`; after delivery READY S1; `recover()` → `ok`; S2 acknowledged; durable `["D1","D2"]` |
| I3 stale read delivered late | admission during loading blocked `not-ready`; delivered READY attempt 2 equals durable at read time; D2, D3 acknowledged; durable `["D1","D2","D3"]` with supersession `D2` |
| I4 real acknowledgment during read-only hydrate | `acknowledged-needs-startup-refresh`; stale attempt-2 READY; `admit` → `startup-refresh-required`; `recover()` → `ok` attempt 3 with S1; S2 acknowledged; durable `["D1","D2"]` |
| I5 snapshot database deleted externally after acknowledgment | save path → `blocked`/`previously-acknowledged-but-missing`, admission `previously-acknowledged-but-missing`; `recover()` → `blocked`, startup `failed`/`previously-acknowledged-but-missing`, admission `not-ready`; `admit`/`retryPending` blocked; no recreation; fresh adapter load `previously-acknowledged-but-missing` |

No false authoritative S0, omitted S1, malformed S2 supersession, false
pending proposal, or dead-end state occurred. Durable state matched the
authorised acknowledged decisions exactly in every run. The witness path
is not exercisable with the real adapter (the R-C guard always fires
first because the write cannot settle within two microtasks); adapter
latency is **not** treated as proof — the deterministic service-level
probes (Sections 4–5) are the causal evidence.

## 10. AUD-002 adjudication — **CLOSED**

Committed coverage independently inspected and executed:

| Required case | Committed test | Discriminates predecessor? |
|---|---|---|
| R-C pre-hydration guard | R-D #8 ("AUD-002: R-C pre-hydration guard rejects programmatic recover() during saving without any hydration") and R-C #1 | yes (R-C #1 fails at `00ffdb8e`; Round 1) |
| R-C post-hydration guard in an actually unsafe state | R-D #7 (slow save at hydration READY → save-in-flight reason, `saving`, idle, then S1) | reaches the unsafe state; passes on `eb50c69d` because R-C already handled it (correct) |
| R-D causal witness invalidation | R-D #1 deterministic P3 | **fails at `eb50c69d`** (`expected 'ok' to be 'blocked'`) — independently reproduced in the temporary worktree |
| Scheduling variants | R-D #2 (`it.each`, five schedules) | fastest path fails at `eb50c69d`; others document R-C |
| Monotonic / replacement | R-D #3 | fails at `eb50c69d` |
| Non-advancing outcomes | R-D #4, #5, #6 | #5 fails at `eb50c69d`; #4/#6 pass (correct) |
| Real adapter | IDB "R-D" test | passes at `eb50c69d` (non-discriminating, as recorded) |

Predecessor run (temporary worktree `eb50c69d`, final committed R-D test
files + the two fresh probe files, 57 tests): **13 failed / 44 passed** —
the four committed R-D discriminators plus fresh S1, S2-immediate,
S2-hops0, S3, S5, S6, S7, S15, S17, every one with `expected 'ok' to be
'blocked'`. All 57 pass at HEAD (29 fresh + 28 committed).

Test adequacy: R-D #1 asserts the published READY dataset **is** the
acknowledged S1 object, S2's proposed dataset content, order,
`supersedesDecisionId`, evidence ids, and the preserved S1 record — not
merely `blocked`. A missed or late (awaited-result) increment would
make #1/#2-fastest/#3 return `ok` and fail; a false increment on
known-non-commit/uncertain/rejected/blocked would fail #4/#5 (reason
text asserted negative for the witness) and #6 (`ok` expected). The
scheduling variants are deterministic (microtask order) and
meaningfully distinct at the two-hop boundary. Two rules are supported
by source inspection only because they are unobservable through the
public surface (Section 3): non-reset on replacement when no attempt is
alive, and the `acknowledged-needs-startup-refresh`/retry increment
branches. Neither can alter observable behaviour, so neither is
acceptance-critical. Real-adapter coverage exists and is not the sole
causal proof. **AUD-002: CLOSED.**

## 11. AUD-003 / AUD-004 adjudication

- **AUD-003 — CLOSED (unchanged).** The R-D test-file diff is a single
  additive hunk after the bounded AUD-003 `describe` (0 removed lines);
  the four AUD-003 regressions were rerun and pass; fresh S4/S5/S6/S16/I5
  corroborate pending-S1 identity, recovered-content equality,
  no-empty-substitution, and previously-acknowledged-missing distinction.
- **AUD-004 — OBSERVATION (unchanged).** `hydrate()` is byte-identical to
  the Unit #5 checkpoint `83ad619` (and to `eb50c69d`/`a70a3083`); no
  resynchronisation behaviour was implemented. No frozen violation was
  demonstrated for the `acknowledged-needs-startup-refresh` path (S12,
  I4: mutation blocked until a strictly later READY; recovery succeeds
  from it).

## 12. Composition / authority audit (R-B) and protected scope

- `src/main.tsx` is the sole constructor of `IndexedDbEvidencePersistence`
  and `EvidenceWorkbenchService`. `src/App.tsx` and `src/components/**`
  import nothing from `application/evidence/` or `core/evidence/`.
  `EvidenceWorkbench.tsx` owns no witness, persistence-outcome, proposal,
  retry-identity, or freshness computation; it mirrors `operation` and
  admission status for `disabled` only. PASS.
- Bypass search over `src` (`import(`, `globalThis`, `window.__`,
  `export * from`, `require(`, service-locator patterns): only
  pre-existing Core/Platform index barrels and `globalThis.crypto` in the
  SHA provider; `tsconfig.json` has no `paths`; `vite.config.ts` has no
  alias. PASS.
- `git diff --stat b1be6b3 HEAD` over `src/core`, `src/platform`,
  `EvidenceStartupCoordinator.ts`, `EvidenceAdmissionCoordinator.ts`,
  `evidencePersistence.ts`, `src/application/research`,
  `src/application/comparison-history`: **empty** (Unit #1–#4 semantic
  files unchanged since Unit #4 acceptance).
- `git diff --stat a70a3083 HEAD` over `src/App.tsx`, `src/main.tsx`,
  `src/components`, `package.json`, `package-lock.json`,
  `vite.config.ts`, `tsconfig*.json`, `src/platform/sqlite/schema.sql`,
  `tests/core`, `tests/platform`, `tests/architecture`,
  `tests/application/research`, accepted Unit #3/#4 test files,
  `tests/components`, `tests/application/comparison-history`: **empty**.
  No schema, package, configuration, future-phase, cancellation,
  abandonment, or unrelated UI change entered the R-D range. The five R-D
  paths map only to the authorised service correction, tests, status, and
  implementation evidence.

## 13. Findings

### V05E-UNIT5-REAUD-001 — **CLOSED (independently)**

Causal closure demonstrated by Sections 4–7 with predecessor-failure
proof for nine fresh probes and the four committed discriminators.

### V05E-UNIT5-AUD-001 — **CLOSED (independently)**

Audited entry (recover during `saving`, UI and programmatic) and
real-adapter wedge: remediated by R-C, re-verified here (S10, I2).
Underlying frozen violation (stale replacement after acknowledgment):
closed via REAUD-001.

### V05E-UNIT5-AUD-002 — **CLOSED** (Section 10)

### V05E-UNIT5-AUD-003 — **CLOSED** (Section 11)

### V05E-UNIT5-AUD-004 — **OBSERVATION** (Section 11)

### V05E-UNIT5-REAUD2-001 — MINOR (non-acceptance-blocking; outside R-D scope; pre-existing)

Frozen requirements: AC-22 / AC-38 / INV-17 / Negative-52 (the distinct
previously-acknowledged-dataset-missing condition is surfaced as
non-ready / mutation-blocked); R-D decision 4.6 analysis of `hydrate()`.

Reproducer (fresh probe S14; public surfaces; fails to preserve the
condition at HEAD and identically at `eb50c69d`/`83ad619` since
`hydrate()` is byte-identical): READY attempt 1; read-only `hydrate()`;
a synchronous subscriber admits D1 when the hydration READY (attempt 2)
publishes; the persistence double settles `known-non-commit /
previously-acknowledged-but-missing` within one microtask. Observed
publications: `hydrating/ready@2/saving` → `hydrating/ready@2/
previously-acknowledged-but-missing` → `hydrating/ready@2/ready`
(replacement) → `idle/ready@2/ready`; `hydrate()` → `ok`. The
coordinator that received the missing report is replaced by one built
from the earlier load, so the service transiently shows READY and
permits an admission attempt, although the latest persistence report
was "missing".

Severity rationale: the R-D decision (4.6) left `hydrate()` unchanged on
the analysis that a fast acknowledgment leaves the coordinator `ready`,
which `hydrate()` never replaces; that analysis did not consider the
`previously-acknowledged-but-missing` terminal state, which `hydrate()`
*does* replace. However: (1) no acknowledged data is lost, no false
acknowledgment occurs, and no wedge arises — the next admission or
`recover()` re-reports the missing condition (S6 second half, I5); (2)
the interleaving requires a synchronous subscriber admission at the
hydration READY **and** a persistence that reports "missing" within two
microtasks of `save()` **and** the snapshot vanishing between the load
and the save of the same hydration; the accepted adapter and any
I/O-bound persistence cannot satisfy (2) — I5 with the real adapter
stays non-ready/mutation-blocked; (3) the path is outside the R-D
authorised correction and pre-existing since the Unit #5 checkpoint.
Classified MINOR / non-acceptance-blocking, consistent with the
calibration that placed REAUD-001 (same reachability, but with data
loss/wedge) at MAJOR.

Remediation boundary (not performed here): Unit #5 only —
`EvidenceWorkbenchService.hydrate()` may apply the same write-began /
witness comparison already permitted by R-D decision 4.6 as defensive
hardening, with a committed regression; must not alter Unit #1–#4,
Core, persistence, or frozen documents. Routed to the next gate for a
decision on whether to apply the permitted hardening.

### Non-finding observations (awareness; pre-existing, not introduced by R-D)

- `EvidenceWorkbenchService.#publish()` does not isolate listener
  exceptions; a throwing service subscriber stops later subscribers for
  that publication (the accepted coordinators isolate their own
  listeners, so the witness and Unit #4 state are unaffected — S15). The
  production UI subscribes through `useSyncExternalStore`.
- `recover()` issued while a read-only `hydrate()` is in flight returns
  that hydrate's result (Round 1 P5; re-confirmed by S12). Mutation stays
  blocked; the UI disables Recover during any operation.

## 14. Validation evidence

All at HEAD `09bf6355` after probe and worktree removal; no heap, worker,
timeout, committed-test, runner, package, or script change.

| Command | Result |
|---|---|
| Fresh probes at HEAD (2 temporary files) | 29 passed (24 service, 5 real-adapter); files removed |
| Predecessor worktree `eb50c69d` (committed R-D test files + fresh probes, 57 tests) | 13 failed / 44 passed (Section 10); worktree, junction, and directory removed; `git worktree list` shows only the active worktree |
| Focused A: `npx vitest run EvidenceWorkbenchService EvidenceWorkbenchServiceIndexedDb EvidenceStartupCoordinator EvidenceAdmissionCoordinator core/evidence/evidenceValidation platform/browser/IndexedDbEvidencePersistence application/research/ResearchService platform/aloudbibles/dependencyDirection architecture/researchDependencyDirection` | PASS — 9 files, 200 tests |
| Focused B: `npx vitest run components/EvidenceWorkbench components/App components/ResearchWorkbench components/RepositoryStartup components/ComparisonHistoryControls` | PASS — 5 files, 54 tests |
| Architecture assertions (`tests/architecture/researchDependencyDirection.test.ts`, `tests/platform/aloudbibles/dependencyDirection.test.ts`) | PASS — 20 tests (15 + 5) |
| `npx tsc -p tsconfig.json --noEmit` | PASS |
| `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck --jsx react-jsx` on the two R-D test files | PASS |
| `npm run build` | PASS (built in 763 ms) |
| `npm test` (repository default, complete corpus) | **PASS — 34 files, 565 tests; 22.15 s; no resource failure**; `npx vitest list --filesOnly` manifest = 34 files; frozen partition policy not required |
| `git diff --check` | PASS |
| Final worktree before documentation | clean (`git status --porcelain --untracked-files=all` empty; `dist/` ignored) |

## 15. Status and next gate

- V05E-UNIT5-REAUD-001: CLOSED (independently).
- V05E-UNIT5-AUD-001: CLOSED (independently).
- V05E-UNIT5-AUD-002: CLOSED.
- V05E-UNIT5-AUD-003: CLOSED.
- V05E-UNIT5-AUD-004: OBSERVATION.
- V05E-UNIT5-REAUD2-001: MINOR, non-acceptance-blocking, OPEN (routed
  to the next gate).
- Unit #5: **INDEPENDENTLY ACCEPTED** (historical dispositions
  preserved: independent audit FAIL → R-C → controlled re-audit FAIL →
  R-D → Round 2 PASS).
- Units #1–#4 remain independently accepted and unchanged. V0.5-E
  remains IN PROGRESS; whether Unit #5 is the final V0.5-E unit is to be
  determined by the roadmap review from current repository authority,
  not assumed here. V0.6-A and Scripture Evidence Compiler remain NOT
  AUTHORIZED.

Next gate (exact): **V0.5-E UNIT #5 FINAL AUDIT STATUS RECONCILIATION /
REMAINING-UNITS ROADMAP REVIEW.**
