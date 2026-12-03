# BRM 公式索引与主题链工作区 V1 设计规范

> 状态：提案稿  
> 目标：定义可先行开发、同时为枝子研究、平行经文比较、部分覆盖、作者署名与未来协作贡献预留稳定边界的 V1 契约。

## 1. 文档目的

本规范定义三部分：

1. V1 数据模型与只读接口；
2. 公式索引工作区的 UI 布局与显示逻辑；
3. 验收标准与测试方向。

V1 的产品原则是：

- 公式是一级索引；
- 一个公式可以包含多个主题链项目；
- 项目可以只发布部分覆盖，不必等待全部章节完成；
- 未录入默认表示“尚未研究或尚未发布”，不等于“没有关系”；
- 主链、枝子、平行比较、反证是不同的一等研究对象；
- V1 只读展示，不开放编辑、审核、Pull Request 或发布操作；
- 经文正文始终来自现有 Scripture Repository；
- 浏览公式、节点、枝子和比较不写 Comparison History、Research 或 Fingerprint；
- 只有显式“在左侧打开/在右侧打开”才进入阅读与比较。

---

## 2. 范围

### 2.1 V1 包含

- 公式目录；
- 公式下的项目目录；
- 覆盖范围及研究完成度；
- 已发布 Revision 的只读展示；
- 主节点列表；
- 节点下可折叠枝子摘要；
- 枝子状态、类型及研究说明；
- 主节点和枝子的平行经文比较；
- 右栏“经文 / 比较”双 Tab；
- 完整章节预览及引用高亮；
- 显式打开到阅读与比较的左右窗格；
- 工作区内存会话恢复；
- 贡献者与审核信息的只读展示；
- 数据验证、错误隔离和请求竞态保护。

### 2.2 V1 不包含

- 创建或编辑公式；
- 创建、修改、删除或拖拽节点；
- 接枝编辑器；
- 修改枝子状态；
- 在线评论；
- 本地贡献草稿；
- 用户登录、邮件验证或 GitHub OAuth；
- GitHub Pull Request 创建；
- 审核、合并、发布；
- 自动建议对齐；
- AI 自动判定枝子状态；
- 图网络编辑；
- Fingerprint 面板嵌入。

---

## 3. 领域层级

```text
ThemeFormula
└── ThemeChainProject[]
    └── PublishedThemeChainRevision
        └── ThemeChainDetail
            ├── ThemeChainNode[]
            ├── ThemeChainBranch[]
            └── ThemeChainParallelComparison[]
```

说明：

- `ThemeFormula` 是 `N+644`、`N+737` 等一级索引。
- `ThemeChainProject` 表达公式下一个可独立覆盖和发布的研究项目。
- `PublishedThemeChainRevision` 是一次不可变的已审核发布快照。
- `ThemeChainDetail` 同时保存主链、枝子和比较证据，不只保存最终成功对齐。

---

# 4. V1 数据模型

## 4.1 通用 ID

```ts
export type ThemeFormulaId = string;
export type ThemeChainProjectId = string;
export type ThemeChainRevisionId = string;
export type ThemeChainNodeId = string;
export type ThemeChainBranchId = string;
export type ThemeChainComparisonId = string;
export type ContributionId = string;
export type ContributorId = string;
```

所有 ID 必须：

- 非空；
- 在所属集合中唯一；
- 不依赖可见标题；
- 修改标题后保持稳定。

## 4.2 ScriptureReference

```ts
export interface ScriptureReference {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
  readonly absoluteChapterNumber: number;
  readonly verseStart: number;
  readonly verseEnd: number;
}
```

约束：

```text
workCode 非空
bookNumber >= 1
chapterNumber >= 1
absoluteChapterNumber >= 1
verseStart >= 1
verseEnd >= verseStart
```

书卷显示名不存入引用身份。可见 `title` 与 `abbreviation` 必须从当前 Work 的 Book metadata 解析。

## 4.3 ThemeFormula

```ts
export type ThemeFormulaStatus =
  | "proposed"
  | "active"
  | "deprecated";

export interface FormulaBookScope {
  readonly workCode: string;
  readonly bookNumbers: readonly number[];
}

export interface ThemeFormula {
  readonly id: ThemeFormulaId;
  readonly expression: string;
  readonly title: string;
  readonly summary: string;
  readonly sourceScopes: readonly FormulaBookScope[];
  readonly targetScopes: readonly FormulaBookScope[];
  readonly status: ThemeFormulaStatus;
  readonly projectIds: readonly ThemeChainProjectId[];
}
```

