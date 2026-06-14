import { ref } from 'vue'
import type { MicStatus, VoiceInfo } from '../types'
import { CONFIG } from '../config'

const micStatus = ref<MicStatus>('inactive')
const interimText = ref<string>('')
const finalText = ref<string>('')
const isSpeaking = ref<boolean>(false)
const ttsEnabled = ref<boolean>(true)
const availableVoices = ref<VoiceInfo[]>([])
const selectedVoiceURI = ref<string>('')

let recognition: any = null

function getSpeechRecognition(): any {
  const win = window as any
  return win.SpeechRecognition || win.webkitSpeechRecognition
}

function loadVoices(): void {
  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return

  // 优先展示中文语音
  let filtered = voices.filter(v => v.lang.startsWith('zh'))
  if (filtered.length === 0) filtered = [...voices]

  availableVoices.value = filtered.map(v => ({
    name: v.name,
    voiceURI: v.voiceURI,
    lang: v.lang,
  }))

  // 首次加载时自动选中第一个中文语音
  if (!selectedVoiceURI.value && filtered.length > 0) {
    selectedVoiceURI.value = filtered[0].voiceURI
  }
}

// 初始化语音列表
if (typeof window !== 'undefined' && window.speechSynthesis) {
  // getVoices() 可能在页面加载完成后才异步返回
  loadVoices()
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
}

export function useSpeech() {
  function startListening(): Promise<void> {
    return new Promise((resolve, reject) => {
      const SpeechRecognition = getSpeechRecognition()
      if (!SpeechRecognition) {
        micStatus.value = 'error'
        reject(new Error('当前浏览器不支持语音识别，请使用 Chrome'))
        return
      }

      if (recognition) {
        try { recognition.stop() } catch {}
      }

      recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      recognition.lang = CONFIG.SPEECH_LANG

      recognition.onresult = (event: any) => {
        let interim = ''
        let final = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i]
          if (result.isFinal) {
            final += result[0].transcript
          } else {
            interim += result[0].transcript
          }
        }

        if (final) {
          finalText.value += final
        }
        interimText.value = interim
      }

      recognition.onend = () => {
        // 自动重连：如果还在 listening 状态，重启识别
        if (micStatus.value === 'listening') {
          try {
            recognition.start()
          } catch {}
        }
      }

      recognition.onerror = (event: any) => {
        if (event.error !== 'no-speech') {
          micStatus.value = 'error'
        }
      }

      try {
        recognition.start()
        micStatus.value = 'listening'
        resolve()
      } catch (e) {
        micStatus.value = 'error'
        reject(e)
      }
    })
  }

  function stopListening(): void {
    if (recognition) {
      try {
        recognition.stop()
      } catch {}
      recognition = null
    }
    micStatus.value = 'inactive'
  }

  function getFinalAndReset(): string {
    const text = finalText.value
    finalText.value = ''
    interimText.value = ''
    return text
  }

  function speak(text: string): void {
    if (!ttsEnabled.value) return

    window.speechSynthesis.cancel()

    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = CONFIG.TTS_LANG
    utterance.rate = CONFIG.TTS_RATE
    utterance.pitch = CONFIG.TTS_PITCH

    // 使用选中的语音
    if (selectedVoiceURI.value) {
      const voice = window.speechSynthesis.getVoices().find(v => v.voiceURI === selectedVoiceURI.value)
      if (voice) utterance.voice = voice
    }

    utterance.onstart = () => {
      isSpeaking.value = true
    }
    utterance.onend = () => {
      isSpeaking.value = false
      // TTS 播报结束，清除期间可能误录的语音识别内容
      finalText.value = ''
      interimText.value = ''
    }
    utterance.onerror = () => {
      isSpeaking.value = false
    }

    window.speechSynthesis.speak(utterance)
  }

  function cancelSpeak(): void {
    window.speechSynthesis.cancel()
    isSpeaking.value = false
  }

  function toggleTts(): void {
    ttsEnabled.value = !ttsEnabled.value
    if (!ttsEnabled.value && isSpeaking.value) {
      cancelSpeak()
    }
  }

  return {
    micStatus,
    interimText,
    finalText,
    isSpeaking,
    ttsEnabled,
    availableVoices,
    selectedVoiceURI,
    startListening,
    stopListening,
    getFinalAndReset,
    speak,
    cancelSpeak,
    toggleTts,
    selectVoice: (uri: string) => { selectedVoiceURI.value = uri },
  }
}
