# BRM Method B Fingerprint Generation Contract V1.0

**Document ID:** `BRM-METHOD-B-FINGERPRINT-GENERATION-CONTRACT-V1.0`  
**Status:** `FROZEN PRODUCT GENERATION CONTRACT`  
**Owner / Coordinator / Arbitrator:** JK  
**Product:** BRM  
**Generation Default:** Method B  
**Escalation Method:** Method A  
**Effective Gate:** FP-MVP-02A Calibration Closure → BRM Product Entry

## 1. Purpose

本 Contract 定义 BRM 从实际 Scripture textual witness 生成可保存、可审阅、可比较 Fingerprint 时的最低工作契约。

产品生成路径冻结为：

```text
Scripture Textual Witness
→ Observation-First Coarse Structural Analysis
→ Controlled Concept Resolution
→ Fingerprint Candidate
→ Review / Acceptance
→ Deterministic Structural Comparison
```

本 Contract 的目标是：

1. 尽快生成实际可用 Fingerprint；
2. 保留经文观察与 Concept Resolution 之间的证据边界；
3. 利用受控 Concept Vocabulary 降低表述漂移；
4. 防止有限 vocabulary 反过来强迫经文进入预设分类；
5. 为以后 deterministic comparison 提供稳定、可追溯的结构数据。

本 Contract **不是**：

- biblical ontology；
- 完整 Concept Vocabulary；
- database schema；
- UI specification；
- Concept graph；
- source-language linguistic model；
- MACULA/SVO replacement specification。

## 2. Method Decision

产品生成默认方法冻结为：

```text
METHOD:
METHOD_B

STATUS:
BRM PRODUCT DEFAULT
```

Method B：

```text
Scripture textual witness
+
Active Seed Vocabulary
+
observation-first analysis
+
controlled Concept Resolution
→
Fingerprint
```

Method A 不再作为普通生产流程。

```text
METHOD_A:
ESCALATION PATH ONLY
```

这一决策是 **product operating decision**。

不得表述为：

```text
METHOD_B_PROVEN_SEMANTICALLY_SUPERIOR_TO_METHOD_A
```

Method B 成为默认路径的原因，是它已经能够在 calibration 中产生可用 Fingerprint，同时保留必要的 uncertainty / abstention / audit evidence，而产品当前优先目标是开始实际生成和使用 Fingerprint。

## 3. Authoritative Evidence Rule

Fingerprint 中必须严格区分：

```text
RAW STRUCTURAL OBSERVATION
```

与：

```text
CONCEPT RESOLUTION
```

冻结原则：

```text
RAW OBSERVATION REMAINS AUTHORITATIVE EVIDENCE.
CONCEPT RESOLUTION IS A CONTROLLED DERIVED ABSTRACTION.
```

Concept Resolution：

- 不修改 raw observation；
- 不重新解释 raw observation 使其适配 vocabulary；
- 不覆盖 textual evidence；
- 不因 Concept definition 后续变化而静默改写历史 Fingerprint。

## 4. Observation-First Rule

即使 Method B 是 single-pass，逻辑次序仍必须是：

```text
OBSERVE
→
RESOLVE
```

而不是：

```text
SELECT CONCEPT
→
REWRITE OBSERVATION TO FIT
```

每个 Step 必须首先回答：

> 这段 textual witness 实际呈现了什么结构运动？

然后才回答：

> Frozen Active Seed Vocabulary 中是否存在足够忠实的 Concept？

如果没有：

**不要寻找“最接近”的词硬套。**

## 5. Coarse Step Contract

Fingerprint 使用 ordered coarse Steps。

但：

```text
ORDERED STEP SEQUENCE
=
BRM MVP REPRESENTATION
```

不意味着：

```text
SCRIPTURE IS INTRINSICALLY LINEAR
```

没有规范 Step 数量。

禁止：

```text
one verse = one Step
one clause = one Step
one speech turn = one Step
one actor + one action + one target = mandatory Step
```

允许一个 coarse Step 包含：

- multiple actions；
- multiple participants；
- embedded speech；
- primary + secondary structural functions；
- unresolved target/state/relation；
- internal ordering。

若发生这些情况，记录 pressure，不自动重新设计 schema。

