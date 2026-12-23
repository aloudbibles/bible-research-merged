# BRM L3 关系语义指纹 AI 执行协议 v0.6.2 Complete

**状态：COMPLETE / CURRENT AUTHORITATIVE v0.6.2**  
**文档角色：v0.6.2 唯一当前 Complete 实现权威；同版本旧副本应视为 superseded。**  
**Schema：`brm.l3.relational.v0.6.2`**  
**正式输入目标：`brm.l2.observation.v0.2.1`**  
**兼容输入：满足能力准入条件的 `brm.l2.observation.v0.2`**  
**默认执行档位：`DEEP_L3_BATCH`**

> 本文是 v0.6.2 的单一完整执行协议。实现方不需要同时读取 v0.6.1、Revision 1 补丁或历史 amendment 才能完成实现。

---

## 0. 文档权威、目标与边界

### 0.1 单一权威

发生冲突时，优先级如下：

1. 当前任务明确指定的 frozen L2 输入与 source artifact；
2. 本协议 `BRM L3 v0.6.2 Complete`；
3. 明确声明适用于当前 dialect 的 Frozen Authority；
4. 研究方法文档、历史设计稿与示例。

研究材料可以说明设计来源，但不得自动成为 runtime rule。凡标记为观察、猜测、候选映射或尚未冻结的内容，不得被实现为强制语义规则。

### 0.2 目标

L3 的目标是批量提取意思明确、可追溯的关系语义：

- 简单且明确的关系语义直接提取；
- 有限解释必须显式标注；
- 材料性歧义保存为一等研究产物 `InterpretiveHotspot`；
- 局部不确定性只阻断依赖它的 assertion；
- 不得因局部歧义停止其他清楚内容的提取；
- 所有正式 Trait 必须进入 canonical `relational_traits[]` 容器。

### 0.3 五条总原则

1. **Preserve before infer.**
2. **Clear meaning should be extracted.**
3. **Inference must be labeled.**
4. **Ambiguity must be preserved.**
5. **Uncertainty must not block unrelated clear extraction.**

最短中文：

> 保持原序，锁定谁对谁做什么以及对象怎样变化；简单关系直接提取，有限解释明确标注，真正影响结构的多义保留为 InterpretiveHotspot。

### 0.4 与上层方向对齐的边界

L3 可以产生供上层使用的关系证据，但不得在 L3 内执行：

- 六链归类；
- 四镜映射；
- Genesis / John / Revelation correspondence；
- alignment / direction judgment；
- Story Function；
- Chapter Theme；
- Coverage / Matcher；
- 跨章神学综合。

L3 只负责稳定输出以下关系骨架：

```text
动作主体 → 动作 → 动作对象 → 状态变化 → 关系变化
```

上层可以使用该骨架判断来源、连接、顺服、舍己、生命结果或归属，但这种判断不属于 L3。

---

## 1. L3 职责

L3 回答：

> 主体在当前 L2 Step、事件候选或 passage 时间线中，以什么可观察姿态面对来源、自己、信息、命令、托付、权柄、归属和其他对象；这些姿态是否发生变化？

L3 不回答：

- 人物永久性格；
- 隐藏动机；
- 作者未明说的心理状态；
- 由结局倒推的中间状态；
- 更高层结构是否成立。

L3 是受约束的语义提取层，不是自由解释层。

---

## 2. 执行档位

```yaml
PROFILE: DEEP_L3_BATCH
L3_EXECUTION: true
FIXED_L2_INPUT: required
RUNTIME_RELATIONAL_INFERENCE: allowed_but_explicit
SIX_CHAIN_ANALYSIS: prohibited
FOUR_MIRROR_ANALYSIS: prohibited
ALIGNMENT_ANALYSIS: prohibited
STORY_FUNCTION: out_of_scope
CHAPTER_THEME: out_of_scope
COVERAGE: out_of_scope
MATCHER: out_of_scope
```

AI 不以最大化 Trait 数量为目标，也不以最大化 UNKNOWN 为目标。

---

## 3. 输入契约

```yaml
L3Input:
  passage_address: PassageAddress
  l2_chapters: L2ChapterEnvelope[]
  l2_schema_version_declared: string
  l3_protocol_version: brm.l3.relational.v0.6.2
  fixed_question: FixedQuestion | null
  canonical_scripture_evidence: ScriptureEvidence | null
```

### 3.1 输入必须保留

- Chapter identity；
- Step identity；
- Chapter order；
- Step order；
- source range raw；
- actor observation raw；
- action observation raw；
- target observation raw；
- resulting state observation raw；
- relation/order observation raw；
- provenance；
- transform status。

不得为适配 L3 而静默重写 L2 identity、顺序或声明版本。

---

## 4. L2CompatibilityAdmission

```yaml
L2CompatibilityAdmission:
  formal_target_version: brm.l2.observation.v0.2.1
  accepted_declared_versions:
    - brm.l2.observation.v0.2
    - brm.l2.observation.v0.2.1
  required_l3_input_capabilities:
    - chapter_identity_present
    - step_identity_present
    - chapter_order_preserved
    - step_order_preserved
    - source_range_raw_present
    - actor_observation_raw_present
    - action_observation_raw_present
    - target_observation_raw_present
    - resulting_state_observation_raw_present
    - relation_order_observation_raw_present
    - provenance_traceable
    - transform_status_present
  admission_status:
    - ADMITTED_EXACT
    - ADMITTED_COMPATIBLE
    - REVIEW_REQUIRED
    - REJECTED
```

### 4.1 准入规则

```text
Declared v0.2.1
+ all required capabilities present
→ ADMITTED_EXACT

Declared v0.2
+ all required capabilities present
+ no missing field or semantic normalization gap affects L3
→ ADMITTED_COMPATIBLE

Declared v0.2
+ compatibility cannot be established mechanically
→ REVIEW_REQUIRED

Any version
+ missing identity/order/required observation/provenance needed by L3
→ REJECTED
```

`ADMITTED_COMPATIBLE` 不表示 `v0.2 == v0.2.1`。它只表示该具体 artifact 具备 L3 所需能力。实际声明版本必须原样记录。

若状态为 `REVIEW_REQUIRED` 或 `REJECTED`，不得报告为无条件 `PASS`。

---

## 5. L2 是主输入，Scripture 是验证与消歧通道

允许使用 canonical Scripture：

- 地址核验；
- Actor/Object/Group 指代消歧；
- speaker/addressee 识别；
- command giver/receiver 核对；
- SourceEvaluation target 核对；
- 明确证据升级。

