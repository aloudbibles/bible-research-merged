# V0.5-E Phase-Completion Independent Implementation Acceptance Audit

Record ID: V05E-PHASE-COMPLETION-INDEPENDENT-IMPLEMENTATION-ACCEPTANCE-AUDIT-001

Gate: V0.5-E PHASE-COMPLETION INDEPENDENT IMPLEMENTATION ACCEPTANCE
AUDIT (prompt V05E-PHASE-COMPLETION-INDEPENDENT-AUDIT-001, single-use;
154 non-empty lines counted and matched against the declared total of
154).

Role: independent phase-level acceptance auditor only. This gate
performed no remediation, implemented no backlog item, redesigned no
frozen semantics, and modified no source, test, configuration, policy,
or prior audit/remediation/roadmap artifact. Its only mutations are this
record and a minimal AGENTS.md status reconciliation.

## Verdict

```text
V0.5-E PHASE-COMPLETION INDEPENDENT IMPLEMENTATION ACCEPTANCE AUDIT:
PASS

V0.5-E implementation: INDEPENDENTLY ACCEPTED, subject to final
freeze and status reconciliation. V0.5-E is NOT marked FROZEN or
COMPLETE by this gate.
```

Independently counted contract matrix: 22 INV + 38 AC + 52 Negative +
21 AuditTargets = 133 items; 133 VERIFIED, 0 EVIDENCE-GAP, 0 VIOLATED,
0 DEFERRED-BY-FROZEN-AUTHORITY, 0 OUT-OF-SCOPE. New acceptance-blocking
findings: 0. New observations (non-findings): 3.

## 1. Entry gate

| Check | Result |
|---|---|
| Prompt integrity | 154 non-empty newline-delimited lines; final declaration `TOTAL PROMPT LINES: 154` matched |
| Repository root / branch | `C:\Projects\bible-research-merged` / `master` |
| Entry HEAD | `9cb1904a22f6219875719e200140440d9ee77336` (expected; matched) |
| HEAD sole parent | `157556c13154cf868ecaa4c92b165918b7a51c81` (matched) |
| HEAD paths | exactly two: `AGENTS.md` (M), `docs/governance/completed/v0.5-e/phase-completion/V05E-REMAINING-UNITS-ROADMAP-REVIEW-001.md` (A) |
| Worktree / index / untracked | clean (`git status --porcelain --untracked-files=all` empty); `git worktree list` shows only the active worktree |
| Predecessor documentation-only | `git diff --stat 157556c1 HEAD -- src tests package.json package-lock.json tsconfig.json vite.config.ts index.html` empty; tree OIDs `src` = `80e3f62ddcc192c29c6782e61ad6a6f698dcc140`, `tests` = `c4f6714d550e84275bcc9454531850765090744d` identical at both commits |
| Predecessor result | V05E-UNIT5-FINAL-STATUS-ROADMAP-001 = Unit #5 INDEPENDENTLY ACCEPTED / remaining implementation units 0 / phase not yet complete (read from the roadmap artifact Sections 3, 7, 8) |
| Roadmap matrix | mechanically counted: 133 rows, all `SATISFIED` (22 INV, 38 AC, 52 Negative, 21 AuditTarget) |
| Non-blocking inputs | V05E-UNIT5-REAUD2-001 MINOR / NON-BLOCKING / OPEN; V05E-UNIT5-AUD-004 OBSERVATION; V05E-IMPL1-AUD-001 TEST-GAP (matched) |
| Ancestry | all 38 authoritative checkpoints are ancestors of HEAD: `0793608`, `acf48cb`, `977bb3d`, `2328ec1`, `5c8f582`, `e6eb483`, `02baad1`, `9f40ccf`, `176763e`, `239d471`, `4a68564`, `b20278a`, `7c10d50`, `ec13567`, `6b2cab3`, `2f7aabd`, `94d3452`, `96a7f86`, `6077b69`, `8e18318`, `71dd1cd`, `b1be6b3`, `b980f3d`, `c33358b`, `aac6f0c`, `b2d80c1`, `d5a3e16`, `8029b4e`, `9c39280`, `83ad619`, `d70019a`, `00ffdb8`, `eb50c69`, `e0a5dbd`, `a70a308`, `09bf635`, `157556c`, `9cb1904` |

No STOP condition was triggered.

## 2. Independence method

1. The complete frozen specification
   (`V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`) was read in full and the
   catalog IDs were mechanically counted from the document text
   (`INV-01..22`, `AC-01..38`, `Negative-01..52`, `AuditTarget-01..21`)
   before the roadmap matrix was consulted as evidence.
2. The complete Evidence implementation surface at HEAD was read
   directly: `src/core/evidence/{EvidenceTypes,evidenceValidation,index}.ts`,
   `src/application/evidence/{evidencePersistence,EvidenceStartupCoordinator,EvidenceAdmissionCoordinator,EvidenceWorkbenchService}.ts`,
   `src/platform/browser/IndexedDbEvidencePersistence.ts`,
   `src/components/EvidenceWorkbench.tsx`, the Evidence portions of
   `src/App.tsx` and `src/main.tsx`, and
   `tests/architecture/researchDependencyDirection.test.ts` (R-A
   scanner) in full.
3. The cross-unit state machine (Unit #3 READY/attempt → Unit #4
   snapshot states → Unit #5 `hydrate()`/`recover()` replacement and
   witness rules) was traced by hand before any probe was written,
   specifically to find a path by which a stale pre-acknowledgment
   READY could become the mutation base, or a non-acknowledged outcome
   could become durable or advance the witness.
4. Eleven fresh temporary probes (Section 5) were written against the
   public `EvidenceWorkbenchService`, the Core API, and the real
   `IndexedDbEvidencePersistence` under `fake-indexeddb`, run, and
   deleted before any documentation mutation. No committed test,
   source, configuration, heap, worker, timeout, or script was changed.
5. Prior PASS declarations and summaries (unit audits, AGENTS.md,
   roadmap) were treated as claims; every matrix row below cites
   committed test evidence (Appendix A codes), implementation surface,
   and where applicable a fresh probe.

## 3. Authoritative inputs

Read in full: `AGENTS.md` at `9cb1904a` (status Section 1, Unit #1–#5
records, Section 5 workflow, Section 6 ledger);
`V0.5-E-EVIDENCE-PROMOTION-AUDIT-0.1.0.md`;
`V0.5-E-PHASE-DEFINITION-0.1.0.md` (Sections 1–2, 4, 6–7 decision
headings, 10 scope/deferred, 16);
`V05E-REMAINING-UNITS-ROADMAP-REVIEW-001.md`;
`V05E-UNIT5-REAUD-001-CONTROLLED-INDEPENDENT-REAUDIT-ROUND2.md`
(Sections 13–15 in full); `V05E-UNIT5-INDEPENDENT-IMPLEMENTATION-AUDIT-001.md`
(AUD-004 record and Section 13). Read for boundary and provenance:
`V0.5-D-RESEARCHRUN-OBSERVATION-0.1.0.md` and
`V0.5-C-HISTORY-PERSISTENCE-0.1.0.md` via their unchanged status
(Section 9) and the frozen specification's inherited-boundary table;
the Unit #5 policy/blocker/remediation records listed in Section 9 via
their unchanged status and AGENTS.md summaries; Unit #1–#4 records via
AGENTS.md Section 1 and the committed test suites. Chat history,
prompt file names, and agent summaries were not treated as authority.

## 4. Cross-unit integration audit

### 4.1 Authority composition

- Unit #1 (`evidenceValidation.ts`) is the sole semantic validator.
  Unit #2's adapter, Unit #3's startup coordinator, and Unit #4's
  admission coordinator all call `validateEvidenceDataset` /
  `validateEvidenceDatasetEvolution` / `proposeEvidenceAdmissionDecision`
  from `core/evidence`; no second validator, identity rule, or chain
  derivation exists elsewhere (static search, Section 6.3).
