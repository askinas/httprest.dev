<template>
  <div class="json-node" :style="{ paddingLeft: `${level * 20}px` }">
    <!-- Object/Array Node -->
    <div
      v-if="isExpandable"
      class="json-expandable"
    >
      <div
        class="json-key-line flex items-center gap-2 py-1 hover:bg-muted/50 cursor-pointer"
        @click="toggleExpanded"
      >
        <div class="json-toggle w-4 h-4 flex items-center justify-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            class="w-3 h-3 transition-transform"
            :class="{ 'rotate-90': expanded }"
          >
            <polyline points="9,18 15,12 9,6"/>
          </svg>
        </div>
        
        <span v-if="name" class="json-key">{{ name }}:</span>
        
        <span class="json-bracket">{{ isArray ? '[' : '{' }}</span>
        
        <span v-if="!expanded" class="json-collapsed text-muted-foreground">
          {{ collapsedPreview }}
        </span>
        
        <span v-if="!expanded" class="json-bracket">{{ isArray ? ']' : '}' }}</span>
      </div>
      
      <div v-if="expanded" class="json-children">
        <JsonNode
          v-for="(child, key) in data"
          :key="key"
          :data="child"
          :name="key.toString()"
          :expanded="isChildExpanded(getChildPath(key))"
          :level="level + 1"
          :search-query="searchQuery"
          @toggle="$emit('toggle', $event)"
          @search-results="$emit('search-results', $event)"
        />
        
        <div class="json-closing-bracket" :style="{ paddingLeft: `${level * 20}px` }">
          {{ isArray ? ']' : '}' }}
        </div>
      </div>
    </div>
    
    <!-- Primitive Value Node -->
    <div v-else class="json-primitive flex items-center gap-2 py-1">
      <span v-if="name" class="json-key">{{ name }}:</span>
      <span class="json-value" :class="getValueClass(data)">
        {{ formatValue(data) }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'

interface Props {
  data: any
  name?: string
  expanded?: boolean
  level?: number
  searchQuery?: string
}

const props = withDefaults(defineProps<Props>(), {
  name: '',
  expanded: false,
  level: 0,
  searchQuery: ''
})

const emit = defineEmits<{
  'toggle': [path: string]
  'search-results': [results: any[]]
}>()

const localExpanded = ref(props.expanded)

const isExpandable = computed(() => {
  return typeof props.data === 'object' && props.data !== null
})

const isArray = computed(() => {
  return Array.isArray(props.data)
})

const expanded = computed({
  get: () => localExpanded.value,
  set: (value: boolean) => {
    localExpanded.value = value
  }
})

const collapsedPreview = computed(() => {
  if (isArray.value) {
    const length = props.data.length
    return `${length} item${length !== 1 ? 's' : ''}`
  } else {
    const keys = Object.keys(props.data)
    return `${keys.length} key${keys.length !== 1 ? 's' : ''}`
  }
})

const getChildPath = (key: string | number): string => {
  const currentPath = props.name ? `${props.name}.${key}` : key.toString()
  return currentPath
}

const isChildExpanded = (path: string): boolean => {
  // This would typically be managed by the parent component
  return false
}

const toggleExpanded = () => {
  localExpanded.value = !localExpanded.value
  emit('toggle', getChildPath(''))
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
.json-node {
  font-family: 'Fira Code', Monaco, 'Cascadia Code', 'Roboto Mono', Consolas, 'Courier New', monospace;
  font-size: 14px;
  line-height: 1.5;
}

.json-key {
  color: #dc2626; /* red-600 */
  font-weight: 500;
}

.json-bracket {
  color: #374151; /* gray-700 */
  font-weight: 600;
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

.json-collapsed {
  font-style: italic;
}

.json-toggle {
  color: #6b7280; /* gray-500 */
}

.json-key-line:hover .json-toggle {
  color: #374151; /* gray-700 */
}

.json-closing-bracket {
  color: #374151; /* gray-700 */
  font-weight: 600;
  padding-top: 2px;
}
</style>