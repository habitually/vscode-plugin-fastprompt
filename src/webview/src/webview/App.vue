<script setup lang="ts">
import { onMounted, computed } from 'vue'
import { useExtension } from '../composables/useExtension'
import { useRecordStore } from '../stores/record'
import StepTree from '../components/StepTree.vue'

const { onMessage, executeStep, openFile } = useExtension()
const recordStore = useRecordStore()

const record = computed(() => recordStore.currentRecord)

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('zh-CN')
}

onMounted(() => {
  onMessage('LOAD_RECORD', (payload) => {
    recordStore.setCurrentRecord(payload as any)
    if ((payload as any).steps) {
      recordStore.expandAllSteps((payload as any).steps)
    }
  })

  onMessage('AI_RESPONSE', (payload: any) => {
    recordStore.setStepResult(payload.stepId, payload.result)
  })
})

const handleExport = () => {
  if (!record.value) return
  const json = JSON.stringify(record.value, null, 2)
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `fastprompt-${record.value.id}.json`
  a.click()
  URL.revokeObjectURL(url)
}
</script>

<template>
  <div class="flex flex-col h-full">
    <div class="border-b border-border p-4">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-lg font-medium">FastPrompt - 可视化交互</h1>
          <div class="text-xs text-gray-400 mt-1" v-if="record">
            📂 {{ record.targetPath }} | 解析时间: {{ formatDate(record.createdAt) }}
          </div>
        </div>
        <div class="flex gap-2">
          <button class="text-xs" @click="handleExport" :disabled="!record">
            导出 JSON
          </button>
        </div>
      </div>
    </div>

    <div class="flex-1 overflow-auto p-4">
      <div v-if="record" class="space-y-2">
        <StepTree :steps="record.steps" />
      </div>
      <div v-else class="flex items-center justify-center h-full text-gray-400">
        请从侧边栏选择历史记录或进行解析
      </div>
    </div>
  </div>
</template>