- Unit #3 (`EvidenceStartupCoordinator`) receives a frozen `{ load }`
  projection; it cannot call `save` (T3.9, T3.10, T3.14). Its READY
  carries `attempt`, `researchState`, `evidenceDataset`, and
  `evidenceSource`.
- Unit #4 (`EvidenceAdmissionCoordinator`) receives frozen `{ getSnapshot }`
  and `{ save }` projections (T4.1). It alone serializes semantic
  mutation (`#beginMutation`), constructs proposals, and publishes S1
  only after `acknowledged` (T4.10).
- Unit #5 (`EvidenceWorkbenchService`) composes the two coordinators,
  exposes `hydrate` / `recover` / `admit` / `retryPending`, and adds only
  the recovery gate (R-C guards + R-D witness). It delegates proposal
  construction, freshness, retry identity, and persistence outcomes to
  Unit #4 and does not duplicate either state machine (Section 6.4).
- Composition (`main.tsx`) is the only constructor of
  `IndexedDbEvidencePersistence` and `EvidenceWorkbenchService`; the UI
  receives the structural `EvidenceWorkbenchCapability` only.

### 4.2 Identity, ownership, outcome, supersession, cardinality

Across Core → persistence → startup → admission → recovery → UI the
record shapes are exactly `EvidenceAdmissionDecision { id, observationId,
actorAttribution, outcome, supersedesDecisionId? }` and `Evidence { id,
observationId, establishingDecisionId }` (`EvidenceTypes.ts`). There is
no timestamp, no `researchRunId`, no History field, no claim/lineage
field, and no UI-derived field. ResearchRun scope is inherited only via
the source Observation (`validateDecision` requires the Observation to
exist in the validated Research state; `validateResearchState` validates
its ownership). Persistence serializes the validated dataset verbatim
(`JSON.stringify(envelope)`), and P1 confirms a three-Decision chain
with a single Evidence survives restart byte-for-byte with establishing
Decision D1 and effective Decision D3.

### 4.3 Startup is load-only

`EvidenceStartupCoordinator` holds `{ load }` only; `hydrate()` in
Unit #5 calls `startup.hydrate()` and never calls `admit`; P9 recorded 0
save calls across repeated `hydrate()`, `recover()`, restart, and
rejected proposals. The only Unit #2 write performed during a load is
the non-semantic acknowledgment-witness migration after a successfully
decoded snapshot with a valid co-stored marker (T2.7, T2.12, T2.13);
it carries no Evidence semantics and cannot establish readiness.

### 4.4 Admission is explicit only

The only entry points that reach `persistence.save` are
`EvidenceAdmissionCoordinator.admit(judgment)` and `retryPending()`;
both are reached only through the service's same-named methods, which
the UI invokes only from the explicit "Submit Evidence admission" and
"Retry pending Evidence proposal" buttons (TC.1, TC.3). Mount effects
call `hydrate()` only. Hydration READY publication, recovery
publication, render, History/comparison activity, and Research
creation never call `admit` (T5.2, P9, P10).

### 4.5 Known non-commit, uncertainty, freshness, missing-data

- Known non-commit: Unit #4 retains S0 and the exact S1 object;
  competing `admit` is blocked (`pending-proposal`); `retryPending` saves
  the identical object; Unit #5 `recover()` is blocked before hydration
  while pending; `hydrate()` never replaces a `pending-known-noncommit`
  coordinator (T4.11–T4.13, T4.15, T5.3, T5.11, TC.3; P7, P3).
- Uncertain: Unit #4 publishes `recovery-required`; `admit` and
  `retryPending` are blocked; Unit #5 `hydrate()` never replaces a
  `recovery-required` coordinator, so read-only hydration cannot
  reclassify uncertainty; only `recover()` re-establishes READY from
  the freshly loaded durable dataset, which equals S1 when the write in
  fact committed (P6a) and S0 when it did not (P6b) — never the
  proposal object (T4.17, T5.4, T5.12).
- Freshness: an acknowledgment that completes while a later startup
  attempt is in flight publishes `acknowledged-needs-startup-refresh`
  with the attempt current at acknowledgment; `admit` is blocked until a
  READY from a strictly later attempt (T4.22, T4.23). `hydrate()` does
  not replace that state (AUD-004); `recover()` requires a strictly
  later attempt before replacement (T5.9) and additionally requires no
  acknowledged mutation, no write start, and the same coordinator since
  the recovery context was captured (R-D; T5.15–T5.19, T5i.2). Hand
  trace: acknowledgment publishes only `ready` or
  `acknowledged-needs-startup-refresh`, never `not-ready`; from
  `acknowledged-needs-startup-refresh`, `#readyForAdmission` returns
  blocked without publishing when the current attempt is not strictly
  later; therefore `hydrate()`'s `not-ready` replacement branch cannot
  observe a coordinator that holds unrefreshed acknowledged S1. P5
  confirms this against the real adapter.
- Missing-data: the adapter reports `previously-acknowledged-but-missing`
  on load whenever a witness or co-stored marker exists without the
  snapshot (T2.2, T2.3, T2.5), and as a known-non-commit kind on save;
  Unit #3 publishes `failed/evidence/persistence/previously-acknowledged-but-missing`;
  Unit #4 blocks `admit` and `retryPending` (T4 `it.each`, T4.18,
  T4.19); Unit #5 and the UI surface it as distinct and
  mutation-blocked (T5.5, T5.14, TC.2). P2 confirms across a real
  restart that `hydrate`, `admit`, `retryPending`, and `recover` all
  fail closed, nothing is recreated, and a genuinely fresh factory is
  the only path to `never-created`.

### 4.6 Non-mutation of other frozen domains

Evidence modules import nothing from History, Scripture persistence,
transform graph, or Research persistence; Research state is consumed
read-only (`validateResearchState`) and P10 confirms the Research
snapshot object is unchanged by Evidence admission. No Observation,
ResearchRun, HistoryEntry, or Scripture record is written by any
Evidence path.

## 5. Fresh adversarial probes

All probes were written in one temporary file
(`tests/application/evidence/__phase_audit_probe__.test.ts`), executed
with `npx vitest run`, and deleted; the worktree was confirmed clean
before the full validation gates and before documentation mutation.
Persistence-sensitive probes used the real `IndexedDbEvidencePersistence`
under `fake-indexeddb`, wrapped only to gate save start / result
delivery or to substitute a reported outcome without changing adapter
semantics. Result: **11 / 11 passed** (first run: 10/10; P10 added and
re-run: 11/11).

