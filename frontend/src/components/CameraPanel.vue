<template>
  <div class="camera-panel">
    <video ref="videoRef" autoplay muted playsinline />
    <div v-if="cameraStatus === 'inactive'" class="placeholder">
      <span class="placeholder-icon">📷</span>
      <p>摄像头未开启</p>
    </div>
    <div v-else-if="cameraStatus === 'error'" class="error">
      <p>摄像头无法访问</p>
      <p class="error-detail">{{ errorMessage }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onUnmounted } from 'vue'
import { useCamera } from '../composables/useCamera'

const { cameraStatus, errorMessage, startCamera, stopCamera } = useCamera()

const videoRef = ref<HTMLVideoElement>()

function getVideoElement(): HTMLVideoElement | undefined {
  return videoRef.value
}

async function start(): Promise<void> {
  if (videoRef.value) {
    await startCamera(videoRef.value)
  }
}

function stop(): void {
  stopCamera()
}

onUnmounted(() => {
  stopCamera()
})

defineExpose({ getVideoElement, start, stop })
</script>

<style scoped>
.camera-panel {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: #000;
  border-radius: 8px;
  overflow: hidden;
}

video {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.placeholder,
.error {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #999;
  background: #1a1a1a;
}

.placeholder-icon {
  font-size: 48px;
  margin-bottom: 12px;
}

.error {
  color: #f56c6c;
}

.error-detail {
  font-size: 12px;
  margin-top: 8px;
  padding: 0 16px;
  text-align: center;
  word-break: break-all;
}
</style>
