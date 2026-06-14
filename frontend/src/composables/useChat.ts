import { ref } from 'vue'
import type { Message, AIStatus, ConversationStatus } from '../types'
import { createSession as apiCreateSession, sendChat, clearSession } from '../api/chat'
import { useCamera } from './useCamera'
import { useSpeech } from './useSpeech'
import { CONFIG } from '../config'

const messages = ref<Message[]>([])
const sessionId = ref<string>('')
const aiStatus = ref<AIStatus>('idle')
const conversationStatus = ref<ConversationStatus>('idle')

let silenceTimer: ReturnType<typeof setTimeout> | null = null
let pendingText = ''
let hasPendingSpeech = false
let messageIdCounter = 0

const { getLatestFrame } = useCamera()
const { startListening, stopListening, getFinalAndReset, speak, cancelSpeak } = useSpeech()

function generateMessageId(): string {
  return `msg_${Date.now()}_${++messageIdCounter}`
}

export function useChat() {
  async function initSession(): Promise<void> {
    try {
      const res = await apiCreateSession()
      sessionId.value = res.session_id
    } catch (e) {
      console.error('创建会话失败:', e)
      throw e
    }
  }

  async function startConversation(): Promise<void> {
    conversationStatus.value = 'conversing'
  }

  function endConversation(): void {
    stopCameraIfRunning()
    stopListening()
    cancelSpeak()
    clearSilenceTimer()
    pendingText = ''
    hasPendingSpeech = false
    conversationStatus.value = 'idle'
    aiStatus.value = 'idle'
  }

  async function clearHistory(): Promise<void> {
    if (sessionId.value) {
      try {
        await clearSession(sessionId.value)
      } catch {
        // 忽略清除失败，重新创建 session
      }
    }
    messages.value = []
    await initSession()
  }

  function handleSpeechResult(text: string): void {
    resetSilenceTimer(text)
  }

  function resetSilenceTimer(text: string): void {
    clearSilenceTimer()

    if (text) {
      pendingText = text
      hasPendingSpeech = true
    }

    silenceTimer = setTimeout(() => {
      if (hasPendingSpeech && pendingText.trim()) {
        const textToSend = pendingText
        pendingText = ''
        hasPendingSpeech = false
        triggerChat(textToSend)
      }
    }, CONFIG.SILENCE_TIMEOUT)
  }

  function clearSilenceTimer(): void {
    if (silenceTimer !== null) {
      clearTimeout(silenceTimer)
      silenceTimer = null
    }
  }

  async function triggerChat(userText: string): Promise<void> {
    if (aiStatus.value === 'thinking') {
      // AI 正在回答，累积文字稍后处理
      return
    }

    const image = getLatestFrame()
    aiStatus.value = 'thinking'

    // 追加用户消息
    const userMsg: Message = {
      id: generateMessageId(),
      role: 'user',
      text: userText,
      image: image || undefined,
      timestamp: Date.now(),
    }
    messages.value = [...messages.value, userMsg]

    try {
      await _doChat(userText, image || '')
    } catch (e) {
      const message = e instanceof Error ? e.message : '网络连接异常，请检查网络'

      // session 过期（后端重启），自动重建后重试一次
      if (message.includes('会话不存在') || message.includes('Session not found')) {
        try {
          await initSession()
          await _doChat(userText, image || '')
          return
        } catch {
          // 重试仍失败，继续报错
        }
      }

      aiStatus.value = 'error'
      const errorMsg: Message = {
        id: generateMessageId(),
        role: 'assistant',
        text: message,
        timestamp: Date.now(),
      }
      messages.value = [...messages.value, errorMsg]
    }
  }

  async function _doChat(text: string, image: string): Promise<void> {
    const res = await sendChat({
      session_id: sessionId.value,
      text,
      image,
    })

    const aiMsg: Message = {
      id: generateMessageId(),
      role: 'assistant',
      text: res.response,
      timestamp: Date.now(),
    }
    messages.value = [...messages.value, aiMsg]

    aiStatus.value = 'speaking'
    speak(res.response)
  }

  let _stopCamera: (() => void) | null = null

  function setStopCamera(fn: () => void): void {
    _stopCamera = fn
  }

  function stopCameraIfRunning(): void {
    if (_stopCamera) {
      _stopCamera()
      _stopCamera = null
    }
  }

  return {
    messages,
    sessionId,
    aiStatus,
    conversationStatus,
    initSession,
    startConversation,
    endConversation,
    clearHistory,
    handleSpeechResult,
    triggerChat,
    setStopCamera,
  }
}
