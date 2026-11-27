# BRM P3 Question–Hint 导入设计 V1

## 1. 目标

把 P3 已验证结果转为两条面向 UI 的轻量 Question–Hint 记录：

- 左侧：经文 A 章节范围内值得追问的问题；
- 右侧：经文 B 章节范围内可供对照的提示；
- 次级信息：解释限度与人工审阅状态。

本设计不要求个人审阅者把跨章关系归纳为明显的最终论述。记录只保存可追问的问题、对应提示和边界，不把提示命名为答案。

## 2. 设计原则

1. **完整审计层不删除**：P3 原始、修补、验证与人工审阅证据继续保留在现有本地输出。
2. **导入层压缩**：只导入 UI 和 Research History 所需的两条 Question–Hint 结果。
3. **不新增数据库或第二个 store**：使用现有 `BibleResearchEvaluationAssessment` 数据集。
4. **不修改冻结 Core 类型**：Question–Hint 以现有 `ResearcherJudgment.content` 中的规范 JSON 保存。
5. **Assessment 只保存人工判断**：`ACCEPT_AS_WRITTEN`、`LOW`、`RESEARCH_ONLY` 进入 Assessment 的已有字符串与集合字段。
6. **UI 是只读投影**：通过现有 Research History 读取数据，解析 Question–Hint JSON，形成两栏卡片。

## 3. 现有持久化目标

目标数据集：

```text
format: BibleResearchEvaluationAssessment
version: 2
```

导入时追加：

- 1 条正式关闭的 Evaluation；
- 2 条 subordinate `researcher-judgment` results；
- 1 条 completed Assessment；
- 不改变任何既有 Evaluation 或 Assessment；
- 不重排既有数组。

## 4. 稳定身份

```text
ResearchRun ID
research-run:p3-gca-db-v1

Evaluation ID
evaluation:p3-gca-db-v1:question-hints-v1

Assessment ID
assessment:p3-gca-db-v1:human-review-v1

Result local IDs
question-hint:sign-wonders
question-hint:timing-claims

Researcher operation ID
operation:p3-question-hint-import-v1
```

相同身份和相同来源哈希再次导入，返回 `already-imported`。
相同身份但内容不同，返回 `identity-collision`，不得覆盖。

## 5. Question–Hint 最小产品格式

每条结果的 `content` 是一行规范 JSON，结构如下：

```json
{
  "format": "BRMScriptureQuestionHint",
  "version": 1,
  "id": "question-hint:sign-wonders",
  "assessmentId": "assessment:p3-gca-db-v1:human-review-v1",
  "source": {
    "workCode": "KJV",
    "bookCode": "Ezek",
    "chapterNumber": 12,
    "ranges": ["Ezek 12:6-13"],
    "stepIds": []
  },
  "question": "…",
  "correspondence": {
    "workCode": "KJV",
    "bookCode": "2Thess",
    "chapterNumber": 2,
    "ranges": ["2Thess 2:8-10"],
    "stepIds": []
  },
  "hint": "…",
  "interpretationLimit": "…",
  "review": {
    "decision": "ACCEPT_AS_WRITTEN",
    "readerUsefulness": "LOW",
    "publicationDisposition": "RESEARCH_ONLY"
  },
  "provenance": {
    "evaluationId": "evaluation:p3-gca-db-v1:question-hints-v1",
    "sourceValidatedResultSha256": "d6daa0d373dffd786c48a4769dd2bb4f9c499c17100fd34d418dca5e004aa824",
    "clusterId": "SC-SIGN-WONDERS",
    "canonicalCandidateIds": ["CC-SIGN-WONDERS"]
  }
}
```

`stepIds` 必须由导入器从实际 `model-result.validated.json` 中读取，不得使用示例占位值。

## 6. Evaluation 映射

```yaml
id: evaluation:p3-gca-db-v1:question-hints-v1
researchRunId: research-run:p3-gca-db-v1
purpose.statement: >-
  Preserve two reviewed P3 Scripture question–hint pairs as bounded research
  results for later read-only UI presentation.
targetSet.targets:
  - kind: scripture-location
    id: KJV:Ezek:12
  - kind: scripture-location
    id: KJV:2Thess:2
scope.statement: >-
  Ezekiel 12 and 2 Thessalonians 2 only; question–hint correspondence,
  not answer authority, event identity, chronology identity, typology,
  fulfilment, or accepted theology.
inputSet.inputs:
  - reference: { kind: p3-validated-result, id: p3-gca-db-v1 }
    use: validated source for compact question–hint projection
plan.status: executed
plan.content: deterministic P3 question–hint import V1
planAmendments: []
executionRecord.status: finished
executionRecord.details: >-
  One bounded deterministic import; no model execution; no database schema change.
completion.status: completed
```

### executionHistory.operations

使用一条 `researcher-operation`：

```yaml
kind: researcher-operation
localId: operation:p3-question-hint-import-v1
description: Convert validated P3 independent findings into compact Scripture question–hint results.
planning.status: planned
execution.status: finished
```

### executionHistory.results

使用两条 `researcher-judgment`：

