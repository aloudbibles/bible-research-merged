# V0.5-E Unit #5 Architecture Blocker Remediation Decision

Version: 0.1.0

Status: **FROZEN REMEDIATION DECISION**

Decision gate: V0.5-E UNIT #5 ARCHITECTURE BLOCKER REMEDIATION
DECISION (prompt V05E-UNIT5-ARCHBLOCK-DECISION-001).

## Authority

- `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`
  (frozen validation policy; unchanged by this decision).
- `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-VALIDATION.md`
  (ALTVAL-001 evidence record; verdict ALTERNATIVE VALIDATION FAIL).
- `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001.md` (blocker record).
- Frozen V0.5-E phase definition and normative specification
  (unchanged; this decision does not amend them).
- Accepted Unit #1–#4 checkpoints recorded in `AGENTS.md`.

This decision defines remediation authorization only. It does not
implement either remediation, does not rerun alternative validation,
does not close `V05E-VALBASE-OOM-001`, and does not checkpoint or
independently audit Unit #5.

## Established blockers

**BLOCKER A — architecture scanner progress defect.** The committed
`tests/architecture/researchDependencyDirection.test.ts` token loop
can fail to advance when the scanner yields a `#` followed by a
non-identifier inside scanned source (observed at offset 11266 of the
committed `src/application/evidence/EvidenceAdmissionCoordinator.ts`,
inside the template literal `` `Current Unit #3 READY …` ``). The
loop then emits tokens without advancing until heap exhaustion. The
defect is latent at the committed baseline (no committed `src/` module
reaches the affected file from any scanned root) and is triggered once
candidate reachability includes the affected committed file.

**BLOCKER B — candidate architecture violation.** The Unit #5
candidate introduces direct UI-layer dependencies from `src/App.tsx`
(and through `src/components/EvidenceWorkbench.tsx`) to
`application/evidence/EvidenceWorkbenchService`, which resolve to
paths matching the committed architecture test's forbidden
UI-to-`application/evidence` reference rule.

Both blockers are real and independent, and neither waives the other:

- Fixing scanner progress (R-A) must not weaken, remove, bypass, or
  reinterpret the forbidden dependency rule. With the scanner fixed,
  the candidate's UI graph would still contain forbidden references
  and the architecture test would deterministically FAIL on
  Blocker B.
- Removing the forbidden dependency (R-B) must not hide or leave the
  scanner non-termination defect unresolved. Without R-A, any future
  legitimate reachability of `#`-plus-non-identifier source content
  would again make the architecture test non-terminating.

## Unit R-A — scanner progress invariant repair

Authorized scope: a minimal test-infrastructure correction in
`tests/architecture/researchDependencyDirection.test.ts` only as
needed to enforce scanner progress and termination.

Requirements:

1. The corrected scanner loop must satisfy a mechanical progress
   invariant on every iteration: the source position advances, EOF is
   reached, or an explicit failure is produced. Unknown, punctuation,
   template-literal, or non-identifier tokens must not allow the
   scanner to remain at the same source position.
2. The remediation must preserve all existing architecture
   assertions, dependency roots, scanned source scope, forbidden
   dependency patterns, and expected PASS/FAIL meaning.
3. No scanning exemption may be added for Evidence files, template
   literals, `#` characters, `App.tsx`, or Unit #5 paths.
4. The architecture test must not be replaced with a weaker text
   search, and its traversal depth/scope must not be reduced.

Required committed regressions:

- A positive regression proving the scanner terminates and continues
  correctly across a representative `#` followed by a non-identifier
  in a template literal or equivalent source form.
- A negative regression proving the forbidden UI-layer
  `/application/evidence/` dependency is still detected after the
  scanner fix.

## Unit R-B — Unit #5 composition-boundary correction

Authorized scope: the minimum Unit #5 candidate wiring correction
required to eliminate direct UI-layer imports of
`application/evidence` implementation capabilities.

Requirements:

1. The repaired design must preserve explicit-user-action-only
   admission, accepted startup/recovery behavior, exact pending
   retry, competing-mutation blocking, uncertainty fail-closed
   behavior, and Unit #4 freshness protections.
2. UI components and `src/App.tsx` may consume only a
   presentation-facing or composition-injected capability that
   complies with the committed architecture direction.
3. The composition root may construct accepted Evidence application
   coordinators/services and inject a narrow interface or callbacks
   into UI, provided persistence and semantic decision authority
   remain outside UI.

Prohibited bypasses:

- Moving semantic logic into `App.tsx` or React components merely to
  avoid the import rule.
- Duplicating the `EvidenceStartupCoordinator` or
  `EvidenceAdmissionCoordinator` state machines in UI.
- Weakening the architecture rule, renaming paths to evade matching,
  using dynamic import, a service locator, or global state as a
  bypass, or introducing a broad persistence object into UI.

The smallest boundary-preserving change among the existing candidate
surfaces is preferred; exact filenames are implementation choices
unless constrained by committed architecture.

## Protected boundaries

- Frozen V0.5-E semantic documents and accepted Unit #1–#4 semantics
  are unchanged and must remain unchanged.
- No redesign of Evidence persistence, ResearchService ownership,
  Model C, admission identity/outcomes, cancellation/abandonment, or
  future-phase behavior.
- No automatic admission, V0.5-F/V0.6, Claim/compiler, unrelated UI
  redesign, package/config/schema changes, or test-runner resource
  changes.
- This remediation authorization is not Unit #5 implementation
  acceptance.

## Required remediation evidence

1. Committed scanner-progress and forbidden-dependency regressions.
2. The corrected architecture test completes with actual assertions
   on both the clean committed baseline-relevant tree and the
   remediated candidate tree as applicable.
3. The architecture test rejects a controlled forbidden
   UI-to-`application/evidence` fixture or equivalent negative case.
4. All 33 ordinary-suite manifest files pass through the frozen
   bounded-partition policy after remediation, with complete
   mechanical reconciliation.
5. Focused Unit #5 tests, Unit #3/#4 non-regression tests, strict
   TypeScript, build, `git diff --check`, frozen-document
   verification, protected-scope verification, and candidate
   resource-amplification reassessment.
6. The six inherited candidate files plus any explicitly authorized
   remediation files fully inventoried in the later remediation
   report.

## Remediation units

Exactly two implementation units are authorized under one later
remediation gate:

- **Unit R-A:** scanner progress invariant repair plus committed
  positive/negative architecture regressions.
- **Unit R-B:** Unit #5 composition-boundary correction removing the
  forbidden UI-to-`application/evidence` dependency while preserving
  behavior.

The later implementation gate may execute R-A and R-B together because
both are required before meaningful revalidation, but it must report
and test them separately. No other remediation unit is authorized.

## Non-claims and next gate

This decision does not implement either remediation, does not mark
the scanner fixed or the architecture test PASS, does not close
`V05E-VALBASE-OOM-001`, and does not mark Unit #5 implemented or
independently accepted.

The next gate is exactly:

**V0.5-E UNIT #5 ARCHITECTURE BLOCKER REMEDIATION IMPLEMENTATION —
R-A + R-B**

That gate may modify only the authorized scanner/test infrastructure
and the minimum Unit #5 composition surfaces required by this
decision. After the remediation checkpoint, the frozen authorized
alternative-validation policy must be rerun in a separate gate.