禁止：

- 绕过 L2 重建另一套事件；
- 重新自由切章或切 Step；
- 用后文倒灌前文状态；
- 为预期 Trait 或上层结构寻找证明。

每次查询必须留下 `ScriptureLookup`。

---

## 6. L2 Step 粒度

```yaml
L3InputUnit:
  input_unit_id: string
  l2_record_id: string
  chapter_record_id: string
  book_code: string
  chapter: integer
  step_order: integer
  source_range_raw: string
  source_range_parsed: object | null
  actor_observation_raw: string
  action_observation_raw: string
  target_observation_raw: string
  resulting_state_observation_raw: string
  relation_order_observation_raw: string
  source_summary_raw: string
  input_granularity: L2_STEP_MOVEMENT
```

不得假定：

- 1 Step = 1 Actor；
- 1 Step = 1 Action；
- 1 Step = 1 Target；
- 1 Step = 1 State；
- 1 Step = frozen atomic Event；
- 自然语言 action 已是 frozen ActionType；
- relation raw text 已是正式 relation enum。

必要时可以建立仅供 L3 内部分析的候选：

```yaml
SemanticEventCandidate:
  candidate_id: string
  source_l2_record_id: string
  candidate_order: integer
  actors: ActorCandidate[]
  action_phrase: string
  targets: TargetCandidate[]
  state_assertions: StateAssertionCandidate[]
  assertion_status: CONFIRMED | AMBIGUOUS | UNRESOLVED
  evidence_refs: string[]
```

建立候选不得改变 L2 identity 或 step order。

---

## 7. Decision Lane

每个 Trait、SourceEvaluation derivative、ReferenceResolution 和 Trajectory 必须标记：

```text
CLEAR | INTERPRETIVE | UNCERTAIN
```

并带有：

```text
review = NONE | RECOMMENDED | REQUIRED
```

### 7.1 CLEAR

必须同时满足：

- Actor identity 不歧义；
- action/state 明确；
- 必需 target/object 明确；
- 时间顺序明确；
- 属于直接语义重述或完全满足 frozen rule；
- 没有同等合理竞争解释；
- 同一 scope 无未解决反证。

默认 `review = NONE`。

### 7.2 INTERPRETIVE

一个解释明显优于其他解释，但需要有限上下文推断。

默认：

```yaml
provenance_class: SEMANTIC_INFERRED
review: RECOMMENDED
confidence: MEDIUM_or_lower
```

### 7.3 UNCERTAIN

两个或更多合理解释会实质改变 L3 结构：

```yaml
review: REQUIRED
confirmed_dependent_trait: prohibited
```

必须保存为 `TraitCandidate`、`ReferenceResolution` 或 `InterpretiveHotspot`。

---

## 8. Provenance Class

```text
DIRECT
RULE_DERIVED
SEMANTIC_CLEAR
SEMANTIC_INFERRED
UNRESOLVED
```

- `DIRECT`：L2 或 Scripture 明确表述该状态；
- `RULE_DERIVED`：完整满足 frozen rule；
- `SEMANTIC_CLEAR`：意义直接明确，但无专门 frozen rule；
- `SEMANTIC_INFERRED`：需要有限解释；
- `UNRESOLVED`：材料性歧义或关键前置缺失。

禁止把 inferred 或 unresolved 伪装成 direct。

---

## 9. Actor Registry

```yaml
ActorRegistryEntry:
  actor_id: string
  label: string
  actor_type: PERSON | GROUP | ROLE | NARRATOR | OTHER
  identity_status: DISTINCT | CONTEXTUAL | AMBIGUOUS | UNRESOLVED
  evidence_refs: string[]
  notes: string[]
```

Actor 登记不要求生成 Trait、Snapshot 或 Trajectory。

```text
actor_registry entry + 0 traits + 0 snapshots + 0 trajectories = valid
```

不得因名称相似自动合并群体。

---

## 10. ReferenceResolution

```yaml
ReferenceResolution:
  reference_id: string
  l2_record_id: string
  source_range: string
  expression: string
  reference_type: PRONOUN | DEMONSTRATIVE | ELLIPSIS | IMPLIED_SUBJECT | IMPLIED_OBJECT | GROUP_REFERENCE | RELATIVE_EXPRESSION | OTHER
  grammatical_role: SUBJECT | OBJECT | INDIRECT_OBJECT | POSSESSOR | ADDRESSEE | OTHER
  candidate_referents:
    - actor_id: string
      evidence_refs: string[]
      confidence: HIGH | MEDIUM | LOW
  resolution_status: RESOLVED_CLEAR | RESOLVED_CONTEXTUAL | AMBIGUOUS_MATERIAL | UNRESOLVED
  selected_referent: string | null
  semantic_impact: NONE | LOW | MATERIAL | STRUCTURE_CHANGING
  decision_lane: CLEAR | INTERPRETIVE | UNCERTAIN
  review: NONE | RECOMMENDED | REQUIRED
  evidence_refs: string[]
  reasoning_note: string
```

主动检查代词、群体表达、省略主语、省略宾语、speaker 与 addressee。

### 10.1 解析门禁

```text
唯一明显 referent
→ RESOLVED_CLEAR / CLEAR

一个解释明显更强但需要上下文
→ RESOLVED_CONTEXTUAL / INTERPRETIVE

two or more plausible referents
+ different choices materially change L3
→ AMBIGUOUS_MATERIAL / UNCERTAIN
→ selected_referent = null
```

不得以“传统解释”“最常见解释”或“结构更漂亮”为理由消除材料性歧义。

---

## 11. InterpretiveHotspot

```yaml
InterpretiveHotspot:
  hotspot_id: string
  source_range: string
  l2_record_ids: string[]
  step_orders: integer[]
  actor_ids: string[]
  hotspot_type: ACTOR_REFERENCE | OBJECT_REFERENCE | PRONOUN_REFERENCE | GROUP_REFERENCE | SPEAKER_IDENTITY | ADDRESSEE_IDENTITY | ACTION_OWNERSHIP | COMMAND_TARGET | EVALUATION_TARGET | TEMPORAL_ORDER | STATE_TRANSITION | AUTHORITY_SOURCE | ENTRUSTMENT_SOURCE | OWNERSHIP_SOURCE | SEMANTIC_SCOPE | RULE_APPLICABILITY | TRAJECTORY_DIRECTION | OTHER
  expression: string | null
  local_context: string | null
  candidate_readings:
    - reading_id: string
      description: string
      candidate_actor_ids: string[]
      candidate_target_ids: string[]
      evidence_refs: string[]
      supporting_factors: string[]
      opposing_factors: string[]
      downstream_effects: string[]
  preferred_reading: string | null
  resolution_status: CLEAR | CONTEXTUAL | MATERIAL_AMBIGUITY | UNRESOLVED
  semantic_impact: NONE | LOW | MATERIAL | STRUCTURE_CHANGING
  blocked_assertion_ids: string[]
  blocked_dimensions: string[]
  scripture_lookup_used: boolean
  scripture_lookup_refs: string[]
  review_priority: LOW | MEDIUM | HIGH
  notes: string[]
```

