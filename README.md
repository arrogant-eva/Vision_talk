# VisionTalk - AI 视觉对话助手

一个运行在浏览器中的 AI 视觉对话助手。AI 能通过摄像头"看到"用户画面、通过麦克风"听到"用户声音，并以中文语音回应。

## 功能特性

- **🎥 视觉理解** — 定时截图（2秒/帧），AI 实时理解摄像头画面内容
- **🎤 语音交互** — 基于 Web Speech API 的语音识别，全语音对话
- **⌨️ 文字输入** — 支持键盘打字发送消息，语音/文字双模交互
- **💬 多轮记忆** — 后端维护最近 10 轮对话上下文，连贯对话不丢失
- **🔊 语音播报** — AI 回答自动转为语音播放，支持开关控制及语音切换
- **📝 实时字幕** — 语音识别结果实时显示，静默 1.5s 自动触发 AI 响应
- **🔄 会话管理** — 支持清空对话、重新开始

## 技术栈

| 层级 | 技术选型 |
|------|----------|
| 前端框架 | Vue 3 + TypeScript + Element Plus |
| 后端框架 | Python FastAPI |
| AI 模型 | Gemini 2.5 Flash（通过 OpenAI 兼容接口调用） |
| 语音识别 | 浏览器 Web Speech API |
| 语音合成 | 浏览器 SpeechSynthesis API |
| 质量工具 | pytest + mypy + ruff |

## 项目结构

```
vision-talk/
├── frontend/                     # Vue3 前端
│   └── src/
│       ├── App.vue               # 根组件（布局 + 生命周期）
│       ├── main.ts               # 入口文件
│       ├── api/chat.ts           # HTTP API 封装
│       ├── components/
│       │   ├── CameraPanel.vue   # 摄像头预览/错误占位
│       │   ├── StatusBar.vue     # 设备/AI 状态指示
│       │   ├── ControlBar.vue    # 开始/结束/清空/TTS开关/语音切换
│       │   ├── MessageList.vue   # 对话历史列表
│       │   ├── MessageItem.vue   # 消息气泡（用户右对齐 / AI 左对齐）
│       │   ├── CaptionBar.vue    # 实时字幕 + 波纹动画
│       │   └── TextInput.vue     # 文字输入框
│       ├── composables/
│       │   ├── useCamera.ts      # 摄像头管理 + 定时截图
│       │   ├── useSpeech.ts      # 语音识别 + 语音合成（TTS开关/语音切换）
│       │   └── useChat.ts        # 对话逻辑 + 静默检测
│       ├── types/index.ts        # TypeScript 类型定义
│       └── config/index.ts       # 前端配置
├── backend/                      # FastAPI 后端
│   ├── main.py                   # 应用入口（CORS + lifespan）
│   ├── requirements.txt          # Python 依赖
│   ├── pyproject.toml            # mypy/ruff/pytest 配置
│   ├── .env.example              # 环境变量模板
│   ├── api/
│   │   ├── chat.py               # POST /api/chat
│   │   └── session.py            # POST /api/session/create + /clear
│   ├── core/
│   │   ├── config.py             # pydantic-settings 配置管理
│   │   └── gemini.py             # LLMClient（OpenAI 兼容 SDK）
│   ├── models/
│   │   ├── chat.py               # ChatRequest / ChatResponse
│   │   └── session.py            # Session / DialogueRound
│   ├── service/
│   │   ├── chat_service.py       # 对话处理 + 消息组装
│   │   └── session_service.py    # 内存会话管理
│   └── tests/
│       ├── test_session_service.py
│       ├── test_chat_service.py
│       └── test_api.py
└── doc/
    ├── proposal.md               # 需求文档
    ├── high-level-design.md      # 概要设计
    ├── detailed-design.md        # 详细设计
    ├── prompt.md                 # Vibe Coding Prompt
    ├── retrospective.md          # 实现复盘
    └── tasks/                    # 任务划分与进度
```

## 快速开始

### 环境要求

- **Node.js** >= 18
- **Python** >= 3.10
- **浏览器** Chrome 最新版（推荐，需 Web Speech API 支持）

### 1. 后端启动

```bash
cd backend

# 安装依赖
pip install -r requirements.txt

# 配置环境变量（复制并编辑 .env 文件）
cp .env.example .env
# 编辑 .env 填入你的 API Key 和中转地址：
#   GEMINI_API_KEY=sk-your-key
#   GEMINI_BASE_URL=https://your-proxy.com/v1
#   GEMINI_MODEL=gemini-2.5-flash

# 启动服务（端口 8000）
python main.py
```

### 2. 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器（端口 5173）
npm run dev
```

### 3. 使用

浏览器打开 `http://localhost:5173`，点击 **"开始对话"** 即可。

> **注意：** 语音识别需要 localhost 或 HTTPS 环境。前端 Vite 已配置 proxy 将 `/api` 请求转发到后端 `localhost:8000`。

### Demo 视频

