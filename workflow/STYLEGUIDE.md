# LiveBot 工程规范

Last Updated: 2026-05-23

## 1. 命名规范

### 文件命名

- TypeScript 源文件使用小写短横线命名，例如 `chat.service.ts`、`settings-panel.ts`、`high-level.observer.ts`。
- 类型文件按领域放入 `src/types/`，使用领域名命名，例如 `event.ts`、`chat.ts`、`ai.ts`。
- 业务处理器统一使用 `*.handler.ts`。
- DOM 观察器统一使用 `*.observer.ts`。
- 服务类统一使用 `*.service.ts`。
- 平台适配代码放在 `src/platform/<platform>/`，当前平台目录为 `src/platform/douyin/`。

### 变量命名

- 普通变量和函数参数使用 `camelCase`。
- DOM 元素变量应体现元素含义，例如 `chatInputContainer`、`inputBox`、`sendButton`。
- 布尔值使用明确语义前缀，例如 `isSending`、`disabled`、`aiEnabled`。
- 时间变量必须带单位后缀，例如 `cooldownMs`、`SEND_DELAY_MS`。

### 函数命名

- 函数使用动词或动宾短语，例如 `sendMessage`、`loadConfig`、`saveConfigKey`、`parseChatEvent`。
- 观察器启动方法使用 `observe`。
- handler 入口可使用 `handle` 或更具体的 `handleEnter`、`handleHighLevelEnter`。
- 返回 Promise 的函数必须在类型上标明 `Promise<T>`。

### class 命名

- 类名使用 `PascalCase`。
- 服务类以 `Service` 结尾，例如 `AIService`、`ChatService`、`CooldownService`。
- 观察器类以 `Observer` 结尾，例如 `ChatObserver`。
- 处理器类以 `Handler` 结尾，例如 `GiftHandler`。
- UI 基类和组件使用明确 UI 名称，例如 `FloatingPanel`、`SettingsPanel`。

### 常量命名

- 真正常量使用 `SCREAMING_SNAKE_CASE`，例如 `CHATROOM_SELECTOR`、`SEND_BUTTON_SELECTOR`。
- class 内静态常量使用 `private static readonly`，例如 `MAX_QUEUE_SIZE`、`SEND_DELAY_MS`。
- 配置 key、storage key、选择器常量必须集中定义，不得散落在业务逻辑中。

## 2. 文件组织规范

### 模块职责

- `src/main.ts` 只负责页面匹配、UI 安装和 Bot 初始化。
- `src/core/` 负责业务编排和基础设施，不直接写平台 DOM 细节。
- `src/handlers/` 负责事件到动作的业务规则，不直接查询抖音 DOM 或点击发送按钮。
- `src/observers/` 负责监听 DOM 变化并发出标准事件，不直接发送聊天消息。
- `src/platform/douyin/` 负责抖音选择器、DOM 解析和发送适配。
- `src/services/` 负责可复用服务，例如 AI 调用、聊天发送队列。
- `src/config/` 负责配置类型、默认值、schema、存储和订阅。
- `src/ui/` 负责页面内悬浮 UI，不承载核心业务决策。
- `src/utils/` 只放通用工具，不放业务规则。

### 文件大小建议

- 单个文件超过 250 行时，新增逻辑前必须先判断是否应拆分。
- UI 文件可因 DOM 构建较长，但应按私有方法拆分控件创建逻辑。
- handler 应保持短小，复杂策略应提取到 service 或纯函数。
- parser 可以集中处理平台 DOM，但必须保持每个解析函数职责清晰。

### 目录组织规范

- 新增抖音平台相关代码优先放入 `src/platform/douyin/`。
- 新增事件类型必须同步 `src/types/event.ts`，并由 observer 与 handler 共享。
- 新增配置项必须同步 `src/config/types.ts`、`src/config/defaults.ts`、`src/config/schema.ts` 和使用方。
- 新增 UI 面板应继承或复用 `FloatingPanel`，并通过 `UIManager` 管理。
- 不允许为了单个需求创建横跨多个领域的 `misc`、`common2`、`helpers2` 目录。

## 3. 函数规范

### 单一职责

- 一个函数只做一个层级的事情：解析、判断、发送、渲染、持久化应尽量分开。
- observer 回调只负责筛选 DOM 变化、解析事件并回调，不处理业务回复。
- handler 负责业务判断和调用服务，不负责底层 DOM 操作。
- handler 不直接拼接非 AI 回复文案；非 AI 回复模板必须通过 `ReplyService` 和配置读取。
- service 负责可复用流程，不读取无关 UI 状态。

