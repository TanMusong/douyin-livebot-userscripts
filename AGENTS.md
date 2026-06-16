# LiveBot — 抖音直播智能场控 Userscript

## 项目类型

Tampermonkey/Greasemonkey 油猴脚本，用于抖音直播间。基于 Vite + TypeScript 构建，输出单个混淆后的 `.user.js` 文件。

## 常用命令

```bash
npm install          # 安装依赖
npm run dev          # Vite 开发服务器（本地 Tampermonkey 安装用）
npm run build        # tsc + vite build → dist/
npm run build && npm run preview  # 构建并预览输出
```

无测试、无 linter、无 formatter。`tsc` 作为 `build` 的一部分运行，强制严格模式。

## 架构

- 入口：`src/main.ts` — 钩入抖音 SPA 路由，根据直播间路径（`/\d+`）激活/停用 bot
- `src/core/bot.ts` — 核心编排器：串联 observers → event bus → handlers → services
- `src/observers/` — 基于 MutationObserver 的 DOM 监听器（聊天、进场、礼物、点赞、高等级用户）
- `src/handlers/` — 带冷却逻辑的事件处理器（欢迎、点赞、@回复、礼物）
- `src/services/` — AI 调用（通过 GM_xmlhttpRequest 请求 OpenAI 兼容 API）、消息发送、回复模板
- `src/platform/douyin/` — 抖音专属 DOM 选择器、解析器、发送器、身份识别
- `src/config/` — 用户设置 schema + 通过 GM_setValue/GM_getValue 持久化
- `src/ui/` — 浮窗 UI（设置面板、日志、打赏、最小化按钮管理）
- `src/ai/` — AI 回复的 prompt 构建器

## 关键特性

- 这是**油猴脚本**——通过 Tampermonkey 在浏览器中运行，非 Node.js
- 使用 Tampermonkey API：`GM_xmlhttpRequest`、`GM_getValue`、`GM_setValue`、`GM_deleteValue`
- 构建产物推送到公开仓库 `TanMusong/livebot-assets`（在 version tag 推送时触发）
- Vite 构建使用混淆插件——reserved names 必须包含 GM_* API 名称
- 开发服务器提供未混淆的油猴脚本供本地测试
- 仅在 `https://live.douyin.com/*` 页面且路径含房间 ID 时激活

## 环境变量（`.env`）

```
VITE_LIVEBOT_ROBOT_NAME     # 机器人显示名称
VITE_LIVEBOT_AI_MODEL       # 例如 gpt-5.4-mini
VITE_LIVEBOT_AI_API_URL     # 例如 https://api.openai.com/v1
VITE_LIVEBOT_AI_API_KEY     # API 密钥
VITE_LIVEBOT_STREAMER_NAME  # 主播显示名称
VITE_LIVEBOT_STREAMER_TYPE  # 主播类型
```

## 代码规范

- 源码均在 `src/` 下，无测试文件
- TypeScript 严格模式，开启 `noUnusedLocals`、`noUnusedParameters`
- UI 标签和日志消息使用中文（面向中文用户）
- Config 键使用 camelCase；配置 schema 定义在 `src/config/schema.ts`
- `src/shared/modules.ts` 中的模块名用于结构化日志
