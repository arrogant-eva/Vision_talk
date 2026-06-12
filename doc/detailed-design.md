# AI 视觉对话助手 — 详细设计文档

## 1. 项目结构

```
vision-talk/
├── frontend/                     # Vue3 前端项目
│   ├── src/
│   │   ├── App.vue              # 根组件
│   │   ├── main.ts              # 入口文件
│   │   ├── api/
│   │   │   └── chat.ts          # 后端 API 调用封装
│   │   ├── components/
│   │   │   ├── CameraPanel.vue  # 摄像头预览与截图
│   │   │   ├── StatusBar.vue    # 状态指示灯
│   │   │   ├── MessageList.vue  # 对话消息列表
│   │   │   ├── MessageItem.vue  # 单条消息气泡
│   │   │   ├── CaptionBar.vue   # 实时字幕
│   │   │   └── ControlBar.vue   # 控制按钮
│   │   ├── composables/
│   │   │   ├── useCamera.ts     # 摄像头逻辑封装
│   │   │   ├── useSpeech.ts     # 语音识别/合成封装
│   │   │   └── useChat.ts       # 对话逻辑封装
│   │   ├── types/
│   │   │   └── index.ts         # 类型定义
│   │   └── config/
│   │       └── index.ts         # 配置文件
│   ├── index.html
│   ├── vite.config.ts
│   ├── tsconfig.json
│   └── package.json
├── backend/                      # FastAPI 后端项目
│   ├── main.py                  # 应用入口
│   ├── api/
│   │   ├── __init__.py
│   │   ├── chat.py              # 对话接口
│   │   └── session.py           # 会话管理接口
│   ├── core/
│   │   ├── __init__.py
│   │   ├── gemini.py            # Gemini API 客户端封装
│   │   └── config.py            # 配置管理
│   ├── models/
│   │   ├── __init__.py
│   │   ├── chat.py              # 请求/响应模型
│   │   └── session.py           # Session 模型
│   ├── service/
│   │   ├── __init__.py
│   │   ├── chat_service.py      # 对话服务
│   │   └── session_service.py   # 会话管理服务
│   └── requirements.txt
└── doc/
    ├── proposal.md              # 需求文档
    ├── high-level-design.md     # 概要设计文档
    └── detailed-design.md       # 详细设计文档（当前文档）
```

---

## 2. 前端详细设计

### 2.1 类型定义（types/index.ts）

```typescript
// 消息角色
export type MessageRole = 'user' | 'assistant';

// 单条消息
export interface Message {
  id: string;
  role: MessageRole;
  text: string;
  image?: string;        // base64，仅用户消息携带
  timestamp: number;
}

// 摄像头状态
export type CameraStatus = 'inactive' | 'active' | 'error';

// 麦克风状态
export type MicStatus = 'inactive' | 'listening' | 'error';

// AI 响应状态
export type AIStatus = 'idle' | 'thinking' | 'speaking' | 'error';

// 对话状态
export type ConversationStatus = 'idle' | 'conversing';

// 聊天请求体
export interface ChatRequest {
  session_id: string;
  text: string;
  image: string;         // base64 JPEG
}

// 聊天响应体
export interface ChatResponse {
  response: string;
}

// 创建 Session 响应
export interface SessionResponse {
  session_id: string;
}

// API 错误响应
export interface ApiError {
  detail: string;
}
```

### 2.2 摄像头模块（composables/useCamera.ts）

