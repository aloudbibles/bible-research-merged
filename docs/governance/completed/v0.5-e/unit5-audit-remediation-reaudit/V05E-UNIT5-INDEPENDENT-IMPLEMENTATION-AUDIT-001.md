# V0.5-E Unit #5 Independent Implementation Audit

Audit ID: V05E-UNIT5-INDEPENDENT-AUDIT-001

Gate: V0.5-E UNIT #5 INDEPENDENT IMPLEMENTATION AUDIT

Prompt: V05E-UNIT5-INDEPENDENT-AUDIT-001 (single-use; 135 non-empty
lines verified against the declared total of 135).

Role: independent adversarial auditor. No production code, test,
configuration, specification, policy, or evidence artifact was
modified. Temporary probes were created, executed, and removed before
this record was written.

## Verdict

**FAIL.**

Unit #5 remains **NOT INDEPENDENTLY ACCEPTED** and is **PENDING
REMEDIATION**. One demonstrated semantic defect (V05E-UNIT5-AUD-001,
BLOCKER) was reproduced independently against both a test persistence
double and the accepted production `IndexedDbEvidencePersistence`
adapter. All other audited areas held: composition boundaries, R-A
scanner correctness, protected scope, and every validation command
passed.

## 1. Entry gate

| Check | Result |
|---|---|
| Repository root | `C:\Projects\bible-research-merged` |
| Branch | `master` |
| Entry HEAD | `83ad619552af6dd1175d5e7e66bb05be61e59778` (expected; matched) |
| HEAD sole parent | `9c3928019393dcc24c4df5b7589188b99159b812` (expected; matched) |
| HEAD content | `AGENTS.md` only (`git show --name-status HEAD`) |
| Worktree / index / untracked | clean (`git status --porcelain --untracked-files=all` empty) |
| Predecessor result in AGENTS.md | Unit #5: IMPLEMENTED / PENDING INDEPENDENT IMPLEMENTATION AUDIT / NOT INDEPENDENTLY ACCEPTED |
| Blocker disposition in AGENTS.md | V05E-VALBASE-OOM-001: CLOSED — ALTERNATIVE REVALIDATION PASS AFTER R-A + R-B |
| Ancestry (`git merge-base --is-ancestor`) | b980f3d (task definition), c33358b (blocker), aac6f0c (policy), b2d80c1 (ALTVAL FAIL), d5a3e16 (remediation decision), 8029b4e (R-A + R-B implementation), 9c39280 (revalidation): all ancestors of HEAD |
| Node / npm | v22.16.0 / 10.9.2 |

Documents read in full or where they govern Unit #5: `AGENTS.md`;
`docs/architecture/V0.5-E-PHASE-DEFINITION-0.1.0.md`;
`docs/architecture/V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`
(Sections 17–23, 28–32, 34);
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001.md`;
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`;
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-VALIDATION.md`;
`docs/governance/completed/v0.5-e/architecture-blocker/V05E-UNIT5-ARCHITECTURE-BLOCKER-REMEDIATION-DECISION-0.1.0.md`;
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-REVALIDATION-AFTER-R-A-R-B.md`.

## 2. Audit independence

The requirement matrix in Section 4 was derived from the frozen
specification text (AC, INV, Negative, AuditTarget wording) and from
V05E-UNIT5-IMPL-TASK-001 before any implementation, remediation,
revalidation, or checkpoint-completion report was treated as evidence.
Prior PASS results were treated as claims. Source review, negative-case
review, test-adequacy review, boundary analysis, and adversarial probes
were performed directly. No acceptance was inherited.

## 3. Authoritative implementation range

Implementation range: `b980f3d3fc4b79eea0cb7f9e21a9f7f68b02636b`
(task definition) through `8029b4eef7ad97f3898ff0257505aae230690d09`
(R-A + R-B remediation and first commit of the Unit #5 candidate;
sole parent `d5a3e16b3fc341cf32094a5c9bb94eac85bfb24c`).

Later documentation-only checkpoints: `9c39280` (revalidation record)
and `83ad619` (checkpoint completion).

