# BRM L2 Observation Contract v0.2.1 Complete

## 1. 文档说明

- **文档名称：** BRM L2 Observation Contract v0.2.1 Complete
- **Contract 版本：** `brm.l2.observation.v0.2.1`
- **Freeze 状态：** Freeze Candidate，Freeze Review Passed，`READY_TO_FREEZE: YES`
- **Formal input：** `NormalizedFingerprintChapter`
- **Output model：** `L2ChapterEnvelope` + ordered `L2StepObservation` records
- **Production transformer 状态：** 本规范不实现生产 transformer
- **交付形式：** 本文件是单文件、可移植、无外部 artifact 依赖、可直接交给开发 Agent 的完整规范。所有 TypeScript、JSON Schema、Record-ID、canonical serialization、issue registry、Golden Tests 与 implementation plan 均嵌入本文件。

- **v0.2.1 compatibility change：** parser-profile vocabulary 新增 `KJV_GATE_B`，用于如实记录 Gate B normalization bridge 的 parser provenance。数据模型、观察字段、Record-ID 算法与输入字段、status rules、canonical serialization 以及 L2/L3 边界均未改变。
- **Identity consequence：** `schema_version` 是 Step 与 Chapter raw-instance identity 的冻结输入，因此 v0.2.1 records 与任何早期 v0.2 records 使用不同的 deterministic IDs。

## 2. BRM L2 Observation Contract v0.2.1

# BRM L2 Observation Contract v0.2.1

**Status:** Freeze Candidate  
**Freeze Review:** Passed  
**Formal input:** `NormalizedFingerprintChapter`  
**Output:** `L2ChapterEnvelope` containing ordered `L2StepObservation` records  
**Production transformer:** Not implemented by this contract revision

## 1. Purpose and boundary

L2 is a deterministic normalization layer. It records what Raw Fingerprint already states, together with stable address, order, provenance, source locators, validation results, and reproducible identities.

L2 does not perform entity resolution, semantic action splitting or normalization, state interpretation, relationship interpretation, six-chain classification, four-mirror mapping, alignment, or direction judgment. Those concerns belong to later analytical layers.

Principles:

- Normalize, do not interpret.
- Preserve, do not rearrange.
- Trace, do not invent.
- When uncertain, preserve uncertainty.

## 2. Input and ownership

One `NormalizedFingerprintChapter` produces one `L2ChapterEnvelope`.

The Chapter Envelope owns shared source identity, parser profile, project/work context, chapter address, chapter spans, chapter provenance, transformation versions, and chapter-level issues.

Each Raw Step produces one `L2StepObservation`. Step observations own their source locator, `step_order`, raw `sourceRange`, nullable parsed range, raw observation strings, raw quality metadata, extensions, and step-level issues.

### 2.1 Parser-profile vocabulary

The frozen parser-profile families are:

- `FP01_LEGACY`;
- `V05`;
- `KJV_GATE_B`.

`KJV_GATE_B` records that the upstream `NormalizedFingerprintChapter` was produced by the versioned Gate B grammar. This value is provenance only. It does not authorize L2 to reinterpret observations or reproduce upstream parsing.

The frozen Gate B profile is:

```ts
{
  family: "KJV_GATE_B",
  version: 1,
  ordinal_mode: "CANONICAL",
  book_aliases: {}
}
```

## 3. Required observation core

Each Step observation contains only:

- `step_label`
- `step_order`
- `source_summary_raw`
- `actor_observation_raw`
- `action_observation_raw`
- `target_observation_raw`
- `resulting_state_observation_raw`
- `relation_order_observation_raw`

`generatorSelfCheck` maps to `quality.generator_self_check_raw`; it is not part of the semantic observation payload and is not parsed as PASS/FAIL.

No entity, structured action, state-transition, or relation-transition placeholder is included in L2.

## 4. Address and source range

`sourceRange` is always copied byte-for-value into `source_range_raw`.

The frozen repository source-range parser is then applied:

- success: populate `source_range_parsed`;
- failure: preserve raw, set parsed to `null`, add `L2_SOURCE_RANGE_PARSE_FAILED`, status `partial`;
- ambiguity: preserve raw, set parsed to `null`, add `L2_SOURCE_RANGE_AMBIGUOUS`, status `unresolved`.

The transformer must not use observation content to repair, replace, or reinterpret an address. A parsed range that differs from Chapter ownership is preserved with an issue; the Step is not moved to another Chapter.

## 5. Authoritative order

`step_order` is the authoritative mechanical order supplied by `NormalizedFingerprintChapter`. Input JSON array position is transport/container order only.

The transformer may canonicalize output `steps[]` into ascending validated `step_order`. It must never derive, modify, or reorder `step_order` from semantic observation content.

Rules:

- positive, unique, contiguous order: valid;
- positive, unique order with gaps: preserve, add `L2_STEP_ORDER_GAP`, warning, status `partial`;
- duplicate or invalid order: `invalid_raw`;
- array order differing from `step_order`: canonicalize by `step_order`, add `L2_STEP_ARRAY_ORDER_MISMATCH` warning.

## 6. Required observation strings

A missing required observation property is `invalid_raw`.

A present but empty required observation string is preserved exactly and produces:

- `L2_OBSERVATION_FIELD_EMPTY`;
- severity `warning`;
- status `partial`.

No semantic value may be invented to fill it.

## 7. Identity

### 7.1 Step `record_id`

`record_id` is bound only to the frozen raw-instance identity. It does not independently hash the observation payload, generator self-check, raw provenance, or unrecognized fields. The source SHA-256 binds the record to the source instance.

```text
record_id =
  "sha256:" +
  SHA256(UTF8(RFC8785_JCS(StepRawInstanceIdentity)))
```

Frozen `StepRawInstanceIdentity` fields:

1. `identity_recipe = "brm.l2.observation.step-record-id.v1"`
2. `schema_version = "brm.l2.observation.v0.2.1"`
3. `source_id`
4. `source_sha256`
5. `source_byte_length`
6. `project_id`
7. `work_code`
8. `book_code`
9. `chapter`
10. `chapter_line_start`
11. `chapter_line_end`
12. `step_line_start`
13. `step_line_end`
14. `step_order`

### 7.2 Chapter ID

```text
chapter_record_id =
  "sha256:" +
  SHA256(UTF8(RFC8785_JCS(ChapterRawInstanceIdentity)))
```

Frozen Chapter identity fields are the corresponding source/project/work/chapter instance fields and Chapter locator. Child Step IDs do not participate, because Chapter identity is also raw-instance-bound.

### 7.3 Semantic identity

`semantic_identity` is required and must be `null` in v0.2.1. Whether content-identical observations from different Raw sources share a semantic identity remains outside this freeze.

## 8. Canonical serialization

RFC 8785 JSON Canonicalization Scheme is frozen for identity inputs and canonical payloads.

Rules:

- UTF-8;
- no BOM;
- RFC 8785 property ordering and number serialization;
- no additional Unicode normalization;
- no `undefined`, NaN, or Infinity;
- explicit `null` values remain present;
- contract-required empty arrays remain present;
- Step arrays are ordered by validated `step_order`;
- unrecognized fields preserve `original_order`;
- issue arrays are ordered by source locator, code, and raw path;
- no runtime timestamp is emitted into canonical content.

Canonical serialization is an engineering representation rule, not semantic normalization.

## 9. Provenance and extensions

L2 preserves:

- source ID, SHA-256, and byte length;
- project and work code;
- parser profile and alias dictionary;
- inventory-selected and parsed Chapter spans;
- Step spans and Raw paths;
- Raw provenance JSON;
- unrecognized fields with original order and locators;
- raw Chapter summary and pressure-assessment values.

Unknown fields are never silently promoted into semantic observation fields.

For `KJV_GATE_B` input, formal Chapter, Step, and unrecognized-field spans are 1-based, inclusive logical-line spans relative to the reconstructed original source artifact. Concatenated-corpus line numbers may be preserved only as raw provenance or diagnostics and do not replace formal source-relative spans.

A Step span ends at the final logical line belonging to that Step, immediately before the next Step, next Chapter, recognized Chapter footer, or source end. A Chapter footer must not be absorbed into the final Step span.

Repeated unrecognized `Name: value` occurrences retain individual values, spans, and `original_order`. Non-field lines do not become unrecognized fields merely to increase provenance coverage.

## 10. Transform statuses

- `complete`: all required deterministic mechanical fields were produced, with no issue requiring another status;
- `partial`: deterministic output exists but one or more fields are empty, unparsed, gapped, or otherwise mechanically incomplete;
- `unresolved`: at least one field supports multiple legal mechanical results and no frozen rule selects one;
- `invalid_raw`: the required Raw contract or identity/order constraints are violated.

`complete` does not mean entity, action, state, or relationship interpretation is complete.

Chapter aggregation:

1. Chapter-level fatal error → `invalid_raw`.
2. Otherwise any invalid Step → Chapter `partial` while preserving valid Steps and invalid-Step issues.
3. Otherwise any unresolved Step → `unresolved`.
4. Otherwise any partial Step → `partial`.
5. Otherwise → `complete`.

## 11. Invariants

- **L2-INV-01 Lossless Provenance:** every L2 Step can be traced to source identity and locator.
- **L2-INV-02 No Semantic Invention:** absent or non-deterministic information is not added.
- **L2-INV-03 Order Preservation:** authoritative `step_order` is preserved.
- **L2-INV-04 Address Preservation:** Raw address is never changed through content interpretation.
- **L2-INV-05 Null Over Inference:** ambiguous parsed values remain null with issues.
- **L2-INV-06 Idempotence:** the same input and frozen versions produce byte-identical canonical L2.
- **L2-INV-07 Analysis Separation:** no six-chain, four-mirror, alignment, classification, or interpretation occurs in L2.