Hotspot 不是失败日志。它记录这里为什么不能安全自动决定，以及不同读法会改变什么。

### 11.1 Materiality Gate

只有不同读法会改变以下任一项，才升级为 `MATERIAL` 或 `STRUCTURE_CHANGING`：

- Actor；
- target/object；
- action ownership；
- speaker/addressee；
- command giver/receiver；
- state transition；
- source relationship；
- authority/entrustment/ownership source；
- SourceEvaluation target；
- Trait value；
- Trajectory direction。

---

## 12. Dependency Propagation

Trait 必须允许：

```yaml
depends_on_reference_ids: string[]
depends_on_hotspot_ids: string[]
```

若依赖项是 `MATERIAL_AMBIGUITY` 或 `UNRESOLVED`：

```text
only dependent assertion is blocked
unrelated clear assertions continue
```

阻断原因：

```text
BLOCKED_BY_REFERENCE_AMBIGUITY
BLOCKED_BY_INTERPRETIVE_HOTSPOT
```

不得因为一个局部歧义把整个 Step、Chapter 或 Package 判失败。

---

## 13. Trait 维度与受控词表

### 13.1 SOURCE_STANCE

```text
EXPOSED_TO_SOURCE
SEEKING_SOURCE
APPROACHING_SOURCE
RECEPTIVE_TO_SOURCE
TRUSTING_SOURCE
SUBMISSIVE_TO_SOURCE
REMAINING_WITH_SOURCE
REPRESENTING_SOURCE
UNCERTAIN_ABOUT_SOURCE
RESISTANT_TO_SOURCE
REJECTING_SOURCE
REPLACING_SOURCE
MISREPRESENTING_SOURCE
DEPARTING_FROM_SOURCE
APPROPRIATING_SOURCE_AUTHORITY
UNKNOWN
```

### 13.2 SELF_STANCE

```text
SELF_LOWERING
DEPENDENT
POSITION_NEUTRAL
SELF_ASSERTING
SELF_EXALTING
UNKNOWN
```

### 13.3 RESPONSE_STATE

```text
OBSERVING
HEARING
QUESTIONING
REQUESTING
SEEKING_CLARIFICATION
RECEIVING_EXPLANATION
ACKNOWLEDGING
ACCEPTING
OBEYING
ACTING_CONTRARY
REFUSING
AVOIDING
DISTORTING
CHALLENGING
UNKNOWN
```

### 13.4 KNOWLEDGE_STANCE

```text
DOES_NOT_UNDERSTAND
UNDERSTANDS
REMEMBERS
FORGETS
INTERPRETS_WITHIN_SOURCE_FRAME
INTERPRETS_BY_ALTERNATIVE_STANDARD
UNKNOWN
```

### 13.5 RELATIONAL_OUTCOME

```text
RELATION_APPROACHING
RELATION_CONNECTED
RELATION_REMAINING
RELATION_RESTORED
RELATION_DISTANCING
RELATION_SEPARATED
RELATION_EXPELLED
RELATION_HOSTILE
UNKNOWN
```

### 13.6 ENTRUSTMENT_STANCE

```text
RECEIVING_ENTRUSTMENT
USING_FAITHFULLY
SHARING_ENTRUSTMENT
RETURNING_ENTRUSTMENT
WITHHOLDING_ENTRUSTMENT
MISUSING_ENTRUSTMENT
REDEFINING_ENTRUSTMENT
APPROPRIATING_ENTRUSTMENT
UNKNOWN
```

### 13.7 AUTHORITY_STANCE

```text
RECEIVES_AUTHORITY
USES_WITHIN_AUTHORIZATION
EXCEEDS_AUTHORIZATION
REDEFINES_PURPOSE
REDEFINES_COMPLETION
UNKNOWN
```

### 13.8 OWNERSHIP_STANCE

```text
ACKNOWLEDGES_OWNER
SERVES_OWNER
RETURNS_TO_OWNER
CLAIMS_OWNERSHIP
REDEFINES_OWNERSHIP
UNKNOWN
```

不得因维度存在而强行填满。

---

## 14. Evidence、AssertionBasis 与 Confidence

```text
EvidenceLevel:
E3_EXPLICIT | E2_BEHAVIOR_SUPPORTED | E1_CONTEXTUAL_INFERENCE | E0_INSUFFICIENT

AssertionBasis:
ACTOR_ACTION | ACTOR_SPEECH | NARRATOR_STATEMENT | SOURCE_EVALUATION |
QUOTED_EVALUATION | L2_OBSERVATION | SCRIPTURE_DISAMBIGUATION | INFERRED | NONE

Confidence:
HIGH | MEDIUM | LOW | UNKNOWN
```

外部评价不得伪装成 Actor 自己行动、自述或心理。

---

## 15. UNKNOWN、NO_UPDATE 与无记录

```text
适用且没有关系变化 → NO_UPDATE
适用但无法判断     → UNKNOWN / E0
根本不适用         → 无记录
```

```yaml
UnknownAssessment:
  assessment_id: string
  actor_id: string
  l2_record_id: string | null
  story_id: string | null
  dimension: ActorTraitDimension
  value: UNKNOWN
  evidence_level: E0_INSUFFICIENT
  reason_code: NO_ACTOR_ACTION | NO_RECORDED_RESPONSE | AMBIGUOUS_COREFERENCE | MULTIPLE_ACTORS_UNRESOLVED | MULTIPLE_ACTIONS_UNRESOLVED | INSUFFICIENT_CONTEXT | CONFLICTING_EVIDENCE | L2_GRANULARITY_TOO_COARSE | SCRIPTURE_EVIDENCE_UNAVAILABLE | NOT_APPLICABLE | OTHER
  evidence_refs: string[]
  notes: string[]
```

UNKNOWN 只记录“维度适用但无法判断”，不得生成全矩阵式假 UNKNOWN。

---

## 16. Trait Sparsity

每个 Actor × Step 先考虑：

