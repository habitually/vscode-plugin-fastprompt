import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useConfigStore = defineStore('config', () => {
  const selectedTemplate = ref<string>('vue-router')

  const setSelectedTemplate = (template: string) => {
    selectedTemplate.value = template
  }

  return {
    selectedTemplate,
    setSelectedTemplate,
  }
})
