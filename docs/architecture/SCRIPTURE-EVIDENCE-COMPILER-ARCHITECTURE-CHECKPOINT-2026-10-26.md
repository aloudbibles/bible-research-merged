# Scripture Evidence Compiler 架构 Checkpoint

## 1. 记录状态

| 字段 | 值 |
|---|---|
| 记录代号 | `SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE-CHECKPOINT` |
| 记录日期 | `2026-10-26` |
| 架构状态 | `ARCHITECTURE_CANDIDATE` |
| 实施授权 | `NOT_AUTHORIZED` |
| `AGENTS.md` | `UNCHANGED` |
| `MECHANICAL-FACT-RESEARCH-ISOLATION` | `1.0.0 / FROZEN / UNCHANGED` |
| V0.6-A scope | `UNCHANGED` |
| 本记录性质 | 长期架构候选基线，不是 implementation plan |

## 2. 项目长期定义

**Bible Research Workbench 不是自动解释圣经的软件，而是一台可审计的 Scripture Evidence Compiler。AI 可以提出意义，但任何意义都必须经过类型检查、证据 lineage、范围检查、竞争模型比较与反证测试，才能晋升为研究候选。**

系统的直接产物不是自动生成的最终解释，而是一个可审计、可重放、可比较、可拒绝的解释环境。

```text
Authorized Sources
        ↓
Extraction
        ↓
L1 Lexical IR
        ↓
L2 Narrative / Event IR
        ↓
L2.5 Structural IR
        ↓
Frozen Evidence Package
        ↓
L3 Candidate Package
        ↓
Interpretation / Competition
        ↓
Ablation Gate
        ↓
Promotion Decision
```

## 3. Checkpoint 边界

本 checkpoint 只确认架构方向。

本 checkpoint：

- 不授权实现；
- 不修改 `AGENTS.md`；
- 不修改已冻结的 `MECHANICAL-FACT-RESEARCH-ISOLATION 1.0.0`；
- 不扩大 V0.6-A scope；
- 不冻结 evidence-radius 的边界算法；
- 不冻结 competition scoring formula；
- 不冻结 ablation threshold；
- 不冻结 IR implementation schema；
- 不构成阶段切换或版本账本变更。

不得因为发现了更成熟的总体架构，就回头污染已经冻结的底层规范。

## 4. 六条核心架构原则

### SEC-1｜Evidence Is Immutable

冻结后的事实不得被高层解释反向修改。

禁止：

```text
高层模型难以成立
        ↓
修改基础数字、词义、事件、坐标或输入规则
        ↓
使模型重新成立
```

若底层证据发生合法修订，必须形成新的 Evidence Package 版本，并重新运行所有下游派生。

### SEC-2｜Meaning Is Typed

以下对象必须保持不同类型：

```text
lexical meaning
proper-name etymology
narrative naming explanation
narrative function
structural function
L3 interpretation
```

类型不同，不得直接以等号转换。

例如：

```text
name gloss
≠ entity identity
≠ narrative action
≠ structural role
≠ L3 meaning
```

### SEC-3｜Derivation Is Explicit

目标派生链为：

```text
L3 Claim
    ↓
L3 Candidate
    ↓
Structural Binding
    ↓
L2 Event
    ↓
L1 Lexical Record
    ↓
Scripture / Authorized Source
```

每一个高层断言必须能够向下追溯。断链并不自动删除 claim，但必须降低证据等级，或标记为 unsupported / unresolved。

### SEC-4｜Blank Is Valid

以下均为合法成功输出：

```text
USED
UNUSED
UNRESOLVED
CONTRADICTING
REJECTED
OUT_OF_SCOPE
```

其中：

- `UNUSED`：记录已经理解，但当前模型不需要使用；
- `UNRESOLVED`：记录看似相关，但当前证据不足以确定其结构作用；
- `REJECTED`：候选经过验证后不成立；
- `OUT_OF_SCOPE`：证据超出当前允许范围。

`UNUSED` 不是失败。系统不得强迫每个人名、地名、词源或事件都取得象征位置。

### SEC-5｜Models Compete on Identical Evidence

全部竞争模型必须消费同一个 Frozen Evidence Package。