`expression` 示例为 `N+644`，但 UI 不应从表达式推导书卷或章节关系；关系必须来自结构化 scope。

## 4.4 ThemeChainProject

```ts
export type ThemeChainPublicationStatus =
  | "exploratory"
  | "published-partial"
  | "published-complete"
  | "inactive";

export interface ThemeChainProject {
  readonly id: ThemeChainProjectId;
  readonly formulaId: ThemeFormulaId;
  readonly title: string;
  readonly summary: string;
  readonly declaredScopes: readonly ThemeChainScope[];
  readonly coverage: ThemeChainCoverage;
  readonly publicationStatus: ThemeChainPublicationStatus;
  readonly currentRevisionId: ThemeChainRevisionId | null;
}
```

## 4.5 Coverage 与 ScopeAssessment

Coverage 回答“这个范围研究过没有”，不得代替枝子状态。

```ts
export interface ThemeChainScope {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterStart: number;
  readonly chapterEnd: number;
}

export type ScopeAssessment =
  | "unexamined"
  | "no-link-observed"
  | "link-proposed"
  | "partially-supported"
  | "link-supported"
  | "counterevidence-observed";

export interface ThemeChainCoverageClaim {
  readonly id: string;
  readonly scope: ThemeChainScope;
  readonly assessment: ScopeAssessment;
  readonly note: string;
}

export type ThemeChainCompleteness =
  | "exploratory"
  | "partial"
  | "substantially-covered"
  | "complete";

export interface ThemeChainCoverage {
  readonly completeness: ThemeChainCompleteness;
  readonly claims: readonly ThemeChainCoverageClaim[];
  readonly coverageNote: string;
}
```

不变量：

```text
unexamined = 尚未研究
no-link-observed = 已研究，当前未观察到足够连接
counterevidence-observed = 已研究并发现反向压力
```

空白不得自动解释为 `no-link-observed`。

## 4.6 ThemeChainNode

```ts
export type ThemeChainEvidenceStatus =
  | "observation"
  | "supported"
  | "contested"
  | "unresolved";

export type ThemeChainRelation =
  | "origin"
  | "development"
  | "contrast"
  | "turning-point"
  | "response"
  | "fulfillment";

export interface ThemeChainNode {
  readonly id: ThemeChainNodeId;
  readonly order: number;
  readonly title: string;
  readonly explanation: string;
  readonly references: readonly ScriptureReference[];
  readonly relationToPrevious: ThemeChainRelation | null;
  readonly evidenceStatus: ThemeChainEvidenceStatus;
}
```

节点只保存结构化研究信息和经文引用，不保存章节正文、Fingerprint 结果、Comparison Pane 状态或 History。

## 4.7 ThemeChainBranch

```ts
export type ThemeChainBranchStatus =
  | "attached"
  | "partially-attached"
  | "detached"
  | "contested"
  | "deferred";

export type ThemeChainBranchKind =
  | "branch"
  | "bridge"
  | "counterevidence"
  | "foreshadowing"
  | "mirror"
  | "unclassified";

export interface ThemeChainBranch {
  readonly id: ThemeChainBranchId;
  readonly parentNodeId: ThemeChainNodeId;
  readonly title: string;
  readonly references: readonly ScriptureReference[];
  readonly kind: ThemeChainBranchKind;
  readonly status: ThemeChainBranchStatus;
  readonly observation: string;
  readonly attachmentNote: string | null;
  readonly targetNodeId: ThemeChainNodeId | null;
  readonly evidenceStatus: ThemeChainEvidenceStatus;
  readonly comparisonId: ThemeChainComparisonId | null;
}
```

设计理由：一个主节点下可以有多个状态不同的枝子；枝子以后可能接到其他节点，因此不能只在父节点上放一个 `branchStatus`。

## 4.8 ThemeChainParallelComparison