```text
NO_RECORD | NO_UPDATE | UNKNOWN
```

再考虑：

```text
ADD | STRENGTHEN | WEAKEN | TRANSITION | CONTRADICT | CLOSE
```

每个 Actor × Step 最多 3 个主 Trait。超过者进入 `unresolved_candidates` 或保持不记录。

---

## 17. Rule Applicability Gate

若 `derivation_rule_id != null`，必须全部满足：

- rule 允许该 dimension；
- rule 允许该 value；
- required preconditions 全部有 evidence；
- Actor/coreference 已解决；
- temporal ordering 已确定；
- 所需 source/target relationship 已确定。

若失败：

```yaml
derivation_rule_id: null
```

再根据证据使用 `SEMANTIC_CLEAR`、`SEMANTIC_INFERRED` 或 `UNRESOLVED`。

> Rule ID is executable authority, not explanatory citation.

---

## 18. 冻结推导规则

### R-111 明确请求

```text
explicit request → RESPONSE_STATE = REQUESTING
```

不自动生成 DEPENDENT、SEEKING_SOURCE、TRUSTING_SOURCE 或 APPROACHING_SOURCE。

### R-103 QUESTIONING

只有直接要求另一参与者提供信息或澄清，才生成 `QUESTIONING`。反问、责备性问句、自问或第三者讨论不自动生成。

### R-007 命令与遵行

```text
locatable command
+ locatable addressee
+ same responder later executes matching action
→ OBEYING
```

### R-008 命令后相反动作

```text
command
+ same responder performs contrary action
→ ACTING_CONTRARY
```

不自动生成 REFUSING 或 RESISTANT_TO_SOURCE。

### R-012 空间接近限制

单纯 COME/APPROACH 不生成 APPROACHING_SOURCE，必须同时有明确关系动作。

### R-021 俯伏

```text
FALL_AT_FEET → SELF_LOWERING
```

只描述当前姿态。

### R-022 求助与依赖

明确求助并承认需要外部介入：

```text
SELF_STANCE = DEPENDENT
```

普通信息询问不构成 DEPENDENT。

### R-031 框架内回应

主体明确承认来源给定前提，并在该前提内回应：

```text
INTERPRETS_WITHIN_SOURCE_FRAME
```

### R-032 替代标准

有明确替代标准，并以它取代已知来源标准：

```text
INTERPRETS_BY_ALTERNATIVE_STANDARD
```

进一步生成 REPLACING_SOURCE 需要更强直接证据。

### R-041 自我抬高

明确抬举自己、取得未经授权位置、宣称地位或权柄：

```text
SELF_EXALTING
```

成功、领导、发命令或高位身份本身不足。

### R-051 越权

```text
explicit authority boundary
+ Actor crosses boundary
+ act is not merely candidacy/request/lawful agency
→ EXCEEDS_AUTHORIZATION
```

### R-061 归属主张

明确把不属于自己的对象、职位、托付或结果据为己有：

```text
CLAIMS_OWNERSHIP
```

追求、申请、候选、继承或管理不自动等于 ownership claim。

### R-071 受托使用

必须先建立 `EntrustmentAnchor`，再判断使用方式。

---

## 19. Entrustment Prerequisite Gate

以下 Trait 必须引用 `EntrustmentAnchor`：

```text
USING_FAITHFULLY
SHARING_ENTRUSTMENT
RETURNING_ENTRUSTMENT
WITHHOLDING_ENTRUSTMENT
MISUSING_ENTRUSTMENT
REDEFINING_ENTRUSTMENT
APPROPRIATING_ENTRUSTMENT
```

```yaml
EntrustmentAnchor:
  anchor_id: string
  entrustment_source_actor_id: string
  entrusted_actor_id: string
  entrusted_object_or_task: string
  entrustment_l2_record_ids: string[]
  entrustment_source_range: string
  entrustment_evidence_level: E3_EXPLICIT | E2_BEHAVIOR_SUPPORTED
  evidence_refs: string[]
```

无 Anchor，不生成 entrustment-use Trait。

---

## 20. SourceEvaluation Attribution Gate

```yaml
SourceEvaluation:
  evaluation_id: string
  source_actor_id: string
  target_actor_ids: string[]
  evaluation_type: APPROVES | DISAPPROVES | CORRECTS | CONFIRMS | IDENTIFIES_STATE | UNKNOWN
  evaluation_scope: CURRENT_ACTION | CURRENT_RESPONSE | CURRENT_STATE | GENERAL_PATTERN | RELATION_TO_SOURCE | OUTCOME | UNKNOWN
  grammatical_form: DECLARATIVE | INTERROGATIVE | IMPERATIVE | QUOTED | UNKNOWN
  proposition_text: string
  l2_record_ids: string[]
  evidence_refs: string[]
  derived_actor_trait_ids: string[]
  decision_lane: CLEAR | INTERPRETIVE | UNCERTAIN
  review: NONE | RECOMMENDED | REQUIRED
```

派生 E3 前必须确认 evaluator、target、proposition、attribution 与 scope。target 不明确时建立 ReferenceResolution 或 Hotspot，不派生 E3。

---

## 21. Snapshot 与 Trajectory

```yaml
ActorRelationalSnapshot:
  snapshot_id: string
  actor_id: string
  source_range: string
  l2_record_ids: string[]
  step_orders: integer[]
  story_id: string | null
  trait_ids: string[]
  reference_resolution_ids: string[]
  hotspot_ids: string[]
  snapshot_status: COMPLETE | PARTIAL | NEEDS_REVIEW | INSUFFICIENT_EVIDENCE
```

```yaml
ActorTrajectory:
  trajectory_id: string
  actor_id: string
  ordered_snapshot_ids: string[]
  transitions: TraitTransition[]
  trajectory_type: POSITIVE | NEGATIVE | MIXED | RESTORATIVE | DEGENERATIVE | UNRESOLVED | INSUFFICIENT_EVIDENCE
  confidence: HIGH | MEDIUM | LOW | UNKNOWN
  decision_lane: CLEAR | INTERPRETIVE | UNCERTAIN
  review: NONE | RECOMMENDED | REQUIRED
  evidence_refs: string[]
  hotspot_ids: string[]
  reasoning_note: string
```

### 21.1 Minimum Evidence Gate

```text
0 snapshot → no trajectory
1 static snapshot → INSUFFICIENT_EVIDENCE
1 snapshot + explicit start→end transition → classification allowed
2+ snapshots + direction clear → CLEAR possible
2+ snapshots + limited interpretation → INTERPRETIVE
material actor/state/time ambiguity → UNCERTAIN + Hotspot
```

