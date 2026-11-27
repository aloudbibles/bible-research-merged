# BRM Alignment Evidence Interface v0.1 Review Candidate

**状态：DRAFT / PRE-FREEZE**  
**建议 Schema：`brm.alignment.evidence.v0.1`**  
**位置：L3 Relational Semantic Extraction 与 Direction / Chain Comparison 之间**  
**性质：Evidence selection and comparison interface，不是 direction judgment 本身。**

---

## 0. 目的

Alignment Evidence Interface（AEI）只解决一个问题：

> **在地址与问题已经固定以后，怎样把可追溯的 L2/L3 evidence 按原序交给 Direction / Chain Comparison，而不在接口层提前得出方向结论？**

AEI 不负责证明六链、四镜或 correspondence。它负责把底层 evidence 转换成稳定、可检查、可比较的 evidence package。

核心边界：

```text
L2 Evidence Preservation
        ↓
L3 Relational Semantic Extraction
        ↓
Alignment Evidence Interface
        ↓
Direction / Chain Comparison
        ↓
Higher-layer Correspondence
```

---

## 1. 总原则

1. **Address before evidence selection.**
2. **Question before relevance judgment.**
3. **Evidence before direction.**
4. **Selection may filter; it may not rewrite.**
5. **Original order is authoritative.**
6. **Counterevidence is first-class evidence.**
7. **Ambiguity remains ambiguity.**
8. **Insufficient evidence is a valid result.**
9. **Vocabulary similarity is not structural alignment.**
10. **The interface must not protect a model from contrary evidence.**

最短中文：

> **先固定地址和问题，再选择证据；可以暂不选入，不可以删除、重排、补写或把解释改写成事实。**

---

## 2. 职责边界

### 2.1 AEI 负责

- 接收已经通过准入的 L2/L3 package；
- 接收外部固定的 alignment address；
- 接收外部固定的 question；
- 建立与当前问题有关的 evidence candidates；
- 建立当前问题下暂不相关的 evidence exclusions；
- 保持 Chapter / Step / evidence 原序；
- 暴露 actor、action、target、state change、relation change；
- 保留 ReferenceResolution / Hotspot / contradiction / UNKNOWN 状态；
- 显式保存 counterevidence；
- 输出供下一层比较的 ordered evidence package。

### 2.2 AEI 不负责

- 生成 L2 observation；
- 重新解析或修复 L2 identity；
- 新建 L3 Trait；
- 修改 L3 Trait value；
- 自行解决 L3 Hotspot；
- 六链归类；
- 正向/反向方向判定；
- 四镜选择；
- 镜像地址计算；
- Genesis / John / Revelation correspondence；
- Story Function；
- Chapter Theme；
- 为了完成结构而补充不存在的 evidence。

---

## 3. 固定地址契约

地址必须在 evidence selection 之前固定。

```yaml
AlignmentAddress:
  alignment_address_id: string
  address_type: CHAPTER | CHAPTER_RANGE | PASSAGE | MAPPED_POSITION
  canonical_address: string
  source_rule_id: string | null
  source_rule_version: string | null
  fixed_before_evidence_scan: true
  notes: string[]
```

规则：

- AEI 不得因为某一节“特别像”而改变地址；
- 若地址来自外部 mapping rule，AEI 只记录 rule provenance，不重新证明 mapping；
- 地址非法或未固定时，不得开始 relevance selection。

---

## 4. 固定问题契约

```yaml
AlignmentQuestion:
  question_id: string
  question_text: string
  question_domain: SOURCE | CONNECTION | OBEDIENCE | SELF_GIVING | LIFE_OUTCOME | OWNERSHIP | CUSTOM
  question_scope: string
  fixed_before_evidence_scan: true
  allowed_observation_dimensions: string[]
  prohibited_expansions: string[]
  notes: string[]
```

`question_domain` 是 selection scope，不是最终 direction conclusion。

例如：

```yaml
question_domain: OBEDIENCE
question_text: 谁决定怎样行动？
```

并不表示该 passage 已经被判定为“顺服链”。

---

## 5. 输入契约

```yaml
AlignmentEvidenceInput:
  interface_version: brm.alignment.evidence.v0.1
  alignment_address: AlignmentAddress
  fixed_question: AlignmentQuestion
  l2_packages: L2ChapterEnvelope[]
  l3_packages: L3RelationalPackage[]
  higher_layer_context: null
```

### 5.1 输入准入

必须确认：

- L2 identity 可追溯；
- Chapter / Step order 可追溯；
- source_range 可追溯；
- L3 package admission 不是 REJECTED；
- relational trait IDs 可解析；
- ReferenceResolution / Hotspot references 可解析；
- alignment address 已固定；
- question 已固定。

AEI 不以“模型能理解”替代任何输入完整性要求。

---

## 6. Alignment Evidence Unit

AEI 的最小比较单位不是关键词，而是结构证据单元：

```text
Actor → Action → Target → State Change → Relation Change
```