```ts
export type ThemeChainResearchSubject =
  | {
      readonly kind: "node";
      readonly nodeId: ThemeChainNodeId;
    }
  | {
      readonly kind: "branch";
      readonly branchId: ThemeChainBranchId;
    };

export interface ParallelPassage {
  readonly label: string;
  readonly references: readonly ScriptureReference[];
}

export type ParallelRelationship =
  | "same-direction"
  | "opposite-direction"
  | "partial"
  | "bridge"
  | "counterexample"
  | "unresolved";

export interface ParallelComparisonDetail {
  readonly sharedQuestion: string;
  readonly leftSubject: string;
  readonly rightSubject: string;
  readonly leftAction: string;
  readonly rightAction: string;
  readonly leftObject: string;
  readonly rightObject: string;
  readonly leftStateChange: string;
  readonly rightStateChange: string;
  readonly leftGodRelationshipChange: string | null;
  readonly rightGodRelationshipChange: string | null;
  readonly relationship: ParallelRelationship;
  readonly conclusion: string;
}

export type ParallelAssessment =
  | "supported"
  | "partially-supported"
  | "insufficient-evidence"
  | "counterevidence"
  | "unresolved";

export interface ThemeChainParallelComparison {
  readonly id: ThemeChainComparisonId;
  readonly subject: ThemeChainResearchSubject;
  readonly left: ParallelPassage;
  readonly right: ParallelPassage;
  readonly detail: ParallelComparisonDetail;
  readonly assessment: ParallelAssessment;
  readonly evidenceStatus: ThemeChainEvidenceStatus;
}
```

`references[]` 只回答“比较哪些经文”；Comparison 必须进一步回答共同问题、两侧动作、对象、状态变化、关系方向与结论。

## 4.9 ThemeChainDetail

```ts
export interface ThemeChainDetail {
  readonly projectId: ThemeChainProjectId;
  readonly title: string;
  readonly summary: string;
  readonly nodes: readonly ThemeChainNode[];
  readonly branches: readonly ThemeChainBranch[];
  readonly comparisons: readonly ThemeChainParallelComparison[];
}
```

Published Revision 必须保留已审核的未接枝子、暂缓项和反证，而不是只留下成功对齐。

## 4.10 作者、贡献与发布 Revision

V1 UI 只读显示，Schema 现在预留。

```ts
export interface PublicAuthorIdentity {
  readonly kind:
    | "github"
    | "verified-email-alias"
    | "local-anonymous";
  readonly handle: string;
}

export interface ContributionAuthor {
  readonly id: ContributorId;
  readonly displayName: string;
  readonly publicIdentity: PublicAuthorIdentity;
}

export interface RevisionContributionCredit {
  readonly contributionId: ContributionId;
  readonly authorId: ContributorId;
  readonly displayName: string;
  readonly creditedNodeIds: readonly ThemeChainNodeId[];
  readonly creditedBranchIds: readonly ThemeChainBranchId[];
  readonly creditedComparisonIds: readonly ThemeChainComparisonId[];
}

export type PublicationDecision =
  | "pending"
  | "accepted"
  | "accepted-as-partial"
  | "changes-requested"
  | "rejected";

export interface ThemeChainReviewRecord {
  readonly structuralReviewPassed: boolean;
  readonly editorialReviewPassed: boolean;
  readonly decision: PublicationDecision;
  readonly note: string;
}

export interface PublishedThemeChainRevision {
  readonly id: ThemeChainRevisionId;
  readonly projectId: ThemeChainProjectId;
  readonly revisionNumber: number;
  readonly detail: ThemeChainDetail;
  readonly coverage: ThemeChainCoverage;
  readonly attribution: readonly RevisionContributionCredit[];
  readonly review: ThemeChainReviewRecord;
  readonly contentHash: string;
}
```

隐私边界：公开 Revision 不应默认公开真实电子邮件、OAuth token、访问令牌或内部账号关联 ID。

---

# 5. V1 读取接口

## 5.1 FormulaIndexCapability

```ts
export interface FormulaDirectoryFilter {
  readonly query: string;
  readonly publicationStatus:
    | ThemeChainPublicationStatus
    | "all";
  readonly completeness:
    | ThemeChainCompleteness
    | "all";
}

export interface FormulaIndexCapability {
  listFormulas(
    filter: FormulaDirectoryFilter,
    signal?: AbortSignal,
  ): Promise<readonly ThemeFormula[]>;

  listProjects(
    formulaId: ThemeFormulaId,
    signal?: AbortSignal,
  ): Promise<readonly ThemeChainProject[]>;

  getPublishedRevision(
    projectId: ThemeChainProjectId,
    signal?: AbortSignal,
  ): Promise<PublishedThemeChainRevision | null>;
}
```

