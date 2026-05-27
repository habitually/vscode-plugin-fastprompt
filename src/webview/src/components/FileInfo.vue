<script setup lang="ts">
import { computed } from 'vue'
import { useExtension } from '../composables/useExtension'

const props = defineProps<{
  path: string
  pathType: 'file' | 'folder'
}>()

const { selectPath } = useExtension()

const displayPath = computed(() => {
  if (!props.path) return '点击选择文件或文件夹'
  const parts = props.path.split('/')
  return parts.length > 4
    ? '.../' + parts.slice(-4).join('/')
    : props.path
})

const typeLabel = computed(() => {
  if (!props.path) return ''
  return props.pathType === 'folder' ? '文件夹' : '文件'
})

const handleSelect = () => {
  selectPath(true, true)
}
</script>

<template>
  <div style="border: 1px solid var(--vscode-panel-border); border-radius: 4px; padding: 12px;">
    <h3 style="font-size: 12px; font-weight: 500; margin-bottom: 8px; display: flex; align-items: center; gap: 4px;">
      <span>📁</span>
      <span>目标路径</span>
    </h3>
    <div
      style="display: flex; align-items: center; gap: 8px; background: var(--vscode-input-background); border: 1px solid var(--vscode-input-border); border-radius: 4px; padding: 4px 8px; cursor: pointer;"
      @click="handleSelect"
    >
      <input
        type="text"
        :value="displayPath"
        readonly
        style="flex: 1; background: transparent; border: none; outline: none; font-size: 12px; color: var(--vscode-input-foreground); cursor: pointer; min-width: 0;"
        placeholder="点击选择文件或文件夹"
      />
      <button
        type="button"
        style="font-size: 12px; background: var(--vscode-button-background); color: white; padding: 2px 8px; border: none; border-radius: 2px; cursor: pointer; white-space: nowrap;"
        @click.stop="handleSelect"
      >
        选择
      </button>
    </div>
    <div v-if="path" style="font-size: 12px; margin-top: 8px; color: var(--vscode-descriptionForeground);">
      类型: {{ typeLabel }}
    </div>
  </div>
</template>
