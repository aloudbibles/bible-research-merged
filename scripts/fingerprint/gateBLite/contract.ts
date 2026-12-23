import { ASSESSMENT_COUNT_KEYS } from "./types.js";

export const FORMAT_VERSION = "1.0.0";
export const EXPERIMENT_ID = "KJV-FINGERPRINT-GATE-B-LITE-V1";
export const DEFAULT_SEED = "gate-b-lite-v1-seed-001";
export const OUTPUT_DIRECTORY = ["local-output", "fingerprint-assessment", "gate-b-lite-v1"] as const;
export const KJV_ASSET_DIRECTORY = ["assets", "fingerprint", "kjv"] as const;
export const KJV_ASSET_FILE = "brm-fingerprint-kjv.sqlite";
export const KJV_MANIFEST_FILE = "brm-fingerprint-kjv.manifest.json";
export const KJV_MANIFEST_IDENTITY = "e8ea0bc24b634217d58e064cd4f5753b7f9114d810a2c014410dfb406e74bf67";
export const KJV_ASSET_BYTES = 84_320_256;

export const REAL_PAIRS = [
  { packetId: "PACKET-P1", anchor: "1 Kings 4", target: "Job 12" },
  { packetId: "PACKET-P2", anchor: "Proverbs 11", target: "Leviticus 14" },
  { packetId: "PACKET-P3", anchor: "Ezekiel 12", target: "2 Thessalonians 2" },
] as const;

export const PRIOR_TARGETS = [
  ["A001", "Amos 2"], ["A001", "Psalm 59"], ["A001", "1 Chronicles 24"],
  ["A002", "Hosea 5"], ["A002", "Psalm 45"], ["A002", "1 Chronicles 10"],
  ["A003", "Micah 2"], ["A003", "Psalm 73"], ["A003", "2 Chronicles 9"],
  ["A004", "Habakkuk 2"], ["A004", "Psalm 83"], ["A004", "2 Chronicles 19"],
  ["A005", "Isaiah 63"], ["A005", "2 Corinthians 8"], ["A005", "Exodus 22"],
  ["A006", "Job 12"], ["A006", "Leviticus 14"], ["A006", "2 Thessalonians 2"],
] as const;

export const MATCH_RELAXATION_LEVELS = [
  {
    level: 0, name: "RELAXATION_LEVEL_0",
    stepRelative: 0.25, verseRelative: 0.30, sizeRelative: 0.30, fieldRelative: 0.25,
    densityRelative: 0.40,
  },
  {
    level: 1, name: "RELAXATION_LEVEL_1",
    stepRelative: 0.35, verseRelative: 0.40, sizeRelative: 0.40, fieldRelative: 0.35,
    densityRelative: 0.50,
  },
  {
    level: 2, name: "RELAXATION_LEVEL_2",
    stepRelative: 0.50, verseRelative: 0.50, sizeRelative: 0.50, fieldRelative: 0.45,
    densityRelative: 0.65,
  },
] as const;

export const PRIMARY_FAMILIES = ["INV-CAND-001", "INV-CAND-002", "INV-CAND-003"] as const;
export const SECONDARY_FAMILIES = ["INV-CAND-004", "INV-CAND-005"] as const;

export const FAMILY_CHECKS = {
  "INV-CAND-001": [
    "stateOrPerceptionPresentOnBothSides",
    "divergentOutcomePresentOnBothSides",
  ],
  "INV-CAND-002": [
    "resourceTransferPresentOnBothSides",
    "moralSocialOutcomePresentOnBothSides",
  ],
  "INV-CAND-003": [
    "humanClaimPresentOnBothSides",
    "authoritativeCorrectionPresentOnBothSides",
  ],
} as const;

