<template>
  <textarea
    :class="textareaClass"
    v-bind="$attrs"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface TextareaProps {
  disabled?: boolean
  readonly?: boolean
  rows?: number
}

const props = withDefaults(defineProps<TextareaProps>(), {
  disabled: false,
  readonly: false,
  rows: 3
})

const textareaClass = computed(() => {
  return cn(
    'flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'
  )
})
</script>