| Probe | Phase-level risk | Set-up | Observed result |
|---|---|---|---|
| P1 | Superseding ACCEPTED/REJECTED across persistence reload | Service: ACCEPT D1(+E1) → REJECT D2 → ACCEPT D3; reacceptance with a new `evidenceId` attempted; new service + new adapter over the same storage | Reacceptance with new Evidence id rejected (`proposal-invalid`); restarted READY dataset exactly `{D1, D2⊃D1, D3⊃D2}` + `{E1 est D1}`; effective = D3; fresh adapter decodes identical dataset; duplicate `decision-2` after restart rejected with store unchanged |
| P2 | Previously-acknowledged-missing across restart | ACK D1; delete snapshot DB only; new service over same factory | Startup `failed/evidence/persistence/previously-acknowledged-but-missing`; admission `not-ready`; `admit`, `retryPending`, `recover` all blocked; 0 saves; store still `previously-acknowledged-but-missing`; genuinely fresh factory yields `never-created` loaded-empty READY (distinct) |
| P3 | Stale S0 competing S2 omitting S1 | Two services over one storage both READY on empty S0; A acknowledges D1; B proposes S2 from stale S0 | B's save → `known-non-commit` (adapter evolution check against stored S1); durable S1 intact; B enters `pending-known-noncommit`; read-only `hydrate()` preserves the pending state; exact retry blocked `authoritative-state-changed` without discarding S1; `recover()` blocked. See OBS-001 |
| P4 | Self-supersession, 2-cycle, anchor-equality substitution, Evidence-id reuse across sources | Core API | Self-supersession and cycle rejected; proposal reusing `evidence-1` for `observation-2` rejected; `observation-2` has no effective Decision despite identical content/anchors |
| P5 | Startup hydration racing admission (real adapter) | Admission save start gated; read-only `hydrate()` started before the write and published READY attempt 2 with empty S0; write released | Admission `acknowledged`; coordinator `acknowledged-needs-startup-refresh`; `admit` from stale READY blocked `startup-refresh-required`; `recover()` (attempt 3) ok and READY holds S1; subsequent REJECT D2 acknowledged; durable chain `{D1, D2⊃D1}` + `{E1}` |
| P6a | Uncertain outcome where the commit actually happened | Real save executed; reported `uncertain-outcome` | `recovery-required`; `admit`/`retryPending` blocked; read-only `hydrate()` leaves `recovery-required`; `recover()` → READY from decoded durable S1 (identities preserved); exactly 1 inner save |
| P6b | Uncertain outcome where no write occurred | Save short-circuited; reported `uncertain-outcome` | `recovery-required`; `recover()` → READY on durable S0 (`never-created`, empty); proposal not merged; 0 inner saves |
| P7 | Known non-commit retry across service composition (real adapter) | First save positively refused without writing | `pending-known-noncommit` with the same S1 object; competing `admit` blocked `pending-proposal`; read-only `hydrate()` preserves identical S1 object; `recover()` blocked; store still `never-created` (no witness advanced); `retryPending` → `acknowledged` with dataset `toEqual` the pending S1; store decodes exactly S1; second retry blocked `no-pending-proposal` |
| P8 | Repeated coordinator replacement without witness/freshness reset | ACK D1 → `recover()` (replacement 1) → ACK D2 → `recover()` (replacement 2) → `recover()` with a synchronous subscriber that admits D3 at the recovery READY publication | Racing admission fired and was `acknowledged`; the raced recovery returned `blocked`; a strictly later `recover()` ok; READY and fresh adapter both hold `{D1, D2⊃D1, D3⊃D2}` + `{E1}` |
| P9 | Passive paths never write; blocked/rejected never advance witnesses | `hydrate()` ×2, `recover()`, two invalid proposals, `retryPending` with nothing pending, restart, delete snapshot DB | 0 save calls; store `never-created`; restart READY `never-created`; after deleting the snapshot DB the store is still `never-created` (no witness was ever established) |
| P10 | Cross-dataset validity after READY | Research `createObservation` after composite READY; admit the new Observation; re-hydrate; admit again | Premature admission rejected `proposal-invalid` (not an eligible source under the validated READY pair), 0 saves; after `hydrate()` (attempt 2) admission acknowledged; Research snapshot object unchanged by admission. See OBS-003 |

Durable reload produced exactly the authoritative acknowledged dataset
and decision chain in P1, P5, P7, P8. No stale S0 replaced acknowledged
S1 (P3, P5, P8). No competing S2 omitted or incorrectly superseded S1
(P3). Blocked, rejected, known-non-commit and uncertain-without-commit
outcomes did not become durable or advance acknowledged-only witnesses
(P6b, P7, P9).

## 6. Architecture, authority, persistence and restart review

### 6.1 Dependency direction

Architecture suites executed standalone:
`tests/architecture/researchDependencyDirection.test.ts` 15/15 and
`tests/platform/aloudbibles/dependencyDirection.test.ts` 5/5 (20 actual
assertions-as-tests). Browser Platform sources contain no `node:`/`fs`/
`path`/`crypto` import.

### 6.2 R-A scanner

`scanTokens` tracks the brace depth at each `TemplateHead`/`TemplateMiddle`,
rescans the matching `}` as template text, and throws an explicit
diagnostic if the scanner fails to advance; roots (`core/research`,
`core/evidence`, `application/research`, the two UI roots, the three
adapters/ports/coordinators), traversal (`moduleGraph` over resolved
local modules incl. tsconfig `paths`, which are absent), forbidden
pattern set (`sql.js`, Node modules, SQLite, evidence/compiler/
concordance paths, History modules per layer, presentation/platform per
layer, React outside UI, prohibited IndexedDB/SQL identifiers), and the
four committed scanner regressions are intact. The import after
template content in the regression fixture is detected.

### 6.3 Authority bypass search (static, whole `src/`)

No dynamic `import()` or `require(`; no tsconfig `paths`/`baseUrl`; no
Vite alias; no `export * from` / `export {..} from` in components; no
`globalThis`/`window`/`localStorage`/`sessionStorage`/`document` use in
Evidence modules; `indexedDB`/`IDB*` referenced outside `platform/` only
by `main.tsx` constructors; `EvidenceWorkbench.tsx` imports only `react`
and a type from `application/research/ResearchService`; no `Date`,
`timestamp`, `createdAt`, `History`, `claim`, `lineage`, `provenance`,
or `compiler` token in any Evidence module. No service locator or global
state exists; the service is held in a `useRef` in the composition root
and passed structurally.

### 6.4 No duplicated state machine

`EvidenceWorkbenchService` holds no Evidence dataset, pending proposal,
or READY state of its own; its snapshot re-publishes the two
coordinators' snapshots plus `operation`, `lastMutation`,
`operationError`, and its R-C/R-D predicates read only public Unit #4
snapshot fields. The UI holds form input and a notice string only.

### 6.5 Persistence and restart

Verified against frozen rules: never-created (T2.2, T2.4; P9), decoded
(T2.8; P1), read failure (T2.12, T2.24–T2.26; T3.11), malformed /
unsupported (T2.11 `it.each`; T3.7), known-non-commit (T2.17, T2.18),
uncertain (T2.21, T2.22), previously-acknowledged-missing (T2.2, T2.3,
T2.5; P2). Accepted Evidence and decisions survive reload with stable
identity, source linkage, inherited scope, outcome, supersession, and
current-effect semantics (P1, P5, P8). No automatic migration, repair,
merge, regeneration, or dataset rewriting occurs beyond the accepted
non-semantic witness-marker migration (T2.7); loads never rewrite the
snapshot (T2.11). Dataset-format migration and a missing-data
recovery operation remain deferred and are neither implemented nor
relied upon: an unsupported version is rejected (T2.11), and
`previously-acknowledged-but-missing` has no recreate or repair path in
any unit (P2).

## 7. Complete contract traceability matrix

Legend. Surfaces: CORE `src/core/evidence/evidenceValidation.ts` (+
`EvidenceTypes.ts`); PORT `application/evidence/evidencePersistence.ts`;
ADPT `platform/browser/IndexedDbEvidencePersistence.ts`; SUC
`EvidenceStartupCoordinator.ts`; ADM `EvidenceAdmissionCoordinator.ts`;
SVC `EvidenceWorkbenchService.ts`; UI `components/EvidenceWorkbench.tsx`;
COMP `main.tsx`/`App.tsx`; ARCH architecture tests. Units/checkpoints:
U1 `2328ec1c` (accepted `5c8f582`); U2 `9f40ccf6` (accepted `176763e`);
U3 `7c10d506` (accepted `ec135675`); U4 `71dd1cd1` (accepted
`b1be6b39`); U5 `09bf6355` (accepted `157556c1`). Committed evidence
codes are defined in Appendix A; `T1.each` denotes the parameterized
"rejects a malformed %s chain" case and `T4.each` the parameterized
"blocks mutation unless Unit #3 is READY" case; Pn = fresh probe
(Section 5). "Inspection" denotes direct reading of the complete
implementation surface, used only for absence requirements (what must
not exist) where no runtime behavior can exist to test. Verdicts:
VERIFIED / EVIDENCE-GAP / VIOLATED / DEFERRED-BY-FROZEN-AUTHORITY /
OUT-OF-SCOPE.

### 7.1 Invariants (22)

