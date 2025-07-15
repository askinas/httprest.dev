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
    <circle cx="11" cy="11" r="8" />
    <path d="m21 21-4.35-4.35" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface SearchIconProps {
  size?: number
  class?: string
}

const props = withDefaults(defineProps<SearchIconProps>(), {
  size: 16
})

const iconClass = computed(() => {
  return cn('transition-colors', props.class)
})
</script>