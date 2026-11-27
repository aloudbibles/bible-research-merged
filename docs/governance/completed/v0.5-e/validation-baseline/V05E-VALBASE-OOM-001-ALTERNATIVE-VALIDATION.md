# V05E-VALBASE-OOM-001 — Authorized Alternative Validation Record

Gate: V0.5-E VALIDATION BASELINE BLOCKER AUTHORIZED ALTERNATIVE
VALIDATION — V05E-VALBASE-OOM-001
(prompt V05E-VALBASE-OOM-ALTVAL-001, single-use).

Governing policy:
`docs/governance/completed/v0.5-e/validation-baseline/V05E-VALIDATION-BASELINE-RESOURCE-POLICY-0.1.0.md`
(0.1.0, frozen). This gate executed the policy; it did not redesign it.

## Verdict

**ALTERNATIVE VALIDATION FAIL**

`V05E-VALBASE-OOM-001` remains **OPEN**. The precise failed policy
criteria are recorded under "Failed policy criteria" below.

Default repository validation remains recorded as
**DEFAULT VALIDATION INCOMPLETE / BASELINE-BLOCKED**. It is not
relabeled PASS by this record.

## Identities

- Entry committed HEAD: `aac6f0c319a2d2ff0e32a912a3fbe038ee68cf29`
  (policy checkpoint; sole parent
  `c33358b02ed14b55b93ed3df00166e43d8a9c354`).
- Clean baseline applicable to the candidate:
  `b980f3d3fc4b79eea0cb7f9e21a9f7f68b02636b`. The two later commits
  changed documentation only; `src/` and committed `tests/` are
  identical between the baseline and the entry HEAD.
- Candidate identity: the six preserved uncommitted Unit #5 changes
  layered over the entry HEAD. Entry and exit fingerprints matched the
  recorded V05E-UNIT5-IMPL-VALREC-001 provenance exactly:
  - `git diff --binary` for `src/App.tsx` + `src/main.tsx`:
    `06faa7b63ab1dfa5712140a456ecb7299daeeb9a67fa68a30e4bfd041ec63a67`
  - `src/application/evidence/EvidenceWorkbenchService.ts`:
    `47fba65f46583dcf8e658ddf12ca97983162f22db446e3519303d1dc41fb44fd`
  - `src/components/EvidenceWorkbench.tsx`:
    `64d11105602790ebedd3a0ce36d8fc1ccb7885951ff3a9d6d3719c5457002a36`
  - `tests/application/evidence/EvidenceWorkbenchService.test.ts`:
    `824a3eaf3fe0da3f7fb050ad5559702e41f00877f502631bae6171fa2b37cc7d`
  - `tests/components/EvidenceWorkbench.test.tsx`:
    `866af13dd364cd2cf3f40200ae41e93e190e0660ff2e922b78e247b926a83797`
