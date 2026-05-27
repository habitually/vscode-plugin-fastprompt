<script setup lang="ts">
import { ref, computed, toRaw } from 'vue'
import type { Step } from '../../../shared/types'
import { useRecordStore } from '../stores/record'
import { useExtension } from '../composables/useExtension'

const props = defineProps<{
  step: Step
  depth: number
}>()

const recordStore = useRecordStore()
const { openFile, sendToChat } = useExtension()

const isExpanded = computed(() => recordStore.isStepExpanded(props.step.id))
const hasChildren = computed(() => props.step.children && props.step.children.length > 0)

const userInput = ref('')

const toggleExpand = () => {
  recordStore.toggleStepExpanded(props.step.id)
}

const handleSendToChat = () => {
  const step = toRaw(props.step)
  sendToChat({
    stepId: step.id,
    title: step.title,
    desc: step.desc,
    involvedFiles: [...step.involvedFiles],
    userRequirement: userInput.value || '请帮我优化这段代码',
  })
  userInput.value = ''
}

const handleOpenFile = (file: string) => {
  openFile(file)
}

const paddingLeft = computed(() => props.depth * 16)
</script>

<template>
  <div class="border border-border rounded-lg overflow-hidden mb-2">
    <!-- 标题区域 -->
    <div
      class="p-3 cursor-pointer hover:bg-[var(--vscode-list-hoverBackground)] transition-colors"
      :style="{ paddingLeft: `${paddingLeft + 12}px` }"
      @click="toggleExpand"
    >
      <div class="flex items-start gap-2">
        <span class="text-gray-400 mt-0.5 select-none">
          {{ isExpanded ? '▼' : '▶' }}
        </span>
        <div class="flex-1 min-w-0">
          <div class="font-medium text-sm text-[var(--vscode-foreground)]">{{ step.title }}</div>
          <div class="text-xs text-[var(--vscode-descriptionForeground)] mt-1 line-clamp-2">{{ step.desc }}</div>
        </div>
        <span v-if="hasChildren" class="text-xs text-[var(--vscode-descriptionForeground)] bg-[var(--vscode-badge-background)] px-1.5 py-0.5 rounded">
          {{ step.children?.length }}
        </span>
      </div>
    </div>

    <!-- 展开内容 -->
    <div v-if="isExpanded" class="border-t border-border">
      <!-- 涉及文件 -->
      <div class="p-3 bg-[var(--vscode-editor-inactiveSelectionBackground)]">
        <div class="text-xs text-[var(--vscode-descriptionForeground)] mb-2 flex items-center gap-1">
          <span>📄</span>
          <span>涉及文件:</span>
        </div>
        <div class="flex flex-wrap gap-1.5">
          <span
            v-for="file in step.involvedFiles"
            :key="file"
            class="text-xs bg-[var(--vscode-button-secondaryBackground)] text-[var(--vscode-button-secondaryForeground)] px-2 py-1 rounded cursor-pointer hover:bg-[var(--vscode-button-secondaryHoverBackground)] transition-colors"
            @click.stop="handleOpenFile(file)"
          >
            {{ file }}
          </span>
        </div>
      </div>

      <!-- 输入框和发送按钮 -->
      <div class="p-3 border-t border-border">
        <div class="text-xs text-[var(--vscode-descriptionForeground)] mb-2">💬 输入需求:</div>
        <div class="flex gap-2">
          <input
            v-model="userInput"
            type="text"
            placeholder="描述你的需求，然后发送到聊天框..."
            class="flex-1 text-xs px-3 py-2 bg-[var(--vscode-input-background)] text-[var(--vscode-input-foreground)] border border-[var(--vscode-input-border)] rounded focus:outline-none focus:border-[var(--vscode-focusBorder)]"
            @click.stop
            @keyup.enter="handleSendToChat"
          />
          <button
            class="text-xs whitespace-nowrap px-4 py-2 bg-[var(--vscode-button-background)] text-[var(--vscode-button-foreground)] rounded hover:bg-[var(--vscode-button-hoverBackground)] transition-colors"
            @click.stop="handleSendToChat"
          >
            发送到聊天
          </button>
        </div>
      </div>

      <!-- 子节点 -->
      <div v-if="hasChildren" class="border-t border-border bg-[var(--vscode-sideBar-background)]">
        <StepItem
          v-for="child in step.children"
          :key="child.id"
          :step="child"
          :depth="depth + 1"
        />
      </div>
    </div>
  </div>
</template>

<style scoped>
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
</style>