## 12. Freeze result

All deterministic contract blockers identified during the v0.2.1 compatibility review have been resolved by Domain Owner decisions. The parser-profile vocabulary now admits `KJV_GATE_B` without adding semantic L2 capability.

**READY_TO_FREEZE: YES**

## 3. Frozen Record-ID Recipe

# BRM L2 v0.2.1 Frozen Record-ID Recipe

## Step ID

```text
record_id = "sha256:" + SHA256(UTF8(RFC8785_JCS(raw_instance_identity)))
```

`raw_instance_identity` contains only:

- identity recipe name;
- L2 schema version;
- source ID;
- source SHA-256;
- source byte length;
- project ID;
- work code;
- book code;
- chapter;
- Chapter line start/end;
- Step line start/end;
- Step order.

Observation payload, generator self-check, raw provenance, unrecognized fields, issues, parsed source range, and semantic identity do not independently participate.

## Chapter ID

```text
chapter_record_id = "sha256:" + SHA256(UTF8(RFC8785_JCS(chapter_raw_instance_identity)))
```

The Chapter identity contains the corresponding source/project/work/chapter and Chapter locator fields. Child Step IDs do not participate.

`semantic_identity` is always `null` in v0.2.1.

## 4. Frozen Canonical-Serialization Rules

# BRM L2 v0.2.1 Frozen Canonical-Serialization Rules

1. Use RFC 8785 JSON Canonicalization Scheme.
2. Encode canonical bytes as UTF-8 without BOM.
3. Apply no extra Unicode normalization.
4. Canonicalization is representation-only, not semantic normalization.
5. Do not emit `undefined`, NaN, Infinity, or negative Infinity.
6. Preserve explicit nulls and required empty arrays.
7. Order Step records by validated ascending `step_order`.
8. Preserve unrecognized-field `original_order`.
9. Sort issue arrays deterministically by locator, code, then raw path.
10. Do not emit current timestamps into canonical payloads.
11. Use canonical compact JCS bytes for hashes.
12. Pretty publication JSON may use two spaces and one final newline, but it is not the hash representation.

## 5. TypeScript Contract

```ts
/** BRM L2 Observation Contract v0.2.1 — frozen contract only; no transformer implementation. */
export type L2ObservationSchemaVersion = "brm.l2.observation.v0.2.1";
export type L2TransformStatus = "complete" | "partial" | "unresolved" | "invalid_raw";
export type L2IssueSeverity = "information" | "warning" | "error";
export type L2IssueDisposition = "preserved" | "field_omitted" | "record_partial" | "record_unresolved" | "record_invalid";
export type L2IssueScope = "chapter" | "step" | "field" | "reference" | "normalization" | "identity";
export type L2Json = null | boolean | number | string | readonly L2Json[] | { readonly [key: string]: L2Json };

export interface L2SourceSpan { readonly line_start: number; readonly line_end: number; }
export interface L2RawEvidenceIdentity { readonly source_id: string; readonly sha256: string; readonly byte_length: number; }
export interface L2ParserProfile {
  readonly family: "FP01_LEGACY" | "V05" | "KJV_GATE_B";
  readonly version: 1;
  readonly ordinal_mode: "CANONICAL" | "PROJECT_LOCAL";
  readonly book_aliases: Readonly<Record<string, string>>;
}
export interface L2ChapterAddress { readonly work_code: string; readonly book_code: string; readonly chapter: number; }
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
export interface L2StepIdentity { readonly record_id: `sha256:${string}`; readonly raw_instance_identity: L2StepRawInstanceIdentity; readonly semantic_identity: null; }
export interface L2ChapterIdentity { readonly chapter_record_id: `sha256:${string}`; readonly raw_instance_identity: L2ChapterRawInstanceIdentity; readonly semantic_identity: null; }
export interface L2UnrecognizedField { readonly name: string; readonly value: string; readonly source_span: L2SourceSpan | null; readonly original_order: number; }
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
export interface L2StepSourceLocator { readonly source_id: string; readonly source_sha256: string; readonly parsed_step_span: L2SourceSpan; readonly raw_path: string; }
export interface L2StepAddress { readonly chapter: L2ChapterAddress; readonly source_range_raw: string; readonly source_range_parsed: L2ParsedSourceRange | null; }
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
export interface L2StepQualityMetadata { readonly generator_self_check_raw: string; }
export interface L2StepExtensions { readonly raw_provenance: L2Json; readonly raw_extensions: L2Json; readonly unrecognized_fields: readonly L2UnrecognizedField[]; }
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
export interface L2StepTransform { readonly status: L2TransformStatus; readonly issues: readonly L2TransformIssue[]; }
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
  readonly transformer: { readonly name: "BRM_RAW_FINGERPRINT_TO_L2"; readonly version: string; };
  readonly ruleset: { readonly name: "BRM_L2_OBSERVATION_NORMALIZATION"; readonly version: string; };
  readonly input_contract: { readonly name: "NormalizedFingerprintChapter"; readonly version: 1; };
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
export type L2IssueCode =
  | "L2_SOURCE_ID_MISSING" | "L2_SOURCE_SHA256_INVALID" | "L2_SOURCE_BYTE_LENGTH_INVALID" | "L2_SOURCE_IDENTITY_MISMATCH"
  | "L2_PROJECT_ID_MISSING" | "L2_WORK_CODE_MISSING" | "L2_BOOK_CODE_INVALID" | "L2_CHAPTER_INVALID"
  | "L2_CHAPTER_SPAN_INVALID" | "L2_INVENTORY_SPAN_INVALID" | "L2_STEP_SPAN_INVALID" | "L2_STEP_LABEL_MISSING"
  | "L2_STEP_ORDER_INVALID" | "L2_STEP_ORDER_DUPLICATE" | "L2_STEP_ORDER_GAP" | "L2_STEP_ARRAY_ORDER_MISMATCH"
  | "L2_SOURCE_RANGE_MISSING" | "L2_SOURCE_RANGE_PARSE_FAILED" | "L2_SOURCE_RANGE_AMBIGUOUS"
  | "L2_SOURCE_RANGE_CHAPTER_MISMATCH" | "L2_SOURCE_RANGE_CROSS_CHAPTER" | "L2_OBSERVATION_FIELD_MISSING"
  | "L2_OBSERVATION_FIELD_INVALID" | "L2_OBSERVATION_FIELD_EMPTY" | "L2_GENERATOR_SELF_CHECK_MISSING"
  | "L2_RAW_PROVENANCE_INVALID" | "L2_UNRECOGNIZED_FIELD_INVALID" | "L2_RAW_REFERENCE_BROKEN"
  | "L2_NORMALIZATION_UNKNOWN_VALUE" | "L2_RECORD_ID_INPUT_INVALID" | "L2_RECORD_ID_COLLISION"
  | "L2_SEMANTIC_IDENTITY_NOT_FROZEN";
```