### 参数数量限制

- 普通函数参数建议不超过 3 个。
- 超过 3 个参数时，应使用对象参数并定义类型。
- 构造函数注入服务时可以超过 3 个，但必须保持依赖清晰且只读。
- 不允许用 `any` 承载复杂参数，除非与 Tampermonkey 或浏览器全局兼容有关，并且局部封装。

### 返回值规范

- 可能失败但不应抛出的 DOM 查询函数应返回 `undefined` 或 `null`，调用方必须显式处理。
- 异步函数必须返回 `Promise<T>`。
- 发送类函数返回 `Promise<void>`，不得用返回字符串表达状态。
- 解析函数应返回明确事件类型或 `null`，不得返回半结构对象。

### 禁止隐藏副作用

- 函数名必须反映副作用，例如 `saveConfigKey`、`sendMessage`。
- 配置写入必须通过 `config/store.ts` 暴露的方法。
- 聊天发送必须通过 `ChatService.send`。
- 不允许在 getter、parser 或纯工具函数中写入 DOM、发送消息或修改全局配置。

## 4. 注释规范

### 何时必须注释

- 抖音 DOM 结构兼容策略需要注释。
- 与 Tampermonkey API 或混淆配置有关的特殊处理需要注释。
- 风控相关的队列、冷却、随机延迟和节流策略需要注释说明意图。
- 临时兼容 `window` 上非类型化字段时，需要说明原因并尽量局部化。

### 禁止无意义注释

- 禁止写“创建变量”“调用函数”“返回结果”这类重复代码字面含义的注释。
- 禁止保留过期注释。
- 禁止用注释解释不存在的行为。
- 注释必须与代码同步更新。

### TODO/FIXME 规范

- `TODO` 必须包含明确后续动作，例如 `TODO: replace selector after Douyin DOM update is verified`。
- `FIXME` 必须说明当前风险和触发条件。
- 不允许提交没有上下文的 `TODO`。
- 若 TODO 与任务有关，必须同步写入 `workflow/TASKS.md` 或 `workflow/MEMORY.md` 的未解决问题。

## 5. Tampermonkey 特化规范

### GM API 使用规范

- 跨域 AI 请求使用 `GM_xmlhttpRequest`。
- 不允许直接替换为 `fetch`，除非确认目标接口 CORS 和 Tampermonkey 权限均满足。
- `GM_xmlhttpRequest` 的导入和混淆保留名不得随意删除。
- `GM_getValue`、`GM_setValue` 可能不存在，配置存储必须保留 localStorage fallback。
- 新增 GM API 时必须同步 `vite.config.ts` 中 userscript `grant`。

### DOM 操作规范

- DOM 查询必须使用集中选择器常量或局部语义明确的选择器。
- 抖音页面元素不存在时必须安全返回，不得抛出未处理异常。
- 写入输入框后必须派发必要的 `input` / `compositionend` 事件，保持当前发送机制兼容。
- 禁止在 handler 中直接 `document.querySelector` 抖音业务 DOM。
- 禁止全局无界扫描直播间 DOM。

### MutationObserver 使用规范

- observer 必须只监听必要节点。
- 回调中必须过滤 `mutation.type` 和节点类型。
- 回调中禁止重型计算、网络请求和复杂 UI 渲染。
- 需要去重时必须维护轻量状态，例如 `lastHandlerId`。
- 新增 observer 时必须考虑页面节点延迟出现，使用有间隔的重试。
- 如果 observer 生命周期变得可关闭，必须提供 `disconnect` 机制防止泄漏。

### 定时器规范

- 定时器间隔必须明确单位，变量名带 `MS` 或 `Ms`。
- 重试定时器必须有合理间隔，避免 0ms 或高频轮询。
- 发送后延迟、随机延迟和冷却时间必须集中配置或常量化。
- 新增长期定时器时必须记录清理方式。

### 防内存泄漏规范

- 新增事件监听器必须考虑解绑时机。
- UI 面板重复 mount 时不得重复绑定同一批监听器。
- MutationObserver 不得无限创建而不复用或断开。
- config subscriber 必须返回 unsubscribe，并在长期组件销毁时调用。
- 队列必须有上限，不允许无限增长。