export const CANDIDATE_FEATURE_CONTRACT = Object.freeze({
  formatVersion: FORMAT_VERSION,
  primaryFamilies: [
    {
      family: "INV-CAND-001",
      name: "STATE_OR_PERCEPTION_DISCRIMINATION_TO_DIVERGENT_OUTCOME",
      positiveRequirements: [
        "Cite supplied Steps that represent a state or perception on both sides.",
        "Show from those Steps how the represented states or perceptions lead to divergent outcomes on both sides.",
        "Identify the material difference without treating shared vocabulary as correspondence.",
      ],
      rejectionConditions: [
        "Reject if either side lacks Step evidence for the state or perception.",
        "Reject if divergent outcomes are inferred rather than represented by cited Steps.",
        "Reject a generic state/outcome resemblance that does not distinguish the pair.",
      ],
      requiredAttestations: [...FAMILY_CHECKS["INV-CAND-001"]],
    },
    {
      family: "INV-CAND-002",
      name: "RESOURCE_TRANSFER_OR_ALLOCATION_TO_MORAL_SOCIAL_OUTCOME",
      positiveRequirements: [
        "Cite supplied Steps representing a resource transfer or allocation on both sides.",
        "Cite the represented moral or social outcome linked to that transfer on both sides.",
        "Preserve differences in actors, recipients, purpose, sequence, and outcome.",
      ],
      rejectionConditions: [
        "Reject a resource mention without represented transfer or allocation.",
        "Reject an outcome not linked to the cited transfer by supplied Step evidence.",
        "Reject generic giving, possession, or social vocabulary alone.",
      ],
      requiredAttestations: [...FAMILY_CHECKS["INV-CAND-002"]],
    },
    {
      family: "INV-CAND-003",
      name: "HUMAN_CLAIM_OR_MISPERCEPTION_TO_AUTHORITATIVE_CORRECTION",
      positiveRequirements: [
        "Cite supplied Steps representing a human claim or misperception on both sides.",
        "Cite a represented authoritative correction and its consequence on both sides.",
        "Preserve whether the claim is false, mistaken, incomplete, or unresolved as represented.",
      ],
      rejectionConditions: [
        "Reject if error or misperception is merely assumed.",
        "Reject if an authoritative correction is not represented by cited Steps on either side.",
        "Reject a claim/correction link or consequence that requires outside text or identity.",
      ],
      requiredAttestations: [...FAMILY_CHECKS["INV-CAND-003"]],
    },
  ],
  secondaryOnlyFamilies: [
    {
      family: "INV-CAND-004",
      name: "NORMATIVE_OR_AUTHORITATIVE_WORD_TO_RESPONSE_OR_OUTCOME",
      positiveRequirements: ["Report only as a secondary observation."],
      rejectionConditions: ["Never use this family as a primary qualifying finding."],
    },
    {
      family: "INV-CAND-005",
      name: "KNOWLEDGE_CLAIM_TO_VISIBLE_OR_PROCEDURAL_VERIFICATION",
      positiveRequirements: ["Report only as a secondary observation."],
      rejectionConditions: ["Never use this family as a primary qualifying finding."],
    },
  ],
  backgroundClassification: "BACKGROUND_OR_CONFOUND_PRONE",
  maxPrimaryFindingsPerFamilyPerPair: 2,
  familyChecksAreAssessorAttestations: true,
});

export const ASSESSOR_PROMPT = [
  "No relationship is presumed. Zero, one, or multiple candidates may contain meaningful correspondence.",
  "Analyze all three candidates with exactly the same method and do not infer chapter identity.",
  "Use only the supplied KJV Fingerprints. Do not use Scripture text, canonical arithmetic, hidden-formula guesses, prior Assessments, or conversation history.",
  "Every retained finding requires exact Anchor and Candidate Step IDs as evidence. Preserve material differences.",
  "Shared religious vocabulary, generic findings, and schema-common findings are not sufficient for primary classification.",
  "UNRESOLVED is allowed. Do not force equal feature counts. Rank only after all three candidate assessments are complete.",
  "Use the supplied Candidate Feature Contract. Secondary families never qualify as primary.",
  "For a primary finding, populate the family-specific familyChecks attestations. These are assessor claims; the repository validates their shape and evidence references, not their semantic truth.",
  "Return only one JSON object conforming exactly to responseJsonSchema. Do not add real/decoy labels, chapter identities, commentary, or unrequested properties.",
].join("\n");