## 5.2 FormulaScripturePreviewCapability

```ts
export interface FormulaChapterKey {
  readonly workCode: string;
  readonly bookNumber: number;
  readonly chapterNumber: number;
}

export interface FormulaPreviewVerse {
  readonly verseNumber: number;
  readonly text: string;
}

export interface FormulaPreviewVerseRange {
  readonly verseStart: number;
  readonly verseEnd: number;
}

export interface FormulaChapterPreview {
  readonly key: FormulaChapterKey;
  readonly workName: string;
  readonly bookTitle: string;
  readonly bookAbbreviation: string;
  readonly absoluteChapterNumber: number;
  readonly requestedVerseRange: FormulaPreviewVerseRange;
  readonly verses: readonly FormulaPreviewVerse[];
}

export interface FormulaScripturePreviewCapability {
  loadChapter(
    reference: ScriptureReference,
    signal?: AbortSignal,
  ): Promise<FormulaChapterPreview>;
}
```

实现内部可以调用现有 Repository 的 Work、Book 与 Verse 读取。UI 不得直接访问 SQLite、TXT bytes、wholeText 或 Reader Session。

Capability 使用 Core 的 ScriptureReference validator，并在完整章节载入后验证请求范围的起始和结束 Verse 均存在。Capability 按 Work、Book、Chapter 缓存验证后的完整章节内容；同章不同范围共享一次读取，但每个返回预览保留自己的 `requestedVerseRange`。同章并发读取共享 in-flight 操作；消费者取消彼此隔离，最后一个消费者退出时取消或失效该操作。读取失败、无效 Repository 数据和已取消操作不得进入缓存，Repository 输入对象不得被修改或冻结。

## 5.3 未来贡献接口边界（V1 不实现）

```ts
export interface ThemeChainBranchAssessment {
  readonly branchId: ThemeChainBranchId;
  readonly status: ThemeChainBranchStatus;
  readonly evidenceStatus: ThemeChainEvidenceStatus;
  readonly assessmentNote: string;
}

export interface ThemeChainContributionPayload {
  readonly addedNodes: readonly ThemeChainNode[];
  readonly addedBranches: readonly ThemeChainBranch[];
  readonly branchAssessments: readonly ThemeChainBranchAssessment[];
  readonly addedComparisons: readonly ThemeChainParallelComparison[];
  readonly coverageClaims: readonly ThemeChainCoverageClaim[];
  readonly contributorNote: string;
}
```

GitHub Pull Request、下载包或维护者导入应当是未来可替换的传输适配器，不进入核心领域状态。

---

# 6. 数据验证

## 6.1 Revision 验证器

```ts
export type ThemeChainValidationResult =
  | { readonly valid: true }
  | {
      readonly valid: false;
      readonly reason: string;
      readonly entityId?: string;
    };

export function validatePublishedThemeChainRevision(
  revision: PublishedThemeChainRevision,
): ThemeChainValidationResult;
```

最低检查：

- Revision、Project、Formula ID 非空；
- Node、Branch、Comparison ID 各自唯一；
- Node `order` 唯一且严格递增；
-所有 ScriptureReference 合法；
- Branch 的 `parentNodeId` 存在；
- Branch 的 `targetNodeId` 为空或指向现有 Node；
- Branch 的 `comparisonId` 为空或指向现有 Comparison；
- Comparison 的 subject 指向现有 Node 或 Branch；
- Comparison 左右至少各有一个引用；
- `counterevidence` kind 不得被无提示地映射为普通 detached；
- Coverage scope 与 claim 合法；
- `complete` 项目不得含 `unexamined` 的声明范围；
- `accepted-as-partial` 必须有非空 coverage note；
- attribution 中引用的 Node/Branch/Comparison 必须存在；
-详情数组和结果对象遵守不可变性约定。

## 6.2 请求竞态

所有异步读取必须支持 request generation 或 AbortSignal。

```text
选择项目 A → A 加载中 → 选择项目 B → A 后返回
```

A 不得覆盖 B。

章节预览同理：旧章请求不能覆盖当前新章。

---

# 7. 工作区内存状态