```
核心功能：
  - 开启/关闭摄像头
  - 视频流实时预览
  - 定时截图（2 秒/帧），压缩为 base64 JPEG
  - 对外暴露最新截图帧

状态管理：
  - cameraStatus: ref<CameraStatus>('inactive')
  - latestFrame: ref<string>('')      // 最新截图 base64
  - errorMessage: ref<string>('')

导出接口：
  - startCamera(videoElement: HTMLVideoElement): Promise<void>
    调用 getUserMedia({ video: { width: 640, height: 360 } })
    将 stream 赋值给 videoElement.srcObject
    启动定时截图循环（setInterval 2000ms）
    异常时捕获并设置 errorMessage

  - stopCamera(): void
    停止定时截图循环（clearInterval）
    停止所有视频轨道（stream.getTracks().forEach(t => t.stop())）
    清空 videoElement.srcObject
    重置 latestFrame 为 ''
    状态置为 inactive

  - getLatestFrame(): string
    返回 latestFrame.value

内部方法：
  - captureFrame(videoElement: HTMLVideoElement): void
    canvas.width = 640, canvas.height = 360
    ctx.drawImage(video, 0, 0, 640, 360)
    canvas.toDataURL('image/jpeg', 0.7) → 赋值给 latestFrame
```

### 2.3 语音模块（composables/useSpeech.ts）

```
核心功能：
  - 开启/关闭麦克风（语音识别）
  - 实时语音转文字（连续模式）
  - 实时字幕输出（interim + final）
  - AI 回答文字转语音播报
  - 播报打断

状态管理：
  - micStatus: ref<MicStatus>('inactive')
  - interimText: ref<string>('')      // 实时字幕（中间结果）
  - finalText: ref<string>('')        // 最终识别文本
  - isSpeaking: ref<boolean>(false)   // TTS 是否正在播报
  - ttsEnabled: ref<boolean>(true)    // 用户是否开启语音播报

导出接口：
  - startListening(): Promise<void>
    检测浏览器是否支持 SpeechRecognition
    new SpeechRecognition()
    设置 continuous: true, interimResults: true, lang: 'zh-CN'
    绑定 onresult 回调 → 更新 interimText / finalText
    绑定 onend（自动重连：若状态仍为 listening，递归调用 start）
    绑定 onerror（非 'no-speech' 错误时设置 errorMessage）
    recognition.start()
    micStatus 置为 'listening'

  - stopListening(): void
    recognition.stop()
    micStatus 置为 'inactive'

  - getFinalAndReset(): string
    取出 finalText 内容
    清空 finalText 和 interimText
    返回取出的内容

  - speak(text: string): void
    若 ttsEnabled 为 false 则跳过
    speechSynthesis.cancel()  // 打断上一轮播报
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'zh-CN'
    utterance.rate = 1.0       // 语速
    utterance.pitch = 1.0      // 音调
    utterance.onstart → isSpeaking = true
    utterance.onend → isSpeaking = false
    utterance.onerror → isSpeaking = false
    speechSynthesis.speak(utterance)

  - cancelSpeak(): void
    speechSynthesis.cancel()
    isSpeaking = false

  - toggleTts(): void
    ttsEnabled.value = !ttsEnabled.value
    若关闭且正在播报 → cancelSpeak()
```

### 2.4 对话模块（composables/useChat.ts）

```
核心功能：
  - 管理对话 Session 生命周期
  - 组装请求（截图 + 语音文字）发送后端
  - 管理消息列表
  - 检测语音静默自动触发对话轮次

状态管理：
  - messages: ref<Message[]>([])       // 消息列表
  - sessionId: ref<string>('')          // 当前 session ID
  - aiStatus: ref<AIStatus>('idle')
  - conversationStatus: ref<ConversationStatus>('idle')
  - silenceTimer: ref<number | null>(null)   // 静默计时器

导出接口：
  - initSession(): Promise<void>
    调用 POST /api/session/create
    将 sessionId 赋值为返回的 session_id

  - startConversation(): Promise<void>
    先请求麦克风和摄像头权限
    启动摄像头 + 启动语音识别
    conversationStatus = 'conversing'

  - endConversation(): void
    停止摄像头 + 停止语音识别 + 取消播报
    clearSilenceTimer()
    conversationStatus = 'idle'

  - clearHistory(): Promise<void>
    调用 POST /api/session/clear
    清空 messages 列表
    重新 initSession

内部方法：
  - handleSpeechResult(text: string): void
    用户新一句语音识别完成时调用
    重置静默计时器
    静默超过 1.5s 且 text 非空 → triggerChat(text)

  - triggerChat(userText: string): void
    const image = cameraModule.getLatestFrame()
    aiStatus = 'thinking'
    调用 POST /api/chat { sessionId, text: userText, image }
    将用户消息追加到 messages（text + image）
    收到响应后：
      将 AI 消息追加到 messages
      speechModule.speak(response)
      aiStatus = 'idle'
    请求失败：
      aiStatus = 'error'
      提示错误信息

  - clearSilenceTimer(): void
    if silenceTimer → clearTimeout, silenceTimer = null

静默检测策略：
  - 每收到一次 interim 结果 → 重置 1.5s 计时器
  - 收到 final 结果 → 存入缓存，继续等待静默
  - 1.5s 内无新的 interim/final → 触发对话轮次
  - 特殊情况：若用户语音文字为空 → 不触发请求
```

