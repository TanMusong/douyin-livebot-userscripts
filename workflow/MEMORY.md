# LiveBot 长期工程记忆

Last Updated: 2026-05-25

## 1. 项目概述

LiveBot 是一个面向抖音直播间的 Tampermonkey 用户脚本项目，用于在 `https://live.douyin.com/*` 页面中监听直播间事件，并根据配置执行欢迎、点赞感谢、礼物感谢、@ 回复和 AI 聊天等自动化行为。

### 项目目标

- 在抖音直播间页面中运行轻量级浏览器脚本。
- 监听聊天、进场、点赞、礼物和高等级用户进场等事件。
- 通过可配置的规则和 AI 服务生成回复。
- 通过队列、冷却和配置开关控制自动消息发送风险。
- 提供直播页面内的悬浮设置面板和日志面板，便于运行时调试和配置。

### 技术栈

- TypeScript
- Vite
- vite-plugin-monkey
- Tampermonkey / Userscript
- GM_xmlhttpRequest
- 原生 DOM API
- MutationObserver
- localStorage / GM_getValue / GM_setValue 兼容配置存储
- terser
- vite-plugin-javascript-obfuscator

### 当前架构

源码位于 `src/`，当前主要分层如下：

- `src/main.ts`：入口，只在抖音直播间路径匹配时安装 UI 并初始化 Bot。
- `src/core/`：核心编排，包括 `Bot`、事件总线和冷却服务。
- `src/handlers/`：事件处理器，负责欢迎、点赞、礼物、@ 等业务逻辑。
- `src/observers/`：DOM 观察器，负责监听抖音页面变化并生成标准事件。
- `src/platform/douyin/`：抖音平台适配层，包括选择器、DOM 解析和消息发送。
- `src/services/`：服务层，包括 AI 调用和聊天发送队列。
- `src/config/`：配置类型、默认配置、配置 schema 和持久化存储。
- `src/ui/`：直播页内悬浮面板、设置面板、日志面板和最小化按钮管理。
- `src/types/`：事件、聊天和 AI 请求响应类型。
- `src/utils/`：DOM、等待、日志和 emoji 工具。
- `src/shared/`：共享枚举和日志类型。

### 核心模块

- `Bot`：创建 EventBus、CooldownService、AIService、ChatService、各类 handler 和 observer，并将 DOM 事件流转为业务处理。
- `EventBus`：模块内事件分发基础设施。
- `CooldownService`：按模块、key 和扩展字段记录冷却时间，防止重复触发。
- `ChatService`：统一消息发送入口，维护有限队列，避免并发发送。
- `AIService`：使用 `GM_xmlhttpRequest` 调用兼容 OpenAI Chat Completions 结构的接口。
- `sendMessage`：抖音 DOM 发送适配，受 `window["sendMode"]` 控制，关闭时只记录日志。
- `configSchema`：设置面板字段来源，新增配置项时必须同步配置类型、默认值和 schema。
- `FloatingPanel`：UI 面板基础类，负责固定定位、拖拽、缩放、最小化和 z-index。

## 2. 长期工程约束

### 架构约束

- 不允许绕过 `Bot` 编排直接在入口文件堆叠业务逻辑。
- 不允许将平台选择器散落在业务处理器中；抖音 DOM 选择器必须放在 `src/platform/douyin/selectors.ts`。
- 不允许将抖音 DOM 解析逻辑写入 handler；解析逻辑必须保留在 `src/platform/douyin/parser.ts` 或平台适配层。
- 不允许业务 handler 直接操作聊天输入框；发送必须经由 `ChatService` 和 `sendMessage`。
- 不允许新增全局状态时绕过现有 config/store/service 结构。

### 风控约束

- 禁止高频消息发送。
- 自动发言必须经过 `ChatService` 队列。
- 触发类回复必须使用 `CooldownService` 或等价节流机制。
- 禁止为追求响应速度绕过冷却、队列或配置开关。
- 禁止在未确认的情况下扩大自动发送场景。
- 默认应支持 `sendMode` 关闭时只记录日志，不真实点击发送按钮。

### 兼容性约束

- 用户脚本匹配范围当前为 `https://live.douyin.com/*`。
- 抖音页面 DOM 结构可能频繁变化，选择器和解析逻辑必须局部化，便于修复。
- 所有 DOM 查询必须考虑元素不存在、延迟出现和结构变更。
- Tampermonkey API 可能不存在，配置存储必须保留 localStorage fallback。
- `GM_xmlhttpRequest` 的引用和混淆配置中的保留名称不得随意删除。

### 性能约束