```ts
export type SelectedResearchSubject =
  | { readonly kind: "node"; readonly id: ThemeChainNodeId }
  | { readonly kind: "branch"; readonly id: ThemeChainBranchId };

export interface FormulaWorkspaceScrollState {
  readonly formulaDirectoryScrollTop: number;
  readonly projectDirectoryScrollTop: number;
  readonly nodeListScrollTop: number;
  readonly previewScrollTop: number;
}

export interface FormulaWorkspaceSession {
  readonly directoryQuery: string;
  readonly publicationFilter: ThemeChainPublicationStatus | "all";
  readonly completenessFilter: ThemeChainCompleteness | "all";
  readonly selectedFormulaId: ThemeFormulaId | null;
  readonly selectedProjectId: ThemeChainProjectId | null;
  readonly selectedSubject: SelectedResearchSubject | null;
  readonly expandedNodeIds: readonly ThemeChainNodeId[];
  readonly rightPaneTab: "scripture" | "comparison";
  readonly previewKey: FormulaChapterKey | null;
  readonly scroll: FormulaWorkspaceScrollState;
}
```

状态所有权：

- App：工作区选择、FormulaWorkspaceSession、详情缓存、章节缓存；
- Capability：读取、验证、错误映射、请求失效；
-组件：hover、focus、DOM refs 等短生命周期状态；
- Repository：Work、Book、Chapter、Verse 权威正文。

V1 不把 Session 写入 localStorage。切换工作区后恢复；完整刷新后可以清空。

---

# 8. UI 信息架构

## 8.1 顶级导航

```text
阅读与比较 | 全书搜索 | 公式索引
```

公式索引工作区不与 Fingerprint Analysis 共用主要布局。

## 8.2 桌面三栏

```text
┌────────────────────┬────────────────────────────┬────────────────────────────┐
│ 左栏：索引层       │ 中栏：研究结构层           │ 右栏：证据层               │
│ 约 24%             │ 约 38%                     │ 约 38%                     │
│                    │                            │                            │
│ 公式 → 项目        │ 覆盖声明                   │ [经文] [比较]              │
│ 覆盖/发布状态      │ 主节点                     │ 当前对象状态条             │
│ 筛选与搜索         │ 折叠研究细节（枝子）       │ 完整章节或结构化比较       │
└────────────────────┴────────────────────────────┴────────────────────────────┘
```

三栏分别独立滚动。不要增加第四栏。

## 8.3 左栏：公式与项目目录

显示：

- 公式表达式，例如 `N+644`；
- 涉及书卷；
- 项目标题；
- publication status；
- completeness；
-覆盖摘要。

不显示：

- 具体枝子；
- 比较详情；
-完整经文；
-贡献编辑控件。

筛选：

```text
搜索公式、书卷或项目
发布状态
覆盖完成度
```

## 8.4 中栏：项目、节点与枝子

顶部显示：

- 项目标题；
- 公式；
- 简短摘要；
-发布状态；
- Revision；
-贡献者摘要；
-覆盖声明。

覆盖声明必须明确：

```text
未覆盖或空白范围表示尚未研究/尚未发布，不表示没有关系。
```

主节点默认简洁显示：

```text
序号 · 节点标题
本地化经文范围
简短解释
研究细节：3 已接 · 2 部分 · 4 未接 · 1 反证
[预览] [在左侧打开] [在右侧打开]
```

点击“研究细节”展开枝子：

- 显示 kind；
- 显示准确 status 文本；
- 显示证据状态；
- 显示简短 observation；
- 不使用颜色作为唯一状态表达；
- `counterevidence` 永远不可被默认过滤；
-枝子默认折叠，避免普通读者被研究细节淹没。

选择主节点或枝子只更新右栏，不离开公式索引工作区。

## 8.5 右栏：[经文] / [比较]

### 状态条

示例：

```text
当前：主节点 · 已支持
当前：枝子 · 已检验 · 当前未接入
当前：反证 · 已记录
当前：范围 · 尚未研究
```

必须清楚区分“尚未研究”与“已研究但未接入”。

### 经文 Tab

- 从 Scripture Repository 读取完整章节；
-高亮当前主节点或枝子的引用范围；
-同章切换复用章节缓存；
-跨章或跨 Work 才加载新章；
-标题固定，经文列表独立滚动；
-本地化书卷名来自当前 Work metadata。

### 比较 Tab

固定顺序显示：

