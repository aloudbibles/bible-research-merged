# 机械文本事实与研究解释隔离技术规范

## 1. 文档状态

| 字段 | 值 |
|---|---|
| 规范名称 | 机械文本事实与研究解释隔离技术规范 |
| 规范代号 | `MECHANICAL-FACT-RESEARCH-ISOLATION` |
| 版本 | `1.0.0-rc1` |
| 状态 | `READY_FOR_INDEPENDENT_AUDIT` |
| 适用项目 | Bible Research Workbench |
| 首个适用阶段 | V0.6-A Keyword Concordance Core |
| 规范性质 | 跨阶段架构约束 |
| 修改 Scripture 合同 | 否 |
| 修改 BibleRepository 合同 | 否 |
| 修改 Comparison History 合同 | 否 |
| 引入研究分类实现 | 否 |
| 引入持久化 | 否 |

---

## 2. 规范目的

本规范用于防止以下内容互相污染：

1. 经文源文本；
2. 机械文本匹配结果；
3. 研究者或 AI 作出的解释和判断；
4. 审计后冻结的研究结果；
5. 颜色、图标、标签和其他展示方式。

本规范不假设人或 AI 能够完全消除预设。

本规范通过以下机制限制预设对事实层的影响：

```text
信息隔离
+
职责分离
+
单向依赖
+
机械可重现性
+
独立审计
+
冻结后不可回写
```

---

## 3. 规范性关键词

- **MUST**：必须满足，不满足即构成规范违反。
- **MUST NOT**：绝对禁止。
- **SHOULD**：原则上应满足，偏离时必须给出明确理由。
- **SHOULD NOT**：原则上不应采用，采用时必须给出明确理由。
- **MAY**：允许但不要求。
- **UNSPECIFIED**：本版本不作规定，必须由后续规范另行决定。

除代码标识符外，正文中的“必须”“不得”“应”“不应”“可以”分别对应上述规范性关键词。

---

## 4. 适用范围

### 4.1 本规范适用于

- `SearchTerm`；
- `KeywordOccurrence`；
- Keyword Concordance Core；
- Concordance Application Search；
- Concordance UI；
- 未来 `ResearchTerm`；
- Term-level research judgment；
- occurrence-level research judgment；
- 动词－关系研究；
- Observation、Evidence、Hypothesis、Conclusion；
- AI 辅助分析与审计；
- 研究分类的颜色和视觉展示；
- 未来派生搜索索引。

### 4.2 本规范不直接定义

- BibleRepository 遍历方法；
- 搜索 UI；
- HistoryCause 扩展；
- 研究记录持久化；
- occurrence 的持久身份；
- FTS、tokenizer 或索引技术；
- RelationAssessment 的正式字段；
- 方向状态机的新 Gate 或新枚举；
- 红绿标签的自动判定算法。

### 4.3 不修改的冻结边界

本规范不得修改：

- Scripture source domain；
- frozen canonical Scripture coordinate contract；
- BibleRepository；
- V0.5-A Comparison History Core；
- V0.5-B Comparison History UI + Replay；
- 已冻结研究方法的 Gate、枚举、冻结和审计纪律。

Scripture coordinate validity 的定义权属于 Scripture domain。Concordance 只能消费或复用该冻结合同，不得建立第二套 canonical coordinate validity。

---

## 5. 分层架构

系统必须保持以下单向层级：

```text
Layer 1
Scripture Source
↓
经验证的 Verse.text
```

```text
Layer 2
Mechanical Concordance
↓
SearchTerm
↓
KeywordOccurrence[]
```

```text
Layer 3
Research Interpretation
↓
Actor / Event / Reference
↓
Observation / Alignment / Evidence / Hypothesis
```

```text
Layer 4
Audit and Freeze
↓
Independent Audit
↓
Revision
↓
Independent Recheck
↓
Frozen Result
```