| ID | Surface | Unit | Committed evidence | Independent evidence | Verdict |
|---|---|---|---|---|---|
| INV-01 | CORE | U1 | T1.2, T1.21 | P1 (ids stable across restart), P4 (Evidence id reuse across sources rejected) | VERIFIED |
| INV-02 | CORE, SUC | U1, U3 | T1.3, T3.6 | P4, P9, P10 | VERIFIED |
| INV-03 | CORE | U1 | T1.3, T1.4 | P9 (unknown Observation rejected, 0 saves) | VERIFIED |
| INV-04 | CORE, SUC | U1, U3 | T1.9, T3.6 | P1 | VERIFIED |
| INV-05 | CORE | U1 | T1.9 | P1 (E1 → D1 after restart) | VERIFIED |
| INV-06 | CORE | U1 | T1.9, T1.10 | P1 | VERIFIED |
| INV-07 | CORE | U1 | T1.8 | P1 (new Evidence id on reacceptance rejected), P4 | VERIFIED |
| INV-08 | CORE, SUC | U1, U3 | T1.3, T3.3 | Inspection: no scope field on Decision/Evidence; scope resolved only via source Observation; P4 | VERIFIED |
| INV-09 | CORE, ADPT | U1, U2 | T1.20, T2.15 | P1 (duplicate/changed Decision rejected post-restart, store unchanged), P3 | VERIFIED |
| INV-10 | CORE | U1 | T1.7, T1.each | P4 (self-link, cycle rejected) | VERIFIED |
| INV-11 | CORE | U1 | T1.18 | P1 (effective = D3), P4 (none for obs-2) | VERIFIED |
| INV-12 | CORE | U1 | T1.14 | P1 | VERIFIED |
| INV-13 | CORE | U1 | T1.10 | P1 (establishing D1 while effective D3) | VERIFIED |
| INV-14 | CORE, ADPT | U1, U2 | T1.20, T2.16 | P1 (full chain and Evidence survive restart) | VERIFIED |
| INV-15 | CORE, ADM, ADPT | U1, U2, U4 | T4.10, T2.8, T2.9 | P7 (complete S1 persisted verbatim) | VERIFIED |
| INV-16 | SUC | U3 | T3.1, T3.5, T3.13 | P2, P10 | VERIFIED |
| INV-17 | ADPT, SUC, ADM, SVC, UI | U2–U5 | T2.2, T2.3, T2.5, T3.8, T4.each, T4.18, T5.5, T5.14, TC.2 | P2, P9. REAUD2-001 attached (MINOR, non-blocking; Section 8) | VERIFIED |
| INV-18 | CORE, ARCH | U1, U3, U5 | TA.2, TA.3, TA.9, T1.4 | Static search: no History token in Evidence modules | VERIFIED |
| INV-19 | ADM, SVC, UI | U4, U5 | T5.2, TC.1 | P9 (0 saves across passive paths); `admit(judgment)` sole entry | VERIFIED |
| INV-20 | CORE, ARCH | U1, U5 | TA.2 | Inspection of complete type surface: three fields per record; no claim/provenance/lineage/compiler token | VERIFIED |
| INV-21 | ADM, ADPT | U2, U4 | T4.10, T4.7, T2.19, T2.20 | P7 (nothing durable until acknowledgment), P6b | VERIFIED |
| INV-22 | ADM, SVC, UI | U4, U5 | T4.11, T4.12, T4.13, T4.15, T5.3, T5.11, TC.3 | P7, P3 | VERIFIED |

### 7.2 Acceptance criteria (38)

| ID | Surface | Unit | Committed evidence | Independent evidence | Verdict |
|---|---|---|---|---|---|
| AC-01 | CORE | U1 | T1.2 | P1 | VERIFIED |
| AC-02 | CORE, SUC | U1, U3 | T1.3, T3.6 | P9, P10 | VERIFIED |
| AC-03 | SVC, UI | U5 | T5.2, TC.1 | P9, P10 | VERIFIED |
| AC-04 | CORE | U1 | T1.17 | Inspection: `actorAttribution` is an opaque non-whitespace string; no actor type, enum, or authorization selected | VERIFIED |
| AC-05 | CORE, ADPT | U1, U2 | T1.6, T1.20, T2.15 | P1 | VERIFIED |
| AC-06 | CORE | U1 | T1.12 | P4 (`getEffectiveEvidenceAdmissionDecision` → `undefined` for undecided source) | VERIFIED |
| AC-07 | CORE | U1 | T1.8 | P1, P4 | VERIFIED |
| AC-08 | CORE | U1 | T1.4 | Inspection: single `observationId` field | VERIFIED |
| AC-09 | CORE | U1 | T1.9, T1.10, T1.20 | P1 | VERIFIED |
| AC-10 | CORE | U1 | T1.9 (Evidence for `observation-2` establishing an `observation-1` Decision rejected) | P1 | VERIFIED |
| AC-11 | CORE | U1 | T1.2 | P4 (identical content/anchors remain distinct sources) | VERIFIED |
| AC-12 | CORE | U1 | T1.3 | Inspection: scope inherited; P4 | VERIFIED |
| AC-13 | CORE | U1 | T1.7, T1.each, T1.18 | P1, P4 | VERIFIED |
| AC-14 | CORE | U1 | T1.18 | P1 | VERIFIED |
| AC-15 | CORE | U1 | T1.7, T1.18 | Inspection: no timestamp field exists | VERIFIED |
| AC-16 | CORE | U1 | T1.14 | P1 | VERIFIED |
| AC-17 | CORE, ADPT | U1, U2 | T1.20, T2.16 | P1 | VERIFIED |
| AC-18 | CORE, ADPT | U1, U2 | T1.14, T2.15 | P1 | VERIFIED |
| AC-19 | ADM, ADPT | U2, U4 | T4.10, T2.8 | P7; ADPT writes one versioned envelope | VERIFIED |
| AC-20 | CORE, SUC | U1, U3 | T1.4, T1.6, T3.6, T3.7 | P4 | VERIFIED |
| AC-21 | ADPT, SUC | U2, U3 | T2.2, T3.8 | P2 (fresh factory), P9 | VERIFIED |
| AC-22 | ADPT, SUC | U2, U3 | T2.2, T2.3, T2.11, T2.24–T2.26, T3.5–T3.8, T3.11 | P2 | VERIFIED |
| AC-23 | SUC, SVC | U3, U5 | T3.2, T3.6, T3.7, T3.11, T5.13 | P2, P6a/b | VERIFIED |
| AC-24 | ADM, SVC, UI | U4, U5 | T4.each, T5.2, TC.1 | P2 | VERIFIED |
| AC-25 | SUC | U3 | T3.1, T3.5, T3.13 | P10 | VERIFIED |
| AC-26 | CORE, ADPT | U1, U2 | T1.11, T2.9 | P7 | VERIFIED |
| AC-27 | CORE, ADPT, ADM | U1, U2, U4 | T1.12, T2.10, T4.28 | P1 | VERIFIED |
| AC-28 | CORE, ADPT, ADM | U1, U2, U4 | T1.14, T2.16, T4.26 | P1, P8 | VERIFIED |
| AC-29 | ADM, ADPT | U2, U4 | T4.11, T2.17 | P7 | VERIFIED |
| AC-30 | ADM | U4 | T4.11, T4.12 | P7 (`toBe` same S1 object; persisted dataset equals it) | VERIFIED |
| AC-31 | ADM, SVC, UI | U4, U5 | T4.15, T5.11, TC.3 | P7, P3 | VERIFIED |
| AC-32 | ADM, SVC | U4, U5 | T4.17, T5.4, T5.12 | P6a, P6b | VERIFIED |
| AC-33 | SVC | U5 | T5.12 | P6b | VERIFIED |
| AC-34 | ADM, SVC | U4, U5 | T4.17, T5.12 | P6a (recovered identities equal originals) | VERIFIED |
| AC-35 | ARCH | U1, U3, U5 | TA.1–TA.3, TA.9 | Static search | VERIFIED |
| AC-36 | SVC, UI | U5 | T5.2, TC.1 | P9 | VERIFIED |
| AC-37 | CORE, ARCH | U1, U5 | TA.2 | Inspection: no claim/compiler/provenance/lineage concept | VERIFIED |
| AC-38 | ADPT, SUC, ADM, SVC, UI | U2–U5 | T2.2, T2.3, T4.each, T4.18, T5.5, T5.14, TC.2 | P2 | VERIFIED |

