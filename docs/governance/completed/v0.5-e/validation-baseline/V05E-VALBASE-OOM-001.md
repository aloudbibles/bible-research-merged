# V05E-VALBASE-OOM-001 — Baseline Validation Blocker

## Status

**CLOSED — ALTERNATIVE REVALIDATION PASS AFTER R-A + R-B**

The V0.5-E VALIDATION BASELINE BLOCKER AUTHORIZED ALTERNATIVE
REVALIDATION gate (V05E-VALBASE-OOM-ALTREVAL-RARB-001) re-executed the
frozen policy against the R-A/R-B-remediated candidate at
`8029b4eef7ad97f3898ff0257505aae230690d09` and returned
**ALTERNATIVE REVALIDATION PASS**; the full evidence record is
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-REVALIDATION-AFTER-R-A-R-B.md`.
All 33 manifest files passed in 7 bounded partitions (542 tests, 0
failures, 0 subdivisions, reconciliation 33/0/0/0); the corrected
architecture test produced 15/15 actual assertions standalone under the
default runner on the candidate and 15/15 on a temporary clean baseline
worktree; R-B dependency inspection found no UI-layer Evidence import
or bypass; focused Unit #5 (9), Unit #3/#4 and related (178 + 53 in
focused groups), strict TypeScript, build, `git diff --check`, and
frozen/protected-scope checks passed; the candidate-specific
architecture non-termination is resolved without heap, worker, or
timeout changes.

Default validation remains historically recorded as DEFAULT VALIDATION
INCOMPLETE / BASELINE-BLOCKED; it is not relabeled PASS. Closure
authorizes only resumption of the Unit #5 implementation-checkpoint
gate. It does not checkpoint, independently audit, or accept Unit #5.

The history below is preserved unchanged.

### Status history

Prior status: OPEN / REMEDIATION IMPLEMENTED / PENDING AUTHORIZED
ALTERNATIVE REVALIDATION.

This blocker prevented creation of the V0.5-E Unit #5 implementation
checkpoint while OPEN. It did not resolve or reject the implementation.

The V0.5-E VALIDATION POLICY DECISION gate (POLICY-002) defined the
governing narrow fail-closed policy in
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`.
The authorized alternative-validation gate (ALTVAL-001) then executed
that policy and returned **ALTERNATIVE VALIDATION FAIL**; the full
evidence record is
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-VALIDATION.md`.
The precisely failed policy criteria are: (1) no semantics-preserving
bounded execution yields an actual architecture assertion result for
the candidate; (2) candidate-specific resource amplification — the
bounded architecture execution completes on the clean baseline (11/11)
but exhausts the heap with the candidate present, through
candidate-introduced reachability of a scanner-non-terminating
committed file; and (3) the candidate's direct UI-layer import of
`application/evidence/…` is a forbidden reference under the committed
architecture test's rules.

The V0.5-E UNIT #5 ARCHITECTURE BLOCKER REMEDIATION DECISION gate has
since authorized exactly two remediation units — R-A (scanner progress
invariant repair with positive/negative regressions) and R-B (Unit #5
composition-boundary correction removing the forbidden
UI-to-`application/evidence` dependency while preserving accepted
behavior) — in
`docs/governance/completed/v0.5-e/architecture-blocker/V05E-UNIT5-ARCHITECTURE-BLOCKER-REMEDIATION-DECISION-0.1.0.md`.
The decision defines authorization only.

The V0.5-E UNIT #5 ARCHITECTURE BLOCKER REMEDIATION IMPLEMENTATION gate
(IMPL-001) then implemented R-A and R-B. R-A tracks template
substitutions in the committed architecture test's token loop and
rescans `}` as template text, and enforces a progress invariant that
raises an explicit diagnostic if the scanner does not advance; four
committed regressions cover `#` + non-identifier template termination,
continued prohibited-identifier detection after template text, the
explicit stall diagnostic, and rejection of a UI-layer dependency on
`application/evidence/` and `core/evidence/`. R-B defines a narrow
`EvidenceWorkbenchCapability` presentation interface in
`src/components/EvidenceWorkbench.tsx` with no Evidence-path imports;
`src/App.tsx` consumes only that capability type, and `src/main.tsx`
(composition root) constructs `EvidenceWorkbenchService` with
`IndexedDbEvidencePersistence` and injects it structurally. Focused
validation: corrected architecture test 15/15 actual PASS on the
remediated candidate and 15/15 on the clean baseline tree; the
R-A-only run against the pre-R-B candidate terminated with 1 actual
FAIL on the forbidden UI dependency (Blocker B proof); focused Unit #5
9 tests PASS; Unit #3/#4, Evidence Core, Evidence persistence,
ResearchService, and platform dependency-direction 157 tests PASS;
touched component tests 50 PASS; the formerly-OOM five-file grouping
75 tests PASS; strict TypeScript, build, and `git diff --check` PASS.
This remediation does not close the blocker: default validation
remains INCOMPLETE / BASELINE-BLOCKED and the frozen alternative-
validation policy has not been rerun.

