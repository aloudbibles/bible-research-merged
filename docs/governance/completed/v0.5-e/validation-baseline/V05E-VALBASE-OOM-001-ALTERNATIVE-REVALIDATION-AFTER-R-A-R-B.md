# V05E-VALBASE-OOM-001 — Authorized Alternative Revalidation After R-A + R-B

Gate: V0.5-E VALIDATION BASELINE BLOCKER AUTHORIZED ALTERNATIVE
REVALIDATION — V05E-VALBASE-OOM-001 AFTER R-A + R-B
(prompt V05E-VALBASE-OOM-ALTREVAL-RARB-001, single-use).

Governing policy:
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`
(0.1.0, frozen). This gate re-executed the policy against the
R-A/R-B-remediated candidate; it did not redesign the policy, modify
the remediation, complete the Unit #5 checkpoint, or independently
audit Unit #5.

## Verdict

**ALTERNATIVE REVALIDATION PASS**

`V05E-VALBASE-OOM-001` is **CLOSED — ALTERNATIVE REVALIDATION PASS
AFTER R-A + R-B**.

Default repository validation remains historically recorded as
**DEFAULT VALIDATION INCOMPLETE / BASELINE-BLOCKED**. This record does
not relabel any default OOM run as PASS. The original ALTVAL-001
verdict (ALTERNATIVE VALIDATION FAIL) remains an accurate historical
record of the pre-remediation candidate.

## Identities

- Entry committed HEAD: `8029b4eef7ad97f3898ff0257505aae230690d09`
  (remediation checkpoint
  `fix: remediate V0.5-E Unit 5 architecture blockers R-A + R-B`;
  sole parent `d5a3e16b3fc341cf32094a5c9bb94eac85bfb24c`).
- Entry tree: `a5a6a33fe4b395a33366e02bc6f88323c2c45467`.
- Decision checkpoint tree (`d5a3e16…`):
  `b48b7223c35aea71388b6a58bd2855eaed3d6b7e`.
- Clean baseline: `b980f3d3fc4b79eea0cb7f9e21a9f7f68b02636b` (tree
  `dd0ae307499147f982a82df4e23684fc8d92ab18`).
- Branch: `master`. Entry worktree: clean tracked files, clean index,
  no untracked files.
- Changed-path inventory, decision checkpoint → remediation checkpoint
  (exactly nine paths, matching the remediation report):
  - `M AGENTS.md`
  - `M docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001.md`
  - `M src/App.tsx`
  - `A src/application/evidence/EvidenceWorkbenchService.ts`
  - `A src/components/EvidenceWorkbench.tsx`
  - `M src/main.tsx`
  - `A tests/application/evidence/EvidenceWorkbenchService.test.ts`
  - `M tests/architecture/researchDependencyDirection.test.ts`
  - `A tests/components/EvidenceWorkbench.test.tsx`
- Candidate identity: the committed tree at the entry HEAD. Unlike
  ALTVAL-001, the candidate is no longer an uncommitted overlay.
- Environment: Windows, Node v22.16.0, vitest 3.2.7, vite 8.3.5,
  typescript 7.0.2. `NODE_OPTIONS` unset. No heap, worker, timeout,
  Vitest/Vite, package-script, or test changes were made.

## Baseline-equivalence eligibility

**BASELINE-EQUIVALENCE ELIGIBLE**, carried from the durable prior
evidence in `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001.md` and
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001-ALTERNATIVE-VALIDATION.md`:
before remediation, the repository-default candidate runs (`npm test`
and the standalone architecture test) and a repository-default
`npm test` in a temporary clean worktree at `b980f3d3…` produced
materially equivalent non-assertion Node/V8 heap-exhaustion failures.
The clean baseline identity remains `b980f3d3…`; the frozen policy
permits reliance on this durable recorded evidence.