Trait polarity 不得直接升级为 trajectory polarity。

---

## 22. Contradiction

```yaml
TraitContradiction:
  contradiction_id: string
  actor_id: string
  earlier_trait_ids: string[]
  later_trait_ids: string[]
  contradiction_type: TEMPORAL_CHANGE | SAME_SCOPE_CONFLICT | ANNOTATION_CONFLICT | OTHER
  evidence_refs: string[]
  interpretation: string
  resolution: PRESERVE_BOTH | TRANSITION | NEEDS_REVIEW
```

时间变化本身不是错误。不同时间的相反表现优先记录为 `TEMPORAL_CHANGE` 或 `TRANSITION`。

---

## 23. RelationalTraitAssertion Canonical 模板

```yaml
RelationalTraitAssertion:
  trait_id: string
  actor_id: string
  dimension: ActorTraitDimension
  value: string
  polarity: POSITIVE | NEGATIVE | MIXED | CONTEXT_DEPENDENT | UNKNOWN
  evidence_level: E3_EXPLICIT | E2_BEHAVIOR_SUPPORTED | E1_CONTEXTUAL_INFERENCE | E0_INSUFFICIENT
  confidence: HIGH | MEDIUM | LOW | UNKNOWN
  assertion_basis: ACTOR_ACTION | ACTOR_SPEECH | NARRATOR_STATEMENT | SOURCE_EVALUATION | QUOTED_EVALUATION | L2_OBSERVATION | SCRIPTURE_DISAMBIGUATION | INFERRED | NONE
  provenance_class: DIRECT | RULE_DERIVED | SEMANTIC_CLEAR | SEMANTIC_INFERRED | UNRESOLVED
  decision_lane: CLEAR | INTERPRETIVE | UNCERTAIN
  review: NONE | RECOMMENDED | REQUIRED
  l2_record_ids: string[]
  source_range: string
  evidence_refs: string[]
  source_evaluation_id: string | null
  derivation_rule_id: string | null
  depends_on_reference_ids: string[]
  depends_on_hotspot_ids: string[]
  entrustment_anchor_id: string | null
  update_operation: ADD | STRENGTHEN | WEAKEN | TRANSITION | CONTRADICT | CLOSE | NO_UPDATE
  temporal_scope: CURRENT_EVENT | CURRENT_STEP | CURRENT_STORY | CURRENT_PASSAGE
  reasoning_note: string
```

所有正式 Trait 必须存在于 `relational_traits[]`。Snapshot、SourceEvaluation 与其他对象只引用 Trait ID，不得成为 Trait 的替代容器。

---

## 24. Unresolved Candidate

```yaml
TraitCandidate:
  candidate_id: string
  actor_id: string | null
  proposed_dimension: ActorTraitDimension | null
  proposed_values: string[]
  l2_record_ids: string[]
  source_range: string
  evidence_refs: string[]
  why_unresolved: string
  blocked_by_reference_ids: string[]
  blocked_by_hotspot_ids: string[]
  review_priority: LOW | MEDIUM | HIGH
```

---

## 25. ScriptureLookup

```yaml
ScriptureLookup:
  lookup_id: string
  l2_record_id: string
  source_range: string
  reason: ADDRESS_VERIFICATION | ACTOR_COREFERENCE | OBJECT_REFERENCE | GROUP_REFERENCE | SPEAKER_RESOLUTION | ADDRESSEE_RESOLUTION | COMMAND_RESPONSE_VALIDATION | EVALUATION_TARGET | EVIDENCE_UPGRADE | OTHER
  source_used: KJV_TXT | KJV_XLSX | KJV_TXT_AND_XLSX | OTHER
  resolved_reference_ids: string[]
  hotspot_ids: string[]
  notes: string[]
```

---

## 26. ProtocolIssue

```yaml
ProtocolIssue:
  issue_id: string
  chapter: integer | null
  step_order: integer | null
  l2_record_id: string | null
  source_range: string | null
  protocol_section: string
  observed_case: string
  problem: string
  blocking: boolean
  suggested_amendment: string | null
```

运行中不得自行改协议来“解决” ProtocolIssue。

---

## 27. L3RelationalPackage Canonical 模板

```yaml
L3RelationalPackage:
  schema_version: brm.l3.relational.v0.6.2
  input_l2_schema_version_actual: string
  input_l2_admission_status: ADMITTED_EXACT | ADMITTED_COMPATIBLE | REVIEW_REQUIRED | REJECTED
  passage_address: PassageAddress
  actor_registry: ActorRegistryEntry[]
  relational_traits: RelationalTraitAssertion[]
  reference_resolutions: ReferenceResolution[]
  interpretive_hotspots: InterpretiveHotspot[]
  entrustment_anchors: EntrustmentAnchor[]
  actor_snapshots: ActorRelationalSnapshot[]
  actor_trajectories: ActorTrajectory[]
  source_evaluations: SourceEvaluation[]
  unknown_assessments: UnknownAssessment[]
  unresolved_candidates: TraitCandidate[]
  contradiction_log: TraitContradiction[]
  scripture_lookup_log: ScriptureLookup[]
  validation_log: ValidationIssue[]
  protocol_issues: ProtocolIssue[]
  execution_summary: L3ExecutionSummary
```

---

## 28. Execution Summary

```yaml
L3ExecutionSummary:
  range: string
  input_l2_schema_version_actual: string
  input_l2_admission_status: ADMITTED_EXACT | ADMITTED_COMPATIBLE | REVIEW_REQUIRED | REJECTED
  chapters_processed: integer
  l2_steps_processed: integer
  actors_identified: integer
  reference_resolutions: integer
  interpretive_hotspots: integer
  material_hotspots: integer
  clear_traits: integer
  interpretive_traits: integer
  uncertain_traits: integer
  unknown_assessments: integer
  unresolved_candidates: integer
  contradictions: integer
  scripture_lookups: integer
  protocol_issues: integer
  qa_queue_items: integer
  final_status: PASS | PASS_WITH_REVIEW_ITEMS | NEEDS_REVIEW | FAIL
  protocol_fit: SUFFICIENT | SUFFICIENT_WITH_AMENDMENTS | INSUFFICIENT
```

计数必须来自实际 canonical arrays，不得凭 Markdown 摘要估计。

Trait count authority：

```text
clear_traits
interpretive_traits
uncertain_traits
```

必须从 `relational_traits[]` 实际计算。

---

## 29. 输出一致性 Invariants

