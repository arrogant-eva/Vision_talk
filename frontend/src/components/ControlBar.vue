<template>
  <div class="control-bar">
    <el-button
      :type="isConversing ? 'danger' : 'primary'"
      :loading="loading"
      @click="isConversing ? $emit('end') : $emit('start')"
    >
      {{ isConversing ? '结束对话' : '开始对话' }}
    </el-button>
    <el-button
      @click="$emit('clear')"
      :disabled="isConversing || loading"
    >
      清空对话
    </el-button>
    <div class="tts-switch">
      <span class="tts-label">语音播报</span>
      <el-switch
        :model-value="ttsEnabled"
        @change="$emit('toggleTts')"
        size="small"
      />
    </div>
    <div v-if="voices.length > 0" class="voice-row">
      <span class="voice-label">语音切换</span>
      <el-select
        :model-value="selectedVoice"
        @update:model-value="$emit('selectVoice', $event)"
        size="small"
        class="voice-select"
      >
        <el-option
          v-for="v in voices"
          :key="v.voiceURI"
          :label="v.name"
          :value="v.voiceURI"
        />
      </el-select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import type { VoiceInfo } from '../types'

defineProps<{
  isConversing: boolean
  ttsEnabled: boolean
  voices: VoiceInfo[]
  selectedVoice: string
}>()

defineEmits<{
  start: []
  end: []
  clear: []
  toggleTts: []
  selectVoice: [uri: string]
}>()

const loading = ref(false)
</script>

<style scoped>
.control-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 0;
  flex-wrap: wrap;
}

.voice-row {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 6px;
}

.voice-label {
  font-size: 13px;
  color: #606266;
  white-space: nowrap;
}

.voice-select {
  width: 160px;
}

.tts-switch {
  display: flex;
  align-items: center;
  gap: 6px;
}

.tts-label {
  font-size: 13px;
  color: #606266;
}
</style>
