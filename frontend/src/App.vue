<template>
  <div class="app-container">
    <header class="app-header">
      <h1>AI 视觉对话助手</h1>
    </header>
    <div class="main-content">
      <div class="left-panel">
        <CameraPanel ref="cameraPanelRef" />
        <StatusBar
          :camera-status="cameraStatus"
          :mic-status="micStatus"
          :ai-status="aiStatus"
        />
        <ControlBar
          :is-conversing="conversationStatus === 'conversing'"
          :tts-enabled="ttsEnabled"
          :voices="availableVoices"
          :selected-voice="selectedVoiceURI"
          @start="handleStart"
          @end="handleEnd"
          @clear="handleClear"
          @toggle-tts="toggleTts"
          @select-voice="selectVoice"
        />
      </div>
      <div class="right-panel">
        <MessageList :messages="messages" />
        <div class="input-area">
          <CaptionBar :text="interimText" />
          <TextInput
            v-if="conversationStatus === 'conversing'"
            :disabled="aiStatus === 'thinking'"
            @send="handleTextSend"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { useCamera } from './composables/useCamera'
import { useSpeech } from './composables/useSpeech'
import { useChat } from './composables/useChat'
import CameraPanel from './components/CameraPanel.vue'
import StatusBar from './components/StatusBar.vue'
import ControlBar from './components/ControlBar.vue'
import MessageList from './components/MessageList.vue'
import CaptionBar from './components/CaptionBar.vue'
import TextInput from './components/TextInput.vue'

const {
  cameraStatus,
  startCamera,
  stopCamera,
} = useCamera()

const {
  micStatus,
  interimText,
  isSpeaking,
  ttsEnabled,
  availableVoices,
  selectedVoiceURI,
  startListening,
  stopListening,
  getFinalAndReset,
  toggleTts,
  selectVoice,
} = useSpeech()

const {
  messages,
  aiStatus,
  conversationStatus,
  initSession,
  startConversation,
  endConversation,
  clearHistory,
  handleSpeechResult,
  triggerChat,
} = useChat()

const cameraPanelRef = ref()

// 初始化 session
onMounted(() => {
  initSession().catch((e) => {
    console.error('初始化失败:', e)
  })
})

// 监听静默检测 — 用 interimText 变化来重置静默计时器
// AI 说话时 (isSpeaking) 忽略语音识别结果，防止 AI 声音被误录为用户输入
watch(interimText, (val) => {
  if (conversationStatus.value === 'conversing' && !isSpeaking.value) {
    const finalText = getFinalAndReset()
    const textToCheck = finalText || val
    if (textToCheck) {
      handleSpeechResult(finalText || val)
    }
  }
})

// 监听 aiStatus 变化：speaking 结束后重置为 idle
watch(aiStatus, (newVal, oldVal) => {
  if (oldVal === 'speaking' && newVal === 'idle') {
    // TTS 播报完成后，检查是否有累积的语音
    // 继续等待下一轮输入
  }
})

async function handleStart(): Promise<void> {
  try {
    // 启动摄像头
    const videoEl = cameraPanelRef.value?.getVideoElement()
    if (videoEl) {
      await startCamera(videoEl)
    }

    // 启动语音识别
    await startListening()

    // 开始对话
    await startConversation()
  } catch (e) {
    console.error('启动对话失败:', e)
  }
}

function handleEnd(): void {
  stopCamera()
  stopListening()
  endConversation()
}

async function handleClear(): Promise<void> {
  await clearHistory()
}

function handleTextSend(text: string): void {
  triggerChat(text)
}
</script>

<style scoped>
.app-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: #f5f7fa;
}

.app-header {
  padding: 16px 24px;
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  flex-shrink: 0;
}

.app-header h1 {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin: 0;
}

.main-content {
  display: flex;
  flex: 1;
  gap: 16px;
  padding: 16px;
  min-height: 0;
}

.left-panel {
  width: 420px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.right-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
  min-width: 0;
}

.input-area {
  padding: 8px 16px 16px;
  border-top: 1px solid #e4e7ed;
}

@media (max-width: 768px) {
  .main-content {
    flex-direction: column;
  }

  .left-panel {
    width: 100%;
  }
}
</style>
