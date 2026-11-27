# 机械文本事实与研究解释隔离技术规范

## 1. 文档状态

| 字段 | 值 |
|---|---|
| 规范代号 | `MECHANICAL-FACT-RESEARCH-ISOLATION` |
| 版本 | `1.0.0-rc2` |
| 状态 | `READY_FOR_INDEPENDENT_REAUDIT` |
| 首个适用阶段 | V0.6-A Keyword Concordance Core |
| 规范性质 | 跨阶段架构约束 |

## 2. 核心分层

```text
Scripture Source
↓
Mechanical Concordance
↓
Research Interpretation
↓
Independent Audit / Freeze
↓
Presentation
```

下游研究或展示状态 MUST NOT 反向改变 Scripture 或 mechanical occurrence。

## 3. 核心不变量

### INV-CNC-001 Text Factuality
Concordance 只报告机械文本匹配，不产生研究推断。

### INV-CNC-002 Span Fidelity
每个 occurrence 的 span MUST 精确对应调用者提供的、来自同一个 authoritative Repository-backed Verse context 的 exact `Verse.text`。调用者 MUST 保证 `workCode`、canonical Scripture location、`verseNumber` 与 `verseText` 来自同一个 Repository-backed 上下文。Concordance Core 只验证提供文本上的机械匹配，不建立 durable source provenance。

```ts
verseText.slice(matchStart, matchStart + matchLength) === searchTerm.text
```

`matchStart` 与 `matchLength` 使用 UTF-16 code units。

### INV-CNC-003 Research Independence
相同 Scripture mechanical input、SearchTerm 与 MatchingSemanticsVersion MUST 产生相同 occurrence 结果。

### INV-CNC-004 Interpretive Isolation
Concordance Core MUST NOT 接收 Research、Classification、Alignment、颜色、2/3 分组或 hypothesis 作为 matching input。

### INV-CNC-005 No Reverse Influence
Research、Audit、Presentation MUST NOT 修改上游 occurrence 或 Scripture 语义。

### INV-CNC-006 No Automatic Alignment
`KeywordOccurrence` MUST NOT 自动产生 Alignment、Observation、Evidence、Mutation 或 StateFact。

### INV-CNC-007 No Automatic Classification Inheritance
Term judgment 与 occurrence judgment 是独立事实，MUST NOT 默认继承、覆盖或汇总。

### INV-CNC-008 Absence Is Not Neutral
没有 classification record 表示 unclassified；明确 `neutral` 才表示已判断为中性。

### INV-CNC-009 Location Is Not Provenance
`KeywordOccurrence` 是 search-result value object。即使调用者正确满足 authoritative input-binding precondition，该绑定也只证明本次调用输入的一致性。`KeywordOccurrence` MUST NOT 单独充当 durable source identity、durable research identity、research provenance 或 Evidence。V0.6-A MUST NOT 定义 `OccurrenceTargetIdentity`。

## 4. Matching Semantics Version

```ts
export type ConcordanceMatchingSemanticsVersion =
  "exact-substring-utf16-v1";
```

`exact-substring-utf16-v1` MUST 同时表示：

- exact substring；
- case-sensitive；
- no Unicode normalization；
- no simplified/traditional conversion；
- no stemming；
- no synonym expansion；
- no tokenization；
- Verse-local；
- literal punctuation；
- literal whitespace；
- overlapping matches preserved；
- UTF-16 code-unit spans。

冻结后的 semantics version MUST NOT 静默改变。

## 5. SearchTerm

```ts
export interface SearchTerm {
  readonly text: string;
}
```

SearchTerm MUST 非空，并按 ECMAScript Unicode-aware regular-expression whitespace semantics 至少包含一个 `/\S/u` 可识别的非空白字符。规范判定为：

```ts
/\S/u.test(text)
```

该规则只用于 validation。MUST NOT trim、normalize、case-fold、简繁转换、删除标点、压缩空格或改变原始字符串。

例如 `"相争"` 与 `" 相争 "` 是两个不同合法 SearchTerm。

## 6. KeywordOccurrence

```ts
export interface KeywordOccurrence {
  readonly workCode: string;
  readonly absoluteChapterNumber: number;
  readonly verseNumber: number;
  readonly matchStart: number;
  readonly matchLength: number;
}
```