```yaml
kind: researcher-judgment
localId: question-hint:sign-wonders
producedBy: operation:p3-question-hint-import-v1
outcome: retained-research-only
content: <canonical BRMScriptureQuestionHint JSON string>
```

```yaml
kind: researcher-judgment
localId: question-hint:timing-claims
producedBy: operation:p3-question-hint-import-v1
outcome: retained-research-only
content: <canonical BRMScriptureQuestionHint JSON string>
```

### OutcomePackage

建议只保存短摘要，不重复完整 JSON：

```yaml
outcomes:
  - statement: Retained 2 reviewed question–hint pairs.
  - statement: Reviewer decision ACCEPT_AS_WRITTEN; reader usefulness LOW; publication RESEARCH_ONLY.
  - statement: No answer authority, event identity, shared chronology, typology, fulfilment, or accepted theology established.
```

### Formal closure

`materialHistory.localIds` 必须完整列出 operation 和两条 result；`outcomeStatements` 必须与 OutcomePackage 完全一致。

## 7. Assessment 映射

```yaml
id: assessment:p3-gca-db-v1:human-review-v1
researchRunId: research-run:p3-gca-db-v1
subject.references:
  - kind: evaluation
    id: evaluation:p3-gca-db-v1:question-hints-v1
evaluationBasis.evaluations:
  - evaluationId: evaluation:p3-gca-db-v1:question-hints-v1
    resultLocalIds:
      - question-hint:sign-wonders
      - question-hint:timing-claims
epistemicStatement.statement: >-
  ACCEPT_AS_WRITTEN. The textual correspondences are retained as bounded
  research observations. Reader usefulness is LOW and publication disposition
  is RESEARCH_ONLY because practical help to a Scripture reader was not demonstrated.
boundarySet:
  kind: boundary-set
  items:
    - The correspondence is a prompt, not an answer.
    - No event identity is established.
    - No shared chronology is established.
    - No typology or fulfilment claim is established.
    - No universal theological principle is established.
    - Not approved as a primary reader-facing product.
materialUnresolvedSet:
  kind: material-unresolved-set
  items:
    - Practical reader benefit was not demonstrated.
    - Future readers may require extended study before any stronger formulation is justified.
completion.status: completed
```

## 8. 两栏 Read Model

```ts
interface ScriptureQuestionHintReadModel {
  readonly id: string;
  readonly assessmentId: string;
  readonly sourceLabel: string;
  readonly sourceRanges: readonly string[];
  readonly question: string;
  readonly correspondenceLabel: string;
  readonly correspondenceRanges: readonly string[];
  readonly hint: string;
  readonly interpretationLimit: string;
  readonly readerUsefulness: "LOW" | "MEDIUM" | "HIGH";
  readonly publicationDisposition: "RESEARCH_ONLY" | "PRODUCT_READY";
}
```

桌面端：左右两栏卡片。
窄屏：A 问题在上，B 提示在下。
次级标签：`研究保留 · 读者用途低`。

## 9. Dry-run 导入流程

1. 加载现有完整 `EvaluationAssessmentDataset`。
2. 验证数据集和当前 ResearchState。
3. 读取 P3 validated result、Slice C acceptance 和人工审阅输入。
4. 校验冻结 SHA-256。
5. 从 `independentFinding: true` 的两个 cluster 构建两条 Question–Hint。
6. 构建候选 Evaluation 和 Assessment。
7. 验证两条 resultLocalId 均存在且完整被 EvaluationBasis 引用。
8. 验证 formal closure inventory 完整。
9. 验证已有数据完全保持原字节语义与数组顺序。
10. 输出候选数据集和 import proof，不写 IndexedDB。

## 10. Apply 导入流程

仅在 dry-run 审阅通过后授权：

1. 重新加载最新权威数据集；
2. 重新构建候选；
3. 执行 evolution validation；
4. 通过现有 persistence port 保存完整数据集；
5. 只接受 `acknowledged`；
6. 用新的 adapter/service 实例重开；
7. 验证完整数据集和 P3 记录逐字段一致；
8. 输出 reopen proof。

`known-non-commit` 不得声称写入成功。
`uncertain-outcome` 必须阻塞，直到重新加载确认。

## 11. 非目标

- 不新建 SQLite 或 IndexedDB store；
- 不修改 Scripture、History、Fingerprint；
- 不存 Markdown 为权威数据；
- 不删除 P3 完整审计文件；
- 不导入 40 条矩阵或 8 条 directional candidates；
- 不自动生成 Assessment；
- 不做排名或“当前 Assessment”；
- 不做 P1/P2；
- 不做 UI 写入。

## 12. 验收门槛

- 候选数据集新增 1 Evaluation、1 Assessment、2 results；
- 既有数据不减少、不重排、不改变；
- 重复导入为 `already-imported`；
- 身份冲突为 `identity-collision`；
- 两条结果均可从 Assessment 的 EvaluationBasis 定位；
- Assessment completion 为 completed；
- 所有边界与未解决项被保存；
- 输出确定性；
- 不写生产持久化（Dry-run切片）；
- tracked changed-file set 严格受限。
