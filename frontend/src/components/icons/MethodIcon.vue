<template>
  <div :class="methodClass">
    {{ method }}
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface MethodIconProps {
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH' | 'HEAD' | 'OPTIONS'
  size?: 'sm' | 'md' | 'lg'
}

const props = withDefaults(defineProps<MethodIconProps>(), {
  size: 'md'
})

const methodClass = computed(() => {
  const methodColors = {
    GET: 'bg-green-100 text-green-800 border-green-200',
    POST: 'bg-blue-100 text-blue-800 border-blue-200',
    PUT: 'bg-orange-100 text-orange-800 border-orange-200',
    DELETE: 'bg-red-100 text-red-800 border-red-200',
    PATCH: 'bg-purple-100 text-purple-800 border-purple-200',
    HEAD: 'bg-gray-100 text-gray-800 border-gray-200',
    OPTIONS: 'bg-yellow-100 text-yellow-800 border-yellow-200'
  }

  const sizes = {
    sm: 'text-xs px-1.5 py-0.5 min-w-[2.5rem]',
    md: 'text-sm px-2 py-1 min-w-[3rem]',
    lg: 'text-base px-3 py-1.5 min-w-[4rem]'
  }

  return cn(
    'inline-flex items-center justify-center font-mono font-bold border rounded text-center uppercase tracking-wide',
    methodColors[props.method],
    sizes[props.size]
  )
})
</script>