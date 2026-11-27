import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

const FREEZE_CANDIDATE = "docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Freeze_Candidate.md";
const COMPLETE_CONTRACT = "docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Complete.md";
const COMPLETE_DRAFT = "docs/contracts/BRM_Alignment_Evidence_Interface_v0.1_Complete_Draft.md";
const EXECUTABLE_TYPES = "src/core/fingerprint/aei/aeiTypes.ts";
const PILOT = "src/core/fingerprint/aei/aeiPilot.ts";
const PILOT_TEST = "tests/core/fingerprint/aei/aeiPilot.test.ts";

async function read(relativePath: string): Promise<string> {
  return readFile(relativePath, "utf8");
}

describe("AEI v0.1 contract freeze consistency", () => {
  it("has zero semantic diff from the approved Freeze Candidate", async () => {
    const [candidate, complete] = await Promise.all([
      read(FREEZE_CANDIDATE),
      read(COMPLETE_CONTRACT),
    ]);

    const normativeSections = (text: string) => {
      const start = text.indexOf("## 1. Purpose and ownership");
      const end = text.indexOf("## 26.");
      expect(start).toBeGreaterThanOrEqual(0);
      expect(end).toBeGreaterThan(start);
      return text.slice(start, end);
    };

    expect(normativeSections(complete)).toBe(normativeSections(candidate));
  });
  it("preserves the exact executable Bundle field set", async () => {
    const [complete, executable] = await Promise.all([
      read(COMPLETE_CONTRACT),
      read(EXECUTABLE_TYPES),
    ]);

    const fields = [
      "bundle_id",
      "interface_version",
      "alignment_address",
      "fixed_question",
      "included_evidence_units",
      "excluded_evidence_units",
      "counterevidence_units",
      "blocked_evidence_units",
      "relevance_assessments",
      "continuity_assessments",
      "counterevidence_records",
      "unresolved_dependencies",
      "ordered_comparison_sequence",
      "evidence_coverage",
      "validation_log",
      "execution_summary",
    ] as const;

    for (const field of fields) {
      expect(executable).toContain(`readonly ${field}:`);
      expect(complete).toContain(`| \`${field}\` |`);
    }

    expect(complete).not.toContain("readonly binding_admission:");
    expect(complete).not.toContain("`binding_admission` is a field");
    expect(complete).toContain("bundle.execution_summary.final_status");
  });

  it("closes exactly 24 invariants, 12 gates and 6 fixtures", async () => {
    const candidate = await read(FREEZE_CANDIDATE);

    for (let index = 1; index <= 24; index += 1) {
      expect(candidate).toContain(`AEI-INV-${String(index).padStart(2, "0")}`);
    }

    const gates = [
      "PACKAGE_BINDING",
      "PROJECTION_ONLY",
      "RELEVANCE_AUDITABLE",
      "ORIGINAL_ORDER",
      "CONTINUITY_COMPLETE",
      "COUNTEREVIDENCE_PRESERVED",
      "AMBIGUITY_PROPAGATED",
      "INSUFFICIENT_EVIDENCE_TERMINATES_NORMALLY",
      "NO_DIRECTION_OR_HIGHER_LAYER_OUTPUT",
      "DETERMINISTIC_STRUCTURE",
      "STATE_RELATION_REFS_RESOLVE",
      "NO_DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE",
    ] as const;
    for (const gate of gates) {
      expect(candidate).toContain(`\`${gate}\``);
    }

    const fixtures = [
      "HAPPY_PATH",
      "SELECTION_OMISSION",
      "COUNTEREVIDENCE_BEFORE_PATTERN",
      "AMBIGUITY_PROPAGATION",
      "INSUFFICIENT_EVIDENCE",
      "MULTI_PACKAGE_BINDING",
    ] as const;
    for (const fixture of fixtures) {
      expect(candidate).toContain(`\`${fixture}\``);
    }
  });

  it("records no Bundle/type drift against the corrected Draft or executable Contract", async () => {
    const [candidate, draft, executable, pilot] = await Promise.all([
      read(FREEZE_CANDIDATE),
      read(COMPLETE_DRAFT),
      read(EXECUTABLE_TYPES),
      read(PILOT),
    ]);

    expect(draft).not.toContain("readonly binding_admission:");
    expect(executable).toContain("readonly execution_summary: AlignmentEvidenceSummary;");
    expect(candidate).toContain("`AlignmentEvidenceSummary`");
    expect(candidate).not.toContain("`AEIExecutionSummary`");
    expect(pilot).toContain("const REQUIRED_CONSISTENCY_CHECK_COUNT = 14;");
  });

  it("contains all 14 L3 to AEI consistency requirements", async () => {
    const candidate = await read(FREEZE_CANDIDATE);
    const requirements = [
      "AEI_SUPPORTED_L3_VERSION_DECLARED",
      "L3_RELATIONAL_PACKAGE_NAME_AND_VERSION_MATCH",
      "AEI_REFERENCED_ACTOR_TYPE_EXISTS",
      "AEI_REFERENCED_TRAIT_TYPE_EXISTS",
      "AEI_REFERENCED_REFERENCE_RESOLUTION_TYPE_EXISTS",
      "AEI_REFERENCED_HOTSPOT_TYPE_EXISTS",
      "AEI_REFERENCED_SNAPSHOT_TRAJECTORY_TYPES_EXIST",
      "STATE_RELATION_PROJECTION_SOURCE_TYPES_LEGAL",
      "AEI_DOES_NOT_CREATE_L3_SEMANTICS",
      "L3_DOES_NOT_PRECOMPUTE_AEI_RELEVANCE",
      "L3_HAS_NO_DIRECTION_OUTPUT",
      "AEI_HAS_NO_DIRECTION_OUTPUT",
      "SHARED_FIELDS_HAVE_NO_CONFLICTING_MEANING",
      "CROSS_CONTRACT_IDS_RESOLVE_UNAMBIGUOUSLY",
    ] as const;
    for (const requirement of requirements) {
      expect(candidate).toContain(requirement);
    }
  });

  it("contains no obsolete normative terms or old invariant list", async () => {
    const candidate = await read(FREEZE_CANDIDATE);
    expect(candidate).not.toMatch(/\bTODO\b/);
    expect(candidate).not.toContain("L3_TRANSITION as an independent source type");
    expect(candidate).not.toContain("blocks_direction_judgment");
    expect(candidate).not.toContain("18-invariant");
    expect(candidate).not.toContain("caller-authored");
    expect(candidate).not.toContain("Pilot replay hash = production identity");
  });

  it("retains a stable validation evidence manifest", async () => {
    const [report, pilotTest] = await Promise.all([
      read("docs/governance/completed/aei-v0.1/BRM-AEI-V0.1-CONTRACT-FREEZE-CLOSURE.md"),
      read(PILOT_TEST),
    ]);
    expect(report).toContain("F1_EVIDENCE_LOCATION:");
    expect(report).toContain("F2_EVIDENCE_LOCATION:");
    expect(report).toContain("F3_EVIDENCE_LOCATION:");
    expect(report).toContain("F4_EVIDENCE_LOCATION:");
    expect(report).toContain("F5_EVIDENCE_LOCATION:");
    expect(report).toContain("PILOT_REGRESSION_EVIDENCE_LOCATION:");
    expect(report).toContain("L3_AEI_CONSISTENCY_EVIDENCE_LOCATION:");
    expect(pilotTest).toContain("accepts six real fixtures");
  });
});