### 2.5 API 封装（api/chat.ts）

```typescript
// 后端 API 基础地址
const API_BASE = '/api';

async function request<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || `请求失败: ${res.status}`);
  }
  return res.json();
}

export async function createSession(): Promise<SessionResponse> {
  return request('/session/create', {});
}

export async function sendChat(req: ChatRequest): Promise<ChatResponse> {
  return request('/chat', req);
}

export async function clearSession(sessionId: string): Promise<{ status: string }> {
  return request('/session/clear', { session_id: sessionId });
}
```

### 2.6 组件详细设计

#### 2.6.1 App.vue

```
职责：根组件，组合所有子组件，驱动对话生命周期

模板结构：
  <div class="app-container">
    <header> AI 视觉对话助手 </header>
    <div class="main-content">
      <div class="left-panel">        ← 摄像头 + 状态 + 控制按钮
        <CameraPanel />
        <StatusBar />
        <ControlBar />
      </div>
      <div class="right-panel">       ← 对话消息 + 字幕
        <MessageList />
        <CaptionBar />
      </div>
    </div>
  </div>

逻辑：
  - 使用 useCamera, useSpeech, useChat
  - 初始化时调用 useChat.initSession()
  - ControlBar 按钮触发 start/endConversation, clearHistory
  - 监听 useChat 的静默检测，自动触发 triggerChat
  - 监听 aiStatus 变化更新 UI 状态
```

#### 2.6.2 CameraPanel.vue

```
Props: 无（内部使用 useCamera）

模板：
  <div class="camera-panel">
    <video ref="videoRef" autoplay muted />
    <canvas ref="canvasRef" style="display:none" />
    <div v-if="cameraStatus === 'inactive'" class="placeholder">
      <el-icon><Camera /></el-icon>
      <p>摄像头未开启</p>
    </div>
    <div v-else-if="cameraStatus === 'error'" class="error">
      <p>摄像头无法访问</p>
      <p>{{ errorMessage }}</p>
    </div>
  </div>

逻辑：
  - exposed 方法: getVideoElement() 供 useCamera 使用
  - 样式: video 宽 100%，保持比例
```

#### 2.6.3 StatusBar.vue

```
Props:
  cameraStatus: CameraStatus
  micStatus: MicStatus
  aiStatus: AIStatus

模板：
  <div class="status-bar">
    <el-tag :type="cameraStatus === 'active' ? 'success' : 'info'">
      {{ cameraStatus === 'active' ? '摄像头 已开启' : '摄像头 已关闭' }}
    </el-tag>
    <el-tag :type="micStatus === 'listening' ? 'success' : 'info'">
      {{ micStatus === 'listening' ? '麦克风 收音中' : '麦克风 已关闭' }}
    </el-tag>
    <el-tag :type="aiStatusTagType">
      {{ aiStatusText }}
    </el-tag>
  </div>

逻辑：
  aiStatus 映射表:
    idle → 'info', 'AI 待命'
    thinking → 'warning', 'AI 思考中'
    speaking → 'success', 'AI 回答中'
    error → 'danger', 'AI 出错了'
```

