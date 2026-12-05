# BRM P0-B.3 统一公式索引与主题研究工作区合并决策规范 V1

**状态：** DRAFT FOR REVIEW  
**规范类型：** 产品与实现边界决策  
**适用范围：** Bible Research Workbench 桌面横向研究工作区  
**前置基线：** P0-B.2、P0-B.2.1、P0-B.2.2、P0-B.2.3 已完成  
**目标阶段：** P0-B.3 统一工作区  

---

## 1. 目的

本规范决定将当前彼此分离的“公式索引”和“主题关系研究”体验合并为一个连续的桌面研究工作区。

合并后的主路径为：

```text
Formula 定位
→ Chapter-pair 选择
→ Reviewed Theme Chain 主题选择
→ 当前主题步骤
→ 步骤证据详情
→ Reading and Comparison
```

本规范只改变界面组合、导航方式与页面内状态所有权，不改变 Formula、Chapter-pair、Reviewed Theme Chain、Scripture、History、Research 或 Fingerprint 的数据语义和权威边界。

---

## 2. 当前问题

当前选择 `n+644` 后，默认 Chapter-pair 为：

```text
《列王纪下》1 ↔《马可福音》1
CUVS 314 ↔ CUVS 958
```

“公式索引”页面能够显示 Formula、覆盖摘要、Chapter-pair 和当前局部主题信息，但要浏览与该来源 Revision 对应的全部 Reviewed Theme Chain 章节主题，用户必须点击“打开主题关系研究”。

独立研究页面能够显示全部既有主题、当前主题步骤和步骤详情，但页面结构、标题、操作位置和导航方式与公式索引明显不同。结果是同一研究流程被表现为两个相互跳转的页面，Formula 与 Chapter-pair 上下文也在视觉上暂时退出。

### 2.1 产品问题

- 全部既有主题的可发现性依赖一次换页操作。
- 用户容易把 Formula 候选关系与 Reviewed Theme Chain 研究内容理解为两个脱节功能。
- Formula、Chapter-pair、主题和步骤不能在同一视野中连续操作。
- “打开主题关系研究”与“返回公式索引”承担了不必要的页面往返。
- 两个工作区分别维护加载和选择状态，增加重复实现与回归面。

### 2.2 不属于本问题的事项

以下内容不是合并动机，也不由本规范改变：

- Formula 是否构成释经证据；
- Reviewed Theme Chain 的研究结论是否成立；
- SQLite 或 Manifest 的结构；
- Revision 发布流程；
- Research、History 或 Fingerprint 的写入模型；
- 手机或窄屏支持。

---

## 3. 产品决策

### 3.1 决策

采用一个统一的桌面三栏工作区，暂定名称：

```text
公式与主题研究
```

Formula、Chapter-pair、Reviewed Theme Chain 主题、步骤和步骤详情在同一工作区内连续显示。

### 3.2 页面身份

合并完成后：

- “公式索引”不再只是进入研究页之前的目录页面；
- “主题关系研究”不再作为用户可感知的独立页面；
- 两者共同成为“公式与主题研究”工作区的不同信息层级；
- Reading and Comparison 仍为独立工作区。

### 3.3 桌面优先

V1 只支持桌面横向研究工作区。

```text
支持：桌面横向布局
非目标：手机、窄屏和单栏响应式重排
```

320 px 和 390 px 不作为 P0-B.3 的验收视口。

---

## 4. 统一信息架构

### 4.1 第一栏：Formula 与 Chapter-pair 导航

第一栏保持现有公式索引的定位职责，包含：

- Formula 搜索；
- Formula 状态和项目筛选；
- Formula 列表；
- 当前 Formula 摘要；
- 覆盖摘要；
- Chapter-pair 列表；
- 当前 Chapter-pair 选择状态。

第一栏始终保留，不因主题或步骤选择而消失。

### 4.2 第二栏：共享主题与研究步骤

第二栏合并“全部既有主题”和“当前主题步骤”两个层级。

推荐结构：

```text
共享主题链
当前主题：神的主权
主题 1 / 16
[切换主题 ▼]

研究步骤与来源记录
01 ...
02 ...
03 ...
```

#### 主题选择器

主题选择器必须：

- 显示当前主题名称；
- 显示当前位置，例如 `1 / 16`；
- 可展开全部现有主题；
- 按 `sequenceNo` 升序显示；
- 保留原始 `researchStatus` 作为次级来源信息；
- 使用 `chapterThemeId` 或 `sequenceNo` 的稳定身份，不使用数组索引。

#### 步骤列表

步骤列表必须：

