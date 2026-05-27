<script setup lang="ts">
import { onMounted, watch } from 'vue'
import { useRecordStore } from '../stores/record'
import { useConfigStore } from '../stores/config'
import { useExtension } from '../composables/useExtension'

const recordStore = useRecordStore()
const configStore = useConfigStore()
const { loadHistory, getHistoryList, onMessage, openVisualization } = useExtension()

const handleRefresh = () => {
  getHistoryList(configStore.selectedTemplate)
}

const handleLoadHistory = (id: string) => {
  loadHistory(id)
}

const handleOpenVisualization = (id: string) => {
  openVisualization(id)
}

const formatDate = (dateStr: string) => {
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// 监听模板变化，自动刷新历史记录
watch(
  () => configStore.selectedTemplate,
  () => {
    handleRefresh()
  }
)

onMounted(() => {
  handleRefresh()

  onMessage('HISTORY_LIST', (payload) => {
    recordStore.setHistoryList(payload as any)
  })
})
</script>

<template>
  <div style="border: 1px solid #454545; border-radius: 4px; padding: 12px; flex: 1; overflow: auto;">
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
      <h3 style="font-size: 14px; font-weight: 500; display: flex; align-items: center; gap: 4px; margin: 0;">
        <span>📜</span>
        <span>解析历史</span>
      </h3>
      <button
        @click="handleRefresh"
        style="background: transparent; border: 1px solid #454545; color: #d4d4d4; padding: 4px 8px; border-radius: 2px; cursor: pointer; font-size: 12px;"
      >
        🔄 刷新
      </button>
    </div>
    <div style="display: flex; flex-direction: column; gap: 4px;">
      <div
        v-for="item in recordStore.historyList"
        :key="item.id"
        style="font-size: 12px; padding: 8px; background: #3c3c3c; border-radius: 4px;"
      >
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div
            style="flex: 1; cursor: pointer; min-width: 0;"
            @click="handleLoadHistory(item.id)"
          >
            <div style="color: #888;">{{ formatDate(item.createdAt) }}</div>
            <div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap;">{{ item.name }}</div>
          </div>
          <button
            @click.stop="handleOpenVisualization(item.id)"
            style="background: #0e639c; color: white; border: none; padding: 4px 8px; border-radius: 2px; cursor: pointer; font-size: 11px; margin-left: 8px; flex-shrink: 0;"
          >
            可视化
          </button>
        </div>
      </div>
      <div
        v-if="recordStore.historyList.length === 0"
        style="font-size: 12px; color: #888; text-align: center; padding: 16px;"
      >
        暂无历史记录
      </div>
    </div>
  </div>
</template>
