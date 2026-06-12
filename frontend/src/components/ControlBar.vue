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
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  isConversing: boolean
  ttsEnabled: boolean
}>()

defineEmits<{
  start: []
  end: []
  clear: []
  toggleTts: []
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

.tts-switch {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}

.tts-label {
  font-size: 13px;
  color: #606266;
}
</style>
