# Bible Research Workbench
## GitHub Copilot Agent 数据库驱动 P3 试运行完整规范 V1

**文档状态：PROPOSED / BOUNDED PILOT**  
**适用项目：Bible Research Workbench（BRM）**  
**目标：在不改动现有 Fingerprint 语义资产与生产 UI 的前提下，让 GitHub Copilot coding agent 基于现有 SQLite 数据库运行一次可复现的 P3 结构匹配实验，并记录时间、上下文规模与可取得的成本信号。**

---

## 1. 是否值得现在做

### 决策

```text
GO — 仅限“只读数据库 + Node CLI + 单一 P3 配对 + 文件输出”的受限试运行。
NO-GO — 现在不应直接做生产 UI、数据库迁移、自动写回 Research、全圣经批处理或模型供应商绑定。
```

### 理由

1. P1已经证明 Fingerprint 能定位问题生成接口。
2. P2/V3.1已经证明完整矩阵、候选规范化、原文后收窄和语义去重可以降低模板膨胀。
3. BRM已经拥有只读的 KJV schema-v2 Fingerprint SQLite 资产和应用层读取边界，不必再手工粘贴大型 Fingerprint。
4. P3可用于检验不同文体组合下，数据库驱动读取是否保持相同审计纪律。
5. 单一配对足以测量端到端运行时间、产物大小、模型调用记录和人工审阅成本代理指标，不需要先建设完整产品功能。

---

## 2. 不在本次范围内

本试运行不得：

- 修改 `assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite`；
- 修改 schema v2 或执行 migration；
- 写入 Scripture、History、Research 或 Fingerprint；
- 修改现有浏览器 UI；
- 改变 Work 选择、Fingerprint 颜色或 Step 交互；
- 发布新的模型名称为产品依赖；
- 自动运行全部1,189章配对；
- 把候选关系写回正式研究数据库；
- 把模型输出视为神学终审；
- 把模型供应商显示的账户账单金额伪装成工具可独立计算的成本。

---

## 3. P3输入锁定

P3的书名、章号、absolute chapter number和映射结果必须由运行清单明确提供，不得从旧Pilot文件、文件名、聊天记录或模型记忆猜测。

建议运行清单：

```json
{
  "runId": "p3-gca-db-v1",
  "workCode": "KJV",
  "chapterA": {
    "bookCode": "Ezek",
    "chapter": 12,
    "absoluteChapter": null
  },
  "chapterB": {
    "bookCode": "2Thess",
    "chapter": 2,
    "absoluteChapter": null
  },
  "mapping": {
    "formula": "(1932-n)%1189",
    "inputAbsoluteChapter": null,
    "expectedMappedChapter": null,
    "resultZeroPolicy": "MUST_BE_EXPLICIT"
  },
  "protocolVersion": "V3.1+P2-C01-C06-PATCH-01",
  "modelRequested": "GPT 6 Luna",
  "modelActual": "MUST_BE_RECORDED_BY_RUNNER",
  "mode": "READ_ONLY_BOUNDED_PILOT"
}
```

所有 `null` 值必须由用户用已确认数字替换。Agent不得补猜。

如果所请求模型在实际运行环境中不可选择，运行器必须：

```text
停止，或由用户明确选择替代模型；
记录modelRequested与modelActual；
不得将替代模型结果标为GPT 6 Luna结果。
```

---

## 4. 现有数据库边界

### 4.1 权威资产

默认读取：

```text
assets/fingerprint/kjv/brm-fingerprint-kjv.sqlite
```

该资产只读打开。运行前后必须计算：

```text
文件大小
SHA-256
mtime（仅记录，不作为内容相等的唯一证据）
```

验收要求：运行前后字节和SHA-256完全一致。

### 4.2 架构边界

试运行复用现有schema-v2概念：

- `passage`
- `textual_witness_ref`
- `vocabulary_snapshot`
- `fingerprint_artifact`
- Revision及其子记录
- ordered Steps
- authored/persisted Resolutions

具体表名、列名和重建逻辑必须从仓库当前的以下权威实现读取，不得在规范外另造平行SQL语义：

```text
src/core/fingerprint/FingerprintPersistence.ts
src/core/fingerprint/fingerprintPersistenceValidation.ts
src/platform/sqlite/fingerprintSchema.sql
src/platform/sqlite/SqliteFingerprintRepository.ts
```

### 4.3 应用边界

优先复用现有Core/Application读取接口；不得让业务分析模块直接依赖任意SQL字符串。

若CLI需要Node适配层，可在受限目录创建只读适配器，但必须满足：