- `workCode` MUST 非空。
- Scripture domain 保留 canonical coordinate validity 和 mathematics 的定义权。
- Concordance MUST NOT 自建 absolute-Chapter 或 Verse validity。
- `matchStart` MUST 是非负安全整数。
- `matchLength` MUST 是正安全整数，并对 `matchVerse` 结果等于 `searchTerm.text.length`。
- Occurrence MUST NOT 存储 Scripture text、matched text、snippet、storageId、legacy offsets、hash、classification、color、Evidence 或 durable research ID。

## 7. Authoritative Input-Binding Precondition

V0.6-A Core MUST NOT 读取 BibleRepository。`MatchVerseInput` 的调用者 MUST 提供一个已绑定的一致机械上下文：

- `workCode` 来自 selected authoritative Repository-backed Work；
- `absoluteChapterNumber` 来自该 Work 的 authoritative Repository-backed Chapter；
- `verseNumber` 与 `verseText` 来自属于该 Chapter 和 Work 的同一个 authoritative Repository-backed Verse。

调用者 MUST NOT 将一个 Verse 的文本与另一个 Work、Chapter 或 Verse coordinate 组合。

V0.6-A MUST NOT 新增或要求一个当前不存在的 Scripture Verse-coordinate validator/type。Concordance Core 消费 caller 已绑定的输入，MUST NOT 复制 canonical range 或 Scripture coordinate mathematics。

违反该前置条件属于 caller-contract violation，MUST NOT 被解释为合法 zero-match，也 MUST NOT 被升级为 durable provenance validation。

## 8. Matching API

```ts
export interface MatchVerseInput {
  readonly workCode: string;
  readonly absoluteChapterNumber: number;
  readonly verseNumber: number;
  readonly verseText: string;
  readonly searchTerm: SearchTerm;
  readonly semanticsVersion: ConcordanceMatchingSemanticsVersion;
}

export type MatchVerseInvalidReason =
  | "invalid-search-term"
  | "empty-work-code"
  | "unsupported-semantics-version";

export type MatchVerseResult =
  | {
      readonly status: "ok";
      readonly occurrences: readonly KeywordOccurrence[];
    }
  | {
      readonly status: "invalid-input";
      readonly reason: MatchVerseInvalidReason;
    };

export function matchVerse(input: MatchVerseInput): MatchVerseResult;
```

合法 zero-match MUST 返回：

```ts
{ status: "ok", occurrences: [] }
```

Concordance-owned invalid input MUST 返回 `invalid-input`，不得伪装为成功空结果。

## 9. Validation Ownership

Concordance-owned validation：

- SearchTerm validity；
- non-empty `workCode`；
- supported MatchingSemanticsVersion；
- matching/span consistency。

Scripture-owned validity：

- canonical absolute-Chapter coordinate；
- Verse coordinate；
- Scripture coordinate mathematics。

V0.6-A 不新增 Verse validator/type。caller 满足 authoritative binding precondition，Concordance 不重新判定 Scripture coordinate validity。

## 10. Matching Behavior

V0.6-A 的 matcher 仅处理一个 exact `Verse.text`；whole-Work traversal 属于 V0.6-B。

Overlapping matches MUST preserved。

```text
term = "aa"
text = "aaa"
→ start 0 length 2
→ start 1 length 2
```

## 11. Occurrence Ordering

V0.6-A MUST 定义纯 mechanical comparator：

```ts
export function compareKeywordOccurrences(
  left: KeywordOccurrence,
  right: KeywordOccurrence,
): number;
```

排序 MUST 为：

```text
absoluteChapterNumber ASC
→ verseNumber ASC
→ matchStart ASC
```

V0.6-B whole-Work traversal MUST 复用该 comparator，不得重新定义 canonical Concordance ordering。

## 12. Research / Classification / Presentation Boundary

V0.6-A MUST NOT 实现 ResearchTerm、classification、颜色、RelationAssessment、Evidence 或持久化。

未来 Term-level judgment 与 occurrence-level judgment 必须保持独立，不得自动继承。颜色只能属于 Presentation，不能成为 domain classification value。

## 13. AI Information Boundary

Mechanical Concordance 只应获得完成 mechanical matching 所需信息。不得输入预期红绿、2/3 阵营、positive/negative keyword list、positional hypothesis 或 theological conclusion。

不得依靠“保持客观”作为唯一防护，应优先使用 input/type/module isolation、pure functions、deterministic tests、independent audit 和 freeze discipline。

## 14. Module / Dependency Boundary

建议 V0.6-A：