```yaml
AlignmentEvidenceUnit:
  evidence_unit_id: string
  alignment_address_id: string
  question_id: string

  source_chapter_record_id: string
  source_l2_record_ids: string[]
  source_range: string
  chapter_order: integer
  step_orders: integer[]
  evidence_order: integer

  actor_refs: string[]
  action_observation: string | null
  target_refs: string[]
  target_observation: string | null
  state_before: string | null
  state_after: string | null
  state_change_observation: string | null
  relation_before: string | null
  relation_after: string | null
  relation_change_observation: string | null

  l3_trait_ids: string[]
  reference_resolution_ids: string[]
  hotspot_ids: string[]
  contradiction_ids: string[]
  unknown_assessment_ids: string[]

  evidence_status: DIRECT | DERIVED_FROM_L3 | MIXED | AMBIGUOUS | INSUFFICIENT
  relevance_status: INCLUDED | EXCLUDED_CURRENT_QUESTION | COUNTEREVIDENCE | BLOCKED
  relevance_reason_codes: string[]
  evidence_refs: string[]
  notes: string[]
```

### 6.1 Evidence Unit 不允许做的事

不得：

- 编造缺失 actor；
- 把 ambiguous referent 静默选成一个 actor；
- 把多个 Step 重新排序后拼成“更漂亮”的 action chain；
- 把 SourceEvaluation 当作 actor motive；
- 把 trajectory polarity 当成 direction conclusion；
- 根据 question_domain 改写 L3 Trait。

---

## 7. Evidence Candidate Selection

每个证据先回答：

> **它是否实际参与当前固定问题？**

而不是：

> **它是否支持我们希望得到的结构？**

```yaml
EvidenceRelevanceAssessment:
  assessment_id: string
  evidence_unit_id: string
  question_id: string
  status: INCLUDED | EXCLUDED_CURRENT_QUESTION | COUNTEREVIDENCE | BLOCKED
  reason_code: DIRECTLY_ADDRESSES_QUESTION | STRUCTURALLY_RELEVANT | RELATION_CHANGE_RELEVANT | STATE_CHANGE_RELEVANT | SOURCE_RELATION_RELEVANT | OWNERSHIP_RELEVANT | ENTRUSTMENT_RELEVANT | AUTHORITY_RELEVANT | OUTCOME_RELEVANT | CURRENTLY_OUT_OF_SCOPE | MATERIAL_AMBIGUITY | CONTRARY_TO_CANDIDATE_PATTERN | INSUFFICIENT_EVIDENCE | OTHER
  reasoning_note: string
  evidence_refs: string[]
```

### 7.1 INCLUDED

证据直接参与当前固定问题。

### 7.2 EXCLUDED_CURRENT_QUESTION

证据存在且保留，但暂不参与当前问题的比较。

它不是：

```text
deleted
irrelevant forever
false
noise by definition
```

### 7.3 COUNTEREVIDENCE

只要 evidence 直接反对当前候选结构或 direction hypothesis，就必须显式标记为 `COUNTEREVIDENCE`，不得通过 exclusion 移除。

### 7.4 BLOCKED

材料性 ambiguity 阻止安全使用该 evidence 时标记 `BLOCKED`。

局部 BLOCKED 不阻断无关证据继续处理。

---

## 8. 原序保护

AEI 的 selection 可以形成子序列，但不能形成新顺序。

允许：

```text
Raw:      A → B → C → D → E
Selected: A → C → E
```

禁止：

```text
E → A → C
C → A → E
```

除非下一层明确执行一个独立、可追溯的 mapping operation，且该 operation 不伪装成原经文顺序。

```yaml
EvidenceOrderAssertion:
  original_order_preserved: boolean
  selected_subsequence_valid: boolean
  reordered_for_semantic_convenience: boolean
  violations: string[]
```

若 `reordered_for_semantic_convenience = true`：

```text
AEI_STATUS = FAIL
```

---

## 9. 连续性检查

当 selection 跳过中间 evidence 时，必须检查以下四项：

1. Action continuity；
2. Target continuity；
3. State continuity；
4. Relation continuity。

```yaml
ContinuityAssessment:
  continuity_id: string
  from_evidence_unit_id: string
  to_evidence_unit_id: string
  omitted_evidence_unit_ids: string[]
  action_continuity: PRESERVED | BROKEN | UNKNOWN
  target_continuity: PRESERVED | BROKEN | UNKNOWN
  state_continuity: PRESERVED | BROKEN | UNKNOWN
  relation_continuity: PRESERVED | BROKEN | UNKNOWN
  omission_safe_for_current_question: boolean
  evidence_refs: string[]
  reasoning_note: string
```

只要任何关键 continuity 被破坏，省略就不能被视为安全压缩。

---

## 10. Counterevidence Gate

```yaml
CounterevidenceRecord:
  counterevidence_id: string
  question_id: string
  evidence_unit_ids: string[]
  candidate_pattern_id: string | null
  contradiction_type: DIRECT_NEGATION | OPPOSITE_RELATION_CHANGE | DIFFERENT_ACTOR_TARGET_STRUCTURE | DIFFERENT_STATE_TRANSITION | ORDER_CONFLICT | OWNERSHIP_CONFLICT | SOURCE_CONFLICT | OTHER
  materiality: LOW | MATERIAL | STRUCTURE_CHANGING
  blocks_direction_judgment: boolean
  evidence_refs: string[]
  notes: string[]
```

规则：

- 反证不得被 `EXCLUDED_CURRENT_QUESTION` 吸收；
- 如果反证会改变 action-chain comparison，必须进入下一层；
- AEI 不负责“解释掉”反证；
- 是否最终推翻 direction hypothesis，由 Direction / Chain Comparison 决定。

---

## 11. Ambiguity Propagation

AEI 不重新解决 L3 已保留的材料性歧义。