```text
Layer 5
Presentation
↓
颜色 / 图标 / 标签 / 分组 / 可视化
```

允许的语义依赖方向为：

```text
Presentation
↓
Frozen Research Result
↓
Research Interpretation
↓
KeywordOccurrence
↓
Verse.text
```

任何下游层不得反向改变上游层的机械语义结果。

---

## 6. 核心不变量

### 6.1 INV-CNC-001：Text Factuality

Concordance 只报告机械文本匹配。

```text
Concordance reports textual matches only.
Concordance makes no research inference.
```

Concordance Core 不得判断或输出研究阵营、Alignment、Observation、Evidence、Hypothesis、Conclusion 或神学方向。

### 6.2 INV-CNC-002：Span Fidelity

每个 occurrence span 必须精确对应所选 Work 当前返回的 `Verse.text`。

`matchStart` 和 `matchLength` 定义为相对于精确 `Verse.text` 的 UTF-16 code-unit offsets。

必须满足：

```ts
verse.text.slice(
  occurrence.matchStart,
  occurrence.matchStart + occurrence.matchLength,
) === searchTerm.text;
```

不得使用 UTF-8 byte offsets、legacy byte/character ranges、normalized text offsets、token offsets 或展示文本 offsets 替代。

### 6.3 INV-CNC-003：Research Independence

研究层的变化不得改变机械 occurrence 集合。

在 Scripture content、SearchTerm 与 MatchingSemanticsVersion 不变时，occurrence 数量、位置、span 与顺序必须保持确定性。

### 6.4 INV-CNC-004：Interpretive Isolation

Concordance Core 不得接收或依赖研究解释作为匹配输入。

如果一个执行层可以在不知道研究假设的情况下完成工作，研究假设就不得提供给该执行层。

### 6.5 INV-CNC-005：No Reverse Influence

传播方向只能是：

```text
Scripture
↓
Occurrence
↓
Research
↓
Audit / Freeze
↓
Presentation
```

Presentation、Classification、Hypothesis 或预期结论不得反向修改 occurrence 或 Scripture。

### 6.6 INV-CNC-006：No Automatic Alignment

`KeywordOccurrence` 不得自动生成 EventBasis、Alignment、Mutation、StateFact、Observation、Evidence 或研究分类。

```text
KeywordOccurrence ≠ EventBasis
KeywordOccurrence ≠ Alignment
```

### 6.7 INV-CNC-007：No Automatic Classification Inheritance

Term classification 与 occurrence classification 是两个独立研究事实。

领域层不得默认实现：

```ts
effectiveClassification =
  occurrenceClassification ?? termClassification;
```

不得自动继承、覆盖、传播或汇总。

### 6.8 INV-CNC-008：Absence Is Not Neutral

```text
没有 classification record
= unclassified
```

```text
classification = neutral
= 研究者已明确判断为中性
```

尚未研究、证据不足、`PENDING_CONTEXT`、未进入或不适用不得自动转换为 `neutral`。

### 6.9 INV-CNC-009：Location Is Not Provenance

`KeywordOccurrence` 只标识在特定 Scripture content 与 MatchingSemanticsVersion 下观察到机械文本匹配的位置和值。

`KeywordOccurrence` 本身不得被当作：

- durable Scripture source identity；
- durable research identity；
- research provenance；
- Evidence；
- 历史 source content 的永久证明；
- 当前 source-content identity 的证明。

`workCode + absoluteChapterNumber + verseNumber + matchStart + matchLength` 只描述机械搜索结果位置；它不能证明是哪一组不可变源字节产生了该值。

未来持久 research provenance 或 durable occurrence targeting 必须另行批准 identity/locator contract。

V0.6-A MUST NOT 定义 `OccurrenceTargetIdentity`。

---

## 7. Matching Semantics Version

### 7.1 正式版本类型

```ts
export type ConcordanceMatchingSemanticsVersion =
  "exact-substring-utf16-v1";
```