- 只显示当前主题的步骤；
- 按 `displayOrder` 升序；
- 保留所有来源记录类型；
- 不隐藏 `COUNTEREVIDENCE`、`LIMITATION`、`NON_MATCH`、`INSUFFICIENT_EVIDENCE` 或 `UNCLASSIFIED`；
- 用 `themeStepId` 作为选中身份；
- 不把来源强度转换成研究结论。

### 4.3 第三栏：当前步骤详情

第三栏采用已验证的主题研究步骤详情结构，显示：

- `rowType`；
- `focus`；
- `correspondence`；
- `stepNo`，如存在；
- 所有成员；
- member observation；
- `referenceKind` 的中性标签；
- source reference；
- anchors；
- interpretation；
- anomaly；
- boundary counterevidence；
- strength code 和 strength label；
- source row type；
- source sheet 与 source row；
- notes；
- “在阅读与比较中打开”。

第三栏不得重新使用早期只显示简化主张的详情卡作为最终详情基线。

---

## 5. 数据语义与权威边界

### 5.1 Formula 上下文

Formula 上下文负责候选定位：

```text
formulaId
chapterPairId
formula expression
left/right WorkCode
left/right absolute chapter
```

以 `n+644` 为当前验收对象时：

```text
Formula：n+644
Left：CUVS / absolute 314
Right：CUVS / absolute 958
```

### 5.2 Reviewed Theme Chain 上下文

Reviewed Theme Chain 上下文负责现有研究内容：

```text
datasetId
revisionId
chapterThemeId
sequenceNo
themeStepId
```

### 5.3 数据集匹配

必须继续使用精确 Revision 匹配：

```ts
pair.sourceThemeChainRevisionId ===
dataset.currentRevision.revisionId
```

禁止：

- 使用 `datasets[0]`；
- 根据显示标题匹配；
- 硬编码 dataset ID；
- 硬编码 dataset code；
- 根据 Formula 表达式推测数据集；
- 找不到匹配时回退到其他数据集。

找不到匹配 Revision 时必须 fail closed，并在第二栏显示明确错误。

### 5.4 UI 合并不等于模型合并

Formula 与 Reviewed Theme Chain 仍是两个独立权威来源。

不得：

- 把 Formula Chapter-pair 当作 Reviewed Theme Chain 主题；
- 把主题 `sequenceNo` 当作圣经章号；
- 把 strength/status 当作当前研究结论；
- 把 16 个主题或 168 个步骤复制到 UI 常量或第二份 JSON。

---

## 6. 状态所有权

### 6.1 统一工作区拥有的选择状态

统一工作区应成为以下页面内选择的唯一所有者：

```ts
selectedFormulaId
selectedChapterPairId
selectedChapterThemeSequenceNo
selectedThemeStepId
```

不得让 App 和子组件同时成为同一选择的双重权威。

### 6.2 会话恢复

P0-B.3 V1 的恢复要求：

| 状态 | 页面往返恢复 | 浏览器刷新恢复 |
|---|---:|---:|
| Formula | 是 | 沿用现有合同 |
| Chapter-pair | 是 | 沿用现有合同 |
| Chapter theme | 当前组件会话内 | 否 |
| Theme step | 当前组件会话内 | 否 |

主题和步骤的刷新恢复属于后续授权，不应为本次合并扩大 `FormulaWorkspaceSession`。

### 6.3 重置规则

- 切换 Formula：重置 Chapter-pair、主题和步骤到新 Formula 的有效默认值；
- 切换 Chapter-pair：重新匹配数据集，并重置主题和步骤；
- 切换主题：清除旧步骤选择，并选择新主题最小 `displayOrder`；
- 切换步骤：只更新第三栏；
- 进入 Reading and Comparison：不改变统一工作区的 Formula/Chapter-pair 会话选择。

---

## 7. 加载顺序

统一工作区必须按以下顺序加载：

```text
1. 加载 Formula 列表和当前 Formula
2. 加载当前 Formula 的 Chapter-pair 列表与详情
3. 读取 pair.sourceThemeChainRevisionId
4. listDatasets()
5. 精确匹配 dataset.currentRevision.revisionId
6. loadOverview(matchedDatasetId)
7. 选择最小 sequenceNo
8. loadChapter(matchedDatasetId, selectedSequenceNo)
9. 选择最小 displayOrder
```

### 7.1 按需加载

初始状态：

```text
listDatasets = 1
loadOverview = 1
loadChapter = 1
```

切换主题时：

```text
loadChapter += 1
```

禁止初始调用 `loadChapter` 16 次，也禁止初始将全部 168 个步骤渲染到 DOM。

### 7.2 异步状态

第二栏必须独立支持：

```text
overview loading / empty / error / ready
chapter idle / loading / empty / error / ready
```

快速切换主题时，旧请求不得覆盖较新的选择。