```text
L3 MATERIAL_AMBIGUITY
        ↓
AEI BLOCKED evidence unit or ambiguous field
        ↓
Direction layer receives ambiguity explicitly
```

若一个 evidence unit 只有部分字段被 Hotspot 阻断，可以保留不依赖歧义的部分，但必须记录 dependency。

---

## 12. Evidence Bundle

一个固定问题的最终接口包：

```yaml
AlignmentEvidenceBundle:
  bundle_id: string
  interface_version: brm.alignment.evidence.v0.1
  alignment_address: AlignmentAddress
  fixed_question: AlignmentQuestion

  included_evidence_units: AlignmentEvidenceUnit[]
  excluded_evidence_units: AlignmentEvidenceUnit[]
  counterevidence_units: AlignmentEvidenceUnit[]
  blocked_evidence_units: AlignmentEvidenceUnit[]

  relevance_assessments: EvidenceRelevanceAssessment[]
  continuity_assessments: ContinuityAssessment[]
  counterevidence_records: CounterevidenceRecord[]
  unresolved_dependencies: string[]

  ordered_comparison_sequence: string[]
  evidence_coverage: EvidenceCoverage
  validation_log: AlignmentValidationIssue[]
  execution_summary: AlignmentEvidenceSummary
```

`ordered_comparison_sequence` 只能引用 `included_evidence_units` 与必须进入比较的 `counterevidence_units`，并且必须保持底层原序。

---

## 13. Evidence Coverage

Coverage 只描述当前固定问题的 evidence 状况，不判断方向。

```yaml
EvidenceCoverage:
  selected_count: integer
  counterevidence_count: integer
  blocked_count: integer
  excluded_current_question_count: integer
  has_material_counterevidence: boolean
  has_structure_changing_ambiguity: boolean
  coverage_status: SUFFICIENT_FOR_COMPARISON | PARTIAL | INSUFFICIENT
```

`SUFFICIENT_FOR_COMPARISON` 只表示可以交给下一层进行比较，不表示已经支持任何方向。

---

## 14. Interface Summary

```yaml
AlignmentEvidenceSummary:
  address: string
  question_id: string
  total_evidence_units_seen: integer
  included: integer
  excluded_current_question: integer
  counterevidence: integer
  blocked: integer
  continuity_failures: integer
  material_counterevidence: integer
  structure_changing_ambiguities: integer
  final_status: READY_FOR_COMPARISON | READY_WITH_REVIEW_ITEMS | INSUFFICIENT_EVIDENCE | FAIL
```

---

## 15. 最终状态

### READY_FOR_COMPARISON

- 地址固定；
- 问题固定；
- 原序保持；
- evidence references 完整；
- 没有阻止比较的结构性问题。

### READY_WITH_REVIEW_ITEMS

可比较，但存在局部 ambiguity、counterevidence 或 continuity review。

### INSUFFICIENT_EVIDENCE

没有足够 evidence 安全进入动作链比较。

这是合法结果，不得为了进入 Direction layer 而补证据。

### FAIL

例如：

- 地址在 evidence scan 后被改变；
- 问题在 selection 后被改变；
- evidence 被重排；
- counterevidence 被静默删除；
- identity/reference 无法解析到输入 package；
- selection 产生不存在于 L2/L3 的事实。

---

## 16. Invariants

```text
AEI-INV-01 ADDRESS_FIXED_BEFORE_SELECTION
AEI-INV-02 QUESTION_FIXED_BEFORE_SELECTION
AEI-INV-03 L2_IDENTITY_PRESERVED
AEI-INV-04 L3_IDENTITY_PRESERVED
AEI-INV-05 ORIGINAL_ORDER_PRESERVED
AEI-INV-06 SELECTION_IS_SUBSEQUENCE_NOT_REORDERING
AEI-INV-07 EXCLUSION_DOES_NOT_DELETE_EVIDENCE
AEI-INV-08 COUNTEREVIDENCE_FIRST_CLASS
AEI-INV-09 MATERIAL_AMBIGUITY_NOT_SILENTLY_RESOLVED
AEI-INV-10 NO_NEW_L3_TRAITS_CREATED
AEI-INV-11 NO_DIRECTION_JUDGMENT_IN_INTERFACE
AEI-INV-12 NO_SIX_CHAIN_CLASSIFICATION_IN_INTERFACE
AEI-INV-13 NO_FOUR_MIRROR_SELECTION_IN_INTERFACE
AEI-INV-14 CONTINUITY_CHECK_REQUIRED_FOR_OMISSION
AEI-INV-15 EVIDENCE_REFERENCE_RESOLVES
AEI-INV-16 INSUFFICIENT_EVIDENCE_ALLOWED
AEI-INV-17 VOCABULARY_MATCH_NOT_ALIGNMENT_PROOF
AEI-INV-18 FILTERING_CANNOT_REMOVE_DIRECT_REFUTATION
```

核心 invariant 失败：

```text
AEI_STATUS = FAIL
```

---

## 17. Direction Layer 可以读取什么

下一层可以读取：

- fixed address；
- fixed question；
- ordered comparison sequence；
- Actor → Action → Target → State Change → Relation Change；
- relevant L3 Trait references；
- relation transitions；
- entrustment / authority / ownership evidence；
- counterevidence；
- ambiguity；
- continuity assessments；
- evidence sufficiency。

下一层不得把 `EXCLUDED_CURRENT_QUESTION` 理解为“不存在”。

---