Inventory of every path changed in the chain (`git diff --stat
b980f3d^ 8029b4e` and per-commit `--name-status`):

Production:

- `src/App.tsx` (modified; adds optional `evidenceCapability` prop and
  renders `EvidenceWorkbench`)
- `src/main.tsx` (modified; constructs `IndexedDbEvidencePersistence`
  and `EvidenceWorkbenchService`, injects it structurally)
- `src/application/evidence/EvidenceWorkbenchService.ts` (added)
- `src/components/EvidenceWorkbench.tsx` (added)

Tests:

- `tests/application/evidence/EvidenceWorkbenchService.test.ts` (added; 6 tests)
- `tests/components/EvidenceWorkbench.test.tsx` (added; 3 tests)
- `tests/architecture/researchDependencyDirection.test.ts` (modified; R-A scanner progress invariant + 4 regressions)

Documentation:

- `AGENTS.md`
- `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001.md`
- `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`
- `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-VALIDATION.md`
- `docs/governance/completed/v0.5-e/architecture-blocker/V05E-UNIT5-ARCHITECTURE-BLOCKER-REMEDIATION-DECISION-0.1.0.md`
- `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-REVALIDATION-AFTER-R-A-R-B.md` (added at 9c39280)

Tree identity: `git rev-parse 8029b4e:src HEAD:src` →
`ec35e0cb035f833c25d87852fc9cb198ffe4a73b` (identical);
`8029b4e:tests HEAD:tests` → `51f2fb745aac94b2cb679e28d7fe1d539ff6243d`
(identical). `git diff --stat 8029b4e HEAD -- src tests package.json
package-lock.json vite.config.ts tsconfig.json` is empty. The
source/test/config content at HEAD is byte-identical to the content
that received ALTERNATIVE REVALIDATION PASS.

## 4. Requirement matrix and per-requirement verdicts

Legend for audit strength: **B** = committed behavioral regression at
the Unit #5 surface; **T** = covered transitively by accepted
Unit #3/#4 committed tests through an unmodified delegation path;
**I** = implementation inspection only.