1. 共同问题；
2. 左侧经文范围；
3. 左侧主体、动作、对象；
4. 右侧经文范围；
5. 右侧主体、动作、对象；
6. 两侧状态变化；
7. 与神关系变化（如有）；
8. relationship；
9. assessment；
10. evidence status；
11. 结论或未接原因。

选择未接枝子时，比较 Tab 必须解释“为什么当前未接入”，不得表现为空数据。

## 8.6 显式导航

- `预览`：留在公式索引工作区；
- `在左侧打开`：切换到阅读与比较并导航左窗格；
- `在右侧打开`：切换到阅读与比较并导航右窗格。

仅显式打开使用现有 Comparison History 语义。预览、选择、展开和切换 Tab 不写 History、Research 或 Fingerprint。

## 8.7 响应式

桌面：三栏。

中等宽度：左侧索引可折叠，中栏与右栏并列。

窄屏约 400px：采用步骤视图，不把三栏无限堆叠：

```text
[公式] [主题链] [证据]
```

流程：选择公式/项目 → 节点/枝子 → 经文/比较。顶部提供逐级返回，状态保持在 App Session。

---

# 9. 显示逻辑

## 9.1 初始选择

- 有公式时选择第一条可用公式；
- 有项目时选择第一条已发布或探索项目；
- 有节点时选择第一主节点；
- 默认右栏 Tab 为“经文”；
- 若无数据，显示明确空状态，不抛异常。

## 9.2 节点与枝子选择

- 选节点：显示节点引用与节点 Comparison；
- 选枝子：显示枝子引用、准确状态、attachment note 与枝子 Comparison；
- 同章选择不重复加载正文；
- 切换对象自动滚动到目标经节；
-旧异步结果不得覆盖当前选择。

## 9.3 状态映射

UI 可以压缩色组，但详情必须保留准确状态：

```text
绿色：attached
黄色：partially-attached / deferred
浅灰：detached / unclassified
红橙：contested / counterevidence
```

每项同时显示文字和图标/边框，不能只靠颜色。

## 9.4 Coverage 与 BranchStatus

- Coverage 显示在项目和范围层；
- BranchStatus 显示在枝子层；
-不能用 `coverage=partial` 表示某枝子 detached；
-不能把 unexamined 显示成“未接入”。

## 9.5 错误隔离

- 公式列表失败：左栏错误；
- 项目详情失败：中栏错误，左栏保留；
-章节读取失败：右栏错误，中栏保留；
-比较缺失：右栏显示“当前没有已发布比较”，不得清空经文预览；
-无效枝子引用：在枝子项中显示错误，不静默丢弃；
-作者/署名读取失败：不阻断主题链阅读。

---

# 10. 性能与缓存

V1 只需两个内存缓存：

```ts
Map<ThemeChainProjectId, PublishedThemeChainRevision>
Map<string, FormulaChapterPreview>
```

章节缓存键：

```text
workCode:bookNumber:chapterNumber
```

不需要：

- localStorage 章节缓存；
- Service Worker 主题链缓存；
-全量全文索引；
-预加载所有公式的所有 Revision。

目录加载摘要，选择项目后才加载 Revision。

---

# 11. V1 验收标准

## 11.1 数据与验证

1. 公式 ID、项目 ID、Revision ID 稳定且非空。
2. Node、Branch、Comparison ID 唯一。
3. 节点 order 唯一且严格递增。
4. ScriptureReference 验证正确。
5. Branch parentNodeId 必须存在。
6. Branch targetNodeId 为空或有效。
7. Comparison subject 必须存在。
8. Coverage 与 BranchStatus 为独立字段。
9. `unexamined` 不被显示为 detached。
10. counterevidence 不被过滤或降级。
11. `complete` 项目不存在未研究声明范围。
12. `accepted-as-partial` 包含覆盖说明。
13. 署名引用的实体必须存在。
14. 已发布结果满足不可变性约定。

## 11.2 Capability

15. 能列出公式。
16. 能按公式列项目。
17. 能读取已发布 Revision。
18. 未知项目返回 null 或 typed not-found。
19. 无效 Revision 返回 typed invalid-data。
20. stale 项目请求不能覆盖新选择。
21. stale 章节请求不能覆盖新选择。
22. UI 不直接访问 SQLite 或 TXT。

## 11.3 工作区 UI