## 6. JSON Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://brm.local/schema/l2-observation-v0.2.1.schema.json",
  "title": "BRM L2 Observation Contract v0.2.1",
  "type": "object",
  "additionalProperties": false,
  "required": [
    "schema_version",
    "identity",
    "provenance",
    "address",
    "steps",
    "extensions",
    "transform"
  ],
  "properties": {
    "schema_version": {
      "const": "brm.l2.observation.v0.2.1"
    },
    "identity": {
      "$ref": "#/$defs/chapterIdentity"
    },
    "provenance": {
      "$ref": "#/$defs/chapterProvenance"
    },
    "address": {
      "$ref": "#/$defs/chapterAddress"
    },
    "steps": {
      "type": "array",
      "items": {
        "$ref": "#/$defs/stepObservation"
      }
    },
    "extensions": {
      "$ref": "#/$defs/chapterExtensions"
    },
    "transform": {
      "$ref": "#/$defs/chapterTransform"
    }
  },
  "$defs": {
    "sha256": {
      "type": "string",
      "pattern": "^[0-9a-f]{64}$"
    },
    "recordId": {
      "type": "string",
      "pattern": "^sha256:[0-9a-f]{64}$"
    },
    "nonEmpty": {
      "type": "string",
      "minLength": 1,
      "pattern": "\\S"
    },
    "positive": {
      "type": "integer",
      "minimum": 1
    },
    "span": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "line_start",
        "line_end"
      ],
      "properties": {
        "line_start": {
          "$ref": "#/$defs/positive"
        },
        "line_end": {
          "$ref": "#/$defs/positive"
        }
      }
    },
    "chapterAddress": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "work_code",
        "book_code",
        "chapter"
      ],
      "properties": {
        "work_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "book_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "chapter": {
          "$ref": "#/$defs/positive"
        }
      }
    },
    "rawSource": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "source_id",
        "sha256",
        "byte_length"
      ],
      "properties": {
        "source_id": {
          "$ref": "#/$defs/nonEmpty"
        },
        "sha256": {
          "$ref": "#/$defs/sha256"
        },
        "byte_length": {
          "type": "integer",
          "minimum": 0
        }
      }
    },
    "parserProfile": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "family",
        "version",
        "ordinal_mode",
        "book_aliases"
      ],
      "properties": {
        "family": {
          "enum": [
            "FP01_LEGACY",
            "V05",
            "KJV_GATE_B"
          ]
        },
        "version": {
          "const": 1
        },
        "ordinal_mode": {
          "enum": [
            "CANONICAL",
            "PROJECT_LOCAL"
          ]
        },
        "book_aliases": {
          "type": "object",
          "additionalProperties": {
            "type": "string"
          }
        }
      }
    },
    "parsedRange": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "book_code",
        "start_chapter",
        "start_verse",
        "end_chapter",
        "end_verse",
        "canonical_label"
      ],
      "properties": {
        "book_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "start_chapter": {
          "$ref": "#/$defs/positive"
        },
        "start_verse": {
          "$ref": "#/$defs/positive"
        },
        "end_chapter": {
          "$ref": "#/$defs/positive"
        },
        "end_verse": {
          "$ref": "#/$defs/positive"
        },
        "canonical_label": {
          "$ref": "#/$defs/nonEmpty"
        }
      }
    },
    "stepRawIdentity": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "identity_recipe",
        "schema_version",
        "source_id",
        "source_sha256",
        "source_byte_length",
        "project_id",
        "work_code",
        "book_code",
        "chapter",
        "chapter_line_start",
        "chapter_line_end",
        "step_line_start",
        "step_line_end",
        "step_order"
      ],
      "properties": {
        "identity_recipe": {
          "const": "brm.l2.observation.step-record-id.v1"
        },
        "schema_version": {
          "const": "brm.l2.observation.v0.2.1"
        },
        "source_id": {
          "$ref": "#/$defs/nonEmpty"
        },
        "source_sha256": {
          "$ref": "#/$defs/sha256"
        },
        "source_byte_length": {
          "type": "integer",
          "minimum": 0
        },
        "project_id": {
          "$ref": "#/$defs/nonEmpty"
        },
        "work_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "book_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "chapter": {
          "$ref": "#/$defs/positive"
        },
        "chapter_line_start": {
          "$ref": "#/$defs/positive"
        },
        "chapter_line_end": {
          "$ref": "#/$defs/positive"
        },
        "step_line_start": {
          "$ref": "#/$defs/positive"
        },
        "step_line_end": {
          "$ref": "#/$defs/positive"
        },
        "step_order": {
          "$ref": "#/$defs/positive"
        }
      }
    },
    "chapterRawIdentity": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "identity_recipe",
        "schema_version",
        "source_id",
        "source_sha256",
        "source_byte_length",
        "project_id",
        "work_code",
        "book_code",
        "chapter",
        "chapter_line_start",
        "chapter_line_end"
      ],
      "properties": {
        "identity_recipe": {
          "const": "brm.l2.observation.chapter-record-id.v1"
        },
        "schema_version": {
          "const": "brm.l2.observation.v0.2.1"
        },
        "source_id": {
          "$ref": "#/$defs/nonEmpty"
        },
        "source_sha256": {
          "$ref": "#/$defs/sha256"
        },
        "source_byte_length": {
          "type": "integer",
          "minimum": 0
        },
        "project_id": {
          "$ref": "#/$defs/nonEmpty"
        },
        "work_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "book_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "chapter": {
          "$ref": "#/$defs/positive"
        },
        "chapter_line_start": {
          "$ref": "#/$defs/positive"
        },
        "chapter_line_end": {
          "$ref": "#/$defs/positive"
        }
      }
    },
    "chapterIdentity": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "chapter_record_id",
        "raw_instance_identity",
        "semantic_identity"
      ],
      "properties": {
        "chapter_record_id": {
          "$ref": "#/$defs/recordId"
        },
        "raw_instance_identity": {
          "$ref": "#/$defs/chapterRawIdentity"
        },
        "semantic_identity": {
          "type": "null"
        }
      }
    },
    "stepIdentity": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "record_id",
        "raw_instance_identity",
        "semantic_identity"
      ],
      "properties": {
        "record_id": {
          "$ref": "#/$defs/recordId"
        },
        "raw_instance_identity": {
          "$ref": "#/$defs/stepRawIdentity"
        },
        "semantic_identity": {
          "type": "null"
        }
      }
    },
    "unrecognized": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "name",
        "value",
        "source_span",
        "original_order"
      ],
      "properties": {
        "name": {
          "type": "string"
        },
        "value": {
          "type": "string"
        },
        "source_span": {
          "oneOf": [
            {
              "$ref": "#/$defs/span"
            },
            {
              "type": "null"
            }
          ]
        },
        "original_order": {
          "type": "integer",
          "minimum": 0
        }
      }
    },
    "chapterProvenance": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "project_id",
        "work_code",
        "source",
        "parser_profile",
        "inventory_selected_span",
        "parsed_chapter_span",
        "raw_provenance",
        "unrecognized_fields"
      ],
      "properties": {
        "project_id": {
          "$ref": "#/$defs/nonEmpty"
        },
        "work_code": {
          "$ref": "#/$defs/nonEmpty"
        },
        "source": {
          "$ref": "#/$defs/rawSource"
        },
        "parser_profile": {
          "$ref": "#/$defs/parserProfile"
        },
        "inventory_selected_span": {
          "$ref": "#/$defs/span"
        },
        "parsed_chapter_span": {
          "$ref": "#/$defs/span"
        },
        "raw_provenance": {},
        "unrecognized_fields": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/unrecognized"
          }
        }
      }
    },
    "issue": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "code",
        "severity",
        "scope",
        "disposition",
        "raw_path",
        "source_locator",
        "raw_value",
        "message"
      ],
      "properties": {
        "code": {
          "type": "string",
          "pattern": "^L2_[A-Z0-9_]+$"
        },
        "severity": {
          "enum": [
            "information",
            "warning",
            "error"
          ]
        },
        "scope": {
          "enum": [
            "chapter",
            "step",
            "field",
            "reference",
            "normalization",
            "identity"
          ]
        },
        "disposition": {
          "enum": [
            "preserved",
            "field_omitted",
            "record_partial",
            "record_unresolved",
            "record_invalid"
          ]
        },
        "raw_path": {
          "type": [
            "string",
            "null"
          ]
        },
        "source_locator": {
          "oneOf": [
            {
              "$ref": "#/$defs/span"
            },
            {
              "type": "null"
            }
          ]
        },
        "raw_value": {},
        "message": {
          "type": "string"
        }
      }
    },
    "stepObservation": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "identity",
        "address",
        "source_locator",
        "observation",
        "quality",
        "extensions",
        "transform"
      ],
      "properties": {
        "identity": {
          "$ref": "#/$defs/stepIdentity"
        },
        "address": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "chapter",
            "source_range_raw",
            "source_range_parsed"
          ],
          "properties": {
            "chapter": {
              "$ref": "#/$defs/chapterAddress"
            },
            "source_range_raw": {
              "type": "string"
            },
            "source_range_parsed": {
              "oneOf": [
                {
                  "$ref": "#/$defs/parsedRange"
                },
                {
                  "type": "null"
                }
              ]
            }
          }
        },
        "source_locator": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "source_id",
            "source_sha256",
            "parsed_step_span",
            "raw_path"
          ],
          "properties": {
            "source_id": {
              "$ref": "#/$defs/nonEmpty"
            },
            "source_sha256": {
              "$ref": "#/$defs/sha256"
            },
            "parsed_step_span": {
              "$ref": "#/$defs/span"
            },
            "raw_path": {
              "$ref": "#/$defs/nonEmpty"
            }
          }
        },
        "observation": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "step_label",
            "step_order",
            "source_summary_raw",
            "actor_observation_raw",
            "action_observation_raw",
            "target_observation_raw",
            "resulting_state_observation_raw",
            "relation_order_observation_raw"
          ],
          "properties": {
            "step_label": {
              "type": "string"
            },
            "step_order": {
              "$ref": "#/$defs/positive"
            },
            "source_summary_raw": {
              "type": "string"
            },
            "actor_observation_raw": {
              "type": "string"
            },
            "action_observation_raw": {
              "type": "string"
            },
            "target_observation_raw": {
              "type": "string"
            },
            "resulting_state_observation_raw": {
              "type": "string"
            },
            "relation_order_observation_raw": {
              "type": "string"
            }
          }
        },
        "quality": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "generator_self_check_raw"
          ],
          "properties": {
            "generator_self_check_raw": {
              "type": "string"
            }
          }
        },
        "extensions": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "raw_provenance",
            "raw_extensions",
            "unrecognized_fields"
          ],
          "properties": {
            "raw_provenance": {},
            "raw_extensions": {},
            "unrecognized_fields": {
              "type": "array",
              "items": {
                "$ref": "#/$defs/unrecognized"
              }
            }
          }
        },
        "transform": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "status",
            "issues"
          ],
          "properties": {
            "status": {
              "enum": [
                "complete",
                "partial",
                "unresolved",
                "invalid_raw"
              ]
            },
            "issues": {
              "type": "array",
              "items": {
                "$ref": "#/$defs/issue"
              }
            }
          }
        }
      }
    },
    "chapterExtensions": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "normalized_chapter_status",
        "chapter_summary_raw",
        "pressure_assessment_raw",
        "raw_provenance"
      ],
      "properties": {
        "normalized_chapter_status": {
          "const": "COMPLETED"
        },
        "chapter_summary_raw": {
          "type": "string"
        },
        "pressure_assessment_raw": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "multi_action_pressure",
            "multi_participant_pressure",
            "granularity_pressure"
          ],
          "properties": {
            "multi_action_pressure": {
              "const": "NOT_ASSESSED"
            },
            "multi_participant_pressure": {
              "const": "NOT_ASSESSED"
            },
            "granularity_pressure": {
              "const": "NOT_ASSESSED"
            }
          }
        },
        "raw_provenance": {}
      }
    },
    "chapterTransform": {
      "type": "object",
      "additionalProperties": false,
      "required": [
        "status",
        "issues",
        "transformer",
        "ruleset",
        "input_contract"
      ],
      "properties": {
        "status": {
          "enum": [
            "complete",
            "partial",
            "unresolved",
            "invalid_raw"
          ]
        },
        "issues": {
          "type": "array",
          "items": {
            "$ref": "#/$defs/issue"
          }
        },
        "transformer": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "name",
            "version"
          ],
          "properties": {
            "name": {
              "const": "BRM_RAW_FINGERPRINT_TO_L2"
            },
            "version": {
              "type": "string"
            }
          }
        },
        "ruleset": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "name",
            "version"
          ],
          "properties": {
            "name": {
              "const": "BRM_L2_OBSERVATION_NORMALIZATION"
            },
            "version": {
              "type": "string"
            }
          }
        },
        "input_contract": {
          "type": "object",
          "additionalProperties": false,
          "required": [
            "name",
            "version"
          ],
          "properties": {
            "name": {
              "const": "NormalizedFingerprintChapter"
            },
            "version": {
              "const": 1
            }
          }
        }
      }
    }
  }
}
```

## 7. Issue-Code Registry

# BRM L2 v0.2.1 Issue-Code Registry

| Code | Default result |
|---|---|
| `L2_SOURCE_ID_MISSING` | invalid_raw |
| `L2_SOURCE_SHA256_INVALID` | invalid_raw |
| `L2_SOURCE_BYTE_LENGTH_INVALID` | invalid_raw |
| `L2_SOURCE_IDENTITY_MISMATCH` | invalid_raw |
| `L2_PROJECT_ID_MISSING` | invalid_raw |
| `L2_WORK_CODE_MISSING` | invalid_raw |
| `L2_BOOK_CODE_INVALID` | invalid_raw |
| `L2_CHAPTER_INVALID` | invalid_raw |
| `L2_CHAPTER_SPAN_INVALID` | invalid_raw |
| `L2_INVENTORY_SPAN_INVALID` | invalid_raw |
| `L2_STEP_SPAN_INVALID` | invalid_raw |
| `L2_STEP_LABEL_MISSING` | invalid_raw |
| `L2_STEP_ORDER_INVALID` | invalid_raw |
| `L2_STEP_ORDER_DUPLICATE` | invalid_raw |
| `L2_STEP_ORDER_GAP` | warning + partial |
| `L2_STEP_ARRAY_ORDER_MISMATCH` | warning; canonicalize by step_order |
| `L2_SOURCE_RANGE_MISSING` | invalid_raw |
| `L2_SOURCE_RANGE_PARSE_FAILED` | partial |
| `L2_SOURCE_RANGE_AMBIGUOUS` | unresolved |
| `L2_SOURCE_RANGE_CHAPTER_MISMATCH` | partial |
| `L2_SOURCE_RANGE_CROSS_CHAPTER` | information; preserve |
| `L2_OBSERVATION_FIELD_MISSING` | invalid_raw |
| `L2_OBSERVATION_FIELD_INVALID` | invalid_raw |
| `L2_OBSERVATION_FIELD_EMPTY` | warning + partial |
| `L2_GENERATOR_SELF_CHECK_MISSING` | invalid_raw |
| `L2_RAW_PROVENANCE_INVALID` | invalid_raw |
| `L2_UNRECOGNIZED_FIELD_INVALID` | partial |
| `L2_RAW_REFERENCE_BROKEN` | partial or invalid_raw according to required locator loss |
| `L2_NORMALIZATION_UNKNOWN_VALUE` | unresolved |
| `L2_RECORD_ID_INPUT_INVALID` | invalid_raw |
| `L2_RECORD_ID_COLLISION` | invalid_raw |
| `L2_SEMANTIC_IDENTITY_NOT_FROZEN` | information only |

Issue messages are human diagnostics, not stable identity or test-contract values.

## 8. Golden-Test Specification

# BRM L2 v0.2.1 Golden-Test Specification

## GT-01 Simple complete Step
Valid single Step; expect complete status, parsed range, byte-preserved strings, null semantic identity.

## GT-02 Multiple ordered Steps
Three contiguous Step orders; expect ascending output and stable IDs.

## GT-03 Transport array differs from authoritative order
Input array `S02,S01,S03`, orders `2,1,3`; expect `S01,S02,S03` and array-order warning.

## GT-04 Multiple actors/actions in text
Expect exact raw strings and no entity/action structures.

## GT-05 Resulting state without before
Expect raw resulting-state text only; no transition.

## GT-06 Relation/order text
Expect exact preservation; no relationship graph.

## GT-07 Source-range parse failure
Expect raw range, parsed null, `partial`, and `L2_SOURCE_RANGE_PARSE_FAILED`.

## GT-08 Ambiguous source range
Expect raw range, parsed null, `unresolved`, and no best guess.

## GT-09 Invalid Raw order
Duplicate or invalid order; expect `invalid_raw` and precise issue.

## GT-10 Gapped order and empty observation
Orders `1,2,4` plus one present-empty required observation; preserve order and empty string, emit both warnings, status partial.

## Shared assertions

- provenance and locators preserved;
- authoritative order preserved;
- observation strings preserved exactly;
- no semantic invention;
- `semantic_identity` null;
- RFC 8785 canonical bytes stable;
- record IDs stable for identical raw-instance identity;
- changing excluded payload fields alone does not change record ID when source identity and locator identity are held fixed in a synthetic identity-unit test;
- changing source SHA or locator changes record ID;
- repeated transform is byte-identical;
- no entity, action, state-transition, relation-transition, six-chain, four-mirror, alignment, or direction fields.

## 9. Implementation Plan

# BRM L2 v0.2.1 Implementation Plan

No production transformer is implemented by this artifact set.

## Phase 1 — Contract publication
1. Place the frozen Markdown, JSON Schema, and TypeScript contract under an architecture/core contract path.
2. Record file identities and contract version.
3. Add a contract-consistency test comparing JSON Schema and TypeScript-owned enums/constants.

## Phase 2 — Pure Core validator
1. Validate `NormalizedFingerprintChapter` input shape.
2. Validate source identity, spans, address, observation presence/types, and Step order.
3. Return typed issues without mutation.
4. Add unit tests for every issue code.

## Phase 3 — RFC 8785 and identity
1. Add or select a reviewed RFC 8785 implementation.
2. Implement Step and Chapter raw-instance identity builders.
3. Implement SHA-256 IDs.
4. Add official canonicalization vectors and identity golden tests.

## Phase 4 — Pure deterministic transformer
1. Build Chapter Envelope.
2. Map all raw observation strings directly.
3. Parse source ranges with the frozen repository parser.
4. Canonicalize output Step array by validated `step_order`.
5. Aggregate statuses.
6. Do not add any L3 capability.

## Phase 5 — Golden fixtures
Implement the ten frozen fixtures and byte-identical expected JSON outputs.

## Phase 6 — Repository integration
1. Add a read-only CLI or test harness first.
2. Do not write to native Fingerprint assets.
3. Validate real prepared projects in read-only mode.
4. Report complete/partial/unresolved/invalid counts and issue locators.

## Acceptance gates
- JSON Schema validation;
- strict TypeScript;
- RFC 8785 vectors;
- identity stability and sensitivity tests;
- all Golden Tests;
- idempotent byte output;
- no semantic fields in schema or output;
- no mutation of Raw, native Fingerprint, Scripture, History, or Research.

## 10. Domain Constraints

以下内容从领域方法文档中仅提炼与工程 contract 直接相关的边界，不把六链、四镜或经文研究模型写入 L2 schema。

- **地址先于解释：** 先固定来源、章节、经节范围和 locator，再处理任何观察表达；不得依据内容解释改写 Raw 地址。
- **观察先于结论：** L2 只保存 Raw 已记录的观察字符串和机械派生值，不写入研究结论。
- **保持原序：** `step_order` 是权威机械顺序；不得根据叙事理解、关键词或后续分析重排。
- **没有证据不补：** 缺失字段、空字符串和无法解析的数据必须按冻结 issue/status 规则处理，不补造实体、动作、状态或关系。
- **不以关键词相似代替结构证据：** L2 不因词语相似建立 entity、action、alignment 或关系映射。
- **允许证据不足和 unresolved：** 存在多个合法机械解析时保留 Raw、输出 `null` 并标记 `unresolved`。
- **不将解释预写成观察事实：** 六链、四镜、alignment、方向判断和其他解释性结构均留给 L3 及后续层。

## 11. 一致性检查报告

- [x] Markdown contract 与 TypeScript schema version 一致：通过
- [x] TypeScript 与 JSON Schema 顶层字段一致：通过
- [x] Record-ID recipe 与 identity schema 一致：通过
- [x] Canonical serialization 与 ID recipe 一致：通过
- [x] Issue Registry 覆盖 contract 使用的核心 issue codes：通过
- [x] Golden Tests 与 frozen status rules 一致：通过（GT-03 使用“array-order warning”描述同一冻结行为，未改变 machine-stable issue registry）
- [x] Implementation Plan 未引入 L3 能力：通过
- [x] READY_TO_FREEZE: YES 保持不变：通过
- [x] JSON Schema 为合法 JSON，完整嵌入并同步升级 `$id` 与全部 `schema_version` const 至 v0.2.1。
- [x] TypeScript 与 JSON Schema 的 parser-profile family 均包含 `FP01_LEGACY`、`V05`、`KJV_GATE_B`。
- [x] v0.2.1 只扩展 parser provenance vocabulary；L2 observation semantics、Record-ID recipe、status rules 与 L2/L3 边界未改变。
- [x] 未发现需要 `REQUIRES DOMAIN OWNER DECISION` 的新语义冲突。
- [x] JSON Schema 中 `line_start <= line_end`、JavaScript safe-integer 上限、issue/status 组合等跨字段约束仍需由实现期 validator 执行；这属于已冻结 contract 的执行机制，不改变 schema 语义。
