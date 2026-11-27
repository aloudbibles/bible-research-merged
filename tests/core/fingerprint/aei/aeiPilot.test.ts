import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import {
  buildAEIPilotReport,
  calculateAEIPilotAcceptance,
  buildL3PackageBindingKey,
  calculatePilotStructureHash,
  projectAlignmentEvidenceUnits,
  runAEIPilot,
  runL3AEIContractConsistencyChecks,
  validateAEIForbiddenOutputs,
  validateAEIInvariants,
  validateAlignmentPackageBinding,
  validateOriginalOrderSubsequence,
  validateTrajectoryTransitionReference,
  type AlignmentAddress,
  type AlignmentEvidenceInput,
  type AlignmentQuestion,
  type L3RelationalPackage,
} from "../../../../src/core/fingerprint/aei/index.js";
import { transformNormalizedFingerprintChapterToL2 } from "../../../../src/core/fingerprint/l2/l2ObservationTransformer.js";
import type { NormalizedFingerprintChapter } from "../../../../src/core/fingerprint/preparation/fingerprintPreparationTypes.js";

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

async function buildL2(stepCount = 5) {
  const normalized: NormalizedFingerprintChapter = {
    workCode: "CUVS",
    projectId: "AEI-PILOT",
    bookCode: "John",
    chapter: 1,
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
      sourceRange: `John 1:${index + 1}`,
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

  it("evaluates all 24 invariants and all 12 pilot gates", async () => {
    const l2 = await buildL2(1);
    const pkg = basePackage([l2.steps[0]!.identity.record_id]);
    const input = inputFor(l2, [pkg]);
    const bundle = runAEIPilot(input);
    const invariants = validateAEIInvariants(input, validateAlignmentPackageBinding(input), bundle);
    expect(invariants).toHaveLength(24);
    expect(invariants.every((result) => result.passed)).toBe(true);
    const acceptance = calculateAEIPilotAcceptance(
      input,
      validateAlignmentPackageBinding(input),
      bundle,
    );
    expect(Object.values(acceptance).every((result) => result === "PASS")).toBe(true);

    const reportAcceptance: Parameters<typeof buildAEIPilotReport>[1] = {
      package_binding: "PASS",
      projection_only: "PASS",
      relevance_auditable: "PASS",
      original_order: "PASS",
      continuity_complete: "PASS",
      counterevidence_preserved: "PASS",
      ambiguity_propagated: "PASS",
      insufficient_evidence_terminates_normally: "PASS",
      no_direction_or_higher_layer_output: "PASS",
      deterministic_structure: "PASS",
      state_relation_refs_resolve: "PASS",
      no_duplicate_l2_step_in_comparison_sequence: "PASS",
    };
    const report = buildAEIPilotReport([], reportAcceptance, {
      required_checks: 14,
      passed_checks: 14,
      failed_checks: 0,
    }, "PASS");
    expect(report.pilot_acceptance.package_binding).toBe("PASS");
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

  it("produces identical replay hashes for identical admitted inputs", async () => {
    const l2 = await buildL2(2);
    const pkg = basePackage([l2.steps[0]!.identity.record_id]);
    const input = inputFor(l2, [pkg]);
    const binding = validateAlignmentPackageBinding(input);
    const first = runAEIPilot(input);
    const second = runAEIPilot(input);
    expect(calculatePilotStructureHash(binding, first))
      .toBe(calculatePilotStructureHash(binding, second));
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
});
