# LiveBot 任务状态管理

Last Updated: 2026-05-25

## 1. 文档说明

本文档是 LiveBot workflow 工作流中的唯一任务来源。所有进入 workflow 的 AI Agent 必须以本文档记录的 `Current Task Index` 和任务列表为准，不得根据临时会话记忆、主观判断或旧上下文跳过、合并、重排任务。

AI 必须严格遵循：

- 默认只执行当前索引指向的一个任务。
- 若用户明确要求执行多个任务或剩余全部任务，必须按索引顺序连续执行。
- 不允许跳跃执行后续任务。
- 不允许并行开发多个任务。
- 连续执行多个任务时，必须在一个任务完整完成后再进入下一个任务。
- 不允许私自改变任务目标或影响范围。
- 不允许在未确认的情况下覆盖尚未完成的任务列表。

本文档只管理任务，不保存长期背景。项目背景、架构、决策和约束必须写入 `workflow/MEMORY.md`。

## 2. 全局规则

### 执行前规则

AI 在执行任何任务前必须：

1. 阅读 `workflow/INDEX.md`
2. 阅读 `workflow/STYLEGUIDE.md`
3. 阅读 `workflow/TASKS.md`
4. 阅读 `workflow/MEMORY.md`
5. 执行 `git pull` 拉取最新代码
6. 执行 `git status --short --branch` 检查 Git 状态

若存在未提交代码：

- 必须终止执行。
- 必须明确提示用户存在未提交代码。
- 必须列出受影响文件。
- 必须等待用户处理后再继续。

禁止：

- 自动覆盖用户修改。
- 自动 stash 用户修改。
- 自动 commit 用户修改。
- 自动 reset、checkout 或清理工作区。

例外：

- 用户明确要求提交当前本地修改时，AI 可以按用户指令提交。
- 任务执行完成后，AI 必须提交本次任务产生的变更；该提交不等同于执行前自动处理未知脏工作区。

### 任务执行规则

AI 执行任务时必须遵守：

- 默认一次执行一个任务。
- 当用户明确要求“执行 N 个任务”或“执行剩余全部任务”时，可以在同一轮中连续执行多个任务。
- 连续执行多个任务时，必须严格按任务编号和 `Current Task Index` 顺序执行。
- 每个任务都必须完整完成实现、验证、任务状态更新、`MEMORY.md` 更新和摘要输出后，才允许进入下一个任务。
- 不允许跳跃任务。
- 不允许并行开发或合并完成多个任务。
- 必须遵循最小改动原则。
- 必须优先复用已有代码、类型、服务、工具函数和目录结构。
- 禁止无意义重构。
- 禁止擅自修改架构。
- 禁止将任务扩大到未授权模块。
- 禁止生成伪代码。
- 必须输出完整可运行代码。
- 必须保持当前 TypeScript 风格、模块边界和命名习惯统一。
- 涉及抖音 DOM 选择器、发送逻辑、队列、冷却或 AI 调用时，必须优先检查现有实现。
- 涉及 UI 时，必须保持现有悬浮面板风格、z-index 策略和内联样式组织方式。

若任务目标不清晰：

- AI 可以先提出一个最小可执行解释。
- 若解释存在高风险或可能改变架构，必须停止并询问用户。
- 不得自行选择大范围重构路线。

### 任务完成规则

完成任务后必须：

1. 执行项目测试或验证命令。
2. 当前项目至少必须执行 `npm run build`，除非用户明确禁止或环境缺失。
3. 保证验证通过。
4. 将当前任务状态更新为 `completed`。
5. 推进 `Current Task Index` 到下一个未完成任务。
6. 若没有下一个未完成任务，将 `Status` 更新为 `completed`。
7. 更新 `Last Updated`。
8. 更新 `workflow/MEMORY.md` 的当前开发状态和最近变更记录。
9. 提交本次任务产生的代码和 workflow 文档变更。
10. 输出变更摘要、验证结果、提交哈希和剩余任务状态。
11. 若当前是连续执行多个任务的请求，确认当前任务完整完成并提交后，再按更新后的 `Current Task Index` 进入下一任务。

提交规则：