### 7.2 `exact-substring-utf16-v1` 定义

该语义版本必须同时满足：

- exact substring；
- case-sensitive；
- no Unicode normalization；
- no simplified/traditional conversion；
- no stemming；
- no synonym expansion；
- no tokenization；
- Verse-local matching；
- literal punctuation；
- literal whitespace；
- overlapping matches preserved；
- UTF-16 code-unit spans。

### 7.3 版本稳定性

已冻结 MatchingSemanticsVersion 的行为不得静默改变。

未来若加入大小写折叠、Unicode normalization、简繁映射、token search、morphology 或其他匹配规则，必须建立新的 semantics version。

`MatchingSemanticsVersion` 不存入每个 `KeywordOccurrence`。

机械重现的概念输入为：

```text
Scripture content
+
SearchTerm
+
MatchingSemanticsVersion
→
KeywordOccurrence[]
```

研究分类不参与重现输入。

---

## 8. SearchTerm 技术合同

### 8.1 概念接口

```ts
export interface SearchTerm {
  readonly text: string;
}
```

实现可以使用 branded type、class 或 factory，但必须保持本节语义。

### 8.2 合法性

SearchTerm 必须：

- 非空；
- 至少包含一个非空白字符。

### 8.3 Validation Is Not Normalization

SearchTerm 构造只能验证，不得标准化。

禁止自动执行：

```ts
text.trim();
text.normalize();
text.toLowerCase();
text.toUpperCase();
```

也不得自动执行简繁转换、标点删除、空格压缩、stemming、同义词扩展、词根归并或 tokenization。

因此：

```text
"相争"
```

和：

```text
" 相争 "
```

是两个不同的合法 SearchTerm，只要后者并非纯空白。

---

## 9. KeywordOccurrence 技术合同

### 9.1 数据结构

```ts
export interface KeywordOccurrence {
  readonly workCode: string;
  readonly absoluteChapterNumber: number;
  readonly verseNumber: number;
  readonly matchStart: number;
  readonly matchLength: number;
}
```

### 9.2 字段职责

#### `workCode`

- 必须为非空字符串；
- 标识 occurrence 所属 Bible Work；
- 不得由 filesystem path、storageId 或 legacy ID 替代。

#### `absoluteChapterNumber`

- 必须是 frozen Scripture domain 认可的 canonical absolute-chapter coordinate；
- Concordance 不得自行定义其有效范围；
- Concordance 不得复制 Scripture canonical coordinate mathematics。

#### `verseNumber`

- 必须是 frozen Scripture domain 认可的 Verse coordinate；
- Concordance 不得建立第二套 Verse coordinate validity；
- 不得从 storageId、数组位置或 legacy row position 推导。

#### `matchStart`

- 必须为非负安全整数；
- 单位为 UTF-16 code units；
- 相对于 exact `Verse.text`。

#### `matchLength`

- 必须为正安全整数；
- 单位为 UTF-16 code units；
- 对由 `matchVerse` 产生的 occurrence，必须等于 `searchTerm.text.length`。

### 9.3 禁止字段

V0.6-A 的 `KeywordOccurrence` 不得包含：

- `bookNumber`；
- `chapterNumber`；
- Book title / abbreviation；
- formatted Scripture reference；
- matched text；
- context snippet；
- Verse text；
- storageId；
- legacy `_id`；
- byte/legacy character offsets；
- SHA-256；
- filesystem path；
- classification；
- color；
- Observation；
- Evidence；
- durable research ID。

### 9.4 Value Object 边界

`KeywordOccurrence` 是 search-result value object，不是未来持久化研究判断的 durable identity。

合法文本版本更新可能移动 span；同一 Verse 中也可能出现多个相同文本。因此持久 occurrence-level research judgment 需要另行设计 durable locator/identity。

---

## 10. 匹配语义

### 10.1 V0.6-A 搜索单元