Because R-A/R-B changed the candidate, this gate re-executed the full
policy rather than inheriting either the previous FAIL or the
remediation gate's focused PASS results. This record claims no
identical OOM root cause beyond the materially equivalent
non-assertion OOM class established by the durable evidence.

## Test manifest

Generated mechanically at the repository root with
`npx vitest list --filesOnly` (repository-default configuration:
`vite.config.ts` has no `test` block; default discovery) and
cross-checked against filesystem discovery of
`**/*.{test,spec}.?(c|m)[jt]s?(x)` excluding `node_modules` and
`dist`. Both methods produced the same 33 paths; sorted ordinally;
0 duplicates.

1. tests/application/comparison-history/historyReplay.test.ts
2. tests/application/evidence/EvidenceAdmissionCoordinator.test.ts
3. tests/application/evidence/EvidenceStartupCoordinator.test.ts
4. tests/application/evidence/EvidenceWorkbenchService.test.ts
5. tests/application/research/ResearchService.test.ts
6. tests/architecture/researchDependencyDirection.test.ts
7. tests/components/App.test.tsx
8. tests/components/candidateChapterPanelModel.test.ts
9. tests/components/ComparisonHistoryControls.test.tsx
10. tests/components/EvidenceWorkbench.test.tsx
11. tests/components/RepositoryStartup.test.tsx
12. tests/components/ResearchWorkbench.test.tsx
13. tests/core/comparison-history/comparisonHistory.test.ts
14. tests/core/evidence/evidenceValidation.test.ts
15. tests/core/legacy/aloudBiblesReader.test.ts
16. tests/core/legacy/legacyContentVerifier.test.ts
17. tests/core/repository/bibleRepository.test.ts
18. tests/core/repository/verseResolution.test.ts
19. tests/core/research/researchValidation.test.ts
20. tests/core/scripture/candidateChapterTransforms.test.ts
21. tests/core/scripture/chapter.test.ts
22. tests/core/transform-graph/transformGraphAnalyzer.test.ts
23. tests/core/transform-graph/transformGraphBuilder.test.ts
24. tests/deep-delta/deep-delta.test.ts
25. tests/platform/aloudbibles/aloudBiblesPhysicalIntegration.test.ts
26. tests/platform/aloudbibles/aloudBiblesRepository.test.ts
27. tests/platform/aloudbibles/dependencyDirection.test.ts
28. tests/platform/aloudbibles/sqliteAloudBiblesRepositorySource.test.ts
29. tests/platform/browser/BrowserDirectoryRawByteFileReader.test.ts
30. tests/platform/browser/IndexedDbEvidencePersistence.test.ts
31. tests/platform/browser/IndexedDbHistoryPersistence.test.ts
32. tests/platform/browser/IndexedDbResearchPersistence.test.ts
33. tests/platform/browser/rememberedBibleDirectory.test.ts

Comparison with the prior 33-file ALTVAL-001 manifest: identical path
set, identical order, identical count. The only delta is provenance:
`tests/application/evidence/EvidenceWorkbenchService.test.ts` and
`tests/components/EvidenceWorkbench.test.tsx` were untracked candidate
files in ALTVAL-001 and are committed at the entry HEAD. No test file
was added, removed, or renamed by R-A/R-B.

Manifest and execution logs were kept outside the repository and
removed at the end of the gate.

## Partition plan, subdivision history, and execution

Plan: the same deterministic sequential chunks of 5 over the sorted
manifest used by ALTVAL-001 (P1–P7). Every partition was invoked as
`npm test -- <assigned files>` (repository-default `vitest run`
semantics; only simultaneous test-file breadth reduced; no test-name
filters; no timeout, worker, Vitest/Vite, production, or test
changes).

| Partition | Files | Result |
|---|---|---|
| P1 | manifest 1–5 | PASS — 5 files, 105 tests |
| P2 | manifest 6–10 | PASS — 5 files, 75 tests |
| P3 | manifest 11–15 | PASS — 5 files, 89 tests |
| P4 | manifest 16–20 | PASS — 5 files, 111 tests |
| P5 | manifest 21–25 | PASS — 5 files, 58 tests |
| P6 | manifest 26–30 | PASS — 5 files, 69 tests |
| P7 | manifest 31–33 | PASS — 3 files, 35 tests |