- Environment: Windows, Node v22.16.0, vitest 3.2.7, typescript 7.0.2
  (installed through the repository's `latest` dependency ranges).

## Baseline-equivalence eligibility

**BASELINE-EQUIVALENCE ELIGIBLE**, established from the durable prior
evidence recorded in `docs/governance/completed/v0.5-e/validation-baseline/V05E-VALBASE-OOM-001.md`:

- the candidate default runs (`npm test` and
  `npm run test -- tests/architecture/researchDependencyDirection.test.ts`)
  terminated with Node/V8 heap exhaustion; and
- the ordinary full-suite `npm test` OOM reproduced in a temporary
  clean worktree at the committed chain anchor `b980f3d3…` without the
  candidate changes.

The frozen policy requires reproduction of the materially equivalent
non-assertion failure on the clean committed baseline with the same
repository-default command; it does not require fresh reproduction when
durable recorded evidence exists. Eligibility establishes only that
alternative validation may proceed; it does not establish candidate
PASS and this record claims no identical root cause for every observed
OOM beyond the materially equivalent non-assertion OOM class.

## Test manifest

Generated mechanically with `npx vitest list --filesOnly` at the
repository root using repository-default configuration (no vitest
config file; default discovery). 33 files, 0 duplicates, sorted
ordinally:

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

The two untracked candidate test files are selected by default
discovery and are included.

## Partition plan, subdivision history, and execution

Initial plan: sequential chunks of 5 over the sorted manifest
(P1–P7). Every partition was invoked as
`npm test -- <assigned files>` (repository-default `vitest run`
semantics; only simultaneous test-file breadth reduced; no test-name
filters; no timeout, worker, Vitest/Vite, production, or test changes).

| Partition | Files | Result |
|---|---|---|
| P1 | manifest 1–5 | PASS — 5 files, 104 tests |
| P2 | manifest 6–10 | Node/V8 heap OOM (worker FATAL "Reached heap limit"); subdivided |
| P2a | manifest 6 (architecture test alone) | Node/V8 heap OOM under default runner; covered by the documented bounded architecture execution below |
| P2b | manifest 7 (App.test.tsx) | PASS — 1 file, 41 tests |
| P2c | manifest 8–10 | PASS — 3 files, 19 tests |
| P3 | manifest 11–15 | PASS — 5 files, 89 tests |
| P4 | manifest 16–20 | PASS — 5 files, 111 tests |
| P5 | manifest 21–25 | PASS — 5 files, 58 tests |
| P6 | manifest 26–30 | PASS — 5 files, 69 tests |
| P7 | manifest 31–33 | PASS — 3 files, 35 tests |

Successful leaf partitions: 32 of 33 manifest files, 526 tests, 0
assertion or runtime failures.

Mechanical reconciliation of the final assignment (P1, P2a-bounded,
P2b, P2c, P3–P7) against the manifest: 33 assigned, 0 duplicate
assignments, 0 manifest files missing, 0 extraneous assignments. The
architecture file is accounted for exactly once, by the explicitly
documented equivalent bounded execution below.

## Architecture actual-result attempt

`tests/architecture/researchDependencyDirection.test.ts` OOMs under
the default runner even standalone (P2a). A semantics-preserving
bounded execution was constructed:

- The committed test file (byte-identical to HEAD; verified by
  `git diff HEAD` empty for that path) was bundled with esbuild
  (`--bundle --format=esm --platform=node --target=node22
  --external:typescript`), with only the `vitest` module aliased to a
  faithful assertion harness implementing `describe`, `it`, and
  `expect` with `toEqual` (Node `assert.deepStrictEqual`), `toContain`
  (string/array/Set/iterable membership), `toBe` (`Object.is`), and
  `.not` inversion. No test code, assertion, or asserted source scope
  was altered; the repository `typescript` package was used unbundled.
- Run under plain Node with the working directory at the scanned tree
  root.

Results:

- **Clean baseline** (temporary worktree at `b980f3d3…`):
  **11 passed, 0 failed** — all architecture assertions pass.
- **Candidate worktree:** 8 of 11 tests passed, then the process
  exhausted the V8 heap (~4.3 GB Mark-Compact, FATAL "Reached heap
  limit") inside test 9, "keeps the Evidence browser adapter out of
  the UI import graph", whose module graph is rooted at `src/App.tsx`.

No actual assertion result exists for the candidate's architecture
test. The failure is an unbounded loop, not a bounded resource need,
so no semantics-preserving bounded execution can yield the required
assertion result for the candidate.

## Root-cause diagnostics (supplementary)

- A capped per-file scan of every `src/` file with the committed
  test's scanner invocation
  (`createScanner(true, LanguageVariant.Standard, source)` from
  `typescript/unstable/ast`, typescript 7.0.2) terminates on every
  file except the committed, accepted Unit #4 file
  `src/application/evidence/EvidenceAdmissionCoordinator.ts`
  (> 2,000,000 tokens emitted from a 21,398-byte file without EOF).
- The scanner stops advancing at offset 11266: a `#` character inside
  the template literal
  `` `Current Unit #3 READY Evidence failed validation: …` ``.
  After the naive token loop crosses the template substitution, the
  remaining template text is tokenized as code; `#` followed by a
  non-identifier character (`3`) yields an error token without
  advancing the scanner position, so the committed test helper
  `scanTokens` loops forever and the token array exhausts the heap.
- At the committed HEAD, no `src/` module imports
  `EvidenceAdmissionCoordinator`, so the committed architecture test
  never scans that file and completes (baseline 11/11). The candidate
  adds `App.tsx → application/evidence/EvidenceWorkbenchService.ts →
  EvidenceAdmissionCoordinator.ts` reachability, which makes test 9
  scan the non-terminating file.
- Additional static finding: the candidate's direct import
  `src/App.tsx → ./application/evidence/EvidenceWorkbenchService.js`
  resolves to `application/evidence/evidenceworkbenchservice.ts`,
  which matches the committed test's forbidden
  `/(?:^|\/)(?:evidence|compiler|concordance)(?:\/|\.|$)/` rule
  (forbidden in every layer, including `ui`, outside
  `core/evidence/`). Even if the scan terminated, test 9 would report
  forbidden references for the candidate's UI wiring. The candidate's
  integration approach conflicts with the committed architecture
  test's UI-layer Evidence isolation rule as written.

These diagnostics inform the next gate; they do not alter the policy
verdict, assign semantic blame, or amend frozen semantics.

## Other evidence on the candidate

- Focused Unit #5 behavioral tests: PASS
  (`EvidenceWorkbenchService.test.ts` 5 tests in P1;
  `EvidenceWorkbench.test.tsx` 3 tests in P2c, including
  explicit-user-action-only admission).
- Accepted Unit #3/#4 non-regression: PASS
  (`EvidenceStartupCoordinator.test.ts` 20 tests,
  `EvidenceAdmissionCoordinator.test.ts` 37 tests including
  stale-startup freshness, known-noncommit exact retry, competing
  mutation blocking, uncertainty fail-closed, and
  previously-acknowledged-missing distinctions).
- Core Evidence validation, browser Evidence persistence,
  ResearchService, and touched App/component tests: PASS within their
  partitions (including `evidenceValidation.test.ts`,
  `IndexedDbEvidencePersistence.test.ts` 37 tests,
  `ResearchService.test.ts` 32 tests, `App.test.tsx` 41 tests).
- Platform dependency-direction test
  (`tests/platform/aloudbibles/dependencyDirection.test.ts`): actual
  PASS within P6.
- TypeScript and production build: `npm run build`
  (`tsc -b && vite build`): PASS on the candidate worktree.
- `git diff --check`: PASS.
- Frozen V0.5-E semantic documents and protected prior-unit files:
  unchanged (worktree contains only the six preserved candidate
  changes).

## Failed policy criteria

1. **Architecture actual-result rule:** no semantics-preserving
   bounded execution yields an actual assertion result for the
   candidate; the candidate's architecture run fails by unbounded
   scan non-termination and heap exhaustion. Baseline OOM was not
   treated as PASS, and the test was not weakened or rewritten.
2. **Candidate-specific resource amplification:** the identical
   bounded execution completes on the clean baseline (11/11) and
   exhausts the heap only with the candidate changes present. The
   amplification mechanism is candidate-introduced reachability of a
   scanner-non-terminating committed file.
3. **Documented static architecture conflict:** the candidate's
   direct UI-layer import of `application/evidence/…` is a forbidden
   reference under the committed architecture test's rules, so an
   architecture PASS is not attainable for this candidate as wired.

Per the frozen policy, any of these alone requires ALTERNATIVE
VALIDATION FAIL and keeps the blocker OPEN.

## Non-claims

This record does not:

- relabel the default validation as PASS;
- establish Unit #5 semantic rejection beyond the specific failed
  criteria above;
- amend frozen V0.5-E semantics, the committed architecture test, or
  the frozen policy;
- checkpoint the Unit #5 implementation or begin its independent
  audit;
- authorize heap, worker, timeout, or runner-configuration changes.

All temporary artifacts (the baseline worktree, bundle harness,
diagnostic scripts, manifests, and logs) were removed from the
repository before final judgment; no production code, committed test,
configuration, or preserved candidate file was changed by this gate.

## Next gate

A narrowly scoped blocker remediation/validation decision derived from
the failed policy criteria above. Do not return to Unit #5
implementation checkpointing until `V05E-VALBASE-OOM-001` is CLOSED.