Committed chain anchor: `b980f3d3fc4b79eea0cb7f9e21a9f7f68b02636b`

Unit #5 status:

**TASK-DEFINED / IMPLEMENTATION NOT CHECKPOINTED / NOT INDEPENDENTLY
ACCEPTED**

No Unit #5 implementation checkpoint exists.

## Validation evidence

Required repository-default validation did not complete:

- `npm run test -- tests/architecture/researchDependencyDirection.test.ts`
  terminated with Node/V8 heap exhaustion.
- Ordinary `npm test` progressed through many tests and then terminated
  with Node/V8 heap exhaustion.

These are incomplete validation runs, not assertion PASS or FAIL
results.

The ordinary full-suite OOM was also reproduced in a temporary clean
worktree at the committed chain anchor, without the uncommitted Unit #5
implementation. This establishes that the observed OOM is not unique to
the Unit #5 dirty worktree. It does not establish a specific
infrastructure, runner, or environmental root cause, nor does it prove
the implementation has no resource impact.

Focused Unit #5 and prior-unit validation passed: 8 files and 201 tests.
Strict TypeScript validation, the production build, and the separate
platform dependency-direction test also passed. This is supporting
evidence only; it does not replace or waive the incomplete required
default architecture and full-suite validation.

## Repository authority qualification

The repository-local validation authority reviewed for this blocker is:

- `AGENTS.md`, Section 5, **Development and Testing Workflow**:
  requires focused tests, the complete test suite, dependency-direction
  checks when boundaries change, and prohibits declaring completion
  when required gates fail.
- `AGENTS.md`, **V0.5-E Unit #5 task definition — Minimum required
  implementation evidence**: requires focused validation, strict
  TypeScript checking, production build, ordinary `npm test`,
  dependency-direction checks, and `git diff --check`.
- `package.json` scripts: `test` runs `vitest run`; `check` runs the
  production build and `npm test`.
- `README.md`: documents `npm test` and `npm run check`.
- Frozen V0.5-E phase definition and Evidence Promotion + Audit
  specification: reviewed for any applicable alternative validation
  rule.

No repository-local authority explicitly permits an alternative
validation path for baseline OOM, resource exhaustion, or inability to
complete a default suite. No such rule is inferred from focused-test
success, prior practice, or the clean-baseline reproduction.

**Qualification: OPEN — NO AUTHORIZED ALTERNATIVE VALIDATION RULE
FOUND.**

An explicit V0.5-E validation-policy decision is required before any
alternative validation path may be used. This blocker record does not
create that policy.

## Preserved Unit #5 worktree

The provenance-verified implementation attempt remains uncommitted and
must be excluded from this blocker-documentation checkpoint. Its
pre-documentation fingerprint matched the previously recorded
V05E-UNIT5-IMPL-VALREC-001 fingerprint:

