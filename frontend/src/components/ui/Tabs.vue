<template>
  <div class="tabs" :class="tabsClass">
    <div class="tabs-list" :class="tabsListClass">
      <button
        v-for="(tab, index) in tabs"
        :key="tab.value"
        :class="tabTriggerClass(tab.value)"
        @click="$emit('update:modelValue', tab.value)"
        :disabled="tab.disabled"
      >
        {{ tab.label }}
      </button>
    </div>
    
    <div
      v-for="tab in tabs"
      :key="`content-${tab.value}`"
      v-show="modelValue === tab.value"
      :class="tabContentClass"
    >
      <slot :name="tab.value" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { cn } from '@/lib/utils'

interface Tab {
  value: string
  label: string
  disabled?: boolean
}

interface TabsProps {
  modelValue: string
  tabs: Tab[]
  orientation?: 'horizontal' | 'vertical'
}

const props = withDefaults(defineProps<TabsProps>(), {
  orientation: 'horizontal'
})

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const tabsClass = computed(() => {
  return cn(
    'flex',
    props.orientation === 'vertical' ? 'flex-col' : 'flex-col'
  )
})

const tabsListClass = computed(() => {
  return cn(
    'inline-flex items-center justify-center rounded-md bg-muted p-1 text-muted-foreground',
    props.orientation === 'vertical' ? 'flex-col h-auto' : 'h-10'
  )
})

const tabTriggerClass = (value: string) => {
  return cn(
    'inline-flex items-center justify-center whitespace-nowrap rounded-sm px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
    props.modelValue === value
      ? 'bg-background text-foreground shadow-sm'
      : 'hover:bg-background/50'
  )
}

const tabContentClass = computed(() => {
  return cn(
    'mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2'
  )
})
</script>