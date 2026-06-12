import { ref } from 'vue'
import type { CameraStatus } from '../types'
import { CONFIG } from '../config'

const cameraStatus = ref<CameraStatus>('inactive')
const latestFrame = ref<string>('')
const errorMessage = ref<string>('')

let mediaStream: MediaStream | null = null
let snapshotTimer: ReturnType<typeof setInterval> | null = null
let videoElement: HTMLVideoElement | null = null

function captureFrame(video: HTMLVideoElement): void {
  const canvas = document.createElement('canvas')
  canvas.width = CONFIG.SNAPSHOT_WIDTH
  canvas.height = CONFIG.SNAPSHOT_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.drawImage(video, 0, 0, CONFIG.SNAPSHOT_WIDTH, CONFIG.SNAPSHOT_HEIGHT)
  latestFrame.value = canvas.toDataURL('image/jpeg', CONFIG.SNAPSHOT_QUALITY)
}

export function useCamera() {
  async function startCamera(videoEl: HTMLVideoElement): Promise<void> {
    if (cameraStatus.value === 'active') return

    videoElement = videoEl

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 360 },
      })

      mediaStream = stream
      videoElement.srcObject = stream
      await videoElement.play()

      cameraStatus.value = 'active'
      errorMessage.value = ''

      // 启动定时截图
      snapshotTimer = setInterval(() => {
        if (videoElement) {
          captureFrame(videoElement)
        }
      }, CONFIG.SNAPSHOT_INTERVAL)
    } catch (e) {
      cameraStatus.value = 'error'
      if (e instanceof DOMException && e.name === 'NotAllowedError') {
        errorMessage.value = '请在浏览器设置中允许摄像头权限'
      } else if (e instanceof Error) {
        errorMessage.value = e.message
      } else {
        errorMessage.value = '摄像头启动失败'
      }
      throw e
    }
  }

  function stopCamera(): void {
    // 停止截图
    if (snapshotTimer !== null) {
      clearInterval(snapshotTimer)
      snapshotTimer = null
    }

    // 停止所有视频轨道
    if (mediaStream) {
      mediaStream.getTracks().forEach(t => t.stop())
      mediaStream = null
    }

    // 清空 video 元素
    if (videoElement) {
      videoElement.srcObject = null
      videoElement = null
    }

    latestFrame.value = ''
    cameraStatus.value = 'inactive'
    errorMessage.value = ''
  }

  function getLatestFrame(): string {
    return latestFrame.value
  }

  return {
    cameraStatus,
    latestFrame,
    errorMessage,
    startCamera,
    stopCamera,
    getLatestFrame,
  }
}