## 6. Required Raw Step Evidence

每一个 Step 至少保存：

```text
stepId

sourceRange
sourceSummary

actorObservation
actionObservation
targetObservation
resultingStateObservation
relationOrOrderingObservation
uncertainty
```

`sourceRange` 必须能够回到 textual witness。

`sourceSummary` 提供简短、事实性的 textual basis。

Observation fields 必须尽量保留经文自己的结构信息，而不是为了 Concept resolution 预先抽象。

## 7. Concept Resolution Outcomes

每一个 Concept-bearing field 必须允许：

```text
EXISTING_CONCEPT
AMBIGUOUS
NEW_CONCEPT_PROPOSAL
NOT_APPLICABLE
UNRESOLVED_OBSERVATION
```

### EXISTING_CONCEPT

现有 Concept 对 observation 足够忠实。

### AMBIGUOUS

两个或多个 existing Concepts 都具有合理解释力，而强制选择一个会增加未经支持的确定性。

### NEW_CONCEPT_PROPOSAL

存在重要结构区别，而现有 vocabulary 无法忠实保存，并且该区别对 Fingerprint 有足够价值，值得记录候选 Concept。

Proposal **不是 adopted Concept**。

### NOT_APPLICABLE

该字段在当前 Step 或当前 vocabulary scope 下不适用。

### UNRESOLVED_OBSERVATION

Observation 是真实且应保留的，但现有 Concept Resolution 无法可靠完成。

## 8. Required Resolution Evidence

每个 Concept Resolution 至少保存：

```text
resolutionOutcome

selectedConceptId
alternativeConceptIds

reason
textualAnchor

informationLostByAbstraction
addedPremise
forcedFitWarning
```

不得省略 raw observation，哪怕 resolutionOutcome 为 `EXISTING_CONCEPT`。

## 9. Core Anti-Forcing Rules

以下边界冻结为 BRM generation rules。

### 9.1 Nearest Concept

```text
NEAREST AVAILABLE CONCEPT
≠
ACCEPTABLE CONCEPT
```

只有足够忠实才能选择 existing Concept。

### 9.2 Intention vs Execution

```text
INTENTION TO ACT
≠
EXECUTION OF ACTION
```

不得把决定、计划、准备或意图自动表示为已经执行的 Action。

### 9.3 Restraint vs Forgiveness

```text
WITHHOLDING RETALIATION
≠
AUTOMATICALLY FORGIVENESS
```

不报复、不杀害、不实施伤害，不自动建立：

```text
ACT_FORGIVE
STATE_FORGIVEN
```

### 9.4 De-escalation vs Reconciliation

```text
NON-HARM
+
COMMUNICATION
+
ACKNOWLEDGMENT
+
COMMITMENT
≠
AUTOMATICALLY RECONCILIATION
```

不得因为冲突暂时降低而自动使用：

```text
ACT_RECONCILE
STATE_RECONCILED
```

### 9.5 Separation / De-escalation vs Peace

```text
TEMPORARY DE-ESCALATION
OR
SEPARATION
≠
AUTOMATICALLY PEACE
```

### 9.6 Future Statement vs Promise

```text
FUTURE DECLARATION
≠
AUTOMATICALLY ACT_PROMISE
```

Promise 需要 commitment semantics，而不仅是关于未来的陈述。

### 9.7 Instruction vs Execution

```text
INSTRUCTION TO ACT
≠
EXECUTED ACTION
```

命令某人行动不能成为该人已经行动的证据。

### 9.8 Negative Imperative vs Withholding

```text
NEGATIVE IMPERATIVE
≠
EXECUTED ACT_WITHHOLD
```

“不要做 X”描述 instruction-to-refrain，不证明 recipient 已经实际 restraint / withholding。

### 9.9 Ordering vs Semantic Relation

```text
TEXTUAL ORDER
≠
SEMANTIC PROGRESSION
≠
CAUSE
≠
RESULT
```

文本 A 在 B 前面，只能直接证明 ordering。
更强 relation 必须具有额外 textual basis。

## 10. Ordering and Semantic Relation Must Remain Distinct

产品必须概念性地区分：

```text
ORDERING METADATA
```

和：

