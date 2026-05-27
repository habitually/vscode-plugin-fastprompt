<script setup lang="ts">
import { onMounted } from 'vue'
import { useExtension } from '../composables/useExtension'
import { useRecordStore } from '../stores/record'
import FileInfo from '../components/FileInfo.vue'
import ParseControl from '../components/ParseControl.vue'
import HistoryList from '../components/HistoryList.vue'

const { currentPath, currentPathType, onMessage, error, clearError } = useExtension()
const recordStore = useRecordStore()

onMounted(() => {
  onMessage('LOAD_RECORD', (payload: unknown) => {
    recordStore.setCurrentRecord(payload as any)
  })
})
</script>

<template>
  <div style="display: flex; flex-direction: column; height: 100%; padding: 12px; gap: 16px;">
    <div
      v-if="error"
      style="background: #5a1d1d; color: #f0a0a0; padding: 12px; border-radius: 4px; display: flex; justify-content: space-between; align-items: center;"
    >
      <span>{{ error }}</span>
      <button
        @click="clearError"
        style="background: transparent; border: none; color: #f0a0a0; cursor: pointer; font-size: 16px; padding: 0 4px;"
      >x</button>
    </div>
    <FileInfo :path="currentPath" :path-type="currentPathType" />
    <ParseControl :path="currentPath" />
    <HistoryList />
  </div>
</template>