23. 顶层有“公式索引”工作区。
24. 桌面三栏职责明确。
25. 左栏不显示枝子明细。
26. 中栏显示覆盖声明。
27. 节点保持主链优先。
28. 研究细节默认折叠。
29. 枝子展开显示 kind、status 和 evidence status。
30. 反证始终可见。
31. 右栏提供“经文 / 比较”Tab。
32. 节点与枝子复用同一右栏。
33. 未接枝子说明未接原因。
34. “尚未研究”和“已检验未接”视觉与文本不同。
35. 书卷名使用对应 Work metadata。
36. 不在主题链数据中复制章节正文。

## 11.4 预览与导航

37. 完整章节读取成功。
38. 引用范围正确高亮。
39. 同章节点/枝子切换不重复加载章节。
40. 跨章或跨 Work 加载新章。
41. 目标经节滚动进视图。
42. “预览”不离开工作区。
43. “在左侧打开”导航左窗格。
44. “在右侧打开”导航右窗格。
45. 相反窗格保持不变。
46. 返回工作区恢复公式、项目、对象和 Tab。
47. 返回工作区不重复读取已缓存 Revision。

## 11.5 状态与写入边界

48. 选择公式不写 Comparison History。
49. 选择节点/枝子不写 Comparison History。
50. 切换经文/比较 Tab 不写 Comparison History。
51. 预览不写 Research。
52. 预览不写 Fingerprint。
53. 仅显式打开使用现有 Comparison 导航语义。
54. 应用刷新可清空 V1 瞬时 Session。
55. V1 没有编辑和发布控件。

## 11.6 响应式与可访问性

56. 桌面三栏各自可滚动。
57. 三栏无页面级横向溢出。
58. 窄屏使用公式/主题链/证据步骤视图。
59. 键盘可选择公式、项目、节点和枝子。
60. 当前对象具有 aria-current 或等价状态。
61. 状态不只靠颜色表达。
62. Tab 使用正确语义。
63. 错误、加载和选择变化有适度 aria-live。
64. 打开到比较后焦点落在目标窗格。
65. 返回公式索引后焦点恢复到之前对象。

---

# 12. 测试方向

## 12.1 模型与验证器单元测试

- 重复 Node ID；
- 重复 Branch ID；
- 重复 Comparison ID；
-重复 order；
-非法 Verse 范围；
-无效 parentNodeId；
-无效 targetNodeId；
-无效 comparisonId；
-Comparison 指向不存在对象；
-Comparison 左右空引用；
-完整项目含 unexamined；
-部分发布缺覆盖说明；
-counterevidence 完整保留；
-不可变数组和对象。

## 12.2 Capability 测试

- listFormulas；
- listProjects；
- getPublishedRevision；
-未知 ID；
-typed read failure；
-typed invalid data；
-AbortSignal；
-generation 竞态；
-缓存命中；
-缓存失效边界；
-Repository Book/Verse 映射。

## 12.3 组件测试

- 公式选择更新项目；
-项目选择加载 Revision；
-第一节点自动选择；
-研究细节展开/折叠；
-枝子状态摘要计数；
-反证不被过滤；
-节点选择更新右栏；
-枝子选择更新右栏；
-经文 Tab 高亮范围；
-比较 Tab 字段顺序；
-未接原因显示；
-Coverage 与 BranchStatus 独立展示；
-空状态与错误隔离；
-显式左右打开；
-无 History/Research/Fingerprint 写入。

## 12.4 App 集成测试

流程：

```text
进入公式索引
→ 选择公式和项目
→ 展开节点枝子
→ 选择枝子
→ 切换比较 Tab
→ 在右侧打开
→ 返回公式索引
```

断言：

- 公式、项目、枝子选择恢复；
- Tab 恢复；
- Revision 未重复加载；
-章节缓存仍有效；
-相反 Comparison Pane 未变化；
-浏览动作没有额外 History 或 Research 写入。

## 12.5 浏览器验收

桌面约 1440×900：

- 三栏比例合理；
-三栏独立滚动；
-主节点优先；
-枝子展开不破坏布局；
-经文/比较 Tab 清楚；
-本地化书卷名；
-右栏标题固定；
-无横向溢出。

窄屏约 400×900：

- 公式/主题链/证据步骤切换；
-状态与选择保留；
-返回路径明确；
-枝子列表可滚动；
-比较详情可阅读；
-没有三栏强行并排；
-无横向溢出。

