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
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="18" y2="18" />
  </svg>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface MenuIconProps {
  size?: number
  class?: string
}

const props = withDefaults(defineProps<MenuIconProps>(), {
  size: 20
})

const iconClass = computed(() => {
  return cn('transition-colors', props.class)
})
</script>