[点击查看功能演示](https://www.bilibili.com/video/BV18vJA6yE2x/)

```text
https://www.bilibili.com/video/BV18vJA6yE2x/
```

### 设计文档（实现复盘）

[`doc/retrospective.md`](doc/retrospective.md) — 项目实现复盘文档，详细对比了规划与实际的用户故事落地情况，以及成本控制策略的考量与取舍。

## 使用指南

1. **开始对话** — 点击"开始对话"，浏览器会请求摄像头和麦克风权限，允许后自动开启
2. **视觉问答** — 对着摄像头展示物体或场景，直接说话提问
3. **文字输入** — 在右侧底部输入框打字，按 Enter 发送消息，与语音输入互补
4. **语音交互** — 说话后等待约 1.5 秒，AI 自动回应并通过语音播报
5. **多轮对话** — AI 会记住最近 10 轮对话内容，可以进行连续追问
6. **语音切换** — 使用控制栏的语音选择器切换不同 TTS 语音，支持开关播报
7. **清空对话** — 点击"清空对话"重置历史，开始全新对话

## API 文档

### POST /api/session/create

创建新的对话会话。

```json
// Request: {}
// Response: { "session_id": "uuid-string" }
```

### POST /api/chat

发送对话消息（文字 + 图片）。

```json
// Request:
{
  "session_id": "uuid-string",
  "text": "请描述你看到的内容",
  "image": "/9j/4AAQ...base64..."
}
// Response: { "response": "我看到桌面上有一台笔记本电脑。" }
```

### POST /api/session/clear

清空指定会话的对话历史。

```json
// Request:  { "session_id": "uuid-string" }
// Response: { "status": "cleared" }
```

### 错误码

| 状态码 | 说明 |
|--------|------|
| 400 | 请求参数错误（文字和图片同时为空） |
| 404 | Session 不存在 |
| 502 | AI 模型调用失败 |
| 500 | 服务器内部错误 |

## 架构概览

```
浏览器 (Vue3)
  ├── 摄像头 → 定时截图 (2s/帧) → base64
  ├── 麦克风 → Web Speech API → 语音文字
  ├── 键盘 → TextInput → 文字消息
  └── 对话管理
        │ POST /api/chat {image + text}
        ▼
FastAPI 后端
  ├── chat_service → 组装消息 → LLMClient
  ├── session_service → 10 轮上下文记忆
  └── LLMClient → OpenAI SDK → Gemini 2.5 Flash
        │
        ▼
  AI 回答 → 文字显示 + TTS 语音播报（可切换语音/开关）
```

**对话轮次触发机制：**
- 用户说话 → 实时字幕持续更新
- 静默超过 1.5 秒 → 自动触发 AI 对话
- AI 回答期间用户继续说话 → 积累到下一轮发送

## 配置说明

### 后端配置（`.env` 文件）

| 变量 | 默认值 | 说明 |
|------|--------|------|
| `GEMINI_API_KEY` | `""` | LLM API Key |
| `GEMINI_BASE_URL` | `""` | OpenAI 兼容接口地址 |
| `GEMINI_MODEL` | `gemini-2.5-flash` | 模型名称 |
| `MAX_HISTORY_ROUNDS` | `10` | 对话历史保留轮数 |
| `HOST` | `0.0.0.0` | 服务监听地址 |
| `PORT` | `8000` | 服务端口 |

### 前端配置（`frontend/src/config/index.ts`）

| 参数 | 默认值 | 说明 |
|------|--------|------|
| `SNAPSHOT_INTERVAL` | `2000` | 截图间隔（ms） |
| `SNAPSHOT_WIDTH` | `640` | 截图宽度 |
| `SNAPSHOT_HEIGHT` | `360` | 截图高度 |
| `SNAPSHOT_QUALITY` | `0.7` | JPEG 压缩质量 |
| `SILENCE_TIMEOUT` | `1500` | 静默超时（ms） |
| `SPEECH_LANG` | `zh-CN` | 语音识别语言 |
| `TTS_LANG` | `zh-CN` | TTS 合成语言 |
| `TTS_RATE` | `1.0` | TTS 语速 |
| `TTS_PITCH` | `1.0` | TTS 音调 |

## 开发

### 运行测试

```bash
cd backend
pytest                    # 运行所有测试（21 个）
python -m mypy backend/   # 类型检查
ruff check backend/       # 代码风格
```

### 前端类型检查

```bash
cd frontend
npx vue-tsc --noEmit
```

## 成本控制

| 策略 | 实现 | 效果 |
|------|------|------|
| 截图压缩 | 640×360 + JPEG 70% | 单帧 < 100KB |
| 低频采样 | 2 秒/帧 | 相比实时流降低 98%+ Token |
| 上下文裁剪 | 保留最近 10 轮 | Token 可控增长 |
| 静默触发 | 用户说完才调用 API | 避免无效请求 |
| 低成本模型 | Gemini 2.5 Flash | 费用远低于 GPT-4o |

## 设计文档

详细的设计文档位于 `doc/` 目录：

- [`doc/proposal.md`](doc/proposal.md) — 需求文档
- [`doc/high-level-design.md`](doc/high-level-design.md) — 概要设计
- [`doc/detailed-design.md`](doc/detailed-design.md) — 详细设计（接口签名、数据流、组件树）
- [`doc/retrospective.md`](doc/retrospective.md) — 实现复盘（用户故事落地与成本控制分析）

## 浏览器兼容性

| 功能 | 要求 |
|------|------|
| 摄像头 | WebRTC（Chrome/Edge/Firefox） |
| 语音识别 | Chrome / Edge（仅 localhost/HTTPS） |
| 语音合成 | 所有现代浏览器 |