| Path / fingerprint | SHA-256 |
|---|---|
| `git diff --binary` for `src/App.tsx` and `src/main.tsx` | `06faa7b63ab1dfa5712140a456ecb7299daeeb9a67fa68a30e4bfd041ec63a67` |
| `src/application/evidence/EvidenceWorkbenchService.ts` | `47fba65f46583dcf8e658ddf12ca97983162f22db446e3519303d1dc41fb44fd` |
| `src/components/EvidenceWorkbench.tsx` | `64d11105602790ebedd3a0ce36d8fc1ccb7885951ff3a9d6d3719c5457002a36` |
| `tests/application/evidence/EvidenceWorkbenchService.test.ts` | `824a3eaf3fe0da3f7fb050ad5559702e41f00877f502631bae6171fa2b37cc7d` |
| `tests/components/EvidenceWorkbench.test.tsx` | `866af13dd364cd2cf3f40200ae41e93e190e0660ff2e922b78e247b926a83797` |

Expected dirty implementation inventory:

- modified: `src/App.tsx`, `src/main.tsx`;
- untracked: `src/application/evidence/EvidenceWorkbenchService.ts`,
  `src/components/EvidenceWorkbench.tsx`,
  `tests/application/evidence/EvidenceWorkbenchService.test.ts`, and
  `tests/components/EvidenceWorkbench.test.tsx`;
- no staged implementation changes.

The documentation checkpoint must contain only this record and
`AGENTS.md`.

## What this blocker does not establish

This blocker does not establish:

- Unit #5 acceptance or independent audit;
- semantic rejection or an implementation defect;
- that the Unit #5 implementation caused the OOM;
- a specific infrastructure or environmental root cause;
- automatic authority to increase heap or alter test-runner defaults;
- authority to waive required validation or substitute focused tests;
- authorization to checkpoint the Unit #5 implementation or begin its
  independent audit.

## Prohibited while OPEN

Until an authorized validation resolution exists, do not change
test-runner defaults or heap settings as an acceptance workaround, waive
incomplete required gates, substitute focused tests for the required
default validation, commit the Unit #5 implementation, or begin its
independent audit.

## Resolution evidence and next gate

The **V0.5-E VALIDATION POLICY DECISION** gate for
`V05E-VALBASE-OOM-001` is complete. It authorized a narrow
BASELINE-EQUIVALENCE + COMPLETE BOUNDED-PARTITION alternative
validation path, defined in
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`.

The **V0.5-E VALIDATION BASELINE BLOCKER AUTHORIZED ALTERNATIVE
VALIDATION** gate executed that policy and returned
**ALTERNATIVE VALIDATION FAIL**; see
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-VALIDATION.md`.
Default validation remains DEFAULT VALIDATION INCOMPLETE /
BASELINE-BLOCKED.

The **V0.5-E UNIT #5 ARCHITECTURE BLOCKER REMEDIATION DECISION** gate
authorized remediation units R-A and R-B in
`docs/governance/completed/v0.5-e/architecture-blocker/V05E-UNIT5-ARCHITECTURE-BLOCKER-REMEDIATION-DECISION-0.1.0.md`.

The **V0.5-E VALIDATION BASELINE BLOCKER AUTHORIZED ALTERNATIVE
REVALIDATION — V05E-VALBASE-OOM-001 AFTER R-A + R-B** gate then reran
the frozen policy and returned **ALTERNATIVE REVALIDATION PASS**; see
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-REVALIDATION-AFTER-R-A-R-B.md`.
This blocker is CLOSED.

The next gate is exactly:

**V0.5-E UNIT #5 IMPLEMENTATION CHECKPOINT COMPLETION**

Unit #5 remains NOT YET CHECKPOINT-COMPLETE / NOT INDEPENDENTLY
ACCEPTED until that gate and the later separate independent audit gate
complete.