Subdivision history: none. P2 — which OOMed in ALTVAL-001 and required
subdivision into P2a/P2b/P2c, with P2a (the architecture test alone)
still OOMing under the default runner — now completes under the
default runner in 15.7 s with 0 failures. No partition exhibited OOM,
assertion failure, runtime error, unhandled application error, or
abnormal resource behavior.

Successful leaf partitions: 7 of 7; 33 of 33 manifest files; 542
tests passed; 0 failed; 0 skipped.

Per-file test counts: historyReplay 10; EvidenceAdmissionCoordinator
37; EvidenceStartupCoordinator 20; EvidenceWorkbenchService 6;
ResearchService 32; researchDependencyDirection 15; App 41;
candidateChapterPanelModel 15; ComparisonHistoryControls 1;
EvidenceWorkbench 3; RepositoryStartup 2; ResearchWorkbench 6;
comparisonHistory 33; evidenceValidation 26; aloudBiblesReader 22;
legacyContentVerifier 26; bibleRepository 20; verseResolution 13;
researchValidation 36; candidateChapterTransforms 16; chapter 20;
transformGraphAnalyzer 9; transformGraphBuilder 20; deep-delta 6;
aloudBiblesPhysicalIntegration 3; aloudBiblesRepository 12;
dependencyDirection (platform) 5; sqliteAloudBiblesRepositorySource
13; BrowserDirectoryRawByteFileReader 2; IndexedDbEvidencePersistence
37; IndexedDbHistoryPersistence 12; IndexedDbResearchPersistence 13;
rememberedBibleDirectory 10.

## Mechanical reconciliation

The per-file `✓ <path> (<n> tests)` lines were extracted from the
seven partition logs (ANSI stripped) and compared against the sorted
manifest:

- assignments in successful leaf partitions: 33;
- duplicate assignments: 0;
- manifest files missing from successful leaf partitions: 0;
- extraneous assignments not in the manifest: 0.

Every manifest file is accounted for exactly once by an actual
successful leaf partition. No equivalent-command substitution was
needed for any file (in ALTVAL-001 the architecture file required a
documented bounded substitute; it does not here).

## R-A architecture revalidation

Actual assertion results under repository-default semantics:

- Standalone `npm test -- tests/architecture/researchDependencyDirection.test.ts`:
  **15 passed, 0 failed**, 0.97 s total, no OOM, no non-termination.
  (ALTVAL-001 P2a: this exact command OOMed.)
- Within P2 (five files simultaneously): 15 passed.
- Verbose listing confirmed all 11 original boundary assertions and
  the 4 committed scanner-progress regressions executed and passed:
  - "terminates and keeps scanning across `#` followed by a
    non-identifier inside template text" (positive: EOF reached, two
    TemplateTail tokens, template text not tokenized as identifiers,
    post-template import still detected);
  - "still detects prohibited API identifiers after template text
    containing `#`";
  - "raises an explicit diagnostic instead of stalling when the
    scanner cannot advance" (`const invalid = #3;` throws
    `Scanner failed to advance in stall-fixture at offset N`);
  - "still rejects a UI-layer dependency on application/evidence and
    core/evidence" (controlled `components/ForbiddenEvidenceFixture.tsx`
    importing `../application/evidence/evidencePersistence.js` and
    `../core/evidence/EvidenceTypes.js` resolves to real module paths
    and yields exactly two forbidden-reference violations).

Scope-preservation check (`git diff b980f3d3… HEAD` on the
architecture test): 132 insertions, 6 deletions; every deleted line is
a `scanTokens`/`moduleSpecifiers` signature or call-site change to
thread an `origin` label. No assertion, dependency root, scanned
source scope, forbidden pattern, or expected PASS/FAIL meaning was
removed or weakened; no exemption for Evidence files, template
literals, `#`, `App.tsx`, or Unit #5 paths was added.