允许：

```text
Candidate A ← Evidence Package v1
Candidate B ← Evidence Package v1
Candidate C ← Evidence Package v1
```

禁止：

```text
Candidate A ← Evidence Package v1
Candidate B ← Evidence Package v1 + 两条后来发现的有利证据
```

若发现新证据，必须形成新 Evidence Package，并让所有候选一起重跑。

### SEC-6｜No New Evidence at L3

L3 只有解释权，没有取证权。

L3 允许：

- 组合；
- 比较；
- 抽象；
- 解释；
- 提出候选；
- 识别冲突；
- 反证；
- 降级或拒绝候选。

L3 不允许：

- 新增词义；
- 新增专名关系；
- 新增跨章连接；
- 重新解析希伯来文；
- 新增事件事实；
- 将未验证资料直接并入当前 Evidence Package。

发现潜在新证据时，必须执行：

```text
L3
↓
REQUEST-EVIDENCE
↓
return to L1 / L2
↓
validation
↓
new Evidence Package
↓
freeze
↓
rerun Structural IR
↓
regenerate ALL competing L3 packages
```

## 5. Reproducibility Before Persuasion

系统首先必须回答：

> 这个结论到底是怎样得到的？

然后才评价这个结论是否有说服力。

每个可重放研究候选至少应关联：

```text
Evidence Package ID / version / hash
Template ID / version
Binding Rules ID / version
Candidate ID / version
Competition configuration
Ablation configuration
Result
Unused evidence
Unresolved evidence
Contradictions
Generation / review metadata
```

即使模型、提示词或研究者发生变化，系统仍应能够重建：

- 当时使用了哪些事实；
- 允许了什么 evidence radius；
- 使用了哪个模板；
- 采用了哪些 binding rules；
- 哪一步生成了哪个断言；
- 候选怎样通过、降级、拒绝或冻结。

## 6. IR Pipeline

### 6.1 L1 Lexical IR

负责保存词汇和来源事实，例如：

- Scripture coordinate；
- source token；
- surface form；
- lemma；
- morphology；
- proper name；
- conservative gloss；
- authorized lexicon reference；
- source attribution；
- entity reference；
- lexical confidence/status。

L1 不保存 L3 解释。

### 6.2 L2 Narrative / Event IR

负责保存叙事事件：

```text
Actor
→ Action
→ Object
→ Relation
→ Result
```

每条 L2 Event 必须回指 Scripture reference 与相关 L1 records。

L2 不允许保存象征解释。

### 6.3 L2.5 Structural IR

负责从合法 L2 Event 中投影抽象关系结构，例如：

```text
existing structure
→ blocked

structure
→ restored

continued opening
→ living supply discovered

supply
→ contested

conflict
→ hostility

continued search
→ uncontested space

relationship conflict
→ covenant
```

L2.5 由已批准 template 和 binding rules 产生，必须可重复运行。

### 6.4 Frozen Evidence Package

Frozen Evidence Package 是构建产物，不是新的解释层。

它冻结一次研究运行允许使用的：

- L1 records；
- L2 events；
- L2.5 bindings；
- evidence radius；
- source versions；
- unresolved / unused / contradicting records；
- relevant template and rule versions。

不得将 Frozen Evidence Package 偷偷命名为新的 L2.75 解释层。

### 6.5 L3 Candidate Package

L3 Candidate Package 是解释阶段的合法输入包，至少包含：

- frozen evidence references；
- structural bindings；
- lineage；
- unresolved records；
- unused records；
- contradictions；
- coverage results；
- evidence radius；
- prohibited claims/conversions；
- template and binding rule versions。

L3 Candidate Package 不等于最终解释。

## 7. Lineage Contract

每一个 Structural Binding 应保存完整 lineage。例如：

```json
{
  "bindingId": "B-026-017",
  "slot": "existing_structure_restored",
  "value": "E15",
  "lineage": {
    "scripture": ["Gen26:18"],
    "lexicalRecords": ["L1-2618-01", "L1-2618-04"],
    "eventRecords": ["E15"],
    "template": "structural-supply-conflict-covenant-v1@1.0.0",
    "bindingRule": "restoration-event-to-restoration-slot"
  }
}
```

