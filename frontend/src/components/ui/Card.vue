<template>
  <div :class="cardClass">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface CardProps {
  variant?: 'default' | 'outlined'
}

const props = withDefaults(defineProps<CardProps>(), {
  variant: 'default'
})

const cardClass = computed(() => {
  return cn(
    'rounded-lg border bg-card text-card-foreground shadow-sm',
    props.variant === 'outlined' ? 'border-2' : ''
  )
})
</script>