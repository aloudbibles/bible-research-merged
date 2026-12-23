# Bible Research macOS M1-C-E 基线冻结决议（V1）

- **决议编号：** BRM-MACOS-M1CE-BASELINE-FREEZE-V1
- **决议日期：** 2026-12-23
- **决议状态：** GO（限于独立离线 React/Vite 技术探针）
- **证据性质：** GitHub 托管 macOS Runner 实际运行记录
- **适用范围：** macOS WKWebView 离线静态资源加载技术基线；不构成产品发布批准

## 一、决议

依据 GitHub Actions Run `51310056501` 的运行日志，确认 M1-C-E 独立技术探针通过既定验收：自定义 `WKURLSchemeHandler` 从应用包内提供 HTML、Vite JavaScript 和 CSS；JavaScript 实际执行、React DOM 挂载、CSS 计算样式断言通过，进程退出码为 `0`。M1-B 回归和本阶段既定 Handler 安全负面测试同时通过。

**决定：将提交 `5f01efb9e74b6a8e79e2ce26dd4caa52c666fc6c` 冻结为 M1-C-E 已验证技术基线。** 后续工作以此为可追溯起点，不得将本次 GO 扩展解释为完整 Bible Research macOS 产品 GO。

本决议仅记录冻结决定；**未创建 Git Tag、未修改分支保护、未执行新的 Push、签名、公证或发布**。

## 二、基线身份与证据

| 项目 | 冻结记录 |
| --- | --- |
| 仓库 | `aloudbibles/bible-research-merged` |
| 基线分支 | `main` |
| 冻结提交（完整 SHA） | `5f01efb9e74b6a8e79e2ce26dd4caa52c666fc6c` |
| 验证工作流 | `.github/workflows/macos-m1-host.yml` |
| 成功运行 ID | `51310056501` |
| Runner 环境 | GitHub 托管 macOS ARM64，运行记录所示 |
| 入口 URL | `brm-local://app/index-m1c.html` |
| 资源根 | `BibleResearch.app/Contents/Resources/web/` |
| 验收状态 | **M1-C-E GO** |

- [GitHub Actions 验证记录](https://github.com/aloudbibles/bible-research-merged/actions/runs/51310056501)
- [冻结提交](https://github.com/aloudbibles/bible-research-merged/commit/5f01efb9e74b6a8e79e2ce26dd4caa52c666fc6c)

## 三、验收证据

| 验证门槛 | 结果 | 证据标记或说明 |
| --- | --- | --- |
| Swift/macOS 应用构建 | PASS | 工作流成功，运行了编译后的应用 |
| Handler 既定安全负面测试 | PASS | `M1CE_HANDLER_TEST_PASS` |
| M1-B 回归 | PASS | `M1B_WKWEBVIEW_PASS` |
| HTML 资源交付 | PASS | Request 1，1,841 bytes |
| Vite JavaScript 资源交付 | PASS | Request 2，220,682 bytes |
| CSS 资源交付 | PASS | Request 3，343 bytes |
| JS Bundle 实际执行 | PASS | `M1CE_JS_BUNDLE_LOADED` |
| React DOM 挂载 | PASS | `M1CE_REACT_MOUNTED` |
| CSS 计算样式断言 | PASS | `M1CE_CSS_LOADED` |
| M1-C-E 综合验收 | PASS | `M1CE_WKWEBVIEW_PASS` |
| 进程退出 | PASS | `M1CE_PROCESS_EXIT_CODE=0` |

上述 `SCHEME_DELIVERY_FINISHED` 仅证明 Handler 交付回调完成；实际执行与挂载由独立的 JS、React、CSS 验收标记证明。既定安全测试通过不等于已完成全面安全审计。

## 四、冻结的技术契约

1. 使用 `WKWebView` 加载 `brm-local://app/index-m1c.html`，通过 `WKURLSchemeHandler` 映射至应用包内只读 `Resources/web/`。
2. Handler 仅允许受控 Host、资源路径及 HTML/JS/CSS 类型；保留 URL 校验、目录穿越与符号链接逃逸防护、MIME 映射及请求取消/终态管理。
3. 继续使用独立 React/Vite Probe 及相对静态资源路径，不依赖 localhost HTTP Server。
4. 保留 `--m1b-probe`、`--m1c-probe`、`--m1ce-probe` 的区分、既有诊断日志和独立验收语义。
5. 保留 M1-B 与 M1-C-E 的回归门槛；后续任何涉及加载机制的改动须重新取得真实 macOS Runner 证据。
6. 原 `file://` Vite ES Module 路线仍为 **M1-C 已知 NO-GO**；不得将其失败改写为 PASS，也不应让该已知诊断掩盖 M1-C-E 的独立结果。

## 五、未纳入本次 GO 的范围

本决议**不证明或授权**以下能力：

- 完整 Bible Research React 产品界面与用户工作流；
- CUVS、KJV Scripture 资源集成与读取；
- Fingerprint SQLite、分析和大型数据资产；
- IndexedDB、History、Research 持久化或迁移；
- 完整离线资产的长期稳定性、跨 macOS 版本兼容性及性能；
- 应用签名、公证、安装分发、正式发布或上架。

## 六、变更控制与后续准入

- 保留冻结提交和成功 Run 的可追溯性，不以 Reset、Revert、Clean 或历史重写替代变更管理。
- 不触碰原始 Windows 仓库 `C:\Projects\bible-research-merged`，不覆盖现有用户数据或未提交修改。
- 后续工作采用独立阶段、明确白名单和独立提交；Push、Merge、发布仍须单独授权。
- 若需改变冻结契约，应先说明理由、影响范围和回退路径，并在真实 macOS Runner 上重新通过 Handler 安全测试、M1-B 和 M1-C-E 回归。
- 完整界面、Scripture、Fingerprint、持久化和发布准备均需另立阶段及 GO/NO-GO 标准。

## 七、归档与生效

**建议归档路径：** `docs/architecture/BRM-MACOS-M1CE-BASELINE-FREEZE-V1.md`，置于独立 GitHub 隔离克隆 `C:\Temp\brm-github-clean-g1f\source` 对应的 BRM 项目文档树内。

建议**并入 BRM 项目的文档版本控制**，但仅作为文档提交：先核验当前 HEAD、工作区和目录惯例，确认无冲突后单独新增本文件；不修改冻结的 Swift、React、Vite 或 Workflow，不自动 Push。若项目已有专门的决议/ADR 目录，可按现有规范调整归档位置，但保持决议编号和内容不变。

**生效说明：** 本文作为正式决议文本可供归档；仓库归档、Git Tag、分支保护等操作尚未执行，应另行记录实际完成时间与提交号。

---

**最终决议：M1-C-E GO，冻结为 macOS 离线 React/Vite 最小技术基线。**
