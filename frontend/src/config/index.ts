export const CONFIG = {
  // 截图配置
  SNAPSHOT_INTERVAL: 2000,  // 截图间隔 (ms)
  SNAPSHOT_WIDTH: 640,
  SNAPSHOT_HEIGHT: 360,
  SNAPSHOT_QUALITY: 0.7,    // JPEG 压缩质量

  // 语音识别配置
  SPEECH_LANG: 'zh-CN',
  SILENCE_TIMEOUT: 1500,    // 静默超时触发对话 (ms)

  // TTS 配置
  TTS_LANG: 'zh-CN',
  TTS_RATE: 1.0,
  TTS_PITCH: 1.0,

  // API
  API_BASE: '/api',
}
