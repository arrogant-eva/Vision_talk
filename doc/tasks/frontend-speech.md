# 语音模块

- [ ] 实现 `src/composables/useSpeech.ts`：
  - `startListening()`：初始化 SpeechRecognition（continuous + interimResults + zh-CN），绑定 onresult/onend/onerror
  - `stopListening()`：停止识别
  - `getFinalAndReset()`：获取最终文本并清空缓存
  - `speak(text)`：TTS 播报，自动打断上一轮
  - `cancelSpeak()`：打断播报
  - `toggleTts()`：开关语音播报
  - 状态管理：micStatus、interimText、finalText、isSpeaking、ttsEnabled
  - onend 自动重连（状态为 listening 时递归重启）
- [ ] 实现 `src/components/CaptionBar.vue`：
  - 实时显示 interimText
  - 无输入时显示"等待语音输入..."
- [ ] 测试：
  - startListening 创建 SpeechRecognition 实例
  - onresult 区分 interim 和 final
  - speak 创建 SpeechSynthesisUtterance
  - cancelSpeak 正确打断