- MutationObserver 回调中禁止进行重型计算、同步网络请求或无界 DOM 扫描。
- 定时重试必须有合理间隔，当前观察器使用 1000ms 级别重试。
- 日志和 UI 更新不得在高频事件中造成明显卡顿。
- 消息队列必须保持有界，当前 `ChatService.MAX_QUEUE_SIZE` 为 3。

### 数据结构约束

- 配置项必须同步更新 `IConfig`、默认配置、`configSchema` 和使用方。
- 可提交默认配置不得包含真实 AI API Key、真实接口地址、真实主播信息或账号信息。
- 本地测试配置通过 `.env.local` 提供，`.env.example` 只保留空值和占位字段。
- 直播页面快照属于本地敏感调试资料，不得提交到仓库。
- AI 请求/响应结构必须使用 `src/types/ai.ts` 中的类型或新增明确类型。
- Bot 事件必须通过 `src/types/event.ts` 维护，observer 与 handler 的事件契约必须一致。
- 新增模块名必须同步 `src/shared/modules.ts`，日志类型必须保持可识别。

## 3. 当前开发状态

### 已完成功能

- Vite + vite-plugin-monkey 用户脚本构建。
- 抖音直播间路径检测和 Bot 初始化。
- 聊天、进场、高等级进场、点赞、礼物等观察器结构。
- 欢迎、点赞感谢、礼物感谢、@ 回复等 handler 结构。
- AI 调用服务和 prompt 构建能力。
- 聊天发送队列和抖音输入框发送适配。
- 配置加载、保存、订阅和设置面板 schema。
- 页面内悬浮设置面板、日志面板、最小化按钮管理和统一 UI 主题样式。
- 长期 AI 协作 workflow 文档系统。

### 未完成功能

- 当前 workflow 任务列表中任务 1、2、3、4、5 已完成，仍存在 4 个 pending 任务。
- 下一项可执行任务为 `TASKS.md` 中 `Current Task Index: 5` 指向的任务 6：重新设计设置 UI 为无圆角半透明科技风。
- 后续开发重点包括：无圆角科技风 UI、打赏动画、窗口与最小化按钮持久化、全量集成验证。

### 当前开发重点

- 维持自动发言风控安全。
- 保持平台适配层与业务逻辑分离。
- 让每次 AI 协作任务都能被 `TASKS.md` 和 `MEMORY.md` 接力追踪。
- 避免未经授权的架构重构和大范围样式重写。
- 允许用户要求连续执行多个任务，但必须严格按任务顺序逐个完成。
- 任务追加时不修改当前进度、不清空列表，只在任务列表末尾追加。
- 任务执行完成后必须提交本次任务产生的变更；连续执行多个任务时，每个任务独立提交。
- 非 AI 回复内容由 `ReplyService` 和 `IConfig.nonAiReplies` 统一管理，handler 不应新增硬编码回复模板。

## 4. 最近变更记录

### 2026-05-25

- 完成任务 5：新增 AI 设置测试按钮与状态反馈，测试请求使用当前待保存表单值而非已保存配置。
- 重要决策：AI 配置（启用、URL、模型、Key）变化后必须使测试状态失效，避免旧测试结果误判。
- 重要决策：仅当 AI 配置发生变更且启用 AI 时，保存流程才受“测试通过”门禁约束；非 AI 设置保存不受影响。
- 完成任务 4：设置改为显式保存流程，字段修改进入草稿态，点击保存后才写入持久化配置。
- 重要决策：未保存状态下最小化设置面板需弹出放弃确认，取消关闭时保留面板与未保存内容。
- 完成未保存状态可视化：设置面板新增“已保存/有未保存修改”状态提示与保存/取消操作区。
- 重要决策：保存通过 `saveConfigPartial` 一次性提交草稿，确保配置订阅链路和运行时动态开关行为保持一致。
- 完成任务 3：重构配置分类与功能设置结构，设置面板分类改为常规、功能、AI、关于。
- 重要决策：功能模块细项通过 schema 可见性规则受对应模块开关控制，模块关闭时不展示冷却与非 AI 回复细项。
- 重要决策：冷却时间在 UI 层统一按秒编辑，存储层保持毫秒，避免展示单位与内部单位不一致。
- 完成嵌套配置编辑：设置面板已支持 `nonAiReplies.*` 字段，非 AI 回复模板可按功能模块独立配置。
- 完成任务 2：实现脚本总开关与动态监听生命周期，`Bot` 新增基于配置订阅的 start/stop 等价能力。
- 重要决策：脚本每次初始化时强制将 `enabled` 重置为 `false`，避免刷新后自动恢复监听。
- 完成观察器生命周期收敛：新增 `BaseObserver`，统一管理重试 timer 与 `MutationObserver`，所有 observer 支持 `disconnect`。
- 完成模块级动态监听：功能关闭时直接断开对应 observer，不采用“监听后忽略事件”策略。
- 补齐配置模型：新增 `mentionReply` 作为 @ 回复独立模块开关，使聊天 DOM 监听可随模块开关动态启停。