Clean-baseline run (required by the decision's remediation-evidence
item 2): a temporary detached `git worktree` at `b980f3d3…` was
created outside the repository; the corrected architecture test file
was the only file copied in (baseline `src/` byte-identical to the
baseline commit, verified by empty `git diff -- src`); `node_modules`
was reached through a junction to the repository's installed
packages. `npx vitest run tests/architecture/researchDependencyDirection.test.ts`
in that worktree: **15 passed, 0 failed**. The junction was removed
first, then the worktree was removed and pruned; the repository
`node_modules` was verified intact and `git worktree list` shows only
the main worktree.

## R-B composition revalidation

Dependency-graph inspection of the committed tree:

- `src/App.tsx` imports Evidence-related symbols only from
  `./components/EvidenceWorkbench.js` (the `EvidenceWorkbench`
  component and the `EvidenceWorkbenchCapability` type). It contains
  no `application/evidence` or `core/evidence` import, by single-line
  and multi-line import inspection and by whole-file search for
  `vidence` (hits are only the component import, the optional
  `evidenceCapability` prop, and conditional rendering of
  `EvidenceWorkbench`).
- `src/components/EvidenceWorkbench.tsx` imports only `react` and the
  `ResearchService` type. It defines the narrow
  `EvidenceWorkbenchCapability` interface (`subscribe`, `getSnapshot`,
  `hydrate`, `recover`, `admit`, `retryPending`) and
  presentation-only view types. No other component imports Evidence
  paths.
- `src/main.tsx` is the sole constructor of `EvidenceWorkbenchService`
  (with `ResearchService` and `new IndexedDbEvidencePersistence()`)
  and injects the service instance as the `evidenceCapability` prop
  to `App` and to the pre-Repository `EvidenceWorkbench`. The service
  satisfies the capability structurally; the application layer does
  not import the UI type. Persistence, startup/admission coordinators,
  proposal construction, retry identity, and freshness decisions stay
  behind `EvidenceWorkbenchService` in the application layer.
- No broad persistence object or coordinator is passed to UI; the
  service holds them in private fields.
- Bypass checks: `tsconfig.json` defines no `paths`; `vite.config.ts`
  defines no alias; `src/` contains no dynamic `import(...)`, no
  `require(...)`, no re-export of Evidence modules from non-Evidence
  paths, and no global-state handoff (the only `globalThis`/`window`
  uses are pre-existing platform Web Crypto and directory-picker
  calls). The only `*evidence*` directories are
  `src/application/evidence` and `src/core/evidence`; no folder was
  renamed to evade the forbidden pattern.
- Admission is invoked only from the explicit "Submit Evidence
  admission" button handler; mount-time behavior calls `hydrate()`
  (read-only startup load) only.

## Focused and non-regression evidence

Focused group A (`npm test -- <8 files>`): EvidenceWorkbenchService,
EvidenceStartupCoordinator, EvidenceAdmissionCoordinator,
evidenceValidation, IndexedDbEvidencePersistence, ResearchService,
researchDependencyDirection, platform dependencyDirection —
**8 files, 178 tests passed**.

Focused group B (`npm test -- <5 files>`): EvidenceWorkbench, App,
ResearchWorkbench, RepositoryStartup, ComparisonHistoryControls —
**5 files, 53 tests passed**.

Unit #5 behavioral coverage (committed test titles):
`EvidenceWorkbenchService.test.ts` (6) — capability contract satisfied
without UI importing application/evidence; no automatic admission
during startup hydration; known non-commit pending proposal retryable
and competing admissions blocked; fail-closed on uncertain outcomes
until explicit recovery reloads startup; previously-acknowledged-
missing kept distinct through the startup path; Unit #4 freshness gate
not bypassed when stale startup READY publishes after acknowledgment.
`EvidenceWorkbench.test.tsx` (3) — admits Evidence only through
explicit user action; keeps previously-acknowledged-missing distinct
and mutation-blocked; requires retry of pending known non-commit
before competing admission.