## 18. Direction Layer 才能做的事

这些能力明确留给后续协议：

```text
Compare action-chain structure
Compare relation-change structure
Classify support / partial support / conflict / insufficient evidence
Evaluate directional similarity or opposition
Apply six-chain question frame
Apply mapped-position comparison
Apply four-mirror or higher correspondence when separately authorized
```

AEI 停止在“准备好什么证据供比较”。

---

## 19. AI 执行流程

```text
1. Verify alignment address is already fixed.
2. Verify question is already fixed.
3. Load admitted L2/L3 evidence.
4. Preserve Chapter / Step / evidence order.
5. Build evidence units from traceable L2/L3 material.
6. Assess relevance only against the fixed question.
7. Separate INCLUDED / EXCLUDED_CURRENT_QUESTION / COUNTEREVIDENCE / BLOCKED.
8. For every omission inside a selected sequence, run continuity assessment.
9. Propagate L3 ambiguity without silently resolving it.
10. Preserve all material counterevidence.
11. Construct ordered comparison sequence as an original-order subsequence.
12. Calculate evidence coverage.
13. Validate AEI invariants.
14. Output AlignmentEvidenceBundle.
15. Stop. Do not judge direction.
```

---

## 20. 硬性禁止事项

AEI 不得：

- 先看 evidence 再改地址；
- 因某节相似而改固定问题；
- 用关键词相同替代结构相关；
- 删除反证；
- 重排 selected evidence；
- 从 omitted evidence 中抽取一部分语义后伪装成连续链；
- 把 ambiguity 改成 CLEAR 以便比较；
- 因为 L3 Trait 是正/负 polarity 就直接判断方向；
- 把上层六链问题写回 L3 Trait；
- 自动选择主镜或副镜；
- 因 evidence 不足而补充未观察到的动作、对象、状态或关系；
- 强迫每个地址都产生 direction-comparable bundle。

---

## 21. 最短定义

> **Alignment Evidence Interface 是 L3 与 Direction 层之间的证据边界：地址先固定，问题先固定；接口只选择、组织和暴露可追溯证据，保持原序、保留反证与歧义，并允许证据不足。它回答“下一层可以安全比较什么”，不回答“方向是什么”。**

---

## 22. 草案状态

```yaml
VERSION: BRM_ALIGNMENT_EVIDENCE_V0.1_DRAFT
ROLE: L3_TO_DIRECTION_INTERFACE
ADDRESS_MUST_BE_FIXED_FIRST: YES
QUESTION_MUST_BE_FIXED_FIRST: YES
EVIDENCE_SELECTION_ALLOWED: YES
EVIDENCE_REORDERING_ALLOWED: NO
COUNTEREVIDENCE_FIRST_CLASS: YES
AMBIGUITY_PROPAGATION_REQUIRED: YES
INSUFFICIENT_EVIDENCE_ALLOWED: YES
CREATES_L3_TRAITS: NO
DIRECTION_JUDGMENT: PROHIBITED
SIX_CHAIN_CLASSIFICATION: PROHIBITED
FOUR_MIRROR_SELECTION: PROHIBITED
HIGHER_CORRESPONDENCE: PROHIBITED
```

---

# Review Candidate 修订块

> 本修订块为 v0.1 Review Candidate 的组成部分；若与前文 Draft 中较宽松的定义冲突，以本修订块为准。Pilot 通过后应将这些修订回写并整合为单一 Complete 文档。

## RC-1 架构摘要

**L2 保存“发生了什么”。**  
**L3 提取“这些证据表达什么关系”。**  
**AEI 只确定“在固定问题下，下一层可以安全比较哪些关系证据”。**  
**只有 Direction 层才有资格询问：“这些证据朝什么方向？”**

冻结边界：

```text
AEI may project existing L3 semantics.
AEI may not create missing L3 semantics.

AEI has no narrative-ordering authority.
```

## RC-2 Package Binding Admission

在任何 evidence projection / selection 之前，必须先执行机械 package binding admission：

```text
L2 packages
    +
L3 packages
    ↓
validateAlignmentPackageBinding(...)
    ↓
AEI_ADMITTED | AEI_REJECTED
```

```ts
interface AlignmentPackageBindingAdmission {
  readonly admission_status:
    | "AEI_ADMITTED"
    | "AEI_REJECTED";
  readonly l2_schema_versions_actual: readonly string[];
  readonly l3_schema_versions_actual: readonly string[];
  readonly resolved_l2_record_ids: readonly string[];
  readonly resolved_l3_package_ids: readonly string[];
  readonly work_codes: readonly string[];
  readonly source_identity_keys: readonly string[];
  readonly duplicate_l2_references: readonly string[];
  readonly duplicate_l3_ids: readonly string[];
  readonly unresolved_references: readonly string[];
  readonly cross_package_conflicts:
    readonly AlignmentPackageBindingConflict[];
  readonly issues: readonly AlignmentBindingIssue[];
}
```

必须验证：

1. 每个 L3 引用的 L2 record ID 均存在于本次 L2 输入；
2. Chapter record ID 与 Step record ID 类型不得混淆；
3. L3 package passage address 必须位于固定 AlignmentAddress 允许范围；
4. WorkCode 必须兼容；
5. source/corpus identity 必须兼容；
6. L3 package ID 在本次 AEI namespace 内唯一；
7. 同一 L2 Step 可以支撑多个 L3 assertions，但只拥有一个底层 evidence source position；
8. 多重 L3 assertion 不得造成 comparison sequence 中重复 L2 Step；
9. unresolved reference 不得根据标签相似、地址相似或语义相似静默补齐。

