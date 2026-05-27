<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useRecordStore } from '../stores/record'
import StepTree from '../components/StepTree.vue'
import { registerMessageHandler } from './messageHandler'

const recordStore = useRecordStore()
const record = computed(() => recordStore.currentRecord)

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('zh-CN')
}

// 搜索关键字
const searchKeyword = ref('')

// 过滤后的步骤
const filteredSteps = computed(() => {
  if (!record.value?.steps) return []
  if (!searchKeyword.value.trim()) return record.value.steps

  const keyword = searchKeyword.value.toLowerCase()

  const filterSteps = (steps: typeof record.value.steps): typeof record.value.steps => {
    return steps.reduce((acc, step) => {
      const matchTitle = step.title.toLowerCase().includes(keyword)
      const matchDesc = step.desc.toLowerCase().includes(keyword)
      const matchFiles = step.involvedFiles.some(f => f.toLowerCase().includes(keyword))
      const matchChildren = step.children && step.children.length > 0

      if (matchTitle || matchDesc || matchFiles) {
        acc.push(step)
      } else if (matchChildren) {
        const filteredChildren = filterSteps(step.children!)
        if (filteredChildren.length > 0) {
          acc.push({ ...step, children: filteredChildren })
        }
      }

      return acc
    }, [] as typeof record.value.steps)
  }

  return filterSteps(record.value.steps)
})

// 注册消息处理器
onMounted(() => {
  registerMessageHandler((type: string, payload: any) => {
    console.log('[Visualization] Processing message:', type, payload)

    if (type === 'LOAD_RECORD') {
      console.log('[Visualization] Setting current record:', payload)

      // payload 可能是数组（steps）或完整的 record 对象
      if (Array.isArray(payload)) {
        // payload 是 steps 数组
        recordStore.setCurrentRecord({
          id: 'temp',
          createdAt: new Date().toISOString(),
          template: 'unknown',
          targetPath: '',
          steps: payload,
        })
        recordStore.expandAllSteps(payload)
      } else if (payload.steps) {
        // payload 是完整的 record 对象
        recordStore.setCurrentRecord(payload)
        recordStore.expandAllSteps(payload.steps)
      }
    }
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

const handleExpandAll = () => {
  if (record.value?.steps) {
    recordStore.expandAllSteps(record.value.steps)
  }
}

const handleCollapseAll = () => {
  recordStore.collapseAllSteps()
}
</script>

<template>
  <div class="h-screen flex flex-col bg-[var(--vscode-editor-background)] text-[var(--vscode-foreground)]">
    <!-- Header -->
    <div class="border-b border-[var(--vscode-panel-border)] px-4 py-3 flex-shrink-0">
      <div class="flex items-center justify-between">
        <div>
          <h1 class="text-lg font-semibold m-0">FastPrompt - 可视化交互</h1>
        </div>
        <div class="flex gap-2">
          <button
            class="text-xs px-3 py-1.5 bg-[var(--vscode-button-secondaryBackground)] text-[var(--vscode-button-secondaryForeground)] rounded hover:bg-[var(--vscode-button-secondaryHoverBackground)] transition-colors"
            @click="handleExpandAll"
            :disabled="!record"
          >
            全部展开
          </button>
          <button
            class="text-xs px-3 py-1.5 bg-[var(--vscode-button-secondaryBackground)] text-[var(--vscode-button-secondaryForeground)] rounded hover:bg-[var(--vscode-button-secondaryHoverBackground)] transition-colors"
            @click="handleCollapseAll"
            :disabled="!record"
          >
            全部折叠
          </button>
          <button
            class="text-xs px-3 py-1.5 bg-[var(--vscode-button-background)] text-[var(--vscode-button-foreground)] rounded hover:bg-[var(--vscode-button-hoverBackground)] transition-colors"
            @click="handleExport"
            :disabled="!record"
          >
            导出 JSON
          </button>
        </div>
      </div>

      <!-- 搜索框 -->
      <div class="mt-3" v-if="record">
        <input
          v-model="searchKeyword"
          type="text"
          placeholder="搜索步骤标题、描述或文件..."
          class="w-full text-xs px-3 py-2 bg-[var(--vscode-input-background)] text-[var(--vscode-input-foreground)] border border-[var(--vscode-input-border)] rounded focus:outline-none focus:border-[var(--vscode-focusBorder)]"
        />
      </div>
    </div>

    <!-- Content -->
    <div class="flex-1 overflow-auto p-4">
      <div v-if="record" class="max-w-4xl mx-auto">
        <div v-if="filteredSteps.length > 0" class="space-y-2">
          <StepTree :steps="filteredSteps" />
        </div>
        <div v-else class="flex items-center justify-center h-32 text-[var(--vscode-descriptionForeground)]">
          没有找到匹配的步骤
        </div>
      </div>
      <div v-else class="flex items-center justify-center h-full text-[var(--vscode-descriptionForeground)]">
        加载中...
      </div>
    </div>

    <!-- Footer -->
    <div class="border-t border-[var(--vscode-panel-border)] px-4 py-2 flex-shrink-0 text-xs text-[var(--vscode-descriptionForeground)]">
      <div class="flex items-center justify-between">
        <span>共 {{ record?.steps?.length || 0 }} 个主步骤</span>
        <span>点击步骤标题展开详情，点击文件路径打开文件</span>
      </div>
    </div>
  </div>
</template>