#### 2.6.4 MessageList.vue & MessageItem.vue

```
MessageList:
  Props:
    messages: Message[]

  模板：
    <div class="message-list" ref="listRef">
      <MessageItem v-for="msg in messages" :key="msg.id" :message="msg" />
      <div v-if="messages.length === 0" class="empty-hint">
        开始对话后消息将显示在这里
      </div>
    </div>

  逻辑：
    - 监听 messages 变化 → 自动滚动到底部（nextTick）
    - 使用 overflow-y: auto 滚动容器

MessageItem:
  Props:
    message: Message

  模板：
    <div class="message-item" :class="message.role">
      <el-avatar :icon="message.role === 'user' ? 'User' : 'ChatDotSquare'" />
      <div class="bubble">
        <img v-if="message.image" :src="message.image" />
        <p>{{ message.text }}</p>
      </div>
    </div>

  逻辑：
    - role=user 时右对齐，role=assistant 时左对齐
    - 用户消息气泡显示缩略图（若有）
```

#### 2.6.5 CaptionBar.vue

```
Props:
  text: string              // interimText

模板：
  <div class="caption-bar" v-if="text">
    <el-icon><Microphone /></el-icon>
    <span class="caption-text">{{ text }}</span>
  </div>
  <div class="caption-bar idle" v-else>
    <span>等待语音输入...</span>
  </div>

样式：
  - 固定在底部区域
  - 半透明背景
  - 音量动态波纹装饰（CSS 动画）
```

#### 2.6.6 ControlBar.vue

```
Emits:
  start: () => void
  end: () => void
  clear: () => void
  toggleTts: () => void

Props:
  isConversing: boolean
  ttsEnabled: boolean

模板：
  <div class="control-bar">
    <el-button
      :type="isConversing ? 'danger' : 'primary'"
      @click="isConversing ? $emit('end') : $emit('start')"
    >
      {{ isConversing ? '结束对话' : '开始对话' }}
    </el-button>
    <el-button @click="$emit('clear')" :disabled="isConversing">
      清空对话
    </el-button>
    <el-switch
      v-model="ttsEnabledLocal"
      active-text="语音播报"
      @change="$emit('toggleTts')"
    />
  </div>

逻辑：
  - ttsEnabledLocal = ttsEnabled 的本地副本
  - 对话中禁用"清空对话"按钮
```

### 2.7 前端配置（config/index.ts）

```typescript
export const CONFIG = {
  // 截图配置
  SNAPSHOT_INTERVAL: 2000,     // 截图间隔 (ms)
  SNAPSHOT_WIDTH: 640,
  SNAPSHOT_HEIGHT: 360,
  SNAPSHOT_QUALITY: 0.7,       // JPEG 压缩质量

  // 语音识别配置
  SPEECH_LANG: 'zh-CN',
  SILENCE_TIMEOUT: 1500,       // 静默超时触发对话 (ms)

  // TTS 配置
  TTS_LANG: 'zh-CN',
  TTS_RATE: 1.0,
  TTS_PITCH: 1.0,

  // API
  API_BASE: '/api',
};
```

---

## 3. 后端详细设计

### 3.1 项目入口（main.py）

```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from api.chat import router as chat_router
from api.session import router as session_router

app = FastAPI(title="AI 视觉对话助手")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],        # 开发阶段允许所有来源
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(chat_router, prefix="/api")
app.include_router(session_router, prefix="/api")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
```

### 3.2 配置管理（core/config.py）

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    # Gemini API
    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-2.5-flash"

    # 对话配置
    MAX_HISTORY_ROUNDS: int = 10

    # 服务配置
    HOST: str = "0.0.0.0"
    PORT: int = 8000

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()
```

### 3.3 数据模型（models/）

#### models/chat.py

```python
from pydantic import BaseModel

class ChatRequest(BaseModel):
    session_id: str
    text: str
    image: str          # base64 编码的 JPEG 图片

class ChatResponse(BaseModel):
    response: str
