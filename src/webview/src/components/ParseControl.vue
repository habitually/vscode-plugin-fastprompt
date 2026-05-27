<script setup lang="ts">
import { watch } from 'vue'
import { useExtension } from '../composables/useExtension'
import { useConfigStore } from '../stores/config'

const props = defineProps<{
  path: string
}>()

const { downloadSkill, isLoading, onMessage } = useExtension()
const configStore = useConfigStore()

const templates = [
  { id: 'vue-router', name: 'Vue Router 分析' },
  { id: 'api-interface', name: 'API 接口分析' },
]

// 监听模板变化，保存到 store
watch(
  () => configStore.selectedTemplate,
  () => {
    // 模板变化时可以触发一些操作
  }
)

const handleDownload = () => {
  if (!props.path) return
  downloadSkill(configStore.selectedTemplate, props.path)
}

onMessage('SKILL_DOWNLOADED', () => {})
</script>

<template>
  <div style="border: 1px solid #454545; border-radius: 4px; padding: 12px;">
    <h3 style="font-size: 14px; font-weight: 500; margin-bottom: 8px; display: flex; align-items: center; gap: 4px;">
      <span>📥</span>
      <span>下载 Skill</span>
    </h3>
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <select
        v-model="configStore.selectedTemplate"
        style="width: 100%; font-size: 12px; padding: 4px; background: #3c3c3c; color: #d4d4d4; border: 1px solid #3c3c3c; border-radius: 2px;"
      >
        <option v-for="template in templates" :key="template.id" :value="template.id">
          {{ template.name }}
        </option>
      </select>
      <button
        style="width: 100%; font-size: 12px; padding: 6px 12px; background: #0e639c; color: white; border: none; border-radius: 2px; cursor: pointer;"
        :style="{ opacity: (!path || isLoading) ? 0.5 : 1 }"
        :disabled="!path || isLoading"
        @click="handleDownload"
      >
        {{ '获取 Skill' }}
      </button>
    </div>
  </div>
</template>