### 7.3 Negative acceptance requirements (52)

| ID | Surface | Unit | Committed evidence | Independent evidence | Verdict |
|---|---|---|---|---|---|
| Negative-01 | ADPT, SUC | U2, U3 | T2.24, T2.25, T3.11 | P2 | VERIFIED |
| Negative-02 | ADPT, SUC | U2, U3 | T2.11, T3.7 | — | VERIFIED |
| Negative-03 | ADPT | U2 | T2.11 (`unsupported` cases: rejected, not rewritten, no witness) | Inspection: no version coercion path | VERIFIED |
| Negative-04 | ADPT, SUC | U2, U3 | T2.25, T2.26, T3.11 | — | VERIFIED |
| Negative-05 | SUC | U3 | T3.7 | — | VERIFIED |
| Negative-06 | SUC | U3 | T3.6 | P10 | VERIFIED |
| Negative-07 | ADM | U4 | T4.each (`not-started`) | — | VERIFIED |
| Negative-08 | ADM | U4 | T4.each (`loading`), T4.3, T4.4 | P5 | VERIFIED |
| Negative-09 | ADM | U4 | T4.each (`failed`) | P2 | VERIFIED |
| Negative-10 | ADM, SVC | U4, U5 | T4.17, T5.4, T5.12 | P6a | VERIFIED |
| Negative-11 | CORE, ADPT | U1, U2 | T1.9, T1.11, T2.9 | P7 | VERIFIED |
| Negative-12 | CORE | U1 | T1.9 | — | VERIFIED |
| Negative-13 | CORE | U1 | T1.9 (Evidence over REJECTED-only history rejected) | — | VERIFIED |
| Negative-14 | CORE | U1 | T1.9 (Evidence `observationId: "observation-2"` with `establishingDecisionId: "decision-1"` of `observation-1` rejected), T1.20 (Evidence source rewrite rejected) | P4 | VERIFIED |
| Negative-15 | CORE | U1 | T1.3 | — | VERIFIED |
| Negative-16 | CORE, SUC | U1, U3 | T1.9, T3.6 | — | VERIFIED |
| Negative-17 | CORE | U1 | T1.3, T1.4 | Inspection: eligibility is membership of the validated Research Observation set only; P9 | VERIFIED |
| Negative-18 | CORE | U1 | T1.8 | P1 | VERIFIED |
| Negative-19 | CORE | U1 | T1.4 | Inspection: single source field | VERIFIED |
| Negative-20 | CORE | U1 | T1.6, T1.21 | P1 | VERIFIED |
| Negative-21 | CORE | U1 | T1.8 | P4 | VERIFIED |
| Negative-22 | CORE | U1 | T1.each (`branch`), T1.7 | — | VERIFIED |
| Negative-23 | CORE | U1 | T1.each (`cycle`), T1.7 | P4 | VERIFIED |
| Negative-24 | CORE | U1 | T1.each (`disconnected roots`), T1.7 | — | VERIFIED |
| Negative-25 | CORE, ADPT | U1, U2 | T1.20, T2.15 | — | VERIFIED |
| Negative-26 | CORE | U1 | T1.20 (`sameDecision` compares source and attribution) | — | VERIFIED |
| Negative-27 | CORE | U1 | T1.20, T1.10 | P1 | VERIFIED |
| Negative-28 | CORE | U1 | T1.14 | P1 | VERIFIED |
| Negative-29 | CORE, ADPT | U1, U2 | T1.20, T2.15, T2.16 | P1 | VERIFIED |
| Negative-30 | CORE, ADPT | U1, U2 | T1.14, T1.20, T2.15 | P1 | VERIFIED |
| Negative-31 | ADPT | U2 | T2.16 | Inspection: no eviction, compaction, pruning, or quota handling code | VERIFIED |
| Negative-32 | CORE, ARCH | U1, U5 | T1.4 (`history` key rejected), TA.2, TA.9 | Static search | VERIFIED |
| Negative-33 | ARCH | U5 | TA.2, TA.3, TA.9 | Static search | VERIFIED |
| Negative-34 | SVC, UI | U5 | T5.2, TC.1 | P9 | VERIFIED |
| Negative-35 | SVC, UI | U5 | T5.2, TC.1 | P9 | VERIFIED |
| Negative-36 | SVC, UI | U5 | T5.2, TC.1 | P9 | VERIFIED |
| Negative-37 | SVC, UI | U5 | T5.2, TC.1 | P9 | VERIFIED |
| Negative-38 | ADM, SVC | U4, U5 | T4.15, T5.11 | P7, P3 | VERIFIED |
| Negative-39 | ADM | U4 | T4.11, T4.12 | P7 | VERIFIED |
| Negative-40 | SVC | U5 | T5.12 | P6b | VERIFIED |
| Negative-41 | ADM, SVC | U4, U5 | T4.17, T5.4 | P6b | VERIFIED |
| Negative-42 | ADM, SVC | U4, U5 | T4.17, T5.4 | P6a | VERIFIED |
| Negative-43 | SVC | U5 | T5.13 | — | VERIFIED |
| Negative-44 | CORE | U1 | T1.3 | Inspection: no scope field to reassign | VERIFIED |
| Negative-45 | CORE, UI | U1, U5 | T1.17 | Inspection: attribution is an editable opaque string; no actor type | VERIFIED |
| Negative-46 | SVC, UI, COMP | U5 | — | Inspection: no authorization, permission, approval, queue, or multi-user code anywhere in `src/` | VERIFIED |
| Negative-47 | CORE, ARCH | U1, U5 | TA.2 | Inspection / static search | VERIFIED |
| Negative-48 | CORE, ADPT | U1, U2 | T1.20, T2.15 | P3 (S2 omitting acknowledged S1 refused at persistence) | VERIFIED |
| Negative-49 | CORE | U1 | T1.7, T1.18 | Inspection: no timestamp | VERIFIED |
| Negative-50 | CORE | U1 | T1.each (`missing predecessor`, `cross-source predecessor`), T1.20 | — | VERIFIED |
| Negative-51 | ADM, SVC, UI | U4, U5 | T4.11, T4.13, T5.3, TC.3 | P7, P3 | VERIFIED |
| Negative-52 | ADPT, SUC, ADM, SVC, UI | U2–U5 | T2.2, T2.3, T4.each, T4.18, T5.5, TC.2 | P2 | VERIFIED |

### 7.4 Adversarial audit targets (21)

