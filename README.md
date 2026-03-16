# Blinkko Smart Nudge

## Demo Video

[Watch the demo video (GitHub Release)](https://github.com/cretaceousmart/BlinkkoSmartNudge/releases/download/demo/Blinkko.Demo.-Jie.mov)

## Design Doc

[Read the nudge strategy document](docs/nudge-strategy.md)

## 技术选型

- `Expo + React Native`：便于快速搭建可运行的移动端 demo，也符合题目的技术方向。
- `TypeScript`：让上下文字段、状态管理和接口结构更清晰。
- `OpenAI-compatible Responses API`：用于生成 nudge，当前通过 302AI中转接入 `gpt-5.4`。
- `AsyncStorage`：用于保存本地轻量状态，例如每日 token 统计。

## 架构设计

这个 repo 按“一个 prototype app 会持续扩展出多个 feature”的方式来组织代码结构；本次作业主要实现的是其中 `src/features/nudge/` 这一条功能线。这样页面、状态、Prompt 和 LLM 调用逻辑都可以收敛在同一个 feature 内，后续如果继续增加新 feature，也能保持清晰的边界和可维护性。

主要分层如下：

- 页面与 UI 渲染层：`NudgeScreen.tsx` 负责组织整个页面，`components/` 下的 `ContextForm.tsx` 和 `NudgeMessagePanel.tsx` 分别负责参数输入和结果展示。
- 状态管理层：`hooks/useNudgeComposer.ts` 负责管理上下文编辑状态，`hooks/useNudgeGenerator.ts` 负责管理生成状态、错误状态和 token 统计。
- Prompt 层：`prompt.ts` 负责把结构化上下文转换成发送给模型的提示词。
- Service 层：`service.ts` 负责调用 LLM API，`streaming.ts` 负责处理流式返回、解析响应以及相关降级逻辑。
- Storage 层：`storage.ts` 负责本地持久化轻量数据。

## 本地运行方式

环境要求：Node `20.19.4+`

```bash
npm install
```

```bash
cp .env.example .env.local
```

在 `.env.local` 中填写：

```bash
EXPO_PUBLIC_302AI_API_KEY=your_key_here
EXPO_PUBLIC_302AI_MODEL=gpt-5.4
EXPO_PUBLIC_302AI_BASE_URL=https://api.302.ai/v1
EXPO_PUBLIC_302AI_REASONING_EFFORT=medium
```

```bash
npm run start
```

然后按 Expo 提示在模拟器、真机或 Web 端预览。

## 环境变量说明

- `EXPO_PUBLIC_302AI_API_KEY`：API Key
- `EXPO_PUBLIC_302AI_MODEL`：模型名称
- `EXPO_PUBLIC_302AI_BASE_URL`：接口地址
- `EXPO_PUBLIC_302AI_REASONING_EFFORT`：推理强度

当前为了方便本地运行，项目直接在客户端读取环境变量调用接口。若用于正式产品，应改为通过后端或 proxy 转发请求。