```

#### models/session.py

```python
from pydantic import BaseModel
from typing import Optional

class SessionCreateResponse(BaseModel):
    session_id: str

class SessionClearRequest(BaseModel):
    session_id: str

class SessionClearResponse(BaseModel):
    status: str

# 内部模型：对话记忆中的一轮
class DialogueRound(BaseModel):
    user_text: str
    user_image: str          # base64
    ai_response: str

# 内部模型：会话
class Session(BaseModel):
    id: str                  # UUID
    history: list[DialogueRound] = []
    max_rounds: int = 10     # 从配置读取

    def add_round(self, user_text: str, user_image: str, ai_response: str):
        round_ = DialogueRound(
            user_text=user_text,
            user_image=user_image,
            ai_response=ai_response
        )
        self.history.append(round_)
        # 超过轮数限制，丢弃最旧记录
        if len(self.history) > self.max_rounds:
            self.history = self.history[-self.max_rounds:]
```

### 3.4 服务层

#### service/session_service.py

```python
import uuid
from models.session import Session

# 内存存储（进程内，单实例适用）
_sessions: dict[str, Session] = {}

def create_session() -> Session:
    session_id = str(uuid.uuid4())
    session = Session(id=session_id)
    _sessions[session_id] = session
    return session

def get_session(session_id: str) -> Session | None:
    return _sessions.get(session_id)

def clear_session(session_id: str) -> bool:
    if session_id in _sessions:
        _sessions[session_id].history = []
        return True
    return False
```

#### service/chat_service.py

```python
from core.gemini import gemini_client
from models.session import DialogueRound
from service import session_service

def process_chat(session_id: str, user_text: str, user_image: str) -> str:
    # 获取会话
    session = session_service.get_session(session_id)
    if not session:
        raise ValueError(f"Session not found: {session_id}")

    # 构造 Gemini 请求内容
    contents = _build_contents(session.history, user_text, user_image)

    # 调用 Gemini API
    ai_response = gemini_client.generate(contents)

    # 保存本轮对话
    session.add_round(user_text, user_image, ai_response)

    return ai_response

def _build_contents(
    history: list[DialogueRound],
    current_text: str,
    current_image: str
) -> list[dict]:
    """将历史记录和当前请求组装为 Gemini 的 contents 格式。"""
    contents = []

    # 历史对话
    for round_ in history:
        contents.append({
            "role": "user",
            "parts": [
                {"text": round_.user_text},
                {"inline_data": {
                    "mime_type": "image/jpeg",
                    "data": round_.user_image
                }}
            ]
        })
        contents.append({
            "role": "model",
            "parts": [{"text": round_.ai_response}]
        })

    # 当前轮次（用户消息）
    contents.append({
        "role": "user",
        "parts": [
            {"text": current_text},
            {"inline_data": {
                "mime_type": "image/jpeg",
                "data": current_image
            }}
        ]
    })

    return contents
```

### 3.5 Gemini 客户端（core/gemini.py）

```python
import google.generativeai as genai
from core.config import settings

class GeminiClient:
    def __init__(self):
        genai.configure(api_key=settings.GEMINI_API_KEY)
        self.model = genai.GenerativeModel(settings.GEMINI_MODEL)

    def generate(self, contents: list[dict]) -> str:
        """
        调用 Gemini 生成回答。
        contents 格式为 Gemini API 的 contents 列表。
        """
        try:
            response = self.model.generate_content(contents)
            return response.text
        except Exception as e:
            raise RuntimeError(f"Gemini API 调用失败: {str(e)}")