```text
SEMANTIC RELATION
```

例如：

```text
Ordering:
THEN

Semantic Relation:
REL_NONE
```

是合法组合。

也可能：

```text
Ordering:
THEN

Semantic Relation:
REL_CONTRAST
```

但 `REL_CONTRAST` 必须具有实际 textual basis。

不得因为：

- 一正一负；
- 一前一后；
- 位于同一段落；

就自动生成 semantic relation。

## 11. Multi-Action / Participant / Granularity Pressure

每个 Step 至少记录：

```text
multiActionPressure:
YES / NO

multiParticipantPressure:
YES / NO

granularityPressure:
YES / NO
```

这些字段是 diagnostic evidence。

它们：

```text
DO NOT AUTOMATICALLY AUTHORIZE:
Step schema redesign
graph representation
participant ontology
multi-resolution fingerprint
```

## 12. Participant Role Boundary

Participant identity 与 Role 不同。

同一 participant 可以在不同 Step 中拥有不同 Role。

一个 instructional passage 中，同一 recipient 甚至可能同时具有两个结构层次：

```text
Instruction Recipient:
ROLE_RECIPIENT

Instructed-Action Role:
ROLE_AGENT
```

但：

```text
ROLE_AGENT
```

不得被解释为该 participant 已经执行了 instruction。

当 Role vocabulary 无法忠实表达非 participant 型 action target 时：

```text
UNRESOLVED_OBSERVATION
```

优于强制使用错误 Role。

## 13. Active Seed Vocabulary Contract

产品生成继续使用：

```text
SMALL
CONTROLLED
VERSIONED / SNAPSHOT-IDENTIFIED
ACTIVE SEED VOCABULARY
```

但：

```text
VOCABULARY COMPLETENESS
IS NOT A PRODUCT-ENTRY REQUIREMENT
```

Seed Vocabulary：

- 是 generation aid；
- 是 consistency aid；
- 不是 ontology；
- 不是必须全部使用的 checklist；
- 不控制 Scripture observation。

允许 supplied Concept 完全未使用。

Unused Concept 本身就是 evidence。

## 14. Concept Evidence Classes

当前产品阶段区别：

### A. Strong Reuse Evidence

已有较强 definition-consistent use evidence 的 Concepts 可继续进入 BRM generation vocabulary，例如：

```text
ACT_REQUEST
ACT_COMMAND
ACT_WITHHOLD
ACT_QUESTION
ACT_ANSWER
ACT_SPEAK
REL_RESPONSE
START
```

这意味着：

适合作为继续使用的 product-generation vocabulary。

不意味着：

已经成为最终 biblical ontology。

### B. Boundary-Supported / Contextual

例如：

```text
STATE_CONFLICT
ROLE_OPPONENT
ROLE_SPEAKER
ROLE_AUDIENCE
ROLE_RECIPIENT
THEN
REL_NONE
REL_CONTRAST
```

这些 Concepts 已显示实际价值，但必须继续保持 context-sensitive resolution。

### C. Proposed / Unconfirmed

例如：

```text
ACT_PROMISE
```

当前：

```text
RETAIN_AS_PROPOSED
NOT_CONFIRMED
```

Passage C 提供的 exclusion evidence 是：

```text
FUTURE DECLARATION
≠
AUTOMATICALLY ACT_PROMISE
```

不得因为 Concept 已存在于 candidate pool 就自动采用。

## 15. New Concept Proposal Contract

只有在：

1. observation 中存在重要结构区别；
2. frozen Active Seed 无法忠实表示；
3. 仅依靠 raw observation 会明显降低 Fingerprint 的实际比较价值；

时才应提出新 Concept。

Proposal 至少保存：

```text
proposalId
passageId
stepId
field/domain

proposedCanonicalCode
proposedDefinition

textualAnchor
observedExample

nearestExistingConcepts
whyExistingConceptsAreInsufficient
informationLostIfForcedIntoNearest
possibleBoundaryExample

proposer
generationMethod

secondIndependentPassageEvidence
```

`secondIndependentPassageEvidence`：

```text
AVAILABLE
NOT_AVAILABLE
NOT_CHECKED
```

出现第二 passage evidence：