## 12.6 真实数据试点

第一批 fixture 建议保持极小：

- 1 个公式；
-1 个项目；
-1 个 partial Revision；
-2 至 3 个主节点；
-每节点 1 至 3 个枝子；
-至少一个 attached；
-至少一个 partially-attached；
-至少一个 detached；
-至少一个 counterevidence；
-至少一个 deferred；
-至少一个主节点 Comparison；
-至少一个枝子 Comparison。

Fixture 必须明确标记为试点数据，不能暗示已完成全部章节研究。

---

# 13. 推荐开发顺序

## Slice 1：Schema 与验证器

- 类型；
-验证器；
-冻结与 ID 规则；
-纯单元测试。

## Slice 2：只读 Capability

-公式目录；
-项目目录；
-Revision 读取；
-错误与竞态；
-缓存。

## Slice 3：工作区壳层

-顶级导航；
-三栏布局；
-Session；
-空状态。

## Slice 4：主节点与经文预览

-节点列表；
-章节读取；
-高亮；
-左右打开。

## Slice 5：枝子与研究细节

-摘要计数；
-折叠列表；
-准确状态；
-反证保留。

## Slice 6：比较 Tab

-主节点 Comparison；
-枝子 Comparison；
-未接原因；
-证据状态。

## Slice 7：响应式、会话与完整验收

-窄屏步骤视图；
-工作区往返恢复；
-浏览器验收；
-资产身份检查。

不要在上述 Slice 完成前开始用户账号、贡献草稿、Pull Request、审核或发布功能。

---

# 14. Git 与验收纪律

每个 Slice 必须：

-验证预期 HEAD；
-检查 staged/unstaged 状态；
-限制精确 changed-file allowlist；
-运行最小相关测试，再运行构建；
-检查 Scripture、Fingerprint、History、Research 资产未变化；
-通过实质性门槛后及时提交；
-不把 whitespace/EOL 检查作为功能验收门槛；
-不为格式诊断修改 `.gitattributes` 或 Git 配置。

---

# 15. V1 完成定义

```text
FORMULA_DIRECTORY: PASS
PROJECT_DIRECTORY: PASS
PARTIAL_COVERAGE: EXPLICIT
UNEXAMINED_IS_NOT_NO_LINK: PASS
MAIN_NODES: PASS
BRANCHES: READ_ONLY
BRANCH_STATUS: PASS
COUNTEREVIDENCE: PRESERVED
NODE_COMPARISON: PASS
BRANCH_COMPARISON: PASS
SCRIPTURE_TAB: PASS
COMPARISON_TAB: PASS
OPEN_LEFT: PASS
OPEN_RIGHT: PASS
WORKSPACE_SESSION: PRESERVED
COMPARISON_HISTORY_ON_PREVIEW: NO WRITE
RESEARCH_ON_PREVIEW: NO WRITE
FINGERPRINT_WRITE: NO
DESKTOP_LAYOUT: PASS
NARROW_WORKFLOW: PASS
CONTRIBUTION_EDITING: NOT IMPLEMENTED
GITHUB_INTEGRATION: NOT IMPLEMENTED
ASSETS: UNCHANGED
```

---

# 16. 后续版本预留

## V2：本地贡献草稿

- 添加节点、枝子和比较；
-状态选择；
-覆盖声明；
-本地验证；
-本地保存；
-导出贡献包。

## V3：协作提交

- 身份供应方；
-公开作者身份；
-GitHub Pull Request 适配器；
-审核；
-合并为新 Revision；
-贡献级署名。

## V4：研究辅助

- 枝子状态筛选；
-跨公式比较；
-可视化关系图；
-自动候选建议，但不得自动发布或过滤反证。

---

## 来源与边界说明

本规范以当前讨论中的产品规划为建议基础：公式作为一级索引、允许部分覆盖、主链下保留枝子、比较证据结构化、反证不被过滤、未来通过贡献与审核逐步发布。现有仓库规范明确：Fingerprint Analysis 与阅读比较窗格、Structure 和活动 Step 紧密关联；展示型操作不应产生 History、Research 或 Fingerprint 写入；仓库验收重视预期 HEAD、精确变更范围和实质性测试。本规范据此保持公式索引工作区与 Fingerprint 生命周期分离。