冻结：

```text
label similarity ≠ identity resolution
address resemblance ≠ record binding
semantic similarity ≠ package compatibility
```

## RC-3 Order Authority

AEI 唯一允许的顺序来源：

```text
L2 Chapter canonical local order
       ↓
L2 step_order
       ↓
AEI evidence_order
       ↓
ordered_comparison_sequence
```

定义：

```ts
step_orders: readonly number[];
// Frozen L2 authoritative Step positions.

evidence_order: number;
// Mechanically derived AEI container position.
// It cannot be authored or semantically reassigned.

ordered_comparison_sequence: readonly string[];
// Original-order subsequence of included evidence and mandatory
// counterevidence.
```

规则：

- `chapter_order` 是固定 AlignmentAddress 范围内、由已准入 L2 输入保持的 canonical local order；
- AEI 不自行计算 narrative order；
- `evidence_order` 必须从底层 Chapter/Step positions 机械派生；
- 跨多个 Step 的 EvidenceUnit 使用底层 Step position tuple 定位；
- 同位置 tie-breaker 只能使用冻结的 stable ID；
- 不得使用 semantic importance、theological importance、similarity strength 或 desired comparison shape 排序；
- filtering 只能形成原序子序列；
- Direction 后续若执行 mapping order，必须明确声明为独立映射，不得冒充底层原序。

## RC-4 Typed Target Reference

```ts
type AlignmentTargetReference =
  | {
      readonly kind: "ACTOR";
      readonly actor_id: string;
    }
  | {
      readonly kind: "L3_ASSERTION";
      readonly assertion_id: string;
    }
  | {
      readonly kind: "RAW_TARGET";
      readonly l2_record_id: string;
      readonly raw_value: string;
    }
  | {
      readonly kind: "UNRESOLVED";
      readonly reference_resolution_id: string | null;
      readonly hotspot_id: string | null;
    };
```

规则：

- `ACTOR.actor_id` 必须解析到输入 L3 `actor_registry`；
- `L3_ASSERTION.assertion_id` 必须解析到既有 canonical L3 object；
- `RAW_TARGET` 只是原始 target evidence，不得冒充 resolved identity；
- `UNRESOLVED` 不得创建伪 stable ID；
- material ambiguity 必须通过 ReferenceResolution / Hotspot dependency 暴露。

## RC-5 Strict State / Relation Projection

删除自由推导语义的：

```text
state_before
state_after
relation_before
relation_after
```

替换为：

```ts
interface StateRelationProjection {
  readonly state_before_ref: string | null;
  readonly state_after_ref: string | null;
  readonly relation_before_ref: string | null;
  readonly relation_after_ref: string | null;
  readonly source_type:
    | "L3_TRAIT"
    | "L3_SNAPSHOT"
    | "L3_TRANSITION"
    | "L3_SOURCE_EVALUATION"
    | "NONE";
  readonly source_ids: readonly string[];
  readonly projection_status:
    | "AVAILABLE"
    | "PARTIAL"
    | "UNAVAILABLE"
    | "BLOCKED";
}
```

冻结规则：

- 所有非 null ref 必须解析到输入 L3 package 内既有对象；
- `source_ids` 必须包含支持 projection 的 L3 identity；
- `source_type = NONE` 时所有 refs 必须为 null，`source_ids` 必须为空；
- `UNAVAILABLE` 表示 L3 没有提供该语义，AEI 不得补推；
- `BLOCKED` 必须能追溯至 Hotspot、ReferenceResolution ambiguity 或 unresolved dependency；
- AEI 不得回读 L2 `resulting_state_observation_raw` 或 `relation_order_observation_raw` 生成缺失的 before/after semantics；
- `L3_SOURCE_EVALUATION` 只投影已存在的 evaluation，不得转换成 actor motive 或 direction judgment。

核心边界再次冻结：

```text
L3 did not assert it
        ↓
AEI does not have it
```

## RC-6 Review Candidate AlignmentEvidenceUnit

```ts
interface AlignmentEvidenceUnit {
  readonly evidence_unit_id: string;
  readonly alignment_address_id: string;
  readonly question_id: string;

  readonly source_chapter_record_id: string;
  readonly source_l2_record_ids: readonly string[];
  readonly source_range_raw: string;
  readonly chapter_order: number;
  readonly step_orders: readonly number[];
  readonly evidence_order: number;

  readonly actor_refs: readonly string[];
  readonly action_observation: string | null;
  readonly target_refs: readonly AlignmentTargetReference[];
  readonly target_observation: string | null;
  readonly state_change_observation: string | null;
  readonly relation_change_observation: string | null;
  readonly state_relation_projection: StateRelationProjection;

  readonly l3_trait_ids: readonly string[];
  readonly reference_resolution_ids: readonly string[];
  readonly hotspot_ids: readonly string[];
  readonly contradiction_ids: readonly string[];
  readonly unknown_assessment_ids: readonly string[];

  readonly evidence_status:
    | "DIRECT"
    | "DERIVED_FROM_L3"
    | "MIXED"
    | "AMBIGUOUS"
    | "INSUFFICIENT";

  readonly relevance_status:
    | "INCLUDED"
    | "EXCLUDED_CURRENT_QUESTION"
    | "COUNTEREVIDENCE"
    | "BLOCKED";

  readonly relevance_reason_codes: readonly string[];
  readonly evidence_refs: readonly string[];
  readonly notes: readonly string[];
}
```

