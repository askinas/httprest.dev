<template>
  <svg
    :class="iconClass"
    :width="size"
    :height="size"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    <path v-if="direction === 'down'" d="m6 9 6 6 6-6" />
    <path v-else-if="direction === 'up'" d="m18 15-6-6-6 6" />
    <path v-else-if="direction === 'left'" d="m15 18-6-6 6-6" />
    <path v-else-if="direction === 'right'" d="m9 18 6-6-6-6" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface ChevronIconProps {
  direction?: 'up' | 'down' | 'left' | 'right'
  size?: number
  class?: string
}

const props = withDefaults(defineProps<ChevronIconProps>(), {
  direction: 'down',
  size: 16
})

const iconClass = computed(() => {
  return cn('transition-transform', props.class)
})
</script>