gemini_client = GeminiClient()
```

**System Prompt 设计：**

```python
# 在 GeminiClient 初始化时注入 system instruction
SYSTEM_PROMPT = """你是一个智能的视觉对话助手，正在通过摄像头观察用户的环境并与用户进行语音对话。

## 你的能力
1. 你能看到摄像头拍摄的画面，识别画面中的物体、场景和文字
2. 你能听到用户说的话，理解用户的问题并给出回答
3. 你能用自然友好的语气用中文回答用户

## 回答要求
1. 回答要简洁、准确，一般不超过 100 字
2. 如果用户在问画面中的内容，请仔细观察后再回答
3. 如果画面中没有用户提到的内容，请如实告诉用户
4. 支持多轮对话，注意上下文的连贯性
5. 回答应该适合语音播报，避免使用列表、代码块等不适合朗读的格式
"""
```

### 3.6 API 路由

#### api/chat.py

```python
from fastapi import APIRouter, HTTPException
from models.chat import ChatRequest, ChatResponse
from service import chat_service, session_service

router = APIRouter()

@router.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):
    # 校验 Session
    session = session_service.get_session(request.session_id)
    if not session:
        raise HTTPException(status_code=404, detail="会话不存在")

    # 参数校验
    if not request.text.strip() and not request.image:
        raise HTTPException(status_code=400, detail="文字和图片不能同时为空")

    try:
        response_text = chat_service.process_chat(
            session_id=request.session_id,
            user_text=request.text,
            user_image=request.image,
        )
        return ChatResponse(response=response_text)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))
    except RuntimeError as e:
        raise HTTPException(status_code=502, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"服务器内部错误: {str(e)}")
```

#### api/session.py

```python
from fastapi import APIRouter, HTTPException
from models.session import (
    SessionCreateResponse,
    SessionClearRequest,
    SessionClearResponse,
)
from service import session_service

router = APIRouter()

@router.post("/session/create", response_model=SessionCreateResponse)
async def create_session():
    session = session_service.create_session()
    return SessionCreateResponse(session_id=session.id)

@router.post("/session/clear", response_model=SessionClearResponse)
async def clear_session(request: SessionClearRequest):
    success = session_service.clear_session(request.session_id)
    if not success:
        raise HTTPException(status_code=404, detail="会话不存在")
    return SessionClearResponse(status="cleared")
```

### 3.7 错误码定义

| HTTP 状态码 | 场景 | 错误信息 |
|-------------|------|----------|
| 400 | 请求参数错误 | 文字和图片不能同时为空 |
| 404 | Session 不存在 | 会话不存在 |
| 502 | AI 模型调用失败 | Gemini API 调用失败: {具体错误} |
| 500 | 服务器内部错误 | 服务器内部错误: {具体错误} |

---

## 4. 对话轮次触发机制（详细）

### 4.1 静默检测算法

```
初始化:
  silenceTimer = null
  hasPendingSpeech = false
  pendingText = ''

语音识别 onresult 回调:
  if result.isFinal:
    pendingText += result.text          ← 追加最终结果
    hasPendingSpeech = true
    resetSilenceTimer()                 ← 重新计时
  else:
    updateInterimText(result.text)      ← 更新实时字幕
    resetSilenceTimer()

resetSilenceTimer():
  if silenceTimer:
    clearTimeout(silenceTimer)
  silenceTimer = setTimeout(() => {
    if hasPendingSpeech && pendingText.trim():
      triggerChat(pendingText)          ← 触发对话
      pendingText = ''
      hasPendingSpeech = false
  }, 1500)

注意事项：
  - 若用户在 AI 回答期间继续说话，不打断回答
  - 积累的语音文字在 AI 回答完成后触发的下一轮一起发送
  - 单次静默周期内若收到新的 interim 结果 → 计时器重置
