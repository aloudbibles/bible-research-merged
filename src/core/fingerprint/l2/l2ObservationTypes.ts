export type L2ObservationSchemaVersion = "brm.l2.observation.v0.2.1";
export type L2TransformStatus = "complete" | "partial" | "unresolved" | "invalid_raw";
export type L2IssueSeverity = "information" | "warning" | "error";
export type L2IssueDisposition =
  | "preserved" | "field_omitted" | "record_partial"
  | "record_unresolved" | "record_invalid";
export type L2IssueScope =
  | "chapter" | "step" | "field" | "reference"
  | "normalization" | "identity";
export type L2Json =
  | null | boolean | number | string
  | readonly L2Json[]
  | { readonly [key: string]: L2Json };

export interface L2SourceSpan {
  readonly line_start: number;
  readonly line_end: number;
}

export interface L2RawEvidenceIdentity {
  readonly source_id: string;
  readonly sha256: string;
  readonly byte_length: number;
}

export interface L2ParserProfile {
  readonly family: "FP01_LEGACY" | "V05" | "KJV_GATE_B";
  readonly version: 1;
  readonly ordinal_mode: "CANONICAL" | "PROJECT_LOCAL";
  readonly book_aliases: Readonly<Record<string, string>>;
}

export interface L2ChapterAddress {
  readonly work_code: string;
  readonly book_code: string;
  readonly chapter: number;
}

export interface L2ParsedSourceRange {
  readonly book_code: string;
  readonly start_chapter: number;
  readonly start_verse: number;
  readonly end_chapter: number;
  readonly end_verse: number;
  readonly canonical_label: string;
}

export interface L2StepRawInstanceIdentity {
  readonly identity_recipe: "brm.l2.observation.step-record-id.v1";
  readonly schema_version: L2ObservationSchemaVersion;
  readonly source_id: string;
  readonly source_sha256: string;
  readonly source_byte_length: number;
  readonly project_id: string;
  readonly work_code: string;
  readonly book_code: string;
  readonly chapter: number;
  readonly chapter_line_start: number;
  readonly chapter_line_end: number;
  readonly step_line_start: number;
  readonly step_line_end: number;
  readonly step_order: number;
}

export interface L2ChapterRawInstanceIdentity {
  readonly identity_recipe: "brm.l2.observation.chapter-record-id.v1";
  readonly schema_version: L2ObservationSchemaVersion;
  readonly source_id: string;
  readonly source_sha256: string;
  readonly source_byte_length: number;
  readonly project_id: string;
  readonly work_code: string;
  readonly book_code: string;
  readonly chapter: number;
  readonly chapter_line_start: number;
  readonly chapter_line_end: number;
}

export interface L2StepIdentity {
  readonly record_id: `sha256:${string}`;
  readonly raw_instance_identity: L2StepRawInstanceIdentity;
  readonly semantic_identity: null;
}

export interface L2ChapterIdentity {
  readonly chapter_record_id: `sha256:${string}`;
  readonly raw_instance_identity: L2ChapterRawInstanceIdentity;
  readonly semantic_identity: null;
}

export interface L2UnrecognizedField {
  readonly name: string;
  readonly value: string;
  readonly source_span: L2SourceSpan | null;
  readonly original_order: number;
}

export interface L2ChapterProvenance {
  readonly project_id: string;
  readonly work_code: string;
  readonly source: L2RawEvidenceIdentity;
  readonly parser_profile: L2ParserProfile;
  readonly inventory_selected_span: L2SourceSpan;
  readonly parsed_chapter_span: L2SourceSpan;
  readonly raw_provenance: L2Json;
  readonly unrecognized_fields: readonly L2UnrecognizedField[];
}

export interface L2StepSourceLocator {
  readonly source_id: string;
  readonly source_sha256: string;
  readonly parsed_step_span: L2SourceSpan;
  readonly raw_path: string;
}

export interface L2StepAddress {
  readonly chapter: L2ChapterAddress;
  readonly source_range_raw: string;
  readonly source_range_parsed: L2ParsedSourceRange | null;
}

export interface L2StepObservationPayload {
  readonly step_label: string;
  readonly step_order: number;
  readonly source_summary_raw: string;
  readonly actor_observation_raw: string;
  readonly action_observation_raw: string;
  readonly target_observation_raw: string;
  readonly resulting_state_observation_raw: string;
  readonly relation_order_observation_raw: string;
}

export interface L2StepQualityMetadata {
  readonly generator_self_check_raw: string;
}

