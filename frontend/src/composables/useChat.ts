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
      const res = await sendChat({
        session_id: sessionId.value,
        text: userText,
        image: image || '',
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
    } catch (e) {
      aiStatus.value = 'error'
      const errorMsg: Message = {
        id: generateMessageId(),
        role: 'assistant',
        text: e instanceof Error ? e.message : '网络连接异常，请检查网络',
        timestamp: Date.now(),
      }
      messages.value = [...messages.value, errorMsg]
    }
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