```

### 4.2 边界情况处理

| 场景 | 处理方式 |
|------|----------|
| 用户说话但未识别出有效文字 | 不触发 API 调用 |
| 用户连续快速说多句话 | 静默 1.5s 后合并触发一轮 |
| 用户长时间不说话 | 不触发，等待下一句 |
| AI 回答期间用户又有新语音 | 积累到下一轮发送 |
| 摄像头关闭时用户提问 | 发送空 image 字段，AI 仅根据文字回答 |
| 网络请求超时（> 15s） | 前端提示超时，状态重置为 idle |

---

## 5. 前端状态流转图

```
                    ┌─────────────┐
                    │  初始化      │
                    │ idle        │
                    │ session ✓   │
                    └──────┬──────┘
                           │ 点击"开始对话"
                           ▼
                    ┌─────────────┐
                    │ 请求权限     │ ← 摄像头 + 麦克风权限请求
                    │ 开启设备     │
                    └──────┬──────┘
                           │ 权限通过
                           ▼
              ┌─────────────────────────┐
              │     对话中               │
              │ conversing              │
              │                         │
              │  ┌─────────────────┐    │
              │  │ 静默等待         │    │
              │  │ (实时字幕更新)    │    │
              │  └────────┬────────┘    │
              │           │ 静默 > 1.5s │
              │           ▼            │
              │  ┌─────────────────┐    │
              │  │ AI 思考中        │    │
              │  │ (thinking)      │    │
              │  └────────┬────────┘    │
              │           │ 返回结果    │
              │           ▼            │
              │  ┌─────────────────┐    │
              │  │ AI 回答 + 播报   │    │
              │  │ (speaking)     │    │
              │  └────────┬────────┘    │
              │           │ 播报完成    │
              │           │ 回到静默    │
              └───────────┼─────────────┘
                          │ 点击"结束对话"
                          ▼
                    ┌─────────────┐
                    │  结束        │
                    │ idle        │
                    │ 关闭设备     │
                    └─────────────┘
```

---

## 6. 关键接口时序图

### 6.1 正常对话流程

```
User            Browser                  FastAPI              Gemini API
 │                │                         │                    │
 │ 点击"开始对话"   │                         │                    │
 │───────────────▶│                         │                    │
 │                │ POST /api/session/create │                    │
 │                │────────────────────────▶│                    │
 │                │◀──── session_id ────────│                    │
 │                │                         │                    │
 │                │ 开启摄像头 + 麦克风      │                    │
 │                │                         │                    │
 │ 用户："这是什么?" │                         │                    │
 │───────────────▶│ STT 识别中...            │                    │
 │                │ 实时字幕更新              │                    │
 │                │                         │                    │
 │                │ 静默 1.5s → 触发对话     │                    │
 │                │ POST /api/chat          │                    │
 │                │ {session_id, text, img} │                    │
 │                │────────────────────────▶│                    │
 │                │                         │ generateContent() │
 │                │                         │──────────────────▶│
 │                │                         │◀── 回答文本 ──────│
 │                │◀── {response} ─────────│                    │
 │                │                         │                    │
 │                │ 追加消息列表 + TTS 播报  │                    │
 │                │                         │                    │
 │◀═══════════════│ "这是一个保温杯"         │                    │
 │  语音播报       │                         │                    │
```

### 6.2 清空对话流程

```
User            Browser                  FastAPI
 │                │                         │
 │ 点击"清空对话"   │                         │
 │───────────────▶│                         │
 │                │ POST /api/session/clear │
 │                │ {session_id}            │
 │                │────────────────────────▶│
 │                │                         │ 清除 history
 │                │◀── {status: cleared} ──│
 │                │                         │
 │                │ POST /api/session/create│
 │                │────────────────────────▶│
 │                │◀── new session_id ─────│
 │                │                         │
 │                │ 清空消息列表              │
 │◀───────────────│                         │