| ID | Surface | Unit | Committed evidence | Independent evidence | Verdict |
|---|---|---|---|---|---|
| AuditTarget-01 | ADPT, SUC | U2, U3 | T2.2, T2.24–T2.26, T3.6, T3.7, T3.11 | P2 | VERIFIED |
| AuditTarget-02 | CORE | U1 | T1.10, T1.18 | P1 | VERIFIED |
| AuditTarget-03 | CORE | U1 | T1.14 | P1 | VERIFIED |
| AuditTarget-04 | CORE, ADPT | U1, U2 | T1.20, T2.15 | P1 | VERIFIED |
| AuditTarget-05 | CORE | U1 | T1.17 | Inspection: attribution used only for storage and immutability comparison | VERIFIED |
| AuditTarget-06 | CORE | U1 | T1.2 | P4 | VERIFIED |
| AuditTarget-07 | CORE | U1 | T1.8, T1.15 | P1 (reacceptance), P4 | VERIFIED |
| AuditTarget-08 | CORE, ADPT | U1, U2 | T1.20, T2.16 | P1; Inspection (Negative-31) | VERIFIED |
| AuditTarget-09 | CORE, ARCH | U1, U5 | T1.7, TA.2, TA.9 | Static search | VERIFIED |
| AuditTarget-10 | ADPT, ADM | U2, U4 | T2.9, T4.10 | P7 | VERIFIED |
| AuditTarget-11 | ADM, SVC, UI | U4, U5 | T4.11–T4.13, T4.15, T5.3, T5.11, TC.3 | P7 (full sequence incl. read-only hydration and exact retry), P3 | VERIFIED |
| AuditTarget-12 | SUC, ADM | U3, U4 | T3.1, T3.5, T4.each | P10 | VERIFIED |
| AuditTarget-13 | CORE, ARCH | U1, U5 | TA.2 | Inspection | VERIFIED |
| AuditTarget-14 | CORE | U1 | T1.7, T1.each, T1.18 | P1 | VERIFIED |
| AuditTarget-15 | PORT, CORE | U1, U2 | TA.6, TA.2 | Inspection: Core and port are technology-neutral; IndexedDB confined to Platform | VERIFIED |
| AuditTarget-16 | CORE | U1 | T1.6 | Inspection: `isOutcome` admits exactly two values; diagnostics are separate result kinds | VERIFIED |
| AuditTarget-17 | CORE | U1 | T1.3, T1.4 | P9 | VERIFIED |
| AuditTarget-18 | CORE | U1 | T1.3 | Inspection (Negative-44) | VERIFIED |
| AuditTarget-19 | CORE, UI | U1, U5 | T1.17 | Inspection (Negative-45/46) | VERIFIED |
| AuditTarget-20 | CORE, ADPT | U1, U2 | T1.14, T2.15 | P1 | VERIFIED |
| AuditTarget-21 | ADPT, SUC, ADM, SVC, UI | U2–U5 | T2.2, T2.3, T2.5, T4.each, T4.18, T5.5, T5.14, TC.2 | P2 | VERIFIED |

### 7.5 Mechanical count and reconciliation

| Catalog | Spec IDs | Matrix rows | VERIFIED | EVIDENCE-GAP | VIOLATED | DEFERRED | OUT-OF-SCOPE |
|---|---:|---:|---:|---:|---:|---:|---:|
| INV | 22 | 22 | 22 | 0 | 0 | 0 | 0 |
| AC | 38 | 38 | 38 | 0 | 0 | 0 | 0 |
| Negative | 52 | 52 | 52 | 0 | 0 | 0 | 0 |
| AuditTarget | 21 | 21 | 21 | 0 | 0 | 0 | 0 |
| **Total** | **133** | **133** | **133** | **0** | **0** | **0** | **0** |

Reconciliation against the predecessor roadmap: 133 rows there, 133
rows here, identical ID sets; the roadmap's `SATISFIED` is confirmed as
`VERIFIED` for every row. No in-scope item was classified DEFERRED.
Items whose only possible evidence is absence (INV-20, AC-04, AC-08,
AC-15, AC-37, Negative-19, Negative-31, Negative-44–Negative-47,
Negative-49, AuditTarget-05, -13, -15, -16, -18, -19) are supported by
direct inspection of the complete, small implementation surface plus
the architecture suite and committed shape tests; this is direct, not
inferential, evidence for the non-existence of a construct.

## 8. Non-blocking finding review

### V05E-UNIT5-REAUD2-001 — remains MINOR / NON-ACCEPTANCE-BLOCKING / OPEN

Re-derived from source: `hydrate()` replaces the admission coordinator
only when startup is READY and the coordinator is `not-ready` or
`previously-acknowledged-but-missing`. The reproducer requires a
persistence that reports `previously-acknowledged-but-missing` on
`save()` within the same microtask window as the hydration READY
publication, after reporting the snapshot present on the load of that
same hydration. With the accepted adapter the save result is delivered
after multiple IndexedDB event turns; the hydration continuation
observes `saving` and does not replace (P5 pattern); and a genuine
missing condition is reported by the next load as
`previously-acknowledged-but-missing`, which keeps startup non-ready
(P2). No acknowledged data is lost, no false acknowledgment occurs, no
wedge arises. Phase-level verdict: non-blocking backlog; the
permitted-not-required `hydrate()` hardening (R-D decision 4.6) remains
available to a later gate. Not closed, implemented, or escalated here.

### V05E-UNIT5-AUD-004 — remains OBSERVATION

Confirmed in P5: after `acknowledged-needs-startup-refresh`, a plain
`hydrate()` does not replace the coordinator; `recover()` (strictly
later attempt) returns READY on acknowledged S1, and `admit()` would
re-synchronize on a strictly later READY. Usability only; no frozen
requirement is violated, and the behavior is fail-closed.

### V05E-IMPL1-AUD-001 — remains TEST-GAP, non-blocking

The explicit self-predecessor guard in `validateDecisionChains`
(`predecessor.id === decision.id`) was exercised directly by P4 and
rejected a self-superseding Decision; a two-node cycle was also
rejected by the cycle check. No phase-level impact; committed coverage
of the self-link case specifically remains a backlog test gap.

None of the three findings blocks phase acceptance or requires
pre-freeze hardening under frozen authority.

## 9. Test adequacy

The committed corpus would fail for each listed defect class:
automatic admission (T5.2, TC.1); duplicate Evidence identity (T1.8);
cross-ResearchRun ownership transfer (structurally impossible — no scope
field; T1.3 fails on ownership-invalid Research); rewritten decisions
(T1.20, T2.15); broken supersession (T1.7, T1.each, T1.18, T1.10); stale startup
bypass (T4.22, T4.23, T5.6, T5.9, T5.15–T5.19, T5i.1–T5i.2); regenerated
retry (T4.11 `toBe`, T4.12); uncertainty fail-open (T4.17, T4.20, T4.21,
T5.4, T5.12); stale recovery replacement (T5.7–T5.9, T5.15–T5.18,
T5i.2); missing-data collapse (T2.2–T2.6, T4.each, T4.18, T4.19, T5.5,
T5.14, TC.2); UI authority leakage (TA.9, TA.15, T5.1). Requirements
supported only by inspection are the absence requirements enumerated in
Section 7.5; no acceptance-critical behavioral requirement rests on
inferential evidence.

## 10. Validation

All at HEAD `9cb1904a`, no probe present, no heap/worker/timeout/runner/
test/script/production change.

| Command | Result |
|---|---|
| `npm test` (repository default, run first, before any probe existed) | **PASS — 34 files, 565 tests, 18.97 s; no resource failure; frozen partition policy not required** |
| `npx vitest list --filesOnly` | 34 test files; identical set to the 34 executed (reconciled: 34 assigned / 0 missing / 0 extraneous) |
| Fresh probes (one temporary file; deleted) | 10/10, then 11/11 after adding P10 |
| Architecture: `tests/architecture/researchDependencyDirection.test.ts` + `tests/platform/aloudbibles/dependencyDirection.test.ts` | PASS — 2 files, 20 tests (15 + 5) |
| Focused A: Evidence Core, Evidence persistence, startup, admission, EvidenceWorkbenchService, real-IndexedDB service integration, ResearchService | PASS — 7 files, 180 tests |
| Focused B: EvidenceWorkbench component, App, ResearchWorkbench, History Core, History persistence, Research persistence, Research Core validation, History replay | PASS — 8 files, 155 tests |
| `npx tsc -p tsconfig.json --noEmit` | PASS |
| `npx tsc --ignoreConfig --noEmit --strict --target ES2022 --moduleResolution Bundler --module ESNext --skipLibCheck --jsx react-jsx` on the five Unit #3/#4/#5 test files | PASS |
| `npm run build` | PASS (built in 772 ms) |
| `git diff --check` | PASS |
| Browser Platform Node-import check (`src/platform/browser/*.ts`) | PASS (none) |
| Worktree after probe removal and before documentation | clean; `git worktree list` single entry |

