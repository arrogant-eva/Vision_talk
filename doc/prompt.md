# AI 视觉对话助手 — Vibe Coding Prompt

## 项目概述

构建一个基于 Web 的 AI 视觉对话助手，用户通过摄像头和麦克风与 AI 进行多模态交互。AI 能够实时"看到"摄像头画面、"听到"用户语音，并以语音形式做出回应。

## 技术栈

| 层级 | 技术选型 |
|------|----------|
| 前端框架 | Vue3 + TypeScript + Element Plus |
| 后端框架 | Python FastAPI |
| AI 模型 | Gemini 2.5 Flash API |
| 语音识别 | 浏览器 Web Speech API |
| 语音合成 | 浏览器 SpeechSynthesis API |
| 质量工具 | pytest + mypy + ruff |

## 项目结构

```
vision-talk/
├── frontend/                     # Vue3 前端项目
│   └── src/
│       ├── App.vue
│       ├── main.ts
│       ├── api/chat.ts
│       ├── components/
│       │   ├── CameraPanel.vue
│       │   ├── StatusBar.vue
│       │   ├── MessageList.vue
│       │   ├── MessageItem.vue
│       │   ├── CaptionBar.vue
│       │   └── ControlBar.vue
│       ├── composables/
│       │   ├── useCamera.ts
│       │   ├── useSpeech.ts
│       │   └── useChat.ts
│       ├── types/index.ts
│       └── config/index.ts
├── backend/
│   ├── main.py
│   ├── api/
│   │   ├── chat.py
│   │   └── session.py
│   ├── core/
│   │   ├── config.py
│   │   └── gemini.py
│   ├── models/
│   │   ├── chat.py
│   │   └── session.py
│   ├── service/
│   │   ├── chat_service.py
│   │   └── session_service.py
│   └── requirements.txt
└── doc/
    ├── proposal.md               # 需求文档
    ├── high-level-design.md      # 概要设计
    ├── detailed-design.md        # 详细设计
    ├── tasks/                    # 任务划分
    │   ├── progress.md
    │   ├── backend-foundation.md
    │   ├── backend-session.md
    │   ├── backend-gemini.md
    │   ├── backend-api.md
    │   ├── frontend-init.md
    │   ├── frontend-camera.md
    │   ├── frontend-speech.md
    │   ├── frontend-chat.md
    │   └── integration.md
    └── prompt.md                 # 本文件
```

## 执行流程

你是主 Agent，负责整体进度跟踪和子 Agent 调度。请严格按照以下步骤执行：

### 阶段 1：后端实现（顺序执行）

按以下顺序逐一创建子 Agent 实现后端模块：
1. `backend-foundation.md` — 项目结构、配置、数据模型
2. `backend-session.md` — 会话管理服务
3. `backend-gemini.md` — Gemini API 客户端 + 对话服务
4. `backend-api.md` — FastAPI 路由

每个子 Agent 完成后，执行 `pytest` 确保测试通过，然后执行 `mypy backend/` 和 `ruff check backend/`。

### 阶段 2：前端实现（顺序执行）

按以下顺序逐一创建子 Agent 实现前端模块：
1. `frontend-init.md` — Vite 项目初始化、类型定义、API 封装
2. `frontend-camera.md` — 摄像头 composable + CameraPanel 组件
3. `frontend-speech.md` — 语音 composable + CaptionBar 组件
4. `frontend-chat.md` — 对话 composable + 所有 UI 组件 + App.vue

### 阶段 3：集成测试

最后创建子 Agent 执行 `integration.md`，完成端到端验证。

## 质量要求

1. **测试覆盖**：每个后端模块必须包含完整的 pytest 单元测试（TestClient + mock）
2. **命令行检测**：
   - `pytest` — 全部通过
   - `mypy backend/` — 通过
   - `ruff check backend/` — 通过
3. **前端 TypeScript**：编译无错误（`npm run build` 或 `vue-tsc --noEmit`）
4. **不可人工介入**：整个过程完全自动化，子 Agent 完成后主 Agent 自动推进下一模块

## 核心约束

- Gemini API 调用需通过 `GEMINI_API_KEY` 环境变量配置
- 前端通过 Vite proxy 代理 `/api` 到后端 `localhost:8000`
- 语音识别使用 `zh-CN`，连续识别模式
- 截图 640×360、JPEG 质量 0.7、间隔 2 秒
- 对话静默检测超时 1.5 秒
- 上下文保留最近 10 轮
- 详细设计文档中包含所有接口签名、数据结构和状态流转图，子 Agent 须严格遵循

## 详细设计文档索引

所有实现细节在 `doc/detailed-design.md` 中有明确定义，包括：
- 类型定义 → 第 2.1 节
- useCamera → 第 2.2 节
- useSpeech → 第 2.3 节
- useChat → 第 2.4 节
- API 封装 → 第 2.5 节
- 组件 Props/Emits/模板 → 第 2.6 节
- 后端配置 → 第 3.2 节
- 数据模型 → 第 3.3 节
- 服务层 → 第 3.4 节
- Gemini 客户端 → 第 3.5 节
- API 路由 → 第 3.6 节
- 静默检测算法 → 第 4 节
- 错误处理 → 第 7 节
- 测试要点 → 第 8 节
- 启动说明 → 第 9 节

开始执行时请先读取 `doc/tasks/progress.md` 了解当前进度，读取对应模块的任务文件获取详细子任务清单。
