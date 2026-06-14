<template>
  <div class="text-input">
    <el-input
      v-model="inputText"
      placeholder="输入消息，按 Enter 发送"
      :disabled="disabled"
      @keydown.enter.prevent="handleSend"
      size="large"
    >
      <template #append>
        <el-button
          type="primary"
          :disabled="!inputText.trim() || disabled"
          @click="handleSend"
        >
          发送
        </el-button>
      </template>
    </el-input>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

const props = defineProps<{
  disabled: boolean
}>()

const emit = defineEmits<{
  send: [text: string]
}>()

const inputText = ref('')

function handleSend(): void {
  const text = inputText.value.trim()
  if (text && !props.disabled) {
    emit('send', text)
    inputText.value = ''
  }
}
</script>

<style scoped>
.text-input {
  padding: 8px 0;
}

.text-input :deep(.el-input-group__append) {
  padding: 0;
}

.text-input :deep(.el-input-group__append .el-button) {
  margin: 0;
  height: 100%;
  border-radius: 0;
}
</style>
