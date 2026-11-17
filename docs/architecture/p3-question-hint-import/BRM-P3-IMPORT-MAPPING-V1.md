# BRM P3 后续导入资料清单 V1

## 权威输入

后续导入器应从项目内读取：

```text
local-output/fingerprint-analysis/p3-gca-db-v1/output/model-result.validated.json
local-output/fingerprint-analysis/p3-gca-db-v1/output/manual-patch-audit.json
local-output/fingerprint-analysis/p3-gca-db-v1/output/result-validation.json
local-output/fingerprint-analysis/p3-gca-db-v1/output/run-metrics.json
local-output/fingerprint-analysis/p3-gca-db-v1/slice-c-acceptance.json
```

人工审阅输入固定为：

```yaml
reviewerDecision: ACCEPT_AS_WRITTEN
readerUsefulness: LOW
publicationDisposition: RESEARCH_ONLY
reviewNote: >-
  字面相关性成立，但目前看不出能够帮助经文读者解决实际阅读或解释困难的明显用途。
```

## 冻结身份

```text
validated result SHA-256
d6daa0d373dffd786c48a4769dd2bb4f9c499c17100fd34d418dca5e004aa824

raw result SHA-256
b3b47ed7fa73ea7c08a8b7995a1266cf56956ab3da4a8765dd6ee561ef7ee1e1

Slice C status
P3_DB_PILOT_SLICE_C_COMPLETE_WITH_CONTRACT_PATCH
```

## 提取规则

从 `semanticClusters` 中选择：

```text
independentFinding == true
```

每个 cluster 生成一条 Question–Hint result。

### source/question

- 选择最便于表达 `canonicalQuestion` 的展示方向；
- source ranges 和 Step IDs 必须从链接的 directional candidate 和 matrix row 得到；
- question 优先采用经过文本审阅后的 `postTextClaim` 与 `canonicalQuestion` 的有界组合；
- 不把 B 称为 A 的答案。

### correspondence/hint

- ranges 和 Step IDs 必须来自已验证 JSON；
- hint 只表达局部对照价值；
- 不新增 typology、fulfilment、事件等同、共同时间表或普遍神学原则。

### interpretationLimit

必须包含该 cluster 的 `whatItDoesNotShow` 含义，并反映文本审阅中的 limiting/missing evidence。

## 预期两条结果

```text
question-hint:sign-wonders
cluster: SC-SIGN-WONDERS
canonical candidate: CC-SIGN-WONDERS

question-hint:timing-claims
cluster: SC-TIMING-CLAIMS
canonical candidate: CC-TIMING-CLAIMS
```

实际 Step IDs、ranges、问题、提示和限度必须从项目中的 validated result 提取，不以本文档的描述代替源数据。

## Dry-run 输出

```text
local-output/research-import/p3/evaluation-assessment-candidate.json
local-output/research-import/p3/question-hints.json
local-output/research-import/p3/import-proof.json
local-output/research-import/p3/import-summary.md
```

`import-proof.json` 至少记录：

```yaml
sourceHashesVerified: true
existingDatasetPreserved: true
existingArrayOrderPreserved: true
newEvaluationCount: 1
newAssessmentCount: 1
newResultCount: 2
resultLocalIdsComplete: true
formalClosureInventoryComplete: true
evaluationBasisResolves: true
assessmentCompleted: true
idempotencyStatus: candidate
productionPersistenceWritten: false
```

## 实施建议

第一授权切片只做 deterministic dry-run candidate，禁止写生产 IndexedDB。
第二授权切片才允许 apply、acknowledged save 和 fresh-instance reopen proof。

## Dry-run 命令

实现入口：

```text
npm run research:import-p3-question-hints -- -- --dry-run --existing-dataset <path> --research-state <path>
```

两个快照参数必须同时提供。它们必须是 `local-input/` 或 `local-output/`
下的既有普通 JSON 文件：数据集必须是完整、有效的 version 2
`EvaluationAssessmentDataset`，ResearchState 必须通过现有 Core 校验。
命令不会从浏览器 IndexedDB 读取，也不会把缺少快照解释为空数据集；
因此它不会以不完整基线声称保留了既有 History。

开始 dry-run 前，必须先从开发版 Workbench 的
“Development research snapshot export” 控件导出权威 IndexedDB 记录。
选择仓库根目录后，控件只读取现有 Evaluation/Assessment 与 Research
数据库中的 `active-dataset` 记录，使用只读事务和现有解码/校验逻辑，
将 Research envelope 中已验证的 `state` 单独导出。缺少任一记录、无效或
不支持的数据、不可用存储及重复读取不一致都会阻止所有快照文件发布。
只有完整双读验证成功后才写入以下三个指定文件：

```text
local-output/research-snapshot/evaluation-assessment-dataset.v2.json
local-output/research-snapshot/research-state.json
local-output/research-snapshot/snapshot-proof.json
```

此控件仅在开发构建中出现；不创建或升级 IndexedDB，不创建 object store，
不调用保存方法，也不改变浏览器启动流程。

命令验证所有 P3 输入、冻结哈希、Slice C 接受记录及固定人工审阅，
执行两次确定性候选构建和 `already-imported` 校验，然后只创建本文件所列
`local-output/research-import/p3/` 的四个输出。已存在的四个输出只有在
全部字节一致时才接受；部分输出、冲突或链接路径均明确失败，不覆盖现有文件。
本切片没有 Apply 模式，不调用 Evaluation/Assessment 持久化 Port，
也不写 IndexedDB。
