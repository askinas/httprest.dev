<template>
  <div class="query-params-editor">
    <div class="flex items-center justify-between mb-4">
      <h3 class="text-sm font-medium">Query Parameters</h3>
      <div class="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          @click="toggleBulkEdit"
          :class="{ 'bg-accent': bulkEditMode }"
        >
          Bulk Edit
        </Button>
        <Button
          variant="outline"
          size="sm"
          @click="addParameter"
          :disabled="bulkEditMode"
        >
          Add Parameter
        </Button>
      </div>
    </div>

    <!-- Bulk Edit Mode -->
    <div v-if="bulkEditMode" class="bulk-edit-container">
      <div class="mb-2">
        <label class="block text-sm font-medium mb-1">
          Query Parameters (one per line, format: key=value)
        </label>
        <Textarea
          v-model="bulkEditText"
          rows="8"
          placeholder="param1=value1&#10;param2=value2&#10;param3={{variable}}"
          class="font-mono text-sm"
          @input="parseBulkEdit"
        />
      </div>
      <div class="flex justify-end gap-2">
        <Button variant="outline" @click="cancelBulkEdit">
          Cancel
        </Button>
        <Button @click="applyBulkEdit">
          Apply
        </Button>
      </div>
    </div>

    <!-- Individual Parameter Edit Mode -->
    <div v-else class="parameter-list">
      <div 
        v-for="(param, index) in parameters" 
        :key="param.id"
        class="parameter-row group"
        :class="{ 'opacity-50': !param.enabled }"
      >
        <div class="flex items-center gap-2 mb-2">
          <!-- Enable/Disable Toggle -->
          <input
            type="checkbox"
            v-model="param.enabled"
            @change="updateParameter(index, 'enabled', param.enabled)"
            class="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />

          <!-- Key Input -->
          <div class="flex-1">
            <Input
              v-model="param.key"
              placeholder="Parameter key"
              @input="updateParameter(index, 'key', param.key)"
              @blur="validateParameter(index)"
              :disabled="!param.enabled"
              :class="{ 'border-red-500': param.keyError }"
            />
            <div v-if="param.keyError" class="text-red-500 text-xs mt-1">
              {{ param.keyError }}
            </div>
          </div>

          <!-- Value Input -->
          <div class="flex-1">
            <Input
              v-model="param.value"
              placeholder="Parameter value"
              @input="updateParameter(index, 'value', param.value)"
              :disabled="!param.enabled"
            />
            <!-- Variable substitution preview -->
            <div 
              v-if="param.enabled && param.value && hasVariables(param.value) && getProcessedValue(param.value) !== param.value"
              class="text-xs text-muted-foreground mt-1 font-mono"
            >
              Preview: {{ getProcessedValue(param.value) }}
            </div>
          </div>

          <!-- Actions -->
          <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              @click="duplicateParameter(index)"
              title="Duplicate parameter"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              @click="removeParameter(index)"
              title="Remove parameter"
              class="text-red-500 hover:text-red-700"
            >
              <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </Button>
          </div>
        </div>
      </div>

      <!-- Add Parameter Button -->
      <div v-if="parameters.length === 0" class="text-center py-8 text-muted-foreground">
        <p class="mb-4">No query parameters added yet</p>
        <Button variant="outline" @click="addParameter">
          Add First Parameter
        </Button>
      </div>
    </div>

    <!-- URL Preview -->
    <div v-if="fullUrl" class="mt-4 p-3 bg-muted rounded-md">
      <div class="flex items-center gap-2 text-sm">
        <span class="font-medium">URL Preview:</span>
        <span class="font-mono text-muted-foreground flex-1 truncate">{{ fullUrl }}</span>
        <Button
          variant="ghost"
          size="sm"
          @click="copyToClipboard(fullUrl)"
          title="Copy URL"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </Button>
      </div>
    </div>

    <!-- Parameter Summary -->
    <div class="mt-4 flex items-center justify-between text-sm text-muted-foreground">
      <span>
        {{ enabledParametersCount }} of {{ parameters.length }} parameters enabled
      </span>
      <div class="flex items-center gap-4">
        <Button
          variant="ghost"
          size="sm"
          @click="enableAllParameters"
          :disabled="enabledParametersCount === parameters.length"
        >
          Enable All
        </Button>
        <Button
          variant="ghost"
          size="sm"
          @click="disableAllParameters"
          :disabled="enabledParametersCount === 0"
        >
          Disable All
        </Button>
        <Button
          variant="ghost"
          size="sm"
          @click="clearAllParameters"
          :disabled="parameters.length === 0"
          class="text-red-500 hover:text-red-700"
        >
          Clear All
        </Button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import { useRequestStore } from '@/stores/requestStore'
import { useDataStore } from '@/stores/dataStore'
import { useUIStore } from '@/stores/uiStore'
import Button from '@/components/ui/Button.vue'
import Input from '@/components/ui/Input.vue'
import Textarea from '@/components/ui/Textarea.vue'

// Store instances
const requestStore = useRequestStore()
const dataStore = useDataStore()
const uiStore = useUIStore()

// Parameter interface
interface QueryParameter {
  id: string
  key: string
  value: string
  enabled: boolean
  keyError?: string
}

// Component state
const parameters = ref<QueryParameter[]>([])
const bulkEditMode = ref(false)
const bulkEditText = ref('')
const nextId = ref(1)

// Computed properties
const enabledParametersCount = computed(() => {
  return parameters.value.filter(p => p.enabled).length
})

const enabledParameters = computed(() => {
  return parameters.value.filter(p => p.enabled && p.key.trim() !== '')
})

