import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Record, HistoryItem, Step } from '../../../shared/types'

export const useRecordStore = defineStore('record', () => {
  const currentRecord = ref<Record | null>(null)
  const historyList = ref<HistoryItem[]>([])
  const expandedSteps = ref<Set<string>>(new Set())
  const stepResults = ref<Map<string, string>>(new Map())

  const setCurrentRecord = (record: Record) => {
    currentRecord.value = record
  }

  const setHistoryList = (list: HistoryItem[]) => {
    historyList.value = list
  }

  const toggleStepExpanded = (stepId: string) => {
    if (expandedSteps.value.has(stepId)) {
      expandedSteps.value.delete(stepId)
    } else {
      expandedSteps.value.add(stepId)
    }
  }

  const setStepResult = (stepId: string, result: string) => {
    stepResults.value.set(stepId, result)
  }

  const getStepResult = (stepId: string): string | undefined => {
    return stepResults.value.get(stepId)
  }

  const isStepExpanded = (stepId: string): boolean => {
    return expandedSteps.value.has(stepId)
  }

  const expandAllSteps = (steps: Step[]) => {
    const expand = (stepList: Step[]) => {
      for (const step of stepList) {
        expandedSteps.value.add(step.id)
        if (step.children) {
          expand(step.children)
        }
      }
    }
    expand(steps)
  }

  const collapseAllSteps = () => {
    expandedSteps.value.clear()
  }

  return {
    currentRecord,
    historyList,
    expandedSteps,
    stepResults,
    setCurrentRecord,
    setHistoryList,
    toggleStepExpanded,
    setStepResult,
    getStepResult,
    isStepExpanded,
    expandAllSteps,
    collapseAllSteps,
  }
})