### 2026-05-23

- 完成任务 1：新增 `ReplyService` 和 `nonAiReplies` 配置模型，将 AI 关闭状态下的欢迎、点赞、礼物、@ 回复从 handler 硬编码中抽离。
- 重要决策：非 AI 回复模板支持 `{username}`、`{gift}`、`{count}`、`{emoji}` 占位符，并继续通过 `ChatService.send` 发送。
- 重新生成任务列表：新增 9 个 pending 任务，覆盖非 AI 回复服务、总开关和动态监听、设置分类、保存逻辑、AI 测试、科技风 UI、打赏动效、窗口持久化和集成验证。
- 完成任务 3：新增 `src/ui/styles.ts`，重设计悬浮面板、设置面板、日志面板和最小化按钮视觉表现，保留现有 UI 功能和业务逻辑。
- 当前任务列表已全部完成。
- 完成任务 2：默认配置改为安全空值，新增 `.env.example`，忽略本地配置和直播快照，删除已提交的 `live-snapshot.html`。
- 重要决策：AI 配置缺失时 `AIService` 必须安全跳过调用并记录非敏感日志，不得携带空凭证发起请求。
- 完成任务 1：优化职责不清晰的文件命名，涉及 `src/config/defaults.ts`、`src/core/cooldown.service.ts`、`src/handlers/mention.handler.ts`、`src/ui/ui-manager.ts` 及相关 import 更新。
- 重要决策：目录与命名优化仅做职责清晰化，不改变 Bot 编排、配置体系、消息发送链路或 UI 行为。
- 更新 workflow 规则：长期有效的实际操作或设计差异应适时回写相关文档。
- 更新 workflow 规则：追加任务列表时不修改当前任务进度、不清空列表，仅追加新任务。
- 更新 workflow 规则：根据模糊需求生成任务时，单个需求可拆分为单条或多条任务，AI 可补全必要的重要任务。
- 更新 workflow 规则：允许用户要求执行多个任务或剩余全部任务，但 AI 必须顺序执行，并在每个任务完整完成后再进入下一任务。
- 更新 workflow 规则：任务完成后必须提交本次任务变更；连续执行多个任务时，每个任务必须独立提交。
- 完成 `workflow/` 目录初始化。
- 新增 `workflow/INDEX.md`，定义 workflow 入口、文档索引、AI 执行流程和命令规范。
- 新增 `workflow/TASKS.md`，定义任务唯一来源、执行前规则、执行规则、完成规则和任务列表更新规则。
- 新增 `workflow/MEMORY.md`，记录项目概述、技术栈、架构、核心模块、长期约束和当前状态。
- 新增 `workflow/STYLEGUIDE.md`，基于当前项目生成 TypeScript、Tampermonkey、DOM、UI 和风控规范。
- 重要决策：AI 只有在用户明确要求读取或使用 workflow 时才进入该工作流，不自动读取入口文档。
- 重要决策：任务执行前必须拉取最新代码并检查 Git 状态；若存在未提交代码，必须终止执行，不得自动 stash、commit 或覆盖。

## 5. AI 上下文压缩规则

每次任务结束后，AI 必须更新本文档，并执行上下文压缩。

必须保留：

- 项目目标、技术栈和架构边界。
- 与后续开发有关的核心约束。
- 已完成任务的结果，而不是冗长过程。
- 当前未完成任务、阻塞项和需要用户决策的问题。
- 对未来实现有影响的技术决策。
- 与风险控制、消息发送、DOM 兼容性和数据结构相关的约束。

必须删除或合并：

- 临时排查过程。
- 已失效的尝试方案。
- 重复的变更摘要。
- 不影响后续开发的命令输出细节。
- 可以从 Git diff、代码或测试结果中直接恢复的低价值信息。

记录方式：

- 最近变更记录按时间倒序维护。
- 每个日期只保留高信号摘要。
- 如果同一约束已存在，应更新原条目，不重复追加。
- 如果历史信息与当前代码不一致，应以当前代码为准，并记录修正原因。

文档增长控制：

- `MEMORY.md` 应保持可快速阅读。
- 当某章节过长时，AI 必须合并旧条目，只保留仍影响开发的决策和约束。
- 不得把完整聊天记录、完整 diff、完整日志粘贴进本文档。