```

---

## 7. 错误处理与边界情况

### 7.1 前端错误处理

| 错误场景 | 检测方式 | 用户提示 |
|----------|----------|----------|
| 摄像头权限被拒 | getUserMedia 抛出 NotAllowedError | 显示提示："请在浏览器设置中允许摄像头权限" |
| 麦克风权限被拒 | getUserMedia 抛出 NotAllowedError | 显示提示："请在浏览器设置中允许麦克风权限" |
| 浏览器不支持 Web Speech | 检测 window.SpeechRecognition 为 undefined | 显示提示："当前浏览器不支持语音识别，请使用 Chrome" |
| API 请求超时 | fetch 设置 AbortController 15s 超时 | 显示提示："请求超时，请重试" |
| Gemini API 返回错误 | 后端返回 502 | 显示提示："AI 服务暂时不可用，请稍后重试" |
| 网络断开 | fetch 抛出 TypeError | 显示提示："网络连接异常，请检查网络" |

### 7.2 后端错误处理

| 错误场景 | 处理方式 | HTTP 状态码 |
|----------|----------|-------------|
| Session 不存在 | 返回 404 | 404 |
| Gemini API key 未配置 | 启动时校验，缺失则抛出异常 | 500 |
| Gemini API 限流 | 捕获 429 错误，返回 502 | 502 |
| 无效的 base64 图片 | Pydantic 校验失败，返回 422 | 422 |

### 7.3 边界情况

```
场景 1：用户连续快速说话
  → 多次 final 结果累积到 pendingText
  → 仅触发一轮对话，携带完整的累积文字

场景 2：用户说话极短（< 0.5s）
  → 语音识别可能无法产生有效结果
  → 静默超时后 pendingText 为空 → 不触发请求

场景 3：AI 回答很长，播报未结束时用户又说话
  → TTS 不打断（保留用户新语音）
  → 新语音积累到下一轮，AI 回答播报完毕后触发

场景 4：用户清空历史后继续对话
  → 后端 session.history 已清空
  → 后续请求不携带历史上下文，AI 从新对话开始

场景 5：服务重启导致 Session 丢失
  → 前端收到 404 → 自动创建新 Session
  → 提示用户"已创建新对话"

场景 6：快速点击"开始/结束对话"
  → 使用 loading 状态防止重复操作
  → 切换前确保资源已完全释放
```

---

## 8. 单元测试要点

### 8.1 前端测试

```
useCamera 测试:
  - startCamera 在 video 元素上正确设置 srcObject
  - stopCamera 正确停止所有轨道
  - 截图定时器以 2s 间隔触发
  - getLatestFrame 返回最新 base64
  - 摄像头不可用时 error 状态正确设置

useSpeech 测试:
  - startListening 正确创建 SpeechRecognition 实例
  - onresult 正确区分 interim 和 final
  - speak 创建 SpeechSynthesisUtterance 并调用
  - cancelSpeak 正确打断播报
  - 连续调用 startListening 正确处理状态

useChat 测试:
  - 静默检测 1.5s 后触发对话
  - triggerChat 正确组装请求并更新消息列表
  - 清空历史正确重置状态
  - API 错误时 aiStatus 变更为 'error'
```

### 8.2 后端测试

```
session_service 测试:
  - create_session 返回不同 UUID
  - get_session 存在/不存在返回正确
  - clear_session 清空历史不影响其他 session
  - 超出 max_rounds 时正确丢弃最旧记录

chat_service 测试:
  - _build_contents 正确拼接历史和当前请求
  - process_chat 正确保存每一轮对话
  - 不存在 session_id 时抛出 ValueError

API 接口测试:
  - POST /api/chat 正常返回 ChatResponse
  - POST /api/chat 缺少参数返回 422
  - POST /api/chat 无效 session_id 返回 404
  - POST /api/session/create 返回新 session_id
  - POST /api/session/clear 返回 status: cleared
```

---

## 9. 环境要求与启动说明

### 9.1 开发环境要求

```
Node.js >= 18
Python >= 3.10
浏览器: Chrome 最新版（推荐）
```

### 9.2 前端启动

```bash
cd frontend
npm install
npm run dev
# 访问 http://localhost:5173
```

### 9.3 后端启动

```bash
cd backend
pip install -r requirements.txt

# 配置环境变量
# 创建 .env 文件:
# GEMINI_API_KEY=your_api_key_here

python main.py
# 服务监听 http://localhost:8000
```

### 9.4 后端依赖（requirements.txt）

```
fastapi==0.115.0
uvicorn[standard]==0.30.0
pydantic==2.9.0
pydantic-settings==2.5.0
google-generativeai==0.8.0
python-multipart==0.0.12
```
