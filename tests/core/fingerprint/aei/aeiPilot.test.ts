import { beforeAll, describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import {
  buildAEIPilotReport,
  buildAEIPilotFixtureReport,
  calculateAEIPilotAcceptance,
  calculateAEIPerBundleAcceptanceEvidence,
  calculateAEIPilotFixtureAcceptance,
  calculateAEIPilotAggregateAcceptance,
  buildL3PackageBindingKey,
  calculatePilotStructureHash,
  projectAlignmentEvidenceUnits,
  projectApprovedChapterScopeToAlignmentAddress,
  projectAlignmentEvidenceInputForBinding,
  runAEIPilot,
  runL3AEIContractConsistencyChecks,
  validateAEIForbiddenOutputs,
  validateAlignmentPackageBinding,
  validateOriginalOrderSubsequence,
  validateTrajectoryTransitionReference,
  type AlignmentAddress,
  type AlignmentEvidenceBundle,
  type AlignmentEvidenceInput,
  type AlignmentQuestion,
  type AEIPilotFixtureKind,
  type AEIPilotFixtureReport,
  type ContinuityAssessment,
  type L3RelationalPackage,
} from "../../../../src/core/fingerprint/aei/index.js";
import { transformNormalizedFingerprintChapterToL2 } from "../../../../src/core/fingerprint/l2/l2ObservationTransformer.js";
import type { NormalizedFingerprintChapter } from "../../../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";
import { CANONICAL_BOOKS } from "../../../../src/core/scripture/standardBookStructure.js";

const SHA_A = "a".repeat(64);
const SHA_B = "b".repeat(64);

function address(): AlignmentAddress {
  return {
    alignment_address_id: "john-1:1-5",
    address_type: "PASSAGE",
    canonical_address: "John 1:1-5",
    source_rule_id: null,
    source_rule_version: null,
    fixed_before_evidence_scan: true,
    notes: [],
  };
}

function question(): AlignmentQuestion {
  return {
    question_id: "fixed-obedience-question",
    question_text: "Who decides how to act?",
    question_domain: "OBEDIENCE",
    question_scope: "John 1:1-5",
    fixed_before_evidence_scan: true,
    allowed_observation_dimensions: ["action", "target", "state", "relation"],
    prohibited_expansions: ["direction", "six-chain", "four-mirror", "story function", "chapter theme"],
    notes: [],
  };
}

async function buildL2(stepCount = 5, chapterNumber = 1) {
  const normalized: NormalizedFingerprintChapter = {
    workCode: "CUVS",
    projectId: "AEI-PILOT",
    bookCode: "John",
    chapter: chapterNumber,
    source: {
      sourceId: "john.txt",
      sha256: SHA_A,
      byteLength: 1000,
    },
    parserProfile: {
      family: "FP01_LEGACY",
      version: 1,
      ordinalMode: "CANONICAL",
      bookAliases: {},
    },
    inventorySelectedSpan: { lineStart: 1, lineEnd: 30 },
    parsedChapterSpan: { lineStart: 1, lineEnd: 30 },
    status: "COMPLETED",
    summary: "Fixed pilot chapter",
    steps: Array.from({ length: stepCount }, (_, index) => ({
      stepLabel: `S${String(index + 1).padStart(2, "0")}`,
      stepOrder: index + 1,
      sourceRange: `John ${chapterNumber}:${index + 1}`,
      sourceSummary: `Step ${index + 1} summary`,
      actorObservation: `Actor ${index + 1}`,
      actionObservation: `Action ${index + 1}`,
      targetObservation: `Target ${index + 1}`,
      resultingStateObservation: `State ${index + 1}`,
      relationOrderObservation: "START",
      generatorSelfCheck: "Exact test fixture",
      parsedStepSpan: { lineStart: 2 + index * 2, lineEnd: 3 + index * 2 },
      provenance: { unrecognizedFields: [] },
    })),
    pressureAssessment: {
      multiActionPressure: "NOT_ASSESSED",
      multiParticipantPressure: "NOT_ASSESSED",
      granularityPressure: "NOT_ASSESSED",
    },
    provenance: { unrecognizedFields: [] },
  };
  const chapter = await transformNormalizedFingerprintChapterToL2(normalized, {
    sha256: async (bytes) => createHash("sha256").update(bytes).digest("hex"),
  });
  return chapter;
}

function basePackage(
  referencedStepIds: readonly string[] = [],
  overrides: Partial<L3RelationalPackage> = {},
): L3RelationalPackage {
  return {
    schema_version: "brm.l3.relational.v0.6.2",
    input_l2_schema_version_actual: "brm.l2.observation.v0.2.1",
    input_l2_admission_status: "ADMITTED_EXACT",
    passage_address: {
      address_type: "PASSAGE",
      canonical_address: "John 1:1-5",
      work_code: "CUVS",
      source_identity_key: SHA_A,
    },
    actor_registry: [{
      actor_id: "actor-a",
      label: "Actor A",
      actor_type: "PERSON",
      identity_status: "DISTINCT",
      evidence_refs: [],
      notes: [],
    }],
    relational_traits: referencedStepIds.map((stepId, index) => ({
      trait_id: `trait-${index + 1}`,
      actor_id: "actor-a",
      dimension: "SELF_STANCE",
      value: "fixed",
      polarity: "CONTEXT_DEPENDENT",
      evidence_level: "E2_BEHAVIOR_SUPPORTED",
      confidence: "MEDIUM",
      assertion_basis: "L2_OBSERVATION",
      provenance_class: "DIRECT",
      decision_lane: "CLEAR",
      review: "NONE",
      l2_record_ids: [stepId],
      source_range: `John 1:${index + 1}`,
      evidence_refs: [stepId],
      source_evaluation_id: null,
      depends_on_reference_ids: [],
      depends_on_hotspot_ids: [],
      entrustment_anchor_id: null,
      update_operation: "ADD",
      temporal_scope: "CURRENT_STEP",
      reasoning_note: "Existing fixture L3 trait.",
    })),
    reference_resolutions: [],
    interpretive_hotspots: [],
    entrustment_anchors: [],
    actor_snapshots: [],
    actor_trajectories: [],
    source_evaluations: [],
    unknown_assessments: [],
    unresolved_candidates: [],
    contradiction_log: [],
    scripture_lookup_log: [],
    validation_log: [],
    protocol_issues: [],
    execution_summary: {},
    work_code: "CUVS",
    source_identity_key: SHA_A,
    ...overrides,
  };
}

function inputFor(
  l2: Awaited<ReturnType<typeof buildL2>>,
  l3Packages: readonly L3RelationalPackage[],
): AlignmentEvidenceInput {
  return {
    interface_version: "brm.alignment.evidence.v0.1",
    alignment_address: address(),
    fixed_question: question(),
    l2_packages: [l2],
    l3_packages: l3Packages,
    higher_layer_context: null,
  };
}

type PilotExecution = ReturnType<typeof executeTwice>;

function executeTwice(input: AlignmentEvidenceInput) {
  const binding = validateAlignmentPackageBinding(input);
  const bundle = runAEIPilot(input);
  return {
    input,
    binding,
    bundle,
    hashes: [
      calculatePilotStructureHash(binding, bundle),
      calculatePilotStructureHash(validateAlignmentPackageBinding(input), runAEIPilot(input)),
    ] as const,
  };
}

function fixtureReport(
  kind: AEIPilotFixtureKind,
  expectedStatus: AEIPilotFixtureReport["expected_status"],
  execution: PilotExecution,
  options?: Parameters<typeof calculateAEIPilotFixtureAcceptance>[8],
) {
  return buildAEIPilotFixtureReport(calculateAEIPilotFixtureAcceptance(
    `case-${kind}`, kind, expectedStatus, execution.input, execution.binding, execution.bundle,
    ...execution.hashes, options,
  ));
}

describe("BRM AEI v0.1 Pilot", () => {
  it("builds the deterministic L3 package binding key and deduplicates Chapter IDs", async () => {
    const l2 = await buildL2();
    const chapterId = l2.identity.chapter_record_id;
    const key = buildL3PackageBindingKey({
      l3_schema_version: "brm.l3.relational.v0.6.2",
      input_l2_schema_version_actual: "brm.l2.observation.v0.2.1",
      passage_address_key: "John 1:1-5",
      referenced_l2_chapter_record_ids: [chapterId, chapterId],
    });
    expect(key).toMatch(/^[0-9a-f]{64}$/u);
  });

  describe("AEI fixture acceptance and report", () => {
    const consistency = { required_checks: 14, passed_checks: 14, failed_checks: 0 };
    let happy: PilotExecution;
    let omission: PilotExecution;
    let counter: PilotExecution;
    let ambiguity: PilotExecution;
    let insufficient: PilotExecution;
    let multi: PilotExecution;
    let bindingCases: NonNullable<NonNullable<Parameters<typeof fixtureReport>[3]>["bindingCases"]>;
    let reports: readonly AEIPilotFixtureReport[];

    beforeAll(async () => {
      const one = await buildL2(1);
      const step = one.steps[0]!.identity.record_id;
      happy = executeTwice(inputFor(one, [basePackage([step])]));
      insufficient = executeTwice(inputFor(one, [basePackage()]));

      const five = await buildL2();
      const ids = five.steps.map((unit) => unit.identity.record_id);
      omission = executeTwice(inputFor(five, [basePackage([ids[0]!, ids[2]!, ids[4]!])]));

      const two = await buildL2(2);
      const [first, second] = two.steps.map((unit) => unit.identity.record_id);
      counter = executeTwice(inputFor(two, [basePackage([first!, second!], {
        contradiction_log: [{
          contradiction_id: "contradiction-first",
          actor_id: "actor-a",
          earlier_trait_ids: ["trait-1"],
          later_trait_ids: [],
          contradiction_type: "TEMPORAL_CHANGE",
          evidence_refs: [first!],
          interpretation: "Existing contradiction.",
          resolution: "NEEDS_REVIEW",
        }],
      })]));
      ambiguity = executeTwice(inputFor(two, [basePackage([second!], {
        reference_resolutions: [{
          reference_id: "unresolved-first",
          l2_record_id: first!,
          source_range: "John 1:1",
          expression: "ambiguous reference",
          resolution_status: "AMBIGUOUS_MATERIAL",
          selected_referent: null,
          semantic_impact: "MATERIAL",
          decision_lane: "UNCERTAIN",
          review: "REQUIRED",
          evidence_refs: [first!],
          reasoning_note: "Existing unresolved reference.",
        }],
      })]));

      const chapterTwo = await buildL2(1, 2);
      const secondChapterStep = chapterTwo.steps[0]!.identity.record_id;
      // Both packages bind to the fixed address, with assertions from different source chapters.
      const sharedAddress = {
        address_type: "CHAPTER_RANGE",
        canonical_address: "John 1–2",
        work_code: "CUVS",
        source_identity_key: SHA_A,
      } as const;
      const johnOne = basePackage([step, step], { passage_address: sharedAddress });
      const johnTwo = basePackage([secondChapterStep], { passage_address: sharedAddress });
      const multiInput: AlignmentEvidenceInput = {
        ...inputFor(one, [johnOne, {
          ...johnTwo,
          relational_traits: johnTwo.relational_traits.map((trait) => ({
            ...trait, trait_id: "john-two-trait", source_range: "John 2:1",
          })),
        }]),
        alignment_address: { ...address(), ...sharedAddress, alignment_address_id: "john-1-2" },
        fixed_question: { ...question(), question_scope: sharedAddress.canonical_address },
        l2_packages: [one, chapterTwo],
      };
      multi = executeTwice(multiInput);
      bindingCases = {
        duplicate: { ...multiInput, l3_packages: [...multiInput.l3_packages, johnOne] },
        work_code_mismatch: { ...multiInput, l3_packages: [{ ...johnOne, work_code: "JND" }, multiInput.l3_packages[1]!] },
        source_identity_mismatch: { ...multiInput, l3_packages: [{ ...johnOne, source_identity_key: SHA_B }, multiInput.l3_packages[1]!] },
      };
      reports = [
        fixtureReport("HAPPY_PATH", "READY_FOR_COMPARISON", happy),
        fixtureReport("SELECTION_OMISSION", "READY_FOR_COMPARISON", omission),
        fixtureReport("COUNTEREVIDENCE_BEFORE_PATTERN", "READY_WITH_REVIEW_ITEMS", counter),
        fixtureReport("AMBIGUITY_PROPAGATION", "READY_WITH_REVIEW_ITEMS", ambiguity),
        fixtureReport("INSUFFICIENT_EVIDENCE", "INSUFFICIENT_EVIDENCE", insufficient),
        fixtureReport("MULTI_PACKAGE_BINDING", "READY_FOR_COMPARISON", multi, { bindingCases }),
      ];
    });

    it("accepts six real fixtures, all 24 invariants and 12 aggregate gates", () => {
      expect(happy.bundle.evidence_coverage.coverage_status).toBe("SUFFICIENT_FOR_COMPARISON");
      expect(omission.bundle.excluded_evidence_units.map((unit) => unit.evidence_order)).toEqual([2, 4]);
      expect(omission.bundle.continuity_assessments).toHaveLength(2);
      expect(counter.bundle.counterevidence_records).toEqual([expect.objectContaining({
        candidate_pattern_id: null, comparison_impact: "REVIEW_REQUIRED",
      })]);
      expect(ambiguity.bundle.blocked_evidence_units).toHaveLength(1);
      expect(ambiguity.bundle.included_evidence_units).toHaveLength(1);
      expect(ambiguity.bundle.unresolved_dependencies).toEqual(["unresolved-first"]);
      expect(insufficient.bundle.excluded_evidence_units[0]?.state_relation_projection.projection_status)
        .toBe("UNAVAILABLE");
      expect(multi.binding.admission_status).toBe("AEI_ADMITTED");
      expect(multi.bundle.included_evidence_units[0]?.l3_trait_ids).toEqual(["trait-1", "trait-2"]);
      expect(multi.bundle.ordered_comparison_sequence).toHaveLength(2);
      expect(multi.bundle.ordered_comparison_sequence).toEqual(multi.bundle.included_evidence_units.map(
        (unit) => unit.source_l2_record_ids[0]));
      expect(validateAlignmentPackageBinding(bindingCases.duplicate).duplicate_l3_package_keys)
        .toEqual([buildL3PackageBindingKey({
          l3_schema_version: "brm.l3.relational.v0.6.2",
          input_l2_schema_version_actual: multi.input.l2_packages[0]!.schema_version,
          passage_address_key: multi.input.alignment_address.canonical_address,
          referenced_l2_chapter_record_ids: [multi.input.l2_packages[0]!.identity.chapter_record_id],
        })]);
      for (const [input, code] of [
        [bindingCases.work_code_mismatch, "WORK_CODE_MISMATCH"],
        [bindingCases.source_identity_mismatch, "SOURCE_IDENTITY_MISMATCH"],
      ] as const) {
        expect(validateAlignmentPackageBinding(input).cross_package_conflicts.map((fault) => fault.code))
          .toEqual([code]);
      }
      for (const input of Object.values(bindingCases)) {
        expect(runAEIPilot(input).execution_summary.final_status).toBe("FAIL");
      }
      for (const report of reports) {
        expect(report.failures).toEqual([]);
        expect(report.expected_status).toBe(report.actual_status);
        expect(report.deterministic).toBe(true);
        expect(report.invariant_results).toHaveLength(24);
        expect(report.invariant_results.filter((invariant) => !invariant.passed)).toEqual([]);
      }
      const checks = runL3AEIContractConsistencyChecks(
        [happy, omission, counter, ambiguity, insufficient, multi].flatMap(({ input }) => input.l3_packages),
      );
      expect(checks).toHaveLength(consistency.required_checks);
      expect(checks.filter((check) => !check.passed)).toEqual([]);
      const aggregate = calculateAEIPilotAggregateAcceptance(reports);
      expect(aggregate).toMatchObject({
        fixture_count: 6, failed_fixture_count: 0, failed_gate_ids: [],
        missing_fixture_kinds: [], duplicate_fixture_kinds: [], invalid_fixture_ids: [],
      });
      expect(Object.values(aggregate.gates)).toEqual(Array.from({ length: 12 }, () => "PASS"));
      const required_checks = checks.length;
      const passed_checks = checks.filter((check) => check.passed).length;
      const report = buildAEIPilotReport(reports, {
        required_checks, passed_checks, failed_checks: required_checks - passed_checks,
      });
      expect(report.pilot_acceptance).toEqual(aggregate.gates);
      expect(report.final_status).toBe("PASS_WITH_REVIEW_ITEMS");
      expect(buildAEIPilotReport(reports, { required_checks: 14, passed_checks: 13, failed_checks: 1 })
        .final_status).toBe("FAIL");
      expect(buildAEIPilotReport(reports, { required_checks: 13, passed_checks: 13, failed_checks: 0 })
        .final_status).toBe("FAIL");
    });

    it.each([
      ["COUNTEREVIDENCE_BEFORE_PATTERN", "counterevidence_preserved"],
      ["AMBIGUITY_PROPAGATION", "ambiguity_propagated"],
      ["INSUFFICIENT_EVIDENCE", "insufficient_evidence_terminates_normally"],
      ["SELECTION_OMISSION", "continuity_complete"],
      ["MULTI_PACKAGE_BINDING", "package_binding"],
    ] as const)("rejects a happy bundle supplied for %s", (kind, gate) => {
      const invalid = fixtureReport(kind, "READY_FOR_COMPARISON", happy);
      expect(invalid.failures.map((issue) => issue.code)).toContain("FIXTURE_KIND_EVIDENCE_MISMATCH");
      const fixtures = reports.map((report) => report.fixture_kind === kind ? invalid : report);
      expect(calculateAEIPilotAggregateAcceptance(fixtures)).toMatchObject({
        failed_fixture_count: 1, gates: { [gate]: "FAIL" },
      });
      expect(buildAEIPilotReport(fixtures, consistency).final_status).toBe("FAIL");
    });

    it("does not credit display text, missing kinds, duplicates, or unknown kinds", () => {
      const happyNamedCounter = {
        ...reports[0]!, fixture_id: "Counterevidence", description: "Counterevidence fixture",
      };
      const fixtures = reports.filter((report) => report.fixture_kind !== "COUNTEREVIDENCE_BEFORE_PATTERN");
      expect(calculateAEIPilotAggregateAcceptance([happyNamedCounter, ...fixtures.slice(1)])).toMatchObject({
        missing_fixture_kinds: ["COUNTEREVIDENCE_BEFORE_PATTERN"],
        gates: { counterevidence_preserved: "FAIL" },
      });
      expect(calculateAEIPilotAggregateAcceptance([...reports, happyNamedCounter])).toMatchObject({
        duplicate_fixture_kinds: ["HAPPY_PATH"], failed_fixture_count: 2,
      });
      // @ts-expect-error The runtime boundary must also reject unknown kinds from untyped callers.
      const unknown = fixtureReport("UNKNOWN", "READY_FOR_COMPARISON", happy);
      expect(unknown.failures.map((issue) => issue.code)).toContain("UNKNOWN_FIXTURE_KIND");
      expect(calculateAEIPilotAggregateAcceptance([...reports, unknown]).invalid_fixture_ids)
        .toEqual([unknown.fixture_id]);
    });

    it("fails a status mismatch and cannot override it with a manual PASS map", () => {
      const mismatch = fixtureReport("HAPPY_PATH", "INSUFFICIENT_EVIDENCE", happy);
      expect(mismatch.failures.map((issue) => issue.code)).toContain("FIXTURE_STATUS_MISMATCH");
      const fixtures = [mismatch, ...reports.slice(1)];
      const aggregate = calculateAEIPilotAggregateAcceptance(fixtures);
      expect(aggregate.failed_fixture_count).toBe(1);
      expect(buildAEIPilotReport(fixtures, consistency).final_status).toBe("FAIL");
      const manualPass = calculateAEIPilotAggregateAcceptance(reports).gates;
      // @ts-expect-error A caller-authored acceptance map is not a report argument.
      const ignored = buildAEIPilotReport(fixtures, manualPass);
      expect(ignored.pilot_acceptance).toEqual(aggregate.gates);
      expect(ignored.final_status).toBe("FAIL");
    });

    it("fails missing bundle or invariant evidence and invalid report replay", () => {
      const happyReport = reports[0]!;
      for (const invalid of [
        // @ts-expect-error Simulate a report arriving without the now-required bundle evidence.
        { ...happyReport, bundle_acceptance: undefined } satisfies AEIPilotFixtureReport,
        { ...happyReport, invariant_results: happyReport.invariant_results.slice(1) },
        { ...happyReport, structure_hash_run_1: "", structure_hash_run_2: "" },
        { ...happyReport, structure_hash_run_1: SHA_A, structure_hash_run_2: SHA_A },
        { ...happyReport, bundle_acceptance: reports[1]!.bundle_acceptance },
      ]) {
        // @ts-expect-error Exercise missing required evidence at runtime.
        const aggregate = calculateAEIPilotAggregateAcceptance([invalid, ...reports.slice(1)]);
        expect(aggregate.invalid_fixture_ids).toEqual([happyReport.fixture_id]);
      }
    });

    it("requires the actual binding fault cases even for the admitted multi-package bundle", () => {
      const missing = fixtureReport("MULTI_PACKAGE_BINDING", "READY_FOR_COMPARISON", multi);
      const wrongSource = fixtureReport("MULTI_PACKAGE_BINDING", "READY_FOR_COMPARISON", multi, {
        bindingCases: { ...bindingCases, source_identity_mismatch: bindingCases.work_code_mismatch },
      });
      for (const invalid of [missing, wrongSource]) {
        expect(invalid.failures.map((issue) => issue.code)).toContain("FIXTURE_KIND_EVIDENCE_MISMATCH");
      }
    });

    it("passes exact A–C [B] and C–E [D] continuity", () => {
      const { input, binding, bundle, hashes } = omission;
      const [a, b, c, d, e] = input.l2_packages[0]!.steps.map((step) => step.identity.record_id);
      expect(bundle.continuity_assessments.map((gap) => [
        gap.from_evidence_unit_id, gap.to_evidence_unit_id, gap.omitted_evidence_unit_ids,
      ])).toEqual([[a, c, [b]], [c, e, [d]]]);
      const evidence = calculateAEIPerBundleAcceptanceEvidence(input, binding, bundle, hashes);
      expect(evidence.bundle_id).toBe(bundle.bundle_id);
      expect(evidence.gates.continuity_complete).toBe("PASS");
    });

    it.each([
      ["merged across C", (ac, ce) => [{ ...ac, to_evidence_unit_id: ce.to_evidence_unit_id,
        omitted_evidence_unit_ids: [...ac.omitted_evidence_unit_ids, ...ce.omitted_evidence_unit_ids] }]],
      ["missing A–C", (_ac, ce) => [ce]],
      ["missing C–E", (ac) => [ac]],
      ["unknown from", (ac, ce) => [{ ...ac, from_evidence_unit_id: "missing" }, ce]],
      ["unknown to", (ac, ce) => [{ ...ac, to_evidence_unit_id: "missing" }, ce]],
      ["reversed endpoints", (ac, ce) => [{
        ...ac, from_evidence_unit_id: ac.to_evidence_unit_id, to_evidence_unit_id: ac.from_evidence_unit_id,
      }, ce]],
      ["omission outside gap", (ac, ce) => [{ ...ac, omitted_evidence_unit_ids: ce.omitted_evidence_unit_ids }, ce]],
      ["duplicate omitted ID", (ac, ce) => [{
        ...ac, omitted_evidence_unit_ids: [...ac.omitted_evidence_unit_ids, ...ac.omitted_evidence_unit_ids],
      }, ce]],
      ["duplicate assessment", (ac, ce) => [ac, ce, ac]],
      ["extra non-gap", (ac, ce) => [ac, ce, { ...ac, to_evidence_unit_id: ac.omitted_evidence_unit_ids[0]! }]],
      ["untraceable evidence", (ac, ce) => [{ ...ac, evidence_refs: [ce.to_evidence_unit_id] }, ce]],
      ["missing dimension", (ac, ce) => {
        const incomplete = { ...ac };
        Reflect.deleteProperty(incomplete, "state_continuity");
        return [incomplete, ce];
      }],
    ] satisfies [string, (ac: ContinuityAssessment, ce: ContinuityAssessment) => ContinuityAssessment[]][])(
      "rejects continuity with %s", (_label, mutate) => {
        const { input, binding, bundle } = omission;
        const [ac, ce] = bundle.continuity_assessments;
        const broken: AlignmentEvidenceBundle = { ...bundle, continuity_assessments: mutate(ac!, ce!) };
        expect(calculateAEIPilotAcceptance(input, binding, broken).continuity_complete).toBe("FAIL");
      },
    );
  });

  it("resolves actual L3 target, snapshot, and trajectory objects", async () => {
    const l2 = await buildL2(1);
    const stepId = l2.steps[0]!.identity.record_id;
    const pkg = basePackage([stepId], {
      reference_resolutions: [{
        reference_id: "resolution-actual",
        l2_record_id: stepId,
        source_range: "John 1:1",
        expression: "actual referent",
        resolution_status: "RESOLVED_CLEAR",
        selected_referent: "trait-1",
        semantic_impact: "LOW",
        decision_lane: "CLEAR",
        review: "NONE",
        evidence_refs: [stepId],
        reasoning_note: "Resolved to an existing canonical trait.",
      }],
      actor_snapshots: [{
        snapshot_id: "snapshot-actual",
        actor_id: "actor-a",
        source_range: "John 1:1",
        l2_record_ids: [stepId],
        step_orders: [1],
        trait_ids: ["trait-1"],
        reference_resolution_ids: ["resolution-actual"],
        hotspot_ids: [],
        snapshot_status: "COMPLETE",
      }],
      actor_trajectories: [{
        trajectory_id: "trajectory-actual",
        actor_id: "actor-a",
        ordered_snapshot_ids: ["snapshot-actual"],
        transitions: [{
          from_trait_ids: ["trait-1"],
          to_trait_ids: ["trait-1"],
          evidence_refs: [stepId],
          reasoning_note: "Actual transition.",
        }],
        trajectory_type: "UNRESOLVED",
        confidence: "LOW",
        decision_lane: "UNCERTAIN",
        review: "REQUIRED",
        evidence_refs: [stepId],
        hotspot_ids: [],
        reasoning_note: "Existing trajectory.",
      }],
    });
    const units = projectAlignmentEvidenceUnits(inputFor(l2, [pkg]));
    expect(units[0]!.target_refs).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "ACTOR", actor_id: "actor-a" }),
      expect.objectContaining({ kind: "L3_ASSERTION", assertion_id: "trait-1" }),
    ]));
    expect(units[0]!.state_relation_projection.source_ids).toContain("trait-1");
  });

  it("validates trajectory transition locators as array positions", async () => {
    const l2 = await buildL2();
    const pkg = basePackage([], {
      actor_trajectories: [{
        trajectory_id: "trajectory-a",
        actor_id: "actor-a",
        ordered_snapshot_ids: [],
        transitions: [{ reasoning_note: "existing transition" }],
        trajectory_type: "UNRESOLVED",
        confidence: "LOW",
        decision_lane: "UNCERTAIN",
        review: "REQUIRED",
        evidence_refs: [l2.steps[0]!.identity.record_id],
        hotspot_ids: [],
        reasoning_note: "Fixture trajectory",
      }],
    });
    expect(validateTrajectoryTransitionReference(pkg, {
      trajectory_id: "trajectory-a",
      transition_index: 0,
    })).toBe("VALID");
    expect(validateTrajectoryTransitionReference(pkg, {
      trajectory_id: "trajectory-a",
      transition_index: 1,
    })).toBe("FAIL");
  });

  it("passes the happy-path fixture without Direction output", async () => {
    const l2 = await buildL2(1);
    const pkg = basePackage([l2.steps[0]!.identity.record_id]);
    const input = inputFor(l2, [pkg]);
    const bundle = runAEIPilot(input);
    expect(validateAlignmentPackageBinding(input).admission_status).toBe("AEI_ADMITTED");
    expect(bundle.evidence_coverage.coverage_status).toBe("SUFFICIENT_FOR_COMPARISON");
    expect(bundle.execution_summary.final_status).toBe("READY_FOR_COMPARISON");
    expect(validateAEIForbiddenOutputs(bundle)).toHaveLength(0);
  });

  it("preserves A-C-E as an original subsequence and keeps omitted B-D units", async () => {
    const l2 = await buildL2(5);
    const ids = l2.steps.map((step) => step.identity.record_id);
    const pkg = basePackage([ids[0]!, ids[2]!, ids[4]!]);
    const input = inputFor(l2, [pkg]);
    const units = projectAlignmentEvidenceUnits(input);
    expect(units.filter((unit) => unit.relevance_status === "INCLUDED").map((unit) => unit.evidence_order))
      .toEqual([1, 3, 5]);
    const bundle = runAEIPilot(input);
    expect(bundle.ordered_comparison_sequence).toEqual([ids[0], ids[2], ids[4]]);
    expect(bundle.excluded_evidence_units.map((unit) => unit.evidence_unit_id)).toEqual([ids[1], ids[3]]);
    expect(bundle.continuity_assessments).toHaveLength(2);
    expect(bundle.continuity_assessments[0]!.omitted_evidence_unit_ids).toEqual([ids[1]]);
    expect(validateOriginalOrderSubsequence(units, [
      units[2]!,
      units[0]!,
      units[4]!,
    ])).not.toHaveLength(0);
  });

  it("keeps counterevidence before any candidate pattern", async () => {
    const l2 = await buildL2(2);
    const stepId = l2.steps[0]!.identity.record_id;
    const pkg = basePackage([stepId], {
      contradiction_log: [{
        contradiction_id: "contradiction-a",
        actor_id: "actor-a",
        earlier_trait_ids: ["trait-1"],
        later_trait_ids: [],
        contradiction_type: "TEMPORAL_CHANGE",
        evidence_refs: [stepId],
        interpretation: "Existing L3 preservation record",
        resolution: "NEEDS_REVIEW",
      }],
    });
    const bundle = runAEIPilot(inputFor(l2, [pkg]));
    expect(bundle.counterevidence_units).toHaveLength(1);
    expect(bundle.counterevidence_records[0]!.candidate_pattern_id).toBeNull();
    expect(bundle.counterevidence_records[0]!.comparison_impact).toBe("REVIEW_REQUIRED");
  });

  it("propagates material ambiguity and leaves clear units unaffected", async () => {
    const l2 = await buildL2(2);
    const blockedId = l2.steps[0]!.identity.record_id;
    const clearId = l2.steps[1]!.identity.record_id;
    const pkg = basePackage([clearId], {
      reference_resolutions: [{
        reference_id: "resolution-a",
        l2_record_id: blockedId,
        source_range: "John 1:1",
        expression: "ambiguous reference",
        resolution_status: "AMBIGUOUS_MATERIAL",
        selected_referent: null,
        semantic_impact: "MATERIAL",
        decision_lane: "UNCERTAIN",
        review: "REQUIRED",
        evidence_refs: [blockedId],
        reasoning_note: "Existing unresolved reference.",
      }],
    });
    const bundle = runAEIPilot(inputFor(l2, [pkg]));
    expect(bundle.blocked_evidence_units.map((unit) => unit.evidence_unit_id)).toEqual([blockedId]);
    expect(bundle.included_evidence_units.map((unit) => unit.evidence_unit_id)).toEqual([clearId]);
    expect(bundle.execution_summary.final_status).toBe("READY_WITH_REVIEW_ITEMS");
  });

  it("returns insufficient evidence without inventing L3 state", async () => {
    const l2 = await buildL2(1);
    const pkg = basePackage([]);
    const bundle = runAEIPilot(inputFor(l2, [pkg]));
    expect(bundle.evidence_coverage.coverage_status).toBe("INSUFFICIENT");
    expect(bundle.execution_summary.final_status).toBe("INSUFFICIENT_EVIDENCE");
    expect(bundle.included_evidence_units).toHaveLength(0);
  });

  it("rejects duplicate package keys and WorkCode/source mismatches", async () => {
    const l2 = await buildL2();
    const ids = l2.steps.map((step) => step.identity.record_id);
    const valid = basePackage(ids);
    const duplicate = basePackage(ids);
    const binding = validateAlignmentPackageBinding(inputFor(l2, [valid, duplicate]));
    expect(binding.admission_status).toBe("AEI_REJECTED");
    expect(binding.duplicate_l3_package_keys).not.toHaveLength(0);

    const mismatched = basePackage(ids, {
      work_code: "JND",
      source_identity_key: SHA_B,
      passage_address: {
        address_type: "PASSAGE",
        canonical_address: "John 1:1-5",
        work_code: "JND",
        source_identity_key: SHA_B,
      },
    });
    const mismatchBinding = validateAlignmentPackageBinding(inputFor(l2, [mismatched]));
    expect(mismatchBinding.cross_package_conflicts.map((conflict) => conflict.code))
      .toEqual(expect.arrayContaining(["WORK_CODE_MISMATCH", "SOURCE_IDENTITY_MISMATCH"]));
  });

  it("rejects missing Step identity and Chapter-ID-as-Step-ID binding faults", async () => {
    const l2 = await buildL2();
    const pkg = basePackage(["sha256:" + "0".repeat(64)]);
    expect(validateAlignmentPackageBinding(inputFor(l2, [pkg])).admission_status).toBe("AEI_REJECTED");
    const chapterAsStep = basePackage([l2.identity.chapter_record_id]);
    expect(validateAlignmentPackageBinding(inputFor(l2, [chapterAsStep])).admission_status).toBe("AEI_REJECTED");
  });

  it("rejects forbidden nested fields and concepts recursively", () => {
    const forbidden = validateAEIForbiddenOutputs({
      nested: {
        objects: [{ direction: "positive" }],
        text: "six-chain support/conflict conclusion",
      },
    });
    expect(forbidden.length).toBeGreaterThan(0);
  });

  it("requires two explicit, equal, well-formed replay hashes", async () => {
    const l2 = await buildL2(2);
    const pkg = basePackage([l2.steps[0]!.identity.record_id]);
    const input = inputFor(l2, [pkg]);
    const { binding, bundle, hashes } = executeTwice(input);
    expect(calculateAEIPilotAcceptance(input, binding, bundle).deterministic_structure).toBe("FAIL");
    expect(calculateAEIPilotAcceptance(input, binding, bundle, ["A".repeat(64), "A".repeat(64)])
      .deterministic_structure).toBe("FAIL");
    expect(calculateAEIPilotAcceptance(input, binding, bundle, [SHA_A, SHA_B])
      .deterministic_structure).toBe("FAIL");
    expect(calculateAEIPilotAcceptance(input, binding, bundle, hashes).deterministic_structure).toBe("PASS");
  });

  it("allows each AEI pilot gate to become FAIL independently", async () => {
    const l2 = await buildL2(1);
    const pkg = basePackage([l2.steps[0]!.identity.record_id]);
    const input = inputFor(l2, [pkg]);
    const binding = validateAlignmentPackageBinding(input);
    const bundle = runAEIPilot(input);
    const base = calculateAEIPilotAcceptance(input, binding, bundle, executeTwice(input).hashes);
    expect(Object.values(base).every((result) => result === "PASS")).toBe(true);

    const rejectedBinding = Object.freeze({ ...binding, admission_status: "AEI_REJECTED" as const });
    expect(calculateAEIPilotAcceptance(input, rejectedBinding, bundle).package_binding).toBe("FAIL");

    const unit = bundle.included_evidence_units[0]!;
    const badProjection = Object.freeze({
      ...bundle,
      included_evidence_units: Object.freeze([{
        ...unit,
        l3_trait_ids: Object.freeze([]),
        state_relation_projection: Object.freeze({
          ...unit.state_relation_projection,
          source_type: "L3_TRAIT" as const,
          source_ids: Object.freeze(["missing-trait"]),
        }),
      }]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badProjection).projection_only).toBe("FAIL");
    expect(calculateAEIPilotAcceptance(input, binding, badProjection).state_relation_refs_resolve).toBe("FAIL");

    const badRelevance = Object.freeze({
      ...bundle,
      relevance_assessments: Object.freeze([{
        ...bundle.relevance_assessments[0]!,
        reasoning_note: "",
      }]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badRelevance).relevance_auditable).toBe("FAIL");

    const badOrder = Object.freeze({
      ...bundle,
      included_evidence_units: Object.freeze([
        bundle.included_evidence_units[1] ?? unit,
        bundle.included_evidence_units[0]!,
      ]),
      ordered_comparison_sequence: Object.freeze([
        (bundle.included_evidence_units[1] ?? unit).evidence_unit_id,
        bundle.included_evidence_units[0]!.evidence_unit_id,
      ]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badOrder).original_order).toBe("FAIL");

    const badContinuity = Object.freeze({
      ...bundle,
      continuity_assessments: Object.freeze([]),
      excluded_evidence_units: Object.freeze([unit]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badContinuity).continuity_complete).toBe("FAIL");

    const badCounterevidence = Object.freeze({
      ...bundle,
      counterevidence_units: Object.freeze([unit]),
      counterevidence_records: Object.freeze([]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badCounterevidence).counterevidence_preserved).toBe("FAIL");

    const blockedUnit = Object.freeze({
      ...unit,
      relevance_status: "BLOCKED" as const,
      state_relation_projection: Object.freeze({
        ...unit.state_relation_projection,
        projection_status: "AVAILABLE" as const,
      }),
    });
    const badAmbiguity = Object.freeze({
      ...bundle,
      blocked_evidence_units: Object.freeze([blockedUnit]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badAmbiguity).ambiguity_propagated).toBe("FAIL");

    const badInsufficient = Object.freeze({
      ...bundle,
      evidence_coverage: Object.freeze({
        ...bundle.evidence_coverage,
        coverage_status: "INSUFFICIENT" as const,
      }),
      execution_summary: Object.freeze({
        ...bundle.execution_summary,
        final_status: "READY_FOR_COMPARISON" as const,
      }),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badInsufficient).insufficient_evidence_terminates_normally).toBe("FAIL");

    const badForbidden = Object.freeze({
      ...bundle,
      validation_log: Object.freeze([{
        code: "FORBIDDEN_OUTPUT",
        severity: "ERROR" as const,
        message: "direction judgment",
        evidence_unit_ids: Object.freeze([]),
      }]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badForbidden).no_direction_or_higher_layer_output).toBe("FAIL");

    expect(calculateAEIPilotAcceptance(input, binding, bundle, [
      "a".repeat(64),
      "b".repeat(64),
    ]).deterministic_structure).toBe("FAIL");

    const duplicateUnit = Object.freeze({
      ...unit,
      evidence_unit_id: unit.source_l2_record_ids[0]!,
    });
    const badDuplicate = Object.freeze({
      ...bundle,
      included_evidence_units: Object.freeze([duplicateUnit, duplicateUnit]),
      ordered_comparison_sequence: Object.freeze([
        duplicateUnit.evidence_unit_id,
        duplicateUnit.evidence_unit_id,
      ]),
    });
    expect(calculateAEIPilotAcceptance(input, binding, badDuplicate).no_duplicate_l2_step_in_comparison_sequence).toBe("FAIL");
  });

  it("runs the 14 independent L3/AEI consistency checks", async () => {
    const l2 = await buildL2();
    const pkg = basePackage(l2.steps.map((step) => step.identity.record_id));
    const checks = runL3AEIContractConsistencyChecks([pkg]);
    expect(checks).toHaveLength(14);
    expect(checks.every((check) => check.passed)).toBe(true);
  });

  it("injects projection and boundary faults without Layer repair", async () => {
    const l2 = await buildL2(1);
    const pkg = basePackage([], {
      relational_traits: [{
        trait_id: "missing-trait-ref",
        actor_id: "missing-actor",
        dimension: "SELF_STANCE",
        value: "forbidden repair fixture",
        polarity: "UNKNOWN",
        evidence_level: "E0_INSUFFICIENT",
        confidence: "UNKNOWN",
        assertion_basis: "NONE",
        provenance_class: "UNRESOLVED",
        decision_lane: "UNCERTAIN",
        review: "REQUIRED",
        l2_record_ids: ["sha256:" + "f".repeat(64)],
        source_range: "John 1:1",
        evidence_refs: [],
        source_evaluation_id: null,
        depends_on_reference_ids: [],
        depends_on_hotspot_ids: [],
        entrustment_anchor_id: null,
        update_operation: "NO_UPDATE",
        temporal_scope: "CURRENT_STEP",
        reasoning_note: "Fault injection",
      }],
    });
    const binding = validateAlignmentPackageBinding(inputFor(l2, [pkg]));
    expect(binding.admission_status).toBe("AEI_REJECTED");
  });

  it("projects approved single and contiguous Chapter scopes at the AEI boundary", () => {
    const single = projectApprovedChapterScopeToAlignmentAddress({
      work_code: "CUVS",
      book_code: "John",
      chapters: [1],
    });
    expect(single.status).toBe("PROJECTED");
    if (single.status === "PROJECTED") {
      expect(single.address.address_type).toBe("CHAPTER");
      expect(single.address.canonical_address).toBe("John 1");
    }

    const range = projectApprovedChapterScopeToAlignmentAddress({
      work_code: "CUVS",
      book_code: "John",
      chapters: [1, 2, 3],
    });
    expect(range.status).toBe("PROJECTED");
    if (range.status === "PROJECTED") {
      expect(range.address.address_type).toBe("CHAPTER_RANGE");
      expect(range.address.canonical_address).toBe("John 1-3");
    }
  });

  it("rejects unsupported, ambiguous, non-contiguous and cross-Book scopes", () => {
    const cases = [
      { work_code: "CUVS", book_code: "John", chapters: [] },
      { work_code: "CUVS", book_code: "John", chapters: [0] },
      { work_code: "CUVS", book_code: "John", chapters: [-1] },
      { work_code: "CUVS", book_code: "John", chapters: [1, 3] },
      { work_code: "CUVS", book_code: "John", chapters: [1, 2, 4] },
      { work_code: "CUVS", book_code: "John", chapters: [1, 3, 2] },
      { work_code: "CUVS", book_code: "John", chapters: [1, 2, 2, 3] },
      { work_code: "CUVS", book_code: "NotABook", chapters: [1] },
      { work_code: "CUVS", book_code: "Tim", chapters: [1] },
      { work_code: "CUVS", book_code: "John", chapters: [1], address_type: "PASSAGE" },
      { work_code: "CUVS", book_code: "John", chapters: [1], cross_book_scope: true },
    ] as const;
    for (const scope of cases) {
      expect(projectApprovedChapterScopeToAlignmentAddress(scope).status).toBe("REJECTED");
    }
  });

  it("accepts only exact supported canonical Book identities", () => {
    for (const bookCode of ["John", "John  ", "  John"]) {
      const result = projectApprovedChapterScopeToAlignmentAddress({
        work_code: "CUVS",
        book_code: bookCode,
        chapters: [1],
      });
      expect(result.status).toBe("PROJECTED");
      if (result.status === "PROJECTED") {
        expect(result.address.canonical_address).toBe("John 1");
      }
    }
    for (const bookCode of ["Joh", "oh", "", "   ", "Tim"]) {
      const result = projectApprovedChapterScopeToAlignmentAddress({
        work_code: "CUVS",
        book_code: bookCode,
        chapters: [1],
      });
      expect(result.status).toBe("REJECTED");
      if (result.status === "REJECTED") {
        expect(result.code).toBe("UNKNOWN_BOOK_CODE");
      }
    }

    for (const bookCode of ["John", "John"]) {
      const result = projectApprovedChapterScopeToAlignmentAddress({
        work_code: "CUVS",
        book_code: bookCode,
        chapters: [1],
      });
      expect(result.status).toBe("PROJECTED");
    }

    const mutableCatalog = CANONICAL_BOOKS as unknown as Array<(typeof CANONICAL_BOOKS)[number]>;
    const syntheticBooks = [
      { bookNumber: 67, osisId: "Shared", title: "Shared", abbreviation: "Shared", chaptersOffset: 1189, chapterCount: 1 },
      { bookNumber: 68, osisId: "Shared", title: "Shared", abbreviation: "Shared", chaptersOffset: 1190, chapterCount: 1 },
    ] as const;
    try {
      mutableCatalog.push(...syntheticBooks);
      const ambiguous = projectApprovedChapterScopeToAlignmentAddress({
        work_code: "CUVS",
        book_code: "Shared",
        chapters: [1],
      });
      expect(ambiguous.status).toBe("REJECTED");
      if (ambiguous.status === "REJECTED") {
        expect(ambiguous.code).toBe("AMBIGUOUS_BOOK_CODE");
      }
    } finally {
      mutableCatalog.splice(mutableCatalog.length - syntheticBooks.length, syntheticBooks.length);
    }
  });

  it("rejects exact canonical title, abbreviation and OSIS fields with direct projection codes", () => {
    for (const bookCode of ["John", "John", "John"]) {
      const result = projectApprovedChapterScopeToAlignmentAddress({
        work_code: "CUVS",
        book_code: bookCode,
        chapters: [1],
      });
      expect(result.status).toBe("PROJECTED");
    }
    expect(projectApprovedChapterScopeToAlignmentAddress({
      work_code: "CUVS",
      book_code: "1 Samuel",
      chapters: [1],
    })).toMatchObject({ status: "PROJECTED", address: { canonical_address: "1 Samuel 1" } });
    expect(projectApprovedChapterScopeToAlignmentAddress({
      work_code: "CUVS",
      book_code: "1Sam",
      chapters: [1],
    })).toMatchObject({ status: "PROJECTED", address: { canonical_address: "1 Samuel 1" } });
  });

  it("rejects malformed and non-positive Chapter identities with stable codes", () => {
    for (const chapter of [1.5, "one", "1x", " 1"]) {
      const result = projectApprovedChapterScopeToAlignmentAddress({
        work_code: "CUVS",
        book_code: "John",
        chapters: [chapter],
      });
      expect(result.status).toBe("REJECTED");
      if (result.status === "REJECTED") {
        expect(result.code).toBe("UNPARSEABLE_CHAPTER_IDENTITY");
      }
    }
    for (const chapter of [0, -1, "-1", "0"]) {
      const result = projectApprovedChapterScopeToAlignmentAddress({
        work_code: "CUVS",
        book_code: "John",
        chapters: [chapter],
      });
      expect(result.status).toBe("REJECTED");
      if (result.status === "REJECTED") {
        expect(result.code).toBe("NON_POSITIVE_CHAPTER");
      }
    }
  });

  it("rejects unsupported Work identity", () => {
    const result = projectApprovedChapterScopeToAlignmentAddress({
      work_code: "UNKNOWN",
      book_code: "John",
      chapters: [1, 2, 3],
    });
    expect(result.status).toBe("REJECTED");
    if (result.status === "REJECTED") {
      expect(result.code).toBe("UNSUPPORTED_WORK_CODE");
    }
  });

  it("projects an input boundary view and preserves WorkCode binding separation", async () => {
    const l2 = await buildL2();
    const pkg = basePackage(l2.steps.map((step) => step.identity.record_id), {
      passage_address: {
        work_code: "CUVS",
        book_code: "John",
        chapters: [1],
      },
    });
    const baseInput = inputFor(l2, [pkg]);
    const projected = projectAlignmentEvidenceInputForBinding(baseInput, {
      work_code: "CUVS",
      book_code: "John",
      chapters: [1],
    });
    expect(projected.status).toBe("PROJECTED");
    if (projected.status === "PROJECTED") {
      expect(projected.input.alignment_address.canonical_address).toBe("John 1");
      expect(validateAlignmentPackageBinding(projected.input).admission_status).toBe("AEI_ADMITTED");
    }

    const mismatched = basePackage(l2.steps.map((step) => step.identity.record_id), {
      work_code: "JND",
      passage_address: {
        work_code: "JND",
        book_code: "John",
        chapters: [1],
      },
    });
    const mismatchInput = inputFor(l2, [mismatched]);
    const mismatchProjected = projectAlignmentEvidenceInputForBinding(mismatchInput, {
      work_code: "CUVS",
      book_code: "John",
      chapters: [1],
    });
    expect(mismatchProjected.status).toBe("PROJECTED");
    if (mismatchProjected.status === "PROJECTED") {
      expect(validateAlignmentPackageBinding(mismatchProjected.input).admission_status).toBe("AEI_REJECTED");
      expect(validateAlignmentPackageBinding(mismatchProjected.input).cross_package_conflicts
        .map((conflict) => conflict.code)).toContain("WORK_CODE_MISMATCH");
    }
  });

  it("validates structured L3 scope even when a canonical address already exists", async () => {
    const l2 = await buildL2();
    const stepIds = l2.steps.map((step) => step.identity.record_id);

    const consistent = basePackage(stepIds, {
      passage_address: {
        work_code: "CUVS",
        book_code: "John",
        chapters: [1, 2, 3],
        canonical_address: "John 1-3",
      },
    });
    const consistentInput = inputFor(l2, [consistent]);
    const consistentProjection = projectAlignmentEvidenceInputForBinding(consistentInput, {
      work_code: "CUVS",
      book_code: "John",
      chapters: [1, 2, 3],
    });
    expect(consistentProjection.status).toBe("PROJECTED");
    if (consistentProjection.status === "PROJECTED") {
      expect(consistentProjection.input.l3_packages[0]!.passage_address.canonical_address).toBe("John 1-3");
      expect(consistent.passage_address.canonical_address).toBe("John 1-3");
    }

    for (const chapters of [[1, 2], [1, 2, 3, 4]]) {
      const conflicting = basePackage(stepIds, {
        passage_address: {
          work_code: "CUVS",
          book_code: "John",
          chapters,
          canonical_address: "John 1-3",
        },
      });
      const result = projectAlignmentEvidenceInputForBinding(inputFor(l2, [conflicting]), {
        work_code: "CUVS",
        book_code: "John",
        chapters: [1, 2, 3],
      });
      expect(result.status).toBe("REJECTED");
      if (result.status === "REJECTED") {
        expect(result.code).toBe("CANONICAL_SCOPE_CONFLICT");
      }
    }
  });

  it("rejects missing or conflicting structured L3 scope fields", async () => {
    const l2 = await buildL2();
    const stepIds = l2.steps.map((step) => step.identity.record_id);
    const missingCases = [
      { canonical_address: "John 1-3", book_code: "John", chapters: [1, 2, 3] },
      { canonical_address: "John 1-3", work_code: "CUVS", chapters: [1, 2, 3] },
      { canonical_address: "John 1-3", work_code: "CUVS", book_code: "John" },
    ];
    for (const passageAddress of missingCases) {
      const pkg = basePackage(stepIds, {
        passage_address: passageAddress as L3RelationalPackage["passage_address"],
      });
      const result = projectAlignmentEvidenceInputForBinding(inputFor(l2, [pkg]), {
        work_code: "CUVS",
        book_code: "John",
        chapters: [1, 2, 3],
      });
      expect(result.status).toBe("REJECTED");
      if (result.status === "REJECTED") {
        expect(result.code).toBe("MISSING_STRUCTURED_SCOPE");
      }
    }

    const differentBook = basePackage(stepIds, {
      passage_address: {
        work_code: "CUVS",
        book_code: "Luke",
        chapters: [1, 2, 3],
        canonical_address: "John 1-3",
      },
    });
    const differentBookResult = projectAlignmentEvidenceInputForBinding(inputFor(l2, [differentBook]), {
      work_code: "CUVS",
      book_code: "John",
      chapters: [1, 2, 3],
    });
    expect(differentBookResult.status).toBe("REJECTED");
    if (differentBookResult.status === "REJECTED") {
      expect(differentBookResult.code).toBe("CANONICAL_SCOPE_CONFLICT");
    }
  });

  it("runs the approved John 1-3 real-evidence projection regression read-only", () => {
    const l2Json = ["john-1", "john-2", "john-3"].map((name) =>
      JSON.parse(readFileSync(`docs/pilots/active/l2-l3-john-1-3/l2-output/${name}.l2.json`, "utf8")));
    const l3 = JSON.parse(readFileSync(
      "docs/pilots/active/l2-l3-john-1-3/l3-output/john-1-3.l3.json",
      "utf8",
    )) as L3RelationalPackage;
    const projection = projectApprovedChapterScopeToAlignmentAddress({
      work_code: "CUVS",
      book_code: "John",
      chapters: [1, 2, 3],
    });
    expect(projection.status).toBe("PROJECTED");
    if (projection.status !== "PROJECTED") return;
    expect(projection.address.canonical_address).toBe("John 1-3");

    const realInput: AlignmentEvidenceInput = {
      interface_version: "brm.alignment.evidence.v0.1",
      alignment_address: projection.address,
      fixed_question: question(),
      l2_packages: l2Json as AlignmentEvidenceInput["l2_packages"],
      l3_packages: [l3],
      higher_layer_context: null,
    };
    const projected = projectAlignmentEvidenceInputForBinding(realInput, {
      work_code: "CUVS",
      book_code: "John",
      chapters: [1, 2, 3],
    });
    expect(projected.status).toBe("PROJECTED");
    if (projected.status === "PROJECTED") {
      expect(validateAlignmentPackageBinding(projected.input).admission_status).toBe("AEI_ADMITTED");
    }
  });
});