const fullUrl = computed(() => {
  const baseUrl = requestStore.currentRequest.url
  if (!baseUrl || enabledParameters.value.length === 0) return baseUrl
  
  const queryString = enabledParameters.value
    .map(param => `${encodeURIComponent(param.key)}=${encodeURIComponent(param.value)}`)
    .join('&')
  
  return `${baseUrl}?${queryString}`
})

// Methods
const addParameter = () => {
  parameters.value.push({
    id: `param-${nextId.value++}`,
    key: '',
    value: '',
    enabled: true
  })
}

const removeParameter = (index: number) => {
  parameters.value.splice(index, 1)
  syncWithStore()
}

const duplicateParameter = (index: number) => {
  const param = parameters.value[index]
  const newParam = {
    id: `param-${nextId.value++}`,
    key: param.key,
    value: param.value,
    enabled: param.enabled
  }
  parameters.value.splice(index + 1, 0, newParam)
  syncWithStore()
}

const updateParameter = (index: number, field: keyof QueryParameter, value: any) => {
  if (parameters.value[index]) {
    parameters.value[index][field] = value
    
    // Clear key error when user starts typing
    if (field === 'key' && parameters.value[index].keyError) {
      parameters.value[index].keyError = undefined
    }
    
    syncWithStore()
  }
}

const validateParameter = (index: number) => {
  const param = parameters.value[index]
  if (!param) return
  
  // Check for duplicate keys
  const duplicateIndex = parameters.value.findIndex((p, i) => 
    i !== index && p.key.trim() === param.key.trim() && p.enabled && param.enabled
  )
  
  if (duplicateIndex !== -1) {
    param.keyError = 'Duplicate parameter key'
  } else {
    param.keyError = undefined
  }
}

const syncWithStore = () => {
  const queryParams: Record<string, string> = {}
  
  enabledParameters.value.forEach(param => {
    if (param.key.trim() !== '') {
      queryParams[param.key] = param.value
    }
  })
  
  requestStore.setQueryParams(queryParams)
}

const toggleBulkEdit = () => {
  if (bulkEditMode.value) {
    bulkEditMode.value = false
  } else {
    // Convert current parameters to bulk edit format
    bulkEditText.value = parameters.value
      .filter(p => p.enabled && p.key.trim() !== '')
      .map(p => `${p.key}=${p.value}`)
      .join('\n')
    bulkEditMode.value = true
  }
}

const parseBulkEdit = () => {
  // Real-time parsing feedback (optional)
  // This could show a preview of what will be parsed
}

const applyBulkEdit = () => {
  try {
    const newParameters: QueryParameter[] = []
    const lines = bulkEditText.value.split('\n')
    
    lines.forEach(line => {
      const trimmed = line.trim()
      if (trimmed) {
        const [key, ...valueParts] = trimmed.split('=')
        if (key) {
          newParameters.push({
            id: `param-${nextId.value++}`,
            key: key.trim(),
            value: valueParts.join('=') || '',
            enabled: true
          })
        }
      }
    })
    
    parameters.value = newParameters
    bulkEditMode.value = false
    bulkEditText.value = ''
    syncWithStore()
    
    uiStore.showSuccess('Parameters Updated', 'Bulk edit applied successfully')
  } catch (error) {
    uiStore.showError('Parse Error', 'Failed to parse bulk edit content')
  }
}

const cancelBulkEdit = () => {
  bulkEditMode.value = false
  bulkEditText.value = ''
}

const enableAllParameters = () => {
  parameters.value.forEach(param => {
    param.enabled = true
  })
  syncWithStore()
}

const disableAllParameters = () => {
  parameters.value.forEach(param => {
    param.enabled = false
  })
  syncWithStore()
}

const clearAllParameters = () => {
  parameters.value = []
  syncWithStore()
}

const hasVariables = (value: string) => {
  return /\{\{[^}]+\}\}/.test(value)
}

const getProcessedValue = (value: string) => {
  const activeEnv = dataStore.activeEnvironment
  if (!activeEnv) return value
  
  return value.replace(/\{\{([^}]+)\}\}/g, (match, key) => {
    const trimmedKey = key.trim()
    return activeEnv.variables[trimmedKey] || match
  })
}

const copyToClipboard = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    uiStore.showSuccess('Copied', 'URL copied to clipboard')
  } catch (error) {
    uiStore.showError('Copy Failed', 'Failed to copy URL to clipboard')
  }
}

// Load parameters from store on mount
const loadParametersFromStore = () => {
  const storeParams = requestStore.currentRequest.queryParams
  const loadedParams: QueryParameter[] = []
  
  Object.entries(storeParams).forEach(([key, value]) => {
    loadedParams.push({
      id: `param-${nextId.value++}`,
      key,
      value,
      enabled: true
    })
  })
  
  parameters.value = loadedParams
}

// Watch for changes from store
watch(() => requestStore.currentRequest.queryParams, (newParams) => {
  // Only update if the change didn't come from this component
  const currentParams = parameters.value
    .filter(p => p.enabled && p.key.trim() !== '')
    .reduce((acc, p) => {
      acc[p.key] = p.value
      return acc
    }, {} as Record<string, string>)
  
  const paramsEqual = Object.keys(newParams).length === Object.keys(currentParams).length &&
    Object.entries(newParams).every(([key, value]) => currentParams[key] === value)
  
  if (!paramsEqual) {
    loadParametersFromStore()
  }
}, { deep: true })

// Initialize
onMounted(() => {
  loadParametersFromStore()
  
  // Add a parameter if none exist
  if (parameters.value.length === 0) {
    addParameter()
  }
})
</script>

<style scoped>
.parameter-row {
  @apply border-b border-gray-100 last:border-b-0 pb-2;
}

.bulk-edit-container {
  @apply border rounded-md p-4 bg-muted/50;
}

.query-params-editor {
  @apply space-y-2;
}
</style>