```text
≠
AUTOMATIC CONFIRMATION
```

## 16. New Concept Adoption Boundary

普通 Fingerprint generation **不授权**：

```text
CONFIRM_NEW_CONCEPT
GLOBAL_SEED_MODIFICATION
MERGE_CONCEPT
SPLIT_CONCEPT
DEPRECATE_CONCEPT
```

这些属于独立 vocabulary review gate。

因此：

```text
GENERATION MAY PROPOSE.
GENERATION MAY NOT ADOPT.
```

## 17. Required Generation Identity

每个生成 artifact 必须能够识别：

```text
artifactIdentity
passageIdentity
textualWitnessIdentity

methodIdentity
seedVocabularySnapshot

generatorIdentity
generationConfiguration

artifactRevisionIdentity
reviewStatus
```

具体持久化 schema 尚未由本 Contract 冻结。

但这些身份必须能够在后续数据模型中保存。

## 18. Artifact Status

产品 Fingerprint 至少要能区分：

```text
MISSING
AI_GENERATED
REVIEW_PENDING
ACCEPTED
ACCEPTED_WITH_FINDINGS
```

如果以后需要更多状态，必须经过独立 product/design gate。

不要把以下不同维度混入单个 overloaded status：

- Fingerprint 是否存在；
- 谁生成；
- 是否 review；
- textual witness 是否已 review；
- comparison 是否完成；
- structural parallel 是否被 human confirmed。

## 19. Method A Escalation Conditions

Method A 不因普通 ambiguity 自动启动。

以下情况之一达到**实质程度**时，允许推荐升级：

### A. Forced-fit distortion

```text
FORCED_FIT_DISTORTS_OBSERVATION
```

Vocabulary 已开始改变 observation 本身。

### B. Observation / Concept contamination

```text
POSSIBLE_OBSERVATION_CONCEPT_CONTAMINATION
```

有实际理由怀疑 supplied vocabulary 改变了模型本来会观察到的结构。

### C. Persistent consequential ambiguity

重要结构长期无法判断问题来源究竟是：

- textual ambiguity；
- Concept boundary；
- Method B interaction。

### D. Added-premise risk

Resolution 无法在 Method B 内避免加入 materially unsupported premise。

### E. Structurally consequential disagreement

问题会改变可使用的 Fingerprint structural skeleton，而非仅：

- wording；
- reasonable granularity；
- secondary Concept emphasis。

## 20. Escalation Is Not Automatic

即使：

```text
ADDED_PREMISE_RISK = YES
```

只要风险已经通过：

```text
AMBIGUOUS
UNRESOLVED_OBSERVATION
NOT_APPLICABLE
NEW_CONCEPT_PROPOSAL
raw observation preservation
```

得到有效 containment，就不自动升级 Method A。

原则：

```text
DETECTED RISK
≠
METHOD B FAILURE
```

## 21. Standard Fingerprint Artifact Shape

BRM Product Method B artifact 应采用：

```text
Artifact Identity

Coarse Fingerprint
Step 1
Step 2
...

Concept Resolution Summary

Information-Loss Findings

Added-Premise Findings

Forced-Fit Findings

Multi-Action / Multi-Participant / Granularity Findings

New Concept Proposals

Method-B Escalation Check

Fingerprint Usability Judgment
```

## 22. Fingerprint Usability Judgment

生成结束必须返回一个 product-level judgment：

```text
USABLE_AS_METHOD_B_FINGERPRINT
USABLE_WITH_NONBLOCKING_FINDINGS
HOLD_FOR_REVIEW
METHOD_A_ESCALATION_RECOMMENDED
```

普通 ambiguity 不自动导致 `HOLD_FOR_REVIEW`。

普通 granularity difference 不自动导致 `HOLD_FOR_REVIEW`。

未使用 Seed Concepts 不自动导致 `HOLD_FOR_REVIEW`。

## 23. Human Review Authority

AI generation 不等于最终 Scripture research judgment。

产品必须继续支持：

```text
AI Fingerprint Candidate
→ Human Review
→ Accepted / Revised / Rejected
```

Human review 应能够返回：

- original textual witness；
- sourceRange；
- raw observation；
- Concept Resolution rationale；
- uncertainty；
- information loss；
- added premise；
- forced-fit warning。