## 6. UI 规范

当前项目存在页面内悬浮 UI，主要由 `FloatingPanel`、`SettingsPanel`、`LogPanel` 和最小化按钮管理器组成。

### 设置面板风格

- 设置面板必须保持深色、紧凑、工具型界面。
- UI 使用原生 DOM 创建和内联样式，不引入前端框架。
- UI 主题、按钮、输入框和选择器样式优先复用 `src/ui/styles.ts`。
- 新增配置控件必须来源于 `configSchema`，避免 UI 与配置结构分离。
- 左侧导航、右侧内容的设置面板结构应保持一致。

### spacing

- 面板内容默认使用 8px 到 12px 间距。
- 控件组 gap 使用 6px 到 8px。
- 面板 header 高度保持 34px 左右。
- 不允许在工具型面板中引入大面积留白或营销式布局。

### 字体

- 默认字号保持 11px 到 13px。
- 标题可使用 700 字重。
- 面板内文字必须清晰可读，不得使用过低对比度。
- 不使用视口宽度动态缩放字体。

### 动画

- 当前 UI 以稳定工具面板为主，默认不增加动画。
- 如需动画，只允许短时、低干扰的状态反馈。
- 禁止引入影响直播间页面性能的持续动画。

### z-index 管理

- z-index 必须通过 `UIManager` 或面板状态管理。
- 新增面板不得随意使用极大 z-index。
- 最小化按钮和浮动面板必须避免互相遮挡。

### 主题规范

- 当前主题为深色半透明工具面板，使用暖色边框和少量状态色区分信息层级。
- 背景、文字、边框、强调色必须优先来自 `uiTheme`。
- 面板和控件圆角保持在 6px 到 8px，禁止引入大圆角卡片风格。
- 日志条目使用等级色作为左侧状态条，避免只依赖文字识别等级。
- UI 控件必须保持紧凑，不使用营销式大卡片布局。

## 7. 风险控制规范

### 禁止高频消息发送

- 所有自动消息必须通过 `ChatService.send`。
- 禁止直接在 handler、observer 或 AI 回调中调用 `sendMessage`。
- 禁止循环发送多条消息。
- 禁止因为单个 DOM 批量变化触发多次相同回复。

### 随机延迟要求

- 新增自动回复场景应评估是否需要随机延迟。
- 随机延迟范围必须可解释，避免过短导致机械化行为。
- 随机延迟不得阻塞 observer 回调，应放在 handler 或 service 层异步处理。

### 队列规范

- 消息队列必须有上限。
- 队列满时必须丢弃或合并低优先级消息，并记录日志。
- 不允许为了“保证发送”而无限积压消息。
- 队列策略变更必须记录在 `MEMORY.md` 的最近变更或长期约束中。

### 节流规范

- 欢迎、点赞、礼物、高等级进场等触发类消息必须配置冷却。
- 冷却 key 必须能区分模块和必要的用户或事件维度。
- 默认冷却时间不得随意降低到接近 0。
- 新增高频事件处理必须先设计去重和节流。

### 日志规范

- 使用 `log` 工具输出日志。
- 日志必须带明确 `Module`。
- 高频路径日志应克制，避免刷屏和性能问题。
- 错误日志要包含可定位上下文，但不得泄露 AI API Key。
- `sendMode` 关闭时可以记录将要发送的消息，但不得真实点击发送按钮。

### AI 调用规范

- AI 调用必须读取当前配置，不硬编码模型、接口地址或 API Key。
- 可提交源码中的默认 AI 配置必须使用安全空值；本地测试配置使用 `.env.local`，提交仓库的示例只允许使用 `.env.example`。
- prompt 构建优先复用 `src/ai/prompt-builder.ts`。
- AI 输出用于发送前应做 trim，并考虑长度限制。
- AI 请求失败必须记录错误并安全退出，不得导致 observer 或 handler 崩溃。
- 禁止在高频事件中无节制调用 AI。

## 8. 验证规范

- 每次代码任务完成后至少执行 `npm run build`。
- 修改 parser、observer、sender 时，应说明已验证的 DOM 假设。
- 修改 UI 时，应在浏览器环境或构建结果中确认无 TypeScript 错误。
- 修改配置项时，应验证默认配置、加载、保存和设置面板 schema 一致。
- 若某项验证无法执行，必须在任务总结中明确原因和剩余风险。
