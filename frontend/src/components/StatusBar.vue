<template>
  <div class="status-bar">
    <el-tag
      :type="cameraStatus === 'active' ? 'success' : 'info'"
      size="small"
      effect="plain"
    >
      {{ cameraStatus === 'active' ? '摄像头 已开启' : '摄像头 已关闭' }}
    </el-tag>
    <el-tag
      :type="micStatus === 'listening' ? 'success' : 'info'"
      size="small"
      effect="plain"
    >
      {{ micStatus === 'listening' ? '麦克风 收音中' : '麦克风 已关闭' }}
    </el-tag>
    <el-tag
      :type="aiStatusTagType"
      size="small"
      effect="plain"
    >
      {{ aiStatusText }}
    </el-tag>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { CameraStatus, MicStatus, AIStatus } from '../types'

const props = defineProps<{
  cameraStatus: CameraStatus
  micStatus: MicStatus
  aiStatus: AIStatus
}>()

const aiStatusMap: Record<AIStatus, { type: 'success' | 'warning' | 'info' | 'danger'; text: string }> = {
  idle: { type: 'info', text: 'AI 待命' },
  thinking: { type: 'warning', text: 'AI 思考中' },
  speaking: { type: 'success', text: 'AI 回答中' },
  error: { type: 'danger', text: 'AI 出错了' },
}

const aiStatusTagType = computed(() => aiStatusMap[props.aiStatus].type)
const aiStatusText = computed(() => aiStatusMap[props.aiStatus].text)
</script>

<style scoped>
.status-bar {
  display: flex;
  gap: 8px;
  padding: 8px 0;
  flex-wrap: wrap;
}
</style>