V0.6-A matching function 只匹配提供给函数的单个 exact `Verse.text`。

Whole-Work traversal 属于 V0.6-B。

### 10.2 精确规则

匹配必须遵守 `exact-substring-utf16-v1`。

不得跨 Verse、Chapter 或 Book 拼接匹配。

### 10.3 Overlapping Matches

必须保留重叠匹配。

```text
SearchTerm = "aa"
Verse.text = "aaa"
```

结果必须为：

```text
start 0, length 2
start 1, length 2
```

一次命中后继续位置必须允许从 `previousMatchStart + 1` 再查找。

### 10.4 单一性

在同一机械输入下，同一 `matchStart` 只能产生一个 occurrence。

---

## 11. Matching API

### 11.1 建议 API

```ts
export interface MatchVerseInput {
  readonly workCode: string;
  readonly absoluteChapterNumber: number;
  readonly verseNumber: number;
  readonly verseText: string;
  readonly searchTerm: SearchTerm;
  readonly semanticsVersion: ConcordanceMatchingSemanticsVersion;
}

export function matchVerse(
  input: MatchVerseInput,
): readonly KeywordOccurrence[];
```

### 11.2 Validation Ownership

#### Concordance-owned validation

Concordance 负责：

- SearchTerm 合法性；
- `workCode` 非空；
- matching/span 自身的一致性；
- 支持的 `MatchingSemanticsVersion`。

#### Scripture-owned validation

Scripture domain 负责：

- canonical absolute-chapter coordinate validity；
- Verse coordinate validity；
- Scripture coordinate mathematics。

`matchVerse` 必须消费已经由 Scripture Core 认可的 coordinate，或复用现有 frozen Scripture validator/type。

`matchVerse` MUST NOT 重新实现 Scripture coordinate range 或 canonical mathematics。

### 11.3 纯函数要求

`matchVerse` 必须为确定性纯函数。

相同 mechanical input 与相同 semantics version 必须产生相同输出。

不得依赖：

- 当前时间；
- mutable global state；
- locale-dependent research settings；
- UI state；
- research state；
- color configuration；
- filesystem；
- database；
- network；
- random state。

---

## 12. 结果排序

### 12.1 单一 Work 的标准顺序

完整 Concordance occurrence 结果必须按：

```text
absoluteChapterNumber ASC
→ verseNumber ASC
→ matchStart ASC
```

### 12.2 禁止影响 Core 排序的内容

以下内容不得改变原始 mechanical ordering：

- classification；
- Term；
- frequency；
- relevance；
- Book title；
- color；
- Actor；
-阵营；
- Alignment；
- candidate transform；
- positional hypothesis；
-研究重要性。

### 12.3 Multi-Work

V0.6-A 不定义多 Work 搜索结果排序。

---

## 13. 研究分类边界

V0.6-A 不实现 classification。

未来可独立设计：

```ts
export type ResearchClassification =
  | "resistance-to-God"
  | "obedience-to-God"
  | "neutral";
```

推荐：

```text
不存在 classification record
= unclassified
```

而不是把 `unclassified` 与 `neutral` 合并。

暂不加入 `glorifies-God`、`self-oriented`、`toward-God`、`2-side`、`3-side` 等值。

这些可能属于不同研究维度，必须另行设计。

---

## 14. Classification 与 Presentation 分离

未来 UI MAY 将：

```text
resistance-to-God → red
obedience-to-God  → green
neutral           → neutral/gray
unclassified      → default/unmarked
```

但颜色只属于 Presentation。

禁止：

```ts
classification = "red";
classification = "green";
```

分类 UI 必须提供非颜色表达，例如可读文字或 accessible label。

---

## 15. Term 与 Occurrence Research Judgment

Term-level judgment 与 occurrence-level judgment 是两个独立事实。

Core 不得定义自动继承或覆盖语义。

未来即使两者同时存在：