## 11. Protected scope

| Scope | Check | Result |
|---|---|---|
| Frozen V0.5-E / V0.5-D / V0.5-C / isolation / Compiler documents | `git diff --stat acf48cb HEAD` over the six frozen documents | empty |
| Accepted Unit #1–#4 implementation and tests | `git diff --stat b1be6b3 HEAD` over `src/core/evidence`, the three Unit #2–#4 application files, the adapter, and their four test files | empty |
| Package / lockfile / tsconfig / vite / index.html / schema.sql | `git diff --stat b1be6b3 HEAD` | empty |
| Policy, blocker, ALTVAL, revalidation, decision, remediation, audit records | `git diff --stat 157556c HEAD` over the twelve records | empty |
| Unit #5 files since `8029b4e` | only R-C/R-D changes to `EvidenceWorkbenchService.ts`, `EvidenceWorkbench.tsx`, and their tests (5 files), as recorded by the accepted gates | confirmed |
| Unauthorized scope | no V0.5-F/V0.6, Claim/Compiler, cancellation/abandonment, automatic admission, schema redesign, or unrelated UI work found in Evidence modules or composition | confirmed |

## 12. Findings

No new acceptance-blocking finding. No VIOLATED or EVIDENCE-GAP item.

Observations (non-findings; no frozen requirement violated; recorded
for the freeze reconciliation and future planning):

- **V05E-PHASE-AUD-OBS-001** — Multi-instance stale-S0 liveness.
  Governing text: Section 21 / INV-22 ("This specification does not
  define proposal cancellation, abandonment, replacement…"). P3: a
  second service instance over the same storage that proposes from a
  stale S0 after another instance acknowledged S1 receives
  `known-non-commit` from the adapter's stored-state evolution check,
  enters `pending-known-noncommit`, and for the remainder of that
  session has exact retry blocked (`authoritative-state-changed`) and
  recovery blocked. Durable data is correct and intact; the behavior is
  the fail-closed consequence of the frozen no-abandonment rule. The
  specification models a single authoritative instance; concurrent
  instances are outside its scope. Disposition: OBSERVATION;
  DEFERRED-BY-FROZEN-AUTHORITY as a future design question, not an
  implementation defect.
- **V05E-PHASE-AUD-OBS-002** — External destruction of both the
  snapshot and witness databases is indistinguishable from
  never-created by the accepted Unit #2 mechanism. The adapter then
  positively reports absence of any acknowledgment evidence; the
  specification permits loaded-empty when "the persistence contract
  establishes that no … dataset has previously been durably
  acknowledged" and prescribes no mechanism. This limit is inherent to
  any in-browser witness and was accepted at Unit #2; no new evidence
  reopens it. Disposition: OBSERVATION.
- **V05E-PHASE-AUD-OBS-003** — Research additions after composite READY
  are not eligible sources until an explicit Evidence startup reload
  (P10: fail-closed `proposal-invalid`, 0 saves; eligible after
  `hydrate()`). Consistent with Section 17/19 (READY is published for a
  validated pair). Usability only. Disposition: OBSERVATION.

## 13. Phase-exit assessment

- All 133 frozen requirement items VERIFIED; none EVIDENCE-GAP, VIOLATED,
  DEFERRED, or OUT-OF-SCOPE.
- Integrated Units #1–#5 behavior verified by hand trace, committed
  tests, and 11 fresh probes including the real adapter.
- Architecture, persistence/restart, and authority boundaries hold;
  R-A and R-B remain intact.
- Complete validation passes, including repository-default `npm test`
  on the complete 34-file corpus without resource failure.
- Non-blocking findings REAUD2-001, AUD-004, IMPL1-AUD-001 remain
  correctly classified and non-blocking.
- Protected scope intact; worktree clean after probe removal.

```text
V0.5-E IMPLEMENTATION: INDEPENDENTLY ACCEPTED / PENDING FINAL FREEZE
AND STATUS RECONCILIATION
```

V0.5-E is not FROZEN or COMPLETE by this gate. Units #1–#5 remain
INDEPENDENTLY ACCEPTED and unchanged. V0.6-A, ResearchClaim, Scripture
Evidence Compiler, interpretation, and Blind Run Isolation remain NOT
AUTHORIZED.

Next gate (exact): **V0.5-E FINAL FREEZE AND STATUS RECONCILIATION.**
Not executed in this gate.

## 14. Mutation scope and checkpoint

Documentation only: this record and a minimal `AGENTS.md` status
reconciliation (verdict, artifact path, totals, dispositions,
acceptance status, next gate). No source, test, package/lockfile,
runner configuration, schema, frozen specification, policy, blocker,
decision, audit, or roadmap record was modified. The implementation
tree (`src`, `tests`, config) at the checkpoint is identical to
predecessor `9cb1904a` and to `157556c1` (`src` `80e3f62d…`, `tests`
`c4f6714d…`). Checkpoint SHA, parent, and path verification are
recorded in the final report of the gate.

## Appendix A — Committed evidence codes

Codes index the committed test titles at HEAD (file order). Parameterized
`it.each` cases are referenced by their template title.

T1 `tests/core/evidence/evidenceValidation.test.ts`: 1 accepts a genuinely
empty semantic dataset; 2 keeps decision and Evidence identities distinct
from source identities; 3 requires a durable eligible Observation identity
and its inherited ResearchRun scope; 4 rejects malformed, extra, missing,
and unsupported semantic fields; 5 ignores inherited optional fields rather
than treating them as semantic records; 6 rejects duplicate decision
identities and invalid outcomes; 7 validates an explicit connected linear
chain independent of array ordering; 8 rejects duplicate Evidence identity
and multiple Evidence for one Observation; 9 requires one accepted
establishing decision for each Evidence and none for rejection-only
history; 10 rejects Evidence established by a later acceptance instead of
the first accepted decision; 11 proposes the first ACCEPTED decision and
Evidence together without mutating inputs; 12 proposes a first REJECTED
decision without Evidence and does not infer a rejection from absence;
13 establishes Evidence only when a rejected-only history is later
accepted; 14 retains Evidence through rejection and restores the same
identity on reacceptance; 15 reuses established Evidence on a later
ACCEPTED judgment without rejection; 16 does not mutate non-empty
acknowledged input while proposing a decision; 17 requires exact
identities and actor attribution for each explicit proposal; 18 derives
the predecessor from the terminal decision, not array order; 19 rejects
invalid complete proposals without changing acknowledged inputs;
20 enforces append-only preservation of decisions and established
Evidence; 21 rejects a new proposal that reuses a semantic identity;
each = rejects a malformed %s chain (`cross-source predecessor`,
`missing predecessor`, `branch`, `cycle`, `disconnected roots`).

T2 `tests/platform/browser/IndexedDbEvidencePersistence.test.ts`: 1 does
not expose a public transaction-outcome injection parameter;
2 distinguishes never-created storage from previously acknowledged data
that is missing; 3 keeps the prior-acknowledgment distinction after
deleting the complete snapshot database; 4 does not establish an
acknowledgment witness by opening or creating storage; 5 does not classify
a witness-only store as empty or never-created; 6 rejects a malformed
witness instead of inferring never-created; 7 migrates a valid co-stored
acknowledgment into the durable external witness; 8 round-trips the
complete dataset without changing semantic identities or retained records;
9 persists a first ACCEPTED Decision and its Evidence in one acknowledged
envelope; 10 durably persists a REJECTED Decision without creating
Evidence; 11 rejects orphaned snapshots and malformed acknowledgment
metadata, and (`it.each`) rejects %s without rewriting it, returning an
empty dataset, or bootstrapping a witness (malformed and unsupported
cases); 12 does not bootstrap a witness when reading the snapshot fails;
13 does not claim witness establishment when its write fails after
decoding; 14 does not accept an invalid admission snapshot or write either
semantic record; 15 rejects removal of previously acknowledged Decisions
and Evidence; 16 retains a complete long Decision chain without pruning
records; 17 reports known non-commit on an aborted transaction and
preserves the prior complete snapshot; 18 does not establish the first
acknowledgment witness after a confirmed snapshot abort; 19 does not
acknowledge success until the real transaction complete event is observed;
20 does not acknowledge until the separate witness transaction completes;
21 returns an uncertain outcome when a real completion signal is not
observed; 22 does not acknowledge a transaction error and does not
establish a witness; 23 does not report success when the witness
transaction cannot be established; 24 does not classify a missing witness
as never-created when reading it fails; 25 does not classify unavailable
snapshot or witness storage as never-created; 26 distinguishes unavailable
storage from a failed read.

T3 `tests/application/evidence/EvidenceStartupCoordinator.test.ts`:
1 loads Evidence only after Research hydration reaches validated ready;
2 preserves Research failure and never loads Evidence; 3 rejects invalid
Research ownership before loading Evidence; 4 does not load Evidence when
Research hydration rejects; 5 publishes only a validated decoded Evidence
and Research pair; 6 rejects decoded Evidence with a missing source
without repairing it; 7 rejects malformed Evidence semantics through
Unit 1 validation; 8 accepts genuine first-run absence only after
validating an in-memory empty dataset; 9 accepts a load-only Evidence
persistence dependency; 10 projects writable persistence to a
receiver-safe load-only runtime capability; 11 converts an unexpected
persistence rejection into an explicit non-ready result; 12 does not
allow an older hydration invocation to overwrite a newer result; 13 does
not publish READY when Research changes while Evidence load is pending;
14 never invokes Evidence save or exposes mutation, retry, or recovery
operations; 15 publishes each startup snapshot to subscribers (plus
`it.each` persistence-failure cases including
`previously-acknowledged-but-missing`, `malformed`, `unsupported-format`,
`storage-unavailable`, `read-failure`).

T4 `tests/application/evidence/EvidenceAdmissionCoordinator.test.ts`:
each = blocks mutation unless Unit #3 is READY (`not-started`,
`loading`, `failed`, `previously-acknowledged-but-missing`); 1 uses only
minimal projected capabilities; 2 rejects an invalid Core proposal without
calling save; 3 does not use a cached READY snapshot after Unit #3 changes
state; 4 rechecks READY after publishing the in-flight state before
saving; 5 blocks reentrant admission during READY synchronization before
proposing or saving; 6 isolates READY synchronization listener failures
and continues later listeners; 7 isolates saving listener failures without
exposing unacknowledged S1; 8 allows a later admission after non-ready
publication listener failure; 9 does not retry when no known-noncommit
proposal exists; 10 publishes the complete S1 only after acknowledged
save; 11 retains S0 and exact S1 after known non-commit and retries that
S1; 12 preserves exact pending S1 through repeated known non-commit
retries; 13 blocks a competing admission while an exact pending retry is
in flight; 14 keeps pending S1 when Unit #3 is temporarily non-ready and
blocks retry; 15 preserves exact pending S1 through an actual Unit #3
read-only hydrate; 16 rejects retry if current READY S0 differs, without
discarding S1; 17 enters distinct recovery-required state for uncertain
initial writes; 18 does not recreate a previously acknowledged but missing
dataset; 19 blocks retry if a pending S1 encounters previously
acknowledged missing data; 20 treats a rejected save promise as uncertain
and blocks retry; 21 treats malformed persistence results as uncertain;
22 does not overwrite a newer startup state when save acknowledgment is
stale; 23 does not admit against a pre-acknowledgment hydration that
publishes stale READY late; 24 preserves the exact pending proposal when
a retry becomes known non-commit after startup changes; 25 keeps an
uncertain retry fail-closed when startup changes before completion;
26 preserves Core identity and supersession semantics across admissions;
27 does not overwrite existing Decisions or Evidence; 28 allows explicit
rejected judgments without creating Evidence; 29 does not expose startup
or persistence capabilities in runtime snapshots.