| Requirement | Production behavior (Unit #5 surface) | Committed test evidence | Strength | Verdict |
|---|---|---|---|---|
| AC-22 | Startup path: `EvidenceStartupCoordinator` failed snapshot carries `outcome: "previously-acknowledged-but-missing"`; service/UI surface it distinctly; admission blocked `not-ready`. Save path: coordinator status `previously-acknowledged-but-missing` rendered as a distinct alert. | Service test "keeps previously acknowledged missing distinct through startup path"; component test "keeps previously acknowledged missing distinct and mutation-blocked". Save-path UI alert untested. | B (startup) / I (save-path alert) | PASS |
| AC-29 | `admit()` delegates to accepted Unit #4; known non-commit retains S0 and exact S1. | Service test "keeps known non-commit pending proposal retryable…" asserts `pending-known-noncommit`, blocked competing admission, retry acknowledged, identical dataset object re-saved. | B | PASS (see AUD-001 for a path where the published "authoritative S0" is not the durable dataset) |
| AC-30 | `retryPending()` delegates; same object identity re-saved. | Same test: `saveCalls[1].dataset === saveCalls[0].dataset`. | B | PASS |
| AC-31 | `hydrate()` does not replace the coordinator while `pending-known-noncommit`; `recover()` returns blocked in that state; read-only hydration preserved by Unit #4. | No Unit #5 test performs hydrate-while-pending then exact retry. Unit #4 test "preserves exact pending S1 through an actual Unit #3 read-only hydrate" covers the coordinator. | T + I | PASS |
| AC-32 | Uncertain → `recovery-required`; `admit` blocked; `recover()` performs a fresh `startup.hydrate()` and constructs a new coordinator from the resulting READY. | Service test "remains fail-closed on uncertain outcomes until explicit recovery reloads startup". | B | PASS for the tested path; **FAIL** in the in-flight-save interleaving (AUD-001): the "fresh" load is not fresh relative to the write it races |
| AC-33 | New coordinator takes its dataset from the loaded startup snapshot only; the uncertain proposal is dropped, never merged. | Recovery test asserts only `admission.status === "ready"`; recovered dataset content not asserted. | I (+ weak B) | PASS (test-gap noted, AUD-003) |
| AC-34 | No identity generation anywhere in Unit #5; identities come from UI request fields and Core proposal. | By construction. | I | PASS |
| AC-35 | `EvidenceWorkbench.tsx` imports only React and `ResearchService` type; no History imports; architecture UI graph rooted at `App.tsx` enforces. | Architecture test (15/15). | B (architecture) | PASS |
| AC-36 | Admission occurs only in `submitAdmission` (button click). `useEffect` performs `hydrate()` only (read-only). Observation auto-fill is a form default, not admission. | Service test "does not perform automatic admission during startup hydration" (`saveCalls` 0); component test "admits Evidence only through explicit user action". | B | PASS |
| AC-37 | No Claim/Compiler/provenance vocabulary or behavior in Unit #5 files. | Inspection; architecture forbidden-module patterns. | I | PASS |
| AC-38 | As AC-22 startup path; `loaded-empty` never published; READY never entered; mutation blocked. | Service and component tests above. | B | PASS |
| INV-17 | Only `never-created` becomes loaded-empty (Unit #3); Unit #5 does not reclassify. | Service test with `loadResult: previously-acknowledged-but-missing`. | B | PASS |
| INV-21 | No publication before readiness/acknowledgment; S1 published only via Unit #4 acknowledged path. | Unit #4 tests; Unit #5 inspection. | T + I | PASS (but AUD-001 publishes a non-current S0 as authoritative READY) |
| INV-22 | Pending S1 preserved across hydrate; competing mutation blocked; exact retry. | Service test (competing blocked; exact retry). | B | PASS (see AUD-001: after the race, the retained "S0" is not the durable dataset) |
| Negative-07 (UNKNOWN) | Before hydrate, coordinator initial snapshot is `not-ready`; UI fieldset disabled when `admission.status !== "ready"`. | Unit #4 initial-snapshot behavior; no Unit #5 test admits before hydrate. | T + I | PASS |
| Negative-08 (LOADING) | During hydrate, `#readyForAdmission` finds startup not ready → blocked. | Unit #4 "does not use a cached READY snapshot after Unit #3 changes state". | T | PASS |
| Negative-09 (FAILED) | Startup failed → `not-ready` blocked. | Service test (previously-acknowledged-missing → blocked `not-ready`). | B | PASS |
| Negative-10 (RECOVERY REQUIRED) | Blocked `recovery-required`. | Service uncertain test. | B | PASS |
| Negative-38 | `hydrate()` leaves the pending coordinator in place; `recover()` blocked while pending. | Unit #4 read-only hydrate test; Unit #5 inspection. | T + I | PASS |
| Negative-40 | Recovered coordinator built solely from loaded dataset. | Recovery test (status only). | I | PASS (test-gap, AUD-003) |
| Negative-41 / 42 | `recovery-required` asserts neither commit nor non-commit; both `admit` and `retryPending` blocked until `recover()`. | Service uncertain test (admit blocked). | B | PASS |
| Negative-43 | `recover()` returns `blocked` if startup does not reach READY; new coordinator is `not-ready`; no empty substitution. | No Unit #5 test exercises a failing recovery load. Unit #3 tests cover load failure → failed. | T + I | PASS (test-gap, AUD-003) |
| Negative-51 | Competing admission while pending → blocked `pending-proposal`. | Service and component tests. | B | PASS |
| Negative-52 | As AC-38. | Service and component tests. | B | PASS |
| AuditTarget-11 | Known non-commit read-only preservation, competing block, exact retry. | Service test (partial: no hydrate-while-pending at Unit #5 level); Unit #4 tests. | B + T | PASS |
| AuditTarget-12 | Research READY alone does not enable Evidence mutation. | Component test: research ready, evidence failed → Submit disabled. | B | PASS |
| AuditTarget-13 | No Compiler/package claim. | Inspection. | I | PASS |
| AuditTarget-21 | Previously acknowledged dataset disappears → non-ready, mutation blocked, distinct diagnostic. | Service and component tests. | B | PASS |
| Unit #4 freshness / stale-startup non-regression (task-definition item 1; prompt core-behavior check "startup refresh/recovery cannot bypass Unit #4 freshness protection or reintroduce stale-startup races") | `hydrate()` preserves the coordinator in `acknowledged-needs-startup-refresh`/`saving`; **`recover()` replaces the coordinator unconditionally except when `pending-known-noncommit`, including while a save is in flight.** | Service test "does not bypass Unit #4 freshness gate when stale startup READY publishes after acknowledgment" covers `hydrate()` only. No test covers `recover()` racing a save. | B (hydrate) / **demonstrated FAIL (recover)** | **FAIL — AUD-001** |

## 5. Core behavior audit — source findings

### 5.1 Explicit admission only

`EvidenceWorkbench.tsx`: the only call to `evidenceCapability.admit`
is in `submitAdmission`, bound to the "Submit Evidence admission"
button inside a `<fieldset disabled={mutationBlocked || operation !==
"idle"}>`. `useEffect` calls `hydrate()` only. `main.tsx` and `App.tsx`
never call `admit`/`retryPending`. No admission during startup,
hydration, render, navigation, comparison, or recovery publication.
PASS.

### 5.2 Recovery gating

`EvidenceWorkbenchService.recover()`:

```text
if operation in flight → return existing promise
if admission.status === "pending-known-noncommit" → blocked
await startup.hydrate()
#replaceAdmissionCoordinator()   // new EvidenceAdmissionCoordinator(startup, persistence)
return startup READY ? ok : blocked
```

`hydrate()` replaces the coordinator only when startup is READY and
admission is `not-ready` or `previously-acknowledged-but-missing`.

Defect: `recover()` has no guard for `saving` (or any owned Unit #4
mutation). Replacing the coordinator discards the accepted Unit #4
serialized-mutation ownership and the per-acknowledgment startup
attempt record. The UI "Recover Evidence readiness" button is enabled
whenever `operation === "idle"`, including during `saving`, so the
interleaving is reachable by an ordinary user action. See AUD-001.

### 5.3 Missing-after-acknowledgment distinction

Startup path surfaces `failed/evidence/persistence/
previously-acknowledged-but-missing` through the view type and the
component alert; admission blocked. Save path surfaces the Unit #4
status as a distinct alert. Both remain distinct from `never-created`,
READY, `pending-known-noncommit`, and `recovery-required`. PASS.

Observation (non-finding): `hydrate()` replaces a coordinator in
`previously-acknowledged-but-missing` if a later startup reaches READY,
discarding the retained `pendingDataset`. This is consistent with the
accepted Unit #4 contract ("will not recreate or retry it") and with
the specification, which prescribes no retention for this condition.

### 5.4 Known non-commit, exact retry, competing mutation

Delegated unchanged to Unit #4. `retryPending()` re-saves the identical
`pendingDataset` object. Competing admission blocked
`pending-proposal`. PASS.

### 5.5 Uncertain fail-closed

`recovery-required` blocks `admit` and `retryPending` until
`recover()`. `hydrate()` does not clear `recovery-required`. PASS for
the explicit-recovery path.

### 5.6 History / comparison / Scripture / transform / Observation / ResearchRun isolation

`App.tsx` change is limited to an optional prop and rendering the
component beside `ResearchWorkbench`. No History, comparison, pane,
Scripture, Transform Graph, Observation, or ResearchRun state is read
or mutated by Unit #5 code (the component reads `researchService`
snapshot only to default the Observation id field). PASS.

## 6. Composition and authority audit

- `src/main.tsx` is the sole constructor of `EvidenceWorkbenchService`
  and `IndexedDbEvidencePersistence`; the service is injected
  structurally as `EvidenceWorkbenchCapability`. PASS.
- `src/App.tsx` imports only `./components/EvidenceWorkbench.js`
  (component + type). No `application/evidence` or `core/evidence`
  import in `App.tsx` or any `src/components/**` file (ripgrep over
  `src`: the only `application/evidence` importers are `main.tsx`,
  `platform/browser/IndexedDbEvidencePersistence.ts`, and
  `application/evidence/**`). PASS.
- `EvidenceWorkbenchCapability` exposes only `subscribe`,
  `getSnapshot` (view type with status enums, no datasets),
  `hydrate`, `recover`, `admit(request)`, `retryPending`. Proposal
  construction, persistence outcomes, retry identity, freshness, and
  coordinator state machines remain in Application. PASS.
- Evasion search (`import(`, `globalThis`, `window.__`, `export *
  from`, aliases, service locators, renamed folders): none related to
  Evidence; `export * from` occurrences are pre-existing Core/Platform
  index barrels. `tsconfig.json` paths unchanged. PASS.
- `EvidenceStartupCoordinator.ts` and `EvidenceAdmissionCoordinator.ts`
  are byte-identical to the Unit #4 acceptance checkpoint
  (`git diff --stat b1be6b3 HEAD` empty for both). PASS.
- Caveat: `EvidenceWorkbenchService` constructs a *new*
  `EvidenceAdmissionCoordinator` on recovery/hydrate-replacement. This
  is consumption, not modification, but it means the Unit #4
  guarantees hold only per instance; see AUD-001.

## 7. R-A architecture-test audit

Source inspected (`scanTokens` in
`tests/architecture/researchDependencyDirection.test.ts`):

- Each iteration calls `scanner.scan()`; a `}` whose `braceDepth`
  equals the top of `templateSubstitutionDepths` is rescanned with
  `reScanTemplateToken(false)` and the depth popped; `TemplateHead` /
  `TemplateMiddle` push the current depth; brace depth is tracked for
  `{`/`}`. A progress invariant throws
  `Scanner failed to advance in <origin> at offset <n>` when
  `getTokenEnd() <= previousEnd` for any non-EOF token. Every iteration
  therefore advances, reaches EOF, or throws an explicit diagnostic.
- Roots, traversal scope, forbidden patterns, and assertions in the
  pre-existing `describe("Research dependency and authority
  boundaries")` are unchanged in the diff; the UI graph rooted at
  `App.tsx` transitively covers `EvidenceWorkbench.tsx`.
- Committed regressions: template `#` termination; continued
  prohibited-identifier detection after template text; explicit
  no-progress diagnostic (`const invalid = #3;`); forbidden UI-layer
  `application/evidence/` and `core/evidence/` dependencies resolved
  through `tsconfig.json`. Present. PASS.

Independent adversarial probe (temporary file, removed): a verbatim
copy of `scanTokens` was exercised against (a) nested templates, an
object literal inside a substitution, JSX braces wrapping a template,
followed by an `import` and an `indexedDB` identifier; (b) templates
inside function/if blocks followed by a side-effect import; (c) a
regex literal containing `}` inside a substitution followed by an
import; (d) a sweep of all 82 `src/**/*.ts(x)` files. Results: in (a)
the `./after.js` specifier and `indexedDB`/`after` identifiers were
found and no template-text word leaked as an identifier; (b) and (c)
found the trailing specifiers; (d) all 82 files reached EOF with no
diagnostic. One probe assertion failed only because the probe's own
variable was named `jsx`; this was a fixture error, not a scanner
defect. R-A: PASS.

## 8. Test adequacy audit

- Service tests exercise the real `ResearchService`,
  `EvidenceStartupCoordinator`, and `EvidenceAdmissionCoordinator`
  with a persistence double; coordinator semantics are not replaced.
  Component tests render the real component with the real service.
  PASS.
- Tests would fail for: automatic admission (`saveCalls` 0 asserted);
  regenerated retry proposal (object identity asserted); competing
  mutation acceptance (`pending-proposal` asserted); uncertainty
  fail-open (`recovery-required` blocked asserted); stale-startup
  bypass via `hydrate()` (`startup-refresh-required` asserted);
  collapsed missing-after-acknowledgment (`outcome` asserted; Submit
  disabled asserted). PASS for those paths.
- Gaps (see AUD-002, AUD-003): no test for `recover()` racing an
  in-flight save; no Unit #5 test for failed recovery load
  (Negative-43); recovered dataset content not asserted (Negative-40 /
  AC-33); no Unit #5 hydrate-while-pending exact-retry test (AC-31 /
  Negative-38 at this surface); save-path
  `previously-acknowledged-but-missing` UI alert untested; UNKNOWN /
  LOADING (Negative-07/08) covered only transitively.

## 9. Adversarial probes (recovery race)

Temporary file `tests/application/evidence/__audit_probe_recover_race.test.ts`
(removed after execution; worktree verified clean). Both probes used the
real `ResearchService`, `EvidenceWorkbenchService`, and accepted
coordinators.

Probe A — test double (`never-created` → READY empty S0):

1. `admit(decision-1 ACCEPTED, evidence-1)` with the save held open →
   admission `saving`.
2. `recover()` with the startup load held open (simulating "Recover
   Evidence readiness" clicked during saving).
3. Save resolves `acknowledged` → first admission `acknowledged` (S1).
4. Held load resolves with the pre-write dataset (empty S0) →
   `recover()` returns `{ status: "ok" }`, admission `ready`.
5. `admit(decision-2 REJECTED)` → **`acknowledged`**; the proposed
   dataset contained only `decision-2` (S1's `decision-1`/`evidence-1`
   absent).

Probe B — accepted production adapter `IndexedDbEvidencePersistence`
under `fake-indexeddb`, with a thin gate holding the save/load
*results* (adapter semantics unchanged):

1–3. As above; first admission `acknowledged`; durable store holds S1.
4. `recover()` → ok; admission `ready` with `evidenceDataset.decisions
   = []` (stale S0 published as authoritative READY).
5. `admit(decision-2 REJECTED)` → `known-non-commit` with error
   `Cannot persist Evidence snapshot: Acknowledged Decision
   "decision-1" was removed or changed.`; admission becomes
   `pending-known-noncommit` with `authoritativeDataset = {}` while the
   durable dataset is S1.
6. `retryPending()` → `known-non-commit` again (permanently
   unretryable); `recover()` → blocked ("Retry the exact pending
   Evidence proposal before requesting full recovery."); `hydrate()`
   → ok but admission remains `pending-known-noncommit`.
7. `persistence.load()` → `decoded` S1 (durable truth), contradicting
   the published authoritative S0.

Both probes assert the frozen expectation (mutation from a non-current
S0 after S1 acknowledgment must be blocked) and both **failed**,
demonstrating the defect.

## 10. Validation evidence

All commands run at HEAD `83ad619` in the clean worktree after probe
removal; repository semantics unchanged (no timeout, worker, heap, or
configuration changes).

| Command | Result |
|---|---|
| `npm test` (repository default) | **PASS — 33 files, 542 tests, 0 failures; 66.77 s; no heap exhaustion, no OOM, no subdivision required** |
| `npx vitest list --filesOnly` (manifest) | 33 files, identical set/order to the ALTREVAL manifest; reconciled against the default run: 33 executed / 0 missing / 0 extraneous / 0 duplicate |
| `npm test -- tests/architecture/researchDependencyDirection.test.ts` | PASS — 15/15 actual assertions, 1.07 s |
| Focused group A: `npm test -- EvidenceWorkbenchService, EvidenceStartupCoordinator, EvidenceAdmissionCoordinator, core/evidence/evidenceValidation, platform/browser/IndexedDbEvidencePersistence, application/research/ResearchService, platform/aloudbibles/dependencyDirection, architecture/researchDependencyDirection` | PASS — 8 files, 178 tests |
| Focused group B: `npm test -- components/EvidenceWorkbench, components/App, components/ResearchWorkbench, components/RepositoryStartup, components/ComparisonHistoryControls` | PASS — 5 files, 53 tests |
| `npx tsc -p tsconfig.json --noEmit` (strict, `src`) | PASS (exit 0) |
| `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck --jsx react-jsx tests/application/evidence/EvidenceWorkbenchService.test.ts tests/components/EvidenceWorkbench.test.tsx` | PASS (exit 0) |
| `npm run build` (`tsc -b && vite build`) | PASS — built in 1.59 s |
| `git diff --check` | PASS |
| Probe A / Probe B (temporary) | 2 tests, 2 assertion failures — defect demonstrated; file removed |
| Scanner probe (temporary) | 4 tests; 3 passed; 1 fixture-naming error (not a scanner defect); 82 `src` files swept to EOF; file removed |

Baseline-resource policy application: the policy's partition model is
required only "if the repository-default full suite remains
baseline-blocked". In this gate the default suite completed, so the
default result stands as the complete-corpus evidence and the manifest
reconciliation above proves no omission. Per the frozen policy, the
historical default validation recorded for V05E-VALBASE-OOM-001 remains
DEFAULT VALIDATION INCOMPLETE / BASELINE-BLOCKED and the blocker remains
CLOSED by alternative revalidation; this gate does not rewrite either.

## 11. Protected-scope review

- `git diff --stat b1be6b3 HEAD --` over `src/core/evidence`,
  `src/platform/browser/IndexedDbEvidencePersistence.ts`,
  `src/application/evidence/EvidenceStartupCoordinator.ts`,
  `src/application/evidence/EvidenceAdmissionCoordinator.ts`,
  `src/application/evidence/evidencePersistence.ts`,
  `src/core/research`, `src/application/research`,
  `src/platform/browser/IndexedDbResearchPersistence.ts`,
  `src/platform/browser/IndexedDbHistoryPersistence.ts`,
  `src/core/comparison-history`, `src/application/comparison-history`,
  `docs/architecture/V0.5-E-*.md`, V0.5-D and V0.5-C specifications,
  `package.json`, `package-lock.json`, `vite.config.ts`,
  `tsconfig.json`, `tsconfig.node.json`, `src/platform/sqlite/schema.sql`,
  and the accepted Unit #1–#4 test files: **empty**.
- Policy, ALTVAL-001, remediation-decision, and revalidation documents
  unchanged from their defining checkpoints (`aac6f0c`, `b2d80c1`,
  `d5a3e16`, `9c39280`): **empty diffs**.
- No V0.5-F/V0.6, Claim/Compiler, automatic admission,
  cancellation/abandonment, schema, package/config, or unrelated UI
  change entered the range (12-path inventory in Section 3).
- Final worktree after probe removal: clean.

## 12. Findings

### V05E-UNIT5-AUD-001 — BLOCKER (demonstrated semantic defect)

Affected: Unit #4 accepted freshness/serialized-mutation contract
(V05E-IMPL4-CREAUD3-001 class); specification Section 20 ("A
state-changing operation starts from the currently acknowledged
complete dataset S0"), Section 22/28.4 (recovery requires a *fresh*
complete load that becomes authoritative), INV-21, INV-22/AC-29/AC-31
(the retained "authoritative S0" after the race is not the acknowledged
durable dataset); task-definition item 1 ("without redefining either
contract") and the Unit #5 gate requirement that recovery "cannot
bypass Unit #4 freshness protection or reintroduce stale-startup
races".

Evidence: Section 9 (Probes A and B); source
`src/application/evidence/EvidenceWorkbenchService.ts` `recover()` and
`#replaceAdmissionCoordinator()`; UI
`src/components/EvidenceWorkbench.tsx` "Recover Evidence readiness"
button disabled only by `evidence.operation !== "idle"`.

Description: `recover()` guards only `pending-known-noncommit`. While
the accepted coordinator is `saving`, `recover()` runs a startup
hydration concurrently with the write and then constructs a new
`EvidenceAdmissionCoordinator` from whatever READY the hydration
produced. A hydration that read storage before the write committed
publishes stale S0 as authoritative READY after S1 was acknowledged.
Unit #4's protection (`acknowledged-needs-startup-refresh` requiring a
strictly later attempt) lives in the discarded instance and is
bypassed. Consequences: with a permissive persistence, a competing S2
derived from stale S0 is acknowledged, dropping S1 records; with the
accepted production adapter, S2 is rejected at persistence
(Negative-48 guard), but the service then publishes
`pending-known-noncommit` with a false authoritative S0, exact retry is
permanently non-committable, `recover()` is blocked by the pending
guard, and `hydrate()` cannot clear it — the workbench is wedged until
process restart while displaying a non-durable dataset as
authoritative.

Remediation boundary: Unit #5 only
(`EvidenceWorkbenchService` and/or `EvidenceWorkbench` gating). Must
not alter `EvidenceAdmissionCoordinator`, `EvidenceStartupCoordinator`,
Core, or the persistence adapter. Any fix must keep explicit-recovery
semantics for `recovery-required` and must be accompanied by a
committed regression reproducing the Probe A/B interleaving.

### V05E-UNIT5-AUD-002 — MAJOR (TEST-GAP, directly enabling AUD-001)

Affected: task-definition minimum evidence items 1 and 3 (uncertain
recovery gating/recovery; non-regression for Unit #4 wherever Unit #5
touches its surface). The committed freshness regression covers
`hydrate()` racing a save but not `recover()` racing a save, which is
the path that replaces the coordinator.

Remediation boundary: add committed Unit #5 regression(s) for
`recover()` during `saving` (and during any owned Unit #4 operation),
asserting that no mutation from a non-current S0 can be initiated and
that the published authoritative dataset matches durable state.

### V05E-UNIT5-AUD-003 — MINOR (TEST-GAP; inspection-only coverage)

Requirements supported only by implementation inspection or by
transitive Unit #3/#4 coverage at the Unit #5 surface: Negative-43
(failed recovery load remains non-ready, no empty substitution);
Negative-40 / AC-33 (recovered dataset content equals loaded dataset,
not the uncertain proposal); AC-31 / Negative-38 hydrate-while-pending
then exact retry via the service; save-path
`previously-acknowledged-but-missing` component alert; Negative-07/08
(UNKNOWN/LOADING) through the UI/service. Audit strength classified
**I** / **T** in Section 4. Not acceptance-blocking on their own; no
semantic failure demonstrated.

### V05E-UNIT5-AUD-004 — OBSERVATION (non-blocking; no requirement violated)

In `acknowledged-needs-startup-refresh`, the UI "Reload complete
Evidence startup" (`hydrate()`) does not replace or resynchronize the
coordinator, and the coordinator only resynchronizes inside `admit()`,
which the disabled fieldset prevents; the user must use "Recover
Evidence readiness" (semantically safe after acknowledgment because the
load is strictly later). Usability only; recorded for the remediation
decision's awareness because any AUD-001 fix will touch the same
gating.

## 13. Acceptance status and next gate

Unit #5: **NOT INDEPENDENTLY ACCEPTED — PENDING REMEDIATION**
(V05E-UNIT5-AUD-001 BLOCKER, V05E-UNIT5-AUD-002 MAJOR,
V05E-UNIT5-AUD-003 MINOR, V05E-UNIT5-AUD-004 OBSERVATION).

Units #1–#4 remain independently accepted and unchanged.
V05E-VALBASE-OOM-001 remains CLOSED — ALTERNATIVE REVALIDATION PASS
AFTER R-A + R-B; historical default validation remains INCOMPLETE /
BASELINE-BLOCKED. V0.5-E remains IN PROGRESS. V0.6-A and Scripture
Evidence Compiler remain NOT AUTHORIZED.

Next gate (exact): **V0.5-E UNIT #5 AUDIT-FINDING REMEDIATION
DECISION — V05E-UNIT5-AUD-001** (narrowly scoped remediation decision
derived from the findings above; it must bound the fix to the Unit #5
service/UI gating, require the Probe A/B regression, and must not
reopen Unit #1–#4 or frozen V0.5-E documents).