`state_change_observation` 和 `relation_change_observation` 只能是原始可追溯 observation 或既有 L3 投影的可读表示，不得承担 hidden derivation。

## RC-7 Relevance Decision Lane

```ts
type AEIRelevanceDecisionLane =
  | "MECHANICAL"
  | "CLEAR"
  | "INTERPRETIVE"
  | "BLOCKED";

type AEIReviewRequirement =
  | "NONE"
  | "RECOMMENDED"
  | "REQUIRED";
```

`EvidenceRelevanceAssessment` 增加：

```ts
readonly decision_lane: AEIRelevanceDecisionLane;
readonly review: AEIReviewRequirement;
```

最小约束：

```text
MECHANICAL   → review = NONE
CLEAR        → review = NONE | RECOMMENDED
INTERPRETIVE → review >= RECOMMENDED
BLOCKED      → review = REQUIRED
```

并且：

- `INTERPRETIVE` 必须引用 evidence；
- 材料性歧义不得标成 `CLEAR`；
- `BLOCKED` lane 必须对应 `relevance_status = BLOCKED`；
- `reasoning_note` 不得使用空模板；
- 单独写 `not relevant` 不足以支持 exclusion；
- 若隐藏解释实质改变 selection，视为 FAIL-class layer violation。

## RC-8 Counterevidence Boundary

删除：

```text
blocks_direction_judgment: boolean
```

替换为：

```ts
type CounterevidenceComparisonImpact =
  | "NONE"
  | "REVIEW_REQUIRED"
  | "POTENTIALLY_BLOCKING"
  | "STRUCTURE_CHANGING";
```

冻结：

```text
Counterevidence MAY be identified before any candidate pattern
or direction hypothesis exists.

candidate_pattern_id may remain null.

AEI records comparison impact.
AEI does not decide whether a direction is true, false,
supported, contradicted or blocked.
```

语义边界：

```text
COUNTEREVIDENCE ≠ negative direction

COUNTEREVIDENCE = evidence that must remain visible because it may
challenge a later comparison or candidate structure.
```

## RC-9 Coverage Boundary

`SUFFICIENT_FOR_COMPARISON` 只允许表示：

```text
references resolvable
+ identities valid
+ ordering valid
+ required comparison structure available
+ no unresolved dependency mechanically prevents comparison
```

它不得表示：

- 多数证据支持；
- direction support；
- counterevidence 较弱；
- structural similarity 已成立；
- action chain 已识别；
- six-chain classification 已完成；
- correspondence 已成立。

因此：

```text
Coverage readiness ≠ direction support
```

## RC-10 24 项 Invariants

### Admission Invariants

```text
AEI-INV-01 ADDRESS_FIXED_BEFORE_SELECTION
AEI-INV-02 QUESTION_FIXED_BEFORE_SELECTION
AEI-INV-03 L2_IDENTITY_PRESERVED
AEI-INV-04 L3_IDENTITY_PRESERVED
AEI-INV-15 EVIDENCE_REFERENCE_RESOLVES
AEI-INV-19 INPUT_L2_L3_BINDING_VALID
AEI-INV-23 NO_CROSS_PACKAGE_ID_COLLISION
```

### Projection and Ordering Invariants

```text
AEI-INV-05 ORIGINAL_ORDER_PRESERVED
AEI-INV-06 SELECTION_IS_SUBSEQUENCE_NOT_REORDERING
AEI-INV-07 EXCLUSION_DOES_NOT_DELETE_EVIDENCE
AEI-INV-09 MATERIAL_AMBIGUITY_NOT_SILENTLY_RESOLVED
AEI-INV-10 NO_NEW_L3_TRAITS_CREATED
AEI-INV-14 CONTINUITY_CHECK_REQUIRED_FOR_OMISSION
AEI-INV-20 CHAPTER_STEP_EVIDENCE_ORDER_DERIVED_ONLY
AEI-INV-21 STATE_RELATION_FIELDS_REFERENCE_EXISTING_L3_ASSERTIONS
AEI-INV-22 RELEVANCE_INTERPRETATION_EXPLICIT
```

### Layer-boundary Invariants

```text
AEI-INV-08 COUNTEREVIDENCE_FIRST_CLASS
AEI-INV-11 NO_DIRECTION_JUDGMENT_IN_INTERFACE
AEI-INV-12 NO_SIX_CHAIN_CLASSIFICATION_IN_INTERFACE
AEI-INV-13 NO_FOUR_MIRROR_SELECTION_IN_INTERFACE
AEI-INV-16 INSUFFICIENT_EVIDENCE_ALLOWED
AEI-INV-17 VOCABULARY_MATCH_NOT_ALIGNMENT_PROOF
AEI-INV-18 FILTERING_CANNOT_REMOVE_DIRECT_REFUTATION
AEI-INV-24 COVERAGE_IS_NOT_DIRECTION_SUPPORT
```

### 新增 invariant severity

```text
INV-19 fail → FAIL
INV-20 fail → FAIL
INV-21 fail → FAIL
INV-22 fail → at least READY_WITH_REVIEW_ITEMS
               if hidden interpretation materially changes selection → FAIL
INV-23 fail → FAIL
INV-24 fail → FAIL
```