const findingSchema = {
  type: "object",
  additionalProperties: false,
  required: [
    "findingId", "candidateFamily", "anchorEvidence", "candidateEvidence",
    "anchorStructure", "candidateStructure", "correspondence", "materialDifference",
    "specificity", "explanationCost", "genericity", "schemaCommonality",
    "dualSidedStatus", "unsupportedInference", "finalClassification", "familyChecks",
  ],
  properties: {
    findingId: { type: "string", minLength: 1 },
    candidateFamily: { enum: [
      ...PRIMARY_FAMILIES, ...SECONDARY_FAMILIES, "BACKGROUND_OR_CONFOUND_PRONE",
    ] },
    anchorEvidence: { type: "array", minItems: 1, items: { type: "string", minLength: 1 } },
    candidateEvidence: { type: "array", minItems: 1, items: { type: "string", minLength: 1 } },
    anchorStructure: { type: "string", minLength: 1 },
    candidateStructure: { type: "string", minLength: 1 },
    correspondence: { type: "string", minLength: 1 },
    materialDifference: { type: "string", minLength: 1 },
    specificity: { enum: ["HIGH", "MEDIUM", "LOW"] },
    explanationCost: { enum: ["LOW", "MEDIUM", "HIGH"] },
    genericity: { enum: ["LOW", "MEDIUM", "HIGH"] },
    schemaCommonality: { enum: ["LOW", "MEDIUM", "HIGH"] },
    dualSidedStatus: { enum: ["COMPLETE", "PARTIAL", "ONE_SIDED"] },
    unsupportedInference: { enum: ["NONE", "MINOR", "MATERIAL"] },
    finalClassification: { enum: [
      "PRIMARY_QUALIFYING", "SECONDARY_OBSERVATION", "BACKGROUND_OR_CONFOUND_PRONE",
      "REJECTED", "UNRESOLVED",
    ] },
    familyChecks: {
      type: "object",
      additionalProperties: false,
      properties: Object.fromEntries(Object.values(FAMILY_CHECKS).flat().map((key) => [key, { type: "boolean" }])),
    },
  },
} as const;

const countsSchema = {
  type: "object",
  additionalProperties: false,
  required: [...ASSESSMENT_COUNT_KEYS],
  properties: Object.fromEntries(ASSESSMENT_COUNT_KEYS.map((key) => [key, { type: "integer", minimum: 0 }])),
} as const;

const boundaryValidationNames = [
  "usesOnlySuppliedFingerprints",
  "noIdentityInference",
  "noScriptureText",
  "noFormulaReconstruction",
  "sameMethodAppliedToAllCandidates",
] as const;

export const RESPONSE_JSON_SCHEMA = Object.freeze({
  $schema: "https://json-schema.org/draft/2020-12/schema",
  title: "Gate B-lite V1 external assessment response",
  type: "object",
  additionalProperties: false,
  required: [
    "formatVersion", "experimentId", "packetId", "assessor", "pairs",
    "reportedRanking", "boundaryValidation",
  ],
  properties: {
    formatVersion: { const: FORMAT_VERSION },
    experimentId: { const: EXPERIMENT_ID },
    packetId: { type: "string", minLength: 1 },
    assessor: {
      type: "object", additionalProperties: false,
      required: ["provider", "modelOrAgent", "runId"],
      properties: {
        provider: { type: "string", minLength: 1 },
        modelOrAgent: { type: "string", minLength: 1 },
        runId: { type: "string", minLength: 1 },
      },
    },
    pairs: {
      type: "array", minItems: 3, maxItems: 3,
      items: {
        type: "object", additionalProperties: false,
        required: [
          "candidateId", "findings", "reportedCounts", "reportedScore",
          "confidence", "unresolvedNotes",
        ],
        properties: {
          candidateId: { type: "string", minLength: 1 },
          findings: { type: "array", items: findingSchema },
          reportedCounts: countsSchema,
          reportedScore: { type: "integer" },
          confidence: { type: "string", minLength: 1 },
          unresolvedNotes: { type: "array", items: { type: "string" } },
        },
      },
    },
    reportedRanking: {
      type: "array", minItems: 3, maxItems: 3,
      items: { type: "string", minLength: 1 },
    },
    boundaryValidation: {
      type: "object", additionalProperties: false,
      required: [...boundaryValidationNames],
      properties: Object.fromEntries(boundaryValidationNames.map((name) => [name, { type: "boolean" }])),
    },
  },
});

export const BOUNDARY_VALIDATION_NAMES = boundaryValidationNames;
