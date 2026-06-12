<template>
  <div class="message-item" :class="message.role">
    <el-avatar
      :icon="message.role === 'user' ? 'UserFilled' : 'ChatDotSquare'"
      :class="message.role === 'user' ? 'avatar-user' : 'avatar-ai'"
      :style="{ backgroundColor: message.role === 'user' ? '#409eff' : '#67c23a' }"
      shape="circle"
    />
    <div class="bubble">
      <img v-if="message.image" :src="message.image" class="msg-image" alt="截图" />
      <p class="msg-text">{{ message.text }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { Message } from '../types'

defineProps<{
  message: Message
}>()
</script>

<style scoped>
.message-item {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
  align-items: flex-start;
}

.message-item.user {
  flex-direction: row-reverse;
}

.avatar-user {
  flex-shrink: 0;
}

.avatar-ai {
  flex-shrink: 0;
}

.bubble {
  max-width: 75%;
  padding: 10px 14px;
  border-radius: 12px;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
}

.user .bubble {
  background: #ecf5ff;
}

.msg-image {
  max-width: 200px;
  border-radius: 6px;
  margin-bottom: 6px;
  display: block;
}

.msg-text {
  font-size: 14px;
  line-height: 1.6;
  color: #303133;
  white-space: pre-wrap;
  word-break: break-word;
}
</style>