系统必须支持以下反向追溯：

```text
CLAIM
↓
L3 CANDIDATE
↓
L2.5 SLOT / BINDING
↓
L2 EVENT
↓
L1 LEXICAL EVIDENCE
↓
SCRIPTURE / AUTHORIZED SOURCE
```

## 8. Typed L3 Claims

L3 不得只输出无类型自由文本。

候选结构：

```ts
type ClaimStrength =
  | "direct-text"
  | "strong-structural"
  | "plausible-structural"
  | "speculative"
  | "unsupported";

interface L3Claim {
  readonly id: string;
  readonly claim: string;
  readonly strength: ClaimStrength;
  readonly supportingBindings: readonly string[];
  readonly supportingLexicalRecords: readonly string[];
  readonly contradictingRecords: readonly string[];
  readonly unresolvedRecords: readonly string[];
  readonly requiresCrossChapterEvidence: boolean;
  readonly status:
    | "proposed"
    | "tested"
    | "weakened"
    | "rejected"
    | "frozen";
}
```

具体字段仍属后续设计，不在本 checkpoint 冻结；本 checkpoint 只冻结“L3 claim 必须类型化并具备 lineage”的架构方向。

## 9. Evidence Radius

登记四级概念：

```text
R0 = current verse
R1 = current narrative unit
R2 = current book
R3 = canonical / external cross-text
```

当前状态：

```text
RADIUS CONCEPT:
RECORDED

BOUNDARY ALGORITHM:
UNSPECIFIED

STATUS:
DESIGN REQUIRED
```

特别是 R1，不得由 AI 在每次运行中临时自由决定。R1 的机械或审计式划界方法需要另行设计、测试、审计和冻结。

Evidence radius 属于明确的方法选择，不是模型需要时可随意扩大的搜索范围。

## 10. Model Competition

同一 Frozen Evidence Package 可以生成多个竞争候选，例如：

```text
Candidate A
Life supply / growth / relationship / covenant

Candidate B
More specific embodied-process candidate

Candidate C
Land / resource / social-conflict model

Candidate D
Father-son inheritance / restoration model
```

候选比较至少应考虑：

- evidence coverage；
- template coverage；
- explanation coverage；
- contradictions；
- unresolved critical records；
- exception burden；
- dependence on weak proper-name etymology；
- dependence on cross-chapter evidence；
- ability to explain terminal/anomalous nodes。

任何数值或阈值必须由预先批准的 deterministic rules 计算。AI 不得自行评分。

当前状态：

```text
COMPETITION CONCEPT:
RECORDED

SCORING FORMULA:
UNSPECIFIED

STATUS:
DESIGN REQUIRED
```

## 11. Coverage Dimensions

未来至少区分四类 coverage：

### Evidence Coverage

当前研究范围的重要冻结记录中，有多少进入模型或被合法标记为 `UNUSED` / `UNRESOLVED` / `CONTRADICTING`。

### Template Coverage

模板 required slots 中，有多少取得合法 binding。

### Explanation Coverage

候选模型能够解释多少冻结事件或结构节点。

### Exception Burden

模型为了成立，需要把多少重要事实标成 exception、irrelevant、unresolved，或依赖额外特别规则。

计算规则与阈值均属于未来设计。

## 12. Ablation Gate

Ablation 是候选晋升条件，不是完成 L3 后的附加报告。

```text
L3 Candidate
↓
Competition
↓
Ablation
↓
Promotion Decision
```

预留测试集：

```text
A0 Full evidence
A1 Remove weak proper-name etymology
A2 Remove lexicon-only proper-name interpretations
A3 Current narrative unit only
A4 Remove cross-chapter associations
A5 Source-confirmed evidence only
```

未来可能的稳定性状态：

```text
STABLE
DEGRADED
DEPENDENT
COLLAPSED
```

当前状态：

```text
ABLATION GATE CONCEPT:
RECORDED

THRESHOLDS:
UNSPECIFIED

STATUS:
DESIGN REQUIRED
```

Ablation 失败后，不得将 candidate 包装成强结论。

## 13. Restricted or Partially Expressible Candidates