```text
L3-INV-01 L2_IDENTITY_PRESERVED
L3-INV-02 CHAPTER_STEP_ORDER_PRESERVED
L3-INV-03 EVERY_TRAIT_HAS_L2_RECORD
L3-INV-04 EVERY_TRAIT_HAS_SOURCE_RANGE
L3-INV-05 EVERY_TRAIT_HAS_PROVENANCE_CLASS
L3-INV-06 EVERY_TRAIT_HAS_DECISION_LANE
L3-INV-07 RULE_ID_REQUIRES_FULL_APPLICABILITY
L3-INV-08 MATERIAL_AMBIGUITY_BLOCKS_ONLY_DEPENDENTS
L3-INV-09 ENTRUSTMENT_USE_REQUIRES_ANCHOR
L3-INV-10 STATIC_SINGLE_SNAPSHOT_NOT_DIRECTIONAL_TRAJECTORY
L3-INV-11 EXTERNAL_EVALUATION_NOT_ACTOR_MOTIVE
L3-INV-12 UNKNOWN_NOT_USED_TO_FILL_MATRIX
L3-INV-13 HOTSPOT_IS_FIRST_CLASS_OUTPUT
L3-INV-14 NO_HIGHER_LAYER_ANALYSIS
L3-INV-15 SUMMARY_COUNTS_MATCH_PAYLOAD
L3-INV-16 IDS_UNIQUE_WITHIN_PACKAGE
L3-INV-17 REFERENCES_POINT_TO_EXISTING_IDS
L3-INV-18 L2_VERSION_ADMISSION_EXPLICIT
L3-INV-19 RELATIONAL_TRAITS_PRESENT_AND_COUNTED
L3-INV-20 FILTERING_NEVER_REORDERS_EVIDENCE
L3-INV-21 CONTRARY_EVIDENCE_NOT_SILENTLY_DROPPED
```

处理规则：

```text
L3-INV-01 or L3-INV-02 fail → FINAL_STATUS = FAIL
L3-INV-18 fail              → FINAL_STATUS >= NEEDS_REVIEW
L3-INV-19 fail              → FINAL_STATUS >= NEEDS_REVIEW
input admission = REJECTED  → FINAL_STATUS = FAIL
other core invariant fail   → FINAL_STATUS >= NEEDS_REVIEW
```

### 29.1 过滤与原序

L3 可以不为不相关内容生成 Trait，但不得删除原始输入或改变证据顺序：

```text
A → B → C → D
```

可以在某一问题范围内只生成 A、C、D 的 L3 assertion，但不得输出为 D、A、C，也不得隐藏 B 对 A/C/D 构成的直接反证。

---

## 30. ID 与引用完整性

v0.6.2 不冻结跨模型、跨运行的全局 semantic ID recipe，但要求：

- 同一 Package 内 ID 唯一；
- 所有引用必须指向 Package 中存在的对象；
- Snapshot trait reference 必须解析到 `relational_traits[]`；
- SourceEvaluation derived trait reference 必须解析到 `relational_traits[]`；
- 不得把随机 ID 稳定性解释成语义稳定性。

---

## 31. Batch Consistency

相同 L2、协议、Scripture evidence 与 profile 下，应尽量保持：

- Actor identity decisions；
- ReferenceResolution；
- Rule applicability；
- Decision Lane；
- Provenance Class；
- UNKNOWN / NO_UPDATE；
- Hotspot detection；
- contradiction preservation。

允许 reasoning prose 变化。结构结果明显变化时应记录 batch delta。

---

## 32. QA Queue

自动进入复核：

- all UNCERTAIN；
- all MATERIAL / STRUCTURE_CHANGING hotspots；
- all unresolved candidates；
- all same-scope conflicts；
- all MIXED trajectories；
- all SourceEvaluation-derived E3 traits；
- all EXCEEDS_AUTHORIZATION；
- all CLAIMS_OWNERSHIP；
- all entrustment-use traits；
- all LOW-confidence INTERPRETIVE traits；
- all protocol issues；
- all REVIEW_REQUIRED admissions。

CLEAR 普通结果不要求逐条人工复核，可抽样。

---

## 33. Input Validation 顺序

```text
1. Read declared L2 schema version.
2. Execute L2CompatibilityAdmission.
3. Verify L2 identity/order/provenance/required observations.
4. Record input_l2_schema_version_actual.
5. Record input_l2_admission_status.
6. Only then begin L3 semantic extraction.
```

禁止：

- 看见字段“看起来差不多”就自动兼容；
- 为通过 L3 而修改 L2 schema version；
- 把 compatibility review 错写成 L2 semantic error。

---

## 34. AI 执行流程

1. **Input Validation**：执行版本准入、字段、顺序与 provenance 检查。
2. **建立 Actor Registry**：只登记证据支持的 Actor、Group、Role。
3. **Reference Scan**：扫描代词、群体、省略主宾语、speaker、addressee。
4. **建立 Actor × Step 时间线**：保持原序。
5. **SemanticEventCandidate**：必要时内部建立，不改 L2。
6. **Trait Sparsity Check**：先判断 NO_RECORD、NO_UPDATE、UNKNOWN。
7. **Trait Candidate**：逐维度检查，每 Actor × Step 最多 3 个主 Trait。
8. **Decision Lane**：CLEAR、INTERPRETIVE、UNCERTAIN。
9. **Rule Gate**：挂 Rule ID 前完整验证前置条件。
10. **Special Gates**：Entrustment、SourceEvaluation、Reference、Authority、Ownership。
11. **Dependency Propagation**：只阻断依赖歧义的 assertion。
12. **Snapshot**：仅在存在关系状态信息时建立。
13. **Trajectory**：执行 minimum evidence gate。
14. **Contradiction**：区分 temporal change 与 same-scope conflict。
15. **Hotspot Queue**：保存材料性歧义。
16. **QA**：检查全部 Invariants、计数与引用。
17. **Output**：一个 canonical Package、Batch QA Summary 和 Hotspot Review Queue。

---

## 35. 硬性禁止事项

AI 不得：