```text
Application imports Core contracts only
Platform owns sql.js and file bytes
database is opened from an isolated byte copy
no write SQL
no PRAGMA modifying persistent state
no schema migration
```

---

## 5. 建议新增文件

仅授权以下候选文件集，实际名称若与仓库惯例冲突，可在实现前小幅调整并记录：

```text
docs/architecture/BRM-GITHUB-COPILOT-AGENT-DB-P3-PILOT-SPEC-V1.md
scripts/fingerprint-analysis/p3DbPilot.ts
scripts/fingerprint-analysis/p3DbPilotTypes.ts
scripts/fingerprint-analysis/p3DbPilotPrompt.ts
scripts/fingerprint-analysis/p3DbPilotMetrics.ts
scripts/fingerprint-analysis/p3DbPilotValidation.ts
scripts/fingerprint-analysis/__tests__/p3DbPilot.test.ts
local-output/fingerprint-analysis/p3-gca-db-v1/   # gitignored generated output
```

不得修改生产UI文件。

---

## 6. CLI契约

建议命令：

```bash
npm run fingerprint:p3-db-pilot -- --manifest local-input/fingerprint-analysis/p3-run.json
```

CLI必须：

1. 读取运行清单；
2. 校验章节身份和公式字段；
3. 读取两个章节的Fingerprint；
4. 导出模型输入包；
5. 生成Agent执行提示；
6. 接收或定位Agent结果；
7. 运行确定性结构校验；
8. 生成比较和度量报告；
9. 证明数据库未改变。

CLI不得自行调用未授权的网络API。GitHub Copilot Agent负责模型执行；CLI负责准备、验证和度量。

---

## 7. 数据读取要求

### 7.1 章节查询

输入：

```ts
interface ChapterIdentity {
  workCode: string;
  bookCode: string;
  chapter: number;
  absoluteChapter: number;
}
```

读取结果必须包含：

```ts
interface ChapterFingerprintBundle {
  identity: ChapterIdentity;
  passage: {
    canonicalLabel: string;
    startChapter: number;
    startVerse: number;
    endChapter: number;
    endVerse: number;
  };
  witness: {
    workCode: string;
    languageCode: string;
    sourceVersion: string | null;
    contentHash: string | null;
  };
  artifacts: FingerprintArtifactBundle[];
  scriptureText?: NumberedVerse[];
}
```

### 7.2 Artifact和Revision规则

- 暴露所有匹配Revision，按`revisionNumber`升序；
- 不推断current、winner或accepted；
- 运行清单必须明确选择Revision策略；
- P3建议使用确定性策略：若章节只有一个可用Revision，使用它；若有多个，停止并要求清单提供Revision ID；
- 不得由模型选择Revision。

### 7.3 Step规则

每个Step至少输出：

```ts
interface AnalysisStep {
  stepId: string;
  stepOrder: number;
  sourceRange: string;
  summary: string;
  observations: ReadonlyArray<{
    vocabularyCode: string;
    value: unknown;
  }>;
  resolutions: ReadonlyArray<unknown>;
}
```

Step按`stepOrder`排序。`sourceRange`必须经过现有canonical parser校验，并限制在所声明章节内。

### 7.4 经文文本

Fingerprint数据库的witness只引用经文，不复制经文。P3输入包若需要KJV全文，须通过项目现有Scripture读取边界取得，禁止把经文写入Fingerprint SQLite。

经文输出格式：

```json
{
  "bookCode": "Ezek",
  "chapter": 12,
  "verses": [
    { "verse": 1, "text": "..." }
  ]
}
```

---

## 8. 确定性输入包

生成：

```text
input/chapter-a-fingerprint.json
input/chapter-b-fingerprint.json
input/chapter-a-kjv.json
input/chapter-b-kjv.json
input/run-manifest.normalized.json
input/model-prompt.md
input/input-hashes.json
```

JSON必须：

- UTF-8；
- 稳定key顺序；
- 稳定数组顺序；
- LF仅用于新生成文件；
- 不包含绝对本机路径；
- 不包含数据库写入时间以外的随机值；
- 相同仓库、清单和资产必须生成字节相同的输入包。

`input-hashes.json`应记录每个输入文件SHA-256。

---

## 9. Agent执行规范

Agent使用输入包，不自行扫描整个仓库寻找经文答案。

### 9.1 强制阶段

```text
A. 身份与边界检查
B. 两章独立Fingerprint抽取
C. 完整双向Step×Step矩阵
D. 有向候选生成
E. 问题专属性及实际Step反事实测试
F. 候选规范化
G. Fingerprint-only冻结
H. KJV原文支持／限制／反证检查
I. 原文后确认、收窄、重构、降级、合并或拒绝
J. 责任与资源字段
K. 候选损失审计
L. 语义簇重叠、拆分和合并审计
M. Tier产品视图
N. 最强发现
O. 计数一致性及完成门槛
```

