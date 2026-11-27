# V0.5-E Validation Baseline Resource Policy

Version: 0.1.0

Status: **FROZEN POLICY**

Policy gate: V0.5-E VALIDATION POLICY DECISION — V05E-VALBASE-OOM-001
(prompt V05E-VALBASE-OOM-POLICY-002).

## Scope and narrowness

This policy defines a narrow, fail-closed validation rule for
baseline-qualified non-assertion resource-exhaustion blockers in
V0.5-E, beginning with `V05E-VALBASE-OOM-001`. It applies only when a
required repository-default validation run terminates with a
non-assertion execution failure (for example Node/V8 heap exhaustion)
that is reproducible on the clean committed baseline.

This policy:

- does not amend frozen V0.5-E semantics, requirement IDs, acceptance
  criteria, negative acceptance tests, or audit targets;
- does not amend any frozen specification or phase definition;
- does not waive, replace, or reinterpret any assertion result;
- does not authorize heap, worker, timeout, or runner-configuration
  changes as committed repository state;
- does not checkpoint, accept, or audit the Unit #5 implementation;
- does not claim the current Unit #5 candidate has passed this policy.
  Policy execution is a later, separate gate.

## Definitions

- **DEFAULT VALIDATION INCOMPLETE / BASELINE-BLOCKED**: the required
  repository-default validation command terminated with a
  non-assertion execution failure (such as OOM) and therefore produced
  neither PASS nor FAIL. This classification is permanent for that run
  and must never be rewritten as PASS.
- **BASELINE-EQUIVALENCE ELIGIBLE**: the materially equivalent
  non-assertion execution failure reproduces using the same
  repository-default command on the clean committed baseline, in
  materially comparable settings. Eligibility permits alternative
  validation; it does not establish candidate PASS and does not prove
  a particular root cause.
- **ALTERNATIVE VALIDATION PASS**: every rule in the alternative
  validation model below is satisfied: the complete mechanical test
  manifest is exhaustively covered by bounded partitions, every
  partition completes with all assertions passing under unchanged
  repository test semantics, the manifest reconciliation proves no
  omission, and the required architecture assertion result was
  actually obtained.
- **ALTERNATIVE VALIDATION FAIL**: any assertion or runtime failure in
  any partition, any manifest coverage gap, or any inability to obtain
  a required architecture assertion result by semantics-preserving
  means.
- **BLOCKER CLOSED**: baseline-equivalence eligibility is established
  and every policy-required alternative-validation item passes,
  including the other required evidence listed below.

## Eligibility rule

1. Default validation remains mandatory to attempt first. Its exact
   command and result must be preserved.
2. An OOM/incomplete default run is recorded as DEFAULT VALIDATION
   INCOMPLETE / BASELINE-BLOCKED, never as PASS.
3. Alternative validation is eligible only when the materially
   equivalent non-assertion execution failure reproduces with the same
   repository-default command on the clean committed baseline in
   materially comparable settings.
4. If the clean baseline completes while the candidate fails,
   alternative validation is not eligible.
5. If the candidate exposes an assertion failure, semantic or runtime
   defect, implementation-induced leak or resource amplification,
   infinite loop, runaway render/listener/subscription, architecture
   violation, TypeScript failure, or build failure, that defect must
   be fixed instead of invoking this policy.

## Alternative validation model: complete bounded partition

1. Generate a mechanical manifest of every test file that the ordinary
   required `npm test` command would execute.
2. Partition that complete manifest into deterministic bounded groups
   small enough to complete without the baseline resource failure.
3. Every manifest file must be accounted for exactly once, unless an
   explicitly documented equivalent required command separately
   accounts for it.
4. Run every partition with repository test semantics unchanged: no
   test rewriting, no timeout changes, no worker or configuration
   changes, no production changes, and no selective favorable
   test-name filtering.
5. If a partition itself fails with the baseline resource failure, it
   may be subdivided further, preserving exhaustive manifest coverage
   and recording the subdivision.
6. Any assertion or runtime failure in any partition is ALTERNATIVE
   VALIDATION FAIL.
7. Partition execution must be mechanically reconciled against the
   manifest, proving no test file was omitted.

## Architecture actual-result rule

1. A required architecture/dependency test that OOMs standalone still
   requires an actual assertion result before the blocker can close.
2. A bounded execution method may be used only if it preserves the
   test's assertions and source scope.
3. Baseline OOM must not be treated as architecture PASS, and the
   architecture test must not be weakened or rewritten.
4. If no semantics-preserving bounded execution yields an assertion
   result, the blocker remains OPEN.

## Other required evidence

Blocker closure additionally requires the candidate to pass:

- focused Unit #5 behavioral tests;
- accepted Unit #3 and Unit #4 non-regression tests;
- strict TypeScript validation;
- the production build;
- `git diff --check`;
- frozen-document verification;
- protected-scope verification.

## Evidence-retention rule

The resolution record must preserve:

- the original candidate default-validation failure and the
  clean-baseline default-validation failure;
- exact commands, the baseline commit, and the candidate/worktree
  identity;
- available environment facts;
- the partition plan and per-partition results;
- the manifest reconciliation;
- the architecture assertion result.

## Heap rule

Increased Node/V8 heap is supplementary diagnostic evidence only. It
cannot replace bounded-partition evidence or the architecture
actual-result requirement. Heap flags, worker changes, timeout
changes, and runner-configuration changes must not be committed under
this policy.

## Blocker-closure rule

`V05E-VALBASE-OOM-001` may close only when baseline-equivalence
eligibility is established and every policy-required
alternative-validation item passes. Default validation must remain
historically recorded as INCOMPLETE / BASELINE-BLOCKED even after
blocker closure.

The blocker remains OPEN if manifest coverage is incomplete, a
partition fails, the architecture assertion is unavailable,
candidate-specific resource amplification is found, or required
TypeScript, build, or scope validation fails.

Blocker closure only authorizes resumption of the Unit #5
implementation-checkpoint gate. It does not checkpoint, independently
audit, or accept Unit #5.

## Execution gate

This policy was defined, not executed, in its definition gate. The
executing gate is exactly:

**V0.5-E VALIDATION BASELINE BLOCKER AUTHORIZED ALTERNATIVE
VALIDATION — V05E-VALBASE-OOM-001**

That gate executes this frozen policy and may close or retain the
blocker; it must not redesign this policy while evaluating the
candidate.
