// 消息角色
export type MessageRole = 'user' | 'assistant'

// 单条消息
export interface Message {
  id: string
  role: MessageRole
  text: string
  image?: string // base64，仅用户消息携带
  timestamp: number
}

// 摄像头状态
export type CameraStatus = 'inactive' | 'active' | 'error'

// 麦克风状态
export type MicStatus = 'inactive' | 'listening' | 'error'

// AI 响应状态
export type AIStatus = 'idle' | 'thinking' | 'speaking' | 'error'

// 对话状态
export type ConversationStatus = 'idle' | 'conversing'

// 聊天请求体
export interface ChatRequest {
  session_id: string
  text: string
  image: string // base64 JPEG
}

// 聊天响应体
export interface ChatResponse {
  response: string
}

// 创建 Session 响应
export interface SessionResponse {
  session_id: string
}

// API 错误响应
export interface ApiError {
  detail: string
}

// TTS 语音信息
export interface VoiceInfo {
  name: string
  voiceURI: string
  lang: string
}