- occurrence 不自动继承 Term judgment；
- Term judgment 不自动由 occurrence 汇总；
- occurrence judgment 不自动改写 Term judgment；
- UI 如何联合展示必须另行批准。

---

## 16. 动词－关系研究边界

不得建立固定词性方向：

```text
预备 = 正
相争 = 反
知道 = 正
```

未来关系研究 MAY 考虑：

```text
Actor
+
ActionPredicate
+
ActionObject
+
ActionRecipient
+
Purpose
+
Reference
+
Applicability
+
EventBasis
+
Textual / Divine Verdict
```

但这些全部属于 Research 层，不得进入 V0.6-A Concordance Core。

未来“动词－关系字典”必须是已分析案例的研究索引，而不是根据 verb string 直接生成 Alignment 的裁判。

---

## 17. 与既有研究方法的接口

Concordance 的职责只有：

```text
文本项在哪里？
```

Research preparation 可以进一步问：

```text
这里可能是谁在做什么？
```

正式研究方法再审核 Reference、Applicability、EventBasis、Semantic Match、Domain 与 Alignment。

因此 `KeywordOccurrence` 不得直接形成：

- EventBasisMode；
- Event Semantic Match；
- Domain Support；
- AlignmentEligibility；
- Alignment；
- Mutation；
- StateFact；
- SystemState。

---

## 18. AI 信息边界

### 18.1 Mechanical Concordance 输入

Mechanical Concordance 执行者只应获得完成机械匹配所需信息：

- SearchTerm；
- Work identity；
- validated canonical Verse location；
- exact `Verse.text`；
- MatchingSemanticsVersion。

### 18.2 禁止输入

不得向 Mechanical Concordance 提供：

- 预期红绿分类；
- 2/3 阵营答案；
- positive/negative keyword list；
- 哪些 occurrence 应被保留；
- positional-pattern 预期；
- theological conclusion；
- Evidence/Hypothesis 目标。

### 18.3 防护方式

不得仅依赖提示词“保持客观”。

优先使用：

- 类型隔离；
- 模块隔离；
- 输入隔离；
- 单向依赖；
- pure functions；
- deterministic tests；
- independent audit；
- freeze discipline。

---

## 19. 分析、审计、修订与冻结分离

涉及研究解释时，应采用：

```text
Analysis Draft
↓
Independent Audit
↓
Revision
↓
Independent Recheck
↓
Frozen Result
```

分析执行者不得自行宣布独立审计通过；审计执行者不得静默重写分析；修订执行者必须保存差异；冻结结果不得被后续证据静默回写。

V0.6-A 的 Mechanical Concordance 本身不执行研究分类，但后续研究功能必须遵守该职责分离原则。

---

## 20. 模块与依赖约束

### 20.1 V0.6-A 建议模块

```text
src/core/concordance/
├── SearchTerm.ts
├── KeywordOccurrence.ts
├── MatchingSemanticsVersion.ts
├── matchVerse.ts
├── occurrenceOrdering.ts
└── index.ts
```

具体文件可调整，职责不得漂移。

### 20.2 Core 允许依赖

Concordance Core MAY 依赖：

- 基础 TypeScript；
- frozen Scripture coordinate types/validators；
- 必要的 Core validation utility。

### 20.3 Core 禁止依赖

Concordance Core MUST NOT 依赖：

- React；
- App；
- Application layer；
- Platform；
- concrete BibleRepository implementation；
- SQLite / SQL.js；
- Browser API；
- Capacitor；
- filesystem；
- Comparison History；
- Observation / Evidence；
- ResearchTerm；
- classification；
- color；
- FTS；
- tokenizer。

---

## 21. V0.6-A 验证矩阵

### 21.1 SearchTerm Validation

必须覆盖：

- empty string rejected；
- whitespace-only rejected；
- tab-only rejected；
- newline-only rejected；
- one Chinese character accepted；
- phrase accepted；
- leading whitespace preserved；
- trailing whitespace preserved；
- repeated internal whitespace preserved；
- punctuation preserved；
- no trim；
- no normalize。