- 每个任务完成后必须创建一次独立提交。
- 连续执行多个任务时，不允许把多个任务的修改合并到同一个提交。
- 提交前必须检查 `git status --short`，确认提交范围只包含本次任务相关变更。
- 若发现任务执行前已存在且不属于本次任务的用户修改，必须停止并提示用户，禁止混入任务提交。
- 提交信息必须简洁描述任务结果，优先使用 `workflow: ...`、`config: ...`、`ui: ...`、`refactor: ...` 等清晰前缀。

若执行过程中出现与 workflow 文档不同、但经验证后应长期保留的操作方式、设计决策或工程约束，AI 必须适时更新相关 workflow 文档。更新范围应限于确实长期有效的内容，避免把临时例外写成永久规则。

若验证失败：

- 必须优先修复与当前任务相关的问题。
- 若失败原因不属于当前任务且无法安全处理，必须将任务状态改为 `blocked`。
- 必须记录阻塞原因和需要用户决策的信息。

### 任务完成后的行为

当所有任务完成后，AI 必须明确提示：

> 当前任务列表已全部完成

若任务全部完成后用户仍发送：

- “继续”
- “执行任务”
- “开发下一个任务”
- “按 workflow 工作流继续开发”

AI 必须拒绝执行，并明确提示：

> 当前不存在可执行任务

AI 不得在没有新任务列表或追加需求的情况下自行创造任务。

### 任务列表更新规则

#### 当用户要求重新生成任务列表时

AI 必须：

- 清空旧任务列表。
- 重置 `Current Task Index` 为 `0`。
- 将 `Status` 设置为 `pending`。
- 根据用户提供的新需求生成新的严格编号任务列表。
- 更新 `Last Updated`。
- 单个用户需求可以生成单条或多条任务。
- 若用户需求模糊，AI 可以结合当前项目状态补全必要的重要任务，例如前置检查、实现拆分、配置迁移、验证或文档更新任务。
- AI 补全任务必须服务于用户需求目标，不得借机加入无关重构。

#### 当旧任务尚未完成时

AI 必须：

- 明确警告用户当前存在未完成任务。
- 明确提示旧任务会被覆盖。
- 展示未完成任务编号和目标摘要。
- 必须等待用户确认。

未经确认禁止覆盖。

#### 当用户追加需求时

AI 必须：

- 保留已有任务状态。
- 保持当前任务进度不变。
- 不修改 `Current Task Index`，除非用户明确要求调整。
- 不清空任务列表。
- 将新需求拆分为后续任务并追加到末尾。
- 单个追加需求可以生成单条或多条追加任务。
- 若追加需求模糊，AI 可以补全与该需求直接相关的重要前置、配套或验证任务。
- 不改变当前正在执行或待执行任务的目标，除非用户明确确认。
- 如果追加需求依赖当前任务完成，必须在新任务中标明依赖关系。

#### 当执行行为与文档产生长期差异时

AI 必须：

- 判断差异是临时例外还是长期有效规则。
- 仅在长期有效时更新相关 workflow 文档。
- 优先更新最贴近该规则的文档：任务流程更新 `TASKS.md`，长期项目约束更新 `MEMORY.md`，代码风格更新 `STYLEGUIDE.md`，入口和命令语义更新 `INDEX.md`。
- 保持文档简洁，删除或合并过期规则，避免同一规则在多个位置互相矛盾。

## 3. 当前任务进度

Current Task Index: 3

Status: pending

Last Updated: 2026-05-25

说明：

- 当前任务列表由用户于 2026-05-23 重新生成。
- 任务必须按编号顺序执行。
- 当前下一项可执行任务为任务 4。

## 4. 任务列表

### 1. 抽离非 AI 回复服务与回复配置模型

Status: completed

目标：

- 将 AI 关闭状态下的硬编码回复从各 handler 中抽离为独立服务。
- 为欢迎、点赞、礼物、@ 回复等非 AI 回复内容建立可配置的数据结构。
- 保留现有 AI 开启时的回复路径，不改变 `AIService`、prompt builder 和消息发送链路。
- 为后续设置界面编辑非 AI 回复内容提供稳定配置字段。

影响模块：