T5 `tests/application/evidence/EvidenceWorkbenchService.test.ts`:
1 satisfies the UI presentation capability contract without the UI
importing application/evidence; 2 does not perform automatic admission
during startup hydration; 3 keeps known non-commit pending proposal
retryable and blocks competing admissions; 4 remains fail-closed on
uncertain outcomes until explicit recovery reloads startup; 5 keeps
previously acknowledged missing distinct through startup path; 6 does not
bypass Unit #4 freshness gate when stale startup READY publishes after
acknowledgment; 7 fails closed on programmatic recover() while a save is
in flight and never publishes stale S0 after S1 acknowledgment; 8 does not
replace the coordinator when it becomes unsafe while recovery hydration is
in flight; 9 blocks recovery replacement from a hydration that is not
strictly later than the acknowledgment attempt, then recovers on a later
attempt; 10 allows recovery once the in-flight save settles as uncertain;
11 preserves the exact pending S1 across read-only hydrate(), blocks
recover(), then retries the identical proposal; 12 blocks exact retry
while recovery-required and recovers to the loaded dataset rather than
the uncertain proposal; 13 keeps the service non-ready without empty
substitution when the recovery load fails; 14 surfaces a save-path
previously-acknowledged-but-missing report as distinct and
mutation-blocked; 15 fails closed when S1 is acknowledged and returns to
READY during the recovery attempt, keeps S1 authoritative, and derives S2
from S1; 16 advances monotonically across acknowledgments and coordinator
replacement, invalidating every recovery that began before an
acknowledgment; 17 does not treat a fast known-non-commit as
acknowledgment: recovery is blocked by the pending-proposal rule and
exact retry remains first; 18 does not treat a fast uncertain outcome as
acknowledgment, yet refuses to prove the raced load fresh; a later
recovery succeeds; 19 does not advance the witness for rejected or
blocked mutation attempts during the recovery attempt; 20 AUD-002: R-C
post-hydration guard reaches an actually unsafe state when a slow save
begins during the recovery attempt; 21 AUD-002: R-C pre-hydration guard
rejects programmatic recover() during saving without any hydration.

T5i `tests/application/evidence/EvidenceWorkbenchServiceIndexedDb.test.ts`:
1 refuses recovery while a real save is in flight and continues from
durable S1 afterwards; 2 R-D: never establishes authoritative READY from
a recovery load that raced a real acknowledgment, and continues from
durable S1.

TC `tests/components/EvidenceWorkbench.test.tsx`: 1 admits Evidence only
through explicit user action; 2 keeps previously acknowledged missing
distinct and mutation-blocked; 3 requires retry of pending known
non-commit before competing admission; 4 reflects recovery
unavailability while a save is in flight and while a proposal is
pending, mirroring the service guard.

TA `tests/architecture/researchDependencyDirection.test.ts`: 1 keeps the
transitive TypeScript-import Research Core graph out of platform and
application layers; 2 keeps Evidence Core dependent only on Evidence,
Research, and Scripture Core; 3 keeps the transitive TypeScript-import
Research application graph independent of UI, platform, and History;
4 keeps the Research UI import graph away from persistence and platform
APIs; 5 resolves the browser adapter's relative graph to the Research port
and Core validator; 6 keeps the Evidence persistence port between
Application and Core; 7 keeps Evidence startup coordination in
Application above Core and persistence ports; 8 keeps the Evidence
browser adapter within its Application and Core dependencies; 9 keeps the
Evidence browser adapter out of the UI import graph; 10 keeps
application-level Research creation in the ResearchWorkbench; 11 does not
export unsupported Research lifecycle operations; 12 terminates and keeps
scanning across `#` followed by a non-identifier inside template text;
13 still detects prohibited API identifiers after template text
containing `#`; 14 raises an explicit diagnostic instead of stalling when
the scanner cannot advance; 15 still rejects a UI-layer dependency on
application/evidence and core/evidence.
