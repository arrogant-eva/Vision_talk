<template>
  <div class="caption-bar" :class="{ idle: !text }">
    <div class="caption-content">
      <span v-if="text" class="caption-text">{{ text }}</span>
      <span v-else class="caption-idle">等待语音输入...</span>
    </div>
    <div v-if="text" class="voice-wave">
      <span class="wave-bar" v-for="i in 4" :key="i"></span>
    </div>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  text: string
}>()
</script>

<style scoped>
.caption-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 16px;
  background: rgba(0, 0, 0, 0.06);
  border-radius: 8px;
  min-height: 44px;
  transition: all 0.3s;
}

.caption-bar.idle {
  background: transparent;
}

.caption-content {
  flex: 1;
}

.caption-text {
  font-size: 14px;
  color: #303133;
}

.caption-idle {
  font-size: 13px;
  color: #c0c4cc;
}

.voice-wave {
  display: flex;
  align-items: center;
  gap: 3px;
  height: 20px;
}

.wave-bar {
  width: 3px;
  height: 100%;
  background: #409eff;
  border-radius: 2px;
  animation: wave 0.8s ease-in-out infinite;
}

.wave-bar:nth-child(2) {
  animation-delay: 0.1s;
}

.wave-bar:nth-child(3) {
  animation-delay: 0.2s;
}

.wave-bar:nth-child(4) {
  animation-delay: 0.3s;
}

@keyframes wave {
  0%, 100% {
    transform: scaleY(0.3);
  }
  50% {
    transform: scaleY(1);
  }
}
</style>
