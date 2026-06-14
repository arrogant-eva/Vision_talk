# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概览

AI 视觉对话助手：前端通过摄像头和麦克风采集用户画面和语音（同时支持文字输入），后端调用 Gemini 2.5 Flash API 进行多模态对话，AI 以语音形式回应。

**技术栈：** Vue3 + TypeScript + Element Plus（前端）/ Python FastAPI + Gemini API（后端，待实现）

## 常用命令

### 前端（已实现）

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器（端口 5173）
npm run dev

# TypeScript 类型检查
npx vue-tsc --noEmit

# 生产构建
npm run build
```

### 后端（待实现，参考设计文档）

```bash
cd backend

# 安装依赖
pip install -r requirements.txt

# 配置环境变量（创建 .env 文件）
# GEMINI_API_KEY=your_api_key_here

# 启动服务（端口 8000）
python main.py

# 质量检查
pytest           # 运行测试
mypy backend/    # 类型检查
ruff check backend/  # 代码风格
```

## 架构

### 前后端分离

前端 Vite dev server（:5173）通过 proxy 将 `/api` 请求转发到后端（:8000）。

### 前端架构

模块化的 composable 模式，三个核心 composable 通过 App.vue 协调：

```
App.vue
├── useCamera      摄像头管理（getUserMedia + Canvas 截图）
├── useSpeech      语音识别（Web Speech API）+ 语音合成（TTS 开关/语音切换）
└── useChat        对话逻辑（Session 管理 + 静默检测 + API 调用）
```

**关键数据流：**
1. 定时截图（2s/帧，640×360，JPEG 0.7）→ latestFrame（base64）
2. 语音识别（continuous + zh-CN）→ interimText / finalText
3. 文字输入 → 直接触发对话
4. 静默 1.5s 检测 或 文字发送 → 组装 {image + text} → POST /api/chat
5. AI 响应 → messages 列表追加 → TTS 播报（支持开关/语音切换）

**composable 设计约定：** 状态在模块级别（module-level）用 `ref` 定义，`export function` 内返回，确保多个组件调用时共享同一份状态。

### 后端架构（待实现）

参考 `doc/detailed-design.md` 第 3 节：

- `main.py` — FastAPI 入口
- `api/chat.py` — POST /api/chat 对话接口
- `api/session.py` — POST /api/session/create + /api/session/clear
- `core/gemini.py` — Gemini 2.5 Flash API 客户端封装
- `core/config.py` — pydantic-settings 配置
- `models/` — Pydantic 数据模型
- `service/session_service.py` — 内存 Session 管理（UUID + 最近 10 轮上下文）

### 组件树

```
App.vue（布局：左栏 + 右栏）
├── CameraPanel.vue    视频预览 / 错误占位
├── StatusBar.vue      摄像头 / 麦克风 / AI 状态标签
├── ControlBar.vue     开始/结束对话、清空、TTS开关、语音切换
├── MessageList.vue    对话历史（自动滚底）
│   └── MessageItem.vue  消息气泡（用户右对齐 / AI 左对齐）
├── CaptionBar.vue     实时语音字幕 + 波纹动画
└── TextInput.vue      文字输入框
```

## 设计文档

所有实现细节定义在 `doc/detailed-design.md` 中，包括接口签名、状态流转、错误处理、成本控制策略等。`doc/tasks/` 下按模块划分了可执行的子任务清单。

## 核心约束

- 需要 `GEMINI_API_KEY` 环境变量才能运行后端
- 语音识别需要 Chrome 浏览器（localhost / HTTPS）
- 对话保留最近 10 轮上下文
- 前端 API 调用有 15 秒超时