export interface L2StepExtensions {
  readonly raw_provenance: L2Json;
  readonly raw_extensions: L2Json;
  readonly unrecognized_fields: readonly L2UnrecognizedField[];
}

export type L2IssueCode =
  | "L2_SOURCE_ID_MISSING" | "L2_SOURCE_SHA256_INVALID" | "L2_SOURCE_BYTE_LENGTH_INVALID"
  | "L2_SOURCE_IDENTITY_MISMATCH" | "L2_PROJECT_ID_MISSING" | "L2_WORK_CODE_MISSING"
  | "L2_BOOK_CODE_INVALID" | "L2_CHAPTER_INVALID" | "L2_CHAPTER_SPAN_INVALID"
  | "L2_INVENTORY_SPAN_INVALID" | "L2_STEP_SPAN_INVALID" | "L2_STEP_LABEL_MISSING"
  | "L2_STEP_ORDER_INVALID" | "L2_STEP_ORDER_DUPLICATE" | "L2_STEP_ORDER_GAP"
  | "L2_STEP_ARRAY_ORDER_MISMATCH" | "L2_SOURCE_RANGE_MISSING"
  | "L2_SOURCE_RANGE_PARSE_FAILED" | "L2_SOURCE_RANGE_AMBIGUOUS"
  | "L2_SOURCE_RANGE_CHAPTER_MISMATCH" | "L2_SOURCE_RANGE_CROSS_CHAPTER"
  | "L2_OBSERVATION_FIELD_MISSING" | "L2_OBSERVATION_FIELD_INVALID"
  | "L2_OBSERVATION_FIELD_EMPTY" | "L2_GENERATOR_SELF_CHECK_MISSING"
  | "L2_RAW_PROVENANCE_INVALID" | "L2_UNRECOGNIZED_FIELD_INVALID"
  | "L2_RAW_REFERENCE_BROKEN" | "L2_NORMALIZATION_UNKNOWN_VALUE"
  | "L2_RECORD_ID_INPUT_INVALID" | "L2_RECORD_ID_COLLISION"
  | "L2_SEMANTIC_IDENTITY_NOT_FROZEN";

export interface L2TransformIssue {
  readonly code: L2IssueCode;
  readonly severity: L2IssueSeverity;
  readonly scope: L2IssueScope;
  readonly disposition: L2IssueDisposition;
  readonly raw_path: string | null;
  readonly source_locator: L2SourceSpan | null;
  readonly raw_value: L2Json;
  readonly message: string;
}

export interface L2StepTransform {
  readonly status: L2TransformStatus;
  readonly issues: readonly L2TransformIssue[];
}

export interface L2StepObservation {
  readonly identity: L2StepIdentity;
  readonly address: L2StepAddress;
  readonly source_locator: L2StepSourceLocator;
  readonly observation: L2StepObservationPayload;
  readonly quality: L2StepQualityMetadata;
  readonly extensions: L2StepExtensions;
  readonly transform: L2StepTransform;
}

export interface L2ChapterExtensions {
  readonly normalized_chapter_status: "COMPLETED";
  readonly chapter_summary_raw: string;
  readonly pressure_assessment_raw: {
    readonly multi_action_pressure: "NOT_ASSESSED";
    readonly multi_participant_pressure: "NOT_ASSESSED";
    readonly granularity_pressure: "NOT_ASSESSED";
  };
  readonly raw_provenance: L2Json;
}

export interface L2ChapterTransform {
  readonly status: L2TransformStatus;
  readonly issues: readonly L2TransformIssue[];
  readonly transformer: { readonly name: "BRM_RAW_FINGERPRINT_TO_L2"; readonly version: string };
  readonly ruleset: {
    readonly name: "BRM_L2_OBSERVATION_NORMALIZATION";
    readonly version: string;
  };
  readonly input_contract: { readonly name: "NormalizedFingerprintChapter"; readonly version: 1 };
}

export interface L2ChapterEnvelope {
  readonly schema_version: L2ObservationSchemaVersion;
  readonly identity: L2ChapterIdentity;
  readonly provenance: L2ChapterProvenance;
  readonly address: L2ChapterAddress;
  readonly steps: readonly L2StepObservation[];
  readonly extensions: L2ChapterExtensions;
  readonly transform: L2ChapterTransform;
}

export type L2TransformResult =
  | { readonly ok: true; readonly envelope: L2ChapterEnvelope }
  | {
      readonly ok: false;
      readonly status: "invalid_raw";
      readonly issues: readonly L2TransformIssue[];
    };

export interface L2ChapterTransformBatchEntry {
  readonly index: number;
  readonly input: unknown;
  readonly result: L2TransformResult;
}