Unit #3/#4 non-regression (20 + 37 tests) includes reentrant-READY
blocking, exact pending S1 retention and retry, competing admission
blocked during in-flight retry, retry rejected when READY S0 differs,
uncertain initial write → recovery-required, no recreation of a
previously-acknowledged-but-missing dataset, rejected/malformed save
treated as uncertain, stale acknowledgment not overwriting newer
startup, no admission against late stale READY from
pre-acknowledgment hydration, and explicit REJECTED judgments creating
no Evidence.

## Type, build, diff, and scope results

- `npx tsc -p tsconfig.json --noEmit` (strict, `src`): PASS.
- Strict TypeScript on touched/accepted tests (`--strict --target
  ES2022 --moduleResolution Bundler --module ESNext --jsx react-jsx`):
  `EvidenceWorkbenchService.test.ts`, `EvidenceWorkbench.test.tsx`,
  `researchDependencyDirection.test.ts`,
  `EvidenceStartupCoordinator.test.ts`,
  `EvidenceAdmissionCoordinator.test.ts`: PASS.
- `npm run build` (`tsc -b && vite build`): PASS; worktree clean
  afterward.
- `git diff --check` (worktree) and `git diff --check d5a3e16 HEAD`
  (remediation range): PASS.
- Frozen/protected scope since the clean baseline `b980f3d3…`:
  `src/core/evidence/`, `src/application/evidence/evidencePersistence.ts`,
  `src/application/evidence/EvidenceStartupCoordinator.ts`,
  `src/application/evidence/EvidenceAdmissionCoordinator.ts`,
  `src/platform/browser/IndexedDbEvidencePersistence.ts`,
  `docs/architecture/V0.5-E-PHASE-DEFINITION-0.1.0.md`,
  `docs/architecture/V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`,
  `package.json`, `package-lock.json`, `tsconfig.json`,
  `vite.config.ts`, `src/platform/sqlite/schema.sql`: unchanged. The
  frozen policy, ALTVAL-001 record, and remediation decision are
  byte-identical to their creating checkpoints (`aac6f0c`, `b2d80c1`,
  `d5a3e16`).
- Source, tests, and configuration remained byte-identical to the
  entry HEAD throughout this gate; only the three authorized
  documentation paths were changed.

## Resource and scope assessment

The candidate-specific architecture non-termination and resource
amplification identified by ALTVAL-001 is **resolved**: the identical
corrected architecture test completes with 15/15 actual assertions on
both the clean baseline tree and the remediated candidate under the
default runner, the formerly-OOM P2 grouping completes without
subdivision, and no partition required heap, worker, or timeout
changes. Increased Node/V8 heap was not used and is not relied on as
evidence. The resolution mechanism is R-A (template-aware token loop
with an explicit progress invariant) plus R-B (no UI-layer reachability
of `application/evidence`), as authorized by the frozen remediation
decision; no other change contributed.

## Non-claims

This record does not:

- relabel any default validation run as PASS;
- mark Unit #5 implemented-complete, checkpoint-complete, or
  independently accepted;
- constitute or begin the Unit #5 independent audit;
- amend frozen V0.5-E semantics, the frozen policy, the remediation
  decision, or any accepted Unit #1–#4 contract;
- authorize heap, worker, timeout, or runner-configuration changes.

All temporary artifacts (manifests, logs, and the baseline worktree)
were removed before the checkpoint.

## Next gate

**V0.5-E UNIT #5 IMPLEMENTATION CHECKPOINT COMPLETION**

Blocker closure authorizes only resumption of the Unit #5
implementation-checkpoint gate. Unit #5 independent audit remains a
separate later gate.
