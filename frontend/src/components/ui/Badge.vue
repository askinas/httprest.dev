<template>
  <div :class="badgeClass">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface BadgeProps {
  variant?: 'default' | 'secondary' | 'destructive' | 'outline'
  size?: 'default' | 'sm' | 'lg'
}

const props = withDefaults(defineProps<BadgeProps>(), {
  variant: 'default',
  size: 'default'
})

const badgeClass = computed(() => {
  const variants = {
    default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/80',
    secondary: 'border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80',
    destructive: 'border-transparent bg-destructive text-destructive-foreground hover:bg-destructive/80',
    outline: 'text-foreground'
  }

  const sizes = {
    default: 'px-2.5 py-0.5 text-xs',
    sm: 'px-1.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm'
  }

  return cn(
    'inline-flex items-center rounded-full border font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
    variants[props.variant],
    sizes[props.size]
  )
})
</script>