- 由身份直接推断关系状态；
- 由空间接近直接推断信任；
- 由听见直接推断接受；
- 由接受帮助直接推断顺服；
- 由质问直接推断骄傲；
- 由沉默直接推断拒绝；
- 由成功直接推断认可；
- 由失败直接推断拒绝；
- 由职位直接推断合法授权；
- 把一次表现写成人物永久人格；
- 猜测隐藏动机；
- 把命令中的应然状态当成主体实际状态；
- 把来源评价升级为被评价者自己的意图；
- 为填满字段消除 UNKNOWN；
- 删除混合表现或反证；
- 为形成漂亮 trajectory 合并群体或重排证据；
- 因最终结果符合预期而倒推中间状态；
- 静默选择材料性代词、对象或群体歧义；
- 借用不适用的 Rule ID；
- 没有 EntrustmentAnchor 就生成 entrustment-use Trait；
- 把单一静态 Snapshot 判成 directional trajectory；
- 在 L3 中执行任何六链、四镜或方向映射；
- 把研究假设自动固化为 runtime requirement。

---

## 36. Fail-Closed Conditions

以下歧义如果会实质改变 Trait，禁止猜测：

```text
Actor identity / coreference
object / group reference
speaker / addressee
action ownership
command target
evaluation target
temporal ordering
authority source
entrustment source
ownership source
```

使用：

```text
UNKNOWN
UNRESOLVED_CANDIDATE
INTERPRETIVE_HOTSPOT
REVIEW_REQUIRED
```

只关闭依赖项，不关闭无关 CLEAR 提取。

---

## 37. 最终状态判定

### PASS

主要内容自动完成，无 required review，且无 blocking protocol/invariant issue。

### PASS_WITH_REVIEW_ITEMS

大部分 CLEAR/INTERPRETIVE 提取成功，少量材料性 Hotspot 或 Unresolved 被正确隔离。

### NEEDS_REVIEW

存在较广泛结构性歧义、关键 invariant issue、`REVIEW_REQUIRED` admission，或大量输出依赖未解决元素。

### FAIL

L2 identity/order 被破坏、输入被拒绝，或协议无法安全产生有效 L3。

少数 Hotspot 本身不构成 FAIL。

---

## 38. COMPACT_CANONICAL 输出

单一持久化 Markdown 必须包含：

- metadata；
- input L2 admission decision；
- actor_registry；
- relational_traits；
- reference_resolutions；
- interpretive_hotspots；
- entrustment_anchors；
- compact snapshots；
- compact trajectories；
- source_evaluations；
- unknown_assessments；
- unresolved_candidates；
- contradiction_log；
- scripture_lookup_log；
- validation_log；
- protocol_issues；
- execution_summary；
- Batch QA Summary；
- InterpretiveHotspot Review Queue。

不得让 Trait 只散落在 Snapshot 或人类可读表中而缺少正式 package 容器。

---

## 39. Batch QA Summary 模板

```markdown
# L3 Batch QA Summary

## Input admission
- Declared L2 schema: ...
- Admission status: ...

## Automatic clear extraction
- CLEAR traits: ...
- no-review items: ...

## Interpretive queue
- INTERPRETIVE traits: ...
- review recommended: ...

## Required review queue
- UNCERTAIN traits: ...
- material hotspots: ...
- unresolved candidates: ...
- contradictions: ...
- SourceEvaluation-derived E3: ...
- entrustment-use traits: ...

## Protocol health
- protocol issues: ...
- invariant failures: ...
- structural deltas: ...
```

---

## 40. InterpretiveHotspot 人工复核模板

```markdown
### HOTSPOT-{id}
- 地址：{source_range}
- L2 Record：{l2_record_ids}
- 类型：{hotspot_type}
- 表达式：{expression}
- 影响：{semantic_impact}
- 状态：{resolution_status}
- 优先级：{review_priority}

#### 候选读法 A
- 解释：...
- 支持：...
- 反对：...
- 若采用，将改变：...

#### 候选读法 B
- 解释：...
- 支持：...
- 反对：...
- 若采用，将改变：...

#### 自动处理
- preferred_reading: null / ...
- blocked assertions: ...
- 未受影响并继续生成的 L3: ...
```

---

## 41. v0.6.2 一致性检查

```text
CHECK-01 actual L2 version recorded
CHECK-02 admission status recorded
CHECK-03 compatibility never assumed silently
CHECK-04 relational_traits[] exists
CHECK-05 every trait_id unique
CHECK-06 every Snapshot trait reference resolves to relational_traits[]
CHECK-07 every SourceEvaluation derived trait reference resolves
CHECK-08 clear/interpretive/uncertain counts derive from relational_traits[]
CHECK-09 L3-INV-01..21 all evaluated
CHECK-10 Chapter and Step order preserved
CHECK-11 contrary evidence not silently removed
CHECK-12 no higher-layer analysis emitted as L3
CHECK-13 all canonical array counts match execution_summary
CHECK-14 all IDs and references resolve within package
```

---

## 42. AI 执行口令

```text
PROFILE = DEEP_L3_BATCH
PROTOCOL = brm.l3.relational.v0.6.2

Primary objective:
Extract clear L3 semantics at high throughput while making all material interpretation explicit.

1. Preserve frozen L2 identity, Chapter order, Step order, source range and raw observations.
2. Read and record the actual L2 schema version.
3. Apply L2CompatibilityAdmission explicitly; never rewrite the declared version.
4. Put every formal Trait in relational_traits[].
5. Extract CLEAR meanings instead of overusing UNKNOWN.
6. Label every inference with provenance_class, decision_lane and review status.
7. Detect Actor/Object/Pronoun/Group/Speaker/Addressee ambiguity.
8. If alternatives materially change L3, create InterpretiveHotspot; do not choose silently.
9. Block only assertions that depend on unresolved ambiguity.
10. Use Scripture only for verification/disambiguation; never rebuild L2 from Scripture.
11. Use Rule IDs only when every required precondition is satisfied.
12. Entrustment-use traits require EntrustmentAnchor.
13. A single static snapshot does not justify a directional trajectory.
14. Preserve UNKNOWN, NO_UPDATE, temporal change, mixed states, contradictions and unresolved candidates.
15. Preserve source order; filtering may omit assertions but may not reorder evidence.
16. Never remove contrary evidence to protect a model.
17. Do not execute six-chain, four-mirror, alignment, Story Function, Chapter Theme, Coverage or Matcher.
18. Compute Trait summary counts from relational_traits[] only.
19. Validate L3-INV-01 through L3-INV-21.
20. Output one L3RelationalPackage plus Batch QA Summary and InterpretiveHotspot Review Queue.
```

---

## 43. 最短定义

> **保持原序，锁定谁对谁做什么、对象怎样变化以及关系怎样变化；简单关系直接提取，有限解释明确标注，真正影响结构的多义保留为 InterpretiveHotspot。所有正式 Trait 进入 relational_traits[]；不确定性只能阻断依赖它的结论，不得偷换主体、对象、状态、归属或来源，也不得阻止其他清楚内容被批量提取。**

