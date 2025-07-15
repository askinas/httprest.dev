<template>
  <div :class="spinnerClass">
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
      <path d="M21 12a9 9 0 11-6.219-8.56" />
    </svg>
    <span v-if="showText" :class="textClass">{{ text }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface LoadingSpinnerProps {
  size?: number
  text?: string
  showText?: boolean
  variant?: 'default' | 'overlay'
  class?: string
}

const props = withDefaults(defineProps<LoadingSpinnerProps>(), {
  size: 20,
  text: 'Loading...',
  showText: false,
  variant: 'default'
})

const spinnerClass = computed(() => {
  return cn(
    'flex items-center justify-center',
    props.variant === 'overlay' 
      ? 'absolute inset-0 bg-background/80 backdrop-blur-sm' 
      : 'gap-2',
    props.class
  )
})

const iconClass = computed(() => {
  return cn(
    'animate-spin',
    props.variant === 'overlay' ? 'text-primary' : 'text-current'
  )
})

const textClass = computed(() => {
  return cn(
    'text-sm text-muted-foreground',
    props.variant === 'overlay' ? 'ml-2' : ''
  )
})
</script>

<style scoped>
@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.animate-spin {
  animation: spin 1s linear infinite;
}
</style>