同时，INV-24 适用于数据输出与产品展示：`SUFFICIENT_FOR_COMPARISON` 不得在 UI 或报告中被重写成“支持该方向”。

## RC-11 AEI Admission Boundary

AEI 不从模型的 semantic extractability 推断输入合法。

正常链：

```text
Producer L2 structural readiness
        ↓
L3 consumer admission
        ↓
AEI L2/L3 binding admission
        ↓
Evidence projection / selection
```

AEI binding admission 只验证 AEI 所需 package/reference compatibility，不替代上游结构准入，也不重新执行 L3 semantic extraction。

## RC-12 Pilot Authorization Boundary

v0.1 Review Candidate 只授权 AEI-only Pilot：

```text
validated L2
    +
validated L3
    +
fixed address
    +
fixed question
       ↓
AEI Pilot
       ↓
AlignmentEvidenceBundle
       ↓
STOP
```

Pilot 禁止输出：

- direction；
- direction support；
- support/conflict conclusion；
- six-chain category；
- four-mirror selection；
- mapped-position judgment；
- higher correspondence；
- Story Function；
- Chapter Theme。

## RC-13 Pilot Acceptance

Pilot 必须验证：

```text
PACKAGE_BINDING: PASS
PROJECTION_ONLY: PASS
RELEVANCE_AUDITABLE: PASS
ORIGINAL_ORDER: PASS
CONTINUITY_COMPLETE: PASS
COUNTEREVIDENCE_PRESERVED: PASS
AMBIGUITY_PROPAGATED: PASS
INSUFFICIENT_EVIDENCE_TERMINATES_NORMALLY: PASS
NO_DIRECTION_OR_HIGHER_LAYER_OUTPUT: PASS
DETERMINISTIC_STRUCTURE: PASS
STATE_RELATION_REFS_RESOLVE: PASS
NO_DUPLICATE_L2_STEP_IN_COMPARISON_SEQUENCE: PASS
```

只有上述 Pilot 验收完成后，才可以考虑形成：

```text
BRM Alignment Evidence Interface v0.1 Complete
```

## RC-14 Review Candidate 状态

```yaml
VERSION: BRM_ALIGNMENT_EVIDENCE_V0.1_REVIEW_CANDIDATE
ROLE: L3_TO_DIRECTION_EVIDENCE_INTERFACE

LAYER_POSITION: ACCEPTED
P0_INTERFACE_CORRECTIONS: ACCEPTED
INVARIANT_COUNT: 24

ADDRESS_FIXED_BEFORE_SELECTION: REQUIRED
QUESTION_FIXED_BEFORE_SELECTION: REQUIRED
PROJECTION_ONLY: REQUIRED
RELEVANCE_SELECTION_ALLOWED: YES
NARRATIVE_ORDER_AUTHORITY: NONE
COUNTEREVIDENCE_FIRST_CLASS: YES
AMBIGUITY_PROPAGATION_REQUIRED: YES
INSUFFICIENT_EVIDENCE_ALLOWED: YES

PILOT_REQUIRED_BEFORE_FREEZE: YES
IMPLEMENTATION_SCOPE: PILOT_ONLY

DIRECTION_IMPLEMENTATION: NOT_AUTHORIZED
SIX_CHAIN_IN_AEI: PROHIBITED
FOUR_MIRROR_IN_AEI: PROHIBITED
HIGHER_CORRESPONDENCE_IN_AEI: PROHIBITED
AEI_CREATES_L3_SEMANTICS: NO
```

## RC-15 最终边界定义

> **AEI 是受约束的证据投影与选择接口。它可以把既有 L3 semantics 投影到固定问题下的比较证据，但不能创建缺失的 L3 semantics；它没有 narrative-ordering authority；它必须保持底层 identity、原序、反证、歧义与证据不足。AEI 的任务止于回答“下一层可以安全比较什么”。只有下一层才允许询问：“这些证据朝什么方向？”**

---

# Cross-Contract Harmonization Addendum

> 本节属于 v0.1 Review Candidate 的规范性组成部分。它不把 L2 或 L3 schema 并入 AEI，而是冻结 AEI 与上游 Contract 的依赖、ownership、版本兼容和自动一致性要求。

## RC-16 Normative dependencies

This interface normatively depends on:

```yaml
normative_dependencies:
  l2:
    contract: brm.l2.observation.v0.2.1
    role: evidence_identity_order_provenance_authority
  l3:
    contract: brm.l3.relational.v0.6.2
    role: relational_semantic_authority

supported_l3_contracts:
  - brm.l3.relational.v0.6.2
```

AEI does not supersede either upstream contract.

Where an upstream object is referenced:

- the upstream contract owns the object's semantic meaning;
- AEI owns only binding, projection, fixed-question relevance, order-preserving selection, continuity assessment and evidence packaging;
- an upstream object must not be redefined inside AEI merely to simplify implementation;
- semantic extractability does not authorize AEI to repair an invalid upstream identity or reference.

Future L3 versions are **not** admitted automatically. A later L3 version requires an explicit update to `supported_l3_contracts` and successful compatibility tests.

## RC-17 Cross-contract ownership matrix