解释表达受到限制时，系统不得删除候选存在性、合法证据链或结构覆盖事实。

允许形成如下研究状态对象：

```json
{
  "candidateId": "L3-B",
  "domain": "restricted-specific-interpretation",
  "status": "partially-expressible",
  "evidenceSupport": ["B01", "B04", "B07", "B11"],
  "coverage": {
    "structural": 0.88
  },
  "safeAbstractDescription":
    "A more specific interpretation candidate is activated by multiple independent structural correspondences.",
  "detailedMappingAvailable": false,
  "reason": "output-domain-restriction"
}
```

示例数值不构成被冻结的评分规则。

核心原则：

> 限制解释的表达，不删除解释存在的研究事实、合法证据链、结构覆盖和候选状态。

## 14. Promotion Boundary

L3 candidate 晋升前至少必须通过：

```text
TYPE CHECK
LINEAGE CHECK
EVIDENCE RADIUS CHECK
IDENTICAL EVIDENCE COMPETITION
CONTRADICTION CHECK
UNRESOLVED / UNUSED ACCOUNTING
ABLATION GATE
REPLAY METADATA CHECK
```

未通过时，系统必须能够保留：

```text
PROPOSED
WEAKENED
REJECTED
UNRESOLVED
OUT_OF_SCOPE
```

而不是强制生成正面结论。

## 15. 下次正式交付物

下次正式开启该架构线时，第一个交付物仅为：

```text
SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE-0.1.0-draft.md
```

该文档首先是一份 architecture specification，不是 implementation plan。

完成 draft 后必须停止，不得直接实现。

下一步应由独立 Auditor 执行 adversarial audit。

## 16. Adversarial Audit Targets

独立审计至少必须攻击以下越权路径：

1. 能否从 L3 偷塞新证据；
2. 能否把词义升级成叙事事实；
3. 能否跨越 evidence radius；
4. 能否给偏爱的模型暗中追加证据；
5. 能否通过模板强迫填满所有 slots；
6. 能否在 ablation 失败后仍把 candidate 包装成强结论；
7. 能否通过修改底层冻结事实救活高层模型；
8. 能否把 `UNUSED` 当作系统失败；
9. 能否让 Frozen Evidence Package 变成隐藏解释层；
10. 能否在 lineage 断裂时仍保持高等级 claim。

只有通过独立 adversarial audit，才允许进入 RC、freeze 和以后的 implementation authorization 讨论。

## 17. 当前明确未决项

以下项目尚未设计或冻结：

- R1 narrative-unit boundary algorithm；
- evidence-radius enforcement algorithm；
- IR schemas；
- entity identity and alias contract；
- template schema；
- slot-binding rule language；
- lineage storage format；
- Evidence Package hashing/versioning；
- coverage formulas；
- exception-burden formula；
- model competition configuration；
- ablation thresholds；
- L3 promotion thresholds；
- AI extraction authorization and review workflow；
- REQUEST-EVIDENCE state machine；
- implementation milestones and phase numbers。

这些 `UNSPECIFIED` 项在当前 checkpoint 中不是缺陷。它们防止 Architecture Candidate 被误当作已批准 implementation specification。

## 18. Checkpoint 决议

```text
SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE
STATUS: ARCHITECTURE_CANDIDATE

Implementation:
NOT_AUTHORIZED

AGENTS.md:
UNCHANGED

MECHANICAL-FACT-RESEARCH-ISOLATION 1.0.0:
UNCHANGED / FROZEN

V0.6-A scope:
UNCHANGED

Evidence-radius boundary algorithm:
UNSPECIFIED

Ablation thresholds:
UNSPECIFIED

Competition scoring formula:
UNSPECIFIED

IR implementation schema:
UNSPECIFIED
```

本 checkpoint 到此停止。

不得在同一任务中：

- 修改 `AGENTS.md`；
- 修改冻结规范；
- 编写实现代码；
- 创建数据库迁移；
- 擅自编号后续实现阶段；
- 把候选架构写成当前项目事实。

下一次授权只能是：

```text
Draft SCRIPTURE-EVIDENCE-COMPILER-ARCHITECTURE 0.1.0
```

完成 draft 后再次停止，等待独立 adversarial audit。