## 24. Historical Integrity

历史 Fingerprint 不得因为：

- vocabulary changes；
- Concept definition changes；
- later Concept merge/split；
- later prompt improvements；

而被静默重写。

后续重新生成应形成新的 artifact/revision，并保留旧 evidence identity。

Concept definition 或 vocabulary snapshot 必须最终具有 revision awareness，以保证历史 reproducibility。此原则在此前 FP-MVP-02 设计中已经明确要求。

## 25. Production Prompt Boundary

实际 BRM production prompt **不需要携带完整 FP-MVP-02A calibration history**。

只需要携带：

1. Method B contract；
2. actual textual witness；
3. Active Seed Vocabulary snapshot；
4. relevant Concept definitions/boundaries；
5. required output schema；
6. anti-forcing rules；
7. Method A escalation conditions。

不得把 Passage A/B/C/D 的具体结果作为新 passage 的答案模板。

Calibration artifacts 是：

```text
EVIDENCE
```

不是：

```text
GENERATION EXEMPLARS TO COPY
```

## 26. Explicitly Out of Scope

本 Contract 不授权：

```text
comprehensive biblical ontology
generalized Concept graph
automatic Concept merge/split
embeddings
vector search
numeric semantic similarity
automatic clustering
graph Fingerprints
multi-resolution Fingerprints
semantic Step alignment
source-language lexical alignment
per-translation Fingerprint duplication
automatic cross-corpus scanning
final physical database design
final UI design
AI-provider integration
MACULA/SVO dependency restoration
```

## 27. Product Entry Decision

```text
FP-MVP-02A CALIBRATION:
CLOSED FOR CURRENT PRODUCT-ENTRY PURPOSE

BRM FINGERPRINT PRODUCTION:
AUTHORIZED TO PROCEED

DEFAULT GENERATION METHOD:
METHOD B

METHOD A:
ESCALATION ONLY

SMALL SEED VOCABULARY:
SUFFICIENT TO BEGIN PRODUCT USE

VOCABULARY COMPLETENESS:
NOT REQUIRED

RAW OBSERVATION:
MANDATORY

ABSTENTION:
MANDATORY CAPABILITY

AMBIGUITY:
MANDATORY CAPABILITY

UNRESOLVED OBSERVATION:
MANDATORY CAPABILITY

NEW CONCEPT PROPOSAL:
PERMITTED

AUTOMATIC CONCEPT ADOPTION:
PROHIBITED

INFORMATION-LOSS RECORDING:
MANDATORY

ADDED-PREMISE RECORDING:
MANDATORY

FORCED-FIT RECORDING:
MANDATORY

PRODUCT ENTRY:
PROCEED
```

## 28. Freeze Declaration

```text
BRM METHOD B FINGERPRINT GENERATION CONTRACT V1.0

STATUS:
FROZEN

AUTHORITY:
USER APPROVED PRODUCT DIRECTION
JK CONSOLIDATED PRODUCT CONTRACT

DEFAULT:
METHOD B

ESCALATION:
METHOD A ONLY WHEN JUSTIFIED

CALIBRATION PASSAGES:
DO NOT REOPEN FOR ROUTINE PRODUCT GENERATION

SEED VOCABULARY:
SMALL / CONTROLLED / SNAPSHOT-IDENTIFIED
NOT REQUIRED TO BE COMPLETE

RAW OBSERVATION:
AUTHORITATIVE

CONCEPT RESOLUTION:
DERIVED
CONTROLLED
ABSTENTION-CAPABLE

NEW CONCEPTS:
MAY BE PROPOSED
MAY NOT BE AUTOMATICALLY ADOPTED

NEXT PRODUCT GATE:
USE THIS CONTRACT TO DEFINE THE STANDARD
BRM METHOD B PRODUCTION GENERATION PROMPT
AND ITS MACHINE-PERSISTABLE OUTPUT CONTRACT
```

**JK 判定：FROZEN。**

从这一刻开始，FP-MVP-02A 不再是日常 Fingerprint 生成的工作入口。

`BRM Method B Fingerprint Generation Contract V1.0` 成为产品生成路径的新入口。