- `src/config/types.ts`
- `src/config/defaults.ts`
- `src/config/store.ts`
- `src/handlers/`
- `src/services/`
- `src/ai/prompt-builder.ts`（仅在必要时读取上下文，不应重写）
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- 新增或复用一个明确的非 AI 回复服务，例如 `ReplyService`。
- handler 在 AI 关闭或不适用 AI 时，通过该服务生成回复。
- 非 AI 回复内容可由配置驱动，默认值安全、可运行。
- 原有冷却、队列和 `ChatService.send` 发送链路保持不变。
- `npm run build` 通过。

执行约束：

- 禁止在 handler 中继续新增硬编码回复模板。
- 禁止绕过 `ChatService` 发送消息。
- 禁止在本任务中重做设置 UI。

完成记录：

- 新增 `src/services/reply.service.ts`，集中生成 AI 关闭状态下的欢迎、高等级欢迎、点赞、礼物和 @ 回复。
- 新增 `NonAiReplyConfig` 与 `IConfig.nonAiReplies` 配置模型。
- 默认配置新增安全可运行的非 AI 回复模板，支持 `{username}`、`{gift}`、`{count}`、`{emoji}` 占位符。
- `WelcomeHandler`、`LikeHandler`、`GiftHandler`、`MentionHandler` 已改为通过 `ReplyService` 生成非 AI 回复。
- 原有 `ChatService.send` 发送链路、冷却逻辑和 AI 开启路径保持不变。
- 已执行 `npm run build`，构建通过。

### 2. 实现总开关与动态监听生命周期

Status: completed

目标：

- 添加脚本总开关，脚本每次开始执行时总开关永远为关闭状态。
- 总开关关闭时，不进行任何直播间事件监听。
- 总开关关闭时，必须移除已经注册的监听与 observer。
- 支持运行时动态打开和关闭总开关。
- 支持总开关关闭时继续调整其他设置。
- 优化功能模块开关：模块关闭时不监听对应 DOM，不处理对应事件，并移除已注册监听。
- 支持功能模块开关动态调整。

影响模块：

- `src/core/bot.ts`
- `src/core/event-bus.ts`
- `src/observers/`
- `src/config/types.ts`
- `src/config/defaults.ts`
- `src/config/store.ts`
- `src/shared/modules.ts`
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- Bot 具备 start/stop 或等价生命周期能力。
- observer 具备可释放的 `disconnect` 或等价清理能力。
- 总开关默认不持久化为开启；脚本启动时必须强制关闭。
- 模块开关变化能动态启停对应监听，不需要刷新页面。
- 未启用功能不产生 DOM 监听和业务事件。
- `npm run build` 通过。

执行约束：

- 禁止通过“监听后忽略事件”替代“关闭时不监听”的要求。
- 禁止在关闭功能后遗留 MutationObserver、timer 或事件监听器。
- 禁止破坏 UI 安装，设置面板在总开关关闭时仍必须可用。

完成记录：

- 新增 `IConfig.enabled` 总开关，脚本启动时通过 `Bot.init` 强制写回 `enabled=false`，保证每次启动默认关闭。
- `Bot` 新增 `start/stop` 等价生命周期，并通过配置订阅动态控制总开关与模块监听启停。
- 新增 `IConfig.mentionReply` 配置项，补齐 @ 回复模块独立开关，关闭时不再监听聊天 DOM。
- `EnterObserver`、`HighLevelObserver`、`LikeObserver`、`ChatObserver`、`GiftObserver` 已支持 `disconnect`，并清理重试 timer 与 `MutationObserver`。
- 新增 `BaseObserver` 统一管理 observer 重连与释放逻辑，避免关闭后遗留监听器。
- `EventBus` 新增 `off/clear` 与 `on` 的取消订阅返回值，满足后续生命周期扩展需要。
- 已执行 `npm run build`，构建通过。

### 3. 重构配置分类与功能设置结构

Status: completed

目标：

- 将设置界面分类项改为：常规、功能、AI、关于。
- 重新归类现有配置项。
- 功能设置界面按模块分类排序，例如欢迎、高等级欢迎、点赞、礼物、@ 回复。
- 冷却时间展示和编辑单位从毫秒改为秒。
- 未启用的功能不显示该功能的相关细项设置。
- 添加关闭 AI 状态下回复内容的设置项。