```text
src/core/concordance/
├── SearchTerm.ts
├── KeywordOccurrence.ts
├── MatchingSemanticsVersion.ts
├── matchVerse.ts
├── occurrenceOrdering.ts
└── index.ts
```

Concordance Core MUST NOT 依赖 Application、Platform、React、Browser、Capacitor、SQLite、History、Research、Classification、FTS 或 tokenizer。

## 15. Verification Matrix

### 15.1 SearchTerm

MUST 覆盖 empty、space-only、tab-only、newline-only、NBSP-only、IDEOGRAPHIC SPACE-only rejection；ZERO WIDTH SPACE 按 frozen ECMAScript `/\S/u` 行为；leading/trailing/internal whitespace 保留；no trim；no normalize。

### 15.2 Exact Matching

MUST 覆盖 zero、one、multiple、overlapping、full-Verse、case sensitivity、literal punctuation/whitespace、no simplification/traditional conversion、no normalization。

### 15.3 UTF-16 Span Fidelity

MUST 覆盖 BMP Chinese、Latin、surrogate pair、supplementary CJK、emoji、combining sequence，并验证 exact `slice(start, start + length)`。

### 15.4 Source Binding and Coordinate Ownership

设计/集成审计 MUST 验证 caller contract 绑定 workCode、Chapter coordinate、verseNumber、verseText 到同一个 authoritative Repository-backed Verse context；Core 不读取 Repository；不新增 Verse validator；不复制 Scripture range/validity。

### 15.5 Ordering

MUST 直接测试 `compareKeywordOccurrences` 按 absoluteChapterNumber、verseNumber、matchStart 排序。

### 15.6 Invalid Input Versus Zero Match

MUST 覆盖：

- valid + no match → `ok` + empty occurrences；
- invalid SearchTerm → `invalid-input / invalid-search-term`；
- empty workCode → `invalid-input / empty-work-code`；
- unsupported runtime semantics → `invalid-input / unsupported-semantics-version`；
- invalid input MUST NOT 表示为成功 `[]`。

### 15.7 Research Independence

通过两种证据：

1. behavioral determinism：相同 mechanical input + SearchTerm + semantics version → 相同 occurrence output；
2. architecture isolation：Core 无依赖路径访问 Research、Classification、Alignment、Presentation/color 或 positional hypothesis。

## 16. Specification / Implementation Timing

```text
RC2
↓
Independent Specification Re-Audit
↓
Specification ACCEPTED / FROZEN
```

Specification freeze 本身不修改 AGENTS.md。

之后若授权 V0.6-A implementation：

```text
先更新 AGENTS.md
↓
写入 approved V0.6-A implementation contract
↓
V0.6-A CURRENT
↓
implementation
```

实施完成后：

```text
focused tests
↓
full regression
↓
dependency audit
↓
behavior audit
↓
AGENTS.md reconciliation
↓
V0.6-A implementation freeze
```

## 17. 明确非目标

RC2 不定义或实现：

- OccurrenceTargetIdentity；
- ResearchClaim；
- EvidenceLink；
- RelationAssessment schema；
- durable research provenance；
- content-identity handoff；
- content hashing/index invalidation implementation；
- FTS/tokenizer；
- multi-term queries；
- AI confidence；
- automatic classification；
- automatic pattern interpretation。

## 18. RC1 → RC2 修订记录

| Audit ID | RC2 disposition |
|---|---|
| SPEC-001 | 增加 authoritative Repository-backed Verse caller binding；Core 不依赖 Repository，input binding 不等于 durable provenance。 |
| SPEC-002 | `matchVerse` 使用显式 `ok | invalid-input`；合法零命中与非法输入分离。 |
| SPEC-003 | 删除对不存在 Verse validator/type 的依赖；Scripture 保留 coordinate authority，caller 提供 bound context。 |
| SPEC-004 | V0.6-A 正式定义 `compareKeywordOccurrences`；V0.6-B 只复用。 |
| SPEC-005 | SearchTerm whitespace validation 固定为 ECMAScript `/\S/u`，且 validation 不改变原始字符串。 |

## 19. RC2 状态

`MECHANICAL-FACT-RESEARCH-ISOLATION 1.0.0-rc2` 的下一步只有：

```text
Independent Specification Re-Audit
```

在复核通过前：

- MUST NOT 修改 AGENTS.md；
- MUST NOT 实现 V0.6-A；
- MUST NOT 开始 V0.6-B/C/D；
- MUST NOT 扩展未来 Research schema。