---

## 44. v0.6.2 状态

```yaml
VERSION: BRM_L3_V0.6.2_COMPLETE
DOCUMENT_ROLE: SINGLE_CURRENT_IMPLEMENTATION_AUTHORITY
PATCH_REQUIRED: NO
HISTORICAL_COMPATIBILITY_REQUIRED: NO
L2_ADMISSION_EXPLICIT: YES
RELATIONAL_TRAITS_CANONICAL: YES
HIGHER_LAYER_ALIGNMENT_IN_L3: PROHIBITED
EVIDENCE_ORDER_PRESERVED: YES
CONTRARY_EVIDENCE_PRESERVED: YES
INVARIANT_COUNT: 21
```

---

## 45. Alignment Evidence Interface downstream boundary

### 45.1 Downstream contract relationship

`L3RelationalPackage` is an upstream semantic-evidence package for the separately versioned Alignment Evidence Interface (AEI).

The authoritative downstream interface is maintained separately as:

```text
BRM Alignment Evidence Interface v0.1
```

L3 stops at relational semantic extraction. L3 does **not**:

- fix an alignment address for downstream comparison;
- fix an alignment question for downstream comparison;
- select or exclude evidence for a fixed alignment question;
- construct an ordered alignment comparison sequence;
- perform omission-continuity assessment for alignment selection;
- package counterevidence for a Direction judgment;
- determine alignment readiness;
- classify evidence as direction support or conflict;
- perform Direction, six-chain, four-mirror or higher correspondence judgment.

The downstream boundary is:

```text
L2 Evidence Preservation
        ↓
L3 Relational Semantic Extraction
        ↓ produces
L3RelationalPackage
        ↓ consumed under explicit dependency
Alignment Evidence Interface
        ↓ produces
AlignmentEvidenceBundle
        ↓
Future Direction / Chain Comparison
```

### 45.2 Projection boundary

```text
AEI may project existing L3 semantics.
AEI may not create missing L3 semantics.
```

Accordingly:

- L3 owns the semantic meaning of ActorRegistry entries, ReferenceResolutions, RelationalTraits, InterpretiveHotspots, EntrustmentAnchors, SourceEvaluations, Snapshots, Trajectories, contradictions and unresolved semantic objects;
- AEI may reference and project those objects according to its own separately versioned contract;
- AEI may not rewrite an L3-owned semantic object;
- L3 may not precompute an AEI relevance decision;
- L3 does not guarantee that `L3RelationalPackage` alone is sufficient for alignment comparison;
- alignment readiness is determined only by separately versioned AEI admission, binding, projection, order-preserving selection, continuity and coverage rules.

### 45.3 No narrative-ordering authority transfer

L3 preserves and exposes upstream evidential order, but it does not authorize AEI or any downstream layer to reinterpret semantic importance as source order.

```text
L3 evidence order ≠ downstream semantic convenience order
```

AEI must derive any comparison sequence from admitted source order under its own order-preservation contract.

### 45.4 Cross-contract ownership

| Object / responsibility | Normative owner |
|---|---|
| L2 identity, raw observations, source range, provenance | BRM L2 Observation Contract |
| ActorRegistry, ReferenceResolution, RelationalTrait, InterpretiveHotspot | BRM L3 v0.6.2 |
| EntrustmentAnchor, SourceEvaluation, Snapshot, Trajectory | BRM L3 v0.6.2 |
| L2/L3 package binding | Alignment Evidence Interface |
| fixed-question relevance | Alignment Evidence Interface |
| ordered comparison sequence | Alignment Evidence Interface |
| omission-continuity assessment | Alignment Evidence Interface |
| counterevidence packaging | Alignment Evidence Interface |
| direction/support/conflict judgment | Future Direction Contract |
| six-chain, four-mirror, higher correspondence | Separately authorized higher-layer contract |

Rules:

```text
AEI cannot modify an L3-owned semantic object.
L3 cannot precompute an AEI relevance decision.
Neither L3 nor AEI can perform Direction judgment.
```

### 45.5 Version compatibility

L3 does not declare future AEI or future L3 versions compatible by implication.

A downstream interface must explicitly declare the L3 versions it supports. If L3 is later revised, downstream compatibility must be revalidated rather than inferred from type-name similarity.

### 45.6 Cross-contract consistency expectation

Repository implementation should maintain an automated L3 ↔ AEI contract consistency test that verifies, at minimum:

1. the AEI-declared supported L3 contract version;
2. the canonical `L3RelationalPackage` contract name and version;
3. every AEI-referenced L3 object type exists in the supported L3 contract;
4. every AEI L3 reference resolves to a legal upstream object type;
5. every `StateRelationProjection.source_type` used by AEI has a legal L3 source;
6. AEI does not create or redefine L3 semantics;
7. L3 does not emit Direction, six-chain, four-mirror or higher-correspondence judgments;
8. AEI likewise does not emit those judgments;
9. no shared field or referenced identifier is assigned conflicting semantics across the two contracts.

### 45.7 Production-boundary clarification status

This section is a **non-schema production-boundary clarification** for v0.6.2. It does not add fields to `L3Input`, `L3RelationalPackage`, Trait vocabulary, identity rules or existing L3 enums.

```yaml
DOWNSTREAM_AEI_RECOGNIZED: YES
AEI_SCHEMA_EMBEDDED_IN_L3: NO
AEI_RELEVANCE_PRECOMPUTED_BY_L3: NO
L3_PACKAGE_ALONE_IMPLIES_ALIGNMENT_READINESS: NO
CROSS_CONTRACT_OWNERSHIP_EXPLICIT: YES
CROSS_CONTRACT_COMPATIBILITY_EXPLICIT: YES
DIRECTION_JUDGMENT_IN_L3: PROHIBITED
```



---

## 46. Canonical filename and supersession rule

```yaml
CANONICAL_FILENAME: BRM_L3_v0.6.2_Complete.md
VERSION_REMAINS: brm.l3.relational.v0.6.2
CURRENT_COMPLETE_AUTHORITY: YES
SAME_VERSION_OLDER_COPIES: SUPERSEDED
PRODUCTION_BOUNDARY_CLARIFICATION_INTEGRATED: YES
SEPARATE_CLARIFICATION_DOCUMENT_REQUIRED: NO
```

Implementations and Agents should treat the file named `BRM_L3_v0.6.2_Complete.md` as the single current Complete authority for L3 v0.6.2. A same-version file with an older or descriptive suffix is not a second authoritative contract once its clarification has been integrated here.