影响模块：

- `src/config/schema.ts`
- `src/config/types.ts`
- `src/config/defaults.ts`
- `src/ui/settings-panel.ts`
- `src/services/`
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- 设置 schema 明确支持四个顶级分类。
- 功能分类下按模块组织开关、冷却秒数、非 AI 回复内容等配置。
- 冷却秒数在 UI 中编辑，写入存储时保持内部单位一致或有明确转换。
- 功能关闭时，该功能相关设置行隐藏。
- 所有配置读取、保存、默认值和类型保持一致。
- `npm run build` 通过。

执行约束：

- 禁止删除已有配置能力。
- 禁止让 UI 展示单位与实际存储单位不一致且无转换。
- 禁止在本任务中实现复杂保存拦截或 AI 测试逻辑；只完成分类和字段结构。

完成记录：

- `configSchema` 已重构为四个顶级分类：常规、功能、AI、关于，并在功能分类下按欢迎、高等级欢迎、点赞、礼物、@ 回复分组。
- 新增 schema 可见性规则，未启用模块时自动隐藏该模块冷却与非 AI 回复细项。
- 冷却字段在 UI 中改为“秒”编辑，保存时统一转换回内部毫秒值，保持存储单位一致。
- 设置面板支持 `nonAiReplies.*` 嵌套字段读写，已覆盖欢迎、高等级欢迎、点赞、礼物、@ 回复的 AI 关闭回复模板配置。
- 新增“关于”分类只读信息展示，不影响既有配置读写链路。
- 已执行 `npm run build`，构建通过。

### 4. 添加设置保存流程与未保存关闭警告

Status: pending

目标：

- 设置界面从“修改即保存”改为明确保存逻辑。
- 修改设置后标记为未保存状态。
- 未保存时点击关闭或尝试关闭设置面板，需要给出警告。
- 用户确认放弃后可关闭；取消时保留设置面板和未保存内容。
- 保存成功后同步配置存储，并刷新运行时订阅。

影响模块：

- `src/ui/settings-panel.ts`
- `src/ui/floating-panel.ts`
- `src/config/store.ts`
- `src/config/schema.ts`
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- 设置面板有清晰的保存/取消或等价流程。
- 未保存状态在 UI 中可见。
- 关闭未保存设置会提示用户，不会静默丢失修改。
- 保存后配置订阅正常触发，动态开关能得到更新。
- `npm run build` 通过。

执行约束：

- 禁止破坏总开关关闭时仍可调整设置的要求。
- 禁止把敏感 AI Key 输出到日志或警告文案。

### 5. 添加 AI 设置测试与保存门禁

Status: pending

目标：

- 在 AI 设置中添加测试功能。
- AI 配置未测试通过时，不允许保存 AI 设置。
- AI URL、模型、Key 或相关参数变化后，测试状态必须失效。
- 测试请求必须使用当前待保存表单值，而不是旧的已保存配置。
- 测试结果需要在设置面板中给出明确状态反馈。

影响模块：

- `src/ui/settings-panel.ts`
- `src/services/ai.service.ts`
- `src/config/types.ts`
- `src/config/schema.ts`
- `src/types/ai.ts`
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- AI 设置区域提供测试按钮和状态展示。
- 测试通过前无法保存 AI 分类中被修改的关键配置。
- 测试失败不影响其他非 AI 设置保存，除非用户正在保存 AI 配置。
- 测试日志不泄露 API Key。
- `npm run build` 通过。

执行约束：

- 禁止把测试实现成固定假成功。
- 禁止在高频路径触发 AI 测试。
- 禁止将 AI 测试与自动回复发送混在一起。

### 6. 重新设计设置 UI 为无圆角半透明科技风

Status: pending

目标：

- 按新要求重新设计 UI：不使用圆角，界面半透明，增强科技感。
- 替换或调整当前 6px/8px 圆角主题。
- 可引入中国大陆可访问的图标或字体库；若引入，必须选择稳定可访问来源并提供 fallback。
- 保持设置面板、日志面板、最小化按钮、保存流程、AI 测试状态和功能分类一致。