### 9.2 反事实测试

不得写抽象替代项。必须使用真实Step ID：

```yaml
substituteUnrelatedSourceStep: A2
substituteUnrelatedTargetStep: B4
substitutedQuestion: ...
questionStillWorks: YES|NO
reason: ...
```

### 9.3 权柄分类

普通人物话语保留，但不自动升级。神直接话语或明确律法可形成：

```text
FINAL_VERDICT
DIVINE_PRINCIPLE
```

其中`DIVINE_PRINCIPLE`必须有：

```yaml
principleSubtype:
scope:
generalizationAllowed: NONE|ANALOGICAL_ONLY|DIRECT
```

### 9.4 责任字段

只允许具体文本角色或：

```text
NONE_EXPLICIT
UNCERTAIN_FROM_TEXT
NOT_APPLICABLE
```

禁止`varies`、`see above`、`depends on context`等占位文本。

---

## 10. P2补丁规则并入P3

P3执行必须继承：

1. 规范问题以决定性证据为中心，不以较弱辅助证据抢占标题；
2. 神圣程序原则必须锁定作用域；
3. 跨类别使用只能标记`ANALOGICAL_ONLY`；
4. 原文未分配的材料、劳力、成本和责任写`UNCERTAIN_FROM_TEXT`；
5. 产品摘要必须同时写`whatItShows`与`whatItDoesNotShow`。

---

## 11. 输出文件

```text
output/raw-directed-matrix.jsonl
output/directional-candidates.json
output/canonical-candidates.frozen.json
output/text-review-decisions.json
output/responsibility-audit.json
output/loss-audit.json
output/semantic-clusters.json
output/product-view.md
output/research-audit.md
output/strongest-findings.md
output/run-metrics.json
output/run-summary.md
```

所有JSON必须通过schema验证。

---

## 12. 度量：时间

`run-metrics.json`至少记录：

```json
{
  "runStartedAt": "ISO-8601",
  "runFinishedAt": "ISO-8601",
  "elapsedWallMs": 0,
  "inputPreparationMs": 0,
  "agentExecutionMs": 0,
  "validationMs": 0,
  "humanReviewMs": null,
  "phaseTimings": {
    "identity": 0,
    "matrix": 0,
    "candidateGeneration": 0,
    "normalization": 0,
    "textReview": 0,
    "clusterAudit": 0,
    "rendering": 0
  }
}
```

无法由工具自动取得的阶段时间写`null`，不得猜测。

建议同时记录：

```text
首次有效结果时间
完整结果时间
人工修补时间
```

---

## 13. 度量：规模和成本代理

### 13.1 必须记录

```json
{
  "modelRequested": "GPT 6 Luna",
  "modelActual": "",
  "inputBytes": 0,
  "outputBytes": 0,
  "inputCharacters": 0,
  "outputCharacters": 0,
  "promptFileCount": 0,
  "toolCallCount": null,
  "modelInvocationCount": null,
  "reportedInputTokens": null,
  "reportedOutputTokens": null,
  "reportedCachedTokens": null,
  "reportedCost": null,
  "reportedCostCurrency": null,
  "costEvidenceSource": null
}
```

### 13.2 成本规则

- 只有GitHub、模型提供商或执行环境实际显示的数据，才能填入token或费用字段；
- 若GitHub Copilot Agent只显示premium requests或其他计量单位，原样记录名称和值；
- 不用字符数自行声称精确token数；
- 可以另出“字符规模”和“文件规模”，但必须标为代理指标；
- 不得因为请求模型名是GPT 6 Luna，就假定其价格或计费单位。

### 13.3 人工成本代理

记录：

```yaml
humanReviewMinutes:
manualPatchCount:
materialClassificationCorrections:
responsibilityFieldCorrections:
falsePositiveClusters:
missedExpectedInterfaces:
```

这对比较模型版本更重要，因为低调用费用但高人工修补量不代表更便宜。

---

## 14. 验收门槛

### 14.1 数据安全

```yaml
sourceDatabaseHashUnchanged: YES
sourceDatabaseBytesUnchanged: YES
noWriteSqlDetected: YES
noSchemaChange: YES
noResearchWrite: YES
```

### 14.2 完整性

若A有m个Steps、B有n个Steps：

```text
matrixRowCount = 2mn
matrixRowCount = retained + weakRetained + rejected
```