### 21.2 Exact Matching

必须覆盖：

- zero match；
- one match；
- multiple matches；
- multiple matches in one Verse；
- overlapping matches；
- query longer than Verse.text；
- query equal to complete Verse.text；
- strict case sensitivity；
- no simplified/traditional conversion；
- no Unicode normalization；
- literal punctuation；
- literal whitespace。

### 21.3 UTF-16 Span Fidelity

必须覆盖：

- BMP Chinese；
- Latin；
- surrogate pair；
- supplementary CJK；
- emoji / other surrogate-pair character；
- combining sequence；
- exact `slice(start, start + length)` restoration。

### 21.4 Coordinate Ownership Integration

测试可以验证当前 frozen Scripture coordinate 边界，但测试理由必须是 Concordance 消费 Scripture-owned validity，而不是 Concordance 定义范围。

禁止在 Concordance 测试中把复制的 Scripture range 作为第二套 authority。

### 21.5 Ordering

必须覆盖：

```text
absoluteChapterNumber
→ verseNumber
→ matchStart
```

排序不得依赖 research metadata。

### 21.6 Research Independence Verification

Research Independence 通过两类证据验证。

#### A. Behavioral determinism

```text
same Scripture mechanical input
+
same SearchTerm
+
same MatchingSemanticsVersion
→
same occurrence output
```

#### B. Architecture isolation

依赖审计必须证明 `src/core/concordance/` 无法访问：

- Research state；
- Classification；
- Observation / Evidence；
- Alignment；
- Presentation / colors；
- positional hypotheses。

不得为了测试 independence 而人为把 V0.6-A 不存在的 classification/color 输入引入 Core API。

### 21.7 No Automatic Inference

给定任何 SearchTerm，Concordance 不得产生 classification、Alignment、Observation 或 Evidence。

---

## 22. 依赖方向审计

V0.6-A 必须证明 `src/core/concordance/` 没有导入：

- `src/application/`；
- `src/platform/`；
- `src/components/`；
- `src/App.tsx`；
- React；
- Comparison History；
- Research persistence；
- FTS/tokenizer libraries。

同时确认 coordinate validation 只依赖 frozen Scripture-owned types/validators，而不是 Concordance 中复制的 canonical range logic。

---

## 23. 规范、AGENTS.md 与实施时间点

### 23.1 Specification Approval

流程：

```text
Draft specification
↓
Independent specification audit
↓
Specification ACCEPTED / FROZEN
```

Specification approval 本身不要求修改 `AGENTS.md`。

### 23.2 Implementation Authorization

在授权开始 V0.6-A 实现之前：

```text
先更新 AGENTS.md
↓
写入已批准的 V0.6-A implementation contract
↓
消除旧 phase/status 冲突
↓
V0.6-A becomes CURRENT
↓
然后才能实施
```

### 23.3 Implementation Freeze

实现完成后：

```text
implementation
↓
focused tests
↓
full regression
↓
dependency audit
↓
actual behavior audit
↓
AGENTS.md reconciliation
↓
V0.6-A implementation freeze
```

设计规范冻结和实施阶段冻结是两个不同 checkpoint。

---

## 24. V0.6-A 验收条件

V0.6-A implementation 只有在以下条件全部满足时才能冻结：

- approved SearchTerm validation implemented；
- `exact-substring-utf16-v1` implemented without drift；
- overlapping matches pass；
- UTF-16 span fidelity passes；
- canonical ordering passes；
- Scripture-owned coordinate validity reused；
- no competing coordinate authority introduced；
- no Repository dependency in Core matching；
- no Research dependency；
- no Presentation dependency；
- no classification dependency；
- `KeywordOccurrence` not used as durable research identity；
- no automatic classification；
- no automatic Alignment；
- no classification inheritance；
- focused tests pass；
- full regression passes；
- dependency audit passes；
- production build passes；
- `git diff --check` passes；
- implementation-time `AGENTS.md` was updated before coding；
- final `AGENTS.md` reconciles actual behavior before freeze。