影响模块：

- `src/ui/styles.ts`
- `src/ui/floating-panel.ts`
- `src/ui/settings-panel.ts`
- `src/ui/log-panel.ts`
- `src/ui/minimized-button-manager.ts`
- `workflow/STYLEGUIDE.md`
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- UI 不使用圆角。
- 面板整体半透明，具备更强科技工具感。
- 图标/字体资源如被引入，不能阻塞基础 UI 渲染。
- 文本不重叠，按钮和输入控件尺寸稳定。
- `npm run build` 通过。

执行约束：

- 禁止引入大型前端框架。
- 禁止为了视觉重写业务逻辑。
- 禁止依赖不可访问资源导致 UI 空白或不可操作。

### 7. 添加打赏按钮与礼物盒弹出动画

Status: pending

目标：

- 在设置界面 tab 区左下角添加打赏按钮。
- 点击打赏按钮时，在按钮位置弹出微信和支付宝转账二维码。
- 当前使用两个假二维码占位。
- 动画需要可爱、热情，表现为类似礼物盒打开效果，并弹出心形和星星。
- 点击任意位置关闭弹层，并拦截本次点击，避免误触底层页面。

影响模块：

- `src/ui/settings-panel.ts`
- `src/ui/styles.ts`
- 必要时新增 `src/ui/donation-popover.ts`
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- 打赏按钮位于设置 tab 区左下角。
- 弹层定位来自按钮位置，不遮挡主要设置操作过久。
- 微信和支付宝假二维码清晰可区分。
- 礼物盒、心形、星星动画可运行且不会持续高频消耗性能。
- 点击任意位置关闭时，本次点击不会传递到底层直播页面。
- `npm run build` 通过。

执行约束：

- 禁止加载真实收款码。
- 禁止使用远程不可控图片作为二维码占位。
- 动画必须可关闭，不得留下事件监听器泄漏。

### 8. 持久化窗口与最小化按钮位置

Status: pending

目标：

- 最小化时左侧按钮可上下拖动。
- 最小化按钮位置持久化。
- 窗口位置和大小持久化。
- 刷新或重新进入直播间后，面板和最小化按钮恢复到上次位置。
- 位置恢复必须进行视口边界校正，避免窗口或按钮出现在屏幕外。

影响模块：

- `src/ui/floating-panel.ts`
- `src/ui/minimized-button-manager.ts`
- `src/ui/ui-manager.ts`
- `src/config/store.ts` 或新增 UI 状态存储模块
- `workflow/MEMORY.md`
- `workflow/TASKS.md`

预期结果：

- 拖动面板、缩放面板、最小化和拖动最小化按钮后状态被持久化。
- 最小化按钮左侧可上下拖动；若保留右侧吸附，必须明确并兼容旧行为。
- 状态存储与业务配置分离或命名清晰。
- 不影响设置保存流程和总开关逻辑。
- `npm run build` 通过。

执行约束：

- 禁止把 UI 布局状态混入 AI Key 等敏感配置字段。
- 禁止恢复到屏幕外导致 UI 不可访问。
- 禁止在拖动过程中高频写入存储；应在拖动结束后保存。

### 9. 全量集成验证与 workflow 状态收口

Status: pending

目标：

- 对新配置、总开关、模块开关、非 AI 回复、AI 测试、设置保存、打赏弹层、UI 持久化做集成检查。
- 修正前序任务中遗漏的类型、状态同步、文档不一致和边界问题。
- 更新 `workflow/MEMORY.md`、`workflow/STYLEGUIDE.md` 和 `workflow/TASKS.md` 的最终状态。

影响模块：

- `src/`
- `workflow/TASKS.md`
- `workflow/MEMORY.md`
- `workflow/STYLEGUIDE.md`

预期结果：

- 所有任务状态最终推进为 completed。
- `npm run build` 通过。
- 关键交互路径有明确验证记录。
- workflow 文档与最终实现一致。

执行约束：

- 本任务只做集成修正和验证，不新增需求范围。
- 若发现需要大范围返工，必须标记 blocked 并说明原因。