规范候选必须满足原文决定计数等式。

### 14.3 质量

```yaml
actualStepCounterfactualsUsed: YES
placeholderFieldsAbsent: YES
categoryBoundaryAudited: YES
clusterOverlapAudited: YES
independentFindingCountSeparated: YES
divinePrincipleScopesPresent: YES
whatItShowsAndDoesNotShowPresent: YES
```

### 14.4 完成状态

全部通过：

```text
P3_DB_PILOT_COMPLETE
```

否则使用明确状态：

```text
INPUT_IDENTITY_MISMATCH
INPUT_BOUNDARY_CONTAMINATION
DATABASE_INTEGRITY_FAILURE
REVISION_SELECTION_REQUIRED
SCRIPTURE_TEXT_UNAVAILABLE
MATRIX_COUNT_MISMATCH
GENERIC_TEMPLATE_EXCESS
PLACEHOLDER_FIELD_FOUND
CLUSTER_OVERLAP_NOT_AUDITED
MODEL_ACTUAL_NOT_RECORDED
COST_DATA_UNAVAILABLE
P3_DB_PILOT_INCOMPLETE
```

`COST_DATA_UNAVAILABLE`不一定使文本实验失败，但必须阻止“已完成成本测试”的声明。

---

## 15. 测试要求

### 单元测试

- 清单身份验证；
-模运算及0结果策略；
-章节查询；
-多Revision停止；
-Step排序；
-sourceRange章节边界；
-稳定JSON；
-矩阵计数；
-候选决定计数；
-占位字段扫描；
-实际Step反事实字段；
-作用域字段；
-数据库哈希不变。

### 集成测试

1. 从真实KJV Fingerprint资产读取一个小章节；
2. 通过现有Application/Core边界重建完整Revision；
3. 生成两次输入包并比较字节；
4. 确认资产目录和SQLite字节不变；
5. P3正式运行前执行dry-run，只生成输入包、不调用Agent。

---

## 16. GitHub Copilot Agent任务提示

将以下作为仓库任务说明的核心：

```markdown
Implement the bounded P3 database-driven analysis pilot exactly as specified in:

docs/architecture/BRM-GITHUB-COPILOT-AGENT-DB-P3-PILOT-SPEC-V1.md

Read and obey repository AGENTS.md first.

This is a read-only Node CLI pilot. Do not modify the Fingerprint SQLite asset,
schema v2, production UI, Scripture, History, or Research. Reuse existing Core
and Application read boundaries. Generate deterministic local-output artifacts,
tests, and a dry-run proof before the model run.

Stop on ambiguous Revision selection, missing Scripture text, identity mismatch,
database byte/hash change, incomplete matrix counts, placeholder fields, or
unrecorded actual model identity.

Do not claim token cost or currency cost unless the execution environment
explicitly reports them. Preserve the raw reported billing unit.
```

---

## 17. 推荐实施顺序

### Slice A：数据库读取与确定性输入包

不运行模型。完成只读查询、章节身份、经文读取、稳定JSON、哈希证明和测试。

### Slice B：Agent提示与结果schema

使用固定fixture验证矩阵计数、候选规范化、原文决定和输出schema。

### Slice C：P3一次正式运行

指定实际模型，记录时间和可取得的计量数据。

### Slice D：人工审阅

只审核：最强发现、神圣原则作用域、责任字段、错误候选和遗漏接口。

不要在同一提交中加入UI或全库批处理。

---

## 18. P3成败判断

### 值得继续

满足以下条件时，可进入第二个数据库配对或UI设计：

- 数据库读取和输入包稳定；
- P3输出通过全部完整性门槛；
- 存在至少一个原文确认后仍保留的独立产品关系，或给出可信的零结果；
- 人工修订能够追溯且数量可接受；
- 时间和计量数据足以与后续模型比较。

### 暂停扩展

出现以下任一情况时暂停：

- 模型依赖整库扫描而不是输入包；
- 同一输入重复运行产生不同矩阵或候选ID；
- 数据库或生产文件被修改；
- 大量责任字段需要人工纠正；
- 神圣原则频繁跨作用域泛化；
- 成本和模型身份无法记录，却仍试图比较价格。

---

## 19. 最终决策摘要

```yaml
worthDoingNow: YES
recommendedScope: READ_ONLY_SINGLE_PAIR_NODE_CLI
productionIntegrationNow: NO
uiWorkNow: NO
fullBibleBatchNow: NO
databaseMigrationNow: NO
primaryGoal: validate database-driven reproducibility and measure run effort
secondaryGoal: compare model quality using identical deterministic input packages
```
