<script setup lang="ts">
import { watch, computed } from 'vue'
import { useExtension } from '../composables/useExtension'
import { useConfigStore } from '../stores/config'

const props = defineProps<{
  path: string
}>()

const { downloadSkill, executeSkill, checkSkill, isLoading, onMessage, skillStatus } = useExtension()
const configStore = useConfigStore()

const templates = [
  { id: 'vue-router', name: 'Vue Router 分析' },
  { id: 'api-interface', name: 'API 接口分析' },
]

// 当前模板的 skill 状态
const currentSkillStatus = computed(() => {
  return skillStatus[configStore.selectedTemplate] || { exists: false }
})

// 监听模板变化，检查 skill 状态
watch(
  () => configStore.selectedTemplate,
  (newTemplate) => {
    checkSkill(newTemplate)
  },
  { immediate: true }
)

const handleDownload = () => {
  if (!props.path) return
  downloadSkill(configStore.selectedTemplate, props.path)
}

const handleExecute = () => {
  if (!props.path) return
  executeSkill(configStore.selectedTemplate, props.path)
}

onMessage('SKILL_DOWNLOADED', () => {
  // 下载完成后重新检查状态
  checkSkill(configStore.selectedTemplate)
})
</script>

<template>
  <div style="border: 1px solid #454545; border-radius: 4px; padding: 12px;">
    <h3 style="font-size: 14px; font-weight: 500; margin-bottom: 8px; display: flex; align-items: center; gap: 4px;">
      <span>⚡</span>
      <span>Skill 操作</span>
    </h3>
    <div style="display: flex; flex-direction: column; gap: 8px;">
      <!-- 模板选择 -->
      <select
        v-model="configStore.selectedTemplate"
        style="width: 100%; font-size: 12px; padding: 4px; background: #3c3c3c; color: #d4d4d4; border: 1px solid #3c3c3c; border-radius: 2px;"
      >
        <option v-for="template in templates" :key="template.id" :value="template.id">
          {{ template.name }}
        </option>
      </select>

      <!-- Skill 状态显示 -->
      <div
        style="display: flex; align-items: center; gap: 6px; font-size: 12px; padding: 4px 0;"
      >
        <span
          :style="{
            display: 'inline-block',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: currentSkillStatus.exists ? '#4caf50' : '#f44336',
          }"
        />
        <span style="color: #8b8b8b;">
          {{ currentSkillStatus.exists ? 'Skill 已下载' : 'Skill 未下载' }}
        </span>
      </div>

      <!-- 按钮组 -->
      <div style="display: flex; gap: 8px;">
        <button
          style="flex: 1; font-size: 12px; padding: 6px 12px; background: #0e639c; color: white; border: none; border-radius: 2px; cursor: pointer;"
          :style="{ opacity: (!path) ? 0.5 : 1 }"
          :disabled="!path || isLoading"
          @click="handleDownload"
        >
          {{ currentSkillStatus.exists ? '重新下载' : '下载 Skill' }}
        </button>

        <button
          v-if="currentSkillStatus.exists"
          style="flex: 1; font-size: 12px; padding: 6px 12px; background: #2e7d32; color: white; border: none; border-radius: 2px; cursor: pointer;"
          :style="{ opacity: (!path) ? 0.5 : 1 }"
          :disabled="!path || isLoading"
          @click="handleExecute"
        >
          执行 Skill
        </button>
      </div>
    </div>
  </div>
</template>
