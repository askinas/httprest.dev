<template>
  <div class="json-tree-view">
    <div 
      v-if="typeof data === 'object' && data !== null"
      class="json-object"
    >
      <JsonNode
        :data="data"
        :name="rootName"
        :expanded="true"
        :level="0"
        :search-query="searchQuery"
        @toggle="handleToggle"
        @search-results="$emit('search-results', $event)"
      />
    </div>
    <div v-else class="json-primitive">
      <span class="json-value" :class="getValueClass(data)">
        {{ formatValue(data) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import JsonNode from './JsonNode.vue'

interface Props {
  data: any
  rootName?: string
  searchQuery?: string
}

const props = withDefaults(defineProps<Props>(), {
  rootName: 'root',
  searchQuery: ''
})

const emit = defineEmits<{
  'search-results': [results: any[]]
}>()

const expandedNodes = ref<Set<string>>(new Set())

const handleToggle = (path: string) => {
  if (expandedNodes.value.has(path)) {
    expandedNodes.value.delete(path)
  } else {
    expandedNodes.value.add(path)
  }
}

const getValueClass = (value: any): string => {
  if (value === null) return 'json-null'
  if (typeof value === 'string') return 'json-string'
  if (typeof value === 'number') return 'json-number'
  if (typeof value === 'boolean') return 'json-boolean'
  return 'json-unknown'
}

const formatValue = (value: any): string => {
  if (value === null) return 'null'
  if (typeof value === 'string') return `"${value}"`
  if (typeof value === 'boolean') return value.toString()
  if (typeof value === 'number') return value.toString()
  return JSON.stringify(value)
}
</script>

<style scoped>
.json-tree-view {
  font-family: 'Fira Code', Monaco, 'Cascadia Code', 'Roboto Mono', Consolas, 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.5;
}

.json-string {
  color: #22c55e; /* green-500 */
}

.json-number {
  color: #3b82f6; /* blue-500 */
}

.json-boolean {
  color: #a855f7; /* purple-500 */
}

.json-null {
  color: #6b7280; /* gray-500 */
}

.json-unknown {
  color: #ef4444; /* red-500 */
}
</style>