---

## 25. 被拒绝的设计

### 25.1 Keyword 固有正负性

拒绝：`Keyword → positive / negative`。

### 25.2 Concordance 自动分类

拒绝：`Search → occurrence → red/green`。

### 25.3 Term classification 自动继承

拒绝：`occurrenceClassification ?? termClassification` 作为领域默认语义。

### 25.4 颜色作为领域语义

拒绝：`classification = "red"`。

### 25.5 Concordance 直接写入 Alignment

拒绝：`KeywordOccurrence → Alignment`。

### 25.6 Concordance 自建 Scripture coordinate validity

拒绝：在 Concordance 内复制 canonical absolute-chapter range、Book/chapter mathematics 或 Verse coordinate authority。

### 25.7 同一 AI 自行分析并自审冻结

对于解释性研究，拒绝把“生成判断、独立审计、修订、终局冻结”压成同一无隔离步骤。

---

## 26. 明确非目标

本规范当前不定义或实现：

- ResearchClaim；
- EvidenceLink；
- RelationAssessment schema；
- OccurrenceTargetIdentity；
- durable research provenance；
- content-identity handoff；
- content hashing implementation；
- index invalidation implementation；
- FTS；
- tokenizer；
- multi-term queries；
- AI confidence；
- automatic classification；
- automatic pattern interpretation。

这些内容即使未来需要，也必须通过独立版本设计，不得塞入本规范 1.0.0。

---

## 27. 规范摘要与冻结声明

### 27.1 核心架构

```text
事实层尽可能无知
↓
研究层允许提出判断
↓
审计层专门检查越界
↓
冻结层保存通过后的状态
↓
展示层表达结果但不生成结果
```

### 27.2 核心不变量

```text
INV-CNC-001  Text Factuality
INV-CNC-002  Span Fidelity
INV-CNC-003  Research Independence
INV-CNC-004  Interpretive Isolation
INV-CNC-005  No Reverse Influence
INV-CNC-006  No Automatic Alignment
INV-CNC-007  No Automatic Classification Inheritance
INV-CNC-008  Absence Is Not Neutral
INV-CNC-009  Location Is Not Provenance
```

### 27.3 冻结声明模板

```text
规范名称：
机械文本事实与研究解释隔离技术规范

规范版本：
[填写版本]

状态：
[PROPOSED / ACCEPTED / FROZEN]

MatchingSemanticsVersion：
exact-substring-utf16-v1

修改 Scripture 合同：
否

修改 BibleRepository：
否

修改 Comparison History：
否

引入研究分类实现：
否

核心冻结纪律：
研究模型、分类、颜色、Alignment、positional hypothesis 或其他解释层变化，
不得反向改变由相同 Scripture content、SearchTerm 与
MatchingSemanticsVersion 产生的 mechanical occurrence 结果。

coordinate ownership：
Scripture domain 定义 canonical coordinate validity；Concordance 仅消费或复用，
不得建立第二套 Scripture coordinate authority。

location/provenance discipline：
KeywordOccurrence 是 search-result value object，不能单独充当 durable source identity、
research provenance、Evidence 或 durable research identity。

修订规则：
任何规范性行为更改必须建立新版本并记录差异，不得静默回写已冻结版本。
```

### 27.4 RC1 状态

`MECHANICAL-FACT-RESEARCH-ISOLATION 1.0.0-rc1` 的下一步只允许：

```text
Independent Specification Audit
```

在独立规范审计完成前：

- 不扩展未来 Research schema；
- 不定义 OccurrenceTargetIdentity；
- 不实现 V0.6-A；
- 不修改 AGENTS.md；
- 不开始 V0.6-B/C/D。