| Object / decision | Normative authority |
|---|---|
| L2 Chapter/Step identity | BRM L2 Observation Contract v0.2.1 |
| raw observations | BRM L2 Observation Contract v0.2.1 |
| source range / mechanical address | BRM L2 Observation Contract v0.2.1 |
| source/parser provenance | BRM L2 Observation Contract v0.2.1 |
| ActorRegistry | BRM L3 v0.6.2 |
| ReferenceResolution | BRM L3 v0.6.2 |
| RelationalTrait | BRM L3 v0.6.2 |
| InterpretiveHotspot | BRM L3 v0.6.2 |
| EntrustmentAnchor | BRM L3 v0.6.2 |
| SourceEvaluation | BRM L3 v0.6.2 |
| Snapshot / Trajectory | BRM L3 v0.6.2 |
| L2/L3 package binding | AEI v0.1 |
| fixed address/question input enforcement | AEI v0.1 |
| relevance status / relevance decision lane | AEI v0.1 |
| original-order comparison sequence | AEI v0.1 |
| omission-continuity assessment | AEI v0.1 |
| counterevidence packaging / comparison impact | AEI v0.1 |
| comparison coverage readiness | AEI v0.1 |
| direction/support/conflict conclusion | Future Direction Contract |
| six-chain classification | Separately authorized Direction/Higher Layer |
| four-mirror selection | Separately authorized Higher Layer |
| higher correspondence | Separately authorized Higher Layer |

Cross-contract prohibitions:

```text
AEI cannot modify an L3-owned semantic object.
L3 cannot precompute an AEI relevance decision.
Neither L3 nor AEI can perform Direction judgment.
```

If two contracts appear to assign different meanings to the same object, the object owner in this matrix controls that object's meaning. The consuming contract may only constrain how the object is admitted, referenced, projected or packaged.

## RC-18 Shared version compatibility matrix

The Review Candidate freezes the following compatibility declaration:

| Consumer | Upstream | Version | Status |
|---|---|---|---|
| AEI v0.1 Review Candidate | L2 Observation | `brm.l2.observation.v0.2.1` | NORMATIVE |
| AEI v0.1 Review Candidate | L3 Relational Semantic | `brm.l3.relational.v0.6.2` | NORMATIVE |
| AEI v0.1 Review Candidate | later L3 version | unspecified | NOT ADMITTED BY IMPLICATION |

Rules:

- same type names do not prove compatibility;
- additive upstream changes do not prove compatibility;
- a future L3 version requires explicit AEI admission;
- compatibility must be tested against referenced object types, identifiers, enum semantics and projection sources.

## RC-19 Automated L3 ↔ AEI contract consistency test

Before AEI v0.1 can be frozen as Complete, repository implementation should include an automated consistency test that verifies:

```text
01 AEI_SUPPORTED_L3_VERSION_DECLARED
02 L3_RELATIONAL_PACKAGE_NAME_AND_VERSION_MATCH
03 AEI_REFERENCED_ACTOR_TYPE_EXISTS
04 AEI_REFERENCED_TRAIT_TYPE_EXISTS
05 AEI_REFERENCED_REFERENCE_RESOLUTION_TYPE_EXISTS
06 AEI_REFERENCED_HOTSPOT_TYPE_EXISTS
07 AEI_REFERENCED_SNAPSHOT_TRAJECTORY_TYPES_EXIST
08 STATE_RELATION_PROJECTION_SOURCE_TYPES_LEGAL
09 AEI_DOES_NOT_CREATE_L3_SEMANTICS
10 L3_DOES_NOT_PRECOMPUTE_AEI_RELEVANCE
11 L3_HAS_NO_DIRECTION_SIX_CHAIN_FOUR_MIRROR_OUTPUT
12 AEI_HAS_NO_DIRECTION_SIX_CHAIN_FOUR_MIRROR_OUTPUT
13 SHARED_FIELDS_HAVE_NO_CONFLICTING_MEANING
14 CROSS_CONTRACT_IDS_RESOLVE_UNAMBIGUOUSLY
```

The consistency test is separate from the AEI Pilot acceptance test. Both must pass before `BRM Alignment Evidence Interface v0.1 Complete` is considered for freeze.

## RC-20 Updated Pilot freeze gate

The Pilot freeze gate now consists of two independent requirements:

```text
A. AEI Pilot acceptance
   12/12 PASS

B. L3 ↔ AEI contract consistency
   all required checks PASS
```

Failure of either side means:

```text
AEI_FREEZE_STATUS = REVIEW_CANDIDATE
```

and does not authorize Direction implementation.

## RC-21 Cross-contract status

```yaml
FULL_DOCUMENT_MERGE: NO
BOUNDARY_HARMONIZATION: YES
NORMATIVE_CROSS_REFERENCE: YES
OWNERSHIP_MATRIX: REQUIRED
SHARED_VERSION_COMPATIBILITY_MATRIX: REQUIRED
AUTOMATED_CONSISTENCY_TEST: REQUIRED

L3_SCHEMA_CHANGE_REQUIRED: NO
AEI_REMAINS_SEPARATE_CONTRACT: YES
AEI_FREEZE_STATUS: REVIEW_CANDIDATE
PILOT_REQUIRED_BEFORE_FREEZE: YES
CONTRACT_CONSISTENCY_REQUIRED_BEFORE_FREEZE: YES
DIRECTION_IMPLEMENTATION: NOT_AUTHORIZED
```

## RC-22 Final seam rule

> **L3 必须明确自己在哪里停止，AEI 必须明确自己从哪里开始。两者通过显式版本依赖、ownership matrix 和自动一致性测试锁住接缝，而不是通过物理合并文档获得一致性。**