---

## 8. 导航决策

### 8.1 删除页面跳转

合并后取消用户可感知的：

```text
打开主题关系研究
返回公式索引
```

两个按钮不应继续作为页面往返入口。

### 8.2 替代操作

如果主题选择器默认折叠，可提供当前工作区内部操作：

```text
查看全部共享主题
```

该操作只能展开或聚焦第二栏的主题选择器，不改变顶层 workspace view。

### 8.3 Reading and Comparison

继续保留：

```text
在阅读与比较中打开
```

该操作使用 Formula Chapter-pair 的 Scripture 身份，不使用当前主题或步骤改写左右章节。

对于当前验收对象，必须始终打开：

```text
Left：CUVS / absolute 314
Right：CUVS / absolute 958
```

---

## 9. 只读与写入边界

统一工作区中的以下操作必须是只读的：

- Formula 选择；
- Chapter-pair 选择；
- 主题选择；
- 步骤选择；
- anchor 展开；
- 来源与技术信息展开。

上述操作不得直接：

- 写 History；
- 写 Research；
- 写 Fingerprint；
- 修改 Formula；
- 修改 Chapter-pair；
- 修改 SQLite；
- 修改 Manifest；
- 修改 Revision；
- 修改 research status 或 strength code。

“在阅读与比较中打开”继续沿用现有 Comparison 导航和 History 合同，不得产生额外重复写入。

---

## 10. 桌面布局要求

### 10.1 支持视口

P0-B.3 最低验收视口：

```text
1366 × 768
1920 × 1080
```

### 10.2 三栏要求

- 三栏保持同一行；
- 第一栏可滚动 Formula 和 Chapter-pair；
- 第二栏可滚动主题与步骤；
- 第三栏可滚动详情；
- 不产生页面级水平溢出；
- 长主题标题可换行；
- anchors、notes 和 source references 不撑破第三栏；
- 1920 px 下允许非阻断性右侧空白，但应保持内容区比例稳定。

### 10.3 非目标视口

以下不属于验收范围：

```text
390 × 844
320 × 720
手机竖屏
窄屏单面板导航
```

---

## 11. 可访问性

统一工作区必须：

- 为 Formula、Chapter-pair、主题和步骤列表提供可访问名称；
- 使用 button 承载可点击选择；
- 使用 `aria-current="true"` 标识当前 Chapter-pair、主题和步骤；
- 为 loading 使用 live region；
- 为 error 使用 alert；
- 允许键盘完成 Formula → Chapter-pair → 主题 → 步骤的主路径；
- 展开内容继续使用原生 `details/summary`；
- 不仅依赖颜色表达来源状态或选择状态。

---

## 12. 组件与架构决策

### 12.1 目标组合

建议以现有 Formula 工作区作为统一容器，将主题目录、步骤列表和步骤详情作为可复用的只读研究子视图内嵌。

### 12.2 迁移原则

- 第一阶段复用现有 Reader port；
- feature 只依赖 application port；
- feature 不直接导入 SQLite reader、`sql.js` 或资产路径；
- 不扩展 Reader API，除非只读调查证明当前接口不足；
- 不复制 `ThemeRelationResearchWorkspace` 的加载逻辑到另一组件后长期双轨维护。

### 12.3 旧组件退役

`ThemeRelationResearchWorkspace` 的退役分两步：

1. 先将其可复用部分抽取或内嵌到统一工作区，并保持旧路径可回退；
2. 统一路径通过全部测试与桌面验收后，再删除旧 workspace view、导航接线、重复样式和专用测试。

不得在首次整合提交中同时进行大规模删除和重写。

---

## 13. 实施分片

### P0-B.3.0：合并前只读调查

输出：

- 当前组件与状态所有权图；
- App workspace view 切换路径；
- FormulaWorkspaceSession 字段；
- 重复加载点；
- 可复用子视图边界；
- 受影响测试清单；
- 建议修改文件清单。

不改生产代码。

### P0-B.3.1：统一工作区内嵌

目标：

- 在 Formula 工作区加载匹配的 Reviewed Theme Chain；
- 第二栏显示主题选择和当前主题步骤；
- 第三栏显示完整步骤详情；
- 保持旧独立页面作为临时回退；
- 保持现有按钮和 App route 暂时可用。

### P0-B.3.2：默认路径切换

目标：

- 默认在统一工作区显示主题研究；
- 移除“打开主题关系研究”的换页行为；
- 移除“返回公式索引”；
- 更新 App 集成测试和导航合同；
- 保持 Reading and Comparison 行为。

### P0-B.3.3：旧页面清理

目标：

