# LiveBot 脚本介绍

## 一、脚本简介

**LiveBot** 是一个运行在抖音直播间网页端的 Tampermonkey 用户脚本，用于辅助直播互动流程。  
脚本提供欢迎、点赞感谢、礼物感谢、@消息回复、AI回复、实时日志和可视化设置面板等能力。

---

## 二、核心功能

- 进场欢迎消息（含高等级欢迎）
- 点赞感谢消息
- 礼物感谢消息（含礼物解析兜底处理）
- @机器人消息捕获与回复
- AI模型接入与连接测试
- 消息冷却与发送节流控制
- 悬浮日志面板（筛选、跟随、清空）
- 可视化设置面板（分类配置、即时生效）

---

## 三、运行环境

- 浏览器：Chrome / Edge（建议最新版）
- 扩展：Tampermonkey（油猴）
- 页面范围：`https://live.douyin.com/*`

---

## 四、GreasyFork 安装流程

1. 安装 Tampermonkey（油猴）  
   [https://www.tampermonkey.net/crx/tampermonkey_stable.crx](https://www.tampermonkey.net/crx/tampermonkey_stable.crx)

2. 打开本脚本的 GreasyFork 页面  
   在 GreasyFork 中进入 **LiveBot** 脚本详情页。

3. 点击 GreasyFork 的“安装此脚本”按钮  
   浏览器会跳转到 Tampermonkey 安装确认页，点击“安装”完成添加。

4. 进入抖音直播间页面并刷新  
   脚本加载后会出现悬浮入口，打开设置后启用总开关并按需配置功能。

### 安装注意事项（GreasyFork）

- 仅在已安装并启用 Tampermonkey 时，GreasyFork 的安装按钮才会正常接管。
- 若点击安装无反应，请先确认浏览器扩展已开启，并刷新 GreasyFork 页面后重试。
- 更新脚本时可在 GreasyFork 页面直接安装新版本，Tampermonkey 会自动覆盖旧版本。

---

## 五、使用说明

- 建议先开启日志面板，观察事件捕获与回复行为。
- 功能配置建议逐项启用，先小范围验证再全量使用。
- 启用 AI 时，先完成模型连接测试再保存配置。
- 消息相关功能都建议设置合理冷却时间，避免过于频繁发送。

---

## 六、版本信息

- 当前版本：`v0.1.0`
- 作者：`tms`

---

## 七、声明

本脚本仅用于学习与技术交流，请遵守平台规则与当地法律法规。  
请勿将脚本用于违规、滥用或任何侵害他人权益的用途。
