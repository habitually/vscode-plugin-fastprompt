<script setup lang="ts">
import type { Step } from '../../../shared/types'
import StepItem from './StepItem.vue'

defineProps<{
  steps: Step[]
}>()
</script>

<template>
  <div class="space-y-2">
    <StepItem
      v-for="step in steps"
      :key="step.id"
      :step="step"
      :depth="0"
    />
  </div>
</template>