- 删除不再使用的 workspace view；
- 删除重复加载逻辑；
- 删除重复样式；
- 删除只属于旧页面的测试；
- 重新运行完整回归和桌面验收。

---

## 14. 验收标准

### 14.1 功能

- 选择 `n+644` 后，默认显示《列王纪下》1 ↔《马可福音》1；
- 同一工作区显示当前主题为“神的主权”，并显示 `1 / 16`；
- 可切换全部 16 个真实主题；
- 主题 1、2、14、16 分别显示真实的 7、9、13、9 个步骤；
- 切换主题只按需加载该主题；
- 切换步骤更新第三栏；
- 反证、限制和非匹配记录保持可见；
- 七种引用类型保持中性标签；
- anchors、notes 和技术信息可展开。

### 14.2 数据身份

- 数据集按来源 Revision 精确匹配；
- 无匹配时 fail closed；
- 不依赖数据集数组顺序；
- 不硬编码主题目录或步骤数；
- 不修改冻结资产。

### 14.3 导航

- Formula 和 Chapter-pair 上下文在主题切换时不变；
- 不再通过独立页面浏览主题；
- Reading and Comparison 打开 CUVS 314 ↔ CUVS 958；
- 返回 Formula 工作区后恢复 Formula 与 Chapter-pair；
- V1 不要求恢复主题和步骤到浏览器刷新后。

### 14.4 工程

- 相关组件测试通过；
- App 集成测试通过；
- 架构依赖测试通过；
- TypeScript 通过；
- Production build 通过；
- 1366 × 768 桌面验收通过；
- 1920 × 1080 桌面验收通过；
- 无权威资产变化；
- 工作树最终干净。

---

## 15. 明确非目标

P0-B.3 不实现：

- 手机或窄屏支持；
- 主题编辑；
- 步骤编辑；
- 人工审核；
- 发布新 Revision；
- Research 写入；
- Fingerprint 写入；
- 主题选择刷新恢复；
- 步骤选择刷新恢复；
- 全部 168 步并行加载；
- Formula 与 Reviewed Theme Chain 数据模型合并；
- 新的 SQLite 或 JSON 资产；
- 新的 Reader API，除非另行授权；
- UI 内推导或生成新主题。

---

## 16. 停止条件

出现以下任一情况，实施必须停止并报告：

1. 需要修改 SQLite 或 Manifest；
2. 需要硬编码 16 个主题或步骤数；
3. 无法按 `sourceThemeChainRevisionId` 精确匹配数据集；
4. 需要让 feature 直接依赖 platform SQLite reader；
5. 初始必须加载 16 个章节详情；
6. 合并导致 Formula 或 Chapter-pair 身份改变；
7. Reading and Comparison 不再打开 CUVS 314 ↔ CUVS 958；
8. 浏览主题产生 History、Research 或 Fingerprint 写入；
9. `COUNTEREVIDENCE` 或 `LIMITATION` 被过滤；
10. 桌面三栏出现不可访问的重叠或水平溢出；
11. 自动化测试、TypeScript 或 build 失败；
12. 出现未授权文件修改。

---

## 17. 决策摘要

```text
DECISION:
MERGE FORMULA INDEX AND THEME RELATION RESEARCH

TARGET:
ONE DESKTOP THREE-COLUMN RESEARCH WORKSPACE

LEFT COLUMN:
FORMULA AND CHAPTER-PAIR NAVIGATION

MIDDLE COLUMN:
REVIEWED THEME SELECTION AND CURRENT THEME STEPS

RIGHT COLUMN:
CURRENT STEP EVIDENCE AND SOURCE DETAILS

DATASET MATCH:
PAIR SOURCE REVISION === DATASET CURRENT REVISION

INITIAL DETAIL LOADS:
ONE

MOBILE SUPPORT:
OUT OF SCOPE

AUTHORITATIVE ASSET CHANGES:
NONE

RESEARCH WRITE:
NO

FINGERPRINT WRITE:
NO

DIRECT HISTORY WRITE:
NO

READING AND COMPARISON:
PRESERVE CUVS 314 ↔ CUVS 958
```

---

## 18. 批准条件

本规范获批准后，下一步先执行：

```text
P0-B.3.0：Formula Index 与 Theme Relation Research 合并前只读调查
```

只读调查完成并确认组件、状态、接线和测试边界后，才进入 P0-B.3.1 生产实现。

---

## 19. 参考资料

- `BRM.md`，Bible Research Workbench 当前代码与工程边界导出。
- 已完成的 P0-B.2 系列实现、测试和桌面浏览器验收记录。
- 当前 Formula Index 与 Theme Relation Research 工作区截图。

本规范中的产品布局、阶段拆分和状态所有权属于 P0-B.3 的提议性决策，须经批准后成为实施依据。
